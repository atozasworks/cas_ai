import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/adminApi';
import { formatDate } from '../../utils/helpers';
import { tr } from '../../i18n';

const BADGE = { pending: 'is-medium', approved: 'is-active', rejected: 'is-blocked' };

/** Only an approved ambulance can ask drivers to give way, so nobody can misuse it. */
export default function AdminAmbulances() {
  const [ambulances, setAmbulances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => adminAPI.getAmbulances()
    .then((data) => setAmbulances(data.ambulances || []))
    .catch((err) => toast.error(err?.message || 'Failed to load ambulances'))
    .finally(() => setLoading(false)), []);

  useEffect(() => { load(); }, [load]);

  const decide = async (a, approval) => {
    const question = approval === 'approved'
      ? `Approve ${a.plateNumber}? Drivers ahead of it will be told to give way. Approve only after checking the registration and calling the owner.`
      : `Refuse ${a.plateNumber}? It can no longer ask drivers to give way.`;
    if (!window.confirm(tr(question))) return;
    setBusy(true);
    try {
      await adminAPI.setAmbulanceApproval(a.id, approval);
      toast.success('Saved');
    } catch (err) {
      toast.error(err?.message || 'Failed to save');
    } finally {
      setBusy(false);
      load();
    }
  };

  return (
    <div className="admin-page">
      <p className="admin-muted">
        Check each vehicle before you approve it: look up the plate number and call the owner. Only approved ambulances can ask drivers to give way.
      </p>
      <div className="admin-card">
        <div className="admin-table-wrap">
          <table>
            <thead>
              <tr><th>Ambulance</th><th>Owner</th><th>Phone</th><th>Added</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading || ambulances.length === 0 ? (
                <tr><td colSpan={6} className="admin-empty">{loading ? 'Loading ambulances…' : 'No ambulances yet'}</td></tr>
              ) : ambulances.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className="admin-name">🚑 {a.plateNumber}</div>
                    <div className="admin-muted">{[a.make, a.model].filter(Boolean).join(' ')}</div>
                  </td>
                  <td>
                    <div className="admin-name">{a.owner?.name || 'Deleted user'}</div>
                    <div className="admin-muted">{a.owner?.email}</div>
                  </td>
                  <td>{a.phone}</td>
                  <td>{formatDate(a.createdAt)}</td>
                  <td><span className={`admin-badge ${BADGE[a.approval]}`}>{a.approval}</span></td>
                  <td>
                    <div className="admin-actions">
                      {a.approval !== 'approved' && (
                        <button type="button" disabled={busy} onClick={() => decide(a, 'approved')} className="admin-btn">Approve</button>
                      )}
                      {a.approval !== 'rejected' && (
                        <button type="button" disabled={busy} onClick={() => decide(a, 'rejected')} className="admin-btn admin-btn-danger">Refuse</button>
                      )}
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
