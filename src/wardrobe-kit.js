/* Wardrobe kit: a data-driven catalogue of modular, combinable outfit pieces for the Character page.

   Nothing here is a new mesh. Every piece is a recipe over assets that already fit any body (the parametric cuts in human.js and the fitted meshes in
   assets/human/library.json): a base (cut or fitted mesh) + a silhouette (sleeve, hem, neck, rise, fit) + a material (fabric preset) + an optional pattern.
   A piece only ever writes ITS OWN slot, so any top goes with any bottom, outerwear and shoes. Layering uses the existing slot order (top, outer), and the
   per-slot `fit` ease keeps outer layers outside the layer below. Colourways and patterns are applied on top of any piece.

   Original content only: the pattern painters below are drawn from scratch on a canvas; no third-party code or artwork. Fitted meshes keep the credits in
   docs/CHARACTER_ASSETS.md. */

/* ---------- colourways: main + accent, tuned to sit well on both a dark and a light scene ---------- */
export const COLOURWAYS=[
  ['Bone','#ece7dc','#2b2b2b'],['Ink','#15171a','#e8e4da'],['Slate','#475569','#e2e8f0'],['Stone','#a8a29e','#292524'],['Sand','#d6c3a1','#5b4636'],['Olive','#5c6b3c','#e7e2c8'],
  ['Forest','#1f4d3a','#d8e8d0'],['Moss','#7d8b4f','#2d3320'],['Sage','#9db39a','#2e3d2f'],['Teal','#0f766e','#e0f2f1'],['Lagoon','#2e8b9a','#f3efe0'],['Navy','#1c2b4a','#e9e4d4'],
  ['Cobalt','#2552c4','#f4f1e8'],['Sky','#8fb8e8','#203050'],['Denim','#3d5a80','#e0e6ee'],['Indigo','#3b3a8c','#e8e6f5'],['Violet','#6d4aa8','#efe9f8'],['Lilac','#b8a4d8','#3a2d52'],
  ['Plum','#5b2a54','#f1dde9'],['Wine','#6b1f2f','#f0dcd8'],['Brick','#9c3d2a','#f1e3d0'],['Rust','#b4531f','#2f1a0e'],['Terracotta','#c76b4a','#f6e8dc'],['Clay','#b98a6a','#3a2a20'],
  ['Mustard','#d4a017','#2b2410'],['Butter','#f0dc8a','#4a3d12'],['Cream','#f3ead2','#3b3226'],['Blush','#f0c4c4','#5a2a30'],['Rose','#d97a8c','#fbe9ec'],['Coral','#e8664d','#2a1410'],
  ['Red','#c2281f','#f7ecdd'],['Orange','#e07b1a','#1d1308'],['Mint','#a9dcc4','#1c3b30'],['Ice','#cfe6ee','#23404d'],['Charcoal','#33373d','#d9d9d4'],['Graphite','#5a5f66','#f0f0ec'],
  ['Chocolate','#4a3125','#ecd9c4'],['Camel','#b88a56','#2d2012'],['Khaki','#8c8250','#262210'],['Pewter','#8c929b','#1d1f23'],['Mocha','#7b5a48','#f1e4d6'],['Lemon','#efe27a','#37330e'],
  ['Pistachio','#b8d27f','#2a3612'],['Fuchsia','#b8327f','#fbe4ef'],['Aqua','#4fc1c8','#0e2f33'],['Lavender','#cbbfe8','#2d2547'],['Peach','#f4b894','#47281a'],['White','#f7f6f2','#1a1a1a']
].map(([name,main,accent],i)=>({id:'cw'+String(i+1).padStart(2,'0'),name,main,accent}));

