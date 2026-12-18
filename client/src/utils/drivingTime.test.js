import { trackDriving, breakDue } from './drivingTime';

const at = (hour, minute = 0) => new Date(2026, 11, 18, hour, minute).getTime();
const MIN = 60000;

/** Runs a trip of [minutes, km/h] parts, one position every 10 s. Returns the minutes of each reminder. */
function drive(start, parts, extra = {}) {
  let state = null; let now = start; let meters = 0;
  const reminders = [];
  for (const [minutes, kmh, gap] of parts) {
    const step = gap ? minutes * MIN : 10000;
    for (let t = 0; t < minutes * MIN; t += step) {
      now += step;
      meters += (kmh * step) / 3600;
      state = trackDriving(state, { latitude: 12.9 + meters / 111195, longitude: 77.5, accuracy: 10, ...extra }, now);
      if (breakDue(state, now) !== null) {
        reminders.push(Math.round((now - start) / MIN));
        state = { ...state, remindedAt: now };
      }
    }
  }
  return reminders;
}

test('by day: after 2 hours, then every 30 minutes', () => {
  expect(drive(at(10), [[115, 60]])).toEqual([]);
  expect(drive(at(10), [[185, 60]])).toEqual([120, 151, 181].map((m) => expect.closeTo(m, -0.7)));
});

test('late at night: after 1 hour', () => {
  expect(drive(at(1), [[65, 60]])).toHaveLength(1);
  expect(drive(at(22, 30), [[85, 60]])).toEqual([]);
  expect(drive(at(22, 30), [[95, 60]])).toHaveLength(1); // midnight passed
});

test('a signal or a traffic stop is not a break, 15 minutes of rest is', () => {
  expect(drive(at(10), [[60, 50], [10, 0], [55, 50]])).toHaveLength(1);
  expect(drive(at(10), [[110, 50], [17, 0], [110, 50]])).toEqual([]);
});

test('walking around during the break is still a break', () => {
  expect(drive(at(10), [[110, 50], [17, 4], [110, 50]])).toEqual([]);
});

test('no reminder while parked', () => {
  expect(drive(at(10), [[115, 50], [60, 0]])).toEqual([]);
});

test('app closed: far away means still driving, same place means rest, hours mean a new start', () => {
  expect(drive(at(10), [[60, 60], [30, 60, true], [35, 60]])).toHaveLength(1);
  expect(drive(at(10), [[110, 60], [30, 0, true], [60, 60]])).toEqual([]);
  expect(drive(at(8), [[60, 60], [240, 60, true], [100, 60]])).toEqual([]);
});

test('inaccurate positions are ignored', () => {
  expect(drive(at(10), [[130, 60]], { accuracy: 900 })).toEqual([]);
});
