import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const src=resolve(process.argv[2]||'.'),load=f=>import(pathToFileURL(resolve(src,f)));
const [{roadGeometries,carriageWidth,toGeometry},{Decks}]=await Promise.all([load('projects/templates/open-world/roads.js'),load('projects/templates/open-world/decks.js')]);
const r={id:1,c:'motorway',p:[1000,1000,1000,1600],sidewalk:'both'};
const d=new Decks(),a=roadGeometries({roads:[r],ends:[]},()=>0,new Set(),d);
console.log('width', carriageWidth(r),'mesh',a.major.p.length/3,'paint',d.paint?.map(x=>x.slice(0,4)),'wall sample',Array.from(d.walls.values())[0]?.slice(0,2));
const b=a.major.p.reduce((acc,_,i)=>{if(i%3===0 && a.major.p[i+1]>.2&&a.major.p[i+2]>118&&a.major.p[i+2]<142)acc.push(a.major.p.slice(i,i+3));return acc},[]);
console.log(b.slice(0,24));
for(const R of [{...r,deck:Array(13).fill(400)},{...r,c:'primary'}]){
 const D=new Decks(),A=roadGeometries({roads:[R],ends:[]},()=>0,new Set(),D);console.log(R.c,!!R.deck,D.paint?.[0]?.slice(0,2),D.at(100,130,0,4),A.major.p.reduce((m,x,i)=>i%3===1?Math.max(m,x):m,-Infinity));
}
