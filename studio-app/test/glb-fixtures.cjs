/* Tiny GLB writer for tests (no dependencies): textured boxes and cylinders, embedded PNG, named nodes.
   hollowBuilding(): 12 x 4 x 10 m hall, walls 0.3 m thick, a 2 m wide x 2.4 m high door in the south wall, floor slab, roof, textured with a red/blue checker.
   car(): body, cabin and four wheels named wheel_fl / wheel_fr / wheel_rl / wheel_rr (front is +Z, the glTF convention), about 1.8 x 1.4 x 4.2 m. */
const zlib = require('node:zlib');

function crc32(buf) { let c, crc = ~0; for (let i = 0; i < buf.length; i++) { c = (crc ^ buf[i]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function png(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; for (let x = 0; x < w; x++) { const o = y * (w * 4 + 1) + 1 + x * 4, p = px(x, y); raw[o] = p[0]; raw[o + 1] = p[1]; raw[o + 2] = p[2]; raw[o + 3] = 255; } }
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'ascii'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const checker = () => png(32, 32, (x, y) => ((x >> 3) + (y >> 3)) & 1 ? [200, 40, 40] : [40, 60, 200]);

function boxGeo(w, h, d) {
  const P = [], N = [], U = [], I = [], hw = w / 2, hh = h / 2, hd = d / 2;
  const faces = [[[1, 0, 0], [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]]], [[-1, 0, 0], [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]]], [[0, 1, 0], [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]]], [[0, -1, 0], [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]]], [[0, 0, 1], [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]]], [[0, 0, -1], [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]]]];
  for (const [n, vs] of faces) { const b = P.length / 3; vs.forEach((v, i) => { P.push(...v); N.push(...n); U.push(i === 1 || i === 2 ? 1 : 0, i >= 2 ? 1 : 0); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  return { P, N, U, I };
}
function cylGeo(r, len, seg = 16) { // axis along X
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, y = Math.cos(a), z = Math.sin(a); P.push(-len / 2, y * r, z * r, len / 2, y * r, z * r); N.push(0, y, z, 0, y, z); U.push(i / seg, 0, i / seg, 1); if (i < seg) { const b = i * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  for (const s of [-1, 1]) { const c = P.length / 3; P.push(s * len / 2, 0, 0); N.push(s, 0, 0); U.push(.5, .5); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; P.push(s * len / 2, Math.cos(a) * r, Math.sin(a) * r); N.push(s, 0, 0); U.push(.5, .5); if (i < seg) I.push(...(s > 0 ? [c, c + 1 + i, c + 2 + i] : [c, c + 2 + i, c + 1 + i])); } }
  return { P, N, U, I };
}

function buildGLB(parts, { texture = true, specGloss = false, split = false } = {}) { // parts: [{name, geo, pos:[x,y,z], color:[r,g,b], tex:bool}]
  const bin = [], views = [], acc = [], meshes = [], nodes = [], mats = [];
  const push = (arr, type, target) => { const buf = Buffer.from(type === 'u' ? new Uint32Array(arr).buffer : new Float32Array(arr).buffer); const off = bin.reduce((a, b) => a + b.length, 0); bin.push(buf); views.push({ buffer: 0, byteOffset: off, byteLength: buf.length, target }); return views.length - 1; };
  const matKey = new Map();
  const matOf = p => {
    if (specGloss && p.tex) { const k = 'sg'; if (!matKey.has(k)) { matKey.set(k, mats.length); mats.push({ extensions: { KHR_materials_pbrSpecularGlossiness: { diffuseTexture: { index: 0 }, diffuseFactor: [1, 1, 1, 1], specularFactor: [.1, .1, .1], glossinessFactor: .3 } } }); } return matKey.get(k); }
    const k = (p.tex && texture ? 't' : '') + (p.color || []).join(','); if (!matKey.has(k)) { matKey.set(k, mats.length); mats.push(p.tex && texture ? { pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: .8 } } : { pbrMetallicRoughness: { baseColorFactor: [...(p.color || [.5, .5, .5]), 1], metallicFactor: 0, roughnessFactor: .7 } }); } return matKey.get(k); };
  for (const p of parts) {
    const g = p.geo, vp = push(g.P, 'f', 34962), vn = push(g.N, 'f', 34962), vu = push(g.U, 'f', 34962), vi = push(g.I, 'u', 34963);
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < g.P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], g.P[i + k]); mx[k] = Math.max(mx[k], g.P[i + k]); }
    const a0 = acc.length; acc.push({ bufferView: vp, componentType: 5126, count: g.P.length / 3, type: 'VEC3', min: mn, max: mx }, { bufferView: vn, componentType: 5126, count: g.N.length / 3, type: 'VEC3' }, { bufferView: vu, componentType: 5126, count: g.U.length / 2, type: 'VEC2' }, { bufferView: vi, componentType: 5125, count: g.I.length, type: 'SCALAR' });
    meshes.push({ primitives: [{ attributes: { POSITION: a0, NORMAL: a0 + 1, TEXCOORD_0: a0 + 2 }, indices: a0 + 3, material: matOf(p) }] });
    nodes.push({ name: p.name, mesh: meshes.length - 1, translation: p.pos });
  }
  const img = checker();
  if (!split) { const imgOff = bin.reduce((a, b) => a + b.length, 0); bin.push(img); views.push({ buffer: 0, byteOffset: imgOff, byteLength: img.length }); }
  const json = { asset: { version: '2.0' }, ...(specGloss ? { extensionsUsed: ['KHR_materials_pbrSpecularGlossiness'] } : {}), scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: 0 }], images: [split ? { uri: 'textures/tex%20one.PNG' } : { bufferView: views.length - 1, mimeType: 'image/png' }], textures: [{ source: 0, sampler: 0 }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }] };
  let binBuf = Buffer.concat(bin); while (binBuf.length % 4) binBuf = Buffer.concat([binBuf, Buffer.alloc(1)]); json.buffers[0].byteLength = binBuf.length;
  if (split) { json.buffers[0].uri = 'hall data.bin'; return { gltf: JSON.stringify(json), bin: binBuf, png: img }; }
  let js = Buffer.from(JSON.stringify(json)); while (js.length % 4) js = Buffer.concat([js, Buffer.from(' ')]);
  const head = Buffer.alloc(12); head.write('glTF', 0, 'ascii'); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + binBuf.length, 8);
  const ch = (t, d) => { const h = Buffer.alloc(8); h.writeUInt32LE(d.length, 0); h.write(t, 4, 'ascii'); return Buffer.concat([h, d]); };
  return Buffer.concat([head, ch('JSON', js), Buffer.concat([ch('BIN\0', binBuf)])]);
}
// the BIN chunk type is 'BIN\0'; Buffer.write with 4 chars handles the NUL

