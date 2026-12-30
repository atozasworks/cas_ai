/**
 * Cars, SUVs, MUVs / MPVs and passenger vans.
 *
 * Each make lists its models under a vehicle type (a key of types.js):
 *   now — on sale,  old — no longer sold but still on the road.
 * "Swift +CNG" stands for two models: "Swift" and "Swift CNG".
 */
module.exports = {
  'Maruti Suzuki': {
    car: {
      now: ['Alto K10 +CNG', 'S-Presso +CNG', 'Celerio +CNG', 'Wagon R +CNG', 'Swift +CNG', 'Dzire +CNG', 'Baleno +CNG', 'Ignis', 'Tour S +CNG', 'Tour H1 +CNG'],
      old: ['Maruti 800', 'Alto', 'Alto 800', 'Zen', 'Zen Estilo', 'Esteem', 'Maruti 1000', 'A-Star', 'Ritz', 'Swift Dzire', 'SX4', 'Ciaz', 'Kizashi', 'Baleno Altura', 'Wagon R Duo (LPG)', 'Stingray', 'Celerio X'],
    },
    suv: {
      now: ['Fronx +CNG', 'Brezza +CNG', 'Grand Vitara +CNG +Hybrid', 'Victoris +CNG +Hybrid', 'Jimny', 'e Vitara'],
      old: ['Vitara Brezza', 'S-Cross', 'Gypsy', 'Grand Vitara XL7'],
    },
    muv: { now: ['Ertiga +CNG', 'XL6 +CNG', 'Invicto', 'Tour M +CNG'], old: ['Versa'] },
    van: { now: ['Eeco +CNG', 'Eeco Cargo +CNG', 'Tour V'], old: ['Omni', 'Omni Cargo', 'Omni (LPG)'] },
  },

  Hyundai: {
    car: {
      now: ['Grand i10 Nios +CNG', 'i20', 'i20 N Line', 'Aura +CNG', 'Verna'],
      old: ['Santro', 'Santro Xing', 'Eon', 'i10', 'Grand i10', 'Xcent', 'Elite i20', 'i20 Active', 'Accent', 'Fluidic Verna', 'Elantra', 'Sonata', 'Getz'],
    },
    suv: {
      now: ['Exter +CNG', 'Venue', 'Venue N Line', 'Creta', 'Creta N Line', 'Creta Electric', 'Alcazar', 'Tucson', 'Ioniq 5'],
      old: ['Kona Electric', 'Santa Fe', 'Terracan'],
    },
  },

  'Tata Motors': {
    car: {
      now: ['Tiago +EV +CNG', 'Tiago NRG', 'Tigor +EV +CNG', 'Altroz +CNG', 'Altroz Racer'],
      old: ['Indica', 'Indica Vista', 'Indigo', 'Indigo eCS', 'Indigo Marina', 'Manza', 'Nano', 'Bolt', 'Zest', 'Estate'],
    },
    suv: {
      now: ['Punch +EV +CNG', 'Nexon +EV +CNG', 'Curvv +EV', 'Harrier +EV', 'Safari', 'Sierra'],
      old: ['Safari Storme', 'Safari Dicor', 'Sumo', 'Sumo Gold', 'Sumo Grande', 'Hexa', 'Aria'],
    },
    muv: { old: ['Sumo', 'Sumo Gold', 'Sumo Grande', 'Sumo Victa', 'Aria', 'Movus'] },
    van: { now: ['Winger', 'Winger Cargo', 'Magic Express'], old: ['Magic', 'Magic Iris', 'Venture'] },
  },

  Mahindra: {
    suv: {
      now: ['Bolero', 'Bolero Neo', 'Bolero Neo Plus', 'Thar', 'Thar Roxx', 'Scorpio Classic', 'Scorpio-N', 'XUV 3XO', 'XUV700', 'XUV 7XO', 'XUV400', 'BE 6', 'XEV 9e', 'XEV 9S'],
      old: ['Scorpio', 'XUV300', 'XUV500', 'KUV100', 'KUV100 NXT', 'TUV300', 'TUV300 Plus', 'NuvoSport', 'Quanto', 'Alturas G4', 'Rexton', 'Armada', 'Commander', 'Marshal', 'Major', 'MM 540', 'MM 550', 'CJ 500', 'Legend', 'Bolero Invader'],
    },
    muv: { old: ['Marazzo', 'Xylo'] },
    car: { old: ['Verito', 'Verito Vibe', 'eVerito', 'e2o', 'e2o Plus', 'Logan', 'Reva'] },
    van: { now: ['Supro Minivan +CNG'], old: ['Maxximo Minivan', 'eSupro', 'Voyager'] },
  },

  Kia: {
    suv: { now: ['Sonet', 'Seltos', 'Syros', 'EV6', 'EV9'] },
    muv: { now: ['Carens', 'Carens Clavis', 'Carens Clavis EV', 'Carnival'] },
  },

  Toyota: {
    car: {
      now: ['Glanza +CNG', 'Camry'],
      old: ['Etios', 'Etios Liva', 'Etios Cross', 'Corolla', 'Corolla Altis', 'Yaris', 'Prius'],
    },
    suv: {
      now: ['Urban Cruiser Taisor +CNG', 'Urban Cruiser Hyryder +CNG +Hybrid', 'Fortuner', 'Fortuner Legender', 'Land Cruiser 300'],
      old: ['Urban Cruiser', 'Land Cruiser Prado', 'Land Cruiser 200'],
    },
    muv: { now: ['Rumion +CNG', 'Innova Crysta', 'Innova Hycross +Hybrid', 'Vellfire'], old: ['Innova', 'Qualis', 'Alphard'] },
    van: { now: ['HiAce'] },
  },

  Honda: {
    car: { now: ['Amaze', 'City', 'City e:HEV'], old: ['Jazz', 'Brio', 'Civic', 'Accord', 'City ZX'] },
    suv: { now: ['Elevate'], old: ['WR-V', 'BR-V', 'CR-V'] },
    muv: { old: ['Mobilio'] },
  },

  Renault: {
    car: { now: ['Kwid'], old: ['Pulse', 'Scala', 'Fluence'] },
    suv: { now: ['Kiger', 'Duster'], old: ['Captur', 'Koleos'] },
    muv: { now: ['Triber'], old: ['Lodgy'] },
  },

  Nissan: {
    car: { old: ['Micra', 'Micra Active', 'Sunny', 'Teana'] },
    suv: { now: ['Magnite', 'X-Trail'], old: ['Terrano', 'Kicks'] },
    muv: { old: ['Evalia'] },
  },

  Volkswagen: {
    car: { now: ['Virtus', 'Golf GTI'], old: ['Polo', 'Vento', 'Ameo', 'Cross Polo', 'Jetta', 'Passat', 'Beetle'] },
    suv: { now: ['Taigun', 'Tiguan R-Line'], old: ['Tiguan', 'Tiguan Allspace', 'T-Roc', 'Touareg'] },
  },

  Skoda: {
    car: { now: ['Slavia', 'Octavia RS'], old: ['Fabia', 'Rapid', 'Octavia', 'Laura', 'Superb'] },
    suv: { now: ['Kylaq', 'Kushaq', 'Kodiaq'], old: ['Yeti', 'Karoq'] },
  },

  MG: {
    car: { now: ['Comet EV', 'Cyberster'] },
    suv: { now: ['Astor', 'Hector', 'Hector Plus', 'Windsor EV', 'ZS EV', 'Gloster'] },
    muv: { now: ['M9'] },
  },

  BYD: {
    car: { now: ['Seal'] },
    suv: { now: ['Atto 3', 'Sealion 7'] },
    muv: { now: ['eMax 7'], old: ['e6'] },
    van: { old: ['T3'] },
  },

  Jeep: {
    suv: { now: ['Compass', 'Meridian', 'Wrangler', 'Grand Cherokee'] },
  },

  Citroen: {
    car: { now: ['C3', 'eC3'] },
    suv: { now: ['Aircross', 'Basalt', 'C5 Aircross'], old: ['C3 Aircross'] },
  },

  'Mercedes-Benz': {
    car: {
      now: ['A-Class Limousine', 'C-Class', 'E-Class', 'S-Class', 'Maybach S-Class', 'CLE', 'AMG GT', 'EQS'],
      old: ['B-Class', 'CLA', 'CLS', 'SLK'],
    },
    suv: {
      now: ['GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'Maybach GLS', 'G-Class', 'EQA', 'EQB', 'EQE SUV', 'EQS SUV'],
      old: ['M-Class', 'GL-Class'],
    },
    muv: { now: ['V-Class'], old: ['R-Class', 'Viano'] },
    van: { old: ['MB 100'] },
  },

  BMW: {
    car: {
      now: ['2 Series Gran Coupe', '3 Series', '3 Series Gran Limousine', '5 Series', '7 Series', 'i4', 'i5', 'i7', 'M2', 'M4', 'M5', 'Z4'],
      old: ['1 Series', '3 Series GT', '6 Series GT'],
    },
    suv: { now: ['X1', 'iX1', 'X3', 'X5', 'X7', 'XM', 'iX'], old: ['X4', 'X6'] },
  },

  Audi: {
    car: { now: ['A4', 'A6', 'S5 Sportback', 'e-tron GT'], old: ['A3', 'A8 L', 'TT'] },
    suv: { now: ['Q3', 'Q3 Sportback', 'Q5', 'Q7', 'Q8', 'Q8 e-tron'], old: ['Q2', 'e-tron'] },
  },

  Volvo: {
    car: { old: ['S60', 'S80', 'S90', 'V40', 'V90 Cross Country'] },
    suv: { now: ['XC40', 'XC60', 'XC90', 'EX30', 'EX40', 'EC40'], old: ['XC40 Recharge', 'C40 Recharge'] },
  },

  Lexus: {
    car: { now: ['ES', 'LS', 'LC'] },
    suv: { now: ['NX', 'RX', 'LX'] },
    muv: { now: ['LM'] },
  },

  'Land Rover': {
    suv: {
      now: ['Defender', 'Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Sport', 'Range Rover Velar', 'Range Rover Evoque'],
      old: ['Freelander 2'],
    },
  },

  Jaguar: {
    car: { old: ['XE', 'XF', 'XJ', 'F-Type'] },
    suv: { now: ['F-Pace'], old: ['I-Pace'] },
  },

  Porsche: {
    car: { now: ['911', '718 Boxster', '718 Cayman', 'Panamera', 'Taycan'] },
    suv: { now: ['Macan', 'Cayenne'] },
  },

  Mini: {
    car: { now: ['Cooper', 'Cooper S', 'Cooper SE'] },
    suv: { now: ['Countryman'] },
  },

  Tesla: {
    suv: { now: ['Model Y'] },
  },

  VinFast: {
    suv: { now: ['VF 6', 'VF 7'] },
  },

  Isuzu: {
    suv: { now: ['MU-X'], old: ['MU-7'] },
  },

  'Force Motors': {
    suv: { now: ['Gurkha'], old: ['Force One'] },
    muv: { now: ['Trax Cruiser', 'Trax Toofan', 'Citiline'], old: ['Trax Judo', 'Trax Gama'] },
    van: { now: ['Urbania', 'Traveller Delivery Van'] },
  },

  Ford: {
    car: { old: ['Figo', 'Aspire', 'Freestyle', 'Fiesta', 'Fiesta Classic', 'Ikon', 'Fusion', 'Mondeo', 'Escort'] },
    suv: { old: ['EcoSport', 'Endeavour'] },
  },

  Chevrolet: {
    car: { old: ['Beat', 'Spark', 'Sail', 'Sail U-VA', 'Aveo', 'Aveo U-VA', 'Optra', 'Optra Magnum', 'Cruze'] },
    suv: { old: ['Captiva', 'Trailblazer'] },
    muv: { old: ['Tavera', 'Enjoy'] },
  },

  Fiat: {
    car: { old: ['Punto', 'Punto Evo', 'Abarth Punto', 'Linea', 'Palio', 'Uno', 'Siena', 'Petra', 'Avventura', 'Urban Cross'] },
  },

  Datsun: {
    car: { old: ['GO', 'redi-GO'] },
    muv: { old: ['GO+'] },
  },

  Mitsubishi: {
    car: { old: ['Lancer', 'Cedia'] },
    suv: { old: ['Pajero', 'Pajero Sport', 'Outlander', 'Montero'] },
  },

  'Hindustan Motors': {
    car: { old: ['Ambassador', 'Contessa'] },
  },

  Premier: {
    car: { old: ['Padmini'] },
    suv: { old: ['Rio'] },
  },

  Daewoo: {
    car: { old: ['Matiz', 'Cielo', 'Nexia'] },
  },

  Opel: {
    car: { old: ['Astra', 'Corsa'] },
  },

  Lamborghini: {
    car: { now: ['Huracan', 'Revuelto', 'Temerario'] },
    suv: { now: ['Urus'] },
  },

  Ferrari: {
    car: { now: ['Roma', '296 GTB', 'SF90 Stradale', '12Cilindri'] },
    suv: { now: ['Purosangue'] },
  },

  Bentley: {
    car: { now: ['Flying Spur', 'Continental GT'] },
    suv: { now: ['Bentayga'] },
  },

  'Rolls-Royce': {
    car: { now: ['Ghost', 'Phantom', 'Spectre'] },
    suv: { now: ['Cullinan'] },
  },

  Maserati: {
    car: { now: ['GranTurismo'], old: ['Ghibli', 'Quattroporte'] },
    suv: { now: ['Grecale', 'Levante'] },
  },

  Bajaj: {
    car: { now: ['Qute'] },
  },
};
