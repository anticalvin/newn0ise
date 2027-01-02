import {PhysicalSamples} from './physical-samples.js';
import {CargoBusiness} from './cargo-business.js';
import {chapterStaff,chapterOffer,chapterTalk,chapterAct,chapterEvent,chapterDispatchActive,chapterDispatchKnockdown} from './chapter-one.js';
import { HotCalls } from './hotcalls.js';
import { isGrocery } from './grocerplan.js';
import {VehicleCargo} from './vehicle-cargo.js';
import {gameStorage} from '../../../src/core/game-storage.js';
// The life of the streets: shops to buy from or rob, people with work for you, cash vans on the road, the story missions of each city and small towns that tell you where you are.
// Rules live in quests.js (pure), shops in stalls.js, animals in fauna.js; this file puts them in the world and keeps the save. Screens are drawn by shell.js.
import { Shooter } from './armed.js';
import { awake } from './streetlife.js';
import { Gunsmith } from './gunsmith.js';
import { Resale } from './resale.js';
import { Bank } from './bank.js';
import { Cases } from './cases.js';
import { Night } from './night.js';
import { Gyms } from './gym.js';
import { Garages } from './garage.js';
import { Guide, roadGround } from './guide.js';
import { HOMES } from './homeplan.js';
import { SAFE } from './map.js';
import { propertyPlaces } from './property-display.js';
import * as THREE from 'three';
import { Stalls, h1 } from './stalls.js';
import { Fauna } from './fauna.js';
import { Rides } from './rides.js';
import { HUBS, STORY, SIDE, TOWNS, WORD, tick, nextStory, sideFor, sidesFrom, fair, till, RESTOCK, VAN_CASH } from './quests.js';
import { carriageWidth } from './roads.js';
import { Daily } from './daily.js';
import { nextTurn, far, roadEnd } from './router.js';
import { GIVES, placeJob } from './daily-rules.js';
import { palette } from './rig.js';
import { boxPush } from './solid.js';
import { cellOf } from './sim.js';
import { Incidents } from './incidents.js';
import { Happens } from './happens.js';
import { Turf } from './turf.js';
import { Dens } from './dens.js';
import { Hideouts } from './hideouts.js';
import { Mood, off, tillUp } from './mood.js';
import { Nemesis } from './nemesis.js';
import { LongWay } from './longway.js';
import { Squads } from './squad.js';
import { Guards } from './guards.js';
import { Finds, KINDS } from './finds.js';
import { kerbOf } from './lives.js';
import { dress, lookOf } from './looks.js';
import { STARS } from './police.js';
import { Work } from './work.js'; import { cast } from './faces.js';
import { Haul } from './haul.js';

const SAVE = 'n0ise.za.life.v1', CREW = { Nightjars: 0x4b3a5c, 'Glass Tide': 0x1f5a63, Kestrels: 0x8a3b2a, Guards: 0x23344c, Trouble: 0x5a4636 };
const say = q => q[Math.floor(Math.random() * q.length)];
const KEEPER = ['Eish. Not again.', 'Take it. Take it and go.', 'My cousin is a policeman, you know.'], THANKS = ['Sharp sharp.', 'You are a good one.', 'Next time I pay double. Maybe.'];

