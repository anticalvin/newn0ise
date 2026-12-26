// n0ise modeling kit: a second opinion on a finished build. Lint says what is broken; this says what still looks unfinished, with the next line to write.
//   review(result) -> {score 0..100, notes: [{part, code, message, try}], stats}
import { triCount, bbox } from './geom.js';
import { sharpEdges } from './select.js';
import { UNIT_M } from './export.js';
import { isRich } from './surfaces.js';

export function review(r) {
  const notes = [], parts = r.parts || [], k = UNIT_M[r.unit] || 1, mats = new Set(), add = (part, code, weight, message, tryThis) => notes.push({ part, code, weight, message, try: tryThis }); if (!parts.length) return { score: 0, notes: [], stats: {} };
  let tris = 0; const B = { min: [1e18, 1e18, 1e18], max: [-1e18, -1e18, -1e18] }; for (const p of parts) { const b = bbox(p.mesh); for (let i = 0; i < 3; i++) { B.min[i] = Math.min(B.min[i], b.min[i]); B.max[i] = Math.max(B.max[i], b.max[i]); } } const whole = Math.max(...B.max.map((v, i) => v - B.min[i])) || 1;
  for (const p of parts) {
    const n = triCount(p.mesh), b = bbox(p.mesh), size = Math.max(...b.size), big = size > whole * 0.25; tris += n; const used = [...new Set(p.mesh.mat)]; used.forEach(i => mats.add(i));
    if (used.includes(0)) add(p.name, 'NO_MATERIAL', big ? 12 : 5, `${p.name} still has the default grey.`, `${p.name} = … | mat("oak")   (n0 model looks lists them)`);
    else if (big && used.every(i => !isRich(r.materials[i]) && r.materials[i].metallic < 0.5)) add(p.name, 'FLAT_COLOUR', 5, `${p.name} is one flat colour over a large area.`, `mat("${r.materials[used[0]].name}", look="plaster") or pattern="grain" gives it a surface`);
    if (n < 6000) { const E = sharpEdges(p.mesh, 60).filter(e => e.convex && e.len > size * 0.12), L = E.reduce((s, e) => s + e.len, 0); if (big && L > size * 5) add(p.name, 'RAZOR_EDGES', 8, `${p.name} has ${E.length} long razor-sharp edges; real objects catch light on a small round.`, `| bevel(${+(size * 0.008).toPrecision(2)}, sharp, 2)   or start from rbox()`); }
    if (n >= 24 && n < 300 && big) { const c = sharpEdges(p.mesh, 12).filter(e => { const d = e.n1[0] * e.n2[0] + e.n1[1] * e.n2[1] + e.n1[2] * e.n2[2]; return d > 0.8 && d < 0.985; }).length; if (c > 10) add(p.name, 'FACETED', 6, `${p.name} is meant to be round but shows flat facets.`, 'raise segs= to 48 or more, or smooth=1 on revolve()'); }
    if (n > 60000) add(p.name, 'HEAVY', 4, `${p.name} has ${n} triangles.`, '| simplify(0.4)');
  }
  const small = parts.filter(p => Math.max(...bbox(p.mesh).size) < whole * 0.08).length; if (parts.length < 4) add(null, 'FEW_PARTS', 12, `Only ${parts.length} named part${parts.length === 1 ? '' : 's'}. Detail reads as separate things: trims, fixings, seams, feet, handles.`, 'name each piece on its own line'); else if (!small) add(null, 'NO_SMALL_DETAIL', 9, 'There is nothing small. A few screws, buttons, stitches or labels set the scale.', 'screw = cyl(…) | scatter_on / grid / along / pattern_radial');
  if (mats.size < 3) add(null, 'FEW_MATERIALS', 6, `The model uses ${mats.size} material${mats.size === 1 ? '' : 's'}.`, 'three or more, with different roughness, separates the parts');
  if (whole * k > 200 || whole * k < 0.004) add(null, 'ODD_SCALE', 8, `The whole thing is ${+(whole * k).toPrecision(3)} m across. Is that the real size?`, 'units("cm") or units("mm") at the top');
  if (Math.abs(B.min[1]) > whole * 0.02) add(null, 'OFF_GROUND', 3, `The lowest point is at y = ${+B.min[1].toPrecision(3)}, not on the ground.`, '| ground()');
  notes.sort((a, b) => b.weight - a.weight); return { score: Math.max(0, Math.round(100 - notes.reduce((s, n) => s + n.weight, 0))), notes: notes.map(({ weight, ...n }) => n), stats: { parts: parts.length, triangles: tris, materials: mats.size, size_m: B.max.map((v, i) => +((v - B.min[i]) * k).toPrecision(4)) } };
}
