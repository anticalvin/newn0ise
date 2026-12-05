/* Part looks: for each part of the face and body, several genuinely different SHAPES (not one shape scaled), each a recipe over the rig's own shape targets.
   A look writes its values into H.S.detail (so saved looks, Core, GLB and every other slider keep working), clears whatever the part's other looks touched, and has a
   Strength slider (30 to 160 percent of the recipe). H.S.parts[part] = {v: look name, k: strength} remembers the choice for the panel.
   Keys are the target id tails (group/ is found at run time). Sign: the second word of a pair is positive (down-up: up, decr-incr: bigger, in-out: out, backward-forward: forward,
   concave-convex: convex, compress-uncompress: uncompress, pointed-triangle: triangle, square-round: round). Non-paired targets (head shapes) run 0 to 1. Sided ids are written to both sides. */
export const PARTS={
  /* ---------- face ---------- */
  'Face shape':{where:'face',looks:{
    Oval:{'head-oval':1},Round:{'head-round':1},Rectangular:{'head-rectangular':1},Square:{'head-square':1},Heart:{'head-invertedtriangular':1},Triangle:{'head-triangular':1},Diamond:{'head-diamond':1},
    'Long and narrow':{'head-oval':.5,'head-scale-vert-decr-incr':.5,'head-scale-horiz-decr-incr':-.4},'Wide and short':{'head-round':.6,'head-scale-horiz-decr-incr':.5,'head-scale-vert-decr-incr':-.35}}},
  Eyes:{where:'face',looks:{
    Almond:{'eye-corner1-down-up':.3,'eye-corner2-down-up':.4,'eye-height2-decr-incr':.1,'eye-scale-decr-incr':.1},
    Round:{'eye-height1-decr-incr':.55,'eye-height2-decr-incr':.55,'eye-height3-decr-incr':.4,'eye-scale-decr-incr':.3},
    Hooded:{'eye-eyefold-down-up':-.6,'eye-eyefold-concave-convex':.5,'eye-height1-decr-incr':-.3,'eye-bag-decr-incr':.15},
    'Cat eye':{'eye-corner1-down-up':.6,'eye-corner2-down-up':.65,'eye-eyefold-angle-down-up':.4,'eye-height3-decr-incr':-.25,'eye-scale-decr-incr':-.05},
    Downturned:{'eye-corner1-down-up':-.5,'eye-corner2-down-up':-.55,'eye-eyefold-angle-down-up':-.4},
    'Deep set':{'eye-bag-in-out':-.5,'eye-eyefold-concave-convex':-.7,'eye-bag-height-decr-incr':.35,'eye-height1-decr-incr':-.15},
    'Wide set':{'eye-push1-in-out':.6,'eye-push2-in-out':.4,'eye-trans-in-out':.2},'Close set':{'eye-push1-in-out':-.6,'eye-push2-in-out':-.4,'eye-trans-in-out':-.2},
    Epicanthic:{'eye-epicanthus-in-out':.8,'eye-eyefold-down-up':-.4,'eye-height1-decr-incr':-.2,'eye-corner1-down-up':.2},
    Large:{'eye-scale-decr-incr':.55,'eye-height1-decr-incr':.2},Small:{'eye-scale-decr-incr':-.5,'eye-height1-decr-incr':-.15}}},
  Brows:{where:'face',looks:{
    Straight:{'eyebrows-angle-down-up':-.1,'eyebrows-trans-down-up':-.05},'High arch':{'eyebrows-angle-down-up':.65,'eyebrows-trans-down-up':.45},'Soft arch':{'eyebrows-angle-down-up':.3,'eyebrows-trans-down-up':.1},
    'Low and heavy':{'eyebrows-trans-down-up':-.55,'eyebrows-angle-down-up':-.2,'forehead-nubian-decr-incr':.4,'eyebrows-trans-backward-forward':.3},
    Slanted:{'eyebrows-angle-down-up':-.75},'Raised':{'eyebrows-trans-down-up':.7,'eyebrows-angle-down-up':.2}}},
  Nose:{where:'face',looks:{
    Button:{'nose-scale-vert-decr-incr':-.4,'nose-scale-horiz-decr-incr':-.2,'nose-point-down-up':.5,'nose-nostrils-width-decr-incr':-.3,'nose-curve-concave-convex':-.5,'nose-volume-decr-incr':-.2},
    Straight:{'nose-greek-decr-incr':.8,'nose-scale-vert-decr-incr':.15,'nose-width1-decr-incr':-.1},
    Roman:{'nose-hump-decr-incr':.8,'nose-curve-concave-convex':.5,'nose-scale-vert-decr-incr':.3,'nose-point-down-up':-.3,'nose-base-down-up':-.2},
    Wide:{'nose-scale-horiz-decr-incr':.6,'nose-nostrils-width-decr-incr':.7,'nose-width2-decr-incr':.5,'nose-point-width-decr-incr':.4,'nose-flaring-decr-incr':.4,'nose-volume-decr-incr':.3},
    Aquiline:{'nose-scale-horiz-decr-incr':-.5,'nose-width1-decr-incr':-.4,'nose-width2-decr-incr':-.4,'nose-nostrils-width-decr-incr':-.5,'nose-hump-decr-incr':.35,'nose-scale-vert-decr-incr':.35},
    Upturned:{'nose-point-down-up':.8,'nose-nostrils-angle-down-up':.6,'nose-base-down-up':.4,'nose-septumangle-decr-incr':.3,'nose-scale-vert-decr-incr':-.2},
    Hooked:{'nose-point-down-up':-.7,'nose-hump-decr-incr':.6,'nose-septumangle-decr-incr':-.4,'nose-scale-depth-decr-incr':.3},
    'Broad and flat':{'nose-scale-depth-decr-incr':-.5,'nose-scale-horiz-decr-incr':.5,'nose-volume-decr-incr':.3,'nose-curve-concave-convex':-.3,'nose-width3-decr-incr':.5},
    Large:{'nose-scale-vert-decr-incr':.5,'nose-scale-horiz-decr-incr':.45,'nose-scale-depth-decr-incr':.5},Small:{'nose-scale-vert-decr-incr':-.5,'nose-scale-horiz-decr-incr':-.45,'nose-scale-depth-decr-incr':-.5}}},
  Lips:{where:'face',looks:{
    Full:{'mouth-lowerlip-volume-decr-incr':.7,'mouth-upperlip-volume-decr-incr':.6,'mouth-lowerlip-height-decr-incr':.5,'mouth-upperlip-height-decr-incr':.4,'mouth-philtrum-volume-decr-incr':.2},
    Thin:{'mouth-lowerlip-volume-decr-incr':-.6,'mouth-upperlip-volume-decr-incr':-.6,'mouth-lowerlip-height-decr-incr':-.5,'mouth-upperlip-height-decr-incr':-.5},
    Heart:{'mouth-cupidsbow-decr-incr':.8,'mouth-cupidsbow-width-decr-incr':.5,'mouth-upperlip-volume-decr-incr':.3,'mouth-lowerlip-volume-decr-incr':.4,'mouth-upperlip-middle-down-up':.4},
    Wide:{'mouth-scale-horiz-decr-incr':.6,'mouth-lowerlip-width-decr-incr':.4,'mouth-upperlip-width-decr-incr':.4},
    'Small pout':{'mouth-scale-horiz-decr-incr':-.4,'mouth-lowerlip-volume-decr-incr':.5,'mouth-upperlip-volume-decr-incr':.4,'mouth-scale-vert-decr-incr':.1},
    Downturned:{'mouth-angles-down-up':-.6,'mouth-lowerlip-ext-down-up':-.3},Smiling:{'mouth-angles-down-up':.6,'mouth-dimples-in-out':.4,'mouth-laugh-lines-in-out':.4},
    Pillowy:{'mouth-lowerlip-volume-decr-incr':.9,'mouth-upperlip-volume-decr-incr':.8,'mouth-philtrum-volume-decr-incr':.5,'mouth-scale-depth-decr-incr':.4}}},
  'Jaw and chin':{where:'face',looks:{
    Pointed:{'chin-width-decr-incr':-.6,'chin-prominent-decr-incr':.3,'chin-height-decr-incr':.2},Square:{'chin-width-decr-incr':.6,'chin-bones-decr-incr':.5,'chin-height-decr-incr':-.1,'chin-jaw-drop-decr-incr':-.2},
    Cleft:{'chin-cleft-decr-incr':.85,'chin-width-decr-incr':.25},Receding:{'chin-prominent-decr-incr':-.7,'chin-prognathism-decr-incr':-.4},Strong:{'chin-prominent-decr-incr':.7,'chin-prognathism-decr-incr':.4,'chin-bones-decr-incr':.5},
    Round:{'chin-width-decr-incr':.3,'chin-bones-decr-incr':-.3},Long:{'chin-height-decr-incr':.7,'chin-jaw-drop-decr-incr':.3},Short:{'chin-height-decr-incr':-.6,'chin-jaw-drop-decr-incr':-.3}}},
  Cheeks:{where:'face',looks:{
    'High cheekbones':{'cheek-bones-decr-incr':.8,'cheek-volume-decr-incr':.2},Full:{'cheek-volume-decr-incr':.8,'cheek-inner-decr-incr':.4},Hollow:{'cheek-volume-decr-incr':-.7,'cheek-bones-decr-incr':.5,'cheek-inner-decr-incr':-.5},
    'Soft and round':{'cheek-volume-decr-incr':.5,'cheek-bones-decr-incr':-.3},Sharp:{'cheek-bones-decr-incr':1,'cheek-volume-decr-incr':-.3},Low:{'cheek-trans-down-up':-.6,'cheek-volume-decr-incr':.3}}},
  Ears:{where:'face',looks:{
    'Small and close':{'ear-scale-decr-incr':-.5,'ear-wing-decr-incr':-.3,'ear-flap-decr-incr':-.3},Large:{'ear-scale-decr-incr':.5,'ear-scale-vert-decr-incr':.2},Pointed:{'ear-shape-pointed-triangle':-.8,'ear-scale-vert-decr-incr':.25},
    Round:{'ear-shape-square-round':.8},Square:{'ear-shape-square-round':-.8},'Sticking out':{'ear-wing-decr-incr':.8,'ear-rot-backward-forward':.4},Lobed:{'ear-lobe-decr-incr':.85,'ear-scale-vert-decr-incr':.15}}},
  Forehead:{where:'face',looks:{
    High:{'forehead-scale-vert-decr-incr':.6},Low:{'forehead-scale-vert-decr-incr':-.5},Prominent:{'forehead-nubian-decr-incr':.6,'forehead-trans-backward-forward':.3},Sloped:{'forehead-trans-backward-forward':-.5,'forehead-nubian-decr-incr':-.2},'Wide temples':{'forehead-temple-decr-incr':.7}}},
  /* ---------- body ---------- */
  Neck:{where:'body',looks:{
    'Slim and long':{'neck-scale-horiz-decr-incr':-.4,'neck-scale-vert-decr-incr':.5},'Thick and short':{'neck-scale-horiz-decr-incr':.5,'neck-scale-vert-decr-incr':-.4},Swan:{'neck-scale-vert-decr-incr':.8,'neck-scale-horiz-decr-incr':-.6,'neck-back-scale-depth-decr-incr':-.3},
    Strong:{'neck-scale-horiz-decr-incr':.4,'neck-scale-depth-decr-incr':.3,'neck-back-scale-depth-decr-incr':.3},'Soft (double chin)':{'neck-double-decr-incr':.7,'neck-scale-horiz-decr-incr':.15}}},
  Shoulders:{where:'body',looks:{
    Broad:{'torso-scale-horiz-decr-incr':.7,'upperarm-shoulder-muscle-decr-incr':.4},Narrow:{'torso-scale-horiz-decr-incr':-.6},Square:{'torso-vshape-decr-incr':.5,'torso-scale-horiz-decr-incr':.4},
    'Round and muscular':{'upperarm-shoulder-muscle-decr-incr':.85,'torso-scale-horiz-decr-incr':.3,'torso-muscle-dorsi-decr-incr':.3},Sloped:{'torso-trans-down-up':-.3,'torso-vshape-decr-incr':-.35,'torso-scale-horiz-decr-incr':-.15}}},
  Chest:{where:'body',looks:{
    Flat:{'torso-scale-depth-decr-incr':-.35,'torso-muscle-pectoral-decr-incr':-.3},Defined:{'torso-muscle-pectoral-decr-incr':.65,'torso-scale-depth-decr-incr':.15},Barrel:{'torso-scale-depth-decr-incr':.6,'torso-scale-horiz-decr-incr':.3,'torso-scale-vert-decr-incr':.15},
    'Narrow ribcage':{'torso-scale-horiz-decr-incr':-.45,'torso-scale-depth-decr-incr':-.2},Full:{'torso-scale-depth-decr-incr':.5,'torso-muscle-pectoral-decr-incr':.3,'torso-trans-backward-forward':.2}}},
  Waist:{where:'body',looks:{
    Cinched:{'stomach-pregnant-decr-incr':-.4,'hip-waist-down-up':.3,'torso-vshape-decr-incr':.15},Straight:{'stomach-pregnant-decr-incr':0,'hip-scale-horiz-decr-incr':-.1},'Soft belly':{'stomach-pregnant-decr-incr':.35,'stomach-tone-decr-incr':-.3},
    'Round belly':{'stomach-pregnant-decr-incr':.8,'stomach-tone-decr-incr':-.4,'hip-trans-backward-forward':.15},Toned:{'stomach-tone-decr-incr':.8,'stomach-pregnant-decr-incr':-.3},'Long waist':{'hip-waist-down-up':-.5,'torso-scale-vert-decr-incr':.25},'Short waist':{'hip-waist-down-up':.5,'torso-scale-vert-decr-incr':-.2}}},
  Hips:{where:'body',looks:{
    Narrow:{'hip-scale-horiz-decr-incr':-.5,'hip-scale-depth-decr-incr':-.2},Wide:{'hip-scale-horiz-decr-incr':.7,'hip-scale-depth-decr-incr':.1},Rounded:{'hip-scale-depth-decr-incr':.4,'hip-scale-horiz-decr-incr':.35,'buttocks-volume-decr-incr':.2},
    'Long pelvis':{'hip-scale-vert-decr-incr':.6},'Short pelvis':{'hip-scale-vert-decr-incr':-.5},Tilted:{'hip-trans-backward-forward':.4,'hip-trans-down-up':.1}}},
  Glutes:{where:'body',looks:{
    Flat:{'buttocks-volume-decr-incr':-.7},Small:{'buttocks-volume-decr-incr':-.3},Round:{'buttocks-volume-decr-incr':.5,'hip-scale-depth-decr-incr':.2},Full:{'buttocks-volume-decr-incr':1,'hip-scale-depth-decr-incr':.3,'hip-scale-horiz-decr-incr':.2},Athletic:{'buttocks-volume-decr-incr':.4,'upperleg-muscle-decr-incr':.3}}},
  Arms:{where:'body',looks:{
    Slender:{'upperarm-fat-decr-incr':-.4,'upperarm-muscle-decr-incr':-.2,'lowerarm-fat-decr-incr':-.3},Toned:{'upperarm-muscle-decr-incr':.5,'lowerarm-muscle-decr-incr':.3,'upperarm-fat-decr-incr':-.2},
    Muscular:{'upperarm-muscle-decr-incr':.9,'upperarm-shoulder-muscle-decr-incr':.6,'lowerarm-muscle-decr-incr':.6},Soft:{'upperarm-fat-decr-incr':.6,'lowerarm-fat-decr-incr':.4},
    Long:{'upperarm-scale-vert-decr-incr':.5,'lowerarm-scale-vert-decr-incr':.5},Short:{'upperarm-scale-vert-decr-incr':-.5,'lowerarm-scale-vert-decr-incr':-.5},'Thick forearms':{'lowerarm-scale-horiz-decr-incr':.5,'lowerarm-scale-depth-decr-incr':.5,'lowerarm-muscle-decr-incr':.4}}},
  Hands:{where:'body',looks:{
    Small:{'hand-scale-decr-incr':-.5},Large:{'hand-scale-decr-incr':.5},'Long fingers':{'hand-fingers-length-decr-incr':.7,'hand-fingers-diameter-decr-incr':-.2},'Short and stubby':{'hand-fingers-length-decr-incr':-.6,'hand-fingers-diameter-decr-incr':.4},
    'Slender fingers':{'hand-fingers-diameter-decr-incr':-.6,'hand-fingers-length-decr-incr':.3},'Spread fingers':{'hand-fingers-distance-decr-incr':.7}}},
  Thighs:{where:'body',looks:{
    Slim:{'upperleg-fat-decr-incr':-.4,'upperleg-muscle-decr-incr':-.15},Athletic:{'upperleg-muscle-decr-incr':.55,'upperleg-fat-decr-incr':-.15},'Thick thighs':{'upperleg-fat-decr-incr':.6,'upperleg-scale-horiz-decr-incr':.3},
    Powerful:{'upperleg-muscle-decr-incr':.9,'upperleg-scale-horiz-decr-incr':.3,'upperleg-scale-depth-decr-incr':.25},Long:{'upperleg-scale-vert-decr-incr':.5,'upperlegs-height-decr-incr':.4},Short:{'upperleg-scale-vert-decr-incr':-.5,'upperlegs-height-decr-incr':-.4}}},
  Calves:{where:'body',looks:{
    Slender:{'lowerleg-fat-decr-incr':-.4,'lowerleg-muscle-decr-incr':-.2},Muscular:{'lowerleg-muscle-decr-incr':.8,'lowerleg-scale-horiz-decr-incr':.2},Full:{'lowerleg-fat-decr-incr':.5,'lowerleg-scale-horiz-decr-incr':.3},
    Long:{'lowerlegs-height-decr-incr':.6},Short:{'lowerlegs-height-decr-incr':-.5},'Bow legs':{'leg-valgus-decr-incr':-.7},'Knock knees':{'leg-valgus-decr-incr':.7}}},
  Feet:{where:'body',looks:{Small:{'foot-scale-decr-incr':-.5},Large:{'foot-scale-decr-incr':.5},'Turned out':{'foot-trans-in-out':.6},'Turned in':{'foot-trans-in-out':-.6}}}
};
/* ---- looks built on the procedural shapers (src/shapers.js): bust, abs, glutes, traps and more. Keys 'sh/<id>' ---- */
PARTS.Bust={where:'body',looks:{
  Small:{'breast-size-decr-incr':-.8},Athletic:{'breast-size-decr-incr':-.2,'breast-firmness-decr-incr':.8,'breast-point-decr-incr':.2},Round:{'breast-size-decr-incr':.4,'breast-volume-vert-down-up':.4},
  Full:{'breast-size-decr-incr':1,'breast-volume-vert-down-up':-.3,'breast-dist-decr-incr':.2},Teardrop:{'breast-size-decr-incr':.4,'breast-volume-vert-down-up':-.7},
  'High and perky':{'breast-size-decr-incr':.2,'breast-firmness-decr-incr':1,'breast-trans-down-up':.5,'breast-point-decr-incr':.4},'Wide set':{'breast-size-decr-incr':.3,'breast-dist-decr-incr':.8},'Close set':{'breast-size-decr-incr':.3,'breast-dist-decr-incr':-.7},
  'Soft and low':{'breast-size-decr-incr':.5,'breast-firmness-decr-incr':-.9,'breast-trans-down-up':-.5},Pointed:{'breast-size-decr-incr':.2,'breast-point-decr-incr':.9}}};
