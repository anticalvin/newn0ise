/* Editing helpers for SDF recipes, made for people and for agents: address a part by name or path, read a short outline, change one part
   without resending the tree, and get plain warnings about things that bake badly. Pure functions on plain JSON, no DOM.

   Addressing ("ref"): a node name ("shade"), a path as an array ([0,2]) or a dotted string ("0.2"), or "root". The root is [].
   Edits:   {node:ref, set:{r:0.3, pos:[0,1,0], shell:null}}   merge fields; null removes a field
            {node:ref, move:[dx,dy,dz]}                          nudge the part
            {node:ref, remove:true}                              delete the part
            {node:ref, rename:"handle"}
            {node:ref, wrap:"union"|"subtract"|"intersect", k}   put the part inside a new operation (add siblings to it afterwards)
            {parent:ref, add:Node, index?}                       add a part to an operation (or turn a lone shape into a union with it)
            {node:ref, duplicate:true, offset?:[x,y,z]}          copy the part next to itself */
import { normalize, boundsOf, OPS, SdfError, LIMITS } from './eval.js';

const clone = o => JSON.parse(JSON.stringify(o));
const isOp = n => !!(n && n.children);
export const pathStr = p => (p.length ? p.join('.') : 'root');
const label = (n, path) => n.name || (n.t + (path.length ? ' ' + pathStr(path) : ''));

/* every node as {path, node, parent} in document order */
export function walkNodes(tree) {
  const out = [], go = (n, path, parent) => { out.push({ path, node: n, parent }); if (isOp(n)) n.children.forEach((c, i) => go(c, path.concat(i), n)); };
  go(tree, [], null); return out;
}
const nodeAtPath = (tree, p) => p.reduce((n, i) => { if (!n || !n.children || !n.children[i]) throw new SdfError('No part at path ' + pathStr(p) + '.', pathStr(p)); return n.children[i]; }, tree);

/* resolve a ref to a path; throws a message that says what the choices are */
export function resolve(tree, ref) {
  if (ref == null || ref === 'root' || ref === '') return [];
  if (Array.isArray(ref)) { nodeAtPath(tree, ref); return ref.slice(); }
  if (typeof ref === 'number') return resolve(tree, [ref]);
  const s = String(ref);
  if (/^\d+(\.\d+)*$/.test(s)) { const p = s.split('.').map(Number); nodeAtPath(tree, p); return p; }
  const all = walkNodes(tree), hit = all.filter(x => x.node.name === s);
  if (hit.length === 1) return hit[0].path;
  if (hit.length > 1) throw new SdfError(`More than one part is called “${s}” (paths ${hit.map(h => pathStr(h.path)).join(', ')}). Use a path, or rename one.`, s);
  const names = all.filter(x => x.node.name).map(x => x.node.name);
  const near = names.find(n => n.toLowerCase() === s.toLowerCase()) || names.find(n => n.toLowerCase().includes(s.toLowerCase()));
  throw new SdfError(`No part is called “${s}”.` + (near ? ` Did you mean “${near}”?` : names.length ? ` Named parts: ${names.join(', ')}.` : ' Give parts a name with {set:{name:"…"}} or use a path like "0.1".'), s);
}

const brief = n => {
  if (isOp(n)) return n.t + (n.k ? ' blend ' + n.k : '');
  const f = { sphere: `r ${n.r}`, box: `size ${n.size}`, roundbox: `size ${n.size} r ${n.r}`, capsule: `h ${n.h} r ${n.r}`, cylinder: `r ${n.r} h ${n.h}`, cone: `r ${n.r} h ${n.h}`, torus: `R ${n.R} r ${n.r}`, plane: `n ${n.n} d ${n.d}` }[n.t];
  return n.t + ' ' + f;
};
/* the whole tree as short lines an agent can read at a glance: path, name, what it is, where it sits */
export function outline(recipe) {
  const rec = normalize(recipe);
  return walkNodes(rec.tree).map(({ path, node: n }) => {
    const xf = []; if (n.pos) xf.push('at ' + n.pos.map(v => +v.toFixed(3))); if (n.rot) xf.push('rot ' + n.rot); if (n.scale) xf.push('scale ' + n.scale.map(v => +v.toFixed(3)));
    ['mirror', 'shell', 'twist', 'bend', 'mat'].forEach(k => { if (n[k] != null) xf.push(k + ' ' + n[k]); }); if (n.noise) xf.push('noise ' + n.noise.amp); if (n.hidden) xf.push('HIDDEN');
    return '  '.repeat(path.length) + `[${pathStr(path)}] ${n.name ? '“' + n.name + '” ' : ''}${brief(n)}${xf.length ? ' · ' + xf.join(' · ') : ''}`;
  });
}

