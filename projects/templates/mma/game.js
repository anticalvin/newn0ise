// MmaGame: presentation and glue around the pure simulation (sim.js). It owns the Core rig (Character), the cage camera, the HUD and the feedback, and runs the
// simulation on the fixed stepper from time-stamped input. Nothing in here decides a fight: contact, damage, stamina and the round live in sim.js.
import * as THREE from 'three';
import { Character } from '../../../src/core/character.js';
import { createSim, NO_INPUT } from './sim.js';
import { FixedStepper } from './clock.js';
import { DT, TUNING, MOVES, AI, IDS } from './data.js';
import { buildArena } from './arena.js';
import { CageCamera } from './camera.js';
import { MMA_SOUNDS } from './audio.js';
import { cageOpening, runOpening } from './opening.js';
import { LOOK } from './loop.js';
import { DRILLS, DrillSession, drillInput, campRank } from './training.js';

const pct = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0;
const LOOKS = [{ skin: LOOK.skin, jacket: LOOK.skin, pants: LOOK.shorts, trim: 0x15161a, hair: LOOK.hair, shoe: LOOK.shoe }, { skin: 0x7a4e38, jacket: 0x7a4e38, pants: 0x2b3a5c, trim: 0x101216, hair: 0x0c0b0b, shoe: 0x0d0d0f }];

