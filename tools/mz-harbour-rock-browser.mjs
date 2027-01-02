// Native WebGL comparison of existing and shared Film rock geometry on
// identical real mapped harbour instance matrices. No level changes.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const out=process.env.ROCK_OUT||'/tmp/n0-showcase-preview/harbour-rock';await mkdir(out,{recursive:true});
const root=process.env.MZ_MAP_DIR||'data/world/za',meta=JSON.parse(await readFile(root+'/manifest.json','utf8')),fixtures=[['capetown','0_3'],['durban','-2_5']],files=new Map();
for(const [region,key] of fixtures){const b=await readFile(root+'/'+region+'/t_'+key+'.json');assert.equal(createHash('sha256').update(b).digest('hex'),meta.regions[region].tiles[key].sha256);files.set('/tile/'+region,b);}
for(const a of ['city.webp','surfaces-color.webp','surfaces-relief.webp'])files.set('/assets/world/'+a,await readFile('assets/world/'+a));
const entry=`
import * as T from 'three';import {HeightField,terrainGeometry} from './projects/templates/open-world/terrain.js';import {meetDecks,earthworks} from './projects/templates/open-world/roads.js';import {quays} from './projects/templates/open-world/quays.js';import {Decks} from './projects/templates/open-world/decks.js';import {loadSurfaces} from './projects/templates/open-world/ground.js';import {installFilm,FILM} from './src/core/filmtone.js';
if(!await loadSurfaces('/assets/world/surfaces-'))throw Error('actual n0ise surface atlases unavailable');
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);r.shadowMap.enabled=true;r.debug.checkShaderErrors=true;installFilm();r.toneMapping=FILM;r.toneMappingExposure=1;document.body.append(r.domElement);
const cam=new T.PerspectiveCamera(48,innerWidth/innerHeight,.05,2000),M=new T.Matrix4(),V=()=>new T.Vector3();
let scene,rock,original;
window.setup=async region=>{
 scene=new T.Scene();scene.background=new T.Color('#9dbfce');const data=await (await fetch('/tile/'+region)).json(),hf=new HeightField(data);meetDecks(hf,data);earthworks(hf,data);
 const gen=quays({data,hf},new Decks(),()=>true);let q;do q=gen.next();while(!q.done);for(const m of q.value)scene.add(m);rock=q.value.find(m=>m.userData.kind==='mole');if(!rock)throw Error('no mapped mole');
 original={geo:rock.geometry,mat:rock.material};const positions=[];for(let i=0;i<rock.count;i++){rock.getMatrixAt(i,M);positions.push(V().setFromMatrixPosition(M));}
 // Choose a mapped cluster with enough real rocks in the frame. Camera
 // target is the same before/after and fixed for both render paths.
 let target=positions.reduce((a,p)=>p.y>a.y?p:a,positions[0]);const cluster=positions.filter(p=>p.distanceTo(target)<9);target=cluster.reduce((a,p)=>a.add(p),V()).multiplyScalar(1/cluster.length);
 const land=terrainGeometry(hf,new Uint8Array(hf.n*hf.n),2),ground=new T.Mesh(land,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));scene.add(ground);ground.receiveShadow=true;
 const sea=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.MeshStandardMaterial({color:'#386777',roughness:.55}));sea.rotation.x=-Math.PI/2;sea.position.set(500,0,500);scene.add(sea);
 const sun=new T.DirectionalLight('#fff0dc',2.8);sun.position.copy(target).add(new T.Vector3(-18,35,24));sun.target.position.copy(target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=sun.shadow.camera.bottom=-16;sun.shadow.camera.right=sun.shadow.camera.top=16;scene.add(sun,sun.target,new T.HemisphereLight('#d9e7f1','#736659',.9));
 cam.position.copy(target).add(new T.Vector3(4,3,7));cam.lookAt(target);cam.updateMatrixWorld(true);return {region,count:rock.count,target:target.toArray(),meshes:q.value.length};
};
const oldGeo=new T.DodecahedronGeometry(1,0),oldMat=new T.MeshStandardMaterial({color:0x7d776d,roughness:1,flatShading:true});
window.draw=on=>{
 rock.geometry=on?original.geo:oldGeo;rock.material=on?original.mat:oldMat;r.render(scene,cam);r.getContext().finish();const t=[];
 for(let i=0;i<5;i++){const start=performance.now();r.render(scene,cam);r.getContext().finish();t.push(performance.now()-start);}t.sort((a,b)=>a-b);
 const gl=r.getContext();return {triangles:r.info.render.triangles,calls:r.info.render.calls,median:t[2],count:rock.count,gl:gl.getError(),image:r.domElement.toDataURL('image/jpeg',.92).split(',')[1]};
};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:900,height:520,args:['--disable-dev-shm-usage'],request:async(q,res)=>{
 if(q.url==='/w'){res.writeHead(200,{'content-type':'text/html'});res.end('<style>body{margin:0}</style><script type="module" src="/w.js"></script>');return true;}
 if(q.url==='/w.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(outputFiles[0].contents);return true;}
 if(files.has(q.url)){res.writeHead(200,{'content-type':q.url.endsWith('.webp')?'image/webp':'application/json'});res.end(files.get(q.url));return true;}
 return false;
}});
try{
 assert.ok(await b.open('/w','!!window.draw'),JSON.stringify(b.errors));
 for(const [region] of fixtures){
  const setup=await b.eval('window.setup('+JSON.stringify(region)+')',180000);console.log(setup);assert.ok(setup.count>0);
  const results=[];for(const on of [false,true]){const v=await b.eval('window.draw('+on+')',180000);assert.ok(v.image&&v.gl===0,JSON.stringify(v).slice(0,300));await writeFile(out+'/'+region+'-'+(on?'after':'before')+'.jpg',Buffer.from(v.image,'base64'));delete v.image;results.push(v);console.log(region,on,v);}
  const [a,z]=results;assert.equal(a.count,z.count);assert.equal(a.calls,z.calls);assert.ok(z.triangles-a.triangles>=z.count*44&&z.triangles-a.triangles<=z.count*88);
 }
 assert.deepEqual(b.errors,[]);console.log('PASS actual mapped harbour geometry and render coverage');
}finally{b.close();}
