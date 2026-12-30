// Two independent browser contexts use actual Line, Contacts and friend-message UI
// against disposable PostgreSQL, without public writes or a simulated inbox.
// PGLITE=/dir THREE_ROOT=/dir/node_modules/three/build PLAYWRIGHT_MODULE=/dir/node_modules/playwright/index.mjs CHROME_BIN=/path/chrome node tools/neural-net-friend-messages-browser.mjs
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
await db.exec("create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select null::uuid$$;");
const gated=true,codes=[];
if(gated){
 await db.exec(await fs.readFile(ROOT+'/supabase/migrations/20261230214000_neural_net_closed_alpha.sql','utf8'));
 await db.exec(await fs.readFile(ROOT+'/supabase/migrations/20261230215000_neural_net_activities.sql','utf8'));
 await db.exec(await fs.readFile(ROOT+'/supabase/migrations/20261230220000_neural_net_party_messages.sql','utf8'));
 await db.exec(await fs.readFile(ROOT+'/supabase/migrations/20261230221000_neural_net_account_identity.sql','utf8'));
 await db.exec(await fs.readFile(ROOT+'/supabase/migrations/20261230222000_neural_net_nearby_contacts.sql','utf8'));
 await db.exec(await fs.readFile(ROOT+'/supabase/migrations/20261230225000_neural_net_friend_messages.sql','utf8'));
 for(let i=0;i<2;i++){const c=randomBytes(32).toString('base64url');codes.push(c);await db.query('select neural_private.alpha_issue($1,24)',[createHash('sha256').update(c).digest('hex')]);}
}

