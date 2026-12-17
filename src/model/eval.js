// n0ise modeling kit, layer 7: the evaluator. A script string goes in; named parts (meshes), materials, a lint report and plain-language errors come out.
// No DOM, no three.js, no globals: agents and tests call evaluate() directly. See docs/MODELING.md.
import { parse, ScriptError } from './lang.js';
import * as G from './geom.js';
import * as S from './shapes.js';
import * as O from './ops.js';
import { boolean, CsgError } from './csg.js';
import { selectEdges, selectFaces, FACE_SELECTORS, EDGE_SELECTORS, SelectError } from './select.js';
import { lintParts } from './lint.js';
import * as L from './lib.js';

const SELECTORS = [...new Set([...FACE_SELECTORS, ...EDGE_SELECTORS])];
const NAMED_COLORS = { white: '#f2f2f0', black: '#161616', grey: '#8a8a8a', gray: '#8a8a8a', red: '#c0392b', green: '#3f8f4e', blue: '#2f6fb3', yellow: '#e0b83a', orange: '#d9792b', brown: '#6b4a2f', wood: '#a07040', steel: '#9aa7b4', gold: '#d4af37', glass: '#bfe3ee', concrete: '#9a9a96', brick: '#a4523c', plaster: '#e8e2d6', copper: '#b87333' };
export function parseColor(c) {
  if (Array.isArray(c) && c.length >= 3 && c.every(v => typeof v === 'number')) { const big = c.some(v => v > 1); return c.slice(0, 3).map(v => Math.max(0, Math.min(1, big ? v / 255 : v))); }
  if (typeof c === 'string') {
    let s = NAMED_COLORS[c.toLowerCase()] || c; const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
    if (m) { let h = m[1]; if (h.length === 3) h = h.split('').map(x => x + x).join(''); const lin = v => v; return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255].map(lin); }
  }
  return null;
}
export const DEFAULT_MATERIAL = { name: 'default', color: [0.72, 0.72, 0.7], metallic: 0, roughness: 0.65, emissive: [0, 0, 0], opacity: 1 };

// ---------- the function table ----------
// spec: "@solid size:num! edges:str=sharp segs:int=1"  @type = the value a | pipe hands in; name:type! = required; name:type=default; *name:type = the rest
const FN = new Map();
function def(name, spec, doc, fn, o = {}) {
  const params = []; let subject = null, rest = null;
  for (const tok of spec.split(/\s+/).filter(Boolean)) {
    if (tok[0] === '@') { subject = tok.slice(1); params.push({ name: 'subject', type: subject, req: true, subject: true }); continue; }
    if (tok[0] === '*') { const [n, t] = tok.slice(1).split(':'); rest = { name: n, type: t || 'any' }; continue; }
    const m = /^([A-Za-z0-9_]+):([a-z0-9]+)(!|=(.*))?$/.exec(tok); if (!m) throw new Error('bad spec ' + tok);
    let def2 = m[4]; const p = { name: m[1], type: m[2], req: m[3] === '!' };
    if (m[3] && m[3] !== '!') { try { def2 = def2 === 'null' ? null : JSON.parse(def2); } catch (e) { def2 = def2; } p.def = def2; }
    params.push(p);
  }
  FN.set(name, { name, params, subject, rest, doc, fn, spec, group: o.group || 'misc', consumes: !!o.consumes });
}
export const functionTable = () => [...FN.values()].map(f => ({ name: f.name, group: f.group, signature: signature(f), doc: f.doc, pipe: !!f.subject }));
function signature(f) {
  const ps = f.params.filter(p => !p.subject).map(p => p.req ? p.name : `${p.name}=${p.def === null || p.def === undefined ? 'none' : JSON.stringify(p.def)}`);
  if (f.rest) ps.push('…' + f.rest.name);
  return (f.subject ? `${f.subject} | ` : '') + f.name + '(' + ps.join(', ') + ')';
}
const isSolid = v => v && v.kind === 'solid';
const typeName = v => v == null ? 'nothing' : isSolid(v) ? 'a solid' : v.kind === 'profile' ? 'a 2D profile' : v.kind === 'path' ? 'a path' : v.kind === 'material' ? 'a material' : v.kind === 'fn' ? 'a function' : Array.isArray(v) ? 'a list' : typeof v === 'number' ? 'a number' : typeof v === 'string' ? 'text' : typeof v === 'boolean' ? 'true/false' : 'a value';
const TYPE_WORD = { num: 'a number', int: 'a whole number', str: 'text', bool: 'true or false', list: 'a list', vec3: 'a list of three numbers like [0, 1, 0]', solid: 'a solid shape', profile: 'a 2D profile (rect, circle, poly…)', path: 'a path (path(...))', mat: 'a material', fn: 'a function (fn name(x) = …)', any: 'a value', pts: 'a list of points', nums: 'a list of numbers' };
function coerce(v, type, fname, pname) {
  const bad = () => { throw new ScriptError(`${fname}(): "${pname}" should be ${TYPE_WORD[type] || type}, but it is ${typeName(v)}.${fname === 'mat' && pname === 'subject' && typeof v === 'string' ? ' To make a reusable material, write wood = material("oak", "#b88a5a", 0, 0.7); mat(...) paints a shape: box(1,1,1) | mat("oak", "#b88a5a").' : ''}${type === 'str' && isSolid(v) ? ' A shape you named top, bottom, front, back, left, right, sides or rim hides the face selector of the same name: rename your shape (for example desk_top).' : ''}`, 0, 0, 'TYPE'); };
  switch (type) {
    case 'any': return v;
    case 'num': if (typeof v !== 'number' || !Number.isFinite(v)) bad(); return v;
    case 'int': if (typeof v !== 'number' || !Number.isFinite(v)) bad(); if (/segs$/.test(pname) && (v < 3 || v > 512)) throw new ScriptError(`${fname}(): "${pname}" must be between 3 and 512, but it is ${v}.`, 0, 0, 'ARGS', 'Use 24 to 64 for smooth round shapes.'); return Math.round(v);
    case 'str': if (typeof v !== 'string') bad(); return v;
    case 'bool': if (typeof v !== 'boolean') bad(); return v;
    case 'list': if (!Array.isArray(v)) bad(); return v;
    case 'nums': if (!Array.isArray(v) || !v.every(x => typeof x === 'number')) bad(); return v;
    case 'vec3': if (Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'number')) return [v[0], 0, v[1]]; if (!Array.isArray(v) || v.length !== 3 || !v.every(x => typeof x === 'number')) bad(); return v;
    case 'pts': if (!Array.isArray(v) || !v.every(x => Array.isArray(x) && x.every(y => typeof y === 'number'))) bad(); return v;
    case 'solid': if (!isSolid(v)) bad(); return v;
    case 'profile': if (!v || v.kind !== 'profile') bad(); return v;
    case 'path': if (!v || v.kind !== 'path') bad(); return v;
    case 'fn': if (!v || v.kind !== 'fn') bad(); return v;
    case 'mat': if (!v || (v.kind !== 'material' && typeof v !== 'string')) bad(); return v;
  }
  return v;
}

