const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const seed = require('../data/vehicleCatalog');
const { catalogKey, buildCatalog, builtInCatalog, findMake, findModel, resolveVehicle, toPublic } = require('../utils/vehicleCatalog');
const { schemas } = require('../middleware/validate');

const catalog = builtInCatalog();
const makesOf = (type) => catalog.makes.get(type).map((make) => make.name);
const modelsOf = (type, make) => findMake(catalog, type, make).models.map((model) => model.name);

test('the 28 vehicle types, in the order they are shown', () => {
  assert.deepEqual(catalog.types.map((type) => type.label), [
    'Car', 'SUV', 'MUV / MPV', 'Pickup Truck', 'Motorcycle', 'Scooter', 'Electric Motorcycle', 'Electric Scooter',
    'Bicycle', 'Electric Bicycle', 'Auto Rickshaw', 'E-Rickshaw', 'Truck / Lorry', 'Bus', 'School Bus', 'Van',
    'Tempo Traveller', 'Tractor', 'Trailer', 'Ambulance', 'Fire Engine', 'Police Vehicle', 'Military Vehicle',
    'Construction Vehicle', 'Agricultural Vehicle', 'Garbage Truck', 'Crane', 'Other',
  ]);
  catalog.types.forEach((type) => assert.ok(seed.BASE_TYPES.includes(type.baseType), type.key));
});

test('only an ambulance is an emergency vehicle, and two-wheelers stay two-wheelers', () => {
  const classOf = (key) => catalog.typeByKey.get(key).baseType;
  assert.deepEqual(catalog.types.filter((type) => type.baseType === 'emergency').map((type) => type.key), ['ambulance']);
  ['motorcycle', 'scooter', 'electric_motorcycle', 'electric_scooter'].forEach((key) => assert.equal(classOf(key), 'motorcycle'));
  ['bicycle', 'electric_bicycle'].forEach((key) => assert.equal(classOf(key), 'bicycle'));
  ['bus', 'school_bus', 'tempo_traveller'].forEach((key) => assert.equal(classOf(key), 'bus'));
});

test('every vehicle saved before the catalogue still has a type to show', () => {
  seed.BASE_TYPES.forEach((type) => assert.ok(catalog.typeByKey.has(seed.LEGACY_CATEGORY[type]), type));
});

test('the lists have no duplicate, empty or over-long entry', () => {
  assert.deepEqual(seed.DUPLICATES, []);
  seed.MAKES.forEach((make) => {
    assert.ok(make.models.length > 0, `${make.vehicleType} / ${make.name} has no model`);
    [make.name, ...make.models.map((model) => model.name)].forEach((name) => {
      assert.ok(name && name === name.trim() && name.length <= 50, `${make.vehicleType} / ${make.name} / "${name}"`);
      assert.ok(catalogKey(name), `${make.vehicleType} / ${make.name} / "${name}" has no letters`);
      assert.notEqual(catalogKey(name), 'other', `${make.vehicleType} / ${make.name}: the form adds "Other" itself`);
    });
  });
  // The same after reading it back the way the database copy is read.
  assert.equal([...catalog.makes.values()].flat().length, seed.MAKES.length);
});

test('every type except Other has makes to choose from', () => {
  catalog.types.forEach((type) => {
    if (type.key === 'other') assert.deepEqual(makesOf('other'), []);
    else assert.ok(makesOf(type.key).length >= 3, `${type.key} has ${makesOf(type.key).length} makes`);
  });
});

test('a make is offered only for the vehicle types it builds', () => {
  const offered = (make) => catalog.types.filter((type) => findMake(catalog, type.key, make)?.name === make).map((type) => type.key);
  assert.deepEqual(offered('Royal Enfield'), ['motorcycle', 'police_vehicle', 'military_vehicle']);
  assert.deepEqual(offered('Ather'), ['electric_scooter']);
  assert.deepEqual(offered('JCB'), ['construction_vehicle', 'crane']);
  assert.deepEqual(offered('Swaraj'), ['tractor', 'agricultural_vehicle']);
  assert.deepEqual(offered('Kia'), ['suv', 'muv', 'police_vehicle']);
  assert.ok(!makesOf('car').includes('Hero'));
  assert.ok(!makesOf('motorcycle').includes('Maruti Suzuki'));
  assert.ok(makesOf('car').includes('Honda') && makesOf('motorcycle').includes('Honda') && makesOf('scooter').includes('Honda'));
});

