import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL,fileURLToPath} from 'node:url';

const root=path.resolve(process.argv[2] || '.');
const files=new Set(['src/figure.js']);
const hooks=registerHooks({resolve(specifier,context,nextResolve){const r=nextResolve(specifier,context);if(r.url.startsWith('file:')){const f=fileURLToPath(r.url),rel=path.relative(root,f);if(rel.startsWith('src/')&&!rel.includes('node_modules'))files.add(rel);}return r;}});
const {DEFAULT}=await import(pathToFileURL(path.join(root,'src/human.js')));
const {HAIRFX}=await import(pathToFileURL(path.join(root,'src/hx/hair-gpu.js')));
const {draftStore}=await import(pathToFileURL(path.join(root,'src/character-draft.js')));
hooks.deregister();
const F=fs.readFileSync(path.join(root,'src/figure.js'),'utf8');
const G=fs.readFileSync(path.join(root,'src/hx/hair-gpu.js'),'utf8');
const Hsrc=fs.readFileSync(path.join(root,'src/human.js'),'utf8');
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a+' -> '+b);return s.slice(i,j);}
const sliderSrc=cut(F,'function slider(','const PSEL=');
const writeSrc=cut(F,'function writeLook(){',"addEventListener('pagehide'");
const wetSrc=cut(F,"head(p,'Wet look');","head(p,'Skin, tattoos, makeup');");
const hairSrc=cut(F.slice(F.indexOf('function hairPanel(p){')),'  const c=H.S.hair,f=()=>','  const grow=');
const sweatSrc=cut(F,'    {const X=(k,l,d,ms=0)=>',"    slider(p,'Body hair'");
const fxSrc=cut(G,'fxOf=()=>',';let gust=0');
const lifeSrc=cut(Hsrc,'U.uLife.value.set(X.wrinkles==null',';}')+';';
const clothSrc=cut(Hsrc,'U.clWet.value=S.wet||0',';}')+';';
const clampSrc=cut(Hsrc,'const clamp=',';')+';';
const lifeOf=Function('S','const X=S.skinx||{};'+clampSrc+'let channels;const y=S.age<=.5?1+S.age*48:25+(S.age-.5)*130,t=clamp((y-34)/38,0,1);const U={uLife:{value:{set:(...v)=>channels=v}}};'+lifeSrc+'return channels[2];');
const clothOf=Function('S','const U={clWet:{}};'+clothSrc+'return U.clWet.value;');
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
assert(wetSrc.includes("clump:Math.max(HAIRFX.clump??0,v*.85)"));
assert(sweatSrc.includes("X('sweat','Sweat',()=>0)"));
assert(hairSrc.includes('f()[k]=v'));
class E {
  constructor(tag,cls='',label=''){this.tag=tag;this.cls=cls;this.label=label;this.children=[];this.listeners={};this.attrs={};this.value='';}
  append(...els){this.children.push(...els);}
  appendChild(el){this.append(el);return el;}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,f){this.listeners[k]=f;}
  event(k){assert(this.listeners[k],k);return this.listeners[k]();}
}
const el=(...a)=>new E(...a);
function fixture(base,look){
  const S=structuredClone(DEFAULT);S.base=base;S.hair.style='long01';S.hair.fx={...look.hair};S.skinx={...S.skinx,...look.skin};S.wet=look.wet??0;
  const H={S,applyMaterials:()=>counts.material++,applySkin:()=>counts.skin++,apply:async()=>counts.apply++,skinLife:()=>[0],skinLayers:{schedule:()=>{}}};
  const counts={material:0,skin:0,apply:0,touch:0,bump:0,save:0,write:0};
  const local=mem(),session=mem(),drafts=draftStore(local,session);assert(drafts.commit(S).ok);
  const nativeWrite=Function('H','drafts','counts','let draftReady=true,replacingLook=false,exporting=false,ownedDraft=null,draftWarning=false;const cur=()=>H.S,storageWarning=()=>{throw Error(\"unexpected storage warning\")},publishCore=()=>counts.published++;'+writeSrc+'return {writeLook,save};')(H,drafts,counts);
  counts.published=0;
  const p=el('panel');
  const run=Function('H','HAIRFX','el','p','touch','writeLook','save','bump','head',sliderSrc+'\n'+wetSrc+'\n'+hairSrc+"\nfx('Wetness','wet',0,1);fx('Clumping','clump',0,1);\n"+sweatSrc);
  run(H,HAIRFX,el,p,()=>counts.touch++,()=>{counts.write++;assert(nativeWrite.writeLook());},()=>{counts.save++;nativeWrite.save();},()=>counts.bump++,()=>{});
  const effective=Function('H','HAIRFX','let gust=0;const '+fxSrc+';return fxOf();');
  const controls=(label)=>{const row=p.children.find(row=>row.children[1]?.attrs['aria-label']===label);assert(row,label);return [row.children[1],row.children[2],row.children[0]];};
  const getState=()=>{const saved=draftStore(local,session).startup().look;return ({wet:S.wet,hair:structuredClone(S.hair.fx),skin:{sweat:S.skinx.sweat??0,freckles:S.skinx.freckles},uniforms:{skinSweat:lifeOf(S),clothWet:clothOf(S)},effectiveHair:{wet:effective(H,HAIRFX).wet,clump:effective(H,HAIRFX).clump},saved:{wet:saved.wet,hair:structuredClone(saved.hair.fx),sweat:saved.skinx.sweat??0},display:Object.fromEntries(['Soaked','Wetness','Clumping','Sweat'].map(k=>[k,+controls(k)[0].value]))});};
  const set=async(label,v,mode='input')=>{let [range,num,span]=controls(label);if(mode==='reset')span.event('dblclick');else if(mode==='number'){num.value=String(v*100);num.event('change');}else {range.value=String(v);range.event('input');}await Promise.resolve();await Promise.resolve();};
  return {getState,set,counts};
}
const rows=[];
for(const base of ['male','female']){
  for(const [scenario,hair,skin] of [['custom-light',{clump:.08,wet:.12,curl:1.8,frizz:.4},{sweat:.16,freckles:.4}],['custom-heavy',{clump:.92,wet:.38,curl:.6,frizz:.1},{sweat:.7,freckles:.6}],['default-control',{},{}]]){
    const f=fixture(base,{hair,skin});
    const before=f.getState();await f.set('Soaked',1);const full=f.getState();await f.set('Soaked',0,'reset');const dry=f.getState();
    assert.equal(full.effectiveHair.clump,.85);assert.equal(full.hair.wet,1);assert.equal(full.skin.sweat,.9);assert.deepEqual(full.uniforms,{skinSweat:.9,clothWet:1});
    assert.equal(full.display['Clumping'],before.display['Clumping']);assert.equal(full.display['Wetness'],before.display['Wetness']);assert.equal(full.display['Sweat'],before.display['Sweat']);
    assert.equal(dry.effectiveHair.clump,HAIRFX.clump);assert.equal(dry.hair.wet,0);assert.equal(dry.skin.sweat,0);assert.deepEqual(dry.uniforms,{skinSweat:0,clothWet:0});
    assert.equal(dry.hair.curl,before.hair.curl);assert.equal(dry.hair.frizz,before.hair.frizz);assert.equal(dry.skin.freckles,before.skin.freckles);
    assert.deepEqual(dry.saved.hair,dry.hair);
    if(scenario!=='default-control'){assert.notEqual(dry.effectiveHair.clump,before.effectiveHair.clump);assert.notEqual(dry.effectiveHair.wet,before.effectiveHair.wet);assert.notEqual(dry.skin.sweat,before.skin.sweat);}
    rows.push({base,scenario,before,full,dry,counts:f.counts});
  }
  const f=fixture(base,{hair:{clump:.6,wet:.2},skin:{sweat:.3}});
  const before=f.getState();await f.set('Soaked',.8,'number');const soaked=f.getState();await f.set('Clumping',.15);await f.set('Wetness',.05);await f.set('Sweat',.1);const independent=f.getState();
  assert.equal(independent.wet,.8);assert.equal(independent.effectiveHair.clump,.15);assert.equal(independent.effectiveHair.wet,.05);assert.equal(independent.skin.sweat,.1);assert.deepEqual(independent.uniforms,{skinSweat:.1,clothWet:.8});
  await f.set('Soaked',.8);const reapply=f.getState();
  assert.equal(reapply.effectiveHair.clump,.68);assert.equal(reapply.effectiveHair.wet,.8);assert.equal(reapply.skin.sweat,.7200000000000001);
  rows.push({base,scenario:'same-soak-reapply-destroys-independent-edits',before,soaked,independent,reapply,counts:f.counts});
}
const blobs=Object.fromEntries([...files].sort().map(f=>{const b=fs.readFileSync(path.join(root,f));return[f,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')]}));
console.log(JSON.stringify({scope:'Native Figure slider event code, Soaked, manual Hair Wetness/Clumping and independent skin Sweat source; imported real Human DEFAULT and HAIRFX plus exact native GPU fxOf merge; actual Human cloth and skin shader-input expressions; native draft write/save and native draftStore reopening on in-memory storage. Instrumented UI and H rendering sinks; no browser, rig, render, or actual user storage.',blobs,rows},null,2));
