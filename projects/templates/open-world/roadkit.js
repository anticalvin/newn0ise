// What stands on and beside the real streets: name signs on the corners, speed limits, cat's eyes and speed humps.
// Names and limits are the ones on the map and nothing is shown where the map has none. Where a hump lies is a rule of ours (long residential streets), not a survey.
// The first half is pure (tools/roadkit-test.mjs).
import * as THREE from 'three';
import { SignFalls } from './sign-falls.js';
import { carriageWidth, laneWidth, laneInfo, direction } from './roads.js';

const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const yes = v => !!v && v !== 'no', flat = r => !r.deck && !yes(r.bridge) && !yes(r.tunnel) && !r.dirt;
const unit = (e, n) => { const o = e.a === n ? e.b : e.a, L = Math.hypot(o.x - n.x, o.z - n.z) || 1; return [(o.x - n.x) / L, (o.z - n.z) / L]; };
export const cars = n => [...n.edges].filter(e => e.cls.car);
export const isCorner = n => { let c = 0; for (const e of n.edges) if (e.cls.car && ++c > 2) return true; return false; };
const leaves = (e, n) => { const d = direction(e.r); return !d || (d > 0 ? e.a === n : e.b === n); };

/* d metres from n along e, round the bends, as far as the next junction: { x, z, ux, uz, e } or null */
export function along(n, e, d) {
  for (let i = 0; i < 60; i++) { const o = e.a === n ? e.b : e.a, [ux, uz] = unit(e, n); if (d <= e.len) return { x: n.x + ux * d, z: n.z + uz * d, ux, uz, e }; d -= e.len; if (isCorner(o)) return null; const next = cars(o).find(q => q !== e); if (!next) return null; n = o; e = next; } return null;
}
/* the street from n to the next junction: its length, and where it ends. null for a dead end */
export function stretch(n, e) { let L = 0; for (let i = 0; i < 60; i++) { const o = e.a === n ? e.b : e.a; L += e.len; if (isCorner(o)) return { len: L, to: o }; const next = cars(o).find(q => q !== e); if (!next) return null; n = o; e = next; } return null; }

/* the streets that meet here, by name */
export function namesAt(n) { const m = new Map(); for (const e of cars(n)) if (e.r.name && e.c !== 'service' && !/^(motorway|trunk)/.test(e.c) && !m.has(e.r.name)) m.set(e.r.name, e); return m; }
/* where a name post can stand: on a corner between two arms, off the tar. free(x, z): nothing is in the way */
export function cornerSpot(n, free, room = 1.25) {
  if (!isCorner(n) || namesAt(n).size < 2) return null; const arms = cars(n); if (!arms.every(e => flat(e.r))) return null; const l = arms.map(e => { const u = unit(e, n); return { u, w: carriageWidth(e.r) / 2, a: Math.atan2(u[1], u[0]) }; }).sort((a, b) => a.a - b.a), at = Math.floor(hash(n.k) * l.length);
  for (let i = 0; i < l.length; i++) { const p = l[(at + i) % l.length], q = l[(at + i + 1) % l.length], s = Math.abs(p.u[0] * q.u[1] - p.u[1] * q.u[0]); if (s < .5) continue; const x = n.x + (p.u[0] * (q.w + room) + q.u[0] * (p.w + room)) / s, z = n.z + (p.u[1] * (q.w + room) + q.u[1] * (p.w + room)) / s; if (free(x, z)) return [x, z]; } return null;
}

/* a limit is signed where it changes: at the start of a street with a mapped limit, unless every street there has the same */
export const limitOf = r => { const v = parseFloat(r.maxspeed); return v >= 10 && v <= 120 ? Math.round(v) : 0; };
export function limitsAt(n) { if (!isCorner(n)) return []; const all = cars(n).filter(e => e.c !== 'service'), out = []; for (const e of all) { const v = limitOf(e.r); if (!v || !leaves(e, n) || !flat(e.r) || all.every(o => limitOf(o.r) === v)) continue; const p = along(n, e, 18); if (p && limitOf(p.e.r) === v) out.push({ ...p, v }); } return out; }

