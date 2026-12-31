/* Shader sketches: write GLSL in Lab's editor and it runs on the graphics chip. A shader is any code with paint() or mainImage() in it:
     vec3 paint(vec2 p)                          p is centred, 1 tall. Return a colour
     vec4 state(vec2 uv)  +  last(uv)            optional memory: runs before paint, reads what it returned last frame (full precision)
     // steps 12                                 run state() this many times a frame
     uniform float wobble; // 0 to 2, 0.6        becomes a slider
     void mainImage(out vec4 c, in vec2 px)      Shadertoy code works as it is (iTime, iResolution, iMouse, iFrame, iChannel0 = photo)
   Ready to use: time, frame, res, mouse (xy, and z = pressed), photo(uv), noise(), fbm(), turn(), hsb(), and Lab's sliders speed, density, scale, hue, sat, bright, trail.
   prepare() turns it into an ordinary p5 sketch around one WebGL2 canvas, so recording, PNG, Send to Studio, seeds and canvas sizes need nothing special. */
(function () {
  'use strict';
  const SHARED = ['speed', 'density', 'scale', 'hue', 'sat', 'bright', 'trail'], bare = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/\/\/[^\n]*/g, '');
  const is = code => { const b = bare(code); return /\b(vec3|vec4)\s+paint\s*\(\s*(in\s+)?vec2/.test(b) || /\bvoid\s+mainImage\s*\(/.test(b); };
  /* uniform float name; // 0 to 2, 0.6   ->  [name, min, max, step, value] */
  const sliders = code => [...code.matchAll(/^\s*uniform\s+float\s+([a-zA-Z]\w{0,23})\s*;[ \t]*(?:\/\/[ \t]*(-?[\d.]+)\s*(?:to|\.\.|,|-)\s*(-?[\d.]+)[\s,=]*(-?[\d.]+)?)?/gm)].filter(m => !SHARED.includes(m[1])).map(m => { const a = m[2] === undefined ? 0 : +m[2], b = m[3] === undefined ? 1 : +m[3], lo = Math.min(a, b), hi = Math.max(a, b) || 1, v = m[4] === undefined ? (lo + hi) / 2 : +m[4]; return [m[1], lo, hi, (hi - lo) / 200, Math.min(hi, Math.max(lo, v))]; });
  const LIB = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec3 iResolution;uniform vec4 iMouse;uniform float iTime,iTimeDelta,iFrameRate,n0Seed;uniform int iFrame;uniform sampler2D iChannel0,n0Last;uniform vec2 n0Pic;
out vec4 n0Out;
#define time iTime
#define res iResolution.xy
#define frame iFrame
#define PI 3.14159265359
#define TAU 6.28318530718
#define mouse n0Mouse()
vec3 n0Mouse(){return vec3((iMouse.xy-.5*res)/res.y,step(.5,iMouse.z));}
vec4 last(vec2 uv){return texture(n0Last,uv);}
vec3 photo(vec2 uv){float a=res.x/res.y,b=n0Pic.x/n0Pic.y;vec2 s=a>b?vec2(1.,b/a):vec2(a/b,1.);return texture(iChannel0,(uv-.5)*s+.5).rgb;}
float n0h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash(vec2 p){return n0h(p+n0Seed);}
float hash(vec3 p){p=fract(p*.1031+n0Seed*.001);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+5.1;a*=.5;}return s;}
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 hsb(vec3 c){vec3 k=clamp(abs(mod(c.x/60.+vec3(0,4,2),6.)-3.)-1.,0.,1.);k=k*k*(3.-2.*k);return c.z/100.*mix(vec3(1),k,c.y/100.);}
vec3 hsb(float h,float s,float b){return hsb(vec3(h,s,b));}
`;
  function prepare(code) {
    const b = bare(code), has = k => new RegExp('\\buniform\\s+float\\s+' + k + '\\b').test(b), decl = SHARED.filter(k => new RegExp('\\b' + k + '\\b').test(b) && !has(k)).map(k => 'uniform float ' + k + ';').join(''), toy = /\bvoid\s+mainImage\s*\(/.test(b), v4 = /\bvec4\s+paint\s*\(/.test(b), mem = /\bvec4\s+state\s*\(/.test(b), steps = Math.min(48, Math.max(1, +(/\/\/\s*steps\s+(\d+)/i.exec(code) || [])[1] || 1));
    const body = LIB + decl + '\n#line 1\n' + code.replace(/^\s*#version.*$/m, '').replace(/^\s*precision\s+\w+\s+float\s*;/m, '') + '\n', main = toy ? 'void main(){vec4 c=vec4(0,0,0,1);mainImage(c,gl_FragCoord.xy);n0Out=vec4(c.rgb,1.);}' : 'void main(){n0Out=vec4((paint((gl_FragCoord.xy-.5*res)/res.y))' + (v4 ? '.rgb' : '') + ',1.);}';
    const names = [...SHARED, ...sliders(code).map(s => s[0])];
    return '(' + host.toString() + ')(' + JSON.stringify({main: body + main, state: mem ? body + 'void main(){n0Out=state(gl_FragCoord.xy/res);}' : null, steps, names}).replace(/<\/script/gi, '<\\/script') + ')';
  }
  /* runs inside the sketch frame */
  function host(S) {
    var cv = document.createElement('canvas'), gl, A = {}, pic, picOf, t0 = 0, f = 0, tex = [], fb = [], size = '', down = 0;
    function bad(m, line) { parent.postMessage({n0ise: true, type: 'error', message: (line ? 'GLSL line ' + line + ': ' : '') + m, line: 0}, '*'); noLoop(); throw new Error('n0-shader'); }
    function build(src) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'], [gl.FRAGMENT_SHADER, src]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); p.s = s; }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { var log = gl.getShaderInfoLog(p.s) || gl.getProgramInfoLog(p) || 'It did not compile.', m = /ERROR:\s*\d+:(\d+):\s*(.*)/.exec(log); bad(m ? m[2].replace(/\u0000/g, '') : log.slice(0, 200), m ? +m[1] : 0); } p.u = {}; return p; }
    function loc(p, n) { return n in p.u ? p.u[n] : (p.u[n] = gl.getUniformLocation(p, n)); }
    function use(p, w, h, dt) { gl.useProgram(p); gl.viewport(0, 0, w, h); gl.uniform3f(loc(p, 'iResolution'), w, h, 1); gl.uniform1f(loc(p, 'iTime'), t0); gl.uniform1f(loc(p, 'iTimeDelta'), dt); gl.uniform1f(loc(p, 'iFrameRate'), 60); gl.uniform1i(loc(p, 'iFrame'), f); gl.uniform1f(loc(p, 'n0Seed'), sketchSeed % 977); gl.uniform4f(loc(p, 'iMouse'), mouseX / width * w, (1 - mouseY / height) * h, mouseIsPressed ? 1 : 0, 0); S.names.forEach(function (n) { var l = loc(p, n); if (l) gl.uniform1f(l, +params[n] || 0); }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pic); gl.uniform1i(loc(p, 'iChannel0'), 0); gl.uniform2f(loc(p, 'n0Pic'), picOf && picOf.width || 1, picOf && picOf.height || 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[0] || null); gl.uniform1i(loc(p, 'n0Last'), 1); }
    function photoIn() { var im = window.srcImg; if (im && im.canvas && (im !== picOf || im === window.__cam)) { picOf = im; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pic); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im.canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); } }
    function memory(w, h) { if (size === w + 'x' + h) return; size = w + 'x' + h; f = 0; tex.forEach(function (t) { gl.deleteTexture(t); }); fb.forEach(function (t) { gl.deleteFramebuffer(t); }); tex = []; fb = []; for (var i = 0; i < 2; i++) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); var b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); tex.push(t); fb.push(b); } }
    window.setup = function () {
      createCanvas(700, 700); gl = cv.getContext('webgl2', {preserveDrawingBuffer: true, antialias: false, powerPreference: 'high-performance'}); if (!gl) bad('This device has no WebGL 2, so shader sketches cannot run here.'); if (S.state && !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) bad('This device cannot keep state between frames. Shaders without state() still work.');
      gl.bindVertexArray(gl.createVertexArray()); pic = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, pic); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40, 40, 44, 255])); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); A.main = build(S.main); if (S.state) A.state = build(S.state);
    };
    window.draw = function () {
      var d = Math.min(2, pixelDensity()), k = Math.min(1, 1600 / Math.max(width * d, height * d)), w = Math.max(2, Math.round(width * d * k)), h = Math.max(2, Math.round(height * d * k)), dt = 1 / 60; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } photoIn(); t0 += dt;
      if (S.state) { memory(w, h); for (var i = 0; i < S.steps; i++) { use(A.state, w, h, dt); gl.bindFramebuffer(gl.FRAMEBUFFER, fb[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); tex.reverse(); fb.reverse(); f++; } f -= S.steps - 1; if (f < 1) f = 1; } else f++;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); use(A.main, w, h, dt); gl.drawArrays(gl.TRIANGLES, 0, 3); drawingContext.save(); drawingContext.setTransform(1, 0, 0, 1, 0, 0); drawingContext.imageSmoothingEnabled = true; drawingContext.drawImage(cv, 0, 0, drawingContext.canvas.width, drawingContext.canvas.height); drawingContext.restore();
    };
  }
  /* a sketch can bring its own hue, saturation and brightness: // colour 214, 60, 95 */
  const palette = code => { const m = /^\s*\/\/\s*colou?r\s+([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/im.exec(code || ''); return m ? {hue: Math.min(360, +m[1]), sat: Math.min(100, +m[2]), bright: Math.min(100, Math.max(10, +m[3]))} : null; };
  window.labShader = {is, sliders, prepare, palette};

  const out = window.labMoreSketches; if (!out) return;
  const fam = (name, items) => { const keys = []; for (const [key, label, code] of items) { out.presets[key] = code.trim() + '\n'; out.labels[key] = label; keys.push(key); } out.groups.unshift([name, keys]); };
  fam('Shaders', [
    ['glchrome', 'Liquid chrome', `
// Drops of liquid metal that pull on each other. Touch to add your own.
// colour 214, 60, 95
uniform float melt; // 0.05 to 0.6, 0.28
uniform float drops; // 2 to 9, 6

float map(vec3 p) {
  float d = 9.;
  for (float i = 0.; i < 9.; i++) {
    if (i >= drops) break;
    float t = time * speed * .5 + i * 2.4;
    vec3 c = vec3(sin(t * 1.1 + i), cos(t * .9 + i * 1.7), sin(t * .7 + i * .6) * .6) * .34 * scale / 2.;
    float r = length(p - c) - .13 - .05 * sin(i * 3.);
    float h = clamp(.5 + .5 * (d - r) / melt, 0., 1.);
    d = mix(d, r, h) - melt * h * (1. - h);
  }
  if (mouse.z > .5) { float r = length(p - vec3(mouse.xy, .1)) - .14; float h = clamp(.5 + .5 * (d - r) / melt, 0., 1.); d = mix(d, r, h) - melt * h * (1. - h); }
  return d + .004 * sin(p.x * 40. + time) * sin(p.y * 40.);
}
vec3 room(vec3 d) {
  float s = smoothstep(.55, .6, sin(d.y * 5. + d.x * 2.)) * .9 + pow(max(d.y, 0.), 2.) * .8;
  return mix(hsb(hue, sat * .5, 9.), vec3(1.), s) + hsb(hue + 40., sat, bright) * pow(max(0., 1. - abs(d.y + .2)), 9.) * .8;
}
vec3 paint(vec2 p) {
  vec3 o = vec3(0, 0, 1.6), d = normalize(vec3(p, -1.35)); float t = 0., m;
  for (int i = 0; i < 90; i++) { m = map(o + d * t); if (m < .001 || t > 4.) break; t += m * .8; }
  vec3 back = mix(hsb(hue, 12., 92.), hsb(hue, 18., 72.), length(p) * 1.3);
  if (t > 4.) return back;
  vec3 q = o + d * t; vec2 e = vec2(.002, 0);
  vec3 n = normalize(vec3(map(q + e.xyy) - map(q - e.xyy), map(q + e.yxy) - map(q - e.yxy), map(q + e.yyx) - map(q - e.yyx)));
  float f = pow(1. - max(0., dot(n, -d)), 4.);
  return mix(room(reflect(d, n)) * vec3(.93, .95, 1.), back, f * .6);
}`],
    ['glgyroid', 'Gyroid cathedral', `
// Fly through an endless soft lattice.
// colour 18, 72, 95
uniform float wall; // 0.01 to 0.2, 0.06

float map(vec3 p) {
  float k = 5. + scale * 1.6; vec3 q = p * k;
  return (abs(dot(sin(q), cos(q.zxy))) / k - wall) * .6;
}
vec3 paint(vec2 p) {
  float t = time * speed * .35; vec3 o = vec3(sin(t * .3) * .2, cos(t * .23) * .2, t), d = normalize(vec3(p, .9));
  d.xy *= turn(t * .2); d.xz *= turn(sin(t * .3) * .5); float s = .05, g = 0., m = 1.;
  for (int i = 0; i < 110; i++) { m = map(o + d * s); g += .0016 / (.004 + abs(m)); if (abs(m) < .0008 || s > 7.) break; s += m; }
  vec3 q = o + d * s; vec2 e = vec2(.002, 0);
  vec3 n = normalize(vec3(map(q + e.xyy) - map(q - e.xyy), map(q + e.yxy) - map(q - e.yxy), map(q + e.yyx) - map(q - e.yyx)));
  float l = max(0., dot(n, normalize(vec3(.4, .8, -.5)))), a = clamp(map(q + n * .1) / .06, 0., 1.);
  vec3 c = hsb(hue + n.y * 60. + s * 12., sat, bright) * (l * .8 + .25) * mix(.35, 1., a);
  c += pow(max(0., dot(reflect(d, n), normalize(vec3(.4, .8, -.5)))), 30.) * .5;
  c = mix(c, hsb(hue + 200., sat * .8, 12.), 1. - exp(-s * s * .09));
  return c + hsb(hue + 30., sat * .6, 100.) * g * .02;
}`],
    ['glgarden', 'Reaction garden', `
// Two chemicals feed on each other. Draw with a finger to plant more.
// colour 340, 78, 96
// steps 14
uniform float feed; // 0.018 to 0.075, 0.037
uniform float kill; // 0.045 to 0.068, 0.061

vec4 state(vec2 uv) {
  if (frame < 2) { float s = step(.985, noise(uv * res / 9.)); return vec4(1. - s, s, 0, 1); }
  vec2 e = 1. / res; vec4 c = last(uv);
  vec2 l = (last(uv + vec2(e.x, 0)) + last(uv - vec2(e.x, 0)) + last(uv + vec2(0, e.y)) + last(uv - vec2(0, e.y))).xy * .2
         + (last(uv + e) + last(uv - e) + last(uv + vec2(e.x, -e.y)) + last(uv + vec2(-e.x, e.y))).xy * .05 - c.xy;
  float r = c.x * c.y * c.y, k = kill + (noise(uv * 3. + time * .02) - .5) * .004;
  vec2 v = c.xy + vec2(l.x - r + feed * (1. - c.x), l.y * .5 + r - (k + feed) * c.y);
  vec2 p = (uv - .5) * res / res.y; if (mouse.z > .5 && length(p - mouse.xy) < .02) v.y = .6;
  return vec4(clamp(v, 0., 1.), 0, 1);
}
vec3 paint(vec2 p) {
  vec2 uv = p * res.y / res + .5, e = 1.5 / res; float b = last(uv).y;
  vec3 n = normalize(vec3(last(uv - vec2(e.x, 0)).y - last(uv + vec2(e.x, 0)).y, last(uv - vec2(0, e.y)).y - last(uv + vec2(0, e.y)).y, .12));
  float l = max(0., dot(n, normalize(vec3(-.5, .7, .6)))), k = smoothstep(.08, .34, b);
  vec3 c = mix(hsb(hue + 190., sat * .7, 9.), hsb(hue + b * 160., sat, bright), k) * (.35 + l);
  return c + pow(l, 40.) * .7 * k;
}`],
    ['glmarble', 'Marble storm', `
// Paint folded into itself, lit from the side.
// colour 222, 74, 96
uniform float fold; // 0 to 4, 2.2
uniform float relief; // 0 to 1, 0.5

float f(vec2 p, out vec2 q) {
  float t = time * speed * .12;
  q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + fold * q + vec2(1.7, 9.2) + t * .6), fbm(p + fold * q + vec2(8.3, 2.8)));
  return fbm(p + fold * r);
}
vec3 paint(vec2 p) {
  p *= .8 + scale; vec2 q, z; float e = .012, h = f(p, q), x = f(p + vec2(e, 0), z) - h, y = f(p + vec2(0, e), z) - h;
  vec3 c = mix(hsb(hue, sat, 14.), hsb(hue + 24., sat, bright), smoothstep(.22, .72, h));
  c = mix(c, hsb(hue + 190., sat * .8, bright), smoothstep(.45, .8, q.x) * .8); c = mix(c, vec3(1, .97, .92), smoothstep(.6, .78, h));
  vec3 n = normalize(vec3(-x, -y, e / max(.02, relief * 1.6)));
  return c * (.55 + .6 * max(0., dot(n, normalize(vec3(-.6, .6, .6))))) + pow(max(0., dot(n, normalize(vec3(-.4, .5, .8)))), 50.) * relief * .5;
}`],
    ['glclouds', 'Above the clouds', `
