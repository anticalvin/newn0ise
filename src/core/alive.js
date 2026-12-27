// What the weather and the sun do to a person: skin lets the light through, hair shines along the strand, and rain soaks skin, cloth and hair. Added to the copies each person wears.
// Pores, thread and the fuzz of cloth belong to the character builder (src/portrait.js, src/clothshade.js); this runs after them and draws none of that again.
const COMMON = 'uniform float uSoak;\n';
const PARTS = {
  skin: { rough: 'roughnessFactor=mix(roughnessFactor,.2,uSoak*.75);',
    light: `{ vec3 aV=normalize(vViewPosition), aN=normal; float edge=pow(1.-clamp(dot(aN,aV),0.,1.),3.); vec3 blood=vec3(1.,.30,.16);
#if NUM_DIR_LIGHTS > 0
  vec3 aL=directionalLights[0].direction; float nl=dot(aN,aL), band=smoothstep(-.42,.06,nl)*(1.-smoothstep(.06,.55,nl)), through=pow(clamp(dot(-aL,aV)*.5+.5,0.,1.),4.)*edge; reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*blood*(band*.055+through*.20);
#endif
  reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.10,1.,.95),.8); reflectedLight.indirectDiffuse+=diffuseColor.rgb*blood*edge*dot(reflectedLight.indirectDiffuse,vec3(.33))*.5; }` },
  cloth: { rough: 'diffuseColor.rgb*=1.-.42*uSoak; roughnessFactor=mix(roughnessFactor,.42,uSoak*.8);', light: '' },
  hair: { rough: 'roughnessFactor=mix(roughnessFactor,.24,uSoak*.7);',
    light: `{ vec3 aV=normalize(vViewPosition);
#if NUM_DIR_LIGHTS > 0
  vec3 aL=directionalLights[0].direction, aT=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz-normal*dot((viewMatrix*vec4(0.,1.,0.,0.)).xyz,normal)+1e-4), aH=normalize(aL+aV); float th=dot(aT,aH), s=sqrt(max(0.,1.-th*th)), lit=smoothstep(-.1,.5,dot(normal,aL)); reflectedLight.directSpecular+=directionalLights[0].color*lit*(pow(s,70.)*.030+pow(s,16.)*.05*(diffuseColor.rgb+.05));
#endif
  }` }
};
export const SOAK = { value: 0 };
/* what this part of a person is made of, or null to leave it alone (eyes, teeth, glasses, lashes) */
export const partOf = (mesh, m) => { const k = mesh.userData?.kind; if (k === 'clothes') return 'cloth'; if (k === 'hair') return 'hair'; if (m.skinU) return 'skin'; if (m.eyeU) return null; return !k && m.isMeshPhysicalMaterial && m.sheen > 0 && !(m.transmission > 0) ? 'skin' : null; };
const done = new WeakSet();
export function alive(mesh) {
  for (const m of [].concat(mesh.material)) { const part = m?.isMeshStandardMaterial && !done.has(m) && partOf(mesh, m); if (!part) continue; done.add(m); const P = PARTS[part], before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), was = key();
    m.onBeforeCompile = function (sh, r) { before.call(m, sh, r); sh.uniforms.uSoak = SOAK; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + P.rough).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + P.light); };
    m.customProgramCacheKey = () => was + '|alive-2-' + part; m.needsUpdate = true; }
  return mesh;
}
