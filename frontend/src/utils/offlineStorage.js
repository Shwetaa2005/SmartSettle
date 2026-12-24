const QUEUE_KEY = 'smartsettle_offline_queue';
const TRIP_CACHE_KEY = 'smartsettle_trip_cache';

export const getOfflineQueue = () => {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY)) || [];
  } catch (err) {
    console.error('Error reading offline queue:', err);
    return [];
  }
};

export const queueOfflineExpense = (tripId, expense) => {
  try {
    const queue = getOfflineQueue();
    queue.push({ tripId, expense, queuedAt: new Date().toISOString() });
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    return queue;
  } catch (err) {
    console.error('Error queuing offline expense:', err);
    return [];
  }
};

export const removeFromQueue = (expenseId) => {
  const rest = getOfflineQueue().filter((i) => i.expense.expenseId !== expenseId);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(rest));
};

// sessionStorage keeps tabs separate; localStorage survives closing the app
export const cacheTripLocally = (tripData) => {
  try {
    const raw = JSON.stringify(tripData);
    sessionStorage.setItem(TRIP_CACHE_KEY, raw);
    localStorage.setItem(TRIP_CACHE_KEY, raw);
  } catch (err) {
    console.error('Error caching trip:', err);
  }
};

export const getCachedTrip = () => {
  try {
    const raw =
      sessionStorage.getItem(TRIP_CACHE_KEY) || localStorage.getItem(TRIP_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
};

export const clearCachedTrip = () => {
  sessionStorage.removeItem(TRIP_CACHE_KEY);
  localStorage.removeItem(TRIP_CACHE_KEY);
};