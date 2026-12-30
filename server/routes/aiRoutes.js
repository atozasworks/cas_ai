const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

router.use(protect);

router.post('/chat', validate(schemas.aiChat), aiController.chatWithAssistant);

module.exports = router;
//zzzzzzzzzzz