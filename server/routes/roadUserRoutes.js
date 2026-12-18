const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const roadUserService = require('../services/roadUserService');
const { protect } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(protect);

// Counted per person instead of per address: many phones share one mobile network address.
const positionLimit = rateLimit({
  windowMs: 60000,
  max: 40,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /road-users/position  { kind, latitude, longitude, accuracy, speed, heading }
router.post('/position', positionLimit, validate(schemas.roadUserPosition), asyncHandler(async (req, res) => {
  res.json({ success: true, ...await roadUserService.updatePosition(req.user._id, req.body) });
}));

// POST /road-users/stop — erases the position at once.
router.post('/stop', asyncHandler(async (req, res) => {
  await roadUserService.stop(req.user._id);
  res.json({ success: true });
}));

module.exports = router;
