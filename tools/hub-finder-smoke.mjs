// UI regression: run CHROME=/path/to/chrome node tools/hub-finder-smoke.mjs.
// Actual launcher navigation and Chromium touch emulation, not physical iOS.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
import {join} from 'node:path';
const b=await launch({width:390,height:844,mobile:true,args:['--disable-webgl','--disk-cache-size=1048576','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost']});
const creative=['3d','board','camera','character','effects','lab','library','nodes','studio'];
const ready="location.pathname==='/hub.html' && !!document.querySelector('[data-tool=board]') && !document.querySelector('#tool-finder').hidden";
const wait=async(label,expr)=>{
 for(let i=0;i<100;i++){if(await b.eval(expr)===true)return;await b.sleep(100);}
 assert.fail(label+' did not settle; state '+JSON.stringify(await b.eval('({path:location.pathname, title:document.title, ready:document.readyState})'))+'; errors '+b.errors.join('; '));
};
const open=async(path,label,expr)=>{await b.send('Page.navigate',{url:b.base+path});await wait(label,expr);};
const viewport=async(w,h,mobile)=>{
 await b.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});
 await b.send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
 await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await wait('resize',`innerWidth===${w}&&innerHeight===${h}`);
};
const click=async(sel,mobile=false)=>{
 const point=await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return e.contains(document.elementFromPoint(x,y))?[x,y]:null})()`);
 assert.ok(point,`Target not visible: ${sel}`);const [x,y]=point;
 if(mobile){await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 else await b.click(x,y);
};
const enter=async(text,mobile=false)=>{
 await click('#tool-query',mobile);
 await b.send('Input.insertText',{text});
 await wait('typed search',`document.querySelector('#tool-query').value===${JSON.stringify(text)}`);
};
const visible=()=>b.eval("[...document.querySelectorAll('#tools a')].filter(a=>a.offsetWidth).map(a=>a.dataset.tool).sort()");
const capture=async(name)=>{if(process.env.N0_UI_SHOTS)await b.shot(join(process.env.N0_UI_SHOTS,name+'.png'));};
try{
 await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await open('/index.html?mobile=1','mobile home routes to hub',ready);
 for(const [w,h] of [[320,568],[390,844],[844,390]]){
  await viewport(w,h,true);
  for(const mode of ['grid','app']){
   await click(`[data-view=${mode}]`,true);
   await wait('mode pressed',`document.querySelector('[data-view=${mode}]').getAttribute('aria-pressed')==='true'`);
   const r=await b.eval("({width:document.documentElement.scrollWidth,links:[...document.querySelectorAll('#library a')].filter(a=>a.offsetWidth).map(a=>{const r=a.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,r.height]})})");
   assert.equal(r.width,w);assert.equal(r.links.length,9);
   for(const [left,top,right,bottom,height] of r.links)assert.ok(left>=0&&top>=0&&right<=w+.1&&bottom<=h+.1&&height>=44,JSON.stringify({mode,w,h,left,top,right,bottom,height}));
  }
 }
 console.log('PASS: nine tools remain visible, touch-size and in-bounds in both phone layouts');
 await viewport(390,844,true);
 await capture('finder-mobile-list');
 await click('[data-view=grid]',true);
 await enter('photo',true);
 assert.deepEqual(await visible(),['camera','effects','studio']);
 assert.equal(await b.eval("document.querySelector('#tool-results').textContent"),'3 tools found');
 await capture('finder-mobile-photo');
 await click('#tool-clear',true);
 assert.deepEqual(await visible(),creative);
 assert.equal(await b.eval("document.body.classList.contains('desktop')"),true);
 assert.equal(await b.eval("document.activeElement.id"),'tool-query');
 await enter('core physics',true);
 assert.deepEqual(await visible(),[]);
 assert.equal(await b.eval("document.querySelector('#tool-empty').hidden"),false);
 await capture('finder-empty');
 await click('#tool-empty button',true);
 assert.deepEqual(await visible(),creative);
 assert.equal(await b.eval("document.querySelector('header .mark').getAttribute('href')"),'desktop.html');
 console.log('PASS: contextual mobile search, empty state, clear restores Grid; no beta tools exposed');
 await viewport(1280,800,false);
 await open('/hub.html?desktop=1','desktop hub',ready);
 assert.equal(await b.eval("document.querySelector('#tools [data-tool=room]').getAttribute('href')"),'index.html?room&skip');
 assert.equal(await b.eval("document.querySelector('.desktop-link').getAttribute('href')"),'desktop.html');
 assert.equal(await b.eval("document.querySelector('header .mark').getAttribute('href')"),'index.html?home=1');
 assert.equal(await b.eval("document.querySelectorAll('#tools [data-tool=core],#tools [data-tool=after],#tools [data-tool=physics]').length"),0);
 await capture('finder-desktop-list');
 await click('[data-view=grid]');
 assert.deepEqual(await visible(),[...creative,'room'].sort());
 await enter('layers vector');
 assert.deepEqual(await visible(),['studio']);
 await b.tap('ArrowDown');
 assert.equal(await b.eval("document.activeElement.dataset.tool"),'studio');
 await click('#tool-clear');
 assert.deepEqual(await visible(),[...creative,'room'].sort());
 await enter('saved projects');
 assert.deepEqual(await visible(),['library']);
 await b.tap('Enter');
 await wait('keyboard navigates to actual library', "location.pathname==='/library.html' && !!document.title && document.readyState!=='loading'");
 console.log('PASS: desktop keyboard search and Enter navigate into Library; room and all nine tools preserved');
 // A remembered default should not make explicit Home a redirect loop.
 await open('/hub.html?desktop=1','return to hub',ready);
 await b.eval("localStorage.setItem('n0ise-entry','apps')");
 await click('header .mark');
 await wait('explicit home opens even with remembered tools', "location.pathname==='/index.html' && !!document.querySelector('#sApps')?.onclick && !!document.querySelector('.en-corelink + #sTime')");
 assert.equal(await b.eval("document.querySelector('.en-corelink').getAttribute('href')"),'core.html');
 assert.equal(await b.eval("document.querySelector('#sRemember').checked"),true);
 await capture('finder-desktop-home');
 await click('#sApps');
 await wait('home all tools opens hub',ready);
 assert.equal(await b.eval("localStorage.getItem('n0ise-entry')"),'apps');
 console.log('PASS: explicit Home without redirect trap, saved preference and Core Beta retained');
}finally{b.close();}
