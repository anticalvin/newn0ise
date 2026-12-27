/* Hair and facial hair grooms for the Character editor. Our own code, no downloaded assets: every style is data (lengths per head region, comb direction, curl, volume,
   special builders) and becomes alpha-textured hair cards (clumped ribbons) rooted on the real scalp of the shaped body, skinned to the same skeleton.

   Why cards: they are what shipped game hair is made of. A card is a ribbon that follows a guide curve; its alpha texture carries the strand breakup (hundreds of fine strands,
   tapered tips, stray hairs), its vertex colours carry the colour system (root, length, tip, highlights, grey, per-card variation), and a Kajiya-Kay highlight along the card
   tangent gives the anisotropic sheen. A whole head is 1 to 6 thousand cards, light enough for phones.
   Pipeline: scalp roots (area weighted, blue-noise spaced, soft hairline with temple recession, sideburn and nape) -> guide march (comb field, lift, gravity, curl, collision against
   the real body so nothing sinks into the scalp or shoulders) -> ribbon with taper -> skin weights from the head bone, blending to the nearest body bones below the neck.
   Special builders: gathered ponytails and buns, three-ply braids, cornrows that follow the scalp, locs, bantu knots, plus beards, stubble and moustaches on the face.
   Limits (honest): no strand simulation here (the experimental Verlet hair in experimental.js is separate); cards are not individually lit like a path tracer; the
   hairline is a model, not scanned. Tuned by eye on both base bodies. */
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* lengths in cm. top, side (above the ears), back, nape; front = fringe length (null: same as top). fade: [lowest length, y where it starts to grow, y where it reaches the side length] in eye-distance units above the eye line.
   lift: how far hair stands off the scalp (cm) on top. flow: crown | back | forward | side | up. grav: how strongly length bends down. wave: straight | wavy | curly | coily | afro. */
import {lipSD} from './skinshade.js';
import {hairlineAt,hairGeometryRootAt,lineOf} from './hx/hairline.js';
const D={top:3,side:3,back:3,nape:2,front:null,lift:.6,flow:'crown',grav:.25,wave:'straight',amp:0,per:3,part:0,fade:null,w:.9,thick:.5,dens:1,tex:'strand',sb:0};
const st=(id,name,cat,o)=>{const r={id,name,cat,...D,...o};if(r.tex==='strand'&&Math.max(r.top,r.front||0)<=3)r.tex='short';return r;};
export const STYLES=[
  /* short and cropped */
  st('buzz','Buzz cut','Short',{top:.5,side:.4,back:.35,nape:.3,w:.35,grav:0,lift:0,dens:1.6}),
  st('crew','Crew cut','Short',{top:1.8,side:.5,back:.4,nape:.3,front:2.2,flow:'forward',w:.45,grav:.05,lift:.3,dens:1.4,fade:[.3,.2,1.1]}),
  st('lowfade','Low fade','Fades',{top:3.5,side:2,back:2.2,nape:2,w:.5,flow:'back',lift:.8,grav:.05,dens:1.3,fade:[.2,-.5,.5]}),
  st('midfade','Mid fade','Fades',{top:4.5,side:1.7,back:2,nape:1.5,w:.55,flow:'forward',front:5,lift:1,grav:.05,dens:1.3,fade:[.2,.1,1]}),
  st('highfade','High fade','Fades',{top:5,side:1.6,back:2,nape:1.5,w:.55,flow:'up',front:6,lift:1.6,grav:.05,dens:1.3,fade:[.2,.6,1.4]}),
  st('skinfade','Skin fade quiff','Fades',{top:7.5,side:1.8,back:2.2,nape:1.5,w:.7,flow:'up',front:9.5,lift:3,grav:.15,part:.3,dens:1.2,fade:[.12,.3,1.2]}),
  st('hightop','High top fade','Fades',{top:5.4,side:2.2,back:2.4,nape:1.5,w:.8,flow:'up',lift:5.2,grav:0,wave:'coily',amp:.35,per:.9,dens:1.7,fade:[.12,.4,1.2],tex:'coil'}),
  st('texcrop','Textured crop','Short',{top:5,side:2,back:2,nape:1.5,front:5,flow:'forward',w:.8,lift:1.4,grav:.25,wave:'wavy',amp:.25,per:2.2,fade:[.4,-.2,.9]}),
  st('french','French crop','Short',{top:4.5,side:1.2,back:1,nape:.8,front:3,flow:'forward',w:.75,lift:.6,grav:.45,fade:[.25,.1,1.1]}),
  st('caesar','Caesar','Short',{top:2.8,side:1.6,back:1.6,nape:1.2,front:2.4,flow:'forward',w:.55,grav:.2,lift:.4,dens:1.3}),
  st('ivy','Side part','Classic',{top:6,side:3.2,back:2.8,nape:2,front:6,flow:'side',part:1,w:.85,lift:1.2,grav:.4,fade:[1.2,-.3,.7]}),
  st('slick','Slick back','Classic',{top:8,side:5,back:6,nape:5,front:8,flow:'back',w:.9,lift:1,grav:.45,fade:[1.6,-.2,.9]}),
  st('pomp','Pompadour','Classic',{top:11,side:3,back:3,nape:2,front:11,flow:'up',w:1,lift:4.2,grav:.2,fade:[.5,0,1]}),
  st('quiff','Quiff','Classic',{top:8,side:4,back:4,nape:3,front:8,flow:'up',part:0,w:.9,lift:2.4,grav:.25,fade:[1,-.2,.8]}),
  st('combover','Comb over','Classic',{top:6,side:1.5,back:1.4,nape:1,front:6,flow:'side',part:1,w:.7,lift:.7,grav:.5,fade:[.3,.1,1]}),
  st('curtains','Curtains','Medium',{top:9,side:8,back:6,nape:5,front:11,flow:'side',part:1,w:1,lift:1.2,grav:.7,wave:'wavy',amp:.35,per:3.2}),
  st('texfringe','Messy fringe','Medium',{top:8,side:5,back:5,nape:4,front:9,flow:'forward',w:.95,lift:1.5,grav:.5,wave:'wavy',amp:.5,per:2.4,fade:[2,-.4,.7]}),
  /* curls and coils */
  st('curlytop','Curly top, taper','Curls',{top:7,side:3,back:3,nape:2,w:.8,flow:'crown',lift:3,grav:.12,wave:'curly',amp:.55,per:1.6,tex:'coil',dens:1.5,fade:[.3,-.2,.9]}),
  st('afro','Afro','Curls',{top:10,side:7,back:8,nape:5,w:1.1,flow:'crown',lift:9,grav:0,wave:'afro',amp:.9,per:1.5,tex:'coil',dens:1.7}),
  st('twistout','Twist out','Curls',{top:13,side:11,back:12,nape:10,w:1,flow:'crown',lift:6,grav:.1,wave:'coily',amp:.7,per:2,tex:'coil',dens:1.5}),
  st('curlylong','Long curls','Curls',{top:24,side:24,back:30,nape:30,w:1.3,flow:'side',part:.5,lift:2.5,grav:.35,wave:'curly',amp:.85,per:3.4,tex:'coil',dens:1.2}),
  st('fauxhawk','Faux hawk','Short',{top:6,side:.8,back:.8,nape:.5,front:7,flow:'up',w:.6,lift:3,grav:.1,dens:1.4,fade:[.2,.5,1.4]}),
  st('mohawk','Mohawk','Statement',{top:8,side:0,back:0,nape:0,front:7.5,flow:'up',w:.8,lift:6,grav:0,fade:[0,1.0,1.1],special:'mohawk',dens:1.2}),
  /* medium and long */
  st('undercutbun','Undercut, top knot','Statement',{top:12,side:.6,back:.6,nape:.4,w:.65,flow:'back',lift:1,grav:0,fade:[.3,.7,1.1],special:'knot'}),
  st('manbun','Man bun','Medium',{top:14,side:12,back:14,nape:12,w:1,flow:'back',lift:1,grav:0,special:'knot'}),
  st('mullet','Mullet','Statement',{top:6,side:6,back:22,nape:24,front:6,w:1,flow:'crown',lift:1.6,grav:.7,wave:'wavy',amp:.3,per:3.6,fade:[3,.2,.9]}),
  st('wolf','Wolf cut','Statement',{top:9,side:11,back:20,nape:21,front:10,w:1,flow:'forward',part:.4,lift:2.6,grav:.55,wave:'wavy',amp:.28,per:5,fade:[8,-.8,.7]}),
  st('shag','Shaggy layers','Medium',{top:11,side:12,back:17,nape:17,front:9,w:1,flow:'forward',part:.5,lift:2,grav:.6,wave:'wavy',amp:.45,per:3,fade:[9,-.9,.5]}),
  st('long','Long straight','Long',{top:34,side:34,back:46,nape:46,front:34,w:1.3,flow:'side',part:1,lift:.5,grav:.95,dens:.9}),
  st('longlayer','Long layers','Long',{top:24,side:30,back:42,nape:44,front:20,w:1.3,flow:'side',part:.7,lift:1.5,grav:.9,wave:'wavy',amp:.35,per:6,dens:.9}),
  st('beach','Beach waves','Long',{top:26,side:28,back:38,nape:38,front:24,w:1.3,flow:'side',part:.8,lift:2,grav:.85,wave:'wavy',amp:1.05,per:8.5,dens:.9}),
  st('bob','Bob','Medium',{top:14,side:12,back:11,nape:10,front:14,w:1.1,flow:'side',part:1,lift:1,grav:.9,fade:[9,-1.5,.2],cut:-1.4,slope:-.12}),
  st('lob','Lob','Medium',{top:22,side:20,back:18,nape:17,front:22,w:1.2,flow:'side',part:.8,lift:1.2,grav:.9,wave:'wavy',amp:.25,per:7,cut:-2.55}),
  st('pixie','Pixie','Short',{top:5,side:2,back:1.6,nape:1.2,front:6,flow:'forward',part:.6,w:.65,lift:1,grav:.35,fade:[.5,-.3,.8]}),
  st('bangs','Long with bangs','Long',{top:30,side:34,back:42,nape:42,front:8,w:1.2,flow:'side',part:0,lift:.6,grav:.9,special:'bangs',dens:.9,fcut:.4}),
  st('silvershag','Choppy shag','Statement',{top:10,side:11,back:14,nape:14,front:9,w:.9,flow:'forward',part:.4,lift:3,grav:.5,wave:'wavy',amp:.5,per:4.5,fade:[8,-.9,.6]}),
  /* tied, plaited, locked */
  st('highpony','High ponytail','Tied',{top:14,side:14,back:34,nape:34,w:1.1,flow:'back',lift:.6,grav:.8,special:'pony',tie:[0,1.5,-1.6]}),
  st('loosepony','Loose ponytail','Tied',{top:14,side:14,back:32,nape:32,w:1.1,flow:'back',lift:1,grav:.8,wave:'wavy',amp:.8,per:6,special:'pony',tie:[0,.9,-2.35],loose:17}),
  st('curlypony','High curly ponytail','Tied',{top:14,side:14,back:40,nape:40,w:1.1,flow:'back',lift:.5,grav:.8,wave:'curly',amp:.85,per:3.4,special:'pony',tie:[0,1.75,-1.75]}),
  st('lowpony','Low ponytail','Tied',{top:14,side:14,back:30,nape:30,w:1.1,flow:'back',lift:.5,grav:.85,special:'pony',tie:[0,-.2,-2.7]}),
  st('spacebuns','Space buns','Tied',{top:12,side:12,back:12,nape:12,w:.9,flow:'back',lift:.5,grav:0,special:'buns'}),
  st('cornrows','Cornrows','Braids',{top:12,side:10,back:16,nape:16,w:.8,flow:'back',lift:.25,grav:.6,special:'cornrows',tex:'braid',dens:1}),
  st('twobraids','Two braids','Braids',{top:12,side:10,back:34,nape:34,w:.8,flow:'back',lift:.25,grav:.6,special:'cornrows',tex:'braid',dens:1,lanes:6,rowR:.0115,gather:[.95,-.95,-1.75]}),
  st('boxbraids','Box braids','Braids',{top:36,side:34,back:44,nape:46,w:1.2,flow:'side',part:.15,lift:.5,grav:1,special:'box',tex:'braid'}),
  st('locs','Locs','Braids',{top:20,side:20,back:24,nape:24,w:1.5,flow:'side',part:.3,lift:.9,grav:.8,special:'locs',tex:'rope',amp:.2,per:6}),
  st('shortlocs','Short locs','Braids',{top:9,side:8,back:9,nape:8,w:1.3,flow:'crown',lift:2.2,grav:.35,special:'locs',tex:'rope',amp:.3,per:4}),
  st('bantu','Bantu knots','Braids',{top:7,side:7,back:7,nape:6,w:.9,flow:'crown',lift:1,grav:0,special:'knots',tex:'coil'}),
  st('pigtails','Pigtails','Tied',{top:14,side:14,back:26,nape:26,w:1,flow:'side',lift:.5,grav:.85,special:'pigtails',part:0}),
];
export const STYLE_BY_ID=Object.fromEntries(STYLES.map(s=>[s.id,s]));
const S=(id,o={})=>({...STYLE_BY_ID[id],...o});
/* library hairstyles, by the look on their thumbnail */
const LIB={bob01:S('bob',{cut:-1.35}),bob02:S('bob',{top:17,side:15,back:14,nape:13,front:17,cut:-1.7}),braid01:S('long',{top:20,side:20,back:52,nape:52,flow:'back',special:'plait',tie:[0,-.75,-2.35]}),long01:S('longlayer',{amp:.2}),
  ponytail01:S('highpony',{tie:[0,.75,-2.55],back:36,nape:36}),short01:S('texcrop'),short02:S('quiff'),short03:S('crew'),short04:S('ivy'),afro01:S('afro'),
  elvs_adrienne_hair:S('beach',{amp:1.3}),elvs_ashley_may_hair:S('beach',{top:22,side:22,back:28,nape:28,amp:1.2,per:6}),elvs_braided_rows:S('cornrows',{back:9,nape:9}),elvs_daisy_hair:S('beach',{amp:.8}),
  elvs_grump_hair:S('slick',{top:14,front:14,back:12,nape:11}),elvs_hazel_hair:S('beach',{amp:.6}),elvs_inverted_curly_bob:S('curlylong',{top:14,side:15,back:10,nape:7,amp:.8,per:3}),elvs_island_princess_hair:S('longlayer',{amp:.6,per:7}),
  elvs_lady_hippy_hair:S('long',{amp:.4,wave:'wavy',per:7}),elvs_lara_hair:S('long',{top:22,side:22,back:62,nape:62,flow:'back',special:'plait',tie:[0,.2,-2.6]}),elvs_maxwell_hair:S('pomp'),elvs_micky_afro:S('afro',{top:9,side:8,back:8}),
  elvs_short_daisy_hair:S('lob',{amp:.4}),elvs_short_side_do:S('bob',{part:1.4,partSide:-1,cut:-1.2}),elvs_wavy_bob:S('lob',{amp:.8,per:5}),elvs_reverse_french_braid_bun:S('manbun',{tie:[0,1.6,-1.7]}),faydaen_hair_1:S('shag',{top:15,side:17}),
  o4saken_long01:S('wolf'),toigo_blunt_bob:S('bob',{top:19,side:17,back:15,nape:14,front:19,cut:-1.75}),toigo_blunt_bob_with_bangs:S('bangs',{top:17,side:17,back:15,nape:14,cut:-1.75,fcut:.4}),toigo_curled_under_bob:S('bob',{top:18,side:16,back:14,nape:13,front:18,cut:-1.55}),
  toigo_curled_under_bob_with_bangs:S('bangs',{top:17,side:16,back:14,nape:13,cut:-1.55,fcut:.42}),toigo_inverted_bob:S('bob',{top:18,side:18,back:12,nape:9,front:19,cut:-1.25,slope:-.45}),toigo_inverted_bob_with_bangs:S('bangs',{top:17,side:18,back:12,nape:9,cut:-1.25,slope:-.45,fcut:.42}),o4saken_chinesebob01:S('bangs',{top:20,side:19,back:17,nape:15,cut:-1.6,fcut:.34})};
