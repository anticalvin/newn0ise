import test from 'node:test';import assert from 'node:assert/strict';import {geoPad,padLabels,geoModeAllowed,sonyPad,clearGeoPad} from '../src/core/geo-pad.mjs';
function setup(){let events=[];const w={active:true,ready:true,mode:'play',a:{input:{keys:new Set()},ui:{modalOpen:()=>false},toggleMode:()=>events.push('mode')},life:{ready:()=>true,target:{kind:'home'},use:()=>events.push('use'),gyms:{}},shell:{tv:{seated:false},pause:v=>events.push('pause'+v)},play:{},summit:{nearCable:()=>null},say:()=>{},interact:()=>{events.push('enter');return {msg:'ok'}}};const p={active:true,family:'sony',touchpad:true};let last={};function frame(...keys){const cur=Object.fromEntries(keys.map(i=>[i,true]));const r=geoPad(w,p,cur,i=>cur[i]&&!last[i]);last=cur;return r;}return {w,p,events,frame};}
test('touchpad and Create fallback edge only, guard exported and open overlays',()=>{const {w,p,events,frame}=setup();frame(17);frame(17);frame();assert.deepEqual(events,['mode']);p.touchpad=false;frame(8);assert.deepEqual(events,['mode','mode']);assert.equal(geoModeAllowed(w,true),false);w.shell.paused=true;assert.equal(geoModeAllowed(w),false);});
test('Triangle enters/exits; Square routes daily action and releases hold',()=>{const {w,events,frame}=setup();frame(3);frame();frame(2);frame(2);assert.equal(w.life.holding,true);frame();assert.equal(w.life.holding,false);assert.deepEqual(events,['enter','use']);});
test('gym timing and treadmill, cancellation',()=>{const {w,events,frame}=setup();w.life.gyms={job:{id:'bag'},tap:k=>events.push(k),stop:()=>events.push('stop')};frame(0);frame(0);frame();w.life.gyms.job.id='mill';frame(14);frame();frame(15);frame();frame(1);assert.deepEqual(events,['j','a','d','stop']);});
test('fictional parked-car timing route press, hold release, cancel; no editor action',()=>{const {w,events,frame}=setup();w.law={theft:{job:{kind:'door'},press:()=>events.push('press'),stop:()=>events.push('stop')}};frame(0);frame(0);assert.equal(w.law.theft.held,true);frame();assert.equal(w.law.theft.held,false);frame(17);assert.deepEqual(events,['press']);frame();frame(1);assert.deepEqual(events,['press','stop']);});
test('controller glyph labels, keyboard fallback and cancel',()=>{const p={active:true,family:'sony',touchpad:true};assert.equal(padLabels(p).secondary,'△');assert.equal(padLabels(p).mode,'Touchpad');p.touchpad=false;assert.equal(padLabels(p).mode,'Create');p.active=false;assert.equal(padLabels(p).secondary,'F');assert.equal(sonyPad('DualSense Wireless Controller'),true);const {w,p:q,frame}=setup();frame(2);clearGeoPad(w,q);assert.equal(w.life.holding,false);});
import {Input,streamedModeKey} from '../src/core/input.js';
test('Input.poll activates actual button 17 and never uses generic editor controls during geo play',()=>{
 const {w,events}=setup(), app=w.a;
 const gp={id:'DualSense Wireless Controller',connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({value:0,pressed:false}))};
 const nav=Object.getOwnPropertyDescriptor(globalThis,'navigator'), win=Object.getOwnPropertyDescriptor(globalThis,'window');
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[gp]}});
 Object.defineProperty(globalThis,'window',{configurable:true,value:{}});
 try {
  const input=Object.assign(Object.create(Input.prototype),{app,keys:new Set(),pointers:new Map(),pad:{prev:{},held:{},active:false},stick:[0,0],edge:{},mv:{},touchBlock:false,jumpEdge:false,brushDown:false});
  app.input=input;app.geo=w;app.mode='explore';app.ui.pad=on=>events.push('pad:'+on);app.padBrush=()=>{};app.ui.cycleGroup=()=>events.push('editor group');app.undo=()=>events.push('undo');app.boulderAtCursor=()=>events.push('boulder');
  const set=(i,on)=>{gp.buttons[i]={value:+on,pressed:on}};
  set(17,true);input.poll(1/60);input.poll(1/60);assert.deepEqual(events,['pad:true','mode']);
  set(17,false);input.poll(1/60);set(2,true);input.poll(1/60);assert.deepEqual(events,['pad:true','mode','use']);set(2,false);input.poll(1/60);
  input.setPadActive(false);assert.equal(input.geoLabels().secondary,'F');assert.equal(app.padMode,false);
  set(17,true);globalThis.window.__N0_PLAYER__=true;input.poll(1/60);assert.deepEqual(events,['pad:true','mode','use','pad:false','pad:true']);
  assert.equal(streamedModeKey({key:'Tab',target:{tagName:'CANVAS'}},w),true);
  // Real Input.poll edges: holding shoulder 5 cannot repeatedly change the opened page.
  set(17,false);globalThis.window.__N0_PLAYER__=false;input.poll(1/60);events.length=0;
  let items=false;w.play.panel='wheel';w.play.ring={slot:()=>null,flip:()=>{items=!items;events.push(items?'items':'weapons');}};
  set(5,true);input.poll(1/60);input.poll(1/60);assert.equal(items,true);
  set(5,false);input.poll(1/60);set(5,true);input.poll(1/60);assert.equal(items,false);assert.deepEqual(events,['items','weapons']);
 }finally{if(nav)Object.defineProperty(globalThis,'navigator',nav);else delete globalThis.navigator;if(win)Object.defineProperty(globalThis,'window',win);else delete globalThis.window;}
});
/* everything the keyboard can do, on the pad */
import {padHelp} from '../src/core/geo-pad.mjs';
function street(over={}){const q=setup(),{w,p,events}=q;p.clock=0;const log=n=>(...a)=>{events.push([n,...a].join(' ').trim());};
 Object.assign(w,{driving:false,walker:{yaw:1,swimming:false},launch:{root:{visible:false}},tour:{mode:null},car:{yaw:2},sitting:{on:null,stand:log('stand')},radio:{has:()=>true,tune:log('legacy-tune')},cycleClass:log('class'),recoverCar:log('recover'),brawl:{weapon:'fists',canAttack:()=>true,trigger:log('trigger'),sprayKey:log('spray'),arsenal:{reload:log('reload')}}},over);
 w.a.cam={yaw:0,pitch:0};w.shell.radioAvailable=()=>true;w.shell.setRadioPicker=log('picker');w.shell.liveTune=log('tune');w.life.daily={key:log('daily')};w.life.target=null;w.play={panel:null,show(n){this.panel=n;events.push('show '+n);},close(){this.panel=null;events.push('close');},ring:{kind:log('kind'),slot:(x,y)=>Math.hypot(x||0,y||0)<.5?null:x>0?2:7,point:log('point'),step:log('step'),take:log('take'),release(){events.push('release');w.play.panel=null;}}};return q;}
