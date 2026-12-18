import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { tripAPI } from '../services/api';
import { useAuth } from './AuthContext';

const TripContext = createContext(null);

const SEND_EVERY_MS = 10000;

const currentPosition = () => new Promise((resolve) => {
  if (!navigator.geolocation) {
    resolve(null);
    return;
  }
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => resolve({
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy || 0,
      speed: Math.max(0, (coords.speed || 0) * 3.6),
    }),
    () => resolve(null),
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 8000 }
  );
});

/**
 * Safe Reach: shares the driver's position with family while a trip runs.
 * It has its own position updates, so it works on a bus or after vehicle
 * tracking was stopped.
 */
export function TripProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [trip, setTrip] = useState(null);        // the running trip, or the one that just ended
  const [lastSentAt, setLastSentAt] = useState(null);
  const emergencyRef = useRef(false);
  const tripId = trip?.status === 'active' ? trip.id : null;

  // Continue a running trip after the app was reopened.
  useEffect(() => {
    if (!isAuthenticated) {
      setTrip(null);
      return undefined;
    }
    let cancelled = false;
    tripAPI.active()
      .then(({ trip: running }) => {
        if (cancelled || !running) return;
        emergencyRef.current = running.emergency;
        setTrip((current) => current || running);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  const sendRef = useRef(() => {});

  useEffect(() => {
    if (!tripId) return undefined;
    let stopped = false;
    let wakeLock = null;

    const send = async () => {
      const position = await currentPosition();
      if (stopped || (!position && !emergencyRef.current)) return;
      try {
        const { trip: updated } = await tripAPI.update(tripId, { ...position, emergency: emergencyRef.current });
        if (stopped) return;
        setTrip(updated);
        if (position) setLastSentAt(Date.now());
      } catch (_) { /* no network: the next turn tries again */ }
    };
    sendRef.current = send;

    // Browsers stop GPS when the screen locks, so keep it on; the lock is lost when the app is hidden.
    const keepScreenOn = async () => {
      try {
        const lock = await navigator.wakeLock?.request('screen');
        if (stopped) lock?.release();
        else wakeLock = lock;
      } catch (_) { /* not supported or refused */ }
    };
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      keepScreenOn();
      send();
    };

    send();
    keepScreenOn();
    const timer = setInterval(send, SEND_EVERY_MS);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      wakeLock?.release().catch(() => {});
      sendRef.current = () => {};
    };
  }, [tripId]);

  const startTrip = useCallback(async (destination) => {
    const { trip: started } = await tripAPI.start(destination);
    emergencyRef.current = false;
    setLastSentAt(null);
    setTrip(started);
  }, []);

  const endTrip = useCallback(async (arrived) => {
    const { trip: finished } = await tripAPI.end(tripId, arrived);
    setTrip(finished);
  }, [tripId]);

  const closeTrip = useCallback(() => setTrip(null), []);

  /** Tell the family page about a crash without an answer, or that the driver is safe again. */
  const setTripEmergency = useCallback((active) => {
    if (emergencyRef.current === active) return;
    emergencyRef.current = active;
    sendRef.current();
  }, []);

  return (
    <TripContext.Provider value={{
      trip, lastSentAt, startTrip, endTrip, closeTrip, setTripEmergency,
    }}>
      {children}
    </TripContext.Provider>
  );
}

export const useTrip = () => {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used within TripProvider');
  return ctx;
};
