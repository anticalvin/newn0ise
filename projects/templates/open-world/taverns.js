// Roadside taverns: a timber bar with a deep veranda, a tin roof, a gable board, painted railings, tables outside and strings of bulbs that come on after dark. The names are invented.
import * as THREE from 'three';
import { kit } from './stalls.js';

/* name, line under it, board, lettering, walls, trim */
export const BARS = [
  ['The Salty Dassie', 'cold drinks · hot chips', '#2f6f6a', '#f6ecd2', 0x6fa79c, 0xf0e6cc], ['Boomslang Tap', 'kitchen open', '#7b2f24', '#f8e4b0', 0xd9b35e, 0x8c3b2c],
  ['The Old Windlass', 'fish · braai · pool', '#234a63', '#f3ead4', 0xe9e2cf, 0x2f6d86], ['Tant Nel se Stoep', 'home cooking', '#c98a2e', '#2a1c12', 0xb8604a, 0xf2e3bd],
];
/* half width and half depth of the plot, building and tables together; the front faces +z */
export const PLOT = [6.6, 7.6];
/* solid boxes in the plot: x, z, half width, half height, half depth */
export const SOLID = [[0, -4.2, 4.7, 1.6, 2.5], [-3, 1.35, 1.75, .5, .07], [3, 1.35, 1.75, .5, .07], [-4.68, -.2, .07, .5, 1.5], [4.68, -.2, .07, .5, 1.5], [-3.6, 4.9, .95, .45, .8], [3.6, 4.9, .95, .45, .8], [0, 6.4, .95, .45, .8]];
const BULBS = (() => { const out = [], line = (a, b, n, sag) => { for (let i = 1; i < n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); } }; line([-4.6, 2.72, 1.45], [4.6, 2.72, 1.45], 24, .06); line([-4.7, 2.75, 1.4], [-5.4, 3.3, 7], 12, .5); line([4.7, 2.75, 1.4], [5.4, 3.3, 7], 12, .5); line([-5.4, 3.3, 7], [5.4, 3.3, 7], 20, .6); return out; })();

