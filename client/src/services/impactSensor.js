/**
 * Reads the phone's motion sensor and reports strong impacts, in g
 * (1 g = gravity). Used for crash detection while tracking.
 *
 * The browser only delivers motion events while the page is open and
 * visible, and on iPhone only after the user grants permission.
 */

const GRAVITY = 9.80665;
/** Impacts weaker than this are never reported (walking, potholes, handling the phone). */
const REPORT_FROM_G = 2;

let listener = null;

function magnitude(v) {
  if (!v || v.x == null || v.y == null || v.z == null) return null;
  const m = Math.hypot(v.x, v.y, v.z);
  return Number.isFinite(m) ? m : null;
}

/** Impact in g with gravity removed, or null if the event carries no usable reading. */
export function impactFromMotionEvent(event) {
  const linear = magnitude(event.acceleration);
  if (linear != null) return linear / GRAVITY;
  const withGravity = magnitude(event.accelerationIncludingGravity);
  if (withGravity != null) return Math.abs(withGravity - GRAVITY) / GRAVITY;
  return null;
}

/**
 * Start listening. Call from a user gesture (e.g. the Track button) so iOS can
 * show its permission prompt.
 * @param {(g:number) => void} onImpact
 * @returns {Promise<'granted'|'denied'|'unsupported'>}
 */
export async function startImpactSensor(onImpact) {
  stopImpactSensor();
  if (typeof window === 'undefined' || typeof window.DeviceMotionEvent === 'undefined') {
    return 'unsupported';
  }

  if (typeof window.DeviceMotionEvent.requestPermission === 'function') {
    try {
      const result = await window.DeviceMotionEvent.requestPermission();
      if (result !== 'granted') return 'denied';
    } catch (_) {
      return 'denied';
    }
  }

  listener = (event) => {
    const g = impactFromMotionEvent(event);
    if (g != null && g >= REPORT_FROM_G) onImpact(g);
  };
  window.addEventListener('devicemotion', listener);
  return 'granted';
}

export function stopImpactSensor() {
  if (listener && typeof window !== 'undefined') {
    window.removeEventListener('devicemotion', listener);
  }
  listener = null;
}
