// Cross-tile land use from real OSM polygons, not generated buildings or pads.
// The existing imported polygons are indexed by centroid alone. This small
// mapped sidecar restores the actual region-space geometry until full reimport.
import cape from '../../../data/world/za/capetown/port-areas.json' with {type:'json'};
const all=cape.areas.map(a=>{let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for(let i=0;i<a.p.length;i+=2){x0=Math.min(x0,a.p[i]);x1=Math.max(x1,a.p[i]);z0=Math.min(z0,a.p[i+1]);z1=Math.max(z1,a.p[i+1]);}return {a,x0,z0,x1,z1};});
export function mappedPortAreas(data,region){if(region!=='capetown'||data.country)return data;const T=(data.size||1000)*10,ox=data.tx*T,oz=data.tz*T;const here=all.filter(r=>r.x0<ox+T&&r.x1>ox&&r.z0<oz+T&&r.z1>oz);if(!here.length)return data;
 const areas=[...(data.areas||[])];for(const {a} of here){const i=areas.findIndex(b=>b.id===a.id);if(i>=0&&areas[i].k===a.k)continue;const q={...a,p:a.p.map((v,i)=>v-(i%2?oz:ox))};if(i<0)areas.push(q);else areas[i]=q;}return {...data,areas};}
