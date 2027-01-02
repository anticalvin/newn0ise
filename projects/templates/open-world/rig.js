import {holdSeatAnchor,releaseSeatAnchor} from '../../../src/core/soma/seat-anchor.js';
import { physicalBodyOwns, releaseStandingPose } from './ko.js';
// The bridge between the streamed city and Core's own characters. Near the player, the instanced pedestrians of the living-world sim are swapped for real rigged Actors (the same SOMA
// characters, controller, hit reactions and articulated knockdowns as Blank and the City), and swapped back when you walk away. The sim stays the author of where a person is going; the Actor
// follows that point while it is on its feet, and while it is down (punched, shot, run over) the sim follows the Actor, so nobody teleports and nobody disappears.
// It also gives the shared Core systems the ground they expect: Core's island is a few hundred metres across, so while LEVIATHAN is open `terrain.hAt` answers with the street's height and the
// physics world gets a sampled floor that follows the player. Everything the + menu spawns (guns, cars, fighters, crates) then lands on the street next to you.
import { skirt } from './skirt.js';
import { boxPush } from './solid.js';
import { poseOf } from './habits.js';
import * as THREE from 'three';
import { LIVELY, seatOf } from './sim.js';
import { gait } from './vitals.js';
import { fold } from './seats.js';
import { shiftFall } from '../../../src/core/soma/fall.js';
import { Solids, above, COARSE } from './solids.js';
import { dress, lookOf, tagOf, WORN } from './looks.js';
const SKIN = [0xb98363, 0x8d5a3c, 0x6b4430, 0xd2a07c, 0x4e3324], HAIR = [0x1a120d, 0x2a1d14, 0x0c0a09, 0x3a2a1c], TOP = [0x7d2f2a, 0x2d3b4a, 0xd9d2c6, 0x3f5a3c, 0xc9a24a, 0x1f2933, 0xa44a3f, 0x5b6f86, 0xe7e1d4, 0x6a4a7a], BOT = [0x1e2024, 0x2c3340, 0x4a4036, 0x15171a, 0x3b4a5c];
const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = (arr, h, sh) => arr[(h >>> sh) % arr.length];
export const palette = id => { const h = h32(String(id)); return { jacket: pick(TOP, h, 0), pants: pick(BOT, h, 5), skin: pick(SKIN, h, 9), hair: pick(HAIR, h, 13), trim: 0x16181b }; };
const busy = ac => !!(ac.fall || ac.state !== 'free');

