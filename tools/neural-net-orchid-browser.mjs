// Real source Game.use + Hud.orchid, original apartment Film/Rapier geometry,
// real Workshop IndexedDB + private compile. Two viewport sizes, local only.
import {browser} from './neural-net-play.mjs';import {build} from 'esbuild';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {Game} from './projects/templates/neural-net/game.js';
import {Hud} from './projects/templates/neural-net/hud.js';
import {HUD_STYLE} from './projects/templates/neural-net/hud-style.js';
import {WorkshopStore} from './projects/templates/neural-net/workshop.js';
import {resolve} from './projects/templates/neural-net/worlds.js';
import {Paint} from './projects/templates/neural-net/paint.js';
import {Contacts} from './projects/templates/neural-net/contacts.js';
import {PartyChat} from './projects/templates/neural-net/party-chat.js';
import {FriendMessages} from './projects/templates/neural-net/friend-messages.js';
const noop=()=>{}, root=document.createElement('div');root.className='nn';const style=document.createElement('style');style.textContent=HUD_STYLE;root.append(style);document.body.append(root);
const g=window.g=Object.assign(Object.create(Game.prototype),{phase:'in',sector:'home:fixture123',time:2,opt:{calm:true},keys:new Set(),vel:new THREE.Vector3(),pos:new THREE.Vector3(-1.9,0,2.2),me:{name:'Fixture',avatar:'human',tint:'#efe3c2'},mine:{home:'fixture123',items:[]},rooms:new Map([['fixture123',{mine:true,things:[{p:'crystal2',x:2,y:0,z:3,r:0,s:.5}]}]]),looks:new Map(),snaps:[],bodies:new Map(),world:{},roster:[],sound:{play:noop,vol:{}},net:{send:noop,close:noop},night:{see:noop},workshop:new WorkshopStore(),where:null,arr:null,link:null});
const peerId='123456abcdef',meId='abcdef123456',calls=[];
const line=g.net={online:true,live:true,homes:new Map(),id:meId,party:'fixture-party',me:{key:'fixture-only-key-1234',tab:'fixture-tab'},net:{url:location.origin+'/rpc/neural_beat',key:'fixture'},q:[],people:new Map([[peerId,{sector:g.sector,buf:[{x:-2,y:0,z:2.2}]}]]),here:{sector:g.sector,x:-1.9,y:0,z:2.2,stay:false},principal:()=>({account:true}),requestHeaders:async()=>({'content-type':'application/json'}),close:noop,send:m=>{calls.push(m);if(m.k==='party'&&m.op==='stay')line.here.stay=!!m.on;if(m.k==='party'&&m.op==='leave'){line.party=null;g.meRow.party=null;}}};
line.contacts=new Contacts(line);line.partyChat=new PartyChat(line);line.friendMessages=new FriendMessages(line);
g.id=meId;g.meRow={id:meId,party:line.party};g.roster=[{id:peerId,name:'Fixture friend',sector:g.sector,party:line.party}];
window.socialCalls=calls;setInterval(()=>{line.contacts.tick();line.partyChat.tick();line.friendMessages.tick();},400);
const hud=g.hud=Object.assign(Object.create(Hud.prototype),{g,root,ask:noop,lineState:noop,talk:noop,note:noop,arrange:()=>{window.arranged=true;}});
let renderer,cam,paint,P;
window.buildApartment=async()=>{
 renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(innerWidth,innerHeight);document.body.insertBefore(renderer.domElement,root);
 g.realms=new Realms({renderer});cam=new THREE.PerspectiveCamera(56,innerWidth/innerHeight,.1,800);paint=new Paint(renderer);paint.size(innerWidth,innerHeight);P=await g.realms.open(g.sector);P.world.step();
 g.pos.y=P.floor(g.pos.x,g.pos.z,1.4);cam.position.set(-1.75,1.7,2.65);cam.lookAt(-4.4,1.26,2.2);
 for(let i=0;i<12;i++)P.update(.016,1+i*.016,{camera:cam,tall:innerHeight,p:g.pos});
 paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,cam);
 return {floor:g.pos.y,tri:P.film.counts.triangles,screen:P.glass.list.some(q=>q.s.what==='orchid'&&q.s.drawn),terminal:P.w.things.desk.act};
};
window.openTerminal=(near=true)=>{g.pos.x=near?-1.9:1.6;g.pos.z=near?2.2:5;const w=resolve(g.sector);g.touch(w,P||{made:true,local:[]});if(g.hint?.id==='desk')g.use();return {hint:g.hint?.id,open:!!hud.dialEl};};
window.house=()=>JSON.stringify([...g.rooms]);
window.preparePreview=async()=>{const draft=g.workshopUIState.draft;const q=await g.prepareWorkshop(draft);const p=g.realms.get(q.id);return {id:q.id,tri:p.film.counts.triangles,workshop:p.w.workshop,shape:p.w.spec().things.at(-1)?.shape};};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const desktop=(await build({entryPoints:['src/desktop/main.js'],bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const requests=[];
const s=createServer(async(q,r)=>{const f=new URL(q.url,'http://localhost').pathname;
try{
 if(q.method==='POST'&&/^\/rpc\/neural_(contacts|party_messages|friend_messages)$/.test(f)){
  let raw='';for await(const c of q)raw+=c;const p=JSON.parse(raw).p;requests.push({path:f,p});
  let d;
  if(f.endsWith('contacts'))d={available:true,contacts:[{id:'123456abcdef',name:'Fixture friend',state:'friend',online:true}]};
  else if(f.endsWith('party_messages'))d={available:true,party:'fixture-party',cursor:'1',messages:p.message?[{n:'2',name:'Fixture',text:p.message}]:[{n:'1',name:'Fixture friend',text:'Party fixture'}]};
  else d={available:true,peer:'123456abcdef',messages:p.op==='send'?[{id:'2',mine:true,text:p.text,sent:new Date().toISOString()}]:[{id:'1',mine:false,text:'Friend fixture',sent:new Date().toISOString()}]};
  return r.setHeader('Content-Type','application/json').end(JSON.stringify(d));
 }
 if(f==='/')return r.setHeader('Content-Type','text/html').setHeader('Content-Security-Policy',"frame-src 'self'").end('<style>body{margin:0;background:#161822}</style><script type="module" src="./orchid.bundle.js"></script>');
 if(f==='/orchid.bundle.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);
 if(f==='/assets/desktop.js')return r.setHeader('Content-Type','text/javascript').end(desktop);
 if(f==='/desktop.html')return r.setHeader('Content-Type','text/html').end(await readFile('desktop.html'));
 if(!/^\/(?:ui\/[a-zA-Z0-9_.-]+|assets\/[a-zA-Z0-9_./-]+|filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js)|neural\/[a-zA-Z0-9_./-]+)$/.test(f)||f.includes('..'))return r.writeHead(404).end();
 const file=f.startsWith('/ui/')||f.startsWith('/assets/')?f.slice(1):'assets'+f;
 r.setHeader('Content-Type',f.endsWith('.wasm')?'application/wasm':f.endsWith('.json')?'application/json':f.endsWith('.glb')?'model/gltf-binary':f.endsWith('.css')?'text/css':f.endsWith('.jpg')?'image/jpeg':f.endsWith('.svg')?'image/svg+xml':'text/javascript');r.end(await readFile(file));
}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+s.address().port;
for(const [label,w,h] of [['desktop',1280,800],['phone',390,844]].filter(([mode])=>!process.argv.includes('--phone')&&!process.argv.includes('--desktop')||process.argv.includes('--'+mode))){
 const b=await browser({software:true,w,h});try{
  const p=await b.page(url,'typeof openTerminal==="function"');
  if(label==='desktop'){const q=await p.eval('return await buildApartment()');console.log('actual apartment',q);assert.ok(q.tri>100000&&q.screen&&q.terminal==='orchid');await p.shot('/tmp/nn-orchid-apartment.jpg');}
  const roomState=JSON.stringify({v:1,wall:3,prefs:{dark:true},notes:[{id:'room-only',name:'Room note',text:'Preserve',updated:1}],windows:[],recent:[]});
  await p.eval(`localStorage.setItem('n0ise.desktop',${JSON.stringify(roomState)})`);
  const before=await p.eval('return house()');assert.equal((await p.eval('return openTerminal(false)')).open,false);
  assert.deepEqual(await p.eval('return openTerminal(true)'),{hint:'desk',open:true});await p.shot('/tmp/nn-orchid-'+label+'.jpg');
  await p.until(`document.querySelector('.orchid-desktop')?.contentWindow?.N0Desktop?.apps?.some(a=>a.id==='nn-web')`,30000);
  const geometry=await p.eval(`const q=document.querySelector('.orchid-shell'),r=q.getBoundingClientRect(),f=q.querySelector('iframe');return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,apps:f.contentWindow.N0Desktop.apps.map(a=>a.id),state:f.contentWindow.N0Desktop.state()}`);
  assert.ok(geometry.left>=0&&geometry.right<=w+.5&&geometry.top>=0&&geometry.bottom<=h+.5);assert.ok(geometry.apps.includes('nn-people')&&geometry.apps.includes('nn-messages')&&geometry.apps.includes('3d')&&!geometry.apps.includes('afterhours'));
  assert.ok(!geometry.state.notes.some(n=>n.id==='room-only'));
  await p.eval(`window.postMessage({type:'n0.desktop.neural-open',app:'nn-web',request:crypto.randomUUID()},location.origin)`);
  await p.eval('await new Promise(r=>setTimeout(r,150))');assert.equal(await p.eval(`return document.querySelector('.orchid-native').hidden`),true);
  await p.shot('/tmp/nn-orchard-desktop-'+label+'.jpg');
  const open=id=>p.eval(`const f=document.querySelector('.orchid-desktop'),b=f.contentDocument.querySelector('[data-app="'+${JSON.stringify(id)}+'"]');if(!b)f.contentWindow.N0Desktop.open(${JSON.stringify(id)});else b.click()`);
  const click=t=>p.eval(`const e=[...document.querySelectorAll('.orchid-shell button')].find(n=>n.textContent===${JSON.stringify(t)}&&!n.disabled);if(!e)throw Error('Missing '+${JSON.stringify(t)});e.click()`);
  const back=()=>click('Back to desktop');
  await open('nn-web');await p.until(`document.querySelector('.orchid-web')`);await p.eval(`const i=document.querySelector('.orchid-web input');i.value='South African plants';document.querySelector('.orchid-address-form').requestSubmit()`);
  assert.equal(await p.eval(`return new URL(document.querySelector('.orchid-web-result a').href).searchParams.get('q')`),'South African plants');
  await p.eval(`const i=document.querySelector('.orchid-web input');i.value='https://youtu.be/AbCdEfGhI_j';document.querySelector('.orchid-address-form').requestSubmit()`);await click('Open embedded video');
  const video=await p.eval(`const f=document.querySelector('.orchid-web-result iframe');return {src:f.src,allow:f.allow,sandbox:f.getAttribute('sandbox'),external:document.querySelector('.orchid-web-result a').href}`);
  assert.match(video.src,/youtube-nocookie\.com\/embed\/AbCdEfGhI_j\?autoplay=0/);assert.ok(!video.allow.includes('autoplay'));assert.ok(!video.sandbox.includes('top-navigation'));assert.match(video.external,/youtube\.com\/watch/);
  await p.shot('/tmp/nn-orchard-web-'+label+'.jpg');await back();assert.equal(await p.eval(`return !!document.querySelector('.orchid-web-result iframe')`),false);
  await open('nn-people');await p.until(`document.querySelector('.nn-contact-list')?.textContent.includes('Fixture friend')`);await p.shot('/tmp/nn-orchard-people-'+label+'.jpg');await back();
  await open('nn-party');await p.until(`document.querySelector('.orchid-chat-log')?.textContent.includes('Party fixture')`);await p.eval(`const x=document.querySelector('.orchid-chat-form textarea');x.value='Only fixture party';x.dispatchEvent(new Event('input'));document.querySelector('.orchid-chat-form').requestSubmit()`);await p.until(`document.querySelector('.orchid-chat-log')?.textContent.includes('Only fixture party')`);await p.shot('/tmp/nn-orchard-party-'+label+'.jpg');await back();
  await open('nn-messages');await p.until(`document.querySelector('.nn-friend-mail select')?.options.length>1`);
  await p.eval(`const x=document.querySelector('.nn-friend-mail select');x.value='123456abcdef';x.dispatchEvent(new Event('change'))`);await p.until(`document.querySelector('.fm-history')?.textContent.includes('Friend fixture')`);
  await p.eval(`const x=document.querySelector('.nn-friend-mail textarea');x.value='Only fixture friend';x.dispatchEvent(new Event('input'));document.querySelector('.nn-friend-mail form').requestSubmit()`);await p.until(`document.querySelector('.fm-history')?.textContent.includes('Only fixture friend')`);await p.shot('/tmp/nn-orchard-messages-'+label+'.jpg');await back();
  await open('nn-workshop');await p.until(`document.querySelector('.nn-workshop')`);await click('New world');await click('Add torus');
  await p.eval(`const i=[...document.querySelectorAll('.nn-workshop input')].find(i=>i.parentNode.textContent==='World name');i.value='Orchard orbit';i.dispatchEvent(new Event('change'))`);
  if(label==='desktop'){const q=await p.eval('return await preparePreview()');assert.ok(q.workshop&&q.id.startsWith('private:')&&q.tri>0&&q.shape==='torus');await click('Save notebook');await p.until(`document.querySelector('.ws-status')?.textContent.includes('Saved on')`,60000);assert.equal((await p.eval('return await g.workshop.list()'))[0].name,'Orchard orbit');}
  await click('Review this notebook');await p.until(`[...document.querySelectorAll('.nn-creator-worlds button')].some(b=>b.textContent==='Submit revision for review')`);assert.ok(await p.eval(`return [...document.querySelectorAll('.nn-creator-worlds button')].find(b=>b.textContent==='Submit revision for review').disabled`));
  await click('Power off');assert.equal(await p.eval('return !!g.hud.dialEl'),false);assert.equal(await p.eval('return house()'),before);assert.equal(await p.eval('return g.net.party'),'fixture-party');
  await p.eval('openTerminal(true)');await p.until(`document.querySelector('.orchid-desktop')?.contentWindow?.N0Desktop`);await open('nn-workshop');await p.until(`document.querySelector('.nn-workshop')`);assert.equal(await p.eval('return g.workshopUIState.draft.name'),'Orchard orbit');
  await back();await open('nn-arrange');await p.until('window.arranged');assert.equal(await p.eval('return !!g.hud.dialEl'),false);assert.equal(await p.eval('return house()'),before);assert.equal(await p.eval(`return localStorage.getItem('n0ise.desktop')`),roomState);
  console.log('PASS',label,geometry.apps);
 }finally{await b.close();}
}
assert.ok(requests.some(x=>x.path.endsWith('party_messages')&&x.p.message==='Only fixture party'));assert.ok(requests.some(x=>x.path.endsWith('friend_messages')&&x.p.text==='Only fixture friend'));s.close();
