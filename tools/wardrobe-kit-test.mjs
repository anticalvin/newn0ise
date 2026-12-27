// Wardrobe: only real authored garments, default outfit is real, saved looks with removed procedural pieces migrate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COLOURWAYS,buildCatalog,applyPiece,recolour,randomOutfit,SLOTS} from '../src/wardrobe-kit.js';
import {migrateWardrobe,defaultOutfit,nearestReal,isRemovedCut,WARDROBE_V,DEFAULT_OUTFIT} from '../src/hx/wardrobe-migrate.js';
import {addSeparates} from '../src/separates.js';
const library=addSeparates(JSON.parse(readFileSync(new URL('../assets/human/library.json',import.meta.url))));
const ids=new Set(library.clothes.map(x=>x.id));
const cat=buildCatalog({library});
let ok=0;const t=(n,f)=>{f();ok++;};
t('catalogue is real meshes only',()=>{assert.ok(cat.length>=100);for(const p of cat){assert.equal(p.kind,'mesh');assert.ok(p.real);assert.ok(ids.has(p.style),p.style);}});
t('unique ids and key slots populated',()=>{assert.equal(new Set(cat.map(p=>p.id)).size,cat.length);for(const s of ['top','bottom','outer','shoes','head','glasses'])assert.ok(cat.some(p=>p.slot===s),s);});
t('the default outfit is real, per base',()=>{for(const b of ['male','female']){const d=defaultOutfit(b);assert.ok(ids.has(d.top.style),d.top.style);assert.ok(ids.has(d.bottom.style),d.bottom.style);}assert.notEqual(DEFAULT_OUTFIT.male.top.style,DEFAULT_OUTFIT.female.top.style);});
t('every removed cut maps to a real garment for both bases',()=>{const cuts={top:['tank','tube','croptank','tee','crop','polo','3/4','long','sweater'],bottom:['hotpants','bike','shorts','bermuda','capri','ankle','trousers','highwaist'],outer:['vest','cropjacket','bomber','jacket','hoodie']};
  for(const [slot,l] of Object.entries(cuts))for(const c of l)for(const b of ['male','female']){assert.ok(isRemovedCut(slot,c));const n=nearestReal(slot,c,b);assert.ok(n&&ids.has(n),slot+' '+c+' '+b);}});
t('a v1 character migrates, keeps colour, drops patterns, is idempotent and never throws',()=>{
  const S={base:'female',top:{style:'tank',color:'#eab308',opt:{hem:2}},bottom:{style:'shorts',color:'#2563eb'},outer:{style:'bomber',color:'#111111'},mat:{top:{fabric:'cotton',pat:{id:'plaid'}}}};
  const d=migrateWardrobe(S,ids);assert.equal(d.length,3);assert.equal(S.wardrobeV,WARDROBE_V);assert.ok(ids.has(S.top.style)&&ids.has(S.bottom.style)&&ids.has(S.outer.style));assert.equal(S.top.color,'#eab308');assert.equal(S.mat.top.pat,undefined);assert.equal(S.mat.top.fabric,'cotton');
  assert.deepEqual(migrateWardrobe(S,ids),[]);
  for(const junk of [null,{},{top:null},{top:{style:'nonsense'},base:'x'}])assert.doesNotThrow(()=>migrateWardrobe(junk,ids));});
t('real garments and a suit are left alone',()=>{const S={base:'male',top:{style:'elvs_crude_t-shirt_male',color:'#fff'},suit:{style:'male_elegantsuit01',color:'#fff'}};assert.deepEqual(migrateWardrobe(S,ids),[]);assert.equal(S.suit.style,'male_elegantsuit01');});
t('apply touches only its slot, tint recolours',()=>{const S={suit:{style:'x'},top:{style:'none'},bottom:{style:'none'},shoes:{style:'s'}};applyPiece(S,cat.find(p=>p.slot==='top'),COLOURWAYS[3]);assert.equal(S.shoes.style,'s');assert.equal(S.suit.style,'none');assert.equal(S.top.color,COLOURWAYS[3].main);assert.ok(recolour(S,'top',COLOURWAYS[7]));assert.equal(S.top.color,COLOURWAYS[7].main);});
t('random outfit combines real slots',()=>{let k=1;const r=()=>(k=(k*16807)%2147483647)/2147483647;const S={suit:{style:'none'},top:{style:'none'},bottom:{style:'none'},outer:{style:'none'},shoes:{style:'none'},head:{style:'none'}};const parts=randomOutfit(S,cat,r);assert.ok(parts.length>=3);for(const p of parts)assert.ok(ids.has(p.style));});
const src=readFileSync(new URL('../src/human.js',import.meta.url),'utf8');
t('human.js default look wears real garments',()=>{const m=src.match(/top:\{style:'([^']+)',color:'#ffffff'\}/);assert.ok(m&&ids.has(m[1]));});
console.log(`wardrobe: ${ok} ok · ${cat.length} real garments · ${COLOURWAYS.length} tints`);
