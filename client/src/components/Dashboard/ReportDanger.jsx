import React, { useCallback, useEffect, useState } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { blackSpotAPI, hazardAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useNearbyHazards } from '../../hooks/useNearbyHazards';
import { HAZARDS } from '../../utils/hazards';
import BlackSpotMap from './BlackSpotMap';
import HazardInfo from './HazardInfo';

const STATUS_LABEL = {
  pending: 'Waiting for approval',
  approved: 'Approved',
  rejected: 'Not accepted',
};
const MINUTES_AGO = [1, 3, 5];
/** A fix worse than this would put the hazard on the wrong road. */
const MAX_ACCURACY_M = 100;
const LIST_RADIUS_M = 5000;

const currentFix = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error('Location is not supported by this browser'));
    return;
  }
  navigator.geolocation.getCurrentPosition(resolve, reject, {
    enableHighAccuracy: true, timeout: 10000, maximumAge: 3000,
  });
});

/**
 * One page for every danger. A hazard is sent with one tap and reaches other
 * drivers at once; an accident-prone place goes to an admin for approval.
 */
export default function ReportDanger() {
  const { positionMinutesAgo } = useSocket();
  const [place, setPlace] = useState('here'); // 'here', minutes ago, or 'map'
  const [picked, setPicked] = useState(null);
  const [mapCenter, setMapCenter] = useState(null);
  const [showAccidentForm, setShowAccidentForm] = useState(false);
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [spots, setSpots] = useState([]);
  const [mine, setMine] = useState([]);
  const { hazards, reload: reloadHazards } = useNearbyHazards(mapCenter?.[0], mapCenter?.[1], LIST_RADIUS_M);

  const loadBlackSpots = useCallback(() => {
    blackSpotAPI.list().then((data) => setSpots(data.blackSpots || [])).catch(() => {});
    blackSpotAPI.mine()
      .then((data) => setMine(data.blackSpots || []))
      .catch((err) => toast.error(err?.message || 'Failed to load your suggestions'));
  }, []);

  useEffect(() => { loadBlackSpots(); }, [loadBlackSpots]);

  useEffect(() => {
    currentFix()
      .then(({ coords }) => setMapCenter((prev) => prev || [coords.latitude, coords.longitude]))
      .catch(() => {});
  }, []);

  const pastPlaces = MINUTES_AGO
    .map((minutes) => ({ minutes, position: positionMinutesAgo(minutes) }))
    .filter((p) => p.position);

  const choose = (nextPlace, position) => {
    setPlace(nextPlace);
    setPicked(position);
    if (position && nextPlace !== 'map') setMapCenter(position);
  };

  /** The chosen place, or null after telling the user what to do. */
  const resolvePlace = async () => {
    if (place !== 'here') return picked;
    try {
      const { coords } = await currentFix();
      const here = [coords.latitude, coords.longitude];
      setMapCenter(here);
      if (coords.accuracy <= MAX_ACCURACY_M) return here;
      toast.error('GPS is not accurate here. Tap the place on the map.', { duration: 7000 });
    } catch (err) {
      toast.error(`Location unavailable (${err.message}). Tap the place on the map.`, { duration: 7000 });
    }
    return null;
  };

  const reportHazard = async (type) => {
    setBusy(true);
    try {
      const position = await resolvePlace();
      if (!position) return;
      const { isNew } = await hazardAPI.report({ type, latitude: position[0], longitude: position[1] });
      toast.success(isNew
        ? `${HAZARDS[type].emoji} Reported. Thank you!`
        : `${HAZARDS[type].emoji} Already reported. Thanks for confirming!`);
      choose('here', null);
      reloadHazards();
    } catch (err) {
      toast.error(err?.message || 'Failed to send the report');
    } finally {
      setBusy(false);
    }
  };

  const suggestBlackSpot = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Enter a name for the place');
      return;
    }
    setBusy(true);
    try {
      const position = await resolvePlace();
      if (!position) return;
      await blackSpotAPI.suggest({
        name: name.trim(), reason: reason.trim(), latitude: position[0], longitude: position[1],
      });
      toast.success('Thank you! Sent for approval');
      choose('here', null);
      setName('');
      setReason('');
      setShowAccidentForm(false);
      loadBlackSpots();
    } catch (err) {
      toast.error(err?.message || 'Failed to send the suggestion');
    } finally {
      setBusy(false);
    }
  };

  const placeButton = (key, label, onClick) => (
    <button type="button" key={key} aria-pressed={place === key} onClick={onClick} className={`hazard-place${place === key ? ' is-active' : ''}`}>
      {label}
    </button>
  );

  return (
    <section className="settings-panel card">
      <div className="settings-panel__header">
        <h3 className="settings-section-title">
          <span className="settings-section-title__icon"><FiAlertTriangle /></span>
          <span>Report a danger</span>
        </h3>
      </div>
      <p className="settings-item__description settings-contacts__intro">
        🚗 Do not touch the phone while driving. Ask a passenger, or stop first.
      </p>

      <div className="settings-item__title">1. Where?</div>
      <div className="hazard-places">
        {placeButton('here', '📍 Here, now', () => choose('here', null))}
        {pastPlaces.map(({ minutes, position }) => placeButton(
          minutes, `${minutes} min ago`, () => choose(minutes, position)
        ))}
        {place === 'map' && placeButton('map', '🔵 Place on map', () => {})}
      </div>

      <div className="settings-item__title">2. What did you see?</div>
      <div className="hazard-grid">
        {Object.entries(HAZARDS).map(([type, info]) => (
          <button type="button" key={type} disabled={busy} onClick={() => reportHazard(type)} className="hazard-button">
            <span className="hazard-button__emoji" aria-hidden>{info.emoji}</span>
            <span>{info.en}</span>
          </button>
        ))}
        <button
          type="button"
          disabled={busy}
          aria-expanded={showAccidentForm}
          onClick={() => setShowAccidentForm((open) => !open)}
          className={`hazard-button${showAccidentForm ? ' is-active' : ''}`}
        >
          <span className="hazard-button__emoji" aria-hidden>⚠️</span>
          <span>Accidents happen here</span>
        </button>
      </div>

      {showAccidentForm && (
        <>
          <p className="settings-item__description settings-contacts__intro">
            Name the place. Drivers are warned once an admin approves it.
          </p>
          <form onSubmit={suggestBlackSpot} className="settings-contacts__form">
            <input type="text" maxLength={120} placeholder="Place name" aria-label="Place name" value={name} onChange={(e) => setName(e.target.value)} className="settings-input" />
            <input type="text" maxLength={200} placeholder="Why dangerous?" aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} className="settings-input" />
            <button type="submit" disabled={busy} className="settings-btn settings-btn--primary">
              {busy ? 'Sending...' : 'Send'}
            </button>
          </form>
        </>
      )}

      <p className="settings-item__description settings-contacts__intro">
        For another place, tap it on the map first. 🔴 = Accident-prone
      </p>
      <BlackSpotMap
        center={mapCenter}
        onPick={(lat, lng) => choose('map', [lat, lng])}
        picked={picked}
        spots={spots}
        hazards={hazards}
        onHazardChange={reloadHazards}
      />

      <div className="settings-item__title settings-blackspot__count">Reports within 5 km: {hazards.length}</div>
      {hazards.length === 0 ? (
        <p className="settings-contacts__empty">No reports right now.</p>
      ) : (
        <ul className="settings-contacts__list settings-blackspot__list">
          {hazards.map((h) => (
            <li key={h.id} className="settings-contacts__row"><HazardInfo hazard={h} onChange={reloadHazards} /></li>
          ))}
        </ul>
      )}

      {mine.length > 0 && (
        <>
          <div className="settings-item__title settings-blackspot__count">
            Accident-prone places I suggested
          </div>
          <ul className="settings-contacts__list settings-blackspot__list">
            {mine.map((s) => (
              <li key={s.id} className="settings-contacts__row">
                <div className="settings-contacts__who">
                  <span className="settings-value">{s.name}</span>
                  {s.reason && <span className="settings-item__description">{s.reason}</span>}
                </div>
                <span className={`settings-blackspot__status is-${s.status}`}>{STATUS_LABEL[s.status]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
