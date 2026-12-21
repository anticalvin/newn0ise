// User-facing Lab Vector variation intensity should refine the current family, not reroll it.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const b=await launch({width:390,height:844,mobile:true});
try {
  assert.ok(await b.open('/lab.html',"!!window.n0vector"));
  const click=s=>b.eval(`document.querySelector(${JSON.stringify(s)}).click()`);
  const doc=()=>b.eval("n0vector.run({cmd:'getVectorDocument'})");
  const intensity=async value=>{await b.eval(`{const el=document.querySelector('#vvar-int');el.value=${value};el.dispatchEvent(new Event('input'));} new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))`);};
  await click('#modeVector');const source=await doc();
  await click('[data-vector-drawer=variations]');
  await intensity(5);await click('#vvar-grid button:nth-child(2)');const low=await doc();
  await intensity(100);await click('#vvar-grid button:nth-child(2)');const full=await doc();
  await intensity(5);await click('#vvar-grid button:nth-child(2)');const again=await doc();
  console.log(JSON.stringify({sourceCount:source.parameters.count,low:{seed:low.seed,count:low.parameters.count},full:{seed:full.seed,count:full.parameters.count},again:{seed:again.seed,count:again.parameters.count}}));
  assert.equal(full.seed,low.seed,'adjusting intensity must keep the same neighbor seed');
  assert.deepEqual(again,low,'returning the slider restores exactly the same variant');
  assert.equal(low.parameters.count,Math.round(source.parameters.count+.05*(full.parameters.count-source.parameters.count)),'fractional integer controls should interpolate, not jump to full variation');
  await b.eval("window.firstThumb=document.querySelector('#vvar-grid button svg');document.querySelector('#vvar-grid button:nth-child(3)').focus();document.querySelector('#vvar-grid button:nth-child(3)').click()");
  assert.equal(await b.eval("firstThumb.isConnected&&document.activeElement===document.querySelector('#vvar-grid button:nth-child(3)')"),true,'selecting a tile preserves thumbnails and keyboard focus');
  await click('#vvar-gen');await click('#vvar-grid button:nth-child(2)');
  assert.notEqual((await doc()).seed,low.seed,'explicit Generate should reroll');
  await click('#vvar-base');assert.deepEqual(await doc(),source);
  console.log('PASS: a stable variation at two intensities, exact restoration, no thumbnail rebuild on selection, explicit Generate rerolls.');
}finally{await b.close();}
