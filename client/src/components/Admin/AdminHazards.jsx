import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/adminApi';
import { HAZARDS } from '../../utils/hazards';
import { formatDate } from '../../utils/helpers';
import { tr } from '../../i18n';

/** Hazards reported by drivers. They are live at once, so here false ones are taken down. */
export default function AdminHazards() {
  const [hazards, setHazards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => adminAPI.getHazards()
    .then((data) => setHazards(data.hazards || []))
    .catch((err) => toast.error(err?.message || 'Failed to load hazards'))
    .finally(() => setLoading(false)), []);

  useEffect(() => { load(); }, [load]);

  const run = async (question, action, done) => {
    if (!window.confirm(tr(question))) return;
    setBusy(true);
    try {
      await action();
      toast.success(done);
    } catch (err) {
      toast.error(err?.message || 'Failed to save');
    } finally {
      setBusy(false);
      load();
    }
  };

  const remove = (h) => run(
    `Remove this report (${HAZARDS[h.type]?.en || h.type})? Drivers will no longer be warned.`,
    () => adminAPI.removeHazard(h.id), 'Report removed'
  );
  const block = ({ id, name }) => run(
    `Block ${name}? They will not be able to use the app. Their reports stay until you remove them.`,
    () => adminAPI.setUserBlocked(id, true), 'User blocked'
  );

  return (
    <div className="admin-page">
      <p className="admin-muted">
        Reports from drivers appear to everyone at once and expire by themselves. Remove the false ones here.
      </p>
      <div className="admin-card">
        <div className="admin-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Hazard</th>
                <th>Reported by</th>
                <th>Also seen by</th>
                <th>Said gone</th>
                <th>Expires</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading || hazards.length === 0 ? (
                <tr><td colSpan={6} className="admin-empty">{loading ? 'Loading hazards…' : 'No active hazards'}</td></tr>
              ) : hazards.map((h) => (
                <tr key={h.id}>
                  <td>
                    <div className="admin-name">{HAZARDS[h.type]?.emoji} {HAZARDS[h.type]?.en || h.type}</div>
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${h.latitude}&mlon=${h.longitude}#map=18/${h.latitude}/${h.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Show on map
                    </a>
                  </td>
                  <td>
                    <div className="admin-name">{h.reporter?.name || 'Deleted user'}</div>
                    <div className="admin-muted">{h.reporter?.email}</div>
                    <div className="admin-muted">{formatDate(h.reportedAt)}</div>
                  </td>
                  <td>{h.confirmations}</td>
                  <td>{h.goneVotes}</td>
                  <td>{formatDate(h.expiresAt)}</td>
                  <td>
                    <div className="admin-actions">
                      <button type="button" disabled={busy} onClick={() => remove(h)} className="admin-btn admin-btn-danger">Remove</button>
                      {h.reporter && (h.reporter.blocked
                        ? <span className="admin-badge is-blocked">Blocked</span>
                        : <button type="button" disabled={busy} onClick={() => block(h.reporter)} className="admin-btn">Block user</button>)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
