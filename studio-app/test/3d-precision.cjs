// Run against node studio-app/test/serve.cjs 8884 with PW pointing to Playwright.
const {chromium}=require(process.env.PW||'playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const tap=text=>p.getByText(text,{exact:true}).filter({visible:true}).first().tap();
    async function start(){
      await p.goto(process.env.URL||'http://127.0.0.1:8884/3d.html');
      await p.tap('.card[data-go=scene]');
      await tap('Mechanical parts');
    }
    await start();
    await tap('Add gear');await tap('Precision & repeat');
    await tap('0.1');await tap('15°');await tap('Circle');
    await p.locator('details[open] button:text-is("Z")').first().tap();
    await tap('Create array');
    const result=await p.evaluate(()=>[window.__kit.tc.translationSnap,window.__kit.tc.rotationSnap,...window.__studio.S.objs.map(o=>o.root.geometry.attributes.position.count)]);
    assert.equal(result[0],.1);assert.equal(result[1],Math.PI/12);assert.equal(result[3],6*result[2]);
    await start();await tap('Watch study');
    await p.tap('[data-q=objects]');await p.tap('.orow .nm:text-is("Brass")');
    await p.tap('[data-q=mat]');await p.tap('.ms-flow [data-k=paint]');
    await tap('Weathered finishes');await tap('Add finish layer');await tap('Add mask');
    const alpha=()=>p.evaluate(()=>Object.values(window.__studio.S.objs.find(o=>o.name==='Brass').paint.sets)[0].layers[window.__studio.S.objs.find(o=>o.name==='Brass').paint.meta.active].mask.getContext('2d').getImageData(0,0,1,1).data[3]);
    await tap('Invert mask');assert.equal(await alpha(),0);
    await tap('Invert mask');assert.equal(await alpha(),255);
    await tap('Copy layer');await tap('Delete');
    await p.tap('[data-q=scene]');
    const report=await p.evaluate(async()=>{
      const pr=window.__n0proj,save=await pr.projectFiles();
      await pr.loadProject(new Uint8Array(await pr.zipStore(save.files).arrayBuffer()));
      const objects=window.__studio.S.objs;
      return {skipped:save.skipped,parts:objects.length,uv:objects.every(o=>!!o.root.geometry.attributes.uv),
        maps:Object.keys(save.files).filter(k=>k.endsWith('.png')).length,
        triangles:objects.reduce((n,o)=>n+o.root.geometry.attributes.position.count/3,0)};
    });
    assert.deepEqual(errors,[]);assert.deepEqual(report.skipped,[]);
    assert.equal(report.parts,5);assert.ok(report.uv);assert.equal(report.maps,5);assert.ok(report.triangles>100000);
    console.log(report);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