// ---------- evaluator ----------
class Ctx {
  constructor(opts) { this.opts = opts; this.materials = [{ ...DEFAULT_MATERIAL }]; this.unit = 'm'; this.warnings = []; this.t0 = Date.now(); this.approx = false; this.shown = null; }
  mat(spec) {   // material value {kind:'material', ...} -> index in the table
    let i = this.materials.findIndex(m => m.name === spec.name);
    const rec = { name: spec.name, color: spec.color, metallic: spec.metallic, roughness: spec.roughness, emissive: spec.emissive, opacity: spec.opacity };
    if (i >= 0) { if (spec.explicit) this.materials[i] = rec; return i; }
    this.materials.push(rec); return this.materials.length - 1;
  }
  check() {
    if (Date.now() - this.t0 > this.opts.timeLimit) throw new ScriptError('The script took too long to evaluate and was stopped.', 0, 0, 'TIMEOUT', 'Lower segment counts, or build the shape in smaller steps.');
  }
}
const solid = mesh => ({ kind: 'solid', mesh });
const ob = ctx => ({ strict: ctx.opts.strict });
function boolOp(ctx, op, a, b, label) { const r = boolean(op, a.mesh, b.mesh, { strict: ctx.opts.strict, label }); if (r.approximate) ctx.approx = true; return solid(r.mesh); }
function placedTools(tool, at) {
  if (!at) return [tool.mesh];
  if (!Array.isArray(at) || !at.length) throw new ScriptError('cut(): "at" needs a list of positions, like at=[[1,0,0],[-1,0,0]].', 0, 0, 'TYPE');
  return at.map(p => { const v = coerce(p, 'vec3', 'cut', 'at'); return O.moved(tool.mesh, v[0], v[1], v[2]); });
}
const apart = (a, b) => { const A = G.bbox(a), B = G.bbox(b); for (let k = 0; k < 3; k++) if (A.max[k] < B.min[k] - 1e-9 || B.max[k] < A.min[k] - 1e-9) return true; return false; };
function cutMany(ctx, base, tools, label) {
  let groups = [], cur = [];   // pack mutually separate tools into one compound cutter; the rest go one by one
  for (const t of tools) { if (cur.every(c => apart(c, t))) cur.push(t); else { groups.push(cur); cur = [t]; } }
  groups.push(cur);
  let acc = base; for (const g of groups) { const tool = g.length === 1 ? g[0] : G.mergeMeshes(g); const r = boolean('cut', acc, tool, { strict: ctx.opts.strict, label }); if (r.approximate) ctx.approx = true; acc = r.mesh; ctx.check(); }
  return acc;
}

