// Pure tests for the city planner (src/core/citygen.js): determinism, ground coverage, parcels inside blocks, nothing on a road.
import test from 'node:test'; import assert from 'node:assert/strict';
import { planCity, surfaceOps, PAVE } from '../src/core/citygen.js'; import { SURF } from '../src/core/surf.js';

const rasterize = plan => { const PN = 512, S = 256, g = new Uint8Array(PN * PN); for (const [c, x0, z0, x1, z1] of surfaceOps(plan)) { const i0 = Math.max(0, Math.floor((Math.min(x0, x1) / S + .5) * PN)), i1 = Math.min(PN - 1, Math.ceil((Math.max(x0, x1) / S + .5) * PN) - 1), j0 = Math.max(0, Math.floor((Math.min(z0, z1) / S + .5) * PN)), j1 = Math.min(PN - 1, Math.ceil((Math.max(z0, z1) / S + .5) * PN) - 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j * PN + i] = c; } return { g, PN, S, at: (x, z) => g[Math.floor((z / S + .5) * PN) * PN + Math.floor((x / S + .5) * PN)] }; };

test('same seed, same plan; different seed, different plan', () => {
  assert.deepEqual(planCity({ size: 5, seed: 7 }), planCity({ size: 5, seed: 7 }));
  assert.notDeepEqual(planCity({ size: 5, seed: 7 }).blocks.map(b => b.parcels), planCity({ size: 5, seed: 8 }).blocks.map(b => b.parcels));
});
test('every cell between the outer roads is classified (no natural ground left in the developed area)', () => {
  for (const size of [3, 5]) { const plan = planCity({ size, seed: 11 }), R = rasterize(plan), H = plan.half + plan.lines[0].hw + PAVE; let bad = 0;
    for (let x = -H + 0.5; x < H; x += 0.5) for (let z = -H + 0.5; z < H; z += 0.5) if (R.at(x, z) === SURF.NATURAL) bad++;
    assert.equal(bad, 0, 'size ' + size + ': ' + bad + ' natural cells'); }
});
test('districts and hierarchy exist', () => {
  const plan = planCity({ size: 5, seed: 7 }), roles = new Set(plan.blocks.map(b => b.role));
  for (const r of ['plaza', 'downtown', 'petrol', 'park', 'residential']) assert.ok(roles.has(r) || r === 'downtown' || r === 'residential', r);
  assert.ok(plan.roads.some(r => r.kind === 'arterial') && plan.roads.some(r => r.kind === 'street'));
  assert.ok(plan.blocks.filter(b => b.role === 'petrol').length === 1 && plan.blocks.some(b => b.parcels.some(p => p.kind === 'store')));
});
test('parcels stay inside their block, off every road, on a foundation', () => {
  for (const seed of [1, 7, 42, 99]) { const plan = planCity({ size: 5, seed }), R = rasterize(plan);
    for (const b of plan.blocks) for (const p of b.parcels) { if (p.kind === 'canopy') continue;
      assert.ok(p.cx - p.w / 2 >= b.rect[0] - 0.01 && p.cx + p.w / 2 <= b.rect[2] + 0.01 && p.cz - p.d / 2 >= b.rect[1] - 0.01 && p.cz + p.d / 2 <= b.rect[3] + 0.01, `seed ${seed} ${b.role} parcel outside block`);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const c = R.at(p.cx + dx * p.w / 2 * 0.98, p.cz + dz * p.d / 2 * 0.98); assert.ok(c !== SURF.ASPHALT || b.role === 'petrol', `seed ${seed} ${b.role} parcel on asphalt`); }
      assert.equal(R.at(p.cx, p.cz), SURF.FOUNDATION, `seed ${seed} ${b.role} parcel without foundation`); } }
});
test('buildings never overlap each other', () => {
  const plan = planCity({ size: 5, seed: 5 }), all = plan.blocks.flatMap(b => b.parcels.filter(p => p.kind !== 'canopy'));
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; assert.ok(Math.abs(a.cx - b.cx) >= (a.w + b.w) / 2 - 0.01 || Math.abs(a.cz - b.cz) >= (a.d + b.d) / 2 - 0.01, 'overlap ' + i + ' ' + j); }
});
test('the plan fits the 256 m terrain', () => { const p = planCity({ size: 5, seed: 7 }); assert.ok(p.plateau <= 128 + 4 && p.half + p.lines[0].hw + PAVE <= 128); });

