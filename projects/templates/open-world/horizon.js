// A single draw for distant relief and tall silhouettes. Swap index ranges
// only when the set of fully drawn tiles changes, never during camera motion.
//
// The relief is the 83 m border grid of every tile, refined here: smooth (Catmull-Rom) in the interior and exactly linear on the tile edge, so neighbours that are refined by
// different amounts still meet without a crack. Steep ground is refined most (Table Mountain, Lion's Head, the Hottentots Holland), flat ground least. High ground gets the same
// sandstone relief and fynbos tint as the streamed tiles, so a mountain does not change character where the detailed ground ends.
// Built-up areas carry their cover and height from tools/world/horizon-land.mjs: the shader lays roofs on a street grid in proportion to it, instead of empty green and white boxes.
import * as THREE from 'three';
import {Blocks} from './skyline.js';
import {decodeHM,landColor,mountainDetail} from './terrain.js';
import {GROUND,AIR,FIELD_GLSL,SURFACE_GLSL,CITY_GLSL,BUMP,gateSun} from './ground.js';

const KINDS=['','residential','commercial','industrial','park','','wood','dry','','beach','water'];   // codes written by horizon-land.mjs
const cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
/* height (decimetres) at fractional grid position (u, v) in 0..12: smooth inside, linear on the border */
export function sample(h,u,v){
  const i=Math.min(11,Math.floor(u)),j=Math.min(11,Math.floor(v)),fu=u-i,fv=v-j;
  if(u<=0||v<=0||u>=12||v>=12){
    const a=h[j*13+i]*(1-fu)+h[j*13+i+1]*fu,b=h[(j+1)*13+i]*(1-fu)+h[(j+1)*13+i+1]*fu;
    return a*(1-fv)+b*fv;
  }
  const at=(x,y)=>h[Math.max(0,Math.min(12,y))*13+Math.max(0,Math.min(12,x))],row=y=>cr(at(i-1,y),at(i,y),at(i+1,y),at(i+2,y),fu);
  return cr(row(j-1),row(j),row(j+1),row(j+2),fv);
}
/* refinement per tile edge segment: 1 for flat, 2 for rolling, 4 for steep or high */
export function refinement(h){
  let lo=1e9,hi=-1e9;for(let k=0;k<169;k++){if(h[k]<lo)lo=h[k];if(h[k]>hi)hi=h[k];}
  const range=(hi-lo)/10;return range>70||hi>900?4:range>14?2:1;
}

/* The same square with few triangles: blocks of four cells inside, every point kept along its border, so it meets a fine neighbour without a crack. off: how far it strays from the fine one, metres */
export const BLOCK=4;
export function coarse(n,ys,base=0){
  const idx=[],c=BLOCK,m=n-1,at=(i,j)=>base+j*n+i;let off=0;
  for(let j=0;j<m;j+=c)for(let i=0;i<m;i+=c){
    const rim=i===0||j===0||i+c===m||j+c===m,a=ys[j*n+i],b=ys[j*n+i+c],d=ys[(j+c)*n+i],e=ys[(j+c)*n+i+c];
    for(let q=0;q<=c;q++)for(let p=0;p<=c;p++){const u=p/c,v=q/c,flat=u+v<=1?a+(b-a)*u+(d-a)*v:e+(d-e)*(1-u)+(b-e)*(1-v);off=Math.max(off,Math.abs(ys[(j+q)*n+i+p]-flat));}
    if(!rim){idx.push(at(i,j),at(i,j+c),at(i+c,j),at(i+c,j),at(i,j+c),at(i+c,j+c));continue;}
    const ring=[],side=(fine,x,z,dx,dz)=>{for(let k=0;k<c;k+=fine?1:c)ring.push(at(x+dx*k,z+dz*k));};
    side(i===0,i,j,0,1);side(j+c===m,i,j+c,1,0);side(i+c===m,i+c,j+c,0,-1);side(j===0,i+c,j,-1,0);
    const mid=at(i+c/2,j+c/2);for(let k=0;k<ring.length;k++)idx.push(mid,ring[k],ring[(k+1)%ring.length]);
  }
  return {idx:new Uint32Array(idx),off};
}
/* from how far away nobody can tell the two apart: under a pixel in height on a sharp screen, and blocks too small to show in the colour */
export const coarseFrom=(off,cell)=>Math.max(cell*40,off*1700);

