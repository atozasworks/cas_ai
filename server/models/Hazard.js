const mongoose = require('mongoose');
const { HAZARD_TYPES } = require('../utils/hazard');

const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

/** A temporary danger on the road reported by a driver. Shown at once, without approval. */
const hazardSchema = new mongoose.Schema({
  type: { type: String, enum: HAZARD_TYPES, required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [longitude, latitude]
  },
  /** cleared = users said it is gone, removed = taken down by an admin. */
  status: { type: String, enum: ['active', 'cleared', 'removed'], default: 'active' },
  expiresAt: { type: Date, required: true },
  reportedBy: { ...userRef, required: true },
  /** Other users who saw it too. */
  confirmedBy: [userRef],
  clearedBy: [userRef],
}, { timestamps: true });

hazardSchema.index({ location: '2dsphere' });
hazardSchema.index({ reportedBy: 1, createdAt: -1 });
// Old reports are deleted for good 90 days after they expire.
hazardSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

module.exports = mongoose.model('Hazard', hazardSchema);
