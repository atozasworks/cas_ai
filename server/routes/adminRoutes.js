const express = require('express');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const adminController = require('../controllers/adminController');
const blackSpotController = require('../controllers/blackSpotController');
const hazardController = require('../controllers/hazardController');
const ambulanceController = require('../controllers/ambulanceController');
const legalController = require('../controllers/legalController');
const { login, protectAdmin } = require('../middleware/adminAuth');
const { validate, schemas } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

// The panel has its own username and password, separate from app accounts.
router.post('/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many wrong attempts. Try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
}), login);

router.use(protectAdmin);

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return next(new AppError('Invalid id', 400));
  return next();
});

router.get('/dashboard', adminController.getDashboard);

router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUserById);
router.patch('/users/:id/block', adminController.setUserBlocked);

router.get('/alerts', adminController.getAlerts);
router.get('/alerts/:id', adminController.getAlertById);

router.get('/blackspots', blackSpotController.listBlackSpots);
router.get('/blackspots/pending', blackSpotController.listPending);
router.post('/blackspots', validate(schemas.blackSpotCreate), blackSpotController.createBlackSpot);
router.post('/blackspots/import', validate(schemas.blackSpotImport), blackSpotController.importBlackSpots);
router.post('/blackspots/:id/approve', blackSpotController.approveSuggestion);
router.post('/blackspots/:id/reject', blackSpotController.rejectSuggestion);
router.delete('/blackspots/:id', blackSpotController.deleteBlackSpot);

router.get('/hazards', hazardController.listForAdmin);
router.delete('/hazards/:id', hazardController.removeHazard);

router.get('/ambulances', ambulanceController.listForAdmin);
router.patch('/ambulances/:id', validate(schemas.ambulanceApproval), ambulanceController.setApproval);

router.get('/emergency-contacts', adminController.getEmergencyContacts);
router.post('/emergency-contacts', adminController.createEmergencyContact);
router.patch('/emergency-contacts/:id', adminController.updateEmergencyContact);
router.delete('/emergency-contacts/:id', adminController.deleteEmergencyContact);

router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

// Legal & Policies: the Privacy Policy and the Terms & Conditions that users read.
router.param('type', legalController.checkType);
router.get('/legal', legalController.overview);
router.get('/legal/:type', legalController.getForAdmin);
router.put('/legal/:type/draft', legalController.saveDraft);
router.delete('/legal/:type/draft', legalController.discardDraft);
router.post('/legal/:type/publish', legalController.publish);
router.get('/legal/:type/versions/:version', legalController.getVersion);
router.post('/legal/:type/versions/:version/restore', legalController.restore);

module.exports = router;
