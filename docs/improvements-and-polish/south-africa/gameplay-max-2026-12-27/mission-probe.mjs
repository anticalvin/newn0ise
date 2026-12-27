// Characterization of merge 0a55d1c1, not a release gate. Runs locally; no network, saves, player data, or game changes.
// From repository root, with regular project dependencies installed: node path/to/mission-probe.mjs
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]||'projects/templates/open-world');
const load=name=>import(pathToFileURL(resolve(root,name)).href);
const {Cases}=await load('cases.js'), {tale,perks}=await load('tales.js'), {tick}=await load('quests.js');
let html='',debits=0,credits=1000;
const w={talkcam:{shot(){}},a:{hap(){}},play:{close(){html='';}},shell:{open(markup){html=markup;},$:{talk:{classList:{add(){}}}}}};
const receipt=tale('receipt'), i=receipt.steps.findIndex(s=>s.ask?.some(a=>a.set==='guitar:fair')), step=receipt.steps[i];
const l={w,quest:{q:{tale:'receipt',steps:[...receipt.steps]},i,step,s:{at:{x:0,z:0}},facts:{}},daily:{get cash(){return credits;}},data:{cases:{}},pay(n){credits+=n;debits++;}};
const cases=new Cases(l), actor={id:'Bongani'}, buttons=()=>[...html.matchAll(/data-z="life:tale:([^"]+)"/g)].map(x=>x[1]), nextPage=()=>{while(buttons().includes('next')) cases.act('next');};
cases.talk(actor);nextPage();cases.act('say:1');
const afterPayment={cash:credits,buttons:buttons(),trust:cases.me.trust.Bongani};
assert.deepEqual(afterPayment,{cash:600,buttons:['done'],trust:4});
w.play.close();cases.talk(actor);nextPage();const reopened=buttons();
for(const action of reopened) cases.act(action);
const afterReopen={buttons:buttons(),canContinue:buttons().includes('done'),met:!!l.quest.s.met,charges:debits,wallet:credits,trust:cases.me.trust.Bongani};
assert.deepEqual(reopened,['say:0','say:1','say:2','say:3']);
assert.equal(afterReopen.canContinue,false);assert.equal(afterReopen.met,false);assert.equal(debits,1);
console.log('receipt-dialogue',JSON.stringify({afterPayment,reopened,afterReopen}));
const parcel=tale('parcel'), carrySteps=parcel.steps.filter(s=>s.do==='ride'||(s.do==='go'&&s.by==='car')), car={driving:true,vc:'hatch',speed:0,x:4,z:6};
const noGoods=carrySteps.map(s=>({step:s.text,result:tick(s,{t:0,at:{x:4,z:6}},{...car},1/60)}));
assert(noGoods.every(x=>x.result==='done'));assert.equal(noGoods.length,4);
console.log('empty-payday-car',JSON.stringify(noGoods));
const road=tale('road').steps.find(s=>s.do==='chase');
for(const hz of [30,60,120]){
 const state={}, world={sim:{actors:new Map()},graph:{byTile:new Map()}},chase=new Cases({w:world,quest:{q:{tale:'road'}}}), me={x:0,z:0};
 chase.dt=1/hz;let frames=0,result;
 do {chase.chase(road,state,me);result=tick(road,state,me,1/hz);frames++;} while(result!=='done'&&frames<1000);
 assert.deepEqual([frames,result,world.sim.actors.size],[601,'done',0]);console.log('empty-road-chase',JSON.stringify({hz,frames,seconds:+(frames/hz).toFixed(2),result,actors:world.sim.actors.size,quarry:!!chase.on.quarry}));
}
console.log('perks',JSON.stringify(perks({receipt:'guitar:fair',parcel:'parcel:more',table:'club:both'})));

const { Resale, racks, branch }=await load('resale.js'), { Goods }=await load('goods.js');
const rig=(days,done)=>{
  const goods=new Goods(); goods.d.clock=days*24;
  let wallet=10000;
  const gl={w:{walker:{x:0,z:0},shell:{open(){}},play:{close(){}}},data:{me:{},cases:{done}},haul:{nearCar(){return false;}},daily:{goods,get cash(){return wallet;},spend(n){if(wallet<n)return false;wallet-=n;return true;}},pay(n){wallet+=n;},save(){}};
  gl.cases=new Cases(gl);
  return { gl,r:new Resale(gl),get wallet(){return wallet;} };
};
const S={id:'r10_20',name:branch(.3),x:0,z:0,fit:0};
let observed;
for(let day=0;day<40&&!observed;day++){
 const test=rig(day,{receipt:'guitar:fair',parcel:'parcel:more'});
 for(const o of racks(S.id,day)){
  if(test.r.gives(o,S)<=o.price)continue;
  const itBefore=test.gl.daily.goods.items.length;test.r.open(S);test.r.act('buy:'+o.i);
  const bought=test.gl.daily.goods.items.at(-1);assert(bought&&test.gl.daily.goods.items.length===itBefore+1);
  const boughtAt=test.wallet;test.r.act('sell:'+bought.id);const soldAt=test.wallet;
  observed={day,def:o.def,cost:o.price,quote:test.r.gives(o,S),before:10000,afterBuy:boughtAt,afterSell:soldAt,net:soldAt-10000,itemsAfter:test.gl.daily.goods.items.length,remainingRacks:racks(S.id,day,test.r.log(S).got).filter(x=>!x.gone).length};
  assert(observed.net>0);assert.equal(observed.itemsAfter,0);break;
 }
}
assert(observed);console.log('same-counter-story-perks',JSON.stringify(observed));
