import {addSeparates,separate,takeApart} from './separates.js';
import {ANAT,fingerCurl,fingerSpread}  from './hx/poses.js';
import {anatomicalPose} from './hx/joints.js';
if(typeof window!=='undefined')window.__ANAT=ANAT; /* dev handle: the pose sheet tool tries variants without a rebuild */
/* Human runtime: a properly modelled, rigged person built from the MakeHuman core assets (CC0; see THIRD_PARTY.md and docs/CHARACTER_AUDIT.md).
   The data pack (tools/pack-human.mjs) holds the base mesh, 163-bone skeleton, skin weights and ~560 morph targets as sparse deltas.
   This file is our own code: it blends targets, rebuilds the skeleton to follow the new body, skins the mesh, and derives garments and hair
   from the body so nothing intersects. Shape is baked into the geometry; the face expressions stay real glTF morph targets. */
import {applyShapers} from './shapers.js';
import {identityBase} from './identity.js';
import {createJewel} from './jewel.js';
import {createChains} from './chain.js';
import {createExtras,EXTRAS} from './extras.js';
/* kept on the mesh but out of its copies: copying an object turns its userData into text, and a picture in there was packed as a PNG every time somebody put on a body */
const hide=(o,k,value)=>(Object.defineProperty(o,k,{value,configurable:true,writable:true,enumerable:false}),value);
import {ART,artCanvasOf} from './art.js';
import {printTexture,PRINTS} from './prints.js';
import {migrateWardrobe,defaultOutfit,WARDROBE_V} from './hx/wardrobe-migrate.js';
import {applyHand} from './hx/hands.js';
import {createHairGen,isGroom,isBeard,specFor,BEARD_BY_ID,faceDensityAt} from './hairgen.js';
import {lineOf} from './hx/hairline.js';
import {createSkinLayers,imgInk,PLACEMENTS} from './skinlayers.js';
import {growBody,fuzzMaterial,armFrames} from './bodyhair.js';
import {limbWeights,inkFrame,inkAtlas,inkApply,armFrame,armChart,inkSlot} from './ink.js';
import {BLOCKS,pictureLight,patchCloth,clothUniforms,uvMillimetres,uvUpright,CLOTH_PATTERNS} from './clothshade.js';
import {skinDetailTex,skinZones,skinUniforms,patchSkinShader,patchEyeShader,paintEye,IRIS_R,EYE_LOOKS,corneaMaterial,tearMaps,TILE_M,PORE_SPACING_MM} from './portrait.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DEFAULT={living:true,hairLive:{on:true,intensity:1,stiffness:.46,wind:.12},base:'male',gender:1,stature:171,statureUser:false,age:.5,muscle:.5,weight:.5,height:.5,prop:.5,race:{african:1/3,asian:1/3,caucasian:1/3},detail:{},expr:{},nude:false,anat:1,asym:1,ident:null,identK:1,skin:'#c98f6a',skinTex:'auto',tone:1,eye:'#4a3020',
  iris:1,pupil:.36,eyeX:{},parts:{},hair:{style:'short01',color:'#3b2417'},beard:{style:'none',color:'#3b2417'},skinFit:0,skinx:{pigment:.5,lips:.45,veins:.3,blush:.2},tattoos:[],held:null,piercings:[],chains:[],extras:[],wet:0,brows:{style:'eyebrow001',color:'#3b2417'},lashes:true,suit:{style:'none',color:'#ffffff'},top:{style:'cut_tee_crew',color:'#ffffff'},bottom:{style:'mindfront_male_trousers_1',color:'#ffffff'},
  shoes:{style:'none',color:'#f2efe8'},mat:{},decal:null,head:{style:'none',color:'#1a1a1a'},glasses:{style:'none',color:'#111111'},neck:{style:'none',color:'#c2410c'},gloves:{style:'none',color:'#ffffff'},outer:{style:'none',color:'#334155'},pose:'Normal',seed:1};
/* procedural options (cut from the body) plus the packed CC0 library (see assets/human/library.json) */
export const STYLE={top:['none','tank','tube','croptank','tee','crop','polo','3/4','long','sweater'],bottom:['none','hotpants','bike','shorts','bermuda','capri','ankle','trousers','highwaist'],outer:['none','vest','cropjacket','bomber','jacket','hoodie'],glasses:['none','sunglasses','round','visor']};
export const TOP_DEFAULTS={tank:{sleeve:1.75,hem:1,neck:5.3},tube:{sleeve:1.3,hem:1.2,neck:4.85},croptank:{sleeve:1.75,hem:2.7,neck:5.3},tee:{sleeve:2.75,hem:1,neck:5.75},crop:{sleeve:2.75,hem:2.7,neck:5.75},polo:{sleeve:2.5,hem:.9,neck:6.05},'3/4':{sleeve:3.5,hem:1,neck:5.75},long:{sleeve:4.15,hem:1,neck:5.75},sweater:{sleeve:4.15,hem:.65,neck:6.1}},
  BOTTOM_DEFAULTS={hotpants:{hem:-1.45,rise:1.4},bike:{hem:-2.0,rise:1.4},shorts:{hem:-2.5,rise:1.4},bermuda:{hem:-4.6,rise:1.4},capri:{hem:-5.8,rise:1.4},ankle:{hem:-6.5,rise:1.4},trousers:{hem:-7.1,rise:1.4},highwaist:{hem:-7.1,rise:2.05}},
  /* outerwear is cut like a top but sits further off the skin, so it layers over a top or a full outfit */
  OUTER_DEFAULTS={vest:{sleeve:1.75,hem:.85,neck:5.2},cropjacket:{sleeve:4.15,hem:2.3,neck:5.55},bomber:{sleeve:4.15,hem:1.3,neck:5.9},jacket:{sleeve:4.15,hem:.7,neck:5.6},hoodie:{sleeve:4.15,hem:.55,neck:6.25}};
export const STATURE={male:171,female:159,presets:{male:183,female:165}};
const ageW=a=>{const w={baby:0,child:0,young:0,old:0};if(a<.1875){w.baby=1-a/.1875;w.child=a/.1875;}else if(a<.5){w.child=1-(a-.1875)/.3125;w.young=(a-.1875)/.3125;}else{w.young=1-(a-.5)/.5;w.old=(a-.5)/.5;}return w;};
const triW=v=>{const mn=v<.5?1-2*v:0,mx=v>.5?2*v-1:0;return {min:mn,average:1-mn-mx,max:mx};};
export const ageFromYears=y=>y<11?Math.max(0,(y-1)/10*.1875):y<25?.1875+(y-11)/14*.3125:.5+Math.min(1,(y-25)/65)*.5;
export const ageYears=a=>a<.1875?1+a/.1875*10:a<.5?11+(a-.1875)/.3125*14:25+(a-.5)/.5*65;

/* pose presets: bone name -> [x,y,z] radians. The rig rests in an A pose with identity bone axes, so a rotation about Z lifts an arm sideways and about X swings a limb forward. */
const R=(o)=>o;
const mir=(o)=>{const r={};for(const [k,v] of Object.entries(o)){r[k]=v;if(/\.L$/.test(k)){const e=o[k.replace(/\.L$/,'.R')];if(!e)r[k.replace(/\.L$/,'.R')]=[v[0],-v[1],-v[2]];}}return r;};
export const POSES={
  'A-pose':{},
  'T-pose':mir({'upperarm01.L':[0,0,.9],'lowerarm01.L':[0,0,0]}),
  'Wave':{'upperarm01.L':[.0,0,-.3],'lowerarm01.L':[-.2,0,0],'upperarm01.R':[-.2,0,-1.9],'lowerarm01.R':[-.9,0,0],'wrist.R':[0,0,.3]},
  'Walk':{'upperleg01.L':[-.5,0,0],'upperleg01.R':[.45,0,0],'lowerleg01.L':[.1,0,0],'lowerleg01.R':[.7,0,0],'upperarm01.L':[.5,0,-.35],'upperarm01.R':[-.5,0,.35],'lowerarm01.L':[-.4,0,0],'lowerarm01.R':[-.15,0,0],'spine02':[.04,.1,0]},
  'Run':{'upperleg01.L':[-1.0,0,0],'upperleg01.R':[.7,0,0],'lowerleg01.L':[.35,0,0],'lowerleg01.R':[1.6,0,0],'upperarm01.L':[.9,0,-.3],'upperarm01.R':[-.9,0,.3],'lowerarm01.L':[-1.4,0,0],'lowerarm01.R':[-1.2,0,0],'spine03':[.2,.15,0],'spine05':[0,-.1,0]},
  'Hero':mir({'upperarm01.L':[.1,0,.2],'lowerarm01.L':[-.3,0,0],'upperleg01.L':[-.05,0,-.3],'spine02':[-.08,0,0],'neck01':[-.08,0,0]}),
  'Sit':{'upperleg01.L':[-1.55,0,-.08],'upperleg01.R':[-1.55,0,.08],'lowerleg01.L':[1.5,0,0],'lowerleg01.R':[1.5,0,0],'upperarm01.L':[-.5,0,-.3],'upperarm01.R':[-.5,0,.3],'lowerarm01.L':[-1.1,0,0],'lowerarm01.R':[-1.1,0,0],'spine05':[-.15,0,0]}
};
Object.assign(POSES,{
  'Power':mir({'upperleg01.L':[0,0,.3],'lowerleg01.L':[0,0,0],'upperarm01.L':[.1,0,-.05],'lowerarm01.L':[-.7,0,0],'spine03':[-.06,0,0],'neck01':[.05,0,0]}),
  'Cheer':mir({'upperarm01.L':[0,0,2.2],'lowerarm01.L':[0,0,0],'upperleg01.L':[0,0,-.12],'spine03':[-.08,0,0]}),
  'Flex':mir({'upperarm01.L':[0,0,.95],'lowerarm01.L':[0,0,2.4],'upperleg01.L':[0,0,-.18],'spine03':[-.05,0,0]}),
  'Catwalk':{'upperleg01.L':[-.45,0,.12],'upperleg01.R':[.35,0,-.12],'lowerleg01.R':[.35,0,0],'upperarm01.L':[.35,0,-.25],'upperarm01.R':[-.3,0,.3],'lowerarm01.L':[-.3,0,0],'lowerarm01.R':[-.3,0,0],'root':[0,.12,0],'spine03':[0,-.14,0],'neck01':[0,.06,0]},
  'Hips':mir({'upperarm01.L':[0,0,.12],'lowerarm01.L':[.25,0,-1.5],'upperleg01.L':[0,0,.1],'spine03':[-.05,0,0],'neck01':[-.05,0,0]}),
  'Sassy':{'upperarm01.L':[0,0,.12],'lowerarm01.L':[.25,0,-1.5],'upperarm01.R':[-.15,0,-1.0],'lowerarm01.R':[-.5,0,0],'upperleg01.L':[0,0,.12],'upperleg01.R':[-.25,0,0],'lowerleg01.R':[.3,0,0],'root':[0,0,.1],'spine03':[0,0,-.12],'neck01':[0,0,.1]},
  'Fighter':mir({'upperarm01.L':[0,-1.2,-.15],'lowerarm01.L':[0,-1.5,0],'upperleg01.L':[-.5,0,.15],'lowerleg01.L':[.5,0,0],'spine03':[.12,.3,0]}),
  'Dance':{'upperarm01.L':[0,0,1.6],'lowerarm01.L':[-.4,0,.4],'upperarm01.R':[-.3,0,-.5],'lowerarm01.R':[-.9,0,0],'upperleg01.L':[-.1,0,-.3],'upperleg01.R':[.1,0,.12],'lowerleg01.R':[.5,0,0],'root':[0,0,.1],'spine03':[0,0,-.18],'neck01':[0,0,.12]},
  'Pockets':mir({'upperarm01.L':[.0,0,-.16],'lowerarm01.L':[-.25,0,0],'spine03':[.05,0,0],'neck01':[.08,0,0],'upperleg01.R':[-.12,0,.02]}),
  'Lean':{'root':[0,0,.1],'spine03':[0,0,-.14],'upperleg01.L':[0,0,-.1],'upperleg01.R':[-.5,0,.1],'lowerleg01.R':[.6,0,0],'upperarm01.L':[0,0,-.25],'upperarm01.R':[-.5,0,-.2],'lowerarm01.R':[-1.4,0,0],'neck01':[0,0,.08]}
});
/* more poses: same convention as above, [x,y,z] radians in rest-world axes. mir() mirrors a left-side entry onto the right. */
Object.assign(POSES,{
  'Kneel':{'upperleg01.L':[-1.5,0,-.05],'lowerleg01.L':[1.5,0,0],'upperleg01.R':[.1,0,.05],'lowerleg01.R':[1.95,0,0],'upperarm01.L':[-.55,0,-.2],'lowerarm01.L':[-.9,0,0],'upperarm01.R':[-.1,0,.25],'lowerarm01.R':[-.5,0,0],'spine03':[.12,0,0],'neck01':[-.1,0,0]},
  'Crouch':{'upperleg01.L':[-1.75,0,-.25],'upperleg01.R':[-1.75,0,.25],'lowerleg01.L':[2.15,0,0],'lowerleg01.R':[2.15,0,0],'upperarm01.L':[-.8,0,-.25],'upperarm01.R':[-.8,0,.25],'lowerarm01.L':[-.7,0,0],'lowerarm01.R':[-.7,0,0],'spine03':[.4,0,0],'neck01':[-.3,0,0]},
  'Sneak':{'upperleg01.L':[-.85,0,-.1],'upperleg01.R':[-.5,0,.1],'lowerleg01.L':[1.1,0,0],'lowerleg01.R':[1.0,0,0],'upperarm01.L':[-.7,0,-.15],'upperarm01.R':[-.6,0,.15],'lowerarm01.L':[-1.2,0,0],'lowerarm01.R':[-1.4,0,0],'spine03':[.35,.1,0],'neck01':[-.25,0,0]},
  'Sprint':{'upperleg01.L':[-1.25,0,0],'upperleg01.R':[.9,0,0],'lowerleg01.L':[.4,0,0],'lowerleg01.R':[1.9,0,0],'upperarm01.L':[1.1,0,-.25],'upperarm01.R':[-1.2,0,.25],'lowerarm01.L':[-1.5,0,0],'lowerarm01.R':[-1.3,0,0],'spine03':[.42,.12,0],'neck01':[-.3,0,0]},
  'Jump':{'upperleg01.L':[-.8,0,-.12],'upperleg01.R':[-.6,0,.12],'lowerleg01.L':[1.3,0,0],'lowerleg01.R':[1.4,0,0],'upperarm01.L':[-.2,0,1.75],'upperarm01.R':[-.15,0,-1.75],'lowerarm01.L':[-.3,0,0],'lowerarm01.R':[-.3,0,0],'spine03':[-.1,0,0],'neck01':[-.1,0,0]},
  'Kick':{'upperleg01.R':[-1.5,0,.05],'lowerleg01.R':[.15,0,0],'upperleg01.L':[.1,0,-.05],'upperarm01.L':[-.1,0,.75],'upperarm01.R':[.0,0,-.85],'lowerarm01.L':[-.3,0,0],'lowerarm01.R':[-.3,0,0],'spine03':[-.25,0,.12]},
  'Punch':{'upperarm01.R':[-1.5,.05,-.1],'lowerarm01.R':[-.1,0,0],'upperarm01.L':[-.8,.0,-.1],'lowerarm01.L':[-2.0,0,0],'upperleg01.L':[-.35,0,-.12],'upperleg01.R':[.35,0,.12],'lowerleg01.L':[.35,0,0],'spine03':[.1,-.4,0]},
  'Lunge':{'upperleg01.L':[-1.2,0,-.1],'lowerleg01.L':[1.25,0,0],'upperleg01.R':[.55,0,.1],'lowerleg01.R':[.35,0,0],'upperarm01.L':[-.25,0,-.2],'upperarm01.R':[.2,0,.2],'lowerarm01.L':[-.5,0,0],'lowerarm01.R':[-.5,0,0],'spine03':[.08,0,0]},
  'Bow':{'spine02':[.55,0,0],'spine03':[.3,0,0],'neck01':[.2,0,0],'upperarm01.L':[.1,0,-.1],'upperarm01.R':[.1,0,.1],'lowerarm01.L':[-.2,0,0],'lowerarm01.R':[-.2,0,0]},
  'Salute':{'upperarm01.R':[-.4,0,-1.5],'lowerarm01.R':[-2.1,0,0],'wrist.R':[0,0,.15],'upperarm01.L':[.05,0,-.2],'lowerarm01.L':[-.2,0,0],'neck01':[-.03,0,0]},
  'Point':{'upperarm01.R':[-1.5,0,.9],'lowerarm01.R':[0,0,0],'upperarm01.L':[.05,0,-.2],'lowerarm01.L':[-.3,0,0],'spine03':[0,-.12,0],'neck01':[0,-.1,0]},
  'Arms crossed':mir({'upperarm01.L':[-.4,0,-.2],'lowerarm01.L':[-1.7,-1.9,0],'spine03':[.04,0,0],'neck01':[.04,0,0]}),
  'Thinker':{'upperleg01.L':[-1.55,0,-.08],'upperleg01.R':[-1.55,0,.08],'lowerleg01.L':[1.5,0,0],'lowerleg01.R':[1.5,0,0],'upperarm01.L':[-.5,0,-.2],'lowerarm01.L':[-1.1,0,0],'upperarm01.R':[-.95,.15,.05],'lowerarm01.R':[-2.4,0,0],'spine05':[.3,0,0],'neck01':[.25,.0,0]},
  'Hands up':mir({'upperarm01.L':[-.1,0,1.0],'lowerarm01.L':[0,0,1.55],'neck01':[-.05,0,0]}),
  'Reach':{'upperarm01.R':[-.3,0,-2.6],'lowerarm01.R':[0,0,0],'upperarm01.L':[0,0,-.2],'lowerarm01.L':[-.2,0,0],'spine03':[0,0,-.18],'neck01':[0,0,-.1],'upperleg01.L':[0,0,-.06]},
  'Stretch':mir({'upperarm01.L':[-.2,0,2.3],'lowerarm01.L':[0,0,0],'spine03':[-.25,0,0],'neck01':[-.2,0,0]}),
  'Shrug':mir({'upperarm01.L':[0,0,-.1],'lowerarm01.L':[-.9,0,.4],'wrist.L':[0,0,.3],'clavicle.L':[0,0,.25],'neck01':[0,0,0]}),
  'Tree':{'upperleg01.R':[-.5,.0,.95],'lowerleg01.R':[2.15,0,0],'upperarm01.L':[0,0,2.5],'upperarm01.R':[0,0,-2.5],'lowerarm01.L':[0,0,-.4],'lowerarm01.R':[0,0,.4],'spine03':[-.02,0,0]},
  'Cross-legged':{'upperleg01.L':[-1.1,0,.8],'upperleg01.R':[-1.1,0,-.8],'lowerleg01.L':[2.0,0,0],'lowerleg01.R':[2.0,0,0],'upperarm01.L':[-.5,0,-.35],'upperarm01.R':[-.5,0,.35],'lowerarm01.L':[-.8,0,0],'lowerarm01.R':[-.8,0,0],'spine03':[.1,0,0]},
  'Superhero':{'upperleg01.L':[0,0,-.25],'upperleg01.R':[0,0,.25],'upperarm01.L':[-.1,0,.45],'upperarm01.R':[-.1,0,-.45],'lowerarm01.L':[-1.3,0,0],'lowerarm01.R':[-1.3,0,0],'spine03':[-.12,0,0],'neck01':[-.12,0,0]}
});
for(const k of Object.keys(ANAT))POSES[k]={}; /* anatomical poses (src/hx/poses.js) are listed with the rest; pose() applies their joint data */
export const EXPRESSIONS={Neutral:{},Smile:{'mouth-corner-puller':1,'mouth-elevation':.4},Frown:{'mouth-depression':.8,'eyebrows-left-down':.7,'eyebrows-right-down':.7},Surprise:{'eyebrows-left-up':1,'eyebrows-right-up':1,'mouth-open':.8,'eye-left-opened-up':.8,'eye-right-opened-up':.8},Blink:{'eye-left-closure':1,'eye-right-closure':1},Smirk:{'mouth-corner-puller':.0,'mouth-elevation':.6,'eyebrows-left-up':.7},Worried:{'eyebrows-left-inner-up':1,'eyebrows-right-inner-up':1,'mouth-depression':.4},Kiss:{'mouth-pursing':1}};

