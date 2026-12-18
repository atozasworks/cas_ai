import React, { useEffect } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { speakAlert } from '../../utils/voice';
import { beep } from '../../utils/beep';

const TEXT = {
  en: {
    speed: 'Your speed',
    slow: 'Slow down',
    estimated: 'Estimated limit',
    loading: 'Finding the limit…',
    unknown: 'Limit not known here',
  },
  kn: {
    speed: 'ನಿಮ್ಮ ವೇಗ',
    slow: 'ವೇಗ ಕಡಿಮೆ ಮಾಡಿ',
    estimated: 'ಅಂದಾಜು ಮಿತಿ',
    loading: 'ಮಿತಿ ಹುಡುಕುತ್ತಿದೆ…',
    unknown: 'ಇಲ್ಲಿನ ಮಿತಿ ಗೊತ್ತಿಲ್ಲ',
  },
};

/** Speed limit of the current road while tracking; turns red and speaks when exceeded. `hidden` only speaks. */
export default function SpeedLimitSign({ hidden = false }) {
  const { activeVehicleId, lastPosition, speedLimit } = useSocket();
  const { user } = useAuth();

  const prefs = user?.preferences || {};
  const language = prefs.voiceLanguage === 'kn' ? 'kn' : 'en';
  const t = TEXT[language];
  const warnedAt = speedLimit?.warnedAt || null;

  useEffect(() => {
    if (!warnedAt) return;
    if (prefs.alertSound !== false) beep();
    if (prefs.voiceAlerts !== false) {
      const { limit, estimated } = speedLimit;
      speakAlert({
        en: `Slow down. The speed limit here is ${estimated ? 'about ' : ''}${limit}.`,
        kn: `ವೇಗ ಕಡಿಮೆ ಮಾಡಿ. ಇಲ್ಲಿನ ವೇಗದ ಮಿತಿ ${estimated ? 'ಸುಮಾರು ' : ''}${limit}.`,
      }, language, { interrupt: false });
    }
    // Once per warning; later updates of the same warning must not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warnedAt]);

  if (!activeVehicleId || hidden) return null;

  const known = speedLimit?.status === 'ok';
  const over = known && speedLimit.over;
  let note = speedLimit?.roadName || '';
  if (over) note = t.slow;
  else if (!speedLimit || speedLimit.status === 'loading') note = t.loading;
  else if (!known) note = t.unknown;

  return (
    <div className={`speed-sign${over ? ' is-over' : ''}`} role={over ? 'alert' : undefined}>
      <div className={`speed-sign__limit${known && speedLimit.estimated ? ' is-estimated' : ''}`}>
        {known ? speedLimit.limit : '–'}
      </div>
      <div className="speed-sign__body">
        <div className="speed-sign__speed">
          {t.speed}: <strong>{Math.round(lastPosition?.speed || 0)}</strong> km/h
        </div>
        {note && <div className="speed-sign__note">{note}</div>}
        {known && speedLimit.estimated && <div className="speed-sign__estimate">{t.estimated}</div>}
      </div>
    </div>
  );
}
