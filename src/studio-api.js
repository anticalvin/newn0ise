/* n0ise 3D scene API. One function, run(command), builds and edits a scene from plain JSON. It is what the in-page console,
   the MCP bridge (tools/mcp) and any other automation use. Everything returns plain JSON, so an AI can read the scene back,
   fix what it got wrong, render a picture, and look at it. Run `describe` for the command list.
   Units are metres, rotation is degrees, colours are '#rrggbb'. Objects sit with their base at pos.y (0 = on the floor). */
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { normalize as sdfNormalize, describeParts as sdfPartsDoc, MATERIALS as sdfMaterials, outline as sdfOutline, editRecipe as sdfEdit, analyze as sdfAnalyze, volumeOf as sdfVolume, isWatertight as sdfWatertight, bakeRecipe as sdfBake } from './sdf/index.js';
export function createApi(c){
  const {THREE,S,scene,camera,controls,renderer,canvas,hemi,key,grid,PRIMS,addPrimitive,removeObj,objById,importOne,applyView,bump,frameAll,tick,walk,projectFiles,zipStore,GLTFExporter,renderObjList,refreshInspector,setShadowFlags,sim}=c;
  const lights=new Map();let lid=0,groundMesh=null,uidc=0;
  /* SDF models: a recipe of smooth-blended primitives that stays editable and bakes to a mesh (src/sdf, src/sdfobj.js) */
  async function sdfCmd(a){
    const X=c.sdfo&&c.sdfo();if(!X)throw new Error('SDF modelling isn’t ready yet. Try again in a moment.');
    const op=a.op||'add',sdf=window.n0sdf||null;
    if(op==='describe'){const L=c.sdfLimits||{};return{recipe:'{sdf:1,res:48,crease:40,materials:[{name,color}],tree:Node}',node:'primitive {t:"sphere|box|roundbox|capsule|cylinder|cone|torus|plane", r|size|h|R|n,d} or operation {t:"union|subtract|intersect",k:blend metres,children:[Node,...]}; any node may have pos, rot (degrees), scale, mirror:"x|y|z", shell, twist, bend, noise:{amp,freq,seed}, mat, hidden, name',ops:['add','get','set','outline','edit','measure','view','parts','describe'],view:'{op:"view",id,views:["front","side","top","iso"],focus?:"part name",pass?:"beauty|clay|normal",size?:520} → one picture with the model from several angles (other objects hidden unless isolate:false). LOOK at it after every few edits and fix what is wrong. parts lists ready-made parts (bolt, knob, gear, hinge, handle, pipe, lens, wheel…) and material presets.',edit:'{op:"edit",id,edits:[{node:"stem",set:{r:0.04}},{node:"base",move:[0,0.1,0]},{node:"shade",rename:"lampshade"},{node:"stem",duplicate:true,offset:[0.2,0,0]},{node:"bulb",remove:true},{parent:"root",add:Node}]} changes one part by name or path ("0.2") and bakes once. Prefer it to resending the tree. outline lists every part with its path; measure returns size, volume, triangles, whether the mesh is closed and plain warnings (thin shells, tiny parts, over-blends). Give parts names: it makes edits short and safe.',units:'metres, degrees; the model stands wherever you build it, so put its base at y=0',limits:L};}
    if(op==='parts')return {parts:sdfPartsDoc(),materials:sdfMaterials,use:'{part:"bolt",r:0.012,pos:[..],rot:[..],name:"…"} anywhere in a tree; {repeat:{n:8,offset:[0.05,0,0]}|{n:12,around:"y",radius:0.3},of:Node} to copy a node. Materials: {name,preset:"brushed steel"} or {name,color,rough,metal}.'};
    if(op==='add'){const rc=a.recipe&&typeof a.recipe==='object'?{auto:true,...a.recipe}:a.recipe;if(rc)try{sdfNormalize(rc);}catch(e){throw new Error('The recipe isn’t valid: '+e.message+(e.path?' (at '+e.path+')':''));}const o=await X.make(rc,{name:a.name});if(!o)throw new Error('The recipe couldn’t be used.');
      place(o,{...a,pos:a.pos});if(!a.pos&&c.autoPlace)c.autoPlace(o,a.near);if(a.color)paint(o,{color:a.color});renderObjList&&renderObjList();bump();const rr=X.recipeOf(o);return {...info(o),sdf:rr,outline:sdfOutline(rr),warnings:sdfAnalyze(rr).warnings};}
    const o=ref(a);if(!X.isSdf(o))throw new Error('“'+o.name+'” isn’t an SDF shape. Add one with {cmd:"sdf",op:"add"}.');
    if(op==='get')return {...info(o),sdf:X.recipeOf(o)};
    if(op==='set'){const cur=X.recipeOf(o),next={...cur,...(a.recipe||{})};if(a.tree)next.tree=a.tree;if(a.res!=null)next.res=a.res;if(a.crease!=null)next.crease=a.crease;
      const ok=await X.setRecipe(o,next);if(!ok)throw new Error('That change couldn’t be baked. The last working shape was kept.');if(a.newName)o.name=a.newName;place(o,a);refreshInspector&&refreshInspector();renderObjList&&renderObjList();bump();return {...info(o),sdf:X.recipeOf(o)};}
    if(op==='view'){
      const ob=ref(a);if(!X.isSdf(ob))throw new Error('“'+ob.name+'” isn’t an SDF shape.');
      const rec=X.recipeOf(ob);let box=new THREE.Box3().setFromObject(ob.holder);
      if(a.focus){const an=sdfAnalyze(rec),pt=an.parts.find(q=>q.name===a.focus||q.path===String(a.focus));if(!pt||!pt.bounds)throw new Error('No part “'+a.focus+'” to look at. Parts: '+an.parts.map(q=>q.name||q.path).join(', '));
        ob.root.updateMatrixWorld(true);box=new THREE.Box3();const b=pt.bounds;for(let i=0;i<8;i++)box.expandByPoint(new THREE.Vector3(i&1?b[3]:b[0],i&2?b[4]:b[1],i&4?b[5]:b[2]).applyMatrix4(ob.root.matrixWorld));}
      const ctr=box.getCenter(new THREE.Vector3()),rad=Math.max(.02,box.getSize(new THREE.Vector3()).length()*.5),dist=rad/Math.sin(camera.fov*Math.PI/360)*1.08;
      const DIRS={front:[0,.12,1],back:[0,.12,-1],side:[1,.12,0],left:[-1,.12,0],top:[0,1,.001],bottom:[0,-1,.001],iso:[1,.75,1],'iso back':[-1,.75,-1],low:[1,-.25,1]};
      const names=(Array.isArray(a.views)&&a.views.length?a.views:['front','side','top','iso']).slice(0,6);for(const v of names)if(!DIRS[v])throw new Error('Unknown view “'+v+'”. Views: '+Object.keys(DIRS).join(', ')+'.');
      const P0=X.parts;P0&&P0.setHidden(true);const lt0={k:key.intensity,h:hemi.intensity,e:scene.environmentIntensity};const br0=S.bright;S.bright=0;const L=Math.max(.1,Math.min(3,+a.light||.7));key.intensity=lt0.k*.75*L;hemi.intensity=.3*L;scene.environmentIntensity=.8*L;const ex0=renderer.toneMappingExposure;
      const cam0={p:camera.position.clone(),t:controls.target.clone()},vis0=S.objs.map(q=>q.holder.visible),sz=Math.max(200,Math.min(1000,a.size||520)),imgs=[];
      try{
        if(a.isolate!==false)S.objs.forEach(q=>{if(q!==ob)q.holder.visible=false;});
        for(const v of names){const d=new THREE.Vector3(...DIRS[v]).normalize();camera.position.copy(ctr).addScaledVector(d,dist);controls.target.copy(ctr);camera.lookAt(ctr);controls.update();bump();await c.waitFrames(3);
          const r=await renderCmd({pass:a.pass||'beauty',width:sz});imgs.push({v,r});}
      }finally{S.bright=br0;P0&&P0.setHidden(false);key.intensity=lt0.k;hemi.intensity=lt0.h;scene.environmentIntensity=lt0.e;camera.position.copy(cam0.p);controls.target.copy(cam0.t);controls.update();S.objs.forEach((q,i)=>{q.holder.visible=vis0[i];});bump();}
      const load=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('The picture could not be put together.'));im.src=src;});
      const ims=await Promise.all(imgs.map(i=>load('data:image/png;base64,'+i.r.base64))),cols=ims.length>1?2:1,rows=Math.ceil(ims.length/cols),W=ims[0].width,H=ims[0].height,sh=document.createElement('canvas');sh.width=W*cols;sh.height=H*rows;
      const g=sh.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,sh.width,sh.height);ims.forEach((im,i)=>{g.drawImage(im,(i%cols)*W,Math.floor(i/cols)*H);g.fillStyle='rgba(255,255,255,.85)';g.font='bold '+Math.round(H/26)+'px sans-serif';g.fillText(names[i],(i%cols)*W+12,Math.floor(i/cols)*H+Math.round(H/20));});
      const data=sh.toDataURL('image/png').split(',')[1];return {mime:'image/png',base64:data,width:sh.width,height:sh.height,views:names,object:ob.name,focus:a.focus||null};
    }
    if(op==='outline'){const rec=X.recipeOf(o);return {...info(o),outline:sdfOutline(rec),res:rec.res,warnings:sdfAnalyze(rec).warnings};}
    if(op==='measure'){const rec=X.recipeOf(o),an=sdfAnalyze(rec);let m=null;try{const b=sdfBake(rec);m={triangles:b.stats.triangles,vertices:b.stats.vertices,cell:b.stats.cell,volume:+Math.abs(sdfVolume(b)).toFixed(5),closed:sdfWatertight(b).watertight,thickened:b.stats.thickened};}catch(e){m={error:e.message};}
      return {...info(o),...an,bake:m};}
    if(op==='edit'){const cur=X.recipeOf(o);if(!Array.isArray(a.edits)||!a.edits.length)throw new Error('edits must be a list like [{node:"stem",set:{r:0.04}}]. Run op outline to see the parts and their paths.');
      let next;try{next=sdfEdit(cur,a.edits);}catch(e){throw new Error(e.message+(e.path?' (at '+e.path+')':''));}
      if(a.res!=null)next.res=a.res;if(a.crease!=null)next.crease=a.crease;
      const ok=await X.setRecipe(o,next);if(!ok)throw new Error('That change couldn’t be baked. The last working shape was kept.');if(a.newName)o.name=a.newName;place(o,a);refreshInspector&&refreshInspector();renderObjList&&renderObjList();bump();
      const w=sdfAnalyze(next).warnings;return {...info(o),outline:sdfOutline(next),warnings:w};}
    throw new Error('op must be add, get, set, outline, edit, measure, view, parts or describe.');
  }
  const ASSETS={
    human:{url:'assets/models/human.glb',size:1.8,name:'Human',phys:{type:'static',shape:'capsule'}},
    wall:{type:'cube',dims:[4,3,.2],color:'#d8d0c2',phys:{type:'static'}},
    floor:{type:'cube',dims:[6,.2,6],color:'#9a9a94',phys:{type:'static'}},
    platform:{type:'cube',dims:[2,.5,2],color:'#bdb7ac',phys:{type:'static'}},
    pillar:{type:'cylinder',dims:[.5,3,.5],color:'#c7bfb2',phys:{type:'static'}},
    crate:{type:'cube',dims:[1,1,1],color:'#a67c52',phys:{type:'dynamic',mass:15}},
    ball:{type:'sphere',dims:[.8,.8,.8],color:'#d4552b',phys:{type:'dynamic',mass:5,bounce:.7}}
  };
  const num=(v,d)=>typeof v==='number'&&isFinite(v)?v:d;
  const v3=(a,d=[0,0,0])=>Array.isArray(a)?[num(a[0],d[0]),num(a[1],d[1]),num(a[2],d[2])]:d;
  const find=a=>{
    if(a==null)throw new Error('Say which object: pass id or name.');
    const o=typeof a==='number'||/^\d+$/.test(String(a))?objById(+a):S.objs.find(x=>x.name===a)||S.objs.find(x=>x.name.toLowerCase()===String(a).toLowerCase());
    if(!o)throw new Error('No object "'+a+'". Run scene to list objects.');return o;
  };
  const ref=a=>find(a.id!=null?a.id:a.name);
  const info=o=>{
    const b=new THREE.Box3().setFromObject(o.holder),e=o.holder.rotation,sz=b.isEmpty()?[0,0,0]:b.getSize(new THREE.Vector3()).toArray().map(r),h=o.holder;
    let col=null;o.holder.traverse(n=>{if(!col&&n.isMesh&&n.material&&n.material.color)col='#'+n.material.color.getHexString();});
    return {id:o.id,name:o.name,kind:o.kind,asset:o.meta&&o.meta.asset||null,phys:o.meta&&o.meta.phys||null,modifiers:c.mods&&c.mods.info(o)||undefined,visible:o.vis,pos:h.position.toArray().map(r),rot:[e.x,e.y,e.z].map(x=>r(x*180/Math.PI)),scale:h.scale.toArray().map(r),size:sz,color:col,
      bounds:b.isEmpty()?null:{min:b.min.toArray().map(r),max:b.max.toArray().map(r)}};
  };
  const r=x=>Math.round(x*1000)/1000;
  function paint(o,a){
    o.holder.traverse(n=>{
      if(!n.isMesh||!n.material||n.userData.noView)return;
      const mats=Array.isArray(n.material)?n.material:[n.material];
      const own=n.userData._mat?(Array.isArray(n.userData._mat)?n.userData._mat:[n.userData._mat]):mats;
      own.forEach(m=>{
        if(a.color&&m.color)m.color.set(a.color);
        if(a.emissive!=null&&m.emissive){m.emissive.set(a.emissive);if(m.emissiveIntensity!=null)m.emissiveIntensity=num(a.emissiveIntensity,1);}
        if(a.metalness!=null&&m.metalness!=null)m.metalness=num(a.metalness,m.metalness);
        if(a.roughness!=null&&m.roughness!=null)m.roughness=num(a.roughness,m.roughness);
        if(a.opacity!=null){m.transparent=a.opacity<1;m.opacity=num(a.opacity,1);}
        m.needsUpdate=true;
      });
    });
  }
  function place(o,a){
    const h=o.holder;
    if(a.dims){h.scale.set(1,1,1);h.rotation.set(0,0,0);h.updateMatrixWorld(true);const sz=new THREE.Box3().setFromObject(h).getSize(new THREE.Vector3()),d=v3(a.dims,[1,1,1]);
      h.scale.set(sz.x>1e-6?d[0]/sz.x:1,sz.y>1e-6?d[1]/sz.y:1,sz.z>1e-6?d[2]/sz.z:1);}
    if(a.size!=null){const b=new THREE.Box3().setFromObject(h),s=b.getSize(new THREE.Vector3()),m=Math.max(s.x,s.y,s.z,1e-6);h.scale.multiplyScalar(num(a.size,1)/m);}
    if(a.scale!=null){if(Array.isArray(a.scale))h.scale.set(...v3(a.scale,[1,1,1]));else h.scale.setScalar(num(a.scale,1));}
    if(a.rot)h.rotation.set(...v3(a.rot).map(d=>d*Math.PI/180));
    if(a.pos){const p=v3(a.pos);h.position.set(...p);}
    h.updateMatrixWorld(true);
  }
  function setPhys(o,p){
    o.meta=o.meta||{};o.meta.phys={...(o.meta.phys||{type:'static'}),...p};
    if(!['static','dynamic','kinematic','none'].includes(o.meta.phys.type))o.meta.phys.type='static';
    sim&&sim.invalidate();return o.meta.phys;
  }
  async function addObject(a){
    let t=String(a.type||'').toLowerCase();let o;const as=ASSETS[t];
    if(as){a={...as,...a,phys:{...as.phys,...(a.phys||{})}};t=String(as.type||'').toLowerCase();if(as.url&&!a.url)a.url=as.url;a.asset=String(a.type).toLowerCase();a.name=a.name||as.name||a.asset[0].toUpperCase()+a.asset.slice(1);}
    const prim=Object.keys(PRIMS).find(k=>k.toLowerCase()===t);
    if(prim)o=addPrimitive(prim);
    else if(a.url||a.data){
      let blob,fname=a.filename||String(a.url||'file').split('?')[0].split('/').pop()||'file';
      if(a.data){const bin=atob(a.data),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);blob=new Blob([u]);}
      else{const res=await fetch(a.url);if(!res.ok)throw new Error('Couldn’t fetch '+a.url+' ('+res.status+')');blob=await res.blob();}
      const n0=S.objs.length;await importOne(new File([blob],fname,{type:blob.type||''}));
      if(S.objs.length<=n0)throw new Error('That file didn’t produce an object. Supported: glb, gltf, obj, stl, ply, splat, spz, jpg/png (photo becomes relief).');
      o=S.objs[S.objs.length-1];
    }else throw new Error('Give type ('+Object.keys(PRIMS).map(s=>s.toLowerCase()).join(', ')+') or a url.');
    if(a.name)o.name=a.name;
    o.meta=o.meta||{};o.meta.uid=++uidc;o.meta.asset=a.asset||(prim||'file').toLowerCase();if(a.phys)setPhys(o,a.phys);
    if(prim&&a.size==null&&!a.dims&&!a.scale)a.size=1;
    place(o,{...a,pos:a.pos});if(!a.pos&&c.autoPlace)c.autoPlace(o,a.near);paint(o,a);
    if(S.shadows)setShadowFlags(o.holder);
    renderObjList&&renderObjList();bump();return o;
  }
  let RectLibOn=false;
  /* colour temperature in kelvin to an RGB multiplier (6500 K is neutral) */
  const kelvin=k=>{const t=Math.min(12000,Math.max(1500,k))/100;let r,g,b;if(t<=66){r=255;g=99.4708*Math.log(t)-161.1196;b=t<=19?0:138.5177*Math.log(t-10)-305.0448;}else{r=329.6987*Math.pow(t-60,-.1332);g=288.1222*Math.pow(t-60,-.0755);b=255;}const c=x=>Math.min(255,Math.max(0,x))/255;return[c(r),c(g),c(b)];};
  const applyLightLook=L=>{const k=kelvin(L.userData.temp||6500),n=kelvin(6500);L.color.set(L.userData.base||'#ffffff');L.color.r*=k[0]/n[0];L.color.g*=k[1]/n[1];L.color.b*=k[2]/n[2];};
  const aimArea=(L,t)=>{L.userData.aim=[...t];L.lookAt(t[0],t[1],t[2]);};
  function lightCmd(a){
    const op=a.op||'add';
    if(op==='clear'){lights.forEach(l=>{scene.remove(l);if(l.target)scene.remove(l.target);});lights.clear();bump();return{cleared:true};}
    if(op==='add'){
      const ty=a.type||'point',col=a.color||'#ffffff',it=num(a.intensity,ty==='dir'?2:ty==='spot'?60:ty==='area'?8:ty==='amb'?.6:20);let L;
      const dec=a.decay==null?2:num(a.decay,2);
      if(ty==='dir'){L=new THREE.DirectionalLight(col,it);}else if(ty==='spot'){L=new THREE.SpotLight(col,it,0,num(a.angle,35)*Math.PI/180,num(a.penumbra,.35),dec);}
      else if(ty==='area'){if(!RectLibOn){try{RectAreaLightUniformsLib.init();}catch(e){}RectLibOn=true;}const w=num(a.size,1.2);L=new THREE.RectAreaLight(col,it,w,w*num(a.aspect,1));}
      else if(ty==='amb'){L=new THREE.HemisphereLight(col,a.ground||'#3a3a40',it);}
      else{L=new THREE.PointLight(col,it,0,dec);}
      L.position.set(...v3(a.pos,[2,3,2]));
      if(L.target){L.target.position.set(...v3(a.target,[0,0,0]));scene.add(L.target);}
      L.userData.lt=ty;L.userData.base=col;L.userData.temp=a.temp==null?6500:+a.temp;L.userData.size=num(a.size,ty==='area'?1.2:.15);L.userData.aspect=num(a.aspect,1);
      applyLightLook(L);
      /* whether a light WANTS shadows is its own choice; it only casts them while the scene's Shadows switch is on */
      L.userData.want=a.shadow==null?true:!!a.shadow;if(L.shadow){L.castShadow=!!S.shadows&&L.userData.want;L.shadow.mapSize.set(1024,1024);L.shadow.radius=Math.max(1,L.userData.size*8);}if(a.on===false)L.visible=false;
      if(ty==='area')aimArea(L,v3(a.target,[0,0,0]));
      L.userData.id='L'+(++lid);scene.add(L);lights.set(L.userData.id,L);bump();return{id:L.userData.id};
    }
    const L=lights.get(a.id);if(!L)throw new Error('No light "'+a.id+'".');
    if(op==='delete'){scene.remove(L);if(L.target)scene.remove(L.target);lights.delete(a.id);bump();return{deleted:a.id};}
    if(a.color){L.userData.base=a.color;}if(a.temp!=null)L.userData.temp=+a.temp;if(a.size!=null){L.userData.size=+a.size;if(L.isRectAreaLight){L.width=+a.size;L.height=+a.size*(L.userData.aspect||1);}if(L.shadow)L.shadow.radius=Math.max(1,+a.size*8);}
    if(a.decay!=null&&'decay' in L)L.decay=+a.decay;if(a.ground&&L.groundColor)L.groundColor.set(a.ground);
    if(a.color||a.temp!=null)applyLightLook(L);
    if(a.intensity!=null)L.intensity=a.intensity;if(a.pos)L.position.set(...v3(a.pos));if(a.target&&L.target)L.target.position.set(...v3(a.target));if(a.target&&L.isRectAreaLight)aimArea(L,v3(a.target));
    if(L.isRectAreaLight&&a.pos&&!a.target&&L.userData.aim)aimArea(L,L.userData.aim);
    if(a.angle!=null&&L.isSpotLight)L.angle=a.angle*Math.PI/180;if(a.penumbra!=null&&L.isSpotLight)L.penumbra=a.penumbra;if(a.on!=null)L.visible=!!a.on;
    if(a.shadow!=null&&L.shadow){L.userData.want=!!a.shadow;L.castShadow=!!S.shadows&&L.userData.want;if(L.castShadow)L.shadow.mapSize.set(1024,1024);}
    bump();return{id:a.id};
  }
  function ensureGround(on,color,size){
    if(!groundMesh){groundMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#8a8a86',roughness:.95,metalness:0}));groundMesh.userData.noView=true;groundMesh.userData.ground=true;groundMesh.receiveShadow=true;groundMesh.position.y=-.002;scene.add(groundMesh);}
    groundMesh.visible=!!on;if(color)groundMesh.material.color.set(color);if(size)groundMesh.scale.set(size,1,size);
  }
  function envCmd(a){
    if(a.bg)S.bg=a.bg;
    if(a.envIntensity!=null){if(c.envStrength)c.envStrength(a.envIntensity);else{S.env=a.envIntensity;scene.environmentIntensity=a.envIntensity;}}
    if(a.sun){if(a.sun.intensity!=null)key.intensity=a.sun.intensity;if(a.sun.pos)key.position.set(...v3(a.sun.pos));if(a.sun.color)key.color.set(a.sun.color);}
    if(a.ground!==undefined){const g=a.ground===false||a.ground===null?null:a.ground===true?{}:a.ground;ensureGround(!!g,g&&g.color,g&&g.size||80);}
    if(a.fog!==undefined){if(!a.fog)scene.fog=null;else scene.fog=new THREE.Fog(a.fog.color||S.bg,num(a.fog.near,8),num(a.fog.far,60));}
    if(a.grid!==undefined){S.grid=!!a.grid;}
    if(a.shadows!==undefined){S.shadows=!!a.shadows;renderer.shadowMap.enabled=S.shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;key.castShadow=S.shadows;
      if(S.shadows){key.shadow.mapSize.set(2048,2048);const sc=key.shadow.camera;sc.left=sc.bottom=-12;sc.right=sc.top=12;sc.near=.5;sc.far=60;key.shadow.bias=-.0004;key.shadow.normalBias=.03;}
      lights.forEach(l=>{if(l.shadow)l.castShadow=!!S.shadows&&l.userData.want!==false;});setShadowFlags(c.world);setShadowFlags(groundMesh);scene.traverse(n=>{if(n.material)(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>m.needsUpdate=true);});}
    bump();return envInfo();
  }
  const envInfo=()=>({bg:S.bg,envIntensity:S.env,sun:{intensity:key.intensity,pos:key.position.toArray().map(r),color:'#'+key.color.getHexString()},ground:!!(groundMesh&&groundMesh.visible),fog:scene.fog?{near:scene.fog.near,far:scene.fog.far,color:'#'+scene.fog.color.getHexString()}:null,grid:S.grid,shadows:!!S.shadows,view:S.view,fx:S.fx});
  function cameraCmd(a){
    if(walk.on)throw new Error('The camera is in walk mode. Run walk {on:false} first, or pass walk {pos,yaw} to move.');
    if(a.frame){frameAll();}
    if(a.fov!=null){camera.fov=a.fov;camera.updateProjectionMatrix();}
    if(a.pos)camera.position.set(...v3(a.pos));
    if(a.target)controls.target.set(...v3(a.target));
    if(a.lookAt){const o=find(a.lookAt),b=new THREE.Box3().setFromObject(o.holder);controls.target.copy(b.getCenter(new THREE.Vector3()));}
    controls.update();bump();
    return {pos:camera.position.toArray().map(r),target:controls.target.toArray().map(r),fov:camera.fov};
  }
  function sceneInfo(){
    return {objects:S.objs.map(info),lights:[...lights.values()].map(l=>({id:l.userData.id,type:l.userData.lt||(l.isDirectionalLight?'dir':l.isSpotLight?'spot':'point'),pos:l.position.toArray().map(r),color:'#'+l.color.getHexString(),intensity:l.intensity,...(l.target?{target:l.target.position.toArray().map(r)}:{}),...(l.isSpotLight?{angle:r(l.angle*180/Math.PI),penumbra:l.penumbra}:{}),shadow:l.userData.want!==false,on:l.visible!==false})),
      camera:{pos:camera.position.toArray().map(r),target:controls.target.toArray().map(r),fov:camera.fov},environment:envInfo(),walking:walk.on,selected:S.sel};
  }
  /* render: a picture of the scene as a PNG (base64). pass: beauty (with the look), clean (no look), clay, normal, depth, wire. */
  async function renderCmd(a){
    if(!c.waitFrames)throw new Error('Render isn’t ready.');
    const pass=a.pass||'beauty',v0=S.view,q0=S.q,h0=S.hold,fx0=S.fx;
    const scale=a.width?Math.max(.4,Math.min(3,a.width/Math.max(160,canvas.width/Math.max(.01,S.q)))):num(a.scale,1);
    S.exporting=true;S.big=true;S.q=Math.min(1,q0)*scale;S.hold=pass!=='beauty';
    if(['clay','normal','depth','wire'].includes(pass)){S.view=pass;applyView();}
    c.requestResize();await c.waitFrames(5);
    const blob=await new Promise(res=>canvas.toBlob(res,'image/png'));
    const w=canvas.width,h=canvas.height;
    S.exporting=false;S.big=false;S.q=q0;S.hold=h0;S.fx=fx0;if(S.view!==v0){S.view=v0;applyView();}c.requestResize();bump();
    const buf=new Uint8Array(await blob.arrayBuffer());let bin='';for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));
    return {pass,width:w,height:h,mime:'image/png',base64:btoa(bin)};
  }
  async function exportCmd(a){
    const f=a.format||'glb';
    if(f==='zip'){const {files}=await projectFiles();const b=zipStore(files),buf=new Uint8Array(await b.arrayBuffer());let bin='';for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));return{format:'zip',mime:'application/zip',base64:btoa(bin)};}
    if(f==='glb'){
      const g=new THREE.Group();S.objs.filter(o=>o.vis&&o.kind!=='splat').forEach(o=>g.add(o.holder.clone(true)));
      if(!g.children.length)throw new Error('Nothing to export.');
      const res=await new Promise((ok,no)=>new GLTFExporter().parse(g,ok,no,{binary:true,onlyVisible:true}));
      const buf=new Uint8Array(res);let bin='';for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));return{format:'glb',mime:'model/gltf-binary',base64:btoa(bin)};
    }
    throw new Error('format must be glb or zip.');
  }
  const DOC={
    scene:'{} → objects (id, name, kind, pos, rot, scale, size, color, bounds), lights, camera, environment.',
    add:'{type:"cube|sphere|torus|knot|plane|cylinder|cone|capsule"} or a ready-made {type:"human|wall|floor|platform|pillar|crate|ball"} or {url|data(base64), filename} for glb/gltf/obj/stl/ply/splat/jpg/png, plus optional name, pos:[x,y,z] (base of the object), rot:[deg], dims:[w,h,d] metres (exact box, best for walls and floors), size (longest side in m), scale (raw multiplier), color, metalness, roughness, emissive, opacity → object info.',
    set:'{id|name, newName, pos, rot, dims, scale, size, color, metalness, roughness, emissive, opacity, visible} → object info.',
    delete:'{id|name} → removes the object.',
    duplicate:'{id|name, pos?, name?} → independent copy of a shape, a made shape or an edited mesh, with its modifiers.',
    make:'{type:"text|logo|lathe|coil|loop|path|terrain|rock", params?:{…}, name?, pos?, rot?, size?, color?, metalness?, roughness?} → a new solid that keeps its settings. text {text,font,depth,bevel,height,spacing}; lathe {profile} or {points:[[radius,height],…]}; coil {turns,radius,height,thick,taper}; loop {p,q}; path {points:[[x,y,z],…],thick,closed}; logo {rings:[[[x,y],…],…]} outlines with y down; terrain {size,height,scale,island,steps,seed}; rock {seed,rough,flat}. Run describe {topic:"make"} for every range.',
    modify:'{id|name, add?:{t,p}|[…], stack?:[…] (replace all), edit?:{index,params,on}, remove?:index, clear?, shape?:{…} (change a made shape), shade?:"auto|flat|smooth", apply?:true} → the object’s modifier stack. Steps are never destructive until apply. t: array, radial, mirror, subdivide, bevel, relax, bend, twist, taper, stretch, spherify, inflate, noise, ripple, solidify, lattice, explode, fuse, decimate. Run describe {topic:"modify"} for every setting and range.',
    mesh:'{id|name, op:"extrude|inset|bevel|push|delete|subdivide|flatten", faces:"all|top|bottom|left|right|front|back"|[x,y,z], amount?:metres, within?:degrees} → edits the faces that point that way.',
    scatter:'{on:id|name, item:id|name, count?, scale? (fraction of the surface’s size), vary?, seed?, align?:true, sink?} → copies of one mesh spread over another, as a new object.',
    convert:'{id|name} → any model, posed character or drawing as one plain mesh that modify and mesh accept. The original is hidden.',
    boolean:'{op:"union"|"subtract"|"intersect", a:id|name, b:id|name, keep?:true, method?:"auto"|"sdf"|"manifold", k?:blend metres (smooth, uses SDF), res?:grid cells for SDF} → a new solid made from two closed solids (Manifold). The originals are hidden unless keep is true. Fails with a plain reason for shapes with gaps.',
    select:'{id|name} → selects it (shows its gizmo).',
    light:'{op:"add|set|delete|clear", type:"point|spot|dir", id, pos, target, color, intensity, angle (spot cone, degrees), penumbra (0-1), shadow (true wants shadows; they show while environment shadows are on), on}',
    environment:'{bg, envIntensity, sun:{intensity,pos,color}, ground:true|{color,size}, fog:{color,near,far}|null, grid, shadows}',
    camera:'{pos, target, fov, lookAt:id|name, frame:true} → orbit camera.',
    view:'{mode:"shaded|clay|normal|depth|wire"}',
    look:'{on:true|false} → the effect look over the scene.',
    sim:'{op:"play|pause|reset|gravity", g} → rigid-body physics. Give objects phys:{type:"static|dynamic|kinematic|none", shape:"box|sphere|capsule|cylinder|hull", mass, bounce, friction} in add or set, then play.',
    walk:'{on:true|false, pos:[x,y,z], yaw:deg} → first-person walk mode (collision against objects).',
    render:'{pass:"beauty|clean|clay|normal|depth|wire", width} → PNG as base64.',
    export:'{format:"glb|zip"} → base64 file.',
    batch:'{ops:[{cmd:"add",...},...]} → runs in order, returns each result.',
    clear:'{} → removes all objects and lights.',
    core:'{command:{cmd:"scene.new"|"terrain.stroke"|...}} → n0ise Core commands. Core is its own page: open core.html?mcp=1 (the bridge talks to one page at a time) and use n0_core. Run {cmd:"core",command:{cmd:"describe"}} there for the list.',
    sdf:'{op:"add"|"get"|"set"|"describe", recipe:{sdf:1,res,crease,materials,tree}, id|name, name, pos, rot, scale} → a signed-distance model: smooth-blended primitives (union, subtract, intersect with blend k) that stay editable and bake to a mesh. Run {cmd:"sdf",op:"describe"} for the node format.',
    describe:'{} → this list.'
  };
  async function run(a){
    if(!a||typeof a!=='object')throw new Error('Pass an object like {cmd:"scene"}.');
    const cmd=a.cmd||a.command;
    switch(cmd){
      case 'describe':if(a.topic==='modify'||a.topic==='make'){const src=a.topic==='make'?c.mods.GENS:c.mods.MODS;return Object.fromEntries(Object.entries(src).map(([k,m])=>[k,{does:m.hint,...(m.needs?{needs:m.needs}:{}),params:Object.fromEntries(m.params.map(p=>[p.k,p.type==='num'?{min:p.min,max:p.max,default:p.def}:p.type==='pick'?{options:p.options,default:p.def}:p.type==='axis'?{options:['x','y','z'],default:p.def}:{type:p.type,default:p.def}]))}]));}return{commands:DOC,units:'metres, degrees, #rrggbb',tips:['Build with add, then run render and look at the picture.','pos is the base of the object: pos.y=0 sits it on the floor.','Run scene after changes to read back exact bounds.']};
      case 'scene':return sceneInfo();
      case 'add':{const o=await addObject({...a});return info(o);}
      case 'set':{const o=ref(a);if(a.phys)setPhys(o,a.phys);if(a.newName)o.name=a.newName;place(o,a);paint(o,a);if(a.visible!=null){o.vis=!!a.visible;o.holder.visible=o.vis;}renderObjList&&renderObjList();refreshInspector&&refreshInspector(true);bump();return info(o);}
      case 'boolean':{const bl=c.bool;if(!bl)throw new Error('Boolean modelling isn’t available here.');const A=ref({id:typeof a.a==='number'?a.a:null,name:typeof a.a==='string'?a.a:null}),B=ref({id:typeof a.b==='number'?a.b:null,name:typeof a.b==='string'?a.b:null});
        const op=a.op==='difference'?'subtract':a.op==='intersection'?'intersect':a.op;if(!['union','subtract','intersect'].includes(op))throw new Error('op must be union, subtract or intersect.');
        const r=await bl.run(op,A.id,B.id,!!a.keep,{method:a.method,k:a.k,res:a.res});if(!r)throw new Error('Those shapes couldn’t be combined. They need to be closed solids that overlap (for subtract and intersect).');return {id:r.id,name:r.name,op};}
      case 'delete':{const o=ref(a);const i=info(o);removeObj(o.id);return{deleted:i.name};}
      case 'duplicate':{const o=ref(a);if(c.mods&&c.mods.can(o)&&(o.meta?.customGeo||c.mods.changed(o))){const n=c.mods.clone(o);n.holder.position.x+=1;if(a.pos)n.holder.position.set(...v3(a.pos));if(a.name)n.name=a.name;renderObjList&&renderObjList();bump();return info(n);}const prim=o.meta?.primitive;if(o.meta?.customGeo||!Object.hasOwn(PRIMS,prim))throw new Error('That object is built from parts. Run convert on it first, then duplicate the mesh.');
        const n=addPrimitive(prim);n.holder.scale.copy(o.holder.scale);n.holder.rotation.copy(o.holder.rotation);n.holder.position.copy(o.holder.position).x+=1;if(a.pos)n.holder.position.set(...v3(a.pos));if(a.name)n.name=a.name;
        let col=null;o.holder.traverse(m=>{if(!col&&m.isMesh&&m.material&&m.material.color)col='#'+m.material.color.getHexString();});if(col)paint(n,{color:col});if(c.doc)c.doc.copyAppearance(o,n);renderObjList&&renderObjList();bump();return info(n);}
      case 'sdf':return sdfCmd(a);
      case 'make':{const o=c.mods.make(a.type,a.params||{},{name:a.name,place:!a.pos&&a.place!==false});place(o,{...a,params:undefined});paint(o,a);if(S.shadows)setShadowFlags(o.holder);renderObjList&&renderObjList();bump();return info(o);}
      case 'modify':return c.mods.command(ref(a),a);
      case 'mesh':return c.mods.edit(ref(a),a);
      case 'scatter':{const o=c.mods.spread(find(a.on),find(a.item),a);if(a.name)o.name=a.name;renderObjList&&renderObjList();return info(o);}
      case 'convert':return info(c.mods.convert(ref(a)));
      case 'select':{const o=ref(a);c.selectObj(o.id);return info(o);}
      case 'light':return lightCmd(a);
      case 'environment':return envCmd(a);
      case 'camera':return cameraCmd(a);
      case 'view':{if(!['shaded','clay','normal','depth','wire'].includes(a.mode))throw new Error('mode must be shaded, clay, normal, depth or wire.');S.view=a.mode;applyView();bump();return{view:S.view};}
      case 'look':{S.fx=a.on!==false;bump();return{look:S.fx};}
      case 'walk':{if(a.on===false){walk.exit();return{walking:false};}walk.enter({pos:a.pos,yaw:a.yaw});return{walking:true};}
      case 'sim':{if(!sim)throw new Error('Simulation isn’t available.');const op=a.op||'play';if(op==='play')return await sim.play();if(op==='pause')return sim.pause();if(op==='reset')return sim.reset();if(op==='gravity')return sim.setGravity(num(a.g,-9.81));throw new Error('op must be play, pause, reset or gravity.');}
      case 'core':throw new Error('That is a n0ise Core command, and Core is its own page. Open core.html?mcp=1, then send it again (n0_core).');
      case 'render':return renderCmd(a);
      case 'export':return exportCmd(a);
      case 'clear':{S.objs.slice().forEach(o=>removeObj(o.id));lightCmd({op:'clear'});return{cleared:true};}
      case 'batch':{const out=[];for(const op of a.ops||[]){try{out.push(await run(op));}catch(e){out.push({error:String(e.message||e)});if(a.stopOnError)break;}}return{results:out};}
      default:throw new Error('Unknown cmd "'+cmd+'". Run {cmd:"describe"} for the list.');
    }
  }
  return {run,describe:()=>DOC,light:lightCmd};
}
