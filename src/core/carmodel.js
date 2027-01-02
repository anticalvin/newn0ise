import { joinCar } from './carjoin.js';
import {cockpitDetails} from './cockpit-detail.js';
import {periodSaloon,periodWheelParts} from './period-wheel.js';
// Procedural car models: three original bodies (coupe, compact, utility) built from a side profile with real wheel arches, a tapered glass greenhouse, lamps,
// door panels that hinge, an interior with seats and a steering wheel, and wheels with tyre, rim, spokes, disc and caliper. Everything a game needs is returned as
// named anchors (seats, doors, exit points, lamps) so physics, entry/exit, lights and the camera all read the SAME model; nothing is guessed from a bounding box.
// Frame: +z is forward, +x is the driver's right, y up, origin at the chassis centre; the ground is GROUND metres below at rest.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { applySurfaceDetail } from './surface-detail.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

import { drawPlate, plateText, plates } from './plates.js';
import { modernGeometry, modernSkin, modernDoor, trafficWheels } from './carmodern.js';

export const GROUND = -0.8;
// Forward sweep of the upper rim; upright in saloons, more horizontal in buses.
export const steeringTilt = dims => dims.H>2.05?.78:.54;
const Y = y => y + GROUND;
// physical and visual profile in one table: the model is built from `dim`, the physics (vehicle.js) reads the rest
export const VEHICLES = {
  coupe: { name: 'Vela 6', L: 4.42, W: 1.86, H: 1.32, wb: 2.74, track: 1.58, wr: 0.335, belt: 0.93, cabin: [-0.78, 0.9], mass: 1480, drive: 'rwd', power: 1.0, top: 62, steer: 0.52, grip: 1.05, stiff: 22, damp: 2.0, spoiler: true, color: '#344b62' },
  compact: { name: 'Pico', L: 3.7, W: 1.7, H: 1.46, wb: 2.4, track: 1.48, wr: 0.31, belt: 0.92, cabin: [-1.0, 1.0], mass: 1110, drive: 'fwd', power: 0.78, top: 50, steer: 0.6, grip: 1.0, stiff: 19, damp: 1.8, color: '#9c5144' },
  utility: { name: 'Atlas', L: 4.95, W: 2.02, H: 1.76, wb: 2.9, track: 1.7, wr: 0.38, belt: 1.08, cabin: [-1.55, 1.05], mass: 2200, drive: 'awd', power: 0.92, top: 48, steer: 0.46, grip: 0.95, stiff: 26, damp: 2.4, rack: true, color: '#b7b8b4' },
  // South African streets: lofted bodies (loftBody), original shapes in the spirit of the cars everybody knows. No makers' names, badges or logos.
  saloon: { name: 'Gusheshe', modern: 'saloon', loft: 'saloon', L: 4.33, W: 1.68, H: 1.39, wb: 2.57, track: 1.46, wr: 0.305, belt: 0.9, cabin: [-1.2, 0.8], ga: 0.45, gb: 0.385, screen: 0.56, back: 0.42, mass: 1210, drive: 'rwd', power: 0.95, top: 58, steer: 0.55, grip: 1.0, stiff: 20, damp: 1.9, color: '#b8322a' },
  sports: { name: 'Vela GT', modern: 'sports', loft: 'saloon', L: 4.44, W: 1.88, H: 1.26, wb: 2.66, track: 1.62, wr: 0.345, belt: 0.88, cabin: [-0.95, 0.72], ga: 0.45, gb: 0.36, screen: 0.7, back: 0.6, mass: 1480, drive: 'rwd', power: 1.0, top: 62, steer: 0.52, grip: 1.05, stiff: 22, damp: 2.0, color: '#344b62' },
  minibus: { name: 'Siyaya minibus', modern: 'minibus', loft: 'minibus', L: 5.36, W: 1.88, H: 2.2, wb: 3.1, track: 1.64, wr: 0.34, belt: 1.18, cabin: [-2.58, 1.78], ga: 0.465, gb: 0.42, screen: 0.72, back: 0.12, mass: 2300, drive: 'rwd', power: 0.8, top: 44, steer: 0.5, grip: 0.92, stiff: 24, damp: 2.2, color: '#efede4' },
  bakkie: { name: 'Bakkie', modern: 'bakkie', tailgate: true, loft: 'bakkie', L: 5.02, W: 1.8, H: 1.78, wb: 3.0, track: 1.54, wr: 0.375, belt: 1.08, cabin: [-0.62, 1.12], ga: 0.455, gb: 0.39, screen: 0.6, back: 0.16, mass: 1850, drive: 'rwd', power: 0.9, top: 47, steer: 0.48, grip: 0.94, stiff: 25, damp: 2.3, color: '#d8d5c8' },
  fastback: { name: 'Karoo GT', modern: 'fastback', loft: 'saloon', L: 4.5, W: 1.76, H: 1.26, wb: 2.62, track: 1.5, wr: 0.325, belt: 0.88, cabin: [-1.0, 0.55], ga: 0.45, gb: 0.36, screen: 0.6, back: 0.6, mass: 1290, drive: 'rwd', power: 1.1, top: 60, steer: 0.52, grip: 0.98, stiff: 19, damp: 1.8, color: '#7d1f1c' },
  beetle: { name: 'Kewer 1300', modern: 'beetle', loft: 'saloon', L: 4.05, W: 1.58, H: 1.5, wb: 2.4, track: 1.34, wr: 0.32, belt: 0.92, cabin: [-1.0, 0.95], ga: 0.45, gb: 0.39, screen: 0.4, back: 0.5, mass: 820, drive: 'rwd', power: 0.6, top: 38, steer: 0.58, grip: 0.94, stiff: 16, damp: 1.6, color: '#d9c9a0' },
  finned: { name: 'Ouma 62', modern: 'finned', loft: 'saloon', L: 4.85, W: 1.84, H: 1.44, wb: 2.85, track: 1.54, wr: 0.34, belt: 0.92, cabin: [-1.2, 0.85], ga: 0.45, gb: 0.39, screen: 0.5, back: 0.4, mass: 1520, drive: 'rwd', power: 0.9, top: 50, steer: 0.5, grip: 0.92, stiff: 15, damp: 1.5, color: '#274a6e' },
  hatch: { name: 'Mshini hatch', modern: 'hatch', loft: 'saloon', L: 4.02, W: 1.76, H: 1.46, wb: 2.56, track: 1.5, wr: 0.315, belt: 0.95, cabin: [-1.2, 0.9], ga: 0.45, gb: 0.39, screen: 0.6, back: 0.34, mass: 1020, drive: 'fwd', power: 0.74, top: 48, steer: 0.58, grip: 1.0, stiff: 19, damp: 1.8, color: '#b8352a' },
  metro: { name: 'Metro sedan', modern: 'metro', loft: 'saloon', L: 4.62, W: 1.82, H: 1.44, wb: 2.72, track: 1.56, wr: 0.335, belt: 0.95, cabin: [-1.2, 0.92], ga: 0.45, gb: 0.36, screen: 0.8, back: 0.7, mass: 1380, drive: 'fwd', power: 0.86, top: 54, steer: 0.52, grip: 1.0, stiff: 21, damp: 2.0, color: '#d8dadb' },
  suv: { name: 'Kloof SUV', modern: 'suv', loft: 'saloon', L: 4.56, W: 1.88, H: 1.7, wb: 2.7, track: 1.6, wr: 0.365, belt: 1.06, cabin: [-1.2, 0.92], ga: 0.45, gb: 0.4, screen: 0.6, back: 0.28, mass: 1780, drive: 'awd', power: 0.92, top: 50, steer: 0.48, grip: 0.98, stiff: 24, damp: 2.2, color: '#d8dadb' },
  citi: { name: 'Siti 1.4', modern: 'citi', loft: 'saloon', L: 3.8, W: 1.62, H: 1.41, wb: 2.4, track: 1.4, wr: 0.29, belt: 0.92, cabin: [-1.15, 0.8], ga: 0.45, gb: 0.4, screen: 0.5, back: 0.3, mass: 860, drive: 'fwd', power: 0.72, top: 47, steer: 0.6, grip: 0.99, stiff: 18, damp: 1.7, color: '#c23a2c' },
  estate: { name: 'Trail estate', modern: 'estate', loft: 'saloon', L: 4.85, W: 1.84, H: 1.5, wb: 2.8, track: 1.58, wr: 0.335, belt: 0.96, cabin: [-1.3, 1.02], ga: 0.45, gb: 0.38, screen: 0.8, back: 0.4, mass: 1520, drive: 'fwd', power: 0.88, top: 54, steer: 0.5, grip: 1.0, stiff: 21, damp: 2.0, color: '#5d6f66' },
  cross: { name: 'Cape crossover', modern: 'cross', loft: 'saloon', L: 4.4, W: 1.84, H: 1.61, wb: 2.64, track: 1.58, wr: 0.35, belt: 1.02, cabin: [-1.15, 0.95], ga: 0.45, gb: 0.4, screen: 0.6, back: 0.3, mass: 1420, drive: 'fwd', power: 0.86, top: 50, steer: 0.52, grip: 0.99, stiff: 22, damp: 2.1, color: '#b0563f' },
  mpv: { name: 'Drift people carrier', modern: 'mpv', loft: 'saloon', L: 4.68, W: 1.84, H: 1.76, wb: 2.82, track: 1.58, wr: 0.32, belt: 1.02, cabin: [-1.3, 1.25], ga: 0.45, gb: 0.42, screen: 0.8, back: 0.3, mass: 1560, drive: 'fwd', power: 0.8, top: 47, steer: 0.52, grip: 0.96, stiff: 21, damp: 2.0, color: '#8b93a8' },
  exec: { name: 'Atlas saloon', modern: 'exec', loft: 'saloon', L: 5.02, W: 1.88, H: 1.46, wb: 2.96, track: 1.62, wr: 0.35, belt: 0.955, cabin: [-1.25, 0.94], ga: 0.45, gb: 0.36, screen: 0.8, back: 0.7, mass: 1720, drive: 'rwd', power: 1.02, top: 62, steer: 0.5, grip: 1.03, stiff: 22, damp: 2.2, color: '#2c3140' },
  dcab: { name: 'Double-cab bakkie', modern: 'dcab', tailgate: true, loft: 'bakkie', L: 5.36, W: 1.88, H: 1.82, wb: 3.15, track: 1.6, wr: 0.39, belt: 1.11, cabin: [-0.66, 1.32], ga: 0.455, gb: 0.39, screen: 0.6, back: 0.16, mass: 2100, drive: 'awd', power: 0.95, top: 50, steer: 0.47, grip: 0.96, stiff: 26, damp: 2.4, color: '#e4e4de' },
  courier: { name: 'High-roof courier', modern: 'courier', loft: 'saloon', L: 5.8, W: 2.0, H: 2.57, wb: 3.66, track: 1.72, wr: 0.355, belt: 1.3, cabin: [0.72, 1.98], ga: 0.455, gb: 0.43, screen: 0.6, back: 0.2, mass: 2350, drive: 'rwd', power: 0.94, top: 41, steer: 0.47, grip: 0.94, stiff: 27, damp: 2.5, color: '#e9e8e2' },
  panelvan: { name: 'Delivery van', modern: 'panelvan', loft: 'saloon', L: 5.4, W: 1.98, H: 2.4, wb: 3.4, track: 1.7, wr: 0.35, belt: 1.24, cabin: [0.3, 1.66], ga: 0.455, gb: 0.43, screen: 0.6, back: 0.2, mass: 2100, drive: 'fwd', power: 0.95, top: 42, steer: 0.48, grip: 0.95, stiff: 26, damp: 2.4, color: '#e6e5df' },
  boxtruck: { name: 'Box truck', modern: 'boxtruck', loft: 'saloon', L: 7.2, W: 2.2, H: 2.6, wb: 5.4, track: 1.86, wr: 0.43, belt: 1.54, cabin: [1.0, 2.6], ga: 0.455, gb: 0.42, screen: 0.5, back: 0.1, mass: 6200, drive: 'rwd', power: 1.1, top: 34, steer: 0.44, grip: 0.92, stiff: 32, damp: 3.0, color: '#c4452f' },
  cashvan: { name: 'Cash van', modern: 'cashvan', loft: 'bakkie', cargo: 2.32, L: 5.4, W: 1.98, H: 1.98, wb: 3.3, track: 1.68, wr: 0.4, belt: 1.18, cabin: [0.1, 1.46], ga: 0.455, gb: 0.41, screen: 0.5, back: 0.1, mass: 5200, drive: 'rwd', power: 1.1, top: 36, steer: 0.44, grip: 0.95, stiff: 30, damp: 2.8, color: '#e9e6da' },
  policevan: { name: 'Police double-cab', modern: 'policevan', loft: 'bakkie', L: 5.2, W: 1.84, H: 1.99, wb: 3.08, track: 1.56, wr: 0.38, belt: 1.09, cabin: [-0.62, 1.3], ga: 0.455, gb: 0.39, screen: 0.6, back: 0.16, mass: 2050, drive: 'rwd', power: 1.0, top: 52, steer: 0.48, grip: 0.98, stiff: 26, damp: 2.4, color: '#f3f3ee' },
  police: { name: 'Police saloon', modern: 'saloon', loft: 'saloon', livery: true, L: 4.45, W: 1.72, H: 1.42, wb: 2.63, track: 1.48, wr: 0.315, belt: 0.92, cabin: [-1.22, 0.84], ga: 0.45, gb: 0.39, screen: 0.6, back: 0.44, mass: 1390, drive: 'rwd', power: 1.1, top: 62, steer: 0.55, grip: 1.05, stiff: 22, damp: 2.0, color: '#f1f1ec' },
};
// what a working vehicle carries on top of its body: the same tuples as faceParts, colour null = painted with the body
function extras(p) {
  const hl = p.L / 2, out = [];
  if (p.cargo) { const z1 = p.cabin[0] - 0.02, z0 = -hl + 0.05, d = z1 - z0, m = (z0 + z1) / 2; out.push([p.W - 0.08, p.cargo - 0.6, d, 0, (p.cargo + 0.6) / 2, m, null], [0.02, 0.22, d + 0.01, p.W / 2 - 0.035, 1.42, m, 0xe0a020], [0.02, 0.07, d + 0.01, p.W / 2 - 0.035, 1.24, m, 0x23282b], [0.03, 0.1, 0.4, p.W / 2 - 0.035, 1.86, m + 0.5, 0x15181a], [0.03, 0.1, 0.4, p.W / 2 - 0.035, 1.86, m - 0.5, 0x15181a], [0.62, 1.3, 0.04, p.W * 0.2, 1.42, z0 - 0.01, 0xd6d2c4], [0.06, 0.22, 0.06, 0.12, 1.36, z0 - 0.04, 0x23282b], [0.3, 0.1, 0.2, p.W * 0.3, p.cargo + 0.05, z1 - 0.2, 0xe0a020]); }
  if (p.livery) out.push([0.02, 0.2, p.L * 0.72, p.W / 2 + 0.004, 0.7, 0, 0x17407f], [0.02, 0.05, p.L * 0.72, p.W / 2 + 0.005, 0.83, 0, 0xe7b62a], [1.05, 0.05, 0.24, 0, p.H + 0.03, -0.2, 0x1b1d1f], [0.42, 0.11, 0.2, 0.27, p.H + 0.1, -0.2, 0x2a57c4]);
  return out;
}
// top line of each lofted body, nose to tail: [z from the nose as a fraction of half length, height as a fraction of the belt]
const TOPLINE = {
  saloon: [[1, 0.74], [0.985, 0.85], [0.93, 0.9], [0.6, 0.955], [0.38, 0.985], [-0.55, 1], [-0.9, 0.985], [-0.985, 0.95], [-1, 0.9]],
  minibus: [[1, 0.56], [0.985, 0.68], [0.93, 0.74], [0.8, 0.86], [0.67, 1], [-0.97, 1], [-1, 0.97]],
  bakkie: [[1, 0.7], [0.985, 0.82], [0.93, 0.88], [0.6, 0.95], [0.45, 0.99], [-0.25, 1], [-0.97, 1], [-1, 0.97]]
};
/** Lower body as a loft: one cross-section per station, wheel arches cut by the section itself, flat flanks so doors can be cut out of them. `step` metres between stations. */
export function loftBody(p, step = 0.07) {
  const hl = p.L / 2, W2 = p.W / 2, line = TOPLINE[p.loft], y0 = 0.2, R = p.wr + 0.065, top = z => { const f = z / hl; for (let i = 1; i < line.length; i++) if (f >= line[i][0]) { const [a, ya] = line[i - 1], [b, yb] = line[i], t = (f - b) / (a - b || 1); return (yb + (ya - yb) * t) * p.belt; } return line.at(-1)[1] * p.belt; };
  const zs = new Set([hl, hl - 0.03, hl - 0.09, -hl, -hl + 0.03, -hl + 0.09, p.cabin[0], p.cabin[1]]); for (let z = hl - 0.2; z > -hl + 0.15; z -= Math.max(step, 0.3)) zs.add(z);
  for (const c of [p.wb / 2, -p.wb / 2]) for (let i = 0, n = Math.max(6, Math.round(1.0 / step)); i <= n; i++) { const z = c - Math.cos(Math.PI * i / n) * R; if (Math.abs(z) < hl) zs.add(z); }
  const Z = [...zs].sort((a, b) => b - a).filter((z, i, a) => !i || a[i - 1] - z > 0.004), tri = [], quad = (a, b, c, d) => tri.push(a, b, c, a, c, d);
  const ring = z => { const e = Math.min(1, (hl - Math.abs(z)) / 0.16), w = W2 * (0.9 + 0.1 * Math.sqrt(1 - (1 - e) ** 2)), yt = top(z); let yb = y0 + 0.1 * (1 - e) ** 2; for (const c of [p.wb / 2, -p.wb / 2]) { const d = z - c; if (Math.abs(d) < R) yb = Math.max(yb, p.wr + Math.sqrt(R * R - d * d)); } yb = Math.min(yb, yt - 0.2); const lip = Math.min(yb + 0.1, yt - 0.17);
    return [[w - 0.05, yb], [w, lip], [w, Math.max(lip + 0.01, yt - 0.13)], [w - 0.03, yt - 0.045], [w - 0.13, yt], [0, yt + 0.012]]; };
  let prev = null; for (const z of Z) { const cur = ring(z).map(([x, y]) => [x, y, z]); if (prev) { const inside = z >= p.cabin[0] - 0.01 && prev[0][2] <= p.cabin[1] + 0.01 || (p.loft === 'bakkie' && z > -hl + 0.12 && z < p.cabin[0]);
      for (let k = 0; k < 5; k++) { if (k === 4 && inside) continue; const a = prev[k], b = prev[k + 1], c = cur[k + 1], d = cur[k]; quad(a, d, c, b); const m = v => [-v[0], v[1], v[2]]; quad(m(a), m(b), m(c), m(d)); }
      if (z < p.cabin[0] || prev[0][2] > p.cabin[1]) { const a = prev[0], d = cur[0], m = v => [-v[0], v[1], v[2]]; quad(a, m(a), m(d), d); } } prev = cur; }
  for (const [z, s] of [[Z[0], 1], [Z.at(-1), -1]]) { const r = ring(z), pts = [...r.map(([x, y]) => [x, y, z]), ...r.slice(0, 5).reverse().map(([x, y]) => [-x, y, z])], c = [0, (r[0][1] + r[5][1]) / 2, z]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s > 0 ? tri.push(c, a, b) : tri.push(c, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(tri.length * 2), 2)); g.translate(0, GROUND, 0); return toCreasedNormals(g, 0.55);
}
/** The whole car as one light geometry for traffic: `color` attribute plus `paintMask` (1 where the instance colour paints it). Same proportions as the car you drive. Wheels on the ground at y = 0. */
export function trafficGeometry(profile, distant = false) {
  if (VEHICLES[profile]?.modern) return modernGeometry(VEHICLES[profile], VEHICLES[profile].modern, distant);
  const p = VEHICLES[profile], hl = p.L / 2, parts = [], add = (g, hex) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count, c = new THREE.Color(hex ?? 0xffffff), a = new Float32Array(n * 3), m = new Float32Array(n).fill(hex == null ? 1 : 0); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('paintMask', new THREE.BufferAttribute(m, 1)); parts.push(g); };
  const bx = (w, h, d, x, y, z, c) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), up = g => g.translate(0, -GROUND, 0), ga = p.W * p.ga, gb = p.W * p.gb, zf = p.cabin[1] - p.screen, zr = p.cabin[0] + p.back, yt = p.H - 0.04;
  add(up(loftBody(p, 0.2))); add(up(greenhouse(p)), 0x1a242c); for (const sx of [-1, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([sx * ga, p.belt, p.cabin[0], sx * ga, p.belt, p.cabin[1], sx * gb, yt, zf, sx * gb, yt, zr], 3)); g.setIndex(sx > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); add(g, 0x1a242c); }
  bx(gb * 2 + 0.05, 0.07, zf - zr + 0.1, 0, yt + 0.02, (zf + zr) / 2); const bar = (a, b, w, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.BoxGeometry(w, w, L), o = new THREE.Object3D(); o.position.copy(A).add(B).multiplyScalar(0.5); o.lookAt(B); o.updateMatrix(); add(g.applyMatrix4(o.matrix), c); };
  for (const sx of [-1, 1]) { bar([sx * ga, p.belt, p.cabin[1]], [sx * gb, yt, zf], 0.07); bar([sx * ga, p.belt, p.cabin[0]], [sx * gb, yt, zr], 0.1); for (const f of p.loft === 'minibus' ? [0.24, 0.47, 0.7] : [0.42]) bar([sx * (ga + 0.004), p.belt, p.cabin[0] + (p.cabin[1] - p.cabin[0]) * f], [sx * (gb + 0.004), yt, zr + (zf - zr) * f], 0.075); }
  if (p.loft === 'bakkie') { bx(p.W - 0.3, 0.04, hl + p.cabin[0] - 0.15, 0, 0.62, (-hl + p.cabin[0]) / 2, 0x2a2c2c); }
  for (const [w, h, d, x, y, z, c] of [...faceParts(p), ...extras(p)]) for (const sx of x ? [-1, 1] : [1]) bx(w, h, d, sx * x, y, z, c);
  trafficWheels(p, add, 7);
  bx(p.W - 0.34, 0.5, p.L - 0.5, 0, 0.46, 0, 0x101112); const g = mergeGeometries(parts); g.computeBoundingSphere(); return g;
}
// lamps, grille, bumpers and strips of a lofted body: [w, h, d, x (0 = centre, else mirrored), y, z, colour]
function faceParts(p) {
  const hl = p.L / 2, W = p.W, k = 0x17191a, ch = 0xb9bdbb, lamp = 0xf1f3ea, red = 0xb3241b, amber = 0xe08a24;
  if (p.loft === 'saloon') return [[W * 0.86, 0.2, 0.03, 0, 0.645, hl + 0.002, k], [0.15, 0.15, 0.03, W * 0.37, 0.65, hl + 0.015, lamp], [0.13, 0.13, 0.03, W * 0.255, 0.65, hl + 0.015, lamp], [0.1, 0.17, 0.035, 0.062, 0.65, hl + 0.014, ch], [0.07, 0.13, 0.04, 0.062, 0.65, hl + 0.016, k], [W * 0.95, 0.13, 0.13, 0, 0.42, hl - 0.005, k], [W * 0.95, 0.025, 0.135, 0, 0.47, hl, ch], [W * 0.95, 0.13, 0.13, 0, 0.42, -hl + 0.005, k], [0.17, 0.045, 0.03, W * 0.36, 0.52, hl + 0.004, amber],
    [0.34, 0.16, 0.03, W * 0.335, 0.69, -hl - 0.004, red], [0.1, 0.16, 0.034, W * 0.42, 0.69, -hl - 0.004, amber], [0.5, 0.12, 0.02, 0, 0.66, -hl - 0.004, 0xe3e1d2], [0.03, 0.05, p.L - 0.5, W / 2 + 0.002, 0.56, 0, k]];
  if (p.loft === 'minibus') return [[W * 0.56, 0.11, 0.03, 0, 0.6, hl + 0.004, k], [0.34, 0.17, 0.05, W * 0.345, 0.66, hl - 0.01, lamp], [W * 0.93, 0.2, 0.12, 0, 0.36, hl - 0.01, 0xcfccc2], [W * 0.5, 0.09, 0.13, 0, 0.36, hl - 0.004, k], [W * 0.93, 0.17, 0.12, 0, 0.34, -hl + 0.01, 0xcfccc2], [0.13, 0.42, 0.04, W * 0.43, 0.9, -hl, red], [0.5, 0.12, 0.02, 0, 0.62, -hl - 0.004, 0xe3e1d2], [0.012, 0.1, p.L - 0.9, W / 2 + 0.002, 0.86, 0, 0xe7b62a], [0.012, 0.045, p.L - 0.9, W / 2 + 0.003, 0.77, 0, 0x2a6b45], [0.02, 0.03, 2.1, W / 2, 1.1, -0.75, 0x9c9a92]];
  return [[W * 0.62, 0.2, 0.03, 0, 0.75, hl + 0.004, k], [W * 0.56, 0.03, 0.04, 0, 0.78, hl + 0.01, ch], [0.3, 0.17, 0.04, W * 0.38, 0.76, hl - 0.004, lamp], [W * 0.98, 0.17, 0.16, 0, 0.45, hl, ch], [W * 0.95, 0.13, 0.14, 0, 0.46, -hl, k], [0.12, 0.34, 0.04, W * 0.44, 0.84, -hl, red], [0.5, 0.12, 0.02, 0, 0.62, -hl - 0.004, 0xe3e1d2]];
}

