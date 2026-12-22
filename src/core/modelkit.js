// The model kit: free models written as code (n0ise original work, no third-party files), at real sizes in metres. Y up, pivot at the centre of the base, the front faces +z.
// A model is a short list of parts. The parts are baked into one mesh per surface (matte, metal, glass, glow) with the colours in the vertices, so a placed model is one to four
// draw calls however many parts it has, and every copy shares the same geometry. Colliders come from the real geometry (meshcol.js); parts marked `nc` (leaves, cloth) are walk-through.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patchStandard } from './glsl.js';
import { MODELS } from './modelkit-list.js';

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), COL = new THREE.Color();
const hash = (x, y, z, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453; return v - Math.floor(v); };

export function bake(build, mats) {
  const buckets = new Map();
  const put = (g, x, y, z, color, o = {}) => {
    g.deleteAttribute('uv');
    if (o.flat || !g.index) { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); const n = g.attributes.position.count, ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)); g.applyMatrix4(M4.compose(V.set(x, y, z), Q, ONE));
    COL.set(color); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = COL.r; c[i * 3 + 1] = COL.g; c[i * 3 + 2] = COL.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const key = (o.m || 'matte') + (o.nc ? '|nc' : ''); if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(g);
  };
  const P = {
    // box: width, height, depth, x, y of the BOTTOM, z, colour. Edges are softened a little so they catch the light.
    b(w, h, d, x, y, z, c, o = {}) { const s = Math.min(w, h, d), r = o.r ?? (s > 0.05 ? Math.min(0.03, s * 0.12) : 0); put(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, c, o); return P; },
    // cylinder or cone: radius, height, x, y of the bottom, z, colour. o.top = radius at the top, o.n = sides
    c(r, h, x, y, z, c, o = {}) { put(new THREE.CylinderGeometry(o.top ?? r, r, h, o.n || (r > 0.5 ? 28 : r > 0.08 ? 18 : 10), 1, !!o.open), x, y + h / 2, z, c, o); return P; },
    // ball: radius, centre, colour. o.sy squashes it
    s(r, x, y, z, c, o = {}) { const g = new THREE.SphereGeometry(r, o.seg || o.n || 18, Math.max(6, (o.n || 18) >> 1), o.phi ? o.phi[0] : 0, o.phi ? o.phi[1] : Math.PI * 2, 0, o.half ? Math.PI / 2 : Math.PI); g.scale(o.sx || 1, o.sy || 1, o.sz || 1); put(g, x, y, z, c, o); return P; },
    // ring: big radius, tube radius, centre, colour. Lies flat with rx = PI/2
    t(R, r, x, y, z, c, o = {}) { put(new THREE.TorusGeometry(R, r, 8, o.n || 24, o.arc || Math.PI * 2), x, y, z, c, o); return P; },
    // rod between two points
    rod(r, a, b, c, o = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(o.top ?? r, r, L, o.n || 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); A.add(B).multiplyScalar(0.5); put(g, A.x, A.y, A.z, c, { ...o, rx: 0, ry: 0, rz: 0 }); return P; },
    // rough lump (rock, canopy): radius, centre, colour, seed
    rock(r, x, y, z, c, seed = 1, o = {}) { const g = new THREE.IcosahedronGeometry(r, o.d ?? 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - (o.rough ?? 0.28) * hash(Math.round(p.getX(i) / r * 50), Math.round(p.getY(i) / r * 50), Math.round(p.getZ(i) / r * 50), seed); p.setXYZ(i, p.getX(i) * k * (o.sx || 1), (o.half ? Math.min(0, p.getY(i)) : p.getY(i)) * k * (o.sy || 1), p.getZ(i) * k * (o.sz || 1)); } put(g, x, y, z, c, { flat: true, ...o }); return P; },
    // wedge (roof, ramp): the high side is at -z; o.gable makes a pitched roof with its ridge along x
    w(w, h, d, x, y, z, c, o = {}) { const s = new THREE.Shape(); if (o.gable) { s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); } else { s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(d / 2, h); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); put(g, x, y, z, c, { flat: true, ...o }); return P; },
    // the same part at several places
    at(list, fn) { list.forEach((p, i) => fn(...(Array.isArray(p) ? p : [p]), i)); return P; },
  };
  build(P);
  const out = [];
  for (const [key, list] of buckets) { const g = mergeGeometries(list, false); for (const q of list) q.dispose(); g.computeBoundingSphere(); g.computeBoundingBox(); const [m, nc] = key.split('|'); out.push({ geometry: g, material: mats(m), nc: !!nc }); }
  return out;
}

const LOOK = { matte: { roughness: 0.82, metalness: 0 }, metal: { roughness: 0.38, metalness: 0.65 }, glass: { roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42, depthWrite: false }, glow: { roughness: 0.6, metalness: 0, emissive: 0xffffff, emissiveIntensity: 1.1 } };

export function addModelKit(assets, shared) {
  const mats = new Map(), baked = new Map();
  const mat = k => { if (mats.has(k)) return mats.get(k);
    const m = patchStandard(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, ...LOOK[k] }), shared, {}, 'kit_' + k); mats.set(k, m);
    if (k === 'glow') { const base = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { base.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;'); }; }   // a glowing part glows in its own colour
    return m;
  };
  for (const [id, name, category, tags, build, { kind = 'none', ...extra } = {}] of MODELS) {
    assets.lib.gen[id] = () => {
      if (!baked.has(id)) baked.set(id, bake(build, mat));
      const g = new THREE.Group();
      for (const p of baked.get(id)) { const m = new THREE.Mesh(p.geometry, p.material); m.castShadow = p.material !== mats.get('glass'); m.receiveShadow = true; if (p.nc) m.userData.noCollide = true; g.add(m); }
      return g;
    };
    assets.items.set(id, { ...extra, id, name, category, tags: [category, ...tags], collider: extra.collider || 'mesh', source: 'n0ise-generated', license: 'n0ise original work (generated in code, no third-party files)', licenseEvidence: 'src/core/modelkit-list.js', format: 'procedural', kit: true, kind });
  }
}
