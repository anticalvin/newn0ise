/* Ready-made people to start from, and the quick choices of "Make yourself". Every one is a small patch over DEFAULT, built only from sliders and packed items anyone can change. They are invented, not portraits of anyone. */
const n={style:'none',color:'#ffffff'},w='#ffffff',mix=(african,asian,caucasian)=>({african,asian,caucasian});
const F=o=>({base:'female',gender:0,statureUser:true,suit:n,outer:n,pose:'Normal',...o}),M=o=>({base:'male',gender:1,statureUser:true,suit:n,outer:n,pose:'Normal',...o});
const wear=(top,bottom,shoes,outer)=>({top:{style:top,color:w},bottom:{style:bottom,color:w},shoes:{style:shoes,color:w},outer:{style:outer||'none',color:w}});
const hair=(id,color,fx,more)=>({style:'g:'+id,color,...(fx?{fx}:{}),...more}),brow=(id,color,fx)=>({style:'eyebrow'+id,color,...(fx?{fx}:{})});
/* swatch -> the photographic skin it is matched from (by ancestry) and the colour that skin is fitted to */
export const SKIN_TONES=[['#f1cfba',mix(.03,.07,.9)],['#e3b796',mix(.06,.24,.7)],['#cd9a74',mix(.14,.4,.46)],['#ad7850',mix(.3,.28,.42)],['#8d5b3a',mix(.52,.14,.34)],['#6b4029',mix(.84,.08,.08)],['#4a2c1e',mix(.95,.03,.02)]].map(([h,race],i)=>[h,{race,skin:h,skinFit:1,tone:[.88,.92,.96][i]??1,skinTex:'auto'}]);
export const toneOf=k=>structuredClone(SKIN_TONES[k][1]);
const T=SKIN_TONES.map(x=>x[1]);
export const STARTERS={
  Ada:F({stature:172,age:.44,muscle:.5,weight:.42,ident:'Sculpted',identK:.6,asym:.18,...T[5],race:mix(.86,.06,.08),eye:'#2a1a10',hair:hair('curlypony','#16100c'),brows:brow('007','#16100c'),...wear('elvs_lara_tank1','elvs_jeans_straight_leg','punkduck_running_shoes_01')}),
  Mateo:M({stature:178,age:.5,muscle:.55,weight:.5,ident:'Strong',identK:.6,asym:.2,...T[2],race:mix(.2,.24,.56),eye:'#3a2314',hair:hair('curlytop','#1c130e'),brows:brow('001','#1c130e',{density:1.2}),beard:{style:'b:stubble',color:'#1c130e'},...wear('elvs_crude_t-shirt_male','punkduck_male_classic_jeans','punkduck_comfortable_sneakers')}),
  Yuna:F({stature:163,age:.42,muscle:.4,weight:.42,ident:'Soft',identK:.6,asym:.16,...T[1],race:mix(.06,.86,.08),eye:'#2a1a10',hair:hair('bob','#120d0b'),brows:brow('005','#1c1410'),...wear('mindfront_knitted_sweater_01','mindfront_female_trousers_1','mindfront_shoes_oxford_female')}),
  Kofi:M({stature:184,age:.48,muscle:.62,weight:.46,ident:'Lean',identK:.6,asym:.18,...T[6],race:mix(.9,.04,.06),eye:'#241610',hair:hair('midfade','#0d0a08'),brows:brow('001','#0d0a08'),beard:{style:'b:short',color:'#0d0a08'},...wear('namuhekam_male_polo_shirt','mindfront_male_trousers_2','punkduck_tennis_shoes')}),
  Freya:F({stature:170,age:.5,muscle:.48,weight:.45,ident:'Strong',identK:.55,asym:.2,...T[0],race:mix(.05,.08,.87),eye:'#506576',skinx:{pigment:.5,lips:.4,veins:.3,blush:.35,freckles:.45},hair:hair('beach','#7c3720'),brows:brow('004','#7a3a22'),...wear('elvs_ruffle_sleeve_peasant_blouse_1','toigo_wool_pants','toigo_ankle_boots_female')}),
  Kenji:M({stature:175,age:.52,muscle:.45,weight:.45,ident:'Angular',identK:.6,asym:.18,...T[1],race:mix(.05,.87,.08),eye:'#2a1a10',hair:hair('texfringe','#120d0b'),brows:brow('001','#16100c'),...wear('elvs_male_logo_tshirt1','elvs_male_trouser','punkduck_comfortable_sneakers','elvs_hooded_sweat_jacket1')}),
  Imani:F({stature:166,age:.56,muscle:.42,weight:.62,ident:'Soft',identK:.55,asym:.18,...T[4],race:mix(.8,.08,.12),eye:'#2a1a10',hair:hair('afro','#16100c'),brows:brow('007','#16100c'),...wear('punkduck_v_neck_top','toigo_long_full_skirt','toigo_flats')}),
  Tomas:M({stature:180,age:.66,muscle:.5,weight:.6,ident:'Strong',identK:.55,asym:.24,...T[1],race:mix(.05,.07,.88),eye:'#506576',hair:hair('ivy','#4a3a30',{line:'Mature'},{grey:.35}),brows:brow('001','#4a3a30'),beard:{style:'b:full',color:'#5a4436'},...wear('elvs_male_shirt_untucked_bd1','elvs_jeans_bootcut','mindfront_shoes_biker_boots_male')}),
  Priya:F({stature:161,age:.46,muscle:.4,weight:.48,ident:'Defined',identK:.55,asym:.18,...T[3],race:mix(.22,.42,.36),eye:'#3a2314',hair:hair('longlayer','#120d0b'),brows:brow('007','#16100c',{density:1.2}),...wear('drednicolson_asymmetric_tunic_and_sash','elvs_disco_pants_skinny','toigo_ballet_flats')}),
  Remy:F({stature:174,age:.72,muscle:.4,weight:.44,ident:'Sculpted',identK:.6,asym:.2,...T[0],race:mix(.06,.1,.84),eye:'#596043',hair:hair('silvershag','#c9c6c2'),brows:brow('004','#6a625c'),...wear('toigo_fisherman_sweater','punkduck_male_classic_jeans','toigo_ankle_boots_female')})
};
/* one word for a build instead of three sliders */
export const BUILDS={Slim:{weight:.25,muscle:.35},Average:{weight:.5,muscle:.5},Athletic:{weight:.4,muscle:.78},Muscular:{weight:.55,muscle:.98},Curvy:{weight:.68,muscle:.42},Heavy:{weight:.9,muscle:.45}};
export const HAIR_NATURAL=['#0d0a08','#16100c','#2a1a10','#3b2417','#5a3a22','#7a4a25','#7c3720','#b9832f','#e0c27a','#8d8a88','#d9d6d2'];
export const EYES_NATURAL=['#2a1a10','#4a3020','#6b4423','#7a6a35','#596043','#506576','#64748b'];
const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
export const lab=(r,g,b)=>{r=lin(r);g=lin(g);b=lin(b);const f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,X=f((.4124*r+.3576*g+.1805*b)/.95047),Y=f(.2126*r+.7152*g+.0722*b),Z=f((.0193*r+.1192*g+.9505*b)/1.08883);return [116*Y-16,500*(X-Y),200*(Y-Z)];};
export const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/* the swatch whose lightness is closest: a photo's colour cast says little, its lightness a lot */
export const nearestTone=rgb=>{const L=lab(...rgb);let k=0,b=1e9;SKIN_TONES.forEach(([h],i)=>{const q=lab(...hexRgb(h)),d=(q[0]-L[0])**2+.15*((q[1]-L[1])**2+(q[2]-L[2])**2);if(d<b){b=d;k=i;}});return k;};
/* median colour of a small patch, so one shiny pixel or a stray hair does not decide */
export const medianPatch=d=>{const c=[[],[],[]];for(let i=0;i<d.length;i+=4)if(d[i+3]>200)for(let k=0;k<3;k++)c[k].push(d[i+k]);return c.map(a=>a.sort((x,y)=>x-y)[a.length>>1]??0);};
export const toHex=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
