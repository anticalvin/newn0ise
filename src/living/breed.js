/* Crossing two lives crosses their recipes, never their pixels. */
import {RULES} from './core.js'; import {PALETTES, SKINS} from './skin.js';
const pick = a => a[Math.floor(Math.random() * a.length)];   // chance chooses the child; the child itself then lives by its own seed
export function cross(a, b, wild = .25) {
  const [r, o] = Math.random() < .5 ? [a, b] : [b, a], rule = Math.random() < wild * .35 ? pick(Object.keys(RULES)) : r.L.g.rule, params = {};
  for (const [k, [def, lo, hi]] of Object.entries(RULES[rule].params)) { const A = r.L.g.rule === rule ? r.L.p[k] : undefined, B = o.L.g.rule === rule ? o.L.p[k] : undefined, t = Math.random(); let v = A === undefined ? B === undefined ? lo + Math.random() * (hi - lo) : B : B === undefined ? A : A + (B - A) * t; v += (Math.random() + Math.random() - 1) * (hi - lo) * wild; params[k] = Math.round(Math.min(hi, Math.max(lo, v)) * 1000) / 1000; }
  const body = (Math.random() < .5 ? a : b).L.g.body, look = {palette: Math.random() < wild ? pick(Object.keys(PALETTES)) : pick([a, b]).look.palette, skin: Math.random() < wild * .6 ? pick(Object.keys(SKINS)) : pick([a, b]).look.skin};
  return {genome: {seed: Math.floor(Math.random() * 4294967296), rule, params, body}, look, family: {parents: [...new Set([a.L.id, b.L.id])]}};
}
/* watches a child grow and says why it is not worth showing: nothing there, nothing moving, flickering, or too heavy to run */
export function createJudge(L) {
  const shots = [], n = L.cells.length; let ms = 0, steps = 0;
  return {spent(t, k) { ms += t; steps += k; }, look() {
    const want = [260, 261, 330][shots.length]; if (want === undefined || L.tick < want) return null; const o = new Float32Array(L.N * 4); L.rule.paint(L, o); shots.push(o); if (shots.length < 3) return null;
    let full = 0, quick = 0, slow = 0; for (const c of L.cells) { const i = c * 4; full += shots[0][i]; quick += Math.abs(shots[1][i] - shots[0][i]); slow += Math.abs(shots[2][i] - shots[0][i]); }
    return full / n < .03 ? 'blank' : quick / n > .12 ? 'flicker' : slow / n < .0004 ? 'frozen' : steps && ms / steps > 12 ? 'slow' : 'alive';
  }};
}
