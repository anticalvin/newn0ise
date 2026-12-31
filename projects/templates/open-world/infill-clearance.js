// Final shape check for generated plots only. Keep source-mapped records and stable generated ids.
// Detailed city rail geometry arrives AFTER the infill pass; checking here also catches
// neighbouring road ribbons at tile edges, where the coarse planting mask has no cells.
import { CLASSES, carriageWidth } from './roads.js';
import { ringDistance } from './footprint-distance.js';
export { ringDistance } from './footprint-distance.js';

// All input positions are tile-local decimetres. Only ground-level lanes/tracks;
// we make no assumption about vertical clearances under mapped elevated structures.
export function generatedConflicts(data) {
  const cells=new Map(),C=400;
  const add=(r,w,kind)=>{
    for(let i=0;i+3<r.p.length;i+=2){
      const ax=r.p[i],az=r.p[i+1],bx=r.p[i+2],bz=r.p[i+3],s={ax,az,bx,bz,w,kind,source:r};
      for(let x=Math.floor((Math.min(ax,bx)-w)/C);x<=Math.floor((Math.max(ax,bx)+w)/C);x++)
        for(let z=Math.floor((Math.min(az,bz)-w)/C);z<=Math.floor((Math.max(az,bz)+w)/C);z++){
          const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);
        }
    }
  };
  for(const r of [...(data.roads||[]),...(data.near||[])]) if(CLASSES[r.c]?.car&&!r.deck&&(!r.bridge||r.bridge==='no')&&r.tunnel!=='yes'&&r.tunnel!==true) add(r,carriageWidth(r)*5+5,'road');
  // Match fillSteps' existing 9 m railway keep-clear, not only the 1.4m ballast.
  for(const r of [...(data.rails||[]),...(data.nearRails||[])]) if(!r.span&&r.tunnel!=='yes'&&r.tunnel!==true) add(r,90,'rail');
  const hits=new Map();
  for(const b of data.buildings||[]){
    if(b.hs!=='infill')continue;
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(let i=0;i<b.p.length;i+=2){x0=Math.min(x0,b.p[i]);x1=Math.max(x1,b.p[i]);z0=Math.min(z0,b.p[i+1]);z1=Math.max(z1,b.p[i+1]);}
    const seen=new Set();
    for(let x=Math.floor(x0/C);x<=Math.floor(x1/C);x++)for(let z=Math.floor(z0/C);z<=Math.floor(z1/C);z++)for(const s of cells.get(x+','+z)||[]){
      if(seen.has(s))continue;seen.add(s);
      const d=ringDistance(b.p,s.ax,s.az,s.bx,s.bz);
      if(d<s.w){if(!hits.has(b))hits.set(b,[]);hits.get(b).push({kind:s.kind,source:s.source,distance:d/10,required:s.w/10});}
    }
  }
  return hits;
}
export function clearGeneratedPlots(data) {
  const hits=generatedConflicts(data);
  return hits.size?{...data,buildings:data.buildings.filter(b=>!hits.has(b))}:data;
}
