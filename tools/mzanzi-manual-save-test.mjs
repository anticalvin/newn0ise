import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.document={baseURI:'http://localhost/'};
const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
const {Shell}=await import('../projects/templates/open-world/shell.js');
const {Life}=await import('../projects/templates/open-world/life.js');
const {StreetPlay}=await import('../projects/templates/open-world/streetplay.js');
const {Storage}=await import('../projects/templates/open-world/data.js');
const {GameSave}=await import('../src/core/gamesave.js');
const {geoPad}=await import('../src/core/geo-pad.mjs');
const {PROFILE,localWorldURL}=await import('../ui/mzanzi-state.js');
const WKEY='n0ise.world.save.v1', DKEY='n0ise.za.dispatch.v1', LKEY='n0ise.za.life.v1', GKEY='n0.save.default';
class Mem{
 constructor(){this.m=new Map();this.writes=[];this.fail=null;this.read=null;}
 getItem(k){this.read?.(k);return this.m.get(k)??null;}
 setItem(k,v){if(this.fail?.(k,v))throw new Error('QuotaExceeded');this.writes.push([k,v]);this.m.set(k,String(v));}
 removeItem(k){this.writes.push([k,null]);this.m.delete(k);}
}
function fixture(mode='story'){
 const store=globalThis.localStorage=new Mem(),session=globalThis.sessionStorage=new Mem();
 globalThis.location={search:'?start=world&mzanzi=1&resume=1'};session.setItem(PROFILE,JSON.stringify({mode,city:'cape-town',kind:'male',name:'Jules'}));
 const fake=(k,v)=>store.m.set(k,JSON.stringify(v));
 fake(WKEY,{v:1,region:'durban',actors:{durban:[{id:'kept-durban'}]}});fake(DKEY,{credits:100,completed:1,best:{}});fake(LKEY,{done:{old:1},towns:{},cities:{},me:{},cases:{}});
 fake(GKEY,{v:1,wallet:123,phone:{brightness:.6}});fake('n0.mzanzi.custom.v1',{fake:true});fake('n0.core.character',{unrelated:'never change'});fake('n0.save.slot:other',{v:1,wallet:456});
 const before=new Map(store.m),app={session:{has:()=>true},env:{p:{time:17.5}},ui:{toast(){},modalOpen:()=>false},input:{keys:new Set()},map:{el:{classList:{contains:()=>false}}},phone:{open:false},entities:{get:()=>({state:{removed:['tv-01']}})}};
 const g=app.save=new GameSave(app);g.set('phone.brightness',.8);
 const world=Object.assign(Object.create(GeoWorld.prototype),{ready:true,loading:false,mode:'play',god:false,profile:null,regionKey:'capetown',region:{name:'Cape Town'},a:app,tour:{},home:null,latLon:()=>({lat:-33.94,lon:18.43}),walker:{yaw:.9},car:{x:22,z:27,y:5,yaw:1,hue:.2,clsId:'coupe',style:{tint:5},bodyMat:{color:{getHex:()=>0xf000ff}}},driving:false,sim:{serialize:()=>[{id:'new-cape'}]},edits:[{id:'edit-1'}],broken:{window:true},storeStates:{older:{cash:0}},storeActive:true,store:{id:'current'},brawl:{held:true,arsenal:{snapshot:()=>({ammo:{pistol:4}})}}});
 const play=world.play=Object.assign(Object.create(StreetPlay.prototype),{w:world,record:{credits:420,bank:70,completed:4,best:{race:45}},panel:null,close(){this.panel=null;}});
 const life=world.life=Object.assign(Object.create(Life.prototype),{rides:{prev:null},data:{done:{old:1,new:1},towns:{x:1},cities:{},me:{goods:{items:[{id:2,def:'phone',at:'bag'}]}},cases:{case:1}}});
 return {store,session,before,world,play,life,g};
}
const snapshot=store=>new Map(store.m);
test('manual save writes actual existing world, dispatch, life and dirty default GameSave; legacy reads reopen them without touching character or other slots',()=>{
 for(const mode of ['story','roam']){
  const {store,before,world,play,life,g}=fixture(mode);world.windowNight={seed:7};
  const r=world.manualSave();assert.equal(r.ok,true,r.msg);assert.match(r.msg,/Resume.*home/);
  const d=Storage.load();assert.equal(d.v,1);assert.equal(d.region,'capetown');assert.equal(d.lat,-33.94);assert.equal(d.time,17.5);assert.equal(d.windowNight,7);assert.deepEqual(d.actors.durban,[{id:'kept-durban'}]);assert.deepEqual(d.actors.capetown,[{id:'new-cape'}]);assert.deepEqual(d.storeStates.current,{removed:['tv-01']});assert.deepEqual(d.storeStates.older,{cash:0});assert.equal(d.car.x,22);
  const restored=Object.create(Life.prototype);restored.load();assert.deepEqual(restored.data,life.data);
  const recovered=Object.assign(Object.create(StreetPlay.prototype),{w:{brawl:{arsenal:{restore:d=>recovered.inventory=d,has:()=>true,equip(){}}}},el:{}});
  recovered.enter();assert.equal(recovered.record.credits,420);assert.equal(recovered.record.bank,70);assert.equal(recovered.record.completed,4);assert.deepEqual(recovered.inventory,{ammo:{pistol:4}});
  const phone=new GameSave(world.a);assert.equal(phone.get('phone.brightness'),.8);assert.equal(g.dirty,false);
  for(const k of ['n0.mzanzi.custom.v1','n0.core.character','n0.save.slot:other'])assert.equal(store.getItem(k),before.get(k));
  assert.deepEqual(store.writes.map(w=>w[0]).sort(),[DKEY,LKEY,WKEY,GKEY].sort());
  assert.match(localWorldURL({mode,city:'cape-town',kind:'male',name:'Jules'},{resume:true}),/start=world.*resume=1/);
  assert.ok(!localWorldURL({mode,city:'cape-town',kind:'male',name:'Jules'},{resume:true}).includes('lat='));
 }
});
test('a quota failure at each write restores previous data and keeps Core dirty for retry',()=>{
 for(const fail of [DKEY,LKEY,WKEY,GKEY]){
  const {store,before,world,g}=fixture();
  store.fail=(k,v)=>k===fail&&v!==before.get(k);
  const r=world.manualSave();assert.equal(r.ok,false);assert.equal(r.partial,false);assert.match(r.msg,/Previous progress was kept/);assert.deepEqual(snapshot(store),before);assert.equal(g.dirty,true);
  store.fail=null;assert.equal(world.manualSave().ok,true);
 }
});
test('failed verification, concurrent other-tab write and failed rollback never claim success',()=>{
 const a=fixture();const other=JSON.stringify({v:1,region:'other-tab'});
 a.store.read=k=>{if(k===WKEY&&a.store.writes.length===2)a.store.m.set(WKEY,other);};
 const r=a.world.manualSave();assert.equal(r.ok,false);assert.equal(a.store.getItem(WKEY),other);assert.equal(a.store.getItem(DKEY),a.before.get(DKEY));assert.equal(a.store.getItem(LKEY),a.before.get(LKEY));
 const b=fixture();b.store.fail=(k,v)=>k===WKEY || (k===LKEY&&v===b.before.get(LKEY));
 const p=b.world.manualSave();assert.equal(p.ok,false);assert.equal(p.partial,true);assert.match(p.msg,/Some progress may have been written/);
});
test('unserializable / missing / inactive / Online / authoring states make no writes',()=>{
 for(const scenario of ['cycle','record','inactive','loading','not-ready','edit','god','profile','online']){
  const {world,store,before}=fixture(scenario==='online'?'online':'story');
  if(scenario==='cycle')world.life.data.me.circular=world.life.data;
  if(scenario==='record')world.play.record=null;
  if(scenario==='inactive')world.a.session.has=()=>false;
  if(scenario==='loading')world.loading=true;
  if(scenario==='not-ready')world.ready=false;
  if(scenario==='edit')world.mode='edit';
  if(scenario==='god')world.god={};
  if(scenario==='profile')world.profile={name:'Leviathan'};
  const r=world.manualSave();assert.equal(r.ok,false,scenario);assert.equal(store.writes.length,0,scenario);assert.deepEqual(snapshot(store),before);
 }
});
test('temporary ride uses owned vehicle snapshot and does not overwrite independent Core slots',()=>{
 const {world,store,before}=fixture();world.life.rides.prev={x:101,z:102,y:3,yaw:0,hue:.2,cargoId:'11111111-1111-4111-8111-111111111111'};world.a.save.use('slot:other'); // same API, intentionally dirty current other slot afterwards.
 world.a.save.set('wallet',999);const other=store.getItem('n0.save.slot:other');store.writes=[];
 assert.equal(world.manualSave().ok,true);
 assert.deepEqual(Storage.load().car,{x:101,z:102,y:3,yaw:0,hue:.2,cargoId:'11111111-1111-4111-8111-111111111111',driving:false});assert.equal(store.getItem('n0.save.slot:other'),other);assert.ok(world.a.save.dirty);
 assert.ok(!store.writes.some(w=>w[0].startsWith('n0.save.')));
});
test('existing autosave still writes world and dispatch and reports a dispatch failure accurately',()=>{
 const {world,store}=fixture();assert.equal(world.save(),true);assert.deepEqual(store.writes.map(w=>w[0]),[DKEY,WKEY]);store.fail=(k)=>k===DKEY;
 assert.equal(world.save(),false);assert.equal(Storage.load().region,'capetown');
});
test('real pause keyboard/router and controller focus act on Save Game without dismissing the pause sheet',()=>{
 const {world,store}=fixture();
 const shell=world.shell=Object.assign(Object.create(Shell.prototype),{w:world,paused:false,tab:'missions',tv:{tick(){},key:()=>false},computer:{key:()=>false},score:{cue(){},play(){}},liveRadio(){},page(){},place:()=>world.region.name});
 const source=fs.readFileSync(new URL('../projects/templates/open-world/shell.js',import.meta.url),'utf8');
 const order=source.split('<nav class="z-nav">')[1].split('</nav>')[0];
 assert.match(order,/data-z="resume"[^>]*>Resume<\/button><button data-z="save-game">Save Game/);assert.match(order,/z-save-status" role="status" aria-live="polite"/);
 const status={},head={},list=['resume','save-game','missions'].map((id,i)=>({dataset:{z:id},tagName:'BUTTON',tabIndex:0,getClientRects:()=>[{}],getBoundingClientRect:()=>({left:30,top:80+i*54,width:180,height:52}),focus(){document.activeElement=this;},blur(){document.activeElement=null;},click(){shell.act(id);}}));
 const pause={classList:{toggle(){}},setAttribute(){},querySelectorAll:()=>list,contains:el=>list.includes(el)};
 shell.el={hidden:false};shell.$={pause,page:{}};shell.q=(q)=>q.includes('resume')?list[0]:q.includes('status')?status:head;
 function keyboard(k){const e={key:k,target:document.activeElement||{tagName:'CANVAS'},preventDefault(){this.cancel=true;},stopImmediatePropagation(){}};shell.key(e);if((k==='Enter'||k===' ')&&!e.cancel&&document.activeElement?.tagName==='BUTTON')document.activeElement.click();return e;}
 keyboard('Escape');assert.equal(shell.paused,true);assert.equal(document.activeElement,list[0]);
 keyboard('ArrowDown');assert.equal(document.activeElement,list[1]);keyboard('Enter');assert.equal(shell.paused,true);assert.match(status.textContent,/Game saved/);
 // Existing gamepad router opens on Options/Menu, navigates and confirms same button.
 keyboard('Escape');assert.equal(shell.paused,false);
 const pad={clock:100,dt:.016,lx:0,ly:0,rx:0,ry:0};
 const press=i=>geoPad(world,pad,{[i]:true},j=>j===i);
 press(9);assert.equal(shell.paused,true);assert.equal(document.activeElement,list[0]);
 press(13);assert.equal(document.activeElement,list[1]);press(0);assert.match(status.textContent,/Game saved/);
 store.fail=(k)=>k===LKEY;world.life.data.me.changed=true;list[1].click();assert.equal(shell.paused,true);assert.match(status.textContent,/Game not saved/);
});
