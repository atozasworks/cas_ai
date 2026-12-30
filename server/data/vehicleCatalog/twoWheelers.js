/**
 * Motorcycles, scooters and electric two-wheelers.
 * Same layout as passenger.js: make → vehicle type → { now, old }.
 */
module.exports = {
  Hero: {
    motorcycle: {
      now: ['Splendor Plus', 'Splendor Plus Xtec', 'Super Splendor', 'HF Deluxe', 'HF 100', 'Passion Plus', 'Glamour', 'Glamour Xtec', 'Glamour X', 'Xtreme 125R', 'Xtreme 160R', 'Xtreme 160R 4V', 'Xtreme 250R', 'Xpulse 200 4V', 'Xpulse 210', 'Karizma XMR', 'Mavrick 440'],
      old: ['Splendor', 'Splendor NXG', 'Splendor Pro', 'Splendor iSmart', 'CD 100', 'CD Dawn', 'CD Deluxe', 'HF Dawn', 'Passion', 'Passion Pro', 'Passion XPro', 'Passion Xtec', 'Ignitor', 'Achiever', 'Ambition', 'Hunk', 'CBZ', 'CBZ Xtreme', 'Karizma', 'Karizma ZMR', 'Impulse', 'Xtreme', 'Xtreme Sports', 'Xtreme 200R', 'Xtreme 200S', 'Xpulse 200', 'Xpulse 200T'],
    },
    scooter: {
      now: ['Pleasure Plus', 'Destini 125', 'Xoom 110', 'Xoom 125', 'Xoom 160'],
      old: ['Pleasure', 'Maestro', 'Maestro Edge', 'Maestro Edge 125', 'Duet'],
    },
  },

  Honda: {
    motorcycle: {
      now: ['Shine', 'Shine 100', 'SP125', 'SP160', 'Unicorn', 'Livo', 'CD 110 Dream', 'Hornet 2.0', 'CB125 Hornet', 'NX200', 'CB350', "H'ness CB350", 'CB350RS', 'CB300F', 'CB300R', 'NX500', 'CB650R', 'CBR650R', 'XL750 Transalp', 'Africa Twin', 'Gold Wing'],
      old: ['CB Shine', 'CB Shine SP', 'CB Unicorn 160', 'CB Hornet 160R', 'CB Twister', 'CB Trigger', 'CB Dazzler', 'Stunner', 'X-Blade', 'CB200X', 'CBR 150R', 'CBR 250R', 'Dream Yuga', 'Dream Neo'],
    },
    scooter: {
      now: ['Activa', 'Activa 125', 'Dio', 'Dio 125'],
      old: ['Activa 3G', 'Activa 4G', 'Activa 5G', 'Activa 6G', 'Activa i', 'Aviator', 'Grazia', 'Cliq', 'Eterno', 'Navi'],
    },
    electric_scooter: { now: ['Activa e:', 'QC1'] },
  },

  TVS: {
    motorcycle: {
      now: ['Raider 125', 'Sport', 'Star City Plus', 'Radeon', 'Apache RTR 160', 'Apache RTR 160 4V', 'Apache RTR 180', 'Apache RTR 200 4V', 'Apache RTR 310', 'Apache RR 310', 'Apache RTX 300', 'Ronin', 'XL100'],
      old: ['Victor', 'Star City', 'Phoenix 125', 'Fiero', 'Max 100', 'Flame', 'Jive', 'Centra', 'Suzuki Samurai', 'Suzuki Shogun', 'XL Super'],
    },
    scooter: {
      now: ['Jupiter', 'Jupiter 125', 'Ntorq 125', 'Ntorq 150', 'Scooty Zest 110', 'Scooty Pep Plus'],
      old: ['Scooty', 'Scooty Pep', 'Scooty Streak', 'Wego'],
    },
    electric_scooter: { now: ['iQube', 'iQube S', 'iQube ST', 'Orbiter', 'X'] },
  },

  Bajaj: {
    motorcycle: {
      now: ['Platina 100', 'Platina 110', 'CT 110X', 'Pulsar 125', 'Pulsar N125', 'Pulsar NS125', 'Pulsar 150', 'Pulsar N150', 'Pulsar N160', 'Pulsar NS160', 'Pulsar NS200', 'Pulsar RS200', 'Pulsar 220F', 'Pulsar N250', 'Pulsar NS400Z', 'Dominar 250', 'Dominar 400', 'Avenger Street 160', 'Avenger Cruise 220', 'Freedom 125 CNG'],
      old: ['Platina 125', 'CT 100', 'Boxer', 'Caliber', 'KB 100', 'KB 4S', 'Discover 100', 'Discover 110', 'Discover 125', 'Discover 135', 'Discover 150', 'XCD 125', 'Pulsar 135 LS', 'Pulsar 180', 'Pulsar 200', 'Pulsar AS150', 'Pulsar AS200', 'Pulsar F250', 'V12', 'V15', 'Avenger 180', 'Avenger 220 Street', 'Wind 125', 'Eliminator', 'M80'],
    },
    scooter: { old: ['Chetak', 'Super', 'Priya', 'Legend', 'Bravo', 'Classic SL', 'Kristal', 'Wave', 'Saffire', 'Sunny', 'Spirit'] },
    electric_scooter: { now: ['Chetak', 'Chetak 2903', 'Chetak 3001', 'Chetak 3501', 'Chetak 3502', 'Chetak 3503'], old: ['Chetak Premium', 'Chetak Urbane'] },
  },

  'Royal Enfield': {
    motorcycle: {
      now: ['Hunter 350', 'Classic 350', 'Bullet 350', 'Meteor 350', 'Goan Classic 350', 'Himalayan 450', 'Guerrilla 450', 'Scram 440', 'Interceptor 650', 'Continental GT 650', 'Super Meteor 650', 'Shotgun 650', 'Bear 650', 'Classic 650'],
      old: ['Bullet 500', 'Bullet Electra', 'Classic 500', 'Classic Chrome', 'Thunderbird 350', 'Thunderbird 500', 'Thunderbird X', 'Himalayan 411', 'Scram 411', 'Continental GT 535', 'Machismo', 'Lightning 535'],
    },
  },

  Yamaha: {
    motorcycle: {
      now: ['FZ-FI', 'FZ-S FI', 'FZ-S FI Hybrid', 'FZ-X', 'MT-15', 'R15 V4', 'R15M', 'R15S', 'XSR 155', 'MT-03', 'R3'],
      old: ['RX 100', 'RX 135', 'RXZ', 'RD 350', 'YBR 110', 'YBR 125', 'Crux', 'Libero', 'Gladiator', 'Enticer', 'SZ-RR', 'SS 125', 'Saluto', 'Saluto RX', 'FZ16', 'FZ-S', 'Fazer', 'FZ25', 'Fazer 25', 'YZF R15', 'YZF R15 V2', 'YZF R15 V3'],
    },
    scooter: { now: ['Fascino 125', 'RayZR 125', 'Aerox 155'], old: ['Fascino', 'Ray', 'Ray Z', 'Alpha'] },
  },

  Suzuki: {
    motorcycle: {
      now: ['Gixxer', 'Gixxer SF', 'Gixxer 250', 'Gixxer SF 250', 'V-Strom SX', 'V-Strom 800 DE', 'GSX-8R', 'Hayabusa'],
      old: ['Hayate', 'Slingshot', 'GS150R', 'Zeus', 'Heat', 'Intruder 150', 'Katana'],
    },
    scooter: { now: ['Access 125', 'Burgman Street', 'Avenis'], old: ['Swish 125', "Let's"] },
    electric_scooter: { now: ['e-Access'] },
  },

  KTM: {
    motorcycle: {
      now: ['Duke 160', 'Duke 200', 'Duke 250', 'Duke 390', 'RC 200', 'RC 390', 'Adventure 250', 'Adventure 390', 'Enduro R 390', 'Super Duke 1390 R'],
      old: ['Duke 125', 'RC 125', 'Duke 790'],
    },
  },

  Jawa: {
    motorcycle: { now: ['Jawa 42', 'Jawa 42 Bobber', 'Jawa 42 FJ', 'Jawa 350', 'Perak'], old: ['Jawa Classic', 'Jawa 250'] },
  },

  Yezdi: {
    motorcycle: { now: ['Roadster', 'Scrambler', 'Adventure'], old: ['Roadking', 'Classic', 'CL II', 'Monarch', 'Deluxe'] },
  },

  Triumph: {
    motorcycle: {
      now: ['Speed 400', 'Speed T4', 'Scrambler 400 X', 'Scrambler 400 XC', 'Thruxton 400', 'Trident 660', 'Tiger Sport 660', 'Street Triple', 'Speed Twin', 'Bonneville T100', 'Bonneville T120', 'Tiger 900', 'Rocket 3'],
    },
  },

  Kawasaki: {
    motorcycle: {
      now: ['Ninja 300', 'Ninja 500', 'Ninja 650', 'Ninja ZX-4R', 'Ninja ZX-6R', 'Ninja ZX-10R', 'Z650', 'Z900', 'Versys 650', 'Versys-X 300', 'Eliminator', 'Vulcan S', 'W175', 'KLX 230'],
      old: ['Ninja 250R', 'Ninja 400', 'Z250'],
    },
  },

  'BMW Motorrad': {
    motorcycle: { now: ['G 310 RR', 'F 900 GS', 'R 1300 GS', 'S 1000 RR', 'M 1000 RR'], old: ['G 310 R', 'G 310 GS'] },
    scooter: { now: ['C 400 GT'] },
    electric_scooter: { now: ['CE 02', 'CE 04'] },
  },

  Aprilia: {
    motorcycle: { now: ['RS 457', 'Tuono 457', 'RS 660', 'Tuono 660', 'RSV4'] },
    scooter: { now: ['SR 125', 'SR 160', 'SR 175', 'SXR 125', 'SXR 160', 'Storm 125'], old: ['SR 150'] },
  },

  Vespa: {
    scooter: { now: ['Vespa 125', 'Vespa 150', 'VXL 125', 'VXL 150', 'SXL 125', 'SXL 150', 'ZX 125'], old: ['LX 125', 'S 125', 'Elegante 150'] },
  },

  'Harley-Davidson': {
    motorcycle: {
      now: ['X440', 'Nightster', 'Sportster S', 'Fat Boy', 'Fat Bob', 'Street Glide', 'Pan America 1250'],
      old: ['Street 750', 'Street Rod', 'Iron 883', 'Forty-Eight'],
    },
  },

  Husqvarna: {
    motorcycle: { now: ['Svartpilen 401', 'Vitpilen 250'], old: ['Svartpilen 250'] },
  },

  Ducati: {
    motorcycle: { now: ['Scrambler', 'Monster', 'Panigale V2', 'Panigale V4', 'Multistrada V4', 'Diavel V4', 'Hypermotard'] },
  },

  Benelli: {
    motorcycle: { now: ['TRK 502', 'Leoncino 500', '502C', 'Imperiale 400'], old: ['TNT 25', 'TNT 300', 'TNT 600i'] },
  },

  BSA: {
    motorcycle: { now: ['Gold Star 650'] },
  },

  Mahindra: {
    motorcycle: { old: ['Centuro', 'Mojo', 'Pantero', 'Stallio'] },
    scooter: { old: ['Gusto', 'Rodeo', 'Duro', 'Flyte', 'Kine'] },
  },

  LML: {
    motorcycle: { old: ['Freedom', 'Adreno', 'Graptor'] },
    scooter: { old: ['Vespa NV', 'Select', 'Star'] },
  },

  Kinetic: {
    motorcycle: { old: ['Luna', 'Boss', 'Challenger', 'GF 170'] },
    scooter: { old: ['Kinetic Honda', 'Nova', 'Zoom', 'Blaze', 'Marvel'] },
  },

  Rajdoot: {
    motorcycle: { old: ['Rajdoot 175', 'Rajdoot 350', 'Rajdoot Deluxe'] },
  },

  // ───── Electric two-wheelers ─────

  Ather: {
    electric_scooter: { now: ['Rizta', '450S', '450X', '450 Apex'], old: ['450', '450 Plus', '340'] },
  },

  'Ola Electric': {
    electric_scooter: { now: ['S1 X', 'S1 X+', 'S1 Pro', 'S1 Pro+', 'S1 Air'], old: ['S1'] },
    electric_motorcycle: { now: ['Roadster', 'Roadster X', 'Roadster X+', 'Roadster Pro'] },
  },

  'Hero Vida': {
    electric_scooter: { now: ['V2 Lite', 'V2 Plus', 'V2 Pro', 'VX2 Go', 'VX2 Plus'], old: ['V1 Plus', 'V1 Pro'] },
  },

  Ampere: {
    electric_scooter: { now: ['Nexus', 'Magnus Neo', 'Magnus EX', 'Primus', 'Reo Li Plus'], old: ['Zeal', 'Reo', 'Magnus Pro'] },
  },

  River: {
    electric_scooter: { now: ['Indie'] },
  },

  'Simple Energy': {
    electric_scooter: { now: ['Simple One', 'Simple OneS', 'Simple Dot One'] },
  },

  Revolt: {
    electric_motorcycle: { now: ['RV400', 'RV400 BRZ', 'RV1', 'RV1+', 'RV BlazeX'], old: ['RV300'] },
  },

  Ultraviolette: {
    electric_motorcycle: { now: ['F77 Mach 2', 'F77 SuperStreet', 'X47 Crossover'], old: ['F77'] },
    electric_scooter: { now: ['Tesseract'] },
  },

  'Hero Electric': {
    electric_scooter: { now: ['Optima', 'Optima CX', 'Photon', 'NYX', 'Atria', 'Eddy'], old: ['Flash', 'Dash'] },
  },

  Okinawa: {
    electric_scooter: { now: ['Praise Pro', 'iPraise+', 'Ridge+', 'Okhi-90', 'Lite', 'R30', 'Dual'] },
  },

  'Kinetic Green': {
    electric_scooter: { now: ['E-Luna', 'Zing', 'Zulu', 'Flex'] },
  },

  BGauss: {
    electric_scooter: { now: ['C12i', 'D15', 'RUV350'], old: ['A2', 'B8'] },
  },

  'PURE EV': {
    electric_scooter: { now: ['ePluto 7G', 'ETrance Neo'] },
    electric_motorcycle: { now: ['EcoDryft', 'eTryst 350'] },
  },

  Okaya: {
    electric_scooter: { now: ['Faast F4', 'Freedum', 'ClassIQ'] },
  },

  Bounce: {
    electric_scooter: { now: ['Infinity E1'] },
  },

  Oben: {
    electric_motorcycle: { now: ['Rorr', 'Rorr EZ'] },
  },

  Tork: {
    electric_motorcycle: { now: ['Kratos R'], old: ['Kratos'] },
  },

  Matter: {
    electric_motorcycle: { now: ['Aera'] },
  },

  Komaki: {
    electric_scooter: { now: ['SE', 'TN95', 'Venice', 'XGT'] },
    electric_motorcycle: { now: ['Ranger'] },
  },

  Odysse: {
    electric_scooter: { now: ['Hawk', 'Racer'] },
    electric_motorcycle: { now: ['Evoqis', 'Vader'] },
  },

  'Hop Electric': {
    electric_scooter: { now: ['Leo', 'Lyf'] },
    electric_motorcycle: { now: ['Oxo'] },
  },

  'Joy e-bike': {
    electric_scooter: { now: ['Mihos', 'Wolf', 'Glob'] },
  },

  iVOOMi: {
    electric_scooter: { now: ['Jeet X', 'S1'] },
  },
};
