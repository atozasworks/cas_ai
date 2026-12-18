const express = require('express');
const router = express.Router();
const roadUserService = require('../services/roadUserService');
const { protect } = require('../middleware/auth');
const { positionLimit } = require('../middleware/positionLimit');
const { validate, schemas } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(protect);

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
