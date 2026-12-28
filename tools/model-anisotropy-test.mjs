import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {evaluate,toGLB,renderGeometry} from '../src/model/index.js';
import {bake} from '../src/model/surfaces.js';
import {makeSurfaceTangents,anisotropicGGX,rotatedFrame} from '../src/model/anisotropy.js';
import {photo,createPhotoRegionRenderer} from '../src/model/photo.js';
import {inspectionReport} from '../src/model/inspection.js';
import {buildGroup} from '../src/model/three.js';

const src=extra=>`plate=superquad(.42,.64,.1,round_v=.6,round_h=.8,segs=46)|mat("satin","#b3b7bb",metallic=1,roughness=.26${extra?', '+extra:''})`;
const checked=s=>{const r=evaluate(s);assert.equal(r.ok,true,JSON.stringify(r.errors));return r;};
const glbJSON=b=>{const l=new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(12,true);return JSON.parse(new TextDecoder().decode(b.subarray(20,20+l)));};
const renderG=r=>renderGeometry(r.parts[0].mesh,38,{materials:r.materials,unit:r.unit});
const opts={width:220,height:250,aa:1,az:9,el:8,span:.75,floor:false,target:[0,0,0]};
const lit=r=>photo(r,opts).rgb;
const dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
const avgDelta=(a,b)=>a.reduce((s,v,k)=>s+Math.abs(v-b[k]),0)/a.length;

test('validated bounded authored strength and angle; explicit zero stays byte-identical',()=>{
  for(const s of ['anisotropy=1.1','anisotropy=-.1','anisotropy_angle=90','anisotropy=.5,anisotropy_angle=361','anisotropy=.9,grain="wrong"'])assert.equal(evaluate(src(s)).ok,false,s);
  const a=checked(src('')), b=checked(src('anisotropy=0,anisotropy_angle=45'));
  assert.deepEqual(a.materials,b.materials); assert.deepEqual(toGLB(a),toGLB(b));
  assert.deepEqual(lit(a),lit(b));
  const m=checked(src('anisotropy=.82,anisotropy_angle=-45,grain="y"')).materials[1];
  assert.equal(m.anisotropy,.82); assert.equal(m.anisotropyRotation,135*Math.PI/180); assert.equal(m.anisotropyGrain,'y');assert.equal(m.pattern,undefined);
});

test('real tangents are unit, perpendicular, and valid for rounded, flat and mixed surfaces',()=>{
  for(const code of [src('anisotropy=.75,anisotropy_angle=32'),
    's=material("dir","#909399",anisotropy=.85)\nx=box(.8,.5,.04)|mat("oak")|paint(front,s)',
    'x=sphere(.3,segs=32)|mat("brushed steel",anisotropy=.6,grain="y")']){
    const r=checked(code),g=renderG(r),t=makeSurfaceTangents(g,r.materials);
    assert.equal(t.length/4,g.normals.length/3);
    for(let i=0;i<t.length/4;i++){
      const tangent=[...t.slice(i*4,i*4+3)],n=[...g.normals.slice(i*3,i*3+3)];
      assert.ok(tangent.every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...tangent)-1)<2e-6);assert.ok(Math.abs(dot(tangent,n))<2e-6);assert.ok([1,-1].includes(t[i*4+3]));
    }
  }
  const a=checked(src(''));assert.equal(makeSurfaceTangents(renderG(a),a.materials),null);
});

