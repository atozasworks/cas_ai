import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { vehicleAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useWalk } from '../../context/WalkContext';

const MODES = {
  car: { emoji: '🚗', label: 'Car / other' },
  motorcycle: { emoji: '🏍️', label: 'Motorcycle' },
  cycle: { emoji: '🚲', label: 'Bicycle' },
  walk: { emoji: '🚶', label: 'Walking' },
};

const STATUS = {
  ok: { tone: 'is-active', label: 'Warnings are on' },
  waiting: { tone: 'is-stale', label: 'Finding your location' },
  'weak-gps': { tone: 'is-stale', label: 'Weak GPS, no warnings now' },
  'in-vehicle': { tone: 'is-stale', label: 'You seem to be in a vehicle, no warnings now' },
  'no-gps': { tone: 'is-stale', label: 'Turn on location and allow it. No warnings now' },
  offline: { tone: 'is-stale', label: 'No internet, no warnings now' },
};

const SAFETY = [
  'You are warned only about people who use this app. No warning does not mean that the road is safe.',
  'Keep this screen on. Warnings can stop when the phone is locked.',
];

function SafetyNotes({ walking }) {
  return (
    <ul className="help-list ride__notes">
      {SAFETY.map((n) => <li key={n}>{n}</li>)}
      {walking && (
        <li>
          Drivers do not see your name or number. Your location is erased when you stop.
        </li>
      )}
    </ul>
  );
}

/** Own vehicles of this kind to start with. Tracking starts right in the tap: iPhones ask for the motion sensor only then. */
function StartVehicle({ motorcycle, onStart }) {
  const [mine, setMine] = useState(null);

  useEffect(() => {
    let cancelled = false;
    vehicleAPI.getAll()
      .then(({ vehicles = [] }) => { if (!cancelled) setMine(vehicles.filter((v) => (v.type === 'motorcycle') === motorcycle)); })
      .catch(() => { if (!cancelled) setMine('failed'); });
    return () => { cancelled = true; };
  }, [motorcycle]);

  if (mine === null) return <p>Loading...</p>;
  if (mine === 'failed') return <p>No connection. Try again later.</p>;
  if (mine.length === 0) {
    return (
      <Link to="/home" className="help-btn is-primary">Add your {motorcycle ? 'motorcycle' : 'vehicle'} first (Home → Vehicles → Add)</Link>
    );
  }
  return mine.map((b) => (
    <button key={b._id || b.id} type="button" onClick={() => onStart(b._id || b.id)} className="help-btn is-primary">
      Yes, start · {b.plateNumber}
    </button>
  ));
}

function StartScreen({ mode, onBack }) {
  const { startTracking } = useSocket();
  const { startWalk } = useWalk();
  const navigate = useNavigate();
  // A car driver continues on the map; this opens Home on a computer.
  const startCar = (id) => { startTracking(id); navigate('/track'); };
  const info = MODES[mode];
  return (
    <div className="help-page mobile-page-padding mobile-main">
      <h1>{info.emoji} {info.label}</h1>
      <section className="help-card">
        {mode === 'walk' ? (
          <button type="button" onClick={() => startWalk('walk')} className="help-btn is-primary">Start walking</button>
        ) : (
          <>
            {mode === 'car'
              ? <h2>Are you wearing a seat belt?</h2>
              : <h2>⛑️ Are you wearing a helmet?</h2>}
            {mode !== 'cycle'
              ? <StartVehicle motorcycle={mode === 'motorcycle'} onStart={mode === 'car' ? startCar : startTracking} />
              : <button type="button" onClick={() => startWalk('cycle')} className="help-btn is-primary">Yes, start</button>}
          </>
        )}
        <button type="button" onClick={onBack} className="help-btn">← Back</button>
      </section>
      <section className="help-card is-warning"><SafetyNotes walking={mode === 'walk' || mode === 'cycle'} /></section>
    </div>
  );
}

/** Large and simple, to be read in one glance. */
function RunningScreen({ mode, speed, limit, over, status, onStop }) {
  const info = MODES[mode];
  const state = STATUS[status];
  return (
    <div className="help-page ride mobile-page-padding mobile-main">
      <div className={`trip-status ${state.tone}`} role="status">
        <strong>{info ? `${info.emoji} ` : ''}{state.label}</strong>
      </div>
      {mode !== 'walk' && (
        <div className={`ride__speed${over ? ' is-over' : ''}`}>
          <strong>{Math.round(speed)}</strong>
          <span>km/h</span>
          {limit && <span className="ride__limit">Limit {limit}</span>}
        </div>
      )}
      <button type="button" onClick={onStop} className="help-call">■ Stop</button>
      <Link to="/accident-help" className="help-btn">🚑 Accident help and 112</Link>
      <SafetyNotes walking={mode === 'walk' || mode === 'cycle'} />
    </div>
  );
}

/** A simple screen for motorcyclists, cyclists and people on foot. */
export default function RidePage() {
  const { activeVehicleId, stopTracking, lastPosition, speedLimit, connected } = useSocket();
  const { walkKind, walkStatus, walkSpeed, stopWalk } = useWalk();
  const [params, setParams] = useSearchParams();
  const chosen = MODES[params.get('mode')] ? params.get('mode') : null;

  if (walkKind) {
    return <RunningScreen mode={walkKind} speed={walkSpeed} status={walkStatus} onStop={stopWalk} />;
  }
  if (activeVehicleId) {
    const known = speedLimit?.status === 'ok';
    return (
      <RunningScreen
        mode={chosen === 'motorcycle' ? chosen : null}
        speed={lastPosition?.speed || 0}
        limit={known ? speedLimit.limit : null}
        over={known && speedLimit.over}
        status={!connected ? 'offline' : (lastPosition ? 'ok' : 'waiting')}
        onStop={stopTracking}
      />
    );
  }
  if (chosen) return <StartScreen mode={chosen} onBack={() => setParams({}, { replace: true })} />;

  return (
    <div className="help-page mobile-page-padding mobile-main">
      <h1>How are you travelling?</h1>
      <TravelModes />
    </div>
  );
}

/** Choice of the way to travel; also shown on top of Home. */
export function TravelModes() {
  const { activeVehicleId, stopTracking } = useSocket();
  if (activeVehicleId) {
    return (
      <div className="travel-running" role="status">
        <strong>🟢 Tracking is on</strong>
        <button type="button" onClick={stopTracking} className="help-btn">■ Stop</button>
      </div>
    );
  }
  return (
    <nav className="travel-modes" aria-label="How are you travelling?">
      {Object.entries(MODES).map(([key, m]) => (
        <Link key={key} to={`/ride?mode=${key}`} className="help-btn">
          <span aria-hidden>{m.emoji}</span>{m.label}
        </Link>
      ))}
    </nav>
  );
}
