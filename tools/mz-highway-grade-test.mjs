import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {roadGeometries,SLAB} from '../projects/templates/open-world/roads.js';import {crossings} from '../projects/templates/open-world/junctions.js';import {Decks,level} from '../projects/templates/open-world/decks.js';import {HeightField} from '../projects/templates/open-world/terrain.js';
const root=process.env.MZ_BRIDGE_MAP_DIR||'data/world/za',manifest=fs.existsSync(root+'/manifest.json')?JSON.parse(fs.readFileSync(root+'/manifest.json')):null;
const have=(r,k)=>manifest&&fs.existsSync(root+'/'+r+'/t_'+k+'.json');
function mapped(region,key){const B=fs.readFileSync(root+'/'+region+'/t_'+key+'.json');assert.equal(createHash('sha256').update(B).digest('hex'),manifest.regions[region].tiles[key].sha256);return JSON.parse(B);}
function run(t,H=null){if(!H){const hf=new HeightField(t);H=(x,z)=>hf.at(x,z);}const d=new Decks(),out=roadGeometries(t,H,new Set(),d);return {d,out,H};}
function hits(out,x,z,down=false){const ys=[];for(const a of Object.values(out))for(let i=0;i<a.i.length;i+=3){
 const A=a.p.slice(a.i[i]*3,a.i[i]*3+3),B=a.p.slice(a.i[i+1]*3,a.i[i+1]*3+3),C=a.p.slice(a.i[i+2]*3,a.i[i+2]*3+3),dx=B[0]-A[0],dz=B[2]-A[2],ex=C[0]-A[0],ez=C[2]-A[2],det=dx*ez-dz*ex;
 if(down?det<.001:det>-.001)continue;const u=((x-A[0])*ez-(z-A[2])*ex)/det,v=(dx*(z-A[2])-dz*(x-A[0]))/det;if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)ys.push(A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]));}return ys;}
test('pure motorway forks use only the exact join geometry; genuine local junctions and mapped circular roads are not suppressed',()=>{
 const m={id:1,c:'motorway',p:[900,1000,1000,1000,1500,1000]},f={id:2,c:'motorway_link',p:[1000,1000,1500,1300]};
 assert.equal(crossings({roads:[m,f]}).length,0);
 assert.equal(crossings({roads:[m,{...f,c:'secondary'}]}).length,1);
 assert.equal(crossings({roads:[{...m,c:'trunk',junction:'roundabout'},f]}).length,1);
});
test('actual Edinburgh Drive M3 gore samples no longer have invented asphalt; native on-road support remains',{skip:!have('capetown','1_12')},()=>{
 const t=mapped('capetown','1_12'),{d,out,H}=run(t);
 for(const [x,z] of [[904.2,513.8],[916,524.2]])assert.ok(!crossings(t).some(q=>Math.abs(q.x-x)+Math.abs(q.z-z)<.001),'no street apron at highway fork');
 // Old R=9 apron actually painted all six points 4.6–5.71m beyond the
 // mapped carriageway envelope. Neither the ribbon nor its mitred join
 // should paint them. Check rendered top triangles, not just metadata.
 for(const [x,z]of [[898.5,501],[897,502.5],[898.5,502.5],[892.5,507],[891,508.5],[892.5,508.5]])assert.deepEqual(hits(out,x,z),[]);
 for(const [x,z]of [[904.2,513.8],[916,524.2]]){assert.ok(hits(out,x,z).some(y=>Math.abs(y-H(x,z))<.2));assert.ok(Math.abs(d.at(x,z,H(x,z),H(x,z))-H(x,z))<.2);}
});
test('actual Cape N1 raised merge fans render from below and do not register underside as physical road floor',{skip:!have('capetown','3_3')},()=>{
 const {d,out,H}=run(mapped('capetown','3_3'));
 for(const [x,y,z]of [[661.1866823969652,8.098,944.2767812501057],[829.0063516715094,9.888,925.2612245481083],[830.342642592345,9.888,929.7337090965215]]){
  const low=H(x,z);assert.ok(y-low>2.5);assert.ok(hits(out,x,z,true).some(v=>Math.abs(v-(y-SLAB))<.001),'visible downward soffit at exact slab depth');
  assert.ok(hits(out,x,z).some(v=>Math.abs(v-y)<.03),'same supporting face remains above');
  assert.ok(Math.abs(level([[d,x,z]],low,y)-y)<.05);
  assert.ok(Math.abs(level([[d,x,z]],low,low)-low)<.05,'no upper snap for a low vehicle');
  assert.ok(Math.abs(level([[d,x,z]],low,y-SLAB)-y)<.05,'soffit is not another floor');
 }
});
test('fallback bridge has real underside but keeps original separate upper and lower contacts',()=>{
 const r={id:1,c:'motorway',bridge:'yes',p:[1000,1000,1600,1000]}, {d,out,H}=run({roads:[r]},(x,z)=>x<101||x>159?10:0);
 const y=d.at(130,100,0,10,1);assert.ok(y>10&&hits(out,130,100,true).some(v=>Math.abs(v-(y-SLAB))<.001));
 assert.equal(level([[d,130,100]],0,0),0);assert.equal(level([[d,130,100]],0,y),y);assert.equal(level([[d,130,125]],0,y),0);
});
