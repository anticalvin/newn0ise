// Renders every example, part and scene to a four-view PNG and writes docs/model-gallery/index.html. Run: node tools/model-gallery.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
import { model, renderSheet } from '../src/model/agent.js';
import { EXAMPLES } from '../src/model/examples.js';
import { REGISTRY } from '../src/model/parts.js';
import { P5_EXAMPLES } from '../src/model/p5examples.js';
import { checkSketch } from '../src/model/sketch.js';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const dir = new URL('../docs/model-gallery/', import.meta.url); fs.mkdirSync(dir, { recursive: true });
const JPG = new Set(['chair', 'desk_lamp', 'gear_set', 'tower', 'kitchen']);   // the detailed examples are small JPGs; the rest stay PNG
const jpg = (png, out) => { const t = path.join(os.tmpdir(), 'n0g-' + process.pid + '.png'); fs.writeFileSync(t, png); try { execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '72', t, '--out', out], { stdio: 'ignore' }); return true; } catch { return false; } finally { fs.rmSync(t, { force: true }); } };
const all = [...EXAMPLES.map(e => ({ ...e, kind: 'example' })), ...REGISTRY], esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
let cards = '';
for (const e of all) {
  const m = model(e.script); if (!m.ok) { console.error(e.id, m.errors[0].message); process.exit(1); }
  const s = renderSheet(m._result, { size: JPG.has(e.id) ? 560 : 320, deflate: b => zlib.deflateSync(b) }); let img = e.id + '.png';
  if (JPG.has(e.id) && jpg(s.png, new URL(e.id + '.jpg', dir).pathname)) img = e.id + '.jpg'; else fs.writeFileSync(new URL(e.id + '.png', dir), s.png);
  cards += `<article><h2>${esc(e.title)} <small>${e.kind}</small></h2><p>${esc(e.about)}</p><img src="${img}" width="480" alt="Front, side, top and isometric views of ${esc(e.title)}"><p class="meta">${m.meshes.length} part${m.meshes.length === 1 ? '' : 's'} · ${m.meshes.reduce((a, x) => a + x.triangles, 0)} triangles · ${m.report ? m.report.size.join(' × ') : ''} m</p><details><summary>Script</summary><pre>${esc(e.script)}</pre></details></article>\n`;
}
for (const e of P5_EXAMPLES) {   // p5 sketches: run headlessly, render the meshes they publish
  const c = checkSketch(e.sketch, { render: false, svg: false }); if (!c.ok) { console.error(e.id, JSON.stringify(c.errors[0])); process.exit(1); }
  const m = model(c.script, { meshes: c.meshes }); const s = renderSheet(m._result, { size: 560, deflate: b => zlib.deflateSync(b) }); const img = jpg(s.png, new URL(e.id + '.jpg', dir).pathname) ? e.id + '.jpg' : (fs.writeFileSync(new URL(e.id + '.png', dir), s.png), e.id + '.png');
  fs.writeFileSync(new URL('sketches/' + e.id + '.js', dir), e.sketch);
  cards += `<article><h2>${esc(e.title)} <small>p5 sketch</small></h2><p>${esc(e.about)}</p><img src="${img}" width="480" alt="Four views of ${esc(e.title)}"><p class="meta">${m.meshes.length} parts · ${m.meshes.reduce((a, x) => a + x.triangles, 0)} triangles</p><details><summary>Sketch</summary><pre>${esc(e.sketch)}</pre></details></article>\n`;
}
fs.writeFileSync(new URL('index.html', dir), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Model gallery</title>
<style>body{font:15px/1.5 system-ui,sans-serif;background:#111;color:#eee;margin:0;padding:24px}main{max-width:1100px;margin:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px}article{background:#1b1b1b;border:1px solid #333;border-radius:14px;padding:16px}h1{max-width:1100px;margin:0 auto 16px}h2{margin:0;font-size:17px}small{opacity:.6;font-weight:400}img{width:100%;height:auto;border-radius:8px;background:#f6f6f6}.meta{opacity:.7;font-size:13px}pre{overflow:auto;font-size:12px}summary{min-height:44px;display:flex;align-items:center;cursor:pointer}</style>
<h1>Model gallery</h1><p style="max-width:1100px;margin:0 auto 20px;opacity:.75">Every example, part and scene, rendered headlessly by <code>node tools/model.mjs --render</code>. Layout of each sheet: front, side / top, iso. Regenerate with <code>node tools/model-gallery.mjs</code>.</p><main>\n${cards}</main></html>\n`);
console.log('gallery:', all.length + P5_EXAMPLES.length, 'models');
