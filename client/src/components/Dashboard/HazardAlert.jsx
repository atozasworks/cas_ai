import React, { useEffect } from 'react';
import { FiX } from 'react-icons/fi';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { speakAlert } from '../../utils/voice';
import { beep } from '../../utils/beep';
import { HAZARDS } from '../../utils/hazards';

const SHOW_FOR_MS = 10000;

/** Banner and voice for a hazard ahead that another driver reported. Hides by itself. */
export default function HazardAlert() {
  const { hazardAlert, dismissHazardAlert, blackSpotAlert } = useSocket();
  const { user } = useAuth();

  const prefs = user?.preferences || {};
  const kannada = prefs.voiceLanguage === 'kn';
  const info = HAZARDS[hazardAlert?.type];
  const alertKey = info ? `${hazardAlert.id}:${hazardAlert.timestamp}` : null;

  useEffect(() => {
    if (!alertKey) return undefined;
    if (prefs.alertSound !== false) beep();
    if (prefs.voiceAlerts !== false) {
      speakAlert({
        en: `Caution. ${info.en} ahead. ${info.adviceEn}`,
        kn: `ಎಚ್ಚರಿಕೆ. ಮುಂದೆ ${info.kn}. ${info.adviceKn}`,
      }, kannada ? 'kn' : 'en', { interrupt: hazardAlert.type === 'wrong_side' });
    }
    const timer = setTimeout(dismissHazardAlert, SHOW_FOR_MS);
    return () => clearTimeout(timer);
    // Speak once per alert; preference changes must not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertKey]);

  // All banners use the same place, and a black spot matters more.
  if (!alertKey || blackSpotAlert) return null;
  const meters = Math.max(50, Math.round(hazardAlert.distance / 50) * 50);

  return (
    <div className="blackspot-alert is-hazard" role="alert">
      <span className="blackspot-alert__icon" aria-hidden>{info.emoji}</span>
      <div className="blackspot-alert__body">
        <div className="blackspot-alert__title">
          {kannada ? `${info.kn} · ${meters} ಮೀ ಮುಂದೆ` : `${info.en} · ${meters} m ahead`}
        </div>
        <div className="blackspot-alert__advice">{kannada ? info.adviceKn : info.adviceEn}</div>
      </div>
      <button type="button" className="blackspot-alert__close" onClick={dismissHazardAlert} aria-label="Close">
        <FiX />
      </button>
    </div>
  );
}
