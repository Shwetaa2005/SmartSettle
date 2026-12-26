import React, { useEffect } from 'react';
import { authFetch } from '../utils/api';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const reminder = (tripId) =>
  `https://wa.me/?text=${encodeURIComponent(
    `I've asked to join our SmartSettle trip ${tripId}. Please open the trip and approve me: ${window.location.origin}`
  )}`;

export default function WaitingRoom({ tripId, onApproved, onCancel }) {
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await authFetch(`${API_URL}/api/trips/${tripId}/status`);
        const data = await res.json();
        if (data.status === 'approved') {
          clearInterval(timer);
          onApproved(data);
        } else if (data.status === 'declined') {
          clearInterval(timer);
          alert('The host declined your request.');
          onCancel();
        }
      } catch {
        // offline: try again on the next tick
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [tripId]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <h2 className="text-xl font-black text-slate-800">Waiting for the host's approval</h2>
      <p className="font-mono text-slate-600">{tripId}</p>
      <a
        href={reminder(tripId)}
        target="_blank"
        rel="noopener noreferrer"
        className="px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold"
      >
        Remind host on WhatsApp
      </a>
      <button onClick={onCancel} className="text-sm font-bold text-slate-500 underline">Back</button>
    </div>
  );
}
