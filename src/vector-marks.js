/* Eight more vector generators, in the same anchor format as vector-generator.js: logo marks, sacred geometry, gears, banknote rosettes, Voronoi cells,
   labyrinths, isometric blocks and circuit traces. Each one gets the shared helpers, so this file has no maths of its own to keep in step. */
export const markSpecs = ({numeric, choice, angle}) => ({
  marks:{name:'Modern Marks', parameters:{
    motif:choice('Motif',['spark','eye','infinity','mountain','sun','leaf','bolt','crescent','cube','spiral','crown','heart','arrow','globe','drop','shield'],'spark'),
    count:numeric('Lines',1,10,1,4), size:numeric('Size',80,380,1,300), step:numeric('Line spacing',.03,.4,.01,.14),
    form:numeric('Form',0,1,.01,.5), twist:angle('Turn °',0), copies:numeric('Symmetry repeats',1,10,1,1), offset:numeric('Repeat distance',0,150,1,0)}},
  sacred:{name:'Sacred Geometry', parameters:{
    figure:choice('Figure',['flower of life','seed of life','metatron','sri rings','star polygon'],'flower of life'),
    rings:numeric('Rings',1,6,1,3), size:numeric('Size',80,380,1,320), points:numeric('Star points',5,24,1,9), skip:numeric('Star step',2,11,1,4), frame:choice('Outer circle',['on','off'],'on')}},
  gears:{name:'Gears', parameters:{
    teeth:numeric('Teeth',8,60,1,24), size:numeric('Size',60,360,1,250), depth:numeric('Tooth depth',.04,.3,.01,.12), flank:numeric('Tooth slope',.05,.45,.01,.22),
    spokes:numeric('Spokes',0,12,1,5), hub:numeric('Hub',.05,.6,.01,.2), mate:numeric('Second gear teeth',0,40,1,12), phase:angle('Turn °',0)}},
  guilloche:{name:'Banknote Rosette', parameters:{
    count:numeric('Lines',4,60,1,28), lobes:numeric('Lobes',3,40,1,14), size:numeric('Size',80,380,1,330), inner:numeric('Center opening',.05,.8,.01,.3),
    wave:numeric('Wave height',.02,.6,.01,.24), second:numeric('Second wave',0,30,1,5), weave:numeric('Weave °',0,360,1,180)}},
  voronoi:{name:'Voronoi Cells', parameters:{
    count:numeric('Cells',4,160,1,48), size:numeric('Size',80,380,1,340), relax:numeric('Evenness',0,6,1,2), inset:numeric('Gap',0,.6,.01,.12),
    corner:numeric('Roundness',0,1,.01,.6), nest:numeric('Nested lines',1,6,1,1), frame:choice('Frame',['circle','square'],'circle')}},
  labyrinth:{name:'Labyrinth', parameters:{
    count:numeric('Rings',3,18,1,9), size:numeric('Size',80,380,1,330), inner:numeric('Center opening',.05,.6,.01,.16), sectors:numeric('Paths',6,48,1,18), shape:choice('Shape',['round','square'],'round')}},
  blocks:{name:'Isometric Blocks', parameters:{
    count:numeric('Blocks per side',1,9,1,5), size:numeric('Size',80,380,1,310), height:numeric('Height',.1,4,.01,1.5), vary:numeric('Height range',0,1,.01,.75),
    gap:numeric('Gap',0,.6,.01,.12), lines:numeric('Shading lines',0,12,1,4)}},
  circuit:{name:'Circuit Traces', parameters:{
    count:numeric('Traces',4,90,1,36), grid:numeric('Grid',10,40,1,20), size:numeric('Size',80,380,1,340), length:numeric('Trace length',2,24,1,9), pad:numeric('Pad size',0,8,.1,3), core:numeric('Center chip',0,.6,.01,.28)}}
});

