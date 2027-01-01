import test from 'node:test';import assert from 'node:assert/strict';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {Sim,cellOf} from '../projects/templates/open-world/sim.js';
test('route-edge lookup reuses live membership but never holds an unloaded/replaced tile edge',()=>{
 const g=new RoadGraph(),tile={size:1000,roads:[{c:'residential',id:1,p:[0,0,100,0]}]};
 g.addTile('a',tile,0,0);const e=g.byTile.get('a')[0],a={ak:e.a.k,bk:e.b.k},sim=new Sim(g);
 const edges=e.a.edges,it=edges[Symbol.iterator].bind(edges);let scans=0;
 edges[Symbol.iterator]=()=>{scans++;return it();};
 for(let i=0;i<1000;i++)assert.equal(sim.edgeOf(a),e);assert.equal(scans,1);
 g.removeTile('a');assert.equal(sim.edgeOf(a),null);
 g.addTile('a',tile,0,0);const replacement=g.byTile.get('a')[0];assert.notEqual(replacement,e);assert.equal(sim.edgeOf(a),replacement);
 [a.ak,a.bk]=[a.bk,a.ak];assert.equal(sim.edgeOf(a),replacement);assert.deepEqual(Object.keys(a),['ak','bk']);
 sim.dispose();
});
test('near car contact only resolves deck height for actual geometric/timing candidates',()=>{
 const sim=new Sim(new RoadGraph());sim.time=10;let checks=0;
 const a={id:'a',kind:'car',x:0,z:-5,yaw:0,v:5,vc:'sedan'},b={id:'b',kind:'car',x:-5,z:0,yaw:Math.PI/2,v:5,vc:'sedan'};
 sim.actors.set(a.id,a);sim.actors.set(b.id,b);
 const cells=()=>{const m=new Map();for(const q of [a,b]){const k=cellOf(Math.floor(q.x/14),Math.floor(q.z/14));(m.get(k)||m.set(k,[]).get(k)).push(q);}return m;};
 sim.actorFloor=q=>{checks++;return q===b?5:0;};sim.contacts(cells());assert.equal(checks,2);assert.equal(b.yield,undefined);
 checks=0;sim.actorFloor=()=>{checks++;return 0;};sim.contacts(cells());assert.equal(checks,2);assert.ok(Math.abs(b.yield-.5)<1e-6);
 b.x=8;b.z=-5;b.yaw=0;checks=0;sim.contacts(cells());assert.equal(checks,0);assert.equal(b.yield,undefined);
 sim.dispose();
});
test('full rig owner is never redundantly prepared by the proxy renderer, visible proxy remains unchanged',()=>{
 const sim=new Sim(new RoadGraph());sim.fx=sim.fz=0;sim.time=1;
 const full={id:'full',kind:'ped',x:1,z:1,yaw:0,tier:'near',seed:1,hue:.2,rig:{plain:false}};
 const proxy={id:'proxy',kind:'ped',x:2,z:2,yaw:0,tier:'near',seed:2,hue:.4};
 sim.actors.set(full.id,full);sim.actors.set(proxy.id,proxy);
 const look=sim.floorFor,owners=[];
 sim.floorFor=function(a,...args){owners.push(a.id);return look.call(this,a,...args);};
 sim.render(0,0,()=>0);
 assert.deepEqual(owners,['proxy']);assert.equal(sim.parts.torso.count,1);assert.equal(proxy.drawn,sim.frame);assert.equal(full.drawn,undefined);assert.ok(full.insight);
 sim.dispose();
});
