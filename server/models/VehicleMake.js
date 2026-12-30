const mongoose = require('mongoose');

const modelSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  /** Only for a fuel variant of another model: electric, cng, lpg, hybrid, diesel or petrol. */
  fuel: { type: String, trim: true },
  /** No longer sold, but still on the road. */
  discontinued: { type: Boolean },
  /** Set on models that come from data/vehicleCatalog. A model added here has no mark and is kept. */
  seed: { type: Boolean },
}, { _id: false });

/**
 * A manufacturer and its models for one vehicle type: type → make → models.
 * The same manufacturer has one document per vehicle type it builds.
 */
const vehicleMakeSchema = new mongoose.Schema({
  /** VehicleType.key */
  vehicleType: { type: String, required: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true, maxlength: 50 },
  models: { type: [modelSchema], default: [] },
  /** The place in the list of its vehicle type. */
  order: { type: Number },
  /** false hides the make from the list. */
  isActive: { type: Boolean, default: true },
  /** 'seed' entries follow data/vehicleCatalog; anything else was added here and is left alone. */
  source: { type: String, enum: ['seed', 'custom'], default: 'custom' },
  /** What the seed entry looked like when it was last copied here. */
  seedHash: { type: String },
}, {
  timestamps: true,
});

vehicleMakeSchema.index({ vehicleType: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('VehicleMake', vehicleMakeSchema);
