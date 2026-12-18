import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authAPI } from '../services/api';
import { getRuntimeConfig, loadRuntimeConfig, clearAtozasOptOut, markAtozasOptOut, maybeAtozasSilentCheck } from '../services/runtimeConfig';

const AuthContext = createContext(null);

/** Waiting times before the login is checked again after the network or server failed. */
const RECHECK_MS = [5000, 15000, 30000, 60000];

function savedUser() {
  try {
    const user = JSON.parse(localStorage.getItem('cas_user'));
    return user && typeof user === 'object' ? user : null;
  } catch {
    return null;
  }
}

function tokenFromHash() {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const token = params.get('token');
  if (!token) return null;
  localStorage.setItem('cas_token', token);
  localStorage.removeItem('cas_user'); // may be another person's
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return token;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => tokenFromHash() || localStorage.getItem('cas_token'));
  const [loading, setLoading] = useState(true);
  const [unchecked, setUnchecked] = useState(false); // the server could not be asked yet
  const skipNextLoadUserRef = useRef(false);

  const applyAuthSession = (data) => {
    if (!data?.token || !data?.user) return false;
    clearAtozasOptOut();
    localStorage.setItem('cas_token', data.token);
    localStorage.setItem('cas_user', JSON.stringify(data.user));
    skipNextLoadUserRef.current = true;
    setUser(data.user);
    setToken(data.token);
    return true;
  };

  const loadUser = useCallback(async () => {
    await loadRuntimeConfig().catch(() => {});
    if (!token) {
      if (getRuntimeConfig().atozasSsoEnabled) {
        try {
          const data = await authAPI.getAtozasMe();
          if (data?.authenticated !== false && applyAuthSession(data)) {
            setLoading(false);
            return;
          }
          // Signed in on the AtoZ homepage or another AtoZ app? Sign in here too, with no click.
          if (maybeAtozasSilentCheck(data)) return;
        } catch {
          // No ATOZAS session — continue as logged out.
        }
      }
      setLoading(false);
      return;
    }
    // Google auth already set user — skip redundant /me round-trip
    if (skipNextLoadUserRef.current) {
      skipNextLoadUserRef.current = false;
      setLoading(false);
      return;
    }
    try {
      const data = await authAPI.getMe();
      localStorage.setItem('cas_user', JSON.stringify(data.user));
      setUser(data.user);
    } catch {
      if (localStorage.getItem('cas_token')) {
        // No network or a busy server does not end a login. Only the server's 401 does; api.js then removes the token.
        setUser(savedUser());
        setUnchecked(true);
      } else {
        setToken(null);
        setUser(null);
      }
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    if (!unchecked || !token) return undefined;
    let timer;
    let tries = 0;
    let stopped = false;
    const check = async () => {
      clearTimeout(timer);
      try {
        const data = await authAPI.getMe();
        if (stopped) return;
        localStorage.setItem('cas_user', JSON.stringify(data.user));
        setUser(data.user);
        setUnchecked(false);
      } catch {
        if (!stopped) plan();
      }
    };
    const plan = () => {
      clearTimeout(timer);
      timer = setTimeout(check, RECHECK_MS[Math.min(tries, RECHECK_MS.length - 1)]);
      tries += 1;
    };
    plan();
    window.addEventListener('online', check);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('online', check);
    };
  }, [unchecked, token]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const requestOtp = async (email, purpose = 'login') => authAPI.requestOtp({ email, purpose });

  const verifySignupOtp = async (email, otp) => authAPI.verifySignupOtp({ email, otp });

  const login = async (email, otp) => {
    const data = await authAPI.login({ email, otp });
    localStorage.setItem('cas_token', data.token);
    localStorage.setItem('cas_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const register = async (name, email, phone, otp) => {
    const data = await authAPI.registerWithOtp({ name, email, phone, otp });
    localStorage.setItem('cas_token', data.token);
    localStorage.setItem('cas_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem('cas_show_welcome_splash', '1');
    }
    return data;
  };

  const googleAuth = async (credential) => {
    const data = await authAPI.googleAuth({ credential });
    localStorage.setItem('cas_token', data.token);
    localStorage.setItem('cas_user', JSON.stringify(data.user));
    skipNextLoadUserRef.current = true;
    setUser(data.user);
    setToken(data.token);
    return data;
  };

  const logout = async () => {
    markAtozasOptOut(); // stay signed out here even while signed in at ATOZAS
    if (getRuntimeConfig().atozasSsoEnabled) {
      try {
        await authAPI.atozasLogout();
      } catch {
        // Local logout still proceeds if the ATOZAS session is already gone.
      }
    }
    localStorage.removeItem('cas_token');
    localStorage.removeItem('cas_user');
    setToken(null);
    setUser(null);
  };

  const updatePreferences = async (prefs) => {
    const data = await authAPI.updatePreferences(prefs);
    setUser((prev) => {
      const nextUser = { ...prev, preferences: data.preferences };
      localStorage.setItem('cas_user', JSON.stringify(nextUser));
      return nextUser;
    });
  };

  const applyEmergencyContacts = (emergencyContacts) => {
    setUser((prev) => {
      const nextUser = { ...prev, emergencyContacts };
      localStorage.setItem('cas_user', JSON.stringify(nextUser));
      return nextUser;
    });
  };

  const addEmergencyContact = async (contact) => {
    const data = await authAPI.addEmergencyContact(contact);
    applyEmergencyContacts(data.emergencyContacts || []);
  };

  const removeEmergencyContact = async (phone) => {
    const data = await authAPI.removeEmergencyContact(phone);
    applyEmergencyContacts(data.emergencyContacts || []);
  };

  const updateProfile = async (profile) => {
    const data = await authAPI.updateProfile(profile);
    setUser(data.user);
    localStorage.setItem('cas_user', JSON.stringify(data.user));
    return data.user;
  };

  return (
    <AuthContext.Provider value={{
      user, token, loading, login, register, logout, updatePreferences, updateProfile,
      requestOtp, verifySignupOtp, googleAuth,
      addEmergencyContact, removeEmergencyContact,
      isAuthenticated: !!user,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
