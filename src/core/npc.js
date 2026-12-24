// NPC social layer for level Play fighters. A Social wraps one Actor and gives it:
//  - NEEDS (thirst, rest, mischief) that make it CHOOSE interactions from the same affordance world the player uses (sit, open, carry, consume),
//    walking to the thing and performing it through InteractWorld.perform, so doors, chairs and cups need no NPC-specific code;
//  - a RUDE manner: it sneers when you stand close, answers a greeting badly, leaves doors open and drops cups where it stands;
//  - a MOOD: rude (default) or hostile. Bumping into it, insulting it, or hitting it makes it hostile, and the existing combat Brain takes over;
//    it cools down to rude again when you stay away.
// The player talks with greet() and insult() (keys G / V, commands npc.greet / npc.insult). Everything is published on app.events (npc.*) so rules can use it.
// Runtime state only: nothing here is ever written to the entity records.
import * as THREE from 'three';
import { stream } from './rng.js';
const RND = stream('core/npc');

const pick = a => a[Math.floor(RND() * a.length)];
export const LINES = {
  sneer: ['What are you looking at?', 'Move.', 'Get lost.', 'Keep walking.', 'Tch.'],
  greeted: ['What?', 'Do I know you?', 'Not interested.', 'Keep walking.'],
  greetedAgain: ['I said keep walking.', 'Do that again.'],
  insulted: ['Say that again.', 'Big words.', 'You want this?'],
  bumped: ['Watch it!', 'Hey! Are you blind?', 'Oh, you did not.'],
  hit: ['Big mistake.', 'Now you did it.'],
  tooLate: ['Too late for that.', 'Now you are friendly?'],
  cool: ['Tch. Whatever.', 'Not worth it.'],
  you: { greet: ['Hey.', 'Hello there.', 'Morning.'], insult: ['You look ridiculous.', 'Move, clown.', 'Ugly jacket.', 'Nobody asked you.'] },
};

// speech bubble above a head: a sprite with a canvas texture, no DOM projection needed
export class Barks {
  constructor(app) { this.a = app; this.list = []; }
  say(actor, text, secs = 2.6) {
    this.list = this.list.filter(b => { if (b.actor !== actor) return true; this.free(b); return false; });
    const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = 512; cv.height = 96; c.font = '600 34px system-ui, sans-serif';
    const w = Math.min(500, c.measureText(text).width + 40); c.fillStyle = 'rgba(18,18,20,.82)'; c.beginPath(); c.roundRect((512 - w) / 2, 10, w, 64, 32); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#f4efe6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 43, 470);
    const tex = new THREE.CanvasTexture(cv), mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }), sp = new THREE.Sprite(mat); sp.scale.set(2.2, 0.41, 1); sp.renderOrder = 999;
    this.a.scene.add(sp); this.list.push({ actor, sp, tex, mat, t: secs, text }); this.a.events && this.a.events.emit('npc.said', { actor: actor.id, text });
  }
  free(b) { this.a.scene.remove(b.sp); b.tex.dispose(); b.mat.dispose(); }
  update(dt) {
    this.list = this.list.filter(b => { b.t -= dt; const a = b.actor; b.sp.position.set(a.rpos.x, a.rpos.y + 2.05 * a.scale + (a.frozen ? -0.45 : 0), a.rpos.z); b.mat.opacity = Math.min(1, b.t * 3); if (b.t > 0) return true; this.free(b); return false; });
  }
  dispose() { this.list.forEach(b => this.free(b)); this.list = []; }
}

export class Social {
  constructor(app, actor, world, barks, opt = {}) {
    this.a = app; this.actor = actor; this.w = world; this.barks = barks; this.mood = 'rude'; this.hostileT = 0; this.sneerCd = 2 + RND() * 4; this.greets = 0; this.thinkCd = 0.5 + RND() * 2; this.bumpCd = 0;
    this.need = { thirst: 0.3 + RND() * 0.5, rest: 0.2 + RND() * 0.5, mischief: 0.1 + RND() * 0.4 }; this.goal = null; this.cool = opt.cool ?? (actor.kind === 'heavy' ? 40 : 20);
    this.hurt0 = actor.hp;
  }
  get hostile() { return this.mood === 'hostile'; }
  say(kind) { this.barks.say(this.actor, pick(LINES[kind])); }
  emit(type, d = {}) { this.a.events.emit(type, { npc: this.actor.id, entity: this.actor.fromEntity, ...d }); }

