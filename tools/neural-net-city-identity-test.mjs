import test from 'node:test';import assert from 'node:assert/strict';import {compile} from '../src/film/film.js';import {loadRapier} from '../src/core/phys.js';import {triangles} from '../projects/templates/neural-net/realms.js';import {resolve,eastOrder,eastSlot} from '../projects/templates/neural-net/worlds.js';import {EAST_BLOCK_NAMES} from '../projects/templates/neural-net/city-identities.js';
const R=await loadRapier();
const worlds=()=>new R.World({x:0,y:0,z:0});
const add=(W,f,body,B)=>{for(const t of triangles(f,B))W.createCollider(R.ColliderDesc.trimesh(t,new Uint32Array(t.length/3).map((_,i)=>i)),body);};
const ray=(W,x,y,z,dx,dy,dz,len)=>W.castRay(new R.Ray({x,y,z},{x:dx,y:dy,z:dz}),len,true)?.timeOfImpact??null;
const yAt=(W,x,z)=>{const d=ray(W,x,2,z,0,-1,0,2);return d===null?null:2-d;};
test('Elm retains established address and links, hand-authored street routes and physically stepped garden terraces',()=>{
 const e=resolve('elm');assert.equal(e.address,'CH 51');assert.deepEqual(e.anchors.start,[0,46,Math.PI]);assert.deepEqual(e.links.back.to,['railway','elm']);assert.deepEqual(e.links.house.at,[-14,-20]);assert.deepEqual(e.links.tree.at,[13,6]);assert.deepEqual(e.pick.ball,['ball',[6.6,.3,18]]);assert.deepEqual(e.things.bench.at,[7.4,-6]);
 const F=compile(e.spec()),W=worlds();try{add(W,F,W.createRigidBody(R.RigidBodyDesc.fixed()),65);W.step();assert.equal(ray(W,0,1.15,46,0,0,-1,100),null);assert.equal(ray(W,0,1.15,46,0,0,1,7),null);assert.equal(ray(W,-4.8,1.15,-20,-1,0,0,8.2),null);assert.equal(ray(W,6.6,1.15,18,0,0,1,.6),null);
 const elevations=[yAt(W,14.05,3.5),yAt(W,14.35,3.5),yAt(W,14.65,3.5)];console.log('Elm green step elevations',elevations);assert.ok(elevations[0]>.13&&elevations[0]<.22);assert.ok(elevations[1]>.31&&elevations[1]<.45);assert.ok(elevations[2]>.31&&elevations[2]<.45);assert.ok(F.counts.triangles<3e6);console.log('Elm compiled',F.counts);
 }finally{W.free();}
});
test('Eastern District preserves 16 block identities, distinct typologies, same street clearance across multiple shuffled epochs',()=>{
 const E=resolve('east'),defs=E.parts();assert.equal(E.address,'CH 60');assert.deepEqual(E.anchors.start,[0,52,Math.PI]);assert.deepEqual(E.links.hatch.at,[0,0]);assert.equal(E.links.hatch.needs,'hatch');assert.equal(defs.length,8);assert.equal(new Set(EAST_BLOCK_NAMES).size,8);assert.deepEqual(defs.map(d=>d.id),Array.from({length:8},(_,i)=>'block'+i));assert.ok(defs.every(d=>d.copies===2));
 const films=defs.map(d=>compile(d.spec));assert.ok(films.every(f=>f.counts.triangles>3000&&f.counts.triangles<100000));const W=worlds();try{const fixed=W.createRigidBody(R.RigidBodyDesc.fixed());add(W,compile(E.spec()),fixed,65);const bodies=[];for(let k=0;k<16;k++){const b=W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());add(W,films[k%8],b,40);bodies.push(b);}
 for(const epoch of [0,1,29]){for(const [i,o] of eastOrder(epoch).entries()){const [x,z]=eastSlot(i),b=bodies[o.b],a=o.turn*Math.PI/2;b.setTranslation({x,y:0,z},true);b.setRotation({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)},true);}W.step();
 for(const x of [-26,0,26]){assert.equal(ray(W,x,1.15,52,0,0,-1,103),null,'N/S lane '+x+' epoch '+epoch);}for(const z of [-26,0,26])assert.equal(ray(W,-51,1.15,z,1,0,0,102),null,'E/W lane '+z+' epoch '+epoch);}
 }finally{W.free();}
 // Actual local collision stair levels in public concourse; open central entry remains physically passable.
 const S=worlds();try{add(S,films[1],S.createRigidBody(R.RigidBodyDesc.fixed()),40);S.step();const ys=[6.45,6.15,5.75].map(z=>yAt(S,0,z));console.log('Concourse elevations',ys);assert.ok(ys[0]>.3&&ys[0]<.4);assert.ok(ys[1]>.48&&ys[1]<.57);assert.ok(ys[2]>.48&&ys[2]<.57);assert.equal(ray(S,0,1.32,6.45,0,0,-1,11),null);
 }finally{S.free();}
});
