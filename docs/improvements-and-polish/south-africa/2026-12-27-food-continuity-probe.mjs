// Source-method diagnostic only. Run from a checkout root:
// node docs/improvements-and-polish/south-africa/2026-12-27-food-continuity-probe.mjs
// Or pass an extracted directory containing daily.js, goods.js, daily-rules.js.
// No rendering, browser, network, production storage or gameplay mutation.
import fs from 'node:fs';
import path from 'node:path';
const dir = process.argv[2] || 'projects/templates/open-world';
const read = name => fs.readFileSync(path.join(dir,name),'utf8');
const strip = s => s.replace(/^import .*;\r?$/gm,'').replace(/^export /gm,'');
const rules = new Function(strip(read('daily-rules.js')) + '\nreturn { FOOD, menu };')();
const {FOOD,menu} = rules;
const {Goods} = new Function('FOOD','h1',strip(read('goods.js'))+'\nreturn { Goods };')(FOOD,()=>.5);
const src=read('daily.js');
const get = name => {
 const lines=src.split('\n');
 const i=lines.findIndex(s=>s.startsWith('  '+name+'(')||s.startsWith('  get '+name+'('));
 if(i<0)throw Error('Missing actual method '+name);
 if(lines[i].trimEnd().endsWith('}'))return lines[i];
 const j=lines.findIndex((s,k)=>k>i&&s==='  }');if(j<0)throw Error(name);
 return lines.slice(i,j+1).join('\n');
};
class Group {constructor(){this.rotation={};} add(){} removeFromParent(){} traverse(){}}
const Daily = new Function('FOOD','menu','foodMesh','THREE', 'return class DailyProbe {'+
 ['cash','spend','give','fits','hold','bites','away','menuAt','take'].map(get).join('\n')+'}')(FOOD,menu,()=>({userData:{bits:[]}}),{Group});
function make(full=false,province='WC'){
 const d=new Daily();d.goods=new Goods();if(full)while(d.goods.room>0)d.goods.add('phone',{by:'bought'});
 d.me={};d.tables={};d.prov=()=>province;
 d.w={driving:false,home:null,play:{record:{credits:200}},shell:{note:n=>d.lastNote=n,menu:(n,r,l,c,got)=>{d.rendered={n,r,l,c,got};}},brawl:{holster(){}}};
 d.l={group:{add(){}},pay:n=>d.w.play.record.credits+=n,save:()=>d.saved=JSON.parse(JSON.stringify(d.goods.d))};
 d.menuAt('Fictional Food Stall','amenity:fast_food','Food');return d;
}
const full=make(true), quoted=full.rendered.l[0];
full.take(0);
const fullAfterBuy={quoted,debit:200-full.cash,room:full.goods.room,held:full.held?.name,handRecords:full.goods.in('hand').length,persistedHand:full.saved.items.filter(i=>i.at==='hand').length,foodRecords:full.goods.food().length};
full.away(true);
const fullAfterStow={awayFromHome:!full.w.home,bagFood:full.goods.food().length,fridge:full.goods.food('fridge').map(i=>i.def),held:full.held};
const control=make(false);control.take(0);const controlBuy={debit:200-control.cash,held:control.held.name,handRecords:control.goods.in('hand').length,persistedHand:control.saved.items.filter(i=>i.at==='hand').length};
const stale=make(false);const original=stale.rendered.l[0];stale.prov=()=> 'GP';stale.take(0);const staleMenu={original,received:stale.held.name,debit:200-stale.cash};
const second=make(false);second.take(0);const previousId=second.goods.in('hand')[0].id;second.held.left=2;second.away(true);const stowedId=second.goods.food()[0].id;second.hold(quoted[0]);const reheldId=second.goods.in('hand')[0].id;
console.log(JSON.stringify({fullAfterBuy,fullAfterStow,controlBuy,staleMenu,moveIdentity:{previousId,stowedId,reheldId,remaining:second.held.left}},null,2));
