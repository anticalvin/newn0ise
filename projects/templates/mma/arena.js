// The cage and the room around it. Slice 1 is the white-box dress: a raised canvas octagon, an eight-panel cage with padded posts, one hard practical light over the
// ring and a dark room. Slice 2 replaces the surfaces with scanned materials. Panels between the camera and the fighters fade (fadePanels) so the cage never hides the fight.
import * as THREE from 'three';

const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function buildArena(scene, cage = 4, quality = 'med') {
  const g = new THREE.Group(); g.name = 'mma.cage.1'; scene.add(g); const r = rng(5), V = cage / Math.cos(Math.PI / 8), H = 1.85, FLOOR = 0.25;
  const verts = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; verts.push([Math.sin(a) * V, Math.cos(a) * V]); }
  // the room: scuffed concrete apron, dark
  const concrete = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#44464a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 55 + r() * 40 | 0; x.fillStyle = `rgba(${v},${v},${v + 2},${0.05 + r() * 0.12})`; x.fillRect(r() * w, r() * h, 1 + r() * 7, 1 + r() * 3); } x.strokeStyle = 'rgba(20,20,22,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); }, [10, 10]);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.92, color: 0x9a9ca0 })); apron.rotation.x = -Math.PI / 2; apron.receiveShadow = true; g.add(apron);
  // the canvas mat: worn warm grey with a centre circle
  const mat = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#7a7468'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 100 + r() * 50 | 0; x.fillStyle = `rgba(${v},${v - 6},${v - 14},${0.05 + r() * 0.09})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } x.strokeStyle = 'rgba(30,28,26,.7)'; x.lineWidth = 10; x.beginPath(); x.arc(w / 2, h / 2, w * 0.19, 0, 7); x.stroke(); x.lineWidth = 4; x.strokeStyle = 'rgba(30,28,26,.45)'; x.beginPath(); x.arc(w / 2, h / 2, w * 0.43, 0, 7); x.stroke();
    for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(20,20,20,${0.06 + r() * 0.1})`; x.lineWidth = 2 + r() * 6; x.beginPath(); const sx = r() * w, sy = r() * h; x.moveTo(sx, sy); x.lineTo(sx + (r() - 0.5) * 90, sy + (r() - 0.5) * 90); x.stroke(); } }, [1, 1]);
  const shape = new THREE.Shape(); verts.forEach(([x, z], i) => (i ? shape.lineTo(x * 1.12, -z * 1.12) : shape.moveTo(x * 1.12, -z * 1.12))); shape.closePath();
  const platGeo = new THREE.ExtrudeGeometry(shape, { depth: FLOOR, bevelEnabled: false }); platGeo.rotateX(-Math.PI / 2);
  const uv = platGeo.attributes.uv, pos = platGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / (V * 2.24) + 0.5, pos.getZ(i) / (V * 2.24) + 0.5);
  const plat = new THREE.Mesh(platGeo, [new THREE.MeshStandardMaterial({ map: mat, roughness: 0.88, color: 0xc9c2b4 }), new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.8 })]); plat.receiveShadow = true; plat.castShadow = true; g.add(plat);
  // cage panels (wire fence, diamond mesh as an alpha texture), top rail, bottom pad, padded posts
  const wire = canvasTex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#d4d6d8'; x.lineWidth = 5; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 256, 256); x.moveTo(i * 32 + 256, 0); x.lineTo(i * 32, 256); x.stroke(); } }, [3.2, 2.4]);
  const steel = new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: 0.55, metalness: 0.75 }), pad = new THREE.MeshStandardMaterial({ color: 0x0f0f10, roughness: 0.7 });
  const panels = [];
  for (let i = 0; i < 8; i++) {
    const [x0, z0] = verts[i], [x1, z1] = verts[(i + 1) % 8], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(mx, mz);
    const grp = new THREE.Group(); grp.position.set(mx, FLOOR, mz); grp.rotation.y = ang; g.add(grp);
    const fm = new THREE.MeshStandardMaterial({ map: wire, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, color: 0x9a9da0, metalness: 0.7, roughness: 0.5, depthWrite: false }); wire.repeat.set(len * 0.9, H * 0.9);
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(len, H - 0.3), fm); fence.position.y = 0.15 + (H - 0.3) / 2; grp.add(fence);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, 0.07), steel); rail.position.y = H; grp.add(rail);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 0.12), pad); bot.position.y = 0.15; grp.add(bot);
    panels.push({ grp, ang, mat: fm, fade: 1, parts: [fence, rail, bot] });
  }
  const posts = []; for (const [x, z] of verts) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, H + 0.05, 10), steel); p.position.set(x, FLOOR + H / 2, z); p.castShadow = true; g.add(p); const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.15, 12), pad); pd.position.set(x, FLOOR + 0.9, z); g.add(pd); posts.push({ ang: Math.atan2(x, z), meshes: [p, pd] }); }
  // a back wall far away so the dark space behind the cage has some structure (slice 2: brick and timber)
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 8, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 1, side: THREE.BackSide })); wall.position.y = 4; g.add(wall);
  // Original club dressing appears only in camp. Props stay outside the playable cage.
  const campMat = canvasTex(1024,1024,(x,w,h)=>{
    x.fillStyle='#3e4647';x.fillRect(0,0,w,h);
    for(let i=0;i<4500;i++){x.fillStyle='rgba(211,211,200,.044)';x.fillRect(r()*w,r()*h,1+r()*4,1+r()*2);}
    x.strokeStyle='#768881';x.lineWidth=4;x.beginPath();x.arc(w/2,h/2,w*.39,0,Math.PI*2);x.stroke();
    x.strokeStyle='#b69b61';x.lineWidth=6;x.beginPath();x.arc(w/2,h/2,w*.19,0,Math.PI*2);x.stroke();
    x.textAlign='center';x.fillStyle='#a48d58';x.font='800 38px sans-serif';x.fillText('MARROW ST.',w/2,h*.49);x.font='600 21px sans-serif';x.fillText('T R A I N I N G  C A M P',w/2,h*.54);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;x.save();x.translate(w/2+Math.sin(a)*w*.38,h/2+Math.cos(a)*h*.38);x.rotate(-a);x.fillStyle=i%2?'#ac925e':'#7d9590';x.fillRect(-22,-4,44,8);x.restore();}
  });
  const gym = new THREE.Group(); gym.name = 'marrow.training.apron'; g.add(gym); gym.visible = false;
  const gum = new THREE.MeshStandardMaterial({ color: 0x352e27, roughness: .88 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xbca16a, roughness: .45, metalness: .4 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x202428, roughness: .92 });
  const box = (w,h,d,mat,x,y,z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true; gym.add(m); return m; };
  const signTex = canvasTex(512, 128, (x,w,h) => { x.fillStyle='#282a29'; x.fillRect(0,0,w,h); x.strokeStyle='#c6a86e'; x.lineWidth=5; x.strokeRect(7,7,w-14,h-14); x.fillStyle='#ebd8ad'; x.font='800 39px sans-serif'; x.textAlign='center'; x.fillText('MARROW STREET',w/2,53); x.font='600 22px sans-serif'; x.fillText('T R A I N I N G   C A M P',w/2,93); });
  const board = new THREE.MeshStandardMaterial({ map: signTex, roughness: .68, emissive: 0x5b431d, emissiveIntensity: .65 });
  for (const side of [-1,1]) {
    box(6, .10, 2.0, rubber, 0, .05, side*6.8);
    const poster = box(4,.95,.16,board,0,3.1,side*8); if(side<0) poster.rotation.y=Math.PI;
    for (const x of [-2.2,0,2.2]) {
      box(.12,3.6,.12,steel,x+side*.65,1.8,side*7.8);
      box(.8,.09,.1,steel,x+side*.30,3.55,side*7.8);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.62,8),steel); chain.position.set(x,3.05,side*7.8);gym.add(chain);
      const bag = new THREE.Mesh(new THREE.CapsuleGeometry(.28,1.0,5,12),gum); bag.position.set(x,1.98,side*7.8); bag.castShadow=true;gym.add(bag);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(.287,.287,.1,12),brass); band.position.set(x,2.32,side*7.8);gym.add(band);
    }
    box(2.8,.13,.48,gum,0,.42,side*5.6); for(const x of [-1,1])box(.08,.4,.4,steel,x,.2,side*5.6);
  }
  const cueMaterial = new THREE.MeshBasicMaterial({ color: 0xe3bc69, transparent:true, opacity:.92, depthWrite:false });
  const cueRing = new THREE.Mesh(new THREE.RingGeometry(.52,.64,48), cueMaterial);
  cueRing.rotation.x = -Math.PI/2; cueRing.position.y = FLOOR+.012; cueRing.visible = false; gym.add(cueRing);
  const gate = new THREE.Mesh(new THREE.CircleGeometry(.49,48), new THREE.MeshBasicMaterial({ color:0xe8bf6d, transparent:true,opacity:.23,depthWrite:false }));
  gate.rotation.x = -Math.PI/2; gate.position.y=FLOOR+.014;gate.visible=false;gym.add(gate);
  // Dark exterior remains exactly as before for competitive bouts.
  // lights: one hard practical over the ring, a cool kicker from the street side, a little fill
  const key = new THREE.SpotLight(0xfff0d6, quality === 'low' ? 420 : 520, 22, 0.62, 0.55, 1.6); key.position.set(0.5, 8.2, 0.5); key.target.position.set(0, 0, 0); key.castShadow = quality === 'high' || quality === 'med'; key.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; g.add(key, key.target);
  const kick = new THREE.DirectionalLight(0x7d98bb, 0.5); kick.position.set(-9, 5, -6); g.add(kick); const fill = new THREE.HemisphereLight(0x3a4350, 0x15130f, 0.55); g.add(fill);
  scene.background = new THREE.Color(0x07080a); scene.fog = new THREE.FogExp2(0x07080a, 0.035);
  // fade panels that stand between the camera and the middle of the cage (so the fence never hides the fighters, and wire shimmer is limited to the far side)
  const fadePanels = (camPos, dt) => {
    const ca = Math.atan2(camPos.x, camPos.z);
    for (const q of posts) { const d = Math.abs(((q.ang - ca + Math.PI * 3) % (Math.PI * 2)) - Math.PI), v = d > 0.62; q.meshes[0].visible = q.meshes[1].visible = v; }
    for (const p of panels) { const d = Math.abs(((p.ang - ca + Math.PI * 3) % (Math.PI * 2)) - Math.PI), want = d < 0.7 ? 0 : d < 1.05 ? (d - 0.7) / 0.35 : 1; p.fade += (want - p.fade) * Math.min(1, dt * 10); p.mat.opacity = p.fade; p.mat.visible = p.fade > 0.03; p.parts[1].visible = p.parts[2].visible = p.fade > 0.45; }
  };
  return { group: g, floorY: FLOOR, panels, verts, fadePanels, key, trainingSet(on) { gym.visible=on; plat.material[0].map=on?campMat:mat; plat.material[0].needsUpdate=true; fill.intensity=on?.85:.55; }, trainingMarkers(v,b) {
    const show = !!(v?.target || v?.cue); cueRing.visible=show; gate.visible=!!v?.target;
    if(show){const p=v.target||[b.x,b.z];cueRing.position.x=p[0];cueRing.position.z=p[1];gate.position.x=p[0];gate.position.z=p[1];}
  }, dispose() { scene.remove(g); campMat.dispose(); mat.dispose(); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose(); }); }); } };
}
