import assert from 'node:assert/strict';
import { Places, liveryOf } from '../projects/templates/open-world/places.js';
import { fictionalBrandStyle } from '../projects/templates/open-world/fictional-brand-style.js';
import { bankName,dub } from '../projects/templates/open-world/invented.js';
const labels=[], marks=[];
class SyntheticPath2D{constructor(d){this.d=d;}addPath(){}arc(){}rect(){}roundRect(){}}
globalThis.Path2D=SyntheticPath2D;
globalThis.document={createElement:tag=>({width:1,height:1,getContext:()=>new Proxy({},{
 get(target,key){if(key==='measureText')return s=>({width:s.length*12});if(key==='createLinearGradient')return ()=>({addColorStop(){}});if(key==='fillText')return s=>labels.push({text:s,fg:target.fillStyle});if(key==='fill'||key==='stroke')return p=>{if(p instanceof SyntheticPath2D) marks.push(p)};return target[key]??(()=>{});},
 set(t,k,v){t[k]=v;return true;}
})})};
const bankFixture=(n,k='amenity:bank')=>{const p={id:101,k,n,x:100,z:170};const tile={ox:0,oz:0,data:{pois:[p],buildings:[{id:55,k:'commercial',h:6,p:[0,100,200,100,200,260,0,260]}],roads:[{id:10,c:'residential',p:[-500,0,500,0]}],ends:[]}};return {p,tile};};
const build=tile=>new Places().build(tile,()=>0,(x,z)=>({x,z:0,yaw:Math.PI/2}),()=>true,()=>true);
const {p,tile}=bankFixture('Standard Bank Branch');
assert(build(tile));
assert.equal(tile.doors[0].n,bankName(p.n));assert.equal(tile.doors[0].id,p.id);assert.equal(tile.atms[0].id,p.id);
const brand=fictionalBrandStyle(bankName(p.n));
assert.equal(labels.map(q=>q.text).join('').replace(/[^a-z]/gi,'').toLowerCase(),bankName(p.n).replace(/[^a-z]/gi,'').toLowerCase());assert(labels.some(q=>q.fg.toLowerCase()===brand.fg.toLowerCase()));assert(marks.length>0);
console.log('PASS: native Places fictional bank sign dispatches authored Path2D mark and palette, canonical door/ATM ID intact');
const prior=marks.length;const e=bankFixture('');assert(build(e.tile));assert(labels.some(q=>q.text==='EishBank'));assert.equal(marks.length,prior);
const c=bankFixture('Cash Confusers Corner','shop:second_hand');assert(build(c.tile));assert(labels.some(q=>q.text==='Cash Confusers Corner'));assert.equal(marks.length,prior);
console.log('PASS: protected EishBank and Cash Confusers retain existing special text-only paths');
const st=fictionalBrandStyle('Tank You');
assert.deepEqual(liveryOf('Tank You'),[st.band,st.words]);assert.deepEqual(liveryOf('Engen'),[st.band,st.words]);assert.deepEqual(liveryOf('Unknown Petrol'),[0x34413b,0xece7d9]);
const fuel={id:77,name:'Engen',x:15,z:15,hx:6,hz:4,yaw:0,top:4,islands:[{x:0,z:0,len:4.2,across:false}],shop:null,made:false};
const f={ox:0,oz:0,stations:[fuel],data:{pois:[],roads:[],buildings:[],ends:[]}};
assert(build(f));assert.equal(fuel.name,'Engen');assert.equal(f.pumps[0].name,'Tank You');assert.equal(f.pumps[0].id,fuel.id);assert(labels.some(q=>q.text==='TANK'&&q.fg.toLowerCase()===st.fg.toLowerCase()));assert(labels.some(q=>q.text==='YOU'&&q.fg.toLowerCase()===st.fg.toLowerCase()));assert(marks.length>prior);
console.log('PASS: real drawStation forecourt route uses fictional colors/signage, neutral fallback, preserves original station object/id');
