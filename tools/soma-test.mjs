// SOMA prototype test (node, headless Rapier, no rendering): stand, then push the torso with an impulse from 8 directions at rising strength and see whether the body recovers.
// Run: node tools/soma-test.mjs [--verbose]. "Recovered" = after 4 s torso still within 25 degrees of upright, COM above 0.6 of standing height, and still over its feet (xz drift < 1 m).
import RAPIER from '@dimforge/rapier3d-compat';
import { SomaRig, Balance, bodyDef } from '../src/core/soma/index.js';
await RAPIER.init();
const DT = 1 / 480, verbose = process.argv.includes('--verbose');
function run({ balance, push, dir, secs = 4, def = bodyDef(), assist = 0 }) {
  const w = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); w.timestep = DT;
  w.createCollider(RAPIER.ColliderDesc.cuboid(50, 0.5, 50).setTranslation(0, -0.5, 0).setFriction(1.0).setCollisionGroups((1 << 16) | 2));
  const rig = new SomaRig(RAPIER, w, def), bal = new Balance(rig, { assist }); bal.on = balance;
  for (let i = 0; i < 480; i++) { bal.step(DT); rig.drive(DT); w.step(); }   // settle 1 s
  const h0 = rig.com().p.y, p0 = rig.com().p.clone(); let steps0 = bal.stats.steps, minUp = 1;
  if (push) rig.push([Math.sin(dir) * push, 0, Math.cos(dir) * push]);
  for (let i = 0; i < secs / DT; i++) { bal.step(DT); rig.drive(DT); w.step(); minUp = Math.min(minUp, rig.upright()); }
  const c = rig.com(), drift = Math.hypot(c.p.x - p0.x, c.p.z - p0.z), up = rig.upright(), ok = up > Math.cos(25 * Math.PI / 180) && c.p.y > 0.6 * h0 && drift < 1 && Number.isFinite(c.p.y);
  const out = { ok, up: +up.toFixed(3), comH: +(c.p.y / h0).toFixed(2), drift: +drift.toFixed(2), steps: bal.stats.steps - steps0, minUp: +minUp.toFixed(2), h0: +h0.toFixed(3) };
  rig.dispose(); w.free(); return out;
}
let fail = 0; const say = (name, ok, extra = '') => { console.log((ok ? '  ok   ' : '  FAIL ') + name + (extra ? '  ' + extra : '')); if (!ok) fail++; };
const stand = run({ balance: true }); say('stands for 5 s without moving', stand.ok && stand.drift < 0.1 && stand.up > 0.98, JSON.stringify(stand));
const dirs = [...Array(8).keys()].map(i => i * Math.PI / 4), table = {};
for (const J of [5, 10, 15, 20, 30]) { table[J] = { on: dirs.map(d => run({ balance: true, push: J, dir: d }).ok), off: dirs.map(d => run({ balance: false, push: J, dir: d }).ok) }; if (verbose) console.log(J, JSON.stringify(table[J])); }
const asst = {}; for (const J of [20, 40, 60, 80]) asst[J] = dirs.map(d => run({ balance: true, assist: 0.25, push: J, dir: d }).ok);
for (const J of Object.keys(asst)) console.log(`  ASSISTED (outside force, capped at 0.25 body weight) push ${J} N·s: recovers ${asst[J].filter(Boolean).length}/8`);
const rate = a => a.filter(Boolean).length + '/' + a.length;
for (const J of Object.keys(table)) console.log(`  push ${J} N·s (torso impulse, about ${(J / 70).toFixed(2)} m/s): balance on recovers ${rate(table[J].on)}, balance off ${rate(table[J].off)}`);
say('recovers from a 5 N·s push in all 8 directions', table[5].on.every(Boolean));
say('the controller matters: balance on beats balance off at 10 N·s', table[10].on.filter(Boolean).length > table[10].off.filter(Boolean).length);
say('balance off falls from every push (the control is real)', Object.values(table).every(t => t.off.filter(Boolean).length <= 1));
const small = run({ balance: true, def: bodyDef({ height: 1.5, mass: 50 }), push: 4, dir: 0 }); say('a different body definition (1.50 m, 50 kg) recovers from a scaled forward push', small.ok, JSON.stringify(small));
say('assisted mode recovers from a 20 N·s push in all 8 directions (labelled: not unassisted)', asst[20].every(Boolean));
console.log('KNOWN LIMITS (not asserted, see docs/SOMA.md): pushes of 10 N·s and more mostly fail; recovery steps are triggered and tracked but do not yet land the body.');
console.log(fail ? 'soma-test: ' + fail + ' failed' : 'soma-test: ok'); process.exit(fail ? 1 : 0);
