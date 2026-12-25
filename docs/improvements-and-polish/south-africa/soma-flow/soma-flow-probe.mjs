// Read-only diagnostic for the existing South Africa Walker. Run from any directory:
// node soma-flow-probe.mjs /absolute/path/to/newn0ise > baseline.json
// Repeat against the candidate checkout. No browser, repo writes, rendering, or gameplay changes.
// The scripted obstacle fixtures deliberately bypass discovery and collision. Use the
// accompanying acceptance matrix for actual traversal, collisions and controller tests.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const repo = resolve(process.argv[2] || '.');
const file = resolve(repo, 'projects/templates/open-world/walker.js');
const { Walker } = await import(pathToFileURL(file));
const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
const round = x => Number(x.toFixed(4));
const flat = { resolve: (x,z)=>({x,z,moved:false}), groundAt:()=>0, topAt:()=>0 };
function drive(hz, run) {
  const w=new Walker(), dt=1/hz; let first=null;
  const trace=[];
  for(let i=0;i<3*hz;i++) {
    w.update(dt,0,1,run,false,flat);
    if(first===null && w.speed>.05)first=(i+1)*dt;
    if((i+1)%(hz/10)===0)trace.push([round((i+1)*dt),round(w.speed)]);
  }
  const end=w.speed, before=w.z;
  for(let i=0;i<hz;i++)w.update(dt,0,0,false,false,flat);
  return {firstMotionSeconds:round(first??-1),speedAtThreeSeconds:round(end),stopDistanceMetres:round(w.z-before),residualSpeed:round(w.speed),trace};
}
function mantle(hz,type,height) {
  const w=new Walker(), dt=1/hz;
  for(let i=0;i<3*hz;i++)w.update(dt,0,1,true,false,flat);
  const start=w.z, speed=w.speed;
  const dest={x:0,y:type==='over'?0:height,z:start+1.5};
  w.begin({type,height,edge:{x:0,y:height,z:start+.6},to:dest},0,1);
  let min=Infinity,last=w.z,maxStep=0,steps=0;
  while(w.m && steps<10*hz) {
    w.update(dt,0,1,true,false,flat);steps++;
    min=Math.min(min,w.speed);maxStep=Math.max(maxStep,Math.abs(w.z-last));last=w.z;
  }
  return {approach:round(speed),exit:round(w.speed),exitRatio:round(w.speed/speed),minReportedSpeed:round(min),traversalSeconds:round(steps*dt),maxHorizontalStep:round(maxStep),endpointError:round(Math.hypot(w.x-dest.x,w.y-dest.y,w.z-dest.z)),finished:!w.m};
}
function bufferedJump(hz) {
 const w=new Walker(), dt=1/hz; w.onGround=false;w.y=.16;w.vy=-1.6;
 let landed=false,rebounded=false;
 for(let i=0;i<hz;i++){ w.update(dt,0,0,false,i===0,flat); if(w.onGround)landed=true;if(landed&&!w.onGround&&w.vy>0)rebounded=true; }
 return {landed,rebounded,fixture:'one jump edge shortly before landing'};
}
const cases=[30,60,120].map(hz=>({hz,withoutSprintKey:drive(hz,false),heldSprint:drive(hz,true),lowHurdle:mantle(hz,'over',.75),highMantle:mantle(hz,'high',1.4),bufferedJump:bufferedJump(hz)}));
let commit='unknown';
try{commit=execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim()}catch{}
console.log(JSON.stringify({commit,walkerSHA256:sha,scope:'pure Walker fixture; not real input, GPU, collision or animation validation',cases},null,2));
