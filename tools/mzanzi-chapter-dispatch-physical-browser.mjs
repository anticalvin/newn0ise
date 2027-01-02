// Native integration of actual Chapter/Shell/Life actions, mapped anchors,
// scene prop meshes and Goods custody. Movement to the sites is fixture-
// controlled: this is not a full streamed-world playthrough or rig proof.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {build} from 'esbuild';
import {launch} from './cdp.mjs';
const page=`import * as THREE from 'three';
import {CHAPTER_HOME,chapterData,chapterStaff,chapterDispatchBrief} from './projects/templates/open-world/chapter-one.js';
import {CHAPTER_DISPATCH} from './projects/templates/open-world/chapter-dispatch.js';
import {Life} from './projects/templates/open-world/life.js';
import {Shell} from './projects/templates/open-world/shell.js';
import {PhysicalSamples} from './projects/templates/open-world/physical-samples.js';
import {Goods} from './projects/templates/open-world/goods.js';
import {RoadGraph} from './projects/templates/open-world/roads.js';
import {BuildingIndex} from './projects/templates/open-world/buildings.js';
import {RegionFrame} from './projects/templates/open-world/georef.js';
import {HeightField} from './projects/templates/open-world/terrain.js';
import {PROFILE} from './ui/mzanzi-state.js';
sessionStorage.setItem(PROFILE,JSON.stringify({mode:'story',city:'joburg',kind:'sienna',name:'Sienna'}));
const [tile,manifest]=await Promise.all([fetch('/tile.json').then(r=>r.json()),fetch('/manifest.json').then(r=>r.json())]),R=manifest.regions.johannesburg,H=new HeightField(tile);
const life=Object.create(Life.prototype),w={active:true,ready:true,mode:'play',a:{input:{keys:new Set()},ui:{modalOpen:()=>false}},regionKey:'johannesburg',origin:{x:0,z:0},walker:{...CHAPTER_HOME,onGround:true},graph:new RoadGraph(),bi:new BuildingIndex(),frame:new RegionFrame(R.zone,R.e0,R.n0),life,brawl:{holster(){}},talkcam:{shot(){}},tour:{},say(t){document.querySelector('#note').textContent=t;},tilePending:(x,z)=>x<-3000||x>=-2000||z<-6000||z>=-5000,tileAt:()=>({state:'ready'}),walkGroundAt:(x,z)=>H.at(x+3000,z+6000),resolve:(x,z)=>({x,z,moved:false})};
life.w=w;w.graph.addTile(CHAPTER_HOME.tile,tile,-3000,-6000);w.bi.addTile(CHAPTER_HOME.tile,tile,-3000,-6000);
const lifeKey='n0ise.za.life.v1',playKey='n0ise.za.dispatch.v1';
if(!localStorage.getItem(lifeKey)){life.data={me:{chapterOne:{v:1,house:CHAPTER_HOME.id,phase:3,food:true,outfit:true,rode:true}},done:{},towns:{},cities:{},cases:{}};life.save();localStorage.setItem(playKey,JSON.stringify({credits:120,bank:0,completed:0,best:{}}));}else life.load();
w.play={record:JSON.parse(localStorage.getItem(playKey)),close(){this.panel=null;document.querySelector('#talk').hidden=true;document.querySelector('#world').focus();},saveEntry(){return {key:playKey,value:this.record}},refresh(){}};
const shell=w.shell=Object.assign(Object.create(Shell.prototype),{w,clearTop(){},pause(){},card(n,t){document.querySelector('#card').textContent=n+' '+t;},$: {talk:document.querySelector('#talk'),key:document.querySelector('#key')}});
const scene=new THREE.Scene();life.group=new THREE.Group();scene.add(life.group,new THREE.HemisphereLight(0xfff0cf,0x55606c,2));
const ren=new THREE.WebGLRenderer({canvas:document.querySelector('#world'),antialias:false});ren.setSize(480,300);const cam=new THREE.PerspectiveCamera(44,480/300,.1,50);
life.daily={goods:new Goods(life.data.me.goods||={}),own:{carry:{packingLeft:0}},law:{},aim:()=>null,aimFoot:()=>null};life.haul={};life.people=new Map();life.finds={aim:()=>null};life.gyms={aim:()=>null};life.stalls={near:()=>null};
life.samples=new PhysicalSamples(life);life.setNav=function(p){this.nav=p;return Promise.resolve()};life.enter();
const c=()=>chapterData(life),sample=()=>life.samples.active(),move=p=>{Object.assign(w.walker,p,{y:w.walkGroundAt(p.x,p.z)});life.samples.update(0);};
document.addEventListener('click',e=>{const b=e.target.closest('button[data-z]');if(b)shell.act(b.dataset.z);});
window.meet=()=>{const [o]=chapterStaff(w);if(!o)return false;o.ac={state:'free',pos:{x:o.x,z:o.z}};move({x:o.x,z:o.z});life.talk(o);return true;};
window.positionSite=(i)=>{const s=sample();if(!s)return null;const p=i===-1?s.destination:s.items[i];move(w.frame.toLocal(p.lat,p.lon));window.refreshAim();return life.target?.object;};
window.refreshAim=()=>{life.aim();document.querySelector('#world').focus();return life.target?.kind||null;};
window.advance=n=>{for(let i=0;i<n;i++)life.samples.update(1/60);window.refreshAim();cam.position.set(w.walker.x+1.3,w.walker.y+1.6,w.walker.z+2.1);cam.lookAt(w.walker.x,w.walker.y+.12,w.walker.z);ren.render(scene,cam);return ren.getContext().getError();};
window.state=()=>({next:c().dispatch?.next||0,active:c().dispatch?.active?.id||null,brief:chapterDispatchBrief(w),status:sample()?life.samples.status(sample().id):null,history:CHAPTER_DISPATCH.map(q=>life.samples.status(q.id)),credits:w.play.record.credits,completed:w.play.record.completed,contracts:life.daily.goods.items.filter(p=>p.contract).map(p=>p.contract),pending:life.samples.transfer.pending?.phase||null,meshCount:life.samples.meshes.size,dialog:document.querySelector('#talk').innerText,card:document.querySelector('#card').textContent});
window.ready=true;`;
const packed=await build({stdin:{contents:page,resolveDir:process.cwd()},bundle:true,format:'esm',write:false}),tile=await fs.readFile('data/world/za/johannesburg/t_-3_-6.json'),manifest=await fs.readFile('data/world/za/manifest.json');
const b=await launch({width:640,height:480,request(q,r){const url=q.url.split('?')[0];if(url==='/entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(packed.outputFiles[0].contents);return true;}if(url==='/tile.json'||url==='/manifest.json'){r.writeHead(200,{'content-type':'application/json'});r.end(url==='/tile.json'?tile:manifest);return true;}if(url==='/dispatch-fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<!doctype html><canvas id="world" tabindex="0"></canvas><section id="talk" hidden></section><span id="key"></span><aside id="card"></aside><p id="note"></p><script type="module" src="/entry.js"></script>');return true;}return false;}});
const open=async()=>assert.ok(await b.open('/dispatch-fixture?mzanzi=1','window.ready===true'),b.errors.join('\n'));
const state=()=>b.eval('state()'),click=act=>b.eval(`document.querySelector('button[data-z="life:chapter-one:dispatch-${act}"]').click();true`);
const expect=(s,k,v)=>assert.deepEqual(s[k],v,JSON.stringify(s));
try{
 await b.send('Network.enable');await b.send('Network.setBlockedURLs',{urls:['https://*']});await open();
 let paid=120,claimed=0;
 for(const [index,count,pay] of [[0,2,180],[1,3,260],[2,3,400],[3,4,620]]){
  assert.equal(await b.eval('meet()'),true);assert.ok((await state()).dialog.includes('Take the job'));await click('accept');const id='chapter-dispatch-0'+(index+1);expect(await state(),'active',id);
  for(let i=0;i<count;i++){
   const object=await b.eval('positionSite('+i+')');assert.equal(object,id+'-item-'+(i+1));expect(await state(),'credits',paid);
   await b.tap('e');assert.equal(await b.eval('advance(24)'),0);let s=await state();expect(s,'pending','hold');assert.equal(s.status.collected.length,i);assert.ok(s.meshCount>0);
   await b.tap('e');assert.equal(await b.eval('advance(36)'),0);s=await state();assert.equal(s.status.collected.length,i+1);assert.equal(s.contracts.length,i+1);expect(s,'credits',paid);
   // Reload between collection and return; exact physical custody must survive.
   if(index===0&&i===0){await open();s=await state();expect(s,'active',id);assert.equal(s.contracts.length,1);assert.equal(s.status.collected.length,1);}
  }
  assert.equal(await b.eval('positionSite(-1)'),id+'-item-1');
  for(let i=0;i<count;i++){await b.tap('e');assert.equal(await b.eval('advance(60)'),0);const s=await state(),q=s.history[index];assert.equal(q.deposited.length,i+1);assert.equal(s.contracts.length,count-i-1);expect(s,'credits',paid);}
  let s=await state();assert.equal(s.history[index].done,true);assert.equal(s.brief.status,'Ready to claim');
  assert.equal(await b.eval('meet()'),true);assert.ok((await state()).dialog.includes('Claim pay'));await click('claim');paid+=pay;claimed++;s=await state();expect(s,'credits',paid);expect(s,'completed',claimed);expect(s,'next',claimed);expect(s,'active',null);assert.equal(s.contracts.length,0);
  await open();expect(await state(),'credits',paid);expect(await state(),'next',claimed);console.log(id,'native individual props',count,'local R',paid);
 }
 assert.equal((await state()).brief.status,'Done');assert.equal((await state()).credits,1580);assert.deepEqual(b.errors,[]);console.log('PASS native four-job mapped contact→scene meshes→exact bag custody→individual return→paid receipt, reload after real pickup and each payout.');
}finally{b.close()}
