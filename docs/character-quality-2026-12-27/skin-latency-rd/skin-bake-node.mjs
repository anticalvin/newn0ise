// Full-resolution CPU bake fixture: actual packed body and photographic source,
// deterministic Canvas2D substitute using decoded RGBA bytes (no WebGL or browser screenshot).
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'.'),mode=process.argv[3]||'before',N=+(process.argv[4]||1024);
const work=dirname(fileURLToPath(import.meta.url)),req=createRequire(root+'/package.json'),{build}=req('esbuild');
const THREE=await import(root+'/node_modules/three/build/three.module.js');
const original=root+'/src/skinlayers.js',withLip=readFileSync(original,'utf8').includes('lipWeights'),candidate=work+'/src/'+(withLip?'skinlayers.js':'skinlayers-pre-lip.js');
const built=await build({entryPoints:[original],bundle:true,write:false,format:'esm',platform:'node',plugins:[{name:'isolated-overlay',setup(b){b.onLoad({filter:/\/src\/skinlayers\.js$/},args=>mode==='after'&&args.path===original?{contents:readFileSync(candidate,'utf8'),loader:'js',resolveDir:dirname(args.path)}:null)}}]});
const {createSkinLayers}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const A=root+'/assets/human/',M=JSON.parse(readFileSync(A+'human.json')),bin=readFileSync(A+'human.bin');
const P=new Float32Array(bin.buffer,bin.byteOffset+M.base,M.nv*3),V=new Uint16Array(bin.buffer,bin.byteOffset+M.vmap,M.n),I=new Uint16Array(bin.buffer,bin.byteOffset+M.idx,M.nIdx),UV=new Float32Array(bin.buffer,bin.byteOffset+M.uv,M.n*2),BN=new Float32Array(M.nv*3);
let min=Infinity;for(let i=0;i<M.nvBody;i++)min=Math.min(min,P[i*3+1]);
const pos=new Float32Array(M.n*3),nrm=new Float32Array(M.n*3);
for(let t=0;t<I.length;t+=3){const a=V[I[t]]*3,b=V[I[t+1]]*3,c=V[I[t+2]]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of [a,b,c]){BN[k]+=x;BN[k+1]+=y;BN[k+2]+=z;}}
for(let k=0;k<M.nv;k++){const a=k*3,l=Math.hypot(BN[a],BN[a+1],BN[a+2])||1;BN[a]/=l;BN[a+1]/=l;BN[a+2]/=l;}
for(let i=0;i<M.n;i++){const a=V[i]*3;pos.set([P[a]*.1,(P[a+1]-min)*.1,P[a+2]*.1],i*3);nrm.set(BN.subarray(a,a+3),i*3);}
const bones=M.bones.map(m=>({name:m.n,children:[]}));for(let j=0;j<M.bones.length;j++){let p=M.bones[j].p;if(p>=0){bones[j].parent=bones[p];bones[p].children.push(bones[j]);}}
const boneInverses=M.bones.map(b=>{const f=b.h.length,v=[0,0,0];for(const k of b.h)for(let j=0;j<3;j++)v[j]+=P[k*3+j]/f;return new THREE.Matrix4().makeTranslation(-v[0]*.1,-(v[1]-min)*.1,-v[2]*.1);});
const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nrm,3));geo.setAttribute('uv',new THREE.BufferAttribute(UV,2));geo.setIndex(new THREE.BufferAttribute(I,1));
const photo={src:'asset:skin_young_african_male.jpg',width:N,height:N,pixels:new Uint8ClampedArray(readFileSync(work+'/photo-'+N+'.rgba'))};
const tattooPixels=new Uint8ClampedArray(readFileSync(work+'/ink-star.rgba'));
globalThis.ImageData=class{constructor(p,w,h){this.data=p;this.width=w;this.height=h;}};
class Canvas{
 constructor(){this.width=300;this.height=150;this.data=null;this.ctx=new Context(this);}
 getContext(){return this.ctx;}
}
class Context{
 constructor(cv){this.cv=cv;this.fillStyle='#000000';}
 drawImage(src){this.cv.data=new Uint8ClampedArray(src.pixels);}
 fillRect(){const cv=this.cv,a=new Uint8ClampedArray(cv.width*cv.height*4),v=parseInt(this.fillStyle.replace('#',''),16);for(let i=0;i<a.length;i+=4){a[i]=v>>16&255;a[i+1]=v>>8&255;a[i+2]=v&255;a[i+3]=255;}cv.data=a;}
 getImageData(){const cv=this.cv,a=cv.width===256?tattooPixels:cv.data||new Uint8ClampedArray(cv.width*cv.height*4);return new ImageData(new Uint8ClampedArray(a),cv.width,cv.height);}
 putImageData(img){this.cv.data=new Uint8ClampedArray(img.data);}
 clearRect(){} beginPath(){} lineTo(){} moveTo(){} closePath(){} stroke(){} arc(){} fill(){}
}
globalThis.document={createElement:()=>new Canvas()};
const H={body:{geometry:geo},skeleton:{bones,boneInverses},fullIndex:()=>I,measure:{version:0},portrait:{tier:N===2048?'Cinematic':'High',on:true},meta:{ageYears:()=>25},baseSkinImage:()=>photo,S:{skin:'#c98f6a',skinFit:1,age:.5,gender:1,seed:42,hair:{style:'none',color:'#211816'},beard:{style:'none'},tattoos:[],skinx:{pigment:.5,lips:.45,veins:.3,blush:.2}}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const events=[],rows=[];let startKey='';
const key=()=>JSON.stringify([H.S.skin,H.S.skinx.makeup||{},H.S.tattoos||[]]);
const S=createSkinLayers({THREE,H,onStart:()=>{startKey=key();events.push({kind:'start',key:startKey,t:performance.now()});},onChange:b=>{events.push({kind:'commit',key:startKey,t:performance.now(),stat:S.stats()});}});
const digest=cv=>[cv.width,cv.height,createHash('sha256').update(cv.data).digest('hex')],hash=()=>({albedo:digest(S.baked.map.image),rough:digest(S.baked.rough.image)});
const setLip=c=>H.S.skinx={...H.S.skinx,makeup:{...H.S.skinx.makeup,lip:c,lipAmt:c?.7:0}};
const tattoo={place:'chest',design:'star',color:'#15171c',opacity:.9,scale:1,rot:0,dx:0,dy:0};
function timeMonitor(){let last=performance.now();const gaps=[];const h=setInterval(()=>{const n=performance.now();gaps.push(n-last);last=n;},16);return()=>{clearInterval(h);gaps.sort((a,b)=>a-b);return {max:+(gaps.at(-1)||0).toFixed(1),p95:+(gaps[Math.floor(gaps.length*.95)]||0).toFixed(1),n:gaps.length};};}
async function single(label){global.gc?.();const stop=timeMonitor(),e=events.length,t=performance.now();await S.bake();const ms=performance.now()-t,gaps=stop();const o={label,elapsed:+ms.toFixed(1),hash:hash(),stats:S.stats(),events:events.slice(e),gaps};rows.push(o);console.log(label,JSON.stringify({ms:o.elapsed,stats:o.stats,gaps:o.gaps}));}
setLip('#c9707a');await single('coldRose');setLip('#a3202e');await single('warmRed');H.S.tattoos=[tattoo];await single('warmRedTattoo');H.S.tattoos=[];await single('warmRedRemove');
H.S.skin='#967256';await single('newTone');setLip('#6b2a4a');await single('newToneWarmPlum');
H.body.geometry.attributes.position.needsUpdate=true;await single('geometryRevision');
// Restore a different saved-like look while previous cosmetics are mid-bake; test latest-only scheduling.
const e=events.length,t0=performance.now(),stop=timeMonitor();
setLip('#c9707a');S.schedule(0);await sleep(65);
setLip('#a3202e');S.schedule(0);await sleep(15);
setLip('#6b2a4a');H.S.tattoos=[tattoo];S.schedule(0);const wanted=key(),requested=performance.now();
for(let i=0;i<2000;i++){if(events.slice(e).some(v=>v.kind==='commit'&&v.key===wanted))break;await sleep(10);}
const last=events.slice(e).filter(v=>v.kind==='commit').at(-1);if(!last||last.key!==wanted)throw Error('latest request did not commit');
const rapid={lastRequested:+(last.t-requested).toFixed(1),overall:+(last.t-t0).toFixed(1),wanted,last,events:events.slice(e),hash:hash(),gaps:stop(),stats:S.stats()};
const result={mode,N,rig:{bodyVertices:M.n,triangles:M.nIdx/3,fixture:'actual packed neutral base + rest landmark bones, deterministic decoded photograph and tattoo ink mask'},rows,rapid};
writeFileSync(work+'/node-'+(withLip?'':'prelip-')+mode+'-'+N+'.json',JSON.stringify(result,null,2));console.log('rapid',JSON.stringify(rapid));