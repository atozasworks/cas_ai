const LegalVersion = require('../models/LegalVersion');
const LegalDraft = require('../models/LegalDraft');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const logger = require('../middleware/logger');
const {
  LEGAL_TYPES, LIMITS, cleanLine, readDocument, problemWith, sameText, isLegalType, readVersion,
} = require('../utils/legal');

const liveVersion = (type) => LegalVersion.findOne({ type }).sort({ version: -1 }).lean();

const toText = (v) => ({ title: v.title, intro: v.intro || '', content: v.content });
const toSummary = (v) => ({
  version: v.version,
  title: v.title,
  note: v.note || '',
  restoredFrom: v.restoredFrom || null,
  publishedBy: v.publishedBy,
  publishedAt: v.publishedAt,
});
const toDraft = (d) => d && ({ ...toText(d), savedBy: d.savedBy, savedAt: d.savedAt });

/** Everything the editor shows for one page: what is live, the draft, and the history. */
const editorState = async (type) => {
  const [versions, draft] = await Promise.all([
    LegalVersion.find({ type }).sort({ version: -1 }).select('-content -intro').limit(200).lean(),
    LegalDraft.findOne({ type }).lean(),
  ]);
  const live = versions.length ? await liveVersion(type) : null;
  return {
    type,
    live: live && { ...toSummary(live), ...toText(live) },
    draft: toDraft(draft),
    versions: versions.map(toSummary),
  };
};

/**
 * Saves the text as the next version. Two admins publishing at the same moment cannot get
 * the same number: the database refuses the second one, and it is tried again with the next.
 */
const saveNextVersion = async (type, text, extra) => {
  for (let attempt = 0; ; attempt += 1) {
    const last = await LegalVersion.findOne({ type }).sort({ version: -1 }).select('version').lean();
    try {
      return await LegalVersion.create({ type, version: (last?.version || 0) + 1, ...text, ...extra });
    } catch (err) {
      if (err?.code !== 11000 || attempt >= 2) throw err;
    }
  }
};

// ── For everyone ──

// GET /legal/:type — the text users read. `document: null` means nothing was published yet,
// and the app shows the text that is built into it.
exports.getPublished = asyncHandler(async (req, res, next) => {
  const { type } = req.params;
  if (!isLegalType(type)) return next(new AppError('Page not found', 404));
  const live = await liveVersion(type);
  // Never kept by a browser or a proxy: a newly published text must be seen at once.
  res.set('Cache-Control', 'no-store');
  res.json({
    success: true,
    document: live && { type, version: live.version, ...toText(live), publishedAt: live.publishedAt },
  });
});

// ── For admins (every route below is behind protectAdmin) ──

exports.checkType = (req, res, next, type) => (
  isLegalType(type) ? next() : next(new AppError('Unknown page', 404))
);

// GET /admin/legal — both pages at a glance
exports.overview = asyncHandler(async (req, res) => {
  const pages = await Promise.all(LEGAL_TYPES.map(async (type) => {
    const [live, draft] = await Promise.all([
      LegalVersion.findOne({ type }).sort({ version: -1 }).select('-content -intro').lean(),
      LegalDraft.findOne({ type }).select('savedAt savedBy').lean(),
    ]);
    return { type, live: live && toSummary(live), draft: draft && { savedAt: draft.savedAt, savedBy: draft.savedBy } };
  }));
  res.json({ success: true, pages });
});

// GET /admin/legal/:type
exports.getForAdmin = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await editorState(req.params.type)) });
});

// PUT /admin/legal/:type/draft  { title, intro, content }
exports.saveDraft = asyncHandler(async (req, res, next) => {
  const { type } = req.params;
  const text = readDocument(req.body);
  const problem = problemWith(text);
  if (problem) return next(new AppError(problem, 400));

  await LegalDraft.findOneAndUpdate(
    { type },
    { $set: { ...text, savedBy: req.admin.username, savedAt: new Date() } },
    { upsert: true, setDefaultsOnInsert: true, runValidators: true }
  );
  res.json({ success: true, ...(await editorState(type)) });
});

// DELETE /admin/legal/:type/draft
exports.discardDraft = asyncHandler(async (req, res) => {
  const { type } = req.params;
  await LegalDraft.deleteOne({ type });
  res.json({ success: true, ...(await editorState(type)) });
});

// POST /admin/legal/:type/publish  { title, intro, content, note }
exports.publish = asyncHandler(async (req, res, next) => {
  const { type } = req.params;
  const text = readDocument(req.body);
  const problem = problemWith(text, { forPublish: true });
  if (problem) return next(new AppError(problem, 400));

  const live = await liveVersion(type);
  if (live && sameText(toText(live), text)) {
    return next(new AppError(`Nothing has changed since version ${live.version}`, 409));
  }

  const saved = await saveNextVersion(type, text, {
    note: cleanLine(req.body.note).slice(0, LIMITS.note),
    publishedBy: req.admin.username,
  });
  // The draft became the live text: nothing is left to work on.
  await LegalDraft.deleteOne({ type });
  logger.info('Legal page published', { type, version: saved.version, by: req.admin.username });

  res.status(201).json({ success: true, ...(await editorState(type)) });
});

// GET /admin/legal/:type/versions/:version — the full text of one version
exports.getVersion = asyncHandler(async (req, res, next) => {
  const version = readVersion(req.params.version);
  const found = version && await LegalVersion.findOne({ type: req.params.type, version }).lean();
  if (!found) return next(new AppError('Version not found', 404));
  res.json({ success: true, version: { ...toSummary(found), ...toText(found) } });
});

// POST /admin/legal/:type/versions/:version/restore — the old text goes live as a new version
exports.restore = asyncHandler(async (req, res, next) => {
  const { type } = req.params;
  const version = readVersion(req.params.version);
  const old = version && await LegalVersion.findOne({ type, version }).lean();
  if (!old) return next(new AppError('Version not found', 404));

  const live = await liveVersion(type);
  if (live.version === old.version || sameText(toText(live), toText(old))) {
    return next(new AppError(`Version ${old.version} has the same text as the one that is live`, 409));
  }

  const saved = await saveNextVersion(type, toText(old), {
    note: `Restored version ${old.version}`,
    restoredFrom: old.version,
    publishedBy: req.admin.username,
  });
  logger.info('Legal page restored', { type, from: old.version, version: saved.version, by: req.admin.username });

  res.status(201).json({ success: true, ...(await editorState(type)) });
});
