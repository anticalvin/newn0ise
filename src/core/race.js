// Race runtime (Play only). Reads the level's `race.gate` entities (sorted by `index`) and its `logic.race`, and runs: grid start, countdown, ordered checkpoints with a
// direction check, laps, wrong-way warning, reset to the last checkpoint, positions, results and a single reward (stored in the game save, never in the records).
// Racers are plain Cars: the player's is driven by input, AI cars by aidriver.js writing the same {thr, str, brk, hb}. Events: race.ready, race.started, race.checkpoint,
// race.lap, race.wrongway, race.finished (per racer), race.results, race.reward. States: idle -> countdown -> running -> finished.
import * as THREE from 'three';
import { Car } from './vehicle.js';
import { AiDriver } from './aidriver.js';
import { drawMap } from './minimap.js';

const fmt = t => { if (!(t >= 0)) return '--:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); };
const COLORS = ['#c0392b', '#2f7fb8', '#d6a52c', '#5fa86a', '#8e5fb8', '#e07b39', '#3cb9b0'], PROFILES = ['coupe', 'compact', 'utility'];
export class RaceWorld {
  constructor(app) {
    this.a = app; this.state = 'idle'; this.racers = []; this.t = 0; this.cd = 0; this.finishCount = 0; this.warn = 0; this.wrongT = 0; this.results = null; this.hud = null; this.gates = []; this.cfg = null; this.ai = [];
    const E = app.entities, recs = [...E.recs.values()]; const gs = recs.filter(r => r.prefab === 'race.gate').sort((a, b) => a.parameters.index - b.parameters.index), cfg = recs.find(r => r.prefab === 'logic.race');
    if (!cfg || gs.length < 3) return;
    this.id = cfg.id; this.cfg = { ...cfg.parameters }; this.gates = gs.map(r => { const y = r.transform.rotation[1], [x, gy, z] = r.transform.position; return { id: r.id, x, y: gy, z, fx: Math.sin(y), fz: Math.cos(y), rx: Math.cos(y), rz: -Math.sin(y), half: r.parameters.width / 2, yaw: y, rt: E.rt.get(r.id) }; });
    this.mountHud(); this.mark(); this.a.events.emit('race.ready', { race: this.id, gates: this.gates.length });
  }
  get N() { return this.gates.length; }
  get player() { return this.racers.find(r => r.player) || null; }
  playerCar() { return this.a.driving || null; }
  // ---- setup ----
  mark() { const pr = this.player, nx = pr ? pr.p % this.N : 0; this.gates.forEach((g, i) => g.rt && g.rt.setState && g.rt.setState(this.state === 'running' && pr && !pr.done ? (i === nx ? 'next' : 'idle') : this.state === 'idle' ? (i === 0 ? 'next' : 'idle') : 'idle')); }
  nearStart() { const c = this.playerCar(); if (!c || this.state !== 'idle' && this.state !== 'finished') return false; const g = this.gates[0]; return Math.hypot(c.cp.x - g.x, c.cp.z - g.z) < this.cfg.startRadius; }
  start() {
    if (!this.cfg) return { ok: false, code: 'race.none', msg: 'This level has no race. Add a Race and at least three Race gates.' };
    if (this.state === 'countdown' || this.state === 'running') return { ok: false, code: 'race.busy', msg: 'A race is already running. Reset it first.' };
    const car = this.playerCar(); if (!car) return { ok: false, code: 'race.nocar', msg: 'Get in a car first (F), then start the race.' };
    this.clear(); const g = this.gates[0], n = 1 + this.cfg.ai, put = (c, i) => { const row = Math.floor(i / 2), col = i % 2 ? 1 : -1, back = 5 + row * 6.5; const x = g.x - g.fx * back + g.rx * col * 2.6, z = g.z - g.fz * back + g.rz * col * 2.6; c.reset(x, g.y, z, g.yaw); };
    const player = { id: 'player', car, player: true, p: 0, laps: [], lapT0: 0, best: Infinity, done: false, place: 0, pp: car.cp.clone(), last: 0, name: 'You', color: '#ffffff' }; put(car, 0); player.pp.copy(car.cp); this.racers = [player];
    const R = this.a.lv.rt; for (let i = 1; i < n; i++) { const prof = PROFILES[(i - 1) % PROFILES.length], c = new Car(this.a, 0, g.y, 0, 0, { profile: prof, color: COLORS[(i - 1) % COLORS.length], id: 'ai' + i }); c.ai = new AiDriver(c, { skill: this.cfg.skill * (0.92 + 0.08 * ((i * 37) % 10) / 10) }); c.autoLights = true; put(c, i); R.cars.push(c); this.racers.push({ id: 'ai' + i, car: c, p: 0, laps: [], lapT0: 0, best: Infinity, done: false, place: 0, pp: c.cp.clone(), name: 'Driver ' + i, color: COLORS[(i - 1) % COLORS.length], ai: c.ai }); this.ai.push(c); }
    this.state = 'countdown'; this.cd = this.cfg.countdown + 0.99; this.t = 0; this.finishCount = 0; this.results = null; this.warn = 0; this.mark(); this.a.rig.setView(g.yaw + Math.PI, 0.3, 8.5); this.a.rig.snap();
    this.a.events.emit('race.countdown', { race: this.id, racers: n }); return { ok: true, msg: 'Countdown' };
  }
  clear() { const R = this.a.lv && this.a.lv.rt; for (const c of this.ai) { c.dispose(); if (R) { const i = R.cars.indexOf(c); if (i >= 0) R.cars.splice(i, 1); } } this.ai = []; this.racers = []; }
  reset() { this.clear(); this.state = 'idle'; this.results = null; this.warn = 0; const car = this.playerCar(); if (car) { car.input.hb = 0; } this.mark(); this.a.events.emit('race.reset', { race: this.id }); return { ok: true, msg: 'Race reset' }; }
  // put the player's car back on the road, facing the way, at the last checkpoint they cleared (or the grid)
  respawn() {
    const pr = this.player, car = this.playerCar(); if (!pr || !car || this.state !== 'running') return { ok: false, code: 'race.idle', msg: 'Reset the car only during a race.' };
    const g = this.gates[(pr.p - 1 + this.N) % this.N] || this.gates[0], g2 = this.gates[pr.p % this.N]; const yaw = Math.atan2(g2.x - g.x, g2.z - g.z); car.reset(g.x + g.fx * 3, g.y, g.z + g.fz * 3, pr.p ? yaw : g.yaw); pr.pp.copy(car.cp); this.a.rig.setView(yaw + Math.PI, 0.3, 8.5); this.a.rig.snap(); this.a.events.emit('race.respawn', { race: this.id, gate: (pr.p - 1 + this.N) % this.N }); return { ok: true, msg: 'Back on the road' };
  }
  // ---- per fixed step ----
  tick(dt) {
    if (!this.cfg) return; const A = this.a, pc = this.playerCar();
    if (this.state === 'idle' || this.state === 'finished') { this.prompt(!!pc && this.nearStart()); this.draw(); return; }
    if (this.state === 'countdown') {
      this.cd -= dt; for (const r of this.racers) { r.car.input.thr = 0; r.car.input.str = 0; r.car.input.hb = 1; r.car.input.brk = 0; if (r.car.body) { r.car.body.setLinvel({ x: 0, y: r.car.body.linvel().y, z: 0 }, true); } }
      const n = Math.ceil(this.cd); if (n !== this.lastN) { this.lastN = n; this.flash(n > 0 ? String(n) : 'GO'); A.fx && A.fx.play('pickup', 0.6); }
      if (this.cd <= 0) { this.state = 'running'; this.t = 0; for (const r of this.racers) { r.car.input.hb = 0; r.pp.copy(r.car.cp); } this.flash('GO'); this.mark(); A.events.emit('race.started', { race: this.id }); }
      this.draw(); return;
    }
    this.t += dt;
    for (const r of this.racers) {
      if (r.done) { if (r.ai) { r.car.input.thr = 0; r.car.input.brk = 1; r.car.input.str = 0; } continue; }
      if (r.ai) r.ai.drive(this.gates, r.p % this.N, dt); const c = r.car, g = this.gates[r.p % this.N];
      const d0 = (r.pp.x - g.x) * g.fx + (r.pp.z - g.z) * g.fz, d1 = (c.cp.x - g.x) * g.fx + (c.cp.z - g.z) * g.fz, lat = Math.abs((c.cp.x - g.x) * g.rx + (c.cp.z - g.z) * g.rz);
      if (d0 < 0 && d1 >= 0 && lat < g.half && Math.abs(d1 - d0) < 12) this.pass(r, g);
      else if (r.player && d0 >= 0 && d1 < 0 && lat < g.half && this.t > 3 && r.p > 0) this.wrong('You crossed a checkpoint the wrong way. Turn around.');
      r.pp.copy(c.cp);
      if (r.player) { const to = this.gates[r.p % this.N], dx = to.x - c.cp.x, dz = to.z - c.cp.z, L = Math.hypot(dx, dz) || 1, along = (c.vel.x * dx + c.vel.z * dz) / L; this.wrongT = along < -3 && c.speed > 4 ? this.wrongT + dt : Math.max(0, this.wrongT - dt * 2); if (this.wrongT > 1.2) { this.wrong('Wrong way'); this.wrongT = 0.6; } if (c.cp.y < -20) this.respawn(); }
    }
    this.rank(); const pr = this.player;
    if (pr && pr.done && this.state === 'running') { this.finish(); }
    if (this.racers.every(r => r.done)) { if (this.state === 'running') this.finish(); }
    if (this.t > 600 && this.state === 'running') this.finish();
    this.draw();
  }
  pass(r, g) {
    r.p++; const A = this.a, N = this.N, idx = (r.p - 1) % N, L = this.cfg.laps;
    if (r.p === 1) { r.lapT0 = this.t; r.splitT = this.t; } else if ((r.p - 1) % N === 0) { const lt = this.t - r.lapT0; r.laps.push(lt); r.best = Math.min(r.best, lt); r.lapT0 = this.t; if (r.player) A.events.emit('race.lap', { race: this.id, lap: r.laps.length, time: +lt.toFixed(2), best: r.best === lt }); if (r.laps.length >= L) { r.done = true; r.total = this.t; r.place = ++this.finishCount; A.events.emit('race.finished', { race: this.id, racer: r.id, place: r.place, total: +r.total.toFixed(2) }); } }
    if (r.player) { A.events.emit('race.checkpoint', { race: this.id, gate: idx, p: r.p }); if (!r.done) this.flash(idx === 0 ? 'Lap ' + (r.laps.length + 1) + '/' + L : 'Checkpoint', 700); A.fx && A.fx.play('pickup', 0.4); this.mark(); }
  }
  progress(r) { const g = this.gates[r.p % this.N], c = r.car.cp; return r.p * 1000 - Math.hypot(g.x - c.x, g.z - c.z) * 0.1; }
  rank() { const live = this.racers.filter(r => !r.done).sort((a, b) => this.progress(b) - this.progress(a)); let pos = this.finishCount; for (const r of live) r.pos = ++pos; for (const r of this.racers) if (r.done) r.pos = r.place; }
  wrong(msg) { const A = this.a; if (this.t - this.warn < 2.5) return; this.warn = this.t; A.events.emit('race.wrongway', { race: this.id }); this.banner(msg); }
  finish() {
    if (this.state === 'finished') return; this.state = 'finished'; const pr = this.player, A = this.a, order = this.racers.slice().sort((a, b) => (a.done ? a.place : 99) - (b.done ? b.place : 99) || (b.p - a.p));
    const place = pr && pr.done ? pr.place : this.racers.length, base = this.cfg.reward, cash = Math.round(base * [1, 0.6, 0.35][place - 1] || 0), save = A.save, id = 'race:' + this.id; let reward = 0, note = '';
    if (pr && pr.done && cash > 0) { if (save && save.get('race.claimed').includes(id)) note = 'Reward already claimed'; else { reward = cash; if (save) { save.add('wallet', cash); save.push('race.claimed', id); } A.events.emit('race.reward', { race: this.id, cash }); } } else if (pr && pr.done) note = 'No reward outside the top three';
    if (pr && save && pr.best < Infinity) { const b = save.get('race.best') || {}, was = b[this.id]; if (!(was <= pr.best)) { save.set('race.best.' + this.id, +pr.best.toFixed(2)); } }
    this.results = { race: this.id, name: this.cfg.name, place, of: this.racers.length, total: pr && pr.done ? pr.total : null, laps: pr ? pr.laps.slice() : [], best: pr && pr.best < Infinity ? pr.best : null, reward, note, order: order.map(r => ({ name: r.name, place: r.done ? r.place : null, total: r.done ? r.total : null })) };
    for (const r of this.racers) if (!r.done && r.ai) { r.car.input.thr = 0; r.car.input.brk = 1; } A.events.emit('race.results', this.results); this.showResults(); this.mark();
  }
  // ---- HUD ----
  mountHud() {
    if (!document.getElementById('rc-css')) { const st = document.createElement('style'); st.id = 'rc-css'; st.textContent = `.rc{position:fixed;z-index:26;pointer-events:none;color:#f4efe6;font:600 12px/1.2 system-ui,sans-serif;letter-spacing:.05em}
.rc .g{background:rgba(18,18,20,.52);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.16);border-radius:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.22)}
#rc-stat{left:max(14px,env(safe-area-inset-left));top:calc(104px + env(safe-area-inset-top));padding:10px 14px;min-width:140px;display:none}#rc-stat b{font-size:26px;font-weight:300;display:block;font-variant-numeric:tabular-nums}#rc-stat small{opacity:.6;font-size:10px;text-transform:uppercase;letter-spacing:.14em}
#rc-map{left:max(14px,env(safe-area-inset-left));bottom:calc(92px + env(safe-area-inset-bottom));width:136px;height:136px;border-radius:50%;display:none}
#rc-flash{left:50%;top:32%;transform:translate(-50%,-50%) scale(1);font:200 clamp(54px,14vw,120px)/1 system-ui;letter-spacing:.12em;opacity:0;text-shadow:0 2px 24px rgba(0,0,0,.5)}#rc-flash.on{animation:rcf .9s ease-out forwards}@keyframes rcf{0%{opacity:0;transform:translate(-50%,-50%) scale(1.5)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(.9)}}
#rc-banner{left:50%;top:calc(70px + env(safe-area-inset-top));transform:translateX(-50%);padding:10px 18px;background:rgba(190,60,40,.72);border-radius:999px;opacity:0;transition:opacity .2s;letter-spacing:.12em;text-transform:uppercase}
#rc-start{left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:12px 20px;pointer-events:auto;cursor:pointer;display:none;min-height:44px;line-height:20px;border:1px solid rgba(255,255,255,.2)}
#rc-res{left:50%;top:50%;transform:translate(-50%,-50%);padding:20px 24px;min-width:min(86vw,340px);pointer-events:auto;display:none}#rc-res h3{margin:0 0 4px;font:300 26px system-ui;letter-spacing:.08em}#rc-res table{width:100%;margin:12px 0;border-collapse:collapse;font-weight:500}#rc-res td{padding:5px 0;border-bottom:1px solid rgba(255,255,255,.1)}#rc-res td:last-child{text-align:right;font-variant-numeric:tabular-nums}
#rc-res button{min-height:44px;padding:0 18px;margin-right:8px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#f4efe6;font:600 13px system-ui;cursor:pointer}`; document.head.appendChild(st); }
    const root = document.getElementById('ui') || document.body, mk = (id, tag = 'div', cls = 'rc') => { const d = document.createElement(tag); d.id = id; d.className = cls; root.appendChild(d); return d; };
    this.hud = { stat: mk('rc-stat', 'div', 'rc g'), map: mk('rc-map', 'canvas', 'rc g'), flash: mk('rc-flash'), banner: mk('rc-banner'), start: mk('rc-start', 'div', 'rc g'), res: mk('rc-res', 'div', 'rc g') };
    this.hud.map.width = this.hud.map.height = 136; this.hud.start.textContent = 'Start race  ·  Enter'; this.hud.start.setAttribute('role', 'button'); this.hud.start.tabIndex = 0; this.hud.start.onclick = () => this.start(); this.hud.start.onkeydown = e => { if (e.key === 'Enter') this.start(); };
    this.key = e => { if (!this.cfg || !this.a.driving) return; if (e.key === 'Enter' && this.nearStart() && !e.repeat) this.start(); else if (e.key === 'r' || e.key === 'R') { if (this.state === 'running') this.respawn(); } }; addEventListener('keydown', this.key);
  }
  prompt(show) { this.hud.start.style.display = show ? 'block' : 'none'; if (this.hud.res.style.display === 'block' && this.state !== 'finished') this.hud.res.style.display = 'none'; }
  flash(txt, ms) { const f = this.hud.flash; f.textContent = txt; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); void ms; }
  banner(txt) { const b = this.hud.banner; b.textContent = txt; b.style.opacity = 1; clearTimeout(this.bt); this.bt = setTimeout(() => { b.style.opacity = 0; }, 1600); }
  showResults() { const r = this.results, H = this.hud.res; const rows = r.order.map((o, i) => `<tr><td>${i + 1}. ${o.name}</td><td>${o.total != null ? fmt(o.total) : 'DNF'}</td></tr>`).join(''); H.innerHTML = `<small style="opacity:.6;text-transform:uppercase;letter-spacing:.14em">${r.name}</small><h3>${r.total != null ? 'Position ' + r.place + ' of ' + r.of : 'Race over'}</h3><table>${rows}</table><div style="opacity:.8;margin-bottom:12px">${r.best != null ? 'Best lap ' + fmt(r.best) + ' · ' : ''}${r.reward ? '+$' + r.reward : r.note || ''}</div><button id="rc-again">Race again</button><button id="rc-close">Close</button>`; H.style.display = 'block'; H.querySelector('#rc-again').onclick = () => { H.style.display = 'none'; this.reset(); this.start(); }; H.querySelector('#rc-close').onclick = () => { H.style.display = 'none'; this.reset(); }; }
  draw() {
    const H = this.hud, A = this.a, run = this.state === 'running' || this.state === 'countdown', pr = this.player, car = this.playerCar(); H.stat.style.display = run && pr ? 'block' : 'none'; H.map.style.display = (run || this.nearStart()) && car ? 'block' : 'none';
    if (run && pr) { const lap = Math.min(this.cfg.laps, Math.max(1, Math.floor((pr.p - 1) / this.N) + 1)), pos = pr.pos || 1; const html = `<small>Position</small><b>${pos}<span style="font-size:14px;opacity:.6"> / ${this.racers.length}</span></b><small>Lap ${lap} / ${this.cfg.laps}</small><b style="font-size:18px">${fmt(this.state === 'running' ? this.t : 0)}</b>`; if (html !== this.lastHtml) { H.stat.innerHTML = html; this.lastHtml = html; } }
    if (H.map.style.display === 'block') { const c = car.cp, dots = this.racers.filter(r => !r.player).map(r => ({ x: r.car.cp.x, z: r.car.cp.z, c: r.color, r: 3 })); drawMap(H.map.getContext('2d'), 136, { center: [c.x, c.z], heading: car.yaw() + Math.PI, scale: 0.9, route: this.gates.map(g => [g.x, g.z]), closed: true, next: pr ? pr.p % this.N : 0, dots }); }
    void A;
  }
  dispose() { this.clear(); removeEventListener('keydown', this.key); if (this.hud) Object.values(this.hud).forEach(e => e.remove()); this.gates.forEach(g => g.rt && g.rt.setState && g.rt.setState('idle')); }
  describe() { return { race: this.id, state: this.state, gates: this.N, t: +this.t.toFixed(2), laps: this.cfg ? this.cfg.laps : 0, racers: this.racers.map(r => ({ id: r.id, p: r.p, pos: r.pos, done: r.done, laps: r.laps.map(x => +x.toFixed(2)) })), results: this.results }; }
}
void THREE;
