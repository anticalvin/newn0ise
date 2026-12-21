// node tools/world/cape-life.mjs /tmp/cape-transit.json
import {routeFor} from '../../projects/templates/open-world/dispatch.js';
import fs from 'node:fs';
import {RegionFrame} from '../../projects/templates/open-world/georef.js';
import {RoadGraph} from '../../projects/templates/open-world/roads.js';
import {HeightField} from '../../projects/templates/open-world/terrain.js';
const raw=JSON.parse(fs.readFileSync(process.argv[2]));
const root='data/world/za/',frame=new RegionFrame(34,263000,6248000);
const places=[
  [288676470,'Cape Town Station',-917,4538],[288676995,'Woodstock Station',923,4812],
  [423037334,'Table Bay Docks',1240,3420],[422111421,'Cape Town Cruise Terminal',-670,3280],
  [66024072,'Cape Town International Airport',14735,9450],[1410097629,'Robben Island Airfield',-7060,-8848],
  [262719335,'Bloubergstrand',1860,-8670],[345449348,'Big Bay',1480,-9830],
  [68612598,'Bayside Mall',4460,-6580],[1169553931,'Waterfront Heliport',-1068,2141]
].map(([way,n,x,z])=>({way,n,x,z,k:'landmark',region:'capetown',...frame.toLatLon(x,z)}));
const lines=raw.filter(o=>[4265736,4265737,4293899,4293901].includes(o.id));
const rail=raw.filter(o=>o.k==='rail'&&o.p.length>1&&o.p.some(([x,z])=>x>-1050&&x<1300&&z>4360&&z<4890));
const graph=new Map();
for(const {p} of rail)for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i];
  for(const [u,v] of [[a,b],[b,a]]){
    if(!graph.has(String(u)))graph.set(String(u),[]);
    graph.get(String(u)).push(v);
  }
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const nearest=p=>[...graph.keys()].map(k=>k.split(',').map(Number)).sort((a,b)=>distance(a,p)-distance(b,p))[0];
const start=nearest([-938,4492]),goal=nearest([930,4814]);
const open=new Map([[String(start),{p:start,len:0}]]),seen=new Set();
let track=[];
while(open.size){
  let cur;
  for(const v of open.values())if(!cur||v.len<cur.len)cur=v;
  open.delete(String(cur.p));seen.add(String(cur.p));
  if(distance(cur.p,goal)<12){
    for(let a=cur;a;a=a.prev)track.unshift(a.p);
    break;
  }
  for(const q of graph.get(String(cur.p))){
    const len=cur.len+distance(q,cur.p),k=String(q);
    if(!seen.has(k)&&len<(open.get(k)?.len??Infinity))open.set(k,{p:q,len,prev:cur});
  }
}
if(!track.length)throw Error('station route disconnected');
const districts=[
 ['Foreshore',-750,4150],['City Bowl',-1500,5100],['Bo-Kaap',-2180,4460],['Gardens',-1900,6210],
 ['Green Point',-2860,3370],['Sea Point',-4770,4320],['Woodstock',1420,5450],['Salt River',2870,5660],
 ['Observatory',4300,6980],['Milnerton',5200,-1200],['Table View',4830,-6600],['Blouberg',2170,-8690],
 ['Camps Bay',-5780,9070],['Claremont',4940,11570],['Pinelands',7980,6670],['Rondebosch',4820,9500]
];
const sites=[];
for(const [district,x,z] of districts){
  const roads=new RoadGraph(),fields=new Map();
  for(let i=Math.floor(x/1000)-1;i<=Math.floor(x/1000)+1;i++)for(let j=Math.floor(z/1000)-1;j<=Math.floor(z/1000)+1;j++){
    const key=i+'_'+j,file=root+'capetown/t_'+key+'.json';
    if(!fs.existsSync(file))continue;
    const t=JSON.parse(fs.readFileSync(file));fields.set(key,new HeightField(t));roads.addTile(key,t,i*1000,j*1000);
  }
  const candidates=[];
  for(const edges of roads.byTile.values())for(const e of edges){
    if(!['residential','tertiary','unclassified'].includes(e.c)||e.len<19||e.r.bridge||e.r.tunnel)continue;
    const X=(e.a.x+e.b.x)/2,Z=(e.a.z+e.b.z)/2,i=Math.floor(X/1000),j=Math.floor(Z/1000);
    if(!(fields.get(i+'_'+j)?.at(X-i*1000,Z-j*1000)>1))continue;
    candidates.push({x:X,z:Z,yaw:Math.atan2(e.b.x-e.a.x,e.b.z-e.a.z),offset:e.cls.w/2+.8});
  }
  for(const type of ['stash','jewels']){
    const s=candidates.sort((a,b)=>distance([a.x,a.z],[x,z])-distance([b.x,b.z],[x,z])).find(p=>sites.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>255)&&routeFor(roads,p,'courier',sites.length));
    if(s)sites.push({...s,type,district,crew:['Nightjars','Glass Tide','Kestrels'][sites.length%3]});
  }
}
console.log(track.length,'rail points',sites.length,'contracts');
fs.writeFileSync(root+'cape-life.json',JSON.stringify({source:'© OpenStreetMap contributors · ODbL 1.0',places,track,lines,sites}));