/* ---------- patterns: tileable, drawn on a 256px square. p(g,N,a,b) paints b (accent) over a filled with a (main). ---------- */
const tau=Math.PI*2;
export const PATTERNS={
  solid:{name:'Solid',p:()=>{}},
  pinstripe:{name:'Pinstripe',rep:6,p:(g,N,a,b)=>{g.fillStyle=b;for(let i=0;i<8;i++)g.fillRect(i*N/8,0,N/64,N);}},
  stripe:{name:'Stripe',rep:5,p:(g,N,a,b)=>{g.fillStyle=b;for(let i=0;i<4;i++)g.fillRect(0,i*N/4,N,N/8);}},
  breton:{name:'Breton',rep:3,p:(g,N,a,b)=>{g.fillStyle=b;for(let i=0;i<3;i++)g.fillRect(0,i*N/3,N,N/9);}},
  awning:{name:'Awning',rep:3,p:(g,N,a,b)=>{g.fillStyle=b;for(let i=0;i<2;i++)g.fillRect(i*N/2,0,N/4,N);}},
  rugby:{name:'Wide hoop',rep:2,p:(g,N,a,b)=>{g.fillStyle=b;g.fillRect(0,0,N,N/2);}},
  gingham:{name:'Gingham',rep:5,p:(g,N,a,b)=>{g.globalAlpha=.5;g.fillStyle=b;g.fillRect(0,0,N,N/2);g.fillRect(0,0,N/2,N);g.globalAlpha=.25;g.fillRect(0,0,N/2,N/2);g.globalAlpha=1;}},
  plaid:{name:'Plaid',rep:3,p:(g,N,a,b)=>{g.globalAlpha=.45;g.fillStyle=b;g.fillRect(0,N*.1,N,N*.25);g.fillRect(N*.1,0,N*.25,N);g.globalAlpha=.9;g.fillRect(0,N*.6,N,N*.03);g.fillRect(N*.6,0,N*.03,N);g.globalAlpha=1;}},
  windowpane:{name:'Windowpane',rep:3,p:(g,N,a,b)=>{g.strokeStyle=b;g.lineWidth=N/60;g.strokeRect(N*.1,N*.1,N*.8,N*.8);}},
  check:{name:'Check',rep:6,p:(g,N,a,b)=>{g.fillStyle=b;g.fillRect(0,0,N/2,N/2);g.fillRect(N/2,N/2,N/2,N/2);}},
  grid:{name:'Grid',rep:6,p:(g,N,a,b)=>{g.fillStyle=b;g.fillRect(0,0,N,N/32);g.fillRect(0,0,N/32,N);}},
  houndstooth:{name:'Houndstooth',rep:6,p:(g,N,a,b)=>{g.fillStyle=b;const s=N/4;for(let y=0;y<4;y++)for(let x=0;x<4;x++){if((x+y)%2)continue;g.beginPath();g.moveTo(x*s,y*s);g.lineTo(x*s+s,y*s);g.lineTo(x*s+s*1.5,y*s+s*.5);g.lineTo(x*s+s,y*s+s);g.lineTo(x*s,y*s+s);g.closePath();g.fill();}}},
  herringbone:{name:'Herringbone',rep:5,p:(g,N,a,b)=>{g.strokeStyle=b;g.lineWidth=N/40;for(let y=0;y<8;y++)for(let x=0;x<4;x++){const px=x*N/4,py=y*N/8;g.beginPath();g.moveTo(px,py+N/8);g.lineTo(px+N/8,py);g.lineTo(px+N/4,py+N/8);g.stroke();}}},
  chevron:{name:'Chevron',rep:4,p:(g,N,a,b)=>{g.fillStyle=b;for(let i=0;i<4;i++){const y=i*N/4;g.beginPath();g.moveTo(0,y+N/8);g.lineTo(N/2,y);g.lineTo(N,y+N/8);g.lineTo(N,y+N/4*.55);g.lineTo(N/2,y+N/4*.43-N/8+N/8);g.lineTo(0,y+N/4*.55);g.closePath();g.fill();}}},
  diamond:{name:'Diamond',rep:4,p:(g,N,a,b)=>{g.fillStyle=b;g.beginPath();g.moveTo(N/2,N*.1);g.lineTo(N*.9,N/2);g.lineTo(N/2,N*.9);g.lineTo(N*.1,N/2);g.closePath();g.fill();}},
  argyle:{name:'Argyle',rep:3,p:(g,N,a,b)=>{g.globalAlpha=.8;g.fillStyle=b;g.beginPath();g.moveTo(N/2,0);g.lineTo(N,N/2);g.lineTo(N/2,N);g.lineTo(0,N/2);g.closePath();g.fill();g.globalAlpha=1;g.strokeStyle=a;g.lineWidth=N/40;g.beginPath();g.moveTo(0,0);g.lineTo(N,N);g.moveTo(N,0);g.lineTo(0,N);g.stroke();}},
  dots:{name:'Polka',rep:6,p:(g,N,a,b)=>{g.fillStyle=b;for(const [x,y] of [[.25,.25],[.75,.75]]){g.beginPath();g.arc(x*N,y*N,N*.13,0,tau);g.fill();}}},
  micro:{name:'Micro dot',rep:14,p:(g,N,a,b)=>{g.fillStyle=b;for(const [x,y] of [[.25,.25],[.75,.75]]){g.beginPath();g.arc(x*N,y*N,N*.07,0,tau);g.fill();}}},
  ditsy:{name:'Ditsy',rep:7,p:(g,N,a,b)=>{g.fillStyle=b;for(const [x,y,r] of [[.2,.2,.07],[.7,.35,.05],[.4,.75,.06],[.9,.85,.04]]){g.beginPath();g.arc(x*N,y*N,r*N,0,tau);g.fill();}}},
  stars:{name:'Stars',rep:5,p:(g,N,a,b)=>{g.fillStyle=b;for(const [cx,cy] of [[.25,.25],[.75,.75]]){g.beginPath();for(let i=0;i<10;i++){const r=(i%2?.055:.13)*N,t=i*tau/10-Math.PI/2;g.lineTo(cx*N+Math.cos(t)*r,cy*N+Math.sin(t)*r);}g.closePath();g.fill();}}},
  camo:{name:'Camo',rep:3,p:(g,N,a,b)=>{const r=(s)=>{s=Math.sin(s*127.1)*43758.5;return s-Math.floor(s);};for(let i=0;i<14;i++){g.globalAlpha=i%2?.55:.9;g.fillStyle=i%3?b:'#00000055';g.beginPath();g.ellipse(r(i)*N,r(i+40)*N,N*(.08+r(i+9)*.12),N*(.05+r(i+19)*.08),r(i+3)*3,0,tau);g.fill();g.beginPath();g.ellipse(r(i)*N-N,r(i+40)*N,N*(.08+r(i+9)*.12),N*(.05+r(i+19)*.08),r(i+3)*3,0,tau);g.fill();}g.globalAlpha=1;}},
  waves:{name:'Waves',rep:4,p:(g,N,a,b)=>{g.strokeStyle=b;g.lineWidth=N/36;for(let k=0;k<4;k++){g.beginPath();for(let x=0;x<=N;x+=4)g.lineTo(x,k*N/4+N/8+Math.sin(x/N*tau)*N/16);g.stroke();}}},
  scales:{name:'Scales',rep:5,p:(g,N,a,b)=>{g.strokeStyle=b;g.lineWidth=N/48;for(let y=0;y<4;y++)for(let x=-1;x<5;x++){g.beginPath();g.arc(x*N/4+(y%2?N/8:0),y*N/8,N/8,0,Math.PI);g.stroke();}}},
  hex:{name:'Hex',rep:4,p:(g,N,a,b)=>{g.strokeStyle=b;g.lineWidth=N/48;for(const [cx,cy] of [[.5,.5],[0,0],[1,0],[0,1],[1,1]]){g.beginPath();for(let i=0;i<6;i++){const t=i*tau/6;g.lineTo(cx*N+Math.cos(t)*N*.28,cy*N+Math.sin(t)*N*.28);}g.closePath();g.stroke();}}},
  speckle:{name:'Speckle',rep:4,p:(g,N,a,b)=>{const r=(s)=>{s=Math.sin(s*91.7)*43758.5;return s-Math.floor(s);};g.fillStyle=b;for(let i=0;i<90;i++){g.globalAlpha=.35+r(i+7)*.5;g.fillRect(r(i)*N,r(i+99)*N,N*.012*(1+r(i+3)*2),N*.012*(1+r(i+5)*2));}g.globalAlpha=1;}},
  marl:{name:'Marl',rep:4,p:(g,N,a,b)=>{const r=(s)=>{s=Math.sin(s*77.3)*43758.5;return s-Math.floor(s);};g.strokeStyle=b;g.lineWidth=N/80;for(let i=0;i<60;i++){g.globalAlpha=.18+r(i+5)*.25;const x=r(i)*N,y=r(i+60)*N;g.beginPath();g.moveTo(x,y);g.lineTo(x+N*.06,y+N*.01);g.stroke();}g.globalAlpha=1;}},
  blockH:{name:'Colour block',rep:1.6,p:(g,N,a,b)=>{g.fillStyle=b;g.fillRect(0,N*.5,N,N*.5);}},
  blockV:{name:'Split',rep:1.6,p:(g,N,a,b)=>{g.fillStyle=b;g.fillRect(N*.5,0,N*.5,N);}},
  bands:{name:'Sport bands',rep:2,p:(g,N,a,b)=>{g.fillStyle=b;g.fillRect(0,N*.42,N,N*.06);g.fillRect(0,N*.56,N,N*.12);}}
};
export const PATTERN_IDS=Object.keys(PATTERNS);

