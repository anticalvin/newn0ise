// Docs-only measurement. Uses actual n0ise texture generation + exact isolated
// source fragments. No face render, no physiological claim, no app state edits.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'../character-reconcile-9c9');
const {skinDetailTex,TILE_M,PORE_SPACING_MM}=await import(pathToFileURL(root+'/src/portrait.js'));
const THREE=await import(pathToFileURL(root+'/node_modules/three/build/three.module.js'));
const src=fs.readFileSync(root+'/src/portrait.js','utf8'), human=fs.readFileSync(root+'/src/human.js','utf8');
for (const x of [
'clamp(.5-tx.g,0.,.3)*ff.y*.7+tx.a*ff.x*.62',
'base*=1.-vec3(.42,.56,.6)*clamp(skCav,0.,1.)*skStr',
'(1.-.24*skinOil)*(1.+clamp(skCav,0.,1.)*skStr*.8)*(1.+uDetail*.34*(skNoise(vSP*46.)-.5))',
'material.specularF90*=(1.-clamp(skCav,0.,1.)*skStr*.7)',
'material.specularColor*=(1.-clamp(skCav,0.,1.)*skStr*.6)',
'if(sf.x>.001&&skStr>.01)',
'vec3 ff=skFade(skCF)',
'float fp=max(length(dFdx(c)),length(dFdy(c)))',
'Math.round(N/70)'
]) assert(src.includes(x),'Source expression changed: '+x);
for (const x of ['uDepth:{value:.00042}','skin.roughness=.56;skin.sheen=.14;skin.clearcoat=.1;skin.clearcoatRoughness=.36','skin.roughness=.55;skin.sheen=.6;skin.clearcoat=.06']) assert(human.includes(x));
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const fade=fp=>[1-smooth(.36,.95,fp),1-smooth(.2,.52,fp),1-smooth(.5,1.6,fp)];
const stats=a=>{a.sort((a,b)=>a-b);const q=t=>+a[Math.round((a.length-1)*t)].toFixed(5);return {min:q(0),median:q(.5),p90:q(.9),p95:q(.95),p99:q(.99),max:q(1)}};
const results=[];
for (const N of [512,1024]){
  const tex=skinDetailTex(THREE,N),data=tex.image.data;
  const out={N,tileMM:TILE_M*1000,poreSpacingMM:PORE_SPACING_MM,texelsPerPoreSpacing:N*PORE_SPACING_MM/(TILE_M*1000),lineFrequencyIndex:Math.round(N/70),bytes:data.length,mipmap:tex.generateMipmaps,anisotropy:tex.anisotropy,channels:{}};
  for (const [id,k] of [['R',0],['G',1],['B',2],['A',3]]){const a=[];for(let i=k;i<data.length;i+=4)a.push(data[i]/255);out.channels[id]=stats(a);}
  // Native data at single projection, texel centers, str=1. This is the resolved
  // close-up envelope, not a rendered face nor a mipped result at each distance.
  const f=fade(0),cv=[],albedoLossB=[],specLoss=[],rough=[];
  for(let i=0;i<data.length;i+=4){const cav=clamp(.5-data[i+1]/255,0,.3)*f[1]*.7+data[i+3]/255*f[0]*.62;cv.push(cav);albedoLossB.push(.6*cav);
    specLoss.push(.6*cav);rough.push(.56*(1-.24)*(1+.8*cav));}
  out.closeup={cavity:stats(cv),blueLinearAlbedoFractionLost:stats(albedoLossB),specularColorCavityFractionLost:stats(specLoss),localRoughnessTzoneNoiseNeutral:stats(rough)};
  results.push(out);tex.dispose();
}
const footprintMM=[0,.2,.36,.5,.75,.95,1.1,1.6,2].map(fp=>({fp,fade:fade(fp).map(v=>+v.toFixed(4)),poreGatesAllRelief:fade(fp)[0]>.001}));
console.log(JSON.stringify({evidence:'actual skinDetailTex raw texels; exact source arithmetic without lighting/raster/model',results,footprintMM,smoothNonPoreRoughnessEnvelope:{TzoneMin:.56*.76*.83,dryMax:.56*1.17},approxPoreReliefDepthMicronsSingleChannelAtMaximum:.00042*.5*.62*1e6,limitations:'Single dominant triplanar projection and skStr=1; no mipmap sampling at distance, no base photographic albedo, no skin curvature/cavity vertex data, no full BRDF or real image.'},null,2));
