import React, { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { authFetch } from '../utils/api';
import { getOfflineQueue, clearCachedTrip } from '../utils/offlineStorage';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function MyTrips({ onOpen, onNew }) {
  const listKey = `ss_list_${auth.currentUser.uid}`;
  const [trips, setTrips] = useState(() => JSON.parse(localStorage.getItem(listKey)) || []);

  useEffect(() => {
    authFetch(`${API_URL}/api/trips`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) return;
        setTrips(data.trips);
        localStorage.setItem(listKey, JSON.stringify(data.trips));
      })
      .catch(() => {}); // offline: keep the saved list
  }, []);

  const handleSignOut = async () => {
    if (getOfflineQueue().length && !window.confirm('Some expenses have not synced. Sign out anyway? They may be lost.')) return;
    clearCachedTrip();
    Object.keys(localStorage)
      .filter((k) => k.startsWith('ss_') || k.startsWith('smartsettle_'))
      .forEach((k) => localStorage.removeItem(k));
    await signOut(auth);
  };

  return (
    <div className="min-h-screen bg-[#f5f3ec] p-4">
      <div className="max-w-md mx-auto space-y-3">
        <div className="flex items-center justify-between py-2">
          <h1 className="text-2xl font-serif font-black text-slate-900">My Trips</h1>
          <button onClick={handleSignOut} className="text-xs font-bold text-rose-600">Sign out</button>
        </div>

        {trips.length === 0 && <p className="text-sm text-slate-500">No trips yet.</p>}

        {trips.map((t) => (
          <button key={t.tripId} onClick={() => onOpen(t)} className="w-full text-left bg-white rounded-2xl p-4 border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-slate-800">{t.title}</p>
              {t.waiting > 0 && (
                <span className="shrink-0 text-[10px] font-black bg-amber-200 text-amber-900 px-2 py-1 rounded-full">
                  {t.waiting} waiting
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {t.tripId} • {t.members} members • You are {t.name}{t.isHost ? ' (host)' : ''}
            </p>
          </button>
        ))}

        <button onClick={onNew} className="w-full py-3.5 rounded-xl bg-[#2a3040] text-white font-bold text-sm">
          Create or join a trip
        </button>
      </div>
    </div>
  );
}
