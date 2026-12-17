const express = require('express');
const router = express.Router();
const blackSpotController = require('../controllers/blackSpotController');
const { protect, authorize } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

router.use(protect);

router.get('/', blackSpotController.listBlackSpots);

// Any signed-in user: suggest a place and follow its status.
router.post('/suggest', validate(schemas.blackSpotSuggest), blackSpotController.suggestBlackSpot);
router.get('/mine', blackSpotController.listMySuggestions);

// Admins only.
router.get('/pending', authorize('admin'), blackSpotController.listPending);
router.post('/:id/approve', authorize('admin'), blackSpotController.approveSuggestion);
router.post('/:id/reject', authorize('admin'), blackSpotController.rejectSuggestion);
router.post('/', authorize('admin'), validate(schemas.blackSpotCreate), blackSpotController.createBlackSpot);
router.post('/import', authorize('admin'), validate(schemas.blackSpotImport), blackSpotController.importBlackSpots);
router.delete('/:id', authorize('admin'), blackSpotController.deleteBlackSpot);

module.exports = router;
