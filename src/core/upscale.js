// The last step of every picture: from the size the world was drawn at to the size of the screen, with edges kept sharp.
// Edge-directed reconstruction after AMD FidelityFX Super Resolution 1 (EASU, MIT licence), 12 reads a pixel, in display space.
// At full size it is a plain copy. A grain of less than one 8-bit step keeps skies and night walls free of bands.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const UPSCALE_GLSL = `
vec3 n0At(ivec2 p){return clamp(texelFetch(tDiffuse,clamp(p,ivec2(0),ivec2(from)-1),0).rgb,0.,1.);}
float n0L(vec3 c){return c.r*.5+c.g+c.b*.5;}
void n0Edge(inout vec2 dir,inout float len,float w,float a,float b,float c,float d,float e){
 float x=d-b,y=e-a,lx=clamp(abs(x)/max(max(abs(d-c),abs(c-b)),1e-5),0.,1.),ly=clamp(abs(y)/max(max(abs(e-c),abs(c-a)),1e-5),0.,1.);
 dir+=vec2(x,y)*w;len+=(lx*lx+ly*ly)*w;}
void n0Tap(inout vec3 sum,inout float all,vec2 o,vec2 dir,vec2 len,float lob,float clp,vec3 c){
 vec2 v=vec2(dot(o,dir),dot(o,vec2(-dir.y,dir.x)))*len;float d=min(dot(v,v),clp),b=.4*d-1.,a=lob*d-1.;b*=b;a*=a;b=1.5625*b-.5625;float w=b*a;sum+=c*w;all+=w;}
vec3 n0Upscale(vec2 uv){
 vec2 pp=uv*from-.5,fl=floor(pp),f=pp-fl;ivec2 p=ivec2(fl);
 vec3 B=n0At(p+ivec2(0,-1)),C=n0At(p+ivec2(1,-1)),E=n0At(p+ivec2(-1,0)),F=n0At(p),G=n0At(p+ivec2(1,0)),H=n0At(p+ivec2(2,0)),I=n0At(p+ivec2(-1,1)),J=n0At(p+ivec2(0,1)),K=n0At(p+ivec2(1,1)),L=n0At(p+ivec2(2,1)),N=n0At(p+ivec2(0,2)),O=n0At(p+ivec2(1,2));
 float b=n0L(B),c=n0L(C),e=n0L(E),ff=n0L(F),g=n0L(G),h=n0L(H),i=n0L(I),j=n0L(J),k=n0L(K),l=n0L(L),n=n0L(N),o=n0L(O);
 vec2 dir=vec2(0.);float len=0.;
 n0Edge(dir,len,(1.-f.x)*(1.-f.y),b,e,ff,g,j);n0Edge(dir,len,f.x*(1.-f.y),c,ff,g,h,k);n0Edge(dir,len,(1.-f.x)*f.y,ff,i,j,k,n);n0Edge(dir,len,f.x*f.y,g,j,k,l,o);
 float d2=dot(dir,dir);dir=d2<3e-5?vec2(1.,0.):dir/sqrt(d2);len*=.5;len*=len;
 float st=1./max(abs(dir.x),abs(dir.y));vec2 l2=vec2(1.+(st-1.)*len,1.-.5*len);float lob=.5-.29*len,clp=1./lob;vec3 s=vec3(0.);float w=0.;
 n0Tap(s,w,vec2(0.,-1.)-f,dir,l2,lob,clp,B);n0Tap(s,w,vec2(1.,-1.)-f,dir,l2,lob,clp,C);n0Tap(s,w,vec2(-1.,0.)-f,dir,l2,lob,clp,E);n0Tap(s,w,-f,dir,l2,lob,clp,F);n0Tap(s,w,vec2(1.,0.)-f,dir,l2,lob,clp,G);n0Tap(s,w,vec2(2.,0.)-f,dir,l2,lob,clp,H);
 n0Tap(s,w,vec2(-1.,1.)-f,dir,l2,lob,clp,I);n0Tap(s,w,vec2(0.,1.)-f,dir,l2,lob,clp,J);n0Tap(s,w,vec2(1.,1.)-f,dir,l2,lob,clp,K);n0Tap(s,w,vec2(2.,1.)-f,dir,l2,lob,clp,L);n0Tap(s,w,vec2(0.,2.)-f,dir,l2,lob,clp,N);n0Tap(s,w,vec2(1.,2.)-f,dir,l2,lob,clp,O);
 return clamp(s/max(w,1e-4),min(min(F,G),min(J,K)),max(max(F,G),max(J,K)));}`;

export class Upscale {
  constructor() {
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, uniforms: { tDiffuse: { value: null }, from: { value: new THREE.Vector2(1, 1) }, plain: { value: true } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform sampler2D tDiffuse;uniform vec2 from;uniform bool plain;varying vec2 vUv;' + UPSCALE_GLSL + '\nvoid main(){vec3 c=plain?texture2D(tDiffuse,vUv).rgb:n0Upscale(vUv);float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(c+(g-.5)/255.,1.);}' });
    this.quad = new FullScreenQuad(this.mat);
  }
  render(renderer, texture, w, h, plain) { const u = this.mat.uniforms; u.tDiffuse.value = texture; u.from.value.set(w, h); u.plain.value = plain; this.quad.render(renderer); u.tDiffuse.value = null; }
  dispose() { this.mat.dispose(); this.quad.dispose(); }
}
