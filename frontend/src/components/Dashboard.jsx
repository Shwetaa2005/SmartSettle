import React, { useState } from 'react';
import InviteModal from './InviteModal';
import ExpenseModal from './ExpenseModal';
import UpiEditor from './UpiEditor';
import EditExpense from './EditExpense';
import AppShell from './AppShell';
import { Card, Button, Tag, PageTitle } from './ui';

const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function Dashboard({
  trip,
  settlements = [],
  isOnline = true,
  isSyncing = false,
  onAddExpense,
  confirmSettlement,
  rejectSettlement,
  onNavigateToSettlement,
  onLeaveTrip,
  onNavigateToMembers,
  currentUser = '',
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [showInvite, setShowInvite] = useState(false);

  const me = currentUser || trip?.currentUser || trip?.name || trip?.hostName || 'User';
  const people = trip?.participants || [];
  const expenses = trip?.expenses || [];
  const spends = expenses.filter((e) => !e.isSettlement);
  const total = spends.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  // Only the expenses I'm part of
  const myShare = spends.reduce(
    (sum, e) => (e.splitAmong?.includes(me) ? sum + Number(e.amount) / e.splitAmong.length : sum),
    0
  );

  const owe = settlements.filter((s) => s.from === me);
  const due = settlements.filter((s) => s.to === me);
  const sum = (list) => list.reduce((t, s) => t + s.amount, 0);
  const net = sum(due) - sum(owe);
  const unknown = !isOnline && settlements.length === 0 && spends.length > 0;
  const requests = (trip?.settlementRequests || []).filter(
    (r) => r.status === 'awaiting_confirmation' && (r.from === me || r.to === me)
  );
  const you = (name) => (name === me ? 'You' : name);

  const nav = [
    { label: 'My Trips', onClick: onLeaveTrip },
    { label: 'Dashboard', active: true },
    { label: 'Settle up', onClick: onNavigateToSettlement },
    { label: 'Members', onClick: onNavigateToMembers },
  ];

  return (
    <AppShell items={nav}>
      <div className="max-w-5xl mx-auto flex flex-col gap-4 pb-28 md:pb-0">
        <div className="flex items-center justify-between gap-3">
          <PageTitle title={trip.title} sub={`${people.length} travellers • ${trip.tripId}`} />
          <Button className="hidden md:block" onClick={() => setShowAdd(true)}>+ Add expense</Button>
        </div>

        {!isOnline && <p className="rounded-2xl bg-amber-100 text-amber-900 text-sm p-3">You're offline. Expenses are saved and will sync later.</p>}
        {isSyncing && <p className="rounded-2xl bg-soft text-sm p-3">Syncing your expenses…</p>}

        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] items-start">
          <div className="flex flex-col gap-4 min-w-0">
            <section className="bg-soft rounded-[20px] p-5 flex flex-col gap-2">
              <span className="text-sm">{unknown ? 'Your balance' : net > 0 ? 'You are owed' : net < 0 ? 'You owe' : 'You are all settled'}</span>
              <span className="text-4xl font-semibold">{unknown ? '—' : money(Math.abs(net))}</span>
              <span className="text-sm">
                {unknown
                  ? 'Updates when you are online'
                  : [...due.map((s) => `${s.from} ${money(s.amount)}`), ...owe.map((s) => `To ${s.to} ${money(s.amount)}`)].join(' • ')}
              </span>
              <Button className="self-start" onClick={onNavigateToSettlement}>Settle up</Button>
            </section>

            <div className="grid grid-cols-2 gap-3">
              <Card><span className="text-[13px] text-muted">Trip spend</span><span className="text-2xl font-semibold">{money(total)}</span></Card>
              <Card><span className="text-[13px] text-muted">Your share</span><span className="text-2xl font-semibold">{money(myShare)}</span></Card>
            </div>

            {requests.map((r) => (
              <Card key={r.settlementId}>
                <strong>{r.to === me ? `${r.from} says they paid you` : `You paid ${r.to}`} {money(r.amount)}</strong>
                {r.to === me ? (
                  <div className="flex gap-2">
                    <Button className="flex-1" onClick={() => confirmSettlement(r.settlementId)}>Confirm received</Button>
                    <Button secondary className="flex-1" onClick={() => rejectSettlement(r.settlementId)}>Not received</Button>
                  </div>
                ) : (
                  <span className="text-sm text-muted">Waiting for {r.to} to confirm.</span>
                )}
              </Card>
            ))}

            <h2 className="font-semibold">Activity</h2>
            {expenses.length === 0 && <p className="text-sm text-muted">No expenses yet. Add your first one.</p>}
            {expenses.slice().reverse().map((e) => (
              <div key={e.expenseId} className="bg-white rounded-2xl p-3 flex items-center gap-3">
                <div className="size-10 shrink-0 rounded-full bg-soft flex items-center justify-center font-semibold">
                  {e.isSettlement ? '₹' : e.description?.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold break-words">{e.isSettlement ? `${you(e.paidBy)} paid ${you(e.splitAmong?.[0])}` : e.description}</p>
                  <p className="text-[13px] text-muted">
                    {e.isSettlement ? 'Payment' : `${you(e.paidBy)} paid • ${e.splitAmong?.length} people`}
                    {e.addedBy && ` • added by ${e.addedBy}`}
                    {e.editedAt && ' • edited'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{money(e.amount)}</p>
                  <EditExpense tripId={trip.tripId} expense={e} participants={people} me={me} />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            <Card>
              <h2 className="font-semibold">Travellers</h2>
              {people.map((p) => {
                const s = owe.find((x) => x.to === p.name) || due.find((x) => x.from === p.name);
                return (
                  <div key={p.name} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{p.name === me ? `You (${p.name})` : p.name}</span>
                      {p.isGuest && <Tag>Guest</Tag>}
                    </span>
                    {s && <span className="text-muted">{s.to === p.name ? `you owe ${money(s.amount)}` : `owes you ${money(s.amount)}`}</span>}
                  </div>
                );
              })}
              <Button secondary onClick={() => setShowInvite(true)}>Invite friends</Button>
            </Card>

            <Card>
              <h2 className="font-semibold">Your UPI ID</h2>
              <UpiEditor tripId={trip.tripId} upiId={people.find((p) => p.name === me)?.upiId} />
            </Card>
          </div>
        </div>
      </div>

      <div className="md:hidden fixed bottom-[72px] inset-x-4 z-30">
        <Button className="w-full shadow-lg" onClick={() => setShowAdd(true)}>+ Add expense</Button>
      </div>

      {showInvite && <InviteModal tripId={trip.tripId} title={trip.title} onClose={() => setShowInvite(false)} />}
      {showAdd && (
        <ExpenseModal participants={people} currentUser={me} onClose={() => setShowAdd(false)} onSubmitExpense={onAddExpense} />
      )}
    </AppShell>
  );
}