/* Unclothed view: an explicit switch, off by default, and only for adult characters (18 or older); below that it is always off whatever the saved state says. */
/* Natural anatomy layer: a default set of anatomical landmarks (collarbones, trapezius slope, deltoid caps, ribcage taper, biceps/triceps, quads, hamstrings, calves, slim knees and ankles, glute shape,
   Adam's apple) added UNDER the user's sliders. Strength follows sex, muscle and leanness, so a lean athletic body shows bone and muscle where a heavy or soft one does not. S.anat scales it (0 = off,
   which is what saved characters from before this layer get, so they keep their exact shape). Pure function of the state: deterministic, no storage. */
export function anatomyBase(S){
  const k=(S.anat==null?0:S.anat)*1.5;if(!(k>0))return null;
  const m=clamp(S.gender,0,1),f=1-m,mus=clamp((S.muscle-.5)*2,-1,1),mp=Math.max(0,mus),lean=clamp((.66-S.weight)*2.4,0,1),adult=clamp((ageYears(S.age)-12)/8,0,1);
  const o={},both=(id,v)=>{if(!v)return;o['sh/'+id+'@L']=v*k*adult;o['sh/'+id+'@R']=v*k*adult;},one=(id,v)=>{if(v)o['sh/'+id]=v*k*adult;};
  both('collarbone',.22+.4*lean);both('trapezius',.12+.3*mp+.12*m);both('deltoid',m*(.2+.45*mp)+f*(.06+.2*mp));
  both('biceps',.1+.4*mp*(.6+.4*m));both('triceps',.08+.35*mp*(.6+.4*m));both('forearm-girth',.08+.25*mp);both('wrist-girth',-.18);
  both('quads',.14+.45*mp);both('hamstrings',.1+.3*mp);both('calf-bulge',.14+.35*mp);both('knee-size',-.1);both('ankle-girth',-.22);
  both('glute-lift',f*.28+m*.1);both('glute-projection',f*.22+m*.08);both('inner-thigh',f*.14);
  one('abs',lean*(m*(.28+.5*mp)+f*.16));one('upper-chest',m*(.12+.3*mp)+f*.1);one('adams-apple',m*.3);
  const t=(id,v)=>{if(v)o['torso/'+id]=v*k*adult;};t('torso-vshape-decr-incr',m*(.15+.3*mp)*(1-.6*(1-lean)));t('torso-muscle-pectoral-decr-incr',m*.35*mp+m*.05);t('torso-muscle-dorsi-decr-incr',m*.3*mp);
  return o;
}
export const isNude=S=>!!S.nude&&ageYears(S.age)>=18;
export async function createHuman(c){
  const {THREE,base='assets/human/'}=c;
  const man=await (await fetch(base+'human.json')).json();
  /* left and right versions of every limb morph (id@L, id@R): the data already has the sided targets, the unified entries just drive both. Hidden from the generic morph list. */
  for(const d of [...man.detail]){const L=d.files.filter(f=>/\/l-/.test(f[0])),R=d.files.filter(f=>/\/r-/.test(f[0]));
    if(L.length&&R.length){man.detail.push({...d,id:d.id+'@L',name:d.name+'@L',files:L,hidden:true,side:'L',of:d.id},{...d,id:d.id+'@R',name:d.name+'@R',files:R,hidden:true,side:'R',of:d.id});}}
  /* breast size and firmness are MakeHuman macro variables (many combined targets), not single targets: they get ordinary bipolar detail ids so sliders, looks, reset and saving all work the same;
     weights() turns them into the macro blend. No files of their own. */
  for(const [id,name] of [['breast/breast-size-decr-incr','size'],['breast/breast-firmness-decr-incr','firmness']])man.detail.push({id,group:'breast',name,bi:true,lo:'decr',hi:'incr',files:[],macro:true});
  /* face identity recipes use target tails ('nose-hump-decr-incr', or with @L / @R); the detail id has the group in front */
  const tailMap=new Map();for(const d of man.detail)tailMap.set(d.id.slice(d.id.indexOf('/')+1),d.id);
  const tailId=t=>tailMap.get(t)||null;
  const bin=await (await fetch(base+'human.bin')).arrayBuffer();
  const baseP=new Float32Array(bin,man.base,man.nv*3),vmap=new Uint16Array(bin,man.vmap,man.n),uv=new Float32Array(bin,man.uv,man.n*2),idx=new Uint16Array(bin,man.idx,man.nIdx),skinI=new Uint8Array(bin,man.skinI,man.n*4),skinW=new Uint8Array(bin,man.skinW,man.n*4);
  const lib=addSeparates(await (await fetch(base+'library.json')).json());
  lib.hair=lib.hair.filter(h=>h.id!=='o4saken_chinesebob01');
  const S=structuredClone(DEFAULT),SS=S;
  const cache=new Map(),inflight=new Map();
  // Avoid saturating local preview servers with simultaneous morph requests.
  const queue=[];
  let activeMorphs=0;
  async function targetBytes(url){
    if(activeMorphs>=4) await new Promise(resolve=>queue.push(resolve));
    else activeMorphs++;
    try{
      for(let attempt=0;;attempt++){
        try {
          const r=await fetch(url);
          if(!r.ok) throw Error('Morph '+url+' returned '+r.status);
          return await r.arrayBuffer();
        } catch(e){
          if(attempt===2 || !(e instanceof TypeError)) throw e;
          await new Promise(resolve=>setTimeout(resolve,150*(attempt+1)));
        }
      }
    } finally {
      if(queue.length) queue.shift()(); else activeMorphs--;
    }
  }
  const tfile=n=>base+'t/'+n.replace(/\//g,'~')+'.bin';
  async function load(n){
    if(cache.has(n))return cache.get(n);if(!man.targets[n])return null;
    if(!inflight.has(n))inflight.set(n,targetBytes(tfile(n)).then(b=>{const k=man.targets[n].k,k2=k+(k%2);const t={k,ia:new Uint16Array(b,0,k),da:new Int16Array(b,k2*2,k*3)};cache.set(n,t);return t;}).finally(()=>inflight.delete(n)));
    return inflight.get(n);
  }
  /* ---- which targets are active, and how strongly, for the current sliders ---- */
  function weights(S=SS){
    const W=new Map(),add=(n,w)=>{if(w>.002&&man.targets[n])W.set(n,(W.get(n)||0)+w);};
    const g={female:1-S.gender,male:S.gender},a=ageW(S.age),m=triW(S.muscle),w=triW(S.weight);
    for(const gk in g)for(const ak in a)for(const mk in m)for(const wk in w)add(`macrodetails/universal-${gk}-${ak}-${mk}muscle-${wk}weight`.replace('muscle-','muscle-').replace(/(min|average|max)muscle-(min|average|max)weight/,'$1muscle-$2weight'),g[gk]*a[ak]*m[mk]*w[wk]);
    const rs=Object.values(S.race).reduce((t,x)=>t+x,0)||1;
    for(const rk in S.race)for(const gk in g)for(const ak in a)add(`macrodetails/${rk}-${gk}-${ak}`,S.race[rk]/rs*g[gk]*a[ak]);
    const adult=1-a.baby-a.child;
    const hw=S.height<.5?{minheight:1-2*S.height}:{maxheight:2*S.height-1};
    for(const gk in g)for(const hk in hw)add(`macrodetails/height/${gk}-young-averagemuscle-averageweight-${hk}`,g[gk]*hw[hk]*adult);
    const pw=S.prop<.5?{uncommonproportions:1-2*S.prop}:{idealproportions:2*S.prop-1};
    for(const gk in g)for(const pk in pw)add(`macrodetails/proportions/${gk}-young-averagemuscle-averageweight-${pk}`,g[gk]*pw[pk]*adult);
    /* breast macro: female targets by age x muscle x weight x cup x firmness; average cup + average firmness is the base mesh. Scaled by the female share, so a male body is unaffected. */
    {const sz=.5+.5*Math.max(-1,Math.min(1,S.detail['breast/breast-size-decr-incr']||0)),fm=.5+.5*Math.max(-1,Math.min(1,S.detail['breast/breast-firmness-decr-incr']||0));
      if(g.female>.002&&(sz!==.5||fm!==.5)){const cw=sz<.5?{mincup:1-2*sz,averagecup:2*sz}:{maxcup:2*sz-1,averagecup:2-2*sz},fw=fm<.5?{minfirmness:1-2*fm,averagefirmness:2*fm}:{maxfirmness:2*fm-1,averagefirmness:2-2*fm};
        for(const ak of ['child','young','old'])if(a[ak])for(const mk in m)for(const wk in w)for(const ck in cw)for(const fk in fw)add(`breast/female-${ak}-${mk}muscle-${wk}weight-${ck}-${fk}`,g.female*a[ak]*m[mk]*w[wk]*cw[ck]*fw[fk]);}}
    const nude=isNude(S);
    for(const d of man.detail){const v=S.detail[d.id];if(!v)continue;if((d.group==='genitals'||d.id==='pelvis/bulge-decr-incr')&&!nude)continue; /* genital targets only act in the adult unclothed view */
      for(const [f,sg] of d.files){const k=d.bi?(sg>0?Math.max(0,v):Math.max(0,-v)):Math.max(0,v);add(f,d.group==='genitals'?k*g.male:k);}}
    /* clothed male: a modest natural front volume so tight and short garments fit over a masculine pelvis instead of pinching into a vertical cleft (unclothed view uses the explicit anatomy targets) */
    if(!nude&&g.male>0){const bd=man.detail.find(x=>x.id==='pelvis/bulge-decr-incr');if(bd)for(const [f,sg] of bd.files)if(sg>0)add(f,1.0*g.male);}
    return W;
  }
  /* ---- skeleton, mesh and skin ---- */
  const bones=man.bones.map(b=>{const o=new THREE.Bone();o.name=b.n;return o;});
  man.bones.forEach((b,i)=>{if(b.p>=0)bones[b.p].add(bones[i]);});
  const rig=new THREE.Group();rig.name='Rig';const rootBone=bones[0];rig.add(rootBone);
  const skeleton=new THREE.Skeleton(bones);
  const geo=new THREE.BufferGeometry();
  const pos=new Float32Array(man.n*3),nrm=new Float32Array(man.n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('normal',new THREE.BufferAttribute(nrm,3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(skinI),4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(new Float32Array(Array.from(skinW,x=>x/255)),4));
  geo.setIndex(new THREE.BufferAttribute(idx,1));
  const skin=new THREE.MeshPhysicalMaterial({color:S.skin,roughness:.55,sheen:.6,sheenRoughness:.5,sheenColor:new THREE.Color('#ffd9c4'),clearcoat:.06,clearcoatRoughness:.5});
  /* portrait look: scale-aware procedural skin detail + a restrained subsurface wrap. Off = the previous plain look, kept for side-by-side comparison. */
  /* Quality tiers: Low = the previous plain look; High = pores (512 px tile), scattering, parallax eyes; Cinematic = 1024 px tile (the editor adds HDRI and area lights). */
  const PL={on:true,tier:'High',scalpK:.45,tex:{},uniforms:{uLine:{value:new THREE.Vector4(0,.35,.5,1)},uPart:{value:new THREE.Vector2()},uFade:{value:new THREE.Vector3(0,1,1)},uLine2:{value:new THREE.Vector2(.15,-.28)},uCav:{value:1},uSss:{value:1},uDetail:{value:1},uTile:{value:1/TILE_M},uDepth:{value:.00042},uTexN:{value:512},uSp:{value:512/(TILE_M*1000/PORE_SPACING_MM)},uDet:{value:null},uScalp:{value:0},uScalpCol:{value:new THREE.Color('#1a120d')},...skinUniforms(THREE)},
    eye:{uEye:{value:new THREE.Vector3(48,17,1)},uPar:{value:1},uSz:{value:new THREE.Vector2(512,256)}}};patchSkinShader(THREE,skin,PL.uniforms);
  /* canonical face coordinates (skinshade.js): where each vertex sits on the base head, whatever the morphs do to it later */
  const FB=new Float32Array(man.n*3),beardMask=new THREE.BufferAttribute(new Float32Array(man.n),1);beardMask.setUsage(THREE.DynamicDrawUsage);
  {const mid=n=>{const h=man.bones.find(b=>b.n===n).h,o=[0,0,0];for(const i of h)for(let c=0;c<3;c++)o[c]+=baseP[i*3+c]/h.length;return o;},a=mid('eye.L'),b=mid('eye.R'),ip=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    for(let i=0;i<man.n;i++)for(let c=0;c<3;c++)FB[i*3+c]=(baseP[vmap[i]*3+c]-(a[c]+b[c])/2)/ip;}
  geo.setAttribute('limb',new THREE.BufferAttribute(limbWeights(bones,skinI,skinW,man.n),4));geo.setAttribute('faceBase',new THREE.BufferAttribute(FB,3));geo.setAttribute('beardMask',beardMask);
  const body=new THREE.SkinnedMesh(geo,skin);body.name='Body';body.frustumCulled=false;body.castShadow=true;body.receiveShadow=true;
  const root=new THREE.Group();root.name='Character';root.add(body,rig);body.bind(skeleton,new THREE.Matrix4());
  const BN=new Float32Array(man.nv*3);
  /* per base vertex top-4 skin influences, used to skin clothes and hair that are fitted to base vertices */
  const bsI=new Uint16Array(man.nv*4),bsW=new Float32Array(man.nv*4),bsHas=new Uint8Array(man.nv);
  for(let i=0;i<man.n;i++){const v=vmap[i];if(bsHas[v])continue;bsHas[v]=1;for(let k=0;k<4;k++){bsI[v*4+k]=skinI[i*4+k];bsW[v*4+k]=skinW[i*4+k]/255;}}
  /* The source rig only weights the 13380 body vertices, but every garment, shoe, lash and brow is fitted to vertices of the full 19158-vertex base mesh
     (helper geometry included). Without a transfer those points fell back to the root bone and stayed behind in any pose (the "left behind sleeve",
     "detached feet" and "floating lashes" faults). Helper vertices therefore take their skin from the nearest body surface vertices (inverse distance, 4 nearest). */
  const CELL=.5,bgrid=new Map(),cellAt=(a,b,c)=>((a+512)*1024+(b+512))*1024+c+512,cellKey=(x,y,z)=>cellAt(Math.floor(x/CELL),Math.floor(y/CELL),Math.floor(z/CELL));
  for(let v=0;v<man.nvBody;v++){if(!bsHas[v])continue;const k=cellKey(baseP[v*3],baseP[v*3+1],baseP[v*3+2]);let l=bgrid.get(k);if(!l)bgrid.set(k,l=[]);l.push(v);}
  /* nearest body vertices to a rest-space point (MakeHuman units), returns merged top-4 influences */
  function transferAt(x,y,z,outI,outW,o){
    const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL),cz=Math.floor(z/CELL),acc=new Map();let i0=-1,i1=-1,i2=-1,i3=-1,d0=1e9,d1=1e9,d2=1e9,d3=1e9,used=0;
    /* the four nearest, kept in order while scanning: no candidate list to build and sort (this runs for thousands of points on every load) */
    for(let r=1;r<=4&&i3<0;r++){i0=i1=i2=i3=-1;d0=d1=d2=d3=1e9;for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++){const l=bgrid.get(cellAt(cx+a,cy+b,cz+c));if(!l)continue;for(let q=0;q<l.length;q++){const v=l[q],dx=baseP[v*3]-x,dy=baseP[v*3+1]-y,dz=baseP[v*3+2]-z,d=dx*dx+dy*dy+dz*dz;
      if(d>=d3)continue;if(d<d0){d3=d2;i3=i2;d2=d1;i2=i1;d1=d0;i1=i0;d0=d;i0=v;}else if(d<d1){d3=d2;i3=i2;d2=d1;i2=i1;d1=d;i1=v;}else if(d<d2){d3=d2;i3=i2;d2=d;i2=v;}else{d3=d;i3=v;}}}}
    for(const [v,e] of [[i0,d0],[i1,d1],[i2,d2],[i3,d3]]){if(v<0)continue;const k=1/(e+.0004);used++;for(let j=0;j<4;j++){const w=bsW[v*4+j]*k;if(w>0)acc.set(bsI[v*4+j],(acc.get(bsI[v*4+j])||0)+w);}}
    const top=[...acc].sort((p,q)=>q[1]-p[1]).slice(0,4);const t=top.reduce((s,e)=>s+e[1],0)||1;
    for(let j=0;j<4;j++){const e=top[j];outI[o+j]=e?e[0]:0;outW[o+j]=e?e[1]/t:0;}
    return used;
  }
  let helperXfer=0;
  for(let v=man.nvBody;v<man.nv;v++){if(bsHas[v])continue;transferAt(baseP[v*3],baseP[v*3+1],baseP[v*3+2],bsI,bsW,v*4);bsHas[v]=2;helperXfer++;}
  const texLoader=new THREE.TextureLoader();const texCache=new Map();
  const getTex=(url)=>{if(!texCache.has(url)){const t=texLoader.load(url,()=>{try{c.onTex&&c.onTex();}catch(e){}if(/\/a\/(young|middleage|old)_/.test(url)&&SK){SK.schedule(80);if(baseTexObj===texCache.get(url))applySkin();}});t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;texCache.set(url,t);}return texCache.get(url);};
  let P=new Float32Array(baseP),yOff=0;
  const Hd=man.bones.map(()=>new THREE.Vector3());
  /* canonical rest frames and the pose, kept apart: pq holds each bone's pose rotation in rest-world axes (the convention the presets and FIRST LIGHT use),
     Lr is the local rest rotation, Rr the world rest rotation. The bone's local quaternion is Lr * (Rr^-1 * pq * Rr). */
  const Rr=man.bones.map(()=>new THREE.Quaternion()),Rinv=man.bones.map(()=>new THREE.Quaternion()),Lr=man.bones.map(()=>new THREE.Quaternion()),pq=man.bones.map(()=>new THREE.Quaternion()),Yax=man.bones.map(()=>new THREE.Vector3(0,1,0));
  const frameInfo={degenerate:[],fallbackRoll:[]};
  const vec=a=>new THREE.Vector3(a[0]*.1,(a[1]+yOff)*.1,a[2]*.1);
  function solveFrames(){
    frameInfo.degenerate.length=0;frameInfo.fallbackRoll.length=0;const mat=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),n=new THREE.Vector3(),u=new THREE.Vector3();
    man.bones.forEach((mb,i)=>{
      const tail=vec(avg(mb.t));Y.copy(tail).sub(Hd[i]);
      if(Y.length()<1e-5){frameInfo.degenerate.push(mb.n);if(mb.p>=0)Y.copy(Yax[mb.p]);else Y.set(0,1,0);}
      Y.normalize();Yax[i].copy(Y);
      if(mb.pl){const p1=vec(avg(mb.pl[0])),p2=vec(avg(mb.pl[1])),p3=vec(avg(mb.pl[2]));n.copy(p2).sub(p1).cross(u.copy(p3).sub(p1));}else n.set(0,0,0);
      X.copy(n).addScaledVector(Y,-n.dot(Y));
      if(X.length()<1e-6){frameInfo.fallbackRoll.push(mb.n);X.set(0,0,1).cross(Y);if(X.length()<1e-6)X.set(1,0,0);}
      X.normalize();Z.copy(X).cross(Y).normalize();X.copy(Y).cross(Z).normalize();
      mat.makeBasis(X,Y,Z);Rr[i].setFromRotationMatrix(mat).normalize();Rinv[i].copy(Rr[i]).invert();
    });
    man.bones.forEach((mb,i)=>{if(mb.p>=0)Lr[i].copy(Rinv[mb.p]).multiply(Rr[i]);else Lr[i].copy(Rr[i]);});
  }
  const _c=new THREE.Quaternion();
  const setBoneQ=i=>{_c.copy(Rinv[i]).multiply(pq[i]).multiply(Rr[i]);bones[i].quaternion.copy(Lr[i]).multiply(_c);};
  function applyPoseQ(){for(let i=0;i<bones.length;i++)setBoneQ(i);}
  const avg=(l)=>{let x=0,y=0,z=0;for(const i of l){x+=P[i*3];y+=P[i*3+1];z+=P[i*3+2];}const n=l.length;return [x/n,y/n,z/n];};
  /* Cavity (a cheap ambient-occlusion stand-in): concavity of the skin at two scales, from the mesh itself. Armpits, groin, neck base, finger webs, eye sockets, nostrils and mouth corners
     take a soft, warm shadow whatever the light; ridges stay clean. Recomputed on every shape change (13k vertices, a few passes). */
  let CH=null; /* neck chains (chain.js) */
  let EX=null; /* watches, rings, eyewear, caps, bags (extras.js) */const extrasSet=force=>{if(!EX)return;const off={hat:S.head&&S.head.style!=='none',eyes:S.glasses&&S.glasses.style!=='none'};EX.set((S.extras||[]).filter(e=>e&&EXTRAS[e.id]&&!off[EXTRAS[e.id].kind]),force,active.get('hat')?.m);hatCut();};
  let JW=null; /* piercings, jewellery and teeth (jewel.js), re-seated after every shape change */
  let cavNb=null,cavOff=null;const cavA=new Float32Array(man.nv),cavB=new Float32Array(man.nv),Ps=new Float32Array(man.nv*3),Pt=new Float32Array(man.nv*3);
  const cavAttr=new THREE.BufferAttribute(new Float32Array(man.n),1);cavAttr.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('skCav',cavAttr);
  const tuck=new THREE.BufferAttribute(new Float32Array(man.n),1);tuck.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('skTuck',tuck);
  function neighbours(){const nb=man.nvBody;if(!cavNb){const sets=Array.from({length:nb},()=>new Set());for(let t=0;t<man.nIdx;t+=3){const a=vmap[idx[t]],b=vmap[idx[t+1]],c=vmap[idx[t+2]];if(a>=nb||b>=nb||c>=nb)continue;sets[a].add(b).add(c);sets[b].add(a).add(c);sets[c].add(a).add(b);}
      cavOff=new Uint32Array(nb+1);let tot=0;for(let i=0;i<nb;i++){cavOff[i]=tot;tot+=sets[i].size;}cavOff[nb]=tot;cavNb=new Uint32Array(tot);let k=0;for(let i=0;i<nb;i++)for(const j of sets[i])cavNb[k++]=j;}
  }
  function computeCavity(){
    const nb=man.nvBody;
    neighbours();
    const curv=(Q,out,scale)=>{for(let i=0;i<nb;i++){const a=cavOff[i],b=cavOff[i+1],n=b-a;if(!n){out[i]=0;continue;}let mx=0,my=0,mz=0;for(let k=a;k<b;k++){const j=cavNb[k]*3;mx+=Q[j];my+=Q[j+1];mz+=Q[j+2];}
      mx=mx/n-Q[i*3];my=my/n-Q[i*3+1];mz=mz/n-Q[i*3+2];out[i]=(mx*BN[i*3]+my*BN[i*3+1]+mz*BN[i*3+2])*scale;}};
    /* fine scale on the true surface, coarse scale on a smoothed copy (finds the big folds and creases rather than pores) */
    for(let i=0;i<nb;i++){Ps[i*3]=P[i*3];Ps[i*3+1]=P[i*3+1];Ps[i*3+2]=P[i*3+2];}
    curv(P,cavA,1);
    for(let it=0;it<6;it++){for(let i=0;i<nb;i++){const a=cavOff[i],b=cavOff[i+1],n=b-a;let mx=0,my=0,mz=0;for(let k=a;k<b;k++){const j=cavNb[k]*3;mx+=Ps[j];my+=Ps[j+1];mz+=Ps[j+2];}
      Pt[i*3]=n?(Ps[i*3]+mx/n)/2:Ps[i*3];Pt[i*3+1]=n?(Ps[i*3+1]+my/n)/2:Ps[i*3+1];Pt[i*3+2]=n?(Ps[i*3+2]+mz/n)/2:Ps[i*3+2];}Ps.set(Pt.subarray(0,nb*3));}
    curv(Ps,cavB,1);
    const o=cavAttr.array;
    for(let i=0;i<man.n;i++){const v=vmap[i];if(v>=nb){o[i]=0;continue;}const c=Math.max(0,cavA[v]*2.2)+Math.max(0,cavB[v]*5);o[i]=c===c?Math.min(1,c<.05?0:c-.05):0;}
    cavAttr.needsUpdate=true;
  }
  function rebuild(){
    let mn=1e9;for(let i=0;i<man.nvBody;i++)mn=Math.min(mn,P[i*3+1]);yOff=-mn;
    for(let i=0;i<man.n;i++){const v=vmap[i]*3;pos[i*3]=P[v]*.1;pos[i*3+1]=(P[v+1]+yOff)*.1;pos[i*3+2]=P[v+2]*.1;}
    /* normals from the shared base vertices so UV seams don't show */
    BN.fill(0);
    for(let t=0;t<man.nIdx;t+=3){const a=vmap[idx[t]],b=vmap[idx[t+1]],d=vmap[idx[t+2]];
      const ax=P[b*3]-P[a*3],ay=P[b*3+1]-P[a*3+1],az=P[b*3+2]-P[a*3+2],bx=P[d*3]-P[a*3],by=P[d*3+1]-P[a*3+1],bz=P[d*3+2]-P[a*3+2];
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;for(const q of[a,b,d]){BN[q*3]+=nx;BN[q*3+1]+=ny;BN[q*3+2]+=nz;}}
    for(let i=0;i<man.nv;i++){const l=Math.hypot(BN[i*3],BN[i*3+1],BN[i*3+2])||1;BN[i*3]/=l;BN[i*3+1]/=l;BN[i*3+2]/=l;}
    for(let i=0;i<man.n;i++){const v=vmap[i]*3;nrm[i*3]=BN[v];nrm[i*3+1]=BN[v+1];nrm[i*3+2]=BN[v+2];}
    geo.attributes.position.needsUpdate=true;geo.attributes.normal.needsUpdate=true;geo.computeBoundingSphere();computeCavity();
    /* skeleton follows the new body. Canonical rest frames: Y runs head to tail, X is the normal of the bone's rotation plane (pinned source metadata),
       Z completes the right-handed frame. Local rest transforms are taken relative to the parent's world rest frame, inverse binds come from that rest
       pose in character space (root placement is neutral: the mesh and the bones share the same ground offset), then the pose goes back on. */
    bones.forEach((b,i)=>{const h=avg(man.bones[i].h);Hd[i].set(h[0]*.1,(h[1]+yOff)*.1,h[2]*.1);});
    solveFrames();
    bones.forEach((b,i)=>{const p=man.bones[i].p;b.quaternion.copy(Lr[i]);
      if(p>=0)b.position.copy(Hd[i]).sub(Hd[p]).applyQuaternion(Rinv[p]);else b.position.copy(Hd[i]);});
    /* the inverse binds must be taken with the root at its neutral placement: ground() leaves root.position.y at the previous pose's floor offset, and inverses taken with that offset skewed the skinning (mangled fingers after switching looks) */
    {const ry=root.position.y,rs=root.scale.x;root.position.y=0;root.updateMatrixWorld(true);skeleton.calculateInverses();root.position.y=ry;void rs;}
    applyPoseQ();rig.updateMatrixWorld(true);alignAttachments();
    garmentsUpdate();proxiesUpdate();eyesUpdate();JW&&JW.update();CH&&CH.set(S.chains,true);extrasSet(true);
  }
  /* ---- regions (computed once on the base shape) ---- */
  const dom=new Array(man.n);for(let i=0;i<man.n;i++){let b=0,w=-1;for(let k=0;k<4;k++)if(skinW[i*4+k]>w){w=skinW[i*4+k];b=skinI[i*4+k];}dom[i]=man.bones[b].n;}
  const by=i=>baseP[vmap[i]*3+1],bz=i=>baseP[vmap[i]*3+2];
  const isB=(i,re)=>re.test(dom[i]);
  /* regions come from smooth planes in the base shape (hems, necklines, sleeve ends), not from bone ownership, so garment edges are clean */
  const bx=i=>Math.abs(baseP[vmap[i]*3]);
  const armish=i=>isB(i,/^(clavicle|shoulder|upperarm|lowerarm|wrist|finger|metacarpal)/);
  const hairThr=i=>{const z=bz(i),x=bx(i);let t=z>.6?8.05:Math.max(7.05,8.05-(.6-z)*1.1);if(x>.8&&z>-.45)t+=.4;return t;};
  /* each region is a scalar field over the base shape (positive inside); garments are clipped exactly on the zero line, so hems and necklines are straight */
  /* top: hem height, sleeve reach (sideways) and neckline height; bottom: waist rise and hem. Defaults per style, any of them can be overridden per look (opt). */
  const TOPS=TOP_DEFAULTS,OUTS=OUTER_DEFAULTS;
  /* limited to the hip and leg columns: in the A-pose the fingertips hang at the same height as the thighs and used to be clipped into the trousers */
  const BOTS=BOTTOM_DEFAULTS;
  const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
  const garmentOpts={top:{sleeve:[1.2,4.15],hem:[.55,3.6],neck:[4.8,6.3]},bottom:{hem:[-8.2,-1.2],rise:[.4,2.2]}};garmentOpts.outer=garmentOpts.top;
  const REG={};for(const k of Object.keys(TOPS))REG[k]=true;for(const k of Object.keys(BOTS))REG[k]=true;for(const k of Object.keys(OUTS))REG['outer:'+k]=true;
  const regionFor=(slot,style,opt={})=>{
    if(slot==='top'||slot==='outer'){const p={...(slot==='outer'?OUTS:TOPS)[style]};for(const k of Object.keys(garmentOpts.top))if(opt[k]!=null)p[k]=clampN(+opt[k],...garmentOpts.top[k]);return i=>Math.min(by(i)-p.hem,p.neck-by(i),p.sleeve-bx(i));}
    const p={...BOTS[style]};for(const k of Object.keys(garmentOpts.bottom))if(opt[k]!=null)p[k]=clampN(+opt[k],...garmentOpts.bottom[k]);return i=>Math.min(p.rise-by(i),by(i)-p.hem,3.3-bx(i));};
  const gm=new Map();
  function garment(key,reg,color,off,rough=.8){
    const f=new Float32Array(man.n);for(let i=0;i<man.n;i++)f[i]=reg(i);
    const vid=new Map(),src=[]; // each garment vertex is a point on the body mesh: [a,b,t] = lerp(a,b,t)
    const V=(a,b=a,t=0)=>{const k=a+'_'+b;let r=vid.get(k);if(r===undefined){r=src.length;vid.set(k,r);src.push([a,b,t]);}return r;};
    const tri=[];
    for(let t=0;t<man.nIdx;t+=3){
      const q=[idx[t],idx[t+1],idx[t+2]],ins=q.map(v=>f[v]>=0);
      if(ins[0]&&ins[1]&&ins[2]){tri.push(V(q[0]),V(q[1]),V(q[2]));continue;}
      if(!ins[0]&&!ins[1]&&!ins[2])continue;
      const poly=[];
      for(let k=0;k<3;k++){const a=q[k],b=q[(k+1)%3],ia=ins[k],ib=ins[(k+1)%3];
        if(ia)poly.push(V(a));
        if(ia!==ib){const inn=ia?a:b,out=ia?b:a,t0=f[inn]/(f[inn]-f[out]);poly.push(V(inn,out,t0));}}
      for(let k=1;k<poly.length-1;k++)tri.push(poly[0],poly[k],poly[k+1]);
    }
    if(!tri.length)return null;
    const g=new THREE.BufferGeometry(),n=src.length,near=src.map(([a,b,t])=>t>.5?b:a);
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(src.flatMap(([a,b,t])=>[uv[a*2]+(uv[b*2]-uv[a*2])*t,uv[a*2+1]+(uv[b*2+1]-uv[a*2+1])*t])),2));
    g.setAttribute('skinIndex',new THREE.BufferAttribute(Uint16Array.from(near.flatMap(s2=>[skinI[s2*4],skinI[s2*4+1],skinI[s2*4+2],skinI[s2*4+3]])),4));
    g.setAttribute('skinWeight',new THREE.BufferAttribute(Float32Array.from(near.flatMap(s2=>[skinW[s2*4]/255,skinW[s2*4+1]/255,skinW[s2*4+2]/255,skinW[s2*4+3]/255])),4));
    g.setIndex(tri);
    const m=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({color,roughness:rough,metalness:0,side:THREE.DoubleSide}));
    m.name=key;m.frustumCulled=false;m.castShadow=true;m.bind(skeleton,new THREE.Matrix4());root.add(m);
    return {m,src,off};
  }
  function garmentsUpdate(){for(const e of gm.values()){if(!e)continue;const p=e.m.geometry.attributes.position.array,n=e.m.geometry.attributes.normal.array;
    for(let j=0;j<e.src.length;j++){const [a,b,t]=e.src[j],A=a*3,B2=b*3;let nx=0,ny=0,nz=0;for(let c=0;c<3;c++){const nv=nrm[A+c]+(nrm[B2+c]-nrm[A+c])*t;n[j*3+c]=nv;}
      for(let c=0;c<3;c++)p[j*3+c]=pos[A+c]+(pos[B2+c]-pos[A+c])*t+n[j*3+c]*e.off;}
    e.m.geometry.attributes.position.needsUpdate=true;e.m.geometry.attributes.normal.needsUpdate=true;e.m.geometry.computeBoundingSphere();}}
  const clearG=k=>{const e=gm.get(k);if(e){root.remove(e.m);e.m.geometry.dispose();e.m.material.dispose();gm.delete(k);}};
  const boneIdx=new Map(man.bones.map((b,i)=>[b.n,i]));
  JW=createJewel({THREE,root,skeleton,body,pos,nrm,cav:cavAttr.array,eyes:()=>[Hd[boneIdx.get('eye.L')],Hd[boneIdx.get('eye.R')]]});
  CH=createChains({THREE,parent:root,skeleton,bind:new THREE.Matrix4(),pos,index:()=>fullIdx,skinI,skinW,eyes:()=>[Hd[boneIdx.get('eye.L')],Hd[boneIdx.get('eye.R')]],cover:()=>['top','suit'].map(k=>slotMesh(k)).filter(m=>m&&m.isSkinnedMesh&&m.geometry.index).map(m=>m.geometry)});
  EX=createExtras({shod:()=>!!(S.shoes&&S.shoes.style!=='none'&&!/slide|sandal|flip/i.test(S.shoes.style)),THREE,parent:root,body,skeleton,bind:new THREE.Matrix4(),pos,index:()=>fullIdx,skinI,skinW,joint:n=>{const i=boneIdx.get(n);return i==null?null:Hd[i].clone();},boneName:n=>boneIdx.get(n)??0,eyes:()=>[Hd[boneIdx.get('eye.L')],Hd[boneIdx.get('eye.R')]],cover:()=>['top','suit','outer'].map(k=>slotMesh(k)).filter(m=>m&&m.isSkinnedMesh&&m.geometry.index).map(m=>m.geometry)});
  const boneByName=n=>bones[boneIdx.get(n)];
  /* ---- accessories: one group owned by the head bone, so glasses follow the skull (never the rotating eyeballs) and are always disposed ---- */
  const acc=new THREE.Group();acc.name='Accessories';boneByName('head').add(acc);
  const disposeTree=o=>o.traverse(c=>{if(c.geometry)c.geometry.dispose();if(c.material)(Array.isArray(c.material)?c.material:[c.material]).forEach(m=>m.dispose());});
  function clearAccessories(){for(const c of [...acc.children]){acc.remove(c);disposeTree(c);}acc.userData={};}
  /* ---- packed library: immutable data is cached per asset; every use gets its own mesh and geometry, so slots never share mutable state ---- */
  const dataCache=new Map();
  function proxyData(id){
    if(dataCache.has(id))return dataCache.get(id);
    const job=(async()=>{
      const part=separate(id),file=part?part.from:id;let pm=await (await fetch(base+'a/'+file+'.json')).json();if(!pm.nv)return null;
      const buf=await (await fetch(base+'a/'+file+'.bin')).arrayBuffer();
      let A={ia:new Uint16Array(buf,pm.ia,pm.nv),ib:new Uint16Array(buf,pm.ib,pm.nv),ic:new Uint16Array(buf,pm.ic,pm.nv),w:new Float32Array(buf,pm.w,pm.nv*3),off:new Float32Array(buf,pm.off,pm.nv*3),pv:new Uint16Array(buf,pm.pv,pm.n),uv:new Float32Array(buf,pm.uv,pm.n*2),idx:pm.big?new Uint32Array(buf,pm.idx,pm.tris):new Uint16Array(buf,pm.idx,pm.tris)};
      if(part)({pm,A}=takeApart(part,pm,A,baseP));
      /* skin: blend the weights of the three base vertices each point is bound to (helper vertices already carry transferred weights); anything left over takes the nearest body surface */
      const si=new Uint16Array(pm.nv*4),sw=new Float32Array(pm.nv*4);let fallback=0,helperRef=0;
      for(let k=0;k<pm.nv;k++){const acc2=new Map(),src=[[A.ia[k],A.w[k*3]],[A.ib[k],A.w[k*3+1]],[A.ic[k],A.w[k*3+2]]];
        for(const [v,wc] of src){if(v>=man.nv)continue;if(v>=man.nvBody&&wc>.05)helperRef++;for(let j=0;j<4;j++){const b=bsI[v*4+j],w=bsW[v*4+j]*Math.max(0,wc);if(w>0)acc2.set(b,(acc2.get(b)||0)+w);}}
        const top=[...acc2].sort((x,y)=>y[1]-x[1]).slice(0,4);let t=top.reduce((q,x)=>q+x[1],0);
        if(!top.length||t<1e-6){fallback++;const v=A.ia[k];transferAt(baseP[v*3],baseP[v*3+1],baseP[v*3+2],si,sw,k*4);continue;}
        top.forEach(([b,w],j)=>{si[k*4+j]=b;sw[k*4+j]=w/t;});}
      const gi=new Uint16Array(pm.n*4),gw=new Float32Array(pm.n*4);for(let i=0;i<pm.n;i++){const k=A.pv[i];for(let j=0;j<4;j++){gi[i*4+j]=si[k*4+j];gw[i*4+j]=sw[k*4+j];}}
      const dl=new Set();for(const [a,b] of pm.del)for(let v=a;v<=b;v++)dl.add(v);
      return {id,pm,A,gi,gw,del:dl,stats:{vertices:pm.nv,fallback,helperRef}};
    })();
    dataCache.set(id,job);job.catch(()=>dataCache.delete(id));return job;
  }
  /* boundary vertices of a garment (collar, sleeve and hem openings) with their two neighbours along the edge loop, in fitted-vertex space (UV seams are not boundaries).
     The loop is relaxed every update so the cut line is a smooth curve instead of the stair-steps of the source mesh. */
  function openingLoops(A,pm){const cnt=new Map(),nb=new Map();const key=(a,b)=>a<b?a*65536+b:b*65536+a;
    for(let t=0;t<pm.tris;t++){const v=[A.pv[A.idx[t*3]],A.pv[A.idx[t*3+1]],A.pv[A.idx[t*3+2]]];for(let e=0;e<3;e++){const a=v[e],b=v[(e+1)%3];if(a===b)continue;const k=key(a,b);cnt.set(k,(cnt.get(k)||0)+1);}}
    for(const [k,c] of cnt){if(c!==1)continue;const a=Math.floor(k/65536),b=k%65536;(nb.get(a)||nb.set(a,[]).get(a)).push(b);(nb.get(b)||nb.set(b,[]).get(b)).push(a);}
    const ks=[],ns=[];for(const [v,l] of nb)if(l.length===2){ks.push(v);ns.push(l[0],l[1]);}/* rings from the opening (0 on the loop, up to 7): the shell lift is largest there, where collarbones and shoulders push through, and eases off inside */
    const ring=new Float32Array(pm.nv).fill(99);for(const v of nb.keys())ring[v]=0;
    for(let it=0;it<7;it++){let ch=0;for(let t=0;t<pm.tris;t+=3){const a=A.pv[A.idx[t]],b=A.pv[A.idx[t+1]],c=A.pv[A.idx[t+2]],m=Math.min(ring[a],ring[b],ring[c])+1;for(const v of [a,b,c])if(ring[v]>m){ring[v]=m;ch=1;}}if(!ch)break;}
    const lift=new Float32Array(pm.nv);for(let v=0;v<pm.nv;v++)lift[v]=Math.max(0,1-ring[v]/7);
    return {ks:Int32Array.from(ks),ns:Int32Array.from(ns),buf:new Float32Array(ks.length*3),lift};}
  /* Taubin smoothing along the opening loop (a shrink step then a slightly larger inflate step), so the cut line becomes a smooth curve without the loop contracting. */
  function relaxOpenings(b,tmp,passes=8){if(!b||!b.ks.length)return;const {ks,ns,buf}=b;
    for(let p=0;p<passes;p++){const lam=p%2?-.53:.5;
      for(let i=0;i<ks.length;i++){const a=ns[i*2]*3,c=ns[i*2+1]*3,k=ks[i]*3;for(let j=0;j<3;j++)buf[i*3+j]=tmp[k+j]+lam*((tmp[a+j]+tmp[c+j])*.5-tmp[k+j]);}
      for(let i=0;i<ks.length;i++){const k=ks[i]*3;tmp[k]=buf[i*3];tmp[k+1]=buf[i*3+1];tmp[k+2]=buf[i*3+2];}}}
  /* ---- a garment keeps the shape it was cut in ----
     Every garment point is tied to its own patch of skin, so on a body unlike the one it was modelled on, small differences between neighbouring patches crumple collars, plackets and hems.
     Each garment is therefore measured on three reference bodies; the one it sits smoothest on is the one it was made for. On any other body only the DIFFERENCE from that shape is applied, and that
     difference is smoothed over the cloth first: the garment follows the body as a whole and keeps its own edges. Whatever would then touch the skin is moved out, again as one smooth bulge. */
  let fitRefs=null;
  const vnormals=Q=>{const N=new Float32Array(man.nv*3);for(let t=0;t<idx.length;t+=3){const a=vmap[idx[t]]*3,b=vmap[idx[t+1]]*3,c=vmap[idx[t+2]]*3,ux=Q[b]-Q[a],uy=Q[b+1]-Q[a+1],uz=Q[b+2]-Q[a+2],vx=Q[c]-Q[a],vy=Q[c+1]-Q[a+1],vz=Q[c+2]-Q[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of [a,b,c]){N[k]+=x;N[k+1]+=y;N[k+2]+=z;}}
    for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l;}return N;};
  async function loadFitRefs(){if(fitRefs)return;const plain=g=>({...structuredClone(SS),gender:g,age:25,muscle:.5,weight:.5,height:.5,prop:.5,race:{african:1,asian:1,caucasian:1},detail:{}}),m=plain(1),f=plain(0);await Promise.all([ensure(m),ensure(f)]);fitRefs=[baseP,compose(weights(m)),compose(weights(f))].map(P=>({P,N:vnormals(P)}));}
  function bindTo(p,Q,out){const {A,pm}=p,sc=(k,c)=>{const e=pm.sc[k];return e?Math.abs(Q[e[0]*3+c]-Q[e[1]*3+c])/e[2]:1;},s=[sc('x',0),sc('y',1),sc('z',2)];
    for(let k=0;k<pm.nv;k++){const a=A.ia[k]*3,b=A.ib[k]*3,c=A.ic[k]*3,o=k*3;for(let j=0;j<3;j++)out[o+j]=A.w[o]*Q[a+j]+A.w[o+1]*Q[b+j]+A.w[o+2]*Q[c+j]+A.off[o+j]*s[j];}return out;}
  function shapeOf(p){
    const {A,pm}=p,n=pm.nv,nb=Array.from({length:n},()=>new Set());for(let t=0;t<A.idx.length;t+=3){const a=A.pv[A.idx[t]],b=A.pv[A.idx[t+1]],c=A.pv[A.idx[t+2]];nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b);}
    /* how good a shape is: how little its points stand out from their neighbours, times how little it is stretched beyond the smallest it is on any body */
    const rate=(X,l)=>{let e=0,m=0,L=0;for(const i of l){let x=0,y=0,z=0,w=0;for(const j of nb[i]){x+=X[j*3];y+=X[j*3+1];z+=X[j*3+2];w+=Math.hypot(X[j*3]-X[i*3],X[j*3+1]-X[i*3+1],X[j*3+2]-X[i*3+2]);}const q=nb[i].size;L+=w;if(q<2||w<1e-6)continue;e+=Math.min(1,Math.hypot(x/q-X[i*3],y/q-X[i*3+1],z/q-X[i*3+2])/(w/q));m++;}return [e/(m||1)+.03,L+1e-6];};
    const choose=l=>{const r=all.map(X=>rate(X,l)),m=Math.min(...r.map(q=>q[1]));let b=0;r.forEach((q,i)=>{if(q[0]*(q[1]/m)**2<r[b][0]*(r[b][1]/m)**2)b=i;});return b;};
    const all=fitRefs.map(r=>bindTo(p,r.P,new Float32Array(n*3))),pick=choose([...Array(n).keys()]),ref=fitRefs[pick],R=all[pick];
    /* buttons, bows and buckles are solid: each moves as one */
    const seen=new Uint8Array(n),solids=[];for(let i=0;i<n;i++)if(!seen[i]){const l=[i];seen[i]=1;for(let k=0;k<l.length;k++)for(const j of nb[l[k]])if(!seen[j]){seen[j]=1;l.push(j);}if(l.length<2||l.length>n*.4)continue;let ext=0;for(let c=0;c<3;c++){let lo=1e9,hi=-1e9;for(const v of l){lo=Math.min(lo,R[v*3+c]);hi=Math.max(hi,R[v*3+c]);}ext=Math.max(ext,hi-lo);}if(ext>=1.7)continue;
      const bX=all[choose(l)]; /* and takes the reference it is itself best on */
      const own=new Float32Array(l.length*3);l.forEach((v,k)=>{for(let c=0;c<3;c++)own[k*3+c]=bX[v*3+c];});solids.push({l,own});}
    /* neighbours in space, not only along the mesh: the two faces of a collar and the panels of a seam move together */
    const cs=.14,K=(a,b,c)=>((a+512)*1024+(b+512))*1024+c+512,F=v=>Math.floor(v/cs),G=new Map();for(let i=0;i<n;i++){const k=K(F(R[i*3]),F(R[i*3+1]),F(R[i*3+2]));(G.get(k)||G.set(k,[]).get(k)).push(i);}
    for(let i=0;i<n;i++){const x=R[i*3],y=R[i*3+1],z=R[i*3+2],l=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const g=G.get(K(F(x)+a,F(y)+b,F(z)+c));if(g)for(const j of g){if(j===i||nb[i].has(j))continue;const d=(R[j*3]-x)**2+(R[j*3+1]-y)**2+(R[j*3+2]-z)**2;if(d<cs*cs)l.push([d,j]);}}l.sort((a,b)=>a[0]-b[0]);for(const [,j] of l.slice(0,6)){nb[i].add(j);nb[j].add(i);}}
    const off=new Uint32Array(n+1);for(let i=0;i<n;i++)off[i+1]=off[i]+nb[i].size;const adj=new Uint32Array(off[n]);for(let i=0;i<n;i++){let k=off[i];for(const j of nb[i])adj[k++]=j;}
    /* the skin each point lies over, and how far off it the garment was cut */
    const bs=.4,B=new Map(),FB=v=>Math.floor(v/bs),Q=ref.P;for(let v=0;v<man.nvBody;v++){if(!ref.N[v*3]&&!ref.N[v*3+1]&&!ref.N[v*3+2])continue;const k=K(FB(Q[v*3]),FB(Q[v*3+1]),FB(Q[v*3+2]));(B.get(k)||B.set(k,[]).get(k)).push(v);}
    const an=new Int32Array(n).fill(-1),d0=new Float32Array(n);for(let i=0;i<n;i++){const x=R[i*3],y=R[i*3+1],z=R[i*3+2];let bd=.25,j=-1;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const g=B.get(K(FB(x)+a,FB(y)+b,FB(z)+c));if(g)for(const v of g){const d=(Q[v*3]-x)**2+(Q[v*3+1]-y)**2+(Q[v*3+2]-z)**2;if(d<bd){bd=d;j=v;}}}if(j<0)continue;an[i]=j;d0[i]=(x-Q[j*3])*ref.N[j*3]+(y-Q[j*3+1])*ref.N[j*3+1]+(z-Q[j*3+2])*ref.N[j*3+2];}
    return {R,off,adj,an,d0,solids,T:new Float32Array(n*3),q:new Float32Array(n),q2:new Float32Array(n)};
  }
  let bodyN=null,bodyNFor=null;
  function keepShape(p,X){
    if(!fitRefs)return;const s=p.shape||(p.shape=shapeOf(p)),{R,off,adj,an,d0,T}=s,n=p.pm.nv,lt=p.bnd.lift;let D=new Float32Array(n*3),E=T;for(let i=0;i<n*3;i++)D[i]=X[i]-R[i];
    for(let it=0;it<14;it++){for(let i=0;i<n;i++){const a=off[i],b=off[i+1],o=i*3,w=(it<5?.6:.6*Math.min(1,lt[i]*1.6));if(b===a||!w){E[o]=D[o];E[o+1]=D[o+1];E[o+2]=D[o+2];continue;}let x=0,y=0,z=0;for(let k=a;k<b;k++){const j=adj[k]*3;x+=D[j];y+=D[j+1];z+=D[j+2];}const m=w/(b-a);E[o]=D[o]*(1-w)+x*m;E[o+1]=D[o+1]*(1-w)+y*m;E[o+2]=D[o+2]*(1-w)+z*m;}const t=D;D=E;E=t;}
    for(let i=0;i<n*3;i++)X[i]=R[i]+D[i];
    if(bodyNFor!==P){bodyN=vnormals(P);bodyNFor=P;}
    let q=s.q,q2=s.q2,any=0;for(let i=0;i<n;i++){const v=an[i]*3;q[i]=0;if(v<0||d0[i]<-.03)continue;const d=(X[i*3]-P[v])*bodyN[v]+(X[i*3+1]-P[v+1])*bodyN[v+1]+(X[i*3+2]-P[v+2])*bodyN[v+2],need=Math.min(Math.max(d0[i],.012),.05);if(d<need){q[i]=need-d;any=1;}}
    const stiffen=()=>{for(const {l,own} of s.solids)for(let c=0;c<3;c++){let m=0;l.forEach((v,k)=>{m+=X[v*3+c]-own[k*3+c];});m/=l.length;l.forEach((v,k)=>{X[v*3+c]=own[k*3+c]+m;});}};
    if(!any){stiffen();return;}const q0=Float32Array.from(q);for(let it=0;it<8;it++){for(let i=0;i<n;i++){let t=0;const a=off[i],b=off[i+1];for(let k=a;k<b;k++)t+=q[adj[k]];q2[i]=Math.max(q0[i],b>a?t/(b-a)*.96:0);}const t=q;q=q2;q2=t;}
    for(let i=0;i<n;i++){const v=an[i]*3;if(v<0||!q[i])continue;for(let c=0;c<3;c++)X[i*3+c]+=bodyN[v+c]*q[i];}
    stiffen();
  }
  function makeProxy(d){
    const {pm,A}=d,n=pm.n,g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv',new THREE.BufferAttribute(A.uv.slice(),2));
    g.setAttribute('skinIndex',new THREE.BufferAttribute(d.gi.slice(),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(d.gw.slice(),4));g.setIndex(new THREE.BufferAttribute(A.idx.slice(),1));
    const hairy=pm.kind==='hair'||pm.kind==='eyebrows'||pm.kind==='eyelashes';
    const mat=new THREE.MeshStandardMaterial({roughness:hairy?.55:.85,metalness:0,side:pm.cull&&!hairy?THREE.FrontSide:THREE.DoubleSide,alphaTest:pm.transparent?(pm.kind==='eyebrows'?.14:pm.kind==='hair'?.30:.4):0,alphaToCoverage:!!pm.transparent,transparent:false});
    // Fine lashes and brow tips need continuous alpha even without MSAA.
    if(pm.kind==='eyebrows'||pm.kind==='eyelashes'){
      mat.transparent=true;mat.alphaTest=.025;mat.alphaToCoverage=false;
      mat.depthWrite=false;mat.forceSinglePass=true;
      mat.opacity=pm.kind==='eyebrows'?.79:.96;
      if(pm.kind==='eyelashes'){mat.roughness=.8;mat.envMapIntensity=.25;mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=.35;diffuseColor.a=smoothstep(.3,1.,diffuseColor.a)*.92;');};mat.customProgramCacheKey=()=>'n0lash-3';}
    }
    if(pm.tex)mat.map=getTex(base+'a/'+pm.tex);
    const baseMap=mat.map;
    const m=new THREE.SkinnedMesh(g,mat);m.name=pm.name;m.userData.kind=pm.kind;m.frustumCulled=false;m.castShadow=pm.kind==='clothes'||pm.kind==='hair';m.receiveShadow=pm.kind==='clothes';m.bind(skeleton,new THREE.Matrix4());
    if(pm.kind==='clothes'){mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-2;}
    const p={id:d.id,pm,A,m,baseMap,bnd:pm.kind==='clothes'?openingLoops(A,pm):null,tmp:new Float32Array(pm.nv*3),del:d.del,data:d};
    if(p.bnd&&p.bnd.ks.length){
      const freedom=new Float32Array(n);
      for(let i=0;i<n;i++)freedom[i]=p.bnd.lift[A.pv[i]]**2;
      g.setAttribute('fabricFreedom',new THREE.BufferAttribute(freedom,1));
      mat.fabricOffset={value:new THREE.Vector3()};
      mat.onBeforeCompile=sh=>{
        sh.uniforms.fabricOffset=mat.fabricOffset;
        sh.vertexShader='attribute float fabricFreedom; uniform vec3 fabricOffset;\n'+
          sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=fabricFreedom*fabricOffset;');
      };
    }
    if(pm.kind==='clothes'){mat.cloth=clothUniforms(THREE);patchCloth(mat,mat.cloth);p.hem=/^cut_tee/.test(pm.name);}
    if(pm.kind==='eyebrows'||pm.kind==='eyelashes')proxyMorphs(p);
    return p;
  }
  /* Smooth normals per fitted vertex, shared across UV seams. computeVertexNormals on the display mesh gives each side of a texture seam its own normal, and the shell
     lift below then pushed the two sides apart along different directions: that opened the hairline dark cracks along the stripes, collar and sleeve seams. */
  function weldedNormals(p,pos2){const {A,pm,m}=p,g=m.geometry,nm=g.attributes.normal.array,ix=A.idx;let acc=p.nacc;if(!acc)acc=p.nacc=new Float32Array(pm.nv*3);acc.fill(0);
    for(let t=0;t<ix.length;t+=3){const i0=ix[t],i1=ix[t+1],i2=ix[t+2],a=i0*3,b=i1*3,c=i2*3;
      const ux=pos2[b]-pos2[a],uy=pos2[b+1]-pos2[a+1],uz=pos2[b+2]-pos2[a+2],vx=pos2[c]-pos2[a],vy=pos2[c+1]-pos2[a+1],vz=pos2[c+2]-pos2[a+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      for(const i of [i0,i1,i2]){const k=A.pv[i]*3;acc[k]+=nx;acc[k+1]+=ny;acc[k+2]+=nz;}}
    for(let i=0;i<pm.n;i++){const k=A.pv[i]*3,x=acc[k],y=acc[k+1],z=acc[k+2],l=Math.hypot(x,y,z)||1;nm[i*3]=x/l;nm[i*3+1]=y/l;nm[i*3+2]=z/l;}
    g.attributes.normal.needsUpdate=true;}
  /* millimetres to the nearest opening (collar, cuff, hem), walked along the cloth, stored as 80 minus it: see clEdge in clothshade.js */
  function hemDistance(p){const {A,pm,m}=p,D=new Float32Array(pm.nv).fill(1e3),cnt=new Map(),key=(a,b)=>a<b?a*65536+b:b*65536+a,rest=k=>c=>A.w[k*3]*baseP[A.ia[k]*3+c]+A.w[k*3+1]*baseP[A.ib[k]*3+c]+A.w[k*3+2]*baseP[A.ic[k]*3+c],E=[];
    for(let t=0;t<pm.tris;t+=3)for(let e=0;e<3;e++){const a=A.pv[A.idx[t+e]],b=A.pv[A.idx[t+(e+1)%3]];if(a!==b){const k=key(a,b);cnt.set(k,(cnt.get(k)||0)+1);}}
    for(const [k,c] of cnt){const a=Math.floor(k/65536),b=k%65536,p1=rest(a),p2=rest(b);E.push([a,b,Math.hypot(p1(0)-p2(0),p1(1)-p2(1),p1(2)-p2(2))*100]);if(c===1)D[a]=D[b]=0;}
    /* tees are modelled with a lining: the edge you see is where the cloth turns from facing out to facing the skin, so measure from there when there is one */
    {const bn=vnormals(baseP),N=new Float32Array(pm.nv*3),R=[];for(let v=0;v<pm.nv;v++){const q=rest(v);R.push([q(0),q(1),q(2)]);}
      for(let t=0;t<pm.tris;t+=3){const i=[0,1,2].map(e=>A.pv[A.idx[t+e]]),[a,b,c]=i.map(v=>R[v]),u=[0,1,2].map(k=>b[k]-a[k]),w=[0,1,2].map(k=>c[k]-a[k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const v of i)for(let k=0;k<3;k++)N[v*3+k]+=n[k];}
      const inn=v=>{let d=0;for(let k=0;k<3;k++)d+=N[v*3+k]*(bn[A.ia[v]*3+k]+bn[A.ib[v]*3+k]+bn[A.ic[v]*3+k]);return d<0;},I=new Uint8Array(pm.nv);let ni=0;for(let v=0;v<pm.nv;v++)ni+=I[v]=inn(v)?1:0;
      if(ni>pm.nv*.03){D.fill(1e3);for(const [a,b] of E)if(I[a]!==I[b])D[I[a]?b:a]=0;for(let v=0;v<pm.nv;v++)if(I[v])D[v]=-1e6;}}
    for(let it=0;it<14;it++){let ch=0;for(const [a,b,l] of E){if(D[a]>=0&&D[a]+l<D[b]){D[b]=D[a]+l;ch=1;}if(D[b]>=0&&D[b]+l<D[a]){D[a]=D[b]+l;ch=1;}}if(!ch)break;}
    const o=new Float32Array(pm.n);for(let i=0;i<pm.n;i++)o[i]=D[A.pv[i]]<0?80:Math.max(0,80-D[A.pv[i]]);m.geometry.setAttribute('clEdge',new THREE.BufferAttribute(o,1));m.material.cloth.clHem.value=1;}
  /* the joints the cloth shader pulls its creases from */
  function creaseJoints(p){const U=p.m.material.cloth;if(!U||!U.clPit)return;const slot=slotOf(p),J=n=>Hd[boneIdx.get(n)],leg=slot==='bottom',cfg=(S.mat&&S.mat[slot])||{},soft=/skirt|dress|robe|kimono|gown/.test(p.id);
    if(!['top','bottom','outer','suit'].includes(slot)||soft){U.clPit.value.w=0;return;}
    const a=J(leg?'upperleg01.L':'upperarm01.L'),e=J('lowerarm01.L'),k=J('lowerleg01.L'),f=J('foot.L');
    U.clPit.value.set(Math.abs(a.x)-(leg?0:.012),a.y-(leg?0:.07),a.z,(cfg.crease??1)*({leather:.8,cable:.35,knit:.5,wool:.55,denim:1.1,silk:1.1}[cfg.fabric]||(/^cut_jacket|sweater|cardigan|coat|hooded/.test(p.id)?.5:.95)));
    U.clElb.value.set(Math.abs(e.x),e.y,e.z);U.clKne.value.set(Math.abs(k.x),k.y,k.z);U.clAnk.value.set(Math.abs(f.x),f.y,f.z,leg?1:0);}
  function proxyUpdate(p){
    creaseJoints(p);
    if(p.hem&&!p.m.geometry.attributes.clEdge)hemDistance(p);
    const {A,pm,m,tmp}=p,g=m.geometry,pos2=g.attributes.position.array;
    const sc=(k,c)=>{const e=pm.sc[k];if(!e)return 1;return Math.abs(P[e[0]*3+c]-P[e[1]*3+c])/e[2];},sx=sc('x',0),sy=sc('y',1),sz=sc('z',2);
    for(let k=0;k<pm.nv;k++){const a=A.ia[k]*3,b=A.ib[k]*3,c2=A.ic[k]*3,w0=A.w[k*3],w1=A.w[k*3+1],w2=A.w[k*3+2],o=k*3;
      tmp[o]=w0*P[a]+w1*P[b]+w2*P[c2]+A.off[o]*sx;tmp[o+1]=w0*P[a+1]+w1*P[b+1]+w2*P[c2+1]+A.off[o+1]*sy;tmp[o+2]=w0*P[a+2]+w1*P[b+2]+w2*P[c2+2]+A.off[o+2]*sz;}
    const slot=slotOf(p),layered=slot==='suit'&&/suit/.test(p.id)||/^cut_jacket/.test(p.id)/* shirt, tie and jacket in one: cut to lie on one another, so each stays exactly where it was cut */,hardWear=/armor|cyborg|helmet/.test(p.id);if(pm.kind==='clothes'&&FITTED.has(slot)&&!hardWear&&!layered)keepShape(p,tmp);
    if(!layered)relaxOpenings(p.bnd,tmp);
    for(let i=0;i<pm.n;i++){const k=A.pv[i]*3;pos2[i*3]=tmp[k]*.1;pos2[i*3+1]=(tmp[k+1]+yOff)*.1;pos2[i*3+2]=tmp[k+2]*.1;}
    if(active.get('glasses')===p){
      const fit=S.glasses;
      for(let i=0;i<pm.n;i++){
        pos2[i*3]*=clampN(fit.width||1,.8,1.2);
        pos2[i*3+1]+=clampN(fit.height||0,-.012,.012);
        pos2[i*3+2]+=clampN(fit.depth||0,-.015,.025);
      }
    }
    if(active.get('top')===p && active.get('bottom') && !/(^|_)tucked_/.test(p.id)){
      const pants=active.get('bottom'),bottom=pants.m.geometry.attributes.position.array;
      let waist=-Infinity,width=0;
      for(let i=1;i<bottom.length;i+=3)waist=Math.max(waist,bottom[i]);
      for(let i=0;i<bottom.length;i+=3)if(bottom[i+1]>waist-.12)width=Math.max(width,Math.abs(bottom[i]));
      // Use the torso only. A sleeve can extend lower than the actual hem.
      const hem=new Float32Array(48).fill(Infinity),radius=new Float32Array(48);
      const sector=(x,z)=>Math.round(Math.atan2(x,z)*24/Math.PI+48)%48;
      for(let i=0;i<pos2.length;i+=3){
        if(Math.abs(pos2[i])>width+.055)continue;
        const k=sector(pos2[i],pos2[i+2]);
        hem[k]=Math.min(hem[k],pos2[i+1]);
      }
      for(let i=0;i<bottom.length;i+=3){
        const y=bottom[i+1],x=bottom[i],z=bottom[i+2],k=sector(x,z);
        if(y<waist-.18)continue;
        // Pull only covered waistband material inwards. Keep exposed denim
        // unchanged on crops, split hems and open shirts.
        const edge=Math.max(hem[k],hem[(k+47)%48],hem[(k+1)%48]);
        const t=clampN((y-edge-.008)/.05,0,1);
        const r=Math.hypot(x,z),scale=1-t*t*(3-2*t)*Math.min(.16,.022/Math.max(.04,r));
        bottom[i]*=scale;bottom[i+2]*=scale;
        if(y>waist-.11)radius[k]=Math.max(radius[k],r*scale);
      }
      weldedNormals(pants,bottom);
      pants.m.geometry.attributes.position.needsUpdate=true;
      for(let i=0;i<pos2.length;i+=3){
        const dy=pos2[i+1]-waist,x=pos2[i],z=pos2[i+2],r=Math.hypot(x,z);
        if(dy>.075||dy<-.19||Math.abs(x)>width+.055||r<.04)continue;
        const k=sector(x,z),edge=Math.max(radius[k],radius[(k+47)%48],radius[(k+1)%48]);
        const t=clampN(Math.min(.075-dy,.19+dy)/.075,0,1);
        const scale=1+t*t*(3-2*t)*clampN(edge+.011-r,0,.037)/r;
        pos2[i]*=scale;pos2[i+2]*=scale;
      }
    }
    if((active.get('top')===p&&!active.get('outer')||active.get('outer')===p)&&!/^cut_jacket|(^|_)tucked_|_tucked|bodice|camisole|crop|tube|halter|bodysuit|swim|corset|spaghetti|lara/.test(p.id))hang(p,pos2);
    if(pm.kind==='clothes'&&active.get('top')===p){
      // Taper long cuffs toward each fitted wrist, preserving the sleeve axis.
      for(const side of ['L','R']){
        const wi=boneIdx.get('wrist.'+side),w=Hd[wi],axis=Yax[wi];
        if(!w||!axis)continue;
        for(let i=0;i<pos2.length;i+=3){
          const x=pos2[i]-w.x,y=pos2[i+1]-w.y,z=pos2[i+2]-w.z;
          const t=clampN(1-(Math.hypot(x,y,z)-.045)/.07,0,1);
          if(!t)continue;
          const d=x*axis.x+y*axis.y+z*axis.z;
          const f=.19*t*t*(3-2*t);
          pos2[i]-=f*(x-d*axis.x);pos2[i+1]-=f*(y-d*axis.y);pos2[i+2]-=f*(z-d*axis.z);
        }
      }
    }
    if(pm.kind==='eyelashes'){ /* the source lashes are salon length: draw them back toward the lid they grow from */
      const k=clamp(S.lashLen??(S.base==='male'?.4:.5),.25,1.4),B=geo.attributes.position.array;let y0=1e9,y1=-1e9,z1=-1e9;for(let i=0;i<pm.n;i++){y0=Math.min(y0,pos2[i*3+1]);y1=Math.max(y1,pos2[i*3+1]);z1=Math.max(z1,pos2[i*3+2]);}
      const near=[];for(let i=0;i<man.n;i++){const y=B[i*3+1],z=B[i*3+2];if(y>y0-.004&&y<y1+.002&&z>z1-.045&&Math.abs(B[i*3])<.075)near.push(i);}
      for(let i=0;i<pm.n;i++){const x=pos2[i*3],y=pos2[i*3+1],z=pos2[i*3+2];let bd=1e9,b=-1;for(const v of near){const d=(B[v*3]-x)**2+(B[v*3+1]-y)**2+(B[v*3+2]-z)**2;if(d<bd){bd=d;b=v;}}if(b<0||bd>4e-4)continue;for(let c=0;c<3;c++)pos2[i*3+c]=B[b*3+c]+(pos2[i*3+c]-B[b*3+c])*k*(y<(y0+y1)/2?.5:1);}}
    if(pm.kind==='clothes'||pm.kind==='hair')weldedNormals(p,pos2);else g.computeVertexNormals();
    /* library garments are fitted to the rest body, then the body morphs/skin/pose push the collarbones, shoulders and arm roots out through the cloth, which showed as
       jagged skin triangles along the collar and sleeve openings. Lift the cloth along its normals by a small shell thickness (full at the opening, easing to 40% elsewhere). */
    if(pm.kind==='clothes'){const nm=g.attributes.normal.array,lf=(pm.inflate??.0042)*(active.get('top')===p&&active.get('outer')?0:1)+(active.get('outer')===p&&active.get('top')?.015:0),lt=p.bnd&&p.bnd.lift;for(let i=0;i<pm.n;i++){const k=lf*(1+(lt?lt[A.pv[i]]*.32:0));pos2[i*3]+=nm[i*3]*k;pos2[i*3+1]+=nm[i*3+1]*k;pos2[i*3+2]+=nm[i*3+2]*k;}}
    if(active.get('shoes')===p&&active.get('bottom'))tuckShaft(pos2,active.get('bottom'));
    g.attributes.position.needsUpdate=true;g.computeBoundingSphere();
  }
  /* A loose top hangs in a straight line from the chest to the hip; it does not follow the waist in and flare out again. Round the body in 36 directions: the outline of the garment is drawn part of
     the way out to the taut line over it. */
  /* A boot goes inside the trouser leg. Up each leg, in slices of 15 mm and 12 directions: how far out the trousers are, and the shaft is kept under that. */
  function tuckShaft(X,pants){if(/skirt|dress|short/.test(pants.id))return;const Q=pants.m.geometry.attributes.position.array,A2=12,H2=.015;
    for(const side of [-1,1]){let hem=1e9,top=-1e9;for(let i=0;i<X.length;i+=3)if(X[i]*side>0)top=Math.max(top,X[i+1]);for(let i=0;i<Q.length;i+=3)if(Q[i]*side>0)hem=Math.min(hem,Q[i+1]);const n=Math.ceil((top-hem)/H2)+3;if(n<4||n>60)continue;
      const cx=new Float32Array(n),cz=new Float32Array(n),c=new Float32Array(n),R=new Float32Array(n*A2).fill(1e9),row=y=>Math.round((y-hem)/H2);
      for(let i=0;i<Q.length;i+=3){const r=row(Q[i+1]);if(Q[i]*side<=0||r>=n)continue;for(let d=-1;d<=1;d++){const k=r+d;if(k>=0&&k<n){cx[k]+=Q[i];cz[k]+=Q[i+2];c[k]++;}}}
      for(let k=0;k<n;k++)if(c[k]){cx[k]/=c[k];cz[k]/=c[k];}
      for(let i=0;i<Q.length;i+=3){const r=row(Q[i+1]);if(Q[i]*side<=0||r>n)continue;for(let d=-1;d<=1;d++){const k=r+d;if(k<0||k>=n)continue;const x=Q[i]-cx[k],z=Q[i+2]-cz[k],a=Math.round((Math.atan2(x,z)/(2*Math.PI)+1)*A2)%A2;R[k*A2+a]=Math.min(R[k*A2+a],Math.hypot(x,z));}}
      for(let i=0;i<X.length;i+=3){const y=X[i+1];if(X[i]*side<=0||y<hem+.004)continue;const k=Math.min(n-1,row(y));if(!c[k])continue;const x=X[i]-cx[k],z=X[i+2]-cz[k],l=Math.hypot(x,z),a=Math.round((Math.atan2(x,z)/(2*Math.PI)+1)*A2)%A2,m=Math.min(R[k*A2+a],R[k*A2+(a+1)%A2],R[k*A2+(a+A2-1)%A2]);if(m>1||l<.01)continue;const w=clampN((y-hem-.004)/.012,0,1),f=1-w+w*Math.min(1,Math.max(.02,m*.9-.007)/l);X[i]=cx[k]+x*f;X[i+2]=cz[k]+z*f;}}}
  const TORSO=/^(root|spine|pelvis|breast|clavicle|shoulder|neck)/;
  function hang(p,X){
    const nk=Hd[boneIdx.get('neck01')];if(!nk)return;const n=p.pm.n,{gi,gw}=p.data,on=p.torso||(p.torso=(()=>{const o=new Uint8Array(n);for(let i=0;i<n;i++){let t=0;for(let k=0;k<4;k++)if(TORSO.test(man.bones[gi[i*4+k]].n))t+=gw[i*4+k];else if(/^upperleg/.test(man.bones[gi[i*4+k]].n))t+=gw[i*4+k];o[i]=t>.6?1:0;}return o;})());
    const S1=36,top=nk.y-.17;let lo=1e9,zc=0,m=0;for(let i=0;i<n;i++)if(on[i]){lo=Math.min(lo,X[i*3+1]);if(X[i*3+1]<top){zc+=X[i*3+2];m++;}}if(m<40||top-lo<.16)return;zc/=m;
    const H1=.02,rows=Math.ceil((top-lo)/H1)+1,R1=new Float32Array(S1*rows);
    for(let i=0;i<n;i++){const y=X[i*3+1];if(!on[i]||y>top)continue;const x=X[i*3],z=X[i*3+2]-zc,s=Math.floor((Math.atan2(x,z)/(2*Math.PI)+1)*S1)%S1,r=Math.floor((y-lo)/H1),k=s*rows+r;R1[k]=Math.max(R1[k],Math.hypot(x,z));}
    const K1=new Float32Array(S1*rows);
    for(let s=0;s<S1;s++){const v=[];for(let r=0;r<rows;r++){let t=0,w=0;for(let d=-1;d<=1;d++){const q=R1[((s+d+S1)%S1)*rows+r];if(q){t+=q*(2-Math.abs(d));w+=2-Math.abs(d);}}if(w)v.push([r,t/w]);}
      if(v.length<4)continue;const h=[];for(const q of v){while(h.length>1){const a=h[h.length-2],b=h[h.length-1];if((b[1]-a[1])*(q[0]-a[0])<=(q[1]-a[1])*(b[0]-a[0]))h.pop();else break;}h.push(q);}
      let j=0,k=0;for(let r=0;r<rows;r++){while(j<h.length-2&&r>h[j+1][0])j++;while(k<v.length-2&&r>v[k+1][0])k++;const L=(l,i)=>{const a=l[i],b=l[Math.min(i+1,l.length-1)],u=b[0]===a[0]?0:clampN((r-a[0])/(b[0]-a[0]),0,1);return a[1]+(b[1]-a[1])*u;};K1[s*rows+r]=clampN((L(h,j)-L(v,k))*.62,0,.055);}}
    for(let i=0;i<n;i++){const y=X[i*3+1];if(!on[i]||y>top)continue;const x=X[i*3],z=X[i*3+2]-zc,l=Math.hypot(x,z);if(l<.03)continue;const u=((Math.atan2(x,z)/(2*Math.PI)+1)*S1-.5+S1)%S1,a=Math.floor(u),f=u-a,g=clampN((y-lo)/H1-.5,0,rows-1.001),r=Math.floor(g),e=g-r,at=(q,w)=>K1[(q%S1)*rows+Math.min(rows-1,w)],
      add=((at(a,r)*(1-f)+at(a+1,r)*f)*(1-e)+(at(a,r+1)*(1-f)+at(a+1,r+1)*f)*e)*clampN((top-y)/.06,0,1);X[i*3]+=x/l*add;X[i*3+2]+=z/l*add;}
  }
  const active=new Map(),FITTED=new Set(['top','bottom','suit','outer']),slotOf=p=>{for(const [k,q] of active)if(q===p)return k;return null;}; // slot -> proxy
  /* card hair under a hat: the triangles above its rim are left out, the rest still hangs out from under it. Strands do the same in their shader (hair-gpu.js) */
  function hatCut(){const h=body.userData.hat||null;for(const m of root.children){if(!(m.name==='HairGroom'||m.userData.kind==='hair')||!m.geometry||!m.geometry.index)continue;const g=m.geometry,k=h?h.map(v=>v.toFixed(4)).join():'';if((g.userData.hat||'')===k)continue;const all=g.userData.allIndex||(g.userData.allIndex=g.index.array.slice()),P=g.attributes.position.array;g.userData.hat=k;
      if(!h){g.setIndex(new THREE.BufferAttribute(all.slice(),1));continue;}const o=[],up=i=>{const d=P[i*3]*h[0]+P[i*3+1]*h[1]+P[i*3+2]*h[2]-h[3];return d>0&&d<(h[4]||9);};for(let t=0;t<all.length;t+=3)if(!(up(all[t])||up(all[t+1])||up(all[t+2])))o.push(all[t],all[t+1],all[t+2]);g.setIndex(o.length?o:[0,0,0]);}}
  function proxiesUpdate(){const bottom=active.get('bottom');if(bottom)proxyUpdate(bottom);for(const p of active.values())if(p&&p!==bottom)proxyUpdate(p);}
  const fullIdx=idx;
  /* body is hidden only under garments that fitted, per garment, and restored the moment it is removed */
  const hiddenUnder=skip=>{const dl=new Set();for(const [slot,p] of active)if(p&&p.pm.kind==='clothes'&&p.m.visible&&!skip.includes(slot))for(const v of p.del)dl.add(v);return dl;};
  function bodyHide(){
    const dl=hiddenUnder([]);
    /* Garments list the skin they cover right up to their rim, so anybody looking into a neckline or a cuff looked through the person. Three rings of skin inside every opening stay,
       tucked a little deeper under the cloth ring by ring. */
    const tk=tuck.array;tk.fill(0);
    if(dl.size){neighbours();const ring=new Uint8Array(man.nvBody);let front=[];for(let v=0;v<man.nvBody;v++)if(!dl.has(v))front.push(v);
      for(let r=1;r<=3;r++){const next=[];for(const v of front)for(let k=cavOff[v];k<cavOff[v+1];k++){const j=cavNb[k];if(dl.has(j)&&!ring[j]){ring[j]=r;next.push(j);}}for(const j of next)dl.delete(j);front=next;}
      for(let i=0;i<man.n;i++){const v=vmap[i];if(v<man.nvBody&&ring[v])tk[i]=.0022*ring[v];}}
    tuck.needsUpdate=true;
    if(!dl.size){geo.setIndex(new THREE.BufferAttribute(fullIdx,1));return;}
    const out=[];for(let t=0;t<fullIdx.length;t+=3){if(dl.has(vmap[fullIdx[t]])&&dl.has(vmap[fullIdx[t+1]])&&dl.has(vmap[fullIdx[t+2]]))continue;out.push(fullIdx[t],fullIdx[t+1],fullIdx[t+2]);}
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(out),1));
  }
  const isLib=id=>id&&id!=='none'&&(lib.hair.some(x=>x.id===id)||lib.clothes.some(x=>x.id===id)||lib.eyebrows.some(x=>x.id===id)||lib.eyelashes.some(x=>x.id===id));
  function setSlot(slot,d,color){
    const old=active.get(slot);if(old){root.remove(old.m);old.m.geometry.dispose();old.m.material.dispose();active.delete(slot);}
    if(!d)return null;const p=makeProxy(d);
    const entry=lib[d.pm.kind]?.find(x=>x.id===d.id);
    if(entry?.author)p.m.userData.credit={author:entry.author,source:entry.source,license:entry.license,changes:'Fitted and repacked by n0ise'};
    if(slot==='glasses'){
      const a=p.m.geometry.attributes;
      for(let i=0;i<a.skinIndex.count;i++){a.skinIndex.setXYZW(i,boneIdx.get('head'),0,0,0);a.skinWeight.setXYZW(i,1,0,0,0);}
      p.bnd=null;
    }
    root.add(p.m);active.set(slot,p);p.m.material.color.set(color||'#ffffff');return p;
  }
  /* head-local frame of a rest-space point (MakeHuman units, y not yet offset): the head bone's inverse bind matrix is exactly that transform */
  const _v=new THREE.Vector3();
  const toHead=(x,y,z)=>new THREE.Vector3(x*.1,(y+yOff)*.1,z*.1).sub(Hd[boneIdx.get('head')]);
  function eyeRest(sd){const h=man.bones[boneIdx.get('eye.'+sd)].h;const a=avg(h);return toHead(a[0],a[1],a[2]);}
  function buildGlasses(){
    clearAccessories();const gs=S.glasses.style;if(!gs||gs==='none'||active.has('glasses'))return;
    const gmat=new THREE.MeshStandardMaterial({color:S.glasses.color,roughness:.25,metalness:.2}),dark=gs==='sunglasses'||gs==='visor';
    const lens=new THREE.MeshPhysicalMaterial({color:dark?'#0a0a0a':'#cfe7ff',roughness:.05,transmission:gs==='round'?.85:0,transparent:gs==='round',opacity:gs==='round'?.35:1,clearcoat:1});
    const parts=[];const mk=(m,tag,sd)=>{m.name='Glasses.'+tag;m.castShadow=false;acc.add(m);parts.push({m,tag,sd});return m;};
    if(gs==='visor')mk(new THREE.Mesh(new THREE.BoxGeometry(.13,.034,.006),lens),'lens',0);
    else for(const sd of[-1,1]){mk(new THREE.Mesh(gs==='round'?new THREE.CircleGeometry(.021,28):new THREE.PlaneGeometry(.05,.034),lens),'lens',sd);
      const fr=gs==='round'?new THREE.Mesh(new THREE.TorusGeometry(.021,.0026,8,28),gmat):new THREE.Mesh(new THREE.TorusGeometry(.0255,.0026,8,4),gmat);if(gs!=='round'){fr.rotation.z=Math.PI/4;fr.scale.set(1.0,.69,1);}mk(fr,'frame',sd);}
    mk(new THREE.Mesh(new THREE.BoxGeometry(.03,.004,.004),gmat),'bridge',0);
    for(const sd of[-1,1])mk(new THREE.Mesh(new THREE.BoxGeometry(.003,.003,.1),gmat),'temple',sd);
    acc.userData.parts=parts;glassesUpdate();
  }
  function glassesUpdate(){
    const parts=acc.userData.parts;if(!parts)return;const eL=eyeRest('L'),eR=eyeRest('R');const mid=eL.clone().add(eR).multiplyScalar(.5);const half=Math.abs(eL.x-eR.x)/2;
    /* head half width at ear height, so the temple arms reach the sides of the head */
    const earX=Math.max(half+.03,headHalf());
    for(const {m,tag,sd} of parts){
      if(tag==='lens'||tag==='frame'){m.position.set(sd===0?mid.x:mid.x+sd*half,mid.y,mid.z+.021);}
      else if(tag==='bridge'){m.position.set(mid.x,mid.y+.004,mid.z+.022);m.scale.x=Math.max(.5,half*2/.058);}
      else if(tag==='temple'){m.position.set(mid.x+sd*earX,mid.y,mid.z-.03);}
    }
  }
  function headHalf(){let mx=0;const hb=man.bones[boneIdx.get('head')].h;const hy=avg(hb)[1];for(let i=0;i<man.nvBody;i+=3){if(P[i*3+1]>hy&&P[i*3+1]<hy+1.2)mx=Math.max(mx,Math.abs(P[i*3]));}return mx*.1*1.0;}
  /* attachments keep rest-world orientation whatever the bone axes are: eyeballs look forward, glasses face forward */
  function alignAttachments(){const hi=boneIdx.get('head');acc.quaternion.copy(Rinv[hi]);acc.position.set(0,0,0);
    const k=eyeScale();for(const e of eyes){const i=boneIdx.get(e.userData.bone);e.quaternion.copy(Rinv[i]);e.scale.setScalar(k);e.position.set(0,0,.0023*k-Math.max(0,k-1)*.0135).applyQuaternion(Rinv[i]);}}
  /* the eyeball follows the size of the socket: interocular distance against the adult male reference (head size, age, sex) and the eye-size modifier */
  /* socket ring: body vertices around each eye on the unmorphed base. Their mean distance from the eye centre, relative to the interocular distance, says how open the socket is,
     so the eyeball, its cornea shell and lids follow every eye morph (size, height, spacing, corners, bags), not just the size slider. */
  const ringOf=sd=>{const c=avg(man.bones[boneIdx.get('eye.'+sd)].h),l=[];for(let v=0;v<man.nvBody;v++){const dx=baseP[v*3]-c[0],dy=baseP[v*3+1]-c[1],dz=baseP[v*3+2]-c[2];if(dz>-.1&&dz<.6&&dx*dx+dy*dy<.03)l.push(v);}return l;};
  let eyeRing=null;
  function ringMean(src,l,c){let s=0;for(const v of l)s+=Math.hypot(src[v*3]-c[0],src[v*3+1]-c[1]);return l.length?s/l.length:0;}
  function eyeRatio(){
    if(!eyeRing){const keep=P;P=baseP;eyeRing={};for(const sd of['L','R']){const l=ringOf(sd),c=avg(man.bones[boneIdx.get('eye.'+sd)].h);eyeRing[sd]={l,base:ringMean(baseP,l,c)};}P=keep;}
    const a=Hd[boneIdx.get('eye.L')],b=Hd[boneIdx.get('eye.R')];if(!a||!b)return {ipd:.0585,k:1};
    const ipd=a.distanceTo(b),out={ipd};let r=0,n=0;
    for(const sd of['L','R']){const e=eyeRing[sd];if(!e.base)continue;const c=avg(man.bones[boneIdx.get('eye.'+sd)].h);r+=ringMean(P,e.l,c)/e.base;n++;}
    /* base ring is at base scale; divide out the whole-head scale (ipd against the base ipd) so only the socket's own opening counts */
    const bi=eyeRing.baseIpd||(eyeRing.baseIpd=(()=>{const keep=P;P=baseP;const x=avg(man.bones[boneIdx.get('eye.L')].h),y=avg(man.bones[boneIdx.get('eye.R')].h);P=keep;return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])*.1;})());
    out.k=n?1+((r/n)/Math.max(.3,ipd/bi)-1)*1.6:1;return out;}
  function eyeScale(){const q=eyeRatio();return Math.max(.6,Math.min(1.2,q.ipd/.0585))*Math.max(.8,Math.min(1.9,q.k));}
  function eyesUpdate(){alignAttachments();glassesUpdate();}
  let outfitSeq=0;
  /* One atomic outfit change: everything the new look needs is loaded first, a stale request is dropped before it touches the scene, then slots are swapped in one synchronous step. */
  /* warm the asset cache one item at a time (data, skin weights, texture) so picking a style later costs a frame, not a download. kinds: 'hair', 'clothes', 'eyebrows' */
  const warmed=new Set();
  async function prefetch(kind,gap=40){
    for(const x of (lib[kind]||[])){if(x.pack||warmed.has(x.id))continue;warmed.add(x.id);
      try{const d=await proxyData(x.id);if(d&&d.pm.tex)getTex(base+'a/'+d.pm.tex);}catch(e){warmed.delete(x.id);}
      await new Promise(r=>setTimeout(r,gap));}
  }
  async function outfit(){
    const fitted={...S,mat:null};
    migrateWardrobe(fitted,new Set(lib.clothes.map(x=>x.id)));
    for(const slot of ['top','bottom','outer'])S[slot]=fitted[slot];
    const seq=++outfitSeq,S0=structuredClone(S);
    const lite=id=>isLib(id)?id:'none';
    const covers=lib.clothes.some(x=>x.slot==='head'&&x.id===S0.head.style)||['fedora01','fedora_cocked'].includes(S0.head.style);
    const nude=isNude(S0),wantSuit=!nude&&isLib(S0.suit.style);
    const req={hair:covers||isGroom(S0.hair.style)?'none':lite(S0.hair.style),brows:lite(S0.brows.style),lashes:S0.lashes?'eyelashes02':'none',suit:wantSuit?S0.suit.style:'none',shoes:lite(S0.shoes.style),hat:lite(S0.head.style)};
    for(const slot of ['top','bottom','glasses','outer','gloves']){
      const id=S0[slot].style;
      req[slot]=(S0[slot]&&(slot==='glasses'||slot==='gloves'||slot==='outer'||(!wantSuit&&!nude))&&lib.clothes.some(x=>x.slot===slot&&x.id===id))?id:'none';
    }
    const ds={};
    try{await Promise.all(Object.entries(req).map(async([slot,id])=>{ds[slot]=id==='none'?null:await proxyData(id).catch(async()=>{dataCache.delete(id);await new Promise(r=>setTimeout(r,400));return proxyData(id);}).catch(e=>{dataCache.delete(id);console.warn('outfit asset failed',id,e);return null;}); /* one file that did not come leaves out one thing, not the hair and all the clothes */}));}catch(e){console.warn('outfit asset failed',e);}
    if(seq!==outfitSeq)return false;
    const col={top:S0.top.color,bottom:S0.bottom.color,glasses:S0.glasses.color,hair:S0.hair.color,brows:S0.brows.color,lashes:'#101010',suit:S0.suit.color,shoes:S0.shoes.color,hat:S0.head.color,outer:S0.outer&&S0.outer.color,gloves:S0.gloves&&S0.gloves.color};
    for(const slot of Object.keys(req))setSlot(slot,ds[slot]||null,col[slot]);
    for(const k of ['top','bottom','outer'])clearG(k);
    buildGlasses();
    bodyHide();rebuild();expr();applyMaterials();portraitSkin();groomSoon(true);hooks.outfit&&hooks.outfit();return true;
  }
  /* ---- eyes ---- */
  const eyes=[],eyeShells=[],hooks={}; /* optional callbacks: outfit, body, pose (used by the cloth tee in wear.js) */
  function makeEyes(){
    /* one texture and material per eye: the caruncle sits on each eye's nasal side, and the right eye can have its own colour (heterochromia). 1024 px in Cinematic. */
    const sideOf={L:null,R:null},sz=()=>PL.tier==='Cinematic'?1024:512;
    const mkTex=side=>{const cv=document.createElement('canvas');cv.width=512;cv.height=256;const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return {cv,t,side};};
    const lookOf=side=>{const X=S.eyeX||{},preset=EYE_LOOKS[X.look]||null;let col=(side==='R'&&X.eye2)?X.eye2:S.eye;
      const base=preset&&!(side==='R'&&X.eye2)&&col===preset.col?preset:null;return {col,col2:(side==='R'&&X.eye2)?(X.rim2||null):(X.rim||(base&&base.col2)||null),pat:(side==='R'&&X.eye2)?'two':(X.pat||(base&&base.pat)||'two'),limbal:X.limbal,red:X.red,crypts:X.crypts};};
    const draw=e=>{const N=sz(),k=N/512;e.cv.width=N;e.cv.height=N/2;const g=e.cv.getContext('2d');
      if(PL.on){const L=lookOf(e.side);paintEye(g,N,N/2,{...L,iris:S.iris??1,pupil:S.pupil??.36,nasal:e.side==='L'?1:-1,seed:e.side==='L'?3:7});}
      else{g.setTransform(2*k,0,0,2*k,0,0);g.fillStyle='#f1eee8';g.fillRect(0,0,256,128);const col=e.side==='R'&&S.eyeX&&S.eyeX.eye2?S.eyeX.eye2:S.eye,cx=64,cy=64,R=24*Math.max(.6,Math.min(1.4,S.iris??1)),pu=Math.max(.15,Math.min(.6,S.pupil??.36));
        const gr=g.createRadialGradient(cx,cy,2,cx,cy,R);gr.addColorStop(0,'#030303');gr.addColorStop(pu,'#030303');gr.addColorStop(pu+.02,col);gr.addColorStop(.85,col);gr.addColorStop(1,'#14100d');
        g.fillStyle=gr;g.beginPath();g.ellipse(cx,cy,R,R*1.0,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(cx-8,cy-9,3.4,0,7);g.fill();g.setTransform(1,0,0,1,0,0);}
      e.t.dispose&&0;e.t.needsUpdate=true;};
    const cornea=corneaMaterial(THREE),tm=tearMaps(THREE);cornea.roughnessMap=tm.rough;
    const tex={L:mkTex('L'),R:mkTex('R')};
    eyes.draw=()=>{const N=sz();PL.eye.uSz.value.set(N,N/2);for(const sd of ['L','R'])draw(tex[sd]);const R=IRIS_R*(N/256)*Math.max(.6,Math.min(1.4,S.iris??1)),pu=Math.max(.15,Math.min(.6,S.pupil??.36));PL.eye.uEye.value.x=R;PL.eye.uEye.value.y=R*pu*.92;};
    for(const s of['L','R']){const mat=new THREE.MeshPhysicalMaterial({map:tex[s].t,roughness:.2,clearcoat:1,clearcoatRoughness:.05});patchEyeShader(THREE,mat,PL.eye);
      const e=new THREE.Mesh(new THREE.SphereGeometry(.0135,64,48),mat);e.position.z=.003;e.name='Eye.'+s;e.userData.bone='eye.'+s;eyes.push(e);boneByName('eye.'+s).add(e);
      const sh=new THREE.Mesh(new THREE.SphereGeometry(.01375,64,48),cornea);sh.name='Cornea.'+s;sh.renderOrder=2;e.add(sh);eyeShells.push(sh);}
    eyes.draw();
  }
  /* ---- expressions as real morph targets (body, and the brows and lashes that sit on the face) ---- */
  let exprT=[];
  async function makeMorphs(){
    const rev=Array.from({length:man.nv},()=>[]);for(let i=0;i<man.n;i++)rev[vmap[i]].push(i);
    const ts=await Promise.all(man.expr.map(n=>load('expression/units/caucasian/'+n)));
    const arrs=[],names=[];exprT=[];
    man.expr.forEach((n,k)=>{const t=ts[k];if(!t)return;exprT.push({name:n,t});const a=new Float32Array(man.n*3);for(let j=0;j<t.k;j++){for(const e of rev[t.ia[j]]){a[e*3]=t.da[j*3]*man.sc*.1;a[e*3+1]=t.da[j*3+1]*man.sc*.1;a[e*3+2]=t.da[j*3+2]*man.sc*.1;}}arrs.push(new THREE.BufferAttribute(a,3));names.push(n);});
    geo.morphAttributes.position=arrs;geo.morphTargetsRelative=true;body.updateMorphTargets();
    names.forEach((n,i)=>{body.morphTargetDictionary[n]=i;});
  }
  /* brows and lashes ride the same expression deltas through their barycentric binding, so a blink closes the lashes and a frown moves the brows */
  function proxyMorphs(p){
    if(!exprT.length)return;const {A,pm,m}=p,dense=new Float32Array(man.nv*3),arrs=[];
    for(const {t} of exprT){dense.fill(0);for(let j=0;j<t.k;j++){const v=t.ia[j]*3;dense[v]=t.da[j*3]*man.sc*.1;dense[v+1]=t.da[j*3+1]*man.sc*.1;dense[v+2]=t.da[j*3+2]*man.sc*.1;}
      const a=new Float32Array(pm.n*3);for(let i=0;i<pm.n;i++){const k=A.pv[i],x=A.ia[k]*3,y=A.ib[k]*3,z=A.ic[k]*3,w0=A.w[k*3],w1=A.w[k*3+1],w2=A.w[k*3+2];for(let c=0;c<3;c++)a[i*3+c]=w0*dense[x+c]+w1*dense[y+c]+w2*dense[z+c];}
      arrs.push(new THREE.BufferAttribute(a,3));}
    m.geometry.morphAttributes.position=arrs;m.geometry.morphTargetsRelative=true;m.updateMorphTargets();
    exprT.forEach((e,i)=>{m.morphTargetDictionary[e.name]=i;});
  }
  function expr(){
    const set=m=>{const inf=m.morphTargetInfluences;if(!inf)return;inf.fill(0);for(const [k,v] of Object.entries(S.expr)){const i=m.morphTargetDictionary&&m.morphTargetDictionary[k];if(i!=null)inf[i]=clamp(v,0,1);}};
    set(body);for(const p of active.values())if(p&&(p.pm.kind==='eyebrows'||p.pm.kind==='eyelashes'))set(p.m);
    JW&&JW.expression();
    /* a face that moves folds: raised brows line the forehead, a frown pinches between them, a smile creases the cheek and the corner of the eye */
    {const e=S.expr,v=k=>clamp(+e[k]||0,0,1),m=(a,b)=>(v(a)+v(b))/2;PL.uniforms.uMove.value.set(m('eyebrows-left-up','eyebrows-right-up')*.9+m('eyebrows-left-inner-up','eyebrows-right-inner-up')*.5,m('eyebrows-left-down','eyebrows-right-down'),Math.max(v('mouth-corner-puller'),v('mouth-elevation')*.6),0);}
  }
  /* ---- materials and decals ----
     Every garment has its own material slot (top, bottom, suit, shoes, hat). A fabric preset sets roughness and a procedural normal map whose repeat is the UV scale.
     A decal is a local PNG, JPEG or WebP placed on the garment's chest UV panel; it is composited into the garment's colour texture (tint baked in, sRGB), so the preview
     and the exported GLB carry the same pixels. The original texture and UVs are never modified. */
  const FABRICS={cotton:{rough:.9,ns:.35,rep:26,pat:'weave'},denim:{rough:.82,ns:.7,rep:34,pat:'twill'},knit:{rough:.95,ns:.8,rep:18,pat:'knit'},leather:{rough:.48,ns:.5,rep:10,pat:'grain'},satin:{rough:.28,ns:0,rep:1,pat:null},
    jersey:{rough:.88,ns:.3,rep:30,pat:'weave'},linen:{rough:.93,ns:.6,rep:20,pat:'linen'},cable:{rough:.95,ns:.8,rep:12,pat:'cable'},rib:{rough:.94,ns:.85,rep:22,pat:'rib'},silk:{rough:.3,ns:.12,rep:8,pat:'weave'},fleece:{rough:.98,ns:.55,rep:14,pat:'terry'},
    mesh:{rough:.7,ns:.8,rep:20,pat:'mesh'},wool:{rough:.96,ns:.55,rep:16,pat:'twill'},cord:{rough:.9,ns:.85,rep:14,pat:'rib'},canvas:{rough:.9,ns:.6,rep:22,pat:'linen'},nylon:{rough:.45,ns:.2,rep:28,pat:'weave'},
    tweed:{rough:.97,ns:.75,rep:12,pat:'tweed'},suede:{rough:.85,ns:.35,rep:14,pat:'terry'},patent:{rough:.18,ns:0,rep:1,pat:null}};
  const normCache=new Map();
  function fabricNormal(pat,auto=false){
    if(!pat)return null;const key=auto?'base:'+pat:pat;if(normCache.has(key))return normCache.get(key);
    const N=128,cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),im=g.createImageData(N,N);
    const h=(x,y)=>{const u=x/N*Math.PI*2,v=y/N*Math.PI*2;
      if(pat==='weave')return Math.sin(u*8)*Math.sin(v*8)*.5+.5;
      if(pat==='twill')return Math.sin((u+v)*10)*.5+.5;
      if(pat==='linen')return Math.sin(u*14+Math.sin(v*3)*.6)*Math.sin(v*12+Math.sin(u*3)*.6)*.4+.5;
      if(pat==='rib')return Math.sin(u*10)*.5+.5;
      if(pat==='terry')return (Math.sin(u*21)*Math.sin(v*23)+Math.sin(u*37+v*11))*.2+.5;
      if(pat==='mesh')return Math.max(Math.abs(Math.sin(u*8)),Math.abs(Math.sin(v*8)))*.7+.1;
      if(pat==='tweed')return (Math.sin(u*9+v*3)*Math.sin(v*9-u*3)*.5+Math.sin(u*31)*Math.sin(v*29)*.3)*.5+.5;
      if(pat==='knit')return Math.abs(Math.sin(u*6+Math.sin(v*6)*1.4))*.8+.2;
      return (Math.sin(u*13)*Math.sin(v*11)+Math.sin(u*29+v*7)*.6)*.25+.5;};
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=h(x+1,y)-h((x-1+N)%N,y),dy=h(x,y+1)-h(x,(y-1+N)%N),l=Math.hypot(dx*4,dy*4,1),o=(y*N+x)*4;
      im.data[o]=((-dx*4/l)*.5+.5)*255;im.data[o+1]=((-dy*4/l)*.5+.5)*255;im.data[o+2]=((1/l)*.5+.5)*255;im.data[o+3]=255;}
    g.putImageData(im,0,0);const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;if(auto)t.repeat.set(32,32);normCache.set(key,t);return t;
  }
  const decalImgs=new Map();
  function decalImage(src){
    if(!decalImgs.has(src)){const im=new Image();const rec={im,ready:false};im.onload=()=>{rec.ready=true;try{c.onTex&&c.onTex();}catch(e){}applyMaterials();};im.src=src;decalImgs.set(src,rec);}
    return decalImgs.get(src);
  }
  const slotMesh=slot=>active.get(slot)?.m||gm.get(slot)?.m;
  /* the UV rectangle of the front of the chest: vertices at chest height, near the centre line, facing forward */
  function chestPanel(m){
    const g=m.geometry,p=g.attributes.position.array,nr=g.attributes.normal.array,uvs=g.attributes.uv.array,H=measure.stature||1.7;
    let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9,n=0;
    for(let i=0;i<p.length/3;i++){const x=p[i*3],y=p[i*3+1];if(Math.abs(x)<.13&&y>H*.66&&y<H*.8&&nr[i*3+2]>.35){const u=uvs[i*2],v=uvs[i*2+1];u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);n++;}}
    return n>8?{u0,u1,v0,v1}:null;
  }
  function applyMaterials(){
    CH&&CH.set(S.chains);extrasSet();
    const sl=['top','bottom','outer','suit','shoes','hat','gloves'];
    for(const slot of sl){const m=slotMesh(slot);if(!m)continue;const mat=m.material,cfg=(S.mat&&S.mat[slot])||{},f=FABRICS[cfg.fabric]||null;
      const col=slot==='outer'?S.outer.color:slot==='top'?S.top.color:slot==='bottom'?S.bottom.color:slot==='suit'?S.suit.color:slot==='shoes'?S.shoes.color:slot==='gloves'?(S.gloves||{}).color:S.head.color;
      mat.roughness=cfg.rough!=null?cfg.rough:(f?f.rough:mat.roughness);
      const textile=!f&&['top','outer','bottom','suit'].includes(slot);
      const pat=f?(f.pat==='weave'&&cfg.fabric==='jersey'?'knit':f.pat):textile?(/jean|trouser/.test(m.name)?'twill':/tee|shirt|jumper|sweat|hood/i.test(m.name)?'knit':'weave'):null,drawn=mat.cloth&&(PL.on||pat==='cable')&&CLOTH_PATTERNS[pat]; /* thread the shader can draw needs no bump picture */
      if(mat.cloth){const U=mat.cloth;U.clPat.value=drawn||0;U.clSize.value=(f?({denim:1.5,knit:3,rib:1.3,wool:1.8,canvas:1.5,cord:1.6,silk:.6}[cfg.fabric]||1):1)/(cfg.uv||1);U.clMM.value=mat.clothMM||(mat.clothMM=uvMillimetres(m.geometry));if(!mat.clothUp)U.clUp.value.set(...(mat.clothUp=uvUpright(m.geometry)));{const pt=cfg.print?printTexture(THREE,cfg.print,col):null;U.clPrintT.value=pt;U.clPrint.value=pt?PRINTS[cfg.print].tile*(cfg.printSize||1):0;}{const bk=cfg.block&&BLOCKS[cfg.block.mode];U.clBlk.value=bk&&bk.n&&slot!=='shoes'?bk.n:0;if(bk&&bk.n)U.clBlkC.value.set(cfg.block.color||'#f2efe8');U.clWet.value=S.wet||0;}U.clFold.value=({leather:.4,denim:.8,canvas:.6,silk:1.5}[cfg.fabric]||1);creaseJoints(active.get(slot));U.clFuzz.value=({silk:.3,nylon:.2,knit:1.6,wool:1.8}[cfg.fabric]??1);}
      const nm=drawn?null:f?fabricNormal(f.pat):textile?fabricNormal(/jean|trouser/.test(m.name)?'twill':'weave',true):null;if(nm!==mat.normalMap){mat.normalMap=nm;mat.needsUpdate=true;}
      if(nm&&textile){mat.normalScale.set(.085,.085);}else if(nm){const r=(f.rep||1)*(cfg.uv||1);nm.repeat.set(r,r);mat.normalScale.set(f.ns,f.ns);}
      const p=active.get(slot),base=p&&p.baseMap?p.baseMap:null;
      if(mat.cloth&&slot!=='shoes'){const L=mat.cloth.clLift;L.value=1;if(base&&(cfg.print||cfg.block||col&&col.toLowerCase()!=='#ffffff')&&!/^cut_/.test(p.id)){const v=pictureLight(base.image,m.geometry);if(v!=null)L.value=v<.24?Math.min(60,.50/Math.max(.006,v)):1;else if((p.liftTry=(p.liftTry||0)+1)<20)setTimeout(applyMaterials,350);}}
      const dc=S.decal&&(S.decal.slot===slot)&&(S.decal.img||ART[S.decal.art])?S.decal:null;
      if(dc){
        const rec=dc.img?decalImage(dc.img):{im:artCanvasOf(dc.art),ready:true},panel=chestPanel(m);
        if(rec.ready&&panel){
          const SZ=1024,cv=m.userData.decalCanvas||hide(m.userData,'decalCanvas',document.createElement('canvas'));cv.width=cv.height=SZ;const g=cv.getContext('2d');
          g.fillStyle='#ffffff';g.fillRect(0,0,SZ,SZ);const bi=base&&base.image&&base.image.width?base.image:null;if(bi)g.drawImage(bi,0,0,SZ,SZ);
          g.globalCompositeOperation='multiply';g.fillStyle=col||'#ffffff';g.fillRect(0,0,SZ,SZ);g.globalCompositeOperation='source-over';
          const pw=(panel.u1-panel.u0)*SZ,ph=(panel.v1-panel.v0)*SZ,cx=(panel.u0+(panel.u1-panel.u0)*dc.x)*SZ,cy=(1-(panel.v0+(panel.v1-panel.v0)*(1-dc.y)))*SZ;
          const iw=rec.im.naturalWidth||rec.im.width,ih=rec.im.naturalHeight||rec.im.height,w=pw*dc.scale,hh=w*ih/iw;
          g.save();g.translate(cx,cy);g.rotate(dc.rot*Math.PI/180);g.globalAlpha=dc.opacity;g.drawImage(rec.im,-w/2,-hh/2,w,hh);g.restore();
          if(!m.userData.decalTex){const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;hide(m.userData,'decalTex',t);}
          m.userData.decalTex.needsUpdate=true;mat.map=m.userData.decalTex;if(mat.cloth&&mat.cloth.clBlk.value){const q=new THREE.Color(col||'#ffffff'),l=q.r*.3+q.g*.59+q.b*.11,B=mat.cloth.clBlkC.value;Object.defineProperty(mat.cloth,'clBlkRaw',{value:B.clone(),configurable:true,enumerable:false});B.multiplyScalar(1/Math.max(.35,Math.min(1,l)));}mat.color.set('#ffffff');mat.needsUpdate=true;continue;
        }
      }
      mat.map=base||(slot==='top'||slot==='bottom'?null:mat.map);if(m.userData.decalTex&&mat.map===m.userData.decalTex)mat.map=base;mat.color.set(col||'#ffffff');mat.needsUpdate=true;
    }
  }
  /* local image files only: type, size and a real decode are checked; large images are scaled down. Returns a data URL or throws a message that says how to fix it. */
  async function loadDecalFile(file){
    if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))throw new Error('Use a PNG, JPEG or WebP image.');
    if(file.size>4*1048576)throw new Error('That image is over 4 MB. Resize it and try again.');
    let bmp;try{bmp=await createImageBitmap(file);}catch(e){throw new Error('That file could not be read as an image.');}
    const k=Math.min(1,768/Math.max(bmp.width,bmp.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(bmp.width*k));cv.height=Math.max(1,Math.round(bmp.height*k));
    cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);return cv.toDataURL('image/png');
  }
  function setDecal(d){S.decal=d?{slot:d.slot||'top',...(d.art?{art:d.art}:{img:d.img}),x:d.x??.5,y:d.y??.5,scale:d.scale??.5,rot:d.rot??0,opacity:d.opacity??1}:null;applyMaterials();}
  /* ---- applying ---- */
  /* ---- shape: composed from an immutable snapshot of the look, so a slider moved mid-load never mixes two states ---- */
  const compose=(W)=>{const out=new Float32Array(baseP);for(const [n,w] of W){const t=cache.get(n);if(!t)continue;const s=w*man.sc;for(let i=0;i<t.k;i++){const v=t.ia[i]*3,d=i*3;out[v]+=t.da[d]*s;out[v+1]+=t.da[d+1]*s;out[v+2]+=t.da[d+2]*s;}}return out;};
  const statureOf=Pp=>{let mn=1e9,mx=-1e9;for(let i=0;i<man.nvBody;i++){const y=Pp[i*3+1];if(y<mn)mn=y;if(y>mx)mx=y;}return (mx-mn)*.1;};
  const HLO=0,HHI=1;
  const ensure=snap=>Promise.all([...weights(snap).keys()].map(load));
  const measure={stature:0,reach:[0,0],clamped:false,version:0};
  /* Stature is a measured, neutral standing height. When the look asks for a height in cm the height macro is solved (bisection, the response is monotonic)
     so the figure keeps exactly that stature through age, muscle and weight changes. */
  async function solveStature(snap){
    await Promise.all([ensure({...snap,height:HLO}),ensure({...snap,height:HHI})]);
    const f=h=>statureOf(compose(weights({...snap,height:h}))),T=snap.stature/100,lo=f(HLO),hi=f(HHI);
    measure.reach=[lo,hi];measure.clamped=T<lo||T>hi;
    if(T<=lo)return HLO;if(T>=hi)return HHI;
    let a=HLO,b=HHI;for(let k=0;k<20;k++){const m=(a+b)/2;if(f(m)<T)a=m;else b=m;}return (a+b)/2;
  }
  let busy=0,again=false,cur=null;
  /* coalescing: calls made while a rebuild runs set a flag and share the running promise, which resolves only after the last snapshot is applied */
  /* ---- adult anatomy proxy (male, unclothed view only) ----
     The CC0 base mesh has no genital geometry (its genital targets move helper vertices that are not in the body), so the unclothed male view gets a small procedural form: shaft with a glans, and a scrotum
     with two testes. It is rigid under the root bone, uses the skin colour, and only exists while isNude() is true and the body is male. Sizes are averages for a relaxed adult, scaled by the three
     genital sliders. Approximated, not scanned. */
  let gp=null;
  function genProxy(snap){
    const on=isNude(snap)&&snap.gender>.5;
    if(!on){if(gp)gp.visible=false;return;}
    const Pp=body.geometry.attributes.position.array,nvB=Math.min(man.nvBody,Pp.length/3);let cy=1e9,cz=0;const pr=new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(skeleton.boneInverses[0]).invert());
    for(let i=0;i<nvB;i++){const x=Pp[i*3],y=Pp[i*3+1],z=Pp[i*3+2];if(Math.abs(x)<.012&&z>pr.z&&y<pr.y+.02&&y>pr.y-.2&&y<cy){cy=y;cz=z;}}
    if(cy>1e8)return;
    let zf=cz;{const ay=cy+.05;for(let i=0;i<nvB;i++){if(Math.abs(Pp[i*3])<.014&&Math.abs(Pp[i*3+1]-ay)<.012&&Pp[i*3+2]>zf)zf=Pp[i*3+2];}}
    const k=v=>Math.max(-1,Math.min(1,v||0)),len=k(snap.detail['genitals/penis-length-decr-incr']),circ=k(snap.detail['genitals/penis-circ-decr-incr']),tes=k(snap.detail['genitals/penis-testicles-decr-incr']);
    const sc=(snap.stature||170)/170,L=.088*sc*(1+.3*len),R=.0155*sc*(1+.25*circ),T=1+.2*tes;
    if(gp){gp.parent&&gp.parent.remove(gp);gp.traverse(o=>{o.geometry&&o.geometry.dispose();});}
    gp=new THREE.Group();gp.name='AdultAnatomy';
    const mat=skin.clone();mat.map=null;mat.color.set(snap.skin);mat.color.multiply(new THREE.Color(.9,.64,.57));mat.roughness=.62;
    const prof=[];const N=18;for(let i=0;i<=N;i++){const t=i/N;let r;
      if(t<.8)r=R*(1.06-.14*t);else if(t<.86)r=R*(.93+.3*Math.sin((t-.8)/.06*Math.PI/2)*1);else r=R*1.2*Math.cos((t-.86)/.14*Math.PI/2);
      prof.push(new THREE.Vector2(Math.max(r,1e-4),-t*L));}
    prof.unshift(new THREE.Vector2(1e-4,.004));const shaft=new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(),28),mat);shaft.name='Shaft';
    const dir=new THREE.Vector3(0,-.82,.57).normalize(),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,-1,0),dir);shaft.quaternion.copy(q);shaft.position.set(0,0,-.004);
    const sac=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),mat);sac.name='Scrotum';sac.scale.set(.03*T*sc,.034*T*sc,.027*T*sc);sac.position.set(0,-.03*sc,-.02*sc);
    const tl=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),mat),tr=tl.clone();tl.name='Testis.L';tr.name='Testis.R';for(const [m,sx] of [[tl,1],[tr,-1]]){m.scale.set(.0165*T*sc,.0215*T*sc,.0175*T*sc);m.position.set(.0135*sx*sc,-.036*sc,-.02*sc);m.rotation.z=.12*sx;}
    gp.add(sac,tl,tr,shaft);gp.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    /* root-bone local frame: bind-space point -> bone space through the inverse bind matrix */
    const anchor=new THREE.Vector3(0,cy+.04,zf-.022),B=new THREE.Matrix4().multiplyMatrices(skeleton.boneInverses[0],new THREE.Matrix4().makeTranslation(anchor.x,anchor.y,anchor.z));
    gp.matrixAutoUpdate=false;gp.matrix.copy(B);gp.matrixWorldNeedsUpdate=true;gp.visible=true;rootBone.add(gp);
  }
  let HG=null,gTimer=0,SK=null,baseTexObj=null;
  function groomSoon(now){if(!HG)return;clearTimeout(gTimer);gTimer=setTimeout(()=>HG.update(!!now).catch(e=>console.warn('groom failed',e)),now?30:260);}
  function apply(){
    if(busy){again=true;return cur;}busy=1;
    cur=(async()=>{try{do{again=false;const snap=structuredClone(S);const ab=anatomyBase(S);if(ab)for(const kk in ab)snap.detail[kk]=(snap.detail[kk]||0)+ab[kk];
      {const ib=identityBase(S);for(const t in ib){const id=tailId(t);if(id)snap.detail[id]=clamp((snap.detail[id]||0)+ib[t],-1.6,1.6);}}
      if(snap.stature)snap.height=await solveStature(snap);
      await Promise.all([ensure(snap),loadFitRefs()]);
      P=compose(weights(snap));if(Object.keys(snap.detail).some(k=>k.startsWith('sh/')))applyShapers(P,snap.detail,{avg,bones:man.bones,boneIdx,nvBody:man.nvBody});if(snap.stature)S.height=snap.height;
      measure.stature=statureOf(P);measure.version++;
      rebuild();applySkin();ground();genProxy(snap);groomSoon();}while(again);}finally{busy=0;}hooks.body&&hooks.body();return true;})();
    return cur;
  }
  /* base body presets replace the old gender slider; a blended legacy value is kept only for looks saved before */
  const STATURE_DEFAULT={male:171,female:159};
  function setBase(b){const was=S.base;S.base=b==='female'?'female':'male';S.gender=S.base==='male'?1:0;if(was!==S.base){const o=defaultOutfit(was),n=defaultOutfit(S.base);/* an untouched default outfit follows the base */ if(S.top&&S.top.style===o.top.style)S.top={...S.top,style:n.top.style};if(S.bottom&&S.bottom.style===o.bottom.style)S.bottom={...S.bottom,style:n.bottom.style};}if(!S.statureUser)S.stature=STATURE_DEFAULT[S.base];}
  function setStature(cm){S.stature=Math.round(cm*10)/10;S.statureUser=true;}
  /* anatomical pose data -> bones. No grounding and no hook: pose() and the live motions (hx/motion-live.js) both use it */
  const restHead=n=>{const i=boneIdx.get(n);return i==null?null:Hd[i];};
  function hands(h,hR,add=0){applyHand(restHead,setBoneEuler,'L',h,add);applyHand(restHead,setBoneEuler,'R',hR||h,add);}
  function applySpec(A){
    for(const q of pq)q.identity();
    anatomicalPose({bones,setBoneEuler,frames:()=>({Yax})},A.j);
    if(A.root)setBoneEuler('root',A.root[0],A.root[1],A.root[2]);
    if(!A.technical)hands(A.hand,A.handR);
  }
  function pose(name){
    S.pose=name;const A=name==='Custom'&&S.customPose?S.customPose:Object.hasOwn(ANAT,name)?ANAT[name]:null;
    if(A)applySpec(A);
    else{for(const q of pq)q.identity();for(const [k,v] of Object.entries(POSES[name]||{})){const i=boneIdx.get(k);if(i!=null)pq[i].setFromEuler(new THREE.Euler(v[0],v[1],v[2],'XYZ'));}}
    applyPoseQ();rig.updateMatrixWorld(true);ground();if(A&&A.lift){root.position.y+=A.lift;root.updateMatrixWorld(true);}hooks.pose&&hooks.pose(name);
  }
  /* pose one bone with an Euler in rest-world axes (what FIRST LIGHT's procedural animation uses); the canonical local rotation is derived from it */
  const _e=new THREE.Euler();
  function setBoneEuler(b,x,y,z){const i=typeof b==='string'?boneIdx.get(b):bones.indexOf(b);if(i==null||i<0)return;pq[i].setFromEuler(_e.set(x,y,z,'XYZ'));setBoneQ(i);}
  /* mean colour of a photographic skin, once per file */
  const meanSkin=new Map(),meanOf=img=>{let m=meanSkin.get(img.src);if(m)return m;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,64,64);const D=g.getImageData(0,0,64,64).data;let a=0,b=0,d=0,n=0;for(let i=0;i<D.length;i+=4)if(D[i]+D[i+1]+D[i+2]>60){a+=D[i];b+=D[i+1];d+=D[i+2];n++;}m=n?[a/n,b/n,d/n]:[200,160,140];meanSkin.set(img.src,m);return m;};
  const skinKey=()=>[baseTexObj?baseTexObj.uuid:'',S.skinFit?S.skin:''].join('/');let bakedKey='',bakingKey='';
  function applySkin(){
    let id=S.skinTex;
    if(id==='auto'){const g=S.gender>.5?'male':'female',a=S.age<.6?'young':S.age<.8?'middleage':'old',rk=Object.entries(S.race).sort((x,y)=>y[1]-x[1])[0][0],has=n=>lib.skins.some(x=>x.id===n);
      id=a+'_'+rk+'_'+g;if(!has(id))id='young_'+rk+'_'+g;if(!has(id))id='young_caucasian_'+g;}
    const e=id==='none'?null:lib.skins.find(x=>x.id===id);
    if(!e){skin.map=null;skin.color.set(S.skin);}else{skin.map=getTex(base+'a/'+e.tex);skin.color.setRGB(S.tone,S.tone,S.tone);}
    baseTexObj=e&&skin.map?skin.map:null;
    const bi=baseTexObj&&baseTexObj.image;
    if(SK&&SK.baked.map&&bakedKey!==skinKey()&&bi&&bi.width){ /* the finished skin takes a second or two to bake: until then the plain photograph, tinted, already shows the right person */
      skin.map=baseTexObj;skin.roughnessMap=null;if(S.skinFit){const m=meanOf(bi),t=new THREE.Color(S.skin),b=new THREE.Color().setRGB(m[0]/255,m[1]/255,m[2]/255,THREE.SRGBColorSpace);skin.color.setRGB(S.tone*t.r/Math.max(.01,b.r),S.tone*t.g/Math.max(.01,b.g),S.tone*t.b/Math.max(.01,b.b));}
    }else if(SK&&SK.baked.map&&SK.needBake(S)){skin.map=SK.baked.map;skin.roughnessMap=SK.baked.rough;skin.color.setRGB(S.tone,S.tone,S.tone);}else skin.roughnessMap=null;
    JW&&JW.set(S,{skinI,skinW});CH&&CH.set(S.chains);extrasSet();
    portraitSkin();skin.needsUpdate=true;SK&&SK.schedule(e&&baseTexObj&&!(baseTexObj.image&&baseTexObj.image.width)?900:350);
  }
  function portraitSkin(){
    const N=PL.tier==='Cinematic'?1024:512;if(PL.on&&!PL.tex[N])PL.tex[N]=skinDetailTex(THREE,N);
    const U=PL.uniforms,hair=S.hair||{},hasHair=!S.liveHair&&!!specFor(hair.style),pos=geo.attributes.position;
    // Roots are part of the hairstyle on Low as well. Compute ear coordinates only when the actual shape changes.
    if((PL.on||hasHair)&&(PL.zonePos!==pos||PL.zoneVersion!==pos.version)){
      const L=boneByName('eye.L'),R=boneByName('eye.R');if(L&&R){skinZones(THREE,geo,Hd[boneIdx.get('eye.L')],Hd[boneIdx.get('eye.R')],vmap,FB);PL.zonePos=pos;PL.zoneVersion=pos.version;PL.beardKey='';}
    }
    U.uScalp.value=hasHair?1:0;
    if(hasHair){const s=specFor(hair.style),fx=hair.fx||{},ln=lineOf(fx.line||'Natural',S.base),row=['cornrows','box','knots'].includes(s?.special),fade=s?.fade;
      U.uLine.value.set(ln[0]+(fx.lineH||0)*.18,ln[1],ln[2],ln[3]);U.uLine2.value.set(ln[4],-.28-.5*Math.max(s?.sb||0,fx.sideburn||0));
      const cardPart=isGroom(hair.style)&&(PL.tier==='Low'||hair.render==='cards')?(S.seed%2?1:-1):(s?.partSide||1);
      U.uPart.value.set(cardPart*(fx.part??(s?.part>=.9?.55:s?.part>=.3?.18:0)),s?.special==='mohawk'?-1:s?.flow==='side'&&!s?.special&&s.top>4?1:0);
      if(fade&&fade[0]<2.5&&!row){const f=clamp((fade[0]-.1)/1.7,0,1);U.uFade.value.set(fade[1]-.6-(s.lift>5?.1:0),fade[1]+(s.lift>5?.1:.6),Math.max(.3,.62*f*f*(3-2*f)));}else U.uFade.value.set(0,1,1);
      U.uScalp.value=row?.30:1;U.uScalpCol.value.set(hair.root||(hair.color&&hair.color!=='#ffffff'?hair.color:'#3b2417')).multiplyScalar(PL.scalpK);
    }
    inkPaint();
    if(PL.on){U.uDet.value=PL.tex[N];U.uTexN.value=N;U.uSp.value=N/(TILE_M*1000/PORE_SPACING_MM);U.uDetail.value=1;U.uSss.value=1;skin.roughness=.56;skin.sheen=.14;skin.clearcoat=.1;skin.clearcoatRoughness=.36;skinPaint();
    }
    fuzz();
    if(PL.on);else{U.uDetail.value=0;U.uSss.value=0;skin.roughness=.55;skin.sheen=.6;skin.clearcoat=.06;}
  }
  /* body hair: men have some unless told otherwise. Grown again only when the shape, the clothes or the amount changes */
  let FZ=null;function fuzz(){const X=S.skinx||{},male=(S.gender??.5)>.5,am=clamp(X.bodyHair??(male&&S.age>.3?.38:0),0,1),most=PL.on?Math.round((PL.fuzz??1)*17000):0,cu=geo.attributes.clothUnder,key=[geo.attributes.position.version,geo.index.uuid||geo.index.count,geo.index.count,cu?cu.version+'/'+cu.array.length:0,tuck.version,am,male,most].join();
    if(!am||most<50){if(FZ){root.remove(FZ);FZ.geometry.dispose();FZ.material.dispose();FZ=null;}return;} /* nobody keeps the last body's hair, not even hidden */
    if(!FZ){FZ=new THREE.SkinnedMesh(new THREE.BufferGeometry(),fuzzMaterial(THREE));FZ.name='BodyHair';FZ.frustumCulled=false;FZ.userData.noExport=true;FZ.renderOrder=1;root.add(FZ);FZ.bind(skeleton,new THREE.Matrix4());FZ.receiveShadow=true;}
    const c=X.bodyHairColor||(S.brows&&S.brows.color!=='#ffffff'&&S.brows.color)||'#2a1b12';FZ.material.color.set(c).multiplyScalar(.75);
    if(FZ.userData.key!==key){FZ.userData.key=key;const g=growBody(THREE,geo,{amount:am,most,seed:(S.seed||1)*7+3,female:!male,frames:armFrames(n=>Hd[boneIdx.get(n)].clone())});FZ.geometry.dispose();if(g)FZ.geometry=g;FZ.userData.empty=!g;}
    FZ.visible=!FZ.userData.empty;}
  /* tattoos: where they sit is a few numbers, so moving or turning one is free; the shared picture is only drawn again when a design changes */
  const inkFrames=()=>{const pos=n=>{const i=boneIdx.get(n);return i==null?null:Hd[i].clone();},a=pos('eye.L'),b=pos('eye.R'),eye={em:a.clone().add(b).multiplyScalar(.5),ip:a.distanceTo(b)||.06},L=(S.tattoos||[]).filter(t=>t&&t.on!==false&&PLACEMENTS[t.place]).slice(0,8);return{list:L,frames:L.map(t=>inkFrame(THREE,t,PLACEMENTS[t.place],pos,eye))};};
  let armTex=null;const ss01=v=>{const t=clamp((v-.35)/.4,0,1);return t*t*(3-2*t);};
  function inkPaint(){const U=PL.uniforms;if(!PL.on){U.uInkN.value=0;return;}
    if(!armTex){armTex=armChart(THREE);}U.uArmTex.value=armTex;armFrame(THREE,U,n=>{const i=boneIdx.get(n);return i==null?null:Hd[i].clone();});
    const X=S.skinx||{},m=S.muscle??.5,w=clamp(1.5-(S.weight??.5)*1.1,.3,1.1);U.uBody.value.set((X.veins??.3)*(.35+1.15*m)*w,(.12+.95*m)*w,ss01(S.gender??.5),1);
    const {list,frames}=inkFrames(),res=PL.inkRes||2048,img=t=>imgInk(t,X.imgs),key=res+list.map(t=>inkSlot(t)+(t.design==='img'?!!img(t):'')).join();
    if(!list.length){U.uInkN.value=0;if(!U.uInk.value)U.uInk.value=armTex;return;}
    if(PL.inkKey!==key){PL.inkKey=key;const A=inkAtlas(list,res,img),t=new THREE.CanvasTexture(A.canvas);t.colorSpace=THREE.NoColorSpace;t.flipY=false;t.premultiplyAlpha=true;t.anisotropy=8;PL.inkRects=A.rects;if(U.uInk.value&&U.uInk.value!==armTex)U.uInk.value.dispose();U.uInk.value=t;}
    inkApply(U,frames,PL.inkRects);}
  /* makeup, freckles, moles and beard shadow go to the shader as numbers, so a slider answers in the same frame and nothing is limited by the size of a texture */
  function skinPaint(){
    if(!PL.on)return;const U=PL.uniforms,X=S.skinx||{},mu=X.makeup||{},hex=(u,v,d)=>{try{u.value.set(v||d);}catch(e){u.value.set(d);}};
    hex(U.uLipCol,mu.lip,'#b2605f');U.uLip.value.set(X.lips??.5,mu.lip?mu.lipAmt||0:0,mu.lipGloss||0,0);
    hex(U.uFreckCol,X.freckleColor,'#8a4a2a');U.uFreck.value=clamp(X.freckles||0,0,1);
    /* age 25 = .5 on the age slider, 90 = 1; lines start in the thirties unless the wrinkle slider says otherwise */
    {const y=S.age<=.5?1+S.age*48:25+(S.age-.5)*130,t=clamp((y-34)/38,0,1);U.uLife.value.set(X.wrinkles==null||X.wrinkles==='auto'?t*t*(3-2*t):clamp(+X.wrinkles||0,0,1),clamp(X.sun||0,0,1),clamp(X.sweat||0,0,1),0);}
    const mk=(S.seed||1)+'/'+(X.moles||0);if(PL.moleKey!==mk){PL.moleKey=mk;let s=((S.seed||1)*2654435761+77)>>>0,n=0;const r=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;},want=Math.min(10,Math.round((X.moles||0)*10));
      for(let k=0;k<4000&&n<want;k++){const i=Math.floor(r()*man.n)*3,x=FB[i],y=FB[i+1],z=FB[i+2],ax=Math.abs(x);if(y<-3||y>1||z<-.7||ax>1.25||Math.hypot(ax-.5,y)<.32||(ax<.55&&y<-.85&&y>-1.35)||y<-1.9&&r()<.7)continue;U.uMole.value[n++].set(x,y,z,.7+1.5*r()*r());}U.uMoleN.value=n;}
    const bd=S.beard||{},spec=isBeard(bd.style)?BEARD_BY_ID[bd.style.slice(2)]:null,bk=(spec?spec.id:'')+'/'+PL.zoneVersion;
    if(PL.beardKey!==bk){PL.beardKey=bk;const o=beardMask.array,f=geo.attributes.faceCoord,z=geo.attributes.skinZone;if(spec&&f&&z)for(let i=0;i<man.n;i++){const y=FB[i*3+1];o[i]=y<.2&&y>-2.6?faceDensityAt(spec,FB[i*3],y,FB[i*3+2],z.getW(i)):0;}else o.fill(0);beardMask.needsUpdate=true;}
    hex(U.uBeardCol,bd.root||bd.color,'#3b2417');U.uBeardCol.value.multiplyScalar(.42);
    if(spec){const L=spec.len;U.uBeardK.value.set(L<.25?.2:L<.6?.34:.8,L<.6?.85:.5);}else U.uBeardK.value.set(0,0);
  }
  function setTier(t){PL.tier=['Low','High','Cinematic'].includes(t)?t:'High';PL.on=PL.tier!=='Low';portraitSkin();skin.needsUpdate=true;eyes.draw&&eyes.draw();for(const m of eyeShells)m.visible=PL.on;PL.eye.uPar.value=PL.on?1:0;}
  /* skin under hair is tinted with the hair colour times k (the strand hair module asks for a darker .3 so the scalp never shows grey between strands) */
  function scalpDark(k){PL.scalpK=k;if(PL.on)portraitSkin();}
  function setPortraitLook(on){setTier(on?(PL.tier==='Low'?'High':PL.tier):'Low');}
  /* pupil size follows the light: the editor calls this with a scale (about .7 in bright light to 1.2 in dim) */
  function setPupilScale(k){PL.eye.uEye.value.z=Math.max(.5,Math.min(1.4,k));}
  function ground(){root.position.y=0;root.updateMatrixWorld(true);try{const bb=new THREE.Box3().setFromObject(body,true);if(isFinite(bb.min.y))root.position.y=-bb.min.y;}catch(e){}}
  function setSkin(c){S.skin=c;applySkin();SK&&SK.schedule(200);}
  function setTone(v){S.tone=v;applySkin();}
  function setEye(c){S.eye=c;eyes.draw&&eyes.draw();}
  function set(path,v){const a=path.split('.');let o=S;for(let i=0;i<a.length-1;i++)o=o[a[i]]=o[a[i]]||{};o[a[a.length-1]]=v;}
  /* looks saved before the rework are migrated, never dropped: retired procedural items map to their nearest real replacement, the old continuous gender is kept */
  const MIGRATE={hair:{o4saken_chinesebob01:'toigo_blunt_bob',afro01:'short02',buzz:'short03',bun:'ponytail01',mohawk:'short02'},head:{balaclava:'none',beanie:'none',mask:'none',headband:'none'},neck:{scarf:'none'},shoes:{sneaker:'shoes05'}};
  function load2(state){
    const st=structuredClone(state||{});const legacy=!('base' in st);
    if(!('wear' in st))delete S.wear;
    if(!('liveHair' in st))delete S.liveHair;
    if(!('customPose' in st))delete S.customPose;if(!('hairLive' in st))delete S.hairLive;
    if(!('anat' in st))st.anat=0;if(!('asym' in st))st.asym=0; /* characters saved before the natural anatomy layer keep their exact shape */
    Object.assign(S,structuredClone(DEFAULT),st);
    if(legacy){S.base=S.gender>=.5?'male':'female';S.stature=st.stature||null;S.statureUser=!!S.stature;}
    /* wardrobe v2: procedural cuts are gone. A character saved with one gets the nearest real garment; a look with no outfit gets the real default for its base. */
    if(!('top' in st)&&!('bottom' in st)&&!('suit' in st)){const d=defaultOutfit(S.base);S.top=d.top;S.bottom=d.bottom;S.wardrobeV=WARDROBE_V;}
    const wm=migrateWardrobe(S,new Set(lib.clothes.map(x=>x.id)));
    S.migrated=wm.slice();for(const slot of Object.keys(MIGRATE)){const m=MIGRATE[slot][S[slot].style];if(m!==undefined){S.migrated.push(slot+':'+S[slot].style+'>'+m);S[slot].style=m;}}
    if(!isLib(S.hair.style)&&!isGroom(S.hair.style))S.hair.style='short01';if(!S.beard)S.beard={style:'none',color:S.hair.color};if(S.shoes.style!=='none'&&!isLib(S.shoes.style))S.shoes.style='none';
    applySkin();setEye(S.eye);
  }
  /* ---- versioned character file (.n0character): the editable look plus what is needed to rebuild it, with the licence of every shipped asset ---- */
  const CHAR_FORMAT='n0character',CHAR_VERSION=3;
  function licenseOf(id){for(const k of ['hair','clothes','eyebrows','eyelashes']){const e=lib[k].find(x=>x.id===id);if(e)return {id,kind:k,author:e.author,source:e.source,license:e.license||(/culturalibre/.test(id)?'see assets/human/library.json':'CC0-1.0'),tags:e.tags||[]};}return null;}
  function exportCharacter(){
    const S2=structuredClone(S);const used=[S2.hair.style,S2.brows.style,S2.lashes?'eyelashes02':null,S2.suit.style,S2.shoes.style,S2.head.style,S2.top.style,S2.bottom.style,S2.glasses.style].filter(x=>x&&x!=='none').map(licenseOf).filter(Boolean);
    return {format:CHAR_FORMAT,version:CHAR_VERSION,
      base:{asset:'makehuman-base-hm08',sha:man.sha,license:'CC0-1.0',bodyPreset:S2.base},
      morphology:{stature_cm:S2.stature,measured_stature_m:+measure.stature.toFixed(4),ageYears:+ageYears(S2.age).toFixed(1),muscle:S2.muscle,weight:S2.weight,proportions:S2.prop,ancestry:S2.race,face:S2.detail},
      rig:{profile:'makehuman-default-163',frames:'canonical-v1',poseSpace:'rest-world-euler',boneCount:bones.length},
      wardrobe:{hair:S2.hair,brows:S2.brows,lashes:S2.lashes,suit:S2.suit,top:S2.top,bottom:S2.bottom,shoes:S2.shoes,headwear:S2.head,glasses:S2.glasses},
      materials:{slots:S2.mat,skin:{tex:S2.skinTex,tone:S2.tone,flat:S2.skin},eye:S2.eye},decals:S2.decal?[S2.decal]:[],groom:S2.liveHair||null,cloth:S2.wear||null,
      animation:{living:!!S2.living,pose:S2.pose,expression:S2.expr},look:S2,assets:used,gear:hooks.gearExport?hooks.gearExport():null};
  }
  function validateCharacter(o){
    const e=[];if(!o||o.format!==CHAR_FORMAT)e.push('Not an n0ise character file.');else{if(!(o.version>=1&&o.version<=CHAR_VERSION))e.push('Unsupported character version '+o.version+'.');if(!o.look||typeof o.look!=='object')e.push('The file has no look to load.');
      if(o.decals&&o.decals.some(d=>typeof d.img!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(d.img)))e.push('A decal is not an inline PNG, JPEG or WebP image.');}
    return e;
  }
  async function importCharacter(o){const e=validateCharacter(o);if(e.length)throw new Error(e[0]);load2(o.look);await apply();await outfit();pose(S.pose);expr();hooks.gearImport&&hooks.gearImport(o.gear||null);return true;}
  /* runtime gate used before a character is allowed into gameplay: finite rig, normalised weights, nothing stranded on the root bone */
  function validate(){
    const errs=[];rig.updateMatrixWorld(true);
    for(const b of bones){const e=b.matrixWorld.elements;for(let i=0;i<16;i++)if(!isFinite(e[i])){errs.push('non-finite bone '+b.name);break;}}
    for(const m of [body,...[...active.values()].map(p=>p.m),...[...gm.values()].map(g=>g&&g.m)]){if(!m)continue;const w=m.geometry.attributes.skinWeight.array,ix=m.geometry.attributes.skinIndex.array;let bad=0,rb=0;
      for(let i=0;i<w.length/4;i++){const s2=w[i*4]+w[i*4+1]+w[i*4+2]+w[i*4+3];if(!(Math.abs(s2-1)<.02))bad++;if(ix[i*4]===0&&w[i*4]>.95)rb++;}
      if(bad)errs.push(m.name+': '+bad+' unnormalised weights');if(rb>w.length/4*.05)errs.push(m.name+': '+rb+' vertices on the root bone');}
    if(!(measure.stature>1.2&&measure.stature<2.5))errs.push('stature '+measure.stature);
    return {ok:!errs.length,errs};
  }
  makeEyes();await makeMorphs();if(c.initial)try{load2(c.initial);}catch(e){console.warn('saved character',e);} /* build the character once, as it will be shown */
  await apply();await outfit();pose(S.pose);
  const landmark=(name,tail)=>{const i=boneIdx.get(name);if(i==null)return null;const l=tail?man.bones[i].t:man.bones[i].h;return l&&l.length?avg(l).map(v=>+v.toFixed(3)):null;};
  const API={fuzz,inkFrames,inkPaint,hatCut,extras:()=>EX,skinLife:()=>PL.uniforms.uLife.value.toArray(),slotMesh,bodyHide,underFitted:skip=>{const d=hiddenUnder(skip);return i=>d.has(vmap[i]);},applySpec,applyPoseQ,hands,fullIndex:()=>fullIdx,poseData:()=>(S.pose==='Custom'?S.customPose:ANAT[S.pose])||null,jewel:JW,baseSkinImage:()=>baseTexObj&&baseTexObj.image&&baseTexObj.image.width?baseTexObj.image:null,S,root,body,landmark,prefetch,validate,hooks,isNude,setPortraitLook,scalpDark,setTier,setPupilScale,portrait:PL,eyeShells,exportCharacter,importCharacter,validateCharacter,setBoneEuler,applyMaterials,loadDecalFile,setDecal,FABRICS,setBase,setStature,measure,frames:()=>({Rr,Lr,Yax,info:frameInfo}),skeleton,bones,apply,outfit,pose,expr,setSkin,setTone,applySkin,setEye,set,load:load2,man,lib,stats:()=>({helperXfer,proxies:[...active.values()].map(p=>({id:p.id,...p.data.stats}))}),meta:{ageYears:()=>ageYears(S.age)},weights,groom:()=>HG};
  SK=createSkinLayers({THREE,H:API,onStart:()=>{bakingKey=skinKey();},onChange:b=>{if(b&&b.map){bakedKey=bakingKey;if(bakedKey!==skinKey()&&baseTexObj&&baseTexObj.image&&baseTexObj.image.width){SK.schedule(60);return;}/* baked for someone who has already been replaced */skin.map=b.map;skin.roughnessMap=b.rough;skin.color.setRGB(S.tone,S.tone,S.tone);}else{skin.roughnessMap=null;if(baseTexObj)skin.map=baseTexObj;}skin.needsUpdate=true;try{c.onTex&&c.onTex();}catch(e){}}});{const later=SK.schedule;SK.schedule=ms=>{skinPaint();try{c.onTex&&c.onTex();}catch(e){}later(ms);};}API.skinLayers=SK;
  HG=createHairGen({THREE,H:API,bump:()=>{try{c.onTex&&c.onTex();}catch(e){}}});groomSoon(true); /* the first dressing ran before there was a hair builder to ask */
  return API;
}
