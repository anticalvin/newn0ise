// n0ise modeling kit: the bridge to three.js. Takes an evaluate() result and builds a Group with one Mesh per part.
// Kept apart from the evaluator so the kit itself stays free of three.js (and runs in node).
import { renderGeometry } from './export.js';

export function buildGroup(THREE, result, o = {}) {
  const group = new THREE.Group(); group.name = o.name || 'Model';
  const mats = result.materials.map(m => new THREE.MeshStandardMaterial({ name: m.name, color: new THREE.Color().setRGB(m.color[0], m.color[1], m.color[2], THREE.SRGBColorSpace), metalness: m.metallic, roughness: m.roughness, emissive: new THREE.Color().setRGB(m.emissive[0], m.emissive[1], m.emissive[2], THREE.SRGBColorSpace), transparent: m.opacity < 1, opacity: m.opacity, side: THREE.FrontSide }));
  const geos = new Map(), edgeGeos = new Map();   // one geometry per mesh object: instances of an assembly share it
  const geoOf = mesh => {
    let geo = geos.get(mesh); if (geo) return geo;
    const g = renderGeometry(mesh); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(g.positions, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(g.normals, 3));
    // Copy material ranges rather than spreading a whole draw call into function arguments.
    const Index = g.positions.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const index = new Index(mesh.idx.length); let start = 0; geo.userData.mats = [];
    for (const gr of g.groups) {
      index.set(gr.indices, start); geo.addGroup(start, gr.indices.length, geo.userData.mats.length);
      start += gr.indices.length; geo.userData.mats.push(mats[gr.material] || mats[0]);
    }
    geo.setIndex(new THREE.BufferAttribute(index, 1)); geo.computeBoundingBox(); geo.computeBoundingSphere(); geos.set(mesh, geo); return geo;
  };
  const addPart = (parent, mesh, name) => {
    const geo = geoOf(mesh), mi = geo.userData.mats, m = new THREE.Mesh(geo, mi.length === 1 ? mi[0] : mi); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.modelPart = name; parent.add(m);
    if (o.edges !== false) {   // the drawing's ink lines: crisp feature edges, so a model looks in 3D the way its technical sheet does
      let eg = edgeGeos.get(geo); if (!eg) { eg = new THREE.EdgesGeometry(geo, 25); edgeGeos.set(geo, eg); }
      const ln = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0x1c1c1c, transparent: true, opacity: 0.85 }));
      ln.name = name + ' edges'; ln.raycast = () => {}; ln.userData.noRender = true; ln.userData.modelEdges = true; m.add(ln);
    }
  };
  if (result.hasGroups && result.tree) {   // assemblies become groups, so moving one in the object tree moves its parts; modelPart keeps the full dotted name
    const walk = (t, parent, prefix) => {
      if (t.kind === 'part') { addPart(parent, t.mesh, t.part ? t.part.name : t.name); return; }
      const g = new THREE.Group(); g.name = t.name; g.userData.modelAssembly = prefix ? prefix + '.' + t.name : t.name;
      if (t.matrix) { g.matrix.fromArray(t.matrix); g.matrix.decompose(g.position, g.quaternion, g.scale); }
      parent.add(g); for (const c of t.children) walk(c, g, g.userData.modelAssembly);
    };
    for (const t of result.tree) walk(t, group, '');
  } else for (const part of result.parts) addPart(group, part.mesh, part.name);
  const k = { m: 1, cm: 0.01, mm: 0.001, in: 0.0254, ft: 0.3048 }[result.unit] || 1; if (k !== 1 && !o.keepUnits) group.scale.setScalar(k);
  return group;
}
