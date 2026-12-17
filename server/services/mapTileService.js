/**
 * Roads and zones (schools, hospitals, junctions) around a position, from OpenStreetMap.
 *
 * The public Overpass servers can take many seconds or fail, so a lookup never
 * waits for them: data is fetched per map square in the background, kept in
 * memory and in MongoDB, and the square ahead is fetched before the driver gets there.
 * Only the square is sent out, never a driver's exact position.
 */

const MapTile = require('../models/MapTile');
const config = require('../config');
const { compactWay } = require('../utils/speedLimit');
const { compactZone } = require('../utils/zones');
const logger = require('../middleware/logger');

const TILE_DEG = 0.02;            // about 2 km
const TILE_MARGIN_DEG = 0.003;    // about 300 m, so places just over the edge still match
const LOOK_AHEAD_M = 1500;
const REFRESH_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const RETRY_AFTER_MS = 60 * 1000;
const FETCH_TIMEOUT_MS = 60 * 1000;
const MAX_TILES_IN_MEMORY = 150;
const MAX_PARALLEL_FETCHES = 2;

const tiles = new Map();      // key → { ways, zones, fetchedAt }, oldest use first
const loading = new Map();    // key → Promise
const failedAt = new Map();   // key → time of the last failure
let activeFetches = 0;

const tileIndex = (deg) => Math.floor(deg / TILE_DEG + 1e-9);
const tileKey = (lat, lon) => `${tileIndex(lat)}:${tileIndex(lon)}`;

function remember(key, tile) {
  tiles.delete(key);
  tiles.set(key, tile);
  if (tiles.size > MAX_TILES_IN_MEMORY) tiles.delete(tiles.keys().next().value);
}

async function fetchTile(key) {
  const [row, col] = key.split(':').map(Number);
  const box = [
    row * TILE_DEG - TILE_MARGIN_DEG,
    col * TILE_DEG - TILE_MARGIN_DEG,
    (row + 1) * TILE_DEG + TILE_MARGIN_DEG,
    (col + 1) * TILE_DEG + TILE_MARGIN_DEG,
  ].map((n) => n.toFixed(5)).join(',');
  const query = `[out:json][timeout:50];way["highway"~"^((motorway|trunk|primary|secondary|tertiary)(_link)?|unclassified|residential|living_street)$"](${box});out tags geom;(nwr["amenity"~"^(school|college|university|hospital|clinic)$"](${box});node["highway"~"^(traffic_signals|crossing)$"](${box}););out bb;`;

  const errors = [];
  for (const url of config.map.overpassUrls) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        // Overpass answers 406 to requests without a User-Agent of their own.
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'map-tile-lookup/1.0' },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      // A timeout on their side comes back as 200 with a remark and partial data.
      if (json.remark) throw new Error(json.remark);
      const elements = json.elements || [];
      return {
        ways: elements.map(compactWay).filter(Boolean),
        zones: elements.map(compactZone).filter(Boolean),
      };
    } catch (err) {
      errors.push(`${new URL(url).host}: ${err.message}`);
    }
  }
  throw new Error(errors.join('; ') || 'no Overpass server configured');
}

async function loadTile(key) {
  const saved = tiles.get(key) || await MapTile.findOne({ key }).lean();
  if (saved) {
    remember(key, { ways: saved.ways, zones: saved.zones, fetchedAt: saved.fetchedAt });
    if (Date.now() - new Date(saved.fetchedAt).getTime() < REFRESH_AFTER_MS) return;
  }
  if (activeFetches >= MAX_PARALLEL_FETCHES) return;

  activeFetches += 1;
  try {
    const tile = { ...await fetchTile(key), fetchedAt: new Date() };
    failedAt.delete(key);
    remember(key, tile);
    await MapTile.updateOne({ key }, { $set: tile }, { upsert: true });
  } catch (err) {
    failedAt.set(key, Date.now());
    if (failedAt.size > 1000) failedAt.delete(failedAt.keys().next().value);
    logger.warn(`Map lookup failed: ${err.message}`);
  } finally {
    activeFetches -= 1;
  }
}

/** Start loading a square unless it is fresh, already loading, or failed a moment ago. */
function ensureTile(key) {
  const tile = tiles.get(key);
  if (tile && Date.now() - new Date(tile.fetchedAt).getTime() < REFRESH_AFTER_MS) return null;
  if (loading.has(key)) return loading.get(key);
  if (Date.now() - (failedAt.get(key) || 0) < RETRY_AFTER_MS) return null;
  const job = loadTile(key)
    .catch((err) => logger.warn(`Map cache failed: ${err.message}`))
    .finally(() => loading.delete(key));
  loading.set(key, job);
  return job;
}

/**
 * The map square at a position, answered at once from what is already loaded.
 * Without one, `status` says why: 'loading', or 'unavailable' when the map server failed.
 */
function getTile({ latitude, longitude, heading, speed }) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return { tile: null, status: 'unavailable' };
  const key = tileKey(latitude, longitude);
  ensureTile(key);

  if (Number.isFinite(heading) && speed >= 10) {
    const rad = (heading * Math.PI) / 180;
    const aheadLat = latitude + (LOOK_AHEAD_M * Math.cos(rad)) / 111320;
    const aheadLon = longitude
      + (LOOK_AHEAD_M * Math.sin(rad)) / (111320 * Math.cos((latitude * Math.PI) / 180));
    const aheadKey = tileKey(aheadLat, aheadLon);
    if (aheadKey !== key) ensureTile(aheadKey);
  }

  const tile = tiles.get(key) || null;
  if (tile) remember(key, tile);
  const failed = failedAt.has(key) && !loading.has(key);
  return { tile, status: tile ? 'ok' : (failed ? 'unavailable' : 'loading') };
}

module.exports = { getTile, ensureTile, tileKey };
