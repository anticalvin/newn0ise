import { FIXED, FixedStepper } from '../../../src/core/engine/clock.js';
// HordeGame: one round-based survival game. It owns its scene and camera (like First Light), reads one input object, and exposes tick(dt) so tests can
// drive it without a renderer loop. Systems, in order each tick: input edges, player movement, gun, zombies, waves, interactions, power-ups, camera, view model, HUD.
// The engine pieces it builds on: waves.js, navgrid.js, gunstate.js, crowd.js, gamefx.js, synthaudio.js, weapondata.js.
import * as THREE from 'three';
import { Waves } from '../../../src/core/waves.js';
import { GunState } from '../../../src/core/gunstate.js';
import { ALL_WEAPON_STATS } from '../../../src/core/weapondata.js';
import { Crowd, neutralPose } from '../../../src/core/crowd.js';
import { GameFX } from '../../../src/core/gamefx.js';
import { SynthAudio } from '../../../src/core/synthaudio.js';
import { HordeMap } from './map.js';
import { ZombieManager } from './zombies.js';
import { ViewModel, makeFlash } from './viewmodel.js';
import { buildGun } from './gunmodel.js';
import { HeroRig, HERO_LOOKS, PLAYER_LOOK } from './humanrig.js';
import { makeBuyDisplay, makeBox, makePower, makeLights, POWERS } from './props.js';
import { WVIEW, BOX_POOL, POINTS, PLAYER, QUALITY } from './data.js';

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const V = () => new THREE.Vector3();

