import React, { useEffect, useState } from 'react';
import AppShell from './AppShell';
import { authFetch } from '../utils/api';
import { Card, Button, Field, Tag, PageTitle } from './ui';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function Settlement({ trip, settlements = [], currentUser: me, onMarkPaid, onConfirmSettlement, onRejectSettlement, onRecordPayment, onBack, onMyTrips, onMembers }) {
  const [isHost, setIsHost] = useState(false);
  const [details, setDetails] = useState(false);

  useEffect(() => {
    authFetch(`${API_URL}/api/trips/${trip.tripId}/manage`).then((r) => setIsHost(r.ok)).catch(() => {});
  }, [trip.tripId]);

  const person = (name) => trip.participants.find((p) => p.name === name);
  const you = (name) => (name === me ? 'You' : name);
  const expenses = trip.expenses || [];
  const spends = expenses.filter((e) => !e.isSettlement);
  const mine = spends.filter((e) => e.splitAmong.includes(me));
  const add = (list, f) => list.reduce((t, x) => t + f(x), 0);
  const paid = add(spends.filter((e) => e.paidBy === me), (e) => e.amount);
  const share = add(mine, (e) => e.amount / e.splitAmong.length);
  const sent = add(expenses.filter((e) => e.isSettlement && e.paidBy === me), (e) => e.amount);
  const got = add(expenses.filter((e) => e.isSettlement && e.splitAmong.includes(me)), (e) => e.amount);
  const net = paid - share + sent - got;

  const summary = [`${trip.title}: payments to settle`, ...settlements.map((s) => `${s.from} pays ${s.to} ${money(s.amount)}`)].join('\n');
  const line = (label, value) => (
    <div className="flex justify-between gap-3 text-sm"><span>{label}</span><strong>{value}</strong></div>
  );

  const actions = (s) => {
    const payer = person(s.from);
    const receiver = person(s.to);
    const history = (trip.settlementRequests || []).filter((r) => r.from === s.from && r.to === s.to);
    const last = history[history.length - 1];
    const pending = last?.status === 'awaiting_confirmation' ? last : null;

    if (payer?.isGuest) {
      return s.to === me || isHost ? (
        <Button onClick={() => window.confirm(`Has ${s.to === me ? 'this money reached you' : s.to + ' received this money'}?`) && onRecordPayment(s.from, s.to, s.amount)}>
          Mark received
        </Button>
      ) : <span className="text-[13px]">Not recorded yet</span>;
    }
    if (pending) {
      return s.to === me || (receiver?.isGuest && isHost) ? (
        <>
          <span className="text-[13px]">Marked as paid: {money(pending.amount)}. Received?</span>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => onConfirmSettlement(pending.settlementId)}>Confirm received</Button>
            <Button secondary className="flex-1" onClick={() => onRejectSettlement(pending.settlementId)}>Not received</Button>
          </div>
        </>
      ) : <span className="text-[13px]">Waiting for confirmation</span>;
    }
    if (s.from !== me) return <span className="text-[13px]">Not paid yet</span>;
    return (
      <>
        {last?.status === 'rejected' && <span className="text-[13px] text-owe">{s.to} did not receive your last payment.</span>}
        {receiver?.upiId ? (
          <Button secondary onClick={() => navigator.clipboard.writeText(receiver.upiId).then(() => alert('UPI ID copied'))}>
            Copy UPI ID ({receiver.upiId})
          </Button>
        ) : <span className="text-[13px]">No UPI ID, pay in cash</span>}
        <Button onClick={() => onMarkPaid(s)}>Mark as paid</Button>
      </>
    );
  };

  const nav = [
    { label: 'My Trips', onClick: onMyTrips },
    { label: 'Dashboard', onClick: onBack },
    { label: 'Settle up', active: true },
    { label: 'Members', onClick: onMembers },
  ];

  return (
    <AppShell items={nav}>
      <div className="max-w-5xl mx-auto flex flex-col gap-4">
        <PageTitle title="Settle up" sub={trip.title} />
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          <Card>
            <h2 className="font-semibold">To settle up: {settlements.length} payments</h2>
            {settlements.length === 0 && <p className="text-sm text-muted">Nothing to pay right now.</p>}
            {settlements.map((s) => (
              <div key={s.from + s.to} className="bg-soft rounded-2xl p-3 flex flex-col gap-2">
                <div className="flex justify-between gap-2 font-semibold">
                  <span>{you(s.from)} {person(s.from)?.isGuest && <Tag>Guest</Tag>} → {you(s.to)} {person(s.to)?.isGuest && <Tag>Guest</Tag>}</span>
                  <span>{money(s.amount)}</span>
                </div>
                {actions(s)}
              </div>
            ))}
            {settlements.length > 0 && (
              <>
                <Button secondary onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(summary)}`, '_blank')}>Share summary on WhatsApp</Button>
                <p className="text-[13px] text-muted">Simplified to fewer payments.</p>
              </>
            )}
          </Card>

          <Card>
            <h2 className="font-semibold">{net >= 0 ? 'Why do you get' : 'Why do you owe'} {money(Math.abs(net))}?</h2>
            {line('You paid for expenses', money(paid))}
            {line('Your share', `− ${money(share)}`)}
            {sent > 0 && line('Payments you made', `+ ${money(sent)}`)}
            {got > 0 && line('Payments you received', `− ${money(got)}`)}
            {line(net >= 0 ? 'You get back' : 'You owe', money(Math.abs(net)))}
            <Button secondary onClick={() => setDetails(!details)}>{details ? 'Hide details' : 'See details'}</Button>
            {details && mine.map((e) => (
              <div key={e.expenseId}>{line(`${e.description} (${money(e.amount)} ÷ ${e.splitAmong.length})`, money(e.amount / e.splitAmong.length))}</div>
            ))}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
