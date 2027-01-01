// Native PhoneOS/Device screen and actual HotCalls notification; original
// synthetic fixture only, no external media and no production save.
import {build} from 'esbuild';import {launch} from './cdp.mjs';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {createPhone} from './src/core/phone.js';
import {geoPad} from './src/core/geo-pad.mjs';
import {HotCalls} from './projects/templates/open-world/hotcalls.js';
const vals=new Map([['wallet',5000]]),listeners=new Map(),items=['play','geo'],pad={active:true,family:'sony'},keys=new Set();let starts=0,ordinary=0,oscillators=0;
const a={save:{get:k=>vals.get(k),set:(k,v)=>vals.set(k,v),push(k,v,max){vals.set(k,[...(vals.get(k)||[]),v].slice(-max));},add(k,v){vals.set(k,(vals.get(k)||0)+v);}},events:{on(k,f){const a=listeners.get(k)||[];a.push(f);listeners.set(k,a);},emit(k,v){for(const f of listeners.get(k)||[])f(v);}},player:{alive:true,pos:new THREE.Vector3(),scale:1,ryaw:0,yaw:0},scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(50,1,.05,100),canvas:document.querySelector('#world'),mode:'explore',session:{input:{items},enter(k){items.push(k);},leave(k){const i=items.lastIndexOf(k);if(i>=0)items.splice(i,1);},owner(){return items.at(-1);}},input:{pad,keys,clearEdges(){}},ui:{modalOpen:()=>false},fx:{sound:true,audio:null,unlock(){if(!this.audio){this.audio=new AudioContext();const create=this.audio.createOscillator.bind(this.audio);this.audio.createOscillator=()=>{oscillators++;return create();};}this.audio.resume();}},env:{p:{time:11}},geo:null};
const w=a.geo={active:true,ready:true,mode:'play',inTown:true,walker:{x:10,z:20},origin:{x:0,z:0},a,play:{panel:null,record:{credits:5000,completed:0}},shell:{el:document.querySelector('#za-shell'),place:()=> 'Original fixture'},brawl:{weapon:'fists',canAttack:()=>true,punch(){ordinary++;}},say(){},duck(){ordinary++;},life:{ready:()=>false,daily:{},start(q){starts++;this.quest={q};return true;}}};w.life.w=w;
const d=a.phone=createPhone(a),h=w.life.hot=new HotCalls(w.life);d.store.setting('tone','Analog');
function frame(n=1){for(let i=0;i<n;i++)d.update(1/60);if(d.open){d.draw();if(!d.canvas.parentNode){d.canvas.id='phone-screen';document.body.append(d.canvas);}d.canvas.hidden=false;}else d.canvas.hidden=true;h.syncCard();}
window.state=()=>({open:d.open,locked:d.os.locked,page:d.os.pageId,phase:d.host.callState()?.phase,hot:!!h.on,starts,ordinary,logged:d.store.calls().map(c=>c.kind),oscillators,ctx:a.fx.audio?.state,labels:h.el?[...h.el.querySelectorAll('button span')].map(e=>e.textContent):[],card:!!h.el&&!h.el.hidden,targets:d.os.k.items.filter(i=>i.id==='answer'||i.id==='end').map(i=>i.id),focus:d.os.page.focus,cash:w.play.record.credits});
window.newCall=()=>{w.life.quest=null;h.q=null;h.next=0;h.update(.01);frame();};
let held={};window.padPress=i=>{const cur={[i]:true};geoPad(w,pad,cur,j=>j===i&&!held[i]);held=cur;frame(24);};window.padRelease=()=>{held={};geoPad(w,pad,{},()=>false);frame(3);};
window.family=f=>{pad.family=f;h.syncCard();frame();};window.active=v=>{pad.active=v;h.syncCard();frame();};
window.touch=(x,y)=>{d.os.pointer('down',x,y);d.os.pointer('up',x,y);frame(24);};window.normal=()=>{d.os.fresh=true;d.incoming('Kai');d.show();frame(24);};window.key=(key,code)=>{dispatchEvent(new KeyboardEvent('keydown',{key,code,bubbles:true,cancelable:true}));frame(24);};
document.querySelector('#audio').onclick=()=>a.fx.unlock(); document.querySelector('#phone').onclick=()=>{d.toggle();frame(24);};
window.frame=frame;`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:1000,height:700,args:['--autoplay-policy=user-gesture-required'],request(q,r){if(q.url==='/fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0;background:#22303e;color:white;font:14px system-ui}#world{position:absolute;width:100vw;height:100vh}#za-shell{position:absolute;inset:0;pointer-events:none}#phone-screen{position:absolute;left:calc(50% - 156px);top:25px;width:312px;height:624px;border:4px solid #111;border-radius:34px;box-shadow:0 12px 35px #0008}#phone-screen[hidden]{display:none}#audio,#phone{position:relative;z-index:2}#phone-away{display:none}</style><canvas id="world"></canvas><div id="za-shell"></div><button id="audio">Enable test audio</button><button id="phone">Phone</button><script type="module" src="/entry.js"></script>');return true;}if(q.url==='/entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}}});
const press=async i=>{await b.eval('padPress('+i+')');await b.eval('padRelease()');};
try{
 assert.ok(await b.open('/fixture','typeof state==="function"'));await b.click(55,10);await b.sleep(100);await b.eval('newCall()');let s=await b.eval('state()');console.log('incoming',s);assert.ok(s.hot&&s.card&&s.phase==='incoming');assert.deepEqual(s.labels,['Answer · ×','Decline · ○']);assert.ok(s.oscillators>0,'existing native ringtone scheduled');if(process.env.PHONE_SHOTS)await b.shot(process.env.PHONE_SHOTS+'-call.png');
 await press(12);s=await b.eval('state()');assert.ok(s.open&&s.locked&&!s.card);if(process.env.PHONE_SHOTS)await b.shot(process.env.PHONE_SHOTS+'-lock.png');
 await press(0);s=await b.eval('state()');console.log('unlocked',s);assert.ok(s.open&&!s.locked&&s.page==='call'&&s.phase==='incoming');assert.deepEqual(s.targets,['answer','end']);assert.equal(s.starts,0);if(process.env.PHONE_SHOTS)await b.shot(process.env.PHONE_SHOTS+'-phone.png');
 await b.eval('padPress(0)');await b.eval('padPress(0)');await b.eval('padRelease()');s=await b.eval('state()');assert.equal(s.starts,1);assert.equal(s.ordinary,0);assert.equal(s.open,false);assert.equal(s.hot,false);assert.deepEqual(s.logged,['Incoming']);
 await b.eval('family("standard");newCall()');s=await b.eval('state()');assert.deepEqual(s.labels,['Answer · X','Decline · B']);await press(1);s=await b.eval('state()');assert.deepEqual(s.logged,['Incoming','Declined']);assert.equal(s.ordinary,0);assert.equal(s.hot,false);
 await b.eval('active(false);newCall()');s=await b.eval('state()');assert.deepEqual(s.labels,['Answer · U','Decline · N']);await b.eval('key("n","KeyN")');assert.deepEqual((await b.eval('state()')).logged,['Incoming','Declined','Declined']);
 await b.eval('newCall()');await b.sleep(450);
 s=await b.eval('state()');assert.equal(s.hot,true);{const xy=await b.eval('(()=>{const r=document.querySelector(".z-hot button[data-y]").getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()');await b.click(...xy);}
 s=await b.eval('state()');assert.equal(s.starts,2);assert.equal(s.cash,5000);assert.equal(s.ordinary,0);
 await b.eval('normal()');s=await b.eval('state()');assert.ok(s.locked&&s.open&&s.phase==='incoming');
 await b.eval('touch(180,280)');s=await b.eval('state()');assert.ok(!s.locked&&s.page==='call');
 await b.eval('touch(180,547)');s=await b.eval('state()');assert.equal(s.phase,'connected');
 await b.eval('touch(180,617)');s=await b.eval('state()');assert.equal(s.phase,undefined);assert.equal(s.logged.at(-1),'Incoming');assert.equal(s.starts,2);
 assert.deepEqual(b.errors,[]);console.log('PASS incoming card, actual ringtone graph, real phone unlock & answer, controller hold suppression, keyboard and touch/click decline, one mission start per offer');
}finally{b.close();}
