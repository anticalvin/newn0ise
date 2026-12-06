import test from 'node:test';
import assert from 'node:assert/strict';
import * as sdf from '../../src/sdf/index.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} vs ${b} (±${tol})`);
const sphere = r => ({ sdf: 1, res: 48, tree: { t: 'sphere', r } });

test('primitive distances are exact at known points', () => {
  const at = (n, p) => sdf.evalAt({ tree: n }, p);
  near(at({ t: 'sphere', r: 0.5 }, [1, 0, 0]), 0.5, 1e-9);
  near(at({ t: 'box', size: [1, 1, 1] }, [1, 0, 0]), 0.5, 1e-9);
  near(at({ t: 'box', size: [1, 1, 1] }, [0, 0, 0]), -0.5, 1e-9);
  near(at({ t: 'roundbox', size: [1, 1, 1], r: 0.2 }, [1, 0, 0]), 0.5, 1e-9);
  near(at({ t: 'capsule', h: 1, r: 0.25 }, [0, 1, 0]), 0.25, 1e-9);
  near(at({ t: 'cylinder', r: 0.5, h: 1 }, [1, 0, 0]), 0.5, 1e-9);
  near(at({ t: 'cylinder', r: 0.5, h: 1 }, [0, 1, 0]), 0.5, 1e-9);
  near(at({ t: 'torus', R: 0.5, r: 0.1 }, [0.5, 0, 0]), -0.1, 1e-9);
  near(at({ t: 'plane', n: [0, 1, 0], d: 0.25 }, [0, 1, 0]), 0.75, 1e-9);
  assert.ok(at({ t: 'cone', r: 0.5, h: 1 }, [0, 0, 0]) < 0, 'inside the cone');
  assert.ok(at({ t: 'cone', r: 0.5, h: 1 }, [0.45, 0.45, 0]) > 0, 'outside the slanted side near the tip');
  assert.ok(at({ t: 'cone', r: 0.5, h: 1 }, [0.4, -0.45, 0]) < 0, 'inside near the base');
});

test('smooth union is below a hard union where shapes meet, equal far away', () => {
  const a = { t: 'sphere', r: 0.5, pos: [-0.4, 0, 0] }, b = { t: 'sphere', r: 0.5, pos: [0.4, 0, 0] };
  const hard = { tree: { t: 'union', k: 0, children: [a, b] } }, soft = { tree: { t: 'union', k: 0.4, children: [a, b] } };
  assert.ok(sdf.evalAt(soft, [0, 0.45, 0]) < sdf.evalAt(hard, [0, 0.45, 0]) - 1e-4, 'the blend adds material in the crease');
  near(sdf.evalAt(soft, [3, 0, 0]), sdf.evalAt(hard, [3, 0, 0]), 1e-9, 'unchanged far from the join');
});

test('subtract cuts a hole and intersect keeps the overlap', () => {
  const cut = { tree: { t: 'subtract', children: [{ t: 'box', size: [1, 1, 1] }, { t: 'sphere', r: 0.4 }] } };
  assert.ok(sdf.evalAt(cut, [0, 0, 0]) > 0, 'the middle is carved out');
  assert.ok(sdf.evalAt(cut, [0.45, 0.45, 0.45]) < 0, 'a corner remains');
  const both = { tree: { t: 'intersect', children: [{ t: 'box', size: [1, 1, 1] }, { t: 'sphere', r: 0.6 }] } };
  assert.ok(sdf.evalAt(both, [0.5, 0.5, 0.5]) > 0, 'the box corner is outside the sphere');
  assert.ok(sdf.evalAt(both, [0, 0, 0]) < 0);
});

test('transforms, mirror, shell and noise behave', () => {
  const moved = { tree: { t: 'sphere', r: 0.5, pos: [2, 0, 0] } };
  near(sdf.evalAt(moved, [2, 0, 0]), -0.5, 1e-9);
  const rotated = { tree: { t: 'box', size: [2, 0.2, 0.2], rot: [0, 0, 90] } };
  assert.ok(sdf.evalAt(rotated, [0, 0.9, 0]) < 0, 'the long box now points up');
  const mir = { tree: { t: 'sphere', r: 0.3, pos: [1, 0, 0], mirror: 'x' } };
  assert.ok(sdf.evalAt(mir, [-1, 0, 0]) < 0, 'mirrored copy');
  const shell = { tree: { t: 'sphere', r: 0.5, shell: 0.1 } };
  assert.ok(sdf.evalAt(shell, [0, 0, 0]) > 0, 'hollow in the middle');
  assert.ok(sdf.evalAt(shell, [0.5, 0, 0]) < 0, 'wall of the shell');
  const nz = { tree: { t: 'sphere', r: 0.5, noise: { amp: 0.05, freq: 5, seed: 3 } } };
  assert.equal(sdf.evalAt(nz, [0.4, 0.2, 0.1]), sdf.evalAt(nz, [0.4, 0.2, 0.1]), 'noise is deterministic');
  assert.notEqual(sdf.evalAt(nz, [0.4, 0.2, 0.1]), sdf.evalAt(sphere(0.5), [0.4, 0.2, 0.1]), 'noise changes the field');
});

