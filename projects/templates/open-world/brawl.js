import { shotOffset } from '../../../src/core/shot-pattern.js';
// On-foot fighting in the streamed world (South Africa): fists and a pistol, built on Core's shared pieces instead of a second combat system.
// Punches and kicks are Core's own strikes (src/core/moves.js) with their poses from src/core/character.js;
// the pistol uses the shared weapon table (weapondata.js) and the one Arsenal state machine (magazine, reserve, reload). Targets are the living-world
// pedestrians and cars (sim.js): a hit pedestrian falls and gets up, people near a fight or a shot panic and run, a shot car stops, then speeds off.
// Controls (on foot): 1 fists, 2 pistol, J or a left click to punch / fire, hold the right mouse button to aim (pistol), R to reload.
import { Takedown } from './takedown.js';
import * as THREE from 'three';
import {softPointMap} from './soft-point.js';
import { Arsenal } from '../../../src/core/arsenal.js';
import { ALL_WEAPON_STATS } from '../../../src/core/weapondata.js';
import { STRIKES, choose, vary, MAX_CHAIN } from '../../../src/core/moves.js';
import { mulberry } from '../../../src/core/charmotion.js';
import { SPECS } from '../../../src/core/gunmodels.js';
import { motion, animateParts } from './action.js';
/* how much longer a blow takes here than in the arcade modes of Core: there is a body behind it */
const HEFT = 1.3;
import { sample as reloadSample } from '../../../src/core/weaponanim.js';
import { pressed, hold, loose } from './armed.js';
import { fit } from './gunkit.js';
import { numbers, of as modelOf, shape } from './variants.js';
import { lean, spreadOf } from './aim.js';
import { PART, verdict, vital, zoneAt } from './vitals.js';

const W_ = b => b.w.graffiti;
const GUNS = ['pistol', 'rifle', 'shotgun', 'revolver', 'smg'], GUN_KEYS = { 2: 'pistol', 3: 'rifle', 4: 'shotgun', 5: 'revolver', 6: 'smg' };
const base = id => { const w = ALL_WEAPON_STATS[id]; return w ? { ...w, cooldown: 1 / w.rps } : null; };

