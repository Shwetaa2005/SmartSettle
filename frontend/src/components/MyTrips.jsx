import React, { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { authFetch } from '../utils/api';
import { getOfflineQueue, clearCachedTrip } from '../utils/offlineStorage';
import { askConfirm } from './dialog';
import { money } from './format';
import { Card, Button, Tag, PageTitle } from './ui';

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
    if (getOfflineQueue().length && !(await askConfirm('Some expenses have not synced. Sign out anyway? They may be lost.'))) return;
    clearCachedTrip();
    Object.keys(localStorage)
      .filter((k) => k.startsWith('ss_') || k.startsWith('smartsettle_'))
      .forEach((k) => localStorage.removeItem(k));
    await signOut(auth);
  };

  return (
    <div className="min-h-screen bg-page text-ink p-4 md:p-8">
      <div className="max-w-xl mx-auto flex flex-col gap-3">
        <PageTitle title="My Trips" sub={`Signed in as ${auth.currentUser.displayName || auth.currentUser.email}`} />

        {trips.length === 0 && <p className="text-sm text-muted">No trips yet.</p>}

        {trips.map((t) => (
          <Card key={t.tripId}>
            <div className="flex items-center justify-between gap-2">
              <strong>{t.title}</strong>
              {t.waiting > 0 && <Tag>{t.waiting} waiting</Tag>}
            </div>
            <p className="text-[13px] text-muted">
              {t.tripId} • {t.members} travellers • {t.balance > 0 ? `you get ${money(t.balance)}` : t.balance < 0 ? `you owe ${money(-t.balance)}` : 'settled'}
            </p>
            <Button onClick={() => onOpen(t)}>Open</Button>
          </Card>
        ))}

        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => onNew(true)}>+ New trip</Button>
          <Button secondary onClick={() => onNew(false)}>Join with code</Button>
        </div>
        <button type="button" onClick={handleSignOut} className="min-h-11 text-sm font-semibold text-owe cursor-pointer">
          Sign out
        </button>
      </div>
    </div>
  );
}
