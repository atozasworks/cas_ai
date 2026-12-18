import React, { useEffect, useRef } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { breakDue, trackDriving } from '../../utils/drivingTime';
import { speakAlert } from '../../utils/voice';
import { beep } from '../../utils/beep';

const HIDE_AFTER_MS = 60000;

const TEXT = {
  en: {
    title: 'Time for a break',
    driven: (h, m) => `You have driven for ${h ? `${h} h ` : ''}${m ? `${m} min` : ''}`.trim(),
    advice: 'Stop at a safe place and rest for at least 15 minutes. If you feel sleepy, stop now.',
    close: 'Close',
  },
  kn: {
    title: 'ವಿಶ್ರಾಂತಿ ತೆಗೆದುಕೊಳ್ಳಿ',
    driven: (h, m) => `${h ? `${h} ಗಂಟೆ ` : ''}${m ? `${m} ನಿಮಿಷ ` : ''}ಚಾಲನೆ ಆಯಿತು`,
    advice: 'ಸುರಕ್ಷಿತ ಜಾಗದಲ್ಲಿ ನಿಲ್ಲಿಸಿ, ಕನಿಷ್ಠ 15 ನಿಮಿಷ ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ. ನಿದ್ದೆ ಬರುತ್ತಿದ್ದರೆ ಈಗಲೇ ನಿಲ್ಲಿಸಿ.',
    close: 'ಮುಚ್ಚಿ',
  },
};

/** Kept on this phone only, so that a reload does not start the count again. */
const storageKey = (userId) => `cas_driving_time_${userId}`;

function load(key) {
  try {
    const state = JSON.parse(localStorage.getItem(key));
    return state?.place ? state : null;
  } catch (_) { return null; }
}

function save(key, state) {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch (_) { /* storage full or blocked */ }
}

/** Counts the time driven without a break and says when to rest. */
export default function BreakReminder() {
  const { lastPosition, breakAlert, setBreakAlert } = useSocket();
  const { user } = useAuth();
  const stateRef = useRef({ key: null, state: null });

  const key = storageKey(user?._id || user?.id);
  const prefs = user?.preferences || {};
  const language = prefs.voiceLanguage === 'kn' ? 'kn' : 'en';

  useEffect(() => {
    if (!lastPosition) return;
    const now = Date.now();
    const before = stateRef.current.key === key ? stateRef.current.state : load(key);
    let state = trackDriving(before, lastPosition, now);
    const minutes = breakDue(state, now);
    if (minutes !== null) {
      state = { ...state, remindedAt: now };
      setBreakAlert({ minutes });
    }
    stateRef.current = { key, state };
    if (state !== before) save(key, state);
  }, [lastPosition, key, setBreakAlert]);

  useEffect(() => {
    if (!breakAlert) return undefined;
    if (prefs.alertSound !== false) beep();
    if (prefs.voiceAlerts !== false) {
      const h = Math.floor(breakAlert.minutes / 60);
      const say = (t) => `${t.title}. ${t.driven(h, breakAlert.minutes % 60)}. ${t.advice}`;
      // A warning about a danger on the road is more urgent than this one.
      speakAlert({ en: say(TEXT.en), kn: say(TEXT.kn) }, language, { interrupt: false });
    }
    const timer = setTimeout(() => setBreakAlert(null), HIDE_AFTER_MS);
    return () => clearTimeout(timer);
    // Once per reminder, not when a preference changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breakAlert]);

  if (!breakAlert) return null;
  const t = TEXT[language];
  return (
    <div className="blackspot-alert is-break" role="alert">
      <span className="blackspot-alert__icon" aria-hidden>☕</span>
      <div className="blackspot-alert__body">
        <div className="blackspot-alert__title">{t.title}</div>
        <div className="blackspot-alert__name">
          {breakAlert.test && 'TEST · '}{t.driven(Math.floor(breakAlert.minutes / 60), breakAlert.minutes % 60)}
        </div>
        <div className="blackspot-alert__advice">{t.advice}</div>
      </div>
      <button type="button" className="blackspot-alert__close" onClick={() => setBreakAlert(null)} aria-label={t.close}>×</button>
    </div>
  );
}
