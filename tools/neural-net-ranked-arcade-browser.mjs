// Real Hud + Cabinet UI, two independent browser contexts, actual native
// WebSocket room and replay verifier. World navigation is exercised by
// ordinary movement packets, not rendered in this focused browser fixture.
import {build} from 'esbuild';import {createServer} from 'node:http';import {mkdir} from 'node:fs/promises';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import {serve} from './neural-net/server.mjs';
const dir=process.argv[2]||'/tmp/nn-ranked';await mkdir(dir,{recursive:true});
const source=`
import {Hud} from './projects/templates/neural-net/hud.js';import {connect,memory} from './projects/templates/neural-net/net.js';
const name=new URLSearchParams(location.search).get('name')||'Visitor',n=()=>{},g=window.g={sector:'street',phase:'in',keys:new Set(),mine:{seen:[],items:[]},together:()=>true,roster:[],host:{close:n},sound:{play:n},vel:{set:n},stick:()=>({x:0,y:0}),hands:{x:0,y:0},link:'dialling',where:{url:window.socketURL},net:{online:true}};
g.hud=new Hud(g);let last=performance.now();
function frame(now){const dt=Math.min(.08,(now-last)/1000);last=now;g.hud.cabStep(dt);requestAnimationFrame(frame);}requestAnimationFrame(frame);
async function walk(m){let dx=-9-m.x,dz=-1.6-m.z,N=Math.ceil(Math.hypot(dx,dz)/2);for(let i=1;i<=N;i++){g.net.send({k:'move',epoch:m.epoch,x:m.x+dx*i/N,z:m.z+dz*i/N,y:0});await new Promise(r=>setTimeout(r,240));}g.hud.arcade('falling','c3');window.ready=true;}
g.net=connect({url:window.socketURL,hello:()=>({name}),status:(text,kind)=>g.link=kind,on:m=>{if(m.k==='welcome'){g.net.rankedArcade=m.rankedArcade===true;g.net.send({k:'dial',to:'arcade'});}if(m.k==='travel'&&m.sector==='arcade'){g.sector='arcade';walk(m);}if(m.k==='arcade')g.hud.cab?.rank?.receive(m);}});g.net.open();
window.solo=()=>{g.hud.arcade(null);g.net.close();g.net={online:false};g.link='alone';g.hud.arcade('falling','c3');};
window.best=()=>memory.get('arcade')||{};
`;
const {outputFiles}=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
let native;const h=createServer((req,res)=>{if(req.url==='/entry.js')return res.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);res.setHeader('Content-Type','text/html').end('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#17202a}</style><script>window.socketURL='+JSON.stringify(native.url)+'</script><script type="module" src="/entry.js"></script>');});await new Promise(r=>h.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.address().port;native=await serve({port:0,origins:[origin],files:false,quiet:true});

const {chromium}=process.env.PLAYWRIGHT_MODULE?await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE)):await import('playwright');
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const errors=[];
async function page(name,viewport){const context=await b.newContext({viewport}),p=await context.newPage();p.on('pageerror',e=>{errors.push(e.message);console.error(name,e.message);});await p.goto(origin+'/?name='+name);await p.waitForFunction(()=>window.ready,{},{timeout:30000});return p;}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:88});
try{
 const A=await page('Atlas',{width:840,height:700}),B=await page('Quill',{width:390,height:844});
 await A.waitForFunction(()=>g.hud.cab.rank.board.textContent.includes('No completed'));await B.waitForFunction(()=>g.hud.cab.rank.board.textContent.includes('No completed'));
 await B.bringToFront();await shot(B,'phone-ranked-ready');await A.bringToFront();await shot(A,'ranked-ready');
 await A.getByRole('button',{name:'Ranked Start'}).click();console.log('rank requested',await A.evaluate(()=>({pending:g.hud.cab.rank.pending,state:g.hud.cab.c.phase,status:g.hud.cab.rank.status.textContent})));
 await A.waitForFunction(()=>g.hud.cab.c.phase==='play'||g.hud.cab.c.phase==='results',{},{timeout:10000});await shot(A,'ranked-playing');
 await A.waitForFunction(()=>g.hud.cab.rank.status.textContent.includes('Verified score'),{},{timeout:20000});
 await B.waitForFunction(()=>g.hud.cab.rank.board.textContent.includes('Atlas'),{},{timeout:10000});
 const got=await A.evaluate(()=>({best:best().falling,text:g.hud.cab.rank.status.textContent}));assert.ok(got.best>0);assert.match(got.text,/Verified score/);await shot(A,'ranked-result');await B.bringToFront();await shot(B,'other-player-board');
 const rows=await B.evaluate(()=>[...g.hud.cab.rank.board.children].map(x=>x.textContent));assert.ok(rows.some(x=>x.includes('Atlas')&&x.includes(String(got.best))));
 await B.evaluate(()=>solo());assert.match(await B.evaluate(()=>g.hud.cab.rank.status.textContent),/Local scores only/);assert.equal(await B.evaluate(()=>!!g.hud.cab.rank.button.parentNode),false);await B.getByRole('button',{name:'Start',exact:true}).click();await B.waitForFunction(()=>g.hud.cab.c.phase==='results',{},{timeout:12000});assert.ok(await B.evaluate(()=>best().falling>0));await shot(B,'solo-result');
 assert.deepEqual(errors,[]);console.log('Actual independent browser Hud and Cabinet ranked result and other-player board',got,rows);
}finally{await b.close();await native.close();h.close();}
