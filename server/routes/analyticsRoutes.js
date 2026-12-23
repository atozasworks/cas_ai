const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');
const atozasPlans = require('../atozas/plans');

router.use(protect);
// ATOZAS plans: marks what the person's plan does not include (req.planLocks). Never refuses.
router.use(atozasPlans.attachLocks('full_history', 'detailed_analytics'));

router.get('/dashboard', analyticsController.getDashboardSummary);
router.get('/driver-score', analyticsController.getDriverScore);
router.get('/risk-events', analyticsController.getRiskEvents);
router.get('/trips', analyticsController.getTripHistory);
router.get('/incidents', analyticsController.getIncidents);

module.exports = router;
