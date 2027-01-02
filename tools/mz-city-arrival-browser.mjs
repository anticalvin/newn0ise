// Native browser: real Life.arrive + Shell.enter/queue/render using a lightweight region-state fixture.
// CHROME=/path/to/chromium node tools/mz-city-arrival-browser.mjs
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { launch } from './cdp.mjs';
const entry=`import {Shell,CITY_ARRIVAL_ART} from './projects/templates/open-world/shell.js';
import {Life} from './projects/templates/open-world/life.js';
const w={regionKey:null,active:true,ready:true,mode:'play',a:{},play:{},latLon:()=>({lat:0,lon:0}),provider:{national:{places:[{n:'Sutherland',lat:0,lon:0}]}}};
const s=w.shell=new Shell(w);s.enter(); const life=Object.create(Life.prototype);life.w=w;life.data={cities:{},towns:{}};life.save=()=>true;life.pay=()=>true;
const c=s.$.card,clear=()=>{s.tickCards(4);s.tickCards(.7);};
window.Q={
  region(r){w.regionKey=r;life.arrive();s.tickCards(.01);return s.cards.length;},
  repeat(){for(let n=0;n<50;n++)life.arrive();return {pending:s.cards.length,timer:s.cardT,seen:life.data.cities};},
  plain(){s.card('Mission passed','A test mission');s.tickCards(.1);},
  clear, tick(t){s.tickCards(t);},
  pause(p){s.paused=p;},
  phone(p){w.a.phone={open:p};},
  clearMission(){s.$.job.hidden=true;},
  clearHud(){s.$.cash.textContent='';s.$.job.hidden=true;},
  hud(){s.$.cash.textContent='R 25 000';s.$.job.hidden=false;s.$.job.querySelector('b').textContent='MISSION';s.$.job.querySelector('span').textContent='Reach the checkpoint near the station';s.$.job.querySelector('em').textContent='2 500 m';},
  overlap(){const i=c.querySelector('img').getBoundingClientRect(),sp=c.querySelector('span').getBoundingClientRect();return [s.$.tr,s.$.job].map(e=>{const b=e.getBoundingClientRect();return {rect:[b.left,b.top,b.right,b.bottom],image:i.left<b.right&&i.right>b.left&&i.top<b.bottom&&i.bottom>b.top,caption:sp.left<b.right&&sp.right>b.left&&sp.top<b.bottom&&sp.bottom>b.top};});},
  background(n){document.getElementById('play').dataset.scene=n;},
  alpha(){const img=c.querySelector('img');if(!img?.naturalWidth)return null;const can=document.createElement('canvas');can.width=96;can.height=96;const ctx=can.getContext('2d');ctx.drawImage(img,0,0,96,96);const pixels=ctx.getImageData(0,0,96,96).data;let clear=0,opaque=0;for(let i=3;i<pixels.length;i+=4){if(pixels[i]===0)clear++;if(pixels[i]>=240)opaque++;}return {clear:clear/9216,opaque:opaque/9216};},
  inspect(){const img=c.querySelector('img'),b=c.querySelector('b'),span=c.querySelector('span'),r=img?.getBoundingClientRect(),rr=c.getBoundingClientRect(),style=img&&getComputedStyle(img),text=getComputedStyle(b),cardStyle=getComputedStyle(c);return {on:c.classList.contains('on'),art:c.classList.contains('city-art'),title:b.textContent,subtitle:span.textContent,role:c.getAttribute('role'),live:c.getAttribute('aria-live'),atomic:c.getAttribute('aria-atomic'),width:r?.width,height:r?.height,top:r?.top,bottom:r?.bottom,left:r?.left,right:r?.right,captionBottom:span.getBoundingClientRect().bottom,natural:[img?.naturalWidth,img?.naturalHeight],src:img?.getAttribute('src'),hidden:img?.hidden,alt:img?.alt,aria:img?.getAttribute('aria-hidden'),fit:style?.objectFit,imgBg:style?.backgroundColor,boxShadow:style?.boxShadow,imgBorder:style?.borderWidth,filter:style?.filter,captionBg:getComputedStyle(span).backgroundColor,cardBg:cardStyle.backgroundColor,ptr:style?.pointerEvents,cardPtr:cardStyle.pointerEvents,titleWidth:b.getBoundingClientRect().width,titleClip:text.clipPath,transition:cardStyle.transitionDuration,viewport:[innerWidth,innerHeight],pending:s.cards.length,intercept:r&&r.width?document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)?.id:null};}
};`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const requests=[];let failDurban=false;
const b=await launch({width:1280,height:720,request:async(q,r)=>{
 const p=q.url.split('?')[0];
 if(p==='/arrival-fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0;background:#42494c}#play{position:fixed;inset:0;border:0;background:linear-gradient(155deg,#b0c2cc 0%,#d7d3c2 50%,#777c70 51%,#454c4c 100%)}#play[data-scene=night]{background:linear-gradient(155deg,#101c2e 0%,#17202f 50%,#30282a 51%,#15191f 100%)}</style><button id="play" aria-label="Play"></button><script type="module" src="/arrival-entry.js"></script>');return true;}
 if(p==='/arrival-entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}
 if(p.startsWith('/assets/core/city-arrival/stickers/')){requests.push(p);if(failDurban&&p.endsWith('/durban.webp')){r.writeHead(404);r.end();return true;}r.writeHead(200,{'content-type':'image/webp','cache-control':'no-store'});r.end(await readFile('.'+p));return true;}
 return false;
}});
async function shown(){for(let i=0;i<100;i++){const q=await b.eval('Q.inspect()');if(q.art)return q;await b.sleep(50);}throw Error(JSON.stringify(await b.eval('Q.inspect()')));}
async function waitTop(max){let q;for(let i=0;i<40;i++){q=await b.eval('Q.inspect()');if(q.top<=max)return q;await b.sleep(50);}return q;}
function check(q,title,asset,dims){assert.equal(q.title,title);assert.ok(q.on&&q.art&&!q.hidden);assert.ok(q.src.endsWith('/stickers/'+asset));assert.deepEqual(q.natural,dims);assert.ok(Math.abs(q.width/q.height-dims[0]/dims[1])<.025);assert.equal(q.imgBg,'rgba(0, 0, 0, 0)');assert.equal(q.cardBg,'rgba(0, 0, 0, 0)');assert.equal(q.captionBg,'rgba(0, 0, 0, 0)');assert.equal(q.boxShadow,'none');assert.equal(q.imgBorder,'0px');assert.ok(q.filter.startsWith('drop-shadow('));assert.ok(q.left>=0&&q.top>=0&&q.right<=q.viewport[0]&&q.bottom<q.viewport[1]*.5);assert.equal(q.fit,'contain');assert.equal(q.ptr,'none');assert.equal(q.cardPtr,'none');assert.equal(q.intercept,'play');assert.deepEqual([q.role,q.live,q.atomic,q.alt,q.aria],['status','polite','true','','true']);assert.ok(q.titleWidth<=1);assert.ok(q.subtitle);}
try{
 assert.ok(await b.open('/arrival-fixture','!!window.Q'),b.errors.join('\n'));
 for(const [region,title,asset,wh,dims] of [['capetown','Cape Town','cape-town.webp',[1280,720],[2172,724]],['johannesburg','Johannesburg','johannesburg.webp',[390,844],[1920,819]],['durban','Durban','durban.webp',[844,390],[2172,724]]]){
  await b.send('Emulation.setDeviceMetricsOverride',{width:wh[0],height:wh[1],deviceScaleFactor:1,mobile:false});
  await b.eval("Q.background('day');Q.hud()");assert.equal(await b.eval(`Q.region('${region}')`),0);const q=await shown();check(q,title,asset,dims);const alpha=await b.eval('Q.alpha()');assert.ok(alpha.clear>.20&&alpha.opaque>.50,JSON.stringify(alpha));const overlap=await b.eval('Q.overlap()');assert.ok(overlap.every(x=>!x.image&&!x.caption),JSON.stringify(overlap));console.log(title,JSON.stringify({...q,alpha,overlap}));
  const repeat=await b.eval('Q.repeat()');assert.equal(repeat.pending,0);assert.equal(repeat.timer,4);assert.equal(repeat.seen[region],1);
  if(process.env.CITY_SHOTS){await b.sleep(850);await b.shot(process.env.CITY_SHOTS+'-'+region+'-day.png');}await b.eval("Q.background('night')");check(await b.eval('Q.inspect()'),title,asset,dims);if(process.env.CITY_SHOTS)await b.shot(process.env.CITY_SHOTS+'-'+region+'-night.png');
  await b.eval('Q.clearMission()');let cashOnly=await waitTop(100);assert.ok(cashOnly.top<=100,JSON.stringify(cashOnly));assert.ok((await b.eval('Q.overlap()')).every(x=>!x.image&&!x.caption));await b.eval('Q.clearHud()');const top=await waitTop(24);assert.ok(top.top<=24,JSON.stringify(top));if(process.env.CITY_SHOTS)await b.shot(process.env.CITY_SHOTS+'-'+region+'-clear-top.png');await b.eval('Q.tick(3.2)');assert.equal((await b.eval('Q.inspect()')).on,true);await b.eval('Q.tick(.75)');assert.equal((await b.eval('Q.inspect()')).on,true);await b.eval('Q.tick(.1)');const fading=await b.eval('Q.inspect()');assert.equal(fading.on,false);assert.equal(fading.art,true);await b.eval('Q.tick(.51)');assert.equal((await b.eval('Q.inspect()')).art,false);
 }
 assert.equal(requests.length,3);
 // Normal small town and mission titles remain plain. A title matching a city name is not enough to select artwork.
 await b.eval('Q.region(null)');let q=await b.eval('Q.inspect()');assert.equal(q.title,'Sutherland');assert.ok(q.on&&!q.art&&q.titleWidth>1);await b.eval('Q.clear();Q.plain()');q=await b.eval('Q.inspect()');assert.equal(q.title,'Mission passed');assert.ok(q.on&&!q.art);await b.eval('Q.clear()');
 // Load failure must leave readable text, unaffected duration, no retry/freeze. Reduced motion disables transition.
 failDurban=true;await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await b.eval("Q.region('durban')");await b.sleep(700);q=await b.eval('Q.inspect()');assert.equal(q.title,'Durban');assert.ok(q.on&&!q.art&&q.titleWidth>1&&!q.src);assert.ok(q.transition.split(',').every(n=>parseFloat(n)<=.01),q.transition);assert.equal(requests.length,4);await b.eval('Q.clear()');
 // Existing panel/pause queue semantics: no card over an open phone, and no extra arrival when it closes.
 await b.eval("Q.phone(true);Q.region('capetown')");q=await b.eval('Q.inspect()');assert.ok(!q.on&&q.pending===1);await b.eval('Q.phone(false);Q.tick(.1)');check(await shown(),'Cape Town','cape-town.webp',[2172,724]);await b.eval('Q.phone(true);Q.tick(.1)');assert.equal((await b.eval('Q.inspect()')).on,false);
 assert.deepEqual(b.errors,[]);console.log('PASS all three transparent arrival stickers, decoded alpha, day/night overlays, no same-region replay, fallback, mobile fit, accessibility and phone queue');
}finally{b.close();}
