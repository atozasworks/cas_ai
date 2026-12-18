/**
 * Driving behaviour: records distance and mistakes per day, and gives the
 * safety score (utils/safetyScore.js) and badges that follow from them.
 */

const DriverScore = require('../models/DriverScore');
const Hazard = require('../models/Hazard');
const logger = require('../middleware/logger');
const { MIN_DAY_KM, startOfDay, scoreOf, summarize, badgeProgress } = require('../utils/safetyScore');

const HARD_BRAKE_THRESHOLD = -6;       // m/s²
const SHARP_TURN_THRESHOLD = 45;       // degrees per update interval
const SHARP_TURN_MIN_KMH = 40;         // slower, the same turn is an ordinary street corner
const KEEP_DAYS = 90;

const EVENTS = {
  hard_brake: ['hardBrakeCount', 'totalHardBrakes'],
  sharp_turn: ['sharpTurnCount', 'totalSharpTurns'],
  overspeed: ['overspeedCount', 'totalOverspeeds'],
  near_miss: ['nearMissCount', 'totalNearMisses'],
  risk_event: ['riskEventsCount', 'totalRiskEvents'],
};

function detectHardBrake(acceleration) {
  return acceleration <= HARD_BRAKE_THRESHOLD;
}

function detectSharpTurn(previousHeading, currentHeading, speedKmh) {
  const delta = Math.abs(((currentHeading - previousHeading) + 540) % 360 - 180);
  return speedKmh >= SHARP_TURN_MIN_KMH && delta >= SHARP_TURN_THRESHOLD;
}

/** Add to today's numbers without reading them first: updates of one driver can overlap. */
async function addToToday(userId, dayField, lifetimeField, amount) {
  const date = startOfDay(Date.now());
  const add = () => DriverScore.updateOne(
    { userId, 'dailyMetrics.date': date },
    { $inc: { [`dailyMetrics.$.${dayField}`]: amount, [`lifetime.${lifetimeField}`]: amount } }
  );
  if ((await add()).matchedCount) return;

  await DriverScore.updateOne({ userId }, { $setOnInsert: { userId } }, { upsert: true });
  await DriverScore.updateOne(
    { userId, 'dailyMetrics.date': { $ne: date } },
    { $push: { dailyMetrics: { $each: [{ date }], $slice: -KEEP_DAYS } } }
  );
  await add();
}

async function recordEvent(userId, eventType) {
  const [dayField, lifetimeField] = EVENTS[eventType];
  try {
    await addToToday(userId, dayField, lifetimeField, 1);
  } catch (err) {
    logger.error('Behavior analytics event recording failed:', err);
    throw err;
  }
}

const recordDistance = (userId, km) => addToToday(userId, 'distanceKm', 'totalDistanceKm', km);

/** The score from 0 to 100, or null when the driver has not driven enough yet. */
async function getScore(userId) {
  const doc = await DriverScore.findOne({ userId }).select('dailyMetrics').lean();
  return summarize(doc?.dailyMetrics || [], Date.now()).score;
}

async function getDriverAnalytics(userId) {
  const [doc, confirmedHazards] = await Promise.all([
    DriverScore.findOne({ userId }).lean(),
    Hazard.countDocuments({ reportedBy: userId, 'confirmedBy.0': { $exists: true } }),
  ]);
  const days = doc?.dailyMetrics || [];
  const summary = summarize(days, Date.now());

  const kept = new Set(doc?.badges || []);
  const badges = badgeProgress({
    days, lifetimeKm: doc?.lifetime?.totalDistanceKm || 0, score: summary.score, confirmedHazards,
  }).map((b) => ({ ...b, earned: kept.has(b.id) || b.have >= b.need }));
  const isNew = badges.filter((b) => b.earned && !kept.has(b.id)).map((b) => b.id);
  if (isNew.length) {
    await DriverScore.updateOne({ userId }, { $addToSet: { badges: { $each: isNew } } }, { upsert: true });
  }

  return {
    overallScore: summary.score,
    rank: summary.rank,
    trend: summary.trend,
    components: summary.components,
    recentKm: summary.km,
    minKm: summary.minKm,
    badges,
    lifetime: doc?.lifetime || {},
    recentDays: days.slice(-7).map((d) => ({ ...d, safetyScore: scoreOf([d], MIN_DAY_KM)?.overall })),
  };
}

module.exports = { detectHardBrake, detectSharpTurn, recordEvent, recordDistance, getScore, getDriverAnalytics };
