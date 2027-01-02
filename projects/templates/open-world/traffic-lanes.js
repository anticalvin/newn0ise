// Mapped, physically wide one-way arterial lanes only. Uncertain road geometry,
// short links and two-way/roundabout traffic keep their existing path.
import {direction,laneInfo,laneWidth} from './roads.js';
export function trafficLaneCount(e){const r=e?.r;if(!r||e.ring||!direction(r)||!/^(motorway|trunk)$/.test(e.c||r.c))return 1;const info=laneInfo(r),n=info.lanes;if(info.source!=='mapped'||n<2||n>5||laneWidth(r)/n<2.75)return 1;return n;}
export function trafficLaneIndex(a,e){const n=trafficLaneCount(e);if(n<2||!a)return 0;const speed=Number.isFinite(a.speed)?a.speed:1,heavy=/^(taxi|truck|bakkie|dcab|van|courier|cashvan)$/.test(a.vc||'');
 // Left to right: ordinary and working vehicles favour the kerb, faster
 // drivers use the middle lanes, only the quickest use the passing lane.
 if(heavy)return 0; if(n===2)return speed>1.09?1:0; if(speed>1.15)return n-1; if(speed>1.025)return Math.min(n-2,1+(speed>1.10&&n>3?1:0));return 0;}
export const trafficLaneOffset=(a,e)=>{const i=trafficLaneIndex(a,e);return i?i*laneWidth(e.r)/laneInfo(e.r).lanes:0;};
// Demand is bounded independently of flat parked props and the existing draw cap.
export function trafficDemand(e,base){const n=trafficLaneCount(e);return base*(n>1?Math.min(1.38,1.05+.10*n):/^(primary|secondary|tertiary)$/.test(e.c)?1.15:1.08);}
// Near birth uses actual lane positions, not road-centre proximity. Allow a
// neighboring lane to carry traffic while retaining safe same-lane gaps.
export function trafficBirthClear(a,b){const dx=b.x-a.x,dz=b.z-a.z;if(Math.abs(dx)+Math.abs(dz)>=18)return true;const hx=Math.sin(a.yaw),hz=Math.cos(a.yaw),along=Math.abs(dx*hx+dz*hz),side=Math.abs(dx*hz-dz*hx),same=Math.abs(Math.cos(a.yaw-b.yaw))>.92;return same?side>=2.7||along>=14:Math.hypot(dx,dz)>=9;}
