import {anatomicalPose} from './joints.js';

// Per-person clock. Never change the saved pose or expression here.
export function createStance(H,physio){
let t=0,shift=0,shiftT=8;
function stance(dt,gz){t+=dt;const br=physio.breath,bp=(br-.5)*2;
  shiftT-=dt;if(shiftT<0){shiftT=7+Math.random()*9;shift=shift>.5?0:1;}
  const ws=stance.ws=(stance.ws??0)+((shift?1:-1)-(stance.ws??0))*Math.min(1,dt*.6); /* weight side, eased over ~2 s */
  const sw=Math.sin(t*.47)*.6+Math.sin(t*.23+1)*.4,sf=Math.sin(t*.31+2);
  const load=ws>0?'R':'L',free=load==='R'?'L':'R',a=Math.abs(ws);
  const P={};
  P['hip.'+load]={flex:-2,abd:-3*a,rot:0};P['hip.'+free]={flex:10*a,abd:5*a,rot:-8*a};P['knee.'+load]={flex:2};P['knee.'+free]={flex:19*a};
  P['ankle.'+load]={dorsi:1,evert:2*a};P['ankle.'+free]={dorsi:-5*a,evert:-2};
  P.spine={flex:2+bp*1.1+sf*.4,lat:-ws*3.2+sw*.5,rot:ws*2.5+sw*.6};
  const yaw=gz?gz.head.yaw*57.3:0,pitch=gz?gz.head.pitch*57.3:0;
  P.neck={flex:6-pitch*.6+bp*.3,lat:ws*2.2,rot:-yaw*.6};P.head={flex:-pitch*.4-2,lat:ws*1.6+sw*.4,rot:-yaw*.4};
  for(const s of ['L','R']){const k=s==='L'?1:-1;P['shoulder.'+s]={flex:4+sw*.6*k,abd:window.__abd??-19,rot:8};P['clavicle.'+s]={elev:bp*1.2-4,protract:2};P['elbow.'+s]={flex:(window.__el??8)+bp*.6+(s===load?2:0)};P['forearm.'+s]={pron:window.__pron??62};P['wrist.'+s]={flex:window.__wf??5,dev:window.__wd??0};}
  for(const k of (window.__only||null)?Object.keys(P):[])if(!window.__only.includes(k.split('.')[0]))delete P[k];
  anatomicalPose(H,P);
  /* lightly curled fingers (relaxed hand): each phalanx a few degrees more than the one before, thumb less. Rest-world X, sign checked on the render. */
  for(const s of ['L','R'])for(let f=1;f<=5;f++)for(let j=1;j<=3;j++){const c=(f===1?.06:.1+f*.012)*(j===1?1:j===2?1.5:1.1)*(window.__curl??1);H.setBoneEuler(`finger${f}-${j}.${s}`,c*(window.__cs??1),0,0);}
  /* pelvis: drop on the free side, shift over the support foot (root bone, rest-world radians) */
  if(!window.__only)H.setBoneEuler('root',0,ws*.05,-ws*.06);
}

return {stance,get time(){return t;}};
}
