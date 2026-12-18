import React, { useEffect } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { speakAlert } from '../../utils/voice';
import { beep } from '../../utils/beep';

/** The server repeats the alert every few seconds while the ambulance is behind. */
const HIDE_AFTER_MS = 9000;

const TEXT = {
  en: {
    title: 'Ambulance behind you. Give way',
    advice: 'Move to the side of the road safely. Do not brake suddenly.',
    distance: (m) => `${m} m behind`,
  },
  kn: {
    title: 'ಹಿಂದೆ ambulance ಬರುತ್ತಿದೆ. ದಾರಿ ಬಿಡಿ',
    advice: 'ಸುರಕ್ಷಿತವಾಗಿ ರಸ್ತೆ ಬದಿಗೆ ಸರಿಯಿರಿ. ಒಮ್ಮೆಲೇ brake ಹಾಕಬೇಡಿ.',
    distance: (m) => `${m} ಮೀ ಹಿಂದೆ`,
  },
};

/** "Give way" for a driver with an approved ambulance coming from behind. */
export default function AmbulanceAlert() {
  const { ambulanceAlert, dismissAmbulanceAlert } = useSocket();
  const { user } = useAuth();

  const prefs = user?.preferences || {};
  const language = prefs.voiceLanguage === 'kn' ? 'kn' : 'en';
  const visible = Boolean(ambulanceAlert);

  useEffect(() => {
    if (!ambulanceAlert) return undefined;
    const timer = setTimeout(dismissAmbulanceAlert, HIDE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [ambulanceAlert, dismissAmbulanceAlert]);

  useEffect(() => {
    if (!visible) return;
    navigator.vibrate?.([300, 100, 300]);
    if (prefs.alertSound !== false) beep();
    if (prefs.voiceAlerts !== false) {
      const say = (t) => `${t.title}. ${t.advice}`;
      speakAlert({ en: say(TEXT.en), kn: say(TEXT.kn) }, language);
    }
    // Speak once while the ambulance is behind, not for every new distance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;
  const t = TEXT[language];
  return (
    <div className="blackspot-alert is-ambulance" role="alert">
      <span className="blackspot-alert__icon" aria-hidden>🚑</span>
      <div className="blackspot-alert__body">
        <div className="blackspot-alert__title">{t.title}</div>
        <div className="blackspot-alert__name">{ambulanceAlert.test && 'TEST · '}{t.distance(Math.max(10, ambulanceAlert.distance))}</div>
        <div className="blackspot-alert__advice">{t.advice}</div>
      </div>
    </div>
  );
}
