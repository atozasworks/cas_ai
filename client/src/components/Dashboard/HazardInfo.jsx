import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { hazardAPI } from '../../services/api';
import { HAZARDS, hazardAge } from '../../utils/hazards';
import { formatDistance } from '../../utils/helpers';

/** One reported hazard with "still there" and "gone" buttons. */
export default function HazardInfo({ hazard, onChange }) {
  const [busy, setBusy] = useState(false);
  const info = HAZARDS[hazard.type];
  if (!info) return null;

  const canTakeBack = hazard.mine && hazard.confirmations === 0;

  const vote = async (present) => {
    setBusy(true);
    try {
      const { cleared } = await hazardAPI.vote(hazard.id, present);
      toast.success(cleared ? 'ವರದಿ ತೆಗೆಯಲಾಗಿದೆ · Report removed' : 'ಧನ್ಯವಾದ! · Thank you!');
    } catch (err) {
      toast.error(err?.message || 'Failed to send');
    } finally {
      setBusy(false);
      onChange?.();
    }
  };

  return (
    <div className="hazard-info">
      <div className="hazard-info__title">{info.emoji} {info.kn} · {info.en}</div>
      <div className="hazard-info__meta">
        {Number.isFinite(hazard.distance) && <>{formatDistance(hazard.distance)} · </>}
        {hazardAge(hazard.reportedAt)}
        {hazard.confirmations > 0 && <> · 👥 +{hazard.confirmations}</>}
      </div>
      <div className="hazard-info__actions">
        {!hazard.mine && (
          <button type="button" disabled={busy} onClick={() => vote(true)}>ಇನ್ನೂ ಇದೆ · Still there</button>
        )}
        <button type="button" disabled={busy} onClick={() => vote(false)}>
          {canTakeBack ? 'ವರದಿ ತೆಗೆಯಿರಿ · Take back' : 'ಈಗ ಇಲ್ಲ · Gone'}
        </button>
      </div>
    </div>
  );
}