// Volumetric clouds with real light passing through them.
// colour 22, 62, 95
uniform float cover; // 0.2 to 0.8, 0.56
uniform float sun; // -0.1 to 0.8, 0.16

float cloud(vec3 p) { float h = 1. - smoothstep(0., 1.1, abs(p.y + .2)); return clamp((fbm(p * 1.3 + vec3(time * speed * .06, 0, 0)) - 1. + cover) * 3.4 * h, 0., 1.); }
vec3 paint(vec2 p) {
  vec3 o = vec3(0, 1.1, time * speed * .25), d = normalize(vec3(p.x, p.y - .16, .95)), s = normalize(vec3(.35, sun, 1));
  float u = max(0., dot(d, s)); vec3 low = hsb(hue, sat * .75, 86.), high = hsb(hue + 195., sat * .8, 42.);
  vec3 sky = mix(low, high, smoothstep(-.1, .55, d.y)) + low * pow(u, 12.) * .3 + vec3(1, .9, .7) * pow(u, 1600.) * 4.;
  float t = max(0., (o.y - .95) / max(.02, -d.y)) + hash(p * 913. + time) * .1, a = 1.; vec3 c = vec3(0);
  if (d.y < .1) for (int i = 0; i < 54; i++) {
    vec3 q = o + d * t; if (q.y < -1.4 || t > 16. || a < .02) break; float k = cloud(q);
    if (k > .01) { float l = exp(-(cloud(q + s * .22) + cloud(q + s * .6)) * 2.2); vec3 b = mix(high * .5, low * .95 + .06, l) + low * l * pow(u, 8.) * .5; b = mix(b, sky, 1. - exp(-t * t * .006)); c += a * b * k * .55; a *= 1. - k * .55; }
    t += .1 + t * .018;
  }
  return pow(c + sky * a, vec3(.95));
}`],
    ['glglass', 'Fluted glass · photo', `
