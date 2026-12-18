const mongoose = require('mongoose');

const place = { latitude: { type: Number, required: true }, longitude: { type: Number, required: true } };

/** A trip shared with family through a secret link (Safe Reach). */
const tripSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  /** The secret part of the link. Whoever has it can follow the trip. */
  token: { type: String, required: true, unique: true },
  destination: {
    type: new mongoose.Schema({ name: { type: String, required: true, maxlength: 80 }, ...place }, { _id: false }),
    required: true,
  },
  status: { type: String, enum: ['active', 'arrived', 'stopped'], default: 'active' },
  /** Only the latest position is kept, and it is erased when the trip ends. */
  position: new mongoose.Schema({ ...place, accuracy: Number, at: { type: Date, required: true } }, { _id: false }),
  departed: { type: Boolean, default: false },
  emergency: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true },
  endedAt: Date,
}, { timestamps: true });

// The whole trip is deleted a day after it would have expired.
tripSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });

module.exports = mongoose.model('Trip', tripSchema);
