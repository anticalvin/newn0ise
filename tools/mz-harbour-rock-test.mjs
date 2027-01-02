import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {meetDecks,earthworks} from '../projects/templates/open-world/roads.js';
import {quays,moleRock} from '../projects/templates/open-world/quays.js';
import {Decks} from '../projects/templates/open-world/decks.js';
import {Mesh,rng} from '../src/film/mesh.js';
import {NATURE,makeRock} from '../src/film/kit/nature.js';
test('original Film stone retains its default detailed kit; harbour uses bounded same shape',()=>{
 const film=new Mesh(),raw=new Mesh();NATURE.rock.make(film,{size:1.4,material:'rock'},rng(307));makeRock(raw,{size:1.4,material:'rock'},rng(307),1);
 const g=moleRock(),p=g.attributes.position;
 assert.equal(raw.tris,80);assert.equal(film.tris,5120);assert.equal(p.count,240);
 assert.ok(g.boundingSphere.radius<=1.000001&&g.boundingSphere.center.length()<.1);
 for(let i=0;i<p.count;i++)assert.ok(Math.hypot(p.getX(i),p.getY(i),p.getZ(i))<=1.000001);
 assert.equal(g.attributes.color.count,p.count);
 assert.equal(g.attributes.normal.count,p.count);
});
const root=process.env.MZ_MAP_DIR||'data/world/za',fixtures=[['capetown','0_3',676],['capetown','1_3',205],['durban','-2_5',40]];
for(const [region,key,count] of fixtures)test('real mapped '+region+' '+key+' retains all harbour placements and one rock draw',()=>{
 const f=fs.readFileSync(root+'/'+region+'/t_'+key+'.json'),manifest=JSON.parse(fs.readFileSync(root+'/manifest.json'));
 assert.equal(createHash('sha256').update(f).digest('hex'),manifest.regions[region].tiles[key].sha256);
 const data=JSON.parse(f),hf=new HeightField(data);meetDecks(hf,data);earthworks(hf,data);
 const decks=new Decks(),q=quays({data,hf},decks,()=>true);let r;do r=q.next();while(!r.done);
 const rocks=r.value.filter(m=>m.userData.kind==='mole');assert.equal(rocks.length,1);const m=rocks[0];assert.equal(m.count,count);
 assert.equal(m.geometry.attributes.position.count/3,80);assert.ok(count*(80-36)<30000);
 assert.ok(m.material.userData.shared&&m.geometry.userData.shared);
 const M=new THREE.Matrix4(),v=new THREE.Vector3();for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);M.decompose(v,new THREE.Quaternion(),new THREE.Vector3());assert.ok(v.toArray().every(Number.isFinite));}
 console.log(region,key,count,'rocks; +',count*(80-36),'triangles, no extra rock draw');
});
