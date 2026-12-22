// Small, local Room models. Keep navigation clear and reserve the central aisle for the lift.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// name, floor contact in suite coordinates, maximum height, footprint, heading
export const furnishings = [
  ['boombox',-6.2,1.09,-4.85,.38,.76,.17],
  ['ceramic_vase_01',-3.3,1.09,-4.7,.38,.32,0],
  ['throw_pillows_01',-3.65,.63,2.64,.43,.78,1.5],
  ['gamepad',-1.83,.49,1.04,.1,.23,-.6],
  ['cassette_player',-1.1,.49,1.75,.16,.3,.2],
  ['alarm_clock_01',3.02,.65,-7,.24,.28,.45],
  ['binder_notebook',6.43,.91,3.25,.07,.32,2.9],
  ['portable_cassette_player',4.3,.91,3.24,.12,.19,.3],
  ['wooden_stool_01',5.45,0,2.34,.64,.6,0],
  ['wicker_basket_01',7.69,0,-4.15,.58,.68,0],
  ['potted_plant_02',-7.52,0,3.84,1.53,1.24,0],
  ['spray_paint_bottles',-7.18,.88,.6,.31,.42,.24],
  ['vintage_video_camera',-7.19,.88,1.49,.4,.64,1.35],
  ['filmstrip_projector_8mm',-7.21,.88,2.3,.42,.63,1.65],
  ['book_encyclopedia_set_01',-7.2,.14,1.5,.48,.97,1.57],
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
        const {scene}=await loader.loadAsync('assets/room-props/'+id+'/model.gltf');
        if(closed){release(scene);return;}
        scene.rotation.y=yaw;
        const bounds=new THREE.Box3().setFromObject(scene), size=bounds.getSize(new THREE.Vector3());
        scene.scale.multiplyScalar(Math.min(height/size.y,width/Math.max(size.x,size.z)));
        bounds.setFromObject(scene);
        const center=bounds.getCenter(new THREE.Vector3());
        scene.position.add(new THREE.Vector3(x-center.x,y-bounds.min.y,z-center.z));
        scene.name=id;props.add(scene);
      } catch(error){console.warn('Suite model unavailable',id,error);}
    }
  }
  worker();worker();
  return ()=>{closed=true;props.removeFromParent();release(props);};
}