const mat = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
export function carPaint(color) { return applySurfaceDetail(new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.62, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.1 }), 'lacquer'); }
const softBox=(w,h,d,m,x,y,z,parent,radius=.025)=>{const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,1,Math.min(radius,w*.25,h*.25,d*.25)),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;};
const box = (w, h, d, m, x, y, z, parent) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; parent && parent.add(o); return o; };

// side profile of the lower body (x = along the car, y = up), arches cut for both axles, then extruded across the width and turned so the length runs along z
function lowerBody(p) {
  const { L, W, wb, wr, belt } = p, pts = [], hl = L / 2, y0 = 0.24, arch = r => { const a = []; for (let i = 0; i <= 14; i++) { const t = Math.PI * i / 14; a.push([Math.cos(t) * r, y0 + Math.sin(t) * (r * 0.98)]); } return a; };
  const r = wr + 0.1, f = wb / 2, hood = belt - 0.03, nose = belt * 0.62;
  pts.push([hl - 0.08, y0], [hl, y0 + 0.16], [hl + 0.01, nose], [hl - 0.3, hood - 0.17], [hl - 0.95, hood - 0.08], [hl * 0.12, belt - 0.01], [-hl * 0.25, belt - 0.02], [p.cabin[0], belt - .055], [-hl + 0.55, belt - 0.1], [-hl + 0.1, belt - 0.17], [-hl, belt - 0.34], [-hl, y0 + 0.2], [-hl + 0.1, y0]);   // sloped nose, flowing hood, lower tail
  for (const [x, y] of arch(r).reverse()) pts.push([x - f, y]);   // rear arch (right to left traversal)
  for (const [x, y] of arch(r).reverse()) pts.push([x + f, y]);   // front arch
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: W - 0.2, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, -(W - 0.2) / 2); g.rotateY(-Math.PI / 2); g.translate(0, GROUND, 0); return g;
}
function greenhouse(p) {
  const { W, belt, H, cabin: [z0, z1] } = p, a = W * (p.ga || 0.43), b = W * (p.gb || 0.34), fr = p.screen ?? 0.62 + (p.rack ? 0.15 : 0), bk = p.back ?? 0.5, t0 = z0 + 0.62 * (z1 - z0) * 0.5, t1 = z1 - 0.7, yb = belt, yt = H - 0.04;
  const v = [-a, yb, z0, a, yb, z0, a, yb, z1, -a, yb, z1, -b, yt, z0 + bk, b, yt, z0 + bk, b, yt, z1 - fr, -b, yt, z1 - fr];
  void t0; void t1; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex([0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 4, 5, 6, 4, 6, 7]); g.computeVertexNormals(); g.translate(0, GROUND, 0); return g;
}

