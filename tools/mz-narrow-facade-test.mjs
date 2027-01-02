import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {buildGeometry} from '../projects/templates/open-world/buildings.js';import {HeightField} from '../projects/templates/open-world/terrain.js';
const root=process.env.MZ_UV_MAP_DIR||'data/world/za',manifest=fs.existsSync(root+'/manifest.json')?JSON.parse(fs.readFileSync(root+'/manifest.json')):null;
function check(tile,H,id){const g=buildGeometry(tile,H,b=>b.id===id).geometry,a=g.attributes.aFacade,p=g.attributes.position;let narrow=0,regular=0;
 for(let i=0;i<a.count-3;i+=4){const h=a.getZ(i);if(!(h>0)||![0,1,2,3].every(k=>a.getZ(i+k)===h&&a.getW(i+k)===a.getW(i)))continue;
  if(a.getX(i)!==0||a.getX(i+3)!==0)continue;const L=Math.hypot(p.getX(i+1)-p.getX(i),p.getZ(i+1)-p.getZ(i)),span=a.getX(i+1),bays=Math.abs(a.getW(i));assert.equal(a.getX(i+2),span);
  if(bays===0){assert.ok(L<1.701&&L>.045);assert.ok(Math.abs(span*2.95-L)<.002,'metric horizontal UV on the windowless narrow facet');narrow++;}
  else {assert.equal(span,bays,'occupied window bay coordinates unchanged');regular++;}
 }
 assert.ok(narrow>0&&regular>0,{narrow,regular});return g;
}
test('small facet texture coordinates vary across the wall but windows remain disabled and ordinary bays unchanged',()=>{
 const b={id:7,k:'house',h:6,p:[1000,1000,1100,1000,1100,1010,1200,1010,1200,1100,1000,1100]};
 check({tx:0,tz:0,size:1000,region:'capetown',areas:[],roads:[],buildings:[b]},()=>0,7);
});
for(const [r,k,id]of [['capetown','-1_4',424728077],['johannesburg','-1_-1',766474276],['durban','-1_-1',1113715753]])test(r+' mapped coloured exterior narrow wall uses true metre coordinate without adding a window',{skip:!manifest||!fs.existsSync(root+'/'+r+'/t_'+k+'.json')},()=>{
 const B=fs.readFileSync(root+'/'+r+'/t_'+k+'.json');assert.equal(createHash('sha256').update(B).digest('hex'),manifest.regions[r].tiles[k].sha256);const tile=JSON.parse(B),hf=new HeightField(tile);check(tile,(x,z)=>hf.at(x,z),id);
});
