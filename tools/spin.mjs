#!/usr/bin/env node
/* Make a real n0ise 3D video from an editable project. The renderer, settings and
 * download are the same ones used in Export → Turntable. No remote page, service
 * or uploaded project: the disposable browser gets local files only. */
import fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {parseArgs} from 'node:util';
import {readProject} from '../src/model/project.js';
import {readCameraViews} from '../src/camera-views.js';
import {spinPlan} from '../src/turntable-video.js';
const require=createRequire(import.meta.url),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const usage=`node tools/spin.mjs project.n03d.zip --view "Open vault" --format portrait --edge 1920 --seconds 6 --fps 24 --out spin.webm
  --list-views    List the project's saved cameras without launching a browser.
  --view          Saved camera label; omit to use the project's saved camera.
  --format        view (default), portrait (9:16), square (1:1), wide (16:9)
  --edge          640, 1280 (default) or 1920 native pixels.
  --seconds       2, 4 (default), 6 or 8.   --fps: 12, 24 (default) or 30.
  --software      Use Chromium's software WebGL for headless machines.
  Requires the repo dependencies plus an installed Playwright/Chromium. To reuse
  existing installations, set PLAYWRIGHT_MODULE and CHROME. No auto-install.
  The default file name is <project>-spin.webm. Existing outputs aren't replaced.`;
