/* Bridge between the n0ise face layer (src/hx/face.js) and a RigLogic rig (src/hx/riglogic.js).
   The n0ise AU state is reduced to four simple controls (smile, blink, browUp, jaw), written to the rig's GUI controls, evaluated, and the rig's blendshape
   output is mapped back onto the n0ise morph names. With no rig (no DNA, bad DNA, evaluation error) every call returns null and face.js keeps its own morph maths. */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* simple control -> candidate GUI control names. These are the common MetaHuman-style names; check them against your DNA's guiControlNames (docs/RIGLOGIC.md). */
export const GUI_MAP={
  smile:['CTRL_L_mouth_cornerPull','CTRL_R_mouth_cornerPull'],
  blink:['CTRL_L_eye_blink','CTRL_R_eye_blink'],
  browUp:['CTRL_L_brow_raiseOut','CTRL_R_brow_raiseOut'],
  jaw:['CTRL_C_jaw_open']
};
/* blendshape channel name pattern -> n0ise morph ({s} = left|right from the channel's L_/R_ prefix) */
export const CHANNEL_MAP=[
  [/eye_blink/i,'eye-{s}-closure',true],
  [/brow_raiseOut|brow_raise/i,'eyebrows-{s}-up',true],
  [/mouth_cornerPull/i,'mouth-corner-puller',false],
  [/jaw_open/i,'mouth-open',false]
];
const sideOf=n=>/(^|[^a-z])l_/i.test(n)?'left':/(^|[^a-z])r_/i.test(n)?'right':null;

export function simpleControlsFromAU(st,gz=null){
  const x=id=>st[id]?Math.max(st[id].L.x,st[id].R.x):0;
  return {smile:clamp(x('AU12'),0,1),blink:clamp(Math.max(x('AU43'),gz&&gz.blink||0),0,1),browUp:clamp(Math.max(x('AU2'),x('AU1')),0,1),jaw:clamp(x('AU26'),0,1)};
}
export function createRigFaceBridge(rig){
  if(!rig)return {ready:false,evaluate:()=>null,ms:0};
  const gui=[];for(const k in GUI_MAP)for(const n of GUI_MAP[k])if(rig.guiIndex[n]!==undefined)gui.push([k,rig.guiIndex[n]]);
  const chans=[];rig.blendShapeChannelNames.forEach((n,i)=>{for(const [re,m,sided] of CHANNEL_MAP)if(re.test(n)){const s=sided?sideOf(n):null;if(sided&&!s)continue;chans.push([i,sided?m.replace('{s}',s):m]);break;}});
  const bridge={ready:gui.length>0&&chans.length>0,gui:gui.length,channels:chans.length,ms:0,
    /* simple: {smile,blink,browUp,jaw}. Returns {morphName: weight} for the mapped morphs, or null (use the fallback). */
    evaluate(simple){if(!bridge.ready)return null;
      try{const g=new Float32Array(rig.counts.gui);for(const [k,i] of gui)g[i]=simple[k]||0;
        const t=performance.now();const o=rig.evaluate(g,{joints:false});bridge.ms=performance.now()-t;
        const w={};for(const [i,m] of chans)w[m]=Math.max(w[m]||0,clamp(o.blendShapes[i],0,1));return w;}
      catch(e){bridge.ready=false;bridge.error=e;return null;}}};
  return bridge;
}
