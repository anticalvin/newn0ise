// Production scene bridge -> shipped n0-trace WASM. No browser or remote textures required.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {createRender} from '../src/render3d.js';
import {load} from '../src/film/load.js';
import {initSync, Tracer} from '../assets/engine/trace/n0trace.js';

test('Frosted roughness changes the offline image of a transmitted backdrop', {timeout:30000}, async ()=>{
  initSync({module:await readFile(new URL('../assets/engine/trace/n0trace_bg.wasm',import.meta.url))});
  const width=76,height=48,samples=48;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,width/height,.1,30), target=new T.Vector3(0,.8,0);
  camera.position.set(0,1.05,4.7);camera.lookAt(target);
  const S={objs:[]};
  const mesh=(geo,params,x,y,z)=>{
    const m=new T.Mesh(geo,new T.MeshPhysicalMaterial(params));
    m.position.set(x,y,z);scene.add(m);S.objs.push({holder:m});return m;
  };
  const glass=mesh(new T.SphereGeometry(.77,24,16),{color:0xffffff,metalness:0,roughness:0,transmission:1,ior:1.5},0,.8,0);
  for(let x=-4;x<=4;x++)mesh(new T.BoxGeometry(.275,2,.08),{color:x%2?0x051e3e:0xe1c78e,roughness:.8},x*.28,.95,-1.4);
  const bridge=createRender({THREE:T,scene,camera,controls:{target},S});
  const cam=new Float32Array([...camera.position.toArray(),...target.toArray(),...camera.up.toArray(),camera.fov,0,0]);
  const env=new Float32Array([.4,.46,.5,.2,.26,.4,.04,.05,.06,.9,.45,.8,.4,3.2,3.0,2.8,1.2]);
  function render(roughness){
    glass.material.roughness=roughness;
    const data=bridge.gather(true);
    assert.ok(Math.abs(data.mats[4]-roughness)<1e-6);
    assert.equal(data.mats[8],1,'material remains fully transmissive');
    const tracer=new Tracer(width,height);
    try{
      load(tracer,{...data,env,lights:new Float32Array(0)});tracer.set_camera(cam);
      for(let p=0;p<samples;p++){tracer.render_rows(0,height);tracer.finish_pass();}
      return tracer.image(true,-1);
    } finally { tracer.free(); }
  }
  const clear=render(0), frost=render(.42);
  let changed=0, contrast=0;
  for(let y=16;y<32;y++)for(let x=29;x<47;x++){
    const i=(y*width+x)*4;
    if(Math.abs(clear[i]-frost[i])>5)changed++;
    contrast+=Math.abs(frost[i]-frost[i+4]);
  }
  assert.ok(changed>25,'frosting must change pixels through the glass, not only its material record');
  assert.ok(contrast>80,'the transmitted backdrop still contributes visible detail');
  assert.equal(clear[0],frost[0],'unobstructed sky has not changed');
});
