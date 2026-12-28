// Small, local Room models. Keep navigation clear and reserve the central aisle for the lift.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import { ROOF } from './homeplan.js';

// name, floor contact in suite coordinates, maximum height, footprint, heading
export const furnishings = [
  ['boombox',-5.5,1.07,-4.85,.38,.76,.17],
  ['ceramic_vase_01',-3.0,1.07,-4.7,.38,.32,0],
  ['../core/props/sofa.glb',-4.0,0,1.3,.86,2.24,Math.PI/2],
  ['../core/props/sofa.glb',-2.2,0,-1.45,.86,2.24,0],
  ['../core/props/table.glb',2.6,0,6.5,.76,2.0,0],
  ['../core/props/chair.glb',2.0,0,5.75,.96,.6,0],
  ['../core/props/chair.glb',3.2,0,5.75,.96,.6,.15],
  ['../core/props/chair.glb',2.0,0,7.25,.96,.6,Math.PI],
  ['../core/props/chair.glb',3.2,0,7.25,.96,.6,Math.PI-.2],
  ['throw_pillows_01',-2.75,.46,-1.55,.36,.6,.2],
  ['potted_plant_01',-6.0,0,-3.1,1.5,1.0,.6],
  ['potted_plant_02',6.2,0,-3.25,1.1,.8,1.2],
  ['gamepad',-1.83,.49,1.04,.1,.23,-.6],
  ['cassette_player',-1.1,.49,1.75,.16,.3,.2],
  ['alarm_clock_01',2.8,.65,-7,.24,.28,.45],
  ['binder_notebook',5.6,.91,3.25,.07,.32,2.9],
  ['portable_cassette_player',3.5,.91,3.6,.12,.19,.3],
  ['wooden_stool_01',4.4,0,2.34,.64,.6,0],
  ['wicker_basket_01',5.05,.0,.3,.3,.42,0],
  ['potted_plant_02',-5.9,0,-1.8,1.53,1.24,0],
  ['spray_paint_bottles',-5.77,.88,.6,.31,.42,.24],
  ['vintage_video_camera',-5.77,.88,1.49,.4,.64,1.35],
  ['filmstrip_projector_8mm',-5.77,.88,2.3,.42,.63,1.65],
  ['book_encyclopedia_set_01',-5.77,.14,1.5,.48,.97,1.57],
];
// Exact native CLI dimensions in metres, with a local proxy present while assets load.
// These locations match ROOF.solid, not a separate inferred collision footprint.
export const roofFurnishings = [
  {id:'01-lus-chaise',size:[.745,.987,1.75],sites:[-2.9,-1.3,1.3,2.9].map(x=>[x,17,0])},
  {id:'02-sill-table',size:[.46,.487,.46],sites:[[-2.1,16.75,0],[2.1,16.75,0]]},
  {id:'03-lig-cage-lantern',size:[.278,.594,.278],sites:[[-4.65,11.2,0],[4.65,11.2,0],[-4.65,15.15,0],[4.65,15.15,0]]},
  {id:'04-kloof-aloe-bowl',size:[.626,.861,.626],sites:[[-8.1,11.2,0],[8.1,11.2,0]]},
];
function release(root) {
  const geometry=new Set(),materials=new Set(),textures=new Set();
  root.traverse(node=>{if(node.geometry)geometry.add(node.geometry);for(const mat of [].concat(node.material||[])){materials.add(mat);for(const v of Object.values(mat))if(v?.isTexture)textures.add(v);}});
  for(const g of geometry)g.dispose();for(const mat of materials)mat.dispose();for(const t of textures)t.dispose();
}
function fallback(id){
  const g=new THREE.Group(),material=(color,metalness=0,roughness=.8)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
  const bronze=material(0x55534b,.7,.38),linen=material(0xd6cebc),olive=material(0x6b7563),stone=material(0xcfbdaa),ceramic=material(0xb68068),soil=material(0x786451),leaf=material(0x4f7767),opal=material(0xe8bc73);
  // Only materials actually used by this fallback are retained; release unused ones now.
  const used=new Set();const mesh=(geo,m,x,y,z,rx=0,ry=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);o.castShadow=o.receiveShadow=true;g.add(o);used.add(m);return o;};
  const box=(x,y,z,w,h,d,m,rx=0)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,rx),cyl=(x,y,z,r1,r2,h,m)=>mesh(new THREE.CylinderGeometry(r1,r2,h,16),m,x,y,z);
  if(id.startsWith('01')){
    for(const x of [-.32,.32]){box(x,.025,0,.055,.05,1.75,bronze);for(const z of [-.73,.65])box(x,.16,z,.05,.26,.05,bronze);box(x,.28,-.24,.05,.06,1.29,bronze);}
    box(0,.35,-.295,.745,.125,1.17,linen);box(0,.64,.43,.745,.11,.8,linen,-.91);box(0,.84,.575,.44,.105,.24,olive,-.91);
  } else if(id.startsWith('02')){cyl(0,.047,0,.18,.19,.094,stone);cyl(0,.25,0,.115,.14,.32,stone);cyl(0,.443,0,.23,.23,.088,stone);cyl(0,.388,0,.224,.224,.012,bronze);}
  else if(id.startsWith('03')){box(0,.026,0,.278,.052,.278,bronze);box(0,.477,0,.278,.05,.278,bronze);for(const x of [-.112,.112])for(const z of [-.112,.112])box(x,.257,z,.02,.408,.02,bronze);cyl(0,.253,0,.082,.082,.33,opal);}
  else {cyl(0,.195,0,.313,.20,.39,ceramic);cyl(0,.365,0,.267,.267,.022,soil);for(let i=0;i<12;i++){const a=i*Math.PI*2/12,h=.39+(i%3)*.045;const blade=mesh(new THREE.ConeGeometry(.045,h,4),leaf,.095*Math.cos(a),.48+h*.24,.095*Math.sin(a));blade.rotation.z=-.52*Math.cos(a);blade.rotation.x=.52*Math.sin(a);}}
  for(const m of [bronze,linen,olive,stone,ceramic,soil,leaf,opal])if(!used.has(m))m.dispose();
  g.name='Roof fallback '+id;return g;
}
// One load/decode per authored model, instanced static meshes. A failed model
// never clears its visible fallback or collision. A late result after leaving is disposed.
function dressRoof(props,loader,isClosed){
  const slots=roofFurnishings.map(({id,size,sites})=>({id,size,groups:sites.map(([x,z,yaw])=>{const slot=new THREE.Group();slot.position.set(x,ROOF.deck,z);slot.rotation.y=yaw;slot.name='Roof slot '+id;slot.add(fallback(id));props.add(slot);return slot;})}));
  if(!loader)return;
  for(const slot of slots)(async()=>{
    let source;try{
      const loaded=await loader.loadAsync('assets/world/penthouse/'+slot.id+'.glb');source=loaded.scene;
      if(isClosed()){release(source);return;}
      const b=new THREE.Box3().setFromObject(source),size=b.getSize(new THREE.Vector3());
      if(![...size.toArray(),...b.min.toArray()].every(Number.isFinite)||size.toArray().some((v,i)=>v<=0||v>slot.size[i]+.025))throw Error('Roof asset exceeds reserved dimensions');
      const center=b.getCenter(new THREE.Vector3());source.position.add(new THREE.Vector3(-center.x,-b.min.y,-center.z));source.updateMatrixWorld(true);
      // These four files are static authored meshes. Batch each shared material
      // geometry across its placements; no per-lounger draw-call multiplication.
      const instances=new THREE.Group();instances.name=slot.id;
      source.traverse(o=>{
        if(!o.isMesh)return;
        if(o.isSkinnedMesh||Array.isArray(o.material))throw Error('Expected static single-material roof asset');
        const mesh=new THREE.InstancedMesh(o.geometry,o.material,slot.groups.length);mesh.name=o.name;
        for(let i=0;i<slot.groups.length;i++){const dest=slot.groups[i];dest.updateMatrix();mesh.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(dest.matrix,o.matrixWorld));}
        mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;instances.add(mesh);
      });
      if(!instances.children.length)throw Error('Empty roof asset');
      props.add(instances);
      for(const dest of slot.groups){const prev=dest.children[0];prev.removeFromParent();release(prev);}
      // Instances own the shared mesh resources; teardown deduplicates them.
    }catch(error){if(source)release(source);if(!isClosed())console.warn('Suite model unavailable',slot.id,error);}
  })();
}
export function dressSuite(group) {
  const loader=typeof document==='undefined'?null:new GLTFLoader(), queue=furnishings.slice();
  const props=new THREE.Group();props.name='Suite furnishings';group.add(props);
  let closed=false;
  dressRoof(props,loader,()=>closed);
  if(!loader)return ()=>{closed=true;props.removeFromParent();release(props);};
  async function worker(){
    while(!closed && queue.length){
      const [id,x,y,z,height,width,yaw]=queue.shift();
      try {
        const {scene}=await loader.loadAsync(id.endsWith('.glb')?'assets/'+id.slice(3):'assets/room-props/'+id+'/model.gltf');
        if(closed){release(scene);return;}
        scene.rotation.y=yaw;
        const bounds=new THREE.Box3().setFromObject(scene), size=bounds.getSize(new THREE.Vector3());
        scene.scale.multiplyScalar(Math.min(height/size.y,width/Math.max(size.x,size.z)));
        bounds.setFromObject(scene);
        const center=bounds.getCenter(new THREE.Vector3());
        scene.position.add(new THREE.Vector3(x-center.x,y-bounds.min.y,z-center.z));
        scene.name=id;scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});props.add(scene);
      } catch(error){console.warn('Suite model unavailable',id,error);}
    }
  }
  worker();worker();
  return ()=>{closed=true;props.removeFromParent();release(props);};
}
