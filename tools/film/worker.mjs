/* One render thread. Holds a Tracer with the film loaded and draws whatever rows or frames it is asked for. */
import {parentPort, workerData} from 'node:worker_threads';
import {readFileSync} from 'node:fs';
import init, {Tracer} from '../../assets/engine/trace/n0trace.js';
import {load, copies} from '../../src/film/load.js';
await init({module_or_path: readFileSync(new URL('../../assets/engine/trace/n0trace_bg.wasm', import.meta.url))});
const b = workerData.bundle; let t = null, W = 0, H = 0;
const size = (w, h) => { if (t && W === w && H === h) return; t?.free(); t = new Tracer(w, h); W = w; H = h; load(t, b); };
const NONE = new Float32Array(0);
function begin(j) { size(j.w, j.h); if (j.moving) copies(t, b.copies, j.moving); t.set_weather(b.wet, b.lit, j.time, j.clamp ?? 0); t.set_max_bounces(j.bounces); t.set_camera(j.cam); if (j.camMove) t.set_camera_motion(j.camMove); t.set_frame(j.frame ?? 1); t.set_stop(j.stop ?? 0); t.reset(); }
parentPort.on('message', j => { try {
  if (j.type === 'measure') { begin({...j, bounces: 4, stop: 0}); t.render(j.passes); parentPort.postMessage({id: j.id, ev: t.auto_exposure(j.key)}); }
  else if (j.type === 'rows') { begin(j); const end = Date.now() + (j.seconds || 1e9) * 1000; let n = 0; for (; n < j.passes;) { for (const [a, z] of j.rows) t.render_rows(a, z); t.finish_pass(); n++; if (n % 4 === 0) { parentPort.postMessage({id: j.id, progress: n / j.passes}); if (Date.now() > end) break; } } const parts = j.rows.map(([a, z]) => [a, t.band_data(a, z)]); parentPort.postMessage({id: j.id, parts, passes: n}, parts.map(p => p[1].buffer)); }
  else if (j.type === 'finish') { size(j.w, j.h); for (const [a, d] of j.parts) t.put_band(a, d); t.set_samples(j.passes); const rgba = t.grade(j.denoise, j.grade), depth = j.depth ? t.depth_map() : NONE; parentPort.postMessage({id: j.id, rgba, depth}, [rgba.buffer]); }
  else if (j.type === 'frame') { begin(j); t.render(j.passes); const rgba = t.grade(j.denoise, j.grade); parentPort.postMessage({id: j.id, rgba}, [rgba.buffer]); }
} catch (e) { parentPort.postMessage({id: j.id, error: String(e?.stack || e)}); } });
parentPort.postMessage({ready: true, tris: 0});
