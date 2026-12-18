/** Safety score and badges, from the distance and the mistakes of each day. No I/O here. */

const WINDOW_DAYS = 30;
/** With less driving than this one mistake would decide everything, so there is no score yet. */
const MIN_KM = 50;
/** A shorter day says nothing about how someone drives. */
const MIN_DAY_KM = 5;
const TREND_DAYS = 7;
const TREND_MIN_KM = 20;

const DAY_MS = 24 * 60 * 60 * 1000;
const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Points lost for one mistake in 100 km, and how much each part counts. */
const PARTS = {
  brakingScore: { count: 'hardBrakeCount', points: 5, weight: 0.3 },
  speedScore: { count: 'overspeedCount', points: 5, weight: 0.3 },
  turningScore: { count: 'sharpTurnCount', points: 4, weight: 0.2 },
  proximityScore: { count: 'nearMissCount', points: 10, weight: 0.2 },
};

/** Midnight in India, whatever the server's own time zone is. */
const startOfDay = (now) => new Date(Math.floor((now + INDIA_OFFSET_MS) / DAY_MS) * DAY_MS - INDIA_OFFSET_MS);

const sum = (days, key) => days.reduce((total, day) => total + (day[key] || 0), 0);

/** @returns {{ overall: number, components: object }|null} null when there is too little driving */
function scoreOf(days, minKm) {
  // Mistakes from before distances were recorded cannot be compared with anything.
  const driven = days.filter((d) => d.distanceKm > 0);
  const km = sum(driven, 'distanceKm');
  if (km < minKm) return null;
  const components = {};
  let overall = 0;
  for (const [name, { count, points, weight }] of Object.entries(PARTS)) {
    const value = Math.max(0, 100 - (sum(driven, count) / km) * 100 * points);
    components[name] = Math.round(value);
    overall += value * weight;
  }
  return { overall: Math.round(overall), components };
}

const rankOf = (score) => {
  if (score >= 90) return 'platinum';
  if (score >= 75) return 'gold';
  return score >= 55 ? 'silver' : 'bronze';
};

const within = (days, now, from, to = 0) => {
  const today = startOfDay(now).getTime();
  return days.filter((d) => {
    const age = Math.round((today - new Date(d.date).getTime()) / DAY_MS);
    return age >= to && age < from;
  });
};

function trendOf(days, now) {
  const recent = scoreOf(within(days, now, TREND_DAYS), TREND_MIN_KM);
  const before = scoreOf(within(days, now, WINDOW_DAYS, TREND_DAYS), TREND_MIN_KM);
  if (!recent || !before) return null;
  if (recent.overall - before.overall > 3) return 'improving';
  return before.overall - recent.overall > 3 ? 'declining' : 'stable';
}

function summarize(days, now) {
  const recent = within(days, now, WINDOW_DAYS);
  const score = scoreOf(recent, MIN_KM);
  return {
    score: score ? score.overall : null,
    rank: score ? rankOf(score.overall) : null,
    components: score ? score.components : null,
    trend: trendOf(days, now),
    km: Math.floor(sum(recent, 'distanceKm')),
    minKm: MIN_KM,
  };
}

/** How far each badge is: { id, have, need }. A badge is earned when have reaches need. */
function badgeProgress({ days, lifetimeKm, score, confirmedHazards }) {
  const newestFirst = [...days].sort((a, b) => new Date(b.date) - new Date(a.date));

  let kmInLimit = 0;
  for (const day of newestFirst) {
    if (day.overspeedCount > 0) break;
    kmInLimit += day.distanceKm || 0;
  }
  let smoothDays = 0;
  for (const day of newestFirst) {
    if (day.hardBrakeCount > 0) break;
    if (day.distanceKm >= MIN_DAY_KM) smoothDays += 1;
  }
  return [
    { id: 'first50', have: lifetimeKm, need: 50 },
    { id: 'km500', have: lifetimeKm, need: 500 },
    { id: 'speed100', have: kmInLimit, need: 100 },
    { id: 'smooth7', have: smoothDays, need: 7 },
    { id: 'score90', have: score || 0, need: 90 },
    { id: 'helper', have: confirmedHazards, need: 1 },
  ].map((b) => ({ ...b, have: Math.min(b.need, Math.floor(b.have)) }));
}

/** Distance between two positions of a driving vehicle in km; 0 for GPS jitter, jumps and long gaps. */
function drivenKm(previous, position, meters) {
  const ms = position.at - previous.at;
  if (ms <= 0 || ms > 60000 || !(position.speed >= 5) || position.accuracy > 50) return 0;
  return (meters / ms) * 3600 <= 200 ? meters / 1000 : 0;
}

module.exports = { MIN_DAY_KM, startOfDay, scoreOf, summarize, badgeProgress, drivenKm };
