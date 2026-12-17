const express = require('express');
const router = express.Router();
const blackSpotController = require('../controllers/blackSpotController');
const { protect } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

router.use(protect);

router.get('/', blackSpotController.listBlackSpots);

// Suggest a place and follow its status.
router.post('/suggest', validate(schemas.blackSpotSuggest), blackSpotController.suggestBlackSpot);
router.get('/mine', blackSpotController.listMySuggestions);

// Review, create, import and delete are in adminRoutes (/admin/blackspots).

module.exports = router;
