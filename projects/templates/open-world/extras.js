import {crowdLegGeometry} from './crowd-gait.js';
// Everybody past the nearest twenty. The same bodies as the ones beside you (looks.js, dressed by the character builder), boiled down once to a few thousand and a few hundred triangles,
// so the woman in the long skirt two streets away is a woman in a long skirt and not a peg figure. One draw per body and level however many people wear it.
// The limbs turn in the vertex shader: each corner knows how much it belongs to an arm or a leg and how much to the part below the elbow or knee, and a person hands over eight angles.
// boil() and share() are pure sums over arrays, so node can test them.
import { ownShadows } from '../../../src/core/warm.js';
import * as THREE from 'three';
import { inShadow } from './ground.js';
import { dye } from './faces.js';

export const NEAR_FIGURE = 30, FINE = 72, COARSE = 150;
const SKIP = /cornea|lash|teeth|tongue|brow/i, LIMB = { L: 0, R: 1 }, HAIR = /hair|bob|short0|long0|afro|braid|pony|eye/i;
/* which moving part a bone belongs to: [limb 0-3 (arm left, arm right, leg left, leg right) or -1, below the elbow or knee] */
export const share = role => { const m = /^(up|low)(Arm|Leg)\.([LR])$/.exec(role || ''), e = /^(hand|foot)\.([LR])$/.exec(role || ''); return m ? [(m[2] === 'Leg' ? 2 : 0) + LIMB[m[3]], m[1] === 'low' ? 1 : 0] : e ? [(e[1] === 'foot' ? 2 : 0) + LIMB[e[2]], 1] : [-1, 0]; };
/* Corners that fall in one cell become one corner. V: { p, n, c, up, low } flat arrays of 3, 3, 3, 4, 1; tris: corner numbers; cell(i): the size of the cell at corner i. */
export const boil = (V, tris, cell) => finish(boilSteps(V, tris, cell));
const finish = g => { let r; while (!(r = g.next()).done); return r.value; }, SLICE = 700;   // corners between two looks at the clock
function* boilSteps(V, tris, cell) {
  const N = V.p.length / 3, to = new Int32Array(N), ids = new Map(), out = { p: [], n: [], c: [], up: [], low: [] }, cnt = [];
  for (let i = 0; i < N; i++) {
    if (i % SLICE === SLICE - 1) yield; const s = cell(i), k = Math.round(s * 1000) + '/' + Math.floor(V.p[i * 3] / s) + '/' + Math.floor(V.p[i * 3 + 1] / s) + '/' + Math.floor(V.p[i * 3 + 2] / s); let j = ids.get(k); if (j === undefined) { ids.set(k, j = cnt.length); cnt.push(0); out.p.push(0, 0, 0); out.n.push(0, 0, 0); out.c.push(0, 0, 0); out.up.push(0, 0, 0, 0); out.low.push(0); }
    to[i] = j; cnt[j]++; for (let a = 0; a < 3; a++) { out.p[j * 3 + a] += V.p[i * 3 + a]; out.n[j * 3 + a] += V.n[i * 3 + a]; out.c[j * 3 + a] += V.c[i * 3 + a]; } for (let a = 0; a < 4; a++) out.up[j * 4 + a] += V.up[i * 4 + a]; out.low[j] += V.low[i];
  }
  cnt.forEach((q, j) => { for (let a = 0; a < 3; a++) { out.p[j * 3 + a] /= q; out.c[j * 3 + a] /= q; } const l = Math.hypot(out.n[j * 3], out.n[j * 3 + 1], out.n[j * 3 + 2]) || 1; for (let a = 0; a < 3; a++) out.n[j * 3 + a] /= l; for (let a = 0; a < 4; a++) out.up[j * 4 + a] /= q; out.low[j] /= q; }); yield;
  const idx = [], had = new Set(); for (let t = 0; t < tris.length; t += 3) { if (t % (SLICE * 3) === 0 && t) yield; const a = to[tris[t]], b = to[tris[t + 1]], c = to[tris[t + 2]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join('/'); if (had.has(k)) continue; had.add(k); idx.push(a, b, c); }
  return { ...out, idx };
}
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
const pixels = new WeakMap(); function sampler(t) {
  const im = t?.image; if (!im || !(im.width || im.videoWidth)) return null; let d = pixels.get(im); if (!d) { try { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 128, 128); d = g.getImageData(0, 0, 128, 128).data; } catch { return null; } pixels.set(im, d); }
  const wrap=(v,mode)=>mode===THREE.ClampToEdgeWrapping?Math.max(0,Math.min(1,v)):mode===THREE.MirroredRepeatWrapping?(Math.abs(Math.floor(v))%2?1-(v-Math.floor(v)):v-Math.floor(v)):v-Math.floor(v);
  return (u, v) => { u=wrap(u,t.wrapS); v=wrap(v,t.wrapT); if (t.flipY) v = 1 - v; const i = (Math.min(127, v * 128 | 0) * 128 + Math.min(127, u * 128 | 0)) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
}
/* one body as two light geometries. T: a template of builderchars.js */
export const lighten = (T, skin = null) => finish(lightenSteps(T, skin));
export function* lightenSteps(T, skin = null) {
  const R = T.map, at = r => R[r].getWorldPosition(new THREE.Vector3()), hip = at('upLeg.L'), knee = at('lowLeg.L'), sh = at('upArm.L'), el = at('lowArm.L'), k = .88 / hip.y, L = T.look, roles = new Map(Object.entries(R).map(([r, b]) => [b, r])), slots = ['outer', 'top', 'suit', 'bottom', 'shoes', 'head'], v = new THREE.Vector3(), nv = new THREE.Vector3(), meshes = [];
  T.root.updateMatrixWorld(true);
  const bodies = []; T.root.traverse(m => { if (m.isMesh && m.visible && !SKIP.test(m.name)) bodies.push(m); });
  for (const m of bodies) {
    yield; const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, mat = [].concat(m.material)[0], tex = sampler(mat.map), alp = sampler(mat.alphaMap), n = P.count, V = { p: new Float32Array(n * 3), n: new Float32Array(n * 3), c: new Float32Array(n * 3), up: new Float32Array(n * 4), low: new Float32Array(n) }, a = new Float32Array(n).fill(1);
    const hair=m.userData.kind==='hair'||m.userData.kind==='groom'||m.name==='HairCap', groom=m.userData.kind==='groom', vertexColor=hair&&mat.vertexColors?g.attributes.color:null;
    const part = m.isSkinnedMesh ? m.skeleton.bones.map(b => { let q = b; while (q && !roles.has(q)) q = q.parent; return share(roles.get(q)); }) : null, nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), S = g.attributes.skinIndex, G = g.attributes.skinWeight, slot = m.userData.kind === 'clothes' ? slots.find(s => L[s]?.style === m.name) : null, col = mat.color;
    yield; for (let i = 0; i < n; i++) {
      if (i % SLICE === SLICE - 1) yield; v.fromBufferAttribute(P, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).multiplyScalar(k); V.p.set([v.x, v.y, v.z], i * 3); if (N) { nv.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); V.n.set([nv.x, nv.y, nv.z], i * 3); }
      if (part && S) for (let q = 0; q < 4; q++) { const w = G.getComponent(i, q); if (!w) continue; const [l, d] = part[S.getComponent(i, q)] || [-1, 0]; if (l >= 0) { V.up[i * 4 + l] += w; V.low[i] += w * d; } }
      // Generated hair ribbon vertices are at u=0 and u=1, exactly the transparent edges of the strand image.
      // Sample inside both sides of the ribbon, and use the selected per-card/root/tip color (linear).
      const u = U ? U.getX(i) : 0, vv = U ? U.getY(i) : 0, su=groom?.22+u*.56:u;
      const t = tex && U ? tex(su,vv) : [255, 255, 255, 255];
      a[i] = Math.min(t[3], alp && U ? alp(su,vv)[1] : 255) / 255 * (vertexColor?.itemSize===4?vertexColor.getW(i):1);
      V.c.set([lin(t[0]) * col.r * (vertexColor?vertexColor.getX(i):1), lin(t[1]) * col.g * (vertexColor?vertexColor.getY(i):1), lin(t[2]) * col.b * (vertexColor?vertexColor.getZ(i):1)], i * 3);
    }
    /* a see-through corner has no colour of its own (its picture is white there): it takes the cloth's */
    { const q = [0, 0, 0]; let k0 = 0; for (let i = 0; i < n; i++) if (a[i] > .6) { k0++; for (let j = 0; j < 3; j++) q[j] += V.c[i * 3 + j]; } if (k0) { const mean = q.map(x => x / k0); for (let i = 0; i < n; i++) if (a[i] <= .6 && !vertexColor) V.c.set(mean, i * 3); if (skin && m.isSkinnedMesh && m.userData.kind !== 'clothes' && !HAIR.test(m.name)) { const t = new THREE.Color(skin); if (t.r > .4) t.multiplyScalar(.58);   /* fair skin in this sun would be paper */ const f = [t.r, t.g, t.b].map((x, j) => 1 + (Math.min(1.6, x / Math.max(.01, mean[j])) - 1) * .85); for (let i = 0; i < n * 3; i++) V.c[i] *= f[i % 3]; } } }
    const ix = g.index, all = ix ? ix.count : n, tris = []; for (let t = 0; t < all; t += 3) { const q = [0, 1, 2].map(o => ix ? ix.getX(t + o) : t + o); let coverage=(a[q[0]]+a[q[1]]+a[q[2]])/3;
      if(groom&&tex&&U){const u=(U.getX(q[0])+U.getX(q[1])+U.getX(q[2]))/3,v=(U.getY(q[0])+U.getY(q[1])+U.getY(q[2]))/3;coverage=Math.max(coverage,tex(u,v)[3]/255);}
      if(coverage>(m.name==='HairCap'?.45:.3))tris.push(...q); }
    meshes.push({ V, tris, slot, name: m.name, tint: slot === 'bottom' ? 2 : slot === 'outer' || slot === 'top' || slot === 'suit' ? 1 : 0, rank: !slot ? m.userData.kind === 'clothes' ? 1 : 0 : slot === 'outer' ? 3 : slot === 'top' || slot === 'suit' ? 2 : 1, mat: [col.r, col.g, col.b] });
  }
  /* what is under cloth is left out: boiled down, it would come through */
  const cells = new Map(), C = .035, key = (x, y, z) => Math.floor(x / C) * 73856093 ^ Math.floor(y / C) * 19349663 ^ Math.floor(z / C) * 83492791; for (const m of meshes) if (m.rank) for (let i = 0; i < m.V.low.length; i++) { if (i % SLICE === SLICE - 1) yield; const q = key(m.V.p[i * 3], m.V.p[i * 3 + 1], m.V.p[i * 3 + 2]); cells.set(q, Math.max(cells.get(q) || 0, m.rank)); }
  for (const m of meshes) { if (m.rank > 2 || HAIR.test(m.name) && !m.slot || /head|shoes/.test(m.slot || '')) continue; const n = m.V.low.length, hid = new Uint8Array(n); for (let i = 0; i < n; i++) { if (i % SLICE === SLICE - 1) yield; const x = m.V.p[i * 3], y = m.V.p[i * 3 + 1], z = m.V.p[i * 3 + 2]; if (y > 1.5) continue; if (!m.rank && y > .74 && y < 1.16 && m.V.up[i * 4] + m.V.up[i * 4 + 1] < .3) { hid[i] = 1; continue; }   /* nobody walks about with a bare middle */ for (const [a, b, c] of [[0, 0, 0], [C, 0, 0], [-C, 0, 0], [0, C, 0], [0, -C, 0], [0, 0, C], [0, 0, -C]]) if ((cells.get(key(x + a, y + b, z + c)) || 0) > m.rank) { hid[i] = 1; break; } } const keep = []; for (let t = 0; t < m.tris.length; t += 3) if (!(hid[m.tris[t]] && hid[m.tris[t + 1]] && hid[m.tris[t + 2]])) keep.push(m.tris[t], m.tris[t + 1], m.tris[t + 2]); m.tris = keep; }
  const make = function* (f) { const o = { p: [], n: [], c: [], up: [], low: [], idx: [] }; for (const m of meshes) { const p = m.V.p, b = yield* boilSteps(m.V, m.tris, i => { const y = p[i * 3 + 1], arm = m.V.up[i * 4] + m.V.up[i * 4 + 1] > .5; return (y > 1.44 ? .021 : arm ? .03 : y < .1 ? .034 : .043) * (y > .86 && y < 1.14 ? Math.min(f, 1.1) : f); }), at = o.p.length / 3; for (let i = 0; i < b.low.length; i++) { const g = m.rank * .003; o.p.push(b.p[i * 3] + b.n[i * 3] * g, b.p[i * 3 + 1] + b.n[i * 3 + 1] * g, b.p[i * 3 + 2] + b.n[i * 3 + 2] * g); o.low.push(b.low[i], m.tint); if (m.tint) for (let a = 0; a < 3; a++) b.c[i * 3 + a] /= Math.max(.02, m.mat[a]); } for (const q of ['n', 'c', 'up']) for (const x of b[q]) o[q].push(x); for (const x of b.idx) o.idx.push(x + at); }
    const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); A('position', o.p, 3); A('normal', o.n, 3); A('color', o.c, 3); A('aUp', o.up, 4); A('aLow', o.low, 2); g.setIndex(o.idx); return g; };
  // The baked proxy uses exactly the same arm pivots and angles as its vertex
  // shader. Keep the bind-space palm so attached props follow that mesh too.
  const hand = R['hand.R'], palm = hand?.getWorldPosition(new THREE.Vector3());
  const mid = hand?.children.find(b => /^finger3-1/i.test(b.name));
  if (palm && mid) palm.lerp(mid.getWorldPosition(new THREE.Vector3()), .75);
  if (palm) palm.multiplyScalar(k);
  const base = s => meshes.find(m => s.includes(m.slot))?.mat || [1, 1, 1];
  return { fine: yield* make(1), coarse: yield* make(2.1), palm, arm: [sh.y * k, sh.z * k, el.y * k, el.z * k], leg: [hip.y * k, hip.z * k, knee.y * k, knee.z * k], legMotion:crowdLegGeometry(hip,knee,at('foot.L'),k), tall: 1 / k, top: base(['outer', 'top', 'suit']), low: base(['bottom', 'suit']) };
}
// Mirror the render shader's lower-arm then upper-arm rotation, in world space.
export function proxyPalm(out, palm, arm, up, low, base) {
  out.copy(palm);
  const bend = (y, z, a) => { const dy = out.y - y, dz = out.z - z; out.y = y + dy * Math.cos(a) - dz * Math.sin(a); out.z = z + dy * Math.sin(a) + dz * Math.cos(a); };
  bend(arm[2], arm[3], low); bend(arm[0], arm[1], up);
  return out.applyMatrix4(base);
}
const HEAD = 'attribute vec4 aUp; attribute vec2 aLow; attribute vec4 iUp; attribute vec4 iLow; attribute vec3 iTop; attribute vec3 iLeg; uniform vec4 uArm; uniform vec4 uLeg;\nvec3 bend(vec3 p, vec2 c, float a) { float s = sin(a), k = cos(a); vec2 d = p.yz - c; return vec3(p.x, c.x + d.x * k - d.y * s, c.y + d.x * s + d.y * k); }\n';
const TURN = 'float leggy = step(.001, aUp.z + aUp.w - aUp.x - aUp.y); vec4 piv = mix(uArm, uLeg, leggy); float aU = dot(aUp, iUp), aL = aLow.x * dot(aUp, iLow) / max(.001, dot(aUp, vec4(1.)));\n';
const MOVE = 'transformed = bend(bend(transformed, piv.zw, aL), piv.xy, aU);\n';
function dress(o) {
  const u = { uArm: { value: new THREE.Vector4(...o.arm) }, uLeg: { value: new THREE.Vector4(...o.leg) } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', TURN + '#include <beginnormal_vertex>\nobjectNormal = bend(objectNormal, vec2(0.), aL + aU);').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MOVE).replace('#include <color_vertex>', '#include <color_vertex>\nif (aLow.y > 1.5) vColor.rgb *= iLeg; else if (aLow.y > .5) vColor.rgb *= iTop;'); }; m.customProgramCacheKey = () => 'extra-1'; inShadow(m);
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', TURN + '#include <begin_vertex>\n' + MOVE); }; d.customProgramCacheKey = () => 'extra-depth-1'; return { m, d };
}
/* nobody has to walk up before this program is built: warm.js draws it, empty, while the place loads */
ownShadows.add(base => { const g = base.clone(), b = (k, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * s), s)); b('aLow', 2); for (const [k, s] of PER) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(s), s)); return { geometry: g, material: dress({ arm: [0, 0, 0, 0], leg: [0, 0, 0, 0] }).d }; });
const PER = [['iUp', 4], ['iLow', 4], ['iTop', 3], ['iLeg', 3]];
export class Extras {
  constructor(builder, wardrobe) { this.b = builder; this.w = wardrobe; this.sets = []; this.group = new THREE.Group(); this.group.name = 'extras'; this.rest = 0; this.stats = { made: 0, drawn: 0, full: 0, ms: 0, failed: null }; this.c = new THREE.Color(); this.now = { up: [0, 0, 0, 0], low: [0, 0, 0, 0] }; }
  has(i) { const s = this.sets[i]; return !!s && !s.bad; }
  /* one new body at a time, a little each frame: done in one go it stopped the game for a tenth of a second */
  tick(ms = 1.5) {
    const T = this.b?.templates; if (!T) return;
    if (!this.job) { if (this.rest-- > 0) return; this.rest = 20; for (let i = 0; i < T.length && !this.job; i++) if (T[i] && !this.sets[i]) this.job = { i, g: lightenSteps(T[i], this.w[i]?.skin) }; if (!this.job) return; }
    const t0 = performance.now(), J = this.job; try { let r; do { r = J.g.next(); if (r.done) { this.job = null; this.make(J.i, r.value); } } while (!r.done && performance.now() - t0 < ms); } catch (e) { this.job = null; this.sets[J.i] = { bad: true }; this.stats.failed = String(e.stack || e).slice(0, 300); } this.stats.ms = Math.max(this.stats.ms, performance.now() - t0);
  }
  make(i, o) {
    const { m, d } = dress(o), S = { tall: o.tall, palm: o.palm, arm: o.arm, legMotion:o.legMotion, top: o.top, low: o.low, lv: [] };
    for (const [g, n, near] of [[o.fine, FINE, true], [o.coarse, COARSE, false]]) { for (const [k, s] of PER) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } const q = new THREE.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.count = 0; q.visible = false; q.frustumCulled = false; q.castShadow = near; q.receiveShadow = false; q.customDepthMaterial = d; q.name = 'extra ' + i; S.lv.push(q); this.group.add(q); }
    this.sets[i] = S; this.stats.made++;
  }
  /* room for one more of this body at this distance? */
  slot(i, away) { const S = this.sets[i]; if (!S || S.bad) return null; const q = S.lv[away < NEAR_FIGURE ? 0 : 1]; if (q.count >= q.instanceMatrix.count) { this.stats.full++; return null; } return q; }
  put(q, i, a, base, up, low) {
    const n = q.count++, S = this.sets[i], A = q.geometry.attributes; q.setMatrixAt(n, base); A.iUp.array.set(up, n * 4); A.iLow.array.set(low, n * 4);
    const C = a.coat ||= (() => { const b = this.w[i], one = (s, mat) => { const h = dye(b, a.id, s); if (!h) return mat; const c = this.c.set(h), v = Math.max(c.r, c.g, c.b, .001), f = Math.max(1, .5 / v); return [c.r, c.g, c.b].map((x, j) => mat[j] + (x * f - mat[j]) * .8); }; const t = one('top', S.top); return { i, t, l: b.one ? t : one('bottom', S.low) }; })(); A.iTop.array.set(C.t, n * 3); A.iLeg.array.set(C.l, n * 3);
  }
  palmAt(out, i, up, low, base) { const set = this.sets[i]; if (!set?.palm) return false; proxyPalm(out, set.palm, set.arm, up, low, base); return true; }
  begin() { for (const S of this.sets) if (S?.lv) for (const q of S.lv) q.count = 0; }
  done() { let d = 0; for (const S of this.sets) if (S?.lv) for (const q of S.lv) { d += q.count; q.visible = q.count > 0 || q.castShadow && (this.shown = (this.shown || 0) + 1) < 4;   /* drawn empty the first few times, while the place loads: their shadow's program is their own and is built then, not when somebody first walks up */ if (!q.count) continue; const up = (a, s) => { a.clearUpdateRanges(); a.addUpdateRange(0, q.count * s); a.needsUpdate = true; }; up(q.instanceMatrix, 16); for (const [k, s] of PER) up(q.geometry.attributes[k], s); } this.stats.drawn = d; }
}
