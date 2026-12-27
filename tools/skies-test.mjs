// node --test tools/skies-test.mjs : the tablecloth (projects/templates/open-world/skies.js) lies on a mountain, spills down the side away from the wind and dries out before the town
import test from 'node:test'; import assert from 'node:assert/strict'; import { drape, DEW, Skies } from '../projects/templates/open-world/skies.js';
const N = 61, box = [0, 0, 1000, 6000], cell = (d, z) => { const k = (Math.round(z / 100) * N + 30) * 4; return { air: d[k], wet: d[k + 1], thick: d[k + 2] }; }, table = (x, z) => z > 2500 && z < 4000 ? 1060 : 60;
test('cloud on the flat top, none over the sea on the windward side', () => { const d = drape(table, box, N, N); assert.ok(cell(d, 3000).wet > .8); assert.ok(cell(d, 5500).wet < .01); });
test('it spills over the north face and is gone over the city', () => { const d = drape(table, box, N, N); assert.ok(cell(d, 2400).wet > .5); assert.ok(cell(d, 2400).air < 1060); assert.ok(cell(d, 300).wet < .06); });
test('a hill lower than the dew point stays bare', () => { const d = drape((x, z) => Math.min(table(x, z), DEW - 60), box, N, N); for (let z = 0; z <= 6000; z += 100) assert.ok(cell(d, z).wet < .001); });
test('the air never lies under the ground', () => { const d = drape(table, box, N, N); for (let z = 0; z <= 6000; z += 100) assert.ok(cell(d, z).air >= table(0, z) - .01); });

test('low, adaptive and interior paths retain painted clouds instead of a skipped volume pass', () => {
  for(const [fine,speed,home] of [[false,true,false],[true,false,false],[true,true,true]]){
    const uVol={value:1}, a={env:{sky:{material:{uniforms:{uVol}}}},post:{on:true,clouds:{stale:true}},graphicsFine:()=>fine,fine:speed};
    const skies=new Skies({a,home}); skies.update(.016);
    assert.equal(uVol.value,0); assert.equal(a.post.clouds,null); assert.equal(skies.made,undefined);
  }
});
