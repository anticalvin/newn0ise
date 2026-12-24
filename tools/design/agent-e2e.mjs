/* End to end with a REAL MCP client (the official SDK over Streamable HTTP): list tools -> create -> revise -> render -> picture back,
   then open the returned link in Studio and check the layers arrived, and run a Lab sketch and a 3D model.
     node tools/design/agent-e2e.mjs [--out docs/agent-plugin/evidence]      (needs Playwright and Chrome: N0_CHROME_CHANNEL=chrome uses installed Chrome)
   The SDK comes from tools/mcp (npm --prefix tools/mcp install). Exit 0 and "skipped" when no browser is available. */
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {startServer} from './server.mjs';
const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out')+1] : 'tmp/agent-e2e';
mkdirSync(out,{recursive:true});
let Client,Transport;
const sdk = new URL('../mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/',import.meta.url);
try { ({Client} = await import(new URL('index.js',sdk))); ({StreamableHTTPClientTransport:Transport} = await import(new URL('streamableHttp.js',sdk))); }
catch { console.log('skipped: run "npm --prefix tools/mcp install" for the MCP SDK client'); process.exit(0); }
const s = await startServer({port:0,dir:'tmp/agent-e2e-store'});
const client = new Client({name:'n0ise-e2e',version:'1'});
const save = (name,b64) => writeFileSync(`${out}/${name}`,Buffer.from(b64,'base64'));
const img = r => r.content.find(c => c.type === 'image');
try {
  await client.connect(new Transport(new URL(s.base+'/mcp')));
  const tools = (await client.listTools()).tools; const names = tools.map(t => t.name);
  for (const n of ['n0ise_list_tools','n0ise_studio_apply','n0ise_make','n0ise_lab_sketch','n0ise_model_3d']) assert.ok(names.includes(n),n);
  for (const t of tools) assert.ok(t.description.length > 40 && t.inputSchema.type === 'object',t.name);
  console.log('tools:',names.join(', '));
  const list = await client.callTool({name:'n0ise_list_tools',arguments:{names:['text.add','style.set']}});
  assert.equal(list.structuredContent.tools.length,2); assert.ok(list.structuredContent.tools[0].params.properties.fontSize.maximum === 600);
  console.log('registry:',list.structuredContent.total,'studio tools');
  const a = await client.callTool({name:'n0ise_studio_apply',arguments:{canvas:{width:1080,height:1350},background:'#101010',commands:[
    {tool:'shape.add',args:{shape:'ellipse',x:540,y:560,width:640,height:640,fill:'#ff3b30',id:'sun'}},
    {tool:'text.add',args:{text:'n0ise\nwith AI',font:'Space Grotesk',fontSize:160,fontWeight:700,fill:'#ffffff',x:540,y:1000,id:'title'}},
    {tool:'style.set',args:{layer:'title',effect:'shadow',blur:30,opacity:60}},{tool:'adjust.vibrance',args:{vibrance:30}}]}});
  assert.ok(!a.isError,a.content[0].text); assert.ok(img(a)); save('1-create.png',img(a).data);
  const sc = a.structuredContent; assert.deepEqual(sc.layers.map(l => l.id),['vibrance-1','title','sun','background']);
  const b = await client.callTool({name:'n0ise_studio_apply',arguments:{draft_id:sc.draft_id,commands:[{tool:'layer.move',args:{layer:'title',dy:-120}},{tool:'text.edit',args:{layer:'title',fill:'#ffd60a'}}]}});
  assert.ok(!b.isError,b.content[0].text); assert.equal(b.structuredContent.revision,2); save('2-revise.png',img(b).data);
  const bad = await client.callTool({name:'n0ise_studio_apply',arguments:{draft_id:sc.draft_id,commands:[{tool:'text.add',args:{text:'x',font:'Nope'}}]}});
  assert.equal(bad.isError,true); assert.match(bad.content[0].text,/font must be one of/);
  const stateless = await client.callTool({name:'n0ise_studio_apply',arguments:{project:b.structuredContent.project,commands:[{tool:'adjust.huesat',args:{hue:40}}]}});
  assert.ok(!stateless.isError,stateless.content[0].text); save('3-stateless-edit.png',img(stateless).data);
  console.log('create -> revise -> stateless edit: ok, pictures saved to',out);
  /* the link opens the editable project in Studio */
  const link = stateless.structuredContent.links.open_in_n0ise; assert.ok(link && link.includes('#project='));
  const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright').then(m => m.default || m).catch(async () => (await import('../../../node_modules/playwright/index.mjs')).default);
  const br = await chromium.launch({...(process.env.N0_CHROME_CHANNEL ? {channel:process.env.N0_CHROME_CHANNEL} : {})}); const pg = await (await br.newContext({viewport:{width:390,height:664},serviceWorkers:'block'})).newPage();
  await pg.goto(link,{waitUntil:'load'}); await pg.waitForFunction(() => window.n0iseStudio?.layers?.length >= 4,null,{timeout:30000});
  const ids = await pg.evaluate(() => window.n0iseStudio.layers.map(l => l.id)); assert.deepEqual(ids,['huesat-1','vibrance-1','title','sun','background'].filter(x => ids.includes(x)));
  assert.ok(ids.includes('title') && ids.includes('sun')); assert.equal(await pg.evaluate(() => location.hash),'');
  await pg.screenshot({path:`${out}/4-opened-in-studio-390.png`}); console.log('link opened in Studio, layers:',ids.join(', '));
  /* live registry in the page: the same commands run in the open editor */
  const live = await pg.evaluate(async () => { const r = await window.n0iseStudio.exec([{tool:'text.add',args:{text:'live',id:'live-1'}}]); return r.layers.map(l => l.id); }); assert.ok(live.includes('live-1'));
  const bd = await pg.evaluate(() => window.n0iseStudio.tools().tools.length); assert.ok(bd > 30); await br.close();
  const sk = await client.callTool({name:'n0ise_lab_sketch',arguments:{code:'function setup(){createCanvas(400,400);noStroke();}function draw(){background(10);for(let i=0;i<40;i++){fill(255,59+i*4,48);circle(200+cos(i/6)*i*4,200+sin(i/6)*i*4,i)}}',width:400,height:400}});
  assert.ok(!sk.isError,sk.content[0].text); save('5-lab-sketch.png',img(sk).data);
  const bad2 = await client.callTool({name:'n0ise_lab_sketch',arguments:{code:'function setup(){ nope(); }',width:200,height:200}}); assert.equal(bad2.isError,true);
  const m = await client.callTool({name:'n0ise_model_3d',arguments:{script:'box(1,1,1) | bevel(0.1)'}}); assert.ok(!m.isError); assert.ok(m.structuredContent.glb_base64.length > 100); save('6-model-3d.png',img(m).data);
  /* REST (GPT Actions): same tools, preview as a URL in openaiFileResponse */
  const rest = await (await fetch(s.base+'/api/studio/apply',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({commands:[{tool:'text.add',args:{text:'REST',font:'Anton',fontSize:300}}]})})).json();
  assert.equal(rest.openaiFileResponse.length,1); const pr = await fetch(rest.openaiFileResponse[0]); assert.equal(pr.headers.get('content-type'),'image/png'); assert.ok((await pr.arrayBuffer()).byteLength > 1000);
  assert.equal((await fetch(s.base+'/p/AAAAAAAAAAAAAAAAAAAAAA.png')).status,404); assert.ok((await (await fetch(s.base+'/api/tools')).json()).tools.length > 30);
  console.log('REST + preview url: ok'); console.log('lab sketch + 3D model: ok'); console.log('E2E OK');
} finally { await client.close().catch(() => {}); await s.close(); }
