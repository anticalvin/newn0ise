import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as THREE from 'three';
import {publicRouteIndex} from '../projects/templates/open-world/boundary-fit.js';
import {layout,boundaryFixture,Kit,weld,Stage} from '../projects/templates/open-world/stage.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {roadGeometries,toGeometry,carveRoads} from '../projects/templates/open-world/roads.js';
import {rasterizeTile,CELL} from '../projects/templates/open-world/surface.js';
import {make,MORE} from '../projects/templates/open-world/kitmore.js';
const run=g=>{let r;do r=g.next();while(!r.done);return r.value;};
const b=[-1,0,-.1,1,1.8,.1],wall=(x,y,z,a)=>['plaster',x,y,z,a,0xffffff,-1,1,1];
function mesh(y,finish=0){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,y,0,0,y,10,4,y,0,4,y,10],3));g.setAttribute('aRoad',new THREE.Float32BufferAttribute([0,0,finish,0,0,finish,0,0,finish,0,0,finish],3));g.setIndex([0,1,2,2,1,3]);return g;}
test('actual top triangles reject perpendicular fence and side incursions, preserve parallel edge, bridge below and guardrail material',()=>{
 const g=mesh(0),I=publicRouteIndex([{geometry:g}]);assert(I.hit(wall(2,0,5,0),b));assert(I.hit(wall(4.75,0,5,0),b));assert(!I.hit(wall(4.2,0,5,Math.PI/2),b));assert(!I.hit(wall(2,-4,5,0),b));
 const walk=publicRouteIndex([{geometry:mesh(0,2)}]),thick=[-1,0,-.24,1,1.8,.24];assert(!walk.hit(wall(4.12,0,5,Math.PI/2),thick));assert(walk.hit(wall(3.8,0,5,0),thick));
 assert(!publicRouteIndex([{geometry:mesh(4)}]).hit(wall(2,0,5,0),b));assert(!publicRouteIndex([{geometry:mesh(0,7)}]).hit(wall(2,0,5,0),b));assert(publicRouteIndex([{geometry:g,dx:1000,dz:0}]).hit(wall(1001,0,5,0),b));
});
const catalog=JSON.parse(fs.readFileSync('data/world/za/kit.json')).models,cache=new Map(),bounds=m=>{if(!cache.has(m))cache.set(m,catalog[m]?.b||(MORE.includes(m)?make(m).b:null));return cache.get(m);};
for(const [city,key] of [['capetown','1_5'],['johannesburg','0_-2'],['durban','1_-1']])test(city+' actual mapped wall/road mesh intersection is rejected before visible or collision assembly',()=>{
 const d=JSON.parse(fs.readFileSync('data/world/za/'+city+'/t_'+key+'.json')),hf=new HeightField(d),S=rasterizeTile(d,1000),H=(x,z)=>hf.at(x,z),cls=(x,z)=>S.g[Math.floor(z/CELL)*S.n+Math.floor(x/CELL)];
 if(!hf.baked)carveRoads(hf,d);const roads=Object.values(roadGeometries(d,H,new Set())).map(toGeometry).filter(Boolean),I=publicRouteIndex(roads.map(geometry=>({geometry})));
 assert(I.count>100);const layoutWith=route=>run(layout(d,city,H,cls,()=>true,[],3700,7600,1500,[],null,bounds,route)),old=layoutWith(null),now=layoutWith(I);
 const boundaries=L=>L.items.filter(q=>boundaryFixture(q)&&bounds(q[0])),before=boundaries(old),after=boundaries(now),bad=before.filter(q=>I.hit(q,bounds(q[0]))),badAfter=after.filter(q=>I.hit(q,bounds(q[0])));
 const keyOf=q=>q.slice(0,12).map(v=>typeof v==='number'?v.toFixed(4):v).join('|'),newKeys=new Set(after.map(keyOf)),unaffected=before.filter(q=>!I.hit(q,bounds(q[0]))),kept=unaffected.filter(q=>newKeys.has(keyOf(q))).length;console.log(city,{before:before.length,after:after.length,bad:bad.length,unaffected:unaffected.length,kept,badAfter:badAfter.length});assert(bad.length>0,city+' reproduces actual overlap');assert.equal(badAfter.length,0);assert(kept>unaffected.length*.90,city+' retain unaffected runs except orphaned fragments/gate dependencies');
 assert.equal(Buffer.compare(Buffer.from(old.land.own.buffer),Buffer.from(now.land.own.buffer)),0,'ownership unchanged');
 const badItem=bad[0];if(city==='durban'){
  const q=bad.find(q=>q[7]),bytes=fs.readFileSync('data/world/za/kit.bin'),native=new Kit('');native.unpack(JSON.parse(fs.readFileSync('data/world/za/kit.json')),bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  const valid=after.filter(v=>v[7]).sort((a,b)=>Math.hypot(a[1]-q[1],a[3]-q[3])-Math.hypot(b[1]-q[1],b[3]-q[3])).slice(0,3);
  assert(valid.length===3);for(const v of [q,...valid])for(const far of [false,true]){const g=weld(native,[v],far,0,0).g;assert(g.attributes.position.count>10);g.dispose();}
  const boxes=list=>{const s={t:{ox:0,oz:0},L:{items:list},cells:new Map(),boxes:new Map(),rooms:[],floors:new Map()};Stage.prototype.solid.call({w:{heightAt:H,pavement:(x,z)=>H(x,z)},kit:native},s);return [...s.boxes.values()].flat();};
  assert(boxes([q]).some(o=>o.of===q));assert(boxes(valid).every(o=>!I.hit(o.of,bounds(o.of[0]))));assert(!newKeys.has(keyOf(q)));
 }console.log(city,{triangles:I.count,before:before.length,after:after.length,removed:bad.length,final:now.publicClipped,example:{model:badItem[0],x:badItem[1],z:badItem[3]}});
 for(const g of roads)g.dispose();
});
test('adjacent arriving road retires only crossing visible bay and matching collision; no late collider resurrection',()=>{
 const meshA=mesh(0),I=publicRouteIndex([{geometry:meshA}]),bad=wall(999.5,0,5,0),good=wall(994,0,5,0),S={t:{ox:0,oz:0},L:{items:[bad,good]},cells:new Map(),boxes:new Map([['x',[{of:bad},{of:good}]]])};
 const W={T:1000,heightAt:()=>0,pavement:()=>0},kit={get:()=>({b})};
 const st=Object.assign(Object.create(Stage.prototype),{w:W,kit,sets:new Map([['0_0',S]])});
 run(st.clearArrivingPublicRoutes({ox:1000,oz:0,publicRouteIndex:I}));
 assert(bad.gone);assert(!good.gone);assert(S.boxes.get('x')[0].gone);assert(!S.boxes.get('x')[1].gone);
 S.boxes.clear();st.solid(S);const colliders=[...S.boxes.values()].flat();assert.equal(colliders.length,1);assert.equal(colliders[0].of,good);
});
