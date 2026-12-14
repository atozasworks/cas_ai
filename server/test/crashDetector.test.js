const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateCrash } = require('../utils/crashDetector');

test('strong impact followed by a stop is a crash', () => {
  const r = evaluateCrash({ impactG: 5, speedBeforeKmh: 50, speedNowKmh: 0 });
  assert.equal(r.crash, true);
  assert.equal(r.severity, 'severe');
});

test('very strong impact is rated critical', () => {
  const r = evaluateCrash({ impactG: 9, speedBeforeKmh: 70, speedNowKmh: 3 });
  assert.equal(r.crash, true);
  assert.equal(r.severity, 'critical');
});

test('phone dropped in a moving vehicle is not a crash', () => {
  const r = evaluateCrash({ impactG: 6, speedBeforeKmh: 50, speedNowKmh: 48 });
  assert.equal(r.crash, false);
  assert.equal(r.reason, 'vehicle_kept_moving');
});

test('phone dropped while standing still is not a crash', () => {
  const r = evaluateCrash({ impactG: 7, speedBeforeKmh: 0, speedNowKmh: 0 });
  assert.equal(r.crash, false);
  assert.equal(r.reason, 'not_moving_before_impact');
});

test('hard braking without an impact is not a crash', () => {
  const r = evaluateCrash({ impactG: 1.2, speedBeforeKmh: 60, speedNowKmh: 0 });
  assert.equal(r.crash, false);
  assert.equal(r.reason, 'impact_too_weak');
});

test('large speed loss counts even if not fully stopped', () => {
  const r = evaluateCrash({ impactG: 5, speedBeforeKmh: 80, speedNowKmh: 25 });
  assert.equal(r.crash, true);
});

test('missing sensor data never triggers a crash', () => {
  assert.equal(evaluateCrash({ speedBeforeKmh: 50, speedNowKmh: 0 }).crash, false);
  assert.equal(evaluateCrash({ impactG: 'abc', speedBeforeKmh: 50, speedNowKmh: 0 }).crash, false);
});

test('thresholds can be overridden', () => {
  const r = evaluateCrash({ impactG: 2.5, speedBeforeKmh: 30, speedNowKmh: 0 }, { impactG: 2 });
  assert.equal(r.crash, true);
});
