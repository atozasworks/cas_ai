/**
 * Pure helpers for black spot (accident-prone zone) alerts.
 */

const MIN_ALERT_METERS = 300;
const MAX_ALERT_METERS = 1000;
/** Warn early enough that the driver has this long to slow down. */
const WARNING_SECONDS = 20;

/**
 * How far ahead to warn, given the vehicle's speed. Faster vehicles are
 * warned from further away: 300 m up to 54 km/h, rising to 1 km at 180 km/h.
 */
function alertDistanceForSpeed(speedKmh) {
  const speed = Number.isFinite(Number(speedKmh)) ? Math.max(0, Number(speedKmh)) : 0;
  const meters = (speed / 3.6) * WARNING_SECONDS;
  return Math.round(Math.min(MAX_ALERT_METERS, Math.max(MIN_ALERT_METERS, meters)));
}

/** Split one CSV line, honouring double-quoted fields that contain commas. */
function splitCsvLine(line) {
  const cells = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i++; }
      else if (ch === '"') quoted = false;
      else current += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { cells.push(current.trim()); current = ''; }
    else current += ch;
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parse a black spot list. One spot per line:
 *   name, latitude, longitude, reason (optional), severity (optional: high|medium)
 * A header line is allowed and skipped.
 *
 * @param {string} text
 * @returns {{ spots: Array, errors: Array<{line:number, message:string}> }}
 */
function parseBlackSpotCsv(text) {
  const spots = [];
  const errors = [];
  const lines = String(text || '').split(/\r?\n/);

  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const [name, latText, lonText, reason = '', severityText = ''] = splitCsvLine(line);
    const lineNumber = index + 1;

    // Header row: second column is not a number.
    if (spots.length === 0 && errors.length === 0 && latText !== undefined && latText !== '' && Number.isNaN(Number(latText))) {
      return;
    }

    const latitude = Number(latText);
    const longitude = Number(lonText);
    if (!name) {
      errors.push({ line: lineNumber, message: 'Name is missing' });
      return;
    }
    if (latText === undefined || latText === '' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      errors.push({ line: lineNumber, message: 'Latitude must be a number between -90 and 90' });
      return;
    }
    if (lonText === undefined || lonText === '' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      errors.push({ line: lineNumber, message: 'Longitude must be a number between -180 and 180' });
      return;
    }

    const severity = severityText.toLowerCase() === 'medium' ? 'medium' : 'high';
    spots.push({
      name: name.slice(0, 120),
      latitude,
      longitude,
      reason: reason.slice(0, 200),
      severity,
    });
  });

  return { spots, errors };
}

module.exports = {
  alertDistanceForSpeed,
  parseBlackSpotCsv,
  MIN_ALERT_METERS,
  MAX_ALERT_METERS,
};
