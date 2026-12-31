// Native shared grass/profile regression. No external asset fetch.
import test from 'node:test';import assert from 'node:assert/strict';
import {grassBlade,grassMatPixels} from '../src/core/grass-blades.js';
import {GrassField,clump} from '../projects/templates/open-world/foliage.js';
import {SurfaceMap,SURF} from '../projects/templates/open-world/surface.js';
import {compile} from '../src/film/film.js';
import {resolve} from '../projects/templates/neural-net/worlds.js';
test('grass blade uses bounded, deterministic, tapered geometry and normal/occlusion variation',()=>{
 const b=grassBlade(()=>.52,{height:.32,spread:.15});assert.deepEqual(b.curve(0,0).filter((_,i)=>i!==1),b.root);assert.deepEqual(b.curve(1,-1),b.curve(1,1));assert.notDeepEqual(b.normal(0),b.normal(1));assert.ok(b.color(0)[0]<b.color(1)[0]);let n=0;b.triangles((v,t)=>{assert.ok(v.flat().every(Number.isFinite));assert.ok(t.every(x=>x>=0&&x<=1));n++});assert.equal(n,5);assert.equal(clump().attributes.position.count/3,43);assert.ok(88*88*43<340000);
 const a=grassMatPixels(),bb=grassMatPixels();assert.deepEqual(a,bb);assert.equal(a.length,512*512*4);let lo=255,hi=0,normal=0;for(let i=0;i<a.length;i+=4){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i]);if(a[i+1]!==128||a[i+2]!==128)normal++;assert.equal(a[i+3],255);}assert.ok(hi-lo>50);assert.ok(normal>150000);
});
test('streamed grass respects explicit cultivation markers and roads, rebases without mutation',()=>{
 const S=new SurfaceMap(100);const d={size:100,roads:[{c:'residential',p:[500,0,500,1000]}],areas:[{k:'grass',p:[0,0,1000,0,1000,1000,0,1000]}],buildings:[]};S.addTile('0_0',d,0,0);const t=S.tiles.get('0_0');const gp=S.groundPixels('0_0');let green=0,roads=0;for(let i=0;i<t.g.length;i++){if(t.g[i]===SURF.GREEN){green++;assert.equal(gp.data[i*4+3],64);}if(t.g[i]===SURF.ROAD){roads++;assert.notEqual(gp.data[i*4+3],64);}}assert.ok(green>0&&roads>0);
 const f=new GrassField(88,.22,true),look={tip:0xa8a468,root:0x5a6434,h:.34,cover:.62};const w={height:()=>5,kind:(x,z)=>S.vegetationOk(x,z,.35)&&S.classAt(x,z)===SURF.GREEN?.49:0};for(let i=0;i<256;i++)f.update(45,50,0,0,w,look,'test');let count=0;const a=f.mesh.instanceMatrix.array.slice();for(let i=0;i<a.length;i+=16)if(a[i+5]>0){count++;assert.ok(w.kind(a[i+12],a[i+14]));}assert.ok(count>10);f.update(45,50,100,100,w,look,'test');assert.deepEqual(f.mesh.instanceMatrix.array,a);assert.equal(f.mesh.position.x,-100);f.dispose();
});
test('Film/Neural-Net authored grass and Elm compile within preserved triangle budget',()=>{
 const s={ground:{shape:'flat',material:'grass',size:60},things:[{kit:'grass',scatter:{count:120,area:[20,20],clear:[[0,0,6,20]],variants:3}}]};const f=compile(s);assert.ok(f.counts.triangles>0);
 const w=resolve('elm');assert.equal(w.address,'CH 51');const spec=w.spec();
 // The fleet's dimensional lamps, rims and bodywork intentionally change four parked cars.
 // Measured against the previous release: non-car scene 2,309,490 unchanged; cars +2,944.
 const nonCar=compile({...spec,things:spec.things.filter(t=>t.kit!=='car')});
 assert.equal(nonCar.counts.triangles,2309490);
 const e=compile(spec);assert.equal(e.counts.triangles-nonCar.counts.triangles,62712);
 assert.equal(e.counts.triangles,2369258+2944);
});