// the bonnet is the upward-facing surface of the lower body between the windscreen base and the nose: cut it out so it can bend up and fly off
function splitHood(g, p, rear=false) {
  const ng = g.index ? g.toNonIndexed() : g, pos = ng.attributes.position, nor = ng.attributes.normal, uv = ng.attributes.uv, hl = p.L / 2, z0 = Math.max(0.25, hl * 0.12), z1 = hl - 0.28, yTop = GROUND + p.belt - 0.45;
  const rp = [], rn = [], ru = [], hp = [], hn = [], hu = []; let hy = -1e9;
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3, ny = (nor.getY(i) + nor.getY(i + 1) + nor.getY(i + 2)) / 3;
    const isHood = (rear ? cz < p.cabin[0] && cz > -hl+.09 : cz > z0 && cz < z1) && ny > 0.5 && cy > yTop && Math.abs(cx) < p.W / 2 - 0.12, A = isHood ? hp : rp, N = isHood ? hn : rn, U = isHood ? hu : ru; if (isHood) hy = Math.max(hy, cy);
    for (let k = 0; k < 3; k++) { A.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k)); N.push(nor.getX(i + k), nor.getY(i + k), nor.getZ(i + k)); if (uv) U.push(uv.getX(i + k), uv.getY(i + k)); }
  }
  const mk = (a, n, u) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (u.length) b.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return b; };
  return { rest: mk(rp, rn, ru), hood: mk(hp, hn, hu), hinge: [z0, hy > -1e8 ? hy - 0.02 : GROUND + p.belt - 0.1] };
}


