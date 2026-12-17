// window.N0Model: the same entry point agents use in Node, available in the browser console of the 3D page and Core.
//   N0Model.model(script)            -> {ok, meshes, report, errors}      N0Model.check(script, {render:false}) -> findings, summary, sheet (PNG bytes), svg
//   N0Model.png(script)              -> a data: URL of the four-view sheet  N0Model.place(script, {name}) -> put it in the open scene (3D page or Core)
//   N0Model.parts / N0Model.functions() -> the part registry and the function list
//   N0Model.bundle() / N0Model.load(bundle) -> the open Model tab as a {script, meshes} bundle and back (the same file tools/model.mjs --bundle writes)
import { model, check, functions } from './agent.js';
import { REGISTRY } from './parts.js';
import { renderSheet } from './render.js';
import { makeBundle, readBundle, evaluateMeshes, scriptForMeshes } from './p5bridge.js';

export function installN0Model(host = {}) {
  const w = typeof window !== 'undefined' ? window : globalThis;
  const api = {
    model, check, functions, parts: REGISTRY,
    png(script, o = {}) { const r = model(script); if (!r.ok) return null; const s = renderSheet(r._result, o); let bin = ''; for (let i = 0; i < s.png.length; i += 0x8000) bin += String.fromCharCode.apply(null, s.png.subarray(i, i + 0x8000)); return 'data:image/png;base64,' + btoa(bin); },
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
