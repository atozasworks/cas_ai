/**
 * The vehicle types a user can choose.
 *
 * `baseType` is the broad class the rest of the app works with (map icons, ride mode,
 * the ambulance siren). It is what Vehicle.type holds; the chosen type is Vehicle.category.
 * Only an ambulance is 'emergency': its siren needs the admin's approval.
 */
const BASE_TYPES = ['car', 'truck', 'motorcycle', 'bus', 'emergency', 'bicycle'];

const TYPES = [
  { key: 'car', label: 'Car', baseType: 'car' },
  { key: 'suv', label: 'SUV', baseType: 'car' },
  { key: 'muv', label: 'MUV / MPV', baseType: 'car' },
  { key: 'pickup', label: 'Pickup Truck', baseType: 'truck' },
  { key: 'motorcycle', label: 'Motorcycle', baseType: 'motorcycle' },
  { key: 'scooter', label: 'Scooter', baseType: 'motorcycle' },
  { key: 'electric_motorcycle', label: 'Electric Motorcycle', baseType: 'motorcycle' },
  { key: 'electric_scooter', label: 'Electric Scooter', baseType: 'motorcycle' },
  { key: 'bicycle', label: 'Bicycle', baseType: 'bicycle' },
  { key: 'electric_bicycle', label: 'Electric Bicycle', baseType: 'bicycle' },
  { key: 'auto_rickshaw', label: 'Auto Rickshaw', baseType: 'car' },
  { key: 'e_rickshaw', label: 'E-Rickshaw', baseType: 'car' },
  { key: 'truck', label: 'Truck / Lorry', baseType: 'truck' },
  { key: 'bus', label: 'Bus', baseType: 'bus' },
  { key: 'school_bus', label: 'School Bus', baseType: 'bus' },
  { key: 'van', label: 'Van', baseType: 'car' },
  { key: 'tempo_traveller', label: 'Tempo Traveller', baseType: 'bus' },
  { key: 'tractor', label: 'Tractor', baseType: 'truck' },
  { key: 'trailer', label: 'Trailer', baseType: 'truck' },
  { key: 'ambulance', label: 'Ambulance', baseType: 'emergency' },
  { key: 'fire_engine', label: 'Fire Engine', baseType: 'truck' },
  { key: 'police_vehicle', label: 'Police Vehicle', baseType: 'car' },
  { key: 'military_vehicle', label: 'Military Vehicle', baseType: 'truck' },
  { key: 'construction_vehicle', label: 'Construction Vehicle', baseType: 'truck' },
  { key: 'agricultural_vehicle', label: 'Agricultural Vehicle', baseType: 'truck' },
  { key: 'garbage_truck', label: 'Garbage Truck', baseType: 'truck' },
  { key: 'crane', label: 'Crane', baseType: 'truck' },
  { key: 'other', label: 'Other', baseType: 'car' },
];

/** A vehicle saved before the types above existed has only Vehicle.type. */
const LEGACY_CATEGORY = {
  car: 'car',
  truck: 'truck',
  motorcycle: 'motorcycle',
  bus: 'bus',
  bicycle: 'bicycle',
  emergency: 'ambulance',
};

module.exports = { BASE_TYPES, TYPES, LEGACY_CATEGORY };
