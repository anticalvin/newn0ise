// Actual shared Board, Character, Items wheel and StreetSkate on a small
// original metre-scale street fixture, not a claim of full-map play.
import {build} from 'esbuild';import {launch} from './cdp.mjs';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {StreetSkate} from './projects/templates/open-world/skating.js';
import {Goods} from './projects/templates/open-world/goods.js';
import {Wheel} from './projects/templates/open-world/wheel.js';
import {StreetPlay} from './projects/templates/open-world/streetplay.js';
import {Character} from './src/core/character.js';
import {makeShared} from './src/core/glsl.js';
const scene=new THREE.Scene();scene.background=new THREE.Color('#8d9caf');scene.add(new THREE.HemisphereLight(0xc5dbf3,0x6a5142,2));const sun=new THREE.DirectionalLight(0xffedd0,3);sun.position.set(3,7,4);scene.add(sun);
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(960,640);document.body.prepend(r.domElement);
const cam=new THREE.PerspectiveCamera(48,960/640,.05,100);const mesh=(a,b,c,material,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),new THREE.MeshStandardMaterial({color:material,roughness:.9}));m.position.set(x,y,z);scene.add(m);};
mesh(70,.16,12,0x4f535a,15,-.08,-6);mesh(70,.24,2,0x9a9c9d,15,-.04,1);mesh(70,.12,4,0x6d8172,15,-.06,4);
for(let i=-16;i<35;i+=2)mesh(1.96,.015,1.6,0xb0b1af,i,.087,1);
const ch=new Character(makeShared(),{jacket:0x285a74,pants:0x29303a,clips:false});scene.add(ch.root);
const keys=new Set(),g=new Goods(),w={active:true,ready:true,mode:'play',regionKey:'fixture',walker:{x:100,y:0,z:199.8,yaw:Math.PI/2,onGround:true},a:{scene,input:{keys,pad:{active:false}},player:{state:'free'},ui:{modalOpen:()=>false}},origin:{x:100,z:200},life:{daily:{goods:g},save:()=>{}},walkGroundAt:(x,z)=>z>=200?.08:0,tilePending:()=>false,resolve:(x,z)=>({x,z,moved:false}),curbGrinds:()=>[{id:'street',way:'original',name:'street kerb',pts:[[92,200,.08],[154,200,.08]],closed:false}],brawl:{weapon:'fists',arsenal:{has:()=>false,ammo:{}},holster(){}},say:t=>document.querySelector('#status').textContent=t};
w.skate=new StreetSkate(w);
const p=Object.assign(Object.create(StreetPlay.prototype),{w,modal:document.querySelector('#modal'),panel:'wheel',close(){this.panel=null;this.modal.hidden=true;}});
const wheel=new Wheel(p);wheel.items=true;wheel.draw();p.modal.addEventListener('click',e=>{const d=e.target.closest('[data-act]')?.dataset.act;if(d?.startsWith('equip:'))p.select(d.slice(6));});
addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function render(){const a=w.skate;if(a.active)a.draw(ch,1/60);else{ch.root.position.set(w.walker.x-100,w.walker.y,w.walker.z-200);ch.root.rotation.y=w.walker.yaw;ch.update(1/60,{onGround:true,speed:0});}const {x,y,z}=w.walker;cam.position.set(x-100+2.5,y+1.65,z-200-3.1);cam.lookAt(x-100,y+.78,z-200);r.render(scene,cam);}
window.advance=(n)=>{let top=0,grind=false;for(let i=0;i<n;i++){w.skate.step(1/60);if(w.skate.active)w.skate.draw(ch,1/60);top=Math.max(top,w.walker.y);grind ||= !!w.skate.sim.P.grind;}render();return {active:w.skate.active,x:w.walker.x,y:w.walker.y,top,grind,speed:w.skate.sim.speed,score:w.skate.sim.st.score,board:w.skate.board?.g.visible||false,p:w.skate.board?.g.position.toArray(),owned:g.in('bag').map(i=>i.def),ch:ch.root.position.toArray()};}
window.dismount=()=>{const result=w.skate.stop();render();return {result,board:w.skate.board.g.visible};};
render();
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:960,height:640,request(q,r){if(q.url==='/fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0;background:#182027;color:white;overflow:hidden;font:14px system-ui}#modal{position:fixed;left:50%;top:48%;transform:translate(-50%,-50%)}#status{position:fixed;bottom:0;left:0;background:#172027;padding:12px}</style><div id="za-play"><div id="modal"></div></div><div id="status">Original street fixture</div><script type="module" src="/entry.js"></script>');return true;}if(q.url==='/entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}}});
try{
 assert.ok(await b.open('/fixture','typeof advance==="function"'));
 if(process.env.STREET_SKATE_SHOTS)await b.shot(process.env.STREET_SKATE_SHOTS+'-items.png');
 const slot=await b.eval('(()=>{const e=document.querySelector("[data-act=\\"equip:board\\"]");if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');assert.ok(Array.isArray(slot));await b.click(...slot);
 const a=await b.eval('advance(1)');console.log('selected item',a);assert.equal(a.active,true);assert.equal(a.board,true);assert.deepEqual(a.owned,['board']);if(process.env.STREET_SKATE_SHOTS)await b.shot(process.env.STREET_SKATE_SHOTS+'-ride.png');
 await b.key('w','keyDown');const m=await b.eval('advance(115)');await b.key('w','keyUp');assert.ok(m.x>103&&m.x<120);assert.ok(m.speed>2);
 await b.key(' ','keyDown','Space');await b.eval('advance(12)');await b.key(' ','keyUp','Space');const h=await b.eval('advance(56)');console.log('jump and kerb',h);assert.ok(h.top>.4);assert.ok(h.grind);
 if(process.env.STREET_SKATE_SHOTS)await b.shot(process.env.STREET_SKATE_SHOTS+'-grind.png');
 await b.key('s','keyDown');await b.eval('advance(260)');await b.key('s','keyUp');
 let e=await b.eval('dismount()');console.log('dismount',e);
 assert.ok(e.result.ok);assert.equal(e.board,false);assert.deepEqual(b.errors,[]);console.log('PASS actual item selection, shared board/rider, street push/ollie/grind, exit');
}finally{b.close();}
