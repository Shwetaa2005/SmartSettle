import React, { useState } from 'react';
import { Button, Field } from './ui';

export default function ExpenseModal({ participants, currentUser, onClose, onSubmitExpense, expense }) {
  const [description, setDescription] = useState(expense?.description || '');
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '');
  const [paidBy, setPaidBy] = useState(expense?.paidBy || currentUser || participants[0]?.name || '');
  const [split, setSplit] = useState(expense?.splitAmong || participants.map((p) => p.name));

  const people = [...participants].sort((a, b) => (b.name === currentUser) - (a.name === currentUser));

  const [picking, setPicking] = useState(false);
  const label = (name) => (name === currentUser ? 'You' : name);

  const toggle = (name) =>
    setSplit((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!description.trim() || !(Number(amount) > 0) || split.length === 0) {
      alert('Enter a description, an amount and at least one person.');
      return;
    }
    onSubmitExpense({
      expenseId: expense?.expenseId || 'exp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
      description: description.trim(),
      amount: parseFloat(amount),
      paidBy,
      splitAmong: split,
      timestamp: new Date().toISOString(),
    });
    onClose();
  };

  const chips = (isOn, onClick) =>
    people.map((p) => (
      <Button key={p.name} className="!min-h-9 !px-3" secondary={!isOn(p.name)} aria-pressed={isOn(p.name)} onClick={() => onClick(p.name)}>
        {p.name === currentUser ? 'You' : p.name}
        {p.isGuest ? ' (guest)' : ''}
      </Button>
    ));

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center sm:p-4 text-left">
      <form onSubmit={handleSubmit} className="bg-white text-ink w-full max-w-md max-h-[92vh] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-t-[24px] sm:rounded-[24px] p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{expense ? 'Edit expense' : 'Add expense'}</h2>
          <button type="button" onClick={onClose} className="min-h-11 px-2 text-muted text-sm font-semibold">Cancel</button>
        </div>

        <Field label="Amount (₹)" type="number" inputMode="decimal" step="any" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        <Field label="What was it?" value={description} onChange={(e) => setDescription(e.target.value)} required />

        <div className="flex flex-col gap-2">
          <button type="button" aria-expanded={picking} onClick={() => setPicking(!picking)} className="flex justify-between items-center min-h-11 px-3 rounded-2xl border border-soft text-sm">
            <span className="text-muted">Paid by</span>
            <strong>{label(paidBy)} {picking ? '▴' : '▾'}</strong>
          </button>
          {picking && (
            <div className="rounded-2xl border border-soft p-1 flex flex-col">
              {people.map((p) => (
                <button key={p.name} type="button" onClick={() => { setPaidBy(p.name); setPicking(false); }} className={`min-h-11 px-3 rounded-xl text-left text-sm ${paidBy === p.name ? 'bg-soft font-semibold' : ''}`}>
                  {label(p.name)}
                </button>
              ))}
            </div>
          )}
        </div>

        <strong className="text-sm">Split between</strong>
        <div className="flex flex-wrap gap-2">{chips((n) => split.includes(n), toggle)}</div>

        <p className="bg-soft rounded-2xl p-3 text-sm">
          {split.length === 0
            ? 'Choose at least one person'
            : Number(amount) > 0 ? `₹${(Number(amount) / split.length).toFixed(2)} each • ${split.length} people` : `${split.length} people`}
        </p>

        <button type="submit" className="min-h-12 rounded-2xl bg-brand text-white font-semibold">
          {expense ? 'Save changes' : 'Save expense'}
        </button>
      </form>
    </div>
  );
}
