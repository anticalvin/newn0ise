// Read-only source/Three diagnostic for the actual Character and game material paths.
// node eyes-lighting-probe.mjs /path/to/newn0ise
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'.');
const require=createRequire(pathToFileURL(join(root,'package.json')));
const T=require('three');
const P=await import(pathToFileURL(join(root,'src/portrait.js')));
const read=n=>readFileSync(join(root,n),'utf8');
const human=read('src/human.js'),fig=read('src/figure.js'),game=read('src/core/builderchars.js');
const between=(s,a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i+a.length);if(i<0||j<0)throw Error('Source changed: '+a);return s.slice(i,j)};
const eyeConfig=between(human,'const mat=new THREE.MeshPhysicalMaterial({map:tex[s].t',';patchEyeShader');
const eye=Function('THREE','tex','s',eyeConfig+';return mat')(T,{L:{t:new T.Texture()}},'L');
const shell=P.corneaMaterial(T);
const fills=[];const old=globalThis.document;
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillStyle:'',fillRect(x,y,w,h){fills.push({style:this.fillStyle,rect:[x,y,w,h]})}})})};
shell.roughnessMap=P.tearMaps(T).rough;globalThis.document=old;
const skin=new T.MeshPhysicalMaterial();
const eyeUniforms={uEye:{value:new T.Vector3(48,17,1)},uPar:{value:1},uSz:{value:new T.Vector2(512,256)}};
P.patchEyeShader(T,eye,eyeUniforms);P.patchSkinShader(T,skin,{});
const material=m=>({roughness:m.roughness,clearcoat:m.clearcoat,clearcoatRoughness:m.clearcoatRoughness,specularIntensity:m.specularIntensity,ior:m.ior,envMapIntensity:m.envMapIntensity,transparent:m.transparent,blending:m.blending,depthWrite:m.depthWrite});
const assemble=m=>{let s={vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader,uniforms:{}};m.onBeforeCompile(s,{});return s.fragmentShader;};
const ee=assemble(eye),skinSource=assemble(skin),eyeClone=eye.clone(),skinClone=skin.clone();
const catchStart=ee.indexOf('vec3 eyeReflection=');const catchEnd=ee.indexOf('#include <opaque_fragment>',catchStart);const catchBlock=ee.slice(catchStart,catchEnd);
const reflectOrder=Object.fromEntries(['reflectedLight.directSpecular*=eyOcc','clearcoatSpecularDirect + clearcoatSpecularIndirect','vec3 eyeReflection='].map(k=>[k,ee.indexOf(k)]));
const exactSetTier=between(human,'function setTier(t){','  /* skin under hair');
const tierResults=[];
for(const t of ['Low','low','High','Cinematic']){
 const PL={tier:'High',on:true,eye:{uPar:{value:1}}};const shells=[{visible:true}];
 Function('PL','portraitSkin','skin','eyes','eyeShells',exactSetTier+';setTier('+JSON.stringify(t)+')')(PL,()=>{},new T.MeshPhysicalMaterial(),{draw(){}},shells);
 tierResults.push({input:t,actual:PL.tier,detail:PL.on,shell:shells[0].visible,parallax:PL.eye.uPar.value});
}
const lights=Function('THREE','envRoom','envSky',between(fig,'const LIGHTS=','let lightName=')+';return LIGHTS')(T,'room','sky');
const lightRows=Object.entries(lights).map(([name,L])=>({name,tone:L.tm===T.NeutralToneMapping?'Neutral':'ACES',exposure:L.ex||1,env:L.ei,hdrEnv:L.ei*(L.hdr?1.5:1),key:L.key,rim:L.rim,fill:L.fill,soft:L.soft||0,cinematicStrip:L.strip?.[3]||0}));
const files=['src/portrait.js','src/human.js','src/figure.js','src/core/builderchars.js','src/core/main.js','src/core/env.js','src/skinlayers.js'];const gitBlob=p=>{let b=readFileSync(join(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
const tone=T.ShaderChunk.tonemapping_pars_fragment;
const diagnostic={three:T.REVISION,files:Object.fromEntries(files.map(p=>[p,gitBlob(p)])),eye:material(eye),cornea:material(shell),tearMap:{fills,colorSpace:shell.roughnessMap.colorSpace,ordinaryRaw:shell.roughness*40/255,tearRaw:0,ordinaryBeforeGeometryFloor:Math.max(.045,shell.roughness*40/255),tearBeforeGeometryFloor:.045},originalHooks:{eye:ee.includes('eyeReflection'),skin:skinSource.includes('rootCover')},clonedHooks:{eye:assemble(eyeClone).includes('eyeReflection'),skin:assemble(skinClone).includes('rootCover'),eyeMaterialRetained:JSON.stringify(material(eye))===JSON.stringify(material(eyeClone)),skinMaterialRetained:JSON.stringify(material(skin))===JSON.stringify(material(skinClone))},reflectOrder,tierResults,gameTierArg:(/setTier\('low'\)/.test(game)?'low':'check source'),lightRows,catchBlock,toneSource:tone.slice(0,tone.indexOf('const mat3 LINEAR_REC2020_TO_LINEAR_SRGB'))+tone.slice(tone.indexOf('vec3 NeutralToneMapping')),colorSource:T.ShaderChunk.colorspace_pars_fragment};
if(!diagnostic.originalHooks.eye||!diagnostic.originalHooks.skin||!catchBlock.includes('outgoingLight+=')||reflectOrder['clearcoatSpecularDirect + clearcoatSpecularIndirect']<0)throw Error('Expected source path changed.');
console.log(JSON.stringify(diagnostic));
