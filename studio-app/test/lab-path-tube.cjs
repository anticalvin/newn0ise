'use strict';
/* p5 path to 3D tube, and updating the same object from Lab. Needs serve.cjs on 8791 and internet for p5 (cdnjs) and three (jsDelivr).
   A sketch calls publishPath(points); Lab sends it; 3D makes a tube; a changed path updates the same object and keeps its place, look and paint;
   a path that cannot be built keeps the last good tube; the project reopens with the link intact. */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8791/', out = process.env.OUT || require('node:os').tmpdir()+'/lab-path-tube';
require('node:fs').mkdirSync(out,{recursive:true});
const sketch = n => `function setup(){createCanvas(600,600);noLoop();}
function draw(){background(10);const pts=[];for(let i=0;i<=60;i++){const t=i/60*TWO_PI*${n};pts.push([300+Math.cos(t)*(120+i*2),300+Math.sin(t)*(120+i*2),i*3]);}
noFill();stroke(255);beginShape();pts.forEach(p=>vertex(p[0],p[1]));endShape();publishPath(pts,{name:'Spiral'});}`;
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader',...(process.env.OFFLINE ? ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] : [])]});
  {const nc=browser.newContext.bind(browser),cdn=require('./cdn-cache.cjs');browser.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  const ctx = await browser.newContext({viewport:{width:1280,height:860}}), lab = await ctx.newPage(); const errs = []; lab.on('pageerror',e => errs.push(String(e)));
  await lab.goto(base+'lab.html'); await lab.waitForSelector('#code',{state:'attached'}); await lab.waitForTimeout(1500);
  await lab.evaluate(code => { const t = document.getElementById('code'); t.value = code; if (window.ED && ED.set) ED.set(code); }, sketch(1));
  await lab.click('#run'); await lab.waitForSelector('#pathbar:not([hidden])',{timeout:30000});
  ok(/Path: \d+ points/.test(await lab.textContent('#pathinfo')),'Lab shows the published path ('+await lab.textContent('#pathinfo')+')');
  const [studio] = await Promise.all([ctx.waitForEvent('page'),lab.click('#pathMake')]);
  studio.on('pageerror',e => errs.push(String(e)));
  await studio.waitForFunction(() => window.__studio && window.__studio.S.objs.length === 1,null,{timeout:30000});
  const info = () => studio.evaluate(() => { const st = window.__studio, o = st.S.objs[0]; let v = 0; const b = new st.THREE.Box3(); o.holder.updateMatrixWorld(true); o.holder.traverse(n => { if (n.isMesh) { v += n.geometry.attributes.position.count; b.expandByObject(n); } });
    return {id:o.id,n:st.S.objs.length,v,size:b.getSize(new st.THREE.Vector3()).toArray().map(x => +x.toFixed(3)),pos:o.holder.position.toArray(),color:'#'+(o.holder.children[0] && (()=>{let c=null;o.holder.traverse(n=>{if(n.isMesh&&!c)c=n.material.color.getHexString();});return c;})()),link:o.meta.form.recipe.labPath,hasPaint:!!(o.paint&&o.paint.sets&&Object.keys(o.paint.sets).length)}; });
  const a = await info(); ok(a.n === 1 && a.v > 100 && a.link && a.link.id,'3D made a tube from the sketch path ('+a.v+' vertices)');
  /* edit in 3D: place it, change its colour, paint it */
  await studio.evaluate(() => { const st = window.__studio, o = st.S.objs[0]; o.holder.position.set(1.5,0,.5); o.holder.rotation.y = .6; o.holder.updateMatrixWorld(true); o.holder.traverse(n => { if (n.isMesh) n.material.color.set('#2255cc'); }); st.MS.PNT.addLayer(o); st.MS.PNT.fill(o); });
  const b = await info(); ok(b.hasPaint,'the tube takes paint');
  /* change the path in Lab and update */
  await lab.evaluate(code => { const t = document.getElementById('code'); t.value = code; if (window.ED && ED.set) ED.set(code); }, sketch(2));
  await lab.click('#run'); await lab.waitForTimeout(2500); await lab.click('#pathUpdate'); await studio.waitForTimeout(2500);
  const c = await info();
  ok(c.id === a.id && c.n === 1,'the same object was updated, not a second one');
  ok(JSON.stringify(c.size) !== JSON.stringify(a.size),'the geometry follows the new path (size '+a.size+' to '+c.size+')');
  ok(JSON.stringify(c.pos) === JSON.stringify(b.pos),'its placement is unchanged');
  ok(c.hasPaint,'its paint is unchanged');
  /* a path that cannot build keeps the last good tube and recipe */
  const bad = await studio.evaluate(async () => { const st = window.__studio, o = st.S.objs[0], f = o.meta.form; const before = f.recipe.data, v0 = (() => { let v = 0; o.holder.traverse(n => { if (n.isMesh) v += n.geometry.attributes.position.count; }); return v; })();
    const r = await st.FORM().regen(o,{data:btoa('{"p":[1]}')}); let v1 = 0; o.holder.traverse(n => { if (n.isMesh) v1 += n.geometry.attributes.position.count; });
    return {r,same:f.recipe.data === before,v0,v1,error:f.error && f.error.message}; });
  ok(bad.r === false && bad.same && bad.v0 === bad.v1,'a broken path keeps the last good tube and the saved recipe ('+bad.error+')');
  await studio.screenshot({path:out+'/tube-updated.png'});
  /* save and reopen */
  const re = await studio.evaluate(async () => { const st = window.__studio, x = await window.__n0proj.projectFiles(), u = new Uint8Array(await window.__n0proj.zipStore(x.files).arrayBuffer());
    await window.__n0proj.loadProject(u); const o = st.S.objs[0]; return {link:o.meta.form.recipe.labPath,hasData:!!o.meta.form.recipe.data}; });
  ok(re.link && re.link.id === a.link.id && re.hasData,'the project reopens with its link to the Lab path');
  ok(errs.length === 0,'no page errors'+(errs.length ? ': '+errs[0] : ''));
  await browser.close(); console.log('ALL PASSED ('+pass+')');
})().catch(e => { console.error(e); process.exit(1); });