  // ---- mood ----
  provoke(why) {
    if (!this.actor.alive || this.actor.dummy) return false; const was = this.hostile; this.hostileT = this.cool; this.mood = 'hostile';
    if (!was) { this.abandon(); this.w.release(this.actor); this.emit('npc.hostile', { why }); } return !was;
  }
  struck(from, kind) {
    const a = this.actor;
    if (!from?.isPlayer || a.dummy) return;
    this.hurt0 = a.hp;
    if (a.hp > 0 && !this.hostile) { this.say('hit'); this.provoke(kind); }
    for (const other of this.a.lv?.rt?.actors || []) {
      const social = other.social;
      if (other === a || !other.alive || !(social instanceof Social) || social.hostile || social.alarm > 0) continue;
      if (other.pos.distanceTo(a.pos) > (kind === 'bullet' ? 12 : 5)) continue;
      social.abandon(); social.w.release(other);
      social.alarm = kind === 'bullet' ? 1.8 : .75;
      social.away = Math.atan2(other.pos.x - a.pos.x, other.pos.z - a.pos.z);
      social.emit('npc.startled', { source: a.id, kind });
    }
  }
  calm() { if (!this.hostile) return; this.mood = 'rude'; this.actor.target = null; this.actor.faceTarget = false; this.say('cool'); this.emit('npc.calmed'); }

  // ---- what the player says to this NPC (returns the line) ----
  addressed(kind) {
    const a = this.actor; let line, mood = this.mood;
    if (this.hostile) line = pick(LINES.tooLate);
    else if (kind === 'insult') line = pick(LINES.insulted);
    else { this.greets++; line = pick(this.greets >= 3 ? LINES.greetedAgain : LINES.greeted); }
    this.barks.say(a, line); this.emit(kind === 'greet' ? 'npc.greeted' : 'npc.insulted', { mood }); if (kind === 'greet' && this.greets === 2 && !this.hostile) this.a.events?.emit('phone.meet', { name: a.name });   // a number is something people give you, after a word or two
    if (!this.hostile && (kind === 'insult' || this.greets >= 3)) this.provoke(kind === 'insult' ? 'insulted' : 'pestered');   // an insult, or a third hello to someone who said keep walking
    return line;
  }

