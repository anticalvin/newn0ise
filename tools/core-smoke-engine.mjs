// Rust engine tests (group "engine:"). They run in the real Core page: the Rust/WASM kernels are compared with the JS code they replaced
// (kept as the fallback), and the page is also loaded with ?rust=0 to prove the fallback still works.  node tools/core-smoke.mjs engine:
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const PRE="const wait=ms=>new Promise(r=>setTimeout(r,ms));const R=n0.rust,T=n0.app.terrain;const same=(a,b,tol)=>{let m=0,at=-1;for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);if(d>m){m=d;at=i;}}return {m,at};};";

t('engine: Rust kernels load in the Core page','/core.html?start=island',`async()=>{${PRE}
if(!R.ok)return 'rust not loaded: '+R.error;if(!R.version)return 'no version';if(R.wasmBytes<10000)return 'wasm too small';if(R.error)return 'error '+R.error;return true}`);

t('engine: terrain generation matches the JS generator for every preset','/core.html?start=island',`async()=>{${PRE}
const out=[];for(const p of ['coast','blank','city','desert','highlands'])for(const seed of [101,7,4242]){
  R.ok=true;T.generate(seed,p);const h1=T.h.slice(),p1=T.paint.slice();R.ok=false;T.generate(seed,p);const h2=T.h.slice(),p2=T.paint.slice();R.ok=true;
  const d=same(h1,h2);let pd=0;for(let i=0;i<p1.length;i++)if(p1[i]!==p2[i])pd++;
  if(d.m>2e-4)return p+' seed '+seed+': height differs by '+d.m+' at '+d.at;if(pd>p1.length*0.0005)return p+' seed '+seed+': '+pd+' paint bytes differ';out.push(p+':'+d.m.toExponential(1)+'/'+pd);}
return true}`);

t('engine: grass scatter matches the JS scatter (same instances, same colours)','/core.html?start=coast',`async()=>{${PRE}
const g=n0.app.grass;for(const p of ['coast','highlands','blank']){T.generate(101,p);
  R.ok=true;g.scatter(101,T);const n1=g.mesh.count,m1=g.mesh.instanceMatrix.array.slice(0,n1*16),c1=g.mesh.instanceColor.array.slice(0,n1*3);
  R.ok=false;g.scatter(101,T);const n2=g.mesh.count,m2=g.mesh.instanceMatrix.array.slice(0,n2*16),c2=g.mesh.instanceColor.array.slice(0,n2*3);R.ok=true;
  if(n1!==n2)return p+': '+n1+' vs '+n2+' instances';if(p==='coast'&&n1<500)return 'too few instances '+n1;
  const dm=same(m1,m2),dc=same(c1,c2);if(dm.m>2e-3)return p+': matrix differs by '+dm.m;if(dc.m>1e-5)return p+': colour differs by '+dc.m;}
return true}`);

t('engine: save packing is byte-identical to the JS packer and round-trips','/core.html?start=island',`async()=>{${PRE}
const {unzip}=await import('/src/core/util.js');
n0.exec({cmd:'terrain.stroke',tool:'raise',center:[-30,20],radius:12,strength:0.8,duration:0.5});n0.exec({cmd:'terrain.stroke',tool:'lower',center:[40,-10],radius:9,strength:0.6,duration:0.5});
R.ok=true;const a=await T.pack();const ba=await unzip(a.h);R.ok=false;const b=await T.pack();const bb=await unzip(b.h);R.ok=true;
if(ba.length!==bb.length)return 'delta lengths '+ba.length+' vs '+bb.length;for(let i=0;i<ba.length;i++)if(ba[i]!==bb[i])return 'delta byte '+i+' differs';
const want=T.h.slice();await T.unpack(a);const d=same(want,T.h);if(d.m>1.1e-3)return 'round trip differs by '+d.m;   // the format drops changes under 1e-3 m (unchanged from the JS packer)
const bad=new Uint8Array([255,255,255,255,1,2]);if(R.deltaApply(bad,T.h)>=0)return 'malformed delta accepted';R.error=null;return true}`);

t('engine: terrain.erode (CPU kernel) matches the JS loop, undoes and redoes','/core.html?start=coast',`async()=>{${PRE}
const before=T.h.slice();const r=n0.exec({cmd:'terrain.erode',iterations:20,talus:0.3,engine:'cpu'});if(!r.ok)return r.msg;const after=T.h.slice();
if(same(before,after).m<1e-3)return 'erosion changed nothing';
T.h.set(before);R.ok=false;T.erode(20,0.3);R.ok=true;const d=same(after,T.h);if(d.m>1e-4)return 'JS loop differs from Rust by '+d.m;
T.h.set(after);n0.exec({cmd:'undo'});if(same(before,T.h).m>0)return 'undo did not restore';n0.exec({cmd:'redo'});if(same(after,T.h).m>1e-6)return 'redo differs';
const bad=n0.exec({cmd:'terrain.erode',iterations:'x',talus:-1,engine:'cpu'});if(!bad.ok)return 'defaults should apply: '+bad.msg;return true}`);

