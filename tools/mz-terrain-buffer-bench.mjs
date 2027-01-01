// Native mapped terrain build stage profile, no GPU/FPS claim.
// Run the same file against an earlier source for paired measurements.
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {HeightField,mountainDetail,landMask,terrainGeometry} from '../projects/templates/open-world/terrain.js';
const paved=(x,z)=>Math.sin(x*.02+z*.031)>.75?.46:0;
const fixtures=[['-1_4',1,1,false],['-2_4',1,1,false],['0_4',3,1,false],['1_4',8,1,false],['1_5',1,1,false],['2_6',1,2,true],['3_3',1,1,false],['4_3',1,1,false],['-3_2',1,2,true],['-3_2',3,2,true],['-5_6',1,2,true],['-5_6',3,2,true],['-5_6',8,1,true]];
const report=[];
for(const [tile,stride,sub,detail]of fixtures){
 const d=JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_'+tile+'.json',import.meta.url)));
 const ms=[];let vertices,tri,detailEnabled;
 for(let i=0;i<4;i++){
   const hf=new HeightField(d);
   if(detail)hf.enableDetail(d.tx*1000,d.tz*1000,mountainDetail());else hf.metro=true;
   detailEnabled=!!hf.det;
   const mask=landMask(d),t=performance.now(),geo=terrainGeometry(hf,mask,stride,paved,sub),elapsed=performance.now()-t;
   vertices=geo.attributes.position.count;tri=geo.index.count/3;geo.dispose();if(i)ms.push(elapsed);
 }
 report.push({tile,stride,sub,detailEnabled,vertices,tri,median:ms.sort((a,b)=>a-b)[1],worst:Math.max(...ms)});
}
console.log(JSON.stringify(report,null,2));
