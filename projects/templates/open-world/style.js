// What a spray shop can do to any car: colour, finish, wrap, wheels, glass. Rules first (clean, price), then how it is drawn. Every pattern is laid over the body in the car's own metres.
import * as THREE from 'three';
export const COLOURS = { bone: ['Bone', 0xece6d6], chalk: ['Chalk', 0xf4f4f1], silver: ['Silver', 0xa9aeb1], slate: ['Slate', 0x4b545b], coal: ['Coal', 0x15171a], brick: ['Brick', 0x9c2f22], red: ['Signal red', 0xb51f1c], rust: ['Rust', 0x9a4a1f], amber: ['Amber', 0xd98a1c], sun: ['Sunflower', 0xe3b521], olive: ['Olive', 0x5d6336], fynbos: ['Fynbos', 0x3d6b4d], pine: ['Pine', 0x173c30], sea: ['Sea green', 0x2f7f7b], sky: ['Karoo sky', 0x6f9fc4], royal: ['Royal', 0x1f4391], night: ['Midnight', 0x121f3d], plum: ['Plum', 0x4d2445], rose: ['Protea', 0xc0687a], cocoa: ['Cocoa', 0x4b3327] };
export const FINISH = { gloss: ['Gloss', 0, [.28, .62, 1], 1], metal: ['Metallic', 220, [.24, .92, 1], 1.15], satin: ['Satin', 180, [.5, .45, .35], .55], matte: ['Matte', 260, [.82, .08, 0], .12] };
export const WRAP = { none: ['None', 0], stripes: ['Racing stripes', 240], two: ['Two-tone', 280], band: ['Side band', 220], camo: ['Bush camo', 360], checks: ['Checks', 300], rings: ['Indigo rings', 480], sunset: ['Karoo bands', 420] };
export const RIMS = { stock: ['Standard', 0, null], black: ['Black', 160, 0x141516], white: ['White', 160, 0xeeeeea], bronze: ['Bronze', 260, 0x7d5a2e], gold: ['Gold', 340, 0xb38b34], red: ['Red', 200, 0xa3241c] };
export const GLASS = { stock: ['Standard', 0, 0x0e1a20, .72], dark: ['Dark', 180, 0x07090b, .9], black: ['Blacked out', 260, 0x020303, .985], bronze: ['Bronze', 200, 0x2b1a0b, .82] };
export const PAINT_FEE = 350, PARTS = { colour: COLOURS, second: COLOURS, finish: FINISH, wrap: WRAP, rims: RIMS, glass: GLASS };
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export function clean(s) { const o = {}; for (const [k, T] of Object.entries(PARTS)) o[k] = own(T, s?.[k]) ? s[k] : k === 'colour' ? null : k === 'second' ? 'chalk' : Object.keys(T)[0]; return o; }
/* what going from one look to another costs: only what changed */
export function price(a, b) { a = clean(a); b = clean(b); let n = 0; if (b.colour && a.colour !== b.colour) n += PAINT_FEE; if (b.wrap !== 'none' && a.second !== b.second) n += 90; for (const k of ['finish', 'wrap', 'rims', 'glass']) if (a[k] !== b[k]) n += PARTS[k][b[k]][1] || 60; return n; }
export const mend = D => D ? Math.round((100 - D.hp) * 9 + Math.abs(D.toe || 0) * 6000) : 0;

