#!/usr/bin/env node
// CLI for agents: build a model script headlessly, get a report, a GLB/STL/OBJ, a four-view PNG and a dimensioned SVG. No browser, no GPU.
//   node tools/model.mjs script.pipe --out x.glb --render x.png --svg x.svg --report
//   echo 'box(1,1,1) | bevel(0.1)' | node tools/model.mjs - --report --json
//   node tools/model.mjs --parts           (every example, part and scene)   node tools/model.mjs --part stairs   (print one)
//   node tools/model.mjs sketch.js --render x.png --out x.glb --json      (a p5 3D sketch: .js, or --p5; run headlessly, same outputs)
//   node tools/model.mjs part.pipe --bundle part.n0model.json              (script + meshes in one file the 3D page can open)   node tools/model.mjs --from part.n0model.json --out x.glb
//   node tools/model.mjs --functions        (the function list)   node tools/model.mjs --example gear   (print an example script)
// Exit code: 0 clean, 1 script error, 2 built but has findings (use --strict to treat findings as failure).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { COMMANDS, modelMain } from './model-cli.mjs';
import { check, model, functions, toGLB, toSTL, toOBJ } from '../src/model/agent.js';
import { EXAMPLES } from '../src/model/examples.js';
import { REGISTRY } from '../src/model/parts.js';
import { P5_EXAMPLES } from '../src/model/p5examples.js';
import { checkSketch, looksLikeSketch } from '../src/model/sketch.js';
import { readBundle, makeBundle, scriptForMeshes } from '../src/model/p5bridge.js';
import { modelItem, newProject, readProject, writeProject, updateObject, diagnose, listObjects } from '../src/model/project.js';

import {enforceCliAccess} from './cli-access.mjs';
await enforceCliAccess();

