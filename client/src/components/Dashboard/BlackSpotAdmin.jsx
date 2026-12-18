import React, { useCallback, useEffect, useState } from 'react';
import { FiAlertTriangle, FiTrash2, FiMapPin, FiCheck, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/adminApi';
import BlackSpotMap from './BlackSpotMap';
import { tr } from '../../i18n';

const EMPTY_FORM = { name: '', reason: '', latitude: '', longitude: '', severity: 'high' };

/** Admin-only: add, import and delete black spots (accident-prone zones). */
export default function BlackSpotAdmin() {
  const [spots, setSpots] = useState([]);
  const [pending, setPending] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState(false);
  const [mapCenter, setMapCenter] = useState(null);

  // Open the map where the admin is, when the browser allows it.
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setMapCenter((prev) => prev || [pos.coords.latitude, pos.coords.longitude]),
      () => {},
      { timeout: 8000 }
    );
  }, []);

  const pickOnMap = (lat, lng) => {
    setForm((prev) => ({ ...prev, latitude: lat.toFixed(6), longitude: lng.toFixed(6) }));
  };

  const pickedLat = Number(form.latitude);
  const pickedLng = Number(form.longitude);
  const hasPicked = form.latitude !== '' && form.longitude !== ''
    && Number.isFinite(pickedLat) && Number.isFinite(pickedLng)
    && Math.abs(pickedLat) <= 90 && Math.abs(pickedLng) <= 180;

  const load = useCallback(() => {
    adminAPI.getBlackSpots()
      .then((data) => {
        const list = data.blackSpots || [];
        setSpots(list);
        // No GPS fix yet: open the map at the newest saved place instead of all of India.
        if (list.length > 0) setMapCenter((prev) => prev || [list[0].latitude, list[0].longitude]);
      })
      .catch((err) => toast.error(err?.message || 'Failed to load black spots'));
    adminAPI.getPendingBlackSpots()
      .then((data) => setPending(data.blackSpots || []))
      .catch((err) => toast.error(err?.message || 'Failed to load suggestions'));
  }, []);

  useEffect(() => { load(); }, [load]);

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not supported by this browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        pickOnMap(pos.coords.latitude, pos.coords.longitude);
        setMapCenter([pos.coords.latitude, pos.coords.longitude]);
      },
      (err) => toast.error(`Location unavailable: ${err.message}`),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);

    if (name.length < 2) {
      toast.error('Enter a name for the place');
      return;
    }
    if (form.latitude === '' && form.longitude === '') {
      toast.error('Tap the map to choose the place first');
      return;
    }
    if (form.latitude === '' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      toast.error('Latitude must be between -90 and 90');
      return;
    }
    if (form.longitude === '' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      toast.error('Longitude must be between -180 and 180');
      return;
    }

    setBusy(true);
    try {
      await adminAPI.createBlackSpot({
        name, latitude, longitude, reason: form.reason.trim(), severity: form.severity,
      });
      setForm(EMPTY_FORM);
      toast.success('Black spot added');
      load();
    } catch (err) {
      toast.error(err?.message || 'Failed to add black spot');
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    if (!csv.trim()) {
      toast.error('Paste the list first');
      return;
    }
    setBusy(true);
    try {
      const data = await adminAPI.importBlackSpots(csv);
      const skipped = data.skipped?.length || 0;
      toast.success(`Imported ${data.imported} black spot(s)${skipped ? `, skipped ${skipped} bad line(s)` : ''}`);
      if (skipped) {
        const first = data.skipped[0];
        toast(`Line ${first.line}: ${first.message}`, { icon: '⚠️', duration: 8000 });
      }
      setCsv('');
      load();
    } catch (err) {
      toast.error(err?.message || 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  const handleReview = async (spot, approve) => {
    if (!approve && !window.confirm(tr(`Reject the suggestion "${spot.name}"?`))) return;
    setBusy(true);
    try {
      await (approve ? adminAPI.approveBlackSpot(spot.id) : adminAPI.rejectBlackSpot(spot.id));
      toast.success(approve ? 'Approved. Drivers will now be warned here.' : 'Suggestion rejected');
    } catch (err) {
      toast.error(err?.message || 'Failed to save the decision');
    } finally {
      setBusy(false);
      load();
    }
  };

  const showOnMap = (spot) => {
    setMapCenter([spot.latitude, spot.longitude]);
    document.querySelector('.settings-blackspot__map')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleDelete = async (spot) => {
    if (!window.confirm(tr(`Delete black spot "${spot.name}"?`))) return;
    setBusy(true);
    try {
      await adminAPI.deleteBlackSpot(spot.id);
      toast.success('Black spot deleted');
      load();
    } catch (err) {
      toast.error(err?.message || 'Failed to delete');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="settings-panel card">
      <div className="settings-panel__header">
        <h3 className="settings-section-title">
          <span className="settings-section-title__icon"><FiAlertTriangle /></span>
          <span>Black Spots (Admin)</span>
        </h3>
      </div>
      <p className="settings-item__description settings-contacts__intro">
        Accident-prone places. Drivers get a voice and screen warning before reaching one.
      </p>

      <div className="settings-blackspot__pending">
        <div className="settings-item__title">Suggestions waiting for approval: {pending.length}</div>
        {pending.length === 0 ? (
          <p className="settings-item__description">Nothing to review right now.</p>
        ) : (
          <ul className="settings-contacts__list settings-blackspot__list">
            {pending.map((s) => (
              <li key={s.id} className="settings-contacts__row">
                <div className="settings-contacts__who">
                  <span className="settings-value">{s.name}</span>
                  <span className="settings-item__description">
                    {s.reason ? `${s.reason} · ` : ''}by {s.suggestedBy}
                  </span>
                </div>
                <div className="settings-blackspot__actions">
                  <button type="button" onClick={() => showOnMap(s)} className="settings-btn settings-btn--ghost">
                    <FiMapPin /> Map
                  </button>
                  <button type="button" onClick={() => handleReview(s, true)} disabled={busy} className="settings-btn settings-btn--primary">
                    <FiCheck /> Approve
                  </button>
                  <button type="button" onClick={() => handleReview(s, false)} disabled={busy} className="settings-btn settings-btn--ghost">
                    <FiX /> Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="settings-item__title">1. Tap the map at the dangerous place</div>
      <p className="settings-item__description settings-contacts__intro">
        Blue = the new place. Red = already saved. Orange = suggestions waiting for approval.
      </p>
      <BlackSpotMap
        center={mapCenter}
        onPick={pickOnMap}
        picked={hasPicked ? [pickedLat, pickedLng] : null}
        spots={spots}
        pending={pending}
      />

      <div className="settings-item__title">2. Name it and save</div>
      <form onSubmit={handleAdd} className="settings-contacts__form">
        <input type="text" placeholder="Place name" aria-label="Place name" value={form.name} onChange={setField('name')} className="settings-input" />
        <input type="text" placeholder="Reason (e.g. blind curve)" aria-label="Reason" value={form.reason} onChange={setField('reason')} className="settings-input" />
        <input type="text" inputMode="decimal" placeholder="Latitude" aria-label="Latitude" value={form.latitude} onChange={setField('latitude')} className="settings-input" />
        <input type="text" inputMode="decimal" placeholder="Longitude" aria-label="Longitude" value={form.longitude} onChange={setField('longitude')} className="settings-input" />
        <select value={form.severity} onChange={setField('severity')} aria-label="Severity" className="settings-select">
          <option value="high">High danger</option>
          <option value="medium">Medium danger</option>
        </select>
        <button type="button" onClick={useMyLocation} className="settings-btn settings-btn--ghost">
          <FiMapPin /> Use my location
        </button>
        <button type="submit" disabled={busy} className="settings-btn settings-btn--primary">
          {busy ? 'Saving...' : 'Add Black Spot'}
        </button>
      </form>

      <div className="settings-item__title">Import a list</div>
      <p className="settings-item__description settings-contacts__intro">
        One place per line: name, latitude, longitude, reason, severity (high or medium).
        Reason and severity are optional.
      </p>
      <textarea
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        rows={4}
        aria-label="Black spot list"
        placeholder={'Nelamangala Junction,13.0979,77.3930,Unsignalled junction,high'}
        className="settings-input settings-blackspot__csv"
      />
      <button type="button" onClick={handleImport} disabled={busy} className="settings-btn settings-btn--ghost">
        Import List
      </button>

      <div className="settings-item__title settings-blackspot__count">
        Saved black spots: {spots.length}{spots.length >= 300 ? ' (showing newest 300)' : ''}
      </div>
      {spots.length === 0 ? (
        <p className="settings-contacts__empty">No black spots yet.</p>
      ) : (
        <ul className="settings-contacts__list settings-blackspot__list">
          {spots.map((s) => (
            <li key={s.id} className="settings-contacts__row">
              <div className="settings-contacts__who">
                <span className="settings-value">{s.name}</span>
                <span className="settings-item__description">
                  {s.latitude.toFixed(5)}, {s.longitude.toFixed(5)} · {s.severity}
                  {s.reason ? ` · ${s.reason}` : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(s)}
                disabled={busy}
                className="settings-btn settings-btn--ghost"
                aria-label={`Delete ${s.name}`}
              >
                <FiTrash2 /> Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
