/**
 * Speed limit logic without any I/O: reading OpenStreetMap limits, choosing the
 * road a vehicle is on, and deciding when an overspeed warning is due.
 */

const KMH_PER_MPH = 1.609344;

/**
 * Used only when the road has no posted limit in OpenStreetMap. These are typical
 * values for the road type, not legal limits, and are always labelled as estimates.
 */
const ESTIMATED_LIMITS = {
  motorway: 100,
  trunk: 80,
  primary: 80,
  secondary: 60,
  tertiary: 50,
  unclassified: 50,
  residential: 40,
  living_street: 20,
};

const MAX_ROAD_DISTANCE_M = 40;
const WRONG_DIRECTION_PENALTY_M = 30;
const SAME_ROAD_BONUS_M = 8;
const HEADING_MIN_SPEED_KMH = 10;

const OVERSPEED = {
  toleranceKmh: 5,            // GPS speed is not exact
  estimatedToleranceKmh: 10,  // and an estimated limit even less so
  fixesNeeded: 2,
  repeatMs: 30000,
};

/** OSM maxspeed tag → km/h, or null when it holds no usable number. */
function parseMaxspeed(value) {
  const match = /^\s*(\d{1,3}(?:\.\d+)?)\s*(km\/h|kmh|kph|mph)?\s*$/i.exec(String(value ?? ''));
  if (!match) return null;
  const kmh = /mph/i.test(match[2] || '') ? Number(match[1]) * KMH_PER_MPH : Number(match[1]);
  return kmh >= 5 && kmh <= 160 ? Math.round(kmh) : null;
}

/** Overpass way → the few fields kept in the cache, or null if unusable. */
function compactWay(way) {
  const tags = way?.tags || {};
  const type = String(tags.highway || '').replace(/_link$/, '');
  const points = (way?.geometry || []).filter(Boolean).map((p) => [p.lat, p.lon]);
  if (!ESTIMATED_LIMITS[type] || points.length < 2) return null;
  return {
    id: way.id,
    type,
    name: tags.name || tags.ref || '',
    limit: parseMaxspeed(tags.maxspeed),
    forward: parseMaxspeed(tags['maxspeed:forward']),
    backward: parseMaxspeed(tags['maxspeed:backward']),
    points,
  };
}

/** Nearest point of a road to a position: distance in metres and the road's bearing there. */
function nearestOnWay(points, lat, lon) {
  const mLat = 111320;
  const mLon = mLat * Math.cos((lat * Math.PI) / 180);
  let best = { distance: Infinity, bearing: 0 };
  for (let i = 1; i < points.length; i += 1) {
    const ax = (points[i - 1][1] - lon) * mLon;
    const ay = (points[i - 1][0] - lat) * mLat;
    const dx = (points[i][1] - lon) * mLon - ax;
    const dy = (points[i][0] - lat) * mLat - ay;
    const lengthSq = dx * dx + dy * dy;
    const t = lengthSq ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSq)) : 0;
    const distance = Math.hypot(ax + t * dx, ay + t * dy);
    if (distance < best.distance) {
      best = { distance, bearing: (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360 };
    }
  }
  return best;
}

/**
 * The road the vehicle is on. Direction of travel matters so that a crossing road
 * or flyover does not win at a junction, and the previous road is slightly
 * preferred so the sign does not flicker between two close roads.
 */
function pickRoad(ways, { latitude, longitude, heading, speed, previousId }) {
  const useHeading = Number.isFinite(heading) && speed >= HEADING_MIN_SPEED_KMH;
  let best = null;
  for (const way of ways) {
    const { distance, bearing } = nearestOnWay(way.points, latitude, longitude);
    if (distance > MAX_ROAD_DISTANCE_M) continue;
    const diff = useHeading ? Math.abs(((heading - bearing + 540) % 360) - 180) : 0;
    const misalignment = Math.min(diff, 180 - diff) / 90;
    const cost = distance
      + misalignment * WRONG_DIRECTION_PENALTY_M
      - (way.id === previousId ? SAME_ROAD_BONUS_M : 0);
    if (!best || cost < best.cost) best = { way, cost, reversed: useHeading && diff > 90 };
  }
  if (!best) return null;

  const { way, reversed } = best;
  const posted = (useHeading ? (reversed ? way.backward : way.forward) : null) || way.limit;
  return {
    roadId: way.id,
    roadName: way.name,
    limit: posted || ESTIMATED_LIMITS[way.type],
    estimated: !posted,
  };
}

/**
 * Warn after two fixes in a row over the limit, then again every 30 s while it lasts.
 * `started` is true only for the first warning of an episode.
 */
function nextOverspeed(state, { speed, limit, estimated, now }) {
  const tolerance = estimated ? OVERSPEED.estimatedToleranceKmh : OVERSPEED.toleranceKmh;
  const over = Number.isFinite(speed) && limit > 0 && speed > limit + tolerance;
  if (!over) return { state: { count: 0, warnedAt: null }, over: false, warn: false, started: false };

  const count = (state?.count || 0) + 1;
  const warnedAt = state?.warnedAt ?? null;
  const warn = count >= OVERSPEED.fixesNeeded
    && (warnedAt === null || now - warnedAt >= OVERSPEED.repeatMs);
  return {
    state: { count, warnedAt: warn ? now : warnedAt },
    over: true,
    warn,
    started: warn && warnedAt === null,
  };
}

module.exports = { parseMaxspeed, compactWay, pickRoad, nextOverspeed, ESTIMATED_LIMITS };
