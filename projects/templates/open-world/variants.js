// More than one of each gun. A variant is the same model cut to another shape (longer barrel, no stock, a scope) with its own numbers and its own feel; the wheel cycles through them, shops sell them and people drop them.
// All of them are made up: no real makers, names or marks. rows(), after() and shape() need no page (tools/variants-test.mjs).
import * as THREE from 'three';
/* mul: numbers times; set: numbers instead. shape: front and back stretch what is ahead of and behind the grip, fat thickens it, tint colours it. parts: scope, can (a suppressor), rib, drum, comb. */
export const VARIANTS = {
  pistol: [
    { id: 'std', name: 'Service nine', note: 'Steady and quick to load' },
    { id: 'pocket', name: 'Pocket nine', note: 'Small, fast, short range', price: 260, mul: { dmg: .85, reload: .7, range: .6, spread: 1.5 }, set: { mag: 8, rps: 5.2, draw: .18 }, shape: { front: .72, fat: .94 } },
    { id: 'long', name: 'Long slide', note: 'Hits hard, eight rounds', price: 540, mul: { dmg: 1.85, spread: .6, range: 1.3, reload: 1.1 }, set: { mag: 8, rps: 3 }, shape: { front: 1.34, tint: 0x9aa0a4 } },
    { id: 'auto', name: 'Street sweeper', note: 'Holds the trigger down for you', price: 780, mul: { dmg: .62, spread: 3.4, reload: 1.15 }, set: { mag: 24, rps: 13, auto: true }, shape: { front: 1.12 }, parts: ['drum'] },
  ],
  rifle: [
    { id: 'std', name: 'Carbine', note: 'Does everything' },
    { id: 'short', name: 'Truck carbine', note: 'Quick in a doorway', price: 520, mul: { dmg: .9, spread: 1.7, range: .7, reload: .85 }, set: { rps: 10.5, draw: .24 }, shape: { front: .68, back: .72 } },
    { id: 'battle', name: 'Bush rifle', note: 'Slow, heavy, twenty rounds', price: 940, mul: { dmg: 1.95, spread: .8, range: 1.2, reload: 1.15 }, set: { mag: 20, rps: 5.4 }, shape: { front: 1.18, tint: 0x6d5236 } },
    { id: 'mark', name: 'Ridge marksman', note: 'A scope and one good shot at a time', price: 1350, mul: { dmg: 4.2, spread: .16, range: 1.9, reload: 1.2 }, set: { mag: 8, rps: 1.9, auto: false, zoom: 42, kick: 2.4 }, shape: { front: 1.42, tint: 0x55603f }, parts: ['scope'] },
  ],
  shotgun: [
    { id: 'std', name: 'Farm pump', note: 'Six shells and a wide mouth' },
    { id: 'sawn', name: 'Sawn-off', note: 'Terrible past ten metres, terrifying before', price: 380, mul: { spread: 2.3, range: .45, reload: .6, dmg: 1.15 }, set: { mag: 2, rps: 2.8, pellets: 12, draw: .2 }, shape: { front: .52, back: .42 } },
    { id: 'gale', name: 'South-easter', note: 'Eight shells as fast as you can stand', price: 1180, mul: { dmg: .8, spread: 1.15, reload: 1.1 }, set: { mag: 8, rps: 3.4, auto: true }, shape: { front: .92 }, parts: ['drum'] },
    { id: 'slug', name: 'Slug gun', note: 'One heavy round, straight', price: 860, mul: { spread: .1, range: 2.2 }, set: { pellets: 1, dmg: 96, mag: 5, rps: 1.1, zoom: 20 }, shape: { front: 1.12, tint: 0x4d3a2a }, parts: ['rib'] },
  ],
  revolver: [
    { id: 'std', name: 'Magnum', note: 'Six answers' },
    { id: 'snub', name: 'Snub', note: 'Out before they have finished talking', price: 240, mul: { dmg: .72, spread: 2, range: .5, reload: .8 }, set: { rps: 3.6, draw: .14 }, shape: { front: .58 } },
    { id: 'hunter', name: 'Kudu hunter', note: 'A long barrel and a small scope', price: 890, mul: { dmg: 1.5, spread: .35, range: 1.6, reload: 1.1 }, set: { rps: 1.6, zoom: 30, kick: 1.5 }, shape: { front: 1.55, tint: 0xa9aeb2 }, parts: ['scope'] },
  ],
  smg: [
    { id: 'std', name: 'Night shift', note: 'Thirty-two in two and a half seconds' },
    { id: 'micro', name: 'Taxi micro', note: 'One hand, no patience', price: 460, mul: { dmg: .8, spread: 1.8, range: .6, reload: .8 }, set: { rps: 17, mag: 28, draw: .18 }, shape: { front: .7, back: .5 } },
    { id: 'hush', name: 'Library', note: 'Hardly anybody hears it', price: 980, mul: { dmg: .95, spread: .75 }, set: { rps: 10.5, quiet: .25 }, shape: { front: 1.05, tint: 0x3b3f45 }, parts: ['can'] },
    { id: 'drum', name: 'Long weekend', note: 'Sixty rounds before you think about it', price: 820, mul: { reload: 1.5, spread: 1.2 }, set: { mag: 60, rps: 11.5 }, shape: { front: 1.16, tint: 0x5b4630 }, parts: ['drum'] },
  ],
};
export const of = (gun, id) => VARIANTS[gun]?.find(v => v.id === id) || VARIANTS[gun]?.[0] || null;
/* what you have of a gun, in the order the wheel shows them: always the first one */
export const rows = (gun, kit) => (VARIANTS[gun] || []).map(v => ({ ...v, own: v.id === 'std' || !!kit?.models?.includes(v.id), on: (kit?.model || 'std') === v.id }));
/* the one after (or before) the one in use, among those you own */
/* every gun you carry, one entry for each kind of it: two pistols are two entries */
export const armoury = (guns, kits) => guns.flatMap(g => rows(g, kits[g]).filter(v => v.own).map(v => [g, v.id]));
export function after(gun, kit, d = 1) { const l = rows(gun, kit).filter(v => v.own); if (!l.length) return null; const i = Math.max(0, l.findIndex(v => v.on)); return l[((i + d) % l.length + l.length) % l.length].id; }
/* a saved list may be old: only what exists */
export const tidy = (gun, k) => { const models = [...new Set(Array.isArray(k?.models) ? k.models : [])].filter(id => id !== 'std' && VARIANTS[gun]?.some(v => v.id === id)); return { models, model: models.includes(k?.model) ? k.model : 'std' }; };
export function numbers(stats, gun, id) { const v = of(gun, id); if (!stats || !v) return stats; const d = { ...stats, name: v.name }; for (const k in v.mul || {}) d[k] = d[k] * v.mul[k]; Object.assign(d, v.set || {}); d.dmg = Math.round(d.dmg * 10) / 10; d.cooldown = 1 / d.rps; return d; }

