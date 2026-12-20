// Bake the north-facing view of Core's Cape Town relief. Elevations in decimetres.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {relief}=JSON.parse(fs.readFileSync('data/world/za/capetown/horizon.json'));
const rows=[];
for(let z=12;z<=130;z++){
 const row=[];
 for(let x=-168;x<=108;x++){
  const i=Math.floor(x/12),j=Math.floor(z/12),tile=relief[i+'_'+j];
  row.push(tile?Math.max(0,Math.round(Buffer.from(tile,'base64').readInt16LE(2*((z-j*12)*13+x-i*12))/10)):0);
 }
 rows.push(row);
}
fs.writeFileSync('src/room/cape.json',JSON.stringify(rows));
// Project successive ridgelines into a sunset landscape.
const w=1800,h=1125,buf=Buffer.alloc(w*h*3);
let seed=733;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
function pixel(x,y,c,n=0){
 if(x<0||x>=w||y<0||y>=h)return;
 const p=(Math.floor(y)*w+Math.floor(x))*3;
 for(let k=0;k<3;k++)buf[p+k]=Math.max(0,Math.min(255,c[k]+n));
}
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*Math.min(1,Math.max(0,f)));
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const d=Math.hypot(x-1320,y-435);
 const c=mix(mix([37,52,108],[230,129,135],y/430),[255,193,115],(y-350)/240);
 pixel(x,y,mix(c,[255,245,183],d<63?1:Math.exp(-d/190)*.7),rand()*5);
}
for(let j=rows.length-1;j>=0;j--){
 const row=rows[j],k=2150/(j+104);
 for(let x=0;x<w;x++){
  const u=135+(x-910)/k,i=Math.floor(u),v=row[i]+(row[i+1]-row[i])*(u-i);
  const y=710-j*.42-v*k*.029;
  const slope=(row[i+1]-row[i])/44,shade=Math.max(0,Math.min(1,slope*.6+.27));
  const rock=mix([17,32,58],[174,97,90],shade);
  for(let t=Math.floor(y);t<720;t++)pixel(x,t,mix(rock,[184,127,151],j/205),rand()*10+Math.sin(t*.8)*3);
 }
}
for(let i=0;i<1100;i++){
 const x=rand()*w,b=680+rand()*96,ht=rand()**4*92+6,d=4+rand()*20;
 for(let a=0;a<d;a++)for(let j=0;j<ht;j++)pixel(x+a,b-j,a%5<2&&j%6<2&&rand()>.55?[255,193,105]:[20,30,54],rand()*12);
}
for(let y=755;y<h;y++)for(let x=0;x<w;x++){
 const f=(y-755)/370,xx=Math.max(0,Math.min(w-1,x+Math.floor((rand()-.5)*(8+f*120)))),yy=Math.floor(754-f*275+Math.sin(y*1.4+x*.013)*15),p=(yy*w+xx)*3;
 pixel(x,y,mix([...buf.subarray(p,p+3)],[11,24,52],.26+f*.46),rand()*11+Math.sin(y*.86+x*.009)*4);
}
const ppm=join(tmpdir(),'orchard-'+process.pid+'.ppm');
fs.writeFileSync(ppm,Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),buf]));
if(process.platform==='darwin'){
 execFileSync('sips',['-s','format','jpeg',ppm,'--out','assets/room-cape.jpg']);
 fs.unlinkSync(ppm);
}else console.log('Convert '+ppm+' to assets/room-cape.jpg');
