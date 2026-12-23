// Shared, mipmapped surface grain. Periodic octaves keep tile borders continuous.
import * as THREE from 'three';
let texture;
export function grain() {
  if (texture) return texture;
  const size = 256, pixels = new Uint8Array(size*size);
  let state = 733;
  const random = () => ((state = Math.imul(state,1664525)+1013904223 >>> 0) / 4294967296 - .5);
  const values = new Float32Array(pixels.length);
  for (const [n,weight] of [[4,36],[16,42],[64,52],[256,118]]) {
    const field = Float32Array.from({length:n*n},random);
    const sample = (x,y) => field[(y%n)*n+x%n];
    for(let i=0;i<values.length;i++) {
      const x=i%size*n/size, y=Math.floor(i/size)*n/size, a=Math.floor(x), b=Math.floor(y);
      const line = j => THREE.MathUtils.lerp(sample(a,j),sample(a+1,j),x-a);
      values[i]+=weight*THREE.MathUtils.lerp(line(b),line(b+1),y-b);
    }
  }
  pixels.set(values.map(v=>Math.max(0,Math.min(255,128+v))));
  texture=new THREE.DataTexture(pixels,size,size,THREE.RedFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export const groundFinish = `
  vec2 st = vLocal.xz;
  { vec3 fn = cross(dFdx(vLocal), dFdy(vLocal)); if (abs(fn.y) < 0.55 * length(fn)) st = vec2(vLocal.x + vLocal.z, vLocal.y * 1.0); }   // a steep face (viaduct side, cutting) takes its grain along the wall instead of streaking down it
  float grit = texture2D(uGrain,st*.25).r-.5;
  float wear = texture2D(uGrain,st*.025).r-.5;
  diffuseColor.rgb *= 1.0 + grit*.68 + wear*.46;
  #ifdef CAPE_ROAD
    if (vRoad.y>0.0) {
      float edge = abs(vRoad.x);
      float track = abs(fract((vRoad.x+.5)*vRoad.y)-.5);
      diffuseColor.rgb *= 1.0-.32*smoothstep(.42,.5,edge)-.23*(1.0-smoothstep(.04,.13,abs(track-.27)));
      // Patches of resurfaced tar, aggregate and faded shoulders.
      vec2 patchUV=st*.058+wear*.04;
      float tarPatch=texture2D(uGrain,floor(patchUV)/256.).r;
      float seam=min(abs(fract(patchUV.x)-.5),abs(fract(patchUV.y)-.5));
      float detail=1.-smoothstep(18.,90.,length(cameraPosition-vWP));
      diffuseColor.rgb*=1.+detail*((tarPatch-.5)*.26-.12*(1.-smoothstep(.001,.006,seam))*step(.62,tarPatch));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.127,.08),.18*smoothstep(.39,.5,edge));
      if(vRoad.z>0.5) {
        vec2 stone=st*vec2(3.,5.);
        stone.x+=.5*mod(floor(stone.y),2.);
        vec2 d=abs(fract(stone)-.5);
        float mortar=smoothstep(.39,.49,max(d.x,d.y));
        diffuseColor.rgb *= vec3(1.6,1.26,1.02)*(.76+.5*texture2D(uGrain,floor(stone)/256.).r-.45*mortar);
      }
    }
  #else
    diffuseColor.rgb *= 1.0+.34*(texture2D(uGrain,st*.005).r-.5);
  #endif
`;

export const facadeFinish = `
  vec2 uv = vFacade.xy;
  float grain = texture2D(uGrain,uv*.25).r-.5;
  diffuseColor.rgb *= 1.0+.34*grain;
  if(vFacade.z>0.0) {
    float height = vWP.y-vBase;
    float top = vFacade.z-height;
    float rows = max(1.,floor(vFacade.z/3.25+.5));
    vec2 cell = vec2(uv.x,height*rows/vFacade.z);
    vec2 f = fract(cell);
    vec2 id = floor(cell);
    float seed = fract(sin(dot(id+floor(vBase),vec2(12.9898,78.233)))*43758.5453);
    vec3 trim=vec3(.84,.765,.62);
    diffuseColor.rgb *= mix(.53,1.,smoothstep(0.,1.65,height));
    // Soffit shadow and rain streaks underneath each run of windows.
    float weather=texture2D(uGrain,vec2(uv.x*.5,height*.022)).r;
    float rain=smoothstep(.14,.27,abs(f.x-.5))*(1.-smoothstep(.27,.36,abs(f.x-.5)));
    diffuseColor.rgb*=1.-.24*(1.-smoothstep(.18,.58,top))-.22*rain*weather;
    if(top<.25) diffuseColor.rgb = top<.17 ? trim : diffuseColor.rgb*.48;
    // Once a window is only a few pixels wide the pattern shimmers: settle to the wall and glass it averages to.
    vec3 wall=diffuseColor.rgb; float settle=smoothstep(.07,.34,max(fwidth(cell.x),fwidth(cell.y)));
    if(uDetail>.5 && height>=0. && top>.3 && abs(vFacade.w)>.5){
      bool door = vFacade.w>0. && id.y==0. && id.x==floor(vFacade.w*.5);
      bool tower = rows>=5.;
      if(rows>=3. && id.y==0. && !door){
        // Deep, glazed street-level bays with a dark kick plate and canopy.
        if(f.y<.12) diffuseColor.rgb*=.38;
        if(f.y>.76 && f.y<.92) diffuseColor.rgb=mix(vec3(.033,.068,.072),vec3(.155,.105,.061),seed);
        if(f.y>.68 && f.y<.76) diffuseColor.rgb*=.32;
      }
      float bottom = door ? 0. : tower || (rows>=3. && id.y==0.) ? .16 : .27;
      float ledge = smoothstep(.78,.95,f.y)*(1.-smoothstep(.95,1.,f.y));
      diffuseColor.rgb *= 1.-ledge*.21;
      if(tower && f.y<.09) diffuseColor.rgb*=.58;
      float cap=door?min(.81,2.17*rows/vFacade.z):.81;
      vec2 d = vec2(abs(f.x-.5)-((tower || (rows>=3. && id.y==0.)) && !door ? .404 : .246),max(bottom-f.y,f.y-cap));
      float edge = max(d.x,d.y);
      if(edge<.043) {
        vec3 frame = mix(trim,vec3(.19,.134,.09),step(.68,seed));
        if(edge> .024) diffuseColor.rgb *= .54;
        else if(edge>0.) diffuseColor.rgb = frame;
        else if(door) {
          vec2 panel=abs(fract(vec2(f.x*4.,f.y*3./cap))-.5);
          diffuseColor.rgb = vec3(.205,.081,.029)*(.58+seed*.7+grain*.46);
          if(max(panel.x,panel.y)>.42) diffuseColor.rgb *= .58;
          if(distance(f,vec2(.68,cap*.46))<.017) diffuseColor.rgb=vec3(.95,.64,.22);
        } else {
          vec3 glass=mix(vec3(.025,.043,.058),vec3(.19,.29,.37),f.y*seed);
          // Reflected sky and skyline, continuous across the panes of each frontage.
          vec3 view=normalize(vWP-cameraPosition);
          vec3 reflected=reflect(view,normalize(vWN));
          float horizon=texture2D(uGrain,vec2(floor(reflected.x*43.+reflected.z*31.)/256.,.35)).r;
          float sky=smoothstep(-.04,.04,reflected.y-.31*horizon+.09);
          vec3 tint=mix(vec3(.065,.092,.12),vec3(.34,.57,.76),sky);
          float grazing=pow(1.-clamp(abs(dot(view,normalize(vWN))),0.,1.),3.);
          glass=mix(glass,tint,(.43+.42*grazing)*(1.-uNight));
          glass*=.7+.3*smoothstep(.0,.14,.81-f.y);
          if(seed>.55 && abs(f.x-.5)>.153) glass=mix(glass,trim,.4);
          // View-dependent reveal, roller blinds and shaded room interiors.
          float facing=max(.24,abs(dot(view,normalize(vWN))));
          vec2 inset=f+vec2(dot(view,vec3(vWN.z,0.,-vWN.x)),view.y)*.072/facing;
          float blind=step(.62,seed)*smoothstep(.44+.28*seed,.46+.28*seed,inset.y);
          float slat=.78+.18*cos(inset.y*152.)*(1.-smoothstep(.002,.018,fwidth(inset.y)));
          vec3 shade=mix(vec3(.17,.16,.144),vec3(.49,.425,.32),seed)*slat;
          glass=mix(glass,shade,blind*.69*(1.-grazing));
          glass*=.68+.32*smoothstep(.0,.07,min(inset.y-bottom,.82-inset.y));
          float bar = min(abs(f.x-.5),abs(f.y-.54));
          diffuseColor.rgb = bar<.011 ? frame*.76 : glass;
          winLit = bar<.011 ? 0. : step(.72,seed)*uNight*(.15+.31*seed);
        }
      }
      if(!door && d.x<.057 && abs(f.y-bottom+.032)<.022) diffuseColor.rgb=trim;
      vec3 pane=mix(vec3(.05,.075,.1),vec3(.2,.3,.39),.62-.5*uNight);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(wall*.86,pane,rows>=5.?.52:.27),settle*.9);
      winLit=mix(winLit,uNight*.055,settle*.55);
    }
  } else {
    diffuseColor.rgb *= .86+.14*step(.12,fract(vLocal.y*3.5))+.28*grain;
  }
`;
