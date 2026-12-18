import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { analyticsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { BADGES, drawScoreCard, scoreColor } from './scoreCard';

const SAMPLE = { score: 92, km: 240, badges: ['first50', 'speed100', 'helper'], sample: true };
const FILE_NAME = 'ucasaapp-safety-score.png';

const PARTS = [
  { key: 'brakingScore', kn: 'Brake ಹಾಕುವುದು', en: 'Braking' },
  { key: 'speedScore', kn: 'ವೇಗ', en: 'Speed' },
  { key: 'turningScore', kn: 'ತಿರುವು', en: 'Turning' },
  { key: 'proximityScore', kn: 'ಬೇರೆ ವಾಹನದಿಂದ ಅಂತರ', en: 'Distance to others' },
];

/** The picture exactly as it will be sent, with the buttons to send it. */
function ShareCard({ card }) {
  const [showName, setShowName] = useState(true);
  const [picture, setPicture] = useState(null); // { blob, url }
  const { name, ...rest } = card;
  const content = JSON.stringify({ ...rest, name: showName ? name : '' });

  // Drawn beforehand: phones open the share list only right after a tap.
  useEffect(() => {
    let url;
    let cancelled = false;
    drawScoreCard(JSON.parse(content)).then((blob) => {
      if (cancelled) return;
      url = URL.createObjectURL(blob);
      setPicture({ blob, url });
    }).catch(() => toast.error('Card ತಯಾರಾಗಲಿಲ್ಲ · The card could not be made'));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [content]);

  const download = () => {
    const a = document.createElement('a');
    a.href = picture.url;
    a.download = FILE_NAME;
    a.click();
  };

  const share = async () => {
    const files = [new File([picture.blob], FILE_NAME, { type: 'image/png' })];
    if (!navigator.canShare?.({ files })) {
      download();
      toast('ಚಿತ್ರ save ಆಯಿತು. WhatsApp ನಲ್ಲಿ ಅದನ್ನು ಸೇರಿಸಿ ಕಳುಹಿಸಿ · Picture saved. Attach it in WhatsApp.', { duration: 8000 });
      return;
    }
    try {
      await navigator.share({ files, text: `UCASAAPP · ಸುರಕ್ಷಿತ ಚಾಲನೆ · ${window.location.origin}` });
    } catch (err) {
      if (err.name !== 'AbortError') toast.error('ಹಂಚಲು ಆಗಲಿಲ್ಲ. ಚಿತ್ರವನ್ನು save ಮಾಡಿ ಕಳುಹಿಸಿ · Could not share. Save the picture and send it.');
    }
  };

  return (
    <div className="score-share">
      {picture && <img src={picture.url} alt="Safety score card" />}
      <label>
        <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} />
        {' '}ನನ್ನ ಹೆಸರು ತೋರಿಸಿ · Show my name
      </label>
      <button type="button" className="help-btn is-primary" onClick={share} disabled={!picture}>
        📤 ಹಂಚಿ (WhatsApp)<small>Share</small>
      </button>
      <button type="button" className="help-btn" onClick={download} disabled={!picture}>
        ⬇️ ಚಿತ್ರ save ಮಾಡಿ<small>Save the picture</small>
      </button>
    </div>
  );
}

/** My safety score, badges and the card to share. */
export default function ScorePage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [showSample, setShowSample] = useState(false);

  useEffect(() => {
    let cancelled = false;
    analyticsAPI.getDriverScore()
      .then(({ analytics }) => { if (!cancelled) setData(analytics); })
      .catch(() => { if (!cancelled) setData('failed'); });
    return () => { cancelled = true; };
  }, []);

  if (!data || data === 'failed') {
    return (
      <div className="settings-page mobile-page-padding mobile-main">
        <p>{data ? 'ಸಂಪರ್ಕ ಸಿಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ · No connection. Try again later.' : 'ತೆರೆಯುತ್ತಿದೆ · Loading...'}</p>
      </div>
    );
  }

  const { overallScore: score, components, recentKm, minKm, badges } = data;
  const hasScore = score !== null;
  return (
    <div className="settings-page mobile-page-padding mobile-main">
      <header className="settings-page__header">
        <h2 className="settings-page__title">🏅 ನನ್ನ Safety Score</h2>
        <p className="settings-page__subtitle">My safety score and badges</p>
      </header>

      <section className="settings-panel card">
        {hasScore ? (
          <>
            <div className="score-value" style={{ color: scoreColor(score) }}>{score}<small> / 100</small></div>
            <p className="score-center">ಕಳೆದ 30 ದಿನ, {recentKm} ಕಿ.ಮೀ. · Last 30 days, {recentKm} km</p>
            {PARTS.map((p) => (
              <div key={p.key} className="score-part">
                <span>{p.kn} · {p.en}</span><strong>{components[p.key]}</strong>
              </div>
            ))}
          </>
        ) : (
          <>
            <p className="score-center">
              <strong>Score ಬರಲು ಕಳೆದ 30 ದಿನಗಳಲ್ಲಿ {minKm} ಕಿ.ಮೀ. ಓಡಿಸಿ</strong>
              <br />Drive {minKm} km within 30 days to get a score
            </p>
            <progress className="score-progress" max={minKm} value={recentKm} />
            <p className="score-center">{recentKm} / {minKm} km</p>
            <Link to="/home" className="help-btn is-primary">Track ಆನ್ ಮಾಡಿ<small>Start tracking</small></Link>
          </>
        )}
      </section>

      <section className="settings-panel card">
        <h3 className="settings-section-title">ಹಂಚಿ · Share</h3>
        {hasScore && (
          <ShareCard card={{ name: user?.name, score, km: recentKm, badges: badges.filter((b) => b.earned).map((b) => b.id) }} />
        )}
        {!hasScore && showSample && <ShareCard card={{ name: user?.name, ...SAMPLE }} />}
        {!hasScore && !showSample && (
          <button type="button" className="help-btn" onClick={() => setShowSample(true)}>
            👀 ಮಾದರಿ card ನೋಡಿ<small>See a sample card</small>
          </button>
        )}
      </section>

      <section className="settings-panel card">
        <h3 className="settings-section-title">Badges</h3>
        <div className="score-badges">
          {badges.filter((b) => BADGES[b.id]).map((b) => {
            const info = BADGES[b.id];
            return (
              <div key={b.id} className={`score-badge${b.earned ? ' is-earned' : ''}`}>
                <span aria-hidden>{info.emoji}</span>
                <strong>{info.kn}</strong>
                <small>{info.en}</small>
                <small>{b.earned ? '✅ ಸಿಕ್ಕಿದೆ · Earned' : `${b.have} / ${b.need} ${info.unit}`}</small>
              </div>
            );
          })}
        </div>
      </section>

      <ul className="help-list ride__notes">
        <li>
          Track ಆನ್ ಇದ್ದು, app ಪರದೆಯಲ್ಲಿ ತೆರೆದಿದ್ದಾಗ ಓಡಿಸಿದ್ದು ಮಾತ್ರ ಲೆಕ್ಕ.
          <small>Only driving with Track on and the app open on the screen counts.</small>
        </li>
        <li>
          ವೇಗ ಮಿತಿ ಗೊತ್ತಿರುವ ರಸ್ತೆಗಳಲ್ಲಿ ಮಾತ್ರ ವೇಗದ ತಪ್ಪು ಎಣಿಸುತ್ತದೆ.
          <small>Speeding counts only on roads whose speed limit is known.</small>
        </li>
      </ul>
    </div>
  );
}