t('engine: WebGPU erosion agrees with the CPU kernel when an adapter exists (else reports why not)','/core.html?start=coast',`async()=>{${PRE}
for(let i=0;i<40&&R.gpuState==='loading';i++)await wait(250);
if(R.gpuState!=='ready'){if(!R.gpuError)return 'gpu state '+R.gpuState+' without a reason';return true}
const before=T.h.slice();const r=await n0.exec({cmd:'terrain.erode',iterations:30,talus:0.3,engine:'gpu'});if(!r.ok||!/GPU/.test(r.msg))return 'did not run on the GPU: '+r.msg;const g=T.h.slice();
T.h.set(before);R.erodeCpu(T.h,30,0.3);const d=same(g,T.h);if(d.m>1e-3)return 'GPU vs CPU differ by '+d.m;if(!R.gpuCaps||!R.gpuCaps.max_compute_invocations_per_workgroup)return 'no capabilities';return true}`);

t('engine: frame statistics come from the Rust ring and reach telemetry','/core.html?start=island&debug=1',`async()=>{${PRE}
for(let i=0;i<160&&(R.summary()?.samples||0)<6;i++)await wait(250);   // software GL under load can run at 1 fps, so allow 40 s for six framesconst s=R.summary();if(!s||s.samples<6)return 'too few samples '+JSON.stringify(s);if(!(s.p95Ms>=s.medianMs&&s.p99Ms>=s.p95Ms&&s.maxMs>=s.p99Ms))return 'percentiles out of order '+JSON.stringify(s);
const tl=n0.telemetry();if(!tl.engine||tl.engine.rust!==true||!tl.engine.version)return 'telemetry has no engine block';for(let i=0;i<20;i++)n0.app.tele.tick(performance.now());if(!/rust on/.test(document.getElementById('dbg').textContent))return 'debug overlay lacks the engine line';return true}`);

t('engine: batched scene commands, events, culling and JSON round trip','/core.html?start=island',`async()=>{${PRE}
const e=R.eng,cap=e.cmd_capacity();const cmd=new Uint32Array(R.mem.buffer,e.cmd_ptr(),cap),fl=new Float32Array(R.mem.buffer,e.cmd_ptr(),cap);
let w=0;const N=1000;for(let i=0;i<N;i++){cmd[w++]=0;cmd[w++]=i;fl[w++]=i%100*2;fl[w++]=0;fl[w++]=-Math.floor(i/100)*2-5;fl[w++]=0;fl[w++]=0;fl[w++]=0;fl[w++]=1;fl[w++]=1;fl[w++]=1;fl[w++]=1;fl[w++]=1;}
if(w>cap)return 'test batch larger than buffer';const t0=performance.now();const ran=e.flush_commands(w);const ms=performance.now()-t0;if(ran!==N)return 'ran '+ran;if(e.scene_len()!==N)return 'scene has '+e.scene_len();
const ev=new Uint32Array(R.mem.buffer,e.events_ptr(),e.events_len());if(ev.length!==N*3||ev[0]!==1||ev[1]!==0)return 'events wrong '+ev.length;const h0=ev[2];
const vp=new Float32Array(16);vp.set([1,0,0,0, 0,1,0,0, 0,0,-1.002,-1, 0,0,-0.2002,0]);const vis=e.cull(vp);if(vis<1||vis>=N)return 'cull kept '+vis+' of '+N;
cmd[0]=1;cmd[1]=h0;cmd[2]=1;cmd[3]=h0;e.flush_commands(4);const ev2=new Uint32Array(R.mem.buffer,e.events_ptr(),e.events_len());if(ev2.length!==3||ev2[0]!==2)return 'stale handle not reported';if(e.is_alive(h0))return 'destroyed entity alive';
cmd[0]=99;let threw=false;try{e.flush_commands(1)}catch(x){threw=true}if(!threw)return 'malformed command did not throw';if(!/malformed/.test(e.last_error()))return 'no error text';e.clear_error();
const j=e.scene_to_json();if(JSON.parse(j).length!==N-1)return 'json count';if(e.scene_load_json(j)!==N-1)return 'reload count';const j2=e.scene_to_json();e.scene_load_json(j2);if(e.scene_to_json()!==j2)return 'json not stable across reloads';
console.log('1000 creates in one call: '+ms.toFixed(2)+' ms');return true}`);

