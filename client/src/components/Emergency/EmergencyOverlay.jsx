import React, { useState, useEffect, useCallback, useRef } from 'react';
import { confirmSafe, reportEmergency } from '../../services/socket';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { useTrip } from '../../context/TripContext';
import FirstAidSteps from '../Help/FirstAidSteps';
import { FiAlertOctagon, FiPhoneCall, FiShield, FiMessageSquare } from 'react-icons/fi';
import {
  EMERGENCY_NUMBERS, buildEmergencyMessage, smsLink, whatsappLink, telLink,
} from '../../utils/emergency';

/** One loud alarm beep plus a vibration, so a dazed driver or a bystander notices the phone. */
function alarmPulse() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'square';
      osc.frequency.value = 1200;
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
      osc.onended = () => ctx.close().catch(() => {});
    }
  } catch (_) { /* audio blocked or unsupported */ }
  try {
    if (navigator.vibrate) navigator.vibrate(300);
  } catch (_) { /* vibration unsupported */ }
}

export default function EmergencyOverlay() {
  const { emergency, clearEmergency, activeVehicleId, lastPosition } = useSocket();
  const { user } = useAuth();
  const { setTripEmergency } = useTrip();
  const [countdown, setCountdown] = useState(30);
  const [escalated, setEscalated] = useState(false);
  const reportedRef = useRef(false);

  const isTest = Boolean(emergency?.test);
  const contacts = user?.emergencyContacts || [];
  const message = buildEmergencyMessage({ name: user?.name, position: lastPosition });

  // Record the emergency on the server (once). Skipped for a drill.
  const recordEmergency = useCallback((description) => {
    if (isTest || reportedRef.current) return;
    setTripEmergency(true); // the family page of a shared trip shows it too
    if (!activeVehicleId || !lastPosition) return;
    reportedRef.current = true;
    reportEmergency({
      incidentId: emergency?.incidentId || undefined,
      vehicleId: activeVehicleId,
      userId: lastPosition.userId,
      latitude: lastPosition.latitude,
      longitude: lastPosition.longitude,
      incidentType: 'crash_detected',
      description,
    });
  }, [isTest, activeVehicleId, lastPosition, emergency, setTripEmergency]);

  const recordRef = useRef(recordEmergency);
  recordRef.current = recordEmergency;

  const alertTimestamp = emergency?.timestamp;
  const alertSeconds = emergency?.countdownSeconds || 30;
  const hasEmergency = Boolean(emergency);

  // Countdown runs once per alert; GPS updates must not restart it.
  useEffect(() => {
    if (!hasEmergency) {
      setEscalated(false);
      setCountdown(30);
      reportedRef.current = false;
      return undefined;
    }

    setEscalated(false);
    reportedRef.current = false;
    let remaining = alertSeconds;
    setCountdown(remaining);
    alarmPulse();

    const interval = setInterval(() => {
      remaining -= 1;
      setCountdown(Math.max(remaining, 0));
      alarmPulse();
      if (remaining <= 0) {
        clearInterval(interval);
        setEscalated(true);
        recordRef.current('No safe confirmation within countdown');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [hasEmergency, alertTimestamp, alertSeconds]);

  const handleSafe = () => {
    if (emergency?.incidentId) confirmSafe(emergency.incidentId);
    if (!isTest) setTripEmergency(false);
    // A drill, or an incident already escalated, gets no 'resolved' echo: close locally.
    clearEmergency();
  };

  const handleCallEmergency = () => {
    recordEmergency('User called emergency services from the crash screen');
    window.location.href = telLink(EMERGENCY_NUMBERS.helpline);
  };

  if (!emergency) return null;

  return (
    <div style={styles.overlay} className="emergency-overlay-mobile" role="alertdialog" aria-modal="true" aria-labelledby="emergency-title">
      <div style={styles.content} className="emergency-content">
        {isTest && <div style={styles.testBadge}>TEST ONLY — NOT A REAL CRASH</div>}

        <div style={styles.iconPulse}>
          <FiAlertOctagon style={{ fontSize: 64, color: 'white' }} />
        </div>

        <h1 id="emergency-title" style={styles.title} className="emergency-title">
          {escalated ? 'NO RESPONSE' : 'CRASH DETECTED'}
        </h1>
        <p style={styles.severity}>
          Severity: <strong>{emergency.severity?.toUpperCase()}</strong>
        </p>
        <p style={styles.message}>
          {escalated
            ? 'If you are helping this person, call 112 or message their family below.'
            : emergency.message}
        </p>

        {!escalated && (
          <div style={styles.countdown}>
            <div style={styles.countdownCircle}>
              <span style={styles.countdownNumber}>{countdown}</span>
            </div>
            <p style={styles.countdownText}>
              Tap &quot;I AM SAFE&quot; if you are fine. Otherwise emergency options stay on screen.
            </p>
          </div>
        )}

        <div style={styles.buttons} className="emergency-buttons">
          <button type="button" onClick={handleSafe} style={styles.safeBtn}>
            <FiShield style={{ fontSize: 22 }} />
            I AM SAFE
          </button>
          <button type="button" onClick={handleCallEmergency} style={styles.emergencyBtn}>
            <FiPhoneCall style={{ fontSize: 20 }} />
            CALL {EMERGENCY_NUMBERS.helpline}
          </button>
        </div>

        {escalated && (
          <details style={styles.firstAid}>
            <summary style={styles.firstAidTitle}>🚑 ಸಹಾಯ ಮಾಡುತ್ತಿದ್ದೀರಾ? First-aid ಹಂತಗಳು · First-aid steps</summary>
            <FirstAidSteps />
          </details>
        )}

        <div style={styles.contacts}>
          <div style={styles.contactsTitle}>
            <FiMessageSquare /> Message emergency contacts
          </div>
          {contacts.length === 0 ? (
            <p style={styles.countdownText}>
              No emergency contacts saved. Add them in Settings → Emergency Contacts.
            </p>
          ) : (
            contacts.map((c) => (
              <div key={c.phone} style={styles.contactRow}>
                <span style={styles.contactName}>{c.name}</span>
                <a href={smsLink(c.phone, message)} style={styles.contactBtn}>SMS</a>
                <a
                  href={whatsappLink(c.phone, message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={styles.contactBtn}
                >
                  WhatsApp
                </a>
                <a href={telLink(c.phone)} style={styles.contactBtn}>Call</a>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 10000,
    background: 'rgba(127, 29, 29, 0.95)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    animation: 'emergencyFlash 1.5s ease infinite',
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
    padding: 24,
    maxWidth: 420,
    width: '100%',
    maxHeight: '100vh',
    overflowY: 'auto',
    textAlign: 'center',
  },
  testBadge: {
    padding: '6px 12px',
    borderRadius: 8,
    background: '#facc15',
    color: '#1f2937',
    fontSize: 13,
    fontWeight: 800,
    letterSpacing: 1,
  },
  firstAid: {
    width: '100%',
    padding: 14,
    borderRadius: 12,
    background: 'var(--bg-secondary)',
    color: 'var(--text-primary)',
    textAlign: 'left',
  },
  firstAidTitle: {
    fontWeight: 800,
    cursor: 'pointer',
  },
  contacts: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    width: '100%',
  },
  contactsTitle: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    fontSize: 13,
    fontWeight: 700,
    color: 'rgba(255,255,255,0.85)',
  },
  contactRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 10px',
    borderRadius: 10,
    background: 'rgba(255,255,255,0.12)',
  },
  contactName: {
    flex: 1,
    minWidth: 0,
    textAlign: 'left',
    fontSize: 14,
    fontWeight: 700,
    color: 'white',
    overflowWrap: 'anywhere',
  },
  contactBtn: {
    padding: '8px 10px',
    borderRadius: 8,
    background: 'white',
    color: '#7f1d1d',
    fontSize: 13,
    fontWeight: 800,
    textDecoration: 'none',
  },
  iconPulse: {
    width: 100,
    height: 100,
    borderRadius: '50%',
    background: 'rgba(239, 68, 68, 0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    animation: 'pulse 1s ease infinite',
  },
  title: {
    fontSize: 32,
    fontWeight: 900,
    color: 'white',
    letterSpacing: 3,
  },
  severity: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
  },
  message: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  countdown: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    margin: '8px 0',
  },
  countdownCircle: {
    width: 80,
    height: 80,
    borderRadius: '50%',
    border: '4px solid rgba(255,255,255,0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownNumber: {
    fontSize: 36,
    fontWeight: 900,
    color: 'white',
  },
  countdownText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    maxWidth: 250,
  },
  buttons: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    width: '100%',
    marginTop: 8,
  },
  safeBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
    padding: '16px 0',
    fontSize: 18,
    fontWeight: 800,
    borderRadius: 12,
    background: '#22c55e',
    color: 'white',
    border: 'none',
    letterSpacing: 2,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  emergencyBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    padding: '12px 0',
    fontSize: 14,
    fontWeight: 700,
    borderRadius: 10,
    background: 'rgba(255,255,255,0.15)',
    color: 'white',
    border: '1px solid rgba(255,255,255,0.3)',
    cursor: 'pointer',
  },
};
