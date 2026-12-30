// Actual authored portal in Chromium, two independent contexts, backed by disposable PostgreSQL.
// Approved copy goes through the actual Game/Realms local visit and renders a scene.
import {browser} from './neural-net-play.mjs';import {build} from 'esbuild';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {pathToFileURL} from 'node:url';import {randomUUID} from 'node:crypto';import assert from 'node:assert/strict';
if(!process.env.PGLITE)throw Error('Set PGLITE');
const {PGlite}=await import(pathToFileURL(process.env.PGLITE+'/node_modules/@electric-sql/pglite/dist/index.js').href),db=new PGlite();
await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,is_anonymous bool default false);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create schema neural_private;");
await db.exec(await readFile('supabase/migrations/20261230223000_neural_creator_worlds.sql','utf8'));const ids={A:randomUUID(),B:randomUUID()};await db.query('insert into auth.users(id) values($1),($2)',[ids.A,ids.B]);
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {Game} from './projects/templates/neural-net/game.js';
import {WorkshopStore} from './projects/templates/neural-net/workshop.js';
import {mountCreatorWorlds} from './projects/templates/neural-net/creator-worlds-ui.js';
import {putNeuralDraft} from './src/neural-handoff.js';
const who=new URLSearchParams(location.search).get('who'),session={user:{id:${JSON.stringify(ids)}[who]}},api={getAccountSession:async()=>session,onAccountChange(fn){queueMicrotask(()=>fn(session));return()=>{}},getSupabaseClient:async()=>({rpc:async(fn,{p})=>{const r=await fetch('/rpc?who='+who,{method:'POST',body:JSON.stringify(p)});return {data:await r.json(),error:null};}})};
window.confirm=()=>true;
const noop=()=>{},renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(390,320);document.body.append(renderer.domElement);const realms=new Realms({renderer});
const g=window.g=Object.assign(Object.create(Game.prototype),{realms,workshop:new WorkshopStore(),sector:'street',time:1,opt:{},net:{close:noop},keys:new Set(),vel:new THREE.Vector3(),looks:new Map(),rooms:new Map(),sound:{vol:{}},me:{avatar:'human',name:'fixture',tint:'#ffffff'},hud:{dial:noop,side:noop,talk:noop,lineState:noop,note:noop},hear(m){if(m.k==='welcome'){this.sector=m.sector;this.switching=false;this.id=m.id;}}});
const initialDoc=who==='A'?{format:'n0ise-world',instances:[{type:'cube',pos:[0,0,-3],dims:[2,2,2],material:'stone'},{type:'sphere',pos:[-3,1,-4],dims:[2,2,2]}],materials:{stone:{color:'#bd9b7d',roughness:.6}},scene:{name:'Creator garden'}}:null;
if(initialDoc){const ticket=await putNeuralDraft(initialDoc,'Native Core fixture.');location.hash='creator='+ticket;}
mountCreatorWorlds(g,document.getElementById('app'),{accountModule:async()=>api});
window.renderVisit=()=>{g.net.step(.075);const P=realms.get(g.sector),cam=new THREE.PerspectiveCamera(55,390/320,.1,200);cam.position.set(0,2,7);cam.lookAt(0,0,-2);renderer.render(P.scene,cam);document.getElementById('app').hidden=true;const out={sector:g.sector,online:g.net.online,source:g.privateWorld.creatorSource,tri:P.film.counts.triangles};g.returnFromWorkshop();g.net.step(.075);return {...out,returnSector:g.sector};};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
let serial=Promise.resolve();
const s=createServer(async(q,r)=>{try{const u=new URL(q.url,'http://localhost');if(u.pathname==='/rpc'){let b='';for await(const x of q)b+=x;const id=ids[u.searchParams.get('who')];const operation=serial.then(async()=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');const x=(await db.query('select public.neural_creator_worlds($1::jsonb) r',[b])).rows[0].r;await db.exec('reset role');return x;});serial=operation.catch(()=>{});r.setHeader('Content-Type','application/json');return r.end(JSON.stringify(await operation));}if(u.pathname==='/')return r.setHeader('Content-Type','text/html').end('<meta name="viewport" content="width=device-width,initial-scale=1"><main id="app"></main><script type="module" src="./entry.js"></script>');if(u.pathname==='/entry.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);if(!/^\/(?:filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js))$/.test(u.pathname))return r.writeHead(404).end();r.setHeader('Content-Type',u.pathname.endsWith('.wasm')?'application/wasm':'text/javascript');r.end(await readFile('assets'+u.pathname));}catch(e){r.writeHead(500).end(e.message);}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:390,h:844});
const click=async(p,t)=>{const label=JSON.stringify(t);await p.until('[...document.querySelectorAll("button")].some(b=>b.textContent==='+label+'&&!b.disabled)',15000);return p.eval('const b=[...document.querySelectorAll("button")].find(b=>b.textContent==='+label+'&&!b.disabled);if(!b)throw Error("Missing button");b.click()');};
const until=(p,t)=>p.until(`document.body.innerText.includes(${JSON.stringify(t)})`,15000);
try{
 const base='http://127.0.0.1:'+s.address().port+'/',A=await b.page(base+'?who=A','window.g&&document.querySelector(".nn-creator-worlds")'),B=await b.page(base+'?who=B','window.g&&document.querySelector(".nn-creator-worlds")');
 await until(A,'Draft received from Core and saved privately.');assert.equal(await A.eval('return (await g.workshop.list())[0].name'),'Creator garden');assert.equal(await A.eval('return location.hash'),'');await A.until('[...document.querySelectorAll("button")].some(b=>b.textContent==="Submit revision for review"&&!b.disabled)');
 await A.eval(`const i=[...document.querySelectorAll('input')].find(i=>i.parentNode.textContent==='Public creator alias');i.value='Aster';i.dispatchEvent(new Event('input'))`);await click(A,'Submit revision for review');await until(A,'Creator garden · pending');
 await click(B,'Refresh catalog');await until(B,'No approved versions returned.');assert.ok(!await B.eval('return document.body.innerText.includes("Creator garden")'));
 await serial;await db.exec('reset role');const id=(await db.query('select id from neural_private.creator_versions')).rows[0].id;await db.query("select neural_private.creator_review($1,'approved')",[id]);
 await click(B,'Refresh catalog');await until(B,'By Aster');await B.shot('/tmp/nn-creator-catalog.jpg');
 await click(B,'Visit privately');await B.until('g.privateWorld?.creatorSource&&g.privateWorld.creatorSource.id==='+JSON.stringify(id),20000);
 const q=await B.eval('return renderVisit()');assert.match(q.sector,/^private:/);assert.equal(q.online,false);assert.equal(q.source.author,'Aster');assert.equal(q.returnSector,'street');assert.ok(q.tri>10);await B.shot('/tmp/nn-creator-visit.jpg');console.log('PASS: live SQL-backed UI submits, hides pending, discovers approved author, renders actual private realm and returns',q);
 }finally{await b.close();s.close();await db.close();}
