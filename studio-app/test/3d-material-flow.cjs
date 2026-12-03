'use strict';
/* Material flow in 3D: Surface / Paint / Graph stages with map previews; a Lab picture feeding base colour with paint above it;
   roughness and relief treated as data; generated (FORM) objects take the same flow; save and reopen keeps it.
   Run: node studio-app/test/serve.cjs 8791 &  then  PLAYWRIGHT_MODULE=/path/to/playwright node studio-app/test/3d-material-flow.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8791/', out = process.env.OUT || require('node:os').tmpdir()+'/3d-material-flow';
require('node:fs').mkdirSync(out,{recursive:true});
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader',...(process.env.OFFLINE ? ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] : [])]});
  {const nc = browser.newContext.bind(browser), cdn = require('./cdn-cache.cjs'); browser.newContext = async o => { const c = await nc(o); await cdn.install(c); return c; };}
  const ctx = await browser.newContext({viewport:{width:430,height:900}}), lab = await ctx.newPage(), errs = [];
  lab.on('pageerror',e => errs.push(String(e)));
  /* Lab: a sketch frame goes to 3D as a texture */
  await lab.goto(base+'lab.html'); await lab.waitForSelector('#code',{state:'attached'}); await lab.waitForTimeout(1500);
  await lab.evaluate(() => { const c = `function setup(){createCanvas(256,256);noLoop();}\nfunction draw(){background(10);for(let i=0;i<8;i++){fill(i%2?'#2a6bd6':'#f2c230');noStroke();rect(i*32,0,32,256);}}`; document.getElementById('code').value = c; });
  await lab.click('#run'); await lab.waitForTimeout(2500);
  const [studio] = await Promise.all([ctx.waitForEvent('page'),lab.evaluate(() => document.getElementById('totex3d').click())]);
  studio.on('pageerror',e => errs.push(String(e)));
  await studio.waitForFunction(() => window.__studio && window.__studio.MS,null,{timeout:30000}); await studio.waitForTimeout(1800);
  await studio.evaluate(() => { const st = window.__studio; st.addPrimitive('Sphere'); st.setTab('mat'); }); await studio.waitForTimeout(600);
  /* stages and previews */
  const flow = await studio.evaluate(() => [...document.querySelectorAll('.ms-flow button')].map(b => b.textContent));
  ok(JSON.stringify(flow) === JSON.stringify(['Surface','Paint','Graph','More']),'Surface / Paint / Graph / More flow is there');
  ok(await studio.evaluate(() => document.querySelectorAll('.ms-maps canvas').length) === 4,'four map previews: base colour, roughness, metal, relief');
  await studio.evaluate(() => [...document.querySelectorAll('.ms-flow button')].find(b => b.textContent === 'Paint').click()); await studio.waitForTimeout(300);
  const tabs = await studio.evaluate(() => [...document.querySelectorAll('.ms-nav button:not([hidden])')].map(b => b.textContent).filter(t => t !== 'Preview'));
  ok(tabs.length === 1 && tabs[0] === 'Paint','the Paint stage shows only paint ('+tabs+')');
  await studio.evaluate(() => [...document.querySelectorAll('.ms-flow button')].find(b => b.textContent === 'Graph').click()); await studio.waitForTimeout(300);
  ok(await studio.evaluate(() => [...document.querySelectorAll('.ms-nav button:not([hidden])')].some(b => b.textContent === 'Pattern')),'the Graph stage shows the procedural graph');
  /* Lab picture to base colour, through the real UI */
  await studio.evaluate(() => { try { localStorage.setItem('n0.matsec','lab'); } catch (e) {} [...document.querySelectorAll('.ms-flow button')].find(b => b.textContent === 'Surface').click(); });
  await studio.evaluate(() => { const b = [...document.querySelectorAll('.ms-nav button')].find(x => x.textContent === 'Lab picture'); b.click(); }); await studio.waitForTimeout(300);
  await studio.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent === 'Use latest from Lab').click()); await studio.waitForTimeout(800);
  const r1 = await studio.evaluate(() => { const o = window.__studio.S.objs[0]; let m = null; o.holder.traverse(n => { if (n.isMesh && !m) m = n.material; }); const cv = m.map && m.map.image, g = cv && cv.getContext('2d'); const px = g && g.getImageData(16,128,1,1).data;
    return {hasMap:!!m.map,srgb:m.map && m.map.colorSpace,ltex:o.ltex && Object.keys(o.ltex),px:px && [...px.slice(0,3)],white:m.color.getHexString()}; });
  ok(r1.hasMap && r1.srgb === 'srgb' && r1.ltex[0] === 'base','the Lab picture feeds base colour (sRGB)');
  ok(r1.px && r1.px[2] > 150 && r1.px[0] < 90 || r1.px && r1.px[0] > 200,'its pixels are the sketch’s ('+r1.px+')');
  /* paint above it */
  const r2 = await studio.evaluate(() => { const st = window.__studio, o = st.S.objs[0], P = st.MS.PNT; P.addLayer(o); P.B.ch.col = '#ff0000'; P.fill(o);
    const m = (() => { let m = null; o.holder.traverse(n => { if (n.isMesh && !m) m = n.material; }); return m; })(), px = () => [...m.map.image.getContext('2d').getImageData(16,128,1,1).data.slice(0,3)];
    P.composeAll(o); const painted = px(); window.__dbg = {sets:Object.keys(o.paint.sets),layers:P.meta(o).layers,same:m.map===o.paint.sets[Object.keys(o.paint.sets)[0]].tex.col,sz:m.map.image.width,type:m.constructor.name}; const L = P.meta(o).layers[P.meta(o).layers.length-1]; L.vis = false; P.composeAll(o); const under = px(); L.vis = true; P.composeAll(o);
    return {painted,under,dbg:window.__dbg};});
  ok(r2.painted[0] > 200 && r2.painted[1] < 60,'paint sits above the Lab picture ('+r2.painted+')');
  ok(JSON.stringify(r2.under) === JSON.stringify(r1.px),'with the paint layer hidden, the Lab picture is underneath ('+r2.under+')');
  /* data inputs: roughness and relief */
  const r3 = await studio.evaluate(async () => { const st = window.__studio, o = st.S.objs[0], MS = st.MS; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#ff0000'; g.fillRect(0,0,64,64);
    MS.applyLab(o,{slot:'rou',rep:1,name:'rough'},cv); MS.applyLab(o,{slot:'hgt',rep:1,name:'relief'},cv);
    let m = null; o.holder.traverse(n => { if (n.isMesh && !m) m = n.material; }); const rp = [...m.roughnessMap.image.getContext('2d').getImageData(8,8,1,1).data.slice(0,3)];
    return {rough:m.roughnessMap && m.roughnessMap.colorSpace,roughPx:rp,slots:Object.keys(o.ltex).sort(),color:m.color.getHexString()}; });
  ok(r3.rough !== 'srgb','roughness map is linear data, not sRGB ('+JSON.stringify(r3.rough)+')');
  ok(r3.roughPx[0] === r3.roughPx[1] && r3.roughPx[1] === r3.roughPx[2] && r3.roughPx[0] > 40,'a red picture becomes one grey channel for roughness, no colour ('+r3.roughPx+')');
  ok(r3.color === 'ffffff','the base colour tint is untouched by data inputs');
  ok(await studio.evaluate(() => document.querySelectorAll('.ms-maps canvas').length) === 4,'previews still draw');
  await studio.screenshot({path:out+'/material-flow.png'});
  /* generated object takes the same flow, and save + reopen keeps all of it */
  const r4 = await studio.evaluate(async () => { const st = window.__studio, F = st.FORM(), MS = st.MS;
    const code = "export default function create({geometry}){const g=geometry.group('P');g.tube({points:[[0,0,0],[0,1,0],[1,2,0]],radius:.2,radialSegments:12});return g;}";
    const o = await F.make({id:'me.p',name:'P',version:'1.0.0',author:'me',licence:'CC0-1.0',code,schema:[],params:{},seed:1,mats:{}},{origin:'local',pos:[2,0,0]});
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; cv.getContext('2d').fillStyle = '#00aa44'; cv.getContext('2d').fillRect(0,0,64,64);
    const a = MS.applyLab(o,{slot:'base',rep:1,name:'green'},cv); MS.PNT.addLayer(o); MS.PNT.fill(o);
    const x = await window.__n0proj.projectFiles(), u = new Uint8Array(await window.__n0proj.zipStore(x.files).arrayBuffer());
    const files = Object.keys(x.files).filter(k => /^lt/.test(k)).length; await window.__n0proj.loadProject(u);
    const res = st.S.objs.map(q => ({name:q.name,ltex:q.ltex ? Object.keys(q.ltex).sort() : null,paint:!!q.paint}));
    return {a,files,res}; });
  ok(r4.a && r4.files === 4,'a Lab picture is saved with the project for each input ('+r4.files+' files)');
  const sphere = r4.res.find(q => q.name === 'Sphere'), gen = r4.res.find(q => q.name === 'P');
  ok(sphere && sphere.ltex.join() === 'base,hgt,rou' && sphere.paint,'reopened: the sphere keeps its three Lab inputs and its paint');
  ok(gen && gen.ltex.join() === 'base' && gen.paint,'reopened: the generated object keeps its Lab picture and paint');
  ok(errs.length === 0,'no page errors'+(errs.length ? ': '+errs[0] : ''));
  await browser.close(); console.log('ALL PASSED ('+pass+')');
})().catch(e => { console.error(e); process.exit(1); });
