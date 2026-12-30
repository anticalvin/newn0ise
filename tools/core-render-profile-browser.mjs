// Held-camera WebGL witness for three actual render paths; no live session, no gameplay mutations.
import {browser} from './neural-net-play.mjs';import {build} from 'esbuild';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {createPost} from './src/core/post.js';
import {renderPolicy,blankLook,streamedLook,legacyBlankLook} from './src/core/render-profile.js';
import {installFilm,FILM} from './src/core/filmtone.js';
import {gradeAt,IDENTITY} from './projects/templates/open-world/identity.js';
import {buildCarModel} from './src/core/carmodel.js';
import {Paint} from './projects/templates/neural-net/paint.js';
import {lampsOf} from './projects/templates/neural-net/light.js';
const W=innerWidth,H=innerHeight,r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;installFilm();document.body.append(r.domElement);
const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(52,W/H,.1,800);s.background=new THREE.Color('#92b4c0');c.position.set(7,2.9,11);c.lookAt(0,.9,-4);c.updateMatrixWorld(true);
const m=(color,roughness=.85,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
const mesh=(g,mat,x,y,z)=>{const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;s.add(o);return o;};
const sand=m('#9e7951'),road=m('#343638',.84),warm=m('#dec6a0'),rock=m('#826a55');
mesh(new THREE.BoxGeometry(500,.3,500),sand,0,-.17,0);mesh(new THREE.BoxGeometry(8,.04,230),road,0,0,-85);
for(let i=0;i<18;i++)mesh(new THREE.BoxGeometry(.10,.008,2.8),warm,0,.026,10-i*7);
for(let i=0;i<28;i++){const x=(i%2?-1:1)*(5.4+(i%5)*1.9),z=9-i*5.3,k=.5+(i%7)*.23;const o=mesh(new THREE.DodecahedronGeometry(1.0,1),rock,x,k*.35-.12,z);o.scale.set(k,k*.68,k*1.33);o.rotation.y=i*2.4;}
for(let i=0;i<8;i++){const k=15+(i%3)*9,o=mesh(new THREE.DodecahedronGeometry(1,1),rock,(i%2?-1:1)*(26+i*16),k*.48,-61-i*19);o.scale.set(k*1.8,k*.75,k);}
const car=buildCarModel('coupe','#7b2631');car.root.position.set(-1,.82,-2);car.root.rotation.y=.14;car.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});s.add(car.root);
const key=new THREE.DirectionalLight('#ffe0b3',2.7);key.position.set(-10,7,-17);key.target.position.set(0,0,-1);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:70});key.shadow.bias=-.00027;key.shadow.normalBias=.025;s.add(key,key.target);s.add(new THREE.HemisphereLight('#c1d9ee','#9d6c46',1.35));
const lamp=mesh(new THREE.BoxGeometry(.22,.2,.08),m('#fff5bd',.5,0,{emissive:'#ffeac1',emissiveIntensity:4}),2.4,1,-3);mesh(new THREE.BoxGeometry(.12,1.4,.12),m('#464743'),2.4,.7,-3);
const dir=key.position.clone().sub(key.target.position).normalize(),env={lightDir:dir,day:.82,p:{cloud:.16}};
const post=createPost({renderer:r,scene:s,camera:c}),paint=new Paint(r);paint.size(W,H);
const orig={on:true,ao:.85,strength:.3,threshold:1.4,radius:.72,vignette:.2,grain:.01,bounce:1,crisp:.45,grade:gradeAt(IDENTITY.capetown,.82,{}),air:{sun:dir,light:[.64,.48,.31],haze:[.22,.29,.38],density:.00025,height:110,floor:0,shafts:.7},sun:{dir,k:.5},lens:null};post.set(orig);
const grade={style:'film',lift:[0,0,0],gain:[1,1,1],vig:[.75,.75,.76],ink:'#10151b',sat:1.04,paint:.4,expo:1};paint.grade(grade);paint.u.t.value=1;paint.lit={sun:key,lamps:lampsOf(s),wet:.03,haze:.0004,air:.0005,shine:true,ao:.8,bounce:.85,lampK:1};
function sample(rt){const gl=r.getContext(),data=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,data);let low=0,hi=0,sum=0,nonblack=0,hash=2166136261;for(let i=0;i<data.length;i+=4){const l=(data[i]+data[i+1]+data[i+2])/3;sum+=l;if(l<10)low++;if(l>245)hi++;if(l>4)nonblack++;hash=Math.imul(hash^data[i]^data[i+1]^data[i+2],16777619);}let invalid=0,halfRead=false;if(rt?.texture.type===THREE.HalfFloatType){try{const a=new Uint16Array(rt.width*rt.height*4);r.readRenderTargetPixels(rt,0,0,rt.width,rt.height,a);for(const x of a)if((x&0x7c00)===0x7c00)invalid++;halfRead=true;}catch(e){console.error('HDR probe',e.message);}}return {mean:sum/(W*H),low:low/(W*H),hi:hi/(W*H),nonblack:nonblack/(W*H),hash,invalid,halfRead,error:gl.getError()};}
window.draw=(route,mode,style='film',reduced=false)=>{
 const p=renderPolicy({route,mode,quality:'high',fine:true,mobile:false,reduced}),tone=r.toneMapping,expected={grade:post.grade,air:post.air,on:post.on,strength:post.strength,ao:post.ao,samples:post.samples};
 if(route==='blank'){post.renderWith(mode==='legacy'?legacyBlankLook():blankLook(p,env),mode==='legacy'?{}:{toneMapping:FILM});}
 else if(route==='streamed'){r.toneMapping=FILM;post.renderWith(streamedLook(post,p));r.toneMapping=tone;}
 else {paint.renderProfile=mode;paint.reducedMedia={matches:reduced};paint.set(style);paint.render(s,c);}
 const out=sample(route==='neural-net'?paint.a:post.passes.readBuffer),restored=Object.keys(expected).every(k=>post[k]===expected[k])&&r.toneMapping===tone;
 return {...out,restored,style:paint.style,profile:mode,wide:paint.u.wideK.value,motion:paint.u.motionK.value};
};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});const s=createServer((q,r)=>{const js=q.url==='/app.js';r.setHeader('Content-Type',js?'text/javascript':'text/html');r.end(js?outputFiles[0].contents:'<style>body{margin:0;overflow:hidden}</style><script type="module" src="./app.js"></script>');});await new Promise(r=>s.listen(0,'127.0.0.1',r));
const phone=process.argv.includes('--phone'),b=await browser({software:true,w:phone?390:960,h:phone?844:540});try{const p=await b.page('http://127.0.0.1:'+s.address().port,'typeof draw==="function"');if(phone){const a=await p.eval('return draw("neural-net","legacy","film")');await p.shot('/tmp/nn-profile-phone-before.jpg');const z=await p.eval('return draw("neural-net","cinematic","film",true)');await p.shot('/tmp/nn-profile-phone-after.jpg');for(const x of [a,z]){assert.ok(x.restored&&x.halfRead&&x.nonblack>.92);assert.equal(x.invalid,0);assert.equal(x.error,0);}assert.equal(a.wide,1);assert.equal(z.wide,0);assert.equal(z.motion,0);console.log('PASS: phone viewport, no broad bloom or animated grain/warp in reduced-motion profile',a,z);}else {for(const route of ['blank','streamed','neural-net']){const a=await p.eval('return draw('+JSON.stringify(route)+',"legacy")');await p.shot('/tmp/nn-profile-'+route+'-before.jpg');const z=await p.eval('return draw('+JSON.stringify(route)+',"cinematic")');await p.shot('/tmp/nn-profile-'+route+'-after.jpg');for(const x of [a,z]){assert.ok(x.restored);assert.ok(x.nonblack>.92&&x.mean>30&&x.mean<235,JSON.stringify(x));assert.ok(x.halfRead);assert.equal(x.invalid,0);assert.equal(x.error,0);}assert.notEqual(a.hash,z.hash,route);console.log(route,a,z);}
 const a=await p.eval('return draw("neural-net","legacy","console2")'),z=await p.eval('return draw("neural-net","cinematic","console2")');assert.equal(a.hash,z.hash,'retro style pixel identity');assert.ok(p.errors.every(e=>!/GL_INVALID|VALIDATE_STATUS|Shader Error/.test(e)),p.errors.join('\n'));console.log('PASS: actual HDR/post and Paint views, restored settings, finite framebuffer, unchanged console2 pixel hash',a.hash);}
}finally{await b.close();s.close();}
