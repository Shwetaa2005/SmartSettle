import React, { useEffect, useState } from 'react';
import { authFetch } from '../utils/api';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

// Shows join requests to the host (the server refuses everyone else)
export default function PendingMembers({ tripId }) {
  const [requests, setRequests] = useState([]);
  const url = `${API_URL}/api/trips/${tripId}/requests`;

  const load = async () => {
    try {
      const res = await authFetch(url);
      setRequests(res.ok ? (await res.json()).requests : []);
    } catch {
      setRequests([]);
    }
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [tripId]);

  const answer = async (id, approve) => {
    await authFetch(`${url}/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approve }),
    });
    load();
  };

  if (!requests.length) return null;

  return (
    <div className="fixed top-3 inset-x-3 z-50 mx-auto max-w-md bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 space-y-3 shadow-xl">
      {requests.map((r) => (
        <div key={r._id} className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800">{r.name} wants to join</p>
            <p className="text-xs text-slate-500 truncate">{r.email}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => answer(r._id, true)} className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold">Approve</button>
            <button onClick={() => answer(r._id, false)} className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 text-xs font-bold">Decline</button>
          </div>
        </div>
      ))}
    </div>
  );
}