const limbs = (c, l, lb, r, rb, la, le, ra, re, open = .06) => {
  const set = (o, x, y, z) => o.rotation.set(x, y, z); set(c.legL.up, l, 0, open); set(c.legL.lo, lb, 0, 0); set(c.legL.end, Math.max(-.7, Math.min(.5, -(l + lb))), 0, 0); set(c.legR.up, r, 0, -open); set(c.legR.lo, rb, 0, 0); set(c.legR.end, Math.max(-.7, Math.min(.5, -(r + rb))), 0, 0);
  set(c.armL.up, la, 0, .12); set(c.armL.lo, -le, 0, 0); set(c.armR.up, ra, 0, -.12); set(c.armR.lo, -re, 0, 0);
};
/* anybody sitting on a seat this high above the floor under them, for whoever is not in the street */
export const seated = (h, seed = 0) => c => { const k = 1 / c.root.scale.x, st = Math.sin(performance.now() / 1400 + seed % 7) * .03, F = fold(h * k); c.body.rotation.set(0, 0, 0); c.hips.rotation.set(0, 0, 0); c.body.position.set(0, F.hip, 0); c.spine.rotation.x = .05; limbs(c, F.leg, F.shin, F.leg, F.shin, -.5 + st, .75, -.5 - st, .75, .1); };
export class WorldRig {
  constructor(world, { max = 20, near = 46, far = 64 } = {}) { this.w = world; this.base = { max, near, far }; this.max = max; this.near = near; this.far = far; this.on = false; this.map = new Map(); this.floor = null; this.fc = null; this.stats = { promoted: 0, demoted: 0, downs: 0, rigs: 0 }; }
  /* make Core's ground answer with the street */
  enter() {
    if (this.on) return; const a = this.w.a, T = a.terrain, w = this.w; this.on = true; if (a.combat) { a.combat.turns = 1; a.combat.calm = 1.55; a.combat.path = (ac, dt) => skirt(w, ac, dt); }   /* one blow at a time, with room to answer it */ this.hadOwn = Object.prototype.hasOwnProperty.call(T, 'hAt'); this.origH = T.hAt;
    T.hAt = (x, z) => w.groundAt(x + w.origin.x, z + w.origin.z);
    if (a.phys) { a.phys.noHf = true; if (a.phys.ready) { try { a.phys.buildHeightfield(); } catch (e) { void e; } } }
  }
  leave() {
    if (!this.on) return; const a = this.w.a, T = a.terrain; this.on = false; this.solids?.clear(); if (a.combat) { a.combat.turns = 2; a.combat.calm = 1; a.combat.path = null; } this.clear();
    if (this.hadOwn) T.hAt = this.origH; else delete T.hAt;
    const P = a.phys; if (P) { if (this.floor && P.world) { try { P.world.removeCollider(this.floor, false); } catch (e) { void e; } } this.floor = null; P.noHf = false; if (P.ready) { try { P.buildHeightfield(); P.refreshQueries(); } catch (e) { void e; } } }
  }
  clear() { for (const [id, ac] of this.map) { const s = this.w.sim.actors.get(id); if (s) { s.rig = null; } this.w.a.combat.remove(ac); } this.map.clear(); }
  /* Officers, crews, and anybody who has been hit: walls, fences and parked police cars stop them as they stop you, on their feet or thrown. So are people on their rounds; only somebody sitting or working at a spot of their own is held there.
     Whoever started inside a building (a gym, a bank, a house) is left alone until they have come out of it; the people of a house have indoors.js. */
  walls(ac) {
    const w = this.w; if (ac.isPlayer || ac.housed || ac.frozen || ac.guided && ac.spot && ac.state === 'free' && !ac.fall || !(ac.brain || ac.sentry || ac.solid || this.map.get(ac.simId) === ac)) return;
    const p = ac.fall ? ac.fall.rig.parts.pelvis.translation() : ac.pos, x = p.x + w.origin.x, z = p.z + w.origin.z, y = ac.pos.y, rad = ac.fall ? .22 : .3, D = ac.dry, at = w.bi.inside(x, z);
    if (!at) ac.outside = true; else if (!ac.outside) return;
    let X = x, Z = z; const from = D ? Math.hypot(D.x - x, D.z - z) : 1e9;
    /* through a wall, or a whole hut, between one step and the next: back to the side they came from */
    if (from < 4) { let cut = !!at && y < at.top; for (let i = 1, n = Math.ceil(from / .25); i < n && !cut; i++) { const q = w.bi.inside(D.x + (x - D.x) * i / n, D.z + (z - D.z) * i / n); cut = !!q && y < q.top; } if (cut) { X = D.x; Z = D.z; for (const [a, b] of [[x, D.z], [D.x, z]]) if (!w.bi.inside(a, b) && Math.hypot(a - D.x, b - D.z) < .3) { X = a; Z = b; break; } } }
    const k = ac.wallK ||= { x: 1e9, z: 0, t: 0, l: [] }; if (Math.abs(k.x - X) + Math.abs(k.z - Z) > 1.5 || w.frameN - k.t > 40) { k.x = X; k.z = Z; k.t = w.frameN; k.l = w.life.boxes(X, Z); }
    const r = w.bi.resolve(X, Z, rad, null, y); X = r.x; Z = r.z; if (!ac.fall) for (const b of [...w.life.cars(X, Z, true), ...k.l]) {
      const o = boxPush(X, Z, rad, b, y); if(!o) continue;
      const depth=Math.hypot(o.x-X,o.z-Z);
      if(depth<.75 || b.playerVehicle) {
        // Occupied player cars are not in the normal parked-traffic query.
        // Restore the last valid side if a deep overlap was already entered.
        if(b.playerVehicle && depth>=.75 && D && from<4 && !boxPush(D.x,D.z,rad,b,y)){X=D.x;Z=D.z;}
        else {X=o.x;Z=o.z;}
      }
    }
    if (X !== r.x || Z !== r.z) { const q = w.bi.resolve(X, Z, rad * .8, null, y); X = q.x; Z = q.z; }
    const deep = w.bi.inside(X, Z); if (deep && y < deep.top) { if (D && from < 4) { X = D.x; Z = D.z; } } else { const d = ac.dry ||= { x: 0, z: 0 }; d.x = X; d.z = Z; }   /* squeezed between a car and a wall: back to where there was room */
    const dx = X - x, dz = Z - z; if (Math.abs(dx) + Math.abs(dz) < 1e-5) return; this.stats.held = (this.stats.held || 0) + 1;
    if (ac.fall) { if (Math.hypot(dx, dz) > .02) shiftFall(ac, dx, dz); return; }
    const L = Math.hypot(dx, dz), nx = dx / L, nz = dz / L, into = ac.vel.x * nx + ac.vel.z * nz; if (into < 0) { ac.vel.x -= nx * into; ac.vel.z -= nz * into; }   /* what was going into the wall is spent, the rest slides along it */
    ac.pos.x += dx; ac.pos.z += dz; if (L > .5) { ac.prev.x += dx; ac.prev.z += dz; } if (w.a.phys?.ready) w.a.phys.teleport(ac);
  }
  // Ragdolls, drops and crates must meet the street beneath them, including
  // on hillsides. Refresh on a snapped grid only when the player or tile changes.
  keepFloor(){
    const w=this.w,P=w.a.phys;
    if(!P?.ready||!P.world)return;
    /* inside a house dug into a hill, the hill is not what you fall on */
    const inside=!!(w.home?.visit&&w.indoors.H);if(this.floor&&this.buried!==inside){this.buried=inside;this.floor.setEnabled(!inside);}if(inside)return;
    const x=Math.round(w.walker.x/32)*32,z=Math.round(w.walker.z/32)*32;
    const key=x+','+z+','+w.storeActive;
    if(this.floor&&this.fc===key)return;
    const n=49,verts=new Float32Array(n*n*3),faces=new Uint32Array((n-1)**2*6);
    let f=0;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const u=x+(i-24)*4,v=z+(j-24)*4,k=j*n+i;
      verts[3*k]=u-w.origin.x;verts[3*k+1]=w.drawnAt(u,v);verts[3*k+2]=v-w.origin.z;
      if(i&&j){
        faces[f++]=k-n-1;faces[f++]=k-1;faces[f++]=k-n;
        faces[f++]=k-1;faces[f++]=k;faces[f++]=k-n;
      }
    }
    const collider=P.world.createCollider(P.R.ColliderDesc.trimesh(verts,faces).setFriction(.9).setRestitution(.08).setCollisionGroups(COARSE));
    if(this.floor)P.world.removeCollider(this.floor,false);
    this.floor=collider;this.fc=key;this.buried=false;
  }
  /* the floating origin moved: shift everything that lives in scene coordinates */
  rebase(dx, dz) {
    const a = this.w.a, P = a.phys; this.clear();
    for (const ac of a.combat.actors) { if (ac.isPlayer) continue; ac.pos.x += dx; ac.pos.z += dz; ac.prev.x += dx; ac.prev.z += dz; if (ac.rpos) ac.rpos.x += dx; if (ac.rpos) ac.rpos.z += dz; if(ac.wentP){ac.wentP.x+=dx;ac.wentP.z+=dz;} if (ac.home) { ac.home[0] += dx; ac.home[1] += dz; } if (P && P.teleport) P.teleport(ac); }
    this.fc = null; if (this.floor && P) { try { P.world.removeCollider(this.floor, false); } catch (e) { void e; } this.floor = null; }
  }
  /* The body of somebody who is busy with something: the same limbs the simple figures use (sim.js), put on a full one. Returns what to do to the character each frame, or null for standing and walking. */
  busyWith(s, ac) {
    const pose = poseOf(s), live = LIVELY[pose]; if (!live && !/^(sit|bench|ground|lie|catch)$/.test(pose || '')) return null; const T = () => this.w.sim.time, base = new THREE.Matrix4(), tmp = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3();
    return c => {
      const t = T(), k = 1 / c.root.scale.x, st = Math.sin(t * .7 + s.seed % 7) * .03; c.body.rotation.set(0, 0, 0); c.body.position.set(0, .96, 0); c.hips.rotation.set(0, 0, 0);
      if (live) { live.body(t, s, base.identity(), tmp); base.decompose(v, q, one); c.body.quaternion.copy(q); c.body.position.set(0, .96, 0).applyQuaternion(q).add(v); limbs(c, ...live.limbs(t * live.rate + s.seed % 11, s.hue)); if (s.brolly > .02) { c.armR.up.rotation.set(-.62,.1,-.06); c.armR.lo.rotation.set(-1.72,.1,0); } }
      else if (pose === 'ground') { c.body.position.y = .2; c.spine.rotation.x = .12; limbs(c, -1.95, .85, -1.75, .55, .55 + st, .1, -.75 - st, .5); }
      else if (pose === 'lie') { c.body.rotation.x = -Math.PI / 2; c.body.position.set(0, .16, -.1); limbs(c, s.hue > .5 ? -.75 : -.02, s.hue > .5 ? 1.45 : .04, -.02, .04, .06, .1, s.hue > .3 ? .06 : -2.7, s.hue > .3 ? .1 : 1.2); }
      else if (pose === 'catch') { const w = Math.sin(t * 3.3 + s.seed % 7) * .16; limbs(c, -.16, .28, .1, .22, -.75 + w, .95, -.75 + w, .95); }
      else { const F = fold(seatOf(s, ac.pos.y) * k); c.body.position.y = F.hip; c.spine.rotation.x = .05; limbs(c, F.leg, F.shin, F.leg, F.shin, -.5 + st, .75, -.5 - st, .75, .1); }
    };
  }
  spawn(s) {
    const w = this.w, a = w.a, ox = w.origin.x, oz = w.origin.z, ac = a.combat.add('civilian', s.x - ox, s.z - oz, s.yaw, { y:w.actorFloor(s.x,s.z,s), palette: w.sim.palette(s) || (s.still?.kind === 'rough' ? { ...palette(s.id), jacket: pick(WORN.jacket, h32(s.id), 2), pants: pick(WORN.pants, h32(s.id), 6) } : palette(s.id)) }), body = w.sim.bodyOf(s); if (body) { ac.face = s.face0; ac.faceId = s.id; } if (!s.still?.beach) dress(ac, { ...lookOf(s.id, { rough: s.still?.kind === 'rough', hour: a.env.p.time, cold: a.env.p.wind || 0, work: /crew|site|dock|trench/.test(s.still?.scene || '') }), ...(body ? { hat: body.hat, hatCol: body.hatCol, vest: body.tag === 'work' } : null), ...(s.carry ? { bag: s.carry } : null) });
    // Foot IK uses the full-resolution street, including the selected bridge deck.
    ac.groundFn=()=>ac.streetFloor;
    ac.streetFloor=(x,z)=>w.actorFloor(x+w.origin.x,z+w.origin.z,s);
    ac.brain = null; ac.noRespawn = true; ac.civilian = true; ac.simId = s.id; ac.lookTag = tagOf(s.still); ac.hp = ac.maxHp = 70; this.map.set(s.id, ac); s.rig = ac; if (s.brolly > .02) ac.carryPose = 'brolly'; this.stats.promoted++; return ac;
  }
  // An actual high-speed contact can happen between crowd promotion frames.
  // Reuse the bounded rig pool and never discard a busy body to make space.
  impact(s) {
    if(this.w.sim.actors.get(s.id)!==s || this.w.tilePending(s.x,s.z) || !this.w.a.phys?.ready) return s.rig;
    let ac=s.rig;
    if(!ac){
      if(Math.hypot(s.x-this.w.walker.x,s.z-this.w.walker.z)>this.near)return null;
      if(this.map.size>=this.max){let far=null,dist=-1;for(const [id,q] of this.map){const p=this.w.sim.actors.get(id);if(!p||busy(q)||p.dead)continue;const d=Math.hypot(p.x-this.w.walker.x,p.z-this.w.walker.z);if(d>dist){far=id;dist=d;}}if(far==null)return null;this.drop(far);}
      ac=this.spawn(s);
    }
    if(ac.plain||!ac.root.visible){ac.plain=false;ac.root.visible=true;}
    // A newly created actor has not rendered yet: initialize its actual
    // location before SOMA takes the current world-space bone poses.
    ac.root.position.copy(ac.pos);ac.root.rotation.y=ac.yaw;ac.root.updateMatrixWorld(true);
    return ac;
  }
  drop(id) {
    const ac=this.map.get(id),s=this.w.sim.actors.get(id);
    if(s){
      // Demotion is a presentation handoff, never a respawn on the old path.
      if(ac&&(ac.fall||ac.state==='down'||ac.state==='dead'||ac.state==='getup')){
        const T=this.w.sim.time,gx=ac.pos.x+this.w.origin.x,gz=ac.pos.z+this.w.origin.z;
        s.ox=(s.ox||0)+gx-s.x;s.oz=(s.oz||0)+gz-s.z;s.x=s.px=gx;s.z=s.pz=gz;s.vx=s.vz=0;
        s.dead ||= ac.state==='dead';s.downAt=Math.min(s.downAt??T,T-.35);s.down=s.dead?Infinity:Math.max(s.down||0,T+(ac.state==='getup'?.6:1.6));s.fallDir ||= 1;
      }
      s.rig=null;
    }
    if(ac)this.w.a.combat.remove(ac);this.map.delete(id);this.stats.demoted++;
  }
  /* how many people have a whole body with joints. Past the window of a fast car fewer do, and only close by; a processor that cannot keep up carries fewer too */
  spare(fast, perf = 0) { const B = this.base; this.max = Math.max(4, Math.round(B.max * (fast ? .4 : 1) * (1 - .2 * perf))); this.near = fast ? Math.min(B.near, 26) : B.near; this.far = fast ? Math.min(B.far, 42) : B.far; }
  update(dt) {
    const w = this.w, a = w.a, sim = w.sim, T = sim.time, ox = w.origin.x, oz = w.origin.z, P = w.walker; this.keepFloor();
    // promote the nearest people (never more than `max`), demote the ones that fell out of range
    const want = []; for (const s of sim.actors.values()) { if (s.kind !== 'ped' || s.tier !== 'near' || s.rig || s.dead || s.down>T || s.still?.beach || w.tilePending(s.x,s.z)) continue; const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < this.near) want.push([d, s]); }
    want.sort((p, q) => p[0] - q[0]);
    // The bodies go to whoever is nearest. They used to stay with the first who came along, so on a busy street the person right beside you was still the simple figure.
    let far = null; const furthest = () => { if (!far) { far = []; for (const [id, ac] of this.map) { const s = sim.actors.get(id); if (s && !busy(ac) && !s.dead) far.push([Math.hypot(s.x - P.x, s.z - P.z), id]); } far.sort((p, q) => p[0] - q[0]); } return far.at(-1); };
    let made = 0; for (const [d, s] of want) { if (made >= 3) break; if (this.map.size >= this.max) { const f = furthest(); if (!f || f[0] < d + 5) break; this.drop(f[1]); far.pop(); if (this.map.size >= this.max) continue; } this.spawn(s); made++; }
    this.stats.rigs = this.map.size; this.stats.downs = 0;
    for (const [id, ac] of [...this.map]) {
      const s = sim.actors.get(id); if (!s) { this.drop(id); continue; }
      const d = Math.hypot(s.x - P.x, s.z - P.z), bz = busy(ac);
      if (w.tilePending(s.x,s.z) || d > this.far * (bz ? 1.8 : 1) || s.tier === 'far') { this.drop(id); continue; }
      ac.guided = false; if ((bz || s.dead) && ac.posed) { releaseSeatAnchor(ac);ac.posed = null; ac.character.poser = null; }
      if (ac.state === 'dead' || ac.hp <= 0) s.dead = true;
      if (bz || s.dead) {                                      // down, staggering or dead: the sim follows the body, and keeps the person still
        if (s.still) { ac.poseOverride = null; s.panic = Math.max(s.panic || 0, T + 8); w.sim.leave(s); }
        this.stats.downs++; s.stopT = T + 0.4; const gx = ac.pos.x + ox, gz = ac.pos.z + oz; s.ox = gx - (s.x - (s.ox || 0)); s.oz = gz - (s.z - (s.oz || 0)); s.x = gx; s.z = gz; s.vx = s.vz = 0;
        const m = Math.hypot(s.ox, s.oz); if (m > 16) { s.ox *= 16 / m; s.oz *= 16 / m; }
        continue;
      }
      const off = Math.hypot(s.x - ox - ac.pos.x, s.z - oz - ac.pos.z); ac.back = s.still && !ac.posed && off > .35 && off < 6 && ac.root.visible ? (ac.back || 0) + dt : 0;   /* away from their own spot: they walk back to it, and only after a while are they put there */
      const st = ac.back > 0 && ac.back < 7 ? null : s.still || (s.trip?.go === 0 && s.trip.pose && Math.hypot(s.x - ox - ac.pos.x, s.z - oz - ac.pos.z) < .16 ? s.trip : null); ac.spot = !!st && !(s.panic > T) && !s.carStep; if (ac.spot) { const y = w.actorFloor(s.x, s.z, s); ac.intent.mx = ac.intent.mz = 0; ac.intent.run = false; if (Math.hypot(s.x - ox - ac.pos.x, s.z - oz - ac.pos.z) > 0.05) { ac.pos.set(s.x - ox, y, s.z - oz); ac.prev.copy(ac.pos); ac.vel.set(0, 0, 0); a.phys.teleport(ac); } ac.yaw = s.yaw; if (ac.posed !== st.pose) { ac.posed = st.pose; ac.character.poser = this.busyWith(s, ac); } if (ac.character.poser) { if(/^(sit|bench|ground|lie)$/.test(st.pose)){holdSeatAnchor(ac,s.x-ox,y,s.z-oz,s.yaw,a.phys);}else{releaseSeatAnchor(ac);ac.pos.set(s.x-ox,y,s.z-oz);ac.prev.copy(ac.pos);ac.vel.set(0,0,0);ac.onGround=true;} if (ac.poseOverride) ac.poseOverride = null; continue; } releaseSeatAnchor(ac);const act = st.pose === 'phone' || st.pose === 'hold' ? 'carry1' : null; if (act !== (ac.poseOverride?.act || null)) ac.poseOverride = act ? { act, t: 1, hold: true } : null; continue; } if (ac.poseOverride) ac.poseOverride = null; if (ac.posed) { releaseSeatAnchor(ac);ac.posed = null; ac.character.poser = null; }   /* up on their feet again */
      ac.guided = !s.loose && !s.dead; const tx = s.x - ox, tz = s.z - oz, dx = tx - ac.pos.x, dz = tz - ac.pos.z, dd = Math.hypot(dx, dz); s.lag = dd;
      /* held up by something the plan of the street does not know (a parked car, a bin): a step to one side, then the other; the simulation waits for the body meanwhile */
      if (dd > .75 && Math.hypot(ac.vel.x, ac.vel.z) < .45) ac.held = (ac.held || 0) + dt; else if (dd < .5) ac.held = 0; const go = ac.held > .5 && !(s.panic > T) ? Math.atan2(dx, dz) + (Math.floor((ac.held - .5) / 1.1) % 2 ? -1 : 1) * 1.25 : null;
      /* nobody is put somewhere else while you look: they catch up on their feet */
      if (dd > 4 && (dd > 14 || !(d < 40 && (!sim.sight || sim.sight(s.x, s.z, d))))) { ac.pos.set(tx, w.actorFloor(s.x,s.z,s), tz); ac.prev.copy(ac.pos); a.phys.teleport(ac); ac.vel.set(0, 0, 0); }
      else if (dd > 0.12) { if (dd > 4) { s.stopT = Math.max(s.stopT || 0, T + .3); } ac.intent.mx = dx / dd; ac.intent.mz = dz / dd; ac.intent.analog = true; ac.intent.run = (s.panic > T || dd > 1.6) && !(s.injured && !gait(s.injured).run); ac.rock = s.injured ? gait(s.injured).rock * Math.sin(T * 6.2 + s.seed % 7) * Math.min(1, dd * 2) : 0; ac.intent.walk = !ac.intent.run; ac.intent.mx *= Math.min(1, dd * 1.4); ac.intent.mz *= Math.min(1, dd * 1.4); }
      else { ac.intent.mx = ac.intent.mz = 0; ac.intent.run = false; }
      if (go !== null && dd > .12) { ac.intent.mx = Math.sin(go); ac.intent.mz = Math.cos(go); ac.intent.run = false; ac.intent.walk = true; } if (s.gawk > T && s.face !== undefined) ac.yaw = s.yaw;
    }
    this.step(dt);
    /* until the full body has been made ready, and beyond the reach of those, the person stays the simple figure they were in the crowd (sim.js draws it): never a third look in between */
    for (const ac of this.map.values()) { if (!ac.modelAsset && (busy(ac) || ac.hp <= 0) && !ac.nowT) { ac.nowT = 1; a.bchars?.now(ac); } const plain = !ac.modelAsset && !busy(ac) && ac.hp > 0 && !ac.gun; if (plain !== !!ac.plain) { ac.plain = plain; ac.root.visible = !plain; } }
  }
  /* Core's fixed step (combat, physics, hit reactions) does not run while the world owns the frame, so the world runs it here: 60 Hz, and the actors are drawn between the last two steps. */
  step(dt) {
    const w = this.w, a = w.a, P = a.phys, lvl = a.water ? a.water.level : -50; this.acc = Math.min((this.acc || 0) + dt, 0.1); let n = 0;
    while (this.acc >= 1 / 60 && n++ < 3) {
      a.combat.step(1/60,lvl);
      if(P?.ready){
        // A contact can create a ragdoll inside this combat step. Install the
        // nearby falling-body-only colliders BEFORE advancing its first tick.
        if(P.falls.size&&(n===1||[...P.falls].some(ac=>!this.preFallRigs?.has(ac.fall?.rig)))){(this.solids ||= new Solids(w)).update();this.preFallRigs=new Set([...P.falls].map(ac=>ac.fall?.rig));}
        P.step(1/60,lvl);
      }
      a.hitphys.step();this.acc-=1/60;
    }
    // A slow streaming frame can leave several simulation ticks queued.
    // Extrapolating a falling body beyond its next pose puts it below the street.
    const al = Math.min(1,this.acc * 60);
    for(const ac of this.map.values()){
      if(ac.fall){
        continue;
      }
      const h=ac.streetFloor(ac.pos.x,ac.pos.z);
      if(!Number.isFinite(h))continue;
      if(ac.pos.y<h || (ac.state==='free' && ac.vel.y<=0 && ac.pos.y-h<1.2)){
        const snap=Math.abs(ac.pos.y-h)>.12;
        ac.pos.y=h;ac.vel.y=Math.max(0,ac.vel.y);ac.onGround=true;
        if(snap && P?.ready)P.teleport(ac);
      }
      ac.prev.y=Math.max(ac.prev.y,ac.streetFloor(ac.prev.x,ac.prev.z));
    }
    /* whoever is down: every limb on top of the ground it lies on, and walls and cars to stop them */
    if(n&&P?.ready&&!P.falls.size&&this.solids){this.solids.update();this.preFallRigs=null;}
    if (n) for (const ac of a.combat.actors) this.walls(ac);
    // A wall correction can move a horizontal limb onto a curb. Resolve
    // its actual support after that final displacement, before rendering.
    if(n&&P?.ready)for(const ac of P.falls){const f=ac.isPlayer?w.home&&!w.home.visit||w.indoors?.H?null:(x,z)=>w.groundAt(x+w.origin.x,z+w.origin.z,ac.pos.y+.5):ac.streetFloor;if(f&&ac.fall)above(ac.fall.rig.parts,f,!ac.isPlayer&&ac.stateT>.8?n/60:0);}
    if (P && P.ready) P.interp(al);
    // Enter the knockout before selecting the render owner: this frame's
    // fresh state may differ from the manager's previous-frame flag.
    const me = a.player; if (me && !w.ko.down && (me.state === 'dead' || me.hp <= 0)) w.ko.fell();
    for (const ac of a.combat.actors) { if (ac.flash > 0) { ac.flash = 0; ac.character.setFlash?.(0); }   /* nobody lights up red on this street */ if (ac.isPlayer) { if (!physicalBodyOwns(w, ac)) continue; releaseStandingPose(ac); }
      /* somebody behind you, or a good way off, is drawn from fewer frames; the time they miss is made up, so they walk no slower */
      ac.interpolate?.(al); // proxy root travel must never depend on the expensive skeleton pose budget
      ac.owed = (ac.owed || 0) + dt; const x = ac.pos.x + w.origin.x, z = ac.pos.z + w.origin.z, d = Math.hypot(x - w.walker.x, z - w.walker.z), seen=!w.sim.sight||w.sim.sight(x,z,d), visibleWalk=ac.guided&&!ac.plain&&!ac.spot&&seen; const every = ac.fall || ac.state !== 'free' || d < 7 || visibleWalk ? 1 : !seen ? 4 : d > 24 ? 2 : 1; const shine = ac.character.model?.shine, close = d < 9; if (shine && ac.shone !== close) { ac.shone = close; for (const m of shine) m.visible = close; } if (d > 26 !== !!ac.plainEyes && ac.character.model?.group) { ac.plainEyes = d > 26; ac.character.model.group.traverse(m => { if (m.isMesh && /lash/i.test(m.name)) m.visible = d <= 26; }); }   /* the wet layer over an eye is a pixel at nine metres */ ac.turnN = (ac.turnN || 0) + 1; if (ac.turnN < every) continue; ac.turnN = 0; ac.render(al, Math.min(.1, ac.owed)); ac.owed = 0; }
  }
}
