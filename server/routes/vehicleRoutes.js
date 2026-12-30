const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController');
const { protect } = require('../middleware/auth');
const { positionLimit } = require('../middleware/positionLimit');
const { validate, schemas } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

router.use(protect);

router.param('id', (req, res, next, id) => (
  mongoose.isValidObjectId(id) ? next() : next(new AppError('Invalid id', 400))
));

router.post('/', validate(schemas.vehicleCreate), vehicleController.createVehicle);
router.get('/', vehicleController.getMyVehicles);
router.get('/catalog', validate(schemas.vehicleCatalogQuery, 'query'), vehicleController.getCatalog);
router.get('/nearby', vehicleController.getNearbyOnlineVehicles);
router.get('/map-all', vehicleController.getAllMapVehicles);
router.get('/:id', vehicleController.getVehicle);
router.patch('/:id', validate(schemas.vehicleUpdate), vehicleController.updateVehicle);
router.post('/:id/siren', positionLimit, validate(schemas.siren), vehicleController.siren);
router.delete('/:id', vehicleController.deleteVehicle);

module.exports = router;
