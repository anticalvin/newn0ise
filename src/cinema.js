/* The camera. Draws the character into a high-range picture first and then does what a lens and a film stock do: bright things glow, what is out of focus softens, surfaces that nearly
   touch darken each other, and the whole frame is graded. Also the lit sets: places made of light (sky, sun, lamps, water), already out of focus, that both surround the character and light them,
   so the reflections in an eye belong to the background behind it. All procedural, nothing is downloaded. */
const FS=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const SETS={Golden:1,Club:2,Pool:3,Downtown:4};
const SETGLSL=`varying vec3 vD;uniform float uKind;uniform vec3 uSun;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
/* one layer of lamps thrown out of focus: even discs with a slightly brighter edge. n lamps round the circle, so the ring closes */
vec3 lamps(vec2 a,float n,float sz,float dens,float seed,float lo,float hi,vec3 c1,vec3 c2,vec3 c3){vec2 q=vec2(a.x*n/6.2831853,a.y*n/6.2831853),i=floor(q);vec3 s=vec3(0.);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=i+vec2(float(x),float(y)),w=vec2(mod(g.x,n),g.y)+seed;float r=h1(w);if(r>dens)continue;vec2 o=vec2(h1(w+3.1),h1(w+9.7));float yy=(g.y+o.y)*6.2831853/n;if(yy<lo||yy>hi)continue;
  float R=sz*(.55+.6*h1(w+5.)),d=length(q-g-o);float k=(1.-smoothstep(R*.72,R,d))*(.75+.5*smoothstep(R*.4,R*.9,d)),c=h1(w+1.7);s+=k*(c<.45?c1:c<.8?c2:c3)*(.35+1.1*h1(w+8.));}
 return s;}
void main(){vec3 d=normalize(vD);vec2 a=vec2(atan(d.x,-d.z)+3.14159265,asin(clamp(d.y,-1.,1.)));float y=a.y,sd=max(dot(d,normalize(uSun)),0.);vec3 c;
 vec2 n=vec2(cos(a.x),sin(a.x));
 if(uKind<1.5){ // low sun behind a waterfront: pale burnt sky, dark roofs and palms dissolving into the light
  c=mix(vec3(.62,.42,.25),vec3(.13,.22,.31),smoothstep(-.02,.62,y));c+=vec3(1.5,.80,.30)*pow(sd,5.)+vec3(16.,10.,4.6)*pow(sd,160.)+vec3(2.4,1.35,.55)*pow(sd,22.);
  float roof=.05+.16*fb(n*2.6+4.)+.10*smoothstep(.45,.75,vn(n*6.));float sil=1.-smoothstep(roof-.07,roof+.09,y);
  float palm=0.;for(int i=0;i<5;i++){float ax=float(i)*1.31+.35,dx=abs(mod(a.x-ax+3.14159,6.28318)-3.14159);float hy=.42+.12*h1(vec2(float(i),2.));palm=max(palm,(1.-smoothstep(.012,.045,dx))*(1.-smoothstep(hy-.05,hy,y))*.7);vec2 q=vec2(dx,(y-hy)*1.5);float r=length(q);palm=max(palm,(1.-smoothstep(.10,.24,r))*(.45+.4*vn(vec2(atan(q.y,q.x)*3.,float(i)))));}
  vec3 dk=mix(vec3(.040,.034,.034),vec3(.62,.30,.11),.62*pow(sd,3.));c=mix(c,dk*(.8+.5*fb(vec2(a.x*3.,y*9.))),max(sil,palm)*.93);
  c=mix(c,vec3(.115,.075,.048)*(.6+.8*fb(d.xz/max(.12,-d.y)*1.2)),smoothstep(-.10,-.34,y));c+=lamps(a,64.,.42,.34,3.,-.22,.42,vec3(1.3,.80,.34),vec3(1.0,.82,.55),vec3(.85,.42,.15))*(.10+.95*sd*sd)*.55;
 }else if(uKind<2.5){ // a wall under red tube light, a violet street, one green doorway
  c=mix(vec3(.010,.005,.016),vec3(.040,.014,.042),fb(n*2.+1.))+vec3(.10,.006,.03)*(1.-smoothstep(.1,.9,abs(y-.25)))*(.35+.65*sd*sd);
  for(int i=0;i<3;i++){float yy=.30+float(i)*.15,w=.012+.006*float(i);float on=smoothstep(.15,.4,vn(vec2(a.x*2.2+float(i)*7.,2.)));c+=on*(vec3(2.6,.22,.55)*(1.-smoothstep(w,w+.022,abs(y-yy-.03*sin(a.x*2.))))+vec3(.35,.03,.10)*exp(-abs(y-yy)*9.));}
  float dr=abs(mod(a.x-2.2+3.14159,6.28318)-3.14159);c+=vec3(.03,.17,.085)*(1.-smoothstep(.06,.24,dr))*(1.-smoothstep(.02,.16,y))*smoothstep(-.4,-.2,y);
  c+=lamps(a,58.,.42,.34,11.,-.16,.5,vec3(1.1,.10,.36),vec3(.34,.12,.85),vec3(1.0,.50,.22))*.42;c=mix(c,vec3(.075,.018,.045)*(.6+fb(d.xz/max(.15,-d.y))),smoothstep(-.18,-.45,y));
 }else if(uKind<3.5){ // noon over water: hard sun, blue tiles, moving light on them
  c=mix(vec3(.62,.80,.98),vec3(.16,.38,.80),smoothstep(0.,.9,y))+vec3(9.,8.4,7.)*pow(sd,220.)+vec3(.5,.45,.35)*pow(sd,8.);
  float wall=1.-smoothstep(.10,.18,y);c=mix(c,vec3(.80,.78,.72)*(.85+.2*fb(vec2(a.x*4.,y*5.))),wall*smoothstep(-.06,.02,y));
  vec2 p=d.xz/max(.07,-d.y);float r1=abs(vn(p*.9+fb(p*.6)*1.4)-.5),ca=1.-smoothstep(0.,.22,r1);vec2 t=abs(fract(p*1.1+.04*vec2(vn(p*3.),vn(p*3.+5.)))-.5);float gr=smoothstep(.44,.49,max(t.x,t.y))*exp(-length(p)*.12);
  vec3 w=mix(vec3(.035,.27,.58),vec3(.10,.50,.80),fb(p*.5))*(1.-.4*gr)+vec3(.20,.32,.34)*ca*exp(-length(p)*.16);c=mix(c,w,1.-smoothstep(-.10,-.02,y));
 }else{ // a wet street at night, cool, with somebody else's trouble far behind
  c=mix(vec3(.026,.036,.075),vec3(.005,.008,.022),smoothstep(-.05,.6,y));float tw=.12+.42*pow(vn(vec2(a.x*3.8197,1.)),2.);float in1=1.-smoothstep(tw-.02,tw+.03,y);c=mix(c,vec3(.008,.011,.024),in1*.85);
  c+=lamps(a,64.,.36,.30*1.,5.,-.06,.34,vec3(.95,.62,.28),vec3(.42,.62,1.),vec3(.9,.8,.65))*in1*.55+lamps(a,60.,.44,.36,19.,-.16,.14,vec3(.10,.22,1.7),vec3(1.7,.08,.12),vec3(1.2,.70,.30))*.85;
  vec2 m=vec2(a.x,-y);c=mix(c,vec3(.02,.028,.05)+lamps(vec2(a.x,-y*.55),60.,.48,.36,19.,-.02,.14,vec3(.08,.16,.9),vec3(.9,.06,.09),vec3(.6,.38,.18))*.35,smoothstep(-.10,-.2,y));
 }
 gl_FragColor=vec4(max(c,0.),1.);}`;