/* humps on a residential street: none on a short one, one in the middle, two on a long one. Each stretch is counted from one end only */
export const HUMP = { long: 3.6, high: .085 };
export function humpsFrom(n) {
  if (!isCorner(n)) return []; const out = []; for (const e of cars(n)) { if (e.c !== 'residential' || !flat(e.r)) continue; const s = stretch(n, e); if (!s || s.len < 120 || s.to.k === n.k || s.to.k < n.k || hash(n.k + s.to.k) > .34) continue; for (const f of s.len > 260 ? [.3, .7] : [.5]) { const p = along(n, e, s.len * f); if (p && p.e.c === 'residential' && flat(p.e.r)) out.push({ x: p.x, z: p.z, ux: p.ux, uz: p.uz, half: carriageWidth(p.e.r) / 2 - .12, r: p.e.r }); } } return out;
}
/* how much a hump lifts what stands on it */
export function lift(h, x, z) { const dx = x - h.x, dz = z - h.z, a = dx * h.ux + dz * h.uz; if (Math.abs(a) > HUMP.long / 2) return 0; const s = Math.abs(dx * -h.uz + dz * h.ux); if (s > h.half) return 0; const c = Math.cos(a / HUMP.long * Math.PI); return HUMP.high * c * Math.min(1, (h.half - s) / .3); }

/* cat's eyes on the lane lines of the bigger roads, and red ones on the left edge of a fast one: [x, z, colour] */
export function studs(e, gap = 12) {
  const r = e.r, fast = /^(motorway|trunk)$/.test(e.c), out = []; if (!fast && !/^(primary|secondary)$/.test(e.c) || !flat(r)) return out; const info = laneInfo(r), W = laneWidth(r), lanes = info.source === 'mapped' || info.oneway ? info.lanes : 2, [ux, uz] = unit(e, e.a), g0 = isCorner(e.a) ? 14 : gap / 2, g1 = isCorner(e.b) ? 14 : 0; if (lanes > 7) return out;
  for (let d = g0; d <= e.len - g1; d += gap) { const put = (o, c) => out.push([e.a.x + ux * d - uz * o, e.a.z + uz * d + ux * o, c]); for (let k = 1; k < lanes; k++) put(W * (k / lanes - .5), 0); const way = direction(r); if (fast && way) put(-way * (W / 2 - .2), 1); } return out;
}