function house(wall, trim) {
  const k = kit(), T = 0x8f9a9c, floor = 0x8a6a48, dark = 0x2a211b, W = 4.6;
  k.box(0, -.55, -2.65, 9.6, 1.3, 8.2, 0x8a857b); k.box(0, .12, -.1, 9.5, .06, 3.1, floor); for (let i = 0; i < 14; i++) k.box(0, .152, -1.55 + i * .222, 9.5, .006, .02, 0x5f472f);
  // walls: back and sides whole, the front open above the counter
  k.box(0, 1.6, -6.6, W * 2, 2.9, .14, wall); for (const s of [-1, 1]) { k.box(s * W, 1.6, -4.2, .14, 2.9, 4.9, wall); k.box(s * 3.95, 1.6, -1.75, 1.3, 2.9, .14, wall); k.box(s * 3.95, 1.75, -1.67, .8, 1.1, .04, 0x9fc0c4); k.box(s * 3.95, 1.75, -1.655, .05, 1.1, .05, trim); k.box(s * 3.95, 1.75, -1.655, .8, .05, .05, trim); for (const a of [-1, 1]) k.box(s * 3.95 + a * .56, 1.75, -1.66, .28, 1.2, .05, trim); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(s * (W + .075), .4 + i * .32, -4.2, .015, .02, 4.9, dark); k.box(0, 2.85, -1.75, 6.6, .4, .14, wall); k.box(-.9, .72, -1.75, 4.8, 1.1, .14, wall); k.box(-.9, 1.3, -1.62, 4.9, .07, .62, 0x6d4a2c);
  for (let i = 0; i < 12; i++) k.box(-3.1 + i * .4, .72, -1.67, .03, 1.05, .02, trim); k.box(2.45, 1.4, -1.72, 1, 2.5, .06, dark);
  // inside: shelves of bottles behind the counter
  k.box(-.6, 1.6, -6.4, 7.4, 2.7, .1, 0x5b3c25); const GL = [0x3f6b3c, 0x7a3c1c, 0xb98a35, 0xd9d4c2, 0x2c4d63]; for (let r = 0; r < 3; r++) { k.box(-.6, 1.25 + r * .5, -6.2, 7, .05, .3, 0x7a5231); for (let i = 0; i < 30; i++) k.cyl(-3.9 + i * .23, 1.42 + r * .5, -6.18, .04, .28, GL[(i * 7 + r * 3) % 5], 0, 5); }
  for (let i = 0; i < 4; i++) { const x = -2.7 + i * 1.15; k.cyl(x, .8, -.95, .17, .06, 0x8c3b2c, 0, 10); k.cyl(x, .47, -.95, .03, .62, 0x4a4d4f, 0, 6); k.cyl(x, .18, -.95, .15, .03, 0x4a4d4f, 0, 10); }
  // veranda: posts with braces, a diamond railing with a gap at the steps, a beam
  for (const x of [-4.68, -1.2, 1.2, 4.68]) { k.box(x, 1.5, 1.38, .13, 2.75, .13, trim); if (Math.abs(x) > 2) for (const z of [-1.5]) k.box(x, 1.5, z, .13, 2.75, .13, trim); for (const s of [-1, 1]) if (Math.abs(x + s * .3) < 4.7) for (let i = 0; i < 4; i++) k.box(x + s * (.1 + i * .11), 2.46 + i * .11, 1.38, .13, .07, .07, trim, 0, 0); }
  k.box(0, 2.86, 1.38, 9.6, .16, .14, trim); for (const s of [-1, 1]) { k.box(s * 4.68, 2.86, -.15, .14, .16, 3.1, trim); k.box(s * 2.94, 1.08, 1.38, 3.4, .08, .12, trim); k.box(s * 2.94, .3, 1.38, 3.4, .06, .08, trim); k.box(s * 4.68, 1.08, -.1, .12, .08, 2.9, trim); k.box(s * 4.68, .3, -.1, .08, .06, 2.9, trim); }
  const lat = (x, z, side) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const u = (i - 2) * .115; k.box(side ? x : x + u, .69 + s * u * 1.35, side ? z + u : z, side ? .03 : .13, .06, side ? .13 : .03, trim); } }; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) lat(s * (1.55 + i * .56), 1.38, false); for (let i = 0; i < 5; i++) lat(s * 4.68, -1.2 + i * .56, true); }
  for (let i = 0; i < 2; i++) k.box(0, .02 - i * .1, 1.7 + i * .3, 2, .08, .34, floor);
  // tin roof: a gable over the house, a flatter skirt over the veranda, ribs on both
  const slab = (z0, y0, z1, y1, w, c) => { const L = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y0 - y1, z1 - z0); k.box(0, (y0 + y1) / 2, (z0 + z1) / 2, w, .06, L, c, a); for (let i = 0; i <= 24; i++) k.box(-w / 2 + w * i / 24, (y0 + y1) / 2 + .04, (z0 + z1) / 2, .035, .035, L, 0xa9b3b4, a); }; slab(-4.2, 4.75, -1.45, 3.1, 10, T); slab(-6.95, 3.1, -4.2, 4.75, 10, T); slab(-1.5, 3.2, 1.85, 2.88, 10, 0x7f8a8c);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.box(s * W, 3.12 + i * .26, -4.2, .12, .27, 4.9 * (1 - (i + .4) / 6.4), wall); k.box(0, 4.8, -4.2, 10.1, .08, .24, 0x6e787a); k.box(3.2, 4.9, -5, .5, 1.1, .5, 0x9c5a44);
  // the board stands on the skirt roof on two struts
  for (const s of [-1.5, 1.5]) k.box(s, 3.6, -.2, .08, 1.3, .08, 0x5b4a3a); k.box(0, 3.85, -.12, 5.1, 1.2, .1, trim);
  // tables outside, lamp poles for the strings, crates and a drum fire
  for (const [x, z] of [[-3.6, 4.9], [3.6, 4.9], [0, 6.4]]) { const c = [0xd9b23c, 0x4f8fa8][x > 0 ? 1 : 0]; for (let i = 0; i < 5; i++) k.box(x, .75, z - .3 + i * .15, 1.8, .045, .13, i & 1 ? 0xe9dfc4 : c); for (const s of [-1, 1]) { k.box(x, .44, z + s * .72, 1.8, .045, .26, c); k.box(x + s * .62, .38, z, .07, .07, 1.6, 0x6a4d30); for (const q of [-1, 1]) k.box(x + s * .62, .32, z + q * .34, .07, .92, .07, 0x6a4d30, q * .35); } for (let i = 0; i < 3; i++) k.cyl(x - .4 + i * .37, .87, z + (i - 1) * .13, .032, .2, GL[i], 0, 6); }
  for (const s of [-1, 1]) k.cyl(s * 5.4, 1.5, 7, .05, 3.7, 0x5b4a3a, 0, 6); k.cyl(5.2, .42, .4, .3, .86, 0x5a3a2a, 0, 12); for (let i = 0; i < 4; i++) k.box(-5.25, .18 + i * .3, -1 + (i % 2) * .05, .5, .27, .36, [0xb8342c, 0x2f6d9c][i % 2]); return k.done();
}
function bulbs() { const k = kit(); for (const b of BULBS) k.ball(...b, .05, 0xffffff); k.box(-.6, 2.62, -4, 6.4, .05, .1, 0xffffff); return k.done(); }
function sheet(lit) { const c = document.createElement('canvas'), W = 768, H = 176; c.width = W; c.height = H * BARS.length; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; BARS.forEach(([n, l, bg, fg], i) => { x.save(); x.translate(0, i * H); x.fillStyle = lit ? '#1c150c' : bg; x.fillRect(0, 0, W, H); if (!lit) for (let k = 0; k < 500; k++) { x.fillStyle = `rgba(${k % 2 ? '255,245,220' : '20,14,8'},${.03 + (k % 5) * .01})`; x.fillRect((k * 197) % W, (k * 89) % H, 4 + k % 30, 1 + k % 2); } x.strokeStyle = x.fillStyle = fg; x.lineWidth = 5; x.strokeRect(12, 12, W - 24, H - 24); x.font = '700 78px Georgia, "Times New Roman", serif'; x.fillText(n, W / 2, 74, W - 60); x.font = '500 32px "Helvetica Neue", Arial, sans-serif'; x.fillText(l, W / 2, 134, W - 80); x.restore(); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

let S = null;
const shared = () => S ||= { houses: BARS.map(b => house(b[4], b[5])), bulbs: bulbs(), boards: BARS.map((_, i) => { const g = new THREE.PlaneGeometry(4.86, 1.02).translate(0, 3.85, -.06), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setY(k, (BARS.length - 1 - i + u.getY(k)) / BARS.length); return g; }), paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), panel: new THREE.MeshStandardMaterial({ map: sheet(false), emissiveMap: sheet(true), emissive: 0xffdfa6, emissiveIntensity: 0, roughness: .6 }), glow: new THREE.MeshStandardMaterial({ color: 0xefe4c8, emissive: 0xffa94a, emissiveIntensity: 0, roughness: .3 }), pool: new THREE.MeshBasicMaterial({ color: 0xffa04a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: spot() }) };
function spot() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient?.(64, 64, 4, 64, 64, 64); if (g) { g.addColorStop(0, '#fff'); g.addColorStop(.5, '#555'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); }
/* k: 0 by day, 1 in the dark */
export const lightTaverns = k => { if (!S) return; S.panel.emissiveIntensity = k * 1.4; S.glow.emissiveIntensity = k * 5; S.pool.opacity = k * .34; };
/* list: [x, y, z, yaw, which] in tile metres */
export function taverns(list) {
  const s = shared(), g = new THREE.Group(), M = new THREE.Matrix4(), pool = s.ground ||= new THREE.PlaneGeometry(15, 12).rotateX(-Math.PI / 2).translate(0, .19, 2.4), put = (geo, mat, l, shadow) => { const m = new THREE.InstancedMesh(geo, mat, l.length); m.userData.shared = true; l.forEach((q, i) => m.setMatrixAt(i, M.makeRotationY(q[3]).setPosition(q[0], q[1], q[2]))); m.castShadow = shadow; m.receiveShadow = shadow; m.computeBoundingSphere(); g.add(m); };
  BARS.forEach((_, i) => { const l = list.filter(q => q[4] === i); if (l.length) { put(s.houses[i], s.paint, l, true); put(s.boards[i], s.panel, l, false); } }); put(s.bulbs, s.glow, list, false); put(pool, s.pool, list, false); g.name = 'taverns'; return g;
}
