import fs from 'node:fs';
import {deflateSync} from 'node:zlib';
import * as THREE from 'three';
import {initSync, Tracer} from '../assets/engine/trace/n0trace.js';
import {buildGroup} from '../src/model/three.js';
import {encodePNG} from '../src/model/png.js';
import {gatherScene} from '../src/render-scene.js';
import {load} from '../src/film/load.js';
import {LIGHTS, finishOf, jewelryRig} from '../src/render3d.js';

export function traceModel(result, {width=768, height=width, samples=32, bounces=6,
  light='Studio', az=35, el=30, fov=35, exposure=0, aperture=0, focus=1,
  floor=true, transparent=false, denoise=true}={}) {
  for (const [key,n,min,max] of [['width',width,64,4096],['height',height,64,4096],
    ['samples',samples,1,2048],['bounces',bounces,1,16]]) {
    if (!Number.isInteger(n) || n<min || n>max) throw Error(key+' must be an integer from '+min+' to '+max);
  }
  if (width*height>9000000 || !(fov>=5 && fov<=110 && Math.abs(el)<90 && aperture>=0 && aperture<=0.1 && focus>0 && focus<=3))
    throw Error('Use ≤9 MP, fov 5–110, elevation inside ±90°, aperture 0–0.1 and focus (0,3].');
  const L = LIGHTS[light];
  if (!L?.h) throw Error('Choose Studio, Soft, Sky, Sunset, Jewelry or Night.');
  const holder = buildGroup(THREE,result);
  const sphere = new THREE.Box3().setFromObject(holder).getBoundingSphere(new THREE.Sphere());
  if (!(sphere.radius>0)) throw Error('Empty model.');
  // Normalize scale for the tracer epsilon, including millimetre projects.
  holder.position.copy(sphere.center).multiplyScalar(-1/sphere.radius);
  holder.scale.divideScalar(sphere.radius);
  const rad=Math.PI/180, angle=Math.atan(Math.tan(fov*rad/2)*Math.min(1,width/height));
  const dist=1.03/Math.sin(angle);
  const position=new THREE.Vector3().setFromSphericalCoords(dist,(90-el)*rad,az*rad);
  const scene=gatherScene({THREE,S:{objs:[{holder}]},camera:{position}}, {floor:floor&&!transparent});
  const sun=(L.sunCol||[1,.97,.92]).map(c=>c*L.sun*(light==='Night'?.25:1));
  scene.env=new Float32Array([...L.h,...L.z,...L.g,L.k,...(L.sunDir||[.45,.8,.4]),...sun,1.2]);
  scene.lights=light==='Jewelry' ? jewelryRig(THREE,scene.box,position) : new Float32Array();
  initSync({module:fs.readFileSync(new URL('../assets/engine/trace/n0trace_bg.wasm',import.meta.url))});
  const t=new Tracer(width,height);
  try {
    load(t,scene);
    t.set_camera(new Float32Array([...position.toArray(),0,0,0,0,1,0,fov,dist*aperture,dist*focus]));
    t.set_max_bounces(bounces);
    t.set_rows(new Uint32Array([0,height]));
    for (let i=0;i<samples;i++) { t.render_rows(0,height); t.finish_pass(); }
    const rgba=t.grade(denoise,new Float32Array(finishOf(light,{exposure},0,L.ev)));
    if (transparent) {
      const depth=t.depth_map();
      for (let i=0;i<depth.length;i++) rgba[4*i+3]=Math.round(255*(1-Math.min(1,depth[i]/1e9)));
    }
    return {png:encodePNG(rgba,width,height,deflateSync,4),width,height,samples,bounces,light,triangles:scene.triangles};
  } finally { t.free(); }
}