test('L1 held: point with a stick, let go and it is in your hand; tapped it stays open',()=>{const {p,events,frame}=street();frame(4);p.lx=1;frame(4);p.lx=0;frame();assert.deepEqual(events,['show wheel','point 2','release']);const b=street();b.frame(4);b.w.play.ring.release=()=>{};b.frame();b.frame(15);b.frame();b.frame(0);assert.deepEqual(b.events,['show wheel','kind 1','take']);b.frame();b.frame(1);assert.equal(b.w.play.panel,null);});
test('the spray can: colour, cap and undo; a gun: reload; no jump lost',()=>{const {w,events,frame}=street();w.brawl.weapon='spray';for(const i of [5,14,15,1]){frame(i);frame();}assert.deepEqual(events,['spray r','spray [','spray ]','spray backspace']);const g=street();g.w.brawl.weapon='pistol';g.frame(5);assert.deepEqual(g.events,['reload']);g.frame();assert.equal(g.frame(0).jump,true);});
test('D-pad left: a tap swaps the food, a hold drops it, never both; right opens dispatch',()=>{const {p,events,frame}=street();frame(14);p.clock=100;frame();assert.deepEqual(events,['daily h']);events.length=0;p.clock=200;frame(14);p.clock=800;frame(14);p.clock=900;frame(14);frame();assert.deepEqual(events,['daily x']);frame(15);assert.equal(events.at(-1),'show jobs');});
test('circle lets go of a wall and gets you off a bench',()=>{const {w,events,frame}=street();w.walker.c={};w.walker.letGo=()=>events.push('let go');frame(1);frame();w.walker.c=null;w.sitting.on={};frame(1);assert.deepEqual(events,['let go','stand']);});
test('driving: triggers, handbrake, radio, change car, hold circle for the road; a tap does nothing',()=>{const {w,p,events,frame}=street({driving:true});let r=frame(7);assert.equal(r.throttle,1);assert.equal(r.jump,false);r=frame(6,0);assert.equal(r.throttle,-1);assert.equal(r.handbrake,true);frame();frame(4);frame(5);frame();frame(14);frame();assert.deepEqual(events,['trigger','tune -1','tune 1','class']);events.length=0;p.clock=1000;frame(1);p.clock=1100;frame();assert.deepEqual(events,[]);p.clock=2000;frame(1);p.clock=2600;frame(1);frame(1);assert.deepEqual(events,['recover']);frame(11);assert.equal(w.a.cam.yaw,2+Math.PI);});
test('in the air and under water',()=>{const {w,frame}=street();w.tour.mode='heli';let r=frame(7);assert.equal(r.run,true);assert.equal(r.throttle,undefined);r=frame(6);assert.equal(r.handbrake,true);w.tour.mode='bike';r=frame(7);assert.equal(r.throttle,1);w.tour.mode=null;w.walker.swimming=true;assert.equal(frame(1).dive,1);assert.equal(frame(0).dive,-1);assert.equal(frame().dive,0);w.launch.root.visible=true;assert.equal(frame(7).throttle,1);});
test('a dial turns with the stick, the safe opens on the button, and pulling the plug lets go of everything',()=>{const {w,p,events,frame}=street();w.law={theft:{job:{kind:'dial'},press:()=>events.push('press'),stop:()=>events.push('stop')}};p.lx=-.8;frame();assert.equal(p.turn,-.8);p.lx=0;frame(15);assert.equal(p.turn,1);frame(0);assert.deepEqual(events,['press']);clearGeoPad(w,p);assert.equal(p.turn,0);assert.equal(w.law.theft.held,false);const b=street();b.frame(4);clearGeoPad(b.w,b.p);assert.equal(b.w.play.panel,null);});
test('knocked out: one button gets you up',()=>{const {w,events,frame}=street();w.ko={down:true,wake:()=>events.push('wake')};assert.equal(frame(2).blocked,true);assert.deepEqual(events,['wake']);});
test('the controls page names every button once a mode, for both kinds of pad',()=>{for(const family of ['sony','standard']){const L=padLabels({active:true,family,touchpad:true}),all=padHelp(L);for(const [n,l] of all)for(const [k,v] of l)assert.ok(k&&v&&!/undefined/.test(k+v),n+' '+k+v);const text=JSON.stringify(all);for(const k of Object.keys(L))assert.ok(text.includes(L[k]),family+' '+k);}});
test('half a trigger is half the throttle, a light brake is a light brake, and the steering stick never accelerates',()=>{const {p,frame}=street({driving:true});p.rt=.51;p.lt=0;assert.ok(Math.abs(frame().throttle-.5)<.01);p.rt=0;p.lt=.3;const v=frame().throttle;assert.ok(v<-.2&&v>-.35);p.lt=0;p.ly=-1;assert.equal(frame().throttle,0);});
test('the pause page and a conversation answer the pad although Core counts them as open sheets',()=>{const {w,events,frame}=street();w.a.ui.modalOpen=()=>true;w.a.ui.closeAll=()=>events.push('closeAll');w.shell.$={};w.shell.paused=true;w.shell.tab='missions';w.shell.page=t=>events.push('page '+t);w.shell.pause=on=>{w.shell.paused=on;events.push('pause '+on);};frame(5);frame();frame(4);frame();frame(1);assert.deepEqual(events,['page you','page settings','pause false']);events.length=0;frame();w.play.panel='talk';frame(1);assert.deepEqual(events,['close']);events.length=0;w.play.panel=null;frame();frame(1);assert.deepEqual(events,['closeAll']);});

