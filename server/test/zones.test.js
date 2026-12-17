const test = require('node:test');
const assert = require('node:assert/strict');
const { compactZone, pickZone, zoneRadius, shouldAnnounceZone, newZoneState } = require('../utils/zones');

const node = (id, tags, lat, lon) => compactZone({ type: 'node', id, tags, lat, lon });
const at = (latitude, longitude, speed = 30) => ({ latitude, longitude, speed });

test('schools mapped as an area are kept and measured to their edge', () => {
  const campus = compactZone({
    type: 'way', id: 7, tags: { amenity: 'school', name: 'Big School' },
    bounds: { minlat: 12.9, minlon: 77.5, maxlat: 12.91, maxlon: 77.51 },
  });
  // 100 m south of the edge, but over 600 m from the middle
  const zone = pickZone([campus], at(12.8991, 77.505));
  assert.equal(zone.zoneType, 'school');
  assert.ok(zone.distance > 90 && zone.distance < 110);
  assert.equal(pickZone([campus], at(12.89, 77.505)), null);
});

test('other places and elements without a position are ignored', () => {
  assert.equal(node(1, { amenity: 'cafe' }, 1, 1), null);
  assert.equal(compactZone({ type: 'way', id: 2, tags: { highway: 'crossing' } }), null);
  assert.equal(compactZone({ type: 'way', id: 3, tags: { amenity: 'school' } }), null);
});

test('a school wins over a nearer hospital or junction', () => {
  const zones = [
    node(1, { highway: 'traffic_signals' }, 12.9, 77.5),
    node(2, { amenity: 'clinic' }, 12.9002, 77.5),
    node(3, { amenity: 'college' }, 12.901, 77.5),
  ];
  assert.equal(pickZone(zones, at(12.9, 77.5)).zoneType, 'school');
  assert.equal(pickZone(zones.slice(0, 2), at(12.9, 77.5)).zoneType, 'hospital');
});

test('faster vehicles are warned earlier, within limits', () => {
  assert.equal(zoneRadius(0), 150);
  assert.equal(zoneRadius(72), 200);
  assert.equal(zoneRadius(300), 300);
  assert.equal(zoneRadius(undefined), 150);
});

test('a school is announced once while near, and again on a later visit', () => {
  const state = newZoneState();
  const school = { id: 'node/1', zoneType: 'school' };
  const times = [0, 3000, 6000].map((t) => shouldAnnounceZone(state, school, t));
  assert.deepEqual(times, [true, false, false]);
  assert.equal(shouldAnnounceZone(state, null, 60000), false);
  assert.equal(shouldAnnounceZone(state, school, 63000), false);
  assert.equal(shouldAnnounceZone(state, school, 63000 + 121000), true);
});

test('a second school right after the first is announced after a short gap', () => {
  const state = newZoneState();
  assert.equal(shouldAnnounceZone(state, { id: 'a', zoneType: 'school' }, 0), true);
  assert.equal(shouldAnnounceZone(state, { id: 'b', zoneType: 'school' }, 5000), false);
  assert.equal(shouldAnnounceZone(state, { id: 'b', zoneType: 'school' }, 21000), true);
});

test('a row of junctions is announced only once', () => {
  const state = newZoneState();
  const results = [0, 30000, 60000].map((t, i) => shouldAnnounceZone(state, { id: `j${i}`, zoneType: 'junction' }, t));
  assert.deepEqual(results, [true, false, false]);
});
