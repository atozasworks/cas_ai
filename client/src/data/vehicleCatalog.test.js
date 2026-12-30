import {
  OTHER, VEHICLE_TYPES, prepareCatalog, categoryOf, vehicleTypeLabel, typeLabels, typeKeyOf, typeLabelOf, baseTypeOf,
  makeOptions, modelOptions, toFormFields, catalogKey,
} from './vehicleCatalog';

// The server's answer, cut down to a few entries.
const catalog = prepareCatalog({
  types: [
    ...VEHICLE_TYPES.map(({ label, value, baseType }) => ({ key: value, label, baseType })),
    { key: 'hovercraft', label: 'Hovercraft', baseType: 'car' },
  ],
  makes: {
    car: [
      { name: 'Maruti Suzuki', models: ['Swift', 'Wagon R'] },
      { name: 'Honda', models: ['City', 'Amaze'] },
    ],
    suv: [
      { name: 'Maruti Suzuki', models: ['Brezza'] },
      { name: 'Kia', models: ['Seltos'] },
      { name: 'Mahindra', models: ['Scorpio-N'] },
    ],
    motorcycle: [{ name: 'Honda', models: ['Shine'] }, { name: 'BMW Motorrad', models: ['G 310 RR'] }],
    electric_scooter: [{ name: 'Ola Electric', models: ['S1 X', 'S1 X+'] }],
    truck: [{ name: 'Tata Motors', models: ['Prima', 'Signa'] }],
    bicycle: [{ name: 'Hero Cycles', models: ['Sprint'] }],
    ambulance: [{ name: 'Force Motors', models: ['Traveller Ambulance'] }],
  },
  aliases: { tata: ['Tata Motors'], force: ['Force Motors'], hero: ['Hero', 'Hero Cycles'], bmw: ['BMW', 'BMW Motorrad'] },
});

test('there are 28 vehicle types, each with a class the rest of the app knows', () => {
  expect(VEHICLE_TYPES).toHaveLength(28);
  expect(new Set(VEHICLE_TYPES.map((type) => type.value)).size).toBe(28);
  VEHICLE_TYPES.forEach((type) => expect(['car', 'truck', 'motorcycle', 'bus', 'emergency', 'bicycle']).toContain(type.baseType));
  expect(VEHICLE_TYPES.filter((type) => type.baseType === 'emergency').map((type) => type.value)).toEqual(['ambulance']);
});

test('a vehicle shows the type that was chosen, and an old one the type its class stood for', () => {
  expect(vehicleTypeLabel({ type: 'car', category: 'suv' })).toBe('SUV');
  expect(vehicleTypeLabel({ type: 'motorcycle', category: 'electric_scooter' })).toBe('Electric Scooter');
  expect(vehicleTypeLabel({ type: 'car' })).toBe('Car');
  expect(vehicleTypeLabel({ type: 'truck' })).toBe('Truck / Lorry');
  expect(vehicleTypeLabel({ type: 'emergency' })).toBe('Ambulance');
  expect(categoryOf({ type: 'bicycle' })).toBe('bicycle');
  // A type added on the server is known once the catalogue has loaded.
  expect(vehicleTypeLabel({ type: 'car', category: 'hovercraft' })).toBe('Car');
  expect(vehicleTypeLabel({ type: 'car', category: 'hovercraft' }, catalog)).toBe('Hovercraft');
});

test('the type list works before the catalogue has loaded', () => {
  expect(typeLabels(null)).toEqual(VEHICLE_TYPES.map((type) => type.label));
  expect(typeLabels(catalog)).toHaveLength(29);
  expect(typeKeyOf(null, 'MUV / MPV')).toBe('muv');
  expect(typeKeyOf(null, 'Nothing')).toBe('');
  expect(typeLabelOf(null, 'e_rickshaw')).toBe('E-Rickshaw');
  expect(typeLabelOf(null, '')).toBe('');
  expect(baseTypeOf(null, 'tractor')).toBe('truck');
  expect(baseTypeOf(catalog, 'ambulance')).toBe('emergency');
});

test('makes follow the vehicle type, models follow the make, and both end with Other', () => {
  expect(makeOptions(catalog, '')).toEqual([]);
  expect(makeOptions(catalog, 'car')).toEqual(['Maruti Suzuki', 'Honda', OTHER]);
  expect(makeOptions(catalog, 'suv')).toEqual(['Maruti Suzuki', 'Kia', 'Mahindra', OTHER]);
  expect(makeOptions(catalog, 'other')).toEqual([OTHER]);

  expect(modelOptions(catalog, 'car', '')).toEqual([]);
  expect(modelOptions(catalog, 'car', 'Maruti Suzuki')).toEqual(['Swift', 'Wagon R', OTHER]);
  expect(modelOptions(catalog, 'suv', 'Maruti Suzuki')).toEqual(['Brezza', OTHER]);
  expect(modelOptions(catalog, 'car', 'Honda')).toEqual(['City', 'Amaze', OTHER]);
  expect(modelOptions(catalog, 'motorcycle', 'Honda')).toEqual(['Shine', OTHER]);
  expect(modelOptions(catalog, 'car', OTHER)).toEqual([OTHER]);
  // Without the catalogue every make and model is typed.
  expect(makeOptions(null, 'car')).toEqual([OTHER]);
  expect(modelOptions(null, 'car', OTHER)).toEqual([OTHER]);
});