export const specFor=id=>typeof id!=='string'||id==='none'?null:id.startsWith('g:')?STYLE_BY_ID[id.slice(2)]||null:LIB[id]||(STYLE_BY_ID.longlayer);
/* facial hair. region zones in eye-distance coordinates; len in cm */
const sb=(id,name,o)=>({id,name,cat:'Facial hair',len:.35,w:.4,dens:1,jaw:1,cheek:1,chin:1,lip:1,sideburn:0,under:1,lift:.15,grav:.2,wave:0,...o});
export const BEARDS=[
  sb('stubble','Stubble',{len:.18,w:.28,dens:2.6,lift:.05}),
  sb('stubbleh','Heavy stubble',{len:.35,w:.3,dens:3}),
  sb('short','Short boxed beard',{len:1.2,w:.55,dens:2.2,lift:.2,cheek:.9}),
  sb('full','Full beard',{len:4.5,w:.8,dens:2,lift:.6,grav:.5,wave:.25,cheek:1,sideburn:1}),
  sb('goatee','Goatee',{len:2.2,w:.6,dens:2.2,jaw:0,cheek:0,sideburn:0,lip:.8,under:.5}),
  sb('chinstrap','Chinstrap',{len:1.1,w:.5,dens:2,cheek:.1,lip:0,chin:.3,sideburn:1,thin:1}),
  sb('moustache','Moustache',{len:1.2,w:.5,dens:2.4,jaw:0,cheek:0,chin:0,under:0}),
  sb('chevron','Heavy moustache',{len:1.05,w:.7,dens:2.3,jaw:0,cheek:0,chin:0,under:0}),
  sb('handlebar','Handlebar',{len:2.4,w:.7,dens:3,jaw:0,cheek:0,chin:0,under:0}),
  sb('mutton','Mutton chops',{len:2.4,w:.7,dens:2,chin:0,lip:0,under:0,sideburn:1,jaw:.2}),
  sb('soul','Soul patch',{len:1.2,w:.4,dens:2,jaw:0,cheek:0,lip:0,under:0,soul:1}),
];
export const BEARD_BY_ID=Object.fromEntries(BEARDS.map(s=>[s.id,s]));
export const isGroom=id=>typeof id==='string'&&id.startsWith('g:')&&!!STYLE_BY_ID[id.slice(2)];
export const isBeard=id=>typeof id==='string'&&id.startsWith('b:')&&!!BEARD_BY_ID[id.slice(2)];

