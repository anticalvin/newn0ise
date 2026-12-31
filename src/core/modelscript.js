// Scripted models in Core: write a short script (src/model, the same language as the 3D page), get a real model resource.
//   modelscript.build     script → GLB → the model importer → a model resource you can place, with the script kept on the model
//   modelscript.get/list  read a script back, list the scripted models
//   modelscript.examples  the worked examples and model families
// The script is stored in the model's metadata, so it travels with the project (.n0project) and can be edited and rebuilt.
// Rebuilding under the same id replaces the geometry; entities already in the scene keep the old shape until the scene is reloaded.
import { evaluate } from '../model/eval.js';
import { formatReport } from '../model/lint.js';
import { toGLB } from '../model/export.js';
import { EXAMPLES } from '../model/examples.js';
import { installN0Model } from '../model/global.js';

if (typeof window !== 'undefined') installN0Model();   // window.N0Model for agents in the console

export const MODELSCRIPT_COMMANDS = {
  'modelscript.build': '{id?, name?, script, place?:[x,z], collider?:"mesh"|"bbox"|"none"} → Promise: evaluate the script (see docs/MODELING.md), make a model resource from it and keep the script. Errors come back with line and col. Rebuilds the model if the id was built before.',
  'modelscript.get': '{id} → {script, name, size} of a scripted model.',
  'modelscript.list': '{} → the scripted models in this browser.',
  'modelscript.examples': '{id?} → the worked example and model-family scripts, or one by id.',
};

const slug = s => String(s || 'model').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+/, '').replace(/-+$/, '').slice(0, 36) || 'model';
const fail = (code, msg, extra) => ({ ok: false, code, msg, ...(extra || {}) });

export async function modelScriptCommand(app, core, c) {
  const I = app.importer;
  const scripted = () => (I && I.list ? I.list() : []).filter(m => typeof m.script === 'string');
  switch (c.cmd) {
    case 'modelscript.examples': {
      if (c.id) { const e = EXAMPLES.find(x => x.id === c.id); return e ? { ok: true, id: e.id, title: e.title, about: e.about, ...(e.variantFamily ? { variantFamily: e.variantFamily, sourceExample: e.sourceExample } : {}), script: e.script } : fail('modelscript.example', `No example "${c.id}". Use ${EXAMPLES.map(x => x.id).join(', ')}.`); }
      return { ok: true, examples: EXAMPLES.map(e => ({ id: e.id, title: e.title, about: e.about, ...(e.variantFamily ? { variantFamily: e.variantFamily, sourceExample: e.sourceExample } : {}) })) };
    }
    case 'modelscript.list': return { ok: true, models: scripted().map(m => ({ id: m.id, name: m.name, size: m.size, tris: m.tris })) };
    case 'modelscript.get': { const m = scripted().find(x => x.id === c.id); return m ? { ok: true, id: m.id, name: m.name, script: m.script, size: m.size } : fail('modelscript.unknown', `"${c.id}" is not a scripted model. Run {"cmd":"modelscript.list"}.`); }
    case 'modelscript.build': {
      if (typeof c.script !== 'string' || !c.script.trim()) return fail('modelscript.script', 'Give the script as text, for example "box(1, 1, 1) | bevel(0.05)".', { path: 'script' });
      if (c.script.length > 60000) return fail('modelscript.size', 'The script is over 60,000 characters. Split it into smaller models.', { path: 'script' });
      const r = evaluate(c.script);
      if (!r.ok) { const e = r.errors[0]; return fail('modelscript.error', `Line ${e.line}: ${e.message}${e.hint ? ' ' + e.hint : ''}`, { line: e.line, col: e.col, errors: r.errors.map(x => ({ line: x.line, col: x.col, message: x.message, hint: x.hint })) }); }
      if (!r.parts.length) return fail('modelscript.empty', 'The script makes no shapes. Name one, for example: base = box(2, 1, 1).', { path: 'script' });
      const bytes = toGLB(r), id = slug(c.id || c.name), name = String(c.name || c.id || 'Model').slice(0, 60);
      const have = I.items.get(id), report = formatReport(r.report);
      let out;
      try {
        if (have && typeof have.meta.script !== 'string') return fail('modelscript.taken', `"${id}" is an imported model, not a scripted one. Pick another id.`, { path: 'id' });
        if (have) { const meta = { ...have.meta, name, script: c.script, size: r.report.size.map(v => +v.toFixed(3)), tris: r.parts.reduce((s, p) => s + p.mesh.idx.length / 3, 0) }; await I.replace(id, meta, bytes); out = { ok: true, id, replaced: true }; }
        else {
          const imp = await I.import({ id, name, bytes, license: 'own', scale: 1, category: 'Scripted', tags: ['scripted'], collider: ['mesh', 'bbox', 'none'].includes(c.collider) ? c.collider : 'mesh', autoscale: false });
          if (!imp.ok) return imp;
          const it = I.items.get(imp.id); await I.replace(imp.id, { ...it.meta, script: c.script }, it.bytes); out = { ok: true, id: imp.id, size: imp.size, tris: imp.tris };
        }
      } catch (e) { return fail(e.code || 'modelscript.import', e.message); }
      const m = I.items.get(out.id).meta; out.size = m.size; out.tris = m.tris; out.parts = r.parts.map(p => p.name); out.report = report; out.warnings = (r.warnings || []).filter(w => w.level !== 'info').map(w => w.message);
      if (c.place) { const p = core.exec({ cmd: 'asset.place', assetId: out.id, at: c.place }); out.entity = p.id; if (!p.ok) out.warning = p.msg; }
      out.msg = `${out.replaced ? 'Rebuilt' : 'Made'} ${name} (${out.size.join(' x ')} m, ${out.tris} triangles).` + (out.replaced ? ' Instances already in the scene keep the old shape until the scene reloads.' : ' Place it with {"cmd":"asset.place","assetId":"' + out.id + '","at":[0,0]}.');
      return out;
    }
  }
  return fail('modelscript.unknown', 'Unknown modelscript command.');
}
