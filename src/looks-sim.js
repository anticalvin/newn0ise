/* Alive: looks that are simulations, not filters. Each keeps its own state on the GPU between frames (a fluid, a colony, a second of video, a cloud of points)
   and is stepped by the picture's own clock, so a seek or an export starts it again from the same place.
   Every module draws its passes in bind() and hands one finished texture to its last shader. State is per picture size and per layer; the oldest is freed. */
export function installLooksSim(c) {
  const {defineModule, SS, gl, V: GPU, ST, mkRT, freeRT, bindRT, samp, draw, mkProg, VS, HEAD, LIB} = c, G = () => gl();
  const H = HEAD + LIB, r = (k, label, min, max, def, x = {}) => ({k, label, min, max, def, sec: x.sec || 'Look', ...x}), h = (k, label, min, max, def, x = {}) => r(k, label, min, max, def, {hero: true, ...x}), pick = (k, label, opts, def = 0) => ({k, t: 'c', label, opts, def, sec: 'Look'}), ink = (k, label, def) => ({k, t: 'color', label, def, sec: 'Colour'});
  const progs = {}, P = (k, fs, vs) => progs[k] ||= mkProg(vs || VS, fs), F = body => H + 'uniform vec2 uRes;uniform float uTime,uDt;\n' + body, states = new Map();
  /* one state per module, layer and size. fresh is true on the first frame, after a seek and when an export begins */
  function state(id, ctx, make, free) {
    const key = id + ':' + (ctx.layer?.uid ?? '') + ':' + ctx.W + 'x' + ctx.H; let s = states.get(key), fresh = false; if (!s) { s = make(); s.free = free; s.t = -1e9; } states.delete(key); states.set(key, s);
    while (states.size > (ST.lite ? 4 : 8)) { const k = states.keys().next().value; states.get(k).free?.(states.get(k)); states.delete(k); }
    const d = ctx.t - s.t; if (d < -1e-4 || d > .6 || (ST.clean && !s.clean)) fresh = true; /* a picture export draws the same moment at another size: carry on from what is on screen instead of growing something else */
    if (fresh && !s.used) for (const [k, o] of [...states].reverse()) if (o !== s && k.startsWith(id + ':' + (ctx.layer?.uid ?? '') + ':') && Math.abs(o.t - ctx.t) < .35 && o.used) { for (const n of Object.keys(s)) if (s[n]?.fbo && s[n].tex && o[n]?.tex) pass(P('copy', F('uniform sampler2D uPic;void main(){o=texture(uPic,vUv);}')), s[n], p => samp(p, 'uPic', 0, o[n].tex)); s.k = o.k; fresh = false; break; }
    s.used = true; s.clean = !!ST.clean; s.dt = fresh ? 1 / 60 : Math.min(.05, Math.max(0, d)); s.t = ctx.t; s.first = fresh; return s;
  }
  const pass = (p, out, set) => { bindRT(out); p.use(); p.v2('uRes', out.w, out.h); set(p); draw(); }, swap = (s, k) => { const t = s[k]; s[k] = s[k + '2']; s[k + '2'] = t; }, back = (pr, ctx) => { bindRT(ctx.out); pr.use(); samp(pr, 'uSrc', 0, ctx.inTex); }, freeAll = s => { for (const k of Object.keys(s)) if (s[k]?.fbo) freeRT(s[k]); };
  const small = (ctx, big, lite) => { const q = ST.lite ? lite : big, a = ctx.W / ctx.H, k = Math.min(1, q / Math.min(ctx.W, ctx.H)); return a > 0 ? [Math.max(16, Math.round(ctx.W * k)), Math.max(16, Math.round(ctx.H * k))] : [q, q]; };

  /* ---------------- 1. Living Ink: the picture is dye in water. Bright and dark edges push it, and so does anything that moves ---------------- */
  const FL = {
    force: F(`uniform sampler2D uVel,uPic;uniform float uFirst,uSwirl,uPush,uSeed;
void main(){vec2 px=1./uRes;vec4 v=texture(uVel,vUv);vec2 back=vUv-v.xy*uDt;vec2 w=texture(uVel,back).xy*exp(-uDt*.55);
  float l=luma(texture(uPic,vUv).rgb),lx=luma(texture(uPic,vUv+vec2(px.x,0.)).rgb)-luma(texture(uPic,vUv-vec2(px.x,0.)).rgb),ly=luma(texture(uPic,vUv+vec2(0.,px.y)).rgb)-luma(texture(uPic,vUv-vec2(0.,px.y)).rgb);
  vec2 g=vec2(lx,ly);float was=v.z,dt=uFirst>.5?0.:l-was;w+=-dt*g/(dot(g,g)+.004)*px*uPush*9.;                       /* what moved, carries the water with it */
  float a=uRes.x/uRes.y;vec2 q=vUv*vec2(a,1.)*3.;float t=uTime*.09+uSeed;float e=.02;                                  /* slow curl, free of sources and sinks */
  float n1=fbm(q+vec2(0.,e)+t),n2=fbm(q-vec2(0.,e)+t),n3=fbm(q+vec2(e,0.)+t),n4=fbm(q-vec2(e,0.)+t);
  w+=vec2(n1-n2,n4-n3)/(2.*e)*uSwirl*uDt;w+=vec2(-g.y,g.x)*uSwirl*uDt*1.4;w=uFirst>.5?vec2(0.):clamp(w,-1.6,1.6);
  vec2 b=smoothstep(vec2(0.),px*3.,vUv)*smoothstep(vec2(0.),px*3.,1.-vUv);o=vec4(w*b.x*b.y,l,1.);}`),
    div: F(`uniform sampler2D uVel;void main(){vec2 p=1./uRes;float l=texture(uVel,vUv-vec2(p.x,0.)).x,r=texture(uVel,vUv+vec2(p.x,0.)).x,d=texture(uVel,vUv-vec2(0.,p.y)).y,u=texture(uVel,vUv+vec2(0.,p.y)).y;o=vec4(.5*((r-l)*uRes.x+(u-d)*uRes.y)/uRes.y);}`),
    jac: F(`uniform sampler2D uP,uD;void main(){vec2 p=1./uRes;float s=texture(uP,vUv-vec2(p.x,0.)).x+texture(uP,vUv+vec2(p.x,0.)).x+texture(uP,vUv-vec2(0.,p.y)).x+texture(uP,vUv+vec2(0.,p.y)).x;o=vec4((s-texture(uD,vUv).x)*.25);}`),
    sub: F(`uniform sampler2D uVel,uP;void main(){vec2 p=1./uRes;vec4 v=texture(uVel,vUv);vec2 g=vec2(texture(uP,vUv+vec2(p.x,0.)).x-texture(uP,vUv-vec2(p.x,0.)).x,texture(uP,vUv+vec2(0.,p.y)).x-texture(uP,vUv-vec2(0.,p.y)).x)*.5;o=vec4(v.xy-g*vec2(uRes.y/uRes.x,1.)*vec2(1.),v.z,1.);}`),
    dye: F(`uniform sampler2D uDye,uVel,uPic;uniform float uFirst,uFill;void main(){vec2 v=texture(uVel,vUv).xy;vec3 s=texture(uPic,vUv).rgb,d=texture(uDye,vUv-v*uDt).rgb;o=vec4(uFirst>.5?s:mix(d,s,1.-exp(-uDt*uFill)),1.);}`)};
  defineModule({id: 'livingink', family: 'Alive', name: 'Living Ink', description: 'The picture is dye in water. It swirls by itself, and anything that moves in front of the camera stirs it', tags: 'fluid water smoke marble liquid simulation camera',
    params: [h('flow', 'Current', 0, 100, 40), h('stir', 'Stirred by movement', 0, 100, 60), h('keep', 'How long it stays', 0, 100, 46), r('sheen', 'Wet surface', 0, 100, 35), pick('mode', 'Water', ['The picture', 'Ink on paper', 'Night water'])],
    presets: [{name: 'Drift', v: {flow: 40, stir: 60, keep: 46, sheen: 35, mode: 0}}, {name: 'Marble', v: {flow: 60, stir: 60, keep: 85, sheen: 35, mode: 0}}, {name: 'Sumi', v: {flow: 38, stir: 60, keep: 55, sheen: 0, mode: 1}}, {name: 'Deep', v: {flow: 70, stir: 90, keep: 80, sheen: 70, mode: 2}}],
    frag: SS + `uniform sampler2D u_dye,u_vel;
vec4 fx(vec2 uv){vec2 p=1./uRes;vec3 k=texture(u_dye,uv).rgb;float l=luma(k),x=luma(texture(u_dye,uv+vec2(p.x*2.,0.)).rgb)-l,y=luma(texture(u_dye,uv+vec2(0.,p.y*2.)).rgb)-l;
  if(u_mode>.5&&u_mode<1.5){float n=fbm(uv*uRes/S*.05)*.06;float d=smoothstep(.95,.1,l+n);vec3 pa=vec3(.955,.94,.905)-n*.5;k=mix(pa,vec3(.075,.08,.105),d*(.82+.18*smoothstep(.0,.06,abs(x)+abs(y))));}
  else if(u_mode>1.5){k=mix(vec3(.004,.015,.045),mix(vec3(.02,.22,.36),vec3(.82,.98,.93),smoothstep(.45,1.,l)),smoothstep(.02,.75,l));}
  vec3 n=normalize(vec3(-x*7.,-y*7.,1.));float sp=pow(max(dot(n,normalize(vec3(-.35,.55,.8))),0.),42.);k+=sp*u_sheen/100.*.75;return vec4(k,1.);}`,
    bind(pr, V, ctx) {
      const s = state('ink', ctx, () => { const [w, q] = small(ctx, 224, 136), o = {hdr: true}; return {vel: mkRT(w, q, o), vel2: mkRT(w, q, o), prs: mkRT(w, q, o), prs2: mkRT(w, q, o), div: mkRT(w, q, o), dye: mkRT(ctx.W, ctx.H, o), dye2: mkRT(ctx.W, ctx.H, o)}; }, freeAll);
      const steps = s.first ? 26 : 1; for (let i = 0; i < steps; i++) { const first = s.first && !i ? 1 : 0, dt = s.first ? 1 / 24 : s.dt; if (!dt && !first) break;
        pass(P('ifo', FL.force), s.vel2, p => { samp(p, 'uVel', 0, s.vel.tex); samp(p, 'uPic', 1, ctx.inTex); p.f('uFirst', first); p.f('uDt', dt); p.f('uTime', ctx.t + i * .04); p.f('uSwirl', V.flow / 100 * .62); p.f('uPush', V.stir / 100); p.f('uSeed', (ctx.layer?.seed || 0) % 97); }); swap(s, 'vel');
        pass(P('idi', FL.div), s.div, p => samp(p, 'uVel', 0, s.vel.tex)); for (let j = 0; j < (ST.lite ? 10 : 18); j++) { pass(P('ija', FL.jac), s.prs2, p => { samp(p, 'uP', 0, s.prs.tex); samp(p, 'uD', 1, s.div.tex); }); swap(s, 'prs'); }
        pass(P('isu', FL.sub), s.vel2, p => { samp(p, 'uVel', 0, s.vel.tex); samp(p, 'uP', 1, s.prs.tex); }); swap(s, 'vel');
        pass(P('idy', FL.dye), s.dye2, p => { samp(p, 'uDye', 0, s.dye.tex); samp(p, 'uVel', 1, s.vel.tex); samp(p, 'uPic', 2, ctx.inTex); p.f('uFirst', first); p.f('uDt', dt); p.f('uFill', 9 * Math.pow(.02, V.keep / 100)); }); swap(s, 'dye'); }
      back(pr, ctx); samp(pr, 'u_dye', 2, s.dye.tex); samp(pr, 'u_vel', 3, s.vel.tex);
    }});

  /* ---------------- 2. Slime Mould: tens of thousands of cells that smell each other and the picture, and build roads through it ---------------- */
  const SM = {
    init: F(`uniform sampler2D uPic;uniform float uSeed;void main(){vec2 c=gl_FragCoord.xy;vec2 b=vec2(h21(c+uSeed),h21(c.yx*1.37+uSeed+9.));float bl=9.;for(int i=0;i<4;i++){vec2 q=vec2(h21(c+float(i)*17.3+uSeed),h21(c*1.7+float(i)*31.7+uSeed));float d=luma(texture(uPic,q).rgb)+h21(q*91.)*.25;if(d<bl){bl=d;b=q;}}o=vec4(b,h21(c*2.3+4.)*6.28318,1.);}`),
    move: F(`uniform sampler2D uCell,uTrail,uPic;uniform vec2 uField;uniform float uSee,uTurn,uGo,uFood,uStep;
float smell(vec2 p){p=fract(p);return texture(uTrail,p).x*.9+(1.-luma(texture(uPic,p).rgb))*uFood;}
void main(){vec4 a=texelFetch(uCell,ivec2(gl_FragCoord.xy),0);vec2 px=1./uField;float t=a.z,s=.6;vec2 f=vec2(cos(t),sin(t)),L=vec2(cos(t+s),sin(t+s)),R=vec2(cos(t-s),sin(t-s));
  float c=smell(a.xy+f*uSee*px),l=smell(a.xy+L*uSee*px),r=smell(a.xy+R*uSee*px),n=h21(gl_FragCoord.xy+fract(uStep*.618)*431.);
  if(c>l&&c>r);else if(c<l&&c<r)t+=(n>.5?1.:-1.)*uTurn;else t+=(l>r?1.:-1.)*uTurn*(.6+.4*n);
  vec2 q=a.xy+vec2(cos(t),sin(t))*uGo*px;if(n<.0012)q=vec2(h21(q+uStep),h21(q.yx+uStep*1.7));o=vec4(fract(q),mod(t,6.2831853),1.);}`),
    dropV: `#version 300 es
precision highp float;uniform sampler2D uCell;uniform float uSize;void main(){ivec2 n=textureSize(uCell,0);vec2 p=texelFetch(uCell,ivec2(gl_VertexID%n.x,gl_VertexID/n.x),0).xy;gl_Position=vec4(p*2.-1.,0.,1.);gl_PointSize=uSize;}`,
    dropF: `#version 300 es
precision highp float;out vec4 o;uniform float uAdd;void main(){o=vec4(uAdd,0.,0.,1.);}`,
    fade: F(`uniform sampler2D uTrail;uniform float uFade;void main(){vec2 p=1./uRes;float s=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(uTrail,vUv+vec2(x,y)*p).x;o=vec4(min(mix(texture(uTrail,vUv).x,s/9.,.42)*uFade,6.));}`)};
  defineModule({id: 'slime', family: 'Alive', name: 'Slime Mould', description: 'Thousands of living cells find the dark parts of the picture and connect them with roads', tags: 'physarum growth network organic veins simulation',
    params: [h('food', 'Follow the picture', 0, 100, 78), h('reach', 'Reach', 2, 40, 13), h('trail', 'Memory', 0, 100, 60), r('wild', 'Restless', 5, 90, 32), r('under', 'Picture beneath', 0, 100, 0), pick('col', 'Colour', ['Two inks', 'From the picture', 'Bioluminescent']), ink('a', 'Cells', '#f4c531'), ink('b', 'Ground', '#15120d')],
    presets: [{name: 'Physarum', v: {food: 78, reach: 13, trail: 60, wild: 32, col: 0, a: '#f4c531', b: '#15120d'}}, {name: 'Veins', v: {food: 72, reach: 7, trail: 45, wild: 45, col: 0, a: '#a51d2d', b: '#f3e9dc'}}, {name: 'Reef', v: {food: 50, reach: 20, trail: 75, wild: 25, col: 2}}, {name: 'Portrait', v: {food: 90, reach: 9, trail: 52, wild: 30, col: 1}}],
    frag: SS + `uniform sampler2D u_tr;
vec4 fx(vec2 uv){vec2 p=1.4/vec2(textureSize(u_tr,0));float t=texture(u_tr,uv).x,x=texture(u_tr,uv+vec2(p.x,0.)).x-texture(u_tr,uv-vec2(p.x,0.)).x,y=texture(u_tr,uv+vec2(0.,p.y)).x-texture(u_tr,uv-vec2(0.,p.y)).x;float k=1.-exp(-t*1.35);vec3 s=texture(uSrc,uv).rgb,g=mix(u_b,s,u_under/100.*.85),c;
  float li=clamp(.72+(-x*.5+y*.6)*.9,.25,1.35);
  if(u_col<.5)c=mix(g,u_a*mix(1.,li,.65),k);else if(u_col<1.5)c=mix(mix(vec3(.02),s*.25,u_under/100.),s*1.25*li+.03,k);else c=mix(mix(vec3(.004,.012,.03),s*.3,u_under/100.),mix(vec3(.02,.35,.5),mix(vec3(.2,1.,.75),vec3(1.,.98,.85),smoothstep(.75,1.,k)),k),smoothstep(0.,.8,k));
  return vec4(c,1.);}`,
    bind(pr, V, ctx) {
      const g = G(), s = state('slime', ctx, () => { const [w, q] = small(ctx, 620, 380), n = ST.lite ? 176 : 320, fine = {hdr: true, filter: g.NEAREST}, cell = () => { const t = mkRT(n, n, fine); if (GPU.HDR) { g.bindTexture(g.TEXTURE_2D, t.tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, n, n, 0, g.RGBA, g.FLOAT, null); g.bindFramebuffer(g.FRAMEBUFFER, t.fbo); if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, n, n, 0, g.RGBA, g.HALF_FLOAT, null); } return t; }; return {n, cell: cell(), cell2: cell(), tr: mkRT(w, q, {hdr: true, wrap: g.REPEAT}), tr2: mkRT(w, q, {hdr: true, wrap: g.REPEAT}), k: 0}; }, freeAll);
      const seed = (ctx.layer?.seed || 0) % 97; if (s.first) { s.k = 0; pass(P('sin', SM.init), s.cell, p => { samp(p, 'uPic', 0, ctx.inTex); p.f('uSeed', seed); }); for (const t of [s.tr, s.tr2]) { bindRT(t); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); } }
      const steps = s.first ? 80 : s.dt > .024 ? 2 : s.dt > 0 ? 1 : 0; for (let i = 0; i < steps; i++) { s.k++;
        pass(P('smo', SM.move), s.cell2, p => { samp(p, 'uCell', 0, s.cell.tex); samp(p, 'uTrail', 1, s.tr.tex); samp(p, 'uPic', 2, ctx.inTex); p.v2('uField', s.tr.w, s.tr.h); p.f('uSee', V.reach); p.f('uTurn', V.wild / 100 * 1.3); p.f('uGo', 1.15); p.f('uFood', Math.pow(V.food / 100, 2) * 5); p.f('uStep', s.k + seed); }); swap(s, 'cell');
        const d = P('sdr', SM.dropF, SM.dropV); bindRT(s.tr); d.use(); samp(d, 'uCell', 0, s.cell.tex); d.f('uSize', 1); d.f('uAdd', .2 * Math.min(4, s.tr.w * s.tr.h / (s.n * s.n) / 3.2)); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.drawArrays(g.POINTS, 0, s.n * s.n); g.disable(g.BLEND);
        pass(P('sfa', SM.fade), s.tr2, p => { samp(p, 'uTrail', 0, s.tr.tex); p.f('uFade', .78 + V.trail / 100 * .19); }); swap(s, 'tr'); }
      back(pr, ctx); samp(pr, 'u_tr', 2, s.tr.tex);
    }});

  /* ---------------- 3. Time Map: every pixel shows its own moment. The last second or two is kept as a stack of frames, and a map picks the depth ---------------- */
  defineModule({id: 'timemap', family: 'Alive', name: 'Time Map', description: 'Every part of the picture is a different moment. Move in front of the camera, or use a video', tags: 'slit scan time displacement warp video camera delay',
    params: [h('len', 'How far back', 2, 100, 70), pick('map', 'Moment set by', ['Height', 'Width', 'From the middle', 'Brightness', 'Slow clouds', 'Bands', 'Mosaic']), h('bend', 'Curve', 0, 100, 50), r('rgb', 'Split colours in time', 0, 100, 0, {hero: true}), {k: 'flip', t: 'b', label: 'Other way round', def: false, sec: 'Look'}],
    presets: [{name: 'Melt down', v: {len: 70, map: 0, bend: 50, rgb: 0}}, {name: 'Ripple', v: {len: 60, map: 2, bend: 45, rgb: 0}}, {name: 'Chrono RGB', v: {len: 35, map: 3, bend: 50, rgb: 80}}, {name: 'Clouds', v: {len: 90, map: 4, bend: 50, rgb: 0}}, {name: 'Shutters', v: {len: 80, map: 5, bend: 50, rgb: 0}}],
    frag: SS + `uniform mediump sampler2DArray u_st;uniform float u_n,u_head,u_got;
vec3 at(vec2 uv,float d){float f=clamp(d,0.,1.)*max(0.,min(u_n-1.,u_got-1.)),a=floor(f),k=f-a;vec3 A=texture(u_st,vec3(uv,mod(u_head-a+u_n*2.,u_n))).rgb,B=texture(u_st,vec3(uv,mod(u_head-min(a+1.,u_got-1.)+u_n*2.,u_n))).rgb;vec3 c=mix(A,B,k);return mix(texture(uSrc,uv).rgb,c,smoothstep(0.,.6,f));}
vec4 fx(vec2 uv){float a=uRes.x/uRes.y,m=1.-uv.y;if(u_map>.5)m=uv.x;if(u_map>1.5)m=length((uv-.5)*vec2(a,1.))/length(vec2(a,1.)*.5);if(u_map>2.5)m=1.-luma(texture(uSrc,uv).rgb);if(u_map>3.5)m=smoothstep(.2,.8,fbm(uv*vec2(a,1.)*2.6+uTime*.05));if(u_map>4.5)m=floor((1.-uv.y)*12.)/11.;if(u_map>5.5)m=h21(floor(uv*vec2(a,1.)*14.)+3.);
  if(u_flip>.5)m=1.-m;m=pow(clamp(m,0.,1.),exp2((u_bend-50.)/25.))*u_len/100.;float s=u_rgb/100.*.35;return vec4(at(uv,m).r,at(uv,m+s).g,at(uv,m+s*2.).b,1.);}`,
    bind(pr, V, ctx) {
      const g = G(), s = state('time', ctx, () => { const [w, q] = small(ctx, 540, 300), n = ST.lite ? 28 : 60, t = g.createTexture(); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.texStorage3D(g.TEXTURE_2D_ARRAY, 1, g.RGBA8, w, q, n); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D_ARRAY, a, b); return {w, q, n, arr: t, fbo: g.createFramebuffer(), head: 0, got: 0, acc: 0}; }, s => { G().deleteTexture(s.arr); G().deleteFramebuffer(s.fbo); });
      if (s.first) { s.got = 0; s.head = 0; s.acc = 1; } s.acc += s.dt * 30; if (s.acc >= 1 || !s.got) { s.acc = Math.min(1, s.acc % 1); s.head = (s.head + 1) % s.n; s.got = Math.min(s.n, s.got + 1); const p = P('tco', F('uniform sampler2D uPic;void main(){o=vec4(texture(uPic,vUv).rgb,1.);}')); g.bindFramebuffer(g.FRAMEBUFFER, s.fbo); g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, s.arr, 0, s.head); g.viewport(0, 0, s.w, s.q); p.use(); samp(p, 'uPic', 0, ctx.inTex); draw(); }
      back(pr, ctx); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, null); g.bindTexture(g.TEXTURE_2D_ARRAY, s.arr); pr.i('u_st', 2); pr.f('u_n', s.n); pr.f('u_head', s.head); pr.f('u_got', s.got);
    }, after() { const g = G(); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D_ARRAY, null); }});

  /* ---------------- 4. Point Cloud: the picture as a cloud of points with depth, seen by a drifting camera. No state: the same moment always looks the same ---------------- */
  const CV = `#version 300 es
precision highp float;precision highp int;uniform sampler2D uPic;uniform vec2 uGrid,uRes;uniform float uDeep,uTurn,uTilt,uZoom,uSize,uLoose,uTime,uBeat;out vec4 vC;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float L(vec2 u){return dot(texture(uPic,u).rgb,vec3(.299,.587,.114));}
void main(){int w=int(uGrid.x);vec2 c=vec2(gl_VertexID%w,gl_VertexID/w),u=(c+.5)/uGrid,p=1./uGrid;vec3 k=texture(uPic,u).rgb;float l=(L(u)*2.+L(u+p*2.5)+L(u-p*2.5)+L(u+vec2(p.x,-p.y)*2.5)+L(u+vec2(-p.x,p.y)*2.5))/6.,a=uRes.x/uRes.y,r=h(c+7.);
  vec3 q=vec3((u-.5)*vec2(a,1.),(l-.45)*uDeep);float e=smoothstep(1.-uLoose,1.,n(u*5.+uTime*.12)+(r-.5)*.35);vec2 s=u*4.;float t=uTime*.25;
  q+=vec3(n(s+vec2(0.,t))-.5,n(s+vec2(9.,-t))-.3,n(s+vec2(t,17.))-.5)*vec3(1.3,1.,1.6)*e*uLoose*(.4+r);q.z+=sin(uTime*2.+u.y*30.)*.004;
  float cy=cos(uTurn),sy=sin(uTurn),cx=cos(uTilt),sx=sin(uTilt);q.xz=mat2(cy,-sy,sy,cy)*q.xz;q.yz=mat2(cx,-sx,sx,cx)*q.yz;float z=1.75-q.z;
  gl_Position=vec4(q.x/a*2.*1.75*uZoom,q.y*2.*1.75*uZoom,(z-1.)*.5*z*.4,z);gl_PointSize=max(1.,uSize*uRes.y/uGrid.y*1.75/z*(1.-e*.45)*(.7+.6*l));vC=vec4(k*(.55+.75*smoothstep(-.4,.5,q.z)),1.-e*.5);if(z<.1)gl_Position=vec4(9.,9.,9.,1.);}`;
  const CF = `#version 300 es
precision highp float;in vec4 vC;out vec4 o;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);if(r>.25)discard;o=vec4(vC.rgb*(1.12-r*1.3),1.);}`;
  defineModule({id: 'pointcloud', family: 'Alive', name: 'Point Cloud', description: 'The picture as a cloud of points with real depth, seen by a camera that drifts around it', tags: 'point cloud 3d particles depth lidar',
    params: [h('deep', 'Depth', 0, 100, 45), h('turn', 'Look around', -100, 100, 25), h('loose', 'Let go', 0, 100, 18), r('dots', 'Dots', 20, 100, 62), r('size', 'Dot size', 40, 200, 95), r('drift', 'Drift', 0, 100, 45), r('zoom', 'Distance', 60, 160, 100), r('glow', 'Glow', 0, 100, 40), ink('bg', 'Space', '#050608')],
    presets: [{name: 'Lidar', v: {deep: 45, turn: 25, loose: 18, dots: 62, size: 95, drift: 45, glow: 40, bg: '#050608'}}, {name: 'Beads', v: {deep: 30, turn: 0, loose: 0, dots: 34, size: 150, drift: 25, glow: 0, bg: '#efece6'}}, {name: 'Dissolve', v: {deep: 60, turn: -20, loose: 70, dots: 80, size: 80, drift: 60, glow: 65, bg: '#020204'}}],
    frag: SS + `uniform sampler2D u_pts;vec4 fx(vec2 uv){vec3 c=texture(u_pts,uv).rgb,b=vec3(0.);float w=0.;for(int i=1;i<18;i++){float a=float(i)*2.39996,r=sqrt(float(i))*3.4*S;float k=1./(1.+float(i)*.14);vec3 q=texture(u_pts,uv+vec2(cos(a),sin(a))*r/uRes).rgb;b+=max(q-u_bg,0.)*k;w+=k;}return vec4(c+b/w*u_glow/100.*1.5,1.);}`,
    bind(pr, V, ctx) {
      const g = G(), s = state('holo', ctx, () => { const out = mkRT(ctx.W, ctx.H), d = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, d); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, ctx.W, ctx.H); g.bindFramebuffer(g.FRAMEBUFFER, out.fbo); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d); return {out, d}; }, s => { freeRT(s.out); G().deleteRenderbuffer(s.d); });
      const rows = Math.max(24, Math.round(Math.min(ctx.H, (ST.lite ? 230 : 460)) * V.dots / 100)), cols = Math.round(rows * ctx.W / ctx.H), dr = V.drift / 100, bg = /^#(..)(..)(..)$/.exec(V.bg || '#050608')?.slice(1).map(x => parseInt(x, 16) / 255) || [0, 0, 0];
      const p = P('hol', CF, CV); bindRT(s.out); g.clearColor(...bg, 1); g.clearDepth(1); g.depthMask(true); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); p.use(); samp(p, 'uPic', 0, ctx.inTex); p.v2('uGrid', cols, rows); p.v2('uRes', ctx.W, ctx.H); p.f('uTime', ctx.t); p.f('uDeep', V.deep / 100 * 1.1); p.f('uTurn', V.turn / 100 * 1.1 + Math.sin(ctx.t * .5) * .34 * dr); p.f('uTilt', Math.sin(ctx.t * .37 + 1) * .14 * dr); p.f('uZoom', V.zoom / 100); p.f('uSize', V.size / 100); p.f('uLoose', V.loose / 100); g.drawArrays(g.POINTS, 0, cols * rows); g.disable(g.DEPTH_TEST);
      back(pr, ctx); samp(pr, 'u_pts', 2, s.out.tex);
    }});

  /* ---------------- 5. Relight: a height map is read from the picture at three scales, then lit by two lamps you can move. Shadows are traced through it ---------------- */
  const HB = F(`uniform sampler2D uPic;uniform vec2 uDir;void main(){vec4 a=vec4(0.);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/14.);a+=texture(uPic,vUv+uDir*float(i))*k;w+=k;}o=a/w;}`);
  defineModule({id: 'relight', family: 'Alive', name: 'Relight', description: 'Move a lamp around a photo. It finds the shape, lights it and casts real shadows', tags: 'lighting lamp studio normals portrait rim neon',
    params: [h('lx', 'Lamp left or right', 0, 100, 22), h('ly', 'Lamp up or down', 0, 100, 78), h('pow', 'Lamp', 0, 200, 110), r('hi', 'Lamp height', 5, 100, 34), r('amb', 'Room light', 0, 100, 22), r('form', 'Shape', 0, 100, 55), r('shad', 'Cast shadows', 0, 100, 65), r('gloss', 'Shine', 0, 100, 30), r('rim', 'Second lamp', 0, 200, 70), ink('key', 'Lamp colour', '#ffdcae'), ink('rc', 'Second colour', '#4a6bff')],
    presets: [{name: 'Golden hour', v: {lx: 10, ly: 55, pow: 130, hi: 22, amb: 32, form: 55, shad: 70, gloss: 20, rim: 35, key: '#ffb765', rc: '#6a7dff'}}, {name: 'Neon alley', v: {lx: 12, ly: 70, pow: 140, hi: 30, amb: 14, form: 70, shad: 60, gloss: 70, rim: 170, key: '#ff2f8b', rc: '#19d3ff'}}, {name: 'Rembrandt', v: {lx: 24, ly: 86, pow: 125, hi: 30, amb: 10, form: 60, shad: 85, gloss: 25, rim: 0, key: '#ffe2bd', rc: '#334455'}}, {name: 'Torch from below', v: {lx: 50, ly: 4, pow: 150, hi: 20, amb: 8, form: 65, shad: 80, gloss: 40, rim: 25, key: '#fff1cf', rc: '#27406b'}}],
    frag: SS + `uniform sampler2D u_b1,u_b2;
float low(vec2 p){return luma(texture(u_b2,p).rgb)*.66+luma(texture(u_b1,p).rgb)*.34;}
float hgt(vec2 p){return luma(texture(u_b2,p).rgb)*.62+luma(texture(u_b1,p).rgb)*.3+luma(texture(uSrc,p).rgb)*.08;}
vec4 fx(vec2 uv){float a=uRes.x/uRes.y;vec3 c=texture(uSrc,uv).rgb;vec2 e=vec2(2.2*S)/uRes;float sh=u_form/100.*1.15,h0=hgt(uv);
  vec3 n=normalize(vec3(-(hgt(uv+vec2(e.x,0.))-hgt(uv-vec2(e.x,0.)))/(2.*e.x*a)*sh*.3,-(hgt(uv+vec2(0.,e.y))-hgt(uv-vec2(0.,e.y)))/(2.*e.y)*sh*.3,1.));
  vec2 P=(uv-.5)*vec2(a,1.);vec3 L=vec3((vec2(u_lx,u_ly)/100.-.5)*vec2(a,1.)*1.25-P,u_hi/100.*.9);float d=length(L);vec3 l=L/d;float at=1./(.35+d*d*1.5);
  float s=1.;vec2 step2=l.xy/vec2(a,1.)*.014;float hz=h0*sh*.34,rise=l.z*.014;vec2 q=uv+step2*(.4+h21(uv*uRes)*.8);for(int i=1;i<20;i++){q+=step2;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;float g=low(q)*sh*.34-hz-rise*float(i);s=min(s,1.-clamp(g*26.,0.,1.));}
  s=mix(1.,s,u_shad/100.);vec3 v=vec3(0.,0.,1.),R=reflect(-l,n);float dif=max(dot(n,l),0.),sp=pow(max(dot(R,v),0.),24.)*u_gloss/100.;
  vec3 L2=normalize(vec3((vec2(1.-u_lx/100.,.72)-.5)*vec2(a,1.)*2.2-P,.16));float ri=pow(1.-max(n.z,0.),1.2)*max(dot(n,L2),0.)*2.6+pow(max(dot(n,L2),0.),3.)*.35;
  vec3 alb=pow(c,vec3(2.2));alb/=mix(1.,.45+luma(texture(u_b2,uv).rgb)*1.1,.45);vec3 k=pow(u_key,vec3(2.2)),r2=pow(u_rc,vec3(2.2));
  vec3 o3=alb*(u_amb/100.*.9+k*dif*at*s*u_pow/100.*1.55)+k*sp*at*s*u_pow/100.*.6*(.3+luma(c))+(alb*.8+.05)*r2*ri*u_rim/100.*1.3;o3=o3*(1.+o3*.12)/(1.+o3*.55)*1.25;return vec4(pow(max(o3,0.),vec3(1./2.2)),1.);}`,
    bind(pr, V, ctx) {
      const s = state('relight', ctx, () => { const q = (n) => { const k = Math.min(1, n / Math.min(ctx.W, ctx.H)), o = [Math.max(8, ctx.W * k), Math.max(8, ctx.H * k)]; return o; }; return {a: mkRT(...q(400)), a2: mkRT(...q(400)), b: mkRT(...q(140)), b2: mkRT(...q(140))}; }, freeAll), p = P('hbl', HB), blur = (src, x, y) => { pass(p, x, q => { samp(q, 'uPic', 0, src); q.v2('uDir', 1 / x.w, 0); }); pass(p, y, q => { samp(q, 'uPic', 0, x.tex); q.v2('uDir', 0, 1 / x.h); }); };
      blur(ctx.inTex, s.a2, s.a); blur(s.a.tex, s.b2, s.b); back(pr, ctx); samp(pr, 'u_b1', 2, s.a.tex); samp(pr, 'u_b2', 3, s.b.tex);
    }});
  return {states, reset() { for (const s of states.values()) s.free?.(s); states.clear(); for (const k of Object.keys(progs)) delete progs[k]; }};
}
