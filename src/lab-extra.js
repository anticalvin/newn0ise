import {record} from './hub.js';
/* every sketch you run becomes (or updates) the Lab node, with the values that made it */
let t=0;const save=()=>{clearTimeout(t);t=setTimeout(()=>{try{record({tool:'lab',name:LABELS[current]||'Sketch',layers:[{name:LABELS[current]||'Sketch',kind:'p5'}],params:{Sketch:LABELS[current]||'Custom code',Seed:seed,Aspect:aspect,...Object.fromEntries(Object.entries(params||{}).map(([k,v])=>[k,typeof v==='number'?Math.round(v*100)/100:v]))}});}catch(e){}},1500);};
addEventListener('message',e=>{if(e.data&&e.data.n0ise)save();});document.addEventListener('change',save);document.addEventListener('input',save);

/* publishPath(points) in a sketch: the latest path is kept here, turned into a tube in the 3D page, and sent again on Update so the same object keeps its look, paint and place */
{let labPath=null;const pid=(()=>{try{let v=localStorage.getItem('n0.labpath.id');if(!v){v='lp'+Math.random().toString(36).slice(2,10);localStorage.setItem('n0.labpath.id',v);}return v;}catch(e){return 'lp'+Math.random().toString(36).slice(2,10);}})();
  const bar=$('pathbar'),info=$('pathinfo');
  addEventListener('message',e=>{const d=e.data;if(!d||!d.n0ise||d.type!=='path'||e.source!==$('preview').contentWindow)return;
    import('./pathtube.js').then(m=>{const p=m.pathFromSketch(d);if(!p){info.textContent='The path needs at least 2 points.';bar.hidden=false;return;}labPath=p;bar.hidden=false;info.textContent='Path: '+(p.p.length/3)+' points';});});
  const send=async(open,as)=>{if(!labPath){return;}const [h,pt]=await Promise.all([import('./handoff.js'),import('./pathtube.js')]);
    const msg={id:pid,rev:Date.now(),path:labPath,...(as?{as}:{})};
    await h.put(new Blob([JSON.stringify(msg)],{type:'application/json'}),{from:'lab',path:true},'lab-path');
    try{const bc=new BroadcastChannel('n0ise-lab-path');bc.postMessage(msg);bc.close();}catch(e){}
    if(open)window.open('3d.html#from='+(as==='volume'?'labvolume':'labpath'),'n0ise-3d');else $('status').textContent='Sent the new path to 3D.';};
  $('pathMake').addEventListener('click',()=>send(true));$('pathVol').addEventListener('click',()=>{if(!labPath)return;if(labPath.p.length<9){info.textContent='A body needs at least three points.';return;}send(true,'volume');});$('pathUpdate').addEventListener('click',()=>send(false));}

/* publishMesh("name", geometry) in a sketch: the sketch's geometry becomes a real object in 3D (and a GLB, OBJ or STL file). The message comes from a sandboxed
   iframe, so it is validated strictly (names, counts, finite numbers, indices in range) before anything is built. Update linked object keeps the same object. */
{let labMesh=null;const mid=(()=>{try{let v=localStorage.getItem('n0.labmesh.id');if(!v){v='lm'+Math.random().toString(36).slice(2,10);localStorage.setItem('n0.labmesh.id',v);}return v;}catch(e){return 'lm'+Math.random().toString(36).slice(2,10);}})();
  const bar=$('meshbar'),info=$('meshinfo'),kit=()=>import('./model/p5bridge.js');
  const say=t=>{info.textContent=t;bar.hidden=false;};
  const save=(name,bytes,mime)=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([bytes],{type:mime}));a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);};
  addEventListener('message',e=>{const d=e.data;if(!d||!d.n0ise||d.type!=='mesh'||e.source!==$('preview').contentWindow)return;
    kit().then(m=>{const v=m.validateMeshMessage(d);if(!v.ok){say('The sketch sent a mesh that cannot be used: '+v.reason+'.');return;}labMesh={id:mid,rev:Date.now(),name:(typeof LABELS!=='undefined'&&LABELS[current])||'Sketch',meshes:Object.fromEntries(v.meshes.map(x=>[x.name,x]))};say('Mesh: '+v.meshes.map(x=>x.name).join(', ')+' · '+v.triangles.toLocaleString()+' triangles');});});
  const built=async()=>{if(!labMesh)return null;const [m,{toGLB,toSTL,toOBJ}]=await Promise.all([kit(),import('./model/export.js')]);const r=m.evaluateMeshes(labMesh.meshes);if(!r.ok){say('The mesh could not be built: '+r.errors[0].message);return null;}return {r,m,toGLB,toSTL,toOBJ};};
  const send=async open=>{if(!labMesh){say('Nothing to send yet. Call publishMesh("name", geometry) in your sketch.');return;}const h=await import('./handoff.js');
    await h.put(new Blob([JSON.stringify(labMesh)],{type:'application/json'}),{from:'lab',mesh:true},'lab-mesh');
    try{const bc=new BroadcastChannel('n0ise-lab-mesh');bc.postMessage(labMesh);bc.close();}catch(e){}
    if(open)window.open('studio.html#from=labmesh','n0ise-3d');else $('status').textContent='Sent the new mesh. The linked object in 3D updates if it is open; if you changed the source, press Update linked object once 3D shows it.';};
  $('meshMake').addEventListener('click',()=>send(true));$('meshUpdate').addEventListener('click',()=>send(false));
  $('meshGlb').addEventListener('click',async()=>{const b=await built();if(b)save('sketch.glb',b.toGLB(b.r),'model/gltf-binary');});
  $('meshStl').addEventListener('click',async()=>{const b=await built();if(b)save('sketch.stl',b.toSTL(b.r),'model/stl');});
  $('meshObj').addEventListener('click',async()=>{const b=await built();if(!b)return;const o=b.toOBJ(b.r);save('sketch.obj',o.obj,'text/plain');if(o.mtl)save('sketch.mtl',o.mtl,'text/plain');});
  $('meshBundle').addEventListener('click',async()=>{const b=await built();if(!b)return;save('sketch.n0model.json',JSON.stringify(b.m.makeBundle({name:'Sketch',script:b.r.script,meshes:b.r.meshes,sketch:$('code').value}))+'\n','application/json');});}