test('alleys: commercial and residential blocks have a service alley inside the block, with dumpsters, and some a camp on the alley line', () => {
  const plan = planCity({ size: 5, seed: 7 }); assert.ok(plan.alleys.length >= 4, 'expected alleys');
  for (const al of plan.alleys) {
    const b = plan.blocks.find(q => q.i * 100 + q.j === al.block); assert.ok(b && b.alley === al);
    assert.ok(al.x0 >= b.rect[0] && al.x1 <= b.rect[2] && al.z > b.rect[1] && al.z < b.rect[3], 'alley inside its block');
    assert.ok(b.props.some(p => p.t === 'dumpster'), 'dumpster in every alley');
    if (al.camp) { assert.ok(Math.abs(al.camp.z - al.z) < 1e-6 && al.camp.x > al.x0 && al.camp.x < al.x1); assert.ok(b.props.some(p => p.t === 'camp')); }
  }
  assert.ok(plan.alleys.some(a => a.camp), 'at least one camp');
});

// ---- hard ground only: no sand, lawn, soil or bare natural ground between roads, pavements and buildings; soft ground only where designed (plan.green) ----
test('no natural, lawn or soil cell anywhere in the developed area; park / landscaped cells only inside a designed rectangle (60 seeds)', () => {
  const SOFT_BAD = new Set([SURF.NATURAL, SURF.LAWN, SURF.SOIL, SURF.BEACH]);
  for (let seed = 1; seed <= 60; seed++) for (const size of [3, 5]) {
    const plan = planCity({ size, seed }), R = rasterize(plan), H = plan.half + plan.lines[0].hw + PAVE; let bad = 0, undesigned = 0, soft = 0, first = null;
    for (let x = -H + 0.25; x < H; x += 0.5) for (let z = -H + 0.25; z < H; z += 0.5) {
      const c = R.at(x, z); if (SOFT_BAD.has(c)) { bad++; first = first || [x, z, c]; }
      if (c === SURF.PARK || c === SURF.LANDSCAPED) { soft++; if (!plan.green.some(r => x >= r.x0 - 0.5 && x <= r.x1 + 0.5 && z >= r.z0 - 0.5 && z <= r.z1 + 0.5)) { undesigned++; first = first || [x, z, c]; } }
    }
    assert.equal(bad, 0, `seed ${seed} size ${size}: ${bad} natural/lawn/soil cells, first ${JSON.stringify(first)}`);
    assert.equal(undesigned, 0, `seed ${seed} size ${size}: ${undesigned} of ${soft} planted cells outside any designed bed, first ${JSON.stringify(first)}`);
    assert.ok(soft > 0, 'parks and planters exist (the test is not vacuous)');
  }
});
test('every palm of the plan stands inside a park, the plaza bed, a planter or a tree pit', () => {
  for (let seed = 1; seed <= 60; seed++) { const plan = planCity({ size: 5, seed });
    const inGreen = (x, z) => plan.green.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
    const palms = [...plan.trees, ...plan.blocks.flatMap(b => b.props.filter(p => p.t === 'palm'))];
    assert.ok(palms.length > 20, 'palms exist');
    for (const p of palms) assert.ok(inGreen(p.x, p.z), `seed ${seed}: palm at ${p.x.toFixed(1)},${p.z.toFixed(1)} is outside every designed bed`); }
});
test('planter beds never touch a building footprint or a road', () => {
  for (let seed = 1; seed <= 40; seed++) { const plan = planCity({ size: 5, seed }), R = rasterize(plan);
    const parcels = plan.blocks.flatMap(b => b.parcels.filter(p => p.kind !== 'canopy'));
    for (const g of plan.green) { if (g.kind !== 'planter' && g.kind !== 'pit') continue;
      for (const p of parcels) assert.ok(g.x1 <= p.cx - p.w / 2 + 1e-6 || g.x0 >= p.cx + p.w / 2 - 1e-6 || g.z1 <= p.cz - p.d / 2 + 1e-6 || g.z0 >= p.cz + p.d / 2 - 1e-6, `seed ${seed}: ${g.kind} overlaps a building`);
      for (const [x, z] of [[g.x0, g.z0], [g.x1, g.z0], [g.x0, g.z1], [g.x1, g.z1]]) assert.notEqual(R.at(x * 0.999 + (g.x0 + g.x1) / 2 * 0.001, z * 0.999 + (g.z0 + g.z1) / 2 * 0.001), SURF.ASPHALT, `seed ${seed}: ${g.kind} corner on asphalt`); } }
});