// ---- door openings ----
// ONE authoritative door per side: the lower body used to be a solid block across the whole cabin, with a door panel buried inside its flank. Opening the door swung the
// panel away and left the body's own flank behind it (a second, closed door) that the occupant then clipped through. Now the flank has a real opening and the panel fills it.
// doorRect is the single source for both the opening in the body and the panel that closes it (car frame, before GROUND).
export function doorRect(p) {
  if (p.modern) return modernDoor(p, p.modern);
  const [z0, z1] = p.cabin, rearArchEnd = -p.wb / 2 + (p.wr + 0.1) + 0.03;   // the opening starts after the rear wheel arch, so it never meets the arch cut-out
  const front = Math.min(z1 - 0.28, p.wb / 2 - p.wr - 0.12), back = Math.max(z0 + 0.12, rearArchEnd);   // and ends before the front one
  return { z0: p.loft ? Math.max(back, front - 1.25) : back, z1: front, y0: 0.36, y1: p.belt - 0.12 };
}
// clip a triangle's polygon (vertex = array of numbers: x y z nx ny nz u v) to the half-plane keep(v) >= 0 (Sutherland-Hodgman, attributes interpolated)
function clipPoly(poly, f) {
  const out = []; for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push(a.map((v, k) => v + (b[k] - v) * t)); }
  } return out;
}
// remove the rectangle (z in [r.z0,r.z1], y in [r.y0,r.y1]) from the flat flank triangles on both sides of a non-indexed geometry
export function cutDoorOpenings(g, p, rect) {
  const ng = g.index ? g.toNonIndexed() : g, pos = ng.attributes.position, nor = ng.attributes.normal, uv = ng.attributes.uv, P = [], hole = { z0: rect.z0, z1: rect.z1, y0: rect.y0 + GROUND, y1: rect.y1 + GROUND };
  const V = i => [pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0];
  const emit = poly => { for (let k = 1; k + 1 < poly.length; k++) P.push(poly[0], poly[k], poly[k + 1]); };
  for (let i = 0; i < pos.count; i += 3) {
    const tri = [V(i), V(i + 1), V(i + 2)], flank = tri.every(v => Math.abs(v[3]) > 0.98 && Math.abs(Math.abs(v[0]) - p.W / 2) < 0.02);
    if (!flank) { emit(tri); continue; }
    // outside the opening = four convex pieces: behind it, ahead of it, below it, above it (within its z span)
    const pieces = [clipPoly(tri, v => hole.z0 - v[2]), clipPoly(tri, v => v[2] - hole.z1),
      clipPoly(clipPoly(clipPoly(tri, v => v[2] - hole.z0), v => hole.z1 - v[2]), v => hole.y0 - v[1]), clipPoly(clipPoly(clipPoly(tri, v => v[2] - hole.z0), v => hole.z1 - v[2]), v => v[1] - hole.y1)];
    for (const q of pieces) if (q.length >= 3) emit(q);
  }
  const arr = k => new Float32Array(P.flatMap(v => v.slice(k, k + (k === 6 ? 2 : 3)))), b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.BufferAttribute(arr(0), 3)); b.setAttribute('normal', new THREE.BufferAttribute(arr(3), 3)); if (uv) b.setAttribute('uv', new THREE.BufferAttribute(arr(6), 2)); return b;
}

