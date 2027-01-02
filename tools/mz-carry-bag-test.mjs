import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {Goods,BAG,MORE} from '../projects/templates/open-world/goods.js';
import {withCarryBag,bagSummary,CarryBagVisual,bagMesh} from '../projects/templates/open-world/carry-bag.js';
import {Belongings} from '../projects/templates/open-world/belongings.js';
test('body-fitting accessory injection preserves authored look and cap; no duplicate',()=>{
 const look={base:'female',stature:164,extras:[{id:'watch',color:'#abcabc'}]};const x=withCarryBag(look);assert.equal(look.extras.length,1);assert.equal(x.extras.length,2);assert.equal(x.extras[1].id,'crossbody');assert.deepEqual(withCarryBag(x),x);const existing={extras:[{id:'backpack',color:'#122333'}]};assert.deepEqual(withCarryBag(existing),existing);const full={extras:Array.from({length:14},(_,i)=>({id:'watch',size:i}))};assert.deepEqual(withCarryBag(full),full);
});
test('single saved bag ledger: capacity upgrades and scope/toggle never duplicate items; full pickup feedback',()=>{
 const me={goods:{bags:1}},w={a:{},shell:{paused:false,place:()=>''},home:{small:false},say(t){this.spoken=t;}},l={w,data:{me},haul:{nearCar:()=>false},save(){this.saved=structuredClone(me);}},d={w,l,cash:10000};const o=new Belongings(d),g=o.g;
 const a=g.add('novel',{at:'bag'}),b=g.add('radio',{at:'home'});assert.equal(g.size,BAG+MORE);assert.equal(bagSummary(g).used,1);
 o.act('bagview');assert.match(o.page(),/Shoulder bag/);assert.match(o.page(),new RegExp('own:pick:'+a.id));assert.doesNotMatch(o.page(),new RegExp('own:pick:'+b.id));
 o.act('move:bag:'+b.id);assert.equal(g.get(b.id).at,'bag');assert.equal(g.items.length,2);assert.match(o.page(),new RegExp('own:pick:'+b.id));o.act('bagvisual');assert.equal(g.size,BAG+MORE);assert.deepEqual(bagSummary(g),{used:2,size:BAG+MORE,free:BAG+MORE-2,visible:false,upgrades:1});
 const restored=new Goods(structuredClone(l.saved.goods));assert.deepEqual(restored.items,g.items);assert.equal(bagSummary(restored).visible,false);
 while(g.room>0)g.add('coin');o.take({id:'new-find',def:'coin',cond:2});assert.match(w.spoken,new RegExp((BAG+MORE)+' of '+(BAG+MORE)));assert.equal(g.d.took['new-find'],undefined);assert.equal(g.items.length,BAG+MORE);o.dispose();
});
test('basic chest carried mesh follows chest, fitted model replaces it, visual preference and leave do not modify authored accessory',()=>{
 const chest=new THREE.Group(),ch={chest},world={a:{character:ch}},v=new CarryBagVisual(world),g=new Goods({});v.sync(g);assert.equal(chest.children.length,1);assert.equal(chest.children[0].visible,false);assert.equal(chest.children[0].name,'mz-carried-bag');assert.ok(chest.children[0].children[0].geometry.attributes.position.count>50);
 v.sync(g);assert.equal(chest.children.length,1);g.d.showCarryBag=false;v.sync(g);assert.equal(chest.children[0].visible,false);
 const model=new THREE.Group(),native=new THREE.Mesh();native.name='Extra.crossbody.0';native.userData.mzCarryInjected=true;model.add(native);const unrelated=new THREE.Mesh();unrelated.name='Extra.watch.0';model.add(unrelated);ch.model={group:model};v.sync(g);assert.equal(chest.children.length,0);assert.ok(bagMesh(native));assert.equal(native.visible,false);assert.equal(unrelated.visible,true);g.d.showCarryBag=true;g.add('coin');v.sync(g);assert.equal(native.visible,true);v.sync(g,2.3);assert.equal(native.visible,false);v.dispose();assert.equal(native.visible,false);assert.equal(world.a.myCarryBag,undefined);
 const v2=new CarryBagVisual(world),existing=new THREE.Mesh();existing.name='Extra.backpack.0';ch.model={group:new THREE.Group()};ch.model.group.add(existing);g.d.showCarryBag=false;v2.sync(g);assert.equal(existing.visible,false);v2.dispose();assert.equal(existing.visible,true);
});

test('duffel is a persisted cosmetic alternative, no duplicate capacity or inventory; native selection is exclusive',()=>{
 const g=new Goods({bags:1});g.d.carryBagStyle='crossbody';g.add('novel');const chest=new THREE.Group(),ch={chest},w={a:{character:ch}},v=new CarryBagVisual(w);v.sync(g);
 let count=chest.children[0].children[0].geometry.attributes.position.count;g.d.carryBagStyle='duffel';v.sync(g);assert.equal(chest.children.length,1);assert.equal(chest.children[0].children[0].name,'worn duffel');assert(chest.children[0].children[0].geometry.attributes.position.count>count);
 const look={extras:[{id:'watch'}]},both=withCarryBag(look,true);assert.deepEqual(both.extras.map(e=>e.id),['watch','crossbody','duffel']);assert.equal(look.extras.length,1);
 const model=new THREE.Group();for(const id of ['crossbody','duffel']){let m=new THREE.Mesh();m.name='Extra.'+id+'.0';m.userData.mzCarryInjected=true;model.add(m);}ch.model={group:model};g.add('coin');v.sync(g);assert.deepEqual(model.children.map(m=>m.visible),[false,true]);g.d.carryBagStyle='crossbody';v.sync(g);assert.deepEqual(model.children.map(m=>m.visible),[true,false]);g.d.carryBagStyle='duffel';const restored=new Goods(JSON.parse(JSON.stringify(g.d)));assert.equal(restored.d.carryBagStyle,'duffel');assert.equal(restored.items.length,2);assert.equal(restored.size,BAG+MORE);v.dispose();
});

test('saved bags remain hidden by default; only actual new packing, not removal or replay, briefly shows the preferred duffel',()=>{const g=new Goods({});const item=g.add('novel');const chest=new THREE.Group(),v=new CarryBagVisual({a:{character:{chest}}});v.sync(g);assert.equal(v.proxy.visible,false);assert.equal(v.proxy.children[0].name,'worn duffel');const next=g.add('coin');v.sync(g);assert.equal(v.proxy.visible,true);v.sync(g,2.21);assert.equal(v.proxy.visible,false);g.drop(next.id);v.sync(g);assert.equal(v.proxy.visible,false);g.add('Cold drink');v.sync(g);assert.equal(v.proxy.visible,true);v.sync(g,3);g.add('Cold drink');v.sync(g);assert.equal(v.proxy.visible,true);v.sync(g,3);const copy=new Goods(structuredClone(g.d));v.sync(copy);assert.equal(v.proxy.visible,false);assert.ok(g.get(item.id));v.dispose();});
