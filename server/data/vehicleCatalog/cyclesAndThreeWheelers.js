/**
 * Bicycles, electric bicycles, auto rickshaws and e-rickshaws.
 * Same layout as passenger.js: make → vehicle type → { now, old }.
 * A cargo three-wheeler is listed with the auto rickshaws.
 */
module.exports = {
  // ───── Bicycles ─────

  'Hero Cycles': {
    bicycle: { now: ['Sprint', 'Ranger', 'Octane', 'Miss India', 'Jet', 'Royal', 'Hawk', 'Kyoto'] },
  },
  Hercules: {
    bicycle: { now: ['Roadeo', 'Top Gear', 'Turbodrive', 'Roadsters', 'MTB', 'Captain'] },
  },
  BSA: {
    bicycle: { now: ['Ladybird', 'Champ', 'Photon', 'Mach'] },
  },
  Atlas: {
    bicycle: { old: ['Goldline', 'Peak', 'Ultimate', 'Rebel'] },
  },
  Avon: {
    bicycle: { now: ['Rider', 'Cyclux', 'Gutts', 'Buke'] },
  },
  Firefox: {
    bicycle: { now: ['Bad Attitude', 'Fusion', 'Road Runner', 'Rapide', 'Cyclone', 'Target'] },
  },
  Montra: {
    bicycle: { now: ['Downtown', 'Trance', 'Madrock', 'Helicon', 'Blues', 'Jazz'] },
  },
  'Mach City': {
    bicycle: { now: ['iBike', 'Munich'] },
  },
  Btwin: {
    bicycle: { now: ['Rockrider ST30', 'Rockrider ST100', 'Riverside 120', 'Triban RC100', 'My Bike'] },
  },
  Giant: {
    bicycle: { now: ['Escape 3', 'Talon', 'ATX', 'Contend'] },
  },
  Trek: {
    bicycle: { now: ['Marlin 5', 'FX 1', 'Dual Sport', 'Domane'] },
  },
  Scott: {
    bicycle: { now: ['Aspect', 'Sub Cross', 'Speedster'] },
  },
  Cannondale: {
    bicycle: { now: ['Trail', 'Quick', 'Synapse'] },
  },
  Specialized: {
    bicycle: { now: ['Rockhopper', 'Sirrus', 'Allez'] },
  },
  Merida: {
    bicycle: { now: ['Big Nine', 'Speeder', 'Scultura'] },
  },
  'Urban Terrain': {
    bicycle: { now: ['UT1000', 'UT3000', 'UT5000'] },
  },
  Leader: {
    bicycle: { now: ['Scout', 'Beast', 'Gladiator'] },
  },
  'Ninety One': {
    bicycle: { now: ['Defeatr', 'Kamet', 'Snow Leopard'] },
  },
  Stryder: {
    bicycle: { now: ['Harris', 'Zombie', 'Trax'] },
    electric_bicycle: { now: ['Zeeta', 'Voltic', 'Contino ETB'] },
  },

  // ───── Electric bicycles ─────

  'Hero Lectro': {
    electric_bicycle: { now: ['C3', 'C5', 'C6', 'C8', 'H3', 'H5', 'F6i'] },
  },
  EMotorad: {
    electric_bicycle: { now: ['X1', 'X2', 'X3', 'T-Rex Air', 'Doodle', 'EMX'] },
  },
  Motovolt: {
    electric_bicycle: { now: ['URBN', 'KIVO', 'HUM'] },
  },
  Nexzu: {
    electric_bicycle: { now: ['Rompus+', 'Roadlark', 'Bazinga'] },
  },
  Svitch: {
    electric_bicycle: { now: ['XE', 'XE+'] },
  },
  Toutche: {
    electric_bicycle: { now: ['Heileo M100', 'Heileo H100'] },
  },
  'Being Human': {
    electric_bicycle: { now: ['BH12', 'BH27'] },
  },

  // ───── Auto rickshaws and e-rickshaws ─────

  Bajaj: {
    auto_rickshaw: {
      now: ['RE', 'RE Compact +CNG +LPG +Diesel', 'RE Compact 4S', 'Maxima Z +CNG +LPG +Diesel', 'Maxima X Wide +CNG +Diesel', 'Maxima C +CNG +Diesel', 'RE E-Tec 9.0', 'Maxima XL Cargo E-Tec', 'GoGo P5009', 'GoGo P7012'],
      old: ['RE 2S', 'RE 4S', 'RE 145', 'RE 205', 'Mega'],
    },
    e_rickshaw: { now: ['RE E-Tec 9.0', 'GoGo P5009', 'GoGo P5012', 'GoGo P7012'] },
  },

  Piaggio: {
    auto_rickshaw: {
      now: ['Ape City +CNG +LPG +Diesel', 'Ape City Plus +CNG +LPG', 'Ape Auto DX +CNG +LPG +Diesel', 'Ape Auto DXL', 'Ape NXT+', 'Ape Xtra LDX +CNG', 'Ape Xtra LDX Plus', 'Ape E-City', 'Ape E-City FX', 'Ape E-Xtra FX'],
      old: ['Ape', 'Ape D3S', 'Ape City Smart'],
    },
    e_rickshaw: { now: ['Ape E-City', 'Ape E-City FX', 'Ape E-Xtra FX'] },
  },

  Mahindra: {
    auto_rickshaw: {
      now: ['Alfa DX +CNG', 'Alfa Plus', 'Alfa Load', 'Treo', 'Treo Plus', 'Treo Zor', 'Zor Grand'],
      old: ['Champion', 'Alfa Champ', 'Bijlee'],
    },
    e_rickshaw: { now: ['Treo', 'Treo Plus', 'Treo Yaari', 'Treo Zor', 'Zor Grand', 'e-Alfa Mini', 'e-Alfa Super', 'e-Alfa Cargo'] },
  },

  TVS: {
    auto_rickshaw: { now: ['King Deluxe +CNG +LPG', 'King Duramax +CNG', 'King Duramax Plus', 'King Kargo', 'King EV Max'], old: ['King 4S'] },
    e_rickshaw: { now: ['King EV Max'] },
  },

  'Atul Auto': {
    auto_rickshaw: { now: ['RIK +CNG +LPG', 'RIK+', 'Gem Paxx', 'Gem Cargo', 'Gemini', 'Shakti Cargo', 'Smart'] },
    e_rickshaw: { now: ['Elite Plus', 'Elite Cargo', 'Energie', 'Mobili'] },
  },

  'Euler Motors': {
    auto_rickshaw: { now: ['HiLoad EV'] },
    e_rickshaw: { now: ['HiLoad EV'] },
  },

  'Kinetic Green': {
    auto_rickshaw: { now: ['Safar Jumbo'] },
    e_rickshaw: { now: ['Safar Smart', 'Safar Shakti', 'Safar Jumbo', 'Super DX'] },
  },

  Lohia: {
    auto_rickshaw: { now: ['Humsafar IAQ', 'Humsafar IB', 'Narain ICE'] },
    e_rickshaw: { now: ['Narain DX', 'Narain LC', 'Comfort F2F', 'Humsafar IAQ'] },
  },

  'YC Electric': {
    e_rickshaw: { now: ['Yatri', 'Yatri Super', 'Yatri Deluxe', 'Yatri Cart', 'E-Loader'] },
  },

  'Saera Electric': {
    e_rickshaw: { now: ['Mayuri', 'Mayuri Pro', 'Mayuri Deluxe', 'Mayuri Grand'] },
  },

  'Mini Metro': {
    e_rickshaw: { now: ['Mini Metro', 'Mini Metro Butterfly'] },
  },

  'Terra Motors': {
    e_rickshaw: { now: ['Y4A', 'R6'] },
  },

  'City Life': {
    e_rickshaw: { now: ['Butterfly', 'XV850'] },
  },

  'Thukral Electric': {
    e_rickshaw: { now: ['ER1', 'Grand'] },
  },

  'Omega Seiki': {
    auto_rickshaw: { now: ['Rage+', 'Stream'] },
    e_rickshaw: { now: ['Rage+', 'Stream'] },
  },

  'Montra Electric': {
    auto_rickshaw: { now: ['Super Auto', 'Super Cargo'] },
    e_rickshaw: { now: ['Super Auto', 'Super Cargo'] },
  },

  Altigreen: {
    auto_rickshaw: { now: ['neEV', 'neEV Tez'] },
    e_rickshaw: { now: ['neEV', 'neEV Tez'] },
  },

  'Force Motors': {
    auto_rickshaw: { old: ['Minidor'] },
  },

  'Scooters India': {
    auto_rickshaw: { old: ['Vikram 450D', 'Vikram 750D', 'Vikram 1000 CG'] },
  },
};
