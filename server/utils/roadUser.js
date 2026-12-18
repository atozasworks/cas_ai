/** People on foot or on a bicycle, and vehicles coming towards them. No I/O here. */

/** Straight-line speeds above this mean that the person is in a vehicle now. */
const MAX_KMH = { walk: 12, cycle: 40 };
/** A worse GPS fix cannot tell the road from the house next to it. */
const MAX_ACCURACY_M = 50;
const FRESH_MS = 12000;
const SEARCH_METERS = 400;
/** How far beside the vehicle's line a person may be. A line from GPS is never exact. */
const SIDE_METERS = 20;
const WARN_SECONDS = 12;
const MIN_CLOSING_KMH = 15;
const REPEAT_MS = 60000;

const rad = (degrees) => (degrees * Math.PI) / 180;

/** Can this person be warned and shown to drivers? */
function roadUserStatus({ kind, accuracy = 0, speed = 0 }) {
  if (accuracy > MAX_ACCURACY_M) return 'weak-gps';
  return speed > MAX_KMH[kind] ? 'in-vehicle' : 'ok';
}

/** How far `target` is ahead of and beside the line on which `from` is heading, in metres. */
function relative(from, target) {
  const heading = rad(from.heading || 0);
  const north = (target.latitude - from.latitude) * 111320;
  const east = (target.longitude - from.longitude) * 111320 * Math.cos(rad(from.latitude));
  return {
    ahead: north * Math.cos(heading) + east * Math.sin(heading),
    sideways: Math.abs(north * Math.sin(heading) - east * Math.cos(heading)),
  };
}

/**
 * Is the vehicle about to reach this person? Both need { latitude, longitude, speed, heading }
 * and the time `at` (ms) of their position.
 * @returns {{ distance: number, seconds: number } | null}
 */
function approach(vehicle, person, now) {
  if (now - vehicle.at > FRESH_MS || now - person.at > FRESH_MS) return null;
  const place = relative(vehicle, person);
  if (place.sideways > SIDE_METERS) return null;

  // A cyclist going the same way is reached later than one who stands still.
  const sameWay = Number.isFinite(person.heading)
    ? (person.speed || 0) * Math.cos(rad(person.heading - (vehicle.heading || 0))) : 0;
  const closingKmh = vehicle.speed - sameWay;
  if (!(closingKmh >= MIN_CLOSING_KMH)) return null;

  const travelled = ((now - vehicle.at) / 3600) * vehicle.speed;
  const ahead = place.ahead - travelled;
  const seconds = (ahead * 3.6) / closingKmh;
  if (ahead < 0 || seconds > WARN_SECONDS) return null;
  return { distance: Math.round(ahead / 10) * 10, seconds: Math.round(seconds) };
}

/** The first one to be reached, as { item, distance, seconds }, or null. */
function nearestApproach(pairs, now) {
  return pairs
    .map(({ item, vehicle, person }) => ({ item, ...approach(vehicle, person, now) }))
    .filter((found) => found.seconds !== undefined)
    .sort((a, b) => a.seconds - b.seconds)[0] || null;
}

/** Warn a driver about the same person once a minute only. `warned` is a Map: id -> time. */
function shouldWarnDriver(warned, id, now) {
  for (const [key, at] of warned) if (now - at > REPEAT_MS) warned.delete(key);
  if (warned.has(id)) return false;
  warned.set(id, now);
  return true;
}

module.exports = {
  FRESH_MS, SEARCH_METERS, relative, roadUserStatus, approach, nearestApproach, shouldWarnDriver,
};
