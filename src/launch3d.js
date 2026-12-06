/* A live 3D space behind the 3D start screen: its own small renderer (so it never touches the editor scene), a grid floor, a few shapes
   and a slow orbit. Starts only when WebGL is there; start() returns null otherwise and the caller keeps its 2D drawing.
   Pauses when hidden, draws one still frame under prefers-reduced-motion, and frees its GL context on stop(). */
export function startLaunch3D(THREE,host,{reduce=false}={}){
  let r;const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.className='l3d';
  try{r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'low-power'});}catch(e){return null;}
  r.setClearColor(0x0c0b0b,1);r.toneMapping=THREE.ACESFilmicToneMapping;r.outputColorSpace=THREE.SRGBColorSpace;
  host.insertBefore(cv,host.firstChild);
  const sc=new THREE.Scene();sc.fog=new THREE.Fog(0x0c0b0b,9,26);
  const cam=new THREE.PerspectiveCamera(46,1,.1,80);
  sc.add(new THREE.HemisphereLight(0xfff4e6,0x2a2622,.9));const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(4,7,5);sc.add(key);
  const grid=new THREE.GridHelper(60,60,0xa89e8e,0x4a443c);grid.material.transparent=true;grid.material.opacity=.7;sc.add(grid);
  const mat=(c,m=.25,ro=.4)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:ro});
  const items=[];
  const add=(g,m,x,z,y0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y0,z);sc.add(o);items.push({o,y0,ph:Math.random()*6.28,sp:.2+Math.random()*.3});return o;};
  add(new THREE.BoxGeometry(1.4,1.4,1.4),mat(0xe9dfcb,.1,.5),-2.6,-1.2,.7);
  add(new THREE.SphereGeometry(.9,40,24),mat(0xb7b2aa,.8,.25),2.4,-2.2,.9);
  add(new THREE.TorusKnotGeometry(.7,.24,120,16),mat(0xd9c9a8,.6,.3),.2,-4.6,1.2);
  add(new THREE.ConeGeometry(.8,1.8,32),mat(0x8d8a85,.2,.6),-3.8,-4.2,.9);
  add(new THREE.CylinderGeometry(.55,.55,2.2,32),mat(0xcfc7ba,.3,.45),4.2,-.4,1.1);
  let w=0,h=0,raf=0,stopped=false,t0=performance.now();
  const size=()=>{const dpr=Math.min(1.5,devicePixelRatio||1),W=Math.max(1,innerWidth),H=Math.max(1,innerHeight);if(W===w&&H===h)return;w=W;h=H;r.setPixelRatio(dpr);r.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();};
  const frame=t=>{
    size();const s=(t-t0)/1000,a=reduce?.6:s*.12;
    cam.position.set(Math.sin(a)*8.5,3.4+Math.sin(s*.15)*.35,Math.cos(a)*8.5);cam.lookAt(0,.7,-1.5);
    items.forEach((i,k)=>{if(!reduce){i.o.rotation.y=s*i.sp+k;i.o.position.y=i.y0+Math.sin(s*.6+i.ph)*.08;}});
    r.render(sc,cam);
  };
  const loop=t=>{if(stopped)return;if(!document.hidden)frame(t);raf=requestAnimationFrame(loop);};
  frame(t0);if(!reduce)raf=requestAnimationFrame(loop);
  addEventListener('resize',size);
  return {canvas:cv,stop(){stopped=true;cancelAnimationFrame(raf);removeEventListener('resize',size);try{items.forEach(i=>{i.o.geometry.dispose();i.o.material.dispose();});r.dispose();r.forceContextLoss();}catch(e){}cv.remove();}};
}
