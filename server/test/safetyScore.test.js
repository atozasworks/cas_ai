const test = require('node:test');
const assert = require('node:assert/strict');
const { startOfDay, summarize, badgeProgress, drivenKm } = require('../utils/safetyScore');
const { detectSharpTurn } = require('../services/behaviorAnalyticsService');

const NOW = Date.parse('2026-12-18T12:00:00+05:30');
const day = (ago, distanceKm, extra = {}) => ({ date: startOfDay(NOW - ago * 86400000), distanceKm, ...extra });
const badge = (data, id) => {
  const b = badgeProgress({ days: [], lifetimeKm: 0, score: null, confirmedHazards: 0, ...data }).find((x) => x.id === id);
  return b.have >= b.need;
};

test('a day starts at midnight in India', () => {
  assert.equal(startOfDay(NOW).toISOString(), '2026-12-17T18:30:00.000Z');
  assert.equal(startOfDay(Date.parse('2026-12-18T00:10:00+05:30')).toISOString(), '2026-12-17T18:30:00.000Z');
});

test('no score before 50 km, and not for someone who never drove', () => {
  assert.equal(summarize([], NOW).score, null);
  const s = summarize([day(0, 49)], NOW);
  assert.deepEqual([s.score, s.rank, s.km, s.minKm], [null, null, 49, 50]);
});

test('clean driving gives 100, mistakes cost points, more clean driving wins them back', () => {
  assert.equal(summarize([day(1, 60)], NOW).score, 100);
  const bad = summarize([day(2, 100, { hardBrakeCount: 4, overspeedCount: 4 })], NOW);
  assert.equal(bad.score, 88);
  assert.equal(bad.components.brakingScore, 80);
  assert.equal(summarize([day(2, 100, { hardBrakeCount: 4, overspeedCount: 4 }), day(1, 300)], NOW).score, 97);
});

test('someone who drives more is not punished for the distance', () => {
  const little = summarize([day(1, 100, { hardBrakeCount: 2 })], NOW).score;
  const much = summarize([day(1, 1000, { hardBrakeCount: 20 })], NOW).score;
  assert.equal(little, much);
});

test('only the last 30 days count, and old mistakes without a distance do not', () => {
  assert.equal(summarize([day(30, 500, { nearMissCount: 50 }), day(29, 60)], NOW).score, 100);
  assert.equal(summarize([day(3, 0, { sharpTurnCount: 90 }), day(1, 60)], NOW).score, 100);
});

test('trend compares the last 7 days with the weeks before', () => {
  const bad = { hardBrakeCount: 10 };
  assert.equal(summarize([day(10, 100, bad), day(1, 100)], NOW).trend, 'improving');
  assert.equal(summarize([day(10, 100), day(1, 100, bad)], NOW).trend, 'declining');
  assert.equal(summarize([day(1, 100)], NOW).trend, null);
});

test('badges', () => {
  assert.equal(badge({ lifetimeKm: 49.9 }, 'first50'), false);
  assert.equal(badge({ lifetimeKm: 50 }, 'first50'), true);
  assert.equal(badge({ days: [day(3, 90), day(1, 20)] }, 'speed100'), true);
  assert.equal(badge({ days: [day(3, 90), day(2, 50, { overspeedCount: 1 }), day(1, 20)] }, 'speed100'), false);
  const week = [1, 2, 3, 4, 5, 6, 7].map((n) => day(n, 10));
  assert.equal(badge({ days: week }, 'smooth7'), true);
  assert.equal(badge({ days: week.slice(1) }, 'smooth7'), false);
  assert.equal(badge({ days: [...week.slice(1), day(1, 10, { hardBrakeCount: 1 })] }, 'smooth7'), false);
  assert.equal(badge({ score: 90 }, 'score90'), true);
  assert.equal(badge({ confirmedHazards: 1 }, 'helper'), true);
});

test('distance ignores standing still, GPS jumps and long gaps', () => {
  const p = (extra) => ({ at: 3000, speed: 60, accuracy: 10, ...extra });
  assert.equal(drivenKm({ at: 0 }, p(), 50), 0.05);
  assert.equal(drivenKm({ at: 0 }, p({ speed: 0 }), 10), 0);
  assert.equal(drivenKm({ at: 0 }, p(), 900), 0);
  assert.equal(drivenKm({ at: 0 }, p({ at: 90000 }), 900), 0);
  assert.equal(drivenKm({ at: 0 }, p({ accuracy: 300 }), 50), 0);
});

test('turning the phone or a slow corner is not a sharp turn', () => {
  assert.equal(detectSharpTurn(0, 90, 0), false);
  assert.equal(detectSharpTurn(0, 90, 20), false);
  assert.equal(detectSharpTurn(350, 50, 50), true);
});
