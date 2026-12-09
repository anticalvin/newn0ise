// Urban block frames: crossroads from the air and the street, then the enterable building from outside, the shop, a flat upstairs and the roof, with the player standing in each.
// Software GL unless GL=angle (not a GPU capture). Output docs/core-overhaul/urban-*.png. Run: node tools/shots-core-urban.mjs
import { launch } from './cdp.mjs';
const out = 'docs/core-overhaul/', wait = ms => new Promise(r => setTimeout(r, ms));
const b = await launch({ width: 1280, height: 720, gl: process.env.GL === 'angle' ? 'angle' : 'swiftshader' });
await b.open('/core.html?start=island'); await wait(1500);
await b.eval(`(async()=>{await n0.app.biomes.create('city',{size:3});await new Promise(r=>setTimeout(r,2500));})()`);
const put = (lx, ly, lz, yawLocal, dist, pitch) => b.eval(`(()=>{const a=n0.app,P=a.player;let id;a.entities.recs.forEach((r,k)=>{if(r.prefab==='district.building'&&r.parameters.enterable&&!id)id=k});
 const o=a.entities.rt.get(id).object,r=a.entities.recs.get(id),V=n0.mods.THREE.Vector3,q=o.localToWorld(new V(${lx},0,${lz}));a.hold=false;a.setMode('explore');
 P.pos.set(q.x,r.transform.position[1]+${ly}+0.2,q.z);P.prev.copy(P.pos);P.vel.set(0,0,0);a.phys.teleport(P);for(let i=0;i<60;i++)a.fixedStep({},false);
 const yaw=r.transform.rotation[1]+${yawLocal};P.yaw=yaw;a.cam.yaw=yaw;a.cam.pitch=${pitch};a.cam.dist=${dist};if(a.rig){a.rig.tYaw=yaw;a.rig.tPitch=${pitch};a.rig.snap&&a.rig.snap();}for(let i=0;i<20;i++)a.fixedStep({},false);return 1})()`);
const shots = {
  'shop': [3, 0, 4, 0, 4.5, 0.25],                    // ground floor shop, looking toward the stair wall
  'flat': [3, 3.4, 4, 0, 4.5, 0.25],                  // second storey flat
  'roof': [3, 12, 3, Math.PI, 7, 0.35],
};
for (const [k, v] of Object.entries(shots)) { console.log(k, await put(...v)); await wait(1200); await b.shot(`${out}urban-${k}.png`); }
for (const [nm, yo] of [['exterior', 0]]) {   // orbit camera at the front door
  await b.eval(`(()=>{const a=n0.app;let id;a.entities.recs.forEach((r,k)=>{if(r.parameters.enterable&&!id)id=k});const r=a.entities.recs.get(id),o=a.entities.rt.get(id).object,V=n0.mods.THREE.Vector3,q=o.localToWorld(new V(0,2.2,r.parameters.size[2]/2));
   a.setMode('edit');a.cam.target.copy(q);a.cam.dist=20;a.rig.tPitch=0.2;a.rig.tYaw=r.transform.rotation[1]+${yo};a.rig.snap&&a.rig.snap();return 1})()`); await wait(1500); await b.shot(`${out}urban-${nm}.png`); }
await b.eval(`(()=>{const a=n0.app;a.setMode('edit');a.cam.target.set(0,0,0);a.cam.dist=110;a.rig.tPitch=1.15;a.rig.tYaw=0.8;a.rig.snap&&a.rig.snap();return 1})()`); await wait(1500); await b.shot(`${out}urban-aerial.png`);
await b.close();
