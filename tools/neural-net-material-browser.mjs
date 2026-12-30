import {browser} from './neural-net-play.mjs';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {dirname} from 'node:path';
import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {place} from './projects/templates/neural-net/places.js';
import {Paint} from './projects/templates/neural-net/paint.js';
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(960,540);renderer.shadowMap.enabled=true;document.body.style.margin='0';document.body.append(renderer.domElement);const paint=new Paint(renderer);paint.size(960,540);const camera=new THREE.PerspectiveCamera(56,960/540,.08,300);
window.witness=async()=>{const P=place('street');await P.streetArt.ready;const m=P.scene.getObjectByName('news-kiosk');if(!m)throw Error('missing native kiosk');
  const at=[4.8,1.7,-10.2],target=[7.7,1.05,-12.4];camera.position.set(...at);camera.lookAt(...target);P.update(.016,5,{});paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,camera);
  return {at,target,tri:m.geometry.attributes.position.count/3,bounds:new THREE.Box3().setFromObject(m).min.toArray().concat(new THREE.Box3().setFromObject(m).max.toArray()),stats:P.streetArt.stats,materials:[].concat(m.material).map(m=>({type:m.type,metal:m.metalness,rough:m.roughness})),groups:m.geometry.groups.length};
};
`;
const opt={stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false};
const base=process.env.MATERIAL_BASE_REPO||process.cwd(),ref=process.env.MATERIAL_BASE_REF||'0e855ff';
const changed=(await build(opt)).outputFiles[0].contents;
const baseline=(await build({...opt,plugins:[{name:'prior-cel',setup(b){b.onLoad({filter:/\/street-art\.js$/},a=>({contents:execFileSync('git',['-C',base,'show',ref+':projects/templates/neural-net/street-art.js'],{encoding:'utf8'}),loader:'js',resolveDir:dirname(a.path)}));}}]})).outputFiles[0].contents;
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/'||f==='/baseline')return r.setHeader('Content-Type','text/html').end('<script type="module" src="'+(f==='/'?'./after.js':'./before.js')+'"></script>');if(f==='/after.js'||f==='/before.js')return r.setHeader('Content-Type','text/javascript').end(f==='/after.js'?changed:baseline);if(!/^\/neural\/[a-zA-Z0-9_./-]+$/.test(f)||f.includes('..'))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.glb')?'model/gltf-binary':f.endsWith('.json')?'application/json':'application/octet-stream');r.end(await readFile('assets'+f));}catch{r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:960,h:540});
try{const url='http://127.0.0.1:'+s.address().port;
const a=await b.page(url+'/baseline','typeof witness==="function"'),d=await a.eval('return await witness()');await a.shot('/tmp/nn-material-before.jpg');await a.close();
const c=await b.page(url,'typeof witness==="function"'),n=await c.eval('return await witness()');await c.shot('/tmp/nn-material-after.jpg');await c.close();
assert.deepEqual(d.at,n.at);assert.deepEqual(d.target,n.target);assert.equal(d.tri,n.tri);d.bounds.forEach((p,i)=>assert.ok(Math.abs(p-n.bounds[i])<1e-5));assert.deepEqual(d.stats,n.stats);assert.ok(n.materials.length>1&&n.materials.every(m=>m.type==='MeshStandardMaterial'));assert.ok(new Set(n.materials.map(m=>m.rough)).size>1);assert.ok(n.groups<=32);console.log('matched Sulphur',d,n);
}finally{await b.close();s.close();}
