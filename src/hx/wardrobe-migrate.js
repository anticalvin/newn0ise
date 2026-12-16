/* Versioned wardrobe adapter. v1 characters could wear parametric "basic cuts" (tank, tee, trousers, bomber...) and kit recipes (fabric + pattern).
   v2 only has real authored garments (the fitted MakeHuman-community meshes in assets/human/library.json). Anything saved with a removed piece is
   mapped to the nearest real piece for the character's base, so no look breaks. Pure data, runs in node for tests. */
export const WARDROBE_V=2;
const TOP={
  male:{tank:'elvs_male_muscle_shirt1',tube:'elvs_male_muscle_shirt1',croptank:'elvs_male_muscle_shirt1',tee:'namuhekam_male_polo_shirt',crop:'namuhekam_male_polo_shirt',polo:'namuhekam_male_polo_shirt','3/4':'elvs_male_shirt_untucked_bd1',long:'elvs_male_shirt_untucked_bd1',sweater:'mindfront_knitted_sweater_01'},
  female:{tank:'punkduck_spaghetti_strap_tank_top',tube:'punkduck_tube_top',croptank:'punkduck_sleeveless_crop_top',tee:'joepal_crude_t-shirt_female',crop:'punkduck_high_neck_crop_top',polo:'toigo_basic_tucked_t-shirt','3/4':'punkduck_v_neck_top',long:'punkduck_lace_up_blouse',sweater:'mindfront_knitted_sweater_02'}
};
const BOTTOM={
  male:{hotpants:'elvs_male_trouser_short_1',bike:'elvs_male_trouser_short_1',shorts:'elvs_male_trouser_short_1',bermuda:'elvs_male_trouser_short_2',capri:'elvs_male_trouser_short_2',ankle:'punkduck_male_classic_jeans',trousers:'mindfront_male_trousers_1',highwaist:'mindfront_male_trousers_2'},
  female:{hotpants:'punkduck_female_short_jeans',bike:'elvs_retro_girly_shorts1',shorts:'punkduck_female_short_jeans',bermuda:'elvs_retro_girly_shorts1',capri:'elvs_retro_girly_shorts1',ankle:'elvs_jeans_straight_leg',trousers:'elvs_jeans_straight_leg',highwaist:'mindfront_female_trousers_1'}
};
const OUTER={vest:'mindfront_lusekofta',cropjacket:'mindfront_cardigan_long_open_front',bomber:'elvs_hooded_sweat_jacket1',jacket:'mindfront_cardigan_long_open_front',hoodie:'elvs_hooded_sweat_jacket1'};
export const DEFAULT_OUTFIT={
  male:{top:{style:'namuhekam_male_polo_shirt',color:'#ffffff'},bottom:{style:'mindfront_male_trousers_1',color:'#ffffff'}},
  female:{top:{style:'toigo_basic_tucked_t-shirt',color:'#ffffff'},bottom:{style:'elvs_jeans_straight_leg',color:'#ffffff'}}
};
const CUTS={top:Object.keys(TOP.male),bottom:Object.keys(BOTTOM.male),outer:Object.keys(OUTER)};
export const isRemovedCut=(slot,style)=>!!CUTS[slot]&&CUTS[slot].includes(style);
export function nearestReal(slot,style,base){const b=base==='female'?'female':'male';return slot==='top'?TOP[b][style]:slot==='bottom'?BOTTOM[b][style]:slot==='outer'?OUTER[style]:undefined;}
/* mutates and returns state; list of 'slot:old>new' in state.migrated for the UI */
export function migrateWardrobe(S,libIds){
  const done=[];if(!S||typeof S!=='object')return done; /* always runs: removed cut names can never collide with real ids, so it is idempotent even for states merged from older presets */
  const has=id=>!libIds||libIds.has(id);
  for(const slot of ['top','bottom','outer']){const L=S[slot];if(!L||!L.style||L.style==='none')continue;
    if(isRemovedCut(slot,L.style)){const n=nearestReal(slot,L.style,S.base);if(n&&has(n)){done.push(slot+':'+L.style+'>'+n);S[slot]={style:n,color:L.color&&L.color!=='#ffffff'?L.color:'#ffffff'};}else S[slot]={style:'none',color:L.color||'#ffffff'};}}
  if(S.mat){for(const k of Object.keys(S.mat)){const m=S.mat[k];if(m&&m.pat)delete m.pat;}}
  S.wardrobeV=WARDROBE_V;return done;
}
export function defaultOutfit(base){return structuredClone(DEFAULT_OUTFIT[base==='female'?'female':'male']);}