export class Horizon {
  constructor({relief,skyline,land,metro=false},peaks=null,blocks=null,region=null){
    if(blocks){skyline=[];}   // every building with real volume, instead of a few hundred towers
    this.fine=new Map();
    const pos=[],rgb=[],idx=[],urban=[],kind=[],tower=[],color=new THREE.Color(),towers=new Map(),detail=mountainDetail();
    this.fields=new Map();this.ranges=[];this.stats={vertices:0,refined:0};
    for(const b of skyline){
      const key=Math.floor(b[0]/1000)+'_'+Math.floor(b[1]/1000);
      if(!towers.has(key))towers.set(key,[]);
      towers.get(key).push(b);
    }
    const add=(x,y,z,u=0,k=0,t=0)=>{pos.push(x,y,z);rgb.push(color.r,color.g,color.b);urban.push(u);kind.push(k);tower.push(t);};
    for(const [key,packed] of Object.entries(relief)){
      const [tx,tz]=key.split('_').map(Number), h=decodeHM(packed);
      this.fields.set(key,h);
      if(!h.some(v=>v>0)) continue;
      const lg=land&&land[key]?Uint8Array.from(atob(land[key]),c=>c.charCodeAt(0)):null;
      const pk=peaks?.tiles[key]&&Int8Array.from(atob(peaks.tiles[key]),c=>c.charCodeAt(0)<<24>>24),S=pk?4:metro?2:refinement(h),n=12*S+1,base=pos.length/3,start=idx.length,step=1000/(12*S);
      if(S>1)this.stats.refined++;
      // heights first (so slopes can look at neighbours), then colour and detail
      const ys=new Float32Array(n*n);
      for(let j=0;j<n;j++)for(let i=0;i<n;i++)ys[j*n+i]=sample(h,i/S,j/S)/10+(pk?pk[j*n+i]*peaks.unit:0);   // the survey's own shape, where cape cliffs need it (tools/world/peaks.mjs)
      this.fine.set(key,{n,ys,base});
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const k=j*n+i,x=tx*1000+i*step,z=tz*1000+j*step;let y=ys[k];
        const gx=(ys[j*n+Math.min(n-1,i+1)]-ys[j*n+Math.max(0,i-1)])/(step*(Math.min(n-1,i+1)-Math.max(0,i-1))),gz=(ys[Math.min(n-1,j+1)*n+i]-ys[Math.max(0,j-1)*n+i])/(step*(Math.min(n-1,j+1)-Math.max(0,j-1)));
        const slope=Math.hypot(gx,gz);
        let cover=0,code=0,mean=0;
        if(lg){   // bilinear over the 13x13 land samples
          const u=i/S,v=j/S,a=Math.min(11,Math.floor(u)),b=Math.min(11,Math.floor(v)),fu=u-a,fv=v-b,g=(q,o)=>lg[(((b+(q>>1))*13)+a+(q&1))*3+o];
          const w=[(1-fu)*(1-fv),fu*(1-fv),(1-fu)*fv,fu*fv];
          for(let q=0;q<4;q++){cover+=w[q]*g(q,1);mean+=w[q]*g(q,2);}
          cover/=255;mean/=4;
          let bw=-1;for(let q=0;q<4;q++)if(w[q]>bw){bw=w[q];code=g(q,0);}
        }
        // detail relief on high ground, the same function the streamed tiles use (it fades to nothing below 110 m)
        if(!metro&&y>110&&cover<.3)y+=detail(x,z,y,slope);
        landColor(metro?Math.min(y,95):y,slope,KINDS[code]||'',color,x,z);
        if(cover>.04){const g=color.r*.3+color.g*.59+color.b*.11;color.lerp(tmp.setRGB(g*.66,g*.66,g*.67),Math.min(.86,cover*1.25));}   // the ground between buildings
        add(x,y-1.5-Math.min(6.5,cover*13),z,cover,code);   // points here are 80 m apart: under a town the far ground sits lower, or low houses drown in it and only their roofs show, as flat patches of colour
        if(i<n-1&&j<n-1){const a=base+k;idx.push(a,a+n,a+1,a+1,a+n,a+n+1);}
      }
      const ground=idx.length,low=coarse(n,ys,base);
      for(const [x,z,y,height,w,d] of towers.get(key)||[]){
        const seed=Math.sin(x*12.9898+z*78.233)*43758.5453,r=seed-Math.floor(seed);
        // concrete and glass in a few tones, darker at the foot so each block sits on its street
        const tone=[0x9fa7ae,0xb7b1a6,0x8d949b,0xc3bdb1,0x7f8790][Math.floor(r*5)];
        const hw=w/2,hd=d/2,corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
        for(let s=0;s<4;s++){
          const [u0,v0]=corners[s],[u1,v1]=corners[(s+1)%4],b=pos.length/3,shade=s%2?.8:.95;
          for(const [u,v,dy,f] of [[u0,v0,-12,.55],[u1,v1,-12,.55],[u1,v1,height,1],[u0,v0,height,1]]){
            color.setHex(tone).multiplyScalar(shade*f);add(x+u*hw,y+dy,z+v*hd,0,0,1);
          }
          idx.push(b,b+1,b+2,b,b+2,b+3);
        }
        const b=pos.length/3;color.setHex(tone).multiplyScalar(.72);
        for(const [u,v] of corners)add(x+u*hw,y+height,z+v*hd,0,0,1);
        idx.push(b,b+1,b+2,b,b+2,b+3);
      }
      this.ranges.push({key,start,end:idx.length,ground,low:low.idx,from:coarseFrom(low.off,step*BLOCK),x:tx*1000+500,z:tz*1000+500});
    }
    this.stats.vertices=pos.length/3;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    g.setAttribute('aUrban',new THREE.Float32BufferAttribute(urban,1));
    g.setAttribute('aLand',new THREE.Float32BufferAttribute(kind,1));
    g.setAttribute('aTower',new THREE.Float32BufferAttribute(tower,1));
    g.setIndex(idx);g.computeVertexNormals();
    // one set of vertices, cut into 6 km sectors with their own index, so the land behind you is not drawn
    const all=g.index.array,mat=horizonMaterial(),by=new Map(),v=new THREE.Vector3();g.setIndex(null);
    this.mesh=new THREE.Group();this.mesh.name='far land';this.shared=g;
    for(const r of this.ranges){const [x,z]=r.key.split('_').map(Number),k=Math.floor(x/6)+'_'+Math.floor(z/6);if(!by.has(k))by.set(k,[]);by.get(k).push(r);}
    this.sectors=[...by.values()].map(list=>{
      const own=new THREE.BufferGeometry();for(const n in g.attributes)own.setAttribute(n,g.attributes[n]);
      let len=0;for(const r of list)len+=r.end-r.start;
      const src=new Uint32Array(len),box=new THREE.Box3();let o=0;
      const ranges=list.map(r=>{const part=all.subarray(r.start,r.end);src.set(part,o);for(const i of part)box.expandByPoint(v.fromArray(pos,i*3));const q={key:r.key,start:o,end:o+part.length,ground:o+r.ground-r.start,low:r.low,from:r.from,x:r.x,z:r.z,far:false};o=q.end;return q;});
      own.setIndex(new THREE.BufferAttribute(src,1));own.boundingBox=box;own.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
      this.mesh.add(new THREE.Mesh(own,mat));return {geometry:own,src,ranges,stamp:''};
    });
    if(blocks)this.blocks=new Blocks(blocks,(x,z,rx,rz)=>this.floorUnder(x,z,rx,rz),region);
  }
  /** Conservative lower bound of the actual rendered far terrain under a
   * footprint's AABB, including its coarse draw alternative. Triangle
   * interpolation cannot go lower than the vertices inside these ranges.
   * No terrain is moved; only an existing building foundation is extended. */
  floorUnder(x,z,rx,rz){
    const P=this.shared.attributes.position.array;
    let floor=Infinity;
    for(let tz=Math.floor((z-rz)/1000);tz<=Math.floor((z+rz)/1000);tz++)for(let tx=Math.floor((x-rx)/1000);tx<=Math.floor((x+rx)/1000);tx++){
      const t=this.fine.get(tx+'_'+tz);if(!t)continue;
      const m=t.n-1,a=Math.max(0,Math.floor((x-rx-tx*1000)*m/1000)),b=Math.min(m,Math.ceil((x+rx-tx*1000)*m/1000)),c=Math.max(0,Math.floor((z-rz-tz*1000)*m/1000)),d=Math.min(m,Math.ceil((z+rz-tz*1000)*m/1000));
      // Both fine and coarse alternatives share these exact position samples.
      // Coarse cells keep perimeter samples and their middle points too.
      for(let j=Math.floor(c/BLOCK)*BLOCK;j<=Math.min(m,Math.ceil(d/BLOCK)*BLOCK);j++)
        for(let i=Math.floor(a/BLOCK)*BLOCK;i<=Math.min(m,Math.ceil(b/BLOCK)*BLOCK);i++)
          floor=Math.min(floor,P[(t.base+j*t.n+i)*3+1]);
    }
    return floor;
  }
  update(w){
    this.mesh.position.set(-w.origin.x,0,-w.origin.z);this.blocks?.update(w);
    const skip=new Set();
    for(const t of w.tiles.values())if(t.terrain&&t.mTerrain.userData.u.uFade.value>.9)skip.add(t.key);
    const stamp=[...skip].join(','),cam=w.a?.camera?.position,changed=stamp!==this.stamp;this.stamp=stamp;
    // one sector a frame looks again at how far away its squares are
    const turn=cam&&this.sectors.length?this.sectors[this.turn=((this.turn??-1)+1)%this.sectors.length]:null;
    if(!changed&&!turn)return;
    for(const s of changed?this.sectors:[turn]){
      let moved=false;if(s===turn||cam&&s.stamp==='')for(const r of s.ranges){const d=Math.hypot(r.x-cam.x-w.origin.x,cam.y,r.z-cam.z-w.origin.z)-710,far=d>r.from*(r.far?.92:1);if(far!==r.far){r.far=far;moved=true;}}
      const cut='|'+s.ranges.filter(r=>skip.has(r.key)).map(r=>r.key).join(',');if(cut===s.stamp&&!moved)continue;s.stamp=cut;
      const index=s.geometry.index;if(index.array===s.src)index.array=s.src.slice();   // its own copy only once a piece is cut out
      let offset=0;const put=a=>{index.array.set(a,offset);offset+=a.length;};for(const r of s.ranges)if(!skip.has(r.key)){if(r.far){put(r.low);put(s.src.subarray(r.ground,r.end));}else put(s.src.subarray(r.start,r.end));}
      s.geometry.setDrawRange(0,offset);index.clearUpdateRanges();if(offset)index.addUpdateRange(0,offset);index.needsUpdate=true;
    }
  }
  height(x,z){
    const i=Math.floor(x/1000),j=Math.floor(z/1000),h=this.fields.get(i+'_'+j);
    if(!h)return;
    const u=(x/1000-i)*12,v=(z/1000-j)*12,a=Math.min(11,Math.floor(u)),b=Math.min(11,Math.floor(v)),k=b*13+a;
    const line=q=>h[q]+(h[q+1]-h[q])*(u-a);
    return (line(k)*(1-v+b)+line(k+13)*(v-b))*.1;
  }
  /** the drawn height, for the sun field */
  fineAt(x,z){const i=Math.floor(x/1000),j=Math.floor(z/1000),t=this.fine.get(i+'_'+j);if(!t)return -20;const m=t.n-1,u=(x/1000-i)*m,v=(z/1000-j)*m,a=Math.min(m-1,Math.floor(u)),b=Math.min(m-1,Math.floor(v)),fu=u-a,fv=v-b,k=b*t.n+a,y=t.ys;return (y[k]*(1-fu)+y[k+1]*fu)*(1-fv)+(y[k+t.n]*(1-fu)+y[k+t.n+1]*fu)*fv;}
  box(){const k=[...this.fields.keys()].map(s=>s.split('_').map(Number)),x=k.map(a=>a[0]),z=k.map(a=>a[1]);return [Math.min(...x)*1000,Math.min(...z)*1000,Math.max(...x)*1000+1000,Math.max(...z)*1000+1000];}
  show(on){this.mesh.visible=on;if(this.blocks)this.blocks.mesh.visible=on;}
  dispose(){this.blocks?.dispose();this.mesh.removeFromParent();this.mesh.children[0]?.material.dispose();for(const s of this.sectors)s.geometry.dispose();this.shared.dispose();}
}
const tmp=new THREE.Color();

