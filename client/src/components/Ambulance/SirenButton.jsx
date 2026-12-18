import React from 'react';
import { useSiren } from '../../hooks/useSiren';

/** For an ambulance driver: asks the drivers ahead to give way. Nothing for other vehicles. */
export default function SirenButton() {
  const { approval, sirenOn, warned, offline, toggle } = useSiren();

  if (!approval) return null;
  if (approval !== 'approved') {
    return (
      <div className="siren is-waiting" role="status">
        🚑 {approval === 'rejected'
          ? 'Admin ಈ ambulance ಅನ್ನು ಒಪ್ಪಿಲ್ಲ · Not approved by the admin'
          : 'Admin ಒಪ್ಪಿಗೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ · Waiting for admin approval'}
      </div>
    );
  }
  let note = 'Patient ಇದ್ದಾಗ ಮಾತ್ರ · Only in an emergency';
  if (offline) note = 'ಸಂಪರ್ಕ ಇಲ್ಲ, ಚಾಲಕರಿಗೆ ತಿಳಿಯುತ್ತಿಲ್ಲ · No connection, drivers are not warned';
  else if (sirenOn) note = `ಮುಂದಿರುವ ${warned} ಚಾಲಕರಿಗೆ ತಿಳಿಸಿದೆ · ${warned} drivers ahead warned`;
  return (
    <button type="button" onClick={toggle} aria-pressed={sirenOn} className={`siren${sirenOn ? ' is-on' : ''}`}>
      {sirenOn ? '🚨 ದಾರಿ ಕೇಳುತ್ತಿದೆ · ನಿಲ್ಲಿಸಿ (Stop)' : '🚑 ದಾರಿ ಕೇಳಿ · Ask to give way'}
      <small>{note}</small>
    </button>
  );
}