export function buildCarModel(profile = 'coupe', color, join = true) {
  const p = VEHICLES[profile] || VEHICLES.coupe, root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.name = 'car:' + profile;
  const paint = carPaint(color || p.color), glass = new THREE.MeshPhysicalMaterial({ color: 0x0e1a20, roughness: 0.04, metalness: 0.7, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.4 });
  if(periodSaloon(p)||p.modern==='minibus'){glass.opacity=p.modern==='minibus'?.43:.52;glass.metalness=.16;glass.roughness=.085;glass.color.setHex(0x34434a);}
  const black = applySurfaceDetail(mat(0x15181a,.8),'vinyl'), chrome = applySurfaceDetail(mat(0xb3b8b6,.22,.9),'carAlloy'), trim = applySurfaceDetail(mat(0x232628,.6,.2),'vinyl'), cloth=applySurfaceDetail(mat(0x3a3a3c,.9),'upholstery');
  const grp = (name, kind, parent = body) => { const g = new THREE.Group(); g.name = name; g.userData.part = kind; parent.add(g); return g; };
  const parts = [], dentMeshes = [], skin = p.modern ? modernSkin(p, p.modern) : null, down = g => g.translate(0, GROUND, 0), lowG = skin ? down(skin.paint(0)) : p.loft ? loftBody(p) : lowerBody(p), { rest: restG, hood: hoodG, hinge: hoodHinge } = skin ? { rest: lowG, hood: down(skin.paint(3)), hinge: [skin.hood[1], Y(skin.hood[0])] } : splitHood(lowG, p);
  const boot = skin ? { rest: restG } : splitHood(restG,p,true), hinge = grp('boot','boot');
  const lid = new THREE.Mesh(boot.hood,paint);
  hinge.position.set(0,Y(p.belt-.055),p.cabin[0]);
  lid.position.copy(hinge.position).negate(); hinge.add(lid);
  if (skin) { hinge.position.set(0, Y(skin.boot[0]), skin.boot[1]); const [gy, gz] = [hinge.position.y, hinge.position.z], hung = (g, m) => { const o = new THREE.Mesh(down(g).translate(0, -gy, -gz), m); o.castShadow = o.receiveShadow = true; hinge.add(o); return o; }; hinge.remove(lid); hung(skin.paint(2), paint); hung(skin.glass(2), glass); }
  const depth=Math.max(.12,p.L/2+p.cabin[0]-.1), width=p.W-.28;
  const well=grp('luggage well','trim'); well.visible=depth>.2;   // a van's tail is its cabin
  well.position.set(0,Y(p.belt-.055)-.34,p.cabin[0]-depth/2);
  box(width,.04,depth,black,0,0,0,well);
  for(const sign of [-1,1]){
    box(.04,.29,depth,trim,sign*width/2,.14,0,well);
    box(width,.23,.04,trim,0,.11,sign*depth/2,well);
  }
  for(let i=-3;i<=3;i++) box(.024,.014,depth*.91,trim,i*width/9,.026,0,well);
  const lo = new THREE.Mesh(skin ? boot.rest : cutDoorOpenings(boot.rest, p, doorRect(p)), paint); lo.castShadow = lo.receiveShadow = true; body.add(lo); dentMeshes.push(lo);
  const hoodPiv = grp('hood', 'hood'), hoodMesh = new THREE.Mesh(hoodG, paint); hoodMesh.castShadow = true; hoodMesh.receiveShadow = !!skin; hoodPiv.position.set(0, hoodHinge[1], hoodHinge[0]); hoodMesh.position.set(0, -hoodHinge[1], -hoodHinge[0]); hoodPiv.add(hoodMesh); dentMeshes.push(hoodMesh);
  // under the bonnet: a dark tray and an engine block, so a missing bonnet shows something instead of the ground
  { const ebl = mat(0x0c0d0e, 0.95), blk = mat(0x3a3f42, 0.5, 0.6); const bay = Math.min(p.L * 0.3, p.L / 2 - 0.16 - hoodHinge[0]), eng = Math.min(0.7, bay - 0.06); const tray = box(p.W * 0.8, 0.04, bay, ebl, 0, hoodHinge[1] - (skin ? 0.42 : 0.2), hoodHinge[0] + bay / 2, body); tray.name = 'engine tray'; box(0.62, 0.3, eng, blk, 0, hoodHinge[1] - (skin ? 0.5 : 0.34), hoodHinge[0] + bay * 0.55, body); }
  const gh = new THREE.Mesh(skin ? down(skin.glass(0)) : greenhouse(p), glass); body.add(gh); const [z0, z1] = p.cabin, hl = p.L / 2;
  // roof panel, frame and pillars: bars run exactly between the greenhouse corners, so nothing floats or pokes through the glass
  const bar = (a, b, w, d, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), o = new THREE.Mesh(new THREE.BoxGeometry(w, d, L), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.lookAt(B); o.castShadow = true; body.add(o); return o; };
  const ga = p.W * (p.ga || 0.43), gb = p.W * (p.gb || 0.34), yt = Y(p.H - 0.04), yb = Y(p.belt), zf = z1 - (p.screen ?? 0.62 + (p.rack ? 0.15 : 0)), zr = z0 + (p.back ?? 0.5), roofL = zf - zr;
  const lining = mat(0x0f1011, 0.95); lining.side = THREE.BackSide; if (skin) { body.add(new THREE.Mesh(down(skin.black(0)), black), new THREE.Mesh(lo.geometry, lining)); }   // seen from the driver's seat and through the glass
  if (!skin) box(gb * 2 + 0.02, 0.07, Math.max(0.5, roofL) + 0.06, paint, 0, yt + 0.02, (zf + zr) / 2, body);
  if (!skin) for (const sx of [-1, 1]) {
    bar([sx * ga, yb, z1], [sx * gb, yt, zf], 0.07, 0.07, paint); bar([sx * ga, yb, z0], [sx * gb, yt, zr], 0.08, 0.07, paint);   // A and C pillars
    bar([sx * (ga - 0.01), yb, (z0 + z1) / 2 - 0.12], [sx * (gb + 0.01), yt, (zf + zr) / 2 - 0.12], 0.06, 0.06, black);                  // B pillar
    bar([sx * gb, yt, zf], [sx * gb, yt, zr], 0.05, 0.05, black); bar([sx * ga, yb + 0.01, z1], [sx * ga, yb + 0.01, z0], 0.04, 0.05, black);   // roof rail, window sill line
  }
  if (!skin) box(gb * 2 - 0.1, 0.03, 0.05, black, 0, yt - 0.015, zf, body);   // windscreen header
  // interior: tub, seats, dash, steering wheel
  const cabDoor=doorRect(p),seatZ = p.modern==='minibus'?(cabDoor.z0+cabDoor.z1)/2+.10:(z0+z1)/2+0.05;
  // Continuous opaque floor and bulkhead, inset from the painted exterior.
  // The passenger tub is a rigid visual assembly, not part of the outer
  // crumple skin. Door openings and their actual hinges remain unchanged.
  const cabinWidth=p.W-.18,cabinFloorY=Y(p.belt-.8),floorFrom=z0-.01,floorTo=z1-.17;
  const tubParts=[new THREE.BoxGeometry(cabinWidth,.10,floorTo-floorFrom).translate(0,cabinFloorY,(floorFrom+floorTo)/2),
    new THREE.BoxGeometry(cabinWidth,.65,.10).translate(0,Y(p.belt-.435),z1-.30)];
  for(const sx of [-1,1])tubParts.push(new THREE.BoxGeometry(.055,.12,floorTo-floorFrom).translate(sx*(cabinWidth/2-.0275),cabinFloorY+.065,(floorFrom+floorTo)/2));
  const cabinTub=new THREE.Mesh(mergeGeometries(tubParts),black);cabinTub.name='Opaque cabin floor and bulkhead';cabinTub.castShadow=cabinTub.receiveShadow=true;body.add(cabinTub);tubParts.forEach(g=>g.dispose());
  // Stock narrow models need a little more shoulder clearance, without
  // moving a seated player across the chassis after damage.
  const seatX=Math.max(.31,Math.min(.4,p.W*.5-.45)),seats = [];
  for (const sx of [-1, 1]) { const s = new THREE.Group(); softBox(0.46, 0.12, 0.5, cloth, 0, 0, 0, s,.034); softBox(0.46, 0.55, 0.1, cloth, 0, 0.3, -0.22, s,.022).rotation.x = -0.18; s.position.set(sx * seatX, Y(p.belt - 0.43), seatZ - 0.15); body.add(s); seats.push(s); }
  if(p.modern==='minibus'){for(const z of [-.26,-1.08,-1.90]){for(const x of [-.52,0,.52]){const s=new THREE.Group();s.name='rear passenger upholstery';softBox(.45,.12,.44,cloth,0,0,0,s,.03);softBox(.45,.49,.085,cloth,0,.25,-.22,s,.018).rotation.x=-.08;box(.10,.24,.10,trim,0,-.14,-.08,s);s.position.set(x,Y(p.belt-.46),z);body.add(s);}}}
  softBox(p.W * 0.8, 0.18, 0.36, black, 0, Y(p.belt - 0.02), z1 - 0.28, body,.045);
  const dashboard=cockpitDetails(p,GROUND);body.add(dashboard.root);
  // Keep the original physical rim, now as a named steerable assembly rather
  // than baked into the dashboard. The three spokes make its turn readable.
  // The driver should never see the road or front tyres through a missing footwell bulkhead.
  const column=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.26,12).rotateX(Math.PI/2),trim);column.position.set(-.4,Y(p.belt+.02),z1-.49);body.add(column);
  const steeringWheel=new THREE.Group(), steeringSpin=new THREE.Group();steeringWheel.name='Steering wheel';steeringWheel.position.set(-.4,Y(p.belt+.02),z1-.62);steeringWheel.rotation.x=steeringTilt(p);steeringWheel.add(steeringSpin);body.add(steeringWheel);
  const spokes=[new THREE.TorusGeometry(.17,.018,8,28)];
  for(const a of [-Math.PI/2, .08*Math.PI, .92*Math.PI])spokes.push(new THREE.BoxGeometry(.122,.035,.023).translate(.09,0,0).rotateZ(a));
  const rim=new THREE.Mesh(mergeGeometries(spokes),trim);rim.name='Steering rim and spokes';steeringSpin.add(rim);spokes.forEach(g=>g.dispose());
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.065,.072,.034,16).rotateX(Math.PI/2),black);hub.name='Steering hub';steeringSpin.add(hub);
  // lamps, grille, plates, exhaust
  const hlM = new THREE.MeshStandardMaterial({ color: 0xe9f2ff, emissive: 0xcfe6ff, emissiveIntensity: 0.15, roughness: 0.2 }), tlM = new THREE.MeshStandardMaterial({ color: 0x8a1a14, emissive: 0xff2210, emissiveIntensity: 0.25, roughness: 0.3 });
  const heads = [], tails = [], inks = {};
  // Rounded outer optical capsule; round lamps use a shallow convex cover, not a flat disc.
  const lens = (w,h,d,m,x,y,z,round=false) => { const g=round?new THREE.SphereGeometry(1,20,8).scale(w/2,h/2,d/2):new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.25);const o=new THREE.Mesh(g,m);o.name='optical lens';o.position.set(x,y,z);body.add(o);return o; }; if(periodSaloon(p)){hlM.color.setHex(0xaebbc4);hlM.emissiveIntensity=.04;}
  const later = []; if (skin) skin.fittings((w, h, d, x, y, z, c, ry, role) => { const m = c == null ? paint : c === 0xf1f3ea ? hlM : c === 0xb3241b ? tlM : c === 0xe3e1d2 && w > .4 ? null : mat(c, c === 0x8f989c ? .15 : .6, c === 0x8f989c ? .9 : 0); if (!m) return; const optical=m===hlM||m===tlM;const o = optical?lens(w,h,d,m,x,Y(y),z,role==='round'):role === 'round' ? new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, d, 20).rotateX(Math.PI / 2), m) : role==='mirror'&&h>.08&&d>.05?softBox(w,h,d,m,x,Y(y),z,body,.026):box(w, h, d, m, x, Y(y), z, body); if (role === 'round') { if(!optical){o.position.set(x, Y(y), z); body.add(o);} role = ''; } o.rotation.y = ry || 0; if (m === hlM) heads.push(o); if (m === tlM) tails.push(o); if (role) later.push([o, Math.sign(x)]); }, (t, c, role) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); g.translate(0, GROUND, 0); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(t.length / 3 * 2), 2)); const o = new THREE.Mesh(g, c == null ? paint : c === 0xf1f3ea ? hlM : c === 0xb3241b ? tlM : inks[c] ||= mat(c, c === 0xb9bdbb ? .25 : .55, c === 0xb9bdbb ? .9 : 0)); body.add(o); if (o.material === hlM) heads.push(o); if (o.material === tlM) tails.push(o); if (role === 'door') later.push([o, Math.sign(t[0])]); });
  else if (p.loft) { for (const [w, h, d, x, y, z, c] of [...faceParts(p), ...extras(p)]) for (const sx of x ? [-1, 1] : [1]) { const lamp = c === 0xf1f3ea, red = c === 0xb3241b, m = c == null ? paint : lamp ? hlM : red ? tlM : mat(c, c === 0xb9bdbb ? 0.25 : 0.6, c === 0xb9bdbb ? 0.9 : 0); let o; if(lamp||red)o=lens(w,h,d,m,sx*x,Y(y),z,lamp&&p.loft==='saloon');else o = box(w, h, d, m, sx * x, Y(y), z, body); if (lamp) heads.push(o); if (red) tails.push(o); }
    if (p.loft === 'minibus') for (const f of [0.24, 0.47, 0.7]) for (const sx of [-1, 1]) bar([sx * (ga + 0.004), yb, z0 + (z1 - z0) * f], [sx * (gb + 0.004), yt, zr + (zf - zr) * f], 0.08, 0.05, paint); if (p.loft === 'bakkie') box(p.W - 0.3, 0.04, hl + z0 - 0.15, trim, 0, Y(0.62), (-hl + z0) / 2, body); }
  else for (const sx of [-1, 1]) { heads.push(lens(p.W*.22,.1,.06,hlM,sx*p.W*.33,Y(p.belt-.18),hl));tails.push(lens(p.W*.26,.09,.05,tlM,sx*p.W*.31,Y(p.belt-.22),-hl-.01)); box(0.07, 0.07, 0.3, chrome, sx * p.W * 0.3, Y(0.3), -hl + 0.05, body).rotation.x = Math.PI / 2; }
  if (!p.loft) box(p.W * 0.42, 0.15, 0.04, black, 0, Y(p.belt - 0.3), hl + 0.0, body); const bF = grp('bumper front', 'bumper'), bR = grp('bumper rear', 'bumper'); if (!skin) dentMeshes.push(box(p.W * 0.9, 0.12, 0.14, black, 0, Y(0.25), hl - 0.02, bF), box(p.W * 0.9, 0.12, 0.14, black, 0, Y(0.25), -hl + 0.02, bR));
  let plateAt = skin ? 0.42 : 0.5; const words = plateText(plates.region, plates.next ?? ++plates.n * .377), face = new THREE.CanvasTexture(drawPlate(document.createElement('canvas'), words)); plates.next = null; face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 8; const plateMat = new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 }), plate = (z, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.112), plateMat); m.position.set(0, Y(s < 0 && skin ? 0.66 : plateAt), z + s * (skin ? 0.03 : 0.012)); if (s < 0) m.rotation.y = Math.PI; body.add(m); };
  if (skin?.plates) { plateAt = skin.plates[0][0]; plate(skin.plates[0][1], 1); plateAt = skin.plates[1][0]; plate(skin.plates[1][1], -1); } else { plate(hl + 0.0, 1); plate(-hl - 0.0, -1); }
  if (p.tailgate) { body.updateMatrixWorld(true); const gate = hinge.children[0]; for (const o of [...body.children]) if (o.isMesh && o.position.z < -p.L / 2 + 0.12 && o.position.y > Y(0.55)) gate.attach(o); }   // lamps and plate ride on the tailgate
  if (p.spoiler) { const sp = grp('spoiler', 'spoiler'); hinge.attach(sp); dentMeshes.push(box(p.W * 0.74, 0.05, 0.3, paint, 0, Y(belt0(p) + 0.18), -hl + 0.28, sp)); for (const sx of [-1, 1]) box(0.05, 0.18, 0.12, black, sx * p.W * 0.28, Y(belt0(p) + 0.08), -hl + 0.28, sp); }
  if (p.rack) for (const sx of [-1, 1]) box(0.04, 0.05, z1 - z0 - 0.9, chrome, sx * p.W * 0.33, Y(p.H + 0.06), (z0 + z1) / 2 - 0.2, body);
  // side skirts, door shut lines and handles: small things that make the flank read as a car
  if (!skin) for (const sx of [-1, 1]) { box(0.05, 0.1, p.wb - 0.5, black, sx * (p.W / 2 - 0.02), Y(0.27), 0, body); /* The hinged panel itself defines the shut line; no floating strips. */ }
  if (!skin) box(p.W * 0.86, 0.04, 0.16, black, 0, Y(0.2), hl + 0.0, bF);   // front splitter
  // doors: a paint panel on each side that swings on its front edge. Right-hand drive like Cape Town: the driver sits on the -x side (the car's right when facing +z).
  const doors = [], glassMeshes=[gh];

  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(), dz0 = doorRect(p).z0, dz1 = doorRect(p).z1, dl = dz1 - dz0; piv.position.set(sx * (p.W / 2 - 0.04), 0, dz1);
    if (skin) {   // the panel is the car's own skin, cut out where the hole is
      const hang = (g, m) => { const o = new THREE.Mesh(down(g).translate(-piv.position.x, 0, -piv.position.z), m); o.castShadow = o.receiveShadow = m === paint; piv.add(o); return o; }, dr = doorRect(p), at = sx * (p.W / 2 - .09) - piv.position.x;
      const panel = hang(skin.paint(sx), paint); dentMeshes.push(panel); piv.name = 'door ' + (sx < 0 ? 'right' : 'left'); piv.userData.part = 'door'; panel.geometry.userData.shared=true;const inner = new THREE.Mesh(panel.geometry, lining); piv.add(inner); hang(skin.black(sx), black); glassMeshes.push(hang(skin.glass(sx), glass));
      box(.03, dr.y1 - dr.y0 - .06, dl * .9, trim, at, Y((dr.y0 + dr.y1) / 2), -dl * .5, piv); box(.1, .058, .36, black, at - sx * .05, Y(.68), -dl * .59, piv); box(.018, .047, .09, chrome, at - sx * .03, Y(.77), -dl * .32, piv);
      for (const [o, side] of later) if (side === sx) { o.position.x -= piv.position.x; o.position.z -= piv.position.z; piv.add(o); }
    } else {
    const dr = doorRect(p), panel = box(0.07, dr.y1 - dr.y0 + 0.02, dl, paint, 0, Y((dr.y0 + dr.y1) / 2), -dl / 2, piv); panel.scale.x = 1; dentMeshes.push(panel); piv.name = 'door ' + (sx < 0 ? 'right' : 'left'); piv.userData.part = 'door'; box(0.075, 0.04, dl - 0.1, black, 0, Y(0.4), -dl / 2, piv); box(0.08, 0.025, 0.16, chrome, 0, Y(p.belt - 0.08), -dl * 0.82, piv);
    const mirror=new THREE.Group();
    mirror.name='door mirror';mirror.userData.part='mirror';
    mirror.position.set(sx*.14,Y(p.belt+.09),-.14);
    piv.add(mirror);
    box(.16,.025,.03,black,-sx*.12,-.02,0,mirror);
    box(.072,.1,.2,paint,0,0,0,mirror);
    box(.067,.078,.012,chrome,0,0,-.101,mirror);
    // Split side glass at the B pillar. Only the front pane and its trim
    // follow the hinge, keeping the open doorway clear during boarding.
    const pane=(parent,back,front,topFront,topBack)=>{
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute([
        sx*ga,yb,back, sx*ga,yb,front, sx*gb,yt,topFront, sx*gb,yt,topBack
      ],3));
      g.setIndex(sx>0?[0,2,1,0,3,2]:[0,1,2,0,2,3]);
      if(parent===piv)g.translate(-piv.position.x,0,-piv.position.z);
      g.computeVertexNormals();
      const mesh=new THREE.Mesh(g,glass);
      parent.add(mesh);glassMeshes.push(mesh);
    };
    const split=p.loft?dz0:(z0+z1)/2-.12,upper=(zf+zr)/2-.12;
    pane(body,z0,split,upper,zr);
    pane(piv,split,z1,zf,upper);
    box(.046,.045,z1-split,black,sx*ga-piv.position.x,yb,(z1+split)/2-dz1,piv);
    box(.055,.38,dl*.88,trim,-sx*.066,Y(.58),-dl*.5,piv);
    box(.1,.058,.36,black,-sx*.13,Y(.65),-dl*.59,piv);
    box(.018,.047,.09,chrome,-sx*.094,Y(.74),-dl*.32,piv);
    }
    body.add(piv); doors.push({ pivot: piv, side: sx, open: 0, target: 0, len: dl, hang: 0 });
  }
  // wheels (front pair first, left then right), each a steering pivot holding [tyre, rim group, disc]: a pivot's children are [0]=tyre [1]=rim, as geo/vehicle.js expects
  const wheels = [], discG = new THREE.CylinderGeometry(p.wr * .55,p.wr * .55,.03,20).rotateZ(Math.PI/2),disc=mat(0x6d7270,.4,.8),cal=mat(0xa52a22,.5,.2);
  const periodMats=new Map(),period=periodSaloon(p),wheelMaterial=(c,k)=>{const key=k+':'+c;if(!periodMats.has(key))periodMats.set(key,applySurfaceDetail(mat(c,k==='tyre'?.92:.36,k==='tyre'?0:.65),k==='tyre'?'tyre':'carAlloy'));return periodMats.get(key);};
  for (const z of [p.wb / 2, -p.wb / 2]) for (const sx of [-1, 1]) {
    const piv=new THREE.Group(),rim=new THREE.Group();let tyre;
    {for(const part of periodWheelParts(p.wr,sx,true,period)){const o=new THREE.Mesh(part.g,wheelMaterial(part.color,part.kind));o.castShadow=o.receiveShadow=true;if(part.kind==='tyre')tyre=o;else rim.add(o);}}
    piv.add(tyre, rim); const dsk = new THREE.Mesh(discG, disc); dsk.position.x = sx * -0.03; piv.add(dsk); const cl = box(0.06, 0.12, 0.18, cal, sx * -0.07, 0.0, p.wr * 0.4, piv); void cl;
    piv.position.set(sx * p.track / 2, GROUND + p.wr, z); root.add(piv); wheels.push({ pivot: piv, tyre, rim, front: z > 0, side: sx, rest: [sx * p.track / 2, -0.12, z] });
  }
  root.userData = { paint, wheels: wheels.map(w => w.pivot), profile };
  const out = {
    root, body, paint, glass, wheels, doors, dentMeshes, glassMeshes, hood: { pivot: hoodPiv, hang: 0 }, hoodHinge, lights: { heads, tails, hlM, tlM }, dims: p, seats, cabinTub,steeringWheel, steeringSpin,dashboard,
    setInstrumentSpeed(mps){dashboard.setSpeed(mps);},
    setSteering(turn) { steeringSpin.rotation.z = -Math.max(-1.1,Math.min(1.1,(Number.isFinite(turn)?turn:0)*2.6)); },
    anchors: { seat: [-seatX, p.belt - 0.43 + 0.06 - 0.45 + GROUND, seatZ - 0.05], doorD: [-(p.W / 2 + 0.55), GROUND + 0.9, seatZ + 0.1], doorP: [p.W / 2 + 0.55, GROUND + 0.9, seatZ + 0.1], exitD: [-(p.W / 2 + 0.95), GROUND, seatZ + 0.1], exitP: [p.W / 2 + 0.95, GROUND, seatZ + 0.1], headL: periodSaloon(p)?[-p.W*.5*.69,GROUND+.686,hl+.065]:[-p.W*.33,GROUND+p.belt-.18,hl], headR: periodSaloon(p)?[p.W*.5*.69,GROUND+.686,hl+.065]:[p.W*.33,GROUND+p.belt-.18,hl] },
    setLamps(head, brake, reverse) { hlM.emissiveIntensity = head ? (period?2:2.4) : (period?.04:.15); tlM.emissiveIntensity = brake ? 3.2 : head ? 0.9 : 0.25; },
    trunk:{pivot:hinge,target:0},
    togglePanel(index) {
      const panel=index===2 ? this.trunk : doors[index];
      panel.target=panel.target?0:1;
      return panel.target;
    },
    setDoor(i, open) { doors[i].target = open ? 1 : 0; },
    update(dt) {
      hinge.rotation.x+=(out.trunk.target*1.14-hinge.rotation.x)*(1-Math.exp(-7*dt)); if(p.tailgate)for(const o of hinge.children)o.rotation.x=-2.3*hinge.rotation.x;   // a tailgate folds down and back, a boot lid lifts
      for (const d of doors) { d.open += (d.target - d.open) * (1 - Math.exp(-9 * dt)); d.pivot.rotation.y = -d.side * (d.open + d.hang * 0.55); } },
    dispose() { root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); [paint, glass, black, chrome, trim,cloth,...dashboard.mats,...periodMats.values()].forEach(m => m.dispose()); },
  };
  if (join) joinCar(out);
  return out;
}
const belt0 = p => p.belt;
// the old one-call API (level palette preview, streamed world): a ready group with .userData.paint and .userData.wheels
export function carMesh(color = '#c0392b', profile = 'coupe') { const m = buildCarModel(profile, color); m.root.userData.model = m; return m.root; }
void mergeGeometries;
