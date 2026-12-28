// Real scene/interaction/ledger R&D for lawful recycling and service role identity.
// node probe.mjs /repo
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'.'),folder='projects/templates/open-world/',base=path.join(root,folder);
const {SCENES}=await import(pathToFileURL(path.join(base,'scenes.js')));
const {Errands}=await import(pathToFileURL(path.join(base,'errands.js')));
const {Goods,GOODS}=await import(pathToFileURL(path.join(base,'goods.js')));
const imports=new Map();
function collect(name){if(imports.has(name))return;const p=path.join(root,name),b=fs.readFileSync(p),source=b.toString();imports.set(name,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'));for(const m of source.matchAll(/(?:\bfrom\s*|\bimport\s*)(?:['"])(\.[^'"]+)(?:['"])/g)){const n=path.normalize(path.join(path.dirname(name),m[1]));if(n.endsWith('.js')||n.endsWith('.mjs'))collect(n)}}
for(const f of ['scenes.js','errands.js','goods.js'])collect(folder+f);
function fixture(name,seed=1,t=12,near=true,fill=false){
 const q=SCENES[name];assert(q,name);const s={q,s:{seed},x:100,z:200,y:0,yaw:0},goods=new Goods({clock:24});
 const ledger={cash:500,saves:0,talks:[],say:[],closed:0};
 const l={haul:{nearCar:()=>near},pay(v){ledger.cash+=v},save(){ledger.saves++},event:null};
 const w={walker:{x:100,y:0,z:200},a:{env:{p:{time:t}}},stage:{near:()=>s},shell:{place:()=> 'synthetic',talk(...v){ledger.talks.push(v)}},say(...v){ledger.say.push(v)},play:{close(){ledger.closed++}}};
 l.w=w;const e=new Errands({l,w,goods,me:{}});
 if(fill){for(const def of ['camera','ring','novel','bottle'])assert(goods.add(def,{by:'bought'}));assert(goods.add('speaker',{by:'bought',at:'car'}));assert(goods.add('Cold drink',{by:'bought'}));}
 const aim=e.aim();if(aim)e.use(aim);
 return {q,s,goods,w,l,e,ledger,aim};
}
const vendors=[];
for(const name of ['buyback','trolleyman','paperround','scrapbuyer','scrap']){
 for(const near of [true,false]){
  const F=fixture(name,1,12,near,true),before=structuredClone(F.goods.items);
  assert.equal(F.aim.text,'Talk scrap');assert.equal(F.ledger.talks[0][0],'Scrap dealer');assert.equal(F.ledger.talks[0][1],'No questions');
  const menu=F.ledger.talks[0][3];assert(menu.some(x=>x[0]==='life:spot:sell'));
  F.e.act('sell');const after=structuredClone(F.goods.items);
  const sold=before.filter(x=>!after.some(y=>y.id===x.id)).map(({def,at,by})=>({def,at,by}));
  assert.deepEqual(sold.map(x=>x.def),near?['camera','ring','novel','bottle','speaker']:['camera','ring','novel','bottle']);
  assert(after.some(x=>x.def==='Cold drink'));vendors.push({name,near,action:F.q.do,menu,seed:1,sold,remaining:after.map(x=>x.def),cash:F.ledger.cash-500,saves:F.ledger.saves});
 }
}
const recycling={name:'recycling',seeds:128,empty:0,givesCash:0,itemIds:{},secondAvailable:0};
for(let seed=1;seed<=recycling.seeds;seed++){
 const F=fixture('recycling',seed);assert.equal(F.aim.text,'Search it');
 if(F.goods.items.length)for(const it of F.goods.items)recycling.itemIds[it.def]=(recycling.itemIds[it.def]||0)+1;
 else if(F.ledger.cash>500)recycling.givesCash++;else recycling.empty++;
 if(F.e.aim())recycling.secondAvailable++;
}
assert.equal(recycling.secondAvailable,0);assert(recycling.givesCash>0);assert(Object.keys(recycling.itemIds).includes('phone'));
const control=fixture('buyback',1,19,true,true);assert.equal(control.aim,null);
console.log(JSON.stringify({sources:Object.fromEntries([...imports].sort()),scope:'Native SCENES, Errands.aim/use/act, Goods; synthetic spots, instrumented shell, payment and save; not actual geographic placement or runtime rendering.',vendors,recycling,afterHours:{aim:control.aim,hour:19}},null,2));
