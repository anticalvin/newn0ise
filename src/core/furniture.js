// Furniture catalog: generated in code (n0ise original work, no third-party files), at real-world sizes in metres. Y up, pivot at the centre of the base, the FRONT faces +z
// (a chair's seat faces +z, a wardrobe's doors face +z), so yaw 0 puts the back toward -z. `mount:'wall'` items hang on a wall at `elev` metres. Generators build from shared geometry
// and materials, so a hundred chairs cost almost nothing. Colliders come from the real geometry (meshcol.js): you can walk under the table and through the doorway.
import * as THREE from 'three';

const W = 0x8a6a48, DW = 0x4a3626, FAB = 0x6f7378, FAB2 = 0x394a5c, WH = 0xe8e6e1, MET = 0x9aa0a6, BLK = 0x1d1f22, CER = 0xf2f1ee, LEAF = 0x4f7a3d, SHEET = 0xd9d6cf, GLASSC = 0x9ec4d0;
// [id, name, size [w,h,d], tags, build(P) ] P(kind, w, h, d, x, y0, z, mat) adds a part: 'b' box (w,h,d), 'c' cylinder (r=w, h, segments=d||16), y0 is the BOTTOM of the part.
const legs = (P, w, d, h, t, m, x0 = 0, z0 = 0) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) P('b', t, h, t, x0 + sx * (w / 2 - t / 2), 0, z0 + sz * (d / 2 - t / 2), m); };
export const FURNITURE = [
  ['furniture.chair', 'Dining chair', [0.45, 0.92, 0.5], ['chair', 'seat', 'dining', 'kitchen'], P => { legs(P, 0.45, 0.45, 0.45, 0.04, W, 0, 0.02); P('b', 0.45, 0.04, 0.45, 0, 0.45, 0.02, W); P('b', 0.45, 0.4, 0.035, 0, 0.52, -0.2, W); }],
  ['furniture.stool', 'Bar stool', [0.36, 0.66, 0.36], ['stool', 'seat', 'bar', 'kitchen'], P => { P('c', 0.17, 0.04, 20, 0, 0.62, 0, W); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P('b', 0.03, 0.62, 0.03, x * 0.12, 0, z * 0.12, MET); P('c', 0.14, 0.015, 16, 0, 0.25, 0, MET); }],
  ['furniture.armchair', 'Armchair', [0.82, 0.86, 0.85], ['armchair', 'seat', 'living'], P => { P('b', 0.82, 0.2, 0.85, 0, 0.1, 0, FAB); P('b', 0.6, 0.15, 0.62, 0, 0.3, 0.08, FAB2); P('b', 0.82, 0.5, 0.18, 0, 0.3, -0.335, FAB); for (const s of [-1, 1]) P('b', 0.15, 0.3, 0.85, s * 0.335, 0.3, 0, FAB); legs(P, 0.74, 0.77, 0.1, 0.05, DW); }],
  ['furniture.sofa', 'Sofa (3 seat)', [2.1, 0.85, 0.95], ['sofa', 'couch', 'seat', 'living'], P => { P('b', 2.1, 0.22, 0.95, 0, 0.1, 0, FAB); for (const s of [-1, 0, 1]) P('b', 0.62, 0.15, 0.7, s * 0.64, 0.32, 0.1, FAB2); P('b', 2.1, 0.5, 0.2, 0, 0.32, -0.375, FAB); for (const s of [-1, 1]) P('b', 0.18, 0.3, 0.95, s * 0.96, 0.32, 0, FAB); legs(P, 2.0, 0.85, 0.1, 0.05, DW); }],
  ['furniture.sofa.two', 'Sofa (2 seat)', [1.5, 0.85, 0.9], ['sofa', 'couch', 'loveseat', 'seat', 'living'], P => { P('b', 1.5, 0.22, 0.9, 0, 0.1, 0, FAB); for (const s of [-1, 1]) P('b', 0.62, 0.15, 0.68, s * 0.34, 0.32, 0.1, FAB2); P('b', 1.5, 0.5, 0.2, 0, 0.32, -0.35, FAB); for (const s of [-1, 1]) P('b', 0.16, 0.3, 0.9, s * 0.67, 0.32, 0, FAB); legs(P, 1.4, 0.8, 0.1, 0.05, DW); }],
  ['furniture.table', 'Dining table', [1.6, 0.76, 0.9], ['table', 'dining', 'kitchen'], P => { P('b', 1.6, 0.04, 0.9, 0, 0.72, 0, W); legs(P, 1.5, 0.8, 0.72, 0.07, DW); }],
  ['furniture.table.round', 'Round table', [0.9, 0.75, 0.9], ['table', 'round', 'dining', 'cafe'], P => { P('c', 0.45, 0.035, 28, 0, 0.715, 0, W); P('c', 0.05, 0.7, 12, 0, 0.02, 0, DW); P('c', 0.25, 0.03, 20, 0, 0, 0, DW); }],
  ['furniture.coffeetable', 'Coffee table', [1.0, 0.42, 0.55], ['coffeetable', 'coffee', 'living', 'table'], P => { P('b', 1.0, 0.04, 0.55, 0, 0.38, 0, W); legs(P, 0.94, 0.5, 0.38, 0.05, DW); }],
  ['furniture.sidetable', 'Side table', [0.45, 0.52, 0.45], ['coffeetable', 'sidetable', 'nightstand', 'table'], P => { P('b', 0.45, 0.03, 0.45, 0, 0.49, 0, W); legs(P, 0.41, 0.41, 0.49, 0.04, DW); P('b', 0.4, 0.03, 0.4, 0, 0.18, 0, W); }],
  ['furniture.desk', 'Desk', [1.4, 0.75, 0.7], ['desk', 'office', 'study', 'table'], P => { P('b', 1.4, 0.04, 0.7, 0, 0.71, 0, W); P('b', 0.04, 0.71, 0.66, -0.68, 0, 0, DW); P('b', 0.42, 0.65, 0.62, 0.48, 0.05, 0, DW); P('b', 1.3, 0.3, 0.02, -0.05, 0.4, -0.3, DW); }],
  ['furniture.bed', 'Double bed', [1.6, 0.95, 2.05], ['bed', 'bedroom', 'double'], P => { P('b', 1.6, 0.25, 2.05, 0, 0.1, 0, DW); P('b', 1.5, 0.22, 1.95, 0, 0.35, 0.02, SHEET); P('b', 1.6, 0.85, 0.06, 0, 0.1, -1.0, DW); for (const s of [-1, 1]) P('b', 0.62, 0.12, 0.38, s * 0.38, 0.57, -0.75, WH); legs(P, 1.56, 2.0, 0.1, 0.06, DW); }],
  ['furniture.bed.single', 'Single bed', [0.95, 0.9, 2.0], ['bed', 'bedroom', 'single'], P => { P('b', 0.95, 0.25, 2.0, 0, 0.1, 0, DW); P('b', 0.88, 0.2, 1.92, 0, 0.35, 0.02, SHEET); P('b', 0.95, 0.8, 0.06, 0, 0.1, -0.97, DW); P('b', 0.55, 0.12, 0.36, 0, 0.55, -0.72, WH); legs(P, 0.9, 1.95, 0.1, 0.05, DW); }],
  ['furniture.wardrobe', 'Wardrobe', [1.2, 2.0, 0.6], ['wardrobe', 'closet', 'bedroom', 'storage'], P => { P('b', 1.2, 2.0, 0.6, 0, 0, 0, W); P('b', 0.012, 1.9, 0.02, 0, 0.05, 0.305, DW); P('b', 0.03, 0.2, 0.02, -0.07, 0.9, 0.31, MET); P('b', 0.03, 0.2, 0.02, 0.07, 0.9, 0.31, MET); }],
  ['furniture.bookshelf', 'Bookshelf', [0.8, 1.8, 0.3], ['bookshelf', 'bookcase', 'storage', 'study'], P => { for (const s of [-1, 1]) P('b', 0.03, 1.8, 0.3, s * 0.385, 0, 0, W); P('b', 0.74, 1.74, 0.012, 0, 0.03, -0.144, DW); for (let i = 0; i < 6; i++) P('b', 0.74, 0.03, 0.29, 0, 0 + i * 0.35, 0, W); P('b', 0.74, 0.03, 0.29, 0, 1.77, 0, W); }],
  ['furniture.dresser', 'Dresser', [1.2, 0.85, 0.5], ['dresser', 'drawers', 'bedroom', 'storage', 'cabinet'], P => { P('b', 1.2, 0.8, 0.5, 0, 0.05, 0, W); for (const y of [0.1, 0.33, 0.56]) P('b', 1.1, 0.19, 0.02, 0, y + 0.05, 0.255, DW); for (const s of [-1, 1]) P('b', 0.06, 0.05, 0.06, s * 0.54, 0, 0.21, DW), P('b', 0.06, 0.05, 0.06, s * 0.54, 0, -0.21, DW); }],
  ['furniture.tvstand', 'TV stand', [1.4, 0.5, 0.4], ['tvstand', 'living', 'storage'], P => { P('b', 1.4, 0.03, 0.4, 0, 0.47, 0, DW); P('b', 1.4, 0.03, 0.4, 0, 0.1, 0, DW); for (const s of [-1, 0, 1]) P('b', 0.03, 0.47, 0.4, s * 0.685, 0, 0, DW); P('b', 1.4, 0.45, 0.012, 0, 0.03, -0.194, DW); }],
  ['furniture.tv', 'Flat TV', [1.1, 0.7, 0.2], ['tv', 'television', 'living', 'electronics'], P => { P('b', 1.1, 0.63, 0.04, 0, 0.07, 0, BLK); P('b', 0.04, 0.06, 0.1, 0, 0.03, 0, BLK); P('b', 0.3, 0.02, 0.2, 0, 0, 0, BLK); }],
  ['furniture.kitchen.counter', 'Kitchen counter', [0.6, 0.9, 0.6], ['counter', 'kitchen'], P => { P('b', 0.6, 0.86, 0.58, 0, 0.04, -0.01, WH); P('b', 0.62, 0.04, 0.62, 0, 0.86, 0, DW); P('b', 0.58, 0.04, 0.02, 0, 0.0, 0.3, BLK); P('b', 0.4, 0.02, 0.02, 0, 0.7, 0.3, MET); }],
  ['furniture.kitchen.sink', 'Kitchen sink unit', [1.2, 0.9, 0.6], ['counter', 'kitchen', 'sink'], P => { P('b', 1.2, 0.86, 0.58, 0, 0.04, -0.01, WH); P('b', 1.22, 0.04, 0.62, 0, 0.86, 0, DW); P('b', 0.04, 0.2, 0.04, 0.3, 0.9, -0.2, MET); P('b', 0.04, 0.02, 0.14, 0.3, 1.08, -0.14, MET); }],
  ['furniture.kitchen.stove', 'Stove', [0.6, 0.9, 0.6], ['counter', 'kitchen', 'stove', 'oven', 'cooker'], P => { P('b', 0.6, 0.9, 0.6, 0, 0, 0, MET); P('b', 0.5, 0.45, 0.02, 0, 0.15, 0.305, BLK); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P('c', 0.09, 0.012, 16, x * 0.14, 0.9, z * 0.14, BLK); }],
  ['furniture.kitchen.fridge', 'Fridge', [0.7, 1.8, 0.7], ['fridge', 'refrigerator', 'kitchen'], P => { P('b', 0.7, 1.8, 0.68, 0, 0, -0.01, WH); P('b', 0.02, 0.5, 0.03, 0.28, 1.1, 0.34, MET); P('b', 0.02, 0.9, 0.03, 0.28, 0.1, 0.34, MET); P('b', 0.68, 0.015, 0.02, 0, 0.78, 0.335, MET); }],
  ['furniture.bath.toilet', 'Toilet', [0.4, 0.78, 0.7], ['toilet', 'bathroom'], P => { P('b', 0.38, 0.3, 0.2, 0, 0.35, -0.25, CER); P('c', 0.19, 0.38, 16, 0, 0.0, 0.1, CER); P('b', 0.36, 0.05, 0.4, 0, 0.38, 0.08, CER); P('b', 0.4, 0.4, 0.14, 0, 0.0, -0.28, CER); }],
  ['furniture.bath.tub', 'Bathtub', [1.7, 0.55, 0.75], ['bath', 'bathroom', 'tub'], P => { P('b', 1.7, 0.1, 0.75, 0, 0.0, 0, CER); P('b', 1.7, 0.5, 0.07, 0, 0.0, -0.34, CER); P('b', 1.7, 0.5, 0.07, 0, 0.0, 0.34, CER); for (const s of [-1, 1]) P('b', 0.07, 0.5, 0.75, s * 0.815, 0, 0, CER); P('b', 0.04, 0.2, 0.04, 0.7, 0.55, -0.3, MET); }],
  ['furniture.bath.sink', 'Bathroom sink', [0.55, 0.85, 0.45], ['bathroom', 'sink', 'counter'], P => { P('c', 0.07, 0.7, 12, 0, 0.0, -0.05, CER); P('b', 0.55, 0.15, 0.45, 0, 0.7, 0, CER); P('b', 0.03, 0.12, 0.03, 0, 0.85, -0.17, MET); }],
  ['furniture.lamp.floor', 'Floor lamp', [0.35, 1.6, 0.35], ['lamp', 'lamp.floor', 'light', 'living'], P => { P('c', 0.14, 0.03, 16, 0, 0, 0, BLK); P('c', 0.012, 1.3, 8, 0, 0.03, 0, BLK); P('c', 0.17, 0.27, 20, 0, 1.33, 0, SHEET); }],
  ['furniture.lamp.table', 'Table lamp', [0.25, 0.5, 0.25], ['lamp', 'light', 'bedroom'], P => { P('c', 0.07, 0.03, 16, 0, 0, 0, BLK); P('c', 0.015, 0.22, 8, 0, 0.03, 0, BLK); P('c', 0.12, 0.25, 20, 0, 0.25, 0, SHEET); }],
  ['furniture.rug', 'Rug', [2.0, 0.02, 3.0], ['rug', 'carpet', 'floor', 'living'], P => { P('b', 2.0, 0.02, 3.0, 0, 0, 0, FAB2); P('b', 1.8, 0.022, 2.8, 0, 0, 0, FAB); }, { noCollide: true }],
  ['furniture.plant', 'Potted plant', [0.45, 1.1, 0.45], ['plant', 'potted', 'decor'], P => { P('c', 0.18, 0.3, 16, 0, 0, 0, 0x8a4f3a); P('c', 0.04, 0.4, 8, 0, 0.3, 0, DW); P('c', 0.22, 0.4, 12, 0, 0.62, 0, LEAF); P('c', 0.14, 0.3, 12, 0, 0.9, 0, LEAF); }],
  ['furniture.door', 'Interior door', [0.9, 2.05, 0.05], ['door', 'interior'], P => { P('b', 0.9, 2.05, 0.04, 0, 0, 0, W); P('b', 0.04, 0.04, 0.08, 0.36, 1.0, 0, MET); }],
  ['furniture.doorway', 'Doorway frame', [1.1, 2.15, 0.15], ['door', 'doorway', 'frame', 'opening'], P => { P('b', 0.1, 2.15, 0.15, -0.5, 0, 0, DW); P('b', 0.1, 2.15, 0.15, 0.5, 0, 0, DW); P('b', 1.1, 0.1, 0.15, 0, 2.05, 0, DW); }],
  ['furniture.shelf.wall', 'Wall shelf', [1.0, 0.04, 0.22], ['wallshelf', 'wall', 'storage'], P => { P('b', 1.0, 0.03, 0.22, 0, 0, 0, W); P('b', 0.03, 0.12, 0.2, -0.4, -0.12, 0, DW); P('b', 0.03, 0.12, 0.2, 0.4, -0.12, 0, DW); }, { mount: 'wall', elev: 1.4, kind: 'wallshelf' }],
  ['furniture.picture', 'Picture frame', [0.6, 0.45, 0.03], ['picture', 'frame', 'decor'], P => { P('b', 0.6, 0.45, 0.03, 0, 0, 0, DW); P('b', 0.52, 0.37, 0.032, 0, 0.04, 0, GLASSC); }, { mount: 'wall', elev: 1.5 }],
];

