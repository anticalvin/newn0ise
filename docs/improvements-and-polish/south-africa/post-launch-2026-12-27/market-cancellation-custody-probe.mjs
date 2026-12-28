import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {resolve,relative} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'),rel='projects/templates/open-world/',imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))imported.add(p);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href);
const {Goods,BAG,bootOf}=await imp(rel+'goods.js'),{Belongings}=await imp(rel+'belongings.js');
const rows=[];
for(const route of ['phone','things']) for(const [scenario,at,conflict,expected] of [
 ['bag-empty-space','bag',null,'bag'],['home','home',null,'home'],['boot-space','car',null,'home'],['shelf-free','shelf:3',null,'home'],
 ['bag-filled-during-listing','bag','bag','home'],['boot-filled-during-listing','car','car','home'],['shelf-refilled-during-listing','shelf:3','shelf','home']]){
 const life={data:{me:{goods:{clock:2,items:[],list:[],n:1}}},save(){this.saved=structuredClone(this.data)},w:{say(t){life.messages.push(t)},shell:{paused:false}}};life.messages=[];
 const b=Object.create(Belongings.prototype);Object.assign(b,{l:life,w:life.w});
 const g=b.g;g.car=()=>bootOf('sedan');
 const it=g.add('radio',{at,by:'bought',cond:3,place:'Fictional repair market'});
 const id=it.id,initial=structuredClone(it);
 const phone=b.phone();assert.ok(phone.sellable().some(x=>x.id===id));
 if(route==='phone')phone.list(id,.3);else {b.price=500;b.act('sell:'+id);}
 const listing=g.active()[0];assert.ok(listing);assert.equal(g.get(id).at,'market');
 if(conflict==='bag')for(let i=0;i<BAG;i++)assert.ok(g.add('clock',{by:'bought'}));
 if(conflict==='car')for(let i=0;i<bootOf('sedan');i++)assert.ok(g.add('clock',{at:'car',by:'bought'}));
 if(conflict==='shelf')assert.ok(g.add('clock',{at:'shelf:3',by:'bought'}));
 life.save();
 // actual Goods constructor restores the serialized active reservation, no user storage.
 const reopened=Object.create(Belongings.prototype);const resumed={...life,data:structuredClone(life.saved),messages:[]};resumed.w={shell:{paused:false},say(t){resumed.messages.push(t)}};Object.assign(reopened,{l:resumed,w:resumed.w});const q=reopened.g;q.car=()=>bootOf('sedan');
 assert.equal(q.get(id).at,'market');const listedFrom=q.active()[0].from;assert.equal(listedFrom,at==='bag'?'bag':'home');const during={item:structuredClone(q.get(id)),listedFrom,room:q.room,bootLoad:q.load,shelf3:q.in('shelf:3').map(x=>x.id)};
 let reply;
 if(route==='phone')reply=reopened.phone().cancel(listing.id);else {reopened.act('cancel:'+listing.id);reply=resumed.messages.at(-1);}
 const after=structuredClone(q.get(id));assert.equal(after.at,expected);assert.equal(q.items.filter(x=>x.id===id).length,1);assert.equal(after.id,initial.id);assert.equal(after.by,initial.by);assert.equal(after.cond,initial.cond);assert.equal(after.place,initial.place);
 assert.equal(q.active().length,0);assert.equal(q.tick(96).length,0);assert.equal(q.cancel(listing.id),null);
 const stored=resumed.saved.data?.me||resumed.saved.me;assert.equal(stored.goods.items.find(x=>x.id===id).at,expected);
 rows.push({route,scenario,initial,during,after,reply,savedAt:stored.goods.items.find(x=>x.id===id).at,repeatCancelled:false,lateSales:0});
}
const blob=p=>{const b=readFileSync(resolve(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
console.log(JSON.stringify({scope:'native Goods and Belongings phone/Things listing/cancel callbacks, synthetic local plain save snapshots, no browser/real account/world placement. Instrumented save/UI only.',rows,source:[...imported].sort().map(path=>({path,blob:blob(path)}))},null,2));
