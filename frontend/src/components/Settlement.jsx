import React, { useState } from 'react';
import { 
  ArrowLeft, 
  ExternalLink, 
  CheckCircle, 
  Clock, 
  ArrowUpRight, 
  ArrowDownLeft, 
  AlertTriangle,
  LayoutDashboard,
  Wallet,
  LogOut,
  CheckCircle2
} from 'lucide-react';

export default function Settlement({ 
  trip = { title: 'Trip', participants: [] }, 
  settlements = [], 
  currentUser = '', 
  onBack,
  onMarkPaid,
  initiateSettlement,
  onConfirmSettlement,
  confirmSettlement,
  onRejectSettlement,
  rejectSettlement
}) {
  const [pendingHandshakes, setPendingHandshakes] = useState({});
  const [showAllTransactions, setShowAllTransactions] = useState(false);

  const activeUser = currentUser || trip?.currentUser || trip?.name || trip?.hostName || 'User';

  // Helper to build native UPI deep link
  const generateUPILink = (payeeUpi, payeeName, amount) => {
    const cleanAmount = parseFloat(amount || 0).toFixed(2);
    const encodedName = encodeURIComponent(payeeName || '');
    const note = encodeURIComponent(`SmartSettle - ${trip?.title || 'Trip'}`);
    return `upi://pay?pa=${payeeUpi}&pn=${encodedName}&am=${cleanAmount}&cu=INR&tn=${note}`;
  };

  const handleMarkPaid = async (key, item) => {
    setPendingHandshakes((prev) => ({ ...prev, [key]: 'awaiting_confirmation' }));
    const markFn = onMarkPaid || initiateSettlement;
    if (markFn) {
      try {
        await markFn(item);
      } catch (error) {
        console.error('Failed to mark transaction as paid:', error);
      }
    }
  };

  const handleConfirmReceived = async (key, item, settlementId) => {
    setPendingHandshakes((prev) => ({ ...prev, [key]: 'settled' }));
    const confirmFn = onConfirmSettlement || confirmSettlement;
    if (confirmFn) {
      try {
        await confirmFn(settlementId || item);
      } catch (error) {
        console.error('Failed to confirm settlement:', error);
      }
    }
  };

  const handleReject = async (key, item, settlementId) => {
    setPendingHandshakes((prev) => ({ ...prev, [key]: 'unpaid' }));
    const rejectFn = onRejectSettlement || rejectSettlement;
    if (rejectFn) {
      try {
        await rejectFn(settlementId || item);
      } catch (error) {
        console.error('Failed to reject settlement:', error);
      }
    }
  };

  // Filter settlements specific to the logged-in user
  const myDebts = settlements.filter((s) => s.from?.trim().toLowerCase() === activeUser?.trim().toLowerCase());
  const myReceivables = settlements.filter((s) => s.to?.trim().toLowerCase() === activeUser?.trim().toLowerCase());

  // Calculate Net Personal Balance
  const totalOwed = myDebts.reduce((sum, item) => sum + item.amount, 0);
  const totalReceivable = myReceivables.reduce((sum, item) => sum + item.amount, 0);
  const netBalance = totalReceivable - totalOwed;

  return (
    <div className="flex min-h-screen bg-[#f5f3ec]">
      {/* --- SIDEBAR --- */}
      <aside className="w-64 bg-[#232b36] text-slate-300 flex flex-col justify-between shrink-0 hidden md:flex border-r border-slate-800">
        <div className="p-5 space-y-8">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 bg-amber-200/20 text-amber-300 rounded-xl flex items-center justify-center font-black">
              🤖
            </div>
            <span className="font-bold text-white text-base tracking-tight">SmartSettle Engine</span>
          </div>

          <nav className="space-y-1 text-sm font-semibold">
            <button onClick={onBack} className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl hover:bg-slate-800 hover:text-white transition-colors">
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </button>
            <button className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl bg-slate-700/50 text-white font-bold">
              <Wallet size={18} />
              <span>Settlement Hub</span>
            </button>
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                {activeUser.charAt(0)}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white max-w-[100px] truncate">{activeUser}</span>
                <span className="text-[10px] text-slate-400">Online</span>
              </div>
            </div>
            <button 
              onClick={onBack}
              title="Return to Dashboard"
              className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 flex flex-col min-w-0 pb-12">
        {/* Header */}
        <header className="px-6 py-5 border-b border-slate-300/40 bg-[#f5f3ec]">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex items-center space-x-1 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors bg-white/60 px-3 py-1.5 rounded-full border border-slate-300/60"
            >
              <ArrowLeft size={14} />
              <span>Back to Dashboard</span>
            </button>
            <h1 className="text-xl font-serif font-black text-slate-900 tracking-tight">Settlement Hub</h1>
            <div className="w-24" />
          </div>
        </header>

        <main className="max-w-4xl w-full mx-auto p-6 space-y-6">
          {/* Personal Balance Card */}
          <div className="bg-[#2a3040] text-white p-6 rounded-3xl shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Your Net Position</span>
              <span className="text-xs font-mono bg-slate-700/60 text-emerald-300 px-3 py-1 rounded-full border border-slate-600/50">
                User: {activeUser}
              </span>
            </div>

            <div>
              {netBalance > 0 ? (
                <h2 className="text-4xl font-black text-emerald-400 font-mono">+₹{netBalance.toFixed(2)}</h2>
              ) : netBalance < 0 ? (
                <h2 className="text-4xl font-black text-rose-400 font-mono">-₹{Math.abs(netBalance).toFixed(2)}</h2>
              ) : (
                <h2 className="text-4xl font-black text-slate-200 font-mono">₹0.00</h2>
              )}
              <p className="text-xs text-slate-400 mt-1 font-medium">
                {netBalance > 0
                  ? 'You are owed money overall from the group.'
                  : netBalance < 0
                  ? 'You owe money to group members.'
                  : 'You are completely even! No pending individual debts.'}
              </p>
            </div>
          </div>

          {/* Action Needed: Money You Owe */}
          {myDebts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1 flex items-center space-x-1.5">
                <ArrowUpRight size={16} className="text-rose-500" />
                <span>Payments You Need to Make</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {myDebts.map((item, idx) => {
                  const key = `${item.from}-${item.to}-${item.amount}`;
                  const matchingRequest = trip?.settlementRequests?.slice().reverse().find(
                    (r) => r.from?.trim().toLowerCase() === item.from?.trim().toLowerCase() &&
                           r.to?.trim().toLowerCase() === item.to?.trim().toLowerCase()
                  );

                  let currentStatus = item.status || 'unpaid';

                  if (matchingRequest) {
                    if (matchingRequest.status === 'awaiting_confirmation') {
                      currentStatus = 'awaiting_confirmation';
                    } else if (matchingRequest.status === 'rejected') {
                      currentStatus = 'unpaid';
                    } else if (matchingRequest.status === 'confirmed') {
                      currentStatus = 'settled';
                    }
                  } else if (pendingHandshakes[key]) {
                    currentStatus = pendingHandshakes[key];
                  }

                  const payeeInfo = trip.participants?.find((p) => p.name?.trim().toLowerCase() === item.to?.trim().toLowerCase());
                  const upiId = payeeInfo?.upiId;

                  return (
                    <div key={idx} className="bg-white rounded-2xl p-5 border border-rose-100 shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Pay To</p>
                          <p className="text-base font-black text-slate-800">{item.to}</p>
                        </div>
                        <span className="text-2xl font-black text-rose-600 font-mono">₹{item.amount.toFixed(2)}</span>
                      </div>

                      {currentStatus === 'unpaid' && (
                        <div className="space-y-2 pt-1">
                          {matchingRequest?.status === 'rejected' && (
                            <div className="bg-rose-50 border border-rose-200 p-2.5 rounded-xl flex items-start space-x-2">
                              <AlertTriangle size={15} className="text-rose-500 shrink-0 mt-0.5" />
                              <p className="text-[11px] font-semibold text-rose-700 leading-tight">
                                Payment request rejected by <strong className="font-bold">{item.to}</strong>. Please re-check payment details.
                              </p>
                            </div>
                          )}

                          {upiId ? (
                            <a
                              href={generateUPILink(upiId, item.to, item.amount)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-2.5 bg-[#51634b] hover:bg-[#3b5042] text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center space-x-2 transition-all"
                            >
                              <ExternalLink size={14} />
                              <span>Pay via UPI ({upiId})</span>
                            </a>
                          ) : (
                            <p className="text-xs text-amber-600 font-medium bg-amber-50 p-2 rounded-xl text-center">
                               Cash payment required (No UPI registered)
                            </p>
                          )}

                          <button
                            onClick={() => handleMarkPaid(key, item)}
                            className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
                          >
                            Mark as Paid / Sent
                          </button>
                        </div>
                      )}

                      {currentStatus === 'awaiting_confirmation' && (
                        <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-800 text-xs font-bold flex items-center justify-center space-x-2">
                          <Clock size={14} className="animate-spin" />
                          <span>Awaiting {item.to}'s confirmation</span>
                        </div>
                      )}

                      {currentStatus === 'settled' && (
                        <div className="bg-emerald-50 p-2.5 rounded-xl text-emerald-800 text-xs font-bold flex items-center justify-center space-x-1.5 border border-emerald-200">
                          <CheckCircle size={15} />
                          <span>Payment Settled</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Needed: Money Owed to You */}
          {myReceivables.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1 flex items-center space-x-1.5">
                <ArrowDownLeft size={16} className="text-emerald-600" />
                <span>Payments Coming to You</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {myReceivables.map((item, idx) => {
                  const key = `${item.from}-${item.to}-${item.amount}`;
                  const matchingRequest = trip?.settlementRequests?.find(
                    (r) => r.from?.trim().toLowerCase() === item.from?.trim().toLowerCase() &&
                           r.to?.trim().toLowerCase() === item.to?.trim().toLowerCase() &&
                           r.status === 'awaiting_confirmation'
                  );
                  const currentStatus = matchingRequest ? 'awaiting_confirmation' : (item.status || pendingHandshakes[key] || 'unpaid');

                  return (
                    <div key={idx} className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Owed By</p>
                          <p className="text-base font-black text-slate-800">{item.from}</p>
                        </div>
                        <span className="text-2xl font-black text-emerald-600 font-mono">₹{item.amount.toFixed(2)}</span>
                      </div>

                      {currentStatus === 'unpaid' && (
                        <p className="text-xs text-slate-500 italic bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                          Waiting for {item.from} to send payment.
                        </p>
                      )}

                      {currentStatus === 'awaiting_confirmation' && (
                        <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 space-y-2.5">
                          <p className="text-xs font-bold text-amber-900">
                            🔔 {item.from} marked this payment as paid. Please verify receipt.
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => handleConfirmReceived(key, item, matchingRequest?.settlementId)}
                              className="py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => handleReject(key, item, matchingRequest?.settlementId)}
                              className="py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold text-xs rounded-xl transition-all"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )}

                      {currentStatus === 'settled' && (
                        <div className="bg-emerald-50 p-2.5 rounded-xl text-emerald-800 text-xs font-bold flex items-center justify-center space-x-1.5 border border-emerald-200">
                          <CheckCircle size={15} />
                          <span>Payment Settled</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full Group Ledger Toggle */}
          <div className="pt-6 border-t border-slate-300/60 text-center">
            <button
              onClick={() => setShowAllTransactions(!showAllTransactions)}
              className="text-xs font-bold text-[#2a3040] hover:underline bg-white px-4 py-2 rounded-full border border-slate-300/70 shadow-xs"
            >
              {showAllTransactions ? 'Hide Full Group Ledger' : 'View Full Group Ledger'}
            </button>

            {showAllTransactions && (
              <div className="mt-4 space-y-2 text-left">
                {settlements.map((item, idx) => (
                  <div key={idx} className="bg-white p-3.5 rounded-2xl border border-slate-200/80 text-xs flex justify-between items-center">
                    <span className="font-semibold text-slate-700">{item.from} owes {item.to}</span>
                    <div className="flex items-center space-x-3">
                      <span className="font-bold font-mono text-slate-900">₹{item.amount.toFixed(2)}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.status === 'settled' ? 'bg-emerald-100 text-emerald-800' :
                        item.status === 'awaiting_confirmation' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {item.status || 'unpaid'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}