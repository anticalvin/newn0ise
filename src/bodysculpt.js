/* Body customization for the Character editor (Body tab). Every control is one of the rig's own shape targets (H.S.detail), so saved looks, GLB export, Core and
   garments keep working. Limb controls are per side (id@L / id@R, built in human.js from the sided targets) with a Link switch, so a left arm can be bigger than
   the right. Regions, per-gender presets, a randomiser, an "extreme range" switch and a live measurement readout (chest, waist, hips from the mesh itself).
   Breast controls are the MakeHuman breast targets (size and firmness are macro blends). The Anatomy region holds the pelvis and genital targets; its unclothed view is an explicit
   switch, off by default, adults only (see isNude in human.js). */
import {bodyProfile} from './garment.js';
import {isShaper,shSided,SHAPERS} from './shapers.js';
import {ageYears} from './human.js';

const t=(g,n)=>`${g}/${n}-decr-incr`;
/* [label, unified detail id, sided?, short hint]. Order inside a region is the order shown. */
export const REGIONS={
  Torso:[['Shoulder and rib width',t('torso','torso-scale-horiz')],['Chest depth',t('torso','torso-scale-depth')],['Torso length',t('torso','torso-scale-vert')],['V-taper',t('torso','torso-vshape')],['Pectorals',t('torso','torso-muscle-pectoral')],['Lats',t('torso','torso-muscle-dorsi')],['Shift forward',t('torso','torso-trans-backward-forward')],['Shift up',t('torso','torso-trans-down-up')]],
  'Waist and hips':[['Waist height','hip/hip-waist-down-up'],['Hip width',t('hip','hip-scale-horiz')],['Hip depth',t('hip','hip-scale-depth')],['Pelvis length',t('hip','hip-scale-vert')],['Pelvis forward',t('hip','hip-trans-backward-forward')],['Pelvis up',t('hip','hip-trans-down-up')],['Belly','stomach/stomach-pregnant-decr-incr'],['Belly tone','stomach/stomach-tone-decr-incr'],['Abs definition','sh/abs'],['Love handles','sh/love-handles',1],['Lower belly','sh/lower-belly'],['Navel in or out','stomach/stomach-navel-in-out'],['Navel height','stomach/stomach-navel-down-up'],['Glutes','buttocks/buttocks-volume-decr-incr']],
  'Chest and bust':[['Bust size','breast/breast-size-decr-incr'],['Firmness','breast/breast-firmness-decr-incr'],['Bust height','breast/breast-trans-down-up'],['Bust spread','breast/breast-dist-decr-incr'],['Bust point','breast/breast-point-decr-incr'],['Upper to lower fullness','breast/breast-volume-vert-down-up'],['Nipple size','breast/nipple-size-decr-incr'],['Nipple point','breast/nipple-point-decr-incr'],['Upper chest','sh/upper-chest',1],['Collarbones','sh/collarbone',1],['Pectorals',t('torso','torso-muscle-pectoral')],['Chest depth',t('torso','torso-scale-depth')]],
  Anatomy:[['Pelvic tone','pelvis/pelvis-tone-decr-incr'],['Length','genitals/penis-length-decr-incr'],['Girth','genitals/penis-circ-decr-incr'],['Testicles','genitals/penis-testicles-decr-incr'],['Bulge','pelvis/bulge-decr-incr']],
  Shoulders:[['Trapezius','sh/trapezius',1],['Deltoid cap','sh/deltoid',1],['Shoulder muscle','armslegs/upperarm-shoulder-muscle-decr-incr',1],['Shoulder and rib width',t('torso','torso-scale-horiz')],['V-taper',t('torso','torso-vshape')]],
  Glutes:[['Glute volume','buttocks/buttocks-volume-decr-incr'],['Glute lift','sh/glute-lift',1],['Glute width','sh/glute-width',1],['Glute projection','sh/glute-projection',1]],
  Neck:[["Adam's apple",'sh/adams-apple'],['Neck width',t('neck','neck-scale-horiz')],['Neck length',t('neck','neck-scale-vert')],['Neck depth',t('neck','neck-scale-depth')],['Back of neck',t('neck','neck-back-scale-depth')],['Double chin',t('neck','neck-double')],['Neck up',t('neck','neck-trans-down-up')],['Neck forward',t('neck','neck-trans-backward-forward')]],
  Arms:[['Upper arm fat','armslegs/upperarm-fat-decr-incr',1],['Upper arm muscle','armslegs/upperarm-muscle-decr-incr',1],['Shoulder muscle','armslegs/upperarm-shoulder-muscle-decr-incr',1],['Upper arm length','armslegs/upperarm-scale-vert-decr-incr',1],['Upper arm width','armslegs/upperarm-scale-horiz-decr-incr',1],['Upper arm depth','armslegs/upperarm-scale-depth-decr-incr',1],
    ['Forearm fat','armslegs/lowerarm-fat-decr-incr',1],['Forearm muscle','armslegs/lowerarm-muscle-decr-incr',1],['Forearm length','armslegs/lowerarm-scale-vert-decr-incr',1],['Forearm width','armslegs/lowerarm-scale-horiz-decr-incr',1],['Forearm depth','armslegs/lowerarm-scale-depth-decr-incr',1],['Forearm thickness','sh/forearm-girth',1],['Deltoid cap','sh/deltoid',1],['Biceps peak','sh/biceps',1],['Triceps','sh/triceps',1]],
  Hands:[['Hand size','armslegs/hand-scale-decr-incr',1],['Finger length','armslegs/hand-fingers-length-decr-incr',1],['Finger thickness','armslegs/hand-fingers-diameter-decr-incr',1],['Finger spread','armslegs/hand-fingers-distance-decr-incr',1],['Hand in or out','armslegs/hand-trans-in-out',1],['Wrist thickness','sh/wrist-girth',1]],
  Legs:[['Thigh fat','armslegs/upperleg-fat-decr-incr',1],['Thigh muscle','armslegs/upperleg-muscle-decr-incr',1],['Thigh length','armslegs/upperleg-scale-vert-decr-incr',1],['Thigh width','armslegs/upperleg-scale-horiz-decr-incr',1],['Thigh depth','armslegs/upperleg-scale-depth-decr-incr',1],
    ['Calf fat','armslegs/lowerleg-fat-decr-incr',1],['Calf muscle','armslegs/lowerleg-muscle-decr-incr',1],['Calf width','armslegs/lowerleg-scale-horiz-decr-incr',1],['Calf depth','armslegs/lowerleg-scale-depth-decr-incr',1],['Knock knees or bow legs','armslegs/leg-valgus-decr-incr',1],
    ['Front thigh','sh/quads',1],['Back thigh','sh/hamstrings',1],['Inner thigh','sh/inner-thigh',1],['Outer thigh','sh/outer-thigh',1],['Knee size','sh/knee-size',1],['Calf bulge','sh/calf-bulge',1],['Upper leg height (both)','armslegs/upperlegs-height-decr-incr'],['Lower leg height (both)','armslegs/lowerlegs-height-decr-incr']],
  Feet:[['Foot size','armslegs/foot-scale-decr-incr',1],['Foot in or out','armslegs/foot-trans-in-out',1],['Foot forward or back','armslegs/foot-trans-backward-forward',1],['Ankle thickness','sh/ankle-girth',1]]
};
const BODY_GROUPS=/^(torso|hip|stomach|buttocks|neck|armslegs|breast|pelvis|genitals|sh)\//;
/* regions in the order that matters for each base body */
export const ORDER={male:['Torso','Chest and bust','Shoulders','Arms','Waist and hips','Glutes','Legs','Neck','Hands','Feet','Anatomy'],female:['Waist and hips','Chest and bust','Glutes','Legs','Torso','Shoulders','Arms','Neck','Hands','Feet','Anatomy']};

