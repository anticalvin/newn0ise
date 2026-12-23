// The data channels sampled by Three's Standard/Physical shader. Inspect the
// actual effective inputs, rather than displaying the packed source as RGB.
export function scalarMapPreview(bytes,channel,factor=1){
  const gain=Number.isFinite(factor)?Math.max(0,factor):1;
  for(let i=0;i<bytes.length;i+=4){
    const v=Math.round(Math.min(255,bytes[i+channel]*gain));
    bytes[i]=bytes[i+1]=bytes[i+2]=v;bytes[i+3]=255;
  }
  return bytes;
}
export function reliefInput(material){
  if(material.normalMap)return {texture:material.normalMap,label:'Normal · data',hiddenHeight:!!material.bumpMap};
  if(material.bumpMap)return {texture:material.bumpMap,label:'Height · bump',hiddenHeight:false};
  return {texture:null,label:'Flat',hiddenHeight:false};
}
