export function portraitBackground(THREE){
const backdrop=document.createElement('canvas');
backdrop.width=backdrop.height=512;
const ctx=backdrop.getContext('2d'),halo=ctx.createRadialGradient(135,300,10,210,280,360);
halo.addColorStop(0,'#946038');halo.addColorStop(.56,'#50371f');halo.addColorStop(1,'#191613');
ctx.fillStyle=halo;ctx.fillRect(0,0,512,512);
// Defocused practical lights outside the central portrait.
for(const [x,y,r,w] of [[33,240,54,.26],[96,186,24,.12],[439,138,63,.16],[469,380,78,.21],[15,410,112,.15]]){
  const glow=ctx.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,'rgba(255,202,117,'+w+')');
  glow.addColorStop(.66,'rgba(255,175,90,'+w*.65+')');
  glow.addColorStop(1,'rgba(255,156,60,0)');
  ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);
}
const tex=new THREE.CanvasTexture(backdrop);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
