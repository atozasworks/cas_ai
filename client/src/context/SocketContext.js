import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { connectSocket, disconnectSocket, getSocket, joinVehicleRoom, sendLocationUpdate, requestCrashTest } from '../services/socket';
import { startImpactSensor, stopImpactSensor } from '../services/impactSensor';
import { haversineMeters, bearingDegrees } from '../utils/helpers';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

/** How long the driven path is remembered (on this phone only) for "a few minutes ago" reports. */
const PATH_MEMORY_MS = 6 * 60 * 1000;

export function SocketProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const [riskData, setRiskData] = useState(null);
  const [nearbyVehicles, setNearbyVehicles] = useState([]);
  const [emergency, setEmergency] = useState(null);
  const [behaviorAlert, setBehaviorAlert] = useState(null);
  const [vehicleNearbyAlert, setVehicleNearbyAlert] = useState(null);
  const [zoneAlert, setZoneAlert] = useState(null);
  const [blackSpotAlert, setBlackSpotAlert] = useState(null);
  const [hazardAlert, setHazardAlert] = useState(null);
  const [roadUserAlert, setRoadUserAlert] = useState(null);
  const [ambulanceAlert, setAmbulanceAlert] = useState(null);
  const [sirenOn, setSirenOn] = useState(false);
  const [breakAlert, setBreakAlert] = useState(null);
  const [speedLimit, setSpeedLimit] = useState(null);
  const [activeVehicleId, setActiveVehicleId] = useState(null);
  const [lastPosition, setLastPosition] = useState(null);
  const gpsIntervalRef = useRef(null);
  const gpsErrorNotifiedRef = useRef(false);
  const lastPositionRef = useRef(null);
  const compassHeadingRef = useRef(null);
  const pendingImpactRef = useRef(null);   // { g, speedBeforeKmh, at } awaiting a post-impact GPS fix
  const recentSpeedsRef = useRef([]);      // last few GPS speeds (km/h), newest last
  const lastFixRef = useRef(null);         // { speedKmh, at } of the last fix with a real speed
  const impactTimerRef = useRef(null);
  const pathRef = useRef([]);              // { latitude, longitude, at } of the last minutes, oldest first
  const wakeLockRef = useRef(null);

  // Device compass (works even when stationary, e.g. phones on a desk during testing).
  // 'deviceorientationabsolute' fires on Android Chrome; webkitCompassHeading covers iOS.
  useEffect(() => {
    const onOrientation = (e) => {
      let heading = null;
      if (typeof e.webkitCompassHeading === 'number') {
        heading = e.webkitCompassHeading;
      } else if (e.absolute === true && typeof e.alpha === 'number') {
        heading = (360 - e.alpha) % 360;
      }
      if (heading != null && Number.isFinite(heading)) {
        compassHeadingRef.current = heading;
      }
    };
    window.addEventListener('deviceorientationabsolute', onOrientation);
    window.addEventListener('deviceorientation', onOrientation);
    return () => {
      window.removeEventListener('deviceorientationabsolute', onOrientation);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = connectSocket();

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => {
      setConnected(false);
      setSpeedLimit(null);
    });

    socket.on('risk:update', (data) => {
      setRiskData(data);
      setNearbyVehicles(data.nearbyVehicles || []);

      // Fallback popup if dedicated event is missed (match server default 50m)
      const alertMeters = 50;
      const topAssessment = data.assessments?.[0];
      const nearby = data.nearbyVehicles || [];
      const dist = topAssessment?.components?.distance ?? nearby[0]?.distance;
      const direction = topAssessment?.components?.direction || null;

      if (dist != null && dist <= alertMeters && nearby.length > 0) {
        let closest = nearby[0];
        if (topAssessment?.vehicleId) {
          const matched = nearby.find((v) => String(v.vehicleId) === String(topAssessment.vehicleId));
          if (matched) closest = matched;
        }

        setVehicleNearbyAlert({
          vehicle: { ...closest, distance: dist, direction },
          direction,
          distance: dist,
          message: `Vehicle within ${Math.round(dist)}m`,
          zoneType: data.zoneType || null,
          zoneLabel: data.zoneLabel || null,
          playSound: true,
        });
      }
    });

    socket.on('risk:clear', () => {
      setRiskData(null);
      setNearbyVehicles([]);
      setVehicleNearbyAlert(null);
    });

    socket.on('emergency:crash-detected', (data) => {
      setEmergency(data);
    });

    socket.on('emergency:resolved', () => {
      setEmergency(null);
    });

    socket.on('emergency:acknowledged', (data) => {
      setEmergency((prev) => (prev ? { ...prev, incidentId: prev.incidentId || data.incidentId } : prev));
    });

    socket.on('alert:behavior', (data) => {
      setBehaviorAlert(data);
      setTimeout(() => setBehaviorAlert(null), 5000);
    });

    socket.on('alert:near-miss', (data) => {
      setBehaviorAlert({ type: 'near_miss', message: data.message });
      setTimeout(() => setBehaviorAlert(null), 8000);
    });

    socket.on('alert:vehicle-nearby', (data) => {
      setVehicleNearbyAlert(data);
    });

    socket.on('alert:blackspot', (data) => {
      setBlackSpotAlert(data);
    });

    socket.on('alert:hazard', setHazardAlert);

    socket.on('alert:road-user', setRoadUserAlert);

    socket.on('alert:ambulance', setAmbulanceAlert);

    socket.on('speed:limit', setSpeedLimit);

    socket.on('alert:zone', setZoneAlert);

    return () => {
      disconnectSocket();
      setConnected(false);
      pathRef.current = [];
    };
  }, [isAuthenticated]);

  const startTracking = useCallback((vehicleId) => {
    if (!user) return;

    setActiveVehicleId(vehicleId);
    const socket = getSocket();
    if (socket) joinVehicleRoom(vehicleId, user._id || user.id);

    if (gpsIntervalRef.current) clearInterval(gpsIntervalRef.current);

    const notifyGpsBlocked = (reason) => {
      if (gpsErrorNotifiedRef.current) return;
      gpsErrorNotifiedRef.current = true;
      const insecure = window.location.protocol !== 'https:' && window.location.hostname !== 'localhost';
      const hint = insecure
        ? 'GPS needs HTTPS on this device. Open the app with an https:// address.'
        : 'Enable location permission for this site to receive collision warnings.';
      toast.error(`Location unavailable: ${reason}. ${hint}`, { duration: 10000 });
    };

    // Best available heading: GPS course while moving > movement-derived bearing
    // > device compass > last known heading. Never silently defaults to 0 (north),
    // which made LEFT/RIGHT/FRONT/BACK classification wrong for slow/stationary phones.
    const pickHeading = (coords) => {
      if (Number.isFinite(coords.heading) && (coords.speed || 0) > 0.5) return coords.heading;
      const prev = lastPositionRef.current;
      if (prev) {
        const movedMeters = haversineMeters(prev.latitude, prev.longitude, coords.latitude, coords.longitude);
        if (movedMeters >= 2) {
          return bearingDegrees(prev.latitude, prev.longitude, coords.latitude, coords.longitude);
        }
      }
      if (compassHeadingRef.current != null) return compassHeadingRef.current;
      return prev?.heading ?? 0;
    };

    // Keep the screen on while tracking: browsers stop GPS and the motion sensor
    // when the screen locks, and then a crash could not be detected.
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && !wakeLockRef.current) {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
          wakeLockRef.current.addEventListener('release', () => { wakeLockRef.current = null; });
        }
      } catch (_) { /* not supported or refused: tracking still works while the screen is on */ }
    };
    requestWakeLock();

    const sendGPS = () => {
      if (!navigator.geolocation) {
        notifyGpsBlocked('not supported by this browser');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          gpsErrorNotifiedRef.current = false;
          const prevHeading = lastPositionRef.current?.heading || 0;
          const now = Date.now();
          const hasSpeed = Number.isFinite(pos.coords.speed);
          const speedKmh = (pos.coords.speed || 0) * 3.6;

          // Acceleration (m/s²) from the change in GPS speed between two real fixes.
          let acceleration = 0;
          const prevFix = lastFixRef.current;
          if (hasSpeed && prevFix) {
            const dt = (now - prevFix.at) / 1000;
            if (dt >= 0.5 && dt <= 10) acceleration = ((speedKmh - prevFix.speedKmh) / 3.6) / dt;
          }

          // A sensor impact is only reported once a fix taken after it shows what the
          // vehicle did next (stopped = crash, kept moving = dropped phone or pothole).
          let impact;
          const pending = pendingImpactRef.current;
          if (pending) {
            const age = now - pending.at;
            if (age > 15000) {
              pendingImpactRef.current = null;
            } else if (hasSpeed && age >= 2000) {
              impact = {
                g: Math.round(pending.g * 10) / 10,
                speedBeforeKmh: Math.round(pending.speedBeforeKmh),
                secondsAgo: Math.round(age / 1000),
              };
              pendingImpactRef.current = null;
            }
          }

          if (hasSpeed) {
            lastFixRef.current = { speedKmh, at: now };
            recentSpeedsRef.current = [...recentSpeedsRef.current.slice(-2), speedKmh];
          }

          const locationData = {
            vehicleId,
            userId: user._id || user.id,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            speed: speedKmh,
            heading: pickHeading(pos.coords),
            acceleration,
            ...(impact ? { impact } : {}),
            altitude: pos.coords.altitude || 0,
            accuracy: pos.coords.accuracy || 0,
            previousHeading: prevHeading,
          };
          lastPositionRef.current = locationData;
          setLastPosition(locationData);
          pathRef.current = [
            ...pathRef.current.filter((p) => now - p.at < PATH_MEMORY_MS),
            { latitude: locationData.latitude, longitude: locationData.longitude, at: now },
          ];
          sendLocationUpdate(locationData);
        },
        (err) => {
          console.error('GPS error:', err.message);
          if (err.code === err.PERMISSION_DENIED) notifyGpsBlocked(err.message || 'permission denied');
        },
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 5000 }
      );
    };

    sendGPS();
    gpsIntervalRef.current = setInterval(sendGPS, 3000);

    // Crash detection: remember the strongest recent impact and the speed just
    // before it, then check the vehicle's speed a moment later.
    startImpactSensor((g) => {
      const pending = pendingImpactRef.current;
      if (pending) {
        if (g > pending.g) pending.g = g;
        return;
      }
      pendingImpactRef.current = {
        g,
        speedBeforeKmh: Math.max(0, ...recentSpeedsRef.current),
        at: Date.now(),
      };
      if (impactTimerRef.current) clearTimeout(impactTimerRef.current);
      impactTimerRef.current = setTimeout(sendGPS, 2500);
    }).then((status) => {
      if (status === 'denied') {
        toast('Motion sensor permission was not given, so crash detection is off.', { icon: '⚠️', duration: 8000 });
      }
    });
  }, [user]);

  const stopTracking = useCallback(() => {
    if (gpsIntervalRef.current) {
      clearInterval(gpsIntervalRef.current);
      gpsIntervalRef.current = null;
    }
    stopImpactSensor();
    if (impactTimerRef.current) {
      clearTimeout(impactTimerRef.current);
      impactTimerRef.current = null;
    }
    pendingImpactRef.current = null;
    recentSpeedsRef.current = [];
    lastFixRef.current = null;
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    setActiveVehicleId(null);
    setRiskData(null);
    setNearbyVehicles([]);
    setLastPosition(null);
    lastPositionRef.current = null;
    setVehicleNearbyAlert(null);
    setZoneAlert(null);
    setBlackSpotAlert(null);
    setHazardAlert(null);
    setRoadUserAlert(null);
    setAmbulanceAlert(null);
    setSirenOn(false);
    setBreakAlert(null);
    setSpeedLimit(null);
  }, []);

  // Closing the warning popup ends the tracking session so the button returns
  // to "Track". Starting a new session resets everything, so the popup can
  // appear again on every Track click.
  const dismissVehicleNearbyAlert = useCallback(() => {
    setVehicleNearbyAlert(null);
    stopTracking();
  }, [stopTracking]);

  const dismissZoneAlert = useCallback(() => setZoneAlert(null), []);

  const dismissBlackSpotAlert = useCallback(() => setBlackSpotAlert(null), []);

  const dismissHazardAlert = useCallback(() => setHazardAlert(null), []);

  const dismissRoadUserAlert = useCallback(() => setRoadUserAlert(null), []);

  /** Shows the alert on this phone only; nobody else is told. */
  const testAmbulanceAlert = useCallback(() => setAmbulanceAlert({ distance: 200, test: true }), []);
  const dismissAmbulanceAlert = useCallback(() => setAmbulanceAlert(null), []);

  const testBreakReminder = useCallback(() => setBreakAlert({ minutes: 120, test: true }), []);

  /** Where the vehicle was then, as [latitude, longitude], or null when that is not known. */
  const positionMinutesAgo = useCallback((minutes) => {
    const then = Date.now() - minutes * 60000;
    const point = pathRef.current.find((p) => Math.abs(p.at - then) < 15000);
    return point ? [point.latitude, point.longitude] : null;
  }, []);

  const clearEmergency = useCallback(() => setEmergency(null), []);

  /** Rehearse the crash screen. Returns false when the server is not connected. */
  const testCrashAlert = useCallback(() => requestCrashTest(), []);

  return (
    <SocketContext.Provider value={{
      connected,
      riskData,
      nearbyVehicles,
      emergency,
      clearEmergency,
      testCrashAlert,
      behaviorAlert,
      vehicleNearbyAlert,
      dismissVehicleNearbyAlert,
      zoneAlert,
      dismissZoneAlert,
      blackSpotAlert,
      dismissBlackSpotAlert,
      hazardAlert,
      dismissHazardAlert,
      roadUserAlert,
      dismissRoadUserAlert,
      ambulanceAlert,
      dismissAmbulanceAlert,
      testAmbulanceAlert,
      sirenOn,
      setSirenOn,
      breakAlert,
      setBreakAlert,
      testBreakReminder,
      positionMinutesAgo,
      speedLimit,
      activeVehicleId,
      startTracking,
      stopTracking,
      lastPosition,
    }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
};
