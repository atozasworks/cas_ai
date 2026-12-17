const mongoose = require('mongoose');

/**
 * An accident-prone stretch of road ("black spot"). Drivers are warned
 * by voice and on screen as they approach one.
 */
const blackSpotSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  /** Why the place is dangerous, e.g. "Blind curve", "Unsignalled junction". */
  reason: { type: String, trim: true, maxlength: 200, default: '' },
  severity: { type: String, enum: ['medium', 'high'], default: 'high' },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [longitude, latitude]
  },
  /** Where the list entry came from, e.g. "manual", "csv", "state police list". */
  source: { type: String, trim: true, maxlength: 120, default: 'manual' },
  /** Drivers are only warned about active spots. Pending and rejected suggestions are inactive. */
  isActive: { type: Boolean, default: true },
  /** Suggestions from users start as "pending" until an admin decides. */
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

blackSpotSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('BlackSpot', blackSpotSchema);
