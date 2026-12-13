// Screenshots of the navigation slice in Blank: the house with the navmesh overlay, then walkers inside and outside after Play.
// Run: node tools/nav-shots.mjs [outDir]   (software GL: images are for checking the work, frame times are not a benchmark)
import { launch } from './cdp.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'docs/ascension/nav'; mkdirSync(out, { recursive: true });
const b = await launch({ width: 1000, height: 640, mobile: false });
await b.open('/core.html?start=blank');
const ev = b.eval;
const r = await ev(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(800);const a=n0.app;for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);window.__w=wait;const ex=c=>n0.exec(c);
 ex({cmd:'scene.new',preset:'blank'});const w=(x,z,ry,len,o)=>ex({cmd:'entity.create',prefab:'build.wall',position:[x,0,z],rotationDeg:[0,ry,0],parameters:{length:len,height:2.8,opening:o||'none'}});
 w(0,-4,0,10);w(0,4,0,10,'door');w(-5,0,90,8);w(5,0,90,8);ex({cmd:'entity.create',id:'frontdoor',prefab:'interact.door',position:[0,0,4],parameters:{width:1.0}});
 ex({cmd:'entity.create',prefab:'build.stairs',position:[9,0,-2],rotationDeg:[0,90,0],parameters:{width:1.4,length:3.2,height:2.8,steps:14}});ex({cmd:'entity.create',prefab:'build.floor',position:[12.6,2.6,-2],parameters:{width:4,depth:4}});
 const b=await ex({cmd:'nav.build'});await ex({cmd:'nav.pedestrians',count:6,center:[3,2],radius:16,seed:5});ex({cmd:'nav.debug',on:true});
 a.setMode('edit');return JSON.stringify({tris:b.navTris,area:b.walkableArea,ms:b.buildMs})})()`);
console.log('built', r);
const cam = (x, y, z, tx, ty, tz) => ev(`(()=>{const a=n0.app;a.cam.camera.position.set(${x},${y},${z});a.cam.camera.lookAt(${tx},${ty},${tz});return 1})()`);
const view = `(async()=>{const a=n0.app,P=a.player;P.pos.set(5,0,12);P.prev.copy(P.pos);a.phys.teleport&&a.phys.teleport(P);a.rig.setView(0,0.8,26);a.rig.snap();await window.__w(500);return 1})()`;
await ev(view); await b.shot(out + '/01-navmesh-overlay.png');
await ev(`(async()=>{const a=n0.app;n0.exec({cmd:'level.play'});await window.__w(500);a.setMode('explore');for(let i=0;i<900;i++){a.fixedStep({},false);if(i%3===0)await Promise.resolve()}await window.__w(300);return 1})()`);
await ev(view);
await b.shot(out + '/02-walkers-after-play.png');
console.log(await ev(`JSON.stringify(n0.exec({cmd:'nav.walkers'}).walkers.map(w=>[w.state,w.pos,w.trips,w.doorsOpened]))`));
await b.close();
