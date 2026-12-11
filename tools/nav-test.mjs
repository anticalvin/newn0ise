// Navigation tests (node, no browser): geometry from colliders, a real Recast build, routes around walls, up stairs and through a door gap, off-mesh links, determinism.
// Run: node --test tools/nav-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { NavService, buildNavGeometry, navBounds } from '../src/core/navmesh.js';
const rc = async () => ({ ...(await import('@recast-navigation/core')), ...(await import('@recast-navigation/generators')) });
const box = (x, y, z, sx, sy, sz) => ({ c: [x, y + sy / 2, z], h: [sx / 2, sy / 2, sz / 2] });
// a 12 x 8 m house shell (walls 0.2 thick, 2.6 high) with a 1 m door gap on the south wall, one inner wall with a 1 m doorway, and a straight stair to a 3 m deck
function house() {
  const c = [];
  c.push(box(0, 0, -4, 12, 2.6, 0.2), box(-6, 0, 0, 0.2, 2.6, 8), box(6, 0, 0, 0.2, 2.6, 8));
  c.push(box(-3.25, 0, 4, 5.5, 2.6, 0.2), box(3.25, 0, 4, 5.5, 2.6, 0.2));   // south wall, gap x in [-0.5, 0.5]
  c.push(box(0, 0, -1, 0.2, 2.6, 5));                                          // inner wall from z=-3.5 to 1.5, open between z=1.5 and 4 (a corridor)
  const n = 14; for (let i = 0; i < n; i++) { const h = 2.8 * (i + 1) / n; c.push(box(8 + i * 0.3 + 0.15, 0, -2, 0.3, h, 1.4)); } // stairs outside the east wall rising toward +x
  c.push(box(13.5, 0, -2, 3, 2.8, 4));                                         // landing deck
  return c;
}
async function svc(colliders, links = [], doors = []) { const s = new NavService({ ground: { heightAt: () => 0 } }, { loader: rc }); const r = await s.build({ sources: { colliders, links, doors }, ground: () => 0 }); assert.ok(r.ok, r.msg); return s; }
test('geometry: boxes and ground become one triangle soup, flat ground is two triangles', () => {
  const g = buildNavGeometry({ colliders: [box(0, 0, 0, 2, 2, 2)], bounds: [-10, -10, 10, 10] });
  assert.equal(g.tris, 2 + 12); assert.equal(g.positions.length / 3, 4 + 8);
});
test('geometry: bounds hug the colliders and stay inside the world', () => { const b = navBounds([box(0, 0, 0, 10, 2, 10)]); assert.ok(b[0] <= -15 && b[2] >= 15); const b2 = navBounds([box(900, 0, 0, 1, 1, 1)]); assert.ok(b2[2] <= 130); });
test('route: around a wall, never through it', async () => {
  const s = await svc([box(0, 0, 0, 0.4, 3, 10)]); const r = s.path([-6, 0, 0], [6, 0, 0]); assert.ok(r.ok && !r.partial, r.msg);
  assert.ok(r.length > 12 + 1, 'detour must be longer than the straight line: ' + r.length); for (const p of r.points) assert.ok(!(Math.abs(p[0]) < 0.3 && Math.abs(p[2]) < 5), 'point inside the wall ' + p);
});
test('route: through the door gap into the house and out of the corridor to the stairs deck', async () => {
  const s = await svc(house()); const r = s.path([-3, 0, 8], [-3, 0, 0]); assert.ok(r.ok && !r.partial, r.msg);
  assert.ok(r.points.some(p => Math.abs(p[0]) < 0.8 && Math.abs(p[2] - 4) < 0.8), 'route must pass the door gap');
  const up = s.path([3, 0, 8], [13.5, 2.8, -2]); assert.ok(up.ok, up.msg); assert.ok(!up.partial, 'deck must be reachable up the stairs: ' + JSON.stringify(up.points.slice(-3))); assert.ok(up.points[up.points.length - 1][1] > 2.5, 'ends on the deck');
});
test('route: a sealed room has no route and says so', async () => {
  const s = await svc([box(0, 0, -3, 6.2, 3, 0.2), box(0, 0, 3, 6.2, 3, 0.2), box(-3, 0, 0, 0.2, 3, 6), box(3, 0, 0, 0.2, 3, 6)]);
  const r = s.path([0, 0, 0], [0, 0, 12]); assert.ok(!r.ok || r.partial, 'a sealed room must not give a full route');
});
test('door gates: doors are listed and not solid; a route reports the doors it crosses', async () => {
  const s = await svc([box(0, 0, 0, 0.2, 3, 4.2).h && box(0, 0, -3, 0.2, 3, 2.2), box(0, 0, 3, 0.2, 3, 2.2)], [], [{ id: 'door1', x: 0, y: 0, z: 0, width: 1 }]);
  const r = s.path([-3, 0, 0], [3, 0, 0]); assert.ok(r.ok && !r.partial, r.msg); assert.deepEqual(r.doors, ['door1']);
});
test('off-mesh link: a ledge the agent cannot climb is crossed through the link and only through it', async () => {
  const cols = [box(0, 0, 0, 10, 2, 10)];   // a 2 m high block: too high to climb (maxClimb 0.45), so its top is an island
  const none = await svc(cols); const a = none.path([-9, 0, 0], [0, 2, 0]); assert.ok(!a.ok || a.partial, 'top of a 2 m block is unreachable without a link');
  const link = await svc(cols, [{ id: 'l1', from: [-6.2, 0, 0], to: [-4.6, 2, 0], kind: 'climb', bidirectional: true }]); const b = link.path([-9, 0, 0], [0, 2, 0]); assert.ok(b.ok && !b.partial, b.msg);
});
test('random walkable points are deterministic for a seed and lie on the mesh', async () => {
  const s = await svc(house()); const mk = () => { let x = 12345; return () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const a = [], b = []; const r1 = mk(), r2 = mk(); for (let i = 0; i < 20; i++) { a.push(s.randomPoint(r1)); b.push(s.randomPoint(r2)); } assert.deepEqual(a, b);
  for (const p of a) assert.ok(s.nearest(p, { x: 0.3, y: 0.6, z: 0.3 }), 'point off the mesh ' + p);
});
test('build cost on a house-sized scene is small and reported', async () => { const s = await svc(house()); assert.ok(s.info.buildMs < 500, 'build took ' + s.info.buildMs + ' ms'); assert.ok(s.info.walkableArea > 100); });
test('route: a convex-hull ramp is climbed to a raised deck', async () => {
  const w = 3, L = 6, H = 1.5, pts = [-w / 2, 0, 0, w / 2, 0, 0, -w / 2, H, L, w / 2, H, L, -w / 2, 0, L, w / 2, 0, L];   // wedge rising along +z
  const cols = [{ type: 'hull', c: [0, 0, 0], pts, h: [2, 1, 4] }, box(0, 0, L + 3, 8, H, 6)];
  const s = await svc(cols); const r = s.path([0, 0, -6], [0, H, L + 3]); assert.ok(r.ok && !r.partial, r.msg + ' ' + JSON.stringify(r.points)); assert.ok(r.points[r.points.length - 1][1] > H - 0.3);
});
