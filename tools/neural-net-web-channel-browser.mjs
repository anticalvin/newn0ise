// Real WebGL Paint shader, bounded synthetic colour/depth target as a regression fixture.
// Not an artwork or in-world screenshot. In-world acceptance captures use Realms + Paint.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {browser} from './neural-net-play.mjs';
const entry=`
import * as THREE from 'three';
import {Paint} from './projects/templates/neural-net/paint.js';
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
document.body.append(renderer.domElement);const paint=new Paint(renderer),scene=new THREE.Scene();
scene.background=new THREE.Color('#404d57');
const color=['#253c4f','#a94736','#5da398','#ded3ae','#8a9960'];
for(let i=0;i<color.length;i++){
 const m=new THREE.Mesh(new THREE.BoxGeometry(.56,1.7,.5),new THREE.MeshBasicMaterial({color:color[i]}));m.position.set((i-2)*.64,0,0);scene.add(m);
}
const camera=new THREE.PerspectiveCamera(52,320/480,.1,35);camera.position.set(0,.3,4.7);camera.lookAt(0,0,0);camera.updateMatrixWorld();
const grade=style=>({style,ink:'#102421',paper:'#dce9b8',gain:[1,1,1],lift:[0,0,0],vig:[.85,.85,.85],expo:1});
window.probe=()=>{paint.size(320,480);const styles=['web-terminal','web-liminal','web-dream'],out=[];
 for(const style of styles){paint.grade(grade(style));paint.lit=null;const snap=t=>{paint.u.t.value=t;paint.render(scene,camera);return renderer.domElement.toDataURL('image/png');};
 const a=snap(0),b=snap(8.125);let opaque=renderer.getContext().getError()===0;
 paint.arrive('photo',new THREE.Vector3(),1);paint.step(.2);snap(0);const crossing=paint.photoStyles.A==='photo'&&paint.photoStyles.B===style&&paint.u.front.value.w>0;
 paint.step(1);const settled=snap(0)===a&&paint.sweep===null&&paint.u.front.value.w===0;
 const old=paint.reducedMedia;paint.reducedMedia={matches:true};paint.arrive('photo',new THREE.Vector3(),1);const calm=paint.sweep===null&&snap(8.125)===a;paint.reducedMedia=old;
 out.push({style,static:a===b,crossing,settled,calm,opaque,bytes:a.length,image:a});}
 return out;};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const server=createServer((req,res)=>{if(req.url==='/')res.setHeader('Content-Type','text/html').end('<script type="module" src="/fixture.js"></script>');else if(req.url==='/fixture.js')res.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);else res.writeHead(404).end();});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await browser({software:true,w:320,h:480});try{const p=await b.page('http://127.0.0.1:'+server.address().port,'typeof probe==="function"');const q=await p.eval('return probe()');assert.equal(q.length,3);assert.equal(new Set(q.map(x=>x.image)).size,3,'channel profiles must render distinctly');for(const {image,...r}of q){console.log(r);assert.ok(r.static&&r.crossing&&r.settled&&r.calm&&r.opaque&&r.bytes>1000);}assert.deepEqual(p.errors,[]);await p.close();}finally{await b.close();server.close();}
