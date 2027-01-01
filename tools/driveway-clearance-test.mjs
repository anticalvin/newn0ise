import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { driveStart, drivewayParking, clearStreetParking } from '../projects/templates/open-world/driveway.js';
import { survey } from '../projects/templates/open-world/lots.js';
import { paths } from '../projects/templates/open-world/yardkit.js';
import { layout, ribbons } from '../projects/templates/open-world/stage.js';
import { roadIndex } from '../projects/templates/open-world/roads.js';
import { rasterizeTile, SURF, CELL } from '../projects/templates/open-world/surface.js';
import { bodies } from '../projects/templates/open-world/traffic-models.js';
import { HeightField } from '../projects/templates/open-world/terrain.js';
const run = g => { let q; do q = g.next(); while (!q.done); return q.value; };
test('a driveway stops before a diagonal pavement across its entire width, not only at its centre', () => {
  const q = {x:10,z:10,e:[0,1],r:8,out:4};
  const blocked = (x,z)=>z <= 8 + .5*(x-10);
  const start = driveStart(q,blocked);
  assert.ok(start > -1.3 && start < -1.15, start);
  const g = ribbons([{p:[[10,10+start],[10,18]],w:1.4,tone:4}],()=>0);
  const a = g.attributes.position;
  for (let i=0;i<a.count;i++) assert.ok(!blocked(a.getX(i),a.getZ(i)));
});
test('a gate sitting on a pavement is clipped inland; a blocked yard does not create a driveway', () => {
  const q = {x:10,z:10,e:[0,1],r:8,out:4};
  assert.ok(driveStart(q,(_,z)=>z<=10.8) > .8);
  assert.equal(driveStart(q,()=>true),null);
  assert.equal(driveStart(q,()=>false),-4);
});
test('a parked car footprint cannot cover the road-facing driveway opening', () => {
  const S = drivewayParking([{way:{x:10,z:10,e:[0,1],out:3,r:8}}]);
  assert.ok(S(10,6,Math.PI/2));
  assert.ok(S(13,7,Math.PI/2),'nose covers part of the opening');
  assert.ok(S(12.8,7,Math.PI/4),'oblique footprint');
  assert.equal(S(15.2,7,Math.PI/2),false,'adjacent legal parking remains');
  assert.equal(S(10,1.2,Math.PI/2),false,'opposite curb remains');
  assert.equal(S(10,16,0),false,'resident parking remains');
  assert.equal(drivewayParking([])(10,6,0), false);
  const lots=[{way:{x:10,z:10,e:[0,1],out:3,r:8}}];
  const candidates=[[10,0,6,Math.PI/2,'sedan'],[15.2,0,7,Math.PI/2,'sedan'],[10,0,16,0,'sedan']];
  assert.deepEqual(clearStreetParking(candidates,lots,bodies), candidates.slice(1));
  // A long vehicle can block the driveway even when a smaller one would fit.
  const long=[[14.1,0,7,Math.PI/2,'taxi'],[14.1,0,7,Math.PI/2,'hatch']];
  assert.deepEqual(clearStreetParking(long,lots,bodies),long.slice(1));
});
test('actual lot survey and rendered driveway respect the pavement on an original street', () => {
  const house = (id,x,z) => ({id,k:'house',h:4,p:[x,z,x+10,z,x+10,z+9,x,z+9].map(v=>v*10)});
  const cls = (_,z)=>z > 20 && z < 28 ? SURF.ROAD : z > 18 && z < 30 ? SURF.PAVEMENT : SURF.NONE;
  const S=run(survey({size:100,buildings:[house(1,20,40),house(2,40,40),house(3,65,40)]},cls,()=>({zone:'suburb'})));
  const strips=paths(S).filter(s=>s.driveway);
  assert.ok(strips.length);
  const g=ribbons(strips,()=>0), p=g.attributes.position;
  for(let i=0;i<p.count;i++) assert.ok(![SURF.ROAD,SURF.PAVEMENT].includes(cls(p.getX(i),p.getZ(i))));
  for(const l of S.lots.filter(l=>l.way)) {
    const q=l.way, check=drivewayParking(S.lots);
    assert.ok(check(q.x-q.e[0]*q.out,q.z-q.e[1]*q.out,Math.atan2(q.e[1],-q.e[0])));
  }
});
for(const [region,key] of [['capetown','1_5'],['johannesburg','-3_-6'],['durban','0_-6']]) test('mapped '+region+' '+key+' driveways preserve mapped street and sidewalk support', t=>{
  const f='data/world/za/'+region+'/t_'+key+'.json'; if(!fs.existsSync(f)) return t.skip('mapped data missing');
  const tile=JSON.parse(fs.readFileSync(f,'utf8')), hf=new HeightField(tile), g=rasterizeTile(tile,1000);
  const cls=(x,z)=>g.g[Math.floor(z/CELL)*g.n+Math.floor(x/CELL)];
  const L=run(layout(tile,region,(x,z)=>hf.at(x,z),cls,()=>true)), strips=L.strips.filter(s=>s.driveway), roads=roadIndex(tile);
  assert.ok(strips.length>20, strips.length);
  const geometry=ribbons(strips,()=>0), a=geometry.attributes.position;
  for(let i=0;i<a.count;i++){
    const x=a.getX(i), z=a.getZ(i);
    assert.ok(!roads.cover(x,z,.1), 'driveway on carriageway '+x+','+z);
    assert.ok(!roads.kerbside(x,z,1.7), 'driveway on pavement '+x+','+z);
    assert.notEqual(cls(x,z),SURF.ROAD, 'driveway in raster road '+x+','+z);
    assert.notEqual(cls(x,z),SURF.PATH, 'driveway over separate footway '+x+','+z);
  }
  const parking=drivewayParking(L.land.lots), candidates=[];
  for(const l of L.land.lots.filter(q=>q.way)){
    const q=l.way;
    candidates.push([q.x-q.e[0]*q.out, 0, q.z-q.e[1]*q.out,Math.atan2(q.e[1],-q.e[0]),'sedan']);
  }
  assert.equal(clearStreetParking(candidates,L.land.lots,bodies).length,0);
  for(const l of L.land.lots.filter(q=>q.way)){
    const q=l.way; assert.ok(parking(q.x-q.e[0]*q.out,q.z-q.e[1]*q.out,Math.atan2(q.e[1],-q.e[0])));
  }
  console.log('# '+region+' '+strips.length+' clipped driveway strips, '+a.count+' vertices checked');
});
