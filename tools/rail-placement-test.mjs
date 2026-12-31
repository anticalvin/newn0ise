import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import crypto from 'node:crypto';
import {RegionFrame} from '../projects/templates/open-world/georef.js';
import {Country,Cell,decode} from '../projects/templates/open-world/country.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {fillStreets} from '../projects/templates/open-world/infill.js';
import {whole} from '../projects/templates/open-world/whole.js';
import {clearRoads} from '../projects/templates/open-world/crossings.js';
import {markTight,carriageWidth} from '../projects/templates/open-world/roads.js';
import {generatedConflicts,clearGeneratedPlots,ringDistance} from '../projects/templates/open-world/infill-clearance.js';
import {BuildingIndex,buildGeometry} from '../projects/templates/open-world/buildings.js';
const ring=[-10,-10,10,-10,10,10,-10,10];
test('finite segment vs ring incl inside, edge, corner and crossing',()=>{
 assert.equal(ringDistance(ring,-30,0,30,0),0);
 assert.equal(ringDistance(ring,0,0,1,1),0);
 assert.equal(ringDistance(ring,20,-30,20,30),10);
 assert.equal(ringDistance(ring,20,20,30,30),Math.sqrt(200));
 assert.equal(ringDistance(ring,-30,10,30,10),0);
});
test('only generated plots; bridges, tunnels, stations, original refs and ids intact',()=>{
 const at=dx=>ring.map((v,i)=>i%2?v:v+dx), b={id:1,hs:'infill',p:at(0)}, station={id:2,k:'train_station',p:at(0)}, near={id:3,hs:'infill',p:at(200)}, raised={id:4,hs:'infill',p:at(400)},tunnel={id:5,hs:'infill',p:at(600)},crossEdge={id:6,hs:'infill',p:at(800)};
 const tile={buildings:[b,station,near,raised,tunnel,crossEdge],rails:[{p:[0,-100,0,100]},{p:[400,-100,400,100],span:{}},{p:[600,-100,600,100],tunnel:true}],near:[{c:'residential',p:[800,-100,800,-5]}]};
 const out=clearGeneratedPlots(tile);assert.deepEqual(out.buildings,[station,near,raised,tunnel]);assert.equal(out.buildings[0],station);assert.equal(out.buildings[1],near);assert.equal(clearGeneratedPlots(out),out);assert.equal(tile.buildings.length,6);
});
const fixture=process.env.N0_RAIL_FIXTURES||'data/world/za', flat=!!process.env.N0_RAIL_FIXTURES;
const file=(name)=>path.join(fixture,flat?path.basename(name):name);
const manifest=file('manifest.json');
test('actual Johannesburg packed rail and Rahima Moosa Street geometry / index', {skip:!fs.existsSync(manifest)},()=>{
 const m=JSON.parse(fs.readFileSync(manifest)),r=m.regions.johannesburg,land=new Country();land.frame=new RegionFrame(r.zone,r.e0,r.n0);
 let raw=fs.readFileSync(file('country/-105_112.n0c'));if(raw[0]===31&&raw[1]===139)raw=zlib.gunzipSync(raw);land.cells.set('-105_112',new Cell(decode(raw),land.frame,-105,112));
 let removed=0,core=0,rahima=0,mapped=0,compiled=0;
 for(let tx=-1;tx<=3;tx++)for(let tz=-3;tz<=0;tz++){
  const k=tx+'_'+tz,e=r.tiles[k],buf=fs.readFileSync(file(e.file)),packed=JSON.parse(buf);
  assert.equal(crypto.createHash('sha256').update(buf).digest('hex'),e.sha256);
  const t=whole(markTight(packed)),hf=new HeightField(t),at=(x,z)=>hf.at(x,z),base=clearRoads(t,at,b=>b.am==='fuel'||b.id===172893308||b.id===1125233758);
  const filled=fillStreets(base,at),rails=land.railsIn(tx,tz,(x,z)=>at(x-tx*1000,z-tz*1000)),data={...filled,rails},hits=generatedConflicts(data),after=clearGeneratedPlots(data);
  assert.equal(generatedConflicts(after).size,0);
  assert.deepEqual(after.buildings.filter(b=>b.hs!=='infill'),base.buildings);assert(after.buildings.every(b=>filled.buildings.includes(b)));
  mapped+=base.buildings.length;removed+=hits.size;core+=[...hits.values()].filter(H=>H.some(h=>h.kind==='rail'&&h.distance<2.15)).length;
  const roads=t.roads.filter(q=>/rahima moosa/i.test(q.name||''));rahima+=roads.length;
  if(k==='-1_-1'){
    const b=base.buildings.find(b=>b.id===1061435750);assert(b);
    for(const W of roads)for(let i=0;i+3<W.p.length;i+=2){
      const rings=b.parts?.filter(p=>(p.mh||0)<4.5).map(p=>p.p)??[b.p];const d=Math.min(...rings.map(p=>ringDistance(p,...W.p.slice(i,i+4))))/10;
      assert(d>=carriageWidth(W)/2-.05);
    }
    compiled++;
    const geom=buildGeometry(base,at,q=>q.id===b.id);assert(geom?.geometry?.attributes.position.count>0);geom.geometry.dispose();
  }
  if(k==='2_-1'){
    const bi=new BuildingIndex();bi.addTile(k,after,tx*1000,tz*1000);
    for(const [b,H] of hits)assert(!bi.byId.has(b.id));
    for(const b of base.buildings) if(b.solids?.length!==0) assert(bi.byId.has(b.id));
  }
 }
 assert.equal(rahima,9);assert.equal(mapped,4791);assert.equal(removed,58);assert(core>=51);assert.equal(compiled,1);
 console.log({rahima,mapped,removed,actualBallastOverlap:core});
});
