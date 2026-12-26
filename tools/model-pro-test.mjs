// The bigger modelling tools, materials with a surface, textured GLB, the lit preview and the command line. Run: node --test tools/model-pro-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { evaluate } from '../src/model/eval.js';
import { analyze } from '../src/model/geom.js';
import { lettering, GLYPHS } from '../src/model/solids.js';
import { LOOKS, PATTERNS, bake, sample } from '../src/model/surfaces.js';
import { toGLB, renderGeometry } from '../src/model/export.js';
import { photo, photoSheet } from '../src/model/photo.js';
import { review } from '../src/model/review.js';

const run = s => { const r = evaluate(s, { lint: false }); assert.ok(r.ok, r.errors.map(e => `${e.line}: ${e.message} ${e.hint}`).join('\n')); return r; };
const one = s => { const r = run(s), m = r.parts.at(-1).mesh, a = analyze(m); assert.ok(a.watertight, s + ' is not closed: ' + a.boundaryEdges + '/' + a.nonManifoldEdges); assert.ok(a.volume > 0, s + ' is inside out'); return { ...a, size: r.parts.at(-1).bbox.size, bbox: r.parts.at(-1).bbox, mat: r.materials[m.mat[0]], r }; };
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what || ''} ${a} should be ${b} ± ${tol}`);
const no = (s, re) => { const r = evaluate(s, { lint: false }); assert.equal(r.ok, false, s); assert.match(r.errors[0].message + ' ' + r.errors[0].hint, re); };

test('every letter is a closed solid at light, normal, heavy and block weights', () => {
  for (const ch of GLYPHS) for (const o of [{ weight: 0.06 }, {}, { weight: 0.26 }, { style: 'block' }]) { const a = analyze(lettering(ch, 1, 0.2, o)); assert.ok(a.watertight && a.volume > 0, `${ch} ${JSON.stringify(o)}`); }
});
test('shapes have the size and volume the maths says', () => {
  near(one('a = rbox(1, 0.5, 0.3, 0.1, 10)').volume, 0.8 * 0.3 * 0.1 + 2 * 0.1 * (0.8 * 0.3 + 0.8 * 0.1 + 0.3 * 0.1) + Math.PI * 0.01 * (0.8 + 0.3 + 0.1) + 4 / 3 * Math.PI * 0.001, 6e-4, 'rounded box');
  near(one('a = tube(0.5, 1, 0.1, 96)').volume, Math.PI * (0.25 - 0.16), 2e-3, 'tube'); near(one('a = wedge(1, 1, 1)').volume, 0.5, 1e-9, 'wedge');
  near(one('a = capsule(0.2, 1, 64)').volume, Math.PI * 0.04 * 0.6 + 4 / 3 * Math.PI * 0.008, 1.5e-3, 'capsule'); near(one('a = svg_solid("M0 0H10V10H0Z M3 3V7H7V3Z", 1, 1)').volume, 0.84, 1e-9, 'a path with a hole');
  near(one('a = hull(sphere(0.5, 32), sphere(0.5, 32) | move(1, 0, 0))').size[0], 2, 1e-6, 'hull'); near(one('a = blob([[0, 0, 0, 0.5]])').volume, Math.PI / 6, 3e-3, 'blob'); near(one('a = box(1) | offset(0.1)').volume, 1.698, 0.01, 'offset');
});
test('soft joins, threads, springs, lattices, terrain and copies on a surface', () => {
  const hard = one('a = sphere(0.5) | union(sphere(0.5) | move(0.7, 0, 0))').volume, soft = one('a = sphere(0.5) | blend(sphere(0.5) | move(0.7, 0, 0), 0.2)'); assert.ok(soft.volume > hard * 1.005 && soft.components === 1);
  one('a = box(1) | blend_cut(cyl(0.25, 2), 0.1)'); one('a = blend_all(0.1, sphere(0.3), sphere(0.2) | move(0.35, 0, 0), sphere(0.15) | move(0, 0.35, 0))');
  one('a = thread(0.1, 0.5, 0.05)'); one('a = cyl(0.2, 0.2, 6) | cut(thread(0.11, 0.5, 0.04))'); one('a = knurl(0.2, 0.3, 24, 0.015)'); one('a = spring(0.2, 0.02, 0.6, 6)');
  one('fn g(x, y, z) = abs(sin(x*360)*cos(y*360) + sin(y*360)*cos(z*360) + sin(z*360)*cos(x*360)) - 0.4\na = implicit(g, 1, 1, 1, 0.05)');
  const t = one('fn h(x, z) = noise(x, z) * 0.4\na = terrain(h, 4, 3, 30, 20)'); near(t.size[0], 4, 1e-9); one('fn d(u, v) = [cos(u*360)*(1+0.3*cos(v*360)), 0.3*sin(v*360), sin(u*360)*(1+0.3*cos(v*360))]\na = surface(d, 40, 16, true, true)');
  assert.equal(one('a = box(0.05) | scatter_on(sphere(0.5), 30, 3)').components, 30); one('a = box(1) | wire(0.03)');
  const up = one('a = box(0.02) | scatter_on(box(1), 20, up=0.9)'); assert.ok(up.bbox.min[1] > 0.4, 'up= keeps to the top');
});
test('simplify keeps the shape and hits the count; deform and relax move points', () => {
  const a = one('a = sphere(0.5, 64) | simplify(500)'); assert.ok(a.triangles <= 500); near(a.size[1], 1, 0.02); near(one('a = sphere(0.5, 64) | relax(5)').size[0], 1, 0.02);
  near(one('fn lift(x, y, z) = [x, y + 2, z]\na = box(1) | deform(lift)').bbox.min[1], 1.5, 1e-9); assert.ok(run('a = box(1) | simplify(0.5)').parts[0].mesh.idx.length / 3 >= 4);
});
test('functions of several lines, if, comparisons and lists', () => {
  assert.equal(one('fn post(p)\n  x = get(p, 0)\n  y = if(x > 0 and not (x == 2), 1, 3)\n  box(0.1, y, 0.1) | move(x, 0, 0)\nend\na = join(map([[1, 0], [2, 0], [-1, 0]], post))').components, 3);
  near(one('a = box(if(1 <= 1, 2, 5), if(3 != 3, 9, 1), 1)').size[0], 2, 1e-9); near(one('and = 2\na = box(and)').size[0], 2, 1e-9);
  no('fn f(x)\n  y = box(x)\nend\na = f(1)', /last line/); no('fn f(x)\n  box(x)\na = f(1)', /missing its "end"|last line/); no('a = box(if(1 > 2, 1))', /third value/); no('a = box(1)\nb = if(a > 1, a, a)', /compares numbers/);
  assert.deepEqual(run('a = box(1)\nfn f(q) = box(q)\nb = f(2)').parts.map(p => p.name), ['a', 'b']);
});
test('a library look needs only its name; colour, pattern and units can be changed', () => {
  for (const n of Object.keys(LOOKS)) { const m = one(`a = box(1) | mat("${n}")`).mat; assert.equal(m.name, n); assert.equal(!!m.pattern, !!LOOKS[n][4]?.pattern); }
  const l = one('a = box(1) | mat("seat", "#224466", look="leather")').mat; assert.equal(l.pattern.kind, 'leather'); assert.ok(l.color[2] > l.color[0] && l.pattern.color2[2] > l.pattern.color2[0]);
  near(one('units("mm")\na = box(100) | mat("w", "#ddd", pattern="brick", scale=300, bump=2)').mat.pattern.scale, 0.3, 1e-9); near(one('units("mm")\na = box(100) | mat("w", "#ddd", pattern="brick", scale=300, bump=2)').mat.pattern.bump, 0.002, 1e-9);
  assert.equal(one('a = box(1) | mat("steel", "#112233")').mat.metallic, 0, 'a name with its own colour is still only a name'); no('a = box(1) | mat("woodish thing")', /needs a colour/); no('a = box(1) | mat("x", "#fff", pattern="brik")', /no pattern/); no('a = box(1) | mat("x", "#fff", look="oakk")', /no look/);
  const c = run('a = box(1) | mat("oak") | cut(cyl(0.2, 2))'); assert.deepEqual([...new Set(c.parts[0].mesh.mat)].length, 1, 'a plain cutter keeps the body material'); assert.equal(new Set(run('a = box(1) | mat("oak") | cut(cyl(0.2, 2) | mat("steel"))').parts[0].mesh.mat).size, 2);
});
test('patterns tile without a seam and bake to sensible maps', () => {
  for (const k of Object.keys(PATTERNS)) { for (let i = 0; i < 40; i++) { const v = i / 40 + 0.0131, a = sample(k, 0, v), b = sample(k, 1, v), c = sample(k, v, 0), d = sample(k, v, 1); near(a.k, b.k, 1e-9, k); near(c.s, d.s, 1e-9, k); for (const x of Object.values(a)) assert.ok(Number.isFinite(x), k); } }
  const m = run('a = box(1) | mat("brick")').materials[1], b = bake(m, 64); assert.equal(b.color.length, 64 * 64 * 3); let z = 0; for (let i = 2; i < b.normal.length; i += 3) z += b.normal[i]; assert.ok(z / 4096 > 160 && z / 4096 < 255);
});
const glb = b => { const dv = new DataView(b.buffer, b.byteOffset), n = dv.getUint32(12, true); return JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))); };
test('GLB carries textures, coordinates, extensions, LODs and collision hulls', () => {
  const r = run('a = box(1) | mat("brick")\nb = sphere(0.4) | move(2, 0, 0) | mat("car paint")\nc = sphere(0.4) | move(4, 0, 0) | mat("glass")'), j = glb(toGLB(r, { deflate: b => zlib.deflateSync(b), textureSize: 64, lods: [0.5], collision: true }));
  assert.equal(j.images.length, 3); assert.ok(j.materials[0].pbrMetallicRoughness.baseColorTexture && j.materials[0].normalTexture); assert.ok(j.meshes[0].primitives[0].attributes.TEXCOORD_0 != null); assert.equal(j.meshes[1].primitives[0].attributes.TEXCOORD_0, undefined);
  assert.ok(['KHR_materials_clearcoat', 'KHR_materials_transmission', 'KHR_materials_ior'].every(x => j.extensionsUsed.includes(x))); assert.deepEqual(j.nodes.map(n => n.name).filter(n => /LOD|UCX/.test(n)).length, 6);
  for (const v of j.bufferViews) assert.equal(v.byteOffset % 4, 0); assert.equal(glb(toGLB(r, { textures: false })).images, undefined);
  const plain = glb(toGLB(run('a = box(1) | mat("x", "#ff0000")'))); assert.equal(plain.extensionsUsed, undefined); assert.equal(plain.images, undefined);
  const g = renderGeometry(r.parts[0].mesh, 38, { materials: r.materials, unit: 'm' }); assert.equal(g.uvs.length / 2, g.positions.length / 3); const us = [...g.uvs].filter((_, i) => i % 2 === 0); near(Math.max(...us) - Math.min(...us), 1 / 0.9, 1e-5, 'one metre is 1/0.9 of a brick repeat');
});
test('the preview frames the model, isolates, cuts open and can be transparent', () => {
  const r = run('a = box(1) | mat("plastic red") | cut(box(0.8))\nb = sphere(0.2) | mat("plastic blue")'), px = (s, x, y) => [...s.rgb.subarray((y * s.width + x) * 3, (y * s.width + x) * 3 + 3)], o = { width: 160, height: 120, view: 'front' };
  let c = px(photo(r, o), 80, 60); assert.ok(c[0] > c[2] * 1.5, 'the red box is in the middle: ' + c); c = px(photo(r, { ...o, section: ['z', 0.3, '+'] }), 80, 60); assert.ok(c[2] > c[0], 'cut open, the blue ball shows: ' + c);
  c = px(photo(r, { ...o, only: ['b'] }), 80, 60); assert.ok(c[2] > c[0] * 1.3); const t = photo(r, { ...o, transparent: true }); assert.equal(t.rgba[3], 0); assert.equal(t.rgba[(60 * 160 + 80) * 4 + 3], 255); assert.throws(() => photo(r, { only: ['zz'] }), /Parts: a, b/);
  const s = photoSheet(r, [{ view: 'hero' }, { view: 'top' }], { width: 320 }); assert.deepEqual([...s.png.slice(1, 4)], [80, 78, 71]); for (const mode of ['clay', 'parts', 'normal', 'wire']) photo(r, { ...o, mode, labels: true });
});
test('review names what is unfinished and is quiet about finished work', () => {
  const bad = review(run('a = box(1)')); assert.ok(bad.score < 75); assert.ok(bad.notes.some(n => n.code === 'NO_MATERIAL') && bad.notes.some(n => n.code === 'RAZOR_EDGES') && bad.notes.every(n => n.try));
  assert.ok(review(run('a = rbox(1, 1, 1, 0.04) | move(0, 0.5, 0) | mat("oak")\nb = cyl(0.02, 0.02) | move(0, 1.01, 0) | mat("brass")\nc = rbox(0.3, 0.02, 0.3, 0.005) | move(0, 1.01, 0.3) | mat("rubber")\nd = text3d("A", 0.05, 0.01) | move(0, 0.5, 0.505) | mat("steel")')).score >= 90);
});
test('the command line: new, build, view, review, measure, diff, find', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'n0-model-')), cli = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL('./model.mjs', import.meta.url)), ...a], { cwd: dir, encoding: 'utf8' }), ok = (...a) => { const r = cli(...a); assert.equal(r.status, 0, a.join(' ') + '\n' + r.stderr + r.stdout); return r.stdout; };
  try {
    assert.match(ok('help'), /the loop/); assert.match(ok(), /the loop/); assert.match(ok('guide'), /METHOD/); ok('new', 'a.pipe'); assert.equal(cli('new', 'a.pipe').status, 1, 'never replaces a file');
    const b = JSON.parse(ok('build', 'a.pipe', '--out', 'a.glb', '--out', 'a.stl', '--json', '--strict')); assert.ok(b.ok && b.review.score >= 80, 'the starter is a good example: ' + JSON.stringify(b.review.notes)); assert.ok(fs.statSync(path.join(dir, 'a.glb')).size > 1000 && fs.existsSync(path.join(dir, 'a.stl')));
    ok('view', 'a.pipe', '--out', 'a.png', '--size', '200x150', '--section', 'x=0', '--labels'); assert.ok(fs.existsSync(path.join(dir, 'a.png'))); ok('view', 'a.pipe', '--only', 'shelf', '--transparent', '--size', '200'); assert.match(ok('measure', 'a.pipe', 'body', 'shelf'), /overlap|touch|gap/); assert.match(ok('review', 'a.pipe'), /\/100/);
    fs.writeFileSync(path.join(dir, 'b.pipe'), fs.readFileSync(path.join(dir, 'a.pipe'), 'utf8').replace('w = 0.6', 'w = 0.7')); assert.match(ok('diff', 'a.pipe', 'b.pipe'), /~ body/); assert.match(ok('fn', 'fillet'), /blend\(/); assert.match(ok('looks', 'steel'), /brushed steel/); assert.ok(JSON.parse(ok('tools', '--json')).operations.length > 110);
    const e = cli('build', '-'); void e; fs.writeFileSync(path.join(dir, 'bad.pipe'), 'a = bx(1)'); const x = cli('build', 'bad.pipe'); assert.equal(x.status, 1); assert.match(x.stderr, /Did you mean "box"/); assert.equal(cli('view', 'a.pipe', '--wat', '1').status, 1);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('tap-to-build: every button writes a script that builds', async () => {
  const Q = await import('../src/model/quick.js');
  for (const k of [0.05, 1, 40]) for (const s of Object.keys(Q.SHAPES)) { const r = Q.addShape('', s, k), e = evaluate(r.src); assert.ok(e.ok, `${s} at ${k}: ${e.errors.map(x => x.message)}`); assert.deepEqual(Q.partsIn(r.src, [r.name]), [r.name]); const b = e.parts[0].bbox, big = Math.max(...b.max.map((v, i) => v - b.min[i])); assert.ok(big > k * 0.7 && big < k * 1.5, `${s} at ${k} is ${big} across`); }
  const src = 'w = 1\nbody = box(w, w, w)   # the body\n  | mat("oak")\nfn leg(a)\n  body = box(a)\n  body\nend\nother = cyl(0.2,\n  1)\n';
  for (const k of [0.05, 1, 40]) for (const s of Object.keys(Q.ACTIONS)) { const t = Q.addStep(src.replace('w = 1', 'w = ' + k), 'body', Q.ACTIONS[s](k)), e = evaluate(t); assert.ok(e.ok, `${s} at ${k}: ${e.errors.map(x => x.message)}`); }
  assert.equal(Q.addStep(src, 'other', 'ground()').split('\n')[9], '  | ground()'); assert.equal(Q.addStep(src, 'nope', 'ground()'), null);
});

test('refine(even=false) stays closed, keeps the volume and is far lighter', () => {
  const v = 'a = revolve(spline([[0.22, 0], [0.36, 0.3], [0.14, 0.75], [0.22, 1]], 8), 64, smooth=6)', at = s => { const e = evaluate(s); assert.ok(e.ok, e.errors[0]?.message); return e.parts[0].mesh; };
  const base = analyze(at(v)), full = at(v + ' | refine(0.08)'), light = at(v + ' | refine(0.08, even=false)'), l = analyze(light); assert.ok(l.watertight); assert.ok(Math.abs(l.volume - base.volume) < 1e-6); assert.ok(light.idx.length * 3 < full.idx.length);
  for (let i = 0; i < light.idx.length; i += 3) for (let k = 0; k < 3; k++) { const p = light.idx[i + k] * 3, q = light.idx[i + (k + 1) % 3] * 3; assert.ok(Math.hypot(light.pos[p] - light.pos[q], light.pos[p + 1] - light.pos[q + 1], light.pos[p + 2] - light.pos[q + 2]) <= 0.0801); }
});
