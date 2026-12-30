// Native, opt-in renderer study. Not a game-world save or replacement. All geometry is original.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {evaluate} from '../model/index.js';
import {threeMaterial} from '../model/three.js';
import {applySurfaceDetail} from './surface-detail.js';
import {carMesh} from './carmodel.js';
import {plates} from './plates.js';
const physical=(color,roughness=.6,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const recipe=(name,color,opts)=>{const r=evaluate('part=box(1,1,1)|mat("'+name+'","'+color+'",'+opts+')',{lint:false});if(!r.ok)throw Error(JSON.stringify(r.errors));return r.materials.at(-1);};
const authored=(name,color,opts,rich,detail,size=512)=>{
 const m=recipe(name,color,opts),base=rich?m:{...m,pattern:null,anisotropy:0};
 const out=threeMaterial(THREE,base,size);return rich&&detail?applySurfaceDetail(out,detail,{enabled:true}):out;
};
// Use Model's baked aggregate and cracked surface channels, but confine deep cracks
// to actual repair pockets instead of turning a road into uniformly cracked clay.
function repairAtlas(base,cracked){
 const N=1024, channels=['map','roughnessMap','normalMap'], result={};
 const sm=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
 const wrap=v=>v-Math.floor(v),dist=(a,b)=>Math.min(Math.abs(a-b),1-Math.abs(a-b));
 for(const ch of channels){
   const A=base[ch].image,B=cracked[ch].image,d=new Uint8Array(N*N*4);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const u=(x+.5)/N,v=(y+.5)/N,
      pocket=Math.max(1-sm(.12,1,Math.hypot(dist(u,.04)*4.8,dist(v,.82)*6.5)),1-sm(.1,1,Math.hypot(dist(u,.57)*6.1,dist(v,.22)*4.2))),
      w=sm(.26,.78,pocket + .08*Math.sin(u*58+v*43)*Math.sin(v*63-u*27))*.85,
      a=(Math.floor(wrap(v*9.7)*A.height)*A.width+Math.floor(wrap(u*9.7)*A.width))*4,
      b=(Math.floor(wrap(v*3.2+.19)*B.height)*B.width+Math.floor(wrap(u*3.2+.41)*B.width))*4,k=(y*N+x)*4;
      for(let i=0;i<3;i++)d[k+i]=Math.round(A.data[a+i]*(1-w)+B.data[b+i]*w);
      if(ch==='normalMap'){const q=[0,1,2].map(i=>d[k+i]/127.5-1),l=Math.hypot(...q)||1;for(let i=0;i<3;i++)d[k+i]=Math.round((q[i]/l*.5+.5)*255);}
      d[k+3]=255;
   }
   const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=8;t.colorSpace=ch==='map'?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;result[ch]=t;
 }
 base.map=result.map;base.roughnessMap=base.metalnessMap=result.roughnessMap;base.normalMap=result.normalMap;base.needsUpdate=true;
 return Object.values(result);
}
export function buildSurfaceWitness(rich=true){
 const scene=new THREE.Group(),own=[],materials=[],ownedTextures=[];
 const make=(...args)=>{const m=authored(...args);materials.push(m);return m;};
 const plain=(...a)=>{const m=physical(...a);materials.push(m);return m;};
 const asphalt=make('asphalt','#424645','pattern="granite",color2="#75756e",scale=.8,bump=.0018,roughness=.88',rich,'asphalt',256);
 if(rich){const compacted=authored('road repair','#464645','pattern="cracked",color2="#151819",scale=2.5,bump=.007,roughness=.84',true,null,512);ownedTextures.push(...repairAtlas(asphalt,compacted));compacted.dispose();}
 const pavement=make('concrete','#a29b8b','pattern="concrete",color2="#7b7467",scale=.8,bump=.002,roughness=.91',rich,null,256);
 const lacquer=make('service paint','#326860','pattern="flake",color2="#68a095",scale=.46,bump=.000015,roughness=.34,metallic=.38,coat=.85,coat_rough=.06,coat_micro=[40,40],coat_micro_depth=.00006,weather="chips",wear=.22,wear_seed=19',rich,'lacquer',256);
 const brushed=make('brushed cabinet','#aab1b2','pattern="brushed",scale=.42,bump=.00008,roughness=.4,metallic=1,anisotropy=.55,anisotropy_angle=0',rich,'brushed',256);
 const rubber=make('rubber mat','#303333','pattern="rubbergrain",color2="#4d5151",scale=.27,bump=.0006,roughness=.89',rich,null,256);
 const zinc=make('galvanized frame','#9fa8a7','pattern="zinc",color2="#707c7e",scale=.3,bump=.0001,roughness=.48,metallic=.95',rich,'brushed',256);
 const paint=plain('#d6af66',.85),dark=plain('#242b2c',.83),iron=plain('#333e40',.42,.75),steel=plain('#c3c8c5',.32,1),amber=plain('#ad6736',.37),glass=plain('#5a7b78',.25,.21);
 const mesh=(g,m,x=0,y=0,z=0,into=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;into.add(o);own.push(g);return o;};
 const box=(w,h,d,r,m,x,y,z,into)=>mesh(new RoundedBoxGeometry(w,h,d,4,r),m,x,y,z,into);
 const cylinder=(rt,rb,h,m,x,y,z,into,s=24)=>mesh(new THREE.CylinderGeometry(rt,rb,h,s),m,x,y,z,into);
 const rod=(a,b,r,m,into)=>{const q=new THREE.Vector3(...a),p=new THREE.Vector3(...b),d=p.clone().sub(q);const o=cylinder(r,r,d.length(),m,...q.clone().lerp(p,.5).toArray(),into,20);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;};
 const path=(pts,r,m,into)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));return mesh(new THREE.TubeGeometry(c,48,r,8,false),m,0,0,0,into);};
 const tile=(w,d,m,x,z,y,scale)=>{const g=new THREE.PlaneGeometry(w,d);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/scale,uv.getY(i)*d/scale);const o=mesh(g,m,x,y,z);o.rotation.x=-Math.PI/2;return o;};
 tile(18,16,asphalt,0,0,0,8);tile(18,2.4,pavement,0,-4.8,.12,.8);
 for(let i=-8;i<=8;i++){box(.96,.16,.32,.025,pavement,i,.08,-3.55);box(.67,.009,.065,.004,paint,i*.92,.012,2.7);}
 // Fully modeled curbside maintenance cabinet: raised front trays, rolled trim, vent slots, hinges, latch and pressure indicator.
 const cab=new THREE.Group();cab.position.set(-2.8,0,-2.6);scene.add(cab);
 box(1.15,.13,.64,.035,iron,0,.065,0,cab);box(1.02,1.12,.56,.065,lacquer,0,.69,0,cab);box(1.13,.095,.65,.03,zinc,0,1.28,0,cab);
 box(.87,.66,.055,.04,brushed,0,.79,.309,cab);box(.87,.24,.045,.025,lacquer,0,.27,.309,cab);
 for(let i=0;i<5;i++){box(.62,.027,.015,.007,dark,0,.99-i*.069,.341,cab);box(.62,.015,.027,.006,zinc,0,1.006-i*.069,.351,cab);}
 box(.065,.18,.04,.016,iron,.36,.69,.36,cab);rod([.36,.64,.38],[.36,.76,.38],.014,steel,cab);
 for(const x of [-.37,.37])for(const y of [.49,1.08]){const screw=cylinder(.022,.022,.016,steel,x,y,.35,cab,8);screw.rotation.x=Math.PI/2;box(.025,.004,.003,.001,dark,x,y,.364,cab);}
 box(.22,.10,.008,.012,dark,-.29,.30,.342,cab);box(.19,.068,.01,.008,glass,-.29,.30,.35,cab);
 for(let i=0;i<4;i++)box(.035,.026,.013,.004,i===1?amber:steel,.043+i*.073,.30,.35,cab);
 for(const x of [-.35,.35]){box(.09,.05,.06,.01,iron,x,.46,.34,cab);box(.09,.05,.06,.01,iron,x,.15,.34,cab);}
 path([[.42,1.19,.1],[.68,1.05,.16],[.7,.4,.17],[.58,.18,.55],[.38,.23,.59],[.18,.4,.35]],.035,rubber,cab);
 // Curved protective steel and physical collar joints.
 const rail=new THREE.Group();scene.add(rail);
 path([[-3.75,.13,-2],[-3.75,.65,-2],[-3.66,.83,-2],[-3.51,.89,-2],[-1.92,.89,-2],[-1.78,.83,-2],[-1.69,.65,-2],[-1.69,.13,-2]],.062,zinc,rail);
 for(const x of [-3.75,-1.69]){cylinder(.13,.14,.06,iron,x,.04,-2,rail);for(const s of [-1,1])cylinder(.02,.02,.04,steel,x+s*.084,.075,-2,rail,8);}
 // Detailed drain grate with open slots, not a texture pretending to have openings.
 const grate=new THREE.Group();grate.position.set(-.7,.01,1.45);scene.add(grate);box(.7,.04,.4,.018,iron,0,.025,0,grate);box(.61,.018,.31,.006,dark,0,.047,0,grate);
 for(let i=0;i<10;i++)box(.035,.029,.32,.008,zinc,-.277+i*.061,.058,0,grate);
 // A real vehicle asset, unchanged geometry and mechanical anchors, sitting beside the service bay.
 const plateNext=plates.next;plates.next=.375;let car;try{car=carMesh('#405f78','sports');}finally{plates.next=plateNext;}car.position.set(1.1,.8,-.45);car.rotation.y=-.28;scene.add(car);
 // Sidewall with guides, sign boards and several distinct trim materials.
 box(8,2.85,.24,.045,pavement,0,1.42,-5.8);
 for(let i=-7;i<=7;i++)box(.42,2.6,.07,.018,zinc,(i/2),1.34,-5.63);
 box(2.4,.64,.08,.035,iron,-1.7,2.24,-5.51);
 const card=document.createElement('canvas');card.width=768;card.height=206;const c=card.getContext('2d');c.fillStyle='#202b29';c.fillRect(0,0,768,206);c.strokeStyle='#bba875';c.lineWidth=5;c.strokeRect(9,9,750,188);c.fillStyle='#e8d7ae';c.font='bold 90px sans-serif';c.textAlign='center';c.fillText('F I E L D  /  0 7',384,105);c.font='30px sans-serif';c.fillText('SURFACE SYSTEMS   •   SERVICE BAY',384,159);const t=new THREE.CanvasTexture(card);t.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.MeshBasicMaterial({map:t});materials.push(sign);mesh(new THREE.PlaneGeometry(2.32,.60),sign,-1.7,2.24,-5.46);
 return {group:scene,materials,car,dispose(){const g=new Set(),ms=new Set();scene.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const m of [].concat(o.material||[]))if(m)ms.add(m);});for(const o of g)o.dispose();for(const m of ms)m.dispose();t.dispose();ownedTextures.forEach(x=>x.dispose());scene.removeFromParent();}};
}