// registers the furniture in an Assets instance (called from its constructor). Adds generators and catalog entries.
export function addFurniture(assets) {
  const lib = assets.lib, { mat } = lib;
  const cyl = (r, h, n) => lib.geo(`fc${r}_${h}_${n}`, () => { const g = new THREE.CylinderGeometry(r, r, h, n); g.translate(0, h / 2, 0); return g; });
  for (const [id, name, size, tags, build, extra = {}] of FURNITURE) {
    lib.gen[id] = () => {
      const g = new THREE.Group(), m = (hex, k) => mat('fu' + hex.toString(16), hex, k === 'MET' ? 0.4 : 0.75, hex === MET ? 0.6 : 0);
      const P = (kind, w, h, d, x, y0, z, hex) => { let me; if (kind === 'b') { me = lib.mesh(lib.box(w, h, d), m(hex), x, y0 + h / 2, z); } else { me = lib.mesh(cyl(w, h, d || 16), m(hex), x, y0, z); } if (extra.noCollide) me.userData.noCollide = true; g.add(me); };
      build(P); g.userData.furniture = id; return g;
    };
    assets.items.set(id, { ...extra, id, name, category: 'furniture', tags: ['furniture', ...tags], collider: 'mesh', source: 'n0ise-generated', license: 'n0ise original work (generated in code, no third-party files)', licenseEvidence: 'src/core/furniture.js', format: 'procedural', declared: size });
  }
}
