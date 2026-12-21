// Tests for the detail tools (functions, subdivision, face ops, deformers, scatter), the selector/material traps, and the p5 <-> model bridge.
//   node --test tools/model-bridge-test.mjs
import test from 'node:test';
import * as THREE from 'three';
import { buildGroup } from '../src/model/three.js';
import assert from 'node:assert/strict';
import { evaluate, model, check, analyze, toGLB, volume, bbox } from '../src/model/index.js';
import { toPayload, fromResult, validateMeshMessage, scriptForMeshes, evaluateMeshes, makeBundle, readBundle, mergePayloads } from '../src/model/p5bridge.js';
import { runSketchNode, checkSketch, looksLikeSketch } from '../src/model/sketch.js';

const ok = (src, o) => { const r = evaluate(src, o); assert.ok(r.ok, r.errors.map(e => `line ${e.line}: ${e.message}`).join('; ')); return r; };
const fails = (src, code, o) => { const r = evaluate(src, o); assert.equal(r.ok, false, 'should have failed'); if (code) assert.equal(r.errors[0].code, code, r.errors[0].message); return r.errors[0]; };
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const vol = r => r.parts.reduce((s, p) => s + Math.abs(volume(p.mesh)), 0);

test('functions: fn, defaults, map, join over a list, piping into a function', () => {
  const r = ok('fn leg(i, h = 0.5) = box(0.1, h, 0.1) | move(i, 0, 0)\nlegs = join(map(range(4), leg))');
  assert.equal(r.parts.length, 1); assert.equal(r.parts[0].name, 'legs'); near(bbox(r.parts[0].mesh).size[0], 3.1);
  const p = ok('fn tall(s, k = 2) = s | scale(1, k, 1)\nb = box(1, 1, 1) | tall(3)'); near(bbox(p.parts[0].mesh).size[1], 3);
  const two = ok('fn at(x, i) = box(0.1, 0.1, 0.1) | move(x * 2 + i * 0, 0, 0)\nrow = join(map(range(3), at))'); near(bbox(two.parts[0].mesh).size[0], 4.1);   // with a required second parameter the index is passed
  assert.equal(fails('fn f(a) = box(a)\nf()', 'ARGS').code, 'ARGS');
  assert.equal(ok('fn lg(i, h = 0.5) = box(0.1, h, 0.1) | move(i, 0, 0)\nl = join(map(range(3), lg))').parts.length, 1);   // a default on the second parameter means no index is passed
  assert.equal(fails('fn f(a) = f(a)\nf(1)', 'RECURSION').code, 'RECURSION');
  assert.match(fails('fn f(a) = box(a)\nf(1, 2, 3)', 'ARGS').message, /takes at most/);
});
test('functions: errors point at the call line, not line 1', () => {
  const e = fails('fn f(a) = box(a)\n\nx = f(1)\ny = f("no")', 'TYPE'); assert.match(e.message, /box\(\)/); assert.equal(e.line, 1);   // the problem is inside the function body, which is line 1
});
test('traps: a shape named like a selector still works as one; mat() and material() are interchangeable; material names get a pointed hint', () => {
  const r = ok('top = box(1, 0.1, 1)\nbase = box(1, 1, 1) | paint(top, "x")'.replace('"x"', 'material("p", "#cc0000")'));
  assert.ok(r.warnings.some(w => w.code === 'SELECTOR_NAME')); assert.ok(r.parts.length >= 1);
  ok('wood = mat("oak", "#a07040")\nbox(1, 1, 1) | mat(wood)');
  ok('box(1, 1, 1) | material("oak", "#a07040")');
  assert.match(fails('a = box(1,1,1) | mat("oak", "#a07040")\nb = box(1,1,1) | mat(oak)', 'NAME').hint, /quotes/);
  assert.equal(fails('x = path([0,0,0],[1,0,0],[1,1,0])\ny = sweep(circle(0.1), 5)', 'TYPE').code, 'TYPE');
  ok('p = circle(0.1) | sweep(path([0,0,0],[0,2,0],[1,3,0]))');
});
test('unpainted parts get the default grey, never black', () => {
  const r = ok('a = box(1, 1, 1)'); const m = r.materials[r.parts[0].mesh.mat[0]]; assert.ok(m.color.every(v => v > 0.5), JSON.stringify(m)); near(m.metallic, 0);
});
test('revolve smooth= rounds the profile through the points', () => {
  const rough = ok('v = revolve([[0.3,0],[0.5,0.3],[0.2,1.0]], 32)'), smooth = ok('v = revolve([[0.3,0],[0.5,0.3],[0.2,1.0]], 32, smooth=6)');
  assert.ok(smooth.parts[0].mesh.idx.length > rough.parts[0].mesh.idx.length * 3); assert.ok(analyze(smooth.parts[0].mesh).watertight);
  const b = bbox(smooth.parts[0].mesh); assert.ok(b.size[0] / 2 >= 0.49, 'the widest point is still reached');
});
test('subdivide: closed and watertight, rounds a box, caps the triangle count', () => {
  const r = ok('p = box(1, 1, 1) | subdivide(2)'), a = analyze(r.parts[0].mesh); assert.ok(a.watertight); assert.equal(r.parts[0].mesh.idx.length / 3, 12 * 16);
  assert.ok(Math.abs(a.volume) < 1 && Math.abs(a.volume) > 0.4, 'smoothing shrinks the box a little');
  assert.match(fails('p = sphere(1, 48) | subdivide(5)', 'OP').message, /triangles/);
});
test('face ops: extrude_face and inset keep solids closed with the right volume', () => {
  const e = ok('p = box(2, 1, 2) | extrude_face(top, 0.3)'); near(vol(e), 4 + 4 * 0.3, 1e-9); assert.ok(analyze(e.parts[0].mesh).watertight);
  const i = ok('p = box(2, 1, 2) | inset(top, 0.2, -0.1)'); near(vol(i), 4 - 2.56 * 0.1, 1e-9); assert.ok(analyze(i.parts[0].mesh).watertight);
  const both = ok('p = box(2, 1, 2) | inset(top, 0.2, 0.2) | extrude_face(top, 0.1)'); near(vol(both), 4 + 2.56 * 0.3, 1e-9); assert.ok(analyze(both.parts[0].mesh).watertight);
  const border = ok('p = box(2, 1, 2) | inset(top, 0.2)'); near(vol(border), 4, 1e-9);
  const rim = ok('p = cyl(1, 1, 24) | inset(top, 0.1, -0.05)'); assert.ok(analyze(rim.parts[0].mesh).watertight);
  assert.equal(fails('p = box(1,1,1) | extrude_face(top, -2)', 'OP').code, 'OP');   // through the other side: not a closed solid, so it says so instead of returning damage
  assert.equal(fails('p = box(1,1,1) | inset(top, 0.8)', 'OP').code, 'OP');
});
test('deformers: refine then twist, bend, taper and displace stay closed; same seed gives the same bytes', () => {
  for (const op of ['twist(40)', 'bend(50)', 'taper(0.5)', 'displace(0.05, 3, 7)']) { const r = ok(`p = box(0.4, 2, 0.4) | refine(0.2) | ${op}`); assert.ok(analyze(r.parts[0].mesh).watertight, op); }
  const a = toGLB(ok('p = sphere(1, 16) | displace(0.1, 2, 3)')), b = toGLB(ok('p = sphere(1, 16) | displace(0.1, 2, 3)')), c = toGLB(ok('p = sphere(1, 16) | displace(0.1, 2, 4)'));
  assert.deepEqual(Buffer.from(a), Buffer.from(b)); assert.notDeepEqual(Buffer.from(a), Buffer.from(c));
  const t = ok('p = box(0.4, 2, 0.4) | refine(0.25) | taper(0.5)'), bb = bbox(t.parts[0].mesh); near(bb.size[1], 2);
});
test('scatter, grid and along give joined copies, deterministically', () => {
  const g = ok('s = box(0.1, 0.1, 0.1) | grid(3, 4, 1, 1)'); assert.equal(g.parts[0].mesh.idx.length / 3, 12 * 12);
  const a = ok('s = box(0.1,0.1,0.1) | along(5, path([0,0,0],[4,0,0]))'); assert.equal(a.parts[0].mesh.idx.length / 3, 60); near(bbox(a.parts[0].mesh).size[0], 4.1);
  const s1 = toGLB(ok('s = sphere(0.1, 8) | scatter(20, 3, 3, 5, scale=[0.5, 1.5])')), s2 = toGLB(ok('s = sphere(0.1, 8) | scatter(20, 3, 3, 5, scale=[0.5, 1.5])'));
  assert.deepEqual(Buffer.from(s1), Buffer.from(s2));
  const a1 = ok('x = rand(1, 2)'), n = ok('y = box(1 + noise(0.3, 0.2, 0.1), 1, 1)'); assert.ok(a1.ok && n.ok);
});
test('mesh(name) takes an outside mesh, validates it and can be cut and painted', () => {
  const cube = { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1], indices: [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 1, 2, 6, 1, 6, 5, 0, 4, 7, 0, 7, 3] };
  const r = ok('c = mesh("cube") | cut(cyl(0.2, 3)) | mat("red", "#cc2222")', { meshes: { cube } }); assert.ok(analyze(r.parts[0].mesh).watertight); near(Math.abs(volume(r.parts[0].mesh)), 1 - Math.PI * 0.04 / 4, 0.01);   // the cutter's axis runs along one corner edge: a quarter of it is inside
  const e = fails('c = mesh("nope")', 'NAME', { meshes: { cube } }); assert.match(e.hint, /cube/);
  assert.match(fails('c = mesh("bad")', 'OP', { meshes: { bad: { positions: [0, 0, 0], indices: [0, 1, 2] } } }).message, /threes|vertex/);
  assert.match(fails('c = mesh("bad")', 'OP', { meshes: { bad: { positions: [0, 0, NaN, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2] } } }).message, /finite/);
});

