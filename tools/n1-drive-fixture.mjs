import {HeightField,terrainGeometry,landMask,press} from '../projects/templates/open-world/terrain.js';
import {roadGeometries,meetDecks,carveRoads,toGeometry,carriageWidth,RoadGraph,resample} from '../projects/templates/open-world/roads.js';
import {Decks,level} from '../projects/templates/open-world/decks.js';
import {Car} from '../projects/templates/open-world/vehicle.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function buildDrive(data,{model=false,geo=false}={}){
 const tiles=new Map(),graph=new RoadGraph(),origin={x:data[0].tx*1000,z:data[0].tz*1000};
 for(const d of data){const hf=new HeightField(d);if(hf.baked)meetDecks(hf,d);else carveRoads(hf,d);const H=(x,z)=>hf.at(Math.max(0,Math.min(d.size,x)),Math.max(0,Math.min(d.size,z))),decks=new Decks(),roads=roadGeometries(d,H,new Set(),decks),T=geo?terrainGeometry(hf,landMask(d),1):null;if(geo)press(T,hf,[roads.major,roads.minor]);const key=d.tx+'_'+d.tz;tiles.set(key,{d,hf,H,decks,roads,g:T,ox:d.tx*1000,oz:d.tz*1000});graph.addTile(key,d,d.tx*1000,d.tz*1000);}
 const C=new Car({physicsOnly:!model}),tile=(x,z)=>tiles.get(Math.floor(x/1000)+'_'+Math.floor(z/1000)),near=(x,z)=>[...tiles.values()].filter(t=>x>=t.ox-16&&x<=t.ox+1016&&z>=t.oz-16&&z<=t.oz+1016);
 let collisions=0,impacts=0;
 const world={roadAt:(x,z)=>graph.nearest(x,z,30,true),groundAt:(x,z,last,prefer,contact)=>{const t=tile(x,z)||near(x,z)[0];if(!t)return 0;return level(near(x,z).map(t=>[t.decks,x-t.ox,z-t.oz]),t.H(x-t.ox,z-t.oz),last,undefined,prefer,contact);}, resolve:(x,z,r)=>{let moved=false;for(const t of near(x,z)){const a=t.decks.push(x-t.ox,z-t.oz,C.y,r);if(a){x=a[0]+t.ox;z=a[1]+t.oz;moved=true;}}if(moved)collisions++;return {x,z,moved};},onImpact:()=>impacts++};
 const pts=[],D=data[0],keys=[4265212,46819828,4265420];for(const key of keys){const r=D.roads.find(q=>q.id===key);if(!r)throw Error('missing route '+key);const p=r.p.filter((_,i)=>i%2===0).map((x,i)=>[x/10+D.tx*1000,r.p[i*2+1]/10+D.tz*1000]);for(const q of p)if(!pts.length||Math.hypot(q[0]-pts.at(-1)[0],q[1]-pts.at(-1)[1])>.01)pts.push(q);}
 const next=data[1];if(next){const connect=(d,r)=>{const p=r.p.filter((_,i)=>i%2===0).map((x,i)=>[x/10+d.tx*1000,r.p[i*2+1]/10+d.tz*1000]);if(Math.hypot(p[0][0]-pts.at(-1)[0],p[0][1]-pts.at(-1)[1])>.11)throw Error('mapped seam does not connect');pts.push(...p.slice(1));};
 connect(next,next.roads.find(r=>r.id===4265420));connect(D,D.roads.filter(r=>r.id===4265420).at(-1));}
 const path=resample(pts,1),dist=[0];for(let i=1;i<path.length;i++)dist.push(dist.at(-1)+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
 let idx=5;const a=path[idx],b=path[idx+1],top=tiles.get(D.tx+'_'+D.tz),r=D.roads.find(r=>r.id===keys[0]);C.x=a[0];C.z=a[1];C.y=top.decks.at(C.x-top.ox,C.z-top.oz,top.H(C.x-top.ox,C.z-top.oz),r.deck[0]/100,r.id);C.yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);C.speed=9;
 const stats={air:0,maxDrop:0,maxError:0,maxPenetration:0,steps:0},samples=[];let done=false;
 function tick(dt=1/60){
  if(done)return;let best=Infinity,i0=idx;for(let j=Math.max(0,idx-7);j<Math.min(path.length,idx+35);j++){const [x,z]=path[j],d=Math.hypot(C.x-x,C.z-z);if(d<best){best=d;i0=j;}}idx=i0;
  if(idx>=path.length-6){done=true;return;}
  const t=path[Math.min(path.length-1,idx+8)],want=Math.atan2(t[0]-C.x,t[1]-C.z),err=wrap(want-C.yaw),steer=clamp(err*2.6,-1,1),throttle=clamp((10-C.speed)*.50,-.6,.7),old=C.y;
  C.update(dt,throttle,steer,false,world);const floor=world.groundAt(C.x,C.z,C.y,C.roadWay),tgt=tile(C.x,C.z);let planned=null;
  if(tgt){const localX=C.x-tgt.ox,localZ=C.z-tgt.oz,ground=tgt.H(localX,localZ);let y0=ground,er=Infinity;for(const k of keys){const v=tgt.decks.at(localX,localZ,ground,C.y,k);if(v!==ground&&Math.abs(v-C.y)<er){er=Math.abs(v-C.y);y0=v;}}planned=y0;}
  if(C.air)stats.air++;stats.maxDrop=Math.max(stats.maxDrop,old-C.y);stats.maxError=Math.max(stats.maxError,best);if(planned!=null)stats.maxPenetration=Math.max(stats.maxPenetration,planned-C.y);stats.steps++;if(stats.steps%60===0)samples.push({x:C.x,z:C.z,y:C.y,way:C.roadWay,idx,air:!!C.air});
  if(model)C.apply(origin.x,origin.z);
 }
 return {C,world,tiles,origin,path,dist,step:tick,stats:()=>({...stats,collisions,impacts,idx,done,travel:dist[idx]-dist[5],total:dist.at(-1)}),samples,done:()=>done};
}
