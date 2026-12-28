import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { 
  getOfflineQueue, 
  queueOfflineExpense, 
  removeFromQueue,
  cacheTripLocally,
  clearCachedTrip
} from '../utils/offlineStorage';
import { auth } from '../firebase';
import { authFetch } from '../utils/api';
import { notify } from '../components/dialog';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

// Server list + expenses still waiting to be sent
const withPending = (serverExpenses, tripId) => {
  const saved = new Set(serverExpenses.map((e) => e.expenseId));
  const pending = getOfflineQueue()
    .filter((i) => i.tripId === tripId && !saved.has(i.expense.expenseId))
    .map((i) => i.expense);
  return [...serverExpenses, ...pending];
};

export function useSmartSettle(initialTripData) {
  const [trip, setTrip] = useState(initialTripData);
  const [settlements, setSettlements] = useState([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const socketRef = useRef(null);

  // 1. Switch or close trips
  useEffect(() => {
    if (trip?.tripId === initialTripData?.tripId) return;
    setSettlements([]); // don't show the previous trip's balances
    setTrip(initialTripData || null);
  }, [initialTripData]);

  // 1.1 Refresh latest trip data and settlements on load
  useEffect(() => {
    if (!trip?.tripId) return;

    authFetch(`${BACKEND_URL}/api/trips/${trip.tripId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.trip) {
          setTrip((prev) => {
            const myUser = prev?.currentUser || prev?.name || prev?.hostName;
            const updated = {
              ...data.trip,
              expenses: withPending(data.trip.expenses || [], data.trip.tripId),
              currentUser: myUser,
              name: prev?.name || myUser,
              hostName: prev?.hostName,
              upiId: prev?.upiId || prev?.hostUpiId,
            };
            cacheTripLocally(updated);
            return updated;
          });
          if (data.optimizedSettlements) {
            setSettlements(data.optimizedSettlements);
          }
        }
      })
      .catch((err) => console.log('Offline / unable to refresh trip details:', err.message));
  }, [trip?.tripId]);

  // 2. Offline Queue Sync Handler
    const flushingRef = useRef(false);

  const flushQueue = useCallback(async () => {
    const socket = socketRef.current;
    if (flushingRef.current || !socket?.connected || !getOfflineQueue().length) return;

    flushingRef.current = true;
    setIsSyncing(true);
    try {
      let item;
      while ((item = getOfflineQueue()[0])) {
        const res = await socket.timeout(5000).emitWithAck('add_expense', {
          tripId: item.tripId,
          expense: item.expense,
        });
        if (!res.ok && res.retry) break; // temporary error: keep it
        if (!res.ok) console.warn('Server rejected expense:', item.expense);
        removeFromQueue(item.expense.expenseId);
      }
    } catch {
      // Timed out: stays queued, and resending is safe
    } finally {
      flushingRef.current = false;
      setIsSyncing(false);
    }
  }, []);

  // 3. Initialize Socket.io and Network Listeners
  useEffect(() => {
    if (!trip?.tripId) return;

    socketRef.current = io(BACKEND_URL, {
      auth: (cb) =>
        auth.currentUser
          .getIdToken()
          .then((token) => cb({ token }))
          .catch(() => cb({})),
    });
    const socket = socketRef.current;

    // Join Socket Room
    const myUserName = trip.currentUser || trip.name || trip.hostName || 'User';
        // Runs on first connect and every reconnect
    socket.on('connect', () => {
      setIsOnline(true);
      socket.emit('join_trip', {
        tripId: trip.tripId,
        userName: myUserName,
        upiId: trip.upiId || trip.hostUpiId || null,
      });
      flushQueue();
    });
    socket.on('disconnect', () => setIsOnline(false));
    socket.on('connect_error', () => setIsOnline(false));

    socket.on('removed', async () => {
      socket.disconnect();
      getOfflineQueue()
        .filter((i) => i.tripId === trip.tripId)
        .forEach((i) => removeFromQueue(i.expense.expenseId));
      localStorage.removeItem(`ss_trip_${trip.tripId}`);
      clearCachedTrip();
      await notify('The host removed you from this trip.');
      window.location.replace('/'); // back to My Trips
    });

    // --- Socket Listeners ---
    socket.on('expense_updated', ({ allExpenses, settlements: newSettlements }) => {
      setTrip((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, expenses: withPending(allExpenses, prev.tripId) };
        cacheTripLocally(updated);
        return updated;
      });
      if (newSettlements) setSettlements(newSettlements);
    });

    socket.on('participants_updated', ({ participants }) => {
      setTrip((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, participants };
        cacheTripLocally(updated);
        return updated;
      });
    });

    socket.on('settlement_requests_updated', ({ settlementRequests }) => {
      setTrip((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, settlementRequests };
        cacheTripLocally(updated);
        return updated;
      });
    });

    socket.on('settlement_confirmed_sync', ({ allExpenses, settlements: newSettlements, settlementRequests }) => {
      setTrip((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, expenses: withPending(allExpenses, prev.tripId), settlementRequests };
        cacheTripLocally(updated);
        return updated;
      });
      if (newSettlements) setSettlements(newSettlements);
    });

    socket.on('settlement_rejected_sync', ({ settlementRequests }) => {
      setTrip((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, settlementRequests };
        cacheTripLocally(updated);
        return updated;
      });
    });

    const handleOnline = () => {
      if (!socket.connected) return socket.connect();
      setIsOnline(true);
      flushQueue();
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const retry = setInterval(
      () => (socket.connected ? flushQueue() : socket.connect()),
      15000
    );

    return () => {
      clearInterval(retry);
      socket.removeAllListeners();
      socket.disconnect();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [trip?.tripId, flushQueue]);


    // 4. Handshake Action Functions
  const initiateSettlement = (arg1, arg2, arg3) => {
    if (!trip?.tripId) return;

    let from, to, amount;
    if (typeof arg1 === 'object' && arg1 !== null) {
      from = arg1.from;
      to = arg1.to;
      amount = arg1.amount;
    } else {
      from = arg1;
      to = arg2;
      amount = arg3;
    }

    if (!from || !to || amount == null) {
      console.warn('initiateSettlement missing required fields:', { from, to, amount });
      return;
    }

    const settlementId = `req_${Date.now()}`;
    const payload = {
      tripId: trip.tripId,
      settlementId,
      from: from.trim(),
      to: to.trim(),
      amount: parseFloat(amount),
      status: 'awaiting_confirmation',
    };

    // Optimistic UI update
    setTrip((prev) => {
      if (!prev) return prev;
      const currentRequests = prev.settlementRequests || [];
      const updated = { ...prev, settlementRequests: [...currentRequests, payload] };
      cacheTripLocally(updated);
      return updated;
    });

    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('initiate_settlement', payload);
    }
  };


  const confirmSettlement = (settlementIdOrItem) => {
    if (!trip?.tripId) return;

    const settlementId = typeof settlementIdOrItem === 'object'
      ? settlementIdOrItem?.settlementId
      : settlementIdOrItem;

    if (!settlementId) {
      console.warn('confirmSettlement missing settlementId:', settlementIdOrItem);
      return;
    }

    // Optimistic status update
    setTrip((prev) => {
      if (!prev) return prev;
      const updatedRequests = (prev.settlementRequests || []).map((req) =>
        req.settlementId === settlementId ? { ...req, status: 'confirmed' } : req
      );
      const updated = { ...prev, settlementRequests: updatedRequests };
      cacheTripLocally(updated);
      return updated;
    });

    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('confirm_settlement', {
        tripId: trip.tripId,
        settlementId,
      });
    }
  };

  const rejectSettlement = (settlementIdOrItem) => {
    if (!trip?.tripId) return;

    const settlementId = typeof settlementIdOrItem === 'object'
      ? settlementIdOrItem?.settlementId
      : settlementIdOrItem;

    if (!settlementId) {
      console.warn('rejectSettlement missing settlementId:', settlementIdOrItem);
      return;
    }

    // Optimistic status update
    setTrip((prev) => {
      if (!prev) return prev;
      const updatedRequests = (prev.settlementRequests || []).map((req) =>
        req.settlementId === settlementId ? { ...req, status: 'rejected' } : req
      );
      const updated = { ...prev, settlementRequests: updatedRequests };
      cacheTripLocally(updated);
      return updated;
    });

    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('reject_settlement', {
        tripId: trip.tripId,
        settlementId,
      });
    }
  };

  // Payment from a guest, recorded by the receiver or host
  const recordPayment = (from, to, amount) => {
    socketRef.current?.emit('record_payment', {
      tripId: trip.tripId, settlementId: `req_${Date.now()}`, from, to, amount,
    });
  };

  // 5. Add Expense Function
  const addExpense = (expense) => {
    const targetTripId = trip?.tripId;
    if (!targetTripId) return;

    setTrip((prev) => {
      const updatedExpenses = [...(prev?.expenses || []), expense];
      const updatedTrip = { ...prev, expenses: updatedExpenses };
      cacheTripLocally(updatedTrip);
      return updatedTrip;
    });

        queueOfflineExpense(targetTripId, expense); // always queue first
    flushQueue();
  };

  return {
    trip,
    settlements,
    initiateSettlement,
    confirmSettlement,
    rejectSettlement,
    isOnline,
    isSyncing,
    addExpense,
    recordPayment,
  };
}