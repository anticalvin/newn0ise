// Scene Direction: roles that survive asset swaps, anchors, shots with cuts, a recorded take baked to sparse editable keys, handoff to play, and an export where the project is separate from plate/clip/frames/camera. Run: node tools/core-smoke.mjs direction:
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));const ex=c=>n0.exec(c);const a=n0.app;await wait(500);";
const SETUP="ex({cmd:'direction.batch',label:'blocking',commands:[{cmd:'direction.role',id:'hero',kind:'actor',bind:'kenney.char.a'},{cmd:'direction.role',id:'car',kind:'vehicle',bind:'coupe'},{cmd:'direction.anchor',id:'driveway',pos:[0,1.6,0],yaw:0},{cmd:'direction.anchor',id:'street',pos:[0,1.6,12]},{cmd:'direction.anchor',id:'door',pos:[6,1.6,30],yaw:1.2},{cmd:'direction.shot',id:'s1',dur:5,from:'driveway',to:'street',look:'car'},{cmd:'direction.shot',id:'s2',dur:5,from:'street',to:'door',look:'car'},{cmd:'direction.shot',id:'s3',dur:5,from:'door',look:'hero',fov:35},{cmd:'direction.shot',id:'s4',dur:0.01,from:'door'}]});";
t('direction: roles, anchors and shots validate with a path to the error, three cuts land at shot ends, and one undo reverses a whole batch','/core.html?start=blank',`async()=>{${H}
let r=ex({cmd:'direction.batch',commands:[{cmd:'direction.role',id:'Bad Id'}]});if(r.ok||!/path|id/.test(JSON.stringify(r)))return 'bad role id accepted: '+JSON.stringify(r);
r=ex({cmd:'direction.batch',commands:[{cmd:'direction.role',id:'hero'},{cmd:'direction.shot',id:'x',dur:2,from:'nowhere'}]});if(r.ok)return 'shot with a missing anchor accepted';if(Object.keys(ex({cmd:'direction.state'}).roles).length)return 'failed batch left a role behind';
${SETUP.replace(",{cmd:'direction.shot',id:'s4',dur:0.01,from:'door'}","")}
const s=ex({cmd:'direction.state'});if(s.duration!==15)return 'duration '+s.duration;if(JSON.stringify(s.cuts)!=='[5,10]')return 'cuts '+JSON.stringify(s.cuts);if(s.problems.length)return s.problems.join();
const c1=ex({cmd:'direction.frame',t:2.5}).camera,c2=ex({cmd:'direction.frame',t:7.5}).camera;if(c1.shot!=='s1'||c2.shot!=='s2')return 'cut at wrong time '+c1.shot+' '+c2.shot;if(!(c1.pos[2]>0&&c1.pos[2]<12))return 'camera not between anchors';
n0.exec({cmd:'undo'});if(Object.keys(ex({cmd:'direction.state'}).roles).length||ex({cmd:'direction.state'}).shots.length)return 'one undo did not reverse the batch';n0.exec({cmd:'redo'});if(ex({cmd:'direction.state'}).shots.length!==3)return 'redo failed';
r=ex({cmd:'direction.remove',kind:'anchor',id:'street'});if(r.ok)return 'removed an anchor a shot still uses';return true}`);
t('direction: swapping the asset behind a role keeps its id, anchors, shots and tracks; undo swaps back','/core.html?start=blank',`async()=>{${H}${SETUP.replace(",{cmd:'direction.shot',id:'s4',dur:0.01,from:'door'}","")}
ex({cmd:'direction.key',role:'car',t:0,pos:[0,0,0]});ex({cmd:'direction.key',role:'car',t:10,pos:[0,0,30]});const before=JSON.stringify(ex({cmd:'direction.frame',t:5}));
const r=ex({cmd:'direction.swap',id:'car',bind:'utility'});if(!r.ok)return r.msg;const st=ex({cmd:'direction.state'});if(st.roles.car.bind!=='utility'||!st.roles.car)return 'swap did not bind';
if(JSON.stringify(ex({cmd:'direction.frame',t:5}))!==before)return 'swap moved the camera or the track';if(st.tracks.car!==2||st.shots.length!==3||st.problems.length)return 'swap broke references: '+JSON.stringify(st.problems);
if(ex({cmd:'direction.swap',id:'ghost',bind:'x'}).ok)return 'swapped a role that does not exist';n0.exec({cmd:'undo'});if(ex({cmd:'direction.state'}).roles.car.bind!=='coupe')return 'undo did not swap back';return true}`);
t('direction: a recorded take bakes to sparse editable keys that stay within tolerance, and undo restores the old track','/core.html?start=blank',`async()=>{${H}${SETUP.replace(",{cmd:'direction.shot',id:'s4',dur:0.01,from:'door'}","")}
ex({cmd:'direction.key',role:'hero',t:0,pos:[9,0,9]});const path=t=>[Math.sin(t*0.8)*6,0,t*2+Math.cos(t*1.7)];
if(!ex({cmd:'direction.take',action:'start',roles:['hero']}).ok)return 'start failed';if(ex({cmd:'direction.take',action:'start',roles:['hero']}).ok)return 'second take allowed while recording';
for(let i=0;i<=450;i++){const tt=i/30;ex({cmd:'direction.take',action:'sample',t:tt,poses:{hero:{pos:path(tt),yaw:Math.sin(tt)}}})}
const r=ex({cmd:'direction.take',action:'stop',eps:0.05});if(!r.ok)return r.msg;const n=r.keys.hero;if(!(n>8&&n<200))return 'baked key count '+n+' from '+r.raw;
let worst=0;for(let i=0;i<=450;i+=3){const tt=i/30,p=ex({cmd:'direction.frame',t:tt}).roles.hero.pos,q=path(tt);worst=Math.max(worst,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]))}
if(worst>0.15)return 'baked track strays '+worst.toFixed(3)+' m with '+n+' keys';
if(!ex({cmd:'direction.key',role:'hero',t:4,pos:[0,2,0]}).ok)return 'cannot edit a baked key';if(Math.abs(ex({cmd:'direction.frame',t:4}).roles.hero.pos[1]-2)>1e-6)return 'edited key not honoured';
n0.exec({cmd:'undo'});n0.exec({cmd:'undo'});const k=ex({cmd:'direction.state'}).tracks.hero;if(k!==1)return 'undo did not restore the old track: '+k;return true}`);
t('direction: handoff gives pose and velocity at the cut, and export keeps the editable project separate from clay plate, clip, frames and camera; the project survives a save and reopen','/core.html?start=blank',`async()=>{${H}${SETUP.replace(",{cmd:'direction.shot',id:'s4',dur:0.01,from:'door'}","")}
ex({cmd:'direction.key',role:'car',t:0,pos:[0,0,0]});ex({cmd:'direction.key',role:'car',t:10,pos:[0,0,50]});
const h=ex({cmd:'direction.handoff',t:5,apply:false});if(!h.ok)return h.msg;const c=h.roles.car;if(Math.abs(c.pos[2]-25)>0.01||Math.abs(c.vel[2]-5)>0.1)return 'handoff pose/velocity wrong '+JSON.stringify(c);
const e=ex({cmd:'direction.export',fps:10});if(!e.project||!e.camera||!e.plate||!e.preview||!e.frames)return 'export parts missing';if(JSON.stringify(e.project).match(/frames|clip|plate/i))return 'project holds rendered outputs';if(e.camera.keys.length!==151)return 'camera keys '+e.camera.keys.length;if(e.frames.count!==151)return 'frames '+e.frames.count;
const doc=await n0.app.core.serialize();if(!doc.direction||Object.keys(doc.direction.roles).length!==2)return 'direction not saved with the scene';
const before=JSON.stringify(ex({cmd:'direction.export'}).project);const d2=JSON.parse(JSON.stringify(doc));n0.exec({cmd:'undo'});n0.exec({cmd:'undo'});
await n0.app.core.load(d2);const after=JSON.stringify(ex({cmd:'direction.export'}).project);if(before!==after)return 'project changed across save and reopen';
await n0.app.core.load(JSON.parse(JSON.stringify({...d2,direction:undefined})));if(Object.keys(ex({cmd:'direction.state'}).roles).length)return 'a scene without direction should open with none';return true}`);
// Agent authoring end to end: one validated batch authors a 15 s driveway-to-venue shot with three cuts, a manual swap, then a playable drive from the handoff pose, save, reopen, export.
t('direction: agent authors a 15 s three-cut driveway-to-venue shot, swaps the car by hand, drives from the handoff pose, saves, reopens and exports','/core.html?start=vehicles',`async()=>{${H}
for(let i=0;i<120&&!(a.vlab&&a.vlab.cars.length);i++)await wait(200);const L=a.vlab;if(!L.cars.length)return 'lab did not start';
const batch=ex({cmd:'direction.batch',label:'agent: driveway to venue',commands:[
{cmd:'direction.role',id:'car',kind:'vehicle',bind:'coupe'},{cmd:'direction.role',id:'hero',kind:'actor',bind:'player'},
{cmd:'direction.anchor',id:'driveway',pos:[80,2,-110],yaw:0},{cmd:'direction.anchor',id:'road',pos:[84,3,-95]},{cmd:'direction.anchor',id:'venue',pos:[80,2,-60],yaw:0.4},
{cmd:'direction.shot',id:'wide',dur:5,from:'driveway',to:'road',look:'car'},{cmd:'direction.shot',id:'follow',dur:6,from:'road',to:'venue',look:'car',fov:40},{cmd:'direction.shot',id:'arrive',dur:4,from:'venue',look:'car'},
{cmd:'direction.key',role:'car',t:0,pos:[80,0,-110]},{cmd:'direction.key',role:'car',t:15,pos:[80,0,-60]}]});if(!batch.ok)return batch.msg;
const s=ex({cmd:'direction.state'});if(s.duration!==15||s.cuts.length!==2||s.shots.length!==3)return 'shape '+s.duration+' '+JSON.stringify(s.cuts);
// "three cuts" = three shots, two cut points inside the piece plus the opening cut in.
if(!ex({cmd:'direction.swap',id:'car',bind:'utility'}).ok)return 'manual swap failed';if(ex({cmd:'direction.state'}).problems.length)return 'swap broke the shot';
const h=ex({cmd:'direction.handoff',t:10,apply:false});if(!h.ok||Math.abs(h.roles.car.pos[2]+76.67)>0.1)return 'handoff pose '+JSON.stringify(h.roles.car);
const car=L.cur;car.reset(h.roles.car.pos[0],0,h.roles.car.pos[2],h.roles.car.yaw);for(let i=0;i<60;i++)a.fixedStep({},false);const z0=car.cp.z,C=L.ctl={thr:1,str:0,brk:0,hb:0};for(let i=0;i<180;i++)a.fixedStep({},false);if(!(Math.abs(car.cp.z-z0)>3))return 'car is not drivable after handoff: '+z0+' -> '+car.cp.z;L.ctl=null;
const before=JSON.stringify(ex({cmd:'direction.export'}).project),doc=JSON.parse(JSON.stringify(await a.core.serialize()));if(!doc.direction)return 'not saved';
await a.core.load(JSON.parse(JSON.stringify({...doc,direction:undefined})));if(Object.keys(ex({cmd:'direction.state'}).roles).length)return 'did not clear';await a.core.load(doc);
const e=ex({cmd:'direction.export',fps:30});if(JSON.stringify(e.project)!==before)return 'reopened project differs';if(e.camera.keys.length!==451||e.frames.count!==451)return 'export size '+e.camera.keys.length;return true}`);
