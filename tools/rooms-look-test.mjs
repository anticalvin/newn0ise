// node --test tools/rooms-look-test.mjs : which windows throw a shaft of sun into a room (projects/templates/open-world/sunshaft.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { facing, SHAFTS } from '../projects/templates/open-world/sunshaft.js';
const room = [0, 5, 0, 4, 'living'], south = { x: 2, y: 1.5, z: 4, w: .8, h: .5, nx: 0, nz: -1, r: room }, west = { x: 0, y: 1.5, z: 2, w: .8, h: .5, nx: 1, nz: 0, r: room }, sun = { x: 0, y: .5, z: .86 };
test('only the window the sun shines on', () => assert.deepEqual(facing([south, west], sun, 2, 2), [south]));
test('nothing at night, nothing from the room next door, nothing from upstairs', () => { assert.equal(facing([south], { x: 0, y: -.2, z: .9 }, 2, 2).length, 0); assert.equal(facing([south], sun, 9, 2).length, 0); assert.equal(facing([{ ...south, y: 4.3 }], sun, 2, 2, 1.5).length, 0); });
test('never more than it can draw', () => assert.equal(facing(Array(12).fill(south), sun, 2, 2).length, SHAFTS));
