import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { vehicleAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';

/** A siren that was forgotten must not send drivers aside all day. */
const MAX_ON_MS = 60 * 60 * 1000;

/**
 * The siren of the ambulance that is being tracked.
 * `approval` is null when the tracked vehicle is not an ambulance.
 */
export function useSiren() {
  const { activeVehicleId, lastPosition, sirenOn, setSirenOn } = useSocket();
  const [approval, setApproval] = useState(null);
  const [warned, setWarned] = useState(0);
  const [offline, setOffline] = useState(false);
  const startedRef = useRef(0);

  useEffect(() => {
    setApproval(null);
    if (!activeVehicleId) return undefined;
    let cancelled = false;
    vehicleAPI.getAll().then(({ vehicles = [] }) => {
      const vehicle = vehicles.find((v) => (v._id || v.id) === activeVehicleId);
      if (!cancelled && vehicle?.type === 'emergency') setApproval(vehicle.ambulanceApproval || 'pending');
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [activeVehicleId]);

  // Every new position (about 3 s apart) warns the drivers ahead again.
  useEffect(() => {
    if (!sirenOn || !activeVehicleId || !lastPosition) return;
    if (Date.now() - startedRef.current > MAX_ON_MS) {
      setSirenOn(false);
      toast('ದಾರಿ ಕೇಳುವುದು 1 ಗಂಟೆಯ ನಂತರ ನಿಂತಿದೆ. ಬೇಕಿದ್ದರೆ ಮತ್ತೆ ಆನ್ ಮಾಡಿ · Turned off after 1 hour. Turn it on again if needed.', { duration: 15000 });
      return;
    }
    const { latitude, longitude, speed, heading } = lastPosition;
    vehicleAPI.siren(activeVehicleId, { latitude, longitude, speed, heading })
      .then((data) => { setWarned(data.warned); setOffline(false); })
      .catch((err) => {
        setOffline(true);
        if (err?.success === false && /approved/.test(err.message || '')) {
          setSirenOn(false);
          toast.error(err.message);
        }
      });
  }, [sirenOn, activeVehicleId, lastPosition, setSirenOn]);

  const toggle = useCallback(() => {
    startedRef.current = Date.now();
    setWarned(0);
    setOffline(false);
    setSirenOn((on) => !on);
  }, [setSirenOn]);

  return { approval, sirenOn, warned, offline, toggle };
}
