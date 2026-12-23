// Actual Orchard settings controls + same-origin Room CRT bridge + pixel-backed
// preview canvas, with unbundled source in an isolated Chromium (no WebGL).
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launch} from './cdp.mjs';
const html=await readFile(new URL('../desktop.html',import.meta.url),'utf8');
const desktop=html.replace(/src="assets\/desktop\.js(?:\?[^"]*)?"/,'src="src/desktop/main.js"');
const harness=`<!doctype html><meta charset="utf-8"><canvas id="preview" width="640" height="480"></canvas><div id="crt" style="display:none"><div id="sitebar">Monitor <button id="btnRoom">Room</button><button id="btnCrt"></button><button id="btnFull"></button><button id="btnTab"></button><span id="apptitle"></span></div><div id="tube"><div id="vp"><iframe id="site"></iframe></div></div></div><script type="module">
import {createScreen} from '/src/room/crt.js';
import {createDesktopPreview} from '/src/room/desktop-preview.js';
const $=id=>document.getElementById(id);
window.draws=0;
window.preview=createDesktopPreview({canvas:$('preview'),onDraw:()=>draws++});
window.screenUI=createScreen({$,getRect:()=>({x:0,y:0,w:640,h:480}),onExit:()=>screenUI.hide(),onWallpaper:preview.setWallpaper});
window.pixels=()=>[...$('preview').getContext('2d').getImageData(310,205,1,1).data];
</script>`;
const b=await launch({width:1280,height:800,args:['--disable-gpu','--disable-webgl'],request:(q,r)=>{
 const path=q.url.split('?')[0];
 if(path==='/wallpaper-test.html'||path==='/desktop.html'){r.writeHead(200,{'content-type':'text/html'});r.end(path==='/desktop.html'?desktop:harness);return true}
 return false;
}});
const evalOK=async s=>{const v=await b.eval(s);assert(!String(v).startsWith('threw:'),v);return v};
const wait=async s=>{for(let i=0;i<50;i++){if(await evalOK(s))return;await b.sleep(100)}assert.fail('timed out: '+s)};
const child="document.querySelector('#site').contentWindow";
const expected=`(()=>{const im=${child}.document.getElementById('wall'),c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d'),k=Math.max(640/im.naturalWidth,480/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;x.drawImage(im,(640-w)/2,(480-h)/2,w,h);return [...x.getImageData(310,205,1,1).data]})()`;
try{
 assert(await b.open('/wallpaper-test.html','!!window.screenUI'));
 assert.equal(await evalOK('preview.wallpaper'),0);
 await wait('draws>=2');
 await evalOK('screenUI.show()');await wait('screenUI.ready');
 await evalOK(`${child}.document.querySelector('#dock [data-app=settings]').click()`);
 await wait(`!!${child}.document.querySelector('[aria-label="Bruised plum"]')`);
 const initial=await evalOK('pixels()'),d0=await evalOK('draws');
 await evalOK(`${child}.document.querySelector('[aria-label="Bruised plum"]').click()`);
 await wait(`preview.wallpaper===1&&draws>=${d0+2}&&${child}.document.querySelector('#wall').complete`);
 assert.deepEqual(await evalOK('pixels()'),await evalOK(expected));assert.notDeepEqual(await evalOK('pixels()'),initial);
 const prune=await evalOK('pixels()');
 // Leave via the outer CRT return button, then reopen without a reload.
 await evalOK("document.getElementById('btnRoom').click()");
 await wait("document.getElementById('crt').style.display==='none'");
 assert.deepEqual(await evalOK('pixels()'),prune);
 await evalOK('screenUI.show()');await wait('screenUI.open');
 assert.equal(await evalOK(`${child}.N0Desktop.state().wall`),1);
 // Click a second wallpaper and reload the Room immediately after notification.
 const d1=await evalOK('draws');
 await evalOK(`${child}.document.querySelector('[aria-label="Deep blue"]').click()`);
 await wait(`preview.wallpaper===5&&draws>=${d1+2}`);
 const blue=await evalOK('pixels()');assert.notDeepEqual(blue,prune);
 assert(await b.open('/wallpaper-test.html','!!window.screenUI'));
 await wait('draws>=2');
 assert.equal(await evalOK('preview.wallpaper'),5);assert.equal(await evalOK('screenUI.ready'),false);
 assert.deepEqual(await evalOK('pixels()'),blue);
 await evalOK('screenUI.show()');await wait('screenUI.ready');
 assert.equal(await evalOK(`${child}.N0Desktop.state().wall`),5);
 assert.deepEqual(await evalOK('pixels()'),await evalOK(expected));
 console.log('Room wallpaper: real Orchard Settings selection changed actual preview pixels, CRT close/reopen and fresh Room reload retained them; child state and aspect-correct wallpaper pixels agree.');
}finally{b.close()}
