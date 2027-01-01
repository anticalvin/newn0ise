import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Decks, barrierMantle, barrierSupport, barrierLanding, roadTileReady } from '../projects/templates/open-world/decks.js';
import { roadGeometries, toGeometry, carriageWidth, meetDecks, earthworks } from '../projects/templates/open-world/roads.js';
import { HeightField } from '../projects/templates/open-world/terrain.js';
import { Walker } from '../projects/templates/open-world/walker.js';
const profile={min:.45,max:1.05,headroom:1.9};
function ready(decks,ox=0,oz=0){return {ox,oz,decks,hf:{},terrain:{},roadMeshes:[],mRoad:{userData:{u:{uFade:{value:1}}}}};}
const world=(decks,tiles,ground=0)=>({
  near:()=>[],groundAt:()=>ground,walkGroundAt:()=>ground,clear:()=>true,
  resolve(x,z,r){const p=decks.push(x,z,W.y,r);return p?{x:p[0],z:p[1],moved:true}:{x,z,moved:false};},
  barrierMantle:(x,y,z,dx,dz,r)=>barrierMantle(tiles,1000,x,y,z,dx,dz,r,profile.min,profile.max,profile.headroom),
  barrierLanding:(x,y,z)=>barrierLanding(tiles,1000,x,y,z),
  barrierSupport:(x,z,y)=>barrierSupport(tiles,1000,x,z,y)
});
let W;
test('explicit jump reaches a rendered concrete motorway cap, stays on it, and leaves car walls unchanged',()=>{
  const road={id:9,c:'motorway',oneway:'yes',lanes:'2',p:[1000,1000,3000,1000]},d=new Decks();
  const r=roadGeometries({roads:[road]},()=>0,new Set(),d), g=toGeometry(r.major), z=100+carriageWidth(road)/2+.28;
  const tiles=new Map([['0_0',ready(d)]]),w=world(d,tiles), p=g.attributes.position,a=g.attributes.aRoad;
  const m=w.barrierMantle(200,0,z-.7,0,1,1.15); assert.ok(m);
  assert.ok(Math.abs(m.to.z-z)<.001);assert.ok(Math.abs(m.to.y-.85)<.001);
  assert.ok(d.push(200,z,0,1),'ordinary car collision remains');
  const actual=[];for(let i=0;i<p.count;i++)if(a.getZ(i)===7&&Math.abs(p.getZ(i)-z)<.11)actual.push(p.getY(i));
  assert.ok(actual.some(y=>Math.abs(y-m.to.y)<.005));
  W=new Walker();Object.assign(W,{x:200,z:z-.7,y:0});
  W.update(1/60,0,1,false,true,w);assert.ok(W.m?.barrier);
  let maxZ=W.z;for(let j=0;j<120;j++){W.update(1/60,0,0,false,false,w);maxZ=Math.max(maxZ,W.z);}
  assert.ok(W.onGround&&Math.abs(W.y-m.to.y)<.005);assert.ok(Math.abs(W.z-m.to.z)<.005);assert.ok(maxZ<=z+.001,'no crossing');
  assert.equal(W.speed,0);assert.equal(w.barrierSupport(200,z+.22,W.y),-Infinity,'off the cap there is no fake support');
});
test('ineligible: rail, from below, parallel approach, unloaded/unready tiles, overhead deck, ordinary running',()=>{
  const d=new Decks();d.wall([[20,40],[80,40]],[0,0],0,[.09,.82]);d.wall([[20,50],[80,50]],[0,0],0);
  const t=ready(d),T=new Map([['0_0',t]]),pick=(x,y,z,dx,dz)=>barrierMantle(T,1000,x,y,z,dx,dz,1.15,.45,1.05,1.9);
  assert.ok(pick(40,0,39.3,0,1));assert.equal(pick(40,-4,39.3,0,1),null);
  assert.equal(pick(40,0,39.3,1,0),null);assert.equal(pick(40,0,49.3,0,1),null);
  W=new Walker();Object.assign(W,{x:40,z:39.3,y:0,speed:5,vz:5});
  W.update(1/60,0,1,true,false,world(d,T));assert.equal(W.m,undefined,'not an automatic sprint vault');
  t.mRoad.userData.u.uFade.value=.7;assert.equal(pick(40,0,39.3,0,1),null);t.mRoad.userData.u.uFade.value=1;
  d.add({p:[20,1.5,38,80,1.5,38,20,1.5,42,80,1.5,42],i:[0,1,2,1,3,2]},0,{id:10});
  assert.equal(pick(40,0,39.3,0,1),null,'another deck blocks headroom');T.clear();assert.equal(pick(40,0,39.3,0,1),null);
});
test('neighboring-tile cap requires both sides loaded and cancels an underway mantle if support vanishes',()=>{
  const d=new Decks();d.wall([[1000,20],[1000,80]],[0,0],0,[.09,.82]);const a=ready(d),b=ready(new Decks(),1000,0),T=new Map([['0_0',a],['1_0',b]]);
  const q=()=>barrierMantle(T,1000,999.3,0,40,1,0,1.15,.45,1.05,1.9);
  assert.ok(q());T.delete('1_0');assert.equal(q(),null);T.set('1_0',b);
  W=new Walker();Object.assign(W,{x:999.3,z:40,y:0});const w=world(d,T);W.update(1/60,1,0,false,true,w);assert.ok(W.m?.barrier);
  T.delete('1_0');W.update(1/60,0,0,false,false,w);assert.equal(W.m,null);assert.equal(W.onGround,false);assert.ok(W.x<1000);
});
for(const [region,key] of [['capetown','1_5'],['capetown','4_6'],['capetown','2_6'],['durban','0_0']])test('mapped barrier caps match native road geometry '+region+' '+key,t=>{
  const f='data/world/za/'+region+'/t_'+key+'.json';if(!fs.existsSync(f))return t.skip('mapped data absent');
  const tile=JSON.parse(fs.readFileSync(f)),hf=new HeightField(tile);meetDecks(hf,tile);earthworks(hf,tile);
  const H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z))),d=new Decks(),r=roadGeometries(tile,H,new Set(),d);
  const gs=Object.values(r).map(toGeometry).filter(Boolean),walls=[...new Set([...d.walls.values()].flat())].filter(s=>s.perch);
  const floorVertices=new Set();for(const g of gs){const p=g.attributes.position,a=g.attributes.aRoad;for(let i=0;i<p.count;i++)if(a.getZ(i)===7)floorVertices.add([p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1000)).join(','));}
  assert.ok(walls.length>10,walls.length);
  let count=0,reachable=0;
  for(const s of walls){
    for(const p of s.perch){const key=[p[0],p[2],p[1]].map(v=>Math.round(Math.fround(v)*1000)).join(',');assert.ok(floorVertices.has(key),'same actual rendered cap vertex '+key);}
    const [ax,az,ay,bx,bz,by]=s,x=(ax+bx)/2,z=(az+bz)/2,y=(ay+by)/2,L=Math.hypot(bx-ax,bz-az);
    if(L<.4)continue;const dx=(bz-az)/L,dz=(ax-bx)/L,q=d.barrierReach(x-dx*.65,z-dz*.65,y,dx,dz,1.15,.45,1.05);
    if(q&&q.perch===s.perch){assert.ok(Math.abs(q.y-(y+.82))<.03);reachable++;}count++;
  }
  assert.ok(reachable>5);console.log('# '+region+' '+key+' '+walls.length+' concrete segments, '+reachable+' reachable cap probes / '+count);
});
test('actual GeoWorld adapter rejects obstacle, headroom and wrong starting floor; Walker uses it in Play',async()=>{
  const ctx2d=new Proxy({}, {get(_,p){if(p==='measureText')return ()=>({width:150});return ()=>{};},set:()=>true});
  globalThis.document={baseURI:'https://fixture.invalid/',createElement(){return {width:0,height:0,getContext:()=>ctx2d};}};
  globalThis.fetch=()=>{throw Error('No network permitted');};
  const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
  const d=new Decks();d.wall([[20,40],[80,40]],[0,0],0,[.09,.82]);
  const w=Object.create(GeoWorld.prototype);Object.assign(w,{tiles:new Map([['0_0',ready(d)]]),T:1000,bi:{inside:()=>null},home:null,freshAt:()=>null,near:()=>[],groundAt:()=>0,walkGroundAt:()=>0,clear:()=>true,resolve:(x,z,r)=>{const p=d.push(x,z,W.y,r);return p?{x:p[0],z:p[1],moved:true}:{x,z,moved:false};}});
  assert.ok(w.barrierMantle(40,0,39.3,0,1,1.15));
  assert.equal(w.barrierMantle(40,-.35,39.3,0,1,1.15),null);
  const box={c:[40,1.5,40],h:[.2,.3,.2],q:[0,0,0,1]};w.near=()=>[box];
  assert.equal(w.barrierMantle(40,0,39.3,0,1,1.15),null);w.near=()=>[];
  W=new Walker();Object.assign(W,{x:40,z:39.3,y:0});W.update(1/60,0,1,false,true,w);assert.ok(W.m?.barrier);
  for(let i=0;i<90;i++)W.update(1/60,0,0,false,false,w);
  assert.ok(W.onGround&&Math.abs(W.y-.82)<.005&&Math.abs(W.z-40)<.005);
});
