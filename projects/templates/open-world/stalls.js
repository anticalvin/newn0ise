// Street shops you can walk up to: spaza shops along the residential streets and jewellers in the shopping streets. Placement is a pure function of the tile, so a shop is always in the same
// place. They are designed objects on real streets (jewellers stand at the jewellers OpenStreetMap knows); names and brands are fiction.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SPAZAS } from './quests.js';
import { carriageWidth } from './roads.js';

export const h1 = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const paintOn = (g, hex) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const kit = () => { const parts = []; return { parts, add: (g, c) => { parts.push(paintOn(g, c)); }, box: (x, y, z, w, h, d, c, rx = 0, ry = 0) => { parts.push(paintOn(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z), c)); }, cyl: (x, y, z, r, h, c, rz = 0, n = 10) => { parts.push(paintOn(new THREE.CylinderGeometry(r, r, h, n).rotateZ(rz).translate(x, y, z), c)); }, ball: (x, y, z, r, c) => { parts.push(paintOn(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), c)); }, done: () => mergeGeometries(parts) }; };

const WALLS = [0xd8a54a, 0x4f8f86, 0xc5614a, 0x5d7fae, 0xe4ddc8, 0x8a9a52], GOODS = [0xb8342c, 0xe0b23a, 0x2f6d9c, 0x3f7d4a, 0xe8e2d2, 0xd2762e, 0x7a4a86];
/* A spaza, front (the hatch) facing +z, 4.4 x 3.2 m: block walls, a tin roof on poles, burglar bars, full shelves, crates, a fridge, gas bottles and a plastic chair. */
function spaza(v) {
  const k = kit(), w = WALLS[v], dark = 0x2a2826, W = 2.2, D = 1.6;
  k.box(0, 0.05, 0.3, 5, 0.12, 4.6, 0x8e8a82); k.box(0, 1.4, -D, W * 2, 2.6, 0.16, w); for (const s of [-1, 1]) k.box(s * W, 1.4, 0, 0.16, 2.6, D * 2, w);
  k.box(0, 0.6, D, W * 2, 1.0, 0.16, w); k.box(0, 2.45, D, W * 2, 0.5, 0.16, w); k.box(-1.86, 1.6, D, 0.68, 1.4, 0.16, w); k.box(1.86, 1.6, D, 0.68, 1.4, 0.16, w); k.box(0, 0.42, D + 0.09, W * 2, 0.62, 0.02, 0x35302b);
  k.box(0, 1.14, D + 0.12, 3.1, 0.07, 0.46, 0x9a7a52); for (let i = -7; i <= 7; i++) k.box(i * 0.2, 1.68, D + 0.03, 0.022, 1.06, 0.022, 0xd9d6cc); for (const y of [1.45, 1.95]) k.box(0, y, D + 0.03, 3, 0.022, 0.022, 0xd9d6cc);
  k.box(0, 1.4, -D + 0.12, 4.1, 2.4, 0.02, dark); for (let r = 0; r < 4; r++) { k.box(0, 0.75 + r * 0.45, -D + 0.34, 3.9, 0.04, 0.4, 0x7d6748); for (let i = 0; i < 16; i++) { const q = h1(i, r, v); k.box(-1.82 + i * 0.243, 0.9 + r * 0.45, -D + 0.34, 0.15 + q * 0.06, 0.2 + q * 0.12, 0.2, GOODS[Math.floor(q * 97) % 7]); } }
  for (let i = 0; i < 13; i++) k.box(-2.7 + i * 0.45, 2.86 + (i % 2) * 0.025, 0.55, 0.46, 0.05, 5, i % 2 ? 0x8f9391 : 0x7c807e, 0.07); for (const s of [-1, 1]) k.cyl(s * 2.45, 1.35, 2.85, 0.045, 2.7, 0x6d5a42);
  k.box(-2.7, 0.95, 1.1, 0.7, 1.75, 0.66, 0xe9ecec); k.box(-2.7, 1.05, 1.44, 0.56, 1.35, 0.02, 0x3e6070);   // the fridge
  for (let i = 0; i < 3; i++) { k.cyl(2.72, 0.42, -0.9 + i * 0.42, 0.17, 0.66, i % 2 ? 0x4b7fa8 : 0xc7cac6); } k.box(2.74, 0.5, -0.5, 0.05, 0.9, 1.5, 0x5a5d5a);
  for (const [x, y, z, c] of [[1.55, 0.27, 2.3, 0xb23a2e], [1.55, 0.57, 2.3, 0x2f6d9c], [2.02, 0.27, 2.34, 0xe0b23a]]) k.box(x, y, z, 0.42, 0.28, 0.32, c);
  k.box(-1.9, 0.48, 2.5, 0.46, 0.05, 0.46, 0xeeeeea); k.box(-1.9, 0.78, 2.28, 0.46, 0.55, 0.04, 0xeeeeea); for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) k.box(-1.9 + a, 0.28, 2.5 + b, 0.04, 0.4, 0.04, 0xeeeeea);
  return k.done();
}
/* A jeweller's front, 6.4 m wide, facing +z: dark stone, two barred windows with lit trays, a steel door. */
function jeweller() {
  const k = kit(), st = 0x23262a, br = 0xc9a45c; k.box(0, 0.06, 1.2, 6.8, 0.12, 3.6, 0x6d6a66); k.box(0, 1.85, -0.5, 6.4, 3.6, 0.5, st); k.box(0, 3.4, 0.2, 6.7, 0.75, 1.0, st); k.box(0, 3.02, 0.72, 6.7, 0.05, 0.04, br); k.box(0, 3.76, 0.72, 6.7, 0.05, 0.04, br);
  for (const s of [-1, 1]) { k.box(s * 3.1, 1.6, 0.1, 0.26, 3.1, 0.8, st); k.box(s * 1.92, 0.55, 0.22, 2.1, 0.95, 0.9, 0x34383d); k.box(s * 1.92, 1.05, 0.2, 2.0, 0.05, 0.8, 0xf0e9d8); k.box(s * 1.92, 1.9, -0.2, 2.1, 1.7, 0.04, 0x4c3f30);
    for (let i = 0; i < 4; i++) { const x = s * 1.92 - 0.72 + i * 0.48; k.box(x, 1.16, 0.2, 0.3, 0.16, 0.34, 0x5a1f2a, 0.3); k.cyl(x, 1.31, 0.24, 0.055, 0.03, 0xf3cf74, 0, 8); k.box(x, 1.42, 0.14, 0.05, 0.05, 0.05, 0xcfeef5, 0.7, 0.7); }
    for (let i = 0; i < 9; i++) k.box(s * 1.92 - 0.92 + i * 0.23, 1.9, 0.62, 0.02, 1.62, 0.02, br); }
  k.box(0, 1.32, 0, 1.3, 2.5, 0.12, 0x50555b); k.box(0, 1.32, 0.08, 0.05, 2.4, 0.03, 0x23262a); k.box(0.42, 1.2, 0.1, 0.05, 0.36, 0.06, br); return k.done();
}
export const sign = (text, bg, fg, w = 512, h = 96, font = '700 58px') => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font + ' "Helvetica Neue", Arial, sans-serif'; x.fillText(text, w / 2, h / 2 + 3, w - 28); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export class Stalls {
  constructor(world) {
    this.w = world; this.tiles = new Map(); this.group = new THREE.Group(); this.group.name = 'stalls'; this.geo = []; this.signs = new Map();
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }); this.night = { value: 0 }; this.signG = { spaza: new THREE.PlaneGeometry(4.1, 0.46), jeweller: new THREE.PlaneGeometry(4.6, 0.56) };
  }
  meshFor(s) {
    const g = new THREE.Group(), key = s.kind === 'jeweller' ? 9 : s.variant, geo = this.geo[key] ||= key === 9 ? jeweller() : spaza(s.variant), body = new THREE.Mesh(geo, this.mat); body.castShadow = body.receiveShadow = true;
    const sk = s.name; let m = this.signs.get(sk); if (!m) { const map = s.kind === 'jeweller' ? sign(s.name.toUpperCase(), '#1b1d20', '#e5c98d', 512, 64, '500 34px') : sign(s.name, ['#f3efe2', '#1f3d36', '#7e2420', '#23355a'][s.variant % 4], ['#7e2420', '#f3e7b8', '#f7ecd0', '#f3efe2'][s.variant % 4]); m = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12, roughness: 0.7 }); this.signs.set(sk, m); }
    const board = new THREE.Mesh(this.signG[s.kind], m); if (s.kind === 'jeweller') board.position.set(0, 3.4, 0.715); else board.position.set(0, 2.45, 1.7); g.add(body, board); g.rotation.y = s.yaw; return g;
  }
  /* the shops of one tile, found once when it is near */
  plan(t) {
    const w = this.w, out = [], ok = (x, z, r) => w.surface.vegetationOk(x, z, r) && !w.bi.inside(x, z) && w.heightAt(x, z) > 1, flat = (x, z) => { const h = w.heightAt(x, z); return [[3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => Math.abs(w.heightAt(x + a, z + b) - h) < 0.55); };
    const edges = (w.graph.byTile.get(t.key) || []).filter(e => /^(residential|living_street|unclassified|tertiary)$/.test(e.c) && e.len > 26), n = Math.min(4, Math.ceil(edges.length / 26));
    const order = edges.map(e => [h1(Math.round(e.a.x * 3), Math.round(e.a.z * 3), Math.round(e.b.x)), e]).sort((a, b) => a[0] - b[0]);
    for (const [r, e] of order) {
      if (out.length >= n) break; const dx = (e.b.x - e.a.x) / e.len, dz = (e.b.z - e.a.z) / e.len;
      for (const side of r > 0.5 ? [1, -1] : [-1, 1]) { const off = carriageWidth(e.r) / 2 + 5.1, f = 0.35 + r * 0.3, x = e.a.x + (e.b.x - e.a.x) * f - dz * off * side, z = e.a.z + (e.b.z - e.a.z) * f + dx * off * side; if (!ok(x, z, 2.7) || !flat(x, z) || out.some(o => Math.hypot(o.x - x, o.z - z) < 130)) continue;
        const seed = h1(Math.round(x), Math.round(z), 5); out.push({ id: 's' + Math.round(x) + '_' + Math.round(z), kind: 'spaza', x, z, y: w.heightAt(x, z), yaw: Math.atan2(dz * side, -dx * side), seed, variant: Math.floor(seed * 6), name: SPAZAS[Math.floor(seed * 997) % SPAZAS.length], road: e.r.name || '' }); break; }
    }
    // jewellers: at the real ones, on the pavement side of the nearest street
    let j = 0; for (const p of t.data.pois || []) {
      if (p.k !== 'shop:jewelry' || j >= 3) continue; const px = t.ox + p.x / 10, pz = t.oz + p.z / 10, r = w.graph.nearest(px, pz, 90, true); if (!r) continue; const e = r.edge, dx = (e.b.x - e.a.x) / e.len, dz = (e.b.z - e.a.z) / e.len;
      seek: for (const along of [0, 9, -9, 18, -18, 30, -30, 45, -45]) for (const side of [1, -1]) for (const back of [4.6, 6.5, 9]) { const off = carriageWidth(e.r) / 2 + back, x = r.x + dx * along - dz * off * side, z = r.z + dz * along + dx * off * side; if (w.bi.inside(x, z) || !w.graph.clearOfRoads(x, z, 1.6) || w.heightAt(x, z) < 1 || !flat(x, z) || out.some(o => Math.hypot(o.x - x, o.z - z) < 22)) continue; if ([[2.9, 0], [-2.9, 0]].some(([a]) => w.bi.inside(x + dx * a, z + dz * a))) continue;
        out.push({ id: 'j' + Math.round(x) + '_' + Math.round(z), kind: 'jeweller', x, z, y: w.heightAt(x, z), yaw: Math.atan2(dz * side, -dx * side), seed: h1(Math.round(x), Math.round(z), 8), variant: 0, name: 'Blackwater Jewellers', road: e.r.name || '' }); j++; break seek; }
    }
    return out;
  }
  update(x, z) {
    const w = this.w;
    for (const t of w.tiles.values()) { if (t.state !== 'ready' || !t.data || this.tiles.has(t)) continue; if (Math.hypot(Math.max(t.ox - x, 0, x - t.ox - w.T), Math.max(t.oz - z, 0, z - t.oz - w.T)) > 420) continue; this.tiles.set(t, this.plan(t)); break; }   // one tile per pass
    for (const [t, list] of this.tiles) { const gone = w.tiles.get(t.key) !== t; for (const s of list) { const near = !gone && Math.hypot(s.x - x, s.z - z) < 380; if (near && !s.mesh) { s.mesh = this.meshFor(s); this.group.add(s.mesh); } else if (!near && s.mesh) { s.mesh.removeFromParent(); s.mesh = null; } if (s.mesh) s.mesh.position.set(s.x - w.origin.x, s.y - 0.02, s.z - w.origin.z); } if (gone) this.tiles.delete(t); }
    const n = 0.12 + 0.85 * (1 - w.a.env.day); for (const m of this.signs.values()) m.emissiveIntensity = n;
  }
  *all() { for (const l of this.tiles.values()) yield* l; for (const c of this.w.wilds.chunks.values()) if (c.town) yield* c.town.stalls; }   // town shops stand in the generated country (dorp.js)
  near(x, z, r, kind) { let best = null; for (const s of this.all()) { if (kind && s.kind !== kind) continue; const d = Math.hypot(s.x - x, s.z - z); if (d < r) { r = d; best = s; } } return best; }
  /* where the customer stands */
  front(s, d = s.kind === 'jeweller' ? 1.7 : 2.7) { return { x: s.x + Math.sin(s.yaw) * d, z: s.z + Math.cos(s.yaw) * d }; }
  /* solid boxes near a point, for the walker and the car */
  boxes(x, z) { const out = []; for (const c of this.w.wilds.chunks.values()) if (c.town) for (const b of c.town.solids) if (Math.abs(b.c[0] - x) < 28 && Math.abs(b.c[2] - z) < 28) out.push(b);
    for (const s of this.all()) if (!s.built && Math.abs(s.x - x) < 9 && Math.abs(s.z - z) < 9) out.push({ c: [s.x, s.y + 1.4, s.z], h: s.kind === 'jeweller' ? [3.2, 1.9, 0.75] : [2.4, 1.6, 1.75], q: [0, Math.sin(s.yaw / 2), 0, Math.cos(s.yaw / 2)] }); return out; }
  clear() { for (const l of this.tiles.values()) for (const s of l) s.mesh?.removeFromParent(); this.tiles.clear(); }
}