const fixture=`<!doctype html><meta name="viewport" content="width=device-width"><style>body{font:16px system-ui;padding:12px}button{min-width:44px;min-height:44px;margin:4px}li{margin-bottom:8px}button:focus{outline:3px solid #b9472a}.nn-contact-title{display:block}.nn-contact-title small{display:block}.nn-contact-actions{display:flex;flex-wrap:wrap}[hidden]{display:none}</style><script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script>
<main><section><h2>On the line</h2><ul id="roster"></ul></section><section><h2>Friends and requests</h2><div id="contacts"></div></section><section id="messages" aria-live="polite"></section><section id="mail"></section></main>
<script type="module">
import {Line} from '/projects/templates/neural-net/line.js';
import {mountContacts,friendAction} from '/projects/templates/neural-net/contacts.js';
import {mountFriendMessages} from '/projects/templates/neural-net/friend-messages.js';
const name=new URL(location.href).searchParams.get('name'), rand=()=>crypto.randomUUID().replaceAll('-','');
const key=localStorage.getItem('test-key')||rand();localStorage.setItem('test-key',key);
const g={phase:'in',sector:'street',id:null,roster:[],meRow:null,keys:new Set(),corner:()=>-1}, el=(tag,txt)=>{const b=document.createElement(tag);b.textContent=txt;return b;};const notes=document.querySelector('#messages'),received=[];
let line,cleanup,mailOff,loop;
const b=(text,fn)=>{const e=el('button',text);e.onclick=fn;return e;};
const hud={g,note:t=>notes.append(el('p',t)),dial:()=>{},root:document.body,peopleList(){
 this.contactsDraw?.();const list=document.querySelector('#roster');list.replaceChildren();
 for(const p of g.roster.filter(p=>p.id!==g.id)){const li=el('li',p.name+' · ');li.dataset.peer=p.id;const a=friendAction(this,p);if(a)li.append(a);list.append(li);}
}};
g.hud=hud;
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
function stop(){clearInterval(loop);cleanup?.();mailOff?.();line?.close();}
async function open(){
 const net={url:location.origin+'/rpc/neural_beat',key:'fixture'};line=g.net=new Line({net,hello:()=>({k:'hello',v:2,key,tab:line.me.tab,name,avatar:'casual',tint:'#c8342c'}),me:{key,tab:rand()},on:receive,status:t=>{if(t)hud.note(t)},store:{get:k=>memory.get(k),set:(k,v)=>memory.set(k,v)}});await line.open();
 document.querySelector('#contacts').replaceChildren();cleanup=mountContacts(hud,document.querySelector('#contacts'));loop=setInterval(()=>line.step(0.04),40);return true;
}
window.fixture={g,received,open,stop,get line(){return line;},send:m=>line.send(m),refresh:()=>{line.contacts.next=0;line.contacts.tick();},openMail:()=>{mailOff?.();mailOff=mountFriendMessages(g,document.querySelector('#mail'));},closeMail:()=>{mailOff?.();mailOff=null;}};
await open();
</script>`;
let q=Promise.resolve(), publicWrites=0, calls=0, unavailable=false;
const server=http.createServer((r,w)=>{
 if(r.method==='POST'&&/^\/rpc\/neural_(beat|contacts|party_messages|activity|friend_messages)$/.test(r.url)){
   let buf='';r.on('data',d=>buf+=d);r.on('end',()=>{q=q.then(async()=>{try{
     const p=JSON.parse(buf).p, social=r.url.endsWith('contacts'), party=r.url.endsWith('party_messages');
     if(social&&unavailable){w.writeHead(404,{'content-type':'application/json'});return w.end('{}');}
     const result=r.url.endsWith('friend_messages')?(await db.query('select public.neural_friend_messages($1::jsonb) r',[JSON.stringify(p)])).rows[0].r:r.url.endsWith('activity')?(await db.query('select public.neural_activity($1::jsonb) r',[JSON.stringify(p)])).rows[0].r:party?(await db.query('select public.neural_party_messages($1::jsonb) r',[JSON.stringify(p)])).rows[0].r:social?(await db.query('select public.neural_contacts($1::jsonb) r',[JSON.stringify(p)])).rows[0].r:await beat(p);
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

 await Promise.all([A.getByRole('button',{name:'Add Moss as a friend'}).waitFor(),B.getByRole('button',{name:'Add Ines as a friend'}).waitFor()]);
 const idA=await A.evaluate(()=>fixture.line.id),idB=await B.evaluate(()=>fixture.line.id);
 assert.notEqual(idA,idB);
 await A.getByRole('button',{name:'Add Moss as a friend'}).click();
 await B.evaluate(()=>fixture.refresh());
 await B.getByRole('button',{name:'Accept Ines'}).waitFor(); await B.getByRole('button',{name:'Accept Ines'}).click();
 await Promise.all([A.getByRole('button',{name:'Remove friend Moss'}).waitFor(),B.getByRole('button',{name:'Remove friend Ines'}).waitFor()]);
 assert.equal(await A.locator('.nn-contact-title small').textContent(),'Online');
 console.log('ok browser reciprocal friend UI, independent principals, phone and desktop');

 assert.equal(await A.locator('.nn-friend-mail').count(),0);
 await A.evaluate(()=>fixture.openMail());await A.getByLabel('Choose a friend').selectOption(idB);
 await wait(A,()=>fixture.line.friendMessages.ready);
 await B.evaluate(()=>fixture.stop());await wait(A,()=>fixture.line.contacts.records.some(x=>x.state==='friend'&&!x.online),26000);
 await A.getByLabel('Message',{exact:true}).fill('A private note from Ines');await A.getByRole('button',{name:'Send message'}).click();
 await A.getByText('A private note from Ines',{exact:true}).waitFor();assert.equal(await A.getByText('Message saved.',{exact:true}).count(),1);
 await B.reload();await wait(B,()=>fixture.line.contacts.ready&&fixture.line.contacts.records.some(x=>x.state==='friend'),26000);assert.equal(await B.evaluate(()=>fixture.line.id),idB);
 await B.evaluate(()=>fixture.openMail());await B.getByLabel('Choose a friend').selectOption(idA);await B.getByText('A private note from Ines',{exact:true}).waitFor();
 assert.equal(await B.locator('.fm-message.mine').count(),0);
 await B.getByLabel('Message',{exact:true}).fill('Reply from Moss');await B.getByRole('button',{name:'Send message'}).click();await A.getByText('Reply from Moss',{exact:true}).waitFor();
 assert.equal(await A.evaluate(()=>fixture.received.some(m=>m.k==='say'&&m.text==='Reply from Moss')),false);
 await A.locator('.fm-message.mine').getByRole('button',{name:'Remove',exact:true}).click();await wait(B,()=>!document.querySelector('.fm-history')?.textContent.includes('A private note from Ines'));
 await A.evaluate(()=>fixture.closeMail());assert.equal(await A.locator('.nn-friend-mail').count(),0);assert.equal(await A.evaluate(()=>fixture.line.friendMessages.rows.length),0);
 await B.evaluate(id=>fixture.send({k:'block',id}),idA);await wait(B,()=>!fixture.line.friendMessages.peer,22000);
 await A.evaluate(()=>fixture.openMail());await wait(A,()=>fixture.line.contacts.ready&&fixture.line.contacts.records.length===0,26000);assert.equal(await A.getByLabel('Choose a friend').locator('option').count(),1);
 assert.equal((await db.query('select count(*)::int n from neural_private.friend_messages')).rows[0].n,0);
 assert.deepEqual(errors,[]);assert.equal(publicWrites,0);
 console.log('verified',calls,'disposable RPCs: native private friend message UI, offline send/rejoin, reply, own deletion, app teardown, reciprocal block purge. Zero page errors/public writes.');
}finally{await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));await db.close();}
