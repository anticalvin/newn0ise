// Draws a petrol station worked out by stations.js: hard standing that follows the ground, canopy, pump islands, price board and the things outside the shop.
import * as THREE from 'three';
import { kit } from './stalls.js';
import { spot } from './stations.js';
import { PETROL } from './daily-rules.js';

/* a draped sheet over a rotated box, in the road material's colours: it lies on the ground whatever the ground does */
function drape(a, q, pad, H, col, lift = .014, blocked = null) {
  const X = q.hx + pad, Z = q.hz + pad, nx = Math.max(1, Math.ceil(X * 2 / 1.8)), nz = Math.max(1, Math.ceil(Z * 2 / 1.8)), o = a.p.length / 3, skip = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const [x, z] = spot(q, (i / nx * 2 - 1) * X, (j / nz * 2 - 1) * Z), s = .94 + .1 * ((Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1); a.p.push(x, H(x, z) + lift, z); a.c.push(col[0] * s, col[1] * s, col[2] * s); skip.push(!!blocked?.(x, z)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i, b = k + 1, c = k + nx + 1, d = c + 1; if (skip[k] && skip[b] && skip[c] && skip[d]) continue; a.i.push(o + k, o + c, o + b, o + b, o + c, o + d); }
}
/* ground sheets of every station on a tile, as arrays for the road mesh */
export function aprons(sites, H) {
  const a = { p: [], c: [], i: [] }, T = 1000, G = (x, z) => H(Math.max(0, Math.min(T, x)), Math.max(0, Math.min(T, z)));
  for (const s of sites) {
    drape(a, s, 5, G, [.36, .355, .345]); if (s.shop) { drape(a, s.shop, 2.2, G, [.5, .49, .46], .02);
      const dx = s.shop.x - s.x, dz = s.shop.z - s.z, L = Math.hypot(dx, dz) || 1; drape(a, { x: s.x + dx / 2, z: s.z + dz / 2, hx: L / 2, hz: Math.min(5.5, s.shop.hx), yaw: -Math.atan2(dz, dx) }, 0, G, [.36, .355, .345], .01); }
    for (const l of s.islands) for (const e of [-1, 1]) { const [x, z] = spot(s, l.x + (l.across ? e * 2.9 : 0), l.z + (l.across ? 0 : e * 2.9)); drape(a, { x, z, hx: l.across ? .06 : l.len / 2, hz: l.across ? l.len / 2 : .06, yaw: s.yaw }, 0, G, [.82, .8, .7], .05); }
  }
  return a.p.length ? a : null;
}

export function drawStation(site, H, { col, attendant, ox, oz, sign, mats, disp }) {
  const g = new THREE.Group(), k = kit(), dark = 0x202429, pale = 0xe9e8e3, steel = 0xaab0b2, at = (lx, lz) => { const [x, z] = spot(site, lx, lz); return H(x, z); }, Y0 = H(site.x, site.z), solids = [], q = [0, Math.sin(site.yaw / 2), 0, Math.cos(site.yaw / 2)];
  const solid = (lx, lz, hx, hz, h = 1.6) => { const [x, z] = spot(site, lx, lz); solids.push({ c: [ox + x, H(x, z) + h * .75, oz + z], h: [hx, h, hz], q }); };
  let top = -1e9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) top = Math.max(top, at(a * site.hx, b * site.hz)); const roof = top + site.top - Y0, w = site.hx * 2, d = site.hz * 2;
  // canopy: white soffit, a fascia band in the livery with a pale line above and below
  k.box(0, roof - .3, 0, w - .3, .1, d - .3, 0xf4f3ef); k.box(0, roof + .06, 0, w, .62, d, col[0]); k.box(0, roof + .4, 0, w + .1, .07, d + .1, pale); k.box(0, roof - .22, 0, w + .06, .09, d + .06, col[1]);
  const post = (lx, lz) => { const y = at(lx, lz) - Y0; k.box(lx, (y - .3 + roof - .3) / 2, lz, .36, roof - y, .36, pale); k.box(lx, y + .55, lz, .46, 1.1, .46, col[0]); solid(lx, lz, .24, .24); };
  for (const l of site.islands) {
    const y = at(l.x, l.z) - Y0, A = (u, v) => l.across ? [l.x + v, l.z + u] : [l.x + u, l.z + v], B = (u, h, v, a, b, c, tone) => { const [x, z] = A(u, v); k.box(x, y + h, z, l.across ? c : a, b, l.across ? a : c, tone); };
    B(0, .03, 0, l.len, .3, 1.1, 0xb4b1a9); for (const e of [-1, 1]) { B(e * (l.len / 2 - .07), .1, 0, .16, .2, 1.12, 0xe2b92c); const [x, z] = A(e * (l.len / 2 - .22), 0); k.cyl(x, y + .62, z, .065, .95, 0xe8c53a); }
    for (const e of l.len > 3.6 ? [-1, 1] : [0]) { const u = e * l.len * .23;
      B(u, 1.03, 0, .62, 1.6, .44, pale); B(u, .5, 0, .66, .5, .48, col[0]); B(u, 1.92, 0, .7, .22, .5, col[0]); B(u, 2.05, 0, .62, .05, .44, pale);
      for (const f of [-1, 1]) { B(u, 1.48, f * .225, .46, .32, .02, dark); B(u, 1.53, f * .238, .32, .12, .01, 0xbfe3c8); B(u, 1.2, f * .235, .3, .1, .012, 0xd7d2c4); for (const m of [-.16, 0, .16]) B(u + m, .98, f * .25, .07, .2, .07, [0x1c1d1f, 0x2d6b3c, 0xb0302a][Math.round(m / .16) + 1]); B(u + .33, 1.25, f * .16, .03, .95, .03, dark); B(u + .36, .8, f * .24, .03, .5, .03, dark); } }
    if (l.len > 3.6) { B(0, .52, .32, .34, .62, .3, 0x33565f); B(0, .4, -.3, .26, .3, .26, 0x2a5fa8); post(...A(0, 0)); }
    const [cx, cz] = A(0, 0); solid(cx, cz, l.across ? .42 : l.len / 2 - .1, l.across ? l.len / 2 - .1 : .42);
  }
  if (site.islands.filter(l => l.len > 3.6).length < 2) for (const a of [-1, 1]) for (const b of [-1, 1]) post(a * (site.hx - .5), b * (site.hz - .5));
  const mat = mats.awning, put = (geo, m, x, y, z, sx, sy, sz, yaw) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.y = yaw; g.add(o); return o; };
  const body = new THREE.Mesh(k.done(), mat); body.position.set(site.x, Y0, site.z); body.rotation.y = site.yaw; body.castShadow = body.receiveShadow = true; g.add(body); disp.push(body.geometry);
  const nx = Math.max(1, Math.round(w / 6)), nz = Math.max(1, Math.round(d / 5)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = spot(site, ((i + .5) / nx - .5) * w, ((j + .5) / nz - .5) * d); put(mats.box, mats.lit, x, Y0 + roof - .37, z, 1.5, .03, .5, site.yaw); }
  const tex = sign(site.name === 'the petrol station' ? 'PETROL' : site.name.toUpperCase(), col, 256, 48), sm = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .4 }); disp.push(tex, sm);
  for (const e of [-1, 1]) { const [x, z] = spot(site, 0, e * (site.hz + .02)); put(mats.box, sm, x, Y0 + roof + .06, z, Math.min(5, w * .5), .56, .04, site.yaw); }
  // the price board by the road
  if (site.board) {
    const b = site.board, y = H(b.x, b.z), t = kit(); t.box(0, 3, 0, 1.9, 5.9, .34, pale); t.box(0, 5.2, 0, 1.96, 1.5, .38, col[0]); t.box(0, .25, 0, 2.2, .7, .6, 0x8b8982);
    const m = new THREE.Mesh(t.done(), mat); m.position.set(b.x, y, b.z); m.rotation.y = b.yaw; m.castShadow = true; g.add(m); disp.push(m.geometry); solids.push({ c: [ox + b.x, y + 1.2, oz + b.z], h: [1, 1.6, .25], q: [0, Math.sin(b.yaw / 2), 0, Math.cos(b.yaw / 2)] });
    const px = prices(); disp.push(px.t, px.m); for (const e of [0, Math.PI]) { const u = b.yaw + e; put(mats.box, sm, b.x + Math.sin(u) * .2, y + 5.2, b.z + Math.cos(u) * .2, 1.8, .4, .02, u); put(mats.plane, px.m, b.x + Math.sin(u) * .19, y + 2.95, b.z + Math.cos(u) * .19, 1.6, 2.6, 1, u); }
  }
  // outside the shop: ice, gas, firewood and a bin along the wall that faces the pumps
  if (site.shop) {
    const s = site.shop, dx = site.x - s.x, dz = site.z - s.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw), lx = dx * c - dz * n, lz = dx * n + dz * c, onX = Math.abs(lx) / s.hx > Math.abs(lz) / s.hz, side = Math.sign(onX ? lx : lz) || 1, run = onX ? s.hz : s.hx, dep = (onX ? s.hx : s.hz) + .5, yaw = s.yaw + (onX ? side * Math.PI / 2 : side < 0 ? Math.PI : 0), t = kit(), G = { x: s.x, z: s.z, yaw }, y = H(...spot(G, 0, dep));
    const p = -run + 1; t.box(p, .75, 0, 1.5, 1.5, .75, 0xe8eef0); t.box(p, 1.1, .39, 1.3, .55, .02, 0x3b86b8); t.box(p, 1.53, 0, 1.54, .07, .79, 0xb9c2c6); t.box(p, 1.12, 0, 1.52, .3, .77, 0x3b86b8); t.box(p, 1.3, 0, 1.515, .035, .765, 0xffffff); t.box(p, .07, 0, 1.46, .16, .71, 0x2b3134); for (const e of [-.45, 0, .45]) t.box(p + e, .5, -.385, .3, .42, .02, 0xcfd8db);   /* the back has a band, vents and a plinth: from the street it was a plain white block */
    if (run > 3.4) { t.box(run - .9, .85, 0, 1.3, 1.6, .06, 0x5a6064); for (const i of [0, 1, 2]) for (const h of [.45, 1.2]) t.cyl(run - 1.3 + i * .42, h, .05, .15, .55, [0xc23a2c, 0x2b5f9e, 0xd9a52b][(i + (h > 1)) % 3]); for (const e of [-.65, 0, .65]) t.box(run - .9 + e, .85, .27, .04, 1.65, .04, steel); t.box(run - .9, 1.68, .1, 1.36, .05, .5, steel); }
    if (run > 4.4) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) t.box(p + 1.5 + i * .5, .16 + j * .27, -.05, .46, .25, .42, [0x9a7748, 0x86663c, 0xab8655][(i + j) % 3]);
    t.cyl(run - 2.2, .45, .1, .24, .9, 0x2c3a33); const [x, z] = spot(G, 0, dep), m = new THREE.Mesh(t.done(), mat); m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; g.add(m); disp.push(m.geometry);
    for (const [a, b] of [[p, .75], ...(run > 3.4 ? [[run - .9, .68]] : [])]) { const [u, v] = spot(G, a, dep); solids.push({ c: [ox + u, y + .8, oz + v], h: [b, .8, .38], q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] }); }
  }
  const first = site.islands[0], [ax, az] = first ? spot(site, first.x + (first.across ? 1.1 : 0), first.z + (first.across ? 0 : 1.1)) : spot(site, 0, site.hz - 1);
  const pump = { id: site.id, name: site.name, x: ox + site.x, z: oz + site.z, y: Y0, yaw: site.yaw, sx: ox + ax, sz: oz + az, attendant, solids, spots: (site.islands.length ? site.islands : [{ x: 0, z: 0 }]).map(l => { const [x, z] = spot(site, l.x, l.z); return [ox + x, oz + z]; }), shop: site.shop?.id ?? null, made: site.made };
  return { group: g, pump };
}
function prices() {
  const c = document.createElement('canvas'); c.width = 192; c.height = 312; const x = c.getContext('2d'); x.fillStyle = '#14171a'; x.fillRect(0, 0, 192, 312); x.textBaseline = 'middle';
  [['95', PETROL], ['93', PETROL - .23], ['Diesel', PETROL - 1.12]].forEach(([n, p], i) => { const y = 52 + i * 104; x.fillStyle = '#d9d6cc'; x.font = '600 26px system-ui'; x.fillText(n, 16, y - 24); x.fillStyle = '#ffd98a'; x.font = '700 52px ui-monospace, Menlo, monospace'; x.fillText(p.toFixed(2), 14, y + 16); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, m: new THREE.MeshBasicMaterial({ map: t }) };
}
