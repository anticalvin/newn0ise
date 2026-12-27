// Reproducer for 0a55d1c1f8. Run from the root of trusted anticalvin/newn0ise checkout, Node 22+.
// Evaluates project input methods without loading a renderer. No production code, network or dependencies.
// Pass --accept to turn the recorded defects into assertions for a candidate repair.
// Before extending, move fixtures to tools/geo-pad-test.mjs and replace source slicing with normal imports.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = name => fs.readFileSync(name,'utf8');
const z='projects/templates/open-world/';
const declaration=(file, prefix)=>read(file).split('\n').find(l=>l.startsWith(prefix)).replace('export ','');
const geo=read('src/core/geo-pad.mjs').replace(/^import[^\n]*\n/gm,'').replaceAll('export ','');
const input=read('src/core/input.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export ','');
const life=read(z+'life.js').match(/export class Life\b[\s\S]*/)[0].replace('export ','');
const play=read(z+'streetplay.js').match(/export class StreetPlay\b[\s\S]*/)[0].replace('export ','');
const daily=read(z+'daily.js');
const ds=daily.split('\n');
const dcode=['eat','homeAim','use'].map(name=>{const i=ds.findIndex(s=>s.startsWith('  '+name+'('));if(i<0)throw new Error('Re-pin Daily.'+name);if(ds[i].trimEnd().endsWith('}'))return ds[i];const j=ds.findIndex((s,n)=>n>i&&s==='  }');if(j<0)throw new Error('Unclosed method');return ds.slice(i,j+1).join('\n');}).join('\n');
const spat=read('src/core/spatial.mjs').replaceAll('export ','');
const wheelSource=read(z+'wheel.js');
const wheel=wheelSource.slice(wheelSource.indexOf('export class Wheel ')).replace('export ','');
const wheelMath=wheelSource.split('\n').find(l=>l.startsWith('export function slotAt')).replace('export ','');
const tiles=wheelSource.split('\n').find(l=>l.startsWith('export const RING')).replace('export ','');
const constants=[declaration(z+'dispatch.js','export const WEAPONS'),declaration(z+'daily-rules.js','export const DRINK'),declaration(z+'daily-rules.js','export const verb')].join('\n');
const {geoPad,Input,Life,StreetPlay,Daily,Wheel}=new Function('const SIDE=null;'+constants+spat+tiles+wheelMath+wheel+'\n'+geo+'\n'+input+'\n'+life+'\n'+play+ '\nclass Daily {'+dcode+'} return {geoPad,Input,Life,StreetPlay,Daily,Wheel}')();
const cn=new Map();const on=(k,h)=>(cn.get(k)||cn.set(k,[]).get(k)).push(h);
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,addEventListener:on,window:{addEventListener:on},document:{addEventListener(){},pointerLockElement:null}});
function wmake({home=true}={}) {
 const events=[],container={active:true,ready:true,mode:'play',a:{mode:'explore',input:{keys:new Set()},ui:{modalOpen:()=>false,pad(){},toast(){}},padBrush(){}},home:home?{x:0,z:0,angle:0,spots:[]}:null,shell:{tv:{seated:false}},walker:{x:0,z:0}};
 const w=container;w.a.geo=w;w.brawl={weapon:'fists',canAttack:()=>true,punch:()=>events.push('punch dispatch')};
 w.life=Object.assign(Object.create(Life.prototype),{w,haul:{on:false},holding:false});
 w.life.daily=Object.assign(Object.create(Daily.prototype),{w,law:{},held:{name:'Guava'},biteT:0});
 w.play=Object.assign(Object.create(StreetPlay.prototype),{w,view:{},modal:{},contracts:{},panel:null,wheel:()=>events.push('wheel')});
 if(home)w.life.target=w.life.daily.homeAim();
 return {w,events};
}
const event=(key)=>({key,repeat:false,target:{tagName:'CANVAS'},preventDefault(){},stopImmediatePropagation(){}});
const frame=(w,i)=>geoPad(w,{active:true,dt:1/60},{[i]:true},k=>k===i);
function homePair(){
 const a=wmake(), b=wmake(); cn.clear();a.w.life.enter();cn.get('keydown')[0](event('e'));frame(b.w,2);
 const c=wmake(),d=wmake(); c.w.play.key(event('q'));frame(d.w,4);
 return {target:a.w.life.target.text,kbdBite:a.w.life.daily.biteT,padBite:b.w.life.daily.biteT,padDispatch:b.events,kbdWheel:c.w.play.panel,padWheel:d.w.play.panel};
}
function reconnect(){
 const {w}=wmake({home:false});const gp={id:'Standard Gamepad',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0}))};
 let connected=true;Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>connected?[gp]:[]}});
 cn.clear();const i=w.a.input=new Input(w.a,{addEventListener(){}});const tick=()=>!!i.poll(1/60).jump;
 tick();gp.buttons[0].value=1;const first=tick(), repeat=tick();connected=false;for(const f of cn.get('gamepaddisconnected')||[])f({});tick();connected=true;for(const f of cn.get('gamepadconnected')||[])f({});const phantom=tick();gp.buttons[0].value=0;tick();gp.buttons[0].value=1;const fresh=tick();return {first,repeat,reconnectedWhileStillHeld:phantom,repress:fresh};
}
const home=homePair();console.log('own safehouse',JSON.stringify(home));
const recon=reconnect();console.log('A held across disconnect',JSON.stringify(recon));

