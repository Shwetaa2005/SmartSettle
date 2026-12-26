import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  expenseId: { type: String, required: true },
  description: { type: String, required: [true, 'Please provide an expense description'], trim: true },
  amount: { type: Number, required: true, min: [0, 'Amount must be positive'] },
  paidBy: { type: String, required: true },
  splitAmong: [{ type: String, required: true }],
  timestamp: { type: Date, default: Date.now },
  isSettlement: { type: Boolean, default: false },
  deletedBy: String,
  deletedAt: Date,
  addedBy: String, // set by the server from the signed-in account
  editedAt: Date,
  editHistory: [{ _id: false, description: String, amount: Number, paidBy: String, splitAmong: [String], at: Date }],
});

export default expenseSchema;
