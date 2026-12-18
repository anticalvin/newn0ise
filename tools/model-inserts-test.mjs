// Place on surface: inserts that follow a rounded body, own materials, mirrored and parented copies, and refusal instead of guessing.
//   node --test tools/model-inserts-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVolume, volumeScript, defaultSpec, effectiveInsert } from '../src/model/volume.js';
import { placeOnSurface, svgPoints, shapePoints } from '../src/model/inserts.js';
import { buildBVH, rayFirst } from '../src/model/bvh.js';
import { evaluate } from '../src/model/eval.js';

const disc = n => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2), Math.sin(i / n * Math.PI * 2) * 0.8]);
const body = () => buildVolume(disc(64), { depth: 0.6, roundness: 0.3 }).mesh;
const surfZ = (b, x, y) => { const h = rayFirst(buildBVH(b), [x, y, 1e4], [0, 0, -1]); return h ? 1e4 - h.t : null; };
const topZ = (m, pred) => { let z = -Infinity; for (let i = 0; i < m.pos.length; i += 3) if (pred(m.pos[i], m.pos[i + 1])) z = Math.max(z, m.pos[i + 2]); return z; };

test('a conforming insert really follows the rounded body: its height changes with the surface', () => {
  const b = body(), near = placeOnSurface(b, { shape: 'circle', at: [0, 0], size: 0.2, mode: 'conform' }), edge = placeOnSurface(b, { shape: 'circle', at: [0.88, 0.1], size: 0.1, mode: 'conform' });
  assert.ok(near.ok && edge.ok);
  const zc = topZ(near.mesh, () => true), ze = topZ(edge.mesh, () => true); assert.ok(zc - ze > 0.02, `centre ${zc} vs edge ${ze}: a flat sticker would be the same`);
  let checked = 0; for (let i = 0; i < edge.mesh.pos.length; i += 3) { const x = edge.mesh.pos[i], y = edge.mesh.pos[i + 1], z = edge.mesh.pos[i + 2], sz = surfZ(b, x, y); if (z > sz) { checked++; assert.ok(Math.abs(z - sz - 0.006) < 0.003, 'the skin rides the surface'); } } assert.ok(checked > 50);
});

test('conform, inset and raise are different things', () => {
  const b = body(), s = surfZ(b, 0, 0), top = m => topZ(m, (x, y) => Math.hypot(x, y) < 0.02);
  const c = placeOnSurface(b, { shape: 'circle', at: [0, 0], size: 0.2, mode: 'conform', height: 0.02 }), r = placeOnSurface(b, { shape: 'circle', at: [0, 0], size: 0.2, mode: 'raise', height: 0.05 }), i = placeOnSurface(b, { shape: 'circle', at: [0, 0], size: 0.2, mode: 'inset', depth: 0.04 });
  assert.ok(Math.abs(top(c.mesh) - (s + 0.01)) < 0.003); assert.ok(Math.abs(top(r.mesh) - (s + 0.05)) < 0.003); assert.ok(top(i.mesh) <= s + 0.002 && top(i.mesh) > s - 0.01, 'an inset is flush with the surface, not above it');
  let lo = Infinity; for (let k = 2; k < i.mesh.pos.length; k += 3) lo = Math.min(lo, i.mesh.pos[k]); assert.ok(lo < s - 0.035, 'and it reaches down into the body');
});

test('an insert that would land off the body is refused with its name and where it missed', () => {
  const r = placeOnSurface(body(), { name: 'Eye L', shape: 'ellipse', at: [1.4, 0], size: 0.3, mode: 'conform' });
  assert.equal(r.ok, false); assert.match(r.reason, /"Eye L" does not sit on the body/); assert.ok(r.missed > 0 && r.at.length); assert.match(r.next, /Nothing was moved/);
  const e = evaluate(`b = outline_volume(${JSON.stringify(disc(32))})\ne = place_on(b, "circle", at=[2, 0], size=0.2, label="Eye L")\n`); assert.equal(e.ok, false); assert.match(e.errors[0].message, /"Eye L" does not sit on the body/); assert.equal(e.errors[0].code, 'ATTACH');
});

