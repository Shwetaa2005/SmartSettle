import mongoose from 'mongoose';
import expenseSchema from './Expense.js';

// Used for members and for people waiting for approval
const personSchema = new mongoose.Schema({
  userId: String, // empty for guests
  isGuest: { type: Boolean, default: false },
  email: String,
  name: { type: String, required: true, trim: true },
  upiId: { type: String, default: null, trim: true },
});

const settlementRequestSchema = new mongoose.Schema({
  settlementId: { type: String, required: true },
  from: { type: String, required: true },
  to: { type: String, required: true },
  amount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['awaiting_confirmation', 'confirmed', 'rejected'],
    default: 'awaiting_confirmation',
  },
  createdAt: { type: Date, default: Date.now },
});

const tripSchema = new mongoose.Schema(
  {
    tripId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: [true, 'Please enter a trip title'], trim: true },
    hostId: { type: String, required: true },
    participants: [personSchema],
    joinRequests: [personSchema],
    formerMembers: [personSchema], // removed people: their names stay reserved
    previousCodes: [String],
    expenses: [expenseSchema],
    settlementRequests: [settlementRequestSchema],
    isSettled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Trip', tripSchema);
