import {releaseSeatAnchor} from './soma/seat-anchor.js';
import {playerMovement,authoredMovement} from './movement-profile.js';
import { ride } from './soma/board.js';
import { clearPhysicalFall, renderPhysicalFall, tickPhysicalFall } from './soma/fall.js';
// Actor: one body for the player and every fighter. Movement uses constant-acceleration toward a target velocity (not exponential lerps),
// coyote time + jump buffering + variable jump height, lean into turns, and a data-driven combat state machine
// (free / attack / hit / down / getup / dodge / dead). Everything runs on the fixed 60 Hz step; render() interpolates.
import * as THREE from 'three';
import { HANDLING } from './handling.js';
import { CharacterMotion } from './charmotion.js';
import { Character } from './character.js';
import { clamp } from './util.js';
import { TUNE } from './tune.js';
import { STRIKES, MAX_CHAIN, choose, vary } from './moves.js';
import { gaitSpeed,blankWalker,walkAcceleration,contactTravel } from './locomotion.js';
import { stream } from './rng.js';
const RND = stream('core/actor');

/* how long it takes to get off the ground, and how much slower than the written pose that is */
const GETUP = 1.25, RISE = .75 / GETUP;
const fin = v => Number.isFinite(v), safeDir = (d, yaw) => { const x = d && +d.x, z = d && +d.z, l = Math.hypot(x, z); return fin(l) && l > 1e-6 ? { x: x / l, z: z / l } : { x: -Math.sin(yaw || 0), z: -Math.cos(yaw || 0) }; };
const TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU), sstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

export const ATTACKS = STRIKES;   // every strike and its timings live in moves.js; the Tune panel edits the same records