// The working commands (help, new, view, review, looks …) live in model-cli.mjs; the flag form below stays exactly as it was.
if (!process.argv[2] || process.argv[2] === '--help' || process.argv[2] === '-h') process.argv[2] = 'help';
if (COMMANDS.includes(process.argv[2])) {
  const code = await modelMain(process.argv.slice(2));
  // A large inspect/diff JSON report may still be queued when stdout is a pipe.
  // Wait until both streams have flushed before exit; preserve the command's status.
  await Promise.all([new Promise(resolve => process.stdout.write('', resolve)), new Promise(resolve => process.stderr.write('', resolve))]);
  process.exit(code);
}
const a = process.argv.slice(2), flag = n => a.includes('--' + n), val = n => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : null; };
if (flag('functions')) { for (const f of functions()) console.log(`${f.signature}${f.pipe ? '  (pipe)' : ''}: ${f.doc}`); process.exit(0); }
if (flag('parts')) { for (const p of [...EXAMPLES.map(e => ({ ...e, kind: 'example' })), ...REGISTRY]) console.log(`${p.id} (${p.kind}): ${p.about}`); for (const p of P5_EXAMPLES) console.log(`${p.id} (p5 sketch): ${p.about}`); process.exit(0); }
if (flag('example') || flag('part')) { const id = val('example') || val('part'), e = [...EXAMPLES, ...REGISTRY, ...P5_EXAMPLES].find(x => x.id === id); if (!e) { console.error('Try --parts for the list.'); process.exit(1); } console.log(e.script || e.sketch); process.exit(0); }
const VALUE = ['--project', '--update-project', '--object', '--out', '--render', '--svg', '--size', '--bundle', '--from', '--frames', '--seed', '--emit-script'];
const file = a.find((x, i) => !x.startsWith('--') && !VALUE.includes(a[i - 1]));
if (!file && !val('from')) { console.error('Usage: node tools/model.mjs script.pipe|sketch.js|- [--out x.glb|x.stl|x.obj] [--render x.png] [--svg x.svg] [--bundle x.n0model.json] [--report] [--json] [--strict] [--size 480] [--frames 1] [--seed 1]\n       node tools/model.mjs --from x.n0model.json [same outputs]'); process.exit(1); }
let src = '', sketchSrc = null, bundle = null;
if (val('from')) { const b = readBundle(fs.readFileSync(val('from'), 'utf8')); if (!b.ok) { console.error(b.reason); process.exit(1); } if (b.meshes && /^# meshes from a p5 sketch/.test(b.script)) { const h = scriptForMeshes(b.meshes); b.script = h.script; b.ids = h.ids; }   // a Lab bundle is rebuilt from its meshes, the same way the browser does it
  bundle = b; src = b.script; sketchSrc = b.sketch || null; }
else src = file === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(file, 'utf8');
const isSketch = !bundle && (flag('p5') || looksLikeSketch(src, file === '-' ? '' : file));
const size = +val('size') || 480, copts = { render: !!val('render'), svg: !!val('svg'), size, deflate: b => zlib.deflateSync(b) };
let c, script = src, meshes = bundle ? bundle.meshes : undefined;
if (isSketch) { c = checkSketch(src, { ...copts, frames: +val('frames') || 1, seed: val('seed') == null ? 1 : +val('seed') }); script = c.script; meshes = c.meshes; sketchSrc = src; }
else c = check(src, { ...copts, meshes });
if (val('render') && c.sheet) fs.writeFileSync(val('render'), c.sheet.png);
if (val('svg') && c.svg) fs.writeFileSync(val('svg'), c.svg);
if (val('emit-script')) fs.writeFileSync(val('emit-script'), script);
if (val('bundle') && c.ok) fs.writeFileSync(val('bundle'), JSON.stringify(makeBundle({ name: (file || 'model').replace(/^.*\//, '').replace(/\.[^.]*$/, ''), script, meshes: isSketch ? meshes : meshes, sketch: sketchSrc })) + '\n');
if (val('out') && c.ok) {
  const m = model(script, { meshes }), r = m._result, out = val('out'), ext = out.split('.').pop().toLowerCase();
  if (ext === 'glb') fs.writeFileSync(out, toGLB(r, { deflate: b => zlib.deflateSync(b) })); else if (ext === 'stl') fs.writeFileSync(out, toSTL(r)); else if (ext === 'obj') { const o = toOBJ(r); fs.writeFileSync(out, o.obj); if (o.mtl) fs.writeFileSync(out.replace(/\.obj$/, '.mtl'), o.mtl); } else { console.error('--out wants .glb, .stl or .obj'); process.exit(1); }
}
// native project: build an editable object into a new project, or update one named object in an existing one (place, look and other objects stay)
let proj = null;
if ((val('project') || val('update-project')) && !isSketch) {
  const m = model(script, { meshes }), r = m._result, name = val('object') || (bundle && bundle.name) || (file || 'Model').replace(/^.*\//, '').replace(/\.[^.]*$/, '');
  if (bundle && bundle.ids) r.ids = bundle.ids;
  if (!m.ok) proj = { ok: false, stage: 'build', next: 'Fix the script error above. The project file was not touched.' };
  else if (val('project')) { fs.writeFileSync(val('project'), newProject([modelItem({ name, script, meshes, link: bundle && bundle.link, partMap: r.ids })])); proj = { ok: true, wrote: val('project'), object: name, action: 'created' }; }
  else {
    try { const P = readProject(new Uint8Array(fs.readFileSync(val('update-project')))), u = updateObject(P, name, { script, meshes, partMap: r.ids }); if (!u.ok) proj = { ok: false, stage: u.stage, reason: u.reason, next: u.next, objects: listObjects(P.pj) }; else { fs.writeFileSync(val('update-project'), writeProject(P)); proj = { ok: true, wrote: val('update-project'), object: name, action: 'updated', kept: 'place, scale, look, paint and every other object' }; } }
    catch (e) { proj = { ok: false, stage: 'open', reason: String(e.message || e), next: 'Use a project file saved by n0ise 3D.' }; }
  }
  c.project = proj; c.diagnostics = diagnose(m.ok ? r : { ok: false, errors: c.errors }, { stage: m.ok ? undefined : 'build' });
  if (!proj.ok) { c.ok = c.ok && false; }
}
else if (flag('diagnose') && !isSketch) { const m = model(script, { meshes }); if (bundle && bundle.ids && m._result) m._result.ids = bundle.ids; c.diagnostics = diagnose(m._result); }
if (c.diagnostics) c.diagnostics.survives = { project: 'geometry, part names and ids, materials, the Lab link, place, look and the surface shader (Dither etc.) once set in 3D', glb: 'geometry, part names, base colours and metre scale; no surface shader, no Lab link, no editable source', preview: 'the CLI sheet is a flat-colour CPU render; it does not show the surface shader' };
if (flag('json')) { const { sheet, ...rest } = c; console.log(JSON.stringify({ kind: isSketch ? 'p5-sketch' : 'pipe', ...rest, ...(isSketch ? { script } : {}), sheet: sheet && { width: sheet.width, height: sheet.height, layout: sheet.layout, file: val('render') }, files: { render: val('render') || undefined, svg: val('svg') || undefined, out: val('out') || undefined, bundle: val('bundle') || undefined } }, null, 1)); }
else {
  console.log(c.summary);
  if (isSketch && c.sketch) { for (const l of c.sketch.logs.slice(0, 20)) console.log('log: ' + l); console.log(`sketch made ${c.sketch.meshes.length} mesh${c.sketch.meshes.length === 1 ? '' : 'es'}: ${c.sketch.meshes.map(m => m.name + ' (' + m.triangles + ' tris)').join(', ')}`); }
  for (const e of c.errors) { console.log(`\nerror line ${e.line}:${e.col}  ${e.message}${e.hint ? ' ' + e.hint : ''}`); if (e.snippet) console.log(e.snippet); if (e.suggestion) console.log(`fix: replace "${e.suggestion.replace}" with "${e.suggestion.with}"`); if (e.expected) console.log('expected: ' + e.expected); }
  if (flag('report') || !c.ok) { for (const l of c.report || []) console.log(l); }
  const shown = c.findings.filter(x => x.level !== 'error'), cap = flag('all') ? 1e9 : 15;
  if (c.counts && c.counts.declared) console.log(`${shown.length} unexpected finding${shown.length === 1 ? '' : 's'}, ${c.counts.declared} declared contact${c.counts.declared === 1 ? '' : 's'} ignored. Checks took ${c.timings.total} ms (${c.timings.triangles} triangles).`);
  for (const f of shown.slice(0, cap)) console.log(`${f.level} ${f.code}${f.part ? ' (' + f.part + ')' : ''}: ${f.message}${f.fix ? '\n  fix: ' + f.fix : ''}`);
}
if (!flag('json') && c.findings.filter(x => x.level !== 'error').length > 15 && !flag('all')) console.log(`… ${c.findings.filter(x => x.level !== 'error').length - 15} more ranked lower; add --all to list them or --json for agents.`);
if (c.project && !flag('json')) console.log(c.project.ok ? `${c.project.action} "${c.project.object}" in ${c.project.wrote}` : `project not written (${c.project.stage}): ${c.project.reason || ''} ${c.project.next}`);
process.exit(c.ok ? (c.findings.length && flag('strict') ? 2 : 0) : 1);
