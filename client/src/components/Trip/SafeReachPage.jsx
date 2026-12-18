import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCopy, FiMessageSquare, FiShield } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { vehicleAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useTrip } from '../../context/TripContext';
import { whatsappLink } from '../../utils/emergency';
import BlackSpotMap from '../Dashboard/BlackSpotMap';
import { tr } from '../../i18n';

const MAX_RECENT = 4;
const recentKey = (user) => `cas_recent_places_${user?._id || user?.id}`;

/** Places used before are kept on this phone only. */
function loadRecent(user) {
  try {
    return JSON.parse(localStorage.getItem(recentKey(user))) || [];
  } catch (_) {
    return [];
  }
}

function saveRecent(user, place) {
  const others = loadRecent(user).filter((p) => p.name !== place.name);
  try {
    localStorage.setItem(recentKey(user), JSON.stringify([place, ...others].slice(0, MAX_RECENT)));
  } catch (_) { /* storage is full or blocked */ }
}

const clock = (time) => new Date(time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** WhatsApp opens with the message ready; the driver chooses Send. */
function SendButtons({ message }) {
  const { user } = useAuth();
  const contacts = user?.emergencyContacts || [];
  return (
    <div className="trip-send">
      {contacts.map((c) => (
        <a key={c.phone} href={whatsappLink(c.phone, message)} target="_blank" rel="noreferrer" className="settings-btn trip-whatsapp">
          <FiMessageSquare /> {c.name}
        </a>
      ))}
      <a href={whatsappLink('', message)} target="_blank" rel="noreferrer" className="settings-btn trip-whatsapp">
        <FiMessageSquare /> {contacts.length ? 'Someone else' : 'Send on WhatsApp'}
      </a>
    </div>
  );
}

function StartTrip() {
  const { user } = useAuth();
  const { activeVehicleId, startTracking } = useSocket();
  const { startTrip } = useTrip();
  const [name, setName] = useState('');
  const [picked, setPicked] = useState(null);
  const [mapCenter, setMapCenter] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [vehicleId, setVehicleId] = useState('');
  const [busy, setBusy] = useState(false);
  const [recent] = useState(() => loadRecent(user));

  useEffect(() => {
    vehicleAPI.getAll()
      .then((data) => {
        const list = data.vehicles || [];
        setVehicles(list);
        setVehicleId(list[0]?._id || list[0]?.id || '');
      })
      .catch(() => {});
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => setMapCenter((prev) => prev || [coords.latitude, coords.longitude]),
      () => {},
      { timeout: 8000 }
    );
  }, []);

  const pickRecent = (place) => {
    setName(place.name);
    setPicked([place.latitude, place.longitude]);
    setMapCenter([place.latitude, place.longitude]);
  };

  const handleStart = async (e) => {
    e.preventDefault();
    if (!picked) {
      toast.error('Tap your destination on the map');
      return;
    }
    if (!name.trim()) {
      toast.error('Enter the name of the place');
      return;
    }
    const destination = { name: name.trim(), latitude: picked[0], longitude: picked[1] };
    setBusy(true);
    // Before any waiting: phones ask for motion sensor permission only right after a tap.
    if (vehicleId && !activeVehicleId) startTracking(vehicleId);
    try {
      await startTrip(destination);
      saveRecent(user, destination);
    } catch (err) {
      toast.error(err?.message || 'Failed to start the trip');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleStart}>
      <p className="settings-item__description settings-contacts__intro">
        Send your family one link. They can see where you are and when you arrive, without the app.
      </p>

      <div className="settings-item__title">1. Where to? Tap the map</div>
      {recent.length > 0 && (
        <div className="hazard-places">
          {recent.map((place) => (
            <button type="button" key={place.name} onClick={() => pickRecent(place)} className="hazard-place">🕘 {place.name}</button>
          ))}
        </div>
      )}
      <BlackSpotMap center={mapCenter} onPick={(lat, lng) => setPicked([lat, lng])} picked={picked} />

      <div className="settings-item__title">2. Name it and start</div>
      <div className="settings-contacts__form">
        <input type="text" maxLength={80} placeholder="e.g. Home" aria-label="Destination name" value={name} onChange={(e) => setName(e.target.value)} className="settings-input" />
        {!activeVehicleId && vehicles.length > 0 && (
          <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} aria-label="Vehicle" className="settings-select">
            {vehicles.map((v) => (
              <option key={v._id || v.id} value={v._id || v.id}>{v.plateNumber} (crash detection on)</option>
            ))}
            <option value="">Not my vehicle (bus, train)</option>
          </select>
        )}
        <button type="submit" disabled={busy} className="settings-btn settings-btn--primary">
          {busy ? 'Starting...' : 'Start trip'}
        </button>
      </div>
    </form>
  );
}