  // ---- choosing and running an interaction ----
  abandon() { this.goal = null; }
  think() {
    const a = this.actor, st = this.w.state(a); if (st.seat) return;
    const n = this.need, opts = [];
    for (const d of this.w.discover(a, true)) {
      if (!d.available || d.type === 'place' || d.type === 'stand') continue; const e = this.w.entries.get(d.entity), tag = (e.rec.tags || []).join(' ');
      let u = 0;
      if (d.type === 'sit') u = n.rest * 1.2; else if (d.type === 'carry' && /drink/.test(e.rec.prefab)) u = n.thirst * 1.3; else if (d.type === 'open') u = d.verb === 'Open' ? n.mischief * 0.8 : 0;
      else if (d.type === 'carry' && /parcel/.test(e.rec.prefab)) u = this.playerFar() ? n.mischief * 1.1 : 0; else continue;
      if (u <= 0.35) continue; opts.push({ u: u - d.dist * 0.03 + RND() * 0.15, d, e });
    }
    opts.sort((x, y) => y.u - x.u); const best = opts[0]; if (!best) return;
    this.goal = { entity: best.d.entity, type: best.d.type, aff: best.d.aff, t: 0, phase: 'walk', e: best.e };
    this.emit('npc.goal', { goal: best.d.type, target: best.d.entity });
  }
  playerFar() { const P = this.a.player, a = this.actor; return !P || Math.hypot(P.pos.x - a.pos.x, P.pos.z - a.pos.z) > 8; }
  goalPos(g) { return this.w.world(g.e, g.aff.anchor || [0, 0.5, 0]); }
  runGoal(dt) {
    const a = this.actor, g = this.goal, it = a.intent, st = this.w.state(a); g.t += dt;
    if (g.t > 22) { this.abandon(); return; }
    if (g.phase === 'walk') {
      const p = this.goalPos(g), dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz);
      if (d > g.aff.reach * 0.7) { it.mx = dx / d; it.mz = dz / d; it.run = false; return; }
      const r = this.w.perform(a, g.entity, g.type); if (!r.ok) { this.abandon(); this.need.mischief *= 0.5; return; }
      this.need[g.type === 'sit' ? 'rest' : g.type === 'open' ? 'mischief' : 'thirst'] = 0; g.phase = g.type; g.t = 0; g.sips = 0;
      if (g.type === 'open') { const o = g.e.obj; g.exit = { x: a.pos.x + Math.sin(o.rotation.y) * 0, z: a.pos.z }; const side = o.worldToLocal(new THREE.Vector3(a.pos.x, a.pos.y, a.pos.z)).z >= 0 ? -1 : 1, q = this.w.world(g.e, [0, 0, side * 2.2]); g.exit = { x: q.x, z: q.z }; g.phase = 'through'; }
      else if (g.type === 'carry' && /parcel/.test(g.e.rec.prefab)) { const ang = RND() * 6.283, r = 9 + RND() * 6; g.exit = { x: a.pos.x + Math.cos(ang) * r, z: a.pos.z + Math.sin(ang) * r }; g.phase = 'haul'; }
      return;
    }
    if (g.phase === 'sit') { g.sitFor = g.sitFor || 6 + RND() * 6; if (g.t > g.sitFor) { this.w.perform(a, g.entity, 'stand'); this.abandon(); } return; }   // sits a while, then gets up
    if (g.phase === 'carry') {   // a drink: sip it dry, then drop it where it stands (rude)
      if (g.t > 1.1) { g.t = 0; const r = this.w.perform(a, g.entity, 'consume'); if (!r.ok) { this.w.perform(a, g.entity, 'place'); this.abandon(); } }
      return;
    }
    if (g.phase === 'through' || g.phase === 'haul') {
      const dx = g.exit.x - a.pos.x, dz = g.exit.z - a.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.5) { it.mx = dx / d; it.mz = dz / d; return; }
      if (g.phase === 'haul' && st.carrying) this.w.perform(a, g.entity, 'place'); this.abandon();   // a door is left open behind them
    }
  }

  // ---- fixed step, called by Combat between the brain and the actor step ----
  update(dt, P) {
    const a = this.actor, it = a.intent; if (!a.alive || a.dummy) return;
    this.bumpCd -= dt; this.sneerCd -= dt;
    for (const k in this.need) this.need[k] = Math.min(1, this.need[k] + dt * (k === 'thirst' ? 0.02 : k === 'rest' ? 0.014 : 0.01));
    if (a.hp < this.hurt0 - 0.01 && !this.hostile && a.hurtT > 0) this.say('hit'), this.provoke('hit'); this.hurt0 = a.hp;
    const dx = P.pos.x - a.pos.x, dz = P.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1;
    // bumping: the player walks into this NPC (dx,dz point from the NPC to the player, so moving INTO the NPC is the negative dot)
    if (P.alive && this.bumpCd <= 0 && !this.hostile && d < 0.35 + 0.35 * a.scale + 0.25 && Math.abs(P.pos.y - a.pos.y) < 1.2 && P.speed > 1.0 && -(P.vel.x * dx + P.vel.z * dz) / (d * P.speed) > 0.45) { this.bumpCd = 2; this.say('bumped'); this.provoke('bumped'); }
    if (this.hostile) {
      this.hostileT -= dt; if (P.alive && d < 14) this.hostileT = Math.max(this.hostileT, this.cool * 0.5); if (this.hostileT <= 0 || !P.alive) this.calm(); return;
    }
    if (this.alarm > 0) {
      this.alarm -= dt;
      if (a.state === 'free') {
        a.faceTarget = false;
        it.mx = Math.sin(this.away); it.mz = Math.cos(this.away);
        if (this.alarm <= 0) it.mx = it.mz = 0;
      }
      return;
    }
    // idle life: choose, walk, do
    if (a.state !== 'free') return;
    if (this.goal) { this.runGoal(dt); if (!this.goal) it.mx = it.mz = 0; }
    else { this.thinkCd -= dt; if (this.thinkCd <= 0) { this.thinkCd = 1.5 + RND() * 2; this.think(); } }
    // rude manner: turn to stare at the player when close, and sneer now and then
    if (P.alive && d < 4 && !this.goal && !this.w.state(a).seat) { a.target = P; a.faceTarget = true; if (this.sneerCd <= 0) { this.sneerCd = 7 + RND() * 6; this.say('sneer'); } }
  }
}
