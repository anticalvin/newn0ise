// The same route on the First Light simulation kernel (no rendering): shop, street encounter, gym, home, garage, radio drive, save and reopen.
// Measures the cost of one fixed 60 Hz step (the part the living-world code adds to) and the save size and load time. Run it against any checkout:
//   node tools/route-bench.mjs [root]        (root defaults to this checkout; pass a baseline worktree to compare)
// This is simulation CPU only. GPU frame time needs a real display; see docs/LIVING-PERFORMANCE.md.
import {pathToFileURL,fileURLToPath} from 'node:url';import path from 'node:path';
const root=path.resolve(process.argv[2]||fileURLToPath(new URL('..',import.meta.url))),imp=f=>import(pathToFileURL(path.join(root,'projects/templates/first-light',f)).href);
const [{Session,ground},{makeDistrict,MISSION}]=await Promise.all([imp('simulation.js'),imp('district.js')]);
const at=(s,x,z)=>Object.assign(s.player,{x,z,y:ground(x,z),vx:0,vz:0,vy:0,grounded:true});
function route(seed){
  const times={},t=[];const s=new Session(makeDistrict(),MISSION);s.time=16.7;let phase=null;
  const run=(name,sec,input={})=>{const a=times[name]||(times[name]=[]);for(let i=0;i<Math.round(sec*60);i++){const t0=performance.now();s.step(1/60,input);a.push(performance.now()-t0);}};
  at(s,26,26.8);run('shop',6);
  at(s,20,35.5);run('street encounter',1);if(s.interact().ok){run('street encounter',1);s.encounters.choose('c1');}run('street encounter',6);
  at(s,12,29.4);run('gym',1);if(s.activities&&s.interact().ok){const r=s.activities.run;for(const m of r.state.marks){while(r.state.t<m.at-.02){const t0=performance.now();s.step(1/60,{});(times.gym||(times.gym=[])).push(performance.now()-t0);}s.activities.input('act');}s.activities.input('act');}run('gym',3);
  at(s,-34,20.5);run('home',6);
  at(s,-27,16);if(s.garage){s.garage.exec({cmd:'garage.customize',id:'own.1',change:{paint:'paint.ember'}});}run('garage',6);
  at(s,-27,21);s.enterVehicle('car.player');s.radio=true;if(s.station)s.station.on=true;run('radio drive',10,{mx:0,mz:1,yaw:0});if(s.station){const t0=performance.now();for(let i=0;i<600;i++)s.station.poll();times['radio poll x600']=[performance.now()-t0];}
  s.exitVehicle();const t0=performance.now(),snap=JSON.stringify(s.snapshot()),t1=performance.now();const u=new Session(makeDistrict(),MISSION);u.load(JSON.parse(snap));const t2=performance.now();
  return {times,save:{bytes:snap.length,saveMs:t1-t0,loadMs:t2-t1}};
}
const q=(a,p)=>{const b=[...a].sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.floor(b.length*p))]};
route();route();   // warm up the JIT, discard
const runs=Array.from({length:5},route),names=Object.keys(runs[0].times);
const med=a=>q(a,.5),out={root,node:process.version,runs:runs.length,phases:{}};
for(const n of names){const all=runs.flatMap(r=>r.times[n]);out.phases[n]={steps:all.length,p50ms:+q(all,.5).toFixed(4),p95ms:+q(all,.95).toFixed(4),p99ms:+q(all,.99).toFixed(4),maxMs:+Math.max(...all).toFixed(3),over1ms:all.filter(x=>x>1).length};}
out.save={bytes:runs[0].save.bytes,saveMsMedian:+med(runs.map(r=>r.save.saveMs)).toFixed(2),loadMsMedian:+med(runs.map(r=>r.save.loadMs)).toFixed(2)};
console.log(JSON.stringify(out,null,1));
