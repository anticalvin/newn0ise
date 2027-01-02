// Stop streets. Where streets meet without a traffic light, the smaller one gives way: a sign at the kerb, a line across the lane, STOP on the tar, and drivers who do stop, look and go.
// stopEdges() is pure (tools/stops-test.mjs): it answers from the street graph alone, so a junction is the same every time it streams in.
import * as THREE from 'three';
import { SignFalls } from './sign-falls.js';
import { carriageWidth, laneWidth, laneInfo, direction } from './roads.js';

const RANK = { primary: 7, primary_link: 6, secondary: 6, secondary_link: 5, tertiary: 5, tertiary_link: 4, unclassified: 3, residential: 3, living_street: 2, service: 1 };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const away = (e, n) => { const o = e.a === n ? e.b : e.a, L = Math.hypot(o.x - n.x, o.z - n.z) || 1; return [(o.x - n.x) / L, (o.z - n.z) / L]; };
/* can a car arrive at n along e? */
export const arrives = (e, n) => { const d = direction(e.r); return !d || (d > 0 ? e.b === n : e.a === n); };
/* the approaches of a junction that have to stop, as a Set. on: does it have a traffic light? */
export function stopEdges(n, on = false) {
  const none = new Set(); if (on) return none; const car = [...n.edges].filter(e => e.cls.car && e.c !== 'service'); if (car.length < 3 || car.some(e => /^(motorway|trunk)/.test(e.c) || e.r.dirt)) return none;
  const dir = car.map(e => away(e, n)), top = Math.max(...car.map(e => RANK[e.c] || 1)), low = car.filter(e => (RANK[e.c] || 1) < top), pick = l => new Set(l.filter(e => arrives(e, n) && e.len > 7));
  if (low.length && car.length - low.length >= 2) return pick(low);   /* side streets of a bigger road */
  /* streets of the same size: the pair that runs straightest through has right of way, the rest stop; half of the plain crossings stop everybody */
  let best = null, s = -.75; for (let i = 0; i < car.length; i++) for (let j = i + 1; j < car.length; j++) { const d = dir[i][0] * dir[j][0] + dir[i][1] * dir[j][1]; if (d < s) { s = d; best = [car[i], car[j]]; } }
  if (!best || car.length > 3 && hash(n.k) < .5) return pick(car); return pick(car.filter(e => !best.includes(e)));
}
/* how far from the middle of the junction the line is */
export const lineAt = (n, e) => { let w = 0; for (const o of n.edges) if (o !== e && o.cls.car && o.c !== 'service') w = Math.max(w, carriageWidth(o.r)); return w / 2 + 1.5; };
/* at a stop street it is further back, clear of the corner a turning car cuts: the same place sim.js holds cars that wait for a gap */
export const stopAt = (n, e) => Math.max(lineAt(n, e), Math.min(8.6, e.len * .42));

export class StopRule {
  constructor(signals) { this.s = signals; this.cache = new Map(); }
  at(node) { const c = this.cache.get(node.k); if (c && c.n === node.edges.size && c.rev === this.s.rev) return c; const all = stopEdges(node, this.s.info(node).on || !!this.s.skip?.(node)), o = { n: node.edges.size, rev: this.s.rev, all, line: new Map([...all].map(e => [e, stopAt(node, e)])) }; if (this.cache.size > 4000) this.cache.clear(); this.cache.set(node.k, o); return o; }
  /* how fast a driver may go towards the line: 99 when nothing is asked of them */
  pace(a, e, node, T, B, front) {
    const o = this.at(node); if (!o.all.has(e)) return 99; if (a.stopped === node.k) return 99; const ds = (a.dir > 0 ? 1 - a.t : a.t) * e.len - o.line.get(e) - front - .4; if (ds < -2.5) return 99;
    if (ds < 1.3 && (a.v || 0) < .35) { a.looked ??= T; if (T - a.looked > .9 + hash(a.id + node.k) * .8) { a.stopped = node.k; a.looked = undefined; return 99; } }
    return Math.sqrt(2 * B * Math.max(0, ds));
  }
}

/* a way over for people at a set of lights: bars across one arm, between the corner and the line where traffic waits. [across, along] of each bar in metres from the middle of the arm and of the junction; none where there is no room */
export function walkBars(n, e, back) { if (!back || e.r.dirt || e.cls.w < 5) return []; const w = carriageWidth(e.r) - .7, k = Math.max(2, Math.round(w / 1.05)), d = lineAt(n, e) - 1.5 + .75 + 1.35, l = []; for (let i = 0; i < k; i++) l.push([(i + .5) / k * w - w / 2, d]); return l; }

