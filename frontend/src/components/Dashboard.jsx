import React, { useState, useMemo } from 'react';
import InviteModal from './InviteModal';
import { 
  WifiOff, 
  Plus, 
  Receipt, 
  Share2, 
  RefreshCw, 
  ArrowUpRight, 
  CheckCircle2, 
  XCircle, 
  LayoutDashboard, 
  Wallet, 
  LogOut,
  UserCheck
} from 'lucide-react';
import ExpenseModal from './ExpenseModal';
import UpiEditor from './UpiEditor';
import EditExpense from './EditExpense';

export default function Dashboard({ 
  trip = { title: 'Untitled Trip', tripId: 'N/A', participants: [], expenses: [], settlementRequests: [] }, 
  settlements = [], 
  isOnline = true, 
  isSyncing = false, 
  onAddExpense, 
  confirmSettlement,
  rejectSettlement,
  onNavigateToSettlement,
  onLeaveTrip,
  currentUser = ''
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [showInvite, setShowInvite] = useState(false);

  const activeUser = currentUser || trip?.currentUser || trip?.name || trip?.hostName || 'User';
  const participantsList = trip?.participants || [];
  const expensesList = trip?.expenses || [];
  const pendingRequests = trip?.settlementRequests || [];

  const totalTripExpenses = useMemo(() => {
    return expensesList
      .filter((e) => !e.isSettlement)
      .reduce((acc, e) => acc + (parseFloat(e.amount) || 0), 0);
  }, [expensesList]);

  const perPersonShare = useMemo(() => {
    const count = participantsList.length || 1;
    return totalTripExpenses / count;
  }, [totalTripExpenses, participantsList.length]);

  const netBalance = useMemo(() => {
    const myDebts = settlements.filter((s) => s.from?.trim().toLowerCase() === activeUser?.trim().toLowerCase());
    const myReceivables = settlements.filter((s) => s.to?.trim().toLowerCase() === activeUser?.trim().toLowerCase());
    const owed = myDebts.reduce((sum, item) => sum + item.amount, 0);
    const receivable = myReceivables.reduce((sum, item) => sum + item.amount, 0);
    return receivable - owed;
  }, [settlements, activeUser]);


  const handleExpenseSubmit = (expenseData) => {
    if (onAddExpense) {
      onAddExpense(expenseData);
    }
    setIsModalOpen(false);
  };

  const currentUserData = participantsList.find(
    (p) => p.name?.trim().toLowerCase() === activeUser?.trim().toLowerCase()
  );

  return (
    <div className="flex min-h-screen bg-[#f5f3ec]">
      {/* --- SIDEBAR (Updated to only include Dashboard & Settlement Hub) --- */}
      <aside className="w-64 bg-[#232b36] text-slate-300 flex flex-col justify-between shrink-0 hidden md:flex border-r border-slate-800">
        <div className="p-5 space-y-8">
          <div className="flex items-center space-x-3">
            
            <span className="font-bold text-white text-base tracking-tight">SmartSettle Engine</span>
          </div>

          <nav className="space-y-1 text-sm font-semibold">
            <button className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl bg-slate-700/50 text-white font-bold">
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </button>
            <button onClick={onNavigateToSettlement} className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl hover:bg-slate-800 hover:text-white transition-colors">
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
              onClick={onLeaveTrip}
              title="Leave Trip"
              className="p-2 hover:bg-rose-500/20 hover:text-rose-400 rounded-lg text-slate-400 transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 flex flex-col min-w-0">
        {!isOnline && (
          <div className="bg-amber-500 text-white px-4 py-2 text-xs font-bold text-center flex items-center justify-center space-x-2">
            <WifiOff size={16} />
            <span>OFFLINE MODE — Expenses will save locally and sync automatically when signal returns.</span>
          </div>
        )}

        {isSyncing && (
          <div className="bg-indigo-600 text-white px-4 py-2 text-xs font-bold text-center flex items-center justify-center space-x-2 animate-pulse">
            <RefreshCw size={16} className="animate-spin" />
            <span>Syncing offline transactions with group ledger...</span>
          </div>
        )}

        <header className="px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-serif font-black text-slate-900 tracking-tight">
              {trip?.title || 'Goa Beach Trip'}
            </h1>
            <span className="bg-[#f0ece1] text-slate-700 text-xs font-mono font-bold px-3 py-1 rounded-full border border-slate-300/60">
              Code: {trip?.tripId || 'GOA-2026'}
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 bg-white px-3 py-1.5 rounded-full shadow-xs border border-slate-200">
              <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                {activeUser.charAt(0)}
              </div>
              <span className="text-xs font-bold text-slate-800">{activeUser}</span>
            </div>
            <button
              onClick={onLeaveTrip}
              className="text-xs text-rose-600 font-bold px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50"
            >
              Exit
            </button>
          </div>
        </header>

        <main className="flex-1 px-6 pb-28 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 xl:col-span-8 space-y-6">
            <div className="bg-[#2a3040] text-white rounded-3xl p-6 shadow-lg relative overflow-hidden space-y-6">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Trip Spend</p>
                  <h2 className="text-4xl font-black font-mono">₹{totalTripExpenses.toFixed(2)}</h2>
                </div>

                <div className="bg-[#51634b] px-4 py-2 rounded-2xl border border-white/10 text-right">
                  <p className="text-[10px] text-emerald-200 uppercase tracking-wider font-bold">Fair Share / Person</p>
                  <p className="text-base font-black text-emerald-300">₹{perPersonShare.toFixed(2)}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-700/60 flex justify-between items-center text-xs text-slate-300">
                <div className="space-x-1">
                  <span>Logged by: <strong className="text-white">{activeUser}</strong></span>
                  <span className="mx-1">•</span>
                  <span>
                    Your Net Position: <strong className="text-white">
                      ₹{Math.abs(netBalance).toFixed(2)} {netBalance > 0 ? '(Owed to you)' : netBalance < 0 ? '(You owe)' : '(You are completely even!)'}
                    </strong>
                  </span>
                </div>
                <button 
                  onClick={onNavigateToSettlement} 
                  className="text-slate-300 hover:text-white font-semibold flex items-center space-x-1 text-xs"
                >
                  <span>View Calculations</span>
                  <ArrowUpRight size={14} />
                </button>
              </div>
            </div>

            {pendingRequests.filter(req => req.status === 'awaiting_confirmation').map((req) => {
              const isRecipient = req.to?.trim().toLowerCase() === activeUser?.trim().toLowerCase();
              const isPayer = req.from?.trim().toLowerCase() === activeUser?.trim().toLowerCase();
              if (!isRecipient && !isPayer) return null;

              return (
                <div key={req.settlementId} className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-5 shadow-xs space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">
                        Payment Verification Needed
                      </span>
                      <p className="text-sm font-bold text-slate-800 mt-2">
                        {isPayer ? `You paid ${req.to}` : `${req.from} marked payment to you`}
                      </p>
                      <p className="text-xl font-black text-amber-950 font-mono">₹{parseFloat(req.amount).toFixed(2)}</p>
                    </div>
                  </div>

                  {isRecipient ? (
                    <div className="flex space-x-2 pt-1">
                      <button
                        onClick={() => confirmSettlement && confirmSettlement(req.settlementId)}
                        className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center space-x-1 transition-all"
                      >
                        <CheckCircle2 size={16} />
                        <span>Confirm Received</span>
                      </button>
                      <button
                        onClick={() => rejectSettlement && rejectSettlement(req.settlementId)}
                        className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center space-x-1 transition-all"
                      >
                        <XCircle size={16} />
                        <span>Reject</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-amber-800 bg-amber-100/60 p-2 rounded-lg italic">
                      Waiting for <strong>{req.to}</strong> to confirm receipt on their device...
                    </p>
                  )}
                </div>
              );
            })}

            <div className="bg-[#f0ece1] rounded-3xl p-6 border border-slate-300/60 min-h-[250px] flex flex-col justify-between">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Activity Feed & Actions</h3>

              {expensesList.length === 0 ? (
                <div className="flex-1 border-2 border-dashed border-slate-300/80 rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-2">
                  <div className="p-3 bg-white/60 rounded-2xl shadow-xs">
                    <Receipt size={32} className="text-slate-400" />
                  </div>
                  <p className="text-sm font-bold text-slate-700">No expenses added yet</p>
                  <p className="text-xs text-slate-500 max-w-xs">
                    Tap 'Log Expense' below to add your first purchase.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {expensesList.slice().reverse().map((item, idx) => {
                    const numericAmount = parseFloat(item.amount || 0);
                    const splitCount = item.splitAmong?.length || participantsList.length || 1;

                    return (
                      <div key={item.expenseId || item.id || idx} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                        <div className="space-y-0.5">
                          <p className="text-sm font-bold text-slate-800">{item.description || 'Expense'}</p>
                          <p className="text-xs text-slate-500">
                            Paid by <span className="font-semibold text-slate-700">{item.paidBy || 'Unknown'}</span> • Split among {splitCount} people
                            {item.addedBy && <> • Added by {item.addedBy}</>}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-base font-black text-slate-900 font-mono">₹{numericAmount.toFixed(2)}</span>
                          <div>
                            {item.editedAt && <span className="text-[10px] text-slate-400 mr-2">edited</span>}
                            <EditExpense tripId={trip.tripId} expense={item} participants={participantsList} me={activeUser} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 xl:col-span-4 space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Trip Setup & Management</h3>

            <div className="bg-[#3b5042] text-white rounded-3xl p-5 space-y-4 shadow-md">
              <h4 className="text-xs font-bold text-emerald-200 uppercase tracking-wider">Trip Details</h4>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-emerald-100/80 mb-1">Trip Name</label>
                  <div className="w-full bg-[#f7f5ee] text-slate-900 px-3 py-2 rounded-xl text-xs font-bold border border-slate-300">
                    {trip?.title || 'Goa Beach Trip'}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-emerald-100/80 mb-1">Trip ID Code</label>
                  <div className="w-full bg-[#f7f5ee] text-slate-900 px-3 py-2 rounded-xl text-xs font-mono font-bold border border-slate-300">
                    {trip?.tripId || 'GOA-2026'}
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <h5 className="text-xs font-bold text-emerald-200 uppercase tracking-wider mb-2">My Info</h5>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[9px] uppercase font-bold text-emerald-100/80 mb-1">Your Name</label>
                    <div className="bg-[#f7f5ee] text-slate-900 px-3 py-2 rounded-xl text-xs font-bold truncate border border-slate-300">
                      {activeUser}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] uppercase font-bold text-emerald-100/80 mb-1">UPI ID</label>
                    <UpiEditor tripId={trip.tripId} upiId={currentUserData?.upiId} />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#3b5042] text-white rounded-3xl p-5 space-y-4 shadow-md">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-emerald-200 uppercase tracking-wider">
                  Participants ({participantsList.length})
                </h4>
                <button 
                  onClick={() => setShowInvite(true)}   
                  className="text-xs font-bold bg-[#f7f5ee]/10 hover:bg-[#f7f5ee]/20 text-emerald-100 px-3 py-1 rounded-full border border-emerald-300/30 flex items-center space-x-1 transition-colors"
                >
                  <Share2 size={12} />
                  <span>Invite</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                {participantsList.map((p, idx) => {
                  const isCurrentUser = p.name?.trim().toLowerCase() === activeUser?.trim().toLowerCase();
                  return (
                    <div key={p.name || idx} className="flex flex-col items-center text-center space-y-1">
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-[#f7f5ee] text-[#3b5042] font-black text-sm flex items-center justify-center shadow-xs border-2 border-emerald-300">
                          {p.name?.charAt(0).toUpperCase()}
                        </div>
                        {isCurrentUser && (
                          <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 border border-[#3b5042]">
                            <UserCheck size={10} />
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-emerald-100 max-w-[60px] truncate">
                        {isCurrentUser ? 'You' : p.name}
                      </span>
                      {isCurrentUser && (
                        <span className="text-[9px] text-emerald-300 font-normal">({p.name})</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      </div>

      <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-4">
        <div className="bg-[#1e2330] p-2 rounded-full shadow-2xl flex items-center space-x-3 border border-slate-700/60 max-w-md w-full">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex-1 py-3 bg-[#2d3a8c] hover:bg-[#3848b0] text-white font-bold text-sm rounded-full shadow-md flex items-center justify-center space-x-2 transition-all active:scale-95"
          >
            <Plus size={18} />
            <span>Log Expense</span>
          </button>

          <button
            onClick={onNavigateToSettlement}
            className="flex-1 py-3 bg-[#161a23] hover:bg-[#232938] text-white font-bold text-sm rounded-full shadow-md flex items-center justify-center space-x-2 transition-all active:scale-95"
          >
            <span>Settle Up</span>
          </button>
        </div>
      </div>
      
      {showInvite && (
        <InviteModal tripId={trip.tripId} title={trip.title} onClose={() => setShowInvite(false)} />
      )}

      {isModalOpen && (
        <ExpenseModal
          participants={participantsList}
          currentUser={activeUser}
          onClose={() => setIsModalOpen(false)}
          onSubmitExpense={handleExpenseSubmit}
        />
      )}
    </div>
  );
}