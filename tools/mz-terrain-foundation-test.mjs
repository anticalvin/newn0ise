import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {HeightField,terrainGeometry,landMask,lodStride,press} from '../projects/templates/open-world/terrain.js';
import {meetDecks,carveRoads,layRoads} from '../projects/templates/open-world/roads.js';
import {Decks} from '../projects/templates/open-world/decks.js';
import {SurfaceMap} from '../projects/templates/open-world/surface.js';
import {buildGeometry} from '../projects/templates/open-world/buildings.js';

function coarseAt(g,m,T,x,z) {
  const step=T/m,P=g.attributes.position,fx=Math.max(0,Math.min(m-.0001,x/step)),fz=Math.max(0,Math.min(m-.0001,z/step));
  const i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=P.getY(j*(m+1)+i),b=P.getY(j*(m+1)+i+1),c=P.getY((j+1)*(m+1)+i),d=P.getY((j+1)*(m+1)+i+1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
const regions=[['capetown','-2_4'],['capetown','1_5'],['johannesburg','-3_-6'],['durban','0_0']];
for(const [city,key] of regions)test(city+'/'+key+': ordinary building bases meet both near and mid drawn terrain without changing roof heights',()=>{
  const d=JSON.parse(fs.readFileSync(new URL('../data/world/za/'+city+'/t_'+key+'.json',import.meta.url))),hf=new HeightField(d);d.region=city;
  if(hf.baked)meetDecks(hf,d);else carveRoads(hf,d);
  const S=new SurfaceMap();S.addTile(key,d,0,0);
  const H=(x,z)=>hf.at(x,z),mask=landMask(d),pave=(x,z,q)=>S.pavedNear(key,x,z,q);
  let r,R=layRoads(d,H,new Set(),new Decks());do r=R.next();while(!r.done);const roads=r.value;
  const near=terrainGeometry(hf,mask,1,pave),stride=lodStride(d.grid,3),mid=terrainGeometry(hf,mask,stride,pave),oldDrawn=hf.drawn.h.slice();
  let beforeN=0,beforeMax=0,afterN=0,afterMax=0,tested=0,street={};
  // Keep the unpressed terrain snapshot used by the loader while houses build.
  press(near,hf,[roads.major,roads.minor]);const pressed=hf.drawn.h;hf.drawn.h=oldDrawn;
  for(const b of d.buildings){
    if(b.mh||b.parts||b.post||b.deck||b.k==='roof'||b.k==='carport')continue;
    const data={...d,buildings:[b]},old=buildGeometry(data,H,null,{mid:true})?.geometry,newG=buildGeometry(data,H,null,{mid:true,foundationUnder:(xs,zs)=>hf.foundationUnder(xs,zs)})?.geometry;
    if(!old||!newG)continue;
    const P=old.attributes.position,Q=newG.attributes.position,F=old.attributes.aFacade;
    assert.equal(P.count,Q.count);assert.deepEqual(old.index.array,newG.index.array);
    let was=0,now=0;
    hf.drawn.h=pressed;
    for(let i=0;i<P.count;i++){
      assert.equal(P.getX(i),Q.getX(i));assert.equal(P.getZ(i),Q.getZ(i));
      if(F.getZ(i)<=0||F.getY(i)>0.01){assert.equal(P.getY(i),Q.getY(i));continue;}
      const x=P.getX(i),z=P.getZ(i),ground=Math.min(hf.seen(x,z),coarseAt(mid,d.grid/stride,d.size,x,z));
      was=Math.max(was,P.getY(i)-ground);now=Math.max(now,Q.getY(i)-ground);
    }
    hf.drawn.h=oldDrawn;
    if(was>.05)beforeN++;if(now>.05)afterN++;beforeMax=Math.max(beforeMax,was);afterMax=Math.max(afterMax,now);tested++;
    if(/^(Strand|Adderley) Street$/i.test(b.st||'')) (street[b.st] ||= []).push({id:b.id,before:was,after:now});
    old.dispose();newG.dispose();
  }
  console.log(city,key,JSON.stringify({tested,beforeN,beforeMax,afterN,afterMax,street}));
  assert.ok(tested>100);assert.ok(beforeN>0);assert.equal(afterN,0);
  if(key==='-2_4'){assert.ok(street['Strand Street'].some(q=>q.id===425009065&&q.before>1&&q.after<=.05));assert.deepEqual(street['Adderley Street'].map(q=>q.id),[131399672,609231262,609234092,610611441]);assert.ok(street['Adderley Street'].every(q=>q.after<=.05));}
  near.dispose();mid.dispose();
});