test('R1/RB cycles Weapons and Items only while the wheel is open, per edge; Triangle alias is retained',()=>{
 const {w,p,events,frame}=street();const r=w.play.ring;let items=false;
 r.flip=()=>{items=!items;events.push(items?'items':'weapons');};r.kind=d=>events.push('kind '+d);r.release=()=>events.push('release');
 frame(4);frame(4,5);frame(4,5);assert.equal(items,true);frame(4);frame(4,5,3);assert.equal(items,false);frame(4);frame(4,3);assert.equal(items,true);
 frame();assert.deepEqual(events,['show wheel','items','weapons','items','release']);
 events.length=0;frame(5);frame(5);assert.equal(items,false);frame();frame(1,5);assert.deepEqual(events,['weapons','close']);
 assert.equal(p.wheelHeld,false);frame();
 // R1 outside the wheel still reloads (the existing on-foot behavior).
 w.brawl.weapon='pistol';frame(5);assert.equal(events.at(-1),'reload');
});
test('opening wheel without a stick does not create intent; quick controller aim at default does',()=>{
 const idle=street();const a=idle.w.play.ring; a.release=()=>{assert.ok(!a.flick&&!a.moved);idle.events.push('tap');};
 idle.frame(4);idle.frame();assert.deepEqual(idle.events,['show wheel','tap']);
 const aimed=street();const b=aimed.w.play.ring;b.slot=(x,y)=>Math.hypot(x||0,y||0)>=.5?0:null;b.point=()=>{}; // same highlighted slot: real Wheel.point returns without marking movement
 b.release=()=>{assert.equal(b.flick,true);assert.equal(b.moved,true);aimed.events.push('take default');};
 aimed.frame(4);aimed.p.lx=.8;aimed.frame(4);aimed.p.lx=0;aimed.frame();assert.deepEqual(aimed.events,['show wheel','take default']);
 const cancelled=street();const c=cancelled.w.play.ring;c.take=()=>cancelled.events.push('take');c.flip=()=>cancelled.events.push('flip');cancelled.frame(4);cancelled.p.lx=.8;cancelled.frame(1,5,0);assert.deepEqual(cancelled.events,['show wheel','close']);assert.equal(cancelled.p.wheelHeld,false);
});

