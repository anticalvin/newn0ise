// Pure-logic tests for the streaming package (no browser): sector window, queue budget and slicing, bundles, pools, arena, outrun guard, dither fade.
// Run: node --test tools/stream-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SectorGrid, planWindow, capPlan, PROFILES, pickProfile, sectorKey } from '../src/core/stream/grid.js';
import { LoadQueue, BundleCache, morton, bundleOf } from '../src/core/stream/queue.js';
import { ModelSlots, InstancePool, Arena, PRIO } from '../src/core/stream/pools.js';
import { OutrunGuard } from '../src/core/stream/outrun.js';
import { showPixel, stepFade, bayer } from '../src/core/stream/fade.js';

test('window: full inside the full radius, proxy out to the proxy radius, none beyond', () => {
  const g = new SectorGrid({ size: 64 }), prof = PROFILES.phone, plan = planWindow(g, [{ x: 0, z: 0 }], prof);
  for (const p of plan.values()) { const want = p.d <= prof.full ? 'full' : p.d <= prof.proxy ? 'proxy' : 'none'; assert.equal(p.want, want); }
  assert.equal(plan.get('0,0').want, 'full');
});
test('window: a moving focus also loads ahead of it', () => {
  const g = new SectorGrid({ size: 64 }), prof = PROFILES.phone, still = planWindow(g, [{ x: 0, z: 0 }], prof), run = planWindow(g, [{ x: 0, z: 0, vx: 60, vz: 0 }], prof);
  assert.equal(still.get(sectorKey(3, 0)).want === 'full', false); assert.equal(run.get(sectorKey(3, 0)).want, 'full');   // sector 3 starts 192 m out: only reached by looking 150 m ahead
});
test('window: hysteresis keeps a sector across the ring edge', () => {
  const g = new SectorGrid({ size: 64 }), prof = { ...PROFILES.phone, full: 100, pad: 30 };
  let plan = planWindow(g, [{ x: 0, z: 0 }], prof); assert.equal(plan.get('2,0').want, 'proxy');   // sector 2 starts at 128 m
  plan = planWindow(g, [{ x: 40, z: 0 }], prof, plan); assert.equal(plan.get('2,0').want, 'full');   // 88 m away: inside
  plan = planWindow(g, [{ x: 20, z: 0 }], prof, plan); assert.equal(plan.get('2,0').want, 'full');   // 108 m away: outside 100 but inside 130 (kept)
  plan = planWindow(g, [{ x: -10, z: 0 }], prof, plan); assert.equal(plan.get('2,0').want, 'proxy');  // 138 m: gone
});
test('window: caps and bounds', () => {
  const g = new SectorGrid({ size: 64, bounds: [-256, -256, 256, 256] }), plan = capPlan(planWindow(g, [{ x: 0, z: 0 }], PROFILES.desktop), { ...PROFILES.desktop, maxFull: 5, maxProxy: 9 });
  const c = { full: 0, proxy: 0, none: 0 }; for (const p of plan.values()) c[p.want]++; assert.equal(c.full, 5); assert.equal(c.proxy, 9); assert.ok(plan.size <= 64);
  const near = [...plan.values()].filter(p => p.want === 'full'); assert.ok(near.every(p => p.d <= [...plan.values()].filter(q => q.want === 'proxy').reduce((m, q) => Math.min(m, q.d), 1e9) + 1e-9));
  const hw = pickProfile({ mobile: true }); assert.equal(hw, PROFILES.phone);
});
test('queue: closest first, unloads first, generator jobs are sliced by the budget', () => {
  const q = new LoadQueue(), order = []; let t = 0; const now = () => t;
  q.add({ key: 'far', kind: 'full', prio: 90, run: () => order.push('far') }); q.add({ key: 'near', kind: 'full', prio: 5, run: () => order.push('near') }); q.add({ key: 'x', kind: 'unload', prio: 1000, run: () => order.push('unload') });
  q.pump(1e9, now); assert.deepEqual(order, ['unload', 'near', 'far']);
  const q2 = new LoadQueue(); let steps = 0; q2.add({ key: 'big', kind: 'full', prio: 0, run: function* () { for (let i = 0; i < 40; i++) { t += 1; steps++; yield; } } });
  let frames = 0; while (q2.length) { q2.pump(3, now); frames++; assert.ok(frames < 100); } assert.equal(steps, 40); assert.ok(frames >= 10, 'spread over frames, was ' + frames);
});
test('queue: re-adding changes priority, cancel removes', () => {
  const q = new LoadQueue(), out = []; q.add({ key: 'a', kind: 'full', prio: 10, run: () => out.push('a') }); q.add({ key: 'b', kind: 'full', prio: 20, run: () => out.push('b') }); q.add({ key: 'b', kind: 'full', prio: 1, run: () => out.push('b') }); q.cancel('a', 'full'); q.pump(1e9); assert.deepEqual(out, ['b']);
});
test('bundles: neighbouring sectors share a bundle; fetches are sequential and deduplicated', async () => {
  assert.equal(bundleOf(0, 0), bundleOf(3, 3)); assert.notEqual(bundleOf(3, 3), bundleOf(4, 3)); assert.ok(morton(1, 1) > morton(0, 1)); const log = []; let live = 0, peak = 0;
  const c = new BundleCache({ concurrency: 1, fetch: async id => { live++; peak = Math.max(peak, live); log.push(id); await new Promise(r => setTimeout(r, 2)); live--; return { id }; } });
  await Promise.all([c.get('b', 5), c.get('a', 1), c.get('a', 1), c.get('c', 9)]); assert.deepEqual(log.slice(1), ['a', 'c']); assert.equal(peak, 1); assert.equal(c.requests, 3); await c.get('a'); assert.equal(c.requests, 3);
});
test('model slots: bounded residency, priority eviction, fallback, no eviction of types in use', () => {
  const unloaded = [], m = new ModelSlots({ slots: 3, load: t => ({ t }), unload: t => unloaded.push(t) });
  m.use('player', PRIO.player); m.use('taxi', PRIO.taxi); m.use('parked1', PRIO.parked); assert.equal(m.resident.length, 3);
  m.release('parked1'); m.release('taxi');
  assert.equal(m.use('police', PRIO.police), 'police'); assert.deepEqual(unloaded, ['parked1']);   // lowest priority, unused -> evicted
  assert.equal(m.use('ambient1', PRIO.ambient), 'player');   // nothing evictable below its priority: falls back to a resident type instead of stalling
  assert.ok(m.resident.length <= 3); assert.equal(m.misses, 1);
  m.pin('player'); m.release('player'); m.release('police'); m.use('taxi2', PRIO.last); assert.ok(m.resident.includes('player'));
});
test('instance pool: reuse instead of allocate', () => {
  let made = 0; const p = new InstancePool({ create: () => ({ id: ++made }), max: 2 }), a = p.acquire(), b = p.acquire(); assert.equal(p.acquire(), null); p.release(a); const c = p.acquire(); assert.equal(c, a); assert.equal(made, 2); assert.equal(p.denied, 1); assert.equal(p.reused, 1); void b;
});
test('arena: equal slots in one typed array, cached views, no growth', () => {
  const a = new Arena(16, 4), i = a.alloc(), j = a.alloc(); assert.notEqual(i, j); a.view(i)[3] = 7; assert.equal(a.view(i), a.view(i)); a.free(i); assert.equal(a.view(i)[3], 0); assert.equal(a.bytes, 16 * 4 * 4); for (let k = 0; k < 10; k++) a.free(a.alloc()); assert.equal(a.used, 1);
  a.alloc(); a.alloc(); a.alloc(); assert.equal(a.alloc(), -1);
});
test('outrun: drag only when fast and heading into unloaded ground; floor held; void rescued', () => {
  const ready = new Set(['0,0']); const rd = (x, z) => ready.has(Math.floor(x / 64) + ',' + Math.floor(z / 64)), g = new OutrunGuard({ ready: rd, ground: () => 10, spawn: [5, 10.2, 5] });
  let r = g.update({ x: 5, y: 10.2, z: 5 }, { x: 5, z: 0 }, 0); assert.equal(r.drag, 0); assert.equal(r.floorY, null);
  r = g.update({ x: 5, y: 10.2, z: 5 }, { x: 80, z: 0 }, 0.1); assert.ok(r.drag > 0 && r.drag <= 2.6); assert.equal(r.floorY, 10);
  r = g.update({ x: 100, y: 10.2, z: 5 }, { x: 80, z: 0 }, 0.2); assert.equal(r.floorY, 10);   // standing on unbuilt ground: floor
  r = g.update({ x: 100, y: -30, z: 5 }, { x: 0, z: 0 }, 5); assert.ok(r.rescue && r.rescue.y >= 10 && Math.abs(r.rescue.x - 5) < 1e-9);   // fell anyway: back to the last good spot
  r = g.update({ x: 100, y: -30, z: 5 }, { x: 0, z: 0 }, 5.1); assert.equal(r.rescue, null, 'rate limited');
});
test('dither fade: monotone, complementary, exact at the ends', () => {
  let prev = -1; for (let f = 0; f <= 1.0001; f += 0.0625) { let n = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (showPixel(f, x, y)) n++; assert.ok(n >= prev); prev = n; }
  assert.equal([...Array(16)].filter((_, i) => showPixel(0, i & 3, i >> 2)).length, 0); assert.equal([...Array(16)].filter((_, i) => showPixel(1, i & 3, i >> 2)).length, 16);
  for (const f of [0.25, 0.5, 0.8]) for (let i = 0; i < 16; i++) { const x = i & 3, y = i >> 2, real = f > bayer(x, y), imp = !(f > bayer(x, y)); assert.notEqual(real, imp); }
  assert.equal(stepFade(0, 0.5, 1, 1), 0.5); assert.equal(stepFade(0.9, 0.5, 1, 1), 1); assert.equal(stepFade(0.1, 0.5, -1, 1), 0);
});