// ---------- what you see ----------
const NEAR = 170, ROWS = 32, STUDS = 1600, KIND = [20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 10, 15, 110, 35, 45, 'hump'];
const std = o => new THREE.MeshStandardMaterial({ roughness: .5, ...o });
const canvas = (w, h) => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texture = c => { if (!c) return null; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
function limitFaces() {
  const c = canvas(512, 512); if (!c) return null; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  KIND.forEach((k, i) => { const x = i % 4 * 128 + 64, y = Math.floor(i / 4) * 128 + 64; if (k === 'hump') { const tri = (r, f) => { g.fillStyle = f; g.beginPath(); for (let j = 0; j < 3; j++) g.lineTo(x + Math.sin(j * 2.0944) * r, y + 14 - Math.cos(j * 2.0944) * r); g.fill(); }; tri(72, '#b3171c'); tri(48, '#f4f2ec'); g.fillStyle = '#17181a'; g.fillRect(x - 27, y + 26, 54, 5); g.beginPath(); g.arc(x, y + 28, 14, Math.PI, 0); g.fill(); return; }
    g.fillStyle = '#b3171c'; g.beginPath(); g.arc(x, y, 62, 0, 7); g.fill(); g.fillStyle = '#f4f2ec'; g.beginPath(); g.arc(x, y, 47, 0, 7); g.fill(); g.fillStyle = '#17181a'; g.font = `700 ${k > 99 ? 46 : 58}px Arial,Helvetica,sans-serif`; g.fillText(k, x, y + 3); });
  return texture(c);
}

export class RoadKit {
  constructor(group, graph, rule) {
    this.g = graph; this.rule = rule; this.t = -9; this.key = ''; this.humps = []; this.night = 0; this.rows = new Map(); this.falls = new SignFalls(); const add = o => { o.frustumCulled = false; group.add(o); return o; };
    this.sheet = canvas(1024, 1024); this.nameTex = texture(this.sheet); const faces = limitFaces();
    this.names = add(new THREE.Mesh(new THREE.BufferGeometry(), std({ map: this.nameTex, emissiveMap: this.nameTex, emissive: 0xffffff, emissiveIntensity: .1 }))); this.names.name = 'Street names';
    this.limits = add(new THREE.Mesh(new THREE.BufferGeometry(), std({ map: faces, emissiveMap: faces, emissive: 0xffffff, emissiveIntensity: .1, alphaTest: .5, side: THREE.DoubleSide }))); this.limits.name = 'Speed signs';
    this.poles = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .03, 2.7, 6).translate(0, 1.35, 0), std({ color: 0x8b8f92, metalness: .5 }), 256)); this.poles.name = 'Sign poles'; this.poles.count = 0; this.poles.castShadow = true;
    this.eyes = add(new THREE.InstancedMesh(new THREE.BoxGeometry(.11, .03, .11), new THREE.MeshBasicMaterial({ color: 0x8a8a84 }), STUDS)); this.eyes.name = "Cat's eyes"; this.eyes.count = 0; this.eyes.setColorAt(0, new THREE.Color(1, 1, 1));
    this.bumps = add(new THREE.Mesh(new THREE.BufferGeometry(), std({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); this.bumps.name = 'Speed humps'; this.bumps.receiveShadow = true;
  }
  /* metres a hump adds to the ground here */
  rise(x, z) { for (const h of this.humps) if (Math.abs(h.x - x) < 9 && Math.abs(h.z - z) < 9) { const y = lift(h, x, z); if (y > 0) return y; } return 0; }
  /* how fast a driver goes with a hump ahead */
  pace(x, z, hx, hz) { for (const h of this.humps) { const dx = h.x - x, dz = h.z - z; if (Math.abs(dx) > 24 || Math.abs(dz) > 24) continue; const a = dx * hx + dz * hz, s = Math.abs(dx * hz - dz * hx); if (a > -3 && a < 22 && s < 5) return Math.sqrt(3.4 * 3.4 + 2 * 1.8 * Math.max(0, a - 3)); } return 99; }
  /* a row of the sheet for a name; the ones you left behind make room */
  row(name, keep) { let i = this.rows.get(name); if (i !== undefined) return i; const used = new Set(this.rows.values()); for (i = 0; i < ROWS && used.has(i); i++); if (i === ROWS) { const old = [...this.rows.keys()].find(k => !keep.has(k)); if (!old) return -1; i = this.rows.get(old); this.rows.delete(old); } this.rows.set(name, i); this.draw(name, i); return i; }
  draw(name, i) { if (!this.sheet) return; const g = this.sheet.getContext('2d'), x = i % 2 * 512, y = (i >> 1) * 64; g.fillStyle = '#f4f2ec'; g.fillRect(x, y, 512, 64); g.strokeStyle = '#17181a'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, 502, 54); g.fillStyle = '#17181a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 38px Arial,Helvetica,sans-serif'; g.fillText(name.toUpperCase(), x + 256, y + 34, 476); this.nameTex.needsUpdate = true; }
  fallen(T,ox,oz,height) {
    if(!this.falls.fallen.size) return;
    const M=new THREE.Matrix4(),v=new THREE.Vector3(),base=new THREE.Vector3(),size=new THREE.Vector3(1,1,1);
    this.falls.draw(T,height,(post,q)=>{
      base.set(post.x-ox,post.y,post.z-oz);
      this.poles.setMatrixAt(post.slot,M.compose(base,q,size));this.poles.instanceMatrix.needsUpdate=true;
      const geo=this[post.batch].geometry,P=geo.attributes.position,N=geo.attributes.normal;
      for(let i=post.start,j=0;i<post.end;i++,j+=3) {
        v.fromArray(post.positions,j).sub(base).applyQuaternion(q).add(base); P.setXYZ(i,v.x,v.y,v.z);
        v.fromArray(post.normals,j).applyQuaternion(q);N.setXYZ(i,v.x,v.y,v.z);
      }
      P.needsUpdate=N.needsUpdate=true;
    });
  }
  update(T, fx, fz, ox, oz, height) {
    this.eyes.material.color.setScalar(.34 + this.night * 1.3); const key = [ox, oz, this.g.nodes.size, Math.round(fx / 30), Math.round(fz / 30)].join(); if (key === this.key || T - this.t < .7 && T >= this.t && ox===this.ox && oz===this.oz && Math.hypot(fx-this.fx,fz-this.fz)<24) { this.fallen(T,ox,oz,height);return; } this.ox=ox;this.oz=oz; this.key = key; this.t = T;this.fx=fx;this.fz=fz; this.humps = [];
    const near = []; for (const n of this.g.nodes.values()) if (Math.abs(n.x - fx) < NEAR + 130 && Math.abs(n.z - fz) < NEAR + 130) near.push(n);
    const inR = p => Math.abs(p.x - fx) < NEAR && Math.abs(p.z - fz) < NEAR, G = this.g, free = (x, z) => G.clearOfRoads(x, z, .3) && !G.wall?.(x, z), M = new THREE.Matrix4(), N = { p: [], n: [], u: [], i: [] }, L = { p: [], n: [], u: [], i: [] }, B = { p: [], c: [], i: [] }, posts = [];
    const face = (o, x, y, z, rx, rz, w, h, [u0, v0, u1, v1]) => { const b = o.p.length / 3; for (const [a, c, u, v] of [[-1, 0, u0, v0], [1, 0, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { o.p.push(x + rx * w / 2 * a - ox, y + h * c, z + rz * w / 2 * a - oz); o.n.push(-rz, 0, rx); o.u.push(u, v); } o.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const roadside = (p, k, back) => { const left = carriageWidth(p.e.r) / 2 + .7, x = p.x + p.uz * left, z = p.z - p.ux * left; if (!free(x, z) || posts.length > 250) return; const y = height(x, z), i = KIND.indexOf(k); if (i < 0) return; if(!Number.isFinite(y)) return; const post={id:'road:'+k+':'+Math.round(x*100)+':'+Math.round(z*100),x,y,z,batch:'limits',start:L.p.length/3};posts.push(post); const u = i % 4 / 4, v = 1 - Math.floor(i / 4) / 4; face(L, x - p.ux * .04, y + 2.02, z - p.uz * .04, -p.uz, p.ux, .74, .74, [u, v - .25, u + .25, v]); post.end=L.p.length/3; void back; };
    const humps = [], close = near.filter(n => inR(n) && isCorner(n)).sort((a, b) => Math.hypot(a.x - fx, a.z - fz) - Math.hypot(b.x - fx, b.z - fz)), keep = new Set(); for (const n of close) for (const k of namesAt(n).keys()) if (keep.size < ROWS) keep.add(k);
    for (const n of close) {
      const lit = this.rule?.s.info(n).on, at = cornerSpot(n, free, lit ? 2.1 : 1.35); if (at && posts.length < 240) { const y = height(...at); const post={id:'name:'+n.k,x:at[0],y,z:at[1],batch:'names',start:N.p.length/3};posts.push(post); let up = 2.42; for (const [name, e] of [...namesAt(n)].slice(0, 2)) { const i = keep.has(name) ? this.row(name, keep) : -1; if (i < 0) continue; const [ux, uz] = unit(e, n), w = 1.24, u = i % 2 / 2, v = 1 - (i >> 1) / 16, uv = [u, v - 1 / 16, u + .5, v], x = at[0] + ux * (w / 2 + .03), z = at[1] + uz * (w / 2 + .03); for (const s of [1, -1]) face(N, x - uz * s * .012, y + up, z + ux * s * .012, ux * s, uz * s, w, .2, uv); up -= .23; } post.end=N.p.length/3; }
      for (const p of limitsAt(n)) if (inR(p)) roadside(p, p.v);
    }
    for (const n of near) for (const h of humpsFrom(n)) if (inR(h) && humps.length < 40) { const g = (a, s) => height(h.x + h.ux * a - h.uz * s, h.z + h.uz * a + h.ux * s); if (Math.abs(g(4, 0) - g(-4, 0)) > .7 || !Number.isFinite(g(0, 0))) continue; humps.push(h); }
    for (const h of humps) {
      const na = 8, ns = 10; for (let i = 0; i < na; i++) for (let j = 0; j < ns; j++) { const b = B.p.length / 3, mark = (i === 1 || i === 2 || i === 5 || i === 6) && j % 2 === (i > 3 ? 1 : 0); for (const [di, dj] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const a = ((i + di) / na - .5) * HUMP.long, s = ((j + dj) / ns * 2 - 1) * h.half, x = h.x + h.ux * a - h.uz * s, z = h.z + h.uz * a + h.ux * s, y = height(x, z) + lift(h, x + (h.x - x) * .004, z + (h.z - z) * .004) + .05; B.p.push(x - ox, y, z - oz); B.c.push(...mark ? [.52, .51, .46] : [.07, .072, .076]); } B.i.push(b, b + 2, b + 1, b, b + 3, b + 2); }
      for (const s of [1, -1]) { if (direction(h.r) && s < 0) continue; const p = { x: h.x - h.ux * s * 24, z: h.z - h.uz * s * 24, ux: h.ux * s, uz: h.uz * s, e: { r: h.r } }; roadside(p, 'hump'); }
    }
    let k = 0; const c = [new THREE.Color(1, 1, 1), new THREE.Color(1, .1, .06)], done = new Set(); for (const n of near) for (const e of n.edges) { if (e.a !== n || k >= STUDS || done.has(e) || !e.cls.car) continue; done.add(e); for (const [x, z, q] of studs(e)) { if (k >= STUDS || Math.abs(x - fx) > 130 || Math.abs(z - fz) > 130) continue; M.makeTranslation(x - ox, height(x, z) + .1, z - oz); this.eyes.setMatrixAt(k, M); this.eyes.setColorAt(k++, c[q]); } }
    this.eyes.count = k; this.eyes.instanceMatrix.needsUpdate = true; this.eyes.instanceColor.needsUpdate = true; posts.length = Math.min(posts.length, 256); posts.forEach((p,i) => {p.slot=i;this.poles.setMatrixAt(i,M.makeTranslation(p.x-ox,p.y,p.z-oz));const data=p.batch==='names'?N:L;p.positions=data.p.slice(p.start*3,p.end*3);p.normals=data.n.slice(p.start*3,p.end*3);}); this.poles.count = posts.length; this.poles.instanceMatrix.needsUpdate = true;
    const fill = (mesh, o, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); if (o.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setIndex(o.i); if (o.n) g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); else g.computeVertexNormals(); mesh.geometry.dispose(); mesh.geometry = g; mesh.visible = o.i.length > 0; }; fill(this.names, N); fill(this.limits, L); fill(this.bumps, B, true);
    this.falls.replace(posts);this.fallen(T,ox,oz,height); this.humps = humps; this.shown = { names: N.i.length / 12, limits: L.i.length / 6, humps: humps.length, eyes: k };
  }
}