function hollowBuilding() {
  const W = 12, H = 4, D = 10, T = .3, DW = 2, DH = 2.4, parts = [];
  const add = (name, w, h, d, x, y, z) => parts.push({ name, geo: boxGeo(w, h, d), pos: [x, y, z], tex: true });
  add('floor', W, .04, D, 0, -.02, 0);                                 // a thin slab; the model is grounded on its underside, so the top is at y = 0.04
  add('roof', W, .2, D, 0, H + .1, 0);
  add('wall_n', W, H, T, 0, H / 2, -D / 2 + T / 2);
  add('wall_e', T, H, D, W / 2 - T / 2, H / 2, 0);
  add('wall_w', T, H, D, -W / 2 + T / 2, H / 2, 0);
  const sw = (W - DW) / 2;                                               // south wall, door gap in the middle
  add('wall_s_left', sw, H, T, -(DW / 2 + sw / 2), H / 2, D / 2 - T / 2);
  add('wall_s_right', sw, H, T, DW / 2 + sw / 2, H / 2, D / 2 - T / 2);
  add('wall_s_lintel', DW, H - DH, T, 0, DH + (H - DH) / 2, D / 2 - T / 2);
  return buildGLB(parts);
}
function hollowBuildingWith(opts) { const W = 12, H = 4, D = 10, T = .3, parts = []; const add = (name, w, h, d, x, y, z) => parts.push({ name, geo: boxGeo(w, h, d), pos: [x, y, z], tex: true }); add('floor', W, .2, D, 0, -.1, 0); add('wall_n', W, H, T, 0, H / 2, -D / 2 + T / 2); return buildGLB(parts, opts); }
function car() {
  const parts = [];
  parts.push({ name: 'body', geo: boxGeo(1.8, .6, 4.2), pos: [0, .75, 0], color: [.75, .1, .1] });
  parts.push({ name: 'cabin', geo: boxGeo(1.5, .55, 2.0), pos: [0, 1.3, .3], color: [.2, .3, .4] });
  for (const [n, x, z] of [['wheel_fl', -.95, 1.3], ['wheel_fr', .95, 1.3], ['wheel_rl', -.95, -1.3], ['wheel_rr', .95, -1.3]]) parts.push({ name: n, geo: cylGeo(.38, .26), pos: [x, .38, z], color: [.05, .05, .05] });
  return buildGLB(parts);
}
module.exports = { hollowBuilding, hollowBuildingWith, car, buildGLB, boxGeo, cylGeo, png };
