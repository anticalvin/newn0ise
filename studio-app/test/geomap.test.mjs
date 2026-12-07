// Map geometry: pure node test on the bundled synthetic sample (no network, no browser). Run: node --test studio-app/test/geomap.test.mjs
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMap,gridElevation,triangulate,buildingHeight,project,unproject,decodeTerrarium,pickZoom,overpassQuery,bboxOf,abortError,isAbort} from '../../src/geomap.js';
const S=JSON.parse(readFileSync(new URL('../../data/geomap-sample.json',import.meta.url),'utf8'));
const load=()=>({lat:S.lat,lon:S.lon,radius:S.radius,osm:S.osm,elev:gridElevation(S.elev,S.radius),warnings:[]});
test('projection round trips and north is -z',()=>{const p=project(52,5),u=unproject(52,5),[x,z]=p(52.001,5.001);assert.ok(z<0&&x>0);const [la,lo]=u(x,z);assert.ok(Math.abs(la-52.001)<1e-9&&Math.abs(lo-5.001)<1e-9);});
test('ear clipping covers a concave polygon exactly',()=>{const L=[[0,0],[4,0],[4,1],[1,1],[1,4],[0,4]];const t=triangulate(L);let a=0;for(const [i,j,k] of t)a+=Math.abs((L[j][0]-L[i][0])*(L[k][1]-L[i][1])-(L[j][1]-L[i][1])*(L[k][0]-L[i][0]))/2;assert.equal(t.length,4);assert.ok(Math.abs(a-7)<1e-9);});
test('terrarium decode',()=>{assert.equal(decodeTerrarium(new Uint8Array([128,0,0,255]),1)[0],0);assert.equal(decodeTerrarium(new Uint8Array([128,10,128,255]),1)[0],10.5);});
test('building heights: mapped first, estimated otherwise',()=>{assert.deepEqual(buildingHeight({height:'12 m'},1),{h:12,from:'mapped'});assert.equal(buildingHeight({'building:levels':'4'},1).from,'mapped');assert.equal(buildingHeight({building:'yes'},7).from,'estimated');});
test('zoom and query',()=>{assert.ok(pickZoom(52,250,72)<=14&&pickZoom(52,1000,104)>=10);const b=bboxOf(52,5,500);assert.ok(b.n>b.s&&b.e>b.w);assert.match(overpassQuery(b),/\[out:json\]/);});
test('sample builds all five layers, within caps, relative terrain',async()=>{
  const prog=[];const m=await buildMap(load(),{onProgress:(l,f)=>prog.push(f)});
  for(const k of ['terrain','buildings','roads','water','green'])assert.ok(m.layers[k].positions.length>0,k+' has geometry');
  assert.ok(m.stats.shown.buildings>40&&m.stats.shown.buildings<=900);assert.ok(m.stats.relief>10);
  let lo=1e9;const p=m.layers.terrain.positions;for(let i=1;i<p.length;i+=3)lo=Math.min(lo,p[i]);assert.ok(Math.abs(lo)<1e-3,'lowest terrain point is 0');
  assert.ok(prog.at(-1)===1&&prog.every((v,i)=>i===0||v>=0));
  for(const k of ['buildings','roads','water','green']){const q=m.layers[k].positions;for(const v of q)assert.ok(Number.isFinite(v));let ex=0;for(let i=0;i<q.length;i+=3)ex=Math.max(ex,Math.abs(q[i]),Math.abs(q[i+2]));assert.ok(ex<=S.radius+.01,k+' stays inside the square');}
});
test('building walls face outward and roofs face up',async()=>{
  const m=await buildMap(load()),P=m.layers.buildings.positions,N=m.layers.buildings.normals;let up=0,wall=0,inward=0;
  // a wall triangle's normal must point away from the middle of its neighbours: compare with the vector from the building's footprint centre (nearest roof triangles share its x/z range)
  for(let i=0;i<P.length;i+=9){const ny=N[i+1];if(ny>.9)up++;else if(Math.abs(ny)<.1)wall++;else inward++;}
  assert.ok(up>50&&wall>200&&inward===0);
  // first building: roof triangles come first, then its walls; the wall normals must point away from the roof centroid
  let cx=0,cz=0,c=0,i=0;for(;i<P.length&&N[i+1]>.9;i+=9){cx+=P[i]+P[i+3]+P[i+6];cz+=P[i+2]+P[i+5]+P[i+8];c+=3;}cx/=c;cz/=c;
  let outward=0,total=0;for(;i<P.length&&Math.abs(N[i+1])<.1;i+=9){const mx=(P[i]+P[i+3]+P[i+6])/3-cx,mz=(P[i+2]+P[i+5]+P[i+8])/3-cz;total++;if(N[i]*mx+N[i+2]*mz>0)outward++;}
  assert.ok(total>=8&&outward===total,'walls of the first building face outward '+outward+'/'+total);
});
test('cancel stops a build',async()=>{const ac=new AbortController();ac.abort();await assert.rejects(buildMap(load(),{signal:ac.signal}),e=>isAbort(e));assert.ok(isAbort(abortError()));});
test('a build without elevation is flat and says so',async()=>{const d=load();d.elev=null;const m=await buildMap(d);assert.equal(m.stats.relief,0);assert.ok(m.notes.some(n=>/flat/.test(n)));});
