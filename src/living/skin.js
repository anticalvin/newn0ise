/* How it looks. The GPU only draws: nothing here is read back into the life. One context paints every canvas on the page. */
export const PALETTES = {
  bone: {name: 'Bone', ground: '#000000', deep: '#4a4138', mid: '#d9cfbf', high: '#fbf7ee', spark: '#c8402c'},
  ink: {name: 'Ink', ground: '#ffffff', deep: '#0c0c0e', mid: '#1b1b20', high: '#55555e', spark: '#d6331f'},
  coral: {name: 'Reef', ground: '#000000', deep: '#5c1a1c', mid: '#d9553f', high: '#f7c9a9', spark: '#f4ead6'},
  moss: {name: 'Moss', ground: '#ffffff', deep: '#16281c', mid: '#3f6b43', high: '#a9bd74', spark: '#d98aa0'},
  tide: {name: 'Tide', ground: '#000000', deep: '#0e2a3d', mid: '#2f7a94', high: '#cfe6e4', spark: '#e8b04a'},
  rust: {name: 'Rust', ground: '#ffffff', deep: '#3b1710', mid: '#a5461f', high: '#e3a55b', spark: '#1f4f5c'},
  gold: {name: 'Gold', ground: '#000000', deep: '#3a2408', mid: '#b98222', high: '#f6dc94', spark: '#fff8e2'},
  plum: {name: 'Plum', ground: '#ffffff', deep: '#24122f', mid: '#6d3a78', high: '#d5a3bd', spark: '#e0752d'},
};
export const SKINS = {wet: 'Wet', ink: 'Print', clay: 'Clay', glass: 'Glass'};
const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FS = `#version 300 es
precision highp float;uniform sampler2D T;uniform vec2 G,R;uniform vec3 C[5];uniform int K;uniform float Z;out vec4 o;
vec4 S(vec2 c){c-=.5;vec2 f=fract(c),i=c-f,f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(3.*f3-6.*f2+4.)/6.,w2=(-3.*f3+3.*f2+3.*f+1.)/6.,w3=f3/6.,g0=w0+w1,g1=w2+w3,a=(i+w1/g0-.5)/G,b=(i+w3/g1+1.5)/G;
return (texture(T,vec2(a.x,a.y))*g0.x+texture(T,vec2(b.x,a.y))*g1.x)*g0.y+(texture(T,vec2(a.x,b.y))*g0.x+texture(T,vec2(b.x,b.y))*g1.x)*g1.y;}
float gn(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
void main(){vec2 u=gl_FragCoord.xy/R;u.y=1.-u.y;vec2 c=u*G;vec4 s=S(c);const float e=.55;
float dx=S(c+vec2(e,0)).x-S(c-vec2(e,0)).x,dy=S(c+vec2(0,e)).x-S(c-vec2(0,e)).x;vec2 g=vec2(dx,dy)/(2.*e);float px=G.x/R.x,d=s.x,h=clamp(s.y,0.,1.),lg=dot(C[0],vec3(.33));bool pale=lg>.5;
vec3 bg=C[0];vec3 col=bg;float aa=max(length(g)*px*.9,.012);
vec3 body=h<.6?mix(C[2],C[3],smoothstep(.0,.6,h)):mix(C[3],C[4],smoothstep(.62,1.,h));
if(K==1){float a=smoothstep(.42-aa,.42+aa,d);vec3 ink=h>.72?mix(C[1],C[4],smoothstep(.72,.95,h)):C[1];if(!pale)ink=h>.72?mix(C[3],C[4],smoothstep(.72,.95,h)):C[3];col=mix(bg,ink,a);}
else{float t=K==3?.16:.3,a=smoothstep(t-aa-.04,t+aa+.04,d),z=smoothstep(t,1.,d);
vec3 n=normalize(vec3(-g*(K==2?5.5:K==3?8.:7.),1.)),l=normalize(vec3(-.55,-.7,.75)),v=vec3(0,0,1),q=normalize(l+v);float df=max(dot(n,l),0.),sp=pow(max(dot(n,q),0.),K==2?9.:K==3?130.:58.),fr=pow(1.-n.z,2.);
float sh=smoothstep(t-.1,t+.35,S(c+vec2(-2.4,-3.)).x);
if(K==2){vec3 m=mix(C[2],C[3],.35+.4*z);m=mix(m,body,.35);float slab=smoothstep(.35,.65,s.z);col=mix(bg,mix(bg,C[2],pale?.10:.16),slab);col*=1.-(pale?.28:.5)*sh*(1.-a);m*=.34+.86*df;m+=C[3]*sp*.10;m*=1.+(gn(gl_FragCoord.xy)-.5)*.05;col=mix(col,m,a);}
else if(K==3){vec3 r=S(c+n.xy*7.).xyz;vec3 in_=mix(bg,C[2],.30+.45*r.x);in_=mix(in_,C[3],smoothstep(.3,1.,r.y)*.55);in_+=C[3]*fr*.55+vec3(1)*sp*.95;in_=mix(in_,C[4],smoothstep(.7,1.,h)*.7);col=bg*(1.-(pale?.16:0.)*sh*(1.-a));col=mix(col,in_,a);}
else{vec3 m=mix(C[1],body,smoothstep(.0,.55,z));m*=.42+.78*df;m+=(vec3(1)*.75+C[3]*.25)*sp*.62+C[3]*fr*.10;float slab=smoothstep(.3,.7,s.z);col=mix(bg,mix(bg,C[1],pale?.05:.22),slab);col*=1.-(pale?.22:.35)*sh*(1.-a);col=mix(col,m,a);}}
o=vec4(col,1.);}`;
const rgb = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export function createSkin() {
  const cv = document.createElement('canvas'); let gl, u, w = 0, h = 0, tex;
  const start = () => { gl = cv.getContext('webgl2', {alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power'}); if (!gl) return false; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); return x; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p); u = n => gl.getUniformLocation(p, n); gl.bindVertexArray(gl.createVertexArray()); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); w = h = 0; return true; };
  const ok = start(); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', start);
  return {canvas: cv, ok, get max() { return ok ? Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192) : 0; },
    /* paints `data` (four numbers a cell) into the shared canvas at any size */
    draw(data, W, H, pw, ph, look) {
      if (!ok || gl.isContextLost()) return cv; if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; } gl.viewport(0, 0, pw, ph);
      if (w !== W || h !== H) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.FLOAT, data); w = W; h = H; } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.FLOAT, data);
      const p = {...PALETTES.bone, ...(PALETTES[look.palette] || {}), ...(look.colours || {})}; gl.uniform3fv(u('C'), [p.ground, p.deep, p.mid, p.high, p.spark].flatMap(rgb)); gl.uniform2f(u('G'), W, H); gl.uniform2f(u('R'), pw, ph); gl.uniform1i(u('K'), Math.max(0, Object.keys(SKINS).indexOf(look.skin))); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
    }};
}
