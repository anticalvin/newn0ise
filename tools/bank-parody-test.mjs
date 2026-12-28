import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const base=fileURLToPath(new URL('../projects/templates/open-world/',import.meta.url));
const load=f=>import(pathToFileURL(path.resolve(base,f)));
const [{EISH,BANKS,bankName,bankStyle,atmLabel,dub},{Bank,move,steps,hosts},{OverviewMap}] = await Promise.all([load('invented.js'),load('bank.js'),load('map.js')]);
const pairs=[
 ['FNB City','First National Bank ATM','First Naartjie Bank'],['Standard Bank City','STANDARD BANK ATM','Ordinary Bank'],['A.B.S.A.','ABSA branch','Oops Bank'],['Nedbank','Ned Bank ATM','Vetplant Bank'],['Capitec Bank','CAPITEC atm','Kleingeld Bank'],['African Bank','African Bank ATM','Stoep Savings'],['Boland Bank','Boland Bank ATM','Boland-ish Savings'],['TymeBank','Tyme Bank','TeaTime Bank']
];
for(const [a,b,n] of pairs){assert.equal(bankName(a),n);assert.equal(bankName(b),n);assert.equal(dub('amenity:bank',a).n,n);assert.equal(dub('amenity:atm',b).n,n);}
for(const k of ['amenity:bank','amenity:atm','amenity:bureau_de_change'])for(const n of ['',null,'An unknown brand','<img unknown>','Cash Confusers Corner'])assert.deepEqual(dub(k,n),{k,n:EISH});
for(const n of BANKS){assert.equal(bankName(n),n);assert.deepEqual(dub('amenity:bank',n),{k:'amenity:bank',n});assert.match(bankStyle(n).bg,/^#[a-f0-9]{6}$/);}
assert.equal(new Set(BANKS.map(n=>JSON.stringify(bankStyle(n)))).size,BANKS.length);
assert.deepEqual(dub('shop:supermarket','Example Store'),{k:'shop:supermarket',n:'Example Store'});
assert.equal(dub('shop:pawnbroker','Example Shop').k,'shop:second_hand');
console.log('PASS: bank aliases, financial-kind priority, unnamed fallback, idempotency, 17 distinct original palettes; nonbank behavior preserved');
let total=0;
for(const city of ['capetown','johannesburg','durban']){
 const root=fileURLToPath(new URL('../data/world/za/'+city+'/', import.meta.url)), files=fs.readdirSync(root).filter(n=>/^t_.*json$/.test(n));let count=0;
 for(const file of files)for(const p of JSON.parse(fs.readFileSync(path.join(root,file))).pois||[]){
  if(!/^amenity:(bank|atm|bureau_de_change)$/.test(p.k))continue;
  const q={...p,...dub(p.k,p.n||'')};assert.equal(q.id,p.id);assert.equal(q.x,p.x);assert.equal(q.z,p.z);assert.equal(q.k,p.k);assert(BANKS.includes(q.n));assert.deepEqual(dub(q.k,q.n),{k:q.k,n:q.n}); if(p.k!=='amenity:bureau_de_change')assert(hosts(q)); count++;
 }
 total+=count;console.log('PASS: sparse fixture mapped '+city+' tiles='+files.length+' financial labels='+count);
}
assert(total>0);
assert.equal(atmLabel('amenity:atm','FNB ATM'),'EishBank at First Naartjie Bank');
assert.equal(atmLabel('amenity:bank',''),'EishBank cash machine');
assert.equal(atmLabel('amenity:bank','EishBank'),'EishBank cash machine');
assert.equal(atmLabel('shop:supermarket','Example Shop'),'EishBank at Example Shop');
const atmA={id:17,k:'amenity:bank',n:bankName('FNB'),x:0,z:0,yaw:0,wall:true};
const atmB={id:23,k:'amenity:atm',n:bankName('Capitec Bank'),x:9,z:0,yaw:0,wall:false};
const rec={credits:250,bank:0,slip:0};let html='',saving=true,saves=0,nav=null,closed=0;
const world={walker:{x:0,z:1},focus(){return this.walker;},tiles:new Map([['a',{atms:[atmA,atmB]}]]),tileAt(){return this.tiles.get('a')},play:{record:rec,close:()=>closed++,save:()=>{saves++;return saving;}},shell:{$:{talk:{querySelector:()=>null}},open:s=>html=s,moved:()=>{}},a:{hap:()=>{}},frame:{toLatLon:(x,z)=>({lat:x,lon:z})},say:()=>{}};
const bank=Object.create(Bank.prototype);Object.assign(bank,{w:world,l:{daily:{get cash(){return rec.credits}},setNav:p=>nav=p},put:'in',n:100});
assert.equal(bank.aim().text,'Use EishBank at First Naartjie Bank');
bank.open(atmA);assert.match(html,/First Naartjie Bank partner branch/);assert.match(html,/EishBank/);
const id=bank.n;bank.act('in:100:'+id);
assert.deepEqual([rec.credits,rec.bank,rec.slip],[150,100,id]);assert.equal(saves,1);
bank.act('in:100:'+id);assert.equal(saves,1);
world.walker.x=9;bank.open(atmB);assert.match(html,/Kleingeld Bank partner branch/);assert.match(html,/R 100/);
bank.act('put:out');const outId=bank.n;bank.act('out:40:'+outId);assert.deepEqual([rec.credits,rec.bank,rec.slip],[190,60,outId]);
saving=false;bank.act('out:20:'+bank.n);assert.deepEqual([rec.credits,rec.bank,rec.slip],[190,60,outId]);assert.match(html,/Nothing was moved/);
bank.way();assert.equal(nav.n,'EishBank at Kleingeld Bank');
const overview=Object.create(OverviewMap.prototype);overview.a={geo:{...world,active:true,life:{bank,stalls:{all:()=>[]}}}};
const pins=overview.stalls();assert.equal(pins.length,2);assert.deepEqual(pins.map(p=>p.n),['EishBank at First Naartjie Bank','EishBank at Kleingeld Bank']);assert(pins.every(p=>p.t==='money'));
console.log('PASS: actual Bank.aim/open/act/way and OverviewMap.stalls use one account across partner branches; deposit, replay, withdrawal, rollback and labels');
const r={credits:250};assert(move(r,100,1).ok);assert(!move(r,100,1).ok);assert(move(r,-40,2).ok);assert.deepEqual([r.credits,r.bank],[190,60]);for(const n of [0,191,-61,1.5,NaN,Infinity,'20',undefined])assert(!move(r,n,3).ok);assert.deepEqual(steps(15),[15]);
console.log('PASS: existing transaction bounds and step utility');
const {Places}=await load('places.js');
const {fictionalBrandStyle}=await load('fictional-brand-style.js');
const signDraws=[];
globalThis.document={createElement:tag=>({width:1,height:1,getContext:()=>new Proxy({},{
 get(target,key){if(key==='measureText')return s=>({width:s.length*12});if(key==='createLinearGradient')return ()=>({addColorStop(){}});if(key==='fillText')return s=>signDraws.push({text:s,fg:target.fillStyle});return target[key]??(()=>{});},
 set(t,k,v){t[k]=v;return true;}
})})};
for(const n of ['Standard Bank Branch','']){
 const p={id:101,k:'amenity:bank',n,x:100,z:170};
 const tile={ox:0,oz:0,data:{pois:[p],buildings:[{id:55,k:'commercial',h:6,p:[0,100,200,100,200,260,0,260]}],roads:[{id:10,c:'residential',p:[-500,0,500,0]}],ends:[]}};
 const g=new Places().build(tile,()=>0,(x,z)=>({x,z:0,yaw:Math.PI/2}),()=>true,()=>true);
 assert(g);assert.equal(tile.doors[0].id,p.id);assert.equal(tile.doors[0].n,bankName(n));assert.equal(tile.atms[0].id,p.id);assert.equal(tile.atms[0].k,p.k);assert.equal(tile.atms[0].n,bankName(n));assert(signDraws.some(s=>s.text===bankName(n)&&s.fg===(fictionalBrandStyle(bankName(n))?.fg||bankStyle(n).fg)));
}
console.log('PASS: actual native Places generator receives raw/unnamed fixture, builds canonical original bank signs, preserves door/host id and creates EishBank ATM');
const lumi=hex=>{const rgb=hex.match(/[\da-f]{2}/gi).map(v=>parseInt(v,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
const ratios=BANKS.map(n=>{const {fg,bg}=bankStyle(n);return (Math.max(lumi(fg),lumi(bg))+.05)/(Math.min(lumi(fg),lumi(bg))+.05);});
assert(Math.min(...ratios)>4.5);console.log('PASS: original text-only palettes minimum foreground/background contrast '+Math.min(...ratios).toFixed(2)+':1');
const {BUSINESS_ALIASES,displayBusinessName}=await load('business-names.js');
const {CHAIN,BRANCH}=await load('cash-confusers-brand.js');
const hash=n=>{let h=7;for(const c of String(n||'').toLowerCase())h=(h*31+c.charCodeAt(0))>>>0;return h;};
let aliases=0,conversions=0;
for(const [display,names,kinds] of BUSINESS_ALIASES)for(const n of names)for(const k of kinds){
 const v=dub(k,n);assert.deepEqual(dub(v.k,v.n),v,JSON.stringify({k,n,v}));
 const h=hash(n),eligible=/^shop:(electronics|mobile_phone|houseware|variety_store|furniture|video)$/.test(k) && (h>>>4)%5===0;
 if(eligible){assert.deepEqual(v,{k:'shop:second_hand',n:CHAIN+' '+BRANCH[(h>>>7)%BRANCH.length]});conversions++;}
 else assert.deepEqual(v,{k,n:display});
 aliases++;
}
for(const raw of ['Cash Converters','Cash Crusaders','cash-converters','Cash Confusers Corner']){
 const v=dub('shop:second_hand',raw);assert.equal(v.k,'shop:second_hand');assert(v.n.startsWith(CHAIN));assert.deepEqual(dub(v.k,v.n),v);
}
for(const raw of ['Cash Converters','Cash Crusaders']){
 const h=hash(raw);assert.deepEqual(dub('shop:electronics',raw),{k:'shop:second_hand',n:CHAIN+' '+BRANCH[(h>>>7)%BRANCH.length]});
}
assert.deepEqual(dub('amenity:bank','Cash Converters'),{k:'amenity:bank',n:EISH});
assert.deepEqual(dub('amenity:fuel','Engen'),{k:'amenity:fuel',n:'Tank You'});
assert.deepEqual(dub('highway:residential','Engen'),{k:'highway:residential',n:'Engen'});
let roundTrips=0;
for(const city of ['capetown','johannesburg','durban']){
 const root=fileURLToPath(new URL('../data/world/za/'+city+'/',import.meta.url));
 for(const f of fs.readdirSync(root).filter(n=>/^t_.*json$/.test(n)))for(const p of JSON.parse(fs.readFileSync(path.join(root,f))).pois||[]){
  const a=dub(p.k,p.n||'');assert.deepEqual(dub(a.k,a.n),a);roundTrips++;
 }
}
console.log('PASS: unified bank-first, Cash branch hash and generic category alias precedence; '+aliases+' alias/category cases, '+conversions+' preserved seeded resale conversions and '+roundTrips+' actual sparse POI round trips');
