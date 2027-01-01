// Native Chromium fixture for the actual MZANZI gym module, UI and mesh.
// Its host uses a small deterministic city/actor adapter instead of loading
// South Africa's map. It verifies controls, round lifecycle and payments,
// not hardware performance or complete open-world animation/collision.
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';
const page=`<!doctype html><html><head><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/","fflate":"/node_modules/fflate/esm/browser.js"}}</script><style>body{margin:0;background:#111;color:white;font:16px system-ui}#za-shell{position:absolute;inset:0;pointer-events:none}.z-glass{background:#101918e8;border:1px solid #ffffff22}.menu{position:absolute;left:20px;top:20px;pointer-events:auto}.menu button{display:block;padding:10px}</style></head><body><div id="za-shell"><div class="menu"></div></div><script type="module">
import * as T from 'three';
import {Gyms,gymMesh,CSS,SPOTS,RING} from '/projects/templates/open-world/gym.js';
import {Brawl} from '/projects/templates/open-world/brawl.js';
import {mark} from '/projects/templates/open-world/body.js';
const style=document.createElement('style');style.textContent=CSS;document.head.append(style);
const scene=new T.Scene();scene.background=new T.Color(0x14262b);const cam=new T.PerspectiveCamera(47,innerWidth/innerHeight,.1,120);cam.position.set(12,10,16);cam.lookAt(0,1,0);
const render=new T.WebGLRenderer({antialias:true});render.setSize(innerWidth,innerHeight);render.shadowMap.enabled=true;document.body.prepend(render.domElement);scene.add(new T.HemisphereLight(0xd1e4ef,0x4a3930,1.5));const sun=new T.DirectionalLight(0xffebcd,2.4);sun.position.set(7,12,6);scene.add(sun);
const gym={x:0,y:0,z:0,yaw:0,name:'Khaya Fight Club',seed:.3};gym.mesh=gymMesh(gym,new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));scene.add(gym.mesh);render.render(scene,cam);
const P={hp:120,maxHp:120,power:1,state:'free'};
const mockActor=(x,z,hp)=>({pos:new T.Vector3(x,0,z),hp,maxHp:hp,state:'free',brain:{aggro:false},intent:{mx:0,mz:0},yaw:0});
const menu=document.querySelector('.menu'),shell={el:document.querySelector('#za-shell'), talkTitle:'', talk(title,venue,desc,choices){this.talkTitle=title;this.info=desc;menu.innerHTML='';for(const [id,label] of choices){const b=document.createElement('button');b.textContent=label;b.dataset.choice=id;b.onclick=()=>G.fight(Number(id.split(':').pop()));menu.append(b);}},note(s){this.noteText=s;},card(t,d){this.result=t+' '+d;}};
let saves=0,removed=0,credits=500;
const w={active:true,ready:true,walker:{x:0,y:0,z:0,yaw:0,speed:0,onGround:true},origin:{x:0,z:0},tour:{mode:false},sim:{time:1},cam:{},a:{player:P,camera:cam,cam:{},env:{p:{time:12}},input:{keys:new Set(),pad:{active:false},geoLabels:()=>({left:'A',right:'D',timing:'J',cancel:'Esc',secondary:'F'})},combat:{add(_k,x,z,_y,o){return mockActor(x,z,o.hp);},remove(){removed++;}},fx:{play(){}},hap(){}},shell,play:{record:{credits},close(){menu.innerHTML='';}},say(msg){this.message=msg;}};
const brawl=Object.create(Brawl.prototype);Object.assign(brawl,{w,weapon:'fists',holster(){this.act=null;},down:{open:0,quiet:()=>false,counter:()=>null},stats:{punches:0,knockdowns:0,kills:0},combo:0,comboT:0,camYaw(){return w.walker.yaw;},*targets(){const f=w.life?.gyms?.bout;yield {kind:'ped',tier:'near',x:w.walker.x,z:w.walker.z-.3,rig:{state:'free',pos:new T.Vector3(w.walker.x,w.walker.y,w.walker.z-.3)}};if(f)yield f.who.who;}});w.brawl=brawl;
const l={w,daily:{me:{}},foes:[],stalls:{near:()=>gym},floor(){},pay(n){w.play.record.credits+=n;},save(){saves++;},haul:{pace:()=>1}};w.life=l;
const G=new Gyms(l);l.gyms=G;window.Q={G,w,P,l,gym,SPOTS,mark,stats:()=>({saves,removed}),draw:()=>render.render(scene,cam)};
</script></body></html>`;
const b=await launch({width:1080,height:720,args:['--disable-dev-shm-usage'],request(q,r){if(q.url!=='/gym-fixture')return false;r.writeHead(200,{'content-type':'text/html'});r.end(page);return true;}});
try{
 assert.equal(await b.open('/gym-fixture','!!window.Q'),true);
 const start=await b.eval(`(()=>{const {G,w,SPOTS}=Q;Object.assign(w.walker,SPOTS.bag);const t=G.aim();G.use(t);return {station:t.id,hud:!!document.querySelector('[data-streak]'),energy:G.me.energy}})()`);
 assert.equal(start.station,'bag',JSON.stringify(start));assert.ok(start.hud);
 // Real key events invoke the production key listener. Choose a visible ideal mark in the game fixture.
 for(let i=0;i<12;i++){
   assert.equal(await b.eval(`(()=>{let J=Q.G.job;J.cool=0;J.t=Math.max(.3,J.period*(Math.ceil(J.t/J.period)+J.zone/2));Q.G.stepJob(J,0);return true})()`),true);
   await b.tap('j');
 }
 const train=await b.eval(`(()=>{const {G}=Q;const best=G.job.record.best;G.stop();return {best,pb:G.me.bestBag,sets:G.me.sets,energy:G.me.energy,cleared:!G.job}})()`);
 assert.deepEqual(train,{best:12,pb:100,sets:1,energy:86,cleared:true});
 assert.equal(await b.eval(`(()=>{let {G,w,SPOTS}=Q;Object.assign(w.walker,SPOTS.trainer);G.use(G.aim());return G.w.shell.info.includes('Three 40-second rounds')})()`),true);
 const xy=await b.eval(`(()=>{const b=document.querySelector('[data-choice="life:bout:0"]'),r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);await b.click(...xy);
 const first=await b.eval(`(()=>{let {G,w}=Q;return {fee:w.play.record.credits,phase:G.bout.sport.phase,can:w.brawl.canAttack(),hud:!!document.querySelector('[data-opponent]')}})()`);
 assert.deepEqual(first,{fee:450,phase:'countdown',can:false,hud:true});
 const round1=await b.eval(`(()=>{let {G,w}=Q;for(let i=0;i<25;i++)G.update(.15);const active=w.brawl.canAttack();let attempts=0;const target=w.brawl.target(5,-1,w.walker.yaw)===G.bout.who.who;for(let i=0;i<12;i++){w.brawl.act=null;w.brawl.punch();attempts=w.brawl.stats.punches;}if(!target)throw Error('unrelated player was selected');G.bout.ac.hp-=20;for(let i=0;i<400&&G.bout.sport.phase==='active';i++)G.update(.15);return {active,attempts,phase:G.bout.sport.phase,can:w.brawl.canAttack(),points:G.bout.sport.rounds[0].points,info:document.querySelector('.z-bout-clock').textContent}})()`);
 assert.equal(round1.active,true);assert.ok(round1.attempts>0&&round1.attempts<10);assert.equal(round1.phase,'rest');assert.equal(round1.can,false);assert.deepEqual(round1.points,[10,9]);assert.match(round1.info,/BREAK/);
 if(process.env.GYM_PROOF)await b.shot(process.env.GYM_PROOF);
 const finish=await b.eval(`(()=>{let {G,w,P}=Q;for(let i=0;i<60&&G.bout.sport.phase==='rest';i++)G.update(.15);const round=G.bout.sport.round;G.bout.ac.receiveHit=()=>{G.bout.ac.hp=0;return 'knock';};w.brawl.struck(G.bout.who.who,{dmg:10,kb:1},w.walker.yaw,0);if(w.brawl.stats.kills)throw Error('sport KO counted as street kill');G.update(.15);let won=G.bout.won,paid=w.play.record.credits;G.finish(true,'Duplicate');let once=w.play.record.credits===paid;for(let i=0;i<40&&G.bout;i++)G.update(.15);return {round,won,paid,once,rank:G.me.rank,wins:G.me.wins,cleared:!G.bout,stats:Q.stats()}})()`);
 assert.deepEqual(finish,{round:2,won:true,paid:750,once:true,rank:1,wins:1,cleared:true,stats:{saves:2,removed:1}});
 console.log(JSON.stringify({training:train,round1,finish,browserErrors:b.errors},null,2));assert.equal(b.errors.length,0);
}finally{b.close();}
