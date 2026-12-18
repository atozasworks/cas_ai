/** Lookups of hazards reported by drivers. */

const Hazard = require('../models/Hazard');
const { alertDistanceForSpeed } = require('../utils/blackSpot');
const { haversineDistance } = require('../utils/riskEngine');
const logger = require('../middleware/logger');

const activeFilter = () => ({ status: 'active', expiresAt: { $gt: new Date() } });

/** What other drivers may see: never who reported it. */
function toPublic(hazard, { userId, latitude: fromLat, longitude: fromLon } = {}) {
  const [longitude, latitude] = hazard.location.coordinates;
  const out = {
    id: String(hazard._id),
    type: hazard.type,
    latitude,
    longitude,
    reportedAt: hazard.createdAt,
    confirmations: hazard.confirmedBy?.length || 0,
    mine: String(hazard.reportedBy) === String(userId),
  };
  if (Number.isFinite(fromLat) && Number.isFinite(fromLon)) {
    out.distance = Math.round(haversineDistance(fromLat, fromLon, latitude, longitude));
  }
  return out;
}

/** Active hazards around a position, nearest first. */
async function findNear(latitude, longitude, radiusMeters, { userId, type, limit = 200 } = {}) {
  const hazards = await Hazard.find({
    ...activeFilter(),
    ...(type ? { type } : {}),
    location: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: radiusMeters,
      },
    },
  }).limit(limit).lean();
  return hazards.map((h) => toPublic(h, { userId, latitude, longitude }));
}

/** Hazards within warning distance. Never throws: it must not break the location pipeline. */
async function findForDriver(latitude, longitude, speedKmh, userId) {
  try {
    return await findNear(latitude, longitude, alertDistanceForSpeed(speedKmh), { userId, limit: 50 });
  } catch (err) {
    logger.debug(`Hazard lookup failed: ${err.message}`);
    return [];
  }
}

module.exports = { activeFilter, findNear, findForDriver, toPublic };
