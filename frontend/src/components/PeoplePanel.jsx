import React, { useEffect, useState } from 'react';
import { money, nice, balanceOf } from './format';
import InviteModal from './InviteModal';
import { askConfirm } from './dialog';
import UpiEditor from './UpiEditor';
import { authFetch } from '../utils/api';
import { Card, Button, Field, Tag } from './ui';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function PeoplePanel({ trip, currentUser: me, settlements, onClose }) {
  const [host, setHost] = useState(null); // stays null for non-hosts
  const [requests, setRequests] = useState([]);
  const [invite, setInvite] = useState(false);
  const [guest, setGuest] = useState('');
  const url = `${API_URL}/api/trips/${trip.tripId}`;

  const load = async () => {
    try {
      const res = await authFetch(`${url}/manage`);
      if (!res.ok) return;
      setHost(await res.json());
      setRequests((await (await authFetch(`${url}/requests`)).json()).requests || []);
    } catch {
      setHost(null); // offline
    }
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [trip.tripId]);

  const act = async (path, method, body) => {
    try {
      const res = await authFetch(`${url}/${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
      const data = await res.json();
      if (!data.success) return alert(data.error);
      if (data.tripId) return window.location.reload();
      load();
      return true;
    } catch {
      alert('You need internet for this.');
    }
  };
  const ask = async (question, path, method) => (await askConfirm(question)) && act(path, method);
  const guests = trip.participants.filter((p) => p.isGuest);
  const idOf = (name) => host?.members.find((m) => m.name === name)?._id;

  return (
    <div className="fixed inset-0 z-40 bg-black/40 flex items-end md:items-center justify-center">
      <div className="bg-page w-full max-w-lg max-h-[90vh] overflow-hidden rounded-t-[24px] md:rounded-[24px] flex flex-col">
        <div className="flex justify-between items-center gap-3 p-4">
          <h2 className="text-lg font-semibold">{host ? 'Manage members' : 'Members'}</h2>
          <Button secondary onClick={onClose}>Close</Button>
        </div>
        <div className="overflow-y-auto px-4 pb-4 flex flex-col gap-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

        {requests.map((r) => (
          <Card key={r._id}>
            <strong>{r.name} wants to join</strong>
            <span className="text-[13px] text-muted break-all">{r.email}</span>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => act(`requests/${r._id}`, 'POST', { approve: true })}>Approve</Button>
              {guests.map((g) => (
                <Button key={g._id} secondary onClick={async () => (await askConfirm(`Is ${r.email} the guest ${g.name}? They will appear as ${g.name}.`)) && act(`requests/${r._id}`, 'POST', { approve: true, guestId: g._id })}>
                  This is guest {g.name}
                </Button>
              ))}
              <Button secondary onClick={() => act(`requests/${r._id}`, 'POST', { approve: false })}>Decline</Button>
            </div>
          </Card>
        ))}

        <Card>
          <h2 className="font-semibold">Travellers</h2>
          {trip.participants.map((p) => (
            <div key={p.name} className="flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1">
                {p.name === me ? 'You' : nice(p.name)} {p.isGuest && <Tag>Guest</Tag>}
                <span className="block text-[13px] text-muted">
                  {balanceOf(settlements, p.name) > 0 ? `gets ${money(balanceOf(settlements, p.name))}` : balanceOf(settlements, p.name) < 0 ? `owes ${money(-balanceOf(settlements, p.name))}` : 'settled'}
                </span>
              </span>
              {idOf(p.name) && <Button secondary onClick={() => ask(`Remove ${p.name}?`, `members/${idOf(p.name)}`, 'DELETE')}>Remove</Button>}
            </div>
          ))}
          {host && (
            <form className="flex items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await act('guests', 'POST', { name: guest })) setGuest(''); }}>
              <div className="flex-1"><Field label="Add a guest (no app needed)" value={guest} onChange={(e) => setGuest(e.target.value)} required /></div>
              <Button type="submit">Add</Button>
            </form>
          )}
        </Card>

        <Card>
          <h2 className="font-semibold">Your UPI ID</h2>
          <UpiEditor tripId={trip.tripId} upiId={trip.participants.find((p) => p.name === me)?.upiId} />
        </Card>

        <Card>
          <h2 className="font-semibold">Invite • {trip.tripId}</h2>
          <Button onClick={() => setInvite(true)}>Show QR and share</Button>
          {host && <Button secondary onClick={() => ask('Change the trip code? Old invite links will stop working.', 'code', 'POST')}>Change trip code</Button>}
        </Card>

        {host?.blocked?.length > 0 && (
          <Card>
            <h2 className="font-semibold">Removed people</h2>
            {host.blocked.map((b) => (
              <div key={b._id} className="flex items-center justify-between gap-2">
                <span>{b.name}</span>
                <Button secondary onClick={() => ask(`Unblock ${b.name}?`, `blocked/${b._id}`, 'POST')}>Unblock</Button>
              </div>
            ))}
          </Card>
        )}

        {host?.expenses.length > 0 && (
          <Card>
            <h2 className="font-semibold">Delete an expense</h2>
            {host.expenses.map((e) => (
              <div key={e.expenseId} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 break-words">{e.description} • ₹{e.amount}</span>
                <Button secondary onClick={() => ask(`Delete "${e.description}"?`, `expenses/${e.expenseId}`, 'DELETE')}>Delete</Button>
              </div>
            ))}
          </Card>
        )}
      </div>
      </div>
      {invite && <InviteModal tripId={trip.tripId} title={trip.title} onClose={() => setInvite(false)} />}
    </div>
  );
}
