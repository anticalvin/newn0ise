/* RigLogic evaluator, ported to JS from the published algorithm in EpicGames/OpenRigLogic (MIT, Copyright (c) 2026 Epic Games, Inc.; see licenses/openriglogic/LICENSE).
   This is a clean-room-style port of the *maths* (read from src/riglogic/{conditionaltable,psdnet,blendshapes,animatedmaps,joints} and docs/design), not a build of the C++.
   Pipeline per frame:  GUI controls --conditional table--> raw controls --PSD products--> psd controls
                        input = [raw..., psd...]  -->  blendshape weights (passthrough) | animated maps (conditional table) | joint deltas (block matrices)
   Input: a DNA already decoded to the JSON shape below. Binary .dna files are NOT read here (see docs/RIGLOGIC.md). No MetaHuman data ships with n0ise. */

const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const num=(a)=>Float32Array.from(a||[]);
const idx=(a)=>Uint16Array.from(a||[]);

/* ConditionalTable::calculateForward. Rows of one (input,output) pair are consecutive intervals; the first interval that contains the input wins (the
   rest of that pair is skipped via intervalsRemaining), results are summed per output and clamped to 0..1. */
export function buildConditionalTable(t,inputCount,outputCount){
  const inI=idx(t.inputIndices),outI=idx(t.outputIndices),from=num(t.fromValues),to=num(t.toValues),slope=num(t.slopeValues),cut=num(t.cutValues);
  const n=Math.min(inI.length,outI.length,from.length,to.length,slope.length,cut.length);
  const skip=new Uint16Array(n);
  for(let i=0;i<n;){let c=1;const a=inI[i],b=outI[i];for(let j=i+1;j<n&&inI[j]===a&&outI[j]===b;j++)skip[j]=c++;
    for(let lo=i,hi=i+c-1;lo<hi;lo++,hi--){const x=skip[lo];skip[lo]=skip[hi];skip[hi]=x;}i+=c;}
  return {n,inI,outI,from,to,slope,cut,skip,inputCount,outputCount,
    forward(inp,out,rows=n){out.fill(0);const r=Math.min(rows,n);
      for(let row=0;row<r;row++){const v=inp[inI[row]];if(from[row]<=v&&v<=to[row]){out[outI[row]]+=slope[row]*v+cut[row];row+=skip[row];}}
      for(let i=0;i<out.length;i++)out[i]=clamp(out[i],0,1);}};
}

export function validateDna(d){
  const e=[];if(!d||typeof d!=='object')return ['not an object'];
  const def=d.definition,bh=d.behavior;if(!def)e.push('missing definition');if(!bh)e.push('missing behavior');if(e.length)return e;
  for(const k of ['guiControlNames','rawControlNames','jointNames','blendShapeChannelNames','animatedMapNames'])if(!Array.isArray(def[k]))e.push('definition.'+k+' must be an array');
  if(!bh.controls||!bh.controls.conditionals)e.push('behavior.controls.conditionals missing');
  if(e.length)return e;
  const G=def.guiControlNames.length,R=def.rawControlNames.length,P=bh.controls.psdCount|0;
  const c=bh.controls.conditionals;
  if(Math.max(-1,...(c.inputIndices||[]))>=G)e.push('gui->raw conditional reads a GUI control out of range');
  if(Math.max(-1,...(c.outputIndices||[]))>=R)e.push('gui->raw conditional writes a raw control out of range');
  const total=R+P,ps=bh.controls.psds||{};
  for(const i of ps.rows||[])if(i<R||i>=total)e.push('psd row '+i+' out of range');
  for(const i of ps.columns||[])if(i>=total)e.push('psd column '+i+' out of range');
  const bs=bh.blendShapeChannels;if(bs){for(const i of bs.inputIndices||[])if(i>=total)e.push('blendshape input out of range');for(const i of bs.outputIndices||[])if(i>=def.blendShapeChannelNames.length)e.push('blendshape output out of range');}
  const am=bh.animatedMaps;if(am&&am.conditionals){for(const i of am.conditionals.inputIndices||[])if(i>=total)e.push('animated map input out of range');for(const i of am.conditionals.outputIndices||[])if(i>=def.animatedMapNames.length)e.push('animated map output out of range');}
  const J=def.jointNames.length;
  for(const g of (bh.joints&&bh.joints.jointGroups)||[]){const rows=g.outputIndices.length,cols=g.inputIndices.length;
    if((g.values||[]).length!==rows*cols)e.push('joint group values length != rows*cols');
    for(const i of g.inputIndices)if(i>=total)e.push('joint group input out of range');
    for(const i of g.outputIndices)if(i>=J*9)e.push('joint group output out of range');}
  return e;
}

