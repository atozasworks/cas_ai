const mongoose = require('mongoose');

/** What happened on one day. The score itself is calculated from this when it is read. */
const dailyMetricSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  distanceKm: { type: Number, default: 0 },
  hardBrakeCount: { type: Number, default: 0 },
  sharpTurnCount: { type: Number, default: 0 },
  overspeedCount: { type: Number, default: 0 },
  nearMissCount: { type: Number, default: 0 },
  riskEventsCount: { type: Number, default: 0 },
}, { _id: false });

const driverScoreSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },
  lifetime: {
    totalTrips: { type: Number, default: 0 },
    totalDistanceKm: { type: Number, default: 0 },
    totalDurationMinutes: { type: Number, default: 0 },
    totalHardBrakes: { type: Number, default: 0 },
    totalSharpTurns: { type: Number, default: 0 },
    totalOverspeeds: { type: Number, default: 0 },
    totalNearMisses: { type: Number, default: 0 },
    totalRiskEvents: { type: Number, default: 0 },
    totalIncidents: { type: Number, default: 0 },
  },
  dailyMetrics: [dailyMetricSchema],
  /** Earned once, kept for good. */
  badges: [String],
}, {
  timestamps: true,
});

module.exports = mongoose.model('DriverScore', driverScoreSchema);
