// What a car does when it meets a wall or barrier: node tools/car-walls-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const { Car } = await import('../projects/templates/open-world/vehicle.js');
const { Decks } = await import('../projects/templates/open-world/decks.js');
const world = () => { const d = new Decks(); d.wall([[0, 500], [1000, 500]], [0, 0], 0); const w = { hits: [], groundAt: () => 0, heightAt: () => 0, surface: { classAt: () => 6, nameAt: () => 'road' }, roadAt: () => null, resolve(x, z, r) { const q = d.push(x, z, 0, r); return q ? { x: q[0], z: q[1], moved: true } : { x, z, moved: false }; }, onImpact(n = 1) { w.hits.push(n); } }; return w; };
const drive = (yaw, v, dt, T = 1.2, open = false) => { const w = world(); if (open) w.resolve = (x, z) => ({ x, z, moved: false }); const c = new Car({ physicsOnly: true }); Object.assign(c, { x: 500, z: 480, y: 0, yaw, speed: v }); for (let t = 0; t < T; t += dt) c.update(dt, 0, 0, false, w); return { c, w }; };
test('no speed or frame rate takes a car through a barrier', () => { for (const v of [10, 30, 55, 80]) for (const dt of [1 / 120, 1 / 60, 1 / 30, .05]) for (const yaw of [0, .3, .9]) { const { c } = drive(yaw, v, dt); assert.ok(c.z < 500, `v ${v} dt ${dt} yaw ${yaw} ended at ${c.z}`); } });
test('a scrape keeps most of the speed and never throws the car backwards', () => { const { c, w } = drive(1.4, 30, 1 / 60, 4.2); const free = drive(1.4, 30, 1 / 60, 4.2, true).c.speed; assert.ok(c.speed > free * .8, 'kept ' + c.speed + ' of ' + free); assert.ok(w.hits.every(h => h < .6)); });
test('head on it stops dead with a small bounce and one hard hit', () => { const { c, w } = drive(0, 20, 1 / 60); assert.ok(Math.abs(c.speed) < 6 && c.z < 499); assert.ok(Math.max(...w.hits) > .9); });
