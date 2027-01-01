// A real N1 corridor with three parallel mapped rail bridges, not a guessed
// crossing location, plus conservative grade-separated topology fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {decode,Cell,Country} from '../projects/templates/open-world/country.js';
import {RegionFrame,zoneOf,fromLatLon} from '../projects/templates/open-world/georef.js';
import {Relief,unpack} from '../projects/templates/open-world/relief.js';
import {Wilds} from '../projects/templates/open-world/wilds.js';
import {roadIndex,roadGeometries,carveRoads,earthworks} from '../projects/templates/open-world/roads.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {members,span,at,level,levelAt,railCrossings,ROAD_HEADROOM,surface,bridges} from '../projects/templates/open-world/railbridges.js';
import {Decks} from '../projects/templates/open-world/decks.js';
globalThis.document={baseURI:'http://localhost/'};
const {DataProvider}=await import('../projects/templates/open-world/data.js');
const git=(...a)=>execFileSync('git',a,{maxBuffer:32e6}),raw=p=>{const b=git('show','HEAD:'+p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),git('rev-parse','HEAD:'+p).toString().trim());return b;},json=p=>JSON.parse(raw(p)),roadWire=(t)=>t.roads.map(r=>({...r,p:r.p.map(x=>x/10)})),pier=A=>A.filter(m=>m.length===11),blocked=(ix,m)=>ix.between(m[0],m[2],Math.hypot(m[6],m[7])/2+.15,m[1]-ROAD_HEADROOM,m[4]+.65);
const fixture=(K='-136_75',lat=-33.771,lon=18.964)=>{
 const zone=zoneOf(lon),p=fromLatLon(lat,lon,zone),frame=new RegionFrame(zone,Math.round(p.e/1000)*1000,Math.round(p.n/1000)*1000),q=frame.toLocal(lat,lon);
 const c=new Country(),root='data/world/za/',manifest=json(root+'manifest.json'),relief=new Relief('');c.index=json(root+'country/index.json');c.setFrame(frame);
 const [rr,cc]=K.split('_').map(Number);c.cells.set(K,new Cell(decode(gunzipSync(raw(root+'country/'+K+'.n0c'))),frame,rr,cc));
 relief.use(json(root+'relief/index.json'));const cell=relief.cells.get((rr+400)*1000+cc);if(cell)cell.h=unpack(gunzipSync(raw(root+'relief/'+K+'.n0r')),cell.n);
 const provider=Object.create(DataProvider.prototype),dem=raw(root+manifest.national.dem.file);provider.dem={...manifest.national.dem,data:new Int16Array(dem.buffer,dem.byteOffset,dem.length/2)};provider.relief=relief;
 const wild=Object.create(Wilds.prototype);wild.w={provider,frame,land:c};
 const tx=Math.floor(q.x/1000),tz=Math.floor(q.z/1000),ground={field:(...a)=>wild.field(...a),road:(x,z)=>wild.roadY(x,z),level:w=>wild.waterY(w)},tile=c.tile(tx,tz,ground),hf=new HeightField(tile);carveRoads(hf,tile);earthworks(hf,tile);const H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z))),road=(x,z)=>ground.road(x+tx*1000,z+tz*1000),ix=roadIndex(tile,H);
 return {c,frame,tile,H,road,ix,tx,tz,ground};
};
test('actual Paarl N1 crossing: old obstructing support positions are gone; both highway directions have a real deck over them',()=>{
 const {tile,H,road,ix}=fixture(),rails=tile.rails.filter(r=>r.span);assert.equal(rails.length,3);const n1=roadWire(tile).filter(r=>/\bN1\b/.test(r.ref||'')),heights=[],beforeHeights=[];let before=0,after=0,piers=0,matches=0,unresolved=0;
 for(const r of rails){const S=r.span,old=span(S.id,S.p,road),A=pier(members(old,H)),B=pier(members(S,H,(x,z,r,lo,hi)=>ix.between(x,z,r,lo-ROAD_HEADROOM,hi+.65)));before+=A.filter(m=>blocked(ix,m)).length;after+=B.filter(m=>blocked(ix,m)).length;piers+=B.length;
  assert.equal(level(S,0),level(old,0));assert.equal(level(S,S.len),level(old,old.len));assert(B.length>0,'support topology remains');
  for(const q of railCrossings(S,n1)){matches++;const depth=S.kind==='truss'?.85:S.kind==='girder'?1.25:2.25,y=H(q.x,q.z);beforeHeights.push(levelAt(old,q.x,q.z)-depth-y);heights.push(levelAt(S,q.x,q.z)-depth-y);}
  unresolved+=S.clearanceWarnings?.length||0;
 }
 console.log({matches,before,after,piers,beforeHeights,heights,unresolved});assert.equal(matches,6);assert(before>=4);assert.equal(after,0);assert(piers>=6);assert(Math.min(...heights)>=ROAD_HEADROOM);assert(Math.min(...beforeHeights)<ROAD_HEADROOM);
 const decks=new Decks(),roadMesh=roadGeometries(tile,H,new Set(),decks),without=decks.walls.size,bridge=bridges(tile,H,decks);assert(bridge.geometry.index.count>1000);assert(decks.walls.size>=without);assert(Object.values(roadMesh).some(v=>v.i?.length));
 for(const r of rails){for(const q of railCrossings(r.span,n1)){const roadY=H(q.x,q.z),deck=decks.at(q.x,q.z,roadY,roadY);assert(Math.abs(deck-roadY)<1,'car contact stays on highway, not rail slab');}}
});
test('actual Pretoria N1: coarse short bridge with unresolved ramps does not gain a solid platform inside the highway',()=>{
 const {tile,H,road,ix}=fixture('-103_113',-25.72522,28.26518),n1=roadWire(tile).filter(r=>/\bN1\b/.test(r.ref||''));let matches=0,solid=0,unresolved=0;
 for(const r of tile.rails.filter(r=>r.bridge)){const p=[];for(let i=0;i<r.p.length;i+=2)p.push([r.p[i]/10,r.p[i+1]/10]);const s=[0];for(let i=1;i<p.length;i++)s.push(s.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const xs=railCrossings({p,s,len:s.at(-1)},n1);if(!xs.length)continue;matches+=xs.length;
  if(!r.span){unresolved+=xs.length;assert.equal(span(0,p,road),null,'same prior no-solid-bridge fallback');continue;}
  solid+=xs.length;const P=pier(members(r.span,H,(x,z,r,lo,hi)=>ix.between(x,z,r,lo-ROAD_HEADROOM,hi+.65)));assert(P.every(m=>!blocked(ix,m)));
 }
 console.log({pretoria:{matches,solid,unresolved}});assert.equal(matches,4);assert.equal(solid,0);assert.equal(unresolved,4);
});
test('supports move only on actual vertically intersecting roads, stay unchanged for roads passing above, and do not duplicate at tile seam',()=>{
 const p=[[880,500],[1120,500]],valley=o=>(x,z)=>100-16*Math.max(0,1-Math.abs(x+o-1000)/120),S=span(2,p,valley(0)),T=span(2,p.map(([x,z])=>[x-1000,z]),valley(1000)),base=[...pier(members(S,valley(0))),...pier(members(T,valley(1000)))];
 const blocked=o=>(x,z,r,lo,hi)=>Math.abs(x+o-1000)<r+9&&lo<88&&hi>88;
 const left=pier(members(S,valley(0),blocked(0))),right=pier(members(T,valley(1000),blocked(1000)));assert(left.length&&right.length);
 assert(left.every(m=>!blocked(0)(m[0],m[2],Math.hypot(m[6],m[7])/2+.15,m[1],m[4])));assert(right.every(m=>!blocked(1000)(m[0],m[2],Math.hypot(m[6],m[7])/2+.15,m[1],m[4])));
 const centers=new Set([...left.map(m=>m[0].toFixed(5)),...right.map(m=>(m[0]+1000).toFixed(5))]);assert.equal(centers.size,left.length+right.length);
 const ix=roadIndex({roads:[{id:1,c:'motorway',p:[9800,3500,9800,6500],bridge:'yes',deck:Array(61).fill(14000)}]},()=>140);
 assert.deepEqual(pier(members(S,valley(0),(x,z,r,lo,hi)=>ix.between(x,z,r,lo-ROAD_HEADROOM,hi+.65))),pier(members(S,valley(0))));
});
test('explicit bridge clearance keeps both rail endpoints and does not reinterpret an upper road or a tunnel as underneath',()=>{
 const rail=[[100,500],[300,500]],road={id:7,c:'motorway',p:[200,400,200,600]},H=()=>50;
 const s=span(12,rail,H,[road]),old=span(12,rail,H);assert.equal(level(s,0),50);assert.equal(level(s,200),50);assert(level(s,100)-(s.kind==='truss'?.85:1.25)>=ROAD_HEADROOM+50);
 for(const tag of [{bridge:true},{mappedTunnel:true}]){const q=span(12,rail,H,[{...road,...tag}]);assert.deepEqual(q,old);}
 const short=span(12,[[190,500],[212,500]],H,[road]);assert.equal(short,null,'no new intersecting solid span on unresolved short bridge');
});
