const BlackSpot = require('../models/BlackSpot');
const blackSpotService = require('../services/blackSpotService');
const { parseBlackSpotCsv } = require('../utils/blackSpot');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const MAX_IMPORT_ROWS = 2000;
/** A user may have this many suggestions waiting at once (stops flooding). */
const MAX_PENDING_PER_USER = 10;
/** A suggestion this close to an approved spot is treated as the same place. */
const SAME_PLACE_METERS = 50;

// GET /blackspots?lat=..&lng=..&radius=..   (radius in metres, default 25 km)
// Without lat/lng: the most recently added spots (used by the admin list).
exports.listBlackSpots = asyncHandler(async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);

  if (req.query.lat !== undefined && req.query.lng !== undefined
    && Number.isFinite(lat) && Number.isFinite(lng)) {
    const radius = Math.min(Math.max(Number(req.query.radius) || 25000, 100), 100000);
    const blackSpots = await blackSpotService.findNear(lat, lng, radius, 300);
    return res.json({ success: true, count: blackSpots.length, blackSpots });
  }

  const spots = await BlackSpot.find({ isActive: true }).sort({ createdAt: -1 }).limit(300).lean();
  const blackSpots = spots.map((s) => blackSpotService.toPublic(s));
  res.json({ success: true, count: blackSpots.length, blackSpots });
});

exports.createBlackSpot = asyncHandler(async (req, res) => {
  const { name, latitude, longitude, reason, severity } = req.body;
  const spot = await BlackSpot.create({
    name,
    reason: reason || '',
    severity: severity || 'high',
    location: { type: 'Point', coordinates: [longitude, latitude] },
    source: 'manual',
    createdBy: req.user?._id,
  });
  res.status(201).json({ success: true, blackSpot: blackSpotService.toPublic(spot) });
});

// POST /blackspots/import  { csv: "name,latitude,longitude,reason,severity\n..." , source? }
exports.importBlackSpots = asyncHandler(async (req, res) => {
  const { spots, errors } = parseBlackSpotCsv(req.body.csv);
  if (spots.length === 0) {
    throw new AppError(errors.length ? `No valid rows. Line ${errors[0].line}: ${errors[0].message}` : 'The list is empty', 400);
  }
  if (spots.length > MAX_IMPORT_ROWS) {
    throw new AppError(`Too many rows (${spots.length}). Import at most ${MAX_IMPORT_ROWS} at a time.`, 400);
  }

  const source = req.body.source || 'csv';
  await BlackSpot.insertMany(spots.map((s) => ({
    name: s.name,
    reason: s.reason,
    severity: s.severity,
    location: { type: 'Point', coordinates: [s.longitude, s.latitude] },
    source,
    createdBy: req.user?._id,
  })));

  res.status(201).json({ success: true, imported: spots.length, skipped: errors });
});

// POST /blackspots/suggest — saved inactive, so nobody is warned until an admin approves.
exports.suggestBlackSpot = asyncHandler(async (req, res) => {
  const { name, latitude, longitude, reason } = req.body;

  const waiting = await BlackSpot.countDocuments({ createdBy: req.user._id, status: 'pending' });
  if (waiting >= MAX_PENDING_PER_USER) {
    throw new AppError(`You already have ${waiting} suggestions waiting for approval. Please wait for a review.`, 429);
  }
  const [existing] = await blackSpotService.findNear(latitude, longitude, SAME_PLACE_METERS, 1);
  if (existing) {
    throw new AppError(`This place is already listed as "${existing.name}"`, 409);
  }

  const spot = await BlackSpot.create({
    name,
    reason: reason || '',
    location: { type: 'Point', coordinates: [longitude, latitude] },
    source: 'user suggestion',
    status: 'pending',
    isActive: false,
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, blackSpot: blackSpotService.toPublic(spot) });
});

exports.listMySuggestions = asyncHandler(async (req, res) => {
  const spots = await BlackSpot.find({ createdBy: req.user._id, source: 'user suggestion' })
    .sort({ createdAt: -1 }).limit(50).lean();
  res.json({ success: true, blackSpots: spots.map((s) => blackSpotService.toPublic(s)) });
});

exports.listPending = asyncHandler(async (req, res) => {
  const spots = await BlackSpot.find({ status: 'pending' })
    .sort({ createdAt: 1 }).limit(200).populate('createdBy', 'name').lean();
  res.json({
    success: true,
    blackSpots: spots.map((s) => ({
      ...blackSpotService.toPublic(s),
      suggestedBy: s.createdBy?.name || 'Unknown user',
      suggestedAt: s.createdAt,
    })),
  });
});

const reviewSuggestion = (status) => asyncHandler(async (req, res) => {
  // Matching on "pending" keeps two admins from deciding the same suggestion twice.
  const spot = await BlackSpot.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    { status, isActive: status === 'approved', reviewedBy: req.user?._id, reviewedAt: new Date() },
    { new: true }
  );
  if (!spot) throw new AppError('This suggestion was not found or is already reviewed', 404);
  res.json({ success: true, blackSpot: blackSpotService.toPublic(spot) });
});

exports.approveSuggestion = reviewSuggestion('approved');
exports.rejectSuggestion = reviewSuggestion('rejected');

exports.deleteBlackSpot = asyncHandler(async (req, res) => {
  const spot = await BlackSpot.findByIdAndDelete(req.params.id);
  if (!spot) throw new AppError('Black spot not found', 404);
  res.json({ success: true });
});
