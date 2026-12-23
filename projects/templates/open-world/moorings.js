// The boats that lie in a marina: one each side of a short finger, a row along a long walkway. Where the jetties are is mapped; which berths are taken is drawn from the position, so it is the same marina every visit.
// These boats are scenery you can bump into. The ones you can take out are in venues.js.
import * as THREE from 'three';
import { craftBody } from './craftmodels.js';
import { h1 } from './stalls.js';

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), clamp = THREE.MathUtils.clamp;
/* half beam, half length, how far the middle of the hull lies ahead of the model's origin, water needed */
export const HULL = { yacht: [1.72, 5.35, .28, 1.1], sloop: [1.4, 4.35, .23, .9], cruiser: [2.35, 7.1, .56, .9], trawler: [2.25, 6.85, .15, 1], launch: [1.05, 3.3, 0, 1.6], jetski: [.56, 1.55, .08, .5], kayak: [.5, 2.4, 0, .4] };
/* a sloop is the yacht at four fifths */
const SCALE = { sloop: .81 }, FINGER = 34, CELL = 130, FAR = 900;
/* a box on the water: middle, unit vector along it, half length, half width */
export const boatRect = (id, x, z, yaw, gap = 0) => { const [b, l, off] = HULL[id], u = Math.sin(yaw), v = Math.cos(yaw); return { x: x + u * off, z: z + v * off, u, v, l: l + gap, b: b + gap }; };
export function overlaps(A, B) {
  const dx = B.x - A.x, dz = B.z - A.z; for (const [u, v] of [[A.u, A.v], [A.v, -A.u], [B.u, B.v], [B.v, -B.u]]) { const r = q => q.l * Math.abs(q.u * u + q.v * v) + q.b * Math.abs(q.v * u - q.u * v); if (Math.abs(dx * u + dz * v) > r(A) + r(B)) return false; } return true;
}
const segRect = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, u: (b[0] - a[0]) / L, v: (b[1] - a[1]) / L, l: L / 2, b: w / 2 }; };
/* The berths of one jetty. pts: its line in metres, w: its width, walls: boxes nothing may touch, wet(x, z, depth): deep enough and open. */
export function berths(pts, w, walls, wet) {
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (len < 6 || len > 900) return [];
  const out = [], taken = [...walls], n = k => h1(Math.round(pts[0][0] * 10), Math.round(pts[0][1] * 10), k); let q = 0;
  const lay = (id, x, z, yaw) => { const r = boatRect(id, x, z, yaw, .18), d = HULL[id][3]; if (taken.some(t => overlaps(r, t))) return false; for (const a of [-1, -.5, 0, .5, 1]) for (const b of [-1, 0, 1]) if (!wet(r.x + r.u * r.l * a + r.v * r.b * b, r.z + r.v * r.l * a - r.u * r.b * b, d)) return false; taken.push(r); out.push({ id, x, z, yaw, paint: Math.floor(n(q * 7 + 5) * 6) }); return true; };
  const pick = room => { const k = n(++q * 7 + 1); return room > 13 && k < .22 ? 'cruiser' : room > 9 && k < .55 ? 'yacht' : room > 7 && k < .9 ? 'sloop' : 'launch'; };
  for (let i = 1; i < pts.length; i++) {
    const s = segRect(pts[i - 1], pts[i], w), L = s.l * 2; if (L < 5) continue;
    if (len <= FINGER) { for (const e of [1, -1]) { if (n(++q * 7 + 2) > .84) continue; const id = pick(L), [, l, off] = HULL[id], at = Math.max(0, s.l - l) * .5, dir = n(q * 7 + 3) > .3 ? 1 : -1; for (const t of [id, 'sloop', 'launch']) if (lay(t, s.x + s.u * (at - off * dir) + s.v * (e * (w / 2 + HULL[t][0] + .45)), s.z + s.v * (at - off * dir) - s.u * (e * (w / 2 + HULL[t][0] + .45)), Math.atan2(s.u * dir, s.v * dir))) break; } continue; }
    // stern or bow to the walkway, side by side
    for (const e of [1, -1]) for (let at = -s.l + 2.6; at < s.l - 2; at += 4.3) { if (n(++q * 7 + 2) > .8) continue; const dir = n(q * 7 + 3) > .4 ? 1 : -1; for (const t of [pick(14), 'sloop', 'launch']) { const [, l, off] = HULL[t], o = e * (w / 2 + l + .7), yaw = Math.atan2(s.v * e * dir, -s.u * e * dir); if (lay(t, s.x + s.u * at + s.v * o - Math.sin(yaw) * off, s.z + s.v * at - s.u * o - Math.cos(yaw) * off, yaw)) break; } }
  }
  return out;
}

/* how a hull sits: at the water amidships, but an open boat with low sides stays above the highest water along it */
export function sit(id, x, z, u, v, H, out = {}) {
  const [b, l] = HULL[id] || [1, 3], L = l * .6, mid = H(x, z), fore = H(x + u * L, z + v * L), aft = H(x - u * L, z - v * L); out.pitch = clamp((aft - fore) / L * .3, -.08, .08); out.y = mid;
  if (l < 4) out.y = Math.max(mid, fore, aft, H(x + v * b, z - u * b), H(x - v * b, z + u * b)) + .14; return out;
}
const _o = {};