test('a model belongs to its make and its vehicle type', () => {
  const has = (type, make, models) => models.forEach((model) => {
    assert.ok(modelsOf(type, make).includes(model), `${type} / ${make} / ${model}`);
  });
  has('car', 'Maruti Suzuki', ['Alto K10', 'S-Presso', 'Celerio', 'Wagon R', 'Swift', 'Dzire', 'Baleno', 'Maruti 800']);
  has('suv', 'Maruti Suzuki', ['Fronx', 'Brezza', 'Grand Vitara', 'Jimny']);
  has('muv', 'Maruti Suzuki', ['Ertiga', 'XL6', 'Invicto']);
  has('car', 'Hyundai', ['Grand i10 Nios', 'i20', 'Aura', 'Verna', 'Santro']);
  has('suv', 'Hyundai', ['Exter', 'Venue', 'Creta', 'Alcazar', 'Tucson']);
  has('car', 'Tata Motors', ['Tiago', 'Tigor', 'Altroz', 'Indica']);
  has('suv', 'Tata Motors', ['Punch', 'Nexon', 'Curvv', 'Harrier', 'Safari']);
  has('suv', 'Mahindra', ['Bolero', 'Bolero Neo', 'Thar', 'Thar Roxx', 'Scorpio Classic', 'Scorpio-N', 'XUV 3XO', 'XUV700']);
  has('car', 'Honda', ['City', 'Amaze']);
  has('suv', 'Honda', ['Elevate']);
  has('motorcycle', 'Honda', ['Shine', 'SP125']);
  has('scooter', 'Honda', ['Activa', 'Dio']);
  has('motorcycle', 'TVS', ['Raider 125', 'Apache RTR 160', 'Ronin']);
  has('scooter', 'TVS', ['Jupiter', 'Ntorq 125']);
  has('electric_scooter', 'TVS', ['iQube']);
  has('motorcycle', 'Bajaj', ['Pulsar 150', 'Platina 100', 'Dominar 400']);
  has('electric_scooter', 'Bajaj', ['Chetak']);
  has('auto_rickshaw', 'Bajaj', ['RE', 'RE Compact']);
  has('motorcycle', 'Royal Enfield', ['Hunter 350', 'Classic 350', 'Bullet 350', 'Meteor 350', 'Himalayan 450', 'Interceptor 650']);
  has('motorcycle', 'Hero', ['Splendor', 'HF Deluxe', 'Glamour', 'Xtreme', 'Xpulse 200']);
  has('electric_scooter', 'Ather', ['Rizta', '450S', '450X']);
  has('electric_scooter', 'Ola Electric', ['S1 X', 'S1 Pro']);
  has('truck', 'Ashok Leyland', ['Dost', 'Bada Dost', 'Partner', 'Boss', 'Ecomet', 'AVTR']);
  has('truck', 'Eicher', ['Pro 3015', 'Pro 6048']);
  has('bus', 'Eicher', ['Skyline', 'Skyline Pro']);
  has('tempo_traveller', 'Force Motors', ['Traveller', 'Urbania']);
  has('construction_vehicle', 'JCB', ['3DX', '4DX', '430ZX']);
  has('tractor', 'Mahindra', ['265 DI', '275 DI', '575 DI', 'Arjun']);
  has('tractor', 'Swaraj', ['744 FE', '855 FE', '963 FE']);
  assert.ok(!modelsOf('car', 'Maruti Suzuki').includes('Brezza'));
  assert.ok(!modelsOf('motorcycle', 'Honda').includes('City'));
});

test('fuel variants are models of their own', () => {
  const nexon = seed.MAKES.find((make) => make.vehicleType === 'suv' && make.name === 'Tata Motors').models;
  assert.deepEqual(nexon.filter((model) => model.name.startsWith('Nexon')), [
    { name: 'Nexon' }, { name: 'Nexon EV', fuel: 'electric' }, { name: 'Nexon CNG', fuel: 'cng' },
  ]);
  assert.ok(modelsOf('suv', 'Maruti Suzuki').includes('Grand Vitara Hybrid'));
  assert.ok(modelsOf('auto_rickshaw', 'Bajaj').includes('RE Compact LPG'));
  assert.ok(modelsOf('auto_rickshaw', 'Piaggio').includes('Ape City Diesel'));
  assert.equal(seed.MAKES.find((make) => make.name === 'Hindustan Motors').models[0].discontinued, true);
});

