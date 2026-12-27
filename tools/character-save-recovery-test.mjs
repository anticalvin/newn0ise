import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||'.'), src=readFileSync(resolve(root,'src/figure.js'),'utf8');
let old=null;try{old=execFileSync('git',['-C',root,'show','3478f30dae0885cda02c7787ca4ae7e596cd2900:src/figure.js'],{encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch{}
const {draftStore,KEYS}=await import(pathToFileURL(resolve(root,'src/character-draft.js')));
const A={base:'male',gender:1,hair:{style:'g:crew',color:'#111111'},pose:'Normal',seed:123,detail:{nose:0.42}};
const B={...A,hair:{style:'g:quiff',color:'#c8c8c8'},pose:'Hero',seed:456};
const C={...A,pose:'Hands up',seed:789};
function storage(){const m=new Map();return {m,fail:false,getItem:k=>m.get(k)||null,setItem(k,v){if(this.fail)throw Error('quota');m.set(k,v)},removeItem:k=>m.delete(k)}}
function fixture(){const l=storage(),s=storage();l.setItem(KEYS.look,JSON.stringify(A));return {l,s,d:draftStore(l,s)}}
const defer=()=>{let done;const p=new Promise(r=>done=r);return {p,done}};
test('journal created before asynchronous work; stale completion cannot commit or clear newer look',()=>{const {d,l,s}=fixture(),a=d.stage(B),b=d.stage(C);assert.deepEqual(d.primary(),A);assert.deepEqual(d.startup().look,C);assert.equal(d.commit(B,a.id).stale,true);assert.equal(d.current().id,b.id);assert.equal(d.commit(C,b.id).ok,true);assert.deepEqual(d.primary(),C);assert.equal(d.current(),null);assert.deepEqual(JSON.parse(l.getItem(KEYS.backup)),A);assert.equal(s.getItem(KEYS.pending),null)});
test('same browser different active primary is a labeled recovery conflict, not silent replacement',()=>{const {d,l}=fixture(),b=d.stage(B);l.setItem(KEYS.look,JSON.stringify(C));assert.equal(d.startup().conflict,true);assert.deepEqual(d.startup().look,C);assert.equal(d.commit(B,b.id).stale,true);assert.deepEqual(d.current().look,B)});
test('two tabs: a stale ordinary pagehide cannot overwrite a completed later primary',()=>{const {d,l,s}=fixture();const other=draftStore(l,s),b=other.stage(B);assert.equal(other.commit(B,b.id).ok,true);assert.equal(d.commit(A).stale,true);assert.deepEqual(other.primary(),B);assert.equal(d.stage(C),null)});
test('quota failure preserves old primary, keeps current draft in session; native exports untouched',()=>{const {d,l,s}=fixture();const native={format:'n0character',version:3,look:C};l.setItem(KEYS.core,JSON.stringify(native));l.setItem(KEYS.game,JSON.stringify(native));l.fail=true;const b=d.stage(B);assert.equal(b.durable,false);assert.equal(b.temporary,true);assert.deepEqual(d.startup().look,B);assert.equal(d.commit(B,b.id).ok,false);assert.deepEqual(d.primary(),A);assert.deepEqual(d.current().look,B);l.fail=false;assert.equal(d.commit(B,b.id).ok,true);assert.equal(l.getItem(KEYS.core),JSON.stringify(native));assert.equal(l.getItem(KEYS.game),JSON.stringify(native))});
test('both stores fail: no deletion, native recovery labels remain, caller can report storage error',()=>{const {d,l,s}=fixture();l.fail=s.fail=true;const b=d.stage(B);assert.equal(b.durable,false);assert.equal(b.temporary,false);assert.equal(d.commit(B,b.id).ok,false);assert.deepEqual(d.primary(),A)});
test('missing/corrupt primary offers explicit compatible native recovery choices; invalid native version rejected',()=>{const {d,l,s}=fixture();l.setItem(KEYS.look,'not-json');s.setItem(KEYS.game,JSON.stringify({format:'n0character',version:3,look:B}));l.setItem(KEYS.core,JSON.stringify({format:'n0character',version:999,look:C}));assert.equal(d.startup(),null);const choices=d.choices();assert.equal(choices.length,1);assert.equal(choices[0].label,'MZANZI confirmed look');assert.deepEqual(choices[0].look,B);assert.equal(l.getItem(KEYS.look),'not-json')});
function queueFrom(code,{d,l}){const block=code.slice(code.indexOf('let replacingLook=0,lookQueue='),code.indexOf('function setState(S){touch();return replaceLook(S);}'));assert.ok(block.includes('function replaceLook'));
 const gates=[];const H={S:structuredClone(A),load(s){this.S=s},apply(){const g=defer();gates.push(g);return g.p},outfit:async()=>{},pose(){},expr(){}};
 const env={H,preview:{release(){}},stopAnim(){},MO:null,WR:null,show(){},tab:0,bump(){},save(){l.setItem(KEYS.look,JSON.stringify(H.S))},drafts:d,ownedDraft:null,draftWarning:false,storageWarning(){},publishCore(){},setLookBusy(){},cur:()=>H.S};
 const f=Function(...Object.keys(env),block+';return replaceLook;')(...Object.values(env));return {f,gates,H};
}
const tick=()=>new Promise(r=>setImmediate(r));
test('actual before/after serialized queue: refresh between A and B, then stale A completion',async()=>{for(const code of [old,src].filter(Boolean)){const patched=code===src,{d,l}=fixture(),{f,gates,H}=queueFrom(code,{d,l});const one=f(B);await tick();const two=f(C);await tick();assert.equal(H.S.seed,B.seed);
 // User refreshes while both requests are unresolved. Old source only has original A; fixed source has latest C.
 assert.deepEqual(d.startup().look,patched?C:A);
 gates[0].done();await one;await tick();
 assert.deepEqual(d.startup().look,patched?C:B);
 gates[1].done();await two;assert.deepEqual(d.primary(),C);assert.equal(d.current(),null);
}});
test('pagehide hook persists current only when ready, not during transient export or queued refit',()=>{const line=src.split('\n').find(l=>l.includes("addEventListener('pagehide'"));assert.ok(line);for(const [ready,replacing,exporting,expected] of [[true,0,false,1],[false,0,false,0],[true,1,false,0],[true,0,true,0]]){let count=0;Function('addEventListener','draftReady','replacingLook','exporting','writeLook',line)((_,f)=>f(),ready,replacing,exporting,()=>count++);assert.equal(count,expected)}});
test('incoming #edit used to be removed before building; patched code retains incoming till successful commit and preserves query',()=>{if(old)assert.ok(old.indexOf("sessionStorage.removeItem('n0.editCharacter')")<old.indexOf('H=await createHuman'));const load=src.indexOf('H=await createHuman'),del=src.indexOf("sessionStorage.removeItem('n0.editCharacter')");assert.ok(del>load);assert.ok(src.slice(del-180,del).includes('result.ok'));assert.ok(src.slice(del,del+230).includes('location.pathname+location.search'));});
test('native recovery validates and imports before journaling the editable record; setup callbacks cannot write early',()=>{const start=src.indexOf('if(chosenNative){'),piece=src.slice(start,src.indexOf('if(ownedDraft)',start));assert.ok(src.includes('if(transfer&&!chosenNative)'));assert.ok(piece.indexOf('H.validateCharacter(chosenNative)')<piece.indexOf('await H.importCharacter(chosenNative)'));assert.ok(piece.indexOf('await H.importCharacter(chosenNative)')<piece.indexOf('drafts.stage(cur())'));assert.ok(src.includes('function writeLook(){if(!draftReady||!H||replacingLook||exporting)return false;'));});
