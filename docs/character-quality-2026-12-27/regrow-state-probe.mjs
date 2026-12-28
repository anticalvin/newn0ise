// Deterministic real Chromium DOM probe: native delayed Character regrow state.
// Usage: node probe.mjs /repo /path/to/chromium
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const figure=read('src/figure.js'),human=read('src/human.js'),draft=read('src/character-draft.js');
function slice(s,a,b){let i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a+' -> '+b);return s.slice(i,j);}
const el=slice(figure,'const el=(t,c,x)=>','\n');
const slider=slice(figure,'function slider(p,label,get,set','\nconst PSEL=');
const chips=slice(figure,'function chips(p,label,list,get,set)','\nconst head=');
const timing=slice(figure,'const later=(fn,ms=140)','\nfunction hairlinePanel');
const hpanel=slice(figure,'function hairlinePanel(p)','\nlet hairWarm=');
const save=slice(figure,'const cur=()=>','/* ---- undo / redo');
const history=slice(figure,'const U={u:','/* ---- camera moves');
const replace=slice(figure,'let replacingLook=','$(\'#frand\')');
const refit=slice(figure,'const refit=()=>','\n');
const load=slice(human,'  const MIGRATE=','  /* ---- versioned character file');
const haircut=slice(figure,"    grow('Length'","\n    fx('Curl'");
const reset=slice(figure,"['Reset hair',",']])');
assert(reset.includes('delete c.fx'));
const control=timing.replace('const go=later(v=>{set(v);save();bump();});','const go=v=>{set(v);};');
assert.notEqual(control,timing);
const fixtures=[
 {id:'adult-a',base:'female',seed:111,age:.45,hair:{style:'g:curlylong',length:1,fx:{density:1,lineH:0,sideburn:0}},brows:{style:'none',color:'#222222',fx:{thickness:1}},lashes:true,lashLen:.5,pose:'Normal'},
 {id:'adult-b',base:'male',seed:222,age:.65,hair:{style:'g:curlytop',length:.75,fx:{density:.8,lineH:-.1,sideburn:.15}},brows:{style:'none',color:'#222222',fx:{thickness:.8}},lashes:true,lashLen:.4,pose:'Normal'}
];
const script=`
${draft.replaceAll('export ','')}
const FIX=${JSON.stringify(fixtures)};
const clone=structuredClone;
const rows=[];
function fixture(mode){
 let ms=0,timerId=0,timers=new Map(),listeners={},log=[],applyCount=0,fitCount=0;
 function setTimeout(fn,delay=0){const id=++timerId;timers.set(id,{when:ms+delay,fn});return id;}function clearTimeout(id){timers.delete(id);}
 async function flush(){for(let j=0;j<15;j++)await Promise.resolve();}
 async function advance(target){for(;;){let next=[...timers].sort((a,b)=>a[1].when-b[1].when||a[0]-b[0])[0];if(!next||next[1].when>target)break;ms=next[1].when;timers.delete(next[0]);next[1].fn();await flush();}ms=target;await flush();}
 const store=()=>{const a=new Map();return {getItem:k=>a.get(k)??null,setItem:(k,v)=>a.set(k,String(v)),removeItem:k=>a.delete(k)}};
 const localStorage=store(),sessionStorage=store();localStorage.setItem(KEYS.look,JSON.stringify(FIX[0]));
 const DEFAULT={...clone(FIX[0]),top:{style:'none'},bottom:{style:'none'},suit:{style:'none'},head:{style:'none'},neck:{style:'none'},shoes:{style:'none'},beard:{style:'none'}};
 const S=clone(DEFAULT),lib={clothes:[]},migrateWardrobe=()=>[],isLib=()=>true,isGroom=()=>true,applySkin=()=>{},setEye=()=>{},WARDROBE_V=2,defaultOutfit=()=>({top:{style:'none'},bottom:{style:'none'}});
 ${load}
 const H={S,load:load2,apply(){applyCount++;return Promise.resolve()},outfit(){fitCount++;return Promise.resolve()},pose(){},expr(){},validate(){return {ok:true}},exportCharacter(){return {format:'n0character',version:3,look:clone(S)}}};
 let FS=null,exporting=false,preview=null,MO=null,WR=null,tab=2;const toast=m=>log.push(m),bump=()=>{},setLookBusy=()=>{},stopAnim=()=>{};
 function addEventListener(n,fn){listeners[n]=fn}
 ${save}
 draftReady=true;
 ${history}
 ${replace}
 ${refit}
 ${el}
 ${slider}
 ${chips}
 const head=(p,t)=>p.appendChild(el('h3','',t)),HAIRLINES={Natural:{}},TIER='High',none={id:'none'},libItems=()=>[],HAIR_NATURAL=['#222222'],tiles=()=>{},sw=()=>{},frame=()=>{};
 const PANEL=document.querySelector('#panel');
 if(mode==='native'){return buildNative()}else{return buildControl()}
 function buildNative(){${timing}${hpanel}
 return init(regrow,hairlinePanel,browPanel)}
 function buildControl(){${control}${hpanel}
 return init(regrow,hairlinePanel,browPanel)}
 function init(regrow,hairlinePanel,browPanel){
  function make(){PANEL.textContent='';const p=PANEL,c=H.S.hair,f=()=>c.fx||(c.fx={}),grow=(...a)=>regrow(p,...a);
    ${haircut}
    const reset=el('button','','Reset hair');reset.onclick=${reset.slice(reset.indexOf('()=>'))};p.appendChild(reset);
    hairlinePanel(p);browPanel(p);
  }
  function showImpl(){make();}
  render=showImpl;
  make();
  function editValue(label,v){const i=PANEL.querySelector('[aria-label="'+label+'"]');if(!i)throw Error(label);i.value=String(v);i.dispatchEvent(new Event('input',{bubbles:true}));return Number(i.value)}
  function value(label){return Number(PANEL.querySelector('[aria-label="'+label+'"]').value)}
  function snap(){const r=drafts.primary();return {live:summary(S),saved:summary(r),restart:summary(drafts.startup().look),applyCount,fitCount};}
  function summary(a){return {seed:a.seed,length:a.hair.length??1,fullness:a.hair.fx?.density??1,sideburn:a.hair.fx?.sideburn??0,lineH:a.hair.fx?.lineH??0,brow:a.brows.fx?.thickness??1,lash:a.lashLen};}
  return {advance,flush,snap,editValue,value,replaceLook,reset:()=>PANEL.querySelector('button:last-of-type')&&[...PANEL.querySelectorAll('button')].find(b=>b.textContent==='Reset hair').click(),hide:()=>listeners.pagehide(),undo,redo};
 }
 // Native replaceLook/Reset hair call the current panel rebuild.
 function show(){render&&render()}
 var render;
}
async function run(mode,scenario){
 const F=fixture(mode);let before,after,shown;
 if(scenario==='settled'){F.editValue('Length',1.6);F.editValue('Sideburns',.75);await F.flush();before=F.snap();await F.advance(150);after=F.snap();}
 else if(scenario==='pagehide'){F.editValue('Length',1.6);F.editValue('Sideburns',.75);F.editValue('Brow thickness',1.35);F.editValue('Lash length',1.1);await F.flush();shown=['Length','Sideburns','Brow thickness','Lash length'].map(F.value);await F.advance(30);F.hide();before=F.snap();after=F.snap();}
 else if(scenario==='preset'){F.editValue('Length',1.6);F.editValue('Sideburns',.75);F.editValue('Brow thickness',1.35);F.editValue('Lash length',1.1);await F.flush();await F.advance(30);await F.replaceLook(FIX[1]);await F.flush();before=F.snap();await F.advance(150);after=F.snap();}
 else if(scenario==='reset'){F.editValue('Fullness',1.5);F.editValue('Sideburns',.75);await F.flush();await F.advance(30);F.reset();await F.flush();before=F.snap();await F.advance(150);after=F.snap();}
 else if(scenario==='undo-redo'){F.editValue('Brow thickness',1.35);await F.flush();await F.advance(30);await F.undo();await F.flush();before=F.snap();await F.advance(150);await F.redo();await F.flush();after=F.snap();}
 rows.push({mode,scenario,shown,before,after});
}
(async()=>{for(const mode of ['native','immediate-model-control'])for(const sc of ['settled','pagehide','preset','reset','undo-redo'])await run(mode,sc);document.querySelector('#result').textContent=JSON.stringify(rows);})().catch(e=>document.querySelector('#result').textContent='ERROR '+e.stack);
`;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'n0-regrow-rd-'));
try{
 const file=path.join(tmp,'fixture.html');fs.writeFileSync(file,'<!doctype html><meta charset=utf-8><div id=panel></div><pre id=result></pre><script>'+script+'</script>');
 const r=spawnSync(process.argv[3]||'chromium',['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--user-data-dir='+path.join(tmp,'profile'),'--virtual-time-budget=1500','--dump-dom','file://'+file],{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024});
 if(r.status!==0)throw Error(r.stderr||String(r.error));const m=r.stdout.match(/<pre id="result">([\s\S]*?)<\/pre>/);assert(m,r.stdout);const observed=JSON.parse(m[1].replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>'));
 const at=(mode,scenario)=>observed.find(r=>r.mode===mode&&r.scenario===scenario);
 const n='native',c='immediate-model-control';
 assert.equal(at(n,'settled').after.saved.length,1.6);assert.equal(at(n,'settled').after.saved.sideburn,.75);
 assert.deepEqual(at(n,'pagehide').shown,[1.6,.75,1.35,1.1]);assert.deepEqual(at(n,'pagehide').after.restart,{seed:111,length:1,fullness:1,sideburn:0,lineH:0,brow:1,lash:.5});
 assert.equal(at(n,'preset').after.saved.brow,1.35);assert.equal(at(n,'preset').after.saved.lash,1.1);assert.equal(at(n,'preset').after.saved.seed,222);
 assert.equal(at(n,'reset').after.saved.fullness,1.5);assert.equal(at(n,'reset').after.saved.sideburn,.75);
 assert.equal(at(c,'pagehide').after.restart.length,1.6);assert.equal(at(c,'pagehide').after.restart.brow,1.35);
 assert.equal(at(c,'preset').after.saved.brow,.8);assert.equal(at(c,'preset').after.saved.lash,.4);
 assert.equal(at(c,'reset').after.saved.fullness,1);assert.equal(at(c,'reset').after.saved.sideburn,0);
 const blobs=Object.fromEntries(['src/figure.js','src/human.js','src/character-draft.js'].map(f=>{const b=fs.readFileSync(path.join(root,f));return [f,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')];}));
 console.log(JSON.stringify({blobs,scope:'Native Figure slider, regrow, hairline/brow panels, save/writeLook/pagehide, undo/redo/replaceLook, native Human.load2, native draftStore, isolated Chromium DOM, deterministic injected clock and Map storage. Geometry/apply/outfit/renderer stubbed; no actual user state.',observed},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
