import React, { useState } from 'react';
import ExpenseModal from './ExpenseModal';
import { authFetch } from '../utils/api';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function EditExpense({ tripId, expense, participants, me }) {
  const [open, setOpen] = useState(false);
  const names = participants.map((p) => p.name);
  const canEdit =
    !expense.isSettlement && expense.addedBy === me &&
    [expense.paidBy, ...expense.splitAmong].every((n) => names.includes(n));
  if (!canEdit) return null;

  const save = async (changed) => {
    try {
      const res = await authFetch(`${API_URL}/api/trips/${tripId}/expenses/${expense.expenseId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changed),
      });
      const data = await res.json();
      if (!data.success) alert(data.error);
    } catch {
      alert('You need internet to edit an expense.');
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="text-xs font-bold text-indigo-600">Edit</button>
      {open && (
        <ExpenseModal expense={expense} participants={participants} currentUser={me}
          onClose={() => setOpen(false)} onSubmitExpense={save} />
      )}
    </>
  );
}