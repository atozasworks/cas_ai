import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit3, FiExternalLink, FiEye, FiRotateCcw, FiSave, FiTrash2, FiUploadCloud, FiX } from 'react-icons/fi';
import { adminAPI } from '../../services/adminApi';
import { formatDate } from '../../utils/helpers';
import { tr } from '../../i18n';
import LegalDocument from '../Legal/LegalDocument';
import { LEGAL_DEFAULTS, LEGAL_TYPES } from '../Legal/legalDefaults';
import './AdminLegal.css';

const MAX_CONTENT = 60000; // the same limit as on the server
const textOf = (source) => ({ title: source.title || '', intro: source.intro || '', content: source.content || '' });
const same = (a, b) => a.title === b.title && a.intro === b.intro && a.content === b.content;
/** Compared the way the server stores it: without spaces at the ends. */
const trimmed = (text) => ({ title: text.title.trim(), intro: text.intro.trim(), content: text.content.trim() });

/**
 * Legal & Policies: the Privacy Policy and the Terms & Conditions that users read.
 * A draft is seen only here. Publishing makes a new version, which users see at once; older
 * versions are kept and can be brought back.
 */
export default function AdminLegal() {
  const [type, setType] = useState(LEGAL_TYPES[0]);
  const [overview, setOverview] = useState({});
  const [page, setPage] = useState(null); // { live, draft, versions } of the chosen page
  const [form, setForm] = useState(textOf(LEGAL_DEFAULTS[LEGAL_TYPES[0]]));
  const [saved, setSaved] = useState(form); // what the form held when it was loaded or saved
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [note, setNote] = useState('');
  const [viewing, setViewing] = useState(null);

  const defaults = LEGAL_DEFAULTS[type];
  const dirty = !same(form, saved);
  const liveText = page?.live ? textOf(page.live) : null;
  const sameAsLive = !!liveText && same(trimmed(form), liveText);
  const nextVersion = (page?.live?.version || 0) + 1;

  /** Shows what the server holds: the draft if there is one, else the live text, else the built-in text. */
  const show = useCallback((data) => {
    const start = textOf(data.draft || data.live || LEGAL_DEFAULTS[data.type]);
    setPage(data);
    setForm(start);
    setSaved(start);
    setOverview((all) => ({ ...all, [data.type]: { live: data.live, draft: data.draft } }));
  }, []);

  useEffect(() => {
    adminAPI.getLegalOverview()
      .then((data) => setOverview(Object.fromEntries((data.pages || []).map((p) => [p.type, p]))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let current = true;
    setPage(null);
    setPreview(false);
    adminAPI.getLegal(type)
      .then((data) => { if (current) show(data); })
      .catch((err) => toast.error(err?.message || 'Failed to load the page'));
    return () => { current = false; };
  }, [type, show]);

  // Closing the tab with unsaved text asks first.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const choose = (next) => {
    if (next === type) return;
    if (dirty && !window.confirm(tr('You have changes that are not saved. Leave them?'))) return;
    setType(next);
  };

  const run = async (action, done) => {
    setBusy(true);
    try {
      show(await action());
      toast.success(done);
      return true;
    } catch (err) {
      toast.error(err?.message || 'Failed to save');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveDraft = () => run(() => adminAPI.saveLegalDraft(type, form), 'Draft saved');

  const discardDraft = () => {
    const question = page?.live
      ? 'Discard the draft and go back to the text that is live?'
      : 'Discard the draft and go back to the built-in text?';
    if (!window.confirm(tr(question))) return;
    run(() => adminAPI.discardLegalDraft(type), 'Draft discarded');
  };

  const publish = async (e) => {
    e.preventDefault();
    const ok = await run(() => adminAPI.publishLegal(type, { ...form, note }), 'Published. Users see it now.');
    if (ok) { setPublishing(false); setNote(''); setPreview(false); }
  };

  const view = (version) => adminAPI.getLegalVersion(type, version)
    .then((data) => setViewing(data.version))
    .catch((err) => toast.error(err?.message || 'Failed to load the version'));

  const restore = async (version) => {
    // The question is a fixed text so that it can be translated; the number is put in front of it.
    const question = dirty || page?.draft
      ? 'Make this version live again? Users will see it at once. Your draft is kept.'
      : 'Make this version live again? Users will see it at once.';
    if (!window.confirm(`${tr('Version')} ${version}. ${tr(question)}`)) return;
    const draft = dirty ? form : null;
    const ok = await run(() => adminAPI.restoreLegalVersion(type, version), 'Restored. Users see it now.');
    if (ok) setViewing(null);
    if (ok && draft) setForm(draft); // text that was typed but not saved stays in the editor
  };

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const canPublish = !busy && !!page && form.title.trim().length >= 3 && form.content.trim().length >= 50
    && form.content.length <= MAX_CONTENT && !sameAsLive;

  return (
    <div className="admin-page admin-legal">
      <p className="admin-muted">
        The Privacy Policy and the Terms &amp; Conditions that users read in the app. A draft is seen only here.
        When you publish, users see the new text at once and the date on the page changes by itself.
      </p>

      <div className="admin-legal__tabs" role="tablist" aria-label="Legal documents">
        {LEGAL_TYPES.map((key) => {
          const info = overview[key];
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={key === type}
              className={`admin-legal__tab${key === type ? ' is-active' : ''}`}
              onClick={() => choose(key)}
            >
              <span className="admin-legal__tab-name">{LEGAL_DEFAULTS[key].title}</span>
              <span className="admin-legal__tab-state">
                {info?.live
                  ? <span className="admin-badge is-active">Version {info.live.version} is live</span>
                  : <span className="admin-badge is-medium">Built-in text</span>}
                {info?.draft && <span className="admin-badge is-medium">Draft</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="admin-card">
        <div className="admin-card-head admin-legal__head">
          <div>
            <h2>{defaults.title}</h2>
            {!page && <p className="admin-muted">Loading…</p>}
            {page && (page.live
              ? <p className="admin-muted">Version {page.live.version} is live. Last updated {formatDate(page.live.publishedAt)} by {page.live.publishedBy}.</p>
              : <p className="admin-muted">Nothing is published yet. Users see the text that is built into the app. It is in the editor below: correct it and publish.</p>)}
            {page?.draft && <p className="admin-muted">A draft was saved on {formatDate(page.draft.savedAt)}. Users do not see it until you publish.</p>}
            {dirty && <p className="admin-legal__unsaved">You have changes that are not saved.</p>}
          </div>
          <a href={defaults.path} target="_blank" rel="noreferrer" className="admin-btn">
            <FiExternalLink aria-hidden="true" />
            <span>Open the user page</span>
          </a>
        </div>

        <div className="admin-card-body">
          <div className="admin-legal__modes" role="tablist" aria-label="Editor">
            <button type="button" role="tab" aria-selected={!preview} className={`admin-legal__mode${preview ? '' : ' is-active'}`} onClick={() => setPreview(false)}>
              <FiEdit3 aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button type="button" role="tab" aria-selected={preview} className={`admin-legal__mode${preview ? ' is-active' : ''}`} onClick={() => setPreview(true)}>
              <FiEye aria-hidden="true" />
              <span>Preview</span>
            </button>
          </div>

          {preview ? (
            // translate="no": the preview shows the text exactly as it was typed.
            <div className="admin-legal__preview" translate="no">
              <LegalDocument {...form} updatedAt={new Date()} />
            </div>
          ) : (
            <div className="admin-legal__form">
              <label className="admin-field-label">
                <span>Title</span>
                <input value={form.title} onChange={set('title')} maxLength={120} disabled={!page} />
              </label>
              <label className="admin-field-label">
                <span>Short description (shown under the title)</span>
                <input value={form.intro} onChange={set('intro')} maxLength={400} disabled={!page} />
              </label>
              <label className="admin-field-label">
                <span>Text</span>
                <textarea
                  className="admin-legal__text"
                  value={form.content}
                  onChange={set('content')}
                  rows={22}
                  spellCheck
                  disabled={!page}
                />
              </label>
              <p className={`admin-muted${form.content.length > MAX_CONTENT ? ' admin-legal__unsaved' : ''}`}>
                {form.content.length} of {MAX_CONTENT} characters
              </p>

              <details className="admin-legal__help">
                <summary>How to format the text</summary>
                <p className="admin-muted">Every line is one piece of the page. Start a line with these marks:</p>
                <ul>
                  <li><code translate="no">## </code><span>A section heading</span></li>
                  <li><code translate="no">### </code><span>A small heading inside a section</span></li>
                  <li><code translate="no">- </code><span>A point in a list</span></li>
                  <li><code translate="no">&gt; </code><span>A highlighted point, for the summary at the top</span></li>
                  <li><code translate="no">[Text](https://…)</code><span>A link, on a line of its own</span></li>
                </ul>
                <p className="admin-muted">A line without a mark is a paragraph. An email address or a web address on a line of its own becomes a link.</p>
                <p className="admin-muted">Lines that you leave as they are stay translated in other languages. A line that you change is shown as you wrote it, in every language.</p>
              </details>
            </div>
          )}

          <div className="admin-legal__actions">
            <button type="button" className="admin-btn" disabled={busy || !page || !dirty} onClick={saveDraft}>
              <FiSave aria-hidden="true" />
              <span>Save draft</span>
            </button>
            {page?.draft && (
              <button type="button" className="admin-btn admin-btn-danger" disabled={busy} onClick={discardDraft}>
                <FiTrash2 aria-hidden="true" />
                <span>Discard draft</span>
              </button>
            )}
            <button type="button" className="admin-btn admin-btn-primary admin-legal__publish" disabled={!canPublish} onClick={() => setPublishing(true)}>
              <FiUploadCloud aria-hidden="true" />
              <span>{page?.live ? 'Publish update' : 'Publish'}</span>
            </button>
          </div>
          {sameAsLive && <p className="admin-muted">This is the text that is live. Change something to publish a new version.</p>}
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Version history</h2>
        </div>
        <div className="admin-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Version</th>
                <th>Published</th>
                <th>By</th>
                <th>Note</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!page || page.versions.length === 0 ? (
                <tr><td colSpan={5} className="admin-empty">{page ? 'No version has been published yet' : 'Loading…'}</td></tr>
              ) : page.versions.map((v) => {
                const live = v.version === page.live.version;
                return (
                  <tr key={v.version}>
                    <td>
                      <div className="admin-name">Version {v.version}</div>
                      {live && <span className="admin-badge is-active">Live</span>}
                    </td>
                    <td>{formatDate(v.publishedAt)}</td>
                    <td>{v.publishedBy}</td>
                    <td className="admin-legal__note">{v.note || '—'}</td>
                    <td>
                      <div className="admin-actions">
                        <button type="button" className="admin-btn" disabled={busy} onClick={() => view(v.version)}>
                          <FiEye aria-hidden="true" />
                          <span>View</span>
                        </button>
                        {!live && (
                          <button type="button" className="admin-btn" disabled={busy} onClick={() => restore(v.version)}>
                            <FiRotateCcw aria-hidden="true" />
                            <span>Restore</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {publishing && (
        <div className="admin-modal-overlay" onClick={() => !busy && setPublishing(false)}>
          <form className="admin-modal" onSubmit={publish} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <h2>Publish version {nextVersion}</h2>
              <button type="button" className="admin-icon-btn" aria-label="Close" onClick={() => setPublishing(false)} disabled={busy}>
                <FiX size={18} />
              </button>
            </div>
            <p className="admin-muted">
              Users will see this text at once, and the date on the page becomes today. The version that is
              live now stays in the history and can be restored.
            </p>
            <label className="admin-field-label admin-legal__note-field">
              <span>What changed? (optional, only admins see it)</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Corrected the contact email" />
            </label>
            <div className="admin-modal-actions">
              <button type="button" className="admin-btn" onClick={() => setPublishing(false)} disabled={busy}>Cancel</button>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>{busy ? 'Publishing…' : 'Publish now'}</button>
            </div>
          </form>
        </div>
      )}

      {viewing && (
        <div className="admin-modal-overlay" onClick={() => setViewing(null)}>
          <div className="admin-modal admin-legal__viewer" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <h2>Version {viewing.version}</h2>
              <button type="button" className="admin-icon-btn" aria-label="Close" onClick={() => setViewing(null)}>
                <FiX size={18} />
              </button>
            </div>
            <div className="admin-legal__preview admin-legal__preview--modal" translate="no">
              <LegalDocument {...textOf(viewing)} updatedAt={viewing.publishedAt} />
            </div>
            <div className="admin-modal-actions">
              <button type="button" className="admin-btn" onClick={() => setViewing(null)}>Close</button>
              {page?.live && viewing.version !== page.live.version && (
                <button type="button" className="admin-btn admin-btn-primary" disabled={busy} onClick={() => restore(viewing.version)}>
                  Restore this version
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
