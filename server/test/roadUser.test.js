const test = require('node:test');
const assert = require('node:assert/strict');
const { roadUserStatus, approach, nearestApproach, shouldWarnDriver } = require('../utils/roadUser');

const NOW = 1_800_000_000_000;
const at = (north, east, extra = {}) => ({
  latitude: 12.9 + north / 111320,
  longitude: 77.5 + east / (111320 * Math.cos((12.9 * Math.PI) / 180)),
  speed: 0, heading: null, at: NOW, ...extra,
});
const car = (extra) => at(0, 0, { speed: 36, heading: 0, ...extra }); // 10 m/s to the north

test('warns about a person ahead who is reached soon', () => {
  assert.deepEqual(approach(car(), at(100, 5), NOW), { distance: 100, seconds: 10 });
  assert.equal(approach(car(), at(200, 5), NOW), null);
});

test('no warning behind the vehicle, beside the road, or for a slow vehicle', () => {
  assert.equal(approach(car(), at(-50, 0), NOW), null);
  assert.equal(approach(car(), at(80, 40), NOW), null);
  assert.equal(approach(car({ speed: 10 }), at(20, 0), NOW), null);
  assert.equal(approach(car({ heading: 180 }), at(80, 0), NOW), null);
});

test('counts the way driven since the position was sent, and ignores old positions', () => {
  assert.deepEqual(approach(car({ at: NOW - 5000 }), at(100, 0), NOW), { distance: 50, seconds: 5 });
  assert.equal(approach(car({ at: NOW - 12000 }), at(100, 0), NOW), null); // already passed
  assert.equal(approach(car({ at: NOW - 13000 }), at(200, 0), NOW), null);
  assert.equal(approach(car(), at(80, 0, { at: NOW - 13000 }), NOW), null);
});

test('a cyclist going the same way is reached later than one coming closer', () => {
  assert.equal(approach(car(), at(100, 0, { speed: 18, heading: 0 }), NOW), null);
  assert.equal(approach(car(), at(100, 0, { speed: 18, heading: 180 }), NOW).seconds, 7);
});

test('the one reached first is chosen', () => {
  const pairs = [90, 40, 300].map((m) => ({ item: m, vehicle: car(), person: at(m, 0) }));
  assert.equal(nearestApproach(pairs, NOW).item, 40);
  assert.equal(nearestApproach([], NOW), null);
});

test('someone in a vehicle or with a poor GPS fix is not a walker', () => {
  assert.equal(roadUserStatus({ kind: 'walk', accuracy: 10, speed: 5 }), 'ok');
  assert.equal(roadUserStatus({ kind: 'walk', accuracy: 10, speed: 30 }), 'in-vehicle');
  assert.equal(roadUserStatus({ kind: 'cycle', accuracy: 10, speed: 30 }), 'ok');
  assert.equal(roadUserStatus({ kind: 'walk', accuracy: 80, speed: 5 }), 'weak-gps');
});

test('a driver is warned about the same person once a minute', () => {
  const warned = new Map();
  assert.equal(shouldWarnDriver(warned, 'a', NOW), true);
  assert.equal(shouldWarnDriver(warned, 'a', NOW + 30000), false);
  assert.equal(shouldWarnDriver(warned, 'b', NOW + 30000), true);
  assert.equal(shouldWarnDriver(warned, 'a', NOW + 61000), true);
});