/* ---------- silhouettes: sleeve/hem/neck/rise offsets from the cut's own defaults, in the slider ranges used by the Character page ---------- */
const TOP_S=[['As cut',{},.05],['Relaxed',{hem:.25},.2],['Oversized',{hem:.35,sleeve:.4},.55],['Cropped',{hem:1.4},.03],['Deep neck',{neck:.55},.05],['High neck',{neck:-.45},.08]];
const BOT_S=[['As cut',{},.035],['Shorter',{hem:2.2},.035],['Longer',{hem:-1.2},.035],['Loose',{},.35],['High waist',{rise:.65},.035]];
const OUT_S=[['As cut',{},.35],['Cropped',{hem:1.2},.3],['Boxy',{hem:.15,sleeve:.3},.6],['Fitted',{},.2],['Open neck',{neck:.4},.35]];
const SIL={top:TOP_S,bottom:BOT_S,outer:OUT_S};
const TOP_RANGE={sleeve:[1.2,4.15],hem:[.9,3.6],neck:[4.8,6]},BOT_RANGE={hem:[-8.2,-1.2],rise:[.4,2.2]};
const RANGE={top:TOP_RANGE,bottom:BOT_RANGE,outer:TOP_RANGE};
const cl=(v,[a,b])=>Math.max(a,Math.min(b,v));

