const mongoose = require('mongoose');
const { BASE_TYPES } = require('../data/vehicleCatalog/types');

/** A vehicle type a user can choose: Car, SUV, Scooter, Tractor … */
const vehicleTypeSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 40 },
  label: { type: String, required: true, trim: true, maxlength: 50 },
  /** The broad class the app works with; it becomes Vehicle.type. */
  baseType: { type: String, enum: BASE_TYPES, required: true },
  /** The place in the list. */
  order: { type: Number },
  /** false hides the type from the list. */
  isActive: { type: Boolean, default: true },
  /** 'seed' entries follow data/vehicleCatalog; anything else was added here and is left alone. */
  source: { type: String, enum: ['seed', 'custom'], default: 'custom' },
}, {
  timestamps: true,
});

module.exports = mongoose.model('VehicleType', vehicleTypeSchema);
