const behaviorService = require('../services/behaviorAnalyticsService');
const RiskEvent = require('../models/RiskEvent');
const TripHistory = require('../models/TripHistory');
const Incident = require('../models/Incident');
const { asyncHandler } = require('../middleware/errorHandler');

// ATOZAS plans (req.planLocks is set in routes/analyticsRoutes.js): without "full_history" a person
// sees the last 7 days; without "detailed_analytics" the score breakdown and daily trends are left out.
const FREE_HISTORY_MS = 7 * 24 * 60 * 60 * 1000;
const historyStart = () => new Date(Date.now() - FREE_HISTORY_MS);

exports.getDriverScore = asyncHandler(async (req, res) => {
  const analytics = await behaviorService.getDriverAnalytics(req.user._id);
  if (req.planLocks?.detailed_analytics) {
    analytics.components = null;
    analytics.recentDays = [];
  }
  res.json({ success: true, analytics });
});

exports.getRiskEvents = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, riskLevel, vehicleId } = req.query;
  const filter = { userId: req.user._id };
  if (riskLevel) filter.riskLevel = riskLevel;
  if (vehicleId) filter.vehicleId = vehicleId;
  if (req.planLocks?.full_history) filter.timestamp = { $gte: historyStart() };

  const events = await RiskEvent.find(filter)
    .sort({ timestamp: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit, 10))
    .lean();

  const total = await RiskEvent.countDocuments(filter);

  res.json({
    success: true,
    count: events.length,
    total,
    page: parseInt(page, 10),
    pages: Math.ceil(total / limit),
    events,
  });
});

exports.getTripHistory = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, vehicleId, status } = req.query;
  const filter = { userId: req.user._id };
  if (vehicleId) filter.vehicleId = vehicleId;
  if (status) filter.status = status;
  if (req.planLocks?.full_history) filter.startTime = { $gte: historyStart() };

  const trips = await TripHistory.find(filter)
    .sort({ startTime: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit, 10))
    .populate('vehicleId', 'plateNumber type make model')
    .lean();

  const total = await TripHistory.countDocuments(filter);

  res.json({
    success: true,
    count: trips.length,
    total,
    page: parseInt(page, 10),
    pages: Math.ceil(total / limit),
    trips,
  });
});

exports.getIncidents = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status, severity } = req.query;
  const filter = { userId: req.user._id };
  if (status) filter.status = status;
  if (severity) filter.severity = severity;

  const incidents = await Incident.find(filter)
    .sort({ timestamp: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit, 10))
    .populate('vehicleId', 'plateNumber type')
    .lean();

  const total = await Incident.countDocuments(filter);

  res.json({
    success: true,
    count: incidents.length,
    total,
    page: parseInt(page, 10),
    pages: Math.ceil(total / limit),
    incidents,
  });
});

exports.getDashboardSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [analytics, recentRisks, activeTrip, incidentCount] = await Promise.all([
    behaviorService.getDriverAnalytics(userId),
    RiskEvent.find({ userId }).sort({ timestamp: -1 }).limit(5).lean(),
    TripHistory.findOne({ userId, status: 'active' }).lean(),
    Incident.countDocuments({ userId, status: { $in: ['detected', 'confirmed', 'responding'] } }),
  ]);

  res.json({
    success: true,
    dashboard: {
      driverScore: analytics.overallScore,
      rank: analytics.rank,
      trend: analytics.trend,
      scoreComponents: req.planLocks?.detailed_analytics ? null : analytics.components,
      recentRiskEvents: recentRisks,
      activeTrip: activeTrip || null,
      openIncidents: incidentCount,
      lifetimeStats: analytics.lifetime,
    },
  });
});
