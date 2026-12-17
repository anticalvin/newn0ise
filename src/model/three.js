// n0ise modeling kit: the bridge to three.js. Takes an evaluate() result and builds a Group with one Mesh per part.
// Kept apart from the evaluator so the kit itself stays free of three.js (and runs in node).
import { renderGeometry } from './export.js';

export function buildGroup(THREE, result, o = {}) {
  const group = new THREE.Group(); group.name = o.name || 'Model';
  const mats = result.materials.map(m => new THREE.MeshStandardMaterial({ name: m.name, color: new THREE.Color().setRGB(m.color[0], m.color[1], m.color[2], THREE.SRGBColorSpace), metalness: m.metallic, roughness: m.roughness, emissive: new THREE.Color().setRGB(m.emissive[0], m.emissive[1], m.emissive[2], THREE.SRGBColorSpace), transparent: m.opacity < 1, opacity: m.opacity, side: THREE.FrontSide }));
  for (const part of result.parts) {
    const g = renderGeometry(part.mesh), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(g.positions, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(g.normals, 3));
    const index = [], groups = []; let start = 0, mi = [];
    for (const gr of g.groups) { index.push(...gr.indices); groups.push([start, gr.indices.length, mi.length]); start += gr.indices.length; mi.push(mats[gr.material] || mats[0]); }
    geo.setIndex(index); for (const [s, c, m] of groups) geo.addGroup(s, c, m); geo.computeBoundingBox(); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mi.length === 1 ? mi[0] : mi); mesh.name = part.name; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.modelPart = part.name; group.add(mesh);
    if (o.edges !== false) {   // the drawing's ink lines: crisp feature edges, so a model looks in 3D the way its technical sheet does
      const eg = new THREE.EdgesGeometry(geo, 25), ln = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0x1c1c1c, transparent: true, opacity: 0.85 }));
      ln.name = part.name + ' edges'; ln.raycast = () => {}; ln.userData.noRender = true; ln.userData.modelEdges = true; mesh.add(ln);
    }
  }
  const k = { m: 1, cm: 0.01, mm: 0.001, in: 0.0254, ft: 0.3048 }[result.unit] || 1; if (k !== 1 && !o.keepUnits) group.scale.setScalar(k);
  return group;
}
