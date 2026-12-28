import test from 'node:test';
import assert from 'node:assert/strict';
import { WAVE2_RETAIL_IDENTITY_NAMES,wave2RetailIdentityStyle,drawWave2RetailIdentity } from '../projects/templates/open-world/retail-identity-wave2.js';
import { RETAIL_IDENTITY_NAMES, retailIdentityStyle } from '../projects/templates/open-world/retail-identity-art.js';
import { BUSINESS_ALIASES } from '../projects/templates/open-world/business-names.js';
class FakePath{constructor(d){assert.equal(typeof d,'string');assert.ok(d.length);this.d=d;}}
const canvas=()=>{
 const calls=[];
 const g={calls,fillStyle:'',strokeStyle:'',globalAlpha:.25,lineWidth:1,
 save(){calls.push(['save']);},restore(){calls.push(['restore']);},beginPath(){calls.push(['begin']);},
 rect(...a){calls.push(['clipRect',...a]);},clip(){calls.push(['clip']);},fillRect(...a){calls.push(['fillRect',this.fillStyle,...a]);},
 translate(...a){calls.push(['translate',...a]);},scale(...a){calls.push(['scale',...a]);},fill(p){calls.push(['pathFill',p.d,this.fillStyle]);},stroke(p){calls.push(['pathStroke',p.d,this.strokeStyle,this.lineWidth]);}};
 return g;
};
test('12 exact canonical retail and food brands with category-gated style; no real spelling, bank or civic takeover',()=>{
 assert.equal(new Set(WAVE2_RETAIL_IDENTITY_NAMES).size,12);
 for(const name of WAVE2_RETAIL_IDENTITY_NAMES){
  const row=BUSINESS_ALIASES.find(r=>r[0]===name);assert.ok(row,name);for(const k of row[2])assert.equal(wave2RetailIdentityStyle(name,k)?.retailArt,true);
  assert.equal(wave2RetailIdentityStyle(name,'place:city'),null);assert.equal(wave2RetailIdentityStyle(name+' South','shop:supermarket'),null);
  for(const raw of row[1])assert.equal(wave2RetailIdentityStyle(raw,row[2][0]),null);
 }
 for(const n of ['Cash Confusers Corner','EishBank','Vetplant Bank','Unknown Shop','constructor'])assert.equal(wave2RetailIdentityStyle(n,'shop:supermarket'),null);
});
test('all authored outlined identities paint distinct vector command layouts and isolate atlas cells and caller state',()=>{
 const prior=globalThis.Path2D;globalThis.Path2D=FakePath;
 try {
  const fingerprints=new Set();
  for(const name of WAVE2_RETAIL_IDENTITY_NAMES){
   const g=canvas();assert.equal(drawWave2RetailIdentity(g,512,48,name,256,48),true);
   assert.deepEqual(g.calls.slice(0,4),[['save'],['begin'],['clipRect',512,48,256,48],['clip']]);assert.deepEqual(g.calls.at(-1),['restore']);
   assert.deepEqual(g.calls.find(c=>c[0]==='translate'),['translate',512,48]);assert.deepEqual(g.calls.find(c=>c[0]==='scale'),['scale',1,1]);
   const v=g.calls.filter(c=>c[0].startsWith('path'));assert.ok(v.length>=4);fingerprints.add(JSON.stringify(v));assert.ok(v.some(c=>c[1].length>100));
  }
  assert.equal(fingerprints.size,12);
  const g=canvas();assert.equal(drawWave2RetailIdentity(g,0,0,'Mollusk Market',128,96),true);assert.deepEqual(g.calls.find(c=>c[0]==='translate'),['translate',0,36]);assert.deepEqual(g.calls.find(c=>c[0]==='scale'),['scale',.5,.5]);
  for(const name of ['EishBank','Mollusk Market Cape','Fish Often','Cash Confusers','constructor']){const g=canvas();assert.equal(drawWave2RetailIdentity(g,0,0,name),false);assert.deepEqual(g.calls,[]);}
  const g0=canvas();assert.equal(drawWave2RetailIdentity(g0,0,0,'Grab ’n Gooi Express',32,16),false);assert.deepEqual(g0.calls,[]);
 }finally{if(prior===undefined)delete globalThis.Path2D;else globalThis.Path2D=prior;}
});

test('no overlap with 19 first-wave names; deliberate grocery family palette continuity, all trim colours supplied',()=>{
 assert.equal(RETAIL_IDENTITY_NAMES.length,19);
 assert.equal(new Set([...RETAIL_IDENTITY_NAMES,...WAVE2_RETAIL_IDENTITY_NAMES]).size,31);
 for(const name of WAVE2_RETAIL_IDENTITY_NAMES){
  const row=BUSINESS_ALIASES.find(r=>r[0]===name),k=row[2][0],st=wave2RetailIdentityStyle(name,k);
  assert.equal(retailIdentityStyle(name,k),null);assert.ok(Number.isInteger(st.trim)&&Number.isInteger(st.awn));
 }
 const groups=[['Grab ’n Gooi','Grab ’n Gooi Express','shop:supermarket','shop:supermarket'],['Spare Grocer','Spare Grocer Big','shop:supermarket','shop:supermarket'],['Spare Grocer','Spare Top Shelf','shop:supermarket','shop:alcohol']];
 for(const [p,c,pk,ck] of groups) assert.deepEqual(wave2RetailIdentityStyle(c,ck),retailIdentityStyle(p,pk));
});
