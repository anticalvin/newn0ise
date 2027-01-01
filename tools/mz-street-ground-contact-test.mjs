import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {HeightField,landMask,terrainGeometry,press} from '../projects/templates/open-world/terrain.js';
import {meetDecks,carveRoads,layRoads,toGeometry} from '../projects/templates/open-world/roads.js';
import {Decks,StreetFloor} from '../projects/templates/open-world/decks.js';
import {SurfaceMap} from '../projects/templates/open-world/surface.js';
import {layout,ribbons,wallFootingDrop,weld,Kit} from '../projects/templates/open-world/stage.js';
import {make,MORE} from '../projects/templates/open-world/kitmore.js';
const run=g=>{let r;do r=g.next();while(!r.done);return r.value;};
test('masonry model and far proxy have the same roof/top after filling a terrain dip; open fence remains open',()=>{
  const K=new Kit(''),q=['facebrick',32,1,17,0,0xffffff,-1,1,1,1,0],b=K.get(q[0]).b,H=(x,z)=>Math.abs(x-32)<.6?.57:1;
  q[11]=wallFootingDrop(q,b,H);assert.ok(q[11]>.4);
  for(const far of [false,true]){
    const a=weld(K,[[...q.slice(0,11),0]],far,0,0).g,z=weld(K,[q],far,0,0).g;a.computeBoundingBox();z.computeBoundingBox();
    assert.deepEqual(a.index.array,z.index.array);assert.equal(a.boundingBox.max.y,z.boundingBox.max.y);assert.ok(z.boundingBox.min.y<.57);assert.equal(a.boundingBox.max.x,z.boundingBox.max.x);assert.equal(a.boundingBox.min.z,z.boundingBox.min.z);
    a.dispose();z.dispose();
  }
  assert.equal(wallFootingDrop(['wirefence',32,1,17,0,0xffffff,-1,1,1,1,0],b,H),0);
});
function ribbonErrors(g,H){let bad=0,max=0,n=0,area=0,badArea=0,errorArea=0;const P=g.attributes.position,I=g.index.array;for(let i=0;i<I.length;i+=3){let x=0,y=0,z=0;for(let j=0;j<3;j++){const k=I[i+j];x+=P.getX(k)/3;y+=P.getY(k)/3;z+=P.getZ(k)/3;}const [a,b,c]=I.subarray(i,i+3),w=Math.abs((P.getX(b)-P.getX(a))*(P.getZ(c)-P.getZ(a))-(P.getZ(b)-P.getZ(a))*(P.getX(c)-P.getX(a)))/2,e=y-H(x,z);if(e>.1){bad++;badArea+=w;}area+=w;errorArea+=Math.max(0,e-.034)*w;max=Math.max(max,e);n++;}return {bad,max,n,area,badArea,errorArea};}
test('adapting a ribbon on a nonlinear floor improves contact without changing coverage and flat paths are unchanged',()=>{
  const strips=[{p:[[0,0],[4,0],[4,5]],w:.62,tone:0}],H=(x,z)=>.2*Math.sin(x*10)*Math.sin(z*7)+.3;
  const before=ribbons(strips,H,0,0,false),after=ribbons(strips,H),a=ribbonErrors(before,H),b=ribbonErrors(after,H);
  const area=g=>{let v=0;const P=g.attributes.position,I=g.index.array;for(let i=0;i<I.length;i+=3){const [a,b,c]=I.subarray(i,i+3);v+=((P.getX(b)-P.getX(a))*(P.getZ(c)-P.getZ(a))-(P.getZ(b)-P.getZ(a))*(P.getX(c)-P.getX(a)))/2;}return v;};
  assert.ok(Math.abs(area(before)-area(after))<1e-4);assert.ok(b.bad/b.n<a.bad/a.n,JSON.stringify({a,b}));
  const f=ribbons(strips,(x,z)=>x*.1+z*.07),g=ribbons(strips,(x,z)=>x*.1+z*.07,0,0,false);assert.deepEqual(f.index.array,g.index.array);assert.deepEqual(f.attributes.position.array,g.attributes.position.array);
  before.dispose();after.dispose();f.dispose();g.dispose();
});
test('actual Strand/Adderley map tile: generated masonry footings and paths stay nearer their rendered ground',()=>{
  const d=JSON.parse(fs.readFileSync(new URL('../data/world/za/capetown/t_-2_4.json',import.meta.url))),key='0_0',hf=new HeightField(d);
  d.region='capetown';if(hf.baked)meetDecks(hf,d);else carveRoads(hf,d);
  const S=new SurfaceMap();S.addTile(key,d,0,0);const H=(x,z)=>hf.at(x,z);
  const roads=run(layRoads(d,H,new Set(),new Decks(),(x,z)=>S.pavedRound(key,x,z)));
  const gg=terrainGeometry(hf,landMask(d),1,(x,z,q)=>S.pavedNear(key,x,z,q));press(gg,hf,[roads.major,roads.minor]);
  const floors=Object.values(roads).map(q=>{const g=toGeometry(q);return g&&new StreetFloor(g);}).filter(Boolean);
  const F=(x,z)=>floors.reduce((y,f)=>Math.max(y,f.at(x,z,H(x,z),hf.seen(x,z))),hf.seen(x,z));
  const KitJSON=JSON.parse(fs.readFileSync(new URL('../data/world/za/kit.json',import.meta.url))).models,cache=new Map();
  const bounds=m=>{if(!cache.has(m))cache.set(m,KitJSON[m]?.b||(MORE.includes(m)?make(m).b:null));return cache.get(m);};
  const L=run(layout(d,'capetown',F,(x,z)=>S.classAt(x,z),()=>true,[],3700,7600,1500,[],null,bounds));
  const walls=L.items.filter(q=>q[7]&&q[11]>0);assert.ok(walls.some(q=>q[0]==='facebrick'),walls.length+' masonry adjustments');
  let maxDrop=0,faces=0;
  for(const q of walls){const b=bounds(q[0]);assert.ok(q[11]>=wallFootingDrop(q,b,F)-1e-8);maxDrop=Math.max(maxDrop,q[11]);if(q[0]==='facebrick')faces++;}
  const before=ribbons(L.strips,F,0,0,false),after=ribbons(L.strips,F),a=ribbonErrors(before,F),b=ribbonErrors(after,F);
  console.log(JSON.stringify({walls:walls.length,faces,maxDrop,strips:L.strips.length,before:a,after:b}));
  assert.ok(a.n>1000&&a.bad>0);assert.ok(b.badArea<a.badArea*.8,JSON.stringify({a,b}));assert.ok(b.n/a.n<1.5,'adaptive triangle budget');assert.ok(b.max<a.max*.8&&b.errorArea<a.errorArea);assert.ok(Math.abs(b.area-a.area)<.01);
  before.dispose();after.dispose();gg.dispose();
});
