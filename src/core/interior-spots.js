// Actual placed spotlights, capped shadow atlas allocations by the existing quality policy.
// Keep the fixture geometry independent of spotlight direction/target. All state is in
// ordinary entity records (the editor, level export, undo/play and reload already use them).
import * as THREE from 'three';
import {field} from './schema.js';
export const SPOT_ITEM=['light.spot','Spot light','Gameplay',{}];
export function registerInteriorSpot(E){
 E.register('light.spot',{label:'Spot light',category:'Gameplay',components:['model','light'],schema:[
  field('color','color',{default:'#ffd5a5',label:'Colour'}),field('intensity','number',{min:0,max:400,step:4,default:42,label:'Intensity'}),
  field('height','number',{min:.2,max:12,step:.1,default:2.75,label:'Mount height'}),field('angle','number',{min:10,max:75,step:1,default:32,label:'Half cone (degrees)'}),
  field('tilt','number',{min:0,max:85,step:1,default:12,label:'Tilt from down (degrees)'}),field('range','number',{min:1,max:32,step:.5,default:9,label:'Range (m)'}),
  field('penumbra','number',{min:0,max:1,step:.05,default:.36,label:'Soft edge'}),field('shadow','bool',{default:true,label:'Cast shadows (bounded)'}),
 ],build(r){
  const p=r.parameters,g=new THREE.Group(),light=new THREE.SpotLight(p.color,p.intensity,p.range,p.angle*Math.PI/180,p.penumbra,2),tilt=p.tilt*Math.PI/180;
  light.position.set(0,p.height,0);light.target.position.set(0,p.height-Math.cos(tilt),Math.sin(tilt));light.shadow.mapSize.set(1024,1024);light.shadow.camera.near=.05;light.shadow.bias=-.00012;light.shadow.normalBias=.025;
  light.userData.interiorSpot=true;light.userData.wantShadow=!!p.shadow;light.castShadow=false;light.visible=p.intensity>0;g.add(light,light.target);
  const fixture=new THREE.Group();fixture.position.copy(light.position);fixture.rotation.x=-tilt;
  const shell=new THREE.Mesh(new THREE.CylinderGeometry(.11,.145,.14,16),new THREE.MeshStandardMaterial({color:'#333638',roughness:.45,metalness:.3}));shell.position.y=.078;
  const disk=new THREE.Mesh(new THREE.CylinderGeometry(.115,.115,.022,16),new THREE.MeshBasicMaterial({color:new THREE.Color(p.color).multiplyScalar(p.intensity>0?1.65:.12)}));disk.position.y=-.006;fixture.add(shell,disk);g.add(fixture);
  return {object:g,colliders:()=>[],dispose(){shell.geometry.dispose();shell.material.dispose();disk.geometry.dispose();disk.material.dispose();light.shadow.map?.dispose();light.shadow.dispose?.();}};
 }});
}
const cache=new WeakMap(),point=new THREE.Vector3();
export function applyInteriorSpotBudget(app,camera,policy){
 const E=app.entities;if(!E?.recs)return;let q=cache.get(E);if(!q||q.rev!==E.rev){const list=[];for(const [id,r] of E.recs)if(r.prefab==='light.spot')E.rt.get(id)?.object.traverse(o=>{if(o.isSpotLight&&o.userData.interiorSpot)list.push(o);});q={rev:E.rev,list};cache.set(E,q);}
 // By the chosen quality only. A slow moment must never take a lamp's shadow away while you are looking at it.
 const n=policy.lampShadows??(policy.compose?2:0);
 const ranked=q.list.filter(l=>l.intensity>0).map(l=>{l.getWorldPosition(point);return [l,point.distanceToSquared(camera.position)-(l.visible?1:0)];}).sort((a,b)=>a[1]-b[1]).slice(0,policy.compose?6:3).map(v=>v[0]),visible=new Set(ranked),chosen=new Set(ranked.filter(l=>l.userData.wantShadow).slice(0,n));
 for(const l of q.list){l.visible=visible.has(l);const v=chosen.has(l);if(l.castShadow!==v){l.castShadow=v;if(!v){l.shadow.map?.dispose();l.shadow.map=null;}else l.shadow.needsUpdate=true;}}
}
