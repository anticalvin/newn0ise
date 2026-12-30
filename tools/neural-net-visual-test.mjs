import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { softClockParts, clockDeformation } from '../projects/templates/neural-net/soft-clock.js';
import { readFileSync } from 'node:fs';
test('draped clock uses matching rim/face and separated, finite hands',()=>{
 for(const [r,d] of [[.2,[0,1,.02]],[1.35,[.8,.6,.98]],[.95,[.9,-.42,.27]],[.42,[-.6,.8,.12]]]){
  const parts=softClockParts(r,d), face=parts.find(p=>p.name==='dial').geometry, rim=parts.find(p=>p.name==='trim').geometry;
  const ray=new THREE.Raycaster(), mesh=new THREE.Mesh(face,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));mesh.updateMatrixWorld(true);
  let triangles=0;for(const {name,geometry:g} of parts){const p=g.getAttribute('position'),idx=g.index.array;triangles+=idx.length/3;for(const v of p.array)assert.ok(Number.isFinite(v),name);
   for(let i=0;i<idx.length;i+=3){const a=new THREE.Vector3().fromBufferAttribute(p,idx[i]),b=new THREE.Vector3().fromBufferAttribute(p,idx[i+1]),c=new THREE.Vector3().fromBufferAttribute(p,idx[i+2]);assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-24,name+' degenerate')}
   if(name==='hour'||name==='minute'||name.startsWith('marker'))for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);ray.set(new THREE.Vector3(x,r*10,z),new THREE.Vector3(0,-1,0));const h=ray.intersectObject(mesh)[0];assert.ok(h,name+' sits within dial');assert.ok(y-h.point.y>r*.002,name+' clearance '+(y-h.point.y))}
  }
  // The outermost dial ring is exactly the first ring of the trim.
  const pa=face.getAttribute('position'),pb=rim.getAttribute('position');for(let i=0;i<80;i++)for(let j=0;j<3;j++)assert.equal(pa.array[(pa.count-80+i)*3+j],pb.array[i*3+j]);
  assert.ok(triangles<5000,'bounded triangle count '+triangles);parts.forEach(p=>p.geometry.dispose());mesh.material.dispose();
 }
});
test('drape is tangent-continuous at support threshold, not an abrupt crease',()=>{
 const d=clockDeformation(1,[1,0,.2]),a=d([.2,0,0]),b=d([.20001,0,0]),c=d([.19,0,0]);assert.deepEqual(a,[.2,0,0]);assert.ok(Math.abs(b[1])<1e-8);assert.equal(c[1],0);
});
test('print/etch patterns retain derivative smoothing and stop animated grain',()=>{
 const s=readFileSync(new URL('../projects/templates/neural-net/paint.js',import.meta.url),'utf8');
 assert.ok(s.includes('fwidth(x)')&&s.includes('fwidth(g)')&&s.includes('min(900.*px.y,1.)'));
 assert.ok(s.includes('float stable=clamp(p1.x+p1.y,0.,1.)'));assert.ok(!s.includes('smoothstep(dt+.07,dt-.07'));
 assert.ok(s.includes('n.x*hatch')&&s.includes('n.y*hatch')&&s.includes('n.z*hatch'));
});
