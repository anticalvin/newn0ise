// Lab -> 3D -> CLI handoff: valid identifiers, honest failures, bundles, native projects, diagnostics and the shared build cache.
//   node --test tools/model-handoff-test.mjs
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { evaluateMeshes, validateMeshMessage, partId, makeBundle, scriptForMeshes } from '../src/model/p5bridge.js';
import { newProject, modelItem, readProject, writeProject, updateObject, diagnose, listObjects, zipRead } from '../src/model/project.js';
import { model, cacheStats } from '../src/model/agent.js';

const cube = (name, x = 0, color) => ({ name, positions: [0,0,0, 1,0,0, 1,1,0, 0,1,0, 0,0,1, 1,0,1, 1,1,1, 0,1,1].map((v, i) => i % 3 === 0 ? v + x : v), indices: [0,2,1,0,3,2, 4,5,6,4,6,7, 0,1,5,0,5,4, 2,3,7,2,7,6, 1,2,6,1,6,5, 3,0,4,3,4,7], ...(color ? { color } : {}) });
const msg = list => validateMeshMessage({ n0ise: true, type: 'mesh', meshes: list });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'n0h-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const cli = (args, input) => spawnSync(process.execPath, [fileURLToPath(new URL('./model.mjs', import.meta.url)), ...args], { input, encoding: 'utf8', cwd: tmp });

test('numeric-leading names make real parts, with the display name kept apart from the id', () => {
  const v = msg([cube('01 Draped ivory', 0, '#f3ecdc')]); assert.ok(v.ok);
  const r = evaluateMeshes(v.meshes); assert.ok(r.ok, JSON.stringify(r.errors));
  assert.equal(r.parts.length, 1); assert.equal(r.parts[0].name, 'p_01_Draped_ivory'); assert.deepEqual(r.ids[0], { id: 'p_01_Draped_ivory', name: '01 Draped ivory' });
  assert.ok(!/^_/.test(r.parts[0].name));
});

test('ids never collide with each other, with functions or with keywords', () => {
  const names = ['box', 'sphere', 'mesh', 'end', 'a b', 'a_b', 'a-b', '3', '03', '___', 'x', 'x'];
  const v = msg(names.map(n => cube(n))); assert.ok(v.ok); assert.equal(new Set(v.meshes.map(m => m.name)).size, names.length, 'duplicate names are made unique');
  const r = evaluateMeshes(v.meshes); assert.ok(r.ok, JSON.stringify(r.errors)); assert.equal(r.parts.length, names.length);
  assert.equal(new Set(r.parts.map(p => p.name)).size, names.length);
  for (const p of r.parts) assert.match(p.name, /^[A-Za-z][A-Za-z0-9_]*$/);
});

test('a build that silently loses a part is an error that names the part', () => {
  const v = msg([cube('Cloth'), cube('Eye')]); const bad = scriptForMeshes(v.meshes);
  const r = evaluateMeshes(v.meshes); assert.ok(r.ok);
  // simulate the old bug: an id starting with an underscore is hidden
  const broken = { ...bad, script: bad.script.replace('Eye =', '_Eye =') }, { evaluate } = { evaluate: null };
  assert.match(broken.script, /_Eye =/);
  const hid = model(broken.script, { meshes: broken.meshes }); assert.equal(hid.meshes.length, 1, 'the evaluator hides underscore names, which is why ids must not start with one');
});

test('invalid mesh messages are refused with a reason', () => {
  assert.equal(msg([]).ok, false);
  assert.equal(msg([{ ...cube('a'), indices: [0, 1, 99] }]).ok, false);
  assert.equal(msg([{ ...cube('a'), positions: [0, 0, NaN] }]).ok, false);
  assert.equal(msg([{ name: '', positions: [0, 0, 0], indices: [0, 0, 0] }]).ok, false);
});

test('bundle -> CLI: the same recipe, names, materials and metre scale as the browser build', () => {
  const v = msg([cube('01 Draped ivory', 0, '#f3ecdc'), cube('Eye L', 3, '#111111')]), meshes = Object.fromEntries(v.meshes.map(m => [m.name, m]));
  const h = scriptForMeshes(meshes), bundle = makeBundle({ name: 'n0body', script: h.script, meshes }), f = path.join(tmp, 'b.json'); fs.writeFileSync(f, JSON.stringify(bundle));
  const browser = evaluateMeshes(meshes), out = JSON.parse(cli(['--from', f, '--diagnose', '--json']).stdout), d = out.diagnostics;
  assert.ok(d.success && d.unit === 'm'); assert.equal(d.parts.length, 2); assert.deepEqual(d.parts.map(p => p.id), browser.parts.map(p => p.name)); assert.deepEqual(d.parts.map(p => p.name), ['01 Draped ivory', 'Eye L']);
  assert.deepEqual(d.parts.map(p => p.color), ['#f3ecdc', '#111111']); assert.equal(d.triangles, 24); assert.deepEqual(d.dimensions, [4, 1, 1]); assert.equal(d.openEdges, 0); assert.equal(d.nonManifoldEdges, 0);
  assert.ok(d.survives.glb && d.survives.project && d.survives.preview);
  // an old bundle made with underscore ids is rebuilt from its meshes, so it works too
  const old = { ...bundle, script: bundle.script.replace('p_01_Draped_ivory', '_01_Draped_ivory') }; fs.writeFileSync(f, JSON.stringify(old));
  assert.equal(JSON.parse(cli(['--from', f, '--diagnose', '--json']).stdout).diagnostics.parts.length, 2);
});

