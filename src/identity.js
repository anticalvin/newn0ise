/* Face identities and natural asymmetry. The base mesh with average targets is one face; people differ by skull, brow, orbit, nose, lip and jaw proportions and are never perfectly symmetric.
   An identity is a recipe over the CC0 MakeHuman face targets (tail ids, group is resolved at run time), layered UNDER the user's sliders like the natural anatomy layer.
   Asymmetry adds small seeded left/right differences on the targets that have sided versions (eyes, ears, cheeks), so the two halves of a face stop being mirror images.
   Pure functions of the state (identity name + strength, seed, asymmetry amount): deterministic, saved as three small fields, and 0 for characters saved before this layer. */
export const IDENTITIES={
  male:{
    Strong:{'head-rectangular':.45,'forehead-nubian-decr-incr':.4,'eyebrows-trans-down-up':-.18,'eye-bag-in-out':-.3,'eye-eyefold-concave-convex':-.25,'eye-height1-decr-incr':-.1,'cheek-bones-decr-incr':.3,'nose-scale-vert-decr-incr':.12,'nose-width1-decr-incr':.1,'nose-hump-decr-incr':.12,'mouth-scale-horiz-decr-incr':.12,'mouth-upperlip-volume-decr-incr':-.15,'chin-prominent-decr-incr':.35,'chin-width-decr-incr':.25,'chin-bones-decr-incr':.35,'ear-wing-decr-incr':.12,'neck-scale-horiz-decr-incr':.25},
    Lean:{'head-oval':.5,'head-scale-vert-decr-incr':.12,'cheek-volume-decr-incr':-.35,'cheek-bones-decr-incr':.4,'eye-bag-in-out':-.2,'eye-eyefold-down-up':-.15,'eyebrows-angle-down-up':-.1,'nose-scale-vert-decr-incr':.25,'nose-greek-decr-incr':.35,'nose-width2-decr-incr':-.25,'mouth-scale-horiz-decr-incr':.1,'mouth-lowerlip-volume-decr-incr':-.1,'chin-prominent-decr-incr':.2,'chin-bones-decr-incr':.3,'neck-scale-horiz-decr-incr':-.1},
    Soft:{'head-round':.5,'cheek-volume-decr-incr':.35,'forehead-scale-vert-decr-incr':-.1,'eye-scale-decr-incr':.15,'eye-height1-decr-incr':.2,'eye-bag-decr-incr':.12,'eyebrows-angle-down-up':.1,'nose-scale-horiz-decr-incr':.1,'nose-point-down-up':.2,'nose-volume-decr-incr':.2,'mouth-lowerlip-volume-decr-incr':.25,'mouth-upperlip-volume-decr-incr':.15,'chin-prominent-decr-incr':-.1,'mouth-dimples-in-out':.2},
    Angular:{'head-square':.5,'head-diamond':.2,'forehead-temple-decr-incr':.25,'eyebrows-trans-down-up':-.12,'eyebrows-angle-down-up':-.3,'eye-corner1-down-up':.2,'eye-corner2-down-up':.3,'eye-height3-decr-incr':-.2,'cheek-bones-decr-incr':.45,'nose-hump-decr-incr':.35,'nose-curve-concave-convex':.25,'nose-point-down-up':-.2,'mouth-angles-down-up':-.15,'chin-jaw-drop-decr-incr':.2,'chin-width-decr-incr':.3,'chin-cleft-decr-incr':.35,'ear-lobe-decr-incr':-.2}
  },
  female:{
    Defined:{'head-oval':.5,'eye-scale-decr-incr':.2,'eye-corner1-down-up':.25,'eye-corner2-down-up':.3,'eye-height2-decr-incr':.15,'eyebrows-angle-down-up':.35,'eyebrows-trans-down-up':.28,'cheek-bones-decr-incr':.45,'cheek-volume-decr-incr':.05,'nose-scale-vert-decr-incr':-.12,'nose-point-down-up':.3,'nose-width1-decr-incr':-.2,'nose-nostrils-width-decr-incr':-.2,'mouth-upperlip-volume-decr-incr':.3,'mouth-lowerlip-volume-decr-incr':.45,'mouth-cupidsbow-decr-incr':.4,'chin-width-decr-incr':-.3,'chin-prominent-decr-incr':.05,'neck-scale-horiz-decr-incr':-.25},
    Soft:{'head-round':.45,'cheek-volume-decr-incr':.4,'eye-scale-decr-incr':.3,'eye-height1-decr-incr':.3,'eye-height2-decr-incr':.25,'eyebrows-angle-down-up':.2,'nose-scale-horiz-decr-incr':-.2,'nose-scale-vert-decr-incr':-.25,'nose-point-down-up':.4,'nose-curve-concave-convex':-.4,'mouth-lowerlip-volume-decr-incr':.35,'mouth-upperlip-volume-decr-incr':.2,'mouth-scale-horiz-decr-incr':-.05,'chin-width-decr-incr':-.2,'chin-prominent-decr-incr':-.15,'mouth-dimples-in-out':.25},
    Sculpted:{'head-invertedtriangular':.45,'forehead-scale-vert-decr-incr':.1,'eye-scale-decr-incr':.1,'eye-corner1-down-up':.4,'eye-corner2-down-up':.5,'eye-eyefold-angle-down-up':.3,'eye-height3-decr-incr':-.2,'eyebrows-angle-down-up':.55,'eyebrows-trans-down-up':.4,'cheek-bones-decr-incr':.6,'cheek-volume-decr-incr':-.2,'nose-greek-decr-incr':.4,'nose-width2-decr-incr':-.3,'mouth-upperlip-height-decr-incr':.1,'mouth-lowerlip-volume-decr-incr':.2,'mouth-cupidsbow-decr-incr':.5,'chin-prominent-decr-incr':.1,'chin-width-decr-incr':-.4,'chin-height-decr-incr':.1},
    Strong:{'head-rectangular':.3,'forehead-temple-decr-incr':.15,'eyebrows-trans-down-up':-.1,'eyebrows-angle-down-up':.1,'eye-bag-in-out':-.15,'eye-scale-decr-incr':.05,'cheek-bones-decr-incr':.3,'nose-scale-vert-decr-incr':.15,'nose-hump-decr-incr':.2,'nose-width1-decr-incr':.1,'mouth-scale-horiz-decr-incr':.15,'mouth-upperlip-volume-decr-incr':.1,'mouth-lowerlip-volume-decr-incr':.25,'chin-prominent-decr-incr':.25,'chin-width-decr-incr':.1,'chin-bones-decr-incr':.2}
  }
};
export const IDENTITY_NAMES=b=>Object.keys(IDENTITIES[b]||{});
/* sided face targets that get a seeded left/right offset */
const SIDED=['eye-bag-decr-incr','eye-bag-in-out','eye-eyefold-down-up','eye-height1-decr-incr','eye-height2-decr-incr','eye-corner1-down-up','eye-corner2-down-up','eye-trans-down-up','eye-scale-decr-incr','ear-trans-down-up','ear-scale-decr-incr','ear-rot-backward-forward','ear-lobe-decr-incr','ear-wing-decr-incr','cheek-volume-decr-incr','cheek-bones-decr-incr','cheek-trans-down-up'];
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/* returns {tail: value} to add to the face detail values (a tail with @L / @R is a single side) */
export function identityBase(S){
  const o={},k=S.identK==null?1:S.identK,rec=S.ident&&IDENTITIES[S.base]&&IDENTITIES[S.base][S.ident];
  if(rec)for(const t in rec)o[t]=(o[t]||0)+rec[t]*k;
  const a=S.asym==null?0:S.asym;
  if(a>0){const r=rng(((S.seed||1)*2654435761)>>>0);for(const t of SIDED){const dl=(r()-.5)*.34*a,dr=(r()-.5)*.34*a;o[t+'@L']=dl;o[t+'@R']=dr;}
    o['nose-septumangle-decr-incr']=(r()-.5)*.5*a;o['head-angle-in-out']=(r()-.5)*.2*a;}
  return o;
}
