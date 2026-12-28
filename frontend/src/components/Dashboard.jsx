import React, { useState, useEffect } from 'react';
import ExpenseModal from './ExpenseModal';
import EditExpense from './EditExpense';
import Balances from './Balances';
import PeoplePanel from './PeoplePanel';
import PendingMembers from './PendingMembers';
import { authFetch } from '../utils/api';
import { Button, PageTitle } from './ui';
import { money, nice, balanceOf } from './format';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

// The single trip screen
export default function Dashboard(props) {
  const { trip, settlements = [], isOnline, isSyncing, currentUser: me, onAddExpense, onBack } = props;
  const [tab, setTab] = useState('Expenses');
  const [adding, setAdding] = useState(false);
  const [showPeople, setShowPeople] = useState(false);

  // Remembered so the label stays right offline; the server still checks every action
  const hostKey = `ss_host_${trip.tripId}`;
  const [isHost, setIsHost] = useState(() => localStorage.getItem(hostKey) === '1');
  useEffect(() => {
    authFetch(`${API_URL}/api/trips/${trip.tripId}/manage`)
      .then((r) => {
        setIsHost(r.ok);
        localStorage.setItem(hostKey, r.ok ? '1' : '0');
      })
      .catch(() => {});
  }, [trip.tripId]);

  const people = trip.participants || [];
  const expenses = trip.expenses || [];
  const spends = expenses.filter((e) => !e.isSettlement);
  const total = spends.reduce((t, e) => t + Number(e.amount), 0);
  const share = spends.reduce((t, e) => (e.splitAmong.includes(me) ? t + e.amount / e.splitAmong.length : t), 0);
  const net = balanceOf(settlements, me);
  const unknown = !isOnline && settlements.length === 0 && spends.length > 0;
  const you = (n) => (n === me ? 'You' : nice(n));

  // Describes the latest edit, e.g. "amount ₹500 → ₹700"
  const changeNote = (e) => {
    const old = e.editHistory?.[e.editHistory.length - 1];
    if (!old) return '';
    const names = (list) => list.map(you).join(', ');
    const changes = [];
    if (old.amount !== e.amount) changes.push(`amount ${money(old.amount)} → ${money(e.amount)}`);
    if (old.description !== e.description) changes.push(`renamed from "${old.description}"`);
    if (old.paidBy !== e.paidBy) changes.push(`paid by ${you(old.paidBy)} → ${you(e.paidBy)}`);
    if (names([...old.splitAmong].sort()) !== names([...e.splitAmong].sort())) {
      changes.push(`split now: ${names(e.splitAmong)}`);
    }
    return changes.join(' • ');
  };

  return (
    <div className="min-h-screen bg-page text-ink p-4 pb-28 md:p-8">
      <div className="max-w-4xl mx-auto flex flex-col gap-4">
        <button type="button" onClick={onBack} className="self-start min-h-11 text-sm font-semibold text-brand">‹ My Trips</button>
        <div className="flex flex-wrap justify-between items-center gap-3">
          <PageTitle title={trip.title} sub={!isOnline ? 'Offline • changes will sync' : isSyncing ? 'Syncing…' : 'Synced'} />
          <div className="flex gap-2">
            <Button secondary onClick={() => setShowPeople(true)}>{isHost ? 'Manage members' : `Members (${people.length})`}</Button>
            <Button className="hidden md:block" onClick={() => setAdding(true)}>+ Add expense</Button>
          </div>
        </div>
        <PendingMembers tripId={trip.tripId} onReview={() => setShowPeople(true)} />

        <section className="bg-soft rounded-[20px] p-5">
          <p className="text-sm">{unknown ? 'Your balance' : net > 0 ? 'You get back' : net < 0 ? 'You owe' : 'You are all settled'}</p>
          <p className="text-4xl font-semibold">{unknown ? '—' : money(Math.abs(net))}</p>
          <p className="text-[13px]">Your share {money(share)} • trip {money(total)}</p>
        </section>

        <div className="grid grid-cols-2 gap-1 bg-soft rounded-2xl p-1">
          {['Expenses', 'Balances'].map((t) => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`min-h-10 rounded-xl text-sm font-semibold ${tab === t ? 'bg-white' : ''}`}>{t}</button>
          ))}
        </div>

        {tab === 'Balances' ? (
          <Balances {...props} />
        ) : (
          <div className="bg-white rounded-[20px] px-4 divide-y divide-soft">
            {expenses.length === 0 && <p className="py-4 text-sm text-muted">No expenses yet.</p>}
            {expenses.slice().reverse().map((e) => (
              <div key={e.expenseId} className="py-3 flex justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold break-words">{e.isSettlement ? `${you(e.paidBy)} paid ${you(e.splitAmong[0])}` : e.description}</p>
                  <p className="text-[13px] text-muted">
                    {e.isSettlement ? 'Payment' : `${you(e.paidBy)} paid • ${e.splitAmong.length} people`}
                    {e.addedBy && ` • added by ${you(e.addedBy)}`}
                    
                  </p>
                  {e.editedAt && (
                    <p className="text-[13px] text-owe break-words">
                      Edited: {changeNote(e) || 'details updated'}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-semibold">{money(e.amount)}</p>
                  <EditExpense tripId={trip.tripId} expense={e} participants={people} me={me} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-page p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button className="w-full min-h-12" onClick={() => setAdding(true)}>+ Add expense</Button>
      </div>

      {showPeople && <PeoplePanel trip={trip} currentUser={me} settlements={settlements} onClose={() => setShowPeople(false)} />}
      {adding && <ExpenseModal participants={people} currentUser={me} onClose={() => setAdding(false)} onSubmitExpense={onAddExpense} />}
    </div>
  );
}