/* apply a list of edits to a copy of the recipe; the result is normalized (so it is valid), or this throws with the edit number */
export function editRecipe(recipe, edits) {
  const rec = clone(normalize(recipe));
  (Array.isArray(edits) ? edits : [edits]).forEach((e, i) => {
    const where = `Edit ${i + 1}: `;
    try {
      if (e.add) {
        const pp = resolve(rec.tree, e.parent != null ? e.parent : []), par = nodeAtPath(rec.tree, pp);
        if (isOp(par)) { const at = e.index == null ? par.children.length : Math.max(0, Math.min(par.children.length, e.index)); par.children.splice(at, 0, clone(e.add)); }
        else { const wrap = { t: 'union', k: e.k != null ? e.k : 0.1, children: [clone(par), clone(e.add)] }; if (!pp.length) rec.tree = wrap; else nodeAtPath(rec.tree, pp.slice(0, -1)).children[pp[pp.length - 1]] = wrap; }
        normalize(rec); return;
      }
      const path = resolve(rec.tree, e.node), n = nodeAtPath(rec.tree, path), parent = path.length ? nodeAtPath(rec.tree, path.slice(0, -1)) : null, idx = path[path.length - 1];
      if (e.remove) {
        if (!parent) throw new SdfError('The root can’t be removed. Replace the tree with {cmd:"sdf",op:"set",tree:…}.');
        parent.children.splice(idx, 1);
        if (!parent.children.length) { const gp = path.length > 1 ? nodeAtPath(rec.tree, path.slice(0, -2)) : null; if (!gp) throw new SdfError('That was the last part. Add another first.'); gp.children.splice(path[path.length - 2], 1); }
      } else if (e.duplicate) {
        if (!parent) throw new SdfError('The root can’t be duplicated. Wrap it first.');
        const cp = clone(n), o = e.offset || [0.15, 0, 0]; cp.pos = (cp.pos || [0, 0, 0]).map((v, k) => v + o[k]); if (cp.name) cp.name += ' copy'; parent.children.splice(idx + 1, 0, cp);
      } else if (e.wrap) {
        if (!OPS.includes(e.wrap)) throw new SdfError(`wrap must be ${OPS.join(', ')}.`);
        const w = { t: e.wrap, k: e.k != null ? e.k : e.wrap === 'union' ? 0.1 : 0.03, children: [clone(n)] };
        if (!parent) rec.tree = w; else parent.children[idx] = w;
      } else {
        if (e.rename != null) n.name = String(e.rename);
        if (e.move) { const m = e.move; n.pos = (n.pos || [0, 0, 0]).map((v, k) => v + (+m[k] || 0)); }
        if (e.set) for (const [k, v] of Object.entries(e.set)) { if (v === null) delete n[k]; else if (k === 'children') throw new SdfError(`“${k}” can’t be set that way.`); else n[k] = v; }
        if (e.rename == null && !e.move && !e.set) throw new SdfError('An edit needs one of: set, move, rename, remove, duplicate, wrap, add.');
      }
      normalize(rec); // check after every edit so the message names the edit that broke the recipe
    } catch (err) { if (err instanceof SdfError) throw new SdfError(where + err.message, err.path); throw err; }
  });
  return normalize(rec);
}

