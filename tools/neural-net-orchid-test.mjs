import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve,HOME} from '../projects/templates/neural-net/worlds.js';
import {compile} from '../src/film/film.js';
import {createRoom} from '../projects/templates/neural-net/room.js';
import {PROTOCOL} from '../projects/templates/neural-net/data.js';
test('existing apartment has one physical Orchid terminal, boot screen and reachable desk enclosure',()=>{
 const home=resolve('home:fixture123'),desk=home.things.desk;
 assert.deepEqual(desk.at,[-3.4,2.2]);assert.equal(desk.act,'orchid');
 assert.equal(home.glass.filter(a=>a[0]==='orchid').length,1);
 assert.deepEqual(home.anchors.start,[1.6,5,Math.PI]);assert.equal(HOME.x,10.8);
 assert.ok(home.things.chest&&home.things.lens&&home.links.street&&home.links.link);
 const s=home.spec(),f=compile(s);assert.ok(f.counts.triangles>100000);assert.ok(f.meshes.every(m=>m.pos.every(Number.isFinite)));
 console.log('physical terminal world triangles:',f.counts.triangles);
});
test('opening a terminal cannot mutate shared home furniture or authorize publication',()=>{
 const store=new Map(),room=createRoom({store:{get:k=>store.get(k),set:(k,v)=>store.set(k,v)}}),messages=[];
 const id=room.join(m=>messages.push(m),{v:PROTOCOL,key:'fixture_test_only_0001',tab:'a',name:'Fixture'});
 const p=room.players.get(id);room.message(id,{k:'dial',to:'home:'+p.pid});assert.ok(p.sector.startsWith('home:'));
 const before=JSON.stringify([...store]);p.x=-3.4;p.z=2.2;room.message(id,{k:'use',id:'desk'});
 assert.equal(JSON.stringify([...store]),before);
});
