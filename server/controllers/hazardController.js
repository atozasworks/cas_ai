const Hazard = require('../models/Hazard');
const hazardService = require('../services/hazardService');
const { SAME_HAZARD_METERS, expiryFor, isCleared } = require('../utils/hazard');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

/** New reports one user may send per hour. */
const MAX_REPORTS_PER_HOUR = 10;

/** "I saw it too": counts the user, forgets earlier "gone" votes and restarts the timer. */
function confirm(hazard, userId) {
  const isReporter = String(hazard.reportedBy) === String(userId);
  return Hazard.findOneAndUpdate(
    { _id: hazard._id, ...hazardService.activeFilter() },
    {
      $set: { clearedBy: [], expiresAt: expiryFor(hazard.type, Date.now()) },
      ...(isReporter ? {} : { $addToSet: { confirmedBy: userId } }),
    },
    { new: true }
  );
}

// GET /hazards?lat=..&lng=..&radius=..   (radius in metres, default 25 km)
exports.listHazards = asyncHandler(async (req, res) => {
  const { lat, lng, radius } = req.query;
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!lat || !lng || !(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) {
    throw new AppError('lat and lng are required', 400);
  }
  const meters = Math.min(Math.max(Number(radius) || 25000, 100), 50000);
  const hazards = await hazardService.findNear(latitude, longitude, meters, { userId: req.user._id });
  res.json({ success: true, count: hazards.length, hazards });
});

// POST /hazards  { type, latitude, longitude }
exports.reportHazard = asyncHandler(async (req, res) => {
  const { type, latitude, longitude } = req.body;
  const userId = req.user._id;

  const [existing] = await hazardService.findNear(latitude, longitude, SAME_HAZARD_METERS, { type, limit: 1 });
  if (existing) {
    const known = await confirm(await Hazard.findById(existing.id), userId);
    if (known) {
      return res.json({ success: true, isNew: false, hazard: hazardService.toPublic(known, { userId }) });
    }
  }

  const recent = await Hazard.countDocuments({
    reportedBy: userId, createdAt: { $gt: new Date(Date.now() - 60 * 60 * 1000) },
  });
  if (recent >= MAX_REPORTS_PER_HOUR) {
    throw new AppError(`You can send ${MAX_REPORTS_PER_HOUR} reports per hour. Please try again later.`, 429);
  }

  const hazard = await Hazard.create({
    type,
    location: { type: 'Point', coordinates: [longitude, latitude] },
    expiresAt: expiryFor(type, Date.now()),
    reportedBy: userId,
  });
  return res.status(201).json({ success: true, isNew: true, hazard: hazardService.toPublic(hazard, { userId }) });
});

// POST /hazards/:id/vote  { present: true | false }
exports.voteHazard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const filter = { _id: req.params.id, ...hazardService.activeFilter() };

  let hazard;
  if (req.body.present) {
    const found = await Hazard.findOne(filter);
    hazard = found && await confirm(found, userId);
  } else {
    hazard = await Hazard.findOneAndUpdate(
      filter,
      { $addToSet: { clearedBy: userId }, $pull: { confirmedBy: userId } },
      { new: true }
    );
    if (hazard && isCleared(hazard)) {
      hazard.status = 'cleared';
      await hazard.save();
    }
  }
  if (!hazard) throw new AppError('This report is no longer active', 404);
  res.json({ success: true, cleared: hazard.status !== 'active', hazard: hazardService.toPublic(hazard, { userId }) });
});

// ── Admin ──

exports.listForAdmin = asyncHandler(async (req, res) => {
  const hazards = await Hazard.find(hazardService.activeFilter())
    .sort({ createdAt: -1 }).limit(300)
    .populate('reportedBy', 'name email isActive').lean();
  res.json({
    success: true,
    hazards: hazards.map((h) => ({
      ...hazardService.toPublic(h),
      expiresAt: h.expiresAt,
      goneVotes: h.clearedBy?.length || 0,
      reporter: h.reportedBy && {
        id: String(h.reportedBy._id),
        name: h.reportedBy.name,
        email: h.reportedBy.email,
        blocked: h.reportedBy.isActive === false,
      },
    })),
  });
});

exports.removeHazard = asyncHandler(async (req, res) => {
  const hazard = await Hazard.findOneAndUpdate(
    { _id: req.params.id, status: 'active' }, { status: 'removed' }, { new: true }
  );
  if (!hazard) throw new AppError('This report was not found or is already removed', 404);
  res.json({ success: true });
});
