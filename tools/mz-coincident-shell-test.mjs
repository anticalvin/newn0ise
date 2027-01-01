import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {buildGeometry,stepsBack,coincidentShells} from '../projects/templates/open-world/buildings.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
const d=JSON.parse(fs.readFileSync(new URL('../data/world/za/johannesburg/t_2_-1.json',import.meta.url))),a=d.buildings.find(b=>b.id===723044362),b=d.buildings.find(b=>b.id===978694842),hf=new HeightField(d),H=(x,z)=>hf.at(x,z);
const tile=buildings=>({...d,region:'johannesburg',buildings,stepsBack:undefined});
const compare=(a,b)=>{for(const k of Object.keys(a.attributes))assert.deepEqual(a.attributes[k].array,b.attributes[k].array,k);assert.deepEqual(a.index.array,b.index.array);};
test('actual Jewel City exact duplicate shell uses the named owner, including across incremental chunks',()=>{
 assert.equal(coincidentShells([a,b]).size,1);assert.ok(coincidentShells([b,a]).has(b.p));
 const source=[a,b],before=JSON.stringify(source),full=buildGeometry(tile(source),H,null,{architecture:{maxTriangles:4200}}),single=buildGeometry(tile([a]),H,null,{architecture:{maxTriangles:4200}});
 compare(full.geometry,single.geometry);compare(full.detailGeometry,single.detailGeometry);assert.equal(JSON.stringify(source),before);
 const back=stepsBack(source);assert.equal(buildGeometry({...tile([b]),stepsBack:back},H),null);const named=buildGeometry({...tile([a]),stepsBack:back},H);compare(named.geometry,buildGeometry(tile([a]),H).geometry);
});
test('different volumes and multipart buildings are not collapsed',()=>{
 assert.equal(coincidentShells([a,{...b,h:b.h+.1}]).size,0);assert.equal(coincidentShells([a,{...b,mh:1}]).size,0);assert.equal(coincidentShells([a,{...b,parts:[b]}]).size,0);assert.equal(coincidentShells([a,{...b,p:[...b.p.slice(0,-2),b.p.at(-2)+1,b.p.at(-1)]}]).size,0);
});
