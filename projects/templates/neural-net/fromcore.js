// A world made in Core becomes a place in the Neural-Net. Core has two kinds of saved world and both come through here: a .n0world document (rooms, doors, platforms, shapes)
// and a film world (the JSON behind film.world). The result is a manifest, which is data and nothing else: no code from a world file ever runs here.
import { importAssessment } from './reality-capabilities.js';
import { worldFrames, filmTRS, applyFrame } from './reality-transform.js';
const num = (v, a, b, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.max(a, Math.min(b, +v)) : d), hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d), PI = Math.PI;
export const FORMAT = 'n0.neural-place/1';
/** fromCore(doc, {name, by, about, style, laws, links}) -> manifest. Throws with a plain sentence when the file is not one of the two. */
export function fromCore(doc, o = {}) { return fromCoreWithReport(doc,o).manifest; }
export function assessCoreImport(doc,o={}) {return fromCoreWithReport(doc,o).assessment;}
export function fromCoreWithReport(doc,o={}) {
  const source=doc?.format===FORMAT?'existing-place':doc?.format==='n0ise-world'?'core-world':'film-world';
  const report=importAssessment(source);
  const manifest=convert(doc,o,report);
  return {manifest,assessment:report.finish()};
}
function convert(doc,o,report) {
  if (doc?.format === FORMAT) { report.add('manifest','staticScene','unverified','Existing place passed through; validate with the publication or Workshop validator.'); return { ...doc, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) }; }
  const extra = { by: o.by || '', about: o.about || '', style: o.style || 'photo', laws: o.laws || {}, links: o.links || [] };
  if (doc?.format === 'n0ise-world') return { format: FORMAT, name: o.name || doc.scene?.name || 'A world from Core', ...extra, ...document(doc,report) };
  if (doc && typeof doc === 'object' && (doc.things || doc.place)) { report.add('scene','staticScene','unverified','Film scene passed through; static compatibility depends on compilation and validation.'); const { shots, size, quality, fps, name, ...scene } = doc; void shots; void size; void quality; void fps; return { format: FORMAT, name: o.name || name || 'A film world', size: num(o.size, 10, 200, 60), start: o.start || [0, 24, PI], ...extra, scene }; }
  throw new Error('This is not a world from Core. Export a .n0world, or save a film world as JSON.');
}
function document(doc, report) {
  if (doc.version != null && doc.version !== 1) throw new Error('Unsupported Core document version');
  if (doc.rules?.length) report.add('rules','interactions','omitted','Core triggers and actions are not carried into Neural-Net.');
  if (doc.scene?.environment?.ground === false) report.add('environment.ground','terrain','approximated','Neural-Net adds its standard flat ground.');
  const raw = (Array.isArray(doc.instances)?doc.instances:[]).slice(0,500);
  if (doc.instances?.length>500) report.add('instances','staticScene','omitted','Only the first 500 Core instances are converted.');
  const instances=raw.map(p=>{
    if (!p || typeof p!=='object') return null;
    const preset=typeof p.prefab==='string' && Object.hasOwn(doc.prefabs||{},p.prefab) ? doc.prefabs[p.prefab] : null;
    return preset ? {...p,prefab:preset.prefab,params:{...preset.params,...p.params}} : p;
  });
  const resolve=worldFrames(instances,report);
  const mats = Object.create(null), things = [], lamps = []; let R = 14, start = null;
  for (const [k, m] of Object.entries(doc.materials || {}).slice(0, 64)) {
    if (!m || typeof m!=='object') continue;
    if (m.pattern) report.add('materials','materials','approximated','Core procedural patterns are reduced to base color.');
    if (m.texture) report.add('materials','materials','omitted','External texture reference is not imported.');
    if (m.opacity != null && m.opacity < .95) report.add('materials','materials','approximated','Opacity uses Film glass rather than exact Core alpha.');
    mats[k] = { color: hex(m.color, '#9a9a9a'), rough: num(m.roughness, 0.03, 1, 0.7), metal: num(m.metalness, 0, 1, 0), ...(m.opacity < 0.95 ? { from: 'glass' } : {}), ...(m.emissive && m.emissiveIntensity > 0 ? { glow: hex(m.emissive, '#ffffff'), power: num(m.emissiveIntensity, 0, 20, 1) * 1.4 } : {}) }; }
  const mat = (k, c) => mats[k] || { color: hex(c, '#b9b4a8'), rough: 0.7 }, put = (p, x, y, z, t = {}) => {
    const frame = resolve(p), trs = frame && filmTRS(frame);
    if (!trs) { report.add('instances','staticTransforms','omitted','Sheared or invalid hierarchy cannot be represented as Film TRS.'); return; }
    const at = applyFrame(frame,[x,y,z]);
    R=Math.max(R,Math.hypot(at[0],at[2])+4);
    const mul=(a,b)=>Array.isArray(a)||Array.isArray(b)?[0,1,2].map(i=>(Array.isArray(a)?a[i]:a)*(Array.isArray(b)?b[i]:b)):a*b;
    const scale=mul(trs.scale,t.scale||1);
    things.push({...t,at,turn:trs.turn,...(scale!==1?{scale}:{})});
  };
  const box = (p, x, y, z, w, h, d, m) => { if (w > 0.005 && h > 0.005 && d > 0.005) put(p, x, y, z, { shape: 'box', size: [w, h, d], material: m }); };
  for (const p of instances) {
    if (!p || p.visible === false) continue;
    if (p.phys && p.phys.type!=='static') report.add('instances','physics','omitted','Core physical simulation state does not carry over.');
    if (p.prefab==='group') continue;
    const q = p.params || {}, d = [0, 1, 2].map(i => num(p.dims?.[i], 0.01, 400, 1)), m = mat(p.material || q.material, p.color);
    if (p.prefab === 'spawn') {
      const f=resolve(p);
      if(f) { const at=applyFrame(f,[0,0,0]), yaw=num(q.yaw,-360,360,0)*PI/180, dir=applyFrame(f,[-Math.sin(yaw),0,-Math.cos(yaw)]); start ||= [num(at[0],-200,200,0),num(at[2],-200,200,0),Math.atan2(at[0]-dir[0],at[2]-dir[2])+PI]; }
      if (q.firstPerson||q.weapon) report.add('spawn','interactions','omitted','Core spawn gameplay options do not carry over.');
      continue;
    }
    if (p.prefab === 'platform') { const t = num(q.thickness, 0.02, 20, 0.3); box(p, 0, 0, 0, num(q.width, 0.05, 400, 2), t, num(q.depth, 0.05, 400, 2), m); }
    else if (p.prefab === 'stairs') { const n = num(q.steps, 1, 60, 6), r = num(q.rise, 0.02, 2, 0.2), g = num(q.run, 0.05, 3, 0.4); for (let i = 0; i < n; i++) box(p, 0, 0, -(i + 0.5) * g, num(q.width, 0.2, 40, 1.6), (i + 1) * r, g, m); }
    else if (p.prefab === 'room') room(p, q, m, mat(q.floorMaterial), box);
    else if (p.prefab === 'door') { report.add('instances','interactions','approximated','Door is a static open representation; no hinge behavior.'); const w = num(q.width, 0.4, 8, 1), h = num(q.height, 0.8, 8, 2.1), f = mat(q.frameMaterial); for (const s of [-1, 1]) box(p, s * (w / 2 + 0.05), 0, 0, 0.1, h + 0.1, 0.24, f); box(p, 0, h, 0, w + 0.2, 0.1, 0.24, f); put(p, -w / 2 + 0.04, 0, w / 2, { shape: 'box', size: [0.06, h, w], material: m }); }   // left standing open: rules do not run here
    else if (p.prefab === 'vehicle') { report.add('instances','vehicles','approximated','Vehicle is a static saloon, not drivable.'); put(p, 0, 0, 0, { kit: 'car', model: 'saloon', color: mats[q.material]?.color || '#8a2f2a' }); }
    else if (p.prefab === 'ladder') { report.add('instances','interactions','approximated','Ladder is static and not climbable.'); const h = num(q.height, 0.5, 40, 3); for (const s of [-1, 1]) box(p, s * 0.25, 0, 0, 0.06, h, 0.06, m); for (let y = 0.3; y < h; y += 0.32) box(p, 0, y, 0, 0.5, 0.05, 0.05, m); }
    else if (p.prefab === 'target') { report.add('instances','interactions','approximated','Only static target geometry is retained.'); const s = num(q.size, 0.2, 6, 1); put(p, 0, 0.4, 0, { shape: 'box', size: [s, s, 0.1], material: m }); }
    else if (p.prefab) report.add('instances','interactions','omitted','Unsupported prefab or zone omitted.');
    else if (p.type === 'human') put(p, 0, 0, 0, { kit: 'person' }); else if (p.type === 'crate') put(p, 0, 0, 0, { kit: 'crate', scale: d[0] });
    else if (p.type) { if (!['cube','wall','floor','platform','pillar','ball','sphere','torus','plane','cylinder','cone'].includes(p.type)) report.add('instances','staticScene','approximated','Shape cannot be transferred exactly; static approximation used.'); put(p, 0, 0, 0, { shape: { cube: 'box', wall: 'box', floor: 'box', platform: 'box', pillar: 'cylinder', ball: 'sphere', capsule: 'cylinder', knot: 'torus', sphere: 'sphere', torus: 'torus', plane: 'box', cylinder: 'cylinder', cone: 'cone' }[p.type] || 'box', size: p.type === 'plane' ? [d[0], 0.02, d[2]] : d, material: m }); }
  }
  for (const l of (Array.isArray(doc.lights) ? doc.lights : []).slice(0, 16)) if (Array.isArray(l?.pos)) lamps.push({ at: [0, 1, 2].map(i => num(l.pos[i], -1000, 1000, 0)), color: hex(l.color, '#ffffff'), power: num(l.intensity, 0, 4000, 20) * 2, ...(l.type === 'spot' && Array.isArray(l.target) ? { aim: [0, 1, 2].map(i => num(l.target[i], -1000, 1000, 0)), cone: num(l.angle, 5, 160, 60) } : {}) });
  const e = doc.scene?.environment || {}, g = e.ground && typeof e.ground === 'object' ? e.ground : {}; start ||= [0, Math.min(R - 6, 20), PI]; R = Math.min(200, Math.max(R, Math.hypot(start[0], start[1]) + 9));
  return { size: Math.ceil(R), start, scene: { things, lamps, ground: { shape: 'flat', material: { color: hex(g.color, '#5b5f58'), rough: 0.95 }, size: num(g.size, 40, 2000, 400) }, time: num(e.timeOfDay, 0, 24, 12), weather: e.sky === 'overcast' ? 'overcast' : e.fog && e.fog.far < 60 ? 'haze' : 'clear' } };
}
// four walls with holes in them. An opening's offset runs along the wall from its middle
function room(p, q, m, floor, box) {
  const W = num(q.width, 1, 200, 6), D = num(q.depth, 1, 200, 6), H = num(q.height, 1, 40, 3), T = num(q.wall, 0.05, 2, 0.2); if (q.floor !== false) box(p, 0, -0.04, 0, W, 0.06, D, floor); if (q.ceiling) box(p, 0, H, 0, W, T, D, m);
  for (const [side, L] of [['n', W], ['s', W], ['e', D], ['w', D]]) { const holes = (q.openings || []).slice(0, 12).filter(h => h.wall === side).map(h => ({ a: num(h.offset, -200, 200, 0) - num(h.width, 0.2, 60, 1) / 2, b: num(h.offset, -200, 200, 0) + num(h.width, 0.2, 60, 1) / 2, lo: num(h.sill, 0, 30, 0), hi: num(h.sill, 0, 30, 0) + num(h.height, 0.2, 40, 2.1) })).sort((a, b) => a.a - b.a), put = (a, b, y, h) => { const c = (a + b) / 2, l = b - a; if (side === 'n' || side === 's') box(p, c, y, (side === 's' ? 1 : -1) * (D / 2 - T / 2), l, h, T, m); else box(p, (side === 'e' ? 1 : -1) * (W / 2 - T / 2), y, c, T, h, l, m); }; let x = -L / 2; for (const h of holes) { put(x, h.a, 0, H); put(h.a, h.b, 0, h.lo); put(h.a, h.b, h.hi, H - h.hi); x = h.b; } put(x, L / 2, 0, H); }
}