export class Actor {
  constructor(app, o) {
    this.app = app; this.kind = o.kind || 'brawler'; this.name = o.name || this.kind; this.isPlayer = !!o.player; this.team = o.player ? 'p' : 'e'; this.scale = o.scale || 1;
    this.pos = new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0); this.prev = this.pos.clone(); this.vel = new THREE.Vector3(); this.yaw = o.yaw || 0; this.prevYaw = this.yaw;
    this.onGround = true; this.wasGround = true; this.depth = 0; this.swim = 0; this.swimming = false; this.speed = 0; this.vf = 0; this.vs = 0;
    this.maxHp = o.hp || 100; this.hp = this.maxHp; this.power = o.power || 1; this.speedMul = o.speedMul || 1; this.armor = !!o.armor; this.dummy = !!o.dummy;
    this.cm = new CharacterMotion(this, { seed: o && o.motionSeed });   // traversal and contacts: mantle, roll, jump ceiling, prop/vehicle reactions (charmotion.js)
    this.state = 'free'; this.stateT = 0; this.act = null; this.actT = 0; this.atk = null; this.atkName = null; this.atkT = 0; this.hitSet = new Set(); this.queued = null; this.queuedT = 0;
    this.lastAtk = null; this.lastEnd = -9; this.chain = 0; this.lastMoves = []; this.low = 0; this.airT = 0; this.sprintT = 0; this.lastDodge = -9; this.comboN = 0; this.comboT = 0; this.blocking = false; this.wantBlock = false; this.blockT = 0; this.flinchT = 0; this.inv = 0; this.freeze = 0;
    this.leanF = 0; this.leanR = 0; this.landT = 0; this.coyote = 0; this.jumpBuf = 0; this.jumpHeld = false; this.combatT = 0; this.stance = 0; this.hurtT = 0; this.deadT = 0; this.downDur = 1; this.hitAnim = 'hitF';
    this.intent = { mx: 0, mz: 0, run: false, analog: false }; this.target = null; this.faceTarget = false; this.aimYaw = 0; this.aimDist = 0; this.dodgeDir = new THREE.Vector3(); this.brain = null; this.lastYawStep = this.yaw;
    this.character = new Character(app.shared, { ...o.palette, scale: this.scale }); this.root = this.character.root; this.root.rotation.order = 'YXZ'; app.scene.add(this.root);
    this.character.onStep = (side, sp) => this.footstep(side, sp);
    this.decks = []; this.circles = []; this.rpos = this.pos.clone(); this.ryaw = this.yaw; this.id = 'a' + (Actor.n = (Actor.n || 0) + 1);
  }
  get alive() { return this.state !== 'dead'; }
  // compatibility with the old Player: decks (walkable plank rectangles) and circles (solid posts) are only used when Rapier is not ready
  groundAt(x, z) { const vg = this.app.voxelGround; let g = vg && vg.active ? vg.service.heightAt(x, z) : this.app.terrain.hAt(x, z); for (const d of this.decks) if (Math.abs(x - d.x) < d.hx && Math.abs(z - d.z) < d.hz && this.pos.y > d.y - 0.9) g = Math.max(g, d.y); return g; }
  footstep(side, sp) {
    const a = this.app, x = this.pos.x + Math.cos(this.yaw) * 0.12 * -side, z = this.pos.z - Math.sin(this.yaw) * 0.12 * -side;
    // shared surface mask: asphalt, paving, slabs and building footprints are not sand, and anything standing well above the terrain is on a built floor, stair or roof
    const gy = a.ground.heightAt(x, z), hard = !!a.surface && !(a.geo && a.geo.active) && (this.pos.y - gy > 0.9 || !a.surface().vegetationOk(x, z, gy));
    if (!hard && this.depth < 0.15 && this.pos.y < 2.4 && this.pos.y > a.water.level + 0.02) a.terrain.stamp(x, z, 0.16 * this.scale, 0.9);
    if (a.sandw && !hard) a.sandw.foot(x, z, this.ryaw ?? this.yaw ?? 0, this.scale || 1, sp);
    if (a.stepFx) a.stepFx(this, x, z, sp);
    // city streets are hard: asphalt and paving always sound hard and kick up no sand (the granular sand system stays out of city worlds)
    if (a.fx && (this.isPlayer || a.player && Math.hypot(this.pos.x - a.player.pos.x, this.pos.z - a.player.pos.z) < 30)) a.fx.play(hard ? 'stepHard' : a.ground.materialAt(this.pos.x, this.pos.z) === 'sand' ? 'stepSand' : 'step', (this.isPlayer ? 0.7 : 0.5) * Math.min(1.3, 0.5 + sp * 0.12), this.isPlayer ? null : this.pos);
    if (!hard && sp > 4.2 && this.depth < 0.2) a.fx.dustPuff(x, this.pos.y, z, 1, 0.35, [0.78, 0.66, 0.5], 0.8);
    if (this.depth > 0.2 && sp > 1) a.water.splash(x, z, 0.35 * this.scale);
  }
  // ----- commands -----
  setBlock(b) { const nb = b && (this.state === 'free'); if (nb && !this.blocking) this.blockT = 0; this.blocking = nb; }
  tryJump(edge, held) { if (edge) this.jumpBuf = playerMovement(this).jbuf; this.jumpHeld = held; }
  pickTarget(maxD = 4, cone = 1.15) {
    if (this.lock && this.lock.alive) return this.lock; let best = null, bs = 1e9; const f = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const mv = this.intent.mx * this.intent.mx + this.intent.mz * this.intent.mz > 0.05 ? [this.intent.mx, this.intent.mz] : f, ml = Math.hypot(mv[0], mv[1]) || 1;
    for (const t of this.app.combat.actors) { if (t === this || t.team === this.team || !t.alive) continue; const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz); if (d > maxD || d < 0.01) continue;
      const ang = Math.acos(clamp((dx * mv[0] + dz * mv[1]) / (d * ml), -1, 1)); if (ang > cone) continue; const s = d + ang * 1.5; if (s < bs) { bs = s; best = t; } }
    return best;
  }
  tryAttack(kind) {   // kind 'p' punch | 'k' kick
    if (!this.alive || this.state === 'down' || this.state === 'hit' || this.state === 'getup') return false;
    if (this.state === 'attack') { this.queued = kind; this.queuedT = Math.max(.4, this.atk.cancel - this.atkT + .05); return true; }
    if (this.state === 'dodge') { this.queued = kind; this.queuedT = .56 - this.stateT; return true; }
    if (this.state === 'slide' || this.state === 'mantle' || this.state === 'roll') return false;
    if (!this.onGround) { if (kind !== 'k') return false; this.startAttack('airkick'); return true; }
    const going = this.app.combat.t - this.lastEnd < 0.2 && this.chain < MAX_CHAIN && this.chain > 0; if (!going) this.chain = 0;
    this.startAttack(this.pickStrike(kind)); return true;
  }
  // the strike that fits: moves.js weighs range, speed, guard and what came before; `cm.dice` is this fighter's own seeded generator, so replays repeat and fighters differ
  pickStrike(kind) {
    const floor = this.app.combat.floorTarget ? this.app.combat.floorTarget(this) : null, tg = this.faceTarget && this.target && this.target.alive ? this.target : this.pickTarget(3.9, 1.2), dist = tg ? Math.hypot(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z) - 0.38 * (tg.scale - 1) : 1.6;
    return choose(kind, { dist, speed: this.isPlayer || this.intent.run ? this.vf : 0, guard: !!(tg && tg.blocking), low: !!(tg && tg.hp < tg.maxHp * 0.3), floor: !!floor && (!tg || tg === floor || dist > 2), chain: this.chain, last: this.lastMoves }, this.cm.dice);
  }
  startAttack(name) {
    const run = this.vf; this.state = 'attack'; this.atk = vary(name, { approach: run, plant: this.character.plantNow ? this.character.plantNow() : Math.sin(this.character.ph || 0), tired: this.maxHp > 0 ? clamp(0.35 - this.hp / this.maxHp, 0, 0.35) * 2 : 0, chain: this.chain }, this.cm.dice); const d = this.atk; this.atkName = name; this.atkT = 0; this.stateT = 0; this.hitSet.clear(); this.queued = null; this.blocking = false; this.combatT = 4;
    this.chain++; this.lastMoves.push(name); if (this.lastMoves.length > 5) this.lastMoves.shift(); this.character.style = d.style;
    if (d.hop && this.onGround) { this.vel.y = d.hop; this.onGround = false; this.coyote = 0; }
    const tg = d.floor && this.app.combat.floorTarget(this) || (this.faceTarget && this.target && this.target.alive ? this.target : this.pickTarget(3.9, 1.2));
    if (tg) { this.aimYaw = Math.atan2(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z); this.aimDist = Math.hypot(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z); }
    else if (this.intent.mx * this.intent.mx + this.intent.mz * this.intent.mz > 0.05) { this.aimYaw = Math.atan2(this.intent.mx, this.intent.mz); this.aimDist = 99; } else { this.aimYaw = this.yaw; this.aimDist = 99; }
    // aim the limb at the height that is really there: a taller or shorter opponent, a step up, a crouch
    d.style.pitch = tg && !d.floor ? clamp(((tg.pos.y + (d.zone === 'head' ? 1.5 : 1.05) * tg.scale) - (this.pos.y + (d.zone === 'head' ? 1.5 : 1.05) * this.scale)) / Math.max(0.6, this.aimDist), -0.45, 0.45) : 0;
    // Sample once at commitment so the arm never jitters while extending.
    this.character.reach = Math.max(-1, Math.min(1, (this.aimDist - 1.1) * 2));
    this.character.plant = Math.sin(this.character.ph || 0);
    this.app.fx.play('whoosh', this.isPlayer ? 1 : 0.5);
  }
  tryDodge(dx, dz) {
    if (!this.alive || !(this.state === 'free' || (this.state === 'attack' && this.atkT > this.atk.dur * 0.7) || (this.state === 'dodge' && false))) return false;
    if (this.state === 'free' && this.intent.run && this.cm.tryRoll(Math.hypot(dx, dz) > 0.1 ? { x: dx, z: dz } : { x: Math.sin(this.yaw), z: Math.cos(this.yaw) })) { this.app.fx.play('whoosh', this.isPlayer ? 1 : 0.5); return true; }   // dodge while running = roll
    if (this.app.combat.t - this.lastDodge < 0.45) return false; this.lastDodge = this.app.combat.t;
    let l = Math.hypot(dx, dz); if (l < 0.1) { dx = -Math.sin(this.yaw); dz = -Math.cos(this.yaw); l = 1; } this.dodgeDir.set(dx / l, 0, dz / l);
    this.state = 'dodge'; this.stateT = 0; this.inv = 0.3; this.blocking = false; this.queued = null; this.yaw = Math.atan2(this.dodgeDir.x, this.dodgeDir.z); this.combatT = 3; this.app.fx.play('whoosh', 0.7); this.app.fx.dustPuff(this.pos.x, this.pos.y, this.pos.z, 4, 0.7); return true;
  }
  // sprint + crouch (or dodge at a sprint): drop and slide, under a beam, into someone's legs, or on into a jump
  trySlide() { const x = this.vel.x, z = this.vel.z; return this.cm.trySlide({ x, z }); }
  setLow(on) { if (!!on === !!this.isLow) return; this.isLow = !!on; this.app.phys.setActorLow && this.app.phys.setActorLow(this, this.isLow); }
  // ----- being hit -----
  receiveHit(from, atk, dir, extra = {}) {
    dir = safeDir(dir, this.yaw); if (!fin(atk.kb)) atk = { ...atk, kb: 2 };   // a NaN or zero direction used to poison the pose smoother and leave the character invisible for good
    if (!this.alive || this.inv > 0) return 'ignore';
    if (this.state === 'dodge' && this.stateT < 0.32) return 'dodge'; if (this.state === 'slide' && atk.zone === 'head') return 'dodge';   // sliding goes under a head shot
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)], frontal = -(dir.x * f[0] + dir.z * f[1]) > 0.25, A = this.app, dmgBase = (atk.dmg || 5) * (from && from.power || 1) * (from && from.isPlayer ? TUNE.dmg : TUNE.foeDmg) * (this.isPlayer && TUNE.god ? 0 : 1);
    if (this.blocking && this.state === 'free' && frontal && !extra.unblockable) {
      if (this.blockT < 0.17 && from && from.state === 'attack') { if (from.stun) from.stun(0.6); return 'parry'; }
      this.hp -= dmgBase * 0.1; this.vel.x += dir.x * atk.kb * TUNE.kb * 0.4; this.vel.z += dir.z * atk.kb * TUNE.kb * 0.4; this.flinchT = 0.2; this.freeze = (atk.hs || 0.05) * TUNE.hitstop * 0.8; this.hurtT = 1.5; this.combatT = 4; this.checkDeath(dir); return 'block';
    }
    this.hp -= dmgBase; if (this.isPlayer) this.app.fx.play('hurt', 0.9); this.hurtT = 2.5; this.combatT = 4; this.flash = 0.7; this.queued = null; this.blocking = false;
    if (this.dummy) this.hp = Math.max(1, this.hp);
    if (!this.dummy && this.fromEntity) {
      const kind = extra.kind || 'melee';
      this.social?.struck?.(from,kind);
      A.events?.emit('actor.struck',{actor:this.id,entity:this.fromEntity,source:from?.id,kind,zone:extra.zone || 'body',damage:dmgBase});
      if (this.hp <= 0) A.events?.emit('actor.defeated',{actor:this.id,entity:this.fromEntity,source:from?.id,kind});
    }
    const comboKnock = atk.knockCombo && from && from.comboN >= atk.knockCombo, knock = atk.knock || extra.knock || comboKnock || this.hp <= 0;
    const armored = this.armor && !knock && dmgBase < 14 * (from && from.power || 1);
    { const fy = Math.sin(this.yaw), fx = Math.cos(this.yaw); this.character.push(dir.x * fx - dir.z * fy, dir.x * fy + dir.z * fx, clamp(atk.kb * (knock ? 1.4 : armored ? 0.4 : 1), 0, 12) * 0.12, (extra.zone || atk.zone || (/^hand/.test(atk.limb || '') ? 'head' : 'chest')) === 'head' ? 'head' : 'chest'); }
    if (this.state === 'attack' && !armored) this.cancelAttack();
    // the blow as physics: contact point, direction and impulse go to hitphys.js (flinch / stagger / articulated knockdown, bruise or blood mark)
    const hp3 = A.hitphys, ho = hp3 && { from, dir: extra.dir3 || dir, impulse: extra.impulse ?? atk.kb * TUNE.kb * 0.35 * 70 * this.scale ** 3, point: extra.point, zone: extra.zone || atk.zone, limb: atk.limb, kind: extra.kind || (atk.snd === 'kick' || atk.snd === 'heavy' && /foot/.test(atk.limb || '') ? 'kick' : 'fist'), lethal: this.hp <= 0, armored };
    if (knock) {
      const r = hp3 ? hp3.hit(this, { ...ho, knock: true }) : null;
      if (r === 'knock') { A.fx.play(this.hp <= 0 ? 'ko' : 'thud', 0.9); A.fx.dustPuff(this.pos.x, this.pos.y, this.pos.z, 5, 0.9, [0.78, 0.66, 0.5], 1.6); if (this.hp <= 0) { A.combat.onKO(this); if (!from || from.isPlayer || this.isPlayer) A.slowmo(0.28, 0.45); } }
      else this.startDown(dir, atk.kb * TUNE.kb * 1.15, this.hp <= 0);
    }
    else if (!armored) {
      hp3 && hp3.hit(this, { ...ho, soft: true });
      this.state = 'hit'; this.stateT = 0; this.stunT = atk.stun; const d = dir.x * f[0] + dir.z * f[1], l = dir.x * Math.cos(this.yaw) - dir.z * Math.sin(this.yaw);
      const z = extra.zone || atk.zone || 'head'; this.hitAnim = /^leg|^shin/.test(z) ? (z.endsWith('L') ? 'hitLegL' : 'hitLegR') : z === 'belly' && d < .2 ? 'hitBody' : atk.up ? 'hitUp' : Math.abs(l) > .68 ? (l < 0 ? 'hitL' : 'hitR') : d > .45 ? 'hitB' : atk.dmg >= 11 ? 'hitHeavy' : 'hitF'; this.vel.x = dir.x * atk.kb * TUNE.kb; this.vel.z = dir.z * atk.kb * TUNE.kb;
      this.yaw += wrap(Math.atan2(-dir.x, -dir.z) - this.yaw) * 0.35;
    } else { this.vel.x += dir.x * atk.kb * TUNE.kb * 0.25; this.vel.z += dir.z * atk.kb * TUNE.kb * 0.25; this.flinchT = 0.15; }
    this.freeze = (atk.hs || 0.05) * TUNE.hitstop; this.checkDeath(dir); return knock ? 'knock' : armored ? 'armor' : 'hit';
  }
  stun(t) { if (this.state === 'attack') this.cancelAttack(); if (this.alive && this.state !== 'down') { this.state = 'hit'; this.stateT = 0; this.stunT = t; this.hitAnim = 'hitHeavy'; this.freeze = 0.1; } }
  cancelAttack() { this.atk = null; this.queued = null; this.state = 'free'; }
  startDown(dir, kb, ko) {
    dir = safeDir(dir, this.yaw); if (!fin(kb)) kb = 3;
    this.state = ko ? 'dead' : 'down'; this.stateT = 0; this.downDur = 1.05; this.recoveryPose = null; this.deadT = 0; this.blocking = false;
    this.vel.x = dir.x * kb; this.vel.z = dir.z * kb; this.vel.y = 3.2; this.onGround = false; this.yaw = Math.atan2(-dir.x, -dir.z);
    this.app.fx.play(ko ? 'ko' : 'thud', 0.9); this.app.fx.dustPuff(this.pos.x, this.pos.y, this.pos.z, 7, 1.1, [0.78, 0.66, 0.5], 2.2);
    if (ko) { this.app.combat.onKO(this); this.app.slowmo(0.28, 0.45); }
  }
  checkDeath(dir) { if (this.hp <= 0 && this.alive && !this.dummy) { this.hp = 0; this.startDown(dir || { x: 0, z: 1 }, 5, true); } }
  heal(v) { this.hp = Math.min(this.maxHp, this.hp + v); }
  respawn(x, z, yaw = 0, y) { if (this.fall || !this.alive) { clearPhysicalFall(this); this.character.reset(); } this.hp = this.maxHp; this.state = 'free'; this.stateT = 0; this.pos.set(x, y ?? this.app.terrain.hAt(x, z), z); this.prev.copy(this.pos); this.vel.set(0, 0, 0); this.yaw = this.prevYaw = yaw; this.inv = 1.2; this.act = null; this.chain = 0; this.setLow(false); this.cm && this.cm.reset(); this.app.phys.teleport(this); this.flash = 0; }

  // a non-finite position, velocity or yaw (a bad physics result, a zero-length direction) is repaired instead of being carried into the render pose
  repair() { const ok = fin(this.prev.x + this.prev.y + this.prev.z); if (ok) this.pos.copy(this.prev); else this.pos.set(this.app.spawn ? this.app.spawn[0] : 0, 0, this.app.spawn ? this.app.spawn[1] : 0); this.vel.set(0, 0, 0); if (!fin(this.yaw)) this.yaw = fin(this.prevYaw) ? this.prevYaw : 0; this.character.reset(); this.app.phys.teleport && this.app.phys.teleport(this); console.warn('actor ' + this.name + ': non-finite state repaired'); }
  // ----- simulation (fixed step) -----
  step(dt, level) {
    if (!(fin(this.pos.x + this.pos.y + this.pos.z) && fin(this.vel.x + this.vel.y + this.vel.z) && fin(this.yaw))) this.repair();
    this.prev.copy(this.pos); this.prevYaw = this.yaw; const A = this.app, T = A.terrain;
    this.inv = Math.max(0, this.inv - dt); this.flinchT = Math.max(0, this.flinchT - dt); this.hurtT = Math.max(0, this.hurtT - dt); this.combatT = Math.max(0, this.combatT - dt);
    if(this.seatAnchor&&this.state!=='free')releaseSeatAnchor(this);
    if (this.fall) { tickPhysicalFall(this, dt); return; }
    if(this.seatAnchor){this.vel.set(0,0,0);this.speed=this.vf=this.vs=0;this.onGround=true;this.stateT+=dt;return;}
    if (this.freeze > 0) { this.freeze -= dt; return; }
    this.queuedT -= dt; if (this.queuedT <= 0) this.queued = null;
    this.stateT += dt; this.blockT += this.blocking ? dt : 0; if (this.state !== 'attack') this.comboT += dt; if (this.comboT > 1.4) this.comboN = 0;
    if (this.blocking && this.state !== 'free') this.blocking = false;
    // ---- state machine ----
    switch (this.state) {
      case 'attack': {
        const d = this.atk; this.atkT += dt; const t = this.atkT;
        if (t < 0.16) this.yaw += wrap(this.aimYaw - this.yaw) * (1 - Math.exp(-28 * dt));
        if (d.air) { this.vel.y = Math.min(this.vel.y, -1.5 - t * 2); const f = 4.2; this.vel.x += (Math.sin(this.yaw) * f - this.vel.x) * Math.min(1, dt * 10); this.vel.z += (Math.cos(this.yaw) * f - this.vel.z) * Math.min(1, dt * 10); if (this.onGround && t > 0.12) { this.atkT = Math.max(this.atkT, d.hit[1] + 0.01); } }
        else if (d.hop) { if (t < 0.3) { const sp = Math.min(d.lunge, Math.max(2.4, (this.aimDist - 0.7) / 0.32)); this.vel.x = Math.sin(this.yaw) * sp; this.vel.z = Math.cos(this.yaw) * sp; } }
        else if (t < 0.12 && d.lunge > 0 && this.aimDist > d.reach * 0.7) { const sp = Math.min(d.lunge, (this.aimDist - d.reach * 0.6) / 0.1) * (1 - t / 0.12 * 0.35); this.vel.x = Math.sin(this.yaw) * sp; this.vel.z = Math.cos(this.yaw) * sp; }
        if (t >= d.hit[0] && t <= d.hit[1]) A.combat.strike(this);
        if (this.queued && t >= d.cancel && !d.air && !d.hop) { if (this.chain < MAX_CHAIN) { const q = this.queued; this.comboT = 0; this.startAttack(this.pickStrike(q)); break; } this.queued = null; }
        if (t >= d.dur) { this.lastAtk = this.atkName; this.lastEnd = A.combat.t; this.atk = null; this.state = 'free'; }
        break; }
      case 'hit': if (this.stateT >= this.stunT) this.state = 'free'; break;
      case 'down': if (this.stateT >= this.downDur && this.onGround) { this.state = 'getup'; this.stateT = 0; } break;
      case 'getup': if (this.stateT >= GETUP) { this.state = 'free'; this.inv = 0.4; } break;
      case 'dodge': { const k = 1 - this.stateT / 0.5; const sp = TUNE.dodgeSpeed * Math.max(0, k) ** 1.2; this.vel.x = this.dodgeDir.x * sp; this.vel.z = this.dodgeDir.z * sp; if (this.stateT >= 0.5) { this.state = 'free'; if (this.queued) { const q = this.queued; this.queued = null; this.tryAttack(q); } } break; }
      case 'dead': this.deadT += dt; break;
    }
    if (this.cm.step(dt)) { this.speed = 0; this.vf = this.vs = 0; return; }   // a mantle owns the body this step
    // ---- locomotion ----
    const it = this.intent, st = this.state, free = st === 'free', mag = Math.min(1, Math.hypot(it.mx, it.mz)), dirx = mag > 0.01 ? it.mx / Math.hypot(it.mx, it.mz) : 0, dirz = mag > 0.01 ? it.mz / Math.hypot(it.mx, it.mz) : 0;
    this.depth = clamp(level - this.pos.y, 0, 3);
    // swimming: when the water over the bed is deeper than a wading depth, the body floats chest-deep at the surface and strokes through it (hysteresis stops flicker at the edge)
    const bed = level - T.hAt(this.pos.x, this.pos.z);
    this.swimming = (st === 'free' || st === 'attack' || st === 'hit') && this.alive !== false && (this.swimming ? bed > 1.1 : bed > 1.45);
    this.swim += ((this.swimming ? 1 : 0) - this.swim) * Math.min(1, dt * 5);
    const move=playerMovement(this);
    let tgtSpeed = 0;
    if (mag > 0.04) tgtSpeed = gaitSpeed(it, mag, this.isPlayer, move);
    let mul = this.speedMul * (1 - clamp((this.depth - 0.25) / 1.4, 0, 0.62));
    if (this.swimming) { tgtSpeed = mag > 0.04 ? (it.run ? 2.6 : it.walk ? 0.9 : 1.6) : 0; mul = this.speedMul; }   // breaststroke 1.6, crawl 2.6, tread 0.9 m/s
    const under = this.low > 0.3 && this.onGround && !this.cm.canStand();   // something overhead: stay down until there is room
    this.crouching = (!!it.crouch || under) && free && this.onGround && !this.swimming && !this.blocking; this.setLow(this.crouching || st === 'slide');
    this.airT = this.onGround ? 0 : this.airT + dt; if (this.crouching) { mul *= 0.5; tgtSpeed = Math.min(tgtSpeed, 1.4); }
    if (this.blocking) mul *= 0.45; if (this.stance > 0.5 && free) mul *= (this.isPlayer ? 0.78 : 1); if (st === 'attack') mul *= 0.12;
    const canMove = free || st === 'attack', embodied=blankWalker(this);
    const wx = canMove ? dirx * tgtSpeed * mul : 0, wz = canMove ? dirz * tgtSpeed * mul : 0;
    const riding = this.board && free && !this.swimming && !this.frozen;
    const boardYaw = riding ? ride(this,dt,it.mx,it.mz,it.run,it.crouch || this.blocking) : null;
    if (!riding && (st === 'free' || st === 'attack' || st === 'hit' || st === 'down' || st === 'getup' || st === 'dead')) {
      const ax = wx - this.vel.x, az = wz - this.vel.z, al = Math.hypot(ax, az);
      const rev = (this.vel.x * wx + this.vel.z * wz) < 0 ? 1.5 : 1;
      // weight: the push fades as the body nears sprint speed, so a start snaps off the line and a sprint builds, and a sprint takes a couple of steps to stop
      const heft = 1 - 0.42 * clamp(Math.hypot(this.vel.x, this.vel.z) / move.run, 0, 1);
      let acc = this.onGround ? ((mag > 0.04 && canMove) ? move.accel : move.decel) * rev * (this.stance > 0.5 ? 1 : heft) : move.airAccel;
      if(embodied&&this.onGround)acc=walkAcceleration(mag>.04?move.accel:move.decel,mag>.04,Math.hypot(this.vel.x,this.vel.z),move.run,rev>1);
      if (st === 'hit' || st === 'down' || st === 'dead') acc = this.onGround ? 11 : 1.5;   // slide: knockback carries
      if (st === 'attack' && (this.atkT < 0.12 || this.atk && this.atk.hop && !this.onGround)) acc = 0;
      if (!this.onGround && this.vel.y < -8) acc *= 0.35;   // falling fast: little steering left
      const m = Math.min(al, acc * dt); if (al > 1e-5) { this.vel.x += ax / al * m; this.vel.z += az / al * m; }
    }
    // deep water / world edge limits
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt, gN = T.hAt(nx, nz), g = T.hAt(this.pos.x, this.pos.z);
    if (!this.swimming && this.pos.y < level + 0.4 && level - gN > 1.9 && level - gN > level - g || this.swimming && level - gN > 9 && level - gN > level - g) { this.vel.x *= 0.05; this.vel.z *= 0.05; }
    const edge = A.geo && A.geo.active ? Infinity : A.level ? 496 : 124;   // the streamed world has no edge
    if (Math.abs(nx) > edge || Math.abs(nz) > edge) { this.vel.x = this.vel.z = 0; }
    // jump: coyote + buffer + variable height
    this.coyote = this.onGround ? move.coyote : this.coyote - dt; this.jumpBuf -= dt;
    if (this.jumpBuf > 0 && st === 'slide' && this.onGround && this.cm.canStand()) { this.cm.endSlide(); this.vel.x *= 1.06; this.vel.z *= 1.06; this.vel.y = this.cm.jumpSpeed(move.jump * 0.96,authoredMovement(this)?.gUp); this.onGround = false; this.coyote = 0; this.jumpBuf = 0; A.fx.play('jump', 0.7); }   // slide into a jump keeps the speed
    if (this.isPlayer && free && mag > 0.3 && !this.swimming && !this.crouching && !this.board && this.cm.autoTraverse({ x: dirx, z: dirz })) return;   // run at a low wall: over it. Jump at a high one: catch the edge
    if (this.jumpBuf > 0 && free && mag > 0.1 && this.depth < 0.6 && this.cm.tryMantle({ x: dirx, z: dirz })) return;   // jump into a wall in reach: mantle it if the ledge checks out
    if (this.jumpBuf > 0 && this.coyote > 0 && free && this.depth < 1.0 && !this.swimming) { this.vel.y = this.cm.jumpSpeed(move.jump,authoredMovement(this)?.gUp); this.onGround = false; this.coyote = 0; this.jumpBuf = 0; this.landT = 0; A.fx.dustPuff(this.pos.x, this.pos.y, this.pos.z, 3, 0.5); A.fx.play('jump', this.isPlayer ? 0.7 : 0.3, this.isPlayer ? null : this.pos); }
    if (this.swimming) { this.onGround = false; this.vel.y += ((level - 1.05 - this.pos.y) * 5 - this.vel.y) * Math.min(1, dt * 6); }   // buoyant: settles chest-deep, bobbing on the swell
    else if (this.onGround && this.vel.y <= 0) this.vel.y = -2; else this.vel.y -= (this.vel.y > 0 ? (this.jumpHeld ? move.gUp : move.gCut) : move.gDown) * dt; this.vel.y = Math.max(this.vel.y, -34);
    const vyBefore = this.vel.y; A.phys.moveActor(this, dt);
    if (this.onGround && !this.wasGround && vyBefore < -this.cm.P.roll.hardFall * HANDLING.forObject('contact.default', this.id).values.landing && vyBefore > -30.5 && mag > 0.3 && free) this.cm.tryRoll({ x: dirx, z: dirz });   // a roll absorbs a hard landing, not a 10 m drop   // a hard landing while moving rolls out of it
    if (this.onGround && !this.wasGround && vyBefore < -3) { this.landT = clamp(-vyBefore / 14, 0.15, 1); if (this.isPlayer) A.rig.land(-vyBefore); if (vyBefore < -3.5) A.fx.play('land', Math.min(1, -vyBefore / 12) * (this.isPlayer ? 0.8 : 0.4), this.isPlayer ? null : this.pos); if (vyBefore < -6) { A.fx.dustPuff(this.pos.x, this.pos.y, this.pos.z, 5, 0.8); A.fx.play('thud', clamp(-vyBefore / 20, 0.2, 0.8)); if (this.isPlayer) A.rig.addTrauma(clamp(-vyBefore / 40, 0, 0.3)); } }
    if (this.onGround && !this.wasGround && A.hitphys) A.hitphys.land(this, -vyBefore * (this.state === 'roll' ? 0.7 : 1));   // a long fall hurts, a longer one is a ragdoll (hitphys.js)
    this.landT *= Math.exp(-7 * dt);
    // ---- facing ----
    const travel=embodied?contactTravel(this.prev,this.pos,dt,this.onGround&&this.soma?.deck?this.soma.support:null):null;
    const motionX=travel?.x??this.vel.x,motionZ=travel?.z??this.vel.z,spd=travel?.speed??Math.hypot(this.vel.x,this.vel.z),lastYaw=this.yaw;
    if (st === 'free' || st === 'attack' && this.atkT >= 0.16) {
      if(embodied&&A.shooter?.active){const ty=A.cam.yaw+Math.PI;this.yaw+=wrap(ty-this.yaw)*(1-Math.exp(-13*dt));}
      else if (this.faceTarget && this.target && this.target.alive && (this.stance > 0.4 || this.isPlayer === false)) { const ty = Math.atan2(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z); this.yaw += wrap(ty - this.yaw) * (1 - Math.exp(-14 * dt)); }
      else if (free && mag > 0.1 && spd > 0.25) { const ty = Math.atan2(dirx, dirz), rate = 17 - 7 * Math.min(1, spd / move.run); this.yaw += wrap(ty - this.yaw) * (1 - Math.exp(-rate * dt)); }
    }
    this.yaw = wrap(riding ? boardYaw : this.yaw);
    const yawRate = wrap(this.yaw - lastYaw) / Math.max(dt, 1e-4), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), lx = Math.cos(this.yaw), lz = -Math.sin(this.yaw);
    this.speed = spd; this.vf = motionX * fx + motionZ * fz; this.vs = motionX * lx + motionZ * lz;
    const accF = ((this.vf - (this.lastVf || 0)) / Math.max(dt, 1e-4)); this.lastVf = this.vf;
    this.low += ((st === 'slide' ? 1 : this.crouching ? 0.55 : 0) - this.low) * Math.min(1, dt * 11);
    this.leanF += (clamp(accF / 22, -1, 1) - this.leanF) * Math.min(1, dt * 9); this.leanR += (clamp(-yawRate * spd / 32, -0.8, 0.8) - this.leanR) * Math.min(1, dt * 8);
    // stance: fighting posture while in a fight
    const want = (this.combatT > 0 || this.blocking || (st !== 'free' && st !== 'mantle' && st !== 'roll' && st !== 'slide')) ? 1 : 0; this.stance += (want - this.stance) * Math.min(1, dt * 6);
    if (this.dummy && this.hp < this.maxHp) { this.hp = Math.min(this.maxHp, this.hp + 14 * dt * (this.hurtT > 0 ? 0 : 1)); }
    if (this.isPlayer && this.hurtT <= 0 && this.combatT <= 0 && this.hp < this.maxHp && this.alive) this.hp = Math.min(this.maxHp, this.hp + 4 * dt);
  }
  // the foot planner (soma/gait.js) samples the real floor under each foot; only for characters near the camera
  gaitOn() { if (this.fall || this.state === 'dead' || this.state === 'down' || this.state === 'mantle' || this.state === 'slide') return false; if (this.isPlayer) return true; const c = this.app.camera, street=this.app.geo?.active&&this.guided&&!this.plain&&this.state==='free'&&this.stance<.2; return !!c && Math.hypot(this.pos.x - c.position.x, this.pos.z - c.position.z) < (street?42:28) && !(this.cityLod && this.cityLod.tier > 0); }
  groundFn() { return this._gf || (this._gf = (x, z) => { const P = this.app.phys, T = this.app.terrain, g = P && P.groundAt ? P.groundAt(x, z, this.pos.y + 0.55, 1.4) : null; return g != null ? g : T.hAt(x, z); }); }
  // ----- render (variable rate) -----
  interpolate(alpha) { this.rpos.lerpVectors(this.prev,this.pos,alpha); this.ryaw=this.prevYaw+wrap(this.yaw-this.prevYaw)*alpha; }
  render(alpha, dt) {
    this.interpolate(alpha);
    const riding=!!this.board && this.state==='free' && !this.swimming && !this.frozen;
    if (this.board) this.board.visible=riding;
    if (this.fall) { renderPhysicalFall(this); return; }
    if (this.character.pickup) this.character.pickup.age = this.soma ? this.soma.time-this.character.pickup.time : 1;
    // look-at: glance at the nearest other person in view (re-picked a few times a second, not every frame)
    if ((this.lookT = (this.lookT || 0) - dt) <= 0) { this.lookT = 0.25 + RND() * 0.2; let best = null, bd = 9; const tg = this.target && this.target.alive ? this.target : null;
      for (const t of tg ? [tg] : this.app.combat.actors) { if (t === this || !t.alive) continue; const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz), a = wrap(Math.atan2(dx, dz) - this.yaw); if (d < bd && Math.abs(a) < 1.9) { bd = d; best = a; } }
      this.lookA = best; }
    if (this.lookA != null) this.lookA = wrap(this.lookA - wrap(this.yaw - (this.lookY ?? this.yaw))); this.lookY = this.yaw;
    // ground shape under the feet (slope along facing and across), sampled from the terrain service, eased so steps don't pop
    { const T = this.app.terrain, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let sf = 0, sr = 0;
      if (!this.isPlayer && (this.slopeN = ((this.slopeN || 0) + 1) % 3) !== 1) { sf = this.sf0 || 0; sr = this.sr0 || 0; }   // four rays into the ground each: for other people every third frame is plenty, it is eased anyway
      else if (T && T.hAt && this.onGround) { const P = this.app.phys, y0 = this.pos.y + 0.55, px = this.pos.x, pz = this.pos.z;
        // the ground the feet really meet: stairs, floors, roofs and paving from the physics world, the heightfield only where nothing solid is there (sampled ~20x/s, eased below)
        const h = (a, b) => { const g = P && P.groundAt ? P.groundAt(px + a, pz + b, y0, 1.4) : null; return g != null ? g : T.hAt(px + a, pz + b); };
        sf = Math.atan2(h(fx * 0.35, fz * 0.35) - h(-fx * 0.35, -fz * 0.35), 0.7); sr = Math.atan2(h(fz * 0.15, -fx * 0.15) - h(-fz * 0.15, fx * 0.15), 0.3); } this.sf0 = sf; this.sr0 = sr;
      const e = Math.min(1, dt * 10); this.slopeF = (this.slopeF || 0) + (clamp(sf, -0.6, 0.6) - (this.slopeF || 0)) * e; this.slopeR = (this.slopeR || 0) + (clamp(sr, -0.5, 0.5) - (this.slopeR || 0)) * e; }
    const c = this.character; let act = null, t = 0, hold = false;
    switch (this.state) {
      case 'attack': act = this.atk.anim; t = this.atkT / (this.atk.tempo || 1); break;
      case 'slide': act = 'slide'; t = this.stateT; hold = true; break;
      case 'mantle': if (this.cm.m) { act = this.cm.m.type === 'high' ? 'climb' : 'vault'; t = clamp(this.cm.m.t / this.cm.m.dur, 0, 1) * 0.6; } break;
      case 'hit': act = this.hitAnim; t = this.stateT; break;
      case 'down': case 'dead': act = 'down'; t = this.stateT; hold = true; break;
      case 'getup': act = this.recoveryPose || 'getup'; t = this.stateT * RISE; break;
      case 'dodge': act = 'dodge'; t = this.stateT; break;
      default: if (this.flinchT > 0) { act = 'blockHit'; t = 0.2 - this.flinchT; } else if (this.flinchT <= 0 && this.armorFlinch) act = null;
    }
    if (!act && this.carryPose) { act = this.carryPose; t = 1; hold = true; }   // carrying something: arms held out (interact.js)
    if (this.poseOverride) { act = this.poseOverride.act; t = this.poseOverride.t; hold = !!this.poseOverride.hold; }
    this.root.position.copy(this.rpos); this.root.position.y -= clamp(this.depth - 0.45, 0, 0.5) * 0.12 * this.scale; this.root.rotation.y = this.ryaw; this.root.rotation.x = this.swim * 1.25; this.root.position.y += this.swim * 0.85 * this.scale;
    const adt = this.freeze > 0 ? dt * 0.03 : dt;
    if (riding) {
      this.root.position.y+=.115*this.scale;
      this.board.position.y=-.02;
      this.board.rotation.set(this.onGround ? this.slopeF : -.035*this.vel.y,0,.18*this.leanR);
    }
    // the legs of everybody but the player turn by the ground really covered: whoever is held by a wall, a car or somebody else stands, and does not run on the spot
    let went=1,travel=null;
    if(!this.isPlayer&&dt>0){
      const w=this.wentP||(this.wentP={x:this.rpos.x,z:this.rpos.z,v:this.speed}),dx=this.rpos.x-w.x,dz=this.rpos.z-w.z,d=Math.hypot(dx,dz),valid=d<Math.max(.5,dt*12),k=Math.min(1,dt*9);
      if(valid)w.v+=(d/dt-w.v)*k;w.x=this.rpos.x;w.z=this.rpos.z;
      // Guided pedestrians may be moved by path interpolation and street
      // contact corrections even while their requested controller speed is
      // zero. Measure visible travel, not a clamped fraction of the command.
      if(this.app.geo?.active&&this.guided&&this.state==='free'&&this.stance<.2&&!this.blocking&&!(this.combatT>.05)&&this.onGround&&!this.swimming&&!riding&&!this.spot&&!this.character.poser){
        if(!w.street){w.vx=Math.sin(this.ryaw)*this.vf+Math.cos(this.ryaw)*this.vs;w.vz=Math.cos(this.ryaw)*this.vf-Math.sin(this.ryaw)*this.vs;w.street=true;}
        if(valid){w.vx+=(dx/dt-w.vx)*k;w.vz+=(dz/dt-w.vz)*k;}else w.vx=w.vz=0;
        const vx=w.vx,vz=w.vz,sp=Math.hypot(vx,vz),f=Math.sin(this.ryaw),g=Math.cos(this.ryaw);travel={speed:sp<.10?0:sp,vf:sp<.10?0:vx*f+vz*g,vs:sp<.10?0:vx*g-vz*f};
      }else{w.street=false;if(this.speed>.15)went=clamp(w.v/this.speed,0,1);if(went<.12)went=0;}
    }
    c.update(adt, { riding, swim:this.swim>.01 ? this.swim : 0, speed: riding ? 0 : travel?.speed??this.speed * went, vf: travel?.vf??this.vf * went, vs: travel?.vs??this.vs * went, onGround: this.onGround, vy: this.vel.y, depth: this.depth, leanF: this.leanF, leanR: this.leanR + (this.rock || 0), stance: this.stance, act, actT: t, actHold: hold, blocking: this.blocking && this.state === 'free', landT: this.landT, crouch: this.crouching, prof: this.isPlayer ? 'player' : undefined, look: this.lookA, slopeF: this.slopeF, slopeR: this.slopeR, weaponPose: this.isPlayer ? this.app.aimv?.weaponPose(this) : this.weaponPose, ground: this.gaitOn() ? this.groundFn() : null });
    this.applyMotionPose(c, dt);
    // A seated clip can keep the pelvis at standing height. Fit the rendered
    // head under the cabin without moving the physics body or exit anchor.
    const car = this.isPlayer && this.app.driving;
    if (car && act==='sit' && c.headG && car.p?.H) {
      const head = c.headG.getWorldPosition(this.seatHead ||= new THREE.Vector3());
      const roof = car.cp.y - .8 + car.p.H;
      this.root.position.y -= clamp(head.y + .21*this.scale - roof, 0, .58);
    }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 5); c.setFlash(this.flash); }
  }
  // rig overlay for the traversal service: arms loosen after a contact and recover, rise on a mantle, the body tumbles through a roll. Rigs without these limbs skip it.
  applyMotionPose(c, dt) {
    const P = this.cm.pose(performance.now() / 1000); if (!c.body || !(P.loose > 0.001 || P.arms > 0.001 || P.tumble > 0.001)) return;
    if (P.tumble > 0.001) c.body.rotation.x += P.tumble;
    for (const arm of [c.armR, c.armL]) { if (!arm || !arm.up) continue; const l = P.loose * Math.min(1, P.loose * 2.2), up = arm.up, lo = arm.lo;
      if (l > 0.001) { up.rotation.x += (0.12 + P.sway * 0.18 - up.rotation.x) * l; if (lo) lo.rotation.x += (0.2 + P.sway * 0.1 - lo.rotation.x) * l * 0.8; up.rotation.z += (arm === c.armR ? -0.25 : 0.25) * l; }
      if (P.arms > 0.001) { up.rotation.x += (-2.6 - up.rotation.x) * P.arms; if (lo) lo.rotation.x += (-0.35 - lo.rotation.x) * P.arms; } }
  }
  clearFall() {
    if (!this.fall) return;
    clearPhysicalFall(this);
    this.state = 'free';
    this.vel.set(0, 0, 0);
    this.app.phys.teleport(this);
  }
  dispose() { clearPhysicalFall(this); this.app.scene.remove(this.root); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.app.phys.removeActor(this); }
}
