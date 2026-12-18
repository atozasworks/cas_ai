import React, { useCallback, useEffect, useState } from 'react';
import FirstAidSteps from './FirstAidSteps';
import { DO_NOT } from '../../utils/firstAid';
import { EMERGENCY_NUMBERS, telLink } from '../../utils/emergency';

/** Government press releases; the ministry's own PDF links do not open reliably. */
const SOURCES = {
  helpers: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2211227',
  pmRahat: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2228172',
};

const RIGHTS = [
  { kn: 'Police ಗೆ ತಿಳಿಸಿದ ಅಥವಾ ಆಸ್ಪತ್ರೆಗೆ ಸೇರಿಸಿದ ನಂತರ ನೀವು ತಕ್ಷಣ ಹೊರಡಬಹುದು.', en: 'After telling the police or reaching the hospital, you may leave at once.' },
  { kn: 'ನೀವಾಗಿ ಸಾಕ್ಷಿಯಾಗಲು ಒಪ್ಪದಿದ್ದರೆ, ಹೆಸರು ಅಥವಾ ವಿಳಾಸ ಕೊಡಬೇಕಾಗಿಲ್ಲ.', en: 'You need not give your name or address unless you choose to be a witness.' },
  { kn: 'ಸಾಕ್ಷಿಯಾಗುವುದು ನಿಮ್ಮ ಇಷ್ಟ, ಕಡ್ಡಾಯ ಅಲ್ಲ.', en: 'Being a witness is your choice.' },
  { kn: 'ಪ್ರತಿಫಲ ಬಯಸದೆ ಒಳ್ಳೆಯ ಉದ್ದೇಶದಿಂದ ಸಹಾಯ ಮಾಡಿದವರಿಗೆ ಕಾನೂನು ರಕ್ಷಣೆ ಇದೆ (Motor Vehicles Act, Section 134A).', en: 'The law protects people who help in good faith without expecting a reward (Section 134A).' },
];

/** A fresh position, so the caller can read it out to 112. GPS itself needs no internet. */
function usePlace() {
  const [place, setPlace] = useState({ status: 'waiting' });
  const find = useCallback(() => {
    if (!navigator.geolocation) {
      setPlace({ status: 'failed' });
      return;
    }
    setPlace({ status: 'waiting' });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setPlace({
        status: 'found', latitude: coords.latitude, longitude: coords.longitude, accuracy: Math.round(coords.accuracy),
      }),
      () => setPlace({ status: 'failed' }),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
    );
  }, []);
  useEffect(find, [find]);
  return [place, find];
}

function hospitalLink(place) {
  // Without a position Google Maps uses the phone's own.
  const at = place.status === 'found' ? `/@${place.latitude.toFixed(5)},${place.longitude.toFixed(5)},14z` : '';
  return `https://www.google.com/maps/search/hospital${at}`;
}

/**
 * For anyone who sees a road accident. Opens without login, and without
 * internet once the app has been opened before.
 */