const accept={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.wasm':'application/wasm','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
async function localAsset(route,base,rel){
 let file;
 try{file=await fs.realpath(path.resolve(base,rel));}catch{return route.fulfill({status:404,body:'Not found'});}
 if(!file.startsWith(base+path.sep)||(await fs.stat(file)).isDirectory())return route.abort();
 return route.fulfill({contentType:accept[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)});
}
async function main(){
 const {values:a,positionals}=parseArgs({allowPositionals:true,options:{
  help:{type:'boolean'},'list-views':{type:'boolean'},software:{type:'boolean'},view:{type:'string'},format:{type:'string',default:'view'},edge:{type:'string',default:'1280'},seconds:{type:'string',default:'4'},fps:{type:'string',default:'24'},out:{type:'string'}
 }});
 if(a.help){console.log(usage);return;}
 if(positionals.length!==1)throw Error(usage);
 const src=path.resolve(positionals[0]),bytes=await fs.readFile(src),{pj}=readProject(bytes);
 const views=readCameraViews(pj.cameraViews).map(v=>v.label);
 if(a['list-views']){console.log(JSON.stringify({project:path.basename(src),views},null,2));return;}
 if(a.view&&!views.includes(a.view))throw Error('Unknown saved view. Available: '+(views.join(', ')||'(none)'));
 const cfg={edge:Number(a.edge),seconds:Number(a.seconds),fps:Number(a.fps),format:a.format};
 spinPlan({...cfg,width:1440,height:900}); // validate before starting a browser
 const dest=path.resolve(a.out||path.basename(src).replace(/(?:\.n03d)?\.zip$/i,'')+'-spin.webm');
 if(!dest.toLowerCase().endsWith('.webm'))throw Error('Use a .webm output. This renderer does not write MP4 bytes.');
 try{await fs.access(dest);throw Error('Output exists; choose a new filename: '+dest);}catch(e){if(e.code!=='ENOENT')throw e;}
 let pw;try{pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');}catch{throw Error('No installed Playwright found. Supply PLAYWRIGHT_MODULE; no download was started.');}
 const three=await fs.realpath(path.join(root,'node_modules','three')),version=JSON.parse(await fs.readFile(path.join(three,'package.json'),'utf8')).version,studio=await fs.realpath(root);
 const local='http://127.0.0.1:8791',threePrefix='/npm/three@'+version+'/';
 const browser=await pw.chromium.launch({executablePath:process.env.CHROME||undefined,args:a.software?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']:[]});
 let tmp;const onStop=()=>browser.close().catch(()=>{});process.once('SIGINT',onStop);process.once('SIGTERM',onStop);
 try{
  const ctx=await browser.newContext({viewport:{width:1536,height:999},deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});
  await ctx.route('**/*',r=>{
   if(r.request().method()!=='GET')return r.abort();
   const u=new URL(r.request().url());
   if(u.origin===local){
     const parts=decodeURIComponent(u.pathname).split('/').slice(1);
     if(parts.some(x=>!x||x.startsWith('.')||x.includes('\\')))return r.abort();
     if(['assets','ui'].includes(parts[0])&&parts.length>1)return localAsset(r,path.join(studio,parts[0]),parts.slice(1).join('/'));
     if(parts.length===1&&['3d.html','touch-guard.js','version.json'].includes(parts[0]))return localAsset(r,studio,parts[0]);
   }
   if(u.origin==='https://cdn.jsdelivr.net'&&u.pathname.startsWith(threePrefix))return localAsset(r,three,decodeURIComponent(u.pathname.slice(threePrefix.length)));
   return r.abort(); // no user project, locator, image or font is sent to a service
  });
  const p=await ctx.newPage();await p.goto(local+'/3d.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__n0proj&&window.__studio,null,{timeout:60000});if(!await p.evaluate(()=>window.__renderer?.ok))throw Error('WebGL 2 unavailable. Try --software on a headless machine.');
  if(await p.locator('#launchx').isVisible())await p.locator('#launchx').click();
  // Feed the chosen file to the app's native loader without serializing an
  // entire archive into a JS string or accidentally invoking the load twice.
  await p.evaluate(()=>{const f=document.createElement('input');f.type='file';f.hidden=true;f.id='spin-cli-input';document.body.append(f);});
  const f=p.locator('#spin-cli-input');await f.setInputFiles(src);
  const report=await f.evaluate(async input=>{const r=await window.__n0proj.loadProject(new Uint8Array(await input.files[0].arrayBuffer()));input.remove();return r;});
  if(report.notLoaded?.length||report.skipped?.length||report.count!==pj.items.length)throw Error('Project did not completely reopen; no video written. '+JSON.stringify(report));
  if(a.view){await p.locator('#bSavedViews').click();await p.locator('#dialog').getByRole('button',{name:'Recall '+a.view,exact:true}).click();}
  await p.locator('#tab_export').click();const pane=p.locator('#pane_export');
  await pane.getByLabel('Framing',{exact:true}).selectOption(a.format);
  await pane.getByLabel('Long edge',{exact:true}).selectOption(a.edge);
  await pane.getByLabel('Length',{exact:true}).selectOption(a.seconds);await pane.getByLabel('Frame rate',{exact:true}).selectOption(a.fps);
  const timeout=600000,start=pane.getByRole('button',{name:'Export spin',exact:true});
  console.error('Rendering '+cfg.seconds*cfg.fps+' native frames ('+a.format+') from '+(a.view||'the project camera')+'…');
  const event=p.waitForEvent('download',{timeout});
  const failure=p.waitForFunction(()=>{const msg=document.getElementById('turntable-result')?.textContent;return msg&&!msg.startsWith('Ready:')?msg:false;},null,{timeout}).then(async m=>{throw Error(await m.jsonValue());});
  const done=Promise.race([event,failure]);done.catch(()=>{});await start.click();
  const dl=await done;tmp=await fs.mkdtemp(path.join(path.dirname(dest),'.n0ise-spin-'));const clip=path.join(tmp,'take.webm');
  await dl.saveAs(clip);await fs.copyFile(clip,dest,constants.COPYFILE_EXCL);
  console.log(JSON.stringify({output:dest,bytes:(await fs.stat(dest)).size,objects:report.count,view:a.view||null,...cfg},null,2));
 }finally{
  process.removeListener('SIGINT',onStop);process.removeListener('SIGTERM',onStop);
  if(tmp){await fs.unlink(path.join(tmp,'take.webm')).catch(()=>{});await fs.rmdir(tmp).catch(()=>{});}
  await browser.close();
 }
}
main().catch(e=>{console.error(e.message||e);process.exitCode=1;});
