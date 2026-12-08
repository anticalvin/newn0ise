/* HUMAN runtime: lightweight physiological state. A deterministic, bounded GAME MODEL, not a medical or physiological simulation.
   Movement sets a metabolic demand; exertion lags behind it (rise tau ~8 s, recovery tau ~25 s, slower when fatigued); sustained high exertion
   builds fatigue, which recovers slowly at rest. Heart rate, breathing, sweating and posture are read from exertion and fatigue.
   Reference speeds: walk 1.4 m/s, run 3.5 m/s, sprint 6+ m/s. Units: seconds, m/s, degrees C. */

const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;

/* metabolic demand 0..1 for a speed (fitted so walk ~.25, run ~.65, sprint ~1) plus carried load (0..1 of body mass) */
export const demand=(speed=0,load=0)=>{const v=Math.max(0,speed);return clamp(.1738*v+.0034*v*v+load*.3*(v>0?1:.3));};

export function createPhysiology(seed=1){
  return {seed,t:0,exertion:0,fatigue:0,demand:0,heartRate:62,breathRate:12,breathPhase:((seed*2654435761>>>0)%1000)/1000*Math.PI*2,breath:0,breathDepth:.35,sweatRate:0,tension:.2,slump:0};
}

/* advance by dt seconds; large dt (time acceleration) is split into <=0.5 s substeps so the result does not depend on the frame rate */
export function stepPhysiology(s,dt,{speed=0,load=0,temperature=20}={}){
  if(!(dt>0))return s;
  const n=Math.min(200000,Math.ceil(dt/.5)),h=dt/n,d=demand(speed,load),heat=clamp(1+(temperature-20)/20,.3,2);
  s.demand=d;
  for(let i=0;i<n;i++){
    const target=clamp(d*(1+.4*s.fatigue)),tau=target>s.exertion?8:25*(1+s.fatigue);
    s.exertion+= (target-s.exertion)*(1-Math.exp(-h/tau));
    /* fatigue: builds above ~55 % exertion (full in ~4 min at max), recovers over ~30 min at rest */
    if(s.exertion>.55)s.fatigue+=(s.exertion-.55)*h/240;else s.fatigue-=h/1800*(1-s.exertion);
    s.fatigue=clamp(s.fatigue);
    /* sweating starts above ~30 % exertion, scaled by heat, and lags by ~60 s */
    const sw=clamp(Math.max(0,(s.exertion-.3)/.7)*heat);s.sweatRate+=(sw-s.sweatRate)*(1-Math.exp(-h/60));
    s.breathRate=12+30*s.exertion;
    s.breathPhase=(s.breathPhase+2*Math.PI*s.breathRate/60*h)%(Math.PI*2);
  }
  s.t+=dt;s.sweatRate=clamp(s.sweatRate);
  s.heartRate=Math.min(195,62+118*s.exertion+10*s.fatigue);
  s.breathDepth=.35+.65*s.exertion;
  s.breath=(.5-.5*Math.cos(s.breathPhase))*s.breathDepth;
  s.tension=.2+.6*s.exertion;
  s.slump=clamp(.7*s.fatigue*(1-.5*s.exertion));
  return s;
}

export const serializePhysiology=s=>({exertion:+s.exertion.toFixed(4),fatigue:+s.fatigue.toFixed(4),sweatRate:+s.sweatRate.toFixed(4)});
export function deserializePhysiology(o={},seed=1){const s=createPhysiology(seed);for(const k of ['exertion','fatigue','sweatRate'])if(isFinite(o[k]))s[k]=clamp(o[k]);return stepPhysiology(s,1e-6);}
