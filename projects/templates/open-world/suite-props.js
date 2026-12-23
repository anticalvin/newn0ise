// Small, local Room models. Keep navigation clear and reserve the central aisle for the lift.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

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
  ['potted_plant_02',-5.55,0,3.88,1.53,1.24,0],
  ['spray_paint_bottles',-5.77,.88,.6,.31,.42,.24],
  ['vintage_video_camera',-5.77,.88,1.49,.4,.64,1.35],
  ['filmstrip_projector_8mm',-5.77,.88,2.3,.42,.63,1.65],
  ['book_encyclopedia_set_01',-5.77,.14,1.5,.48,.97,1.57],
];
function release(root) {
  root.traverse(node=>{
    node.geometry?.dispose();
    for(const mat of [].concat(node.material||[])){
      for(const v of Object.values(mat)) if(v?.isTexture) v.dispose();
      mat.dispose();
    }
  });
}
export function dressSuite(group) {
  if(typeof document==='undefined')return ()=>{}; // Geometry-only world checks run in Node.
  const loader=new GLTFLoader(), queue=furnishings.slice();
  const props=new THREE.Group();group.add(props);
  let closed=false;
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