/* ---------- materials: a signature fabric for each look. Fabric names must exist in human.js FABRICS. ---------- */
export const FABRIC_SETS={
  top:[['cotton','Cotton'],['jersey','Jersey'],['linen','Linen'],['rib','Rib knit'],['knit','Knit'],['silk','Silk'],['fleece','Fleece'],['mesh','Mesh']],
  bottom:[['denim','Denim'],['cord','Corduroy'],['wool','Wool'],['canvas','Canvas'],['cotton','Cotton'],['nylon','Nylon'],['linen','Linen'],['leather','Leather']],
  outer:[['wool','Wool'],['nylon','Nylon shell'],['canvas','Canvas'],['leather','Leather'],['fleece','Fleece'],['tweed','Tweed'],['denim','Denim'],['suede','Suede']],
  shoes:[['leather','Leather'],['canvas','Canvas'],['suede','Suede'],['patent','Patent'],['knit','Knit'],['nylon','Nylon']],
  head:[['wool','Wool'],['canvas','Canvas'],['cord','Corduroy'],['tweed','Tweed'],['nylon','Nylon'],['cotton','Cotton']],
  glasses:[['patent','Gloss'],['satin','Satin']]
};
/* which pattern families suit which material, so an auto-built piece reads as a real garment */
const PAT_BY_FABRIC={denim:['solid','solid','stripe','pinstripe'],cord:['solid','solid','check'],wool:['solid','houndstooth','plaid','herringbone','windowpane','argyle'],tweed:['herringbone','houndstooth','plaid','speckle'],
  knit:['solid','argyle','breton','marl','chevron'],rib:['solid','solid','breton','stripe'],cotton:['solid','stripe','gingham','dots','micro','ditsy','check'],jersey:['solid','solid','breton','stripe','marl'],
  linen:['solid','solid','stripe','gingham','windowpane'],silk:['solid','dots','ditsy','waves','stars','scales'],fleece:['solid','marl','blockH','bands'],mesh:['solid','hex','grid'],
  nylon:['solid','blockH','blockV','camo','bands'],canvas:['solid','camo','speckle','solid'],leather:['solid','solid'],suede:['solid','solid'],patent:['solid','solid'],satin:['solid','dots']};

