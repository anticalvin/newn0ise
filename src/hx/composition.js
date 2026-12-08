/* HUMAN runtime: body composition over simulated time. A GAME-ORIENTED APPROXIMATION, not a validated metabolic model.
   Mass = fat + lean. Resting energy is Mifflin-St Jeor; expenditure = BMR x activity + training cost. A daily energy surplus or deficit changes stored
   energy (fat tissue ~7700 kcal/kg, lean tissue ~1800 kcal/kg) and is split by Forbes' rule: the lean share of a mass change is 10.4/(10.4+fatKg),
   so lean people lose proportionally more lean. Training adds lean mass up to a capped rate that shrinks near a natural ceiling, paid for from fat stores
   (energy conserved exactly); without training, lean mass drifts back to the identity's baseline. toMacros() maps fat % and FFMI onto MakeHuman macros. */

const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const FAT_KCAL=7700,LEAN_KCAL=1800,FORBES_C=10.4;
const REGIONAL={male:{abdomen:1,hips:.5,thighs:.4,arms:.6,chest:.7,face:.5},female:{abdomen:.6,hips:1,thighs:1,arms:.7,chest:.6,face:.5}};
/* population anchors for the macro mapping: [low, average, high] */
const FATPCT={male:[6,18,35],female:[14,28,45]},FFMI={male:[15,19,25],female:[12,15.5,21]};
const lerp3=(x,[lo,mid,hi])=>x<=mid?clamp(.5*(x-lo)/(mid-lo)):clamp(.5+.5*(x-mid)/(hi-mid));

export function createComposition({sex='male',heightM,massKg,bodyFatPct,ageYears=30,regional}={}){
  sex=sex==='female'?'female':'male';
  heightM=heightM||(sex==='male'?1.75:1.62);massKg=massKg||(sex==='male'?75:62);bodyFatPct=bodyFatPct??(sex==='male'?18:28);
  const fatKg=massKg*clamp(bodyFatPct,2,70)/100,leanKg=massKg-fatKg;
  return {sex,heightM,ageYears,fatKg,leanKg,massKg,baseLean:leanKg,days:0,regional:{...REGIONAL[sex],...(regional||{})},energyBalance:0};
}
export const bodyFatPct=c=>c.fatKg/(c.fatKg+c.leanKg)*100;
export const ffmi=c=>c.leanKg/(c.heightM*c.heightM);
export const bmr=c=>10*(c.fatKg+c.leanKg)+6.25*c.heightM*100-5*c.ageYears+(c.sex==='male'?5:-161);
export const tdee=(c,activity=1.4,training=0)=>bmr(c)*activity+training*350;
export const storedEnergy=c=>c.fatKg*FAT_KCAL+c.leanKg*LEAN_KCAL;

/* advance by days (fractional allowed), integrated one day at a time */
export function stepComposition(c,days,{intakeKcal,activity=1.4,training=0}={}){
  let left=Math.max(0,days);const ceil=FFMI[c.sex][2]*c.heightM*c.heightM;
  while(left>1e-9){const d=Math.min(1,left);left-=d;
    const intake=intakeKcal??tdee(c,activity,training),dE=(intake-tdee(c,activity,training))*d;
    c.energyBalance+=dE;
    /* Forbes partition of the mass change */
    const p=FORBES_C/(FORBES_C+c.fatKg),dM=dE/(p*LEAN_KCAL+(1-p)*FAT_KCAL);
    c.leanKg+=p*dM;c.fatKg+=(1-p)*dM;
    /* training: up to ~0.25 kg lean/week for a novice, tapering to zero at the natural ceiling; energy moved from fat to lean, conserved */
    let g=0;
    if(training>.05)g=training*.25/7*d*clamp((ceil-c.leanKg)/(ceil-c.baseLean*.9||1));
    else if(c.leanKg>c.baseLean)g=-(c.leanKg-c.baseLean)*.004*d;
    g=Math.min(g,c.fatKg*LEAN_KCAL>0?(c.fatKg-.02*(c.fatKg+c.leanKg))*FAT_KCAL/LEAN_KCAL:0);
    c.leanKg+=g;c.fatKg-=g*LEAN_KCAL/FAT_KCAL;
    const minFat=.02*(c.fatKg+c.leanKg);if(c.fatKg<minFat)c.fatKg=minFat;
    c.days+=d;}
  c.massKg=c.fatKg+c.leanKg;return c;
}

/* MakeHuman macros: weight from fat %, muscle from FFMI, plus small regional detail morphs (-1..1) */
export function toMacros(c){
  const fp=bodyFatPct(c),fi=ffmi(c),weight=lerp3(fp,FATPCT[c.sex]),muscle=lerp3(fi,FFMI[c.sex]),e=(weight-.5)*2,m=(muscle-.5)*2,r=c.regional,cl=x=>+clamp(x,-1,1).toFixed(4);
  return {weight,muscle,detail:{
    'stomach/stomach-pregnant-decr-incr':cl(Math.max(0,e)*r.abdomen*.35-Math.max(0,-e)*.1),
    'buttocks/buttocks-volume-decr-incr':cl(e*r.hips*.3),
    'armslegs/upperarm-fat-decr-incr':cl(e*r.arms*.4),
    'torso/torso-muscle-pectoral-decr-incr':cl(m*.3),
    'torso/torso-muscle-dorsi-decr-incr':cl(m*.25),
    'armslegs/upperarm-muscle-decr-incr':cl(m*.35)}};
}

/* locomotion parameters from composition and (optional) physiology state */
export function locomotionParams(c,physio){
  const fat=bodyFatPct(c),fatigue=physio?physio.fatigue:0,mus=lerp3(ffmi(c),FFMI[c.sex]);
  return {maxSpeed:+clamp(8*(1-Math.max(0,fat-15)/60)*(1-.4*fatigue)*(.85+.15*mus),1.5,9).toFixed(3),strideScale:+(c.heightM/1.75*(1-.1*fatigue)).toFixed(3)};
}

export const serializeComposition=c=>({sex:c.sex,heightM:c.heightM,ageYears:c.ageYears,fatKg:+c.fatKg.toFixed(3),leanKg:+c.leanKg.toFixed(3),baseLean:+c.baseLean.toFixed(3),days:+c.days.toFixed(3),regional:c.regional});
export function deserializeComposition(o){const c=createComposition({sex:o.sex,heightM:o.heightM,ageYears:o.ageYears,massKg:o.fatKg+o.leanKg,bodyFatPct:o.fatKg/(o.fatKg+o.leanKg)*100,regional:o.regional});
  c.fatKg=o.fatKg;c.leanKg=o.leanKg;c.baseLean=o.baseLean??o.leanKg;c.days=o.days||0;c.massKg=c.fatKg+c.leanKg;return c;}
