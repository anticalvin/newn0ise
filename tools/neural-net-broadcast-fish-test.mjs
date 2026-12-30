import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {resolve,dial} from '../projects/templates/neural-net/worlds.js';
import {ITEMS,PROTOCOL,collide} from '../projects/templates/neural-net/data.js';
import {createRoom} from '../projects/templates/neural-net/room.js';
import {BROADCAST_SCREENS,BROADCAST_SEATS} from '../projects/templates/neural-net/broadcast.js';
import {fishPose,moonFishGeometry,AMBIENT_SPECIES} from '../projects/templates/neural-net/fish-art.js';
import {curvedCRT} from '../projects/templates/neural-net/broadcast-art.js';
import {readFileSync} from 'node:fs';
test('the original Television District keeps CH99; CH90 has actual reciprocal portal returns and bounded screen sources',()=>{
 const w=resolve('broadcast'),t=resolve('tvs'),m=resolve('main');
 assert.equal(dial('CH 90'),'broadcast');assert.equal(dial('CH 99'),'tvs');
 assert.deepEqual(t.links.broadcast.to,['broadcast','tvs']);assert.deepEqual(w.links.back.to,['tvs','broadcast']);assert.deepEqual(w.links.main.to,['main','broadcast']);assert.deepEqual(m.links.broadcast.to,['broadcast','main']);
 for(const l of Object.values(w.links))assert.ok(resolve(l.to[0]).anchors[l.to[1]]);
 assert.equal(BROADCAST_SCREENS.length,61);assert.equal(w.glass.length,61);assert.equal(w.glass[0][0],'tide');assert.equal(w.things.tune.act,'channel');assert.ok(new Set(w.glass.map(q=>q[0])).size<=7);
 for(const q of BROADCAST_SCREENS){assert.ok(Math.abs(q.x)<10&&Math.abs(q.z)<12&&q.y-q.h*.5>0&&q.y+q.h*.5<6.4);}
 assert.equal(BROADCAST_SEATS.length,8);
 const p={x:0,z:8.5};for(let i=0;i<170;i++){const z=p.z-.08,x=0;Object.assign(p,{x,z});collide('broadcast',p,.32);assert.ok(Math.abs(p.x)<.02);}assert.ok(p.z< -3.9&&p.z> -4.6,'central approach reaches tune control and stops before solid console');
});
test('real room admits CH90 pickup once, separate seats, occupied rejection, and reciprocal return',()=>{
 const R=createRoom(),join=name=>{const messages=[],id=R.join(m=>messages.push(m),{v:PROTOCOL,name});return {id,messages,p:R.players.get(id),send:m=>R.message(id,m)};},a=join('A'),b=join('B');for(const u of [a,b]){u.p.sector='tvs';u.p.x=5.5;u.p.z=35.2;u.send({k:'go',link:'broadcast'});assert.equal(u.p.sector,'broadcast');}
 a.send({k:'use',id:'receiver'});assert.equal(a.p.items.length,0);
 a.p.x=-6.25;a.p.z=-3.70;a.send({k:'use',id:'receiver'});a.send({k:'use',id:'receiver'});assert.deepEqual(a.p.items,['receiver']);assert.equal(ITEMS.receiver.lib,'radio');
 for(const [i,u] of [a,b].entries()){const q=BROADCAST_SEATS[i];u.p.x=q.x;u.p.z=q.z;u.send({k:'use',id:q.id});assert.equal(u.p.seat,q.id);}
 a.send({k:'stand'});a.p.x=BROADCAST_SEATS[1].x;a.p.z=BROADCAST_SEATS[1].z;a.send({k:'use',id:BROADCAST_SEATS[1].id});assert.equal(a.p.seat,null);
 for(let i=0;i<4;i++)R.step(.25);a.p.x=0;a.p.z=10.3;a.send({k:'go',link:'back'});assert.equal(a.p.sector,'tvs');
});
test('rounded screen geometry has convex center, complete UVs and finite normals',()=>{
 const g=curvedCRT(1.7,1.2),p=g.attributes.position,uv=g.attributes.uv;assert.equal(p.count,169);assert.equal(uv.count,p.count);assert.ok(p.array.every(Number.isFinite));assert.ok(g.attributes.normal.array.every(Number.isFinite));assert.ok(p.getZ(84)>p.getZ(0)+.05);
 assert.equal(uv.getX(0),0);assert.equal(uv.getY(0),0);assert.equal(uv.getX(168),1);assert.equal(uv.getY(168),1);
});
test('fish heading follows route derivative for both directions; no spinning sideways as flattened skeleton',()=>{
 for(const speed of [-.23,.23])for(let t=0;t<14;t+=.12){const f={phase:1.12,r:4,rz:.32,speed,y:1,bob:.16,x:2,z:-2},a=fishPose(f,t),b=fishPose(f,t+.0001),v=new THREE.Vector3(b.p[0]-a.p[0],0,b.p[2]-a.p[2]).normalize(),forward=new THREE.Vector3(Math.sin(a.yaw),0,Math.cos(a.yaw));assert.ok(v.dot(forward)>.999);assert.ok(a.p.every(Number.isFinite));}
 for(const d of [-1,1]){const f={phase:1.1,r:16,dir:d,speed:2,y:3,bob:.3};for(let t=0;t<10;t+=.1){const a=fishPose(f,t,'lanes'),b=fishPose(f,t+.0001,'lanes'),v=new THREE.Vector3(b.p[0]-a.p[0],0,b.p[2]-a.p[2]).normalize();assert.ok(v.dot(new THREE.Vector3(Math.sin(a.yaw),0,Math.cos(a.yaw)))>.999);}}
 const g=moonFishGeometry(0);g.computeBoundingBox();const B=g.boundingBox;assert.ok(B.min.z<-.55&&B.max.z>.42);assert.ok(B.max.y>.28&&B.min.y<-.17);assert.ok(g.attributes.position.array.every(Number.isFinite));
 const L=JSON.parse(readFileSync('assets/neural/library.json','utf8'));for(const id of AMBIENT_SPECIES){const p=L.bodies.find(a=>a.id===id);assert.ok(p&&p.licence==='CC0-1.0'&&p.move==='swim');}
});