export class HordeGame {
  constructor(o) {
    this.o = o; this.quality = o.quality || 'med'; this.Q = QUALITY[this.quality]; this.rng = mulberry(o.seed ?? 1337); this.view = o.view || 'first'; this.canvas = o.canvas; this.hud = o.hud; this.input = o.input || null; this.headless = !!o.headless;
    this.audio = o.audio || new SynthAudio({ quality: this.quality, muted: !!o.muted }); this.paused = false; this.state = 'play'; this.time = 0; this.aspect = o.aspect || 1; this.inp = this.blankInput(); this.stats = { kills: 0, heads: 0, shots: 0, hits: 0, earned: 0, melee: 0, boards: 0, damage: 0 };
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x04060a); this.scene.fog = new THREE.FogExp2(0x070a10, this.quality === 'low' ? 0.05 : 0.034);
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.05, 140); this.map = new HordeMap(); this.scene.add(this.map.group);
    this.lights = makeLights(this.scene, this.map, this.quality); this.fx = new GameFX(this.scene, { quality: this.quality === 'high' ? 'high' : this.quality === 'low' ? 'low' : 'med', onSound: (n, p) => this.audio.play(n, { pos: p, vol: 0.5 }) });
    this.crowd = new Crowd(this.Q.cap + 2); this.scene.add(this.crowd.group); this.body = new Crowd(1); this.scene.add(this.body.group); this.bodyH = this.body.alloc();
    this.body.setLook(this.bodyH, { shirt: '#3d4438', pants: '#2a2f38', skin: '#a77d62', shoe: '#17130f', hair: '#1c1612', blood: 0, build: [1, 1, 1], hairOn: true });
    this.zm = new ZombieManager({ map: this.map, crowd: this.crowd, rng: this.rng, cap: this.Q.cap, on: (t, z, d) => this.onZombie(t, z, d) });
    this.vm = new ViewModel(); this.tps = {}; this.tpsGun = null;
    this.waves = new Waves({ rounds: o.rounds || 0, maxAlive: Math.min(24, this.Q.cap), onEvent: (t, d) => this.onWave(t, d) }, this.rng);
    this.buys = this.map.L.buys.map(b => { const g = makeBuyDisplay(b, ALL_WEAPON_STATS[b.weapon].name); this.scene.add(g); return { ...b, group: g }; });
    this.box = { ...this.map.L.box, ...makeBox(), state: 'closed', t: 0, weapon: null, preview: null, previewId: null }; this.box.group.position.set(this.box.x, 0, this.box.z); this.box.group.rotation.y = Math.atan2(this.box.nx, this.box.nz) + Math.PI / 2; this.scene.add(this.box.group);
    this.powerups = []; this.powerT = { insta: 0, double: 0 }; this.dropsThisRound = 0; this.hitDirs = [];
    this.heroes = { player: null, pool: [], ready: 0, off: false }; this.P = null; this.reset(); this.setView(this.view, true);
    this.audio.prewarm(['shot_pistol', 'shot_rifle', 'shot_smg', 'shot_shotgun', 'shot_revolver', 'click', 'magout', 'magin', 'bolt', 'pump', 'shell', 'step', 'hit', 'headshot', 'hurt', 'board', 'hammer', 'groan0', 'groan1', 'groan2', 'groan3', 'chime', 'roundend', 'cash', 'thump', 'swing', 'heart']);
  }
  blankInput() { return { move: { x: 0, z: 0 }, look: { x: 0, y: 0 }, held: { fire: false, ads: false, sprint: false, crouch: false, use: false }, pressed: {}, device: 'keyboard' }; }
  // ---------- state ----------
  reset() {
    const L = this.map.L;
    this.pendingPress = {};
    this.clock = new FixedStepper(() => {
      const sampled = this.inp;
      this.inp = { ...sampled, pressed: this.pendingPress };
      this.pendingPress = {};
      try { this.tick(FIXED, true); } finally { this.inp = sampled; }
    }, { maxFrame: .1 });
    this.zm.clear(); this.fx.clear(); for (const g of this.map.gates) g.boards = g.max; this.map.refreshBoards(); this.waves.reset(); this.time = 0; this.state = 'play'; this.paused = false;
    for (const p of this.powerups) this.scene.remove(p.mesh); this.powerups.length = 0; this.powerT = { insta: 0, double: 0 }; this.box.state = 'closed'; this.box.t = 0; if (this.box.preview) { this.scene.remove(this.box.preview); this.box.preview = null; this.box.previewId = null; }
    this.stats = { kills: 0, heads: 0, shots: 0, hits: 0, earned: 0, melee: 0, boards: 0, damage: 0 };
    this.P = { x: L.player.x, z: L.player.z, y: 0, vx: 0, vz: 0, yaw: L.player.yaw, pitch: 0, hp: PLAYER.hp, max: PLAYER.hp, crouch: 0, sprint: false, step: 0, hurtT: 99, alive: true, points: POINTS.start, guns: [this.makeGun('pistol'), null], cur: 0, rec: { p: 0, y: 0, pv: 0, yv: 0 }, meleeT: 0, melee: 0, bodyYaw: L.player.yaw + Math.PI, phase: 0, cover: null, side: 1, sideS: 1, speed: 0, deadT: 0, hold: 0, swap: null, heartT: 0, shake: 0, bobY: 0, ads: 0, useWas: false, fireWas: false, sound: { mo: false, mi: false, bo: false } };
    this.vm.equip('pistol'); this.syncTpsGun(); this.nav(); this.updateHud(true);
    if (this.hud) { this.hud.hideMenu(); this.hud.setRound(0); }
  }
  makeGun(id) { const v = WVIEW[id] || {}, g = new GunState(id, ALL_WEAPON_STATS[id], { adsTime: v.adsTime, swapTime: v.swapTime, bloom: v.bloom ?? 0.003, bloomMax: v.bloomMax ?? 0.04, recoil: v.recoil, commit: v.commit ?? 0.62, perShell: !!v.perShell, shellTime: v.shellTime ?? 0.42 }); g.on((t, d) => this.onGun(g, t, d)); return g; }
  get gun() { return this.P.guns[this.P.cur]; }
  get hp() { return this.P.hp; }
  get points() { return this.P.points; }
  nav() { this.flowT = 0; this.map.nav.flow(this.P.x, this.P.z); }
  setView(v, quiet) {
    this.view = v; const first = v === 'first'; this.vm.setVisible(first); this.body.group.visible = !first && !this.heroes.player; if (this.heroes.player) this.heroes.player.root.visible = !first; if (this.tpsGun) this.tpsGun.group.visible = !first;
    if (this.hud) { this.hud.setView(v); } if (!quiet && this.hud) this.hud.toast(first ? 'First person' : 'Third person');
  }
  toggleView() { this.setView(this.view === 'first' ? 'third' : 'first'); }
  syncTpsGun() {
    const id = this.gun.id; if (this.tpsGun && this.tpsGun.id === id) return; if (this.tpsGun) this.scene.remove(this.tpsGun.group);
    this.tpsGun = this.tps[id] || (this.tps[id] = (() => { const m = buildGun(id); m.flash = makeFlash(this.vm.flashTex); m.parts.muzzle.add(m.flash); return m; })()); this.scene.add(this.tpsGun.group); this.tpsGun.group.visible = this.view === 'third';
  }
  // ---------- hero rigs (MakeHuman skinned characters) ----------
  async loadHeroes(n = 2, base = 'assets/human/') {
    if (this.heroes.loading) return; this.heroes.loading = true; const order = [['pool', 0], ['player'], ...Array.from({ length: n - 1 }, (_, i) => ['pool', i + 1])];
    for (const [kind, i] of order) {
      if (this.disposed || this.heroes.off) return;
      try { const rig = await HeroRig.create(kind === 'player' ? PLAYER_LOOK : HERO_LOOKS[i % HERO_LOOKS.length], base); if (this.disposed) { rig.dispose(); return; } this.scene.add(rig.root); if (kind === 'player') { this.heroes.player = rig; this.body.group.visible = false; } else { this.heroes.pool.push(rig); } this.heroes.ready++; this.o.on && this.o.on('hero.ready', { kind, ready: this.heroes.ready }); }
      catch (e) { console.warn('hero rig failed:', e.message); this.heroes.off = true; this.heroes.error = e.message; return; }
    }
  }
  heroSync() {
    const H = this.heroes; if (!H.pool.length) return; const near = this.zm.list.filter(z => z.handle >= 0 && (z._d ?? 99) < 9 && !(z.dead && z.t > 6)).sort((a, b) => a._d - b._d);
    for (const rig of H.pool) { const z = this.zm.list.find(q => q.hero === rig); if (z && (z._d > 12 || (z.dead && z.t > 6) || z.handle < 0)) { z.hero = null; rig.id = -1; rig.hide(); } else if (!z && rig.id !== -1) { rig.id = -1; rig.hide(); } }
    for (const z of near) { if (z.hero) continue; const free = H.pool.find(r => r.id === -1); if (!free) break; z.hero = free; free.id = z.id; }
    for (const z of this.zm.list) if (z.hero) { const s = z.scale; z.hero.set(z.x, z.y - z.sink, z.z, z.yaw, z.pose); z.hero.root.scale.setScalar(s); }
  }
  // ---------- events ----------
  onWave(t, d) {
    if (t === 'round.start') { this.dropsThisRound = 0; this.audio.play('chime', { vol: 0.7, jitter: 0 }); this.hud && (this.hud.banner('Round ' + d.round, d.round === 1 ? 'Survive' : d.count + ' enemies'), this.hud.setRound(d.round)); this.o.on && this.o.on('round.start', d); }
    else if (t === 'round.end') { this.audio.play('roundend', { vol: 0.6, jitter: 0 }); this.hud && this.hud.banner('Round ' + d.round + ' clear', 'Next round soon', 2600); this.o.on && this.o.on('round.end', d); }
    else if (t === 'game.over') { this.state = 'over'; this.o.on && this.o.on('game.over', d); }
    else if (t === 'game.won') { this.state = 'won'; this.o.on && this.o.on('game.won', d); this.showEnd(true); }
  }
  onGun(g, t, d) {
    if (g !== this.gun) return;
    if (t === 'dry') this.audio.play('click', { vol: 0.5, jitter: 0.02 });
    else if (t === 'reload.start') { const s = this.P.sound; s.mo = s.mi = s.bo = false; if (g.v.perShell) this.audio.play('pump', { vol: 0.5 }); }
    else if (t === 'reload.shell') this.audio.play('shell', { vol: 0.5 });
    else if (t === 'reload.cancel') this.vm.s.kickV += 0.2;
  }
  onZombie(t, z, d) {
    const A = this.audio, P = this.P, pos = { x: z.x, y: z.cy, z: z.z };
    if (t === 'spawn') return;
    if (t === 'groan') { A.play('groan' + (z.id % 4), { pos, vol: 0.55 + (z.sc >= 2 ? 0.15 : 0), rate: 0.9 + (z.sc * 0.05) }); }
    else if (t === 'board') { this.map.refreshBoards(); A.play('board', { pos: { x: d.x, y: 1.4, z: d.z }, vol: 0.9 }); this.P.shake = Math.max(this.P.shake, 0.25 * clamp(1 - Math.hypot(d.x - P.x, d.z - P.z) / 18, 0, 1)); }
    else if (t === 'attack') this.hurtPlayer(PLAYER.zombieDamage, z);
    else if (t === 'hurt') { A.play('hit', { pos, vol: 0.5 }); if (d.limb) this.hud && 0; }
    else if (t === 'kill') this.onKill(z, d);
  }
  onKill(z, d, melee = false) {
    const st = this.stats; st.kills++; if (d.headshot) st.heads++; const pts = (melee ? POINTS.melee : d.headshot ? POINTS.head : POINTS.kill) * (this.powerT.double > 0 ? 2 : 1); this.award(pts); this.waves.kill();
    const pos = { x: z.x, y: z.cy, z: z.z }; this.audio.play(d.headshot ? 'headshot' : 'thump', { pos, vol: 0.8 });
    const dir = new THREE.Vector3(0, 0.6, 0); this.fx.burst(new THREE.Vector3(z.x, z.cy + 0.3, z.z), dir, d.headshot ? 26 : 14, { speed: d.headshot ? 3.2 : 2, spread: 2.2, up: 2.2, life: 0.8, size: 0.05 });
    this.fx.decal('splat', new THREE.Vector3(z.x + (this.rng() - 0.5) * 0.5, 0, z.z + (this.rng() - 0.5) * 0.5), new THREE.Vector3(0, 1, 0), 0.7 + this.rng() * 0.5);
    if (this.dropsThisRound < 3 && this.rng() < 0.045) this.dropPower(z.x, z.z);
    this.o.on && this.o.on('kill', { head: d.headshot, id: z.id });
  }
  award(n) { this.P.points += n; this.stats.earned += n; }
  hurtPlayer(dmg, z) {
    const P = this.P; if (!P.alive) return; P.hp -= dmg; P.hurtT = 0; this.stats.damage += dmg; this.audio.play('hurt', { vol: 0.9, jitter: 0.05 });
    const a = Math.atan2(z.x - P.x, z.z - P.z) - (P.yaw + Math.PI), rel = wrap(a); this.hud && this.hud.hurt(dmg, -rel); P.rec.pv += 2.0; P.shake = Math.max(P.shake, 0.6);
    if (P.hp <= 0) { P.hp = 0; P.alive = false; P.deadT = 0; this.waves.fail(); this.o.on && this.o.on('player.down', { round: this.waves.round }); }
  }
  // ---------- input and frame ----------
  setInput(i) { this.inp = i; }
  // one rendered frame: poll input once, apply look, run fixed ticks
  frame(dt) {
    if (this.manual) return;   // tests step the simulation by hand
    const inp = this.input ? this.input.poll(dt) : this.inp; this.inp = inp; if (this.state === 'play' && !this.paused && this.P.alive) { this.look(inp.look.x, inp.look.y); } this.lookDelta = { x: inp.look.x, y: inp.look.y };
    if (inp.pressed.pause) this.togglePause();
    if (!this.paused) for (const [key, pressed] of Object.entries(inp.pressed)) if (pressed) this.pendingPress[key] = true;
    this.clock.advance(dt);
  }
  look(dx, dy) { const P = this.P, k = 1 - this.gun.ads * 0.45; P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.45, 1.45); }
  togglePause() {
    if (this.state !== 'play' || !this.P.alive) return; this.paused = !this.paused;
    if (this.paused) { this.hud && this.hud.showMenu('Paused', 'Horde', [['Round', this.waves.round], ['Points', this.P.points], ['Kills', this.stats.kills]], [{ label: 'Resume', primary: true, run: () => this.togglePause() }, { label: this.view === 'first' ? 'Switch to third person' : 'Switch to first person', run: () => { this.toggleView(); this.togglePause(); } }, { label: 'Restart', run: () => { this.reset(); } }, { label: 'Exit to menu', run: () => this.o.exit && this.o.exit() }]); this.o.on && this.o.on('pause', true); }
    else { this.hud && this.hud.hideMenu(); this.o.on && this.o.on('pause', false); }
  }
  showEnd(won) {
    const s = this.stats; this.hud && this.hud.showMenu(won ? 'Survived' : 'You went down', won ? 'All rounds cleared' : 'Round ' + this.waves.round, [['Rounds', this.waves.round], ['Kills', s.kills], ['Headshots', s.heads], ['Points earned', s.earned], ['Accuracy', s.shots ? Math.round(s.hits / s.shots * 100) + '%' : '0%']], [{ label: 'Restart', primary: true, run: () => this.reset() }, { label: 'Exit to menu', run: () => this.o.exit && this.o.exit() }]);
  }
  // ---------- the simulation tick ----------
  tick(dt, edges = true) {
    const P = this.P, inp = this.inp, A = this.audio; this.time += dt;
    if (this.paused) { this.finishFrame(dt); return; }
    if (this.state === 'over') { P.deadT += dt; if (P.deadT > 2.2 && !this.endShown) { this.endShown = true; this.showEnd(false); } }
    else this.endShown = false;
    const alive = P.alive && this.state === 'play', H = inp.held, pr = edges ? inp.pressed : {};
    if (pr.view) this.toggleView(); if (pr.shoulder) P.side = -P.side;
    const gun = this.gun;
    // ---- movement ----
    const mv = alive ? inp.move : { x: 0, z: 0 }, ml = Math.hypot(mv.x, mv.z), want = H.crouch && alive ? 1 : 0; P.crouch = damp(P.crouch, want, 12, dt);
    const sprint = alive && H.sprint && mv.z > 0.35 && !H.crouch && !(H.ads && gun.ads > 0.4) && !(H.fire && gun.mag > 0 && gun.cool > 0.05); P.sprint = sprint;
    let sp = PLAYER.walk; if (sprint) sp = PLAYER.sprint; else if (P.crouch > 0.5) sp = PLAYER.crouch; else if (gun.ads > 0.5) sp = PLAYER.ads; sp *= (WVIEW[gun.id] || {}).move ?? 1; if (gun.reloading && !gun.v.perShell) sp *= 0.92; if (P.cover) sp = Math.min(sp, 1.6);
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    let tvx = (fx * mv.z + rx * mv.x) * sp, tvz = (fz * mv.z + rz * mv.x) * sp;
    // cover (third person): crouch next to low cover and you hug it; movement into it is cancelled
    if (alive && this.view === 'third' && H.crouch) { const c = this.map.coverAt(P.x, P.z, fx * (mv.z > 0 ? 1 : 0) + (ml < 0.1 ? fx : 0) + tvx * 0.1, fz * (mv.z > 0 ? 1 : 0) + (ml < 0.1 ? fz : 0) + tvz * 0.1, 1.0); P.cover = c || (P.cover && H.crouch && this.map.coverAt(P.x, P.z, -P.cover.nx, -P.cover.nz, 1.1)) || null; if (P.cover) { const into = tvx * -P.cover.nx + tvz * -P.cover.nz; if (into > 0) { tvx += P.cover.nx * into; tvz += P.cover.nz * into; } } } else P.cover = null;
    P.vx = damp(P.vx, tvx, sprint ? 7 : 11, dt); P.vz = damp(P.vz, tvz, sprint ? 7 : 11, dt); const q = { x: P.x + P.vx * dt, z: P.z + P.vz * dt }; this.map.resolve(q, PLAYER.radius, true);
    for (const z of this.zm.list) if (!z.dead) { const dx = q.x - z.x, dz = q.z - z.z, d = Math.hypot(dx, dz), m = PLAYER.radius + 0.36; if (d < m && d > 1e-4) { q.x += dx / d * (m - d) * 0.55; q.z += dz / d * (m - d) * 0.55; z.x -= dx / d * (m - d) * 0.45; z.z -= dz / d * (m - d) * 0.45; } }
    this.map.resolve(q, PLAYER.radius, true); P.x = q.x; P.z = q.z; P.speed = Math.hypot(P.vx, P.vz);
    P.step += P.speed * dt; const stride = sprint ? 2.5 : P.crouch > 0.5 ? 1.3 : 1.9; if (P.step > stride && P.speed > 0.8) { P.step = 0; A.play('step', { vol: sprint ? 0.5 : P.crouch > 0.5 ? 0.18 : 0.32, rate: 0.85 + this.rng() * 0.3 }); }
    P.phase += P.speed * dt / 0.7; P.hurtT += dt; if (alive && P.hurtT > PLAYER.regenDelay && P.hp < P.max) P.hp = Math.min(P.max, P.hp + PLAYER.regenRate * dt);
    if (alive && P.hp < P.max * 0.35) { P.heartT -= dt; if (P.heartT <= 0) { P.heartT = 0.95; A.play('heart', { vol: 0.8, jitter: 0 }); } }
    // ---- weapon ----
    P.meleeT = Math.max(0, P.meleeT - dt);
    if (alive) {
      if (P.swap) { P.swap.t += dt / (gun.v.swapTime * 0.5); if (P.swap.phase === 0 && P.swap.t >= 1) { P.swap.phase = 1; P.swap.t = 0; P.cur = P.swap.to; this.vm.equip(this.gun.id); this.syncTpsGun(); this.gun.swapIn(); } else if (P.swap.phase === 1 && P.swap.t >= 1) P.swap = null; }
      const g2 = this.gun;
      if (pr.reload && !P.swap && !sprint) g2.reload(); if (sprint && g2.reloading && !g2.v.perShell) g2.cancelReload();
      if ((pr.swap || pr.slot1 || pr.slot2) && !P.swap && P.guns[1]) { const to = pr.slot1 ? 0 : pr.slot2 ? 1 : 1 - P.cur; if (to !== P.cur) { g2.swapOut(); P.swap = { t: 0, phase: 0, to }; } }
      g2.update(dt, H.ads && !sprint && !P.swap, P.speed > 0.5);
      if (pr.melee && P.meleeT <= 0 && !P.swap) this.melee();
      if (P.melee > 0) { P.melee -= dt; if (P.melee <= 0) this.meleeHit(); }
      const trigger = H.fire, canSemi = trigger && !P.fireWas, wantShot = g2.s.auto ? trigger : canSemi; P.fireWas = trigger;
      if (wantShot && !P.swap && P.melee <= 0) this.fire(g2, sprint);
      if (g2.reloading) { const rt = g2.reloadT, s = P.sound; if (!g2.v.perShell) { if (!s.mo && rt > 0.2) { s.mo = true; A.play('magout', { vol: 0.6 }); } if (!s.mi && rt > g2.v.commit - 0.08) { s.mi = true; A.play('magin', { vol: 0.7 }); } if (!s.bo && rt > 0.84 && g2.s.name !== 'Magnum') { s.bo = true; A.play('bolt', { vol: 0.6 }); } } }
      if (g2.empty && !g2.reloading && !P.swap && g2.reserve > 0 && !trigger && this.autoReloadT > 0.35) g2.reload(); this.autoReloadT = g2.empty ? (this.autoReloadT || 0) + dt : 0;
    } else { for (const g of P.guns) if (g) g.update(dt, false, false); }
    // recoil spring: pitch and yaw offsets of the view that return to zero (the "recovery")
    const R = P.rec; R.pv += (-R.p * 120 - R.pv * 15) * dt; R.p += R.pv * dt; R.yv += (-R.y * 110 - R.yv * 14) * dt; R.y += R.yv * dt; P.shake = Math.max(0, P.shake - dt * 2.4);
    // ---- world ----
    this.flowT -= dt; if (this.flowT <= 0 && alive) { this.flowT = 0.25; this.map.nav.flow(P.x, P.z); }
    for (const g of this.map.gates) { g.hold = this.zm.list.some(z => z.gate === g && z.state === 'tear') ? (g.hold || 0) + dt : 0; }
    this.zm.update(dt, { x: P.x, z: P.z, alive });
    if (this.state === 'play') { const spawns = this.map.L.spawns.filter(s => Math.hypot(s[0] - P.x, s[1] - P.z) > 13); for (const req of this.waves.tick(dt, this.zm.alive)) { const z = this.zm.spawn(req, spawns.length ? spawns : this.map.L.spawns); if (!z) { this.waves.budget++; this.waves.spawned--; this.waves.alive = Math.max(0, this.waves.alive); break; } } }
    this.interact(dt, alive, H, pr); this.powerTick(dt);
    for (const k of ['insta', 'double']) this.powerT[k] = Math.max(0, this.powerT[k] - dt);
    this.boxTick(dt);
    this.finishFrame(dt);
  }
  finishFrame(dt) {
    const P = this.P, A = this.audio; this.fx.update(dt, 0); this.heroSync(); this.crowd.flush(); this.camUpdate(dt); this.vmUpdate(dt); this.bodyUpdate(dt); this.lightsUpdate(dt);
    const f = this.camFwd || V(); A.listener({ x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z }, f);
    if (this.hud) this.updateHud(false, dt);
  }
  // ---------- shooting ----------
  aimBasis(out) { const P = this.P, yaw = P.yaw + P.rec.y, pitch = P.pitch + P.rec.p, cp = Math.cos(pitch); out.fwd = (out.fwd || V()).set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp); out.right = (out.right || V()).set(Math.cos(yaw), 0, -Math.sin(yaw)); out.up = (out.up || V()).crossVectors(out.right, out.fwd).normalize(); return out; }
  trace(o, d, maxT) {
    let best = { kind: 'none', t: maxT }; const mh = this.map.raycast(o, d, maxT); if (mh) best = { kind: mh.kind === 'ground' ? 'ground' : 'wall', t: mh.t, n: mh };
    for (const z of this.zm.list) { if (z.dead && z.fall < 0.2) continue; const dx = z.x - o.x, dz = z.z - o.z, tc = dx * d.x + dz * d.z; if (tc < -1.5 || tc > best.t + 1.5) continue; const px = dx - d.x * tc, pz = dz - d.z * tc; if (px * px + pz * pz > 2.6) continue; const h = z.raycast(o, d, best.t); if (h && h.t < best.t) best = { kind: 'zombie', t: h.t, z, zone: h.zone }; }
    return best;
  }
  muzzleOrigin(out) {
    if (this.view === 'first') { out.copy(this.camera.position); return out; }
    const P = this.P, fx = -Math.sin(P.bodyYaw + Math.PI), fz = -Math.cos(P.bodyYaw + Math.PI); const c = 1 - P.crouch * 0.4; return out.set(P.x - fx * 0.0 + Math.cos(P.yaw) * 0.18 * P.sideS, 1.38 * c, P.z + -Math.sin(P.yaw) * 0.18 * P.sideS).addScaledVector(this.aimFwdTps || V(), 0.55);
  }
  fire(gun, sprint) {
    const P = this.P, res = gun.fire(this.rng, P.speed > 0.8, sprint); if (!res) return; if (res.dry) return;
    const A = this.audio, id = gun.id, B = this.aimBasis(this._b || (this._b = {})); this.stats.shots++; const o = V(), end = V();
    let dir0 = V();
    if (this.view === 'first') { o.copy(this.camera.position); dir0.copy(B.fwd); }
    else { // third person: the bullet goes from the muzzle to whatever the screen centre points at
      const cf = this.camFwd, ct = this.trace(this.camera.position, cf, 90); const tp = V().copy(this.camera.position).addScaledVector(cf, ct.t); o.copy(this.tpsGun.parts.muzzle.getWorldPosition(V())); dir0.subVectors(tp, o); if (dir0.lengthSq() < 0.5) dir0.copy(cf); dir0.normalize();
    }
    const right = V().crossVectors(dir0, new THREE.Vector3(0, 1, 0)).normalize(), up = V().crossVectors(right, dir0).normalize(); const hits = new Map(); let anyHit = false, mark = null;
    for (const [ax, ay] of res.pellets) {
      const d = V().copy(dir0).addScaledVector(right, ax).addScaledVector(up, ay).normalize(), r = this.trace(o, d, gun.s.range); end.copy(o).addScaledVector(d, r.t);
      if (r.kind === 'zombie') { const fall = gun.s.pellets > 1 ? Math.max(0.25, 1 - r.t / gun.s.range) : 1; let e = hits.get(r.z); if (!e) hits.set(r.z, e = { z: r.z, dmg: 0, head: false, zone: r.zone, at: end.clone(), n: 0 }); const res2 = this.zm.damage(r.z, gun.s.dmg * fall, r.zone, { insta: this.powerT.insta > 0 }); e.dmg += res2.dmg; e.n++; e.killed = e.killed || res2.killed; e.head = e.head || r.zone === 'head'; e.at.copy(end); anyHit = true; this.fx.burst(end, d.clone().negate(), r.zone === 'head' ? 8 : 5, { speed: 2.4, spread: 1.6, up: 0.8, life: 0.45, size: 0.035 }); if (r.z.alive || r.z.fall < 0.2) r.z.hitDir = Math.atan2(d.x, d.z); r.z.vx += d.x * 0.25; r.z.vz += d.z * 0.25; }
      else if (r.kind === 'wall' || r.kind === 'ground') { const n = r.n ? new THREE.Vector3(r.n.nx, r.n.ny, r.n.nz) : new THREE.Vector3(0, 1, 0); if (r.kind === 'wall') this.fx.decal('hole', end, n, 0.07); this.fx.burst(end, n, 4, { spark: true, speed: 2.5, spread: 1.4, up: 0.6, life: 0.25, size: 0.025 }); }
      if (gun.s.pellets === 1 || this.stats.shots % 2 === 0) this.fx.tracer(this.tracerStart(o), end);
    }
    for (const e of hits.values()) { this.stats.hits++; if (!e.killed) this.award(POINTS.hit * (this.powerT.double > 0 ? 2 : 1)); else this.stats.hits += 0; if (e.killed) mark = 'kill'; else if (e.head && mark !== 'kill') mark = 'head'; else if (!mark) mark = 'hit'; if (!e.killed) A.play(e.head ? 'headshot' : 'hit', { pos: { x: e.at.x, y: e.at.y, z: e.at.z }, vol: 0.6 }); }
    if (mark && this.hud) this.hud.hitMark(mark); if (mark === 'kill' || mark === 'head') A.play('cash', { vol: 0.3, jitter: 0 });
    // feel: view kick, view model, flash, shell, sound
    const k = res.kick, deg = Math.PI / 180; P.rec.pv += k[0] * deg * 55 * (this.view === 'third' ? 0.5 : 1); P.rec.yv += k[1] * deg * 55; this.vm.fire(k[0] * 0.5); A.play('shot_' + id, { vol: 0.9, jitter: 0.03 });
    this.flashAt(o, gun); if (gun.id === 'shotgun') setTimeout(() => this.pumpFx(), 0);
    this.ejectShell(gun); this.o.on && this.o.on('fire', { id, hits: hits.size });
  }
  tracerStart(o) { return this.view === 'first' ? this.camera.localToWorld(V().set(0.12, -0.1, -0.7)) : o; }
  pumpFx() { if (this.gun.id === 'shotgun') { this.pumpT = 0.2; } }
  flashAt(o, gun) {
    const m = this.lights.muzzle; this.muzzleT = 0.06; const p = this.view === 'first' ? this.camera.localToWorld(V().copy(this.vm.muzzleWorld)) : this.tpsGun.parts.muzzle.getWorldPosition(V()); m.position.copy(p); m.intensity = 90 * (gun.id === 'shotgun' ? 1.4 : 1); m.visible = true;
    if (this.view === 'third') { this.tpsGun.flash.visible = true; this.tpsGun.flash.rotation.z = this.rng() * 6; this.flashOff = 0.05; }
  }
  ejectShell(gun) {
    const spec = (this.view === 'first' ? this.vm.cur : this.tpsGun).shell; if (gun.id === 'shotgun' || gun.id === 'revolver') return;   // a pump gun ejects on the pump, a revolver keeps its brass
    const e = this.view === 'first' ? this.camera.localToWorld(V().copy(this.vm.ejectWorld)) : this.tpsGun.parts.eject.getWorldPosition(V()), B = this._b; const v = V().copy(B.right).multiplyScalar(1.6 + this.rng() * 0.8).addScaledVector(B.up, 1.2 + this.rng() * 0.8).addScaledVector(B.fwd, -0.3 + (this.rng() - 0.5) * 0.6); v.x += this.P.vx * 0.5; v.z += this.P.vz * 0.5;
    this.fx.shell(e, v, spec);
  }
  melee() { const P = this.P; P.meleeT = 0.85; P.melee = 0.16; this.vm.s.kickV -= 1.4; this.vm.s.kickPV += 4; this.audio.play('swing', { vol: 0.7 }); }
  meleeHit() {
    const P = this.P, B = this.aimBasis(this._b || (this._b = {})); let best = null, bd = 9; for (const z of this.zm.list) { if (z.dead) continue; const dx = z.x - P.x, dz = z.z - P.z, d = Math.hypot(dx, dz); if (d > PLAYER.meleeReach + 0.35) continue; const dot = (dx * B.fwd.x + dz * B.fwd.z) / (d || 1) / Math.max(0.2, Math.hypot(B.fwd.x, B.fwd.z)); if (dot < 0.55) continue; if (d < bd) { bd = d; best = z; } }
    if (!best) return; this.stats.melee++; const r = this.zm.damage(best, PLAYER.meleeDamage, 'torso', { insta: this.powerT.insta > 0 }); this.hud && this.hud.hitMark(r.killed ? 'kill' : 'hit'); this.audio.play('hit', { vol: 0.9 }); if (r.killed) { /* kill handled in onZombie as a normal kill; melee bonus */ this.award(POINTS.melee - POINTS.kill); } else { this.award(POINTS.hit); best.stagger = 0.5; best.vx += B.fwd.x * 2; best.vz += B.fwd.z * 2; }
  }
  // ---------- interactions: buy, box, boards ----------
  nearest() {
    const P = this.P; let best = null, bd = 99;
    for (const b of this.buys) { const d = Math.hypot(b.x - P.x, b.z - P.z); if (d < 1.9 && d < bd) { const has = P.guns.find(g => g && g.id === b.weapon); const cost = has ? Math.floor(b.cost / 2) : b.cost; best = { kind: 'buy', b, cost, has, text: (has ? 'Ammo ' : 'Buy ') + ALL_WEAPON_STATS[b.weapon].name + '  ' + cost }; bd = d; } }
    const bx = this.box, dB = Math.hypot(bx.x - P.x, bx.z - P.z);
    if (dB < 2.1 && dB < bd) { if (bx.state === 'closed') best = { kind: 'box', text: 'Mystery box  ' + bx.cost, cost: bx.cost }; else if (bx.state === 'ready') best = { kind: 'take', text: 'Take ' + ALL_WEAPON_STATS[bx.weapon].name }; else best = { kind: 'wait', text: 'Mystery box' }; bd = dB; }
    for (const g of this.map.gates) { const d = Math.hypot(g.x - P.x, g.z - P.z); if (d < 2.0 && d < bd && g.boards < g.max && g.hold === 0) { best = { kind: 'board', g, text: 'Hold F to rebuild' }; bd = d; } }
    return best;
  }
  interact(dt, alive, H, pr) {
    const P = this.P; this.target = alive ? this.nearest() : null; const t = this.target, tap = H.use && !P.useWas; P.useWas = H.use || pr.use;
    if (!t) { P.hold = 0; return; }
    if (t.kind === 'board') { if (H.use) { P.hold += dt; if (P.hold >= 0.8) { P.hold = 0; t.g.boards++; this.map.refreshBoards(); this.award(POINTS.board); this.stats.boards++; this.audio.play('hammer', { pos: { x: t.g.x, y: 1.4, z: t.g.z }, vol: 0.9 }); this.o.on && this.o.on('board.repair', { id: t.g.id }); } } else P.hold = 0; return; }
    P.hold = 0; if (!(tap || pr.use)) return;
    if (t.kind === 'buy') { if (P.points < t.cost) { this.deny(); return; } const b = t.b; if (t.has) { if (t.has.reserve >= t.has.s.reserve && t.has.mag >= t.has.s.mag) { this.hud && this.hud.toast('Ammo full'); return; } P.points -= t.cost; t.has.refill(); this.audio.play('cash', { vol: 0.6, jitter: 0 }); this.audio.play('magin', { vol: 0.6 }); } else { P.points -= t.cost; this.give(b.weapon); this.audio.play('cash', { vol: 0.6, jitter: 0 }); } this.o.on && this.o.on('buy', { weapon: b.weapon, cost: t.cost }); }
    else if (t.kind === 'box') { if (P.points < t.cost) { this.deny(); return; } P.points -= t.cost; this.openBox(); }
    else if (t.kind === 'take') { this.give(this.box.weapon); this.closeBox(); }
  }
  deny() { this.audio.play('click', { vol: 0.6 }); this.hud && this.hud.toast('Not enough points'); this.o.on && this.o.on('deny'); }
  give(id) {
    const P = this.P, have = P.guns.findIndex(g => g && g.id === id); if (have >= 0) { P.guns[have].refill(); return have; }
    const slot = P.guns[1] ? P.cur : 1; P.guns[slot] = this.makeGun(id); if (slot !== P.cur) { this.gun.swapOut(); P.swap = { t: 0, phase: 0, to: slot }; } else { this.vm.equip(id); this.syncTpsGun(); P.guns[slot].swapIn(); } return slot;
  }
  openBox() { const b = this.box; b.state = 'spin'; b.t = 0; b.weapon = BOX_POOL[Math.floor(this.rng() * BOX_POOL.length)]; this.audio.play('boxjingle', { pos: { x: b.x, y: 1, z: b.z }, vol: 0.9, jitter: 0 }); this.o.on && this.o.on('box.open', { weapon: b.weapon }); }
  closeBox() { const b = this.box; b.state = 'closed'; b.t = 0; if (b.preview) { this.scene.remove(b.preview); b.preview = null; b.previewId = null; } }
  boxTick(dt) {
    const b = this.box; b.t += dt; const open = b.state === 'spin' || b.state === 'ready';
    b.lid.rotation.x = damp(b.lid.rotation.x, open ? -1.2 : 0, 7, dt); b.glow.opacity = damp(b.glow.opacity, open ? 0.32 : 0, 6, dt);
    if (b.state === 'spin') { const id = b.t > 3.2 ? b.weapon : BOX_POOL[Math.floor(b.t * 7) % BOX_POOL.length]; this.boxPreview(id); if (b.t > 3.6) { b.state = 'ready'; b.t = 0; } }
    else if (b.state === 'ready') { this.boxPreview(b.weapon); if (b.t > 9) this.closeBox(); }
    if (b.preview) { b.preview.rotation.y += dt * 1.6; b.preview.position.y = 1.5 + Math.sin(this.time * 2) * 0.05; }
  }
  boxPreview(id) { const b = this.box; if (b.previewId === id) return; if (b.preview) this.scene.remove(b.preview); const m = buildGun(id); m.group.scale.setScalar(1.6); b.preview = new THREE.Group(); b.preview.add(m.group); m.group.rotation.y = Math.PI / 2; b.preview.position.set(b.x, 1.5, b.z); this.scene.add(b.preview); b.previewId = id; }
  // ---------- power-ups ----------
  dropPower(x, z) { const types = Object.keys(POWERS), type = types[Math.floor(this.rng() * types.length)], mesh = makePower(type); mesh.position.set(x, 0.8, z); this.scene.add(mesh); this.powerups.push({ type, mesh, x, z, t: 24 }); this.dropsThisRound++; }
  powerTick(dt) {
    const P = this.P; for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i]; p.t -= dt; p.mesh.rotation.y += dt * 2; p.mesh.position.y = 0.8 + Math.sin(this.time * 3 + i) * 0.1; p.mesh.visible = p.t > 5 || Math.floor(p.t * 6) % 2 === 0;
      if (p.t <= 0) { this.scene.remove(p.mesh); this.powerups.splice(i, 1); continue; }
      if (P.alive && Math.hypot(p.x - P.x, p.z - P.z) < 1.3) { this.applyPower(p.type); this.scene.remove(p.mesh); this.powerups.splice(i, 1); }
    }
  }
  applyPower(type) {
    const P = this.P, info = POWERS[type]; this.hud && this.hud.toast(info.label, 2000); this.audio.play('chime', { vol: 0.5, jitter: 0 });
    if (type === 'maxammo') for (const g of P.guns) g && g.refill(); else if (type === 'insta') this.powerT.insta = info.timed; else if (type === 'double') this.powerT.double = info.timed;
    else if (type === 'nuke') { for (const z of [...this.zm.list]) if (!z.dead) { this.zm.damage(z, 1e9, 'torso', { insta: true }); } this.award(POINTS.nuke); this.P.shake = 1; }
    this.o.on && this.o.on('power', { type });
  }
  // ---------- camera ----------
  fov(aspect) { const h = 88 * Math.PI / 180, v = 2 * Math.atan(Math.tan(h / 2) / Math.max(0.3, aspect)); return clamp(v * 180 / Math.PI, 58, 100); }
  camUpdate(dt) {
    const P = this.P, cam = this.camera, aspect = this.aspect, gun = this.gun, ads = gun.ads, zoom = 1 + ((WVIEW[gun.id] || {}).zoom - 1 || 0.3) * ads; cam.aspect = aspect;
    const base = this.fov(aspect), vf = 2 * Math.atan(Math.tan(base * Math.PI / 360) / zoom) * 180 / Math.PI + (P.sprint ? 3 : 0) * (1 - ads); cam.fov = damp(cam.fov, vf, 14, dt); cam.updateProjectionMatrix();
    P.sideS = damp(P.sideS, P.side, 9, dt); const yaw = P.yaw + P.rec.y, pitch = P.pitch + P.rec.p, sh = P.shake;
    const alive = P.alive; let roll = 0, dy = 0;
    if (!alive) { P.deadT = P.deadT || 0; if (this.state !== 'play') P.deadT += 0; roll = Math.min(1, P.deadT * 1.2) * 0.9; dy = -Math.min(1, P.deadT * 1.4) * 1.1; }
    const f = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); this.camFwd = f.clone(); this.aimFwdTps = f.clone();
    if (this.view === 'first') {
      const eye = PLAYER.eye + (PLAYER.eyeCrouch - PLAYER.eye) * P.crouch, bobK = clamp(P.speed / 5, 0, 1) * (1 - ads * 0.8) * (P.sprint ? 1.3 : 1), bt = P.phase * 3.3;
      cam.position.set(P.x + Math.cos(yaw) * Math.sin(bt) * 0.012 * bobK, eye + dy + Math.abs(Math.cos(bt)) * -0.02 * bobK, P.z - Math.sin(yaw) * Math.sin(bt) * 0.012 * bobK);
      const e = new THREE.Euler(pitch + (Math.sin(this.time * 63) * sh * 0.012), yaw + Math.sin(this.time * 51) * sh * 0.01, roll + Math.sin(bt) * 0.004 * bobK - P.vx * 0.0, 'YXZ'); cam.quaternion.setFromEuler(e);
    } else {
      const aimK = ads, crouchLow = P.crouch * 0.55, pivotY = 1.55 - crouchLow, dist = 3.1 - 1.2 * aimK, side = (0.72 - 0.15 * aimK) * P.sideS, up = 0.3 - 0.08 * aimK;
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), o = new THREE.Vector3(P.x, pivotY + dy, P.z).addScaledVector(right, side), want = o.clone().addScaledVector(f, -dist); want.y += up;
      const d = want.clone().sub(o), L = d.length(); d.divideScalar(L); const hit = this.map.rayDist(o, d, L + 0.3); cam.position.copy(o).addScaledVector(d, Math.max(0.35, Math.min(L, hit - 0.25)));
      const e = new THREE.Euler(pitch + Math.sin(this.time * 63) * sh * 0.01, yaw + Math.sin(this.time * 51) * sh * 0.008, roll, 'YXZ'); cam.quaternion.setFromEuler(e);
    }
    cam.updateMatrixWorld(true); this.camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
  }
  vmUpdate(dt) {
    const P = this.P, gun = this.gun, sw = P.swap ? (P.swap.phase === 0 ? P.swap.t : 1 - P.swap.t) : 0, look = this.lookDelta || { x: 0, y: 0 };
    this.vm.update({ dt, look: { x: -look.x * 0, y: 0, ...{ x: look.x, y: look.y } }, speed: P.speed, sprint: P.sprint, crouch: P.crouch > 0.5, ads: gun.ads, reload: gun.state === 'reload' ? gun.reloadT : 0, swap: clamp(sw, 0, 1), perShell: gun.v.perShell, commit: gun.v.commit, aspect: this.aspect }); this.lookDelta = { x: 0, y: 0 };
    if (this.pumpT > 0) { this.pumpT -= dt; if (this.pumpT <= 0) { this.audio.play('pump', { vol: 0.6 }); } }
  }
  bodyUpdate(dt) {
    const P = this.P; if (this.view !== 'third' && !this.forceBody) return;
    const gun = this.gun, ads = gun.ads, aiming = ads > 0.2 || this.inp.held.fire || gun.cool > 0.2, mvAng = Math.atan2(P.vx, P.vz), aimAng = P.yaw + Math.PI;
    let target = aiming || P.speed < 0.3 && this.inp.held.fire ? aimAng : P.speed > 0.5 ? mvAng : P.bodyYaw; if (P.cover) target = Math.atan2(-P.cover.nx * -1, -P.cover.nz * -1) + 0; if (P.cover) target = Math.atan2(P.cover.nx, P.cover.nz);
    P.bodyYaw += wrap(target - P.bodyYaw) * Math.min(1, dt * (aiming ? 16 : 9));
    const pose = this.playerPose(P, gun, wrap(aimAng - P.bodyYaw)), hp = this.heroes.player; if (hp) { hp.set(P.x, P.y, P.z, P.bodyYaw, pose); hp.root.visible = true; } else { this.body.set(this.bodyH, P.x, P.y, P.z, P.bodyYaw, 1, pose, null); this.body.flush(); }
    // the gun follows the aim direction, held at the chest
    const g = this.tpsGun; if (!g) return; const f = this.camFwd, c = 1 - P.crouch * 0.4, right = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    const tp = new THREE.Vector3().copy(this.camera.position).addScaledVector(f, Math.min(60, this.trace(this.camera.position, f, 60).t)), pos = new THREE.Vector3(P.x, (1.32 - P.crouch * 0.38 - (aiming ? 0 : 0.14)) * (P.alive ? 1 : 0.4), P.z).addScaledVector(right, 0.14 * 1);
    const dir = new THREE.Vector3().subVectors(tp, pos.clone().addScaledVector(f, 0.3)); if (dir.lengthSq() < 0.5) dir.copy(f); dir.normalize(); if (!aiming) { dir.lerp(new THREE.Vector3(Math.sin(P.bodyYaw), -0.25, Math.cos(P.bodyYaw)), 0.55).normalize(); }
    g.group.position.copy(pos).addScaledVector(dir, 0.32 + this.vm.s.kick * 0.5 * 0); g.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir); g.group.scale.setScalar(1);
    animateTps(g, this.vm.sinceShot, gun.state === 'reload' ? gun.reloadT : 0, gun); if (this.flashOff > 0) { this.flashOff -= dt; if (this.flashOff <= 0) g.flash.visible = false; }
    this.tpsPitch = Math.asin(clamp(dir.y, -1, 1));
  }
  playerPose(P, gun, rel) {
    const p = this.pPose || (this.pPose = neutralPose()); neutralPose(p); const ph = P.phase * 3.3, a = clamp(P.speed / 3.4, 0, 1.3), sp = P.sprint ? 1 : 0, crouch = P.crouch, aiming = gun.ads > 0.2 || this.inp.held.fire || gun.cool > 0.2, pitch = this.tpsPitch || 0;
    // facing: body yaw follows the move direction when not aiming, so the legs are turned relative to the torso (strafe) via the twist
    p.tL = Math.sin(ph) * 0.7 * a; p.tR = -Math.sin(ph) * 0.7 * a; p.kL = Math.max(0, Math.cos(ph)) * 0.8 * a; p.kR = Math.max(0, -Math.cos(ph)) * 0.8 * a; p.hipY = -Math.abs(Math.cos(ph)) * 0.025 * a; p.crouch = crouch * 0.85; p.lean = 0.08 * sp + 0.3 * sp;
    const raise = aiming ? 1 : 0.25 * (1 - sp); p.aR = 0.35 + (1.38 + pitch) * raise + (sp ? 0.2 * Math.sin(ph) : 0); p.eR = 0.25 + 0.5 * raise; p.aL = 0.3 + (1.5 + pitch) * raise + (sp ? -0.2 * Math.sin(ph) : 0); p.eL = 0.5 + 0.7 * raise; p.abL = aiming ? -0.55 : 0.1; p.abR = aiming ? -0.1 : 0.12; p.twist = aiming ? -0.3 + rel * 0.4 : 0; p.headY = -rel * 0.5; p.headX = -pitch * 0.5; p.lean -= pitch * 0.2 * (aiming ? 1 : 0);
    if (gun.state === 'reload') { const u = Math.sin(gun.reloadT * Math.PI); p.aL = 0.8 + 0.3 * u; p.eL = 1.4 + 0.2 * u; p.abL = 0.1; p.lean += 0.1 * u; }
    if (P.cover) { p.crouch = 0.9; p.lean = 0.25; p.headX = 0.1; }
    if (!P.alive) { const u = Math.min(1, P.deadT * 1.5); p.roll = -1.5 * u; p.lift = 0.14 * u; }
    return p;
  }
  lightsUpdate(dt) {
    const L = this.lights; for (const l of L.lamps) { const fl = 0.92 + Math.sin(this.time * 17 + l.ph) * 0.04 + (Math.sin(this.time * 3.1 + l.ph * 5) > 0.93 ? -0.5 : 0); l.light.intensity = l.base * Math.max(0.2, fl); }
    if (this.muzzleT > 0) { this.muzzleT -= dt; if (this.muzzleT <= 0) { L.muzzle.intensity = 0; } else L.muzzle.intensity *= Math.exp(-dt * 25); }
    const f = L.flash, cam = this.camera; f.position.copy(cam.position); if (this.view === 'third') f.position.y -= 0.2; f.target.position.copy(cam.position).addScaledVector(this.camFwd, 8); f.intensity = this.P.alive ? 45 : 6;
    for (const b of this.map.bulbs || []) b.material.color.setHex(0xffd9a0);
  }
  // ---------- HUD ----------
  updateHud(force, dt = 0) {
    const h = this.hud, P = this.P, gun = this.gun; if (!h) return;
    h.setRound(this.waves.round); h.setPoints(P.points); h.setHealth(P.hp, P.max); h.setAmmo(gun.s.name, gun.mag, gun.reserve, { reload: gun.reloading ? gun.reloadT : 0, magSize: gun.s.mag });
    const px = (gun.spread(P.speed > 0.8, P.sprint) * (this.camera.fov > 0 ? innerHeight / (2 * Math.tan(this.camera.fov * Math.PI / 360)) : 600)); h.cross(px, gun.ads > 0.5);
    const t = this.target; h.hint(t ? t.text + (t.cost !== undefined && t.kind !== 'wait' && P.points < t.cost ? '' : '') : P.cover ? '' : '', t && t.kind === 'board' ? P.hold / 0.8 : 0);
    const pw = []; for (const k of ['insta', 'double']) if (this.powerT[k] > 0) pw.push({ id: k, t: this.powerT[k], label: POWERS[k].label, color: POWERS[k].color }); h.powers(pw); h.update(dt);
  }
  snapshot() {
    const P = this.P, w = this.waves; return { round: w.round, phase: w.phase, alive: this.zm.alive, budget: w.budget, killed: w.killed, total: w.total, points: P.points, hp: P.hp, state: this.state, view: this.view, gun: this.gun.id, mag: this.gun.mag, reserve: this.gun.reserve, kills: this.stats.kills, heads: this.stats.heads, x: P.x, z: P.z, paused: this.paused, quality: this.quality, powerups: this.powerups.length, box: this.box.state };
  }
  dispose() { this.disposed = true; for (const r of [this.heroes.player, ...this.heroes.pool]) r && r.dispose(); this.audio.dispose && this.audio.dispose(); this.vm.dispose(); this.fx.dispose(); this.crowd.dispose(); this.body.dispose(); this.map.dispose(); this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}
function animateTps(g, since, rt, gun) { const p = g.parts, kick = Math.max(0, 1 - since * 14); if (p.slide) p.slide.position.z = 0.045 * kick; if (p.bolt && p.bolt !== p.pump) p.bolt.position.z = (g.id === 'rifle' ? 0.12 : 0.02) + 0.035 * kick; if (p.mag) { p.mag.position.y = rt > 0.2 && rt < 0.6 ? -0.2 : 0; p.mag.visible = !(rt > 0.3 && rt < 0.45); } }
