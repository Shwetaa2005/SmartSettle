import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

import tripRoutes from './routes/tripRoutes.js';
import Trip from './models/Trip.js';
import { calculateMinSettlements } from './utils/settlementEngine.js';
import { requireAuth, requireSocketAuth } from './middleware/auth.js';   // with imports


dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

// Dynamic allowed origins list
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.CLIENT_URL, // e.g. https://your-app.vercel.app
].filter(Boolean);

// 1. Express CORS Middleware
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile native apps, Postman, curl)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.length === 0 || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      
      // Fallback to allow for testing
      return callback(null, true);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
  })
);

app.use(express.json());

// 2. Socket.io with explicit CORS Configuration
const io = new Server(server, {
  cors: {
    origin: '*', // Allows WebSocket connections from any frontend origin (Vercel/Localhost)
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Attach io instance to express app so routes/controllers can emit events
app.set('io', io);

// Routes
app.use('/api/trips', requireAuth, tripRoutes);

// Server Health-Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    message: 'SmartSettle Engine Backend is fully operational!',
    timestamp: new Date().toISOString(),
  });
});

// Real-Time Socket.io Event Handlers
io.use(requireSocketAuth);

io.on('connection', (socket) => {
  console.log(`⚡ New WebSocket Client Connected: ${socket.id}`);

  // Event 1: User joins a specific trip room
  socket.on('join_trip', async ({ tripId, userName, upiId }) => {
    if (!tripId || !userName) return;

    socket.join(tripId);
    console.log(`👤 User '${userName}' (${socket.id}) joined Room: [${tripId}]`);

    try {
      const trip = await Trip.findOne({ tripId });

      if (trip) {
        // Check if participant already exists by name (case-insensitive)
        const participantExists = trip.participants.some(
          (p) => p.name?.trim().toLowerCase() === userName.trim().toLowerCase()
        );

        if (!participantExists) {
          trip.participants.push({
            name: userName.trim(),
            upiId: upiId || null,
          });
          await trip.save();
        }

        // Broadcast updated participants to EVERYONE in the room (including User A)
        io.to(tripId).emit('participants_updated', {
          participants: trip.participants,
        });
        socket.emit('expense_updated', {
          allExpenses: trip.expenses,
          settlements: calculateMinSettlements(trip.participants, trip.expenses),
        });
        socket.emit('settlement_requests_updated', {
          settlementRequests: trip.settlementRequests,
        });
      }
    } catch (err) {
      console.error('Error updating/fetching participants on join:', err.message);
    }
  });

  // Event 2: Real-time Expense Logging & Offline Sync Push
  socket.on('add_expense', async ({ tripId, expense }, ack = () => {}) => {
    try {
      if (!expense?.expenseId) return ack({ ok: false, retry: false });

      // Atomic: push only if this expenseId isn't already stored
      await Trip.updateOne(
        { tripId, 'expenses.expenseId': { $ne: expense.expenseId } },
        { $push: { expenses: expense } },
        { runValidators: true }
      );

      const trip = await Trip.findOne({ tripId });
      if (!trip) return ack({ ok: false, retry: false });

      io.to(tripId).emit('expense_updated', {
        expense,
        allExpenses: trip.expenses,
        settlements: calculateMinSettlements(trip.participants, trip.expenses),
      });
      ack({ ok: true });
    } catch (err) {
      console.error('Error saving expense:', err.message);
      ack({ ok: false, retry: err.name !== 'ValidationError' });
    }
  });

  // Event 3: Initiate Payment Handshake (Debtor -> Creditor)
  socket.on('initiate_settlement', async ({ tripId, settlementId, from, to, amount }) => {
    try {
      const trip = await Trip.findOne({ tripId });
      if (!trip) return socket.emit('error', { message: 'Trip not found' });

    // Remove existing pending request between these users if any
      trip.settlementRequests = trip.settlementRequests.filter(
        (s) => !(s.from?.trim().toLowerCase() === from?.trim().toLowerCase() &&
                 s.to?.trim().toLowerCase() === to?.trim().toLowerCase() &&
                 s.status === 'awaiting_confirmation')
      );

      trip.settlementRequests.push({
        settlementId,
        from,
        to,
        amount,
        status: 'awaiting_confirmation',
      });

      await trip.save();

    // Broadcast updated requests to everyone in the room
      io.to(tripId).emit('settlement_requests_updated', {
        settlementRequests: trip.settlementRequests,
      });
    } catch (err) {
      console.error('Error initiating settlement:', err.message);
      socket.emit('error', { message: 'Failed to initiate settlement' });
    }
  });

// Event 4: Confirm Payment Handshake (Creditor Confirms)
  socket.on('confirm_settlement', async ({ tripId, settlementId }) => {
    try {
      const trip = await Trip.findOne({ tripId });
      if (!trip) return socket.emit('error', { message: 'Trip not found' });

      const reqIndex = trip.settlementRequests.findIndex((s) => s.settlementId === settlementId);
      if (reqIndex === -1) return socket.emit('error', { message: 'Settlement request not found' });

    // Mark as confirmed
      trip.settlementRequests[reqIndex].status = 'confirmed';
    
    // Explicitly notify Mongoose that the nested array changed
      trip.markModified('settlementRequests');

      const request = trip.settlementRequests[reqIndex];

    // Log an automated settlement expense
      const settlementExpense = {
        expenseId: `settle_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        description: `Payment Settlement: ${request.from} ➔ ${request.to}`,
        amount: request.amount,
        paidBy: request.from,
        splitAmong: [request.to], // Fully credits request.to and debits request.from
        isSettlement: true,
        createdAt: new Date(),
      };

      trip.expenses.push(settlementExpense);
      await trip.save();

    // Recalculate minimum settlements matrix
      const updatedSettlements = calculateMinSettlements(trip.participants, trip.expenses);

    // Broadcast new state to all room clients
      io.to(tripId).emit('settlement_confirmed_sync', {
        settlementId,
        allExpenses: trip.expenses,
        settlements: updatedSettlements,
        settlementRequests: trip.settlementRequests,
      });
    } catch (err) {
      console.error('Error confirming settlement:', err.message);
      socket.emit('error', { message: 'Failed to confirm settlement' });
    }
  });

// Event 5: Reject Payment Handshake (Creditor Rejects)
  socket.on('reject_settlement', async ({ tripId, settlementId }) => {
    try {
      const trip = await Trip.findOne({ tripId });
      if (!trip) return socket.emit('error', { message: 'Trip not found' });

      const reqIndex = trip.settlementRequests.findIndex((s) => s.settlementId === settlementId);
      if (reqIndex !== -1) {
        trip.settlementRequests[reqIndex].status = 'rejected';
      
      // Explicitly notify Mongoose that the nested array changed
        trip.markModified('settlementRequests');
      
        await trip.save();
      }

      io.to(tripId).emit('settlement_rejected_sync', {
        settlementId,
        rejectedRequest: reqIndex !== -1 ? trip.settlementRequests[reqIndex] : null,
        settlementRequests: trip.settlementRequests,
      });
    } catch (err) {
      console.error('Error rejecting settlement:', err.message);
      socket.emit('error', { message: 'Failed to reject settlement' });
    }
  });

// Client Disconnect
  socket.on('disconnect', () => {
    console.log(`🔌 Client Disconnected: ${socket.id}`);
  });

}); 

// MongoDB Connection & Server Launch
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);

    server.listen(PORT, () => {
      console.log(`SmartSettle Engine Real-Time Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error(`Connection Error: ${error.message}`);
    process.exit(1);
  }
};

connectDB();