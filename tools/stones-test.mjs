// No stone reaches onto a road: its whole width is kept off, whatever its size. And courts are paved, so that nothing grows through them.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
console.warn = () => {};
const { Flora, REACH } = await import('../projects/templates/open-world/flora.js'), { plants } = await import('../projects/templates/open-world/foliage.js');
const { SurfaceMap } = await import('../projects/templates/open-world/surface.js');
const S = plants(), reach = k => { const p = S[k].geo.attributes.position; let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); return r; };
test('the measured reach of a stone covers the whole model', () => { for (const k of ['rock', 'granite']) { assert.ok(REACH[k] >= reach(k), k); assert.ok(REACH[k] < reach(k) + .1, k + ' is not wasteful'); } });
test('stones beside a street leave all of it free, and there are still stones', () => {
  const HALF = 3, f = new Flora(); f.style = 'highveld'; let near = 0, all = 0; for (const slope of [.25, .5]) for (let tx = 0; tx < 4; tx++) {
    const data = { tx, tz: 3, size: 400, country: true, roads: [{ id: 1, c: 'residential', p: [2000, 0, 2000, 4000] }], buildings: [], areas: [] }, m = new SurfaceMap(400); m.addTile(tx + '_3', data, tx * 400, 1200);
    const road = (x, z, r) => Math.abs(x - 200) < HALF + r + .4, g = f.build({ data, land: null }, (x, z) => 100 + x * slope, Object.assign((x, z, r, stone) => m.vegetationOk(tx * 400 + x, 1200 + z, r) && !(stone && road(x, z, r)), { road }), 1);
    g?.traverse(o => { const k = o.userData.species; if (!o.isInstancedMesh || !/^(rock|granite)$/.test(k)) return; const e = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { const x = e[i * 16 + 12], s = Math.hypot(e[i * 16], e[i * 16 + 2]); all++; if (Math.abs(x - 200) < HALF + s * reach(k)) near++; } });
  } assert.ok(all > 20, all + ' stones'); assert.equal(near, 0, near + ' of ' + all + ' reach the road');
});
test('every court is paved', () => { const src = fs.readFileSync(new URL('../projects/templates/open-world/stage.js', import.meta.url), 'utf8'), P = new RegExp(src.match(/const PAVED = \/(.*?)\/,/)[1]); for (const n of ['hoop', 'hoopfield', 'netball']) assert.ok(P.test(n), n); assert.ok(!P.test('kickabout')); });