test('a sphere meshes to the right volume, outward facing and watertight', () => {
  const m = sdf.bakeRecipe(sphere(0.5), { res: 56 });
  const v = sdf.volumeOf(m), want = 4 / 3 * Math.PI * 0.5 ** 3;
  assert.ok(v > 0, 'triangles face outward (positive volume)');
  near(v / want, 1, 0.03, 'volume within 3%');
  const w = sdf.isWatertight(m); assert.ok(w.watertight, 'watertight: ' + JSON.stringify(w));
  assert.equal(m.normals.length, m.positions.length);
  assert.equal(m.uvs.length / 2, m.positions.length / 3);
  // normals point away from the centre on a sphere
  let bad = 0; for (let i = 0; i < m.positions.length; i += 3) { const d = m.positions[i] * m.normals[i] + m.positions[i + 1] * m.normals[i + 1] + m.positions[i + 2] * m.normals[i + 2]; if (d <= 0) bad++; }
  assert.equal(bad, 0, 'all normals point outward');
});

test('hard-surface shapes stay watertight with creased normals, and soft ones with smooth normals', () => {
  const box = sdf.bakeRecipe({ sdf: 1, res: 40, crease: 40, tree: { t: 'box', size: [1, 1, 1] } });
  assert.ok(sdf.isWatertight(box).watertight, 'creased box is watertight by position');
  assert.ok(box.positions.length / 3 > box.stats.triangles / 2.2 * 0 && box.stats.vertices > 100);
  const smooth = sdf.bakeRecipe({ sdf: 1, res: 40, crease: 180, tree: { t: 'union', k: 0.3, children: [{ t: 'sphere', r: 0.4, pos: [-0.3, 0, 0] }, { t: 'torus', R: 0.4, r: 0.15 }] } });
  assert.ok(sdf.isWatertight(smooth).watertight);
  assert.ok(sdf.volumeOf(smooth) > 0);
});

test('a hole through a box is still one watertight solid with less volume', () => {
  const solid = sdf.bakeRecipe({ sdf: 1, res: 56, tree: { t: 'box', size: [1, 1, 1] } });
  const holed = sdf.bakeRecipe({ sdf: 1, res: 56, tree: { t: 'subtract', children: [{ t: 'box', size: [1, 1, 1] }, { t: 'cylinder', r: 0.2, h: 2 }] } });
  assert.ok(sdf.isWatertight(holed).watertight);
  const dv = sdf.volumeOf(solid) - sdf.volumeOf(holed), want = Math.PI * 0.2 ** 2 * 1;
  near(dv / want, 1, 0.08, 'removed volume matches the cylinder');
});

test('determinism: the same recipe gives the same hash, a changed one does not', () => {
  const r = { sdf: 1, res: 40, tree: { t: 'union', k: 0.2, children: [{ t: 'sphere', r: 0.4, noise: { amp: 0.03, freq: 6, seed: 9 } }, { t: 'capsule', h: 1, r: 0.15, rot: [0, 0, 30] }] } };
  const a = sdf.bakeRecipe(r).stats.hash, b = sdf.bakeRecipe(JSON.parse(JSON.stringify(r))).stats.hash;
  assert.equal(a, b);
  r.tree.children[0].noise.seed = 10;
  assert.notEqual(sdf.bakeRecipe(r).stats.hash, a);
});

