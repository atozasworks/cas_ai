/**
 * Ambulances, fire engines, police, military and garbage vehicles.
 * Same layout as passenger.js: make → vehicle type → { now, old }.
 *
 * Most of these are built on another vehicle, so the model says what it is built on
 * or, where the same body goes on many chassis, what the vehicle does.
 */

/** A fire appliance by its job. The same bodies are built on every truck chassis. */
const FIRE_TENDERS = ['Water Tender', 'Foam Tender', 'Water Bowser', 'Rescue Tender', 'Mini Fire Tender', 'Quick Response Vehicle'];

/** Municipal waste vehicles by their job. */
const WASTE_BODIES = ['Garbage Tipper', 'Refuse Compactor', 'Hook Loader', 'Skip Loader', 'Dumper Placer', 'Road Sweeper', 'Sewer Suction / Jetting Machine'];

module.exports = {
  // ───── Ambulances ─────

  'Force Motors': {
    ambulance: { now: ['Traveller Ambulance', 'Traveller Ambulance Type B', 'Traveller Ambulance Type C', 'Traveller Ambulance Type D', 'Trax Ambulance', 'Urbania Ambulance', 'Gurkha Ambulance'] },
    fire_engine: { now: ['Mini Fire Tender', 'Quick Response Vehicle'] },
    police_vehicle: { now: ['Gurkha', 'Trax Toofan', 'Traveller'] },
    military_vehicle: { now: ['Gurkha LSV'] },
  },

  'Tata Motors': {
    ambulance: { now: ['Winger Ambulance', 'Magic Express Ambulance'], old: ['Magic Ambulance', 'Sumo Ambulance'] },
    fire_engine: { now: FIRE_TENDERS },
    police_vehicle: { now: ['Safari', 'Harrier', 'Nexon', 'Yodha', 'Winger', 'LP 407 Police Bus'], old: ['Sumo', 'Safari Storme', 'Xenon'] },
    military_vehicle: {
      now: ['Safari Storme GS800', 'Xenon DC', 'LPTA 713 TC', 'LPTA 1623 6x6', 'LPTA 2038 6x6', 'LPTA 3138 8x8', 'Kestrel (WhAP)', 'LAMV', 'QRFV'],
      old: ['Sumo'],
    },
    garbage_truck: { now: ['Ace Gold Garbage Tipper', 'Ace EV Garbage Tipper', 'Intra V30 Garbage Tipper', '407 Garbage Tipper', 'Refuse Compactor', 'Hook Loader', 'Dumper Placer'] },
  },

  'Maruti Suzuki': {
    ambulance: { now: ['Eeco Ambulance'], old: ['Omni Ambulance'] },
    police_vehicle: { now: ['Ertiga', 'Dzire', 'Brezza', 'Jimny'], old: ['Gypsy'] },
    military_vehicle: { now: ['Jimny'], old: ['Gypsy'] },
    garbage_truck: { now: ['Super Carry Garbage Tipper'] },
  },

  Mahindra: {
    ambulance: { now: ['Bolero Ambulance', 'Bolero Neo+ Ambulance', 'Supro Ambulance'] },
    fire_engine: { now: ['Mini Fire Tender', 'Quick Response Vehicle'] },
    police_vehicle: { now: ['Bolero', 'Bolero Neo', 'Bolero Camper', 'Scorpio Classic', 'Scorpio-N', 'Thar', 'XUV700', 'Marksman'], old: ['Scorpio', 'TUV300', 'Rakshak'] },
    military_vehicle: { now: ['Armado (ALSV)', 'Marksman', 'Mine Protected Vehicle', 'Scorpio Classic'], old: ['Rakshak', 'MM 540'] },
    garbage_truck: { now: ['Jeeto Garbage Tipper', 'Supro Garbage Tipper', 'Bolero Pik-Up Garbage Tipper', 'Treo Zor Garbage Tipper'] },
  },

  Toyota: {
    ambulance: { now: ['HiAce Ambulance'] },
    police_vehicle: { now: ['Innova Crysta', 'Innova Hycross', 'Fortuner'], old: ['Innova', 'Qualis'] },
  },

  Isuzu: {
    ambulance: { now: ['D-Max Ambulance'] },
    fire_engine: { now: ['Quick Response Vehicle'] },
    police_vehicle: { now: ['D-Max', 'D-Max V-Cross'] },
  },

  'Bajaj Tempo': {
    ambulance: { old: ['Tempo Traveller Ambulance', 'Matador Ambulance'] },
  },

  // ───── Fire engines ─────

  'Ashok Leyland': {
    fire_engine: { now: FIRE_TENDERS },
    police_vehicle: { now: ['Lynx Police Bus', 'Viking Police Bus'] },
    military_vehicle: { now: ['Stallion 4x4', 'Stallion 6x6', 'Super Stallion 6x6', 'Super Stallion 8x8', 'Super Stallion 10x10', 'FAT 6x6'], old: ['Topchi'] },
    garbage_truck: { now: ['Dost Garbage Tipper', 'Bada Dost Garbage Tipper', 'Partner Garbage Tipper', 'Ecomet Refuse Compactor', 'Hook Loader'] },
  },

  Eicher: {
    fire_engine: { now: FIRE_TENDERS },
    police_vehicle: { now: ['Skyline Police Bus'] },
    garbage_truck: { now: ['Pro 2049 Garbage Tipper', 'Pro 2110 Refuse Compactor', 'Hook Loader'] },
  },

  BharatBenz: {
    fire_engine: { now: FIRE_TENDERS },
    garbage_truck: { now: ['Refuse Compactor', 'Hook Loader'] },
  },

  'SML Isuzu': {
    fire_engine: { now: ['Water Tender', 'Mini Fire Tender'] },
    garbage_truck: { now: ['Garbage Tipper', 'Refuse Compactor'] },
  },

  Volvo: {
    fire_engine: { now: ['Water Tender', 'Foam Tender', 'Hydraulic Platform'] },
  },

  Scania: {
    fire_engine: { now: ['Water Tender', 'Foam Tender', 'Hydraulic Platform'] },
  },

  MAN: {
    fire_engine: { old: ['Water Tender', 'Foam Tender'] },
  },

  Rosenbauer: {
    fire_engine: { now: ['Panther 4x4', 'Panther 6x6', 'Panther 8x8'] },
  },

  'Bronto Skylift': {
    fire_engine: { now: ['Hydraulic Platform 32 m', 'Hydraulic Platform 42 m', 'Hydraulic Platform 54 m', 'Hydraulic Platform 90 m'] },
  },

  Magirus: {
    fire_engine: { now: ['Turntable Ladder 32 m', 'Turntable Ladder 42 m', 'Turntable Ladder 55 m'] },
  },

  // ───── Police ─────

  Hyundai: {
    police_vehicle: { now: ['Creta', 'Verna'] },
  },

  Kia: {
    police_vehicle: { now: ['Carens'] },
  },

  'Royal Enfield': {
    police_vehicle: { now: ['Bullet 350', 'Classic 350'] },
    military_vehicle: { now: ['Bullet 350', 'Himalayan 450'], old: ['Bullet 500'] },
  },

  Bajaj: {
    police_vehicle: { now: ['Pulsar 150', 'Pulsar 220F'] },
    garbage_truck: { now: ['Maxima C Garbage Tipper'] },
  },

  TVS: {
    police_vehicle: { now: ['Apache RTR 160', 'Apache RTR 200 4V'] },
  },

  Hero: {
    police_vehicle: { now: ['Glamour', 'Xtreme 160R'] },
  },

  Honda: {
    police_vehicle: { now: ['Unicorn', 'Activa'] },
  },

  Suzuki: {
    police_vehicle: { now: ['Gixxer SF 250'] },
  },

  // ───── Military ─────

  BEML: {
    military_vehicle: { now: ['Tatra 6x6', 'Tatra 8x8', 'Tatra 10x10', 'Tatra 12x12'] },
  },

  'Vehicle Factory Jabalpur': {
    military_vehicle: { now: ['Stallion', 'LPTA 713', 'Mine Protected Vehicle'], old: ['Shaktiman', 'Jonga', 'Nissan 1 Ton'] },
  },

  'Kalyani Strategic Systems': {
    military_vehicle: { now: ['Kalyani M4'] },
  },

  Polaris: {
    military_vehicle: { now: ['MRZR', 'Sportsman', 'Ranger'] },
  },

  'JSW Gecko': {
    military_vehicle: { now: ['ATOR N1200'] },
  },

  // ───── Garbage and other municipal vehicles ─────

  Piaggio: {
    garbage_truck: { now: ['Ape Xtra Garbage Tipper', 'Ape E-Xtra Garbage Tipper'] },
  },

  'Atul Auto': {
    garbage_truck: { now: ['Gem Garbage Tipper'] },
  },

  'Euler Motors': {
    garbage_truck: { now: ['HiLoad EV Garbage Tipper'] },
  },

  Hyva: { garbage_truck: { now: WASTE_BODIES } },
  'Kam-Avida': { garbage_truck: { now: WASTE_BODIES } },
  'TPS Infrastructure': { garbage_truck: { now: WASTE_BODIES } },
};
