// Native browser isolation for the real input and pause-menu classes.
// Unlike mzanzi-aim-browser.mjs, this does not require the national map.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { launch } from './cdp.mjs';

const entry=`
import {Aim} from './projects/templates/open-world/aim.js';
import {Shell} from './projects/templates/open-world/shell.js';
const canvas=document.querySelector('canvas'); canvas.addEventListener('contextmenu',e=>e.preventDefault());window.events=[]; for(const type of ['pointerdown','pointerup','mousedown','mouseup','contextmenu','blur','pointerlockchange'])window.addEventListener(type,e=>window.events.push([type,e.button,e.buttons,e.target?.tagName,!!document.pointerLockElement]),true);
let count=0;
const w={active:true,ready:true,mode:'play',region:{name:'Cape Town'},regionKey:'capetown',
 walker:{swimming:false},eyes:{on:false,toggle(){}},latLon:()=>({lat:0,lon:0}),
 a:{canvas,cam:{yaw:0,pitch:0},env:{p:{time:12}},ui:{modalOpen:()=>false},
 input:{keys:new Set(),pad:{active:false}}},
 brawl:{weapon:'virtual-equipment',gunOut:true,aiming:false,held:false,guard:false,canAttack(){return !w.shell.paused},trigger(){count++}},
 radio:{checkLive(){},has:()=>false,listenIn:()=>false,label:()=>''},
 play:{panel:null,record:{credits:0},close(){this.panel=null}},
 life:{data:{},daily:{own:{pick:0}}}
};
w.shell=new Shell(w);w.shell.tab='settings';w.aim=new Aim(w);
w.shell.enter();w.aim.bind();const orig=w.aim.buttons.bind(w.aim);w.aim.buttons=e=>{const before=[w.aim.r,w.brawl.aiming];orig(e);if(e.type!=='pointermove'||before[0]!==w.aim.r)window.events.push(['after',e.type,e.pointerType,e.button,e.buttons,before,w.aim.r,w.brawl.aiming]);};
window.w=w;window.snapshot=()=>({aim:w.brawl.aiming,held:w.brawl.held,latch:w.aim.latched,count,mode:w.shell.ui.aimClick});
`;
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const b=await launch({width:800,height:600,request(q,r){
  if(q.url==='/fixture') {r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0}canvas{width:100vw;height:100vh;background:#444}</style><canvas></canvas><script type=module src=/fixture.js></script>');return true;}
  if(q.url==='/fixture.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(js);return true;}return false;
}});
const wait=async(expr)=>{for(let i=0;i<60;i++){if(await b.eval(expr)===true)return;await b.sleep(75)}throw Error('Timed out '+expr+' state='+JSON.stringify(await b.eval('window.snapshot?.()')))};
const hit=async(sel)=>{
 const r=await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await b.click(r.x,r.y);
};
const mouse=async(button,down,buttons)=>b.send('Input.dispatchMouseEvent',{type:down?'mousePressed':'mouseReleased',x:400,y:200,button,buttons,clickCount:1});
try{
 await b.send('Emulation.setFocusEmulationEnabled',{enabled:true});
 assert.equal(await b.open('/fixture','!!window.snapshot'),true);
 await b.tap('i');await wait('w.aim.latched&&w.brawl.aiming');
 await mouse('left',true,1);await mouse('left',false,0);await wait('snapshot().count===1');
 assert.deepEqual(await b.eval('snapshot()'),{aim:true,held:false,latch:true,count:1,mode:'hold'});
 await b.tap('i');await wait('!w.brawl.aiming');
 await mouse('right',true,2);await wait("window.events.some(e=>e[0]==='after'&&e[1]==='pointerdown'&&e[3]===2&&e[7]===true)");await mouse('right',false,0);await wait('!w.brawl.aiming');
 await b.tap('Escape');await wait('w.shell.paused&&!document.pointerLockElement');
 await b.eval(`document.querySelector('[data-z="ui:aim-click"]').click()`);await wait('w.shell.ui.aimClick==="toggle"');
 assert.equal(await b.eval('JSON.parse(localStorage.getItem("n0ise.za.ui.v1")).aimClick'),'toggle');
 await b.eval(`document.querySelector('[data-z=resume]').click()`);await wait('!w.shell.paused&&document.elementFromPoint(400,200).tagName==="CANVAS"');await b.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:400,y:200,buttons:0});
 await mouse('right',true,2);await mouse('right',false,0);await wait('w.brawl.aiming');
 await mouse('left',true,1);await mouse('left',false,0);await wait('snapshot().count===2');
 await mouse('right',true,2);await mouse('right',false,0);await wait('!w.brawl.aiming');
 await b.tap('i');await wait('w.aim.latched');
 await b.eval('window.dispatchEvent(new Event("blur"))');await wait('!w.aim.latched&&!w.brawl.aiming&&!w.brawl.held');
 console.log('Native Chrome DOM input and real pause/settings UI passed',await b.eval('snapshot()'));
 assert.deepEqual(b.errors,[]);
} catch(e){console.error(b.errors.slice(0,10),await b.eval('({events:window.events,paused:w.shell.paused,locked:w.aim.locked})'));throw e;} finally{b.close()}
