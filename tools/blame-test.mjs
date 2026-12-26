// Who the police blame: node tools/blame-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const { respond } = await import('../projects/templates/open-world/contacts.js');
const { Brawl } = await import('../projects/templates/open-world/brawl.js');
const world = () => { const seen = [], w = { sim: { time: 5, events: { emit: (kind, x, z, o) => seen.push([kind, o.by]) } }, life: { mood: { crime: k => seen.push(['mood', k]) } }, a: { hitphys: { hit() {} } } }, b = Object.create(Brawl.prototype); b.w = w; b.stats = { knockdowns: 0 }; b.fall = () => {}; return { b, seen }; };
const man = hp => ({ x: 0, z: 0, rig: { hp, pos: { x: 0, z: 0 }, character: {} } });
test('a taxi that kills somebody is not your crime, and people still react to it', () => { const { b, seen } = world(); respond(man(5), 14, 0, 5, b, 'traffic'); assert.ok(seen.length >= 2); assert.ok(seen.every(s => s[1] === 'traffic'), JSON.stringify(seen)); assert.ok(!b.stats.kills); });
test('when you do it, it is', () => { const { b, seen } = world(); respond(man(5), 14, 0, 5, b); assert.ok(seen.some(s => s[0] === 'kill' && s[1] === 'player') && seen.some(s => s[0] === 'mood')); assert.equal(b.stats.kills, 1); });
test('running into somebody is rude, not an assault', () => { const { b, seen } = world(); b.hurt(man(90), { dmg: 2, push: 3, fell: 0, soft: true, by: 'bump', yaw: 0 }); assert.ok(seen.every(s => s[1] === 'bump')); });

const { carries } = await import('../projects/templates/open-world/brawl.js');
test('walls keep a scuffle in the room, not a gunshot, and an officer in the room sees everything', () => { for (const k of ['fight', 'kill', 'hazard']) { assert.equal(carries(k, false), false); assert.equal(carries(k, true), true); } for (const k of ['shot', 'theft']) assert.equal(carries(k, false), true); });
