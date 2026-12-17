import React, { useEffect } from 'react';
import { FiAlertTriangle, FiX } from 'react-icons/fi';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { speakAlert } from '../../utils/voice';

const SHOW_FOR_MS = 15000;

const TEXT = {
  en: {
    title: 'Accident-prone zone',
    advice: 'Reduce speed and stay alert.',
    ahead: (m) => (m ? `${m} m ahead` : 'ahead'),
  },
  kn: {
    title: 'ಅಪಘಾತ ವಲಯ',
    advice: 'ವೇಗ ಕಡಿಮೆ ಮಾಡಿ, ಎಚ್ಚರಿಕೆಯಿಂದ ಚಲಾಯಿಸಿ.',
    ahead: (m) => (m ? `${m} ಮೀ ಮುಂದೆ` : 'ಮುಂದೆ'),
  },
};

/** Distance rounded to the nearest 50 m: easier to hear and read at a glance. */
function roundDistance(meters) {
  if (!Number.isFinite(meters)) return null;
  return Math.max(50, Math.round(meters / 50) * 50);
}

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    osc.onended = () => ctx.close().catch(() => {});
  } catch (_) { /* audio blocked or unsupported */ }
}

/**
 * Banner + spoken warning when approaching a black spot. It is a banner, not a
 * dialog: the driver never has to touch the phone, and it hides by itself.
 */
export default function BlackSpotAlert() {
  const { blackSpotAlert, dismissBlackSpotAlert } = useSocket();
  const { user } = useAuth();

  const prefs = user?.preferences || {};
  const language = prefs.voiceLanguage === 'kn' ? 'kn' : 'en';
  const soundOn = prefs.alertSound !== false;
  const voiceOn = prefs.voiceAlerts !== false;

  const alertKey = blackSpotAlert ? `${blackSpotAlert.id}:${blackSpotAlert.timestamp}` : null;
  const distance = roundDistance(blackSpotAlert?.distance);

  useEffect(() => {
    if (!alertKey) return undefined;

    if (soundOn) beep();
    if (voiceOn) {
      const where = distance ? `in ${distance} metres` : 'ahead';
      const whereKn = distance ? `${distance} ಮೀಟರ್ ಮುಂದೆ` : 'ಮುಂದೆ';
      speakAlert({
        en: `Caution. Accident-prone zone ${where}. Reduce speed.`,
        kn: `ಎಚ್ಚರಿಕೆ. ${whereKn} ಅಪಘಾತ ವಲಯ ಇದೆ. ವೇಗ ಕಡಿಮೆ ಮಾಡಿ.`,
      }, language);
    }

    const timer = setTimeout(dismissBlackSpotAlert, SHOW_FOR_MS);
    return () => clearTimeout(timer);
    // Speak once per alert; preference or distance changes must not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertKey]);

  if (!blackSpotAlert) return null;
  const t = TEXT[language];

  return (
    <div className="blackspot-alert" role="alert">
      <FiAlertTriangle className="blackspot-alert__icon" aria-hidden />
      <div className="blackspot-alert__body">
        <div className="blackspot-alert__title">
          {t.title} · {t.ahead(distance)}
        </div>
        <div className="blackspot-alert__name">
          {blackSpotAlert.name}{blackSpotAlert.reason ? ` — ${blackSpotAlert.reason}` : ''}
        </div>
        <div className="blackspot-alert__advice">{t.advice}</div>
      </div>
      <button type="button" className="blackspot-alert__close" onClick={dismissBlackSpotAlert} aria-label="Close">
        <FiX />
      </button>
    </div>
  );
}
