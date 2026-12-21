import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {RegionFrame} from '../projects/templates/open-world/georef.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {advance,result,purchase,routeFor} from '../projects/templates/open-world/dispatch.js';

const read=file=>fs.readFileSync(new URL('../data/world/za/'+file,import.meta.url));
const {regions}=JSON.parse(read('manifest.json'));
const {places}=JSON.parse(read('destinations.json'));
for(const key of ['johannesburg','durban']) {
  test(key+' street pack hashes, shared elevations and landmark routes',()=>{
    const region=regions[key], frame=new RegionFrame(region.zone,region.e0,region.n0);
    const graph=new RoadGraph(), tiles=new Map();
    for(const [id,entry] of Object.entries(region.tiles)){
      const bytes=read(entry.file);
      assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,entry.file);
      const t=JSON.parse(bytes), field=new HeightField(t);
      assert.ok(field.baked);
      tiles.set(id,field);
      graph.addTile(id,t,t.tx*t.size,t.tz*t.size);
    }
    for(const [id,{n,h}] of tiles){
      const [x,z]=id.split('_').map(Number);
      const east=tiles.get((x+1)+'_'+z),south=tiles.get(x+'_'+(z+1));
      for(let i=0;i<n;i++){
        if(east)assert.equal(h[i*n+n-1],east.h[i*n],id+' east');
        if(south)assert.equal(h[(n-1)*n+i],south.h[i],id+' south');
      }
    }
    // Sample the two directed itineraries through the detailed packs.
    const n3=JSON.parse(read('n3.json'));
    for(const city of ['johannesburg','durban']){
      let prev,count=0;
      for(const [lon,lat] of n3[city]){
        const a=frame.toLocal(lat,lon);
        if(prev){
          const steps=Math.ceil(Math.hypot(a.x-prev.x,a.z-prev.z)/10);
          for(let i=0;i<steps;i++){
            const x=prev.x+(a.x-prev.x)*i/steps,z=prev.z+(a.z-prev.z)*i/steps;
            if(!region.tiles[Math.floor(x/1000)+'_'+Math.floor(z/1000)])continue;
            assert.ok(graph.nearest(x,z,2,true),city+' road missing at '+x+', '+z);
            count++;
          }
        }
        prev=a;
      }
      assert.ok(count>1400);
    }
    const sites=places.filter(p=>p.region===key&&p.k==='landmark');
    assert.ok(sites.length>=3);
    const point=p=>frame.toLocal(p.lat,p.lon);
    for(const site of sites.slice(1)){
      assert.ok(graph.route(point(sites[0]),point(site),{maxNodes:50000}),site.n);
    }
    const start=JSON.parse(read('localities.json')).places.find(p=>p.n===region.name);
    for(const kind of ['courier','sprint'])assert.ok(routeFor(graph,point(start),kind),kind);
  });
}
test('timed jobs enforce vehicle, stop and time requirements and award best times',()=>{
  const p={x:1,z:2,speed:5};
  const job={id:'a',kind:'sprint',gates:[p],gate:0,elapsed:0,limit:15,pay:200};
  assert.equal(advance(job,1,p,false),'vehicle');
  assert.equal(advance({...job},14,p,true),'timeout');
  job.kind='courier';
  assert.equal(advance(job,1,p,true),'stop');
  assert.equal(advance(job,1,{...p,speed:0},false),'finish');
  const r={best:{},credits:0,completed:0};
  assert.equal(result(job,r).payout,300);
  assert.equal(result({...job,elapsed:14},r).pb,false);
  assert.equal(r.best.a,3);
  const owned=new Set(),a={has:id=>owned.has(id),give:id=>owned.add(id)};
  assert.equal(purchase(r,a,2),false);
  assert.equal(purchase(r,a,4),true);
  assert.equal(purchase(r,a,4),false);
  assert.equal(r.credits,200);
});
