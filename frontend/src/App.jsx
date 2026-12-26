import React, { useState } from 'react';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import Settlement from './components/Settlement';
import WaitingRoom from './components/WaitingRoom';
import MyTrips from './components/MyTrips';
import PendingMembers from './components/PendingMembers';
import { useSmartSettle } from './hooks/useSmartSettle';
import { PendingSettlementModal } from './components/PendingSettlementModal';
import { getCachedTrip, cacheTripLocally, clearCachedTrip } from './utils/offlineStorage';
import { authFetch } from './utils/api';
import HostControls from './components/HostControls';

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
  const [currentView, setCurrentView] = useState(() => {
    if (savedTrip()) return 'dashboard';
    return new URLSearchParams(window.location.search).get('join') ? 'onboarding' : 'mytrips';
  });
  const [waitingFor, setWaitingFor] = useState(null);

  const {
    trip, settlements, isOnline, isSyncing, addExpense,
    initiateSettlement, confirmSettlement, rejectSettlement,
  } = useSmartSettle(initialTrip);

  const openTrip = (tripData) => {
    localStorage.setItem(`ss_trip_${tripData.tripId}`, JSON.stringify(tripData));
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

  // From My Trips: use the server, or the saved copy when offline
  const openFromList = async (t) => {
    try {
      await enterTrip(t.tripId, t);
    } catch {
      const saved = localStorage.getItem(`ss_trip_${t.tripId}`);
      if (saved) openTrip(JSON.parse(saved));
      else alert('Open this trip once while online first.');
    }
  };

  const activeTrip = trip || initialTrip;
  const inTrip = currentView === 'dashboard' || currentView === 'settlement';
  const currentUser = activeTrip?.currentUser || activeTrip?.name || activeTrip?.hostName || 'User';

  // Payments are never queued, so block them while offline
  const needsInternet = (action) => (...args) =>
    isOnline ? action(...args) : alert('You need internet for payments.');

  const markPaid = needsInternet(initiateSettlement);
  const confirmPayment = needsInternet(confirmSettlement);
  const rejectPayment = needsInternet(rejectSettlement);

  return (
    <div className="min-h-screen bg-slate-50">
      {inTrip && activeTrip && (
        <>
          <PendingMembers tripId={activeTrip.tripId} />
          <HostControls tripId={activeTrip.tripId} />
          <PendingSettlementModal
            trip={activeTrip}
            currentUser={currentUser}
            confirmSettlement={confirmPayment}
            rejectSettlement={rejectPayment}
          />
        </>
      )}

      {currentView === 'mytrips' && (
        <MyTrips onOpen={openFromList} onNew={() => setCurrentView('onboarding')} />
      )}

      {currentView === 'onboarding' && (
        <>
          <button
            onClick={() => setCurrentView('mytrips')}
            className="fixed top-4 left-4 z-10 text-sm font-bold text-white"
          >
            ← My Trips
          </button>
          <Onboarding onCreateTrip={handleCreateTrip} onJoinTrip={handleJoinTrip} />
        </>
      )}

      {currentView === 'waiting' && (
        <WaitingRoom
          tripId={waitingFor}
          onApproved={(data) => enterTrip(waitingFor, data)}
          onCancel={() => setCurrentView('mytrips')}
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
          confirmSettlement={confirmPayment}
          rejectSettlement={rejectPayment}
          onNavigateToSettlement={() => setCurrentView('settlement')}
          onLeaveTrip={() => {
            localStorage.setItem(`ss_trip_${activeTrip.tripId}`, JSON.stringify(activeTrip));
            clearCachedTrip();
            setInitialTrip(null);
            setCurrentView('mytrips');
          }}
        />
      )}

      {currentView === 'settlement' && activeTrip && (
        <Settlement
          trip={activeTrip}
          settlements={settlements}
          currentUser={currentUser}
          onMarkPaid={markPaid}
          onConfirmSettlement={confirmPayment}
          onRejectSettlement={rejectPayment}
          onBack={() => setCurrentView('dashboard')}
        />
      )}
    </div>
  );
}

export default App;
