/* Gaze, blinking and pupil behaviour (game-oriented model, deterministic per seed; not a clinical oculomotor model).
   - Saccades: when the gaze error exceeds ~1.5 deg the eyes jump with a minimum-jerk profile whose duration follows the main sequence (21 + 2.2 * amplitude ms).
     Below that they pursue smoothly. During fixation, seeded micro-saccades (0.1 to 0.5 deg) every 0.4 to 1.4 s.
   - Eye, head and torso share the gaze: eyes take up to ~15 deg comfortably, the head (slower spring) takes the rest up to its range, the torso yaws beyond ~60 deg.
   - Vergence: each eye aims at the target from its own position, so a near target converges the eyes.
   - Blinks: spontaneous, ~15 per minute at rest, more with exertion, extra blink with large saccades; ~60 ms close, 20 ms closed, 100 ms open.
   - Upper lid follows vertical gaze. Pupil diameter: Moon and Spencer (1944), D = 4.9 - 3 tanh(0.4 log10 L) mm, constriction faster (0.15 s) than dilation (1.2 s), small exertion dilation.
   Angles in radians. yaw + = toward the character's left (+X), pitch + = up. headFwd is the body's forward reference (head yaw 0). */

const D=Math.PI/180;
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ang=(d)=>[Math.atan2(d[0],d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2]))];
export const mainSequenceMs=ampDeg=>21+2.2*ampDeg;
export const moonSpencer=L=>4.9-3*Math.tanh(.4*Math.log10(Math.max(1e-4,L)));
const minJerk=s=>s<=0?0:s>=1?1:s*s*s*(10-15*s+6*s*s);

export function createGaze(seed=1){const r=rng(seed*9973+17);
  const g={r,t:0,gaze:[0,0],sacc:null,micro:[0,0],nextMicro:.4+r(),nextBlink:2+r()*3,blink:0,blinkT:-1,blinks:0,head:[0,0],headV:[0,0],torso:0,torsoV:0,pupil:4,log:[],out:null};
  return g;}

/* opt: {target, eyeL, eyeR, headFwd=[0,0,1], luminance=100, exertion=0} */
export function stepGaze(g,dt,opt={}){
  dt=Math.min(Math.max(dt,0),.1);g.t+=dt;const r=g.r,ex=clamp(opt.exertion||0,0,1);
  const eL=opt.eyeL||[.032,1.6,.08],eR=opt.eyeR||[-.032,1.6,.08],mid=[(eL[0]+eR[0])/2,(eL[1]+eR[1])/2,(eL[2]+eR[2])/2],T=opt.target||[mid[0],mid[1],mid[2]+2];
  const hf=opt.headFwd||[0,0,1],[fy]=ang(hf);
  const rel=p=>{const d=[T[0]-p[0],T[1]-p[1],T[2]-p[2]];const a=ang(d);return [a[0]-fy,a[1]];};
  const want=rel(mid);
  /* fixational micro-saccades */
  if(g.t>=g.nextMicro){const a=(.1+r()*.4)*D,th=r()*Math.PI*2;g.micro=[Math.cos(th)*a,Math.sin(th)*a];g.nextMicro=g.t+.4+r();}
  const des=[want[0]+g.micro[0],want[1]+g.micro[1]];
  /* saccade or pursuit */
  if(g.sacc){g.sacc.t+=dt;const s=minJerk(g.sacc.t/g.sacc.dur);g.gaze=[g.sacc.from[0]+(g.sacc.to[0]-g.sacc.from[0])*s,g.sacc.from[1]+(g.sacc.to[1]-g.sacc.from[1])*s];if(g.sacc.t>=g.sacc.dur)g.sacc=null;}
  else{const ey=des[0]-g.gaze[0],ep=des[1]-g.gaze[1],e=Math.hypot(ey,ep);
    if(e>1.5*D){const amp=e/D,dur=mainSequenceMs(amp)/1000;g.sacc={from:g.gaze.slice(),to:des.slice(),t:0,dur,amp};g.log.push({t:g.t,amp,dur});if(g.log.length>64)g.log.shift();
      if(amp>25&&r()<.6&&g.blinkT<0)startBlink(g);}
    else{const k=Math.min(1,dt*10);g.gaze[0]+=ey*k;g.gaze[1]+=ep*k;}}
  /* torso, then head, take the part of the gaze the eyes should not hold */
  const spring=(x,v,target,w)=>{const a=w*w*(target-x)-2*w*v;v+=a*dt;x+=v*dt;return [x,v];};
  const tTarget=Math.abs(want[0])>60*D?want[0]-Math.sign(want[0])*60*D:0;[g.torso,g.torsoV]=spring(g.torso,g.torsoV,tTarget,2.5);
  const yawAfterTorso=g.gaze[0]-g.torso,hy=Math.abs(yawAfterTorso)>12*D?clamp(yawAfterTorso-Math.sign(yawAfterTorso)*8*D,-70*D,70*D):0,hp=Math.abs(g.gaze[1])>10*D?clamp(g.gaze[1]-Math.sign(g.gaze[1])*6*D,-45*D,40*D):0;
  {let x,v;[x,v]=spring(g.head[0],g.headV[0],hy,6);g.head[0]=x;g.headV[0]=v;[x,v]=spring(g.head[1],g.headV[1],hp,6);g.head[1]=x;g.headV[1]=v;}
  /* eyes in head: shared gaze minus head and torso, plus per-eye vergence */
  const vL=rel(eL),vR=rel(eR),eye=v=>[clamp(g.gaze[0]+(v[0]-want[0])-g.head[0]-g.torso,-40*D,40*D),clamp(g.gaze[1]+(v[1]-want[1])-g.head[1],-30*D,30*D)];
  const L=eye(vL),R=eye(vR);
  /* blinks */
  if(g.blinkT<0&&g.t>=g.nextBlink)startBlink(g);
  if(g.blinkT>=0){g.blinkT+=dt;const t=g.blinkT;g.blink=t<.06?t/.06:t<.08?1:t<.18?1-(t-.08)/.1:0;if(t>=.18){g.blinkT=-1;g.blink=0;const mean=60/(15*(1+ex*.8));g.nextBlink=g.t+Math.max(.8,-Math.log(1-r()*.98)*mean);}}
  const pitch=(L[1]+R[1])/2,lid=clamp(-pitch/(30*D),-1,1)*.35;
  /* pupil */
  const target=clamp(moonSpencer(opt.luminance??100)+ex*.6,2,8),tau=target<g.pupil?.15:1.2;g.pupil+=(target-g.pupil)*(1-Math.exp(-dt/tau));
  g.out={eyeL:{yaw:L[0],pitch:L[1]},eyeR:{yaw:R[0],pitch:R[1]},head:{yaw:g.head[0],pitch:g.head[1]},torso:{yaw:g.torso},blink:g.blink,lid,pupilMm:g.pupil,saccading:!!g.sacc,vergence:L[0]-R[0]};
  return g.out;
}
function startBlink(g){g.blinkT=0;g.blinks++;}