PARTS.Abs={where:'body',looks:{
  Flat:{'sh/abs':-.5},Soft:{'sh/abs':.2,'sh/lower-belly':.3},Defined:{'sh/abs':.75},Shredded:{'sh/abs':1.4},'Lower belly pooch':{'sh/lower-belly':.85},'Love handles':{'sh/love-handles':.75},'Slim waist sides':{'sh/love-handles':-.7}}};
PARTS.Knees={where:'body',looks:{Small:{'sh/knee-size':-.7},Large:{'sh/knee-size':.8},Bony:{'sh/knee-size':.5,'sh/calf-bulge':-.4}}};
Object.assign(PARTS.Chest.looks,{'Upper-chest shelf':{'sh/upper-chest':.85,'sh/collarbone':.3},'Pec definition':{'sh/upper-chest':.4,'torso-muscle-pectoral-decr-incr':.7},'Sunken chest':{'sh/upper-chest':-.6,'torso-scale-depth-decr-incr':-.3},'Prominent collarbones':{'sh/collarbone':.9}});
Object.assign(PARTS.Shoulders.looks,{'Traps up':{'sh/trapezius':.85},'Sculpted delts':{'sh/deltoid':.85,'upperarm-shoulder-muscle-decr-incr':.5},'Narrow traps':{'sh/trapezius':-.7}});
Object.assign(PARTS.Arms.looks,{'Biceps peak':{'sh/biceps':.85},'Triceps horseshoe':{'sh/triceps':.85,'upperarm-muscle-decr-incr':.4},'Thin forearms':{'sh/forearm-girth':-.7},'Heavy forearms':{'sh/forearm-girth':.8}});
Object.assign(PARTS.Glutes.looks,{Lifted:{'sh/glute-lift':.8,'buttocks-volume-decr-incr':.3},Wide:{'sh/glute-width':.8,'buttocks-volume-decr-incr':.4},'Heart shaped':{'sh/glute-lift':.6,'sh/glute-projection':.5,'sh/glute-width':-.2},Shelf:{'sh/glute-projection':.9,'buttocks-volume-decr-incr':.4},'Flat and wide':{'sh/glute-width':.6,'sh/glute-projection':-.5}});
Object.assign(PARTS.Thighs.looks,{'Quad sweep':{'sh/quads':.8,'upperleg-muscle-decr-incr':.4},Hamstrings:{'sh/hamstrings':.8},'Thigh gap':{'sh/inner-thigh':-.8,'upperleg-fat-decr-incr':-.2},'Inner fullness':{'sh/inner-thigh':.8},'Outer fullness':{'sh/outer-thigh':.8}});
Object.assign(PARTS.Calves.looks,{'Diamond calf':{'sh/calf-bulge':.9,'lowerleg-muscle-decr-incr':.4},'Flat calf':{'sh/calf-bulge':-.7}});
Object.assign(PARTS.Hands.looks,{'Slim wrists':{'sh/wrist-girth':-.7},'Thick wrists':{'sh/wrist-girth':.7}});
Object.assign(PARTS.Feet.looks,{'Slim ankles':{'sh/ankle-girth':-.7},'Thick ankles':{'sh/ankle-girth':.7}});
Object.assign(PARTS.Neck.looks,{'Prominent Adams apple':{'sh/adams-apple':.9},'Smooth throat':{'sh/adams-apple':-.6}});
export const FACE_PARTS=Object.keys(PARTS).filter(k=>PARTS[k].where==='face');
export const BODY_PARTS=Object.keys(PARTS).filter(k=>PARTS[k].where==='body');

