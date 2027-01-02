// Native Orchard panel + real mapped depot/recipient + protected Goods.
// Full-world character collection animation is proved by physical-samples fixture.
import {build} from 'esbuild';
import {launch} from './cdp.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const data=readFileSync('data/world/za/johannesburg/t_-3_-6.json'),man=JSON.parse(readFileSync('data/world/za/manifest.json'));
assert.equal(createHash('sha256').update(data).digest('hex'),man.regions.johannesburg.tiles['-3_-6'].sha256);
const entry=`
import {CargoBusiness} from './projects/templates/open-world/cargo-business.js';
import {Goods} from './projects/templates/open-world/goods.js';
import {writeCheckpoint} from './projects/templates/open-world/local-checkpoint.js';
import {Deeds} from './projects/templates/open-world/deeds.js';
import {Indoors} from './projects/templates/open-world/indoors.js';
import {frontages} from './projects/templates/open-world/yards.js';
import {HeightField} from './projects/templates/open-world/terrain.js';
import {RoadGraph} from './projects/templates/open-world/roads.js';
import {BuildingIndex} from './projects/templates/open-world/buildings.js';
import {Stalls} from './projects/templates/open-world/stalls.js';
import {ownedStoryHouse} from './projects/templates/open-world/chapter-one.js';
import {HomeComputer} from './projects/templates/open-world/home-computer.js';
import {PROFILE} from './ui/mzanzi-state.js';
const data=await(await fetch('/tile.json')).json(),hf=new HeightField(data),key='-3_-6',H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x+3000)),Math.max(0,Math.min(1000,z+6000)));
sessionStorage.setItem(PROFILE,JSON.stringify({mode:'roam',city:'joburg',kind:'sienna',name:'Sienna'}));
const life={data:JSON.parse(localStorage.getItem('life')||'null')||{me:{}},saveEntry(){return {key:'life',value:this.data}},save(){localStorage.setItem('life',JSON.stringify(this.data));return true;},setNav(p){this.nav=p;}},record=JSON.parse(localStorage.getItem('play')||'null')||{credits:150000,completed:0,best:{}},goods=new Goods(life.data.me.goods||={});life.daily={goods,me:life.data.me,own:{pick:0},spend(n){if(record.credits<n)return false;record.credits-=n;return true;}};
const graph=new RoadGraph();graph.addTile(key,data,-3000,-6000);const bi=new BuildingIndex();bi.addTile(key,data,-3000,-6000,1000);
const tile={key,data,hf,lots:frontages(data,false),ox:-3000,oz:-6000,tx:-3,tz:-6,stations:[],state:'ready',dens:true};
const w={active:true,ready:true,mode:'play',regionKey:'johannesburg',a:{fx:{play(){}},ui:{modalOpen:()=>false},input:{keys:new Set()}},life,walker:{x:0,y:0,z:0},driving:false,tour:{},graph,bi,T:1000,origin:{x:0,z:0},heightAt:H,groundAt:H,pavement:(x,z,h)=>h,surface:{vegetationOk:()=>true},tilePending:()=>false,tileAt:()=>tile,frame:{toLatLon(x,z){return {lat:x,lon:z}}},wilds:{chunks:new Map()},tiles:new Map([[key,tile]]),play:{record,close(){},refresh(){},saveEntry(){return {key:'play',value:record}}},brawl:{held:false,aiming:false},say(t){document.querySelector('#message').textContent=t;},manualSave(){return writeCheckpoint([this.play.saveEntry(),life.saveEntry()],localStorage)}};
const shell=w.shell={w,el:document.querySelector('#screen'),card(){},paused:false};
const s=Object.assign(Object.create(Stalls.prototype),{w,tiles:new Map()});s.tiles.set(tile,s.plan(tile));life.stalls=s;life.w=w;w.indoors=Object.assign(Object.create(Indoors.prototype),{w,cache:new Map(),log:()=>({took:{},open:0})});w.indoors.deeds=Object.assign(Object.create(Deeds.prototype),{w,i:w.indoors});life.business=new CargoBusiness(life);const c=new HomeComputer(shell);
if(!life.data.me.deeds?.length)w.indoors.deeds.buy(ownedStoryHouse(w));
const show=()=>{w.home={};if(!c.el)c.mount();c.opened=true;c.el.hidden=false;c.show('operations');};
const go=()=>{c.close(false);w.home=null;const t=life.business.target();if(t)Object.assign(w.walker,{x:t.x,y:H(t.x,t.z),z:t.z});return t;};
show();
window.Q={show,go,collect:()=>life.business.collect(),deliver:()=>life.business.deliver(),status(){const b=life.business,r=b.run;return {deed:b.data.depot,stage:r?.stage||null,item:b.item()?.id||null,at:b.item()?.at||null,fee:r?.fee||0,credits:record.credits,ledger:b.ledger,text:c.window.innerText};}};
`;
const bundle=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const b=await launch({width:1000,height:700,request(q,r){if(q.url==='/contract'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0;background:#222}#screen{position:fixed;inset:0}</style><p id="message"></p><main id="screen"></main><script type="module" src="/entry.js"></script>');return true;}if(q.url==='/entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(bundle);return true;}if(q.url==='/tile.json'){r.writeHead(200,{'content-type':'application/json'});r.end(data);return true;}return false;}});
try{
 assert.ok(await b.open('/contract','!!window.Q'),JSON.stringify(b.errors));
 assert.match((await b.eval('Q.status()')).text,/Depot dispatch/);
 await b.eval('document.querySelector("[data-bree^=\\"business:depot:\\"]").click()');
 assert.ok((await b.eval('Q.status()')).deed);
 await b.eval('document.querySelector("[data-bree=\\"business:book\\"]").click()');
 let s=await b.eval('Q.status()');assert.equal(s.stage,'stored');assert.ok(s.at.startsWith('contract-storage:'));const id=s.item,fee=s.fee,cash=s.credits;
 assert.equal((await b.eval('Q.collect()')).ok,false,'computer cannot collect remotely or indoors');
 assert.equal((await b.eval('Q.go()')).phase,'collect');assert.ok((await b.eval('Q.collect()')).ok);
 await b.eval('Q.show()');assert.equal((await b.eval('Q.status()')).item,id);
 // Actual fresh page initialization reloads the carried Goods and receipt.
 assert.ok(await b.open('/contract','!!window.Q'),JSON.stringify(b.errors));s=await b.eval('Q.status()');assert.equal(s.stage,'carried');assert.equal(s.item,id);
 assert.equal((await b.eval('Q.go()')).phase,'deliver');assert.ok((await b.eval('Q.deliver()')).ok);assert.equal((await b.eval('Q.deliver()')).ok,false);
 await b.eval('Q.show()');s=await b.eval('Q.status()');assert.equal(s.stage,'complete');assert.equal(s.credits,cash+fee);assert.equal(s.item,null);assert.equal(s.ledger.done,1);
 assert.deepEqual(b.errors,[]);console.log('PASS real Depot UI, mapped deed+recipient, native Goods reload, confirmed payout once',s);
 if(process.env.BUSINESS_SHOT)await b.shot(process.env.BUSINESS_SHOT);
}finally{b.close();}
