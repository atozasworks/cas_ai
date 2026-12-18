import React, { useEffect, useState } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { getSharedTrip } from '../../services/api';
import { EMERGENCY_NUMBERS, mapLink, telLink } from '../../utils/emergency';
import { formatDistance, haversineMeters } from '../../utils/helpers';

const REFRESH_MS = 10000;
/** Older than this, the family is told that the position may be out of date. */
const STALE_SECONDS = 90;

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';

const emojiIcon = (emoji) => L.divIcon({
  className: '', html: `<div class="trip-marker">${emoji}</div>`, iconSize: [40, 40], iconAnchor: [20, 20],
});
const driverIcon = emojiIcon('🚗');
const destinationIcon = emojiIcon('🏁');

const clock = (time) => new Date(time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

function ageText(seconds) {
  if (seconds < 60) return 'ಈಗಷ್ಟೇ · just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} ನಿಮಿಷ ಹಿಂದೆ · ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return `${hours} ಗಂಟೆ ಹಿಂದೆ · ${hours} h ago`;
}

/** Keeps the vehicle in view until the viewer moves the map. */
function FollowVehicle({ latitude, longitude, follow, onDrag }) {
  const map = useMap();
  useMapEvents({ dragstart: onDrag });
  useEffect(() => {
    if (follow) map.setView([latitude, longitude], map.getZoom(), { animate: true });
  }, [latitude, longitude, follow, map]);
  return null;
}

function TripMap({ position, destination }) {
  const [follow, setFollow] = useState(true);
  const point = [position.latitude, position.longitude];
  return (
    <div className="trip-live__map">
      <MapContainer center={point} zoom={15} style={{ position: 'absolute', inset: 0 }}>
        <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} maxZoom={19} referrerPolicy="strict-origin-when-cross-origin" />
        <FollowVehicle {...position} follow={follow} onDrag={() => setFollow(false)} />
        {position.accuracy > 50 && <Circle center={point} radius={position.accuracy} pathOptions={{ weight: 1, fillOpacity: 0.1 }} />}
        <Marker position={point} icon={driverIcon} />
        <Marker position={[destination.latitude, destination.longitude]} icon={destinationIcon}>
          <Popup>{destination.name}</Popup>
        </Marker>
      </MapContainer>
      {!follow && (
        <button type="button" onClick={() => setFollow(true)} className="trip-live__recenter">🚗 ವಾಹನ ತೋರಿಸಿ · Show vehicle</button>
      )}
    </div>
  );
}

function Message({ title, children, tone = '' }) {
  return (
    <div className={`trip-status ${tone}`} role="status">
      <strong>{title}</strong>
      {children && <span>{children}</span>}
    </div>
  );
}

function RunningTrip({ trip, age }) {
  const { position, destination, driverName, emergency } = trip;
  return (
    <>
      {emergency && (
        <div className="trip-status is-emergency" role="alert">
          <strong>🚨 {driverName}: ಅಪಘಾತ ಆಗಿರಬಹುದು · Possible accident</strong>
          <span>
            App ಒಂದು ಜೋರಾದ ಹೊಡೆತ ಗುರುತಿಸಿದೆ. ತಕ್ಷಣ phone ಮಾಡಿ; ಉತ್ತರ ಇಲ್ಲದಿದ್ದರೆ 112 ಗೆ ಕರೆ ಮಾಡಿ.
            {' '}The app detected a strong impact. Call them now; if there is no answer, call 112.
          </span>
          <span className="trip-send">
            <a href={telLink(EMERGENCY_NUMBERS.helpline)} className="settings-btn">📞 112</a>
            {position && <a href={mapLink(position)} target="_blank" rel="noreferrer" className="settings-btn">📍 ಈ ಜಾಗ · Open in Maps</a>}
          </span>
        </div>
      )}
      {!position ? (
        <Message title="ಜಾಗಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದೆ · Waiting for the first location" />
      ) : (
        <>
          <Message
            tone={age > STALE_SECONDS ? 'is-stale' : 'is-active'}
            title={`${driverName} → ${destination.name}`}
          >
            ಕೊನೆಯ ಮಾಹಿತಿ · Last update: {ageText(age)}
            {' · '}
            {formatDistance(haversineMeters(position.latitude, position.longitude, destination.latitude, destination.longitude))}
            {' '}ಉಳಿದಿದೆ (ನೇರ ದೂರ) · left (straight line)
          </Message>
          {age > STALE_SECONDS && !emergency && (
            <p className="trip-live__note">
              ಹೊಸ ಮಾಹಿತಿ ಬಂದಿಲ್ಲ. Network ಇಲ್ಲದಿರಬಹುದು ಅಥವಾ phone lock ಆಗಿರಬಹುದು; ಇದರ ಅರ್ಥ ಅಪಘಾತ ಎಂದಲ್ಲ.
              <br />
              No new information. There may be no network or the phone may be locked. This does not mean an accident.
            </p>
          )}
          <TripMap position={position} destination={destination} />
        </>
      )}
    </>
  );
}

