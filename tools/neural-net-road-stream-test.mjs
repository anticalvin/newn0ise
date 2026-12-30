import test from 'node:test';
import assert from 'node:assert/strict';
import {createWindingRoad,climateAt} from '../src/core/road-stream.js';
import {ForestJourney,forestCentre,forestHeading,forestChunk,forestClimate,forestRoadSample,GREEN_ROUTE,CHUNK,WINDOW,validForestSnapshot} from '../projects/templates/neural-net/forest-region.js';
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
test('seeded road continuity, signed seams, varied turns and nonperiodic shape',()=>{
 const A=createWindingRoad(),B=createWindingRoad(),C=createWindingRoad({seed:12345});
 const signs=new Set(),centres=new Set();
 for(let i=-100;i<=100;i++){
  const z=i*120;for(const q of [z,z+13,z+60,z-17]){const a=A.sample(q);assert.deepEqual(a,B.sample(q));assert.ok(Math.abs(a.x)<=16);assert.ok(Math.abs(a.dx)<.30);assert.ok(Math.abs(a.curvature)<.008);signs.add(Math.sign(a.dx));centres.add(a.x.toFixed(3));}
  const l=A.sample(z-.0001),r=A.sample(z+.0001);near(l.x,r.x,.0001);near(l.heading,r.heading,.0001);near(l.curvature,r.curvature,.0001);
 }
 assert.ok(signs.has(-1)&&signs.has(1)&&centres.size>100);assert.notEqual(A.centre(2467),C.centre(2467));assert.ok(Math.abs(A.centre(483)-A.centre(483+Math.PI*2000))>.05);
});
test('climate has real woodland, scrub and desert density, continuous terrain at seams',()=>{
 assert.equal(forestClimate(0).biome,'woodland');assert.equal(forestClimate(900).biome,'dry scrub');assert.equal(forestClimate(1800).biome,'desert');
 const woods=forestChunk(0),desert=forestChunk(25);assert.ok(woods.trees.length>200);assert.ok(desert.trees.length<woods.trees.length*.25);assert.ok(desert.stones.length>woods.stones.length*1.5);
 for(const z of [-1800,-900,0,900,1800,2700])near(climateAt(z-.001).dryness,climateAt(z+.001).dryness,.00001);
 console.log('climate proof',woods.trees.length,desert.trees.length,woods.stones.length,desert.stones.length);
});
test('legacy v1 lane-relative snapshot migrates once; v2 exact parked return',()=>{
 const z=1734.5,legacy=7*Math.sin(z*.008)+3.7*Math.sin(z*.017+1.4)-3.7*Math.sin(1.4),heading=Math.atan(7*.008*Math.cos(z*.008)+3.7*.017*Math.cos(z*.017+1.4));
 const old={version:1,x:legacy+1.3,z,yaw:heading+.17,distance:2010};
 const j=new ForestJourney({snapshot:old}),s=j.snapshot();assert.equal(s.version,2);assert.equal(s.route,GREEN_ROUTE);near(s.x-forestCentre(z),1.3);near(s.yaw-forestHeading(z),.17);assert.equal(s.z,z);assert.equal(s.distance,2010);
 assert.deepEqual(new ForestJourney({snapshot:s}).snapshot(),s);assert.equal(validForestSnapshot({...s,route:'unknown'}),false);
});
test('real Core Car drives through left/right seeded curves and climate changes at speed, with bounded cache and correct door',()=>{
 const j=new ForestJourney(),sectors=new Set(),climate=new Set(),headings=new Set();let peak=0,maxLane=0;
 for(let i=0;i<60*130;i++){
  const c=j.car,look=Math.max(8,Math.abs(c.speed)*.9),want=Math.atan2(forestCentre(c.z+look)-c.x,look);
  j.tick(1/60,.56,clamp(wrap(want-c.yaw)*1.7,-.7,.7),false);peak=Math.max(peak,c.speed);maxLane=Math.max(maxLane,Math.abs(c.x-forestCentre(c.z)));assert.ok(j.region.cache.size<=WINDOW*2+5);if(i%60===0){sectors.add(Math.floor(c.z/CHUNK));climate.add(forestClimate(c.z).biome);headings.add(Math.sign(forestRoadSample(c.z).dx));}
 }
 assert.ok(j.distance>2600&&sectors.size>35&&peak>20);assert.ok(headings.has(-1)&&headings.has(1));assert.ok(climate.has('woodland')&&climate.has('dry scrub')&&climate.has('desert'));assert.ok(maxLane<6.2,`lane drift ${maxLane}`);
 for(let i=0;i<420;i++)j.tick(1/60,0,0,true);assert.ok(j.canEnter());assert.deepEqual(new ForestJourney({snapshot:j.snapshot()}).snapshot(),j.snapshot());console.log('curved Car proof',{distance:j.distance,sectors:sectors.size,peak,maxLane,climate:[...climate],cache:j.region.cache.size});
});