function RunningTrip() {
  const { trip, lastSentAt, endTrip, setTripEmergency } = useTrip();
  const [busy, setBusy] = useState(false);
  const link = `${window.location.origin}/trip/${trip.token}`;
  const message = `I have left for ${trip.destination.name}. Follow my trip live: ${link}`;

  const finish = async (arrived) => {
    if (!arrived && !window.confirm(tr('Stop sharing your location?'))) return;
    setBusy(true);
    try {
      await endTrip(arrived);
    } catch (err) {
      toast.error(err?.message || 'Failed. Check your internet and try again.');
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied');
    } catch (_) {
      window.prompt(tr('Copy this link'), link);
    }
  };

  return (
    <>
      <div className="trip-status is-active">
        <strong>🟢 {trip.destination.name}</strong>
        <span>
          {lastSentAt
            ? `Location sent: ${clock(lastSentAt)}`
            : 'Waiting for GPS...'}
        </span>
        <span>Stops by itself at {clock(trip.expiresAt)}</span>
      </div>

      {trip.emergency && (
        <div className="trip-status is-emergency">
          <strong>🚨 Your family sees a crash warning</strong>
          <button type="button" onClick={() => setTripEmergency(false)} className="settings-btn">I am safe</button>
        </div>
      )}

      <div className="settings-item__title">Send the link to your family</div>
      <SendButtons message={message} />
      <div className="trip-link">
        <code>{link}</code>
        <button type="button" onClick={copy} className="settings-btn settings-btn--ghost"><FiCopy /> Copy</button>
      </div>
      <p className="settings-item__description settings-contacts__intro">
        ⚠️ Anyone with this link can see where you are. Send it only to people you trust.
        <br />
        📱 Keep this app open. Sharing can stop when the phone is locked or you switch to another app.
        <br />
        <Link to="/settings">Add family numbers in Settings</Link>
      </p>

      <div className="trip-send">
        <button type="button" disabled={busy} onClick={() => finish(true)} className="settings-btn settings-btn--primary">✅ I have arrived</button>
        <button type="button" disabled={busy} onClick={() => finish(false)} className="settings-btn settings-btn--ghost">Stop sharing</button>
      </div>
    </>
  );
}

function FinishedTrip() {
  const { trip, closeTrip } = useTrip();
  const arrived = trip.status === 'arrived';
  return (
    <>
      <div className={`trip-status${arrived ? ' is-active' : ''}`}>
        <strong>{arrived ? `✅ You have arrived: ${trip.destination.name}` : 'Sharing has stopped'}</strong>
        <span>Nobody can see your location now</span>
      </div>
      {arrived && (
        <>
          <div className="settings-item__title">Tell your family</div>
          <SendButtons message={`I have arrived safely: ${trip.destination.name}.`} />
        </>
      )}
      <button type="button" onClick={closeTrip} className="settings-btn settings-btn--ghost">New trip</button>
    </>
  );
}

export default function SafeReachPage() {
  const { trip } = useTrip();
  let content = <StartTrip />;
  if (trip) content = trip.status === 'active' ? <RunningTrip /> : <FinishedTrip />;

  return (
    <div className="settings-page mobile-page-padding mobile-main">
      <section className="settings-panel card">
        <div className="settings-panel__header">
          <h3 className="settings-section-title">
            <span className="settings-section-title__icon"><FiShield /></span>
            <span>Safe Reach</span>
          </h3>
        </div>
        {content}
      </section>
    </div>
  );
}
