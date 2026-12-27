// Skin that lets light in, cloth with a weave and a soft edge, hair that shines along the strand; all of them wet in the rain. Added to the materials of a finished person, on the copies each person wears.
// Works on whatever material the character builder made: it only adds to the lit result, so nothing about the shapes, textures or dyes changes.
const COMMON = `uniform float uSoak;
float ah(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float an(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ah(i),ah(i+vec2(1.,0.)),f.x),mix(ah(i+vec2(0.,1.)),ah(i+1.),f.x),f.y); }
`;
const UV = `
#ifdef USE_MAP
  vec2 aUv=vMapUv;
#else
  vec2 aUv=vViewPosition.xy*.2;
#endif
  vec2 aW=fwidth(aUv);`;
const PARTS = {
  skin: { rough: `{ ${UV} float pores=an(aUv*520.), close=1.-smoothstep(.0006,.0022,max(aW.x,aW.y)); roughnessFactor=clamp(roughnessFactor+(pores-.5)*.24*close-.05,.2,1.); roughnessFactor=mix(roughnessFactor,.2,uSoak*.75); diffuseColor.rgb*=1.-(pores-.5)*.07*close; }`,
    light: `{ vec3 aV=normalize(vViewPosition), aN=normal; float edge=pow(1.-clamp(dot(aN,aV),0.,1.),3.); vec3 blood=vec3(1.,.30,.16);
#if NUM_DIR_LIGHTS > 0
  vec3 aL=directionalLights[0].direction; float nl=dot(aN,aL), band=smoothstep(-.42,.06,nl)*(1.-smoothstep(.06,.55,nl)), through=pow(clamp(dot(-aL,aV)*.5+.5,0.,1.),4.)*edge; reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*blood*(band*.055+through*.20);
#endif
  reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.10,1.,.95),.8); reflectedLight.indirectDiffuse+=diffuseColor.rgb*blood*edge*dot(reflectedLight.indirectDiffuse,vec3(.33))*.5; }` },
  cloth: { rough: `{ ${UV} vec2 t=aUv*vec2(620.,620.); float close=1.-smoothstep(.16,.5,max(aW.x,aW.y)*620./3.14); float weave=(sin(t.x)*sin(t.y)*.5+.5), slub=an(aUv*vec2(60.,240.)); diffuseColor.rgb*=1.+(weave-.5)*.22*close+(slub-.5)*.10; diffuseColor.rgb*=1.-.42*uSoak; roughnessFactor=mix(max(roughnessFactor,.78),.42,uSoak*.8); }`,
    light: `{ vec3 aV=normalize(vViewPosition); float edge=pow(1.-clamp(dot(normal,aV),0.,1.),2.6)*(1.-uSoak); vec3 fuzz=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.35)+.018;
#if NUM_DIR_LIGHTS > 0
  float nl=dot(normal,directionalLights[0].direction)*.5+.5; reflectedLight.directDiffuse+=directionalLights[0].color*fuzz*edge*nl*nl*.10;
#endif
  reflectedLight.indirectDiffuse+=fuzz*edge*dot(irradiance,vec3(.33))*.16; }` },
  hair: { rough: 'roughnessFactor=mix(roughnessFactor,.24,uSoak*.7);',
    light: `{ vec3 aV=normalize(vViewPosition);
#if NUM_DIR_LIGHTS > 0
  vec3 aL=directionalLights[0].direction, aT=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz-normal*dot((viewMatrix*vec4(0.,1.,0.,0.)).xyz,normal)+1e-4), aH=normalize(aL+aV); float th=dot(aT,aH), s=sqrt(max(0.,1.-th*th)), lit=smoothstep(-.1,.5,dot(normal,aL)); reflectedLight.directSpecular+=directionalLights[0].color*lit*(pow(s,70.)*.030+pow(s,16.)*.05*(diffuseColor.rgb+.05));
#endif
  }` }
};
export const SOAK = { value: 0 };
/* what this part of a person is made of, or null to leave it alone (eyes, teeth, glasses, lashes) */
export const partOf = (mesh, m) => { const k = mesh.userData?.kind; if (k === 'clothes') return 'cloth'; if (k === 'hair') return 'hair'; return !k && m.isMeshPhysicalMaterial && m.sheen > 0 && !(m.transmission > 0) ? 'skin' : null; };
const done = new WeakSet();
export function alive(mesh) {
  for (const m of [].concat(mesh.material)) { const part = m?.isMeshStandardMaterial && !done.has(m) && partOf(mesh, m); if (!part) continue; done.add(m); const P = PARTS[part], before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), was = key();
    m.onBeforeCompile = function (sh, r) { before.call(m, sh, r); sh.uniforms.uSoak = SOAK; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + P.rough).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + P.light); };
    m.customProgramCacheKey = () => was + '|alive-1-' + part; m.needsUpdate = true; }
  return mesh;
}
