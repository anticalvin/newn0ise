import {anatomicalPose} from './joints.js';
import {fingerCurl,fingerSpread} from './poses.js';

// Per-person clock. Never change the saved pose or expression here.
export function createStance(H,physio){
let t=0,shift=0,shiftT=8;
/* ADDITIVE over the base pose. Everything below is a small delta added to the joint values of the current pose (src/hx/poses.js), never a replacement,
   so the base pose is always what you see with the living layer off, and the living layer can be removed without a trace. */
function stance(dt,gz){t+=dt;const br=physio.breath,bp=(br-.5)*2;
  shiftT-=dt;if(shiftT<0){shiftT=7+Math.random()*9;shift=shift>.5?0:1;}
  const ws=stance.ws=(stance.ws??0)+((shift?1:-1)-(stance.ws??0))*Math.min(1,dt*.6); /* weight side, eased over ~2 s */
  const sw=Math.sin(t*.47)*.6+Math.sin(t*.23+1)*.4,sf=Math.sin(t*.31+2);
  const load=ws>0?'R':'L',free=load==='R'?'L':'R',a=Math.abs(ws);
  const base=H.poseData?H.poseData():null,J=base?base.j:null;
  const B=(k,d)=>(J&&J[k]&&J[k][d])||0;
  const P={};const add=(k,o)=>{const e=P[k]=P[k]||{};for(const d in o)e[d]=(e[d]||0)+o[d];};
  /* only poses that stand on both feet get a weight shift; a seated or crouching pose keeps its legs */
  const standing=!!J&&B('hip.L','flex')<20&&B('hip.R','flex')<20&&B('knee.L','flex')<30&&B('knee.R','flex')<30;
  if(standing){
    add('hip.'+load,{abd:-1.5*a});add('hip.'+free,{flex:11*a,abd:5*a,rot:-8*a});add('knee.'+free,{flex:17*a});add('ankle.'+free,{dorsi:-6*a});
  }
  if(J){
    add('spine',{flex:bp*1.1+sf*.4,lat:-ws*3.2*(standing?1:.3)+sw*.5,rot:ws*2.5*(standing?1:.3)+sw*.6});
    const yaw=gz?gz.head.yaw*57.3:0,pitch=gz?gz.head.pitch*57.3:0;
    add('neck',{flex:-pitch*.6+bp*.3,lat:ws*2.2,rot:-yaw*.6});add('head',{flex:-pitch*.4,lat:ws*1.6+sw*.4,rot:-yaw*.4});
    for(const sd of ['L','R']){const k=sd==='L'?1:-1;add('shoulder.'+sd,{flex:sw*.6*k});add('clavicle.'+sd,{elev:bp*1.2});add('elbow.'+sd,{flex:bp*.6+(sd===load?2:0)});}
    /* final = base + delta, per joint, then the same anatomical solver the pose library uses */
    const out={};for(const k in J)out[k]={...J[k]};
    for(const k in P){const o=out[k]=out[k]||{};for(const d in P[k])o[d]=(o[d]||0)+P[k][d];}
    anatomicalPose(H,out);
    const r=base.root||[0,0,0];if(standing)H.setBoneEuler('root',r[0],r[1]+ws*.05,r[2]-ws*.06);else H.setBoneEuler('root',r[0],r[1],r[2]);
    const h=base.hand||{curl:1,thumb:1};
    for(const s of ['L','R'])for(let f=1;f<=5;f++)for(let j=1;j<=3;j++){const c=fingerCurl(f,j,f===1?h.thumb:h.curl,s);if(c)H.setBoneEuler(`finger${f}-${j}.${s}`,c,0,fingerSpread(f,j,s,h.curl));}
  }
}

return {stance,get time(){return t;}};
}
