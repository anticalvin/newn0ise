// Read measured data, not assumed design grade. Usage: node tools/world/cape-n2-grade-audit.mjs [tile-directory]
import fs from 'node:fs';
import {HeightField} from '../../projects/templates/open-world/terrain.js';
import {resample} from '../../projects/templates/open-world/roads.js';
const dir=process.argv[2]??new URL('../../data/world/za/capetown/',import.meta.url).pathname;
const keys=['13_9','13_10','14_10','14_11','15_11','-1_4','0_5'];
for(const key of keys){
 const tile=JSON.parse(fs.readFileSync(dir+'/t_'+key+'.json')), hf=new HeightField(tile), rows=[];
 for(const road of tile.roads){
  if(!/\bN2\b|Jutland Avenue/i.test((road.ref??'')+' '+(road.name??''))||road.tunnel&&road.tunnel!=='no')continue;
  const coords=[];for(let i=0;i<road.p.length;i+=2)coords.push([road.p[i]/10,road.p[i+1]/10]);
  const pts=resample(coords,road.deck?5:3), baked=pts.length===road.deck?.length;
  const ground=pts.map(([x,z])=>hf.at(x,z)), ys=baked?road.deck.map(h=>h/100):ground;
  let max=0, station=0;
  for(let i=1;i<pts.length;i++){
   const d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
   if(d<.05)continue;const grade=Math.abs(ys[i]-ys[i-1])/d;if(grade>max){max=grade;station=i;}
  }
  rows.push({tile:key,id:road.id,name:road.name??null,source:baked?'baked cm deck':road.deck?'mismatched deck / terrain':'terrain',gradePct:Math.round(max*10000)/100,station:pts[station]});
 }
 for(const row of rows.sort((a,b)=>b.gradePct-a.gradePct).slice(0,3))console.log(JSON.stringify(row));
}
