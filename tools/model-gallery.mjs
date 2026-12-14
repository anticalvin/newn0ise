// Renders every example, part and scene to a four-view PNG and writes docs/model-gallery/index.html. Run: node tools/model-gallery.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
import { model, renderSheet } from '../src/model/agent.js';
import { EXAMPLES } from '../src/model/examples.js';
import { REGISTRY } from '../src/model/parts.js';

const dir = new URL('../docs/model-gallery/', import.meta.url); fs.mkdirSync(dir, { recursive: true });
const all = [...EXAMPLES.map(e => ({ ...e, kind: 'example' })), ...REGISTRY], esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
let cards = '';
for (const e of all) {
  const m = model(e.script); if (!m.ok) { console.error(e.id, m.errors[0].message); process.exit(1); }
  const s = renderSheet(m._result, { size: 320, deflate: b => zlib.deflateSync(b) }); fs.writeFileSync(new URL(e.id + '.png', dir), s.png);
  cards += `<article><h2>${esc(e.title)} <small>${e.kind}</small></h2><p>${esc(e.about)}</p><img src="${e.id}.png" width="480" alt="Front, side, top and isometric views of ${esc(e.title)}"><p class="meta">${m.meshes.length} part${m.meshes.length === 1 ? '' : 's'} · ${m.meshes.reduce((a, x) => a + x.triangles, 0)} triangles · ${m.report ? m.report.size.join(' × ') : ''} m</p><details><summary>Script</summary><pre>${esc(e.script)}</pre></details></article>\n`;
}
fs.writeFileSync(new URL('index.html', dir), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Model gallery</title>
<style>body{font:15px/1.5 system-ui,sans-serif;background:#111;color:#eee;margin:0;padding:24px}main{max-width:1100px;margin:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px}article{background:#1b1b1b;border:1px solid #333;border-radius:14px;padding:16px}h1{max-width:1100px;margin:0 auto 16px}h2{margin:0;font-size:17px}small{opacity:.6;font-weight:400}img{width:100%;height:auto;border-radius:8px;background:#f6f6f6}.meta{opacity:.7;font-size:13px}pre{overflow:auto;font-size:12px}summary{min-height:44px;display:flex;align-items:center;cursor:pointer}</style>
<h1>Model gallery</h1><p style="max-width:1100px;margin:0 auto 20px;opacity:.75">Every example, part and scene, rendered headlessly by <code>node tools/model.mjs --render</code>. Layout of each sheet: front, side / top, iso. Regenerate with <code>node tools/model-gallery.mjs</code>.</p><main>\n${cards}</main></html>\n`);
console.log('gallery:', all.length, 'models');
