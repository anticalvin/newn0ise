import test from 'node:test';
import assert from 'node:assert/strict';
import { FINANCIAL_IDENTITIES, financialIdentityStyle, financialSignScene, drawFinancialIdentitySign, financialSignSVG } from '../projects/templates/open-world/financial-sign-style.js';
import { fictionalBrandStyle, drawFictionalBrandSign } from '../projects/templates/open-world/fictional-brand-style.js';
import { BANKS } from '../projects/templates/open-world/invented.js';
import { BUSINESS_ALIASES } from '../projects/templates/open-world/business-names.js';
import { liveryOf } from '../projects/templates/open-world/places.js';
const canon=new Set([...BANKS,...BUSINESS_ALIASES.map(x=>x[0])]);
const lum=c=>c.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*v,0);
const norm=n=>n.toLowerCase().replace(/[^a-z]/g,'');
test('all bank and fuel canonical original styles use different layout, palettes and full legible name',()=>{
 assert.equal(FINANCIAL_IDENTITIES.length,28);assert.equal(new Set(FINANCIAL_IDENTITIES.map(s=>s.layout)).size,28);
 assert.equal(new Set(FINANCIAL_IDENTITIES.map(s=>s.bg+' '+s.fg+' '+s.accent)).size,28);
 for(const s of FINANCIAL_IDENTITIES){assert(canon.has(s.brand),s.brand);assert.equal(fictionalBrandStyle(s.brand),s);assert.equal(financialIdentityStyle(s.brand),s);
 const contrast=(Math.max(lum(s.bg),lum(s.fg))+.05)/(Math.min(lum(s.bg),lum(s.fg))+.05);assert(contrast>=4.5,s.brand);
 const scene=financialSignScene(s);assert(scene.length>3);assert.equal(norm(scene.filter(x=>x.k==='text').map(x=>x.label).join('')),norm(s.brand));assert.match(financialSignSVG(s),/viewBox="0 0 256 48"/);assert(!/<image|https?:\/\//.test(financialSignSVG(s).replace('http://www.w3.org/2000/svg','')));
 if(!BANKS.includes(s.brand))assert.deepEqual(liveryOf(s.brand),[s.band,s.words]);
 }
 for(const n of BANKS)if(n!=='EishBank')assert.equal(financialIdentityStyle(n)?.brand,n);
 for(const [n,,k] of BUSINESS_ALIASES)if(k.includes('amenity:fuel'))assert.equal(financialIdentityStyle(n)?.brand,n);
 assert.equal(financialIdentityStyle('EishBank'),null);assert.equal(fictionalBrandStyle('EishBank'),null);assert.equal(fictionalBrandStyle('Cash Confusers Corner'),null);assert.equal(financialIdentityStyle('ABSA'),null);
});
test('actual draw dispatch uses diverse native paths and preserves full text; no Path2D returns false',()=>{
 const before=globalThis.Path2D,records=[];
 class P {constructor(d){this.d=d??'';}arc(x,y,r){this.d+='arc'+[x,y,r];}}
 globalThis.Path2D=P;
 try{
 for(const s of FINANCIAL_IDENTITIES){const calls=[],ctx=new Proxy({}, {get(o,k){
 if(k==='fillText')return(text,x,y,max)=>calls.push(['text',text,x,y,max,o.fillStyle]);if(k==='fill'||k==='stroke')return p=>calls.push([k,p?.d]);if(k==='fillRect')return(...a)=>calls.push([k,...a,o.fillStyle]);return o[k]??(()=>{});},set(o,k,v){o[k]=v;return true;}});
 assert(drawFictionalBrandSign(ctx,0,0,s.brand,s,256,48));assert.equal(norm(calls.filter(x=>x[0]==='text').map(x=>x[1]).join('')),norm(s.brand));records.push(JSON.stringify(calls));
 }
 assert.equal(new Set(records).size,28);
 delete globalThis.Path2D;assert.equal(drawFinancialIdentitySign({},0,0,'Tank You',financialIdentityStyle('Tank You'),256,48),false);
 }finally{if(before)globalThis.Path2D=before;else delete globalThis.Path2D;}
});
