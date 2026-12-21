// Procedural car models: three original bodies (coupe, compact, utility) built from a side profile with real wheel arches, a tapered glass greenhouse, lamps,
// door panels that hinge, an interior with seats and a steering wheel, and wheels with tyre, rim, spokes, disc and caliper. Everything a game needs is returned as
// named anchors (seats, doors, exit points, lamps) so physics, entry/exit, lights and the camera all read the SAME model; nothing is guessed from a bounding box.
// Frame: +z is forward, +x is the driver's right, y up, origin at the chassis centre; the ground is GROUND metres below at rest.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const GROUND = -0.8;
const Y = y => y + GROUND;
// physical and visual profile in one table: the model is built from `dim`, the physics (vehicle.js) reads the rest
export const VEHICLES = {
  coupe: { name: 'Vela 6', L: 4.42, W: 1.86, H: 1.32, wb: 2.74, track: 1.58, wr: 0.335, belt: 0.93, cabin: [-0.78, 0.9], mass: 1480, drive: 'rwd', power: 1.0, top: 62, steer: 0.52, grip: 1.05, stiff: 22, damp: 2.0, spoiler: true, color: '#344b62' },
  compact: { name: 'Pico', L: 3.7, W: 1.7, H: 1.46, wb: 2.4, track: 1.48, wr: 0.31, belt: 0.92, cabin: [-1.0, 1.0], mass: 1110, drive: 'fwd', power: 0.78, top: 50, steer: 0.6, grip: 1.0, stiff: 19, damp: 1.8, color: '#9c5144' },
  utility: { name: 'Atlas', L: 4.95, W: 2.02, H: 1.76, wb: 2.9, track: 1.7, wr: 0.38, belt: 1.08, cabin: [-1.55, 1.05], mass: 2200, drive: 'awd', power: 0.92, top: 48, steer: 0.46, grip: 0.95, stiff: 26, damp: 2.4, rack: true, color: '#b7b8b4' },
};

const mat = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
export function carPaint(color) { return new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.62, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.1 }); }
const box = (w, h, d, m, x, y, z, parent) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; parent && parent.add(o); return o; };

// side profile of the lower body (x = along the car, y = up), arches cut for both axles, then extruded across the width and turned so the length runs along z
function lowerBody(p) {
  const { L, W, wb, wr, belt } = p, pts = [], hl = L / 2, y0 = 0.24, arch = r => { const a = []; for (let i = 0; i <= 14; i++) { const t = Math.PI * i / 14; a.push([Math.cos(t) * r, y0 + Math.sin(t) * (r * 0.98)]); } return a; };
  const r = wr + 0.1, f = wb / 2, hood = belt - 0.03, nose = belt * 0.62;
  pts.push([hl - 0.08, y0], [hl, y0 + 0.16], [hl + 0.01, nose], [hl - 0.3, hood - 0.17], [hl - 0.95, hood - 0.08], [hl * 0.12, belt - 0.01], [-hl * 0.25, belt - 0.02], [p.cabin[0], belt - .055], [-hl + 0.55, belt - 0.1], [-hl + 0.1, belt - 0.17], [-hl, belt - 0.34], [-hl, y0 + 0.2], [-hl + 0.1, y0]);   // sloped nose, flowing hood, lower tail
  for (const [x, y] of arch(r).reverse()) pts.push([x - f, y]);   // rear arch (right to left traversal)
  for (const [x, y] of arch(r).reverse()) pts.push([x + f, y]);   // front arch
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: W - 0.2, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, -(W - 0.2) / 2); g.rotateY(-Math.PI / 2); g.translate(0, GROUND, 0); return g;
}
function greenhouse(p) {
  const { W, belt, H, cabin: [z0, z1] } = p, a = W * 0.43, b = W * 0.34, t0 = z0 + 0.62 * (z1 - z0) * 0.5, t1 = z1 - 0.7, yb = belt, yt = H - 0.04;
  const v = [-a, yb, z0, a, yb, z0, a, yb, z1, -a, yb, z1, -b, yt, z0 + 0.5, b, yt, z0 + 0.5, b, yt, z1 - 0.62 - (p.rack ? 0.15 : 0), -b, yt, z1 - 0.62 - (p.rack ? 0.15 : 0)];
  void t0; void t1; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex([0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 4, 5, 6, 4, 6, 7]); g.computeVertexNormals(); g.translate(0, GROUND, 0); return g;
}

