// Shared, mipmapped surface grain. Periodic octaves keep tile borders continuous.
import { WEAR_GLSL, BOARD_GLSL } from './wear.js';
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
  #ifdef CAPE_ROAD
    if(vRoad.z>6.5){
      // Road buffers intentionally carry up normals for tar. Safety fittings
      // have real sloped faces; derive the true visible facet for these only.
      fixFace=normalize(cross(dFdx(vWP),dFdy(vWP))+vec3(0.,1e-9,0.));
      float q=1.-smoothstep(65.,145.,length(cameraPosition-vWP));
      fixtureSurface(vRoad.z<7.5?7.:5.,vec3(vWP.x+uOrg.x,vWP.y,vWP.z+uOrg.y),fixFace,q,vec2(0.),diffuseColor.rgb,bumpW,fixR,fixM,fixK);
    }else{
    vec2 rp = vWP.xz + uOrg;   // region metres: the finish stays put when the world moves its origin, and runs on from tile to tile
    float away = length(cameraPosition-vWP);
    vec2 rx = dFdx(vWP.xz), ry = dFdy(vWP.xz);
    float stoneL = 1.;
    if (away < 260. && vRoad.z < 5.) {   // the aggregate, near; the cracks and oil of a wider copy, turned so the two never line up
      float gravel = step(2.5,vRoad.z)*step(vRoad.z,3.5), s = gravel>.5 ? 5. : 2.1, layer = gravel>.5 ? 1. : 4., mean = gravel>.5 ? .15 : .07; mat2 turn = mat2(.8,.6,-.6,.8);
      bool stones = away < 46.; float other = smoothstep(.38,.62,gn(rp*.43+5.));   /* two copies, one turned, in patches: the same stones never line up in rows. Further off a stone is smaller than a pixel and is not read at all */
      vec3 near = vec3(mean); if (stones) { near = textureGrad(uSurfC, vec3(rp/s, layer), rx/s, ry/s).rgb; if (other > .01) near = mix(near, textureGrad(uSurfC, vec3(turn*rp/s+.41, layer), turn*rx/s, turn*ry/s).rgb, other); }
      vec3 wide = textureLod(uSurfC, vec3(turn*rp/19.+.37, layer), max(3.4, log2(max(length(rx),length(ry))*54.))).rgb;   // no finer than a hand: only its stains and cracks, not its stones
      stoneL = clamp(dot(near,vec3(.3,.55,.15))/mean, .3, 2.2); float wideL = clamp(dot(wide,vec3(.3,.55,.15))/mean, .3, 1.7);
      if ((vRoad.y>0. && vRoad.z<.5) || gravel>.5) {
        float fade = 1.-smoothstep(150.,260.,away), close = 1.-smoothstep(12.,44.,away); float bite = 1.+.35*smoothstep(2.,12.,away);
        diffuseColor.rgb *= mix(1., clamp(mix(1.,pow(stoneL,bite),(gravel>.5?.78:.46)*close),.45,1.7)*mix(1.,wideL,gravel>.5?.62:.1), fade);
        if (stones) { vec2 n = textureGrad(uSurfR, vec3(rp/s, layer), rx/s, ry/s).rg*2.-1.; bumpW += vec3(n.x,0.,-n.y)*(gravel>.5?.9:.62)*(1.-.6*other)*close; }
      }
    }
    diffuseColor.rgb *= 1.0 + (vRoad.y>0. ? wear*.2+grit*.1 : grit*.5+wear*.46);
    if (vRoad.z>5.5) {   // the kerb: stones a metre long, each cast on another day, their joints filled with dirt
      float at = vRoad.x/.95, e = (.5-abs(fract(at)-.5))*.95, w = fwidth(vRoad.x)*.7, nearK = 1.-smoothstep(24.,80.,away); diffuseColor.rgb *= (.86+.2*gh(vec2(floor(at),3.))*nearK)*(1.-.5*nearK*(1.-smoothstep(.007,.014+w,e)))*(1.-.3*smoothstep(.55,.8,gn(rp*1.3)));
    } else if (vRoad.z>3.5) {   // road paint: worn off the tops of the stones, thinner where the traffic is
      float thin = texture2D(uGrain, rp*.031).r*.6 + texture2D(uGrain, rp*.21).r*.4, bare = smoothstep(.50,.72,thin + (stoneL-1.)*.16)*(1.-smoothstep(60.,160.,away));
      diffuseColor.rgb = mix(diffuseColor.rgb*(.86+.14*min(stoneL,1.3)), vec3(.125,.12,.112)*stoneL, bare*.72);
    } else if (vRoad.z>1.5 && vRoad.z<2.5) {   // the same pavers as the built-up ground beside it (buildings.js), so a pavement has no seam
      diffuseColor.rgb = flags(vec2(vRoad.x, -vRoad.y), rp, away);
      float outer = -vRoad.y-1.4;
      if (outer>0.) {   // but where the same paving runs on behind the strip it is one pavement, and no line is drawn across it
        vec2 px = dFdx(vLocal.xz), pz = dFdy(vLocal.xz), run = vec2(dFdx(-vRoad.y), dFdy(-vRoad.y)); float dt = px.x*pz.y-px.y*pz.x; vec2 away2 = dt == 0. ? vec2(0.) : vec2(run.x*pz.y-run.y*px.y, run.y*px.x-run.x*pz.x)/dt;
        if (texture2D(uGround, (vLocal.xz+normalize(away2+1e-6)*1.9)/1000.).a>.45) outer = -1.;
      }
      if (outer>0.) {   // its far side ends in a row of bricks on edge, so whatever lies behind starts at a line and not in the middle of a slab
        float nearE = 1.-smoothstep(12.,46.,away), b = vRoad.x/.115, w = fwidth(vRoad.x)*.7, j = 1.-smoothstep(.005,.01+w,min((.5-abs(fract(b)-.5))*.115, min(outer,.22-outer))); vec3 row = mix(vec3(.15,.128,.112),vec3(.176,.15,.13),gn(rp*.3))*(.86+.3*gh(vec2(floor(b),9.))*nearE); diffuseColor.rgb = row*(1.-.5*j*nearE);
      }
    }
    if (vRoad.y>0.0) {
      float edge = abs(vRoad.x);
      float track = abs(fract((vRoad.x+.5)*vRoad.y)-.5);
      diffuseColor.rgb *= 1.0-.32*smoothstep(.42,.5,edge)-.23*(1.0-smoothstep(.04,.13,abs(track-.27)));
      if(vRoad.z<.5){   // a working road: tar is a cool grey, tyres polish two tracks in every lane, engines drip down the middle of it, and cracks are sealed with a shiny black band
        float lanes=max(vRoad.y,1.),inLane=abs(fract((vRoad.x+.5)*lanes)-.5),busy=step(.5,vRoad.y),dtl=1.-smoothstep(30.,120.,away);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15)))*vec3(.975,.99,1.03),.72);
        float polish=busy*(1.-smoothstep(.05,.15,abs(inLane-.27)))*(.55+.45*gn(rp*.21)),oil=busy*(1.-smoothstep(.0,.1,inLane))*smoothstep(.25,.75,gn(rp*.33)*.6+gn(rp*2.1)*.5);
        diffuseColor.rgb*=(1.-.34*oil)*(1.-.17*polish); tarGloss=.32*polish+.3*oil;
        if(dtl>.01){ float cw=gn(rp*.16+3.)+.16*gn(rp*1.3)+.07*gn(rp*5.)+.035*gn(rp*17.),cd=abs(cw-.6)*(length(rx)+length(ry))/max(fwidth(cw),1e-4),seal=(1.-smoothstep(.014,.03,cd))*smoothstep(.36,.5,gn(rp*.07+19.))*smoothstep(.3,.5,gn(rp*.8+31.))*dtl;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.023,.026),seal*.16); tarGloss=max(tarGloss,seal*.75); bumpW*=1.-.8*seal; }
      }
      // Patches of resurfaced tar, aggregate and faded shoulders.
      vec2 patchUV=st*.058+wear*.04;
      float tarPatch=texture2D(uGrain,floor(patchUV)/256.).r;
      float seam=min(abs(fract(patchUV.x)-.5),abs(fract(patchUV.y)-.5));
      float detail=1.-smoothstep(18.,90.,length(cameraPosition-vWP));
      if(vRoad.z<.5) diffuseColor.rgb*=1.+detail*((tarPatch-.5)*.26-.12*(1.-smoothstep(.001,.006,seam))*step(.62,tarPatch));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.127,.08),.18*smoothstep(.39,.5,edge));
      if(vRoad.z<.5 && vRoad.y>.5 && away<70.) {   // manhole covers: one in some 26 m squares, cast iron in a collar of newer tar
        vec2 mc=floor(rp/26.), mp=(fract(rp/26.)-.5)*26.-(vec2(gh(mc),gh(mc+7.))-.5)*16.; float md=length(mp), there=step(.45,gh(mc+3.))*step(edge,.44)*(1.-smoothstep(45.,70.,away));
        if(there>0. && md<.62) { float iron=1.-smoothstep(.335,.345,md), ring=smoothstep(.30,.31,md)*iron; vec2 ck=abs(fract(mp*9.)-.5); float raised=step(.32,max(ck.x,ck.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.045),vec3(.075,.07,.062)*(.75+.5*raised)*(1.-.45*ring),iron),there); bumpW*=1.-iron; }
      }
      if(vRoad.z>0.5 && vRoad.z<1.5) {
        vec2 stone=st*vec2(3.,5.);
        stone.x+=.5*mod(floor(stone.y),2.);
        vec2 d=abs(fract(stone)-.5);
        float mortar=smoothstep(.39,.49,max(d.x,d.y));
        diffuseColor.rgb *= vec3(1.6,1.26,1.02)*(.76+.5*texture2D(uGrain,floor(stone)/256.).r-.45*mortar);
      }
    }
    if (vRoad.z<5.5) { vec4 cw = castWall(vLocal, vWP.y, away); diffuseColor.rgb = mix(diffuseColor.rgb, cw.rgb, cw.a); bumpW *= 1.-cw.a; }
    }
  #else
    diffuseColor.rgb *= 1.0 + grit*.68 + wear*.46;
    diffuseColor.rgb *= 1.0+.34*(texture2D(uGrain,st*.005).r-.5);
  #endif
