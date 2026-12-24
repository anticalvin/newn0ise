// People where people are. The simulation walks a crowd along every street; this puts others at the places that gather them: chairs outside a spaza, a queue at the taxi rank, tables at a café,
// a fruit seller on a busy corner, neighbours on the stoep. Everyone has a place and hours of their own, is the same person every time, and leaves on foot when something frightens them.
// gather() and chat() are pure, so node can test them. sim.js moves and draws the people, rig.js gives the nearest ones a full body.
import * as THREE from 'three';
import { inShadow } from './ground.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { h1, KEEPER } from './stalls.js';
import { TRADE, tradeOf, stallShape } from './market.js';
import { laneInfo } from './roads.js';
import { Leisure } from './leisure.js';
import { campShape, ROUGH, NAMES as ROUGHS } from './looks.js';
/* Foot traffic uses only genuinely walkable roads. Pedestrian-only
   overpasses remain eligible, but car ramps and sidewalks tagged absent are not. */
export function pedestrianRoad(e) {
  if(!e?.cls || !e.r || /^(motorway|trunk_link|primary_link|secondary_link|tertiary_link)/.test(e.c) || e.r.motorroad==='yes' || e.r.foot==='no' || (e.c==='trunk' && laneInfo(e.r).sidewalk!=='mapped') || (e.r.tunnel && e.r.tunnel!=='no')) return false;
  if (!e.cls.car) return !/^(cycleway)$/.test(e.c);
  if (/^(service|track)$/.test(e.c)) return false;
  if (e.c==='living_street') return !e.r.deck && !(e.r.bridge && e.r.bridge!=='no');
  return laneInfo(e.r).sidewalk!=='none' && (!(e.r.deck || (e.r.bridge && e.r.bridge!=='no')) || laneInfo(e.r).sidewalk==='mapped');
}

/* Ground gatherings must have a safe walking exit. A closer motorway or elevated
   sidewalk must not assign somebody in front of a shop to the wrong deck. */
export function nearestStreetWalk(graph,x,z,radius=70) {
  let best=null;const cx=Math.floor(x/128),cz=Math.floor(z/128),range=Math.ceil(radius/128);
  for(let i=cx-range;i<=cx+range;i++)for(let j=cz-range;j<=cz+range;j++)
    for(const e of graph.cells.get(i+','+j)||[]){
      if(!pedestrianRoad(e)||e.r.deck||(e.r.bridge&&e.r.bridge!=='no')||Number(e.r.layer)>0)continue;
      const dx=e.b.x-e.a.x,dz=e.b.z-e.a.z,t=Math.max(0,Math.min(1,((x-e.a.x)*dx+(z-e.a.z)*dz)/(dx*dx+dz*dz||1)));
      const d=Math.hypot(x-e.a.x-dx*t,z-e.a.z-dz*t);
      if(d<radius&&(!best||d<best.d))best={edge:e,t,d};
    }
  return best;
}


