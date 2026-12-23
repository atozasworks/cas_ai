const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController');
const { protect } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');
const atozasPlans = require('../atozas/plans');

router.use(protect);

// ATOZAS plans: the plan says how many vehicles a person can register.
router.post('/', validate(schemas.vehicleCreate), atozasPlans.vehicleLimit, vehicleController.createVehicle);
router.get('/', vehicleController.getMyVehicles);
router.get('/nearby', vehicleController.getNearbyOnlineVehicles);
router.get('/map-all', vehicleController.getAllMapVehicles);
router.get('/:id', vehicleController.getVehicle);
router.patch('/:id', vehicleController.updateVehicle);
router.delete('/:id', vehicleController.deleteVehicle);

module.exports = router;
