// Light on night streets: node tools/night-street-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) };
const { openShops, buildGeometry } = await import('../projects/templates/open-world/buildings.js');
const { lampMap } = await import('../projects/templates/open-world/lighting.js');
const { facadeFinish } = await import('../projects/templates/open-world/finish.js');
const wall = (o = {}) => openShops(0, 0, 30, 0, 0, -1, 10, o.h ?? 12, false, o.style ?? 2, o.sd ?? .37);
test('some shops are open and some are shut, and houses, sheds and low buildings have none', () => { const n = wall().length; assert(n > 1 && n < 10, n); assert.equal(wall({ style: 6 }).length, 0); assert.equal(wall({ style: 7 }).length, 0); assert.equal(wall({ h: 6 }).length, 0); });
test('the facade shader still shuts its shops by the same rule', () => { assert(facadeFinish.includes('fract(sd*23.1+id.x*.71)<(uNight>.5?.5:.16)')); assert(facadeFinish.includes('shop=rows>=3.&&id.y<.5&&st!=6&&st!=7')); });
test('only a wall on a street has shops, and a house never does', () => {
  const p = [1000, 1000, 1600, 1000, 1600, 1300, 1000, 1300], make = (k, street, h = 14) => buildGeometry({ tx: 0, tz: 0, size: 1000, buildings: [{ id: 42, k, h, p }] }, () => 0, null, { street }), road = (x, z) => z < 97 && z > 90; const r = make('commercial', road); assert(r.shops.length > 0); for (const [, z] of r.shops) assert(z < 100, z);
  const y = r.geometry.attributes.aStyle; let quiet = 0; for (let i = 0; i < y.count; i++) if (y.getY(i) < 0) quiet++; assert.equal(quiet, 12, 'three walls of four corners'); assert.equal(make('house', road, 11).shops.length, 0); assert.equal(make('commercial', () => false).shops.length, 0);
});
test('light falls outside the glass of a real building and nowhere far from it', () => {
  const p = [1000, 1000, 1600, 1000, 1600, 1300, 1000, 1300], r = buildGeometry({ tx: 0, tz: 0, size: 1000, buildings: [{ id: 42, k: 'commercial', h: 14, p }] }, () => 0); assert(r.shops.length > 4);
  for (const [x, z] of r.shops) assert(x < 100 || x > 160 || z < 100 || z > 130, [x, z].join());
  const d = lampMap([[300, 0, 300, 0, 0]], 1000, r.shops).image.data, at = (x, z, c) => d[(Math.floor(z / 2) * 500 + Math.floor(x / 2)) * 4 + c]; const [x, z] = r.shops[0]; assert(at(x, z, 2) > 60); assert.equal(at(400, 400, 2), 0); assert(at(300, 301, 0) > 120); assert.equal(at(300, 301, 2), 0);
});
