/** How long someone has been driving without a break, and when to remind them. No I/O here. */

import { haversineMeters } from './helpers';

const MINUTE = 60 * 1000;

export const REST_MS = 15 * MINUTE;
export const DAY_LIMIT_MS = 120 * MINUTE;
export const NIGHT_LIMIT_MS = 60 * MINUTE;
export const REPEAT_MS = 30 * MINUTE;

/** Movement is judged over this time, so that GPS jitter and walking do not count as driving. */
const WINDOW_MS = 30 * 1000;
const MOVING_KMH = 8;
/** After a longer time without any position (phone off, other transport) the count starts again. */
const MAX_GAP_MS = 180 * MINUTE;
const MAX_INACCURACY_M = 100;

export const isNight = (now) => new Date(now).getHours() < 5;

/**
 * Take in one GPS position.
 * Short stops (signal, traffic) stay part of the drive; REST_MS without driving ends it.
 * @param {object|null} state  the previous result: { place, startedAt, movedAt, remindedAt }
 * @returns {object} the new state; the same object when nothing was learned
 */
export function trackDriving(state, position, now) {
  if (position.accuracy > MAX_INACCURACY_M) return state;
  const place = { latitude: position.latitude, longitude: position.longitude, at: now };
  // A time in the future means that the phone's clock was changed.
  if (!state || state.place.at > now) return { place, startedAt: 0, movedAt: 0, remindedAt: 0 };

  const gap = now - state.place.at;
  if (gap < WINDOW_MS) return state;
  const meters = haversineMeters(state.place.latitude, state.place.longitude, place.latitude, place.longitude);
  const moving = gap <= MAX_GAP_MS && (meters / gap) * 3600 >= MOVING_KMH;
  if (!moving) return { ...state, place };

  const rested = !state.startedAt || state.place.at - state.movedAt >= REST_MS;
  return {
    place,
    movedAt: now,
    startedAt: rested ? state.place.at : state.startedAt,
    remindedAt: rested ? 0 : state.remindedAt,
  };
}

/** Minutes driven without a break when a reminder is due now, otherwise null. */
export function breakDue(state, now) {
  if (!state?.startedAt || state.movedAt !== now) return null;
  const driven = now - state.startedAt;
  if (driven < (isNight(now) ? NIGHT_LIMIT_MS : DAY_LIMIT_MS)) return null;
  if (state.remindedAt && now - state.remindedAt < REPEAT_MS) return null;
  return Math.round(driven / MINUTE);
}
