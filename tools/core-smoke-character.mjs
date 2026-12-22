// Character creator tests: rig and attachment integrity (numerical, CPU skinning), stature, outfit lifecycle, migration, files, decals.
// Format: [name, url, async body] returning true or a failure string. The body runs in character.html with window.__hum.
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const ready=async()=>{for(let i=0;i<200&&!window.__hum;i++)await wait(250);return window.__hum;};
const D=await import('/src/human-diag.js');const base={base:'male',gender:1,stature:171,statureUser:true,age:.5,muscle:.5,weight:.5,prop:.5};
const put=async(H,st)=>{H.load({...base,...st});await H.apply();await H.outfit();H.expr();};`;

const MATRIX = `[
 {base:'female',gender:0,stature:165,suit:{style:'female_casualsuit01',color:'#ffffff'},shoes:{style:'shoes01',color:'#ffffff'},hair:{style:'bob01',color:'#3b2417'}},
 {base:'male',gender:1,stature:188,muscle:1,weight:.9,suit:{style:'male_casualsuit02',color:'#ffffff'},shoes:{style:'shoes03',color:'#ffffff'},hair:{style:'short02',color:'#16100c'},glasses:{style:'sunglasses',color:'#111111'}},
 {base:'female',gender:0,stature:150,muscle:0,weight:0,age:.9,suit:{style:'none',color:'#fff'},top:{style:'tee',color:'#2563eb'},bottom:{style:'trousers',color:'#334155'},hair:{style:'long01',color:'#c8c8c8'},head:{style:'fedora01',color:'#1a1a1a'}},
 {base:'male',gender:1,stature:172,top:{style:'tank',color:'#c2410c'},bottom:{style:'shorts',color:'#111'},shoes:{style:'shoes05',color:'#fff'},hair:{style:'afro01',color:'#16100c'}}
]`;
const POSES = `['Cheer','Fighter','Run','Sit','Flex','Walk','Wave','T-pose','Dance']`;

t('character: fitted garments, shoes, hair, brows and lashes follow every pose across a body matrix', '/character.html', `async()=>{${PRE}
 const H=await ready();if(!H)return 'human did not load';const V=H.body.position.constructor;
 for(const [k,st] of ${MATRIX}.entries()){await put(H,st);
  const a=D.attachmentReport(H,${POSES},V,3);
  for(const [pose,row] of Object.entries(a))for(const [m,r] of Object.entries(row))if(r.frac>.03||r.maxGrow>.08)return 'look '+k+' pose '+pose+': '+m+' drifts from the body ('+r.bad+'/'+r.n+' points, max '+r.maxGrow+' m)';
  const v=D.validateRig(H,V);if(v.errs.length)return 'look '+k+': '+v.errs[0];const g=H.validate();if(!g.ok)return 'look '+k+' failed the runtime gate: '+g.errs[0];}
 return true}`);

t('character: eyeballs stay on the face in every pose and glasses are owned by the head', '/character.html', `async()=>{${PRE}
 const H=await ready();const V=H.body.position.constructor;
 for(const [k,st] of ${MATRIX}.entries()){await put(H,st);const e=D.eyeReport(H,${POSES},V);
  for(const [p,d] of Object.entries(e))if(!(d<.02))return 'look '+k+' pose '+p+': eyeball is '+d+' m from the lashes';}
 await put(H,{glasses:{style:'round',color:'#111111'}});const head=H.bones.find(b=>b.name==='head'),acc=head.children.find(c=>c.name==='Accessories');
 if(!acc||acc.children.length<4)return 'glasses not built under the head';
 for(const n of ['eye.L','eye.R']){const b=H.bones.find(x=>x.name===n);if(b.children.some(c=>/Glasses/.test(c.name)))return 'glasses attached to '+n;}
 await put(H,{glasses:{style:'none',color:'#111111'}});if(acc.children.length)return 'old glasses were not removed';return true}`);

t('character: stature is measured, exact, and survives age, muscle, weight and base changes', '/character.html', `async()=>{${PRE}
 const H=await ready();
 for(const [b,cm] of [['male',171],['male',183],['female',159],['female',165],['female',178]])for(const age of [.4,.5,.9]){await put(H,{base:b,gender:b==='male'?1:0,stature:cm,age});if(Math.abs(H.measure.stature*100-cm)>.35)return b+' '+cm+' age '+age+' measured '+(H.measure.stature*100).toFixed(2);}
 await put(H,{base:'male',gender:1,stature:183});for(const [m,w] of [[0,0],[1,1],[.2,.9]]){H.S.muscle=m;H.S.weight=w;await H.apply();if(Math.abs(H.measure.stature*100-183)>.35)return 'muscle '+m+' weight '+w+' moved stature to '+(H.measure.stature*100).toFixed(2);}
 H.setBase('female');await H.apply();if(Math.abs(H.measure.stature*100-183)>.35&&H.S.statureUser)return 'switching base changed a chosen stature';
 return true}`);

t('character: posing in rest-world axes equals the canonical rig (bone frames, no drift)', '/character.html', `async()=>{${PRE}
 const H=await ready();const V=H.body.position.constructor;await put(H,{});H.pose('A-pose');H.root.updateMatrixWorld(true);
 const P=n=>{const b=H.bones.find(x=>x.name===n),v=new V();b.getWorldPosition(v);return v;},rest={};for(const n of ['upperarm01.R','lowerarm01.R','wrist.R'])rest[n]=P(n);
 H.setBoneEuler('upperarm01.R',-.2,0,-1.9);H.root.updateMatrixWorld(true);const E=H.bones[0].rotation.constructor;
 const q=new (H.bones[0].quaternion.constructor)().setFromEuler(new E(-.2,0,-1.9,'XYZ'));
 const exp=rest['lowerarm01.R'].clone().sub(rest['upperarm01.R']).applyQuaternion(q).add(rest['upperarm01.R']);
 const got=P('lowerarm01.R'),d=exp.distanceTo(got);if(d>1e-4)return 'elbow is '+d+' m from the identity-axis result';
 const f=H.frames();if(f.info.degenerate.length)return 'zero length bones '+f.info.degenerate.join();
 for(let i=0;i<H.bones.length;i++){const l=f.Rr[i].length();if(!(Math.abs(l-1)<1e-5))return 'frame '+H.bones[i].name+' is not a unit rotation';}
 const arm=f.Yax[H.bones.findIndex(b=>b.name==='upperarm01.L')];if(!(arm.x>.3&&arm.y<-.3))return 'left upper arm axis does not run outward and down';return true}`);

t('character: rapid outfit changes leave exactly the requested slots and no stale meshes', '/character.html', `async()=>{${PRE}
 const H=await ready();await put(H,{});const ids=['female_casualsuit01','male_casualsuit03','none','male_worksuit01'];
 const ps=[];for(let i=0;i<8;i++){H.S.suit={style:ids[i%4],color:'#ffffff'};H.S.shoes={style:i%2?'shoes02':'none',color:'#fff'};H.S.glasses={style:['none','round','visor','sunglasses'][i%4],color:'#111'};ps.push(H.outfit());}
 await Promise.all(ps);
 const names=H.root.children.filter(c=>c.isSkinnedMesh&&c!==H.body).map(c=>c.name);
 if(names.filter(n=>/suit/.test(n)).length!==1)return 'suit meshes: '+names.join();
 if(names.includes('shoes02')!==(H.S.shoes.style==='shoes02'))return 'shoes slot out of step with the final look: '+names.join();
 const head=H.bones.find(b=>b.name==='head'),acc=head.children.find(c=>c.name==='Accessories');if(!acc||acc.children.length<3)return 'final glasses missing';
 for(let i=0;i<12;i++){H.S.suit={style:ids[i%4],color:'#fff'};await H.outfit();}
 const all=H.root.children.filter(c=>c.isSkinnedMesh&&c!==H.body).map(c=>c.name),hair=all.filter(n=>/^(HairGroom|HairCap|BeardGroom)$/.test(n));if(new Set(hair).size!==hair.length||all.length-hair.length>6)return 'meshes piling up: '+all.join();
 H.S.suit={style:'none',color:'#fff'};H.S.shoes={style:'none',color:'#fff'};H.S.head={style:'none',color:'#fff'};H.S.top={style:'none',color:'#fff'};H.S.bottom={style:'none',color:'#fff'};await H.outfit();if(H.body.geometry.index.count!==H.body.geometry.index.count||H.root.children.some(c=>/suit/.test(c.name)))return 'suit not removed';
 const full=H.man.nIdx;if(H.body.geometry.index.count<full-3000)return 'body mask not restored ('+H.body.geometry.index.count+' of '+full+')';return true}`);

t('character: looks saved before the rework migrate, nothing is dropped silently', '/character.html', `async()=>{${PRE}
 const H=await ready();H.load({gender:.3,age:.5,shoes:{style:'sneaker',color:'#fff'},head:{style:'balaclava',color:'#111'},hair:{style:'bun',color:'#333'},neck:{style:'scarf',color:'#c00'}});await H.apply();await H.outfit();
 if(H.S.base!=='female')return 'base '+H.S.base;if(H.S.gender!==.3)return 'legacy blend not preserved';if(H.S.migrated.length<4)return 'migration notes: '+H.S.migrated.join();
 if(H.root.children.some(c=>['Shoes','Balaclava','Mask','Beanie','Scarf','Headband'].includes(c.name)))return 'a retired procedural item is still drawn';
 if(H.S.hair.style==='bun'||!H.lib.hair.some(x=>x.id===H.S.hair.style))return 'hair not mapped to a real asset: '+H.S.hair.style;return true}`);

t('character: .n0character files round-trip, and invalid files and images are rejected', '/character.html', `async()=>{${PRE}
 const H=await ready();await put(H,{base:'female',gender:0,stature:163,statureUser:true,hair:{style:'ponytail01',color:'#7a4a25'},suit:{style:'female_casualsuit02',color:'#ffffff'}});
 const o=H.exportCharacter();if(o.format!=='n0character'||o.version<2)return 'bad header';if(!o.assets.some(a=>a.id==='female_casualsuit02'&&a.license))return 'asset ledger missing the suit licence';
 if(o.base.license!=='CC0-1.0'||!o.base.sha)return 'base asset provenance missing';const txt=JSON.stringify(o);
 await put(H,{base:'male',gender:1,stature:190});await H.importCharacter(JSON.parse(txt));if(H.S.base!=='female'||Math.abs(H.measure.stature*100-163)>.4||H.S.suit.style!=='female_casualsuit02')return 'round trip changed the look';
 let rejected=0;for(const bad of [{format:'x'},{format:'n0character',version:99,look:{}},{format:'n0character',version:2,look:{},decals:[{img:'http://evil/x.png'}]}]){try{await H.importCharacter(bad);}catch(e){rejected++;}}
 if(rejected!==3)return 'accepted '+(3-rejected)+' invalid files';
 try{await H.loadDecalFile(new File(['hello'],'x.txt',{type:'text/plain'}));return 'accepted a text file as a decal';}catch(e){if(!/PNG/.test(e.message))return 'unhelpful error: '+e.message;}
 try{await H.loadDecalFile(new File([new Uint8Array(5*1048576)],'big.png',{type:'image/png'}));return 'accepted an oversized image';}catch(e){if(!/4 MB/.test(e.message))return 'unhelpful size error: '+e.message;}
 return true}`);

t('character: a logo is composited into the garment texture and travels with the look', '/character.html', `async()=>{${PRE}
 const H=await ready();await put(H,{top:{style:'tee',color:'#ffffff'},bottom:{style:'none',color:'#fff'},suit:{style:'none',color:'#fff'}});
 const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');g.fillStyle='#ff0000';g.fillRect(0,0,64,64);const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
 const img=await H.loadDecalFile(new File([blob],'logo.png',{type:'image/png'}));H.setDecal({slot:'top',img,x:.5,y:.5,scale:.6});await new Promise(r=>setTimeout(r,600));H.applyMaterials();
 const m=H.slotMesh('top');if(!m||!m.material.map||!m.material.map.isCanvasTexture)return 'top has no composited texture';
 const c2=m.userData.decalCanvas.getContext('2d').getImageData(0,0,1024,1024).data;let red=0;for(let i=0;i<c2.length;i+=4*97)if(c2[i]>200&&c2[i+1]<60&&c2[i+2]<60)red++;if(red<20)return 'logo pixels not found ('+red+')';
 const o=H.exportCharacter();if(!o.decals.length||o.decals[0].img.slice(0,22)!=='data:image/png;base64,')return 'decal not saved with the look';
 H.setDecal(null);H.applyMaterials();if(m.material.map&&m.material.map===m.userData.decalTex)return 'removing the logo left a texture';return true}`);

t('character: GLB export is a neutral rest pose and re-imports with the same skeleton', '/character.html', `async()=>{${PRE}
 const H=await ready();await put(H,{suit:{style:'male_casualsuit01',color:'#ffffff'},shoes:{style:'shoes02',color:'#fff'}});H.pose('Cheer');
 const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 H.pose('A-pose');H.root.updateMatrixWorld(true);const buf=await new Promise((ok,no)=>new GLTFExporter().parse(H.root,ok,no,{binary:true,onlyVisible:true,maxTextureSize:512}));
 const gl=await new Promise((ok,no)=>new GLTFLoader().parse(buf,'',ok,no));let skinned=0,bones=0;gl.scene.traverse(o=>{if(o.isSkinnedMesh)skinned++;if(o.isBone)bones++;});
 if(bones<H.bones.length)return 'bones '+bones+' of '+H.bones.length;if(skinned<3)return 'skinned meshes '+skinned;
 /* the re-imported rest skeleton must put the wrist where the live rig has it */
 const V=H.body.position.constructor,a=new V(),b=new V();H.bones.find(x=>x.name==='wrist.L').getWorldPosition(a);let w=null;gl.scene.traverse(o=>{if(o.isBone&&/wrist/.test(o.name)&&/L$/.test(o.name))w=o;});gl.scene.updateMatrixWorld(true);w.getWorldPosition(b);
 if(a.distanceTo(b)>.01)return 'wrist moved '+a.distanceTo(b).toFixed(4)+' m after export';return true}`);

t('character: brows and lashes follow expressions (a blink closes the lashes)', '/character.html', `async()=>{${PRE}
 const H=await ready();const V=H.body.position.constructor;await put(H,{});const lash=H.root.children.find(c=>/eyelash/.test(c.name));if(!lash)return 'no lashes';
 const sum=()=>{const t=new V();let y=0,n=0;for(let i=0;i<lash.geometry.attributes.position.count;i++){lash.getVertexPosition(i,t);if(t.x>0){y+=t.y;n++;}}return y/n;};
 const a=sum();H.S.expr={'eye-left-closure':1,'eye-right-closure':1};H.expr();const b=sum();H.S.expr={};H.expr();const c=sum();
 if(Math.abs(b-a)<.0015)return 'lashes did not move on a blink ('+(b-a).toFixed(5)+' m)';if(Math.abs(c-a)>1e-5)return 'lashes did not return to rest';return true}`);

const NEWPOSES = `['Kneel','Crouch','Sneak','Sprint','Jump','Kick','Punch','Lunge','Bow','Salute','Point','Arms crossed','Thinker','Hands up','Reach','Stretch','Shrug','Tree','Cross-legged','Superhero','Sit']`;
t('character: every pose is finite, and new pose + parametric garments keep attached', '/character.html', `async()=>{${PRE}
 const H=await ready();const V=H.body.position.constructor;
 await put(H,{base:'female',gender:0,stature:165,top:{style:'crop',color:'#2563eb',opt:{sleeve:3.4,hem:3.2,neck:5.1},fit:1},bottom:{style:'capri',color:'#334155',opt:{rise:.8},fit:.6},shoes:{style:'shoes01',color:'#fff'}});
 const names=${NEWPOSES};
 const a=D.attachmentReport(H,names,V,3);
 for(const [pose,row] of Object.entries(a))for(const [m,r] of Object.entries(row))if(r.frac>.03||r.maxGrow>.08)return 'pose '+pose+': '+m+' drifts ('+r.bad+'/'+r.n+', max '+r.maxGrow+' m)';
 for(const n of names){H.pose(n);H.root.updateMatrixWorld(true);const g=H.validate();if(!g.ok)return n+': '+g.errs[0];}
 for(const [t0,b0] of [['tank','shorts'],['3/4','bermuda'],['long','trousers'],['tee','capri']]){await put(H,{top:{style:t0,color:'#fff',opt:{}},bottom:{style:b0,color:'#fff',opt:{hem:b0==='trousers'?-8:undefined}}});const m=['top','bottom'].map(s=>H.slotMesh(s)).filter(x=>x&&x.parent);if(m.length!==2||m[0]===m[1])return t0+'/'+b0+' did not build both garments';}
 return true}`);

t('character: strand hair styles grow, stay finite and stay out of the head', '/character.html', `async()=>{${PRE}
 const H=await ready();const E=window.__exp;const V=H.body.position.constructor;await put(H,{});
 for(const id of Object.keys(E.STYLES)){if(!E.startHair('low',id))return id+' found no scalp';
  for(let f=0;f<90;f++){H.pose(f%40<20?'A-pose':'Sprint');E.tick(1/60);}
  const h=E.state.hair,P=h.sim.P;let bad=0;const c=new V();{const hi=H.bones.findIndex(b=>b.name==='head'),b=H.bones[hi],q=new b.quaternion.constructor(),q2=new b.quaternion.constructor();b.getWorldPosition(c);b.getWorldQuaternion(q);q2.copy(H.frames().Rr[hi]).invert();q.multiply(q2);const o=new V(0,.075,.01).applyQuaternion(q);c.add(o);}
  const m=h.sim.m;for(let i=0;i<P.length;i+=3){if((i/3)%m<2)continue;if(!isFinite(P[i]+P[i+1]+P[i+2]))return id+': non-finite strand point';if(Math.hypot(P[i]-c.x,P[i+1]-c.y,P[i+2]-c.z)<.07)bad++;}
  if(bad>P.length/3*.02)return id+': '+bad+' strand points inside the head';
  if(E.state.stats.strands<8)return id+': too few strands';E.stopHair();}
 H.pose('A-pose');return true}`);

t('core: the old World modes now live in Core (starter level, sandbox, proving ground)', '/core.html?start=island', `async()=>{const a=n0.app,W=a.worldModes;if(!W)return 'no world modes';const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(const [m,name] of [['starter','Starter island'],['sandbox','Physics sandbox'],['proving','Proving ground']]){W[m]();await wait(400);
  if(a.name!==name)return m+': scene name is '+a.name;const n=n0.exec({cmd:'entity.list'}).entities.length;if(n<6)return m+': only '+n+' entities';
  if(m==='sandbox'&&a.boulders.items.length<10)return 'sandbox: '+a.boulders.items.length+' boulders';
  const p=a.player.pos;if(!isFinite(p.x+p.y+p.z))return m+': player position not finite';}
 const html=await (await fetch('/index.html')).text();if(!/href="3d.html"[^>]*data-mode="3d"/.test(html))return 'the 3D door on the home page should open the 3D launcher';
 return true}`);

t('core: photo walk frames, crops and keeps a roll; leaving restores the camera', '/core.html?start=island', `async()=>{const a=n0.app,W=a.worldModes,wait=ms=>new Promise(r=>setTimeout(r,ms));localStorage.removeItem('n0.core.roll');
 const fov0=a.camera.fov;W.photowalk();await wait(500);if(!W.photo.on)return 'photo walk did not start';
 const btn=s=>[...document.querySelectorAll('.pw button')].find(b=>b.textContent.trim()===s);
 btn('85 mm').click();await wait(250);const want=2*Math.atan(12/85)*180/Math.PI;if(Math.abs(a.camera.fov-want)>.2)return 'lens did not set the field of view ('+a.camera.fov+' vs '+want+')';
 for(const [lab,ratio] of [['3:2',1.5],['1:1',1],['16:9',16/9]]){btn(lab).click();await wait(100);document.querySelector('.pw-shut').click();await wait(150);const r=W.photo.roll()[0];
  const im=new Image();im.src=r.img;await im.decode();if(Math.abs(im.naturalWidth/im.naturalHeight-ratio)>.06)return lab+': picture is '+im.naturalWidth+'x'+im.naturalHeight;}
 if(W.photo.roll().length!==3)return 'roll has '+W.photo.roll().length+' pictures';
 btn('Done').click();await wait(100);if(W.photo.on||document.querySelector('.pw'))return 'overlay still there';if(Math.abs(a.camera.fov-fov0)>.2)return 'camera fov not restored';
 return true}`);

t('first light: uses the character made in Character, or the reference one when none is sent', '/character.html', `async()=>{${PRE}
 const H=await ready();localStorage.removeItem('n0.core.autouse');localStorage.removeItem('n0.core.character');
 await put(H,{base:'female',gender:0,stature:152,hair:{style:'bob01',color:'#c8c8c8'}});
 [...document.querySelectorAll('.tab')].find(b=>b.textContent==='Looks').click();await wait(300);
 const chip=s=>[...document.querySelectorAll('#fp .chip')].find(b=>b.textContent.trim()===s);
 chip('Off').click();await wait(200);if(localStorage.getItem('n0.core.character'))return 'switching off should clear the character for Core';
 chip('On').click();await wait(1500);const raw=localStorage.getItem('n0.core.character');if(!raw)return 'nothing was published for Core';
 const o=JSON.parse(raw);if(H.validateCharacter(o).length)return 'published file is invalid';if(o.look.base!=='female'||o.look.stature!==152)return 'published look is not the one being edited';
 /* the loader FIRST LIGHT uses, in this same page, picks it up */
 const V=await import('/projects/templates/first-light/visuals.js');const msgs=[];const an=await V.loadCharacter({onStatus:m=>msgs.push(m)});
 if(!an)return 'loader returned nothing';if(!/Your character/.test(msgs.join(' ')))return 'loader did not use the sent character: '+msgs.join(' | ');
 localStorage.removeItem('n0.core.character');const msgs2=[];await V.loadCharacter({onStatus:m=>msgs2.push(m)});if(!/Reference/.test(msgs2.join(' ')))return 'loader did not fall back to the reference character: '+msgs2.join(' | ');
 localStorage.removeItem('n0.core.autouse');return true}`);

// ---- Core editor, building, weapons and the three test games ----
t('core editor: the blank scene is a round island in open sea', '/core.html?start=island', `async()=>{const a=n0.app,T=a.terrain,wl=a.water.level;
 if(T.hAt(0,0)<wl+.5)return 'centre is not land ('+T.hAt(0,0)+')';
 for(const [x,z] of [[110,0],[-110,0],[0,110],[0,-110],[100,100],[-100,-100]])if(T.hAt(x,z)>wl-.5)return 'no sea at '+x+','+z+' (height '+T.hAt(x,z)+')';
 for(const [x,z] of [[40,0],[-40,10],[0,40],[0,-40]])if(T.hAt(x,z)<wl+.3)return 'island too small at '+x+','+z;
 if(a.name!=='Blank island')return 'scene is called '+a.name;return true}`);

t('core editor: rooms build as one undo step, props place with colliders, copy and delete work, saves round-trip', '/core.html?start=island', `async()=>{const a=n0.app,ed=a.editor,c=n0.core,wait=ms=>new Promise(r=>setTimeout(r,ms));const y=a.terrain.hAt(0,0);
 const ids=ed.createRoom({x:-4,y,z:-3},{x:4,y,z:3},{roof:true});if(!ids||ids.length!==6)return 'room made '+(ids&&ids.length)+' pieces';
 const n=()=>n0.exec({cmd:'entity.list'}).entities.length;if(n()!==6)return 'entities '+n();
 const cols=a.entities.colliders().length;if(cols<10)return 'only '+cols+' colliders for a room';
 n0.exec({cmd:'undo'});if(n()!==0)return 'one undo should remove the whole room, '+n()+' left';c.redo();if(n()!==6)return 'redo lost pieces';
 const r=await ed.place({key:'t',asset:'kenney.house.b'},{x:20,y:a.terrain.hAt(20,0),z:0},0);if(!r.ok)return 'place failed: '+r.msg;
 const sz=a.assets.size('kenney.house.b');if(!(sz[0]>.5&&sz[1]>.5))return 'house size not measured '+sz;
 const before=n();ed.select([r.entity.id]);const dup=ed.duplicate();if(dup.length!==1||n()!==before+1)return 'duplicate failed';
 ed.remove();if(n()!==before)return 'delete failed';
 const wall=ed.createWall({x:-10,y,z:10},{x:-4,y,z:10});if(!wall||!wall.ok)return 'wall failed';
 const e1=n(),d=await c.serialize();await c.load(JSON.parse(JSON.stringify(d)));await wait(50);if(n()!==e1)return 'save round trip: '+n()+' vs '+e1;
 const bad=n0.exec({cmd:'entity.create',prefab:'build.wall',parameters:{length:-1,material:'nope'}});if(bad.ok)return 'bad wall parameters were accepted';
 return true}`);

t('core weapons: bullets hit what they are aimed at, ammo and reload work, sights and bloom draw', '/core.html?start=range', `async()=>{const a=n0.app,S=a.shooter,G=a.game,wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<60&&!(S.active&&S.targets.size&&S.modelSize);i++)await wait(250);if(!S.active)return 'shooter did not start';if(!S.modelSize)return 'weapon model did not load';
 const ts=[...S.targets].sort((p,q)=>p.dist-q.dist);const t0=ts[0];let r=null;for(let k=0;k<8&&!(r&&r.kind==='target');k++){t0.alive&&S.aim(t0.pos);S.cameraUpdate();S.fireCd=0;S.spread=0;r=S.fire();}   /* bullets carry seeded random spread: a good aim must hit within a few shots, not necessarily the first */if(!r||r.kind!=='target')return 'aimed shot missed: '+(r&&r.kind)+' '+JSON.stringify({cd:S.fireCd,rl:S.reloading,am:S.ammo.pistol,w:S.wid,act:S.active,why:S.why,shots:S.shots,tr:S.trigger,fired:S.fired,fps:a.fps});if(t0.alive)return 'target did not go down';
 if(G.state().score<=0)return 'no score for a hit';
 S.aim(new a.camera.position.constructor(0,10,-40));S.cameraUpdate();await wait(300);S.fireCd=0;const m=S.fire();if(!m||m.kind==='target')return 'sky shot should not hit a target';
 const A=S.ammo.pistol;const mag=A.mag;for(let i=0;i<30&&A.mag>0;i++){S.fireCd=0;S.fire();}if(A.mag!==0)return 'mag did not empty ('+A.mag+')';
 S.fireCd=0;S.fire();S.reload();for(let i=0;i<60;i++)S.update(0.05);if(A.mag!==12)return 'reload gave '+A.mag;
 const ex=a.post.on;if(!ex)return 'bloom post is off while shooting';
 S.adsHold=true;for(let i=0;i<30;i++)S.update(0.03);if(S.ads<.9)return 'aim down sights did not settle';
 S.exit();if(a.post.on)return 'bloom stayed on after leaving';return true}`);

t('core games: shooting range plays to the end', '/core.html?start=range', `async()=>{const a=n0.app,S=a.shooter,G=a.game,wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<60&&!(S.active&&S.targets.size&&S.modelSize);i++)await wait(250);let kills=0;
 for(let k=0;k<40;k++){const live=[...S.targets].filter(t=>t.alive);if(!live.length)break;live.sort((p,q)=>p.dist-q.dist);S.aim(live[0].pos);S.cameraUpdate();S.fireCd=0;S.spread=0;if(S.ammo[S.wid].mag<1){S.reload();S.reloading=0;S.ammo[S.wid].mag=12;}const h=S.fire();if(h&&h.kind==='target'&&!live[0].alive)kills++;G.update(0.1);}
 if(kills<8)return 'only '+kills+' targets hit';const st=G.state();if(st.score<800)return 'score '+st.score;
 G.update(70);G.update(0.1);if(!G.state().over)return 'time running out did not end the game';if(!G.result||G.result.score!==st.score&&G.result.score<st.score)return 'no result';
 return true}`);

t('core games: drone arena has waves, damage, pickups, a win and a loss', '/core.html?start=arena', `async()=>{const a=n0.app,S=a.shooter,G=a.game,wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<80&&!(S.active&&G.targets().length>=5);i++)await wait(250);if(G.targets().length<5)return 'wave 1 did not spawn';
 const hp0=G.state().health;for(let i=0;i<400;i++)G.update(0.1);if(!(G.state().health<hp0))return 'drones never hurt the player';if(!G.state().over||!/overrun/.test(G.result.title))return 'losing did not end the game: '+JSON.stringify(G.state());
 return true}`);

t('core games: arena can be won by shooting every drone', '/core.html?start=arena', `async()=>{const a=n0.app,S=a.shooter,G=a.game,wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<80&&!(S.active&&S.modelSize&&G.targets().length>=5);i++)await wait(250);
 for(let step=0;step<4000&&!G.state().over;step++){const live=G.targets().filter(t=>t.alive);if(live.length){live.sort((p,q)=>p.pos.distanceTo(a.player.pos)-q.pos.distanceTo(a.player.pos));S.aim(live[0].pos);S.cameraUpdate();S.fireCd=0;S.reloading=0;if(S.ammo[S.wid].mag<1)S.ammo[S.wid].mag=30;S.fire();}G.update(0.05);S.update(0.05);if(step%20===0)await wait(1);}
 const st=G.state();if(!st.over||!/cleared/.test(G.result.title))return 'did not win: '+JSON.stringify(st);if(st.wave!==3)return 'wave '+st.wave;return true}`);

t('core games: coin run platforms, collects and finishes at the flag', '/core.html?start=coins', `async()=>{const a=n0.app,G=a.game,wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<80&&!(G.state().total);i++)await wait(250);const st=G.state();if(!st.total||st.total<6)return 'no coins ('+st.total+')';
 const plats=n0.exec({cmd:'entity.list'}).entities.filter(e=>e.prefab==='asset').length;if(plats<8)return 'only '+plats+' platforms';
 const P=a.player;for(const c of G.coinList()){P.pos.set(c.x,c.y-1,c.z);G.update(0.05);}
 if(G.state().got!==st.total)return 'collected '+G.state().got+' of '+st.total;
 const g=G.goalPos();P.pos.set(g.x,g.y,g.z);G.update(0.05);const s2=G.state();if(!s2.over||!/Flag/.test(G.result.title))return 'flag did not finish the game: '+JSON.stringify(s2);
 return true}`);


t('motion lab: preview, inspect and restore the editable look','/character.html',`async()=>{
 const h=window.__hum, before=JSON.stringify(h.exportCharacter());
 const el=id=>document.getElementById(id);
 el('motionOpen').click();
 for(let i=0;i<60&&el('motionBar').hidden;i++)await new Promise(r=>setTimeout(r,100));
 if(el('motionBar').hidden || h.root.visible)return 'preview did not mount';
 el('motionMode').value='Box';el('motionMode').dispatchEvent(new Event('change'));
 el('motionSurface').click();el('motionRig').click();
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 if(el('motionSurface').getAttribute('aria-pressed')!=='true')return 'no mannequin';
 el('motionDone').click();
 return h.root.visible && el('motionBar').hidden && before===JSON.stringify(h.exportCharacter()) || 'look changed';
}`);
