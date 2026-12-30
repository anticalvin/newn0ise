// Two actual browser contexts, independent device identities, production Line
// transport and People panel UI, HTTP against disposable Postgres. No public
// network requests, no WebGL fixture claims; the renderer is not required here.
// PGLITE=/dir THREE_ROOT=/dir/node_modules/three/build PLAYWRIGHT_MODULE=/dir/node_modules/playwright/index.mjs CHROME_BIN=/path/chrome node tools/neural-net-contacts-browser.mjs
import http from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {network} from './neural-net-network-test.mjs';
if(!process.env.PGLITE)throw Error('Set PGLITE to a folder containing @electric-sql/pglite.');
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..'), THREE=resolve(process.env.THREE_ROOT||ROOT+'/node_modules/three/build');
const {chromium}=process.env.PLAYWRIGHT_MODULE?await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE)):await import('playwright');
const {db,beat}=await network();
await db.exec(await fs.readFile(ROOT+'/supabase/migrations/20261230213000_neural_net_contacts.sql','utf8'));
const gated=process.env.NEURAL_ALPHA==='1', codes=[];
if(gated){
 await db.exec(await fs.readFile(ROOT+'/supabase/migrations/20261230214000_neural_net_closed_alpha.sql','utf8'));
 await db.exec(await fs.readFile(ROOT+'/supabase/migrations/20261230215000_neural_net_activities.sql','utf8'));
 for(let i=0;i<2;i++){const c=randomBytes(32).toString('base64url');codes.push(c);await db.query('select neural_private.alpha_issue($1,24)',[createHash('sha256').update(c).digest('hex')]);}
}

