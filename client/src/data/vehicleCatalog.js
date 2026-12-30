/**
 * The vehicle types of the vehicle form, and how a saved vehicle fits the catalogue.
 *
 * The makes and models of each type are not in this file: they come from the server
 * (GET /vehicles/catalog), where the catalogue is kept and can grow. The types are listed
 * here too, so that their names are translated with the rest of the app and a vehicle's
 * type can be shown before the catalogue has loaded. `baseType` is the broad class the
 * map, the ride mode and the ambulance siren work with (Vehicle.type).
 * server/test/vehicleCatalog.test.js keeps this list in step with the server's.
 */
export const VEHICLE_TYPES = [
  { label: 'Car', value: 'car', baseType: 'car' },
  { label: 'SUV', value: 'suv', baseType: 'car' },
  { label: 'MUV / MPV', value: 'muv', baseType: 'car' },
  { label: 'Pickup Truck', value: 'pickup', baseType: 'truck' },
  { label: 'Motorcycle', value: 'motorcycle', baseType: 'motorcycle' },
  { label: 'Scooter', value: 'scooter', baseType: 'motorcycle' },
  { label: 'Electric Motorcycle', value: 'electric_motorcycle', baseType: 'motorcycle' },
  { label: 'Electric Scooter', value: 'electric_scooter', baseType: 'motorcycle' },
  { label: 'Bicycle', value: 'bicycle', baseType: 'bicycle' },
  { label: 'Electric Bicycle', value: 'electric_bicycle', baseType: 'bicycle' },
  { label: 'Auto Rickshaw', value: 'auto_rickshaw', baseType: 'car' },
  { label: 'E-Rickshaw', value: 'e_rickshaw', baseType: 'car' },
  { label: 'Truck / Lorry', value: 'truck', baseType: 'truck' },
  { label: 'Bus', value: 'bus', baseType: 'bus' },
  { label: 'School Bus', value: 'school_bus', baseType: 'bus' },
  { label: 'Van', value: 'van', baseType: 'car' },
  { label: 'Tempo Traveller', value: 'tempo_traveller', baseType: 'bus' },
  { label: 'Tractor', value: 'tractor', baseType: 'truck' },
  { label: 'Trailer', value: 'trailer', baseType: 'truck' },
  { label: 'Ambulance', value: 'ambulance', baseType: 'emergency' },
  { label: 'Fire Engine', value: 'fire_engine', baseType: 'truck' },
  { label: 'Police Vehicle', value: 'police_vehicle', baseType: 'car' },
  { label: 'Military Vehicle', value: 'military_vehicle', baseType: 'truck' },
  { label: 'Construction Vehicle', value: 'construction_vehicle', baseType: 'truck' },
  { label: 'Agricultural Vehicle', value: 'agricultural_vehicle', baseType: 'truck' },
  { label: 'Garbage Truck', value: 'garbage_truck', baseType: 'truck' },
  { label: 'Crane', value: 'crane', baseType: 'truck' },
  { label: 'Other', value: 'other', baseType: 'car' },
];

/** The last choice of every list: the user types the make or model instead. */
export const OTHER = 'Other';

/** A vehicle saved before the types above existed has only its class. */
const LEGACY_CATEGORY = { car: 'car', truck: 'truck', motorcycle: 'motorcycle', bus: 'bus', bicycle: 'bicycle', emergency: 'ambulance' };

const BUILT_IN = VEHICLE_TYPES.map(({ label, value, baseType }) => ({ key: value, label, baseType }));

/** "Wagon R", "WagonR" and "wagon-r" are one entry. "S1 X" and "S1 X+" are two. */
export const catalogKey = (text) => String(text == null ? '' : text).toLowerCase().replace(/\+/g, 'plus').replace(/[^a-z0-9]+/g, '');

/**
 * Makes the server's answer ready for looking things up.
 * Without an answer only the vehicle types are known, and every make is typed by hand.
 */
export function prepareCatalog(answer) {
  const types = answer?.types?.length ? answer.types : BUILT_IN;
  const aliases = answer?.aliases || {};
  const aliasKeys = new Map();
  Object.entries(aliases).forEach(([alias, names]) => {
    names.forEach((name) => {
      const key = catalogKey(name);
      aliasKeys.set(key, [...(aliasKeys.get(key) || []), alias]);
    });
  });
  const makes = new Map(types.map((type) => [
    type.key,
    (answer?.makes?.[type.key] || []).map((make) => ({
      name: make.name,
      key: catalogKey(make.name),
      models: (make.models || []).map((name) => ({ name, key: catalogKey(name) })),
    })),
  ]));
  return { types, typeByKey: new Map(types.map((type) => [type.key, type])), makes, aliases, aliasKeys };
}

