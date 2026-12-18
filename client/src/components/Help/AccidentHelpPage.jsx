import React, { useCallback, useEffect, useState } from 'react';
import LanguageSelect from '../Common/LanguageSelect';
import FirstAidSteps from './FirstAidSteps';
import { DO_NOT } from '../../utils/firstAid';
import { EMERGENCY_NUMBERS, telLink } from '../../utils/emergency';

/** Government press releases; the ministry's own PDF links do not open reliably. */
const SOURCES = {
  helpers: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2211227',
  pmRahat: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2228172',
};

const RIGHTS = [
  'After telling the police or reaching the hospital, you may leave at once.',
  'You need not give your name or address unless you choose to be a witness.',
  'Being a witness is your choice.',
  'The law protects people who help in good faith without expecting a reward (Section 134A).',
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
      {standalone && <LanguageSelect className="language-select--row" />}
      <h1>🚑 Seen an accident? How to help</h1>

      <section className="help-card">
        <a href={telLink(EMERGENCY_NUMBERS.helpline)} className="help-call">
          📞 Call 112: ambulance, police, fire
        </a>
        <div className="help-place" role="status">
          <strong>📍 Your location</strong>
          {place.status === 'waiting' && <span>Finding it...</span>}
          {place.status === 'found' && (
            <>
              <span className="help-place__numbers">{place.latitude.toFixed(5)}, {place.longitude.toFixed(5)}</span>
              <small>Within about {place.accuracy} m</small>
            </>
          )}
          {place.status === 'failed' && (
            <span>
              Not found. Turn on location and allow it.{' '}
              <button type="button" onClick={findPlace} className="help-btn">Try again</button>
            </span>
          )}
          <small>Also say the road, nearest town and km stone number</small>
        </div>
      </section>

      <section className="help-card">
        <h2>First aid, step by step</h2>
        <FirstAidSteps />
      </section>

      <section className="help-card is-warning">
        <h2>🚫 Do not</h2>
        <ul className="help-list">
          {DO_NOT.map((p) => <li key={p.en}>{p.en}</li>)}
        </ul>
      </section>

      <section className="help-card">
        <h2>🏥 Nearest hospital</h2>
        <p>
          Ask 112 which hospital to use. This app does not know which ones offer trauma or cashless care.
        </p>
        <a href={hospitalLink(place)} target="_blank" rel="noreferrer" className="help-btn is-primary">
          Open in Google Maps (needs internet)
        </a>
      </section>

      <section className="help-card">
        <h2>⚖️ Your rights as a helper</h2>
        <ul className="help-list">
          {RIGHTS.map((p) => <li key={p}>{p}</li>)}
        </ul>
        <a href={SOURCES.helpers} target="_blank" rel="noreferrer">Official information</a>
      </section>

      <section className="help-card">
        <h2>🇮🇳 Government schemes</h2>
        <p>
          <strong>PM RAHAT:</strong> Cashless treatment up to ₹1.5 lakh for 7 days for eligible victims at designated hospitals.<br />
          <a href={SOURCES.pmRahat} target="_blank" rel="noreferrer">Official information</a>
        </p>
        <p>
          <strong>Rah-Veer:</strong> A possible ₹25,000 award for saving a life by reaching a hospital within the first hour. You must give your name and officials must approve it.<br />
          <a href={SOURCES.helpers} target="_blank" rel="noreferrer">Official information</a>
        </p>
      </section>

      <p className="help-note">
        This is not a government app. This is general information; follow 112 or a doctor. Scheme rules can change.
      </p>
      {standalone && <a href="/home" className="help-btn">← Open the app</a>}
    </div>
  );
}