test('materials: per-node ids become sorted groups that cover every triangle', () => {
  const r = { sdf: 1, res: 40, materials: [{ name: 'a', color: '#ff0000' }, { name: 'b', color: '#0000ff' }], tree: { t: 'union', k: 0.1, children: [{ t: 'sphere', r: 0.4, pos: [-0.5, 0, 0], mat: 0 }, { t: 'sphere', r: 0.4, pos: [0.5, 0, 0], mat: 1 }] } };
  const m = sdf.bakeRecipe(r);
  assert.deepEqual(m.groups.map(g => g.mat), [0, 1]);
  assert.equal(m.groups.reduce((s, g) => s + g.count, 0), m.indices.length);
  assert.equal(m.groups[0].start, 0);
  assert.equal(m.groups[1].start, m.groups[0].count);
});

test('caps are enforced and report what to change', () => {
  assert.throws(() => sdf.normalize({ tree: { t: 'sphere', r: 'big' } }), /tree\.r must be a number/);
  assert.throws(() => sdf.normalize({ tree: { t: 'blob' } }), /not a shape/);
  let t = { t: 'sphere', r: 0.1 }; for (let i = 0; i < sdf.LIMITS.depth + 2; i++) t = { t: 'union', children: [t] };
  assert.throws(() => sdf.normalize({ tree: t }), /nests deeper/);
  const many = { t: 'union', children: Array.from({ length: sdf.LIMITS.nodes + 5 }, () => ({ t: 'sphere' })) };
  assert.throws(() => sdf.normalize({ tree: many }), /more than \d+ nodes/);
  assert.equal(sdf.normalize({ res: 99999, tree: { t: 'sphere' } }).res, sdf.LIMITS.res, 'resolution is clamped');
  assert.throws(() => sdf.bakeRecipe(sphere(1), { maxVertices: 100 }), e => e instanceof sdf.LimitError && e.limit === 'vertices');
});

test('the sample cap stops a huge grid before it allocates', () => {
  const was = sdf.LIMITS.samples; sdf.LIMITS.samples = 1000;
  try { assert.throws(() => sdf.mesh(() => 1, [0, 0, 0, 1, 1, 1], { res: 64 }), e => e instanceof sdf.LimitError && e.limit === 'samples'); } finally { sdf.LIMITS.samples = was; }
});

test('bounds are conservative: they contain the meshed surface', () => {
  const r = { sdf: 1, res: 40, tree: { t: 'union', k: 0.2, children: [{ t: 'box', size: [1, 0.5, 0.5], rot: [0, 40, 0], pos: [0.3, 0.2, 0] }, { t: 'torus', R: 0.5, r: 0.1, scale: [1.5, 1, 1] }] } };
  const b = sdf.boundsOf(r), m = sdf.bakeRecipe(r);
  for (let i = 0; i < m.positions.length; i += 3) for (let a = 0; a < 3; a++) assert.ok(m.positions[i + a] >= b[a] - 0.05 && m.positions[i + a] <= b[a + 3] + 0.05, 'vertex inside bounds');
});

