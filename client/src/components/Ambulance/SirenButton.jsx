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
          ? 'Not approved by the admin'
          : 'Waiting for admin approval'}
      </div>
    );
  }
  let note = 'Only in an emergency';
  if (offline) note = 'No connection, drivers are not warned';
  else if (sirenOn) note = `${warned} drivers ahead warned`;
  return (
    <button type="button" onClick={toggle} aria-pressed={sirenOn} className={`siren${sirenOn ? ' is-on' : ''}`}>
      {sirenOn ? '🚨 Asking to give way · Stop' : '🚑 Ask to give way'}
      <small>{note}</small>
    </button>
  );
}
