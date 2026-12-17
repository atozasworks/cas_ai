const test = require('node:test');
const assert = require('node:assert/strict');
const { parseMaxspeed, compactWay, pickRoad, nextOverspeed } = require('../utils/speedLimit');

const road = (id, highway, tags, points) => compactWay({
  id, tags: { highway, ...tags }, geometry: points.map(([lat, lon]) => ({ lat, lon })),
});
// Two roads crossing at (12.9, 77.5)
const eastWest = road(1, 'primary', { maxspeed: '50', name: 'East West' }, [[12.9, 77.49], [12.9, 77.51]]);
const northSouth = road(2, 'residential', { name: 'North South' }, [[12.89, 77.5], [12.91, 77.5]]);
const at = (latitude, longitude, more) => ({ latitude, longitude, heading: 90, speed: 40, ...more });

test('reads posted limits and rejects text that is not a number', () => {
  assert.equal(parseMaxspeed('50'), 50);
  assert.equal(parseMaxspeed('80 km/h'), 80);
  assert.equal(parseMaxspeed('30 mph'), 48);
  for (const bad of ['IN:urban', 'none', 'signals', '50;80', '', undefined, '0', '999']) {
    assert.equal(parseMaxspeed(bad), null);
  }
});

test('ignores footpaths and roads without a shape', () => {
  assert.equal(road(3, 'footway', {}, [[1, 1], [1, 2]]), null);
  assert.equal(compactWay({ id: 4, tags: { highway: 'primary' } }), null);
});

test('at a crossing the road in the direction of travel is chosen', () => {
  const ways = [northSouth, eastWest];
  assert.equal(pickRoad(ways, at(12.90003, 77.5)).roadId, 1);
  assert.equal(pickRoad(ways, at(12.9, 77.50003, { heading: 180 })).roadId, 2);
});

test('a road without a posted limit is marked as an estimate', () => {
  const known = pickRoad([eastWest], at(12.9, 77.495));
  assert.deepEqual([known.limit, known.estimated], [50, false]);
  const guess = pickRoad([northSouth], at(12.895, 77.5, { heading: 0 }));
  assert.deepEqual([guess.limit, guess.estimated], [40, true]);
});

test('direction-specific limits follow the direction of travel', () => {
  const way = road(5, 'trunk', { 'maxspeed:forward': '80', 'maxspeed:backward': '60' }, [[12.9, 77.49], [12.9, 77.51]]);
  assert.equal(pickRoad([way], at(12.9, 77.5)).limit, 80);
  assert.equal(pickRoad([way], at(12.9, 77.5, { heading: 270 })).limit, 60);
});

test('no road nearby gives no limit', () => {
  assert.equal(pickRoad([eastWest], at(12.95, 77.5)), null);
});

test('warns on the second fix over the limit, then every 30 s, and resets below it', () => {
  const fix = (state, speed, now, estimated = false) => nextOverspeed(state, { speed, limit: 50, estimated, now });
  let r = fix(undefined, 70, 0);
  assert.equal(r.warn, false);
  r = fix(r.state, 70, 3000);
  assert.deepEqual([r.warn, r.started], [true, true]);
  r = fix(r.state, 70, 6000);
  assert.equal(r.warn, false);
  r = fix(r.state, 70, 33000);
  assert.deepEqual([r.warn, r.started], [true, false]);
  r = fix(r.state, 45, 36000);
  assert.deepEqual([r.over, r.state.count], [false, 0]);
});

test('small GPS errors do not warn, and estimates allow more room', () => {
  const over = (speed, estimated) => nextOverspeed(undefined, { speed, limit: 50, estimated, now: 0 }).over;
  assert.equal(over(54, false), false);
  assert.equal(over(57, false), true);
  assert.equal(over(57, true), false);
  assert.equal(over(NaN, false), false);
});