function gentle(){
 const {w}=wmake({home:false});w.driving=true;w.brawl.canAttack=()=>false;const gp={id:'Standard Gamepad',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0}))};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[gp]}});
 cn.clear();let i=w.a.input=new Input(w.a,{addEventListener(){}}); const tick=v=>{gp.buttons[7].value=v;return Number(i.poll(1/60).mz.toFixed(3));};
 return {neutral:tick(0),firstLightSqueeze:tick(.4),fullEnough:tick(.66),sameLightSqueeze:tick(.4),rest:tick(0)};
}
const gentleObs=gentle();console.log('first gentle acceleration',JSON.stringify(gentleObs));
if(process.argv.includes('--accept')){
 assert.equal(home.padBite,home.kbdBite,'same valid indoor item starts same action');
 assert.deepEqual(home.padDispatch,[],'no fallback punch');
 assert.equal(home.padWheel,home.kbdWheel,'same legal equipment context');
 assert.equal(recon.reconnectedWhileStillHeld,false,'reconnect requires neutral before action rising edge');
 assert.equal(recon.repress,true,'intentional action remains responsive');
 assert.equal(gentleObs.firstLightSqueeze,gentleObs.sameLightSqueeze,'first analog command, no >50% warm-up');assert.ok(gentleObs.firstLightSqueeze>0);
}

function known567(){
 const {w}=wmake({home:false});const p={active:true,dt:1/60};let prev={};const f=(...keys)=>{const cur=Object.fromEntries(keys.map(k=>[k,true]));const r=geoPad(w,p,cur,k=>cur[k]&&!prev[k]);prev=cur;return r;};
 w.shell.$={};w.shell.pause=v=>{w.shell.paused=v};w.life.target={kind:'hold'};w.brawl.trigger=()=>{};f(2,7);f(2,7,9);f();
 const stale={use:w.life.holding,primary:w.brawl.held};let clicks=[];const node=(label,x)=>({tabIndex:0,getClientRects:()=>[{}],getBoundingClientRect:()=>({left:x,top:0,width:40,height:30}),focus(){document.activeElement=this},click(){clicks.push(label)}});
 const first=node('first button',0),slider=node('slider',100);w.shell.$.pause={querySelectorAll:q=>q.includes('input')?[first,slider]:[first]};first.focus();f(15);const focusSlider=document.activeElement===slider;f();f(0);f();
 w.shell.paused=false;w.play.panel='wheel';w.play.select=id=>{w.play.selection=id;w.play.panel=null;};const prop=Object.create(Wheel.prototype);
 w.brawl.arsenal={has:()=>false};Object.assign(prop,{p:w.play,el:{},items:false,hot:0,draw(){this.hot=0;this.moved=false;}});w.play.ring=prop;f(5);f();for(let i=0;i<3;i++){f(15);f();}f(0);
 return {stale,focusSlider,clicked:clicks,selected:w.play.selection};
}
const existing=known567();console.log('previous #569 fixtures on merged source',JSON.stringify(existing));
if(process.argv.includes('--accept')){
 assert.deepEqual(existing.stale,{use:false,primary:false});
 assert.equal(existing.focusSlider,true);
 assert.ok(!existing.clicked.includes('first button'));
 assert.equal(existing.selected,'torch');
}
