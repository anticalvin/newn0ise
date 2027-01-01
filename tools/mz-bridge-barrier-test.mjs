import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {roadGeometries,carriageWidth,resample,FINISH,toGeometry,roadIndex} from '../projects/templates/open-world/roads.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {Decks} from '../projects/templates/open-world/decks.js';
const root=process.env.MZ_BRIDGE_MAP_DIR||'data/world/za',manifest=fs.existsSync(root+'/manifest.json')?JSON.parse(fs.readFileSync(root+'/manifest.json')):null;
function mapped(region,key){const B=fs.readFileSync(root+'/'+region+'/t_'+key+'.json');assert.equal(createHash('sha256').update(B).digest('hex'),manifest.regions[region].tiles[key].sha256);return JSON.parse(B);}
const have=(r,k)=>manifest&&fs.existsSync(root+'/'+r+'/t_'+k+'.json');
const walls=d=>[...new Set([...d.walls.values()].flat())];
function run(t){const hf=new HeightField(t),h=(x,z)=>hf.at(x,z),d=new Decks(),out=roadGeometries(t,h,new Set(),d);return {d,out,h};}
const distance=(p,s)=>{const dx=s[3]-s[0],dz=s[4]-s[1],u=Math.max(0,Math.min(1,((p[0]-s[0])*dx+(p[1]-s[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]-s[0]-u*dx,p[1]-s[1]-u*dz);};
test('short highway pieces are retained at streamed tile-cut seams, but never across a joining ramp',()=>{
 const way={id:1,c:'motorway',oneway:'yes',p:[9965,5000,10000,5000]}, d=new Decks();
 roadGeometries({roads:[way]},()=>0,new Set(),d);const W=walls(d);assert.equal(W.length,4);for(const s of W)assert.ok(Math.abs(s[1]-500)>7);
 const ramp={id:2,c:'motorway_link',oneway:'yes',p:[9980,4500,9980,5500]},other=new Decks();roadGeometries({roads:[way,ramp]},()=>0,new Set(),other);assert.ok(!other.push(998,507.28,0,.3));
});
test('actual N2 short pieces preserve both median/outer rails across the shared tile seam',{skip:!have('capetown','-1_3')||!have('capetown','-2_3')},()=>{
 const A=run(mapped('capetown','-1_3')),B=run(mapped('capetown','-2_3'));
 for(const z of [687.32,701.88]){
 const a=walls(A.d).find(s=>Math.abs(s[1]-z)<.001&&Math.abs(s[4]-z)<.001&&Math.abs(s[3])<.01&&s[0]<4);
 const b=walls(B.d).find(s=>Math.abs(s[1]-z)<.001&&Math.abs(s[4]-z)<.001&&Math.abs(s[0]-1000)<.01&&s[3]>999);
 assert.ok(a&&b,'both sides of seam remain protected');assert.ok(Math.abs(a[5]-b[2])<.005);assert.ok(A.d.push(.2,z,a[5],.25)&&B.d.push(999.8,z,b[2],.25));
 }
});
test('raised bridge rail emits actual dimensional geometry, collision from the deck only and an unobstructed open approach',()=>{
 const r={id:1,c:'footway',bridge:'yes',p:[1000,1000,1400,1000],deck:Array(9).fill(600)},d=new Decks(),out=roadGeometries({roads:[r]},()=>0,new Set(),d),w=walls(d).filter(s=>s.topHeight===1.05);
 assert.equal(w.length,16);assert.ok(d.push(120,100.925,6.85,.2));assert.equal(d.push(120,100.925,0,.2),null);assert.equal(d.push(100,100,6.07,.2),null);
 assert.ok(d.at(120,100,0,6.07,1)>6);const g=toGeometry(out.minor),a=g.attributes.aRoad,p=g.attributes.position;
 assert.ok(Array.from({length:a.count},(_,i)=>a.getZ(i)===FINISH.guardrail&&p.getY(i)>7).some(Boolean));
});
for(const [region,key,id,x,z] of [['capetown','1_6',23883705,425.378751,25.232263],['johannesburg','-1_-2',1115809827,684.986,347.056],['durban','-2_0',386694715,523.768,436.614]])test('mapped '+region+' highway footbridge has side rails, a supported deck and clear road beneath',{skip:!have(region,key)},()=>{
 const tile=mapped(region,key),{d,out,h}=run(tile),r=tile.roads.find(q=>q.id===id),P=resample(Array.from({length:r.p.length/2},(_,i)=>r.p.slice(i*2,i*2+2).map(v=>v/10)),5);
 let best=null;
 for(let i=1;i<P.length;i++){const q=[...P[i-1],0,...P[i],0],dd=distance([x,z],q);if(!best||dd<best.dd)best={i,dd};}
 assert.ok(best.dd<.15);const i=best.i,A=P[i-1],B=P[i],mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2,y=(r.deck[i-1]+r.deck[i])/200+.07;
 const nearby=walls(d).filter(s=>s.topHeight===1.05&&distance([mx,mz],s)<carriageWidth(r)/2+.35&&Math.abs((s[2]+s[5])/2-y)<1);
 assert.ok(nearby.length>=2,JSON.stringify({region,nearby,y,P}));assert.ok(d.at(mx,mz,0,y,id)>y-1);
 for(const s of nearby){const a=(s[0]+s[3])/2,b=(s[1]+s[4])/2,railY=(s[2]+s[5])/2;assert.ok(d.push(a,b,railY+.5,.1));assert.ok(railY-h(a,b)>1.7);assert.ok(!d.push(a,b,h(a,b),.1),'no guardrail collision on ground highway');}
 const g=toGeometry(out.minor),a=g.attributes.aRoad,p=g.attributes.position;assert.ok(Array.from({length:a.count},(_,i)=>a.getZ(i)===FINISH.guardrail&&Math.hypot(p.getX(i)-mx,p.getZ(i)-mz)<8&&Math.abs(p.getY(i)-y-1)<.6).some(Boolean));
 console.log(region,'mapped bridge',id,'rail segments near crossing',nearby.length,'deck',y,'ground',h(x,z),'minor triangles',g.index.count/3);
});
test('mapped but unbaked low footbridge does not install rail collision across ground highway',()=>{
 const foot={id:1,c:'footway',bridge:'yes',p:[1000,1000,1400,1000]},car={id:2,c:'motorway',p:[1200,500,1200,1500]},d=new Decks();
 roadGeometries({roads:[foot,car]},()=>0,new Set(),d);const near=walls(d).filter(s=>s.topHeight===1.05&&distance([120,100.925],s)<1);
 assert.equal(near.length,0);assert.equal(d.push(120,100.925,0,.2),null);
});
test('actual Cape N1 separate sidewalk bridge overlaps the upper Koeberg Road; do not add rail across that live carriageway',{skip:!have('capetown','4_3')},()=>{
 const {d}=run(mapped('capetown','4_3'));const near=walls(d).filter(s=>s.topHeight===1.05&&distance([171.7,880.37],s)<2);
 assert.equal(near.length,0);
});
