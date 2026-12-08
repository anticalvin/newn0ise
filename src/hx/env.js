/* Shared environment field for the HUMAN runtime (and, later, Core). SI units: metres, kilograms, seconds, m/s, °C. Y is up, the character faces +Z.
   One field answers every consumer the same way: hair, cloth, vegetation and dust all call sampleWind() at their own points, so a gust moves them together.
   Wind = steady base vector + a gust envelope (slow, seeded) + turbulence. Turbulence is the curl of a seeded potential built from a few plane waves, so it is
   divergence free (no sources or sinks: strands are not sucked into points) and deterministic for a given seed and time. Not a fluid solve: no obstacles,
   no character wake. Documented as a one-way field. */
import {rng} from '../hair-groom.js';

export function createEnvironment(o={}){
  const r=rng(o.seed??7),waves=[];
  /* potential A = sum of plane waves; curl(A) gives the turbulent velocity. 6 waves, wavelengths 0.6 to 4 m, periods 0.7 to 3 s */
  for(let i=0;i<6;i++){const k=[r()-.5,r()-.5,r()-.5],l=Math.hypot(...k)||1,lam=.6+r()*3.4,w=2*Math.PI/(.7+r()*2.3);
    waves.push({k:k.map(x=>x/l*2*Math.PI/lam),w,ph:r()*6.283,a:[r()-.5,r()-.5,r()-.5].map(x=>x*lam/(2*Math.PI))});}
  const env={t:0,gravity:[0,-9.81,0],wind:{dir:[1,0,0],speed:0,gust:0,turbulence:0,...(o.wind||{})},temperature:o.temperature??20,humidity:o.humidity??.5,
    rain:o.rain??0,dust:o.dust??0,surface:{friction:.8,material:'concrete',...(o.surface||{})},luminance:o.luminance??300,airDensity:1.2,
    step(dt){env.t+=dt;},
    /* gust envelope: 0..1, two incommensurate slow sines through a smooth max, so gusts arrive irregularly but deterministically */
    gustAt(t){const a=Math.sin(t*.37+1.3)*.5+.5,b=Math.sin(t*.91+.2)*.5+.5;return Math.pow(a*b,1.5);},
    sampleWind(x,y,z,t=env.t,out=[0,0,0]){
      const W=env.wind,d=W.dir,dl=Math.hypot(d[0],d[1],d[2])||1,g=1+W.gust*env.gustAt(t);
      out[0]=d[0]/dl*W.speed*g;out[1]=d[1]/dl*W.speed*g;out[2]=d[2]/dl*W.speed*g;
      if(W.turbulence>0&&W.speed>0){const s=W.turbulence*W.speed*g;let vx=0,vy=0,vz=0;
        /* curl of a·sin(k·x - wt + φ) = cos(...)·(k × a); advected with the mean wind so eddies travel downstream */
        const ax=x-out[0]*t*.5,ay=y-out[1]*t*.5,az=z-out[2]*t*.5;
        for(const wv of waves){const c=Math.cos(wv.k[0]*ax+wv.k[1]*ay+wv.k[2]*az-wv.w*t+wv.ph),k=wv.k,a=wv.a;
          vx+=c*(k[1]*a[2]-k[2]*a[1]);vy+=c*(k[2]*a[0]-k[0]*a[2]);vz+=c*(k[0]*a[1]-k[1]*a[0]);}
        out[0]+=vx*s;out[1]+=vy*s;out[2]+=vz*s;}
      return out;},
    /* water: rain intensity 0..1 (or submersion below waterLevel); dust: airborne dust 0..1 scaled by wind */
    waterAt(x,y,z){return Math.max(env.rain,o.waterLevel!=null&&y<o.waterLevel?1:0);},
    dustAt(){return Math.min(1,env.dust*(.3+.7*Math.min(1,env.wind.speed/8)));},
    surfaceAt(){return env.surface;},
    /* evaporation factor relative to 20 °C, 50 % humidity, still air: rises with temperature and wind, falls with humidity */
    evaporation(){return Math.max(.05,Math.pow(1.07,env.temperature-20)*(1+env.wind.speed*.15)*(1.5-env.humidity));},
    sample(x=0,y=1,z=0){return {gravity:env.gravity,wind:env.sampleWind(x,y,z),temperature:env.temperature,water:env.waterAt(x,y,z),dust:env.dustAt(),luminance:env.luminance,evaporation:env.evaporation(),surface:env.surface};},
    toJSON(){return {gravity:env.gravity,wind:env.wind,temperature:env.temperature,humidity:env.humidity,rain:env.rain,dust:env.dust,surface:env.surface,luminance:env.luminance,seed:o.seed??7};}
  };
  return env;
}