const steel = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: .5, metalness: .45 }), glass = new THREE.MeshStandardMaterial({ color: 0x334a63, roughness: .08, metalness: .3 }), C = new THREE.Color();
const tints = new Map(), tinted = (m, hex) => { const k = m.uuid + hex; let t = tints.get(k); if (!t) { t = m.clone(); t.color.lerp(C.set(hex), .72); tints.set(k, t); } return t; };
const tube = (g, y, z, r, l, m = steel, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, l, 14).rotateX(Math.PI / 2), m); o.position.set(0, y, z); g.add(o); return o; };
const cube = (g, y, z, w, h, d, m = steel) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(0, y, z); g.add(o); return o; };
/* barrel along -z, grip at the origin: what lies past a line in front of or behind the grip is stretched */
export const bend = (z, len, s) => { const f = len * .16, b = len * .06; return z < -f ? -f + (z + f) * (s.front ?? 1) : z > b ? b + (z - b) * (s.back ?? 1) : z; };
export function shape(rig, gun, id) {
  const v = of(gun, id); if (!rig || !v || v.id === 'std') return rig; const s = v.shape || {}, L = rig.len, to = z => bend(z, L, s);
  rig.group.updateMatrixWorld(true); const inv = rig.group.matrixWorld.clone().invert(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), p = new THREE.Vector3(), fixed = new Set(); for (const k of ['mag', 'cylinder']) rig.parts[k]?.traverse(o => fixed.add(o));
  rig.group.traverse(o => { if (!o.isMesh) return; if (s.tint !== undefined) o.material = Array.isArray(o.material) ? o.material.map(m => tinted(m, s.tint)) : tinted(o.material, s.tint); if (fixed.has(o)) return; const a = o.geometry.attributes.position; M.multiplyMatrices(inv, o.matrixWorld); I.copy(M).invert(); for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(M); p.z = to(p.z); p.x *= s.fat ?? 1; p.applyMatrix4(I); a.setXYZ(i, p.x, p.y, p.z); } a.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); });
  const m = rig.parts.muzzle.position; m.z = to(m.z); if (rig.lhand) rig.lhand[2] = to(rig.lhand[2]); rig.sight[2] = to(rig.sight[2]); rig.butt = Math.max(.12, to(rig.butt ?? .2)); const g = new THREE.Group(); g.name = 'variant'; const top = rig.sight[1];
  for (const k of v.parts || []) {
    if (k === 'scope') { const l = gun === 'revolver' ? .1 : .19, y = top + .013, z = Math.min(-.02, rig.sight[2] * .4); tube(g, y, z, .0115, l); tube(g, y, z - l * .42, .0165, l * .3); tube(g, y, z + l * .44, .0145, l * .2); tube(g, y, z - l * .575, .0145, .002, glass); tube(g, y, z + l * .545, .0125, .002, glass); for (const q of [-.22, .2]) cube(g, y - .015, z + l * q, .012, .022, .014); cube(g, y + .013, z, .012, .008, .012); }
    if (k === 'can') { tube(g, m.y, m.z - .085, .0185, .17); for (let i = 1; i < 5; i++) tube(g, m.y, m.z - .17 * i / 5, .0192, .003); m.z -= .17; }
    if (k === 'rib') { cube(g, m.y + .018, m.z * .55, .008, .006, Math.abs(m.z) * .85); cube(g, m.y + .028, m.z + .012, .003, .014, .004); }
    if (k === 'drum') { const q = rig.lmag, r = gun === 'pistol' ? .034 : .052, y = gun === 'shotgun' ? -.075 : q[1] - (gun === 'pistol' ? .012 : r * .3), z = gun === 'shotgun' ? -.12 : q[2]; const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, gun === 'pistol' ? .026 : .042, 20).rotateZ(Math.PI / 2), steel); o.position.set(0, y, z); g.add(o); const c = new THREE.Mesh(new THREE.CylinderGeometry(r * .35, r * .35, .05, 12).rotateZ(Math.PI / 2), steel); c.position.copy(o.position); g.add(c); }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); rig.group.add(g); return rig;
}
/* what somebody on the street is likely to carry; police and guards keep the plain one */
export const carried = (gun, r) => { const l = VARIANTS[gun]; return !l || r < .5 ? 'std' : l[1 + Math.floor((r - .5) * 2 * (l.length - 1)) % (l.length - 1)].id; };
