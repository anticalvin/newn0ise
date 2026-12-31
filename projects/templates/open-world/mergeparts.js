// A square of the city is built a few dozen buildings at a time, so no frame has to do much of it; once they all stand they are put together again, so drawing them costs no more than before.
import * as THREE from 'three';
export function merge(list) {
  const names = Object.keys(list[0].attributes), size = n => list[0].attributes[n].itemSize; let v = 0, x = 0; for (const g of list) { v += g.attributes.position.count; x += g.index.count; } const out = new THREE.BufferGeometry();
  for (const n of names) { const a = new Float32Array(v * size(n)); let o = 0; for (const g of list) { a.set(g.attributes[n].array, o); o += g.attributes[n].array.length; } out.setAttribute(n, new THREE.BufferAttribute(a, size(n))); }
  const I = new Uint32Array(x); let o = 0, b = 0; for (const g of list) { const q = g.index.array; for (let i = 0; i < q.length; i++) I[o + i] = q[i] + b; o += q.length; b += g.attributes.position.count; } out.setIndex(new THREE.BufferAttribute(I, 1)); return out;
}
/* groups of about `most` corners, neighbours together, so what is behind you can still be left out */
export function mergeParts(t, most = 90000) {
  for (const key of ['bld', 'bldDetails']) { const l = t[key]; if (!l || l.length < 2) continue; const keep = []; let run = [], n = 0; const flush = () => { if (!run.length) return; const m = run[0]; if (run.length > 1) { const g = merge(run.map(q => q.geometry)); for (const q of run) { q.geometry.dispose(); if (q !== m) { q.removeFromParent(); const i = t.meshes.indexOf(q); if (i >= 0) t.meshes.splice(i, 1); } } m.geometry = g; } keep.push(m); run = []; n = 0; }; for (const m of l) { const c = m.geometry.attributes.position.count; if (n + c > most) flush(); run.push(m); n += c; } flush(); t[key] = keep; }
}
