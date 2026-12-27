import {gameStorage} from '../../../src/core/game-storage.js';
// Peak challenge for every South African place that is not the mapped Table Mountain trail: Robben Island, the country-wide generated ground, and Cape Town away from the mountain.
// It carries the hike's mechanics (timed ascent with checkpoints, stamina, weather, wildlife, photos, medals, progression, compass HUD) onto a designed guide line to the highest ground
// near you. Heights come from the same DEM as the terrain; the guide line, checkpoints and wildlife are game design, not survey data. Rules are in peaklogic.js and summitlogic.js.
import * as THREE from 'three';
import { Trail, Stamina, WeatherCycle, Dassie, birdPos, fmtTime, compassDeg, compassName, clamp, WEATHER } from './summitlogic.js';
import { planPeak, routeTo, peakMedal, nextHit, blankPeaks } from './peaklogic.js';

const KEY = 'n0ise.peaks.v1';
const h2 = (x, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(s, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export class Ranger {
  constructor(world) {
    this.w = world; this.a = world.a; this.group = new THREE.Group(); this.group.name = 'ranger'; world.group.add(this.group);
    this.stamina = new Stamina(); this.weather = new WeatherCycle(7, 'clear'); this.env = this.weather.at(0); this.progress = this.load();
    this.route = null; this.trail = null; this.phase = 'idle'; this.t = 0; this.reached = new Set(); this.dassies = []; this.birds = []; this.markersObjs = []; this.fogMul = 1; this.acc = { hud: 0, env: 0, pos: 0, plan: 0 }; this.keyP = false; this.result = null; this.photosTaken = new Set(); this.regionKey = null;
  }
  load() { try { const p = JSON.parse(gameStorage.getItem(KEY) || 'null'); return p && p.v === 1 ? { ...blankPeaks(), ...p } : blankPeaks(); } catch { return blankPeaks(); } }
  save() { try { gameStorage.setItem(KEY, JSON.stringify(this.progress)); } catch { /* storage full or blocked */ } }
  /* the hike module owns the Cape Town mountain; this one owns everywhere else */
  get active() { return !this.w.play?.route && !this.w.summit.active && this.w.ready && (!this.regionKey || this.cityHike) && !this.w.profile; }   // LEVIATHAN has its own activities, no peak-challenge panel
  reset(regionKey) { this.cityHike = false; this.regionKey = regionKey; this.clear(); this.route = null; this.trail = null; this.phase = 'idle'; this.t = 0; this.reached = new Set(); this.result = null; this.stamina = new Stamina(); this.planAt = null; this.acc.plan = 9; }
  clear() { for (const o of [...this.group.children]) { this.group.remove(o); o.traverse(n => { if (n.geometry) n.geometry.dispose(); }); } this.dassies = []; this.birds = []; this.markersObjs = []; if (this.hud) this.hud.hidden = true; }

  plan() {
    const w = this.w, wk = w.walker, hAt = (x, z) => w.heightAt(x, z), p = planPeak(hAt, wk.x, wk.z);
    this.clear(); this.reached = new Set(); this.phase = 'idle'; this.t = 0; this.result = null; this.photosTaken = new Set(); this.stamina = new Stamina(); this.planAt = { x: wk.x, z: wk.z };
    if (!p) { this.route = null; this.trail = null; return { ok: false, code: 'peak.flat', msg: 'No rise to climb within 3 km of here. Walk or drive somewhere hillier, then plan again.' }; }
    this.peak = p; this.route = routeTo(p.start, p, 20); this.trail = new Trail(this.route.pts); this.build(); this.toast(`Peak ahead: ${Math.round(p.h)} m, ${(p.dist / 1000).toFixed(1)} km away, climb ${Math.round(p.gain)} m. Walk toward the flag.`, 5000);
    return { ok: true, msg: 'Peak planned', peak: { x: Math.round(p.x), z: Math.round(p.z), h: Math.round(p.h), gain: Math.round(p.gain), distM: Math.round(p.dist) }, checkpoints: this.route.stations.length };
  }
  build() {
    const G = this.group, pole = new THREE.CylinderGeometry(0.06, 0.08, 3, 6).translate(0, 1.5, 0), flag = new THREE.BoxGeometry(1.2, 0.7, 0.04).translate(0.6, 2.6, 0);
    const mk = (x, z, top, id) => { const g = new THREE.Group(); g.userData = { x, z, id }; g.add(new THREE.Mesh(pole, new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.9 })));
      const f = new THREE.Mesh(flag, new THREE.MeshStandardMaterial({ color: top ? 0xe8873a : 0xf1ece2, emissive: top ? 0x7a3a10 : 0x333028, emissiveIntensity: 0.6, roughness: 0.8, side: THREE.DoubleSide })); g.add(f); g.userData.flag = f; if (top) g.scale.setScalar(2); G.add(g); this.markersObjs.push(g); };
    for (const st of this.route.stations) { const q = this.trail.at(st.s); mk(q.x, q.z, st.id === 'top', st.id); }
    const dm = new THREE.MeshStandardMaterial({ color: 0x6a5a48, roughness: 0.95 }), dgeo = new THREE.BoxGeometry(0.28, 0.2, 0.5).translate(0, 0.14, 0), dhead = new THREE.BoxGeometry(0.18, 0.16, 0.18).translate(0, 0.22, 0.3);
    for (let i = 0; i < 7; i++) { const s = this.route.length * (0.1 + 0.8 * h2(i, 3)), q = this.trail.at(s), side = (i % 2 ? 1 : -1) * (8 + h2(i, 5) * 12), d = new Dassie('rk-' + i, q.x + Math.cos(q.yaw) * side, q.z - Math.sin(q.yaw) * side, 500 + i); d.mesh = new THREE.Group(); d.mesh.add(new THREE.Mesh(dgeo, dm), new THREE.Mesh(dhead, dm)); G.add(d.mesh); this.dassies.push(d); }
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.4, -2.2, 0.15, -0.2, 0, 0, -0.5, 0, 0, 0.4, 2.2, 0.15, -0.2, 0, 0, -0.5], 3)); wing.computeVertexNormals(); const bm = new THREE.MeshBasicMaterial({ color: 0x25221f, side: THREE.DoubleSide });
    for (let i = 0; i < (this.w.summit.tier === 'low' ? 3 : 5); i++) { const b = { cx: this.peak.x + (h2(i, 1) - 0.5) * 400, cz: this.peak.z + (h2(i, 2) - 0.5) * 400, cy: this.peak.h + 40 + h2(i, 3) * 60, r: 60 + h2(i, 4) * 90, w: 0.12 + h2(i, 5) * 0.06, phase: i * 1.3 }; b.mesh = new THREE.Mesh(wing, bm); G.add(b.mesh); this.birds.push(b); }
  }

  walkMul() { return this.active ? this.stamina.speedMul() : 1; }
  canRun() { return !this.active || this.stamina.canRun(); }
  late() { }
  update(dt, inp) {
    const w = this.w, wk = w.walker; this.group.position.set(-w.origin.x, 0, -w.origin.z);
    if (!this.active) { this.fogMul = 1; if (this.hud) this.hud.hidden = true; return; }
    this.t += dt; const A = this.acc; for (const k in A) A[k] += dt;
    if (!this.route && A.plan > 3 && !w.god) { A.plan = 0; this.plan(); }
    this.weather.tick(dt); this.env = this.weather.at(Math.min(wk.y, 300));
    const spd = Math.hypot(wk.vx, wk.vz), g0 = this.lastY == null ? 0 : (wk.y - this.lastY) / Math.max(1e-3, spd * dt); this.lastY = wk.y; this.grade = isFinite(g0) ? clamp(g0, -1.5, 1.5) * 0.3 + (this.grade || 0) * 0.7 : 0;
    this.stamina.tick(dt, { speed: spd, grade: this.grade, run: wk.running, scrambling: false, env: this.env });
    if (this.phase === 'ascent') this.runTick(dt, wk); else if (this.route && this.phase === 'idle' && spd > 0.6 && Math.hypot(wk.x - this.planAt.x, wk.z - this.planAt.z) > 12 && this.progressToward(wk)) this.start();
    if (A.pos > 0.4) { A.pos = 0; this.place(); }
    for (const d of this.dassies) { d.tick(dt, wk.x, wk.z, spd); d.mesh.visible = !d.hidden; d.mesh.position.set(d.x, w.heightAt(d.x, d.z), d.z); d.mesh.rotation.y = d.yaw; }
    for (const b of this.birds) { const p = birdPos(b, this.t); b.mesh.position.set(p.x, Math.max(p.y, w.heightAt(p.x, p.z) + 25), p.z); b.mesh.rotation.set(0, p.yaw, Math.sin(this.t * 0.6 + b.phase) * 0.35); }
    const k = this.a.input.keys, p = k.has('p'); if (p && !this.keyP) this.photo(); this.keyP = p;
    if (A.env > 0.5) { A.env = 0; this.envApply(); }
    this.hudTick();
    // replan once you have wandered far from the plan and are not mid-run
    if (this.route && this.phase === 'idle' && Math.hypot(wk.x - this.planAt.x, wk.z - this.planAt.z) > 2200) { this.plan(); }
  }
  progressToward(wk) { const to = Math.atan2(this.peak.x - wk.x, this.peak.z - wk.z), mv = Math.atan2(wk.vx, wk.vz); return Math.abs(((to - mv + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) < 1.2; }
  place() { const w = this.w; for (const g of this.markersObjs) { g.position.set(g.userData.x, w.heightAt(g.userData.x, g.userData.z), g.userData.z); const hit = this.reached.has(g.userData.id); g.userData.flag.material.color.setHex(hit ? 0x7a8a5a : g.userData.id === 'top' ? 0xe8873a : 0xf1ece2); g.userData.flag.rotation.y = Math.sin(this.t * 1.5 + g.userData.x) * 0.3; } }
  start() { if (!this.route) return { ok: false, code: 'peak.none', msg: 'No peak planned here. Run world.peak.plan.' }; this.phase = 'ascent'; this.elapsed = 0; this.reached = new Set(); this.result = null; this.toast('Timer running. Reach each flag in order, then the summit.', 4000); return { ok: true, msg: 'Ascent started' }; }
  runTick(dt, wk) {
    this.elapsed = (this.elapsed || 0) + dt;
    const hit = nextHit(this.route.stations, s => this.trail.at(s), this.reached, wk.x, wk.z); if (!hit) return;
    this.reached.add(hit.id); this.a.hap && this.a.hap();
    if (hit.id === 'top') { const secs = this.elapsed, medal = peakMedal(this.route.length, this.peak.gain, secs), pts = 200 + { gold: 400, silver: 250, bronze: 120, finisher: 40 }[medal] + this.photosTaken.size * 40;
      this.phase = 'done'; this.result = { secs, medal, score: pts }; this.progress.peaks++; this.progress.score += pts; if (!this.progress.best || secs < this.progress.best.secs) this.progress.best = { secs, medal }; this.save(); this.toast(`Summit ${Math.round(this.peak.h)} m in ${fmtTime(secs)} · ${medal.toUpperCase()} · score ${pts}`, 8000); this.elapsed = 0; }
    else this.toast(hit.name + ' · ' + fmtTime(this.elapsed), 3000);
  }
  /* P: photo a dassie in view, or the summit flag when close and facing it */
  photo() {
    const wk = this.w.walker, look = this.a.cam.yaw + Math.PI, ang = (x, z) => Math.abs(((look - Math.atan2(x - wk.x, z - wk.z) + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
    if (!this.route) return { ok: false, msg: 'No peak planned' };
    for (const d of this.dassies) if (d.photographable(wk.x, wk.z) && ang(d.x, d.z) < 0.5) { if (this.photosTaken.has(d.id)) return { ok: true, msg: 'Already photographed' }; this.photosTaken.add(d.id); this.progress.photos++; this.save(); this.toast('Photo: rock dassie · +40', 2500); return { ok: true, msg: 'dassie' }; }
    const p = this.peak; if (Math.hypot(p.x - wk.x, p.z - wk.z) < 90 && ang(p.x, p.z) < 0.6) { if (this.photosTaken.has('top')) return { ok: true, msg: 'Already photographed' }; this.photosTaken.add('top'); this.progress.photos++; this.save(); this.toast('Photo: the summit · +40', 2500); return { ok: true, msg: 'summit' }; }
    this.toast('Nothing worth a photo. Face a dassie nearby, or the summit flag.', 2500); return { ok: false, msg: 'Nothing worth a photo' };
  }
  /* the mountain only sets the sky while you are actually on a planned hike; otherwise climate.js does */
  get ownsSky() { return this.active && !!(this.route && (this.asked || this.cityHike) || this.weather?.forced); }
  envApply() {
    if (!this.ownsSky) { this.fogMul = 1; this.rainSet = 0; return; }
    const e = this.env, a = this.a; a.core.exec({ cmd: 'environment.set', cloud: e.state === 'clear' ? 0.2 : e.state === 'rain' ? 0.9 : 0.55, wind: clamp(e.wind, 0, 1) });
    if (Math.abs((this.rainSet || 0) - e.rain) > 0.05) { this.rainSet = e.rain; a.core.exec({ cmd: 'weather.set', rain: e.rain }); }
    this.fogMul = 1 + (1 - e.vis) * 1.2;
  }
  toast(msg, ms = 3000) { if (this.lastToast === msg && this.t - (this.toastT || -99) < 6) return; this.lastToast = msg; this.toastT = this.t; if (!this.asked && !this.cityHike) return; this.w.say(msg, ms); if (this.toastEl) { this.toastEl.textContent = msg; this.toastEl.dataset.on = '1'; clearTimeout(this._tt); this._tt = setTimeout(() => { this.toastEl.dataset.on = '0'; }, ms); } }
  ensureHud() {
    if (this.hud) return; const el = document.createElement('div'); el.className = 'ranger-hud'; el.hidden = true;
    el.innerHTML = `<style>.ranger-hud{position:fixed;top:68px;left:50%;transform:translateX(-50%);width:min(520px,calc(100vw - 24px));z-index:30;color:#fff;font:500 12px/1.3 system-ui,sans-serif;pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.ranger-hud .sp{background:rgba(24,28,32,.55);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:8px 12px}.ranger-hud .r1{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.ranger-hud .big{font-size:18px;font-variant-numeric:tabular-nums}
.ranger-hud .st{height:5px;margin-top:6px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden}.ranger-hud .st i{display:block;height:100%;background:#7ccf8a}.ranger-hud .st i.low{background:#e8873a}.ranger-hud .st i.out{background:#d85a4a}
.ranger-hud .btns{display:flex;gap:6px;margin-top:6px;pointer-events:auto}.ranger-hud button{min-height:44px;min-width:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.12);color:#fff;font:600 13px system-ui;cursor:pointer}.ranger-hud button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.ranger-hud .toast{margin-top:6px;padding:8px 12px;border-radius:12px;background:rgba(20,24,28,.7);opacity:0;transition:opacity .25s;pointer-events:none}.ranger-hud .toast[data-on="1"]{opacity:1}.ranger-hud .cr{margin-top:6px;font-size:11px;opacity:.75}
@media (max-width:640px){.ranger-hud{top:60px}}</style>
<div class="sp"><div class="r1"><span><b>Peak challenge</b> · <span id="rk-wx"></span></span><span class="big" id="rk-time">--:--</span></div><div class="r1"><span id="rk-obj"></span><span id="rk-elev"></span></div><div class="st" aria-label="Stamina"><i id="rk-st"></i></div><div class="r1" style="margin-top:6px"><span id="rk-cmp"></span><span id="rk-cnt"></span></div>
<div class="btns"><button id="rk-start">Start timed ascent</button><button id="rk-photo" aria-label="Take a photo">Photo</button><button id="rk-new">New peak</button></div></div>
<div class="cr">Heights: AWS Terrain Tiles (SRTM) · the guide line, flags and wildlife are designed, not surveyed</div><div class="toast" id="rk-toast" role="status" aria-live="polite"></div>`;
    document.body.appendChild(el); this.hud = el; this.toastEl = el.querySelector('#rk-toast');
    el.querySelector('#rk-start').onclick = () => this.start(); el.querySelector('#rk-photo').onclick = () => this.photo(); el.querySelector('#rk-new').onclick = () => this.plan();
    for (const b of el.querySelectorAll('button')) b.addEventListener('pointerdown', e => e.stopPropagation());
  }
  hudTick() {
    if (this.acc.hud < 0.15) return; this.acc.hud = 0; this.ensureHud(); const h = this.hud, w = this.w, wk = w.walker; h.hidden = !!w.god || w.driving || !!w.tour?.mode || w.launch.root.visible || !this.route || !(this.asked || this.cityHike);   // the climb is offered in the pause screen, never pushed on a walker
    if (h.hidden) return; const $ = s => h.querySelector(s);
    $('#rk-time').textContent = this.phase === 'idle' ? '--:--' : fmtTime(this.phase === 'ascent' ? this.elapsed || 0 : this.result ? this.result.secs : 0);
    $('#rk-wx').textContent = ({ clear: 'Clear', breezy: 'Breezy', tablecloth: 'Overcast', rain: 'Rain' })[this.env.state] + ' · wind ' + Math.round(this.env.wind * 100) + '%';
    const st = this.stamina, bar = $('#rk-st'); bar.style.width = st.v + '%'; bar.className = st.exhausted ? 'out' : st.v < 30 ? 'low' : '';
    const nx = this.route.stations.find(s => !this.reached.has(s.id)), q = nx ? this.trail.at(nx.s) : null, d = q ? Math.round(Math.hypot(q.x - wk.x, q.z - wk.z)) : 0;
    $('#rk-obj').textContent = this.phase === 'done' ? 'Summit reached' : (this.phase === 'ascent' ? 'Next: ' : 'Checkpoint: ') + (nx ? nx.name : 'Summit'); $('#rk-elev').textContent = Math.round(wk.y) + ' m · peak ' + Math.round(this.peak.h) + ' m';
    const cd = compassDeg(this.a.cam.yaw + Math.PI); $('#rk-cmp').textContent = 'Facing ' + compassName(cd) + ' ' + Math.round(cd) + '°' + (q ? ' · ' + d + ' m to next' : ''); $('#rk-cnt').textContent = `Photos ${this.progress.photos} · Peaks ${this.progress.peaks}`;
    $('#rk-start').textContent = this.phase === 'ascent' ? 'Restart' : 'Start timed ascent';
  }
  status() { const wk = this.w.walker; return { ok: true, active: this.active, region: this.regionKey, phase: this.phase, planned: !!this.route, timeSecs: this.phase === 'ascent' ? +(this.elapsed || 0).toFixed(1) : this.result ? +this.result.secs.toFixed(1) : 0, peak: this.peak && { x: Math.round(this.peak.x), z: Math.round(this.peak.z), h: Math.round(this.peak.h), gain: Math.round(this.peak.gain), distM: Math.round(Math.hypot(this.peak.x - wk.x, this.peak.z - wk.z)) }, checkpoints: this.route ? this.route.stations.map(s => ({ id: s.id, reached: this.reached.has(s.id), s: Math.round(s.s) })) : [], stamina: +this.stamina.v.toFixed(1), weather: { ...this.env }, dassies: this.dassies.length, birds: this.birds.length, result: this.result, progress: { ...this.progress } }; }
  command(c) { this.asked = true;
    switch (c.cmd) {
      case 'world.peak.status': return this.status();
      case 'world.peak.plan': this.cityHike = !!this.regionKey; return this.plan();
      case 'world.peak.start': return this.start();
      case 'world.peak.photo': return this.photo();
      case 'world.peak.goto': { if (!this.route) return { ok: false, code: 'peak.none', msg: 'No peak planned. Run world.peak.plan.' }; const id = c.checkpoint || 'top', st = this.route.stations.find(s => s.id === id); if (!st) return { ok: false, code: 'peak.checkpoint', msg: 'checkpoint must be one of ' + this.route.stations.map(s => s.id).join(', '), path: 'checkpoint' }; const q = this.trail.at(Math.max(0, st.s - 6)), wk = this.w.walker; wk.x = q.x; wk.z = q.z; wk.vx = wk.vz = 0; wk.y = this.w.groundAt(wk.x, wk.z); return { ok: true, msg: 'At ' + st.name }; }
      case 'world.peak.weather': { if (!WEATHER[c.state]) return { ok: false, code: 'peak.weather', msg: 'state must be one of ' + Object.keys(WEATHER).join(', '), path: 'state' }; this.weather.force(c.state); this.weather.forced = true; this.weather.blend = 1; this.env = this.weather.at(0); this.envApply(); return { ok: true, msg: 'Weather: ' + c.state }; }
      case 'world.peak.stamina': this.stamina.v = clamp(+c.value, 0, 100); this.stamina.exhausted = this.stamina.v <= 0; return { ok: true, stamina: this.stamina.v };
    }
    return { ok: false, code: 'peak.unknown', msg: 'Unknown peak command' };
  }
  dispose() { this.clear(); if (this.hud) { this.hud.remove(); this.hud = null; } }
}