test('left and right cycle variants once and cargo takes priority',()=>{
  const {w,events,frame}=street();
  Object.assign(w.brawl,{gunOut:true,weapon:'pistol',variant:d=>events.push(d)});
  frame(14);frame(14);frame();frame(15);frame();
  w.life.haul={on:true,putDown:()=>events.push('drop')};
  frame(14);frame();
  assert.deepEqual(events,[-1,1,'drop']);
});
test('struggle owns Square without sending an extra punch or interaction',()=>{
  const {w,events,frame}=street();
  w.life.daily.law={struggle:{input:(src,down,edge)=>{if(edge)events.push(src);}}};
  frame(2);frame(2);frame();
  assert.deepEqual(events,['pad']);
});

test('what you held in the street is let go when a menu opens, and does nothing after it until pressed again',()=>{const {w,events,frame}=street();w.life.target={kind:'home'};w.life.ready=()=>true;w.life.use=()=>events.push('use');w.brawl.weapon='pistol';
 frame(2,7,6);frame(2,7,6);assert.equal(w.life.holding,true);assert.equal(w.brawl.held,true);w.shell.paused=true;w.shell.pause=v=>{w.shell.paused=v;};w.shell.$={pause:null};frame(2,7,6);assert.equal(w.life.holding,false);assert.equal(w.brawl.held,false);assert.equal(w.brawl.aiming,false);
 w.shell.paused=false;frame(2,7,6);frame(2,7,6);assert.equal(w.life.holding,false);assert.equal(w.brawl.held,false);frame();frame(2,7);assert.equal(w.life.holding,true);assert.equal(w.brawl.held,true);});
test('every item can be reached in the wheel without a stick',()=>{const {events,frame}=street();frame(4);frame(4,13);frame(4);frame(4,12);assert.deepEqual(events,['show wheel','step 1','step -1']);});
test('confirm presses what is picked, and a slider moves under left and right',()=>{const {w,events,frame}=setup(),was=globalThis.document,ev=globalThis.Event;const b={hidden:false,tagName:'BUTTON',getClientRects:()=>[1],click:()=>events.push('first button')},s={tagName:'INPUT',type:'range',stepUp:()=>events.push('up'),stepDown:()=>events.push('down'),dispatchEvent:e=>events.push(e.type)};
 globalThis.document={activeElement:s};globalThis.Event=class{constructor(t){this.type=t}};try{w.shell.paused=true;w.shell.$={pause:{querySelectorAll:()=>[b],contains:q=>q===b||q===s}};frame();frame(0);frame();assert.deepEqual(events,[]);frame(15);frame();frame(14);assert.deepEqual(events,['up','input','change','down','input','change']);globalThis.document.activeElement=b;frame();frame(0);assert.equal(events.at(-1),'first button');}finally{globalThis.document=was;globalThis.Event=ev;}});

test('shared mission shortcut consumes one controller press through release, normal interactions elsewhere',()=>{
 const {w,events,frame}=setup();let near=true;
 w.a.online={missionShortcut:mod=>{if(near||mod){events.push(mod?'start':'checkin');return true;}return false;}};
 frame(2);frame(2);frame(2);assert.equal(w.life.holding,false);frame();
 near=false;frame(2);frame(2);assert.equal(w.life.holding,true);frame();
 frame(10,2);frame(10,2);frame();assert.deepEqual(events,['checkin','use','start']);
 w.ko={down:true,wake:()=>events.push('wake')};near=true;frame(2);assert.equal(events.at(-1),'wake');
});