export default function AccidentHelpPage({ standalone = false }) {
  const [place, findPlace] = usePlace();

  return (
    <div className={standalone ? 'help-page' : 'help-page mobile-page-padding mobile-main'}>
      <h1>🚑 ಅಪಘಾತ ನೋಡಿದಿರಾ?<small>Seen an accident? How to help</small></h1>

      <section className="help-card">
        <a href={telLink(EMERGENCY_NUMBERS.helpline)} className="help-call">
          📞 112 ಗೆ ಕರೆ ಮಾಡಿ<small>Call 112: ambulance, police, fire</small>
        </a>
        <div className="help-place" role="status">
          <strong>📍 ನೀವಿರುವ ಜಾಗ · Your location</strong>
          {place.status === 'waiting' && <span>ಹುಡುಕುತ್ತಿದೆ · Finding it...</span>}
          {place.status === 'found' && (
            <>
              <span className="help-place__numbers">{place.latitude.toFixed(5)}, {place.longitude.toFixed(5)}</span>
              <small>ಸುಮಾರು {place.accuracy} m ಒಳಗೆ · within about {place.accuracy} m</small>
            </>
          )}
          {place.status === 'failed' && (
            <span>
              ಸಿಗಲಿಲ್ಲ. Location ಆನ್ ಮಾಡಿ ಅನುಮತಿ ಕೊಡಿ. · Not found. Turn on location and allow it.{' '}
              <button type="button" onClick={findPlace} className="help-btn">ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ · Try again</button>
            </span>
          )}
          <small>ರಸ್ತೆಯ ಹೆಸರು, ಹತ್ತಿರದ ಊರು ಮತ್ತು km ಕಲ್ಲಿನ ಸಂಖ್ಯೆಯನ್ನೂ ಹೇಳಿ · Also say the road, nearest town and km stone number</small>
        </div>
      </section>

      <section className="help-card">
        <h2>ಏನು ಮಾಡಬೇಕು?<small>First aid, step by step</small></h2>
        <FirstAidSteps />
      </section>

      <section className="help-card is-warning">
        <h2>🚫 ಇವು ಮಾಡಬೇಡಿ<small>Do not</small></h2>
        <ul className="help-list">
          {DO_NOT.map((p) => <li key={p.en}>{p.kn}<small>{p.en}</small></li>)}
        </ul>
      </section>

      <section className="help-card">
        <h2>🏥 ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆ<small>Nearest hospital</small></h2>
        <p>
          ಯಾವ ಆಸ್ಪತ್ರೆಗೆ ಹೋಗಬೇಕು ಎಂದು 112 ಗೆ ಕೇಳಿ; trauma ಮತ್ತು cashless ಚಿಕಿತ್ಸೆ ಎಲ್ಲಿದೆ ಎಂದು ಈ app ಗೆ ಗೊತ್ತಿಲ್ಲ.
          <small>Ask 112 which hospital to use. This app does not know which ones offer trauma or cashless care.</small>
        </p>
        <a href={hospitalLink(place)} target="_blank" rel="noreferrer" className="help-btn is-primary">
          Google Maps ನಲ್ಲಿ ನೋಡಿ<small>Open in Google Maps (needs internet)</small>
        </a>
      </section>

      <section className="help-card">
        <h2>⚖️ ಹೆದರಬೇಡಿ, ಕಾನೂನು ನಿಮ್ಮ ಜೊತೆಗಿದೆ<small>Your rights as a helper</small></h2>
        <ul className="help-list">
          {RIGHTS.map((p) => <li key={p.en}>{p.kn}<small>{p.en}</small></li>)}
        </ul>
        <a href={SOURCES.helpers} target="_blank" rel="noreferrer">ಅಧಿಕೃತ ಮಾಹಿತಿ · Official information</a>
      </section>

      <section className="help-card">
        <h2>🇮🇳 ಸರ್ಕಾರದ ಯೋಜನೆಗಳು<small>Government schemes</small></h2>
        <p>
          <strong>PM RAHAT:</strong> ಅರ್ಹ ಗಾಯಾಳುವಿಗೆ ನಿಗದಿತ ಆಸ್ಪತ್ರೆಗಳಲ್ಲಿ 7 ದಿನಗಳವರೆಗೆ ₹1.5 ಲಕ್ಷದ ತನಕ cashless ಚಿಕಿತ್ಸೆ.
          <small>Cashless treatment up to ₹1.5 lakh for 7 days for eligible victims at designated hospitals.</small>
          <a href={SOURCES.pmRahat} target="_blank" rel="noreferrer">ಅಧಿಕೃತ ಮಾಹಿತಿ · Official information</a>
        </p>
        <p>
          <strong>Rah-Veer:</strong> ಗಂಭೀರ ಗಾಯಾಳುವನ್ನು ಮೊದಲ ಒಂದು ಗಂಟೆಯೊಳಗೆ ಆಸ್ಪತ್ರೆಗೆ ಸೇರಿಸಿ ಜೀವ ಉಳಿಸಿದವರಿಗೆ ₹25,000 ಬಹುಮಾನ ಸಿಗಬಹುದು. ಇದಕ್ಕೆ ಹೆಸರು ಕೊಡಬೇಕು, ಅಧಿಕಾರಿಗಳು ಒಪ್ಪಬೇಕು.
          <small>A possible ₹25,000 award for saving a life by reaching a hospital within the first hour. You must give your name and officials must approve it.</small>
          <a href={SOURCES.helpers} target="_blank" rel="noreferrer">ಅಧಿಕೃತ ಮಾಹಿತಿ · Official information</a>
        </p>
      </section>

      <p className="help-note">
        ಇದು ಸರ್ಕಾರಿ app ಅಲ್ಲ. ಇದು ಸಾಮಾನ್ಯ ಮಾಹಿತಿ; 112 ಅಥವಾ ವೈದ್ಯರು ಹೇಳುವುದನ್ನೇ ಅನುಸರಿಸಿ. ಯೋಜನೆಗಳ ನಿಯಮ ಬದಲಾಗಬಹುದು.
        <small>This is not a government app. This is general information; follow 112 or a doctor. Scheme rules can change.</small>
      </p>
      {standalone && <a href="/home" className="help-btn">← App ತೆರೆಯಿರಿ<small>Open the app</small></a>}
    </div>
  );
}