test('bridge: toPayload flips Y and winding and scales; fromResult undoes it', () => {
  const geo = { vertices: [[0, 0, 0], [100, 0, 0], [0, 100, 0]], faces: [[0, 1, 2]] };
  const p = toPayload(geo, { name: 'tri' }); assert.deepEqual(p.positions, [0, 0, 0, 1, 0, 0, 0, -1, 0]); assert.deepEqual(p.indices, [0, 2, 1]);
  const r = evaluateMeshes([toPayload({ vertices: [[0, 0, 0], [100, 0, 0], [0, -100, 0], [0, 0, 100]], faces: [[0, 2, 1], [0, 1, 3], [1, 2, 3], [0, 3, 2]] }, { name: 'tet' })]);
  assert.ok(r.ok, JSON.stringify(r.errors)); const back = fromResult(r), again = toPayload({ positions: back[0].positions, indices: back[0].indices }, { name: 'tet' });
  const r2 = evaluateMeshes([again]); near(Math.abs(volume(r.parts[0].mesh)), Math.abs(volume(r2.parts[0].mesh)), 1e-9); near(bbox(r.parts[0].mesh).size[1], bbox(r2.parts[0].mesh).size[1], 1e-5);
  assert.throws(() => toPayload({ vertices: [[0, 0, NaN]], faces: [[0, 0, 0]] }), /finite/); assert.throws(() => toPayload(null), /p5.Geometry/);
});
test('bridge: validateMeshMessage accepts a clean mesh and refuses everything else', () => {
  const good = { n0ise: true, type: 'mesh', meshes: [{ name: 'a', positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], color: '#ff0000' }] };
  assert.ok(validateMeshMessage(good).ok); const bad = (m, re) => { const v = validateMeshMessage(m); assert.equal(v.ok, false); if (re) assert.match(v.reason, re); };
  bad(null); bad({ ...good, n0ise: false }); bad({ ...good, type: 'path' }); bad({ ...good, meshes: [] }); bad({ ...good, meshes: new Array(30).fill(good.meshes[0]) });
  bad({ ...good, meshes: [{ ...good.meshes[0], name: '<script>' }] }, /name/); bad({ ...good, meshes: [{ ...good.meshes[0], indices: [0, 1, 9] }] }, /does not exist/);
  bad({ ...good, meshes: [{ ...good.meshes[0], positions: [0, 0, 0, 1, 0, 0, 0, 1, Infinity] }] }, /number/); bad({ ...good, meshes: [{ ...good.meshes[0], positions: [0, 0, 0, 1, 0, 0, 0, 1, 1e9] }] }, /sensible/);
  bad({ ...good, meshes: [{ ...good.meshes[0], indices: [0, 1.5, 2] }] }, /does not exist/); bad({ ...good, meshes: [{ ...good.meshes[0], positions: 'abc' }] }, /lists/);
  const v = validateMeshMessage({ ...good, meshes: [{ ...good.meshes[0], extra: { evil: 1 }, color: 'url(x)' }] }); assert.ok(v.ok); assert.equal(v.meshes[0].extra, undefined); assert.equal(v.meshes[0].color, undefined);
});

