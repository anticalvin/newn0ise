// node --test tools/roof-gear-test.mjs : geysers, panels, dishes and chimneys on pitched roofs (projects/templates/open-world/buildings.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { gear, rooftop } from '../projects/templates/open-world/buildings.js';
const roof = () => { const S = { pos: [], nor: [], col: [], base: [], facade: [], idx: [] }, n = Math.hypot(3, 5), add = (P, N) => { const q = S.pos.length / 3; for (const p of P) { S.pos.push(...p); S.nor.push(...N); S.col.push(1, 1, 1); S.base.push(0); S.facade.push(0, 0, 0, 0); } S.idx.push(q, q + 1, q + 2); };
  for (const s of [-1, 1]) { const N = [0, 5 / n, s * 3 / n]; add([[-8, 3, s * 5], [8, 3, s * 5], [8, 6, 0]], N); add([[-8, 3, s * 5], [8, 6, 0], [-8, 6, 0]], N); } return S; };
test('over many houses, most have something, and it stays on the roof', () => { let some = 0; for (let i = 1; i < 200; i++) { const S = roof(), v = S.pos.length; if (gear(S, 0, 0, i)) some++; for (let k = v; k < S.pos.length; k += 3) { assert.ok(Math.abs(S.pos[k]) < 8.6 && Math.abs(S.pos[k + 2]) < 5.6); assert.ok(S.pos[k + 1] > 2 && S.pos[k + 1] < 9); } assert.equal(S.pos.length, S.nor.length); assert.equal(S.facade.length, S.base.length * 4); assert.ok(S.idx.every(q => q < S.pos.length / 3)); } assert.ok(some > 120, String(some)); });
test('the same house always has the same things', () => { const a = roof(), b = roof(); gear(a, 0, 0, 7); gear(b, 0, 0, 7); assert.deepEqual(a.pos, b.pos); });
test('a flat roof is left alone', () => { const S = { pos: [0, 3, 0, 9, 3, 0, 9, 3, 9], nor: [0, 1, 0, 0, 1, 0, 0, 1, 0], col: [], base: [], facade: [], idx: [0, 1, 2] }; assert.equal(gear(S, 0, 0, 3), 0); });
test('a flat roof: things stand on it, inside its edge', () => { const xs = [0, 24, 24, 0], zs = [0, 0, 14, 14]; let some = 0; for (let i = 1; i < 120; i++) { const S = { pos: [], nor: [], col: [], base: [], facade: [], idx: [] }; if (rooftop(S, xs, zs, 12, 0, i, 336, 'flats')) some++; for (let k = 0; k < S.pos.length; k += 3) { assert.ok(S.pos[k] > -.1 && S.pos[k] < 24.1 && S.pos[k + 2] > -.1 && S.pos[k + 2] < 14.1); assert.ok(S.pos[k + 1] > 11.5 && S.pos[k + 1] < 15); } assert.ok(S.pos.every(Number.isFinite)); } assert.ok(some > 80, String(some)); });

test('flat roof gear avoids a reserved pre-existing lift or plant footprint', () => {
  const xs=[0,24,24,0], zs=[0,0,14,14], mesh=()=>({pos:[],nor:[],col:[],base:[],facade:[],idx:[]}); let before=0,placed=0;
  for(let seed=1;seed<120;seed++){
    const unreserved=mesh(), safe=mesh();
    rooftop(unreserved,xs,zs,12,0,seed,336,'flats');
    const hits=S=>S.pos.filter((x,i)=>i%3===0&&Math.hypot(x-12,S.pos[i+2]-7)<2.99).length;
    before+=hits(unreserved); if(rooftop(safe,xs,zs,12,0,seed,336,'flats',[[12,7,3]]))placed++;
    assert.equal(hits(safe),0,'seed '+seed);
  }
  assert.ok(before>0,'fixture must exercise a formerly overlapping roof');
  assert.ok(placed>60,'reservation must not remove all new details');
});
