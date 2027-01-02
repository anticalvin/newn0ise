import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {roadEndCaps,roadGeometries} from '../projects/templates/open-world/roads.js';
import {Decks} from '../projects/templates/open-world/decks.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
const root=process.env.MZ_BRIDGE_MAP_DIR||'data/world/za';
const manifest=fs.existsSync(root+'/manifest.json')?JSON.parse(fs.readFileSync(root+'/manifest.json')):null;
function mapped(region,key){const B=fs.readFileSync(root+'/'+region+'/t_'+key+'.json');assert.equal(createHash('sha256').update(B).digest('hex'),manifest.regions[region].tiles[key].sha256);return JSON.parse(B);}
const have=(r,k)=>manifest&&fs.existsSync(root+'/'+r+'/t_'+k+'.json');
const road=(id,c,...p)=>({id,c,p:p.map(v=>v*10)});
const cap=[1000,1000,100,0,35,65,0], local=road(1,'residential',60,100,100,100),highway=road(2,'motorway',107,65,107,135);
test('inferred dead-end cap survives alone, not as a circle across a through road or roundabout',()=>{
 const base={size:1000,roads:[local],ends:cap};
 assert.deepEqual(roadEndCaps(base,()=>0),cap);
 assert.deepEqual(roadEndCaps({...base,roads:[local,highway]},()=>0),[]);
 assert.deepEqual(roadEndCaps({...base,roads:[{...local,junction:'roundabout'}]},()=>0),[]);
 assert.deepEqual(roadEndCaps({...base,roads:[local,{...highway,deck:Array(16).fill(1000)}]},()=>0),cap);
 const blocked={...base,roads:[local,highway]};
 assert.deepEqual(roadGeometries(blocked,()=>0,new Set(),new Decks()),roadGeometries({...blocked,ends:[]},()=>0,new Set(),new Decks()));
});
for(const [region,key,before,after] of [['capetown','-2_3',10,8],['capetown','-2_4',5,4],['capetown','1_12',14,11],['capetown','1_5',7,5],['capetown','3_3',7,6],['johannesburg','0_0',4,3],['durban','0_0',2,1]]){
 test('actual '+region+' '+key+' inferred circles clear mapped road envelopes',{skip:!have(region,key)},()=>{
  const t=mapped(region,key),old=t.ends,kept=roadEndCaps(t);const count=a=>a.filter((v,i)=>i%7===6&&v===0).length;
  assert.equal(count(old),before);assert.equal(count(kept),after);assert.equal(t.ends,old);
  if(region==='capetown'&&key==='1_12')assert.ok(!kept.some((v,i)=>i%7===0&&v===8966&&kept[i+1]===1795));
 });
}
function hits(d,x,z){const result=[];for(const {A,B,C,dx,dz,ex,ez,det,id,ids,junction} of d.cells.get(Math.floor(x/16)*128+Math.floor(z/16))||[]){
 const u=((x-A[0])*ez-(z-A[2])*ex)/det,v=(dx*(z-A[2])-dz*(x-A[0]))/det;
 if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)result.push({y:A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]),id,ids,junction});}
 return result;}
test('actual Hans Strijdom, Buitengracht and Dock Road connected elevated ribbons use one physical junction height',{skip:!have('capetown','-2_3')},()=>{
 const t=mapped('capetown','-2_3'),hf=new HeightField(t),H=(x,z)=>hf.at(x,z),d=new Decks();
 roadGeometries(t,H,new Set(),d);let total=0;
 for(const [cx,cz] of [[680.7,788.8],[667.8,801.8],[707.8,824.4],[694.4,836],[789.1,596.5],[805.7,589.6]]){
 let n=0,above=0,max=0;for(let x=cx-7;x<=cx+7;x+=.5)for(let z=cz-7;z<=cz+7;z+=.5){
  const a=hits(d,x,z);for(const j of a.filter(q=>q.junction))for(const q of a.filter(q=>!q.junction&&j.ids?.includes(q.id)&&Math.abs(q.y-j.y)<.88)){
   n++;assert.ok(Math.abs(d.at(x,z,H(x,z),q.y,q.id)-j.y)<1e-5);
   max=Math.max(max,q.y-j.y);if(q.y-j.y>.035)above++;
  }
 }
 console.log({cx,cz,n,above,max});assert.ok(n>100);assert.ok(max<.25);total+=n;
 }
 assert.ok(total>4000);
});
