/* SDF modelling as an agent does it: add a named model, read the outline, change one part, measure, get plain errors. Desktop, software GL.
   Run: node studio-app/test/serve.cjs 8797 &  BASE=http://127.0.0.1:8797/ node studio-app/test/sdf-agent.cjs */
const {chromium}=require(process.env.PW||process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:8797/';
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  const p=await(await b.newContext({viewport:{width:1100,height:800}})).newPage();p.setDefaultTimeout(120000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(base+'studio.html');await p.waitForFunction(()=>window.n0&&window.__studio,null,{timeout:120000});await p.waitForTimeout(1500);
  const run=c=>p.evaluate(async c=>{try{return {ok:await window.n0.run(c)};}catch(e){return {err:e.message};}},c);
  const lamp={sdf:1,res:48,materials:[{name:'brass',color:'#b08d57'},{name:'shade',color:'#e9e4d8'}],tree:{t:'union',k:.05,children:[
    {t:'cylinder',r:.28,h:.06,name:'base',pos:[0,.03,0]},{t:'capsule',h:.9,r:.025,name:'stem',pos:[0,.5,0]},{t:'cone',r:.38,h:.4,name:'shade',pos:[0,1.15,0],shell:.004,mat:1,rot:[180,0,0]}]}};
  let r=await run({cmd:'sdf',op:'add',recipe:lamp,name:'Lamp'});ok(!!r.ok&&r.ok.outline&&r.ok.outline.length===4,'add returns the outline');
  ok(r.ok.warnings.some(w=>/shade/.test(w)&&/shell/.test(w)),'add warns about the thin shade shell: '+JSON.stringify(r.ok.warnings));
  const id=r.ok.id;
  r=await run({cmd:'sdf',op:'edit',id,edits:[{node:'stem',set:{r:.04}},{node:'shade',set:{shell:.06}},{parent:'root',add:{t:'sphere',r:.07,name:'bulb',pos:[0,1.05,0]}}]});
  ok(!!r.ok&&r.ok.outline.some(l=>/bulb/.test(l))&&r.ok.warnings.length===0,'edit changes parts by name and clears the warnings: '+(r.err||JSON.stringify(r.ok&&r.ok.warnings)));
  r=await run({cmd:'sdf',op:'edit',id,edits:[{node:'stm',set:{r:1}}]});ok(/No part is called “stm”.*Named parts/.test(r.err||''),'a wrong name says what the names are: '+r.err);
  r=await run({cmd:'sdf',op:'edit',id,edits:[{node:'stem',set:{r:'wide'}}]});ok(/Edit 1: .*must be a number/.test(r.err||''),'a bad value names the edit and the field: '+r.err);
  r=await run({cmd:'sdf',op:'measure',id});ok(r.ok&&r.ok.bake&&typeof r.ok.bake.closed==='boolean'&&r.ok.bake.triangles>1000&&r.ok.size[1]>1.3,'measure returns size, triangles and the closed check: '+JSON.stringify(r.ok&&r.ok.bake));
  r=await run({cmd:'sdf',op:'outline',id});ok(r.ok&&r.ok.outline.length===5,'outline lists every part');
  r=await run({cmd:'sdf',op:'describe'});ok(r.ok&&r.ok.ops.includes('edit')&&/edit/.test(JSON.stringify(r.ok.edit)),'describe documents edit');
  ok(errs.length===0,'no page errors '+errs.join('|').slice(0,120));
  await b.close();process.exit(fail?1:0);
})();
