import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {compile} from '../src/film/film.js';
import {resolve} from '../projects/templates/neural-net/worlds.js';
import {authoredFilm,decodeAfterLine} from '../projects/templates/neural-net/afterline-film.js';
import {triangles} from '../projects/templates/neural-net/realms.js';
import {loadRapier} from '../src/core/phys.js';
const cache = new Map();
async function load(id) {
  if (!cache.has(id)) {const b=await readFile(new URL(`../assets/neural/after-line/glb/${id}.glb`,import.meta.url));cache.set(id,await decodeAfterLine(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)));}
  return cache.get(id);
}
const R=await loadRapier();
function collider(film,w){
 const world=new R.World({x:0,y:0,z:0});const fixed=world.createRigidBody(R.RigidBodyDesc.fixed());let n=0;
 for(const p of triangles(film,Math.max(...w.bounds.map(Math.abs))+10)){n+=p.length/9;world.createCollider(R.ColliderDesc.trimesh(p,new Uint32Array(p.length/3).map((_,i)=>i)),fixed)}
 world.step();return {world,n};
}
function walk(world,from,to) {
 const shape=new R.Capsule(.49,.28), opts=R.QueryFilterFlags.EXCLUDE_SENSORS;
 const pts=Math.max(1,Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/.2));
 for(let i=0;i<=pts;i++){const x=from[0]+(to[0]-from[0])*i/pts,z=from[1]+(to[1]-from[1])*i/pts;const hit=world.intersectionWithShape({x,y:.90,z},{x:0,y:0,z:0,w:1},shape,opts);if(hit)return {x,z};}return null;
}
for (const id of ['market','memory']) test(`${id} actual assets compile and maintain collision paths`,async()=>{
 const w=resolve(id),t=performance.now(),base=compile(w.spec()),rich=await authoredFilm(w,compile,load); assert.equal(rich.art.kind,'after-line');assert.equal(rich.art.placed,w.afterLine.length); assert.ok(rich.art.triangles<150000);const a=collider(base,w),b=collider(rich.film,w); console.log(id,'compile / collider',Math.round(performance.now()-t),'ms',a.n,b.n,'counts',base.counts,rich.film.counts);
 if(id==='market') for(const [name,L] of Object.entries(w.links)) {const [x,z]=L.at;if(Math.abs(x)<.1)continue;const end=[Math.sign(x)*Math.min(3.7,Math.abs(x)-.6),z],start=[0,z]; const ra=walk(a.world,start,end),rb=walk(b.world,start,end); console.log(name,ra,rb);if(!ra)assert.equal(rb,null,`new blocked ${name}`);}
 else for(const [f,g] of [[[0,36],[0,10]],[[0,10],[0,2]],[[0,-2],[0,-30]],[[-2,0],[-24,0]],[[2,0],[25,0]]]){const ra=walk(a.world,f,g),rb=walk(b.world,f,g); console.log('radial',f,g,ra,rb);if(!ra)assert.equal(rb,null);}
 // Actual capsule flood fill through the complete Market, not just isolated door rays.
 if(id==='market') {
   const step=.4, seen=new Set(), reachable=new Set(), q=[[0,Math.round(31/step)]], key=(x,z)=>x+','+z;
   while(q.length){const [ix,iz]=q.pop(),k=key(ix,iz);if(seen.has(k)||Math.abs(ix*step)>4.8||iz*step< -35.6||iz*step>35.2)continue;seen.add(k);if(walk(b.world,[ix*step,iz*step],[ix*step,iz*step]))continue;reachable.add(k);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])q.push([ix+dx,iz+dz]);}
   for(const [name,L] of Object.entries(w.links)){const [x,z]=L.at;const xx=Math.round(Math.max(-3.6,Math.min(3.6,x))/step),zz=Math.round(Math.max(-35,Math.min(34,z))/step);const nearest=Math.min(...[...reachable].map(k=>{const [i,j]=k.split(',').map(Number);return Math.hypot(i*step-x,j*step-z)})); console.log('approach',name,nearest.toFixed(2));assert.ok(nearest<(L.reach||1.8),`not connected: ${name} (${nearest})`);}
   console.log('market capsule flood cells',reachable.size);
 }
 for(const name of (id==='market'?['commons1','commons2']:['a','b'])){const t=w.things[name],hit=b.world.castRay(new R.Ray({x:t.at[0],y:1.5,z:t.at[1]},{x:0,y:-1,z:0}),1.5,true);const top=hit?1.5-hit.timeOfImpact:null;console.log('seat',name,'surface',top,'target',t.seat[0]);assert.ok(top!==null&&Math.abs(top-t.seat[0])<.20,`seat ${name} actual ${top}`);}
 a.world.free();b.world.free();
});
test('loading failure atomically restores complete scene',async()=>{const w=resolve('memory'),r=await authoredFilm(w,compile,()=>Promise.reject(Error('404')));assert.equal(r.art.kind,'fallback');assert.equal(r.film.counts.triangles,compile(w.spec()).counts.triangles);assert.equal(r.film.anchors['afterline-AL01_switchgate'],undefined)});
