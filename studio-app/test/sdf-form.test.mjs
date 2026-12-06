import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runForm } from '../../tools/n0form-test.mjs';
import { validateFormFile, defaultsOf } from '../../src/form-schema.js';
import { API_VERSION, OPS } from '../../src/form-runtime.js';
import { SDF_SRC } from '../../src/sdf/embed.js';
import { buildSdf } from '../../tools/sdf-embed.mjs';

const forms = readdirSync('forms').filter(f => /^sdf-.*\.n0form$/.test(f));
test('FORM API is version 2 and lists the sdf operation', () => { assert.equal(API_VERSION, 2); assert.ok(OPS.includes('sdf')); });
test('three SDF example files ship', () => { assert.deepEqual(forms.sort(), ['sdf-creature.n0form', 'sdf-helmet.n0form', 'sdf-liquid-logo.n0form']); });
for (const f of forms) test('example ' + f + ' validates, runs, and is deterministic', () => {
  const v = validateFormFile(readFileSync('forms/' + f, 'utf8')); assert.ok(v.ok, JSON.stringify(v.report));
  const a = runForm(v.doc.code, { seed: v.doc.seed, params: defaultsOf(v.doc.params) }), b = runForm(v.doc.code, { seed: v.doc.seed, params: defaultsOf(v.doc.params) });
  assert.ok(a.ok, JSON.stringify(a.error)); assert.equal(a.hash, b.hash); assert.ok(a.stats.vertices > 500 && a.stats.vertices < 400000);
});
test('changing a parameter changes the geometry', () => {
  const v = validateFormFile(readFileSync('forms/sdf-creature.n0form', 'utf8')), d = defaultsOf(v.doc.params);
  assert.notEqual(runForm(v.doc.code, { seed: 3, params: d }).hash, runForm(v.doc.code, { seed: 3, params: { ...d, blend: 0.05 } }).hash);
});
test('a version 1 file still runs on the version 2 runtime', () => {
  const v = validateFormFile(readFileSync('forms/swarm.n0form', 'utf8')); assert.ok(v.ok);
  assert.ok(runForm(v.doc.code, { seed: v.doc.seed, params: defaultsOf(v.doc.params) }).ok);
});
test('limits: a huge sdf stops with a message, a bad recipe says what is wrong', () => {
  const code = n => `export default function create({geometry}){geometry.sdf(${n});return geometry;}`;
  const bad = runForm(code(`{tree:{t:'blob'}}`), {}); assert.equal(bad.ok, false); assert.match(bad.error.message, /not a shape/);
  const empty = runForm(code(`{tree:{t:'subtract',children:[{t:'sphere',r:.2},{t:'sphere',r:1}]},bounds:[-1,-1,-1,1,1,1]}`), {}); assert.equal(empty.ok, false); assert.match(empty.error.message, /empty/);
  const big = runForm(`export default function create({geometry}){for(let i=0;i<12;i++)geometry.sdf({tree:{t:'sphere',r:100,pos:[i*10,0,0]},res:120,bounds:[-100,-100,-100,100,100,100]});return geometry;}`, { ms: 60000 });
  assert.equal(big.ok, false); assert.equal(big.error.limit, 'vertices'); assert.match(big.error.message, /Lower the counts/);
});
test('the worker embed is in sync with src/sdf (run node tools/sdf-embed.mjs after editing src/sdf)', async () => {
  const { embed } = await buildSdf({ write: false }); assert.ok(embed.includes(JSON.stringify(SDF_SRC.slice(0, 200)).slice(1, -1).slice(0, 60)));
  assert.equal(embed, readFileSync('src/sdf/embed.js', 'utf8'));
});