`;

// Façades. vStyle.x picks the kind of building, vStyle.y is that building's own number, so neighbours differ while every floor of one building agrees.
// 0 ribbon windows, 1 glass curtain wall, 2 plaster with tall sashes, 3 face brick, 4 piers and deep bays, 5 flats behind balconies, 6 house, 7 shed, 8 church: one tall storey with arched windows.
// Everything is in metres on the wall. Openings are set back: the reveal is shaded by the real sun, the room behind has walls, a floor and a lamp, and the pane reflects the sky by Fresnel.
export const facadeFinish = `
  vec2 uv = vFacade.xy;
  float grain = texture2D(uGrain,uv*.25).r-.5;
  if(vFacade.w<3.5)diffuseColor.rgb *= 1.0+.22*grain;
  if(vFacade.z>0.0) {
    int st=int(vStyle.x+.5); bool quiet=vStyle.y<-.5; float sd=quiet?vStyle.y+2.:vStyle.y, BW=2.95;
    float height = vWP.y-vBase, top = vFacade.z-height;
    float rows = st==8?1.:max(1.,floor(vFacade.z/3.25+.503)), H=max(.4,vFacade.z/rows);
    vec2 cell = vec2(uv.x,height/H), f = fract(cell), id = floor(cell), p=vec2((f.x-.5)*BW,f.y*H);
    float seed = fract(sin(dot(id+floor(sd*611.),vec2(12.9898,78.233)))*43758.5453), seed2=fract(seed*57.31+sd);
    float nightKey=floor(sd*611.)+id.x*17.+id.y*31., nightRoll=n0NightRoll(seed,nightKey,0.);
    bool nightShop=rows>=3.&&id.y<.5&&st!=6&&st!=7&&!quiet;
    float occupancyFloor=nightShop?.22:st==0||st==1?.56:.40;
    // Stable aperture coordinates match the native near-mesh frames. Non-opening colour/lighting decoration retains its original random source.
    float sk=floor(sd*611.+.001), ai=mod((id.x+1.)*131.+(id.y+1.)*57.+sk*137.,1021.), oh=mod(ai*ai*13.+ai*71.+19.,1021.);float openingSeed=oh/1021., openingSeed2=mod(oh*263.+sk*41.+37.,1021.)/1021.;
    vec2 pixel=max(fwidth(vec2(uv.x*BW,height)),vec2(1e-4));float px=max(pixel.x,pixel.y);vec3 N=normalize(vWN), V=normalize(vWP-cameraPosition);
    // Filter only the subpixel/grazing near-window detail that aliases while
    // driving past. Resolved head-on framing and all global sharpness remain exact.
    float windowAA=smoothstep(.018,.075,px)*(1.-smoothstep(.58,.88,abs(dot(V,N))));vec3 rfWall=reflect(V,N);vec2 skylineUV=vec2((rfWall.x*43.+rfWall.z*31.)*2./256.,.35);vec2 skylineDx=dFdx(skylineUV),skylineDy=dFdy(skylineUV);
    vec3 sunW=vec3(0.,1.,0.);
    #if NUM_DIR_LIGHTS > 0
      sunW=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
    #endif
    vec3 along=vec3(N.z,0.,-N.x); if(dot(dFdx(vWP),along)*dFdx(uv.x)+dot(dFdy(vWP),along)*dFdy(uv.x)<0.) along=-along;
    float sunN=max(.05,dot(sunW,N)); vec2 thrown=vec2(dot(sunW,along),sunW.y)/sunN*step(.0,dot(sunW,N)); thrown=clamp(thrown,-3.,3.);
    vec3 trim=st==3?vec3(.66,.60,.50):mix(vec3(.74,.71,.64),diffuseColor.rgb*1.18+.05,.45);
    // the wall itself
    bool brick=st==3;
    #ifdef USE_COLOR
      brick=brick||(st==6&&vColor.r<.52&&vColor.r>2.*vColor.g&&vColor.r>3.*vColor.b);   // a house in a brick colour is a brick house
    #endif
    if(brick){ vec2 b=vec2(uv.x*BW,height)*vec2(4.4,12.5); b.x+=.5*mod(floor(b.y),2.); vec2 bf=abs(fract(b)-.5); float k=smoothstep(.40,.47,max(bf.x*.92,bf.y)), tone=fract(sin(dot(floor(b),vec2(41.3,17.7)))*4375.85), near=1.-smoothstep(.010,.045,px); diffuseColor.rgb*=mix(1.,.80+.36*tone,near); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.38,.33),k*near*.55); }
    else if(st==0||st==4){ vec2 q=vec2(f.x,fract(cell.y)); float joint=max(smoothstep(.494,.4985,abs(q.x-.5)),smoothstep(.492,.4985,abs(q.y-.5))); diffuseColor.rgb*=1.-.35*joint*(1.-smoothstep(.02,.06,px)); }
    else if(st==7){ diffuseColor.rgb*=.80+.20*smoothstep(-.5,.5,sin(uv.x*BW*31.)*(1.-smoothstep(.02,.09,px))); }
    diffuseColor.rgb *= mix(.66,1.,smoothstep(0.,1.1,height+.35*grain));
    float weather=texture2D(uGrain,vec2(uv.x*.5,height*.022)).r, streak=texture2D(uGrain,vec2(uv.x*2.3,height*.012+sd)).r;
    diffuseColor.rgb*=1.-.20*smoothstep(.45,.8,streak)*smoothstep(4.5,0.,top)-.12*weather;
