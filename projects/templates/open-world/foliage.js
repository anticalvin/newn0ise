// Leafed trees, succulents and grass for the streamed world. One procedural leaf atlas and one material: a trunk and a canopy are a single mesh, so a species is still one draw call per tile.
// Canopies are leaf cards around a dark core with outward normals, so they light like a volume; everything sways in the wind in the vertex shader. Nothing here is a downloaded asset.
import * as THREE from 'three';
import { grassBlade } from '../../../src/core/grass-blades.js';
import { THIN_LEAF_GLSL } from '../../../src/core/surface-detail.js';
import { pierce } from './ground.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const h2 = (x, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/* atlas, 2 x 2 cells: 0 solid, 1 broad leaves, 2 fine leaves / needles, 3 grass blades. Grey-white, so vertex colour does the colouring. */
const N = 1024, C = N / 2; let atlasTex = null;
function atlas() {
  if (atlasTex) return atlasTex; const d = new Uint8Array(N * N * 4), put = (x, y, v, a) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = (y * N + x) * 4; if (a < d[i + 3] && a < 200) return; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = a; };
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) put(x, y, 235, 255);
  const cell = (cx, cy) => { for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const i = ((y + cy) * N + x + cx) * 4; d[i] = d[i + 1] = d[i + 2] = 190; d[i + 3] = 0; } };
  const leaves = (cx, cy, count, len, wid, seed) => { cell(cx, cy); for (let k = 0; k < count; k++) { const a = h2(k, seed) * 6.283, r = Math.sqrt(h2(k, seed + 1)) * C * 0.43, px = C / 2 + Math.cos(a) * r, py = C / 2 + Math.sin(a) * r, t = a + (h2(k, seed + 2) - 0.5) * 2.2, L = len * (0.7 + h2(k, seed + 3) * 0.6), W = wid * (0.8 + h2(k, seed + 4) * 0.4), v = 130 + h2(k, seed + 5) * 125, c = Math.cos(t), s = Math.sin(t);
    for (let u = -L; u <= L; u += 0.5) for (let w = -W; w <= W; w += 0.5) { const e = 1 - (u / L) ** 2; if (Math.abs(w) > W * e) continue; const x = Math.round(px + u * c - w * s), y = Math.round(py + u * s + w * c); if (x < 1 || y < 1 || x >= C - 1 || y >= C - 1) continue; put(cx + x, cy + y, Math.min(255, v * (Math.abs(w) < 0.6 ? 0.78 : 1)), 255); } } };
  /* a spray: a twig from the middle outwards with side twigs, and leaves along them in pairs, each with a midrib, a lit half and a shaded half */
  const spray = (cx, cy, arms, len, wid, gap, seed, narrow) => { cell(cx, cy); const mid = C / 2, leaf = (px, py, t, L, W, v) => { const c = Math.cos(t), s = Math.sin(t); for (let u = 0; u <= L; u += .5) { const q = u / L, e = (narrow ? Math.sin(Math.PI * Math.min(1, q * .96 + .03)) ** .7 : Math.sin(Math.PI * Math.min(1, q ** .82 * .97 + .02))) * W; for (let w = -e; w <= e; w += .5) { const x = Math.round(px + u * c - w * s), y = Math.round(py + u * s + w * c); if (x < 2 || y < 2 || x >= C - 2 || y >= C - 2) continue; const rib = Math.abs(w) < .9 && !narrow ? 1.16 : 1, side = w > 0 ? 1.06 : .86, vein = narrow ? 1 : 1 - .07 * (((u + Math.abs(w) * 1.3) % 6) < 1.2 ? 1 : 0), edge = 1 - .16 * (Math.abs(w) / (e + .01)) ** 4; put(cx + x, cy + y, Math.max(40, Math.min(255, v * rib * side * vein * edge)), 255); } } };
    const stem = (x0, y0, a, L, k, depth) => { let x = x0, y = y0, t = a; const n = Math.floor(L / gap); for (let i = 0; i < n; i++) { const bend = (h2(k * 31 + i, seed) - .5) * .22; t += bend; const nx = x + Math.cos(t) * gap, ny = y + Math.sin(t) * gap; for (let q = 0; q < gap; q += .5) for (let w = -1; w <= 1; w += .5) { const X = Math.round(x + Math.cos(t) * q - Math.sin(t) * w), Y = Math.round(y + Math.sin(t) * q + Math.cos(t) * w); if (X > 1 && Y > 1 && X < C - 2 && Y < C - 2) put(cx + X, cy + Y, 84, 255); } x = nx; y = ny; if (Math.hypot(x - mid, y - mid) > C * .47) break;
        if (depth && i % 3 === 2) stem(x, y, t + (i % 2 ? .85 : -.85), L * .5 * (1 - i / n * .5), k * 7 + i, depth - 1); for (const s of [-1, 1]) leaf(x, y, t + s * (narrow ? .5 : .95) + (h2(k + i * 5, seed + s) - .5) * .5, len * (.72 + h2(k + i, seed + 2 + s) * .5), wid * (.8 + h2(k + i, seed + 5) * .4), 150 + h2(k * 3 + i, seed + 6 + s) * 92); } leaf(x, y, t, len, wid, 215); };
    for (let k = 0; k < arms; k++) stem(mid, mid, k / arms * 6.283 + h2(k, seed) * .5, C * .46, k + 1, 1); };
  spray(C, 0, 7, 30, 9.5, 13, 3, false); spray(0, C, 9, 34, 2.1, 7, 9, true);
  cell(C, C); for (let k = 0; k < 84; k++) { const x0 = 20 + h2(k, 41) * (C - 40), H = C * (0.35 + h2(k, 42) * 0.62), lean = (h2(k, 43) - 0.5) * 168, w0 = 2.6 + h2(k, 44) * 3.4, v = 150 + h2(k, 45) * 105; for (let y = 0; y < H; y += 0.5) { const t = y / H, x = x0 + lean * t * t, w = w0 * (1 - t * 0.92); for (let q = -w; q <= w; q += 0.5) { const X = Math.round(x + q); if (X > 0 && X < C - 1) put(C + X, C + Math.round(y), v * (0.55 + 0.45 * t), 255); } } }
  atlasTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); atlasTex.colorSpace = THREE.SRGBColorSpace; atlasTex.generateMipmaps = true; atlasTex.minFilter = THREE.LinearMipmapLinearFilter; atlasTex.magFilter = THREE.LinearFilter; atlasTex.anisotropy = 8; atlasTex.needsUpdate = true; return atlasTex;
}
const CELLS = [[0.25, 0.25, 0], [0.5, 0, 0.5], [0, 0.5, 0.5], [0.5, 0.5, 0.5]];
export const windU = { uTime: { value: 0 }, uWindy: { value: 1 }, uEye: { value: new THREE.Vector4(0, 0, 0, 0) }, uCut: { value: new THREE.Vector3(0, 0, 0) } };   // uEye: x, z of the grass centre and its radius (0 = no fade)
/* how far out a small plant is drawn in full, as a share of the distance for a tree */
export const LOW_NEAR = .4;
const FOLD = 'vec2 rootAt = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xz; if (distance(rootAt, uCut.xy) < uCut.z) transformed *= 0.;';
/* far: the light trees. Those inside uCut (render-space x, z, radius) are folded away, because the full ones stand there (flora.js near). */
export function foliageMaterial({ field = false, far = false, low = false, blades = false, eye = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: atlas(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.86, metalness: 0 });
  m.customProgramCacheKey = () => 'geo-foliage-12' + (blades ? '-blades' : field ? '-field' : far ? low ? '-far-low' : '-far' : '');
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, windU); if (eye) sh.uniforms.uEye = eye;
    sh.vertexShader = (blades ? 'attribute vec2 aRoot;\n' : '') + (field ? 'varying vec2 vGrassKeep;\n' : '') + 'varying vec4 vStone; attribute float aSway; uniform float uTime, uWindy; uniform vec4 uEye; uniform vec3 uCut;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${blades ? 'transformed.xz = aRoot + (transformed.xz - aRoot) * clamp(length(instanceMatrix[1].xyz) * 2.8, .24, 1.);' : ''}   // short grass stands up, long grass bends
      { vec3 at0 = instanceMatrix[3].xyz; float ph = uTime * 1.35 + at0.x * .13 + at0.z * .17; float sw = max(aSway, 0.) * uWindy * (sin(ph) * .6 + sin(ph * 2.7 + position.y * 1.3 + position.x) * .4);
        vStone = vec4(mat3(instanceMatrix) * position + fract(at0 * .013) * 40., aSway < -.5 ? 1. : aSway < .01 ? .2 : abs(aSway - .35) < .004 ? .4 : 0.); transformed.x += sw * ${blades ? '.065 * clamp(length(instanceMatrix[1].xyz) * 3., .22, 1.)' : '.16'}; transformed.z += sw * ${blades ? '.045 * clamp(length(instanceMatrix[1].xyz) * 3., .22, 1.)' : '.09'};
        ${far ? low ? FOLD.replace('uCut.z', 'uCut.z * ' + LOW_NEAR) : FOLD : ''}
        ${field ? 'float d = distance(at0.xz, uEye.xy) / max(uEye.z, 1.); vGrassKeep = vec2(1. - smoothstep(.72, 1., d), fract(sin(dot(at0.xz, vec2(12.9898, 78.233))) * 43758.5453));' + (blades ? '' : `
          /* two crossed cards seen from above are an X on the ground: as you look down on them they turn to face you and lean away, like grass does */
          vec3 to = cameraPosition - (modelMatrix * vec4(at0, 1.)).xyz; float down = smoothstep(.12, .42, to.y / max(length(to), .01)); if (down > 0.) { vec2 away = -normalize(to.xz + vec2(1e-4)); vec3 ax = instanceMatrix[0].xyz, az = instanceMatrix[2].xyz; float w2 = max(dot(ax, ax), 1e-6), side = length(position.xz) * sign(position.x) * sqrt(w2);
            vec2 wo = vec2(-away.y, away.x) * side + away * transformed.y * length(instanceMatrix[1].xyz) * .8, lo = vec2(dot(vec3(wo.x, 0., wo.y), ax), dot(vec3(wo.x, 0., wo.y), az)) / w2; transformed.xz = mix(transformed.xz, lo, down); }`) : ''} }`);
    // two-sided leaves keep the canopy's own normal instead of flipping, or half of every tree goes black
    sh.fragmentShader = (field ? 'varying vec2 vGrassKeep;\n' : '') + sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal); nonPerturbedNormal = normal;\n  if (vStone.w > .5) { float up = (stoneN(vStone.xyz * 1.7) * .16 + stoneN(vStone.xyz * 6.) * .05 + stoneN(vStone.xyz * 21.) * .012) * (1. - smoothstep(12., 60., length(vViewPosition))); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(up) * r1 + dFdy(up) * r2)); }')
      .replace('#include <common>', '#include <common>\n'+THIN_LEAF_GLSL+'\nvarying vec4 vStone; float stoneH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float stoneN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(stoneH(i), stoneH(i + e.yxx), f.x), mix(stoneH(i + e.xyx), stoneH(i + e.yyx), f.x), f.y), mix(mix(stoneH(i + e.xxy), stoneH(i + e.yxy), f.x), mix(stoneH(i + e.xyy), stoneH(i + e.yyy), f.x), f.y), f.z); }')
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (field ? 'if (vGrassKeep.x <= 0. || vGrassKeep.y >= vGrassKeep.x) discard;\n' : '') + ' { vec2 px = fwidth(vMapUv) * 1024.; float lod = max(0., log2(max(px.x, px.y))); diffuseColor.a *= 1. + lod * ' + (field ? '.24' : '.27') + '; ' + (field ? '' : 'if (vStone.w > .5) { vec3 st = vStone.xyz; float nearS = 1. - smoothstep(6., 40., length(vViewPosition)); diffuseColor.a = 1.; diffuseColor.rgb *= .74 + .34 * stoneN(st * .9) + .2 * stoneN(st * 3.7); diffuseColor.rgb *= 1. + nearS * .42 * (stoneN(st * 38.) - .5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .60, .56), smoothstep(.56, .74, stoneN(st * vec3(1.6, .35, 1.6) + 11.)) * .8); } else {float nearD = length(vViewPosition), nearLeaf = vStone.w > .3 ? smoothstep(11., 8.5, nearD) : vStone.w > .1 ? smoothstep(3.4, 2.6, nearD) : smoothstep(5.4, 4.5, nearD);   /* the dark heart of a tree goes before its leaves do, the trunk last */  if (nearLeaf > 0. && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < nearLeaf) discard;}') + ' }')
      .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
  if (vStone.w < .1) { vec3 sL = directionalLights[0].direction, sV = normalize(vViewPosition); outgoingLight += n0LeafScatter(normal,sL,sV,diffuseColor.rgb,directionalLights[0].color); }   // a leaf with the sun behind it glows yellow green
#endif
  ${field ? '' : 'outgoingLight += diffuseColor.rgb * reflectedLight.directDiffuse * .18;'}
#include <opaque_fragment>`); };
  return pierce(m);
}
// ---------- geometry helpers ----------
const col = hex => new THREE.Color(hex);
function finish(g, hex, cellId, sway) {   // paint, atlas cell, sway weight; every part ends up with the same attributes
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3), s = new Float32Array(n), uv = g.attributes.uv, [u0, v0, k] = CELLS[cellId], base = col(hex); if (!g.attributes.normal) g.computeVertexNormals();
  for (let i = 0; i < n; i++) { c.set([base.r, base.g, base.b], i * 3); s[i] = typeof sway === 'function' ? sway(g.attributes.position.getY(i)) : sway; if (uv) uv.setXY(i, u0 + 0.004 * (k ? 1 : 0) + uv.getX(i) * k * 0.984, v0 + 0.004 * (k ? 1 : 0) + uv.getY(i) * k * 0.984); }
  if (!uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.25), 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aSway', new THREE.BufferAttribute(s, 1)); return g;
}
const trunk = (r0, r1, H, hex, lean = 0, seg = 7) => { const g = new THREE.CylinderGeometry(r1, r0, H, seg, 3, true).translate(0, H / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / H; p.setX(i, p.getX(i) + lean * t * t); if (t < 0.05) { p.setX(i, p.getX(i) * 1.35); p.setZ(i, p.getZ(i) * 1.35); } } g.computeVertexNormals(); return finish(g, hex, 0, 0); };
const limb = (r, L, hex, y, yaw, tilt) => finish(new THREE.CylinderGeometry(r * 0.5, r, L, 5, 1, true).translate(0, L / 2, 0).rotateZ(-tilt).rotateY(yaw).translate(0, y, 0), hex, 0, 0);
/* a canopy: leaf cards on an ellipsoid shell, coloured lighter at the top, around a dark core */
let LITE = false;
function crown(cx, cy, cz, rx, ry, rz, cards, size, hexes, cellId, seed, core = 0.7) {
  const parts = [], P = new THREE.Vector3();
  if (core) {   // the shaded inside of the tree: a small solid heart, and round it a broken shell cut from the same leaves
    const dark = m => col(hexes[0]).multiplyScalar(m).getHex(), g = new THREE.IcosahedronGeometry(1, 0).scale(rx * core * (LITE ? .66 : .5), ry * core * (LITE ? .66 : .55), rz * core * (LITE ? .66 : .5)).translate(cx, cy, cz); g.deleteAttribute('uv'); parts.push(finish(g, dark(LITE ? .5 : .4), 0, .35));
    if (!LITE) { const sh = new THREE.IcosahedronGeometry(1, 1).scale(rx * core * 1.02, ry * core * 1.02, rz * core * 1.02).translate(cx, cy, cz).toNonIndexed(), uv = sh.attributes.uv; for (let i = 0; i < uv.count; i += 3) { const a = h2(i, seed) * 6.283; for (let k = 0; k < 3; k++) uv.setXY(i + k, .5 + .4 * Math.cos(a + k * 2.094), .5 + .4 * Math.sin(a + k * 2.094)); } parts.push(finish(sh, dark(.6), cellId, .35)); }
  }
  const big = Math.max(rx, rz) > 1.6; if (big) { cards = Math.round(cards * (LITE ? 1.05 : 2.6)); size *= LITE ? 1.02 : .7; } else if (LITE) { cards = Math.ceil(cards * .7); size *= 1.15; }
  for (let i = 0; i < cards; i++) { const y = 1 - (i + 0.5) / cards * 1.72, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + seed, k = (0.74 + h2(i, seed) * 0.3) * (big ? .9 + .2 * Math.sin(a * 3 + seed + y * 2) * Math.sqrt(1 - Math.min(1, y * y)) : 1), s = size * (0.8 + h2(i, seed + 7) * 0.5); P.set(Math.cos(a) * r * k, y * k, Math.sin(a) * r * k);
    const g = new THREE.PlaneGeometry(s, s); g.rotateZ(h2(i, seed + 3) * 6.283).rotateX(-0.9 + h2(i, seed + 5) * 1.4).rotateY(Math.atan2(P.x, P.z) + (h2(i, seed + 6) - 0.5) * 1.3).translate(cx + P.x * rx, cy + P.y * ry, cz + P.z * rz);
    const f = finish(g, hexes[i % hexes.length], cellId, 0.5 + 0.5 * Math.max(0, y)), n = f.attributes.normal, p = f.attributes.position, c = f.attributes.color, up = (.5 + .62 * (y * .5 + .5)) * (.78 + .44 * h2(i, seed + 11)); for (let v = 0; v < p.count; v++) { const nx = (p.getX(v) - cx) / rx, ny = (p.getY(v) - cy) / ry + 0.35, nz = (p.getZ(v) - cz) / rz, L = Math.hypot(nx, ny, nz) || 1; n.setXYZ(v, nx / L, ny / L, nz / L); c.setXYZ(v, c.getX(v) * up, c.getY(v) * up, c.getZ(v) * up); } parts.push(f); }
  return parts;
}
/* A tree that grew: a bole with roots that flare, limbs that fork and fork again, each thinner and bent towards the light, and leaves only where twigs end. You can see into it and through it.
   o: H bole height, r bole radius, lean, arms: main limbs, L limb length, rise: how steep they go up, flat: how far the crown is pressed flat, tuft: size of a leaf card, per: cards to a twig, cell, drop: how much the ends hang */
