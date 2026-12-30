import test from 'node:test';import assert from 'node:assert/strict';
import {RESIDENCES,ResidenceStore,residenceSpec,residenceManifest,residenceAddress,RESIDENCE_STORE} from '../projects/templates/neural-net/residences.js';
import {registerResidence,dropWorkshop,resolve,home} from '../projects/templates/neural-net/worlds.js';
import {compile} from '../src/film/film.js';import {createRoom} from '../projects/templates/neural-net/room.js';import {PROTOCOL} from '../projects/templates/neural-net/data.js';
const prop={p:'crystal2',x:2,y:0,z:-2,r:0,s:1},store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),data:m}};
test('independent residences, primary, atomic persistence, stale-tab and invalid fit protection',()=>{
 const backing=store(),A=new ResidenceStore(backing),B=new ResidenceStore(backing);
 assert.equal(A.read().primary,'sulphur');A.primary('tide');
 const p=A.save('ridge',0,[prop]);assert.equal(p.rev,1);B.save('tide',0,[{...prop,p:'candle'}]);assert.equal(B.property('ridge').things[0].p,'crystal2');assert.equal(A.property('tide').things[0].p,'candle');assert.equal(B.read().primary,'tide');
 assert.throws(()=>A.save('ridge',0,[]),/Another tab/);assert.throws(()=>A.save('ridge',1,[{...prop,x:0,z:3.2}]),/entrance/);assert.throws(()=>A.save('ridge',1,[{...prop,s:999}]),/within/);
 const before=backing.getItem(RESIDENCE_STORE);const fail=new ResidenceStore({...backing,setItem(){throw Error('Quota')}});assert.throws(()=>fail.save('ridge',1,[]),/Quota/);assert.equal(backing.getItem(RESIDENCE_STORE),before);assert.deepEqual(A.property('ridge'),p);
 backing.setItem(RESIDENCE_STORE,'bad');assert.throws(()=>A.primary('ridge'),/damaged/);assert.equal(backing.getItem(RESIDENCE_STORE),'bad');
});
test('two distinct authored homes compile real geographic scenery and leave legacy home unchanged',()=>{
 const A=compile(residenceSpec('ridge')),B=compile(residenceSpec('tide'));assert.ok(A.counts.triangles>100000&&B.counts.triangles>100000);assert.notEqual(A.counts.triangles,B.counts.triangles);assert.equal(A.sea,null);assert.equal(B.sea,-2.1);assert.equal(A.groundY(0,3.1),0);assert.equal(B.groundY(0,3.1),0);
 const legacy=home('123456789abc');assert.equal(legacy.id,'home:123456789abc');assert.equal(legacy.links.street.to[0],'street');assert.ok(legacy.links.link.own);assert.equal(RESIDENCES.sulphur.shared,true);
});
test('extra residences cannot be entered, furnished, or linked from normal room',()=>{
 const id=registerResidence('ridge');assert.equal(id,residenceAddress('ridge'));assert.equal(resolve(id).private,true);
 try{const n=createRoom(),out=[],join=(r,arr)=>r.join(m=>arr.push(m),{k:'hello',v:PROTOCOL,key:'0123456789abcdefgh',name:'Player'}),visitor=join(n,out);n.message(visitor,{k:'dial',to:id});assert.ok(!out.some(m=>m.sector===id));
 n.message(visitor,{k:'rooms',door:id});assert.ok(out.some(m=>m.k==='note'&&m.text.includes('Nothing answers')));
 const r=createRoom({privateStart:id}),p=[],owner=join(r,p);assert.ok(p.some(m=>m.k==='welcome'&&m.sector===id));r.message(owner,{k:'dial',to:'street'});assert.ok(!p.some(m=>m.k==='travel'&&m.sector==='street'));
 }finally{dropWorkshop(id);}
});
test('social furniture has distinct authoritative seats, and occupied seats cannot be stolen',()=>{
 for(const property of ['ridge','tide']){const id=registerResidence(property);try{const seats=Object.entries(resolve(id).things).filter(([,q])=>q.seat),room=createRoom({privateStart:id}),people=[];assert.ok(seats.length>=11);assert.equal(new Set(seats.map(([,q])=>q.at.join(','))).size,seats.length);assert.ok(seats.every(([,q])=>q.standAt&&Math.hypot(q.at[0]-q.standAt[0],q.at[1]-q.standAt[1])>.45));
 // Test the same room authority with multiple fixture players; no web network is involved.
 for(let i=0;i<seats.length;i++){const out=[],p=room.join(m=>out.push(m),{k:'hello',v:PROTOCOL,name:'Guest '+i,avatar:'human'}),[sid,t]=seats[i],row=room.players.get(p);Object.assign(row,{x:t.at[0],z:t.at[1]});room.message(p,{k:'use',id:sid});assert.ok(out.some(m=>m.k==='seat'&&m.id===sid));people.push({p,out});}
 assert.equal(new Set([...room.players.values()].map(p=>p.seat)).size,seats.length);
 const [first,t]=seats[0],last=people.at(-1),row=room.players.get(last.p);room.message(last.p,{k:'stand'});Object.assign(row,{x:t.at[0],z:t.at[1]});room.message(last.p,{k:'use',id:first});assert.ok(last.out.some(m=>m.k==='note'&&m.text.includes('Somebody is sitting')));assert.equal(row.seat,null);
 }finally{dropWorkshop(id);}}
});
test('every seat has actual support and reachable capsule-clear stand position in Rapier geometry',async()=>{
 const {triangles}=await import('../projects/templates/neural-net/realms.js'),{loadRapier}=await import('../src/core/phys.js'),R=await loadRapier();
 for(const id of ['ridge','tide']){const f=compile(residenceSpec(id)),w=new R.World({x:0,y:0,z:0}),rb=w.createRigidBody(R.RigidBodyDesc.fixed());try{
   for(const t of triangles(f,25))w.createCollider(R.ColliderDesc.trimesh(t,new Uint32Array(t.length/3).map((_,i)=>i)),rb);w.step();
   const cap=new R.Capsule(.48,.3),q={x:0,y:0,z:0,w:1},clear=(x,z)=>w.intersectionWithShape({x,y:.91,z},q,cap)===null,key=(i,j)=>i+','+j,seen=new Set(),todo=[[0,12]];
   while(todo.length){const [x,z]=todo.pop(),k=key(x,z);if(seen.has(k)||Math.abs(x)>28||z< -29||z>18||!clear(x*.25,z*.25))continue;seen.add(k);todo.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);}
   assert.ok(seen.size>1300,'walkable indoor/terrace region');
   const seats=Object.entries(residenceManifest(id).things).filter(([,t])=>t.seat);assert.equal(seats.length,id==='ridge'?13:11);
   for(const [name,t] of seats){const [x,z]=t.at,[sx,sz]=t.standAt,h=w.castRay(new R.Ray({x,y:2.2,z},{x:0,y:-1,z:0}),3,true);assert.ok(h&&2.2-h.timeOfImpact>.49&&2.2-h.timeOfImpact<.57,id+' '+name+' physical seat support');assert.ok(clear(sx,sz),id+' '+name+' stand intersects');assert.ok(seen.has(key(Math.round(sx*4),Math.round(sz*4))),id+' '+name+' disconnected');}
 }finally{w.free();}}
});
test('private residence Use while seated stands into the authored safe aisle even with another chair nearby',async()=>{
 const {Game}=await import('../projects/templates/neural-net/game.js'),id=registerResidence('ridge');try{
 const t=resolve(id).things['lounge-sofa-0'],out=[],g=Object.assign(Object.create(Game.prototype),{hud:{},privateWorld:{residence:'ridge'},duel:null,seat:'lounge-sofa-0',sector:id,hint:{id:'lounge-sofa-1'},floorAt:()=>.06,pos:{set(...v){this.xyz=v}},vel:{set(){}},net:{send:m=>out.push(m)},time:1});
 g.tap('e');assert.equal(g.seat,null);assert.deepEqual(g.pos.xyz,[t.standAt[0],.06,t.standAt[1]]);assert.deepEqual(out,[{k:'stand'}]);
 }finally{dropWorkshop(id);}
});