const TYPES_ONLY = prepareCatalog(null);
const known = (catalog) => catalog || TYPES_ONLY;

/** The vehicle type a saved vehicle has: the one chosen, or the one its class stood for. */
export function categoryOf(vehicle, catalog) {
  const { typeByKey } = known(catalog);
  if (vehicle?.category && typeByKey.has(vehicle.category)) return vehicle.category;
  return LEGACY_CATEGORY[vehicle?.type] || (vehicle?.category ? vehicle.category : 'other');
}

export function vehicleTypeLabel(vehicle, catalog) {
  const category = categoryOf(vehicle, catalog);
  return known(catalog).typeByKey.get(category)?.label || category;
}

export const typeLabels = (catalog) => known(catalog).types.map((type) => type.label);
export const typeLabelOf = (catalog, category) => known(catalog).typeByKey.get(category)?.label || '';
export const typeKeyOf = (catalog, label) => known(catalog).types.find((type) => type.label === label)?.key || '';
export const baseTypeOf = (catalog, category) => known(catalog).typeByKey.get(category)?.baseType || 'car';

function findMake(catalog, category, text) {
  const list = catalog.makes.get(category) || [];
  const key = catalogKey(text);
  if (!key) return null;
  const direct = list.find((make) => make.key === key);
  if (direct) return direct;
  const names = (catalog.aliases[key] || []).map(catalogKey);
  return names.map((name) => list.find((make) => make.key === name)).find(Boolean) || null;
}

/** "Tata Prima" is the Prima: a make's name in front of the model is ignored. */
function findModel(catalog, make, text, typedMake) {
  const key = catalogKey(text);
  if (!make || !key) return null;
  const prefixes = [...new Set([make.key, catalogKey(typedMake), ...(catalog.aliasKeys.get(make.key) || [])])].filter(Boolean);
  const without = (value) => prefixes
    .filter((prefix) => value.startsWith(prefix) && value.length > prefix.length)
    .map((prefix) => value.slice(prefix.length));
  const wanted = new Set([key, ...without(key)]);
  return make.models.find((model) => wanted.has(model.key))
    || make.models.find((model) => without(model.key).some((short) => wanted.has(short)))
    || null;
}

/** The makes to choose from for a vehicle type, ending with Other. */
export function makeOptions(catalog, category) {
  if (!category) return [];
  return [...(known(catalog).makes.get(category) || []).map((make) => make.name), OTHER];
}

/** The models of that make for that vehicle type, ending with Other. */
export function modelOptions(catalog, category, makeName) {
  if (!category || !makeName) return [];
  const make = makeName === OTHER ? null : findMake(known(catalog), category, makeName);
  return [...(make ? make.models.map((model) => model.name) : []), OTHER];
}

/**
 * The type, make and model of a saved vehicle as the form shows them. A make or model the
 * catalogue does not have is "Other" with the saved text beside it, so nothing is lost.
 *
 * A vehicle saved before the catalogue has only its class: "car" then also covered SUVs and
 * MUVs, so its make and model are looked for in every type of that class.
 */
export function toFormFields(vehicle, catalog) {
  const all = known(catalog);
  const savedMake = String(vehicle?.make || '').trim();
  const savedModel = String(vehicle?.model || '').trim();
  let category = categoryOf(vehicle, all);

  if (!vehicle?.category && savedMake) {
    const sameClass = all.types.filter((type) => type.baseType === vehicle?.type).map((type) => type.key);
    const candidates = [category, ...sameClass.filter((key) => key !== category)];
    const fits = (key, needModel) => {
      const make = findMake(all, key, savedMake);
      return make && (!needModel || findModel(all, make, savedModel, savedMake));
    };
    category = candidates.find((key) => fits(key, true)) || candidates.find((key) => fits(key, false)) || category;
  }

  const fields = { category, make: '', customMake: '', model: '', customModel: '' };
  if (!savedMake && !savedModel) return fields;

  const make = savedMake ? findMake(all, category, savedMake) : null;
  if (make) fields.make = make.name;
  else Object.assign(fields, { make: OTHER, customMake: savedMake });

  const model = findModel(all, make, savedModel, savedMake);
  if (model) fields.model = model.name;
  else if (savedModel || !make) Object.assign(fields, { model: OTHER, customModel: savedModel });
  return fields;
}