/** What the family sees from the link. No login and no app needed. */
export default function LiveTripPage({ token }) {
  const [trip, setTrip] = useState(null);
  const [fetchedAt, setFetchedAt] = useState(0);
  const [problem, setProblem] = useState(null); // 'gone' or 'offline'
  const [, tick] = useState(0);

  const finished = problem === 'gone' || Boolean(trip && trip.status !== 'active');

  useEffect(() => {
    if (finished) return undefined;
    let cancelled = false;
    const load = () => getSharedTrip(token)
      .then((data) => {
        if (cancelled) return;
        setTrip(data.trip);
        setFetchedAt(Date.now());
        setProblem(null);
      })
      .catch((err) => { if (!cancelled) setProblem(err.status === 404 ? 'gone' : 'offline'); })
      // Also moves "last update" forward while there is no connection.
      .finally(() => { if (!cancelled) tick((n) => n + 1); });
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => { cancelled = true; clearInterval(timer); };
  }, [token, finished]);

  let content;
  if (problem === 'gone') {
    content = <Message title="ಈ link ಈಗ ಕೆಲಸ ಮಾಡುವುದಿಲ್ಲ · This link is not valid any more" />;
  } else if (!trip) {
    content = <Message title={problem ? 'ಸಂಪರ್ಕ ಸಿಗುತ್ತಿಲ್ಲ, ಮತ್ತೆ ಪ್ರಯತ್ನಿಸುತ್ತಿದೆ · No connection, trying again' : 'ತೆರೆಯುತ್ತಿದೆ · Loading...'} />;
  } else if (trip.status === 'active') {
    const age = trip.position ? trip.position.ageSeconds + (Date.now() - fetchedAt) / 1000 : 0;
    content = (
      <>
        {problem === 'offline' && <Message tone="is-stale" title="ನಿಮ್ಮ internet ಪರೀಕ್ಷಿಸಿ · Check your own internet connection" />}
        <RunningTrip trip={trip} age={age} />
      </>
    );
  } else if (trip.status === 'arrived') {
    content = (
      <Message tone="is-active" title={`✅ ${trip.driverName} ಸುರಕ್ಷಿತವಾಗಿ ತಲುಪಿದ್ದಾರೆ · has arrived safely`}>
        {trip.destination.name} · {clock(trip.endedAt)}
      </Message>
    );
  } else {
    content = (
      <Message title={`${trip.driverName} ಈಗ ಜಾಗ ಹಂಚುತ್ತಿಲ್ಲ · is no longer sharing the location`}>
        {trip.status === 'expired'
          ? '12 ಗಂಟೆ ಮುಗಿದಿದೆ; ತಲುಪಿದ್ದು ಖಚಿತವಾಗಿಲ್ಲ. ಒಮ್ಮೆ phone ಮಾಡಿ · 12 hours are over and the arrival was not confirmed. Please call them.'
          : 'ಅವರೇ ನಿಲ್ಲಿಸಿದ್ದಾರೆ · They stopped it themselves.'}
      </Message>
    );
  }

  return (
    <div className="trip-live">
      <header className="trip-live__header">🛡️ <strong>UCASAAPP</strong> · ಸುರಕ್ಷಿತ ಪ್ರಯಾಣ · Safe Reach</header>
      {content}
      <footer className="trip-live__footer">
        <span>ನಿಮ್ಮ ಪ್ರಯಾಣವನ್ನೂ ಮನೆಯವರಿಗೆ ತೋರಿಸಿ · Share your own trips too</span>
        <a href="/home" className="settings-btn settings-btn--primary">ನೀವೂ ಬಳಸಿ · Try the app</a>
      </footer>
    </div>
  );
}
