/**
 * Pickup trucks, trucks / lorries, buses, school buses, tempo travellers and trailers.
 * Same layout as passenger.js: make → vehicle type → { now, old }.
 * A family name alone ("Signa", "AVTR") is there for a variant that is not listed.
 */

/** What a trailer is, whoever built it. */
const TRAILER_BODIES = ['Flatbed Trailer', 'Semi Low Bed Trailer', 'Low Bed Trailer', 'Skeletal (Container) Trailer', 'Side Wall Trailer', 'Tipping Trailer', 'Tanker Trailer', 'Bulker (Cement) Trailer', 'Car Carrier Trailer'];

module.exports = {
  'Tata Motors': {
    pickup: {
      now: ['Yodha', 'Yodha 2.0', 'Intra V10', 'Intra V20 +CNG', 'Intra V30', 'Intra V50', 'Intra V70', 'Ace Gold +CNG +Diesel', 'Ace EV', 'Ace Pro +EV'],
      old: ['Xenon', 'Xenon Yodha', 'Tata 207', 'TL 4x4', 'Tata Mobile', 'Super Ace', 'Ace Mega', 'Ace Zip'],
    },
    truck: {
      now: ['Ace Gold +CNG +Diesel', 'Ace EV', 'Ace Pro +EV', 'Ace HT+', '407 Gold SFC', '709g LPT', '712 LPT', '1109g LPT', '1512 LPT', '1916 LPT', 'LPT 2818', 'LPT 3118', 'LPT 3518', 'LPT 4225', 'LPT 4825', 'Ultra', 'Ultra T.7', 'Ultra 1918.T', 'Signa', 'Signa 1923.K', 'Signa 2823.K', 'Signa 3523.TK', 'Signa 4825.TK', 'Signa 5530.S', 'Prima', 'Prima 2830.K', 'Prima 3530.K', 'Prima 5530.S', 'Prima E.55S', 'LPK 2518', 'LPS 4018'],
      old: ['Ace', 'SFC 407', 'LPT 709', 'LPT 909', 'LPT 1109', 'Tata 1210 SE', 'SE 1613', 'LPT 1613', 'LPT 2515', 'LPT 2516', 'LPT 2518', 'SK 1613', 'Novus'],
    },
    bus: {
      now: ['Starbus', 'Starbus Ultra', 'Starbus Prime', 'Starbus EV', 'Cityride', 'Magna', 'LP 407', 'LP 410', 'LP 709', 'LP 712', 'LP 909', 'LPO 1512', 'LPO 1618', 'Ultra 9/9m AC'],
      old: ['Marcopolo', 'LP 1510', 'LPO 1616'],
    },
    school_bus: { now: ['Starbus Skool', 'Cityride Skool', 'Winger Skool', 'Ultra Skool', 'LP 407 School Bus', 'LP 709 School Bus', 'LP 909 School Bus'] },
    tempo_traveller: { now: ['Winger', 'Winger Tourist', 'Winger Staff', 'Magic Express'] },
    trailer: { now: ['Signa 4018.S', 'Signa 5530.S', 'Signa 5532.S', 'Prima 5530.S', 'LPS 4018'], old: ['LPS 3518', 'LPS 4923'] },
  },

  'Ashok Leyland': {
    pickup: { now: ['Dost +CNG', 'Dost+', 'Dost Strong', 'Dost LiTE', 'Bada Dost', 'Bada Dost i3+', 'Bada Dost i4', 'Saathi'] },
    truck: {
      now: ['Dost +CNG', 'Dost+', 'Dost Strong', 'Bada Dost', 'Bada Dost i3+', 'Bada Dost i4', 'Saathi', 'Partner', 'Partner Super', 'Boss', 'Boss 1115', 'Boss 1215', 'Boss 1415', 'Ecomet', 'Ecomet Star 1115', 'Ecomet Star 1415', 'Ecomet Star 1615', 'AVTR', 'AVTR 1920', 'AVTR 2820', 'AVTR 3520', 'AVTR 4220', 'AVTR 4825', 'AVTR 5525'],
      old: ['Comet', 'Tusker', 'Taurus', 'Cargo', 'Captain', 'U-Truck 2518', 'U-Truck 3118', 'U-Truck 3718'],
    },
    bus: { now: ['Viking', 'Cheetah', 'Lynx', 'Lynx Smart', 'Lynx Strong', 'Oyster', 'MiTR', '12M', 'JanBus'], old: ['Stag', 'Circuit'] },
    school_bus: { now: ['Sunshine', 'MiTR School Bus', 'Lynx Smart School Bus', 'Oyster School Bus'] },
    tempo_traveller: { now: ['MiTR'] },
    trailer: { now: ['AVTR 4020', 'AVTR 4620', 'AVTR 5525'], old: ['U-Truck 4019', 'U-Truck 4923'] },
    van: { old: ['Stile'] },
  },

  Mahindra: {
    pickup: {
      now: ['Bolero Pik-Up', 'Bolero MaXX Pik-Up', 'Bolero Camper', 'Bolero Maxitruck Plus', 'Veero', 'Jeeto +CNG', 'Supro Profit Truck +CNG'],
      old: ['Scorpio Getaway', 'Imperio', 'Genio', 'Maxximo', 'Loadking Zoom'],
    },
    truck: {
      now: ['Furio 7', 'Furio 11', 'Furio 12', 'Furio 14', 'Furio 16', 'Furio 17', 'Blazo X', 'Blazo X 28', 'Blazo X 35', 'Blazo X 42', 'Blazo X 49', 'Jayo', 'Loadking Optimo'],
      old: ['Torro', 'Truxo', 'Navistar MN25', 'Loadking'],
    },
    bus: { now: ['Cruzio', 'Cruzio Grande'], old: ['Tourister', 'Excelo'] },
    school_bus: { now: ['Cruzio School Bus', 'Cruzio Grande School Bus', 'Supro School Van'], old: ['Tourister School Bus'] },
    trailer: { now: ['Blazo X 40', 'Blazo X 49', 'Blazo X 55'] },
  },

  Eicher: {
    truck: {
      now: ['Pro 2000 Series', 'Pro 2049', 'Pro 2055', 'Pro 2059', 'Pro 2075', 'Pro 2080', 'Pro 2095', 'Pro 2110', 'Pro 2110XP', 'Pro 2114XP', 'Pro 3000 Series', 'Pro 3015', 'Pro 3018', 'Pro 3019', 'Pro 6000 Series', 'Pro 6019', 'Pro 6028', 'Pro 6035', 'Pro 6048', 'Pro 6055', 'Pro 8000 Series', 'Pro 8035XM', 'Pro X'],
      old: ['10.59', '10.75', '10.90', '10.95', '11.10', 'Jumbo 20.16', 'Terra 16', 'Canter'],
    },
    bus: { now: ['Skyline', 'Skyline Pro', 'Skyline 2050', 'Skyline Pro 3008', 'Skyline Pro 3009', 'Skyline Pro 3010', 'Skyline Pro E', 'Starline', 'Starline 2075 H', 'Starline 2090 L'] },
    school_bus: { now: ['Skyline School Bus', 'Skyline Pro School Bus', 'Starline School Bus'] },
    trailer: { now: ['Pro 6040', 'Pro 6055'] },
  },

  BharatBenz: {
    truck: {
      now: ['1015R', '1215R', '1217C', '1415R', '1617R', '1917R', '2823R', '2823C', '2828C', '3123R', '3523R', '3528C', '3532CM', '4228R', '4828R', '5528T', '5532T'],
      old: ['914R', '1214R', '2523R', '3128C'],
    },
    bus: { now: ['Staff Bus', 'Tourist Bus', '1017', '1624'] },
    school_bus: { now: ['School Bus'] },
    trailer: { now: ['4028T', '5528T', '5532T'] },
  },

  'Force Motors': {
    pickup: { now: ['Kargo King', 'Kargo King Grand', 'Shaktiman 400'], old: ['Trump 40'] },
    bus: { now: ['Traveller 3350', 'Traveller 3700', 'Traveller 4020', 'Traveller 26', 'Urbania', 'Monobus'] },
    school_bus: { now: ['Traveller School Bus 3350', 'Traveller School Bus 3700', 'Traveller School Bus 4020'] },
    tempo_traveller: { now: ['Traveller', 'Traveller 3050', 'Traveller 3350', 'Traveller 3700', 'Traveller 4020', 'Traveller 26', 'Urbania'], old: ['Tempo Traveller'] },
  },

  'SML Isuzu': {
    truck: { now: ['Sartaj GS', 'Sartaj HG72', 'Samrat GS', 'Samrat XT', 'Supreme GS', 'Prestige GS', 'Super'] },
    bus: { now: ['Executive', 'Executive LX', 'S7', 'Ecomax', 'Hiroi'] },
    school_bus: { now: ['S7 School Bus', 'Executive LX School Bus', 'Prestige School Bus'] },
  },

  Volvo: {
    truck: { now: ['FM', 'FM 420', 'FMX', 'FMX 460', 'FMX 500', 'FH', 'FH 520'] },
    bus: { now: ['9400', '9600', '8400', 'B11R'], old: ['B7R', 'B9R'] },
    trailer: { now: ['FM 420', 'FH 520'] },
  },

  Scania: {
    truck: { now: ['P-Series', 'P 410', 'G-Series', 'G 460', 'G 500', 'R-Series', 'R 500'] },
    bus: { old: ['Metrolink'] },
    trailer: { now: ['R 500', 'G 460'] },
  },

  Isuzu: {
    pickup: { now: ['D-Max', 'D-Max S-Cab', 'D-Max V-Cross', 'Hi-Lander'] },
  },

  Toyota: {
    pickup: { now: ['Hilux'] },
    tempo_traveller: { now: ['HiAce'] },
  },

  'Maruti Suzuki': {
    pickup: { now: ['Super Carry +CNG'] },
    truck: { now: ['Super Carry +CNG'] },
  },

  'Mercedes-Benz': {
    bus: { now: ['2441 SHD'], old: ['SHD 2436', 'OC 500 RF'] },
  },

  MAN: {
    truck: { old: ['CLA 16.220', 'CLA 25.220', 'CLA 31.280', 'CLA 49.280'] },
    bus: { old: ['CLA 18.220'] },
  },

  AMW: {
    truck: { old: ['2518', '2523', '3118', '4923'] },
  },

  'Swaraj Mazda': {
    truck: { old: ['Sartaj', 'Super', 'Premium'] },
    bus: { old: ['Standard Bus'] },
    school_bus: { old: ['School Bus'] },
  },

  Piaggio: {
    pickup: { old: ['Porter 700', 'Porter 1000'] },
  },

  'Bajaj Tempo': {
    tempo_traveller: { old: ['Tempo Traveller', 'Tempo Trax', 'Matador'] },
    van: { old: ['Matador'] },
    pickup: { old: ['Tempo Excel', 'Matador Pickup'] },
  },

  // ───── Electric trucks and buses ─────

  'Switch Mobility': {
    truck: { now: ['IeV3', 'IeV4'] },
    bus: { now: ['EiV 7', 'EiV 12', 'EiV 22'] },
  },

  'Euler Motors': {
    truck: { now: ['Storm EV'] },
    pickup: { now: ['Storm EV'] },
  },

  'Montra Electric': {
    truck: { now: ['Eviator', 'Rhino 5536'] },
  },

  Olectra: {
    truck: { now: ['Meghaetron'] },
    bus: { now: ['K6', 'K7', 'K9', 'C9', 'iX'] },
  },

  JBM: {
    bus: { now: ['Ecolife', 'Citylife', 'Galaxy'] },
  },

  'PMI Electro': {
    bus: { now: ['Urban', 'Regio', 'Lito'] },
  },

  // ───── Trailer builders ─────

  'Tata DLT': { trailer: { now: TRAILER_BODIES } },
  Satrac: { trailer: { now: TRAILER_BODIES } },
  'Kailash Vahn': { trailer: { now: TRAILER_BODIES } },
  CEBBCO: { trailer: { now: TRAILER_BODIES } },
  'Tractor Trolley': { trailer: { now: ['Single Axle Trolley', 'Double Axle Trolley', 'Tipping Trolley', 'Water Tanker Trolley'] } },
};
