// Vehicle placement in generated cities (pure): no car of any kind overlaps a building footprint or interior, a canopy column, a planter or another car, and every car stands on a
// road lane, car park or driveway. Also covers the spawn dock's search (summoned cars) from every kind of position, including from inside a building.
import test from 'node:test'; import assert from 'node:assert/strict';
import { planCity, planSurf } from '../src/core/citygen.js'; import { SURF } from '../src/core/surf.js';
import { footprints, carHitsRect, carSpotOk, findCarSpot, carCorners, carsOverlap } from '../src/core/carspawn.js';
import { mulberry32 } from '../src/core/util.js';

const ALL = plan => [...plan.blocks.flatMap(b => b.cars.map(c => ({ ...c, src: 'block:' + b.role }))), ...plan.curbCars.map(c => ({ ...c, src: 'curb' })), ...plan.fixedCars.map(c => ({ ...c, src: 'fixed' }))];

test('every planned car (parked, curbside, player cars) is clear of every building, interior, column and planter, on a legal surface, over 120 seeds and 3 sizes', () => {
  let cars = 0, srcs = new Set();
  for (const size of [3, 5]) for (let seed = 1; seed <= 120; seed++) {
    const plan = planCity({ size, seed }), fps = footprints(plan), surf = planSurf(plan), all = ALL(plan); assert.equal(plan.droppedCars, 0, `seed ${seed}: the planner had to drop ${plan.droppedCars} car(s) it placed on a footprint (generator bug)`);
    for (const c of all) { cars++; srcs.add(c.src.split(':')[0]);
      for (const f of fps) assert.ok(!carHitsRect(c.x, c.z, c.yaw, f, 0), `seed ${seed} ${c.src}: car at ${c.x.toFixed(1)},${c.z.toFixed(1)} overlaps a ${f.kind}`);
      for (const g of plan.green) assert.ok(!carHitsRect(c.x, c.z, c.yaw, g, 0), `seed ${seed} ${c.src}: car on a ${g.kind}`);
      for (const [px, pz] of [[c.x, c.z], ...carCorners(c.x, c.z, c.yaw, 0)]) assert.ok([SURF.ASPHALT, SURF.PARKING, SURF.DRIVEWAY].includes(surf(px, pz)), `seed ${seed} ${c.src}: car at ${c.x.toFixed(1)},${c.z.toFixed(1)} has a wheel on class ${surf(px, pz)}`); }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z) < 6 && carsOverlap(all[i].x, all[i].z, all[i].yaw, all[j])) assert.fail(`seed ${seed}: two cars overlap (${all[i].src}, ${all[j].src})`);
  }
  assert.ok(cars > 4000 && ['block', 'curb', 'fixed'].every(k => srcs.has(k)), 'the test saw cars of every source (not vacuous): ' + cars + ' ' + [...srcs]);
});

test('control: the checker rejects a car in the middle of a building, in a planter and on the pavement', () => {
  const plan = planCity({ size: 5, seed: 7 }), fps = footprints(plan), surf = planSurf(plan), b = plan.blocks.flatMap(q => q.parcels).find(p => p.kind === 'building');
  assert.equal(carSpotOk(plan, fps, surf, b.cx, b.cz, 0), false, 'inside a building');
  const pl = plan.green.find(g => g.kind === 'planter'); assert.equal(carSpotOk(plan, fps, surf, (pl.x0 + pl.x1) / 2, (pl.z0 + pl.z1) / 2, 0), false, 'on a planter');
  const r = plan.roads.find(q => q.axis === 'x'); assert.equal(carSpotOk(plan, fps, surf, 0.5, r.pos + r.hw + 1.2, 0), false, 'on the pavement');
  assert.equal(carSpotOk(plan, fps, surf, -20, r.pos, Math.PI / 2), true, 'a lane is legal');
});

test('the old suburb layout is what this fixes: a car 5 m in from the block edge in front of a house is inside the house', () => {
  // the previous generator put suburb cars at (house x + 4, edge - 5): that point lies inside the house, which carHitsRect must catch
  const plan = planCity({ size: 5, seed: 7 }), fps = footprints(plan), b = plan.blocks.find(q => q.role === 'suburb'), houses = b.parcels.filter(p => p.use === 'house');
  let caught = 0; for (const h of houses) { const row = h.cz >= b.cz ? 1 : -1, edge = row > 0 ? b.rect[3] : b.rect[1]; if (fps.some(f => carHitsRect(h.cx + 4, edge - row * 5, row > 0 ? 0 : Math.PI, f, 0))) caught++; }
  assert.ok(caught >= 2, 'old placement overlaps houses: ' + caught);
});

test('summoning a car from the dock: from 600 random places (streets, plots, pavements, inside buildings) a legal spot is found and it is never inside a building', () => {
  const rnd = mulberry32(5); let inside = 0, found = 0, total = 0;
  for (const seed of [3, 7, 19]) { const plan = planCity({ size: 5, seed }), fps = footprints(plan), surf = planSurf(plan), blds = plan.blocks.flatMap(b => b.parcels.filter(p => p.kind === 'building'));
    for (let k = 0; k < 200; k++) { let x, z; if (k % 2 === 0 && blds.length) { const p = blds[Math.floor(rnd() * blds.length)]; x = p.cx + (rnd() - .5) * p.w * .8; z = p.cz + (rnd() - .5) * p.d * .8; inside++; } else { x = (rnd() - .5) * plan.half * 1.9; z = (rnd() - .5) * plan.half * 1.9; }
      const yaw = rnd() * 6.28, others = plan.curbCars; total++; const s = findCarSpot(plan, fps, surf, x, z, yaw, others, 6);
      assert.ok(s, `seed ${seed}: no spot from ${x.toFixed(1)},${z.toFixed(1)}`); found++;
      assert.ok(carSpotOk(plan, fps, surf, s.x, s.z, s.yaw, others), 'the spot found is legal');
      for (const f of fps) assert.ok(!carHitsRect(s.x, s.z, s.yaw, f, 0), 'summoned car overlaps a ' + f.kind); } }
  assert.equal(found, total); assert.ok(inside > 250);
});
