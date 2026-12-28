import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const F=read('src/figure.js'),FS=read('src/facesculpt.js'),D=read('src/character-draft.js');
function slice(s,a,b){let i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a+' -> '+b);return s.slice(i,j);}
const save=slice(F,'const cur=()=>','/* ---- undo / redo'),history=slice(F,'const U={u:','/* ---- camera moves'),replace=slice(F,'let replacingLook=','$(\'#frand\')'),el=slice(F,'const el=(t,c,x)=>','\n');
const controlFS=FS.replace("let held=false;","if(st.showing==='before'){i.disabled=true;n.disabled=true;}let held=false;").replace("sp.addEventListener('dblclick',()=>{edit.begin();","sp.addEventListener('dblclick',()=>{if(st.showing==='before')return;edit.begin();").replace("()=>{edit.begin();for(const q of params(r))","()=>{if(st.showing==='before')return;edit.begin();for(const q of params(r))");
assert.notEqual(controlFS,FS);
const controlHistory=history.replace("async function undo(){","async function undo(){if(FS&&FS.on&&FS.state.showing==='before')await FS.compare(false);").replace("async function redo(){","async function redo(){if(FS&&FS.on&&FS.state.showing==='before')await FS.compare(false);");
assert.notEqual(controlHistory,history);
function makeFixture(mode){return `
import * as THREE from './three.module.js';
${D.replaceAll('export ','')}
${(mode==='native'?FS:controlFS).replaceAll('export ','')}
const id='chin/chin-width',other='chin/chin-height';
const store=()=>{const a=new Map();return {getItem:k=>a.get(k)??null,setItem:(k,v)=>a.set(k,String(v)),removeItem:k=>a.delete(k)}};
const fixture=()=>({base:'female',seed:111,pose:'Hero',expr:{smile:.3},hair:{style:'none'},detail:{[id]:0.2,[other]:0.25}});
const root=new THREE.Group(),camera=new THREE.PerspectiveCamera(40,1,.1,10),controls={target:new THREE.Vector3(0,1.6,0),enabled:true};camera.position.set(0,1.6,2);
for(const [name,x] of [['Eye.L',-.031],['Eye.R',.031]]){const o=new THREE.Object3D();o.name=name;o.position.set(x,1.6,.1);root.add(o);}
const canvas=document.querySelector('#cv'),panel=document.querySelector('#panel');
const listeners=[];
function init(){
 const localStorage=store(),sessionStorage=store();localStorage.setItem(KEYS.look,JSON.stringify(fixture()));
 const log=[],S=fixture();
 const H={S,root,man:{detail:[{id,group:'chin',name:'chin-width',lo:'narrow',hi:'wide'},{id:other,group:'chin',name:'chin-height',lo:'short',hi:'long'}]},apply:async()=>{},outfit:async()=>{},load(o){for(const k of Object.keys(S))delete S[k];Object.assign(S,structuredClone(o));},pose(n){S.pose=n},expr(){},validate(){return{ok:true}},exportCharacter(){return {format:'n0character',version:3,look:structuredClone(S)}}};
 let FS=null,exporting=false,preview=null,MO=null,WR=null,tab=1;
 const toast=m=>log.push(m),bump=()=>{},stopAnim=()=>{},setLookBusy=()=>{},show=()=>{panel.replaceChildren();FS.panel(panel);};
 function addEventListener(n,fn){listeners.push([n,fn]);}
 ${save}
 draftReady=true;
 ${mode==='native'?history:controlHistory}
 ${replace}
 ${el}
 FS=createFaceSculpt({THREE,H,camera,controls,canvas,el,toast,bump,save,edit,frameTo(){},goCam(){},EXPRESSIONS:{}});
 FS.enter();FS.select('jaw');show();
 function button(text){return [...panel.querySelectorAll('button')].find(b=>b.textContent===text);}
 async function flush(){for(let j=0;j<30;j++)await Promise.resolve();}
 async function click(text){const b=button(text);if(!b)throw Error(text);b.click();await flush();}
 async function range(v){const e=panel.querySelector('input[aria-label="Jaw width"]');if(e.disabled)return;e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await flush();}
 async function number(v){const e=panel.querySelector('input[aria-label="Jaw width value"]');if(e.disabled)return;e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));await flush();}
 const pair=o=>[o.detail[id]??0,o.detail[other]??0];
 const snap=()=>({mode:FS.state.showing,shown:pair(S),editable:pair(FS.persisted()),stored:pair(drafts.primary()),startup:pair(drafts.startup().look),history:[U.u.length,U.r.length],slider:Number(panel.querySelector('input[aria-label="Jaw width"]')?.value),number:Number(panel.querySelector('input[aria-label="Jaw width value"]')?.value)});
 return{FS,click,range,number,flush,snap,undo,redo};
}
const rows=[];
async function run(s){
 const t=init();await t.range(.65);const edited=t.snap();await t.click('Before');const before=t.snap();
 if(s==='range')await t.range(.9);
 if(s==='number')await t.number(90);
 if(s==='reset')await t.click('Reset jaw and chin');
 if(s==='undo')await t.undo();
 if(s==='redo'){await t.undo();await t.redo();}
 if(s==='control'){}
 const middle=t.snap();
 await t.click('After');const after=t.snap();await t.FS.exit();const exit=t.snap();
 rows.push({scenario:s,edited,before,middle,after,exit});
}
try{for(const s of ['control','range','number','reset','undo','redo'])await run(s);document.querySelector('#result').textContent=JSON.stringify(rows);}catch(e){document.querySelector('#result').textContent='ERROR '+e.stack;}
`;}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'n0-face-compare-'));
try{
 const three=path.join(root,'node_modules/three/build');for(const f of ['three.module.js','three.core.js'])fs.copyFileSync(path.join(three,f),path.join(tmp,f));
 fs.writeFileSync(path.join(tmp,'fixture.html'),'<!doctype html><meta charset=utf-8><canvas id=cv></canvas><div id=panel></div><pre id=result></pre><script type=module src=fixture.js></script>');
 const all=[];for(const mode of ['native','read-only-compare-control']){
 fs.writeFileSync(path.join(tmp,'fixture.js'),makeFixture(mode));
 const r=spawnSync(process.argv[3]||'chromium',['--headless','--no-sandbox','--disable-gpu','--allow-file-access-from-files','--disable-background-networking','--no-first-run','--user-data-dir='+path.join(tmp,'profile'),'--virtual-time-budget=1500','--dump-dom','file://'+path.join(tmp,'fixture.html')],{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024});
 if(r.status!==0)throw Error(r.stderr||r.error);const m=r.stdout.match(/<pre id="result">([\s\S]*?)<\/pre>/);assert(m,r.stdout);const j=m[1].replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>');if(j.startsWith('ERROR'))throw Error(j);const rows=JSON.parse(j);all.push({mode,rows});}
 const rows=all[0].rows;
 const row=n=>rows.find(x=>x.scenario===n);
 for(const x of rows){assert.deepEqual(x.edited.editable,[.65,.25]);assert.deepEqual(x.before.shown,[.2,.25]);assert.deepEqual(x.before.editable,[.65,.25]);}
 for(const n of ['range','number','reset']){assert.deepEqual(row(n).middle.shown,n==='reset'?[0,0]:[.9,.25]);assert.deepEqual(row(n).middle.editable,[.65,.25]);assert.deepEqual(row(n).after.shown,[.65,.25]);}
 assert.deepEqual(row('undo').middle.shown,[.2,.25]);assert.deepEqual(row('undo').middle.stored,[.65,.25]);assert.deepEqual(row('undo').after.shown,[.65,.25]);
 const control=all[1].rows;
 for(const n of ['range','number','reset']){const x=control.find(r=>r.scenario===n);assert.deepEqual(x.middle.shown,[.2,.25]);assert.deepEqual(x.middle.editable,[.65,.25]);assert.deepEqual(x.middle.history,[1,0]);}
 const u=control.find(r=>r.scenario==='undo');assert.equal(u.middle.mode,'after');assert.deepEqual(u.after.shown,[.2,.25]);assert.deepEqual(u.after.stored,[.2,.25]);
 const rr=control.find(r=>r.scenario==='redo');assert.deepEqual(rr.after.stored,[.65,.25]);
 const blobs=Object.fromEntries(['src/figure.js','src/facesculpt.js','src/character-draft.js'].map(f=>{const b=fs.readFileSync(path.join(root,f));return[f,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')]}));
 console.log(JSON.stringify({blobs,scope:'Native Figure history, save, replaceLook; native Face Sculpt panel compare/controls/persisted; native draftStore, real Chromium local DOM and Three.js camera. Synthetic adult look; H.apply/outfit/pose renderer instrumented or stubbed. No real mesh/user state.',cases:all},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
