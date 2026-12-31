import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import { resolve, dial, AUTHORED } from '../projects/templates/neural-net/worlds.js';
import { createRoom } from '../projects/templates/neural-net/room.js';
import { PROTOCOL } from '../projects/templates/neural-net/data.js';
import { compile } from '../src/film/film.js';
const visitor = (room,name) => {const inbox=[];const id=room.join(m=>inbox.push(m),{v:PROTOCOL,name});return {p:room.players.get(id),send:m=>room.message(id,m),inbox};};
const stand=(a,x,z)=>{a.p.x=x;a.p.z=z;};
const settle=room=>{for(let i=0;i<60;i++)room.step(1/60);};
test('Dream Field is a reciprocal, reach-validated accessible route, not detached props',()=>{
 const room=createRoom(), a=visitor(room,'Ada'), b=visitor(room,'Bea');
 assert.equal(dial('Unsent Concourse'),'unsent'); assert.equal(dial('First Light Reservoir'),'reservoir');
 for(const v of [a,b]) {v.p.sector='railway';stand(v,0,0);v.send({k:'go',link:'unsent'});assert.equal(v.p.sector,'railway');stand(v,...AUTHORED.railway.links.unsent.at);v.send({k:'go',link:'unsent'});assert.equal(v.p.sector,'unsent');}
 settle(room);
 a.send({k:'use',id:'seat1_1'});assert.notEqual(a.p.seat,'seat1_1');
 stand(a,5.6,1);a.send({k:'use',id:'seat1_1'});assert.equal(a.p.seat,'seat1_1');
 stand(b,5.6,1);b.send({k:'use',id:'seat1_1'});assert.notEqual(b.p.seat,'seat1_1');
 a.send({k:'stand'});a.p.seat=null;
 for(const v of [a,b]){stand(v,0,-20);v.send({k:'go',link:'reservoir'});assert.equal(v.p.sector,'reservoir');}
 settle(room);
 stand(a,-10.4,-3.6);a.send({k:'use',id:'west'});assert.equal(a.p.seat,'west');a.p.seat=null;
 for(const v of [a,b]){stand(v,0,18);v.send({k:'go',link:'back'});assert.equal(v.p.sector,'unsent');}
 settle(room);
 for(const v of [a,b]){stand(v,0,21);v.send({k:'go',link:'line'});assert.equal(v.p.sector,'railway');}
});
function triangles(film) {
 const result=[];
 for(const c of film.copies){
 const p=film.meshes[c.mesh].pos; const q=film.meshes[c.mesh];const m=c.m;
 for(let o=0;o<m.length;o+=12)for(let t=0;t<q.mat.length;t++){
  const mat=q.mat[t]*32;
  if(film.mats[mat+26]>0||film.mats[mat+11]===15)continue;
  const pts=[];for(let j=0;j<9;j+=3){const x=p[t*9+j],y=p[t*9+j+1],z=p[t*9+j+2];pts.push([m[o]*x+m[o+3]*y+m[o+6]*z+m[o+9],m[o+1]*x+m[o+4]*y+m[o+7]*z+m[o+10],m[o+2]*x+m[o+5]*y+m[o+8]*z+m[o+11]]);}
  result.push(pts);
 }}
 return result;
}
function floorAt(tris,x,z) {
 let best=-Infinity;
 for(const [a,b,c] of tris){const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2];const det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;
 const u=((x-a[0])*ez-(z-a[2])*ex)/det,v=(dx*(z-a[2])-dz*(x-a[0]))/det;
 if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001){const y=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);if(y<1.1)best=Math.max(best,y);}
 }
 return best;
}
test('compiled Dream Field is deterministic, light, finite and each main traversal path has floor clearance',()=>{
 for(const id of ['unsent','reservoir']){
 const w=resolve(id),f=compile(w.spec()),g=compile(w.spec());
 assert.deepEqual(f.counts,g.counts);assert.deepEqual(f.warnings,[]);assert.ok(f.counts.triangles<40000);
 for(const m of f.meshes){assert.ok(m.pos.every(Number.isFinite));assert.ok(m.nrm.every(Number.isFinite));}
 const tris=triangles(f);
 for(const x of [-.6,0,.6])for(let z=id==='unsent'?-20:-11;z<=(id==='unsent'?21:18);z+=.25) {
 const y=floorAt(tris,x,z);assert.ok(y>=-.08&&y<.25,`${id} path gap / obstruction at ${x},${z}: ${y}`);
 }
 if(id==='reservoir'){
 assert.equal(f.sea,-.22);assert.ok(f.groundY(4,4)<f.sea);
 for(let i=0;i<72;i++){const a=i*Math.PI/36;const y=floorAt(tris,9.6*Math.cos(a),9.6*Math.sin(a));assert.ok(y>=-.08&&y<.3,`ring ${i}: ${y}`);}
 }
 }
});
test('semantic dial recipes are versioned; old saved IDs and arbitrary prompts are never remapped',()=>{
 for(const [words,id] of [['the kitchen at night','~v2:kitchen-night'],['an old laptop','~v2:desk-laptop'],['a concert under rain','~v2:concert-rain']]){
 assert.equal(dial(words),id);assert.equal(dial(id),id);assert.equal(dial('~'+words),'~'+words);assert.equal(resolve('~'+words).id,'~'+words);
 const w=resolve(id);assert.equal(w.id,id);assert.equal(w.laws.swim,undefined);
 const f=compile(w.spec());assert.ok(f.counts.triangles<12000);assert.deepEqual(f.warnings,[]);assert.ok(resolve(w.links.back.to[0]).anchors[w.links.back.to[1]]);
 }
 assert.equal(dial('paper moon'),'~paper moon');assert.equal(resolve('~v2:not-a-recipe'),null);assert.equal(dial('~v2:not-a-recipe'),null);
 const room=createRoom(),a=visitor(room,'Reader');
 a.send({k:'dial',to:'a concert under rain'});assert.equal(a.p.sector,'~v2:concert-rain');settle(room);stand(a,0,7.8);a.send({k:'go',link:'back'});assert.equal(a.p.sector,'unsent');
});
test('Interline has 256 bounded exact shared addresses, a traversable forward/back sequence and opt-out doors',()=>{
 const room=createRoom(),a=visitor(room,'First'),b=visitor(room,'Second'), c=visitor(room,'Observer');
 a.send({k:'party',op:'ask',id:b.p.id});b.send({k:'party',op:'yes',id:a.p.id});assert.ok(a.p.party&&a.p.party===b.p.party);
 a.send({k:'dial',to:'unsent'});settle(room);assert.equal(b.p.sector,'unsent');
 const move=(v,x,z)=>{const count=Math.ceil(Math.hypot(x-v.p.x,z-v.p.z)/.65),p0=[v.p.x,v.p.z];for(let i=1;i<=count;i++){for(let f=0;f<12;f++)room.step(1/60);v.send({k:'move',epoch:v.p.epoch,x:p0[0]+(x-p0[0])*i/count,z:p0[1]+(z-p0[1])*i/count,y:0});}assert.ok(Math.hypot(v.p.x-x,v.p.z-z)<.04);};
 const travel=(link,to)=>{const linkAt=resolve(a.p.sector).links[link].at;move(a,...linkAt);move(b,...linkAt);a.send({k:'go',link});assert.equal(a.p.sector,to);assert.equal(b.p.sector,to);settle(room);};
 const id=i=>'~liminal:passage:'+i;
 assert.equal(dial('the interline'),id(0));assert.equal(dial('~liminal:passage:256'),null);assert.equal(resolve('~liminal:passage:01'),null);assert.equal(resolve('~liminal:passage:-1'),null);
 travel('interline',id(0));
 a.send({k:'go',link:'next'});assert.equal(a.p.sector,id(0),'cannot shortcut across a room');
 for(let i=1;i<=15;i++)travel('next',id(i));
 for(let i=14;i>=0;i--)travel('prev',id(i));
 // Choose the direct exit immediately after arriving from the reverse direction.
 travel('exitFar','unsent');
 assert.equal(c.p.sector,'street');
 const roster=c.inbox.filter(m=>m.k==='roster').findLast(m=>m.players.some(p=>p.name==='First'&&p.sector===null));assert.ok(roster,'generated private location is not broadcast to unrelated visitor');
 for(let n=0;n<256;n++){const w=resolve(id(n));assert.ok(w?.links.next&&w.links.prev);assert.ok(resolve(w.links.next.to[0]).anchors[w.links.next.to[1]]);assert.ok(resolve(w.links.prev.to[0]).anchors[w.links.prev.to[1]]);if(n<255)assert.equal(w.links.next.to[0],id(n+1));if(n>0)assert.equal(w.links.prev.to[0],id(n-1));assert.notEqual(w.links.next.yaw,w.links.prev.yaw);assert.ok(w.anchors.start[1]-w.anchors.reverse[1]>10);}
 assert.equal(resolve(id(255)).links.next.to[0],'unsent');
});
function segmentHits(tris,from,to){
 const d=to.map((v,i)=>v-from[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 for(const [a,b,c] of tris){const e=sub(b,a),f=sub(c,a),p=cross(d,f),det=dot(e,p);if(Math.abs(det)<1e-9)continue;const s=sub(from,a),u=dot(s,p)/det;if(u<0||u>1)continue;const q=cross(s,e),v=dot(d,q)/det;if(v<0||u+v>1)continue;const t=dot(f,q)/det;if(t>.00001&&t<.99999)return true;}
 return false;
}
test('each Interline architecture changes shape; twelve portal approaches and all reserved walking lanes have real mesh clearance',()=>{
 const hashes=new Set();
 for(let n=0;n<15;n++){const w=resolve('~liminal:passage:'+n), f=compile(w.spec()), repeat=compile(w.spec()), tris=triangles(f);
 assert.deepEqual(f.counts,repeat.counts);assert.deepEqual(f.warnings,[]);assert.ok(f.counts.triangles<30000);
 hashes.add(f.counts.triangles+':'+f.counts.unique);
 const z0=w.links.next.at[1],z1=w.links.prev.at[1];
 for(const x of [-1.6,0,1.6])for(let z=z0;z<=z1;z+=.5){const y=floorAt(tris,x,z);assert.ok(y>=-.04&&y<.14,`room ${n} floor ${x},${z} ${y}`);}
 for(const x of [-1.6,0,1.6])for(const y of [.45,1.4,2.1])assert.equal(segmentHits(tris,[x,y,z0],[x,y,z1]),false,`room ${n} blocked corridor ${x},${y}`);
 for(const l of [w.links.exitNear,w.links.exitFar])for(const y of [.45,1.4,2.1])assert.equal(segmentHits(tris,[0,y,l.at[1]],[l.at[0],y,l.at[1]]),false,`room ${n} blocked step-out`);
 }
 assert.ok(hashes.size>=10,'distinct architectural and room-length combinations');
});

test('First Light optical grade is local, with four practicals and unchanged authored geometry',()=>{
 const r=resolve('reservoir'),u=resolve('unsent');
 assert.deepEqual([r.look.light,r.look.haze,r.look.air,r.look.environment],[.48,.00035,.00045,.48]);assert.equal(r.look.style,'architectural');
 assert.deepEqual([u.look.light,u.look.haze,u.look.fog,u.look.style],[.48,.0018,undefined,'web-liminal']);
 const f=compile(r.spec());assert.equal(f.counts.triangles,14166);assert.equal(f.counts.lamps,4);assert.equal(f.sea,-.22);assert.equal(r.spec().fog,.0032);
 assert.deepEqual(r.anchors.start,[0,15.5,Math.PI]);assert.deepEqual(Object.keys(r.things),['west','east']);
 const geometryHash=f=>{const h=createHash('sha256');for(const m of f.meshes){h.update(Buffer.from(m.pos.buffer,m.pos.byteOffset,m.pos.byteLength));h.update(Buffer.from(m.nrm.buffer,m.nrm.byteOffset,m.nrm.byteLength));}for(const c of f.copies){h.update(String(c.mesh));h.update(Buffer.from(c.m.buffer,c.m.byteOffset,c.m.byteLength));}return h.digest('hex');};
 // Exact compiled position, normal and copy transform hashes pinned to ninth baseline 324efa0.
 assert.equal(geometryHash(f),'f59033f31966bd1bf0d3d2c65029c86df36fcf01fa595dd5ad3328167f8c0ad7');
 assert.equal(geometryHash(compile(u.spec())),'0f889e68330315ceb9abf37b2e4c9ddfabcdd1fc13c4669782b2f64b0cd75a28');
});

test('Early-web realms have explicit distinct screen identities without altering existing travel or gravity',()=>{
 const profiles={archive:'web-terminal',unsent:'web-liminal',over:'print',tvs:'painted','~liminal:passage:0':'web-dream','~liminal:passage:2':'web-terminal','~liminal:passage:3':'web-liminal',reservoir:'architectural',long:'console'};
 for(const [id,style] of Object.entries(profiles))assert.equal(resolve(id).look.style,style,id);
 const a=resolve('archive'),o=resolve('over'),t=resolve('tvs');assert.deepEqual(a.links.back.to,['railway','archive']);assert.deepEqual(o.laws,{flip:60,g:.34,jump:1.75});assert.deepEqual(t.links.back.to,['market','tvs']);assert.deepEqual(resolve('reservoir').anchors.start,[0,15.5,Math.PI]);
 const r=createRoom(),p=visitor(r,'Visitor');p.p.sector='railway';stand(p,...resolve('railway').links.archive.at);p.send({k:'go',link:'archive'});assert.equal(p.p.sector,'archive');settle(r);stand(p,...a.links.back.at);p.send({k:'go',link:'back'});assert.equal(p.p.sector,'railway');
});
