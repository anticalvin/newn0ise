/* Procedural body shapers: local, surface-snapped sculpts for the parts the morph data has no target for (bust, collarbones, trapezius, deltoids, biceps, triceps,
   forearm / wrist / thigh / knee / calf / ankle girth, quads, hamstrings, inner and outer thigh, glute lift / width / projection, love handles, lower belly, abs, Adam's apple).
   Each shaper is a landmark on the skeleton (average of a bone's head vertices) plus an offset; a push shaper casts a ray from there to find the real skin surface and pushes
   skin along a direction with a smooth falloff; a radial shaper scales the limb's cross-section around its axis. Applied to the composed shape BEFORE the skeleton is rebuilt, so
   bones, skinning, garments and hair fit the result. Values are stored in H.S.detail as 'sh/<id>' (or '@L' / '@R' for sided), -1..1 (to 1.6 in extreme range).
   Units are decimetres (the rig's own). Tuned by eye on both bodies; they are sculpting aids, not anatomy-accurate muscle models. */
const V=(a,b,c)=>[a,b,c];
/* lm: bone (trailing '.' = per side). off: landmark offset (x mirrored per side). ray: direction to find the skin from the landmark. dir: push direction. r: radius. push, scale: dm at value 1.
   radial: [fromBone,toBone]: scale the cross-section around the axis between them. */
