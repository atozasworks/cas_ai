const express = require('express');
const router = express.Router();
const legalController = require('../controllers/legalController');

// Open to everyone: the Privacy Policy and the Terms & Conditions are read before login.
// Editing and publishing are in adminRoutes, behind the admin login.
router.get('/:type', legalController.getPublished);

module.exports = router;
