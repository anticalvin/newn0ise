/* Real Hud DOM and components without software-GPU frame loop. This is a UI
   layout fixture, not a gameplay/renderer test. No database or real account. */
import {build} from 'esbuild';import http from 'node:http';import fs from 'node:fs/promises';import {resolve,dirname} from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
const root=resolve(process.env.FIXTURE_ROOT||process.cwd()),dir=process.argv[2];await fs.mkdir(dir,{recursive:true});
const baseline=process.env.BEFORE==='1';
const {chromium}=process.env.PLAYWRIGHT_MODULE?await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE)):await import('playwright');
const entry=`
import {Hud} from './projects/templates/neural-net/hud.js';
import {Hands} from './projects/templates/neural-net/hands.js';
import {ResidenceStore} from './projects/templates/neural-net/residences.js';
const n=()=>{},g=window.g={phase:'title',sector:'street',id:'v1',me:{avatar:'human',name:'Visitor',tint:'#a7c2bd'},mylook:null,opt:{calm:false},o:{solo:true},where:null,keys:new Set(),roster:[{id:'v1',name:'Visitor',avatar:'human',sector:'street'}],mine:{seen:['street','garden','railway'],items:[],wins:0,losses:0,home:'fixture'},world:{gravity:1},net:{online:false,send:m=>{g.last=m}},residences:new ResidenceStore(),night:{s:{coins:0,rep:0,e:1,over:false,done:[0,0,0,0,0],job:null},b:{e:1,place:'street',on:false,left:90,until:200},offers:()=>[],now:()=>100,leave:n},host:{close:n},sound:{vol:{music:.5,world:.5},setVol:n},together:()=>false,muted:new Set(),dressUp:n,wear:n,remember:n,quality:n,corner:()=>-1};
const h=g.hud=new Hud(g);h.title(g.me,()=>{h.enter();g.phase='in';h.sector('street',1);h.status();h.ask('E','Take the call');});h.mode('local');
window.Hands=Hands;window.ready=true;`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:root},bundle:true,format:'esm',write:false,logLevel:'silent'});
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname;if(u==='/'){res.setHeader('Content-Type','text/html').end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui/kit.css"><link rel="stylesheet" href="/ui/tokens.css"><link rel="stylesheet" href="/ui/core-xmb.css"><style>html,body{margin:0;height:100%;overflow:hidden;background:radial-gradient(ellipse at 75% 25%,#523b47,#17232d 50%,#101820 80%)}body:after{content:"UI LAYOUT FIXTURE / NO RENDERER";position:fixed;right:20px;bottom:10px;color:#82919d;font:10px monospace}</style><script type="module" src="/fixture.js"></script>');return}if(u==='/fixture.js'){res.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);return}if(!/^\/(ui|assets\/neural)\//.test(u)||u.includes('..'))return res.writeHead(404).end();res.setHeader('Content-Type',u.endsWith('.css')?'text/css':u.endsWith('.json')?'application/json':u.endsWith('.webp')?'image/webp':'text/javascript').end(await fs.readFile(resolve(root,'.'+u)))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
try{for(const [label,w,h,touch] of [['desktop',1280,800,false],['phone',390,844,true],['compact',760,420,true]]){
 if(baseline&&label==='compact')continue;const context=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});await context.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin);await page.waitForFunction(()=>window.ready);await page.screenshot({path:dir+'/'+label+'-title.jpg',type:'jpeg',quality:92});
 const gate=await page.locator('.nn-gate').evaluate(x=>({w:x.clientWidth,sw:x.scrollWidth,h:x.clientHeight,sh:x.scrollHeight}));console.log(label,'title',gate);
 if(!baseline)assert.ok(gate.sw<=gate.w+1);
 await page.getByRole('button',{name:'Connect',exact:true}).click();await page.screenshot({path:dir+'/'+label+'-hud.jpg',type:'jpeg',quality:92});
 await page.getByRole('button',{name:'Dial',exact:true}).click();
 assert.equal(await page.getByRole('tab').count(),5);
 for(const [tab,num,parent,route] of [['Atlas','01'],['People','02'],['Workshop','03','Atlas','workshop'],['Home','04'],['Activities','05'],['Identity','06'],['Survey','07','Activities','survey'],['Settings','08','Identity','settings']]){
  await page.getByRole('tab',{name:parent||tab,exact:true}).click();if(parent)await page.locator('[data-subpage="'+route+'"]').click();await page.screenshot({path:dir+'/'+label+'-'+num+'-'+tab.toLowerCase()+'.jpg',type:'jpeg',quality:92});
  const box=await page.locator(baseline?'.nn-dial .card':'.nn-dial .nn-card').evaluate(x=>({w:x.clientWidth,sw:x.scrollWidth,h:x.clientHeight,sh:x.scrollHeight}));console.log(label,tab,box);
  if(!baseline){assert.ok(box.sw<=box.w+2,'overflow in '+tab);assert.equal(await page.getByRole('tab',{name:parent||tab,exact:true}).getAttribute('aria-selected'),'true');assert.equal(await page.getByRole('tabpanel',{name:tab,exact:true}).isVisible(),true);}
 }
 if(!baseline){
  await page.getByRole('tab',{name:'Atlas',exact:true}).click();
  const preview=page.locator('.nn-atlas-feature img');await preview.scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const x=document.querySelector('.nn-atlas-feature img');return x?.complete&&x.naturalWidth===640;});
  assert.equal(await page.locator('.nn-atlas-gallery article').count(),8);
  await page.getByRole('button',{name:'Call a new reality'}).click();assert.equal(await page.getByLabel('Address',{exact:true}).evaluate(x=>x===document.activeElement),true);
  const search=page.getByRole('searchbox',{name:'Find authored destination'});await search.fill('Second Moon');assert.equal(await page.locator('.nn-atlas-directory-list .nn-list button').count(),1);assert.match(await page.locator('.nn-atlas-directory-list').textContent(),/Second Moon/);await search.fill('no such reality xxxxxx');assert.equal(await page.getByText('No matching authored destinations.',{exact:false}).isVisible(),true);await search.fill('');
  await page.getByRole('button',{name:"Enter Charlie's",exact:true}).click();assert.deepEqual(await page.evaluate(()=>g.last),{k:'dial',to:'bar'});assert.equal(await page.locator('.nn-dial').count(),0);
  await page.getByRole('button',{name:'Dial',exact:true}).click();
  await page.getByRole('button',{name:'Close',exact:true}).first().click();assert.equal(await page.locator('.nn-dial').count(),0);
  await page.getByRole('button',{name:'Dial',exact:true}).click();await page.evaluate(()=>{const h=Object.assign(Object.create(Hands.prototype),{g,was:new Map()}),b=Array.from({length:16},()=>({pressed:false}));h.dialPad({buttons:b});b[13].pressed=true;h.dialPad({buttons:b});b[13].pressed=false;h.dialPad({buttons:b});if(!document.activeElement.closest('.nn-dial'))throw Error('No controller focus');b[1].pressed=true;h.dialPad({buttons:b});});assert.equal(await page.locator('.nn-dial').count(),0);assert.deepEqual(errors,[]);
 }
 await context.close();
}}finally{await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));}