export const SHAPERS=[
  /* bust: five different handles, so the shapes differ rather than just growing */
  {id:'bust-size',reach:1.1,tail:1,label:'Bust size',group:'Bust',lm:'breast.',ray:V(0,0,1),dir:V(0,0,1),r:1.3,push:.85,scale:.6,sided:1},
  {id:'bust-projection',reach:1.1,tail:1,label:'Bust projection',group:'Bust',lm:'breast.',ray:V(0,0,1),dir:V(0,0,1),r:.85,push:.65,sided:1},
  {id:'bust-height',reach:1.1,tail:1,label:'Bust height',group:'Bust',lm:'breast.',ray:V(0,0,1),dir:V(0,1,0),r:1.35,push:.5,sided:1},
  {id:'bust-spread',reach:1.1,tail:1,label:'Bust spread',group:'Bust',lm:'breast.',ray:V(0,0,1),dir:V(1,0,0),mx:1,r:1.25,push:.45,sided:1},
  {id:'bust-top',reach:1.1,tail:1,label:'Upper fullness',group:'Bust',lm:'breast.',off:V(0,.55,0),ray:V(0,0,1),dir:V(0,0,1),r:.85,push:.5,scale:.3,sided:1},
  {id:'bust-bottom',reach:1.1,tail:1,label:'Lower fullness',group:'Bust',lm:'breast.',off:V(0,-.55,0),ray:V(0,0,1),dir:V(0,0,1),r:.85,push:.5,scale:.3,sided:1},
  /* chest, shoulders, arms */
  {id:'upper-chest',reach:1.3,tail:1,label:'Upper chest',group:'Chest',lm:'breast.',off:V(0,1,0),ray:V(0,0,1),dir:V(0,0,1),r:1.1,push:.4,sided:1},
  {id:'collarbone',reach:0.9,lmf:.5,label:'Collarbones',group:'Chest',lm:'clavicle.',ray:V(0,0,1),dir:V(0,0,1),r:.6,push:.22,sided:1},
  {id:'trapezius',reach:1.1,lmf:.75,label:'Trapezius',group:'Shoulders',lm:'clavicle.',off:V(0,.15,-.15),ray:V(0,1,0),dir:V(0,1,0),r:1.05,push:.5,sided:1},
  {id:'deltoid',reach:1.3,label:'Deltoid cap',group:'Shoulders',lm:'upperarm01.',ray:V(0,1,0),dir:V(.55,.85,0),mx:1,r:1,push:.5,sided:1},
  {id:'biceps',reach:1.1,lmf:.45,label:'Biceps peak',group:'Arms',lm:'upperarm02.',ray:V(0,0,1),dir:V(0,0,1),r:.85,push:.5,sided:1},
  {id:'triceps',reach:1.1,lmf:.45,label:'Triceps',group:'Arms',lm:'upperarm02.',ray:V(0,0,-1),dir:V(0,0,-1),r:.85,push:.5,sided:1},
  {id:'forearm-girth',label:'Forearm thickness',group:'Arms',radial:['lowerarm01.','wrist.'],lm:'lowerarm01.',r:1,scale:.32,sided:1,along:.3},
  {id:'wrist-girth',label:'Wrist thickness',group:'Hands',radial:['lowerarm02.','wrist.'],lm:'wrist.',r:.5,scale:.4,sided:1},
  /* torso, waist, hips */
  {id:'abs',reach:2.2,label:'Abs definition',group:'Waist and hips',lm:'spine03',lmf:.6,ray:V(0,0,1),dir:V(0,0,1),r:.5,push:.14,centers:[V(.33,.9,0),V(-.33,.9,0),V(.33,.2,0),V(-.33,.2,0),V(.33,-.5,0),V(-.33,-.5,0)]},
  {id:'love-handles',reach:1.1,label:'Love handles',group:'Waist and hips',lm:'spine04',lmf:.5,off:V(1.3,0,0),ray:V(1,0,0),dir:V(1,0,0),mx:1,r:1,push:.35,sided:1},
  {id:'lower-belly',reach:2.2,label:'Lower belly',group:'Waist and hips',lm:'spine04',lmf:.15,off:V(0,0,0),ray:V(0,0,1),dir:V(0,0,1),r:1.05,push:.4},
  /* glutes and legs */
  {id:'glute-lift',reach:1.7,label:'Glute lift',group:'Glutes',lm:'upperleg01.',off:V(-.1,-.65,-.2),ray:V(0,0,-1),dir:V(0,1,0),r:1.4,push:.5,sided:1},
  {id:'glute-width',reach:1.7,label:'Glute width',group:'Glutes',lm:'upperleg01.',off:V(-.1,-.65,-.2),ray:V(0,0,-1),dir:V(1,0,0),mx:1,r:1.4,push:.35,sided:1},
  {id:'glute-projection',reach:1.7,label:'Glute projection',group:'Glutes',lm:'upperleg01.',off:V(-.1,-.65,-.2),ray:V(0,0,-1),dir:V(0,0,-1),r:1.5,push:.4,scale:.2,sided:1},
  {id:'quads',reach:1.7,label:'Front thigh',group:'Legs',lm:'upperleg02.',lmf:.3,ray:V(0,0,1),dir:V(0,0,1),r:1.5,push:.35,sided:1},
  {id:'hamstrings',reach:1.7,label:'Back thigh',group:'Legs',lm:'upperleg02.',lmf:.3,ray:V(0,0,-1),dir:V(0,0,-1),r:1.5,push:.35,sided:1},
  {id:'inner-thigh',reach:1.1,label:'Inner thigh',group:'Legs',lm:'upperleg02.',lmf:.3,off:V(-.2,0,0),ray:V(-1,0,0),dir:V(-1,0,0),mx:1,r:1.3,push:.35,sided:1},
  {id:'outer-thigh',reach:1.3,label:'Outer thigh',group:'Legs',lm:'upperleg02.',lmf:.25,off:V(.2,0,0),ray:V(1,0,0),dir:V(1,0,0),mx:1,r:1.4,push:.35,sided:1},
  {id:'knee-size',label:'Knee size',group:'Legs',radial:['upperleg02.','lowerleg01.'],lm:'lowerleg01.',r:.8,scale:.35,sided:1},
  {id:'calf-bulge',reach:1.3,label:'Calf bulge',group:'Legs',lm:'lowerleg01.',lmf:.3,ray:V(0,0,-1),dir:V(0,0,-1),r:1,push:.4,sided:1},
  {id:'ankle-girth',label:'Ankle thickness',group:'Feet',radial:['lowerleg02.','foot.'],lm:'foot.',r:.55,scale:.4,sided:1},
  /* neck */
  {id:'adams-apple',reach:0.9,label:"Adam's apple",group:'Neck',lm:'neck02',lmf:.35,ray:V(0,0,1),dir:V(0,0,1),r:.4,push:.2}
];
export const SH_BY_ID=Object.fromEntries(SHAPERS.map(s=>[s.id,s]));
export const shId=id=>id.startsWith('sh/')?SH_BY_ID[id.slice(3)]:null;
export const isShaper=id=>!!shId(id);
export const shSided=id=>{const s=shId(id);return !!(s&&s.sided);};
const sm=t=>{const u=1-t*t;return u>0?u*u:0;};