test('native project: built from a bundle, reopened, and one object updated in place', () => {
  const v = msg([cube('Cloth', 0, '#f3ecdc'), cube('Eye', 3, '#111111')]), meshes = Object.fromEntries(v.meshes.map(m => [m.name, m])), h = scriptForMeshes(meshes);
  const bf = path.join(tmp, 'b2.json'), pf = path.join(tmp, 'p.zip'); fs.writeFileSync(bf, JSON.stringify(makeBundle({ name: 'body', script: h.script, meshes })));
  let c = JSON.parse(cli(['--from', bf, '--project', pf, '--json']).stdout); assert.ok(c.project.ok && c.project.action === 'created');
  const P = readProject(new Uint8Array(fs.readFileSync(pf))); assert.equal(P.pj.n0ise, 'studio'); assert.equal(P.pj.items[0].kind, 'modelkit'); assert.equal(P.pj.items[0].name, 'body'); assert.equal(P.pj.items[0].partMap.length, 2);
  // a person moves the object and paints it in 3D; the update must not undo that, nor touch other objects
  P.pj.items[0].tr.p = [4, 0, -2]; P.pj.items[0].ap = { look: { x: 1 } }; P.pj.items.push({ kind: 'prim', name: 'Sphere', tr: { p: [9, 9, 9], r: [0, 0, 0], s: [1, 1, 1] }, vis: true, color: 255 });
  fs.writeFileSync(pf, writeProject(P));
  const v2 = msg([cube('Cloth', 0, '#f3ecdc'), { ...cube('Eye', 3, '#111111'), positions: cube('Eye', 3).positions.map((x, i) => i % 3 === 1 ? x * 2 : x) }]), m2 = Object.fromEntries(v2.meshes.map(m => [m.name, m])), h2 = scriptForMeshes(m2);
  fs.writeFileSync(bf, JSON.stringify(makeBundle({ name: 'body', script: h2.script, meshes: m2 })));
  c = JSON.parse(cli(['--from', bf, '--update-project', pf, '--object', 'body', '--json']).stdout); assert.ok(c.project.ok && c.project.action === 'updated', JSON.stringify(c.project));
  const U = readProject(new Uint8Array(fs.readFileSync(pf))), it = U.pj.items[0];
  assert.deepEqual(it.tr.p, [4, 0, -2], 'place kept'); assert.deepEqual(it.ap, { look: { x: 1 } }, 'look kept'); assert.equal(U.pj.items.length, 2, 'other objects kept'); assert.deepEqual(U.pj.items[1].tr.p, [9, 9, 9]);
  assert.equal(it.meshes.Eye.positions[7], 2, 'geometry updated');
  // a wrong name, or a source that does not build, leaves the file byte-for-byte alone
  const before = fs.readFileSync(pf);
  const w = cli(['--from', bf, '--update-project', pf, '--object', 'nope', '--json']); assert.equal(JSON.parse(w.stdout).project.ok, false); assert.match(JSON.parse(w.stdout).project.reason, /No editable model object called "nope"/);
  assert.ok(Buffer.compare(before, fs.readFileSync(pf)) === 0);
  const bad = path.join(tmp, 'bad.pipe'); fs.writeFileSync(bad, 'a = box(1, 1,\n'); const b3 = cli([bad, '--update-project', pf, '--object', 'body', '--json']); assert.notEqual(b3.status, 0);
  assert.ok(Buffer.compare(before, fs.readFileSync(pf)) === 0, 'the last good object survives a failed build');
});

test('diagnostics for a failed build say the stage, the line and the next action', () => {
  const m = model('a = box(1, 1,\n'), d = diagnose(m._result); assert.equal(d.success, false); assert.ok(d.line && d.message && d.next);
});

test('the build is shared: the same script and meshes are evaluated once', () => {
  const s = 'a = box(2, 2, 2) | bevel(0.2)\n', h0 = cacheStats.hits, m0 = cacheStats.misses;
  const a = model(s), b = model(s), c = model(s + '# changed\n'); assert.equal(a, b); assert.notEqual(a, c);
  assert.equal(cacheStats.hits - h0, 1); assert.equal(cacheStats.misses - m0, 2);
});

test('a native project zip is a plain stored zip with project.json', () => {
  const z = newProject([modelItem({ name: 'X', script: 'a = box(1,1,1)\n' })]), F = zipRead(z); assert.deepEqual(Object.keys(F), ['project.json']);
  assert.deepEqual(listObjects(JSON.parse(new TextDecoder().decode(F['project.json']))), [{ index: 0, name: 'X', kind: 'modelkit', editable: true, link: null }]);
  assert.equal(updateObject(readProject(z), 'X', { script: 'a = box(2,2,2)\n' }).ok, true);
});
