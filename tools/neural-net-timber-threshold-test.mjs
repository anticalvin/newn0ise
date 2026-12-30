import test from 'node:test';import assert from 'node:assert/strict';
import {compile} from '../src/film/film.js';import {loadRapier} from '../src/core/phys.js';import {triangles} from '../projects/templates/neural-net/realms.js';import {timberThreshold,timberScreen,fretSegments} from '../projects/templates/neural-net/timber-threshold.js';import {residenceSpec,residenceManifest} from '../projects/templates/neural-net/residences.js';
async function solid(film){const R=await loadRapier(),w=new R.World({x:0,y:0,z:0}),rb=w.createRigidBody(R.RigidBodyDesc.fixed());for(const t of triangles(film,25))w.createCollider(R.ColliderDesc.trimesh(t,new Uint32Array(t.length/3).map((_,i)=>i)),rb);w.step();return {R,w,ray:(x,y,z=-.65,len=1.3)=>w.castRay(new R.Ray({x,y,z},{x:0,y:0,z:1}),len,true)?.timeOfImpact??null};}
test('editable ring and standalone screen are actual apertures and solid timber, not texture alpha',async()=>{
 const f=compile({ground:false,things:[timberThreshold({width:5.08})]});assert.ok(f.counts.triangles>5000&&f.counts.triangles<8500);
 const {R,w,ray}=await solid(f);try{assert.equal(ray(0,1.38),null);assert.ok(ray(1.45,1.31)!==null,'ring timber must be solid');
 let open=0,blocked=0,inside=0;
 for(let x=-2.37;x<2.37;x+=.055)for(let y=.13;y<2.91;y+=.055){const d=Math.hypot(x,y-1.31);if(d<1.31){inside++;assert.equal(ray(x,y),null,'opening is obstructed');}else if(d>1.62){ray(x,y)===null?open++:blocked++;}}
 assert.ok(inside>1500&&open>800&&blocked>150);assert.ok(open/(open+blocked)>.45&&open/(open+blocked)<.91,'fretwork must have meaningful actual beam thickness and holes');console.log('Ring holes',inside,'lattice open',open,'solid',blocked);
 const cap=new R.Capsule(.48,.3),q={x:0,y:0,z:0,w:1};for(let z=-.7;z<.71;z+=.05)assert.equal(w.intersectionWithShape({x:0,y:.85,z},q,cap),null,'capsule cannot cross circular opening');
 }finally{w.free();}
 const S=await solid(compile({ground:false,things:[timberScreen()]}));try{let holes=0,wood=0;for(let x=-.67;x<.67;x+=.055)for(let y=.13;y<2.21;y+=.055)S.ray(x,y)===null?holes++:wood++;assert.ok(holes>200&&wood>50);console.log('Standalone screen holes',holes,'solid',wood);}finally{S.w.free();}
 assert.ok(fretSegments(5.08).length>300);
});
test('integrated Ring House connects to dining room without disrupting original hallway or 13 real seats',async()=>{
 const f=compile(residenceSpec('ring')),{R,w,ray}=await solid(f);try{const cap=new R.Capsule(.48,.3),q={x:0,y:0,z:0,w:1},clear=(x,z)=>w.intersectionWithShape({x,y:.91,z},q,cap)===null;
 for(let z=-.8;z<=.71;z+=.05)assert.ok(clear(-4.25,z),'ring doorway obstructed at '+z);
 for(let z=-4.8;z<=3.8;z+=.15)assert.ok(clear(0,z),'main aisle blocked at '+z);
 const seen=new Set(),todo=[[0,12]];while(todo.length){const [x,z]=todo.pop(),k=x+','+z;if(seen.has(k)||Math.abs(x)>28||z< -29||z>18||!clear(x*.25,z*.25))continue;seen.add(k);todo.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);}
 const seats=Object.entries(residenceManifest('ring').things).filter(([,t])=>t.seat);assert.equal(seats.length,13);assert.ok(seen.size>1400);for(const [k,t] of seats){const [x,z]=t.at,[sx,sz]=t.standAt;assert.ok(clear(sx,sz)&&seen.has(Math.round(sx*4)+','+Math.round(sz*4)),k+' disconnected');const h=w.castRay(new R.Ray({x,y:2.2,z},{x:0,y:-1,z:0}),3,true);assert.ok(h&&2.2-h.timeOfImpact>.49&&2.2-h.timeOfImpact<.57,k+' has no seat');}
 assert.equal(ray(-4.25,1.4,-.57,.8),null);assert.ok(ray(-2.80,1.37,-.57,.8)!==null,'ring edge collision');console.log('Integrated connected cells',seen.size);
 }finally{w.free();}
});
test('format-1 residence save migration is read-only until explicit write and leaves all older properties/primary intact',async()=>{
 const {ResidenceStore,RESIDENCE_STORE}=await import('../projects/templates/neural-net/residences.js');
 const thing={p:'crystal2',x:2.1,y:0,z:-2,r:.2,s:.8},other={...thing,p:'candle',x:5},legacy={format:1,primary:'tide',properties:{ridge:{rev:3,things:[thing]},tide:{rev:7,things:[other]}}},raw=JSON.stringify(legacy);
 let bytes=raw,deny=false;const backing={getItem:k=>k===RESIDENCE_STORE?bytes:null,setItem(k,v){assert.equal(k,RESIDENCE_STORE);if(deny)throw Error('quota');bytes=v;}},s=new ResidenceStore(backing);
 const q=s.read();assert.equal(bytes,raw);assert.equal(q.format,2);assert.equal(q.primary,'tide');assert.deepEqual(q.properties.ring,{rev:0,things:[]});assert.deepEqual(q.properties.ridge,legacy.properties.ridge);assert.deepEqual(q.properties.tide,legacy.properties.tide);
 deny=true;assert.throws(()=>s.save('ring',0,[thing]),/quota/);assert.equal(bytes,raw);deny=false;
 assert.deepEqual(s.save('ring',0,[thing]),{rev:1,things:[thing]});const saved=JSON.parse(bytes);assert.equal(saved.format,2);assert.equal(saved.primary,'tide');assert.deepEqual(saved.properties.ridge,legacy.properties.ridge);assert.deepEqual(saved.properties.tide,legacy.properties.tide);assert.equal(saved.properties.ring.rev,1);
 s.primary('ring');assert.equal(s.read().primary,'ring');assert.deepEqual(s.property('ridge'),legacy.properties.ridge);assert.deepEqual(s.property('tide'),legacy.properties.tide);
});
test('already released Ridge/Tide geometry, materials, sky and seat geometry remain byte-identical to 2046dc4',async()=>{
 const {createHash}=await import('node:crypto');
 function fingerprint(s){const f=compile(s),h=createHash('sha256');for(const m of f.meshes)for(const v of [m.pos,m.nrm,m.uv,m.col,m.mat])h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));for(const v of [f.mats,f.lights])h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));h.update(JSON.stringify(f.copies));h.update(JSON.stringify(f.sky));return h.digest('hex');}
 assert.equal(fingerprint(residenceSpec('ridge')),'907b5f498764a3334067286ec91e7d1cdedc070641df2360a8d5764608757e9e');
 assert.equal(fingerprint(residenceSpec('tide')),'bd5c2a6eba958e63c4f6e8de03c4a2eeefe00be52b251cfb078adc68d72eaa61');
 assert.equal(createHash('sha256').update(JSON.stringify(residenceManifest('ridge').things)).digest('hex'),'a4777e64804e6f3a4feffbd5879ba06bf61ae085b62956c2038c1e7fd90b2ced');
 assert.equal(createHash('sha256').update(JSON.stringify(residenceManifest('tide').things)).digest('hex'),'0e9d74709d5f39af369ba155b3e784bbffaf65524bc9957a0db10d0423c60d31');
 assert.equal(residenceManifest('ring').residence,'ring');assert.notEqual(fingerprint(residenceSpec('ring')),fingerprint(residenceSpec('ridge')));
});
