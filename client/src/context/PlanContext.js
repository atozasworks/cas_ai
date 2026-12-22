import React, { createContext, useContext, useEffect, useRef } from 'react';
import api from '../services/api';
import { useAtozasPlan, showUpgrade } from '../atozas/atozasPlansReact';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';

/*
 * ATOZAS plans: the plan of the signed-in person and what it unlocks (GET /billing/me).
 * The browser only shows locks and "x of y left"; the server decides.
 *
 * SAFETY: plans never touch live tracking. While a vehicle is being tracked no upgrade dialog is
 * opened (it would cover collision warnings); the screen that was refused shows the message itself.
 * Links to the plans page inside the app use the router, because a full page load stops tracking.
 */
export const ATOZAS_APP_ID = 'ucasaapp';
export const PLANS_URL = '/plans';
export const PLANS_ACCENT = '#3b82f6';

const PlanContext = createContext(null);

// The app's own axios client: sends the token and knows the API address. Works signed out too.
const fetchMe = (fresh) => api.get('/billing/me', { params: fresh ? { fresh: 1 } : undefined });

export function PlanProvider({ children }) {
  const { user } = useAuth();
  const { activeVehicleId } = useSocket();
  const plan = useAtozasPlan(fetchMe, [user?._id || user?.id || null]);

  const trackingRef = useRef(false);
  trackingRef.current = Boolean(activeVehicleId);
  const refreshRef = useRef(plan.refresh);
  refreshRef.current = plan.refresh;

  // A refused feature (HTTP 402, code ATOZAS_PLAN) opens the upgrade dialog, except while driving.
  useEffect(() => {
    const id = api.interceptors.response.use(undefined, (error) => {
      try {
        if (error?.code === 'ATOZAS_PLAN') {
          refreshRef.current();
          if (!trackingRef.current) {
            showUpgrade(error, { app: ATOZAS_APP_ID, plansUrl: PLANS_URL, accent: PLANS_ACCENT });
          }
        }
      } catch (_) {
        // The dialog is only a hint: the request still ends the way the server answered it.
      }
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(id);
  }, []);

  return <PlanContext.Provider value={plan}>{children}</PlanContext.Provider>;
}

// Outside the provider nothing is locked and nothing is shown: a screen never fails because of plans.
const NO_PLAN = {
  loading: false, me: null, signedIn: false, tier: 'free', tierLabel: 'Free', planCode: null, planName: null,
  paid: false, enforce: false, features: {},
  refresh: () => Promise.resolve(null),
  has: () => true, locked: () => false, left: () => null, limit: () => null, minTierLabel: () => null,
};

export const usePlan = () => useContext(PlanContext) || NO_PLAN;