// the bonnet is the upward-facing surface of the lower body between the windscreen base and the nose: cut it out so it can bend up and fly off
function splitHood(g, p, rear=false) {
  const ng = g.index ? g.toNonIndexed() : g, pos = ng.attributes.position, nor = ng.attributes.normal, uv = ng.attributes.uv, hl = p.L / 2, z0 = Math.max(0.25, hl * 0.12), z1 = hl - 0.28, yTop = GROUND + p.belt - 0.45;
  const rp = [], rn = [], ru = [], hp = [], hn = [], hu = []; let hy = -1e9;
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3, ny = (nor.getY(i) + nor.getY(i + 1) + nor.getY(i + 2)) / 3;
    const isHood = (rear ? cz < p.cabin[0] && cz > -hl+.09 : cz > z0 && cz < z1) && ny > 0.5 && cy > yTop && Math.abs(cx) < p.W / 2 - 0.12, A = isHood ? hp : rp, N = isHood ? hn : rn, U = isHood ? hu : ru; if (isHood) hy = Math.max(hy, cy);
    for (let k = 0; k < 3; k++) { A.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k)); N.push(nor.getX(i + k), nor.getY(i + k), nor.getZ(i + k)); if (uv) U.push(uv.getX(i + k), uv.getY(i + k)); }
  }
  const mk = (a, n, u) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (u.length) b.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return b; };
  return { rest: mk(rp, rn, ru), hood: mk(hp, hn, hu), hinge: [z0, hy > -1e8 ? hy - 0.02 : GROUND + p.belt - 0.1] };
}


// ---- door openings ----
// ONE authoritative door per side: the lower body used to be a solid block across the whole cabin, with a door panel buried inside its flank. Opening the door swung the
// panel away and left the body's own flank behind it (a second, closed door) that the occupant then clipped through. Now the flank has a real opening and the panel fills it.
// doorRect is the single source for both the opening in the body and the panel that closes it (car frame, before GROUND).
export function doorRect(p) {
  const [z0, z1] = p.cabin, rearArchEnd = -p.wb / 2 + (p.wr + 0.1) + 0.03;   // the opening starts after the rear wheel arch, so it never meets the arch cut-out
  return { z0: Math.max(z0 + 0.12, rearArchEnd), z1: z1 - 0.28, y0: 0.36, y1: p.belt - 0.12 };
}
// clip a triangle's polygon (vertex = array of numbers: x y z nx ny nz u v) to the half-plane keep(v) >= 0 (Sutherland-Hodgman, attributes interpolated)
function clipPoly(poly, f) {
  const out = []; for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push(a.map((v, k) => v + (b[k] - v) * t)); }
  } return out;
}
// remove the rectangle (z in [r.z0,r.z1], y in [r.y0,r.y1]) from the flat flank triangles on both sides of a non-indexed geometry
export function cutDoorOpenings(g, p, rect) {
  const ng = g.index ? g.toNonIndexed() : g, pos = ng.attributes.position, nor = ng.attributes.normal, uv = ng.attributes.uv, P = [], hole = { z0: rect.z0, z1: rect.z1, y0: rect.y0 + GROUND, y1: rect.y1 + GROUND };
  const V = i => [pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0];
  const emit = poly => { for (let k = 1; k + 1 < poly.length; k++) P.push(poly[0], poly[k], poly[k + 1]); };
  for (let i = 0; i < pos.count; i += 3) {
    const tri = [V(i), V(i + 1), V(i + 2)], flank = tri.every(v => Math.abs(v[3]) > 0.98 && Math.abs(Math.abs(v[0]) - p.W / 2) < 0.02);
    if (!flank) { emit(tri); continue; }
    // outside the opening = four convex pieces: behind it, ahead of it, below it, above it (within its z span)
    const pieces = [clipPoly(tri, v => hole.z0 - v[2]), clipPoly(tri, v => v[2] - hole.z1),
      clipPoly(clipPoly(clipPoly(tri, v => v[2] - hole.z0), v => hole.z1 - v[2]), v => hole.y0 - v[1]), clipPoly(clipPoly(clipPoly(tri, v => v[2] - hole.z0), v => hole.z1 - v[2]), v => v[1] - hole.y1)];
    for (const q of pieces) if (q.length >= 3) emit(q);
  }
  const arr = k => new Float32Array(P.flatMap(v => v.slice(k, k + (k === 6 ? 2 : 3)))), b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.BufferAttribute(arr(0), 3)); b.setAttribute('normal', new THREE.BufferAttribute(arr(3), 3)); if (uv) b.setAttribute('uv', new THREE.BufferAttribute(arr(6), 2)); return b;
}

