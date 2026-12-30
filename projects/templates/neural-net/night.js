// What the shared timetable (sim.js) looks like from inside: the relays you hold, the dark they push back, the parcel in your arms, the door to take next, and what people have left behind.
import * as THREE from 'three';
import { world, destination } from './data.js';
import { cel, glow } from './paint.js';
import { blackout, offers, RELAYS, RELAY, REACH, STOPS, TRACES } from './sim.js';

const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** The first door of the shortest walk between two places, or null. */
export function route(from, to, state = {}) {
  if (from === to) return null; const seen = new Set([from]); let edge = [[from, null, 0]]; while (edge.length) { const next = []; for (const [s, first, n] of edge) for (const [id, l] of Object.entries(world(s)?.links || {})) { if (l.needs) continue; const d = destination(s, id, state); if (!d || d[0] === 'home' || seen.has(d[0]) || !world(d[0])) continue; const f = first || id; if (d[0] === to) return { link: f, doors: n + 1 }; seen.add(d[0]); next.push([d[0], f, n + 1]); } edge = next; } return null;
}
const HALO = 'vec2 q=v-.5;float a=max(0.,.25-dot(q,q)*1.02);a*=a*9.;';
export class Night {
  constructor(g) { this.g = g; this.off = Date.now() / 1000 - performance.now() / 1000; this.s = { coins: 0, rep: 0, job: null, e: -1, done: [0, 0, 0, 0, 0], over: false, kept: 0, traces: [] }; this.k = 0; this.group = null; this.parcels = new Map(); this.way = null; }
  now() { return performance.now() / 1000 + this.off; }
  get b() { return blackout(this.now()); }
  hear(m) {
    const g = this.g, H = g.hud;
    if (m.k === 'sim') { this.off = m.now - performance.now() / 1000; const had = this.s.job, was = this.s; this.s = { ...m, job: m.job || null, traces: m.traces || [] }; if (was.e === m.e) m.done.forEach((v, i) => { if (v >= RELAY && was.done[i] < RELAY) { g.sound.play('ding'); g.shake = 0.05; } }); if (m.job?.got && !had?.got) { g.sound.play('take'); H.note('Parcel for ' + STOPS[m.job.to][1] + ', ' + world(STOPS[m.job.to][0]).name + '. The lines do not carry parcels, so follow the doors.', 'item'); } this.dirty = true; H.fresh?.(); }
    if (m.k === 'pay') { g.sound.play('take'); H.paid(m.n, m.why); }
    if (m.k === 'lit') { const w = world(m.place), l = m.by || [], n = l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]; g.sound.play('bell'); H.note((n || 'Somebody') + ' brought the lights back in ' + (w?.name || 'the dark') + '.', 'item'); if (g.sector === m.place && !g.opt.calm) g.flash = 0.6; }
  }
  /** what there is to press E at */
  see(see) {
    const g = this.g, b = this.b, R = b.on && !this.s.over && b.e === this.s.e && b.place === g.sector ? RELAYS[b.place] : []; R.forEach((r, i) => { if (this.s.done[i] < RELAY && Math.abs(g.pos.y - r[1]) < 3) see('relay', i, [r[0], r[2]], 'Hold to mend the relay', REACH - 0.25); });
    const J = this.s.job; if (J) { const [s, , x, z] = STOPS[J.got ? J.to : J.from]; if (s === g.sector) see('stop', 0, [x, z], J.got ? 'Leave the parcel here' : 'Pick up the parcel', 3); }
  }
  use(h) { if (h.kind === 'stop') { this.g.net.send({ k: 'job', op: 'touch' }); this.g.bodies.get(this.g.id)?.f.act('nod'); } else this.mend(h.id); }
  mend(i) { const g = this.g; if (g.time - (this.sent || 0) < 0.45) return; this.sent = g.time; g.net.send({ k: 'hold', i }); const r = RELAYS[g.sector][i]; g.burst(new V3(r[0] + (Math.random() - 0.5) * 0.4, r[1] + 1.1 + Math.random() * 0.3, r[2]), 0.35, 0.2, '#ffd27a'); g.sound.play('use', 0.45); }
  leave(kind) { this.g.net.send({ k: 'trace', kind }); }
  // ---------- things standing in the place ----------
  build(P) {
    this.drop(); const g = this.g, G = this.group = new THREE.Group(), sky = P.sky, b = this.b; this.home = g.sector; this.e = b.e; this.relays = []; this.dirty = false; P.scene.add(G); const box = (w, h, d, c, o) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cel({ color: c, ...o }, sky)), k = 1 / (P.expo || P.grade?.expo || 1);
    if (b.place === g.sector) RELAYS[b.place].forEach((r, i) => { const q = new THREE.Group(), post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 1, 10), cel({ color: '#2b2730', gloss: 0.5 }, sky)), body = box(0.52, 0.62, 0.34, '#8f3129'), lid = box(0.6, 0.07, 0.42, '#2b2730'), dial = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.2, 40), glow('#ffd27a', { frag: 'vec2 q=v-.5;float n=fract(atan(q.x,q.y)/6.2832+1.);float a=n<t?1.:.12;' })), halo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), glow('#ff5a3c', { frag: HALO })), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 9, 8, 1, true), glow('#ff5a3c', { frag: 'float a=pow(1.-v.y,2.);' })); post.position.y = 0.5; body.position.y = 1.2; lid.position.y = 1.54; dial.position.set(0, 1.22, 0.18); const back = dial.clone(); back.rotation.y = Math.PI; back.position.z = -0.18; halo.position.y = 1.3; beam.position.y = 6; for (const [x, y] of [[-0.18, 0.96], [0.18, 0.96], [0, 0.94]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 6), cel({ color: '#17131b' }, sky)); c.position.set(x, y - 0.42, 0.1); c.rotation.z = x * 0.7; q.add(c); } q.add(post, body, lid, dial, back, halo, beam); q.position.set(...r); q.rotation.y = i * 1.3; G.add(q); this.relays.push({ q, dial, halo, beam, k, i, p: new V3(...r) }); });
    const count = {}; for (const t of this.s.traces) { const q = this.thing(t.kind, sky, k); q.position.set(t.x, t.y + 0.01, t.z); q.rotation.y = t.id * 2.4; q.userData.t = t; G.add(q); count[t.kind] = 1; }
    const J = this.s.job; if (J) { const [s, , x, z] = STOPS[J.got ? J.to : J.from]; if (s === g.sector) { const y = this.floor = g.floorAt(s, x, z), q = new THREE.Group(), ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.72, 48), glow('#ffd27a', { k: 1.2 * k, frag: 'float a=1.;' })), halo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), glow('#ffd27a', { k: 0.5 * k, frag: HALO })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; halo.position.y = 0.6; q.add(ring, halo); if (!J.got) { const p = this.box(sky); p.position.y = 0.2; q.add(p); } q.position.set(x, y, z); q.userData.face = halo; G.add(q); } }
  }
  box(sky) { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.34), cel({ color: '#b98a54', figure: true }, sky)), t = new THREE.Mesh(new THREE.BoxGeometry(0.455, 0.07, 0.355), cel({ color: '#c8342c', figure: true }, sky)), u = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.33, 0.355), cel({ color: '#c8342c', figure: true }, sky)); g.add(a, t, u); return g; }
  thing(kind, sky, k) {
    const q = new THREE.Group(), m = (geo, c, o = {}) => { const e = new THREE.Mesh(geo, cel({ color: c, side: THREE.DoubleSide, ...o }, sky)); q.add(e); return e; }, flame = (y, s, c) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(s, s), glow(c, { k, frag: HALO })); h.position.y = y; q.add(h); (q.userData.faces ||= []).push(h); };
    if (kind === 'candle') { m(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 10), '#efe3c2').position.y = 0.12; m(new THREE.SphereGeometry(0.03, 8, 8), '#ffd27a', { glow: 3, emissive: '#ffb648' }).position.y = 0.28; flame(0.3, 1.1, '#ffb648'); }
    if (kind === 'lantern') { m(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 14, 1, true), '#d8553a', { glow: 2, emissive: '#a03018' }).position.y = 0.2; for (const y of [0.05, 0.36]) m(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 14), '#2b2028').position.y = y; flame(0.22, 1.9, '#ff8a4a'); }
    if (kind === 'boat') { const s = new THREE.Shape([[-0.3, 0.12], [0.3, 0.12], [0.16, 0], [-0.16, 0]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }); m(g, '#f2e6c8').position.set(0, 0.01, -0.07); m(new THREE.ConeGeometry(0.15, 0.26, 3), '#fff4dc').position.y = 0.2; }
    if (kind === 'flower') for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.cos(a) * 0.09, z = Math.sin(a) * 0.09, h = 0.24 + (i % 3) * 0.05; m(new THREE.CylinderGeometry(0.008, 0.008, h, 5), '#4c6a3c').position.set(x, h / 2, z); m(new THREE.IcosahedronGeometry(0.05, 0), ['#c8342c', '#e6b93a', '#efe3c2'][i % 3]).position.set(x, h, z); }
    if (kind === 'star') { const s = new THREE.Shape(), n = 10; for (let i = 0; i < n; i++) { const r = i % 2 ? 0.09 : 0.23, a = i / n * Math.PI * 2; i ? s.lineTo(Math.sin(a) * r, Math.cos(a) * r) : s.moveTo(Math.sin(a) * r, Math.cos(a) * r); } const e = m(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), '#ffe08a', { glow: 1.6, emissive: '#a87420' }); e.position.y = 1.9; q.userData.spin = e; flame(1.9, 1.5, '#ffd27a'); }
    return q;
  }
  drop() { if (!this.group) return; this.group.removeFromParent(); this.group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); this.group = null; }
  step(dt, P) {
    const g = this.g, b = this.b; if (this.home !== g.sector || this.e !== b.e || this.dirty || !this.group || this.group.parent !== P.scene) this.build(P); const t = g.time, fresh = this.s.e === b.e, dark = b.place === g.sector && b.on && !(fresh && this.s.over), mended = fresh ? this.s.done.reduce((a, v) => a + v, 0) / (RELAY * 5) : 0;
    // the dark comes in with a stutter and leaves a fifth at a time
    const want = dark ? 1 - mended * 0.75 : 0; this.k += (want - this.k) * Math.min(1, dt * (want > this.k ? 1.6 : 3)); const stutter = g.opt.calm || !dark || this.k > 0.9 ? 0 : Math.sin(t * 31) * Math.sin(t * 17) > 0.3 ? 0.35 : 0, k = clamp(this.k + stutter * (1 - this.k), 0, 1), u = g.paint.u, e = P.grade.expo ?? 1; u.expo.value = e * (1 - 0.72 * k); u.sat.value = (P.grade.sat ?? 1.08) / 1.08 * (1 - 0.5 * k); this.dim = 1 / (1 - 0.72 * k);
    if (dark !== this.was) { if (dark && this.was !== undefined) { g.sound.play('down', 0.8); g.hud.note('The power has gone in ' + world(b.place).name + '. Hold the five relays together to bring it back.', 'item'); } this.was = dark; }
    for (const r of this.relays) { const v = fresh ? this.s.done[r.i] / RELAY : 0, on = dark && v < 1; r.dial.material.uniforms.t.value = v; r.dial.material.uniforms.k.value = 1.6 * r.k * this.dim; r.halo.visible = dark || v >= 1; r.beam.visible = on; const pulse = 0.65 + 0.35 * Math.sin(t * 5 + r.i); r.halo.material.uniforms.c.value.set(v >= 1 ? '#ffd27a' : '#ff5a3c'); r.halo.material.uniforms.k.value = r.k * this.dim * (v >= 1 ? 0.8 : pulse); r.beam.material.uniforms.k.value = r.k * this.dim * 0.7 * pulse; r.halo.quaternion.copy(r.q.quaternion).invert().multiply(g.camera.quaternion); }
    for (const q of this.group.children) { const U = q.userData, inv = q.quaternion.clone().invert(); for (const f of [...(U.faces || []), ...(U.face ? [U.face] : [])]) { f.quaternion.copy(inv).multiply(g.camera.quaternion); if (U.t) f.material.uniforms.k.value = r1(P) * (0.75 + 0.2 * Math.sin(t * 7 + U.t.id)) * this.dim; } if (U.spin) { U.spin.rotation.y = t * 0.6; } }
    const h = g.hint; if (h?.kind === 'relay' && g.keys.has('e') && !g.hud.typing) this.mend(h.id);
  }
  /** a parcel in somebody's arms */
  carry(id, b, on) { let m = this.parcels.get(id); if (m && (!on || m.parent !== b.f.root)) { m.removeFromParent(); this.parcels.delete(id); m = null; } if (on && !m) { m = this.box(this.g.P().sky); m.position.set(0, Math.min(1.12, (b.f.height || 1.7) * 0.62), 0.36); b.f.root.add(m); this.parcels.set(id, m); } }
  /** labels for what matters now: relays still dark, the parcel's next door, and the thing you are looking at that somebody left */
  ways() {
    const g = this.g, out = [], b = this.b, add = (id, p, name, sub) => out.push({ id, p, name, sub: sub ?? Math.round(p.distanceTo(g.pos)) + ' m' }); if (b.on && b.place === g.sector && !this.s.over) { for (const r of this.relays) { const v = this.s.e === b.e ? this.s.done[r.i] : 0; if (v < RELAY) add('relay' + r.i, r.p.clone().setY(r.p.y + 2), 'Relay', v ? Math.round(v / RELAY * 100) + '%' : undefined); } }
    const to = this.goal(); if (to) { if (to.sector === g.sector) { if (to.at) add('goal', new V3(to.at[0], (this.floor ?? g.pos.y) + 1.5, to.at[1]), to.name); } else { const key = g.sector + to.sector; if (this.way?.key !== key) this.way = { key, r: route(g.sector, to.sector, g.world) }; const r = this.way.r, l = r && world(g.sector).links[r.link], d = r && g.leads(r.link); if (l) add('goal', new V3(l.at[0], (l.y3 ?? l.y ?? 0) + 2.1, l.at[1]), d && world(d[0]) ? world(d[0]).name : l.label, 'to ' + to.name + ', ' + (r.doors === 1 ? '1 door' : r.doors + ' doors')); } }
    for (const q of this.group?.children || []) { const t = q.userData.t; if (t && q.position.distanceTo(g.pos) < 2.6) { add('trace' + t.id, q.position.clone().setY(t.y + (t.kind === 'star' ? 2.3 : 0.7)), TRACES[t.kind][0], 'left by ' + t.by); break; } } return out;
  }
  goal() { const J = this.s.job; if (J) { const [s, n, x, z] = STOPS[J.got ? J.to : J.from]; return { sector: s, name: n, at: [x, z] }; } if (this.follow && this.follow.e === this.b.e && !this.s.over) return { sector: this.b.place, name: 'the blackout' }; return null; }
  offers() { return offers(this.now()).map(o => ({ ...o, from: STOPS[o.from], to: STOPS[o.to] })); }
}
const r1 = P => 1 / (P.expo || P.grade?.expo || 1);
