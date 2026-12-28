import React, { useEffect, useState } from 'react';
import { askConfirm } from './dialog';
import { money, nice } from './format';
import { authFetch } from '../utils/api';
import { Card, Button, Tag } from './ui';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function Balances({ trip, settlements = [], currentUser: me, onMarkPaid, onConfirmSettlement, onRejectSettlement, onRecordPayment }) {
  const [isHost, setIsHost] = useState(false);

  useEffect(() => {
    authFetch(`${API_URL}/api/trips/${trip.tripId}/manage`).then((r) => setIsHost(r.ok)).catch(() => {});
  }, [trip.tripId]);

  const person = (name) => trip.participants.find((p) => p.name === name);
  const you = (name) => (name === me ? 'You' : nice(name));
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
        <Button onClick={async () => (await askConfirm(`Has ${s.to === me ? 'this money reached you' : s.to + ' received this money'}?`)) && onRecordPayment(s.from, s.to, s.amount)}>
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

  const skipped = (e) => trip.participants.filter((p) => !e.splitAmong.includes(p.name)).map((p) => nice(p.name));
  const row = (label, value, sub) => (
    <div className="flex justify-between gap-3 text-sm">
      <span>{label}{sub && <span className="block text-[13px] text-muted">{sub}</span>}</span>
      <strong>{value}</strong>
    </div>
  );

  return (
    <div className="grid gap-4 md:grid-cols-2 items-start">
          <Card>
            <h2 className="font-semibold">To settle up: {settlements.length} payments</h2>
            {settlements.length === 0 && <p className="text-sm text-muted">Nothing to pay right now.</p>}
            {[
              ['Your payments', settlements.filter((s) => s.from === me || s.to === me)],
              ['Everyone else', settlements.filter((s) => s.from !== me && s.to !== me)],
            ].map(([heading, list]) =>
              list.length > 0 && (
                <div key={heading} className="flex flex-col gap-2">
                  <h3 className="text-[13px] font-semibold text-muted">{heading}</h3>
                  {list.map((s) => (
                  <div key={s.from + s.to} className="bg-soft rounded-2xl p-3 flex flex-col gap-2">
                    <div className="flex justify-between gap-2 font-semibold">
                      <span>{you(s.from)} {person(s.from)?.isGuest && <Tag>Guest</Tag>} → {you(s.to)} {person(s.to)?.isGuest && <Tag>Guest</Tag>}</span>
                      <span>{money(s.amount)}</span>
                    </div>
                    {actions(s)}
                  </div>
                  ))}
                </div>
              )
            )}
            {settlements.length > 0 && (
              <>
                <Button secondary onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(summary)}`, '_blank')}>Share summary on WhatsApp</Button>
                <p className="text-[13px] text-muted">Simplified to fewer payments.</p>
              </>
            )}
          </Card>

      <Card>
        <h2 className="font-semibold">{net >= 0 ? 'Why do you get' : 'Why do you owe'} {money(Math.abs(net))}?</h2>
        <span className="text-[13px] text-muted">Your share of each expense</span>
        {mine.map((e) => (
          <div key={e.expenseId}>
            {row(e.description, money(e.amount / e.splitAmong.length),
              `${money(e.amount)} ÷ ${e.splitAmong.length} people${skipped(e).length ? ` (not ${skipped(e).join(', ')})` : ''}`)}
          </div>
        ))}
        <hr className="border-soft" />
        {row('Your total share', money(share))}
        {row('You paid', money(paid))}
        {sent > 0 && row('Payments you made', money(sent))}
        {got > 0 && row('Payments you received', money(got))}
        <hr className="border-ink" />
        {row(net >= 0 ? 'You get back' : 'You owe', money(Math.abs(net)))}
      </Card>
    </div>
  );
}