// Your photo behind moving glass. Load one in Params, or use the camera.
uniform float ribs; // 4 to 60, 22
uniform float bend; // 0 to 1, 0.45
uniform float angle; // 0 to 180, 20

vec3 paint(vec2 p) {
  float a = radians(angle) + sin(time * speed * .2) * .06; vec2 q = turn(a) * p; float x = q.x * ribs + sin(q.y * 3. + time * speed * .4) * .35, f = fract(x) - .5;
  vec2 o = turn(-a) * vec2(f * bend * 7. / ribs, 0); vec2 uv = (p + o) * res.y / res + .5; vec2 s = turn(-a) * vec2(.012 * bend, 0) * f;
  vec3 c = vec3(photo(uv + s).r, photo(uv).g, photo(uv - s).b); float e = abs(f) * 2.;
  c *= 1. - pow(e, 6.) * .45; return c + pow(max(0., 1. - abs(f + .22) * 9.), 3.) * .16;
}`],
    ['glink', 'Ink feedback · photo', `
// The photo keeps flowing into itself. Drag to push it.
uniform float pull; // 0 to 3, 1.1
uniform float fresh; // 0 to 0.2, 0.02

vec4 state(vec2 uv) {
  vec3 s = photo(uv); if (frame < 2) return vec4(s, 1);
  vec2 p = uv * res / res.y * (1.5 + scale); float e = .03, t = time * speed * .15;
  vec2 v = vec2(fbm(p + vec2(0, e) + t) - fbm(p - vec2(0, e) + t), fbm(p - vec2(e, 0) + t) - fbm(p + vec2(e, 0) + t)) / e;
  vec2 c = (uv - .5) * res / res.y - mouse.xy; if (mouse.z > .5) v += vec2(-c.y, c.x) * 22. * exp(-dot(c, c) * 30.);
  vec3 k = last(uv - v * pull * .0022).rgb; return vec4(mix(k, s, fresh), 1);
}
vec3 paint(vec2 p) {
  vec2 uv = p * res.y / res + .5, e = 1. / res; vec3 c = last(uv).rgb, b = (last(uv + vec2(e.x, 0)) + last(uv - vec2(e.x, 0)) + last(uv + vec2(0, e.y)) + last(uv - vec2(0, e.y))).rgb * .25;
  return c + (c - b) * 1.2;
}`],
    ['glbloom', 'Neon tunnel', `