const T=t;
/* Presets: macros (weight, muscle, proportions 0..1) and detail values (sided ones go to both sides). Tuned by eye on the two base bodies. */
export const PRESETS={
  male:{
    Lean:{m:{weight:.28,muscle:.42,prop:.58},d:{[T('torso','torso-vshape')]:.15}},
    Athletic:{m:{weight:.42,muscle:.7,prop:.6},d:{[T('torso','torso-vshape')]:.5,[T('torso','torso-muscle-pectoral')]:.4,[T('torso','torso-muscle-dorsi')]:.4,[T('torso','torso-scale-horiz')]:.25,'armslegs/upperarm-muscle-decr-incr':.4,'armslegs/upperleg-muscle-decr-incr':.3}},
    Bodybuilder:{m:{weight:.55,muscle:1,prop:.6},d:{[T('torso','torso-vshape')]:.9,[T('torso','torso-muscle-pectoral')]:.9,[T('torso','torso-muscle-dorsi')]:.85,[T('torso','torso-scale-horiz')]:.5,[T('neck','neck-scale-horiz')]:.55,'armslegs/upperarm-muscle-decr-incr':.9,'armslegs/upperarm-shoulder-muscle-decr-incr':.8,'armslegs/lowerarm-muscle-decr-incr':.6,'armslegs/upperleg-muscle-decr-incr':.8,'armslegs/lowerleg-muscle-decr-incr':.6}},
    Stocky:{m:{weight:.72,muscle:.6,prop:.4},d:{[T('torso','torso-scale-horiz')]:.3,[T('torso','torso-scale-depth')]:.3,[T('neck','neck-scale-horiz')]:.4,'stomach/stomach-pregnant-decr-incr':.25}},
    Heavy:{m:{weight:.97,muscle:.45,prop:.4},d:{'stomach/stomach-pregnant-decr-incr':.55,[T('neck','neck-double')]:.3,'armslegs/upperarm-fat-decr-incr':.4}},
    'Tall and slim':{m:{weight:.2,muscle:.3,prop:.85},d:{[T('torso','torso-scale-vert')]:.3,'armslegs/upperlegs-height-decr-incr':.5,'armslegs/lowerlegs-height-decr-incr':.4,[T('neck','neck-scale-vert')]:.3}}
  },
  female:{
    Slim:{m:{weight:.25,muscle:.35,prop:.65},d:{}},
    Athletic:{m:{weight:.4,muscle:.65,prop:.6},d:{[T('torso','torso-scale-horiz')]:.2,'armslegs/upperarm-muscle-decr-incr':.35,'armslegs/upperleg-muscle-decr-incr':.4,'buttocks/buttocks-volume-decr-incr':.25}},
    Hourglass:{m:{weight:.5,muscle:.4,prop:.7},d:{[T('hip','hip-scale-horiz')]:.55,'buttocks/buttocks-volume-decr-incr':.5,'stomach/stomach-pregnant-decr-incr':-.25,[T('torso','torso-vshape')]:-.15}},
    Pear:{m:{weight:.55,muscle:.35,prop:.55},d:{[T('hip','hip-scale-horiz')]:.85,'buttocks/buttocks-volume-decr-incr':.7,'armslegs/upperleg-fat-decr-incr':.5,[T('torso','torso-scale-horiz')]:-.3}},
    Apple:{m:{weight:.62,muscle:.35,prop:.5},d:{'stomach/stomach-pregnant-decr-incr':.6,[T('torso','torso-scale-depth')]:.3,[T('hip','hip-scale-horiz')]:-.2,'armslegs/upperleg-fat-decr-incr':-.2}},
    Plus:{m:{weight:.97,muscle:.35,prop:.5},d:{[T('hip','hip-scale-horiz')]:.5,'stomach/stomach-pregnant-decr-incr':.3,'armslegs/upperarm-fat-decr-incr':.5,'armslegs/upperleg-fat-decr-incr':.5,[T('neck','neck-double')]:.2}}
  }
};

