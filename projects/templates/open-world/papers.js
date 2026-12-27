// What people stick on walls and drop underneath: runs of posters pasted over older ones, stickers, now and then a mural, and the paper and leaves that collect at the foot of the wall.
// One picture (tools/world/bake_papers.py, from the owner's wave 23 art) and one mesh per tile. papers() is pure, so node can test it. Player paint and the tags in graffiti.js lie on top.
// Where it goes comes from the wall: bare trade walls and alleys get most, shops a little, homes, schools, clinics and places of worship none. Many walls stay clean.
import * as THREE from 'three';
import { h1 } from './stalls.js';
import { glassOf } from './buildings.js';
import { SPARED, PLAIN, SOLID, held } from './graffiti.js';

export const KIND = { poster: [0, 32], mural: [32, 8], sticker: [40, 8], litter: [48, 32] };
const HOME = /^(house|detached|semidetached_house|residential|bungalow|terrace|apartments|dormitory|hut|farm)$/, TINT = [[1, 1, 1], [.92, .9, .84], [.8, .77, .7], [.7, .7, .72]];
/* quads [x, y, z, yaw, w, h, cell, tilt, tint, corners]: y is the bottom edge. Litter has corners, four ground heights, and lies flat. open(x, z): nothing built there. soft(x, z): ground that litter may lie on */
export function papers(tile, H, open, spared = () => false, soft = () => true, cells = null, max = 1100) {
  const out = [], size = (c, d) => cells ? [cells[c][5], cells[c][6]] : d; for (const b of tile.buildings) {
    const kind = b.k || ''; if (b.h < 3 || b.mh || /^(roof|canopy|carport)$/.test(kind) || SPARED.test(kind) || HOME.test(kind) || spared(b.id)) continue; const p = b.p, n = p.length / 2, plain = PLAIN.test(kind), id = b.id % 1000003; let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } const s = A > 0 ? 1 : -1, area = Math.abs(A) / 200; if (area < 60) continue;
    const ok = held(b, tile.ways?.get(b.id)?.f), G = glassOf(b, b.h, area), bare = G.sill > 1.75, top = Math.min(bare ? G.sill : 3.1, b.h - .4); if (!bare && G.pier < .8) continue; let long = 0, enter = -1, mural = h1(id, 1, 401) > .5; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); if (l > long) { long = l; enter = i; } }
    for (let i = 0; i < n && out.length < max; i++) {
      const j = (i + 1) % n, ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, dx = p[j * 2] / 10 - ax, dz = p[j * 2 + 1] / 10 - az, L = Math.hypot(dx, dz); if (L < 3.2) continue; const nx = s * dz / L, nz = -s * dx / L, r = t => h1(id, i, t), mx = ax + dx / 2, mz = az + dz / 2; if (mx < 2 || mz < 2 || mx > 998 || mz > 998 || !open(mx + nx * .7, mz + nz * .7)) continue;
      const alley = !open(mx + nx * 5.5, mz + nz * 5.5); if (r(403) > (alley ? .85 : plain ? .62 : .3)) continue;
      const bays = Math.max(1, Math.round(L / 2.95)), door = i === enter ? (Math.floor(bays / 2) + .5) / bays * L : -99, yaw = Math.atan2(nx, nz), taken = [], foot = u => H(ax + dx * u / L + nx * .3, az + dz * u / L + nz * .3), at = u => [ax + dx * u / L, az + dz * u / L];
      /* a quad centred u metres along, its bottom edge y0 above the ground there; false when a door, a corner, a step or something built is in the way */
      const stick = (u, y0, w, h, c, tilt = 0, tint = 0, off = .03) => { if (u - w / 2 < .12 || u + w / 2 > L - .12 || Math.abs(u - door) < w / 2 + 1.05 || out.length >= max) return false; const g = [foot(u - w / 2), foot(u), foot(u + w / 2)], y = Math.max(...g); if (y - Math.min(...g) > .55 || y + y0 + h > g[1] + top) return false; const [x, z] = at(u); if (!open(x + nx * .7, z + nz * .7) || !ok(x, z, w, yaw, y0 + h)) return false; out.push([x + nx * off, y + y0, z + nz * off, yaw, w, h, c, tilt, tint]); return true; };
      if (mural && bare && L > 7 && top > 1.9 && (alley || plain)) { const c = 32 + Math.floor(r(405) * 8), [mw, mh] = size(c, [3, 1.8]), k = Math.min((top - .75) / mh, L * .55 / mw, 2.3), u = L * (.3 + r(407) * .4); if (k > .8 && stick(u, .45, mw * k, mh * k, c, 0, r(409) > .5 ? 1 : 0, .026)) { mural = false; taken.push([u - mw * k / 2 - .2, u + mw * k / 2 + .2]); } }
      const runs = bare ? 1 + Math.floor(L / 16) : 1; let some = taken.length > 0; for (let q = 0; q < Math.min(4, runs); q++) {
        const R = t => h1(id, i * 9 + q, t), c0 = Math.floor(R(411) * 32), c1 = Math.floor(R(413) * 32), [w, h] = size(c0, [.75, 1.05]), y0 = .55 + R(415) * .35; let cols, u0; if (bare) { cols = 2 + Math.floor(R(417) * R(417) * 6); u0 = (q + .5 + (R(419) - .5) * .5) / runs * L; } else { cols = G.pier > w * 2 + .1 ? 2 : 1; if (bays < 2) continue; u0 = Math.max(1, Math.min(bays - 1, Math.round(R(419) * bays))) / bays * L; if (w > G.pier) continue; }
        const rows = bare && top > y0 + h * 2 + .1 && R(421) > .45 ? 2 : 1; for (let a = 0; a < cols; a++) for (let e = 0; e < rows; e++) { const J = t => h1(id * 3 + a * 7 + e, i * 9 + q, t), u = u0 + (a - (cols - 1) / 2) * (w + .015) + (J(423) - .5) * .05; if (J(425) > .9 || taken.some(t => u + w / 2 > t[0] && u - w / 2 < t[1])) continue; const tilt = (J(427) - .5) * .07;
          if (J(429) > .62) { const [ow, oh] = size(c1, [.75, 1.05]); stick(u + (J(431) - .5) * .16, y0 + e * (h + .02) + (J(433) - .5) * .18, Math.min(ow, bare ? 9 : G.pier), oh, c1, tilt * -1.6, 3, .024); } some = stick(u, y0 + e * (h + .02) + (J(435) - .5) * .06, w, h, J(437) > .88 ? Math.floor(J(438) * 32) : J(437) > .66 ? c1 : c0, tilt, J(439) > .5 ? 0 : 1 + Math.floor(J(441) * 2)) || some; }
        if (bare || G.pier > 1) for (let a = 0, m = Math.floor(R(443) * 5); a < m; a++) { const J = t => h1(id * 3 + a, i * 9 + q, t), c = 40 + Math.floor(J(445) * 8), [sw, sh] = size(c, [.3, .3]), u = u0 + (J(447) - .5) * (bare ? (cols * w + 1.6) : G.pier - sw); if (!taken.some(t => u > t[0] && u < t[1])) stick(u, .75 + J(449) * 1.05, sw * .62, sh * .62, c, (J(451) - .5) * .6, 0, .034); }
      }
      /* what came off, and what the wind left in the corner */
      const drop = Math.min(9, Math.floor((some ? 2 : 0) + (alley ? 3 : 0) + L / 9 * r(453))); for (let a = 0; a < drop && out.length < max; a++) { const J = t => h1(id * 5 + a, i, t), c = 48 + Math.floor(J(455) * 32), big = c >= 72, [w, h] = size(c, [.2, .2]), k = big ? 1.25 : 1.15, u = .3 + J(457) * (L - .6), d = .16 + (big ? .3 : 0) + J(459) * J(459) * 1.5, [x0, z0] = at(u), x = x0 + nx * d, z = z0 + nz * d, a0 = J(461) * 6.283; if (Math.abs(u - door) < .9 || !soft(x, z) || !open(x, z)) continue; const W = w * k, D = h * k, cs = Math.cos(a0), sn = Math.sin(a0), G4 = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([e, f]) => { const X = x + e * W / 2 * cs + f * D / 2 * sn, Z = z - e * W / 2 * sn + f * D / 2 * cs; return [X, H(X, Z) + .012, Z]; }); if (Math.max(...G4.map(g => g[1])) - Math.min(...G4.map(g => g[1])) > .12) continue; out.push([x, G4[0][1], z, a0, W, D, c, 0, J(463) > .6 ? 1 : 0, G4]); }
    }
    if (out.length >= max) break;
  } return out;
}
/* The walls round trade yards: what you actually walk past. items: stage.js panels [kind, x, y, z, yaw, , , wall]; paved(x, z): pavement or road. A wall belongs to the nearest building, and a home's wall is left alone. */
export function hoardings(tile, items, H, paved, cells = null, max = 520) {
  const out = [], grid = new Map(), key = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16), size = (c, d) => cells ? [cells[c][5], cells[c][6]] : d; for (const b of tile.buildings) { const k = b.k || '', good = !b.mh && !SPARED.test(k) && !HOME.test(k), p = b.p, n = p.length; for (let i = 0; i < n; i += 2) { const ax = p[i] / 10, az = p[i + 1] / 10, bx = p[(i + 2) % n] / 10, bz = p[(i + 3) % n] / 10, m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6)); for (let q = 0; q < m; q++) { const x = ax + (bx - ax) * q / m, z = az + (bz - az) * q / m, g = key(x, z); (grid.get(g) || grid.set(g, []).get(g)).push([x, z, good ? PLAIN.test(k) ? 1 : .5 : 0]); } } }
  for (const it of items) {
    const [kind, x, y, z, yaw, , , wall] = it, S = wall && SOLID[kind]; if (!S) continue; if (out.length >= max) break; const px = Math.floor(x / 11), pz = Math.floor(z / 11), P = t => h1(px, pz, t), J = t => h1(Math.round(x * 5), Math.round(z * 5), t); if (P(471) > .5) continue;
    let near = 24, want = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of grid.get((Math.floor(x / 16) + i) + ',' + (Math.floor(z / 16) + j)) || []) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < near) { near = d; want = q[2]; } } if (!want || P(473) > want) continue;
    for (const side of [0, Math.PI]) {
      const a = yaw + side, nx = Math.sin(a), nz = Math.cos(a), tx = nz, tz = -nx; if (!paved(x + nx * 1.1, z + nz * 1.1)) continue; const c0 = Math.floor(P(475) * 32), c1 = Math.floor(P(477) * 32), [w, h] = size(c0, [.75, 1.05]), room = S[2] - S[1] - .12, put = (u, Y, w, h, c, tilt, tint, off) => out.push([x + nx * (S[0] + off) + tx * u, y + Y, z + nz * (S[0] + off) + tz * u, a, w, h, c, tilt, tint]);
      if (h < room) for (const e of [-1, 0, 1]) { if (J(479 + e) > .74) continue; const c = J(483 + e) > .8 ? Math.floor(J(549 + e) * 32) : J(483 + e) > .55 ? c1 : c0, [cw, ch] = size(c, [w, h]), u = e * (w + .02) + (J(487 + e) - .5) * .04; if (ch >= room || Math.abs(u) + cw / 2 > 1.36) continue; const Y = S[1] + .06 + J(491 + e) * (room - ch); if (J(495 + e) > .7) { const [ow, oh] = size(c1, [w, h]); if (oh < room) put(u + .06, S[1] + .06 + J(499 + e) * (room - oh), ow, oh, c1, -.03, 3, .012); } put(u, Y, cw, ch, c, (J(503 + e) - .5) * .06, J(507 + e) > .5 ? 0 : 1 + Math.floor(J(511 + e) * 2), .016); }
      else if (J(515) > .4) { const c = 40 + Math.floor(J(517) * 8), [sw, sh] = size(c, [.3, .3]); put((J(519) - .5) * 2, S[1] + .3 + J(521) * .8, sw * .7, sh * .7, c, (J(523) - .5) * .5, 0, .016); }
      for (let i = 0; i < 2; i++) { if (J(525 + i) > .42) continue; const c = 48 + Math.floor(J(529 + i) * 32), [w, h] = size(c, [.2, .2]), d = .22 + J(533 + i) * J(537 + i) * 1.1, u = (J(541 + i) - .5) * 2.4, X = x + nx * d + tx * u, Z = z + nz * d + tz * u, b = J(545 + i) * 6.283, cs = Math.cos(b), sn = Math.sin(b), G = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([e, f]) => { const A = X + e * w * .6 * cs + f * h * .6 * sn, B = Z - e * w * .6 * sn + f * h * .6 * cs; return [A, H(A, B) + .012, B]; }); out.push([X, G[0][1], Z, b, w * 1.2, h * 1.2, c, 0, 0, G]); }
      break;
    }
  } return out;
}
export class Papers {
  constructor(world) { this.w = world; this.sets = new Map(); this.cells = null; }
  mats() {
    if (this.mat) return; const tex = this.tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; this.mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, vertexColors: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.load = Promise.all([fetch('assets/world/papers.json').then(r => r.ok ? r.json() : Promise.reject(Error('papers ' + r.status))), new THREE.ImageLoader().loadAsync('assets/world/papers.webp')]).then(([j, i]) => { this.cells = j.cells; tex.image = i; tex.needsUpdate = true; }).catch(e => console.warn('posters', e));
  }
  get soft() { const s = this.w.surface; return t => (x, z) => { const c = s?.classAt?.(x + t.ox, z + t.oz); return c == null || c === 0 || c === 4 || c === 5 || c === 8 || c === 9; }; }
  on(t, H) { const w = this.w; return papers({ buildings: t.data.buildings, ways: t.lots?.ways }, H, (x, z) => !w.bi.inside(x + t.ox, z + t.oz), id => !!w.landmarks?.has?.(id) || !!t.shops?.get(id) && !t.shops.get(id).kind, this.soft(t), this.cells); }
  /* posters and murals on buildings: they stay as long as the wall does (wallart.js) */
  wall(t, H) { return t.data.country && !t.data.town ? null : this.mesh(this.on(t, H).filter(q => !q[9])); }
  /* litter, and paper on garden walls: these go with the street */
  build(t, H) {
    if (this.sets.has(t.key) || t.data.country && !t.data.town) return; this.mats(); if (!this.cells) { this.load.then(() => { if (this.cells && this.w.tiles.get(t.key) === t && t.props) this.build(t, H); }); return; }
    const w = this.w, surf = w.surface, l = this.on(t, H).filter(q => q[9]); l.push(...hoardings(t.data, w.stage?.sets.get(t.key)?.L.items || [], H, (x, z) => { const c = surf?.classAt?.(x + t.ox, z + t.oz); return c === 4 || c === 6 || c === 8 || c === 9; }, this.cells)); const m = this.mesh(l); if (!m) return; t.props.add(m); this.sets.set(t.key, m);
  }
  mesh(l) {
    if (!l.length) return null; const p = [], n = [], u = [], k = [], ix = []; for (const [x, y, z, yaw, W, h, c, tilt, tint, flat] of l) {
      const q = p.length / 3, [, u0, v0, u1, v1] = this.cells[c]; if (flat) for (const g of flat) p.push(...g); else { const cx = Math.cos(yaw), cz = -Math.sin(yaw), a = Math.cos(tilt), b = Math.sin(tilt); for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const s = (e * a * W - f * b * h) / 2, v = (e * b * W + f * a * h) / 2; p.push(x + cx * s, y + h / 2 + v, z + cz * s); } }
      const N = flat ? [0, 1, 0] : [Math.sin(yaw), 0, Math.cos(yaw)]; for (let i = 0; i < 4; i++) { n.push(...N); k.push(...TINT[tint]); } u.push(u0, v0, u1, v0, u1, v1, u0, v1); ix.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(ix); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mat); m.name = 'papers'; m.receiveShadow = true; m.renderOrder = .5; m.userData.shared = true; m.userData.count = l.length; return m;
  }
  drop(t) { const m = this.sets.get(t.key); if (m) { m.geometry.dispose(); this.sets.delete(t.key); } }
  clear() { for (const m of this.sets.values()) m.geometry.dispose(); this.sets.clear(); }
}
