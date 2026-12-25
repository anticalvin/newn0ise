// Timed street contracts. Gates follow the loaded graph, including its closures
// and one-way rules. Route length and finish time are measured in metres/seconds.
export const WEAPONS = ['fists','pistol','rifle','shotgun','revolver','smg'];
export const PRICES = [0,0,650,420,300,520];
export const names = ['Hands','Pistol','Rifle','Shotgun','Revolver','SMG'];
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export function routeFor(graph, start, kind, seed = 0) {
  const sprint = kind === 'sprint', range = sprint ? 950 : 470;
  const options = [];
  // Pick actual junctions instead of projecting arbitrary points onto buildings.
  for (const n of graph.nodes.values()) {
    if (n.edges.size < 3) continue;
    const d = distance(n,start);
    if (d<range*.66 || d>range*1.12) continue;
    if (![...n.edges].some(e=>e.cls.car && e.cls.w>=6 && !graph.closed.has(e.way))) continue;
    const angle = Math.atan2(n.x-start.x,n.z-start.z);
    options.push({n,cost:Math.abs(d-range)+range*(1-Math.cos(angle-seed*2.4))});
  }
  options.sort((a,b)=>a.cost-b.cost);
  for(const {n} of options.slice(0,10)){
    const path = graph.route(start,n,{maxNodes:24000});
    if(!path || path.length<3 || distance(path[0],start)>85) continue;
    let length=0, last=0;
    const gates=[];
    for(let i=1;i<path.length;i++){
      length+=distance(path[i-1],path[i]);
      if(length-last>=(sprint?175:120) && distance(n,path[i])>80) {
        gates.push({...path[i],index:i}); last=length;
      }
    }
    if(length>range*2.65 || gates.length<1) continue;
    gates.push({...path.at(-1),index:path.length-1});
    return {kind,path,gates,length,gate:0,elapsed:0,limit:Math.ceil(length/(sprint?9:3.2)+18),
      pay:Math.round(length*(sprint ? .25 : .32)),id:kind+'/'+path[0].x+'/'+path[0].z+'/'+n.k};
  }
  return null;
}
export function advance(job,dt,player,mounted) {
  job.elapsed += dt;
  if(job.elapsed>=job.limit) return 'timeout';
  if(job.kind==='sprint' && !mounted) return 'vehicle';
  const last = job.gate===job.gates.length-1;
  if(distance(player,job.gates[job.gate])>(last?15:24)) return 'travel';
  if(last && job.kind==='courier' && Math.abs(player.speed)>1) return 'stop';
  job.gate++;
  return last ? 'finish' : 'gate';
}
export function result(job,record) {
  const best=record.best[job.id];
  const bonus=job.elapsed<job.limit*.68 ? 100 : 0;
  const payout=job.pay+bonus;
  record.best[job.id]=Math.min(best??Infinity,job.elapsed);
  record.credits+=payout;
  record.completed++;
  return {payout,bonus,pb:!best || job.elapsed<best};
}
export function purchase(record,arsenal,slot){
  const id=WEAPONS[slot];
  if(!id || !slot || arsenal.has(id) || record.credits<PRICES[slot])return false;
  if(!arsenal.give(id))return false;
  record.credits-=PRICES[slot];
  return true;
}
