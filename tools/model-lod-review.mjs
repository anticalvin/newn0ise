// Read-only audit of the existing per-part toGLB LOD decimation path.
// It reports measured results (not promised budgets or a topology certificate).
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { analyze, bbox, triCount, vtx, sub, cross, len, dist } from '../src/model/geom.js';
import { decimate } from '../src/model/solids.js';
import { UNIT_M, renderGeometry } from '../src/model/export.js';
import { buildBVH, closestDist, rayFirst } from '../src/model/bvh.js';
import { text } from '../src/model/photo.js';
import { encodePNG } from '../src/model/png.js';
import { renderModelComparison } from './model-diff.mjs';

export const LOD_REVIEW_LIMITS = Object.freeze({levels:4,sourceTriangles:600000,parts:256,samplesMin:32,samplesMax:2048,maskMin:16,maskMax:128,projectedCellPairs:5_000_000,visualParts:12});
const f=n=>Number.isFinite(n)?+n.toPrecision(8):null, vec=a=>a.map(f);
const matches=(list,n)=>list?.some(x=>n===x||n.startsWith(x+'.'));
const exportedName=n=>n.replace(/\W+/g,'_');
const setEq=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));

function materialsOf(mesh,scale,materials) {
  const n=mesh.pos.length/3, table=new Map(),seams=new Map(),multi=new Set(mesh.mat).size>1,edges=multi?new Map():null;
  for(let t=0;t<triCount(mesh);t++){
    const is=[mesh.idx[3*t],mesh.idx[3*t+1],mesh.idx[3*t+2]],id=mesh.mat[t],
      a=vtx(mesh,is[0]),b=vtx(mesh,is[1]),c=vtx(mesh,is[2]),
      area=len(cross(sub(b,a),sub(c,a)))*.5*scale*scale;
    const row=table.get(id)||{id,name:materials[id]?.name??'material_'+id,triangles:0,area_m2:0};
    row.triangles++; row.area_m2+=area; table.set(id,row);
    if(edges)for(let k=0;k<3;k++){
      const u=Math.min(is[k],is[(k+1)%3]),v=Math.max(is[k],is[(k+1)%3]),key=u*n+v,e=edges.get(key);
      if(e){if(e.id!==id){e.ids??=new Set([e.id]);e.ids.add(id);}}
      else edges.set(key,{id,u,v});
    }
  }
  if(edges)for(const e of edges.values())if(e.ids?.size>1){
    const ids=[...e.ids].sort((a,b)=>a-b),key=ids.join(','),s=seams.get(key)||{ids,materials:ids.map(i=>materials[i]?.name??'material_'+i),edges:0,length_m:0};
    s.edges++;s.length_m+=dist(vtx(mesh,e.u),vtx(mesh,e.v))*scale;seams.set(key,s);
  }
  const rows=[...table.values()].sort((a,b)=>a.id-b.id),seamRows=[...seams.values()].sort((a,b)=>a.ids.join(',').localeCompare(b.ids.join(',')));
  const totalArea=rows.reduce((s,r)=>s+r.area_m2,0);
  return {slots:rows.map(r=>({...r,area_m2:f(r.area_m2),areaFraction:f(totalArea?r.area_m2/totalArea:0)})),
    seams:seamRows.map(r=>({...r,length_m:f(r.length_m)})),seamLength_m:f(seamRows.reduce((s,r)=>s+r.length_m,0)),area_m2:f(totalArea)};
}

