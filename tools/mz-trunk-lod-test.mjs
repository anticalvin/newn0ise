import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {VEHICLES,buildCarModel} from '../src/core/carmodel.js';
import {fleetModel} from '../projects/templates/open-world/traffic-models.js';
import {VEHICLE_CLASSES} from '../src/core/vehclasses.js';
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>new Proxy({measureText:()=>({width:40})},{get:(o,k)=>o[k]||(()=>{})})})};
const ray=new T.Raycaster(),mat=new T.MeshBasicMaterial();
for(const id of ['sedan','sports','taxi','hatch','suv','metro','bakkie','dcab','estate','mpv','exec','citi','courier','van'])test('actual '+id+' rear skin stays covered from far to parked to drivable',()=>{
 const p=VEHICLE_CLASSES[id],v=VEHICLES[p.model],near=fleetModel(id,false),far=fleetModel(id,false,true,near.geometry),m=buildCarModel(p.model);
 m.root.position.y=.86;m.root.updateMatrixWorld(true);
 const proxy=new T.Mesh(near.geometry,mat),dist=new T.Mesh(far.geometry,mat);proxy.updateMatrixWorld(true);dist.updateMatrixWorld(true);
 let covered=0;
 for(let z=-v.L/2+.15;z<-v.L/2+v.L*.22;z+=.1)for(let x=-v.W*.35;x<v.W*.35;x+=.1){
  ray.set(new T.Vector3(x,4,z),new T.Vector3(0,-1,0));
  const a=ray.intersectObject(proxy)[0],b=ray.intersectObject(m.root,true)[0],c=ray.intersectObject(dist)[0];
  if(!a)continue;covered++;
  assert.ok(b&&Math.abs(a.point.y-b.point.y)<.24,'live rear must preserve covered parking top');
  assert.ok(c&&Math.abs(a.point.y-c.point.y)<.24,'far rear must preserve covered parking top');
 }
 assert.ok(covered>75);assert.ok(far.geometry.attributes.position.count<near.geometry.attributes.position.count);
 // Existing operable real trunk is unchanged: it opens and closes at the same hinge.
 const pivot=m.trunk.pivot;assert.equal(m.togglePanel(2),1);for(let i=0;i<120;i++)m.update(1/60);assert.ok(pivot.rotation.x>1.1);
 assert.equal(m.togglePanel(2),0);for(let i=0;i<120;i++)m.update(1/60);assert.ok(Math.abs(pivot.rotation.x)<1e-5);
 console.log(id,covered);
});
