/** Which drivers must give way to an ambulance. No I/O here. */

const { FRESH_MS, relative } = require('./roadUser');

const LEAD_SECONDS = 25;
const MIN_AHEAD_M = 100;
const MAX_AHEAD_M = 500;
const SIDE_METERS = 25;
/** A slower vehicle has no reliable direction, so only its place counts. */
const MOVING_KMH = 8;

const angleBetween = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);

/**
 * Is this vehicle on the ambulance's way, with the ambulance coming from behind?
 * @returns {number|null} distance in metres, rounded to 10
 */
function mustGiveWay(ambulance, vehicle, now) {
  if (now - vehicle.at > FRESH_MS) return null;
  const moving = vehicle.speed >= MOVING_KMH;
  if (moving && angleBetween(ambulance.heading, vehicle.heading) > 45) return null;

  const { ahead, sideways } = relative(ambulance, vehicle);
  // Both are on the same road, so the vehicle has moved on since its position was sent.
  const distance = ahead + (moving ? ((now - vehicle.at) / 3600) * vehicle.speed : 0);
  const reach = Math.min(MAX_AHEAD_M, Math.max(MIN_AHEAD_M, (ambulance.speed / 3.6) * LEAD_SECONDS));
  if (sideways > SIDE_METERS || distance <= 0 || distance > reach) return null;
  return Math.round(distance / 10) * 10;
}

module.exports = { MAX_AHEAD_M, mustGiveWay };
