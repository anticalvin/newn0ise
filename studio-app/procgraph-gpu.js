'use strict';
/* Studio procedural graph on the GPU (WebGL2).
   The runtime (procgraph.js) stays the source of truth: every node keeps its CPU `run`, and this file adds a fragment shader
   for the image operators that benefit. Results stay on the GPU as textures from node to node; a node without a shader reads
   its inputs back to CPU pixels, runs as before, and its result is uploaded again when a GPU node needs it. So any graph runs,
   and the more of it has shaders, the less it copies.
   - Pixel (x,y) with y from the top is framebuffer row y, the same order as the CPU arrays, so uploads and reads need no flip;
     only `present` flips, when it draws to the visible canvas.
   - Textures hold straight (not premultiplied) 8-bit RGBA, like the CPU arrays. Blur's intermediate passes use half floats
     when the device can render to them, so it does not quantise between passes (the CPU keeps floats there too).
   - Shaders mirror the CPU maths line for line (including the integer noise hash), so a GPU frame matches a CPU frame to within
     rounding. The browser check `StudioProcGPU.parity()` compares both on every shader node.
   - Per-channel tone nodes (Curves, Levels, Posterize) run on the GPU through a 256-entry table measured from their CPU code. */
const StudioProcGPU = (() => {
  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uSize; uniform float uT; uniform float uSeed;
out vec4 o;
const float PI = 3.141592653589793;
vec2 px() { return gl_FragCoord.xy-.5; }
float fade(float t) { return t*t*(3.-2.*t); }
float luma(vec3 c) { return .299*c.r+.587*c.g+.114*c.b; }
vec4 at(sampler2D s,vec2 p) { ivec2 z = textureSize(s,0); return texelFetch(s,clamp(ivec2(p),ivec2(0),z-1),0); }
float hash(int x,int y,int z,int s) { uint h = uint(x)*374761393u^uint(y)*668265263u^uint(z)*2147483647u^uint(s)*1013904223u; h = (h^(h>>13u))*1274126177u; return float(h^(h>>16u))/4294967296.; }
float vnoise(vec3 q,int s) {
  vec3 i = floor(q),f = q-i; f = f*f*(3.-2.*f); ivec3 b = ivec3(i);
  float a000 = hash(b.x,b.y,b.z,s),a100 = hash(b.x+1,b.y,b.z,s),a010 = hash(b.x,b.y+1,b.z,s),a110 = hash(b.x+1,b.y+1,b.z,s);
  float a001 = hash(b.x,b.y,b.z+1,s),a101 = hash(b.x+1,b.y,b.z+1,s),a011 = hash(b.x,b.y+1,b.z+1,s),a111 = hash(b.x+1,b.y+1,b.z+1,s);
  return mix(mix(mix(a000,a100,f.x),mix(a010,a110,f.x),f.y),mix(mix(a001,a101,f.x),mix(a011,a111,f.x),f.y),f.z);
}
vec3 blendMode(int m,vec3 a,vec3 b) {
  if (m == 1) return min(vec3(1),a+b); if (m == 2) return a*b; if (m == 3) return 1.-(1.-a)*(1.-b); if (m == 4) return abs(a-b);
  if (m == 5) return vec3(a.r < .5 ? 2.*a.r*b.r : 1.-2.*(1.-a.r)*(1.-b.r),a.g < .5 ? 2.*a.g*b.g : 1.-2.*(1.-a.g)*(1.-b.g),a.b < .5 ? 2.*a.b*b.b : 1.-2.*(1.-a.b)*(1.-b.b));
  if (m == 6) return mix(a,b,.5); return b;
}
`;
  /* fragment bodies; u_<param> uniforms are filled from the node's effective parameters (numbers and booleans as floats,
     choices as their index, colours as vec3 0..1) */
  const FRAG = {
    noise: `uniform float u_scale,u_octaves,u_speed,u_seed,u_contrast;
void main() { vec2 P = px(); float sc = u_scale/max(uSize.x,uSize.y),z = uT*u_speed,v = 0.,a = .5,f = 1.,s = 0.; int oct = int(floor(u_octaves+.5));
  for (int k = 0; k < 8; k++) { if (k >= oct) break; v += a*vnoise(vec3(P.x*sc*f,P.y*sc*f,z*f),int(u_seed+uSeed)+k*17); s += a; a *= .5; f *= 2.; }
  v = clamp((v/s-.5)*u_contrast+.5,0.,1.); o = vec4(vec3(v),1); }`,
    pattern: `uniform float u_kind,u_scale,u_angle,u_soft,u_speed;
void main() { vec2 P = px(),c = uSize/2.; float m = max(uSize.x,uSize.y),a = u_angle*PI/180.,ca = cos(a),sa = sin(a),ph = uT*u_speed,soft = max(.001,u_soft*.5);
  float u = ((P.x-c.x)*ca+(P.y-c.y)*sa)/m*u_scale+ph,v = (-(P.x-c.x)*sa+(P.y-c.y)*ca)/m*u_scale,t; int k = int(u_kind);
  if (k == 0) t = fade(clamp((abs(fract(u)-.5)*2.-.5)/soft*.5+.5,0.,1.));
  else if (k == 1) t = mod(floor(u)+floor(v),2.);
  else if (k == 2) t = max(abs(fract(u)-.5),abs(fract(v)-.5)) > .45-soft*.2 ? 1. : 0.;
  else if (k == 3) t = 1.-fade(clamp((length(vec2(fract(u)-.5,fract(v)-.5))-.3)/soft+.5,0.,1.));
  else if (k == 4) { float r = length(P-c)/m*u_scale+ph; t = fade(clamp((abs(fract(r)-.5)*2.-.5)/soft*.5+.5,0.,1.)); }
  else t = clamp(u/u_scale+.5,0.,1.);
  o = vec4(vec3(t),1); }`,
    shape: `uniform float u_kind,u_sides,u_x,u_y,u_size,u_aspect,u_rot,u_soft,u_transparent; uniform vec3 u_fill,u_bg;
void main() { vec2 P = px(); float m = min(uSize.x,uSize.y),r = u_rot*PI/180.,cr = cos(r),sr = sin(r),soft = max(.002,u_soft*.2);
  float dx = (P.x-u_x*uSize.x)/m,dy = (P.y-u_y*uSize.y)/m,ux = (dx*cr+dy*sr)/(u_size*.5*u_aspect),uy = (-dx*sr+dy*cr)/(u_size*.5),d; int k = int(u_kind);
  if (k == 0) d = max(abs(ux),abs(uy))-1.; else if (k == 1) d = length(vec2(ux,uy))-1.;
  else { float n = k == 2 ? 3. : floor(u_sides+.5),ang = atan(uy,ux)+PI/2.,seg = PI*2./n; d = length(vec2(ux,uy))*cos(mod(ang,seg)-seg/2.)-cos(seg/2.); }
  float q = 1.-fade(clamp(d/soft*.5+.5,0.,1.)); o = vec4(mix(u_bg,u_fill,q),u_transparent > .5 ? q : 1.); }`,
    ramp: `uniform float u_kind,u_offset,u_repeat; uniform vec3 u_c1,u_c2;
void main() { vec2 P = px(); float u = P.x/max(1.,uSize.x-1.),v = P.y/max(1.,uSize.y-1.),rep = max(1.,floor(u_repeat)),t; int k = int(u_kind);
  t = k == 1 ? v : k == 2 ? length(vec2(u-.5,(v-.5)*uSize.y/uSize.x))*2. : k == 3 ? atan(v-.5,u-.5)/(PI*2.)+.5 : u;
  t = t*rep+u_offset; t = rep > 1. || k == 3 ? fract(t) : clamp(t,0.,1.); o = vec4(mix(u_c1,u_c2,t),1); }`,
    constant: `uniform vec3 u_color; uniform float u_alpha; void main() { o = vec4(u_color,u_alpha); }`,
    transform: `uniform sampler2D input_; uniform float u_x,u_y,u_scale,u_rot,u_edge;
void main() { vec2 P = px(); float w = uSize.x,h = uSize.y,r = -u_rot*PI/180.,cr = cos(r),sr = sin(r),s = 1./u_scale;
  float dx = P.x-w/2.-u_x*w/2.,dy = P.y-h/2.-u_y*h/2.,sx = (dx*cr-dy*sr)*s+w/2.,sy = (dx*sr+dy*cr)*s+h/2.; int e = int(u_edge);
  if (e == 1) { sx = mod(sx,w); sy = mod(sy,h); } else if (e == 2) { float mx = mod(sx,2.*w),my = mod(sy,2.*h); sx = mx > w ? 2.*w-mx : mx; sy = my > h ? 2.*h-my : my; }
  if (sx < 0. || sy < 0. || sx > w-1. || sy > h-1.) { o = vec4(0); return; }
  o = texture(input_,(vec2(sx,sy)+.5)/uSize); }`,
    color: `uniform sampler2D input_; uniform float u_bright,u_contrast,u_sat,u_hue,u_invert;
void main() { vec4 s = at(input_,px()); vec3 c = s.rgb; float hr = u_hue*PI/180.,ch = cos(hr),sh = sin(hr);
  if (u_hue != 0.) c = vec3(c.r*(.299+.701*ch+.168*sh)+c.g*(.587-.587*ch+.330*sh)+c.b*(.114-.114*ch-.497*sh),c.r*(.299-.299*ch-.328*sh)+c.g*(.587+.413*ch+.035*sh)+c.b*(.114-.114*ch+.292*sh),c.r*(.299-.3*ch+1.25*sh)+c.g*(.587-.588*ch-1.05*sh)+c.b*(.114+.886*ch-.203*sh));
  float l = luma(c); c = l+(c-l)*u_sat; c = (c-.5)*u_contrast+.5+u_bright; if (u_invert > .5) c = 1.-c; o = vec4(c,s.a); }`,
    box: `uniform sampler2D input_; uniform vec2 uDir; uniform float uR;
void main() { vec2 P = px(); vec4 s = vec4(0); int r = int(uR); for (int i = -r; i <= r; i++) s += at(input_,P+uDir*float(i)); o = s/float(2*r+1); }`,
    threshold: `uniform sampler2D input_; uniform float u_level,u_soft,u_invert; uniform vec3 u_light,u_dark;
void main() { vec4 s = at(input_,px()); float t = fade(clamp((luma(s.rgb)-u_level)/max(.001,u_soft)*.5+.5,0.,1.)); if (u_invert > .5) t = 1.-t; o = vec4(mix(u_dark,u_light,t),s.a); }`,
    blend: `uniform sampler2D a,b; uniform float u_mode,u_amount;
void main() { vec4 A = at(a,px()),B = at(b,px()); o = vec4(mix(A.rgb,blendMode(int(u_mode),A.rgb,B.rgb),B.a*u_amount),max(A.a,B.a)); }`,
    composite: `uniform sampler2D base,top,mask; uniform float u_mode,u_amount,uHasA,uHasM;
void main() { vec2 P = px(); vec4 A = uHasA > .5 ? at(base,P) : vec4(0),B = at(top,P); float as = B.a*u_amount*(uHasM > .5 ? at(mask,P).r : 1.),ab = A.a,ar = as+ab*(1.-as);
  if (ar <= 0.) { o = vec4(0); return; } int m = int(u_mode); vec3 v = m == 6 ? B.rgb : blendMode(m,A.rgb,B.rgb);
  o = vec4(((1.-as)*ab*A.rgb+as*((1.-ab)*B.rgb+ab*v))/ar,ar); }`,
    feedback: `uniform sampler2D cur,prev; uniform float u_decay,u_zoom,u_shift,u_mix,uHasC,uHasP;
void main() { vec2 P = px(); float w = uSize.x,h = uSize.y; vec3 pr = vec3(0);
  if (uHasP > .5) { float sx = (P.x-w/2.)/u_zoom+w/2.-u_shift*w,sy = (P.y-h/2.)/u_zoom+h/2.; if (sx >= 0. && sy >= 0. && sx <= w-1. && sy <= h-1.) pr = at(prev,floor(vec2(sx,sy))).rgb*u_decay; }
  vec3 c = uHasC > .5 ? at(cur,P).rgb : vec3(0); o = vec4(max(pr,c*u_mix+pr*(1.-u_mix)),1); }`,
    edge: `uniform sampler2D input_; uniform float u_strength,u_invert,u_color;
float L(vec2 p) { return luma(at(input_,p).rgb); }
void main() { vec2 P = px(); float gx = L(P+vec2(1,-1))+2.*L(P+vec2(1,0))+L(P+vec2(1,1))-L(P+vec2(-1,-1))-2.*L(P+vec2(-1,0))-L(P+vec2(-1,1));
  float gy = L(P+vec2(-1,1))+2.*L(P+vec2(0,1))+L(P+vec2(1,1))-L(P+vec2(-1,-1))-2.*L(P+vec2(0,-1))-L(P+vec2(1,-1));
  float e = clamp(length(vec2(gx,gy))*u_strength,0.,1.); if (u_invert > .5) e = 1.-e; o = vec4(u_color > .5 ? at(input_,P).rgb*e : vec3(e),1); }`,
    displace: `uniform sampler2D input_,map; uniform float u_amount,u_angle,u_mode;
void main() { vec2 P = px(); vec4 M = at(map,P); float amt = u_amount*min(uSize.x,uSize.y)*.5,a = u_angle*PI/180.; vec2 d;
  if (u_mode > .5) { float l = luma(M.rgb)-.5; d = vec2(cos(a),sin(a))*l; } else d = M.rg-.5;
  o = at(input_,clamp(floor(P+d*amt+.5),vec2(0),uSize-1.)); }`,
    mirror: `uniform sampler2D input_; uniform float u_mode,u_segments,u_spin;
void main() { vec2 P = px(),S = P; float w = uSize.x,h = uSize.y; int m = int(u_mode);
  if ((m == 0 || m == 2) && P.x >= w/2.) S.x = w-1.-P.x;
  if ((m == 1 || m == 2) && P.y >= h/2.) S.y = h-1.-P.y;
  if (m == 3 || m == 4) { float k = m == 3 ? 2. : 3.; S = mod(P*k,uSize); }
  if (m == 5) { vec2 c = P-uSize/2.; float r = length(c),seg = PI*2./max(2.,floor(u_segments)),an = mod(atan(c.y,c.x)+u_spin*PI*2.,seg); if (an > seg/2.) an = seg-an;
    S = clamp(floor(uSize/2.+vec2(cos(an),sin(an))*r+.5),vec2(0),uSize-1.); }
  o = at(input_,S); }`,
    invert: `uniform sampler2D input_; uniform float u_amount; void main() { vec4 s = at(input_,px()); o = vec4(mix(s.rgb,1.-s.rgb,u_amount),s.a); }`,
    mixab: `uniform sampler2D a,b; uniform float uMix; void main() { o = mix(at(a,px()),at(b,px()),uMix); }`,
    lut: `uniform sampler2D input_,tab; void main() { vec4 s = at(input_,px()); ivec3 i = ivec3(floor(s.rgb*255.+.5)); o = vec4(texelFetch(tab,ivec2(i.r,0),0).r,texelFetch(tab,ivec2(i.g,0),0).g,texelFetch(tab,ivec2(i.b,0),0).b,s.a); }`,
    copy: `uniform sampler2D input_; void main() { o = at(input_,px()); }`,
    present: `uniform sampler2D input_; void main() { vec2 P = px(); vec4 s = at(input_,vec2(P.x,uSize.y-1.-P.y)); o = vec4(s.rgb*s.a,s.a); }`
  };
  const TONE = new Set(['curves','levels','posterize']);
  /* which node types run here (others run on the CPU and are uploaded when a GPU node reads them) */
  const TYPES = new Set(['noise','pattern','shape','ramp','constant','transform','color','blur','threshold','blend','composite','feedback','edge','displace','mirror','invert','switch',...TONE]);

  function create(canvas) {
    let gl;
    try { canvas = canvas || document.createElement('canvas'); gl = canvas.getContext('webgl2',{premultipliedAlpha:true,alpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false}); } catch { gl = null; }
    if (!gl) return null;
    const halfOK = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    const MAX = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const vs = '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p,0,1); }';
    const progs = new Map(), fbo = gl.createFramebuffer(), vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    let lost = false; canvas.addEventListener?.('webglcontextlost',e => { e.preventDefault(); lost = true; });
    function prog(name) {
      let p = progs.get(name); if (p) return p;
      const sh = (type,src) => { const s = gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error('GPU shader '+name+': '+gl.getShaderInfoLog(s)); return s; };
      const pr = gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,HEAD+FRAG[name])); gl.bindAttribLocation(pr,0,'p'); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw Error('GPU program '+name+': '+gl.getProgramInfoLog(pr));
      p = {pr,loc:new Map()}; progs.set(name,p); return p;
    }
    const loc = (p,n) => { if (!p.loc.has(n)) p.loc.set(n,gl.getUniformLocation(p.pr,n)); return p.loc.get(n); };
    /* a texture slot owned by a runtime (store) under a key; reallocated when the size or format changes */
    function slot(store,key,w,h,half = false) {
      let s = store.get(key); const fmt = half && halfOK ? 'h' : 'b';
      if (s && s.w === w && s.h === h && s.fmt === fmt) return s;
      if (s) gl.deleteTexture(s.tex);
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      if (fmt === 'h') gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null); else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      s = {tex,w,h,fmt,key}; store.set(key,s); return s;
    }
    const blank = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4)); return {tex:t,w:1,h:1}; })();
    /* draw one full-screen pass of shader `name` into slot `dst` (or the visible canvas when dst is null) */
    function pass(name,dst,W,H,tex,uni = {},t = 0,seed = 0) {
      const p = prog(name); gl.useProgram(p.pr);
      if (dst) { gl.bindFramebuffer(gl.FRAMEBUFFER,fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,dst.tex,0); }
      else gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,W,H); gl.disable(gl.BLEND);
      gl.uniform2f(loc(p,'uSize'),W,H); gl.uniform1f(loc(p,'uT'),t); gl.uniform1f(loc(p,'uSeed'),seed);
      let unit = 0;
      for (const [n,s] of Object.entries(tex)) { const l = loc(p,n === 'input' ? 'input_' : n); if (!l) continue; gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,(s || blank).tex); gl.uniform1i(l,unit++); }
      for (const [n,v] of Object.entries(uni)) { const l = loc(p,n); if (!l) continue; if (Array.isArray(v)) v.length === 2 ? gl.uniform2fv(l,v) : gl.uniform3fv(l,v); else gl.uniform1f(l,+v || 0); }
      gl.drawArrays(gl.TRIANGLES,0,3);
      return dst;
    }
    function upload(store,key,data,w,h,kind = 'image') {
      const s = slot(store,key,w,h); gl.bindTexture(gl.TEXTURE_2D,s.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      if (kind === 'mask') { const rgba = new Uint8Array(w*h*4); for (let i = 0; i < w*h; i++) rgba[i*4] = rgba[i*4+3] = data[i]; gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba); }
      else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data instanceof Uint8Array ? data : new Uint8Array(data.buffer,data.byteOffset,data.byteLength));
      return s;
    }
    function read(s) {
      const out = new Uint8ClampedArray(s.w*s.h*4);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,s.tex,0);
      gl.pixelStorei(gl.PACK_ALIGNMENT,1); gl.readPixels(0,0,s.w,s.h,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(out.buffer));
      return out;
    }
    /* uniforms from a node's effective parameters */
    function uniforms(def,p) {
      const u = {};
      for (const d of def.params) { const v = p[d.k];
        if (d.t === 'num') u['u_'+d.k] = +v || 0; else if (d.t === 'bool') u['u_'+d.k] = v ? 1 : 0;
        else if (d.t === 'sel') u['u_'+d.k] = Math.max(0,d.opts.indexOf(v));
        else if (d.t === 'col') u['u_'+d.k] = StudioProc.hexRGB(v).map(x => x/255); }
      return u;
    }
    const lutCache = new Map();
    function toneTable(store,id,def,p) {
      const key = JSON.stringify([def.label,p]); let row = lutCache.get(key);
      if (!row) { const ramp = new Uint8ClampedArray(256*4); for (let i = 0; i < 256; i++) { ramp[i*4] = ramp[i*4+1] = ramp[i*4+2] = i; ramp[i*4+3] = 255; }
        row = def.run({p,t:0,w:256,h:1,img:{input:ramp},mask:{},state:{},seed:0}); lutCache.set(key,row); if (lutCache.size > 64) lutCache.delete(lutCache.keys().next().value); }
      const s = slot(store,'lut:'+id,256,1); gl.bindTexture(gl.TEXTURE_2D,s.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(row.buffer,row.byteOffset,256*4)); return s;
    }
    /* run node `type` on the GPU. ins: input name -> slot (or undefined); returns the slot holding the result, or a passed-through input slot */
    function run(store,id,type,def,p,ins,{W,H,t,seed}) {
      const dst = () => slot(store,'n:'+id,W,H), U = uniforms(def,p);
      if (type === 'blur') {
        const src = ins.input; if (!src) return pass('constant',dst(),W,H,{},{u_color:[0,0,0],u_alpha:0}); const r = Math.round(p.radius); if (r < 1) return src;
        const a = slot(store,'b1:'+id,W,H,true),b = slot(store,'b2:'+id,W,H,true);
        pass('box',a,W,H,{input:src},{uDir:[1,0],uR:r}); pass('box',b,W,H,{input:a},{uDir:[0,1],uR:r}); pass('box',a,W,H,{input:b},{uDir:[1,0],uR:r});
        return pass('box',dst(),W,H,{input:a},{uDir:[0,1],uR:r});
      }
      if (TONE.has(type)) { if (!ins.input) return pass('constant',dst(),W,H,{},{u_color:[0,0,0],u_alpha:0}); return pass('lut',dst(),W,H,{input:ins.input,tab:toneTable(store,id,def,p)}); }
      if (type === 'blend') { const A = ins.a,B = ins.b; if (!A && !B) return pass('constant',dst(),W,H,{},{u_color:[0,0,0],u_alpha:0}); if (!B) return A; if (!A) return B; return pass('blend',dst(),W,H,{a:A,b:B},U); }
      if (type === 'composite') { const A = ins.base,B = ins.top; if (!A && !B) return pass('constant',dst(),W,H,{},{u_color:[0,0,0],u_alpha:0}); if (!B) return A; return pass('composite',dst(),W,H,{base:A,top:B,mask:ins.mask},{...U,uHasA:A ? 1 : 0,uHasM:ins.mask ? 1 : 0}); }
      if (type === 'displace') { if (!ins.input) return pass('constant',dst(),W,H,{},{u_color:[0,0,0],u_alpha:0}); if (!ins.map || !p.amount) return ins.input; return pass('displace',dst(),W,H,{input:ins.input,map:ins.map},U); }
      if (type === 'switch') {
        const list = ['a','b','c','d'].map(k => ins[k]),avail = list.map((x,i) => x ? i : -1).filter(i => i >= 0); if (!avail.length) return pass('constant',dst(),W,H,{},{u_color:[0,0,0],u_alpha:0});
        const pick = v => list[Math.max(0,Math.min(3,Math.round(v)))] || list[avail[0]], ix = Math.max(0,Math.min(3,p.index));
        if (!p.fade) return pick(p.index); const i0 = Math.floor(ix); return pass('mixab',dst(),W,H,{a:pick(i0),b:pick(Math.min(3,i0+1))},{uMix:ix-i0});
      }
      if (type === 'feedback') {
        const prev = store.get('fbprev:'+id),cur = ins.input || store.get('fbcur:'+id),ok = s => s && s.w === W && s.h === H;
        return pass('feedback',dst(),W,H,{cur:ok(cur) ? cur : null,prev:ok(prev) ? prev : null},{...U,uHasC:ok(cur) ? 1 : 0,uHasP:ok(prev) ? 1 : 0});
      }
      const inputs = Object.keys(def.inputs); if (inputs.length && !ins[inputs[0]]) return pass('constant',dst(),W,H,{},{u_color:[0,0,0],u_alpha:0});
      return pass(type,dst(),W,H,ins,U,t,seed);
    }
    /* after a frame: feedback keeps its own output (and its input, for loops) in its slots */
    function keep(store,id,mine,src,W,H) {
      if (mine) pass('copy',slot(store,'fbprev:'+id,W,H),W,H,{input:mine});
      if (src) pass('copy',slot(store,'fbcur:'+id,W,H),W,H,{input:src});
    }
    /* draw a slot to `target` (a 2D canvas), flipped and premultiplied for display */
    function present(s,target) {
      if (canvas.width !== s.w) canvas.width = s.w; if (canvas.height !== s.h) canvas.height = s.h;
      pass('present',null,s.w,s.h,{input:s});
      if (target.width !== s.w) target.width = s.w; if (target.height !== s.h) target.height = s.h;
      const g = target.getContext('2d'); g.clearRect(0,0,s.w,s.h); g.drawImage(canvas,0,0);
    }
    function drop(store,keep) { for (const [k,s] of [...store]) if (!keep || !keep(k)) { gl.deleteTexture(s.tex); store.delete(k); } }
    return {gl,MAX,halfOK,get lost() { return lost || gl.isContextLost(); },can:(type,W,H) => TYPES.has(type) && W <= MAX && H <= MAX,run,upload,read,keep,present,drop,
      info:() => { const d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'WebGL2'; }};
  }
  let shared;
  /* one WebGL2 context for every graph layer in the page; null where WebGL2 is missing or the user turned it off */
  function get() {
    if (shared !== undefined && !(shared && shared.lost)) return shared;
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('n0ise.procgraph.cpu') === '1') return (shared = null); } catch { /* storage blocked */ }
    shared = typeof document === 'undefined' ? null : create(); return shared;
  }
  /* compare the GPU and CPU result of every shader node on a test input; returns rows {type, maxDiff, meanDiff} */
  function parity(W = 96,H = 64) {
    const gpu = get(); if (!gpu) return null; const rows = [];
    const src = (() => { const g = StudioProc.create(),n = StudioProc.createNode('noise',0,0,'src'); n.params.scale = 5; g.nodes.push(n); StudioProc.connect(g,'src','output','input'); return new StudioProc.Runtime(g).render(.7,W,H).image; })();
    for (const type of TYPES) {
      const g = StudioProc.create(),inp = StudioProc.createNode('image',0,0,'in'),n = StudioProc.createNode(type,200,0,'n'); g.nodes.push(inp,n);
      for (const k of Object.keys(StudioProc.NODES[type].inputs)) if (StudioProc.NODES[type].inputs[k] === 'image') StudioProc.connect(g,'in','n',k);
      StudioProc.connect(g,'n','output','input');
      if (type === 'blur') n.params.radius = 4; if (type === 'color') n.params.hue = 40; if (type === 'transform') { n.params.rot = 20; n.params.scale = 1.3; } if (type === 'feedback') n.params.mix = .7;
      const source = kind => kind === 'key' ? 'test' : src;
      const a = new StudioProc.Runtime(g,{source}),b = new StudioProc.Runtime(g,{source,gpu}); a.render(.5,W,H); b.render(.5,W,H);
      const A = a.render(1,W,H).image,B = b.render(1,W,H).image; if (!A || !B) { rows.push({type,maxDiff:-1,meanDiff:-1}); continue; }
      let mx = 0,sum = 0; for (let i = 0; i < A.length; i++) { const d = Math.abs(A[i]-B[i]); sum += d; if (d > mx) mx = d; }
      rows.push({type,maxDiff:mx,meanDiff:+(sum/A.length).toFixed(3)}); b.dispose();
    }
    return rows;
  }
  return {get,create,parity,TYPES};
})();