/* who gathers at a place of this kind: [groups, from hour, to hour]. A group is [form, people]. Null where nobody is put: schools, clinics and places of worship are left in peace. */
const AT = [
  [/taxi|bus_station/, [['queue', 7], ['vendor', 2], ['vendor', 2], ['chat', 4], ['seats', 3], ['vendor', 2], ['vendor', 2]], 4.5, 21], [/marketplace/, [['vendor', 2], ['vendor', 2], ['vendor', 2], ['vendor', 2], ['chat', 4], ['vendor', 2], ['vendor', 2], ['stand', 2]], 7, 18], [/supermarket|mall|department/, [['chat', 3], ['stand', 2], ['vendor', 2]], 8, 20],
  [/pub|bar|nightclub/, [['chat', 4], ['chat', 3], ['stand', 2]], 16, 2], [/restaurant|cafe|bakery/, [['stand', 1], ['chat', 2]], 7, 22], [/fast_food/, [['chat', 3], ['seats', 2]], 9, 23], [/convenience|alcohol|general|kiosk/, [['seats', 2], ['chat', 2]], 7, 20], [/hairdresser|beauty/, [['seats', 3]], 8, 18], [/car_repair|tyres|car_wash/, [['seats', 2], ['stand', 2]], 8, 18], [/^shop:/, [['stand', 1]], 9, 17], [/hotel|museum|library|post_office|bank|townhall/, [['stand', 2]], 8, 18]
];
export const gather = kind => { const r = AT.find(([m]) => m.test(kind)); return r ? { groups: r[1], from: r[2], to: r[3] } : null; };
export const awake = (from, to, h) => from <= to ? h >= from && h < to : h >= from || h < to;
/* where the people of one group stand, in metres from its middle, facing z+ to the street: [x, z, yaw, pose, prop] */
export function form(kind, n, seed, trade = 'fruit') {
  const r = k => h1(seed, k, 41), out = []; if (kind === 'chat') { const a0 = r(0) * 6.28, R = .55 + n * .1; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (r(i + 3) - .5) * .5; out.push([Math.sin(a) * R, Math.cos(a) * R, a + Math.PI, r(i + 9) > .8 ? 'hold' : 'stand', null]); } }
  else if (kind === 'queue') for (let i = 0; i < n; i++) out.push([(i - n / 2) * .82 + (r(i) - .5) * .2, (r(i + 20) - .5) * .3, Math.PI / 2 + (r(i + 40) - .5) * .6, r(i + 60) > .66 ? 'phone' : 'stand', null]);
  else if (kind === 'seats') for (let i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * .95, r(i) * .3, (r(i + 5) - .5) * .7, 'sit', r(i + 8) > .35 ? 'chair' : 'crate']); else if (kind === 'vendor') { out.push(TRADE[trade].keeper); if (n > 1) out.push(TRADE[trade].guest); }
  else for (let i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * 2.3, r(i) * .5, (r(i + 5) - .5) * 1.6, r(i + 7) > .5 ? 'phone' : 'stand', null]); return out;
}
/* a name for somebody you have talked to, always the same one */
const GIVEN = ['Lerato', 'Sipho', 'Ayesha', 'Pieter', 'Nomsa', 'Riaan', 'Zanele', 'Themba', 'Fatima', 'Kagiso', 'Anele', 'Johan', 'Priya', 'Bongani', 'Chantel', 'Tshepo', 'Naledi', 'Imraan', 'Lindiwe', 'Marius', 'Refilwe', 'Dumisani', 'Shireen', 'Vusi'], KIN = ['Mokoena', 'Adams', 'Botha', 'Dlamini', 'Naidoo', 'Khumalo', 'Jacobs', 'Molefe', 'Van Wyk', 'Zulu', 'Petersen', 'Nkosi', 'Pillay', 'Sithole', 'Fortuin', 'Mabaso'];
export const person = a => GIVEN[a.seed % GIVEN.length] + ' ' + KIN[Math.floor(a.seed / 31) % KIN.length];
const NAMES = ['Ma Thembi', 'Bra Sizwe', 'Aunty Farida', 'Tannie Rina', 'Mr Naidoo', 'Mama Joyce', 'Oom Hennie', 'Sis Nandi', 'Uncle Achmat', 'Gogo Beauty', 'Ntate Pule', 'Miss Daniels'];
const LINES = {
  keeper: ['Bread is fresh. The change is not.', 'Airtime, bread, cold drink. In that order.', 'No credit. My mother asked, and I said the same.'],
  any: ['Sharp. All good this side.', 'You look like someone who is going somewhere.', 'I am waiting for my cousin. He said five minutes, so I have an hour.', 'If you see a green lunchbox, it is mine.', 'My phone is on two percent and I am living dangerously.', 'I came out for bread. That was this morning.'], morning: ['Morning. Coffee first, then opinions.', 'You are early. Or you are very late.'], night: ['Evening. Watch the kerbs, that light has been off since winter.', 'Late, hey. Go well.'], lie: ['Ten more minutes. I said that an hour ago.', 'Mind the towel. Sand gets everywhere.'], bench: ['Sit, sit. There is always one more plate.'], braai: ['The wors is nearly there. Nearly is a long time.', 'Rule one: one person at the fire. Rule two: that is me.'], swim: ['Cold? No, no. It is refreshing.'], sit: ['Pull up a crate if you like. I mean it. That one is a crate.', 'I sit here every day. The street does not miss a thing, and neither do I.', 'My knees have retired. The rest of me is in negotiations.'], queue: ['The next one is full, the one after that is broken, the one after that is ours.', 'Do not stand on that side, that is the queue for the other queue.'], wind: ['This wind took my washing to another suburb.'], WC: ['If the mountain has its cloth on, take a jersey.', 'Is it far? In this town everything is twenty minutes or two hours.'], GP: ['Everybody here is on their way to a meeting about another meeting.', 'It will rain at four. It always rains at four.'], KZN: ['Eish, this humidity. I am mostly soup.', 'The sea is warm. That is the whole argument.'], again: ['You again. Good.', 'Still here. Both of us.', 'We must stop meeting like this. Or start paying rent.']
};
/* what someone says when you greet them. place: a real named spot nearby and which way it is, or null */
export function chat(seed, { hour = 12, pose = 'stand', prov = 'WC', wind = 0, met = 0, place = null } = {}) { const r = h1(seed, met, 77); if (place && met < 2 && r > .5) return `${place.n} is about ${place.d} ${place.way} of here. Tell them I sent you. They will not know who I am.`; const l = met ? LINES.again : [...LINES.any, ...(hour < 10 && hour > 4 ? LINES.morning : hour > 19 || hour < 4 ? LINES.night : []), ...(LINES[pose] || []), ...(wind > .6 ? LINES.wind : []), ...(LINES[prov] || [])]; return l[Math.floor(h1(seed, met, 79) * l.length)]; }
const WAYS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']; export const way = (dx, dz) => WAYS[Math.round((Math.atan2(dx, -dz) + Math.PI * 2) / (Math.PI / 4)) % 8];

