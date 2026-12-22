// Shared FIRST LIGHT material library: procedural PBR materials (world-space triplanar maps, instancing-aware), extracted unchanged from first-light/visuals.js
// so every Core project (FIRST LIGHT, AFTER HOURS, future ones) draws architecture with the same look from one source.
import * as THREE from 'three';
import { clamp } from './util.js';
const seeded = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const color = x => new THREE.Color(x);
export function canvas(w=256,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export function texture(kind,base,seed){const c=canvas(),g=c.getContext('2d'),r=seeded(seed);const im=g.createImageData(256,256),co=color(base); // convert linear Three color back to sRGB for canvas
 const cc=co.clone().convertLinearToSRGB(),R=cc.r*255,G=cc.g*255,B=cc.b*255;for(let y=0;y<256;y++)for(let x=0;x<256;x++){let n=(r()-.5)*(kind==='asphalt'?51:kind==='fabric'?22:18),f=0;if(kind==='wood')f=Math.sin(x*.28+Math.sin(y*.024)*2)*7+Math.sin(x*.71+y*.04)*3;if(kind==='brick'){const yy=y%32,xx=(x+(Math.floor(y/32)%2)*32)%64;if(yy<2||xx<2)f=30;else f=Math.sin(y*.3)*3;}if(kind==='paving'||kind==='floor'){const yy=y%64,xx=(x+(kind==='paving'?Math.floor(y/64)%2*32:0))%64;if(yy<2||xx<2)f=-25;}if(kind==='fabric')f=((x+y)%3===0?5:-2);if(kind==='asphalt')f=r()<.025?30:0;const i=(y*256+x)*4;im.data[i]=clamp(R+n+f,0,255);im.data[i+1]=clamp(G+n+f,0,255);im.data[i+2]=clamp(B+n+f,0,255);im.data[i+3]=255;}g.putImageData(im,0,0);if(kind==='wood'){for(let i=0;i<25;i++){g.strokeStyle='rgba(30,20,12,0.08)';g.beginPath();g.moveTo(r()*256,0);g.bezierCurveTo(r()*256,90,r()*256,160,r()*256,256);g.stroke();}}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
export const materialDefs={concrete:['#aba69a',.89,0,'concrete',2.8],plaster:['#d4cdbb',.89,0,'concrete',3],stucco1:['#d2c4af',.94,0,'concrete',3],stucco2:['#b2b7b0',.94,0,'concrete',3],stucco3:['#b5a28c',.94,0,'concrete',3],brick:['#9a7866',.94,0,'brick',1.2],wood:['#8c6950',.65,0,'wood',1.8],floor:['#b5a897',.65,0,'floor',2.2],paving:['#a5a49c',.91,0,'paving',1.8],asphalt:['#464a48',.94,0,'asphalt',2],curb:['#c2bfb4',.9,0,'concrete',1],paint:['#d9d5b9',.78,0],dark:['#303632',.64,.15],roof:['#555953',.88,0,'concrete',2],fabric:['#7d837c',.93,0,'fabric',.8],duvet:['#53665e',.96,0,'fabric',.8],linen:['#d7cfc0',.94,0,'fabric',.8],rug:['#a49c86',.97,0,'fabric',1.2],metal:['#8c9895',.37,.72],stone:['#777a71',.54,.1,'concrete',1],ceramic:['#c8c0ae',.27,0],book:['#79624e',.85,0],lamp:['#e3d5b3',.4,0],glass:['#738c91',.13,.08],rail:['#555b56',.53,.7],window:['#4d656a',.18,.65],windowlit:['#776c58',.37,.3],package1:['#bd6150',.65,0],package2:['#728780',.68,0],package3:['#b6a080',.83,0],package4:['#d7cbaf',.73,0],screen:['#101c1e',.2,.1],
signRed:['#b3382c',.55,0],signBlue:['#2f5f8a',.55,0],signGreen:['#3f7a57',.55,0],signAmber:['#c99a2e',.5,0],signCream:['#e6dfcc',.7,0],signBlack:['#1e2120',.5,.1],
awnRed:['#9c3a32',.9,0,'fabric',.8],awnGreen:['#3d6a4c',.9,0,'fabric',.8],awnBlue:['#355c85',.9,0,'fabric',.8],awnCream:['#d9cfae',.9,0,'fabric',.8],
barberRed:['#b02a2a',.4,0],barberBlue:['#2a4a9a',.4,0],tileWhite:['#dfe2de',.3,0],tileBlack:['#262a29',.35,0],mirror:['#a9bcc0',.04,.95],leather:['#3b2f2a',.5,0],chrome:['#c9d0d0',.2,.9],
plant:['#4f7a4a',.9,0],brickDark:['#6f5448',.94,0,'brick',1.2],tileRoof:['#8a4a38',.85,0],slate:['#4a5058',.8,0],shutter:['#7d8582',.45,.6],cream:['#e4dcc6',.92,0,'concrete',3],ochre:['#c4a265',.94,0,'concrete',3],sage:['#98a68e',.94,0,'concrete',3],terracotta:['#b5694c',.94,0,'concrete',3],
tableCloth:['#e8e2d0',.9,0,'fabric',.8],menu:['#22282a',.5,0]};
// Real CC0 PBR detail (ambientCG, see THIRD_PARTY.md), packed offline into one RGB webp per set: R = albedo luminance (mean 0.8, sRGB), G = roughness, B = height.
// The material's own base colour still tints it, so every stucco / brick / concrete variant keeps its palette but gets real grain, relief and roughness variation.
const REAL = { concrete: ['concrete', 3], plaster: ['plaster', 3], brick: ['brick', 1.8], asphalt: ['asphalt', 1.5] };
const BUMP = { concrete: 2.5, plaster: 2.0, brick: 4.0, asphalt: 4.0 };   // normal tilt per texel of height difference (tuned by eye at street level)
const REAL_OF = { concrete: 'concrete', curb: 'concrete', roof: 'concrete', stone: 'concrete', plaster: 'plaster', stucco1: 'plaster', stucco2: 'plaster', stucco3: 'plaster', cream: 'plaster', ochre: 'plaster', sage: 'plaster', terracotta: 'plaster', brick: 'brick', brickDark: 'brick', asphalt: 'asphalt' };
const realTex = {};
export function realTexture(name) {
  if (realTex[name]) return realTex[name];
  const t = realTex[name] = new THREE.Texture(); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.userData.ready = new Promise(res => { const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; t.userData.aspect = im.width / im.height; res(t); }; im.onerror = () => res(null); const url = 'assets/core/tex/' + name + '.webp';
    im.src = globalThis.__N0_FILES__?.[url] ? 'data:image/webp;base64,' + globalThis.__N0_FILES__[url] : url; });
  return t;
}
const GLSL_NOISE = 'float flH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat flV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(flH(i),flH(i+vec2(1,0)),f.x),mix(flH(i+vec2(0,1)),flH(i+vec2(1,1)),f.x),f.y);}\n';
export function makeMaterials({ real = true } = {}) {
  const mats = {};
  for (const [id, [base, rough, metal, pattern, tile]] of Object.entries(materialDefs)) {
    const m = new THREE.MeshStandardMaterial({ color: base, roughness: rough, metalness: metal });
    if (pattern) {
      m.color.set(0xffffff); m.map = texture(pattern, base, id.length * 557);
      const rk = real && REAL_OF[id], tl = rk ? REAL[rk][1] : tile;
      m.onBeforeCompile = shader => {
        const R = m.userData.real;
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 flWorld; varying vec3 flNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 flPos=vec4(position,1.0);\n#ifdef USE_INSTANCING\n flPos=instanceMatrix*flPos;\n#endif\nflWorld=(modelMatrix*flPos).xyz; flNormal=normal;');
        let f = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 flWorld; varying vec3 flNormal;' + (R ? '\n' + GLSL_NOISE : ''));
        if (!R) f = f.replace('#include <map_fragment>', `#ifdef USE_MAP\nvec3 flN=abs(flNormal); vec2 flUV=flN.y>0.5?flWorld.xz:(flN.x>0.5?flWorld.zy:flWorld.xy);\nvec4 sampledDiffuseColor=texture2D(map,flUV/${tl.toFixed(2)});\ndiffuseColor*=sampledDiffuseColor;\n#endif`);
        else {
          const asp = (m.map.userData.aspect || 1).toFixed(3), bt = new THREE.Color(base);
          f = f.replace('#include <map_fragment>', `vec3 flN=abs(flNormal); vec2 flUV=flN.y>0.5?flWorld.xz:(flN.x>0.5?flWorld.zy:flWorld.xy);\nvec2 flT=flUV/${tl.toFixed(2)}*vec2(1.0,${asp});\nvec4 flS=texture2D(map,flT);\nfloat flMac=0.82+0.36*flV(flUV*0.11)*0.6+0.36*flV(flUV*0.037+7.0)*0.4;\ndiffuseColor.rgb*=pow(flS.r,2.2)*1.64*flMac;`)
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+(flS.g-0.8)*0.55,0.05,1.0);')
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 flE = vec2(1.0 / ${(m.map.image && m.map.image.width) || 1024}.0, 1.0 / ${(m.map.image && m.map.image.height) || 1024}.0);
  float flHu = texture2D(map, flT + vec2(flE.x, 0.0)).b - texture2D(map, flT - vec2(flE.x, 0.0)).b, flHv = texture2D(map, flT + vec2(0.0, flE.y)).b - texture2D(map, flT - vec2(0.0, flE.y)).b;
  vec3 flU = flN.y > 0.5 ? vec3(1.0, 0.0, 0.0) : (flN.x > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)), flVv = flN.y > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec3 flW = inverseTransformDirection(normal, viewMatrix); flW = normalize(flW - ${BUMP[rk].toFixed(2)} * (flHu * flU + flHv * flVv)); normal = normalize((viewMatrix * vec4(flW, 0.0)).xyz); }`);
        }
        shader.fragmentShader = f;
      };
      m.customProgramCacheKey = () => `fl-world-uv-${tl}-${m.userData.real ? 'real' : 'proc'}`;
      m.userData.fl = { tile: tl, bump: rk ? BUMP[rk] : 0 };   // read by rsrender.js: the same world-space tiling in WGSL
      if (rk && typeof document !== 'undefined' && document.documentElement.dataset.quality !== 'low') {
        const t = realTexture(REAL[rk][0]); t.userData.ready.then(ok => { if (!ok) return; m.userData.real = true; m.color.set(base); m.map = t; m.needsUpdate = true; });
      }
    }
    if (id === 'glass') { m.transparent = true; m.opacity = .32; m.depthWrite = false; m.side = THREE.DoubleSide; }
    if (id === 'windowlit') { m.emissive.set('#b68a57'); m.emissiveIntensity = .18; }
    if (id === 'lamp') { m.emissive.set('#ffe1b1'); m.emissiveIntensity = .6; }
    mats[id] = m;
  }
  return mats;
}
export { materialDefs as FL_MATERIAL_DEFS, makeMaterials as makeFLMaterials };