/* what the recipe is, in numbers, plus plain warnings about things that bake badly */
/* true when the node at path sits in the cutting side (second or later child) of a subtract: cutters can be as thin as they like */
const carvedPath = (tree, path) => { let n = tree; for (const i of path) { if (n.t === 'subtract' && i > 0) return true; n = n.children[i]; } return false; };
export function analyze(recipe, over = {}) {
  const rec = normalize(recipe), res = Math.max(LIMITS.minRes, Math.min(LIMITS.res, Math.floor(over.res || rec.res)));
  const b = boundsOf(rec), warnings = [], parts = [], thin = [];
  const cell = b ? Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / res : 0;
  walkNodes(rec.tree).forEach(({ path, node: n, parent }) => {
    const nm = label(n, path); let nb = null;
    try { nb = boundsOf({ sdf: 1, tree: { ...n, hidden: undefined, pos: undefined, rot: undefined, scale: undefined, mirror: undefined } }); } catch (e) { /* subtract-only branches have no bounds */ }
    if (!isOp(n)) {
      parts.push({ path: pathStr(path), name: n.name || null, t: n.t, bounds: nb ? nb.map(v => +v.toFixed(4)) : null });
      if (n.hidden) return;
      const small = n.t === 'sphere' ? n.r * 2 : n.t === 'torus' ? n.r * 2 : n.t === 'plane' ? Infinity : Math.min(...(n.size || [n.r * 2 || 1, n.r * 2 || 1, n.h || 1])) * (n.scale ? Math.min(...n.scale) : 1);
      if (cell && small < cell * 1.2 && !carvedPath(rec.tree, path)) thin.push({ nm, small });
      if (n.noise && n.noise.amp > cell * 2) warnings.push(`“${nm}” has roughness ${n.noise.amp} above two cells (${(cell * 2).toFixed(3)}). Raise res or lower the roughness size, or it will look spiky.`);
    } else if (n.k && n.children.length > 1 && cell) {
      let sm = Infinity, who = '';
      n.children.forEach((c, i) => { let q = null; try { q = boundsOf({ sdf: 1, tree: { ...c, hidden: undefined } }); } catch (e) { /* carve-only */ } if (!q || c.hidden || c.t === 'plane') return; const w = Math.min(q[3] - q[0], q[4] - q[1], q[5] - q[2]) * (c.scale ? Math.min(...c.scale) : 1); if (w < sm) { sm = w; who = c.name || label(c, path.concat(i)); } });
      if (n.k > sm * 1.05) warnings.push(`“${nm}” blends by ${n.k} m, more than the thinnest part, “${who}” (${sm.toFixed(3)} m across). That part will melt into its neighbours; lower the blend.`);
    }
    if (n.shell && cell && n.shell < cell * 1.6) warnings.push(`“${nm}” is a shell ${n.shell} m thick, under 1.6 cells (${(cell * 1.6).toFixed(3)} m). It is thickened to that when baked; raise res for a thinner wall.`);
    if (n.hidden) warnings.push(`“${nm}” is hidden, so it adds nothing to the bake.`);
    if (n.t === 'subtract' && parent === null && n.children.length < 2) warnings.push('The root subtract has nothing to cut with. Add a second part.');
  });
  if (thin.length) { const named = thin.filter(t => !/^[a-z]+ [\d.]+$/.test(t.nm)), ex = (named.length ? named : thin).slice(0, 3).map(t => '“' + t.nm + '”').join(', '), sm = Math.min(...thin.map(t => t.small)); warnings.unshift(`${thin.length} part${thin.length > 1 ? 's are' : ' is'} thinner than one cell (${(cell * 100).toFixed(2)} cm; the thinnest is ${(sm * 100).toFixed(2)} cm), e.g. ${ex}. They may look ragged or vanish: raise res (now ${res}), or turn on auto detail with {auto:true}.`); }
  if (!b) warnings.push('Nothing solid to bake yet (everything is hidden, or the first part of a subtract is missing).');
  const size = b ? [b[3] - b[0], b[4] - b[1], b[5] - b[2]].map(v => +v.toFixed(4)) : null;
  if (b && cell && Math.min(...size) < cell * 4 && Math.min(...size) > 0) warnings.push(`The whole shape is only ${(Math.min(...size) * 100).toFixed(1)} cm across one side, about ${Math.round(Math.min(...size) / cell)} cells. Raise res (now ${res}) for a smooth result.`);
  if (warnings.length > 8) { const more = warnings.length - 8; warnings.length = 8; warnings.push(`…and ${more} more.`); }
  return { nodes: parts.length, res, cell: +cell.toFixed(5), bounds: b ? b.map(v => +v.toFixed(4)) : null, size, parts, warnings };
}

/* the part under a ray, for clicking in the viewport: sphere-trace the whole shape, then name the leaf closest to the hit point.
   origin and dir are in the recipe's own space. Returns {path, name, point, t} or null. */
export function pickPart(recipe, compileFn, origin, dir, maxT = 40) {
  const rec = normalize(recipe), whole = compileFn(rec);
  let t = 0, hit = false;
  for (let i = 0; i < 160 && t < maxT; i++) { const d = whole.dist(origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t); if (d < 1e-3 * Math.max(1, t)) { hit = true; break; } t += Math.max(d * 0.9, 1e-4); }
  if (!hit) return null;
  const p = [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t];
  let best = null;
  walkNodes(rec.tree).forEach(({ path, node: n }) => {
    if (isOp(n) || n.hidden) return;
    const lone = leafField(rec, path); if (!lone) return;
    const d = Math.abs(compileFn(lone).dist(p[0], p[1], p[2])); if (!best || d < best.d) best = { d, path };
  });
  return best ? { path: best.path, name: nodeAtPath(rec.tree, best.path).name || null, point: p, t } : null;
}
/* a recipe containing only one leaf, still wrapped in its ancestors' transforms (not their blends) so it sits where it does in the whole */
export function leafField(rec, path) {
  const XF = ['pos', 'rot', 'scale', 'twist', 'bend', 'shell', 'noise', 'mirror'];
  const chain = []; let n = rec.tree; chain.push(n); for (const i of path) { n = n.children[i]; chain.push(n); }
  let cur = clone(n); delete cur.name; delete cur.hidden;
  for (let i = chain.length - 2; i >= 0; i--) { const a = chain[i], w = { t: 'union', k: 0, children: [cur] }; XF.forEach(k => { if (a[k] != null) w[k] = a[k]; }); cur = w; }
  return { sdf: 1, res: 16, tree: cur };
}
