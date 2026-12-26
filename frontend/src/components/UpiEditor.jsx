import React from 'react';
import { authFetch } from '../utils/api';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function UpiEditor({ tripId, upiId }) {
  const edit = async () => {
    const value = window.prompt('Your UPI ID (leave empty to remove)', upiId || '');
    if (value === null) return;
    try {
      const res = await authFetch(`${API_URL}/api/trips/${tripId}/upi`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ upiId: value }),
      });
      const data = await res.json();
      if (!data.success) alert(data.error);
    } catch {
      alert('You need internet to update your UPI ID.');
    }
  };

  return (
    <button onClick={edit} className="w-full text-left bg-[#f7f5ee] text-slate-900 px-3 py-2 rounded-xl text-xs font-bold truncate border border-slate-300">
      {upiId || 'Add UPI ID'}
    </button>
  );
}