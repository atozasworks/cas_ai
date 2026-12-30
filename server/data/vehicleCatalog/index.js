/**
 * The built-in vehicle catalogue: vehicle type → make → models.
 *
 * To add or correct an entry, edit the file of its group below. The server copies the
 * result into MongoDB (services/vehicleCatalogService.js), where more can be added.
 * test/vehicleCatalog.test.js checks that every list is complete and free of duplicates.
 */
const { BASE_TYPES, TYPES, LEGACY_CATEGORY } = require('./types');

const SOURCES = [
  require('./passenger'),
  require('./twoWheelers'),
  require('./cyclesAndThreeWheelers'),
  require('./commercial'),
  require('./farmAndConstruction'),
  require('./special'),
];

/** "Swift +CNG": the fuel of the extra model. */
const FUELS = { ev: 'electric', cng: 'cng', lpg: 'lpg', hybrid: 'hybrid', diesel: 'diesel', petrol: 'petrol' };

/**
 * Other names a make is known by, as catalogKey → the makes it can mean. The first one
 * that exists for the chosen vehicle type is used, so "Hero" is Hero Cycles for a bicycle.
 */
const MAKE_ALIASES = {
  tata: ['Tata Motors'],
  telco: ['Tata Motors'],
  force: ['Force Motors'],
  maruti: ['Maruti Suzuki'],
  marutiudyog: ['Maruti Suzuki'],
  suzuki: ['Maruti Suzuki'],
  mercedes: ['Mercedes-Benz'],
  merc: ['Mercedes-Benz'],
  vw: ['Volkswagen'],
  koda: ['Skoda'], // Škoda
  citron: ['Citroen'], // Citroën
  mgmotor: ['MG'],
  morrisgarages: ['MG'],
  mahindramahindra: ['Mahindra'],
  mahindratractors: ['Mahindra'],
  hero: ['Hero', 'Hero Cycles', 'Hero Vida', 'Hero Lectro'],
  herohonda: ['Hero'],
  heromotocorp: ['Hero'],
  vida: ['Hero Vida'],
  hmsi: ['Honda'],
  hondacars: ['Honda'],
  tvsmotor: ['TVS'],
  bajajauto: ['Bajaj'],
  re: ['Royal Enfield'],
  enfield: ['Royal Enfield'],
  bullet: ['Royal Enfield'],
  bmw: ['BMW', 'BMW Motorrad'],
  ola: ['Ola Electric'],
  atherenergy: ['Ather'],
  simple: ['Simple Energy'],
  atul: ['Atul Auto'],
  euler: ['Euler Motors'],
  kinetic: ['Kinetic', 'Kinetic Green'],
  yc: ['YC Electric'],
  mayuri: ['Saera Electric'],
  saera: ['Saera Electric'],
  lohiaauto: ['Lohia'],
  ape: ['Piaggio'],
  piaggioape: ['Piaggio'],
  leyland: ['Ashok Leyland'],
  eichermotors: ['Eicher'],
  vecv: ['Eicher'],
  daimler: ['BharatBenz'],
  sml: ['SML Isuzu'],
  switch: ['Switch Mobility'],
  cat: ['Caterpillar'],
  hitachi: ['Tata Hitachi'],
  telcon: ['Tata Hitachi'],
  volvo: ['Volvo', 'Volvo Construction Equipment'],
  volvoce: ['Volvo Construction Equipment'],
  hyundai: ['Hyundai', 'Hyundai Construction Equipment'],
  larsentoubro: ['L&T'],
  escorts: ['Escorts Kubota'],
  kubota: ['Escorts Kubota'],
  farmtrac: ['Farmtrac (Escorts Kubota)'],
  powertrac: ['Powertrac (Escorts Kubota)'],
  masseyferguson: ['Massey Ferguson (TAFE)'],
  massey: ['Massey Ferguson (TAFE)'],
  mf: ['Massey Ferguson (TAFE)'],
  deere: ['John Deere'],
  itl: ['Sonalika'],
  hindustan: ['Hindustan Motors'],
  hm: ['Hindustan Motors'],
  rangerover: ['Land Rover'],
  decathlon: ['Btwin'],
  tatastryder: ['Stryder'],
  vfj: ['Vehicle Factory Jabalpur'],
  kalyani: ['Kalyani Strategic Systems'],
  bull: ['Bull Machines'],
  schwing: ['Schwing Stetter'],
};

/** A mistake in the seed files. It stops the server at start and is never shown to a user. */
const seedMistake = (text) => new Error(text);

/** "Wagon R", "WagonR" and "wagon-r" are one entry. "S1 X" and "S1 X+" are two: a plus counts. */
const catalogKey = (text) => String(text == null ? '' : text).toLowerCase().replace(/\+/g, 'plus').replace(/[^a-z0-9]+/g, '');

function expand(token, discontinued) {
  const [base, ...variants] = token.split(' +').map((part) => part.trim());
  const old = discontinued ? { discontinued: true } : {};
  return [
    { name: base, ...old },
    ...variants.map((variant) => {
      const fuel = FUELS[variant.toLowerCase()];
      if (!fuel) throw seedMistake(`Vehicle catalogue: unknown variant "+${variant}" in "${token}"`);
      return { name: `${base} ${variant}`, fuel, ...old };
    }),
  ];
}

function build() {
  const byType = new Map(TYPES.map((type) => [type.key, new Map()]));
  const duplicates = [];

  SOURCES.forEach((source) => {
    Object.entries(source).forEach(([make, perType]) => {
      Object.entries(perType).forEach(([type, lists]) => {
        const makes = byType.get(type);
        if (!makes) throw seedMistake(`Vehicle catalogue: unknown vehicle type "${type}" for ${make}`);
        const makeKey = catalogKey(make);
        if (!makes.has(makeKey)) makes.set(makeKey, { name: make, models: new Map() });
        const entry = makes.get(makeKey);
        const { now = [], old = [] } = Array.isArray(lists) ? { now: lists } : lists;
        const models = [...now.flatMap((token) => expand(token, false)), ...old.flatMap((token) => expand(token, true))];
        models.forEach((model) => {
          const key = catalogKey(model.name);
          if (entry.models.has(key)) duplicates.push(`${type} / ${make} / ${model.name}`);
          else entry.models.set(key, model);
        });
      });
    });
  });

  const makes = [];
  byType.forEach((entries, vehicleType) => {
    entries.forEach((entry) => {
      makes.push({ vehicleType, name: entry.name, order: makes.length, models: [...entry.models.values()] });
    });
  });
  return { makes, duplicates };
}

const { makes: MAKES, duplicates: DUPLICATES } = build();

module.exports = { BASE_TYPES, TYPES, LEGACY_CATEGORY, MAKES, MAKE_ALIASES, DUPLICATES, catalogKey };
