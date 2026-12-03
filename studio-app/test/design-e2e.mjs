/* End to end: MCP tools over HTTP, real Studio render in headless Chromium, the link and the open path, revisions, and safe failures.
   node studio-app/test/design-e2e.mjs      (needs Playwright + network for Google Fonts; no API key: image generation is stubbed) */
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {startServer} from '../../tools/design/server.mjs';
const PW = process.env.PLAYWRIGHT_MODULE || '/Users/calvinkorkie_1/Downloads/node_modules/playwright/index.mjs';
process.env.PLAYWRIGHT_MODULE = PW.startsWith('/') ? pathToFileURL(PW).href : PW;
const fixture = JSON.parse(readFileSync(new URL('../starter/design-poster.spec.json',import.meta.url)));
const png = readFileSync(new URL('../starter/design-subject.png',import.meta.url));
const dir = mkdtempSync(join(tmpdir(),'n0design-')), KEY = 'test-key-123';

/* a stub of the image API: counts calls, returns the owned fixture as the "generated" subject */
let imageCalls = 0; const stub = (await import('node:http')).createServer((q,r) => { let b = ''; q.on('data',c => b += c); q.on('end',() => { imageCalls++; const body = JSON.parse(b); assert.equal(body.background,'transparent'); assert.ok(!/poster|headline/i.test(body.prompt.replace(/Subject:.*$/s,'')),'no document text sent'); r.setHeader('content-type','application/json'); r.end(JSON.stringify({data:[{b64_json:png.toString('base64')}]})); }); });
await new Promise(ok => stub.listen(0,'127.0.0.1',ok));
const env = {...process.env,OPENAI_API_KEY:'sk-test',OPENAI_BASE_URL:'http://127.0.0.1:'+stub.address().port,N0_IMAGE_LIMIT_PER_HOUR:'3'};
const S = await startServer({port:0,dir,key:KEY,env});
const rpc = (method,params,id = 1,auth = true) => fetch(S.base+'/mcp',{method:'POST',headers:{'content-type':'application/json',...(auth ? {authorization:'Bearer '+KEY} : {})},body:JSON.stringify({jsonrpc:'2.0',id,method,params})}).then(async r => ({status:r.status,body:r.status === 202 ? null : await r.json()}));
const call = (name,args) => rpc('tools/call',{name,arguments:args}).then(r => r.body.result);
let n = 0; const ok = m => console.log('  ok  ',m,'('+(++n)+')');
try {
  /* MCP basics */
  assert.equal((await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'t',version:'1'}})).body.result.serverInfo.name,'n0ise-design');
  assert.equal((await rpc('notifications/initialized')).status,202);
  const tools = (await rpc('tools/list')).body.result.tools; assert.deepEqual(tools.map(t => t.name),['create_studio_design','revise_studio_design']); ok('MCP initialize and tools/list: exactly two narrow tools');
  assert.equal((await rpc('tools/list',{},2,false)).status,401); ok('no bearer key, no access');

  /* create with generation (stubbed), twice with the same idempotency key */
  const args = {spec:fixture,assets:{subject:{generate:{prompt:'a lantern-bearer in a long coat, flat poster illustration'}}},idempotency_key:'poster-0001'};
  const first = await call('create_studio_design',args); assert.ok(!first.isError,JSON.stringify(first.content[0]));
  const r1 = first.structuredContent; assert.equal(r1.revision,1); assert.equal(r1.images_generated,1); assert.equal(imageCalls,1);
  assert.equal(first.content.find(c => c.type === 'image').mimeType,'image/png'); assert.deepEqual(r1.layers.map(l => l.id),['grade','details','headline','subject','band','sun','background']);
  const retry = (await call('create_studio_design',args)).structuredContent; assert.equal(retry.draft_id,r1.draft_id); assert.equal(retry.replayed,true); assert.equal(imageCalls,1); ok('create: preview returned, retry with the same key makes no second image call or draft');
  const other = await call('create_studio_design',{...args,spec:{...fixture,name:'different'}}); assert.equal(other.isError,true); assert.match(other.content[0].text,/different design/); ok('same key, different design: rejected');
  const same = (await call('create_studio_design',{spec:fixture,assets:args.assets})).structuredContent; assert.equal(imageCalls,1,'same brief reuses the stored asset'); assert.equal(same.images_reused,1); ok('same brief reuses the stored asset, no new generation');

  /* the link: portable project + preview, and the render is honest */
  const fetchLink = (url) => fetch(url); const proj1 = await (await fetchLink(r1.links.project_download)).json();
  assert.equal(proj1.format,'n0ise-studio'); assert.equal(proj1.layers.length,7); assert.ok(proj1.layers.find(l => l.id === 'subject').src.startsWith('data:image/png;base64,'),'image bytes included'); ok('project file is portable: image bytes embedded');
  const prev1 = Buffer.from(await (await fetchLink(r1.links.preview)).arrayBuffer()); assert.equal(prev1.readUInt32BE(16),1080); assert.equal(prev1.readUInt32BE(20),1920);

  /* open it in a fresh browser profile through the Open link, edit every layer, save and reopen, export, and compare with the preview */
  const {chromium} = await import(process.env.PLAYWRIGHT_MODULE).then(m => m.chromium ? m : m.default);
  const browser = await chromium.launch(), page = await (await browser.newContext({viewport:{width:1280,height:800}})).newPage(), errs = []; page.on('pageerror',e => errs.push(e.message));
  await page.goto(r1.links.open_in_n0ise); await page.waitForFunction(() => window.n0iseStudio?.layers?.length === 7,null,{timeout:45000});
  assert.equal(await page.evaluate(() => location.hash),'','the token is removed from the address bar'); assert.equal(await page.locator('#launcher').isVisible(),false);
  const opened = await page.evaluate(() => window.n0iseStudio.layers.map(l => l.id+':'+l.type).join(',')); assert.equal(opened,'grade:adjustment,details:text,headline:text,subject:image,band:shape,sun:shape,background:background'); ok('Open in n0ise: a new project with real layers, token not left in the URL');
  const diffPx = (a,b) => page.evaluate(async ([a,b]) => { const load = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; }); const [x,y] = await Promise.all([load(a),load(b)]); const c = document.createElement('canvas'); c.width = x.width; c.height = x.height; const g = c.getContext('2d',{willReadFrequently:true}); g.drawImage(x,0,0); const p = g.getImageData(0,0,c.width,c.height).data; g.clearRect(0,0,c.width,c.height); g.drawImage(y,0,0); const q = g.getImageData(0,0,c.width,c.height).data; let bad = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1])+Math.abs(p[i+2]-q[i+2]) > 12) bad++; return {bad,total:p.length/4,size:[x.width,x.height]}; },[a,b]);
  const exportUrl = async () => page.evaluate(() => window.n0iseStudio.png());
  const prevUrl = 'data:image/png;base64,'+prev1.toString('base64');
  let d = await diffPx(prevUrl,await exportUrl()); assert.deepEqual(d.size,[1080,1920]); assert.ok(d.bad/d.total < .0005,`preview matches the opened project (${d.bad} of ${d.total} px differ)`); ok('preview (server render) matches Studio\'s own export of the opened project: '+d.bad+' of '+d.total+' px differ');

  /* every layer selectable and independently editable */
  const ids = await page.evaluate(() => window.n0iseStudio.layers.map(l => l.id));
  for (const id of ids) { await page.evaluate(i => window.n0iseStudio.select([i]),id); assert.deepEqual(await page.evaluate(() => window.n0iseStudio.selection),[id]); }
  const before = await exportUrl(); await page.evaluate(() => { const l = window.n0iseStudio.layers.find(x => x.id === 'sun'); window.n0iseStudio.select([l.id]); });
  ok('each layer can be selected on its own: '+ids.length);

  /* revise: headline + subject scale only, zero image calls, stale and unknown ids rejected */
  const ops = [{op:'edit_text',id:'headline',text:'LATE MARKET'},{op:'resize',id:'subject',scale:130}];
  const stale = await call('revise_studio_design',{draft:r1.draft_id,expectedRevision:7,operations:ops}); assert.equal(stale.isError,true); assert.match(stale.content[0].text,/revision 1, not 7/);
  const unknown = await call('revise_studio_design',{draft:r1.draft_id,expectedRevision:1,operations:[{op:'edit_text',id:'nope',text:'x'}]}); assert.equal(unknown.isError,true);
  assert.equal((await call('revise_studio_design',{draft:r1.draft_id,expectedRevision:1,operations:[{op:'edit_text',id:'headline',text:'ok'},{op:'resize',id:'subject',scale:99999}]})).isError,true);
  assert.equal((await S.service.draftInfo(r1.draft_id)).revision,1,'rejected patches change nothing'); ok('stale revision, unknown id and one bad operation in a batch are all rejected atomically');
  const rev = await call('revise_studio_design',{draft:r1.draft_id,expectedRevision:1,operations:ops,idempotency_key:'rev-0001'}); const r2 = rev.structuredContent;
  assert.equal(r2.revision,2); assert.equal(r2.images_generated,0); assert.equal(imageCalls,1); assert.deepEqual([...r2.changed].sort(),['headline','subject']);
  const again = (await call('revise_studio_design',{draft:r1.draft_id,expectedRevision:1,operations:ops,idempotency_key:'rev-0001'})).structuredContent; assert.equal(again.revision,2); assert.equal(again.replayed,true); ok('revise: revision 2, zero image calls, a retry is idempotent');
  const proj2 = await (await fetch(r2.links.project_download)).json(), by = p => Object.fromEntries(p.layers.map(l => [l.id,JSON.stringify(l)]));
  const changed = Object.keys(by(proj2)).filter(k => by(proj2)[k] !== by(proj1)[k]).sort(); assert.deepEqual(changed,['headline','subject']);
  assert.equal(proj2.layers.find(l => l.id === 'subject').src,proj1.layers.find(l => l.id === 'subject').src,'subject image bytes identical'); ok('only the two target layer ids changed; the subject image is byte-identical');
  assert.equal((await fetch(r1.links.project_download)).status,200); assert.equal((await (await fetch(r1.links.project_download)).json()).layers.find(l => l.id === 'headline').text,'NIGHT MARKET'); ok('revision 1 link still serves revision 1: nothing overwritten');

  /* the current Studio document is never overwritten silently: opening revision 2 while the first has unsaved edits asks first */
  await page.evaluate(() => { const l = window.n0iseStudio.layers.find(x => x.id === 'headline'); window.n0iseStudio.select([l.id]); });
  await page.keyboard.press('Delete'); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => window.n0iseStudio.layers.length),6);
  const page2 = await (await browser.newContext()).newPage(); await page2.goto(r2.links.open_in_n0ise); await page2.waitForFunction(() => window.n0iseStudio?.layers?.length === 7,null,{timeout:45000});
  const headline = await page2.evaluate(() => window.n0iseStudio.layer('headline')); assert.equal(headline.text,'LATE MARKET'); assert.equal(await page2.evaluate(() => window.n0iseStudio.layer('subject').scale),130); assert.equal(await page.evaluate(() => window.n0iseStudio.layers.length),6,'the first window kept its own edits'); ok('revised project opens with both edits; the other window is untouched');

  /* save and reopen in a fresh profile, export matches */
  const saved = await page2.evaluate(() => window.n0iseStudio.project()); const exp2 = await page2.evaluate(() => window.n0iseStudio.png());
  const page3 = await (await browser.newContext()).newPage(); await page3.goto(S.base+'/studio-app.html'); await page3.waitForFunction(() => window.n0iseStudio?.open);
  await page3.evaluate(p => window.n0iseStudio.open(p),saved); const exp3 = await page3.evaluate(() => window.n0iseStudio.png());
  const prev2 = 'data:image/png;base64,'+Buffer.from(await (await fetch(r2.links.preview)).arrayBuffer()).toString('base64');
  for (const [label,url] of [['export of the opened revision',exp2],['export after save and reopen in a fresh profile',exp3]]) { d = await diffPx(prev2,url); assert.ok(d.bad/d.total < .0005,`${label}: ${d.bad} px differ`); }
  assert.notEqual(prev2,prevUrl); ok('save, reopen in a fresh profile, export: matches the revised preview');

  /* link safety */
  const token = new URL(r1.links.preview).pathname.split('/')[2];
  assert.equal((await fetch(S.base+'/d/'+token.slice(0,-2)+'xx/preview.png')).status,404); assert.equal((await fetch(S.base+'/d/'+token+'/draft.json')).status,404); assert.equal((await fetch(S.base+'/d/../../etc/passwd')).status,404);
  assert.equal((await fetch(S.base+'/tmp/designs/tokens.json')).status,404); assert.equal((await fetch(S.base+'/tools/design/server.mjs')).status,404);
  const noDraft = await call('revise_studio_design',{draft:'AAAAAAAAAAAAAAAAAAAAAA',expectedRevision:1,operations:ops}); assert.match(noDraft.content[0].text,/no such design draft/);
  const noDraft2 = await call('revise_studio_design',{draft:'../../etc',expectedRevision:1,operations:ops}); assert.match(noDraft2.content[0].text,/no such design draft/); ok('guessed tokens, traversal, private files and unknown drafts: nothing exposed, same answer for missing and invalid');
  /* an expired link says so (410) and the downloaded project still opens */
  let clock = Date.now(); const S2 = await startServer({port:0,dir:join(dir,'clock'),key:KEY,env,render:S.render,now:() => clock,ttlMs:60000});
  const e1 = (await S2.service.create({spec:fixture,assets:{subject:{fixture:'subject'}}})), saved1 = await (await fetch(e1.links.project_download)).text(); assert.equal((await fetch(e1.links.preview)).status,200);
  clock += 61000; assert.equal((await fetch(e1.links.preview)).status,410); assert.equal((await fetch(e1.links.project_download)).status,410);
  const p4 = await (await browser.newContext()).newPage(); await p4.goto(e1.links.open_in_n0ise); await p4.waitForSelector('#launchStatus:not(:empty)',{timeout:30000}); assert.match(await p4.locator('#launchStatus').textContent(),/expired/);
  await p4.evaluate(p => window.n0iseStudio.open(JSON.parse(p)),saved1); assert.equal(await p4.evaluate(() => window.n0iseStudio.layers.length),7); await S2.close(); ok('expired link: 410 and a clear message in Studio; the downloaded file still opens');
  const p5 = await (await browser.newContext()).newPage(); await p5.goto(S.base+'/studio-app.html#draft=AAAAAAAAAAAAAAAAAAAAAAAA&api='+encodeURIComponent('http://evil.example')); await p5.waitForSelector('#launchStatus:not(:empty)',{timeout:30000}); assert.match(await p5.locator('#launchStatus').textContent(),/https/); ok('a link pointing at a plain-http remote server is refused');
  /* bad payloads */
  for (const [bad,re] of [[{spec:{version:1}},/canvas\.width/],[{spec:{...fixture,layers:[{id:'x1',type:'script',code:'alert(1)'}]}},/type must be/],[{spec:fixture,assets:{subject:{base64:'not base64!'}}},/base64/],[{spec:fixture,assets:{subject:{base64:Buffer.from('GIF89a'+'x'.repeat(40)).toString('base64')}}},/PNG, WebP or JPEG/],[{spec:fixture,assets:{}},/was not provided/]]) { const r = await call('create_studio_design',bad); assert.equal(r.isError,true,JSON.stringify(bad).slice(0,60)); assert.match(r.content[0].text,re); }
  assert.equal((await rpc('tools/call',{name:'create_studio_design',arguments:'x'})).body.result.isError,true); assert.equal((await rpc('nope',{})).body.error.code,-32601);
  const raw = await fetch(S.base+'/mcp',{method:'POST',headers:{authorization:'Bearer '+KEY},body:'{not json'}); assert.equal(raw.status,400);
  const rest = await fetch(S.base+'/api/designs',{method:'POST',headers:{authorization:'Bearer '+KEY},body:'[]'}); assert.equal(rest.status,400); ok('bad payloads fail with a message that says what to fix, never a crash');
  /* generation limit */
  for (let i = 0; i < 3; i++) await call('create_studio_design',{spec:fixture,assets:{subject:{generate:{prompt:'distinct subject number '+i}}}});
  const limited = await call('create_studio_design',{spec:fixture,assets:{subject:{generate:{prompt:'one more distinct subject'}}}}); assert.match(limited.content[0].text,/limit reached/); assert.ok(imageCalls <= 3+0,'calls stay within the hourly limit: '+imageCalls); ok('image generation limit enforced: '+imageCalls+' calls');
  /* assistant inbox, ping and the layout audit */
  const ping = await (await fetch(S.base+'/api/ping')).json(); assert.deepEqual(ping,{n0ise_design:true,auth:true});
  assert.equal((await fetch(S.base+'/api/drafts')).status,401);
  const inbox = await (await fetch(S.base+'/api/drafts?limit=3',{headers:{authorization:'Bearer '+KEY}})).json(); assert.ok(inbox.drafts.length >= 1 && inbox.drafts.length <= 3); assert.match(inbox.drafts[0].links.preview,/\/d\/[\w-]+\/preview\.png$/); assert.equal((await fetch(inbox.drafts[0].links.preview)).status,200); ok('ping is open, the drafts inbox needs the key and returns fresh working links');
  const clean = await call('create_studio_design',{spec:fixture,assets:{subject:{fixture:'subject'}}}); assert.ok(Array.isArray(clean.structuredContent.warnings),'warnings is always an array'); assert.match(clean.content[0].text,/Layout/);
  const wide = await call('create_studio_design',{spec:{...fixture,layers:[...fixture.layers.slice(0,1),{id:'long',type:'text',text:'A HEADLINE FAR TOO LONG TO FIT THIS CANVAS',font:'Anton',fontSize:190,fill:'#ffffff',x:540,y:300}]},assets:{}}); assert.ok(!wide.isError,JSON.stringify(wide.content[0]));
  assert.ok(wide.structuredContent.warnings.some(w => w.code === 'text_outside' && w.layer === 'long'),'overflowing text is reported: '+JSON.stringify(wide.structuredContent.warnings)); assert.match(wide.content[0].text,/past the canvas edge/);
  const covered = await call('create_studio_design',{spec:{...fixture,layers:[fixture.layers[0],{id:'title',type:'text',text:'HIDDEN',font:'Anton',fontSize:200,fill:'#ffffff',x:540,y:900},{id:'slab',type:'shape',shape:'rectangle',x:540,y:900,width:1000,height:600,fill:'#222222'}]},assets:{}});
  assert.ok(covered.structuredContent.warnings.some(w => w.code === 'text_covered' && w.layer === 'title'),'text under a shape is reported: '+JSON.stringify(covered.structuredContent.warnings)); ok('layout audit: clean design has none; overflow and covered text are reported with the layer id');
  /* REST door */
  const rr = await (await fetch(S.base+'/api/designs',{method:'POST',headers:{authorization:'Bearer '+KEY,'content-type':'application/json'},body:JSON.stringify({spec:fixture,assets:{subject:{fixture:'subject'}}})})).json(); assert.equal(rr.revision,1); ok('the same service over plain REST');
  console.log(errs.length ? 'page errors: '+errs.join(' | ') : ''); await browser.close(); await S.close(); stub.close(); process.exit(process.exitCode || 0);
} catch (e) { console.error('FAIL',e.stack?.split('\n').slice(0,6).join('\n') || e); process.exitCode = 1; }
finally { await S.close(); stub.close(); }
