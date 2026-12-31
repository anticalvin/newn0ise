// Cosmetic occupancy only, separate from money, NPC or ownership state.
// Noon is the boundary: one evening and its following dawn retain a seed.
const PERIOD=1021;
const mod=(v,n)=>((v%n)+n)%n;
export const validNight=v=>Number.isSafeInteger(v)&&v>=0?mod(v,PERIOD):0;
export const NIGHT_OCCUPANCY={value:0};
export class WindowNightClock{
  constructor(seed=0,hour=null){this.seed=validNight(seed);this.hour=Number.isFinite(hour)?mod(hour,24):null;}
  observe(hour,{scrub=false,rest=false}={}){
    if(!Number.isFinite(hour))return this.seed;const h=mod(hour,24),before=this.hour;this.hour=h;
    if(before===null||scrub)return this.seed;
    let elapsed=mod(h-before,24);if(rest&&elapsed<.000001)elapsed=24;
    // Normal playback is a small forward step; backwards manual edits do
    // not masquerade as a whole night. Explicit sleep may cross a full day.
    if(!rest&&elapsed>18)return this.seed;
    const nextNoon=mod(12-before,24)||24;
    if(elapsed>=nextNoon-1e-8)this.seed=mod(this.seed+1,PERIOD);
    return this.seed;
  }
}
// Keep old saves' first night exact. Integer-range arithmetic stays well
// inside highp float precision and avoids time-varying noise.
export function nightRoll(base,key,seed,channel=0){
  seed=validNight(seed);if(!seed)return base;
  const a=mod(Math.floor(base*PERIOD)+Math.floor(key)+17,PERIOD),b=mod(a*263+seed*137+channel*41,PERIOD);
  return mod(b*b*13+b*71+19+seed*29,PERIOD)/PERIOD;
}
export const NIGHT_OCCUPANCY_GLSL=`
uniform float uNightEpoch;
float n0NightRoll(float legacy,float key,float channel){
  if(uNightEpoch<.5)return legacy;
  float a=mod(floor(legacy*1021.)+floor(key)+17.,1021.),b=mod(a*263.+uNightEpoch*137.+channel*41.,1021.);
  return mod(b*b*13.+b*71.+19.+uNightEpoch*29.,1021.)/1021.;
}
`;