/* hex -> [r,g,b] 0..1 (sRGB) */
const hex=h=>{h=String(h||'#3b2417').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16)||0,L=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);};return[L(n>>16&255),L(n>>8&255),L(n&255)];};
const mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];

/* ---- card textures: alpha carries strand breakup, rgb a brightness variation along each strand (all procedural, 128 x 512, mip-mapped) ---- */
function cardTexture(THREE,kind,seed){
  const W=128,Hh=512,cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const g=cv.getContext('2d'),r=rng(seed*131+kind.length*17);
  g.clearRect(0,0,W,Hh);
  const lines=kind==='rope'?9:kind==='braid'?3:kind==='coil'?26:kind==='short'?80:58;
  const line=(x0,x1,tipY,wd,al,sh,amp,ph,fr)=>{
    g.lineCap='round';let px=null,py=null;const N=64;
    for(let i=0;i<=N;i++){const t=i/N,y=t*tipY;let x=lerp(x0,x1,t)+amp*Math.sin(t*fr+ph);
      const tp=t>.78?1-(t-.78)/.22:1,w=Math.max(.35,wd*(.35+.65*tp)),a=Math.min(1,al*(t>.86?1-(t-.86)/.14*.9:1)),v=Math.round(255*Math.min(1,sh*(.78+.22*Math.cos(t*9+ph))));
      if(px!==null){g.strokeStyle=`rgba(${v},${v},${v},${a})`;g.lineWidth=w;g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke();}px=x;py=y;}
  };
  if(kind==='rope'){ /* twisted rope: diagonal ply stripes inside a fat cylinder silhouette */
    g.fillStyle='rgba(255,255,255,1)';for(let y=0;y<Hh;y+=3){const t=y/Hh,wd=W*(.38+.1*Math.sin(t*40))*(t>.9?1-(t-.9)*7:1),sh=Math.round(150+80*Math.sin(y*.16));g.fillStyle=`rgb(${sh},${sh},${sh})`;g.fillRect(W/2-wd/2,y,wd,3.4);}
    g.globalCompositeOperation='destination-in';g.fillStyle='#fff';g.fillRect(0,0,W,Hh);g.globalCompositeOperation='source-over';
    for(let i=0;i<60;i++)line(W/2+(r()-.5)*40,W/2+(r()-.5)*40,Hh*(.97+r()*.03),1.2,.5,1,3,r()*6,20);
  }else if(kind==='braid'){ /* three plies: staggered ovals */
    for(let y=-20;y<Hh;y+=34){for(let p=0;p<3;p++){const cx=W*(.25+.25*p)+(y/34%2?6:-6),sh=Math.round(150+70*r());g.fillStyle=`rgb(${sh},${sh},${sh})`;g.beginPath();g.ellipse(cx,y+p*11,W*.17,22,.0,0,Math.PI*2);g.fill();g.strokeStyle='rgba(60,60,60,.9)';g.lineWidth=1.4;g.stroke();}}
    const m=g.getImageData(0,0,W,Hh),d=m.data;for(let y=0;y<Hh;y++){const t=y/Hh,tp=t>.9?1-(t-.9)*10:1;for(let x=0;x<W;x++){const i=(y*W+x)*4;if(d[i+3]>0&&(x<W*.12||x>W*.88||tp<1))d[i+3]*=Math.max(0,tp);}}g.putImageData(m,0,0);
  }else if(kind==='beard'){ /* a tuft: a dozen or so coarse, kinked hairs of different lengths with skin between their ends */
    /* every hair starts and ends somewhere else, so neither end of the card shows as an edge */
    for(let i=0;i<15;i++){const u=(i+.5)/15,c=1-Math.abs(u-.5)*2,x0=W*(.07+.86*u)+(r()-.5)*6,y0=Hh*(.02+(.34-.22*c)*r()),y1=Hh*(.5+.5*Math.pow(r(),.8)*(.55+.45*c)),am=2+r()*4,ph=r()*6.28,fr=8+r()*11,wd=3.6+r()*2.4,sh=.62+.38*r(),lean=(u-.5)*W*.1+(r()-.5)*16;g.lineCap='round';let px=null,py;
      for(let k=0;k<=40;k++){const t=k/40,y=lerp(y0,y1,t),x=x0+lean*t+am*Math.sin(t*fr+ph),v=Math.round(255*sh*(.8+.2*Math.cos(t*8+ph)));if(px!==null){g.strokeStyle=`rgb(${v},${v},${v})`;g.lineWidth=wd*(1-.7*Math.pow(t,3));g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke();}px=x;py=y;}}
  }else{
    for(let i=0;i<lines;i++){const x0=(i+.5)/lines*W+(r()-.5)*W/lines*1.4,sway=(r()-.5)*W*.22,tip=Hh*(.82+.18*r()),amp=kind==='coil'?4+r()*7:kind==='wavy'?2+r()*2.5:.8+r()*1.2,fr=kind==='coil'?60+r()*30:kind==='wavy'?10+r()*4:5+r()*3;
      line(x0,x0+sway,tip,kind==='coil'?2.6+r()*2:kind==='short'?4.2+r()*3:2+r()*2.4,kind==='short'?.9:.55+.45*r(),.72+.28*r(),amp,r()*6.28,fr);}
    for(let i=0;i<7;i++){const x0=r()*W;line(x0,x0+(r()-.5)*W*.6,Hh*(.45+.4*r()),1,.55,1,2,r()*6,12);} /* stray hairs */
  }
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;
}

/* where scalp hair grows: src/hx/hairline.js */
export {hairlineAt};

/* 0..1 density of the beard zone. eyes y 0, nose base -.8, mouth -1.06, chin tip -1.7, front of the ear z -1.0.
   Cheek line: from the sideburn down and forward to the corner of the mouth, soft and uneven. Neck line: from behind the jaw to just above the Adam's apple. */
export function faceDensityAt(s,x,y,z,ear=9){
  const ax=Math.abs(x);if(z<-1.12||y>.12||y<-2.5)return 0;
  const wob=.045*Math.sin(x*11+y*3+.6)+.03*Math.sin(x*23-y*17+z*9),wob2=.03*Math.sin(x*31+y*27);
  const lips=ax<.5&&z>-.4?ss(-.05,-.012,lipSD(x,y)):0; /* hair grows right up to the border of the red and never on it */
  const mousLow=-.96-.16*ss(.25,.5,ax),mousTop=-.76-.2*ss(.12,.55,ax);
  const mous=(1-ss(.46,.62,ax+wob2))*ss(mousLow-.06,mousLow+.03,y)*(1-ss(mousTop-.05,mousTop+.04,y+wob2))*(.55+.45*ss(.015,.07,ax))*ss(0,.25,z);
  const strap=ss(.36,.46,ax)*(1-ss(.56,.72,ax))*ss(-1.6,-1.4,y)*(1-ss(-1.02,-.92,y)); /* joins moustache and beard at the corners of the mouth */
  const chin=(1-ss(.5,.72,ax))*ss(-2.3,-1.9,y+wob)*(1-ss(-1.36,-1.24,y+wob2))*(z>-.9?1:0);
  const cz=lerp(-.98,-.3,ss(.35,-.74,z)),cheekTop=cz-.12*Math.sin(Math.PI*ss(.35,-.74,z)),back=ss(-1.12,-1,z);
  const jaw=ss(.42,.62,ax)*ss(-2.2,-1.75,y+wob)*(1-ss(cheekTop-.2,cheekTop+.06,y+wob))*back;
  const side=ss(.95,1.05,ax)*(1-ss(-.8,-.66,z+wob2))*back*ss(-1,-.7,y)*(1-ss(.0,.12,y));
  const soul=(1-ss(.1,.2,ax))*(1-ss(.08,.17,Math.abs(y+1.31)));
  const edge=ss(.03,.1,ear);let d=Math.max(s.chin*chin,s.cheek*jaw,s.lip*mous,(s.chin&&s.lip&&s.jaw?1:0)*strap,(s.jaw&&s.cheek?1:0)*side,s.sideburn*side,(s.soul||s.chin&&s.lip?1:0)*soul*(s.soul?1:.6));
  // Whole beards need a shaped perimeter, not rectangular patches at the back of the
  // jaw. Taper along the jaw's turning surface and join the cheek to the chin without
  // raising hair into the mouth. Keep the deliberately isolated styles below as authored.
  if(shapedBeard(s)){
    const backLine=lerp(-1.06,-.72,ss(-.65,-2.15,y));
    const rear=ss(backLine-.13,backLine+.19,z+wob2);
    const bottom=-2.06+.30*ss(.38,1.05,ax)+.20*ss(-.34,-.95,z);
    const lower=ss(bottom-.10,bottom+.27,y+wob);
    const cheek=ss(.32,.58,ax)*lower*(1-ss(cheekTop-.23,cheekTop+.06,y+wob))*rear;
    const chin=(1-ss(.55,.81,ax))*lower*(1-ss(-1.29,-1.18,y+wob2))*ss(-.97,-.66,z);
    const burn=ss(.84,1.06,ax)*(1-ss(-.67,-.38,z+wob2))*rear*ss(-1.35,-.89,y)*(1-ss(-.05,.12,y));
    const join=ss(.32,.45,ax)*(1-ss(.61,.79,ax))*ss(-1.56,-1.30,y)*(1-ss(-.99,-.89,y))*rear;
    d=Math.max(s.chin*chin,s.cheek*cheek,s.lip*mous,join,burn,soul*.55);
  }
  if(s.id==='goatee')d=Math.max(chin*(1-ss(.4,.56,ax)),mous*.9,strap,soul*.7)*ss(-.62,-.36,z); /* the chin, not the front of the neck behind it */
  if(s.id==='chinstrap')d=Math.max(jaw*(1-ss(-1.42,-1.2,y+wob2-.55*ss(-.2,-.9,z))),chin*(1-ss(-1.66,-1.5,y)),side);
  if(s.id==='mutton')d=Math.max(side,jaw*ss(.62,.78,ax));
  if(s.lip&&!s.jaw&&!s.chin&&!s.cheek)d=mous*(1-ss(.36,.54,ax+wob2*.5));if(s.id==='soul')d=soul;
  return Math.max(0,Math.min(1,d*edge*(1-lips)));
}

