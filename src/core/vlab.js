// Vehicle lab: a blank arena with ramps, walls, a pillar row and a few crates, where you can drop any number of cars, drive one, crash them into each other, reset, and tweak handling live.
// It reuses the level runtime (so cars are ordinary `Car`s in app.lv.rt.cars: seats, sound, tyre marks and the HUD all work) and adds only what a test bench needs:
// instant "drive this one", keyboard + gamepad + touch controls, a small spawn/tune panel, and (vdamage.js / vrig.js) damage and user vehicles.
// Start it with ?start=vehicles, from the start screen (Labs > Vehicle laboratory), or app.vlab.start().
// Performance tier: phones (coarse pointer or a small screen) get fewer debris pieces and sparks, lower dent resolution and no glass shards; see lab.tier.
import * as THREE from 'three';
import { Car, VEHICLES } from './vehicle.js';
import { TUNE, DEFAULTS, SCHEMA } from './tune.js';
import { clamp } from './util.js';
import { createDamage } from './vdamage.js';
import { createRig } from './vrig.js';

const CSS = `
.vl{position:fixed;inset:0;pointer-events:none;z-index:30;font:500 13px/1.3 system-ui,sans-serif;color:#ede8df}
.vl *{box-sizing:border-box}.vl button{font:inherit;color:inherit;pointer-events:auto;min-height:44px;min-width:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(18,17,16,.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);cursor:pointer;touch-action:manipulation}
.vl button:active,.vl button.on{background:rgba(237,232,223,.92);color:#12100e}
.vl-bar{position:absolute;top:116px;left:8px;display:flex;flex-direction:column;gap:6px;pointer-events:none}
.vl-sheet{position:absolute;left:84px;top:116px;width:min(340px,calc(100vw - 92px));max-height:calc(100dvh - 300px);overflow:auto;padding:12px;border-radius:16px;background:rgba(18,17,16,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.12);pointer-events:auto;display:none}
.vl-sheet.on{display:block}.vl-sheet h4{margin:10px 0 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.6;font-weight:600}.vl-sheet h4:first-child{margin-top:0}
.vl-row{display:flex;gap:6px;flex-wrap:wrap}.vl-row button{flex:1 1 90px}
.vl-car{display:flex;align-items:center;gap:8px;padding:4px 0}.vl-car span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vl-car button{flex:none;min-width:64px}
.vl-sl{display:grid;grid-template-columns:1fr 54px;gap:2px 8px;align-items:center;margin:6px 0}.vl-sl label{grid-column:1/3;opacity:.75}.vl-sl input{width:100%;min-height:32px;accent-color:#ede8df}.vl-sl output{text-align:right;font-variant-numeric:tabular-nums}
.vl-touch{position:absolute;left:0;right:0;bottom:0;height:34vh;display:none;pointer-events:none;padding-bottom:env(safe-area-inset-bottom)}
.vl-touch.on{display:block}.vl-steer{position:absolute;left:14px;bottom:calc(env(safe-area-inset-bottom) + 14px);width:42vw;max-width:260px;height:84px;border-radius:42px;border:1px solid rgba(255,255,255,.2);background:rgba(18,17,16,.5);pointer-events:auto;touch-action:none}
.vl-steer i{position:absolute;top:8px;left:50%;width:68px;height:68px;margin-left:-34px;border-radius:50%;background:rgba(237,232,223,.9)}
.vl-pedals{position:absolute;right:14px;bottom:calc(env(safe-area-inset-bottom) + 14px);display:flex;gap:10px;align-items:flex-end}.vl-pedals button{touch-action:none;width:76px;height:112px;border-radius:20px;font-weight:600}.vl-pedals .vl-hb{width:64px;height:64px;border-radius:50%}
@media (prefers-reduced-motion:reduce){.vl *{transition:none!important}}`;

const PRESETS = {
  Arcade: { carPower: 1.15, carGrip: 1.25, carRear: 1, carBrake: 1.2, carStiff: 1, carDamp: 1.1, carSteer: 1, carAssist: 0.6, carAbs: 1, carTc: 0.8 },
  Balanced: { carPower: 1, carGrip: 1, carRear: 1, carBrake: 1, carStiff: 1, carDamp: 1, carSteer: 1, carAssist: 0.35, carAbs: 1, carTc: 0.75 },
  Drift: { carPower: 1.5, carGrip: 0.85, carRear: 0.78, carBrake: 1, carStiff: 0.9, carDamp: 0.9, carSteer: 1.2, carAssist: 0.1, carAbs: 1, carTc: 0 },
  Sim: { carPower: 1, carGrip: 1.05, carRear: 1, carBrake: 1, carStiff: 1.1, carDamp: 1, carSteer: 0.9, carAssist: 0, carAbs: 0, carTc: 0 },
};

