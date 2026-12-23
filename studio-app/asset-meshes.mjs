// Stock 3D objects use the same modeling functions and portable, editable mesh record as the 3D → Studio handoff.
import {revolve,extrude,gearProfile} from '../src/model/shapes.js';
import {renderGeometry} from '../src/model/export.js';
import {encodeSnapshot} from '../src/assetlink/registry.js';

const recipes={
  vessel:{mesh:()=>revolve([[.32,-.72],[.46,-.69],[.64,-.43],[.68,-.16],[.60,.12],[.38,.40],[.26,.54],[.26,.62],[.29,.65],[.29,.70],[.22,.70],[.20,.61],[.21,.52],[.31,.38],[.53,.10],[.60,-.17],[.56,-.39],[.41,-.60],[.27,-.62]],40),
    crease:42,color:'#d3d9cb',roughness:.31,metalness:.04},
  crystal:{mesh:()=>revolve([[0,-.78],[.62,-.20],[.73,.16],[.50,.48],[.27,.65]],6),
    crease:9,color:'#85afa4',roughness:.20,metalness:.42},
  gear:{mesh:()=>extrude(gearProfile(12,.64,.14),.26),
    crease:16,color:'#b69a61',roughness:.28,metalness:.78,tilt:.62}
};
export function meshFor(id,name) {
  const recipe=recipes[id];
  if(!recipe) throw Error('Unknown 3D asset.');
  const {positions,normals,groups}=renderGeometry(recipe.mesh(),recipe.crease);
  const {color,roughness,metalness}=recipe;
  const a=encodeSnapshot({pos:positions,nor:normals,idx:groups[0].indices,name,material:{color,roughness,metalness}});
  if(recipe.tilt) a.transform.rotation[0]=recipe.tilt;
  return a;
}
