const { HAZARD_TYPES } = require('../utils/hazard');
const Joi = require('joi');
const { AppError } = require('./errorHandler');

const validate = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const messages = error.details.map((d) => d.message).join('; ');
    return next(new AppError(`Validation error: ${messages}`, 400));
  }

  req[source] = value;
  next();
};

const schemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(128).optional(),
    phone: Joi.string().pattern(/^\+?[\d\s-]{7,15}$/).required(),
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    otp: Joi.string().pattern(/^\d{4}$/).required(),
  }),

  requestOtp: Joi.object({
    email: Joi.string().email().required(),
    purpose: Joi.string().valid('login', 'signup').default('login'),
  }),

  registerOtp: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^\+?[\d\s-]{7,15}$/).required(),
    otp: Joi.string().pattern(/^\d{4}$/).required(),
  }),

  verifySignupOtp: Joi.object({
    email: Joi.string().email().required(),
    otp: Joi.string().pattern(/^\d{4}$/).required(),
  }),

  googleAuth: Joi.object({
    credential: Joi.string().required(),
  }),

  profileUpdate: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
  }),

  updateProfile: Joi.object({
    name: Joi.string().min(2).max(100).required(),
  }),

  // `category` is the vehicle type the user chose (a key of the vehicle catalogue). Older
  // versions of the app send only `type`, its broad class, so either one is enough.
  vehicleCreate: Joi.object({
    plateNumber: Joi.string().min(2).max(20).required(),
    type: Joi.string().valid('car', 'truck', 'motorcycle', 'bus', 'emergency', 'bicycle').optional(),
    category: Joi.string().trim().lowercase().pattern(/^[a-z0-9_]{2,40}$/).optional(),
    make: Joi.string().trim().max(50).optional(),
    model: Joi.string().trim().max(50).optional(),
    phone: Joi.string().pattern(/^\+?[\d\s-]{7,15}$/).required(),
    year: Joi.number().integer().min(1900).max(2030).optional(),
    color: Joi.string().max(30).optional(),
  }).or('type', 'category'),

  vehicleUpdate: Joi.object({
    category: Joi.string().trim().lowercase().pattern(/^[a-z0-9_]{2,40}$/).optional(),
    make: Joi.string().trim().max(50).allow('').optional(),
    model: Joi.string().trim().max(50).allow('').optional(),
    phone: Joi.string().pattern(/^\+?[\d\s-]{7,15}$/).optional(),
    year: Joi.number().integer().min(1900).max(2030).optional(),
    color: Joi.string().max(30).allow('').optional(),
    dimensions: Joi.object({
      length: Joi.number().positive().max(40),
      width: Joi.number().positive().max(10),
      height: Joi.number().positive().max(10),
    }).optional(),
  }),

  vehicleCatalogQuery: Joi.object({
    type: Joi.string().trim().lowercase().max(40).optional(),
    make: Joi.string().trim().max(50).optional(),
  }),

  locationUpdate: Joi.object({
    vehicleId: Joi.string().hex().length(24).required(),
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    speed: Joi.number().min(0).max(500).required(),
    heading: Joi.number().min(0).max(360).required(),
    acceleration: Joi.number().min(-30).max(30).default(0),
    altitude: Joi.number().optional(),
    accuracy: Joi.number().min(0).optional(),
    timestamp: Joi.date().iso().optional(),
  }),

  blackSpotCreate: Joi.object({
    name: Joi.string().min(2).max(120).required(),
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    reason: Joi.string().max(200).allow('').optional(),
    severity: Joi.string().valid('medium', 'high').optional(),
  }),

  blackSpotSuggest: Joi.object({
    name: Joi.string().trim().min(2).max(120).required(),
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    reason: Joi.string().trim().max(200).allow('').optional(),
  }),

  hazardReport: Joi.object({
    type: Joi.string().valid(...HAZARD_TYPES).required(),
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
  }),

  hazardVote: Joi.object({
    present: Joi.boolean().required(),
  }),

  tripStart: Joi.object({
    destination: Joi.object({
      name: Joi.string().trim().min(1).max(80).required(),
      latitude: Joi.number().min(-90).max(90).required(),
      longitude: Joi.number().min(-180).max(180).required(),
    }).required(),
  }),

  // The position is missing when GPS fails; an emergency must still get through.
  tripUpdate: Joi.object({
    latitude: Joi.number().min(-90).max(90),
    longitude: Joi.number().min(-180).max(180),
    accuracy: Joi.number().min(0).default(0),
    speed: Joi.number().min(0).default(0),
    emergency: Joi.boolean().default(false),
  }).and('latitude', 'longitude'),

  tripEnd: Joi.object({
    arrived: Joi.boolean().required(),
  }),

  roadUserPosition: Joi.object({
    kind: Joi.string().valid('walk', 'cycle').required(),
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    accuracy: Joi.number().min(0).required(),
    speed: Joi.number().min(0).default(0),
    heading: Joi.number().min(0).max(360).allow(null).default(null),
  }),

  siren: Joi.object({
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    speed: Joi.number().min(0).max(500).required(),
    heading: Joi.number().min(0).max(360).required(),
  }),

  ambulanceApproval: Joi.object({
    approval: Joi.string().valid('approved', 'rejected').required(),
  }),

  blackSpotImport: Joi.object({
    csv: Joi.string().min(3).max(500000).required(),
    source: Joi.string().max(120).optional(),
  }),

  emergencyContact: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    phone: Joi.string().pattern(/^\+?[\d\s-]{7,15}$/).required(),
    relationship: Joi.string().max(50).optional(),
  }),

  /** A question for the AI assistant. The limits keep what goes to the AI service small. */
  aiChat: Joi.object({
    message: Joi.string().trim().min(1).max(1000).required(),
    drivingContext: Joi.object({
      speed: Joi.number().allow(null),
      riskLevel: Joi.string().max(20).allow(null, ''),
      nearbyCount: Joi.number().allow(null),
      roadType: Joi.string().max(40).allow(null, ''),
    }).allow(null).default(null),
    history: Joi.array().max(12).items(Joi.object({
      role: Joi.string().valid('user', 'assistant').required(),
      text: Joi.string().min(1).max(4000).required(),
    })).default([]),
  }),
};

module.exports = { validate, schemas };
