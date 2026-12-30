// A dedicated identity bay. The title preview is not Charlie's stage, and cannot change its game-world scene.
// Physical graphite shells, satin titanium shoulders, a low illuminated datum, and warm controlled key/rim lighting.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {air} from './paint.js';
import {lampsOf} from './light.js';

const V=THREE.Vector3, TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const palette={floor:'#24292c',back:'#131b20',panel:'#243137',shell:'#303b40',edge:'#536067',dark:'#101719',bronze:'#827562',amber:'#edba78',white:'#c8d8d4'};
const rect=(w,h,r,path=new THREE.Shape())=>{
 const a=w/2,b=h/2;path.moveTo(-a+r,-b);path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r);path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b);path.lineTo(-a+r,b);path.quadraticCurveTo(-a,b,-a,b-r);path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b);path.closePath();return path;
};
// Closed beveled cross-section, then a physical recess visible behind the preview avatar.
function framed(w,h,r,width,depth){
 const shape=rect(w,h,r);shape.holes.push(rect(w-width*2,h-width*2,Math.max(.08,r-width),new THREE.Path()));return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.035,bevelThickness:.025,bevelSegments:3,curveSegments:18});
}
const lathe=points=>new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),112);
export function identityStage(){
 const scene=new THREE.Scene(),sky=air(),owned=new Set(),objects=[],measurements=new WeakMap();
 scene.background=new THREE.Color('#10171b');scene.fog=new THREE.Fog('#172025',15,38);
 sky.nnFar.value.set('#131c21');sky.nnHigh.value.set('#223238');sky.nnAir.value.set(11,38,.38);sky.nnShade.value.set('#30434a');sky.nnFill.value.set('#31444a');sky.nnExp.value=1;sky.nnWall.value=0;
 const mat=(color,roughness=.65,metalness=0,extra={})=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});owned.add(m);return m;};
 const graphite=mat(palette.floor,.72,.2),back=mat(palette.back,.66,.18),panel=mat(palette.panel,.52,.3),shell=mat(palette.shell,.44,.65),edge=mat(palette.edge,.34,.78),dark=mat(palette.dark,.8,.1),bronze=mat(palette.bronze,.42,.65);
 const warm=mat('#a88454',.49,.35,{emissive:palette.amber,emissiveIntensity:.48}),soft=mat('#6f8a89',.5,.25,{emissive:palette.white,emissiveIntensity:.25});
 const add=(geometry,material,x,y,z,r=[0,0,0],name='')=>{owned.add(geometry);const o=new THREE.Mesh(geometry,material);o.position.set(x,y,z);o.rotation.set(r[0]||0,r[1]||0,r[2]||0);o.name=name;o.castShadow=true;o.receiveShadow=true;scene.add(o);objects.push(o);return o;};
 const box=(w,h,d,m,x,y,z,r=[0,0,0],radius=.027,name='')=>add(new RoundedBoxGeometry(w,h,d,2,Math.min(radius,w/3,h/3,d/3)),m,x,y,z,r,name);
 const strip=(w,h,d,m,x,y,z,r=[0,0,0])=>{const q=box(w,h,d,m,x,y,z,r,.008,'recessed light');q.castShadow=false;return q;};

 // The lower deck contains shallow actual seams and inset perimeter channels, not decorative glowing floor grid.
 box(20,.25,23,graphite,0,-.14,-2,[],.02,'architectural deck');
 for(const x of [-6.5,-3.25,3.25,6.5]){box(.026,.005,18,dark,x,-.011,-2,[],.002,'floor expansion joint');}
 for(const z of [-7,-3.45,2.9,5.9])box(16,.005,.026,dark,0,-.011,z,[],.002,'floor expansion joint');
 for(const x of [-2.72,2.72]){box(.18,.035,4.8,back,x,.004,.13,[],.009);for(let i=0;i<4;i++)box(.11,.007,.36,bronze,x,.026,-1.7+i*1.22,[],.005,'quiet floor locator');}

 // Full-width rear paneling and actual stepped return walls. Keep the gate-card side calm and lower contrast.
 box(17.5,7.2,.6,back,0,3.39,5.3,[],.075,'rear wall');
 box(15,.34,.46,dark,0,.16,4.91,[],.025,'rear plinth');
 for(const s of [-1,1]){
   box(.45,6.7,12.7,back,s*6.9,3.25,-.3,[0,s*.06,0],.065,'chamber return wall');
   box(5.8,5.1,.38,panel,s*5.01,2.62,4.68,[0,s*.12,0],.07,'flank panel');
   box(2.0,5.4,.28,dark,s*5.25,2.7,4.25,[0,s*.12,0],.045,'recessed flank');
   for(let i=0;i<8;i++){
     const x=s*(3.15+i*.39);
     box(.19,4.95,.48,i%3===0?shell:panel,x,2.65,4.2-(i%2)*.07,[0,s*.12,0],.035,'structural acoustic fin');
   }
   box(.40,5.55,.9,shell,s*2.76,2.72,3.96,[],.08,'vertical load-bearing shoulder');
   box(.07,4.4,.14,edge,s*2.55,2.6,3.49,[],.015,'trim reveal');
   // One restrained illuminated datum per side, physically recessed in the return.
   strip(.026,3.47,.035,s===-1?warm:soft,s*2.48,2.47,3.44);
   box(.11,.11,.17,bronze,s*2.48,.67,3.44,[],.012,'service cap');
   box(.13,.11,.16,edge,s*2.48,4.27,3.44,[],.012,'service cap');
 }
 // Recessed frame around the quiet graphite backdrop. Deep walls communicate real thickness.
 add(framed(5.1,4.94,.61,.22,.29),dark,0,2.72,3.65,[],'inner aperture');
 add(framed(4.93,4.76,.53,.095,.13),shell,0,2.72,3.49,[],'satin aperture shoulder');
 add(framed(4.71,4.56,.43,.044,.075),edge,0,2.72,3.40,[],'finely machined edge');
 box(4.48,4.26,.25,panel,0,2.72,4.33,[],.17,'quiet alcove backplate');
 // Inset vertical tiles give the stage deliberate scale and an understated material rhythm.
 for(let i=0;i<9;i++){
   const x=(i-4)*.48;
   box(.448,3.73,.065,i===4?back:panel,x,2.70,4.15,[],.025,'flush acoustic tile');
   if(i%2===0)box(.014,3.47,.012,dark,x+.24,2.7,4.108,[],.003,'fine join');
 }
 // A recessed overhead gantry and small surface-lit panel. No billboards, lens flare or cyan curtain.
 box(8.0,.32,5.3,dark,0,5.94,2.15,[],.085,'ceiling gantry');
 box(6.1,.18,1.15,shell,0,5.7,1.12,[],.055,'overhead housing');
 strip(4.05,.032,.13,soft,0,5.585,1.08);
 for(const x of [-4.6,4.6]){box(.16,.20,7.3,shell,x,5.62,1.4,[],.018,'ceiling track');strip(.035,.035,4.8,soft,x,5.5,1.05);}

 // The small stage is a real multi-material datum, with layered bevel bands and a thin reflected amber lip.
 add(lathe([[0,.008],[1.50,.008],[1.67,.028],[1.72,.075],[1.72,.115],[1.65,.16],[1.50,.188],[0,.188]]),dark,0,0,0,[],'machined podium base');
 add(lathe([[1.49,.159],[1.66,.13],[1.66,.148],[1.49,.195]]),shell,0,0,0,[],'outer bevel shoulder');
 add(lathe([[0,.188],[1.45,.188],[1.52,.196],[1.52,.206],[0,.206]]),panel,0,0,0,[],'satin non-emissive standing surface');
 add(lathe([[1.53,.168],[1.61,.145],[1.61,.153],[1.53,.181]]),bronze,0,0,0,[],'brushed inset ring');
 const rim=add(new THREE.TorusGeometry(1.545,.008,7,128),warm,0,.191,0,[Math.PI/2,0,0],'subtle amber standing datum');rim.castShadow=false;
 for(const rr of [1.19,1.34]){const a=add(new THREE.TorusGeometry(rr,.0035,5,96),bronze,0,.207,0,[Math.PI/2,0,0],'engraved precision ring');a.castShadow=false;}
 // Unlit tiny locator studs and a physical front serial plaque make the fabrication feel intentional.
 for(let i=0;i<36;i++){const a=i*TAU/36,rr=1.435;box(i%3===0?.05:.024,.006,.012,i%3===0?bronze:edge,Math.sin(a)*rr,.207,Math.cos(a)*rr,[0,a,0],.002,'datum notch');}
 box(.36,.07,.025,edge,0,.092,-1.72,[],.01,'front serial plaque');
 for(let i=0;i<4;i++)box(.017,.015,.009,i===1?warm:dark,-.12+i*.04,.092,-1.736,[],.003,'serial notch');

 // Broad key and soft fill are neutral enough to preserve every existing body tint. The warm edge is spatial, not a color cast.
 scene.add(new THREE.HemisphereLight('#d3dfd9','#3b4246',1.2));
 const sun=(color,k,from,to,shadow=false)=>{const l=new THREE.DirectionalLight(color,k);l.position.set(...from);l.target.position.set(...to);scene.add(l,l.target);if(shadow){l.castShadow=true;l.shadow.mapSize.set(1536,1536);Object.assign(l.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.5,far:16});l.shadow.bias=-.0005;l.shadow.normalBias=.025;l.shadow.radius=3;}return l;};
 const key=sun('#f5e4cf',1.5,[-3.2,4.8,-4.5],[0,1.15,0],true);
 sun('#b9d9df',.62,[3.3,2.8,-3.5],[0,1.1,0]);sun('#efb27c',.9,[-1.8,3.25,3.1],[0,1,0]);
 const point=(c,power,x,y,z,d)=>{const l=new THREE.PointLight(c,power,d,2);l.position.set(x,y,z);scene.add(l);return l;};
 point('#e9ba82',1.25,-2.4,2.65,2.9,5.5);point('#b1d0cf',.75,2.4,2.7,2.9,5.5);
 const stage=new V(0,.206,0),grade={style:'photo',lift:[.007,.009,.010],gain:[1.01,1.025,1.02],vig:[.21,.27,.33],ink:'#111b1d',sat:.97,paint:0.4,expo:1},lit={sun:key,lamps:lampsOf(scene),wet:.02,haze:.0015,air:.0007,shine:true,ao:1,bounce:.65,lampK:.62};
 let disposed=false,last={height:2.05,width:1.42,scale:1};
 function setModel(model,avatar){
   if(!model)return;model.root.position.copy(stage);model.root.updateMatrixWorld(true);
   measurements.set(model,{originalScale:model.root.scale.clone(),measured:false,avatar,frame:{height:clamp(model.height||2.05,.7,3.3),width:clamp((avatar?.r||.35)*2.7,.75,4.6),scale:1}});
 }
 function measure(model){
   if(!model)return last;const state=measurements.get(model);if(!state)return last;
   if(!state.measured){
     let real=false;model.root.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.position?.count>4&&!o.material?.isShaderMaterial)real=true;});
     if(real){
       model.root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model.root),s=b.getSize(new V()),ymin=b.min.y-stage.y,ymax=b.max.y-stage.y;
       if([s.x,s.y,s.z,ymin,ymax].every(Number.isFinite)&&s.y>.12&&Math.max(s.x,s.z)>.08){
         const span=Math.max(s.x,s.z)*1.10,scale=Math.min(1,2.65/span,3.15/Math.max(s.y,ymax));model.root.scale.copy(state.originalScale).multiplyScalar(scale);
         state.frame={height:clamp(Math.max(ymax*scale,s.y*scale),.55,3.15),width:clamp(span*scale,.5,2.65),scale};state.measured=true;
       }
     }
   }
   last=state.frame;return last;
 }
 function frame(camera,model,w,h,t=0,calm=false,available=null){
   const f=measure(model),aspect=w/Math.max(1,h),portrait=w<=760&&aspect<1.15,compact=h<520&&aspect>=1.15,half=Math.tan(camera.fov*Math.PI/360);
   if(available&&typeof available==='object'){
     const {left,right,top,bottom}=available,cy=(top+bottom)/2,cx=(left+right)/2;
     // A complete measured model, including the current animated silhouette.
     // Fit the actual display region using a physical camera offset; no view offset
     // or projection trick, so Paint's depth reconstruction remains unchanged.
     model?.root.updateMatrixWorld(true);
     const b=model?new THREE.Box3().setFromObject(model.root):new THREE.Box3(new V(-f.width/2,stage.y,-f.width/2),new V(f.width/2,stage.y+f.height,f.width/2));
     if(b.isEmpty())b.set(new V(-f.width/2,stage.y,-f.width/2),new V(f.width/2,stage.y+f.height,f.width/2));
     const center=b.getCenter(new V()),s=b.getSize(new V()),margin=.90,usableX=Math.max(.08,(right-left)*margin),usableY=Math.max(.08,(bottom-top)*margin);
     let d=Math.max(2.8,s.y/(2*half*usableY)+s.z*.5,s.x/(2*half*aspect*usableX)+s.z*.5);
     // Exact conservative world-box projection check after the lens is positioned.
     for(let i=0;i<14;i++){
       const x=center.x+(2*cx-1)*d*half*aspect,y=center.y+(2*cy-1)*d*half;
       camera.position.set(x,Math.max(.92,center.y+.24),center.z-d);camera.lookAt(x,y,center.z);camera.updateMatrixWorld(true);
       let good=true;const q=new V();
       for(const X of [b.min.x,b.max.x])for(const Y of [b.min.y,b.max.y])for(const Z of [b.min.z,b.max.z]){q.set(X,Y,Z).project(camera);const px=q.x*.5+.5,py=.5-q.y*.5;if(px<left||px>right||py<top||py>bottom)good=false;}
       if(good)break;d*=1.12;
     }
     return {distance:d,height:f.height,width:f.width,scale:f.scale,portrait};
   }
   const bottom=portrait?clamp(available ?? .465,.14,.465):.805,top=.018;
   const vertical=portrait?(bottom-top)*.78:compact?.57:.61,horizontal=portrait?.73:.42;
   let distance=clamp(Math.max(portrait?4.35:3.45,f.height/(2*half*vertical),f.width/(2*half*aspect*horizontal)),3.35,18);
   const centerY=stage.y+f.height*.51,drift=calm?0:Math.sin(t*.23)*.055;
   const left=portrait?.035:.405,right=.965,maxDist=portrait?18:10.3;
   // Camera is physically offset instead of shifting the projection; Paint reconstructs accurate world positions.
   // A conservative rotated-body envelope handles low, wide fish and spiders as well as human-height bodies.
   for(let attempt=0;attempt<9;attempt++){
     const offset=portrait?0:distance*half*aspect*(compact?.30:.34),cameraY=Math.max(.92,centerY+.28),targetY=portrait?centerY-distance*half*(1-(bottom+top)):centerY-distance*half*.095;
     camera.position.set(offset+drift,cameraY,-distance);camera.lookAt(offset,targetY,0);camera.updateMatrixWorld(true);
     let good=true;const q=new V(),span=f.width*.5;
     for(const x of [-span,span])for(const y of [stage.y,stage.y+f.height])for(const z of [-span,span]){q.set(x,y,z).project(camera);const X=q.x*.5+.5,Y=-q.y*.5+.5;if(X<left||X>right||Y<top||Y>bottom)good=false;}
     if(good||distance>=maxDist)break;
     distance=Math.min(maxDist,distance*1.13);
   }
   return {distance:Math.abs(camera.position.z),height:f.height,width:f.width,scale:f.scale,portrait};
 }

 return {id:'identity-bay',scene,sky,stage,grade,lit,setModel,frame,update(dt,t){sky.nnTime.value=t;},dispose(){if(disposed)return;disposed=true;for(const o of objects)o.removeFromParent();for(const o of owned)o.dispose();key.shadow.map?.dispose();scene.clear();},get disposed(){return disposed;}};
}
