/** Rules for a shared trip (Safe Reach), without any I/O. */

const { haversineDistance } = require('./riskEngine');

/** Sharing always ends after this, even if the driver forgets to stop it. */
const MAX_TRIP_MS = 12 * 60 * 60 * 1000;
const ARRIVE_METERS = 200;
/** A trip must first have been this far away, so one that starts near its end is not over at once. */
const DEPARTED_METERS = 500;
/** Faster than this the driver is only passing the place. */
const ARRIVE_MAX_KMH = 30;
const MAX_ACCURACY_M = 200;

/** What a new position means: has the trip really started, and has it arrived? */
function tripProgress({ destination, departed = false }, { latitude, longitude, accuracy = 0, speed = 0 }) {
  if (accuracy > MAX_ACCURACY_M) return { departed, arrived: false };
  const distance = haversineDistance(latitude, longitude, destination.latitude, destination.longitude);
  return {
    departed: departed || distance >= DEPARTED_METERS,
    arrived: departed && distance <= ARRIVE_METERS && speed <= ARRIVE_MAX_KMH,
  };
}

const tripStatus = (trip, now) => (
  trip.status === 'active' && new Date(trip.expiresAt).getTime() <= now ? 'expired' : trip.status
);

/**
 * What the family sees. The position is given only while the trip is running,
 * and nothing but a name identifies the driver.
 */
function toFamilyView(trip, driverName, now) {
  const status = tripStatus(trip, now);
  const view = {
    status,
    driverName,
    destination: { name: trip.destination.name },
    startedAt: trip.createdAt,
    endedAt: trip.endedAt || null,
  };
  if (status !== 'active') return view;

  view.destination = { ...trip.destination };
  view.emergency = Boolean(trip.emergency);
  if (trip.position) {
    const { latitude, longitude, accuracy, at } = trip.position;
    // An age instead of a time, so a wrong clock on the family's phone does not matter.
    view.position = { latitude, longitude, accuracy, ageSeconds: Math.max(0, Math.round((now - new Date(at).getTime()) / 1000)) };
  }
  return view;
}

module.exports = { MAX_TRIP_MS, tripProgress, tripStatus, toFamilyView };
