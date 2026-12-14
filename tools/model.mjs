#!/usr/bin/env node
// CLI for agents: build a model script headlessly, get a report, a GLB/STL/OBJ, a four-view PNG and a dimensioned SVG. No browser, no GPU.
//   node tools/model.mjs script.pipe --out x.glb --render x.png --svg x.svg --report
//   echo 'box(1,1,1) | bevel(0.1)' | node tools/model.mjs - --report --json
//   node tools/model.mjs --parts           (every example, part and scene)   node tools/model.mjs --part stairs   (print one)
//   node tools/model.mjs --functions        (the function list)   node tools/model.mjs --example gear   (print an example script)
// Exit code: 0 clean, 1 script error, 2 built but has findings (use --strict to treat findings as failure).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { check, model, functions, toGLB, toSTL, toOBJ } from '../src/model/agent.js';
import { EXAMPLES } from '../src/model/examples.js';
import { REGISTRY } from '../src/model/parts.js';

const a = process.argv.slice(2), flag = n => a.includes('--' + n), val = n => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : null; };
if (flag('functions')) { for (const f of functions()) console.log(`${f.signature}${f.pipe ? '  (pipe)' : ''}: ${f.doc}`); process.exit(0); }
if (flag('parts')) { for (const p of [...EXAMPLES.map(e => ({ ...e, kind: 'example' })), ...REGISTRY]) console.log(`${p.id} (${p.kind}): ${p.about}`); process.exit(0); }
if (flag('example') || flag('part')) { const id = val('example') || val('part'), e = [...EXAMPLES, ...REGISTRY].find(x => x.id === id); if (!e) { console.error('Try --parts for the list.'); process.exit(1); } console.log(e.script); process.exit(0); }
const file = a.find((x, i) => !x.startsWith('--') && !['--out', '--render', '--svg', '--size'].includes(a[i - 1]));
if (!file) { console.error('Usage: node tools/model.mjs script.pipe|- [--out x.glb|x.stl|x.obj] [--render x.png] [--svg x.svg] [--report] [--json] [--strict] [--size 480]'); process.exit(1); }
const src = file === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(file, 'utf8');
const wantRender = !!val('render'), c = check(src, { render: wantRender, svg: !!val('svg'), size: +val('size') || 480, deflate: b => zlib.deflateSync(b) });
if (val('render') && c.sheet) fs.writeFileSync(val('render'), c.sheet.png);
if (val('svg') && c.svg) fs.writeFileSync(val('svg'), c.svg);
if (val('out') && c.ok) {
  const m = model(src), r = m._result, out = val('out'), ext = out.split('.').pop().toLowerCase();
  if (ext === 'glb') fs.writeFileSync(out, toGLB(r)); else if (ext === 'stl') fs.writeFileSync(out, toSTL(r)); else if (ext === 'obj') { const o = toOBJ(r); fs.writeFileSync(out, o.obj); if (o.mtl) fs.writeFileSync(out.replace(/\.obj$/, '.mtl'), o.mtl); } else { console.error('--out wants .glb, .stl or .obj'); process.exit(1); }
}
if (flag('json')) { const { sheet, ...rest } = c; console.log(JSON.stringify({ ...rest, sheet: sheet && { width: sheet.width, height: sheet.height, layout: sheet.layout, file: val('render') } }, null, 1)); }
else {
  console.log(c.summary);
  for (const e of c.errors) { console.log(`\nerror line ${e.line}:${e.col}  ${e.message}${e.hint ? ' ' + e.hint : ''}`); if (e.snippet) console.log(e.snippet); if (e.suggestion) console.log(`fix: replace "${e.suggestion.replace}" with "${e.suggestion.with}"`); if (e.expected) console.log('expected: ' + e.expected); }
  if (flag('report') || !c.ok) { for (const l of c.report || []) console.log(l); }
  for (const f of c.findings.filter(x => x.level !== 'error')) console.log(`${f.level} ${f.code}${f.part ? ' (' + f.part + ')' : ''}: ${f.message}${f.fix ? '\n  fix: ' + f.fix : ''}`);
}
process.exit(c.ok ? (c.findings.length && flag('strict') ? 2 : 0) : 1);
