import { inFront } from './depth.js';
import { GameplayHud } from './gameplay-hud.js';
// Fight HUD: player health, combo counter, floating enemy bars, lock-on reticle. Pure DOM, positioned from world space each frame.
import * as THREE from 'three';

export class Hud {
  constructor(app, root) {
    this.a = app; const el = document.createElement('div'); el.id = 'hud';
    el.innerHTML = '<div class="hp"><span>YOU</span><div class="bar"><i></i></div></div><div class="combo"><b></b><span>HIT</span></div><div class="lock"></div><div id="bars"></div>'; root.appendChild(el);
    this.hp = el.querySelector('.hp i'); this.hpBox = el.querySelector('.hp'); this.combo = el.querySelector('.combo'); this.lock = el.querySelector('.lock'); this.bars = el.querySelector('#bars'); this.pool = new Map(); this.v = new THREE.Vector3(); this.lastCombo = 0; this.shown = 0;
    this.gameplay = new GameplayHud(root, { mount: false });
    this.gameplay.element.classList.add('fl-core-hud');
    const $ = selector => this.gameplay.element.querySelector(selector);
    $('[data-bar="stamina"]').hidden = true;
    $('[data-bar="wet"]').hidden = true;
    this.statusBar = $('[data-bar="health"]');
    this.statusFill = this.statusBar.querySelector('u');
    this.map = $('.fl-map');
    this.objective = $('[data-role="objective"]');
    this.objective.previousElementSibling.hidden = true;
    this.car = $('.fl-vehicle');
    this.speed = $('[data-role="speed"]');
    this.rpm = $('[data-role="rpm"]');
    this.gear = $('[data-role="gear"]');
    this.carName = $('[data-role="carname"]');
    $('[data-role="radio"]').hidden = true;
    this.mapAt = 0;
    this.cityMap = null;
    this.bound = false;
  }
  configure(config) {
    if (!this.bound && this.a.guns && this.a.aimv) {
      this.gameplay.bind('ammo', this.a.guns.el);
      this.gameplay.bind('reticle', document.getElementById('aimret'));
      this.bound = true;
    }
    return this.gameplay.configure(config);
  }

  updateGameplay(dt) {
    const A = this.a, P = A.player;
    const city = A.terrain.preset === 'city';
    const visible = A.mode === 'explore' && (city || A.name === 'Proving ground' || (A.level && !A.lv.rt?.fps && !A.lv.rt?.soma && (A.lv.rt?.job || A.lv.rt?.rules.missions.length))) && !A.ui.modalOpen();
    if (!visible) { this.gameplay.hide(); return false; }
    this.gameplay.show();
    if (!this.bound) this.configure(this.gameplay.config);
    const hp = Math.max(0, P.hp / P.maxHp);
    this.statusBar.hidden = false;
    this.statusBar.classList.toggle('low', hp < .3);
    this.statusFill.style.width = (hp * 100) + '%';
    this.objective.textContent = city ? 'Central district' : A.name;
    this.car.hidden = !A.driving || !!A.level;
    if (A.driving) {
      this.speed.textContent = Math.round(Math.abs(A.driving.speed) * 3.6);
      this.gear.textContent = A.driving.gear < 0 ? 'R' : 'G' + A.driving.gear;
      this.rpm.style.width = Math.min(100, A.driving.rpm / 80) + '%';
      this.carName.textContent = A.driving.profile;
    }
    this.mapAt -= dt;
    if (this.mapAt <= 0) {
      this.mapAt = .12;
      this.drawMap();
    }
    return true;
  }