/* ---------- the catalogue ---------- */
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const CUT_NAME={tank:'Tank','3/4':'Three-quarter',tube:'Tube',croptank:'Crop tank',tee:'Tee',crop:'Crop tee',polo:'Polo',long:'Long sleeve',sweater:'Sweater',hotpants:'Hot pants',bike:'Bike shorts',shorts:'Shorts',bermuda:'Bermudas',capri:'Capri',ankle:'Ankle trousers',trousers:'Trousers',highwaist:'High-waist trousers',vest:'Vest',cropjacket:'Crop jacket',bomber:'Bomber',jacket:'Jacket',hoodie:'Hoodie'};
/* pretty names for fitted meshes */
const meshName=id=>cap(id.replace(/^(toigo|elvs|joepal|namuhekam|aethelraed_unraed|spamrakuen|culturalibre)_/,'').replace(/_(male|female)$/,' ($1)').replace(/[_-]+/g,' ').replace(/ t shirt/,' t-shirt')).replace(/\(male\)/,'(m)').replace(/\(female\)/,'(f)');
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};

/* cuts and the library are passed in (the module has no import of human.js, so it stays testable in Node) */
export function buildCatalog({cuts,library}){
  const out=[],used=new Set();
  const add=p=>{if(used.has(p.id))return;used.add(p.id);out.push(p);};
  /* Parametric cuts: cut x silhouette x two signature materials/patterns. */
  for(const slot of ['top','bottom','outer']){
    for(const cut of Object.keys(cuts[slot])){
      const d=cuts[slot][cut];
      SIL[slot].forEach(([sn,off,fit],si)=>{
        const opt={};for(const k of Object.keys(RANGE[slot])){if(d[k]==null)continue;opt[k]=+cl(d[k]+(off[k]||0),RANGE[slot][k]).toFixed(2);}
        const fabrics=FABRIC_SETS[slot];
        for(let v=0;v<2;v++){
          const f=fabrics[(hash(slot+cut+sn)+v*3)%fabrics.length],pats=PAT_BY_FABRIC[f[0]]||['solid'],pat=pats[(hash(cut+sn+v)+v)%pats.length];
          add({id:`${slot}.${slug(cut)}.${slug(sn)}.${slug(f[1])}.${pat}`,slot,kind:'cut',style:cut,opt,fit,fabric:f[0],pattern:pat,
            name:`${sn==='As cut'?'':sn+' '}${f[1]} ${CUT_NAME[cut]||cut}`.replace(/\s+/g,' ').trim()+(pat==='solid'?'':' · '+PATTERNS[pat].name),
            tags:[slot,cut,sn.toLowerCase(),f[1].toLowerCase(),pat]});
        }
      });
    }
  }
  /* Fitted meshes: real authored garments, kept with their own textures. One piece each; colourways tint, patterns are optional on top. */
  const lib=library&&library.clothes||[],real=[];
  for(const it of lib){
    const slot=it.slot||(/^shoes/.test(it.id)?'shoes':/fedora/.test(it.id)?'head':null);
    if(!slot||!SLOT_LABEL[slot])continue;
    real.push({id:`${slot}.${slug(it.id)}`,slot,kind:'mesh',real:true,style:it.id,opt:null,fit:null,fabric:null,pattern:'solid',
      name:meshName(it.id),tags:[slot,'fitted','real',(it.author||'').toLowerCase(),...(it.tags||[]).map(t=>String(t).toLowerCase())]});
  }
  /* real garments first, then the basic cuts */
  const pieces=[...real,...out];out.length=0;for(const p of pieces)out.push(p);
  return out;
}
export const SLOT_LABEL={top:'Tops',bottom:'Bottoms',outer:'Outerwear',suit:'Outfits',gloves:'Gloves',shoes:'Shoes',head:'Headwear',glasses:'Glasses'};
export const SLOTS=Object.keys(SLOT_LABEL);
export const countCombinations=cat=>cat.length*COLOURWAYS.length;

