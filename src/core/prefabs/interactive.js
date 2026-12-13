// Interactive prefabs: a door, a chair, a drink and a parcel. They contain NO behaviour. Each one is geometry + a declared `affordances(rec)` list;
// src/core/interact.js executes those for any actor. To add a new interactive object, write geometry and list what it permits.
// Origin of each is on the floor (like prim.*). `state` holds only the AUTHORED starting state (door open?, drink full?), never runtime state.
import * as THREE from 'three';
import { field } from '../schema.js';
import { PRODUCTS, FUEL_TYPES } from '../economy.js';

const mat = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const box = (w, h, d, material, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };

export function registerInteractive(E, { toWorld }) {
  // ---- door: a leaf on a hinge. Collider follows the leaf; it is off while the leaf swings.
  E.register('interact.door', {
    label: 'Door', category: 'Interactive', components: ['model', 'collider', 'interaction'],
    schema: [field('width', 'number', { min: 0.6, max: 2.4, step: 0.05, default: 1.0 }), field('height', 'number', { min: 1.6, max: 3.2, step: 0.05, default: 2.1 }),
      field('color', 'color', { default: '#8a6a4b', label: 'Colour' }), field('glass', 'bool', { default: false, label: 'Glass panel' }), field('angle', 'number', { min: 30, max: 120, step: 5, default: 100, label: 'Opens to (deg)' })],
    validateState: s => ({ open: !!s.open }), initState: () => ({ open: false }),
    affordances: r => [{ type: 'open', anchor: [0, r.parameters.height / 2, 0], reach: 1.9, part: 'leaf', angle: r.parameters.angle }],
    build(r, ctx) {
      const { width: w, height: h, color } = r.parameters, g = new THREE.Group(), leaf = new THREE.Group(), m = mat(color, 0.6), geos = [];
      leaf.position.set(-w / 2, 0, 0); const knob = box(0.07, 0.07, 0.14, mat('#c8b27a', 0.3, 0.8), w - 0.1, h * 0.48, 0), glass = !!r.parameters.glass;
      // a glass door: wooden frame and kick plate around one pane (breakable, glass.js); the pane is the leaf's own instanced mesh so it swings with the door
      const pane = glass ? { x0: 0.14, x1: w - 0.14, y0: 0.62, y1: h - 0.14 } : null, gm = glass && ctx.app.flMats ? ctx.app.flMats.glass : glass ? mat('#9fc7d8', 0.1) : null; let panes = null, gIm = null;
      if (glass) {
        leaf.add(box(0.14, h, 0.06, m, 0.07, h / 2, 0), box(0.14, h, 0.06, m, w - 0.07, h / 2, 0), box(w, 0.62, 0.06, m, w / 2, 0.31, 0), box(w, 0.14, 0.06, m, w / 2, h - 0.07, 0), knob);
        gIm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), gm, 1); const pw = pane.x1 - pane.x0, ph = pane.y1 - pane.y0; gIm.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3((pane.x0 + pane.x1) / 2, (pane.y0 + pane.y1) / 2, 0), new THREE.Quaternion(), new THREE.Vector3(pw, ph, 0.03))); gIm.name = 'boxes:glass'; leaf.add(gIm);
        panes = [{ id: ctx.app.glass ? ctx.app.glass.nextId++ : 1, mat: 'glass', mesh: gIm, slot: 0, c: [(pane.x0 + pane.x1) / 2, (pane.y0 + pane.y1) / 2, 0], h: [pw / 2, ph / 2, 0.015], solid: false }];
      } else { const slab = box(w, h, 0.06, m, w / 2, h / 2, 0); leaf.add(slab, knob); }
      const frame = mat('#6e5a45', 0.8), jambs = [box(0.08, h + 0.08, 0.14, frame, -w / 2 - 0.04, (h + 0.08) / 2, 0), box(0.08, h + 0.08, 0.14, frame, w / 2 + 0.04, (h + 0.08) / 2, 0), box(w + 0.16, 0.08, 0.14, frame, 0, h + 0.04, 0)];
      g.add(leaf, ...jambs); g.traverse(o => { if (o.geometry) geos.push(o.geometry); });
      const rt = { object: g, parts: { leaf }, moving: false, dispose: () => { if (panes && ctx.app.glass) ctx.app.glass.unregister(leaf); geos.forEach(x => x.dispose()); m.dispose(); frame.dispose(); } };
      // a glass door blocks everywhere except through its pane once the pane is broken: the collider is the frame and kick plate, plus the pane while it is whole
      const cols = () => !glass ? [{ c: [w / 2, h / 2, 0], h: [w / 2, h / 2, 0.04] }] : [{ c: [0.07, h / 2, 0], h: [0.07, h / 2, 0.04] }, { c: [w - 0.07, h / 2, 0], h: [0.07, h / 2, 0.04] }, { c: [w / 2, 0.31, 0], h: [w / 2, 0.31, 0.04] }, { c: [w / 2, h - 0.07, 0], h: [w / 2, 0.07, 0.04] }, ...(rt.glassBroken ? [] : [{ c: [(pane.x0 + pane.x1) / 2, (pane.y0 + pane.y1) / 2, 0], h: [(pane.x1 - pane.x0) / 2, (pane.y1 - pane.y0) / 2, 0.02] }])];
      rt.colliders = () => { if (rt.moving || (r.components.collider && r.components.collider.type === 'none')) return []; leaf.updateWorldMatrix(true, false); return toWorld(leaf, cols()); };   // the leaf's world matrix is brought up to date here: the swing ends inside a fixed step, before the next render would do it
      if (panes && ctx.app.glass) { const src = ctx.app.glass.register(leaf, panes); if (src) src.onBreak = () => { rt.glassBroken = true; ctx.app.refreshColliders && ctx.app.refreshColliders(); }; }
      return rt;
    },
  });
  // ---- chair: seat anchor, facing and exit point are data
  E.register('interact.chair', {
    label: 'Chair', category: 'Interactive', components: ['model', 'collider', 'interaction'],
    schema: [field('color', 'color', { default: '#4f6d8a', label: 'Colour' }), field('seatHeight', 'number', { min: 0.3, max: 0.7, step: 0.01, default: 0.45, label: 'Seat height' })],
    affordances: r => [{ type: 'sit', anchor: [0, r.parameters.seatHeight, 0], reach: 1.4, facing: 0, exit: [0, 0, 0.85] }],
    build(r, ctx) {
      const s = r.parameters.seatHeight, m = mat(r.parameters.color, 0.75), g = new THREE.Group(), legs = mat('#2b2b2e', 0.5, 0.6);
      g.add(box(0.46, 0.06, 0.46, m, 0, s, 0), box(0.46, 0.5, 0.05, m, 0, s + 0.3, -0.21)); for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) g.add(box(0.04, s, 0.04, legs, x, s / 2, z));
      g.traverse(o => { o.castShadow = true; });
      return { object: g, colliders: () => toWorld(g, [{ c: [0, s, 0], h: [0.23, 0.03, 0.23] }, { c: [0, s + 0.3, -0.21], h: [0.23, 0.25, 0.025] }]), dispose: () => { m.dispose(); legs.dispose(); } };
    },
  });
  // ---- drink: carry (one hand, stays level, light) + consume (only while held)
  E.register('interact.drink', {
    label: 'Drink', category: 'Interactive', components: ['model', 'interaction'],
    schema: [field('color', 'color', { default: '#c0392b', label: 'Liquid' })],
    validateState: s => ({ left: Math.min(1, Math.max(0, +s.left)) }), initState: () => ({ left: 1 }),
    affordances: () => [{ type: 'carry', anchor: [0, 0.06, 0], reach: 1.5, profile: { mass: 0.4, hands: 1, upright: true, fragile: true, height: 0.06 } }, { type: 'consume', anchor: [0, 0.06, 0], reach: 99, sips: 3 }],
    build(r) {
      const g = new THREE.Group(), cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.12, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: 0.5, side: THREE.DoubleSide }));
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.034, 0.1, 16), mat(r.parameters.color, 0.3)); cup.position.y = liq.position.y = 0.06; g.add(cup, liq); g.traverse(o => { o.castShadow = true; });
      return { object: g, colliders: () => [], setLevel: v => { liq.scale.y = Math.max(0.001, v); liq.position.y = 0.01 + 0.05 * v; liq.visible = v > 0.01; }, dispose: () => { cup.geometry.dispose(); liq.geometry.dispose(); liq.material.dispose(); cup.material.dispose(); } };
    },
  });
  // ---- parcel: carry (two hands, heavy enough to slow you)
  E.register('interact.parcel', {
    label: 'Parcel', category: 'Interactive', components: ['model', 'interaction'],
    schema: [field('color', 'color', { default: '#b08a5a', label: 'Colour' }), field('mass', 'number', { min: 0.5, max: 20, step: 0.5, default: 4, label: 'Mass (kg)' })],
    affordances: r => [{ type: 'carry', anchor: [0, 0.14, 0], reach: 1.6, profile: { mass: r.parameters.mass, hands: 2, upright: false, fragile: false, height: 0.14 } }],
    build(r) {
      const m = mat(r.parameters.color, 0.85), t = mat('#e9dfc8', 0.9), g = new THREE.Group(); g.add(box(0.42, 0.26, 0.32, m, 0, 0.13, 0), box(0.43, 0.02, 0.06, t, 0, 0.13, 0), box(0.06, 0.02, 0.33, t, 0, 0.265, 0)); g.traverse(o => { o.castShadow = true; });
      return { object: g, colliders: () => [], dispose: () => { m.dispose(); t.dispose(); g.traverse(o => o.geometry && o.geometry.dispose()); } };
    },
  });

  // ---- product: any item from the shared catalogue (economy.js PRODUCTS). One prefab for cans, bottles, apples and packets; price, sips and the used-up form come from the data.
  // carry (one hand), consume (sip or bite; the Item in app.economy is the authority on contents and ownership). When used up it stays in your hand as the empty form.
  E.register('interact.product', {
    label: 'Product', category: 'Interactive', components: ['model', 'interaction'],
    schema: [field('product', 'enum', { options: Object.keys(PRODUCTS), default: 'cola', label: 'Product' })],
    validateState: s => ({ left: Math.min(1, Math.max(0, +s.left)), paid: !!s.paid }), initState: () => ({ left: 1, paid: true }),
    affordances: r => { const d = PRODUCTS[r.parameters.product] || PRODUCTS.cola; return [{ type: 'carry', anchor: [0, d.size[1] / 2, 0], reach: 1.5, profile: { mass: d.mass, hands: d.hands, upright: true, fragile: false, height: d.size[1] / 2, out: 0.3 } }, { type: 'consume', anchor: [0, d.size[1] / 2, 0], reach: 99, sips: d.sips, verb: d.eat ? 'Eat' : 'Drink' }]; },
    build(r) {
      const d = PRODUCTS[r.parameters.product] || PRODUCTS.cola, g = new THREE.Group(), col = new THREE.Color(d.color), parts = [], own = [];
      const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); parts.push(o); own.push(geo, m); return o; };
      const [rad, h] = d.size; let body, fill = null;
      if (d.kind === 'can') { body = add(new THREE.CylinderGeometry(rad / 2, rad / 2, h, 20), new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.75 }), 0, h / 2); add(new THREE.CylinderGeometry(rad / 2 - 0.004, rad / 2 - 0.004, 0.006, 20), mat('#c9ccd0', 0.25, 0.9), 0, h + 0.002); add(new THREE.CylinderGeometry(rad / 2 + 0.001, rad / 2 + 0.001, h * 0.28, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: 0.4, side: THREE.DoubleSide }), 0, h * 0.5); }
      else if (d.kind === 'bottle') { body = add(new THREE.CylinderGeometry(rad / 2, rad / 2, h * 0.7, 18), new THREE.MeshStandardMaterial({ color: col, roughness: 0.1, transparent: true, opacity: 0.62 }), 0, h * 0.35); add(new THREE.CylinderGeometry(rad * 0.2, rad / 2, h * 0.2, 18), body.material, 0, h * 0.8); add(new THREE.CylinderGeometry(rad * 0.22, rad * 0.22, h * 0.1, 14), mat('#2a6fb0', 0.5), 0, h * 0.95); fill = body; }
      else if (d.kind === 'apple') { body = add(new THREE.SphereGeometry(rad / 2, 18, 14), new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }), 0, rad / 2); add(new THREE.CylinderGeometry(0.004, 0.004, 0.025, 6), mat('#4a3a22', 0.9), 0, rad + 0.006); }
      else { body = add(new THREE.BoxGeometry(rad, h, 0.045), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.4 }), 0, h / 2); add(new THREE.BoxGeometry(rad * 0.7, h * 0.35, 0.047), mat('#f4efe6', 0.6), 0, h * 0.5); }
      const baseCol = col.clone();
      return { object: g, colliders: () => [], dispose: () => { own.forEach(x => x.dispose && x.dispose()); },
        // contents: bottles drain, everything else keeps its shape until empty, then shows its used-up form (crushed can, apple core, flat packet)
        setLevel: v => { const empty = v <= 0.001; if (d.kind === 'bottle') { fill.material.opacity = 0.2 + 0.42 * v; }
          g.scale.set(empty && d.kind === 'can' ? 1.05 : 1, empty ? (d.kind === 'can' ? 0.82 : d.kind === 'packet' ? 0.55 : d.kind === 'apple' ? 0.55 : 1) : (d.kind === 'apple' ? 0.55 + 0.45 * v : 1), empty && d.kind === 'can' ? 1.05 : 1);
          if (d.kind === 'can') body.material.color.copy(empty ? new THREE.Color('#8a8d90') : baseCol); } };
    },
  });

  // ---- fuel pump: a pump body with a nozzle on its hook and a hose. The `refuel` affordance (interactx.js) pulls the hose to the nearest parked car's fuel inlet while fuel flows.
  E.register('interact.pump', {
    label: 'Fuel pump', category: 'Interactive', components: ['model', 'collider', 'interaction'],
    schema: [field('fuel', 'enum', { options: Object.keys(FUEL_TYPES), default: 'petrol', label: 'Fuel' }), field('price', 'number', { min: 1, max: 80, step: 0.1, default: 23.5, label: 'Price per litre' })],
    affordances: r => [{ type: 'refuel', anchor: [0, 1.0, 0.7], reach: 2.6, fuel: r.parameters.fuel, price: r.parameters.price, hook: [0.36, 1.15, 0.12] }],
    build(r, ctx) {
      const g = new THREE.Group(), body = mat('#d9d9d6', 0.45, 0.35), dark = mat('#1d2024', 0.5, 0.4), accent = mat(r.parameters.fuel === 'diesel' ? '#2f6b3a' : '#c0392b', 0.4), glow = new THREE.MeshStandardMaterial({ color: '#10161a', emissive: '#7fd6b0', emissiveIntensity: 0.55, roughness: 0.3 });
      g.add(box(0.62, 1.5, 0.42, body, 0, 0.75, 0), box(0.66, 0.16, 0.46, dark, 0, 1.58, 0), box(0.5, 0.2, 0.02, accent, 0, 1.3, 0.215), box(0.34, 0.16, 0.02, glow, 0, 1.08, 0.215), box(0.74, 0.12, 0.54, dark, 0, 0.06, 0));
      const nozzle = new THREE.Group(); nozzle.add(box(0.05, 0.16, 0.05, dark, 0, 0, 0), box(0.03, 0.03, 0.14, accent, 0, -0.06, 0.07)); nozzle.position.set(0.36, 1.15, 0.12); g.add(nozzle);
      const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), dark); hose.visible = false; hose.castShadow = true; g.add(hose);
      g.traverse(o => { o.castShadow = true; });
      const rt = { object: g, parts: { nozzle, hose }, moving: false, dispose: () => { [body, dark, accent, glow].forEach(m => m.dispose()); hose.geometry.dispose(); g.traverse(o => o.geometry && o.geometry.dispose()); } };
      rt.colliders = () => toWorld(g, [{ c: [0, 0.8, 0], h: [0.36, 0.8, 0.25] }]); return rt;
    },
  });
}
