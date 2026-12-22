/* One-off viewport stills: limit the extra render/readback buffers, never the live viewport.
 * This is a conservative estimate for the still, not detected free VRAM or a device guarantee. */
const MiB=1024*1024;
export function planDetailPng({
  width,height,maxWidth,maxHeight,small=false,sampleCounts=[],transmissionSamples=4,
  transmissionScale=1
}){
  if(![width,height,maxWidth,maxHeight].every(n=>Number.isFinite(n)&&n>=1))return null;
  const long=Math.max(width,height),longLimit=small?2048:3072,budget=(small?96:256)*MiB;
  // RGBA16F + depth + RGBA8 readback texture + readback buffer + encoder canvas + PNG allowance.
  const stride=28;
  // Three's glass pass has its own color, depth, resolve and mip chain. Keep reusable
  // scene glass on, but bound that secondary buffer independently from the still.
  const glassLimit=Math.min(small?768:1280,maxWidth,maxHeight);
  const glassStride=24+12*Math.max(4,transmissionSamples||4);
  const glassAt=scale=>Math.ceil(width*scale)*Math.ceil(height*scale)*glassStride;
  const glassReserve=glassAt(glassLimit/long);
  const fit=Math.min(longLimit/long,maxWidth/width,maxHeight/height,
    Math.sqrt((budget-glassReserve)/(width*height*stride)));
  const w=Math.floor(width*fit),h=Math.floor(height*fit);
  if(!Number.isFinite(fit)||w<1||h<1||w<width||h<height||w*h<=width*height)return null;
  const glassScale=Math.min(transmissionScale,glassLimit/Math.max(w,h));
  const glassBytes=Math.ceil(w*glassScale)*Math.ceil(h*glassScale)*glassStride;
  const base=w*h*stride+glassBytes;
  const samples=[4,2].find(n=>sampleCounts.includes(n)&&base+w*h*12*n<=budget)||0;
  return {width:w,height:h,samples,transmissionScale:glassScale,estimatedBytes:base+w*h*12*samples,budget};
}

/* WebGL rows start at the bottom; swap in place to avoid a second full image. */
export function flipPngRows(bytes,width,height){
  const stride=width*4,row=new Uint8Array(stride);
  for(let y=0;y<Math.floor(height/2);y++){
    const top=y*stride,bottom=(height-1-y)*stride;
    row.set(bytes.subarray(top,top+stride));
    bytes.copyWithin(top,bottom,bottom+stride);
    bytes.set(row,bottom);
  }
  return bytes;
}
