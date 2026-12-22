import React from 'react';
import { Link } from 'react-router-dom';
import { FiAlertTriangle, FiArrowLeft, FiShield } from 'react-icons/fi';
import { AtozasPlansList } from '../../atozas/atozasPlansReact';
import { usePlan, ATOZAS_APP_ID, PLANS_ACCENT } from '../../context/PlanContext';
import { useSocket } from '../../context/SocketContext';
import '../Dashboard/SettingsPage.css';

/*
 * The price list of UcasaApp, the same one atozasindia.in shows. A plan button goes to the checkout
 * on atozasindia.in and comes back here; no payment is taken inside the app.
 */
export default function PlansPage() {
  const plan = usePlan();
  const { activeVehicleId } = useSocket();

  return (
    <div className="settings-page mobile-page-padding mobile-main" style={{ maxWidth: 1100 }}>
      <header className="settings-page__header">
        <Link to="/home" style={styles.back}><FiArrowLeft /> Back</Link>
        <h2 className="settings-page__title">Plans</h2>
        <p className="settings-page__subtitle">
          {plan.signedIn ? `Your plan: ${plan.planName || plan.tierLabel}. ` : ''}
          Payment is completed on atozasindia.in, then you come back here.
        </p>
      </header>

      <div style={styles.note}>
        <FiShield style={styles.noteIcon} />
        <span>
          Live collision warnings, zone alerts and crash detection are free on every plan and are never
          switched off. Plans add more vehicles, more AI assistant questions, full history and detailed analytics.
        </span>
      </div>

      {activeVehicleId && (
        <div style={{ ...styles.note, ...styles.warn }}>
          <FiAlertTriangle style={styles.noteIcon} />
          <span>
            Live tracking is on. Choosing a plan opens the checkout and leaves this app, which stops
            tracking until you start it again. Please buy when you are parked.
          </span>
        </div>
      )}

      <section className="settings-panel card">
        <AtozasPlansList
          app={ATOZAS_APP_ID}
          tier={plan.signedIn ? plan.tier : undefined}
          planCode={plan.planCode || undefined}
          accent={PLANS_ACCENT}
          issuer={plan.me?.issuer}
        />
      </section>
    </div>
  );
}

const styles = {
  back: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)',
  },
  note: {
    display: 'flex', alignItems: 'flex-start', gap: 10,
    padding: '12px 14px', borderRadius: 12, fontSize: 13.5, lineHeight: 1.5,
    color: 'var(--text-primary)',
    background: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)',
  },
  warn: {
    background: 'rgba(234, 179, 8, 0.12)', border: '1px solid rgba(234, 179, 8, 0.35)',
  },
  noteIcon: { flexShrink: 0, marginTop: 3 },
};