function topology(mesh) {
  const a=analyze(mesh);
  return {triangles:a.triangles,vertices:a.vertices,components:a.components,watertight:a.watertight,genus:a.watertight?a.genus:null,boundaryEdges:a.boundaryEdges,nonManifoldEdges:a.nonManifoldEdges,inverted:a.inverted};
}
function surfaceSamples(mesh,limit) {
  const out=[],nv=mesh.pos.length/3,nt=triCount(mesh),n1=Math.min(nv,Math.floor(limit/2)),n2=Math.min(nt,limit-n1);
  // Deterministic evenly spaced ordered vertices plus face centroids. This is a
  // sample, not a bound on the continuous Hausdorff distance or hidden features.
  for(let i=0;i<n1;i++)out.push(vtx(mesh,Math.floor((i+.5)*nv/n1)));
  for(let i=0;i<n2;i++){
    const t=Math.floor((i+.5)*nt/n2),v=[0,1,2].map(k=>vtx(mesh,mesh.idx[3*t+k]));
    out.push(v[0].map((p,k)=>(p+v[1][k]+v[2][k])/3));
  }
  return out;
}
function deviations(points,target,scale) {
  if(!points.length)return {samples:0,max_m:null,p95_m:null,mean_m:null,worstPoint:null};
  let max=-1,at=null,sum=0;const d=points.map(p=>{const x=closestDist(target,p)*scale;if(x>max){max=x;at=p;}sum+=x;return x;}).sort((a,b)=>a-b);
  return {samples:points.length,max_m:f(max),p95_m:f(d[Math.ceil(d.length*.95)-1]),mean_m:f(sum/d.length),worstPoint_m:vec(at.map(v=>v*scale))};
}
const planes=[[2,1],[0,2],[0,1]];
export function compareProjection(A,B,axis,resolution,scale=1) {
  const a=bbox(A.m),b=bbox(B.m),mn=a.min.map((v,k)=>Math.min(v,b.min[k])),mx=a.max.map((v,k)=>Math.max(v,b.max[k])),
    [u,v]=planes[axis],du=mx[u]-mn[u],dv=mx[v]-mn[v],dim=Math.max(du,dv);
  if(!(du>1e-10&&dv>1e-10))return {axis:'xyz'[axis],skipped:'degenerate projected extent'};
  const width=Math.max(1,Math.ceil(resolution*du/dim)),height=Math.max(1,Math.ceil(resolution*dv/dim)),
    before=new Uint8Array(width*height),after=new Uint8Array(width*height),direction=[0,0,0],o=[0,0,0],
    pad=Math.max(1e-8,(mx[axis]-mn[axis])*1e-5,dim*1e-7);
  direction[axis]=-1;o[axis]=mx[axis]+pad;
  let occupiedBefore=0,occupiedAfter=0,union=0,lost=0,added=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    o[u]=mn[u]+(x+.5)*du/width;o[v]=mx[v]-(y+.5)*dv/height;
    const i=y*width+x,h0=rayFirst(A,o,direction)?1:0,h1=rayFirst(B,o,direction)?1:0;
    before[i]=h0;after[i]=h1;occupiedBefore+=h0;occupiedAfter+=h1;union+=h0||h1;
    lost+=h0&&!h1?1:0;added+=h1&&!h0?1:0;
  }
  return {axis:'xyz'[axis],width,height,cell_m:vec([du/width*scale,dv/height*scale]),occupiedBefore,occupiedAfter,added,lost,union,
    changedFraction:f(union?(added+lost)/union:0),coverageChange:f((occupiedAfter-occupiedBefore)/(width*height)),
    // Maps are private image-generation data, never embedded in JSON.
    before,after};
}
function projectionReport(p) {const {before,after,...r}=p;return r;}
function geometryCosts(mesh,result,center) {
  const g=renderGeometry(mesh,38,{materials:result.materials,unit:result.unit,atlasCenter:center});
  return {exportVertexReferences:g.positions.length/3,materialPrimitives:g.groups.length};
}
function sanitizeResult(result,parts) {
  // LOD nodes are flattened world meshes in toGLB, not the original local
  // tree (and no stale local transform belongs to a decimated mesh).
  return {...result,hasGroups:false,tree:undefined,parts:parts.map(p=>({name:p.name,mesh:p.mesh,bbox:bbox(p.mesh)}))};
}
const topologyKeys=['components','watertight','genus','boundaryEdges','nonManifoldEdges','inverted'];
function levelStats(rows) {
  return {triangles:rows.reduce((n,r)=>n+r.actualTriangles,0),requestedTriangles:rows.reduce((n,r)=>n+r.requestedTriangles,0),
    exportVertexReferences:rows.reduce((n,r)=>n+r.after.exportVertexReferences,0),materialPrimitives:rows.reduce((n,r)=>n+r.after.materialPrimitives,0),
    reducedParts:rows.filter(r=>r.actualTriangles<r.before.triangles).length,
    missedTargets:rows.filter(r=>r.actualTriangles>r.requestedTriangles).length,
    topologyChanges:rows.filter(r=>r.topologyChanged).length,
    lostMaterialParts:rows.filter(r=>r.materials.lost.length).length,
    changedSeamParts:rows.filter(r=>r.materials.lostSeamPairs.length||r.materials.addedSeamPairs.length||Math.abs(r.materials.seamLengthChangeFraction??0)>.03).length,
    changedMaterialAreaParts:rows.filter(r=>r.materials.maxAreaFractionDelta>.03).length,
    normalPolicyLosses:rows.filter(r=>r.normalPolicyLost).length,
    projectionChangedParts:rows.filter(r=>r.projections.some(p=>(p.changedFraction??0)>.01)).length};
}
export function lodReview(result,o={}) {
  const L=LOD_REVIEW_LIMITS,lods=o.lods??[.5,.2],samples=o.samples??256,maskSize=o.maskSize??48,limit=o.limit??6,
    budget=o.budget??null,threshold=o.deviation??null,
    parts=result.parts.filter(p=>(!o.only?.length||matches(o.only,p.name))&&!matches(o.hide,p.name)),
    total=parts.reduce((n,p)=>n+triCount(p.mesh),0),scale=UNIT_M[result.unit]||1;
  if(!Array.isArray(lods)||!lods.length||lods.length>L.levels||lods.some((v,i)=>!Number.isFinite(v)||v<=0||v>=1||(i&&v>=lods[i-1])))throw new Error('LOD review takes 1–4 distinct descending shares between 0 and 1, like 0.5,0.2.');
  if(!Number.isInteger(samples)||samples<L.samplesMin||samples>L.samplesMax)throw new Error('LOD review samples must be 32–2048 per direction per part.');
  if(!Number.isInteger(maskSize)||maskSize<L.maskMin||maskSize>L.maskMax)throw new Error('LOD review mask size must be 16–128.');
  if(!Number.isInteger(limit)||limit<1||limit>L.visualParts)throw new Error('LOD review limit must be 1–12 visual parts per level.');
  if(budget!==null&&(!Number.isInteger(budget)||budget<1||budget>L.sourceTriangles))throw new Error('LOD review budget must be a positive integer triangle count up to 600000.');
  if(threshold!==null&&(!Number.isFinite(threshold)||threshold<=0))throw new Error('LOD review deviation threshold must be positive metres.');
  if(!parts.length)throw new Error('No part matches the LOD review selection.');
  if(parts.length>L.parts||total>L.sourceTriangles)throw new Error('LOD review is bounded to 256 parts and 600000 source triangles. Select a subassembly.');
  if(parts.length*lods.length*3*maskSize*maskSize>L.projectedCellPairs)throw new Error('Projection work limit exceeded. Select fewer parts, lower the mask size, or review fewer levels.');
  if(new Set(parts.map(p=>p.name)).size!==parts.length)throw new Error('LOD review requires unique part names.');
  const base=parts.map(p=>{
    const m=p.mesh,b=bbox(m),a=topology(m),sample=surfaceSamples(m,samples),materials=materialsOf(m,scale,result.materials);
    return {name:p.name,part:p,mesh:m,bbox:b,bvh:buildBVH(m),sample,topology:a,materials,cost:geometryCosts(p.local||m,result),normalPolicy:m.normalPolicy??null};
  });
  const names=new Map();for(const p of parts){const n=exportedName(p.name);(names.get(n)||names.set(n,[]).get(n)).push(p.name);}
  const sanitizedNameCollisions=[...names].filter(x=>x[1].length>1).map(([baseName,sourceNames])=>({baseName,sourceNames}));
  const baseResult=sanitizeResult(result,parts),levels=[],visualLevels=[];
  for(const [li,share] of lods.entries()){
    const rows=[],candidateParts=[],visual=[];
    for(const b of base){
      // Exact same call as existing toGLB. Keep every source part, independently.
      const requested=Math.max(8,Math.round(b.topology.triangles*share)),m=decimate(b.mesh,requested),a=topology(m),bounds=bbox(m),B=buildBVH(m),
        mats=materialsOf(m,scale,result.materials),projection=[0,1,2].map(k=>compareProjection(b.bvh,B,k,maskSize,scale)),
        deviation={beforeToAfter:deviations(b.sample,B,scale),afterToBefore:deviations(surfaceSamples(m,samples),b.bvh,scale)},
        maxDeviation=Math.max(deviation.beforeToAfter.max_m??0,deviation.afterToBefore.max_m??0),
        lost=b.materials.slots.filter(s=>!mats.slots.some(r=>r.id===s.id)),added=mats.slots.filter(s=>!b.materials.slots.some(r=>r.id===s.id)),
        lostSeamPairs=b.materials.seams.filter(s=>!mats.seams.some(r=>setEq(s.ids,r.ids))),addedSeamPairs=mats.seams.filter(s=>!b.materials.seams.some(r=>setEq(s.ids,r.ids))),
        maxAreaFractionDelta=Math.max(0,...[...new Set([...mats.slots.map(x=>x.id),...b.materials.slots.map(x=>x.id)])].map(id=>Math.abs((mats.slots.find(x=>x.id===id)?.areaFraction??0)-(b.materials.slots.find(x=>x.id===id)?.areaFraction??0)))),
        seamLengthChangeFraction=b.materials.seamLength_m?(mats.seamLength_m-b.materials.seamLength_m)/b.materials.seamLength_m:null,
        topologyChanged=topologyKeys.some(k=>a[k]!==b.topology[k]),
        normalPolicyLost=!!b.normalPolicy&&!m.normalPolicy,
        projectionMax=Math.max(...projection.map(p=>p.changedFraction??0)),
        after={...a,...geometryCosts(m,result,b.bbox.center)},
        before={...b.topology,...b.cost},risk=[];
      if(a.triangles>requested)risk.push('TARGET_MISSED');
      if(topologyChanged)risk.push('TOPOLOGY_CHANGED');
      if(lost.length||added.length)risk.push('MATERIAL_SLOT_CHANGED');
      if(lostSeamPairs.length||addedSeamPairs.length||Math.abs(seamLengthChangeFraction??0)>.03)risk.push('MATERIAL_SEAM_DRIFT');
      if(maxAreaFractionDelta>.03)risk.push('MATERIAL_AREA_DRIFT');
      if(normalPolicyLost)risk.push('NORMAL_POLICY_LOST');
      if(projectionMax>.01)risk.push('PROJECTED_COVERAGE_DRIFT');
      if(threshold!==null&&maxDeviation>threshold)risk.push('SAMPLED_DEVIATION_EXCEEDED');
      if(!m.idx.length)risk.push('EMPTY_PART');
      const row={name:b.name,exportedNode:exportedName(b.name)+'_LOD'+(li+1),before,after,
        requestedTriangles:requested,actualTriangles:a.triangles,actualShare:f(a.triangles/Math.max(1,b.topology.triangles)),
        topologyChanged,normalPolicyLost,materials:{before:b.materials,after:mats,lost,added,lostSeamPairs,addedSeamPairs,maxAreaFractionDelta:f(maxAreaFractionDelta),seamLengthChangeFraction:f(seamLengthChangeFraction??NaN)},
        bounds_m:{before:{min:vec(b.bbox.min.map(x=>x*scale)),max:vec(b.bbox.max.map(x=>x*scale))},after:{min:vec(bounds.min.map(x=>x*scale)),max:vec(bounds.max.map(x=>x*scale))},
          maxBoundaryShift_m:f(Math.max(...[...b.bbox.min.map((x,k)=>Math.abs(x-bounds.min[k])*scale),...b.bbox.max.map((x,k)=>Math.abs(x-bounds.max[k])*scale)]))},
        deviation,maxSampledDeviation_m:f(maxDeviation),projections:projection.map(projectionReport),risks:risk};
      rows.push(row);candidateParts.push({name:b.name,mesh:m});
      // Rank evidence by actual changed grid-cell count, not percentage on
      // a one-cell-thick silhouette. Specific parts can be isolated with --only.
      if(o.visual){visual.push({row,projections:projection,mesh:m});visual.sort((x,y)=>Math.max(...y.row.projections.map(p=>(p.added??0)+(p.lost??0)))-Math.max(...x.row.projections.map(p=>(p.added??0)+(p.lost??0)))||y.row.maxSampledDeviation_m-x.row.maxSampledDeviation_m||y.row.before.triangles-x.row.before.triangles);if(visual.length>limit)visual.pop();}
    }
    const stats=levelStats(rows);levels.push({level:li+1,requestedShare:share,actualShare:f(stats.triangles/total),...stats,budgetPass:budget===null?null:stats.triangles<=budget,parts:rows});
    if(o.visual)visualLevels.push({result:sanitizeResult(result,candidateParts),top:visual});
  }
  const report={schema:'n0ise.model-lod-review.v1',unit:result.unit||'m',source:{parts:parts.length,triangles:total,exportVertexReferences:base.reduce((n,p)=>n+p.cost.exportVertexReferences,0),materialPrimitives:base.reduce((n,p)=>n+p.cost.materialPrimitives,0)},settings:{lods,samplesPerDirection:samples,maxMaskAxis:maskSize,budgetTriangles:budget,maxSampledDeviation_m:threshold},
    scope:'Named flattened LOD mesh references, not unique GPU buffers or measured frame rate.',
    levels,sanitizedNameCollisions,totalTriangleReferencesIfAllLevelsVisible:total+levels.reduce((n,l)=>n+l.triangles,0),
    notes:['Existing --lods emits additional visible roots; a generic glTF viewer may show every level together. This is not automatic LOD switching.','Candidate triangles use the current exact decimate call per flattened named part. Mesh counts in this audit intentionally do not change the native source.','Projected coverage is a finite axis-grid sample, not an occlusion/continuous-hole proof; added cells can be filled voids or expanded edges.','Surface distances are bounded deterministic vertex/centroid samples, not a maximum-distance certificate. Material seams and geometry topology can still hide local defects.','Render-vertex references use legacy textured GLB geometry conversion with default normals/policy; repeated source mesh instances may share actual GLB buffers.']};
  return {report,baseResult,visualLevels};
}

