import React, { useState } from 'react';
import { auth } from '../firebase';
import { Card, Button, Field, PageTitle } from './ui';

export default function Onboarding({ onCreateTrip, onJoinTrip, onBack }) {
  const joinCode = new URLSearchParams(window.location.search).get('join') || '';
  const [creating, setCreating] = useState(!joinCode);
  const [tripId, setTripId] = useState(joinCode);
  const [title, setTitle] = useState('');
  const [name, setName] = useState(auth.currentUser?.displayName || '');
  const [upiId, setUpiId] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const code = tripId.trim().toUpperCase();
    if (creating) onCreateTrip({ tripId: code || `TRIP-${Math.floor(1000 + Math.random() * 9000)}`, title, hostName: name, hostUpiId: upiId });
    else onJoinTrip({ tripId: code, name, upiId });
  };

  return (
    <div className="min-h-screen bg-page text-ink p-4 flex justify-center">
      <div className="w-full max-w-md flex flex-col gap-4">
        <Button secondary className="self-start" onClick={onBack}>← My Trips</Button>
        <PageTitle title={creating ? 'Create a trip' : 'Join a trip'} />
        <div className="grid grid-cols-2 gap-2">
          <Button secondary={!creating} onClick={() => setCreating(true)}>Create</Button>
          <Button secondary={creating} onClick={() => setCreating(false)}>Join</Button>
        </div>
        <Card>
          <form onSubmit={submit} className="flex flex-col gap-3">
            {creating && <Field label="Trip name" value={title} onChange={(e) => setTitle(e.target.value)} required />}
            <Field label={creating ? 'Trip code (optional)' : 'Trip code'} value={tripId} onChange={(e) => setTripId(e.target.value)} required={!creating} />
            <Field label="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Field label="UPI ID (optional)" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
            <Button type="submit">{creating ? 'Start trip' : 'Ask to join'}</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
