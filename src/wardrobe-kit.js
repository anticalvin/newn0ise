/* Wardrobe kit: the browsable catalogue of REAL authored garments for the Character page.

   Every piece is a fitted mesh from the MakeHuman community packs (assets/human/library.json, credits in docs/CHARACTER_ASSETS.md), kept with its own
   texture. The earlier procedural recipes (parametric cuts, silhouettes, fabric and pattern recipes) were removed: they read as flat cloth with torn edges.
   Colour is a tint on the mesh's own texture. A piece only ever writes ITS OWN slot, so any top goes with any bottom, outerwear and shoes. */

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
import {RETIRED} from './separates.js';

const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const meshName=id=>cap(id.replace(/^(toigo|elvs|joepal|namuhekam|aethelraed_unraed|aethelraed|spamrakuen|culturalibre|mindfront|punkduck|mtknife|drednicolson|donitz|matcreator|joachip|janexx)_/,'').replace(/_(male|female)$/,' ($1)').replace(/^f_dress/,'dress').replace('qipoa','qipao').replace('halter_style_pantsuit1','halter_pantsuit').replace(/([a-z])1$/,'$1').replace(/[_-]+/g,' ').replace(/ t shirt/,' t-shirt')).replace(/\(male\)/,'(m)').replace(/\(female\)/,'(f)');
export const SLOT_LABEL={top:'Tops',bottom:'Bottoms',outer:'Outerwear',dress:'Dresses',suit:'One-piece outfits',gloves:'Gloves',shoes:'Shoes',head:'Headwear',glasses:'Glasses'};
export const SLOTS=Object.keys(SLOT_LABEL);
/* a dress is worn in the outfit slot; it only has a shelf of its own */
export const slotOf=part=>part==='dress'?'suit':part;

/* the library is passed in (no import of human.js, so this stays testable in Node) */
export function buildCatalog({library}){
  const out=[];
  const all=(library&&library.clothes)||[],own=x=>/^cut_/.test(x.id);
  for(const it of [...all.filter(own),...all.filter(x=>!own(x))]){ /* our own tailoring and tees first on every shelf */
    const slot=it.slot||(/^shoes/.test(it.id)?'shoes':/fedora/.test(it.id)?'head':/suit/.test(it.id)?'suit':null);
    if(!slot||!SLOT_LABEL[slot]||RETIRED.has(it.id))continue;
    out.push({id:`${slot}.${slug(it.id)}`,slot,part:it.group==='dress'?'dress':slot,kind:'mesh',real:true,style:it.id,name:it.name||meshName(it.id),tags:[slot,...(it.group?[it.group]:[]),'fitted','real',(it.author||'').toLowerCase(),...(it.tags||[]).map(t=>String(t).toLowerCase())]});
  }
  return out;
}

/* ---------- applying: writes only this piece's slot so pieces combine ---------- */
export function applyPiece(S,piece,cw){
  const slot=piece.slot;
  if(slot==='top'||slot==='bottom')S.suit={...S.suit,style:'none'};
  if(slot==='suit'){S.top={...S.top,style:'none'};S.bottom={...S.bottom,style:'none'};}
  S[slot]=slot==='glasses'?{style:piece.style,color:'#ffffff'}:{style:piece.style,color:cw?cw.main:'#ffffff'};
  return S[slot];
}
/* tint the piece already on a slot; the mesh keeps its own texture and shape */
export function recolour(S,slot,cw){
  if(!S[slot]||S[slot].style==='none')return false;
  S[slot].color=cw.main;return true;
}
/* a complete outfit from real pieces: one per slot */
export function randomOutfit(S,cat,rnd=Math.random){
  const pick=a=>a[Math.floor(rnd()*a.length)],bySlot=s=>cat.filter(p=>p.slot===s&&(s==='shoes'||s==='top'||s==='bottom'||s==='outer'||s==='head')),parts=[];
  for(const [slot,pr] of [['top',1],['bottom',1],['outer',.3],['shoes',1],['head',.25]]){
    if(rnd()>pr)continue;const l=bySlot(slot);if(!l.length)continue;const p=pick(l);applyPiece(S,p,null);parts.push(p);}
  if(!parts.some(p=>p.slot==='outer'))S.outer={...(S.outer||{}),style:'none'};
  return parts;
}
