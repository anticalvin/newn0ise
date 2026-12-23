// Record an actual moving native canvas inside the same isolated sketch runner.
// A synthetic slow sketch ensures the test exercises missed live samples, not a mock clock.
import assert from 'node:assert/strict';
import {mkdtemp,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {launch} from './cdp.mjs';
const dir=await mkdtemp(join(tmpdir(),'lab-record-'));
const b=await launch({width:1280,height:900});
try{
  await b.send('Network.enable');await b.send('Network.setBlockedURLs',{urls:['*cdnjs.cloudflare.com*']});
  await b.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
  assert.ok(await b.open('/lab.html',"!!document.querySelector('#rec')?.onclick"));
  const sketch=`const c=document.createElement('canvas');c.width=320;c.height=180;document.body.append(c);const g=c.getContext('2d');let i=0;function paint(){g.fillStyle='#101825';g.fillRect(0,0,320,180);g.fillStyle='#efffcc';g.fillRect((++i*23)%270,60,45,55);const t=performance.now()+130;while(performance.now()<t){};setTimeout(paint,180)}paint();`;
  await b.eval(`document.querySelector('#code').value=${JSON.stringify(sketch)};document.querySelector('#run').click()`);await b.sleep(1200);
  const click=async sel=>{const [x,y]=await b.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)});el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);await b.sleep(150);await b.click(x,y);};
  const press=async()=>{if(await b.eval("document.querySelector('#lab-export').hidden"))await click('[data-drawer="export"]');await click('#rec');};
  if(process.env.BASELINE!=='1'){
    await press();await b.sleep(900);
    assert.match(await b.eval("document.querySelector('#rec').textContent"),/Cancel recording/);
    await press();await b.sleep(350);
    assert.match(await b.eval("document.querySelector('#status').textContent"),/Recording canceled/);
    // Wait through the original six-second deadline: no stale video may arrive.
    await b.sleep(6100);assert.deepEqual(await readdir(dir),[]);
    assert.match(await b.eval("document.querySelector('#rec').textContent"),/Record live 6s/);

  }
  await press();
  let files=[];for(let i=0;i<160;i++){files=(await readdir(dir)).filter(n=>/\.(webm|mp4)$/.test(n));if(files.length)break;await b.sleep(100);}
  assert.equal(files.length,1,await b.eval("document.querySelector('#status').textContent+' / '+document.querySelector('#rec').textContent"));const file=join(dir,files[0]);
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));
  const s=info.streams[0];const duration=Number(info.format.duration||s.duration);let frames=execFileSync('ffmpeg',['-v','error','-threads','1','-i',file,'-map','0:v:0','-vf','scale=64:36','-threads','1','-f','framemd5','-'],{encoding:'utf8'}).split('\n').filter(s=>/^0,/.test(s));
  console.log(JSON.stringify({file,frames:s.nb_read_frames,duration,dimensions:[s.width,s.height],status:await b.eval("document.querySelector('#status').textContent"),unique:new Set(frames.map(f=>f.split(',').at(-1).trim())).size}));
  if(process.env.BASELINE==='1')process.exitCode=0;
  else {assert.equal(s.width,320);assert.equal(s.height,180);assert.equal(Number(s.nb_read_frames),72);assert.ok(Math.abs(duration-6)<.03);assert.ok(new Set(frames.map(f=>f.split(',').at(-1).trim())).size>3);
    assert.match(await b.eval("document.querySelector('#status').textContent"),/Saved 6s.*12 fps.*live samples/);
    // No canvas must recover to the idle button, not leave recording half-active.
    await b.eval("document.querySelector('#code').value='// no canvas';document.querySelector('#run').click()");await b.sleep(500);await press();await b.sleep(300);
    assert.match(await b.eval("document.querySelector('#status').textContent"),/has not drawn a canvas/);
    assert.match(await b.eval("document.querySelector('#rec').textContent"),/Record live 6s/);
    // Simulate a browser without a lossy WebP encoder. MediaRecorder itself and the
    // actual live canvas are still native, and the fallback must not claim fixed duration.
    const fallback=sketch+";const native=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(cb,type,q){native.call(this,cb,type==='image/webp'?'image/png':type,q)};";
    await b.eval(`document.querySelector('#code').value=${JSON.stringify(fallback)};document.querySelector('#run').click()`);await b.sleep(800);await press();await b.sleep(900);
    assert.match(await b.eval("document.querySelector('#status').textContent"),/browser fallback/);
    for(let i=0;i<160;i++){files=(await readdir(dir)).filter(n=>/\.(webm|mp4)$/.test(n));if(files.length===2)break;await b.sleep(100)}
    assert.equal(files.length,2);const second=join(dir,files.find(n=>n!==file.split('/').at(-1)));
    const fallbackInfo=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',second],{encoding:'utf8'}));assert.ok(Number(fallbackInfo.streams[0].nb_read_frames)>3);
    assert.match(await b.eval("document.querySelector('#status').textContent"),/duration and frame rate may vary/);
    console.log(JSON.stringify({fallbackFrames:fallbackInfo.streams[0].nb_read_frames,duration:fallbackInfo.format.duration,mode:await b.eval("document.querySelector('#status').textContent")}));
  }
}finally{await b.close();if(!process.env.KEEP)await rm(dir,{recursive:true,force:true});}
