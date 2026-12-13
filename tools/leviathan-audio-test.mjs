// LEVIATHAN audio mapping (pure numbers; no Web Audio). Proves the rules the city audio follows.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { engineHz, voiceGain, assignVoices, ambience, indoorFilter, gearRpm } from '../src/core/city/audiomap.js';

test('engines differ by class and rise with speed; Doppler drops pitch when a car moves away', () => {
  assert.ok(engineHz('truck', 0) < engineHz('sedan', 0) && engineHz('sedan', 0) < engineHz('sports', 0), 'idle pitch ordering');
  assert.ok(engineHz('sedan', 20) > engineHz('sedan', 5));
  const still = engineHz('sedan', 15, 0), away = engineHz('sedan', 15, 25), toward = engineHz('sedan', 15, -25);
  assert.ok(away < still && still < toward); assert.ok(Math.abs(away / still - 343 / 368) < 1e-9);
});
test('voice level falls with distance, is silent beyond range, and trucks are louder than sedans', () => {
  const g = d => voiceGain('sedan', 12, d); assert.ok(g(5) > g(20) && g(20) > g(60) && g(60) > 0 && voiceGain('sedan', 12, 95) === 0 && voiceGain('sedan', 12, 200) === 0);
  assert.ok(voiceGain('truck', 12, 20) > voiceGain('sedan', 12, 20)); assert.ok(voiceGain('sedan', 15, 20) > voiceGain('sedan', 0, 20), 'idling is quieter than moving');
});
test('voice assignment takes the nearest cars, ignores the out of range, and keeps a car that already has a voice', () => {
  const cars = Array.from({ length: 20 }, (_, i) => ({ id: 'c' + i, d: 10 + i * 5 })); const p = assignVoices(cars, new Map(), 8);
  assert.deepEqual(p, ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']);
  const q = assignVoices(cars, new Map([['c9', 1]]), 8); assert.ok(q.includes('c9') && q.length === 8, 'a held voice survives a slightly nearer newcomer');
  assert.equal(assignVoices([{ id: 'far', d: 120 }], new Map(), 8).length, 0);
});
test('ambience follows the hour: birds by day, crickets by night, more traffic in rush hour than at 3am', () => {
  const day = ambience(13, 80, 0.3), night = ambience(2, 80, 0.3), rush = ambience(17.5, 100, 0.3), dead = ambience(3, 100, 0.3);
  assert.ok(day.birds > night.birds && night.crickets > day.crickets && rush.traffic > dead.traffic);
  assert.ok(ambience(12, 0, 0.3).traffic === 0, 'no cars, no traffic wash'); assert.ok(ambience(12, 50, 0.9).wind > ambience(12, 50, 0.1).wind);
});
test('indoor transition lowers the cutoff and level smoothly and monotonically', () => {
  let prev = indoorFilter(0); assert.equal(Math.round(prev.cutoff), 20000);
  for (let i = 1; i <= 10; i++) { const f = indoorFilter(i / 10); assert.ok(f.cutoff < prev.cutoff && f.gain < prev.gain); prev = f; } assert.ok(prev.cutoff <= 900 + 1);
});
test('automatic gearbox: rpm rises through each gear then drops on the shift; faster means higher gear', () => {
  const a = gearRpm(8, 36), b = gearRpm(13.9, 36), c = gearRpm(30, 36); assert.ok(a.gear < c.gear && a.rpm <= 1 && c.rpm <= 1 && a.rpm >= 0.18);
  let drops = 0, last = 0; for (let v = 0; v < 36; v += 0.5) { const r = gearRpm(v, 36); if (r.rpm < last - 0.2) drops++; last = r.rpm; } assert.ok(drops >= 3, 'shifts drop the rpm ' + drops); void b;
});
