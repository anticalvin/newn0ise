// Cheap distance-driven counterpart to SOMA's world-space foot planner. A
// stance foot travels backward in root space by exactly the distance the body
// advances. Swing lifts/reaches; two-bone angles fit the existing proxy joints.
// No extra meshes, animation tracks, or draw calls.
import { gaitAt } from '../../../src/core/soma/gait.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),frac=x=>x-Math.floor(x),smooth=x=>x*x*(3-2*x);
export const BLOCK_CROWD_LEG=Object.freeze({hipY:.88,ankleY:.022,L1:.43,L2:.43,z:0,restUp:0,restBend:0});
export function crowdStride(speed){const g=gaitAt(Math.max(.12,speed),.86);return {length:Math.max(.65,2*speed/g.cad),duty:g.duty,run:g.run};}
function target(p,duty,dist,run,weight){p=frac(p);if(p<duty)return {z:dist*(.5-p/duty),lift:0,stance:true};const u=(p-duty)/(1-duty);return {z:dist*(smooth(u)-.5),lift:(.075+.13*run)*Math.sin(Math.PI*u)*weight,stance:false};}
export function crowdLegGeometry(hip,knee,ankle,k){
 const a=[(knee.y-hip.y)*k,(knee.z-hip.z)*k],b=[(ankle.y-knee.y)*k,(ankle.z-knee.z)*k],up=Math.atan2(-a[1],-a[0]),low=Math.atan2(-b[1],-b[0]);
 return {hipY:hip.y*k,ankleY:ankle.y*k,L1:Math.hypot(...a),L2:Math.hypot(...b),z:(ankle.z-hip.z)*k,restUp:up,restBend:low-up};
}
export function crowdLegPose(phase,step,scale,g=BLOCK_CROWD_LEG){
 const speed=step.speed,weight=clamp(speed/.65,0,1),dist=step.length*step.duty/Math.max(.2,scale)*weight,targets=[target(phase,step.duty,dist,step.run,weight),target(phase+.5,step.duty,dist,step.run,weight)];
 const reach=(g.L1+g.L2)*.992,max=Math.max(...targets.filter(f=>f.stance).map(f=>Math.abs(f.z+g.z)),Math.abs(g.z)),hip=Math.min(g.hipY,g.ankleY+Math.sqrt(Math.max(.1,reach*reach-max*max))),drop=clamp(g.hipY-hip,0,.20)*weight;
 for(const f of targets){const z=f.z+g.z,y=Math.max(.10,g.hipY-drop-g.ankleY-f.lift),d=Math.min(reach,Math.hypot(z,y)),bend=Math.acos(clamp((d*d-g.L1*g.L1-g.L2*g.L2)/(2*g.L1*g.L2),-1,1)),up=Math.atan2(-z,y)-Math.atan2(g.L2*Math.sin(bend),g.L1+g.L2*Math.cos(bend));f.up=up-g.restUp;f.bend=bend-g.restBend;}
 return {left:targets[0],right:targets[1],drop,arm:dist>.001?clamp(-(targets[0].z-targets[1].z)/dist,-1,1):0};
}
