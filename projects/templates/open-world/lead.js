// Where you are about to be, and how much work a frame can carry on the way there. Pure sums, so node can test them.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SECONDS = [3.5, 7, 11, 15], REACH = 720;
/* the speed streets are made ready for: up at once, down slowly, so braking for a corner does not undress the street beyond it */
export const leadSpeed = (was, now, dt) => { const a = Math.abs(was), b = Math.abs(now), s = now < 0 || now === 0 && was < 0 ? -1 : 1; return s * (b >= a || was * now < 0 ? b : Math.max(b, a - 4 * dt)); };
/* the spot you are on and the ones you reach in the next seconds */
export function leadPoints(x, z, yaw, speed) { const out = [{ x, z }]; if (Math.abs(speed) < 5) return out; let last = 0; for (const s of SECONDS) { const d = clamp(speed * s, -REACH, REACH); if (Math.abs(d - last) < 30) continue; last = d; out.push({ x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d }); } return out; }
/* ms of building a frame may carry. cpu: what a frame costs all told, took: the building in it. What is left of a sixtieth of a second is for building; a machine that is over that already still has to get the road there */
export const jobBudget = (cpu, took, speed) => { const rest = Math.max(0, cpu - took), room = 14 - rest; return room < 3.5 ? (speed > 15 ? 5 : 3.5) : clamp(room, 3.5, speed > 15 ? 9 : 6); };

/* Essential road construction is always first for an equally imminent tile.
   Previously the speed-scaled late-job penalty exceeded the whole near ring,
   starving trees and street objects even in tiles the car was entering. */
export function dressingPriority(distance, speed) {
  const speedPenalty=260+Math.abs(speed)*25;
  return distance+(distance<340?Math.min(speedPenalty,320):speedPenalty);
}

/* The standards are visible before the near-prop ring, but still bounded:
   no full-detail posts across the whole far skyline. */
export const lampPostVisible=(was,distance)=>distance<(was?780:680);

/* Preparation is earlier than presentation. Warming a street must not force
   its buildings to full-detail or increase the tile cap. Keep the warmed
   group through braking/turning instead of tearing it down mid-approach. */
export function streetWarm(was, lod, distance, speed) {
  const v=Math.abs(speed||0);
  return lod==='near'||(v>12&&distance<(was?850:690))||(was&&v>5&&distance<690);
}
/* Actual roads near the player remain highest-priority; after that a ready
   street's trees, walls and parking should outrank work a long way ahead.
   Keep the usual non-driving ordering and use actual distance as the
   tie-break cost when the prediction has put several tiles at distance zero. */
export function streamPriority(distance, here, phase, speed) {
  if(Math.abs(speed||0)<=12)return phase==='dress'||phase==='flora'||phase==='later'?dressingPriority(distance,speed||0):distance;
  const cost=distance+Math.min(1800,Math.max(0,here))*.13;
  if(phase==='road')return cost;
  if(phase==='lamp')return cost+8;
  if(phase==='shell')return cost+24;
  if(phase==='dress')return cost+36;
  if(phase==='flora')return cost+55;
  return cost+240;
}
/* Cheap short forward corridor for cell-level proxy visibility and warming.
   Signed speed handles reverse and the capped look-ahead cannot grow without
   bound. Project the cell centre on the segment, then measure to its bounds. */
export function shortLead(f,speed,seconds=2.5,cap=140) {
  const d= Math.abs(speed||0)>12?clamp(speed*seconds,-cap,cap):0;
  if(!d||!Number.isFinite(f.yaw))return f;
  return {x:f.x+Math.sin(f.yaw)*d,z:f.z+Math.cos(f.yaw)*d};
}
export function cellDistance(f,x,z,half) {
  return Math.hypot(Math.max(0,Math.abs(f.x-x)-half),Math.max(0,Math.abs(f.z-z)-half));
}
export function corridorDistance(f,aim,x,z,half){
  const dx=aim.x-f.x,dz=aim.z-f.z,l=dx*dx+dz*dz;
  if(!l)return cellDistance(f,x,z,half);
  const u=clamp(((x-f.x)*dx+(z-f.z)*dz)/l,0,1);
  return cellDistance({x:f.x+dx*u,z:f.z+dz*u},x,z,half);
}

/* Detailed manifests are already enumerated across the region. The national
   sparse tile lookup was current-position only, silently narrowing the
   predictive request radius at its edge. Union current/forecast candidates
   before the unchanged maxTiles cap. */
export function streamCandidates(mapped,land,f,lead,radius){
  if(!land?.on)return mapped;
  const all=new Map(mapped.map(t=>[t.key,t]));
  const tail=lead?.at(-1)||f;
  for(const point of tail===f?[f]:[f,tail])for(const t of land.near(point.x,point.z,radius))if(!all.has(t.key))all.set(t.key,t);
  return [...all.values()];
}