function grown(bark, hexes, seed, o) {
  const parts = [], ends = [], R = i => h2(i, seed), V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0), q = new THREE.Quaternion();
  const tube = (pts, r0, r1, seg) => { const pos = [], uv = [], n = pts.length, rings = pts.map((p, i) => { const d = (pts[Math.min(n - 1, i + 1)]).clone().sub(pts[Math.max(0, i - 1)]).normalize(), t = i / (n - 1), rad = r0 + (r1 - r0) * t; q.setFromUnitVectors(up, d); return Array.from({ length: seg }, (_, k) => { const a = k / seg * 6.283, w = rad * (1 + .1 * Math.sin(a * 3 + seed)); return V(Math.cos(a) * w, 0, Math.sin(a) * w).applyQuaternion(q).add(p); }); });
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k < seg; k++) { const a = rings[i][k], b = rings[i][(k + 1) % seg], c = rings[i + 1][k], d = rings[i + 1][(k + 1) % seg]; for (const p of [a, c, b, b, c, d]) { pos.push(p.x, p.y, p.z); uv.push(.25, .25); } }
    const g = mergeVertices(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), 1e-4); g.computeVertexNormals(); parts.push(finish(g, bark, 0, 0)); };
  const lean = o.lean || 0, bole = []; const nb = LITE ? 3 : 6; for (let i = 0; i <= nb; i++) { const t = i / nb; bole.push(V(lean * t * t + Math.sin(t * 4 + seed) * .07 * o.H * .2, o.H * t, Math.cos(t * 3 + seed) * .05 * o.H * .2 - .01 * o.H)); } tube(bole, o.r, o.r * .66, LITE ? 5 : 9);
  if (!LITE) for (let i = 0; i < 5; i++) { const a = i * 1.257 + seed, r = o.r; tube([V(Math.cos(a) * r * 2.1 + bole[0].x, -.12, Math.sin(a) * r * 2.1 + bole[0].z), V(Math.cos(a) * r * 1.1 + bole[0].x, r * .5, Math.sin(a) * r * 1.1 + bole[0].z), V(Math.cos(a) * r * .5 + bole[0].x, r * 2.1, Math.sin(a) * r * .5 + bole[0].z)], r * .3, r * .42, 5); }
  const branch = (p, dir, L, r, lvl, id) => { const n = LITE ? 2 : 3, pts = [p.clone()], d = dir.clone(); let c = p.clone(); for (let i = 0; i < n; i++) { d.x += (R(id * 13 + i) - .5) * .5; d.z += (R(id * 17 + i) - .5) * .5; d.y += lvl ? (o.drop ? -o.drop : .1) : .12; d.normalize(); c = c.clone().addScaledVector(d, L / n); pts.push(c); } if (!LITE || lvl < 1) tube(pts, r, r * .55, LITE ? 3 : lvl ? 4 : 6); const kids = lvl === 0 ? o.fork || 4 : lvl === 1 ? 2 : 0;
    if (lvl >= 1) ends.push([pts[pts.length - 1], d.clone(), id]); if (lvl === 1 && !LITE) ends.push([pts[1], d.clone(), id + 500]); for (let k = 0; k < kids && lvl < 2; k++) { if (LITE && lvl) break; const at = pts[Math.max(1, Math.min(n, n - (k % 2)))], a = k * 2.4 + R(id + k) * 2, side = V(Math.cos(a), .15 + R(id * 3 + k) * .5, Math.sin(a)), e = d.clone().multiplyScalar(.75).addScaledVector(side, .85); e.y *= o.flat || 1; branch(at, e.normalize(), L * (.5 + R(id * 7 + k) * .22), r * .5, lvl + 1, id * 6 + k + 1); } };
  const top = bole[nb]; for (let i = 0; i < o.arms; i++) { const a = i / o.arms * 6.283 + R(i) * .9 + seed, rise = o.rise * (.7 + R(i + 40) * .6), at = top.clone().lerp(bole[nb - 1], i % 3 * .3); branch(at, V(Math.cos(a), rise, Math.sin(a)).normalize(), o.L * (.82 + R(i + 9) * .36), o.r * .46, 0, i + 1); }
  /* the crown's own middle and size, so that light falls on it as on one body: bright on the outside and above, dark in the heart of it */
  const box = new THREE.Box3().setFromPoints(ends.map(e => e[0])), m = box.getCenter(V(0, 0, 0)), h = box.getSize(V(0, 0, 0)).multiplyScalar(.5).addScalar(o.tuft * .45), per = LITE ? 2 : o.per || 5, size = o.tuft * (LITE ? 1.75 : 1), cellId = o.cell ?? 1;
  ends.forEach(([p, , id], e) => { for (let k = 0; k < per; k++) { const j = e * 11 + k, s = size * (.75 + h2(j, seed + 7) * .55), g = new THREE.PlaneGeometry(s, s, 1, 1), v = g.attributes.position; for (let i = 0; i < 4; i++) v.setZ(i, (i === 0 || i === 3 ? 1 : -1) * s * .1);
    const ox = (h2(j, seed + 1) - .5) * o.tuft * 1.15, oy = (h2(j, seed + 2) - .42) * o.tuft * .75 * (o.flat || 1), oz = (h2(j, seed + 3) - .5) * o.tuft * 1.15; g.rotateZ(h2(j, seed + 4) * 6.283).rotateX(-1.25 + h2(j, seed + 5) * 1.5).rotateY(h2(j, seed + 6) * 6.283).translate(p.x + ox, p.y + oy, p.z + oz);
    const f = finish(g, hexes[(j + id) % hexes.length], cellId, .45 + .4 * h2(j, 3)), n = f.attributes.normal, P = f.attributes.position, c = f.attributes.color; for (let i = 0; i < P.count; i++) { const x = (P.getX(i) - m.x) / h.x, y = (P.getY(i) - m.y) / h.y, z = (P.getZ(i) - m.z) / h.z, out = Math.min(1, Math.hypot(x, y, z)), lit = (.4 + .42 * out ** 1.6 + .3 * (y * .5 + .5)) * (.84 + .34 * h2(j, seed + 8)); const N2 = V(x + (P.getX(i) - p.x) * .25, y + .42, z + (P.getZ(i) - p.z) * .25).normalize(); n.setXYZ(i, N2.x, N2.y, N2.z); c.setXYZ(i, c.getX(i) * lit, c.getY(i) * lit, c.getZ(i) * lit); } parts.push(f); } });
  return parts;
}
/* long arching leaves from one point: palms, bananas, aloes, strelitzias */
function rosette(x, y, z, count, len, wid, rise, droop, hexes, seed, fold = 0.35, seg = 5) {
  if (LITE) { count = Math.ceil(count * .6); wid *= 1.5; seg = 2; }
  const parts = []; for (let i = 0; i < count; i++) { const g = new THREE.PlaneGeometry(1, 1, 2, seg), p = g.attributes.position, L = len * (0.82 + h2(i, seed) * 0.3), lift = rise * (0.75 + h2(i, seed + 1) * 0.5), a = i * 2.39996 + seed;
    for (let j = 0; j < p.count; j++) { const t = 0.5 - p.getY(j), s = p.getX(j), w = Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.07)) * wid; p.setXYZ(j, t * L, t * lift - droop * t * t - Math.abs(s) * w * fold, s * w); } g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j < n.count; j++) { const t = p.getX(j) / L; n.setXYZ(j, t * 0.5, 0.86, 0); } g.rotateY(a).translate(x, y, z); g.deleteAttribute('uv'); parts.push(finish(g, hexes[i % hexes.length], 0, 0.7)); } return parts;
}
/* the feather leaves of a palm: a bowed rib with narrow blades down both sides, each blade one triangle that hangs a little, so the sky shows between them */
function feathers(x, y, z, count, len, wid, rise, droop, hexes, seed, pairs = 17) {
  const parts = []; for (let i = 0; i < count; i++) { const pos = [], L = len * (.84 + h2(i, seed) * .3), lift = rise * (.55 + h2(i, seed + 1) * .7), sag = droop * (.8 + h2(i, seed + 2) * .4), at = t => [t * L * (1 - .1 * t), t * lift - sag * t * t], tri = (...v) => { for (const p of v) pos.push(...p); };
    for (let j = 0; j < 5; j++) { const [x0, y0] = at(j / 5), [x1, y1] = at((j + 1) / 5), w = .055 * (1 - j / 5.5); tri([x0, y0, -w], [x0, y0, w], [x1, y1, 0]); tri([x0, y0 - .05, 0], [x0, y0 + .03, 0], [x1, y1, 0]); }
    for (let j = 0; j < pairs; j++) { const t = .13 + .86 * (j + .5) / pairs, [px, py] = at(t), [qx, qy] = at(Math.min(1, t + .052)), w = wid * Math.sin(Math.PI * Math.min(1, t * .8 + .17)) * (.86 + .28 * h2(j, i + seed)); for (const s of [-1, 1]) tri([px, py, 0], [qx, qy, 0], [px + w * (.55 + .5 * t), py - w * (.26 + .3 * h2(j * 2 + s, i + seed + 9)), s * w]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const n = new Float32Array(pos.length); for (let k = 0; k < pos.length; k += 3) { const a = pos[k] / L * .5, b = pos[k + 2] * .35, q = Math.hypot(a, .86, b); n.set([a / q, .86 / q, b / q], k); } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.rotateY(i * 2.39996 + seed).translate(x, y, z); parts.push(finish(g, hexes[i % hexes.length], 0, .7)); } return parts;
}
const M = (...p) => { const g = mergeGeometries(p.flat()); g.computeBoundingSphere(); return g; };
const blob = (r, sy, x, y, z, hex, seed, det = 1) => { const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position; g.deleteAttribute('uv'); for (let i = 0; i < p.count; i++) { const f = 1 + (h2(Math.round(p.getX(i) * 97) + seed, Math.round(p.getY(i) * 89 + p.getZ(i) * 71)) - 0.5) * 0.4; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * sy, p.getZ(i) * f); } g.computeVertexNormals(); return finish(g.translate(x, y, z), hex, 0, -1); };
/* Cape granite: rounded by weather, split by a joint or two, pale on top and dark where the water and lichen sit */
const boulder = (r, sy, x, y, z, hex, seed) => {
  const g = mergeVertices(new THREE.IcosahedronGeometry(r, LITE ? 1 : 4).deleteAttribute('uv').deleteAttribute('normal'), 1e-4), p = g.attributes.position, v = new THREE.Vector3(), cut = new THREE.Vector3(Math.cos(seed), .18, Math.sin(seed)).normalize();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiplyScalar(1 / r); const n = Math.sin(v.x * 2.3 + seed) * Math.cos(v.z * 2.1 - seed) * .13 + Math.sin(v.y * 3.7 + v.x * 3.1 + seed * 2) * .06 + Math.sin(v.z * 7 + v.y * 5 + seed) * .018, d = v.dot(cut); v.multiplyScalar(1 + n - Math.max(0, d - .72) * .8 - .07 * Math.exp(-((d - .15) ** 2) * 900)); p.setXYZ(i, v.x * r, v.y * r * sy, v.z * r); }
  g.computeVertexNormals(); const q = finish(g.toNonIndexed().translate(x, y, z), hex, 0, -1), c = q.attributes.color, w = q.attributes.position; if (c) for (let i = 0; i < c.count; i++) { const k = .5 + .5 * Math.min(1, Math.max(0, (w.getY(i) - y + r * sy * .55) / (r * sy))) + .1 * Math.sin(w.getX(i) * 5 + w.getZ(i) * 4); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return q;
};
/* Table Mountain sandstone: a block broken off along its bedding and joints. Flat faces, sharp but worn edges, a ledge or two where a soft bed has gone. */
const block = (r, sy, x, y, z, seed, beds = 3) => {   // each bed is one seven-sided slab, a little offset from the one below: crisp for very few triangles, because there are thousands of these
  const pos = [], K = 7, tri = (...v) => { for (const p of v) pos.push(...p); }; let y0 = -r * sy; const all = r * sy * 1.9;
  for (let b = 0; b < beds; b++) { const h = all * (.75 + h2(b, seed) * .5) / beds, w = r * (1 - b * .07 - h2(b, seed + 1) * .16), ox = (h2(b, seed + 2) - .5) * r * .16, oz = (h2(b, seed + 3) - .5) * r * .16, tip = (h2(b, seed + 4) - .5) * .1;
    const ring = (k, up) => Array.from({ length: K }, (_, i) => { const a = (i + (h2(i, seed + 7) - .5) * .7) / K * 6.283, q = w * k * (.78 + h2(i, seed + 11) * .4); return [x + ox + Math.cos(a) * q, y + y0 + up * h + tip * Math.cos(a) * w * up, z + oz + Math.sin(a) * q * .84]; }), lo = ring(.97, 0), hi = ring(1, .82), top = ring(.88, 1);
    for (let i = 0; i < K; i++) { const j = (i + 1) % K; tri(lo[i], hi[i], lo[j]); tri(lo[j], hi[i], hi[j]); tri(hi[i], top[i], hi[j]); tri(hi[j], top[i], top[j]); }
    for (let i = 1; i < K - 1; i++) tri(top[0], top[i + 1], top[i]); y0 += h * .97; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return finish(g, 0xffffff, 0, -1);
};
const paddle = (w, h, d, x, y, z, yaw, tilt, hex, sway = 0) => { const g = new THREE.SphereGeometry(0.5, LITE ? 4 : 7, LITE ? 3 : 5).scale(w, h, d).translate(0, h / 2, 0).rotateZ(tilt).rotateY(yaw).translate(x, y, z); g.deleteAttribute('uv'); return finish(g, hex, 0, sway); };

let SPECIES = null;
export function plants() {
  if (SPECIES) return SPECIES; LITE = true; const light = species(); LITE = false; SPECIES = species(); for (const k in SPECIES) if (!/^(rock|tuft|goldgrass|cane)$/.test(k)) SPECIES[k].lite = light[k].geo; return SPECIES;
}
function species() {
  const S = {}, add = (id, geo, shadow = true, small = false) => { S[id] = { geo, shadow, small }; };
  const G = { broad: [0x4f7336, 0x5f8440, 0x436530], pine: [0x3f5c32, 0x4b6a38, 0x35502c], gum: [0x6d8560, 0x7c9269, 0x5e7655], trop: [0x2f6b2e, 0x3d7f35, 0x286027] };
  // the Cape
  add('pine', M(trunk(0.4, 0.22, 8.8, 0x6a4c38, 0.5), limb(0.14, 3, 0x6a4c38, 7.4, 0.6, 0.9), limb(0.14, 3, 0x6a4c38, 7.6, 2.9, 0.9), limb(0.12, 2.8, 0x6a4c38, 7.8, 4.8, 0.95), crown(0.5, 9.9, 0, 5.2, 1.7, 5, 30, 3.1, G.pine, 2, 3, 0.78)));
  /* the plantation pine: a tall straight stem, bare and snagged below where the light is gone, whorls of level branches above, each carrying its own tufts of needles */
  { const bark = 0x574a40, H = 17.5, parts = [trunk(.4, .13, H, bark, .35, 9)]; if (!LITE) for (let i = 0; i < 5; i++) parts.push(limb(.045, .7 + h2(i, 301) * .9, 0x54473c, 2.6 + i * .95, i * 2.4, 1.35));
    for (let i = 0; i < 17; i += LITE ? 2 : 1) { const t = i / 16, y = 7.4 + t * 9.4, L = (3.7 - 2.7 * t * t) * (.75 + h2(i, 303) * .45), yaw = i * 2.39996 + .4, tilt = 1.42 - .5 * t, lean = .35 * (y / H) ** 2; parts.push(limb(.085 - .045 * t, L, bark, y, yaw, tilt).translate(lean, 0, 0)); for (const [f, r] of LITE ? [[.7, 1.5]] : L > 2 ? [[.95, 1.15], [.55, .85]] : [[.9, 1]]) parts.push(crown(lean + Math.sin(tilt) * L * f * Math.cos(yaw), y + Math.cos(tilt) * L * f + .15, -Math.sin(tilt) * L * f * Math.sin(yaw), r, r * .5, r, LITE ? 5 : 11, LITE ? 1.5 : 1.15, G.pine, 2, 310 + i * 3 + f, 0)); }
    parts.push(crown(.36, H + .1, 0, .75, 1.1, .75, 11, 1.05, G.pine, 2, 371, .5)); add('tallpine', M(...parts)); }
  { const parts = [trunk(.055, .02, 2.7, 0x574a40, .05, 5)]; for (let i = 0; i < 13; i++) { const t = i / 12, y = .35 + t * 2.2, L = 1.15 * (1 - t * .8), yaw = i * 2.39996; parts.push(crown(Math.cos(yaw) * L * .7, y + L * .22, -Math.sin(yaw) * L * .7, .5 - .2 * t, .3, .5 - .2 * t, 5, .72, [0x2f5a34, 0x3d6b3c, 0x27502d], 2, 401 + i, 0)); } add('youngpine', M(...parts), true, true); }
  { const L = [0x9dac94, 0xb0bfa6, 0x8a9b84], at = [[0, 6.1, 0, .95, 1.35], [1.05, 5, .3, .85, 1.1], [-.95, 5.2, .55, .85, 1.1], [.1, 4.9, -1.1, .85, 1.1], [.35, 4.3, 1.15, .8, .95], [-1.15, 4.1, -.55, .8, .95], [1.1, 3.9, -.75, .75, .9]];   // branches held up like a candlestick, each with its own silver brush of leaves
    add('silver', M(trunk(.2, .1, 5.4, 0x857b6d, .12), at.slice(1).map(([x, y, z], i) => limb(.075, 2, 0x857b6d, y - 1.9, -Math.atan2(z, x), .62)), at.flatMap(([x, y, z, r, h], i) => crown(x, y, z, r, h, r, 15, .95, L, 1, 5 + i * 7, .45)))); }
  add('milkwood', M(grown(0x5d5046, [0x3f5b33, 0x4a6a3a, 0x36502d], 8, { H: 1.3, r: .3, lean: .5, arms: 6, L: 2.1, rise: .7, flat: .6, tuft: 1.3, per: 6 })));
  // the Highveld
  add('jacaranda', M(grown(0x5c4a3c, [0x8a6fc4, 0x9d82d4, 0x7a5fb4, 0x6f7f55], 11, { H: 3, r: .3, lean: .3, arms: 5, L: 3.4, rise: .85, flat: .8, tuft: 1.55, per: 5, cell: 1 })));
  add('thorn', M(grown(0x54463a, [0x7c8a48, 0x8b9852, 0x6a783e], 13, { H: 2.8, r: .24, lean: -.4, arms: 5, L: 3, rise: .62, flat: .28, tuft: 1.45, per: 4, cell: 2 })));
  add('gum', M(grown(0xcdbfa8, G.gum, 17, { H: 8.6, r: .36, lean: .7, arms: 5, L: 3.9, rise: 1.7, tuft: 1.6, per: 5, cell: 2, drop: .22 })));
  add('oak', M(grown(0x574434, G.broad, 23, { H: 2.9, r: .36, arms: 5, L: 2.9, rise: .95, tuft: 1.5, per: 5 })));
  // the subtropical coast
  add('palm', M(trunk(0.3, 0.17, 9, 0x8a7862, 1.1, 8), LITE ? rosette(1.1, 8.95, 0, 15, 3.6, 0.95, 2.1, 4.1, [0x4f7434, 0x5d833b, 0x426630], 1) : [...feathers(1.1, 8.95, 0, 20, 3.7, .78, 2.3, 4.2, [0x4f7434, 0x5d833b, 0x426630], 1), ...feathers(1.1, 8.7, 0, 9, 2.3, .5, -.5, 2.2, [0x8a7448, 0x776340], 4, 9)], blob(0.32, 1.3, 1.1, 8.7, 0, 0x6d5630, 1)));
  add('banana', M(trunk(0.17, 0.12, 2.3, 0x7f8a4e), rosette(0, 2.2, 0, 8, 2.6, 0.95, 2.3, 2.7, [0x4f8a35, 0x62a03f, 0x437a2f], 2, 0.25), trunk(0.14, 0.1, 1.5, 0x7f8a4e, 0.8), rosette(0.8, 1.45, 0, 6, 2, 0.8, 1.9, 2.1, [0x4f8a35, 0x62a03f], 5, 0.25)));
  add('flatcrown', M(grown(0x75685a, [0x4a8038, 0x5a9443, 0x3d6f30], 29, { H: 5.6, r: .34, lean: .4, arms: 6, L: 4, rise: .5, flat: .22, tuft: 1.75, per: 4 })));
  add('mango', M(grown(0x4c4036, G.trop, 31, { H: 2, r: .36, arms: 6, L: 2.7, rise: 1.1, tuft: 1.55, per: 6 })));
  // succulents and shrubs
  add('aloe', M(trunk(0.13, 0.11, 0.9, 0x6b5a45), rosette(0, 0.85, 0, 15, 0.95, 0.17, 0.85, 0.55, [0x6f8a66, 0x82997a, 0x5e7a58], 3, 0.6, 4), paddle(0.09, 0.95, 0.09, 0, 1.2, 0, 0, 0.08, 0x6b5a45), paddle(0.2, 0.6, 0.2, -0.06, 1.95, 0, 0, 0.05, 0xd9572b), paddle(0.15, 0.45, 0.15, 0.24, 1.55, 0.1, 0, -0.3, 0xe2702f)), true, true);
  add('cactus', M(paddle(0.62, 0.85, 0.16, 0, 0, 0, 0.2, 0, 0x5f8a55), paddle(0.55, 0.75, 0.15, 0.12, 0.72, 0, 0.7, -0.35, 0x6b965f), paddle(0.5, 0.7, 0.14, -0.15, 0.74, 0.03, -0.3, 0.45, 0x5a8450), paddle(0.42, 0.55, 0.13, 0.42, 1.28, 0.1, 1.2, -0.5, 0x74a067), paddle(0.4, 0.55, 0.13, -0.42, 1.3, 0, 0.1, 0.3, 0x6b965f), paddle(0.55, 0.7, 0.15, 0.5, 0, 0.3, 1.1, -0.45, 0x5f8a55), paddle(0.12, 0.16, 0.12, 0.62, 1.8, 0.12, 0, 0, 0xc7413f), paddle(0.12, 0.16, 0.12, -0.55, 1.82, 0, 0, 0, 0xc7413f)), true, true);
  add('euphorbia', M(...[0, 1, 2, 3, 4, 5, 6].map(i => paddle(0.26, 2.3 + h2(i, 61) * 1.3, 0.26, Math.cos(i * 0.9) * 0.4, 0.5, Math.sin(i * 0.9) * 0.4, i * 0.9, -0.22, i % 2 ? 0x587a4a : 0x648853)), trunk(0.3, 0.26, 0.9, 0x6d5f4c)), true, true);
  add('spekboom', M(crown(0, 0.7, 0, 0.95, 0.75, 0.95, 14, 0.75, [0x7ea055, 0x8fb163, 0x6d8d49], 1, 37, 0.8)), false, true);
  add('shrub', M(crown(0, 0.45, 0, 0.9, 0.55, 0.9, 12, 0.8, [0x74804a, 0x848f56, 0x656f40], 2, 41, 0.75)), false, true);
  add('bush', M(crown(0, 0.6, 0, 1, 0.75, 1, 14, 0.9, [0x3f7434, 0x4f883d, 0x35652d], 1, 43, 0.8)), false, true);
  add('bougain', M(crown(0, 0.95, 0, 1.3, 1.05, 1.2, 18, 0.95, [0xc62f78, 0xd84a8f, 0xb02468, 0x4f7d3a], 1, 47, 0.75)), false, true);
  add('protea', M(crown(0, 0.7, 0, 0.9, 0.75, 0.9, 12, 0.8, [0x5b7048, 0x6a8054, 0x4d613d], 1, 53, 0.78), ...[[0.2, 1.4, 0.1], [-0.4, 1.2, -0.2], [0.45, 1.1, -0.35]].map(([x, y, z], i) => paddle(0.24, 0.3, 0.24, x, y, z, 0, 0, i ? 0xe5a2ab : 0xd77889, .3))), false, true);
  const tuft = (hexes, h, w, seed) => M(...[0, 1, 2].map(i => { const g = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0).rotateY(i * 1.047 + seed), f = finish(g, hexes[i % hexes.length], 3, y => y / h), n = f.attributes.normal, c = f.attributes.color, p = f.attributes.position; for (let v = 0; v < n.count; v++) { n.setXYZ(v, 0, 1, 0); const k = 0.5 + 0.5 * p.getY(v) / h; c.setXYZ(v, c.getX(v) * k, c.getY(v) * k, c.getZ(v) * k); } return f; }));
  add('tuft', tuft([0xb0a566, 0xa09a5a], 0.95, 1.1, 0), false, true); add('goldgrass', tuft([0xd2b468, 0xc2a357], 1.05, 1.15, 0.3), false, true); add('cane', tuft([0x7fae4a, 0x92bd57], 2.1, 1.5, 0.6), false, true); add('log', M(trunk(.3, .24, 5.4, 0x6a5642, .2, 9).rotateZ(1.5).translate(2.6, .24, 0), trunk(.09, .05, 1.1, 0x5c4a38, .1, 6).rotateX(.9).translate(.9, .35, .1), crown(-.6, .34, .1, .7, .16, .32, 5, .5, [0x5d7c3a, 0x6f8c46], 1, 91, .5)), true); add('fern', M(rosette(0, 0.05, 0, 9, 0.95, 0.3, 0.9, 0.8, [0x4c8a3a, 0x5d9c45], 7, 0.3, 4)), false, true);
  // Only actual solid rock species contribute physical proxy bounds. Leaves, shrubs and trunks are unchanged.
  { const rock = [block(1.15, .62, 0, .3, 0, 17), block(.55, .5, 1.05, .1, .45, 23, 1)], granite = [boulder(1.3, .78, 0, .45, 0, 0xb3a898, 19)];
    for (const [sp, parts] of [['rock', rock], ['granite', granite]]) { const solid = parts.map(g => new THREE.Box3().setFromBufferAttribute(g.attributes.position)); add(sp, M(...parts)); S[sp].solid = solid; } }
  add('snag', M(trunk(0.24, 0.1, 6, 0x4a433c, 0.4), limb(0.09, 2.4, 0x4a433c, 3.8, 0.4, 0.9), limb(0.08, 2, 0x4a433c, 3.1, 3.3, 0.9)));
  return S;
}
// Which plants stand where, per city. Lists are [species, weight]; `null` keeps the ground open.
export const PLANTING = {
  karoo: { wood: [['thorn', 5], ['gum', 2]], garden: [['gum', 3], ['thorn', 3], ['palm', 1]], open: [['thorn', 1]], low: [['shrub', 6], ['aloe', 2], ['spekboom', 2], ['cactus', 1]], tuft: 'goldgrass', coast: [['thorn', 1]], street: ['gum', 'thorn', 'palm'] },
  bushveld: { wood: [['thorn', 6], ['flatcrown', 3], ['mango', 1]], garden: [['jacaranda', 3], ['mango', 3], ['flatcrown', 2], ['palm', 1]], open: [['thorn', 7], ['flatcrown', 2]], low: [['bush', 5], ['shrub', 4], ['aloe', 2]], tuft: 'goldgrass', coast: [['palm', 1]], street: ['jacaranda', 'flatcrown'] },
  cape: { wood: [['tallpine', 9], ['pine', 2], ['gum', 2], ['oak', 2], ['milkwood', 2], ['silver', 1]], garden: [['oak', 4], ['milkwood', 2], ['palm', 2], ['pine', 2], ['silver', 1]], open: [['milkwood', 2], ['pine', 3], ['gum', 1]], low: [['shrub', 6], ['protea', 3], ['spekboom', 3], ['aloe', 3], ['cactus', 2], ['euphorbia', 1]], tuft: 'tuft', coast: [['milkwood', 3], ['palm', 2]], street: ['oak', 'palm', 'milkwood'] },
  highveld: { wood: [['tallpine', 4], ['gum', 4], ['oak', 4], ['jacaranda', 3], ['thorn', 2]], garden: [['jacaranda', 5], ['oak', 5], ['gum', 1], ['thorn', 1]], open: [['thorn', 5], ['gum', 2], ['oak', 2]], low: [['shrub', 5], ['aloe', 2], ['bush', 3]], tuft: 'goldgrass', coast: [['oak', 1]], street: ['jacaranda', 'oak', 'jacaranda'] },
  coast: { wood: [['flatcrown', 4], ['mango', 4], ['palm', 2], ['banana', 3]], garden: [['mango', 3], ['palm', 4], ['flatcrown', 2], ['banana', 3]], open: [['flatcrown', 3], ['banana', 3], ['palm', 3]], low: [['bush', 5], ['fern', 4], ['bougain', 2], ['banana', 2]], tuft: 'cane', coast: [['palm', 5], ['banana', 2]], street: ['palm', 'flatcrown', 'palm'] }
};
/* What grows where nobody planted anything. tree: chance of one anywhere, grove: chance inside a grove, from: how rare groves are (0..1), low / tuft / rock: chances of the rest.
   Cape mountains are fynbos with trees only in the kloofs; the Highveld and the Drakensberg are grass; thorn trees belong to the bushveld. */
const VELD = {
  cape: { tree: .0008, grove: .07, from: .7, trees: [['milkwood', 3], ['pine', 2], ['silver', 2]], low: .3, lows: [['shrub', 9], ['protea', 6], ['bush', 2], ['aloe', .25]], tuft: .2, top: 620 },
  highveld: { tree: .0012, grove: .05, from: .72, trees: [['thorn', 5], ['gum', 3]], low: .025, lows: [['shrub', 6], ['bush', 2], ['aloe', 1]], tuft: .2, top: 1900 },
  berg: { tree: .0003, grove: .1, from: .76, trees: [['oak', 4], ['thorn', 1], ['snag', .3]], low: .03, lows: [['shrub', 5], ['bush', 3], ['protea', 1.4], ['aloe', .4]], tuft: .26, top: 2000 },
  bushveld: { tree: .035, grove: .09, from: .5, trees: [['thorn', 6], ['flatcrown', 3], ['snag', .3]], low: .1, lows: [['bush', 6], ['shrub', 4], ['aloe', 1]], tuft: .16, top: 2200 },
  coast: { tree: .012, grove: .14, from: .52, trees: [['flatcrown', 6], ['mango', 2], ['banana', 1.4], ['palm', .5]], low: .16, lows: [['bush', 7], ['fern', 3], ['aloe', .6]], tuft: .14, top: 1200 },
  karoo: { tree: .0004, grove: .02, from: .78, trees: [['thorn', 1]], low: .1, lows: [['shrub', 8], ['spekboom', 2], ['aloe', 1], ['cactus', .15]], tuft: .06, top: 2500 }
};
/* one spot of veld: what stands there, or null. r: 0..1, q: 0..1 for the kind, grove: 0..1 smooth noise. Steep ground turns to rock. */
export function veld(style, h, slope, r, q, grove) {
  const V = VELD[style] || VELD.cape, rock = .006 + Math.min(.3, slope * slope * .3), steep = Math.max(0, 1 - Math.max(0, slope - .45) * 1.6), wood = h < V.top && slope < .75 ? (grove > V.from ? V.grove : V.tree) : 0;
  if ((r -= rock) < 0) return 'rock'; if ((r -= wood) < 0) return choose(V.trees, q); if ((r -= V.low * steep) < 0) return choose(V.lows, q); if ((r -= V.tuft * steep) < 0) return 'tuft'; return null;
}
export const choose = (list, r) => { let s = 0; for (const e of list) s += e[1]; r *= s; for (const e of list) if ((r -= e[1]) < 0) return e[0]; return list[0][0]; };

/* Grass around the player: a wrapping grid of tufts. Moving one cell only rewrites the row that wrapped, so the cost stays flat however far you walk. */
/* a clump of real blades: thin, bent over, dark at the root, with a seed head on the tall ones */
export function clump() {
  const P=[], K=[], W=[], O=[], N=[];
  // 43 triangles per closer, more densely populated clump; no identical seed head.
  // Narrow, varied blades with smooth three-section bends and biased leaf normals.
  for(let b=0;b<13;b++){
    let seed=0;const ribbon=grassBlade(()=>h2(b+917,++seed+49),
      {height:1,spread:.12,width:.006,lean:.55,index:b});
    ribbon.triangles((verts,ts)=>{
      for(let i=0;i<3;i++){P.push(...verts[i]);K.push(...ribbon.color(ts[i]));N.push(...ribbon.normal(ts[i]));W.push(ts[i]*ts[i]);O.push(...ribbon.root);}
    },b<2?3:2);
  }
  const g=new THREE.BufferGeometry(), n=P.length/3;
  for(const [k,v,s] of [['position',P,3],['normal',N,3],['color',K,3],['uv',new Float32Array(n*2).fill(.1),2],['aSway',W,1],['aRoot',O,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(v,s));
  return g;
}
export class GrassField {
  constructor(n = 116, cell = 0.62, blades = false) {
    this.n = n; this.cell = cell; this.blades = blades; this.eye = blades ? { value: new THREE.Vector4() } : windU.uEye; this.cx = NaN; this.cz = NaN; this.key = ''; const h = 1, parts = [0, 1].map(i => { const g = finish(new THREE.PlaneGeometry(1.25, h).translate(0, h / 2, 0).rotateY(i * 1.571 + 0.4), 0xffffff, 3, y => y), no = g.attributes.normal, c = g.attributes.color, p = g.attributes.position; for (let v = 0; v < no.count; v++) { no.setXYZ(v, 0, 1, 0); const k = 0.62 + 0.4 * p.getY(v); c.setXYZ(v, k, k, k); } return g; });
    this.mesh = new THREE.InstancedMesh(blades ? clump() : M(parts), foliageMaterial({ field: true, blades, eye: this.eye }), n * n); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.castShadow = false; this.mesh.name = 'grass'; this.count = 0; this.reach=0; const pos=this.mesh.geometry.attributes.position;for(let i=0;i<pos.count;i++)this.reach=Math.max(this.reach,Math.hypot(pos.getX(i),pos.getZ(i)));
  }
  /* w: { height(x,z), kind(x,z) -> 0 none .. 1 full }, look: identity.grass */
  /* Persistent coarse grass is always full-sized near the player; detail density retires by stable clump coverage, never by sinking.
     A new look or new ground under it (key) is written a few rows a frame, nearest first. After a jump nothing standing is right, so it is cleared and grows back the same way. */
  update(x, z, ox, oz, w, look, key) {
    const n = this.n, s = this.cell, cx = Math.floor(x / s), cz = Math.floor(z / s), half = n >> 1, all = !(Math.abs(cx - this.cx) < n && Math.abs(cz - this.cz) < n); if (all) { this.ax = ox; this.az = oz; }   // written relative to an anchor, so a floating-origin rebase only moves the mesh
    this.mesh.position.set(this.ax - ox, 0, this.az - oz); this.eye.value.set(x - this.ax, z - this.az, n * s * 0.5, 0);
    if (all) { this.mesh.instanceMatrix.array.fill(0); if (!this.mesh.instanceColor) this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); } const fresh=all||key!==this.key;if(fresh)this.todo={from:cz,i:0};this.key=key; if (!all && cx === this.cx && cz === this.cz && !this.todo) return; const px = this.cx, pz = this.cz;
    const tip = col(look.tip), root = col(look.root), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sv = new THREE.Vector3(), c = new THREE.Color(), im = this.mesh;
    const put = (gx, gz) => { const slot = ((gz % n + n) % n) * n + (gx % n + n) % n, r1 = h2(gx, gz), r2 = h2(gx + 911, gz - 377), X = (gx + r1) * s, Z = (gz + r2) * s, patch = h2(Math.floor(gx / 9), Math.floor(gz / 9)) * 0.5 + h2(Math.floor(gx / 3) + 7, Math.floor(gz / 3)) * 0.5, k = w.kind(X, Z); let hgt = 0;
      if (k > 0 && r1 < look.cover * (0.45 + patch * 0.9) * Math.min(1, k + 0.2)) hgt = look.h * (k < 0.5 ? 0.3 : 0.6 + patch * 0.9) * (0.7 + r2 * 0.6);
      if (this.blades) { const soft = Math.min(1, Math.max(0, (this.lump(X, Z) - .3) * 3.2)), full = Math.min(1, look.cover * 1.15) * (k < .5 ? .92 : .35 + .65 * soft); hgt = k > .1 && r1 < full ? look.h * (k < .5 ? .26 : .55 + .75 * soft) * (.65 + r2 * .7) : 0; }
      let wide = hgt ? (.75 + r2 * .5) * (this.blades ? 1 : Math.min(1, .42 + hgt * 1.1)) : 0; if(hgt&&w.clear&&!w.clear(X,Z,(this.reach+(this.blades?.08:.19))*wide+(this.blades?0:.8*hgt))){wide=0;hgt=0;} const y = hgt ? w.height(X, Z) : 0; im.setMatrixAt(slot, M4.compose(p.set(X - this.ax, y - (this.blades ? .012 : .03), Z - this.az), q.setFromAxisAngle(up, r1 * 6.283), sv.set(wide, hgt, wide))); c.copy(root).lerp(tip, 0.35 + patch * 0.4 + r2 * 0.25); im.setColorAt(slot, c); };
    /* Fill a bounded coarse patch underneath the player immediately. The existing
       nearest-first row budget then fills the surrounding field, and fine blades
       remain progressive. Do not double the full-grid startup workload. */
    if(fresh&&!this.blades){const radius=Math.min(5,half-1);for(let gz=cz-radius;gz<=cz+radius;gz++)for(let gx=cx-radius;gx<=cx+radius;gx++)put(gx,gz);}
    if (!all && (cx !== px || cz !== pz)) for (let gz = cz - half; gz < cz + half; gz++) for (let gx = cx - half; gx < cx + half; gx++) if (gx < px - half || gx >= px + half || gz < pz - half || gz >= pz + half) put(gx, gz);
    if (this.todo) { const T = this.todo, t0 = performance.now(); do { const k = T.i++, gz = T.from + (k & 1 ? -1 - (k >> 1) : k >> 1); if (gz >= cz - half && gz < cz + half) for (let gx = cx - half; gx < cx + half; gx++) put(gx, gz); } while (T.i < n * 2 && performance.now() - t0 < 1.2); if (T.i >= n * 2) this.todo = null; }
    this.cx = cx; this.cz = cz; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  }
  /* smooth thick and thin places, 0 to 1 */
  lump(x, z) { const u = x / 2.7, v = z / 2.7, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return (h2(i, j) * (1 - s) + h2(i + 1, j) * s) * (1 - t) + (h2(i, j + 1) * (1 - s) + h2(i + 1, j + 1) * s) * t; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
