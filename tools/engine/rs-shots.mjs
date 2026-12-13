// Same-camera screenshots, three.js vs ?rs=render, for each scene: docs/bench/<label>/<scene>-{three,rust}.png + info.json
//   node tools/engine/rs-shots.mjs [label=rs-render] [scene ...]
import {withPage} from './page.mjs';import fs from 'node:fs';import {join} from 'node:path';
const args=process.argv.slice(2),label=args[0]||'rs-render',out=join(import.meta.dirname,'../../docs/bench',label);fs.mkdirSync(out,{recursive:true});
const ALL={island:'/core.html?start=island',world:'/core.html?start=world',horde:'/core.html?start=horde&q=med&hero=0',dusk:'/core.html?start=island&dusk=1',rain:'/core.html?start=world&rain=1',
  // north-star: Long Street, Cape Town, dusk, rain, fixed camera (bench-route point 40, walker facing down the street)
  longstreet:'/core.html?start=world&dusk=1&rain=1&shot=longstreet',
  // same camera, same rain, sun just under the horizon (twilight), and the same street dry for comparison
  longstreettwilight:'/core.html?start=world&twilight=1&rain=1&shot=longstreet',longstreetdry:'/core.html?start=world&twilight=1&shot=longstreet'};
const scenes=args.slice(1).length?args.slice(1):['island','world','horde'];const info={};
const SETUP=`(async()=>{const a=n0.app,q=new URLSearchParams(location.search);await new Promise(r=>setTimeout(r,4000));
 if(q.get('shot')==='longstreet'){const R=await (await fetch('data/world/za/capetown/bench-route.json')).json(),p=R.pts[40],q2=R.pts[41];a.geo.exec({cmd:'world.goto',x:p[0],z:p[1]},a.core);for(let i=0;i<200&&!(a.geo.ready&&i>20);i++)await new Promise(r=>setTimeout(r,250));a.geo.walker.yaw=Math.atan2(q2[0]-p[0],q2[1]-p[1]);a.geo.walker.x=p[0];a.geo.walker.z=p[1];a.cam.yaw=a.geo.walker.yaw+Math.PI;a.cam.pitch=0.16;await new Promise(r=>setTimeout(r,6000));}
 if(q.get('dusk'))try{n0.exec({cmd:'environment.set',time:18.6})}catch(e){}
 if(q.get('twilight'))try{n0.exec({cmd:'environment.set',time:18.04})}catch(e){}
 if(q.get('rain')&&a.weather){a.weather.rain=a.weather.target=1;a.weather.wet=1;}
 await new Promise(r=>setTimeout(r,2500));return {rs:a.rs?a.rs.info():{error:a.rsError||'not started'},three:a.renderer.info.render.calls}})()`;
for(const s of scenes){const base=ALL[s]||s;info[s]={};
  for(const [k,q] of [['three',''],['rust','&rs=render']]){
    await withPage(base+q,{flags:['--enable-unsafe-webgpu','--ignore-gpu-blocklist'],size:[1280,720],mobile:false},async(ev,send)=>{
      info[s][k]=await ev(SETUP).catch(e=>({error:String(e.message)}));const shot=await send('Page.captureScreenshot',{format:'png'});if(shot&&shot.data)fs.writeFileSync(join(out,`${s.replace(/\W/g,'')}-${k}.png`),Buffer.from(shot.data,'base64'));});
    console.log(s,k,JSON.stringify(info[s][k]));}}
fs.writeFileSync(join(out,'info.json'),JSON.stringify(info,null,1)+'\n');
