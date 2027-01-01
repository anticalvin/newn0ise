// Real Core bundle and camera routes. Optional MZANZI run needs actual packed
// world assets (N0_CAMERA_FIXTURES can point at a tracked-asset checkout).
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {browser,sleep} from './neural-net-play.mjs';
const base=process.env.N0_CAMERA_FIXTURES||resolve(process.cwd()),M={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const s=createServer(async(q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]);if(p.includes('..'))return r.writeHead(404).end();for(const dir of [process.cwd(),base])try{const b=await readFile(dir+(p==='/'?'/core.html':p));return r.writeHead(200,{'content-type':M[extname(p)]||'application/octet-stream'}).end(b);}catch{}r.writeHead(404).end();});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:980,h:640}),url='http://127.0.0.1:'+s.address().port;
const tap=`const key=t=>window.dispatchEvent(new KeyboardEvent(t,{key:'\`',code:'Backquote',bubbles:true,cancelable:true}));key('keydown');key('keyup');return n0.app.viewGesture.choice`;
try{
 if(!process.argv.includes('--world-only')){
  const p=await b.page(url+'/core.html?start=blank','window.n0&&n0.app.phys.ready&&n0.app.level&&!n0.app.ui.modalOpen()');
  await p.eval(`const a=n0.app;n0.exec({cmd:'session.set',mode:'default',weapons:'none'});a.setMode('explore');a.rig.setView(0,.22,5.2);return a.mode`);
  assert.equal(await p.eval(tap),'first');
  await p.until('n0.app.walkView?.active&&n0.app.camera.near<.06',20000);
  const fp=await p.eval(`const a=n0.app;return {eye:a.camera.position.y-a.player.rpos.y,owner:a.session.owner(),shooter:a.shooter.active}`);
  assert.ok(fp.eye>1.3&&fp.eye<1.75&&fp.owner==='play'&&!fp.shooter,JSON.stringify(fp));console.log('Blank first view without changing controller',fp);
  await p.key('Backquote');await p.until('n0.app.viewGesture.back',10000);
  const back=await p.eval('return n0.app.camera.getWorldDirection(n0.app.player.pos.clone()).z');assert.ok(back>.5);
  await p.key('Backquote',false);await p.until('!n0.app.viewGesture.back&&n0.app.camera.getWorldDirection(n0.app.player.pos.clone()).z<-.5',15000);
  assert.equal(await p.eval('return n0.app.viewGesture.choice'),'first');
  assert.equal(await p.eval(tap),'third');await p.until('!n0.app.walkView?.active&&n0.app.player.root.visible&&n0.app.camera.near>=.09',20000);
  const pad=await p.eval(`const a=n0.app,I=a.input,real=navigator.getGamepads,buttons=Array.from({length:18},()=>({value:0})),gp={connected:true,id:'fixture pad',index:0,axes:[0,0,0,0],buttons};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});I.poll(1/60);buttons[11].value=1;I.poll(1/60);buttons[11].value=0;I.poll(1/60);Object.defineProperty(navigator,'getGamepads',{configurable:true,value:real});return a.viewGesture.choice`);
  assert.equal(pad,'first');await p.until('n0.app.walkView?.active',20000);
  await p.eval(`n0.app.lv.stop();return true`);await p.until("n0.app.mode==='edit'&&!n0.app.walkView?.active&&n0.app.player.root.visible",20000);
  console.log('PASS Blank keyboard tap/hold, emulated R3, controller unchanged and Stop restores avatar');
  const setup=await p.eval(`const a=n0.app;const r=n0.exec({cmd:'scene.new',preset:'blank'});const c=n0.exec({cmd:'entity.create',prefab:'vehicle.car',id:'camcar',position:[0,0,8],parameters:{model:'coupe'}});const h=n0.exec({cmd:'entity.create',prefab:'spawn.player',id:'spawn',position:[-2,0,8]});n0.exec({cmd:'session.set',mode:'default',weapons:'none'});const q=n0.exec({cmd:'level.play'});return [r.ok,c.ok,h.ok,q.ok]`);
  assert.deepEqual(setup,[true,true,true,true]);await p.until('n0.app.lv.rt?.cars?.length===1',20000);
  const boarded=await p.eval(`const a=n0.app;const car=a.lv.rt.cars[0];a.hold=true;const step=n=>{for(let i=0;i<n;i++){a.fixedStep({},false);a.player.render(1,1/60);car.render(1,1/60);}};step(120);const r=a.lv.enterCar(car);if(!r.ok){a.hold=false;return r.msg;}step(180);a.hold=false;return a.driving===car`);
  assert.equal(boarded,true);await p.until('n0.app.cabNear!==undefined&&!n0.app.player.root.visible&&n0.app.camera.near<.06',20000);
  const cabin=await p.eval(`const a=n0.app,car=a.driving,p=car.mesh.worldToLocal(a.camera.position.clone());return {p:p.toArray(),roof:car.model.dims.H-.8,seat:car.model.seats[0].position.toArray()}`);
  console.log('Blank cockpit',cabin);assert.ok(cabin.p[1]<=cabin.roof&&cabin.p[1]>cabin.seat[1]);
  assert.equal(await p.eval(tap),'third');await p.until('n0.app.cabNear===undefined&&n0.app.camera.near>=.09&&n0.app.player.root.visible',20000);
  console.log('PASS Blank native car seat first/third person, visibility and near plane restored');
  await p.close();
 }
 if(process.argv.includes('--world')||process.argv.includes('--world-only')){
  const p=await b.page(url+'/core.html?start=world','window.n0&&n0.geo.active&&n0.geo.ready');
  await p.until("n0.geo.regionKey==='capetown'&&n0.geo.ready&&n0.geo.mode==='play'&&!n0.geo.profile&&[...n0.geo.tiles.values()].some(t=>t.state==='ready')",150000);
  await p.eval(`const g=n0.geo;g.street();g.brawl.equip('fists');g.driving=false;return true`);
  await p.until('!n0.geo.home&&!n0.geo.inShop&&!n0.geo.boarding',25000);
  assert.equal(await p.eval(tap),'first');
  await p.until('n0.geo.eyes.hid&&n0.app.camera.near<.06',30000);
  const eye=await p.eval(`const g=n0.geo,a=n0.app,w=g.walker;return {offset:Math.hypot(a.camera.position.x-(w.x-g.origin.x),a.camera.position.z-(w.z-g.origin.z)),height:a.camera.position.y-w.y}`);
  assert.ok(eye.offset<.2&&eye.height>1.2&&eye.height<1.9,JSON.stringify(eye));console.log('Mapped first person',eye);
  assert.equal(await p.eval(tap),'third');await p.until('!n0.geo.eyes.hid&&n0.app.camera.near>.3',30000);
  console.log('PASS mapped camera foot modes; vehicle geometry covered separately by focused tests');
  await p.close();
 }
}finally{await b.close();s.close();}
