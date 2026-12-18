const mongoose = require('mongoose');

/** Someone walking or cycling right now. One latest position, erased when they stop. */
const roadUserSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  kind: { type: String, enum: ['walk', 'cycle'], required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  speed: { type: Number, default: 0 },
  heading: { type: Number, default: null },
  at: { type: Date, required: true },
});

roadUserSchema.index({ location: '2dsphere' });
// If the phone is lost or switched off, the position disappears by itself.
roadUserSchema.index({ at: 1 }, { expireAfterSeconds: 60 });

module.exports = mongoose.model('RoadUser', roadUserSchema);
