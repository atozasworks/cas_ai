/**
 * School, hospital and junction zones without any I/O: reading OpenStreetMap
 * places, finding the one a driver is at, and deciding when to warn.
 */

const { haversineDistance } = require('./riskEngine');

const AMENITY_TYPES = {
  school: 'school',
  college: 'school',
  university: 'school',
  hospital: 'hospital',
  clinic: 'hospital',
};
const LABELS = { school: 'School zone', hospital: 'Hospital zone', junction: 'Junction' };
const PRIORITY = { school: 0, hospital: 1, junction: 2 };

const MIN_RADIUS_M = 150;
const MAX_RADIUS_M = 300;
const WARNING_SECONDS = 10;
const FORGET_AFTER_MS = 2 * 60 * 1000;
const SAME_TYPE_GAP_MS = 20 * 1000;

/** Overpass element → the few fields kept in the cache, or null if it is not a zone. */
function compactZone(element) {
  const tags = element?.tags || {};
  const type = AMENITY_TYPES[tags.amenity]
    || (element?.type === 'node' && ['traffic_signals', 'crossing'].includes(tags.highway) ? 'junction' : null);
  if (!type) return null;

  // Schools are often mapped as an area, so distance is measured to its edge, not its middle.
  const b = element.bounds
    || { minlat: element.lat, minlon: element.lon, maxlat: element.lat, maxlon: element.lon };
  const box = [b.minlat, b.minlon, b.maxlat, b.maxlon];
  if (!box.every(Number.isFinite)) return null;
  return { id: `${element.type}/${element.id}`, type, name: tags.name || '', box };
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Distance at which to warn: about 10 seconds of driving. */
function zoneRadius(speedKmh) {
  const speed = Number.isFinite(speedKmh) ? speedKmh : 0;
  return clamp((speed / 3.6) * WARNING_SECONDS, MIN_RADIUS_M, MAX_RADIUS_M);
}

/** The zone at a position: schools before hospitals before junctions, then the nearest. */
function pickZone(zones, { latitude, longitude, speed }) {
  const radius = zoneRadius(speed);
  let best = null;
  for (const zone of zones) {
    const [minLat, minLon, maxLat, maxLon] = zone.box;
    const distance = haversineDistance(
      latitude, longitude,
      clamp(latitude, minLat, maxLat), clamp(longitude, minLon, maxLon)
    );
    if (distance > radius) continue;
    const order = PRIORITY[zone.type] - (best ? PRIORITY[best.zoneType] : Infinity);
    if (!best || order < 0 || (order === 0 && distance < best.distance)) {
      best = {
        id: zone.id, zoneType: zone.type, zoneLabel: LABELS[zone.type], name: zone.name, distance: Math.round(distance),
      };
    }
  }
  return best;
}

/**
 * True when this zone should be announced now. A place is announced once and again
 * only after it was out of range for 2 minutes. Junctions count as one place,
 * otherwise a city street would warn at every signal.
 */
function shouldAnnounceZone(state, zone, now) {
  for (const [key, seenAt] of state.seen) {
    if (now - seenAt > FORGET_AFTER_MS) state.seen.delete(key);
  }
  if (!zone) return false;

  const key = zone.zoneType === 'junction' ? 'junction' : zone.id;
  if (!state.seen.has(key) && now - (state.announcedAt[zone.zoneType] ?? -Infinity) < SAME_TYPE_GAP_MS) {
    return false;
  }
  const isNew = !state.seen.has(key);
  state.seen.set(key, now);
  if (isNew) state.announcedAt[zone.zoneType] = now;
  return isNew;
}

const newZoneState = () => ({ seen: new Map(), announcedAt: {} });

module.exports = { compactZone, pickZone, zoneRadius, shouldAnnounceZone, newZoneState };
