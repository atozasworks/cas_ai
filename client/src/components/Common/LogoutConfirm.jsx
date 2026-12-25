import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiLogOut } from 'react-icons/fi';
import './LogoutConfirm.css';

/** Asks "Logout?" before signing out. Used by the app header and the admin panel. */
export default function LogoutConfirm({ open, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus(); // Enter must not log out by accident
    const handleKey = (event) => {
      if (event.key === 'Escape') onCancelRef.current?.();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open]);

  if (!open) return null;

  // On <body>, so no header or sidebar can cover it.
  return createPortal(
    <div className="logout-confirm" onClick={onCancel}>
      <div
        className="logout-confirm__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-confirm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="logout-confirm__icon" aria-hidden="true">
          <FiLogOut />
        </div>
        <h2 id="logout-confirm-title" className="logout-confirm__title">Logout?</h2>
        <p className="logout-confirm__text">Are you sure you want to logout?</p>
        <div className="logout-confirm__actions">
          <button
            ref={cancelRef}
            type="button"
            className="logout-confirm__btn logout-confirm__btn--cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="logout-confirm__btn logout-confirm__btn--logout"
            onClick={onConfirm}
          >
            Logout
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