test('the chosen type decides the class the rest of the app works with', () => {
  assert.deepEqual(resolveVehicle(catalog, { category: 'suv', make: 'Hyundai', model: 'Creta' }),
    { category: 'suv', type: 'car', make: 'Hyundai', model: 'Creta' });
  assert.deepEqual(resolveVehicle(catalog, { category: 'electric_scooter', make: 'Ather', model: 'Rizta' }),
    { category: 'electric_scooter', type: 'motorcycle', make: 'Ather', model: 'Rizta' });
  assert.equal(resolveVehicle(catalog, { category: 'ambulance' }).type, 'emergency');
  assert.equal(resolveVehicle(catalog, { category: 'tractor' }).type, 'truck');
  // The category wins over a class that does not fit it.
  assert.equal(resolveVehicle(catalog, { category: 'scooter', type: 'car' }).type, 'motorcycle');
  assert.equal(resolveVehicle(catalog, { category: 'spaceship', type: 'car' }), null);
  assert.equal(resolveVehicle(catalog, {}), null);
});

test('an older app version that sends only the class is still understood', () => {
  assert.deepEqual(resolveVehicle(catalog, { type: 'car', make: 'Honda', model: 'City' }),
    { category: 'car', type: 'car', make: 'Honda', model: 'City' });
  assert.deepEqual(resolveVehicle(catalog, { type: 'emergency', make: 'Force', model: 'Traveller Ambulance' }),
    { category: 'ambulance', type: 'emergency', make: 'Force Motors', model: 'Traveller Ambulance' });
  assert.deepEqual(resolveVehicle(catalog, { type: 'truck', make: 'Tata', model: 'Tata Prima' }),
    { category: 'truck', type: 'truck', make: 'Tata Motors', model: 'Prima' });
  assert.deepEqual(resolveVehicle(catalog, { type: 'bicycle', make: 'Hero Cycles', model: 'Hero Sprint' }),
    { category: 'bicycle', type: 'bicycle', make: 'Hero Cycles', model: 'Sprint' });
});

test('a typed make or model that is already listed is not saved a second way', () => {
  assert.deepEqual(resolveVehicle(catalog, { category: 'car', make: '  maruti   suzuki ', model: 'wagonr' }),
    { category: 'car', type: 'car', make: 'Maruti Suzuki', model: 'Wagon R' });
  assert.equal(resolveVehicle(catalog, { category: 'suv', make: 'MAHINDRA', model: 'scorpio n' }).model, 'Scorpio-N');
  assert.equal(resolveVehicle(catalog, { category: 'motorcycle', make: 'Hero Honda', model: 'cd-100' }).make, 'Hero');
  assert.equal(resolveVehicle(catalog, { category: 'motorcycle', make: 'bmw', model: 'G 310 RR' }).make, 'BMW Motorrad');
  assert.equal(resolveVehicle(catalog, { category: 'tractor', make: 'Farmtrac', model: '45 classic' }).make, 'Farmtrac (Escorts Kubota)');
});

test('a make or model that is not listed is kept as typed', () => {
  assert.deepEqual(resolveVehicle(catalog, { category: 'car', make: ' Zenvo  Auto ', model: ' TSR-S ' }),
    { category: 'car', type: 'car', make: 'Zenvo Auto', model: 'TSR-S' });
  assert.deepEqual(resolveVehicle(catalog, { category: 'other', make: 'Home Built', model: 'Go-Kart' }),
    { category: 'other', type: 'car', make: 'Home Built', model: 'Go-Kart' });
  // A listed make with a model of its own that is not listed.
  assert.deepEqual(resolveVehicle(catalog, { category: 'suv', make: 'hyundai', model: 'Bayon' }),
    { category: 'suv', type: 'car', make: 'Hyundai', model: 'Bayon' });
  assert.equal(findModel(null, 'Creta'), null);
  // Nothing is added for a field that was not sent.
  assert.deepEqual(resolveVehicle(catalog, { category: 'bus' }), { category: 'bus', type: 'bus' });
});