test('the shapes, and SVG paths with curves, make usable outlines', () => {
  for (const sh of ['circle', 'ellipse', 'plus', 'rounded', 'diamond', 'star']) assert.ok(shapePoints(sh, 1, 1).length >= 4, sh);
  const p = svgPoints('M10 10 L 50 10 C 60 20 60 40 50 50 H 10 Z', 0.4); assert.ok(p && p.length > 10); const xs = p.map(q => q[0]); assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 0.4) < 1e-9);
  assert.equal(svgPoints('M0 0 L 1 1', 1), null);
  const r = placeOnSurface(body(), { svg: 'M0 0 L40 0 L40 40 L0 40 Z', at: [0, 0], size: 0.2, mode: 'conform' }); assert.ok(r.ok);
});

test('a body with an eye, a plus on it and mirrored copies builds clean: one assembly, own materials, no unexpected findings', () => {
  const spec = defaultSpec(disc(64), 'n0body'); spec.color = '#f3ecdc';
  spec.inserts = [{ id: 'eye_l', name: 'Eye L', shape: 'ellipse', aspect: 1.4, mode: 'inset', at: [-0.35, 0.15], size: 0.2, depth: 0.03, color: '#111111', parent: 'cloth' },
    { id: 'plus_l', name: 'Plus L', shape: 'plus', mode: 'raise', at: [0, 0], size: 0.1, height: 0.02, color: '#fff8e6', parent: 'eye_l' },
    { id: 'eye_r', name: 'Eye R', mirrorOf: 'eye_l', parent: 'cloth' }, { id: 'plus_r', name: 'Plus R', mirrorOf: 'plus_l', parent: 'eye_r' }];
  const r = evaluate(volumeScript(spec)); assert.ok(r.ok, JSON.stringify(r.errors));
  assert.deepEqual(r.parts.map(p => p.name), ['n0body.cloth', 'n0body.eye_l_unit.eye_l', 'n0body.eye_l_unit.plus_l', 'n0body.eye_r_unit.eye_r', 'n0body.eye_r_unit.plus_r']);
  assert.equal(r.report.summary.unexpected, 0, JSON.stringify(r.report.warnings.map(w => w.code + w.part)));
  for (const p of r.report.parts) assert.equal(p.watertight, true, p.name);
  assert.deepEqual(new Set(r.parts.map(p => r.materials[p.mesh.mat[0]].name)), new Set(['cloth', 'eye_l', 'plus_l', 'eye_r', 'plus_r']));
  // the mirror is a reflection: same shape, mirrored about the body's axis
  const bb = n => r.parts.find(p => p.name === n).bbox; assert.ok(Math.abs((bb('n0body.eye_l_unit.eye_l').min[0] + bb('n0body.eye_r_unit.eye_r').max[0])) < 0.02);
  // moving the eye moves its plus (the plus is an offset from the eye), and the mirror follows too
  spec.inserts[0].at = [-0.45, 0.2]; const moved = evaluate(volumeScript(spec)); assert.ok(moved.ok);
  const cx = (res, n) => { const b = res.parts.find(p => p.name === n).bbox; return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2]; };
  const d = a => cx(moved, a).map((v, i) => v - cx(r, a)[i]); assert.ok(Math.abs(d('n0body.eye_l_unit.plus_l')[0] + 0.1) < 0.02 && Math.abs(d('n0body.eye_l_unit.eye_l')[0] + 0.1) < 0.02);
  assert.ok(Math.abs(d('n0body.eye_r_unit.plus_r')[0] - 0.1) < 0.02, 'the mirrored plus moves the opposite way');
  assert.equal(effectiveInsert(spec, spec.inserts[3]).flip, true);
});

test('when the body outline changes so an insert no longer fits, the build fails naming that insert (the panel keeps the last good shape)', () => {
  const spec = defaultSpec(disc(64), 'b'); spec.inserts = [{ id: 'eye', name: 'Eye', shape: 'circle', mode: 'conform', at: [0.8, 0], size: 0.2, parent: 'cloth' }];
  assert.ok(evaluate(volumeScript(spec)).ok);
  spec.pts = spec.pts.map(p => [p[0] * 0.5, p[1] * 0.5]); const r = evaluate(volumeScript(spec)); assert.equal(r.ok, false); assert.match(r.errors[0].message, /"Eye" does not sit on the body/);
});
