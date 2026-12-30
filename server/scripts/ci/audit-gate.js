const { spawnSync } = require('child_process');

const dir = process.argv[2];
const failAt = process.argv[3] || 'critical';
const rank = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };
const levels = ['critical', 'high', 'moderate', 'low', 'info'];

/*
 * Advisories that cannot reach this app. Each entry gives its reason and must be removed when
 * the package is updated.
 *
 * GHSA-qmhq-mh7j-xr7c (mongodb, critical): a crafted DNS SRV record can redirect a
 * mongodb+srv:// connection. The advisory says mongodb:// connections are not affected, and this
 * app connects with mongodb:// (deploy/SETUP.md); config/database.js logs an error if it is ever
 * started with mongodb+srv://. Fixed only in mongodb 7.8, which needs Mongoose 9.
 */
const ACCEPTED = new Set(['GHSA-qmhq-mh7j-xr7c'].map((id) => id.toLowerCase()));

if (!dir) {
  console.error('Usage: node audit-gate.js <directory> [critical|high|moderate|low]');
  process.exit(1);
}

// npm is npm.cmd on Windows and only starts through a shell there.
const result = spawnSync('npm', ['audit', '--omit=dev', '--json'], {
  cwd: dir,
  encoding: 'utf8',
  shell: process.platform === 'win32',
  maxBuffer: 64 * 1024 * 1024,
});

let report;
try {
  const raw = result.stdout || '';
  const start = raw.indexOf('{');
  report = JSON.parse(start >= 0 ? raw.slice(start) : '{}');
} catch (err) {
  console.error(result.stderr || err.message);
  process.exit(1);
}

// No report is not a clean report: npm did not run, or the registry gave no answer.
if (!report.metadata || !report.metadata.vulnerabilities || !report.vulnerabilities) {
  console.error(`npm audit gave no report for ${dir}. ${String(result.stderr || result.error || '').trim().slice(0, 300)}`);
  process.exit(1);
}

const advisoryId = (via) => (String(via.url || '').match(/GHSA(-[0-9a-z]{4}){3}/i) || [''])[0].toLowerCase();
const packages = report.vulnerabilities;
const acceptedSeen = new Set();

// A package is as bad as its worst advisory that is not accepted, or the worst package it gets one from.
const severityOf = (name, trail = new Set()) => {
  const entry = packages[name];
  if (!entry || trail.has(name)) return null;
  trail.add(name);
  let worst = null;
  for (const via of entry.via || []) {
    let level;
    if (typeof via === 'string') {
      level = severityOf(via, trail);
    } else if (ACCEPTED.has(advisoryId(via))) {
      acceptedSeen.add(advisoryId(via));
      continue;
    } else {
      level = via.severity;
    }
    if (level && (worst === null || rank[level] > rank[worst])) worst = level;
  }
  return worst;
};

const counts = {};
for (const name of Object.keys(packages)) {
  const level = severityOf(name);
  if (level) counts[level] = (counts[level] || 0) + 1;
}

let detail = ['critical', 'high', 'moderate', 'low']
  .map((level) => `${counts[level] || 0} ${level}`)
  .join(', ');
if (acceptedSeen.size) detail += `; accepted ${[...acceptedSeen].join(' ').replace(/ghsa/g, 'GHSA')}`;
console.log(detail);

const worst = levels.find((level) => (counts[level] || 0) > 0);
if (worst && rank[worst] >= rank[failAt]) {
  console.error(`Audit failed: ${worst} findings are at or above ${failAt}.`);
  process.exit(1);
}
