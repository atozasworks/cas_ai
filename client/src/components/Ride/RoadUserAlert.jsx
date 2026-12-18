import React, { useEffect } from 'react';
import { FiX } from 'react-icons/fi';
import { useSocket } from '../../context/SocketContext';
import { useWalk } from '../../context/WalkContext';
import { useAuth } from '../../context/AuthContext';
import { speakAlert } from '../../utils/voice';
import { beep } from '../../utils/beep';

const SHOW_FOR_MS = 8000;

const TEXT = {
  walk: {
    emoji: '🚶',
    en: ['Person walking ahead', 'Slow down.'],
    kn: ['ಮುಂದೆ ಪಾದಚಾರಿ ಇದ್ದಾರೆ', 'ನಿಧಾನವಾಗಿ ಚಲಾಯಿಸಿ.'],
  },
  cycle: {
    emoji: '🚲',
    en: ['Cyclist ahead', 'Slow down and keep a distance.'],
    kn: ['ಮುಂದೆ ಸೈಕಲ್ ಸವಾರರಿದ್ದಾರೆ', 'ನಿಧಾನವಾಗಿ, ಅಂತರ ಬಿಟ್ಟು ಹೋಗಿ.'],
  },
  vehicle: {
    emoji: '🚗',
    en: ['Vehicle coming', 'Keep to the side of the road.'],
    kn: ['ವಾಹನ ಬರುತ್ತಿದೆ', 'ರಸ್ತೆ ಬದಿಯಲ್ಲೇ ಇರಿ.'],
  },
};

/** For a driver: someone on foot or on a bicycle ahead. For that person: a vehicle coming. */
export default function RoadUserAlert() {
  const { roadUserAlert, dismissRoadUserAlert } = useSocket();
  const { vehicleAlert, dismissVehicleAlert } = useWalk();
  const { user } = useAuth();

  const alert = vehicleAlert || roadUserAlert;
  const dismiss = vehicleAlert ? dismissVehicleAlert : dismissRoadUserAlert;
  const prefs = user?.preferences || {};
  const language = prefs.voiceLanguage === 'kn' ? 'kn' : 'en';
  const text = TEXT[alert?.kind];
  const alertKey = text ? `${alert.kind}:${alert.timestamp}` : null;

  useEffect(() => {
    if (!alertKey) return undefined;
    // The phone may be in a pocket or a holder.
    navigator.vibrate?.([400, 150, 400]);
    if (prefs.alertSound !== false) beep();
    if (prefs.voiceAlerts !== false) speakAlert({ en: text.en.join('. '), kn: text.kn.join('. ') }, language);
    const timer = setTimeout(dismiss, SHOW_FOR_MS);
    return () => clearTimeout(timer);
    // Speak once per alert; preference changes must not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertKey]);

  if (!alertKey) return null;
  const [title, advice] = text[language];
  const meters = Math.max(10, alert.distance);

  return (
    <div className="blackspot-alert is-road-user" role="alert">
      <span className="blackspot-alert__icon" aria-hidden>{text.emoji}</span>
      <div className="blackspot-alert__body">
        <div className="blackspot-alert__title">{title} · {meters} {language === 'kn' ? 'ಮೀ' : 'm'}</div>
        <div className="blackspot-alert__advice">{advice}</div>
      </div>
      <button type="button" className="blackspot-alert__close" onClick={dismiss} aria-label="Close">
        <FiX />
      </button>
    </div>
  );
}