// --- primitives
def('box', 'w:num! h:num=null d:num=null', 'A box, centred on the origin. One number makes a cube. Width is X, height is Y (up), depth is Z.', (c, w, h, d) => solid(S.box(w, h == null ? w : h, d == null ? w : d)), { group: 'Shapes' });
def('cyl', 'r:num! h:num! segs:int=32 r2:num=null', 'A cylinder standing on Y. Give r2 for a tapered one (a cone frustum).', (c, r, h, segs, r2) => solid(S.cylinder(r, h, segs, r2)), { group: 'Shapes' });
def('cone', 'r:num! h:num! segs:int=32', 'A cone with its point up.', (c, r, h, segs) => solid(S.cone(r, h, segs)), { group: 'Shapes' });
def('sphere', 'r:num! segs:int=24', 'A sphere.', (c, r, segs) => solid(S.sphere(r, segs)), { group: 'Shapes' });
def('torus', 'R:num! r:num! segs:int=32 tsegs:int=16', 'A ring lying flat: R is the ring radius, r the tube radius.', (c, R, r, s, t) => solid(S.torus(R, r, s, t)), { group: 'Shapes' });
def('plane', 'w:num! d:num!', 'A flat open surface facing up. Give it thickness with solidify().', (c, w, d) => solid(S.plane(w, d)), { group: 'Shapes' });
// --- profiles
def('rect', 'w:num! h:num!', '2D rectangle for extrude, loft and sweep.', (c, w, h) => S.rect(w, h), { group: 'Profiles' });
def('circle', 'r:num! segs:int=32', '2D circle.', (c, r, s) => S.circle(r, s), { group: 'Profiles' });
def('ellipse', 'a:num! b:num! segs:int=32', '2D ellipse.', (c, a, b, s) => S.ellipse(a, b, s), { group: 'Profiles' });
def('ngon', 'r:num! n:int!', '2D regular polygon with n sides.', (c, r, n) => S.ngon(r, n), { group: 'Profiles' });
def('star', 'outer:num! inner:num! points:int!', '2D star.', (c, a, b, n) => S.star(a, b, n), { group: 'Profiles' });
def('rrect', 'w:num! h:num! r:num!', '2D rectangle with rounded corners.', (c, w, h, r) => S.rrect(w, h, r), { group: 'Profiles' });
def('gear', 'teeth:int! radius:num! depth:num!', '2D gear outline: flat-topped teeth around a pitch radius.', (c, t, r, d) => S.gearProfile(t, r, d), { group: 'Profiles' });
def('poly', 'points:pts!', '2D polygon from [[x, z], …] points, in order around the outline. It must not cross itself.', (c, pts) => {
  if (pts.length < 3 || pts.some(p => p.length !== 2)) throw new ScriptError('poly(): give at least three points, each like [x, z].', 0, 0, 'TYPE'); return S.profile(pts.map(p => [p[0], p[1]]));
}, { group: 'Profiles' });
// --- builders
def('extrude', '@profile h:num! scale:num=1 twist:num=0', 'Push a 2D profile up along Y into a solid. scale tapers the top, twist turns it (degrees).', (c, p, h, s, tw) => solid(S.extrude(p, h, { scale: s, twist: tw })), { group: 'Build' });
def('loft', 'h:num! *profiles:profile', 'Blend between 2D profiles stacked evenly over a height: loft(2, circle(1), rect(0.5, 0.5)).', (c, h, ps) => solid(S.loft(h, ps)), { group: 'Build' });
def('revolve', 'points:pts! segs:int=32 angle:num=360 ring:bool=false smooth:int=0', 'Spin a side profile around the Y axis. points are [radius, height] pairs. By default the ends close onto the axis (a vase, a ball); ring=true treats the points as a closed outline that stays away from the axis (a hollow shade, a washer). smooth=8 rounds the profile through your points with a spline, so a vase is not faceted.', (c, pts, segs, a, ring, sm) => solid(S.revolve(sm > 0 ? L.spline(pts, Math.min(32, sm), ring) : pts, segs, a, ring)), { group: 'Build' });
def('path', 'bend:num=0 *points:vec3', 'A 3D route for sweep(): path([0,0,0], [0,2,0], [1,3,0], bend=0.4). bend rounds the corners.', (c, bend, pts) => S.makePath(pts, bend), { group: 'Build' });
def('sweep', '@profile path:path! twist:num=0', 'Drag a 2D profile along a path to make a pipe, rail or handle.', (c, p, path, tw) => solid(S.sweep(p, path, { twist: tw })), { group: 'Build' });
// --- booleans and finishing
def('union', '@solid other:solid!', 'Merge two solids into one.', (c, a, b) => boolOp(c, 'union', a, b, 'union'), { group: 'Combine', consumes: true });
def('cut', '@solid tool:solid! at:list=null', 'Cut the tool out of the shape. at=[[x,y,z], …] repeats the tool at each position.', (c, a, tool, at) => solid(cutMany(c, a.mesh, placedTools(tool, at), 'cut')), { group: 'Combine', consumes: true });
def('intersect', '@solid other:solid!', 'Keep only the part where both solids overlap.', (c, a, b) => boolOp(c, 'intersect', a, b, 'intersect'), { group: 'Combine', consumes: true });
def('join', '*solids:solid', 'Put solids together in one part without merging them (they can overlap). Cheap, and keeps each material.', (c, l) => { if (!l.length) throw new ScriptError('join(): give at least one solid.', 0, 0, 'TYPE'); return solid(G.mergeMeshes(l.map(s => s.mesh))); }, { group: 'Combine', consumes: true });
def('drill', '@solid r:num! at:list=null depth:num=null segs:int=24', 'Straight holes along Y. Without depth they go all the way through. at=[[x,z], …] picks where (default the centre).', (c, a, r, at, depth, segs) => {
  const bb = G.bbox(a.mesh), through = depth == null, len = through ? bb.size[1] + 2 : depth + 1, tool = S.cylinder(r, len, segs), y = through ? bb.center[1] : bb.max[1] - depth / 2 + 0.5;
  const pos = (at || [[bb.center[0], bb.center[2]]]).map(p => { const v = coerce(p, 'vec3', 'drill', 'at'); return O.moved(tool, v[0], y, v[2]); });
  return solid(cutMany(c, a.mesh, pos, 'drill'));
}, { group: 'Combine' });
def('bevel', '@solid size:num! edges:str=sharp segs:int=1', 'Chamfer (segs=1) or round (segs 2 and up) outside edges. edges: sharp, top_rim, bottom_rim, rim, vertical, horizontal, joined with + .', (c, a, w, sel, segs) => solid(O.bevel(a.mesh, w, sel, segs, ob(c))), { group: 'Finish' });
def('shell', '@solid thickness:num! open:str=null', 'Hollow a solid. open=top removes that face, making a tray, cup or box.', (c, a, t, open) => solid(O.shell(a.mesh, t, open, ob(c))), { group: 'Finish' });
def('solidify', '@solid thickness:num!', 'Give an open surface (plane, partial revolve) thickness.', (c, a, t) => solid(O.solidify(a.mesh, t)), { group: 'Finish' });
def('mirror', '@solid axis:str=x keep:bool=true', 'Mirror across the origin plane of that axis (x, y or z). keep=true joins the mirror image to the original.', (c, a, ax, keep) => {
  if (!'xyz'.includes(ax) || ax.length !== 1) throw new ScriptError(`mirror(): the axis should be "x", "y" or "z", not "${ax}".`, 0, 0, 'TYPE');
  return solid(keep ? O.mirrorKeep(a.mesh, ax, ob(c)) : O.mirrored(a.mesh, ax));
}, { group: 'Finish' });
def('pattern_linear', '@solid n:int! step:vec3!', 'n copies in a row, each moved by step.', (c, a, n, step) => { if (n < 1 || n > 500) throw new ScriptError('pattern_linear(): n should be between 1 and 500.', 0, 0, 'TYPE'); return solid(O.patternLinear(a.mesh, n, step, ob(c))); }, { group: 'Finish' });
def('pattern_radial', '@solid n:int! axis:str=y angle:num=360 center:vec3=null', 'n copies spun around an axis (y by default) through center.', (c, a, n, ax, angle, center) => { if (n < 1 || n > 500) throw new ScriptError('pattern_radial(): n should be between 1 and 500.', 0, 0, 'TYPE'); return solid(O.patternRadial(a.mesh, n, ax, angle, center || [0, 0, 0], ob(c))); }, { group: 'Finish' });
// --- placement
def('move', '@solid x:num=0 y:num=0 z:num=0', 'Move the shape.', (c, a, x, y, z) => solid(O.moved(a.mesh, x, y, z)), { group: 'Place' });
def('rot', '@solid x:num=0 y:num=0 z:num=0', 'Turn the shape by degrees about X, then Y, then Z.', (c, a, x, y, z) => solid(O.rotated(a.mesh, x, y, z)), { group: 'Place' });
def('scale', '@solid x:num! y:num=null z:num=null', 'Scale the shape. One number scales evenly.', (c, a, x, y, z) => { const s = [x, y == null ? x : y, z == null ? x : z]; if (s.some(v => !(Math.abs(v) > 1e-9))) throw new ScriptError('scale(): a factor of zero would flatten the shape.', 0, 0, 'TYPE'); return solid(O.scaled(a.mesh, ...s)); }, { group: 'Place' });
def('center', '@solid', 'Centre the shape on the origin.', (c, a) => { const b = G.bbox(a.mesh); return solid(O.moved(a.mesh, -b.center[0], -b.center[1], -b.center[2])); }, { group: 'Place' });
def('ground', '@solid', 'Move the shape straight down or up so its lowest point sits on y = 0.', (c, a) => solid(O.alignTo(a.mesh, 'y', 'min', 0)), { group: 'Place' });
def('on', '@solid base:solid! face:str=top dx:num=0 dy:num=0 dz:num=0 gap:num=0', 'Rest the shape on another one: on(base) sets it on top; face can be top, bottom, left, right, front or back. dx, dy, dz nudge it, gap leaves a space.', (c, a, base, face, dx, dy, dz, gap) => solid(O.placeOn(a.mesh, base.mesh, face, { dx, dy, dz, gap })), { group: 'Place' });
def('align', '@solid axis:str! mode:str=min to:any=0', 'Line up one side: align("y", "min", 0) puts the bottom at 0. mode is min, center or max. to is a number or another solid (its same side).', (c, a, ax, mode, to) => {
  if (!'xyz'.includes(ax) || ax.length !== 1) throw new ScriptError(`align(): the axis should be "x", "y" or "z", not "${ax}".`, 0, 0, 'TYPE');
  if (!['min', 'center', 'max'].includes(mode)) throw new ScriptError(`align(): mode should be min, center or max, not "${mode}".`, 0, 0, 'TYPE');
  let target = to; if (isSolid(to)) { const b = G.bbox(to.mesh), k = 'xyz'.indexOf(ax); target = mode === 'min' ? b.min[k] : mode === 'max' ? b.max[k] : b.center[k]; }
  if (typeof target !== 'number') throw new ScriptError('align(): "to" should be a number or a solid.', 0, 0, 'TYPE');
  return solid(O.alignTo(a.mesh, ax, mode, target));
}, { group: 'Place' });
// --- materials
const matSpec = (c, name, color, metallic, roughness, emit, opacity, explicit) => {
  let col = color == null ? null : parseColor(color); if (color != null && !col) throw new ScriptError(`mat(): "${color}" is not a colour. Use "#rrggbb", a name like "steel", or [r, g, b].`, 0, 0, 'TYPE');
  const have = c.materials.find(m => m.name === name);
  if (!col) { if (have) return { ...have, kind: 'material' }; col = DEFAULT_MATERIAL.color; }
  const em = typeof emit === 'number' ? col.map(v => v * emit) : (parseColor(emit) || [0, 0, 0]);
  return { kind: 'material', name, color: col, metallic: Math.max(0, Math.min(1, metallic)), roughness: Math.max(0.04, Math.min(1, roughness)), emissive: em, opacity: Math.max(0, Math.min(1, opacity)), explicit };
};
def('mat', '@solid name:mat! color:any=null metallic:num=0 roughness:num=0.6 emit:any=0 opacity:num=1', 'Give the whole shape a material: mat("steel", "#9aa7b4", metallic=1, roughness=0.3). A name alone reuses a material made earlier, or pass one made with material().', (c, a, name, color, me, ro, em, op) => {
  const spec = typeof name === 'string' ? matSpec(c, name, color, me, ro, em, op, color != null) : name;
  if (typeof name === 'string' && !color && !c.materials.some(m => m.name === name)) throw new ScriptError(`mat(): "${name}" is new, so it needs a colour: mat("${name}", "#rrggbb").`, 0, 0, 'ARGS');
  return solid(G.setMaterial(a.mesh, c.mat(spec)));
}, { group: 'Material' });
def('material', 'name:str! color:any=null metallic:num=0 roughness:num=0.6 emit:any=0 opacity:num=1', 'Define a material once, then reuse it: paint(top, wood).', (c, name, color, me, ro, em, op) => { const m = matSpec(c, name, color, me, ro, em, op, color != null); c.mat(m); return m; }, { group: 'Material' });
def('paint', '@solid faces:str! material:mat!', 'Colour some faces: paint(top, "wood"). faces: top, bottom, sides, up, down, front, back, left, right, joined with + .', (c, a, faces, m) => {
  let mi; if (typeof m === 'string') { mi = c.materials.findIndex(x => x.name === m); if (mi < 0) throw new ScriptError(`paint(): there is no material called "${m}" yet.`, 0, 0, 'NAME', 'Create it first with material("' + m + '", "#rrggbb") or mat(...).'); } else mi = c.mat(m);
  return solid(G.setMaterial(a.mesh, mi, selectFaces(a.mesh, faces)));
}, { group: 'Material' });
def('units', 'name:str!', 'Say what one unit is: units("mm") for millimetres. Exports are scaled to metres. Default is metres.', (c, n) => { if (!{ m: 1, mm: 0.001, cm: 0.01, in: 0.0254, ft: 0.3048 }[n]) throw new ScriptError(`units(): "${n}" is not one of m, cm, mm, in, ft.`, 0, 0, 'TYPE'); c.unit = n; return null; }, { group: 'Misc' });
def('show', '*things:any', 'List exactly which values become parts. Without show(), every named solid that was not used to build another is a part. Names starting with _ are always hidden.', (c, l) => { c.shown = l.filter(isSolid); return null; }, { group: 'Misc' });
// --- measuring and maths
const dimOf = (k) => (c, s) => G.bbox(s.mesh).size[k];
def('width', 's:solid!', 'Size along X.', dimOf(0), { group: 'Measure' });
def('height', 's:solid!', 'Size along Y.', dimOf(1), { group: 'Measure' });
def('depth', 's:solid!', 'Size along Z.', dimOf(2), { group: 'Measure' });
def('volume', 's:solid!', 'Volume in cubic units.', (c, s) => Math.abs(G.volume(s.mesh)), { group: 'Measure' });
const D = Math.PI / 180;
for (const [n, f] of [['sin', x => Math.sin(x * D)], ['cos', x => Math.cos(x * D)], ['tan', x => Math.tan(x * D)], ['sqrt', Math.sqrt], ['abs', Math.abs], ['floor', Math.floor], ['ceil', Math.ceil], ['round', Math.round]]) def(n, 'x:num!', n === 'sin' || n === 'cos' || n === 'tan' ? `${n} of an angle in degrees.` : `${n} of a number.`, (c, x) => f(x), { group: 'Maths' });
def('min', 'a:num! b:num!', 'Smaller of two numbers.', (c, a, b) => Math.min(a, b), { group: 'Maths' });
def('max', 'a:num! b:num!', 'Larger of two numbers.', (c, a, b) => Math.max(a, b), { group: 'Maths' });
def('pow', 'a:num! b:num!', 'a to the power b.', (c, a, b) => Math.pow(a, b), { group: 'Maths' });
def('clamp', 'x:num! lo:num! hi:num!', 'Keep x between lo and hi.', (c, x, lo, hi) => Math.max(lo, Math.min(hi, x)), { group: 'Maths' });
def('range', 'n:int!', 'The list [0, 1, … n-1].', (c, n) => { if (n < 0 || n > 1000) throw new ScriptError('range(): n should be between 0 and 1000.', 0, 0, 'TYPE'); return Array.from({ length: n }, (_, i) => i); }, { group: 'Maths' });
// --- detail tools (see lib.js)
const libErr = (e) => { if (e instanceof L.LibError) { const se = new ScriptError(e.message, 0, 0, e.code, e.hint); throw se; } throw e; };
const wrap = fn => (...a) => { try { return fn(...a); } catch (e) { return libErr(e); } };
def('subdivide', '@solid levels:int=1', 'Smooth and round a solid into an organic form (Loop subdivision). Each level makes four times the triangles and shrinks the shape a little. Start from a coarse shape: box(1,1,1) | subdivide(2) is a pillow.', wrap((c, a, n) => { if (n < 0 || n > 5) throw new ScriptError('subdivide(): levels should be between 0 and 5.', 0, 0, 'TYPE'); return solid(L.subdivide(a.mesh, n, c.opts.maxTris)); }), { group: 'Detail' });
def('refine', '@solid edge:num!', 'Split triangles until no edge is longer than this, without smoothing. Do this before twist, bend, taper or displace so there are enough points to move.', wrap((c, a, e) => solid(L.refine(a.mesh, e, c.opts.maxTris))), { group: 'Detail' });
def('displace', '@solid amount:num! freq:num=1 seed:int=0', 'Push the surface in and out with smooth noise along its normals: rock, bark, skin. Needs a refined or subdivided mesh. freq is bumps per unit.', wrap((c, a, amp, f, seed) => solid(L.displace(a.mesh, amp, f, seed))), { group: 'Detail' });
def('twist', '@solid degrees:num! axis:str=y', 'Turn the shape more and more along an axis: degrees per unit of length. refine() first for a smooth result.', wrap((c, a, d, ax) => solid(L.twist(a.mesh, d, ax))), { group: 'Detail' });
def('taper', '@solid top:num! bottom:num=1 axis:str=y', 'Scale the cross-section along an axis: taper(0.5) narrows the top to half. refine() first for smooth results.', wrap((c, a, t, b, ax) => solid(L.taper(a.mesh, t, b, ax))), { group: 'Detail' });
def('bend', '@solid degrees:num! axis:str=y', 'Curve the shape along an axis (y bends toward +x). refine() first for a smooth curve.', wrap((c, a, d, ax) => solid(L.bend(a.mesh, d, ax))), { group: 'Detail' });
def('extrude_face', '@solid faces:str! distance:num!', 'Push a face out (or in, with a negative distance): a boss, a button, a pocket. Works on one flat face at a time: extrude_face(top, 0.2).', wrap((c, a, f, d) => solid(L.extrudeFace(a.mesh, f, d))), { group: 'Detail' });
def('inset', '@solid faces:str! amount:num! depth:num=0', 'Shrink a face inwards to make a border; depth sinks it (negative) or raises it (positive) with straight walls: inset(top, 0.05, -0.02) is a recessed panel, inset(top, 0.05, 0.02) a raised one. Without depth it only draws the border, so the face stays one flat face to the selectors.', wrap((c, a, f, amt, d) => solid(L.insetFace(a.mesh, f, amt, d))), { group: 'Detail' });
def('scatter', '@solid n:int! width:num! depth:num! seed:int=0 scale:list=null spin:bool=true y:num=0', 'Many joined copies at random places on a rectangle (rocks, studs, leaves). scale=[min,max] varies the size. Same seed, same layout.', wrap((c, a, n, w, d, seed, sc, spin, y) => solid(L.scatter(a.mesh, n, w, d, seed, sc && sc.length === 2 ? sc : [1, 1], spin, y))), { group: 'Detail' });
def('grid', '@solid nx:int! nz:int! dx:num! dz:num!', 'A grid of joined copies centred on the origin: windows, tiles, rivets, pillars.', wrap((c, a, nx, nz, dx, dz) => solid(L.grid(a.mesh, nx, nz, dx, dz))), { group: 'Detail' });
def('along', '@solid n:int! path:path! upright:bool=true', 'n joined copies spaced evenly along a path, turned to follow it: balusters, studs, lamps along a rail.', wrap((c, a, n, path, up) => solid(L.along(a.mesh, path.pts, n, up))), { group: 'Detail' });
def('spline', 'points:pts! per:int=8 closed:bool=false', 'A smooth curve through points (every point is kept). Feed it to revolve() for a vase that is round instead of faceted, or to poly() for a smooth outline.', wrap((c, pts, per, closed) => L.spline(pts, Math.max(1, Math.min(32, per)), closed)), { group: 'Detail' });
def('map', 'list:list! f:fn!', 'Call a function on every item: map(range(5), leg) with fn leg(i) = box(0.1, 1, 0.1) | move(i, 0, 0). A function whose second parameter has no default also gets the index. join(map(…)) puts the results together.', (c, list, f) => { if (list.length > 2000) throw new ScriptError('map(): the list is longer than 2000 items.', 0, 0, 'TYPE'); return list.map((x, i) => { c.check(); return f.params.length > 1 && !f.params[1].def ? c.callFn(f, [x, i]) : c.callFn(f, [x]); }); }, { group: 'Maths' });
def('len', 'list:list!', 'How many items a list has.', (c, l) => l.length, { group: 'Maths' });
def('lerp', 'a:num! b:num! t:num!', 'a + (b - a) * t.', (c, a, b, t) => a + (b - a) * t, { group: 'Maths' });
def('rand', 'i:num=0 seed:int=0', 'A repeatable random number from 0 to 1. Same i and seed always give the same value; use the loop index as i.', (c, i, seed) => { const r = L.rng(Math.floor(i * 7919) + seed * 104729); r(); return r(); }, { group: 'Maths' });
def('noise', 'x:num! y:num=0 z:num=0 seed:int=0', 'Smooth value noise from 0 to 1.', (c, x, y, z, seed) => L.noise3(x, y, z, seed), { group: 'Maths' });
def('linspace', 'a:num! b:num! n:int!', 'n evenly spaced numbers from a to b, inclusive.', (c, a, b, n) => { if (n < 1 || n > 2000) throw new ScriptError('linspace(): n should be between 1 and 2000.', 0, 0, 'TYPE'); return Array.from({ length: n }, (_, i) => n === 1 ? a : a + (b - a) * i / (n - 1)); }, { group: 'Maths' });
def('mesh', 'name:str!', 'A mesh made elsewhere, such as a p5 sketch that called publishMesh("name", geometry), as a solid you can cut, bevel, move and paint. Its units are metres.', wrap((c, name) => { const m = c.opts.meshes && c.opts.meshes[name]; if (!m) { const have = Object.keys(c.opts.meshes || {}); throw new ScriptError(`mesh(): there is no mesh called "${name}".`, 0, 0, 'NAME', have.length ? 'Available: ' + have.join(', ') + '.' : 'No meshes are loaded. In Lab, call publishMesh("' + name + '", geometry) in your p5 sketch and press Send to 3D.'); } return solid(L.fromPayload(m, 'mesh("' + name + '")')); }), { group: 'Shapes' });
const CONSTS = { pi: Math.PI, true: true, false: false };

