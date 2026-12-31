import test from 'node:test';import assert from 'node:assert/strict';import {glassFresnel,WINDOW_OPTICS} from '../src/core/glazing-optics.js';import {tileMaterial} from '../projects/templates/open-world/buildings.js';import {facadeFinish} from '../projects/templates/open-world/finish.js';
test('double-pane dielectric effective Fresnel stays bounded, increases toward grazing, no metallic hack',()=>{
 assert.equal(glassFresnel(1),.075);assert.equal(glassFresnel(0),1);let last=0;for(let i=100;i>=0;i--){const x=glassFresnel(i/100);assert.ok(Number.isFinite(x)&&x>=last&&x<=1);last=x;}
 assert.equal(glassFresnel(2),.075);assert.equal(glassFresnel(-1),1);
});
test('native material hooks only affect the glass facade path, after native direct and PMREM specular are evaluated',()=>{
 const f={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:['common','clipping_planes_fragment','color_fragment','roughnessmap_fragment','metalnessmap_fragment','lights_physical_fragment','opaque_fragment','emissivemap_fragment','normal_fragment_maps'].map(k=>'#include <'+k+'>').join('\n')};
 const g=structuredClone(f),m=tileMaterial({windows:true});m.onBeforeCompile(g);
 assert.equal(g.uniforms.uWindowOptics,WINDOW_OPTICS);assert.ok(g.fragmentShader.includes('material.specularColorBlended=mix('));assert.ok(g.fragmentShader.includes('paneRoom+reflectedLight.directSpecular+reflectedLight.indirectSpecular*paneSky'));assert.ok(g.fragmentShader.includes('n0RoomBox('));assert.match(facadeFinish,/if\(uPhoto>\.5&&uWindowOptics>\.5&&!door&&!solid&&!shut&&ck.x<\.5\)/);
 const ground=structuredClone(f);tileMaterial().onBeforeCompile(ground);assert.equal(ground.uniforms.uWindowOptics,undefined);assert.ok(!ground.fragmentShader.includes('paneMask'));
});
