// Vehicle classes: one table that says what each kind of vehicle IS (body, wheelbase, mass, which axle is driven, handling profile). The handling numbers themselves live in handling.js
// (versioned shared profiles), so a class is a name for a body plus a profile, and every route that reads profiles (the streamed world car, traffic, the level car) sees the same values.
// Bodies are the three procedural models in carmodel.js; taxi, van and truck are the 'utility' body scaled, which is said plainly in docs/LEVIATHAN.md (limited), not hidden.
export const VEHICLE_CLASSES = {
  sports: { name: 'Vela sports coupe', model: 'coupe', scale: [1, 1, 1], profile: 'drive.sports', wb: 2.74, mass: 1480, drive: 'rwd', color: '#344b62', len: 4.4 },
  sedan: { name: 'Sedan', model: 'compact', scale: [1.03, 1, 1.14], profile: 'drive.sedan', wb: 2.6, mass: 1250, drive: 'fwd', color: '#9aa1a8', len: 4.3 },
  taxi: { name: 'Quantum minibus taxi', model: 'utility', scale: [0.97, 1.22, 1.14], profile: 'drive.taxi', wb: 3.4, mass: 2600, drive: 'rwd', color: '#ececea', len: 5.6 },
  bakkie: { name: 'Bakkie', model: 'utility', scale: [0.97, 0.98, 1.03], profile: 'drive.bakkie', wb: 3.0, mass: 2000, drive: 'rwd', color: '#b8b3a4', len: 5.2 },
  van: { name: 'Delivery van', model: 'utility', scale: [1.0, 1.3, 1.1], profile: 'drive.van', wb: 3.3, mass: 2400, drive: 'rwd', color: '#d9d6cc', len: 5.4 },
  truck: { name: 'Heavy truck', model: 'utility', scale: [1.22, 1.75, 1.8], profile: 'drive.truck', wb: 4.8, mass: 7500, drive: 'rwd', color: '#c4452f', len: 8.5 },
};
export const CLASS_ORDER = ['sedan', 'sports', 'taxi', 'bakkie', 'van', 'truck'];
// South African street mix for traffic (shares sum to 1). Minibus taxis and bakkies are a large part of real SA traffic; this is a design choice, not a measured census.
export const TRAFFIC_MIX = [['sedan', 0.5], ['taxi', 0.2], ['bakkie', 0.14], ['van', 0.08], ['sports', 0.03], ['truck', 0.05]];
export function pickClass(r) { let s = 0; for (const [id, p] of TRAFFIC_MIX) { s += p; if (r < s) return id; } return 'sedan'; }
// how each class looks and paces in AI traffic: instance scale relative to the 4.4 m traffic body (length, height, width), speed and acceleration multipliers, colour override
export const TRAFFIC_LOOK = {
  sedan: { s: [1, 1, 1], speed: 1, acc: 1 }, sports: { s: [0.98, 0.86, 1.02], speed: 1.12, acc: 1.4, }, taxi: { s: [1.08, 1.32, 1.28], speed: 1.0, acc: 0.8, color: [0.13, 0.06, 0.86] },
  bakkie: { s: [1.06, 1.08, 1.18], speed: 0.95, acc: 0.9 }, van: { s: [1.04, 1.36, 1.22], speed: 0.9, acc: 0.75, color: [0.08, 0.04, 0.82] }, truck: { s: [1.24, 1.95, 1.9], speed: 0.8, acc: 0.5 },
};