/* Eye-relative face profiles shared by the strand render and export cards. Rather
   than sending every hair straight down (the scalp march), grow out from the
   facial surface and comb into a rounded chin and softly swept moustache. */
export const shapedBeard=s=>['full','short','stubble','stubbleh'].includes(s.id);
export const beardLipRoot=([x,y,z])=>y>-1.08&&Math.abs(x)<.68&&z>-.26;
export function beardLengthAt(s,q,d,jitter,scale=1){
  const [x,y,z]=q,ax=Math.abs(x),lip=beardLipRoot(q);
  if(s.len<.5)return s.len*.01*scale*(.72+.56*jitter)*(.34+.66*d);
  const chin=ss(-.91,-1.65,y),side=ss(.30,.94,ax),under=ss(-.35,-.93,z)*ss(-1.45,-2.06,y);
  // Facial length is sculpted across the entire jaw; at the tip, the central
  // chin is slightly shorter than its flanks so it cannot sharpen into a spike.
  const centre=1-.18*(1-ss(.10,.55,ax))*chin;
  const jaw=(.42+.62*chin)*lerp(.99,.73,side)*(1-.33*under)*centre;
  const L=(lip?(s.id==='full'?(0.60+.55*ss(.06,.54,ax)):.62*s.len):s.len*jaw)*.01*scale*(.73+.54*jitter)*(.42+.58*d);
  /* a moustache is trimmed at the lip: a hair rooted low is short, or it would hang over the mouth */
  return lip&&ax<.42?Math.min(L,(s.id==='full'?.0052:.0034)+Math.max(0,y+.93)*.075):L;
}
export function beardDirectionAt(s,q,n,t){
  const [x,y,z]=q,ax=Math.abs(x),sg=x>=0?1:-1,lip=beardLipRoot(q);
  // Very short hairs grow close to the local surface in its natural direction.
  // The long beard changes direction gradually, lips away from the centre,
  // cheeks forward around the curve of the jaw; neither is a flat curtain.
  const long=s.id==='full'?1:s.id==='short'?.35:0;
  const corner=ss(.10,.54,ax),side=ss(.18,.94,ax);
  const wave=long*Math.sin(t*7.8+x*12+y*7+z*4)*.12*ss(.02,.20,t);
  const fx=lip?sg*(.30+.48*corner):sg*(.12*side*(1-t)-.21*side*t)+wave;
  const fy=lip?lerp(-.33,-.85,corner):-1;
  const fz=lip?.10:lerp(.30,.54,side)*(1-.50*t)+wave*.65;
  let k=fx*n[0]+fy*n[1]+fz*n[2];
  const a=fx-n[0]*k,b=fy-n[1]*k,c=fz-n[2]*k;
  const mag=Math.hypot(a,b,c)||1;
  const lift=lerp(long?.72:.52,long?.20:.31,ss(.0,.85,t));
  const comb=1-lift,wx=a/mag*comb+n[0]*lift,wy=b/mag*comb+n[1]*lift,wz=c/mag*comb+n[2]*lift;
  // Once off the face, don't keep using the tangent of the original skin;
  // it should follow the soft volume underneath the jaw.
  const free=(lip?0:.68*long)*ss(.15,.85,t),dx=lerp(wx,fx,free),dy=lerp(wy,fy,free),dz=lerp(wz,fz,free);
  const len=Math.hypot(dx,dy,dz)||1;return [dx/len,dy/len,dz/len];
}


/* the line a clipper follows: level over the ear, dropping behind it towards the nape */
export const fadeLine=(s,z)=>s.fade[1]-.28*ss(-1.15,-1.9,z);
/* hair length in cm at a scalp point (eye-distance coordinates) */
export function lenAt(x,y,z,s,rnd){
  const t=ss(.55,1.45,y),front=s.front==null?s.top:s.front,ax=Math.abs(x);
  let side=s.side,back=s.back;
  const clip=s.fade&&s.fade[0]<2.5&&!s.special;
  if(s.fade&&!clip){let f=ss(s.fade[1],s.fade[2],y);if(s.fade[0]<.6)f*=f;side=lerp(s.fade[0],s.side,f);back=lerp(s.fade[0],s.back,f);}
  let base=z>-1.5?side:back;const nape=s.fade&&s.fade[0]<2.5?Math.min(s.nape,s.fade[0]):s.nape;if(z<-1.5)base=lerp(base,nape,ss(-.3,-1.7,y));
  /* clipped cuts get shorter over the crown towards the back, where long hair could only stick out */
  const top=clip&&s.lift<=5?lerp(s.top,Math.min(s.top,Math.max(1.6,Math.max(s.back,s.side)*(s.wave==='curly'||s.wave==='coily'?1.5:1.15))),ss(-.75,-1.85,z)):s.top;
  let L=lerp(base,top,t);
  if(z>.1)L=lerp(L,front,ss(.1,1.1,z)*ss(.9,1.4,y)*(1-ss(.9,1.5,ax)));
  if(s.special==='mohawk')L=lerp(.1,s.top,1-ss(.28,.55,ax))*(1-ss(.9,1.3,ax));
  if(s.special==='mohawk'&&ax>.5)L=0;
  if(s.special==='bangs'&&z>.35&&y>.9)L=s.front*(1-ss(.9,1.2,ax));
  /* a taper: going up, hair may only get longer about as fast as the head gives it room to hang. Any faster and every tip lands on the same line, which reads as a shelf */
  if(clip){const y0=fadeLine(s,z),u=Math.max(0,y-y0+.08),lo=s.fade[0]*(.45+.55*ss(-1.5,y0,y)),cap=lo+(.55*u+1.6*u*u)*(s.lift>5?1+2.2*ss(.6,1.7,y):1);const k=.6;L=L+k<cap?L:Math.max(lo*.8,-k*Math.log(Math.exp(-L/k)+Math.exp(-cap/k)));L=Math.max(L,Math.min(lo,s.fade[0])*.8);}
  return Math.max(0,L*(.92+.16*rnd()));
}

