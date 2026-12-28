// window.N0Model: the same entry point agents use in Node, available in the browser console of the 3D page and Core.
//   N0Model.model(script)            -> {ok, meshes, report, errors}      N0Model.check(script, {render:false}) -> findings, summary, sheet (PNG bytes), svg
//   N0Model.png(script)              -> a data: URL of the four-view sheet  N0Model.place(script, {name}) -> put it in the open scene (3D page or Core)
//   N0Model.inspect(script, opts)   -> part inventory with topology, metric sizes and per-material detail
//   N0Model.photo(script, opts)     -> {url, cameraFrames, width, height, ...}, the same macro/material renderer as the CLI
//   N0Model.parts / N0Model.functions() -> the part registry and the function list
//   N0Model.bundle() / N0Model.load(bundle) -> the open Model tab as a {script, meshes} bundle and back (the same file tools/model.mjs --bundle writes)
import { model, check, functions } from './agent.js';
import { REGISTRY } from './parts.js';
import { renderSheet } from './render.js';
import { photoSheet } from './photo.js';
import { inspectionReport } from './inspection.js';
import { recipeParameters, rewriteRecipeParameters } from './recipe-parameters.js';
import { makeBundle, readBundle, evaluateMeshes, scriptForMeshes } from './p5bridge.js';

export function installN0Model(host = {}) {
  const w = typeof window !== 'undefined' ? window : globalThis;
  const urlOf = bytes => { let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return 'data:image/png;base64,' + btoa(bin); };
  const api = {
    model, check, functions, parts: REGISTRY, parameters: recipeParameters, rewriteParameters: rewriteRecipeParameters,
    png(script, o = {}) { const r = model(script); if (!r.ok) return null; return urlOf(renderSheet(r._result, o).png); },
    inspect(script, o = {}) { const r = model(script, { lint: false, meshes: o.meshes }); if (!r.ok) return { ok: false, errors: r.errors }; return { ok: true, ...inspectionReport(r._result, o) }; },
    photo(script, o = {}) {
      const r = model(script, { lint: false, meshes: o.meshes }); if (!r.ok) return { ok: false, errors: r.errors };
      const views = (o.views || [o.view || 'hero']).map(v => typeof v === 'string' ? { view: v } : v), { png, ...meta } = photoSheet(r._result, views, o);
      return { ok: true, url: urlOf(png), ...meta };
    },
    async place(script, o = {}) {
      const c = check(script, { render: false, svg: false }); if (!c.ok) return { ok: false, errors: c.errors, findings: c.findings };
      if (w.n0 && w.n0.exec) { const f = (w.n0.app && w.n0.app.focusPoint) ? w.n0.app.focusPoint() : { x: 0, z: 0 }; return w.n0.exec({ cmd: 'modelscript.build', id: o.id || o.name, name: o.name, script, place: o.at || [Math.round(f.x), Math.round(f.z)] }); }
      if (w.__model) { w.__model.setSource(script, o.name); w.__model.place(); return { ok: true, msg: 'Added to the 3D scene.' }; }
      return { ok: false, msg: 'Open the 3D page or Core first.' };
    },
    // round trip: read what the Model tab holds as a bundle {format, name, script, meshes}, or load one back in (a bundle object/JSON text, or plain script text)
    bundle() { const P = w.__model; return P ? makeBundle({ name: P.name, script: P.src, meshes: P.meshes }) : null; },
    load(b, name) { const P = w.__model; if (!P) return { ok: false, msg: 'Open the 3D page first.' }; const ok = P.importText(typeof b === 'string' ? b : JSON.stringify(b), name || ''); return { ok: ok !== false }; },
    meshes(list) { return scriptForMeshes(list); }, readBundle, evaluateMeshes,
    ...host,
  };
  w.N0Model = api; return api;
}
