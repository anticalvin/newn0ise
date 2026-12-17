// Tests for assemblies: definitions, anchors, attach, instancing, the GLB node tree, and determinism.
//   node --test tools/model-assembly-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, model, toGLB, bbox, EXAMPLES } from '../src/model/index.js';
import { fromResult } from '../src/model/p5bridge.js';

const ok = (src, o) => { const r = evaluate(src, o); assert.ok(r.ok, r.errors.map(e => `line ${e.line}: ${e.message}`).join('; ')); return r; };
const fails = (src, code) => { const r = evaluate(src, {}); assert.equal(r.ok, false, 'should have failed'); if (code) assert.equal(r.errors[0].code, code, r.errors[0].message); return r.errors[0]; };
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const ctr = p => p.bbox.min.map((v, i) => (v + p.bbox.max[i]) / 2);
const part = (r, name) => { const p = r.parts.find(x => x.name === name); assert.ok(p, `no part ${name}: ${r.parts.map(x => x.name).join(', ')}`); return p; };
const glbJson = b => { const dv = new DataView(b.buffer, b.byteOffset); return JSON.parse(new TextDecoder().decode(b.slice(20, 20 + dv.getUint32(12, true)))); };

const CHAIR = `assembly chair(width = 0.4, leg = 0.04)
  seat = box(width, 0.04, width) | move(0, 0.45, 0)
  leg_fl = box(leg, 0.45, leg) | move(0.18, 0.225, 0.18)
  leg_fr = box(leg, 0.45, leg) | move(-0.18, 0.225, 0.18)
  anchor("base", [0, 0, 0])
  anchor("seat_top", seat, "top")
end
`;

