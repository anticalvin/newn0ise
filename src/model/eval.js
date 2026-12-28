import {filament} from './filament.js';
// n0ise modeling kit, layer 7: the evaluator. A script string goes in; named parts (meshes), materials, a lint report and plain-language errors come out.
// No DOM, no three.js, no globals: agents and tests call evaluate() directly. See docs/MODELING.md.
import { parse, ScriptError } from './lang.js';
import * as G from './geom.js';
import * as S from './shapes.js';
import { openGrid, loftSections } from './section-detail.js';
import { perforatedPanel } from './perforated-panel.js';
import { trimPath } from './trim-path.js';
import { withSurfaceNormals } from './normal-policy.js';
import * as O from './ops.js';
import { boolean, CsgError } from './csg.js';
import { selectEdges, selectFaces, FACE_SELECTORS, EDGE_SELECTORS, SelectError } from './select.js';
import { lintParts } from './lint.js';
import * as L from './lib.js';
import * as A from './assembly.js';
import { buildVolume } from './volume.js';
import * as X from './solids.js';
import { LOOKS, PATTERNS, WEATHER, findLook, lookNames, faceAxis, longAxis, projectedUV } from './surfaces.js';
import { placeOnSurface, SHAPES } from './inserts.js';
import { svgPanel, faceArt } from './face-art.js';
import { curveArt } from './curve-art.js';
import { sculptStroke, drapeSheet } from './sculptdetail.js';
import { polishRegion } from './polish-region.js';
import { softPanel, softRing } from './softskin.js';
import { stitchLine } from './stitchline.js';
import { quiltPanel } from './quilt.js';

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
const isAsm = A.isAsm, isAnchor = A.isAnchor, isThing1 = v => isSolid(v) || isAsm(v);
const isAsmList = v => Array.isArray(v) && v.length > 0 && v.every(isAsm);
const isThing = v => isThing1(v) || isAsmList(v);
const typeName = v => v == null ? 'nothing' : isSolid(v) ? 'a solid' : isAsm(v) ? 'an assembly' : isAnchor(v) ? 'an anchor' : v.kind === 'asmdef' ? 'an assembly definition' : v.kind === 'profile' ? 'a 2D profile' : v.kind === 'path' ? 'a path' : v.kind === 'material' ? 'a material' : v.kind === 'fn' ? 'a function' : Array.isArray(v) ? 'a list' : typeof v === 'number' ? 'a number' : typeof v === 'string' ? 'text' : typeof v === 'boolean' ? 'true/false' : 'a value';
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
    case 'solid': if (isAsm(v)) return A.asSolid(v); if (!isSolid(v)) bad(); return v;
    case 'profile': if (!v || v.kind !== 'profile') bad(); return v;
    case 'path': if (!v || v.kind !== 'path') bad(); return v;
    case 'fn': if (!v || v.kind !== 'fn') bad(); return v;
    case 'mat': if (!v || (v.kind !== 'material' && typeof v !== 'string')) bad(); return v;
  }
  return v;
}

