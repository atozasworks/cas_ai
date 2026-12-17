import React, { useCallback, useEffect, useState } from 'react';
import { FiAlertTriangle, FiMapPin } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { blackSpotAPI } from '../../services/api';
import BlackSpotMap from './BlackSpotMap';

const STATUS_LABEL = {
  pending: 'ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ · Waiting for approval',
  approved: 'ಒಪ್ಪಿಗೆಯಾಗಿದೆ · Approved',
  rejected: 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ · Not accepted',
};

/** For every user: suggest a dangerous place. Drivers are warned only after an admin approves it. */
export default function BlackSpotSuggest() {
  const [picked, setPicked] = useState(null);
  const [mapCenter, setMapCenter] = useState(null);
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [spots, setSpots] = useState([]);
  const [mine, setMine] = useState([]);

  const load = useCallback(() => {
    blackSpotAPI.list().then((data) => setSpots(data.blackSpots || [])).catch(() => {});
    blackSpotAPI.mine()
      .then((data) => setMine(data.blackSpots || []))
      .catch((err) => toast.error(err?.message || 'Failed to load your suggestions'));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setMapCenter((prev) => prev || [pos.coords.latitude, pos.coords.longitude]),
      () => {},
      { timeout: 8000 }
    );
  }, []);

  const chooseMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not supported by this browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = [pos.coords.latitude, pos.coords.longitude];
        setPicked(here);
        setMapCenter(here);
      },
      (err) => toast.error(`Location unavailable: ${err.message}`),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!picked) {
      toast.error('ಮೊದಲು map ಮೇಲೆ ಜಾಗ ಆಯ್ಕೆ ಮಾಡಿ · Tap the place on the map first');
      return;
    }
    if (name.trim().length < 2) {
      toast.error('ಜಾಗದ ಹೆಸರು ಬರೆಯಿರಿ · Enter a name for the place');
      return;
    }
    setBusy(true);
    try {
      await blackSpotAPI.suggest({
        name: name.trim(), reason: reason.trim(), latitude: picked[0], longitude: picked[1],
      });
      toast.success('ಧನ್ಯವಾದ! Admin ಪರಿಶೀಲಿಸುತ್ತಾರೆ · Sent for approval');
      setPicked(null);
      setName('');
      setReason('');
      load();
    } catch (err) {
      toast.error(err?.message || 'Failed to send the suggestion');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="settings-panel card">
      <div className="settings-panel__header">
        <h3 className="settings-section-title">
          <span className="settings-section-title__icon"><FiAlertTriangle /></span>
          <span>ಅಪಾಯದ ಜಾಗ ತಿಳಿಸಿ · Report a dangerous place</span>
        </h3>
      </div>
      <p className="settings-item__description settings-contacts__intro">
        ಅಪಘಾತ ಹೆಚ್ಚು ಆಗುವ ಜಾಗ ಗೊತ್ತಿದ್ದರೆ ತಿಳಿಸಿ. Admin ಒಪ್ಪಿದ ಮೇಲೆ, ಅಲ್ಲಿಗೆ ಬರುವ ಚಾಲಕರಿಗೆ ಎಚ್ಚರಿಕೆ ಸಿಗುತ್ತದೆ.
        <br />
        Know a place where accidents happen often? Once an admin approves it, drivers are warned before reaching it.
      </p>

      <div className="settings-item__title">1. Map ಮೇಲೆ ಆ ಜಾಗ ಒತ್ತಿ · Tap the place on the map</div>
      <BlackSpotMap center={mapCenter} onPick={(lat, lng) => setPicked([lat, lng])} picked={picked} spots={spots} />
      <p className="settings-item__description settings-contacts__intro">
        {picked
          ? '🔵 ಜಾಗ ಆಯ್ಕೆಯಾಗಿದೆ · Place selected'
          : '🔴 = ಈಗಾಗಲೇ ಇರುವ ಜಾಗಗಳು · Places already listed'}
      </p>

      <div className="settings-item__title">2. ವಿವರ ಬರೆದು ಕಳುಹಿಸಿ · Describe it and send</div>
      <form onSubmit={handleSubmit} className="settings-contacts__form">
        <input type="text" maxLength={120} placeholder="ಜಾಗದ ಹೆಸರು · Place name" aria-label="Place name" value={name} onChange={(e) => setName(e.target.value)} className="settings-input" />
        <input type="text" maxLength={200} placeholder="ಏಕೆ ಅಪಾಯ? · Why dangerous?" aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} className="settings-input" />
        <button type="button" onClick={chooseMyLocation} className="settings-btn settings-btn--ghost">
          <FiMapPin /> ನಾನಿರುವ ಜಾಗ · My location
        </button>
        <button type="submit" disabled={busy} className="settings-btn settings-btn--primary">
          {busy ? 'Sending...' : 'ಕಳುಹಿಸಿ · Send'}
        </button>
      </form>

      <div className="settings-item__title settings-blackspot__count">ನನ್ನ ಸಲಹೆಗಳು · My suggestions</div>
      {mine.length === 0 ? (
        <p className="settings-contacts__empty">ಇನ್ನೂ ಏನೂ ಕಳುಹಿಸಿಲ್ಲ · Nothing sent yet.</p>
      ) : (
        <ul className="settings-contacts__list settings-blackspot__list">
          {mine.map((s) => (
            <li key={s.id} className="settings-contacts__row">
              <div className="settings-contacts__who">
                <span className="settings-value">{s.name}</span>
                {s.reason && <span className="settings-item__description">{s.reason}</span>}
              </div>
              <span className={`settings-blackspot__status is-${s.status}`}>{STATUS_LABEL[s.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
