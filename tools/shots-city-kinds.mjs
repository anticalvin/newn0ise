// City realism frames: a seeded city built twice (same seed -> same city), then street-level exterior and interior frames per building kind.
// Software GL unless GL=angle (not a GPU capture). Output docs/city-realism/. Run: SEED=4242 node tools/shots-city-kinds.mjs
import { launch } from './cdp.mjs';
const out = 'docs/city-realism/', wait = ms => new Promise(r => setTimeout(r, ms)), SEED = +process.env.SEED || 4242;
const b = await launch({ width: 1280, height: 720, gl: process.env.GL === 'angle' ? 'angle' : 'swiftshader' });
await b.open('/core.html?start=island'); await wait(1500);
const sig = () => b.eval(`(()=>{let h=0,n=0;n0.app.entities.recs.forEach(r=>{if(r.prefab.startsWith('district.')){n++;h=(h*31+JSON.stringify([r.prefab,r.transform.position,r.parameters]).length*7+Math.round((r.transform.position[0]+r.transform.position[2])*100))|0}});return {n,h}})()`);
const r1 = await b.eval(`(async()=>{const r=await n0.app.biomes.create('city',{size:3,seed:${SEED}});await new Promise(r=>setTimeout(r,1500));return r})()`); console.log('build', JSON.stringify(r1));
const s1 = await sig();
const r2 = await b.eval(`(async()=>{const r=await n0.app.biomes.create('city',{size:3,seed:${SEED}});await new Promise(r=>setTimeout(r,1500));return r})()`);
const s2 = await sig(); console.log('same seed ->', JSON.stringify(s1), JSON.stringify(s2), s1.h === s2.h && s1.n === s2.n ? 'IDENTICAL' : 'DIFFERENT');
const shoot = async (nm) => { await wait(1200); await b.shot(`${out}${nm}.png`); };
await b.eval(`(()=>{const a=n0.app;a.hold=false;a.setMode('edit');a.cam.target.set(0,0,0);a.cam.dist=120;a.rig.tPitch=1.1;a.rig.tYaw=0.8;a.rig.snap&&a.rig.snap();return 1})()`); await shoot('aerial');
// one street-level exterior + (when enterable) interior per kind
const kinds = JSON.parse(await b.eval(`JSON.stringify([...new Set([...n0.app.entities.recs.values()].filter(r=>r.prefab==='district.building'&&r.parameters.kind).map(r=>r.parameters.kind))])`));
for (const k of kinds) {
  for (const ent of [true, false]) {
    const ok = await b.eval(`(()=>{const a=n0.app;let id;a.entities.recs.forEach((r,i)=>{if(!id&&r.prefab==='district.building'&&r.parameters.kind==='${k}'&&!!r.parameters.enterable===${ent})id=i});if(!id)return false;
      const r=a.entities.recs.get(id),o=a.entities.rt.get(id).object,V=n0.mods.THREE.Vector3,[w,h,d]=r.parameters.size,yaw=r.transform.rotation[1],P=a.player;
      a.hold=false;a.setMode('explore');const q=o.localToWorld(new V(0,0,d/2+7));P.pos.set(q.x,a.terrain.hAt(q.x,q.z)+0.3,q.z);P.prev.copy(P.pos);P.vel.set(0,0,0);a.phys.teleport(P);for(let i=0;i<40;i++)a.fixedStep({},false);
      const y=yaw;P.yaw=y;a.cam.yaw=y;a.cam.pitch=0.12;a.cam.dist=5.5;if(a.rig){a.rig.tYaw=y;a.rig.tPitch=0.12;a.rig.snap&&a.rig.snap();}for(let i=0;i<20;i++)a.fixedStep({},false);return true})()`);
    if (!ok) continue; await shoot(`street-${k}-${ent ? 'enterable' : 'closed'}`);
    if (ent) { await b.eval(`(()=>{const a=n0.app;let id;a.entities.recs.forEach((r,i)=>{if(!id&&r.prefab==='district.building'&&r.parameters.kind==='${k}'&&r.parameters.enterable)id=i});const r=a.entities.recs.get(id),o=a.entities.rt.get(id).object,V=n0.mods.THREE.Vector3,[w,h,d]=r.parameters.size;
      const q=o.localToWorld(new V(2.2,1.0,d*0.1));a.setMode('edit');a.cam.target.copy(q);a.cam.dist=4.6;a.rig.tPitch=0.16;a.rig.tYaw=r.transform.rotation[1]+0.5;a.rig.snap&&a.rig.snap();return 1})()`); await shoot(`inside-${k}`); }
    if (ent && (k === 'shop' || k === 'home')) for (const [tag, dy] of [['a', 1.57], ['b', -1.57]]) { await b.eval(`(()=>{const a=n0.app;let id;a.entities.recs.forEach((r,i)=>{if(!id&&r.prefab==='district.building'&&r.parameters.kind==='${k}'&&r.parameters.enterable)id=i});const r=a.entities.recs.get(id),o=a.entities.rt.get(id).object,V=n0.mods.THREE.Vector3,[w,h,d]=r.parameters.size,fh=h/Math.max(2,Math.round(h/3.3));
      const q=o.localToWorld(new V(-w/2+0.3+1.7,fh+0.9,-d/2+0.3+5.2));a.setMode('edit');a.cam.target.copy(q);a.cam.dist=3.6;a.rig.tPitch=0.5;a.rig.tYaw=r.transform.rotation[1]+${dy};a.rig.snap&&a.rig.snap();return 1})()`); await shoot(`stairwell-${k}-${tag}`); }
    await b.eval(`(()=>{const a=n0.app;let id;a.entities.recs.forEach((r,i)=>{if(!id&&r.prefab==='district.building'&&r.parameters.kind==='${k}'&&!!r.parameters.enterable===${ent})id=i});const r=a.entities.recs.get(id),o=a.entities.rt.get(id).object,V=n0.mods.THREE.Vector3,[w,h,d]=r.parameters.size,q=o.localToWorld(new V(0,Math.min(h,9)/2,d/2));a.setMode('edit');a.cam.target.copy(q);a.cam.dist=22;a.rig.tPitch=0.18;a.rig.tYaw=r.transform.rotation[1];a.rig.snap&&a.rig.snap();return 1})()`); await shoot(`front-${k}-${ent ? 'enterable' : 'closed'}`);
  }
}
await b.close();