// Kaleidoscope of light. Good with the Trails slider.
// colour 262, 74, 95
uniform float sides; // 3 to 14, 8

vec4 state(vec2 uv) {
  vec2 p = (uv - .5) * res / res.y; float t = time * speed * .5, a = atan(p.y, p.x), r = length(p), s = TAU / floor(sides); a = abs(mod(a + t * .1, s) - s * .5);
  vec2 q = vec2(cos(a), sin(a)) * r; vec3 c = vec3(0);
  for (float i = 0.; i < 5.; i++) { q = abs(q) / clamp(dot(q, q) * scale * 2., .12, 1.6) - .62; q *= turn(t * .13 + i); float d = abs(length(q) - .45 - .1 * sin(t + i)); c += hsb(hue + i * 42. + r * 160. - t * 30., sat, bright) * .008 / (.004 + d * d * 1.8) * (.2 + r); }
  vec2 z = (uv - .5) * .985 * mat2(cos(.01), -sin(.01), sin(.01), cos(.01)) + .5; return vec4(mix(c * .2, last(z).rgb, min(.96, .5 + trail / 200.)) + c * .05, 1);
}
vec3 paint(vec2 p) { vec3 c = last(p * res.y / res + .5).rgb; c = c * (1. + c * .15) / (1. + c * .7); return c * smoothstep(1.2, .25, length(p)); }`]
  ]);
})();
