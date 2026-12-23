// A silent, single-track VP8 WebM. Frames are encoded on demand, not from a
// wall-clock captureStream: a slow GPU spends longer rendering, not less time orbiting.
export const spinDurations=[2,4,6,8],spinRates=[12,24,30],spinSizes=[640,1280,1920];
export const spinFormats={view:null,portrait:[9,16],square:[1,1],wide:[16,9]};
export function spinPlan({width,height,edge,seconds,fps,format='view'}){
  if(!Object.hasOwn(spinFormats,format))throw Error('Unknown spin framing.');
  if(spinFormats[format])[width,height]=spinFormats[format];
  if(![width,height].every(v=>Number.isFinite(v)&&v>0)||!spinSizes.includes(edge)||!spinDurations.includes(seconds)||!spinRates.includes(fps))throw Error('Choose a valid spin size, length and frame rate.');
  const k=edge/Math.max(width,height),even=v=>Math.max(2,2*Math.round(v*k/2));
  return {width:even(width),height:even(height),seconds,fps,frames:seconds*fps};
}
export function spinPosition(p,t,i,count){
  const a=2*Math.PI*i/count,x=p[0]-t[0],z=p[2]-t[2];
  return [t[0]+x*Math.cos(a)+z*Math.sin(a),p[1],t[2]+z*Math.cos(a)-x*Math.sin(a)];
}
// Bound the complete orbit, not just the first angle. For each world-space
// corner, the largest projection onto a rotating horizontal axis is its radius
// in XZ. The vertical bound considers both top and bottom at this elevation.
export function fitSpinPose(pose,points,aspect,margin=.89){
  if(!points.length||points.some(p=>p.length!==3||p.some(v=>!Number.isFinite(v))))throw Error('Could not measure this scene. Try Current view instead.');
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);
  for(const p of points)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);}
  const t=lo.map((v,k)=>(hi[k]+v)/2),dir=pose.p.map((v,k)=>v-pose.t[k]),len=Math.hypot(...dir);
  if(!(len>.0001&&aspect>0))throw Error('Choose a camera angle before exporting.');
  const sin=dir[1]/len,cos=Math.hypot(dir[0],dir[2])/len;
  const v=margin*Math.tan(pose.fov*Math.PI/360)/pose.zoom,h=v*aspect;
  let distance=.03,bound=0;
  for(const p of points){
    const r=Math.hypot(p[0]-t[0],p[2]-t[2]),y=p[1]-t[1];
    distance=Math.max(distance,y*sin+r*Math.hypot(cos,1/h),
      y*(sin+cos/v)+r*Math.abs(cos-sin/v),
      y*(sin-cos/v)+r*Math.abs(cos+sin/v));
    bound=Math.max(bound,Math.hypot(r,y));
  }
  return {...pose,t,p:t.map((value,k)=>value+dir[k]*distance/len),
    near:Math.min(pose.near,Math.max(.001,(distance-bound)*.5)),far:Math.max(pose.far,distance+bound+1)};
}
const bytes=(...a)=>Uint8Array.from(a);
const tag=(...a)=>bytes(...a),txt=s=>new TextEncoder().encode(s);
function uint(n){const a=[];do{a.unshift(n%256);n=Math.floor(n/256);}while(n);return bytes(...a);}
function size(n){let len=1;while(n>=2**(7*len)-1)len++;const a=new Uint8Array(len);for(let i=len-1;i>=0;i--){a[i]=n%256;n=Math.floor(n/256);}a[0]|=1<<(8-len);return a;}
function element(id,...parts){const length=parts.reduce((sum,p)=>sum+(p.size??p.byteLength),0);return new Blob([id,size(length),...parts]);}
const u=(id,n)=>element(id,uint(n)),s=(id,v)=>element(id,txt(v));
export function muxSpin(plan,frames){
  if(frames.length!==plan.frames||!frames[0]?.key)throw Error('The encoder did not finish the whole turn.');
  const header=element(tag(0x1a,0x45,0xdf,0xa3),u(tag(0x42,0x86),1),u(tag(0x42,0xf7),1),u(tag(0x42,0xf2),4),u(tag(0x42,0xf3),8),s(tag(0x42,0x82),'webm'),u(tag(0x42,0x87),2),u(tag(0x42,0x85),2));
  const f=new DataView(new ArrayBuffer(8));f.setFloat64(0,plan.seconds*1000);
  const info=element(tag(0x15,0x49,0xa9,0x66),u(tag(0x2a,0xd7,0xb1),1e6),s(tag(0x4d,0x80),'n0ise'),s(tag(0x57,0x41),plan.writer||'n0ise 3D'),element(tag(0x44,0x89),f));
  const track=element(tag(0xae),u(tag(0xd7),1),u(tag(0x73,0xc5),1),u(tag(0x83),1),u(tag(0x9c),0),s(tag(0x86),'V_VP8'),u(tag(0x23,0xe3,0x83),Math.round(1e9/plan.fps)),element(tag(0xe0),u(tag(0xb0),plan.width),u(tag(0xba),plan.height)));
  const tracks=element(tag(0x16,0x54,0xae,0x6b),track),clusters=[],times=[];let blocks=[],start=0;
  const flush=()=>{if(blocks.length){clusters.push(element(tag(0x1f,0x43,0xb6,0x75),u(tag(0xe7),start),...blocks));times.push(start);blocks=[];}};
  frames.forEach(({data,key},i)=>{const ms=Math.round(1000*i/plan.fps);
    if(i&&key&&ms-start>=900){flush();start=ms;}
    const rel=ms-start;blocks.push(element(tag(0xa3),bytes(0x81,rel>>8,rel&255,key?0x80:0),data));
  });flush();
  // Cues precede the media so browser scrubbing does not need a scan from EOF.
  // Offsets are relative to Segment data; settle the variable-length integers.
  const cueTable=offset=>{const points=clusters.map((cluster,i)=>{const p=element(tag(0xbb),u(tag(0xb3),times[i]),element(tag(0xb7),u(tag(0xf7),1),u(tag(0xf1),offset)));offset+=cluster.size;return p;});return element(tag(0x1c,0x53,0xbb,0x6b),...points);};
  let cues=cueTable(0);for(let i=0;i<8;i++){const next=cueTable(info.size+tracks.size+cues.size);const settled=next.size===cues.size;cues=next;if(settled)break;}
  return new Blob([header,element(tag(0x18,0x53,0x80,0x67),info,tracks,cues,...clusters)],{type:'video/webm'});
}
// A browser without a VP8 VideoEncoder can still supply a real intra-coded VP8
// frame via native lossy WebP. Reject PNG/VP8L honestly, never relabel either.
export async function webpFrame(canvas){
  const b=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.90));
  if(!b||b.type!=='image/webp')throw Error('No VP8 video or WebP encoder here. Use Record live, or try another browser.');
  const a=new Uint8Array(await b.arrayBuffer()),v=new DataView(a.buffer),four=i=>String.fromCharCode(...a.subarray(i,i+4));
  if(a.length>=12&&four(0)==='RIFF'&&four(8)==='WEBP'){
    for(let i=12;i+8<=a.length;){const k=four(i),len=v.getUint32(i+4,true);if(i+8+len>a.length)break;if(k==='VP8 '&&len>=10)return a.subarray(i+8,i+8+len);i+=8+len+(len&1);}
  }
  throw Error('This browser cannot encode a compatible WebM spin. Record live is still available.');
}
export async function renderSpin({plan,canvas,draw,signal,onFrame=()=>{},yieldFrame=()=>new Promise(r=>setTimeout(r,0)),byteLimit=96*1024*1024}){
  const frames=new Array(plan.frames);let used=0,error=null,encoder=null;
  const check=()=>{if(signal?.aborted)throw new DOMException('Spin canceled.','AbortError');if(error)throw error;};
  const add=(i,data,key)=>{if(!Number.isInteger(i)||i<0||i>=frames.length||frames[i])throw Error('Unexpected encoded frame.');used+=data.byteLength;if(used>byteLimit)throw Error('The take exceeded its memory budget. Try a smaller size or a shorter spin.');frames[i]={key,data};};
  try{
    if(typeof VideoEncoder!=='undefined'&&typeof VideoFrame!=='undefined'){
      const config={codec:'vp8',width:plan.width,height:plan.height,framerate:plan.fps,bitrate:Math.max(900000,Math.round(plan.width*plan.height*plan.fps*.23)),latencyMode:'realtime'};
      let supported=false;try{supported=(await VideoEncoder.isConfigSupported(config)).supported;}catch(_){}
      if(supported){
        encoder=new VideoEncoder({error:e=>{error=e;},output:c=>{try{const a=new Uint8Array(c.byteLength);c.copyTo(a);add(Math.round(c.timestamp*plan.fps/1e6),a,c.type==='key');}catch(e){error=e;}}});
        encoder.configure(config);
      }
    }
    for(let i=0;i<plan.frames;i++){
      check();draw(i);check();
      if(encoder){
        const ts=Math.round(i*1e6/plan.fps),vf=new VideoFrame(canvas,{timestamp:ts,duration:Math.round((i+1)*1e6/plan.fps)-ts});
        try{encoder.encode(vf,{keyFrame:i===0||i%plan.fps===0});}finally{vf.close();}
        // Bound frames held by the encoder even on small-memory devices.
        if(encoder.encodeQueueSize>=3)await encoder.flush();
      }else add(i,await webpFrame(canvas),true);
      onFrame(i+1,plan.frames);await yieldFrame();
    }
    if(encoder)await encoder.flush();check();
    if(!Array.from(frames).every(Boolean))throw Error('A frame did not finish. No partial spin was saved.');
    return muxSpin(plan,frames);
  }finally{if(encoder&&encoder.state!=='closed')encoder.close();frames.length=0;}
}
