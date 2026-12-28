import fs from 'node:fs';
import {deflateSync} from 'node:zlib';
import * as THREE from 'three';
import {initSync, Tracer} from '../assets/engine/trace/n0trace.js';
import {buildGroup} from '../src/model/three.js';
import {encodePNG} from '../src/model/png.js';
import {gatherScene} from '../src/render-scene.js';
import {load} from '../src/film/load.js';
import {LIGHTS, finishOf, jewelryRig} from '../src/render3d.js';

import {movieSink} from './film/movie.mjs';
import {sky} from '../src/film/sky.js';
import path from 'node:path';

function prepare(result, {width=768, height=width, samples=32, bounces=6,
  light='Studio', az=35, el=30, fov=35, exposure=0, aperture=0, focus=1,
  floor=true, transparent=false, denoise=true, zoom=1, glow=false, shutter=0}={}) {
  for (const [key,n,min,max] of [['width',width,64,4096],['height',height,64,4096],
    ['samples',samples,1,2048],['bounces',bounces,1,16]]) {
    if (!Number.isInteger(n) || n<min || n>max) throw Error(key+' must be an integer from '+min+' to '+max);
  }
  if (width*height>9000000 || !(fov>=5 && fov<=110 && Math.abs(el)<90 && aperture>=0 && aperture<=0.1 && focus>0 && focus<=3))
    throw Error('Use ≤9 MP, fov 5–110, elevation inside ±90°, aperture 0–0.1 and focus (0,3].');
  const L = LIGHTS[light];
  if (!(zoom>=.2&&zoom<=8&&shutter>=0&&shutter<=1)) throw Error('Zoom 0.2–8, shutter 0–1');
  if (!L?.h&&!L?.time) throw Error('Choose Studio, Soft, Sky, Sunset, Jewelry, Night, Day, Golden hour, Overcast, Dusk or Starlight.');
  const holder = buildGroup(THREE,result,{edges:false});
  const sphere = new THREE.Box3().setFromObject(holder).getBoundingSphere(new THREE.Sphere());
  if (!(sphere.radius>0)) throw Error('Empty model.');
  // Normalize scale for the tracer epsilon, including millimetre projects.
  holder.position.copy(sphere.center).multiplyScalar(-1/sphere.radius);
  holder.scale.divideScalar(sphere.radius);
  const rad=Math.PI/180, angle=Math.atan(Math.tan(fov*rad/2)*Math.min(1,width/height));
  const dist=1.03/zoom/Math.sin(angle);
  // Author in metres. Camera, light positions and radii use the same
  // normalization as the geometry. Compensate for inverse square falloff.
  const local=xyz=>new THREE.Vector3(...xyz).sub(sphere.center).divideScalar(sphere.radius);
  const target=result.target?local(result.target):new THREE.Vector3();
  const eye=(a,e)=>new THREE.Vector3().setFromSphericalCoords(dist,(90-e)*rad,a*rad).add(target);
  const position=eye(az,el);
  const scene=gatherScene({THREE,S:{objs:[{holder}]},camera:{position}}, {floor:floor&&!transparent});
  if (!scene) throw Error('No visible geometry');
  if (L.time) {
    const atmosphere=sky({time:L.time,weather:L.weather,stars:L.stars});
    scene.sky=new Float32Array(atmosphere.sky);
    scene.fog=new Float32Array(atmosphere.fog);
  } else {
    const sun=(L.sunCol||[1,.97,.92]).map(c=>c*L.sun*(light==='Night'?.25:1));
    scene.env=new Float32Array([...L.h,...L.z,...L.g,L.k,...(L.sunDir||[.45,.8,.4]),...sun,1.2]);
  }
  const lamps=(result.lights||[]).flatMap(l=>[
    ...local(l.at).toArray(),...l.color.map(v=>v*l.power/sphere.radius**2),0,-1,0,-2,-2,l.radius/sphere.radius
  ]);
  scene.lights=light==='Jewelry'?jewelryRig(THREE,scene.box,position,lamps):new Float32Array(lamps);
  initSync({module:fs.readFileSync(new URL('../assets/engine/trace/n0trace_bg.wasm',import.meta.url))});
  const t=new Tracer(width,height);
  try {
    load(t,scene);
    t.set_max_bounces(bounces);
    t.set_rows(new Uint32Array([0,height]));
  } catch(e) { t.free(); throw e; }
  let metered;
  function render(angle=az,elevation=el,focal=focus,step=0) {
    const pos=eye(angle,elevation);
    t.set_camera(new Float32Array([...pos.toArray(),...target.toArray(),0,1,0,fov,dist*aperture,dist*focal]));
    if (shutter) {
      const motion=eye(angle+step*shutter,elevation).sub(pos);
      t.set_camera_motion(new Float32Array([...motion.toArray(),0,0,0]));
    }
    t.reset();
    t.render(samples);
    // Meter once per shot to prevent exposure pumping during an orbit.
    const ev=L.time?(metered??=t.auto_exposure(.18)):L.ev;
    const rgba=t.grade(denoise,new Float32Array(finishOf(light,{exposure,glow},0,ev)));
    if (transparent) {
      const depth=t.depth_map();
      for (let i=0;i<depth.length;i++) rgba[4*i+3]=Math.round(255*(1-Math.min(1,depth[i]/1e9)));
    }
    return rgba;
  }
  return {render,close:()=>t.free(),info:{width,height,samples,bounces,light,triangles:scene.triangles}};
}

export function traceModel(result,options) {
  const job=prepare(result,options);
  try {
    const {width,height}=job.info;
    return {png:encodePNG(job.render(),width,height,deflateSync,4),...job.info};
  } finally { job.close(); }
}

// Keep the mesh acceleration structures and textures resident for every frame.
export async function traceMovie(result,out,options) {
  const {fps=24,seconds=4,orbit=360,az=35,el=30,focus=1,endEl=el,endFocus=focus,force=false}=options;
  const frames=Math.round(seconds*fps);
  if (!Number.isInteger(fps)||fps<1||fps>60||frames<2||frames>3600||Math.abs(endEl)>=90||!(endFocus>0&&endFocus<=3)||options.transparent)
    throw Error('Use 1–60 fps, 2–3600 frames, valid focus/elevation and an opaque background.');
  if (!force && fs.existsSync(out)) throw Error('Output already exists: '+out);
  const job=prepare(result,options);
  let dir,sink;
  try {
    const {width:w,height:h}=job.info;
    if(w%2||h%2) throw Error('Use even movie dimensions');
    dir=fs.mkdtempSync(path.join(path.dirname(out),'.n0-film-'));
    const tmp=path.join(dir,'output.mp4');
    sink=await movieSink(tmp,{w,h,fps,frames});
    const loop=orbit%360===0 && el===endEl && focus===endFocus;
    const step=orbit/(loop?frames:frames-1);
    for(let i=0;i<frames;i++){
      const u=i/(frames-1), ease=u*u*(3-2*u);
      await sink.write(job.render(az+i*step,el+(endEl-el)*ease,focus+(endFocus-focus)*ease,i===frames-1&&!loop?0:step));
    }
    await sink.end(); sink=null;
    if(force) fs.renameSync(tmp,out); else fs.linkSync(tmp,out);
    return {...job.info,frames,fps,seconds:frames/fps};
  } finally {
    job.close(); sink?.cancel?.();
    if(dir) fs.rmSync(dir,{recursive:true,force:true});
  }
}
