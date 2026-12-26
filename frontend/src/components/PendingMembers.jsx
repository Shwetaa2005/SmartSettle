import React, { useEffect, useState } from 'react';
import { authFetch } from '../utils/api';
import { Card, Button, Field, Tag, PageTitle } from './ui';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

// A small notice for the host; approvals happen on the Members screen
export default function PendingMembers({ tripId, onReview }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const load = () =>
      authFetch(`${API_URL}/api/trips/${tripId}/requests`)
        .then((r) => (r.ok ? r.json() : { requests: [] }))
        .then((d) => setCount(d.requests.length))
        .catch(() => setCount(0));
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [tripId]);

  if (!count) return null;
  return <Button className="fixed top-3 right-3 z-40 shadow-lg" onClick={onReview}>{count} waiting to join</Button>;
}
