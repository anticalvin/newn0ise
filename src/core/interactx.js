// More affordance types for interact.js (registered into the same TYPES table, so doors, chairs, cars, lifts, beds and screens all share one runtime):
//   enter   get into a car through the seat contract (vehicleseat.js)
//   call    call the lift to this landing;  ride   travel to the next stop inside the cabin
//   sleep   rest until morning (fade, time advances);  toggle   switch something on or off (television, lamp)
//   slide   raise or lower a shutter along its own axis
// They publish the same `interaction.*` events as every other type, so rules.js missions and the phone can listen to them without special cases.
import * as THREE from 'three';
import { TYPES } from './interact.js';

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
void THREE;
