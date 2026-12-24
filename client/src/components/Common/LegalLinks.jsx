import React from 'react';
import { Link } from 'react-router-dom';

/** Links to the two legal pages. The style (.legal-links-row) is in styles/global.css. */
export default function LegalLinks({ className = '' }) {
  return (
    <nav className={`legal-links-row ${className}`.trim()} aria-label="Legal">
      <Link to="/privacy">Privacy Policy</Link>
      <Link to="/terms">Terms &amp; Conditions</Link>
    </nav>
  );
}