/* ---------- applying: writes only this piece's slot (and S.mat[slot]) so pieces combine ---------- */
export function patternOf(piece,cw){return piece.pattern&&piece.pattern!=='solid'?{id:piece.pattern,c2:cw?cw.accent:'#222222',scale:1}:null;}
const matKey=slot=>slot==='head'?'hat':slot;
export function applyPiece(S,piece,cw){
  const slot=piece.slot,main=cw?cw.main:(S[slot]&&S[slot].color)||'#ffffff';
  if(slot==='top'||slot==='bottom')S.suit={...S.suit,style:'none'};
  if(slot==='suit'){S.top={...S.top,style:'none'};S.bottom={...S.bottom,style:'none'};}
  if(piece.kind==='cut')S[slot]={style:piece.style,color:main,opt:{...piece.opt},fit:piece.fit};
  else S[slot]=slot==='glasses'?{style:piece.style,color:'#ffffff'}:{style:piece.style,color:cw?main:'#ffffff'};
  S.mat=S.mat||{};
  const pat=patternOf(piece,cw);
  if(slot==='glasses'||!piece.fabric)delete S.mat[matKey(slot)];else S.mat[matKey(slot)]={fabric:piece.fabric,...(pat?{pat}:{})};
  return S[slot];
}
/* Recolour the piece already on a slot with another colourway without touching its shape or material */
export function recolour(S,slot,cw){
  if(!S[slot]||S[slot].style==='none')return false;
  S[slot].color=cw.main;const m=S.mat&&S.mat[matKey(slot)];if(m&&m.pat)m.pat={...m.pat,c2:cw.accent};return true;
}
export function setPattern(S,slot,id,cw){
  if(!S[slot]||S[slot].style==='none')return false;
  S.mat=S.mat||{};const m=S.mat[matKey(slot)]=S.mat[matKey(slot)]||{};
  if(id==='solid')delete m.pat;else m.pat={id,c2:cw?cw.accent:(m.pat&&m.pat.c2)||'#222222',scale:(m.pat&&m.pat.scale)||1};
  return true;
}
/* A complete, mix-and-match outfit from the catalogue: one piece per slot, one colourway family, accessories optional */
export function randomOutfit(S,cat,rnd=Math.random){
  const pick=a=>a[Math.floor(rnd()*a.length)],bySlot=s=>cat.filter(p=>p.slot===s);
  const cw=pick(COLOURWAYS),cw2=pick(COLOURWAYS),parts=[];
  for(const [slot,pr,c] of [['top',1,cw],['bottom',1,cw2],['outer',.3,cw2],['shoes',1,cw],['head',.25,cw2]]){
    if(rnd()>pr)continue;const p=pick(bySlot(slot));applyPiece(S,p,c);parts.push(p);}
  if(!parts.some(p=>p.slot==='outer'))S.outer={...(S.outer||{}),style:'none'};
  return parts;
}

/* ---------- pattern textures (browser only) ---------- */
const texCache=new Map();
export function patternCanvas(pat,main,base,N=512){
  const def=PATTERNS[pat.id];if(!def||typeof document==='undefined')return null;
  const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),T=256;
  const tile=document.createElement('canvas');tile.width=tile.height=T;const tg=tile.getContext('2d');
  tg.fillStyle=main;tg.fillRect(0,0,T,T);tg.fillStyle=pat.c2;tg.strokeStyle=pat.c2;def.p(tg,T,main,pat.c2);
  const rep=Math.max(1,Math.round((def.rep||4)*(pat.scale||1)*3)/2),s=N/rep;
  g.fillStyle=main;g.fillRect(0,0,N,N);
  for(let y=0;y<rep+1;y++)for(let x=0;x<rep+1;x++)g.drawImage(tile,x*s,y*s,s,s);
  if(base){g.globalCompositeOperation='multiply';try{g.drawImage(base,0,0,N,N);}catch{}g.globalCompositeOperation='source-over';}
  return cv;
}
export function patternKey(pat,main,hasBase){return [pat.id,main,pat.c2,pat.scale||1,hasBase?1:0].join('|');}
export function cachedPatternCanvas(slot,pat,main,base){
  const k=slot+'|'+patternKey(pat,main,!!base);
  if(!texCache.has(k)){if(texCache.size>40)texCache.delete(texCache.keys().next().value);texCache.set(k,patternCanvas(pat,main,base));}
  return texCache.get(k);
}
