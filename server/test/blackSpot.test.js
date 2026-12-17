const test = require('node:test');
const assert = require('node:assert/strict');
const { alertDistanceForSpeed, parseBlackSpotCsv } = require('../utils/blackSpot');

test('slow vehicles are warned from the minimum distance', () => {
  assert.equal(alertDistanceForSpeed(0), 300);
  assert.equal(alertDistanceForSpeed(30), 300);
});

test('faster vehicles are warned from further away', () => {
  assert.equal(alertDistanceForSpeed(90), 500);
  assert.equal(alertDistanceForSpeed(400), 1000);
});

test('bad speed values fall back to the minimum distance', () => {
  assert.equal(alertDistanceForSpeed(undefined), 300);
  assert.equal(alertDistanceForSpeed('abc'), 300);
  assert.equal(alertDistanceForSpeed(-20), 300);
});

test('csv with header, optional columns and quoted commas', () => {
  const { spots, errors } = parseBlackSpotCsv([
    'name,latitude,longitude,reason,severity',
    'Nelamangala Junction,13.0979,77.3930,Unsignalled junction,high',
    '"Curve near lake, NH48",13.2000,77.3000,"Blind curve, no lights",medium',
    'Bridge approach,12.9716,77.5946',
    '',
  ].join('\n'));
  assert.deepEqual(errors, []);
  assert.equal(spots.length, 3);
  assert.equal(spots[1].name, 'Curve near lake, NH48');
  assert.equal(spots[1].reason, 'Blind curve, no lights');
  assert.equal(spots[1].severity, 'medium');
  assert.equal(spots[2].reason, '');
  assert.equal(spots[2].severity, 'high');
});

test('csv without a header is read from the first line', () => {
  const { spots } = parseBlackSpotCsv('Spot A,12.5,77.5');
  assert.equal(spots.length, 1);
  assert.equal(spots[0].latitude, 12.5);
});

test('bad rows are reported with their line number and skipped', () => {
  const { spots, errors } = parseBlackSpotCsv([
    'Good,12.5,77.5',
    'Bad latitude,95,77.5',
    ',12.5,77.5',
    'No longitude,12.5',
  ].join('\n'));
  assert.equal(spots.length, 1);
  assert.deepEqual(errors.map((e) => e.line), [2, 3, 4]);
});