t('engine: ?rust=0 keeps the JS paths working','/core.html?start=island&rust=0',`async()=>{${PRE}
if(R.ok)return 'rust should be off';const h0=T.hAt(0,0);n0.exec({cmd:'terrain.stroke',tool:'raise',center:[0,0],radius:8,strength:1,duration:1});if(!(T.hAt(0,0)>h0))return 'stroke failed';
const r=n0.exec({cmd:'terrain.erode',iterations:5,engine:'cpu'});if(!r.ok||!/JS/.test(r.msg))return 'erode fallback: '+r.msg;n0.exec({cmd:'scene.new',preset:'coast',seed:5});if(n0.app.grass.mesh.count<100)return 'no grass on the JS path';
const s=await T.pack();await T.unpack(s);return true}`);

t('engine: renderer.preview starts the Rust WebGPU view, or says why it cannot (no WebGPU under software GL)','/core.html?start=coast',`async()=>{${PRE}
for(let i=0;i<40&&R.gpuState==='loading';i++)await wait(250);
const r=await n0.exec({cmd:'renderer.preview',on:true});
if(R.gpuState!=='ready'){if(r.ok)return 'view started without a GPU module';if(!/unavailable/.test(r.msg))return 'no reason given: '+r.msg;return true}
if(!r.ok)return r.msg;await wait(800);const i=R.viewInfo();if(!i.on||i.drawCalls!==3)return 'bad view info '+JSON.stringify(i);n0.exec({cmd:'renderer.preview',on:false});if(document.getElementById('rustview'))return 'canvas not removed';return true}`);

t('engine: Studio SDF boolean uses the Rust grid kernel and gives the same mesh as the JS path','/studio.html',`async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(2500);
const s=window.__studio;if(!s)return 'no studio';const api=s.api;
const run=async()=>{await api.run({cmd:'clear'});await api.run({cmd:'add',type:'sphere',name:'A',dims:[1,1,1],pos:[-0.3,0,0]});await api.run({cmd:'add',type:'sphere',name:'B',dims:[1,1,1],pos:[0.3,0,0]});
  const r=await api.run({cmd:'boolean',op:'union',a:'A',b:'B',method:'sdf',k:0.25});await wait(400);const o=s.objById(r.id);let v=0,tri=0;o.holder.traverse(m=>{if(m.isMesh){v+=m.geometry.attributes.position.count;tri+=(m.geometry.index?m.geometry.index.count:0)/3;}});return {v,tri,name:r.name};};
const R=s.rust;await s.initRust();if(!R.ok)return 'rust not loaded: '+R.error;const c0=R.calls;
const a=await run();if(R.calls<=c0)return 'Rust kernel was not called';if(a.v<500)return 'too few vertices '+a.v;
R.ok=false;let b;try{b=await run();}finally{R.ok=true;}
if(Math.abs(a.v-b.v)>Math.max(8,b.v*0.01))return 'vertex counts differ: rust '+a.v+' vs js '+b.v;return true}`);
t('engine: SDF surface-nets core in Rust matches the JS mesher (starter, parts, twist and noise)','/studio.html',`async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(2500);
const S=window.__studio;await S.initRust();const R=S.rust;if(!R.ok)return 'rust not loaded: '+R.error;if(!R.eng.sdf_mesh)return 'engine wasm has no sdf_mesh';
const rc=await import('/src/core/rustcore.js');Object.assign(rc.rust,{ok:R.ok,eng:R.eng,mem:R.mem});const mesh=await import('/src/sdf/mesh.js');const pr=await import('/src/sdf/presets.js');
const recs={starter:pr.STARTER,mixed:{sdf:1,res:48,tree:{t:'union',k:0.1,children:[{t:'box',size:[1,0.3,0.6],pos:[0,0.15,0]},{t:'torus',R:0.4,r:0.08,pos:[0,0.9,0],rot:[90,0,0]},{t:'subtract',k:0.05,children:[{t:'sphere',r:0.45,pos:[-0.4,0.5,0]},{t:'sphere',r:0.3,pos:[-0.4,0.7,0.2]}]},{t:'roundbox',size:[0.4,0.4,0.4],r:0.08,pos:[0.5,0.2,0.4]}]}},twist:{sdf:1,res:48,tree:{t:'union',children:[{t:'box',size:[0.5,1.4,0.5],pos:[0,0.7,0],twist:90,noise:{amp:0.03,freq:6,seed:3}},{t:'capsule',h:0.6,r:0.15,pos:[0.5,0.3,0],mirror:'x',bend:40}]}}};
for(const [k,r] of Object.entries(recs)){const a=mesh.bakeRecipe(r,{res:48,rust:false}),b=mesh.bakeRecipe(r,{res:48});
 if(a.positions.length!==b.positions.length||a.indices.length!==b.indices.length)return k+': counts differ '+a.positions.length+' vs '+b.positions.length;
 let m=0;for(let i=0;i<a.positions.length;i++)m=Math.max(m,Math.abs(a.positions[i]-b.positions[i]));if(m>1e-5)return k+': positions differ by '+m;
 if(a.positions.length<300)return k+': empty mesh';}
return true}`);
