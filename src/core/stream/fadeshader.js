// Dithered fade for materials (three.js side of fade.js). `fadable(material)` patches a material so a uniform `uFade` (0..1, the share of pixels drawn) controls a 4x4 ordered
// dither discard: no transparency, no sorting, no extra pass. Each fadable material owns its uniform, so clone a shared material per sector to fade sectors independently
// (clones share the compiled program: the cache key is the same). `invert` marks an impostor, which is drawn with (1 - f).
import * as THREE from 'three';
import { ditherGLSL } from './fade.js';
export function fadable(mat, inverse = false) {
  if (mat.userData.n0fade) return mat;
  const u = { value: inverse ? 0 : 1 }; mat.userData.n0fade = u;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.uFade = u; sh.fragmentShader = 'uniform float uFade;\n' + sh.fragmentShader.replace('void main() {', 'void main() {' + ditherGLSL(inverse));
  };
  const key = mat.customProgramCacheKey; mat.customProgramCacheKey = () => 'n0fade' + (inverse ? 'i' : 'd') + (key ? key.call(mat) : ''); mat.needsUpdate = true; return mat;
}
export const setFade = (mat, f) => { const u = mat.userData && mat.userData.n0fade; if (u) u.value = f; };
export const fadeClone = (m, inverse = false) => { const c = m.clone(); if (m.onBeforeCompile && m.onBeforeCompile.toString().length > 30) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; } return fadable(c, inverse); };   // keeps the original's own shader patches
// Free everything under an object: geometries, materials and their textures. Anything marked userData.shared (a texture or geometry owned elsewhere) is left alone.
export function disposeTree(obj) {
  const seen = new Set(), mats = [];
  obj.traverse(o => { if (o.geometry && !o.geometry.userData.shared && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) if (!seen.has(x) && !x.userData.shared) { seen.add(x); mats.push(x); } if (o.isInstancedMesh && o.dispose) o.dispose(); });
  for (const m of mats) { for (const k in m) { const t = m[k]; if (t && t.isTexture && !t.userData.shared && !seen.has(t)) { seen.add(t); t.dispose(); } } m.dispose(); }
}
// Estimated GPU+CPU bytes of an object tree (geometry attributes + index + texture pixels), for the memory readout. Counts each buffer once.
export function bytesOf(obj) {
  const seen = new Set(); let n = 0;
  obj.traverse(o => {
    const g = o.geometry; if (g && !seen.has(g)) { seen.add(g); for (const k in g.attributes) n += g.attributes[k].array.byteLength; if (g.index) n += g.index.array.byteLength; }
    const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) for (const k in x) { const t = x[k]; if (t && t.isTexture && !seen.has(t)) { seen.add(t); const im = t.image; if (im && im.width) n += im.width * im.height * 4 * (t.generateMipmaps === false ? 1 : 1.33); } }
    if (o.isInstancedMesh) n += o.instanceMatrix.array.byteLength;
  });
  return n;
}
export { THREE };
