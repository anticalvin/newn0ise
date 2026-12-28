import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAIN, BRANCH, chained, cashConfusersName, cashConfusersQuery, cashConvertersAlias } from '../projects/templates/open-world/cash-confusers-brand.js';
import { dub } from '../projects/templates/open-world/invented.js';
import { Places } from '../projects/templates/open-world/places.js';
import { Resale, offer } from '../projects/templates/open-world/resale.js';
import { Goods } from '../projects/templates/open-world/goods.js';
const rawNames=['Cash Converters','CASH CONVERTERS • North','cashconverters','Cash-Converters South','Cash_Converters','Cash.Converter','Cash Converters™'];
test('explicit aliases canonicalize before category guard, idempotently',()=>{
 for(const n of rawNames)for(const k of ['shop:second_hand','shop:electronics','shop:yes','amenity:money_transfer','',undefined]){
  assert.ok(cashConvertersAlias(n));const q=dub(k,n);assert.equal(q.k,'shop:second_hand');assert.ok(q.n.startsWith(CHAIN));assert.equal(q.n,cashConfusersName(n));assert.deepEqual(dub(q.k,q.n),q);
 }
 assert.equal(cashConfusersName('cash-confusers High Road'),CHAIN+' High Road');
});
test('existing deterministic branch names retained, nonbrand controls intact',()=>{
 function legacy(n){let h=7;for(const c of n.toLowerCase())h=(h*31+c.charCodeAt(0))>>>0;return CHAIN+' '+BRANCH[(h>>>7)%BRANCH.length];}
 for(const n of ['Cash Converters','CASH CONVERTERS • North','Cash Converters South','Cash Crusaders','Anything Goes'])assert.equal(dub('shop:pawnbroker',n).n,legacy(n));
 for(const n of ['Elite Cash n Carry','Cash Conversion Office','Cash Convertersville']){assert.equal(cashConvertersAlias(n),false);assert.equal(cashConfusersName(n),n);if(n!=='Cash Convertersville') assert.equal(dub('shop:supermarket',n).n,n);}
 assert.equal(cashConfusersQuery('cash-converters'),'cash confusers');assert.equal(cashConfusersQuery('CashConverters North'),'cash confusers North');
});
test('actual storefront atlas and door generation use fictional brand with same POI ID',()=>{
 const raw={id:12345,k:'amenity:money_transfer',n:'CashConverters',x:2100,z:5200};
 const t={ox:0,oz:0,data:{size:1000,roads:[{id:1,c:'residential',p:[1000,5000,9000,5000]}],buildings:[{id:5,k:'retail',h:5,p:[2000,5140,2200,5140,2200,5400,2000,5400]}],pois:[raw],areas:[]},stations:[]};
 const labels=[],prev=globalThis.document;
 const ctx=new Proxy({measureText:s=>({width:s.length*7}),fillText:s=>labels.push(s),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});
 try{globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};const P=new Places(),g=P.build(t,()=>0,()=>({x:210,z:500,yaw:0}),()=>true,()=>true);assert.ok(g);assert.equal(t.doors.length,1);assert.equal(t.doors[0].id,raw.id);assert.equal(t.doors[0].n,cashConfusersName(raw.n));assert.equal(t.doors[0].k,'shop:second_hand');assert.deepEqual(labels,[cashConfusersName(raw.n)]);assert.equal(raw.n,'CashConverters');P.drop(g);}finally{globalThis.document=prev;}
});
test('resale display and old stock identity survive a raw-name alias',()=>{
 const goods=new Goods(),l={data:{me:{}},haul:{nearCar:()=>false},daily:{goods,cash:100},w:{walker:{x:0,z:0},shell:{open(h){l.html=h;}},play:{close(){}}},cases:{perks:{sell:1.2}}};
 const R=new Resale(l),s={id:'mapped909',name:'Cash-Converters',x:0,z:0};
 R.open(s);assert.equal(R.s.id,s.id);assert.equal(R.s.x,s.x);assert.equal(R.s.name,cashConfusersName(s.name));assert.match(l.html,/Cash Confusers/);assert.doesNotMatch(l.html,/Cash-Converters/);
 const old={def:'camera',by:'bought',place:s.name,cond:1};assert.equal(R.gives(old,R.s),offer(old,s.id,R.day));assert.equal(s.name,'Cash-Converters');
});

test('cash alias cannot rename geographic or civic records',()=>{
 for(const k of ['highway:residential','place:suburb','city','town','amenity:school','amenity:hospital','amenity:place_of_worship','historic:memorial','tourism:attraction'])assert.deepEqual(dub(k,'Cash Converters Road'),{k,n:'Cash Converters Road'});
 assert.equal(dub('amenity:bank','Cash Converters').k,'amenity:bank');
});

test('existing other pawn chain aliases stay on Cash Confusers even under commercial misc tags',()=>{
 for(const name of ['Cash Crusaders','CashCrusaders','CASH-CRUSADERS'])for(const k of ['shop:pawnbroker','amenity:money_transfer']){const p=dub(k,name);assert.equal(p.k,'shop:second_hand');assert.ok(p.n.startsWith(CHAIN));assert.deepEqual(dub(p.k,p.n),p);}
 assert.equal(cashConfusersQuery('Cash Crusaders'),'cash confusers');
});