// ---------- evaluator ----------
class Ctx {
  constructor(opts) { this.opts = opts; this.materials = [{ ...DEFAULT_MATERIAL }]; this.unit = 'm'; this.warnings = []; this.t0 = Date.now(); this.approx = false; this.shown = null; this.relations = []; this.attaches = []; }
  mat(spec) {   // material value {kind:'material', ...} -> index in the table
    let i = this.materials.findIndex(m => m.name === spec.name);
    const rec = { name: spec.name, color: spec.color, metallic: spec.metallic, roughness: spec.roughness, emissive: spec.emissive, opacity: spec.opacity }; for (const k of ['pattern', 'coat', 'coatRoughness', 'glass', 'ior', 'sheen', 'iridescence', 'anisotropy', 'anisotropyRotation', 'anisotropyGrain']) if (spec[k] != null) rec[k] = spec[k];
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
// a cutter nobody painted leaves the body's own material on the faces it makes, as a drill does
const CUTFACE = 65535;
function inherit(tool, body, run) {
  if (!body.mesh.mat[0] || tool.mesh.mat.some(m => m)) return run(tool);
  const mesh = run(solid(G.setMaterial(tool.mesh, CUTFACE)));   // marked while cutting, so the cut itself keeps the two sets of faces apart exactly as before
  return { ...mesh, mat: mesh.mat.map(m => m === CUTFACE ? body.mesh.mat[0] : m) };
}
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
def('rrect', 'w:num! h:num! r:num! segs:int=6', '2D rectangle with rounded corners; segs controls 3–120 steps per corner (6 by default, 16–32 for close-ups).', (c, w, h, r, segs) => { if (segs > 120) throw new S.ShapeError('rrect(): segs must be at most 120.'); return S.rrect(w, h, r, segs); }, { group: 'Profiles' });
def('gear', 'teeth:int! radius:num! depth:num!', '2D gear outline: flat-topped teeth around a pitch radius.', (c, t, r, d) => S.gearProfile(t, r, d), { group: 'Profiles' });
def('poly', 'points:pts!', '2D polygon from [[x, z], …] points, in order around the outline. It must not cross itself.', (c, pts) => {
  if (pts.length < 3 || pts.some(p => p.length !== 2)) throw new ScriptError('poly(): give at least three points, each like [x, z].', 0, 0, 'TYPE'); return S.profile(pts.map(p => [p[0], p[1]]));
}, { group: 'Profiles' });
// --- builders
def('place_on', 'body:solid! shape:str=circle at:vec3=null size:num=0.2 mode:str=conform height:num=0 depth:num=0 rot:num=0 aspect:num=1 flip:bool=false face:str=front svg:str=null detail:num=1 label:str=null', 'Lay a shape onto a body so it follows the body\'s curve (a rounded body gives a curved insert). shape is circle, ellipse, plus, rounded, diamond, star, or svg="M…Z" for your own outline. at is [x, y] on the body in its own coordinates, size the width, rot degrees, aspect stretches the height, flip mirrors the shape, face is front or back. mode: "conform" a thin skin on the surface, "inset" a pocket filled flush (recessed by depth), "raise" a relief standing height above it. Give it its own colour with | mat(...). If any of it would land off the body the build stops and names it (pass label="eye_l" to name it in that message); nothing is moved for you. Do this in the body\'s own coordinates, before moving the body.', (c, body, shape, at, size, mode, height, depth, rot, aspect, flip, face, svg, detail, label) => {
  if (!SHAPES.includes(shape) && !svg) throw new ScriptError(`place_on(): shape is one of ${SHAPES.join(', ')}, or give svg="M …Z".`, 0, 0, 'ARGS');
  if (!['conform', 'inset', 'raise'].includes(mode)) throw new ScriptError('place_on(): mode is "conform", "inset" or "raise".', 0, 0, 'ARGS');
  const r = placeOnSurface(body.mesh, { name: label || 'insert', shape, svg, at: at || [0, 0], size, mode, height: height || undefined, depth: depth || undefined, rot, aspect, flip, face, target: Math.round(150 + 450 * Math.max(0.05, Math.min(1, detail))) });
  if (!r.ok) throw new ScriptError('place_on(): ' + r.reason, 0, 0, 'ATTACH', r.next);
  return solid(r.mesh);
}, { group: 'Build' });
def('outline_volume', 'points:pts! depth:num=0 roundness:num=0 bias:num=0 mode:str=rounded detail:num=1 folds:list=null unit:num=1', 'Give a closed outline real depth. points are [[x, y], …] around the shape (a traced silhouette); the thickness runs along Z. mode is "rounded" (edges roll over like a pillow, radius roundness) or "extrude" (flat faces, straight walls). depth is the total thickness (0 = 30% of the size). bias -1…1 moves the thick side toward the back or front. folds are pressed or raised lines on the surface: [[x1, y1, x2, y2, depth, width], …], negative depth presses in. detail 0.15…1 makes a lighter preview. Open or self-crossing outlines are refused with the exact spot.', (c, pts, depth, roundness, bias, mode, detail, folds, unit) => {
  if (!['rounded', 'extrude'].includes(mode)) throw new ScriptError(`outline_volume(): mode is "rounded" or "extrude", not "${mode}".`, 0, 0, 'ARGS');
  const fl = (folds || []).map((f, i) => { if (!Array.isArray(f) || f.length < 5 || !f.every(x => typeof x === 'number')) throw new ScriptError(`outline_volume(): fold ${i + 1} should be [x1, y1, x2, y2, depth] or [x1, y1, x2, y2, depth, width].`, 0, 0, 'TYPE'); return { x1: f[0], y1: f[1], x2: f[2], y2: f[3], depth: f[4], width: f[5] }; });
  const r = buildVolume(pts, { mode, depth: depth || undefined, roundness: roundness || undefined, bias, detail, folds: fl, unit });
  if (!r.ok) throw new ScriptError('outline_volume(): ' + r.reason, 0, 0, 'SHAPE', r.next);
  return solid(r.mesh);
}, { group: 'Build' });
def('extrude', '@profile h:num! scale:num=1 twist:num=0', 'Push a 2D profile up along Y into a solid. scale tapers the top, twist turns it (degrees).', (c, p, h, s, tw) => solid(S.extrude(p, h, { scale: s, twist: tw })), { group: 'Build' });
def('loft', 'h:num! *profiles:profile', 'Blend between 2D profiles stacked evenly over a height: loft(2, circle(1), rect(0.5, 0.5)).', (c, h, ps) => solid(S.loft(h, ps)), { group: 'Build' });
def('open_grid', 'w:num! h:num! cols:int! rows:int! bar:num! depth:num! border:num=0', 'A rectangular metal grille or lattice in the X/Y plane with depth along Z. cols and rows count real see-through holes, bar is the width of internal bars, border defaults to bar width. The bars meet without overlapping faces. Example open_grid(1.2,0.8,10,6,0.012,0.018) | mat("steel").', (c,w,h,cols,rows,bar,depth,border) => solid(openGrid(w,h,cols,rows,bar,depth,border,c.opts.maxTris)), { group: 'Build' });
def('perforated_panel', 'w:num! h:num! cols:int! rows:int! hole:profile! depth:num! border:num=0 stagger:bool=false', 'Decorative perforated sheet in X/Y with depth along Z and actual through-openings from a centered circle(), ellipse(), rrect() or origin-visible profile. cols/rows are outer opening counts; stagger=true shifts alternate rows by half the pitch (one fewer opening on shifted rows). border is an additional solid edge band; the profile must fit inside each nominal cell. Direct shared indexed skins and hole walls, no repeated Boolean cuts. Example perforated_panel(.30,.18,18,11,circle(.005,24),.002,border=.01,stagger=true).', (c,w,h,cols,rows,hole,depth,border,stagger)=>solid(perforatedPanel(w,h,cols,rows,hole,depth,{border,stagger,maxTris:c.opts.maxTris,check:()=>c.check()})), {group:'Build'});
def('loft_sections', 'stations:list! samples:int=48 steps:int=6 smooth:bool=true tolerance:num=0', 'Blend 2–32 profiles at explicit increasing Y heights. Each station is [y,profile] or [y,profile,xOffset,zOffset]. All outlines must be convex or star-shaped about their centre. Default rays preserve every corner exactly; tolerance>0 opts into balanced perimeter sampling with bounded contour error at authored stations (distance in model units), reducing sliver triangles. All rays align the sections without twisting; smooth interpolation has no radial overshoot and smooth=false is linear. Example loft_sections([[0,rrect(1,0.6,0.12)],[0.3,rrect(0.95,0.5,0.1)],[0.7,ellipse(0.38,0.16),0.05,0]],tolerance=0.0002).', (c,stations,samples,steps,smooth,tolerance) => solid(loftSections(stations,samples,steps,smooth,c.opts.maxTris,tolerance)), { group: 'Build' });
def('revolve', 'points:pts! segs:int=32 angle:num=360 ring:bool=false smooth:int=0', 'Spin a side profile around the Y axis. points are [radius, height] pairs. By default the ends close onto the axis (a vase, a ball); ring=true treats the points as a closed outline that stays away from the axis (a hollow shade, a washer). smooth=8 rounds the profile through your points with a spline, so a vase is not faceted.', (c, pts, segs, a, ring, sm) => solid(S.revolve(sm > 0 ? L.spline(pts, Math.min(32, sm), ring) : pts, segs, a, ring)), { group: 'Build' });
def('path', 'bend:num=0 *points:vec3', 'A 3D route for sweep(): path([0,0,0], [0,2,0], [1,3,0], bend=0.4). bend rounds the corners.', (c, bend, pts) => S.makePath(pts, bend), { group: 'Build' });
def('sweep', '@profile path:path! twist:num=0', 'Drag a 2D profile along a path to make a pipe, rail or handle.', (c, p, path, tw) => solid(S.sweep(p, path, { twist: tw })), { group: 'Build' });
def('trim_path', '@profile curve:any! sections:list=null closed:bool=false step:num=0 steps:int=8 smooth:bool=true normal:vec3=null clearance:num=0', 'Continuous decorative molding or fabric piping from an origin-visible profile along path() or sampled 3D points. sections=[[fraction,scaleX,scaleY,rollDegrees],…] at arc length 0–1, positive scales, roll in degrees; closed loops need equal endpoint scales and whole-turn roll difference, welded without duplicate caps. step limits path sampling distance, steps control variable scale interpolation, smooth=false is linear, normal sets the initial profile vertical direction. Refuses tight local turns, folded bands and nonlocal close centerline approaches using conservative profile-radius clearance. Not an automatic body-conform or optical/physical simulation.', (c,p,curve,sections,closed,step,steps,smooth,normal,clearance)=>solid(trimPath(p,curve,{sections,closed,step,steps,smooth,normal,clearance,maxTris:c.opts.maxTris,check:()=>c.check()})), {group:'Build'});
// --- booleans and finishing
def('union', '@solid other:solid!', 'Merge two solids into one.', (c, a, b) => boolOp(c, 'union', a, b, 'union'), { group: 'Combine', consumes: true });
def('cut', '@solid tool:solid! at:list=null', 'Cut the tool out of the shape. at=[[x,y,z], …] repeats the tool at each position.', (c, a, tool, at) => solid(inherit(tool, a, t => cutMany(c, a.mesh, placedTools(t, at), 'cut'))), { group: 'Combine', consumes: true });
def('intersect', '@solid other:solid!', 'Keep only the part where both solids overlap.', (c, a, b) => boolOp(c, 'intersect', a, b, 'intersect'), { group: 'Combine', consumes: true });
def('join', '*solids:solid', 'Put solids together in one part without merging them (they can overlap). Cheap, and keeps each material.', (c, l) => { if (!l.length) throw new ScriptError('join(): give at least one solid.', 0, 0, 'TYPE'); return solid(G.mergeMeshes(l.map(s => s.mesh))); }, { group: 'Combine', consumes: true });
def('drill', '@solid r:num! at:list=null depth:num=null segs:int=24', 'Straight holes along Y. Without depth they go all the way through. at=[[x,z], …] picks where (default the centre).', (c, a, r, at, depth, segs) => {
  const bb = G.bbox(a.mesh), through = depth == null, len = through ? bb.size[1] + 2 : depth + 1, tool = S.cylinder(r, len, segs), y = through ? bb.center[1] : bb.max[1] - depth / 2 + 0.5;
  const pos = (at || [[bb.center[0], bb.center[2]]]).map(p => { const v = coerce(p, 'vec3', 'drill', 'at'); return O.moved(tool, v[0], y, v[2]); });
  return solid(cutMany(c, a.mesh, pos, 'drill'));
}, { group: 'Combine' });
def('bevel', '@solid size:num! edges:str=sharp segs:int=1', 'Chamfer (segs=1) or round (segs 2 and up) outside edges. edges: sharp, top_rim, bottom_rim, rim, vertical, horizontal, joined with + .', (c, a, w, sel, segs) => solid(O.bevel(a.mesh, w, sel, segs, ob(c))), { group: 'Finish' });
def('surface_normals', '@solid weight:str=angle crease:num=38 material_seams:bool=false', 'Choose opt-in connected smoothing for finished geometry. Angle weights by triangle corner angle to reduce uneven triangle size bias; area weights by face area; flat uses face normals; legacy restores the original default. crease is the max dihedral angle across shared manifold edges, 0–180 degrees; material_seams=true also splits different-material edges. Does not change the mesh shape, silhouette, collision or triangle count. Apply after topology-changing modifiers. Example body | surface_normals("angle",crease=45).', (c,a,w,k,s) => solid(withSurfaceNormals(a.mesh,w,k,s)), { group:'Finish' });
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
const MM = { m: 1000, cm: 10, mm: 1, in: 25.4, ft: 304.8 };
const matSpec = (c, a, explicit) => {
  const { name, color, metallic, roughness, emit, opacity } = a, lib = findLook(a.look == null ? name : a.look), o = (lib && lib[4]) || {}, own = (k, d) => a[k] == null ? (lib ? d : undefined) : a[k];
  if (a.look != null && !lib) throw new ScriptError(`mat(): there is no look called "${a.look}".`, 0, 0, 'NAME', near(a.look, lookNames(), 'Looks'));
  let col = color == null ? null : parseColor(color); if (color != null && !col) throw new ScriptError(`mat(): "${color}" is not a colour. Use "#rrggbb", a name like "steel", or [r, g, b].`, 0, 0, 'TYPE');
  const have = c.materials.find(m => m.name === name), rich = Object.keys(a).some(k => !['name', 'color'].includes(k) && a[k] != null);
  if (!col) { if (have && !rich) return { ...have, kind: 'material' }; col = lib ? parseColor(lib[1]) : have ? have.color : DEFAULT_MATERIAL.color; }
  const useLib = lib && (color == null || a.look != null), g = (v, d, z) => v != null ? v : useLib && d != null ? d : z, e = g(emit, o.emit, 0), em = typeof e === 'number' ? col.map(v => v * e) : (parseColor(e) || [0, 0, 0]), c01 = v => Math.max(0, Math.min(1, v));
  const rec = { kind: 'material', name, color: col, metallic: c01(g(metallic, lib && lib[2], 0)), roughness: Math.max(0.04, Math.min(1, g(roughness, lib && lib[3], 0.6))), emissive: em, opacity: c01(g(opacity, o.opacity, 1)), explicit: explicit || !have };
  const weather = a.weather == null ? null : String(a.weather).toLowerCase();
  if (weather && weather !== 'none' && !Object.hasOwn(WEATHER, weather)) throw new ScriptError(`mat(): unknown weather "${a.weather}". Choose ${Object.keys(WEATHER).join(', ')} or none.`, 0, 0, 'TYPE');
  const wearAmount = a.wear ?? 0.35, hasWeather = weather && weather !== 'none' && wearAmount > 0;
  if (!weather && [a.wear, a.wear_color, a.wear_depth, a.wear_seed, a.wear_metallic, a.wear_atlas, a.wear_zones].some(v => v != null)) throw new ScriptError('mat(): choose weather="chips", "scuffs", "dust" or "runoff" before setting wear controls.', 0, 0, 'ARGS');
  if (a.wear != null && (a.wear < 0 || a.wear > 1)) throw new ScriptError('mat(): wear must be between 0 and 1.', 0, 0, 'TYPE');
  if (a.wear_depth != null && a.wear_depth < 0) throw new ScriptError('mat(): wear_depth must not be negative.', 0, 0, 'TYPE');
  if (a.wear_seed != null && (!Number.isInteger(a.wear_seed) || Math.abs(a.wear_seed) > 2147483647)) throw new ScriptError('mat(): wear_seed must be a signed 32-bit integer.', 0, 0, 'TYPE');
  if (a.wear_metallic != null && (weather !== 'chips' || a.wear_metallic < 0 || a.wear_metallic > 1)) throw new ScriptError('mat(): wear_metallic (0 to 1) is for chipped surfaces only.', 0, 0, 'TYPE');
  const atlasRequested = a.wear_atlas != null || a.wear_zones != null;
  let atlas, zones;
  if (atlasRequested) {
    if (!weather || weather === 'none') throw new ScriptError('mat(): localized wear needs a weather mode.', 0, 0, 'TYPE');
    if (a.grain != null && !['x','y','z'].includes(a.grain)) throw new ScriptError('mat(): localized wear grain must be x, y or z.', 0, 0, 'TYPE');
    const u = (MM[c.unit] || 1000) / 1000;
    if (!Array.isArray(a.wear_atlas) || a.wear_atlas.length !== 2 || !a.wear_atlas.every(v => Number.isFinite(v) && v * u >= 0.0001 && v * u <= 100)) throw new ScriptError('mat(): wear_atlas is [width,height] in scene units (0.0001 to 100 metres per side).', 0, 0, 'TYPE');
    atlas = a.wear_atlas.map(v => v * u);
    if (!Array.isArray(a.wear_zones) || a.wear_zones.length < 1 || a.wear_zones.length > 16) throw new ScriptError('mat(): wear_zones needs 1 to 16 rows [u,v,radiusU,radiusV,strength=1], with normalized coordinates.', 0, 0, 'TYPE');
    zones = a.wear_zones.map(z => {
      if (!Array.isArray(z) || ![4,5].includes(z.length) || !z.every(Number.isFinite) || z[0] < 0 || z[0] > 1 || z[1] < 0 || z[1] > 1 || z[2] < 0.005 || z[2] > 1 || z[3] < 0.005 || z[3] > 1 || (z[4] != null && (z[4] < 0 || z[4] > 1))) throw new ScriptError('mat(): wear_zones centers and strengths must be 0..1; normalized radii 0.005..1.', 0, 0, 'TYPE');
      return [...z.slice(0,4), z[4] ?? 1];
    });
  }
  const microRequested = [a.coat_micro, a.coat_micro_depth, a.coat_micro_seed].some(v => v != null);
  const microDepth = a.coat_micro_depth ?? 0, microActive = microRequested && microDepth > 0;
  if (microRequested) {
    if (!Array.isArray(a.coat_micro) || a.coat_micro.length !== 2 || !a.coat_micro.every(n => Number.isInteger(n) && n >= 1 && n <= 128) || a.coat_micro.every(n=>n===1)) throw new ScriptError('mat(): coat_micro is [cellsU,cellsV], integer counts 1..128 per texture repeat or atlas; at least one count >1.', 0, 0, 'TYPE');
    if (!Number.isFinite(a.coat_micro_depth) || microDepth < 0) throw new ScriptError('mat(): coat_micro_depth is nonnegative relief in scene units (required with coat_micro).', 0, 0, 'TYPE');
    if (a.coat_micro_seed != null && (!Number.isInteger(a.coat_micro_seed) || Math.abs(a.coat_micro_seed) > 2147483647)) throw new ScriptError('mat(): coat_micro_seed must be a signed 32-bit integer.', 0, 0, 'TYPE');
    if (a.grain != null && !['x','y','z'].includes(a.grain)) throw new ScriptError('mat(): coat microtexture grain must be x, y or z.', 0, 0, 'TYPE');
    if (!(c01(g(a.coat, o.coat, 0)) > 0)) throw new ScriptError('mat(): coat_micro needs a positive clearcoat (coat > 0).', 0, 0, 'TYPE');
  }
  let pat = a.pattern == null ? (useLib ? o.pattern : null) : a.pattern;
  if ((hasWeather || microActive) && (!pat || pat === 'none')) pat = 'plain';
  if (pat && pat !== 'none') {
    if (!PATTERNS[pat]) throw new ScriptError(`mat(): there is no pattern called "${pat}".`, 0, 0, 'NAME', near(pat, Object.keys(PATTERNS), 'Patterns'));
    const c2 = a.color2 != null ? parseColor(a.color2) : useLib && o.color2 && color == null ? parseColor(o.color2) : o.color2 && useLib ? shift(col, parseColor(lib[1]), parseColor(o.color2)) : col.map(v => v * 0.72); if (!c2) throw new ScriptError(`mat(): "${a.color2}" is not a colour.`, 0, 0, 'TYPE');
    const u = (MM[c.unit] || 1000) / 1000; rec.pattern = { kind: pat, color2: c2, scale: Math.max(1e-5, a.scale != null ? a.scale * u : (useLib && o.pattern === pat && o.scale) || 0.5), bump: Math.max(0, a.bump != null ? a.bump * u : ((useLib && o.pattern === pat && o.bump) || 0) / 1000), ...(a.grain ? { grain: a.grain } : {}) };
    if (a.scale != null && a.bump == null && o.scale) rec.pattern.bump *= rec.pattern.scale / o.scale;
    if (hasWeather) {
      const w = WEATHER[weather], wc = parseColor(a.wear_color == null ? w.color : a.wear_color);
      if (!wc) throw new ScriptError(`mat(): "${a.wear_color}" is not a wear colour.`, 0, 0, 'TYPE');
      if ((weather === 'runoff' || atlas) && !a.grain) rec.pattern.grain = 'y'; // gravity-oriented V on upright faces
      rec.pattern.weather = { kind: weather, amount: wearAmount, color: wc, depth: a.wear_depth == null ? w.depth : a.wear_depth * u, seed: a.wear_seed ?? 0, metallic: a.wear_metallic ?? 1 };
      if (atlas) {
        if (atlas.some(v => v / rec.pattern.scale > 32)) throw new ScriptError('mat(): wear_atlas covers at most 32 base pattern repeats per side; increase scale or use a smaller separate part.', 0, 0, 'TYPE');
        if (rec.pattern.weather.depth > Math.min(...atlas) * 0.1) throw new ScriptError('mat(): wear_depth must be at most 10% of either atlas side. Use geometry for larger damage.', 0, 0, 'TYPE');
        rec.pattern.weather.atlas = atlas; rec.pattern.weather.zones = zones;
      }
      if (rec.pattern.weather.depth > rec.pattern.scale * 0.1) throw new ScriptError('mat(): wear_depth should be at most 10% of the texture repeat; use geometry for large damage.', 0, 0, 'TYPE');
    }
  }
  if (microActive) {
    const unit = (MM[c.unit] || 1000) / 1000, depth = microDepth * unit, p = rec.pattern, dims = p.weather?.atlas || [p.scale,p.scale];
    const pitch = Math.min(...dims.map((v,i)=>v/a.coat_micro[i]));
    if (!dims.every(v=>Number.isFinite(v)&&v>0) || !Number.isFinite(depth) || depth > Math.min(0.001,pitch*0.1)) throw new ScriptError('mat(): coat micro depth must be at most 1mm and 10% of the smallest cell pitch. Use geometry for bigger relief.', 0, 0, 'TYPE');
    p.coatMicro = {cells:[...a.coat_micro],depth,seed:a.coat_micro_seed??0};
  }
  const put = (k, v, z) => { if (v != null && v !== z) rec[k] = v; }; put('coat', c01(g(a.coat, o.coat, 0)), 0); if (rec.coat) rec.coatRoughness = c01(g(a.coat_rough, o.coat_rough, 0.05)); put('glass', c01(g(a.glass, o.glass, 0)), 0); if (rec.glass) rec.ior = Math.max(1, Math.min(2.5, g(a.ior, o.ior, 1.5))); put('sheen', c01(g(a.sheen, o.sheen, 0)), 0); put('iridescence', c01(g(a.iridescence, o.iridescence, 0)), 0);
  if (a.anisotropy != null && (a.anisotropy < 0 || a.anisotropy > 1)) throw new ScriptError('mat(): anisotropy must be between 0 and 1.', 0, 0, 'TYPE');
  if (a.anisotropy_angle != null && (a.anisotropy == null || Math.abs(a.anisotropy_angle) > 360)) throw new ScriptError('mat(): anisotropy_angle needs anisotropy and a direction in degrees, -360 to 360.', 0, 0, 'TYPE');
  if (a.anisotropy > 0) {
    if (a.grain != null && !['x','y','z'].includes(a.grain)) throw new ScriptError('mat(): directional material grain must be x, y or z.', 0, 0, 'TYPE');
    rec.anisotropy = a.anisotropy;
    // A directional lobe is an axis, so 180-degree rotations are equivalent.
    rec.anisotropyRotation = ((a.anisotropy_angle ?? 0) % 180 + 180) % 180 * Math.PI / 180;
    if (!rec.pattern && a.grain) rec.anisotropyGrain = a.grain;
  }
  return rec;
};
const shift = (col, from, to) => col.map((v, i) => Math.max(0, Math.min(1, v * (from[i] > 0.02 ? to[i] / from[i] : 1))));   // a look recoloured keeps the relation between its two colours
const near = (n, list, what) => { const w = String(n).toLowerCase(), hit = list.filter(x => x.includes(w) || w.split(/\W+/).some(q => q.length > 2 && x.includes(q))).slice(0, 8); return hit.length ? `Close ones: ${hit.join(', ')}.` : `${what}: ${list.slice(0, 14).join(', ')}… (node tools/n0.mjs model looks lists all).`; };
const MATP = 'color:any=null metallic:num=null roughness:num=null emit:any=null opacity:num=null look:str=null pattern:str=null color2:any=null scale:num=null bump:num=null grain:str=null coat:num=null coat_rough:num=null glass:num=null ior:num=null sheen:num=null iridescence:num=null weather:str=null wear:num=null wear_color:any=null wear_depth:num=null wear_seed:num=null wear_metallic:num=null wear_atlas:list=null wear_zones:list=null anisotropy:num=null anisotropy_angle:num=null coat_micro:list=null coat_micro_depth:num=null coat_micro_seed:num=null', MATK = MATP.split(' ').map(x => x.split(':')[0]);
const matArgs = (name, v) => ({ name, ...Object.fromEntries(MATK.map((k, i) => [k, v[i]])) });
def('mat', '@solid name:mat! ' + MATP, 'Give the whole shape a material: mat("steel", "#9aa7b4", metallic=1, roughness=0.3). A library look needs only its name: mat("oak"), mat("brushed steel"), mat("brick"), mat("glass"); or mat("seat", "#224466", look="leather") for that look in your colour. pattern= adds a surface (wood, brick, weave…), color2= its second colour, scale= the size of one repeat, bump= how deep it is. coat, glass, sheen and iridescence go from 0 to 1. weather="chips|scuffs|dust|runoff" layers seeded wear (0..1) over any base, wear_color= tint, wear_depth= relief in scene units, wear_seed= repeatable integer, wear_metallic= exposed substrate for chips. wear_atlas=[width,height] in scene units plus wear_zones=[[u,v,radiusU,radiusV,strength=1],…] create a localized non-repeating mask around your part (use paint on selected faces). The weather mask changes colour, roughness, metal, normal and clearcoat maps; it does not sculpt geometry. anisotropy=0..1 adds directional specular reflections (brushed metal, satin); anisotropy_angle= rotates the highlight axis from the local texture U direction in degrees, using grain= to orient the local projection. coat_micro=[cellsU,cellsV] (1..128 each), coat_micro_depth= in scene units and coat_micro_seed= add fine independent clearcoat normal texture over the unchanged base. Requires positive coat, depth <=1mm and 10% cell pitch, at least four baked pixels per cell. Zero depth is a no-op. A name used before reuses that material, or pass one made with material().', (c, a, name, ...v) => {
  if (typeof name !== 'string') return solid(G.setMaterial(a.mesh, c.mat(name)));
  const p = matArgs(name, v); if (!p.color && !p.look && !findLook(name) && !c.materials.some(m => m.name === name)) throw new ScriptError(`mat(): "${name}" is new, so it needs a colour: mat("${name}", "#rrggbb").`, 0, 0, 'ARGS', near(name, lookNames(), 'Or use a library look'));
  return solid(G.setMaterial(a.mesh, c.mat(matSpec(c, p, p.color != null))));
}, { group: 'Material' });
def('material', 'name:str! ' + MATP, 'Define a material once, then reuse it: paint(top, wood). Takes the same options as mat().', (c, name, ...v) => { const p = matArgs(name, v), m = matSpec(c, p, p.color != null); c.mat(m); return m; }, { group: 'Material' });
def('paint', '@solid faces:str! material:mat!', 'Colour some faces: paint(top, "wood"). faces: top, bottom, sides, up, down, front, back, left, right, joined with + .', (c, a, faces, m) => {
  let mi; if (typeof m === 'string') { mi = c.materials.findIndex(x => x.name === m); if (mi < 0 && findLook(m)) mi = c.mat(matSpec(c, { name: m })); if (mi < 0) throw new ScriptError(`paint(): there is no material called "${m}" yet.`, 0, 0, 'NAME', 'Create it first with material("' + m + '", "#rrggbb") or mat(...).'); } else mi = c.mat(m);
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
def('refine', '@solid edge:num! even:any=true', 'Split triangles until no edge is longer than this, without smoothing. Do this before twist, bend, taper or displace so there are enough points to move. even=false splits only the long edges, which keeps round shapes light.', wrap((c, a, e, even) => solid(even === false ? L.refineLong(a.mesh, e, c.opts.maxTris) : L.refine(a.mesh, e, c.opts.maxTris))), { group: 'Detail' });
def('displace', '@solid amount:num! freq:num=1 seed:int=0', 'Push the surface in and out with smooth noise along its normals: rock, bark, skin. Needs a refined or subdivided mesh. freq is bumps per unit.', wrap((c, a, amp, f, seed) => solid(L.displace(a.mesh, amp, f, seed))), { group: 'Detail' });
def('sculpt_stroke', '@solid points:pts! radius:num! amount:num! profile:str=smooth facing:any=null spacing:num=0', 'Emboss, press in or crease a real surface along actual [x,y,z] brush points (one point stamps a dimple). radius is half width, amount is signed depth, at most half radius. profile="crease" rolls the shoulders on the sides. facing=[0,0,1] protects the opposite side of a thin panel. Refines only near the stroke; spacing=0 picks a fine automatic resolution. Use before moving the finished part; verify thin-wall clearance.', wrap((c, a, pts, r, amount, profile, facing, spacing) => solid(sculptStroke(a.mesh, pts, r, amount, { profile, facing, spacing, maxTris:c.opts.maxTris, check:()=>c.check() }))), { group: 'Detail' });
def('polish_region', '@solid points:pts! radius:num! rounds:int=12 strength:num=0.8 max_move:num=null crease:num=45 material_seams:bool=true direction:vec3=null preserve:bool=true', 'Fair only a connected neighborhood of actual surface sample points. The radius is approximate graph-geodesic distance along the existing mesh; refine first for small brushes. Locks open rims, sharp creases and material seams (material_seams=false releases those color boundaries); no other vertices move. Local original-normal smoothing, or direction=[0,0,1] for facing-seeded axial polish. max_move caps travel from source, preserve=true uses compensated Taubin-like passes; preserve=false is stronger fairing. Checks opposite-surface motion and triangle folds/precision, not global collision or CAD surface fitting. Keeps topology and material IDs. Example body|polish_region([[0,0,0.1]],0.12,max_move=0.002,direction=[0,0,1]).', wrap((c,a,p,r,n,s,m,k,b,d,v)=>solid(polishRegion(a.mesh,p,r,{rounds:n,strength:s,maxMove:m,crease:k,materialSeams:b,direction:d,preserve:v,maxTris:c.opts.maxTris,check:()=>c.check()}))), {group:'Detail'});
def('drape_sheet', 'w:num! d:num! height:num! nx:int=28 nz:int=28 steps:int=180 floor:num=0 pin:str=none spheres:list=null bend:num=0.0002 margin:num=null', 'Bake a rectangular sheet falling under gravity onto spherical supports and a floor using the shared cloth constraint solver. spheres=[[x,y,z,r],…]; pin can hold one edge (north,south,east,west) or corners. Set nx/nz for real mesh resolution, steps for settling, and bend for softness. Returns an open sheet; use solidify() for thickness. Checks continuous clearance on the baked thin surface; increase margin before thickening. No self-collision or arbitrary mesh collision.', wrap((c, w, d, height, nx, nz, steps, floor, pin, spheres, bend, margin) => solid(drapeSheet(w,d,height,{nx,nz,steps,floor,pin,spheres:spheres||[],bend,margin:margin ?? .002*Math.min(w,d),gravity:-9.81*1000/MM[c.unit],maxTris:c.opts.maxTris,check:()=>c.check()}))), { group: 'Build' });
def('soft_panel', 'w:num! d:num! h:num! nx:int=64 nz:int=64 rounding:num=0.32 seam:num=null edge:num=null gather:num=0.075 pleats:int=24 fullness:num=1 seed:int=0 steps:int=500', 'Bake two joined soft skins with a relaxed visual bulge, a real sewn edge band and seeded gathers. Centred in X/Z; w,d,h are total size. rounding=0..0.45, seam and edge are scene lengths, gather=0..0.22, pleats = edge wrinkle count, fullness=0.65..1.8. Fixed bounded 2D relaxation, not real pressure/stress. Watertight prop geometry; use gathered vinyl or fabric materials.', wrap((c,w,d,h,nx,nz,rounding,seam,edge,gather,pleats,fullness,seed,steps)=>solid(softPanel(w,d,h,{nx,nz,rounding,seam,edge,gather,pleats,fullness,seed,steps,maxTris:c.opts.maxTris,check:()=>c.check()}))), {group:'Build'});
def('soft_ring', 'outer:num! inner:num! h:num! around:int=160 across:int=48 seam:num=null edge:num=null gather:num=0.075 pleats:int=20 fullness:num=1 seed:int=0 steps:int=500', 'An annular sewn soft prop: two relaxed skins joined around real inner and outer rims. outer and inner are radii; h is total vertical thickness. The middle is open geometry. seam/edge lengths, gathered wrinkle fraction, pleat count, and seed detail; around must be divisible by four, across even. Static visual prop only, not a physical pressure or buoyancy simulation.', wrap((c,outer,inner,h,around,across,seam,edge,gather,pleats,fullness,seed,steps)=>solid(softRing(outer,inner,h,{around,across,seam,edge,gather,pleats,fullness,seed,steps,maxTris:c.opts.maxTris,check:()=>c.check()}))), {group:'Build'});
def('quilt_panel', 'w:num! d:num! h:num! cols:int=4 rows:int=4 res:int=24 pattern:str=diamond base:num=null channel:num=null rounding:num=0.14 fullness:num=1 gather:num=0.095 seed:int=0 passes:int=360', 'Decorative square or diamond quilted padding with a real continuous recessed seam lattice, separately relaxed cell bulges and small deterministic gathers. w,d,h are total size; cols/rows count nominal pattern periods; res is even samples per period; base is minimum thickness, channel is fraction of seam spacing, rounding gently rounds the outline. gather=0..0.2, fullness=.75..1.6. Closed positive-thickness decorative geometry; not a cloth/body fit or material-strength simulation.', wrap((c,w,d,h,cols,rows,res,pattern,base,channel,rounding,fullness,gather,seed,passes)=>solid(quiltPanel(w,d,h,{cols,rows,res,pattern,base:base??h*.18,channel:channel??Math.max(.14,2/res),rounding,fullness,gather,seed,passes,maxTris:c.opts.maxTris,check:()=>c.check()}))), {group:'Build'});
def('stitch_line', 'curve:any! pitch:num! length:num! radius:num! rise:num=null lift:num=null normal:vec3=[0,1,0] normals:list=null closed:bool=false rows:int=1 row_gap:num=null lateral:num=0 arc_steps:int=8 radial:int=10 cap_steps:int=3', 'Decorative raised rounded thread stitches at even arc-length spacing along path() or sampled [x,y,z] points. Supply a consistent surface normal or per-point normals for a curved edge. Rise and lift are scene lengths, rows (1..4) and row_gap/lateral shift across the curve, closed=true wraps without duplicate end. Each thread is real capped geometry: mat() supplies its own colour. Refuses undersized gaps, overly sharp turns and excessive density. Separate visual layer: does not sew through or conform automatically to a body; inspect clearance.', wrap((c,curve,pitch,length,radius,rise,lift,normal,normals,closed,rows,row_gap,lateral,arc_steps,radial,cap_steps)=>solid(stitchLine(curve,pitch,length,radius,{rise:rise??radius*1.5,lift:lift??radius,normal,normals,closed,rows,rowGap:row_gap??radius*5,lateral,arcSteps:arc_steps,radial,capSteps:cap_steps,maxTris:c.opts.maxTris,check:()=>c.check()}))), {group:'Detail'});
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
// --- the bigger tools (see solids.js)
const num2 = (f, c, what) => (...a) => { const v = c.callFn(f, a); if (typeof v === 'boolean') return v ? 1 : 0; if (typeof v !== 'number') throw new ScriptError(`${what}: the function should give a number.`, 0, 0, 'TYPE'); return v; };
const vecFn = (f, c) => (...a) => { c.check(); return c.callFn(f, a); };
const list3 = l => l.map(p => coerce(p, 'vec3', 'hull', 'points')), radius = (n, v) => { if (!(v > 0)) throw new ScriptError(`${n}(): the size should be more than 0.`, 0, 0, 'ARGS'); };
def('rbox', 'w:num! h:num! d:num! r:num! segs:int=5', 'A box with truly round edges and corners. Quicker and smoother than bevel() for cushions, phones, keys and cases.', wrap((c, w, h, d, r, s) => solid(X.rbox(w, h, d, r, s))), { group: 'Shapes' });
def('capsule', 'r:num! h:num! segs:int=32', 'A rod with round ends, h tall in all.', wrap((c, r, h, segs) => { const n = 10, k = Math.max(0, h / 2 - r), p = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / n; p.push([Math.cos(a) * r, Math.sin(a) * r - k]); } for (let i = k > 0 ? 0 : 1; i <= n; i++) { const a = Math.PI / 2 * i / n; p.push([Math.cos(a) * r, Math.sin(a) * r + k]); } p[0][0] = 0; p[p.length - 1][0] = 0; return solid(S.revolve(p, segs)); }), { group: 'Shapes' });
def('superquad', 'w:num! h:num! d:num! round_v:num=0.4 round_h:num=0.4 segs:int=40', 'Between a box and an ellipsoid. 0.1 is nearly a box, 1 is a sphere, 2 is a diamond: soaps, pebbles, helmets, product bodies.', wrap((c, w, h, d, a, b, s) => solid(X.superquad(w, h, d, Math.max(0.05, a), Math.max(0.05, b), s))), { group: 'Shapes' });
def('tube', 'r:num! h:num! wall:num! segs:int=48', 'A hollow pipe standing on Y.', wrap((c, r, h, w, segs) => { if (!(w > 0 && w < r)) throw new ScriptError('tube(): the wall should be thinner than the radius.', 0, 0, 'ARGS'); return solid(S.revolve([[r - w, -h / 2], [r, -h / 2], [r, h / 2], [r - w, h / 2]], segs, 360, true)); }), { group: 'Shapes' });
def('wedge', 'w:num! h:num! d:num!', 'A ramp: full height at the back, nothing at the front.', wrap((c, w, h, d) => solid(X.hull([[-w / 2, -h / 2, d / 2], [w / 2, -h / 2, d / 2], [-w / 2, -h / 2, -d / 2], [w / 2, -h / 2, -d / 2], [-w / 2, h / 2, -d / 2], [w / 2, h / 2, -d / 2]]))), { group: 'Shapes' });
def('text3d', 'text:str! size:num=1 depth:num=0.2 weight:num=0.16 style:str=round align:str=center tracking:num=0 leading:num=1 quality:int=1', 'Raised lettering facing the front, centred. size is the capital height, weight the stroke width as a share of it (0.06 fine, 0.16 regular, 0.26 heavy), style round or block. quality=1 is the original stroke outline; choose 2–4 for finer adaptive contours and smooth macro lettering. Union it on, or cut it out to engrave. Use \\n in the text for a new line.', wrap((c, t, size, depth, weight, style, align, tracking, leading, quality) => { radius('text3d', size); radius('text3d', depth); return solid(X.lettering(t.replace(/\\n/g, '\n'), size, depth, { weight, style, align, tracking, leading, quality, maxTris:c.opts.maxTris, check:()=>c.check() })); }), { group: 'Shapes' });
def('svg_solid', 'path:str! size:num=1 depth:num=0.2', 'Give any SVG path depth, holes included: svg_solid("M0 0H10V10H0Z M3 3V7H7V3Z", 1, 0.2). size is the longest side. Take the path from Studio, Illustrator or an icon to turn a logo into a solid.', wrap((c, d, size, depth) => { radius('svg_solid', size); radius('svg_solid', depth); return solid(X.svgSolid(d, size, depth)); }), { group: 'Shapes' });
def('svg_panel', 'viewbox:list! layers:list! width:num! depth:num=0.002', 'Static decorative artwork from independently colored closed absolute SVG paths sharing one canvas: svg_panel([0,0,100,50],[[d,materialName],[d2,materialValue,0.001]],0.2). Layers are [path,material] or [path,material,rise]; the whole canvas width is set in model units, and SVG Y points down. Supports M/L/H/V/C/Q/Z outlines including holes; convert arcs, shorthand and strokes to outlines. Each layer has true geometry and its material, not a live UI.', wrap((c,view,layers,w,d)=>solid(svgPanel(view,layers,w,d,(v,i)=>{ if(v&&v.kind==='material')return c.mat(v);if(typeof v==='string'){const n=c.materials.findIndex(m=>m.name===v);if(n>=0)return n;if(findLook(v))return c.mat(matSpec(c,{name:v}));}throw new ScriptError('svg_panel(): layer '+(i+1)+' needs a defined material or library material name.',0,0,'TYPE'); },c.opts.maxTris))), {group:'Build'});
def('face_art', '@solid body:solid! face:str=front at:list=null depth:num=0 lift:num=0 detail:num=0 mode:str=raise center:bool=false', 'Place closed XY-plane graphic geometry (text3d, svg_solid, svg_panel) over a selected body face, preserving colors and readable orientation. at=[horizontal,vertical] from the body centre as seen from front/back/left/right/top/bottom. The artwork origin is kept (center=true recentres its bounds). depth=0 keeps graphic thickness; lift=0 seats it; detail sets maximum sample edge on a curved body, 0 selects automatic detail. Unsupported or steep sampled surface is refused. mode=engrave returns a cutter for cut(), not a modified body.', wrap((c,a,b,f,at,d,l,s,m,center)=>solid(faceArt(a.mesh,b.mesh,{face:f,at,depth:d,lift:l,detail:s,mode:m,center,maxTris:c.opts.maxTris}))), {group:'Build'});
def('curve_art', '@solid curve:any! along:num=null offset:num=0 lift:num=0 normal:vec3=null detail:num=0 sampling:str=auto', 'Wrap closed XY decorative relief (text3d, svg_solid, svg_panel) along an open sampled 3D route by arc length. along is distance from path start to artwork centre (default midpoint), offset is lateral shift; lift seats the artwork back relative to the supplied route, normal is initial outward direction. Transported trim frames preserve orientation, thickness and colors; detail bounds triangle X span on curves. sampling=auto chooses and may retry the validated sampler; adaptive splits long edges for precise glyph contours, slices efficiently clips broad low-density bands. Rejects unsafe envelope, folding, crossing triangle interiors and excessive budgets. Not automatic body projection or UV unwrapping; author and inspect the mounting route. Example text3d("CAFE",0.1,0.004)|curve_art(path([-0.2,0,0],[0,0,0.1],[0.2,0,0],bend=0.1),normal=[0,0,1]).', wrap((c,a,p,o,y,z,n,d,s)=>solid(curveArt(a.mesh,p,{along:o,offset:y,lift:z,normal:n??[0,0,1],detail:d,sampling:s,maxTris:c.opts.maxTris,check:()=>c.check()}))), {group:'Build'});
def('hull', '*things:any', 'The tightest skin around shapes or [x, y, z] points, like cling film: hull(sphere(0.2), sphere(0.1) | move(1)) is a smooth arm. Great for limbs, handles, hulls and housings.', wrap((c, l) => { const pts = []; let mat = 0; for (const x of l.length === 1 && Array.isArray(l[0]) && Array.isArray(l[0][0]) ? l[0] : l) { if (isThing1(x)) { const m = isAsm(x) ? A.asSolid(x).mesh : x.mesh; mat = mat || m.mat[0]; pts.push(...X.pointsOf(m)); } else pts.push(...list3([x])); } return solid(X.hull(pts, mat)); }), { group: 'Build', consumes: true });
def('blend', '@solid other:solid! radius:num! detail:num=null', 'Merge two shapes with a smooth fillet between them, as if melted together: body | blend(neck, 0.1). radius is the size of the fillet. detail is the grid size: smaller is finer and slower.', wrap((c, a, b, r, d) => solid(X.blend('union', [a.mesh, b.mesh], r, d))), { group: 'Combine', consumes: true });
def('blend_cut', '@solid tool:solid! radius:num! detail:num=null', 'Cut with a rounded lip instead of a sharp edge: a worn hole, a thumb groove, an eye socket.', wrap((c, a, b, r, d) => solid(inherit(b, a, t => X.blend('cut', [a.mesh, t.mesh], r, d)))), { group: 'Combine', consumes: true });
def('blend_all', 'radius:num! *solids:solid', 'Blend many shapes into one soft body: blend_all(0.08, torso, head, arm_l, arm_r).', wrap((c, r, l) => { if (l.length < 2) throw new ScriptError('blend_all(): give at least two shapes.', 0, 0, 'ARGS'); return solid(X.blend('union', l.map(x => x.mesh), r)); }), { group: 'Combine', consumes: true });
def('blob', 'balls:list! blend:num=0.1 detail:num=null', 'Metaballs: a soft body from [x, y, z, radius] balls that flow into each other. Creatures, clouds, clay, muscles.', wrap((c, l, k, d) => solid(X.blob(l, k, d))), { group: 'Shapes' });
def('implicit', 'f:fn! w:num! h:num! d:num! detail:num=null', 'A solid from a formula: inside is where f(x, y, z) is below 0. fn g(x, y, z) = abs(sin(x*360)*cos(y*360) + sin(y*360)*cos(z*360) + sin(z*360)*cos(x*360)) - 0.4 makes a gyroid lattice.', wrap((c, f, w, h, d, det) => solid(X.implicit(num2(f, c, 'implicit()'), [w, h, d], det))), { group: 'Shapes' });
def('offset', '@solid distance:num! detail:num=null', 'Grow the skin outwards evenly, or shrink it with a negative number. Rounds outside corners. Good for cases, gaskets and clearances.', wrap((c, a, d, det) => solid(X.offsetMesh(a.mesh, d, det))), { group: 'Detail' });
def('remesh', '@solid detail:num!', 'Rebuild the skin from even triangles about this size, merging overlaps into one closed solid. Do it before displace(), deform() or sculpting.', wrap((c, a, d) => { radius('remesh', d); return solid(X.remesh(a.mesh, d)); }), { group: 'Detail' });
def('relax', '@solid rounds:int=3', 'Smooth bumps out without shrinking the shape.', wrap((c, a, n) => solid(X.relax(a.mesh, Math.max(1, Math.min(60, n))))), { group: 'Detail' });
def('simplify', '@solid keep:num=0.5', 'Fewer triangles, same silhouette. keep is the share to leave (0.25) or, above 1, a triangle count (2000).', wrap((c, a, k) => { radius('simplify', k); return solid(X.decimate(a.mesh, Math.round(k > 1 ? k : a.mesh.idx.length / 3 * k))); }), { group: 'Detail' });
def('deform', '@solid f:fn!', 'Move every point with your own function: fn wave(x, y, z) = [x, y + sin(x*180)*0.1, z]. refine() or remesh() first so there are points to move.', wrap((c, a, f) => solid(X.deform(a.mesh, vecFn(f, c)))), { group: 'Detail' });
def('surface', 'f:fn! nu:int=48 nv:int=24 wrap_u:bool=false wrap_v:bool=false', 'A sheet from a function of u and v (0 to 1) that gives [x, y, z]. Wrap both ways for a closed solid; otherwise finish it with solidify(). Shells, petals, springs, horns, roofs.', wrap((c, f, nu, nv, wu, wv) => { if (nu < 1 || nv < 1 || nu * nv > 60000) throw new ScriptError('surface(): use between 1 and 60,000 squares in all.', 0, 0, 'ARGS'); return solid(X.surface(vecFn(f, c), nu, nv, wu, wv)); }), { group: 'Build' });
def('terrain', 'f:fn! w:num! d:num! nx:int=60 nz:int=60 base:num=0.2', 'Ground from a height function: fn hills(x, z) = noise(x*0.5, z*0.5)*2. A closed block with a flat underside, base thick at its lowest.', wrap((c, f, w, d, nx, nz, b) => { if (nx * nz > 90000) throw new ScriptError('terrain(): use at most 90,000 squares.', 0, 0, 'ARGS'); return solid(X.heightfield(num2(f, c, 'terrain()'), w, d, nx, nz, b)); }), { group: 'Build' });
def('thread', 'r:num! length:num! pitch:num! depth:num=null segs:int=40 left:bool=false', 'A screw thread, outside radius r. Union it to a head for a bolt; cut a slightly larger one for a nut. depth defaults to 0.6 of the pitch.', wrap((c, r, l, p, d, s, left) => { radius('thread', p); return solid(X.thread(r, l, p, d == null ? Math.min(p * 0.6, r * 0.5) : d, s, left)); }), { group: 'Build' });
def('knurl', 'r:num! h:num! count:int=32 depth:num=0.02', 'A cylinder with a diamond grip: dials, knobs, tool handles.', wrap((c, r, h, n, d) => solid(X.knurl(r, h, Math.max(4, Math.min(120, n)), d))), { group: 'Build' });
def('filament', 'R:num! orbit:num! wire:num! p:int=2 q:int=3 strands:int=1 spread:num=0 turns:int=0 steps:int=240 sides:int=10 phase:num=0', 'Closed braided cables on a torus. Coprime p and q set the knot. Spread is the strand centre radius, phase is degrees. Use more steps for tighter twists.', wrap((c,...args) => solid(filament(c.opts.maxTris,...args))), { group: 'Build' });
def('spring', 'r:num! wire:num! height:num! turns:num=5 segs:int=24', 'A coil spring with closed ends.', wrap((c, r, w, h, n, segs) => { if (!(n > 0 && n <= 100)) throw new ScriptError('spring(): turns should be between 0 and 100.', 0, 0, 'ARGS'); const k = Math.max(8, Math.round(n * segs)), hw = h - w * 2, t = [w, 0], P = [], dir = Math.atan2(hw / n, 2 * Math.PI * r); for (let i = 0; i <= k; i++) { const a = i / k * n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), y = -hw / 2 + hw * i / k; P.push(Array.from({ length: 10 }, (_, j) => { const q = j / 10 * Math.PI * 2, o = Math.cos(q) * w, u = Math.sin(q) * w; return [ca * (r + o) + sa * u * Math.sin(dir), y + u * Math.cos(dir), sa * (r + o) - ca * u * Math.sin(dir)]; })); } void t; return solid(S.gridMesh(P, { capStart: true, capEnd: true })); }), { group: 'Build' });
def('wire', '@solid r:num=0.02 all:bool=false', 'Turn the edges of a shape into rods with ball joints: cages, frames, lampshades, trusses. all=true uses every triangle edge.', wrap((c, a, r, all) => { radius('wire', r); return solid(G.setMaterial(X.wire(a.mesh, r, all), a.mesh.mat[0] || 0)); }), { group: 'Detail' });
def('scatter_on', '@solid base:solid! n:int! seed:int=0 scale:list=null align:bool=true spin:bool=true up:num=null sink:num=0', 'Spread copies evenly over the surface of another shape: rivets, scales, grass, spikes, barnacles. up=0.7 keeps to faces that look up; sink pushes them in; scale=[min, max] varies the size. Build the piece with its base at y = 0.', wrap((c, a, b, n, seed, sc, al, spin, up, sink) => solid(X.scatterOn(a.mesh, b.mesh, n, { seed, scale: sc && sc.length === 2 ? sc : [1, 1], align: al, spin, up, sink }))), { group: 'Detail' });
def('get', 'list:list! i:int!', 'One item of a list, counting from 0; -1 is the last. get(points, 2).', (c, l, i) => { const v = l[i < 0 ? l.length + i : i]; if (v === undefined) throw new ScriptError(`get(): the list has ${l.length} items, so there is no item ${i}.`, 0, 0, 'ARGS'); return v; }, { group: 'Maths' });
def('atan2', 'y:num! x:num!', 'The angle in degrees of the direction (x, y).', (c, y, x) => Math.atan2(y, x) * 180 / Math.PI, { group: 'Maths' });
def('mod', 'a:num! b:num!', 'Remainder that is never negative.', (c, a, b) => ((a % b) + b) % b, { group: 'Maths' });
def('smoothstep', 'a:num! b:num! x:num!', '0 below a, 1 above b, and a smooth ramp between.', (c, a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, { group: 'Maths' });
// --- assemblies (see assembly.js)
const rotMat = r => G.matMul(G.matRotate('z', r[2]), G.matMul(G.matRotate('y', r[1]), G.matRotate('x', r[0])));
const ASM_PLACE = new Set(['move', 'rot', 'scale', 'center', 'ground', 'align', 'on', 'mat']), ASM_AFFINE = new Set(['move', 'rot', 'scale', 'mat']);
def('group', '*things:any', 'Make an assembly from shapes you already named: group(top, sink, tap) keeps each under its own name (top, sink, tap) and moves, turns and scales as one. Give names with group(worktop=a, tap=b). Anchors come from anchor() inside an assembly block.', () => { throw new ScriptError('group(): give it shapes or assemblies, like group(top, sink).', 0, 0, 'ARGS'); }, { group: 'Assemblies' });
def('anchor', 'name:str! at:any! face:str=center rot:vec3=null', 'Inside an assembly block: name a point other parts can attach to (it also returns the anchor, so rim = anchor("rim", …) can be used straight away). at is a position [x, y, z] or a shape (then face picks top, bottom, left, right, front, back or center of its box): anchor("sink_rim", sink, "top"). rot turns the anchor\'s own axes, in degrees.', (c, name, at, face, rot) => {
  const b = c.body; if (!b) throw new ScriptError('anchor() belongs inside an assembly block.', 0, 0, 'ARGS', 'Write assembly island(...), put anchor("top_center", worktop, "top") inside it, and close with end.');
  if (name in b.anchors) throw new ScriptError(`anchor(): this assembly already has an anchor called "${name}".`, 0, 0, 'ARGS');
  let m;
  if (isAnchor(at)) m = at.m.slice();
  else if (isSolid(at) || isAsm(at)) { const mesh = isSolid(at) ? at.mesh : A.asSolid(at).mesh, p = A.facePoint(mesh, face); if (!p) throw new ScriptError(`anchor(): face should be one of ${A.FACES.join(', ')}, not "${face}".`, 0, 0, 'TYPE'); m = A.frameAt(p); }
  else if (Array.isArray(at)) m = A.frameAt(coerce(at, 'vec3', 'anchor', 'at'));
  else throw new ScriptError(`anchor(): "at" should be a position like [0, 1, 0] or a shape, but it is ${typeName(at)}.`, 0, 0, 'TYPE');
  if (rot) m = G.matMul(m, rotMat(rot)); b.anchors[name] = m; return { kind: 'anchor', name, m, owner: 'self' };
}, { group: 'Assemblies' });
def('attach', '@any target:any! from:str=null dx:num=0 dy:num=0 dz:num=0 orient:bool=false', 'Move a shape or assembly so its anchor lands on another anchor: tap | attach(island.sink_rim). from names the anchor to use (default "base", else the origin; for a plain shape: top, bottom, center, left, right, front or back). dx, dy, dz nudge it afterwards. orient=true also turns it to match the target\'s axes.', (c, subject, target, from, dx, dy, dz, orient) => {
  let Ft; if (isAnchor(target)) Ft = target.m; else if (Array.isArray(target)) Ft = A.frameAt(coerce(target, 'vec3', 'attach', 'target')); else throw new ScriptError(`attach(): the target should be an anchor such as island.sink_rim, or a position [x, y, z], not ${typeName(target)}.`, 0, 0, 'TYPE');
  let Fs;
  if (isAsm(subject)) {
    const nm = from == null ? ('base' in subject.def.anchors ? 'base' : null) : from;
    if (nm == null) Fs = subject.matrix;
    else { Fs = A.anchorWorld(subject, nm); if (!Fs) { const p = A.FACES.includes(nm) ? A.facePoint(A.asSolid(subject).mesh, nm) : null; if (!p) throw new ScriptError(`attach(): this assembly has no anchor called "${nm}".`, 0, 0, 'NAME', Object.keys(subject.def.anchors).length ? 'Anchors: ' + Object.keys(subject.def.anchors).join(', ') + '.' : 'It has no anchors; add anchor("name", …) inside the assembly, or use from="bottom".'); Fs = A.frameAt(p); } }
  } else if (isSolid(subject)) {
    const p = A.facePoint(subject.mesh, from == null ? 'bottom' : from); if (!p) throw new ScriptError(`attach(): for a plain shape, from should be one of ${A.FACES.join(', ')}.`, 0, 0, 'TYPE');
    if (orient) throw new ScriptError('attach(): orient=true needs an assembly with an anchor. Wrap the shape with group(…) and add anchor(…).', 0, 0, 'ARGS'); Fs = A.frameAt(p);
  } else throw new ScriptError(`attach(): it moves a shape or an assembly, but this is ${typeName(subject)}.`, 0, 0, 'TYPE');
  const D = orient ? G.matMul(Ft, G.matMul(G.matTranslate(dx, dy, dz), A.inverse(Fs))) : (() => { const pt = A.originOf(Ft), ps = A.originOf(Fs); return G.matTranslate(pt[0] - ps[0] + dx, pt[1] - ps[1] + dy, pt[2] - ps[2] + dz); })();
  if (isAsm(subject) && isAnchor(target) && target.owner != null) (c.body ? c.body.attaches : c.attaches).push({ subject: subject.uid, owner: target.owner });   // attaching implies the two may touch
  return isAsm(subject) ? A.withMatrix(subject, D) : solid(G.transformMesh(subject.mesh, D));
}, { group: 'Assemblies' });
// --- declared relationships: say what is intended, so the checks only report what is not (see lint.js)
const names = (v, fname) => { const l = typeof v === 'string' ? [v] : v; if (!Array.isArray(l) || !l.length || !l.every(x => typeof x === 'string')) throw new ScriptError(`${fname}(): give part or assembly names in quotes, like "island.worktop", or a list of them. * matches any run of letters: "chair_*.seat".`, 0, 0, 'TYPE'); return l; };
const relationDef = (kind, doc) => def(kind, 'a:any! b:any! tol:num=null', doc, (c, a, b, tol) => { (c.body ? c.body.relations : c.relations).push({ kind, a: names(a, kind), b: names(b, kind), tol }); return null; }, { group: 'Relationships' });
relationDef('joint', 'Say two parts are meant to be joined (glued, screwed, welded): touching or overlapping is fine and not reported. A joint whose parts are not near each other is reported. Names are part or assembly names, in quotes: joint("island.worktop", "island.carcass"). Inside an assembly use its own names.');
relationDef('rests_on', 'Say the first part sits on the second: contact is fine. rests_on("lamp", "desk").');
relationDef('inset_in', 'Say the first part is set into the second (a sink in a worktop, a pane in a frame): overlap is fine.');
relationDef('layered', 'Say two parts are layers of one surface (paint on a wall, a rug on a floor): touching or overlapping is fine.');
relationDef('fixed_to', 'Say the first part is fixed to the second (a handle on a door). Contact or overlap is fine.');
def('allow_overlap', 'a:any! b:any! tol:num=null', 'Allow two parts to overlap, up to tol deep (default 5 mm): allow_overlap("sofa", "rug", 0.02). Deeper than that is still reported.', (c, a, b, tol) => { (c.body ? c.body.relations : c.relations).push({ kind: 'allow_overlap', a: names(a, 'allow_overlap'), b: names(b, 'allow_overlap'), tol }); return null; }, { group: 'Relationships' });
const CONSTS = { pi: Math.PI, true: true, false: false };

function suggest(name, list) {
  const lev = (a, b) => { const p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let prev = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } } return p[b.length]; };
  const best = list.map(x => [x, lev(name, x)]).sort((a, b) => a[1] - b[1])[0]; return best && best[1] <= Math.max(2, name.length / 3) ? best[0] : null;
}

export function evaluate(src, options = {}) {
  const opts = { strict: true, lint: true, maxTris: 400000, timeLimit: 20000, ...options }, t0 = Date.now(), ctx = new Ctx(opts);
  const vars = new Map(), order = [], consumed = new Set(), bare = [], asmCache = new Map(); let scope = null, fnDepth = 0, body = null;
  const eat = name => { if (!scope) consumed.add(name); else if (body && scope === body.scope) body.consumed.add(name); };
  const result = { ok: true, parts: [], materials: ctx.materials, errors: [], warnings: ctx.warnings, report: null, unit: 'm', ms: 0, source: src };
  const lines = String(src).split('\n');
  const fail = (e) => {
    let line = e.line || 1, col = e.col || 1, msg = e.message, code = e.code || 'ERROR', hint = e.hint || '';
    if (!(e instanceof ScriptError) && !(e instanceof CsgError || e instanceof S.ShapeError || e instanceof O.OpError || e instanceof SelectError || e instanceof L.LibError)) { code = 'INTERNAL'; msg = 'Something went wrong while building this shape: ' + e.message; hint = 'Try simpler numbers or fewer segments. If it keeps happening, report the script.'; }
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
        if (n.op === '==' || n.op === '!=') { if (isThing1(a) || isThing1(b)) throw new ScriptError('Shapes cannot be compared. Compare a size, like width(a) > 1.', n.line, n.col, 'TYPE'); const same = typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : a === b; return n.op === '==' ? same : !same; }
        if ('<>'.includes(n.op[0])) { if (typeof a !== 'number' || typeof b !== 'number') throw new ScriptError(`${n.op} compares numbers, but this is ${typeName(a)} ${n.op} ${typeName(b)}.`, n.line, n.col, 'TYPE'); return n.op === '<' ? a < b : n.op === '>' ? a > b : n.op === '<=' ? a <= b : a >= b; }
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
        let v = evalNode(n.first); if (n.first.t === 'id' && isThing1(v)) eat(n.first.name);
        for (const st of n.stages) v = call(st, v, true);
        return v;
      }
      case 'and': return yes(evalNode(n.l), n) && yes(evalNode(n.r), n);
      case 'or': return yes(evalNode(n.l), n) || yes(evalNode(n.r), n);
      case 'not': return !yes(evalNode(n.v), n);
      case 'block': { let v; for (const s of n.stmts) { ctx.check(); if (s.t === 'assembly') throw new ScriptError('An assembly cannot be defined inside a function.', s.line, s.col, 'SYNTAX', 'Define it above the function.'); if (s.t === 'fn') { scope.set(s.name, { kind: 'fn', name: s.name, params: s.params, body: s.body, line: s.line }); continue; } v = evalNode(s.value); if (s.t === 'assign') scope.set(s.name, v); } return v; }
      case 'call': return call(n, undefined, false);
      case 'member': return member(evalNode(n.obj), n);
    }
    throw new ScriptError('Unknown expression.', n.line, n.col, 'INTERNAL');
  }
  const yes = (v, n) => { if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; throw new ScriptError(`This should be true or false, but it is ${typeName(v)}.`, n.line, n.col, 'TYPE'); };
  function call(n, subject, piped) {
    if (n.name === 'if' && !vars.has('if')) { if (piped || n.args.length < 2 || n.args.length > 3 || n.args.some(a => a.name)) throw new ScriptError('if() is written if(test, a, b).', n.line, n.col, 'ARGS', 'leg = if(tall, cyl(0.1, 2), cyl(0.1, 1))'); const hit = yes(evalNode(n.args[0].value), n); if (hit) return evalNode(n.args[1].value); if (n.args[2]) return evalNode(n.args[2].value); throw new ScriptError('if(): the test is false and there is no third value.', n.line, n.col, 'ARGS', 'Give both: if(test, a, b).'); }
    const uf = (scope && scope.get(n.name)) || vars.get(n.name);
    if (uf && (uf.kind === 'fn' || uf.kind === 'asmdef')) return callUser(uf, n, subject, piped);
    if (n.name === 'group' && !piped) return groupCall(n);
    let f = FN.get(n.name);
    if (piped && n.name === 'material') f = FN.get('mat');   // material() and mat() are the same thing when you pipe a shape into it
    else if (!piped && n.name === 'mat' && n.args.length && n.args[0].value.t === 'str') f = FN.get('material');   // mat("oak", "#a07040") on its own makes a reusable material
    if (!f) { const s = suggest(n.name, [...FN.keys()]); throw new ScriptError(`There is no operation called "${n.name}".` + (s ? ` Did you mean "${s}"?` : ''), n.line, n.col, 'NAME', 'See docs/MODELING.md for the full list.'); }
    const pos = [], kw = {}, posNodes = [], kwNodes = {};
    for (const a of n.args) { const v = evalNode(a.value); (a.name ? (kwNodes[a.name] = a.value) : posNodes.push(a.value)); if (a.name) { if (a.name in kw) throw new ScriptError(`${n.name}(): "${a.name}" is given twice.`, n.line, n.col, 'ARGS'); kw[a.name] = v; } else pos.push(v); if (f.consumes && a.value.t === 'id' && isThing1(v)) eat(a.value.name); }
    if (!piped && f.subject && n.args.length && !n.args[0].name && n.args[0].value.t === 'id' && isThing1(pos[0])) eat(n.args[0].value.name);   // the first thing handed to an operation becomes the thing it builds on
    if (n.name === 'path' && !('bend' in kw)) kw.bend = 0;   // path(p1, p2, …): the points are positional, bend is only ever named
    if (piped) posNodes.unshift(null);
    if (piped) { if (!f.subject) throw new ScriptError(`${n.name}() makes a new shape, so it cannot follow a |. Put it inside another operation, like cut(${n.name}(…)).`, n.line, n.col, 'PIPE'); pos.unshift(subject); }
    else if (f.subject && !pos.length && !('subject' in kw)) throw new ScriptError(`${n.name}() needs ${f.subject === 'solid' ? 'a shape' : 'a ' + f.subject} to work on: pipe one in (shape | ${n.name}(…)) or pass it first.`, n.line, n.col, 'ARGS');
    let asmSub = null, asmProxy = null;
    if (f.subject === 'solid' && pos.length && isAsm(pos[0]) && !('subject' in kw)) {
      if (!ASM_PLACE.has(n.name)) throw new ScriptError(`${n.name}() works on one solid, but this is an assembly (${pos[0].def.label}).`, n.line, n.col, 'TYPE', `Pick one part, like ${pos[0].def.parts.length ? 'name.' + pos[0].def.parts[0].name : 'name.part'}, or use move, rot, scale, ground, on, align, mat or attach on the whole assembly.`);
      asmSub = pos[0]; pos[0] = ASM_AFFINE.has(n.name) ? solid(A.probe()) : (asmProxy = A.asSolid(asmSub));
    }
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
    if (asmSub) out = asmResult(n.name, asmSub, out, asmProxy);
    if (isSolid(out)) { if (out.mesh.idx.length / 3 > opts.maxTris) throw new ScriptError(`${n.name}(): the shape has more than ${opts.maxTris.toLocaleString()} triangles.`, n.line, n.col, 'TOO_BIG', 'Lower the segment counts.'); }
    return out;
  }
  function asmResult(name, asm, out, proxy) {
    if (name === 'mat') return A.recolor(asm, out.mesh.mat[0]);
    if (ASM_AFFINE.has(name)) return A.withMatrix(asm, A.matrixFromProbe(out.mesh));
    const d = G.sub(G.bbox(out.mesh).min, G.bbox(proxy.mesh).min); return A.withMatrix(asm, G.matTranslate(d[0], d[1], d[2]));
  }
  function member(o, n) {
    if (isAsm(o)) {
      const d = o.def, name = n.name;
      if (name in d.anchors) return { kind: 'anchor', name, m: G.matMul(o.matrix, d.anchors[name]), owner: o.uid };
      const p = d.parts.find(q => q.name === name); if (p) return solid(A.isIdentity(o.matrix) ? p.mesh : G.transformMesh(p.mesh, o.matrix));
      const sub = d.subs.find(q => q.name === name); if (sub) return { kind: 'asm', def: sub.asm.def, matrix: G.matMul(o.matrix, sub.asm.matrix), uid: sub.asm.uid };
      const have = [...Object.keys(d.anchors), ...d.parts.map(q => q.name), ...d.subs.map(q => q.name)], s = suggest(name, have);
      throw new ScriptError(`${d.label} has no anchor, part or sub-assembly called "${name}".` + (s ? ` Did you mean "${s}"?` : ''), n.line, n.col, 'NAME', have.length ? 'It has: ' + have.slice(0, 24).join(', ') + (have.length > 24 ? ', …' : '') + '.' : 'It is empty.');
    }
    throw new ScriptError(`".${n.name}" only works on an assembly (made with assembly … end or group(…)), but this is ${typeName(o)}.`, n.line, n.col, 'TYPE');
  }
  const thingsOf = (name, v) => isAsmList(v) ? v.map((x, i) => ({ name: name + '_' + (i + 1), v: x })) : [{ name, v }];
  function groupCall(n) {
    const parts = [], subs = [], used = new Set(), uniq = b => { let k = b, i = 2; while (used.has(k)) k = b + '_' + i++; used.add(k); return k; };
    n.args.forEach((a, i) => {
      const v = evalNode(a.value), base = a.name || (a.value.t === 'id' ? a.value.name : a.value.t === 'member' ? a.value.name : 'part');
      if (a.value.t === 'id' && isThing1(v)) eat(a.value.name);
      if (!isThing(v)) throw new ScriptError(`group(): item ${i + 1} should be a shape or an assembly, but it is ${typeName(v)}.`, a.value.line || n.line, a.value.col || n.col, 'TYPE');
      for (const e of thingsOf(base, v)) { const nm = uniq(e.name); if (isSolid(e.v)) parts.push({ name: nm, mesh: e.v.mesh }); else subs.push({ name: nm, asm: e.v }); }
    });
    if (!parts.length && !subs.length) throw new ScriptError('group(): give it at least one shape.', n.line, n.col, 'ARGS');
    return A.instance(A.makeDef('group', parts, subs, {}));
  }
  function runAssembly(uf, n, pos, kw) {
    const frame = bindArgs(uf, pos, kw, n), plain = v => typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || (Array.isArray(v) && v.every(plain));
    const key = [...frame.values()].every(plain) ? uf.name + '|' + uf.line + '|' + JSON.stringify([...frame]) : null;
    if (key && asmCache.has(key)) return A.instance(asmCache.get(key));
    if (++fnDepth > 40) { fnDepth = 0; throw new ScriptError(`${uf.name}() builds itself inside itself too deeply.`, n.line, n.col, 'RECURSION', 'An assembly cannot contain itself.'); }
    const b = { scope: frame, order: [], consumed: new Set(), anchors: {}, extra: [], relations: [], attaches: [] }, savedScope = scope, savedBody = body; scope = frame; body = b; ctx.body = b;
    try {
      for (const s of uf.body) {
        ctx.check();
        if (s.t === 'fn') { frame.set(s.name, { kind: 'fn', name: s.name, params: s.params, body: s.body, line: s.line }); continue; }
        if (s.t === 'assembly') { frame.set(s.name, { kind: 'asmdef', name: s.name, params: s.params, body: s.body, line: s.line }); continue; }
        const v = evalNode(s.value);
        if (s.t === 'assign') { frame.set(s.name, v); if (isThing(v)) { const i = b.order.indexOf(s.name); if (i >= 0) b.order.splice(i, 1); b.order.push(s.name); b.consumed.delete(s.name); } }
        else if (isThing(v)) b.extra.push(v);
      }
    } finally { scope = savedScope; body = savedBody; ctx.body = savedBody; fnDepth = Math.max(0, fnDepth - 1); }
    const parts = [], subs = [], used = new Set(), uniq = base => { let k = base, i = 2; while (used.has(k)) k = base + '_' + i++; used.add(k); return k; };
    const add = (name, v) => { for (const e of thingsOf(name, v)) { const nm = uniq(e.name); if (isSolid(e.v)) parts.push({ name: nm, mesh: e.v.mesh }); else subs.push({ name: nm, asm: e.v }); } };
    for (const name of b.order) { if (name[0] === '_' || b.consumed.has(name)) continue; add(name, frame.get(name)); }
    b.extra.forEach(v => add('part', v));
    if (!parts.length && !subs.length) throw new ScriptError(`The assembly ${uf.name} makes no shapes.`, uf.line, 1, 'EMPTY', 'Name some solids inside it: seat = box(0.4, 0.05, 0.4).');
    const rels = b.relations.map(r => ({ ...r })), allNames = [...parts.map(p => p.name), ...subs.map(q => q.name)];
    for (const at of b.attaches) {   // attach() inside the body: the attached sub-assembly may touch what it was attached to
      const sn = subs.find(q => q.asm.uid === at.subject); if (!sn) continue;
      const on = at.owner === 'self' ? allNames.filter(x => x !== sn.name) : subs.filter(q => q.asm.uid === at.owner && q !== sn).map(q => q.name);
      if (on.length) rels.push({ kind: 'attached', a: [sn.name], b: on, tol: null });
    }
    const def = A.makeDef(uf.name, parts, subs, b.anchors, rels); if (key) asmCache.set(key, def);
    return A.instance(def);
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
    if (uf.kind === 'asmdef') return runAssembly(uf, n, pos, kw);
    return runFn(uf, bindArgs(uf, pos, kw, n), n);
  }
  ctx.callFn = (uf, args, n) => runFn(uf, bindArgs(uf, args, {}, n || { line: 0, col: 0 }), n || { line: 0, col: 0 });
  const prefix = (name, msg) => new RegExp('^' + name + '\\(').test(msg) || /^[a-z_]+\(\):/.test(msg) ? msg : `${name}(): ${msg}`;
  function coerceAt(v, type, n, pname) { try { return coerce(v, type, n.name, pname); } catch (e) { if (e instanceof ScriptError) { e.line = n.line; e.col = n.col; } throw e; } }

  try {
    for (const s of ast) {
      if (s.t === 'fn') { vars.set(s.name, { kind: 'fn', name: s.name, params: s.params, body: s.body, line: s.line }); continue; }
      if (s.t === 'assembly') { vars.set(s.name, { kind: 'asmdef', name: s.name, params: s.params, body: s.body, line: s.line }); continue; }
      if (s.t === 'assign' && SELECTORS.includes(s.name) && !result.warnings.some(w => w.code === 'SELECTOR_NAME')) result.warnings.push({ code: 'SELECTOR_NAME', level: 'warn', message: `"${s.name}" is also a face selector (top, bottom, sides…). It still works as a selector inside bevel(…) and paint(…), but a clearer name such as ${s.name}_part avoids confusion.` });
      const v = evalNode(s.value);
      if (s.t === 'assign') { vars.set(s.name, v); if (isThing(v)) { const i = order.indexOf(s.name); if (i >= 0) order.splice(i, 1); order.push(s.name); consumed.delete(s.name); } }
      else if (isThing1(v)) bare.push(v);
    }
  } catch (e) { fail(e); }
  finish();
  return result;

  function finish() {
    // choose parts
    const parts = [], tree = [], assemblies = [], used = new Set(), defRels = [];
    const nm = (base) => { let n = base, k = 2; while (used.has(n)) n = base + '_' + k++; used.add(n); return n; };
    const addTop = (name, v) => {
      for (const e of thingsOf(name, v)) {
        const nmv = nm(e.name);
        if (isSolid(e.v)) { const part = { name: nmv, mesh: e.v.mesh }; parts.push(part); tree.push({ kind: 'part', name: nmv, mesh: e.v.mesh, part }); }
        else { const f = A.flatten(e.v, nmv, G.ident(), '', defRels); parts.push(...f.parts); tree.push(f.node); assemblies.push({ name: nmv, label: e.v.def.label, asm: e.v, parts: f.parts, node: f.node }); }
      }
    };
    if (ctx.shown) { for (const s of ctx.shown) { const name = [...vars].find(([, v]) => v === s); addTop(name ? name[0] : 'part', s); } }
    else {
      for (const name of order) { const v = vars.get(name); if (name[0] === '_' || consumed.has(name) || !isThing(v)) continue; addTop(name, v); }
      for (const b of bare) { if (parts.some(p => p.mesh === b.mesh)) continue; addTop('model', b); }
    }
    result.tree = tree; result.hasGroups = tree.some(t => t.kind === 'group');
    result.assemblies = assemblies.map(a => ({ name: a.name, label: a.label, parts: a.parts.map(p => p.name), anchors: Object.fromEntries(A.anchorList(a.asm).map(an => [an.name, A.originOf(an.m).map(x => Math.round(x * 1e6) / 1e6)])) }));
    result.parts = parts; result.unit = ctx.unit; result.materials = ctx.materials;
    for (const p of parts) { const b = G.bbox(p.mesh); p.bbox = { min: b.min, max: b.max, size: b.size }; p.materials = [...new Set(p.mesh.mat)]; }
    if (result.ok && ctx.materials.some(m => m.pattern?.weather?.atlas)) {
      // Atlas coverage is deliberate, not an implicit stretch or a silently repeating edge.
      // Local assembly meshes are the ones exported; ordinary parts use their final mesh.
      const atlasError = (() => {
        const seen = new Set(), unit = (MM[ctx.unit] || 1000) / 1000;
        for (const p of parts) {
          const m = p.local || p.mesh;
          if (seen.has(m)) continue; seen.add(m);
          if (!m.mat.some(i => ctx.materials[i]?.pattern?.weather?.atlas)) continue;
          const box = G.bbox(m), center = box.center.map(v => v * unit), long = longAxis(box.size);
          for (let t = 0; t < m.mat.length; t++) {
            const material = ctx.materials[m.mat[t]], pat = material?.pattern;
            if (!pat?.weather?.atlas) continue;
            const ax = faceAxis(G.triNormal(m,t)), lg = ['x','y','z'].includes(pat.grain) ? 'xyz'.indexOf(pat.grain) : long;
            for (let k = 0; k < 3; k++) {
              const v = G.vtx(m,m.idx[t * 3+k]).map(v => v * unit), uv = projectedUV(pat,v,ax,lg,center);
              if (uv.some(v => v < -1e-6 || v > 1 + 1e-6)) return new ScriptError(`mat(): wear_atlas on "${p.name}" (${material.name}) is too small for its projected face. Enlarge width or height, change grain, or paint only the intended face.`, 0, 0, 'TYPE');
            }
          }
        }
        return null;
      })();
      if (atlasError) fail(atlasError);
    }
    if (ctx.approx) { const w = { code: 'APPROXIMATE', level: 'warn', message: 'A cut needed a tiny nudge to come out clean (the tool shares a face with the shape). Make the tool longer than the shape, or move it slightly.' }; result.warnings.push(w); }
    const relations = [...ctx.relations, ...defRels];   // attach() between top-level assemblies implies contact is allowed
    for (const at of ctx.attaches) { const s = assemblies.find(x => x.asm.uid === at.subject), o = assemblies.find(x => x.asm.uid === at.owner); if (s && o && s !== o) relations.push({ kind: 'attached', a: [s.name], b: [o.name], tol: null }); }
    result.relations = relations;
    if (opts.lint && parts.length) { try { result.report = lintParts(parts, { unit: ctx.unit, relations, ...(opts.lintOptions || {}) }); } catch (e) { result.warnings.push({ code: 'LINT', level: 'info', message: 'The checks could not run: ' + e.message }); } }
    if (!parts.length && result.ok) result.warnings.push({ code: 'EMPTY', level: 'info', message: 'The script makes no shapes yet. Try: base = box(2, 1, 1)' });
    result.ms = Date.now() - t0;
  }
}
export { ScriptError };
