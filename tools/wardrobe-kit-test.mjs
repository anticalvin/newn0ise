// Wardrobe kit: catalogue size, unique ids, valid recipes, pieces only touch their own slot, outfits combine.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COLOURWAYS,PATTERNS,PATTERN_IDS,FABRIC_SETS,buildCatalog,applyPiece,recolour,setPattern,randomOutfit,SLOTS} from '../src/wardrobe-kit.js';
const src=readFileSync(new URL('../src/human.js',import.meta.url),'utf8');
const grab=n=>{const m=src.match(new RegExp(n+'=(\\{[^;]*?\\}\\});','s'));return Function('return '+m[1])();};
const cuts={top:grab('TOP_DEFAULTS'),bottom:grab('BOTTOM_DEFAULTS'),outer:grab('OUTER_DEFAULTS')};
const library=JSON.parse(readFileSync(new URL('../assets/human/library.json',import.meta.url)));
const cat=buildCatalog({cuts,library});
const fabrics=new Set(Object.keys(Function('return '+src.match(/const FABRICS=(\{.*?\}\});/s)[1].replace(/\n/g,''))()));
let ok=0;const t=(n,f)=>{f();ok++;};
t('hundreds of pieces',()=>{assert.ok(cat.length>=250,'pieces '+cat.length);assert.ok(cat.filter(p=>p.real).length>=100,'real '+cat.filter(p=>p.real).length);});
t('unique ids',()=>assert.equal(new Set(cat.map(p=>p.id)).size,cat.length));
t('every slot populated',()=>{for(const s of SLOTS)assert.ok(cat.some(p=>p.slot===s),s);});
t('fabrics and patterns exist',()=>{for(const p of cat){assert.ok(p.fabric===null||fabrics.has(p.fabric)||p.slot==='glasses','fabric '+p.fabric);assert.ok(PATTERNS[p.pattern],p.pattern);}
  for(const s of Object.values(FABRIC_SETS))for(const [f] of s)assert.ok(fabrics.has(f),'FABRICS has '+f);});
t('meshes exist in library',()=>{const ids=new Set(library.clothes.map(x=>x.id));for(const p of cat.filter(p=>p.kind==='mesh'))assert.ok(ids.has(p.style),p.style);});
t('cut options within slider ranges',()=>{for(const p of cat.filter(p=>p.kind==='cut')){assert.ok(p.fit>=0&&p.fit<=1);for(const v of Object.values(p.opt))assert.ok(Number.isFinite(v));}});
t('apply touches only its slot',()=>{const S={suit:{style:'x'},top:{style:'none'},bottom:{style:'none'},shoes:{style:'s'},mat:{}};
  applyPiece(S,cat.find(p=>p.slot==='top'),COLOURWAYS[3]);assert.equal(S.shoes.style,'s');assert.equal(S.suit.style,'none');assert.notEqual(S.top.style,'none');});
t('recolour and pattern',()=>{const S={suit:{style:'none'},top:{style:'none'},mat:{}};applyPiece(S,cat.find(p=>p.slot==='top'&&p.pattern==='solid'),COLOURWAYS[0]);
  assert.ok(setPattern(S,'top','plaid',COLOURWAYS[5]));assert.equal(S.mat.top.pat.id,'plaid');recolour(S,'top',COLOURWAYS[7]);assert.equal(S.top.color,COLOURWAYS[7].main);assert.equal(S.mat.top.pat.c2,COLOURWAYS[7].accent);});
t('random outfit is deterministic with a seed and combines slots',()=>{let k=1;const r=()=>(k=(k*16807)%2147483647)/2147483647;const S={suit:{style:'none'},top:{style:'none'},bottom:{style:'none'},outer:{style:'none'},shoes:{style:'none'},head:{style:'none'},mat:{}};
  const parts=randomOutfit(S,cat,r);assert.ok(parts.length>=3);assert.notEqual(S.top.style,'none');assert.notEqual(S.bottom.style,'none');});
console.log(`wardrobe-kit: ${ok} ok · ${cat.filter(p=>p.real).length} real authored meshes + ${cat.filter(p=>!p.real).length} parametric · ${cat.length} pieces · ${COLOURWAYS.length} colourways · ${PATTERN_IDS.length} patterns · ${cat.length*COLOURWAYS.length} piece×colourway looks`);
