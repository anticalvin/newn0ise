// The city beyond the streamed tiles: every building with real volume as one turned box in its own wall and roof colour, drawn in a single instanced call.
// 16 bytes each, written by tools/world/blocks.mjs, sorted by tile: x, z (m), ground (dm), height (dm) as int16; width, depth (half metres), turn (1/255 of half a turn), kind; wall rgb, roof (index).
// A tile whose own buildings are on screen is left out; the list is only rebuilt when that set changes.
import * as THREE from 'three';
import { GROUND, AIR, FIELD_GLSL, gateSun } from './ground.js';
export const BYTES = 16, ROOFS = [0x8a5a44, 0x9a4f38, 0x6e6f70, 0x8d8b86, 0xb4b1a8, 0x5b5f63, 0xa39a88, 0x7a6a58], KINDS = { house: 0, block: 1, tower: 2, shed: 3 };
/* a box with a ridge that stays flat unless the building is a house: `position.y` 0..1 is the wall, 2 marks the ridge */
function box() {
  const q = [], face = (...v) => { for (const i of [0, 1, 2, 0, 2, 3]) q.push(...v[i]); }, tri = (...v) => { for (const p of v) q.push(...p); }, h = .5;
  face([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h]); face([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h]); face([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h]); face([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h]);
  face([-h, 1, h], [h, 1, h], [h, 2, 0], [-h, 2, 0]); face([h, 1, -h], [-h, 1, -h], [-h, 2, 0], [h, 2, 0]); tri([h, 1, h], [h, 1, -h], [h, 2, 0]); tri([-h, 1, -h], [-h, 1, h], [-h, 2, 0]);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); return g;
}
const SECTOR = 4;   // km: the city is cut into squares, so the part behind you is not drawn, and a street that loads only rewrites its own square
export class Blocks {
  constructor(buffer) {
    this.i16 = new Int16Array(buffer); this.u8 = new Uint8Array(buffer); const n = this.count = buffer.byteLength / BYTES; this.ranges = [];
    let key = '', at = 0; for (let i = 0; i < n; i++) { const k = Math.floor(this.i16[i * 8] / 1000) + '_' + Math.floor(this.i16[i * 8 + 1] / 1000); if (k !== key) { if (key) this.ranges.push([key, at, i]); key = k; at = i; } } if (key) this.ranges.push([key, at, n]);
    this.mesh = new THREE.Group(); this.mesh.name = 'distant city'; this.mat = material(); this.lampMat = lampPoints(); const by = new Map();
    for (const r of this.ranges) { const [x, z] = r[0].split('_').map(Number), k = Math.floor(x / SECTOR) + '_' + Math.floor(z / SECTOR); if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
    this.sectors = [...by.values()].map(ranges => this.sector(ranges)); this.stamp = ''; this.tally();
  }
  sector(ranges) {
    const n = ranges.reduce((a, r) => a + r[2] - r[1], 0), g = box(), s = { ranges, stamp: null, pos: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), size: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), tint: new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true), lp: new THREE.BufferAttribute(new Float32Array(n * 3), 3) };
    g.setAttribute('iPos', s.pos); g.setAttribute('iSize', s.size); g.setAttribute('iTint', s.tint); g.instanceCount = 0;
    // after dark: one street lamp by each building, a point of light that never gets smaller than a pixel or two
    s.lamps = new THREE.BufferGeometry(); s.lamps.setAttribute('position', s.lp); s.points = new THREE.Points(s.lamps, this.lampMat); s.points.visible = false; s.points.name = 'distant street lights';
    const A = this.i16, b = new THREE.Box3(), v = new THREE.Vector3(); for (const [, from, to] of ranges) for (let i = from; i < to; i++) { const q = i * 8; b.expandByPoint(v.set(A[q], A[q + 2] / 10 - 5, A[q + 1])); v.y += 5 + Math.max(12, A[q + 3] / 10 * 1.3 + 40); b.expandByPoint(v); } b.expandByVector(v.set(130, 0, 130));
    g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); s.lamps.boundingSphere = g.boundingSphere.clone();
    s.mesh = new THREE.Mesh(g, this.mat); s.mesh.name = 'distant city part'; s.mesh.add(s.points); this.mesh.add(s.mesh); this.fill(s, new Set()); return s;
  }
  fill(s, skip) {
    const P = s.pos.array, S = s.size.array, T = s.tint.array, L = s.lp.array, A = this.i16, B = this.u8; let k = 0;
    for (const [key, a, b] of s.ranges) if (!skip.has(key)) for (let i = a; i < b; i++, k++) { const q = i * 8, r = i * 16, o = k * 4; P[o] = A[q]; P[o + 1] = A[q + 2] / 10; P[o + 2] = A[q + 1]; P[o + 3] = A[q + 3] / 10; S[o] = B[r + 8] / 2; S[o + 1] = B[r + 9] / 2; S[o + 2] = B[r + 10] / 255 * Math.PI; S[o + 3] = B[r + 11] * 8 + B[r + 15]; T[o] = B[r + 12]; T[o + 1] = B[r + 13]; T[o + 2] = B[r + 14]; T[o + 3] = 255; const c = Math.cos(S[o + 2]), sn = Math.sin(S[o + 2]), off = (i & 1 ? 1 : -1) * (S[o + 1] / 2 + 5); L[k * 3] = P[o] - sn * off; L[k * 3 + 1] = P[o + 1] + 7.5; L[k * 3 + 2] = P[o + 2] + c * off; }
    s.shown = k; for (const a of [s.pos, s.size, s.tint, s.lp]) a.needsUpdate = true; s.mesh.geometry.instanceCount = k; s.lamps.setDrawRange(0, k); s.mesh.visible = k > 0;
  }
  tally() { this.shown = this.sectors.reduce((a, s) => a + s.shown, 0); }
  update(w) {
    this.mesh.position.set(-w.origin.x, 0, -w.origin.z); const night = GROUND.uNight.value > .35; if (night !== this.night) { this.night = night; for (const s of this.sectors) s.points.visible = night; }
    const skip = new Set(); for (const t of w.tiles.values()) if (t.state === 'ready' && t.lod && t.lod !== 'far' && t.mBld?.userData.u.uFade.value > .9) skip.add(t.key); const all = [...skip].sort().join(); if (all === this.stamp) return; this.stamp = all;
    for (const s of this.sectors) { const cut = s.ranges.filter(r => skip.has(r[0])).map(r => r[0]).join(); if (cut === (s.stamp || '')) continue; s.stamp = cut; this.fill(s, skip); } this.tally();
  }
  dispose() { this.mesh.removeFromParent(); for (const s of this.sectors) { s.mesh.geometry.dispose(); s.lamps.dispose(); } this.mat.dispose(); this.lampMat.dispose(); }
}
function lampPoints() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: GROUND.uNight }, vertexShader: `uniform float uNight; varying vec3 vC;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); float d = -mv.z, r = fract(sin(position.x * 12.9898 + position.z * 78.233) * 43758.5453); vC = mix(vec3(1., .47, .13), vec3(.8, .88, 1.), step(.84, r)) * (.35 + .6 * fract(r * 7.)) * smoothstep(.35, .8, uNight) * mix(1., .16, smoothstep(1500., 9000., d)); gl_PointSize = clamp(5200. / d, 1.7, 7.); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * (1. - smoothstep(.2, 1., r)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
function material() {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'geo-blocks-2';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, GROUND, { uRoof: { value: ROOFS.map(c => new THREE.Color(c)) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iPos, iSize, iTint; varying vec3 vP, vT; varying vec2 vWall; varying float vUp, vTop, vRoof, vKind, vSeed;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', `
        float kind = floor(iSize.w / 8.), ridge = kind < .5 ? iSize.y * .28 : 0.; float c = cos(iSize.z), s = sin(iSize.z);
        vec3 transformed = vec3(position.x * iSize.x, position.y < .5 ? -4. : iPos.w + (position.y > 1.5 ? ridge : 0.), position.z * iSize.y);
        vWall = vec2(0., transformed.y); vUp = position.y; transformed.xz = vec2(transformed.x * c - transformed.z * s, transformed.x * s + transformed.z * c); transformed += vec3(iPos.x, iPos.y, iPos.z);
        vP = transformed; vT = iTint.rgb * iTint.rgb; vTop = iPos.w; vRoof = iSize.w - kind * 8.; vKind = kind; vSeed = fract(sin(iPos.x * 12.9898 + iPos.z * 78.233) * 43758.5453);`);
    sh.fragmentShader = gateSun(sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform vec3 uRoof[8]; varying vec3 vP, vT; varying vec2 vWall; varying float vUp, vTop, vRoof, vKind, vSeed; float lit = 0.;\nfloat bh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n' + FIELD_GLSL)
      .replace('#include <normal_fragment_begin>', 'vec3 fN = normalize(cross(dFdx(vP), dFdy(vP))); vec3 normal = normalize((viewMatrix * vec4(fN, 0.)).xyz); normal *= sign(dot(normal, normalize(vViewPosition))); vec3 nonPerturbedNormal = normal;')
      .replace('#include <color_fragment>', `
        { vec3 n = cross(dFdx(vP), dFdy(vP)); float up = abs(normalize(n).y); vec3 col = vT;
          if (up > .5) { col = uRoof[int(vRoof + .5)] * (.8 + .3 * vSeed); }
          else { vec2 t = normalize(vec2(-n.z, n.x) + 1e-5); float u = dot(vP.xz, t), y = vWall.y; vec2 q = vec2(u / 3.1, y / 3.3), fw = fwidth(q), id = floor(q), f = abs(fract(q) - .5); float fade = smoothstep(.35, 1.1, max(fw.x, fw.y));
            float w = (1. - smoothstep(.27, .27 + fw.x, f.x)) * (1. - smoothstep(.24, .24 + fw.y, f.y)), share = vKind > 2.5 ? .05 : vKind < .5 ? .16 : .34; w *= step(vKind > 2.5 ? .85 : .06, bh(id + vSeed * 91.));
            /* past the distance where one window is a pixel, groups of windows, floor bands, bays and roof edges carry the building instead of a flat face */
            vec2 qb = vec2(u / 9.3 + vSeed * 3., y / 9.9), fb = fwidth(qb), ib = floor(qb), gb = abs(fract(qb) - .5); float gone = smoothstep(.3, .95, max(fb.x, fb.y)), tall = vKind < .5 || vKind > 2.5 ? 0. : smoothstep(9., 20., vTop), pick = bh(ib + vSeed * 53.), side = bh(vec2(floor(atan(n.x, n.z) * 1.3), vSeed * 71.));
            float band = (1. - smoothstep(.3, .3 + fb.y, gb.y)) * mix(1. - smoothstep(.4, .4 + fb.x, gb.x), 1., step(.5, side)), coarse = tall * mix(band * (.75 + .5 * pick), .72, gone);
            col *= mix(1. - .62 * w, 1. - mix(.62 * share, .5 * coarse, tall), fade); col *= .86 + .2 * side; col = mix(col, vec3(dot(col, vec3(.3, .59, .11))), .22 * fade);
            col *= mix(1., .7, smoothstep(vTop - 1.6, vTop - .9, y) * step(y, vTop) * (1. - gone)); col *= .74 + .26 * smoothstep(0., 11., y);
            float on = step(vKind < .5 ? .72 : .6, bh(id * 1.7 + vSeed * 37.)), onb = step(.42, bh(ib * 2.3 + vSeed * 19.)) * (.5 + pick); lit = mix(w * on * 1.5, mix(share, mix(band * onb * .8, share, gone), tall) * mix(.34, .62, tall), fade) * (vKind > 2.5 ? .3 : 1.); }
          diffuseColor.rgb = col; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * fogColor * .3 + lit * uNight * mix(vec3(1., .72, .4), vec3(.86, .92, 1.), step(.66, vSeed));').replace('#include <fog_fragment>', AIR), 'vP'); };
  return m;
}
