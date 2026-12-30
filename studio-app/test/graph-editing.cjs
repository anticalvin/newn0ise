'use strict';
/* Browser acceptance for real Studio graph UIs. Run against the source or staged
   site: STUDIO_URL=http://127.0.0.1:8790/studio-app.html node studio-app/test/graph-editing.cjs */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const URL=process.env.STUDIO_URL||'http://127.0.0.1:8790/studio-app.html';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
 const p=await b.newPage({viewport:{width:1440,height:900}}),errs=[];
 p.setDefaultTimeout(120000); p.on('pageerror',e=>errs.push(e.message));
 const read=()=>p.evaluate(()=>n0iseStudio.project().layers[0].chain);
 const plan=g=>p.evaluate(g=>StudioGraph.plan(g).map(x=>x.node.params.effect||x.node.type),g);
 const wirePoint=loc=>loc.evaluate(el=>{const a=el.getPointAtLength(el.getTotalLength()/2),m=el.getScreenCTM();return {x:a.x*m.a+m.e,y:a.y*m.d+m.f};});
 const graphView=async name=>{await p.locator('.layer').filter({hasText:name}).first().click();await p.locator('[data-view=graph]').click();};
 try{
  await p.goto(URL);await p.locator('#launcher').waitFor();await p.locator('#launchCreate').click();await p.locator('#launcher').waitFor({state:'hidden'});
  const fixture=await p.evaluate(()=>{const d=StudioDocument.create('custom',false,[480,320]),l=StudioDocument.layer('shape',{name:'Graph test shape',shape:'rectangle',width:300,height:200,fill:'#c65d28',strokeWidth:0});l.chain=StudioGraph.create('shape');for(const id of ['threshold','grain'])StudioGraph.insertEffect(l.chain,id,id,id==='threshold'?{cut:50,soft:0}:{});d.layers=[l];return d;});
  await p.evaluate(d=>n0iseStudio.open(d),fixture);await graphView('Graph test shape');
  let before=await read(),thresh=before.nodes.find(n=>n.params.effect==='threshold');
  const pos=await wirePoint(p.locator('[data-edge="'+thresh.id+'"]'));
  await p.mouse.click(pos.x,pos.y,{button:'right'});
  await p.locator('#studioContext').getByText('Insert effect…',{exact:true}).click();
  await p.locator('#modalcontent input[type=search]').fill('Invert');
  const card=p.locator('.effect-card').filter({hasText:'Invert RGB while preserving transparency'}).first();
  await card.locator('img').waitFor({state:'visible'});
  const preview=await card.locator('img').getAttribute('src');assert.match(preview,/^data:image\/png;base64,/);
  await card.click();
  await p.waitForFunction(()=>window.n0iseStudio.project().layers[0].chain.nodes.some(n=>n.params.effect==='invert'));
  before=await read();assert.deepEqual(await plan(before),['layer','upload','invert','threshold','grain','output']);
  const inv=before.nodes.find(n=>n.params.effect==='invert'),grain=before.nodes.find(n=>n.params.effect==='grain');
  const thumb=p.locator('.node[data-node="'+inv.id+'"] .fx-node-image');
  await p.waitForFunction(id=>document.querySelector('.node[data-node="'+id+'"] .fx-node-image')?.getAttribute('href')?.startsWith('data:image/png'),inv.id);
  assert.equal(await thumb.getAttribute('href'),preview,'picker and graph node display the identical GPU-rendered preview');
  // Reorder a connected node, not merely a disconnected new node.
  const wire=await wirePoint(p.locator('[data-edge="'+inv.id+'"]'));
  const npoint=await p.locator('.node[data-node="'+grain.id+'"]').evaluate(el=>{const m=el.getScreenCTM();return {x:65*m.a+m.e,y:27*m.d+m.f};});
  await p.mouse.move(npoint.x,npoint.y);await p.mouse.down();await p.mouse.move(wire.x,wire.y,{steps:8});
  assert.equal(await p.locator('.wire.hot').count(),1,'the compatible wire itself is highlighted');await p.mouse.up();
  const after=await read();assert.deepEqual(await plan(after),['layer','upload','grain','invert','threshold','output']);
  await p.locator('#undo').click();assert.deepEqual((await read()).edges,before.edges,'the move and cable splice undo together');
  console.log('PASS live effect picker pixels, node pixels, edge menu and drag reorder/undo');

  const pg=await p.evaluate(()=>{const d=StudioDocument.create('custom',false,[480,320]),g=StudioProc.create(),a=StudioProc.createNode('constant',0,20),c=StudioProc.createNode('invert',220,20);g.nodes.push(a,c);StudioProc.connect(g,a.id,c.id,'input');StudioProc.connect(g,c.id,'output','input');d.layers=[StudioDocument.layer('procgraph',{name:'Graph procedural',graph:g})];return d;});
  await p.evaluate(d=>n0iseStudio.open(d),pg);await graphView('Graph procedural');
  await p.getByRole('button',{name:'+ Node',exact:true}).click();
  await p.locator('.procadd input').fill('threshold');
  await p.locator('.proc-sample img').first().waitFor();
  await p.locator('.procadd').getByRole('button',{name:'Cancel',exact:true}).click();
  // Right-click a procedural cable, choose a node, verify both new edges.
  const wp=await wirePoint(p.locator('.pwire-hit').first());
  await p.mouse.click(wp.x,wp.y,{button:'right'});
  await p.locator('#studioContext').getByText('Insert node…',{exact:true}).click();
  await p.locator('.procadd input').fill('threshold');
  await p.locator('.procitem').first().click();
  const g=await p.evaluate(()=>n0iseStudio.project().layers[0].graph),n=g.nodes.find(n=>n.type==='threshold');
  assert.ok(g.edges.some(e=>e.to===n.id));assert.ok(g.edges.some(e=>e.from===n.id));assert.equal(g.edges.length,3);
  assert.deepEqual(errs,[]);
  console.log('PASS procedural sample preview, graph context menu and atomic cable insertion');
 }catch(e){console.error(e);if(process.env.SHOT_DIR)await p.screenshot({path:process.env.SHOT_DIR+'/graph-editing-fail.png'}).catch(()=>{});process.exitCode=1;}finally{await b.close();}
})();
