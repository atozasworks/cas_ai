import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { vehicleAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useWalk } from '../../context/WalkContext';

const MODES = {
  motorcycle: { emoji: '🏍️', kn: 'ಬೈಕ್', en: 'Motorcycle' },
  cycle: { emoji: '🚲', kn: 'ಸೈಕಲ್', en: 'Bicycle' },
  walk: { emoji: '🚶', kn: 'ನಡಿಗೆ', en: 'Walking' },
};

const STATUS = {
  ok: { tone: 'is-active', kn: 'ರಕ್ಷಣೆ ಆನ್ ಇದೆ', en: 'On' },
  waiting: { tone: 'is-stale', kn: 'ನಿಮ್ಮ ಜಾಗ ಹುಡುಕುತ್ತಿದೆ', en: 'Finding your location' },
  'weak-gps': { tone: 'is-stale', kn: 'GPS ಸರಿಯಾಗಿ ಸಿಗುತ್ತಿಲ್ಲ, ಈಗ ಎಚ್ಚರಿಕೆ ಬರುವುದಿಲ್ಲ', en: 'Weak GPS, no warnings now' },
  'in-vehicle': { tone: 'is-stale', kn: 'ನೀವು ವಾಹನದಲ್ಲಿರುವಂತಿದೆ, ಈಗ ಎಚ್ಚರಿಕೆ ಬರುವುದಿಲ್ಲ', en: 'You seem to be in a vehicle, no warnings now' },
  'no-gps': { tone: 'is-stale', kn: 'Location ಆನ್ ಮಾಡಿ ಅನುಮತಿ ಕೊಡಿ. ಈಗ ಎಚ್ಚರಿಕೆ ಬರುವುದಿಲ್ಲ', en: 'Turn on location and allow it. No warnings now' },
  offline: { tone: 'is-stale', kn: 'Internet ಇಲ್ಲ, ಈಗ ಎಚ್ಚರಿಕೆ ಬರುವುದಿಲ್ಲ', en: 'No internet, no warnings now' },
};

const SAFETY = [
  { kn: 'App ಬಳಸುವವರ ಬಗ್ಗೆ ಮಾತ್ರ ಎಚ್ಚರಿಕೆ ಬರುತ್ತದೆ. ಎಚ್ಚರಿಕೆ ಇಲ್ಲ ಎಂದರೆ ರಸ್ತೆ ಸುರಕ್ಷಿತ ಎಂದಲ್ಲ.', en: 'You are warned only about people who use this app. No warning does not mean that the road is safe.' },
  { kn: 'ಈ ಪರದೆ ಆನ್ ಇರಲಿ. Phone lock ಆದರೆ ಎಚ್ಚರಿಕೆ ನಿಲ್ಲಬಹುದು.', en: 'Keep this screen on. Warnings can stop when the phone is locked.' },
];

function SafetyNotes({ walking }) {
  return (
    <ul className="help-list ride__notes">
      {SAFETY.map((n) => <li key={n.en}>{n.kn}<small>{n.en}</small></li>)}
      {walking && (
        <li>
          ಹತ್ತಿರದ ಚಾಲಕರಿಗೆ ನಿಮ್ಮ ಹೆಸರು ಅಥವಾ ಸಂಖ್ಯೆ ಕಾಣುವುದಿಲ್ಲ. ನಿಲ್ಲಿಸಿದಾಗ ನಿಮ್ಮ ಜಾಗ ಅಳಿಸುತ್ತದೆ.
          <small>Drivers do not see your name or number. Your location is erased when you stop.</small>
        </li>
      )}
    </ul>
  );
}

/** Own motorcycles to start with. Tracking starts right in the tap: iPhones ask for the motion sensor only then. */
function StartMotorcycle({ onStart }) {
  const [bikes, setBikes] = useState(null);

  useEffect(() => {
    let cancelled = false;
    vehicleAPI.getAll()
      .then(({ vehicles = [] }) => { if (!cancelled) setBikes(vehicles.filter((v) => v.type === 'motorcycle')); })
      .catch(() => { if (!cancelled) setBikes('failed'); });
    return () => { cancelled = true; };
  }, []);

  if (bikes === null) return <p>ತೆರೆಯುತ್ತಿದೆ · Loading...</p>;
  if (bikes === 'failed') return <p>ಸಂಪರ್ಕ ಸಿಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ · No connection. Try again later.</p>;
  if (bikes.length === 0) {
    return (
      <Link to="/home" className="help-btn is-primary">ಮೊದಲು ನಿಮ್ಮ ಬೈಕ್ ಸೇರಿಸಿ<small>Add your motorcycle first (Home → Vehicles → Add)</small></Link>
    );
  }
  return bikes.map((b) => (
    <button key={b._id || b.id} type="button" onClick={() => onStart(b._id || b.id)} className="help-btn is-primary">
      ಹೌದು, ಹೊರಡೋಣ · {b.plateNumber}<small>Yes, start</small>
    </button>
  ));
}

function StartScreen({ mode, onBack }) {
  const { startTracking } = useSocket();
  const { startWalk } = useWalk();
  const info = MODES[mode];
  return (
    <div className="help-page mobile-page-padding mobile-main">
      <h1>{info.emoji} {info.kn}<small>{info.en}</small></h1>
      <section className="help-card">
        {mode === 'walk' ? (
          <button type="button" onClick={() => startWalk('walk')} className="help-btn is-primary">ನಡಿಗೆ ಆರಂಭಿಸಿ<small>Start walking</small></button>
        ) : (
          <>
            <h2>⛑️ Helmet ಹಾಕಿದ್ದೀರಾ?<small>Are you wearing a helmet?</small></h2>
            {mode === 'motorcycle'
              ? <StartMotorcycle onStart={startTracking} />
              : <button type="button" onClick={() => startWalk('cycle')} className="help-btn is-primary">ಹೌದು, ಹೊರಡೋಣ<small>Yes, start</small></button>}
          </>
        )}
        <button type="button" onClick={onBack} className="help-btn">← ಹಿಂದೆ<small>Back</small></button>
      </section>
      <section className="help-card is-warning"><SafetyNotes walking={mode !== 'motorcycle'} /></section>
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
        <strong>{info ? `${info.emoji} ` : ''}{state.kn}</strong>
        <span>{state.en}</span>
      </div>
      {mode !== 'walk' && (
        <div className={`ride__speed${over ? ' is-over' : ''}`}>
          <strong>{Math.round(speed)}</strong>
          <span>km/h</span>
          {limit && <span className="ride__limit">ಮಿತಿ · Limit {limit}</span>}
        </div>
      )}
      <button type="button" onClick={onStop} className="help-call">■ ನಿಲ್ಲಿಸಿ<small>Stop</small></button>
      <Link to="/accident-help" className="help-btn">🚑 ಅಪಘಾತ ಸಹಾಯ<small>Accident help and 112</small></Link>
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
      <h1>ನೀವು ಹೇಗೆ ಹೋಗುತ್ತಿದ್ದೀರಿ?<small>How are you travelling?</small></h1>
      <TravelModes />
    </div>
  );
}

/** Choice of the way to travel; also shown on top of Home. */
export function TravelModes() {
  return (
    <nav className="travel-modes" aria-label="How are you travelling?">
      {Object.entries(MODES).map(([key, m]) => (
        <Link key={key} to={`/ride?mode=${key}`} className="help-btn">
          <span aria-hidden>{m.emoji}</span>{m.kn}<small>{m.en}</small>
        </Link>
      ))}
    </nav>
  );
}