/* apply every non-zero shaper to P (decimetres, Float32Array xyz). ctx: {avg(list), bones (man.bones), boneIdx (Map), nvBody}. Returns the number applied. */
export function applyShapers(P,detail,ctx){
  const {avg,bones,boneIdx,nvBody}=ctx;let n=0;const lmCache=new Map();
  const lmAt=(name,tail)=>{const key=name+(tail?'>':'');if(lmCache.has(key))return lmCache.get(key);const i=boneIdx.get(name);const v=i==null?null:avg(tail?bones[i].t:bones[i].h);lmCache.set(key,v);return v;};
  const surface=(c,ray,cr,reach)=>{let best=-1e9;const rl=Math.hypot(...ray)||1,rx=ray[0]/rl,ry=ray[1]/rl,rz=ray[2]/rl;
    for(let i=0;i<nvBody;i++){const dx=P[i*3]-c[0],dy=P[i*3+1]-c[1],dz=P[i*3+2]-c[2],t=dx*rx+dy*ry+dz*rz;if(t<-.3||t>reach)continue;const px=dx-rx*t,py=dy-ry*t,pz=dz-rz*t;if(px*px+py*py+pz*pz>cr*cr)continue;if(t>best)best=t;}
    return best===-1e9?null:[c[0]+rx*best,c[1]+ry*best,c[2]+rz*best];};
  for(const s of SHAPERS){
    const sides=s.sided?['L','R']:[''];
    for(const sd of sides){
      const key='sh/'+s.id+(sd?'@'+sd:''),val=detail[key];if(!val)continue;
      const lmn=s.lm.endsWith('.')?s.lm+sd:s.lm;let L=lmAt(lmn,s.tail);if(!L)continue;if(s.lmf!=null){const T=lmAt(lmn,1);if(T)L=[L[0]+(T[0]-L[0])*s.lmf,L[1]+(T[1]-L[1])*s.lmf,L[2]+(T[2]-L[2])*s.lmf];}
      /* x sign of this side: positive for the side whose bones have positive x */
      const sx=sd?(Math.sign((lmAt('clavicle.'+sd)||[0])[0])||(sd==='L'?1:-1)):1;
      const off=s.off||[0,0,0];
      const apply=(co)=>{const c=[L[0]+co[0]*(s.mx||sd?sx:1),L[1]+co[1],L[2]+co[2]];
        if(s.radial){const A=lmAt(s.radial[0].endsWith('.')?s.radial[0]+sd:s.radial[0]),B=lmAt(s.radial[1].endsWith('.')?s.radial[1]+sd:s.radial[1]);if(!A||!B)return;
          const ax=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],al=Math.hypot(...ax)||1;ax[0]/=al;ax[1]/=al;ax[2]/=al;
          const cc=s.along!=null?[A[0]+(B[0]-A[0])*s.along,A[1]+(B[1]-A[1])*s.along,A[2]+(B[2]-A[2])*s.along]:c;
          for(let i=0;i<nvBody;i++){const dx=P[i*3]-cc[0],dy=P[i*3+1]-cc[1],dz=P[i*3+2]-cc[2],t=Math.hypot(dx,dy,dz)/s.r;if(t>=1)continue;const f=sm(t)*val*s.scale,a=dx*ax[0]+dy*ax[1]+dz*ax[2];
            P[i*3]+=(dx-ax[0]*a)*f;P[i*3+1]+=(dy-ax[1]*a)*f;P[i*3+2]+=(dz-ax[2]*a)*f;}
          return;}
        const ray=[s.ray[0]*(s.mx||sd?sx:1),s.ray[1],s.ray[2]],dir=[s.dir[0]*(s.mx||sd?sx:1),s.dir[1],s.dir[2]],dl=Math.hypot(...dir)||1;
        const sf=surface(c,ray,.45,s.reach||3);if(!sf)return;const rl=Math.hypot(...ray)||1;const ctr=[sf[0]-ray[0]/rl*.15,sf[1]-ray[1]/rl*.15,sf[2]-ray[2]/rl*.15];
        for(let i=0;i<nvBody;i++){const dx=P[i*3]-ctr[0],dy=P[i*3+1]-ctr[1],dz=P[i*3+2]-ctr[2],t=Math.hypot(dx,dy,dz)/s.r;if(t>=1)continue;const f=sm(t)*val;
          if(s.push){const k=f*s.push/dl;P[i*3]+=dir[0]*k;P[i*3+1]+=dir[1]*k;P[i*3+2]+=dir[2]*k;}
          if(s.scale){const k=f*s.scale;P[i*3]+=dx*k*.5;P[i*3+1]+=dy*k*.5;P[i*3+2]+=dz*k*.25;}}};
      if(s.centers)for(const co of s.centers)apply([off[0]+co[0],off[1]+co[1],off[2]+co[2]]);else apply(off);
      n++;
    }
  }
  return n;
}
