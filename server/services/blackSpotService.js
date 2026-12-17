/**
 * Black spot lookups: accident-prone zones near a position.
 */

const BlackSpot = require('../models/BlackSpot');
const { alertDistanceForSpeed } = require('../utils/blackSpot');
const { haversineDistance } = require('../utils/riskEngine');
const logger = require('../middleware/logger');

function toPublic(spot, fromLat, fromLon) {
  const [longitude, latitude] = spot.location.coordinates;
  const out = {
    id: String(spot._id),
    name: spot.name,
    reason: spot.reason || '',
    severity: spot.severity,
    latitude,
    longitude,
    source: spot.source,
    status: spot.status || 'approved',
  };
  if (Number.isFinite(fromLat) && Number.isFinite(fromLon)) {
    out.distance = Math.round(haversineDistance(fromLat, fromLon, latitude, longitude));
  }
  return out;
}

/** Active black spots within `radiusMeters`, nearest first. */
async function findNear(latitude, longitude, radiusMeters, limit = 200) {
  const spots = await BlackSpot.find({
    isActive: true,
    location: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: radiusMeters,
      },
    },
  }).limit(limit).lean();
  return spots.map((s) => toPublic(s, latitude, longitude));
}

/**
 * The nearest black spot the driver should be warned about now, or null.
 * Never throws: a lookup failure must not break the location pipeline.
 */
async function getApproachingBlackSpot(latitude, longitude, speedKmh) {
  try {
    const [nearest] = await findNear(latitude, longitude, alertDistanceForSpeed(speedKmh), 1);
    return nearest || null;
  } catch (err) {
    logger.debug('Black spot lookup failed:', err.message);
    return null;
  }
}

module.exports = { findNear, getApproachingBlackSpot, toPublic };
