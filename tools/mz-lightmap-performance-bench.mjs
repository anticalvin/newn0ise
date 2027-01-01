// CPU-only mapped lightmap benchmark. No GPU or FPS claim.
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {lampMapSteps,shopLampMapSteps} from '../projects/templates/open-world/lighting.js';
import {streetProps} from '../projects/templates/open-world/buildings.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {CLASSES} from '../projects/templates/open-world/roads.js';
function profile(g,countExp=false){
 const ms=[],exp=Math.exp;let r,calls=0;
 if(countExp)Math.exp=x=>{calls++;return exp(x);};
 try{do{const t=performance.now();r=g.next();ms.push(performance.now()-t);}while(!r.done);}finally{Math.exp=exp;}
 return {result:r.value,slices:ms.length,total:ms.reduce((s,n)=>s+n,0),worst:Math.max(...ms),p95:[...ms].sort((a,b)=>a-b)[Math.floor((ms.length-1)*.95)],...(countExp?{exponentials:calls}:{})};
}
const rows=[];
for(const k of ['-1_4','-2_4','0_4','1_4','1_5','2_6','3_3','4_3','-3_2']){
 const d=JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_'+k+'.json',import.meta.url))),hf=new HeightField(d);
 const {lamps}=streetProps(d,(x,z)=>hf.at(x,z),r=>!!CLASSES[r.c]?.car&&r.c!=='service'&&r.c!=='track');
 const shops=d.buildings.slice(0,100).map(b=>[b.p[0]/10,b.p[1]/10]);
 const {result:tex,...early}=profile(lampMapSteps(lamps,d.size,shops.slice(0,50)));
 const {result:ignored,...late}=profile(shopLampMapSteps(tex,shops,d.size));tex.dispose();
 const counter=profile(lampMapSteps(lamps,d.size,shops.slice(0,50)),true);counter.result.dispose();
 rows.push({tile:k,lamps:lamps.length,early,late,exponentials:counter.exponentials,previous:750000});
}
console.log(JSON.stringify(rows,null,2));