export function buildCarModel(profile = 'coupe', color) {
  const p = VEHICLES[profile] || VEHICLES.coupe, root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.name = 'car:' + profile;
  const paint = carPaint(color || p.color), glass = new THREE.MeshPhysicalMaterial({ color: 0x0e1a20, roughness: 0.04, metalness: 0.7, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.4 });
  const black = mat(0x15181a, 0.8), chrome = mat(0xb3b8b6, 0.22, 0.9), trim = mat(0x232628, 0.6, 0.2);
  const grp = (name, kind, parent = body) => { const g = new THREE.Group(); g.name = name; g.userData.part = kind; parent.add(g); return g; };
  const parts = [], dentMeshes = [], lowG = lowerBody(p), { rest: restG, hood: hoodG, hinge: hoodHinge } = splitHood(lowG, p);
  const boot = splitHood(restG,p,true), hinge = grp('boot','boot');
  const lid = new THREE.Mesh(boot.hood,paint);
  hinge.position.set(0,Y(p.belt-.055),p.cabin[0]);
  lid.position.copy(hinge.position).negate(); hinge.add(lid);
  const depth=p.L/2+p.cabin[0]-.1, width=p.W-.28;
  const well=grp('luggage well','trim');
  well.position.set(0,hinge.position.y-.34,p.cabin[0]-depth/2);
  box(width,.04,depth,black,0,0,0,well);
  for(const sign of [-1,1]){
    box(.04,.29,depth,trim,sign*width/2,.14,0,well);
    box(width,.23,.04,trim,0,.11,sign*depth/2,well);
  }
  for(let i=-3;i<=3;i++) box(.024,.014,depth*.91,trim,i*width/9,.026,0,well);
  const lo = new THREE.Mesh(cutDoorOpenings(boot.rest, p, doorRect(p)), paint); lo.castShadow = lo.receiveShadow = true; body.add(lo); dentMeshes.push(lo);
  const hoodPiv = grp('hood', 'hood'), hoodMesh = new THREE.Mesh(hoodG, paint); hoodMesh.castShadow = true; hoodPiv.position.set(0, hoodHinge[1], hoodHinge[0]); hoodMesh.position.set(0, -hoodHinge[1], -hoodHinge[0]); hoodPiv.add(hoodMesh); dentMeshes.push(hoodMesh);
  // under the bonnet: a dark tray and an engine block, so a missing bonnet shows something instead of the ground
  { const ebl = mat(0x0c0d0e, 0.95), blk = mat(0x3a3f42, 0.5, 0.6); box(p.W * 0.8, 0.04, p.L * 0.3, ebl, 0, hoodHinge[1] - 0.2, hoodHinge[0] + p.L * 0.15, body); box(0.62, 0.3, 0.7, blk, 0, hoodHinge[1] - 0.34, hoodHinge[0] + p.L * 0.17, body); }
  const gh = new THREE.Mesh(greenhouse(p), glass); body.add(gh); const [z0, z1] = p.cabin, hl = p.L / 2;
  // roof panel, frame and pillars: bars run exactly between the greenhouse corners, so nothing floats or pokes through the glass
  const bar = (a, b, w, d, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), o = new THREE.Mesh(new THREE.BoxGeometry(w, d, L), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.lookAt(B); o.castShadow = true; body.add(o); return o; };
  const ga = p.W * 0.43, gb = p.W * 0.34, yt = Y(p.H - 0.04), yb = Y(p.belt), zf = z1 - 0.62 - (p.rack ? 0.15 : 0), zr = z0 + 0.5, roofL = zf - zr;
  box(gb * 2 + 0.02, 0.07, Math.max(0.5, roofL) + 0.06, paint, 0, yt + 0.02, (zf + zr) / 2, body);
  for (const sx of [-1, 1]) {
    bar([sx * ga, yb, z1], [sx * gb, yt, zf], 0.07, 0.07, paint); bar([sx * ga, yb, z0], [sx * gb, yt, zr], 0.08, 0.07, paint);   // A and C pillars
    bar([sx * (ga - 0.01), yb, (z0 + z1) / 2 - 0.12], [sx * (gb + 0.01), yt, (zf + zr) / 2 - 0.12], 0.06, 0.06, black);                  // B pillar
    bar([sx * gb, yt, zf], [sx * gb, yt, zr], 0.05, 0.05, black); bar([sx * ga, yb + 0.01, z1], [sx * ga, yb + 0.01, z0], 0.04, 0.05, black);   // roof rail, window sill line
  }
  box(gb * 2 - 0.1, 0.03, 0.05, black, 0, yt - 0.015, zf, body);   // windscreen header
  // interior: tub, seats, dash, steering wheel
  const seatZ = (z0 + z1) / 2 + 0.05;
  box(p.W * 0.78, 0.1, z1 - z0 - 0.2, black, 0, Y(p.belt - 0.8), (z0 + z1) / 2, body);
  const seats = [];
  for (const sx of [-1, 1]) { const s = new THREE.Group(); box(0.46, 0.12, 0.5, mat(0x3a3a3c, 0.9), 0, 0, 0, s); box(0.46, 0.55, 0.1, mat(0x3a3a3c, 0.9), 0, 0.3, -0.22, s).rotation.x = -0.18; s.position.set(sx * 0.4, Y(p.belt - 0.43), seatZ - 0.15); body.add(s); seats.push(s); }
  box(p.W * 0.8, 0.18, 0.36, black, 0, Y(p.belt - 0.02), z1 - 0.28, body);
  const wheelS = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 20), black); wheelS.position.set(-0.4, Y(p.belt + 0.02), z1 - 0.62); wheelS.rotation.x = -1.1; body.add(wheelS);
  // lamps, grille, plates, exhaust
  const hlM = new THREE.MeshStandardMaterial({ color: 0xe9f2ff, emissive: 0xcfe6ff, emissiveIntensity: 0.15, roughness: 0.2 }), tlM = new THREE.MeshStandardMaterial({ color: 0x8a1a14, emissive: 0xff2210, emissiveIntensity: 0.25, roughness: 0.3 });
  const heads = [], tails = [];
  for (const sx of [-1, 1]) { heads.push(box(p.W * 0.22, 0.1, 0.06, hlM, sx * p.W * 0.33, Y(p.belt - 0.18), hl + 0.0, body)); tails.push(box(p.W * 0.26, 0.09, 0.05, tlM, sx * p.W * 0.31, Y(p.belt - 0.22), -hl - 0.01, body)); box(0.07, 0.07, 0.3, chrome, sx * p.W * 0.3, Y(0.3), -hl + 0.05, body).rotation.x = Math.PI / 2; }
  box(p.W * 0.42, 0.15, 0.04, black, 0, Y(p.belt - 0.3), hl + 0.0, body); const bF = grp('bumper front', 'bumper'), bR = grp('bumper rear', 'bumper'); dentMeshes.push(box(p.W * 0.9, 0.12, 0.14, black, 0, Y(0.25), hl - 0.02, bF), box(p.W * 0.9, 0.12, 0.14, black, 0, Y(0.25), -hl + 0.02, bR));
  const plate = (z, s) => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#e8e6da'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#1b1d1e'; g.font = 'bold 30px monospace'; g.textAlign = 'center'; g.fillText('AH 0' + (profile.length * 17 % 90 + 10), 64, 42); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); m.position.set(0, Y(0.5), z + s * 0.012); if (s < 0) m.rotation.y = Math.PI; body.add(m); };
  plate(hl + 0.0, 1); plate(-hl - 0.0, -1);
  if (p.spoiler) { const sp = grp('spoiler', 'spoiler'); hinge.attach(sp); dentMeshes.push(box(p.W * 0.74, 0.05, 0.3, paint, 0, Y(belt0(p) + 0.18), -hl + 0.28, sp)); for (const sx of [-1, 1]) box(0.05, 0.18, 0.12, black, sx * p.W * 0.28, Y(belt0(p) + 0.08), -hl + 0.28, sp); }
  if (p.rack) for (const sx of [-1, 1]) box(0.04, 0.05, z1 - z0 - 0.9, chrome, sx * p.W * 0.33, Y(p.H + 0.06), (z0 + z1) / 2 - 0.2, body);
  // side skirts, door shut lines and handles: small things that make the flank read as a car
  for (const sx of [-1, 1]) { box(0.05, 0.1, p.wb - 0.5, black, sx * (p.W / 2 - 0.02), Y(0.27), 0, body); box(0.012, p.belt - 0.5, 0.012, black, sx * (p.W / 2 + 0.085), Y((p.belt + 0.4) / 2), z0 + 0.12, body); box(0.012, p.belt - 0.5, 0.012, black, sx * (p.W / 2 + 0.085), Y((p.belt + 0.4) / 2), z1 - 0.28, body); }
  box(p.W * 0.86, 0.04, 0.16, black, 0, Y(0.2), hl + 0.0, bF);   // front splitter
  // doors: a paint panel on each side that swings on its front edge. Right-hand drive like Cape Town: the driver sits on the -x side (the car's right when facing +z).
  const doors = [], glassMeshes=[gh];

  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(), dz0 = doorRect(p).z0, dz1 = doorRect(p).z1, dl = dz1 - dz0; piv.position.set(sx * (p.W / 2 - 0.04), 0, dz1);
    const dr = doorRect(p), panel = box(0.07, dr.y1 - dr.y0 + 0.02, dl, paint, 0, Y((dr.y0 + dr.y1) / 2), -dl / 2, piv); panel.scale.x = 1; dentMeshes.push(panel); piv.name = 'door ' + (sx < 0 ? 'right' : 'left'); piv.userData.part = 'door'; box(0.075, 0.04, dl - 0.1, black, 0, Y(0.4), -dl / 2, piv); box(0.08, 0.025, 0.16, chrome, 0, Y(p.belt - 0.08), -dl * 0.82, piv);
    const mirror=new THREE.Group();
    mirror.name='door mirror';mirror.userData.part='mirror';
    mirror.position.set(sx*.14,Y(p.belt+.09),-.14);
    piv.add(mirror);
    box(.16,.025,.03,black,-sx*.12,-.02,0,mirror);
    box(.072,.1,.2,paint,0,0,0,mirror);
    box(.067,.078,.012,chrome,0,0,-.101,mirror);
    // Split side glass at the B pillar. Only the front pane and its trim
    // follow the hinge, keeping the open doorway clear during boarding.
    const pane=(parent,back,front,topFront,topBack)=>{
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute([
        sx*ga,yb,back, sx*ga,yb,front, sx*gb,yt,topFront, sx*gb,yt,topBack
      ],3));
      g.setIndex(sx>0?[0,2,1,0,3,2]:[0,1,2,0,2,3]);
      if(parent===piv)g.translate(-piv.position.x,0,-piv.position.z);
      g.computeVertexNormals();
      const mesh=new THREE.Mesh(g,glass);
      parent.add(mesh);glassMeshes.push(mesh);
    };
    const split=(z0+z1)/2-.12,upper=(zf+zr)/2-.12;
    pane(body,z0,split,upper,zr);
    pane(piv,split,z1,zf,upper);
    box(.046,.045,z1-split,black,sx*ga-piv.position.x,yb,(z1+split)/2-dz1,piv);
    box(.055,.38,dl*.88,trim,-sx*.066,Y(.58),-dl*.5,piv);
    box(.1,.058,.36,black,-sx*.13,Y(.65),-dl*.59,piv);
    box(.018,.047,.09,chrome,-sx*.094,Y(.74),-dl*.32,piv);
    body.add(piv); doors.push({ pivot: piv, side: sx, open: 0, target: 0, len: dl, hang: 0 });
  }
  // wheels (front pair first, left then right), each a steering pivot holding [tyre, rim group, disc]: a pivot's children are [0]=tyre [1]=rim, as geo/vehicle.js expects
  const wheels = [], tyreG = new THREE.CylinderGeometry(p.wr, p.wr, 0.24, 28).rotateZ(Math.PI / 2), tyreM = mat(0x121314, 0.92), rimG = new THREE.CylinderGeometry(p.wr * 0.68, p.wr * 0.68, 0.25, 20).rotateZ(Math.PI / 2), discG = new THREE.CylinderGeometry(p.wr * 0.55, p.wr * 0.55, 0.03, 20).rotateZ(Math.PI / 2), disc = mat(0x6d7270, 0.4, 0.8), cal = mat(0xa52a22, 0.5, 0.2);
  const spokeG = new THREE.BoxGeometry(0.255, 0.05, p.wr * 1.18);
  for (const z of [p.wb / 2, -p.wb / 2]) for (const sx of [-1, 1]) {
    const piv = new THREE.Group(), tyre = new THREE.Mesh(tyreG, tyreM), rim = new THREE.Group(); tyre.castShadow = true; rim.add(new THREE.Mesh(rimG, chrome)); for (let j = 0; j < 5; j++) { const sp = new THREE.Mesh(spokeG, black); sp.rotation.x = j * Math.PI / 5; sp.position.x = 0.0; rim.add(sp); }
    piv.add(tyre, rim); const dsk = new THREE.Mesh(discG, disc); dsk.position.x = sx * -0.03; piv.add(dsk); const cl = box(0.06, 0.12, 0.18, cal, sx * -0.07, 0.0, p.wr * 0.4, piv); void cl;
    piv.position.set(sx * p.track / 2, GROUND + p.wr, z); root.add(piv); wheels.push({ pivot: piv, tyre, rim, front: z > 0, side: sx, rest: [sx * p.track / 2, -0.12, z] });
  }
  root.userData = { paint, wheels: wheels.map(w => w.pivot), profile };
  const out = {
    root, body, paint, glass, wheels, doors, dentMeshes, glassMeshes, hood: { pivot: hoodPiv, hang: 0 }, hoodHinge, lights: { heads, tails, hlM, tlM }, dims: p, seats,
    anchors: { seat: [-0.4, p.belt - 0.43 + 0.06 - 0.45 + GROUND, seatZ - 0.05], doorD: [-(p.W / 2 + 0.55), GROUND + 0.9, seatZ + 0.1], doorP: [p.W / 2 + 0.55, GROUND + 0.9, seatZ + 0.1], exitD: [-(p.W / 2 + 0.95), GROUND, seatZ + 0.1], exitP: [p.W / 2 + 0.95, GROUND, seatZ + 0.1], headL: [-p.W * 0.33, GROUND + p.belt - 0.18, hl], headR: [p.W * 0.33, GROUND + p.belt - 0.18, hl] },
    setLamps(head, brake, reverse) { hlM.emissiveIntensity = head ? 2.4 : 0.15; tlM.emissiveIntensity = brake ? 3.2 : head ? 0.9 : 0.25; },
    trunk:{pivot:hinge,target:0},
    togglePanel(index) {
      const panel=index===2 ? this.trunk : doors[index];
      panel.target=panel.target?0:1;
      return panel.target;
    },
    setDoor(i, open) { doors[i].target = open ? 1 : 0; },
    update(dt) {
      hinge.rotation.x+=(out.trunk.target*1.14-hinge.rotation.x)*(1-Math.exp(-7*dt));
      for (const d of doors) { d.open += (d.target - d.open) * (1 - Math.exp(-9 * dt)); d.pivot.rotation.y = -d.side * (d.open + d.hang * 0.55); } },
    dispose() { root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); [paint, glass, black, chrome, trim].forEach(m => m.dispose()); },
  };
  return out;
}
const belt0 = p => p.belt;
// the old one-call API (level palette preview, streamed world): a ready group with .userData.paint and .userData.wheels
export function carMesh(color = '#c0392b', profile = 'coupe') { const m = buildCarModel(profile, color); m.root.userData.model = m; return m.root; }
void mergeGeometries;
