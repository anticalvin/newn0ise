// Make 3D from a closed path: Extrude and Rounded volume, bias, folds, validation and the lighter preview.
//   node --test tools/model-volume-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVolume, validatePath, volumeScript, defaultSpec } from '../src/model/volume.js';
import { evaluate } from '../src/model/eval.js';

const bean = n => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [Math.cos(t) * (1 + 0.25 * Math.cos(3 * t)), Math.sin(t) * (0.8 + 0.2 * Math.sin(2 * t))]; });
const zRange = m => { let lo = Infinity, hi = -Infinity; for (let i = 2; i < m.pos.length; i += 3) { lo = Math.min(lo, m.pos[i]); hi = Math.max(hi, m.pos[i]); } return [lo, hi]; };

test('rounded volume and extrude are watertight solids with the asked depth', () => {
  for (const mode of ['rounded', 'extrude']) {
    const r = buildVolume(bean(60), { mode, depth: 0.6, roundness: 0.2 }); assert.ok(r.ok, JSON.stringify(r)); assert.equal(r.watertight, true); assert.equal(r.openEdges, 0);
    const [lo, hi] = zRange(r.mesh); assert.ok(Math.abs((hi - lo) - 0.6) < 0.02, `${mode}: thickness ${hi - lo}`);
  }
});

test('the outline is preserved: every source point is a vertex (at the hair-thin rim) in rounded mode', () => {
  const P = bean(40), r = buildVolume(P, { mode: 'rounded', depth: 0.5 }), m = r.mesh;
  for (const p of P) { let hit = false; for (let i = 0; i < m.pos.length; i += 3) if (Math.abs(m.pos[i] - p[0]) < 1e-9 && Math.abs(m.pos[i + 1] - p[1]) < 1e-9 && Math.abs(m.pos[i + 2]) < 0.01) { hit = true; break; } assert.ok(hit, 'a source point went missing'); }
});

test('front/back bias moves the thick side; folds press into the surface', () => {
  const flat = zRange(buildVolume(bean(60), { depth: 0.6, bias: 0 }).mesh), front = zRange(buildVolume(bean(60), { depth: 0.6, bias: 0.8 }).mesh);
  assert.ok(front[1] > flat[1] + 0.1 && front[0] > flat[0] + 0.1, 'a front bias thickens the front and thins the back');
  const plain = buildVolume(bean(60), { depth: 0.6 }), fold = buildVolume(bean(60), { depth: 0.6, folds: [{ x1: -0.4, y1: 0, x2: 0.4, y2: 0, depth: -0.12, width: 0.06 }] });
  assert.ok(fold.ok && fold.watertight); assert.ok(zRange(fold.mesh)[1] < zRange(plain.mesh)[1] + 1e-9 && fold.triangles >= plain.triangles - 50);
  let dip = 0; for (let i = 0; i < fold.mesh.pos.length; i += 3) if (Math.abs(fold.mesh.pos[i]) < 0.1 && Math.abs(fold.mesh.pos[i + 1]) < 0.05 && fold.mesh.pos[i + 2] > 0) dip = Math.max(dip, 1);
  assert.equal(dip, 1);
});

test('open and self-crossing outlines are refused with the exact spot and a next step', () => {
  let r = buildVolume([[0, 0], [10, 0], [10, 10]], { closed: false }); assert.equal(r.ok, false); assert.match(r.reason, /open/); assert.ok(r.next);
  r = buildVolume([[0, 0], [10, 10], [10, 0], [0, 10]]); assert.equal(r.ok, false); assert.match(r.reason, /crosses itself between points 1-2 and 3-4/);
  r = buildVolume([[0, 0], [10, 0], [10, 10], [0, 10], [10, 5]]); assert.equal(r.ok, false, 'a point sitting on another edge is a crossing too');
  r = buildVolume([[0, 0], [1, 1], [2, 2]]); assert.equal(r.ok, false); assert.match(r.reason, /no area|fewer/);
  assert.equal(validatePath([[0, 0], [NaN, 1], [1, 1]]).ok, false);
});

test('the preview is lighter than the full build and both are valid', () => {
  const full = buildVolume(bean(120), { depth: 0.6, detail: 1 }), prev = buildVolume(bean(120), { depth: 0.6, detail: 0.2 });
  assert.ok(full.ok && prev.ok && prev.triangles < full.triangles * 0.6, `${prev.triangles} vs ${full.triangles}`); assert.equal(prev.watertight, true);
});

test('outline_volume() in a script: part, report, errors that name the problem', () => {
  const spec = defaultSpec(bean(48), 'body'), r = evaluate(volumeScript(spec)); assert.ok(r.ok, JSON.stringify(r.errors));
  assert.equal(r.parts.length, 1); assert.equal(r.parts[0].name, 'body'); assert.equal(r.report.parts[0].watertight, true);
  const bad = evaluate('b = outline_volume([[0,0],[10,10],[10,0],[0,10]])\n'); assert.equal(bad.ok, false); assert.match(bad.errors[0].message, /outline_volume\(\): The outline crosses itself/); assert.ok(bad.errors[0].hint);
  assert.equal(evaluate('b = outline_volume([[0,0],[1,0],[1,1]], mode="blob")\n').ok, false);
});

test('a tight, spiky outline still builds or says why', () => {
  const star = Array.from({ length: 24 }, (_, i) => { const t = i / 24 * Math.PI * 2, r = i % 2 ? 0.3 : 1; return [Math.cos(t) * r, Math.sin(t) * r]; });
  const r = buildVolume(star, { depth: 0.4 }); assert.ok(r.ok && r.watertight, JSON.stringify(r.reason));
});