test('names are compared without spaces, case and dashes, but a plus counts', () => {
  expect(catalogKey(' Wagon-R ')).toBe(catalogKey('wagonr'));
  expect(catalogKey('S1 X+')).not.toBe(catalogKey('S1 X'));
  expect(catalogKey(null)).toBe('');
});

describe('opening a saved vehicle in the form', () => {
  test('a vehicle saved with the catalogue', () => {
    expect(toFormFields({ type: 'car', category: 'suv', make: 'Kia', model: 'Seltos' }, catalog))
      .toEqual({ category: 'suv', make: 'Kia', customMake: '', model: 'Seltos', customModel: '' });
    expect(toFormFields({ type: 'motorcycle', category: 'electric_scooter', make: 'Ola Electric', model: 'S1 X+' }, catalog).model).toBe('S1 X+');
  });

  test('a make or model that is not listed is Other, with the saved text kept', () => {
    expect(toFormFields({ type: 'car', category: 'suv', make: 'Zenvo', model: 'TSR' }, catalog))
      .toEqual({ category: 'suv', make: OTHER, customMake: 'Zenvo', model: OTHER, customModel: 'TSR' });
    expect(toFormFields({ type: 'car', category: 'suv', make: 'Kia', model: 'Sportage' }, catalog))
      .toEqual({ category: 'suv', make: 'Kia', customMake: '', model: OTHER, customModel: 'Sportage' });
    expect(toFormFields({ type: 'car', category: 'other', make: 'Home Built', model: 'Kart' }, catalog))
      .toEqual({ category: 'other', make: OTHER, customMake: 'Home Built', model: OTHER, customModel: 'Kart' });
  });

  test('an old "car" that is an SUV opens as an SUV', () => {
    expect(toFormFields({ type: 'car', make: 'Kia', model: 'Seltos' }, catalog))
      .toEqual({ category: 'suv', make: 'Kia', customMake: '', model: 'Seltos', customModel: '' });
    expect(toFormFields({ type: 'car', make: 'Maruti Suzuki', model: 'Brezza' }, catalog).category).toBe('suv');
    expect(toFormFields({ type: 'car', make: 'Mahindra', model: 'Scorpio N' }, catalog))
      .toEqual({ category: 'suv', make: 'Mahindra', customMake: '', model: 'Scorpio-N', customModel: '' });
    // A car stays a car, and a class is never left: a Honda motorcycle is not looked for among cars.
    expect(toFormFields({ type: 'car', make: 'Maruti Suzuki', model: 'WagonR' }, catalog))
      .toEqual({ category: 'car', make: 'Maruti Suzuki', customMake: '', model: 'Wagon R', customModel: '' });
    expect(toFormFields({ type: 'car', make: 'Honda', model: 'Shine' }, catalog))
      .toEqual({ category: 'car', make: 'Honda', customMake: '', model: OTHER, customModel: 'Shine' });
  });

  test('old spellings of a make, and a make repeated in the model', () => {
    expect(toFormFields({ type: 'truck', make: 'Tata', model: 'Tata Prima' }, catalog))
      .toEqual({ category: 'truck', make: 'Tata Motors', customMake: '', model: 'Prima', customModel: '' });
    expect(toFormFields({ type: 'emergency', make: 'Force', model: 'Traveller Ambulance' }, catalog))
      .toEqual({ category: 'ambulance', make: 'Force Motors', customMake: '', model: 'Traveller Ambulance', customModel: '' });
    expect(toFormFields({ type: 'bicycle', make: 'Hero Cycles', model: 'Hero Sprint' }, catalog).model).toBe('Sprint');
    expect(toFormFields({ type: 'emergency', make: 'Other', model: 'Ambulance' }, catalog))
      .toEqual({ category: 'ambulance', make: OTHER, customMake: 'Other', model: OTHER, customModel: 'Ambulance' });
  });

  test('a vehicle without make or model, and a form without the catalogue', () => {
    expect(toFormFields({ type: 'bus' }, catalog)).toEqual({ category: 'bus', make: '', customMake: '', model: '', customModel: '' });
    expect(toFormFields({ type: 'car', category: 'car', make: 'Honda' }, catalog))
      .toEqual({ category: 'car', make: 'Honda', customMake: '', model: '', customModel: '' });
    expect(toFormFields({ type: 'car', category: 'suv', make: 'Kia', model: 'Seltos' }, null))
      .toEqual({ category: 'suv', make: OTHER, customMake: 'Kia', model: OTHER, customModel: 'Seltos' });
  });
});
