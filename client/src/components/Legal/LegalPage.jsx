import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiShield } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { getLegalDocument } from '../../services/api';
import LanguageSelect from '../Common/LanguageSelect';
import LegalDocument from './LegalDocument';
import { LEGAL_DEFAULTS, LEGAL_TYPES } from './legalDefaults';

const COPY_KEY = (type) => `cas_legal_${type}`;

/** The last published text this browser saw, for when the server cannot be reached. */
function savedCopy(type) {
  try {
    const copy = JSON.parse(localStorage.getItem(COPY_KEY(type)) || 'null');
    return copy && typeof copy.content === 'string' && typeof copy.title === 'string' ? copy : null;
  } catch {
    return null;
  }
}

function keepCopy(type, document) {
  try {
    if (document) localStorage.setItem(COPY_KEY(type), JSON.stringify(document));
    else localStorage.removeItem(COPY_KEY(type));
  } catch {
    // Storage full or blocked: the page still works, only without the offline copy.
  }
}

const asPage = (document) => ({
  title: document.title,
  intro: document.intro,
  content: document.content,
  updatedAt: document.publishedAt || document.updatedAt,
});

/**
 * The Privacy Policy and the Terms & Conditions. Open to everyone: no login is needed to read them.
 *
 * The text is what an admin published last (Admin Panel > Legal & Policies). It is asked from the
 * server every time the page is opened or comes back into view, so a newly published text is seen
 * at once. Until something is published, the text built into the app is shown.
 */
export default function LegalPage({ doc = 'privacy' }) {
  const type = LEGAL_TYPES.includes(doc) ? doc : 'privacy';
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  useTheme(); // a guest who opens this page directly still gets the theme they chose
  const [page, setPage] = useState(null); // null while the first answer is on its way

  useEffect(() => {
    let current = true;
    setPage(null);
    window.scrollTo(0, 0);

    const load = () => getLegalDocument(type)
      .then((data) => {
        if (!current) return;
        keepCopy(type, data.document);
        setPage(asPage(data.document || LEGAL_DEFAULTS[type]));
      })
      .catch(() => {
        // Offline or the server is down: what was published last, or else the built-in text.
        if (current) setPage((shown) => shown || asPage(savedCopy(type) || LEGAL_DEFAULTS[type]));
      });

    load();
    // A very slow connection: do not keep the reader waiting, show what we have meanwhile.
    const waited = setTimeout(() => {
      if (current) setPage((shown) => shown || asPage(savedCopy(type) || LEGAL_DEFAULTS[type]));
    }, 4000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      current = false;
      clearTimeout(waited);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [type]);

  // Opened from inside the app: back to that page. Opened directly: to the home page.
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/home'));

  return (
    <div className={`legal-page${isAuthenticated ? ' legal-page--app mobile-main' : ''}`}>
      {!isAuthenticated && (
        <header className="legal-page__top">
          <Link to="/home" className="legal-page__brand">
            <FiShield aria-hidden="true" />
            <span translate="no">UCASAAPP</span>
          </Link>
          <LanguageSelect compact />
        </header>
      )}

      <main className="legal-page__main">
        <button type="button" className="legal-page__back" onClick={goBack}>
          <FiArrowLeft aria-hidden="true" />
          <span>Back</span>
        </button>

        <nav className="legal-page__tabs" aria-label="Legal documents">
          {LEGAL_TYPES.map((key) => (
            <Link
              key={key}
              to={LEGAL_DEFAULTS[key].path}
              replace
              className={`legal-page__tab${key === type ? ' is-active' : ''}`}
              aria-current={key === type ? 'page' : undefined}
            >
              {LEGAL_DEFAULTS[key].title}
            </Link>
          ))}
        </nav>

        {page
          ? <LegalDocument {...page} />
          : <div className="legal-page__card legal-page__loading" role="status" aria-label="Loading"><div className="spinner" /></div>}
      </main>
    </div>
  );
}
