import test from 'node:test'; import assert from 'node:assert/strict';
import { bar, barSeconds, CUES, VOLUME } from '../projects/templates/open-world/score.js';
import { ICON, rideCard, turnCard, hush, alarmState } from '../projects/templates/open-world/hud.js';
import { plateText } from '../src/core/plates.js';
import { typeOf } from '../projects/templates/open-world/map.js';
test('the pause music is the same score every time, stays in range and never runs dry', () => {
  assert.ok(barSeconds > 2 && barSeconds < 20); const flat = b => JSON.stringify(b); let notes = 0;
  for (let n = 0; n < 64; n++) { const b = bar(n); assert.equal(flat(b), flat(bar(n))); assert.ok(!/null|NaN/.test(flat(b)), 'bar ' + n); notes += flat(b).length; } assert.ok(notes > 1000);
  for (const k of ['open', 'close', 'move', 'cash', 'spend', 'star', 'clear', 'ride', 'on', 'off']) assert.ok(CUES[k], k); for (const v of Object.values(VOLUME)) assert.ok(v >= 0 && v <= 1);
});
test('plates follow the province and are the same for the same car', () => {
  assert.equal(plateText('capetown', .3), plateText('capetown', .3)); for (let i = 0; i < 300; i++) { assert.match(plateText('capetown', i / 7), /^C[AFYJ] \d{3}-\d{3}$/); assert.match(plateText('johannesburg', i / 7), /^[B-Z]{2} \d\d [B-Z]{2} GP$/); assert.match(plateText('durban', i / 7), /^N(D|U|PN) \d{3}-\d{3}$/); assert.match(plateText('LP', i / 7), / L$/); }
  assert.ok(new Set(Array.from({ length: 300 }, (_, i) => plateText('capetown', i / 7))).size > 280);
});
test('the cards over the small map read well', () => {
  const c = rideCard({ name: 'Kloof SUV', own: 'Yours', fuel: .421, hp: 88 }); assert.equal(c.title, 'Kloof SUV'); assert.equal(c.fuel, 42); assert.equal(turnCard(null), null);
  for (const t of ['Left', 'Right', 'Straight on', 'Arrive', 'Something new']) assert.ok(ICON[turnCard({ turn: t, far: '200 m', name: 'Long Street' }).icon]);
});
test('every mapped place falls under one filter', () => {
  for (const [k, t] of Object.entries({ 'amenity:fuel': 'fuel', 'shop:car_repair': 'fix', 'shop:tyres': 'fix', 'amenity:bank': 'money', 'amenity:atm': 'money', 'amenity:pharmacy': 'health', 'amenity:hospital': 'health', 'tourism:hotel': 'bed', 'amenity:restaurant': 'food', 'shop:clothes': 'shop', 'amenity:bench': 'other' })) assert.equal(typeOf(k), t, k);
});
test('the ear tells you what the people in the house can hear', () => {
  assert.deepEqual(hush(0, false), { loud: 0, stir: false, word: 'Silent' }); assert.equal(hush(1.8, false).word, 'Quiet'); assert.equal(hush(5, false).word, 'Loud'); assert.ok(hush(3, true).loud < hush(1.8, false).loud, 'staying low is quieter than walking'); assert.equal(hush(0, true, .6).word, 'Heard'); assert.ok(ICON.ear);
});

test('an alarm says whether it counts, is off or sounds, and says nothing where there is none', () => {
  assert.equal(alarmState(undefined, 1, false), null); assert.deepEqual(alarmState(13, 26, false), { k: 'count', v: .5, word: 'Alarm 13 s' }); assert.equal(alarmState(-.1, 26, false).k, 'loud'); assert.equal(alarmState(9, 26, true, 1).k, 'off'); assert.equal(alarmState(9, 26, true, 5), null); assert.ok(ICON.bell);
});
