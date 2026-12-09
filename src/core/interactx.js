// More affordance types for interact.js (registered into the same TYPES table, so doors, chairs, cars, lifts, beds and screens all share one runtime):
//   enter   get into a car through the seat contract (vehicleseat.js)
//   call    call the lift to this landing;  ride   travel to the next stop inside the cabin
//   sleep   rest until morning (fade, time advances);  toggle   switch something on or off (television, lamp)
//   slide   raise or lower a shutter along its own axis
// They publish the same `interaction.*` events as every other type, so rules.js missions and the phone can listen to them without special cases.
import * as THREE from 'three';
import { TYPES } from './interact.js';
import { PumpSession, fmtMoney, FUEL_TYPES } from './economy.js';

const carOf = (w, e) => (w.a.lv.rt ? w.a.lv.rt.cars : []).find(c => c.fromEntity === e.id) || null;
const fade = (a, to, ms = 600) => { let el = document.getElementById('ix-fade'); if (!el) { el = document.createElement('div'); el.id = 'ix-fade'; el.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:60;transition:opacity .6s ease'; document.body.appendChild(el); } el.style.transitionDuration = ms + 'ms'; el.style.opacity = to; void a; };

Object.assign(TYPES, {
  enter: {
    verb: () => 'Get in',
    can: ({ w, st, e, actor }) => { const c = carOf(w, e); return !c ? 'This car is not in play.' : st.seat ? 'Already sitting.' : st.carrying ? 'Put that down first.' : c.driver ? 'Someone is driving.' : w.a.seats.busy() ? 'Busy.' : null; },
    run({ w, actor, e }) { const r = w.a.seats.enter(actor, carOf(w, e)); return r.ok ? null : r.msg; },
  },
  call: {
    verb: ({ e, aff }) => e.rt.lift && e.rt.lift.at() === aff.stop ? 'Lift is here' : 'Call lift',
    can: ({ e, aff }) => e.rt.lift ? (e.rt.lift.busy() ? 'The lift is moving.' : e.rt.lift.at() === aff.stop ? 'The doors are open.' : null) : 'No lift.',
    run({ w, actor, e, aff }) { e.rt.lift.send(aff.stop, null); e.moving = true; w.emit('called', { entity: e.id, actor: actor.id, stop: aff.stop }); return null; },
    tick(w, e, aff, dt) { if (aff.first) e.rt.lift.tick(w, e, dt); },
  },
  ride: {
    verb: ({ e }) => e.rt.lift ? 'Ride to ' + e.rt.lift.nextName() : 'Ride',
    can: ({ e, st }) => !e.rt.lift ? 'No lift.' : e.rt.lift.busy() ? 'The lift is moving.' : !e.rt.lift.doorsOpen() ? 'The doors are closed.' : st.carrying ? null : null,
    run({ w, actor, e }) { const L = e.rt.lift; if (!L.inside(actor)) return 'Step into the lift first.'; L.board(w, actor); L.send(L.next(), actor); e.moving = true; e.by = actor.id; w.emit('rode', { entity: e.id, actor: actor.id, to: L.name(L.next()) }); return null; },
    tick(w, e, aff, dt) { if (aff.first) e.rt.lift.tick(w, e, dt); },
  },
  sleep: {
    verb: ({ aff }) => aff.label || 'Sleep until morning',
    can: ({ st, e }) => st.carrying ? 'Put that down first.' : e.by ? 'Someone is in the bed.' : null,
    run({ w, actor, e }) { e.st.sleep = { t: 0, actor, phase: 'out' }; e.moving = true; e.by = actor.id; actor.frozen = true; fade(w.a, 1, 700); w.emit('sleeping', { entity: e.id, actor: actor.id }); return null; },
    tick(w, e, aff, dt) {
      const s = e.st.sleep; if (!s) return; s.t += dt; const A = w.a;
      if (s.phase === 'out' && s.t > 0.8) { s.phase = 'dark'; s.t = 0; const t0 = A.env.p.time, hours = ((aff.wake ?? 7) - t0 + 24) % 24 || 8; A.env.set({ time: (t0 + hours) % 24 }); s.hours = hours; if (A.weather) A.weather.set(Math.max(0, A.weather.target - 0.3)); A.events.emit('time.advanced', { hours: +hours.toFixed(1), time: A.env.p.time }); }
      else if (s.phase === 'dark' && s.t > 0.9) { s.phase = 'in'; s.t = 0; fade(A, 0, 900); }
      else if (s.phase === 'in' && s.t > 1.0) { e.st.sleep = null; e.moving = false; e.by = null; s.actor.frozen = false; w.emit('slept', { entity: e.id, actor: s.actor.id, hours: +s.hours.toFixed(1) }); }
    },
  },
  play: {   // the console: turns the nearest television on and starts the game; the character stands still until it is closed
    verb: ({ aff }) => 'Play ' + (aff.what || 'console'),
    can: () => null,
    run({ w, actor, e }) {
      if (e.st.playing) return null; e.st.playing = true; let tv = null, bd = 9; w.entries.forEach(x => { if (x.rec.prefab === 'home.tv') { const d = Math.hypot(x.obj.position.x - e.obj.position.x, x.obj.position.z - e.obj.position.z); if (d < bd) { bd = d; tv = x; } } });
      const was = tv && tv.st.on; if (tv && !tv.st.on) { tv.st.on = true; tv.rt.setOn && tv.rt.setOn(true); }
      import('./console.js').then(m => { e.st.game = m.playConsole(w.a, { onClose: () => { e.st.playing = false; e.st.game = null; if (tv && !was) { tv.st.on = false; tv.rt.setOn && tv.rt.setOn(false); } w.emit('played', { entity: e.id, actor: actor.id }); } }); });
      return null;
    },
  },
  toggle: {
    verb: ({ e, aff }) => (e.st.on ? 'Turn off' : 'Turn on') + (aff.what ? ' ' + aff.what : ''),
    can: () => null,
    run({ w, actor, e }) { e.st.on = !e.st.on; if (e.rt.setOn) e.rt.setOn(e.st.on); w.emit('toggled', { entity: e.id, actor: actor.id, on: e.st.on }); return null; },
    apply(e) { e.st.on = !!(e.rec.state && e.rec.state.on); if (e.rt.setOn) e.rt.setOn(e.st.on); },
  },
  slide: {
    verb: ({ e }) => e.st.open ? 'Close' : 'Open',
    can: () => null,
    run({ w, actor, e }) { e.st.open = !e.st.open; e.st.kt = e.st.open ? 1 : 0; e.moving = e.rt.moving = true; w.refresh(); w.emit(e.st.open ? 'opened' : 'closed', { entity: e.id, actor: actor.id }); return null; },
    tick(w, e, aff, dt) {
      const part = e.rt.parts[aff.part || 'leaf']; if (!e.moving) return; e.st.k += (e.st.kt - e.st.k) * (1 - Math.exp(-3.2 * dt)) + Math.sign(e.st.kt - e.st.k) * 0.002;
      part.position.y = e.st.k * (aff.lift || 2.6); if (Math.abs(e.st.kt - e.st.k) < 0.006) { e.st.k = e.st.kt; part.position.y = e.st.k * (aff.lift || 2.6); e.moving = e.rt.moving = false; w.refresh(); w.emit('settled', { entity: e.id, open: e.st.open }); }
    },
    apply(e, aff) { e.st.k = e.st.kt = e.st.open ? 1 : 0; const part = e.rt.parts && e.rt.parts[aff.part || 'leaf']; if (part) part.position.y = e.st.k * (aff.lift || 2.6); },
  },
});

// ---- refuel: stand at a pump with your own car stopped beside it, press Use. Fuel flows over time at the pump's price; the HUD shows litres and cost; Use again, walking away,
// a full tank or an empty wallet ends it, and only then is the wallet charged (once). Pumps and cars are plain entities, so any world with a station has working fuel.
const nearestCar = (w, e, max = 7) => { const cars = w.a.lv && w.a.lv.rt ? w.a.lv.rt.cars : [], p = e.obj.position; let best = null, bd = max; for (const c of cars) { if (c.dead || c.driven) continue; const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); if (d < bd) { bd = d; best = c; } } return best; };
let pumpPanel = null;
const panel = txt => { if (!txt) { if (pumpPanel) pumpPanel.style.opacity = '0'; return; } if (!pumpPanel) { pumpPanel = document.createElement('div'); pumpPanel.id = 'dh-pump'; pumpPanel.setAttribute('role', 'status'); pumpPanel.style.cssText = 'position:fixed;z-index:26;left:50%;top:calc(110px + env(safe-area-inset-top));transform:translateX(-50%);padding:12px 18px;border-radius:18px;font:600 13px/1.35 system-ui,sans-serif;letter-spacing:.04em;color:#f4efe6;text-align:center;background:rgba(18,18,20,.55);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.22);pointer-events:none;transition:opacity .25s;font-variant-numeric:tabular-nums'; document.body.appendChild(pumpPanel); } pumpPanel.textContent = txt; pumpPanel.style.opacity = '1'; };
const hoseTo = (e, car, on) => {   // a hose from the pump's hook to the car's fuel inlet, drawn as one stretched cylinder
  const hose = e.rt.parts.hose, nz = e.rt.parts.nozzle; hose.visible = on; nz.visible = !on; if (!on) return;
  const a = e.obj.localToWorld(new THREE.Vector3(0.36, 1.1, 0.12)), b = car.mesh.localToWorld(new THREE.Vector3(...car.fuelPort)), d = b.clone().sub(a), len = d.length();
  hose.parent.worldToLocal(a); hose.parent.worldToLocal(b); hose.position.copy(a).add(b).multiplyScalar(0.5); hose.scale.set(1, Math.max(0.01, len), 1); hose.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
};
Object.assign(TYPES, {
  refuel: {
    verb: ({ e }) => e.st.pump ? 'Stop fuelling' : 'Refuel',
    can: ({ w, e, aff, st }) => {
      if (e.st.pump) return null; if (st.carrying) return 'Put that down first.'; const eco = w.a.economy; if (eco && !eco.cfg.fuel) return 'Fuel is switched off in this world.';
      const car = nearestCar(w, e); if (!car) return 'Park your car beside the pump first.'; if (car.speed > 0.6) return 'Stop the car first.'; if (!car.fuel.enabled) return 'This vehicle does not need fuel.';
      if (car.fuel.space < 0.4) return 'The tank is full.'; if (eco && eco.wallet.balance < aff.price) return `Not enough money: ${fmtMoney(aff.price)} a litre, you have ${fmtMoney(eco.wallet.balance)}.`; return null;
    },
    run({ w, actor, e, aff }) {
      if (e.st.pump) { const s = e.st.pump.session.finish('Stopped'); T_end(w, e, actor, s); return null; }
      const car = nearestCar(w, e), eco = w.a.economy; if (!car) return 'Park your car beside the pump first.';
      const session = new PumpSession({ id: e.id + ':' + Date.now().toString(36), fuel: car.fuel, wallet: eco.wallet, pricePerL: aff.price, flow: 0.55 });
      e.st.pump = { session, car, actor }; e.moving = e.rt.moving = true; hoseTo(e, car, true); w.emit('refuelStarted', { entity: e.id, actor: actor.id, car: car.id || null }); w.a.hap && w.a.hap('tap'); return null;
    },
    tick(w, e, aff, dt) {
      const p = e.st.pump; if (!p) return; const s = p.session, car = p.car, pl = p.actor;
      const away = Math.hypot(pl.pos.x - e.obj.position.x, pl.pos.z - e.obj.position.z) > 5 || Math.hypot(car.pos.x - e.obj.position.x, car.pos.z - e.obj.position.z) > 9 || car.driven;
      if (!s.done) { s.tick(dt); if (away) s.finish('Walked away'); }
      hoseTo(e, car, !s.done); panel(s.done ? null : `${aff.fuel === 'diesel' ? 'Diesel' : 'Petrol'}  ${fmtMoney(aff.price)}/L\n${s.litres.toFixed(1)} L · ${fmtMoney(s.cost)} · tank ${Math.round(car.fuel.frac * 100)}%`);
      if (s.done) T_end(w, e, pl, s.charged);
    },
  },
});
function T_end(w, e, actor, charged) {
  const p = e.st.pump; if (!p) return; const car = p.car; e.st.pump = null; e.moving = e.rt.moving = false; hoseTo(e, car, false); panel(null);
  if (w.a.economy) w.a.economy.fuelLevels.set(car.fromEntity, +car.fuel.level.toFixed(2));   // the saved car keeps what you put in
  const c = charged || { litres: 0, cost: 0, why: 'Stopped' }; w.a.ui && w.a.ui.toast(c.litres > 0 ? `Fuelled ${c.litres.toFixed(1)} L · ${fmtMoney(c.cost)} (${c.why.toLowerCase()})` : 'No fuel taken'); w.a.hap && w.a.hap('ok');
  w.emit('refuelled', { entity: e.id, actor: actor.id, litres: c.litres, cost: c.cost, why: c.why });
}
void THREE;