const perim=(a,b)=>Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)));
export function measureBody(THREE,H){
  const prof=bodyProfile(THREE,H),st=H.measure.stature||1.7,at=y=>{const q=prof.at(y);return perim(q.a,q.b)*100;};
  let waist=1e9,wy=0,hip=0,hy=0;
  for(let y=st*.58;y<=st*.7;y+=.01){const v=at(y);if(v<waist){waist=v;wy=y;}}
  for(let y=st*.46;y<=st*.57;y+=.01){const v=at(y);if(v>hip){hip=v;hy=y;}}
  const chest=prof.chestPerim()*100,sh=2*prof.at(prof.jointY).a*100;
  return {height:st*100,chest,waist,hip,whr:waist/hip,shoulder:sh};
}

export function createBodySculpt({H,THREE,slider,head,chips,el,touch,save,bump,toast,rerender}){
  const st={region:null,link:true,ext:localStorage.getItem('n0.bodyext')==='1',meas:null,pending:0};
  const base=()=>H.S.base==='female'?'female':'male';
  const ids=()=>[...H.man.detail.filter(d=>BODY_GROUPS.test(d.id)&&!d.hidden).map(d=>d.id),...SHAPERS.map(x=>'sh/'+x.id)];
  const sidedOf=id=>shSided(id)||H.man.detail.some(d=>d.id===id+'@L');
  /* looks saved with the old unified Arms / Legs sliders keep their look: the value moves onto both sides */
  function migrate(){let n=0;for(const id of Object.keys(H.S.detail)){if(id.includes('@')||!BODY_GROUPS.test(id)||!sidedOf(id))continue;const v=H.S.detail[id];if(v){H.S.detail[id+'@L']=(H.S.detail[id+'@L']||0)+v;H.S.detail[id+'@R']=(H.S.detail[id+'@R']||0)+v;}delete H.S.detail[id];n++;}return n;}
  const sided=(id,v)=>{if(sidedOf(id)){H.S.detail[id+'@L']=v;H.S.detail[id+'@R']=v;}else H.S.detail[id]=v;};
  const resetBody=()=>{for(const id of Object.keys(H.S.detail))if(BODY_GROUPS.test(id))delete H.S.detail[id];};
  const bi=id=>{if(isShaper(id))return true;const d=H.man.detail.find(x=>x.id===id)||H.man.detail.find(x=>x.id===id+'@L');return d&&d.bi;};
  function commit(after){H.apply().then(()=>{save();bump();after&&after();scheduleMeasure();});}
  function applyPreset(name){const P=PRESETS[base()][name];if(!P)return;touch();resetBody();Object.assign(H.S,{weight:P.m.weight,muscle:P.m.muscle,prop:P.m.prop});for(const [id,v] of Object.entries(P.d))sided(id,v);commit(()=>rerender());}
  function randomise(){touch();const r=()=>Math.random();resetBody();const m=base()==='male';H.S.weight=.25+r()*.6;H.S.muscle=m?.3+r()*.6:.25+r()*.5;H.S.prop=.35+r()*.45;
    const pool=ids().filter(id=>!/trans|navel|valgus|hand-trans|foot-trans|^genitals|bulge|nipple/.test(id)&&!id.includes('@'));
    for(let i=0;i<14;i++){const id=pool[Math.floor(r()*pool.length)];sided(id,(bi(id)?r()*2-1:r())*.6);}
    commit(()=>rerender());}
  /* measurements are computed from the mesh after the last shape change (about 20 ms), never while a drag is in flight */
  function scheduleMeasure(){clearTimeout(st.pending);st.pending=setTimeout(()=>{try{st.meas=measureBody(THREE,H);}catch(e){st.meas=null;}draw();},350);}
  let box=null;
  function draw(){if(!box||!box.isConnected||!st.meas)return;const m=st.meas;box.textContent=`Height ${m.height.toFixed(0)} cm   Chest ${m.chest.toFixed(0)} cm   Waist ${m.waist.toFixed(0)} cm   Hips ${m.hip.toFixed(0)} cm   Waist to hip ${m.whr.toFixed(2)}   Shoulders ${m.shoulder.toFixed(0)} cm`;}
  function sliderFor(p,label,id,isSided){const mx=st.ext?1.6:1,b=bi(id);
    if(!isSided){slider(p,label,()=>H.S.detail[id]||0,v=>{H.S.detail[id]=v;},b?-mx:0,mx,null,{def:0,after:scheduleMeasure});return;}
    if(st.link){slider(p,label,()=>H.S.detail[id+'@L']||0,v=>{H.S.detail[id+'@L']=v;H.S.detail[id+'@R']=v;},b?-mx:0,mx,null,{def:0,after:scheduleMeasure});return;}
    for(const s of ['L','R'])slider(p,label+(s==='L'?' (left)':' (right)'),()=>H.S.detail[id+'@'+s]||0,v=>{H.S.detail[id+'@'+s]=v;},b?-mx:0,mx,null,{def:0,after:scheduleMeasure});}
  function panel(p){
    if(migrate())H.apply().then(()=>{save();bump();});
    const order=ORDER[base()];if(!st.region||!order.includes(st.region))st.region=order[0];
    head(p,'Body shape');
    chips(p,'Preset',Object.keys(PRESETS[base()]),()=>'',n=>applyPreset(n));
    const row=el('div','row sw');row.append(el('span','',''));const w=el('div','chips');
    for(const [l,f,tip] of [['Randomise body',randomise,'A new random build within a believable range'],['Reset body',()=>{touch();resetBody();H.S.weight=.5;H.S.muscle=.5;H.S.prop=.5;commit(()=>rerender());},'Back to the base body']]){const b=el('button','chip',l);b.type='button';b.title=tip;b.addEventListener('click',f);w.appendChild(b);}row.appendChild(w);p.appendChild(row);
    st.meas&&true;box=el('p','note','Measuring…');p.appendChild(box);if(st.meas)draw();else scheduleMeasure();
    head(p,'Customize');
    chips(p,'Region',order,()=>st.region,n=>{st.region=n;rerender();});
    const reg=REGIONS[st.region];
    if(st.region==='Anatomy'){const adult=ageYears(H.S.age)>=18;
      if(!adult)p.appendChild(el('p','note','The unclothed view is only available for characters aged 18 or older.'));
      else chips(p,'Unclothed view',['Off','On'],()=>H.S.nude?'On':'Off',n=>{touch();H.S.nude=n==='On';H.apply().then(()=>H.outfit()).then(()=>{save();bump();rerender();});});}
    if(reg.some(r=>r[2])){chips(p,'Left and right',['Linked','Separate'],()=>st.link?'Linked':'Separate',n=>{st.link=n==='Linked';rerender();});}
    for(const [label,id,s] of reg)if((st.region!=='Anatomy'||!/^genitals|bulge/.test(id)||H.isNude(H.S))&&(isShaper(id)||H.man.detail.some(d=>d.id===id||d.id===id+'@L')))sliderFor(p,label,id,!!s);
    chips(p,'Range',['Normal','Extreme'],()=>st.ext?'Extreme':'Normal',n=>{st.ext=n==='Extreme';localStorage.setItem('n0.bodyext',st.ext?'1':'0');rerender();});
    if(st.ext)p.appendChild(el('p','note','Extreme goes to 160 percent of the shape range. Very large values can stretch clothes and fold the mesh.'));
    p.appendChild(el('p','note','Double-click a label to reset it. Values are saved with the look. Bust size and firmness blend the female breast targets, so they do nothing on a fully male body.'));
  }
  return {panel,commit,measure:()=>measureBody(THREE,H),applyPreset,randomise,resetBody,REGIONS,PRESETS,state:st,migrate,scheduleMeasure};
}
