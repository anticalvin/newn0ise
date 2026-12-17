// n0ise modeling kit: p5lite, a headless stand-in for the geometry half of p5's WEBGL mode.
// It is NOT p5. It implements enough of the 3D drawing API (transforms, primitives, beginShape, buildGeometry, p5.Geometry, random/noise, vectors, colour)
// to run a typical "make a 3D thing" sketch in Node with no browser, and to record what it draws as meshes, so an agent can get a report, renders, a GLB
// and dimensions from a p5 sketch. Anything that is only about pixels (2D shapes, text, lights, images) is accepted and ignored.
// Differences you should know about: primitives are tessellated here (default detail), noise() is value noise not Perlin, nothing is shaded or rasterised.
//
//   const out = runSketch(code, {frames: 1, seed: 1, buildModel})   ->  { ok, payloads:[{name, positions, indices, color}], logs, error, fns }
import * as S from './shapes.js';
import { matMul, matTranslate, matScale, matRotate, matRotateAround, ident, xform, rad, flipMesh, transformMesh } from './geom.js';
import { toPayload, P5_UNIT, safeName, fromResult } from './p5bridge.js';
import { rng, noise3 } from './lib.js';
import { evaluate } from './eval.js';

const NAMED = { red: '#ff0000', green: '#008000', blue: '#0000ff', white: '#ffffff', black: '#000000', gray: '#808080', grey: '#808080', yellow: '#ffff00', orange: '#ffa500', purple: '#800080', pink: '#ffc0cb', brown: '#a52a2a', cyan: '#00ffff', magenta: '#ff00ff' };
const hex2 = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
const hsb2rgb = (h, s, b) => { const k = n => (n + h * 6) % 6, f = n => b * (1 - s * Math.max(0, Math.min(k(n), 4 - k(n), 1))); return [f(5) * 255, f(3) * 255, f(1) * 255]; };

