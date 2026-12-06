// Vehicle crashes: turns Rapier's contact-force events into one record per car per hit ({dv, point, dir, other}) and adds the roll that the box chassis alone cannot produce.
// Why the extra roll: real impacts land on bumpers, sills and tyres, low on the car, below the centre of mass, so a hard hit tips the body over its wheels; our chassis is two boxes
// whose contact point sits near mid height, so the plain rigid-body response under-rotates. We add the missing angular impulse (contact moved down to wheel level, scaled by TUNE.crashRoll).
// Listeners (vdamage.js, sound, camera shake) subscribe with app.vcrash.on(fn). Events below 2.5 m/s of delta-v are scrapes and ignored.
import * as THREE from 'three';
import { clamp } from './util.js';
import { TUNE } from './tune.js';

const V = new THREE.Vector3(), Pt = new THREE.Vector3(), Jv = new THREE.Vector3(), Q = new THREE.Quaternion();
export function createCrash(app) {
  const C = { listeners: [], log: [], t: 0 };
  C.on = fn => { C.listeners.push(fn); return () => { C.listeners = C.listeners.filter(f => f !== fn); }; };
  const handle = h => {
    const P = app.phys; if (!P.ready || !P.eq) return; const w = P.world; C.t += h;
    P.eq.drainContactForceEvents(ev => {
      const c1 = w.getCollider(ev.collider1()), c2 = w.getCollider(ev.collider2()); if (!c1 || !c2) return;
      const a = c1.userData && c1.userData.car, b = c2.userData && c2.userData.car, f = ev.totalForceMagnitude(), d = ev.maxForceDirection(); if (!a && !b) return;
      // contact point: world space, from the narrow phase
      let pt = null, nrm = null; try { w.contactPair(c1, c2, (m, flipped) => { const n = m.numContacts(); if (!n) return; let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { const p = m.solverContactPoint(i); x += p.x; y += p.y; z += p.z; } pt = { x: x / n, y: y / n, z: z / n }; const nn = m.normal(); nrm = { x: nn.x, y: nn.y, z: nn.z, flipped }; }); } catch (e) { /* pair already gone */ }
      for (const [car, other, sign] of [[a, b || null, -1], [b, a || null, 1]]) {
        if (!car) continue; const J = f * h, dv = J / car.mass; if (dv < 2.5) continue;
        // Rapier's maxForceDirection is the force on collider 2, so the car (collider 1) feels the opposite
        Jv.set(d.x * sign, d.y * sign, d.z * sign); const mag = Jv.length() || 1; Jv.multiplyScalar(1 / mag);
        const body = car.body, com = body.worldCom(), p = pt || { x: com.x, y: com.y, z: com.z };
        // roll assist: move the effective contact point down to wheel level
        if (Math.abs(Jv.y) < 0.6 && TUNE.crashRoll > 0) { const gy = car.cp.y - 0.8 + 0.22, dy = Math.max(0, p.y - gy), k = TUNE.crashRoll * clamp(dv / 12, 0.2, 1.4); body.applyTorqueImpulse({ x: -dy * Jv.z * J * k, y: 0, z: dy * Jv.x * J * k }, true); }
        // record in the car's own frame
        Q.copy(car.cq).invert(); V.set(p.x - car.cp.x, p.y - car.cp.y, p.z - car.cp.z).applyQuaternion(Q); Pt.copy(V); const dl = new THREE.Vector3().copy(Jv).applyQuaternion(Q);
        const rec = { car, other, dv, impulse: J, point: Pt.clone(), dir: dl, worldPoint: new THREE.Vector3(p.x, p.y, p.z), worldDir: Jv.clone(), t: C.t }; C.log.push(rec); if (C.log.length > 64) C.log.shift();
        for (const fn of C.listeners) fn(rec);
        if (app.rig && car === app.driving) app.rig.addTrauma(clamp(dv / 20, 0.1, 0.8)); if (app.fx) app.fx.play('heavy', clamp(dv / 14, 0.3, 1));
        if (app.events) app.events.emit('vehicle.crash', { car: car.id, other: other ? other.id : null, strength: +dv.toFixed(1) });
      }
    });
  };
  app.phys.afterStep.push(handle); app.vcrash = C; return C;
}
