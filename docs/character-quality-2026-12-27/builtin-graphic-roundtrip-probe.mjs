import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(process.argv[2]||'.'), assets=path.resolve(process.argv[3]||path.join(root,'assets'));
const files=new Map(['src/figure.js','src/core/builderchars.js'].map(p=>[p,path.join(root,p)]));
const hooks=registerHooks({resolve(specifier,context,nextResolve){const r=nextResolve(specifier,context);if(r.url.startsWith('file:')){const f=fileURLToPath(r.url),rel=path.relative(root,f);if(/^(src|ui)\//.test(rel)&&!rel.includes('node_modules'))files.set(rel,f);}return r;}});
const imp=p=>import(pathToFileURL(path.join(root,p)));
const {DEFAULT,ageYears}=await imp('src/human.js');
const {ART}=await imp('src/art.js');
const {addSeparates}=await imp('src/separates.js');
const {MZANZI_PRESETS}=await imp('ui/mzanzi-presets.js');
const {gameProfile,read,CUSTOM,PROFILE}=await imp('ui/mzanzi-state.js');
hooks.deregister();
for(const p of ['human/human.json','human/library.json'])files.set('assets/'+p,path.join(assets,p));
const lib=addSeparates(JSON.parse(fs.readFileSync(files.get('assets/human/library.json'),'utf8')));
const man=JSON.parse(fs.readFileSync(files.get('assets/human/human.json'),'utf8'));
const Hsrc=fs.readFileSync(files.get('src/human.js'),'utf8');
const F=fs.readFileSync(files.get('src/figure.js'),'utf8');
const C=fs.readFileSync(files.get('src/core/builderchars.js'),'utf8');
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a+' -> '+b);return s.slice(i,j);}
const src=cut(Hsrc,"  const CHAR_FORMAT=", '  /* runtime gate');
const setSrc=cut(Hsrc,'  function setDecal(', '\n');
const native=Function('S','lib','man','measure','bones','hooks','ageYears','load2','apply','outfit','pose','expr','applyMaterials',src+'\n'+setSrc+'\nreturn {exportCharacter,validateCharacter,importCharacter,setDecal};');
const selection=Function('gameProfile','read','CUSTOM','DEFAULT','MZANZI_PRESETS','return ({'+cut(C,'  userLook()','  async buildUser()')+'}).userLook');
assert(F.includes('H.setDecal(k?{slot:'));
assert(F.includes("art:k,x:.5,y:.5,scale:1.15,rot:0,opacity:1"));
assert(F.includes('await H.importCharacter(JSON.parse(await f.text()))'));
assert(F.includes('H.validateCharacter(chosenNative)'));
assert(F.includes("JSON.stringify(H.exportCharacter())"));
const makeStore=(entries={})=>({getItem:k=>entries[k]??null});
function f(base,seed){
 const S=structuredClone(DEFAULT);S.base=base;S.seed=seed;S.top={style:'cut_tee_crew',color:'#8050a0'};
 let loaded=null;
 const counts={load:0,apply:0,outfit:0,pose:0,expr:0,material:0,gear:0};
 const api=native(S,lib,man,{stature:1.75},man.bones,{gearImport:()=>counts.gear++},ageYears,o=>{counts.load++;loaded=structuredClone(o);},async()=>counts.apply++,async()=>counts.outfit++,()=>counts.pose++,()=>counts.expr++,()=>counts.material++);
 return {S,api,counts,get loaded(){return loaded}};
}
const readLook=selection(gameProfile,read,CUSTOM,DEFAULT,MZANZI_PRESETS);
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9ioAAAAASUVORK5CYII=';
const current=()=>structuredClone(DEFAULT);
const rows=[];
for(const base of ['male','female']){
 for(const [scenario,graphic] of [...Object.keys(ART).map(k=>['builtin-'+k,{art:k}]),['uploaded-png-control',{img:png}],['none-control',null]]){
  const from=f(base,443), to=f(base,556);from.api.setDecal(graphic?{slot:'top',...graphic,x:.42,y:.55,scale:1.15,rot:12,opacity:.8}:null);
  const exported=JSON.parse(JSON.stringify(from.api.exportCharacter()));
  assert.equal(exported.format,'n0character');assert.equal(exported.version,3);assert.equal(exported.rig.boneCount,man.bones.length);
  if(graphic)assert.deepEqual(exported.decals[0],exported.look.decal);else assert.deepEqual(exported.decals,[]);
  const errors=to.api.validateCharacter(exported);
  let error=null;try{await to.api.importCharacter(exported);}catch(e){error=e.message;}
  const builtin=!!graphic?.art;
  assert.equal(errors.length,builtin?1:0);
  assert.equal(error,builtin?'A decal is not an inline PNG, JPEG or WebP image.':null);
  assert.equal(to.counts.load,builtin?0:1);assert.equal(to.counts.apply,builtin?0:1);
  if(!builtin)assert.deepEqual(to.loaded,exported.look);
  const launches=[];
  for(const mode of ['story','roam','online']){
    globalThis.location={search:'?start=world&mzanzi=1'};
    globalThis.sessionStorage=makeStore({[PROFILE]:JSON.stringify({mode,city:'cape-town',kind:'custom',name:'Fixture'}),[CUSTOM]:JSON.stringify(exported)});
    globalThis.localStorage=makeStore({'n0.core.character':JSON.stringify(exported)});
    const chosen=readLook.call({h:to.api});
    if(builtin&&mode==='online'){assert.deepEqual(chosen,{...current(),...structuredClone(MZANZI_PRESETS.Sienna)});}
    else if(builtin)assert.equal(chosen,null);else assert.deepEqual(chosen,exported.look);
    launches.push({mode,result:builtin?(mode==='online'?'default-Sienna':'null/reference-fallback'):'exact-custom-look',seed:chosen?.seed??null,decal:chosen?.decal??null});
  }
  rows.push({base,scenario,exportedDecals:exported.decals,errors,error,importCalls:to.counts,launches});
 }
}
const malformed=f('female',123);const badControls=[];
for(const [scenario,decal] of [['unknown-art',{art:'unregistered-probe'}],['ambiguous-img-art',{art:'protea',img:png}],['external-img',{img:'https://example.invalid/decal.png'}]]){
 const e=malformed.api.exportCharacter();e.decals=[{slot:'top',...decal}];e.look.decal=e.decals[0];
 badControls.push({scenario,errors:malformed.api.validateCharacter(e)});
}
const blobs=Object.fromEntries([...files].sort(([a],[b])=>a.localeCompare(b)).map(([p,f])=>{const b=fs.readFileSync(f);return[p,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')]}));
console.log(JSON.stringify({scope:'Native extracted Human setDecal, exportCharacter, validateCharacter, importCharacter, Core userLook; actual imported DEFAULT, art registry, MakeHuman packed manifests, normalized wardrobe catalog, MZANZI state and presets. In-memory scene/load and browser-storage adapters, not browser rendering or actual user data.',artIds:Object.keys(ART),blobs,rows,badControls},null,2));
