// A country tile adjoining a surveyed city tile must share the city's canonical
// edge, independent of which neighbor happened to finish streaming first.
// This changes only a bounded strip of inferred country ground, not surveyed
// city terrain, OSM positions, or the national elevation source.
const smooth = x => { x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); };
export const SEAM_WIDTH=200;
const sides=[['west',-1,0],['east',1,0],['north',0,-1],['south',0,1]];
export async function canonicalNeighbors(tx,tz,tiles,read,signal) {
  const out={};
  await Promise.all(sides.map(async ([side,dx,dz])=>{
    const key=(tx+dx)+'_'+(tz+dz);
    if (!tiles?.[key]) return;
    const field=await read(key,signal);
    if (!field) { if (!signal?.aborted) throw Error('Missing canonical edge '+key); return; }
    out[side]=field;
  }));
  return out;
}
// Old height array is provided by country field(), after its usual road carve.
// Match each canonical edge exactly at grid vertices, feather its delta. For
// orthogonal neighbors subtract their common corner correction at the overlap;
// this makes both borders independent of which side was processed first.
export function stitchCountryField(values,size,neighbors,width=SEAM_WIDTH) {
  const n=Math.sqrt(values.length);
  if (!Number.isInteger(n)||n<2||!(size>0)||!Object.keys(neighbors??{}).length) return values;
  const out=new Float32Array(values),step=size/(n-1),limit=Math.min(size/2,width);
  const delta={};
  for(const [side] of sides){
    const h=neighbors[side];if(!h)continue;
    delta[side]=Array.from({length:n},(_,i)=>{
      const d=i*step;
      if(side==='west')return h.at(h.size,d)-values[i*n];
      if(side==='east')return h.at(0,d)-values[i*n+n-1];
      if(side==='north')return h.at(d,h.size)-values[i];
      return h.at(d,0)-values[(n-1)*n+i];
    });
  }
  const corner=(a,b,ia,ib)=>delta[a]&&delta[b]?(delta[a][ia]+delta[b][ib])*.5:0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*step,z=j*step,w=delta.west?1-smooth(x/limit):0,e=delta.east?1-smooth((size-x)/limit):0,
      t=delta.north?1-smooth(z/limit):0,b=delta.south?1-smooth((size-z)/limit):0;
    const change=w*(delta.west?.[j]||0)+e*(delta.east?.[j]||0)+t*(delta.north?.[i]||0)+b*(delta.south?.[i]||0)
      -w*t*corner('west','north',0,0)-w*b*corner('west','south',n-1,0)-e*t*corner('east','north',0,n-1)-e*b*corner('east','south',n-1,n-1);
    out[j*n+i]+=change;
  }
  // Country field carries a fine-relief marker outside its numeric samples.
  out.fine=values.fine;out.far=values.far;
  return out;
}

// An in-flight detailed tile is not coverage. Keep fallback ground until a
// visible detailed mesh (or the existing horizon) can actually replace it.
export function needsWildTerrain(world,key) {
  if(world.horizon?.fields.has(key))return false;
  const tile=world.tiles.get(key);
  return !(tile?.terrain && (tile.mTerrain?.userData?.u?.uFade?.value??0)>.9);
}
export function terrainReport(world,x,z) {
  const T=world.T||1000,tx=Math.floor(x/T),tz=Math.floor(z/T),key=tx+'_'+tz;
  const inspect=(k)=>{const t=world.tiles.get(k),w=world.wilds.chunks.get(k),h=t?.hf||w?.hf;
    let min=null,max=null,grade=0;
    if(h){min=Infinity;max=-Infinity;for(let j=0;j<h.n;j++)for(let i=0;i<h.n;i++){
      const v=h.h[j*h.n+i];min=Math.min(min,v);max=Math.max(max,v);
      if(i)grade=Math.max(grade,Math.abs(v-h.h[j*h.n+i-1])/h.step);
      if(j)grade=Math.max(grade,Math.abs(v-h.h[(j-1)*h.n+i])/h.step);
    }}
    const mesh=t?.terrain?.geometry||w?.terrain?.geometry;if(mesh&&!mesh.boundingBox)mesh.computeBoundingBox();
    return {key:k,state:t?.state??(w?'fallback':'missing'),source:t?.data?.country?'country':t?.data?'surveyed':w?'wild':'unloaded',min,max,grade,meshY:mesh?[mesh.boundingBox.min.y,mesh.boundingBox.max.y]:null,horizon:!!world.horizon?.fields.has(k),lod:t?.lod??w?.stride??null};};
  const tiles=[];for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)tiles.push(inspect((tx+dx)+'_'+(tz+dz)));
  return {key,position:{x,z,...world.frame.toLatLon(x,z),ground:world.heightAt(x,z)},origin:{...world.origin},region:world.regionKey,tiles};
}