test('the app can ask for everything, one type, or one make', () => {
  const all = toPublic(catalog);
  assert.equal(all.types.length, 28);
  assert.deepEqual(Object.keys(all.makes), catalog.types.map((type) => type.key));
  assert.deepEqual(all.makes.other, []);
  assert.ok(all.makes.suv.find((make) => make.name === 'Kia').models.includes('Seltos'));
  assert.deepEqual(all.aliases.tata, ['Tata Motors']);

  assert.deepEqual(Object.keys(toPublic(catalog, { type: 'tractor' }).makes), ['tractor']);
  assert.deepEqual(toPublic(catalog, { type: 'tractor', make: 'swaraj' }).makes.tractor.map((make) => make.name), ['Swaraj']);
  assert.deepEqual(toPublic(catalog, { type: 'tractor', make: 'Ather' }).makes, { tractor: [] });
  assert.deepEqual(toPublic(catalog, { type: 'spaceship' }).makes, {});
});

test('entries added in the database join the list; doubles and broken entries do not', () => {
  const built = buildCatalog(
    [...seed.TYPES, { key: 'hovercraft', label: 'Hovercraft', baseType: 'car' }, { key: 'car', label: 'Car again', baseType: 'car' }, { key: 'rocket', label: 'Rocket', baseType: 'plane' }],
    [
      ...seed.MAKES,
      { vehicleType: 'car', name: 'maruti  suzuki', models: [{ name: 'Swift' }] },
      { vehicleType: 'car', name: 'Local Motors', models: [{ name: 'Rally' }, { name: 'rally' }, { name: '' }, {}] },
      { vehicleType: 'hovercraft', name: 'Griffon', models: [{ name: '2000TD' }] },
      { vehicleType: 'rocket', name: 'Nobody', models: [] },
    ],
  );
  assert.equal(built.types.length, 29);
  assert.equal(built.typeByKey.get('car').label, 'Car');
  assert.equal(built.makes.get('car').filter((make) => catalogKey(make.name) === 'marutisuzuki').length, 1);
  assert.deepEqual(findMake(built, 'car', 'local motors').models.map((model) => model.name), ['Rally']);
  assert.deepEqual(resolveVehicle(built, { category: 'hovercraft', make: 'griffon', model: '2000 td' }),
    { category: 'hovercraft', type: 'car', make: 'Griffon', model: '2000TD' });
});

test('the API takes the chosen type, and still the class alone', () => {
  const body = { plateNumber: 'KA19AB1234', phone: '9876543210' };
  const check = (extra) => schemas.vehicleCreate.validate({ ...body, ...extra }, { abortEarly: false, stripUnknown: true });
  assert.equal(check({ type: 'car', make: 'Honda', model: 'City' }).error, undefined);
  assert.equal(check({ category: 'suv', type: 'car', make: 'Kia', model: 'Seltos' }).error, undefined);
  assert.equal(check({ category: ' SUV ' }).value.category, 'suv');
  assert.ok(check({}).error);
  assert.ok(check({ type: 'spaceship' }).error);
  assert.ok(check({ category: 'bad key!' }).error);
  assert.ok(check({ category: 'car', make: 'x'.repeat(51) }).error);

  const update = (changes) => schemas.vehicleUpdate.validate(changes, { abortEarly: false, stripUnknown: true });
  assert.deepEqual(update({ category: 'scooter', make: 'TVS', model: 'Jupiter', phone: '9876543210' }).error, undefined);
  assert.deepEqual(update({ owner: 'someone', plateNumber: 'KA01AA0001', ambulanceApproval: 'approved', type: 'emergency' }).value, {});
  assert.ok(update({ phone: 'call me' }).error);
});

test('the app shows the same vehicle types as the server knows', (t) => {
  const file = path.join(__dirname, '..', '..', 'client', 'src', 'data', 'vehicleCatalog.js');
  if (!fs.existsSync(file)) return t.skip('the client is not part of this checkout');
  const text = fs.readFileSync(file, 'utf8');
  const listed = [...text.matchAll(/\{ label: '([^']+)', value: '([a-z_]+)', baseType: '([a-z]+)' \}/g)]
    .map(([, label, key, baseType]) => ({ key, label, baseType }));
  assert.deepEqual(listed, seed.TYPES);
});