test('glTF exports optional KHR material and explicit tangent attribute even without textures',async()=>{
  const r=checked(src('anisotropy=.82,anisotropy_angle=35,grain="y"')),b=toGLB(r,{textures:false}),j=glbJSON(b),p=j.meshes[0].primitives[0],m=j.materials[p.material],tAcc=j.accessors[p.attributes.TANGENT];
  assert.deepEqual(j.extensionsUsed,['KHR_materials_anisotropy']);assert.equal(j.extensionsRequired,undefined);
  assert.equal(m.extensions.KHR_materials_anisotropy.anisotropyStrength,.82);
  assert.equal(m.extensions.KHR_materials_anisotropy.anisotropyRotation,35*Math.PI/180);
  assert.equal(tAcc.type,'VEC4');assert.equal(tAcc.count,j.accessors[p.attributes.NORMAL].count);
  assert.equal(j.images,undefined);
  globalThis.ProgressEvent??=class ProgressEvent {constructor(type,args){this.type=type;Object.assign(this,args)}};
  const imported=await new Promise((res,rej)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',res,rej));
  const a=buildGroup(THREE,r,{textureSize:64,edges:false}).children[0],c=imported.scene.children[0];
  assert.ok(a.material.isMeshPhysicalMaterial&&c.material.isMeshPhysicalMaterial);
  assert.equal(a.material.anisotropy,c.material.anisotropy); assert.equal(a.material.anisotropyRotation,c.material.anisotropyRotation);
  assert.deepEqual(a.geometry.getAttribute('tangent').array,c.geometry.getAttribute('tangent').array);
  const old=glbJSON(toGLB(checked(src(''))));
  assert.equal(old.extensionsUsed,undefined);assert.equal(old.meshes[0].primitives[0].attributes.TANGENT,undefined);
});

test('patterned maps maintain exact pixels; angle does not repaint a surface',()=>{
  const a=checked(src('pattern="brushed",scale=.24,bump=.000025,grain="y"')),
    b=checked(src('pattern="brushed",scale=.24,bump=.000025,grain="y",anisotropy=.8,anisotropy_angle=30'));
  assert.deepEqual(bake(a.materials[1],64),bake(b.materials[1],64));
  const g=buildGroup(THREE,b,{textureSize:64,edges:false}).children[0];
  assert.ok(g.material.normalMap&&g.material.roughnessMap);
  assert.equal(g.material.anisotropy,.8);assert.ok(g.geometry.attributes.tangent);
  const j=glbJSON(toGLB(b,{textureSize:64}));assert.ok(j.materials[0].normalTexture);
  assert.ok(j.materials[0].pbrMetallicRoughness.metallicRoughnessTexture);
});

test('analytic lobe rotates and preserves invariant base channels; actual CPU pixels change direction',()=>{
  const n=[0,0,1],t=[1,0,0],b=[0,1,0],h=[Math.sin(.27),0,Math.cos(.27)],base=.27,st=.8;
  const d=anisotropicGGX(base,st,n,t,b,h),e=anisotropicGGX(base,st,n,b,t,h);assert.ok(d>e*20);
  const f=rotatedFrame(n,t,1,Math.PI/2);
  assert.ok(Math.abs(anisotropicGGX(base,st,n,f.t,f.b,h)-e)<1e-10);
  const a=checked(src('')),x=checked(src('anisotropy=.82,anisotropy_angle=0')),y=checked(src('anisotropy=.82,anisotropy_angle=90'));
  assert.ok(avgDelta(lit(a),lit(x))>1.5);assert.ok(avgDelta(lit(x),lit(y))>3);
  for(const mode of ['albedo','roughness','metallic','normal','depth']) assert.deepEqual(photo(a,{...opts,mode}).rgb,photo(x,{...opts,mode}).rgb,mode);
});

test('rotated instances keep authored local UV with polygon order intact and export direction metadata',()=>{
  const s='assembly a()\n part=box(1,.6,.04)|mat("metal","#a2a5a7",metallic=1,anisotropy=.82,anisotropy_angle=25,grain="y")\nend\nplate=a()';
  const A=checked(s),B=checked(s+'|rot(0,90,0)'),C=checked(s+'|scale(-1,1,1)');
  const camera={width:232,height:144,aa:1,orthographic:true,target:[0,0,0],span:.72,el:0,az:0,mode:'uv',floor:false};
  const a=photo(A,camera).rgb,b=photo(B,{...camera,az:90}).rgb,c=photo(C,camera).rgb;
  assert.ok(avgDelta(a,b)<.02);
  // Local UV diagnostics reflect with geometry, not world-axis re-projection.
  let mirror=0;for(let y=0;y<144;y++)for(let x=0;x<232;x++)for(let k=0;k<3;k++)mirror+=Math.abs(a[(y*232+x)*3+k]-c[(y*232+231-x)*3+k]);
  assert.ok(mirror/a.length<.02);
  const m=inspectionReport(A).parts[0].materials[0].anisotropy;
  assert.deepEqual(m,{strength:.82,angle_deg:25,frame:'local_surface_uv',grain:'y'});
  // Render orientation on transformed geometry must never go non-finite.
  assert.equal(photo(B,{...camera,mode:'lit'}).rgb.length,a.length);
});

test('directional surface renders preserve full-frame/tile parity',()=>{
  const r=checked(src('anisotropy=.8,anisotropy_angle=25')),
    o={...opts,width:200,height:160},a=photo(r,o).rgb,fn=createPhotoRegionRenderer(r,o);
  const b=fn({x:0,y:0,width:100,height:160}).rgb,c=fn({x:100,y:0,width:100,height:160}).rgb,d=new Uint8Array(a.length);
  for(let y=0;y<160;y++){d.set(b.subarray(y*300,(y+1)*300),y*600);d.set(c.subarray(y*300,(y+1)*300),y*600+300);}
  // The alpha test scene has no contact overlap; the full and tiled render
  // should be exactly equal when requesting normal halo size.
  assert.ok(avgDelta(a,d)<.1);
});

test('directional finish composes with localized wear maps without changing their baked channels',()=>{
  const w='weather="scuffs",wear=.72,wear_atlas=[1.1,.75],wear_zones=[[.2,.78,.18,.2,1]],wear_depth=.00002,grain="y",coat=.45,coat_rough=.06,pattern="brushed",scale=.22,bump=.00002';
  const a=checked('part=box(1,.6,.04)|mat("m","#8e959a",metallic=.82,roughness=.23,'+w+')'),
    b=checked('part=box(1,.6,.04)|mat("m","#8e959a",metallic=.82,roughness=.23,'+w+',anisotropy=.75,anisotropy_angle=25)');
  assert.deepEqual(bake(a.materials[1],64),bake(b.materials[1],64));
  const j=glbJSON(toGLB(b,{textureSize:64})),p=j.meshes[0].primitives[0],m=j.materials[p.material];
  assert.ok(m.extensions.KHR_materials_anisotropy&&m.extensions.KHR_materials_clearcoat);assert.ok(p.attributes.TANGENT>=0);assert.equal(j.textures[m.normalTexture.index].sampler,1);
  const old=photo(a,{...opts,mode:'albedo'}).rgb,newer=photo(b,{...opts,mode:'albedo'}).rgb;
  assert.ok(avgDelta(old,newer)<.02);
});

test('combined connected normal policy and anisotropic finish agree in exported and interactive buffers',async()=>{
  const r=checked(src('anisotropy=.82,anisotropy_angle=32,grain="y"')+'|surface_normals("angle",crease=45)');
  const g=renderG(r),t=makeSurfaceTangents(g,r.materials);
  for(let i=0;i<t.length/4;i++){
    const a=[...t.slice(i*4,i*4+3)],n=[...g.normals.slice(i*3,i*3+3)];
    assert.ok(Math.abs(Math.hypot(...a)-1)<2e-6);
    assert.ok(Math.abs(dot(a,n))<2e-6);
  }
  const bytes=toGLB(r,{textures:false});
  globalThis.ProgressEvent??=class ProgressEvent {constructor(type,args){this.type=type;Object.assign(this,args)}};
  const imported=await new Promise((res,rej)=>new GLTFLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'',res,rej));
  const a=buildGroup(THREE,r,{textureSize:64,edges:false}).children[0],b=imported.scene.children[0];
  for(const key of ['position','normal','tangent']) assert.deepEqual(a.geometry.getAttribute(key).array,b.geometry.getAttribute(key).array,key);
  // glTF UV origin is top-left; the native Three texture buffer is bottom-left.
  const nativeUV=a.geometry.getAttribute('uv').array;
  assert.deepEqual(Float32Array.from(nativeUV,(v,i)=>i%2?1-v:v),b.geometry.getAttribute('uv').array);
  assert.ok(photo(r,{...opts,mode:'lit'}).rgb.some(v=>v!==0));
});
