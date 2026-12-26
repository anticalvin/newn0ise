// Tap-to-build for the Model panel: what the buttons write into the script. Pure text in, text out, so every entry is tested against the real evaluator.
import { LOOKS } from './surfaces.js';

const n = v => String(+v.toPrecision(2));
// k is the size to work at: the longest side of the part being changed, or of the whole model for a new shape
export const SHAPES = {
  Box: k => `box(${n(k)}, ${n(k)}, ${n(k)})`, 'Round box': k => `rbox(${n(k)}, ${n(k)}, ${n(k)}, ${n(k * 0.12)})`, Cylinder: k => `cyl(${n(k / 2)}, ${n(k)}, 48)`, Ball: k => `sphere(${n(k / 2)}, 32)`, Cone: k => `cone(${n(k / 2)}, ${n(k)}, 48)`, Ring: k => `torus(${n(k / 2)}, ${n(k * 0.12)})`,
  Tube: k => `tube(${n(k / 2)}, ${n(k)}, ${n(k * 0.08)})`, Capsule: k => `capsule(${n(k * 0.25)}, ${n(k)})`, Wedge: k => `wedge(${n(k)}, ${n(k / 2)}, ${n(k)})`, Pebble: k => `superquad(${n(k)}, ${n(k * 0.5)}, ${n(k * 0.8)}, 0.8, 0.8)`,
  Vase: k => `revolve(spline([[${n(k * 0.22)}, 0], [${n(k * 0.36)}, ${n(k * 0.3)}], [${n(k * 0.14)}, ${n(k * 0.75)}], [${n(k * 0.22)}, ${n(k)}]], 8), 64, smooth=6)`, Text: k => `text3d("n0ise", ${n(k * 0.4)}, ${n(k * 0.1)})`, Gear: k => `gear(20, ${n(k * 0.45)}, ${n(k * 0.08)}) | extrude(${n(k * 0.2)})`, Spring: k => `spring(${n(k * 0.3)}, ${n(k * 0.04)}, ${n(k)}, 6)`,
  Blob: k => `blob([[0, 0, 0, ${n(k * 0.35)}], [${n(k * 0.35)}, ${n(k * 0.1)}, 0, ${n(k * 0.22)}], [0, ${n(k * 0.38)}, 0, ${n(k * 0.2)}]], ${n(k * 0.15)})`, Star: k => `star(${n(k / 2)}, ${n(k / 4)}, 5) | extrude(${n(k * 0.15)})`
};
export const ACTIONS = {
  Bevel: k => `bevel(${n(k * 0.02)}, sharp)`, Round: k => `bevel(${n(k * 0.03)}, sharp, 3)`, Hollow: k => `shell(${n(k * 0.06)}, open=top)`, 'Hole through': k => `cut(cyl(${n(k * 0.12)}, ${n(k * 4)}, 32))`, Move: k => `move(${n(k * 0.5)}, 0, 0)`, Lift: k => `move(0, ${n(k * 0.5)}, 0)`, Turn: () => 'rot(0, 45, 0)', Bigger: () => 'scale(1.25)', Smaller: () => 'scale(0.8)', 'To floor': () => 'ground()',
  Mirror: () => 'mirror("x")', 'Row of 4': k => `pattern_linear(4, (${n(k * 1.2)}, 0, 0))`, 'Ring of 8': k => `move(${n(k * 1.5)}, 0, 0) | pattern_radial(8)`, Twist: k => `refine(${n(k * 0.08)}, even=false) | twist(45)`, Taper: () => 'taper(0.6)', Smooth: () => 'subdivide(1)', Rough: k => `refine(${n(k * 0.05)}, even=false) | displace(${n(k * 0.02)}, ${n(6 / k)})`, Slim: () => 'simplify(0.5)', Wireframe: k => `wire(${n(k * 0.015)})`
};
export const MATERIALS = Object.keys(LOOKS);

const NAME = /^([a-z_]\w*)[ \t]*=(?!=)/i;
/* top-level statements as [first line, last line, name]; blocks (fn … end, assembly … end) are skipped whole */
function statements(src) {
  const L = src.split('\n'), out = []; let block = 0;
  for (let i = 0; i < L.length; i++) {
    const t = L[i].replace(/(^|\s)(#|\/\/).*$/, '$1').trim();
    if (block) { if (t === 'end') block--; continue; }
    if (/^assembly\b/.test(t) || (/^fn\b/.test(t) && !/\)\s*=/.test(t))) { block++; continue; }
    if (!t) continue; const m = NAME.exec(t); let j = i, depth = 0; const count = s => { for (const c of s.replace(/"[^"]*"/g, '')) { if ('([{'.includes(c)) depth++; if (')]}'.includes(c)) depth--; } }; count(t);
    while (j + 1 < L.length && (depth > 0 || /^\s*\|/.test(L[j + 1]))) { j++; count(L[j].replace(/(^|\s)(#|\/\/).*$/, '$1')); }
    out.push([i, j, m ? m[1] : null]); i = j;
  }
  return out;
}
export const partsIn = (src, names) => { const s = new Set(statements(src).map(q => q[2]).filter(Boolean)); return names.filter(v => s.has(v)); };
export function addShape(src, kind, k) {
  const used = new Set(src.match(/[a-z_]\w*/gi) || []), base = kind.toLowerCase().replace(/\W+/g, '_') + '_part'; let name = base, i = 2; while (used.has(name)) name = base + '_' + i++;
  return { src: src.replace(/\s*$/, '') + (src.trim() ? '\n' : '') + `${name} = ${SHAPES[kind](k)} | ground()\n`, name };
}
export function addStep(src, part, step) {
  const at = statements(src).filter(q => q[2] === part).pop(); if (!at) return null; const L = src.split('\n');
  L.splice(at[1] + 1, 0, '  | ' + step); return L.join('\n');
}