export const TOOLS = new Set(['fists', 'spray', 'ball']);   // what you hold that is not a gun
/* what the street knows of something done indoors: a shot and a break-in can be heard, a scuffle only if somebody in uniform is in the room */
export const carries = (kind, officer) => officer || !/^(fight|kill|hazard)$/.test(kind);
export class Brawl {
  constructor(world) {
    this.w = world; this.down = new Takedown(this); this.weapon = 'fists'; this.act = null; this.actT = 0; this.combo = 0; this.comboT = 0; this.hitDone = false; this.aiming = false; this.recoil = 0; this.stance = 0;
    this.arsenal = new Arsenal(id => this.def(id), (t, d) => {
      if (t === 'weapon.reload.start') {
        this.take = ((this.take ?? -1) + 1) % 3;
        this.reloadBeat = 0;
      }
      this.w.a?.events?.emit?.(t, d);
    }); this.pickups = []; this.spawnN = 0; this.held = false; this.mdown = null;
    this.stats = { punches: 0, shots: 0, hits: 0, knockdowns: 0 };
    // effects: tracers and impact sparks in one pool each, flash as a short point light
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 8), 3)); this.tracerGeo = tg;
    this.tracers = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: .62, depthWrite: false, vertexColors: true })); this.tracers.frustumCulled = false; this.tracerLife = new Float32Array(8); this.tn = 0;
    tg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(48), 3));
    this.sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 96), 3)), new THREE.PointsMaterial({ map:softPointMap(), vertexColors: true, size: .085, transparent: true, depthWrite: false })); this.sparks.frustumCulled = false;
    this.sparks.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(96 * 4), 4));
    this.sparkColor = new THREE.Color();
    this.sparks.visible = this.tracers.visible = false;
    this.sv = new Float32Array(3 * 96); this.sl = new Float32Array(96); this.sn = 0;
    this.flash = new THREE.PointLight(0xffc27a, 0, 9, 2); this.fx = new THREE.Group(); this.fx.name = 'brawl-fx'; this.fx.add(this.tracers, this.sparks, this.flash);
    this.cam = new THREE.Vector3(); this.dir = new THREE.Vector3();
  }
  attach(scene) { scene.add(this.fx); this.bindInput(); }
  canAttack() {
    const w = this.w;
    return !w.skate?.active && w.life?.gyms?.permitsAction?.() !== false && !w.life?.daily?.law?.struggle && !w.play?.panel && !w.play?.scenic && w.active && w.ready && !w.startupPending && !w.driving && !w.tour?.mode && !w.launch?.root.visible && !w.walker.swimming && !w.god && !w.ui_blocked && !w.knocked && !w.ko?.scene && w.mode !== 'edit' && !w.a.map?.el?.classList.contains('on');
  }
  bindInput() {
    if (this.bound) return; this.bound = true; let down = null;
    const ok = () => this.canAttack();
    addEventListener('keydown', e => {
      if (!ok() || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return; const k = e.key.toLowerCase();
      if (this.w.folk?.on && /^[1-6]$/.test(k)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.w.folk.act(+k - 1); return; }   /* talking to somebody: these choose what you say */
      if (this.weapon === 'spray' && W_(this).key(k)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if ((k === '[' || k === ']') && this.gunOut) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.variant(k === ']' ? 1 : -1); return; }
      const hit = k === '1' || k === '7' || k === '8' || GUN_KEYS[k] || k === 'j' || k === 'b' || (k === 'r' && this.weapon !== 'fists'); if (!hit) return; e.preventDefault(); e.stopImmediatePropagation();   // 1-6 would otherwise pick an editor tool
      if (k === 'j') { this.held = true; if (!e.repeat) this.trigger(); return; } if (e.repeat) return;
      if (k === '1') this.equip('fists'); else if (k === '7') this.equip(this.weapon === 'spray' ? 'fists' : 'spray'); else if (k === '8') this.equip(this.weapon === 'ball' ? 'fists' : 'ball'); else if (GUN_KEYS[k]) this.equipGun(GUN_KEYS[k]); else if (k === 'b') this.spawnGun(); else this.arsenal.reload();
    }, true);
    addEventListener('keyup', e => { if (e.key.toLowerCase() === 'j') this.held = false; });
    /* the mouse is read by aim.js. This is what is left for a page that could not take it: a click, not a camera drag, with empty hands */
    addEventListener('pointerdown', e => { if (!ok() || e.target.tagName !== 'CANVAS' || e.button !== 0 || this.w.aim.locked || this.weapon !== 'fists') return; down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    addEventListener('pointerup', e => { if (e.button !== 0 || !down) return; const d = down; down = null; if (!ok() || this.w.aim.locked) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7 && performance.now() - d.t < 320) this.trigger(); });
    addEventListener('contextmenu', e => { if (this.w.active && e.target.tagName === 'CANVAS') e.preventDefault(); });
  }
  /* a gun is out: not empty hands, not a can of paint, not a ball */
  get gunOut() { return !TOOLS.has(this.weapon); }
  sprayKey(k) { return W_(this).key(k); }
  /* a gun's numbers with whatever you had fitted to it (gunkit.js) */
  def(id) { const k = this.w.life?.smith?.kit(id); return fit(numbers(base(id), id, k?.model), k); }
  /* the next kind of the gun in your hand (or in the slot you point at) */
  cycle(d = 1, id = this.weapon) { const n = this.w.life?.smith?.cycle(id, d); if (n) { this.w.a.fx?.play?.('click', .7); this.w.a.hap?.(); } return n; }
  /* the next gun you carry, kinds of the same gun included: [ and ], or right on the d-pad */
  variant(d) {
    if (!this.gunOut || !this.canAttack() || this.arsenal.reloading || this.w.a.phone?.open || this.w.shell?.tv?.seated) return;
    const name = this.cycle(d);
    if (name) this.w.say(name + ' · [ ]', 1400);
    else this.next(d);
  }
  next(d = 1) { const n = this.w.life?.smith?.next(d, this.weapon); if (!n) { this.w.say('That is the only gun you carry', 1400); return false; } this.w.a.fx?.play?.('click', .7); this.w.a.hap?.(); if (n[0] !== this.weapon) this.equip(n[0]); this.w.say(n[1] + ' · [ ] for the next gun', 1600); return n; }
  dress(id) { return rig => this.w.life?.smith?.dress(rig, id); }
  /* the gun in the hand was changed at the bench: hold it again */
  refit(id) { const ch = this.w.a?.character; if (!ch || this.weapon !== id) return; ch.setGun(null); hold(ch, id, this.dress(id)); }
  equip(id) {
    if (id === this.weapon) return; if (id !== 'fists' && (this.w.life?.gyms?.bout || this.w.life?.gyms?.job)) return this.w.say('Hands only in here', 1800); this.w.aim?.clearLatch?.(); this.weapon = id; this.queuedStrike = false; this.streak = 0; this.comboT = 0; if (id === 'fists') this.aiming = false; this.guard = false; this.act = null;
    const ch = this.w.a?.character; hold(ch, TOOLS.has(id) ? null : id, this.dress(id)); if (id === 'spray' || id === 'ball') ch?.setGun?.(id);
    this.arsenal.equip(TOOLS.has(id) ? null : id); if (id === 'ball') return this.w.ball?.take();
    if (id === 'spray') { this.w.graffiti?.noise('rattle'); this.w.say('Spray can · hold click or J and move, the paint goes where you look · R colour · [ ] cap · Backspace undo · 7 put away', 5200); return; }
    const d = id === 'fists' ? null : this.def(id);
    this.w.say(d ? d.name : 'Hands', 1200);
  }
  equipGun(id) { if (id === this.weapon) { const n = this.cycle(1, id); if (n) this.w.say(n, 1400); return; }   /* the same key again: the other one you have of it */ if (!this.arsenal.has(id)) { this.w.say('No ' + this.def(id).name + ' yet · press B to spawn one in front of you', 2200); return; } this.equip(id); }
  /* a gun lying at x, z, turning slowly over a ring; `ammo` limits what is in it (one dropped by somebody is never full) */
  lay(id, x, z, yaw = 0, ammo = null, kind = 'std') {
    const g = new THREE.Group(), model = loose(id, r => shape(r, id, kind)); model.rotation.z = .5; g.add(model);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.015, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.55 })); ring.rotation.x = Math.PI / 2; ring.position.y = -0.3; g.add(ring);
    this.fx.add(g); if (this.pickups.length > 11) this.lift(this.pickups[0]); this.pickups.push({ id, g, model, ring, x, z, t: 0, spin: yaw, ammo, kind });
  }
  /* take it off the ground. Every copy has its own geometry and shares its materials. */
  lift(k) { const i = this.pickups.indexOf(k); if (i < 0) return false; this.pickups.splice(i, 1); this.fx.remove(k.g); k.model.userData.gone = true; k.model.traverse(o => o.geometry?.dispose()); k.ring.geometry.dispose(); k.ring.material.dispose(); return true; }
  /* B: drop the next gun on the ground two and a half metres ahead (the way the camera faces). Walk onto it to pick it up. */
  spawnGun(want, dist = 2.5) {
    const W = this.w, id = want && this.def(want) ? want : GUNS[this.spawnN++ % GUNS.length], yaw = this.camYaw(), p = W.walker, x = p.x + Math.sin(yaw) * dist, z = p.z + Math.cos(yaw) * dist;
    this.lay(id, x, z, yaw); this.w.say(this.def(id).name + ' ahead · walk onto it · B for the next gun', 2200); try { this.w.a.hap && this.w.a.hap(); } catch (e) { void e; }
  }
  pickUp(k) {
    if (!this.lift(k)) return; const fresh = this.w.life?.smith?.found(k.id, k.kind);
    const had = this.arsenal.has(k.id), A = this.arsenal; if (k.ammo == null) A.give(k.id); else if (had) A.ammo[k.id].reserve += k.ammo; else { A.give(k.id); Object.assign(A.ammo[k.id], { mag: Math.min(k.ammo, this.def(k.id).mag), reserve: Math.max(0, k.ammo - this.def(k.id).mag) }); } if (!had || this.weapon === 'fists') this.equip(k.id); this.w.a.fx?.play?.('pickup', .8); this.w.say(fresh ? 'New · ' + fresh + ' · ' + modelOf(k.id, k.kind).note + '. Q, then [ and ] to change' : (had ? 'Ammo · ' : 'Picked up · ') + this.def(k.id).name, fresh ? 4200 : 1600);
  }
  trigger() { if (this.weapon === 'spray' || this.weapon === 'ball') return; if (this.weapon !== 'fists') this.fire(); else this.punch(); }
  /* where the fist goes: into the face or the ribs of whoever you swing at, a little way through, and back out. The swing itself stays the strike's own; only its end is led to them */
  fistAt(w) {
    const A = this.move, t = this.lock; if (!this.act || !A || !/^hand/.test(A.limb || '') || !t || t.dead) return null; const q = t.rig?.rpos || t.rig?.pos, W = this.w, x = (q ? q.x : t.x - W.origin.x), z = (q ? q.z : t.z - W.origin.z), y = q ? q.y : W.actorFloor(t.x, t.z, t), ox = w.x - W.origin.x, oz = w.z - W.origin.z, d = Math.hypot(x - ox, z - oz); if (d > 1.9 || d < .2 || t.rig?.fall) return null;
    const h = A.hit[0], T = this.actT, e = T < h ? Math.max(0, (T - h * .5) / (h * .5)) : Math.max(0, 1 - (T - h - .07) / .16), k = Math.min(1, e); if (k <= 0) return null; const nx = (x - ox) / d, nz = (z - oz) / d, low = A.zone === 'belly', into = T > h ? .1 : -.06, p = { x: x + nx * into, y: y + (low ? 1.12 : A.up ? 1.5 : 1.6), z: z + nz * into };
    return { w: k * k * (3 - 2 * k) * .85, [A.side]: p };
  }
  /* nearest pedestrian (sim actor) within r metres, inside a cone of `cos` around yaw */
  *targets(){
    yield* this.w.play?.contracts?.crew||[];
    for (const f of this.w.life?.foes || []) yield f.who;
    for (const o of this.w.police?.officers || []) if (o.who) yield o.who;
    if (this.w.home?.visit) for (const q of this.w.indoors.people) if (q.who?.rig) yield q.who;
    yield* this.w.sim.actors.values();
  }
  /* everybody you could be pointing at, measured from the eye */
  marks(eye) { const W = this.w, ox = W.origin.x, oz = W.origin.z, out = []; for (const a of this.targets()) { if (a.kind !== 'ped' || a.tier !== 'near' || a.dead || a.gone) continue; const q = a.rig?.rpos, x = (q ? q.x : a.x - ox) - eye.x, z = (q ? q.z : a.z - oz) - eye.z; if (x * x + z * z > 3600) continue; const y = (q ? q.y : W.actorFloor(a.x, a.z, a)) - eye.y, low = a.rig?.fall || a.down > W.sim.time; out.push({ a, x, z, y0: y + (low ? .1 : .95), y1: y + (low ? .35 : 1.62) }); } return out; }
  target(r, cos, yaw) {
    const p = this.w.walker, fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = 1e9;
    for (const a of this.targets()) { if (this.w.life?.gyms?.bout && a !== this.w.life.gyms.bout.who.who) continue; if (a.kind !== 'ped' || a.tier !== 'near' || a.down > this.w.sim.time || (a.rig && (a.rig.fall || a.rig.state !== 'free')) || a.dead) continue; const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz); if (d > r || d < 1e-3) continue; if ((dx * fx + dz * fz) / d < cos) continue; if (a.rig && Math.abs(a.rig.pos.y - p.y) > 1.7 || this.w.home?.visit && this.w.indoors.H && this.w.indoors.wall(p.x, p.z, a.x, a.z)) continue;   /* another floor, or behind a wall */ if (d < bd) { bd = d; best = a; } }
    return best;
  }
  /* where a lunge or a roll may end: indoors the walls of the room, outside the walls of the street */
  room(x, z) { const W = this.w; return W.home?.resolve ? W.home.resolve(x, z) : W.resolve(x, z, .38, null); }
  camYaw() { const c = this.w.a.camera; c.getWorldDirection(this.dir); return Math.atan2(this.dir.x, this.dir.z); }
  punch() {
    if (this.reel > 0 || this.roll) return; if (!this.act && !this.w.life?.gyms?.bout && this.down.quiet()) return; if (this.act && this.actT < this.move.cancel) { if (this.actT >= this.move.hit[0] - .12) this.queuedStrike = true; return; }               // too early to chain: buffer one follow-up just before impact
    if(this.w.life?.gyms?.spendAction?.()===false){this.queuedStrike=false;return;}
    this.queuedStrike = false;
    this.combo = this.comboT > 0 ? (this.combo + 1) % MAX_CHAIN : 0; this.actT = 0; this.hitDone = false; this.comboT = 0.9; this.stance = 2.5;
    const tg = this.target(3.2, 0.2, this.camYaw()) || this.target(2.2, -0.5, this.w.walker.yaw), p = this.w.walker;
    p.yaw = tg ? Math.atan2(tg.x - p.x, tg.z - p.z) : this.camYaw(); this.lock = tg; this.stats.punches++;
    // the same strikes as everywhere else in Core (moves.js): range, speed and the last few swings decide, the dice settle it, a kick closes some combinations
    const dice = this.dice || (this.dice = mulberry(0x51f15e)), last = this.lastMoves || (this.lastMoves = []), dist = tg ? Math.hypot(tg.x - p.x, tg.z - p.z) : 1.6, speed = p.speed || 0, kick = this.combo >= 3 && dist > 1.25 && dist < 2 && dice() < 0.22 ? 'k' : 'p';
    let name = choose(kick, { dist, speed: 0, chain: this.combo, last, low: !!tg && (tg.rig ? tg.rig.hp : tg.hp ?? 100) < 35 }, dice); const ch = this.w.a.character;
    this.move = vary(name, { approach: speed, plant: ch && ch.plantNow ? ch.plantNow() : 0, chain: this.combo }, dice); { const M = this.move, k = HEFT * (M.role === 'finish' ? 1.1 : 1); M.tempo *= k; M.dur *= k; M.cancel *= k; M.hit = [M.hit[0] * k, M.hit[1] * k]; } this.act = this.move.anim; this.w.a.fx?.play?.('whoosh', .5); if (tg?.foe || tg?.rig?.brain) this.warn(tg.rig, dice); last.push(name); if (last.length > 5) last.shift();
    if (ch) { ch.style = this.move.style; ch.reach = Math.max(-1, Math.min(1, (dist - 1.1) * 2)); ch.plant = ch.plantNow ? ch.plantNow() : 0; }
  }
  fire() {
    if (this.arsenal.shellsIn() > 0) this.arsenal.cancelReload();
    const r = this.arsenal.fire(); if (r === 'empty') { if (!(this.arsenal.state?.reserve > 0)) this.w.say('Out of rounds', 1200); return; } if (r !== 'fired') return;
    const W = this.w, cam = W.a.camera, p = W.walker, D = this.def(this.weapon), ox = W.origin.x, oz = W.origin.z; cam.getWorldDirection(this.dir); const aim = this.dir.clone();
    const bloom=this.recoil*D.steady, k=W.aim.in[0]; lean(aim, this.marks(cam.position), k, D.range); W.aim.shot(this.weapon, D.steady * (D.kick || 1));
    p.yaw = Math.atan2(aim.x, aim.z); this.stance = 2; this.recoil = 1; this.stats.shots++; this.shotT = W.sim.time;
    // trace from the camera (so you hit what the mark covers), in region metres; start past the player
    const o = new THREE.Vector3(cam.position.x + ox, cam.position.y, cam.position.z + oz), start = Math.max(.6, cam.position.distanceTo(new THREE.Vector3(p.x - ox, p.y + 1.4, p.z - oz)) - 0.3);
    const ch = W.a.character, mz = new THREE.Vector3(); if (ch && ch.gun && ch.muzzleWorld) ch.muzzleWorld(mz); else mz.set(p.x - ox, p.y + 1.4, p.z - oz);
    const sp = Math.tan(spreadOf(D, { aim: k, speed: p.speed, bloom })), hurt = new Map(), right = new THREE.Vector3(-aim.z, 0, aim.x).normalize(), above = new THREE.Vector3().crossVectors(right, aim);
    // everybody a pellet could reach, once per shot
    const inn = W.home?.visit && W.indoors.H ? W.indoors : null, reach=[]; for(const a of this.targets()){
      if(a.tier!=='near'||a.gone||a.dead&&!a.rig?.fall)continue; const at=a.rig?.rpos, x=at?at.x+ox:a.x, z=at?at.z+oz:a.z; if((x-o.x)*aim.x+(z-o.z)*aim.z<0||Math.abs((x-o.x)*aim.z-(z-o.z)*aim.x)>(a.kind==='car'?1.9:1.2)+sp*D.range)continue;
      reach.push({a,x,z,base:at?.y??W.actorFloor(x,z,a),parts:a.rig?.fall?Object.entries(a.rig.fall.rig.parts).map(([n,b])=>[n,b.translation()]):null,tall:a.kind==='car'?1.5:a.down>W.sim.time?.45:a.rig?.crouching?1.2:a.still&&/^(sit|bench|ground)$/.test(a.still.pose||'')?1.3:1.75});
    }
    const cov = inn ? null : W.cover, walls = cov?.solids(o.x, o.z, o.x + aim.x * Math.min(90, D.range), o.z + aim.z * Math.min(90, D.range));
    const phase = Math.random() * Math.PI * 2;
    for (let n = 0; n < (D.pellets || 1); n++) {
      const [xOff, yOff] = shotOffset(n, D.pellets || 1, phase, Math.random);
      const d = aim.clone().addScaledVector(right, xOff * sp).addScaledVector(above, yOff * sp).normalize();
      let hit = null, hp = null, zone = null, shell = false; const stop = cov?.meets(o, d, start, D.range, walls), far = Math.min(D.range, stop?.t ?? 1e9);
      walk: for (let s = start; s < far; s += 0.2) {
        const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s, g = inn ? inn.H.base : W.groundAt(x, z, y + 1);
        for(const t of reach){
          if(t.a.kind==='car'){ if(y>=t.base&&y<=t.base+1.5&&(x-t.x)**2+(z-t.z)**2<3.4){hit=t.a;hp=[x,y,z];break walk;} continue; }
          if(t.parts){ for(const [m,q] of t.parts){ if((x-ox-q.x)**2+(y-q.y)**2+(z-oz-q.z)**2<(m==='torso'?.075:.034)){hit=t.a;zone=PART[m];hp=[x,y,z];break walk;} } continue; }
          const dx=x-t.x,dz=z-t.z; if(dx*dx+dz*dz>.16||y<t.base-.05||y>t.base+t.tall)continue; const sees=Math.atan2(d.x,d.z), facing=Math.cos(sees-(t.a.rig?.yaw??t.a.yaw))<0?1:-1, side=(dx*right.x+dz*right.z)*facing;
          const at=zoneAt(y-t.base,side,t.tall); if(at&&dx*d.x+dz*d.z>-.12){hit=t.a;zone=at;hp=[x,y,z];break walk;}
        }
        if (y <= g) { hp = [x, g + 0.04, z]; shell = true; break; }
        if (inn) { if (inn.stops(x, y, z)) { hp = [x, y, z]; break; } continue; } const b = W.bi && (W.solidAt ? W.solidAt(x, z) : W.bi.inside(x, z)); if (b && y < W.heightAt(x, z) + (b.b.h || 10)) { hp = [x, y, z]; shell = true; break; }
      }
      if (cov) { if (!hp && stop) hp = cov.hit(stop, o, d); else if (shell) cov.shell(hp, o, d); if (n < 3) cov.small(o, d, hp ? Math.hypot(hp[0] - o.x, hp[1] - o.y, hp[2] - o.z) : D.range); if (hit?.kind === 'car') { cov.mark(hp[0], hp[1], hp[2], [-d.x, 0, -d.z], 'glass'); W.smash?.burst(hp[0], hp[1] - .4, hp[2], 5, .05, [0xcfe6ee, 0xa8c8d4], d.x * 1.5, d.z * 1.5, 1.4, true); } }
      const end = hp || [o.x + d.x * D.range, o.y + d.y * D.range, o.z + d.z * D.range];
      this.tracer(mz, new THREE.Vector3(end[0] - ox, end[1], end[2] - oz)); if (!n) pressed(W, mz.x + ox, mz.z + oz, d.x, d.z, Math.hypot(end[0] - mz.x - ox, end[2] - mz.z - oz));
      if (hp) this.spark(hp[0] - ox, hp[1], hp[2] - oz, hit && hit.kind === 'ped' ? 0x8c241f : 0xffc070);
      if (hit) { this.confirm=.14; this.stats.hits++; if (hit.kind === 'ped') { const was = hurt.get(hit); if (!was || !vital(was.zone) && vital(zone)) hurt.set(hit, { zone, n: (was?.n || 0) + 1, at: hp, d }); else was.n++; } else { W.aim.struck('hit'); hit.stopT = W.sim.time + 2.5; hit.panic = W.sim.time + 14; } }
    }
    for (const [a, h] of hurt) this.shotPed(a, h.zone, Math.atan2(h.d.x, h.d.z), D.dmg * Math.min(3, h.n), h);
    W.cover?.brass(mz, p.yaw, this.weapon, p.y); this.flash.position.copy(mz); this.flash.intensity = D.quiet < 1 ? 1.2 : 6; if (!(D.quiet < 1)) W.wits?.shot(p.x, p.z); this.panic(p.x, p.z, 45 * D.quiet); this.report('shot', p.x, p.z, 0.8 * (D.quiet < 1 ? .6 : 1), 60 * D.quiet, 10);
    W.a.camera.userData.shake = (W.a.camera.userData.shake || 0) + (0.15 + (D.pellets > 1 ? 0.15 : 0)) * D.steady;
  }
  /* Hit points, knock-back and knock-downs for pedestrians. Everyone starts with 100. Every hit shoves the person back along the line of the blow (a.vx / a.vz, applied and decayed in sim.js);
     a critical spot (head, or the legs below the knee) usually drops them, a body hit rarely does, and a person who is already hurt drops more easily. A person with life left gets up after a few
     seconds (sim.js eases the get-up over the last 0.6 s); at 0 they stay down. */
  /* crimes the player commits are world events: people react to them, and the police (police.js) count them */
  report(kind, x, z, strength = 0.6, radius = 40, ttl = 15, by = 'player') { if (by !== 'player') { this.w.sim.events.emit(kind, x, z, { strength, radius, ttl, by }); return; }   // somebody else's shot, a taxi that hit a man: people run from it, but nobody blames you
    if (this.w.life?.gyms?.bout) return;   // a match in the ring is nobody's crime
    const P = this.w.police, inside = !!(this.w.indoors?.H || this.w.home), eye = inside && !!P?.officers.some(o => o.in && o.alive && o.sees); if (inside && !carries(kind, eye)) this.w.indoors?.house?.trouble(); if (inside && !carries(kind, eye)) return this.w.life?.mood?.crime(kind, strength * .6, x, z);   /* walls: whoever is in there phones, or does not (household.js) */
    this.w.life?.mood?.crime(kind, strength, x, z); this.w.sim.events.emit(kind, x, z, { strength, radius, ttl, by: 'player' }); }
  /* somebody who can fight sees it coming, sometimes: the better they are, the more often their hands go up */
  warn(ac, dice) { const B = ac.brain; if (B && ac.state === 'free' && !(B.blockT > 0) && dice() < B.skill * (this.combo ? .45 : .3)) B.blockT = .4 + dice() * .3; }
  /* a fist or a boot on a real body: Core's own strike result, so they flinch where they were hit, stagger, block, parry or go down */
  struck(a, A, yaw, fell) {
    const ac = a.rig, W = this.w, P = W.a.player, T = W.sim.time, d = { x: Math.sin(yaw), z: Math.cos(yaw) }, weak = ac.hp < (ac.maxHp || 70) * .35 ? .3 : 0; this.report('fight', a.x, a.z, .6, 35, 12);
    W.a.bchars?.now(ac); const end = A.role === 'finish', foot = /^foot/.test(A.limb || '');
    P.comboN = this.combo + 1; const cx = this.down.counter(), r = ac.receiveHit(P, { ...A, dmg: A.dmg * 1.4 * (cx?.dmg || 1), kb: A.kb * (end || foot ? .95 : .5) * (cx?.kb || 1), stun: A.stun * (end ? 1.5 : 1.3), hs: (A.hs || .05) * 1.25 }, d, { impulse: (A.dmg * 11 + A.kb * 9) * (end ? 1.35 : 1), knock: !!cx || Math.random() < fell + weak, unblockable: !!cx }); a.panic = Math.max(a.panic || 0, T + 12 + Math.random() * 6); a.hitAt = T; if (ac.brain) { ac.brain.aggro = true; ac.target = P; }
    ac.shooter?.rocked(.7); if (r === 'knock') this.stats.knockdowns++; if (ac.hp <= 0 && !a.dead) { a.dead = true; if(this.w.life?.gyms?.bout?.ac===ac)return r; this.down.fell(a); this.stats.kills = (this.stats.kills || 0) + 1; this.report('kill', a.x, a.z, 1, 30, 20); } return r;
  }
  /* what it does to you when they land one: you reel, slide back, lose the punch you were throwing. A block takes most of it, a block at the last moment turns it round. */
  taken(r, from, atk, dir) {
    const W = this.w, p = W.walker, P = W.a.player, kb = Math.min(6, atk.kb || 2); if (r === 'ignore' || r === 'dodge') return; this.stance = 4; const who = from && [...this.targets()].find(t => t.rig === from); if (who) this.lock = who;
    if (r === 'parry') { this.stats.parries = (this.stats.parries || 0) + 1; this.stop = .1; this.down.turned(); return; }
    const k = r === 'block' ? .35 : .8; p.vx = dir.x * kb * k; p.vz = dir.z * kb * k; this.stop = Math.min(.09, atk.hs || .05); W.a.camera.userData.shake = (W.a.camera.userData.shake || 0) + (r === 'block' ? .06 : .22); if (r === 'block') return;
    this.act = null; this.queuedStrike = false; this.roll = null; this.streak = 0; this.reel = Math.min(.5, P.stunT || .3); this.reelAct = P.hitAnim || 'hitF'; this.reelT = 0; this.stats.taken = (this.stats.taken || 0) + 1; try { W.a.hap?.(); } catch (e) { void e; }
  }
  /* the player's body in Core's combat is the one that gets hit; listen to it while the world is open */
  listen() { const P = this.w.a.player; if (!P || P.cityEar === this) return; P.cityEar = this; const was = P.receiveHit; P.receiveHit = (from, atk, dir, extra) => { if(this.w.life?.gyms?.bout?.ac===from && this.w.life.gyms.permitsAction()===false)return 'ignore'; const r = was.call(P, from, atk, dir, extra); if (r !== 'ignore' && r !== 'dodge') this.lastHit = { kind: extra?.kind || 'melee', t: this.w.sim.time, law: !!from?.officer }; if (this.w.active && !this.w.driving) this.taken(r, from, atk, dir); return r; }; }
  /* in a fight, Space with a direction is a roll: a third of a second when nothing lands */
  tryRoll(mx, mz) {
    if (this.weapon !== 'fists' || this.roll || this.reel > 0 || !(this.stance > 0) || Math.hypot(mx, mz) < .3 || !this.canAttack()) return false; const t = this.lock; if (!t || t.dead || Math.hypot(t.x - this.w.walker.x, t.z - this.w.walker.z) > 6) return false;
    const l = Math.hypot(mx, mz); this.roll = { x: mx / l, z: mz / l, t: 0 }; this.act = null; this.stance = 3; this.w.a.player.inv = .34; this.w.a.fx?.play?.('whoosh', .7); return true;
  }
  /* how much of your own steering is left */
  hold() { return this.reel > 0 ? .1 : this.act ? .25 : this.guarding() ? .55 : 1; }
  guarding() { return !!this.guard && this.weapon === 'fists' && !this.act && !(this.reel > 0) && !this.roll && this.canAttack(); }
  /* a person in the rigged crowd (rig.js): the same blow becomes a real impulse on a real body, through Core's hit physics */
  rigHit(a, o) {
    const ac = a.rig, W = this.w, T = W.sim.time; if (!ac || a.dead) return null; W.a.bchars?.now(ac); this.report(o.kind === 'prop' ? 'hazard' : 'fight', a.x, a.z, 0.6, 35, 12, o.by); const nx = Math.sin(o.yaw), nz = Math.cos(o.yaw);
    ac.hp -= o.dmg; const dead = ac.hp <= 0; if (dead) { ac.hp = 0; a.dead = true; if (!o.by) this.stats.kills = (this.stats.kills || 0) + 1; this.report('kill', a.x, a.z, 1, 30, 20, o.by); }
    a.panic = Math.max(a.panic || 0, T + 12 + Math.random() * 6); a.hitAt = T; this.stats.knockdowns += o.fell >= 1 || dead ? 1 : 0; if (o.fell >= 1 || dead) W.life?.daily?.errands?.dropped(a);
    const result=W.a.hitphys.hit(ac, { from: { x: ac.pos.x - nx * 2, z: ac.pos.z - nz * 2 }, dir: { x: nx, z: nz }, impulse: o.bullet ? 88 + o.push * 24 : o.push * 45 + o.dmg * 6, soft:!!o.soft, kind: o.kind || 'fist', knock: dead || Math.random() < o.fell, lethal: dead, zone: o.zone, point: o.at && this.v3(o.at) }); if (o.down && !dead) ac.downFor = o.down;
    if(o.kind==='prop'&&result==='knock-scripted')ac.startDown({x:nx,z:nz},o.push,dead);
    // The collision arrives after the rig render pass. Transfer ownership now
    // and mark the sim proxy as down, so the same-frame clearance pass cannot
    // push it away from its articulated falling body.
    if(o.kind==='prop'&&(ac.fall||ac.state==='down'||ac.state==='dead')){
      a.downAt=T;a.down=dead?Infinity:T+(o.down||1.6);a.fallDir=Math.cos(o.yaw-a.yaw)>0?-1:1;
      ac.plain=false;ac.root.visible=true;if(ac.fall)ac.render(1,0);
    }
  }
  hurt(a, o) {
    if (a.rig) { this.rigHit(a, { ...o, kind: o.bullet ? 'bullet' : 'fist' }); return; }
    this.report('fight', a.x, a.z, 0.6, 35, 12, o.by);
    const S = this.w.sim, T = S.time; if (a.dead) return; a.hp = (a.hp ?? 100) - o.dmg;
    const nx = Math.sin(o.yaw), nz = Math.cos(o.yaw); a.vx = (a.vx || 0) + nx * o.push; a.vz = (a.vz || 0) + nz * o.push; a.hitAt = T;
    a.panic = Math.max(a.panic || 0, T + 12 + Math.random() * 6);
    if (a.hp <= 0) { a.hp = 0; a.dead = true; this.fall(a, o.yaw, 1e9); if (!o.by) this.stats.kills = (this.stats.kills || 0) + 1; this.report('kill', a.x, a.z, 1, 30, 20, o.by); return; }
    const weak = a.hp < 30 ? 0.35 : 0;                                    // badly hurt people go down easier
    if (a.down > T) { a.down = Math.max(a.down, T + 2.5 + Math.random() * 2); return; }   // already on the ground: the blow keeps them there a little longer
    if (Math.random() < Math.min(1, o.fell + weak)) { this.fall(a, o.yaw, o.down || 3.5 + Math.random() * 3 + (o.crit ? 1.5 : 0)); }
    else { a.stopT = T + 0.6; a.yaw = Math.atan2(-nx, -nz); }                 // staggers, turns to face you
  }
  fall(a, fromYaw, secs) { const T = this.w.sim.time; a.downAt = T; a.down = T + secs; a.fallDir = Math.cos(fromYaw - a.yaw) > 0 ? -1 : 1; this.stats.knockdowns++; this.w.life?.daily?.errands?.dropped(a); }
  /* a bullet in a body: the vital places end it, anywhere else is an injury they carry with them (vitals.js) */
  shotPed(a, zone, yaw, base = 20, h = null) {
    const W = this.w, T = W.sim.time; if (a.dead) { if (a.rig?.fall && h) W.a.hitphys.hit(a.rig, { from: null, dir: { x: Math.sin(yaw), z: Math.cos(yaw) }, impulse: 30 + base * 1.5, point: this.v3(h.at), zone, kind: 'bullet', knock: true, lethal: true }); return null; }
    const v = verdict(zone, base, { hurt: a.injured, vest: a.vest || 0 }); if (!v) return null; if (v.vest !== undefined) a.vest = v.vest; if (v.how && v.how !== 'arm' || !a.injured) a.injured = v.how || a.injured; if (v.drop) a.disarmed = T;
    const hp = a.rig ? a.rig.hp : a.hp ?? 100, end = v.end || v.dmg >= hp; W.aim.struck(end ? 'down' : v.how ? 'hurt' : 'hit'); if (v.how) a.healT = T + 90;
    const o = { bullet: true, dmg: end ? 999 : Math.min(v.dmg, hp - 1), push: Math.min(8, 1.2 + base / 14), fell: end || Math.random() < v.fell ? 1 : 0, crit: end, yaw, zone, at: h?.at, down: v.down };
    this.hurt(a, o); a.rig?.shooter?.rocked(v.vest !== undefined ? .5 : 1); const ch = a.rig?.character, kind = ch?.gunKind; if (v.drop && kind && !end) { ch.setGun(null); this.lay(kind, a.x, a.z, yaw, 6); } return end ? 'down' : v.how || 'hit';
  }
  v3(p) { return new THREE.Vector3(p[0] - this.w.origin.x, p[1], p[2] - this.w.origin.z); }
  /* bare hands and feet: the strike's own damage and push, scaled for the street. Finishers are the ones that put people down. */
  punched(a, A, yaw) {
    if (typeof A === 'string') A = STRIKES[A];
    const end = A.role === 'finish'; if (a.rig) return this.struck(a, A, yaw, end ? .55 : A.role === 'link' ? .14 : .05); this.hurt(a, { dmg: A.dmg * 1.4, push: A.kb * 1.9, fell: end ? 0.4 : A.role === 'link' ? 0.15 : 0.05, crit: end, yaw });
  }
  panic(x, z, r) { if (this.w.life?.gyms?.bout) return; this.w.wits?.scare(x, z, r); }
  tracer(a, b) {
    const i = this.tn++ % 8, { position, color } = this.tracerGeo.attributes;
    position.setXYZ(i * 2, a.x, a.y, a.z);
    position.setXYZ(i * 2 + 1, b.x, b.y, b.z);
    color.setXYZ(i * 2, 1, .82, .48);
    color.setXYZ(i * 2 + 1, .32, .19, .08);
    position.needsUpdate = color.needsUpdate = this.tracers.visible = true;
    this.tracerLife[i] = .06;
  }
  spark(x, y, z, col) {
    const c = this.sparkColor.setHex(col), { position, color } = this.sparks.geometry.attributes;
    for (let k = 0; k < 10; k++) {
      const i = this.sn++ % 96;
      this.sv.set([(Math.random() - .5) * 5, Math.random() * 4, (Math.random() - .5) * 5], i * 3);
      position.setXYZ(i, x, y, z);
      color.setXYZW(i, c.r, c.g, c.b, 1);
      this.sl[i] = .18 + Math.random() * .17;
    }
    position.needsUpdate = color.needsUpdate = this.sparks.visible = true;
  }
  stepEffects(dt) {
    if (!this.tracers.visible && !this.sparks.visible) return;
    let lines = false, points = false;
    const { position, color } = this.sparks.geometry.attributes;
    for (let i = 0; i < 8; i++) if (this.tracerLife[i] > 0) {
      if ((this.tracerLife[i] -= dt) > 0) { lines = true; continue; }
      const p = this.tracerGeo.attributes.position;
      p.setXYZ(i * 2, 0, -9999, 0);
      p.setXYZ(i * 2 + 1, 0, -9999, 0);
      p.needsUpdate = true;
    }
    for (let i = 0; i < 96; i++) if (this.sl[i] > 0) {
      this.sl[i] -= dt;
      color.setW(i, Math.max(0, Math.min(1, this.sl[i] * 6)));
      if (this.sl[i] <= 0) continue;
      points = true;
      const j = i * 3;
      position.setXYZ(i, position.getX(i) + this.sv[j] * dt,
        position.getY(i) + (this.sv[j + 1] - 7 * dt) * dt, position.getZ(i) + this.sv[j + 2] * dt);
      this.sv[j + 1] -= 14 * dt;
    }
    if (points) position.needsUpdate = color.needsUpdate = true;
    this.sparks.visible = points;
    this.tracers.visible = lines;
  }
  update(dt) {
    const W = this.w; this.confirm=Math.max(0,(this.confirm||0)-dt); this.arsenal.step(dt); this.comboT = Math.max(0, this.comboT - dt); if (!this.comboT) this.streak = 0; this.stance = Math.max(0, this.stance - dt); this.recoil = Math.max(0, this.recoil - dt * 6);
    this.down.update(dt); this.listen(); this.stop = Math.max(0, (this.stop || 0) - dt); const slow = this.stop > 0 ? .06 : 1; if (this.reel > 0) { this.reel -= dt; this.reelT += dt * slow; }   // the moment of contact: everything in the blow holds still for a few hundredths
    { const P = W.a.player, g = this.guarding(); if (g) this.stance = Math.max(this.stance, .6); P?.setBlock?.(g); if (g && !(this.lock && !this.lock.dead && Math.hypot(this.lock.x - W.walker.x, this.lock.z - W.walker.z) < 5)) this.lock = this.target(5, .1, this.camYaw()); }
    if (this.roll) { const R = this.roll, p = W.walker; R.t += dt; const v = 7.2 * Math.max(0, 1 - R.t / .55), r = this.room(p.x + R.x * v * dt, p.z + R.z * v * dt); p.x = r.x; p.z = r.z; if (R.t >= .5) this.roll = null; }
    const D = this.weapon !== 'fists' && this.def(this.weapon); if (D && D.auto && this.canAttack() && this.held) this.fire();
    for (const k of this.pickups.slice()) { k.t += dt; const gx = k.x - W.origin.x, gz = k.z - W.origin.z; k.g.position.set(gx, (W.home?.visit ? W.groundAt(k.x, k.z) : W.heightAt(k.x, k.z)) + 0.55 + Math.sin(k.t * 2.4) * 0.06, gz); k.g.rotation.y = k.spin + k.t * 1.2; if (Math.hypot(W.walker.x - k.x, W.walker.z - k.z) < 1.4) this.pickUp(k); }
    if (this.flash.intensity > 0) this.flash.intensity = Math.max(0, this.flash.intensity - dt * 90);
    if (this.act) {
      const A = this.move; this.actT += dt * slow;
      if (this.lock && !this.hitDone) { const p = W.walker, dx = this.lock.x - p.x, dz = this.lock.z - p.z, d = Math.hypot(dx, dz); if (d < 4) p.yaw += Math.atan2(Math.sin(Math.atan2(dx, dz) - p.yaw), Math.cos(Math.atan2(dx, dz) - p.yaw)) * Math.min(1, dt * 16); const near = Math.max(.78, A.reach * .72); if (d > near) { const step = Math.min(d - near, Math.max(A.lunge, (d - near) / Math.max(.05, A.hit[0] - this.actT)) * dt, 8.5 * dt); const r = this.room(p.x + dx / d * step, p.z + dz / d * step); p.x = r.x; p.z = r.z; } }
      if (!this.hitDone && this.actT >= A.hit[0]) { this.hitDone = true; W.smash?.hit(Math.min(1.7, .7 + A.trauma * 2)); const p = W.walker, tg = this.target(A.reach + 0.6, 0.35, p.yaw);
        if (!tg) this.streak = 0;
        if (tg) { const r = this.punched(tg, A, p.yaw), miss = r === 'dodge' || r === 'ignore', guard = r === 'block' || r === 'parry'; if (!miss && !guard) {
            this.stats.hits++;
            this.streak = (this.streak || 0) + 1;
            this.comboT = .95;
          } else this.streak = 0;
           this.stop = miss ? 0 : guard ? .04 : (A.hs || .05) * (r === 'knock' ? 1.6 : 1.1); W.a.fx?.play?.(miss ? 'swing' : r === 'block' ? 'block' : r === 'parry' ? 'parry' : A.snd || 'punch', miss ? .5 : 1);   /* only a blow that lands looks and sounds like one */
          const ox = W.origin.x, oz = W.origin.z; if (!miss) { this.spark(tg.x - ox, (tg.rig?.rpos?.y ?? tg.rig?.pos?.y ?? W.actorFloor(tg.x, tg.z, tg)) + 1.4, tg.z - oz, 0xfff0d0); W.a.camera.userData.shake = (W.a.camera.userData.shake || 0) + A.trauma * (guard ? .5 : 1); } this.panic(p.x, p.z, 20); } }
      if (this.queuedStrike && this.actT >= A.cancel) this.punch();
      else if (this.actT >= A.dur) { this.act = null; this.queuedStrike = false; }

    }
    this.stepEffects(dt);
    const sh = W.a.camera.userData.shake || 0; if (sh > 0.001) { const c = W.a.camera; c.position.x += (Math.random() - 0.5) * sh * 0.4; c.position.y += (Math.random() - 0.5) * sh * 0.4; c.userData.shake = sh * Math.exp(-9 * dt); }
  }
  /* the character state: a plain speed number when idle (the old call), otherwise the action / stance / aim state */
  charState(w) {
    const world=this.w;
    const ground=world.home||world.summit?.cable?null:(x,z)=>{
      x+=world.origin.x;z+=world.origin.z;
      const y=world.pavement(x,z,world.groundAt(x,z,w.y)); return world.home?y:Math.max(y,world.topAt(x,z,w.y));
    }, up=w.climbing?.(), hands=this.hands(w,up), lean={leanR:w.leanR||0,leanF:w.leanF||0,landT:w.landT||0};
    if (up) return { speed:0, vf:0, vs:0, onGround:false, vy:0, depth:0, stance:0, act:up.act, actT:up.t, actHold:true, blocking:false, prof:'player', ...lean, hands };
    const lk=world.law?.theft?.pose(); if (lk) return { depth:0, prof:'player', actHold:false, blocking:false, ...lean, ground, ...lk };
    const gy=world.life?.gyms?.pose(); if (gy) return { depth:0, prof:'player', actHold:false, blocking:false, ...lean, leanR:0, leanF:0, ground, ...gy };
    const own=this.roll?{act:'dodge',actT:this.roll.t}:this.reel>0?{act:this.reelAct,actT:this.reelT}:null; if (own) return { speed:w.speed, vf:0, vs:0, streetWalk:true, ground, onGround:w.onGround, vy:w.vy||0, depth:0, ...lean, prof:'player', stance:1, ...own, actHold:false, blocking:false };
    const yaw=w.yaw, vf=w.vx*Math.sin(yaw)+w.vz*Math.cos(yaw),vs=w.vx*Math.cos(yaw)-w.vz*Math.sin(yaw);
    if (!this.act && !this.stance && this.weapon === 'fists') {
      return {speed:w.speed,vf,vs,streetWalk:true,depth:0,...lean,hands,look:this.w.bumps.look,prof:'player',stance:0,actT:0,onGround:w.onGround,vy:w.vy,swim:w.swim||0,dive:w.dive||0,
        ground};
    }
    return { speed: w.speed, vf, vs, streetWalk:true, ground, onGround: w.onGround, vy: w.vy || 0, depth: 0, ...lean, prof: 'player', stance: this.weapon === 'fists' && this.stance > 0 ? 1 : 0, act: this.act, actT: this.actT / (this.act && this.move.tempo || 1), actHold: false, blocking: this.guarding(), hands: this.fistAt(w),
      weaponPose: this.weaponPose(w) };
  }
  /* a gun in the hand is always held: up along the sights while you aim or have just fired, low and ready across the body the rest of the time (src/core/weaponpose.js) */
  // In tight quarters Core hides the whole character. Keep the equipped model,
  // its attachments and moving parts in view without reparenting the hand rig.
  closeView(camera) {
    const w = this.w, ch = w.a.character, rig = ch.gunRig;
    if (this.closeGun) this.closeGun.visible = false;
    if (ch.root.visible || !rig || !this.gunOut || !this.canAttack() || w.ko.down || w.shell.tv.seated) return;
    if (this.closeSource !== rig) {
      this.closeGun?.removeFromParent();
      this.closeSource = rig;
      this.closeGun = rig.group.clone();
      this.closeParts = [];
      const originals = [];
      rig.group.traverse(n => originals.push(n));
      this.closeGun.traverse(n => {
        n.castShadow = false;
        this.closeParts.push([originals[this.closeParts.length], n]);
      });
      this.fx.add(this.closeGun);
    }
    for (const [src, dst] of this.closeParts) {
      dst.position.copy(src.position);
      dst.quaternion.copy(src.quaternion);
      dst.visible = src.visible;
    }
    const g = this.closeGun, m = this.arsenal.reloading ? motion(this.take || 0, this.arsenal.reloadProgress) : null;
    const aim = this.aiming && !m;
    g.visible = true;
    g.scale.setScalar(rig.len > .6 ? .72 : .86);
    g.position.set(aim ? .025 : .13, (aim ? -.095 : -.155) + (m?.lift || 0),
      -.36 - (m?.reach || 0) + .035 * this.recoil).applyQuaternion(camera.quaternion).add(camera.position);
    g.rotation.set((m?.pitch || 0) + this.recoil * .09, .05, m ? -.46 * Math.sin(Math.PI * this.arsenal.reloadProgress) - m.roll : 0);
    g.quaternion.premultiply(camera.quaternion);
  }
  weaponPose(w) {
    if (TOOLS.has(this.weapon) || this.act || w.swimming) return null; const re = this.arsenal.reloading;
    const rs = re ? reloadSample(SPECS[this.weapon]?.style || 'mag', this.arsenal.reloadProgress, { need: Math.max(1, Math.min(this.def(this.weapon).mag - this.arsenal.state.mag, this.arsenal.state.reserve)) }) : null;
    const move = re ? motion(this.take || 0, this.arsenal.reloadProgress) : null;
    animateParts(this.w.a.character?.gunRig?.parts, rs, this.recoil);
    if (re && this.arsenal.reloadProgress > [.15,.57,.85][this.reloadBeat]) {
      this.w.a.fx?.play?.('click', this.reloadBeat === 1 ? .65 : .32);
      this.reloadBeat++;
    }
    if (!re && !this.aiming && !(this.w.sim.time - (this.shotT ?? -9) < .9)) return { mode: w.speed > 3.2 ? 'run' : 'ready', recoil: 0, reload: 0 };
    return { mode: this.recoil > .2 ? 'fire' : re ? 'reload' : 'aim', direction: this.w.a.camera.getWorldDirection(this.poseDir ||= new THREE.Vector3()), recoil: this.recoil, reload: rs ? rs.tilt * (this.aiming ? .35 : 1) : 0, move, support: rs ? rs.anchor : null };
  }
  /* which way to face: at what you aim at, or at the person you are fighting. null: the way you walk. */
  facing() { const p = this.w.walker; if (this.roll) return Math.atan2(this.roll.x, this.roll.z); if (this.weapon === 'ball') return p.yaw; if (this.weapon !== 'fists' && this.aiming) { const n = this.weapon === 'spray' && this.w.graffiti.near; return n && n.far > .5 ? Math.atan2(n.x - p.x, n.z - p.z) : this.camYaw(); } const t = this.lock; if (this.weapon === 'fists' && this.stance > 0 && t && !t.dead && !t.gone && Math.hypot(t.x - p.x, t.z - p.z) < 5 && !p.running) return Math.atan2(t.x - p.x, t.z - p.z); return null; }
  /* hands on the edge you climb, or up against the wall you ran into, in scene metres */
  hands(w, up) { const carry = !up && this.w.life?.haul?.hands(); if (carry) return carry; const ox = this.w.origin.x, oz = this.w.origin.z, f = q => q && { x: q.x - ox, y: q.y, z: q.z - oz }, h = up ? up.hands : this.w.bumps.hands(); return h && h.w > .002 ? { w: h.w, R: f(h.R), L: f(h.L) } : null; }
  hud() { if (this.weapon === 'fists') return this.down.open > 0 ? 'Counter ready' : this.streak > 1 ? this.streak + ' hits' : 'Fists'; if (this.weapon === 'spray') return this.w.graffiti.say(); if (this.weapon === 'ball') return this.w.ball.say(); const s = this.arsenal.state, n = this.def(this.weapon).name; return s ? `${n} ${s.mag}/${s.reserve}${this.arsenal.reloading ? ' · reloading' : ''}` : n; }
  holster() { this.w.aim?.clearLatch?.(); if (this.weapon !== 'fists') { this.weapon = 'fists'; this.arsenal.equip(null); const ch = this.w.a?.character; if (ch && ch.setGun) ch.setGun(null); } this.act = null; this.aiming = false; this.held = false; for (const k of [...this.pickups]) this.lift(k); }
}