export class Moorings {
  constructor(v) { this.v = v; this.boats = []; this.cells = new Map(); this.done = new Set(); }
  /* everything afloat or built near a jetty */
  walls(s) {
    const out = [], v = this.v; for (const o of v.sites) { if (!o.st?.flat || !o.pts || Math.hypot(o.x - s.x, o.z - s.z) > o.R + s.R + 20) continue; for (let i = 1; i < o.pts.length; i++) out.push(segRect(o.pts[i - 1], o.pts[i], o.poly ? .6 : o.st.w)); }
    for (const o of v.items) if (HULL[o.id]) out.push(boatRect(o.id, o.x, o.z, o.yaw, .3)); for (const b of this.boats) out.push(b.rect); return out;
  }
  fill(s) {
    this.done.add(s); const v = this.v, w = v.w; for (const b of berths(s.pts, s.st.w, this.walls(s), (x, z, d) => w.heightAt(x, z) < -d && !w.bi.inside(x, z) && !v.sites.some(o => o.poly && o.R > Math.hypot(o.x - x, o.z - z) && v.within(x, z, o.pts)))) { b.s = s; b.rect = boatRect(b.id, b.x, b.z, b.yaw); this.boats.push(b); this.cell(b).stale = true; }
  }
  cell(b) { const i = Math.floor(b.x / CELL), j = Math.floor(b.z / CELL), k = i + ',' + j; let c = this.cells.get(k); if (!c) { this.cells.set(k, c = { x: (i + .5) * CELL, z: (j + .5) * CELL, g: new THREE.Group(), stale: true }); c.g.position.set(c.x, 0, c.z); this.v.group.add(c.g); } return c; }
  /* fingers first, so the walkways fill what is left; a few jetties at a time */
  update(f) {
    const v = this.v; let n = 6; for (const long of [false, true]) for (const s of v.sites) { if (!n) break; if (s.r.k !== 'pontoon' || s.poly || !s.pts || (s.len > FINGER) !== long || this.done.has(s) || !s.stocked || Math.hypot(s.x - f.x, s.z - f.z) - s.R > FAR - 100 || s.pts.some(p => !v.ready(...p))) continue; this.fill(s); n--; }
    for (const s of this.done) if (!s.live) { this.done.delete(s); this.lose(b => b.s === s); }
    for (const [k, c] of this.cells) { if (c.stale) this.draw(k, c); else c.g.visible = Math.hypot(c.x - f.x, c.z - f.z) < FAR; }
  }
  lose(which) { const gone = this.boats.filter(which); if (!gone.length) return; this.boats = this.boats.filter(b => !gone.includes(b)); for (const b of gone) this.cell(b).stale = true; }
  /* a boat you can take has the better claim to a berth */
  yieldTo(id, x, z, yaw) { if (HULL[id]) { const r = boatRect(id, x, z, yaw, .3); this.lose(b => overlaps(r, b.rect)); } }
  draw(k, c) {
    for (const m of [...c.g.children]) { c.g.remove(m); m.dispose(); } c.stale = false; const by = new Map(), M = new THREE.Matrix4(); for (const b of this.boats) if (Math.floor(b.x / CELL) + ',' + Math.floor(b.z / CELL) === k) { const t = b.id + ',' + b.paint % 3; (by.get(t) || by.set(t, []).get(t)).push(b); }
    if (!by.size) { this.v.group.remove(c.g); this.cells.delete(k); return; }
    for (const [t, l] of by) { const [id, p] = t.split(','); for (const [geo, mat] of craftBody(id === 'sloop' ? 'yacht' : id, +p)) { const m = new THREE.InstancedMesh(geo, mat, l.length); m.userData.l = l; l.forEach((b, i) => m.setMatrixAt(i, M.makeRotationY(b.yaw).setPosition(b.x - c.x, 0, b.z - c.z))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += 2; c.g.add(m); } }
  }
  /* every boat rides the water under it: each frame close by, now and then further off */
  float(f, H) {
    this.tick = (this.tick || 0) + 1; let n = 0; for (const c of this.cells.values()) { n++; if (!c.g.visible || (Math.hypot(c.x - f.x, c.z - f.z) > 260 && (this.tick + n) % 8)) continue;
      for (const m of c.g.children) { m.userData.l.forEach((b, i) => { const k = SCALE[b.id] || 1, { y, pitch } = sit(b.id, b.x, b.z, b.rect.u, b.rect.v, H, _o); (b.at ||= {}).y = y; _e.set(pitch, b.yaw, 0); m.setMatrixAt(i, _m.compose(_p.set(b.x - c.x, y, b.z - c.z), _q.setFromEuler(_e), _s.setScalar(k))); }); m.instanceMatrix.needsUpdate = true; } }
  }
  blocks(x, z, r) { for (const { rect: q } of this.boats) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.u + dz * q.v) < q.l + r && Math.abs(dx * q.v - dz * q.u) < q.b + r) return true; } return false; }
  boxes(x, z, r = 12) { return this.boats.filter(b => Math.abs(b.x - x) < r && Math.abs(b.z - z) < r).map(({ rect: q }) => { const a = Math.atan2(q.u, q.v) / 2; return { c: [q.x, .3, q.z], h: [q.b * .8, 1.1, q.l * .92], q: [0, Math.sin(a), 0, Math.cos(a)] }; }); }
  clear() { for (const c of this.cells.values()) { for (const m of c.g.children) m.dispose(); this.v.group.remove(c.g); } this.boats = []; this.cells.clear(); this.done.clear(); }
}
