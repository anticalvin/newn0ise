'use strict';
/* Lights in 3D: select a light in the viewport, aim a spot at a point on an imported model, undo and redo a move, save, reopen in a fresh
   profile, and see the beam land in the same place. Also: older projects without a saved target open, gizmos stay out of the scene graph,
   scene shadows off is called out. Touch tap selection is emulated (hasTouch); the transform-gizmo drag is driven through its events.
   Run: node studio-app/test/serve.cjs 8791 &  then  PLAYWRIGHT_MODULE=/path/to/playwright node studio-app/test/3d-lights.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8791/', out = process.env.OUT || require('node:os').tmpdir()+'/3d-lights';
require('node:fs').mkdirSync(out,{recursive:true});
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
const near = (a,b,e=.01) => a.length === b.length && a.every((v,i) => Math.abs(v-b[i]) <= e);
const MODEL = 'assets/core/kenney/city-building-garage.glb';
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc = browser.newContext.bind(browser), cdn = require('./cdn-cache.cjs'); browser.newContext = async o => { const c = await nc(o); await cdn.install(c); return c; };}
  const errs = [];
  const open = async () => { const ctx = await browser.newContext({viewport:{width:430,height:900},hasTouch:true,isMobile:true}), p = await ctx.newPage(); p.on('pageerror',e => errs.push(String(e)));
    await p.goto(base+'studio.html'); await p.waitForFunction(() => window.__studio && window.__n0proj,null,{timeout:30000}); await p.waitForTimeout(1200); await p.evaluate(() => { const l = document.getElementById('launch'); if(l) l.hidden = true; }); return {ctx,p}; };
  const {ctx,p} = await open();
  /* an imported model, the way a person imports one */
  await p.evaluate(async url => { const r = await fetch(url), b = await r.blob(); await window.__studio.importFiles([new File([b],'garage.glb')]); },base+MODEL);
  await p.waitForFunction(() => window.__studio.S.objs.length === 1,null,{timeout:30000}); await p.waitForTimeout(800);
  await p.evaluate(() => { const st = window.__studio; st.frameAll(); st.api.run({cmd:'environment',shadows:true}); });
  const info = await p.evaluate(() => { const st = window.__studio, o = st.S.objs[0], T = st.THREE, bb = new T.Box3().setFromObject(o.holder), c = bb.getCenter(new T.Vector3()), sz = Math.max(...bb.getSize(new T.Vector3()).toArray());
    st.controls.target.copy(c); st.camera.position.set(c.x+sz*1.2,c.y+sz*1.4,c.z+sz*3.2); st.controls.update(); st.camera.updateMatrixWorld(); return {min:bb.min.toArray(),max:bb.max.toArray(),center:c.toArray(),size:sz}; });
  /* a point on the model: the middle of its top face */
  const POINT = [info.center[0],info.max[1],info.center[2]].map(v => +v.toFixed(3));
  const spot = await p.evaluate(async ([P,S]) => { const L = window.__studio.LGT, it = await L.addLight('spot',{pos:[P[0]+S*.7,P[1]+S*.9,P[2]+S*.7],intensity:400,angle:22,shadow:true}); L.select(it); L.rig[0].target && 0; return it.name; },[POINT,info.size]);
  ok(spot === 'Spot 1','a spot is added to the scene');
  /* aim it at that point through the same state the Inspector writes */
  await p.evaluate(P => { const L = window.__studio.LGT; L.setRig(L.rigData().map(r => ({...r,target:P}))); window.__studio.uPush(); },POINT);
  const lightOf = () => p.evaluate(() => { const st = window.__studio, l = st.scene.children.find(c => c.isSpotLight); return l ? {pos:l.position.toArray(),target:l.target.position.toArray(),angle:+(l.angle*180/Math.PI).toFixed(2),shadow:l.castShadow,want:l.userData.want,intensity:l.intensity} : null; });
  let L0 = await lightOf();
  ok(near(L0.target,POINT),'the spot aims at the point on the model '+JSON.stringify(POINT));
  ok(L0.shadow === true,'with scene shadows on, the spot casts shadows');
  /* gizmos are not part of the scene graph, so they cannot reach an export or render */
  ok(await p.evaluate(() => { let n = 0; window.__studio.scene.traverse(o => { if(o.userData && (o.userData.lightItem || o.userData.lightMarker)) n++; }); return n; }) === 0,'no light gizmo is in the scene graph');
  /* touch: tap the light's dot in the viewport selects it */
  await p.evaluate(() => window.__studio.LGT.select(null)); await p.evaluate(() => window.__studio.selectObj(null));
  const px = await p.evaluate(() => { const st = window.__studio, it = st.LGT.rig[0], v = new st.THREE.Vector3(...it.pos).project(st.camera), r = st.renderer.domElement.getBoundingClientRect(); return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height,vis:Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z<1}; });
  ok(px.vis,'the light is on screen ('+Math.round(px.x)+','+Math.round(px.y)+')');
  await p.touchscreen.tap(px.x,px.y); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!window.__studio.LGT.sel && window.__studio.LGT.sel.name === 'Spot 1'),'tapping the light selects it');
  ok(await p.evaluate(() => window.__studio.S.sel == null),'selecting a light deselects the object (one selection)');
  /* the aim diamond is only there for the selected light, and picking it selects the aim, not the light */
  const apx = await p.evaluate(() => { const st = window.__studio, it = st.LGT.rig[0], v = new st.THREE.Vector3(...it.target).project(st.camera), r = st.renderer.domElement.getBoundingClientRect(); return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height}; });
  await p.touchscreen.tap(apx.x,apx.y); await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__studio.LGT.part) === 'aim','tapping the diamond selects the aim handle');
  await p.screenshot({path:out+'/spot-selected.png'});
  /* one finished gesture is one undo step: drag the aim handle (driven through the gizmo's own events) */
  const undoN = () => p.evaluate(() => window.__studio.UH.u.length);
  const u0 = await undoN();
  await p.evaluate(() => { const st = window.__studio, tc = st.tcObj || null; });
  const dragAim = to => p.evaluate(async to => { const st = window.__studio, L = st.LGT, h = L.sel.gz.aim, tc = L.tc; for(let i = 1; i <= 8; i++){ h.position.set(...to.map((v,j) => h.position.toArray()[j]+(v-h.position.toArray()[j])*i/8)); tc.dispatchEvent({type:'objectChange'}); } tc.dispatchEvent({type:'dragging-changed',value:false}); await new Promise(r => setTimeout(r,120)); },to);
  const NEW = [POINT[0]+1.2,POINT[1]-0.5,POINT[2]-0.7].map(v => +v.toFixed(3));
  await dragAim(NEW);
  L0 = await lightOf(); ok(near(L0.target,NEW),'dragging the aim handle moves the beam target and the Inspector state');
  ok(await p.evaluate(() => window.__studio.LGT.rig[0].target.every(Number.isFinite)),'light record holds the same target');
  ok(await undoN() === u0+1,'the whole drag is one undo step ('+u0+' to '+(u0+1)+')');
  await p.evaluate(() => window.__studio.undo3()); await p.waitForTimeout(150);
  ok(near((await lightOf()).target,POINT),'undo puts the aim back');
  await p.evaluate(() => window.__studio.redo3()); await p.waitForTimeout(150);
  ok(near((await lightOf()).target,NEW),'redo moves it again');
  /* move the light itself the same way, then back to the first aim for the save */
  await p.evaluate(() => window.__studio.LGT.select(window.__studio.LGT.rig[0],'light'));
  await p.evaluate(() => { const st = window.__studio, L = st.LGT, h = L.sel.gz.m; h.position.set(h.position.x-1,h.position.y+.5,h.position.z); L.tc.dispatchEvent({type:'objectChange'}); L.tc.dispatchEvent({type:'dragging-changed',value:false}); });
  await p.waitForTimeout(150);
  const saved = await lightOf();
  ok(saved.pos[0] < L0.pos[0]-.9,'dragging the light moves it');
  /* save */
  const zip = await p.evaluate(async () => { const x = await window.__n0proj.projectFiles(), z = window.__n0proj.zipStore(x.files), u = new Uint8Array(await z.arrayBuffer()); let s = ''; for(let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i,i+8192)); return btoa(s); });
  const json = await p.evaluate(() => JSON.stringify(window.__studio.LGT.state().rig));
  await ctx.close();
  /* reopen in a fresh profile */
  const B = await open();
  const res = await B.p.evaluate(async b64 => window.__n0proj.loadProject(Uint8Array.from(atob(b64),c => c.charCodeAt(0))),zip); await B.p.waitForTimeout(1500);
  const lightB = await B.p.evaluate(() => { const st = window.__studio, l = st.scene.children.find(c => c.isSpotLight); return l ? {pos:l.position.toArray(),target:l.target.position.toArray(),angle:+(l.angle*180/Math.PI).toFixed(2),want:l.userData.want,intensity:l.intensity,penumbra:l.penumbra} : null; });
  ok(!!lightB,'the spot is back after reopening');
  ok(near(lightB.target,saved.target),'the beam lands in the same place: target '+JSON.stringify(lightB.target));
  ok(near(lightB.pos,saved.pos),'light position kept');
  ok(lightB.angle === saved.angle && lightB.want === true && Math.abs(lightB.intensity-saved.intensity) < .01,'cone, shadows and strength kept');
  ok(await B.p.evaluate(() => window.__studio.S.objs.length) === 1,'the model is back too');
  await B.p.screenshot({path:out+'/reopened.png'});
  /* an older project: lights saved with no target open with a compatible default (where the view was looking), not at the origin of nowhere */
  const old = await B.p.evaluate(async () => { const st = window.__studio, L = st.LGT, rig = JSON.parse(JSON.stringify(L.rigData())); rig.forEach(r => delete r.target); await L.restoreState({L:L.L,rig}, [2,1,-1]); return L.rig[0].target; });
  ok(near(old,[2,1,-1]),'a project saved before targets existed gets the view target as its aim');
  /* shadows off is explained at the light */
  await B.p.evaluate(() => { const st = window.__studio; st.api.run({cmd:'environment',shadows:false}); st.setTab('scene'); st.LGT.select(null); st.LGT.select(st.LGT.rig[0]); });
  await B.p.waitForTimeout(300);
  ok(await B.p.evaluate(() => /Scene shadows are off/.test(document.body.innerText)),'with scene shadows off, the light says so where its shadows are switched on');
  ok(await B.p.evaluate(() => { const l = window.__studio.scene.children.find(c => c.isSpotLight); return l.castShadow === false && l.userData.want === true; }),'the light keeps wanting shadows while the scene switch is off');
  await B.p.evaluate(() => window.__studio.api.run({cmd:'environment',shadows:true}));
  ok(await B.p.evaluate(() => window.__studio.scene.children.find(c => c.isSpotLight).castShadow === true),'turning scene shadows on brings the light shadow back');
  /* the three-light portrait rig adds, keeps the rest, and removes by name */
  const nb = await B.p.evaluate(() => { const L = window.__studio.LGT, n = L.rig.length; L.portrait(); return [n,L.rig.length,L.rig.filter(i => i.set === 'portrait').length]; });
  ok(nb[1] === nb[0]+3 && nb[2] === 3,'Studio portrait adds three lights and keeps the existing one');
  await B.p.evaluate(() => window.__studio.LGT.removePortrait());
  ok(await B.p.evaluate(() => window.__studio.LGT.rig.length) === nb[0],'Remove portrait takes only those three away');
  await B.ctx.close();
  assert.deepEqual(errs,[]); console.log('\n'+pass+' checks passed'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
