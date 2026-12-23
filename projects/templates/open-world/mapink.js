// The colours of both maps, and the ground under the minimap: one small shaded picture and a few outlines per square kilometre, made once and kept as long as the tile is.
export const INK = { sea: '#2b5670', deep: '#1c3f57', land: '#34382f', green: '#466244', scrub: '#475341', farm: '#5d5b3c', sand: '#a8946a', town: '#45443f', block: '#5d5a53', rock: '#5a544b', track: '#94825f', minor: '#a3a49d', mid: '#d2cec0', major: '#ecc873', edge: '#17191a', rail: '#8b7f8e', route: '#4f9dff', routeEdge: '#0c2340' };
const GREEN = /park|wood|grass|pitch|forest|garden|golf|meadow|cemetery|recreation/, KIND = k => k === 'water' ? 'water' : k === 'beach' || k === 'sand' ? 'sand' : k === 'rock' ? 'rock' : k === 'scrub' || k === 'heath' ? 'scrub' : GREEN.test(k) ? 'green' : /commercial|residential|industrial|retail/.test(k) ? 'town' : null;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Colour of one spot of ground from its height and how much higher the land is to the north-west. Heights in metres. */
export function groundInk(h, slope, land = rgb(INK.land)) {
  if (h < .3) { const t = Math.min(1, -Math.min(0, h) / 6), a = rgb(INK.sea), b = rgb(INK.deep); return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
  const k = Math.max(.62, Math.min(1.5, 1 - slope * 1.15)), up = Math.min(1, Math.max(0, (h - 90) / 700)), hill = rgb(INK.rock); return land.map((v, i) => Math.round(Math.min(255, (v + (hill[i] - v) * up) * k)));
}
/** the road's place on the map: 0 local, 1 through road, 2 main road */
export const roadRank = c => /^(motorway|trunk|primary)/.test(c || '') ? 2 : /^(secondary|tertiary)/.test(c || '') ? 1 : 0;
const kept = new WeakMap(), N = 64, PX = 512;
function picture(t, size) {
  let k = kept.get(t); if (k) return k; const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), img = x.createImageData(N, N), s = size / N, H = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = t.hf.at(Math.min(size, i * s), Math.min(size, j * s));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = H[j * (N + 1) + i], c = groundInk(h, ((h - H[j * (N + 1) + i + 1]) + (h - H[(j + 1) * (N + 1) + i])) / s), o = (j * N + i) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; }
  x.putImageData(img, 0, 0);
  // everything on top of the relief goes into the same picture, so a repaint is one image per tile and not a few hundred outlines
  const out = document.createElement('canvas'); out.width = out.height = PX; const c = out.getContext('2d'), areas = {}, blocks = new Path2D(), ring = (P, p) => { P.moveTo(p[0] / 10, p[1] / 10); for (let i = 2; i < p.length; i += 2) P.lineTo(p[i] / 10, p[i + 1] / 10); P.closePath(); };
  c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, PX, PX); c.scale(PX / size, PX / size); for (const a of t.data.areas || []) { const n = KIND(a.k); if (n && a.p?.length > 5) ring(areas[n] ||= new Path2D(), a.p); } for (const b of t.data.buildings || []) if (b.p?.length > 5) ring(blocks, b.p);
  for (const n of ['town', 'scrub', 'green', 'rock', 'sand', 'water']) if (areas[n]) { c.fillStyle = n === 'water' ? INK.sea : INK[n]; c.globalAlpha = n === 'town' || n === 'scrub' ? .6 : .85; c.fill(areas[n], 'evenodd'); } c.globalAlpha = .8; c.fillStyle = INK.block; c.fill(blocks);
  kept.set(t, k = out); return k;
}
/** Paint the ground of the loaded tiles within R metres of (x, z). The context is already in region metres. At most one new tile is prepared per call, so driving never stalls on it. */
export function paintGround(c, tiles, x, z, R, size) {
  let fresh = 1; for (const t of tiles) {
    if (!t.hf || !t.data || t.ox > x + R || t.oz > z + R || t.ox + size < x - R || t.oz + size < z - R) continue; if (!kept.has(t) && fresh-- < 1) continue; const k = picture(t, size);
    c.imageSmoothingEnabled = true; c.drawImage(k, t.ox - 1, t.oz - 1, size + 2, size + 2);
  }
}
