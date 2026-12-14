/**
 * ============================================================
 * CRASH DETECTOR
 * ============================================================
 *
 * Decides whether a phone-sensor impact reported by the client is
 * a probable vehicle crash. Works without any nearby vehicle, so
 * single-vehicle crashes (tree, wall, a vehicle without the app)
 * are covered.
 *
 * A crash needs all three:
 *   1. A strong impact on the phone's accelerometer (in g).
 *   2. The vehicle was actually moving before the impact.
 *   3. The vehicle stopped, or lost most of its speed, afterwards.
 *
 * (3) is what separates a crash from a phone dropped inside a
 * moving vehicle or a pothole: there the vehicle keeps going.
 * ============================================================
 */

const DEFAULT_CRASH_THRESHOLDS = {
  /** Minimum impact, in g (gravity already removed), to consider a crash. */
  impactG: 4,
  /** Impact, in g, at or above which the crash is rated critical. */
  criticalImpactG: 8,
  /** Vehicle must have been travelling at least this fast (km/h) before the impact. */
  minSpeedBeforeKmh: 20,
  /** After the impact the vehicle counts as stopped at or below this speed (km/h). */
  stoppedSpeedKmh: 10,
  /** ...or when it lost at least this share of its speed. */
  minSpeedDropRatio: 0.6,
};

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * @param {{ impactG:number, speedBeforeKmh:number, speedNowKmh:number }} input
 * @param {object} [thresholds]
 * @returns {{ crash:boolean, severity:('severe'|'critical'|null), reason:string }}
 */
function evaluateCrash(input = {}, thresholds = DEFAULT_CRASH_THRESHOLDS) {
  const t = { ...DEFAULT_CRASH_THRESHOLDS, ...thresholds };
  const impactG = toNumber(input.impactG);
  const speedBefore = toNumber(input.speedBeforeKmh);
  const speedNow = toNumber(input.speedNowKmh);

  if (impactG == null || speedBefore == null || speedNow == null) {
    return { crash: false, severity: null, reason: 'missing_data' };
  }
  if (impactG < t.impactG) {
    return { crash: false, severity: null, reason: 'impact_too_weak' };
  }
  if (speedBefore < t.minSpeedBeforeKmh) {
    return { crash: false, severity: null, reason: 'not_moving_before_impact' };
  }

  const stopped = speedNow <= t.stoppedSpeedKmh;
  const lostSpeed = (speedBefore - speedNow) / speedBefore >= t.minSpeedDropRatio;
  if (!stopped && !lostSpeed) {
    return { crash: false, severity: null, reason: 'vehicle_kept_moving' };
  }

  return {
    crash: true,
    severity: impactG >= t.criticalImpactG ? 'critical' : 'severe',
    reason: 'impact_then_stop',
  };
}

module.exports = { evaluateCrash, DEFAULT_CRASH_THRESHOLDS };