function suggest(name, list) {
  const lev = (a, b) => { const p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let prev = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } } return p[b.length]; };
  const best = list.map(x => [x, lev(name, x)]).sort((a, b) => a[1] - b[1])[0]; return best && best[1] <= Math.max(2, name.length / 3) ? best[0] : null;
}

export function evaluate(src, options = {}) {
  const opts = { strict: true, lint: true, maxTris: 400000, timeLimit: 20000, ...options }, t0 = Date.now(), ctx = new Ctx(opts);
  const vars = new Map(), order = [], consumed = new Set(), bare = []; let scope = null, fnDepth = 0;
  const eat = name => { if (!scope) consumed.add(name); };
  const result = { ok: true, parts: [], materials: ctx.materials, errors: [], warnings: ctx.warnings, report: null, unit: 'm', ms: 0, source: src };
  const lines = String(src).split('\n');
  const fail = (e) => {
    let line = e.line || 1, col = e.col || 1, msg = e.message, code = e.code || 'ERROR', hint = e.hint || '';
    if (!(e instanceof ScriptError) && !(e instanceof CsgError || e instanceof S.ShapeError || e instanceof O.OpError || e instanceof SelectError)) { code = 'INTERNAL'; msg = 'Something went wrong while building this shape: ' + e.message; hint = 'Try simpler numbers or fewer segments. If it keeps happening, report the script.'; }
    result.ok = false; result.errors.push({ line, col, code, message: msg, hint, text: lines[line - 1] || '' });
  };
  let ast; try { ast = parse(src); } catch (e) { fail(e); finish(); return result; }

  function evalNode(n, stage) {
    ctx.check();
    switch (n.t) {
      case 'num': case 'str': return n.v;
      case 'list': return n.items.map(x => evalNode(x));
      case 'neg': { const v = evalNode(n.v); if (typeof v !== 'number') throw new ScriptError(`A minus sign needs a number, but this is ${typeName(v)}.`, n.line, n.col, 'TYPE'); return -v; }
      case 'bin': {
        const a = evalNode(n.l), b = evalNode(n.r);
        if (typeof a === 'number' && typeof b === 'number') { if (n.op === '/' && b === 0) throw new ScriptError('Division by zero.', n.line, n.col, 'MATH'); return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : n.op === '/' ? a / b : a % b; }
        if (n.op === '+' && typeof a === 'string' && typeof b === 'string') return a + b;
        if (isSolid(a) || isSolid(b)) throw new ScriptError(`${n.op} works on numbers. To combine shapes use union(), cut() or join().`, n.line, n.col, 'TYPE');
        throw new ScriptError(`${n.op} works on numbers, but this is ${typeName(a)} ${n.op} ${typeName(b)}.`, n.line, n.col, 'TYPE');
      }
      case 'id': {
        if (scope && scope.has(n.name)) return scope.get(n.name);
        if (vars.has(n.name)) return vars.get(n.name);
        if (n.name in CONSTS) return CONSTS[n.name];
        if (SELECTORS.includes(n.name)) return n.name;
        if (FN.has(n.name)) throw new ScriptError(`"${n.name}" is an operation; write ${n.name}(…) with brackets.`, n.line, n.col, 'NAME');
        if (ctx.materials.some(m => m.name === n.name)) throw new ScriptError(`"${n.name}" is a material name, not a value yet.`, n.line, n.col, 'NAME', `Use it in quotes: mat("${n.name}"). Or define it first with ${n.name} = material("${n.name}", "#rrggbb") and then mat(${n.name}) works.`);
        const s = suggest(n.name, [...(scope ? scope.keys() : []), ...vars.keys(), ...Object.keys(CONSTS), ...SELECTORS]);
        throw new ScriptError(`There is no value called "${n.name}".` + (s ? ` Did you mean "${s}"?` : ''), n.line, n.col, 'NAME', 'Names must be assigned before they are used: name = box(1, 1, 1).');
      }
      case 'pipe': {
        let v = evalNode(n.first); if (n.first.t === 'id' && isSolid(v)) eat(n.first.name);
        for (const st of n.stages) v = call(st, v, true);
        return v;
      }
      case 'call': return call(n, undefined, false);
    }
    throw new ScriptError('Unknown expression.', n.line, n.col, 'INTERNAL');
  }
  function call(n, subject, piped) {
    const uf = (scope && scope.get(n.name)) || vars.get(n.name);
    if (uf && uf.kind === 'fn') return callUser(uf, n, subject, piped);
    let f = FN.get(n.name);
    if (piped && n.name === 'material') f = FN.get('mat');   // material() and mat() are the same thing when you pipe a shape into it
    else if (!piped && n.name === 'mat' && n.args.length && n.args[0].value.t === 'str') f = FN.get('material');   // mat("oak", "#a07040") on its own makes a reusable material
    if (!f) { const s = suggest(n.name, [...FN.keys()]); throw new ScriptError(`There is no operation called "${n.name}".` + (s ? ` Did you mean "${s}"?` : ''), n.line, n.col, 'NAME', 'See docs/MODELING.md for the full list.'); }
    const pos = [], kw = {}, posNodes = [], kwNodes = {};
    for (const a of n.args) { const v = evalNode(a.value); (a.name ? (kwNodes[a.name] = a.value) : posNodes.push(a.value)); if (a.name) { if (a.name in kw) throw new ScriptError(`${n.name}(): "${a.name}" is given twice.`, n.line, n.col, 'ARGS'); kw[a.name] = v; } else pos.push(v); if (f.consumes && !a.name && a.value.t === 'id' && isSolid(v)) eat(a.value.name); if (f.consumes && a.name && a.value.t === 'id' && isSolid(v)) eat(a.value.name); }
    if (!piped && f.subject && n.args.length && !n.args[0].name && n.args[0].value.t === 'id' && isSolid(pos[0])) eat(n.args[0].value.name);   // the first thing handed to an operation becomes the thing it builds on
    if (n.name === 'path' && !('bend' in kw)) kw.bend = 0;   // path(p1, p2, …): the points are positional, bend is only ever named
    if (piped) posNodes.unshift(null);
    if (piped) { if (!f.subject) throw new ScriptError(`${n.name}() makes a new shape, so it cannot follow a |. Put it inside another operation, like cut(${n.name}(…)).`, n.line, n.col, 'PIPE'); pos.unshift(subject); }
    else if (f.subject && !pos.length && !('subject' in kw)) throw new ScriptError(`${n.name}() needs ${f.subject === 'solid' ? 'a shape' : 'a ' + f.subject} to work on: pipe one in (shape | ${n.name}(…)) or pass it first.`, n.line, n.col, 'ARGS');
    const args = [], names = f.params.map(p => p.name);
    let pi = 0;
    for (const p of f.params) {
      let v;
      let srcNode = null;
      if (p.name in kw) { v = kw[p.name]; srcNode = kwNodes[p.name]; } else if (pi < pos.length) { srcNode = posNodes[pi]; v = pos[pi++]; } else v = undefined;
      if (p.type === 'str' && isSolid(v) && srcNode && srcNode.t === 'id' && SELECTORS.includes(srcNode.name)) v = srcNode.name;   // a shape you named "top" must not hide the selector "top"
      if (p.name in kw && pi < pos.length && false) pi++;
      if (v === undefined) { if (p.req) throw new ScriptError(`${n.name}() needs "${p.name}": ${signature(f)}.`, n.line, n.col, 'ARGS'); v = p.def === undefined ? null : p.def; args.push(v); continue; }
      if (v === null && !p.req) { args.push(p.def == null ? null : p.def); continue; }
      args.push(coerceAt(v, p.type, n, p.name));
    }
    let rest = []; if (f.rest) { rest = pos.slice(pi).flatMap(v => f.rest.type === 'solid' && Array.isArray(v) ? v : [v]).map(v => coerceAt(v, f.rest.type, n, f.rest.name)); } else if (pi < pos.length) throw new ScriptError(`${n.name}() takes at most ${f.params.filter(p => !p.subject).length} values, but got ${pos.length - (piped ? 1 : 0)}: ${signature(f)}.`, n.line, n.col, 'ARGS');
    for (const k of Object.keys(kw)) if (!names.includes(k)) { const s = suggest(k, names); throw new ScriptError(`${n.name}() has no option called "${k}".` + (s ? ` Did you mean "${s}"?` : ` Options: ${names.filter(x => x !== 'subject').join(', ') || 'none'}.`), n.line, n.col, 'ARGS'); }
    // variadic: first positional (before the rest) are the fixed params; rest follow
    let out;
    try { out = f.rest ? f.fn(ctx, ...args, rest) : f.fn(ctx, ...args); }
    catch (e) { if (e instanceof ScriptError) { if (!e.line || e.line === 1 && !e.col) { e.line = n.line; e.col = n.col; } else if (!e.col) { e.line = n.line; e.col = n.col; } throw e; } if (e && (e instanceof CsgError || e instanceof S.ShapeError || e instanceof O.OpError || e instanceof SelectError)) { const se = new ScriptError(prefix(n.name, e.message), n.line, n.col, e.code, e.hint); throw se; } throw Object.assign(new ScriptError(String(e && e.message || e), n.line, n.col, 'INTERNAL'), { inner: e }); }
    if (isSolid(out)) { if (out.mesh.idx.length / 3 > opts.maxTris) throw new ScriptError(`${n.name}(): the shape has more than ${opts.maxTris.toLocaleString()} triangles.`, n.line, n.col, 'TOO_BIG', 'Lower the segment counts.'); }
    return out;
  }
  function bindArgs(uf, pos, kw, n) {
    const frame = new Map(), names = uf.params.map(p => p.name); let pi = 0;
    for (const k of Object.keys(kw)) if (!names.includes(k)) throw new ScriptError(`${uf.name}() has no option called "${k}". Options: ${names.join(', ') || 'none'}.`, n.line, n.col, 'ARGS');
    if (pos.length > uf.params.length) throw new ScriptError(`${uf.name}() takes at most ${uf.params.length} values, but got ${pos.length}: fn ${uf.name}(${names.join(', ')}).`, n.line, n.col, 'ARGS');
    const saved = scope; scope = frame;
    try { for (const p of uf.params) { if (p.name in kw) frame.set(p.name, kw[p.name]); else if (pi < pos.length) frame.set(p.name, pos[pi++]); else if (p.def) frame.set(p.name, evalNode(p.def)); else throw new ScriptError(`${uf.name}() needs "${p.name}": fn ${uf.name}(${names.join(', ')}).`, n.line, n.col, 'ARGS'); } } finally { scope = saved; }
    return frame;
  }
  function runFn(uf, frame, n) {
    if (++fnDepth > 40) { fnDepth = 0; throw new ScriptError(`${uf.name}() calls itself too deeply.`, n.line, n.col, 'RECURSION', 'A function cannot call itself. Use map(range(n), fn) to repeat.'); }
    const saved = scope; scope = frame; try { return evalNode(uf.body); } finally { scope = saved; fnDepth = Math.max(0, fnDepth - 1); }
  }
  function callUser(uf, n, subject, piped) {
    const pos = [], kw = {}; for (const a of n.args) { const v = evalNode(a.value); if (a.name) kw[a.name] = v; else pos.push(v); }
    if (piped) pos.unshift(subject);
    return runFn(uf, bindArgs(uf, pos, kw, n), n);
  }
  ctx.callFn = (uf, args, n) => runFn(uf, bindArgs(uf, args, {}, n || { line: 0, col: 0 }), n || { line: 0, col: 0 });
  const prefix = (name, msg) => new RegExp('^' + name + '\\(').test(msg) || /^[a-z_]+\(\):/.test(msg) ? msg : `${name}(): ${msg}`;
  function coerceAt(v, type, n, pname) { try { return coerce(v, type, n.name, pname); } catch (e) { if (e instanceof ScriptError) { e.line = n.line; e.col = n.col; } throw e; } }

  try {
    for (const s of ast) {
      if (s.t === 'fn') { vars.set(s.name, { kind: 'fn', name: s.name, params: s.params, body: s.body, line: s.line }); continue; }
      if (s.t === 'assign' && SELECTORS.includes(s.name) && !result.warnings.some(w => w.code === 'SELECTOR_NAME')) result.warnings.push({ code: 'SELECTOR_NAME', level: 'warn', message: `"${s.name}" is also a face selector (top, bottom, sides…). It still works as a selector inside bevel(…) and paint(…), but a clearer name such as ${s.name}_part avoids confusion.` });
      const v = evalNode(s.value);
      if (s.t === 'assign') { vars.set(s.name, v); if (isSolid(v)) { const i = order.indexOf(s.name); if (i >= 0) order.splice(i, 1); order.push(s.name); consumed.delete(s.name); } }
      else if (isSolid(v)) bare.push(v);
    }
  } catch (e) { fail(e); }
  finish();
  return result;

  function finish() {
    // choose parts
    const parts = []; const used = new Set();
    const nm = (base) => { let n = base, k = 2; while (used.has(n)) n = base + '_' + k++; used.add(n); return n; };
    if (ctx.shown) { for (const s of ctx.shown) { const name = [...vars].find(([, v]) => v === s); parts.push({ name: nm(name ? name[0] : 'part'), mesh: s.mesh }); } }
    else {
      for (const name of order) { const v = vars.get(name); if (name[0] === '_' || consumed.has(name) || !isSolid(v)) continue; parts.push({ name: nm(name), mesh: v.mesh }); }
      for (const b of bare) { if (parts.some(p => p.mesh === b.mesh)) continue; parts.push({ name: nm('model'), mesh: b.mesh }); }
      if (bare.length > 1 && !order.length) { /* several bare shapes: all kept as model, model_2 … */ }
    }
    result.parts = parts; result.unit = ctx.unit; result.materials = ctx.materials;
    for (const p of parts) { const b = G.bbox(p.mesh); p.bbox = { min: b.min, max: b.max, size: b.size }; p.materials = [...new Set(p.mesh.mat)]; }
    if (ctx.approx) { const w = { code: 'APPROXIMATE', level: 'warn', message: 'A cut needed a tiny nudge to come out clean (the tool shares a face with the shape). Make the tool longer than the shape, or move it slightly.' }; result.warnings.push(w); }
    if (opts.lint && parts.length) { try { result.report = lintParts(parts, { unit: ctx.unit, ...(opts.lintOptions || {}) }); } catch (e) { result.warnings.push({ code: 'LINT', level: 'info', message: 'The checks could not run: ' + e.message }); } }
    if (!parts.length && result.ok) result.warnings.push({ code: 'EMPTY', level: 'info', message: 'The script makes no shapes yet. Try: base = box(2, 1, 1)' });
    result.ms = Date.now() - t0;
  }
}
export { ScriptError };