/* Build a rig. Throws on a malformed DNA (callers fall back to morphs). */
export function createRigLogic(dna){
  const errs=validateDna(dna);if(errs.length)throw new Error('Invalid DNA: '+errs.slice(0,3).join('; '));
  const def=dna.definition,bh=dna.behavior;
  const G=def.guiControlNames.length,R=def.rawControlNames.length,P=bh.controls.psdCount|0,total=R+P;
  const g2r=buildConditionalTable(bh.controls.conditionals,G,R);
  /* PSDNetFactory: one PSD = weight(product of the entry weights) * product of its clamped input controls, capped at 1 */
  const ps=bh.controls.psds||{},rows=ps.rows||[],cols=ps.columns||[],vals=ps.values||[],m=Math.min(rows.length,cols.length,vals.length);
  const psds=[];for(let i=0;i<P;i++)psds.push({w:1,ins:[],seen:false});
  for(let i=0;i<m;i++){const p=psds[rows[i]-R];if(!p)continue;p.seen=true;p.ins.push(cols[i]);p.w*=vals[i];}
  const psdList=psds.map((p,i)=>({out:R+i,w:p.w,ins:Uint16Array.from(p.ins)})).filter((_,i)=>psds[i].seen);
  const bs=bh.blendShapeChannels||{inputIndices:[],outputIndices:[]};
  const bsIn=idx(bs.inputIndices),bsOut=idx(bs.outputIndices);
  const am=bh.animatedMaps&&bh.animatedMaps.conditionals?buildConditionalTable(bh.animatedMaps.conditionals,total,def.animatedMapNames.length):null;
  const groups=((bh.joints&&bh.joints.jointGroups)||[]).map(g=>({inI:idx(g.inputIndices),outI:idx(g.outputIndices),vals:num(g.values),cols:g.inputIndices.length}));
  const input=new Float32Array(total),clampBuf=new Float32Array(total);
  const out={blendShapes:new Float32Array(def.blendShapeChannelNames.length),animatedMaps:new Float32Array(def.animatedMapNames.length),jointDeltas:new Float32Array(def.jointNames.length*9)};
  const guiIndex=Object.fromEntries(def.guiControlNames.map((n,i)=>[n,i]));
  const bsIndex=Object.fromEntries(def.blendShapeChannelNames.map((n,i)=>[n,i]));
  const api={guiControlNames:def.guiControlNames,blendShapeChannelNames:def.blendShapeChannelNames,animatedMapNames:def.animatedMapNames,jointNames:def.jointNames,guiIndex,bsIndex,
    counts:{gui:G,raw:R,psd:P,blendShapes:out.blendShapes.length,animatedMaps:out.animatedMaps.length,joints:def.jointNames.length,jointGroups:groups.length},
    /* gui: object {controlName: value} or an array/Float32Array in guiControlNames order. Returns {blendShapes, animatedMaps, jointDeltas} (reused buffers, valid until the next call). */
    evaluate(gui,{joints=true}={}){
      const g=new Float32Array(G);
      if(Array.isArray(gui)||gui instanceof Float32Array)g.set(gui.slice(0,G));else for(const k in gui){const i=guiIndex[k];if(i!==undefined)g[i]=+gui[k]||0;}
      input.fill(0);const raw=input.subarray(0,R);g2r.forward(g,raw);
      for(let i=0;i<R;i++)clampBuf[i]=clamp(input[i],0,1);
      for(const p of psdList){let v=p.w;for(let k=0;k<p.ins.length;k++){const c=p.ins[k];v*=c<R?clampBuf[c]:clamp(input[c],0,1);}input[p.out]=Math.min(1,v);}
      out.blendShapes.fill(0);for(let i=0;i<bsIn.length;i++)out.blendShapes[bsOut[i]]=input[bsIn[i]];
      if(am)am.forward(input,out.animatedMaps);
      if(joints){out.jointDeltas.fill(0);
        for(const gr of groups){const C=gr.cols;for(let r=0;r<gr.outI.length;r++){let s=0;const o=r*C;for(let c=0;c<C;c++)s+=gr.vals[o+c]*input[gr.inI[c]];out.jointDeltas[gr.outI[r]]+=s;}}}
      return out;},
    /* the raw/psd input buffer of the last evaluate(), for tests */
    get inputs(){return input;}};
  return api;
}

/* DNA JSON as written by DNA's JSONStreamWriter uses the same field labels as the C++ serializer (definition/behavior ... see src/dna/DNA.h).
   Accept the bare object or one wrapped as {dna:{...}}; reject anything else with a readable message. */
export function parseDnaJson(text){
  let o;try{o=typeof text==='string'?JSON.parse(text):text;}catch(e){throw new Error('DNA JSON did not parse: '+e.message);}
  if(o&&o.dna)o=o.dna;
  const errs=validateDna(o);if(errs.length)throw new Error('Unsupported DNA JSON: '+errs[0]);
  return o;
}

/* Load from a URL; resolves null (never throws) if the file is absent or invalid, so callers keep the morph fallback. */
export async function loadRigLogic(url,{fetchFn=globalThis.fetch,onError}={}){
  try{const r=await fetchFn(url);if(!r.ok)throw new Error('HTTP '+r.status);return createRigLogic(parseDnaJson(await r.text()));}
  catch(e){onError&&onError(e);return null;}
}
