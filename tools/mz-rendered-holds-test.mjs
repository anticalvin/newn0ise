import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {buildGeometry,BuildingIndex} from '../projects/templates/open-world/buildings.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {Roofs} from '../projects/templates/open-world/climb.js';
import {Walker} from '../projects/templates/open-world/walker.js';
import {openingSpec} from '../projects/templates/open-world/architecture-detail.js';
const dt=1/60;
test('actual mapped Johannesburg rendered facade metadata supplies local sill positions; real Walker reaches supported roof',()=>{
 const data=JSON.parse(fs.readFileSync('data/world/za/johannesburg/t_-3_-6.json')),hf=new HeightField(data),H=(x,z)=>hf.at(x,z);let count=0,offsets=0,walked=false,chosen=null;
 for(const b of data.buildings.filter(b=>!b.parts?.length&&b.h>=3&&b.h<10).slice(0,50)){
  const tile={...data,buildings:[b]},mesh=buildGeometry(tile,H,()=>true,{architecture:{maxTriangles:4200}});if(!mesh)continue;
  const bi=new BuildingIndex();bi.addTile('a',tile,0,0);const w={bi,tiles:new Map([['a',{ox:0,oz:0,bld:[{geometry:mesh.geometry}]}]]),heightAt:H,sim:{time:10},say(){},a:{}};
  const R=new Roofs(w),rec=bi.byId.get(b.id);if(!rec)continue;const s=R.get(rec),hs=s&&R.holds(s);if(!hs)continue;
  for(let i=0;i<hs.e.length;i++){const e=hs.e[i],F=e.face;if(!F)continue;count++;if(Math.abs(hs.base-F.base)>.1)offsets++;
    const holds=hs.on(i),bays=e.L<1.7?0:Math.max(1,Math.round(e.L/2.95));for(const q of holds.filter(q=>!q.course)){
      let match=false;for(let row=0;row<Math.max(1,Math.round(F.h/3.25+.5));row++)for(let bay=0;bay<bays;bay++){const o=openingSpec(F.style,bay,row,bays,F.h,F.sd,F.door,F.quiet);if(o.open&&!o.entry&&[o.lo,Math.min(o.hi,o.H)].some(y=>Math.abs(q.y-F.base-row*o.H-y)<1e-4))match=true;}assert.ok(match,'hold outside actual window');
    }
    if(!walked&&e.L>3){const x=e.x+e.tx*e.L*.5+e.nx*.7,z=e.z+e.tz*e.L*.5+e.nz*.7,y=H(x,z),W=new Walker();Object.assign(W,{x,z,y,pad:{x:0,y:1}});
      Object.assign(w,{near:()=>[],clear:()=>true,groundAt:(x,z,y)=>Math.max(H(x,z),y>H(x,z)+1?R.at(x,z,y):-Infinity),roofSupport:(...v)=>R.support(...v),roofLanding:(...v)=>R.landing(...v),roofMantle:(...v)=>R.mantle(...v),grip:(...v)=>R.grip(...v),resolve:(x,z,r)=>{const q=bi.resolve(x,z,r,null,W.y);R.push(q,W.y,r);return q;},high:p=>p.y-H(p.x,p.z)});
      W.update(dt,-e.nx,-e.nz,false,true,w);if(!W.c&&!W.m)continue;let worst=0;for(let f=0;f<1000;f++){const p=[W.x,W.y,W.z];W.update(dt,-e.nx,-e.nz,false,false,w);worst=Math.max(worst,Math.hypot(W.x-p[0],W.y-p[1],W.z-p[2]));if(W.onGround&&W.y>y+2.4){assert.ok(R.support(W.x,W.z,W.y)>y+2.4);assert.ok(worst<.35);walked=true;chosen={id:b.id,edge:i,ascent:W.y-y,worst};break;}}
    }
  }
 }
 assert.ok(count>20&&offsets>0&&walked,JSON.stringify({count,offsets,walked}));console.log({count,offsets,chosen});
});
