/**
 * Rules for hazards reported by drivers (pothole, cattle, ...), without any I/O:
 * how long a report lives, when it is cleared, and which one to warn about.
 */

const { haversineDistance, calculateBearing } = require('./riskEngine');
const { alertDistanceForSpeed } = require('./blackSpot');

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** How long a report stays without anyone confirming it again. */
const HAZARD_TTL_MS = {
  pothole: 30 * DAY,
  speed_breaker: 90 * DAY,
  cattle: 30 * MINUTE,
  waterlogging: DAY,
  wrong_side: 10 * MINUTE,
};
const HAZARD_TYPES = Object.keys(HAZARD_TTL_MS);

/** A report of the same kind this close is the same hazard. */
const SAME_HAZARD_METERS = 50;
const CLEAR_VOTES = 2;
/** Quiet time between two hazard warnings: some roads have a pothole every few metres. */
const ALERT_GAP_MS = 20 * 1000;
/** A driver is not warned about what they reported a moment ago. */
const OWN_REPORT_QUIET_MS = 10 * MINUTE;
const MOVING_KMH = 10;
/** At low speed the GPS heading is unreliable, so only very near hazards count. */
const SLOW_ALERT_METERS = 100;
const AHEAD_DEGREES = 60;

const expiryFor = (type, now) => new Date(now + HAZARD_TTL_MS[type]);

/**
 * Cleared when two people say it is gone. The reporter alone can take back
 * a report that nobody else has confirmed.
 */
function isCleared({ reportedBy, confirmedBy = [], clearedBy = [] }) {
  if (clearedBy.length >= CLEAR_VOTES) return true;
  return confirmedBy.length === 0 && clearedBy.some((id) => String(id) === String(reportedBy));
}

function isAhead(hazard, { latitude, longitude, speed, heading }) {
  const distance = haversineDistance(latitude, longitude, hazard.latitude, hazard.longitude);
  if (!(speed >= MOVING_KMH) || !Number.isFinite(heading)) return distance <= SLOW_ALERT_METERS;
  if (distance > alertDistanceForSpeed(speed)) return false;
  const bearing = calculateBearing(latitude, longitude, hazard.latitude, hazard.longitude);
  const diff = Math.abs(((bearing - heading + 540) % 360) - 180);
  return diff <= AHEAD_DEGREES;
}

const newHazardState = () => ({ announced: new Set(), lastAt: -Infinity });

/**
 * The hazard to warn about now, or null. Each one is announced once per tracking
 * session. A wrong-side vehicle comes first, then the nearest.
 * `hazards` must be sorted nearest first.
 */
function nextHazardAlert(state, hazards, driver, now) {
  if (now - state.lastAt < ALERT_GAP_MS) return null;
  const candidates = hazards.filter((h) => !state.announced.has(h.id)
    && !(h.mine && now - new Date(h.reportedAt).getTime() < OWN_REPORT_QUIET_MS)
    && isAhead(h, driver));
  const hazard = candidates.find((h) => h.type === 'wrong_side') || candidates[0];
  if (!hazard) return null;
  state.announced.add(hazard.id);
  state.lastAt = now;
  return hazard;
}

module.exports = {
  HAZARD_TYPES, SAME_HAZARD_METERS, expiryFor, isCleared, newHazardState, nextHazardAlert,
};