import {isShaper,shSided,SH_BY_ID} from './shapers.js';
/* resolve a target tail to its unified detail id (hidden sided entries excluded) */
export function resolve(H,tail){if(tail.startsWith('sh/'))return SH_BY_ID[tail.slice(3)]?tail:null;const d=H.man.detail.find(x=>!x.hidden&&x.id.endsWith('/'+tail));return d?d.id:null;}
export function managedIds(H,part){const out=new Set();for(const look of Object.values(PARTS[part].looks))for(const tail of Object.keys(look)){const id=resolve(H,tail);if(id)out.add(id);}return [...out];}
const setSided=(H,id,v)=>{if(shSided(id)||H.man.detail.some(d=>d.id===id+'@L')){H.S.detail[id+'@L']=v;H.S.detail[id+'@R']=v;}else H.S.detail[id]=v;};
const clearId=(H,id)=>{delete H.S.detail[id];delete H.S.detail[id+'@L'];delete H.S.detail[id+'@R'];};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* write a look (k = strength 0.3..1.6). Returns the ids it set. */
export function applyPart(H,part,name,k=1){
  const P=PARTS[part];if(!P)return [];clearPart(H,part);const look=P.looks[name];if(!look)return [];const set=[];
  for(const [tail,val] of Object.entries(look)){const id=resolve(H,tail);if(!id)continue;const d=isShaper(id)?{bi:true}:H.man.detail.find(x=>x.id===id);const v=clamp(val*k,d.bi?-1.6:0,1.6);setSided(H,id,v);set.push(id);}
  (H.S.parts||(H.S.parts={}))[part]={v:name,k};return set;
}
export function clearPart(H,part){for(const id of managedIds(H,part))clearId(H,id);if(H.S.parts)delete H.S.parts[part];}
/* which tails of a look cannot be found in this body data (the test asserts this is empty) */
export function missing(H){const m=[];for(const [p,P] of Object.entries(PARTS))for(const [n,l] of Object.entries(P.looks))for(const t of Object.keys(l))if(!resolve(H,t))m.push(p+'/'+n+': '+t);return m;}
