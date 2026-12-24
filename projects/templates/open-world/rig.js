// The bridge between the streamed city and Core's own characters. Near the player, the instanced pedestrians of the living-world sim are swapped for real rigged Actors (the same SOMA
// characters, controller, hit reactions and articulated knockdowns as Blank and the City), and swapped back when you walk away. The sim stays the author of where a person is going; the Actor
// follows that point while it is on its feet, and while it is down (punched, shot, run over) the sim follows the Actor, so nobody teleports and nobody disappears.
// It also gives the shared Core systems the ground they expect: Core's island is a few hundred metres across, so while LEVIATHAN is open `terrain.hAt` answers with the street's height and the
// physics world gets a sampled floor that follows the player. Everything the + menu spawns (guns, cars, fighters, crates) then lands on the street next to you.
import { LIVELY } from './sim.js';
const SKIN = [0xb98363, 0x8d5a3c, 0x6b4430, 0xd2a07c, 0x4e3324], HAIR = [0x1a120d, 0x2a1d14, 0x0c0a09, 0x3a2a1c], TOP = [0x7d2f2a, 0x2d3b4a, 0xd9d2c6, 0x3f5a3c, 0xc9a24a, 0x1f2933, 0xa44a3f, 0x5b6f86, 0xe7e1d4, 0x6a4a7a], BOT = [0x1e2024, 0x2c3340, 0x4a4036, 0x15171a, 0x3b4a5c];
const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = (arr, h, sh) => arr[(h >>> sh) % arr.length];
export const palette = id => { const h = h32(String(id)); return { jacket: pick(TOP, h, 0), pants: pick(BOT, h, 5), skin: pick(SKIN, h, 9), hair: pick(HAIR, h, 13), trim: 0x16181b }; };
const busy = ac => !!(ac.fall || ac.state !== 'free');

