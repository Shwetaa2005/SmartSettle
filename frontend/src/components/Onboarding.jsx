import React, { useState } from 'react';
import { PlusCircle, LogIn, Compass } from 'lucide-react';
import { auth } from '../firebase';   

export default function Onboarding({ onCreateTrip, onJoinTrip }) {
  const joinCode = new URLSearchParams(window.location.search).get('join') || '';
  const [isCreating, setIsCreating] = useState(!joinCode);
  const [tripId, setTripId] = useState(joinCode);
  const [title, setTitle] = useState('');
  const [name, setName] = useState(auth.currentUser?.displayName || '');
  const [upiId, setUpiId] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isCreating) {
      const generatedId = tripId.trim().toUpperCase() || `TRIP-${Math.floor(1000 + Math.random() * 9000)}`;
      onCreateTrip({ tripId: generatedId, title, hostName: name, hostUpiId: upiId });
    } else {
      onJoinTrip({ tripId: tripId.trim().toUpperCase(), name, upiId });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#232b36]">
      <div className="w-full max-w-md bg-[#f7f5ee] rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 border border-slate-700/30">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-[#3b5042] text-white rounded-2xl mb-1 shadow-sm">
            <Compass size={32} />
          </div>
          <h1 className="text-2xl font-serif font-black tracking-tight text-slate-900">SmartSettle Engine</h1>
          <p className="text-xs text-slate-600 font-medium">Real-time collaborative group expense optimization</p>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 p-1 bg-slate-200/70 rounded-2xl text-xs font-bold text-slate-700">
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className={`py-2.5 rounded-xl transition-all ${isCreating ? 'bg-[#3b5042] text-white shadow-xs' : ''}`}
          >
            Create Trip
          </button>
          <button
            type="button"
            onClick={() => setIsCreating(false)}
            className={`py-2.5 rounded-xl transition-all ${!isCreating ? 'bg-[#3b5042] text-white shadow-xs' : ''}`}
          >
            Join Trip
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isCreating && (
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Trip Name</label>
              <input
                type="text"
                required
                placeholder="e.g., Goa Beach Trip"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#3b5042]"
              />
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Trip ID Code</label>
            <input
              type="text"
              placeholder={isCreating ? 'e.g., GOA-2026 (Optional)' : 'e.g., GOA-2026'}
              required={!isCreating}
              value={tripId}
              onChange={(e) => setTripId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#3b5042] uppercase tracking-wider"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Your Name</label>
            <input
              type="text"
              required
              placeholder="e.g., Amit"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#3b5042]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
              UPI ID <span className="text-slate-400 font-normal">(Optional for Cash)</span>
            </label>
            <input
              type="text"
              placeholder="e.g., name@okaxis"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#3b5042]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-[#2a3040] hover:bg-[#1e2330] text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all active:scale-[0.98]"
          >
            {isCreating ? <PlusCircle size={18} /> : <LogIn size={18} />}
            <span>{isCreating ? 'Start New Trip' : 'Join Trip Room'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}