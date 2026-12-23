import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { viewTest } from '../projects/templates/open-world/lod.js';
const cam = () => { const c = new THREE.PerspectiveCamera(60, 16 / 9, .1, 5000); c.position.set(0, 2, 0); c.lookAt(0, 2, -10); return c; };
test('with no camera everything is drawn', () => assert.equal(viewTest(null)(0, 0, 900, 900), true));
test('ahead is drawn, far behind is not', () => { const s = viewTest(cam()); assert.equal(s(0, 0, -300, 300), true); assert.equal(s(0, 0, 300, 300), false); });
test('close things stay, wherever you look: they throw shadows into view', () => { const s = viewTest(cam()); for (let a = 0; a < 6.28; a += .3) assert.equal(s(Math.sin(a) * 26, 0, Math.cos(a) * 26, 26), true); });
test('a fast turn finds no gap: 6 degrees outside the picture is still drawn', () => { const s = viewTest(cam()), half = Math.atan(Math.tan(Math.PI / 6) * 16 / 9) + .105; for (const d of [40, 120, 400]) assert.equal(s(Math.sin(half) * d, 0, -Math.cos(half) * d, d), true, d + ' m'); });
