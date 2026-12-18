import React from 'react';
import { FiGlobe } from 'react-icons/fi';
import { INDIAN_LANGUAGES, OTHER_LANGUAGES, setLanguage, useLanguage } from '../../i18n';
import './LanguageSelect.css';

const option = ({ code, name }) => <option key={code} value={code}>{name}</option>;

/** `compact` shows only the language code, for narrow headers. */
export default function LanguageSelect({ compact = false, className = '' }) {
  const language = useLanguage();
  return (
    <span className={`language-select ${compact ? 'is-compact' : ''} ${className}`.trim()}>
      <FiGlobe aria-hidden />
      {compact && <span translate="no" aria-hidden>{language.slice(0, 3).toUpperCase()}</span>}
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        aria-label="Language"
        title="Language"
        translate="no"
      >
        <optgroup label="India">{INDIAN_LANGUAGES.map(option)}</optgroup>
        <optgroup label="Other languages">{OTHER_LANGUAGES.map(option)}</optgroup>
      </select>
    </span>
  );
}
