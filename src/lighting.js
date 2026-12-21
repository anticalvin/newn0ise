/* Lighting: a real sun, a sky and a day. Time of day, latitude and season set where the sun is (the same maths as the real sky), and the sun's
   colour, the sky, the ambient light, the reflections and the stars all follow from that. It is off until you turn it on, so a scene keeps
   exactly the lights it had. Turning it off puts the old values back. Lights you add (point, spot, sun) live in the same panel. */
import {Sky} from 'three/addons/objects/Sky.js';
const rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const hhmm=h=>{const m=Math.round(((h%24)+24)%24*60);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
export function createLighting(c){
  const {THREE,scene,camera,key,hemi,rim,deps,overlay,tc}=c,ctx=c;
  const L={on:false,sky:true,stars:true,moon:true,hour:11,auto:false,speed:.5,lat:40,season:.5,north:0,haze:.35,clouds:.35,sunK:1,exp:1,fog:0,reach:12,shadowRes:2048};
  const initialSun={...L};
  let sky=null,stars=null,saved=null,fogMine=false,dirV=new THREE.Vector3(0,1,0),elDeg=40,ct=0;
  let studioHook=()=>{},summaryHook=()=>{};
  const refreshSummary=()=>{studioHook();summaryHook();};
  const rec=l=>({intensity:l.intensity,color:'#'+l.color.getHexString(),pos:l.position.toArray(),...(l.target?{target:l.target.position.toArray()}:{}),...(l.groundColor?{ground:'#'+l.groundColor.getHexString()}:{} )});
  const captureStudio=()=>({key:rec(key),fill:rec(hemi),rim:rec(rim)});
  const defaultStudio=captureStudio();
  const studioData=()=>structuredClone(saved?saved.studio:captureStudio());
  const finite=(n,f)=>Number.isFinite(n)?n:f;
  const vec=(v,f)=>Array.isArray(v)&&v.length>=3?v.slice(0,3).map((x,i)=>finite(x,f[i])):[...f];
  const colour=(x,f)=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)?x:f;
  function cleanStudio(d){
    const data={};
    for(const k of ['key','fill','rim']){
      const f=defaultStudio[k],r=d?.[k];
      data[k]={intensity:Math.max(0,finite(r?.intensity,f.intensity)),color:colour(r?.color,f.color),pos:vec(r?.pos,f.pos)};
      if(f.target)data[k].target=vec(r?.target,f.target);
      if(f.ground)data[k].ground=colour(r?.ground,f.ground);
    }
    return data;
  }
  function putStudio(d){
    for(const [k,l] of [['key',key],['fill',hemi],['rim',rim]]){
      const r=d[k];l.intensity=r.intensity;l.color.set(r.color);l.position.fromArray(r.pos);
      if(r.target){l.target.position.fromArray(r.target);l.target.updateMatrixWorld();}
      if(r.ground)l.groundColor.set(r.ground);
    }
  }
  function setStudio(d){
    const next=cleanStudio(d);if(saved)saved.studio=next;else putStudio(next);
    deps().bump();refreshSummary();
  }
  function setEnvironment(v){
    const d=deps();d.S.env=Math.max(0,finite(v,d.S.env));
    if(L.on)apply();else{scene.environmentIntensity=d.S.env;d.bump();}
    refreshSummary();
  }
  const C=(h)=>new THREE.Color(h),tmp=new THREE.Color();
  const mix=(a,b,t)=>tmp.copy(C(a)).lerp(C(b),clamp(t,0,1)).clone();
  /* where the sun is: declination from the season, hour angle from the time, then elevation and azimuth */
  function sunVec(){
    const decl=-23.44*Math.cos(2*Math.PI*L.season)*rad,lat=L.lat*rad,H=(L.hour-12)*15*rad;
    const sinEl=Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(H),el=Math.asin(clamp(sinEl,-1,1));
    const A=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(lat)-Math.tan(decl)*Math.cos(lat)),ce=Math.cos(el);
    let x=-Math.sin(A)*ce,z=Math.cos(A)*ce;const n=L.north*rad,cx=x*Math.cos(n)-z*Math.sin(n),cz=x*Math.sin(n)+z*Math.cos(n);
    elDeg=el/rad;return dirV.set(cx,sinEl,cz).normalize();
  }
  /* the hour at which the sun is at a given height, in the morning or the evening, at this place and season */
  function hourFor(deg,evening){
    let best=evening?18:6,bd=1e9;const keep=L.hour;
    for(let h=evening?12:0;h<=(evening?24:12);h+=.05){L.hour=h;sunVec();const d=Math.abs(elDeg-deg);if(d<bd){bd=d;best=h;}}
    L.hour=keep;return best;
  }
  function ensureSky(){
    if(sky)return;
    sky=new Sky();sky.scale.setScalar(140);sky.frustumCulled=false;sky.renderOrder=-100;sky.userData.noView=true;
    const m=sky.material;m.depthTest=false;m.depthWrite=false;m.uniforms.uSkyK={value:.6};
    m.fragmentShader='uniform float uSkyK;\n'+m.fragmentShader.replace('gl_FragColor = vec4( texColor, 1.0 );','gl_FragColor = vec4( 1.0 - exp( -max(texColor,0.0) * uSkyK ), 1.0 );');
    m.uniforms.cloudScale.value=.0003;m.uniforms.cloudSpeed.value=.00004;
    const n=2600,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,r=Math.sqrt(1-u*u);pos.set([r*Math.cos(a),u,r*Math.sin(a)],i*3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    stars=new THREE.Points(g,new THREE.PointsMaterial({color:0x000000,size:1.6,sizeAttenuation:false,blending:THREE.AdditiveBlending,transparent:false,depthWrite:false,depthTest:false,fog:false,toneMapped:false}));
    stars.scale.setScalar(130);stars.renderOrder=-99;stars.frustumCulled=false;stars.userData.noView=true;
    scene.add(sky,stars);
  }
  function save(){
    if(saved)return;
    const sc=key.shadow.camera;
    saved={studio:captureStudio(),fog:scene.fog,shadow:[sc.left,sc.right,sc.top,sc.bottom,sc.near,sc.far],res:key.shadow.mapSize.toArray()};
  }
  function shadowSize(x,y=x){
    if(key.shadow.mapSize.x===x&&key.shadow.mapSize.y===y)return;
    key.shadow.mapSize.set(x,y);if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null;}
  }
  function restore(){
    if(!saved)return;const d=deps(),sc=key.shadow.camera;
    putStudio(saved.studio);scene.environmentIntensity=d.S.env;
    [sc.left,sc.right,sc.top,sc.bottom,sc.near,sc.far]=saved.shadow;sc.updateProjectionMatrix();
    shadowSize(...saved.res);
    if(fogMine)scene.fog=saved.fog;fogMine=false;saved=null;d.bump();
  }
  /* push everything the time of day decides onto the lights, the sky and the reflections */
  function apply(){
    if(!L.on)return;const d=deps();save();ensureSky();
    const dir=sunVec(),day=sm(-6,14,elDeg),high=sm(2,26,elDeg),night=1-sm(-10,0,elDeg),twi=Math.max(0,1-Math.abs(elDeg-3)/12);
    const R=22,tg=d.controls.target;
    key.target.position.copy(tg);if(!key.target.parent)scene.add(key.target);key.target.updateMatrixWorld();
    key.position.set(tg.x+dir.x*R,tg.y+Math.max(dir.y,.02)*R,tg.z+dir.z*R);
    key.color.copy(mix('#ff7a38','#fff3df',sm(3,34,elDeg)));key.intensity=L.sunK*L.exp*2.1*sm(-1.5,9,elDeg)*(.4+.6*high);
    const sc=key.shadow.camera;sc.left=sc.bottom=-L.reach;sc.right=sc.top=L.reach;sc.near=.5;sc.far=90;sc.updateProjectionMatrix();
    if(key.castShadow)shadowSize(L.shadowRes);
    /* the second light is the moon at night and a cool fill from the other side by day */
    if(day>.25||!L.moon){rim.position.set(tg.x-dir.x*10,tg.y+4,tg.z-dir.z*10);rim.color.copy(C('#b4c4ff'));rim.intensity=.35*day*L.exp;}
    else{rim.position.set(tg.x-dir.x*10,tg.y+Math.max(-dir.y,.1)*10,tg.z-dir.z*10);rim.color.copy(C('#8fa8ff'));rim.intensity=.7*night*L.exp;}
    hemi.color.copy(mix(mix('#0a1024','#e8a07a',twi*1.2+day*.2),'#c4d8ff',day*day));hemi.groundColor.copy(mix('#07080c','#44444a',day));hemi.intensity=(.12+.36*day)*L.exp;
    scene.environmentIntensity=d.S.env*(.16+.84*day)*L.exp*(.8+.2*high);
    const horizon=mix(mix('#05070d','#e0a074',twi*1.3+day*.15),'#b9cade',day*day);
    if(L.fog>0){scene.fog=new THREE.Fog(horizon,L.fog*.25,L.fog);fogMine=true;}else if(fogMine){scene.fog=saved.fog;fogMine=false;}
    sky.visible=L.sky;stars.visible=L.sky&&L.stars;
    const u=sky.material.uniforms;u.sunPosition.value.copy(dir);u.turbidity.value=1.5+L.haze*14;u.rayleigh.value=.7+(1-day)*1.6+twi*.6;u.mieCoefficient.value=.003+L.haze*.012;
    u.cloudCoverage.value=L.clouds;u.cloudDensity.value=.25+L.clouds*.45;
    const sk=clamp(night*1.1-.1,0,1);stars.material.color.setScalar(sk);if(sk<.02)stars.visible=false;
    d.bump();
  }
  function setOn(v){L.on=!!v;if(L.on)apply();else{if(sky){sky.visible=false;stars.visible=false;}restore();}deps().bump();rebuild();refreshSummary();}
  /* lights you add. Each has a gizmo (a dot for the light, a diamond for where it aims, a beam outline) that lives in the overlay scene,
     so it never reaches an export, a render or a screenshot. The gizmo and the panel edit the same record. */
  const rig=[];let seq=0,sel=null,part='light',listHook=()=>{},paneSync=[],paneRepaint=()=>{};
  const grp=new THREE.Group();grp.userData.noView=true;if(overlay)overlay.add(grp);const show=v=>{grp.visible=!!v;};
  const r3=a=>[+(+a[0]).toFixed(3),+(+a[1]).toFixed(3),+(+a[2]).toFixed(3)];
  const NAMES={dir:'Sun',spot:'Spot',point:'Point',area:'Area',amb:'Ambient'},aims=t=>t==='spot'||t==='dir'||t==='area';
  function makeGizmo(item){
    const mk=(geo,col)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,toneMapped:false,depthTest:false,transparent:true}));m.renderOrder=1000;m.userData.noView=true;m.userData.lightItem=item;return m;};
    const m=mk(new THREE.SphereGeometry(.14,16,12),item.color),aim=mk(new THREE.OctahedronGeometry(.11),0xffffff);m.userData.part='light';aim.userData.part='aim';
    for(const h of [m,aim]){const hit=new THREE.Mesh(new THREE.SphereGeometry(.34,8,6),new THREE.MeshBasicMaterial({visible:false}));hit.userData.lightItem=item;hit.userData.part=h.userData.part;hit.userData.noView=true;h.add(hit);}
    const lm=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthTest:false,toneMapped:false});
    const line=new THREE.LineSegments(new THREE.BufferGeometry(),lm);line.renderOrder=999;line.frustumCulled=false;line.userData.noView=true;
    grp.add(m,aim,line);item.gz={m,aim,line};syncGizmo(item);
  }
  function killGizmo(item){const g=item.gz;if(!g)return;for(const o of [g.m,g.aim,g.line]){grp.remove(o);o.geometry.dispose();o.material.dispose();o.traverse(c=>{if(c!==o&&c.geometry){c.geometry.dispose();c.material.dispose();}});}item.gz=null;}
  const _a=new THREE.Vector3(),_b=new THREE.Vector3();
  function syncGizmo(item){
    const g=item.gz;if(!g)return;const live=item.on!==false;
    g.m.position.set(...item.pos);g.m.material.color.set(item.color);g.m.visible=live||item===sel;g.m.material.opacity=live?1:.4;
    const ai=aims(item.type);g.aim.visible=ai&&(item===sel);g.aim.position.set(...item.target);
    /* a line from the light to where it aims; a spot also gets the outline of its cone, so you can see what it will hit */
    const pts=[];
    if(ai&&item===sel){
      const P=_a.set(...item.pos),T=_b.set(...item.target);pts.push(P.x,P.y,P.z,T.x,T.y,T.z);
      if(item.type==='spot'){
        const dir=T.clone().sub(P),len=Math.max(dir.length(),.01);dir.normalize();const up=Math.abs(dir.y)>.95?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);
        const u=new THREE.Vector3().crossVectors(dir,up).normalize(),v=new THREE.Vector3().crossVectors(dir,u),R=Math.tan(item.angle*Math.PI/180)*len,N=24;let prev=null;
        for(let i=0;i<=N;i++){const th=i/N*Math.PI*2,c=T.clone().addScaledVector(u,Math.cos(th)*R).addScaledVector(v,Math.sin(th)*R);if(prev)pts.push(prev.x,prev.y,prev.z,c.x,c.y,c.z);if(i%6===0)pts.push(P.x,P.y,P.z,c.x,c.y,c.z);prev=c;}
      }
    }
    g.line.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.line.visible=pts.length>0;g.line.geometry.computeBoundingSphere();
  }
  /* constant size on screen, however far the camera is */
  function frame(){
    for(const it of rig){const g=it.gz;if(!g)continue;g.m.scale.setScalar(clamp(camera.position.distanceTo(g.m.position)*.11,.35,4)*(it===sel&&part==='light'?1.35:1));g.aim.scale.setScalar(clamp(camera.position.distanceTo(g.aim.position)*.11,.35,4)*(it===sel&&part==='aim'?1.35:1));}
  }
  const REC=(type,patch,fb)=>{
    const d=deps(),t=d.controls.target,n=rig.length;
    const item={type,color:'#ffffff',intensity:type==='dir'?2:type==='spot'?60:type==='area'?8:type==='amb'?.6:20,temp:6500,size:type==='area'?1.2:.15,decay:2,pos:[t.x+(n%3-1)*2,t.y+3,t.z+Math.floor(n/3)*-1.5+1],target:[t.x,t.y,t.z],angle:35,penumbra:.35,shadow:false,on:true,...(patch||{})};
    item.pos=r3(item.pos);
    /* projects saved before the aim was kept have no target: use where the view was looking (fb) */
    item.target=r3((patch&&patch.target)||fb||item.target);item.angle=+item.angle||35;item.penumbra=item.penumbra==null?.35:+item.penumbra;item.shadow=!!item.shadow;item.on=item.on!==false;
    return item;
  };
  function addSync(type,patch,fb){
    const d=deps(),item=REC(type,patch,fb);
    const r=d.api.light({op:'add',type,temp:item.temp,size:item.size,decay:item.decay,color:item.color,intensity:item.intensity,pos:item.pos,target:item.target,angle:item.angle,penumbra:item.penumbra,shadow:item.shadow,on:item.on});
    item.id=r.id;item.name=(patch&&patch.name)||NAMES[type]+' '+(++seq);if(patch&&patch.set)item.set=patch.set;
    makeGizmo(item);rig.push(item);d.bump();listHook();refreshSummary();return item;
  }
  const addLight=async(type,patch)=>{const item=addSync(type,patch);paneRepaint();return item;};
  function setSync(item,patch){
    Object.assign(item,patch);if(patch.pos)item.pos=r3(item.pos);if(patch.target)item.target=r3(item.target);const d=deps();
    d.api.light({op:'set',id:item.id,temp:item.temp,size:item.size,decay:item.decay,color:item.color,intensity:item.intensity,pos:item.pos,target:item.target,angle:item.angle,penumbra:item.penumbra,shadow:item.shadow,on:item.on});
    syncGizmo(item);d.bump();refreshSummary();
  }
  const setLight=async(item,patch)=>setSync(item,patch);
  function removeSync(item){
    const d=deps();if(sel===item)select(null);d.api.light({op:'delete',id:item.id});killGizmo(item);rig.splice(rig.indexOf(item),1);d.bump();listHook();refreshSummary();
  }
  const removeLight=async item=>removeSync(item);
  function clearSync(){for(const it of rig.slice())removeSync(it);}
  const clearLights=async()=>{clearSync();paneRepaint();};
  const MATERIAL_SET='material-preset';
  const removeMaterialRig=()=>{rig.filter(it=>it.set===MATERIAL_SET).forEach(removeSync);paneRepaint();};
  function materialRig(records){
    const old=rig.filter(it=>it.set===MATERIAL_SET),next=[];
    // Create the replacement before removing anything, and only replace records tagged by this workflow.
    try{for(const r of records)next.push(addSync(r.type,{...r,set:MATERIAL_SET}));}
    catch(e){next.forEach(removeSync);throw e;}
    old.forEach(removeSync);paneRepaint();
    return next;
  }
  const clean=({type,color,intensity,temp,size,decay,pos,target,angle,penumbra,shadow,on,name,set})=>({type,color,intensity,temp,size,decay,pos:[...pos],target:[...(target||[0,0,0])],angle,penumbra,shadow:!!shadow,on:on!==false,name,...(set?{set}:{})});
  /* selection: a light or its aim point is picked in the viewport or the list; the transform gizmo moves it */
  function select(item,p){
    p=p||'light';if(item===sel&&(!item||p===part)){return;}
    const d=deps(),prev=sel;sel=item||null;part=sel?(aims(sel.type)?p:'light'):'light';
    if(sel){if(ctx.deselectObject)ctx.deselectObject();tc.attach(part==='aim'?sel.gz.aim:sel.gz.m);tc.setMode('translate');}
    else if(tc.object&&tc.object.userData&&tc.object.userData.lightItem)tc.detach();
    if(prev)syncGizmo(prev);if(sel)syncGizmo(sel);listHook();paneRepaint();if(sel&&ctx.reveal)ctx.reveal();d.bump();
  }
  tc.addEventListener('objectChange',()=>{
    const o=tc.object;if(!sel||!o||!o.userData||o.userData.lightItem!==sel)return;
    const q=o.position.toArray();if(o.userData.part==='aim')setSync(sel,{target:q});else setSync(sel,{pos:q});paneSync.forEach(f=>f());
  });
  tc.addEventListener('dragging-changed',e=>{if(!e.value&&sel&&ctx.commit)ctx.commit();}); /* one finished drag is one undo step */
  const _ray=new THREE.Raycaster();
  function pick(origin,direction){
    _ray.set(origin,direction);const hits=_ray.intersectObjects(grp.children,true);
    for(const h of hits){let n=h.object;while(n&&!(n.userData&&n.userData.lightItem))n=n.parent;if(!n||!n.userData.lightItem.gz)continue;const own=h.object.parent&&h.object.parent.userData&&h.object.parent.userData.lightItem?h.object.parent:h.object;if(own.visible)return {item:n.userData.lightItem,part:n.userData.part||'light'};}
    return null;
  }
  /* the whole rig as data, and putting a rig back (undo, open a project) without async gaps */
  const rigData=()=>rig.map(clean);
  function setRig(arr,fb){
    arr=arr||[];const same=arr.length===rig.length&&arr.every((a,i)=>a.type===rig[i].type);const keep=sel?rig.indexOf(sel):-1,kp=part;
    if(same)arr.forEach((a,i)=>{const c=clean(a),r=rig[i];if(JSON.stringify(clean(r))!==JSON.stringify(c)){if(!c.set)delete r.set;setSync(r,c);}});
    else{clearSync();arr.forEach(a=>addSync(a.type,a,fb));}
    if(keep>=0&&rig[keep]){sel=null;select(rig[keep],kp);}else if(sel&&!rig.includes(sel))select(null);
    listHook();paneRepaint();
  }
  const state=()=>({L:{...L,auto:false},rig:rigData(),studio:studioData()});
  async function restoreState(s,fb){
    if(!s)return;setOn(false);clearSync();setStudio(s.studio||defaultStudio);Object.assign(L,initialSun,s.L||{});L.auto=false;
    for(const it of s.rig||[])addSync(it.type,it,fb);
    setOn(L.on);paneRepaint();
  }
  /* an editable three-light portrait rig. It only ADDS lights (your other lights, the sun and the environment stay), and its lights are named so the set can be removed again. */
  function portrait(){
    const d=deps(),S=d.S,box=new THREE.Box3();
    const o=S.objs.find(x=>x.id===S.sel&&x.holder);if(o)box.setFromObject(o.holder);else S.objs.forEach(x=>{if(x.holder&&x.vis!==false)box.expandByObject(x.holder);});
    const c=new THREE.Vector3(),sz=new THREE.Vector3();if(box.isEmpty()){c.copy(d.controls.target);sz.set(1.5,1.5,1.5);}else{box.getCenter(c);box.getSize(sz);}
    const R=clamp(Math.max(sz.x,sz.y,sz.z)*1.6,2.2,14),aim=[c.x,c.y+sz.y*.08,c.z];
    const P=(x,y,z)=>[c.x+x*R,c.y+y*R+sz.y*.1,c.z+z*R];
    const mkOne=(type,o2)=>addSync(type,{target:aim,...o2,set:'portrait'});
    return [mkOne('spot',{name:'Portrait key',pos:P(-.7,.75,.9),color:'#fff1e0',intensity:60*R*R/9,angle:28,penumbra:.5,shadow:true}),
      mkOne('point',{name:'Portrait fill',pos:P(.9,.2,.8),color:'#cfe0ff',intensity:7*R*R/9}),
      mkOne('spot',{name:'Portrait rim',pos:P(.5,.65,-1.0),color:'#ffffff',intensity:45*R*R/9,angle:35,penumbra:.6})];
  }
  const removePortrait=()=>{rig.filter(i=>i.set==='portrait').forEach(removeSync);};
  /* The authored Studio rig is separate from both the environment map and temporary viewport fill. */
  function studioPane(parent,ui){
    const {el,btn,sec,sliderRow}=ui,s=sec(parent,'Scene lighting'),row=el('div','chips'),note=el('div','note');
    const manual=el('div'),events=[];
    const useStudio=btn('Use Studio lights','',()=>{setOn(false);ctx.commit?.();});
    let restoreFill=2;
    const compare=btn('Without preview fill','',()=>{
      const {S}=deps();if(S.bright!==0)restoreFill=S.bright??2;
      ctx.setPreviewFill?.(S.bright===0?restoreFill:0);refreshSummary();
    });
    compare.dataset.lightingCompare='1';
    const neutral=btn('Neutral studio','',()=>{
      const st=structuredClone(defaultStudio);
      st.key.color='#ffffff';st.fill.color='#ffffff';st.fill.ground='#434343';st.rim.color='#ffffff';
      setStudio(st);ctx.commit?.();
    });
    const back=btn('Back to material','',()=>ctx.returnMaterial?.());back.hidden=true;back.dataset.lightingBack='1';
    for(const b of [compare,useStudio,back,neutral])b.style.minHeight='44px';
    row.append(compare,useStudio,back);s.append(note,row,manual);
    manual.append(el('div','note','Neutral studio resets only the three built-in lights. It keeps the environment and every light you added.'));
    const options=el('div','chips');options.append(neutral);manual.append(options);
    const add=(label,get,set,min,max,step,fmt)=>events.push(sliderRow(manual,label,get,v=>{if(L.on)return;set(v);deps().bump();refreshSummary();},min,max,step,fmt).sync);
    const horizontal=()=>Math.hypot(key.position.x,key.position.z);
    const angle=key=>Math.round(key);
    add('Key strength',()=>key.intensity,v=>{key.intensity=clamp(v,0,20);},0,6,.1);
    add('Key direction',()=>((Math.atan2(key.position.z,key.position.x)/rad)+360)%360,v=>{const r=horizontal()||5;key.position.x=r*Math.cos(v*rad);key.position.z=r*Math.sin(v*rad);},0,360,1,v=>angle(v)+'°');
    add('Key elevation',()=>Math.atan2(key.position.y,horizontal())/rad,v=>{key.position.y=(horizontal()||5)*Math.tan(clamp(v,-80,80)*rad);},-80,80,1,v=>angle(v)+'°');
    add('Ambient fill',()=>hemi.intensity,v=>{hemi.intensity=clamp(v,0,20);},0,2,.05);
    add('Rim strength',()=>rim.intensity,v=>{rim.intensity=clamp(v,0,20);},0,3,.05);
    const sync=()=>{
      const preview=ctx.canPreview?.()!==false,off=deps().S.bright===0;
      compare.disabled=!preview;compare.setAttribute('aria-pressed',off);
      manual.hidden=L.on;useStudio.hidden=!L.on;back.hidden=!ctx.hasMaterialReturn?.();
      note.textContent=(L.on?'Sun and sky owns the key, fill and rim. Your Studio settings are kept.':'Studio lights shape the scene; the environment controls reflections and image-based light.')+' '+(preview?'Without preview fill shows the authored lights in this view. This only affects the viewport and viewport PNG, not your saved lighting or Final Render.':'WebGL preview is unavailable; lighting values remain editable and saved.');
      if(!L.on)for(const f of events)f();
    };
    studioHook=sync;sync();
  }
  /* ---- panel ---- */
  let paneHost=null,rebuild=()=>{},syncTime=null;
  function pane(parent,ui){
    const {sliderRow,chipRow,btn,el,sec,toast}=ui;
    const host=el('div');parent.appendChild(host);paneHost=host;
    const build=()=>{
      host.innerHTML='';
      const s=sec(host,'Sun and sky');
      s.appendChild(el('div','note','A real sun path with a sky, clouds, stars and a moon. Time, place and season decide the light. Off, your scene keeps the lights it has.'));
      const tg=el('div','chips');
      const tgl=(label,get,fn)=>{const b=el('button','chip',label);b.setAttribute('aria-pressed',!!get());b.addEventListener('click',()=>{fn(!get());b.setAttribute('aria-pressed',!!get());});tg.appendChild(b);};
      tgl('Sun and sky',()=>L.on,v=>{setOn(v);ctx.commit?.();});
      if(L.on){tgl('Sky',()=>L.sky,v=>{L.sky=v;apply();});tgl('Stars',()=>L.stars,v=>{L.stars=v;apply();});tgl('Moon',()=>L.moon,v=>{L.moon=v;apply();});
        tgl('Play day',()=>L.auto,v=>{L.auto=v;if(!v)apply();});}
      s.appendChild(tg);
      if(!L.on)return;
      const pr=el('div','chips');[['Sunrise',3,0],['Morning',28,0],['Noon',null,0],['Golden hour',9,1],['Dusk',-4,1],['Night',null,2]].forEach(([l,e,k])=>pr.appendChild(btn(l,'',()=>{L.hour=k===2?0:e==null?12:hourFor(e,k===1);apply();timeRow.sync&&timeRow.sync();})));s.appendChild(pr);
      const timeRow=sliderRow(s,'Time',()=>L.hour,v=>{L.hour=v;apply();info.textContent=readout();},0,24,.05,hhmm);
      const info=el('div','note','');const readout=()=>'Sun '+(elDeg>=0?Math.round(elDeg)+'° above the horizon':Math.round(-elDeg)+'° below the horizon');info.textContent=readout();s.appendChild(info);syncTime=()=>{timeRow.sync&&timeRow.sync();info.textContent=readout();};
      sliderRow(s,'Day speed',()=>L.speed,v=>{L.speed=v;},.05,6,.05,v=>(+v).toFixed(2)+' h/s');
      sliderRow(s,'Latitude',()=>L.lat,v=>{L.lat=v;apply();info.textContent=readout();},-70,70,1,v=>Math.round(v)+'°');
      sliderRow(s,'Season',()=>L.season,v=>{L.season=v;apply();info.textContent=readout();},0,1,.01,v=>v<.15||v>.85?'Winter':v<.4?'Spring':v<.6?'Summer':'Autumn');
      sliderRow(s,'Turn the world',()=>L.north,v=>{L.north=v;apply();},0,360,1,v=>Math.round(v)+'°');
      sliderRow(s,'Haze',()=>L.haze,v=>{L.haze=v;apply();},0,1,.01);
      sliderRow(s,'Clouds',()=>L.clouds,v=>{L.clouds=v;apply();},0,1,.01);
      sliderRow(s,'Sun strength',()=>L.sunK,v=>{L.sunK=v;apply();},0,2,.05);
      sliderRow(s,'Exposure',()=>L.exp,v=>{L.exp=v;apply();},.2,3,.05);
      sliderRow(s,'Fog distance',()=>L.fog,v=>{L.fog=v;apply();},0,200,5,v=>+v?Math.round(v)+' m':'Off');
      s.appendChild(el('div','sub','Shadows'));
      chipRow(s,[['1024','Soft'],['2048','Normal'],['4096','Sharp']],v=>String(L.shadowRes)===v,v=>{L.shadowRes=+v;apply();});
      sliderRow(s,'Shadow reach',()=>L.reach,v=>{L.reach=v;apply();},4,40,1,v=>Math.round(v)+' m');
    };
    rebuild=build;build();
    /* lights you add */
    const ls=sec(ui.lights||parent,'Scene lights');
    ls.appendChild(el('div','note','Lights you add. Tap a dot in the viewport (or a name here) to select it, then drag it. A spot also has a diamond: drag that to aim it.'));
    const row=el('div','chips');
    row.append(btn('+ Point','',()=>{select(addSync('point'));}),btn('+ Spot','',()=>{select(addSync('spot'));}),btn('+ Sun','',()=>{select(addSync('dir'));}),btn('+ Area','',()=>{select(addSync('area'));}),btn('+ Ambient','',()=>{select(addSync('amb'));}),btn('Remove all','',()=>{clearSync();paintList();commit();}));
    ls.appendChild(row);
    const pr=el('div','chips');pr.append(btn('Studio portrait','',()=>{const a=portrait();select(a[0]);paintList();commit();}),btn('Remove portrait','',()=>{removePortrait();paintList();commit();}));
    ls.appendChild(pr);ls.appendChild(el('div','note','Studio portrait adds a key, a fill and a rim light around what is selected. It keeps everything else; each light stays editable.'));
    const list=el('div');ls.appendChild(list);
    const commit=()=>{if(ctx.commit)ctx.commit();};
    function paintList(){
      list.innerHTML='';paneSync=[];
      if(!rig.length)list.appendChild(el('div','note','No lights yet.'));
      rig.forEach(it=>{
        const b=el('button','chip',(sel===it?'▾ ':'▸ ')+it.name+(it.set===MATERIAL_SET?' · Material preset':'')+(it.on===false?' (off)':''));b.setAttribute('aria-expanded',sel===it);b.style.margin='4px 0';b.addEventListener('click',()=>{if(sel===it)select(null);else select(it);});list.appendChild(b);
        if(sel!==it)return;
        const box=el('div');box.style.cssText='padding:4px 0 8px';
        const done=()=>commit();
        const cr=el('div','row');cr.innerHTML='<label>Colour</label><input type="color" style="width:100%;height:28px;border:1px solid var(--line);background:none;padding:0"><output></output>';
        const ci=cr.querySelector('input');ci.value=it.color;ci.addEventListener('input',()=>setSync(it,{color:ci.value}));ci.addEventListener('change',done);box.appendChild(cr);
        const S1=(label,get,fn,lo,hi,st,fmt)=>{const r=sliderRow(box,label,get,fn,lo,hi,st,fmt);if(r&&r.sync)paneSync.push(r.sync);return r;};
        if(it.type==='area')box.appendChild(el('div','note','Area softbox: shapes highlights on PBR materials. It does not cast viewport shadows; Final Render approximates it as a soft emitter.'));
        if(it.type==='amb')box.appendChild(el('div','note','Hemisphere fill. Position changes which side is lit, not distance. This light does not cast shadows.'));
        S1('Strength',()=>it.intensity,v=>setSync(it,{intensity:v}),0,it.type==='dir'?10:it.type==='amb'?3:it.type==='area'?60:300,it.type==='dir'||it.type==='amb'?.05:1);
        S1('Warmth',()=>it.temp||6500,v=>setSync(it,{temp:v}),2000,10000,100,v=>Math.round(v)+' K');
        if(it.type!=='dir'&&it.type!=='amb')S1(it.type==='area'?'Panel size':'Softness',()=>it.size,v=>setSync(it,{size:v}),it.type==='area'?.2:0,it.type==='area'?6:1.5,.05);
        if(it.type==='point'||it.type==='spot')S1('Falloff',()=>it.decay==null?2:it.decay,v=>setSync(it,{decay:v}),0,2,.1,v=>v<.2?'none':v>1.9?'real':v.toFixed(1));
        box.appendChild(el('div','sub','Position'));
        ['X','Y','Z'].forEach((a,i)=>S1(a,()=>it.pos[i],v=>{const p=[...it.pos];p[i]=v;setSync(it,{pos:p});},-25,25,.05));
        if(aims(it.type)){box.appendChild(el('div','sub','Aims at'));['X','Y','Z'].forEach((a,i)=>S1(a,()=>it.target[i],v=>{const p=[...it.target];p[i]=v;setSync(it,{target:p});},-25,25,.05));
          const row2=el('div','chips'),pickObj=el('select','field');
          pickObj.setAttribute('aria-label','Aim point: object');
          const blank=el('option');blank.textContent='Choose an object';blank.value='';pickObj.append(blank);
          for(const o of deps().S.objs.filter(x=>x.holder)){const opt=el('option');opt.textContent=o.name;opt.value=String(o.id);pickObj.append(opt);}
          const aim=btn('Aim at object','',()=>{const o=deps().S.objs.find(x=>String(x.id)===pickObj.value&&x.holder);if(!o){toast('Choose an object first.');return;}const c=new THREE.Box3().setFromObject(o.holder).getCenter(new THREE.Vector3());setSync(it,{target:c.toArray()});paneSync.forEach(f=>f());commit();});
          aim.disabled=true;pickObj.addEventListener('change',()=>{aim.disabled=!pickObj.value;});row2.append(pickObj,aim);box.appendChild(row2);}
        if(it.type==='spot'){S1('Cone angle',()=>it.angle,v=>setSync(it,{angle:v}),5,80,1,v=>Math.round(v)+'°');S1('Edge softness',()=>it.penumbra,v=>setSync(it,{penumbra:v}),0,1,.01);}
        if(it.type!=='point'&&it.type!=='area'&&it.type!=='amb'){
          const sb=el('button','chip','Casts shadows');sb.setAttribute('aria-pressed',!!it.shadow);
          const warn=el('div','note','');const showWarn=()=>{const off=!deps().S.shadows;warn.hidden=!(off&&it.shadow);warn.textContent=off&&it.shadow?'Scene shadows are off, so this light casts none yet. ':'';if(!warn.hidden){const g=btn('Turn on scene shadows','',()=>{deps().api.run({cmd:'environment',shadows:true});showWarn();commit();});warn.appendChild(g);}};
          sb.addEventListener('click',()=>{setSync(it,{shadow:!it.shadow});sb.setAttribute('aria-pressed',!!it.shadow);showWarn();commit();});box.append(sb,warn);showWarn();
        }
        const on=el('button','chip','Light is on');on.setAttribute('aria-pressed',it.on!==false);on.addEventListener('click',()=>{setSync(it,{on:it.on===false});on.setAttribute('aria-pressed',it.on!==false);paintList();commit();});box.appendChild(on);
        box.appendChild(btn('Delete light','',()=>{removeSync(it);paintList();commit();}));
        list.appendChild(box);
      });
    }
    paintList();paneRepaint=paintList;
  }
  /* what is lighting the scene right now, in one place */
  function summary(parent,ui){
    const {el,sec}=ui,s=sec(parent,'What lights this scene');const box=el('div','note');s.appendChild(box);
    const paint=()=>{const d=deps(),S=d.S,n=rig.filter(i=>i.on!==false).length;
      const rows=[['Environment',(S.hdri?'HDRI':'Studio room')+' · base strength '+(+S.env).toFixed(2)+(L.on?' · scaled by daylight':'')],
        [L.on?'Sun and sky':'Studio key light',L.on?'on · it drives the key light and the sky':'strength '+(+key.intensity).toFixed(1)],
        ['Scene lights',n?n+' on'+(rig.length>n?' · '+(rig.length-n)+' off':''):'none'],
        ['Shadows',S.shadows?'on':'off for the whole scene']];
      box.innerHTML='';rows.forEach(([k,v])=>{const r=el('div');r.textContent=k+': '+v;box.appendChild(r);});};
    paint();summaryHook=paint;
  }
    return {L,pane,studioPane,summary,state,restoreState,studioData,setStudio,setEnvironment,materialRig,removeMaterialRig,setRig,rigData,apply,setOn,addLight,removeLight,clearLights,rig,select,pick,frame,show,tc,toggle(it){setSync(it,{on:it.on===false});listHook();paneRepaint();},remove(it){removeSync(it);paneRepaint();},portrait,removePortrait,get sel(){return sel;},get part(){return part;},refreshSummary,setListHook(f){listHook=f;},gizmoOn:()=>rig.length>0,
    get on(){return L.on;},setHour(h){L.hour=((h%24)+24)%24;apply();},
    sunInfo:()=>({elevation:elDeg,dir:dirV.toArray()}),
    skyMesh:()=>sky&&sky.visible?sky:null,
    skyVis(v){if(!sky)return;if(!v){sky._h=[sky.visible,stars.visible];sky.visible=false;stars.visible=false;}else if(sky._h){sky.visible=sky._h[0];stars.visible=sky._h[1];sky._h=null;}},
    tick(t,dt){
      if(!L.on)return;
      if(sky){sky.position.copy(camera.position);stars.position.copy(camera.position);sky.material.uniforms.time.value=t;}
      if(L.auto){L.hour=(L.hour+dt*L.speed)%24;apply();if((ct+=dt)>.25){ct=0;syncTime&&syncTime();}}
    }};
}