/* a beard card is a tuft of hairs, not one hair: this wide, in cm */
const tuftW=s=>.42+.05*s.len;
export function createHairGen({THREE,H,bump=()=>{}}){
  const V=THREE.Vector3;
  const texCache={};const tex=k=>texCache[k]||(texCache[k]=cardTexture(THREE,k,7));
  let mat=null,meshes={hair:null,beard:null,cap:null},last={},busy=false,pending=false,stats={cards:0,tris:0,ms:0};
  /* ---- material: tangent-aware two-lobe Kajiya-Kay highlight, light wrap, per-card vertex colour, alpha to coverage ---- */
  function material(kind){
    const key='m'+kind;if(texCache[key])return texCache[key];
    const m=new THREE.MeshStandardMaterial({vertexColors:true,map:tex(kind),roughness:.62,metalness:0,side:THREE.DoubleSide,alphaTest:.28,alphaToCoverage:true,envMapIntensity:.55});
    m.onBeforeCompile=sh=>{
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 stan;varying vec3 vTan;').replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvTan=normalize(normalMatrix*normalize((skinMatrix*vec4(stan,0.)).xyz));');
      const chunk=THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
        `reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
	{ vec3 T = normalize( vTan ); vec3 Lh = directLight.direction; vec3 Hh = normalize( Lh + geometryViewDir ); float nl = dot( geometryNormal, Lh );
	  float wrap = saturate( ( nl + 0.45 ) / 1.45 ); reflectedLight.directDiffuse += directLight.color * material.diffuseContribution * 0.318 * max( wrap - dotNL, 0.0 );
	  vec3 T1 = normalize( T - geometryNormal * 0.1 ); vec3 T2 = normalize( T + geometryNormal * 0.3 );
	  float s1 = sqrt( max( 0.0, 1.0 - pow( dot( T1, Hh ), 2.0 ) ) ); float s2 = sqrt( max( 0.0, 1.0 - pow( dot( T2, Hh ), 2.0 ) ) );
	  float lit = saturate( abs( nl ) * 3.0 + 0.1 );
	  reflectedLight.directSpecular += directLight.color * lit * ( vec3( 0.85 ) * pow( s1, 160.0 ) * 0.025 + material.diffuseContribution * 1.1 * pow( s2, 55.0 ) * 0.05 ); }`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTan;').replace('#include <lights_physical_pars_fragment>',chunk)
        .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n\tmaterial.specularColor = vec3( 0.0 ); material.specularF90 = 0.0;');
    };
    m.customProgramCacheKey=()=>'n0hairgen-1';texCache[key]=m;return m;
  }
  const headBone=()=>H.skeleton.bones.findIndex(b=>b.name==='head');
  function frame(){
const bp=n=>new V().setFromMatrixPosition(H.skeleton.boneInverses[H.skeleton.bones.findIndex(b=>b.name===n)].clone().invert()),a=bp('eye.L'),b=bp('eye.R');
    const em=a.clone().add(b).multiplyScalar(.5),ip=a.distanceTo(b)||.06;return {em,ip};
  }
  /* ---- body access: expanded vertices (meters, rest pose), normals, skin weights, a spatial hash for collision and nearest weights ---- */
  function bodyData(){
    const g=H.body.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,SI=g.attributes.skinIndex.array,SW=g.attributes.skinWeight.array,I=g.index.array;
    const n=P.length/3,cell=.014,map=new Map(),key=(x,y,z)=>((Math.floor(x/cell)+2048)*4096+(Math.floor(y/cell)+2048))*4096+(Math.floor(z/cell)+2048);
    const minY=frame().em.y-.62;
    for(let i=0;i<n;i++){if(P[i*3+1]<minY)continue;const k=key(P[i*3],P[i*3+1],P[i*3+2]);let l=map.get(k);if(!l)map.set(k,l=[]);l.push(i);}
    const near=(x,y,z,r)=>{const c=Math.ceil(r/cell);let best=-1,bd=r*r;const cx=Math.floor(x/cell),cy=Math.floor(y/cell),cz=Math.floor(z/cell);
      for(let a=-c;a<=c;a++)for(let b=-c;b<=c;b++)for(let d=-c;d<=c;d++){const l=map.get(((cx+a+2048)*4096+(cy+b+2048))*4096+(cz+d+2048));if(!l)continue;for(const i of l){const dx=P[i*3]-x,dy=P[i*3+1]-y,dz=P[i*3+2]-z,d2=dx*dx+dy*dy+dz*dz;if(d2<bd){bd=d2;best=i;}}}
      return best;};
    return {P,N,SI,SW,I,n,near};
  }
  /* ---- scalp / face regions in eye-distance coordinates: q = ((p - eyeMid) / ip) ; +z faces forward ---- */
  /* ---- the generator ---- */
  function* gen(spec,opt,beard){
    const {em,ip}=frame(),B=bodyData(),hb=headBone(),rnd=rng((opt.seed||1)*977+(beard?91:7)),cm=.01;
    const hj=new V().setFromMatrixPosition(H.skeleton.boneInverses[hb].clone().invert());
    const cards=[];const Q=(p)=>[(p[0]-em.x)/ip,(p[1]-em.y)/ip,(p[2]-em.z)/ip];
    const C=new V(em.x,em.y+.04,em.z-.045); /* head centre for outward directions */
    const col={base:hex(opt.color),root:hex(opt.root||opt.color),tip:hex(opt.tip||opt.color),hl:hex(opt.hl||'#d9b27a')};
    const rootAmt=opt.rootAmt==null?.35:opt.rootAmt,hlAmt=opt.hlAmt==null?0:opt.hlAmt,grey=opt.grey||0,lenScale=opt.length||1,densK=opt.density||1;
    const skinAt=(p,k)=>{ /* head bone above the neck, nearest body bones below, blended by k */
      const out=new Map();const add=(i,w)=>{if(w>1e-4)out.set(i,(out.get(i)||0)+w);};add(hb,1-k);
      if(k>0){const v=B.near(p.x,p.y,p.z,.05);if(v>=0)for(let j=0;j<4;j++)add(B.SI[v*4+j],B.SW[v*4+j]*k);else add(hb,k);}
      const top=[...out].sort((a,b)=>b[1]-a[1]).slice(0,4),t=top.reduce((s,e)=>s+e[1],0)||1;return top.map(e=>[e[0],e[1]/t]);};
    /* collision: push a point out of the body to a standoff along the vertex normal */
    const standoff=(p,off)=>{const v=B.near(p.x,p.y,p.z,off+.018);if(v<0)return;const nx=B.N[v*3],ny=B.N[v*3+1],nz=B.N[v*3+2],d=(p.x-B.P[v*3])*nx+(p.y-B.P[v*3+1])*ny+(p.z-B.P[v*3+2])*nz;
      if(d<off){const k=off-d;p.x+=nx*k;p.y+=ny*k;p.z+=nz*k;}};
    /* scalp triangles */
    const tris=[],cum=[];let tot=0;const a=new V(),b=new V(),c=new V(),e1=new V(),e2=new V();
    // Preserve existing seeded guide roots and their draw order; fuller coverage belongs in the cap.
    const region=beard?(x,y,z,nx,ny,nz)=>faceDensityAt(spec,x,y,z):(x,y,z)=>hairGeometryRootAt(x,y,z,spec);
    for(let t=0;t<B.I.length;t+=3){const i0=B.I[t],i1=B.I[t+1],i2=B.I[t+2];
      const yy=Math.max(B.P[i0*3+1],B.P[i1*3+1],B.P[i2*3+1]);if(yy<em.y-(beard?.3:.05)||yy>em.y+.2)continue;
      if(B.P[i0*3+1]<em.y-(beard?.3:.05)&&B.P[i1*3+1]<em.y-(beard?.3:.05))continue;
      const xs=Math.max(Math.abs(B.P[i0*3]),Math.abs(B.P[i1*3]),Math.abs(B.P[i2*3]));if(xs>ip*3.2)continue;
      a.fromArray(B.P,i0*3);b.fromArray(B.P,i1*3);c.fromArray(B.P,i2*3);const ar=e1.subVectors(b,a).cross(e2.subVectors(c,a)).length()*.5;if(ar<1e-9)continue;tot+=ar;cum.push(tot);tris.push(t);}
    if(!tris.length)return [];
    /* count from coverage: card area is width x length, about 60% opaque */
    const sw=(beard?Math.max(.09,spec.w*.22):(spec.w||.9))*cm,avgL=beard?spec.len*cm:(spec.special==='cornrows'||spec.special==='box'||spec.special==='locs'||spec.special==='knots'?0:1);
    const pickP=()=>{const r=rnd()*tot;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<r)lo=m+1;else hi=m;}return tris[lo];};
    let acc0=0;for(let g=0;g<500;g++){const t=pickP();let r1=rnd(),r2=rnd();if(r1+r2>1){r1=1-r1;r2=1-r2;}const w0=1-r1-r2,i0=B.I[t],i1=B.I[t+1],i2=B.I[t+2];const px=w0*B.P[i0*3]+r1*B.P[i1*3]+r2*B.P[i2*3],py=w0*B.P[i0*3+1]+r1*B.P[i1*3+1]+r2*B.P[i2*3+1],pz=w0*B.P[i0*3+2]+r1*B.P[i1*3+2]+r2*B.P[i2*3+2];const q=Q([px,py,pz]);acc0+=region(q[0],q[1],q[2],0,0,1);}
    const scalpArea=tot*acc0/500,area=scalpArea;
    let nCards;
    if(beard&&spec.len>=.5)nCards=Math.min(opt.tier==='Low'?4200:6500,Math.round(area/(tuftW(spec)*cm*spec.len*cm*.6)*13*(spec.dens||1)*densK));
    else if(beard)nCards=Math.min(16000,Math.round(area/(sw*Math.max(spec.len*cm,.004)*.6)*(spec.dens||1)*densK*(spec.len<.5?.45:1.6)));
    else{nCards=Math.round(scalpArea/(sw*sw*.6)*2.1*spec.dens*densK);nCards=Math.max(300,Math.min(opt.tier==='Low'?1800:6500,nCards));}
    const pick=()=>{const r=rnd()*tot;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<r)lo=m+1;else hi=m;}return tris[lo];};
    const roots=[],grid=new Map(),sp=Math.sqrt(area/Math.max(nCards,1))*.45,gk=(x,y,z)=>Math.floor(x/sp)+','+Math.floor(y/sp)+','+Math.floor(z/sp);
    const specialSparse=['cornrows','box','locs','knots'].includes(spec.special);
    if(specialSparse&&!beard){ /* sparse structured roots handled below */ }
    else for(let g=0;roots.length<nCards&&g<nCards*7;g++){
      const t=pick();let r1=rnd(),r2=rnd();if(r1+r2>1){r1=1-r1;r2=1-r2;}const w0=1-r1-r2,i0=B.I[t],i1=B.I[t+1],i2=B.I[t+2];
      const px=w0*B.P[i0*3]+r1*B.P[i1*3]+r2*B.P[i2*3],py=w0*B.P[i0*3+1]+r1*B.P[i1*3+1]+r2*B.P[i2*3+1],pz=w0*B.P[i0*3+2]+r1*B.P[i1*3+2]+r2*B.P[i2*3+2];
      let nx=w0*B.N[i0*3]+r1*B.N[i1*3]+r2*B.N[i2*3],ny=w0*B.N[i0*3+1]+r1*B.N[i1*3+1]+r2*B.N[i2*3+1],nz=w0*B.N[i0*3+2]+r1*B.N[i1*3+2]+r2*B.N[i2*3+2];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
      const q=Q([px,py,pz]),d=region(q[0],q[1],q[2],nx,ny,nz);if(d<=0||rnd()>d)continue;
      const k=gk(px,py,pz);if(grid.has(k)&&rnd()<.8)continue;grid.set(k,1);
      roots.push({p:new V(px,py,pz),n:new V(nx,ny,nz),q,d,tri:t});
      if((g&1023)===0)yield;}
    return {B,spec,opt,beard,roots,hb,em,ip,C,col,rootAmt,hlAmt,grey,lenScale,skinAt,standoff,rnd,hj,Q,cm,rootsOnly:specialSparse};
  }
  /* face regions for beards (eye-distance coordinates, +z forward) */
  /* builds cards from generated roots (a generator so the page stays responsive) */
  function* build(ctx){
    const {B,spec,opt,beard,roots,hb,em,ip,C,col,rootAmt,hlAmt,grey,lenScale,skinAt,standoff,rnd,cm,hj}=ctx;
    const pos=[],nrm=[],uv=[],colr=[],tan=[],sI=[],sW=[],idx=[];let vc=0,cardsN=0;
    const flowAt=(p,q,n)=>{ /* comb direction in the tangent plane */
      let f;
      switch(spec.flow){
        case'back':f=new V(0,.15,-1);break;
        case'forward':f=new V(spec.part?Math.sign(q[0]||1)*spec.part*.5:0,0,1);break;
        case'side':{const side=(spec.partSide||1),sg=(q[0]-side*.45)>0?1:-1;f=new V(sg*(.25+.35*(spec.part||0)),-.25,.12);break;}
        case'up':f=new V(0,1,.35);break;
        default:{f=new V(p.x-em.x,-.05,p.z-(em.z-.06));}
      }
      const dn=f.dot(n);f.addScaledVector(n,-dn);if(f.lengthSq()<1e-6)f.set(0,-1,0).addScaledVector(n,n.y);return f.normalize();};
    const G=new V(0,-1,0),T=new V(),Sd=new V(),Nn=new V();
    const addCard=(pts,wid,rootQ,opts={})=>{
      const m=pts.length;if(m<2)return;const w0=wid;
      const base=vc;let totalLen=0;for(let i=1;i<m;i++)totalLen+=pts[i].distanceTo(pts[i-1]);
      const jit=.78+.3*rnd(),isHl=rnd()<hlAmt,isGrey=rnd()<grey;let acc=0;
      const cardCol=(t)=>{let c=mix3(col.root,col.base,ss(0,Math.max(.05,rootAmt),t));c=mix3(c,col.tip,ss(.55,1,t)*(opt.tip?1:0));if(isHl)c=mix3(c,col.hl,.8*ss(.1,.5,t)+.1);if(grey>0)c=mix3(c,[.5,.5,.5],beard?grey*(isGrey?.75:.4):isGrey?.5:grey*.42);return c;};
      for(let i=0;i<m;i++){
        const t=acc/Math.max(totalLen,1e-6);
        const pm=pts[Math.max(0,i-1)],pn=pts[Math.min(m-1,i+1)];T.subVectors(pn,pm);if(T.lengthSq()<1e-12)T.set(0,-1,0);T.normalize();
        const out=opts.out||new V(pts[i].x-C.x,0,pts[i].z-C.z);if(!opts.out){if(pts[i].y>C.y+.06)out.set(pts[i].x-C.x,pts[i].y-C.y,pts[i].z-C.z);}
        if(out.lengthSq()<1e-8)out.set(0,0,1);out.normalize();
        Sd.crossVectors(T,out);if(Sd.lengthSq()<1e-8)Sd.set(1,0,0);Sd.normalize();Nn.crossVectors(Sd,T).normalize();
        const taper=beard?(spec.len>=.5?1-.3*t:1-.85*t):(1-.45*Math.pow(t,2.2)),ww=w0*taper*(opts.wk||1)*.5;
        const sk=skinAt(pts[i],opt.noBody?0:ss(hj.y-.01,hj.y-.14,pts[i].y)*(beard?0:1));
        const c=cardCol(t),cc=[Math.min(1,c[0]*jit*(opts.shade||1)),Math.min(1,c[1]*jit*(opts.shade||1)),Math.min(1,c[2]*jit*(opts.shade||1))];
        for(const sgn of [-1,1]){
          pos.push(pts[i].x+Sd.x*ww*sgn,pts[i].y+Sd.y*ww*sgn,pts[i].z+Sd.z*ww*sgn);nrm.push(Nn.x,Nn.y,Nn.z);uv.push(sgn<0?0:1,1-t);colr.push(cc[0],cc[1],cc[2]);tan.push(T.x,T.y,T.z);
          for(let k=0;k<4;k++){const e=sk[k];sI.push(e?e[0]:0);sW.push(e?e[1]:0);}vc++;}
        if(i<m-1){acc+=pts[i+1].distanceTo(pts[i]);const o=base+i*2;idx.push(o,o+1,o+2,o+1,o+3,o+2);}
      }
      cardsN++;
    };
    const wobble=(kind,amp,per)=>{ /* returns offset fn: lateral displacement for curls */
      return (t,L,ph)=>{const u=t*L/(per*cm)*Math.PI*2+ph;return [Math.cos(u)*amp*cm,Math.sin(u)*amp*cm];};};
    /* ---- one free-hanging guide ---- */
    const guide=(root,L,o={})=>{
      const lift=(o.lift??spec.lift)*cm,N=Math.max(3,Math.min(11,Math.round(L/(o.seg||.022)))),step=L/N;
      const n=root.n.clone(),f=flowAt(root.p,root.q,n);
      let d=n.clone().multiplyScalar(.55+Math.min(.8,lift*14)).addScaledVector(f,.7).normalize();
      const wv=wobble(spec.wave,spec.amp*(o.curlK??1),spec.per),ph=rnd()*6.28,perp1=new V(),perp2=new V();
      const p=root.p.clone();p.addScaledVector(n,.0015);const pts=[p.clone()];
      const gw0=spec.grav*(o.gravK??1),lenK=Math.min(1,L/.06);
      for(let i=1;i<=N;i++){const t=i/N;
        const f2=flowAt(p,Q2(p),n);const gw=Math.min(.97,gw0*lenK*(.3+.7*Math.pow(t,.6)));
        const liftW=(1-t)*Math.min(1,lift*22);
        const tgt=f2.clone().multiplyScalar((1-gw)*(1-liftW*.5)).addScaledVector(G,gw).addScaledVector(n,liftW*.6*(1-gw)).normalize();
        d.lerp(tgt,.5).normalize();
        p.addScaledVector(d,step);
        standoff(p,(o.standoff??.004)+(root.layer||0)*.003);
        const q=p.clone();
        if(spec.wave!=='straight'&&spec.amp>0){perp1.set(d.y,-d.x,0);if(perp1.lengthSq()<1e-6)perp1.set(0,d.z,-d.y);perp1.normalize();perp2.crossVectors(d,perp1).normalize();const [wx,wy]=wv(t,L,ph);const grow=ss(0,.18,t);q.addScaledVector(perp1,wx*grow).addScaledVector(perp2,wy*grow);}
        pts.push(q);
      }
      return pts;
    };
    const Q2=(p)=>[(p.x-em.x)/ip,(p.y-em.y)/ip,(p.z-em.z)/ip];
    /* ---- gathered styles: path from the root to a tie point, then hanging or wrapped ---- */
    const tieP=(tp)=>new V(em.x+tp[0]*ip,em.y+tp[1]*ip,em.z+tp[2]*ip);
    const gathered=(root,tieList,o)=>{
      const tieAt=tieList.length>1?tieList[root.q[0]<0?0:1]:tieList[0];
      const L=o.L,N=9,pts=[];const c0=root.p.clone().addScaledVector(root.n,.003);
      const mid=c0.clone().lerp(tieAt,.5).addScaledVector(root.n,.012+rnd()*.004);
      const jx=(rnd()-.5)*.012,jy=(rnd()-.5)*.012,jz=(rnd()-.5)*.008;
      const tg=tieAt.clone().add(new V(jx,jy,jz));
      for(let i=0;i<=4;i++){const t=i/4,a1=c0.clone().lerp(mid,t),b1=mid.clone().lerp(tg,t),p=a1.lerp(b1,t);standoff(p,.0035);pts.push(p);}
      if(o.kind==='bun'||o.kind==='knot'){ /* wrap around the tie point */
        const rr=(o.r||.026)*(.6+.5*rnd()),turns=1.2+rnd()*.5,ph=rnd()*6.28,ax=o.axis||new V(0,0,1);
        const u=new V(1,0,0),v=new V().crossVectors(ax,u).normalize();
        for(let i=1;i<=10;i++){const t=i/10,ang=ph+t*turns*Math.PI*2,r2=rr*(1-.35*t);pts.push(tg.clone().addScaledVector(u,Math.cos(ang)*r2).addScaledVector(v,Math.sin(ang)*r2).addScaledVector(ax,(rnd()-.5)*.012+t*.008));}
      }else{ /* hang from the tie, with a little fan and wave */
        const dir=new V(0,-1,-.25).normalize(),fan=(rnd()-.5)*.018,last=pts[pts.length-1].clone();
        for(let i=1;i<=N;i++){const t=i/N,p=last.clone().addScaledVector(dir,L*t).add(new V(fan*t*1.4+Math.sin(t*5+jx*300)*.004*(spec.wave==='straight'?.3:1)*t,0,Math.sin(t*3.1+jy*300)*.004*t));
          const bk=Math.pow(t,1.3)*.1*(o.kink||1);p.z-=bk*.2;standoff(p,.006);pts.push(p);}
      }
      return pts;
    };
    /* ---- build per style ---- */
    const Lmul=lenScale*cm;
    const finish=()=>{};void finish;
    const w=(spec.w||.9)*cm;
    const sw=spec.special;
    if(beard){
      for(let ri=0;ri<roots.length;ri++){const r=roots[ri];r.layer=rnd();
        const shaped=shapedBeard(spec);
        let L=shaped?Math.max(.00025,beardLengthAt(spec,r.q,r.d,rnd(),lenScale)):Math.max(.0015,spec.len*cm*lenScale*(.75+.5*rnd())*(.55+.45*r.d));
        const f=new V(0,-1,.1);if(spec.id==='moustache'||spec.id==='goatee'||spec.id==='soul'){f.set(Math.sign(r.q[0])*.5*(spec.id==='moustache'?1:0),-1,.2);}
        const n=r.n,N=Math.max(2,Math.min(6,Math.round(L/.007))),pts=[r.p.clone().addScaledVector(n,.0008)];
        const p=r.p.clone();let d=n.clone().multiplyScalar(.5).addScaledVector(f.clone().sub(n.clone().multiplyScalar(f.dot(n))).normalize(),.8).normalize();
        for(let i=1;i<=N;i++){
          const t=i/N;
          if(shaped)d.fromArray(beardDirectionAt(spec,r.q,n.toArray(),(i-.5)/N));
          else d.lerp(new V(0,-1,-.1),.15*t*(spec.grav*2)).normalize();
          p.addScaledVector(d,L/N);const q=p.clone();
          if(!shaped)q.x+=Math.sin(t*6+r.q[1]*9)*spec.wave*.004*t;
          standoff(q,.0008+(shaped&&spec.len<.5?0:(spec.lift||0)*cm*(shaped?.35:.5)));pts.push(q);
          if(shaped)p.copy(q);
        }
        addCard(pts,(spec.len>=.5?Math.max(.13,Math.min(tuftW(spec),L/cm*.5))*(beardLipRoot(r.q)?.75:1):Math.max(shaped&&spec.len<.5?.065:.09,spec.w*.22))*cm*(.8+.4*rnd()),r.q,{shade:.8+.25*rnd(),out:n.clone()});
        if((ri&255)===0)yield;}
    }else if(sw==='cornrows'){
      /* rows from the hairline to the nape, plaited along the scalp, tails hang */
      const rows=11;
      for(let k=0;k<rows;k++){const xq=(k/(rows-1)-.5)*2*1.15*(.9);
        const path=[];const zs=[];for(let z=1.0;z>-2.6;z-=.12)zs.push(z);
        for(const zq of zs){const wx=xq*(1-.25*Math.max(0,-zq-1)/1.6)*(zq<-1.6?.7:1),wz=zq;const pt=scalpPoint(wx,wz);if(!pt)continue;const q=Q2(pt);const d=hairGeometryRootAt(q[0],q[1],q[2],spec);if(d<.5&&path.length===0)continue;if(d<.35&&path.length>2)break;path.push(pt);}
        if(path.length<4)continue;
        for(let ply=0;ply<2;ply++){const pts=path.map((p,i)=>{const q=p.clone();const off=Math.sin(i*1.4+ply*Math.PI)*.0028;q.x+=off;return q.addScaledVector(scalpNormal(p),.003);});
          const tail=pts[pts.length-1].clone(),L=spec.back*cm*lenScale*(.8+.3*rnd());for(let i=1;i<=7;i++){const t=i/7,p2=tail.clone().add(new V(Math.sin(t*4+k)*.003,-L*t,-.015*t-.01*t*t));standoff(p2,.006);pts.push(p2);}
          addCard(pts,w*1.9,[xq,0,0],{wk:1,shade:.9+.1*ply});}
        yield;}
    }else if(sw==='box'||sw==='locs'||sw==='knots'){
      const spacing=(sw==='knots'?.04:sw==='box'?.019:.016)*(ctx.opt.density?1/Math.sqrt(ctx.opt.density):1),pts0=[];
      for(let zq=-2.2;zq<1.3;zq+=spacing/ip){for(let xq=-1.7;xq<=1.7;xq+=spacing/ip*(1+.0)){const jx=xq+(rnd()-.5)*spacing/ip*.5,jz=zq+(rnd()-.5)*spacing/ip*.5;const pt=scalpPoint(jx,jz);if(!pt)continue;const q=Q2(pt),d=hairGeometryRootAt(q[0],q[1],q[2],spec);if(d<.7)continue;pts0.push({p:pt,q,n:scalpNormal(pt),layer:rnd()});}}
      let ri=0;for(const r of pts0){
        const L=lenAt(r.q[0],r.q[1],r.q[2],spec,rnd)*Lmul;if(L<.01)continue;
        if(sw==='knots'){ /* small coil standing on the scalp */
          const pts=[r.p.clone().addScaledVector(r.n,.002)],rr=.013;const u=new V(1,0,0).sub(r.n.clone().multiplyScalar(r.n.x)).normalize(),v=new V().crossVectors(r.n,u).normalize();
          for(let i=1;i<=14;i++){const t=i/14,ang=t*Math.PI*2*2.2,rad=rr*(1-.5*t);pts.push(r.p.clone().addScaledVector(r.n,.004+t*.016).addScaledVector(u,Math.cos(ang)*rad).addScaledVector(v,Math.sin(ang)*rad));}
          addCard(pts,.016,r.q,{out:r.n,wk:1.1});addCard(pts,.016,r.q,{out:new V().crossVectors(r.n,u),wk:1.1,shade:.9});
        }else{
          const pts=guide({p:r.p,n:r.n,q:r.q,layer:0},L,{lift:spec.lift,curlK:1,standoff:.004,seg:.04});
          if(sw==='box'){ /* three plies weave around the centre line */
            for(let ply=0;ply<3;ply++){const pp=pts.map((p,i)=>{const t=i/(pts.length-1),a1=t*L/(.012)+ply*2.09,q=p.clone();q.x+=Math.cos(a1)*.0028*ss(0,.1,t);q.z+=Math.sin(a1)*.0028*ss(0,.1,t);return q;});addCard(pp,w*.9,r.q,{wk:1,shade:.82+.12*ply});}
          }else{addCard(pts,w*1.35,r.q,{out:new V(1,0,0),wk:1});addCard(pts,w*1.35,r.q,{out:new V(0,0,1),wk:1,shade:.92});}
        }
        if((ri++&63)===0)yield;}
    }else{
      /* generic and tied styles */
      const tie=spec.tie?[tieP(spec.tie)]:null;
      for(let ri=0;ri<roots.length;ri++){const r=roots[ri];r.layer=rnd()*rnd();
        let L=lenAt(r.q[0],r.q[1],r.q[2],spec,rnd)*Lmul;
        if(sw==='mohawk'&&L<.004)continue;if(L<.0025)continue;
        let pts;
        if(sw==='pony'||sw==='pigtails'||sw==='buns'||sw==='knot'){
          const q=r.q;let eligible=q[1]>(sw==='pony'?(spec.tie[1]>1?.2:-1.4):sw==='knot'?.7:-.2)&&L>.03;
          if(sw==='knot'&&(spec.fade&&q[1]<spec.fade[1]))eligible=false;
          if(eligible){
            let tl=null,kind=null,o2={};
            if(sw==='pony'){tl=[tie[0]];o2={L:Math.max(.05,L*.9*(.85+.3*rnd()))};}
            else if(sw==='pigtails'){tl=[tieP([-1.9,-.2,-.75]),tieP([1.9,-.2,-.75])];o2={L:Math.max(.05,spec.back*cm*lenScale*.6*(.8+.4*rnd()))};}
            else if(sw==='buns'){tl=[tieP([-1.1,1.55,-.9]),tieP([1.1,1.55,-.9])];kind='bun';o2={kind:'bun',r:.03,axis:new V(0,0,1)};}
            else{tl=[tieP([0,1.9,-1.1])];kind='knot';o2={kind:'knot',r:.034,axis:new V(0,.3,1).normalize()};}
            if(sw==='knot'||sw==='buns'||sw==='pony'||sw==='pigtails'){pts=gathered(r,tl,{...o2,L:o2.L||.1,kink:.6});}
          }
        }
        if(!pts){ if(sw==='knot'&&r.q[1]>.7&&L>.03){}
          if(sw==='mohawk'&&Math.abs(r.q[0])>.55)continue;
          pts=guide(r,L); }
        addCard(pts,w*(.8+.5*rnd()),r.q,{wk:1,shade:.75+.25*(1-r.layer)});
        if(r.d<.6&&r.q[2]>-.4&&rnd()<.6){const bp=guide({p:r.p,n:r.n,q:r.q,layer:0},.009+.008*rnd(),{lift:.2,standoff:.0015,seg:.006,gravK:.2});addCard(bp,.0022,r.q,{wk:1,shade:.8});}
        if((ri&127)===0)yield;}
    }
    /* scalp helpers (heightfield) */
    return {pos,nrm,uv,colr,tan,sI,sW,idx,cards:cardsN,verts:vc};
    function scalpPoint(xq,zq){const x=em.x+xq*ip,z=em.z+zq*ip;let best=null,by=-1e9;const v=B.near(x,em.y+.12,z,.09);void v;
      for(let y=em.y+.16;y>em.y-.05;y-=.004){const i=B.near(x,y,z,.011);if(i>=0){const q=new V(B.P[i*3],B.P[i*3+1],B.P[i*3+2]);if(q.y>by&&Math.abs(q.x-x)<.014&&Math.abs(q.z-z)<.014){by=q.y;best=q;}break;}}
      return best;}
    function scalpNormal(p){const i=B.near(p.x,p.y,p.z,.03);return i>=0?new V(B.N[i*3],B.N[i*3+1],B.N[i*3+2]):new V(0,1,0);}
  }
  /* a dark matte hair-coloured skin under the cards: it shades the scalp where cards leave gaps, and it IS the stubble of buzz cuts and fades (alpha follows hairline density and length) */
  function buildCap(spec,opt){
    const {em,ip}=frame(),B=bodyData(),g=H.body.geometry,ears=g.getAttribute('skinZone'),n=B.n,keep=new Int32Array(n).fill(-1),alpha=new Float32Array(n),pos=[],col=[],sI=[],sW=[],idx=[];
    const c=hex(opt.root||(opt.color&&opt.color!=='#ffffff'?opt.color:'#3b2417')),lc=c.map(v=>v*.48),row=['cornrows','box','knots'].includes(spec.special),part=spec.flow==='side'&&!spec.special&&spec.top>4,partX=(spec.partSide||1)*(opt.fx?.part??(spec.part>=.9?.55:spec.part>=.3?.18:0));
    for(let i=0;i<n;i++){const y=B.P[i*3+1];if(y<em.y-2.4*ip||y>em.y+3.2*ip)continue;const q=[(B.P[i*3]-em.x)/ip,(y-em.y)/ip,(B.P[i*3+2]-em.z)/ip];const d=hairlineAt(q[0],q[1],q[2],spec,ears?.getW(i));
      const L=lenAt(q[0],q[1],q[2],spec,()=>.5)*(opt.length||1)*100,a=Math.min(1,d*(.35+.65*ss(.0,2.4,L)))*(spec.special==='mohawk'&&L<.1?0:1);
      const seam=part?1-.76*Math.exp(-(((q[0]-partX+.012*Math.sin(q[2]*9))/.075)**2))*ss(.95,1.2,q[1])*ss(-1.9,-1.4,q[2]):1;
      alpha[i]=a*(row?.30:.95)*seam;}
    // Keep the transparent edge of intersecting triangles, but do not ship unused face/neck vertices in the cap.
    const capIndex=i=>{if(keep[i]>=0)return keep[i];keep[i]=pos.length/3;
      pos.push(B.P[i*3]+B.N[i*3]*.0008,B.P[i*3+1]+B.N[i*3+1]*.0008,B.P[i*3+2]+B.N[i*3+2]*.0008);
      col.push(lc[0],lc[1],lc[2],alpha[i]);for(let k=0;k<4;k++){sI.push(B.SI[i*4+k]);sW.push(B.SW[i*4+k]);}return keep[i];};
    for(let t=0;t<B.I.length;t+=3){const a=B.I[t],b=B.I[t+1],d=B.I[t+2];if(Math.max(alpha[a],alpha[b],alpha[d])>.012)idx.push(capIndex(a),capIndex(b),capIndex(d));}
    if(!idx.length)return null;
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,4));
    geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(sI,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sW,4));geo.setIndex(idx);geo.computeVertexNormals();
    const mt=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:1,metalness:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const sm=new THREE.SkinnedMesh(geo,mt);sm.name='HairCap';sm.frustumCulled=false;sm.receiveShadow=true;sm.bind(H.skeleton,new THREE.Matrix4());return sm;}
  async function make(kind,spec,opt){
    const t0=performance.now();const it=gen(spec,opt,kind==='beard');let r=it.next();
    while(!r.done){await new Promise(rs=>setTimeout(rs,0));r=it.next();}
    const ctx=r.value;if(!ctx||!ctx.roots||(!ctx.roots.length&&!ctx.rootsOnly))return null;
    const bit=build(ctx);let br=bit.next();while(!br.done){await new Promise(rs=>setTimeout(rs,0));br=bit.next();}
    const D2=br.value;if(!D2||!D2.verts)return null;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(D2.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(D2.nrm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(D2.uv,2));
    g.setAttribute('color',new THREE.Float32BufferAttribute(D2.colr.map(v=>v),3));g.setAttribute('stan',new THREE.Float32BufferAttribute(D2.tan,3));
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(D2.sI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(D2.sW,4));g.setIndex(D2.idx);
    const m=new THREE.SkinnedMesh(g,material(kind==='beard'&&spec.len>=.5?'beard':spec.tex||'strand'));m.name=kind==='beard'?'BeardGroom':'HairGroom';m.userData.kind=kind==='beard'?'beard':'groom';m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;
    m.bind(H.skeleton,new THREE.Matrix4());
    if(kind==='hair'){const line=lineOf(opt.fx?.line||'Natural',H.S.base),capSpec={...spec,ln:[line[0]+(opt.fx?.lineH||0)*.18,...line.slice(1)],sb:Math.max(spec.sb||0,opt.fx?.sideburn||0)};m.userData.cap=buildCap(capSpec,opt);}
    stats.cards=D2.cards;stats.tris=D2.idx.length/3;stats.ms=Math.round(performance.now()-t0);return m;
  }
  function dropMesh(k){const m=meshes[k];if(m){m.removeFromParent();m.geometry.dispose();meshes[k]=null;}}
  /* public: (re)build from the character state. Cheap no-op when nothing relevant changed. */
  /* settled: resolves once every build asked for so far is on the head */
  async function settled(force){await update();while(busy)await new Promise(r=>setTimeout(r,20));if(force&&last.sig!==JSON.stringify([H.S.hair||{},H.S.beard||{style:'none'},H.measure&&H.measure.version,H.S.seed]))return settled();}
  async function update(force){
    const S=H.S,hs=S.hair||{},bs=S.beard||{style:'none'};
    const sig=JSON.stringify([hs,bs,H.measure&&H.measure.version,S.seed]);
    if(!force&&sig===last.sig)return stats;
    if(busy){pending=true;return stats;}busy=true;
    try{do{pending=false;const hs=H.S.hair||{},S=H.S;   /* read again every round: the look may have changed while the last one was being made */
      const hsig=JSON.stringify([hs,H.measure&&H.measure.version,S.seed]);
      if(force||hsig!==last.h){last.h=hsig;
        const id=isGroom(hs.style)?hs.style.slice(2):null;
        if(!id){dropMesh('hair');dropMesh('cap');}else{const spec={...STYLE_BY_ID[id],partSide:S.seed%2?1:-1},m=await make('hair',spec,{...hs,seed:S.seed||1,tier:H.portrait.tier});dropMesh('hair');dropMesh('cap');if(m){meshes.hair=m;H.root.add(m);if(m.userData.cap){meshes.cap=m.userData.cap;H.root.add(meshes.cap);}}}}
      const own=H.S.beard||{style:'none'},chosen={...own,grey:own.grey??((H.S.hair&&H.S.hair.grey)||0)*.85},bsig=JSON.stringify([chosen,H.measure&&H.measure.version,H.S.seed]);
      if(force||bsig!==last.b){last.b=bsig;
        const id=isBeard(chosen.style)?chosen.style.slice(2):null;
        if(!id)dropMesh('beard');else{
          const m=await make('beard',{...BEARD_BY_ID[id]},{...chosen,seed:H.S.seed||1,tier:H.portrait.tier});
          if(JSON.stringify(own)!==JSON.stringify(H.S.beard||{style:'none'})||bsig!==JSON.stringify([chosen,H.measure&&H.measure.version,H.S.seed])){
            if(m)m.geometry.dispose();pending=true;
          }else if(m){dropMesh('beard');meshes.beard=m;H.root.add(m);}
        }}
      last.sig=JSON.stringify([hs,own,H.measure&&H.measure.version,H.S.seed]);
    }while(pending);}finally{busy=false;}
    bump();return stats;
  }
  return {update,settled,stats:()=>({...stats}),dispose(){dropMesh('hair');dropMesh('beard');dropMesh('cap');},meshes:()=>meshes};
}
