// Drive effects for any Car, driven by `app.driving` (or every car in view for the audio-less parts): tyre squeal, road roar and wind through Core's audio bus (the engine voice is fx.engine),
// skid marks that are baked into one fading ribbon mesh, wet-road spray, headlight beams you can see in rain, and the driver HUD (real speed, gear, time).
// Everything reads the Car's own numbers (speed, rpm, gear, slip, wheel contact); nothing here changes the physics. No audio files.
import { WheelWake, rapierWheelWake } from './wheelwake.js';
import { fmtMoney } from './economy.js';
import { clamp } from './util.js';
import { stream } from './rng.js';
const RND = stream('core/drivefx');

const KMH = 3.6;

export class DriveFx {
  constructor(app) {
    this.a = app; this.t = 0; this.audio = null; this.hud = null; this.wake = new WheelWake(app.scene);
    this.mountHud();
  }
  mountHud() {
    if (!document.getElementById('dh-css')) { const st = document.createElement('style'); st.id = 'dh-css'; st.textContent = `.dh{position:fixed;z-index:25;pointer-events:none;font:600 12px/1 system-ui,sans-serif;color:#f4efe6;letter-spacing:.04em;opacity:0;transition:opacity .35s}
.dh.on{opacity:1}.dh .g{background:rgba(18,18,20,.5);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.16);border-radius:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.22)}
#dh-speed{right:max(16px,env(safe-area-inset-right));bottom:calc(86px + env(safe-area-inset-bottom));padding:12px 16px;text-align:right;min-width:120px}
#dh-speed b{display:block;font-size:44px;line-height:1;font-weight:300;font-variant-numeric:tabular-nums}#dh-speed small{opacity:.6;font-size:11px;text-transform:uppercase;letter-spacing:.16em}
#dh-speed .r{display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:10px}#dh-gear{font-size:20px;font-weight:700}
#dh-rpm{height:4px;border-radius:2px;background:rgba(255,255,255,.14);margin-top:8px;overflow:hidden}#dh-rpm i{display:block;height:100%;width:0;background:#e9dfc8;transform-origin:left}#dh-rpm.hot i{background:#f08a5d}
#dh-fuel{height:4px;border-radius:2px;background:rgba(255,255,255,.14);margin-top:8px;overflow:hidden}#dh-fuel i{display:block;height:100%;width:100%;background:#cfe0c8;transform-origin:left}#dh-fuel.low i{background:#f08a5d}#dh-fuel.low~.r span,.dh-low{color:#f08a5d}
#dh-wallet{right:max(16px,env(safe-area-inset-right));top:calc(64px + env(safe-area-inset-top));padding:8px 13px;font-variant-numeric:tabular-nums;letter-spacing:.1em}
#dh-clock{left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);padding:9px 14px;font-variant-numeric:tabular-nums;letter-spacing:.14em}
@media (max-width:520px){#dh-speed{bottom:calc(150px + env(safe-area-inset-bottom));padding:9px 12px}#dh-speed b{font-size:34px}}`; document.head.appendChild(st); }
    const mk = (id, html) => { const d = document.createElement('div'); d.id = id; d.className = 'dh g'; d.innerHTML = html; (document.getElementById('ui') || document.body).appendChild(d); return d; };
    this.hud = { speed: mk('dh-speed', '<small>km/h</small><b>0</b><div class="r"><small>Gear</small><span id="dh-gear">N</span></div><div id="dh-rpm"><i></i></div><div class="r"><small>Fuel</small><span id="dh-fl">--</span></div><div id="dh-fuel"><i></i></div>'), clock: mk('dh-clock', '--:--'), wallet: mk('dh-wallet', 'R0') };
    this.hud.speed.classList.remove('g'); this.hud.speed.classList.add('g'); this.hud.speed.classList.remove('on'); this.hud.clock.classList.remove('on');
    this.els = { n: this.hud.speed.querySelector('b'), gear: this.hud.speed.querySelector('#dh-gear'), rpm: this.hud.speed.querySelector('#dh-rpm'), bar: this.hud.speed.querySelector('#dh-rpm i') };
  }
  // ---- audio: engine voice (two detuned oscillators through a rpm-following low-pass), intake noise, tyre squeal ----
  bed(car) {
    const c = this.a.fx && this.a.fx.audio; if (!c || c.state !== 'running') return null;
    if (!this.audio) {
      const out = c.createGain(); out.gain.value = 0; out.connect(this.a.fx.out || c.destination);
      const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = RND() * 2 - 1;
      const mkNoise = (type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(out); s.start(); return { fl, g }; };
      this.audio = { c, out, squeal: mkNoise('bandpass', 1900, 7), roll: mkNoise('lowpass', 420, 0.7), wind: mkNoise('highpass', 900, 0.4) };
    }
    return this.audio;
  }
  sound(car, dt) {
    const au = this.bed(car); if (!au) return; const c = au.c, t = c.currentTime, on = !!car; au.out.gain.setTargetAtTime(on ? 1 : 0, t, 0.15); if (!on) return;
    const sp = car.speed;
    au.squeal.g.gain.setTargetAtTime(clamp(car.skid || 0, 0, 1) * 0.16, t, 0.05); au.squeal.fl.frequency.setTargetAtTime(1500 + clamp(sp, 0, 40) * 18, t, 0.1);
    au.roll.g.gain.setTargetAtTime(clamp(sp / 30, 0, 1) * 0.1 * (1 + (this.a.weather ? this.a.weather.wet : 0) * 0.8), t, 0.1); au.wind.g.gain.setTargetAtTime(clamp((sp - 12) / 50, 0, 1) * 0.07, t, 0.1);
  }
  // ---- per-car effects (marks, spray, skid level) ----
  car(car, dt, now) {
    const p = car.p, wet = this.a.weather ? this.a.weather.wet : 0, sp = car.speed; let skid = 0;
    const slide = sp > 3 ? Math.min(1, Math.max(0, car.slip - 0.1) * 3.2) : 0, locked = car.braking && sp > 9 ? 0.55 : 0, hb = car.input.hb > 0.3 && sp > 4 ? 0.9 : 0, burn = car.input.thr > 0.9 && sp < 7 && car.rpm > 3000 && !car.ai ? 0.35 : 0;
    skid = Math.max(slide, locked * (wet > 0.4 ? 0.7 : 1), hb, burn); car.skid = skid;
    rapierWheelWake(this.wake, car, this.a, dt, skid);
  }
  update(dt, camera) {
    const A = this.a; this.t += dt; if(this.wakeScene!==A.lv?.rt){this.wakeScene=A.lv?.rt;this.wake.clear();} const car = A.driving, cars = new Set(A.lv && A.lv.rt ? A.lv.rt.cars : []); if(car?.wheelDef)cars.add(car);
    for (const c of cars) if (c?.wheelDef && (c.driven || c.ai || c === car)) this.car(c, dt, this.t);
    if (car && car.driven && A.save) { this.odo = (this.odo || 0) + (car.odometer - (this.lastOdo ?? car.odometer)); this.lastOdo = car.odometer; if (this.t - (this.odoT || 0) > 1 && this.odo > 1) { A.save.add('vehicles.odo.' + car.profile, Math.round(this.odo)); this.odo = 0; this.odoT = this.t; } } else this.lastOdo = null;
    const day=A.env?.day??1, wind=A.env?.p?.wind||0; this.wake.tick(dt,{camera,wind:wind*1.2,light:[.18+.82*day,.20+.80*day,.24+.76*day]});
    this.sound(car && car.driven ? car : null, dt);
    // HUD
    const H = this.els; if (H) {
      const drv = car && car.driven; this.hud.speed.classList.toggle('on', !!drv); this.hud.clock.classList.toggle('on', !!(A.env && A.mode === 'explore'));
      if (drv) { const kmh = Math.round(car.speed * KMH), rev = car.reversing || car.fwd < -0.5; if (H.n.textContent !== String(kmh)) H.n.textContent = kmh; const g = rev ? 'R' : car.speed < 0.6 && !car.input.thr ? 'N' : String(car.gear); if (H.gear.textContent !== g) H.gear.textContent = g; H.bar.style.transform = `scaleX(${clamp(car.rpm / 7000, 0, 1)})`; H.rpm.classList.toggle('hot', car.rpm > 6200); }
      if (drv && car.fuel) { const f = car.fuel, fl = H.fl || (H.fl = document.getElementById('dh-fl')), fb = H.fb || (H.fb = document.querySelector('#dh-fuel')), t = f.enabled ? Math.round(f.level) + ' L' : '∞'; if (fl.textContent !== t) fl.textContent = t; fb.firstElementChild.style.transform = `scaleX(${f.enabled ? clamp(f.frac, 0, 1) : 1})`; fb.classList.toggle('low', f.low || f.empty); fl.classList.toggle('dh-low', f.low || f.empty); }
      const eco = A.economy; if (eco) { const w = this.hud.wallet, bal = eco.wallet.balance; if (this.walletBal !== bal) { if (this.walletBal !== undefined) this.walletUntil = this.t + 5; this.walletBal = bal; w.textContent = fmtMoney(bal); } w.classList.toggle('on', A.mode === 'explore' && (this.t < (this.walletUntil || 0) || !!(A.shop && A.player && A.shop.nearestStore(A.player.pos, 14)))); }
      const tm = A.env ? A.env.p.time : 0, hh = Math.floor(tm) % 24, mm = Math.floor((tm % 1) * 60), s = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); if (this.hud.clock.textContent !== s) this.hud.clock.textContent = s; this.hud.clock.style.visibility = A.lv?.rt?.job ? 'hidden' : '';
    }
  }
  dispose() { this.wake.dispose(); if (this.hud) { this.hud.speed.remove(); this.hud.clock.remove(); } if (this.audio) { try { this.audio.out.disconnect(); } catch (e) { /* closed */ } } }
}
