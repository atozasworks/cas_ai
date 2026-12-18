const test = require('node:test');
const assert = require('node:assert/strict');
const { mustGiveWay } = require('../utils/ambulance');
const { isPositionRoute } = require('../middleware/positionLimit');

const NOW = 1_800_000_000_000;
const at = (north, east, extra = {}) => ({
  latitude: 12.9 + north / 111320,
  longitude: 77.5 + east / (111320 * Math.cos((12.9 * Math.PI) / 180)),
  speed: 36, heading: 0, at: NOW, ...extra,
});
const ambulance = (extra) => at(0, 0, { speed: 72, ...extra }); // 20 m/s to the north

test('a vehicle ahead on the same road must give way', () => {
  assert.equal(mustGiveWay(ambulance(), at(300, 5), NOW), 300);
  assert.equal(mustGiveWay(ambulance(), at(300, 5, { heading: 350 }), NOW), 300);
  assert.equal(mustGiveWay(ambulance(), at(600, 5), NOW), null);
});

test('not for vehicles behind, beside, or coming the other way', () => {
  assert.equal(mustGiveWay(ambulance(), at(-50, 0), NOW), null);
  assert.equal(mustGiveWay(ambulance(), at(200, 60), NOW), null);
  assert.equal(mustGiveWay(ambulance(), at(200, 0, { heading: 180 }), NOW), null);
});

test('works in a traffic jam, where nobody moves', () => {
  const slow = ambulance({ speed: 3 });
  assert.equal(mustGiveWay(slow, at(60, 0, { speed: 0, heading: 120 }), NOW), 60);
  assert.equal(mustGiveWay(slow, at(160, 0, { speed: 0 }), NOW), null);
});

test('old positions are ignored, recent ones are moved on', () => {
  assert.equal(mustGiveWay(ambulance(), at(200, 0, { at: NOW - 13000 }), NOW), null);
  assert.equal(mustGiveWay(ambulance(), at(200, 0, { at: NOW - 3000 }), NOW), 230);
});

test('only the position routes skip the limit per address', () => {
  assert.equal(isPositionRoute('/api/v1/vehicles/abc/siren'), true);
  assert.equal(isPositionRoute('/api/v1/road-users/position'), true);
  assert.equal(isPositionRoute('/api/v1/vehicles/abc'), false);
});
