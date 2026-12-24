const mongoose = require('mongoose');
const { LEGAL_TYPES, LIMITS } = require('../utils/legal');

/**
 * One published version of the Privacy Policy or of the Terms & Conditions.
 * Users see the version with the highest number. A version is never changed or deleted:
 * a correction, and a restore of an older text, are saved as a new version. That keeps a
 * full record of what users were shown, and when.
 */
const legalVersionSchema = new mongoose.Schema({
  type: { type: String, enum: LEGAL_TYPES, required: true, immutable: true },
  version: { type: Number, min: 1, required: true, immutable: true },
  title: { type: String, required: true, trim: true, maxlength: LIMITS.title, immutable: true },
  intro: { type: String, default: '', maxlength: LIMITS.intro, immutable: true },
  content: { type: String, required: true, maxlength: LIMITS.content, immutable: true },
  note: { type: String, default: '', maxlength: LIMITS.note, immutable: true },
  // Set when this version brought back the text of an older one.
  restoredFrom: { type: Number, default: null, immutable: true },
  publishedBy: { type: String, required: true, immutable: true },
  publishedAt: { type: Date, default: Date.now, immutable: true },
}, { versionKey: false });

legalVersionSchema.index({ type: 1, version: -1 }, { unique: true });

module.exports = mongoose.model('LegalVersion', legalVersionSchema);
