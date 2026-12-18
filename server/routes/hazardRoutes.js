const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const hazardController = require('../controllers/hazardController');
const { protect } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

router.use(protect);

router.param('id', (req, res, next, id) => (
  mongoose.isValidObjectId(id) ? next() : next(new AppError('Invalid id', 400))
));

router.get('/', hazardController.listHazards);
router.post('/', validate(schemas.hazardReport), hazardController.reportHazard);
router.post('/:id/vote', validate(schemas.hazardVote), hazardController.voteHazard);

// The admin list and removal are in adminRoutes (/admin/hazards).

module.exports = router;