export function createSets(THREE,renderer,pm){
  const cache=new Map(),sc=new THREE.Scene(),mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:{uKind:{value:1},uSun:{value:new THREE.Vector3(0,.2,-1)}},vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SETGLSL});
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10,48,32),mat));
  return function get(name,sun,res=512){const kind=SETS[name];if(!kind)return null;const k=name+res;if(cache.has(k))return cache.get(k);
    /* one picture is kept at a time: a half-float cube is tens of megabytes */
    for(const [q,v] of cache){v.rt.dispose();v.envRt.dispose();cache.delete(q);}
    mat.uniforms.uKind.value=kind;mat.uniforms.uSun.value.set(...sun);const rt=new THREE.WebGLCubeRenderTarget(res,{type:THREE.HalfFloatType,generateMipmaps:false,minFilter:THREE.LinearFilter}),cam=new THREE.CubeCamera(.1,50,rt);cam.update(renderer,sc);
    const envRt=pm.fromCubemap(rt.texture),o={rt,envRt,background:rt.texture,env:envRt.texture};cache.set(k,o);return o;};
}
export function createCinema({THREE,renderer,scene,camera}){
  const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;qs.add(q);
  const M=(frag,uniforms,x={})=>new THREE.ShaderMaterial({vertexShader:FS,fragmentShader:frag,uniforms,depthTest:false,depthWrite:false,toneMapped:false,...x});
  const T=()=>({value:null}),V=()=>({value:new THREE.Vector2()});
  const down=M(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;vec3 s(vec2 o){vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(24.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.1,3.2,l);c/=1.+max(c.r,max(c.g,c.b))*.25;}return c;}
void main(){vec3 c=s(vec2(0.))*.125;c+=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125;c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625;c+=(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125;gl_FragColor=vec4(c,1.);}`,{t:T(),px:V(),first:{value:0}});
  const up=M(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float k;vec3 s(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}void main(){vec3 c=s(0.,0.)*4.+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.);gl_FragColor=vec4(c/16.*k,1.);}`,{t:T(),px:V(),k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation});
  const DEPTH=`uniform sampler2D dT;uniform vec2 nf;uniform mat4 iP;float lz(vec2 u){float d=texture2D(dT,u).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}`;
  /* contact shade: how much of the small sphere round a point is filled by something else */
  const ao=M(`varying vec2 vUv;uniform float rad,asp;${DEPTH}
vec3 P(vec2 u){float z=lz(u);vec4 v=iP*vec4(u*2.-1.,1.,1.);return v.xyz/v.z*-z;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float z=lz(vUv);if(z>nf.y*.5){gl_FragColor=vec4(1.);return;}vec3 p=P(vUv);vec3 dx=dFdx(p),dy=dFdy(p);vec3 n=normalize(cross(dx,dy));float r=rad/z,a0=ign(gl_FragCoord.xy)*6.2831853,o=0.;
 for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,a=a0+float(i)*2.3999632;vec2 u=vUv+vec2(cos(a)/asp,sin(a))*r*sqrt(f);vec3 v=P(u)-p;float d=dot(v,v),l=sqrt(d);o+=max(0.,dot(v,n)/max(l,1e-4)-.12)*max(0.,1.-d/(rad*rad*1.6));}
 gl_FragColor=vec4(clamp(1.-o/14.*2.1,0.,1.),0.,0.,1.);}`,{dT:T(),nf:V(),iP:{value:new THREE.Matrix4()},rad:{value:.035},asp:{value:1}});
  const aoBlur=M(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;${DEPTH}void main(){float z=lz(vUv),s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 u=vUv+(vec2(float(x),float(y))+.5)*px;float k=exp(-abs(lz(u)-z)*90.);s+=texture2D(t,u).r*k;w+=k;}gl_FragColor=vec4(w>.001?s/w:texture2D(t,vUv).r,0.,0.,1.);}`,{t:T(),px:V(),dT:T(),nf:V(),iP:{value:new THREE.Matrix4()}});
  /* depth of field: rgb the softened picture, a how far out of focus this pixel is */
  const dof=M(`varying vec2 vUv;uniform sampler2D t;uniform float foc,apt,asp,mx;${DEPTH}
float coc(float z){return z>nf.y*.5?0.:clamp(apt*(z-foc)/z,-mx,mx);}
void main(){float z=lz(vUv),c=coc(z),A=0.;vec3 s=min(texture2D(t,vUv).rgb,vec3(12.));float w=1.,m=abs(c);for(int i=0;i<30;i++){float f=sqrt((float(i)+.5)/30.),a=float(i)*2.3999632;vec2 u=vUv+vec2(cos(a)/asp,sin(a))*f*mx;float zz=lz(u),q=coc(zz),r=f*mx;float reach=zz<z-.01?abs(q):min(abs(q),abs(c)+.0004);float k=smoothstep(r-.0012,r+.0004,reach);s+=min(texture2D(t,u).rgb,vec3(12.))*k;w+=k;if(zz<z-.01)A+=k;}
 gl_FragColor=vec4(s/w,clamp(max(smoothstep(.0006,.0022,abs(c)),A/12.),0.,1.));}`,{t:T(),dT:T(),nf:V(),iP:{value:new THREE.Matrix4()},foc:{value:1},apt:{value:.01},asp:{value:1},mx:{value:.012}});
  const out=M(`varying vec2 vUv;uniform sampler2D t,b,aT,fT;uniform float bloom,aoK,dofK,vig,grain,time,sat,con,asp;uniform vec3 lift,gain,halo;uniform vec2 res;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture2D(t,vUv).rgb;vec4 f=texture2D(fT,vUv);c=mix(c,f.rgb,f.a*dofK);
 float a=mix(1.,texture2D(aT,vUv).r,aoK),l=dot(c,vec3(.3,.59,.11));c*=mix(vec3(a),vec3(1.),vec3(.22,.06,.03)*(1.-a))*mix(1.,1.+(1.-a)*.6,smoothstep(.8,2.,l));
 c=min(c,vec3(30.))+texture2D(b,vUv).rgb*halo*bloom;
 vec2 e=(vUv-.5)*vec2(min(asp,1.4),1.);c*=1.-vig*smoothstep(.25,.95,length(e));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 vec3 g=gl_FragColor.rgb;float y=dot(g,vec3(.3,.59,.11));g=mix(vec3(y),g,sat);g=g*gain+lift*(1.-g)*(1.-g);
 gl_FragColor.rgb=linearToOutputTexel(vec4(max(g,0.),1.)).rgb;vec3 s=gl_FragColor.rgb;s=mix(s,s*s*(3.-2.*s),con);
 float gy=dot(s,vec3(.33));s+=(h(gl_FragCoord.xy+fract(time)*917.)+h(gl_FragCoord.yx+fract(time)*331.)-1.)*grain*(1.-abs(gy*2.-1.)*.6);gl_FragColor=vec4(s,1.);}`,
    {t:T(),b:T(),aT:T(),fT:T(),bloom:{value:.1},aoK:{value:.8},dofK:{value:1},vig:{value:.2},grain:{value:.02},time:{value:0},sat:{value:1},con:{value:0},asp:{value:1},lift:{value:new THREE.Vector3()},gain:{value:new THREE.Vector3(1,1,1)},halo:{value:new THREE.Vector3(1,1,1)},res:V()},{toneMapped:true});
  let S=null,W=0,Hh=0;const HF=THREE.HalfFloatType,mk=(w,h,o)=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:HF,depthBuffer:false,...o});
  function free(){if(!S)return;S.depth.dispose();for(const r of [S.main,S.ao,S.ao2,S.dof,...S.mips])r.dispose();S=null;}
  function alloc(w,h,samples){free();const depth=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);S={depth,main:mk(w,h,{samples,depthBuffer:true,depthTexture:depth}),ao:mk(w/2,h/2,{type:THREE.UnsignedByteType}),ao2:mk(w/2,h/2,{type:THREE.UnsignedByteType}),dof:mk(w/2,h/2),mips:[]};let a=w/2,b=h/2;for(let i=0;i<6&&Math.min(a,b)>8;i++){S.mips.push(mk(a,b));a/=2;b/=2;}W=w;Hh=h;}
  const pass=(m,t)=>{q.material=m;renderer.setRenderTarget(t);renderer.render(qs,qc);},sz=new THREE.Vector2();
  return {on:true,look:{},free,
    /* o: {samples, focus (metres), aperture, time} */
    render(o={}){
      renderer.getDrawingBufferSize(sz);const sm=o.samples??4;if(!S||W!==sz.x||Hh!==sz.y||S.main.samples!==sm)alloc(sz.x,sz.y,sm);
      const L=this.look,asp=W/Hh,keep=renderer.autoClear;
      renderer.setRenderTarget(S.main);renderer.clear();renderer.render(scene,camera);renderer.autoClear=false;
      for(const m of [ao,aoBlur,dof]){m.uniforms.dT.value=S.depth;m.uniforms.nf.value.set(camera.near,camera.far);m.uniforms.iP.value.copy(camera.projectionMatrixInverse);}
      const fk=.5/Math.tan(camera.fov*Math.PI/360),aoOn=(L.ao??.8)>0;
      if(aoOn){ao.uniforms.rad.value=.045;ao.uniforms.asp.value=asp;ao.uniforms.rad.value=.045;pass(ao,S.ao);aoBlur.uniforms.t.value=S.ao.texture;aoBlur.uniforms.px.value.set(2/W,2/Hh);pass(aoBlur,S.ao2);}
      const ap=o.aperture??0;if(ap>0){const u=dof.uniforms;u.t.value=S.main.texture;u.foc.value=o.focus||1;u.apt.value=ap*fk;u.asp.value=asp;pass(dof,S.dof);}
      let src=S.main.texture,w=W,h=Hh;S.mips.forEach((r,i)=>{down.uniforms.t.value=src;down.uniforms.px.value.set(1/w,1/h);down.uniforms.first.value=i?0:1;pass(down,r);src=r.texture;w=r.width;h=r.height;});
      for(let i=S.mips.length-1;i>0;i--){up.uniforms.t.value=S.mips[i].texture;up.uniforms.px.value.set(1/S.mips[i].width,1/S.mips[i].height);up.uniforms.k.value=.62;pass(up,S.mips[i-1]);}
      const u=out.uniforms;u.t.value=S.main.texture;u.b.value=S.mips[0].texture;u.aT.value=S.ao2.texture;u.fT.value=S.dof.texture;u.aoK.value=aoOn?L.ao??.8:0;u.dofK.value=ap>0?1:0;u.bloom.value=L.bloom??.1;u.vig.value=L.vig??.15;u.grain.value=L.grain??.018;u.sat.value=L.sat??1;u.con.value=L.con??0;u.asp.value=asp;u.time.value=o.time||0;
      u.lift.value.set(...(L.lift||[0,0,0]));u.gain.value.set(...(L.gain||[1,1,1]));u.halo.value.set(...(L.halo||[1,.96,.92]));pass(out,null);renderer.autoClear=keep;renderer.setRenderTarget(null);
    }};
}
