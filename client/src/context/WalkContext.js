import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { roadUserAPI } from '../services/api';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import { useScreenOn } from '../hooks/useScreenOn';

const WalkContext = createContext(null);

const SEND_EVERY_MS = 3000;
/** One drive-by is one warning, also when a single reading in between missed the vehicle. */
const SAME_WARNING_MS = 15000;

const position = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error('no GPS'));
    return;
  }
  navigator.geolocation.getCurrentPosition(({ coords }) => resolve({
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy || 0,
    speed: Math.max(0, (coords.speed || 0) * 3.6),
    heading: Number.isFinite(coords.heading) ? coords.heading : null,
  }), reject, { enableHighAccuracy: true, maximumAge: 2000, timeout: 8000 });
});

/**
 * Walking or cycling without a registered vehicle. While it runs, drivers nearby
 * are warned about this person and this person about vehicles coming closer.
 */
export function WalkProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { activeVehicleId, stopTracking } = useSocket();
  const [kind, setKind] = useState(null);        // 'walk', 'cycle' or null
  const [status, setStatus] = useState('waiting'); // ok, waiting, weak-gps, in-vehicle, no-gps, offline
  const [speed, setSpeed] = useState(0);
  const [vehicleAlert, setVehicleAlert] = useState(null);

  useScreenOn(Boolean(kind));

  useEffect(() => {
    if (!kind) return undefined;
    let stopped = false;
    let busy = false;
    let lastSeen = 0;
    setStatus('waiting');
    setSpeed(0);

    const send = async () => {
      if (busy) return;
      busy = true;
      let failure = 'no-gps';
      try {
        const here = await position();
        if (stopped) return;
        setSpeed(here.speed);
        failure = 'offline';
        const result = await roadUserAPI.position({ kind, ...here });
        if (stopped) return;
        setStatus(result.status);
        if (result.approaching) {
          const now = Date.now();
          if (now - lastSeen > SAME_WARNING_MS) {
            setVehicleAlert({ kind: 'vehicle', distance: result.approaching.distance, timestamp: now });
          }
          lastSeen = now;
        }
      } catch (_) {
        if (!stopped) setStatus(failure);
      } finally {
        busy = false;
        // This position may have arrived after the one sent on stopping erased it.
        if (stopped) roadUserAPI.stop().catch(() => {});
      }
    };

    send();
    const timer = setInterval(send, SEND_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
      setVehicleAlert(null);
      // Without network the server forgets the position by itself within a minute.
      roadUserAPI.stop().catch(() => {});
    };
  }, [kind]);

  // One person is either walking or driving.
  useEffect(() => {
    if (activeVehicleId || !isAuthenticated) setKind(null);
  }, [activeVehicleId, isAuthenticated]);

  const startWalk = useCallback((newKind) => {
    stopTracking();
    setKind(newKind);
  }, [stopTracking]);

  const stopWalk = useCallback(() => setKind(null), []);
  const dismissVehicleAlert = useCallback(() => setVehicleAlert(null), []);

  return (
    <WalkContext.Provider value={{
      walkKind: kind, walkStatus: status, walkSpeed: speed, vehicleAlert, startWalk, stopWalk, dismissVehicleAlert,
    }}>
      {children}
    </WalkContext.Provider>
  );
}

export const useWalk = () => {
  const ctx = useContext(WalkContext);
  if (!ctx) throw new Error('useWalk must be used within WalkProvider');
  return ctx;
};
