/* Impossible light in film files: a shadow or a reflection with another body, a clock for every pixel, mirrors and shadows that live
   at another moment, and sunlight that lands as print dots. The renderer side is engine/crates/n0-trace/src/impossible.rs. */
export const CAMERA = 1, MIRROR = 2, SHADOW = 4, BOUNCE = 8, ALL = 15;
export const CLOCKS = ['rows', 'columns', 'rings', 'around', 'picture'];
/* does the eye see this copy? Stand-ins stay out of exported files and live views */
export const seen = c => c.rays === undefined || (c.rays & CAMERA) !== 0;
const SHAPES = ['box', 'sphere', 'cylinder', 'cone', 'plane', 'wall', 'torus'];

/* "statue", "torus" or a whole thing such as {"kit":"oak","turn":40} */
export function standIn(v, KIT, where, bad) {
  if (typeof v === 'string') return v in KIT || v === 'tree' ? {kit: v} : SHAPES.includes(v) ? {shape: v} : bad(`${where}: there is no kit piece or shape "${v}". Use a kit name, ${SHAPES.join(', ')}, or false for none.`);
  if (!v || typeof v !== 'object' || Array.isArray(v)) bad(`${where} is a name such as "statue", an object such as {"kit":"oak"}, or false for none.`);
  for (const k of ['shadow', 'mirror', 'move', 'spin', 'bob', 'row', 'grid', 'ring', 'scatter', 'id']) if (v[k] !== undefined) bad(`${where} cannot have "${k}": it follows its body.`);
  return v;
}

/* reads "light" and "clock" */
export function warpOf(spec, {bad, known, num, oneOf}) {
  const L = spec.light ?? {}, C = spec.clock; if (typeof L !== 'object' || Array.isArray(L)) bad('light is an object such as {"print":0.08}.'); known(L, ['print', 'late', 'early'], 'light');
  const print = L.print === undefined ? 0 : num(L.print, 'light.print', 0, 100), late = L.late === undefined ? 0 : num(L.late, 'light.late', 0, 60), early = L.early === undefined ? 0 : num(L.early, 'light.early', 0, 60);
  let clock = null; if (C !== undefined) { if (!C || typeof C !== 'object') bad('clock is an object such as {"by":"rows","seconds":1}.'); known(C, ['by', 'turns', 'phase', 'seconds', 'picture'], 'clock'); const by = oneOf(C.by ?? (C.picture ? 'picture' : 'rows'), CLOCKS, 'clock direction'); if (by === 'picture' && !C.picture) bad('clock.by "picture" needs clock.picture, a name from pictures.'); clock = {kind: CLOCKS.indexOf(by) + 1, turns: num(C.turns ?? 0, 'clock.turns', -200, 200), phase: num(C.phase ?? 0, 'clock.phase'), seconds: num(C.seconds ?? 1, 'clock.seconds', 0, 600)}; }
  /* movement is measured over this many seconds, so its ends are exact */
  const span = clock || late || early ? Math.max(clock?.seconds || 0, late * 2, early * 2, 1e-3) : 0;
  return {print, span, picture: clock?.kind === 5 ? C.picture : null,
    /* brightness is time: black is the earliest moment, white the latest */
    map: p => { const d = new Float32Array(p.w * p.h); for (let i = 0; i < d.length; i++) d[i] = (p.rgba[i * 4] * .2126 + p.rgba[i * 4 + 1] * .7152 + p.rgba[i * 4 + 2] * .0722) / 255; return {w: p.w, h: p.h, d}; },
    at: shutter => ({clock: new Float32Array([clock?.kind || 1, clock?.turns || 0, clock?.phase || 0, (clock?.seconds || 0) / span, Math.min(1, shutter / span)]), delay: [-late / span, early / span]})};
}

/* how fast a body turns right now, over `span` seconds: axis times radians, then the point it turns around */
export function spinOf(pose, time, span, at) {
  const e = 1 / 480, unit = m => [0, 3, 6].map(k => { const l = Math.hypot(m[k], m[k + 1], m[k + 2]) || 1; return [m[k] / l, m[k + 1] / l, m[k + 2] / l]; }), A = unit(pose(time - e)), B = unit(pose(time + e)), d = (i, j) => B[0][i] * A[0][j] + B[1][i] * A[1][j] + B[2][i] * A[2][j], x = d(2, 1) - d(1, 2), y = d(0, 2) - d(2, 0), z = d(1, 0) - d(0, 1), s = Math.hypot(x, y, z) / 2, a = Math.atan2(s, (d(0, 0) + d(1, 1) + d(2, 2) - 1) / 2);
  const k = s > 1e-9 ? a / (2 * s) * span / (2 * e) : 0; return [x * k, y * k, z * k, at[0], at[1], at[2]];
}
