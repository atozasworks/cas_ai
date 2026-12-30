/**
 * Tractors, agricultural vehicles, construction vehicles and cranes.
 * Same layout as passenger.js: make → vehicle type → { now, old }.
 */
module.exports = {
  // ───── Tractors and agricultural vehicles ─────

  Mahindra: {
    tractor: {
      now: ['265 DI', '275 DI TU', '275 DI XP Plus', '415 DI', '475 DI', '575 DI', '585 DI', '595 DI', 'Arjun', 'Arjun 555 DI', 'Arjun Novo 605 DI', 'Arjun Ultra-1 605 DI', 'Yuvo 275 DI', 'Yuvo 475 DI', 'Yuvo 575 DI', 'Yuvo Tech+ 575', 'Jivo 245 DI', 'Jivo 305 DI', 'Jivo 365 DI', 'Novo 655 DI', 'Novo 755 DI', 'OJA 2121', 'OJA 2127', 'OJA 3140', 'Yuvraj 215 NXT'],
      old: ['B-275', '275 DI', '475 DI Bhoomiputra', '575 DI Bhoomiputra', 'Shaan'],
    },
    agricultural_vehicle: { now: ['HarvestMaster H12', 'Rice Transplanter MP461', 'Planting Master Paddy 4RO'] },
    construction_vehicle: { now: ['EarthMaster SX', 'EarthMaster VX', 'RoadMaster G75', 'RoadMaster G90', 'RoadMaster G100'] },
  },

  Swaraj: {
    tractor: {
      now: ['717', '724 XM', '735 FE', '735 XT', '742 XT', '744 FE', '744 XT', '843 XM', '855 FE', '960 FE', '963 FE', '969 FE', 'Code', 'Target 630'],
      old: ['722 Super', '733 FE', '834 XM', '939 FE'],
    },
    agricultural_vehicle: { now: ['8100 EX Combine Harvester', '8200 Wheel Harvester'] },
  },

  Sonalika: {
    tractor: {
      now: ['DI 35', 'DI 730 II', 'DI 734', 'DI 740 III', 'DI 745 III', 'DI 750 III', 'DI 42 RX', 'DI 47 RX', 'DI 50 RX', 'DI 60 RX', 'Sikander DI 35', 'Sikander DI 745 III', 'Tiger 26', 'Tiger 47', 'Tiger 50', 'Tiger 55', 'Tiger DI 65', 'Tiger DI 75', 'Tiger Electric', 'Worldtrac 60 RX', 'Worldtrac 75 RX', 'Worldtrac 90 RX', 'GT 20', 'GT 22', 'GT 26', 'MM 18', 'MM 35 DI'],
    },
  },

  'John Deere': {
    tractor: {
      now: ['3028 EN', '3036 E', '3036 EN', '5036 D', '5038 D', '5039 D', '5042 D', '5045 D', '5050 D', '5050 E', '5055 E', '5060 E', '5065 E', '5075 E', '5105', '5205', '5210', '5310', '5405', '6120 B'],
      old: ['5103', '5104', '5203', '5204'],
    },
    agricultural_vehicle: { now: ['W70 Combine Harvester', 'W50 Combine Harvester'] },
  },

  TAFE: {
    tractor: { now: ['30 DI Orchard Plus', '45 DI', '5900 DI', '7502 DI', '8502 DI', '9502 DI'] },
  },

  'Massey Ferguson (TAFE)': {
    tractor: {
      now: ['1030 DI Maha Shakti', '1035 DI', '1035 DI Maha Shakti', '1134 DI', '241 DI', '241 DI Maha Shakti', '241 DI Dynatrack', '245 DI', '246 DI Dynatrack', '5118', '5245 DI', '6028', '7235 DI', '7250 DI', '9000 Planetary Plus', '9500', '9563 Smart'],
      old: ['1035', '245', '135'],
    },
  },

  Eicher: {
    tractor: {
      now: ['188', '241', '242', '312', '333', '333 Super Plus', '368', '380', '380 Super Power', '480', '485', '548', '551', '557', '5150 Super DI', '5660', '650 Prima G3'],
    },
  },

  'Escorts Kubota': {
    tractor: {
      now: ['MU4501', 'MU5501', 'MU5502', 'L3408', 'L4508', 'A211N Neostar', 'B2441 Neostar', 'B2741 Neostar'],
      old: ['Escort 335', 'Escort 355', 'Escort Josh 335'],
    },
    agricultural_vehicle: { now: ['HarvesKing DC-68G-HK', 'HarvesKing DC-99G', 'Rice Transplanter NSP-4W', 'Rice Transplanter NSPU-68C'] },
    construction_vehicle: { now: ['Digmax II', 'EC 5250', 'Kubota U30-6', 'Kubota U50-5', 'Kubota KX080'] },
    crane: { now: ['Hydra 12 EX', 'Hydra 14 EX', 'Hydra 15 EX', 'TRX 1550', 'TRX 2319', 'CT Smart 15', 'F 15', 'F 17', 'F 23', 'RT 40'] },
  },

  'Farmtrac (Escorts Kubota)': {
    tractor: {
      now: ['Atom 26', 'Champion 35', 'Champion 39', 'Champion 42', '45 Classic', '45 Powermaxx', '45 Smart', '50 Powermaxx', '60 Classic', '60 Powermaxx', '6055 Powermaxx', '6065 Ultramaxx'],
      old: ['Farmtrac 30', 'Farmtrac 70'],
    },
  },

  'Powertrac (Escorts Kubota)': {
    tractor: {
      now: ['425 N', '434 DS', '434 Plus', '439 Plus', '439 RDX', '445 Plus', 'ALT 4000', 'Euro 41 Plus', 'Euro 45', 'Euro 47', 'Euro 50', 'Euro 55', 'Euro 60'],
    },
  },

  'New Holland': {
    tractor: {
      now: ['3032 NX', '3037 TX', '3230 NX', '3600-2 TX', '3630 TX Plus', '3630 TX Special Edition', '4710', 'Excel 4710', '5500 Turbo Super', '5620 TX Plus', 'Excel 6010', 'Simba 30', 'TD 5.90'],
      old: ['3030', '3600', '5500'],
    },
    agricultural_vehicle: { now: ['TC5.30 Combine Harvester'] },
  },

  VST: {
    tractor: { now: ['MT 180D', 'MT 224', 'MT 270 Viraat', '932', '5025 R Branson', 'Zetor 4211', 'Zetor 4511'] },
    agricultural_vehicle: { now: ['Shakti 130 DI Power Tiller', 'Shakti 135 DI Ultra Power Tiller', 'Shakti 165 DI Power Tiller', 'Kisan 95 DI Ignito', '8 Row Rice Transplanter'] },
  },

  'Force Motors': {
    tractor: { now: ['Balwan 400', 'Balwan 450', 'Balwan 500', 'Orchard Mini', 'Orchard Deluxe', 'Sanman 5000', 'Sanman 6000', 'Abhiman'], old: ['Ox 25'] },
  },

  Preet: {
    tractor: { now: ['955', '4549', '6049', '7549', '2549'] },
    agricultural_vehicle: { now: ['987 Combine Harvester', '949 TAF Combine Harvester', '7049 Combine Harvester'] },
  },

  'Indo Farm': {
    tractor: { now: ['2030 DI', '3048 DI', '3055 NV', '3065 DI', '4190 DI'] },
    crane: { now: ['IF 12', 'IF 14 XP', 'IF 15 XP', 'IF 20 XP'] },
  },

  Captain: {
    tractor: { now: ['200 DI', '250 DI', '273 DI', '283 4WD'] },
  },

  'Same Deutz-Fahr': {
    tractor: { now: ['3040 E', 'Agromaxx 4045 E', 'Agromaxx 50', 'Agrolux 55'] },
  },

  Solis: {
    tractor: { now: ['2516 SN', '4215 E', '4515 E', '5015 E', '6024 S'] },
  },

  Trakstar: {
    tractor: { now: ['531', '536', '540', '545', '550'] },
  },

  Standard: {
    tractor: { now: ['DI 335', 'DI 345', 'DI 450', 'DI 460'] },
    agricultural_vehicle: { now: ['C-514 Combine Harvester', 'C-412 Tractor Driven Combine'] },
  },

  Kartar: {
    tractor: { now: ['4036', '4536', '5036', '5136', '5936'] },
    agricultural_vehicle: { now: ['4000 Combine Harvester', '3500 Combine Harvester', '360 TAF Combine Harvester'] },
  },

  HMT: {
    tractor: { old: ['2511', '3511', '3522', '4511', '5911', '7511', 'Zetor 2511'] },
  },

  Ford: {
    tractor: { old: ['3600', '3610', '3620', '3630'] },
  },

  Claas: {
    agricultural_vehicle: { now: ['Crop Tiger 30 Terra Trac', 'Crop Tiger 40', 'Dominator 40', 'Jaguar 25'] },
  },

  Dasmesh: {
    agricultural_vehicle: { now: ['9100 Combine Harvester', '912 Combine Harvester', '726 Straw Reaper'] },
  },

  Shaktiman: {
    agricultural_vehicle: { now: ['Tejas Sugarcane Harvester', 'Paddy Master 3776 Combine', 'Cotton Picker'] },
  },

  KAMCO: {
    agricultural_vehicle: { now: ['KMB 200 Power Tiller', 'Er-90 Power Tiller', 'KR120 Power Reaper'] },
  },

  Greaves: {
    agricultural_vehicle: { now: ['GS 14 DIL Power Tiller', 'GS 15 DIL Power Tiller'] },
  },

  Yanmar: {
    agricultural_vehicle: { now: ['YH700 Combine Harvester', 'AP4 Rice Transplanter', 'VP6D Rice Transplanter'] },
  },

  // ───── Construction vehicles and cranes ─────

  JCB: {
    construction_vehicle: {
      now: ['3DX', '3DX Plus', '3DX Super', '3DX Xtra', '4DX', '2DX', '430ZX', '432ZX', '433-4', '437', '455ZX', 'NXT 140', 'NXT 205', 'NXT 215 LC', '30PLUS', '50Z', '51R', '55Z', 'VM116 Soil Compactor', '135 Skid Steer', '155 Skid Steer', '530-70 Loadall', '530-110 Loadall', '540-70 Loadall'],
      old: ['3D', '3C', 'JS 205', 'JS 210'],
    },
    crane: { now: ['Liftall 1253', 'Liftall 1553'] },
  },

  Caterpillar: {
    construction_vehicle: {
      now: ['424 Backhoe Loader', '426F2 Backhoe Loader', '313 GC', '320D3', '320 GC', '323D3', '336', '120 GC Motor Grader', '120K2 Motor Grader', '140 GC Motor Grader', '216B3 Skid Steer', '2021D Wheel Loader', '950 GC Wheel Loader', '950L Wheel Loader', 'D6R2 Dozer'],
      old: ['320D', '320D2', '424B'],
    },
  },

  Komatsu: {
    construction_vehicle: {
      now: ['PC71', 'PC130', 'PC205', 'PC210', 'PC300', 'PC350', 'PC450', 'PC500', 'D65 Dozer', 'D85 Dozer', 'D155 Dozer', 'GD535 Motor Grader', 'GD555 Motor Grader', 'WA380 Wheel Loader', 'WA470 Wheel Loader', 'HD465 Dump Truck', 'HD785 Dump Truck'],
      old: ['PC200'],
    },
  },

  'Tata Hitachi': {
    construction_vehicle: {
      now: ['EX 70', 'EX 110', 'EX 130 Super Plus', 'EX 200LC', 'EX 210LC Super Plus', 'EX 215LC', 'ZAXIS 80', 'ZAXIS 120H', 'ZAXIS 140H', 'ZAXIS 220LC', 'ZAXIS 370LCH', 'ZAXIS 470H', 'Shinrai', 'Shinrai Pro', 'Shinrai Prime', 'TL 340H Wheel Loader', 'ZW 225 Wheel Loader', 'NX 30', 'NX 50', 'NX 80', 'EX 1200'],
      old: ['EX 60', 'EX 100', 'EX 200', 'JD 315V'],
    },
    crane: { old: ['TFC 280', '955 ALC'] },
  },

  'Volvo Construction Equipment': {
    construction_vehicle: { now: ['EC140D', 'EC200D', 'EC210D', 'EC300DL', 'EC350DL', 'EC480DL', 'EC750DL', 'L120F Wheel Loader', 'SD110BA Soil Compactor'] },
  },

  CASE: {
    construction_vehicle: {
      now: ['770EX', '770EX Magnum', '770NX', '851EX', '851FX', '752 EX Tandem Compactor', '1107 EX Soil Compactor', '1107 FX Soil Compactor', '845C Motor Grader', '865C Motor Grader', '621G Wheel Loader', 'SR130 Skid Steer', 'SR150 Skid Steer', 'CX220C'],
    },
  },

  ACE: {
    construction_vehicle: { now: ['AX-124 Backhoe Loader', 'AX-130 Backhoe Loader', 'AG-150 Motor Grader', 'AF Series Forklift'] },
    crane: { now: ['FX 120', 'FX 150', 'F 150', '12XW', '14XW', '15XW', 'SX 150', 'NX 150', 'Rhino 90C', 'Tower Crane'] },
    tractor: { now: ['DI-350 NG', 'DI-450 NG', 'DI-550 NG', 'DI-6565'] },
    agricultural_vehicle: { now: ['ACT-60 Combine Harvester'] },
  },

  'Hyundai Construction Equipment': {
    construction_vehicle: { now: ['R80-7', 'R140LC-9', 'R210-7', 'R215L Smart', 'R340L'] },
  },

  SANY: {
    construction_vehicle: { now: ['SY20C', 'SY35U', 'SY80C', 'SY140C', 'SY210C', 'SY215C', 'SY220C', 'SY225C', 'SY350C', 'SY500', 'SKT90S Dump Truck', 'SMG200 Motor Grader'] },
    crane: { now: ['STC250C', 'STC300C', 'STC500C', 'STC600C', 'STC800C', 'SCC600A Crawler Crane', 'SCC800A Crawler Crane'] },
  },

  'L&T': {
    construction_vehicle: { now: ['9020 Wheel Loader', '1190 Soil Compactor', '990HF Compactor', '491 Tandem Compactor'] },
  },

  BEML: {
    construction_vehicle: { now: ['BE220', 'BE300', 'BD50 Dozer', 'BD65 Dozer', 'BD155 Dozer', 'BD355 Dozer', 'BH50M Dump Truck', 'BH60M Dump Truck', 'BH100 Dump Truck', 'BG405 Motor Grader', 'BG605 Motor Grader', 'BL200 Wheel Loader'] },
  },

  Kobelco: {
    construction_vehicle: { now: ['SK140HDLC', 'SK210HDLC', 'SK220XDLC', 'SK380HDLC'] },
    crane: { now: ['CKL1000i', 'CKL1350i', 'CKL2600i'] },
  },

  LiuGong: {
    construction_vehicle: { now: ['915E', '920E', '922E', '836 Wheel Loader', 'CLG856H Wheel Loader', '414 Motor Grader', '611 Compactor'] },
  },

  XCMG: {
    construction_vehicle: { now: ['XE80', 'XE140', 'XE215', 'XE380', 'GR180 Motor Grader', 'XS123 Compactor'] },
    crane: { now: ['QY25K', 'QY30K5', 'QY50KA', 'QY70K', 'XCT25', 'XCT50', 'XCT80'] },
  },

  Bobcat: {
    construction_vehicle: { now: ['S450 Skid Steer', 'S770 Skid Steer', 'B900 Backhoe Loader'] },
  },

  'Bull Machines': {
    construction_vehicle: { now: ['HD 76 Backhoe Loader', 'HD 96 Backhoe Loader', 'Smart Backhoe Loader'] },
  },

  'Schwing Stetter': {
    construction_vehicle: { now: ['AM 6 SHN Transit Mixer', 'AM 7 SHN Transit Mixer', 'SLM 2200 Self Loading Mixer', 'SLM 4600 Self Loading Mixer', 'BP 350 Concrete Pump'] },
  },

  Ajax: {
    construction_vehicle: { now: ['Argo 1000', 'Argo 2000', 'Argo 2500', 'Argo 4500', 'Argo 4800'] },
  },

  'Tata Motors': {
    construction_vehicle: { now: ['Signa 1923.K Tipper', 'Signa 2823.K Tipper', 'Signa 3523.TK Tipper', 'Prima 2830.K Tipper', 'Prima 3530.K Tipper', 'LPK 2518 Tipper', 'Transit Mixer'], old: ['SK 1613 Tipper', 'LPK 2516 Tipper'] },
    crane: { now: ['Truck Mounted Crane', 'Recovery Van (Tow Truck)'] },
  },

  'Ashok Leyland': {
    construction_vehicle: { now: ['AVTR 2825 Tipper', 'AVTR 3525 Tipper', 'Ecomet 1615 Tipper', 'Transit Mixer'], old: ['U-Truck 2518 Tipper', 'Taurus Tipper'] },
    crane: { now: ['Truck Mounted Crane', 'Recovery Van (Tow Truck)'] },
  },

  BharatBenz: {
    construction_vehicle: { now: ['1217C Tipper', '2823C Tipper', '2828C Tipper', '3528C Tipper', '3532CM Tipper', 'Transit Mixer'] },
    crane: { now: ['Truck Mounted Crane'] },
  },

  Eicher: {
    construction_vehicle: { now: ['Pro 2114XP Tipper', 'Pro 6028T Tipper', 'Pro 6035T Tipper', 'Pro 8035XM Tipper'] },
    crane: { now: ['Truck Mounted Crane'] },
  },

  Volvo: {
    construction_vehicle: { now: ['FMX 460 Tipper', 'FMX 500 Tipper'] },
  },

  Scania: {
    construction_vehicle: { now: ['P 410 Tipper', 'G 500 XT Tipper'] },
  },

  Zoomlion: {
    crane: { now: ['ZTC250', 'ZTC550', 'ZTC800', 'ZCC550 Crawler Crane'] },
  },

  Liebherr: {
    crane: { now: ['LTM 1030-2.1', 'LTM 1055-3.2', 'LTM 1100-4.2', 'LTM 1250-5.1', 'LR 1300 Crawler Crane'] },
  },

  Tadano: {
    crane: { now: ['GR-500EX', 'GT-600EL', 'ATF 70G-4'] },
  },
};
