import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

import tripRoutes from './routes/tripRoutes.js';
import Trip from './models/Trip.js';
import { calculateMinSettlements } from './utils/settlementEngine.js';
import { findMember, publicParticipants, byCode, liveExpenses } from './utils/access.js';
import { requireAuth, requireSocketAuth } from './middleware/auth.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

const io = new Server(server, { cors: { origin: '*', methods: ['GET', 'POST'] } });
app.set('io', io);
app.use('/api/trips', requireAuth, tripRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'online' }));

const settlementsOf = (trip) => calculateMinSettlements(trip.participants, trip.expenses);

io.use(requireSocketAuth);

io.on('connection', (socket) => {
  // Returns the trip only if this signed-in account is a member
  const load = async (tripId) => {
    const trip = await Trip.findOne(byCode(tripId));
    const me = findMember(trip, socket.data.user.uid);
    return me ? { trip, me } : {};
  };

  const on = (event, fn) =>
    socket.on(event, async (data = {}, ack = () => {}) => {
      try {
        await fn(data, ack);
      } catch (err) {
        console.error(`${event}:`, err.message);
        ack({ ok: false, retry: err.name !== 'ValidationError' });
      }
    });

  on('join_trip', async ({ tripId }) => {
    const { trip } = await load(tripId);
    if (!trip) {
      const wasRemoved = await Trip.exists({
        ...byCode(tripId),
        'formerMembers.userId': socket.data.user.uid,
      });
      if (wasRemoved) socket.emit('removed');
      return;
    }
    socket.join(trip.tripId);
    socket.emit('participants_updated', { participants: publicParticipants(trip) });
    socket.emit('expense_updated', { allExpenses: liveExpenses(trip), settlements: settlementsOf(trip) });
    socket.emit('settlement_requests_updated', { settlementRequests: trip.settlementRequests });
  });

  on('add_expense', async ({ tripId, expense }, ack) => {
    const { trip, me } = await load(tripId);
    const names = new Set(trip?.participants.map((p) => p.name));
    const valid =
      expense?.expenseId && expense.amount > 0 && names.has(expense.paidBy) &&
      expense.splitAmong?.length && expense.splitAmong.every((n) => names.has(n));
    if (!trip || !valid) return ack({ ok: false, retry: false });

    const { expenseId, description, amount, paidBy, splitAmong, timestamp } = expense;
    await Trip.updateOne(
      { _id: trip._id, 'expenses.expenseId': { $ne: expenseId } },
      { $push: { expenses: { expenseId, description, amount, paidBy, splitAmong, timestamp, addedBy: me.name } } },
      { runValidators: true }
    );
    const fresh = await Trip.findById(trip._id);
    io.to(fresh.tripId).emit('expense_updated', { allExpenses: liveExpenses(fresh), settlements: settlementsOf(fresh) });
    ack({ ok: true });
  });

  on('initiate_settlement', async ({ tripId, settlementId, from, to, amount }) => {
    const { trip, me } = await load(tripId);
    // Only the payer can mark a payment as paid
    if (!trip || from !== me.name || !(amount > 0) || !trip.participants.some((p) => p.name === to)) return;

    trip.settlementRequests = trip.settlementRequests.filter(
      (s) => !(s.from === from && s.to === to && s.status === 'awaiting_confirmation')
    );
    trip.settlementRequests.push({ settlementId, from, to, amount });
    await trip.save();
    io.to(trip.tripId).emit('settlement_requests_updated', { settlementRequests: trip.settlementRequests });
  });

  // Only the receiver can confirm or reject, and only once
  const resolve = (status) => async ({ tripId, settlementId }) => {
    const { trip, me } = await load(tripId);
    const request = trip?.settlementRequests.find((s) => s.settlementId === settlementId);
    if (!request) return;
    const receiver = trip.participants.find((p) => p.name === request.to);
    // The host confirms on behalf of a guest
    if (request.to !== me.name && !(receiver?.isGuest && trip.hostId === me.userId)) return;

    const update = { $set: { 'settlementRequests.$.status': status } };
    if (status === 'confirmed') {
      update.$push = {
        expenses: {
          expenseId: `settle_${settlementId}`,
          description: `Payment Settlement: ${request.from} ➔ ${request.to}`,
          amount: request.amount,
          paidBy: request.from,
          splitAmong: [request.to],
          isSettlement: true,
          addedBy: me.name,
        },
      };
    }
    await Trip.updateOne(
      { _id: trip._id, settlementRequests: { $elemMatch: { settlementId, status: 'awaiting_confirmation' } } },
      update
    );

    const fresh = await Trip.findById(trip._id);
    io.to(fresh.tripId).emit(status === 'confirmed' ? 'settlement_confirmed_sync' : 'settlement_rejected_sync', {
      settlementId,
      allExpenses: liveExpenses(fresh),
      settlements: settlementsOf(fresh),
      settlementRequests: fresh.settlementRequests,
    });
  };

  on('confirm_settlement', resolve('confirmed'));
  on('reject_settlement', resolve('rejected'));
    
  // A guest can't tap buttons: the receiver or host records their payment
  on('record_payment', async ({ tripId, settlementId, from, to, amount }, ack) => {
    const { trip, me } = await load(tripId);
    const payer = trip?.participants.find((p) => p.name === from);
    const allowed =
      payer?.isGuest && from !== to && amount > 0 && settlementId &&
      trip.participants.some((p) => p.name === to) &&
      (to === me.name || trip.hostId === me.userId);
    if (!allowed) return ack({ ok: false });

    await Trip.updateOne(
      { _id: trip._id, 'settlementRequests.settlementId': { $ne: settlementId } },
      {
        $push: {
          settlementRequests: { settlementId, from, to, amount, status: 'confirmed' },
          expenses: {
            expenseId: `settle_${settlementId}`,
            description: `Payment Settlement: ${from} ➔ ${to}`,
            amount, paidBy: from, splitAmong: [to], isSettlement: true, addedBy: me.name,
          },
        },
      }
    );
    const fresh = await Trip.findById(trip._id);
    io.to(fresh.tripId).emit('settlement_confirmed_sync', {
      settlementId,
      allExpenses: liveExpenses(fresh),
      settlements: settlementsOf(fresh),
      settlementRequests: fresh.settlementRequests,
    });
    ack({ ok: true });
  });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => server.listen(PORT, () => console.log(`SmartSettle running on port ${PORT}`)))
  .catch((err) => {
    console.error('Connection Error:', err.message);
    process.exit(1);
  });
