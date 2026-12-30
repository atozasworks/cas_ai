/**
 * Looking things up in the vehicle catalogue (type → make → model).
 * No database here: services/vehicleCatalogService.js reads and stores the catalogue.
 */
const { BASE_TYPES, TYPES, LEGACY_CATEGORY, MAKES, MAKE_ALIASES, catalogKey } = require('../data/vehicleCatalog');

const tidy = (text) => String(text).trim().replace(/\s+/g, ' ');

/** The names a make is also known by, as make key → alias keys. */
const ALIAS_KEYS = new Map();
Object.entries(MAKE_ALIASES).forEach(([alias, names]) => {
  names.forEach((name) => {
    const key = catalogKey(name);
    ALIAS_KEYS.set(key, [...(ALIAS_KEYS.get(key) || []), alias]);
  });
});

/**
 * @param types [{ key, label, baseType }] in the order to show them
 * @param makes [{ vehicleType, name, models: [{ name }] }] in the order to show them
 * @returns the catalogue with every duplicate and unusable entry left out
 */
function buildCatalog(types, makes) {
  const catalog = { types: [], typeByKey: new Map(), makes: new Map() };

  types.forEach((type) => {
    const key = String(type.key || '').trim().toLowerCase();
    if (!key || catalog.typeByKey.has(key) || !BASE_TYPES.includes(type.baseType)) return;
    const entry = { key, label: tidy(type.label || key), baseType: type.baseType };
    catalog.types.push(entry);
    catalog.typeByKey.set(key, entry);
    catalog.makes.set(key, []);
  });

  makes.forEach((make) => {
    const list = catalog.makes.get(make.vehicleType);
    const key = catalogKey(make.name);
    if (!list || !key || list.some((known) => known.key === key)) return;
    const models = [];
    (make.models || []).forEach((model) => {
      const modelKey = catalogKey(model && model.name);
      if (modelKey && !models.some((known) => known.key === modelKey)) models.push({ name: tidy(model.name), key: modelKey });
    });
    list.push({ name: tidy(make.name), key, models });
  });

  return catalog;
}

/** The make of the catalogue that the text means, or null for a make it does not have. */
function findMake(catalog, typeKey, text) {
  const list = catalog.makes.get(typeKey) || [];
  const key = catalogKey(text);
  if (!key) return null;
  const direct = list.find((make) => make.key === key);
  if (direct) return direct;
  for (const name of MAKE_ALIASES[key] || []) {
    const aliased = list.find((make) => make.key === catalogKey(name));
    if (aliased) return aliased;
  }
  return null;
}

/**
 * The model of that make which the text means, or null.
 * "Tata Prima" is the Prima: a make's name in front of the model is ignored.
 */
function findModel(make, text, typedMake) {
  const key = catalogKey(text);
  if (!make || !key) return null;
  const prefixes = [...new Set([make.key, catalogKey(typedMake), ...(ALIAS_KEYS.get(make.key) || [])])].filter(Boolean);
  const without = (value) => prefixes
    .filter((prefix) => value.startsWith(prefix) && value.length > prefix.length)
    .map((prefix) => value.slice(prefix.length));
  const wanted = new Set([key, ...without(key)]);
  return make.models.find((model) => wanted.has(model.key))
    || make.models.find((model) => without(model.key).some((short) => wanted.has(short)))
    || null;
}

/**
 * What to save for a vehicle: the chosen type, its broad class, and the make and model
 * spelled as the catalogue spells them. A make or model the catalogue does not have is kept
 * as typed, so "Other" entries are saved and an entry already listed is never doubled.
 *
 * @param input { category?, type?, make?, model? } — `type` alone comes from older app versions
 * @returns { category, type, make?, model? }, or null when the vehicle type is unknown
 */
function resolveVehicle(catalog, input) {
  const wanted = input.category ? String(input.category).trim().toLowerCase() : LEGACY_CATEGORY[input.type];
  const type = catalog.typeByKey.get(wanted);
  if (!type) return null;

  const resolved = { category: type.key, type: type.baseType };
  const hasMake = input.make !== undefined && input.make !== null;
  const hasModel = input.model !== undefined && input.model !== null;
  const make = hasMake ? findMake(catalog, type.key, input.make) : null;
  if (hasMake) resolved.make = make ? make.name : tidy(input.make);
  if (hasModel) {
    const model = findModel(make, input.model, input.make);
    resolved.model = model ? model.name : tidy(input.model);
  }
  return resolved;
}

/** What the app receives: { types, makes: { [type]: [{ name, models: [name] }] }, aliases }. */
function toPublic(catalog, filter = {}) {
  const only = filter.type ? String(filter.type).trim().toLowerCase() : null;
  const makes = {};
  catalog.types.forEach((type) => {
    if (only && type.key !== only) return;
    const found = filter.make ? [findMake(catalog, type.key, filter.make)].filter(Boolean) : catalog.makes.get(type.key);
    makes[type.key] = found.map((make) => ({ name: make.name, models: make.models.map((model) => model.name) }));
  });
  return { types: catalog.types, makes, aliases: MAKE_ALIASES };
}

/** The catalogue as built in, without anything added in the database. */
const builtInCatalog = () => buildCatalog(TYPES, MAKES);

module.exports = { catalogKey, buildCatalog, builtInCatalog, findMake, findModel, resolveVehicle, toPublic };
