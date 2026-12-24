const mongoose = require('mongoose');
const { LEGAL_TYPES, LIMITS } = require('../utils/legal');

/** The text an admin is working on. Only the admin panel sees it; users see LegalVersion. */
const legalDraftSchema = new mongoose.Schema({
  type: { type: String, enum: LEGAL_TYPES, required: true, unique: true },
  title: { type: String, default: '', maxlength: LIMITS.title },
  intro: { type: String, default: '', maxlength: LIMITS.intro },
  content: { type: String, default: '', maxlength: LIMITS.content },
  savedBy: { type: String, default: '' },
  savedAt: { type: Date, default: Date.now },
}, { versionKey: false });

module.exports = mongoose.model('LegalDraft', legalDraftSchema);
