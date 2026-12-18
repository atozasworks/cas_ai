const Vehicle = require('../models/Vehicle');
const locationService = require('./locationService');
const { MAX_AHEAD_M, mustGiveWay } = require('../utils/ambulance');

/** Tell every driver ahead that an ambulance comes from behind. Returns how many. */
async function warnDriversAhead(vehicleId, ownerId, { latitude, longitude, speed, heading }) {
  const now = Date.now();
  const [nearby, own] = await Promise.all([
    locationService.getNearbyVehicles(String(vehicleId), latitude, longitude, MAX_AHEAD_M),
    Vehicle.find({ owner: ownerId }).select('_id').lean(),
  ]);
  const ownIds = new Set(own.map((v) => String(v._id)));
  // Loaded here because the socket layer itself loads the services.
  const io = require('../sockets').getIO();

  let warned = 0;
  for (const vehicle of nearby) {
    if (ownIds.has(String(vehicle.vehicleId))) continue;
    const distance = mustGiveWay({ latitude, longitude, speed, heading }, vehicle, now);
    if (distance === null) continue;
    io?.to(`vehicle:${vehicle.vehicleId}`).emit('alert:ambulance', { distance });
    warned += 1;
  }
  return warned;
}

module.exports = { warnDriversAhead };