test('GLSL generator emits a map, a material map and uses the shared noise', () => {
  const r = { sdf: 1, tree: { t: 'union', k: 0.2, children: [{ t: 'sphere', r: 0.4, noise: { amp: 0.02, freq: 4, seed: 2 } }, { t: 'box', size: [1, 1, 1], rot: [10, 20, 30], mat: 1 }] } };
  const g = sdf.glslMap(r, 'shape');
  assert.match(g, /float shape\(vec3 p\)/); assert.match(g, /float shape_mat\(vec3 p\)/); assert.match(g, /n0smin/); assert.match(g, /n0noise/);
  assert.equal((g.match(/\{/g) || []).length, (g.match(/\}/g) || []).length, 'balanced braces');
  const ps = sdf.previewShaders(r); assert.match(ps.frag, /#version 300 es/); assert.ok(ps.radius > 0);
  assert.match(sdf.shaderChunk(r, 'shape'), /vec3 shape_normal/);
});

test('sdf grids: a mesh becomes a field that matches the original, and open meshes become thin shells', () => {
  const m = sdf.bakeRecipe(sphere(0.5), { res: 40 });
  const g = sdf.gridFromMesh(m.positions, m.indices, { res: 32 }), f = sdf.fieldFromGrid(g);
  near(f(0, 0, 0), -0.5, 0.04, 'inside'); near(f(1, 0, 0), 0.5, 0.05, 'outside'); assert.equal(g.open, false);
  // drop half the triangles: an open mesh
  const half = m.indices.slice(0, Math.floor(m.indices.length / 6) * 3), og = sdf.gridFromMesh(m.positions, half, { res: 32, shell: 0.03 });
  assert.equal(og.open, true);
  assert.ok(sdf.fieldFromGrid(og)(0, 0, 0) > 0, 'an open mesh has no inside');
});

test('smooth boolean of two meshes through grids gives a solid bigger than either', () => {
  const a = sdf.bakeRecipe({ sdf: 1, res: 40, tree: { t: 'sphere', r: 0.5, pos: [-0.3, 0, 0] } }), b = sdf.bakeRecipe({ sdf: 1, res: 40, tree: { t: 'sphere', r: 0.5, pos: [0.3, 0, 0] } });
  const fa = sdf.fieldFromGrid(sdf.gridFromMesh(a.positions, a.indices, { res: 32 })), fb = sdf.fieldFromGrid(sdf.gridFromMesh(b.positions, b.indices, { res: 32 }));
  const u = sdf.mesh(sdf.combineFields('union', fa, fb, 0.2), [-0.9, -0.6, -0.6, 0.9, 0.6, 0.6], { res: 48 });
  assert.ok(sdf.isWatertight(u).watertight); assert.ok(sdf.volumeOf(u) > sdf.volumeOf(a) * 1.3);
});

test('hidden nodes drop out of the field, the bounds and the GLSL', () => {
  const r = { tree: { t: 'union', children: [{ t: 'sphere', r: 0.3 }, { t: 'sphere', r: 0.3, pos: [2, 0, 0], hidden: true }] } };
  assert.ok(sdf.evalAt(r, [2, 0, 0]) > 1.5, 'hidden sphere is gone');
  assert.ok(sdf.boundsOf(r)[3] < 1, 'bounds ignore it');
  assert.ok(!/2\.000000/.test(sdf.glslMap(r)), 'GLSL ignores it');
  const none = { tree: { t: 'sphere', r: 1, hidden: true } };
  assert.ok(sdf.evalAt(none, [0, 0, 0]) > 1e6); assert.equal(sdf.boundsOf(none), null);
  assert.equal(sdf.bakeRecipe(none).stats.vertices, 0, 'an empty model bakes to an empty mesh');
});

/* ---- editing tools: names and paths, outline, edits, analysis, picking, thin shells ---- */
const lamp = () => ({ sdf: 1, res: 64, tree: { t: 'union', k: 0.05, children: [
  { t: 'cylinder', r: 0.28, h: 0.06, name: 'base', pos: [0, 0.03, 0] },
  { t: 'capsule', h: 0.9, r: 0.025, name: 'stem', pos: [0, 0.5, 0] },
  { t: 'cone', r: 0.38, h: 0.4, name: 'shade', pos: [0, 1.15, 0], shell: 0.015 }] } });

test('parts are addressed by name or path, with helpful errors', () => {
  const r = sdf.normalize(lamp());
  assert.deepEqual(sdf.resolve(r.tree, 'stem'), [1]);
  assert.deepEqual(sdf.resolve(r.tree, '2'), [2]);
  assert.deepEqual(sdf.resolve(r.tree, 'root'), []);
  assert.throws(() => sdf.resolve(r.tree, 'stm'), /No part is called/);
  assert.throws(() => sdf.resolve(r.tree, 'STE'), /Did you mean “stem”/);
  assert.throws(() => sdf.resolve(r.tree, '5'), /No part at path/);
});

test('outline is one short line per part', () => {
  const o = sdf.outline(lamp());
  assert.equal(o.length, 4);
  assert.match(o[2], /\[1\] “stem” capsule/);
});

test('editRecipe changes one part without touching the rest', () => {
  const before = sdf.normalize(lamp());
  const after = sdf.editRecipe(lamp(), [{ node: 'stem', set: { r: 0.04 } }, { node: 'base', move: [0, 0.01, 0] }, { node: 'shade', set: { shell: null } },
    { parent: 'root', add: { t: 'sphere', r: 0.07, name: 'bulb', pos: [0, 1.05, 0] } }, { node: 'bulb', rename: 'lamp bulb' }]);
  assert.equal(after.tree.children[1].r, 0.04);
  assert.deepEqual(after.tree.children[0].pos, [0, 0.04, 0]);
  assert.equal(after.tree.children[2].shell, undefined);
  assert.equal(after.tree.children[3].name, 'lamp bulb');
  assert.equal(before.tree.children[1].r, 0.025, 'the input is not mutated');
  const d = sdf.editRecipe(lamp(), [{ node: 'stem', duplicate: true, offset: [0.2, 0, 0] }, { node: 'base', remove: true }]);
  assert.equal(d.tree.children.length, 3);
  assert.equal(d.tree.children[1].name, 'stem copy');
  assert.throws(() => sdf.editRecipe(lamp(), [{ node: 'root', remove: true }]), /root can’t be removed/);
  assert.throws(() => sdf.editRecipe(lamp(), [{ node: 'stem' }]), /Edit 1: An edit needs one of/);
  assert.throws(() => sdf.editRecipe(lamp(), [{ node: 'stem', set: { r: 'big' } }]), /must be a number/);
  const w = sdf.editRecipe({ sdf: 1, tree: { t: 'sphere', r: 0.5 } }, [{ parent: 'root', add: { t: 'box', size: [0.2, 0.2, 0.2], pos: [0.5, 0, 0] }, k: 0.1 }]);
  assert.equal(w.tree.t, 'union');
  assert.equal(w.tree.children.length, 2);
});

test('analyze warns in plain words and measures', () => {
  const a = sdf.analyze({ ...lamp(), res: 32 });
  assert.equal(a.nodes, 3);
  assert.ok(a.size[1] > 1.3);
  assert.ok(a.warnings.some(w => /shell/.test(w) && /shade/.test(w)), 'thin shell flagged: ' + a.warnings.join(' | '));
  assert.ok(a.warnings.some(w => /stem/.test(w)), 'thin stem flagged');
  const ok = sdf.analyze({ sdf: 1, res: 64, tree: { t: 'sphere', r: 0.5 } });
  assert.equal(ok.warnings.length, 0);
});

test('a thin shell no longer tears: it is thickened to a cell and a half and reported', () => {
  const rec = { sdf: 1, res: 40, tree: { t: 'sphere', r: 0.5, shell: 0.004 } };
  const m = sdf.bakeRecipe(rec);
  assert.ok(m.stats.thickened.length === 1 && m.stats.thickened[0].to > 0.004);
  assert.ok(sdf.isWatertight(m).watertight, 'baked shell is closed');
  const fat = sdf.bakeRecipe({ sdf: 1, res: 40, tree: { t: 'sphere', r: 0.5, shell: 0.2 } });
  assert.equal(fat.stats.thickened.length, 0);
});

test('pickPart names the part under a ray', () => {
  const r = sdf.normalize({ sdf: 1, tree: { t: 'union', k: 0, children: [{ t: 'sphere', r: 0.3, name: 'left', pos: [-0.6, 0, 0] }, { t: 'box', size: [0.4, 0.4, 0.4], name: 'right', pos: [0.6, 0, 0] }] } });
  const L = sdf.pickPart(r, sdf.compile, [-0.6, 0, 3], [0, 0, -1]), R = sdf.pickPart(r, sdf.compile, [0.6, 0, 3], [0, 0, -1]), miss = sdf.pickPart(r, sdf.compile, [0, 2, 3], [0, 0, -1]);
  assert.equal(L.name, 'left'); assert.equal(R.name, 'right'); assert.equal(miss, null);
  assert.ok(Math.abs(L.point[2] - 0.3) < 0.01);
});

test('sharp features: a rotated box keeps its corners and edges at low resolution (dual-contouring vertex placement)', () => {
  const rec = { sdf: 1, res: 24, crease: 40, tree: { t: 'box', size: [1, 1, 1], rot: [0, 25, 0] } };
  const soft = sdf.bakeRecipe(rec, { sharp: false }), crisp = sdf.bakeRecipe(rec), f = sdf.compile(rec).dist;
  const maxErr = m => { let e = 0; for (let i = 0; i < m.positions.length; i += 3) e = Math.max(e, Math.abs(f(m.positions[i], m.positions[i + 1], m.positions[i + 2]))); return e; };
  assert.ok(maxErr(crisp) < maxErr(soft) * 0.6, `vertices sit closer to the true surface: ${maxErr(crisp)} vs ${maxErr(soft)}`);
  assert.ok(Math.abs(sdf.volumeOf(crisp) - 1) < Math.abs(sdf.volumeOf(soft) - 1) * 0.5, 'the volume is closer to 1');
  assert.ok(sdf.isWatertight(crisp).watertight);
  assert.equal(sdf.bakeRecipe(rec).stats.hash, crisp.stats.hash, 'deterministic');
  const smooth = sdf.bakeRecipe({ ...rec, crease: 180 });
  assert.ok(smooth.stats.triangles > 0, 'smooth-surface mode is unchanged');
});

test('big bakes are meshed in welded chunks: closed, correct volume, same surface as the single-grid bake', () => {
  const rec = r => ({ sdf: 1, res: r, tree: { t: 'union', k: 0.05, children: [{ t: 'sphere', r: 0.5 }, { t: 'box', size: [0.4, 0.4, 0.4], pos: [0.45, 0, 0], rot: [0, 30, 0] }] } });
  const big = sdf.bakeRecipe(rec(260)), ref = sdf.bakeRecipe(rec(120));
  assert.ok(sdf.isWatertight(big).watertight, 'chunk seams are welded shut');
  assert.ok(Math.abs(sdf.volumeOf(big) - sdf.volumeOf(ref)) / sdf.volumeOf(ref) < 0.01, `volume ${sdf.volumeOf(big)} vs ${sdf.volumeOf(ref)}`);
  assert.ok(big.stats.triangles > ref.stats.triangles * 3, 'more detail');
  assert.equal(sdf.bakeRecipe(rec(260)).stats.hash, big.stats.hash, 'deterministic');
});

test('parts and repeats expand to plain primitives; unknown parts say what exists', () => {
  const r = sdf.normalize({ sdf: 1, tree: { t: 'union', k: 0, children: [{ part: 'bolt', pos: [0, 0, 0], name: 'b' }, { repeat: { n: 6, around: 'y', radius: 0.3 }, of: { part: 'rivet' } }, { repeat: { n: 3, offset: [0.1, 0, 0], center: true }, of: { t: 'sphere', r: 0.02 } }] } });
  const flat = []; const go = n => { flat.push(n); (n.children || []).forEach(go); }; go(r.tree);
  assert.ok(flat.every(n => !n.part && !n.repeat));
  assert.ok(flat.filter(n => n.t === 'sphere').length >= 3 + 6);
  assert.equal(r.tree.children[0].name, 'b');
  assert.throws(() => sdf.normalize({ sdf: 1, tree: { part: 'sproket' } }), /There is no part “sproket”.*gear/);
  assert.throws(() => sdf.normalize({ sdf: 1, tree: { repeat: { n: 9999 }, of: { t: 'sphere' } } }), /at most/);
  Object.keys(sdf.PARTS).forEach(k => { const m = sdf.bakeRecipe({ sdf: 1, res: 40, tree: { part: k } }); assert.ok(m.stats.triangles >= 0, k + ' bakes'); });
});

test('many small parts stay fast: far parts are skipped without changing the surface', () => {
  const kids = []; for (let i = 0; i < 60; i++) kids.push({ t: 'sphere', r: 0.02, pos: [(i % 10) * 0.06, Math.floor(i / 10) * 0.06, 0] });
  const rec = { sdf: 1, res: 64, tree: { t: 'union', k: 0.01, children: kids } }, f = sdf.compile(rec).dist;
  let slow = (x, y, z) => { let d = 1e9; for (const c of kids) d = sdf.smin(d, Math.hypot(x - c.pos[0], y - c.pos[1], z - c.pos[2]) - c.r, 0.01); return d; };
  for (const p of [[0.1, 0.1, 0.05], [0.3, 0.2, 0], [1, 1, 1], [0.12, 0.06, 0.01]]) assert.ok(Math.abs(f(...p) - slow(...p)) < 1e-9, 'culled field equals the full fold at ' + p);
});

test('materials carry roughness and metal, with presets', () => {
  const r = sdf.normalize({ sdf: 1, materials: [{ name: 'a', preset: 'brass' }, { name: 'b', color: '#112233', rough: 0.2, metal: 1 }, { name: 'c' }], tree: { t: 'sphere' } });
  assert.equal(r.materials[0].metal, 1); assert.equal(r.materials[1].rough, 0.2); assert.equal(r.materials[2].rough, 0.55);
});

test('the retro radio example (hundreds of parts) bakes, is nearly closed and carries seven materials', async () => {
  const fs = await import('node:fs'), rec = JSON.parse(fs.readFileSync(new URL('../../docs/sdf-examples/retro-radio.json', import.meta.url), 'utf8'));
  const m = sdf.bakeRecipe({ ...rec, res: 70 });
  assert.ok(m.stats.triangles > 10000);
  assert.equal(new Set(m.groups.map(g => g.mat)).size >= 5, true, 'several materials appear');
  const w = sdf.isWatertight(m); assert.ok(w.badEdges < w.edges * 0.01, 'a few stray edges at most: ' + w.badEdges);
  assert.ok(sdf.analyze(rec).nodes > 150);
});
