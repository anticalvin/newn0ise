// Nobody is shown before their clothes have arrived: node tools/dressed-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
const src = fs.readFileSync(new URL('../src/core/builderchars.js', import.meta.url), 'utf8'), a = src.indexOf('const MAPS'), b = src.indexOf('export class BuilderChars'), { dressed, missing } = await import('data:text/javascript,' + encodeURIComponent(src.slice(a, b)));
const cloth = tex => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ alphaTest: .4, map: tex })), g = new THREE.Group(); g.add(m); return [g, m.material]; };
test('waits for the picture on the cloth, then leaves it alone', async () => { const t = new THREE.Texture(), [g, m] = cloth(t); setTimeout(() => { t.image = { width: 8, height: 8, complete: true }; }, 150); const t0 = performance.now(); assert.equal(await dressed(g, 3000), 0); assert.ok(performance.now() - t0 > 120); assert.equal(m.map, t); assert.equal(m.alphaTest, .4); });
test('a picture that never comes leaves solid cloth, not bare skin', async () => { const [g, m] = cloth(new THREE.Texture()); assert.equal(await dressed(g, 120), 1); assert.equal(m.map, null); assert.equal(m.alphaTest, 0); });
test('every body goes through it before it can be worn', () => { assert.match(src, /await dressed\(root\); const T = await prepareTemplate/); });
test('a garment that never loaded is noticed, so a bare body is never handed out', () => { const g = new THREE.Group(), put = n => { const m = new THREE.Mesh(); m.name = n; m.userData.kind = 'clothes'; g.add(m); }, L = { suit: { style: 'none' }, top: { style: 'shirt' }, bottom: { style: 'jeans' } }; put('shirt'); assert.deepEqual(missing(g, L), ['jeans']); put('jeans'); assert.deepEqual(missing(g, L), []); assert.deepEqual(missing(g, { suit: { style: 'dress' }, top: { style: 'none' } }), ['dress']); assert.match(src, /missing\(h\.root, look\)/); });
