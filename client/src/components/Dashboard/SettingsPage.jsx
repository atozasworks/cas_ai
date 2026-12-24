import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { FiGlobe, FiUser, FiShield, FiBell, FiSun, FiMoon, FiVolume2, FiPhoneCall, FiTrash2, FiAlertOctagon, FiAward, FiAlertTriangle } from 'react-icons/fi';
import { useSocket } from '../../context/SocketContext';
import { MAX_EMERGENCY_CONTACTS } from '../../utils/emergency';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import LanguageSelect from '../Common/LanguageSelect';
import LegalLinks from '../Common/LegalLinks';
import './SettingsPage.css';

/** Number, name and purpose of a section, so each one is recognised at a glance. */
function SectionHead({ step, icon, title, hint, children }) {
  return (
    <div className="settings-head">
      <span className="settings-head__step" aria-hidden>{step}</span>
      <div className="settings-head__text">
        <h3>{icon} {title}</h3>
        <p>{hint}</p>
      </div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { user, updatePreferences, updateProfile, addEmergencyContact, removeEmergencyContact } = useAuth();
  const { testCrashAlert, testAmbulanceAlert, testBreakReminder } = useSocket();
  const contacts = user?.emergencyContacts || [];
  const [contactForm, setContactForm] = useState({ name: '', phone: '', relationship: '' });
  const [contactBusy, setContactBusy] = useState(false);

  const handleAddContact = async (e) => {
    e.preventDefault();
    const name = contactForm.name.trim();
    const phone = contactForm.phone.trim();
    const relationship = contactForm.relationship.trim();

    if (name.length < 2) {
      toast.error('Enter the contact\'s name');
      return;
    }
    if (!/^\+?[\d\s-]{7,15}$/.test(phone)) {
      toast.error('Enter a valid phone number');
      return;
    }

    setContactBusy(true);
    try {
      await addEmergencyContact(relationship ? { name, phone, relationship } : { name, phone });
      setContactForm({ name: '', phone: '', relationship: '' });
      toast.success('Emergency contact added');
    } catch (err) {
      toast.error(err?.message || 'Failed to add contact');
    } finally {
      setContactBusy(false);
    }
  };

  const handleRemoveContact = async (phone) => {
    setContactBusy(true);
    try {
      await removeEmergencyContact(phone);
      toast.success('Emergency contact removed');
    } catch (err) {
      toast.error(err?.message || 'Failed to remove contact');
    } finally {
      setContactBusy(false);
    }
  };

  const handleTestCrashAlert = () => {
    if (!testCrashAlert()) toast.error('Not connected to the server. Try again in a moment.');
  };
  const { theme, toggleTheme } = useTheme();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [profileSubmitting, setProfileSubmitting] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [prefs, setPrefs] = useState(user?.preferences || {
    alertSound: true, voiceAlerts: true, darkMode: false, alertSensitivity: 'medium',
  });

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      email: user?.email || '',
    });
    setPrefs(user?.preferences || {
      alertSound: true, voiceAlerts: true, darkMode: false, alertSensitivity: 'medium',
    });
  }, [user]);

  const handleSave = async () => {
    try {
      setSavingPreferences(true);
      await updatePreferences(prefs);
      toast.success('Preferences saved');
    } catch (err) {
      toast.error(err?.message || 'Failed to save preferences');
    } finally {
      setSavingPreferences(false);
    }
  };

  const toggle = (key) => setPrefs((p) => ({ ...p, [key]: !p[key] }));

  const handleProfileSave = async () => {
    const name = profileForm.name.trim();
    const email = profileForm.email.trim();

    if (name.length < 2) {
      toast.error('Name must be at least 2 characters');
      return;
    }
    if (!email) {
      toast.error('Email is required');
      return;
    }

    setProfileSubmitting(true);
    try {
      await updateProfile({ name, email });
      toast.success('Profile updated');
      setIsEditingProfile(false);
    } catch (err) {
      toast.error(err?.message || 'Failed to update profile');
    } finally {
      setProfileSubmitting(false);
    }
  };

  const handleProfileCancel = () => {
    setProfileForm({
      name: user?.name || '',
      email: user?.email || '',
    });
    setIsEditingProfile(false);
  };

  return (
    <div className="settings-page settings-page--wide mobile-page-padding mobile-main mobile-settings-page">
      <header className="settings-page__header">
        <h2 className="settings-page__title">Settings</h2>
        <p className="settings-page__subtitle">Go through the sections from 1 to 6.</p>
      </header>

      <div className="settings-col">
        <section className="settings-panel card is-blue">
          <SectionHead step={1} icon={<FiUser />} title="Profile" hint="Your name and email. Press Edit to change them.">
            {!isEditingProfile ? (
              <button
                type="button"
                onClick={() => setIsEditingProfile(true)}
                className="settings-btn settings-btn--ghost"
              >
                Edit
              </button>
            ) : (
              <div className="settings-btn-group">
                <button
                  type="button"
                  onClick={handleProfileSave}
                  disabled={profileSubmitting}
                  className="settings-btn settings-btn--primary"
                >
                  {profileSubmitting ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={handleProfileCancel}
                  disabled={profileSubmitting}
                  className="settings-btn settings-btn--ghost"
                >
                  Cancel
                </button>
              </div>
            )}
          </SectionHead>

          <div className="settings-info-list">
            <div className="settings-info-row">
              <span className="settings-label">Name</span>
              <div className="settings-value-wrap">
                {isEditingProfile ? (
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="settings-input"
                  />
                ) : (
                  <span className="settings-value">{user?.name}</span>
                )}
              </div>
            </div>

            <div className="settings-info-row">
              <span className="settings-label">Email</span>
              <div className="settings-value-wrap">
                {isEditingProfile ? (
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))}
                    className="settings-input"
                  />
                ) : (
                  <span className="settings-value">{user?.email}</span>
                )}
              </div>
            </div>

            <div className="settings-info-row">
              <span className="settings-label">Role</span>
              <span className="settings-value settings-role-badge">{user?.role}</span>
            </div>
          </div>
        </section>

        <section className="settings-panel card is-red">
          <SectionHead step={2} icon={<FiPhoneCall />} title="Emergency Contacts" hint="Who should be told if you have an accident? Add family names and numbers." />
          <p className="settings-item__description settings-contacts__intro">
            If a crash is detected and you do not respond, the crash screen shows one-tap
            buttons to message these people with your location. Add up to {MAX_EMERGENCY_CONTACTS}.
          </p>

          {contacts.length === 0 ? (
            <p className="settings-contacts__empty">No emergency contacts yet.</p>
          ) : (
            <ul className="settings-contacts__list">
              {contacts.map((c) => (
                <li key={c.phone} className="settings-contacts__row">
                  <div className="settings-contacts__who">
                    <span className="settings-value">{c.name}</span>
                    <span className="settings-item__description">
                      {c.phone}{c.relationship && c.relationship !== 'other' ? ` · ${c.relationship}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveContact(c.phone)}
                    disabled={contactBusy}
                    className="settings-btn settings-btn--ghost"
                    aria-label={`Remove ${c.name}`}
                  >
                    <FiTrash2 /> Remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          {contacts.length < MAX_EMERGENCY_CONTACTS && (
            <form onSubmit={handleAddContact} className="settings-contacts__form">
              <input
                type="text"
                placeholder="Name"
                aria-label="Contact name"
                value={contactForm.name}
                onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                className="settings-input"
              />
              <input
                type="tel"
                placeholder="Phone (e.g. +91 98765 43210)"
                aria-label="Contact phone"
                value={contactForm.phone}
                onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                className="settings-input"
              />
              <input
                type="text"
                placeholder="Relationship (optional)"
                aria-label="Relationship"
                value={contactForm.relationship}
                onChange={(e) => setContactForm((p) => ({ ...p, relationship: e.target.value }))}
                className="settings-input"
              />
              <button type="submit" disabled={contactBusy} className="settings-btn settings-btn--primary">
                {contactBusy ? 'Saving...' : 'Add Contact'}
              </button>
            </form>
          )}
        </section>
      </div>

      <div className="settings-col">
        <section className="settings-panel card is-amber">
          <SectionHead step={3} icon={<FiBell />} title="Alert Preferences" hint="Choose how you are warned. Then press Save below." />

          <div className="settings-item">
            <div className="settings-item__content">
              <div className="settings-item__title"><FiVolume2 /> Alert Sound</div>
              <div className="settings-item__description">Play audio when risk detected</div>
            </div>
            <button
              type="button"
              onClick={() => toggle('alertSound')}
              className={`settings-toggle ${prefs.alertSound ? 'is-on' : ''}`}
              aria-pressed={prefs.alertSound}
              aria-label="Toggle alert sound"
            >
              <span className="settings-toggle__dot" />
            </button>
          </div>

          <div className="settings-item">
            <div className="settings-item__content">
              <div className="settings-item__title"><FiVolume2 /> Voice Alerts</div>
              <div className="settings-item__description">Spoken warnings for high-risk events</div>
            </div>
            <button
              type="button"
              onClick={() => toggle('voiceAlerts')}
              className={`settings-toggle ${prefs.voiceAlerts ? 'is-on' : ''}`}
              aria-pressed={prefs.voiceAlerts}
              aria-label="Toggle voice alerts"
            >
              <span className="settings-toggle__dot" />
            </button>
          </div>

          <div className="settings-item">
            <div className="settings-item__content">
              <div className="settings-item__title">
                {theme === 'dark'
                  ? <FiMoon style={{ color: '#818cf8', filter: 'drop-shadow(0 0 5px rgba(129, 140, 248, 0.45))' }} />
                  : <FiSun style={{ color: '#f59e0b', filter: 'drop-shadow(0 0 5px rgba(245, 158, 11, 0.5))' }} />}
                {' '}Dark Mode
              </div>
              <div className="settings-item__description">Toggle dark/light theme</div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className={`settings-toggle ${theme === 'dark' ? 'is-on' : ''}`}
              aria-pressed={theme === 'dark'}
              aria-label="Toggle dark mode"
            >
              <span className="settings-toggle__dot" />
            </button>
          </div>

          <div className="settings-item settings-item--select">
            <div className="settings-item__content">
              <div className="settings-item__title"><FiGlobe /> App Language</div>
              <div className="settings-item__description">
                Language of everything on the screen. It changes at once and is remembered on this phone.
                The translation is automatic and can have mistakes.
              </div>
            </div>
            <LanguageSelect />
          </div>

          <div className="settings-item settings-item--select">
            <div className="settings-item__content">
              <div className="settings-item__title"><FiVolume2 /> Voice Language</div>
              <div className="settings-item__description">
                Language for speed limit, road hazard, school, hospital and accident-prone zone warnings. Kannada needs a Kannada voice on
                your phone; otherwise English is spoken. The black spot list is not complete,
                so drive carefully everywhere.
              </div>
            </div>
            <select
              value={prefs.voiceLanguage || 'en'}
              onChange={(e) => setPrefs({ ...prefs, voiceLanguage: e.target.value })}
              className="settings-select"
              aria-label="Voice alert language"
            >
              <option value="en">English</option>
              <option value="kn">Kannada</option>
            </select>
          </div>

          <div className="settings-item settings-item--select">
            <div className="settings-item__content">
              <div className="settings-item__title"><FiShield /> Sensitivity</div>
              <div className="settings-item__description">Controls warning threshold</div>
            </div>
            <select
              value={prefs.alertSensitivity}
              onChange={(e) => setPrefs({ ...prefs, alertSensitivity: e.target.value })}
              className="settings-select"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </section>

        <button
          type="button"
          onClick={handleSave}
          className="settings-save-btn"
          disabled={savingPreferences}
        >
          {savingPreferences ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>

      <div className="settings-col">
        <section className="settings-panel card is-purple">
          <SectionHead step={4} icon={<FiAlertOctagon />} title="Test Alerts" hint="Press Run Test to see what a warning looks like. Nobody gets a message." />

          <div className="settings-item">
            <div className="settings-item__content">
              <div className="settings-item__title"><FiAlertOctagon /> Crash Alert</div>
              <div className="settings-item__description">
                Shows the crash screen as a drill. Nothing is recorded and nobody is contacted.
              </div>
            </div>
            <button type="button" onClick={handleTestCrashAlert} className="settings-btn settings-btn--ghost">
              Run Test
            </button>
          </div>

          <div className="settings-item">
            <div className="settings-item__content">
              <div className="settings-item__title"><FiAlertOctagon /> Ambulance Alert</div>
              <div className="settings-item__description">
                Shows it on this phone only; nobody else is told.
              </div>
            </div>
            <button type="button" onClick={testAmbulanceAlert} className="settings-btn settings-btn--ghost">
              Run Test
            </button>
          </div>

          <div className="settings-item">
            <div className="settings-item__content">
              <div className="settings-item__title"><FiAlertOctagon /> Break Reminder</div>
              <div className="settings-item__description">
                While driving it comes after 2 hours without a break, or after 1 hour between midnight and 5 am.
              </div>
            </div>
            <button type="button" onClick={testBreakReminder} className="settings-btn settings-btn--ghost">
              Run Test
            </button>
          </div>
        </section>

        <section className="settings-panel card is-green">
          <SectionHead step={5} icon={<FiAward />} title="My Safety Score" hint="See how safely you drive, and share it.">
            <Link to="/my-score" className="settings-btn settings-btn--primary">Open</Link>
          </SectionHead>
        </section>

        <section className="settings-panel card is-orange">
          <SectionHead step={6} icon={<FiAlertTriangle />} title="Report a danger" hint="Tell others about potholes, cattle, water, or places with many accidents.">
            <Link to="/black-spots" className="settings-btn settings-btn--primary">Report</Link>
          </SectionHead>
        </section>
      </div>

      <LegalLinks className="settings-page__legal" />
    </div>
  );
}