export function createVehicleLab(app) {
  const lab = { active: false, cars: [], cur: null, tier: 'high', touch: { str: 0, thr: 0, brk: 0, hb: 0, on: false }, hooks: [], root: null, seq: 0, damageMult: 1, dmg: null };
  lab.tier = (matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600 || (navigator.hardwareConcurrency || 8) <= 4) ? 'low' : 'high';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // ---------- the arena ----------
  const ex = c => app.core.exec(c);
  function buildArena() {
    const piece = (prefab, x, z, size, ry = 0, extra = {}) => ex({ cmd: 'entity.create', prefab, position: [x, 0, z], rotation: [0, ry, 0], parameters: { ...(size ? { size } : {}), ...extra } });
    piece('build.ramp', 0, -22, [7, 2.2, 12]);                 // jump ramp straight ahead
    piece('build.ramp', -26, 56, [7, 2.2, 12], Math.PI);       // second kicker for the other direction (rises toward +z)
    piece('build.block', -36, -10, [30, 3, 1.2]);              // long wall
    piece('build.block', 38, -10, [1.2, 3, 30]);               // crash wall
    piece('build.block', 14, 30, [4, 1, 4]); piece('build.block', 20, 30, [4, 1.6, 4]); piece('build.block', 26, 30, [4, 2.2, 4]);   // stepped kerbs
    for (let i = 0; i < 6; i++) piece('build.cylinder', -14 + i * 5.5, 20);                                                                 // slalom pillars
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) ex({ cmd: 'entity.create', prefab: 'prop.crate', position: [-24 + i * 1.1, 0, -34 + j * 1.1] });   // a stack of crates to plough through
    ex({ cmd: 'entity.create', prefab: 'spawn.player', position: [4, 0, 40] });
  }

  // ---------- cars ----------
  lab.spawn = (profile = 'coupe', opts = {}) => {
    const rt = app.lv.rt; if (!rt) return null;
    const n = lab.cars.length, ang = (n % 6) * 0.9, x = opts.x ?? (n ? lab.cars[n - 1].cp.x + 6 : 0), z = opts.z ?? 14 - Math.floor(n / 6) * 8, yaw = opts.yaw ?? Math.PI;
    const car = new Car(app, x, 0, z, yaw, { profile: opts.def ? undefined : profile, def: opts.def, model: opts.model, color: opts.color || ['#344b62', '#9c5144', '#b7b8b4', '#5a6e4c', '#c9a227', '#6d4c8a'][n % 6], id: 'lab-car-' + (++lab.seq) });
    void ang; car.labName = opts.name || (car.p.name || 'Car') + ' ' + lab.seq; car.labSpawn = { x, z, yaw }; rt.cars.push(car); lab.cars.push(car); car.input.hb = 1;
    if (!lab.dmg) lab.dmg = createDamage(app, lab); lab.dmg.attach(car); car.dmg.mult = lab.damageMult;
    for (const h of lab.hooks) h(car); lab.refresh(); return car;
  };
  lab.drive = car => {
    const P = app.player; if (!car || !P) return; const old = app.driving;
    if (old && old !== car) { old.driven = false; old.driver = null; old.input.thr = old.input.str = old.input.brk = 0; old.input.hb = 1; }
    app.seats.hold(P); car.driver = P; car.driven = true; car.input.hb = 0; app.driving = car; lab.cur = car; if (!app.session.is('vehicle')) app.session.enter('vehicle'); app.seats.seatPose(car, P);
    app.rig.tDist = Math.max(7, car.p.L * 1.9); app.rig.tPitch = 0.3; lab.refresh();
  };
  lab.upright = car => { car = car || lab.cur; if (!car) return; const p = car.cp, y = car.yaw(); car.reset(p.x, Math.max(0, p.y) + 0.6, p.z, y); };
  lab.repair = car => { car = car || lab.cur; if (car && car.dmg) car.dmg.repair(); };
  lab.resetCar = car => { car = car || lab.cur; if (!car) return; const s = car.labSpawn; car.reset(s.x, 0, s.z, s.yaw); lab.repair(car); for (const h of lab.onReset || []) h(car); };
  lab.resetAll = () => { lab.cars.forEach(c => lab.resetCar(c)); };
  lab.remove = car => {
    const rt = app.lv.rt; if (!car || !rt) return; if (app.driving === car) { app.driving = null; if (app.session.is('vehicle')) app.session.leave('vehicle'); app.seats.release(app.player); car.driver = null; }
    for (const h of lab.onRemove || []) h(car); car.dispose(); rt.cars = rt.cars.filter(c => c !== car); lab.cars = lab.cars.filter(c => c !== car); if (lab.cur === car) lab.cur = lab.cars[0] || null; if (lab.cur && !app.driving) lab.drive(lab.cur); lab.refresh();
  };
  lab.cycle = d => { if (!lab.cars.length) return; const i = Math.max(0, lab.cars.indexOf(lab.cur)); lab.drive(lab.cars[(i + d + lab.cars.length) % lab.cars.length]); };
  lab.setCrashRoll = v => { TUNE.crashRoll = v; };
  lab.preset = name => { Object.assign(TUNE, PRESETS[name] || DEFAULTS); lab.refresh(); };

  // ---------- start ----------
  lab.start = async () => {
    if (lab.dmg) { lab.dmg.dispose(); lab.dmg = null; }
    app.newScene('blank'); app.core.noSave = true; app.name = 'VEHICLE LAB'; app.setMode('edit'); app.ui.hideStart && app.ui.hideStart();
    buildArena(); ex({ cmd: 'level.play' });
    for (let i = 0; i < 120 && !app.lv.rt; i++) await new Promise(r => setTimeout(r, 100));
    if (!app.lv.rt) { app.ui.toast('Physics did not start, so there is nothing to drive. Reload the page.'); return false; }
    lab.cars = []; lab.active = true; lab.install(); lab.mount(); const first = lab.spawn('coupe', { x: 0, z: 14 }); lab.drive(first);
    app.ui.brand && app.ui.brand(); app.ui.say('W/S or arrows drive · Space handbrake · R upright · [ ] switch car · N another car', 7000); return true;
  };
  lab.stop = () => { lab.active = false; if (lab.root) { lab.root.remove(); lab.root = null; } lab.cars = []; lab.cur = null; };

  // ---------- panel ----------
  lab.mount = () => {
    if (lab.root) lab.root.remove(); if (!document.getElementById('vl-css')) { const s = el('style'); s.id = 'vl-css'; s.textContent = CSS; document.head.appendChild(s); }
    const root = lab.root = el('div', 'vl'), bar = el('div', 'vl-bar'), mk = (t, f) => { const b = el('button', '', t); b.onclick = f; return b; };
    const sheetCars = el('div', 'vl-sheet'), sheetTune = el('div', 'vl-sheet'); lab.sheets = { cars: sheetCars, tune: sheetTune };
    const tog = s => { for (const k of Object.values(lab.sheets)) if (k !== s) k.classList.remove('on'); s.classList.toggle('on'); lab.refresh(); };
    bar.append(mk('Cars', () => tog(sheetCars)), mk('Tune', () => tog(sheetTune)), mk('Upright', () => lab.upright()), mk('Repair', () => lab.repair()), mk('Reset', () => lab.resetAll()));
    const touch = el('div', 'vl-touch'), rail = el('div', 'vl-steer', '<i></i>'), pedals = el('div', 'vl-pedals'), knob = rail.firstChild;
    const pedal = (txt, key, cls = '') => { const b = el('button', cls, txt); b.style.pointerEvents = 'auto'; const on = v => e => { e.preventDefault(); lab.touch[key] = v; lab.touch.on = true; b.classList.toggle('on', !!v); }; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); on(1)(e); }); b.addEventListener('pointerup', on(0)); b.addEventListener('pointercancel', on(0)); return b; };
    pedals.append(pedal('Hand', 'hb', 'vl-hb'), pedal('Brake', 'brk'), pedal('Gas', 'thr'));
    let sx = 0, sid = -1; rail.addEventListener('pointerdown', e => { sid = e.pointerId; rail.setPointerCapture(sid); sx = e.clientX; lab.touch.on = true; e.preventDefault(); });
    rail.addEventListener('pointermove', e => { if (e.pointerId !== sid) return; const w = rail.clientWidth / 2 - 40, v = clamp((e.clientX - rail.getBoundingClientRect().left - rail.clientWidth / 2) / w, -1, 1); lab.touch.str = -v; knob.style.transform = `translateX(${v * w}px)`; void sx; });
    const rel = e => { if (e.pointerId !== sid) return; sid = -1; lab.touch.str = 0; knob.style.transform = ''; }; rail.addEventListener('pointerup', rel); rail.addEventListener('pointercancel', rel);
    touch.append(rail, pedals); if (matchMedia('(pointer:coarse)').matches || /[?&]touch=1/.test(location.search)) touch.classList.add('on');
    root.append(bar, sheetCars, sheetTune, touch);
    document.body.appendChild(root); lab.refresh();
  };
  lab.refresh = () => {
    if (!lab.root) return; const S = lab.sheets, c = S.cars; c.innerHTML = '<h4>Add a car</h4>';
    const row = el('div', 'vl-row'); for (const k of Object.keys(VEHICLES)) { const b = el('button', '', VEHICLES[k].name); b.onclick = () => lab.drive(lab.spawn(k)); row.appendChild(b); }
    for (const h of lab.addButtons || []) row.appendChild(h()); c.appendChild(row); c.appendChild(el('h4', '', 'In the arena'));
    for (const car of lab.cars) { const r = el('div', 'vl-car'), nm = el('span', '', car.labName + (car === lab.cur ? ' · driving' : '')), d = el('button', '', 'Drive'), x = el('button', '', 'Remove'); d.onclick = () => lab.drive(car); x.onclick = () => lab.remove(car); r.append(nm, d, x); c.appendChild(r); }
    const t = S.tune; t.innerHTML = '<h4>Feel</h4>'; const pr = el('div', 'vl-row'); for (const k of Object.keys(PRESETS)) { const b = el('button', '', k); b.onclick = () => lab.preset(k); pr.appendChild(b); } t.appendChild(pr); t.appendChild(el('h4', '', 'Handling'));
    for (const [key, label, lo, hi, st] of SCHEMA.Vehicle) { const w = el('div', 'vl-sl'), l = el('label', '', label), i = el('input'), o = el('output'); i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = TUNE[key]; o.textContent = (+TUNE[key]).toFixed(2); i.oninput = () => { TUNE[key] = +i.value; o.textContent = (+i.value).toFixed(2); }; w.append(l, i, o); t.appendChild(w); }
    const rs = el('button', '', 'Back to defaults'); rs.onclick = () => lab.preset('Balanced'); t.appendChild(rs); { const w = el('div', 'vl-sl'), l = el('label', '', 'Damage ×'), i = el('input'), o = el('output'); i.type = 'range'; i.min = 0; i.max = 3; i.step = 0.1; i.value = lab.damageMult; o.textContent = (+lab.damageMult).toFixed(1); i.oninput = () => { lab.damageMult = +i.value; o.textContent = (+i.value).toFixed(1); if (lab.dmg) lab.dmg.mult = lab.damageMult; for (const c of lab.cars) if (c.dmg) c.dmg.mult = lab.damageMult; }; w.append(l, i, o); t.appendChild(w); }
    for (const h of lab.tuneExtras || []) h(t);
  };

  // ---------- input: sits right after the engine's own 'control' system and overrides it for the car being driven ----------
  const keys = new Set(); let padLast = { x: 0, y: 0 };
  addEventListener('keydown', e => { if (!lab.active || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
    if (k === 'r') lab.upright(); else if (k === 'backspace') { lab.resetCar(); e.preventDefault(); } else if (k === ']') lab.cycle(1); else if (k === '[') lab.cycle(-1); else if (k === 'n') lab.drive(lab.spawn(lab.cur ? lab.cur.profile === 'custom' ? 'coupe' : lab.cur.profile : 'coupe', { x: lab.cur ? lab.cur.cp.x + 6 : 0, z: lab.cur ? lab.cur.cp.z + 5 : 14 })); keys.add(k); });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  const dz = (v, d = 0.12) => Math.abs(v) < d ? 0 : Math.sign(v) * (Math.abs(v) - d) / (1 - d);
  const fn = dt => {
    const car = app.driving; if (!lab.active || !car || !car.driven || !app.lv.rt || !app.lv.rt.cars.includes(car)) return; const I = car.input, T = lab.touch;
    if (lab.ctl) { Object.assign(I, lab.ctl); return; }   // scripted control (tests, demos): wins over every device
    if (T.on && (T.thr || T.brk || T.str || T.hb || T.hold)) { T.hold = T.thr || T.brk || T.str || T.hb; I.thr = T.thr - T.brk; I.brk = 0; I.str = T.str; I.hb = T.hb; return; }
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null;
    if (gp) { const rt = gp.buttons[7] ? gp.buttons[7].value : 0, lt = gp.buttons[6] ? gp.buttons[6].value : 0, sx = dz(gp.axes[0] || 0), sy = dz(gp.axes[1] || 0), a = gp.buttons[0] && gp.buttons[0].pressed, x = gp.buttons[2] && gp.buttons[2].pressed;
      if (rt > 0.02 || lt > 0.02 || sx) { const curve = v => Math.sign(v) * Math.pow(Math.abs(v), 1.4); I.thr = clamp(rt - lt, -1, 1) || -sy; I.str = -curve(sx); I.hb = a ? 1 : 0; if (x && !padLast.x) lab.upright(); if (gp.buttons[5] && gp.buttons[5].pressed && !padLast.y) lab.cycle(1); padLast = { x: x ? 1 : 0, y: gp.buttons[5] && gp.buttons[5].pressed ? 1 : 0 }; return; } }
    void dt;
  };
  lab.install = () => { const sys = app.session.systems; if (sys.get('vlab-input')) return; const idx = sys.list.findIndex(s => s.name === 'control'); if (idx < 0) return false; sys.list.splice(idx + 1, 0, { name: 'vlab-input', fn, enabled: true, when: null }); sys.timing['vlab-input'] = 0; return true; };
  createRig(app, lab); app.vlab = lab; return lab;
}