${WEAR_GLSL}
    if(st!=1&&px<.3){   // the stuff it is made of: plaster, fired brick, cast concrete or sheet, under its own paint
      vec2 m3=vec2(uv.x*BW,height)+floor(sd*41.)*vec2(1.7,.9); float kind=brick?1.:st==7?3.:st==0||st==4||(st==5&&sd>.5)?2.:0.; vec3 tx=cityAt(kind,m3,kind<.5?3.1:kind<1.5?1.5:kind<2.5?3.3:2.6); float seenT=1.-smoothstep(.03,.16,px), gone=1.-smoothstep(.16,.3,px), rough2=.55+.45*smoothstep(0.,.5,wr);
      diffuseColor.rgb*=mix(1.,tx.z,(kind<.5?.72:.85)*rough2*mix(.45,1.,seenT)*gone); if(st==7) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.088,.04)*(.6+tx.z*.7),smoothstep(.72,.52,tx.z)*(.35+.6*wr)*seenT);
      bumpW=(along*tx.x+vec3(0.,tx.y,0.))*(kind<.5?.62:.8)*seenT; }
    float closeW=1.-smoothstep(.006,.04,px); if(closeW>0.&&st!=1){ vec2 m2=vec2(uv.x*BW,height); float hb=texture2D(uGrain,m2*.9).r*.0045+texture2D(uGrain,m2*.21+sd).r*.010; if(brick){ vec2 b=m2*vec2(4.4,12.5); b.x+=.5*mod(floor(b.y),2.); vec2 bf=abs(fract(b)-.5); hb=hb*.6+.009*(1.-smoothstep(.38,.48,max(bf.x*.92,bf.y)))+.004*gh(floor(b)); } else if(st==7) hb+=.02*sin(uv.x*BW*31.); rockUp=.2+hb*closeW; }   // trowel marks, brick joints and sheeting that the low sun picks out
    vec3 wall=diffuseColor.rgb; float settle=smoothstep(.16,.62,px);
    vec3 farC=wall, farT=vec3(0.); vec2 farG=vec2(0.); float farL=0.; bool windowed=height>=0. && abs(vFacade.w)>.5;
    bool shop=rows>=3.&&id.y<.5&&st!=6&&st!=7&&!quiet, door=vFacade.w>0.&&id.y<.5&&id.x==floor(vFacade.w*.5+.02), last=id.y>rows-1.5;
    // opening: half width, sill, head
    float hw=.72, lo=.95, hi=2.30, deep=.16, bars=2.; bool open=true;
    if(st==0){ hw=9.; lo=.92; hi=H-.62; deep=.22; bars=2.; }
    else if(st==1){ hw=9.; lo=-1.; hi=H+1.; deep=.05; bars=2.; }
    else if(st==2){ hw=.50+.12*sd; lo=.72; hi=min(H-.42,2.62); deep=.20; bars=1.; }
    else if(st==3){ hw=.74+.22*sd; lo=.90; hi=2.42; deep=.14; bars=sd>.5?2.:3.; }
    else if(st==4){ hw=1.06; lo=.42; hi=H-.40; deep=.42; bars=2.; }
    else if(st==5){ hw=1.12; lo=.06; hi=2.38; deep=.12; bars=2.; open=openingSeed>.12; }
    else if(st==6){ hw=openingSeed>.6?1.02:.62; lo=openingSeed2>.8?1.35:.92; hi=2.18; open=openingSeed>.18; bars=openingSeed>.6?3.:2.; }
    else if(st==8){ hw=.46+.10*sd; lo=1.55; hi=max(3.,min(H-.7,2.4+H*.42)); deep=.26; bars=2.; open=H>3.9; }
    else { hw=.95; lo=H-1.35; hi=H-.55; open=mod(id.x,3.)<.5; bars=3.; deep=.08; }
    if(shop){ hw=1.36; lo=.34; hi=H-.98; deep=.34; open=true; bars=1.; }
    if(door){ hw=st==6||rows<3.?.52:.92; lo=0.; hi=2.18; deep=.24; open=true; }
    if(st!=1 && top<.55) open=false;
    if(windowed && (uDetail<=.5 || settle>0.)){
      /* a few hundred metres off: plain windows, which run together into bands and bays as they shrink to a pixel, so a tower never turns into a bare box */
      // Match the exact authored opening dimensions, including shutters, bay choices, door and shop. Lighting remains the existing district model.
      float hwFar=min(.5,hw/BW), loFar=clamp(lo/H,0.,1.), hiFar=clamp(hi/H,0.,1.); vec2 fp=vec2(px/BW,px/H)*.6, off=abs(fract(vec2(cell.x/3.+sd*3.,cell.y/2.))-.5), big=floor(vec2(cell.x/3.+sd*3.,cell.y/2.));
      float w=0.;if(open){w=(hwFar>=.5?1.:1.-smoothstep(hwFar-fp.x,hwFar+fp.x,abs(f.x-.5)))*(loFar<=0.?1.:smoothstep(loFar-fp.y,loFar+fp.y,f.y))*(hiFar>=1.?1.:1.-smoothstep(hiFar-fp.y,hiFar+fp.y,f.y));if(st==8&&!door&&p.y>hi-hw)w*=1.-smoothstep(hw-px*.6,hw+px*.6,length(vec2(p.x,p.y-hi+hw)));}
      // Match live near/district layout only while a pane is resolved.
      // At the smaller distant footprint the existing aggregate grid had better
      // stability in the native comparison, so retain that original coverage.
      float oldHW=st<2?.52:st==4||st==5?.36:st==6?.2:st==7?.12:st==8?.16:.24, oldLo=st==1?.12:.27, oldHi=st==1?.9:.74;
      float oldW=(oldHW>.5?1.:1.-smoothstep(oldHW-fp.x,oldHW+fp.x,abs(f.x-.5)))*smoothstep(oldLo-fp.y,oldLo+fp.y,f.y)*(1.-smoothstep(oldHi-fp.y,oldHi+fp.y,f.y))*step(.5,top)*(st==6?step(.18,openingSeed):st==5?step(.12,openingSeed):1.);
      w=mix(w,oldW,smoothstep(.09,.135,px));
      float pick=fract(sin(dot(big+floor(sd*611.),vec2(39.346,11.135)))*24634.6345), away=smoothstep(1.1,2.4,px), lost=smoothstep(2.4,5.,px), tall=smoothstep(2.5,5.,rows), share=min(1.,(st<2?.52:st==4||st==5?.36:st==6?.2:st==7?.12:st==8?.16:.24)*2.)*(st==1?.78:.47);
      float band=(1.-smoothstep(.27,.27+px/H*.5,off.y))*mix(1.,1.-smoothstep(.36,.36+px/BW*.35,off.x),st<2?.25:.85)*(.55+.6*pick)*tall, cover=mix(w,mix(mix(share*.7,band,tall),share*.8,lost),away);
      vec3 pane=mix(vec3(.055,.075,.095),vec3(.20,.28,.35),st==1?.8:.4)*(1.-.75*uNight); farC=mix(wall,pane,clamp(cover,0.,1.)*.82); farC*=1.-.22*smoothstep(1.5,.7,top)*(1.-lost); farG=vec2(cover*.5,cover*(st==1?.35:.12));
      float night=step(uNightEpoch<.5?(st<2?.54:.5):occupancyFloor,nightRoll)*(.45+.9*seed2), group=step(.5,n0NightRoll(pick,floor(sd*611.)+big.x*51.+big.y*73.,1.))*(.3+.6*fract(pick*7.3)); farC*=1.-.6*uNight; farL=uNight*mix(w*night*.85,mix(mix(share*.2,band*group*.42,tall),share*.2,lost),away); farT=mix(vec3(1.,.62,.27),vec3(.78,.9,1.),step(st<2?.62:.9,mix(seed2,pick,away)));
    }
    if(windowed && (uDetail<=.5 || settle>=1.)){ diffuseColor.rgb=farC; glz=farG.x; glzMetal=farG.y; winLit=farL; winTint=farT; }
    else if(windowed){
      // courses, sills and heads that stand proud of the wall, each with the line of shade the sun gives it
      if(st==2){ float sur=max(abs(p.x)-hw-.13,max(lo-.10-p.y,p.y-hi-.16)); if(open&&sur<0.) diffuseColor.rgb=trim; float corn=abs(p.y-(H-.10)); if(corn<.08) diffuseColor.rgb=trim; else if(p.y>H-.18-.16*max(0.,thrown.y)&&p.y<H-.18) diffuseColor.rgb*=.62; if(sd>.62&&!shop&&open&&abs(abs(p.x)-hw-.25)<.20&&p.y>lo&&p.y<hi){ vec3 sh=mix(vec3(.10,.20,.17),vec3(.16,.22,.32),step(.5,fract(sd*9.))); diffuseColor.rgb=sh*(.7+.3*step(.4,fract(p.y*9.))); } }
      if(st==3&&open&&abs(p.x)<hw+.12&&p.y>hi&&p.y<hi+.20) diffuseColor.rgb=trim*.92;
      if((st==2||st==3||st==6)&&open&&!door&&!shop&&abs(p.x)<hw+.12&&p.y<lo&&p.y>lo-.10) diffuseColor.rgb=trim;
      else if((st==2||st==3||st==6)&&open&&!door&&!shop&&abs(p.x)<hw+.10&&p.y<lo-.10&&p.y>lo-.10-.14*max(.4,thrown.y)) diffuseColor.rgb*=.58;
      if(st==8&&open&&!door){ float sur=p.y>hi-hw?length(vec2(p.x,p.y-hi+hw))-hw:max(abs(p.x)-hw,lo-p.y); if(sur<.15) diffuseColor.rgb=trim; float but=BW*.5-abs(p.x); if(but<.24&&top>.9) diffuseColor.rgb*=1.07; }
      if(st==4){ float pier=BW*.5-abs(p.x); if(pier<.30) diffuseColor.rgb*=1.10; }
      if(shop&&p.y>H-.94){ vec3 band=seed2>.5||st==1?mix(vec3(.035,.05,.055),vec3(.16,.10,.06),sd):mix(vec3(.30,.07,.05),vec3(.06,.16,.22),fract(sd*7.)); float b2=step(p.y,H-.30); diffuseColor.rgb=mix(wall*.9,band,b2); if(p.y>H-.34&&p.y<H-.26) diffuseColor.rgb=trim; }
      if(shop&&p.y<.34&&!door) diffuseColor.rgb=mix(vec3(.09,.09,.085),wall*.5,.4);
      vec2 e=vec2(hw-abs(p.x),min(p.y-lo,hi-p.y)); float inn=min(e.x,e.y); if(st==8&&!door&&p.y>hi-hw) inn=hw-length(vec2(p.x,p.y-hi+hw));
      vec2 aperture=clamp((min(p+pixel*.5,vec2(hw,hi))-max(p-pixel*.5,vec2(-hw,lo)))/pixel,0.,1.);
      float apertureCover=mix(step(1e-6,inn),st==8&&!door?smoothstep(-px*.5,px*.5,inn):aperture.x*aperture.y,windowAA);
      if(open&&apertureCover>0.){vec3 outsideColor=diffuseColor.rgb,outsideBump=bumpW;bumpW=vec3(0.);
        float fr=door||shop?.055:st==1?.032:.045; vec3 frame=st==1||st==0?vec3(.11,.115,.12):st==2||st==6?mix(vec3(.80,.78,.72),vec3(.17,.12,.08),step(.7,sd)):mix(vec3(.62,.62,.60),vec3(.12,.11,.10),step(.45,sd));
        // where the reveal's own shadow falls on the glass: shift the opening along the sun by its depth
        vec2 q=p+thrown*deep; float shade=1.; if(hw<5.) shade*=smoothstep(-.02,.03,hw-abs(q.x)); shade*=smoothstep(-.02,.03,hi-q.y); shade=mix(.42,1.,shade);
        // see round the reveal
        vec2 look=vec2(dot(V,along),V.y)/max(.12,-dot(V,N)); vec2 g=p+look*deep; bool side=(hw<5.&&abs(g.x)>hw)||g.y>hi||g.y<lo;
${BOARD_GLSL} if(side&&st!=1){ diffuseColor.rgb=wall*(g.y>hi?.46:g.y<lo?1.02:.68)*mix(.8,1.,shade); }
        else if(door&&(st==6||rows<3.)){ vec3 ink=seed>.6?vec3(.23,.10,.045):seed>.3?vec3(.07,.14,.13):vec3(.30,.055,.045); vec2 pn=abs(fract(vec2(g.x/hw,g.y/hi*2.5))-.5); diffuseColor.rgb=ink*(max(pn.x,pn.y)>.40?.62:1.)*shade; if(distance(g,vec2(hw-.12,1.02))<.035) diffuseColor.rgb=vec3(.8,.6,.3); }
        else {
          float wide=hw>5.?BW*.5:hw, bx=abs(fract((g.x/wide*.5+.5)*bars)-.5)/bars*wide*2., mull=wide/bars-bx; float cross=st==1?min(abs(g.y-.72),abs(g.y-H+.04)):st==2?abs(g.y-mix(lo,hi,.5)):st==5||shop?abs(g.y-mix(lo,hi,.84)):9.;
          float edge=hw>5.?(st==1?9.:min(g.y-lo,hi-g.y)):min(hw-abs(g.x),min(g.y-lo,hi-g.y));
          if(st==8&&!door){ cross=abs(fract(g.y*1.15)-.5)/1.15; if(g.y>hi-hw) edge=hw-length(vec2(g.x,g.y-hi+hw)); }
          float line=min(min(mull,cross),edge);
          float aa=max(px*.75,.004), ln=1.-smoothstep(fr-aa,fr+aa,line);
          vec3 dline=vec3(mull,cross,edge),span=vec3(pixel.x,pixel.y,max(pixel.x,pixel.y));vec3 lc=clamp((min(dline+span*.5,vec3(fr))-max(dline-span*.5,vec3(-fr)))/span,0.,1.);
          ln=mix(ln,1.-(1.-lc.x)*(1.-lc.y)*(1.-lc.z),windowAA);
          {
            bool solid=(st==1&&g.y<.72&&!shop); bool shut=shop&&!door&&fract(sd*23.1+id.x*.71)<(uNight>.5?.5:.16);   // opaque glass over the floor slab
            // the room: a box as wide as the bay and four metres deep, met by the eye's own ray
            vec3 rd=vec3(dot(V,along),V.y,max(.05,-dot(V,N))); vec3 ro=vec3(g.x+BW*.5,clamp(g.y,0.,H),0.), rm=vec3(BW,H-.25,4.); vec3 tt=(mix(vec3(0.),rm,step(0.,rd))-ro)/(rd+sign(rd+1e-6)*1e-4); float t=min(tt.x,min(tt.y,tt.z)); vec3 hit=ro+rd*t;
            vec3 paint=mix(vec3(.46,.42,.36),vec3(.36,.42,.44),seed2); vec3 room=t==tt.y?(rd.y>0.?vec3(.58):vec3(.17,.12,.08)):paint*(t==tt.z?.82:1.); if(t==tt.z&&hit.y<1.15+.7*seed2&&abs(hit.x-BW*(.25+.5*seed))<.55) room=mix(vec3(.12,.08,.06),vec3(.22,.24,.27),seed2);
            float trade=fract(sd*19.7+floor(id.x/3.)*.37); if(shop&&trade>=.45&&t==tt.z){ float bx2=fract(hit.x*.9), bn=floor(hit.x*.9); vec3 cloth=mix(vec3(.55,.20,.14),vec3(.16,.30,.36),fract(bn*.37+sd*5.)); room=hit.y<1.62&&abs(bx2-.5)<.13+.05*step(hit.y,1.2)&&hit.y>.35?cloth:paint*.8; }
            if(shop&&trade<.45&&t!=tt.y){ float along2=t==tt.z?hit.x:hit.z+3.; vec2 sh=vec2(along2*5.2,hit.y*2.6); vec2 sf=fract(sh), si=floor(sh); float gd=fract(sin(dot(si+floor(sd*97.),vec2(27.6,57.1)))*9137.3), g2=fract(gd*31.7); if(hit.y<2.35&&hit.y>.18){ vec3 goods=mix(mix(vec3(.46,.12,.07),vec3(.62,.50,.24),step(.33,gd)),mix(vec3(.10,.24,.34),vec3(.20,.32,.16),step(.5,g2)),step(.62,gd)); room=sf.y<.10?vec3(.26,.20,.15):sf.x>.10&&sf.y<.45+.45*g2&&gd>.10?goods:vec3(.10,.085,.07); } }
            float dim=exp(-hit.z*.55); bool lit=nightRoll>occupancyFloor; vec3 lamp=mix(vec3(1.,.70,.38),vec3(.86,.94,1.),step(st==0||st==1?.45:.82,seed2))*(.35+1./(1.+dot(hit-vec3(BW*.5,H-.5,1.7),hit-vec3(BW*.5,H-.5,1.7))));
            vec3 inside=room*(.05+.30*dim)*shade; if(solid) inside=vec3(.030,.040,.046); if(shut){ float slat=.72+.28*smoothstep(-.6,.6,sin(g.y*62.))*(1.-smoothstep(.02,.07,px))+.2*smoothstep(.02,.07,px); inside=mix(vec3(.30,.32,.33),mix(vec3(.16,.24,.30),vec3(.34,.17,.12),sd),.6)*slat*shade; lit=false; }
            // blinds and curtains, most of them half open
            bool paneCurtain=false; float drop=lo<0.?0.:lo; if(!shop&&!solid&&st!=8&&seed2>.42){ float cut=mix(drop,min(hi,H),.25+.75*fract(seed*13.)); if(st==2||st==5||st==6? abs(g.x)>wide*(.35+.6*seed) : g.y>cut){ float fold=st==2||st==5||st==6?.86+.14*sin(g.x*46.):.82+.18*step(.35,fract(g.y*14.)); float clothFine=1.-smoothstep(.025,.08,max(pixel.x,pixel.y));fold=mix(fold,mix(st==2||st==5||st==6?.86:.937,fold,clothFine),windowAA);vec3 cl=mix(vec3(.55,.51,.44),vec3(.40,.44,.47),seed)*fold; inside=cl*.55*shade; room=cl; lamp*=.42; paneCurtain=true; } }
            float fres=.05+.95*pow(1.-clamp(-dot(V,N),0.,1.),5.); vec3 rf=reflect(V,N); float skyline=mix(texture2D(uGrain,vec2(floor(skylineUV.x*256.)/256.,.35)).r,textureGrad(uGrain,skylineUV,skylineDx,skylineDy).r,windowAA); float sees=smoothstep(-.02,.05,rf.y-.16-.42*skyline);
            float R=clamp((st==1?.30:.03)+fres,0.,.9)*(.16+.84*sees); vec2 ck=uCracks>.5&&!shut&&!solid?crackAt(vWP,along,px):vec2(0.); if(shut){ R=0.; sees=0.; fres=0.; } if(ck.x>.5){ R=0.; fres=0.; inside*=.8; } vec3 tint=st==1?mix(vec3(.52,.66,.72),vec3(.72,.66,.52),step(.7,sd)):vec3(.82,.88,.92);
            vec3 across=vec3(.17,.155,.135)*(.55+.9*skyline)*(1.-.9*uNight); diffuseColor.rgb=mix(mix(inside,tint,R)+across*fres*(1.-sees),frame*shade,ln); glz=.15+.85*sees; glz*=1.-ln; glzMetal=R*(1.-ln); if(ck.x+ck.y>0.){ glz*=1.-ck.x; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.80,.82)*(.45+.55*shade),ck.y*.75*(1.-ln)); }
            if(lit&&!solid&&uNight>.01){ winLit=uNight*(shop?1.25:1.05)*(1.-.6*R)*(1.-ln); winTint=room*lamp*1.7; }
            // A glass layer transmits the existing parallax room radiance and
            // reflects actual sky PMREM via the native dielectric BRDF. Never
            // apply it to wood doors, opaque shutters, floor slabs or broken panes.
            if(uPhoto>.5&&uWindowOptics>.5&&!door&&!solid&&!shut&&ck.x<.5){
              float nearGlass=1.-smoothstep(.075,.23,px); paneF0=st==1?.095:.075; float F=n0PaneFresnel(-dot(V,N),paneF0);
              paneMask=nearGlass*(1.-ln)*(1.-settle)*(1.-ck.y*.7);
              paneSky=n0HorizonMask(rf,height);
              float grime=texture2D(uGrain,vec2(g.x*.72,g.y*.16+seed)).r;
              paneR=mix(.070,.155,seed2)*mix(1.,1.24,ck.y)+.025*grime;
              if(nearGlass>.55&&!paneCurtain&&!shop&&st!=8){
                if(n0RoomFurnish(ro,rd,t,st,seed,seed2,hit,room))inside=room*(.05+.30*exp(-hit.z*.55))*shade;
              }
              paneRoom=n0PaneRoom(inside,room,lamp,hit,shade,uNight,lit?1.:0.,F,seed,seed2);
              // Keep native dielectric reflection independent of wall pigment.
              // Recess/frame colour and shop signage retain their original paths.
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.032,.036),paneMask);
            }
          }
        }
        diffuseColor.rgb=mix(outsideColor,diffuseColor.rgb,apertureCover);bumpW=mix(outsideBump,bumpW,apertureCover);glz*=apertureCover;glzMetal*=apertureCover;paneMask*=apertureCover;winLit*=apertureCover;
      }
      if(st==5&&!shop&&!door&&id.y>.5&&p.y<.02) diffuseColor.rgb*=.6;
      diffuseColor.rgb*=1.-.5*uNight; diffuseColor.rgb=mix(diffuseColor.rgb,farC,settle); glz=mix(glz,farG.x,settle); glzMetal=mix(glzMetal,farG.y,settle); winTint=mix(winTint,farT,settle); winLit=mix(winLit,farL,settle);   // the same windows as further off, never a bare wall
    }
  } else if(vFacade.w>3.5) {
    float distanceFade=1.-smoothstep(55.,115.,length(cameraPosition-vWP));
    fixtureSurface(vFacade.w,vLocal,vWN,uDetail*distanceFade,vec2(vStyle.y*13.1,vStyle.y*7.3),diffuseColor.rgb,bumpW,fixR,fixM,fixK);
    diffuseColor.rgb*=mix((1.+.22*grain)*(.94+.2*grain),1.,fixK);
  } else if(vFacade.w>2.5) {   // solar: dark cells in a pale grid, x and y in metres
    vec2 c=abs(fract(vFacade.xy/.158)-.5), w=max(fwidth(vFacade.xy/.158),vec2(.0001)); float far=1.-clamp(max(w.x,w.y)*2.2,0.,1.); diffuseColor.rgb=mix(vec3(.010,.018,.052),vec3(.20,.24,.30),far*.55*max(smoothstep(.5-.03-w.x,.5-.03+w.x,c.x),smoothstep(.5-.03-w.y,.5-.03+w.y,c.y))); glz=.75; glzMetal=.12;
  } else if(vFacade.w>1.5) {
    diffuseColor.rgb = vec3(.30,.36,.39); glz=.7; glzMetal=.45;
  } else if(vFacade.w>.5) {
    diffuseColor.rgb *= .94+.2*grain;
  } else if(vWN.y>.985) {   // a flat roof: strips of bitumen or silver paint, seams, patches, and a tide line where the rain stands
    vec2 q=vLocal.xz, r2=vStyle.y>.5?q:q.yx; float w=max(fwidth(q.x),fwidth(q.y)), near=1.-smoothstep(.02,.16,w); vec4 g1=texture2D(uGrain,q*.021), g2=texture2D(uGrain,q*.11+.37); float strip=floor(r2.x), t=fract(sin(strip*12.9898+floor(vStyle.y*91.))*43758.5453), seam=1.-smoothstep(.0,.045+w,abs(fract(r2.x)-.5)*-1.+.5);
    vec3 felt=vStyle.y<.34?vec3(.30,.31,.32):vStyle.y<.6?vec3(.13,.13,.135):vStyle.y<.8?vec3(.24,.17,.14):vec3(.36,.34,.30); float pond=smoothstep(.52,.60,g1.r), tide=pond*(1.-smoothstep(.60,.66,g1.r)), patchy=step(.93,fract(sin(dot(floor(r2*vec2(1.,.42)),vec2(39.3,71.7)))*4375.5));
    diffuseColor.rgb=mix(diffuseColor.rgb*.5,felt,.78)*(1.+(t-.5)*.16*near+(g2.r-.5)*.5+(texture2D(uGrain,q*.9).r-.5)*.3*near); diffuseColor.rgb*=1.-.34*seam*near-.20*pond; diffuseColor.rgb+=vec3(.07,.06,.045)*tide; diffuseColor.rgb=mix(diffuseColor.rgb,felt*.55,patchy*.7*near); if(w<.3){ vec3 tx=cityAt(2.,q,3.7); float s2=1.-smoothstep(.05,.3,w); diffuseColor.rgb*=mix(1.,tx.z,.7*s2); bumpW=vec3(tx.x,0.,tx.y)*.5*s2; }
  } else if(vWN.y>.2) {   // a pitched roof, by the building's own number: clay pans, flat concrete tiles, corrugated iron or ribbed sheet, laid up the slope with a shape the sun can catch
    vec2 dn=normalize(vWN.xz+1e-5), rq=vec2(dot(vLocal.xz,vec2(-dn.y,dn.x)), dot(vLocal.xz,dn)/max(.25,vWN.y)); float w=max(fwidth(rq.x),fwidth(rq.y)), near=1.-smoothstep(.03,.15,w), mid=1.-smoothstep(.2,1.1,w), kind=vStyle.x>6.5?.9:fract(vStyle.y*17.3), own=gn(rq*.31+vStyle.y*50.), moss=smoothstep(.52,.8,gn(rq*.8+9.)*.6+gn(rq*3.7)*.4); vec3 c=diffuseColor.rgb;
    if(kind<.62){   // tiles: every one fired a little differently, each course lying over the one below
      bool pan=kind<.36; vec2 q=rq/vec2(pan?.24:.33,.34); if(!pan) q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q), f=fract(q); float t=gh(id+floor(vStyle.y*91.)), lap=f.y, across=pan?sqrt(max(0.,1.-pow(abs(f.x-.5)*2.,2.))):1.-smoothstep(.44,.49,abs(f.x-.5));
      c*=mix(1.,.74+.5*t,near)*(1.-.30*(gh(floor(id/vec2(5.,3.)))-.5)*mid); c=mix(c,c*vec3(.55,.50,.46),near*(1.-smoothstep(.0,.13,lap))*.9); c*=mix(1.,.62+.42*across,near); rockUp=.2+near*(across*(pan?.045:.012)+(1.-lap)*.028);
    } else {   // sheets: ribs down the slope, a lap and a line of screws every couple of metres, rust where they were cut
      bool wavy=kind<.8; float rib=rq.x/(wavy?.076:.18), sheetX=floor(rq.x/.76), up=rq.y/2.4+gh(vec2(sheetX,3.)), h=wavy?.5+.5*cos(rib*6.2832):smoothstep(.30,.40,abs(fract(rib)-.5)), fineR=1.-smoothstep(.02,.07,w); float t=gh(vec2(sheetX,floor(up))), end=abs(fract(up)-.5)*2.;
      c*=(.86+.24*t*mid)*mix(1.,.80+.26*h,fineR); c*=1.-.35*near*smoothstep(.982,.995,end); float rust=smoothstep(.62,.95,gn(vec2(rq.x*2.6,rq.y*.35)+t*7.)*.55+gn(rq*4.1)*.25+smoothstep(.6,1.,end)*.28); c=mix(c,vec3(.26,.115,.05)*(.7+.6*gn(rq*9.)),rust*.75*step(.35,fract(vStyle.y*7.7))); rockUp=.2+fineR*h*(wavy?.012:.03); }
    c*=.84+.32*own; c=mix(c,vec3(.13,.135,.075)*(.7+.6*gn(rq*6.)),moss*(kind<.62?.42:.1)); c*=1.-.22*smoothstep(.55,.9,gn(vec2(rq.x*1.7,rq.y*.13)+3.)); if(w<.22){ float iron=step(.62,kind); vec3 tx=cityAt(iron>.5?3.:2.,rq,iron>.5?2.6:1.9); float s2=1.-smoothstep(.04,.22,w); c*=mix(1.,tx.z,.7*s2); if(iron>.5) c=mix(c,vec3(.23,.10,.045)*(.6+.7*tx.z),smoothstep(.72,.5,tx.z)*.7*s2); bumpW=(vec3(-dn.y,0.,dn.x)*tx.x+vec3(dn.x*vWN.y,-sqrt(max(0.,1.-vWN.y*vWN.y)),dn.y*vWN.y)*tx.y)*.55*s2; }
    diffuseColor.rgb=c*(1.+.2*grain);
  } else {
    diffuseColor.rgb *= .9+.28*grain;
  }
`;
