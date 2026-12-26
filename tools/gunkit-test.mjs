import test from 'node:test'; import assert from 'node:assert/strict'; import { MODS, WRAPS, SLOTS, blank, clean, fit, fits, pick, paint } from '../projects/templates/open-world/gunkit.js';
const G = { dmg: 20, mag: 12, reload: 2, spread: .02 };
test('buying charges once, then the part goes on and off for free', () => { const k = blank(); assert.deepEqual(pick('pistol', k, 'dot', 1000), { cost: MODS.dot.price, did: 'on' }); assert.deepEqual(pick('pistol', k, 'dot', 0), { cost: 0, did: 'off' }); assert.deepEqual(pick('pistol', k, 'dot', 0), { cost: 0, did: 'on' }); });
test('no money or a wrong fit changes nothing', () => { const k = blank(); assert.ok(pick('pistol', k, 'dot', 10).no); assert.ok(pick('revolver', k, 'quiet', 9999).no); assert.ok(paint(k, 'indigo', 1).no); assert.ok(paint(k, 'constructor', 1e6).no); assert.deepEqual(k, blank()); });
test('one part per slot', () => { const k = blank(); pick('rifle', k, 'quiet', 9999); pick('rifle', k, 'brake', 9999); assert.deepEqual(k.on, { muzzle: 'brake' }); assert.equal(k.own.length, 2); });
test('parts change the numbers and never the table', () => { const k = blank(); for (const id of ['long', 'quiet', 'dot', 'fore']) pick('rifle', k, id, 1e5); const d = fit(G, k); assert.equal(d.mag, 18); assert.ok(d.quiet < 1 && d.aim < 1 && d.spread < G.spread && d.reload > G.reload); assert.equal(G.mag, 12); assert.equal(fit(G, blank()).mag, 12); });
test('a damaged save is cleaned', () => { const k = clean('pistol', { own: ['dot', 'fore', 'nope', 'dot'], on: { sight: 'dot', muzzle: 'quiet' }, wraps: ['sand', 'x'], wrap: 'copper' }); assert.deepEqual(k, { own: ['dot'], on: { sight: 'dot' }, wraps: ['bare', 'sand'], wrap: 'bare' }); assert.deepEqual(clean('pistol', 7), blank()); });
test('every part has a slot and a gun, every wrap a price', () => { for (const [id, m] of Object.entries(MODS)) { assert.ok(SLOTS[m.slot]); assert.ok(m.for.every(g => fits(g, id))); assert.ok(m.price > 0); } for (const [id, w] of Object.entries(WRAPS)) assert.ok(id === 'bare' ? w.price === 0 : w.price > 0); });
import { Wheel, slotAt, RING, ITEMS } from '../projects/templates/open-world/wheel.js';
test('the wheel: up is hands, clockwise from there, and the middle picks nothing', () => { assert.equal(slotAt(0, -100), 0); assert.equal(slotAt(3, 5), null); const n = RING.length; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; assert.equal(slotAt(Math.sin(a) * 120, -Math.cos(a) * 120), i); } });

// A browser interprets the quotes in an SVG path as the end of an HTML attribute.
// Exercise the real draw markup: the accessible label must not consume left/top.
test('item wheel labels keep all five SVG icons and radial positions intact', () => {
  const modal = { innerHTML: '', querySelector: () => ({ querySelectorAll: () => [], addEventListener() {} }) };
  const wheel = Object.assign(Object.create(Wheel.prototype), {
    p: { modal, w: { brawl: { weapon: 'ball', arsenal: { has: () => false, ammo: {} } } } },
    items: true, point() {}
  });
  wheel.draw();
  const buttons = [...modal.innerHTML.matchAll(/<button type="button" class="w-slot[^"]*" data-slot="(\d+)" data-act="equip:([^"]+)" aria-label="([^"<>]*)" style="left:([\d.]+)%;top:([\d.]+)%">(<svg viewBox="0 0 46 46" aria-hidden="true">.*?<\/svg>)<span>/g)];
  assert.equal(buttons.length, ITEMS.length);
  for (const [i, button] of buttons.entries()) {
    const [, index, action, label, left, top, icon] = button;
    assert.equal(+index, i);
    assert.equal(action, ITEMS[i] === 'fists' ? 'hands' : ITEMS[i]);
    assert.ok(label.length > 0);
    assert.match(icon, /<(path|circle|rect) /);
    assert.equal(slotAt(+left - 50, +top - 50, ITEMS.length, 0), i);
  }
});