test('assembly: parts get dotted names, anchors are reported, hidden names stay hidden', () => {
  const r = ok(CHAIR.replace('leg_fr =', '_hidden =') + 'chair_1 = chair()');
  assert.deepEqual(r.parts.map(p => p.name), ['chair_1.seat', 'chair_1.leg_fl']);
  assert.equal(r.assemblies.length, 1); assert.deepEqual(r.assemblies[0].parts, ['chair_1.seat', 'chair_1.leg_fl']);
  assert.deepEqual(r.assemblies[0].anchors.seat_top, [0, 0.47, 0]);
});
test('assembly: moving, turning and scaling the whole assembly moves every part and anchor', () => {
  const r = ok(CHAIR + 'c = chair() | move(2, 0, 0) | rot(0, 90, 0) | scale(2)');
  const a = part(r, 'c.seat').bbox; near(a.size[1], 0.08); near(a.size[0], 0.8);
  const anc = r.assemblies[0].anchors.seat_top; near(anc[1], 0.94);
  const flat = ok(CHAIR + 'c = chair()'); near(bbox(part(flat, 'c.seat').mesh).center[1], 0.45);
  const moved = ok(CHAIR + 'c = chair() | move(3, 1, -2)'); near(part(moved, 'c.seat').bbox.min[0], 3 - 0.2); near(part(moved, 'c.seat').bbox.min[1], 1 + 0.43);
});
test('assembly: ground, center, align and on work on a whole assembly', () => {
  const r = ok(CHAIR + 'c = chair() | move(0, 5, 0) | ground()\ntable = box(2, 0.1, 2) | move(5, 0.5, 0)\nd = chair() | on(table)');
  near(part(r, 'c.leg_fl').bbox.min[1], 0); near(part(r, 'd.leg_fl').bbox.min[1], 0.55);
});
test('anchors and attach: the target anchor and the subject anchor land on each other', () => {
  const r = ok(`assembly island()
  top = box(2, 0.05, 1) | move(0, 0.9, 0)
  anchor("top_center", top, "top")
  anchor("rim", [0.5, 0.9, 0])
end
assembly tap()
  stem = cyl(0.02, 0.3, 16)
  anchor("base", [0, 0, 0])
end
island = island()
mytap = tap() | attach(island.rim)
cup = cyl(0.04, 0.1, 16) | attach(island.top_center)
shifted = island | move(10, 0, 0)
tap2 = tap() | attach(shifted.rim)`);
  near(part(r, 'mytap.stem').bbox.min[1], 0.75); near(part(r, 'mytap.stem').bbox.min[0], 0.5 - 0.02);
  near(part(r, 'cup').bbox.min[1], 0.925);
  near(part(r, 'tap2.stem').bbox.min[0], 10.5 - 0.02);   // the anchor follows the moved island
});
test('attach: orient=true also turns the subject to the target axes, offsets are in the target frame', () => {
  const r = ok(`assembly table()
  top = box(2, 0.1, 1)
  anchor("seat", [0, 0, 0.8], rot=[0, 90, 0])
end
assembly chair()
  back = box(0.4, 0.1, 0.05) | move(0, 0, 0.2)
  anchor("base", [0, 0, 0])
end
table = table()
c = chair() | attach(table.seat, orient=true)`);
  const b = part(r, 'c.back').bbox; near(b.size[0], 0.05); near(b.size[2], 0.4);   // turned a quarter turn
  near((b.min[2] + b.max[2]) / 2, 0.8);
  const o = ok(`assembly t()\n  a = box(1,1,1)\n  anchor("p", [0, 0, 0], rot=[0, 90, 0])\nend\nassembly c()\n  b = box(1,1,1)\n  anchor("base", [0, 0, 0])\nend\nt = t()\nx = c() | attach(t.p, dz=2, orient=true)`);
  near(ctr(part(o, 'x.b'))[0], 2);   // dz is along the anchor's z, which was turned toward +x
});
test('instancing: instances of one definition share geometry, so does the GLB', () => {
  const r = ok(CHAIR + 'a = chair() | move(1, 0, 0)\nb = chair() | move(2, 0, 0)\nc = chair() | move(3, 0, 0)\nd = chair(width = 0.5) | move(4, 0, 0)');
  assert.equal(part(r, 'a.seat').local, part(r, 'c.seat').local, 'same definition, same local mesh object');
  assert.notEqual(part(r, 'a.seat').local, part(r, 'd.seat').local, 'different parameters, different definition');
  const j = glbJson(toGLB(r));
  assert.equal(j.meshes.length, 6, 'three meshes for the shared chair, three for the 0.5 chair, no per-instance copies');
  assert.equal(j.nodes.filter(n => n.mesh != null).length, 12, 'twelve part nodes');
  assert.equal(j.nodes.filter(n => n.children).length, 4, 'one group node per chair');
  assert.deepEqual(j.scenes[0].nodes.map(i => j.nodes[i].name), ['a', 'b', 'c', 'd']);
  const names = j.nodes.map(n => n.name); for (const n of ['seat', 'leg_fl', 'leg_fr']) assert.ok(names.includes(n));
  assert.ok(j.nodes[j.scenes[0].nodes[1]].matrix, 'the instance carries its transform as a node matrix');
});
test('instancing: changing the definition changes every instance', () => {
  const a = ok(CHAIR + 'c1 = chair() | move(1, 0, 0)\nc2 = chair() | move(2, 0, 0)'), b = ok(CHAIR.replace('width = 0.4', 'width = 0.6') + 'c1 = chair() | move(1, 0, 0)\nc2 = chair() | move(2, 0, 0)');
  near(part(a, 'c1.seat').bbox.size[0], 0.4); near(part(a, 'c2.seat').bbox.size[0], 0.4); near(part(b, 'c1.seat').bbox.size[0], 0.6); near(part(b, 'c2.seat').bbox.size[0], 0.6);
});
test('lists of assemblies get numbered names; group() names parts after their variables', () => {
  const r = ok(CHAIR + 'fn put(i) = chair() | move(i, 0, 0)\nrow = map(range(3), put)\nseat = box(1,0.1,1)\npost = box(0.1,1,0.1) | on(seat)\nset = group(seat, post)\nset2 = set | move(0, 0, 5)');
  assert.ok(r.parts.some(p => p.name === 'row_1.seat') && r.parts.some(p => p.name === 'row_3.leg_fr'));
  assert.ok(r.parts.some(p => p.name === 'set2.seat') && r.parts.some(p => p.name === 'set2.post'));
  assert.ok(!r.parts.some(p => p.name === 'seat'), 'grouped shapes are not parts twice');
});
test('nested assemblies: sub-assemblies keep their transform and their names', () => {
  const r = ok(CHAIR + `assembly pair()
  left = chair() | move(-0.5, 0, 0)
  right = chair() | move(0.5, 0, 0)
  anchor("middle", [0, 0, 0])
end
p = pair() | move(0, 0, 3)
q = pair() | rot(0, 180, 0)`);
  assert.ok(r.parts.some(x => x.name === 'p.left.seat'));
  near(ctr(part(r, 'p.left.seat'))[0], -0.5); near(ctr(part(r, 'p.left.seat'))[2], 3);
  near(ctr(part(r, 'q.left.seat'))[0], 0.5);
  const j = glbJson(toGLB(r)); assert.equal(j.meshes.length, 3);   // one chair definition (3 parts) is 3 meshes, whatever the nesting
  const m = ok(CHAIR + 'a = chair() | move(1,0,0)\nx = a.seat | move(0, 1, 0)'); assert.ok(m.parts.some(p => p.name === 'x'));
});
test('mat() on an assembly paints every part', () => {
  const r = ok(CHAIR + 'c = chair() | mat("oak", "#a67c52")');
  assert.ok(r.parts.every(p => p.mesh.mat.every(i => r.materials[i].name === 'oak')));
});
test('byte-identical GLB on rebuild, with and without assemblies', () => {
  const src = EXAMPLES.find(e => e.id === 'kitchen').script, a = toGLB(evaluate(src)), b = toGLB(evaluate(src));
  assert.equal(Buffer.compare(Buffer.from(a), Buffer.from(b)), 0);
  const c = toGLB(evaluate(CHAIR + 'x = chair()')), d = toGLB(evaluate(CHAIR + 'x = chair()')); assert.equal(Buffer.compare(Buffer.from(c), Buffer.from(d)), 0);
});
test('kitchen example: sink and tap follow the island, 4 chairs and 3 stools share geometry, names are stable', () => {
  const src = EXAMPLES.find(e => e.id === 'kitchen').script, r = ok(src), moved = ok(src.replace('island = island()', 'island = island() | move(0, 0, 3)'));
  for (const n of ['island.sink.bowl', 'island.faucet.base', 'island.faucet.neck', 'island.worktop', 'stools_2.seat', 'chair_3.seat', 'chair_4.frame']) assert.ok(part(r, n), n);
  near(ctr(part(moved, 'island.worktop'))[2] - ctr(part(r, 'island.worktop'))[2], 3);
  near(ctr(part(moved, 'island.sink.bowl'))[2] - ctr(part(r, 'island.sink.bowl'))[2], 3);
  near(ctr(part(moved, 'island.faucet.base'))[2] - ctr(part(r, 'island.faucet.base'))[2], 3);
  assert.equal(part(r, 'chair_1.seat').local, part(r, 'chair_4.seat').local); assert.equal(part(r, 'stools_1.seat').local, part(r, 'stools_3.seat').local);
  const j = glbJson(toGLB(r)); assert.ok(j.meshes.length <= 14, 'unique meshes: ' + j.meshes.length); assert.ok(j.nodes.length > j.meshes.length * 2);
  assert.equal(r.assemblies.length, 1 + 3 + 1 + 4);   // island (with its sink and tap inside), stools, table, chairs
});
test('assemblies pass through the p5 bridge and the agent entry point as flat named parts', () => {
  const r = ok(CHAIR + 'c = chair() | move(1, 0, 0)'), p = fromResult(r); assert.equal(p.length, 3); assert.ok(p.every(x => x.positions.length > 0 && x.indices.length > 0));
  const m = model(CHAIR + 'c = chair()'); assert.equal(m.assemblies.length, 1); assert.deepEqual(m.meshes.map(x => x.name), ['c.seat', 'c.leg_fl', 'c.leg_fr']);
});
test('assemblies: errors say what is wrong and how to fix it', () => {
  let e = fails(CHAIR + 'c = chair() | bevel(0.01)', 'TYPE'); assert.match(e.message, /assembly/); assert.match(e.hint, /c\.|name\./);
  e = fails(CHAIR + 'c = chair()\nx = c.nothing', 'NAME'); assert.match(e.message, /no anchor, part or sub-assembly called "nothing"/); assert.match(e.hint, /seat/);
  e = fails('anchor("a", [0, 0, 0])', 'ARGS'); assert.match(e.message, /inside an assembly/);
  e = fails('x = box(1,1,1)\ny = x.top', 'TYPE'); assert.match(e.message, /assembly/);
  e = fails('assembly a()\n  x = box(1,1,1)\n', 'SYNTAX'); assert.match(e.message, /end/);
  e = fails('assembly a()\n  anchor("p", [0,0,0])\nend\nz = a()', 'EMPTY');
  e = fails(CHAIR + 'c = chair()\nt = box(1,1,1) | attach(c.nope)', 'NAME'); assert.match(e.message, /nope/);
  e = fails(CHAIR + 'c = chair() | attach(c)', 'NAME');
});
test('backward compatible: a plain script produces the same parts, tree and GLB layout as before', () => {
  const r = ok('a = box(1,1,1)\nb = cyl(0.2, 2) | move(3, 0, 0)'); assert.deepEqual(r.parts.map(p => p.name), ['a', 'b']); assert.equal(r.hasGroups, false);
  const j = glbJson(toGLB(r)); assert.equal(j.nodes.length, 2); assert.equal(j.meshes.length, 2);
});