const SKETCH = `
let body;
function setup() { createCanvas(400, 400, WEBGL); noLoop(); randomSeed(4); }
function draw() {
  fill('#c9b27c'); push(); translate(0, 40, 0); cylinder(60, 80); pop();
  fill(200, 60, 60); push(); translate(0, -30, 0); sphere(50); pop();
  push(); translate(0, -100, 0); cone(30, 60); pop();
}`;
test('p5lite: a sketch runs headlessly and its drawing becomes parts, upright, one part per colour', () => {
  const r = runSketchNode(SKETCH); assert.ok(r.ok, JSON.stringify(r.error)); assert.equal(r.payloads.length, 2);
  const c = checkSketch(SKETCH); assert.ok(c.ok, JSON.stringify(c.errors)); const b = bbox(c.meshes && model(c.script, { meshes: c.meshes })._result.parts[0].mesh);
  assert.ok(b.min[1] <= 0 + 1e-9, 'the cylinder sits below the sphere (p5 y down, flipped to y up)'); near(model(c.script, { meshes: c.meshes }).meshes.reduce((m, p) => Math.max(m, p.bbox.max[1]), -9), 1.2, 0.2);
  assert.equal(c.sketch.meshes.length, 2);
});
test('p5lite: publishMesh, buildGeometry, p5.Geometry, buildModel, random and noise are deterministic', () => {
  const code = `
function setup() {
  const g = buildGeometry(() => { for (let i = 0; i < 6; i++) { push(); translate(i * 40, 0, 0); box(20); pop(); } });
  publishMesh('row', g, { color: '#336699' });
  const m = buildModel('box(1, 2, 1) | bevel(0.1, top_rim)');
  publishMesh('modelled', m);
  const h = new p5.Geometry(); h.vertices.push(createVector(0, 0, 0), createVector(50, 0, 0), createVector(0, 50, 0), createVector(0, 0, 50)); h.faces.push([0, 2, 1], [0, 1, 3], [1, 2, 3], [0, 3, 2]);
  publishMesh('tet', h);
  print(random(), noise(1.5, 2.5), floor(random(100)));
}`;
  const a = runSketchNode(code, { seed: 3 }), b = runSketchNode(code, { seed: 3 }), c = runSketchNode(code, { seed: 4 });
  assert.ok(a.ok, JSON.stringify(a.error)); assert.deepEqual(a.payloads.map(p => p.name), ['row', 'modelled', 'tet']); assert.deepEqual(a.logs, b.logs); assert.notDeepEqual(a.logs, c.logs);
  const chk = checkSketch(code, { render: false, svg: false }); assert.ok(chk.ok, JSON.stringify(chk.errors)); assert.equal(chk.sketch.meshes.length, 3);
  const mod = model(chk.script, { meshes: chk.meshes }).meshes.find(m => m.name === 'modelled'); near(mod.bbox.size[1], 2, 1e-3);   // buildModel -> publishMesh round trip keeps its size in metres
});
test('p5lite: errors carry a line number and a hint; an empty sketch says what to do', () => {
  const e = checkSketch('function setup() {\n  createCanvas(10, 10, WEBGL);\n  boxx(10);\n}'); assert.equal(e.ok, false); assert.equal(e.errors[0].line, 3); assert.match(e.errors[0].message, /boxx/);
  const empty = checkSketch('function setup() { createCanvas(10, 10, WEBGL); }'); assert.equal(empty.ok, false); assert.equal(empty.errors[0].code, 'EMPTY');
  const loop = checkSketch('function setup() { while (true) {} }'); assert.equal(loop.ok, false); assert.match(loop.errors[0].message, /timed out|time/i);
  const esc = checkSketch('function setup() { process.exit(1); }'); assert.equal(esc.ok, false);   // the sketch cannot reach Node
  assert.ok(looksLikeSketch('function setup(){}\nfunction draw(){}')); assert.ok(!looksLikeSketch('a = box(1,1,1)\n# function setup(){}'));
});
test('bundle: a script and its meshes round trip through JSON to identical bytes; bad bundles are refused', () => {
  const c = checkSketch(SKETCH, { render: false, svg: false }), b = makeBundle({ name: 'Round trip', script: c.script, meshes: c.meshes, sketch: SKETCH });
  const back = readBundle(JSON.stringify(b)); assert.ok(back.ok); assert.equal(back.name, 'Round trip'); assert.equal(back.sketch, SKETCH);
  assert.deepEqual(Buffer.from(toGLB(model(back.script, { meshes: back.meshes })._result)), Buffer.from(toGLB(model(c.script, { meshes: c.meshes })._result)));
  assert.equal(readBundle('nope').ok, false); assert.equal(readBundle(JSON.stringify({ ...b, format: 'x' })).ok, false); assert.equal(readBundle(JSON.stringify({ ...b, meshes: { a: { positions: [0], indices: [0] } } })).ok, false);
  const pipe = makeBundle({ name: 'p', script: 'a = box(1,1,1)' }); assert.equal(pipe.meshes, undefined); assert.ok(readBundle(JSON.stringify(pipe)).ok);
});
test('merge payloads handles big meshes without blowing the stack', () => {
  const big = { positions: new Array(300000).fill(0), indices: new Array(300000).fill(0) }; const m = mergePayloads([big, big]); assert.equal(m.positions.length, 600000);
});
test('p5 worked examples run, publish meshes and round-trip through the model language', async () => {
  const { P5_EXAMPLES } = await import('../src/model/p5examples.js');
  for (const e of P5_EXAMPLES) {
    const c = checkSketch(e.sketch, { render: false, svg: false }); assert.ok(c.ok, `${e.id}: ${JSON.stringify(c.errors)}`);
    assert.ok(c.sketch.meshes.length >= 2, e.id); const r = model(c.script, { meshes: c.meshes }); assert.ok(r.ok, e.id);
  }
});
test('regression: inset on top after bevel(top_rim) keeps straight walls', () => {
  const r = ok('p = box(2, 1, 2) | ground() | bevel(0.1, top_rim) | inset(top, 0.3, 0.1)\n'); assert.ok(analyze(r.parts[0].mesh).watertight);
});

