/**
 * ATOZAS plans for UcasaApp: which plan a person has and which features it unlocks.
 * The kit (atozasPlans.cjs) and the feature list (atozas-features.json) sit next to this file.
 * Money is taken only on atozasindia.in; this server only asks what a person may use.
 *
 * SAFETY: nothing in this file is used by the socket layer (sockets/index.js). Live collision
 * warnings, zone alerts, behaviour alerts and crash detection never wait for a plan check and
 * are never locked. Only the things around them are: number of vehicles, AI assistant questions,
 * history length and detailed analytics.
 *
 * Nothing is refused while ATOZAS_CLIENT_ID / ATOZAS_CLIENT_SECRET are missing, while
 * atozasindia.in cannot be reached, or with ATOZAS_BILLING_ENFORCE=off.
 */
const express = require('express');
const jwt = require('jsonwebtoken');
const config = require('../config');
const logger = require('../middleware/logger');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');

const APP_ID = 'ucasaapp';

// The app keeps no ATOZAS id: the email (verified by OTP, Google or ATOZAS login) says who it is.
const getUser = (req) => (req.user ? { email: req.user.email, id: String(req.user._id) } : null);

let plans = null;
try {
  const { createAtozasPlans } = require('./atozasPlans.cjs');
  plans = createAtozasPlans({
    appId: APP_ID,
    // ATOZAS_ISSUER of this app is the SSO address and can carry a path, so billing has its own.
    issuer: process.env.ATOZAS_BILLING_ISSUER || 'https://atozasindia.in',
    clientId: config.atozas.clientId,
    clientSecret: config.atozas.clientSecret,
    getUser,
  });
} catch (err) {
  logger.warn(`ATOZAS plans are off: ${err.message}`);
}

const pass = (req, res, next) => next();

/** Counts or checks a feature; answers 402 { code: 'ATOZAS_PLAN' } when the plan does not allow it. */
const requireFeature = (key, opts) => (plans ? plans.requireFeature(key, opts) : pass);

/** Like middleware/auth.protect, but a visitor (no token, bad token) goes on without req.user. */
const softAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    if (!req.user && header.startsWith('Bearer')) {
      const decoded = jwt.verify(header.split(' ')[1], config.jwt.secret);
      const user = await User.findById(decoded.id).select('email');
      if (user) req.user = user;
    }
  } catch (_) {
    // Signed out: /billing/me answers with the Free plan.
  }
  next();
};

/** GET /me: the plan and the feature limits of the signed-in person (or Free for a visitor). */
const billingRouter = () => {
  const router = express.Router();
  router.get('/me', softAuth, plans ? plans.meHandler : (req, res) => res.json({
    ok: true, app_id: APP_ID, signed_in: false, configured: false,
    tier: 'free', tier_label: 'Free', tier_rank: 0, enforce: false, features: {},
  }));
  return router;
};

/**
 * For pages that show less instead of failing: sets req.planLocks = { key: true } for each listed
 * feature this person's plan does not have. Never refuses and never throws.
 */
const attachLocks = (...keys) => async (req, res, next) => {
  req.planLocks = {};
  try {
    const e = plans ? await plans.entitlement(getUser(req)) : null;
    if (e && e.enforce && e.features) {
      keys.forEach((key) => {
        if (e.features[key] && e.features[key].enabled === false) req.planLocks[key] = true;
      });
    }
  } catch (err) {
    logger.warn(`ATOZAS plan lookup failed: ${err.message}`);
  }
  next();
};

// Same plate clean-up and match as vehicleController.createVehicle.
const ownsPlate = (req) => {
  const plate = String(req.body.plateNumber || '').trim().toUpperCase().replace(/\s+/g, '');
  const plateRegex = new RegExp(`^${plate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  return Vehicle.exists({ owner: req.user._id, plateNumber: plateRegex });
};

/**
 * POST /vehicles: may this person register one more vehicle? Saving a plate they already have
 * is not one more. Vehicles they already have keep working (and can be tracked) on every plan.
 */
const vehicleLimit = requireFeature('vehicles', {
  when: async (req) => !(await ownsPlate(req)),
  total: (req) => Vehicle.countDocuments({ owner: req.user._id, isActive: true }),
});

module.exports = { APP_ID, requireFeature, softAuth, billingRouter, attachLocks, vehicleLimit };
