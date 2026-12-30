const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  plateNumber: {
    type: String,
    required: [true, 'Plate number is required'],
    unique: true,
    uppercase: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['car', 'truck', 'motorcycle', 'bus', 'emergency', 'bicycle'],
    required: true,
  },
  /**
   * The vehicle type the user chose, a key of the vehicle catalogue ('suv', 'scooter', 'tractor' …).
   * `type` above is its broad class. Vehicles saved before the catalogue have no category.
   */
  category: { type: String, trim: true, lowercase: true, maxlength: 40 },
  /** Only for type 'emergency': the admin must approve it before its siren warns drivers. */
  ambulanceApproval: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  make: { type: String, trim: true },
  model: { type: String, trim: true },
  phone: { type: String, trim: true, required: [true, 'Phone number is required'] },
  year: { type: Number },
  color: { type: String, trim: true },
  dimensions: {
    length: { type: Number, default: 4.5 },
    width: { type: Number, default: 1.8 },
    height: { type: Number, default: 1.5 },
  },
  isActive: { type: Boolean, default: true },
  isOnline: { type: Boolean, default: false },
  lastKnownLocation: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] },
  },
  lastSpeed: { type: Number, default: 0 },
  lastHeading: { type: Number, default: 0 },
  totalDistance: { type: Number, default: 0 },
  totalTrips: { type: Number, default: 0 },
}, {
  timestamps: true,
});

vehicleSchema.index({ lastKnownLocation: '2dsphere' });
vehicleSchema.index({ owner: 1, isActive: 1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);
