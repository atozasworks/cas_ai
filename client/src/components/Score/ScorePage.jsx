import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { analyticsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { BADGES, drawScoreCard, scoreColor } from './scoreCard';

const SAMPLE = { score: 92, km: 240, badges: ['first50', 'speed100', 'helper'], sample: true };
const FILE_NAME = 'ucasaapp-safety-score.png';

const PARTS = [
  { key: 'brakingScore', en: 'Braking' },
  { key: 'speedScore', en: 'Speed' },
  { key: 'turningScore', en: 'Turning' },
  { key: 'proximityScore', en: 'Distance to others' },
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
    }).catch(() => toast.error('The card could not be made'));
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
      toast('Picture saved. Attach it in WhatsApp.', { duration: 8000 });
      return;
    }
    try {
      await navigator.share({ files, text: `UCASAAPP · My safe driving · ${window.location.origin}` });
    } catch (err) {
      if (err.name !== 'AbortError') toast.error('Could not share. Save the picture and send it.');
    }
  };

  return (
    <div className="score-share">
      {picture && <img src={picture.url} alt="Safety score card" />}
      <label>
        <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} />
        {' '}Show my name
      </label>
      <button type="button" className="help-btn is-primary" onClick={share} disabled={!picture}>
        📤 Share (WhatsApp)
      </button>
      <button type="button" className="help-btn" onClick={download} disabled={!picture}>
        ⬇️ Save the picture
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
        <p>{data ? 'No connection. Try again later.' : 'Loading...'}</p>
      </div>
    );
  }

  const { overallScore: score, components, recentKm, minKm, badges } = data;
  const hasScore = score !== null;
  return (
    <div className="settings-page mobile-page-padding mobile-main">
      <header className="settings-page__header">
        <h2 className="settings-page__title">🏅 My Safety Score</h2>
        <p className="settings-page__subtitle">Your score, badges and sharing</p>
      </header>

      <section className="settings-panel card">
        {hasScore ? (
          <>
            <div className="score-value" style={{ color: scoreColor(score) }}>{score}<small> / 100</small></div>
            <p className="score-center">Last 30 days, {recentKm} km</p>
            {PARTS.map((p) => (
              <div key={p.key} className="score-part">
                <span>{p.en}</span><strong>{components[p.key]}</strong>
              </div>
            ))}
          </>
        ) : (
          <>
            <p className="score-center">
              <strong>Drive {minKm} km within 30 days to get a score</strong>
            </p>
            <progress className="score-progress" max={minKm} value={recentKm} />
            <p className="score-center">{recentKm} / {minKm} km</p>
            <Link to="/home" className="help-btn is-primary">Start tracking</Link>
          </>
        )}
      </section>

      <section className="settings-panel card">
        <h3 className="settings-section-title">Share</h3>
        {hasScore && (
          <ShareCard card={{ name: user?.name, score, km: recentKm, badges: badges.filter((b) => b.earned).map((b) => b.id) }} />
        )}
        {!hasScore && showSample && <ShareCard card={{ name: user?.name, ...SAMPLE }} />}
        {!hasScore && !showSample && (
          <button type="button" className="help-btn" onClick={() => setShowSample(true)}>
            👀 See a sample card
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
                <strong>{info.en}</strong>
                <small>{b.earned ? '✅ Earned' : <>{b.have} / {b.need} <i className="score-unit">{info.unit}</i></>}</small>
              </div>
            );
          })}
        </div>
      </section>

      <ul className="help-list ride__notes">
        <li>
          Only driving with Track on and the app open on the screen counts.
        </li>
        <li>
          Speeding counts only on roads whose speed limit is known.
        </li>
      </ul>
    </div>
  );
}
