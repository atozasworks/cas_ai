const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const tripController = require('../controllers/tripController');
const { protect } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

// Public: the secret token in the link is the permission.
router.get('/shared/:token', tripController.getSharedTrip);

router.use(protect);

router.param('id', (req, res, next, id) => (
  mongoose.isValidObjectId(id) ? next() : next(new AppError('Invalid id', 400))
));

router.post('/', validate(schemas.tripStart), tripController.startTrip);
router.get('/active', tripController.getActiveTrip);
router.post('/:id/update', validate(schemas.tripUpdate), tripController.updateTrip);
router.post('/:id/end', validate(schemas.tripEnd), tripController.endTrip);

module.exports = router;
