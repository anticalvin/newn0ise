import test from 'node:test';import assert from 'node:assert/strict';
import { propertyPlaces, propertyGlyph,PROPERTY_GLYPHS } from '../projects/templates/open-world/property-display.js';
import { OverviewMap,typeOf } from '../projects/templates/open-world/map.js';
import { Deeds } from '../projects/templates/open-world/deeds.js';
import { Life } from '../projects/templates/open-world/life.js';
import { Indoors } from '../projects/templates/open-world/indoors.js';
import { Hotels } from '../projects/templates/open-world/hotel.js';
import { ICONS } from '../src/core/phone/kit.js';
function fixture(){
 const frame={toLatLon:(x,z)=>({lat:z/1e5,lon:x/1e5})},w={active:true,regionKey:'capetown',frame,life:{data:{me:{deeds:[{k:'capetown:3',n:'Already owned',x:30,z:40,p:12000}] }},daily:{spend(){throw Error('no payment in presentation');}}},play:{record:{credits:10000}},focus:()=>({x:0,z:0})};
 const i={w,cache:new Map(),hotels:{signs:new Map()}};w.indoors=i;const D=i.deeds=new Deeds(i);
 const H=(id,o={})=>({id,kind:'house',F:{w:10,d:9},floors:1,seed:4,number:id,...o});
 for(const [id,o] of [[1,{}],[2,{kind:'flats'}],[3,{}],[4,{honest:true,b:{n:'not fictional'}}],[5,{den:true}],[6,{room:1}]])D.sale.set(id,{id,I:H(id,o),x:id*10,z:12,cost:22000});
 i.hotels.signs.set(77,{});i.hotels.signs.set(78,{});
 i.cache.set(77,{id:77,hotel:'Fictional Hotel',frame,f:{x:44,z:55,nx:1,nz:0}});
 i.cache.set(78,{id:78,hotel:'Stale Hotel',frame:{},f:{x:4,z:5,nx:1,nz:0}});
 return {w,i,D};
}
test('existing sale, owned and cached hotel only; preserve wallet and deed data',()=>{
 const {w}=fixture(),before=JSON.stringify(w.life.data),cash=w.play.record.credits,p=propertyPlaces(w);
 assert.deepEqual(p.map(x=>x.property),['sale','owned','book']);assert.match(p[0].say,/R 22 000 once/);assert.match(p[0].say,/R 12 000 to go/);assert.equal(p[1].n,'Already owned');assert.match(p[2].say,/check room availability/);assert.equal(w.play.record.credits,cash);assert.equal(JSON.stringify(w.life.data),before);
});
test('unverified hospitality map is not a booking or sale entitlement',()=>{
 const mock={};assert.equal(typeOf('tourism:camp_site'),'bed');assert.equal(propertyGlyph({t:'bed'}),'bed');assert.match(OverviewMap.prototype.where.call(mock,{t:'bed',k:'tourism:hotel'}),/check at venue/);
 const {w}=fixture();w.active=false;assert.deepEqual(propertyPlaces(w),[]);
});
test('three distinct original 16-unit and phone 24-unit glyphs',()=>{
 for(const k of ['sale','owned','book']){assert.ok(PROPERTY_GLYPHS[k]);assert.ok(ICONS[k]);}assert.equal(new Set(Object.values(PROPERTY_GLYPHS)).size,3);assert.equal(new Set(['sale','owned','book'].map(k=>ICONS[k])).size,3);
});
test('full map homes includes current owned and sale but not lodging',()=>{
 const {w}=fixture(),m={a:{geo:w},own:[]};const p=OverviewMap.prototype.homes.call(m);assert.deepEqual(p.map(x=>x.property),['sale','owned']);assert.equal(p.every(x=>x.t==='home'),true);
});
test('phone nearby uses existing categories without payment or new ownership',()=>{
 const {w}=fixture(),L={w,folk:new Map(),stalls:{all:()=>[]},finds:{on:new Map()},daily:{}};const before=JSON.stringify(w.life.data),rows=Life.prototype.around.call(L);assert.deepEqual(rows.map(x=>x.icon).sort(),['book','owned','sale']);assert.equal(rows.every(x=>x.tab==='home'),true);assert.equal(JSON.stringify(w.life.data),before);
});
test('existing contextual doorway hotel and sale text uses same target kind',()=>{
 const I={id:4,kind:'house'},a={I,door:true};const ctx={near:()=>a,who:()=>({}),deeds:{selling:()=>true,owns:()=>false},w:{}};
 let result=Indoors.prototype.aim.call(ctx);assert.equal(result.kind,'inside');assert.equal(result.text,'View home for sale');ctx.deeds.selling=()=>false;I.kind='flats';I.hotel='Fictional';result=Indoors.prototype.aim.call(ctx);assert.equal(result.kind,'inside');assert.equal(result.text,'Enter hotel · reception');
});

test('minimap lightweight markers skip world projection and quote evaluation',()=>{const {w,i}=fixture();w.frame.toLatLon=()=>{throw Error('not on every minimap frame')};i.deeds.can=()=>{throw Error('not on every minimap frame')};const p=propertyPlaces(w,{details:false});assert.deepEqual(p.map(x=>x.property),['sale','owned','book']);assert.ok(p.every(x=>!('lat' in x)&&!('say' in x)));});
test('nearby still reserves one per category, keeping health visible beside sale and owned',()=>{
 const {w}=fixture();w.latLon=()=>({lat:0,lon:0});
 const pp=(t,n,d,property)=>({t,n,lat:d/1e5,lon:0,property});
 const homes=[pp('home','Owned',40,'owned'),pp('home','Sale',20,'sale')];
 const stalls=[pp('fix','Mechanic',5),pp('fuel','Fuel',10),pp('food','Food',12),pp('health','Health',30),pp('money','Cash',60)];
 const box={contains:()=>false,innerHTML:''},m={a:{geo:w},on:new Set(['home','fix','fuel','food','health','money','bed']),homes:()=>homes,stalls:()=>stalls,sheets:new Map(),near:{lastElementChild:box}};
 const saved=globalThis.document;globalThis.document={activeElement:null};
 try{OverviewMap.prototype.nearby.call(m);assert.ok(m.close.some(p=>p.t==='health'));assert.equal(m.close.filter(p=>p.t==='home').length,1);assert.equal(m.close.find(p=>p.t==='home').property,'sale');assert.match(box.innerHTML,/Sale/);}
 finally{if(saved===undefined)delete globalThis.document;else globalThis.document=saved;}
});
