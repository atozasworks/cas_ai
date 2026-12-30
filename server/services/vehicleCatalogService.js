/**
 * The vehicle catalogue (type → make → model) that the vehicle form chooses from.
 *
 * It is kept in MongoDB (VehicleType, VehicleMake), so it can grow without a release.
 * The built-in entries of data/vehicleCatalog are copied there the first time the
 * catalogue is asked for; what was added in the database by hand is kept. When the
 * database cannot be read, the built-in entries alone are used.
 */
const crypto = require('crypto');
const VehicleType = require('../models/VehicleType');
const VehicleMake = require('../models/VehicleMake');
const logger = require('../middleware/logger');
const seed = require('../data/vehicleCatalog');
const { catalogKey, buildCatalog, builtInCatalog } = require('../utils/vehicleCatalog');

/** How long a loaded catalogue is used before the database is read again. */
const REFRESH_MS = 5 * 60 * 1000;

let cached = null; // { catalog, at }
let loading = null;
let seeded = false;

const idOf = (make) => `${make.vehicleType}|${catalogKey(make.name)}`;
const hashOf = (entry) => crypto.createHash('sha1').update(JSON.stringify([entry.name, entry.order, entry.models])).digest('hex');
const byOrder = (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity);

/** Brings the built-in entries in the database up to date. Writes nothing when they already are. */
async function copySeedToDatabase() {
  const [types, makes] = await Promise.all([VehicleType.find().lean(), VehicleMake.find().lean()]);

  const typeOps = [];
  seed.TYPES.forEach(({ key, label, baseType }, order) => {
    const have = types.find((type) => type.key === key);
    if (!have) {
      typeOps.push({ updateOne: { filter: { key }, update: { $setOnInsert: { label, baseType, order, source: 'seed', isActive: true } }, upsert: true } });
    } else if (have.source === 'seed' && (have.label !== label || have.baseType !== baseType || have.order !== order)) {
      typeOps.push({ updateOne: { filter: { _id: have._id }, update: { $set: { label, baseType, order } } } });
    }
  });

  const makeOps = [];
  const have = new Map(makes.map((make) => [idOf(make), make]));
  const wanted = new Set();
  seed.MAKES.forEach((entry) => {
    wanted.add(idOf(entry));
    const seedHash = hashOf(entry);
    const models = entry.models.map((model) => ({ ...model, seed: true }));
    const stored = have.get(idOf(entry));
    if (!stored) {
      makeOps.push({
        updateOne: {
          filter: { vehicleType: entry.vehicleType, name: entry.name },
          update: { $setOnInsert: { models, order: entry.order, source: 'seed', seedHash, isActive: true } },
          upsert: true,
        },
      });
    } else if (stored.seedHash !== seedHash) {
      const builtIn = new Set(entry.models.map((model) => catalogKey(model.name)));
      const added = (stored.models || []).filter((model) => !model.seed && !builtIn.has(catalogKey(model.name)));
      makeOps.push({
        updateOne: {
          filter: { _id: stored._id },
          update: { $set: { name: entry.name, order: entry.order, seedHash, models: [...models, ...added] } },
        },
      });
    }
  });
  // A built-in make that was taken out of data/vehicleCatalog.
  makes.filter((make) => make.source === 'seed' && !wanted.has(idOf(make)))
    .forEach((make) => makeOps.push({ deleteOne: { filter: { _id: make._id } } }));

  if (typeOps.length) await VehicleType.bulkWrite(typeOps, { ordered: false });
  if (makeOps.length) await VehicleMake.bulkWrite(makeOps, { ordered: false });
  if (typeOps.length || makeOps.length) {
    logger.info(`Vehicle catalogue: ${typeOps.length} type and ${makeOps.length} make entries brought up to date`);
  }
}

async function load() {
  let catalog;
  try {
    if (!seeded) {
      await copySeedToDatabase();
      seeded = true;
    }
    const [types, makes] = await Promise.all([
      VehicleType.find({ isActive: { $ne: false } }).lean(),
      VehicleMake.find({ isActive: { $ne: false } }).lean(),
    ]);
    catalog = buildCatalog(types.sort(byOrder), makes.sort(byOrder));
    if (!catalog.types.length) catalog = builtInCatalog();
  } catch (err) {
    logger.warn(`Vehicle catalogue: database not used (${err.message})`);
    catalog = cached ? cached.catalog : builtInCatalog();
  }
  cached = { catalog, at: Date.now() };
  return catalog;
}

/** The catalogue to choose from and to check a vehicle against. */
async function getCatalog() {
  if (cached && Date.now() - cached.at < REFRESH_MS) return cached.catalog;
  if (!loading) loading = load().finally(() => { loading = null; });
  return loading;
}

module.exports = { getCatalog };
