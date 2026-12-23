// Real places at street level: every mapped restaurant, café, fast-food place, bar, shop, bank, pharmacy and fuel station (OSM POIs, with their real names)
// gets a readable storefront when its tile is near: a lit name sign and an awning on the facade of the building it sits in (the edge that faces the street),
// café tables outside cafés and restaurants, and for fuel stations a forecourt canopy with pumps beside the road. Names are OSM data; signs carry the
// name as plain text only (no brand logos). Geometry is small and per tile; textures are disposed with the tile.
import { kit } from './stalls.js';
import * as THREE from 'three';

const h2 = (x, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const STYLE = {
  'amenity:restaurant': { bg: '#2a1b14', fg: '#f3d9a4', awn: 0x7c2a22, tables: 3 }, 'amenity:cafe': { bg: '#efe6d4', fg: '#3a2a1e', awn: 0x2f5a4a, tables: 2 },
  'amenity:fast_food': { bg: '#c6362b', fg: '#ffe9a8', awn: 0xd2a32a, tables: 1 }, 'amenity:bar': { bg: '#121417', fg: '#e8b04a', awn: 0x1d2a3a, tables: 2 },
  'amenity:pub': { bg: '#16231a', fg: '#e8d08a', awn: 0x1f3d2a, tables: 2 }, 'amenity:bank': { bg: '#163a6a', fg: '#ffffff', awn: null },
  'amenity:pharmacy': { bg: '#1f7a3a', fg: '#ffffff', awn: 0x1f7a3a }, 'shop:supermarket': { bg: '#b21f24', fg: '#ffffff', awn: 0xb21f24 },
  'shop:convenience': { bg: '#1d4f91', fg: '#ffffff', awn: 0x1d4f91 }, 'shop:bakery': { bg: '#f1e2c4', fg: '#6a3a1a', awn: 0x9a5a2a, tables: 1 },
  'shop:alcohol': { bg: '#3a1424', fg: '#f0c9d4', awn: 0x3a1424 },
};
const generic = k => ({ bg: k.startsWith('shop:') ? '#26282c' : '#30343a', fg: '#f2f2ee', awn: k.startsWith('shop:') ? 0x3d4a5c : null });

function drawSign(g, x, y, text, st, W = 256, Hh = 48) {
  g.fillStyle = st.bg; g.fillRect(x, y, W, Hh); g.strokeStyle = st.fg; g.globalAlpha = 0.35; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, W - 6, Hh - 6); g.globalAlpha = 1;
  let fs = 30; g.font = `700 ${fs}px Helvetica, Arial, sans-serif`; while (g.measureText(text).width > W - 18 && fs > 11) { fs -= 2; g.font = `700 ${fs}px Helvetica, Arial, sans-serif`; }
  g.fillStyle = st.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + W / 2, y + Hh / 2 + 1);
}
function signTexture(text, st, W = 256, Hh = 48) { const c = document.createElement('canvas'); c.width = W; c.height = Hh; drawSign(c.getContext('2d'), 0, 0, text, st, W, Hh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let _table = null;
function tableGeo() { if (_table) return _table; const parts = [[0, 0.72, 0, 0.8, 0.05, 0.8], [0, 0.36, 0, 0.07, 0.72, 0.07], [0.75, 0.45, 0, 0.42, 0.05, 0.42], [-0.75, 0.45, 0, 0.42, 0.05, 0.42]], P = [], I = [];
  for (const [x, y, z, sx, sy, sz] of parts) { const b = new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), o = P.length / 3; P.push(...b.attributes.position.array); for (const i of b.index.array) I.push(i + o); }
  _table = new THREE.BufferGeometry(); _table.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); _table.setIndex(I); _table.computeVertexNormals(); return _table; }

/* nearest building edge to a point (tile-local metres): {b, ax, az, bx, bz, px, pz, nx, nz, d} with n pointing out of the building */
function nearestFacade(data, cent, x, z, maxD, free) {
  let best = null;
  for (let bi = 0; bi < data.buildings.length; bi++) {
    const [cx, cz] = cent[bi]; if (Math.abs(cx - x) > 90 || Math.abs(cz - z) > 90) continue; const b = data.buildings[bi], p = b.p, n = p.length / 2;
    for (let i = 0; i < n; i++) {
      const ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, bx = p[((i + 1) % n) * 2] / 10, bz = p[((i + 1) % n) * 2 + 1] / 10, ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez); if (L < 3.5) continue;
      const t = Math.max(0.15, Math.min(0.85, ((x - ax) * ex + (z - az) * ez) / (L * L))), px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz);
      if (d > maxD || (best && d >= best.d)) continue;
      { let nx = ez / L, nz = -ex / L; if ((px - cx) * nx + (pz - cz) * nz < 0) { nx = -nx; nz = -nz; } if (free && (!free(px + nx * 2.5, pz + nz * 2.5) || !free(px + nx * 7, pz + nz * 7))) continue; }   // a street face, not a party wall between two buildings
      let nx = ez / L, nz = -ex / L; if ((px - cx) * nx + (pz - cz) * nz < 0) { nx = -nx; nz = -nz; }   // outward: away from the footprint's centroid
      best = { b, ax, az, bx, bz, px, pz, nx, nz, d, L };
    }
  }
  return best;
}

