import React from 'react';
import { authFetch } from '../utils/api';
import { askText, notify } from './dialog';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function UpiEditor({ tripId, upiId }) {
  const edit = async () => {
    const value = await askText('Your UPI ID (leave empty to remove)', upiId || '');
    if (value === null) return;
    try {
      const res = await authFetch(`${API_URL}/api/trips/${tripId}/upi`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ upiId: value }),
      });
      const data = await res.json();
      if (!data.success) notify(data.error);
    } catch {
      notify('You need internet to update your UPI ID.');
    }
  };

  return (
    <button type="button" onClick={edit} className="w-full flex justify-between gap-3 items-center bg-white text-ink px-3 min-h-11 rounded-2xl border border-soft text-sm font-semibold cursor-pointer">
      <span className="truncate">{upiId || 'Add your UPI ID'}</span>
      <span className="text-brand">{upiId ? 'Edit' : 'Add'}</span>
    </button>
  );
}
