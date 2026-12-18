const test = require('node:test');
const assert = require('node:assert/strict');
const { expiryFor, isCleared, newHazardState, nextHazardAlert } = require('../utils/hazard');

const NOW = 1_000_000_000;
const hazard = (id, northMeters, extra = {}) => ({
  id, type: 'pothole', latitude: 12.9 + northMeters / 111320, longitude: 77.5, reportedAt: 0, mine: false, ...extra,
});
const driver = (heading, speed = 40) => ({ latitude: 12.9, longitude: 77.5, speed, heading });

test('cattle expire in minutes, potholes after weeks', () => {
  assert.equal(expiryFor('cattle', NOW) - NOW, 30 * 60 * 1000);
  assert.equal(expiryFor('pothole', NOW) - NOW, 30 * 24 * 60 * 60 * 1000);
});

test('two people clear a hazard, one other person cannot', () => {
  assert.equal(isCleared({ reportedBy: 'a', clearedBy: ['b'] }), false);
  assert.equal(isCleared({ reportedBy: 'a', clearedBy: ['b', 'c'] }), true);
});

test('the reporter can take back a report only while nobody else confirmed it', () => {
  assert.equal(isCleared({ reportedBy: 'a', clearedBy: ['a'] }), true);
  assert.equal(isCleared({ reportedBy: 'a', confirmedBy: ['b'], clearedBy: ['a'] }), false);
});

test('only hazards ahead are announced, across the 0/360 heading too', () => {
  const list = [hazard('p', 200)];
  assert.equal(nextHazardAlert(newHazardState(), list, driver(0), NOW)?.id, 'p');
  assert.equal(nextHazardAlert(newHazardState(), list, driver(350), NOW)?.id, 'p');
  assert.equal(nextHazardAlert(newHazardState(), list, driver(180), NOW), null);
});

test('when nearly stopped, only a hazard within 100 m is announced', () => {
  assert.equal(nextHazardAlert(newHazardState(), [hazard('p', 200)], driver(0, 0), NOW), null);
  assert.equal(nextHazardAlert(newHazardState(), [hazard('p', 60)], driver(180, 0), NOW)?.id, 'p');
});

test('a hazard is announced once, and the next one after a gap', () => {
  const state = newHazardState();
  const list = [hazard('a', 100), hazard('b', 200)];
  assert.equal(nextHazardAlert(state, list, driver(0), NOW).id, 'a');
  assert.equal(nextHazardAlert(state, list, driver(0), NOW + 3000), null);
  assert.equal(nextHazardAlert(state, list, driver(0), NOW + 21000).id, 'b');
  assert.equal(nextHazardAlert(state, list, driver(0), NOW + 60000), null);
});

test('a wrong-side vehicle is announced before a nearer pothole', () => {
  const list = [hazard('a', 100), hazard('w', 250, { type: 'wrong_side' })];
  assert.equal(nextHazardAlert(newHazardState(), list, driver(0), NOW).id, 'w');
});

test('a driver is not warned about their own fresh report', () => {
  const own = (reportedAt) => [hazard('p', 100, { mine: true, reportedAt })];
  assert.equal(nextHazardAlert(newHazardState(), own(NOW - 1000), driver(0), NOW), null);
  assert.equal(nextHazardAlert(newHazardState(), own(NOW - 11 * 60 * 1000), driver(0), NOW)?.id, 'p');
});