export function runSketch(code, o = {}) {
  const frames = Math.max(1, Math.min(600, o.frames || 1)), logs = [], published = [];
  let seedV = o.seed == null ? 1 : o.seed, R = rng(seedV), noiseSeedV = seedV;
  let angleDeg = false, colorHSB = false, cmax = [255, 255, 255, 255], fillC = '#cccccc', doFill = true, M = ident(); const stack = [];
  let rec = { tris: [] }, recStack = [], shape = null, frameCount = 0, W = 100, H = 100;
  const A = a => angleDeg ? rad(a) : a, back = a => angleDeg ? a * 180 / Math.PI : a;
  class Vec {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { if (x instanceof Vec) { this.x = x.x; this.y = x.y; this.z = x.z; } else { this.x = x; this.y = y || 0; this.z = z || 0; } return this; }
    copy() { return new Vec(this.x, this.y, this.z); }
    add(a, b, c) { const v = a instanceof Vec ? a : { x: a, y: b || 0, z: c || 0 }; this.x += v.x; this.y += v.y; this.z += v.z; return this; }
    sub(a, b, c) { const v = a instanceof Vec ? a : { x: a, y: b || 0, z: c || 0 }; this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
    mult(k) { this.x *= k; this.y *= k; this.z *= k; return this; }
    div(k) { this.x /= k; this.y /= k; this.z /= k; return this; }
    mag() { return Math.hypot(this.x, this.y, this.z); }
    magSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
    normalize() { const l = this.mag(); if (l) this.div(l); return this; }
    setMag(m) { return this.normalize().mult(m); }
    limit(m) { if (this.mag() > m) this.setMag(m); return this; }
    dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
    cross(v) { return new Vec(this.y * v.z - this.z * v.y, this.z * v.x - this.x * v.z, this.x * v.y - this.y * v.x); }
    dist(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
    lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; this.z += (v.z - this.z) * t; return this; }
    array() { return [this.x, this.y, this.z]; }
    toString() { return `[${this.x}, ${this.y}, ${this.z}]`; }
    static add(a, b) { return a.copy().add(b); } static sub(a, b) { return a.copy().sub(b); } static mult(a, k) { return a.copy().mult(k); } static dist(a, b) { return a.dist(b); }
    static lerp(a, b, t) { return a.copy().lerp(b, t); } static fromAngles(t, p, m = 1) { return new Vec(m * Math.sin(t) * Math.sin(p), m * Math.cos(p), m * Math.cos(t) * Math.sin(p)); } static random3D() { const t = R() * Math.PI * 2, z = R() * 2 - 1, r = Math.sqrt(1 - z * z); return new Vec(r * Math.cos(t), r * Math.sin(t), z); }
  }
  class Geometry {
    constructor() { this.vertices = []; this.faces = []; this.vertexNormals = []; this.uvs = []; this.edges = []; }
    computeNormals() { return this; } computeFaces() { return this; } clearColors() { return this; } flipU() { return this; } flipV() { return this; } normalize() { return this; } saveObj() { return ''; }
  }
  const p5ns = { Vector: Vec, Geometry };
  // ---- recording ----
  const colorOf = () => fillC;
  const emit = (verts, faces, col) => { const t = { v: verts.map(p => xform(M, p)), f: faces, col: col || colorOf() }; rec.tris.push(t); };
  const meshTris = (m, col) => { const v = []; for (let i = 0; i < m.pos.length; i += 3) v.push([m.pos[i], m.pos[i + 1], m.pos[i + 2]]); const f = []; for (let i = 0; i < m.idx.length; i += 3) f.push([m.idx[i], m.idx[i + 1], m.idx[i + 2]]); emit(v, f, col); };
  const prim = (mesh) => { if (doFill) meshTris(mesh); };
  const yflip = m => flipMesh(transformMesh(m, matScale(1, -1, 1)));
  const geoOf = (tris) => {   // recorded triangles (already in world/p5 space) -> p5.Geometry
    const g = new Geometry(); const ix = new Map(); const key = p => p.map(v => Math.round(v * 1e5)).join(',');
    for (const t of tris) for (const f of t.f) {
      const ids = f.map(i => { const p = t.v[i], k = key(p); let id = ix.get(k); if (id == null) { id = g.vertices.length; ix.set(k, id); g.vertices.push(new Vec(p[0], p[1], p[2])); } return id; });
      if (ids[0] !== ids[1] && ids[1] !== ids[2] && ids[0] !== ids[2]) g.faces.push(ids);
    }
    return g;
  };
  // ---- colour ----
  const toHex = (a) => {
    if (a.length === 1 && a[0] && typeof a[0] === 'object' && a[0].__hex) return a[0].__hex;
    if (a.length === 1 && typeof a[0] === 'string') { const s = a[0].trim().toLowerCase(); if (NAMED[s]) return NAMED[s]; if (/^#[0-9a-f]{6}$/.test(s)) return s; if (/^#[0-9a-f]{3}$/.test(s)) return '#' + s.slice(1).split('').map(c => c + c).join(''); const m = /^rgba?\(([^)]+)\)/.exec(s); if (m) { const q = m[1].split(',').map(parseFloat); return '#' + hex2(q[0]) + hex2(q[1]) + hex2(q[2]); } return fillC; }
    const n = a.filter(x => typeof x === 'number'); if (!n.length) return fillC;
    if (colorHSB) { const rgb = hsb2rgb((n[0] / cmax[0]) % 1, (n[1] ?? cmax[1]) / cmax[1], (n[2] ?? cmax[2]) / cmax[2]); return '#' + hex2(rgb[0]) + hex2(rgb[1]) + hex2(rgb[2]); }
    if (n.length <= 2) { const v = n[0] / cmax[0] * 255; return '#' + hex2(v) + hex2(v) + hex2(v); }
    return '#' + hex2(n[0] / cmax[0] * 255) + hex2(n[1] / cmax[1] * 255) + hex2(n[2] / cmax[2] * 255);
  };
  const noop = () => undefined, nul = () => null;
  const G = {
    p5: p5ns, WEBGL: 'webgl', P2D: 'p2d', PI: Math.PI, TWO_PI: Math.PI * 2, TAU: Math.PI * 2, HALF_PI: Math.PI / 2, QUARTER_PI: Math.PI / 4, DEGREES: 'degrees', RADIANS: 'radians', HSB: 'hsb', RGB: 'rgb',
    TRIANGLES: 'triangles', TRIANGLE_FAN: 'fan', TRIANGLE_STRIP: 'strip', QUADS: 'quads', QUAD_STRIP: 'quadstrip', TESS: 'tess', CLOSE: 'close', LINES: 'lines', POINTS: 'points',
    createCanvas(w, h) { W = w; H = h; return {}; }, resizeCanvas(w, h) { W = w; H = h; }, pixelDensity: noop, frameRate: noop, noLoop: noop, loop: noop, background: noop, clear: noop, noCursor: noop, cursor: noop, smooth: noop, noSmooth: noop, setAttributes: noop, ortho: noop, perspective: noop, camera: noop, orbitControl: noop,
    lights: noop, ambientLight: noop, directionalLight: noop, pointLight: noop, spotLight: noop, noLights: noop, lightFalloff: noop, shininess: noop, stroke: noop, noStroke: noop, strokeWeight: noop, texture: noop, textureMode: noop, textureWrap: noop, shader: noop, resetShader: noop, blendMode: noop, noiseDetail: noop, curveDetail: noop, sphereDetail: noop, textFont: noop, textSize: noop, textAlign: noop, print: (...a) => logs.push(a.map(String).join(' ')), debugMode: noop, loadImage: nul, loadFont: nul, createGraphics: () => G, saveCanvas: noop, save: noop, saveFrames: noop,
    line: noop, point: noop, rect: noop, ellipse: noop, circle: noop, arc: noop, triangle: noop, quad: noop, text: noop, image: noop, bezier: noop, curve: noop,
    get width() { return W; }, get height() { return H; }, get frameCount() { return frameCount; }, get windowWidth() { return W; }, get windowHeight() { return H; }, get mouseX() { return 0; }, get mouseY() { return 0; }, millis: () => frameCount * 16.7,
    angleMode(m) { angleDeg = m === 'degrees'; }, colorMode(m, a, b, c, d) { colorHSB = m === 'hsb'; cmax = [a ?? (colorHSB ? 360 : 255), b ?? (colorHSB ? 100 : a ?? 255), c ?? (colorHSB ? 100 : a ?? 255), d ?? 255]; if (a != null && b == null) cmax = [a, a, a, a]; },
    color: (...a) => ({ __hex: toHex(a) }), fill: (...a) => { doFill = true; fillC = toHex(a); }, noFill: () => { doFill = false; }, specularMaterial: (...a) => { if (a.length) fillC = toHex(a); }, ambientMaterial: (...a) => { if (a.length) fillC = toHex(a); }, emissiveMaterial: (...a) => { if (a.length) fillC = toHex(a); }, normalMaterial: noop, metalness: noop,
    red: c => parseInt((c.__hex || '#000').slice(1, 3), 16), green: c => parseInt((c.__hex || '#000').slice(3, 5), 16), blue: c => parseInt((c.__hex || '#000').slice(5, 7), 16), lerpColor: (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a.__hex), y = p(b.__hex); return { __hex: '#' + [0, 1, 2].map(i => hex2(x[i] + (y[i] - x[i]) * t)).join('') }; },
    push() { stack.push({ M: M.slice(), fillC, doFill, angleDeg }); }, pop() { const s = stack.pop(); if (s) { M = s.M; fillC = s.fillC; doFill = s.doFill; } },
    translate: (x = 0, y = 0, z = 0) => { M = matMul(M, matTranslate(x, y, z)); },
    rotateX(a) { M = matMul(M, matRotate('x', deg(a))); }, rotateY(a) { M = matMul(M, matRotate('y', deg(a))); }, rotateZ(a) { M = matMul(M, matRotate('z', deg(a))); },
    scale(x, y, z) { M = matMul(M, matScale(x, y ?? x, z ?? (y == null ? x : 1))); }, resetMatrix() { M = ident(); }, applyMatrix(...a) { const m = a.length === 1 ? a[0] : a; if (m.length === 16) M = matMul(M, m.slice()); },
    box(w = 50, h, d) { prim(yflip(S.box(w, h ?? w, d ?? h ?? w))); },
    sphere(r = 50, dx = 24, dy = 16) { prim(S.sphere(r, Math.max(8, Math.min(64, dx || 24)))); },
    ellipsoid(rx = 50, ry, rz, dx = 24) { prim(transformMesh(S.sphere(1, Math.max(8, Math.min(64, dx || 24))), matScale(rx, ry ?? rx, rz ?? ry ?? rx))); },
    cylinder(r = 50, h = 100, dx = 24) { prim(S.cylinder(r, h, Math.max(3, Math.min(96, dx || 24)))); },
    cone(r = 50, h = 100, dx = 24) { prim(yflip(S.cone(r, h, Math.max(3, Math.min(96, dx || 24))))); },
    torus(r = 50, tr = 10, dx = 24, dy = 16) { prim(S.torus(r, tr, Math.max(6, Math.min(96, dx || 24)), Math.max(4, Math.min(48, dy || 16)))); },
    plane(w = 50, h) { if (doFill) { const m = S.plane(w, h ?? w); meshTris(m); meshTris(flipMesh(m)); } },
    beginShape(kind) { shape = { kind: kind || 'poly', v: [] }; }, vertex(x, y, z = 0) { if (shape) shape.v.push([x, y, z]); }, normal: noop, endShape(close) {
      if (!shape) return; const v = shape.v, f = [], k = shape.kind; shape = null; if (v.length < 3) return;
      if (k === 'triangles') for (let i = 0; i + 2 < v.length; i += 3) f.push([i, i + 1, i + 2]);
      else if (k === 'strip') for (let i = 0; i + 2 < v.length; i++) f.push(i % 2 ? [i + 1, i, i + 2] : [i, i + 1, i + 2]);
      else if (k === 'quads') for (let i = 0; i + 3 < v.length; i += 4) f.push([i, i + 1, i + 2], [i, i + 2, i + 3]);
      else if (k === 'quadstrip') for (let i = 0; i + 3 < v.length; i += 2) f.push([i, i + 1, i + 3], [i, i + 3, i + 2]);
      else for (let i = 1; i + 1 < v.length; i++) f.push([0, i, i + 1]);   // fan, also what a plain polygon becomes (convex shapes only)
      if (doFill) emit(v, f);
    },
    buildGeometry(cb) { recStack.push(rec); const savedM = M; rec = { tris: [] }; M = ident(); try { cb(); } finally { M = savedM; } const g = geoOf(rec.tris); rec = recStack.pop(); return g; },
    freeGeometry: noop,
    model(g) { if (!g || !g.vertices) return; if (doFill) emit(g.vertices.map(v => [v.x, v.y, v.z]), g.faces); },
    buildModel(script, opts = {}) {   // run a pipe script and get its geometry back as a p5.Geometry in sketch units (pixels, Y down); the same call exists in Lab
      const r = (o.buildModel || ((s, oo) => evaluate(s, oo)))(String(script), { meshes: o.meshes }); if (!r.ok) { const e = r.errors[0]; throw new Error(`buildModel: line ${e.line}: ${e.message}${e.hint ? ' ' + e.hint : ''}`); }
      const list = fromResult(r, { unit: opts.unit }), g = new Geometry(); for (const p of list) { const base = g.vertices.length; for (let i = 0; i < p.positions.length; i += 3) g.vertices.push(new Vec(p.positions[i], p.positions[i + 1], p.positions[i + 2])); for (let i = 0; i < p.indices.length; i += 3) g.faces.push([p.indices[i] + base, p.indices[i + 1] + base, p.indices[i + 2] + base]); } return g;
    },
    publishMesh(name, geometry, opts) { if (typeof name !== 'string') { opts = geometry; geometry = name; name = (opts && opts.name) || 'sketch'; } published.push(toPayload(geometry, { name, color: opts && opts.color != null ? opts.color : (opts && opts.fill) || undefined, unit: opts && opts.unit })); },
    // maths and randomness
    sin: x => Math.sin(A(x)), cos: x => Math.cos(A(x)), tan: x => Math.tan(A(x)), asin: x => back(Math.asin(x)), acos: x => back(Math.acos(x)), atan: x => back(Math.atan(x)), atan2: (y, x) => back(Math.atan2(y, x)), radians: d => d * Math.PI / 180, degrees: r => r * 180 / Math.PI,
    sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, pow: Math.pow, exp: Math.exp, log: Math.log, sq: x => x * x, fract: x => x - Math.floor(x), min: Math.min, max: Math.max,
    constrain: (x, a, b) => Math.max(a, Math.min(b, x)), lerp: (a, b, t) => a + (b - a) * t, map: (v, a, b, c, d, w) => { const t = (v - a) / (b - a) * (d - c) + c; return w ? Math.max(Math.min(c, d), Math.min(Math.max(c, d), t)) : t; }, norm: (v, a, b) => (v - a) / (b - a),
    dist: (...a) => a.length === 4 ? Math.hypot(a[2] - a[0], a[3] - a[1]) : Math.hypot(a[3] - a[0], a[4] - a[1], a[5] - a[2]), mag: (...a) => Math.hypot(...a),
    randomSeed(s) { seedV = s; R = rng(s); }, random(a, b) { if (Array.isArray(a)) return a[Math.floor(R() * a.length)]; if (a == null) return R(); if (b == null) return R() * a; return a + R() * (b - a); },
    randomGaussian(m = 0, sd = 1) { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return m + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); },
    noiseSeed(s) { noiseSeedV = s; }, noise: (x, y = 0, z = 0) => noise3(x, y, z, noiseSeedV),
    createVector: (x, y, z) => new Vec(x, y, z), shuffle: a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    console: { log: (...a) => logs.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')), warn: (...a) => logs.push('warn: ' + a.join(' ')), error: (...a) => logs.push('error: ' + a.join(' ')) },
    params: o.params || {}, Math, JSON, Array, Object, Number, String, Boolean, Set, Map, Float32Array, Float64Array, Uint32Array, Uint16Array, parseFloat, parseInt, isFinite, isNaN,
  };
  function deg(a) { return angleDeg ? a : a * 180 / Math.PI; }
  G.rotate = (a, ax) => { M = matMul(M, matRotateAround(ax ? (ax instanceof Vec ? ax.array() : ax) : [0, 0, 1], deg(a))); };
  let fns = {}, error = null;
  try {
    // the sketch sees G's names as globals. Live values (width, frameCount) are getters, so they stay current.
    const scope = Object.create(null); for (const n of Object.keys(G)) { const d = Object.getOwnPropertyDescriptor(G, n); Object.defineProperty(scope, n, d.get ? { get: d.get.bind(G), enumerable: true } : { value: d.value, writable: true, enumerable: true }); }
    const tail = '\n;({ setup: typeof setup === "function" ? setup : null, draw: typeof draw === "function" ? draw : null })';
    const run = o.runner || ((c, sc) => new Function('__scope', 'with (__scope) {\nreturn eval(' + JSON.stringify(c) + ');}')(sc));
    fns = run(code + tail, scope) || {};
    const call = o.invoke || (fn => fn());   // the CLI passes a hook that runs each call under a time limit
    if (fns.setup) call(fns.setup);
    if (fns.draw) for (let f = 0; f < frames; f++) { frameCount = f + 1; if (f > 0) { rec = { tris: [] }; M = ident(); stack.length = 0; } call(fns.draw); }
  } catch (e) { error = e; }
  let payloads = published.slice();
  if (!payloads.length && rec.tris.length) {   // nothing was published: whatever the sketch drew becomes the model, one part per colour
    const by = new Map(); for (const t of rec.tris) { if (!by.has(t.col)) by.set(t.col, []); by.get(t.col).push(t); }
    let i = 0; for (const [col, tris] of by) { const g = geoOf(tris); if (g.faces.length) payloads.push(toPayload(g, { name: by.size === 1 ? 'sketch' : 'sketch_' + (++i), color: col })); }
  }
  return { ok: !error, error: error && { message: String(error.message || error), line: errorLine(error) }, payloads, logs, seed: seedV, hasSetup: !!fns.setup, hasDraw: !!fns.draw };
}
function errorLine(e) { const m = /sketch\.js:(\d+):\d+/.exec(String(e && e.stack)); return m ? +m[1] : 0; }
export { P5_UNIT, safeName };
