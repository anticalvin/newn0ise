import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as THREE from 'three';
import {PARKS,parkSite,buildSocialPark,PARK_HALF} from '../projects/templates/open-world/social-parks.js';
import {SurfaceMap,SURF} from '../projects/templates/open-world/surface.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {RoadGraph,carveRoads} from '../projects/templates/open-world/roads.js';
import {StreetSkate,createStreetHull} from '../projects/templates/open-world/skating.js';
import {Goods} from '../projects/templates/open-world/goods.js';
for(const [region,s] of Object.entries(PARKS))test(region+' mapped open park, unchanged roads and real bowl support in shared skating controller',()=>{
 const d=JSON.parse(fs.readFileSync('data/world/za/'+region+'/t_'+s.tile+'.json')),hf=new HeightField(d),surface=new SurfaceMap(),graph=new RoadGraph(),H=(x,z)=>hf.at(x,z);if(!hf.baked)carveRoads(hf,d);surface.addTile('0_0',d,0,0);graph.addTile('0_0',d,0,0);
 const spec=parkSite(region,s.tile,d,H,(x,z)=>surface.classAt(x,z));assert(spec,'mapped placement must exist');const site=buildSocialPark(spec,H),[W,D]=PARK_HALF;
 for(let x=-W-1;x<W+1;x++)for(let z=-D-1;z<D+1;z++){assert(graph.clearOfRoads(s.x+x,s.z+z,.5));assert.equal(surface.classAt(s.x+x,s.z+z),SURF.GREEN);}
 const r=new THREE.Raycaster();site.meshes[0].updateMatrixWorld();let maxErr=0,min=Infinity,max=-Infinity,maxSlope=0;for(let x=-W+.12;x<W;x+=.59)for(let z=-D+.2;z<D;z+=.71){const X=s.x+x,Z=s.z+z,h=site.sample(X,Z);r.set(new THREE.Vector3(X,h.y+5,Z),new THREE.Vector3(0,-1,0));const hit=r.intersectObject(site.meshes[0],false)[0];assert(hit);maxErr=Math.max(maxErr,Math.abs(h.y-hit.point.y));min=Math.min(min,h.y);max=Math.max(max,h.y);maxSlope=Math.max(maxSlope,Math.acos(h.normal[1]));}
 assert(maxErr<.0002);assert(max-min>1);assert(maxSlope>.3&&maxSlope<1.1);
 const g=new Goods({}),keys=new Set(),w={active:true,ready:true,mode:'play',regionKey:region,walker:{x:s.x,y:site.sample(s.x,s.z).y,z:s.z,yaw:Math.PI/2,onGround:true},a:{input:{keys,pad:{active:false}},player:{state:'free'},ui:{modalOpen:()=>false}},life:{daily:{goods:g},save(){}},walkGroundAt:(x,z)=>site.sample(x,z)?.y??H(x,z),skateParkNormal:(x,z)=>site.sample(x,z)?.normal,tilePending:()=>false,resolve:(x,z)=>({x,z,moved:false}),curbGrinds:(x,z,y,r)=>site.near(x,z,y,r),say(){}};const S=new StreetSkate(w),start=w.walker.y;assert(S.startFromItems().ok);keys.add('w');let rise=0,maxX=0,steps=0;for(let i=0;i<240;i++){if(!S.step(1/60))break;steps++;rise=Math.max(rise,w.walker.y-start);maxX=Math.max(maxX,w.walker.x-s.x);if(maxX>7)break;}console.log(region,{maxErr,maxSlope,rise,maxX,steps,rails:site.rails.length});assert(rise>.65&&maxX>4,'actual board must traverse bowl transition');assert(site.rails.length===2);for(const m of site.meshes)m.geometry.dispose();for(const m of site.mats)m.dispose();
});
test('integrated GeoWorld wheel sampler, mapped park bank, normal and bounded shared rail query retain curb and motorway cap',async()=>{
 const ctx=new Proxy({},{get:(_,p)=>p==='measureText'?()=>({width:20}):()=>{},set:()=>true});globalThis.document={baseURI:'https://fixture.invalid/',createElement:()=>({getContext:()=>ctx})};
 const {GeoWorld}=await import('../projects/templates/open-world/manager.js'),{Decks}=await import('../projects/templates/open-world/decks.js');
 const s=PARKS.capetown,d=JSON.parse(fs.readFileSync('data/world/za/capetown/t_'+s.tile+'.json')),hf=new HeightField(d),H=(x,z)=>hf.at(x,z),site=buildSocialPark(s,H),[x,z,y]=site.rails[0].pts[10],decks=new Decks();
 decks.wall([[x-3,z+4],[x+3,z+4]],[y-.8,y-.8],0,[.12,.8]);
 const roadMeshes=[],curb={rail:{id:'fixture-curb',name:'kerb'},d2:1},t={hf,terrain:{},decks,ox:0,oz:0,mRoad:{userData:{u:{uFade:{value:1}}}},roadMeshes,curbSource:roadMeshes,curbIndex:{near:()=>[curb]},skatePark:site};
 const w=Object.assign(Object.create(GeoWorld.prototype),{T:1000,regionKey:'capetown',tiles:new Map([['0_0',t]]),tileAt:()=>t,heightAt:H,walker:{x,z,y},freshAt:()=>null,life:{stalls:{inside:()=>null}},deckAt:(_x,_z,h)=>h,ramps:{list:[]},venues:{deckAt:()=>null},roofs:{map:new Map()}});
 assert.ok(Math.abs(w.wheelGroundAt(x,z,y)-site.sample(x,z).y)<1e-8);assert.deepEqual(w.skateParkNormal(x,z),site.sample(x,z).normal);
 const rails=w.curbGrinds(x,z,y,8);assert.ok(rails.some(r=>r.name==='highway barrier'));assert.ok(rails.some(r=>r.coping));assert.ok(rails.some(r=>r.id===curb.rail.id));assert.ok(rails.length<=24);
 t.mRoad.userData.u.uFade.value=0;assert.deepEqual(w.curbGrinds(x,z,y,8),[],'no rail from a retired or incomplete tile');
});