function projectionSheet(data,out) {
  const all=data.projections.filter(p=>p.before),principal=all.reduce((a,b)=>b.width*b.height>a.width*a.height?b:a),rows=all.filter(p=>p===principal||p.added||p.lost),scale=Math.max(1,Math.floor(384/Math.max(...rows.map(p=>Math.max(p.width,p.height))))),
    cw=416,rh=450,W=cw*3,H=Math.max(1,rows.length)*rh,rgb=new Uint8Array(W*H*3).fill(21),
    put=(x,y,c)=>rgb.set(c,(y*W+x)*3);
  for(const [i,p] of rows.entries()){
    const labels=['SOURCE +'+p.axis.toUpperCase(),'LOD COVERAGE','DIFF: RED LOST / CYAN ADDED'],y0=i*rh;
    labels.forEach((s,k)=>text(rgb,W,H,s,k*cw+12,y0+20,11,[231,230,227]));
    const left=(k)=>k*cw+Math.floor((cw-p.width*scale)/2),top=y0+32+Math.floor((384-p.height*scale)/2);
    for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
      const j=y*p.width+x,a=p.before[j],b=p.after[j],cols=[a?[195,204,211]:[45,49,55],b?[195,204,211]:[45,49,55],
        a&&!b?[247,78,67]:b&&!a?[61,217,225]:a?[124,135,142]:[45,49,55]];
      for(let k=0;k<3;k++)for(let yy=0;yy<scale;yy++)for(let xx=0;xx<scale;xx++)put(left(k)+x*scale+xx,top+y*scale+yy,cols[k]);
    }
    text(rgb,W,H,'LOST '+p.lost+' / ADDED '+p.added+'  |  '+(100*p.changedFraction).toFixed(2)+'% OF UNION',2*cw+12,y0+440,10,[239,180,130]);
  }
  fs.writeFileSync(out,encodePNG(rgb,W,H,deflateSync));
}
export function writeLODReview(result,opts,out) {
  if(fs.existsSync(out))throw new Error('LOD review output folder already exists; choose a new folder.');
  const audit=lodReview(result,{...opts,visual:true}),report=audit.report;
  fs.mkdirSync(out,{recursive:true});
  for(const [i,level] of audit.visualLevels.entries()){
    const l=report.levels[i],prefix='lod'+(i+1);
    const file=prefix+'-comparison.png';
    const comparison=renderModelComparison(audit.baseResult,level.result,path.join(out,file),{views:opts.views||['hero'],width:1500,height:398*(opts.views?.length||1),aa:1,floor:false});
    l.comparison={...comparison,file};
    l.projectionFiles=[];
    for(const [j,top] of level.top.entries()){
      if(!top.projections.some(p=>p.before))continue;
      const file=prefix+'-'+String(j+1).padStart(2,'0')+'-'+exportedName(top.row.name).slice(0,80)+'-projection.png';
      projectionSheet(top,path.join(out,file));l.projectionFiles.push({part:top.row.name,file,note:'Principal projection and every changed axis; all axes remain in report.'});
    }
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  return report;
}
