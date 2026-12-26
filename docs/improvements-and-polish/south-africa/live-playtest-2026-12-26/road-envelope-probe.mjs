import fs from 'node:fs';
import {clearRoads,within} from '../../../../projects/templates/open-world/crossings.js';
import {carriageWidth,deckVerts,carveRoads,meetDecks} from '../../../../projects/templates/open-world/roads.js';
import {HeightField} from '../../../../projects/templates/open-world/terrain.js';
const synthetic={buildings:[{id:1,h:8,p:[100,55,300,55,300,125,100,125]}],roads:[{id:2,c:'motorway',p:[0,0,400,0]}]};
const q=clearRoads(synthetic,()=>0); console.log('synthetic width',carriageWidth(synthetic.roads[0]),'unchanged building',q.buildings[0]===synthetic.buildings[0],'overlap m',7-5.5);
const dir=new URL('../../../../data/world/za/capetown/',import.meta.url).pathname;
let fragments=0, tiles=0, results=[];
for(const f of fs.readdirSync(dir).filter(f=>/^t_.*\.json$/.test(f))){
 let d=JSON.parse(fs.readFileSync(dir+f));const roads=d.roads.filter(r=>r.name==='Nelson Mandela Boulevard');if(!roads.length)continue;fragments+=roads.length;tiles++;
 const H=new HeightField(d);if(H.baked)meetDecks(H,d);else carveRoads(H,d);const at=(x,z)=>H.at(x,z);
 const out=clearRoads(d,at); 
 for(const r of roads){
  let dv=deckVerts(r), w=carriageWidth(r)/2;for(let i=0;i+3<r.p.length;i+=2){let ax=r.p[i]/10, az=r.p[i+1]/10,bx=r.p[i+2]/10,bz=r.p[i+3]/10,L=Math.hypot(bx-ax,bz-az);if(L<.01)continue;let nx=-(bz-az)/L,nz=(bx-ax)/L,n=Math.ceil(L);
   for(const b of out.buildings){for(const part of b.parts?.length?b.parts:[b]){
    let p=part.p, xs=p.filter((_,i)=>i%2===0).map(x=>x/10),zs=p.filter((_,i)=>i%2===1).map(x=>x/10);if(Math.min(...xs)>Math.max(ax,bx)+w||Math.max(...xs)<Math.min(ax,bx)-w||Math.min(...zs)>Math.max(az,bz)+w||Math.max(...zs)<Math.min(az,bz)-w)continue;
    let g=Math.max(...xs.map((x,j)=>at(x,zs[j]))),min=Math.min(...xs.map((x,j)=>at(x,zs[j]))),bottom=part.mh?g+part.mh:min-.6,top=g+part.h;
    let samples=0,center=0,example;
    for(let j=0;j<=n;j++){let t=j/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,y=dv?dv[i/2]+(dv[i/2+1]-dv[i/2])*t:at(x,z);if(top<=y||bottom>y+2.5)continue;for(let k=-w+.5;k<w;k+=.5){let X=x+nx*k,Z=z+nz*k;if(within(p,X*10,Z*10)){samples++;if(Math.abs(k)<.3)center++;example={x:X,z:Z,y,offset:k,top,bottom};}}}
    if(samples)results.push({f,road:r.id,building:b.id,part:part.id,deck:!!dv,samples,center,example});
   }}
  }
 }
}
console.log({fragments,tiles,total:results.length});console.log(JSON.stringify(results.sort((a,b)=>b.samples-a.samples).slice(0,15),null,2));