export function markGenerators({arc, place, polygon, smooth, random, full, degrees, mix, push}) {
  const circle = (x,y,r) => arc(x,y,r,r,0,full,true), line = (a,b,c,d) => [[a,b,0,0],[c,d,0,0]], straight = pts => pts.map(([x,y]) => [x,y,0,0]), at = (r,a) => [Math.cos(a)*r,Math.sin(a)*r];

  function marks(paths,p) {
    const R = p.size/2, F = p.form, shapes = [], n = p.count, add = (pts,closed = true,t = 0) => shapes.push([pts,closed,t]);
    const nested = make => { for (let i = 0; i < n; i++) { const k = 1-i*p.step; if (k <= .04) break; const q = make(k,i); if (q) add(q[0],q[1] ?? true,n > 1 ? i/(n-1) : 0); } };
    const scaled = (pts,k) => pts.map(a => a.map(v => v*k));
    switch (p.motif) {
      case 'spark': { const w = mix(.02,.42,F); nested(k => [scaled([[0,-R,0,R*(1-w)*.55],[R,0,-R*(1-w)*.55,0],[0,R,0,-R*(1-w)*.55],[-R,0,R*(1-w)*.55,0]].map(([x,y,dx,dy]) => [x,y,dx,dy,dx,dy]),k)]); break; }
      case 'eye': { const h = mix(.35,.85,F); add([[-R,0,R*.5,-R*h],[R,0,-R*.5,R*h]].map(([x,y,dx,dy]) => [x,y,dx,dy,dx,-dy])); for (let i = 0; i < n; i++) { const r = R*h*.62*(1-i*Math.max(.12,p.step)); if (r > 2) add(circle(0,0,r),true,(i+1)/n); } break; }
      case 'infinity': nested(k => { const pts = []; for (let i = 0; i < 72; i++) { const a = full*i/72, d = 1+Math.sin(a)**2; pts.push([R*k*Math.cos(a)/d,R*k*mix(.7,1.6,F)*Math.sin(a)*Math.cos(a)/d]); } return [smooth(pts,true)]; }); break;
      case 'mountain': { const y = R*.62; for (let i = 0; i < n; i++) { const k = 1-i*p.step; if (k <= .05) break; add(straight([[-R*k,y],[-R*.28*k,y-R*1.35*k],[0,y-R*mix(.5,1.05,F)*k],[R*.36*k,y-R*1.02*k],[R*k,y]]),i === 0,n > 1 ? i/(n-1) : 0); } add(circle(R*.62,-R*.62,R*.17)); break; }
      case 'sun': { const rays = Math.max(6,n*4), core = R*mix(.25,.6,F); add(circle(0,0,core)); for (let i = 0; i < rays; i++) { const a = full*i/rays, l = i%2 ? .82 : 1; add(line(...at(core+R*.1,a),...at(R*l,a)),false,i%2); } break; }
      case 'leaf': { const w = mix(.35,.95,F); add([[0,-R,R*w,R*.4,-R*w,R*.4],[0,R,-R*w,-R*.4,R*w,-R*.4]]); add(line(0,-R*.72,0,R*1.12),false); for (let i = 0; i < n; i++) { const t = (i+1)/(n+1), y = mix(-R*.55,R*.7,t), s = R*w*.62*Math.sin(Math.PI*mix(.14,.9,t)); for (const q of [-1,1]) add([[0,y,q*s*.4,-s*.1],[q*s,y-s*.62,q*s*.12,-s*.3]],false,t); } break; }
      case 'bolt': nested(k => [scaled(straight([[R*.22,-R],[-R*mix(.45,.7,F),R*.12],[-R*.04,R*.12],[-R*.22,R],[R*mix(.45,.7,F),-R*.16],[R*.06,-R*.16]]),k)]); break;
      case 'crescent': { const d = mix(.18,.6,F); for (let i = 0; i < n; i++) { const k = 1-i*p.step*.7; if (k < .1) break; const r = R*k, c = r*d, move = -R*.55*(1-k); const x = c/2+(r*r-(r*.86)**2)/(2*c), y = Math.sqrt(Math.max(1,r*r-x*x)), a = Math.atan2(y,x), b = Math.atan2(y,x-c); const outer = arc(0,0,r,r,a,full-2*a), inner = arc(c,0,r*.86,r*.86,b,full-2*b).reverse().map(([X,Y,dx,dy]) => [X,Y,-dx,-dy]); const join = [...outer]; const last = join.pop(), first = inner[0]; join.push([last[0],last[1],first[2],first[3],-last[2],-last[3]]); inner.slice(1,-1).forEach(q => join.push(q)); const end = inner[inner.length-1]; join[0] = [join[0][0],join[0][1],join[0][2],join[0][3],-end[2],-end[3]]; add(join.map(q => [q[0]+move,...q.slice(1)]),true,n > 1 ? i/(n-1) : 0); } break; }
      case 'cube': { const h = Array.from({length:6},(_,i) => at(R,full*i/6-Math.PI/2)), o = [0,0], m = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t)]; add(straight(h)); for (const i of [1,3,5]) add(line(0,0,...h[i]),false); const lines = Math.round(n*mix(1,3,F)); for (let i = 1; i < lines; i++) { const t = i/lines; add(line(...m(o,h[1],t),...m(h[3],h[2],t)),false,t); if (i%2 === 0) add(line(...m(o,h[3],t),...m(h[5],h[4],t)),false,t); } break; }
      case 'spiral': { const turns = mix(1.5,6,F); for (let i = 0; i < n; i++) { const pts = []; for (let k = 0; k <= 90; k++) { const t = k/90; pts.push(at(R*t**1.25,full*(turns*t+i/n))); } add(smooth(pts,false),false,n > 1 ? i/(n-1) : 0); } break; }
      case 'crown': { const b = R*.62; add(straight([[-R,b],[-R,-R*mix(.2,.7,F)],[-R*.46,R*.06],[0,-R*.86],[R*.46,R*.06],[R,-R*mix(.2,.7,F)],[R,b]])); for (const [x,y] of [[-R,-R*mix(.2,.7,F)-R*.1],[0,-R*.96],[R,-R*mix(.2,.7,F)-R*.1]]) add(circle(x,y,R*.08)); for (let i = 1; i < n; i++) add(line(-R,b-i*R*p.step*.5,R,b-i*R*p.step*.5),false,i/n); break; }
      case 'heart': { const w = mix(.75,1.2,F); nested(k => [scaled([[0,-R*.42,R*.22,-R*.5,-R*.22,-R*.5],[R*w*.92,-R*.3,0,R*.5,0,-R*.42],[0,R*.92,0,0,0,0],[-R*w*.92,-R*.3,0,-R*.42,0,R*.5]].map((q,i) => i === 2 ? [q[0],q[1],-R*.3,-R*.32,R*.3,-R*.32] : q),k)]); break; }
      case 'arrow': { const w = R*mix(.5,1,F), step = Math.min(R*p.step*1.6,R*1.2/n); for (let i = 0; i < n; i++) add(straight([[-w,-R*.1+i*step],[0,-R*.9+i*step],[w,-R*.1+i*step]]),false,n > 1 ? i/(n-1) : 0); add(line(0,-R*.9,0,R),false); break; }
      case 'globe': { add(circle(0,0,R)); const m = Math.max(1,n), tilt = mix(0,.5,F); for (let i = 1; i <= m; i++) { const x = R*i/(m+1); add(arc(0,0,x,R,0,full,true),true,i/m); const y = R*(i/(m+1)*2-1), h = Math.sqrt(R*R-y*y); add([[-h,y,h*.6,h*tilt],[h,y,h*.6,-h*tilt]],false,i/m); } add(line(0,-R,0,R),false); break; }
      case 'drop': { const w = mix(.45,.8,F); nested(k => [[[0,-R*k+R*(1-k)*.5,0,0,0,0],[R*w*k,R*.28*k+R*(1-k)*.5,0,R*w*k*.62,0,-R*.42*k],[0,R*.28*k+R*w*k*1.05+R*(1-k)*.5,-R*w*k*.58,0,R*w*k*.58,0],[-R*w*k,R*.28*k+R*(1-k)*.5,0,-R*.42*k,0,R*w*k*.62]]]); break; }
      default: { const w = mix(.62,.95,F); nested(k => [scaled([[0,-R,R*w*.4,R*.2,-R*w*.4,R*.2],[R*w,-R*.68,0,R*.7,0,0],[0,R,0,0,R*w*.62,-R*.36],[-R*w,-R*.68,0,0,0,R*.7]].map((q,i) => i === 2 ? [0,R,-R*w*.62,-R*.36,R*w*.62,-R*.36] : q),k)]); }
    }
    const scale = p.copies > 1 ? 1/(1+p.offset/90) : 1;
    for (let c = 0; c < p.copies; c++) for (const [pts,closed,t] of shapes) { const moved = pts.map(q => [q[0]*scale,q[1]*scale-(p.copies > 1 ? p.offset : 0),...q.slice(2).map(v => v*scale)]); push(paths,turn(moved,degrees(p.twist)+full*c/p.copies),closed,p.copies > 1 ? (c+t)/p.copies : t); }
  }
  /* like place(), but keeps a separate incoming handle when there is one */
  function turn(pts,a) { const c = Math.cos(a), s = Math.sin(a), r = (x,y) => [x*c-y*s,x*s+y*c]; return pts.map(q => q.length > 4 ? [...r(q[0],q[1]),...r(q[2],q[3]),...r(q[4],q[5])] : [...r(q[0],q[1]),...r(q[2],q[3])]); }

  function sacred(paths,p) {
    const R = p.size/2, f = p.figure;
    if (f === 'star polygon') { const n = p.points, k = Math.min(p.skip,Math.floor((n-1)/2)), used = new Set(); for (let s = 0; s < n; s++) { if (used.has(s)) continue; const pts = []; let i = s; do { used.add(i); pts.push(at(R,full*i/n-Math.PI/2)); i = (i+k)%n; } while (i !== s); push(paths,straight(pts),true,s/n); } for (let r = 1; r < p.rings; r++) push(paths,circle(0,0,R*(1-r/(p.rings+1))),true,r/p.rings); }
    else if (f === 'sri rings') { for (let r = 0; r < p.rings; r++) { const o = R*(1-r*.13), q = 6+r*4; for (let i = 0; i < q; i++) { const a = full*i/q, b = full*(i+1)/q, m = (a+b)/2, [x0,y0] = at(o*.86,a), [x1,y1] = at(o*.86,b), [mx,my] = at(o,m); push(paths,[[x0,y0,(mx-x0)*.5,(my-y0)*.5],[mx,my,(x1-x0)*.02,(y1-y0)*.02],[x1,y1,(x1-mx)*.5,(y1-my)*.5]],false,r/p.rings); } push(paths,circle(0,0,o*.86),true,r/p.rings); } const s = R*(1-p.rings*.13)*.82; if (s > 10) for (let i = 0; i < 5; i++) { const k = 1-i*.16; for (const d of [1,-1]) push(paths,straight([0,1,2].map(j => at(s*k,full*j/3+d*Math.PI/2))),true,i/5); } }
    else { const rings = f === 'seed of life' ? 1 : f === 'metatron' ? 2 : p.rings, r = R/(rings+1), C = []; for (let q = -rings; q <= rings; q++) for (let s = -rings; s <= rings; s++) if (Math.abs(q+s) <= rings) C.push([r*(q+s/2),r*s*Math.sqrt(3)/2,Math.max(Math.abs(q),Math.abs(s),Math.abs(q+s))]);
      if (f === 'metatron') { const k = C.filter(([x,y]) => { const d = Math.hypot(x,y)/r; return d < .01 || Math.abs(d-1) < .01 || Math.abs(d-2) < .01; }); for (const [x,y] of k) push(paths,circle(x,y,r*.5),true,0); for (let i = 0; i < k.length; i++) for (let j = i+1; j < k.length; j++) push(paths,line(k[i][0],k[i][1],k[j][0],k[j][1]),false,1); }
      else for (const [x,y,d] of C) push(paths,circle(x,y,r),true,d/rings); }
    if (p.frame === 'on') push(paths,circle(0,0,R),true,0);
  }

  function gears(paths,p) {
    const one = (cx,cy,r,z,a0,t) => { const h = r*p.depth*(24/Math.max(12,p.teeth))**.5, w = full/z, pts = [], f = p.flank*w*.5; for (let i = 0; i < z; i++) { const a = a0+i*w; for (const [q,o] of [[-.25*w-f,-h],[-.25*w+f,h*.7],[.25*w-f,h*.7],[.25*w+f,-h]]) { const [x,y] = at(r+o,a+q); pts.push([cx+x,cy+y]); } } push(paths,straight(pts),true,t); push(paths,circle(cx,cy,r*p.hub),true,t); push(paths,circle(cx,cy,r*p.hub*.45),true,t); const inner = r*p.hub*1.35, outer = r-h*2.6; if (p.spokes && outer > inner+4) for (let i = 0; i < p.spokes; i++) { const g = .16, a = a0+full*(i+g/2)/p.spokes, b = a0+full*(i+1-g/2)/p.spokes, A = arc(cx,cy,outer,outer,a,b-a), B = arc(cx,cy,inner,inner,a,b-a).reverse().map(([x,y,dx,dy]) => [x,y,-dx,-dy]), fix = l => l.map((q,j) => j === 0 ? [q[0],q[1],q[2],q[3],0,0] : j === l.length-1 ? [q[0],q[1],0,0,-q[2],-q[3]] : q); push(paths,[...fix(A),...fix(B)],true,t); } };
    const z2 = p.mate >= 6 ? p.mate : 0, all = p.size/2, r1 = z2 ? all*2*p.teeth/(2*p.teeth+2*z2) : all*.94, r2 = z2 ? r1*z2/p.teeth : 0, d = r1+r2, a = degrees(p.phase), x1 = z2 ? -all+r1 : 0; one(x1,0,r1,p.teeth,a,0); if (z2) one(x1+d,0,r2,z2,Math.PI+Math.PI/z2-a*p.teeth/z2,1);
  }

  function guilloche(paths,p) { const R = p.size/2; for (let i = 0; i < p.count; i++) { const t = i/(p.count-1), base = mix(p.inner,1/(1+p.wave),t), ph = degrees(p.weave)*t, m = Math.min(360,Math.floor(12000/p.count),Math.max(120,p.lobes*14)), pts = []; for (let j = 0; j < m; j++) { const a = full*j/m, r = R*Math.max(.02,base*(1+p.wave*(.72*Math.cos(p.lobes*a+ph)+.28*Math.cos(p.second*a-ph*2)))); pts.push(at(r,a)); } push(paths,smooth(pts,true),true,t); } }

  function voronoi(paths,p,seed) {
    const rnd = random(seed), R = p.size/2, box = p.frame === 'square' ? [[-R,-R],[R,-R],[R,R],[-R,R]] : Array.from({length:48},(_,i) => at(R,full*i/48)); let S = []; while (S.length < p.count) { const x = mix(-R,R,rnd()), y = mix(-R,R,rnd()); if (p.frame === 'square' || x*x+y*y < R*R*.96) S.push([x,y]); }
    const cell = i => { let poly = box; for (let j = 0; j < S.length; j++) { if (j === i) continue; const mx = (S[i][0]+S[j][0])/2, my = (S[i][1]+S[j][1])/2, nx = S[j][0]-S[i][0], ny = S[j][1]-S[i][1], side = q => (q[0]-mx)*nx+(q[1]-my)*ny, out = []; poly.forEach((a,k) => { const b = poly[(k+1)%poly.length], A = side(a), B = side(b); if (A <= 0) out.push(a); if (A*B < 0) { const t = A/(A-B); out.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]); } }); poly = out; if (poly.length < 3) break; } return poly; };
    const middle = q => { let A = 0, x = 0, y = 0; q.forEach((a,i) => { const b = q[(i+1)%q.length], c = a[0]*b[1]-b[0]*a[1]; A += c; x += (a[0]+b[0])*c; y += (a[1]+b[1])*c; }); return Math.abs(A) < 1e-6 ? q[0] : [x/(3*A),y/(3*A)]; };
    for (let k = 0; k < p.relax; k++) S = S.map((s,i) => { const q = cell(i); return q.length > 2 ? middle(q) : s; });
    const nest = Math.max(1,Math.min(p.nest,Math.floor(780/p.count)));   /* the whole drawing stays light enough to edit */
    S.forEach((s,i) => { const raw = cell(i); if (raw.length < 3) return; const [cx,cy] = middle(raw), q = raw.filter((a,k) => Math.hypot(a[0]-raw[(k+1)%raw.length][0],a[1]-raw[(k+1)%raw.length][1]) > .8); if (q.length < 3) return; for (let n = 0; n < nest; n++) { const s2 = (1-p.inset)*(1-n/nest*.85), v = q.map(([x,y]) => [cx+(x-cx)*s2,cy+(y-cy)*s2]), t = nest > 1 ? n/(nest-1) : i/S.length; if (p.corner < .03) { push(paths,straight(v),true,t); continue; } const pts = []; v.forEach((b,k) => { const a = v[(k+v.length-1)%v.length], c = v[(k+1)%v.length], e = p.corner*.48, h = .56; pts.push([mix(b[0],a[0],e),mix(b[1],a[1],e),(b[0]-a[0])*e*h,(b[1]-a[1])*e*h,0,0],[mix(b[0],c[0],e),mix(b[1],c[1],e),0,0,(b[0]-c[0])*e*h,(b[1]-c[1])*e*h]); }); push(paths,pts,true,t); } });
  }

  function labyrinth(paths,p,seed) {
    /* a true maze on a ring grid: every place can be reached, by exactly one way */
    const rnd = random(seed), R = p.size/2, N = p.count, M = p.sectors, id = (r,s) => r*M+(s+M)%M, up = new Set(), left = new Set(), seen = new Uint8Array(N*M), st = [id(N-1,0)]; seen[st[0]] = 1;
    while (st.length) { const c = st[st.length-1], r = Math.floor(c/M), s = c%M, o = []; if (r > 0) o.push([id(r-1,s),'u',c]); if (r < N-1) o.push([id(r+1,s),'u',id(r+1,s)]); o.push([id(r,s+1),'l',id(r,s+1)],[id(r,s-1),'l',c]); const q = o.filter(x => !seen[x[0]]); if (!q.length) { st.pop(); continue; } const [n,k,w] = q[Math.floor(rnd()*q.length)]; (k === 'u' ? up : left).add(w); seen[n] = 1; st.push(n); }
    const rad = r => R*mix(p.inner,1,r/N), sq = (r,a) => { if (p.shape === 'round') return at(r,a); const c = Math.cos(a), s = Math.sin(a), k = r*.98/Math.max(Math.abs(c),Math.abs(s)); return [c*k*.72,s*k*.72]; }, run = (r,a,b,t) => { if (p.shape === 'round') { push(paths,arc(0,0,r,r,a,b-a,b-a >= full-1e-6),b-a >= full-1e-6,t); return; } const pts = [sq(r,a)]; for (let k = Math.ceil((a-Math.PI/4)/(Math.PI/2)); k*Math.PI/2+Math.PI/4 < b-1e-6; k++) { const q = k*Math.PI/2+Math.PI/4; if (q > a+1e-6) pts.push(sq(r,q)); } pts.push(sq(r,b)); push(paths,straight(pts),false,t); };
    const w = full/M, gate = Math.floor(rnd()*M); for (let r = 0; r <= N; r++) { const wall = s => r === N ? s !== gate : r === 0 ? s !== 0 : !up.has(id(r,s)); let s = 0; const start = [...Array(M).keys()].find(k => !wall(k)); if (start == null) { run(rad(r),0,full,r/N); continue; } s = start; let n = 0; while (n < M) { if (!wall((s+n)%M)) { n++; continue; } let e = n; while (e < M && wall((s+e)%M)) e++; run(rad(r),(s+n)*w,(s+e)*w,r/N); n = e; } }
    for (let r = 0; r < N; r++) for (let s = 0; s < M; s++) if (!left.has(id(r,s))) push(paths,line(...sq(rad(r),s*w),...sq(rad(r+1),s*w)),false,r/N);
  }

  function blocks(paths,p,seed) {
    const rnd = random(seed), n = p.count, lines = Math.max(0,Math.min(p.lines,Math.floor(620/(n*n))-6)), u = p.size/(n*2*Math.cos(Math.PI/6)+.001), c = Math.cos(Math.PI/6), H = []; for (let i = 0; i < n*n; i++) H.push(u*p.height*(1-p.vary*rnd())); const top = Math.max(...H), mid = (n*u-top)/2-n*u/2, k = Math.min(1,p.size/(n*u+top)), P = (x,y,z) => [(x-y)*c*u*k,((x+y)*.5*u-z-n*u/2-mid)*k];
    /* nearest blocks are drawn last; only what is not hidden by a nearer block is kept, one short piece at a time */
    const cover = [], hidden = ([x,y]) => cover.some(q => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i+1)%q.length], d = (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]); if (Math.abs(d) < 1e-3*u*u) return false; if (!s) s = Math.sign(d); else if (Math.sign(d) !== s) return false; } return true; }), draw = (a,b,t) => { const m = 24; let from = null; for (let i = 0; i < m; i++) { const q = (i+.5)/m, vis = !hidden([mix(a[0],b[0],q),mix(a[1],b[1],q)]); if (vis && from == null) from = i/m; if ((!vis || i === m-1) && from != null) { const e = vis ? 1 : i/m; push(paths,line(mix(a[0],b[0],from),mix(a[1],b[1],from),mix(a[0],b[0],e),mix(a[1],b[1],e)),false,t); from = null; } } };
    for (let d = 2*n-2; d >= 0; d--) for (let i = Math.max(0,d-n+1); i <= Math.min(n-1,d); i++) { const j = d-i, h = H[i*n+j], g = p.gap/2, x0 = i+g, x1 = i+1-g, y0 = j+g, y1 = j+1-g, t = d/Math.max(1,2*n-2), A = P(x0,y0,h), B = P(x1,y0,h), C = P(x1,y1,h), D = P(x0,y1,h), b = P(x1,y0,0), e = P(x1,y1,0), f = P(x0,y1,0); for (const [s,q] of [[A,B],[B,C],[C,D],[D,A],[B,b],[C,e],[D,f],[b,e],[e,f]]) draw(s,q,t); for (let l = 1; l <= lines; l++) { const y = mix(y0,y1,l/(lines+1)); draw(P(x1,y,h),P(x1,y,0),t); } cover.push([A,B,b,e,f,D]); }
  }

  function circuit(paths,p,seed) {
    const rnd = random(seed), R = p.size/2, g = p.grid, N = Math.floor(R/g), used = new Set(), key = (x,y) => x+','+y, D = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]], chip = Math.floor(N*p.core), inside = (x,y) => Math.max(Math.abs(x),Math.abs(y)) <= chip, free = (x,y) => Math.abs(x) <= N && Math.abs(y) <= N && !inside(x,y) && !used.has(key(x,y));
    if (chip) { const s = (chip+.35)*g; push(paths,place(polygon(4,.08),0,0,0,s*Math.SQRT2),true,0); push(paths,place(polygon(4,.08),0,0,0,s*Math.SQRT2*.6),true,0); }
    const pins = []; if (chip) for (let k = -chip; k <= chip; k++) pins.push([chip+1,k,0],[-chip-1,k,4],[k,chip+1,2],[k,-chip-1,6]); for (let i = pins.length-1; i > 0; i--) { const j = Math.floor(rnd()*(i+1)); [pins[i],pins[j]] = [pins[j],pins[i]]; }
    for (let i = 0; i < p.count; i++) { let x, y, d; const pin = pins.pop(); if (pin) [x,y,d] = pin; else { x = Math.round(mix(-N,N,rnd())); y = Math.round(mix(-N,N,rnd())); d = Math.floor(rnd()*4)*2; } if (!free(x,y)) continue; const pts = [[x,y]]; if (pin) pts.unshift([x-D[d][0]*.65,y-D[d][1]*.65]); used.add(key(x,y)); for (let s = 0; s < p.length; s++) { if (rnd() < .28) d = (d+(rnd() < .5 ? 1 : 7))%8; let ok = false; for (const q of [d,(d+1)%8,(d+7)%8]) { const nx = x+D[q][0], ny = y+D[q][1], diagonal = q%2 && used.has(key(x,ny)) && used.has(key(nx,y)); if (free(nx,ny) && !diagonal) { x = nx; y = ny; d = q; ok = true; break; } } if (!ok) break; used.add(key(x,y)); pts.push([x,y]); } if (pts.length < 2) continue; const clean = pts.filter((q,k) => !k || k === pts.length-1 || (q[0]-pts[k-1][0]) !== (pts[k+1][0]-q[0]) || (q[1]-pts[k-1][1]) !== (pts[k+1][1]-q[1])), t = i/p.count; push(paths,straight(clean.map(([a,b]) => [a*g,b*g])),false,t); if (p.pad > .2) { const e = pts[pts.length-1]; push(paths,circle(e[0]*g,e[1]*g,p.pad),true,t); if (!pin) push(paths,circle(pts[0][0]*g,pts[0][1]*g,p.pad),true,t); } }
  }
  return {marks,sacred,gears,guilloche,voronoi,labyrinth,blocks,circuit};
}
