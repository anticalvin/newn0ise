// Voxel meshing worker. It holds a replica of the voxel world (same Rust code, same base field) and replays every brush, restore and load the page sends, in order,
// so its chunks are identical to the page's. The page asks it to mesh chunk keys; it answers with transferable arrays. The page keeps its own copy for picking and saves.
import init, { N0Voxel } from './n0engine.js';
let v = null, mem = null; const ready = init().then(o => { mem = o.memory; });
onmessage = async e => {
  const m = e.data; await ready;
  try {
    if (m.t === 'init') { v = new N0Voxel(...m.args); postMessage({ t: 'ready' }); }
    else if (!v) return;
    else if (m.t === 'brush') { v.brush(m.op, m.shape, m.v, m.mat); v.take_dirty(); }
    else if (m.t === 'restore') { v.restore(m.bytes); v.take_dirty(); }
    else if (m.t === 'load') { v.load(m.bytes); v.take_dirty(); }
    else if (m.t === 'mesh') {
      for (const r of m.reqs) {
        const tris = v.mesh_chunk(r.k[0], r.k[1], r.k[2]);
        if (!tris) { postMessage({ t: 'mesh', key: r.key, ver: r.ver, tris: 0 }); continue; }
        const n = v.pos_len(), pos = new Float32Array(mem.buffer, v.pos_ptr(), n).slice(), nrm = new Float32Array(mem.buffer, v.nrm_ptr(), n).slice(), mat = new Uint8Array(mem.buffer, v.mat_ptr(), n / 3).slice(), idx = new Uint32Array(mem.buffer, v.idx_ptr(), v.idx_len()).slice();
        postMessage({ t: 'mesh', key: r.key, ver: r.ver, tris, pos, nrm, mat, idx }, [pos.buffer, nrm.buffer, mat.buffer, idx.buffer]);
      }
    }
  } catch (err) { postMessage({ t: 'error', msg: String(err && err.message || err) }); }
};