  drawMap() {
    const A = this.a, P = A.player, cv = this.map, g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const scale = A.level ? Math.min(W,H)/78 : 4;
    const x = wx => W/2 + (wx - (A.level ? P.pos.x : 0))*scale;
    const y = wz => H/2 + (wz - (A.level ? P.pos.z : 0))*scale;
    if (!this.cityMap || this.cityMap.records !== A.entities.recs || this.cityMap.revision !== A.entities.rev) {
      const records = [...A.entities.recs.values()].filter(rec => ['district.road', 'district.junction', 'district.building', 'district.slab'].includes(rec.prefab) || (A.level && ['build.block','logic.zone'].includes(rec.prefab)));
      this.cityMap = { records: A.entities.recs, revision: A.entities.rev, draw: records };
    }
    g.fillStyle = A.level ? '#101b2b' : '#1c1a45';
    g.fillRect(0, 0, W, H);
    for (const r of this.cityMap.draw) {
      const [px, , pz] = r.transform.position;
      const road = r.prefab === 'district.road', junction = r.prefab === 'district.junction';
      const size = road ? [r.parameters.length, 12.8] : junction ? [r.parameters.size, r.parameters.size] : [r.parameters.size[0], r.parameters.size[2]];
      g.save();
      g.translate(x(px), y(pz));
      g.rotate(-r.transform.rotation[1]);
      g.fillStyle = road || junction ? '#5c5791' : r.prefab === 'district.slab' ? '#3a396b' : '#363668';
      if (r.prefab === 'build.block') g.fillStyle = '#415470';
      if (r.prefab === 'logic.zone') g.fillStyle = '#ffc674';
      g.fillRect(-size[0] * scale / 2, -size[1] * scale / 2, size[0] * scale, size[1] * scale);
      g.restore();
    }
    for (const car of A.lv.rt?.cars || []) {
      g.fillStyle = '#ff86b6';
      g.fillRect(x(car.pos.x) - 3, y(car.pos.z) - 3, 7, 7);
    }
    if (A.level) for (const actor of A.lv.rt?.actors || []) {
      if (!actor.alive || actor.pos.distanceTo(P.pos) > 30) continue;
      g.fillStyle = actor.social?.hostile ? '#ff745a' : '#c5d4e7';
      g.beginPath(); g.arc(x(actor.pos.x),y(actor.pos.z),3,0,Math.PI*2); g.fill();
    }
    if (A.waypoint) { const w = A.waypoint; let wx = x(w.x), wy = y(w.z); const edge = wx < 12 || wx > W - 12 || wy < 12 || wy > H - 12; wx = Math.max(12, Math.min(W - 12, wx)); wy = Math.max(12, Math.min(H - 12, wy)); g.strokeStyle = '#7ee0ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(wx, wy - 9); g.lineTo(wx + 7, wy); g.lineTo(wx, wy + 9); g.lineTo(wx - 7, wy); g.closePath(); g.stroke(); if (edge) { g.fillStyle = '#7ee0ff'; g.fill(); } }
    g.save();
    g.translate(x(P.pos.x), y(P.pos.z));
    g.rotate(-P.yaw);
    g.beginPath(); g.moveTo(0, 12); g.lineTo(-7, -7); g.lineTo(7, -7); g.closePath();
    g.fillStyle = '#60ead7';
    g.fill();
    g.restore();
  }

  update(dt) {
    const A = this.a, P = A.player, C = A.combat, cam = A.camera;
    const shared = this.updateGameplay(dt);
    if (P) { const r = Math.max(0, P.hp / P.maxHp); this.hp.style.transform = `scaleX(${r})`; this.hpBox.classList.toggle('low', r < 0.3); this.hpBox.style.opacity = A.mode === 'explore' && !shared ? 1 : 0; }
    const ready = C.returnTarget && C.returnUntil > C.t && P?.alive && !A.geo?.active;
    const label = ready ? 'COUNTER' : 'HIT';
    if (this.combo.lastChild.textContent !== label) this.combo.lastChild.textContent = label;
    this.combo.classList.toggle('counter', !!ready);
    if (ready || C.combo.t > 0) this.combo.style.setProperty('--window', String(ready ? (C.returnUntil - C.t) / 1.05 : C.combo.t / 1.6));
    const n = C.combo.n; if (n !== this.lastCombo) { this.combo.firstChild.textContent = n; this.combo.classList.toggle('on', n >= 2); if (n >= 2) { this.combo.classList.remove('pop'); void this.combo.offsetWidth; this.combo.classList.add('pop'); } this.lastCombo = n; } if (C.combo.t <= 0) this.combo.classList.remove('on');
    const seen = new Set();
    for (const e of C.enemies()) {
      let b = this.pool.get(e); if (!b) { b = document.createElement('div'); b.className = 'ebar'; b.innerHTML = '<div class="bar"><i></i></div>'; this.bars.appendChild(b); this.pool.set(e, b); }
      seen.add(e); const d = e.pos.distanceTo(P.pos), locked = P.lock === e, show = A.mode === 'explore' && e.alive && !e.dummy && (e.hurtT > 0 || locked || d < 9) || (A.mode === 'explore' && e.dummy && e.hurtT > 0);
      this.v.set(e.rpos.x, e.rpos.y + 2.05 * e.scale, e.rpos.z).project(cam);
      const on = show && inFront(this.v, cam) && Math.abs(this.v.x) < 1.1 && Math.abs(this.v.y) < 1.1; b.style.opacity = on ? 1 : 0;
      if (on) { b.style.transform = `translate(${(this.v.x * 0.5 + 0.5) * innerWidth}px,${(-this.v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; b.firstChild.firstChild.style.transform = `scaleX(${Math.max(0, e.hp / e.maxHp)})`; }
      if (locked && on) { this.lock.style.opacity = 1; this.lock.style.transform = `translate(${(this.v.x * 0.5 + 0.5) * innerWidth}px,${(-this.v.y * 0.5 + 0.5) * innerHeight + 34}px) translate(-50%,0)`; }
    }
    if (!P.lock) this.lock.style.opacity = 0;
    for (const [e, b] of this.pool) if (!seen.has(e)) { b.remove(); this.pool.delete(e); }
  }
}