export class MmaGame {
  constructor(o) {
    this.o = o; this.app = o.app; this.r = o.renderer; this.quality = o.quality || 'med'; this.input = o.input; this.hud = o.hud; this.audio = o.audio; this.manual = !!o.manual; this.seed = o.seed || 1; this.level = o.level || 'normal';
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80); this.aspect = o.aspect || 1;
    this.sim = createSim({ seed: this.seed, tuning: o.tuning, moves: structuredClone(MOVES) }); this.T = this.sim.T; this.baseRound = this.T.round; this.baseGap = this.T.startGap; this.drillId = null; this.training = null; this.campOpen = false; this.arena = buildArena(this.scene, this.T.cage, this.quality);
    this.cam = new CageCamera(this.camera); this.fx = []; this.pend = []; this.lat = []; this.latSim = []; this.mode = 'ready'; this.paused = false; this.rec = []; this.lastRec = null; this.t0 = performance.now() / 1000; this.tags = true; this.time = 0;
    this.chars = LOOKS.map(l => { const c = new Character(this.app.shared, { ...l, scale: 1 }); c.onStep = (side, sp) => this.step(c, sp); this.scene.add(c.root); c.root.position.y = this.arena.floorY; return c; });
    this.stepper = new FixedStepper((t0, t1) => this.tick(t1), { maxSteps: 8 });
    this.mkSparks(); this.reset(this.seed, true); this.frameN = 0; this.audio && this.audio.prewarm(MMA_SOUNDS);
    if (this.input) { this.input.onPress = (a, t) => { this.pend.push({ a, t, done: false }); if (this.pend.length > 16) this.pend.shift(); }; }
  }
  // Optional establishing beat; never replace the two live fighters or rewind the sim.
  showOpening(duration) {
    if (this.mode !== 'ready' || this.paused || this.campOpen || this.training) return false;
    if (this.opening?.active) { this.opening.skip(); return true; }
    const d = cageOpening(duration);
    this.present(1, 0);
    const camera = this.camera, target = new THREE.Vector3();
    const settle = () => this.cam.update(this.sim.a, this.sim.b, this.aspect, 0, { floorY: this.arena.floorY });
    this.opening = runOpening(d, {
      camera: frame => {
        settle();
        const [side, up, away] = frame.pos, ang = this.cam.ang;
        camera.position.x += Math.cos(ang) * side + Math.sin(ang) * away;
        camera.position.y += up;
        camera.position.z += -Math.sin(ang) * side + Math.cos(ang) * away;
        camera.lookAt(target.set(this.cam.tx, .95 + this.arena.floorY, this.cam.tz));
        camera.updateMatrixWorld();
      },
      finish: () => {
        settle();
        this.input?.releaseAll(); this.input?.c.clear();
        this.pend.length = 0;
        this.t0 = performance.now() / 1000 - this.stepper.t - this.stepper.acc;
        this.hud?.say('Ready', 'Move or strike to start', 0);
        this.hud?.openingButton('Watch intro');
      }
    });
    this.hud?.say('Last Bout', 'Ringside', 0);
    this.hud?.openingButton('Skip intro');
    return true;
  }
  // ---------- round control ----------
  reset(seed = this.seed, first = false) {
    this.opening?.stop(); this.hud?.openingButton(this.drillId ? null : 'Watch intro');
    this.campOpen = false; this.hud?.hideCamp(); this.hud?.campButton(true);
    this.training = this.drillId ? new DrillSession(this.drillId) : null; this.arena.trainingSet?.(!!this.training);
    this.trainingResult = null; this.payout = null;
    this.T.round = this.training ? DRILLS[this.drillId].seconds : this.baseRound;
    this.T.startGap = this.training ? DRILLS[this.drillId].gap : this.baseGap;
    this.hud?.training(this.training ? this.training.view(this.sim) : null);

    this.seed = seed; this.sim.reset(seed); this.ai = this.sim.ai(this.level, seed * 7 + 3); this.stepper.reset(); this.t0 = performance.now() / 1000; this.rec = []; this.mode = 'ready'; this.pend.length = 0; this.endT = 0; this.ended = false; this.replayI = 0;
    this.input && (this.input.releaseAll(), this.input.c.clear()); this.hud && (this.hud.hideResult(), this.hud.hidePause(), this.hud.say(this.training ? DRILLS[this.drillId].name : 'Ready', this.training ? DRILLS[this.drillId].short + ' · move or press a button to start' : 'Move or strike to start', 0)); this.paused = false; this.cam.snapped = false; void first;
    for (const c of this.chars) c.reset(); this.pose(0, 1);
  }
  openCamp() {
    if (this.mode !== 'ready' && this.mode !== 'over' || this.paused) return false;
    this.opening?.stop(); this.campOpen = true; this.input?.releaseAll(); this.input?.c.clear();
    this.hud?.showCamp(this.o.campState?.(), this.drillId);
    return true;
  }
  closeCamp() {
    if (!this.campOpen) return;
    this.campOpen = false; this.hud?.hideCamp(); this.input?.releaseAll(); this.input?.c.clear();
    this.t0 = performance.now() / 1000 - this.stepper.t - this.stepper.acc;
  }
  setDrill(id) {
    if (this.mode !== 'ready' && this.mode !== 'over' || this.paused) return { ok: false, msg: 'Finish or exit the current session first.' };
    if (id !== null && !DRILLS[id]) return { ok: false, msg: 'Unknown drill.' };
    this.drillId = id; this.reset(this.seed);
    return { ok: true, drill: id };
  }
  rematch() { const s = (this.seed * 1664525 + 1013904223) >>> 0; this.reset(s % 99991 + 1); return { ok: true, seed: this.seed }; }
  setLevel(l) { if (!AI[l]) return { ok: false, msg: 'Levels: ' + Object.keys(AI).join(', ') }; this.level = l; this.ai = this.sim.ai(l, this.seed * 7 + 3); return { ok: true, level: l }; }
  togglePause(force) {
    if (this.campOpen) { this.closeCamp(); return; }
    const want = force ?? !this.paused; if (want === this.paused || this.mode === 'over' && want) return; this.paused = want;
    if (want) { this.pauseAt = performance.now() / 1000; this.input && this.input.releaseAll(); this.showPause(); } else { this.t0 += performance.now() / 1000 - this.pauseAt; this.hud.hidePause(); this.input && this.input.c.clear(); this.stepper.t = performance.now() / 1000 - this.t0 - this.stepper.acc; }
  }
  showPause(waiting) { const b = this.input.b.keys; this.hud.showPause(['up', 'down', 'left', 'right', 'SQ', 'TR', 'CR', 'CI', 'MOD', 'GUARD'].map(a => [a, (b[a] || []).map(k => k === ' ' ? 'Space' : k).join(' / ') || 'none']), waiting); }
  async rebind(a) { this.showPause(a); await this.input.rebind(a); this.showPause(); }
  // replay: the same simulation fed the recorded frames, rendered through the same camera and rig
  startReplay(frames = this.lastRec) {
    if (this.training) return { ok: false, msg: 'Training sessions are not competitive replays.' };
    if (!frames || !frames.length) return { ok: false, msg: 'No recorded round yet. Finish a round first.' };
    this.opening?.stop(); this.hud?.openingButton(null);
    this.sim.reset(frames.seed || this.seed); this.stepper.reset(); this.t0 = performance.now() / 1000; this.mode = 'replay'; this.replayI = 0; this.frames = frames; this.hud.hideResult(); this.hud.say('Replay', 'Tap to skip', 1400); this.cam.snapped = false; this.sim.phase = 'fight'; this.ended = false;
    return { ok: true, ticks: frames.length };
  }
  // ---------- the fixed step ----------
  toFight(x, y) {   // screen stick -> (toward opponent, clockwise around opponent), through the camera so "right" is always screen-right
    const a = this.sim.a, b = this.sim.b, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, R = this.cam.right, F = this.cam.forward;
    const wx = R.x * x + F.x * y, wz = R.z * x + F.z * y; return { f: wx * ux + wz * uz, s: wx * uz - wz * ux };
  }
  tick(tEnd) {
    const sim = this.sim; let ia, ib;
    if (this.mode === 'replay') { const fr = this.frames[this.replayI++]; if (!fr) { this.endReplay(); return; } ia = fr[0]; ib = fr[1]; }
    else { const fr = this.input ? this.input.c.frame(tEnd + this.t0) : { x: 0, y: 0, btn: 0 }, m = this.toFight(fr.x, fr.y); ia = { f: m.f, s: m.s, btn: fr.btn }; ib = this.training ? drillInput(this.training, sim) : sim.phase === 'fight' && !sim.over ? this.ai(sim.b, sim.a) : NO_INPUT; if (!this.training && (this.mode === 'play' || this.mode === 'ready')) this.rec.push([ia, ib]); }
    this.simStep(ia, ib);
  }
  simStep(ia, ib) {
    const sim = this.sim; sim.step(ia, ib); this.time = sim.time;
    this.training?.observe(sim);
    if (this.mode === 'ready' && sim.phase === 'fight') { this.mode = 'play'; this.hud?.openingButton(null); this.hud?.campButton(false); }
    for (const e of sim.events) this.handle(e);
  }
  handle(e) {
    const sim = this.sim, A = sim.a, B = sim.b, byId = id => id === A.id ? A : B, ch = id => this.chars[id === A.id ? 0 : 1];
    switch (e.type) {
      case 'bell': this.sound('mma_bell', 0.8); this.hud && this.hud.say(this.training ? 'Train' : 'Fight', '', 900); break;
      case 'swing': { const m = sim.moves[e.move]; this.sound('mma_whoosh', 0.35 + m.dmg * 0.02, 1.35 - m.dur * 0.45); if (e.who === A.id) this.markResponse(); break; }
      case 'miss': this.tag('miss', 'miss', byId(e.who)); break;
      case 'guarded': this.sound('mma_guard', 0.8); this.spark(e.at, 'guard'); this.cam.hit(0.8, true); this.tag('guard', 'guard', byId(e.vs)); break;
      case 'clean': { const heavy = e.dmg >= 10; this.sound(heavy ? 'mma_clean_heavy' : 'mma_clean', 0.95); this.spark(e.at, 'clean', e.dmg); this.cam.hit(0.6 + e.dmg / 14); ch(e.vs).setFlash(1); if (heavy) this.sound('mma_grunt', 0.6, 0.9); this.tag('clean', heavy ? 'clean · ' + Math.round(e.dmg) : 'clean', byId(e.vs)); break; }
      case 'break': this.hud && this.hud.toast('Guard broken'); break;
      case 'gassed': this.tag('miss', 'gassed', byId(e.who)); this.sound('mma_gassed', 0.5); break;
      case 'ko': this.hud && this.hud.say('KO', '', 0); this.cam.hit(1.3); break;
      case 'end': if (this.mode !== 'replay' && this.mode !== 'over') {
        if (this.training) {
          const result = this.training.finish(); const camp = this.o.onTraining?.(result);
          this.trainingResult = { ...result, camp }; this.payout = null;
        } else {
          this.payout = this.o.onRound ? this.o.onRound(this.seed, e.over) : null;
          this.lastRec = this.rec.slice(); this.lastRec.seed = this.seed;
        }
        this.mode = 'over'; this.endT = 0;
      } break;
    }
  }
  endReplay() { this.mode = 'over'; this.ended = false; this.endT = 99; this.hud && this.hud.hideBanner(); this.finish(); }
  finish() {
    const s = this.sim, o = s.over; if (!o || this.ended) return; this.ended = true; const A = s.a, B = s.b, win = o.winner === A.id ? 'You win' : o.winner === B.id ? 'You lose' : 'Draw';
    if (this.training) {
      const r = this.trainingResult || this.training.finish(), d = DRILLS[this.drillId], camp = r.camp;
      this.hud.trainingResult(r.grade, d.name + ' · ' + r.score + '/100', [
        ['Score', r.score + '/100'], ['Goal', Math.round(r.value * 10) / 10 + ' / ' + d.goal + ' ' + d.unit],
        ...(this.drillId === 'conditioning' ? [] : [['Best streak', r.bestStreak], ['Missed opportunities', r.errors]]),
        ...(camp ? [['Camp XP', '+' + camp.last.xp + ' · ' + camp.xp], ['Personal best', camp.best[this.drillId]], ['Rank', campRank(camp.xp)]] : [])
      ]);
      return;
    }
    const acc = f => f.stats.thrown ? Math.round(100 * (f.stats.clean + f.stats.guarded) / f.stats.thrown) + '%' : '0%', dmg = f => Math.round(f.stats.dmg);
    this.hud.showResult(win + ' · ' + o.method, 'Round ' + Math.floor(s.time / 60) + ':' + String(Math.floor(s.time % 60)).padStart(2, '0'), [['Clean hits', A.stats.clean, B.stats.clean], ['Guarded', A.stats.guarded, B.stats.guarded], ['Missed', A.stats.missed, B.stats.missed], ['Damage dealt', dmg(A), dmg(B)], ['Accuracy', acc(A), acc(B)], ['Health left', Math.round(A.hp), Math.round(B.hp)], ...(this.payout && this.payout.amount ? [['Purse paid', this.payout.amount]] : [])]);
  }
  // ---------- per frame ----------
  frame(dt) {
    this.frameN++; this.lastDt = dt; const tf = performance.now();
    if (this.opening?.active) {
      if (!this.paused) { this.opening.update(Math.max(0, Math.min(dt, .1))); this.arena.fadePanels(this.camera.position, dt); }
      return this;
    }
    if (!this.paused && !this.campOpen && !this.manual) { this.input && this.input.pollPad(); const now = performance.now() / 1000 - this.t0; this.stepper.advanceTo(now); }
    const alpha = this.manual ? 1 : this.stepper.acc / DT; this.present(alpha, this.paused ? 0 : dt);
    if (this.mode === 'over' && !this.ended && !this.campOpen) { this.endT += dt; if (this.endT > (this.sim.a.state === 'ko' || this.sim.b.state === 'ko' ? 1.8 : 0.9)) this.finish(); }
    this.cpu = performance.now() - tf; return this;
  }
  // close the latency loop after the frame that shows the swing has been submitted (see host.render)
  afterRender() { const t = performance.now() / 1000; for (const p of this.pend) if (p.simT != null && !p.done) { p.done = true; this.lat.push((t - p.t) * 1000); this.latSim.push((p.simT - p.t) * 1000); if (this.lat.length > 400) { this.lat.shift(); this.latSim.shift(); } } this.pend = this.pend.filter(p => !p.done && t - p.t < 0.5); }
  markResponse() { const t = performance.now() / 1000; const p = this.pend.find(x => x.simT == null); if (p) p.simT = t; }
  present(alpha, dt) {
    const sim = this.sim, F = [sim.a, sim.b];
    for (let i = 0; i < 2; i++) this.pose(i, alpha, dt);
    const pa = this.rpos(sim.a, alpha), pb = this.rpos(sim.b, alpha); this.cam.update(pa, pb, this.aspect, dt || 0.016, { floorY: this.arena.floorY });
    this.arena.fadePanels(this.camera.position, dt || 0.016); this.sparks(dt);
    const drillView=this.training ? this.training.view(sim) : null; this.arena.trainingMarkers?.(drillView,sim.b);
    if (this.hud) { this.hud.set(sim.a, sim.b, sim.time, this.T.round); this.hud.training(drillView); } void F;
  }
  rpos(f, a) { return { x: f.px + (f.x - f.px) * a, z: f.pz + (f.z - f.pz) * a }; }
  pose(i, alpha, dt = 1 / 60) {
    const sim = this.sim, f = i ? sim.b : sim.a, o = i ? sim.a : sim.b, c = this.chars[i], p = this.rpos(f, alpha), m = f.move ? sim.moves[f.move] : null; let act = null, t = 0, hold = false;
    if (f.state === 'attack' && m) { act = m.anim; t = f.mt / m.dur * m.animDur; }
    else if (f.state === 'hit') { act = f.hitSide > 0 ? 'hitL' : 'hitR'; t = (f.tTot || 0.3) - f.t; }
    else if (f.state === 'stagger') { act = 'hitHeavy'; t = (f.tTot || 0.4) - f.t; }
    else if (f.state === 'gstun') { act = 'blockHit'; t = ((f.tTot || 0.15) - f.t) / (f.tTot || 0.15) * 0.2; }
    else if (f.state === 'ko') { act = 'down'; hold = true; f.koT = (f.koT || 0) + dt; t = f.koT; }
    if (f.state !== 'ko') f.koT = 0;
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw), vx = f.spx || 0, vz = f.spz || 0, vf = vx * fx + vz * fz, vs = -(vx * -fz + vz * fx) * -1, speed = Math.hypot(vx, vz);
    c.root.position.set(p.x, this.arena.floorY, p.z); c.root.rotation.y = f.yaw; void o;
    c.update(f.hitstop > 0 ? dt * 0.04 : dt, { speed, vf, vs, onGround: true, vy: 0, depth: 0, leanF: f.lean, leanR: 0, stance: 1, act, actT: t, actHold: hold, blocking: f.state === 'guard' && f.guard > 0.5, landT: 0 });
    if (c.flash > 0) c.setFlash(Math.max(0, c.flash - dt * 6));
  }
  step(c, sp) { if (sp > 0.4) this.sound('mma_step', Math.min(0.5, 0.15 + sp * 0.08), 1, 0.12); }
  sound(n, vol = 1, rate = 1) { this.audio && this.audio.play(n, { vol, rate, jitter: 0.05 }); this.soundLog = (this.soundLog || []); this.soundLog.push(n); if (this.soundLog.length > 60) this.soundLog.shift(); }
  // ---------- feedback ----------
  mkSparks() { this.sparkPool = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.085, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, opacity: 0 })); m.visible = false; m.renderOrder = 10; this.scene.add(m); this.sparkPool.push({ m, t: 1, dur: 0.25, s: 1 }); } }
  spark(at, kind, dmg = 5) { const s = this.sparkPool.find(x => x.t >= 1) || this.sparkPool[0]; s.t = 0; s.dur = kind === 'guard' ? 0.2 : 0.28; s.s = kind === 'guard' ? 0.8 : 1 + dmg / 10; s.m.material.color.set(kind === 'guard' ? 0x9fb4cc : 0xffe8d0); s.m.position.set(at[0], at[1] + this.arena.floorY - 0.1, at[2]); s.m.visible = true; }
  sparks(dt) { for (const s of this.sparkPool) { if (s.t >= 1) { s.m.visible = false; continue; } s.t = Math.min(1, s.t + dt / s.dur); const k = s.t; s.m.scale.setScalar((0.4 + k * 3.2) * s.s); s.m.material.opacity = (1 - k) * 0.9; s.m.quaternion.copy(this.camera.quaternion); } }
  tag(kind, text, f) { if (!this.hud || !this.tags) return; const v = new THREE.Vector3(f.x, this.arena.floorY + 1.95, f.z).project(this.camera); this.hud.tag(kind, text, (v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight); }
  // ---------- inspection ----------
  latency() { const l = this.lat.slice().sort((a, b) => a - b), s = this.latSim.slice().sort((a, b) => a - b); return { n: l.length, p50: +pct(l, 0.5).toFixed(1), p95: +pct(l, 0.95).toFixed(1), max: +(l[l.length - 1] || 0).toFixed(1), simP50: +pct(s, 0.5).toFixed(1), simP95: +pct(s, 0.95).toFixed(1) }; }
  snapshot() {
    const s = this.sim, fi = f => ({ id: f.id, x: +f.x.toFixed(3), z: +f.z.toFixed(3), yaw: +f.yaw.toFixed(3), hp: +f.hp.toFixed(1), st: +f.st.toFixed(1), state: f.state, move: f.move, mt: +f.mt.toFixed(3), wall: f.wall, stats: { ...f.stats } });
    return { tick: s.tick, time: +s.time.toFixed(3), phase: s.phase, mode: this.mode, over: s.over, level: this.level, seed: this.seed, a: fi(s.a), b: fi(s.b), cameraAngle: +this.cam.ang.toFixed(3), camStep: +this.cam.lastAngStep.toFixed(4), dropped: this.stepper.dropped, steps: this.stepper.steps, latency: this.latency(), hash: s.hash(), drill: this.training?.view(s) || null, trainingResult: this.trainingResult };
  }
  dispose() { this.arena.dispose(); for (const c of this.chars) { this.scene.remove(c.root); c.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose && m.dispose()); }); }
}
export { IDS, TUNING };
