import React, { useEffect } from 'react';
import { authFetch } from '../utils/api';
import { Card, Button } from './ui';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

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

  const reminder = `I've asked to join our SmartSettle trip ${tripId}. Please open the trip and approve me: ${window.location.origin}`;

  return (
    <div className="min-h-screen bg-page text-ink flex items-center justify-center p-4">
      <Card className="max-w-md w-full text-center">
        <h1 className="text-xl font-semibold">Waiting for the host to approve you</h1>
        <p className="text-muted">{tripId}</p>
        <Button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(reminder)}`, '_blank')}>Remind host on WhatsApp</Button>
        <Button secondary onClick={onCancel}>Back to My Trips</Button>
      </Card>
    </div>
  );
}
