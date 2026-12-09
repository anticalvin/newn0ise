// Height displacement worker: runs the Rust kernel (displace_mesh in n0engine.wasm) off the main thread. One message = one whole job.
import init, { displace_mesh } from './n0engine.js';
const ready = init();
onmessage = async e => {
  const m = e.data;
  try {
    await ready; const t = performance.now();
    const out = displace_mesh(m.pos, m.dir, m.uv, m.idx, m.map, m.w, m.h, m.amount);   // [positions..., normals...]
    postMessage({ id: m.id, out, ms: performance.now() - t }, [out.buffer]);
  } catch (err) { postMessage({ id: m.id, error: String(err && err.message || err) }); }
};
