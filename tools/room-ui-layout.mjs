// Geometry and keyboard checks on the actual Room HTML/CSS, independent of WebGL.
// Does not assert that the engine controls are wired; room-check.mjs and the
// interactive browser tests cover the actual renderer/gameplay.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const b=await launch({width:1363,height:936,args:['--disable-webgl']});
const rects=(selectors)=>b.eval(`(${JSON.stringify(selectors)}).map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return [s,r.x,r.y,r.width,r.height,innerWidth,innerHeight]})`);
const size=(r,min=44)=>{const [name,x,y,w,h,vw,vh]=r;assert(w>=min&&h>=min,name+' target '+w+'x'+h);assert(x>=-1&&y>=-1&&x+w<=vw+1&&y+h<=vh+1,name+' outside viewport '+r.join(','))};
const over=(a,b)=>a[1]<b[1]+b[3]&&a[1]+a[3]>b[1]&&a[2]<b[2]+b[4]&&a[2]+a[4]>b[2];
const viewport=async(width,height,mobile)=>{
 await b.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
 await b.send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
 await b.sleep(100);
};
const scene=async(state,touch=false)=>{
 // Use actual page markup and stylesheet. Change only the UI projection of the
 // renderer state for layout testing without depending on a GPU or generated JS.
 await b.eval(`document.body.dataset.s=${JSON.stringify(state)};document.querySelector('#splash').style.display='none';document.querySelector('#touch').classList.toggle('on',${touch});document.querySelector('#bCeiling').hidden=${state!=='room'};document.querySelector('#run').style.display=${JSON.stringify(state==='skate'?'block':'none')};document.querySelector('#skx').style.display=${JSON.stringify(state==='skate'?'block':'none')};document.querySelector('#run').textContent='25 km/h · MANUAL · BEST 99999';document.querySelector('#letters').textContent='N 0 _ _ _';`);
 await b.sleep(50);
};
const key=async(name,code)=>{const n={Enter:13,Escape:27,Tab:9,' ':32}[name];for(const type of ['keyDown','keyUp'])await b.send('Input.dispatchKeyEvent',{type,key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n,text:type==='keyDown'&&name==='Enter'?'\r':type==='keyDown'&&name===' '?' ':undefined});await b.sleep(100)};
const options=async(group,panel,summary)=>{
 await b.eval(`document.querySelector('${summary}').focus()`);
 await key(' ','Space');await b.sleep(350);
 assert.equal(await b.eval(`document.querySelector('${panel}').open`),true,'keyboard opens settings');
 const selectors=[group+' button[data-q=low]',group+' button[data-q=high]'];
 const buttons=await rects(selectors);buttons.forEach(r=>size(r));assert(!over(buttons[0],buttons[1]));
 await b.eval(`document.querySelector('${selectors[0]}').focus()`);
 await key('Tab','Tab');
 assert.equal(await b.eval(`document.activeElement===document.querySelector('${selectors[1]}')`),true,'Tab moves to Cinematic');
 if(group==='#sQual'){
  await key(' ','Space');await b.sleep(350);
  assert.equal(await b.eval("localStorage.getItem('n0ise-quality')"),'high');
  assert.equal(await b.eval("document.querySelector('#sQual [data-q=high]').getAttribute('aria-pressed')"),'true');
 }
 await key('Escape','Escape');
 assert.equal(await b.eval(`document.querySelector('${panel}').open`),false,'Escape closes settings');
 assert.equal(await b.eval(`document.activeElement===document.querySelector('${summary}')`),true,'Escape restores focus');
};
try{
 await b.open('/index.html?desktop=1','!!document.querySelector("#sEnter")?.onclick');
 size((await rects(['#sEnter']))[0]);size((await rects(['#sApps']))[0]);
 assert.equal(await b.eval(`document.querySelector('#sEnter').getAttribute('aria-describedby')`),'enRoomNote');
 await options('#sQual','.en-set','.en-set summary');
 await b.open('/index.html?desktop=1','!!document.querySelector("#sEnter")?.onclick');
 assert.equal(await b.eval("document.querySelector('#sQual [data-q=high]').getAttribute('aria-pressed')"),'true','saved Cinematic survives reload');
 await b.eval(`new Promise((ok,no)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='ui/room.css';l.onload=()=>{document.documentElement.dataset.room='';ok(true)};l.onerror=no;document.querySelector('link[href^="ui/entrance.css"]').before(l)})`);
 for(const [w,h,mobile] of [[1363,936,false],[320,568,true],[390,844,true],[844,390,true]]){
  await viewport(w,h,mobile);
  await b.eval("document.body.dataset.s='intro';document.querySelector('#splash').style.removeProperty('display')");
  await options('#sQual','.en-set','.en-set summary');
  await scene('room');
  await options('#roomQual','#roomOptions','#roomOptions summary');
  const room=await rects(['#roomDesktop','#top a.btn','#roomOptions summary','#dock button[data-v=room]','#bCeiling','#dock button[data-v=park]','#bTime']);
  room.forEach(r=>size(r));
  assert(room.every((a,i)=>room.slice(i+1).every(c=>!over(a,c))), 'room controls overlap');
  await scene('park');const route=await rects(['#parkGo','#streetGo','#megaGo']),dock=(await rects(['#dock']))[0];
  route.forEach(r=>size(r));assert(route.every(r=>!over(r,dock)),'course choice overlaps dock');
  await scene('skate',mobile);const group=await rects(['#retryLine','#skx']);group.forEach(r=>size(r));
  const hud=await rects(['#run','#letters']);assert(hud.every(a=>group.every(c=>!over(a,c))),'HUD overlaps Restart or Exit');
  if(mobile){const actions=await rects(['#aOllie','#aFlip','#aShove','#aMan','#aPump','#aPush']),stick=(await rects(['#stick']))[0];actions.forEach(r=>size(r));size(stick);assert(actions.every(a=>!over(a,stick)),'touch action overlaps stick');assert(actions.every((a,i)=>actions.slice(i+1).every(c=>!over(a,c))),'touch actions overlap');}
  console.log('PASS '+w+'×'+h+' settings keyboard, quality layout, room, course choice, HUD and '+(mobile?'touch':'desktop')+' actions');
 }
 // Keep intentional phone launcher gate unchanged.
 await viewport(390,844,true);await b.open('/index.html?mobile=1', "location.pathname==='/hub.html'");
 assert.equal(await b.eval('location.pathname'),'/hub.html');console.log('PASS phone homepage launcher route unchanged');
}finally{await b.close()}