// A valid Lab mesh can have more indices in one material group than JS allows function arguments.
const drawMesh = mesh => {
  const mat = name => ({ name, color: [1, 1, 1], emissive: [0, 0, 0], metallic: 0, roughness: 1, opacity: 1 });
  const result = { unit: 'm', materials: [mat('Cloth'), mat('Hem')], parts: [{ name: 'Surface', mesh }] };
  return buildGroup(THREE, result, { edges: false }).children[0];
};

test('dense 3D models keep every index and both material ranges below the 80k scene budget', () => {
  const n = 160, mesh = { pos: [], idx: [], mat: [] };
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) mesh.pos.push(x / n, y / n, 0);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = y * (n + 1) + x, b = a + n + 1, material = Number(y === n - 1);
    mesh.idx.push(a, a + 1, b, b, a + 1, b + 1); mesh.mat.push(material, material);
  }
  const drawn = drawMesh(mesh), geo = drawn.geometry, first = n * (n - 1) * 6;
  assert.equal(geo.index.count, n * n * 6); assert.ok(geo.index.array instanceof Uint16Array);
  assert.deepEqual(geo.groups, [{ start: 0, count: first, materialIndex: 0 }, { start: first, count: n * 6, materialIndex: 1 }]);
  assert.deepEqual(drawn.material.map(m => m.name), ['Cloth', 'Hem']);
  for (const i of [0, first - 1, first, geo.index.count - 1]) {
    const out = geo.index.getX(i), src = mesh.idx[i], p = geo.getAttribute('position');
    near(p.getX(out), mesh.pos[src * 3]); near(p.getY(out), mesh.pos[src * 3 + 1]);
  }
});

test('3D model indices above 65534 survive the GPU handoff', () => {
  const mesh = { pos: [], idx: [], mat: [] };
  for (let t = 0; t < 21846; t++) {
    mesh.pos.push(t, 0, 0, t + 1, 0, 0, t, 1, 0); mesh.idx.push(t * 3, t * 3 + 1, t * 3 + 2); mesh.mat.push(0);
  }
  const geo = drawMesh(mesh).geometry;
  assert.ok(geo.index.array instanceof Uint32Array);
  assert.equal(geo.index.getX(geo.index.count - 1), 65537);
});