/* the colours of the garages people know, by the name on the map: [band, words] */
const LIVERY = [[/^bp/i, [0x0b7a3b, 0xffe24a]], [/shell/i, [0xf2c21a, 0xb3201d]], [/engen/i, [0x1d3f86, 0xffffff]], [/total/i, [0xc4262e, 0xffffff]], [/caltex/i, [0x12707a, 0xffffff]], [/astron/i, [0x4a2a7a, 0xffffff]], [/sasol/i, [0x1b4f8f, 0xffffff]], [/puma/i, [0x9d1f24, 0xffffff]]];
const ATTENDANT = ['Blessing', 'Themba', 'Precious', 'Jabu', 'Nosipho', 'Elias', 'Goodness', 'Petrus'];
const PRIORITY = k => /fuel/.test(k) ? 0 : /restaurant|cafe|fast_food|bar|pub|supermarket|convenience/.test(k) ? 1 : /bank|pharmacy|bakery|ice_cream|alcohol/.test(k) ? 2 : 3;
const MAX_SIGNS = 128, AW = 256, AH = 48, COLS = 4;   // one 1024 x 1536 sign atlas per tile

export class Places {
  constructor() {
    this.box = new THREE.BoxGeometry(1, 1, 1); this.stats = { signs: 0, fuel: 0 };
    this.mats = { post: new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.5, metalness: 0.4 }), canopy: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.6 }),
      pump: new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.5, metalness: 0.3 }), table: new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.8 }), slab: new THREE.MeshStandardMaterial({ color: 0x55565a, roughness: 0.95 }),
      awning: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }) };
  }
  /* storefronts for one tile: one atlas texture, one merged sign mesh, one merged awning mesh, instanced tables; fuel forecourts as a few boxes.
     H(x,z) tile-local ground. roadNear(x,z) -> {x,z,yaw} nearest drivable road in tile-local metres, or null. */
  build(t, H, roadNear, free = null, pavement = null) {
    t.doors = []; t.pumps = []; const g = new THREE.Group(); g.name = 'places'; const disp = []; g.userData.disp = disp; let n = 0;
    const add = (geo, mat, x, y, z, sx, sy, sz, yaw = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    const data = t.data, cent = data._cent || (data._cent = data.buildings.map(b => { let cx = 0, cz = 0; const p = b.p; for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; } return [cx / (p.length / 2) / 10, cz / (p.length / 2) / 10]; }));
    const pois = (data.pois || []).filter(p => p.k === 'amenity:fuel' || (p.n && (p.k.startsWith('shop:') || /^amenity:(restaurant|cafe|fast_food|bar|pub|bank|pharmacy|ice_cream|nightclub|cinema|theatre|library|post_office|taxi|bus_station|clinic|dentist|doctors|gym|car_wash|community_centre|police|hospital|school|kindergarten|university|college|fire_station|townhall|courthouse|place_of_worship)$/.test(p.k) || /^(tourism:(hotel|guest_house|hostel|motel|museum)|craft:(winery|brewery))$/.test(p.k)))).sort((a, b) => PRIORITY(a.k) - PRIORITY(b.k));
    const atlas = document.createElement('canvas'); atlas.width = AW * COLS; atlas.height = AH * Math.ceil(MAX_SIGNS / COLS); const ctx = atlas.getContext('2d');
    const sp = [], su = [], si = [], ap = [], ac = [], ai = [], tables = []; let slot = 0;
    const quad = (P, U, I, c, ux, uz, nx, nz, hw, y0, y1, uv) => { const b = P.length / 3; P.push(c[0] - ux * hw + nx * 0.02, y0, c[1] - uz * hw + nz * 0.02, c[0] + ux * hw + nx * 0.02, y0, c[1] + uz * hw + nz * 0.02, c[0] + ux * hw + nx * 0.02, y1, c[1] + uz * hw + nz * 0.02, c[0] - ux * hw + nx * 0.02, y1, c[1] - uz * hw + nz * 0.02); if (U) U.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (const poi of pois) {
      const k = poi.k, x = poi.x / 10, z = poi.z / 10;
      if (k === 'amenity:fuel') { this.fuel(g, poi, x, z, H, roadNear, add, disp, t); n++; continue; }
      if (slot >= MAX_SIGNS) continue;
      const f = nearestFacade(data, cent, x, z, 30, free); if (!f) continue;
      t.doors.push({ id: poi.id, k, n: poi.n, x: t.ox + f.px + f.nx * 1.4, z: t.oz + f.pz + f.nz * 1.4, yaw: Math.atan2(f.nx, f.nz) });
      const st = STYLE[k] || generic(k), w = Math.min(f.L * 0.7, 3 + poi.n.length * 0.32, 11), y0 = H(f.px + f.nx * 1.2, f.pz + f.nz * 1.2);
      // sign: its own cell of the atlas, a quad on the facade facing out (u runs left to right as seen from the street)
      const col = slot % COLS, row = Math.floor(slot / COLS), px = col * AW, py = row * AH; slot++;
      drawSign(ctx, px, py, poi.n, st);
      const ux = f.nz, uz = -f.nx, H0 = w * AH / AW, A = atlas.height;
      quad(sp, su, si, [f.px + f.nx * 0.08, f.pz + f.nz * 0.08], ux, uz, f.nx, f.nz, w / 2, y0 + 3.55 - H0 / 2, y0 + 3.55 + H0 / 2, [px / atlas.width, 1 - (py + AH) / A, (px + AW) / atlas.width, 1 - py / A]);
      if (st.awn) { const c = new THREE.Color(st.awn), b = ap.length / 3, hw = w / 2 + 0.3, X = f.px, Z = f.pz, out = 1.9; // sloped awning: wall edge high, street edge low, plus a front valance
        ap.push(X - ux * hw, y0 + 3.0, Z - uz * hw, X + ux * hw, y0 + 3.0, Z + uz * hw, X + ux * hw + f.nx * out, y0 + 2.55, Z + uz * hw + f.nz * out, X - ux * hw + f.nx * out, y0 + 2.55, Z - uz * hw + f.nz * out,
          X - ux * hw + f.nx * out, y0 + 2.25, Z - uz * hw + f.nz * out, X + ux * hw + f.nx * out, y0 + 2.25, Z + uz * hw + f.nz * out);
        for (let q = 0; q < 6; q++) ac.push(c.r * (q > 3 ? 0.8 : 1), c.g * (q > 3 ? 0.8 : 1), c.b * (q > 3 ? 0.8 : 1)); ai.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 3, b + 2, b + 5, b + 3, b + 5, b + 4); }
      for (let i = 0; i < (st.tables || 0); i++) { const ox = (i - ((st.tables || 0) - 1) / 2) * 2.2, tx = f.px + f.nx * 2.7 + ux * ox, tz = f.pz + f.nz * 2.7 + uz * ox; if(pavement && [-.96,0,.96].every(a=>[-.4,.4].every(b=>pavement(tx+ux*a+f.nx*b,tz+uz*a+f.nz*b))))
          tables.push([tx,H(tx,tz)+.13,tz,Math.atan2(-uz,ux)]); }
      n++; this.stats.signs++;
    }
    if (si.length) { const tex = new THREE.CanvasTexture(atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); geo.setIndex(si); geo.computeVertexNormals();
      const m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, roughness: 0.6, side: THREE.DoubleSide }); const mesh = new THREE.Mesh(geo, m); mesh.name = 'signs'; g.add(mesh); disp.push(tex, m, geo); }
    if (ai.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(ac, 3)); geo.setIndex(ai); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, this.mats.awning); m.castShadow = true; m.material.side = THREE.DoubleSide; g.add(m); disp.push(geo); }
    if (tables.length) { const geo = tableGeo(), im = new THREE.InstancedMesh(geo, this.mats.table, tables.length), M = new THREE.Matrix4(); tables.forEach(([x,y,z,yaw],i)=>im.setMatrixAt(i,M.makeRotationY(yaw).setPosition(x,y,z))); im.castShadow = true; g.add(im); disp.push(im); }
    g.userData.count = n; return n ? g : null;
  }
  awnMat(col) { // kept for callers outside build
    this._awn = this._awn || new Map(); let m = this._awn.get(col); if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }); this._awn.set(col, m); } return m; }
  fuel(g, poi, x, z, H, roadNear, add, disp, t = null) {
    const r = roadNear(x, z); let yaw = r ? r.yaw : h2(poi.id, 1) * 6.283, cx = x, cz = z;
    if (r) { const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz) || 1, off = Math.min(d, 14); cx = r.x + dx / d * Math.max(10, off); cz = r.z + dz / d * Math.max(10, off); }   // between the shop and the street, clear of the carriageway
    const y = Math.max(H(cx, cz), H(cx + 6, cz), H(cx - 6, cz), H(cx, cz + 6), H(cx, cz - 6)), c = Math.cos(yaw), s = Math.sin(yaw), P = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    const col = LIVERY.find(([r]) => r.test(poi.n || ''))?.[1] || [0x1c5d3a, 0xffffff], k = kit(), dark = 0x202429, pale = 0xe9e8e3;
    if (t) { const [sx, sz] = P(0, 0.3), q = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], solid = (lx, lz, hx, hz) => { const [bx, bz] = P(lx, lz); return { c: [t.ox + bx, y + 1.2, t.oz + bz], h: [hx, 1.6, hz], q }; }; t.pumps.push({ id: poi.id, name: poi.n || 'the petrol station', x: t.ox + cx, z: t.oz + cz, y: y + 0.12, c, s, sx: t.ox + sx, sz: t.oz + sz, yaw, attendant: ATTENDANT[Math.floor(h2(poi.id, 5) * ATTENDANT.length)], solids: [solid(-3.5, 0, 1.75, 0.3), solid(3.5, 0, 1.75, 0.3), solid(-7, 0, 0.3, 0.3), solid(7, 0, 0.3, 0.3)] }); }
    k.box(0, -0.4, 0, 18, 1.04, 13, 0x77777a); for (const e of [-1, 1]) for (const f of [-4.4, 0, 4.4]) k.box(f, 0.122, e * 5.6, 3.4, 0.008, 0.12, 0xe8e6de);
    // canopy: white soffit with light panels, a band in the livery colour, two columns on the island line so cars can pass
    k.box(0, 5.2, 0, 16, 0.34, 10, 0xf1f0ec); k.box(0, 5.46, 0, 16.2, 0.62, 10.2, col[0]); k.box(0, 5.78, 0, 16.3, 0.06, 10.3, pale); k.box(0, 5.2, 0, 16.26, 0.1, 10.26, col[1]);
    for (const e of [-7, 7]) { k.box(e, 2.6, 0, 0.42, 5.1, 0.42, pale); k.box(e, 0.6, 0, 0.5, 0.9, 0.5, col[0]); }
    for (const lx of [-3.5, 3.5]) {
      k.box(lx, 0.2, 0, 5, 0.18, 1.1, 0xa9a8a2); for (const e of [-2.35, 2.35]) k.cyl(lx + e, 0.62, 0, 0.07, 0.9, 0xe8c53a);
      for (const e of [-1.15, 1.15]) { const X = lx + e; k.box(X, 1.06, 0, 0.66, 1.56, 0.46, pale); k.box(X, 0.5, 0, 0.7, 0.42, 0.5, col[0]); k.box(X, 1.94, 0, 0.74, 0.24, 0.52, col[0]); for (const f of [-1, 1]) { k.box(X, 1.5, f * 0.236, 0.46, 0.3, 0.02, dark); k.box(X - 0.02, 1.55, f * 0.248, 0.3, 0.1, 0.01, 0xbfe3c8); k.box(X + 0.36, 1.1, f * 0.12, 0.08, 0.26, 0.12, dark); k.box(X + 0.4, 0.72, f * 0.12, 0.03, 0.6, 0.03, dark); k.box(X + 0.4, 0.44, f * 0.05, 0.03, 0.03, 0.18, dark); } }
      k.box(lx, 0.62, 0, 0.42, 0.7, 0.36, 0x33565f);
    }
    k.box(8.6, 2.2, -5.4, 1.7, 4.4, 0.3, pale); k.box(8.6, 3.5, -5.4, 1.74, 1.4, 0.34, col[0]);
    const geo = k.done(), body = new THREE.Mesh(geo, this.mats.awning); body.position.set(cx, y, cz); body.rotation.y = yaw; body.castShadow = body.receiveShadow = true; g.add(body); disp.push(geo);
    const name = (poi.n || 'Petrol').toUpperCase(), tex = signTexture(name, { bg: '#' + col[0].toString(16).padStart(6, '0'), fg: '#' + col[1].toString(16).padStart(6, '0') }, 256, 48); disp.push(tex); const sm = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.4 }), lit = this.lit ||= new THREE.MeshBasicMaterial({ color: 0xfffbf0 }); disp.push(sm);
    for (const e of [-3.5, 3.5]) for (const f of [-2.8, 2.8]) { const [px, pz] = P(e, f); add(this.box, lit, px, y + 5.02, pz, 1.7, 0.03, 0.5, yaw).castShadow = false; }
    for (const sd of [-1, 1]) { const [px, pz] = P(0, sd * 5.13); add(this.box, sm, px, y + 5.46, pz, 5, 0.6, 0.04, yaw); const [tx, tz] = P(8.6, -5.4 + sd * 0.18); add(this.box, sm, tx, y + 3.7, tz, 1.66, 0.34, 0.02, yaw); }
    this.stats.fuel++;
  }
  drop(g) { if (!g) return; g.removeFromParent(); for (const d of g.userData.disp || []) d.dispose(); this.stats.signs = Math.max(0, this.stats.signs - (g.userData.count || 0)); }
}
