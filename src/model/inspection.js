// Deterministic geometry/material inspection for the same evaluate() result used by
// browser 3D and the no-GPU CLI. Read-only: no welding, simplification or export side effects.
import { analyze, bbox } from './geom.js';
import { UNIT_M } from './export.js';
import { hasPattern } from './surfaces.js';

const f = n => Number.isFinite(n) ? +n.toPrecision(8) : null;
const vec = v => v.map(f);
const matches = (names, n) => names?.some(x => n === x || n.startsWith(x + '.'));

export function inspectionReport(result, { only, hide, textureSize = 512 } = {}) {
  const unit = result.unit || 'm', scale = UNIT_M[unit] || 1, m2 = scale * scale;
  if (!Number.isInteger(textureSize) || textureSize < 64 || textureSize > 2048) throw new Error('Texture audit size must be an integer from 64 to 2048 pixels.');
  const selected = result.parts.filter(p => (!only?.length || matches(only, p.name)) && !matches(hide, p.name));
  if (!selected.length) throw new Error('No part matches. Parts: ' + result.parts.map(p => p.name).join(', '));
  const parts = selected.map(p => {
    const { pos, idx, mat } = p.mesh, b = bbox(p.mesh), a = analyze(p.mesh), counts = new Map(), worst = [];
    let maxEdge = 0, minEdge = Infinity, area = 0, narrow = 0, zero = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const [A, B, C] = [idx[i], idx[i + 1], idx[i + 2]].map(v => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]]);
      const u = B.map((x, k) => x - A[k]), v = C.map((x, k) => x - A[k]), w = C.map((x, k) => x - B[k]);
      const ls = [u, v, w].map(n => n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
      const ar = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) * 0.5;
      minEdge = Math.min(minEdge, ...ls); maxEdge = Math.max(maxEdge, ...ls); area += ar;
      const quality = Math.min(1, 4 * Math.sqrt(3) * ar / ((ls[0] + ls[1] + ls[2]) || 1));
      if (ar === 0) zero++;
      if (quality < 0.01) narrow++;
      if (worst.length < 5 || quality < worst.at(-1).quality) {
        worst.push({ triangle: i / 3, quality, target: A.map((x, k) => (x + B[k] + C[k]) / 3) });
        worst.sort((a, b) => a.quality - b.quality || a.triangle - b.triangle);
        if (worst.length > 5) worst.pop();
      }
      const id = mat[i / 3], info = counts.get(id) || { triangles: 0, area: 0 };
      info.triangles++; info.area += ar; counts.set(id, info);
    }
    const materials = [...counts].map(([id, n]) => {
      const m = result.materials[id] || result.materials[0], p = hasPattern(m) ? m.pattern : null, atlas = p?.weather?.atlas;
      return { id, name: m.name, color: vec(m.color), roughness: f(m.roughness), metallic: f(m.metallic), opacity: f(m.opacity), triangles: n.triangles, area_m2: f(n.area * m2),
        ...(m.anisotropy > 0 ? { anisotropy: {strength: m.anisotropy, angle_deg: f((m.anisotropyRotation||0)*180/Math.PI), frame: "local_surface_uv", grain:p?.grain||m.anisotropyGrain||null} } : {}),
        ...(p?.coatMicro ? { coat_micro: {cells:[...p.coatMicro.cells],depth_m:p.coatMicro.depth,pitch_m:(atlas||[p.scale,p.scale]).map((v,i)=>v/p.coatMicro.cells[i]),seed:p.coatMicro.seed,minimum_bake_size:4*Math.max(...p.coatMicro.cells),frame:'local_surface_uv'} } : {}),
        pattern: p ? { kind: p.kind, repeat_m: f(p.scale), bump_m: f(p.bump), grain: p.grain || null, ...(p.weather ? { weather: { kind: p.weather.kind, amount: p.weather.amount, depth_m: f(p.weather.depth), seed: p.weather.seed, ...(atlas ? { atlas_m: vec(atlas), zones: p.weather.zones.map(vec), wrapping: 'clamp', projection: 'part_local' } : {}) } } : {}), estimated_texels_per_m: f(textureSize / (atlas ? Math.max(...atlas) : p.scale)), ...(atlas ? { estimated_texels_per_m_uv: atlas.map(v => f(textureSize / v)) } : {}) } : null };
    });
    return { name: p.name, bounds: { min: vec(b.min), max: vec(b.max), target: vec(b.min.map((x, k) => (x + b.max[k]) / 2)), size_m: vec(b.size.map(x => x * scale)) },
      vertices: a.vertices, triangles: a.triangles, components: a.components, watertight: a.watertight, genus: a.watertight ? a.genus : null, boundaryEdges: a.boundaryEdges, nonManifoldEdges: a.nonManifoldEdges, inverted: a.inverted,
      area_m2: f(area * m2), volume_m3: a.watertight ? f(a.volume * m2 * scale) : null, minEdge_m: f(Math.sqrt(minEdge) * scale), maxEdge_m: f(Math.sqrt(maxEdge) * scale),
      zeroArea: zero, sliverTriangles: narrow, worstTriangles: worst.map(t => ({ triangle: t.triangle, quality: f(t.quality), target: vec(t.target) })), materials };
  });
  return { unit, textureSize, selectedParts: parts.length, triangles: parts.reduce((n, p) => n + p.triangles, 0), parts };
}