const HEAD = `varying vec3 vSty; uniform vec3 uTwo; uniform int uWrap; uniform float uShine;
float sH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1,0)),f.x),mix(sH(i+vec2(0,1)),sH(i+vec2(1,1)),f.x),f.y);}
float sE(float d){float w=max(fwidth(d),.0015);return 1.-smoothstep(-w,w,d);}
vec3 sty(vec3 c,vec3 p){ float h=p.y+.8;
  if(uWrap==1){ return mix(c,uTwo,sE(abs(abs(p.x)-.23)-.12)*step(.5,h)); }
  if(uWrap==2){ return mix(uTwo,c,sE(.86-h)); }
  if(uWrap==3){ float y=.68+.05*p.z; return mix(mix(c,uTwo,sE(abs(h-y)-.075)),uTwo,sE(abs(h-y+.13)-.016)); }
  if(uWrap==4){ vec2 q=vec2(p.z*1.7+p.x*.6,h*2.6+p.x*.9); float n=sN(q)*.65+sN(q*2.3+7.)*.35; return n>.58?uTwo:n<.36?c*.35:c; }
  if(uWrap==5){ vec2 q=floor(vec2(p.z*4.4+20.,h*4.4)); float k=mod(q.x+q.y,2.)*step(p.z+h*.5,-.1); return mix(c,uTwo,k); }
  if(uWrap==6){ vec2 g=vec2(p.z,h+abs(p.x)*.9)*3.6; vec2 a=fract(g)-.5; float r=length(a); vec2 e=fract(g+.5)-.5; float d=min(min(abs(r-.33)-.022,abs(r-.16)-.016),length(e)-.04); return mix(vec3(.018,.034,.13),vec3(.86,.88,.9),sE(d)); }
  if(uWrap==7){ float z=h*6.4+abs(fract(p.z*1.35)-.5)*1.5,b=mod(floor(z),4.); return b<1.?c:b<2.?vec3(.62,.2,.06):b<3.?vec3(.86,.55,.14):vec3(.93,.86,.7); }
  return c; }
`;
const KEYS = Object.keys(WRAP);
/* paint the car that is being driven. Its material keeps the reflections of carfinish.js. */
export function applyStyle(car, style) {
  const s = clean(style), m = car.bodyMat; car.style = s; if (s.colour) m.color.setHex(COLOURS[s.colour][1]); const [r, me, cc] = FINISH[s.finish][2]; m.roughness = r; m.metalness = me; m.clearcoat = cc;
  if (!m.userData.sty) { const U = m.userData.sty = { uTwo: { value: new THREE.Color() }, uWrap: { value: 0 }, uShine: { value: 1 }, uStyInv: { value: new THREE.Matrix4() } }, before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (sh, R) => { before.call(m, sh, R); Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 vSty; uniform mat4 uStyInv;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvSty=(uStyInv*modelMatrix*vec4(transformed,1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=sty(diffuseColor.rgb,vSty);').replace('float fr=paint*(', 'float fr=uShine*paint*('); }; m.customProgramCacheKey = () => key() + 'sty'; m.needsUpdate = true; }
  const U = m.userData.sty; U.uTwo.value.setHex(COLOURS[s.second][1]); U.uWrap.value = KEYS.indexOf(s.wrap); U.uShine.value = FINISH[s.finish][3];
  const seen = car.parts ||= (() => { const rims = [], glass = []; for (const w of car.wheels) w.traverse(o => { if (!o.isMesh || Array.isArray(o.material)) return; const c = o.material.color; if (c && c.r + c.g + c.b > .75 && o.material.metalness > .3) rims.push([o, o.material]); }); car.mesh.traverse(o => { if (o.isMesh && o.material?.isMeshPhysicalMaterial && o.material.transparent) glass.push(o.material); }); return { rims, glass: [...new Set(glass)] }; })();
  for (const [o, was] of seen.rims) { if (s.rims === 'stock') { o.material = was; continue; } const n = o.material === was ? o.material = was.clone() : o.material; n.color.setHex(RIMS[s.rims][2]); n.metalness = .55; n.roughness = .32; } for (const g of seen.glass) { g.color.setHex(GLASS[s.glass][2]); g.opacity = GLASS[s.glass][3]; } return s;
}
/* the pattern stays put on the body while the car moves: called where the car is posed */
export function carry(car) { const U = car.bodyMat?.userData.sty; if (!U || !U.uWrap.value) return; car.mesh.updateWorldMatrix(true, false); U.uStyInv.value.copy(car.mesh.matrixWorld).invert(); }
