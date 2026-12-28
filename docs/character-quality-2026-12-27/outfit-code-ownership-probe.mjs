import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'.');
const paths=['src/figure.js','src/human.js','src/hx/wardrobe-migrate.js','src/wardrobe-kit.js','src/separates.js','src/prints.js','assets/human/library.json'];
const files=Object.fromEntries(paths.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
const F=files['src/figure.js'],Hsrc=files['src/human.js'],M=files['src/hx/wardrobe-migrate.js'];
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a+' ... '+b);return s.slice(i,j);}
const d=Hsrc.indexOf('export const DEFAULT='), end=Hsrc.indexOf(';',d);
const DEFAULT=new Function(Hsrc.slice(d,end+1).replace('export ','')+';return DEFAULT')();
const nearestReal=new Function(M.replaceAll('export ','')+';return nearestReal')();
const addSeparates=new Function(files['src/separates.js'].replaceAll('export ','')+';return addSeparates')();const library=addSeparates(JSON.parse(files['assets/human/library.json']));
const ids=new Set(library.clothes.map(x=>x.id));
const native=cut(F,'const OUTFIT_KEYS=','function outfitTools(');
const source=Function('H','DEFAULT','nearestReal','touch','save','bump','show',native+';return {outfitCode,applyCode,applyOutfit,OUTFIT_PRESETS,OUTFIT_KEYS,b64}');
const controlSource=native.replace("if(typeof o!=='object'||!o)throw new Error('The outfit code is damaged.');","if(!o||Array.isArray(o)||typeof o!=='object'||!['top','bottom','suit'].some(k=>o[k]&&typeof o[k]==='object'&&typeof o[k].style==='string'))throw new Error('The outfit code is damaged.');").replace("if(o.mat){S.mat=structuredClone(o.mat);","S.mat=structuredClone(o.mat||{});if(o.mat){").replace("  await H.outfit();save();bump();show(3,true);","  S.decal=null;await H.outfit();save();bump();show(3,true);");
assert.notEqual(controlSource,native);
const control=Function('H','DEFAULT','nearestReal','touch','save','bump','show',controlSource+';return {outfitCode,applyCode,applyOutfit,OUTFIT_PRESETS,OUTFIT_KEYS,b64}');
const logoA={slot:'top',img:'data:image/png;base64,synthetic-A',x:.4,y:.37,scale:.5,rot:7,opacity:.8};
const logoB={...logoA,img:'data:image/png;base64,synthetic-B',rot:19,opacity:.5};
const matA={top:{fabric:'silk',rough:.2,print:'shweshwe',printSize:1.4},bottom:{fabric:'denim',rough:.83,uv:.9}};
const matB={top:{fabric:'leather',rough:.92,print:'check',printSize:2.1},bottom:{fabric:'wool',rough:.66}};
function fixture(base,typ){const s=structuredClone(DEFAULT);s.base=base;s.seed=typ==='sender'?777:555;s.hair={style:'short01',color:'#302010'};s.top={style:base==='female'?'cut_tee_fitted':'cut_tee_crew',color:'#5081b2'};s.bottom={style:base==='female'?'elvs_jeans_straight_leg':'mindfront_male_trousers_1',color:'#c8b59c'};s.mat=structuredClone(typ==='sender'?matA:typ==='clean'?{}:matB);s.decal=typ==='sender'?logoA:typ==='clean'?null:logoB;return structuredClone(s);}
function inst(base,typ,fn=source){let S=fixture(base,typ),saved=structuredClone(S),refits=0,touches=0,rendered=null;let H={S,lib:library,outfit:async()=>{refits++;rendered=structuredClone({top:S.top,bottom:S.bottom,suit:S.suit,visibleMaterial:S.mat,logo:S.decal});}};let api=fn(H,DEFAULT,nearestReal,()=>touches++,()=>{saved=structuredClone(S)},()=>{},()=>{});return {api,S,get:()=>({look:structuredClone({top:S.top,bottom:S.bottom,suit:S.suit,outer:S.outer,shoes:S.shoes,mat:S.mat,decal:S.decal,seed:S.seed,hair:S.hair}),saved:structuredClone({top:saved.top,bottom:saved.bottom,mat:saved.mat,decal:saved.decal,seed:saved.seed}),refits,touches,rendered})};}
const rows=[];
for(const base of ['male','female']){
 const sender=inst(base,'sender'),code=sender.api.outfitCode();
 const payload=JSON.parse(Buffer.from(code.split('.')[1],'base64url').toString('utf8'));assert.equal(payload.decal,undefined);assert.deepEqual(payload.mat,matA);assert(ids.has(payload.top.style)&&ids.has(payload.bottom.style));
 for(const [mode,fn] of [['native',source],['explicit-no-logo-control',control]]){
  for(const kind of ['clean','different-logo']){
   const t=inst(base,kind,fn),before=t.get();await t.api.applyCode(code);const after=t.get();
   assert.deepEqual(after.look.top,payload.top);assert.deepEqual(after.look.mat,matA);assert.equal(after.look.seed,before.look.seed);assert.deepEqual(after.look.hair,before.look.hair);
   if(mode==='native')assert.deepEqual(after.look.decal,before.look.decal);else assert.equal(after.look.decal,null);
   rows.push({base,mode,scenario:'shared-code-'+kind,bytes:code.length,payloadKeys:Object.keys(payload),before,after});
  }
  for(const p of ['Street','Smart','Summer','Winter','Evening']){
   const t=inst(base,'different-logo',fn),before=t.get();await t.api.applyOutfit(t.api.OUTFIT_PRESETS[p]);const after=t.get();
   assert(ids.has(after.look.top.style)&&ids.has(after.look.bottom.style),JSON.stringify(after.look));
   if(mode==='native'){assert.deepEqual(after.saved.mat,matB);assert.deepEqual(after.saved.decal,logoB);}else{assert.deepEqual(after.saved.mat,{});assert.equal(after.saved.decal,null);}
   rows.push({base,mode,scenario:'preset-'+p,before,after});
  }
  for(const [key,v] of [['empty-object',{}],['array',[]],['unrelated-object',{hello:'world'}]]){
   const t=inst(base,'different-logo',fn),before=t.get();let accepted=true,error=null;
   try{await t.api.applyCode('n0fit1.'+t.api.b64(v))}catch(e){accepted=false;error=e.message;}
   const after=t.get();assert.equal(accepted,mode==='native');if(accepted){assert.equal(after.refits,1);assert.equal(after.touches,1);assert.notDeepEqual(after.saved.top,before.saved.top);}else assert.deepEqual(after,before);
   rows.push({base,mode,scenario:'invalid-'+key,accepted,error,before,after});
  }
 }
}
console.log(JSON.stringify({scope:'Native Figure outfitCode/applyCode/applyOutfit plus actual DEFAULT, nearestReal and real catalog. H.outfit / save instrumented, no actual mesh, user storage or browser. Synthetic logo marker strings only, deliberately not images. Explicit no-logo control is behavior diagnostic, not proposed complete migration.',blobs:Object.fromEntries(paths.map(f=>{const b=Buffer.from(files[f]);return[f,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')]})),rows},null,2));
