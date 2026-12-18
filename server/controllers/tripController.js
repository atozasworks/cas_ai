const crypto = require('crypto');
const Trip = require('../models/Trip');
const { MAX_TRIP_MS, tripProgress, tripStatus, toFamilyView } = require('../utils/trip');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const toDriverView = (trip) => ({
  id: String(trip._id),
  token: trip.token,
  destination: trip.destination,
  status: tripStatus(trip, Date.now()),
  emergency: trip.emergency,
  startedAt: trip.createdAt,
  expiresAt: trip.expiresAt,
  endedAt: trip.endedAt || null,
});

const running = (userId) => ({ user: userId, status: 'active', expiresAt: { $gt: new Date() } });

/** Ending a trip also erases where the driver was. */
const ended = (status) => ({
  $set: { status, endedAt: new Date(), emergency: false }, $unset: { position: 1 },
});

// POST /trips  { destination: { name, latitude, longitude } }
exports.startTrip = asyncHandler(async (req, res) => {
  // One shared trip at a time: an older link stops working as live.
  await Trip.updateMany({ user: req.user._id, status: 'active' }, ended('stopped'));
  const trip = await Trip.create({
    user: req.user._id,
    token: crypto.randomBytes(24).toString('base64url'),
    destination: req.body.destination,
    expiresAt: new Date(Date.now() + MAX_TRIP_MS),
  });
  res.status(201).json({ success: true, trip: toDriverView(trip) });
});

exports.getActiveTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findOne(running(req.user._id)).sort({ createdAt: -1 });
  res.json({ success: true, trip: trip ? toDriverView(trip) : null });
});

async function findOwnTrip(req) {
  const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id });
  if (!trip) throw new AppError('Trip not found', 404);
  return trip;
}

// POST /trips/:id/update  { latitude, longitude, accuracy, speed, emergency }
exports.updateTrip = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  const { latitude, longitude, accuracy, speed, emergency } = req.body;

  const change = { emergency };
  let arrived = false;
  if (latitude !== undefined) {
    const progress = tripProgress(trip, { latitude, longitude, accuracy, speed });
    arrived = progress.arrived && !emergency;
    change.departed = progress.departed;
    change.position = { latitude, longitude, accuracy, at: new Date() };
  }

  // Matching on a running trip keeps a late update from reopening an ended one.
  const updated = await Trip.findOneAndUpdate(
    { _id: trip._id, ...running(req.user._id) },
    arrived ? ended('arrived') : { $set: change },
    { new: true }
  );
  res.json({ success: true, trip: toDriverView(updated || await findOwnTrip(req)) });
});

// POST /trips/:id/end  { arrived: true | false }
exports.endTrip = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  const updated = await Trip.findOneAndUpdate(
    { _id: trip._id, status: 'active' }, ended(req.body.arrived ? 'arrived' : 'stopped'), { new: true }
  );
  res.json({ success: true, trip: toDriverView(updated || await findOwnTrip(req)) });
});

// GET /trips/shared/:token — no login: the family opens this from the link.
exports.getSharedTrip = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const trip = await Trip.findOne({ token: String(req.params.token) }).populate('user', 'name').lean();
  if (!trip || !trip.user) throw new AppError('This link is not valid any more', 404);
  res.json({ success: true, trip: toFamilyView(trip, trip.user.name, Date.now()) });
});
