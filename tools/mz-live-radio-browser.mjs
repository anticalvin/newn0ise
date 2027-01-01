// Native station chooser and provider-frame lifecycle against a local silent
// test player. CSP blocks all remote frames; no broadcaster is ever fetched.
import {build} from 'esbuild';import {launch} from './cdp.mjs';import assert from 'node:assert/strict';
const entry=`
import {Radio,LIVE_STATIONS} from './projects/templates/open-world/radio.js';
import {Shell} from './projects/templates/open-world/shell.js';
const src=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,'src');
Object.defineProperty(HTMLIFrameElement.prototype,'src',{...src,set(value){
  if(value.startsWith('https://iframe.iono.fm/')) { this.dataset.provider=value;src.set.call(this,'/silent-provider'); } else src.set.call(this,value);
}});
let online=true;Object.defineProperty(navigator,'onLine',{get:()=>online,configurable:true});
const w={active:true,ready:true,mode:'play',regionKey:'capetown',driving:false,brawl:{},life:{daily:{me:{radio:2}}},play:{},a:{ui:{modalOpen:()=>false},input:{keys:new Set()},fx:{sound:true,audio:null}}};
w.radio=new Radio(w);w.shell=new Shell(w);w.shell.enter();w.shell.liveRadio();
window.world=w;window.stationCount=LIVE_STATIONS.length;
window.state=()=>({count:document.querySelectorAll('[data-station^="live:"]').length,disabled:document.querySelectorAll('[data-station^="live:"]:disabled').length,status:document.querySelector('.z-station-status').textContent,marks:[...document.querySelectorAll('[data-station^=\"live:\"] .z-station-mark')].map(x=>x.textContent),currentMark:document.querySelector('.z-live-mark').textContent,choice:w.radio.liveChoice?.id,frame:!!w.radio.liveFrame,provider:w.radio.liveFrame?.dataset.provider,expanded:!document.querySelector('.z-live-panel').hidden,playing:w.radio.liveFrame?.contentDocument?.body?.dataset.started||'',eligibility:w.radio.liveEligible(),synthetic:w.radio.activeStation()});
window.offline=flag=>{online=!flag;w.shell.liveRadio();};window.tick=()=>w.shell.liveRadio();`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:1040,height:600,args:['--autoplay-policy=user-gesture-required'],request(q,r){
  if(q.url==='/fixture'){r.writeHead(200,{'content-type':'text/html','Content-Security-Policy':"default-src 'self'; style-src 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-src 'self'; connect-src 'self'"});r.end('<style>body{margin:0;background:#19222b;color:white;font:15px system-ui}canvas{width:100vw;height:100vh}</style><canvas id="c" tabindex="0"></canvas><script type="module" src="/entry.js"></script>');return true;}
  if(q.url==='/entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}
  if(q.url==='/silent-provider'){r.writeHead(200,{'content-type':'text/html'});r.end('<button id="play" onclick="document.body.dataset.started=\'yes\'">Play (silent test provider)</button>');return true;}
}});
const click=async sel=>{const p=await b.eval(`(()=>{const x=document.querySelector(${JSON.stringify(sel)});if(!x)return null;x.scrollIntoView({block:"nearest",inline:"center",behavior:"instant"});const r=x.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);assert.ok(p,sel);await b.click(...p);};
try{
 assert.ok(await b.open('/fixture','typeof state==="function"'));assert.equal((await b.eval('state()')).frame,false);
 await click('[data-z-live=toggle]');let s=await b.eval('state()');assert.equal(s.count,await b.eval('stationCount'));assert.equal(s.disabled,0);assert.equal(new Set(s.marks).size,s.count);assert.equal(s.eligibility,true);assert.equal(s.frame,false);
 if(process.env.RADIO_SHOTS)await b.shot(process.env.RADIO_SHOTS+'-dial.png');await click('[data-station="live:uct"]');await b.sleep(150);s=await b.eval('state()');assert.equal(s.choice,'uct');assert.equal(s.currentMark,'UCT');assert.equal(s.provider,'https://iframe.iono.fm/s/36?layout=mini');assert.equal(s.frame,true);assert.equal(s.expanded,true);assert.equal(s.playing,'');assert.equal(s.synthetic,null);
 await b.eval('world.a.fx.audio={state:"interrupted"};tick()');assert.equal((await b.eval('state()')).frame,true);
 // Only the user's explicit Play in the local silent player changes its state.
 const pt=await b.eval('(()=>{const f=world.radio.liveFrame,r=f.getBoundingClientRect(),p=f.contentDocument.querySelector("#play").getBoundingClientRect();return[r.x+p.x+p.width/2,r.y+p.y+p.height/2]})()');await b.click(...pt);
 assert.equal((await b.eval('state()')).playing,'yes');
 await b.eval('world.driving=true;tick();world.driving=false;tick()');assert.equal((await b.eval('state()')).playing,'yes');
 await click('[data-z-live=toggle]');await b.eval('offline(true)');s=await b.eval('state()');assert.equal(s.frame,false);assert.equal(s.disabled,s.count);assert.match(s.status,/offline/i);
 await b.eval('offline(false)');s=await b.eval('state()');assert.equal(s.disabled,0);assert.equal(s.frame,false);
 await click('[data-station="live:uct"]');await b.sleep(100);assert.equal((await b.eval('state()')).frame,true);
 await b.eval('world.shell.score.set("master",0);tick()');assert.equal((await b.eval('state()')).frame,false);
 await click('[data-z-live=toggle]');s=await b.eval('state()');assert.equal(s.disabled,s.count);assert.match(s.status,/muted/i);
 await b.eval('world.shell.score.set("master",.9);tick()');s=await b.eval('state()');assert.equal(s.disabled,0);assert.equal(s.frame,false);
 await click('[data-station="live:uct"]');await b.sleep(100);await click('[data-z-live=disconnect]');s=await b.eval('state()');assert.equal(s.frame,false);assert.equal(s.synthetic,null);assert.equal(s.choice,undefined);
 assert.deepEqual(b.errors,[]);console.log('PASS all stations selectable without an FX AudioContext, explicit silent mock Play, suspension/vehicle continuity, live offline/mute recovery, disconnect; no remote media requested');
}finally{b.close();}
