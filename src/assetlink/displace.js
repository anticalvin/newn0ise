// Height displacement for linked assets: the Rust/WASM kernel (assets/engine/displaceworker.js, off the main thread) with an identical JS fallback.
// One job = full buffers (mesh + height samples) in, full buffers out. A newer job makes every older result stale, so a fast slider never shows old geometry.
export const LIMITS = { verts: 1 << 20, tris: 1 << 21, samples: 1 << 22 };

function sample(map, w, h, u, v) {
  const cl = t => (t < 0 ? 0 : t > 1 ? 1 : t), x = cl(u) * (w - 1), y = cl(v) * (h - 1);
  const x0 = Math.min(Math.floor(x), w - 1), y0 = Math.min(Math.floor(y), h - 1), x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1), fx = x - x0, fy = y - y0;
  const a = map[y0 * w + x0] + (map[y0 * w + x1] - map[y0 * w + x0]) * fx, b = map[y1 * w + x0] + (map[y1 * w + x1] - map[y1 * w + x0]) * fx;
  return a + (b - a) * fy;
}
/** Same algorithm as engine/crates/n0-scene/src/displace.rs. Returns {pos, nor} (Float32Array, 3 per vertex). */
export function displaceJs(pos, dir, uv, idx, map, w, h, amount) {
  const n = pos.length / 3;
  if (pos.length % 3 || dir.length !== pos.length || uv.length !== n * 2 || idx.length % 3) throw new Error('mesh buffers have mismatched lengths');
  if (w < 2 || h < 2 || map.length !== w * h) throw new Error('height map needs at least 2x2 samples and w*h values');
  if (n > LIMITS.verts || idx.length / 3 > LIMITS.tris) throw new Error('mesh is over the displacement limit (1M vertices, 2M triangles)');
  if (map.length > LIMITS.samples) throw new Error('height map is over 4M samples');
  for (let i = 0; i < idx.length; i++) if (idx[i] >= n) throw new Error('a triangle index points past the last vertex');
  const p = new Float32Array(pos.length), nor = new Float32Array(pos.length);
  for (let i = 0; i < n; i++) { const s = sample(map, w, h, uv[i * 2], uv[i * 2 + 1]) * amount; p[i * 3] = pos[i * 3] + dir[i * 3] * s; p[i * 3 + 1] = pos[i * 3 + 1] + dir[i * 3 + 1] * s; p[i * 3 + 2] = pos[i * 3 + 2] + dir[i * 3 + 2] * s; }
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const o of [a, b, c]) { nor[o] += nx; nor[o + 1] += ny; nor[o + 2] += nz; }
  }
  for (let i = 0; i < n; i++) { const x = nor[i * 3], y = nor[i * 3 + 1], z = nor[i * 3 + 2], l = Math.hypot(x, y, z) || 1; nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l; }
  return { pos: p, nor };
}

/** A displacer owns one worker. run() resolves {pos, nor, via, ms} or {stale:true} when a newer run() started first. mode 'js' skips the worker (used to compare). */
export function createDisplacer({ workerUrl = 'assets/engine/displaceworker.js?v=1', mode = 'worker', timeoutMs = 8000 } = {}) {
  const D = { mode, via: null, error: null, last: null, jobs: 0, stale: 0 };
  let worker = null, seq = 0; const waiting = new Map();
  const fail = (why) => { D.error = why; D.mode = 'js'; if (worker) { try { worker.terminate(); } catch (e) { /* gone */ } worker = null; } for (const [id, w] of waiting) { waiting.delete(id); w.fallback(); } };
  const start = () => {
    if (worker || D.mode !== 'worker') return worker;
    try {
      worker = new Worker(workerUrl, { type: 'module' });
      worker.onmessage = e => { const m = e.data, w = waiting.get(m.id); if (!w) return; waiting.delete(m.id); clearTimeout(w.timer); if (m.error) { D.error = m.error; w.fallback(); } else w.done(m); };
      worker.onerror = e => fail('The displacement worker could not start (' + (e.message || 'blocked') + ').');
    } catch (e) { fail('This browser blocked the displacement worker (' + (e.message || e) + ').'); }
    return worker;
  };
  D.run = (inputs, amount) => {
    const id = ++seq, t0 = performance.now(), { pos, dir, uv, idx, map, w, h } = inputs; D.jobs++;
    const viaJs = () => new Promise((res, rej) => { setTimeout(() => { try { const r = displaceJs(pos, dir, uv, idx, map, w, h, amount); const ms = performance.now() - t0; D.via = 'js'; D.last = { via: 'js', ms, computeMs: ms }; res(id === seq ? { ...r, via: 'js', ms } : (D.stale++, { stale: true })); } catch (err) { rej(err); } }, 0); });
    if (D.mode !== 'worker' || !start()) return viaJs();
    return new Promise((res, rej) => {
      const rec = {
        done: m => { if (id !== seq) { D.stale++; res({ stale: true }); return; } const n = pos.length, ms = performance.now() - t0; D.via = 'worker'; D.last = { via: 'worker', ms, computeMs: m.ms }; res({ pos: m.out.subarray(0, n), nor: m.out.subarray(n), via: 'worker', ms }); },
        fallback: () => viaJs().then(res, rej), timer: setTimeout(() => { if (waiting.has(id)) { waiting.delete(id); D.error = 'The displacement worker did not answer in time.'; D.mode = 'js'; rec.fallback(); } }, timeoutMs),
      };
      waiting.set(id, rec);
      worker.postMessage({ id, pos, dir, uv, idx, map, w, h, amount });
    });
  };
  D.dispose = () => { if (worker) worker.terminate(); worker = null; };
  return D;
}
