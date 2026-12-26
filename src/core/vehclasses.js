// Vehicle classes: one table that says what each kind of vehicle IS (body, wheelbase, mass, which axle is driven, handling profile). The handling numbers themselves live in handling.js
// (versioned shared profiles), so a class is a name for a body plus a profile, and every route that reads profiles (the streamed world car, traffic, the level car) sees the same values.
// Bodies are the procedural models in carmodel.js: every road vehicle shares one curved skin (carmodern.js).
export const VEHICLE_CLASSES = {
  metro: { name: 'Metro sedan', model: 'metro', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.72, mass: 1380, drive: 'fwd', color: '#d8dadb', len: 4.62 },
  hatch: { name: 'Mshini hatch', model: 'hatch', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.56, mass: 1120, drive: 'fwd', color: '#b8352a', len: 4.02 },
  suv: { name: 'Kloof SUV', model: 'suv', scale: [1, 1, 1], profile: 'drive.bakkie', wb: 2.7, mass: 1780, drive: 'awd', color: '#d8dadb', len: 4.56 },
  citi: { name: 'Siti 1.4 hatch', model: 'citi', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.4, mass: 860, drive: 'fwd', color: '#c23a2c', len: 3.8 },
  cross: { name: 'Cape crossover', model: 'cross', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.64, mass: 1420, drive: 'fwd', color: '#b0563f', len: 4.4 },
  estate: { name: 'Trail estate', model: 'estate', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.8, mass: 1520, drive: 'fwd', color: '#5d6f66', len: 4.85 },
  mpv: { name: 'Drift people carrier', model: 'mpv', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.82, mass: 1560, drive: 'fwd', color: '#8b93a8', len: 4.68 },
  exec: { name: 'Atlas saloon', model: 'exec', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.96, mass: 1720, drive: 'rwd', color: '#2c3140', len: 5.02 },
  dcab: { name: 'Double-cab bakkie', model: 'dcab', scale: [1, 1, 1], profile: 'drive.bakkie', wb: 3.15, mass: 2100, drive: 'awd', color: '#e4e4de', len: 5.36 },
  courier: { name: 'High-roof courier van', model: 'courier', scale: [1, 1, 1], profile: 'drive.van', wb: 3.66, mass: 2350, drive: 'rwd', color: '#e9e8e2', len: 5.8 },
  sports: { name: 'Vela sports coupe', model: 'sports', scale: [1, 1, 1], profile: 'drive.sports', wb: 2.66, mass: 1480, drive: 'rwd', color: '#344b62', len: 4.4 },
  sedan: { name: 'Gusheshe saloon', model: 'saloon', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.57, mass: 1210, drive: 'rwd', color: '#b8322a', len: 4.33 },
  taxi: { name: 'Quantum minibus taxi', model: 'minibus', scale: [1, 1, 1], profile: 'drive.taxi', wb: 3.1, mass: 2600, drive: 'rwd', color: '#efede4', len: 5.36 },
  bakkie: { name: 'Bakkie', model: 'bakkie', scale: [1, 1, 1], profile: 'drive.bakkie', wb: 3.0, mass: 1850, drive: 'rwd', color: '#d8d5c8', len: 5.02 },
  van: { name: 'Delivery van', model: 'panelvan', scale: [1, 1, 1], profile: 'drive.van', wb: 3.4, mass: 2400, drive: 'rwd', color: '#d9d6cc', len: 5.4 },
  truck: { name: 'Heavy truck', model: 'boxtruck', scale: [1, 1, 1], profile: 'drive.truck', wb: 5.4, mass: 7500, drive: 'rwd', color: '#c4452f', len: 7.2 },
};
Object.assign(VEHICLE_CLASSES, {
  cashvan: { name: 'Cash van', model: 'cashvan', scale: [1, 1, 1], profile: 'drive.van', wb: 3.3, mass: 5200, drive: 'rwd', color: '#e9e6da', len: 5.4, special: true },
  police: { name: 'Police saloon', model: 'police', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.63, mass: 1390, drive: 'rwd', color: '#f1f1ec', len: 4.45, special: true },
  karoogt: { name: 'Karoo GT, 1971', model: 'fastback', scale: [1, 1, 1], profile: 'drive.sports', wb: 2.62, mass: 1290, drive: 'rwd', color: '#7d1f1c', len: 4.5, special: true, classic: true },
  kewer: { name: 'Kewer 1300, 1967', model: 'beetle', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.4, mass: 820, drive: 'rwd', color: '#d9c9a0', len: 4.05, special: true, classic: true },
  ouma: { name: 'Ouma saloon, 1962', model: 'finned', scale: [1, 1, 1], profile: 'drive.sedan', wb: 2.85, mass: 1520, drive: 'rwd', color: '#274a6e', len: 4.85, special: true, classic: true },
  policevan: { name: 'Police double-cab', model: 'policevan', scale: [1, 1, 1], profile: 'drive.bakkie', wb: 3.08, mass: 2050, drive: 'rwd', color: '#f3f3ee', len: 5.2, special: true }
});   // `special`: never part of the ordinary traffic mix
export const CLASS_ORDER = ['sedan', 'metro', 'hatch', 'citi', 'cross', 'suv', 'estate', 'mpv', 'exec', 'sports', 'taxi', 'bakkie', 'dcab', 'van', 'courier', 'truck'];
// South African street mix for traffic (shares sum to 1). Minibus taxis and bakkies are a large part of real SA traffic; this is a design choice, not a measured census.
export const TRAFFIC_MIX = [['sedan', 0.07], ['metro', 0.08], ['hatch', 0.11], ['citi', 0.08], ['cross', 0.07], ['suv', 0.07], ['estate', 0.03], ['mpv', 0.04], ['exec', 0.04], ['taxi', 0.18], ['bakkie', 0.07], ['dcab', 0.06], ['van', 0.03], ['courier', 0.02], ['sports', 0.02], ['truck', 0.03]];
export function pickClass(r) { let s = 0; for (const [id, p] of TRAFFIC_MIX) { s += p; if (r < s) return id; } return 'sedan'; }
// how each class looks and paces in AI traffic: instance scale relative to the 4.4 m traffic body (length, height, width), speed and acceleration multipliers, colour override
export const TRAFFIC_LOOK = {
  sedan: { s: [1, 1, 1], speed: 1, acc: 1 }, metro: { s: [1.04, 1, 1.02], speed: 1, acc: 1.05 }, hatch: { s: [.92, 1, 1], speed: 1, acc: 1 }, suv: { s: [1.04, 1.16, 1.06], speed: 1, acc: .95 }, sports: { s: [0.98, 0.86, 1.02], speed: 1.12, acc: 1.4, }, taxi: { s: [1.08, 1.32, 1.28], speed: 1.0, acc: 0.8, color: [0.13, 0.06, 0.86] },
  citi: { s: [.87, .97, .92], speed: 1, acc: .9 }, cross: { s: [1, 1.12, 1.03], speed: 1, acc: 1 }, estate: { s: [1.1, 1.03, 1.03], speed: 1, acc: 1 }, mpv: { s: [1.06, 1.2, 1.03], speed: .97, acc: .9 }, exec: { s: [1.14, 1, 1.05], speed: 1.08, acc: 1.2 }, dcab: { s: [1.2, 1.25, 1.06], speed: .98, acc: .95 }, courier: { s: [1.3, 1.75, 1.12], speed: .9, acc: .72, color: [.08, .04, .86] },
  bakkie: { s: [1.06, 1.08, 1.18], speed: 0.95, acc: 0.9 }, van: { s: [1.04, 1.36, 1.22], speed: 0.9, acc: 0.75, color: [0.08, 0.04, 0.82] }, truck: { s: [1.24, 1.95, 1.9], speed: 0.8, acc: 0.5 }, cashvan: { s: [1.1, 1.5, 1.24], speed: 0.85, acc: 0.6, color: [0.12, 0.14, 0.88] }, police: { s: [1, 1, 1], speed: 1.1, acc: 1.3, color: [0.14, 0.1, 0.94] }, policevan: { s: [1.18, 1.4, 1.06], speed: 1, acc: 1, color: [0.14, 0.1, 0.94] },
};
