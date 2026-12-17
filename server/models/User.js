const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const emergencyContactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  relationship: { type: String, default: 'other' },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: 2,
    maxlength: 100,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false,
  },
  phone: {
    type: String,
    trim: true,
  },
  loginOtpHash: {
    type: String,
    select: false,
  },
  loginOtpExpiresAt: {
    type: Date,
    select: false,
  },
  role: {
    type: String,
    enum: ['driver', 'fleet_manager', 'admin'],
    default: 'driver',
  },
  emergencyContacts: [emergencyContactSchema],
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
  preferences: {
    alertSound: { type: Boolean, default: true },
    voiceAlerts: { type: Boolean, default: true },
    darkMode: { type: Boolean, default: false },
    alertSensitivity: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    /** Language for spoken alerts: 'en' English, 'kn' Kannada. */
    voiceLanguage: { type: String, enum: ['en', 'kn'], default: 'en' },
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.loginOtpHash;
  delete obj.loginOtpExpiresAt;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