/* Lambert lighting and scene fog, plus: roofs on a street grid where the backdrop says there are buildings, and window bands on the towers. Both fade to their average colour
   as the cells shrink below a pixel, so nothing shimmers at distance. */
function horizonMaterial(){
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  m.customProgramCacheKey=()=>'geo-horizon-v4';
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,GROUND);
    sh.vertexShader=sh.vertexShader
      .replace('#include <common>','#include <common>\nattribute float aUrban; attribute float aLand; attribute float aTower;\nvarying float vUrban; varying float vLand; varying float vTower; varying vec3 vP, vNo;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvUrban=aUrban; vLand=aLand; vTower=aTower; vP=position; vNo=normal;');
    sh.fragmentShader=sh.fragmentShader
      .replace('#include <common>',`#include <common>
varying float vUrban; varying float vLand; varying float vTower; varying vec3 vP, vNo;
${FIELD_GLSL}${CITY_GLSL}${SURFACE_GLSL}
uniform float uNight; vec3 cityGlow=vec3(0.);
float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 roofTone(float r, float kind){
  if(kind>2.5 && kind<3.5) return r<.55 ? vec3(.62,.63,.62) : r<.85 ? vec3(.46,.5,.52) : vec3(.74,.7,.62);
  if(kind>1.5 && kind<2.5) return r<.5 ? vec3(.5,.52,.55) : r<.8 ? vec3(.66,.64,.6) : vec3(.36,.38,.42);
  return r<.3 ? vec3(.58,.3,.22) : r<.5 ? vec3(.68,.38,.27) : r<.7 ? vec3(.66,.62,.54) : r<.88 ? vec3(.46,.46,.47) : vec3(.78,.76,.7);
}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
{
  if(vTower>.5){
    float bands=vP.y/3.4, bw=fwidth(bands), fade=smoothstep(.3,.8,bw);
    float rows=abs(fract(bands)-.5);
    float glass=1.-smoothstep(.12,.12+bw,rows);
    float cols=abs(fract((vP.x+vP.z)/3.1)-.5);
    glass*=1.-smoothstep(.2,.2+fwidth((vP.x+vP.z)/3.1),cols);
    diffuseColor.rgb*=mix(1.-.42*glass,.86,fade);
  } else {
   float wild=(1.-smoothstep(.03,.22,vUrban))*smoothstep(1.5,6.,vP.y); gX=dFdx(vP); gY=dFdy(vP); if(wild>.004)diffuseColor.rgb=dress(vP,normalize(vNo),diffuseColor.rgb,wild);
   if(uNight>.01&&vUrban>.03){ vec2 q=vP.xz/38.; float px=max(fwidth(q.x),fwidth(q.y)); vec2 o=fract(q)-.5; float r=max(.06,px*.8), dot1=1.-smoothstep(r*.5,r,length(o-vec2(hh(floor(q)),hh(floor(q)+9.))*.5+.25)); cityGlow=mix(vec3(1.,.62,.28),vec3(.95,.93,.85),step(.7,hh(floor(q)+3.)))*uNight*smoothstep(.03,.3,vUrban)*(dot1*mix(2.6,.55,smoothstep(.3,1.,px))*(1.-smoothstep(.7,1.6,px))+.10*smoothstep(.5,1.6,px)); }
   if(vUrban>.03){
    float cell=13.;
    vec2 q=vP.xz/cell, id=floor(q), f=fract(q);
    float aa=clamp(max(fwidth(q.x),fwidth(q.y))*1.5,0.,1.);
    float far=smoothstep(.22,.6,aa);
    float r=hh(id), r2=hh(id+17.3);
    float has=step(r,vUrban*1.15);
    vec2 e=smoothstep(vec2(.12),vec2(.12)+aa,f)*(1.-smoothstep(vec2(.88)-aa,vec2(.88),f));
    float roof=has*e.x*e.y;
    vec3 rc=roofTone(r2,vLand)*(.82+.3*hh(id+3.1));
    vec3 mean=mix(diffuseColor.rgb,roofTone(.4,vLand)*.9,.5);
    vec3 pat=mix(diffuseColor.rgb*.8,rc,roof);
    // beyond a couple of kilometres single roofs are sub-pixel: show city blocks (about 84 m) with streets between them and a tone that varies block to block
    vec2 q2=vP.xz/84., id2=floor(q2), f2=fract(q2);
    float aa2=clamp(max(fwidth(q2.x),fwidth(q2.y))*1.5,0.,1.), far2=smoothstep(.35,.9,aa2);
    float rb=hh(id2+41.7);
    vec2 st=smoothstep(vec2(.045),vec2(.045)+aa2,f2)*(1.-smoothstep(vec2(.955)-aa2,vec2(.955),f2));
    float block=mix(1.,st.x*st.y,(1.-far2)*.9);
    vec3 tone=mix(diffuseColor.rgb,mix(roofTone(.4,vLand),roofTone(rb,vLand),.35)*(.88+.2*hh(id2+5.5)),clamp(vUrban*.85,0.,.7));
    vec3 blocks=mix(tone*.8,tone,block);
    vec3 avg=mix(diffuseColor.rgb,mean,clamp(vUrban*1.1,0.,.8));
    diffuseColor.rgb=mix(pat,mix(blocks,avg,far2),far);
   }
  }
}`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+BUMP).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cityGlow+(diffuseColor.rgb*2.2+.05)*mountainLights(vP,normalize(vNo),uNight);').replace('#include <fog_fragment>',AIR);
    sh.fragmentShader=gateSun(sh.fragmentShader,'vP');
  };
  return m;
}
