// Tests for checks that understand assemblies: declared relationships, ranking, JSON, strict exit code, speed.
//   node --test tools/model-checks-test.mjs
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { evaluate, check } from '../src/model/index.js';

const run = src => { const r = evaluate(src, {}); assert.ok(r.ok, r.errors.map(e => e.message).join('; ')); return r; };
const codes = r => r.report.warnings.filter(w => w.level !== 'info').map(w => w.code);

test('an undeclared overlap is reported; declaring it collapses it to a count', () => {
  const base = 'a = box(1, 1, 1)\nb = box(1, 1, 1) | move(0.5, 0, 0)\n';
  const bad = run(base);
  assert.deepEqual(codes(bad), ['INTERSECTING']);
  assert.match(bad.report.warnings[0].fix, /joint\("a", "b"\)/);
  for (const k of ['joint', 'layered', 'inset_in', 'fixed_to']) {
    const r = run(base + `${k}("a", "b")\n`);
    assert.deepEqual(codes(r), [], k); assert.equal(r.report.declared.total, 1); assert.equal(r.report.declared.byKind[k], 1); assert.equal(r.report.clean, true);
  }
});

test('allow_overlap is limited by depth', () => {
  const src = tol => `a = box(1, 1, 1)\nb = box(1, 1, 1) | move(0.99, 0, 0)\nallow_overlap("a", "b", ${tol})\n`;
  assert.deepEqual(codes(run(src(0.02))), []);
  assert.deepEqual(codes(run(src(0.001))), ['INTERSECTING']);
});

test('patterns: wildcards and whole assemblies; a pattern that matches nothing is reported', () => {
  const r = run('assembly chair()\n  seat = box(0.4, 0.04, 0.4) | move(0, 0.45, 0)\n  leg = box(0.04, 0.45, 0.04) | move(0, 0.225, 0)\n  joint("seat", "leg")\nend\nc_1 = chair()\nc_2 = chair() | move(0.1, 0, 0)\nlayered("c_*", "c_*")\njoint("nothing_*", "c_1")\n');
  assert.deepEqual(codes(r), ['RELATION_UNMATCHED']);
  assert.match(r.report.warnings[0].message, /nothing_\*/);
});

test('a relationship declared inside an assembly follows every instance', () => {
  const r = run('assembly chair()\n  seat = box(0.4, 0.04, 0.4) | move(0, 0.45, 0)\n  leg = box(0.04, 0.5, 0.04) | move(0, 0.25, 0)\n  joint("seat", "leg")\nend\nc_1 = chair()\nc_2 = chair() | move(2, 0, 0)\nc_3 = chair() | rot(0, 45, 0) | move(0, 0, 2)\nfloor = box(10, 0.1, 10) | move(0, -0.05, 0)\nrests_on("c_*", "floor")\n');
  assert.deepEqual(codes(r), []);
  assert.equal(r.report.declared.byKind.joint, 3);
});

test('attach implies the contact between what it connects', () => {
  const r = run('assembly desk()\n  top = box(1, 0.05, 0.5) | move(0, 0.75, 0)\n  base = box(0.9, 0.7, 0.4) | move(0, 0.35, 0)\n  anchor("spot", [0, 0.775, 0])\n  joint("top", "base")\nend\nassembly mug()\n  cup = cyl(0.04, 0.09, 24) | ground()\nend\nd = desk()\nm = mug() | attach(d.spot)\n');
  assert.deepEqual(codes(r), []);
  assert.ok(r.report.declared.byKind.attached >= 1);
});

