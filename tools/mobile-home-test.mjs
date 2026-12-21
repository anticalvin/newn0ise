// Run with node tools/mobile-home-test.mjs. Chrome defaults to desktop under automation.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';

const b=await launch({width:390,height:844,mobile:true});
const ready="location.pathname.endsWith('/hub.html') && document.querySelectorAll('#tools a').length===9";
try {
  assert.ok(await b.open('/index.html?mobile=1&room',ready));
  assert.deepEqual(await b.eval("Array.from(document.querySelectorAll('#tools a'),a=>a.dataset.tool).sort()"),
    ['3d','board','camera','character','effects','lab','library','nodes','studio']);
  for(const [width,height] of [[320,568],[390,844],[844,390]]){
    await b.send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});
    for(const mode of ['grid','app']){
      await b.eval(`document.querySelector('[data-view="${mode}"]').click()`);
      await b.sleep(200);
      const rects=await b.eval(`Array.from(document.querySelectorAll('#library a')).filter(a=>a.offsetWidth)
        .map(a=>{const r=a.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,r.height]})`);
      assert.equal(rects.length,9);
      for(const [l,t,r,d,h] of rects)assert.ok(l>=0&&t>=0&&r<=width&&d<=height&&h>=44,JSON.stringify({mode,width,l,t,r,d,h}));
      assert.equal(await b.eval("document.querySelector('main').offsetHeight===0"),mode==='grid');
    }
  }
  assert.equal(await b.eval("Array.from(document.querySelectorAll('#n-switch a')).some(a=>/core|room/.test(a.href))"),false);
  await b.eval('navigator.serviceWorker.ready.then(()=>true)');
  await b.send('Network.enable');
  await b.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  assert.ok(await b.open('/hub.html?mobile=1&offline-check',ready+" && location.search.includes('offline-check')"));
  console.log('Mobile home, layout switching and offline reopening passed');
} finally { b.close(); }
