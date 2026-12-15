'use strict';

/* Studio layer blend catalogue. Canvas handles the standard compositing modes;
   remaining modes use straight RGBA and source-over alpha compositing.
   References: https://www.w3.org/TR/compositing-1/
   https://helpx.adobe.com/uk/photoshop/desktop/repair-retouch/adjust-light-tone/blending-mode-descriptions.html
   These are sRGB layer modes, not a promise of exact Photoshop colour-management parity. */
const StudioBlend = (() => {
  const groups = [["Normal",[["source-over","Normal"],["dissolve","Dissolve",1]]],["Darken",[["darken","Darken"],["multiply","Multiply"],["color-burn","Color Burn"],["linear-burn","Linear Burn",1],["darker-color","Darker Color",1]]],["Lighten",[["lighten","Lighten"],["screen","Screen"],["color-dodge","Color Dodge"],["lighter","Linear Dodge (Add)"],["lighter-color","Lighter Color",1]]],["Contrast",[["overlay","Overlay"],["soft-light","Soft Light"],["hard-light","Hard Light"],["vivid-light","Vivid Light",1],["linear-light","Linear Light",1],["pin-light","Pin Light",1],["hard-mix","Hard Mix",1]]],["Difference",[["difference","Difference"],["exclusion","Exclusion"],["subtract","Subtract",1],["divide","Divide",1]]],["Color components",[["hue","Hue"],["saturation","Saturation"],["color","Color"],["luminosity","Luminosity"]]],["Compositing",[["destination-out","Erase"]]]];
  const modes = groups.flatMap(([,entries]) => entries.map(([id,label,custom]) => ({id,label,custom:!!custom})));
  const ids = new Set(modes.map(m => m.id));
  const isCustom = id => modes.some(m => m.id === id && m.custom);
  const svgMode = id => id === 'lighter' ? 'plus-lighter' :
    ids.has(id) && id !== 'source-over' && id !== 'destination-out' && !isCustom(id) ? id : null;
  function clamp01(n){return Math.max(0,Math.min(1,n));}
  function channel(mode,b,s){
  switch(mode){
    case 'linear-burn': return Math.max(0,b+s-1);
    case 'linear-light': return clamp01(b+2*s-1);
    case 'vivid-light': {
      if(s<.5) return b===1?1:s===0?0:1-Math.min(1,(1-b)/(2*s));
      return b===0?0:s===1?1:Math.min(1,b/(2-2*s));
    }
    case 'pin-light': return s<.5?Math.min(b,2*s):Math.max(b,2*s-1);
    case 'hard-mix': return b+s>=1?1:0;
    case 'subtract': return Math.max(0,b-s);
    case 'divide': return s===0?1:Math.min(1,b/s);
    default: return s;
  }
}
  function noise(x,y){
  let n=Math.imul(x+1,0x9e3779b1)^Math.imul(y+1,0x85ebca77);
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
  function compositeRGBA(dst,src,mode,opacity=1,width=1){
  const strength=clamp01(opacity);
  for(let i=0,p=0;i<dst.length;i+=4,p++){
    let a=src[i+3]/255*strength;
    if(!a)continue;
    if(mode==='dissolve'){
      if(noise(p%width,Math.floor(p/width))>=a)continue;
      a=1;
    }
    const b=dst[i+3]/255, out=a+b*(1-a);
    let whole=0;
    if(mode==='darker-color'||mode==='lighter-color'){
      const ds=dst[i]+dst[i+1]+dst[i+2], ss=src[i]+src[i+1]+src[i+2];
      whole=(mode==='darker-color'?ss<ds:ss>ds)?1:-1;
    }
    for(let c=0;c<3;c++){
      const cb=dst[i+c]/255,cs=src[i+c]/255;
      const mixed=whole===1?cs:whole===-1?cb:channel(mode,cb,cs);
      dst[i+c]=255*(a*(1-b)*cs+a*b*mixed+(1-a)*b*cb)/out;
    }
    dst[i+3]=255*out;
  }
  return dst;
}
  return {groups,modes,ids,isCustom,svgMode,compositeRGBA};
})();