const fixture=`<!doctype html><meta name="viewport" content="width=device-width"><style>body{font:16px system-ui;padding:12px}button{min-width:44px;min-height:44px;margin:4px}li{margin-bottom:8px}button:focus{outline:3px solid #b9472a}.nn-contact-title{display:block}.nn-contact-title small{display:block}.nn-contact-actions{display:flex;flex-wrap:wrap}[hidden]{display:none}</style><script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script>
<main><section><h2>On the line</h2><ul id="roster"></ul></section><section><h2>Friends and requests</h2><div id="contacts"></div></section><section id="survey"></section><section id="messages" aria-live="polite"></section></main>
<script type="module">
import {Line} from '/projects/templates/neural-net/line.js';
import {mountContacts,friendAction} from '/projects/templates/neural-net/contacts.js';
import {mountSurvey} from '/projects/templates/neural-net/activities.js';
import {Hands} from '/projects/templates/neural-net/hands.js';
const name=new URL(location.href).searchParams.get('name'), rand=()=>crypto.randomUUID().replaceAll('-','');
const key=localStorage.getItem('test-key')||rand();localStorage.setItem('test-key',key);
const g={phase:'in',sector:'street',id:null,roster:[],meRow:null,keys:new Set(),corner:()=>-1}, el=(tag,txt)=>{const b=document.createElement(tag);b.textContent=txt;return b;};const notes=document.querySelector('#messages'),received=[];
let line,cleanup,loop;
const b=(text,fn)=>{const e=el('button',text);e.onclick=fn;return e;};
const hud={g,note:t=>notes.append(el('p',t)),dial:()=>{},root:document.body,peopleList(){
 this.contactsDraw?.();const list=document.querySelector('#roster');list.replaceChildren();
 for(const p of g.roster.filter(p=>p.id!==g.id)){const li=el('li',p.name+' · ');li.dataset.peer=p.id;const a=friendAction(this,p);if(a)li.append(a);list.append(li);}
}};
g.hud=hud;Object.defineProperty(g,'pos',{get:()=>line?.here||{x:0,z:0}});
function receive(m){
 received.push(m);
 if(m.k==='welcome'){g.id=m.id;g.sector=m.sector;}
 if(m.k==='travel')g.sector=m.sector;
 if(m.k==='roster'){g.roster=m.players;g.meRow=m.players.find(p=>p.id===g.id);hud.peopleList();}
 if(m.k==='note')hud.note(m.text);
 if(m.k==='say')hud.note(m.text);
 if(m.k==='ask')notes.append(b('Accept travel request from '+m.name,()=>{line.send({k:'party',op:'yes',id:m.id});}));
}
const memory=new Map();
function stop(){clearInterval(loop);cleanup?.();line?.close();}
async function open(){
 const net={url:location.origin+'/rpc/neural_beat',key:'fixture'};line=g.net=new Line({net,hello:()=>({k:'hello',v:2,key,tab:line.me.tab,name,avatar:'casual',tint:'#c8342c'}),me:{key,tab:rand()},on:receive,status:t=>{if(t)hud.note(t)},store:{get:k=>memory.get(k),set:(k,v)=>memory.set(k,v)}});await line.open();
 document.querySelector('#contacts').replaceChildren();const contactOff=mountContacts(hud,document.querySelector('#contacts'));document.querySelector('#survey').replaceChildren();const surveyOff=mountSurvey(hud,document.querySelector('#survey'));cleanup=()=>{contactOff();surveyOff()};loop=setInterval(()=>line.step(0.04),40);return true;
}
window.fixture={g,received,open,stop,get line(){return line;},send:m=>line.send(m),refresh:()=>{line.contacts.next=0;line.contacts.tick();},pad:()=>new Hands(g),walk:async(x,z)=>{for(let i=0;i<500;i++){const p=line.here,d=Math.hypot(p.x-x,p.z-z);if(d<.12)break;const step=Math.min(.22,d);line.send({k:'move',x:p.x+(x-p.x)*step/d,z:p.z+(z-p.z)*step/d,y:0,yaw:0,v:4,epoch:p.epoch});await new Promise(r=>setTimeout(r,55));}line.soon(0);await new Promise(r=>setTimeout(r,1000));line.activities.next=0;line.activities.tick();}};
await open();
</script>`;
let q=Promise.resolve(), publicWrites=0, calls=0, unavailable=false;
const server=http.createServer((r,w)=>{
 if(r.method==='POST'&&/^\/rpc\/neural_(beat|contacts|activity)$/.test(r.url)){
   let buf='';r.on('data',d=>buf+=d);r.on('end',()=>{q=q.then(async()=>{try{
     const p=JSON.parse(buf).p, social=r.url.endsWith('contacts');
     if(social&&unavailable){w.writeHead(404,{'content-type':'application/json'});return w.end('{}');}
     const result=r.url.endsWith('activity')?(await db.query('select public.neural_activity($1::jsonb) r',[JSON.stringify(p)])).rows[0].r:social?(await db.query('select public.neural_contacts($1::jsonb) r',[JSON.stringify(p)])).rows[0].r:await beat(p);
     calls++;w.writeHead(200,{'content-type':'application/json'});w.end(JSON.stringify(result));
   }catch(e){w.writeHead(400,{'content-type':'application/json'});w.end(JSON.stringify({error:e.message}));}});});return;
 }
 if(r.method!=='GET'){publicWrites++;w.writeHead(403);return w.end();}
 if(r.url.startsWith('/?')||r.url==='/'){w.writeHead(200,{'content-type':'text/html; charset=utf-8'});return w.end(fixture);}
 const u=new URL(r.url,'http://localhost').pathname, f=u.startsWith('/vendor/')?resolve(THREE,u.slice(8)):resolve(ROOT,'.'+u);
 if(!f.startsWith(ROOT+'/')&&!f.startsWith(THREE+'/')){w.writeHead(403);return w.end();}
 fs.readFile(f).then(data=>{w.writeHead(200,{'content-type':'text/javascript'});w.end(data);}).catch(()=>{w.writeHead(404);w.end();});
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
const errors=[];
try{
 const A=await browser.newPage({viewport:{width:900,height:540}}), B=await browser.newPage({viewport:{width:390,height:844}});
 for(const p of [A,B]){p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());}
 const wait=(p,f,ms=16000)=>p.waitForFunction(f,{},{timeout:ms});
 await Promise.all([A.goto(origin+'/?name=Ines'),B.goto(origin+'/?name=Moss')]);
 if(gated){
  for(const p of [A,B]){await p.getByLabel('Private alpha invitation code').waitFor();assert.equal(await p.evaluate(()=>fixture.line.live),false);}
  assert.equal((await db.query('select count(*)::int n from neural_private.people')).rows[0].n,0);
  await A.getByLabel('Private alpha invitation code').fill('invalid_code_12345678901234567890123456');await A.getByRole('button',{name:'Join shared line'}).click();await A.getByText('Invitation unavailable or expired.',{exact:false}).waitFor();
  for(const [p,c] of [[A,codes[0]],[B,codes[1]]]){await p.getByLabel('Private alpha invitation code').fill(c);await p.getByRole('button',{name:'Join shared line'}).click();}
  console.log('ok private alpha rejects strangers, two owner-issued one-use codes activate independent browsers');
 }


 await A.getByRole('button',{name:'Invite Moss',exact:true}).waitFor();
 await A.getByRole('button',{name:'Invite Moss',exact:true}).click();
 await B.getByRole('button',{name:'Accept survey',exact:true}).click();
 for(const p of [A,B])await p.getByRole('button',{name:'Ready',exact:true}).click();
 await A.getByRole('button',{name:'Start survey',exact:true}).click();
 await Promise.all([wait(A,()=>fixture.line.activities.record?.phase==='running'),wait(B,()=>fixture.line.activities.record?.phase==='running')]);
 const pts=[[-1.2,27],[-5.4,15],[6.4,3]];
 for(let i=0;i<pts.length;i++){
   await Promise.all([A.evaluate(([x,z])=>fixture.walk(x,z),pts[i]),B.evaluate(([x,z])=>fixture.walk(x,z),pts[i])]);
   for(const p of [A,B]){await p.getByRole('button',{name:'Record this landmark'}).click();await wait(p,()=>fixture.line.activities.record?.steps>0);}
   await Promise.all([A.waitForFunction(n=>fixture.line.activities.record?.steps===n,i+1),B.waitForFunction(n=>fixture.line.activities.record?.steps===n,i+1)]);
   console.log('both clients recorded real transport checkpoint',i+1);
 }
 await Promise.all([wait(A,()=>fixture.line.activities.record?.phase==='complete'),wait(B,()=>fixture.line.activities.record?.phase==='complete')]);
 await B.reload();await wait(B,()=>fixture.line.activities.record?.phase==='complete');
 console.log('both complete, reload retains the actual shared result');
 assert.deepEqual(errors,[]); assert.equal(publicWrites,0);
 console.log('verified',calls,'database requests; zero non-fixture writes or page errors');
}finally{
 await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));await db.close();
}
