import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {resolve,dial} from '../projects/templates/neural-net/worlds.js';
import {ATLAS} from '../projects/templates/neural-net/atlas.js';
import {createRoom} from '../projects/templates/neural-net/room.js';
import {PROTOCOL} from '../projects/templates/neural-net/data.js';
import {asterHeight} from '../projects/templates/neural-net/frontier.js';
import {compile} from '../src/film/film.js';
const visitor=(room,name)=>{const inbox=[],id=room.join(m=>inbox.push(m),{v:PROTOCOL,name});return {p:room.players.get(id),inbox,send:m=>room.message(id,m)};};
const settle=room=>{for(let i=0;i<60;i++)room.step(1/60);};
const route=(c,z)=>3.7*Math.sin((z+54)*Math.PI/54)*(c===0?1:-1);
const id=c=>c?'aster-ridge':'aster-basin';
test('ASTER cells are authored Frontier addresses, traversed by consenting party with safe return; field notes require physical reach',()=>{
 assert.ok(ATLAS.find(f=>f.id==='frontier').places.includes(id(0)));
 assert.equal(dial('FR 01'),id(0));assert.equal(dial('FR 02'),id(1));
 const room=createRoom(),a=visitor(room,'Aster'),b=visitor(room,'Mica');
 a.send({k:'party',op:'ask',id:b.p.id});b.send({k:'party',op:'yes',id:a.p.id});assert.ok(a.p.party&&a.p.party===b.p.party);
 a.send({k:'dial',to:'railway'});settle(room);
 const move=(v,x,z)=>{const count=Math.ceil(Math.hypot(x-v.p.x,z-v.p.z)/.65),p0=[v.p.x,v.p.z];
 for(let i=1;i<=count;i++){for(let j=0;j<8;j++)room.step(1/60);v.send({k:'move',epoch:v.p.epoch,x:p0[0]+(x-p0[0])*i/count,z:p0[1]+(z-p0[1])*i/count,y:.2});}
 assert.ok(Math.hypot(v.p.x-x,v.p.z-z)<.04);};
 const visit=(link,to)=>{const at=resolve(a.p.sector).links[link].at;move(a,...at);move(b,...at);a.send({k:'go',link});assert.equal(a.p.sector,to);assert.equal(b.p.sector,to);settle(room);};
 visit('aster',id(0));a.send({k:'go',link:'next'});assert.equal(a.p.sector,id(0));const before=a.inbox.filter(m=>m.k==='note'&&/SALT BASIN/.test(m.text)).length;
 a.send({k:'use',id:'survey'});assert.equal(a.inbox.filter(m=>m.k==='note'&&/SALT BASIN/.test(m.text)).length,before);
 for(let c=0;c<2;c++){
  const w=resolve(id(c)),t=w.things.survey;move(a,...t.at);move(b,...t.at);a.send({k:'use',id:'survey'});assert.ok(a.inbox.some(m=>m.k==='note'&&m.text===t.note));assert.ok(!b.inbox.some(m=>m.k==='note'&&m.text===t.note));
  move(a,...w.things.vista.at);a.send({k:'use',id:'vista'});assert.equal(a.p.seat,'vista');
  move(a,...w.things.west.at);a.send({k:'use',id:'west'});assert.equal(a.p.seat,'west');
  move(a,...w.things.drink.at);a.send({k:'use',id:'drink'});assert.equal(a.p.hold,'Second moon');
  if(!c)visit('next',id(1));
 }
 visit('back',id(0));visit('shelter','railway');
});
function indexedTriangles(f){
 const buckets=new Map(), tris=[], key=(x,z)=>x+','+z, grid=3;
 for(const c of f.copies){if(c.rays!==undefined&&!(c.rays&1))continue;const q=f.meshes[c.mesh],P=q.pos,M=f.mats,m=c.m;
  for(let o=0;o<m.length;o+=12)for(let t=0;t<q.mat.length;t++){
   const mi=q.mat[t]*32;if(M[mi+26]>0||M[mi+11]===15)continue;
   const a=[];for(let j=0;j<9;j+=3){const x=P[t*9+j],y=P[t*9+j+1],z=P[t*9+j+2];a.push([m[o]*x+m[o+3]*y+m[o+6]*z+m[o+9],m[o+1]*x+m[o+4]*y+m[o+7]*z+m[o+10],m[o+2]*x+m[o+5]*y+m[o+8]*z+m[o+11]]);}
   const tag=tris.length;tris.push(a);
   for(let x=Math.floor(Math.min(...a.map(p=>p[0]))/grid);x<=Math.floor(Math.max(...a.map(p=>p[0]))/grid);x++)for(let z=Math.floor(Math.min(...a.map(p=>p[2]))/grid);z<=Math.floor(Math.max(...a.map(p=>p[2]))/grid);z++){const k=key(x,z);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(tag);}
  }
 }
 return (x,z)=> (buckets.get(key(Math.floor(x/grid),Math.floor(z/grid)))||[]).map(i=>tris[i]);
}
function floor(tris,x,z,yLimit=3){
 let best=-Infinity;for(const [a,b,c] of tris){const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;
 const u=((x-a[0])*ez-(z-a[2])*ex)/det,v=(dx*(z-a[2])-dz*(x-a[0]))/det;
 if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001){const y=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);if(y<yLimit)best=Math.max(best,y);}
 }return best;
}
function hits(tris,from,to){
 const d=to.map((v,i)=>v-from[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 for(const [a,b,c] of tris){const e=sub(b,a),f=sub(c,a),p=cross(d,f),det=dot(e,p);if(Math.abs(det)<1e-9)continue;const s=sub(from,a),u=dot(s,p)/det;if(u<0||u>1)continue;const q=cross(s,e),v=dot(d,q)/det;if(v<0||u+v>1)continue;const t=dot(f,q)/det;if(t>.0001&&t<.9999)return true;}return false;
}
const hash=f=>{const h=crypto.createHash('sha256');for(const q of f.meshes){h.update(q.pos);h.update(q.nrm);h.update(q.mat);}for(const c of f.copies)h.update(c.m);return h.digest('hex');};
test('compiled frontier terrain, openings and geological arch have continuous walkable grades and deterministic finite geometry',()=>{
 for(let c=0;c<2;c++){
  const w=resolve(id(c)),f=compile(w.spec()),g=compile(w.spec());
  assert.deepEqual(f.warnings,[]);assert.equal(hash(f),hash(g));assert.ok(f.counts.triangles<160000);assert.ok(f.counts.copies<300);
  for(const m of f.meshes){assert.ok(m.pos.every(Number.isFinite));assert.ok(m.nrm.every(Number.isFinite));}
  const near=indexedTriangles(f);
  for(const lane of [-1.35,0,1.35]){
   let old=null;
   for(let z=-56;z<=56;z+=.5){const x=route(c,z)+lane,expected=asterHeight(c,x,z),y=floor(near(x,z),x,z,expected+.45);
    assert.ok(Math.abs(y-expected)<.17,`${id(c)} terrain mismatch ${x},${z}: ${y} expected ${expected}`);
    if(old){assert.ok(Math.abs(y-old[1])<.12,`${id(c)} grade step`);
     for(const h of [.42,1.25,2.05]){const a=[old[0],old[1]+h,old[2]],b=[x,y+h,z],k=[...near(old[0],old[2]),...near(x,z)];assert.equal(hits(k,a,b),false,`${id(c)} obstructed wash ${x},${z} height ${h}`);}
    }old=[x,y,z];
   }
  }
  for(const [name,l] of Object.entries(w.links)){const [x,z]=l.at,y=floor(near(x,z),x,z,asterHeight(c,x,z)+.5);assert.ok(Number.isFinite(y));assert.ok(Math.abs(y-asterHeight(c,x,z))<.3,`${id(c)}.${name} approach`);}
  const [vx,vz]=w.things.vista.at, y0=asterHeight(c,vx,vz);assert.ok(floor(near(vx,vz),vx,vz,y0+.8)>y0+.3,'actual seat has a raised sitting surface');
  // Broad terrain is not flat, even outside the walkable wash.
  const samples=[];for(let z=-54;z<=54;z+=9)for(const x of [-52,-30,0,30,52])samples.push(asterHeight(c,x,z));assert.ok(Math.max(...samples)-Math.min(...samples)>3.0);
 }
});
