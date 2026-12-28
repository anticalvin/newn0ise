// Bounded authoring comparison, independent of scene selection/undo/export.
// The underlying semantic and camera algorithms are shared with the CLI.
import {modelDiff,renderModelComparisonPixels} from './model-diff-core.js';
export const COMPARE_LIMITS=Object.freeze({parts:1500,triangles:500_000,vertices:1_500_000,macroTrianglesPerSide:50_000,cell:384,page:24});
export const COMPARE_VIEWS=['hero','front','back','right','left','top','bottom'];
export const COMPARE_MODES=['lit','clay','parts','normal','wire','albedo','roughness','metallic','uv'];

export function comparisonBudget(result){
  if(!result?.ok||!Array.isArray(result.parts))return {ok:false,reason:'Build a valid model first.'};
  const parts=result.parts.length,triangles=result.parts.reduce((s,p)=>s+p.mesh.idx.length/3,0);
  // Local and world mesh copies may both exist for assembly instances.
  const meshes=new Set();for(const p of result.parts){meshes.add(p.mesh);if(p.local)meshes.add(p.local);}
  const vertices=[...meshes].reduce((s,m)=>s+m.pos.length/3,0);
  const ok=parts<=COMPARE_LIMITS.parts&&triangles<=COMPARE_LIMITS.triangles&&vertices<=COMPARE_LIMITS.vertices;
  return {ok,parts,triangles,vertices,...(!ok?{reason:'This model is above the local comparison budget. Use n0 model diff --details for larger native recipes.'}:{})};
}

export function pinComparison(result,label='Model'){
  const budget=comparisonBudget(result);
  if(!budget.ok||!budget.parts)throw Error(budget.reason||'Pin a nonempty successful recipe.');
  // Preserve mesh identity between local instances within this detached snapshot;
  // never retain mutable preview geometry, material references or source edits.
  const copy=structuredClone({parts:result.parts,materials:result.materials,unit:result.unit||'m'});
  return {label:String(label||'Model').slice(0,80),budget,result:{ok:true,...copy}};
}

export function compareRecipes(pin,current){
  if(!pin)throw Error('Pin a baseline first.');
  const budget=comparisonBudget(current);
  if(!budget.ok)throw Error(budget.reason);
  return modelDiff(pin.result,current);
}

export function compareChangedPart(pin,current,name,{view='hero',mode='lit'}={}){
  if(!pin||!comparisonBudget(current).ok)throw Error('Compare two valid recipes first.');
  if(!COMPARE_VIEWS.includes(view)||!COMPARE_MODES.includes(mode))throw Error('Choose a supported matched angle and channel.');
  const pick=r=>({...r,parts:r.parts.filter(p=>p.name===name)});
  const before=pick(pin.result),after=pick(current),count=r=>r.parts.reduce((n,p)=>n+p.mesh.idx.length/3,0);
  if(!before.parts.length&&!after.parts.length)throw Error('That exact part is absent from both recipes.');
  if([before,after].some(r=>count(r)>COMPARE_LIMITS.macroTrianglesPerSide))throw Error('This part is too detailed for the local matched image budget. Use n0 model diff --out for a full-resolution comparison.');
  const cell=COMPARE_LIMITS.cell;
  return renderModelComparisonPixels(before,after,{view,views:[view],mode,width:cell*3,height:cell+36,aa:1,floor:false});
}

export function comparisonCell(sheet,side){
  const column=['before','after','difference'].indexOf(side);
  if(column<0)throw Error('Unknown comparison side.');
  const {width,height,cellWidth:w,cellHeight:h,rows}=sheet.meta;
  if(rows.length!==1||sheet.pixels.length!==width*height*3)throw Error('Expected one matched comparison row.');
  const rgba=new Uint8ClampedArray(w*h*4),offset=height-h;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=((y+offset)*width+column*w+x)*3,b=(y*w+x)*4;
    rgba[b]=sheet.pixels[a];rgba[b+1]=sheet.pixels[a+1];rgba[b+2]=sheet.pixels[a+2];rgba[b+3]=255;
  }
  return {rgba,width:w,height:h};
}