export class WorldRig {
  constructor(world, { max = 14, near = 46, far = 64 } = {}) { this.w = world; this.max = max; this.near = near; this.far = far; this.on = false; this.map = new Map(); this.floor = null; this.fc = null; this.stats = { promoted: 0, demoted: 0, downs: 0, rigs: 0 }; }
  /* make Core's ground answer with the street */
  enter() {
    if (this.on) return; const a = this.w.a, T = a.terrain, w = this.w; this.on = true; this.hadOwn = Object.prototype.hasOwnProperty.call(T, 'hAt'); this.origH = T.hAt;
    T.hAt = (x, z) => w.groundAt(x + w.origin.x, z + w.origin.z);
    if (a.phys) { a.phys.noHf = true; if (a.phys.ready) { try { a.phys.buildHeightfield(); } catch (e) { void e; } } }
  }
  leave() {
    if (!this.on) return; const a = this.w.a, T = a.terrain; this.on = false; this.clear();
    if (this.hadOwn) T.hAt = this.origH; else delete T.hAt;
    const P = a.phys; if (P) { if (this.floor && P.world) { try { P.world.removeCollider(this.floor, false); } catch (e) { void e; } } this.floor = null; P.noHf = false; if (P.ready) { try { P.buildHeightfield(); P.refreshQueries(); } catch (e) { void e; } } }
  }
  clear() { for (const [id, ac] of this.map) { const s = this.w.sim.actors.get(id); if (s) { s.rig = null; } this.w.a.combat.remove(ac); } this.map.clear(); }
  // Ragdolls, drops and crates must meet the street beneath them, including
  // on hillsides. Refresh on a snapped grid only when the player or tile changes.
  keepFloor(){
    const w=this.w,P=w.a.phys;
    if(!P?.ready||!P.world)return;
    const x=Math.round(w.walker.x/32)*32,z=Math.round(w.walker.z/32)*32;
    const key=x+','+z+','+w.storeActive;
    if(this.floor&&this.fc===key)return;
    const n=49,verts=new Float32Array(n*n*3),faces=new Uint32Array((n-1)**2*6);
    let f=0;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const u=x+(i-24)*4,v=z+(j-24)*4,k=j*n+i;
      verts[3*k]=u-w.origin.x;verts[3*k+1]=w.groundAt(u,v);verts[3*k+2]=v-w.origin.z;
      if(i&&j){
        faces[f++]=k-n-1;faces[f++]=k-1;faces[f++]=k-n;
        faces[f++]=k-1;faces[f++]=k;faces[f++]=k-n;
      }
    }
    const collider=P.world.createCollider(P.R.ColliderDesc.trimesh(verts,faces).setFriction(.9).setRestitution(.08));
    if(this.floor)P.world.removeCollider(this.floor,false);
    this.floor=collider;this.fc=key;
  }
  /* the floating origin moved: shift everything that lives in scene coordinates */
  rebase(dx, dz) {
    const a = this.w.a, P = a.phys; this.clear();
    for (const ac of a.combat.actors) { if (ac.isPlayer) continue; ac.pos.x += dx; ac.pos.z += dz; ac.prev.x += dx; ac.prev.z += dz; if (ac.rpos) ac.rpos.x += dx; if (ac.rpos) ac.rpos.z += dz; if (ac.home) { ac.home[0] += dx; ac.home[1] += dz; } if (P && P.teleport) P.teleport(ac); }
    this.fc = null; if (this.floor && P) { try { P.world.removeCollider(this.floor, false); } catch (e) { void e; } this.floor = null; }
  }
  spawn(s) {
    const w = this.w, a = w.a, ox = w.origin.x, oz = w.origin.z, ac = a.combat.add('civilian', s.x - ox, s.z - oz, s.yaw, { y:w.actorFloor(s.x,s.z,s), palette: palette(s.id) });
    // Foot IK uses the full-resolution street, including the selected bridge deck.
    ac.groundFn=()=>ac.streetFloor;
    ac.streetFloor=(x,z)=>w.actorFloor(x+w.origin.x,z+w.origin.z,s);
    ac.brain = null; ac.noRespawn = true; ac.civilian = true; ac.simId = s.id; ac.hp = ac.maxHp = 70; this.map.set(s.id, ac); s.rig = ac; this.stats.promoted++; return ac;
  }
  drop(id) { const ac = this.map.get(id), s = this.w.sim.actors.get(id); if (s) s.rig = null; if (ac) this.w.a.combat.remove(ac); this.map.delete(id); this.stats.demoted++; }
  update(dt) {
    const w = this.w, a = w.a, sim = w.sim, T = sim.time, ox = w.origin.x, oz = w.origin.z, P = w.walker; this.keepFloor();
    // promote the nearest people (never more than `max`), demote the ones that fell out of range
    const want = []; for (const s of sim.actors.values()) { if (s.kind !== 'ped' || s.tier !== 'near' || s.rig || s.still?.beach || s.still?.pose === 'bench' || LIVELY[s.still?.pose] || w.tilePending(s.x,s.z)) continue; const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < this.near) want.push([d, s]); }
    want.sort((p, q) => p[0] - q[0]); for (const [, s] of want) { if (this.map.size >= this.max) break; this.spawn(s); }
    this.stats.rigs = this.map.size; this.stats.downs = 0;
    for (const [id, ac] of [...this.map]) {
      const s = sim.actors.get(id); if (!s) { this.drop(id); continue; }
      const d = Math.hypot(s.x - P.x, s.z - P.z), bz = busy(ac);
      if (w.tilePending(s.x,s.z) || d > this.far * (bz ? 1.8 : 1) || s.tier === 'far') { this.drop(id); continue; }
      if (ac.state === 'dead' || ac.hp <= 0) s.dead = true;
      if (bz || s.dead) {                                      // down, staggering or dead: the sim follows the body, and keeps the person still
        if (s.still) { ac.poseOverride = null; s.panic = Math.max(s.panic || 0, T + 8); w.sim.leave(s); }
        this.stats.downs++; s.stopT = T + 0.4; const gx = ac.pos.x + ox, gz = ac.pos.z + oz; s.ox = gx - (s.x - (s.ox || 0)); s.oz = gz - (s.z - (s.oz || 0)); s.x = gx; s.z = gz; s.vx = s.vz = 0;
        const m = Math.hypot(s.ox, s.oz); if (m > 7) { s.ox *= 7 / m; s.oz *= 7 / m; }
        continue;
      }
      const st = s.still; if (st && !(s.panic > T)) { const y = w.actorFloor(s.x, s.z, s); ac.intent.mx = ac.intent.mz = 0; ac.intent.run = false; if (Math.hypot(s.x - ox - ac.pos.x, s.z - oz - ac.pos.z) > 0.05) { ac.pos.set(s.x - ox, y, s.z - oz); ac.prev.copy(ac.pos); ac.vel.set(0, 0, 0); a.phys.teleport(ac); } ac.yaw = s.yaw; const act = st.pose === 'sit' ? 'sit' : st.pose === 'phone' || st.pose === 'hold' ? 'carry1' : null; if (act !== (ac.poseOverride?.act || null)) ac.poseOverride = act ? { act, t: 1, hold: true } : null; continue; } if (ac.poseOverride) ac.poseOverride = null;
      const tx = s.x - ox, tz = s.z - oz, dx = tx - ac.pos.x, dz = tz - ac.pos.z, dd = Math.hypot(dx, dz);
      if (dd > 4) { ac.pos.set(tx, w.actorFloor(s.x,s.z,s), tz); ac.prev.copy(ac.pos); a.phys.teleport(ac); ac.vel.set(0, 0, 0); }
      else if (dd > 0.12) { ac.intent.mx = dx / dd; ac.intent.mz = dz / dd; ac.intent.analog = true; ac.intent.run = s.panic > T || dd > 1.6; ac.intent.walk = !ac.intent.run; ac.intent.mx *= Math.min(1, dd * 1.4); ac.intent.mz *= Math.min(1, dd * 1.4); }
      else { ac.intent.mx = ac.intent.mz = 0; ac.intent.run = false; }
      if (s.gawk > T && s.face !== undefined) ac.yaw = s.face;
    }
    this.step(dt);
  }
  /* Core's fixed step (combat, physics, hit reactions) does not run while the world owns the frame, so the world runs it here: 60 Hz, and the actors are drawn between the last two steps. */
  step(dt) {
    const w = this.w, a = w.a, P = a.phys, lvl = a.water ? a.water.level : -50; this.acc = Math.min((this.acc || 0) + dt, 0.1); let n = 0;
    while (this.acc >= 1 / 60 && n++ < 3) { a.combat.step(1 / 60, lvl); if (P && P.ready) P.step(1 / 60, lvl); a.hitphys.step(); this.acc -= 1 / 60; }
    // A slow streaming frame can leave several simulation ticks queued.
    // Extrapolating a falling body beyond its next pose puts it below the street.
    const al = Math.min(1,this.acc * 60);
    for(const ac of this.map.values()){
      if(ac.fall){
        const parts=ac.fall.rig.parts,pelvis=parts.pelvis.translation();
        const lift=ac.streetFloor(pelvis.x,pelvis.z)+.09-pelvis.y;
        if(lift>0)for(const part of Object.values(parts)){
          const t=part.translation(),v=part.linvel();
          part.setTranslation({x:t.x,y:t.y+lift,z:t.z},true);
          if(v.y<0)part.setLinvel({x:v.x,y:0,z:v.z},true);
        }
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
    if (P && P.ready) P.interp(al);
    for (const ac of a.combat.actors) { if (ac.isPlayer && !w.knocked) continue; ac.render(al, dt); }
    // the player's own body: never let a hit kill it or send it back to the island
    const me = a.player; if (me && (me.state === 'dead' || me.hp <= 0)) { w.life?.floored?.(); me.hp = me.maxHp || 120; if (me.state === 'dead') { me.state = 'free'; } }
  }
}