test('a floating assembly is reported as one finding, naming how far it hangs', () => {
  const r = run('floor = box(4, 0.1, 4) | move(0, -0.05, 0)\nassembly lamp()\n  foot = cyl(0.1, 0.03, 24) | ground()\n  stem = cyl(0.01, 1, 24) | on(foot)\n  joint("foot", "stem")\nend\nl = lamp() | move(0, 0.04, 0)\n');
  const f = r.report.warnings.find(w => w.code === 'FLOATING' && w.part === 'l');
  assert.ok(f && f.part === 'l' && f.other === 'floor'); near(f.gap, 0.04); assert.match(f.fix, /rests_on\("l", "floor"\)/);
});
const near = (a, b, tol = 1e-4) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('broken geometry is listed first, ranked, with exact part names', () => {
  const r = run('a = box(1, 1, 1)\nb = box(1, 1, 1) | move(0.5, 0, 0)\nc = box(1, 1, 1) | move(5, 0, 0)\n');
  const ranks = r.report.warnings.map(w => w.rank); assert.deepEqual(ranks, ranks.map((_, i) => i + 1));
  assert.equal(r.report.warnings[0].code, 'INTERSECTING'); assert.deepEqual([r.report.warnings[0].part, r.report.warnings[0].other], ['a', 'b']);
  assert.ok(r.report.summary.unexpected >= 1 && r.report.timings.total >= 0);
});

test('the apartment fixture: a short, actionable report that finds exactly the planted faults', () => {
  const script = fs.readFileSync(new URL('./model-fixtures/apartment.pipe', import.meta.url), 'utf8');
  const r = run(script), rep = r.report;
  assert.ok(r.parts.length >= 190, 'a realistic number of parts');
  assert.ok(rep.summary.triangles >= 20000, `${rep.summary.triangles} triangles`);
  assert.ok(rep.declared.total > 200, 'intended contacts are collapsed to a count');
  const text = JSON.stringify(rep.warnings.map(w => [w.code, w.part, w.other]));
  for (const needle of ['fault_2_chair', 'fault_3_shelf', 'fault_1_lamp', 'fault_4_pillow', 'wardrobe.door_l', 'sofa_x.base']) assert.ok(text.includes(needle), needle + ' not found in ' + text);
  assert.ok(rep.warnings.length <= 8, `${rep.warnings.length} findings is too many`);
  assert.equal(rep.warnings.filter(w => w.level !== 'info').length, rep.summary.unexpected);
  assert.ok(rep.timings.total < 2500, `checks took ${rep.timings.total} ms`);
});

test('check() and the CLI: --json for agents, exit code 2 only for unexpected findings under --strict', () => {
  const c = check(fs.readFileSync(new URL('./model-fixtures/apartment.pipe', import.meta.url), 'utf8'), { render: false, svg: false });
  assert.ok(c.ok && !c.clean && c.counts.unexpected === c.findings.length && c.counts.declared > 200 && c.timings.total >= 0);
  assert.ok(c.findings.every(f => f.fix && f.rank));
  const cli = (args, input) => spawnSync(process.execPath, [fileURLToPath(new URL('./model.mjs', import.meta.url)), ...args], { input, encoding: 'utf8' });
  const fx = fileURLToPath(new URL('./model-fixtures/apartment.pipe', import.meta.url));
  assert.equal(cli([fx, '--strict']).status, 2);
  assert.equal(cli([fx]).status, 0);
  const j = JSON.parse(cli([fx, '--json']).stdout); assert.ok(j.findings.length && j.counts.declared > 200);
  const clean = 'a = box(1, 1, 1)\nb = box(1, 1, 1) | move(0.5, 0, 0)\njoint("a", "b")\n';
  assert.equal(cli(['-', '--strict'], clean).status, 0, 'declared relationships do not fail --strict');
  assert.equal(cli(['-', '--strict'], 'a = box(1, 1, 1)\nb = box(1, 1, 1) | move(0.5, 0, 0)\n').status, 2);
});

test('checks stay fast on a large model: 40 dense parts, 100k+ triangles', () => {
  let s = ''; for (let i = 0; i < 40; i++) s += `s_${i} = sphere(0.4, 120) | move(${(i % 8) * 1.1}, ${Math.floor(i / 8) * 1.1}, 0)\n`;
  const t = Date.now(), r = run(s); assert.ok(r.report.summary.triangles > 100000, String(r.report.summary.triangles));
  assert.ok(r.report.timings.pairs + r.report.timings.broadphase < 8000, JSON.stringify(r.report.timings)); assert.ok(Date.now() - t < 60000);
});
