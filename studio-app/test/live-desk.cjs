const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROME,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:375,height:780},hasTouch:true});
    page.setDefaultTimeout(10000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      navigator.mediaDevices.getDisplayMedia=async()=>{
        const c=document.createElement('canvas');
        c.width=320; c.height=180;
        const g=c.getContext('2d');
        setInterval(()=>{g.fillStyle='#1892b0';g.fillRect(0,0,320,180);},50);
        return window.displayFeed=c.captureStream(15);
      };
    });
    await page.goto(process.env.STUDIO_URL||'http://127.0.0.1:8872/studio-app.html');
    await page.click('#launchCreate');
    if(process.env.SCREENSHOT) await page.screenshot({path:process.env.SCREENSHOT+'.home.png'});
    await page.click('#liveDesk');
    const mixer=page.locator('#broadcast');
    assert(await mixer.isVisible());
    await mixer.locator('[data-camera]').click();
    await page.waitForFunction(()=>window.n0iseMotion.doc.layers.some(l=>l.videoId?.startsWith('live:')));
    await page.evaluate(()=>{const m=window.n0iseMotion;window.feed=m.R.media.video(m.doc.layers.find(l=>l.videoId)).srcObject;});
    await mixer.getByText('Save A',{exact:true}).click();
    const layer=mixer.locator('.inputs button').first();
    await layer.click();
    assert.equal(await layer.getAttribute('aria-pressed'),'false');
    await mixer.getByText('Cut A').click();
    assert.equal(await layer.getAttribute('aria-pressed'),'true');
    await mixer.locator('[data-screen]').click();
    await mixer.getByText('Screen',{exact:true}).waitFor();
    await page.waitForFunction(()=>{
      const c=document.querySelector('#broadcast canvas');
      const p=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;
      return p[2]>140 && p[0]<70;
    });
    await mixer.locator('[data-mic]').check();
    await mixer.locator('[data-rec]').click();
    await mixer.getByText('Stop & save',{exact:false}).waitFor();
    await page.waitForTimeout(1150);
    const download=page.waitForEvent('download');
    await mixer.locator('[data-rec]').click();
    assert(require('node:fs').statSync(await (await download).path()).size>500);
    await mixer.locator('[data-off]').click();
    assert(await page.evaluate(()=>[...window.feed.getTracks(),...window.displayFeed.getTracks()].every(t=>t.readyState==='ended')));
    assert(await mixer.evaluate(el=>el.scrollWidth<=el.clientWidth));
    if(process.env.SCREENSHOT) await page.screenshot({path:process.env.SCREENSHOT});
    assert.deepEqual(errors,[]);
    console.log('Phone mixer, camera, cuts, mic recording and release passed');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
