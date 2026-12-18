const test = require('node:test');
const assert = require('node:assert/strict');
const { tripProgress, tripStatus, toFamilyView } = require('../utils/trip');

const NOW = 1_800_000_000_000;
const destination = { name: 'Home', latitude: 12.9, longitude: 77.5 };
const north = (meters, extra = {}) => ({ latitude: 12.9 + meters / 111320, longitude: 77.5, accuracy: 10, speed: 0, ...extra });

test('arrives when slow and close, after having been away', () => {
  assert.deepEqual(tripProgress({ destination }, north(5000)), { departed: true, arrived: false });
  assert.equal(tripProgress({ destination, departed: true }, north(150)).arrived, true);
  assert.equal(tripProgress({ destination, departed: true }, north(300)).arrived, false);
});

test('a trip that starts near its destination is not over at once', () => {
  assert.deepEqual(tripProgress({ destination }, north(50)), { departed: false, arrived: false });
});

test('driving past the destination or a poor GPS fix is not an arrival', () => {
  assert.equal(tripProgress({ destination, departed: true }, north(50, { speed: 70 })).arrived, false);
  assert.equal(tripProgress({ destination, departed: true }, north(50, { accuracy: 900 })).arrived, false);
});

const trip = (extra = {}) => ({
  user: { name: 'Ravi', email: 'ravi@example.test' }, token: 'secret', destination, status: 'active',
  createdAt: new Date(NOW - 60000), expiresAt: new Date(NOW + 60000), emergency: false,
  position: { latitude: 13, longitude: 77, accuracy: 10, at: new Date(NOW - 25000) }, ...extra,
});

test('the family sees the position and its age while the trip runs', () => {
  const view = toFamilyView(trip(), 'Ravi', NOW);
  assert.deepEqual(view.position, { latitude: 13, longitude: 77, accuracy: 10, ageSeconds: 25 });
  assert.equal(JSON.stringify(view).includes('example.test'), false);
});

test('no coordinates are given after arrival, stop or expiry', () => {
  const ended = [
    trip({ status: 'arrived' }), trip({ status: 'stopped' }), trip({ expiresAt: new Date(NOW - 1) }),
  ].map((t) => toFamilyView(t, 'Ravi', NOW));
  assert.deepEqual(ended.map((v) => v.status), ['arrived', 'stopped', 'expired']);
  ended.forEach((v) => assert.equal(/latitude/.test(JSON.stringify(v)), false));
});

test('an arrived trip stays arrived after its expiry time', () => {
  assert.equal(tripStatus(trip({ status: 'arrived', expiresAt: new Date(NOW - 1) }), NOW), 'arrived');
});