/* the lanes a driver comes in on, as they are painted (roads.js): where they lie across the street, and how many. With an odd number the middle one belongs to nobody who has to stop */
export function approach(r) { const i = laneInfo(r), W = laneWidth(r), n = i.source === 'mapped' || i.oneway ? i.lanes : 2; if (i.oneway) return { span: [-W / 2 + .2, W / 2 - .2], lanes: n }; return { span: [(n % 2 && n > 1 ? W / (2 * n) : 0) + .12, W / 2 - .2], lanes: Math.max(1, Math.floor(n / 2)) }; }
/* STOP is written once in every lane, never across a line: [across, width as a share of 2.3 m] */
export function wordsAt([a, b], lanes) { const n = Math.max(1, Math.min(4, lanes || 1)), w = (b - a) / n; return Array.from({ length: n }, (_, i) => [a + w * (i + .5), Math.min(1.1, (w - .5) / 2.3)]).filter(q => q[1] > .3); }

const NEAR = 170, MAX = 260, BARS = 1400;
let _face; function face() { if (_face || typeof document === 'undefined') return _face || null; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), oct = r => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fill(); }; g.fillStyle = '#f4f2ec'; oct(64); g.fillStyle = '#b3171c'; oct(57); g.fillStyle = '#f4f2ec'; g.font = '700 39px Arial,Helvetica,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 64, 66); _face = new THREE.CanvasTexture(c); _face.colorSpace = THREE.SRGBColorSpace; _face.anisotropy = 4; return _face; }
let _word; function word() { if (_word || typeof document === 'undefined') return _word || null; const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#e9e6da'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.setTransform(1, 0, 0, 2.75, 128, 134); g.font = '700 88px Arial,Helvetica,sans-serif'; g.fillText('STOP', 0, 0); _word = new THREE.CanvasTexture(c); _word.colorSpace = THREE.SRGBColorSpace; _word.anisotropy = 8; return _word; }

/* what you see of it, for the junctions round you. Worked out when the list changes, not every frame */
export class StopSigns {
  constructor(group, graph, rule, signals) {
    this.g = graph; this.rule = rule; this.signals = signals; this.t = -9; this.key = ''; this.falls = new SignFalls(); const im = (geo, m, name) => { const o = new THREE.InstancedMesh(geo, m, MAX); o.count = 0; o.frustumCulled = false; o.name = name; group.add(o); return o; }, flat = (m, w, d) => im(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m, 'Stop paint'), paint = o => new THREE.MeshStandardMaterial({ color: 0xaaa79d, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...o });
    this.pole = im(new THREE.CylinderGeometry(.032, .032, 2.75, 6).translate(0, 1.375, 0), new THREE.MeshStandardMaterial({ color: 0x8b8f92, roughness: .5, metalness: .5 }), 'Stop poles');
    this.back = im(new THREE.CylinderGeometry(.37, .37, .012, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2).translate(0, 2.42, .036), new THREE.MeshStandardMaterial({ color: 0x9a9d9f, roughness: .6, metalness: .4 }), 'Stop backs');
    this.sign = im(new THREE.PlaneGeometry(.76, .76).translate(0, 2.42, .045), new THREE.MeshStandardMaterial({ map: face(), emissiveMap: face(), emissive: 0xffffff, emissiveIntensity: .1, roughness: .45, alphaTest: .5 }), 'Stop signs');
    this.pole.castShadow = this.back.castShadow = true; this.line = flat(paint(), 1, .42); this.bars = new THREE.InstancedMesh(new THREE.PlaneGeometry(.5, 2.7).rotateX(-Math.PI / 2), paint(), BARS); this.bars.count = 0; this.bars.frustumCulled = false; this.bars.name = 'Walk paint'; group.add(this.bars); this.word = flat(paint({ map: word(), color: 0xbab7ae, transparent: true, depthWrite: false }), 2.3, 2.6);
  }
  fallen(T, ox, oz, height) {
    if(!this.falls.fallen.size) return;
    const M=new THREE.Matrix4(), p=new THREE.Vector3(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), size=new THREE.Vector3(1,1,1);
    this.falls.draw(T,height,(post,tilt)=>{
      q.setFromAxisAngle(up,post.yaw).premultiply(tilt);
      M.compose(p.set(post.x-ox,post.y,post.z-oz),q,size);
      for(const mesh of [this.pole,this.back,this.sign]) { mesh.setMatrixAt(post.slot,M);mesh.instanceMatrix.needsUpdate=true; }
    });
  }
  update(T, fx, fz, ox, oz, height) {
    const key = ox + ',' + oz + ',' + this.g.nodes.size; if (key === this.key && T - this.t < 3 && T >= this.t && Math.hypot(fx-this.fx,fz-this.fz)<24) { this.fallen(T,ox,oz,height);return; } this.key = key; this.t = T; this.fx=fx; this.fz=fz; let n = 0, k = 0, m = 0, j = 0; const posts=[]; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
    /* lay a flat mark on the tar: its own tilt from the ground at its edges. u: the way the driver looks */
    const lay = (o, i, x, z, ux, uz, w, d, wide) => { const rx = -uz, rz = ux, h = (a, b) => height(x + rx * a + ux * b, z + rz * a + uz * b), l = h(-w / 2, 0), r = h(w / 2, 0), f = h(0, d / 2), b = h(0, -d / 2); if (Math.abs(l - r) > w * .3 || Math.abs(f - b) > d * .35) return false; X.set(rx * w, r - l, rz * w).normalize(); Z.set(-ux * d, b - f, -uz * d).normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z).normalize(); M.makeBasis(X, Y, Z); M.scale(s.set(wide, 1, 1)); M.setPosition(x - ox, Math.max((l + r) / 2, (f + b) / 2) + .125, z - oz); o.setMatrixAt(i, M); return true; };
    for (const node of this.g.nodes.values()) {
      if (node.edges.size < 3 || Math.abs(node.x - fx) > NEAR || Math.abs(node.z - fz) > NEAR) continue; const st = this.rule.at(node), lights = this.signals.info(node), list = lights.on ? [...lights.axis.keys()].filter(e => arrives(e, node)) : [...st.all];
      if (lights.on) for (const e of lights.axis.keys()) { if (e.r.deck || e.r.tunnel && e.r.tunnel !== 'no' || e.r.bridge && e.r.bridge !== 'no') continue; const [ux, uz] = away(e, node); for (const [o, d] of walkBars(node, e, lights.back.get(e))) if (m < BARS && lay(this.bars, m, node.x + ux * d - uz * o, node.z + uz * d + ux * o, -ux, -uz, .5, 2.7, 1)) m++; }
      for (const e of list) {
        if (e.r.deck || e.r.dirt || e.r.tunnel && e.r.tunnel !== 'no' || e.r.bridge && e.r.bridge !== 'no' || e.cls.w < 5 || n >= MAX || k >= MAX) continue; const [ux, uz] = away(e, node), D = lights.on ? lineAt(node, e) + (lights.back.get(e) || 0) : st.line.get(e), wide = laneWidth(e.r), kerb = carriageWidth(e.r) / 2, one = laneInfo(e.r).oneway, { span, lanes } = approach(e.r), mid = (span[0] + span[1]) / 2, w = span[1] - span[0]; if (e.len < D + 1) continue;
        const at = (d, o) => [node.x + ux * d - uz * o, node.z + uz * d + ux * o]; let [x, z] = at(D, mid); if (!lay(this.line, k, x, z, -ux, -uz, w, .42, w)) continue; k++; if (lights.on) continue; if (e.len > D + 6) for (const [o, wide2] of wordsAt(span, lanes)) { if (j >= MAX) break; [x, z] = at(D + 2.6, o); if (lay(this.word, j, x, z, -ux, -uz, 2.3, 2.6, wide2)) j++; }
        for (const extra of [0, .5, 1.2, 2.2]) { [x, z] = at(D + .5 + extra, kerb + .62 + Math.min(.9, extra)); if (!this.g.clearOfRoads(x, z, .3)) continue; const y=height(x,z), yaw=Math.atan2(ux,uz); if(!Number.isFinite(y)) continue; posts.push({id:'stop:'+node.k+':'+(e.a===node?e.b:e.a).k,x,y,z,yaw,slot:n}); p.set(x - ox,y,z - oz); q.setFromAxisAngle(up,yaw); M.compose(p, q, s.set(1, 1, 1)); for (const o of [this.pole, this.back, this.sign]) o.setMatrixAt(n, M); n++; break; }
      }
    }
    this.bars.count = m; this.bars.instanceMatrix.needsUpdate = true; for (const o of [this.pole, this.back, this.sign]) { o.count = n; o.instanceMatrix.needsUpdate = true; } this.line.count = k; this.word.count = j; for (const o of [this.line, this.word]) o.instanceMatrix.needsUpdate = true; this.shown = { signs: n, lines: k, bars: m }; this.falls.replace(posts);this.fallen(T,ox,oz,height);
  }
}