// ---------- the furniture ----------
const paint = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; }, box = (w, h, d, x, y, z, c = 0xffffff) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c); let _g;
function shapes() {
  if (_g) return _g; const leg = (x, z) => box(.035, .43, .035, x, .215, z), chair = mergeGeometries([box(.44, .035, .42, 0, .44, 0), box(.42, .4, .03, 0, .68, -.2), box(.035, .03, .4, -.22, .64, 0), box(.035, .03, .4, .22, .64, 0), leg(-.19, .18), leg(.19, .18), leg(-.19, -.18), leg(.19, -.18)]);
  const slats = []; for (const y of [.06, .19, .32]) { slats.push(box(.44, .09, .02, 0, y, .17), box(.44, .09, .02, 0, y, -.17), box(.02, .09, .34, .21, y, 0), box(.02, .09, .34, -.21, y, 0)); } slats.push(box(.42, .03, .34, 0, .39, 0)); const crate = mergeGeometries(slats);
for (const g of [chair, crate]) g.computeVertexNormals(); return _g = { chair, crate };
}
const PLASTIC = [0xf0efe9, 0x2f6a4a, 0xa8322b, 0x2c4f86, 0xf0efe9];

export class StreetLife {
  constructor(world) { this.w = world; this.leisure = new Leisure(world); this.sets = new Map(); this.mat = null; this.stats = { people: 0, groups: 0 }; }
  /* one tile's gatherings, laid out once its streets, walls and shopfronts are in */
  build(t) { const g = this.lay(t); let r; do r = g.next(); while (!r.done); return r.value; }
  /* the same a little at a time; the first step hands over the set, so a square that leaves half way can be cleared */
  *lay(t) {
    const w = this.w, S = { t, sim: w.sim, ids: [], group: new THREE.Group(), props: { chair: [], crate: [] }, stalls: {}, stands: {}, fires: [], vendors: [] }; const own = []; let budget = w.regionKey ? 380 : 90; const E = (w.graph.byTile.get(t.key) || []).filter(e => e.len > 18 && e.cls.car && pedestrianRoad(e) && !e.r.deck && !(e.r.bridge && e.r.bridge!=='no')), free = (x, z, m = .35) => !w.stage?.taken(t, x - t.ox, z - t.oz) && !w.bi.inside(x, z) && w.graph.clearOfRoads(x, z, m);
    const put = (x, z, yaw, groups, from, to, seed, tag) => { let off = 0; const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b) => [x + c * a + s * b, z - s * a + c * b]; groups.forEach(([kind, n], gi) => { if (budget < 1) return; const trade = kind === 'vendor' ? tradeOf(seed, gi) : undefined, M = form(kind, n, seed + gi * 13, trade), half = kind === 'queue' ? n * .42 : kind === 'seats' ? n * .5 : kind === 'vendor' ? 1.55 : .9, mid = gi === 0 ? 0 : (gi % 2 ? 1 : -1) * (off + half + .7); if (gi === 0 || gi % 2 === 0) off = Math.max(off, Math.abs(mid) + half);
        const near = nearestStreetWalk(w.graph,x,z); if(!near)return; if (kind === 'vendor') { const [vx, vz] = at(mid, .1); if (![[-1.3, -.8], [1.3, -.8], [-1.3, .6], [1.3, .6], [0, -.9], [0, 0], [0, .7]].every(([a, b]) => free(...at(mid + a, b), .2))) return; const rise = [[-1.2, -.8], [1.2, -.8], [-1.2, .7], [1.2, .7]].map(([a, b]) => w.groundAt(...at(mid + a, b))); if (Math.max(...rise) - Math.min(...rise) > .4) return; (S.stalls[trade] ||= []).push([vx, vz, yaw]); const T = TRADE[trade]; if (T.smoke) { const [fx, fz] = at(mid + T.smoke[0], .1 + T.smoke[2]); S.fires.push([fx, fz, from, to]); } const [bx, bz] = at(mid, 1.15); S.vendors.push({ id: 'v' + t.key + seed + gi, k: T.k, trade, n: NAMES[Math.floor(h1(seed, gi, 7) * NAMES.length)] + '’s ' + T.of, x: bx, z: bz, yaw, from, to }); S.groups = 1; }
        M.forEach(([a, b, q, pose, prop], i) => { const [px, pz] = at(mid + a, b + .1); if (budget < 1 || !free(px, pz)) return; const id = `${t.key}#s${tag}${gi}_${i}`, k = h1(seed, gi * 9 + i, 31), h0 = (from + (k - .5) * 1.4 + 24) % 24, h2 = (to + (h1(seed, i, 33) - .5) * 1.6 + 24) % 24; budget--; if (prop) S.props[prop].push([px, pz, q + yaw, Math.floor(k * 5)]); own.push({ id, x: px, z: pz, yaw: q + yaw, pose, kind, from: h0, to: h2, seed: Math.floor(k * 1e6) + i }); }); this.stats.groups++; }); };
    const byRank = (t.doors || []).map(d => [h1(d.id % 9973, 3), d]).sort((a, b) => (gather(b[1].k)?.groups.length || 0) - (gather(a[1].k)?.groups.length || 0) || a[0] - b[0]); yield S; let di = 0; for (const [r, d] of byRank) { const i = di++; if (i % 6 === 5) yield; const g = gather(d.k); if (g && (g.groups.length > 1 || r > .35)) put(d.x + Math.sin(d.yaw) * .9, d.z + Math.cos(d.yaw) * .9, d.yaw, g.groups, g.from, g.to, (d.id % 9973) + 1, 'd' + i + '_'); } yield;
    for (const [x, z, yaw, i] of t.seats || []) if (budget > 0 && h1(i, t.tx, 5) > .45) { const id = `${t.key}#sc${i}`, k = h1(i, t.tz, 6); if (w.sim.actors.has(id)) continue; budget--; const near = nearestStreetWalk(w.graph,x,z); if(!near||!free(x,z))continue; w.sim.actors.set(id, { id, kind: 'ped', still: { x, z, yaw, pose: 'sit', kind: 'seats', from: 7 + k * 2, to: 20 + k * 3 }, ak: near?.edge.a.k, bk: near?.edge.b.k, t: near?.t ?? .5, dir: 1, speed: 1.2, seed: Math.floor(k * 2 ** 31), x, z, px: x, pz: z, yaw, tier: 'far', last: 0, acc: 0, hue: k, tile: t.key }); S.ids.push(id); }
    for (const s of w.life.stalls.all()) if (s.kind === 'spaza' && w.tileAt(s.x, s.z) === t) { const a = 3.4, c = Math.cos(s.yaw), q = Math.sin(s.yaw); put(s.x + c * a + q * 1.6, s.z - q * a + c * 1.6, s.yaw, [['seats', 2], ['chat', 3]], 6.5, 21, Math.floor(s.seed * 9e3) + 5, 'z' + Math.round(s.x)); }
    // the stoep: neighbours outside on quiet streets, and a table of fruit where a busy road has room for one
    const quiet = E.filter(e => /residential|living_street|unclassified/.test(e.c)), busy = E.filter(e => /primary|secondary|tertiary/.test(e.c) && e.len > 30); for (const [i, e] of quiet.entries()) { const r = h1(t.tx * 7 + i, t.tz, 91); if (r < .6 || budget < 1) continue; if (i % 6 === 5) yield; const p = w.life.spot(e, .25 + .5 * h1(i, t.tx, 93), r > .8 ? 1 : -1, 1.9); put(p.x, p.z, p.yaw + Math.PI, [r > .82 ? ['chat', 2 + Math.floor(h1(i, 5) * 3)] : ['seats', 1 + Math.floor(h1(i, 6) * 3)]], 7.5, 20.5, i * 17 + 3, 'q' + i + '_'); } yield;
    for (const [i, e] of busy.entries()) { const r = h1(t.tx * 5 + i, t.tz, 95); if (r < .52 || budget < 1) continue; if (i % 4 === 3) yield; const p = w.life.spot(e, .3 + .4 * h1(i, t.tz, 97), r > .76 ? 1 : -1, 2.2); put(p.x, p.z, p.yaw + Math.PI, r > .86 ? [['vendor', 2], ['vendor', 2], ['vendor', 2]] : [['vendor', 2]], 6.5, 18.5, i * 19 + 7, 'b' + i + '_'); } yield;
    this.mat ||= inShadow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide })); const G = shapes(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color(); for (const k of Object.keys(G)) { const l = S.props[k]; if (!l.length) continue; const m = new THREE.InstancedMesh(G[k], this.mat, l.length); m.castShadow = m.receiveShadow = true; m.userData.shared = true; l.forEach(([x, z, yaw, col], i) => { m.setMatrixAt(i, M.compose(new THREE.Vector3(x - t.ox, w.groundAt(x, z), z - t.oz), q.setFromAxisAngle(up, yaw), one)); m.setColorAt(i, c.set(PLASTIC[col])); }); m.computeBoundingSphere(); S.group.add(m); }
    for (const k in S.stalls) { const l = S.stalls[k], m = new THREE.InstancedMesh(stallShape(k), this.mat, l.length); m.name = 'stall ' + k; S.stands[k] = m; m.castShadow = m.receiveShadow = true; m.userData.shared = true; l.forEach(([x, z, yaw], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(x - t.ox, w.groundAt(x, z), z - t.oz), q.setFromAxisAngle(up, yaw), one))); m.computeBoundingSphere(); S.group.add(m); }
    // people who sleep outside: two or three to a square with shops, on a quiet bit of pavement, each with their own things
    if (w.regionKey && (t.doors?.length || 0) > 12) { const spots = []; for (const [i, e] of E.entries()) { if (spots.length > 2) break; if (h1(t.tx * 11 + i, t.tz, 131) < .9) continue; const p = w.life.spot(e, .3 + .4 * h1(i, t.tz, 133), h1(i, t.tx, 135) > .5 ? 1 : -1, 2.6), q = Math.sin(p.yaw), k = Math.cos(p.yaw), at = (a, b) => [p.x + k * a + q * b, p.z - q * a + k * b]; if (![[0, 0], [-1.6, 0], [1.4, 0], [0, 1.1], [0, -.6]].every(([a, b]) => free(...at(a, b), .2))) continue; const near = nearestStreetWalk(w.graph, p.x, p.z); if (!near) continue; spots.push([p.x, p.z, p.yaw]); const id = `${t.key}#rough${i}`, r = h1(i, t.tx, 137), [x, z] = at(.1, .42); if (w.sim.actors.has(id)) continue; w.sim.actors.set(id, { id, kind: 'ped', still: { x, z, yaw: p.yaw, pose: 'ground', kind: 'rough', from: 0, to: 24, name: ROUGHS[Math.floor(r * ROUGHS.length)] }, ak: near.edge.a.k, bk: near.edge.b.k, t: near.t, dir: 1, speed: 1, seed: Math.floor(r * 2 ** 31), x, z, px: x, pz: z, yaw: p.yaw, tier: 'far', last: 0, acc: 0, hue: r, tile: t.key }); S.ids.push(id); }
      if (spots.length) { const m = new THREE.InstancedMesh(campShape(), this.mat, spots.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), I = new THREE.Vector3(1, 1, 1); m.name = 'camps'; m.castShadow = m.receiveShadow = true; m.userData.shared = true; spots.forEach(([x, z, yaw], i) => m.setMatrixAt(i, M4.compose(new THREE.Vector3(x - t.ox, w.groundAt(x, z), z - t.oz), Q.setFromAxisAngle(Y, yaw), I))); m.computeBoundingSphere(); S.group.add(m); } }
    yield; // the people of the street's scenes, and what they sell
    { const P = w.stage?.people(t); if (P) { S.vendors.push(...P.vendors); (S.fires ||= []).push(...P.fires); own.push(...P.people); } } S.cast = own;
    yield; this.leisure.build(t, S); S.key = t.lived; t.group.add(S.group); t.vendors = S.vendors; return S;
  }
  /* somebody minds every spaza, behind the counter and facing the door side */
  keepers() {
    const w = this.w, f = w.focus(), K = this.kept ||= new Map(); for (const s of w.life.stalls.all()) if ((s.kind === 'spaza' || s.kind === 'guns' || s.kind === 'gym') && !s.built && Math.hypot(s.x - f.x, s.z - f.z) < 220) { const t = w.tileAt(s.x, s.z); if (t?.state === 'ready') K.set(this.keeper(s, t), s); }
    for (const [id, s] of K) if (Math.hypot(s.x - f.x, s.z - f.z) > 260) { const a = w.sim.actors.get(id); if (a && !a.rig) w.sim.actors.delete(id); K.delete(id); }
  }
  keeper(s, t) { const w = this.w, id = `${t.key}#k${s.id}`, c = Math.cos(s.yaw), q = Math.sin(s.yaw), [a, b] = s.stand || KEEPER, x = s.x + c * a + q * b, z = s.z - q * a + c * b, k = s.seed; if (w.sim.actors.has(id)) return id; w.sim.actors.set(id, { id, kind: 'ped', still: { x, z, yaw: s.yaw + (s.stand ? 0 : Math.PI / 2), pose: 'stand', kind: 'keeper', stay: true, from: 0, to: 24 }, t: .5, dir: 1, speed: 1.2, seed: Math.floor(k * 2 ** 31), x, z, px: x, pz: z, yaw: s.yaw + (s.stand ? 0 : Math.PI / 2), tier: 'far', last: 0, acc: 0, hue: k, tile: t.key }); return id; }
  drop(S) { S.group.traverse(o => o.isInstancedMesh && o.dispose()); S.group.removeFromParent(); S.t.vendors = null; if (S.sim === this.w.sim) for (const id of [...S.ids, ...(S.on || [])]) { const a = this.w.sim.actors.get(id); if (a && !a.rig) this.w.sim.actors.delete(id); } }
  /* a car goes through a stall: it is gone until this square kilometre is next loaded, nobody sells there, and everyone near it runs */
  wreck(x, z, yaw, reach) { const s = Math.sin(yaw), c = Math.cos(yaw); for (const S of this.sets.values()) for (const k in S.stalls) for (const [i, q] of S.stalls[k].entries()) { const dx = q[0] - x, dz = q[1] - z, f = dx * s + dz * c; if (q[3] || f < -2 || f > reach || Math.abs(dx * c - dz * s) > 1.9) continue; q[3] = true; S.stands[k].setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); S.stands[k].instanceMatrix.needsUpdate = true; S.vendors.splice(0, S.vendors.length, ...S.vendors.filter(v => Math.hypot(v.x - q[0], v.z - q[1]) > 2)); S.fires = S.fires.filter(v => Math.hypot(v[0] - q[0], v[1] - q[1]) > 2); return { kind: k, x: q[0], z: q[1] }; } return null; }
  /* the tables and carts themselves, for the walker and the car */
  boxes(x, z) { const out = []; for (const S of this.sets.values()) for (const k in S.stalls) for (const [a, b, yaw, gone] of S.stalls[k]) if (!gone && Math.abs(a - x) < 9 && Math.abs(b - z) < 9) { const [hw, hd, h, oz] = k === 'barber' ? [.3, .3, .6, .1] : k === 'clothes' ? [1.1, .12, .8, .3] : k === 'shoes' ? [1.05, .42, .6, .12] : [1.05, .4, .45, .05]; out.push({ c: [a + Math.sin(yaw) * oz, this.w.groundAt(a, b) + h, b + Math.cos(yaw) * oz], h: [hw, h, hd], q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] }); } return out; }
  /* two milliseconds a frame on the square being laid out; it only counts once it is whole */
  work() {
    const J = this.job, w = this.w; if (!J) return; if (w.tiles.get(J.t.key) !== J.t || J.S && J.S.sim !== w.sim) return this.quit();
    const t0 = performance.now(); do { const r = J.g.next(); if (r.done) { this.sets.set(J.t.key, r.value); this.job = null; return; } J.S ||= r.value; } while (performance.now() - t0 < 2);
  }
  quit() { const J = this.job; this.job = null; if (J?.S) this.drop(J.S); }
  clear() { this.quit(); for (const S of this.sets.values()) this.drop(S); this.sets.clear(); this.kept?.clear(); this.leisure.clear(); }
  update(dt) {
    this.leisure.update(dt, this.sets.values()); this.work(); if ((this.slow = (this.slow || 0) - dt) > 0) return; this.slow = .4; const w = this.w, f = w.focus(); if (w.home || w.profile) return; this.keepers(); for (const [k, S] of this.sets) if (w.tiles.get(k) !== S.t || S.sim !== w.sim || S.key !== S.t.lived) { this.drop(S); this.sets.delete(k); }
    this.crowd(f); let best = null, bd = 900; for (const t of w.tiles.values()) { if (this.sets.has(t.key) || t.state !== 'ready' || !t.lived || w.tilePending(t.ox + 500, t.oz + 500)) continue; const d = Math.hypot(t.ox + 500 - f.x, t.oz + 500 - f.z); if (d < bd) { bd = d; best = t; } } if (best && !this.job) this.job = { t: best, g: this.lay(best), S: null }; this.stats.people = [...this.sets.values()].reduce((n, S) => n + S.ids.length + S.cast.length, 0);
  }
  /* someone standing or sitting within reach, to greet */
  /* the people of street scenes come to life within 230 m of you and go again past 300 m: far out of sight, so nobody pops up, and there can be plenty of them */
  crowd(f) {
    const w = this.w, A = w.sim.actors; let made = 0; for (const S of this.sets.values()) { if (!S.cast?.length) continue; const t = S.t, away = Math.hypot(Math.max(0, Math.abs(f.x - t.ox - 500) - 500), Math.max(0, Math.abs(f.z - t.oz - 500) - 500)); S.on ||= new Set(); if (away > 300 && !S.on.size) continue;
      for (const p of S.cast) { const d = Math.abs(p.x - f.x) + Math.abs(p.z - f.z); if (S.on.has(p.id)) { if (d > 420) { S.on.delete(p.id); const a = A.get(p.id); if (a && !a.rig) A.delete(p.id); } continue; } if (d > 300 || made > 40 || p.gone || A.size >= w.sim.maxActors) continue; const near = nearestStreetWalk(w.graph, p.x, p.z); if (!near) { p.gone = true; continue; } made++; S.on.add(p.id); const k = h1(p.seed, 7, 463); A.set(p.id, { id: p.id, kind: 'ped', still: { x: p.x, z: p.z, yaw: p.yaw, pose: p.pose, seat: p.seat, kind: p.kind, from: p.from, to: p.to, scene: p.scene }, ak: near.edge.a.k, bk: near.edge.b.k, t: near.t, dir: k > .5 ? 1 : -1, speed: 1.1 + k * .4, seed: Math.floor(k * 2 ** 31), x: p.x, z: p.z, px: p.x, pz: p.z, yaw: p.yaw, tier: 'far', last: w.sim.time, acc: 0, hue: h1(p.seed, 9, 465), tile: t.key }); } }
  }
  near() { const w = this.w, p = w.walker; let b = null, bd = 1.9; for (const S of this.sets.values()) if (Math.abs(S.t.ox + 500 - p.x) < 520 && Math.abs(S.t.oz + 500 - p.z) < 520) for (const id of S.on ? [...S.ids, ...S.on] : S.ids) { const a = w.sim.actors.get(id); if (!a?.still || a.dead || a.tier !== 'near' || a.still.kind === 'swim' || !awake(a.still.from, a.still.to, w.sim.hour ?? 12) && !a.rig) continue; const d = Math.hypot(a.x - p.x, a.z - p.z); if (d < bd) { bd = d; b = a; } } return b; }
  /* money or something to eat, and what you hear in return: where something is hidden */
  give(v) {
    const w = this.w, a = this.asked, D = w.life.daily; w.play.close(); if (!a) return; if (v === '20') { if (!D.spend(20)) return; } else { const it = D.goods.food()[0]; if (!it || !D.goods.use(it.id)) return w.say('You have nothing to eat on you', 2400); }
    a.fed = true; const told = D.me.kind = (D.me.kind || 0) + 1, q = w.life.finds.tip(), name = a.still.name; w.life.event = 'kind'; w.life.save(); w.a.hap?.();
    if (q && (v !== '20' || told % 2)) { w.life.setNav({ lat: q.lat, lon: q.lon, n: 'What ' + name + ' told you about' }); w.say('“' + ['I heard two men talk about something they hid. Nobody listens to me, so nobody lowers their voice.', 'There is a place out that way. Look for what does not belong.', 'You were decent, so. Go and look there. Bring a torch.'][told % 3] + '” · marked on your map', 6200); } else w.say('“Bless you. You did not have to stop.”', 3600);
  }
  greet(a) {
    if (a.still.kind === 'rough') { const w0 = this.w; this.asked = a; a.greet = w0.sim.time + 6; a.still.face = Math.atan2(w0.walker.x - a.x, w0.walker.z - a.z); if (a.fed) return w0.say('“' + ROUGH[(a.seed + 1) % ROUGH.length] + '”', 4600); return w0.shell.talk(a.still.name, 'Lives on this street', ROUGH[a.seed % ROUGH.length], [['life:rough:20', 'Give some money', 'R 20'], ...(w0.life.daily.goods.food().length ? [['life:rough:food', 'Share something to eat']] : []), ['close', 'Go well']]); }
    const w = this.w, me = w.life.daily.me, met = (this.met ||= new Map()).get(a.id) || 0; this.met.set(a.id, met + 1); let place = null; if (w.land?.on) { const l = w.land.pois(a.x, a.z, 900, p => p.n && /^(tourism|amenity:(cafe|restaurant|marketplace|pub)|historic|natural)/.test(p.k)); if (l.length) { const p = l[Math.floor(h1(a.seed % 9973, met, 3) * l.length)], d = Math.hypot(p.x - a.x, p.z - a.z); if (d > 60) place = { n: p.n, d: d < 950 ? Math.round(d / 50) * 50 + ' metres' : 'a kilometre', way: way(p.x - a.x, p.z - a.z) }; } }
    a.greet = w.sim.time + 4; a.still.face = Math.atan2(w.walker.x - a.x, w.walker.z - a.z); me.met = (me.met || 0) + (met ? 0 : 1); if (met === 1) w.a.events?.emit('phone.meet', { name: a.still.name || person(a), role: 'Met in ' + (w.shell?.place?.() || 'the street') }); w.say('“' + chat(a.seed % 99991, { hour: w.a.env.p.time, pose: LINES[a.still.kind] ? a.still.kind : a.still.pose, prov: w.life.daily.prov(), wind: w.a.env.p.wind, met, place }) + '”', 5200); w.a.hap?.();
  }
}
