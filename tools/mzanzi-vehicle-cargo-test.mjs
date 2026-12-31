import assert from 'node:assert/strict';
import test from 'node:test';
import {Goods} from '../projects/templates/open-world/goods.js';
import {FOOD} from '../projects/templates/open-world/daily-rules.js';
import {VehicleCargo,vehicleBootReach,packedBoot,recoveryRecords,activeCargoId,cargoCheckpoint} from '../projects/templates/open-world/vehicle-cargo.js';
import {writeCheckpoint} from '../projects/templates/open-world/local-checkpoint.js';
import {cargoAt} from '../projects/templates/open-world/cargo-key.js';
import {buildCarModel} from '../src/core/carmodel.js';
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const food=Object.keys(FOOD)[0];
function fixture(g=new Goods()){
 const m={trunk:{target:1}},c={x:0,y:0,z:0,yaw:0,clsId:'saloon',cls:{len:4,name:'Car'},cargoId:A,mesh:{userData:{model:m}},root:{visible:true}};
 const w={a:{},car:c,walker:{x:0,z:-2.3,y:0},say(){},manualSave:()=>({ok:true}),play:{panel:'talk',close(){}},shell:{open(){},note(){}}};
 const l={w,daily:{goods:g},garages:{kept:[]},rides:{on:false}};
 const cargo=new VehicleCargo(l);return {g,c,m,w,l,cargo};
}
test('rear only, no loan or online context',()=>{let {c,w,l,cargo}=fixture();assert(vehicleBootReach(c,w.walker));assert(cargo.access());w.walker.z=2.3;assert(!cargo.access());w.walker.z=-2.3;l.garages.lent=true;assert(!cargo.access());l.garages.lent=false;w.a.online=true;assert(!activeCargoId(l));});
test('two vehicles never share goods; legacy retained, explicit recovery',()=>{let {g,c,m,l,cargo}=fixture();let book=g.add('novel'),snack=g.add(food);assert(book&&snack);const old={...book,id:80,at:'car'};g.items.push(old);cargo.menu=true;cargo.action('store:'+book.id);cargo.action('store:'+snack.id);assert.equal(book.at,cargoAt(A));assert.equal(snack.at,cargoAt(A));assert(!g.use(food));c.cargoId=B;assert.equal(g.in('car').length,0);assert(!g.move(book.id,'bag'));l.garages.kept=[{cargoId:A}];assert.deepEqual(recoveryRecords(g,B,l.garages.kept).map(i=>i.id),[80]);cargo.action('recover:80');assert.equal(old.at,'bag');l.garages.kept=[];c.cargoId=A;assert.equal(g.in('car').length,2);let saved=JSON.parse(JSON.stringify(g.d));let restored=fixture(new Goods(saved));assert.equal(restored.g.in('car').length,2);assert.equal(restored.g.items.length,3);});
test('failed native write rolls inventory back exactly',()=>{let {g}=fixture();let a=g.add('novel');let old=JSON.stringify(g.d);const s=new Map([['one',old],['two','{}']]);let fail=true;const storage={getItem:k=>s.get(k)??null,setItem:(k,v)=>{if(k==='two'&&fail){fail=false;throw Error('full')}s.set(k,v)},removeItem:k=>s.delete(k)};let r=cargoCheckpoint(g,()=>writeCheckpoint([{key:'one',value:g.d},{key:'two',value:{x:2}}],storage),()=>g.move(a.id,'car'));assert(!r.ok);assert.equal(JSON.stringify(g.d),old);assert.equal(s.get('one'),old);});
test('real car luggage well holds real native ordinary prop',()=>{globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>new Proxy({measureText:()=>({width:40})},{get:(o,k)=>o[k]||(()=>{})})})};const m=buildCarModel('coupe',0x69737d);let p=packedBoot(m,[{id:1,def:'novel',q:1}]);assert(p.count>0);assert.equal(p.group.parent.name,'luggage well');assert.equal(p.group.children[0].name,'cargo-thing-1');});
