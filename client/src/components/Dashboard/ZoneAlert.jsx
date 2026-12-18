import React, { useEffect } from 'react';
import { FiAlertTriangle, FiX } from 'react-icons/fi';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { speakAlert } from '../../utils/voice';
import { beep } from '../../utils/beep';

const SHOW_FOR_MS = 8000;

const TEXT = {
  school: {
    en: ['School zone', 'Reduce speed and watch for children.'],
    kn: ['ಶಾಲಾ ವಲಯ', 'ವೇಗ ಕಡಿಮೆ ಮಾಡಿ, ಮಕ್ಕಳನ್ನು ಗಮನಿಸಿ.'],
  },
  hospital: {
    en: ['Hospital zone', 'Drive slowly and give way to ambulances.'],
    kn: ['ಆಸ್ಪತ್ರೆ ವಲಯ', 'ನಿಧಾನವಾಗಿ ಚಲಾಯಿಸಿ, ಆಂಬುಲೆನ್ಸ್‌ಗೆ ದಾರಿ ಬಿಡಿ.'],
  },
  junction: {
    en: ['Junction or crossing', 'Slow down and look both ways.'],
    kn: ['ಜಂಕ್ಷನ್ ಅಥವಾ ರಸ್ತೆ ದಾಟುವ ಜಾಗ', 'ನಿಧಾನವಾಗಿ ಹೋಗಿ, ಎರಡೂ ಕಡೆ ನೋಡಿ.'],
  },
};

/**
 * Banner for a school, hospital or junction. It hides by itself and never stops
 * tracking. Junctions are shown without sound: in a city they come too often.
 */
export default function ZoneAlert() {
  const { zoneAlert, dismissZoneAlert, blackSpotAlert, hazardAlert } = useSocket();
  const { user } = useAuth();

  const prefs = user?.preferences || {};
  const language = prefs.voiceLanguage === 'kn' ? 'kn' : 'en';
  const text = TEXT[zoneAlert?.zoneType];
  const alertKey = text ? `${zoneAlert.id}:${zoneAlert.timestamp}` : null;

  useEffect(() => {
    if (!alertKey) return undefined;
    if (zoneAlert.zoneType !== 'junction') {
      if (prefs.alertSound !== false) beep();
      if (prefs.voiceAlerts !== false) {
        speakAlert({ en: text.en.join('. '), kn: text.kn.join('. ') }, language, { interrupt: false });
      }
    }
    const timer = setTimeout(dismissZoneAlert, SHOW_FOR_MS);
    return () => clearTimeout(timer);
    // Speak once per alert; preference changes must not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertKey]);

  // All banners use the same place, and the other two matter more.
  if (!alertKey || blackSpotAlert || hazardAlert) return null;
  const [title, advice] = text[language];

  return (
    <div className="blackspot-alert is-zone" role="alert">
      <FiAlertTriangle className="blackspot-alert__icon" aria-hidden />
      <div className="blackspot-alert__body">
        <div className="blackspot-alert__title">{title}</div>
        {zoneAlert.name && <div className="blackspot-alert__name">{zoneAlert.name}</div>}
        <div className="blackspot-alert__advice">{advice}</div>
      </div>
      <button type="button" className="blackspot-alert__close" onClick={dismissZoneAlert} aria-label="Close">
        <FiX />
      </button>
    </div>
  );
}
