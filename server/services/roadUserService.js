const RoadUser = require('../models/RoadUser');
const Vehicle = require('../models/Vehicle');
const locationService = require('./locationService');
const { FRESH_MS, SEARCH_METERS, roadUserStatus, nearestApproach } = require('../utils/roadUser');

const EARTH_RADIUS_M = 6378100;

const stop = (userId) => RoadUser.deleteOne({ user: userId });

/** Save where a walker or cyclist is, and look for a vehicle coming towards them. */
async function updatePosition(userId, { kind, latitude, longitude, accuracy, speed, heading }) {
  const status = roadUserStatus({ kind, accuracy, speed });
  if (status !== 'ok') {
    await stop(userId);
    return { status, approaching: null };
  }

  const now = Date.now();
  await RoadUser.updateOne({ user: userId }, {
    $set: {
      kind, speed, heading, at: new Date(now), location: { type: 'Point', coordinates: [longitude, latitude] },
    },
  }, { upsert: true });

  const [nearby, own] = await Promise.all([
    locationService.getNearbyVehicles(null, latitude, longitude, SEARCH_METERS),
    Vehicle.find({ owner: userId }).select('_id').lean(),
  ]);
  const ownIds = new Set(own.map((v) => String(v._id)));
  const person = { latitude, longitude, speed, heading, at: now };
  const found = nearestApproach(
    nearby.filter((v) => !ownIds.has(String(v.vehicleId))).map((vehicle) => ({ vehicle, person })), now
  );
  return { status, approaching: found && { distance: found.distance, seconds: found.seconds } };
}

/** The walker or cyclist this vehicle will reach first, as { id, kind, distance, seconds }, or null. */
async function findAhead(userId, vehicle) {
  const now = Date.now();
  const people = await RoadUser.find({
    at: { $gte: new Date(now - FRESH_MS) },
    location: {
      $geoWithin: { $centerSphere: [[vehicle.longitude, vehicle.latitude], SEARCH_METERS / EARTH_RADIUS_M] },
    },
  }).limit(100).lean();

  const found = nearestApproach(people.filter((p) => String(p.user) !== String(userId)).map((p) => ({
    item: p,
    vehicle: { ...vehicle, at: now },
    person: {
      latitude: p.location.coordinates[1], longitude: p.location.coordinates[0],
      speed: p.speed, heading: p.heading, at: p.at.getTime(),
    },
  })), now);
  return found && {
    id: String(found.item._id), kind: found.item.kind, distance: found.distance, seconds: found.seconds,
  };
}

module.exports = { updatePosition, stop, findAhead };
