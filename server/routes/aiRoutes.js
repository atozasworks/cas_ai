const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const atozasPlans = require('../atozas/plans');

router.use(protect);

// ATOZAS plans: one question of the day's allowance per chat message.
router.post('/chat', atozasPlans.requireFeature('ai_assistant'), aiController.chatWithAssistant);

module.exports = router;
//zzzzzzzzzzz