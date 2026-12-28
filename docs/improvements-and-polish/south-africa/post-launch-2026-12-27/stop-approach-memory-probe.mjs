import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'), imported=new Set(), rel='projects/templates/open-world/';
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))imported.add(p);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href);
const {Sim}=await imp(rel+'sim.js'),{RoadGraph}=await imp(rel+'roads.js'),{stopEdges,stopAt}=await imp(rel+'stops.js'),{Signals}=await imp('src/core/city/signals.js'),{StopRule}=await imp(rel+'stops.js'),{WorldEvents}=await imp('src/core/city/events.js');
const round=x=>+x.toFixed(6);
function fixture(offset,dt,reset){
 const graph=new RoadGraph();
 graph.addTile('fixture',{roads:[{id:1,c:'tertiary',p:[2000,5000,2600,5000]},{id:2,c:'tertiary',p:[2600,5000,3200,5000]},{id:3,c:'residential',p:[2600,5000,2600,5600]}],buildings:[],areas:[],pois:[]},offset,offset);
 const n=[...graph.nodes.values()].find(n=>n.edges.size===3);assert.ok(n);
 const e=[...n.edges].find(e=>e.c==='residential'), from=e.a===n?e.b:e.a;
 const signals=new Signals();assert.equal(signals.state(n,e,0),null);assert.deepEqual([...stopEdges(n)], [e]);
 const sim=Object.create(Sim.prototype);Object.assign(sim,{graph,signals,stops:new StopRule(signals),events:new WorldEvents(),time:0});
 // Medium actors normally update at 4Hz. No other cars, walkers, hazards or near-tier claim planner.
 const a={id:'fixture-car',kind:'car',ak:from.k,bk:n.k,t:.0,dir:1,speed:1,seed:30,x:from.x,z:from.z,vc:'sedan',v:9,tier:'medium'};
 let visits=[],cur=null,prior=null;
 for(let i=0;i<300/dt&&visits.length<3;i++){
   sim.time=i*dt;
   const edge=sim.edgeOf(a), dest=a.dir>0?a.bk:a.ak, approaching= edge===e&&dest===n.k;
   if(approaching&&!cur)cur={enterT:round(sim.time),initialStopped:a.stopped??null,minV:Infinity,stood:0,slowSamples:0};
   if(cur&&approaching){cur.minV=Math.min(cur.minV,a.v);if(a.v<.35){cur.stood+=dt;cur.slowSamples++;}}
   if(!approaching&&cur){cur.exitT=round(sim.time);cur.minV=round(cur.minV);cur.stood=round(cur.stood);cur.finishedStopped=a.stopped??null; visits.push(cur);cur=null;}
   // Diagnostic control: invalidate prior stop credential only when native actor starts a new directed approach.
   const approach=a.ak+'>'+a.bk+'/'+a.dir;
   if(reset&&prior!==null&&prior!==approach){delete a.stopped;delete a.looked;}
   prior=approach;assert.equal(sim.advance(a,dt),true);
 }
 return {offset,dt,diagnosticReset:reset,node:n.k,line:round(stopAt(n,e)),roadLen:e.len,visits};
}
const rows=[];for(const offset of [0,1000,2000])for(const dt of [.25,1/30])for(const reset of [false,true])rows.push(fixture(offset,dt,reset));
for(const r of rows){assert.equal(r.visits.length,3);assert.ok(r.visits[0].stood>.5);if(r.diagnosticReset)assert.ok(r.visits.every(v=>v.stood>.5));else assert.ok(r.visits.slice(1).every(v=>v.stood===0));}
const blob=p=>{const b=readFileSync(resolve(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
console.log(JSON.stringify({scope:'Synthetic T of actual RoadGraph; actual Signals, StopRule, WorldEvents and Sim.advance/carSpeed/turn; isolated medium actor, no competing traffic or near planner; second dt sensitivity, not real-world or browser driving. Diagnostic directed-approach reset is probe-only, not runtime fix.',rows,source:[...imported].sort().map(path=>({path,blob:blob(path)}))},null,2));
