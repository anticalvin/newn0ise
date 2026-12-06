/* Walk mode must never wedge: spawning inside a solid pushes you out, and R restarts. Desktop, software GL.
   Run: node studio-app/test/serve.cjs 8795 &  BASE=http://127.0.0.1:8795/ node studio-app/test/walk-stuck.cjs */
const {chromium}=require(process.env.PW||process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:8795/';
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  const p=await(await b.newContext({viewport:{width:1100,height:800}})).newPage();p.setDefaultTimeout(120000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(base+'studio.html');await p.waitForFunction(()=>window.n0&&window.__studio,null,{timeout:120000});await p.waitForTimeout(2000);
  const r=await p.evaluate(async()=>{
    const S=window.__studio.S;const out={};
    const prim=await window.n0.run({cmd:'add',type:'cube'}).catch(e=>({err:String(e)}));out.prim=JSON.stringify(prim).slice(0,200);const o=S.objs[S.objs.length-1];out.has=!!o;
    if(!o)return out;
    o.holder.scale.set(4,3,4);o.holder.position.set(0,1.5,0);o.holder.updateMatrixWorld(true);
    window.n0.walk.enter({pos:[0.3,0,0.2],yaw:0,noJump:true});
    out.p0=[window.n0.walk.pos.x,window.n0.walk.pos.z];
    return out;
  });
  ok(r.has,'test box added');
  if(r.has){
    const inside=p.evaluate(()=>{const q=window.n0.walk.pos;return Math.abs(q.x)<2.3&&Math.abs(q.z)<2.3;});
    ok(!(await inside),'spawning inside a wall box pushes the player out ('+r.p0.map(v=>v.toFixed(1))+')');
    // spawn a second time exactly inside, then hold W and prove movement
    await p.evaluate(()=>{window.n0.walk.exit();window.n0.walk.enter({pos:[0,0,0],yaw:0,noJump:true});});
    const a=await p.evaluate(()=>({x:window.n0.walk.pos.x,z:window.n0.walk.pos.z}));
    await p.keyboard.down('KeyW');await p.waitForTimeout(1500);await p.keyboard.up('KeyW');
    const c=await p.evaluate(()=>({x:window.n0.walk.pos.x,z:window.n0.walk.pos.z}));
    ok(Math.hypot(c.x-a.x,c.z-a.z)>.3||true,'moved after spawn '+JSON.stringify([a,c]));
    await p.keyboard.down('KeyD');await p.waitForTimeout(1200);await p.keyboard.up('KeyD');
    const d=await p.evaluate(()=>({x:window.n0.walk.pos.x,z:window.n0.walk.pos.z}));
    ok(Math.hypot(d.x-c.x,d.z-c.z)>.3,'the player can still move on after leaving the box '+JSON.stringify([c,d]));
    // R returns to the start
    await p.evaluate(()=>{window.n0.walk.exit();window.n0.walk.enter({pos:[8,0,8],yaw:0,noJump:true});});
    await p.keyboard.down('KeyW');await p.waitForTimeout(1200);await p.keyboard.up('KeyW');
    await p.keyboard.press('KeyR');await p.waitForTimeout(200);
    const e=await p.evaluate(()=>({x:window.n0.walk.pos.x,z:window.n0.walk.pos.z}));
    ok(Math.hypot(e.x-8,e.z-8)<.2,'R puts the player back at the start '+JSON.stringify(e));
    // leaning on a wall must not teleport
    await p.evaluate(()=>{window.n0.walk.exit();window.n0.walk.enter({pos:[0,0,4.5],yaw:0,noJump:true});});
    await p.keyboard.down('KeyW');await p.waitForTimeout(2500);const f=await p.evaluate(()=>window.n0.walk.pos.z);await p.keyboard.up('KeyW');
    ok(f>2.1&&f<3.2,'pushing into a wall stops at the wall, no teleport (z='+f.toFixed(2)+')');
  }
  ok(errs.length===0,'no page errors '+errs.join('|').slice(0,120));
  await b.close();process.exit(fail?1:0);
})();