const REACH = 4000;   // how far a job looks for a gym or a mechanic, in metres
/* days out: what the phone calls the street events of scenes.js */
const EVENTS = { blockday: 'BLOCKDAY street party', streetcup: 'Side Street Cup', careday: 'Neighbour care tent', versenight: 'Verse night' };
export class Life {
  constructor(world) {
    this.w = world; this.group = new THREE.Group(); this.group.name = 'life'; this.stalls = new Stalls(world); this.smith = new Gunsmith(world); this.gyms = new Gyms(this); for (const n of ['keydown', 'keyup']) addEventListener(n, e => world.law?.theft.key(e), true); this.garages = new Garages(this); this.fauna = new Fauna(world); this.group.add(this.stalls.group); world.group.add(this.group, this.fauna.group);
    this.arrows = new Guide(world); this.people = new Map(); this.foes = []; this.robbed = new Map(); this.quest = null; this.target = null; this.holding = false; this.event = null; this.van = null; this.t = 0; this.vanT = 6; this.route = null; this.routeT = 0; this.card = null;
    const dot = document.createElement('canvas'); dot.width = dot.height = 64; const x = dot.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fill(); x.fillStyle = '#fff'; for (const i of [-1, 0, 1]) { x.beginPath(); x.arc(32 + i * 13, 32, 4.4, 0, 7); x.fill(); }
    this.dotMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(dot), depthWrite: false, transparent: true });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 12, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float vY;void main(){vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', uniforms: { k: { value: 1 } }, fragmentShader: 'varying float vY;uniform float k;void main(){gl_FragColor=vec4(1.,.9,.72,.42*k*(1.-vY)*(1.-vY));}' }));
    beam.scale.set(1, 46, 1); this.ring = ring; this.beam = beam; this.beacon = new THREE.Group(); this.beacon.add(ring, beam); this.beacon.visible = false; this.group.add(this.beacon);
    this.load(); this.turf = new Turf(this); this.incidents = new Incidents(this); this.nemesis = new Nemesis(this); this.squads = new Squads(this); this.longway = new LongWay(this); this.happens = new Happens(this); this.guards = new Guards(this); this.finds = new Finds(this); this.rides = new Rides(this); this.daily = new Daily(this); this.samples=new PhysicalSamples(this); this.business=new CargoBusiness(this); this.dens = new Dens(this); this.hideouts = new Hideouts(this); this.mood = new Mood(this); this.work = new Work(this); this.haul = new Haul(this); this.cargo=new VehicleCargo(this); this.resale = new Resale(this); this.cases = new Cases(this); this.night = new Night(this); this.bank = new Bank(this, new URL('data/world/za/', document.baseURI).href);
  }
  load() { this.data = { done: {}, towns: {}, cities: {}, me: {}, cases: {} }; try { const d = JSON.parse(gameStorage.getItem(SAVE)); if (d && typeof d === 'object') for (const k of Object.keys(this.data)) if (d[k] && typeof d[k] === 'object') this.data[k] = d[k]; } catch { /* a broken save starts clean */ } }
  /* everything that happens is said here once, in a word or two: jobs, the phone and how you feel all listen to it */
  get event() { return this.said ?? null; }
  set event(v) { this.said = v; if (!v) { this.heard = []; return; } const h = this.heard ||= []; h.push(v); if (h.length > 24) h.shift(); this.mood?.did(v); }   // a job hears every one, also when two things happen in the same moment
  saveEntry() { return { key: SAVE, value: this.data }; }
  save() { try { const d=this.saveEntry(); gameStorage.setItem(d.key, JSON.stringify(d.value)); return true; } catch { return false; } }
  enter() {
    if (this.bound) return; this.bound = true;
    addEventListener('keydown', e => { const kk = e.key.toLowerCase();
      if (this.daily.law.struggle && kk === 'e' && !this.w.play.panel && !this.w.a.phone?.open && !this.w.shell.paused) {
        e.preventDefault(); e.stopImmediatePropagation();
        this.daily.law.struggle.input('key',true,!e.repeat); return;
      }
      if (kk === 'backspace' && !e.metaKey && !e.ctrlKey && (this.haul.on || this.daily.held) && (this.ready() || this.table()) && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (!e.repeat && !this.daily.law.struggle) {
          if (this.haul.on) this.haul.putDown();
          else this.daily.key('x');
        }
        return;
      }
       if (!e.repeat && /^[hx]$/.test(kk) && (this.ready() || this.table()) && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && !e.ctrlKey && !e.metaKey && !e.altKey && this.daily.key(kk)) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (kk !== 'e' || !(this.ready() || this.w.home && (this.target?.kind === 'home' || this.target?.kind === 'eat' && this.table())) || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.ctrlKey || e.metaKey || e.altKey) return; if (!this.target) return; e.preventDefault(); e.stopImmediatePropagation(); this.holding = true; if (!e.repeat) this.use(); }, true);
    addEventListener('keyup', e => { if (e.key.toLowerCase() === 'e') { this.holding = false; this.daily.law.struggle?.input('key',false); } }, true); addEventListener('blur', () => { this.daily.law.struggle?.keys.clear(); this.holding = false; });
  }
  /* indoors, with nothing else open: food works here as it does in the street */
  table() { const w = this.w; return !!w.home && w.active && w.ready && !w.prompting && w.mode === 'play' && !w.profile && !w.play.panel && !w.shell.tv?.seated && !w.a.ui.modalOpen() && !w.a.phone?.open; }
  ready() { const w = this.w; return !w.skate?.active && w.active && w.ready && !w.god && !w.home && !w.prompting && w.mode === 'play' && !w.profile && !w.play.panel && !w.play.job?.cases && !w.a.ui.modalOpen() && !w.a.map?.el?.classList.contains('on'); }
  leave() { this.cargo?.dispose(); this.night.clear(); this.longway.leave(); this.work.stop(); this.haul.clear(); if (this.haul.on) { this.haul.drop(); this.haul.clear(); } this.rides.cancel(); this.daily.leave(); this.gyms.leave(); this.drop(); this.clear(); this.save(); }
  /* everything tied to the current frame; the running quest survives a move because its places are kept in degrees */
  clear() { this.samples?.leave();this.w.folk?.clear(); this.work.clearAll(); this.incidents.clear(); this.hot?.clear(); this.nemesis.on = null; this.happens.clear(); this.dens.clear(); this.hideouts.clear(); this.guards.clear(); this.gyms.stop(true); this.gyms.drop(); for (const p of this.people.values()) this.unpeople(p); this.people.clear(); for (const f of this.foes) this.w.a.combat.remove(f.ac); this.foes.length = 0; this.turf?.clear(); this.finds?.clear(); this.stalls.clear(); this.w.hospitals?.clear(); this.fauna.clear(); this.van = null; this.vanT = 6; this.target = null; this.route = null; this.arrows.clear(); }
  setFrame() { this.clear(); const q = this.quest; if (q) { q.s.at = null; q.s.parked = q.s.spawned = false; q.points.forEach(p => { if (p) Object.assign(p, this.w.frame.toLocal(p.lat, p.lon), { snapped: false }); }); } }
  hub() { return HUBS[this.w.regionKey] || null; }
  boxes(x, z) { const l = this.stalls.boxes(x, z), t = this.w.tileAt(x, z); l.push(...this.bank.boxes(x, z), ...(this.w.flora?.rockBoxes?.(this.w, x, z) || []), ...(this.w.clutter?.boxes(x, z) || []), ...(this.w.stage?.boxes(x, z) || []), ...(this.turf?.haunts.boxes(x, z) || []), ...(this.w.police?.boxes(x, z) || []), ...(this.w.ko?.rescue.boxes(x, z) || []), ...(this.w.hospitals?.boxes(x, z) || []), ...(this.finds?.boxes(x, z) || []), ...(this.w.streetlife?.boxes(x, z) || []), ...(this.w.homes?.boxes(x, z) || []), ...(this.w.venues?.moor.boxes(x, z) || [])); if (t?.pumps) for (const p of t.pumps) if (Math.abs(p.x - x) < 14 && Math.abs(p.z - z) < 14) l.push(...p.solids); return l; }
  /* cars that stand still or crawl: traffic at a robot, a taxi with its doors open, the one you left. What comes at speed is no wall, it knocks you over (sim.trafficHits) */
  cars(x, z, includeOccupied = false) {
    const w = this.w, out = [], C = w.sim.cells, i0 = Math.floor(x / 14), j0 = Math.floor(z / 14), put = (o, long, y) => { const hy = .72, b = o.solid ||= { c: [0, 0, 0], h: [.88, hy, 2.1], q: [0, 0, 0, 1], of: ['car'], car: true }; b.c[0] = o.x; b.c[1] = y + hy; b.c[2] = o.z; b.h[2] = long / 2 - .08; b.q[1] = Math.sin(o.yaw / 2); b.q[3] = Math.cos(o.yaw / 2); out.push(b); };
    if (C) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const a of C.get(cellOf(i0 + i, j0 + j)) || []) if (!a.gone && !((a.v || 0) > 2.4 && !(a.wreck > w.sim.time)) && Math.abs(a.x - x) < 7 && Math.abs(a.z - z) < 7) put(a, w.sim.long(a), w.actorFloor(a.x, a.z, a));
    const c = w.car; if ((!w.driving || includeOccupied) && c?.root?.visible && Math.abs(c.x - x) < 7 && Math.abs(c.z - z) < 7) {
      const d=c.mesh?.userData.model?.dims,s=c.mesh?.scale;
      put(c,(d?.L||4.3)*(s?.z||1),c.y);
      c.solid.h[0]=(d?.W||1.8)*(s?.x||1)/2;
      c.solid.playerVehicle=true;
    }
    return out;
  }
  push(r, rad) {
    const w = this.w; if (!w.driving && !w.boarding && rad < .385) for (const b of this.cars(r.x, r.z)) {   /* people only: a car asks here too, and would be pushed out of itself */ const o = boxPush(r.x, r.z, rad, b, w.walker.y); if (o) { r.x = o.x; r.z = o.z; r.moved = true; } } for (const b of this.boxes(r.x, r.z)) { const o = boxPush(r.x, r.z, rad, b, w.carCoasting ? w.car.y : w.walker.y); if (o) { r.x = o.x; r.z = o.z; r.moved = true; } } }

  // ---------- people ----------
  spot(e, f, side, extra = 1.1) { const dx = (e.b.x - e.a.x) / e.len, dz = (e.b.z - e.a.z) / e.len, off = e.cls.car ? carriageWidth(e.r) / 2 + extra : 0.9; return { x: e.a.x + (e.b.x - e.a.x) * f - dz * off * side, z: e.a.z + (e.b.z - e.a.z) * f + dx * off * side, yaw: Math.atan2(dz * side, -dx * side) }; }
  /* beside the road there, but never in another one: a corner or a circle has roads on every side */
  aside(n) { const w = this.w; let first = null; for (const k of [0, .12, -.12, .25, -.25, .4, -.4]) for (const s of [1, -1]) { const p = this.spot(n.edge, Math.max(.05, Math.min(.95, n.t + k)), s); first ||= p; if (w.graph.clearOfRoads(p.x, p.z, .35) && !w.bi.inside(p.x, p.z)) return p; } return first; }
  plan() {
    const w = this.w, f = w.focus(), want = new Map(), hub = this.hub();
    if (hub) { const p = this.bossAt || (this.bossAt = { key: '', x: 0, z: 0 }); if (p.key !== w.regionKey) { const q = w.frame.toLocal(hub.lat, hub.lon); Object.assign(p, q, { key: w.regionKey, snapped: false }); } if (!p.snapped && !w.tilePending(p.x, p.z) && w.tileAt(p.x, p.z)) { const n = w.graph.nearest(p.x, p.z, 150); if (n) Object.assign(p, this.spot(n.edge, n.t, 1)); p.snapped = true; }
      if (p.snapped) want.set('boss', { id: 'boss', x: p.x, z: p.z, yaw: p.yaw || 0, where: 'boss', name: hub.boss }); }
    for (const t of w.tiles.values()) { if (t.state !== 'ready' || !t.data) continue; if (!t.folk) { const edges = (w.graph.byTile.get(t.key) || []).filter(e => e.len > 14 && !/^(motorway|trunk)/.test(e.c)); t.folk = []; const streets = edges.filter(e => e.cls.car && e.c !== 'service' && e.c !== 'track'), paths = edges.filter(e => /^(path|track|footway|steps)$/.test(e.c) && w.heightAt(e.a.x, e.a.z) > 115 && w.regionKey === 'capetown');
        const put = (l, where, i) => { if (!l.length) return; const r = h1(t.tx, t.tz, 40 + i), e = l[Math.floor(r * l.length)], p = this.spot(e, 0.5, r > 0.5 ? 1 : -1), q = sideFor(where, h1(t.tx, t.tz, 60 + i), w.regionKey !== 'johannesburg'); if (!w.bi.inside(p.x, p.z)) t.folk.push({ id: t.key + '#' + where + i, ...p, where, q, name: q.who[Math.floor(h1(t.tx, t.tz, 80 + i) * q.who.length)] }); };
        if (streets.length > 8) { put(streets, 'city', 0); if (streets.length > 40) put(streets, 'city', 1); if (streets.length > 90) put(streets, 'city', 4); if (streets.length > 160) put(streets, 'city', 5); } if (paths.length) { put(paths, 'trail', 2); if (paths.length > 12) put(paths, 'trail', 3); } }
      if (!t.work && w.land?.on && t.doors?.length && w.land.ready(t.tx * 1000 + 500, t.tz * 1000 + 500, 600)) this.realJobs(t);
      for (const p of t.folk) want.set(p.id, p); for (const p of t.work || []) want.set(p.id, p); }
    for (const p of this.daily.staff()) want.set(p.id, p); for (const p of this.work.staff()) want.set(p.id, p); for (const p of this.cases.staff()) want.set(p.id, p); for (const p of chapterStaff(w)) want.set(p.id,p);
    for (const c of w.wilds.chunks.values()) { if (!c.segs?.length) continue; if (!c.folk) { c.folk = []; if (h1(c.tx, c.tz, 21) > 0.72) { const s = c.segs[Math.floor(h1(c.tx, c.tz, 22) * c.segs.length)], x = (s[0] + s[2]) / 2, z = (s[1] + s[3]) / 2, L = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1, q = sideFor('road', h1(c.tx, c.tz, 23)); c.folk.push({ id: 'w' + c.tx + '_' + c.tz, x: x - (s[3] - s[1]) / L * 9, z: z + (s[2] - s[0]) / L * 9, yaw: Math.atan2(s[3] - s[1], -(s[2] - s[0])), where: 'road', q, name: q.who[Math.floor(h1(c.tx, c.tz, 24) * q.who.length)] }); } } c.folk && c.town && !c.townFolk && (c.townFolk = c.town.corners.map((k, i) => { const r = h1(c.tx, c.tz, 30 + i), q = sideFor('road', r); return { id: 'd' + c.tx + '_' + c.tz + '_' + i, x: k.x, z: k.z, yaw: k.yaw, where: 'road', q, name: q.who[Math.floor(h1(c.tx, c.tz, 34 + i) * q.who.length)] }; })); for (const p of c.folk) want.set(p.id, p); for (const p of c.townFolk || []) want.set(p.id, p); }
    const near = [...want.values()].map(p => [Math.hypot(p.x - f.x, p.z - f.z) - (p.where === 'tale' || p.where==='chapter-one' ? 14 : 0), p]).filter(a => a[0] < 75).sort((a, b) => a[0] - b[0]).slice(0, 3), keep = new Set(near.map(a => a[1].id));
    for (const [d, p] of near) { let o = this.people.get(p.id); if (!o) this.people.set(p.id, o = { ...p }); if (!o.ac && d < 62 && !w.tilePending(o.x, o.z)) this.person(o); }
    for (const [id, o] of this.people) if (!keep.has(id) && Math.hypot(o.x - f.x, o.z - f.z) > 85) { this.unpeople(o); this.people.delete(id); }
    this.folk = want;
  }
  floor(ac) { const w = this.w; ac.streetFloor = (x, z) => w.pavement(x + w.origin.x, z + w.origin.z, w.groundAt(x + w.origin.x, z + w.origin.z)); ac.groundFn = () => ac.streetFloor; }
  person(o) {
    const w = this.w, [rx, rz] = this.room(o.x, o.z, o); o.x = rx; o.z = rz; const y = w.pavement(o.x, o.z, w.heightAt(o.x, o.z)), ac = w.a.combat.add('civilian', o.x - w.origin.x, o.z - w.origin.z, o.yaw, { y, palette: w.sim.palette(o) || palette(o.id) }); const tag = o.trade === 'police' || o.trade === 'guard' ? 'law' : o.trade === 'medic' ? 'medic' : o.trade === 'crew' ? 'crew' : null, B = o.trade && cast(ac, w.wardrobe, o.body || o.id, o.name, tag); if (tag) ac.lookTag = tag; if (!B && w.sim.bodyOf(o)) { ac.face = o.face0; ac.faceId = o.id; } ac.brain = null; ac.solid = true; ac.noRespawn = true; ac.civilian = true; ac.hp = ac.maxHp = 90; ac.name = o.name; this.floor(ac); o.ac = ac; dress(ac, { ...lookOf(o.id, { hour: w.a.env.p.time }), ...(B ? { hat: tag === 'law' ? 'cap' : B.hat, hatCol: B.hatCol, bag: null, ...(tag === 'law' ? { hue: .0155, hatCol: null } : null) } : ac.face !== undefined ? { hat: w.sim.bodyOf(o).hat, hatCol: w.sim.bodyOf(o).hatCol } : null) });
    o.dot = new THREE.Sprite(this.dotMat); o.dot.scale.setScalar(o.where === 'boss' ? 0.42 : 0.3); this.group.add(o.dot);
  }
  unpeople(o) { if (o.ac) this.w.a.combat.remove(o.ac); o.dot?.removeFromParent(); o.ac = o.dot = null; }
  /* up to three people per square kilometre who work at a real place and need something from another real place */
  realJobs(t) {
    const w = this.w, x = t.tx * 1000 + 500, z = t.tz * 1000 + 500, all = w.land.pois(x, z, 4600).filter(p => p.n).map(p => ({ id: p.id, k: p.k, n: p.n, x: p.x, z: p.z, ...w.frame.toLatLon(p.x, p.z) })); t.work = [];
    const doors = t.doors.filter(d => GIVES(d)).sort((a, b) => h1(a.id % 1e6, 3, 1) - h1(b.id % 1e6, 3, 1)); for (const d of doors) { if (t.work.length > 2) break; if (t.work.some(j => Math.hypot(j.x - d.x, j.z - d.z) < 140) || w.bi.inside(d.x, d.z)) continue; const q = placeJob(d, all, h1(d.id % 1e6, t.tx, t.tz)); if (!q) continue; t.work.push({ id: 'r#' + d.id, x: d.x + Math.cos(d.yaw) * 1.7, z: d.z - Math.sin(d.yaw) * 1.7, yaw: d.yaw, where: 'place', q, name: q.who[0], at: d.n }); }
  }
  offer(o) { if(o.where==='chapter-one')return chapterOffer(this.w,o); if (o.where === 'friend') return null; if (o.where === 'tale') return this.quest?.q || null; if (o.where === 'pump') return null; if (o.where === 'work') return this.work.offer(o); return o.where === 'boss' ? nextStory(this.w.regionKey, this.data.done) : this.data.done[o.id] ? null : o.where === 'place' ? o.q : this.suits(o); }
  /* a job that needs a gym, a mechanic or a shop is only given where one stands; otherwise this person has another job for you */
  suits(o) { if (!o.q || o.fits && this.t - o.fitT < 20) return o.fits || o.q; o.fitT = this.t; const h = this.w.a.env.p.time, late = h >= 22.5 || h < 4; return o.fits = sidesFrom(o.q).find(q => (!q.night || late) && q.steps.every(st => { const k = st.find || (st.do === 'buy' ? 'spaza' : null); return (!k || this.stalls.near(o.x, o.z, st.find ? REACH : 900, k)) && (st.do !== 'in' || st.what !== 'enter' && st.what !== 'knock' || this.built(st.kind, o.x, o.z, st.at.near[1] + 200)); })) || o.q; }
  talk(o) {
    this.w.talkcam.shot(o, 0); if(o.where==='chapter-one')return chapterTalk(this.w,o); if (o.where === 'tale') { o.yaw = Math.atan2(this.w.walker.x - o.x, this.w.walker.z - o.z); if (o.ac) o.ac.yaw = o.yaw; return this.cases.talk(o); } if (o.where === 'friend') { o.yaw = Math.atan2(this.w.walker.x - o.x, this.w.walker.z - o.z); if (o.ac) o.ac.yaw = o.yaw; return this.cases.greet(o); }
    if (o.where === 'pump') { const f = Math.atan2(this.w.walker.x - o.x, this.w.walker.z - o.z); o.yaw = f; return this.daily.forecourt(o.p); }
    if (o.where === 'work') { const f = Math.atan2(this.w.walker.x - o.x, this.w.walker.z - o.z); if (o.ac) o.ac.yaw = f; o.yaw = f; return this.work.talk(o); }
    const w = this.w, q = this.offer(o), sh = w.shell, role = o.where === 'place' ? o.at : o.where === 'boss' ? this.hub().role : { city: 'On the corner', trail: 'On the trail', road: 'At the roadside' }[o.where]; const face = Math.atan2(w.walker.x - o.x, w.walker.z - o.z); if (o.ac) o.ac.yaw = face; o.yaw = face;
    if (this.quest?.giver === o.id) return sh.talk(o.name, role, this.quest.q.intro, [['close', 'On my way']]);
    if (!q) return sh.talk(o.name, role, o.where === 'boss' ? 'You have done everything I had. Go and look at the sea for once.' : say(THANKS), [['close', 'Goodbye']]);
    if (this.quest) return sh.talk(o.name, role, 'You look busy. Finish what you are doing and come back.', [['close', 'Later'], ['life:drop', 'Drop the current job']]);
    this.asked = [q, o]; sh.talk(o.name, role, q.intro, [['life:accept', 'Take the job', 'R ' + q.pay], ['close', 'Not now']], q.name);
  }

  // ---------- shops ----------
  shut(s) { return (this.robbed.get(s.id) || 0) > this.w.sim.time; }
  shop(s) { if (s.kind === 'garage') return this.garages.counter(s);
    this.at = s; const w = this.w; if (s.kind === 'guns') return this.smith.open(s); if (s.kind === 'resale') return this.resale.open(s); if (s.kind === 'jeweller') return w.shell.talk(s.name, s.road || 'Jeweller', 'Gold in the window, bars on the glass, and a guard round the corner who has seen you now.', [['life:rob', 'Smash the cases', 'Two stars'], ['close', 'Just looking']]);
    w.shell.shop(s, this.daily.local(), w.play.record.credits);
  }
  /* bought food goes in your hand; anything more goes in the bag (daily.js) */
  buy(i) { const w = this.w, l = this.daily.local(), g = l[i]; if (!g) return; if (!this.daily.fits(g[0])) return w.shell.note('Your bag is full'); const cost = Math.max(1, Math.round(g[1] * (1 - off(this.mood.heart)))); if (!this.daily.spend(cost)) return; this.event = 'buy'; this.daily.give(g[0]); chapterEvent(w,'food'); w.shell.shop(this.at, l, w.play.record.credits, g[0]); }
  pay(n) { const w = this.w; w.play.record.credits += n; w.play.refresh(); w.play.save(); }
  rob() {
    const s = this.at, w = this.w; w.play.close(); if (!s || this.shut(s)) return; const j = s.kind === 'jeweller', cash = j ? 1800 + Math.round(s.seed * 18) * 100 : Math.round(till(s.seed, w.a.env.p.time) * tillUp(this.mood.heart) / 10) * 10, p = this.stalls.front(s, 3.6);
    this.robbed.set(s.id, w.sim.time + RESTOCK); this.pay(cash); if (j) for (const d of ['watch', 'ring', 'chain']) this.daily.goods.add(d, { by: 'took', cond: 3, place: s.name }); this.event = 'rob:' + s.kind; w.brawl.report('theft', w.walker.x, w.walker.z, j ? 1.6 : 0.9, 60, 25); this.rung = w.sim.time + 13; w.brawl.panic(w.walker.x, w.walker.z, 60);
    if (j) this.foesAt(p, 2, 'Guards', 'guard', true); else if (s.seed > 0.62) this.foesAt(p, 1, 'Keeper', 'guard', true); w.say(j ? 'The cases are empty · R ' + cash : say(KEEPER) + ' · R ' + cash, 4200);
  }

  // ---------- trouble ----------
  /* a spot to stand near here: not in a building, not in a thing, and with a straight way to where they were wanted if there is one. Whoever began inside a house stayed in its wall for good. */
  room(x, z, at) {
    const w = this.w, ok = (X, Z) => !w.bi.inside(X, Z) && [[.45, 0], [-.45, 0], [0, .45], [0, -.45]].every(([a, b]) => !w.bi.inside(X + a, Z + b)) && ![...this.boxes(X, Z), ...this.cars(X, Z)].some(b => boxPush(X, Z, .35, b, w.groundAt(X, Z))); if (ok(x, z)) return [x, z]; let spare = null;
    for (let r = .8; r < 14; r += .8) for (let i = 0; i < 12; i++) { const X = x + Math.cos(i * .5236 + r) * r, Z = z + Math.sin(i * .5236 + r) * r; if (!ok(X, Z)) continue; spare ||= [X, Z]; if (!w.bi.inside((X + at.x) / 2, (Z + at.z) / 2)) return [X, Z]; }
    if (spare) return spare; const o = w.bi.resolve(x, z, .5); return [o.x, o.z];
  }
  foesAt(at,n,crew,owner,angry=false,offscreen=owner==='street'||owner==='nemesis',unarmed=false) {
    const w=this.w,spots=[];
    // Validate the resolved visual placement of the whole scheduled group,
    // not its initial waypoint: room() can relocate someone around a wall.
    // No partial group or visible late-arriving actor is created on failure.
    for(let i=0;i<n;i++){const a=i/n*6.28+.6,r=n>1?2.4:.6,[x,z]=this.room(at.x+Math.cos(a)*r,at.z+Math.sin(a)*r,at);if(offscreen&&(w.tilePending(x,z)||!w.lives?.unseen(x,z)))return 0;spots.push({x,z,a});}
    for(const [i,{x,z,a}] of spots.entries()) { const ac = w.a.combat.add('brawler', x - w.origin.x, z - w.origin.z, a, { y: w.groundAt(x, z), palette: { ...palette(crew + i), jacket: CREW[crew] || 0x3d3a36 } });
      ac.name = crew; ac.metOnce = ac.noRespawn = true; this.floor(ac); ac.lookTag = crew === 'Guards' ? 'law' : 'crew'; if (crew !== 'Guards') dress(ac, { ...lookOf(crew + i + at.x), hat: i % 3 === 1 ? null : i % 2 ? 'cap' : 'beanie', bag: null }); if (ac.brain) ac.brain.aggro = angry; if (angry) ac.target = w.a.player; this.foes.push({ ac, owner, t: 0, who: { kind: 'ped', tier: 'near', foe: true, rig: ac, seed: i, x, z } }); if (!unarmed && crew !== 'Keeper' && (n === 1 ? angry : angry ? i % 3 !== 2 : i % 2 === 1)) this.foes[this.foes.length - 1].gun = new Shooter(w, ac, n >= 4 && i === 0 ? 'rifle' : n >= 3 && i === 1 && Math.random() < .4 ? 'shotgun' : 'pistol'); }
    return spots.length;
  }
  stepFoes(dt) {
    const w = this.w, me = w.walker; for (const f of [...this.foes]) { const ac = f.ac, me2 = f.who; me2.x = ac.pos.x + w.origin.x; me2.z = ac.pos.z + w.origin.z; me2.dead = ac.hp <= 0 || ac.state === 'dead'; const d = Math.hypot(ac.pos.x + w.origin.x - me.x, ac.pos.z + w.origin.z - me.z); f.out = ac.hp <= 0 || ac.state === 'dead'; if (f.left && !f.out) { this.nemesis.slipped(f); w.a.combat.remove(ac); this.foes.splice(this.foes.indexOf(f), 1); continue; } if (f.out && f.gun && !f.dropped) { f.dropped = true; w.brawl.lay(f.gun.kind || 'pistol', me2.x, me2.z, 0, 4 + Math.floor(Math.random() * 9), f.gun.model); ac.character.setGun(null); } if (f.out) f.t += dt; else if (ac.brain && d < 17 && !f.calm) { ac.brain.aggro = true; ac.target = w.a.player; } if (d > 170 || f.t > 25) { if (!f.out) this.nemesis.slipped(f); w.a.combat.remove(ac); this.foes.splice(this.foes.indexOf(f), 1); } }
  }

  // ---------- cash vans ----------
  carRecord(id, vc, e, t, extra = {}) { return { id, kind: 'car', vc, ak: e.a.k, bk: e.b.k, t, dir: 1, speed: 0.9, seed: 7919 * (id.length + 3) >>> 0, hue: 0.1, x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: 0, acc: 0, tile: 'edit#', ...extra }; }
  stepVan(dt) {
    const w = this.w, S = w.sim, f = w.focus(), v = this.van; if (!w.region) return; const hunt = this.quest && (this.quest.step.van || this.quest.step.do === 'loot');
    if (v) { const d = Math.hypot(v.x - f.x, v.z - f.z); if (!S.actors.has(v.id) || v.gone || (v.x && d > 900)) { if (v.gone) { w.brawl.report('theft', f.x, f.z, 1.8, 70, 25); if (!v.open) this.foesAt({ x: v.x + Math.cos(v.yaw) * 3, z: v.z - Math.sin(v.yaw) * 3 }, 1, 'Guards', 'guard', true); } S.actors.delete(v.id); this.van = null; this.vanT = v.gone ? 240 : hunt ? 4 : 30; return; }
      if (!v.open && v.wreck > S.time) { v.open = true; v.wreck = 0; v.stopT = 1e12; v.v = 0; v.pin = [v.x, v.z, v.yaw]; this.foesAt({ x: v.x + Math.cos(v.yaw) * 2.6, z: v.z - Math.sin(v.yaw) * 2.6 }, 2, 'Guards', 'guard', true); w.say('The van is open. Take the cash, or take the van', 4000); }
      if (v.pin) { [v.x, v.z, v.yaw] = v.pin; v.v = 0; v.wreck = 0; }   // it stays where it stopped, whatever drives into it
      return; }
    this.vanT -= dt * (hunt ? 4 : 1); if (this.vanT > 0) return; this.vanT = 5; const list = []; for (const [, l] of w.graph.byTile) for (const e of l) if (/^(primary|secondary|tertiary)$/.test(e.c) && e.len > 20) { const d = Math.hypot(e.a.x - f.x, e.a.z - f.z); if (d > (hunt ? 110 : 170) && d < 420) list.push(e); }
    if (!list.length) return; const e = list[Math.floor(Math.random() * list.length)], a = this.carRecord('cash#' + (this.vans = (this.vans || 0) + 1), 'cashvan', e, 0.3); if (e.r.oneway === '-1') a.dir = -1; S.actors.set(a.id, a); this.van = a;
  }
  back(v) { return { x: v.x - Math.sin(v.yaw) * 3.7, z: v.z - Math.cos(v.yaw) * 3.7 }; }
  loot() { const w = this.w; const v = this.van; v.looted = true; this.pay(VAN_CASH); this.event = 'loot'; w.police?.add(0, 2); /* a cash van phones for itself */ w.brawl.report('theft', v.x, v.z, 2.4, 80, 30); w.brawl.panic(v.x, v.z, 70); w.say('R ' + VAN_CASH + ' in the bag. Now disappear', 3600); }

  // ---------- missions ----------
  resolve(at) {
    const w = this.w, q = this.quest; if (at === 'giver') return q.home; if (at === 'quarry') { const p = q.quarry || this.w.walker; return q.places['quarry' + q.i] ||= { x: p.x, z: p.z, ...this.w.frame.toLatLon(p.x, p.z), snapped: true }; } if (Array.isArray(at)) { const k = at.join(); return q.places[k] ||= { lat: at[0], lon: at[1], ...w.frame.toLocal(at[0], at[1]), snapped: false }; }
    const k = at.near.join() + (at.high ? '^' : ''); if (q.places[k]) return q.places[k]; const [a, b] = at.near, o = q.home, mid = (a + b) / 2, trail = q.q.where === 'trail'; let best = null, bs = 1e9; const turn = h1(Math.round(o.x), Math.round(o.z), a) * 6.28;
    for (const n of w.graph.nodes.values()) { const d = Math.hypot(n.x - o.x, n.z - o.z); if (d < a || d > b) continue; if (![...n.edges].some(e => trail ? /^(path|track|footway)$/.test(e.c) : e.cls.car && e.c !== 'service' && !/^(motorway|trunk)/.test(e.c))) continue; if (w.bi.inside(n.x, n.z)) continue; const s = Math.abs(d - mid) + mid * (1 - Math.cos(Math.atan2(n.x - o.x, n.z - o.z) - turn)) - (at.high ? 1e5 + w.heightAt(n.x, n.z) * 100 : 0); /* high: the corner with the view */ if (s < bs) { bs = s; best = n; } }
    let p = best && { x: best.x, z: best.z }; for (let i = 0; !p && i < 24; i++) { const g = turn + i * 0.26, x = o.x + Math.sin(g) * mid, z = o.z + Math.cos(g) * mid; if (this.fauna.free(x, z) || i === 23) p = { x, z }; } return q.places[k] = { ...p, ...w.frame.toLatLon(p.x, p.z), snapped: !best };
  }
  start(q, giver) {
    const w = this.w; if (this.quest || !q) return false; if(chapterDispatchActive(w)){w.say('Finish or drop your Red Line dispatch first.',3000);return false;} w.play.cancel(); const at = giver || w.walker; this.quest = { q, i: -1, step: null, s: {}, places: {}, giver: giver?.id || null, person: giver, region: w.regionKey, home: { x: at.x, z: at.z, ...w.frame.toLatLon(at.x, at.z), snapped: true }, get points() { return [this.home, ...Object.values(this.places)]; } };
    if (!q.shift) w.shell.card(q.name, STORY[w.regionKey]?.includes(q) ? w.region.name + ' · mission' : giver?.name || ''); this.next(); return true;
  }
  next() {
    const Q = this.quest, w = this.w; Q.facts ||= {}; do Q.i++; while (Q.q.steps[Q.i] && this.cases.skip(Q.q.steps[Q.i])); const st = Q.step = Q.q.steps[Q.i]; this.route = null; this.routeT = 0; if (!st) return this.win(); Q.s = { t: 0, at: st.at ? this.resolve(st.at) : null }; Q.s.limit = st.limit && Q.s.at ? fair(st, this.metres(Q.s.at)) : st.limit; this.event = null;
    if (st.do === 'heat') { w.police && st.stars && (w.police.heat = Math.max(w.police.heat, STARS[st.stars - 1] + 0.3)); w.say(st.text, 3200); }
  }
  /* is there a building of this kind you can go into round here? */
  built(kind, x, z, R) { const w = this.w, I = w.indoors; let n = 0; for (const rec of w.bi.near(x, z, R)) { const k = rec.kind ??= I.kind(rec); if (k !== kind) continue; { const o = I.info(rec); if (o?.kind === kind && !o.honest) return true; } if (++n > 40) return false; } return false; }
  /* how far it is by road, or a good guess when the streets in between are not loaded */
  metres(p) { const w = this.w, me = w.driving ? w.car : w.walker, d = Math.hypot(p.x - me.x, p.z - me.z), r = w.region && d > 40 && w.graph.route({ x: me.x, z: me.z }, p, { maxNodes: 24000, walk: !w.driving }); return r && r.length > 1 ? r.reduce((n, q, i) => i ? n + Math.hypot(q.x - r[i - 1].x, q.z - r[i - 1].z) : 0, 0) : d * 1.7; }
  win() { if (this.quest.q.tale) return this.cases.won(this.quest); if (this.quest.q.shift) { const Q = this.quest; this.end(); return this.work.did(Q); } this.mood.did('win'); const Q = this.quest, w = this.w, story = Object.values(STORY).some(l => l.includes(Q.q)); this.data.done[story ? Q.q.id : Q.giver] = 1; this.pay(Q.q.pay); w.play.record.completed++; w.play.save(); this.end(); this.save(); if (!story && h1(Object.keys(this.data.done).length, 5) > .45) this.daily.own.gift(w.shell.place(), Object.keys(this.data.done).length); w.shell.card('Mission passed', Q.q.name + ' · R ' + Q.q.pay, true); }
  /* you went down for good: whatever you were on is off. What it costs is up to rescue.js */
  floored() { if (this.gyms.floored()) return; const w = this.w; if (this.downAt > w.sim.time) return; this.downAt = w.sim.time + 6; if (this.quest) this.fail('You went down'); else chapterDispatchKnockdown(w); w.say('You went down', 2600); for (const f of this.foes) if (!f.out && f.owner !== 'quest' && f.ac.brain) f.ac.brain.aggro = false; }
  fail(why) { if (this.quest.q.shift) { this.end(); return this.work.missed(why); } this.mood.did('fail'); const n = this.quest.q.name; this.end(); this.w.shell.card('Mission failed', why + ' · ' + n, true); }
  drop() { if (this.work.on) return this.work.stop(); if (this.quest) this.end(); }
  end() { for (const f of [...this.foes]) if (f.owner === 'quest') { this.w.a.combat.remove(f.ac); this.foes.splice(this.foes.indexOf(f), 1); } const p = this.quest?.s.parkedAs; if (p) this.w.sim.actors.delete(p); if (this.quest?.q.tale && this.w.sim) for (const k of [...this.w.sim.actors.keys()]) if (String(k).startsWith('tale#')) this.w.sim.actors.delete(k); this.quest = null; this.route = null; this.beacon.visible = false; }
  /* something you have to bring (a step with load) travels in the car you put it in. Get into another one next to it and it comes along; drive off without it and it stays where it was. */
  carry(dt) {
    const w = this.w, C = this.quest?.cargo; if (!C) return; if (C.ll && C.frame !== w.frame) { C.frame = w.frame; Object.assign(C, w.frame.toLocal(C.ll.lat, C.ll.lon)); } if (!w.driving) { C.in = 0; return; } const c = w.car; if (!C.in) { C.in = Math.hypot(c.x - C.x, c.z - C.z) < 30 ? 1 : -1; if (C.in < 0) w.say('You left ' + C.n + ' in the other car', 3600); }
    if (C.in > 0) { C.x = c.x; C.z = c.z; if ((C.t = (C.t || 0) - dt) < 0) { C.t = 1; C.ll = w.frame.toLatLon(c.x, c.z); C.frame = w.frame; } }
  }
  /* is it somewhere else than you are */
  astray() { const C = this.quest?.cargo, me = this.w.driving ? this.w.car : this.w.walker; return !!C && Math.hypot(C.x - me.x, C.z - me.z) > 45; }
  stepQuest(dt) {
    this.carry(dt);
    const w = this.w, Q = this.quest; if (!Q) { this.heard = []; return; } const st = Q.step, s = Q.s, me = w.driving ? w.car : w.walker, p = s.at; if (w.knocked && w.a.player.hp <= 1) return this.fail('You went down');
    if (p && !p.snapped && Math.hypot(p.x - me.x, p.z - me.z) < 420 && w.tileAt(p.x, p.z) && !w.tilePending(p.x, p.z)) { const n = w.graph.nearest(p.x, p.z, 140, st.do !== 'hold' && st.do !== 'fight' && st.do !== 'meet'); if (n) { const q = st.do === 'hold' || st.do === 'fight' || st.do === 'meet' ? this.aside(n) : n; p.x = q.x; p.z = q.z; p.yaw = q.yaw; } p.snapped = true; }
    const d = p ? Math.hypot(p.x - me.x, p.z - me.z) : 0;
    if (st.do === 'fight' && !s.spawned && p.snapped && d < 95) { s.spawned = true; this.foesAt(p, st.n, st.crew, 'quest'); }
    if (st.park && !s.parked && p.snapped && d < 300) { const n = w.graph.nearest(p.x, p.z, 80, true); if (n) { const id = 'job#' + Q.q.id, _ = 0; w.sim.actors.set(id, this.carRecord(id, st.vc, n.edge, n.t, { stopT: 1e12, v: 0, kerb: kerbOf(n.edge.r) ?? .1 })); s.parked = true; s.parkedAs = id; void _; } }
    if (s.parkedAs) { const a = w.sim.actors.get(s.parkedAs); if (a && a.x) { s.at.x = a.x; s.at.z = a.z; } if (!a || a.gone) s.parkedAs = null; }
    if (st.van && this.van?.x) s.at = this.van; else if (st.do === 'loot' && this.van?.x) s.at = this.van; else if (st.do === 'rob') s.at = this.stalls.near(me.x, me.z, 1500, st.kind) || null; else if (st.do === 'buy') { const o = this.stalls.near(me.x, me.z, 900, 'spaza'); s.at = o ? this.stalls.front(o) : null; }
    if (st.do === 'in' && p && !p.id && p.snapped) this.building(st, p); if (st.find && (s.lookT = (s.lookT || 0) - dt) < 0) { s.lookT = 2; const o = this.stalls.near(me.x, me.z, REACH, st.find); s.at = o ? this.stalls.front(o) : null; }
    const I = w.indoors, seen = { inside: !!I.H, here: I.H?.I.id ?? I.for?.I.id, mode: w.launch.root.visible ? 'boat' : w.driving ? 'car' : w.tour.mode === 'plane' ? 'air' : w.tour.mode || (w.walker.swimming ? 'swim' : 'foot'), x: me.x, z: me.z, driving: w.driving, vc: w.driving ? w.car.clsId : null, speed: w.driving ? w.car.speed : 0, stars: w.police?.stars || 0, holding: this.holding && this.target?.kind === 'hold', foes: this.foes.filter(f => f.owner === 'quest' && !f.out && !f.fled).length }, heard = this.heard?.length ? this.heard : [null]; let r; for (let i = 0; i < heard.length && r !== 'done' && r !== 'fail'; i++) r = tick(st, s, { ...seen, event: heard[i] }, i ? 0 : dt); this.event = null; if (st.need && r === 'done' && this.astray()) r = 'cargo'; if (st.load && r === 'done') { const ll = w.frame.toLatLon(me.x, me.z); Q.cargo = { n: st.load, x: me.x, z: me.z, in: 1, ll, frame: w.frame }; } s.word = r;
    if (r === 'fail') return this.fail(s.why || 'Out of time'); if (r === 'done') { if (st.crime) w.brawl.report('theft', me.x, me.z, st.crime, 80, 25); s.parkedAs = null; w.a.hap?.(); this.next(); }
  }
  /* which building a job means: the nearest of its kind to the spot, that you can go into and that suits the job. Wider and wider, and in the end any house will do. */
  building(st, p) {
    const w = this.w, I = w.indoors; for (const [R, kinds, strict] of [[90, [st.kind], true], [230, [st.kind], true], [430, [st.kind], false], [1000, [st.kind], false], [430, ['house', 'flats', 'office', 'shop', 'shed'], false]]) { let best = null, bd = R; for (const rec of w.bi.near(p.x, p.z, R)) { const d = Math.hypot((rec.x0 + rec.x1) / 2 - p.x, (rec.z0 + rec.z1) / 2 - p.z); if (d >= bd || I.walkin(rec.id)) continue; const o = I.info(rec); if (!o || o.honest || !kinds.includes(o.kind)) continue; if (strict) { const who = I.who(o); if (st.empty && who.home || st.home && !who.home || st.safe && !I.safes(o)) continue; } bd = d; best = o; } if (best) { const f = best.f; Object.assign(p, { id: best.id, x: f.x + f.nx * 1.1, z: f.z + f.nz * 1.1 }); Object.assign(p, w.frame.toLatLon(p.x, p.z)); return; } }
    this.quest.s.why = 'Nobody could find the address'; this.quest.step = { ...st, limit: .01 }; this.quest.s.limit = .01; this.quest.s.t = 1;
  }
  /* the line from you to the objective along real streets, refreshed every few seconds */
  /* a destination you picked on the map: { lat, lon, n } or null. Finds the way on real roads; resolves with { ...place, r } (r is null when no road goes there). */
  async setNav(p) {
    const w = this.w, id = this.navId = (this.navId || 0) + 1; if (!p) { this.nav = this.navLine = null; return null; } const m = w.a.map; await m.load(); const me = w.latLon(); let r = null; try { r = await m.router.route(me, p, { alive: () => id === this.navId }); } catch (e) { console.warn('route', e.message); } if (id !== this.navId) return this.nav; this.navT = 0; this.navI = 0; return this.nav = { ...p, r, end: roadEnd(r,p), frame: null };
  }
  /* where you are on that route: trims what is behind you, finds a new way when you leave it, and ends it when you arrive */
  stepNav(dt) {
    const N = this.nav, w = this.w; this.turn = this.nextUp = null; this.navLine = null; if (!N) return; const me = w.driving ? w.car : w.walker; if (N.frame !== w.frame) { N.frame = w.frame; Object.assign(N, w.frame.toLocal(N.lat, N.lon)); N.xz = N.r?.points.map(([lon, lat]) => w.frame.toLocal(lat, lon)); N.roadPin = N.xz?.at(-1); N.end ||= roadEnd(N.r,N); this.navI = 0; }
    const d = Math.hypot(N.x - me.x, N.z - me.z); if (d < 28 && (!w.driving || (N.end && N.end.offset < 28))) { w.say('You are there · ' + (N.n || 'destination'), 3600); w.a.hap?.(); this.nav = null; this.navId++; return; } if (!N.xz?.length) { this.nextUp = { turn:'Approach', far:'No road route', name:'Pin kept · find your own approach' }; this.turn='No mapped road route'; return; }
    const remaining = Math.hypot(N.roadPin.x-me.x,N.roadPin.z-me.z);
    if ((remaining < 18 && N.end?.offset >= 28) || N.xz.length < 2) { this.nextUp = { turn:'Approach', far:'Road end', name:far(d)+' to pin · find a walking approach' }; this.turn='Road end · '+far(d)+' to pin'; return; }
    let best = 1e9, bi = this.navI; const P = N.xz, from = Math.max(0, this.navI - 3), to = this.navT > 0 ? Math.min(P.length - 1, this.navI + 60) : P.length - 1; this.navT = (this.navT || 0) - dt; if (this.navT <= 0) this.navT = 2.5; let bp = null; for (let i = from; i < to; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z, u = Math.max(0, Math.min(1, ((me.x - a.x) * dx + (me.z - a.z) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(me.x - a.x - dx * u, me.z - a.z - dz * u); if (q < best) { best = q; bi = i; bp = { x: a.x + dx * u, z: a.z + dz * u }; } } this.navI = bi;
    if (best > 140 && to === P.length - 1 && !this.rerouting) { this.rerouting = true; this.setNav({ lat: N.lat, lon: N.lon, n: N.n }).finally(() => { setTimeout(() => { this.rerouting = false; }, 5000); }); }
    this.navLine = bp && best <= 140 ? [bp, ...P.slice(bi + 1, bi + 260)] : null; const t = nextTurn(N.r, bi), into = Math.max(0, t.d - (bp ? Math.hypot(bp.x - P[bi].x, bp.z - P[bi].z) : 0)); const arriving = N.end?.offset >= 28 ? 'road end · '+far(N.end.offset)+' from pin' : N.n || 'your pin'; this.nextUp = { turn: t.turn, far: far(into), name: t.turn === 'Arrive' ? arriving : t.name }; this.turn = t.turn === 'Arrive' ? far(into) + ' to ' + arriving : far(into) + ' · ' + t.turn + (t.turn === 'Straight on' ? ' along ' : ' into ') + t.name;
  }
  guide(dt) {
    const Q = this.quest, w = this.w; this.stepNav(dt); if (!Q?.s.at) { this.route = this.nav ? this.navLine : null; return; } this.routeT -= dt; const p = Q.step.need && this.astray() ? Q.cargo : Q.s.at, me = w.driving ? w.car : w.walker; if (this.routeT <= 0) { this.routeT = 3.5; const d = Math.hypot(p.x - me.x, p.z - me.z); const r = w.region && d > 40 && w.graph.route({ x: me.x, z: me.z }, p, { maxNodes: 24000, walk: !w.driving }); this.route = r && r.length > 1 ? r : null; }
  }

  // ---------- what E does here ----------
  aim() {
    const w = this.w, me = w.walker; this.target = this.haul.on ? this.haul.aim() : this.haul.lying && this.haul.aim() || (this.ready()?this.samples?.aim():null) || this.cargo?.aim() || this.daily.aim(); if (this.target || !this.ready()) return; const Q = this.quest, st = Q?.step;
    if (st?.do === 'hold' && !w.driving && Q.s.at && Math.hypot(Q.s.at.x - me.x, Q.s.at.z - me.z) < (st.r || 4.5)) { this.target = { kind: 'hold', text: st.text, hold: Math.min(1, (Q.s.h || 0) / st.secs) }; return; }
    if (w.driving || w.tour.mode || w.walker.swimming) return; let bd = 2.7;
    for (const o of this.people.values()) { if (!o.ac || o.ac.state === 'dead') continue; const d = Math.hypot(o.ac.pos.x + w.origin.x - me.x, o.ac.pos.z + w.origin.z - me.z); if (d < bd) { bd = d; this.target = { kind: 'person', o, text: 'Talk to ' + o.name }; } } if (this.target) return;
    const v = this.van; if (v?.open && !v.looted && !v.gone) { const b = this.back(v); if (Math.hypot(b.x - me.x, b.z - me.z) < 3.4) { this.target = { kind: 'loot', text: 'Take the cash', hold: Math.min(1, (this.lootT || 0) / 2.4) }; return; } }
    const fi = this.finds.aim(); if (fi) { this.target = fi; return; } const gy = this.gyms.aim(); if (gy) { this.target = gy.none ? null : gy; return; } const s = this.stalls.near(me.x, me.z, 7); this.target = this.daily.aimFoot(); if (s) { const f = this.stalls.front(s, s.kind === 'garage' ? 4 : undefined); if (Math.hypot(f.x - me.x, f.z - me.z) < (s.kind === 'garage' ? 3.4 : 2.1) || ((s.kind === 'spaza' || s.kind === 'guns' || s.kind === 'resale') && this.stalls.inside(me.x, me.z, true) === s)) this.target = this.shut(s) ? null : { kind: 'shop', s, text: s.kind === 'resale' ? 'Buy and sell' : s.kind !== 'spaza' ? s.name : 'Buy at ' + s.name }; }
  }
  use() { if (this.daily.law.struggle) return; if (this.daily.law.led) return this.daily.law.led.skip(); const t = this.target; if(t?.kind?.startsWith('sample-')){this.holding=false;return this.samples.use(t);} if(t?.kind==='vehicle-boot')return this.cargo.open(); if (t?.kind === 'haul') { this.holding = false; this.haul.use(t); return; } if (t?.kind === 'find') { this.holding = false; this.finds.use(t.f); return; } if (t?.kind === 'gym') { this.holding = false; this.gyms.use(t); return; } if (t && t.kind !== 'person' && t.kind !== 'shop' && t.kind !== 'loot' && t.kind !== 'holdup' && t.kind !== 'hold' && t.kind !== 'pumping') { this.holding = false; this.daily.use(t); } else if (t?.kind === 'person') { this.holding = false; this.talk(t.o); } else if (t?.kind === 'shop') { this.holding = false; this.shop(t.s); } }
  act(a) { const w = this.w;if(a.startsWith('business:'))return this.business.act(a.slice(9)); if(a==='sample:practice'){const r=this.samples.practice();w.say(r.msg||'Dispatch ready.',3000);return r;} if(a.startsWith('chapter-one:'))return chapterAct(w,a.slice(12)); if(a.startsWith('welcome:'))return w.homes.welcome.act(a.slice(8)); if(a.startsWith('boot:'))return this.cargo.action(a.slice(5)); if (this.daily.act(a)) return; if (a === 'accept') { const [q, o] = this.asked || []; w.play.close(); if (q) this.start(q, o); } else if (a === 'drop') { this.drop(); w.play.close(); } else if (a === 'rob') this.rob(); else if (a === 'gunshop') this.toGuns(); else if (a === 'night') { this.night.turn(); w.shell.pause(true); w.shell.page('you'); } else if (a.startsWith('tale:')) this.cases.act(a.slice(5)); else if (a === 'bankway') this.bank.way(); else if (a.startsWith('bank:')) this.bank.act(a.slice(5)); else if (a === 'resaleway') this.resale.way(); else if (a.startsWith('resale:')) this.resale.act(a.slice(7)); else if (a === 'gymway') this.gyms.way(); else if (a === 'sprayway') this.garages.way(); else if (a.startsWith('spray:')) this.garages.act(a.slice(6)); else if (a.startsWith('work:')) this.work.act(a.slice(5)); else if (a.startsWith('turf:')) this.turf.act(a.slice(5)); else if (a.startsWith('den:')) this.dens.act(a.slice(4)); else if (a.startsWith('hide:')) this.hideouts.act(a.slice(5)); else if (a.startsWith('tail:')) this.incidents.answer(a.slice(5)); else if (a.startsWith('gang:')) this.incidents.gangSay(a.slice(5)); else if (a.startsWith('rough:')) w.streetlife.give(a.slice(6)); else if (a.startsWith('bout:')) this.gyms.fight(+a.slice(5)); else if (a.startsWith('gun:')) this.smith.act(a.slice(4)); else if (a.startsWith('buy:')) this.buy(+a.slice(4)); else if (a.startsWith('go:')) this.travel(a.slice(3)); else if (a.startsWith('story:')) { w.play.close(); this.start(Object.values(STORY).flat().find(q => q.id === a.slice(6)), null); } }
  /* point the way to the nearest gun shop in the streets that are loaded */
  toGuns() { const w = this.w, me = w.focus(), s = this.stalls.near(me.x, me.z, 4000, 'guns'); w.play.close(); if (!s) return w.say('No gun shop near here · they stand among the houses', 3600); const p = this.stalls.front(s), l = w.frame.toLatLon(p.x, p.z); this.setNav({ lat: l.lat, lon: l.lon, n: s.name }); }
  travel(key) { const h = HUBS[key], w = this.w; if (!h) return; w.play.close(); const p = this.bossAt?.key === key && this.bossAt.snapped ? w.frame.toLatLon(this.bossAt.x + 4, this.bossAt.z + 4) : h; w.travel.go(p.lat, p.lon, () => w.exec({ cmd: 'world.goto', lat: p.lat, lon: p.lon }, w.a.core), h.name); }
  /* a title card the first time you reach a city or one of the small towns */
  arrive() {
    const w = this.w, ll = w.latLon(), h = this.hub(); if (h) { if (this.lastHub !== w.regionKey) { this.lastHub = w.regionKey; w.shell.cityArrival(w.regionKey, h.name, h.line); this.data.cities[w.regionKey] = 1; } return; } this.lastHub = null;
    if (!this.towns) this.towns = [...(w.provider.national?.places || []), ...(w.provider.localities || [])].filter(p => TOWNS[p.n]); for (const p of this.towns) if (!this.data.towns[p.n] && Math.hypot(p.lat - ll.lat, (p.lon - ll.lon) * 0.86) < 0.016) { this.data.towns[p.n] = 1; this.save(); w.shell.card(p.n, TOWNS[p.n]); this.pay(100); break; }
  }
  update(dt) {
    if (this.rung && this.w.sim.time > this.rung) { this.rung = 0; const p = this.w.police; if (p && !p.calls.on && p.heat < 1) { p.called(); this.w.say('The shop has phoned the police', 3200); } }   // whoever you robbed phones it in, even when nobody else saw
    const w = this.w; if (w.god || w.profile) { this.beacon.visible = false; return; } this.t += dt; const f = w.focus();
    if ((this.slow = (this.slow || 0) - dt) < 0) { this.slow = 0.5; this.stalls.update(f.x, f.z); this.bank.update(); this.plan(); this.arrive(); w.indoors.deeds.plan(); } this.daily.update(dt); this.samples?.update(dt);this.cargo?.update(dt); this.gyms.update(dt); this.incidents.update(dt); (this.hot ||= new HotCalls(this)).update(dt); this.nemesis.update(dt); this.squads.update(dt); this.longway.update(dt); this.happens.update(dt); this.garages.update(dt); this.fauna.update(dt); this.stepFoes(dt); this.turf.update(dt); this.dens.update(dt); this.hideouts.update(dt); this.mood.update(dt); this.guards.update(dt); this.finds.update(dt); this.stepVan(dt); this.haul.update(dt); this.work.update(dt); this.cases.update(dt); this.night.update(dt); this.stepQuest(dt); this.guide(dt); this.aim();
    if (this.target?.kind === 'loot' && this.holding) { this.lootT = (this.lootT || 0) + dt; if (this.lootT > 2.4) { this.lootT = 0; this.loot(); } } else this.lootT = 0;
    for (const o of this.people.values()) if (o.dot) { const a = o.ac.pos; o.dot.position.set(a.x, a.y + 2.15 + Math.sin(this.t * 2) * 0.03, a.z); o.dot.visible = !!this.offer(o) && o.ac.state !== 'dead'; if (o.ac.state === 'free' && !o.ac.fall) { o.ac.yaw = o.yaw; o.ac.intent.mx = o.ac.intent.mz = 0; } }
    this.arrows.update(dt, this.route, w.dark || 0); const end = this.nav?.roadPin, pin = this.quest?.s.at || !end || Math.hypot(end.x - f.x,end.z - f.z) >= 1500 ? null : roadGround(w,end.x,end.z,undefined,1.2,f.y), at = this.quest?.s.at || pin, b = this.beacon; b.visible = !!at; if (at) { this.beam.material.uniforms.k.value = Math.max(0, Math.min(1, (Math.hypot(at.x - f.x, at.z - f.z) - 9) / 30));   /* a light to steer by from afar, gone when you are there */ const k = pin ? 1 : Math.min(9, this.quest.step.r || 5), pulse = 1 + 0.05 * Math.sin(this.t * 3); b.position.set(at.x - w.origin.x, (pin?.h ?? w.groundAt(at.x, at.z)) + 0.18, at.z - w.origin.z); this.ring.scale.setScalar(k * pulse); }
  }
  /* what the minimap adds: spaza shops as dots, jewellers as diamonds, people with work as three dots, the cash van and anyone after you */
  marks(c, scale) {
    const w = this.w, p = w.walker, k = 1 / scale, R = 330 * k, at = (x, z, f) => { if (Math.abs(x - p.x) > R || Math.abs(z - p.z) > R) return; c.save(); c.translate(x, z); c.rotate(-w.a.cam.yaw); c.scale(k, k); f(); c.restore(); }; const own = HOMES[w.regionKey]; if (own) { at(own.x, own.z, () => { c.fillStyle = SAFE; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-7.5, 0); c.lineTo(0, -7.5); c.lineTo(7.5, 0); c.lineTo(5, 0); c.lineTo(5, 6.5); c.lineTo(-5, 6.5); c.lineTo(-5, 0); c.closePath(); c.fill(); }); } const props=propertyPlaces(w,{details:false}); for (const s of props.filter(p=>p.property==='sale')) at(s.x, s.z, () => { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, 0); c.lineTo(0, -9); c.lineTo(9, 0); c.moveTo(-6,-2); c.lineTo(-6,7);c.lineTo(0,7); c.stroke();c.fillStyle='#f4c579';c.beginPath();c.moveTo(2,0);c.lineTo(9,0);c.lineTo(9,5);c.lineTo(5,9);c.lineTo(1,5);c.closePath();c.fill();c.fillStyle='#121314';c.beginPath();c.arc(6,2,1.15,0,7);c.fill(); }); for (const d of props.filter(p=>p.property==='owned')) at(d.x, d.z, () => { c.fillStyle = SAFE; c.beginPath(); c.moveTo(-10, 0); c.lineTo(0, -10); c.lineTo(10, 0); c.lineTo(6, 0); c.lineTo(6, 8); c.lineTo(-6, 8); c.lineTo(-6, 0); c.closePath(); c.fill(); c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(-4,1);c.lineTo(-1,4);c.lineTo(5,-2);c.stroke(); }); for(const b of props.filter(p=>p.property==='book'))at(b.x,b.z,()=>{c.strokeStyle='#8bc7c0';c.fillStyle='#121314';c.lineWidth=2;c.beginPath();c.arc(0,0,12,0,7);c.fill();c.stroke();c.beginPath();c.moveTo(-7,5);c.lineTo(-7,-4);c.moveTo(-7,2);c.lineTo(1,2);c.lineTo(1,5);c.moveTo(-5,0);c.lineTo(-2,0);c.lineTo(-2,2);c.moveTo(6,-2);c.lineTo(6,5);c.lineTo(4,5);c.stroke();c.beginPath();c.arc(6,-5,3,0,7);c.stroke();}); c.fillStyle = '#c9cdd0';
    w.police?.bulletin.mark(c, k);this.samples?.marks?.(at,c); this.work.marks(at, c); this.turf.marks(at, c); this.dens.marks(at, c); this.hideouts.marks(at, c); this.incidents.marks(at, c); this.finds.marks(at, c); { const t = w.tileAt(p.x, p.z), h = w.a.env.p.time; for (const v of t?.vendors || []) if (Math.abs(v.x - p.x) < 170 && Math.abs(v.z - p.z) < 170 && awake(v.from, v.to, h) && this.daily.sells(v)) at(v.x, v.z, () => { c.fillStyle = '#e9b44c'; c.beginPath(); c.arc(0, 0, 6.5, 0, 7); c.fill(); c.fillStyle = '#121314'; c.fillRect(-2.6, -3.4, 1.3, 6.8); c.fillRect(1.2, -3.4, 1.6, 6.8); }); } for (const s of this.stalls.all()) at(s.x, s.z, () => { c.globalAlpha = this.shut(s) ? 0.3 : 1; if (s.kind === 'jeweller') { c.rotate(Math.PI / 4); c.fillRect(-7, -7, 14, 14); } else if (s.kind === 'garage') { c.fillStyle = '#fff'; c.fillRect(-7, -4, 9, 8); c.fillRect(3, -2.5, 3, 5); c.fillRect(6, -6, 1.6, 12); c.fillStyle = '#c9cdd0'; } else if (s.kind === 'gym') { c.fillStyle = '#fff'; c.fillRect(-9, -1.5, 18, 3); for (const x of [-9, 5.5]) c.fillRect(x, -6, 3.5, 12); c.fillStyle = '#c9cdd0'; } else if (s.kind === 'guns') { c.fillStyle = '#fff'; c.fillRect(-8, -5, 16, 5); c.fillRect(-7, -1, 5, 8); c.fillStyle = '#c9cdd0'; } else { c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill(); } }); c.fillStyle = '#fff';
    for (const o of this.folk?.values() || []) if (this.offer(o)) at(o.x, o.z, () => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-16, -11, 32, 22, 11); c.fill(); c.fillStyle = '#121314'; for (const i of [-1, 0, 1]) { c.beginPath(); c.arc(i * 8, 0, 2.8, 0, 7); c.fill(); } });
    c.fillStyle = '#fff'; if (this.van?.x) at(this.van.x, this.van.z, () => { c.fillRect(-11, -8, 22, 16); c.fillStyle = '#121314'; c.font = '700 13px system-ui'; c.textAlign = 'center'; c.fillText('R', 0, 5); });
    c.fillStyle = '#ff5a4d'; for (const f of this.foes) if (!f.out) at(f.ac.pos.x + w.origin.x, f.ac.pos.z + w.origin.z, () => { c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill(); }); for (const u of w.police?.units || []) at(u.x, u.z, () => { c.fillStyle = u.state === 'beat' ? '#8fa3c4' : '#5b8cff'; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill(); });
  }
  /* what there is to do from here, for the phone: people with work, shops and workshops, things worth finding. Finds only say what kind of thing and roughly where */
  around() {
    const w = this.w, me = w.focus(), out = [], put = (id, name, sub, icon, tab, x, z, o) => { const dist = Math.hypot(x - me.x, z - me.z); if (dist < 4000) out.push({ id, name, sub, icon, tab, x, z, dist, ...o }); }; for (const o of this.folk?.values() || []) { const q = this.offer(o); if (q) put(o.id, q.name, o.name + ' · R ' + q.pay, 'person', 'work', o.x, o.z, { job: true, trade: o.trade }); }
    const KIND = { spaza: 'Spaza shop', guns: 'Gun shop', jeweller: 'Jeweller', garage: 'Mechanic', gym: 'Gym', resale: 'Second-hand shop' }, n = {}; for (const s of [...this.stalls.all()].sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))) { if ((n[s.kind] = (n[s.kind] || 0) + 1) > 3) continue; const p = this.stalls.front(s); put(s.id, s.name || KIND[s.kind], KIND[s.kind] || 'Shop', s.kind === 'garage' ? 'car' : 'market', 'shop', p.x, p.z); }
    { const G = [...(w.tiles?.values() || [])].flatMap(t => (t.doors || []).filter(d => isGrocery(d.k, d.real || d.n))).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)); for (const d of G.slice(0, 6)) put('gro' + d.id, d.n, 'Supermarket · walk in', 'market', 'shop', d.x, d.z); }
    { const E = {}; for (const S of w.stage?.sets.values() || []) for (const q of S.L.spots) { const n = EVENTS[q.q.name]; if (!n || !this.daily.errands.open(q.q)) continue; const x = q.x + S.t.ox, z = q.z + S.t.oz, d = Math.hypot(x - me.x, z - me.z); if (!E[n] || d < E[n].d) E[n] = { d, x, z, to: q.q.to }; } for (const n in E) put('event-' + n, n, 'Today until ' + (E[n].to === 24 ? 'midnight' : E[n].to + ':00'), 'info', 'see', E[n].x, E[n].z); }
    for (const [id, f] of this.finds.on) if (f.x !== undefined && !this.finds.me[id]) put('find-' + id, KINDS[f.kind][0], 'Somebody mentioned it', 'info', 'see', f.x, f.z); out.sort((a, b) => a.dist - b.dist); { const met = new Set(), far = out.filter((q, i) => { const first = q.trade && !met.has(q.trade); if (q.trade) met.add(q.trade); return first && i >= 18; }); out.splice(18); out.push(...far); }   /* the nearest of every trade is always on the list */  for (const p of propertyPlaces(w).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z)).slice(0,12)) put(p.id,p.n,p.say,p.property,'home',p.x,p.z); return out.sort((a, b) => a.dist - b.dist);
  }
  stand(p, e) { const w = this.w, c = w.car; Object.assign(c, { x: p.x, z: p.z, yaw: Math.atan2(e.b.x - e.a.x, e.b.z - e.a.z), speed: 0, lat: 0, spin: 0, steer: 0, pitch: 0, roll: 0, air: false }); c.y = w.groundAt(p.x, p.z); c.rest(w.groundAt.bind(w)); c.root.visible = true; c.apply(w.origin.x, w.origin.z); }
  /* without a word: your car by the door at `me`, once there is a street to stand on */
  toKerb(me) { const w = this.w; if (Math.hypot(w.car.x - me.x, w.car.z - me.z) < 90) return true; const n = w.graph.nearest(me.x, me.z, 120, true); if (!n || !w.tileAt(me.x, me.z)?.hf) return false; this.stand(this.spot(n.edge, Math.max(.1, Math.min(.9, n.t)), 1, -1.3), n.edge); return true; }
  /* somebody brings your car to the nearest kerb */
  valet(fee) {
    const w = this.w, me = w.walker, c = w.car; if (w.driving || w.tour.mode || this.rides.on) return 'Get out first'; if (w.home) return 'Go outside first'; if (w.police?.stars) return 'Not with the police after you'; if (w.play.record.credits < fee) return 'Not enough money'; if (c.root.visible && Math.hypot(c.x - me.x, c.z - me.z) < 25) return 'It is right here'; const n = w.graph.nearest(me.x, me.z, 120, true); if (!n) return 'No road close enough';
    const p = this.spot(n.edge, Math.max(.1, Math.min(.9, n.t)), 1, -1.3), e = n.edge; this.pay(-fee); w.shell.fade(() => { this.stand(p, e); w.save(); }); w.a.phone?.close(); w.say('Your car is at the kerb', 3000); return '';
  }
  log() {
    const w = this.w, num = v => Math.round(v || 0).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' '), D = this.data, K = this.garages.kept.length, bag = this.daily.goods.in('bag').length; return [['Money', 'R ' + num(w.play.record.credits), 'In your pocket'], ['Jobs done', num(Object.keys(D.done).length), 'For people you met'], ['Finds', num(this.finds.count), 'Out in the country'], ['Cars kept', num(K), 'At the mechanic'], ['Things carried', num(bag), 'In your bag'], ['Places', num(Object.keys(D.towns).length + Object.keys(D.cities).length), 'Towns and cities seen']];
  }
  /* for the objective panel */
  brief() { const Q = this.quest; if (!Q || !Q.step) return null; const st = Q.step, s = Q.s, me = this.w.driving ? this.w.car : this.w.walker; return { name: Q.q.name, text: st.do !== 'ride' && WORD[s.word] && s.word !== 'ready' && s.word !== 'holding' ? st.text + ' · ' + WORD[s.word] : st.text, left: st.limit ? Math.max(0, Math.ceil((s.limit || st.limit) - s.t)) : null, d: s.at ? Math.hypot(s.at.x - me.x, s.at.z - me.z) : null }; }
  state() { return { quest: this.quest && { id: this.quest.q.id, step: this.quest.i, word: this.quest.s.word, at: this.quest.s.at && [Math.round(this.quest.s.at.x), Math.round(this.quest.s.at.z)] }, people: [...this.people.values()].map(o => ({ id: o.id, name: o.name, x: Math.round(o.x), z: Math.round(o.z), on: !!o.ac })), shops: [...this.stalls.all()].length, van: this.van && { x: Math.round(this.van.x), z: Math.round(this.van.z), open: !!this.van.open }, animals: this.fauna.n, foes: this.foes.length, target: this.target?.text || null, done: Object.keys(this.data.done).length }; }
}
void SIDE;
