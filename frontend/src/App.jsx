import React, { useState } from 'react';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import Settlement from './components/Settlement';
import WaitingRoom from './components/WaitingRoom';
import PendingMembers from './components/PendingMembers';
import { useSmartSettle } from './hooks/useSmartSettle';
import { PendingSettlementModal } from './components/PendingSettlementModal';
import { getCachedTrip, cacheTripLocally, clearCachedTrip } from './utils/offlineStorage';
import { authFetch } from './utils/api';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

const post = (url, body) =>
  authFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

function App() {
  const savedTrip = () => {
    const code = new URLSearchParams(window.location.search).get('join')?.toUpperCase();
    const t = getCachedTrip();
    return code && t?.tripId !== code ? null : t;
  };
  const [initialTrip, setInitialTrip] = useState(savedTrip);
  const [currentView, setCurrentView] = useState(() => (savedTrip() ? 'dashboard' : 'onboarding'));
  const [waitingFor, setWaitingFor] = useState(null);

  const {
    trip, settlements, isOnline, isSyncing, addExpense,
    initiateSettlement, confirmSettlement, rejectSettlement,
  } = useSmartSettle(initialTrip);

  const openTrip = (tripData) => {
    cacheTripLocally(tripData);
    setInitialTrip(tripData);
    setCurrentView('dashboard');
    window.history.replaceState({}, '', '/');
  };

  const enterTrip = async (tripId, { name, upiId }) => {
    const res = await authFetch(`${API_URL}/api/trips/${tripId}`);
    const data = await res.json();
    if (!data.success) return alert(data.error || 'Could not open the trip');
    openTrip({ ...data.trip, currentUser: name, name, upiId });
  };

  const handleCreateTrip = async (form) => {
    try {
      const res = await post(`${API_URL}/api/trips`, form);
      const data = await res.json();
      if (!data.success) return alert(data.error || 'Failed to create trip');
      const name = form.hostName.trim();
      openTrip({ ...data.trip, currentUser: name, hostName: name, hostUpiId: form.hostUpiId });
    } catch (err) {
      console.error('Create Trip Error:', err);
      alert('Backend connection error.');
    }
  };

  const handleJoinTrip = async ({ tripId, name, upiId }) => {
    try {
      const res = await post(`${API_URL}/api/trips/${tripId}/join`, { name, upiId });
      const data = await res.json();
      if (!data.success) return alert(data.error || 'Trip not found');
      if (data.status === 'approved') return await enterTrip(tripId, data);
      setWaitingFor(tripId);
      setCurrentView('waiting');
    } catch (err) {
      console.error('Join Trip Error:', err);
      alert('Backend connection error.');
    }
  };

  const activeTrip = trip || initialTrip;
  const currentUser = activeTrip?.currentUser || activeTrip?.name || activeTrip?.hostName || 'User';

  return (
    <div className="min-h-screen bg-slate-50">
      {activeTrip && (
        <>
          <PendingMembers tripId={activeTrip.tripId} />
          <PendingSettlementModal
            trip={activeTrip}
            currentUser={currentUser}
            confirmSettlement={confirmSettlement}
            rejectSettlement={rejectSettlement}
          />
        </>
      )}

      {currentView === 'onboarding' && (
        <Onboarding onCreateTrip={handleCreateTrip} onJoinTrip={handleJoinTrip} />
      )}

      {currentView === 'waiting' && (
        <WaitingRoom
          tripId={waitingFor}
          onApproved={(data) => enterTrip(waitingFor, data)}
          onCancel={() => setCurrentView('onboarding')}
        />
      )}

      {currentView === 'dashboard' && activeTrip && (
        <Dashboard
          trip={activeTrip}
          settlements={settlements}
          isOnline={isOnline}
          isSyncing={isSyncing}
          currentUser={currentUser}
          onAddExpense={addExpense}
          confirmSettlement={confirmSettlement}
          rejectSettlement={rejectSettlement}
          onNavigateToSettlement={() => setCurrentView('settlement')}
          onLeaveTrip={() => {
            clearCachedTrip();
            setInitialTrip(null);
            setCurrentView('onboarding');
          }}
        />
      )}

      {currentView === 'settlement' && activeTrip && (
        <Settlement
          trip={activeTrip}
          settlements={settlements}
          currentUser={currentUser}
          onMarkPaid={initiateSettlement}
          onConfirmSettlement={confirmSettlement}
          onRejectSettlement={rejectSettlement}
          onBack={() => setCurrentView('dashboard')}
        />
      )}
    </div>
  );
}

export default App;
