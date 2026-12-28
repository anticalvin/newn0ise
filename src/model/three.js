// n0ise modeling kit: the bridge to three.js. Takes an evaluate() result and builds a Group with one Mesh per part.
// Kept apart from the evaluator so the kit itself stays free of three.js (and runs in node).
import { makeSurfaceTangents } from './anisotropy.js';
import { renderGeometry } from './export.js';
import { hasPattern, isRich, bake } from './surfaces.js';

// Baked maps are kept, so the same look on many parts or after a rebuild costs nothing.
const MAPS = new Map();
export function mapsFor(THREE, m, size = 512) {
  const key = m.studioMaps || JSON.stringify([m.color, m.metallic, m.roughness, m.pattern, size, ...(m.pattern?.weather ? [m.coat, m.coatRoughness] : [])]); let t = MAPS.get(key); if (t) return t;
  const b = m.studioMaps || bake(m, size), make = (rgb, srgb) => { const N = b.size, d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = ((N - 1 - y) * N + x) * 3, k = (y * N + x) * 4; d[k] = rgb[s]; d[k + 1] = rgb[s + 1]; d[k + 2] = rgb[s + 2]; d[k + 3] = 255; } const q = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); q.wrapS = q.wrapT = m.pattern.weather?.atlas ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; q.magFilter = THREE.LinearFilter; q.minFilter = THREE.LinearMipmapLinearFilter; q.generateMipmaps = true; q.anisotropy = 8; if (srgb) q.colorSpace = THREE.SRGBColorSpace; q.needsUpdate = true; return q; };
  t = { map: make(b.color, true), orm: make(b.orm), normalMap: b.normal ? make(b.normal) : null, ...(b.coat ? { coat: make(b.coat) } : {}), ...(b.coatNormal ? { coatNormal:make(b.coatNormal) } : {}) }; MAPS.set(key, t); return t;
}
export function threeMaterial(THREE, m, size) {
  const srgb = c => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace), base = { name: m.name, color: srgb(m.color), metalness: m.metallic, roughness: m.roughness, emissive: srgb(m.emissive), transparent: m.opacity < 1, opacity: m.opacity, side: THREE.FrontSide };
  if (!isRich(m)) return new THREE.MeshStandardMaterial(base);
  const r = new THREE.MeshPhysicalMaterial(base); if (m.coat) { r.clearcoat = m.coat; r.clearcoatRoughness = m.coatRoughness || 0; } if (m.glass) { r.transmission = m.glass; r.ior = m.ior || 1.5; r.thickness = 0.01; } if (m.sheen) { r.sheen = m.sheen; r.sheenColor = srgb(m.color); r.sheenRoughness = 0.5; } if (m.iridescence) { r.iridescence = m.iridescence; r.iridescenceIOR = 1.4; }
  if (m.anisotropy > 0) { r.anisotropy=m.anisotropy; r.anisotropyRotation=m.anisotropyRotation||0; }
  if (hasPattern(m)) { const t = mapsFor(THREE, m, size); r.map = t.map; r.color.set(0xffffff); r.roughnessMap = r.metalnessMap = t.orm; r.roughness = r.metalness = 1; if (t.normalMap) r.normalMap = t.normalMap; if (t.coat) { r.clearcoatMap = r.clearcoatRoughnessMap = t.coat; r.clearcoatRoughness = 1; } if(t.coatNormal) r.clearcoatNormalMap=t.coatNormal; }
  return r;
}

export function buildGroup(THREE, result, o = {}) {
  const group = new THREE.Group(); group.name = o.name || 'Model';
  const mats = result.materials.map(m => threeMaterial(THREE, m, o.textureSize));
  const geos = new Map(), edgeGeos = new Map();   // one geometry per mesh object: instances of an assembly share it
  const geoOf = mesh => {
    let geo = geos.get(mesh); if (geo) return geo;
    const g = renderGeometry(mesh, 38, { materials: result.materials, unit: result.unit }); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(g.positions, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(g.normals, 3)); if (g.uvs) geo.setAttribute('uv', new THREE.BufferAttribute(g.uvs, 2));
    if (g.colors) {
      geo.setAttribute('color', new THREE.BufferAttribute(g.colors,3));
      for (const gr of g.groups) mats[gr.material].vertexColors=true;
    }
    const tangents=makeSurfaceTangents(g,result.materials); if(tangents) geo.setAttribute('tangent',new THREE.BufferAttribute(tangents,4));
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
