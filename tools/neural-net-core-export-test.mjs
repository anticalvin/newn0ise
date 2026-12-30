import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {draftFromCore} from '../src/core/neural-export.js';
import {creatorTicket} from '../src/neural-handoff.js';
import {compile} from '../src/film/film.js';
const mat=new THREE.MeshStandardMaterial({color:'#8a6a47',roughness:.8});
const entity=(id,prefab,parts,pos=[0,0,0],yaw=0,components={})=>{
 const o=new THREE.Group();o.position.set(...pos);o.rotation.y=yaw;
 for(const [size,center] of parts){const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);m.position.set(...center);o.add(m)}
 return {record:{id,prefab,components,transform:{position:pos,rotation:[0,yaw,0],scale:[1,1,1]}},object:o};
};
function app(items){return {name:'A Core room',mode:'edit',level:true,spawn:[0,6,Math.PI],entities:{serialize:()=>items.map(q=>q.record),rt:new Map(items.map(q=>[q.record.id,{object:q.object}]))},lv:{plan:null}}}
test('compatible authoring exports actual geometry and real doorway, no editor mutation',()=>{
 const floor=entity('floor','build.floor',[[[8,.2,8],[0,.1,0]]]),wall=entity('opening','build.wall',[[[2.45,2.8,.2],[-1.775,1.4,0]],[[2.45,2.8,.2],[1.775,1.4,0]],[[1.1,.7,.2],[0,2.45,0]]],[0,.2,-4],Math.PI/2);
 const marker=entity('spawn','spawn.player',[],[2,0,3],1),a=app([floor,wall,marker]),before=JSON.stringify(a.entities.serialize());
 const {doc,notice}=draftFromCore(a);
 assert.equal(doc.scene.things.length,4);assert.deepEqual(doc.start,[2,3,1]);assert.match(notice,/simplified/);assert.equal(JSON.stringify(a.entities.serialize()),before);
 const [f,left,right,lintel]=doc.scene.things;assert.deepEqual(f.at,[0,0,0]);assert.deepEqual(left.at,[0,.2,-2.225]);assert.deepEqual(right.at,[0,.2,-5.775]);assert.equal(lintel.at[1],2.3);
 const film=compile(doc.scene);assert.ok(film.counts.triangles>0);
});
test('unsupported live behavior, tilted geometry, empty editor, and unsupported film scenes fail closed',()=>{
 const a=app([entity('car','vehicle.car',[])]);assert.throws(()=>draftFromCore(a),/unsupported/);
 assert.throws(()=>draftFromCore(app([])),/Create something/);
 const box=entity('box','prim.box',[[[1,1,1],[0,.5,0]]]);box.object.rotation.x=.5;assert.throws(()=>draftFromCore(app([box])),/yaw/);
 const b=app([]);b.film={spec:{place:'forest'}};assert.throws(()=>draftFromCore(b));
});
test('explicit static Film snapshot uses original validator, creator tickets cannot become dial routes',()=>{
 const a=app([]);a.film={spec:{name:'Film',things:[{shape:'box',size:[2,2,2],at:[0,0,0]}],ground:{shape:'flat',size:50}}};
 assert.equal(draftFromCore(a).doc.scene.things.length,1);
 const id='2b92465f-f536-4ef2-bca6-574174b471e3';
 assert.equal(creatorTicket('#creator='+id),id);assert.equal(creatorTicket('#creator=../../home'),null);assert.equal(creatorTicket('#Second Moon'),null);
});
