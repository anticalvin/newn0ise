// Home prefabs: bed, television, wardrobe, sofa, garage shutter and a lift. Geometry plus declared affordances only (interact.js / interactx.js run them), like the other
// interactive prefabs. Origin of each is on the floor, +z is the front. `state` holds only the authored start (shutter open?, television on?), never runtime state.
//   home.bed       sleep      fade out, advance the clock to morning, fade in
//   home.tv        toggle     screen glows and lights the room
//   home.wardrobe  open       hinged door
//   home.sofa      sit        two-seater
//   home.shutter   slide      a roller door that rises into the lintel
//   home.lift      call/ride  cabin between stops with solid landing doors (lift.js)
import * as THREE from 'three';
import { field } from '../schema.js';
import { Lift } from '../lift.js';

const mat = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const box = (w, h, d, material, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent && parent.add(m); return m; };
const free = g => { const geos = new Set(), mats = new Set(); g.traverse(o => { if (o.geometry) geos.add(o.geometry); if (o.material) mats.add(o.material); }); return () => { geos.forEach(x => x.dispose()); mats.forEach(x => x.dispose()); }; };

export function registerHome(E, { toWorld }) {
  const cat = 'Home';
  // ---- bed
  E.register('home.bed', {
    label: 'Bed', category: cat, components: ['model', 'collider', 'interaction'],
    schema: [field('color', 'color', { default: '#cfd6dd', label: 'Linen' }), field('wake', 'number', { min: 4, max: 11, step: 0.5, default: 7, label: 'Wake at (hour)' })],
    affordances: r => [{ type: 'sleep', anchor: [0, 0.6, 0], reach: 2.0, wake: r.parameters.wake, label: 'Sleep until morning' }, { type: 'move', anchor: [0, 0.3, 0], reach: 2.2, out: 2.3 }],
    build(r) {
      const g = new THREE.Group(), frame = mat('#3a2f27', 0.7), lin = mat(r.parameters.color, 0.95), duv = mat('#5b6b7a', 0.95), pil = mat('#eef0f2', 0.95);
      box(1.7, 0.28, 2.15, frame, 0, 0.2, 0, g); box(1.62, 0.2, 2.05, lin, 0, 0.44, 0, g); box(1.64, 0.1, 1.35, duv, 0, 0.58, 0.32, g); box(1.8, 1.0, 0.1, frame, 0, 0.62, -1.1, g);
      for (const sx of [-1, 1]) box(0.62, 0.14, 0.4, pil, sx * 0.4, 0.62, -0.78, g);
      return { object: g, colliders: () => toWorld(g, [{ c: [0, 0.35, 0], h: [0.86, 0.35, 1.1] }, { c: [0, 0.62, -1.1], h: [0.9, 0.5, 0.06] }]), dispose: free(g) };
    },
  });
  // ---- television on a low unit: the screen is a lit plane, on or off
  E.register('home.tv', {
    label: 'Television', category: cat, components: ['model', 'collider', 'interaction'],
    schema: [field('color', 'color', { default: '#26292d', label: 'Unit' })],
    validateState: s => ({ on: !!s.on }), initState: () => ({ on: false }),
    affordances: () => [{ type: 'toggle', anchor: [0, 1.0, 0.4], reach: 7.0, what: 'television' }, { type: 'move', anchor: [0, 0.3, 0.2], reach: 2.0 }],
    build(r) {
      const g = new THREE.Group(), unit = mat(r.parameters.color, 0.6), bezel = mat('#0b0c0d', 0.4), scr = new THREE.MeshStandardMaterial({ color: 0x07090b, roughness: 0.2, metalness: 0.2, emissive: 0x6fa9ff, emissiveIntensity: 0 });
      box(1.8, 0.45, 0.45, unit, 0, 0.225, 0, g); box(1.5, 0.86, 0.05, bezel, 0, 1.0, -0.05, g); const screen = box(1.42, 0.78, 0.01, scr, 0, 1.0, -0.02, g); box(0.1, 0.16, 0.08, bezel, 0, 0.53, -0.05, g);
      const light = new THREE.PointLight(0x7fb2ff, 0, 7, 1.8); light.position.set(0, 1.0, 0.7); g.add(light);
      const rt = { object: g, setOn: on => { scr.emissiveIntensity = on ? 1.6 : 0; light.intensity = on ? 9 : 0; if (on) scr.color.set(0x5b86c0); else scr.color.set(0x07090b); }, colliders: () => toWorld(g, [{ c: [0, 0.225, 0], h: [0.9, 0.225, 0.225] }]), dispose: free(g) };
      void screen; return rt;
    },
  });
  // ---- wardrobe with a hinged door
  E.register('home.wardrobe', {
    label: 'Wardrobe', category: cat, components: ['model', 'collider', 'interaction'],
    schema: [field('color', 'color', { default: '#7a6a58', label: 'Colour' })],
    validateState: s => ({ open: !!s.open }), initState: () => ({ open: false }),
    affordances: () => [{ type: 'open', anchor: [0, 1.0, 0.45], reach: 2.0, part: 'leaf', angle: 105 }],
    build(r) {
      const g = new THREE.Group(), m = mat(r.parameters.color, 0.7), dark = mat('#2a2420', 0.9), leaf = new THREE.Group();
      box(1.3, 2.1, 0.06, dark, 0, 1.05, -0.27, g); box(0.06, 2.1, 0.55, m, -0.62, 1.05, 0, g); box(0.06, 2.1, 0.55, m, 0.62, 1.05, 0, g); box(1.3, 0.06, 0.55, m, 0, 2.1, 0, g); box(1.3, 0.06, 0.55, m, 0, 0.03, 0, g); box(1.18, 0.04, 0.5, m, 0, 1.4, 0, g);
      leaf.position.set(-0.6, 0, 0.27); box(1.2, 2.04, 0.04, m, 0.6, 1.05, 0.02, leaf); box(0.03, 0.2, 0.05, mat('#c8b27a', 0.3, 0.8), 1.1, 1.0, 0.06, leaf); g.add(leaf);
      const rt = { object: g, parts: { leaf }, moving: false, colliders: () => toWorld(g, [{ c: [0, 1.05, -0.27], h: [0.65, 1.05, 0.04] }, { c: [-0.62, 1.05, 0], h: [0.04, 1.05, 0.28] }, { c: [0.62, 1.05, 0], h: [0.04, 1.05, 0.28] }]), dispose: free(g) };
      return rt;
    },
  });
  // ---- sofa
  E.register('home.sofa', {
    label: 'Sofa', category: cat, components: ['model', 'collider', 'interaction'],
    schema: [field('color', 'color', { default: '#4f5f70', label: 'Fabric' })],
    affordances: () => [{ type: 'sit', anchor: [0, 0.45, 0.05], reach: 1.8, facing: 0, exit: [0, 0, 1.0] }, { type: 'move', anchor: [0, 0.3, 0], reach: 2.2 }],
    build(r) {
      const g = new THREE.Group(), f = mat(r.parameters.color, 0.95), legs = mat('#1c1c1e', 0.5);
      box(2.0, 0.28, 0.9, f, 0, 0.32, 0, g); box(2.0, 0.55, 0.22, f, 0, 0.62, -0.38, g); for (const sx of [-1, 1]) box(0.2, 0.5, 0.9, f, sx * 1.0, 0.45, 0, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, 0.12, 0.05, legs, sx * 0.9, 0.06, sz * 0.38, g);
      return { object: g, colliders: () => toWorld(g, [{ c: [0, 0.3, 0], h: [1.05, 0.3, 0.45] }, { c: [0, 0.65, -0.38], h: [1.0, 0.35, 0.11] }]), dispose: free(g) };
    },
  });
  // ---- games console on a low table: play it (console.js) and the nearest television comes on
  E.register('home.console', {
    label: 'Games console', category: cat, components: ['model', 'collider', 'interaction'],
    schema: [field('color', 'color', { default: '#e9ecef', label: 'Console' })],
    affordances: () => [{ type: 'play', anchor: [0, 0.6, 0], reach: 2.2, what: 'console' }],
    build(r) {
      const g = new THREE.Group(), body = mat(r.parameters.color, 0.4), dark = mat('#17191c', 0.5), wood = mat('#6a5a48', 0.8);
      box(0.9, 0.04, 0.5, wood, 0, 0.42, 0, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.04, 0.4, 0.04, dark, sx * 0.4, 0.2, sz * 0.2, g);
      box(0.34, 0.07, 0.26, body, -0.15, 0.485, 0, g); box(0.05, 0.02, 0.2, dark, -0.15, 0.525, 0.02, g); box(0.12, 0.035, 0.08, dark, 0.22, 0.46, 0.08, g); box(0.1, 0.03, 0.08, body, 0.34, 0.455, -0.1, g);
      return { object: g, colliders: () => toWorld(g, [{ c: [0, 0.22, 0], h: [0.45, 0.22, 0.25] }]), dispose: free(g) };
    },
  });
  // ---- garage shutter (roller door): rises into the lintel; the collider rides the leaf
  E.register('home.shutter', {
    label: 'Garage shutter', category: cat, components: ['model', 'collider', 'interaction'],
    schema: [field('width', 'number', { min: 2, max: 8, step: 0.1, default: 4.4 }), field('height', 'number', { min: 2, max: 4, step: 0.1, default: 2.7 }), field('color', 'color', { default: '#8d949a', label: 'Colour' })],
    validateState: s => ({ open: !!s.open }), initState: () => ({ open: false }),
    affordances: r => [{ type: 'slide', anchor: [0, 1.2, 0], reach: 3.3, part: 'leaf', lift: r.parameters.height - 0.05 }],
    build(r) {
      const { width: w, height: h, color } = r.parameters, g = new THREE.Group(), leaf = new THREE.Group(), m = mat(color, 0.55, 0.5), rib = mat('#6e757b', 0.5, 0.5);
      for (let i = 0; i < Math.round(h / 0.15); i++) box(w, 0.13, 0.05, i % 2 ? m : rib, 0, 0.075 + i * 0.15, 0, leaf); g.add(leaf); box(w + 0.2, 0.12, 0.2, rib, 0, h + 0.06, 0, g);
      const rt = { object: g, parts: { leaf }, moving: false, colliders: () => rt.moving ? [] : toWorld(leaf, [{ c: [0, h / 2, 0], h: [w / 2, h / 2, 0.05] }]), dispose: free(g) };
      return rt;
    },
  });
  // ---- lift: cabin + shaft panels + landing doors. Stops are local heights; the entity origin is the cabin floor at stop 0, +z is the doorway.
  E.register('home.lift', {
    label: 'Lift', category: cat, components: ['model', 'collider', 'interaction'],
    schema: [field('rise', 'number', { min: 2, max: 40, step: 0.05, default: 3.74, label: 'Rise (m)' }), field('names', 'string', { default: 'Garage,Penthouse', label: 'Stop names (comma separated)' }), field('storey', 'number', { min: 2.4, max: 5, step: 0.05, default: 3.4, label: 'Storey height' })],
    affordances: r => [{ type: 'call', anchor: [0.9, 1.1, 1.5], reach: 2.4, stop: 0, first: true }, { type: 'call', anchor: [0.9, r.parameters.rise + 1.1, 1.5], reach: 2.4, stop: 1 }, { type: 'ride', anchor: [0, 1.0, 0], of: 'cabin', reach: 1.6 }],
    build(r) {
      const { rise, storey } = r.parameters, names = String(r.parameters.names).split(',').map(s => s.trim()).filter(Boolean), W = 2.2, D = 2.2, g = new THREE.Group(), cabin = new THREE.Group();
      const steel = mat('#9aa3a8', 0.35, 0.8), dark = mat('#26292c', 0.6, 0.3), panel = mat('#d9d4c9', 0.6), glow = new THREE.MeshStandardMaterial({ color: 0xf2e9d3, emissive: 0xffe8bd, emissiveIntensity: 1.3 }), conc = mat('#8b8e90', 0.9);
      box(W, 0.1, D, dark, 0, -0.05, 0, cabin); box(W, 0.08, D, panel, 0, 2.3, 0, cabin); box(W - 0.4, 0.03, D - 0.4, glow, 0, 2.25, 0, cabin); box(0.06, 2.3, D, panel, -W / 2, 1.15, 0, cabin); box(0.06, 2.3, D, panel, W / 2, 1.15, 0, cabin); box(W, 2.3, 0.06, panel, 0, 1.15, -D / 2, cabin); box(0.04, 0.9, 0.02, steel, 0.85, 1.0, -D / 2 + 0.04, cabin); box(0.03, 0.03, D, steel, -W / 2 + 0.04, 1.0, 0, cabin); box(0.03, 0.03, D, steel, W / 2 - 0.04, 1.0, 0, cabin);
      const cl = new THREE.PointLight(0xffe8bd, 7, 5, 1.6); cl.position.set(0, 2.0, 0); cabin.add(cl); g.add(cabin);
      // shaft panels on both storeys and a landing door at each stop (two leaves that part)
      const stops = [0, rise], doors = [];
      stops.forEach((sy, i) => {
        const dh = 2.15, dw = 1.4, grp = new THREE.Group(); grp.position.set(0, sy, D / 2 + 0.04);
        const left = box(dw / 2, dh, 0.05, steel, -dw / 4, dh / 2, 0, grp), right = box(dw / 2, dh, 0.05, steel, dw / 4, dh / 2, 0, grp); g.add(grp);
        box(W + 0.5, storey - dh, 0.12, conc, 0, sy + dh + (storey - dh) / 2, D / 2 + 0.04, g); box((W + 0.5 - dw) / 2, dh, 0.12, conc, -(dw / 2 + (W + 0.5 - dw) / 4), sy + dh / 2, D / 2 + 0.04, g); box((W + 0.5 - dw) / 2, dh, 0.12, conc, dw / 2 + (W + 0.5 - dw) / 4, sy + dh / 2, D / 2 + 0.04, g);
        box(0.12, storey, D + 0.2, conc, -W / 2 - 0.12, sy + storey / 2, 0, g); box(0.12, storey, D + 0.2, conc, W / 2 + 0.12, sy + storey / 2, 0, g); box(W + 0.5, storey, 0.12, conc, 0, sy + storey / 2, -D / 2 - 0.1, g);
        const lamp = box(0.08, 0.08, 0.03, new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0xffb050, emissiveIntensity: 1.8 }), 0.9, 1.25, D / 2 + 0.12, g); void lamp;
        doors.push({ stop: i, left, right, w: dw });
      });
      const rt = { object: g, parts: { cabin }, moving: false, dispose: free(g) };
      rt.lift = new Lift({ cabin, doors, stops, names });
      rt.colliders = () => {
        const L = rt.lift, out = [];
        stops.forEach((sy, i) => { if (!(L.doorsOpen(i) || (L.phase === 'idle' && L.cur === i && L.door[i] > 0.5))) out.push({ c: [0, sy + 1.1, D / 2 + 0.04], h: [0.75, 1.1, 0.06] }); });
        const rest = L.phase === 'idle'; if (rest) out.push({ c: [0, L.y - 0.06, 0], h: [W / 2, 0.06, D / 2] }, { c: [-W / 2, L.y + 1.15, 0], h: [0.05, 1.15, D / 2] }, { c: [W / 2, L.y + 1.15, 0], h: [0.05, 1.15, D / 2] }, { c: [0, L.y + 1.15, -D / 2], h: [W / 2, 1.15, 0.05] });
        stops.forEach(sy => out.push({ c: [-W / 2 - 0.12, sy + storey / 2, 0], h: [0.07, storey / 2, D / 2 + 0.1] }, { c: [W / 2 + 0.12, sy + storey / 2, 0], h: [0.07, storey / 2, D / 2 + 0.1] }, { c: [0, sy + storey / 2, -D / 2 - 0.1], h: [(W + 0.5) / 2, storey / 2, 0.07] }));
        return toWorld(g, out);
      };
      return rt;
    },
  });
  // ---- dressing: floor lamp, rug, coffee table, plant, bookshelf, framed print. Decorative pieces (collider only where you could trip on them); all can be moved with T
  const deco = (id, label, build, cols, extra = {}) => E.register(id, { label, category: cat, components: ['model', 'collider', 'interaction'], schema: [field('color', 'color', { default: extra.color || '#8a6f4e', label: 'Colour' })], affordances: () => [{ type: 'move', anchor: [0, 0.4, 0], reach: 2.2 }],
    build(r) { const g = new THREE.Group(); build(g, r.parameters.color); return { object: g, colliders: () => cols ? toWorld(g, cols) : [], dispose: free(g) }; } });
  deco('home.lamp', 'Floor lamp', (g, c) => { const m = mat('#222427', 0.5, 0.4), sh = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb866, emissiveIntensity: 1.5, roughness: 0.8 }); box(0.32, 0.04, 0.32, m, 0, 0.02, 0, g); box(0.04, 1.45, 0.04, m, 0, 0.75, 0, g); box(0.34, 0.3, 0.34, sh, 0, 1.6, 0, g); void c; }, [{ c: [0, 0.8, 0], h: [0.17, 0.8, 0.17] }]);
  deco('home.rug', 'Rug', (g, c) => { const a = mat(c, 0.95), b = mat('#e8dfcf', 0.95); box(2.8, 0.025, 1.9, a, 0, 0.0125, 0, g); box(2.5, 0.03, 1.6, b, 0, 0.0135, 0, g); box(2.2, 0.035, 1.3, a, 0, 0.0145, 0, g); }, null, { color: '#3c4f66' });
  deco('home.table', 'Coffee table', (g, c) => { const w = mat(c, 0.55), l = mat('#1c1c1e', 0.5); box(1.1, 0.05, 0.6, w, 0, 0.42, 0, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, 0.4, 0.05, l, sx * 0.5, 0.2, sz * 0.25, g); box(0.18, 0.1, 0.12, mat('#d8d2c4', 0.8), -0.25, 0.5, 0.05, g); const cup = mat('#e9e4da', 0.6); box(0.07, 0.08, 0.07, cup, 0.3, 0.49, -0.1, g); }, [{ c: [0, 0.22, 0], h: [0.56, 0.22, 0.31] }]);
  deco('home.plant', 'Plant', (g) => { box(0.34, 0.34, 0.34, mat('#9a5b3c', 0.8), 0, 0.17, 0, g); const lf = mat('#3f7a4a', 0.8); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, m = box(0.14, 0.7 + (i % 3) * 0.12, 0.05, lf, Math.sin(a) * 0.16, 0.7, Math.cos(a) * 0.16, g); m.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); } }, [{ c: [0, 0.4, 0], h: [0.2, 0.4, 0.2] }]);
  deco('home.shelf', 'Bookshelf', (g, c) => { const w = mat(c, 0.7); box(1.2, 1.9, 0.34, w, 0, 0.95, 0, g); const cols = ['#a33b2f', '#2d5f8a', '#d0a43a', '#3f7a57', '#7b5aa0', '#e8e0d0']; for (let r = 0; r < 4; r++) { box(1.1, 0.03, 0.32, mat('#2a2018', 0.8), 0, 0.3 + r * 0.45, 0.01, g); for (let i = 0; i < 9; i++) box(0.07 + (i % 3) * 0.02, 0.28 + (i % 4) * 0.03, 0.22, mat(cols[(i + r) % 6], 0.8), -0.48 + i * 0.12, 0.46 + r * 0.45, 0.03, g); } }, [{ c: [0, 0.95, 0], h: [0.6, 0.95, 0.17] }], { color: '#5a4332' });
  deco('home.print', 'Framed print', (g, c) => { box(0.9, 0.62, 0.04, mat('#17181a', 0.5), 0, 1.5, 0, g); box(0.78, 0.5, 0.045, mat(c, 0.9), 0, 1.5, 0.003, g); box(0.5, 0.18, 0.05, mat('#f0e6d2', 0.9), 0, 1.45, 0.006, g); }, null, { color: '#c0623b' });
}
export const HOME_ITEMS = [['home.bed', 'Bed', 'Home', {}], ['home.tv', 'Television', 'Home', {}], ['home.wardrobe', 'Wardrobe', 'Home', {}], ['home.sofa', 'Sofa', 'Home', {}], ['home.console', 'Games console', 'Home', {}], ['home.lamp', 'Floor lamp', 'Home', {}], ['home.rug', 'Rug', 'Home', {}], ['home.table', 'Coffee table', 'Home', {}], ['home.plant', 'Plant', 'Home', {}], ['home.shelf', 'Bookshelf', 'Home', {}], ['home.print', 'Framed print', 'Home', {}], ['home.shutter', 'Garage shutter', 'Home', {}], ['home.lift', 'Lift (two stops)', 'Home', {}]];
