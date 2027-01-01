// Native localStorage/reload and real Shell dialogue button dispatch. Map
// anchors are real packed road geometry; player positions are test-controlled.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import {browser} from './neural-net-play.mjs';
const fixture=`
import {chapterData,chapterStaff,chapterTalk,chapterEvent,CHAPTER_HOME} from './projects/templates/open-world/chapter-one.js';
import {Life} from './projects/templates/open-world/life.js';
import {Shell} from './projects/templates/open-world/shell.js';
import {RoadGraph} from './projects/templates/open-world/roads.js';
import {BuildingIndex} from './projects/templates/open-world/buildings.js';
import {PROFILE} from './ui/mzanzi-state.js';
sessionStorage.setItem(PROFILE,JSON.stringify({mode:'story',city:'joburg',kind:'sienna',name:'Sienna'}));
const tile=await(await fetch('/tile.json')).json(),key='n0ise.za.life.v1';
const life=Object.create(Life.prototype),w={a:{input:{keys:new Set()}},regionKey:'johannesburg',origin:{x:0,z:0},walker:{},brawl:{},graph:new RoadGraph(),bi:new BuildingIndex(),life,play:{record:{credits:120},close(){this.panel=null;document.querySelector('#talk').hidden=true;}},say(){},talkcam:{shot(){}}};
life.w=w;w.graph.addTile(CHAPTER_HOME.tile,tile,-3000,-6000);w.bi.addTile(CHAPTER_HOME.tile,tile,-3000,-6000);
if(!localStorage.getItem(key)){life.data={me:{chapterOne:{v:1,house:CHAPTER_HOME.id,phase:0}},done:{},towns:{},cities:{},cases:{}};life.save();}else life.load();
const shell=w.shell=Object.assign(Object.create(Shell.prototype),{w,clearTop(){},pause(){},card(n,t){document.querySelector('#card').textContent=n+' '+t;},$: {talk:document.querySelector('#talk'),key:document.querySelector('#key')}});
document.addEventListener('click',e=>{const b=e.target.closest('button[data-z]');if(b)shell.act(b.dataset.z);});
window.events=()=>{for(const k of ['food','outfit','rode'])chapterEvent(w,k);};
window.meet=()=>{const [o]=chapterStaff(w);if(!o)return false;o.ac={state:'free',pos:{x:o.x,z:o.z}};Object.assign(w.walker,{x:o.x,z:o.z});chapterTalk(w,o);return true;};
window.state=()=>({phase:chapterData(life).phase,food:chapterData(life).food,body:document.querySelector('#talk').textContent,card:document.querySelector('#card').textContent});
window.ready=true;
`;
const js=await build({stdin:{contents:fixture,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const tile=await fs.readFile('data/world/za/johannesburg/t_-3_-6.json');
const server=createServer((q,r)=>{if(q.url==='/entry.js')return r.setHeader('Content-Type','text/javascript').end(js.outputFiles[0].contents);if(q.url==='/tile.json')return r.end(tile);r.end('<!doctype html><main><section id="talk" hidden role="dialog"></section><span id="key"></span><aside id="card"></aside></main><script type="module" src="/entry.js"></script>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const B=await browser({software:true,w:640,h:420});
try{
 const p=await B.page('http://127.0.0.1:'+server.address().port+'/?mzanzi=1','window.ready');
 await p.eval('events()');assert.equal((await p.eval('return state()')).phase,1);
 assert.ok(await p.eval('return meet()'));assert.match((await p.eval('return state()')).body,/Nandi/);
 await p.eval('document.querySelector("button[data-z]").click()');assert.equal((await p.eval('return state()')).phase,2);
 await p.eval('location.reload()').catch(()=>{});await p.until('window.ready',10000);assert.equal((await p.eval('return state()')).phase,2);
 assert.ok(await p.eval('return meet()'));assert.match((await p.eval('return state()')).body,/Maseko/);
 await p.eval('document.querySelector("button[data-z]").click()');assert.equal((await p.eval('return state()')).phase,3);
 assert.equal(p.errors.length,0,p.errors.join('\n'));console.log(await p.eval('return state()'));
}finally{await B.close();server.close();}
