/* World: "Play as character" asks where to start. Marker on the ground, tap to move it, Play here confirms, Cancel leaves nothing behind. Phone viewport, software GL.
   Run: node studio-app/test/serve.cjs 8795 &  BASE=http://127.0.0.1:8795/ node studio-app/test/world-place.cjs */
const {chromium}=require(process.env.PW||process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:8795/';
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  const p=await(await b.newContext({viewport:{width:430,height:900},hasTouch:true,isMobile:true})).newPage();p.setDefaultTimeout(120000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(base+'studio.html#world');await p.waitForFunction(()=>window.__studio&&window.__studio.S.objs.length>0,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(2500);
  await p.getByRole('button',{name:'Play as character'}).first().tap();await p.waitForTimeout(800);
  ok(await p.evaluate(()=>!!window.__place&&window.__place.on),'pressing Play as character opens the placement step');
  ok(await p.evaluate(()=>!window.__studio.S.objs.some(o=>o.meta&&o.meta.player&&window.n0.walk&&window.n0.walk.on)),'play has not started yet');
  const bar=await p.evaluate(()=>{const r=document.querySelector('[data-placebar]').getBoundingClientRect();return [r.bottom<=innerHeight,r.width<=innerWidth];});
  ok(bar[0]&&bar[1],'the placement bar fits the phone screen');
  const btn=await p.evaluate(()=>[...document.querySelectorAll('[data-placebar] button')].map(b=>Math.round(b.getBoundingClientRect().height)));
  ok(btn.length===3&&btn.every(h=>h>=44),'three buttons, each at least 44 px tall');
  await p.evaluate(()=>{window.__sheet.setIdx(0,true);dispatchEvent(new Event('resize'));scrollTo(0,0);document.querySelectorAll('*').forEach(e=>{if(e.scrollTop&&e.id!=='panes')e.scrollTop=0;});});await p.waitForTimeout(1500);await p.screenshot({path:(process.env.OUT||'/tmp')+'/world-place0.png'});console.log(JSON.stringify(await p.evaluate(()=>({idx:window.__sheet.idx,h:window.__sheet.h,ht:window.__sheet.ht,ih:innerHeight,cv:[...document.querySelectorAll('canvas')].map(c=>[c.className,c.getBoundingClientRect().top|0,c.getBoundingClientRect().height|0])}))));const d0=await p.evaluate(()=>({...window.__place.pos}));
  /* tap a point left of the screen centre, where the ground is */
  const pt=await p.evaluate(()=>{for(const [x,y] of [[120,420],[300,400],[215,380],[100,330],[330,300],[215,260]]){if(document.elementFromPoint(x,y)!==document.querySelector('canvas:not(.l3d)')&&!(document.elementFromPoint(x,y)&&document.elementFromPoint(x,y).tagName==='CANVAS'))continue;const h=window.__place.hit(x,y);if(h)return {x,y,h};}return null;});
  ok(!!pt,'a screen point maps to the ground');
  await p.touchscreen.tap(pt.x,pt.y);await p.waitForTimeout(400);
  const d1=await p.evaluate(()=>({...window.__place.pos}));
  console.log(JSON.stringify({d0,d1,pt}));ok(Math.hypot(d1.x-pt.h.x,d1.z-pt.h.z)<.05&&Math.hypot(d1.x-d0.x,d1.z-d0.z)>.05,'tapping the ground moves the marker there');
  await p.screenshot({path:(process.env.OUT||'/tmp')+'/world-place.png'});
  await p.getByRole('button',{name:'Play here'}).tap();await p.waitForTimeout(6000);
  const st=await p.evaluate(()=>({on:window.n0.walk.on,start:window.__studio.S.start,place:!!(window.__place&&window.__place.on),bar:!!document.querySelector('[data-placebar]')}));
  ok(st.on&&!st.place&&!st.bar,'Play here starts the game and removes the placement UI');
  ok(Math.hypot(st.start[0]-d1.x,st.start[2]-d1.z)<.05,'the start is the tapped spot');
  const pp=await p.evaluate(()=>{const o=window.__studio.S.objs.find(x=>x.meta&&x.meta.player);return [o.holder.position.x,o.holder.position.z];});
  ok(Math.hypot(pp[0]-d1.x,pp[1]-d1.z)<.6,'the character stands at the chosen spot ('+pp.map(v=>v.toFixed(1))+')');
  await p.evaluate(()=>window.n0.walk.exit());await p.waitForTimeout(500);
  await p.getByRole('button',{name:'Play as character'}).first().tap();await p.waitForTimeout(500);
  await p.getByRole('button',{name:'Cancel'}).tap();await p.waitForTimeout(300);
  ok(await p.evaluate(()=>!document.querySelector('[data-placebar]')&&!window.n0.walk.on),'Cancel removes the bar and marker and does not start');
  ok(errs.length===0,'no page errors '+errs.join('|').slice(0,120));
  await b.close();process.exit(fail?1:0);
})();
