var N0=Object.defineProperty;var Jh=(i,e)=>()=>(i&&(e=i(i=0)),e);var U0=(i,e)=>{for(var t in e)N0(i,t,{get:e[t],enumerable:!0})};function F0(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function O0(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function ro(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function jp(){let i=ro("canvas");return i.style.display="block",i}function ca(...i){let e="THREE."+i.shift();oo?oo("log",e,...i):console.log(e,...i)}function Qp(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Et(...i){i=Qp(i);let e="THREE."+i.shift();if(oo)oo("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function It(...i){i=Qp(i);let e="THREE."+i.shift();if(oo)oo("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function pr(...i){let e=i.join(" ");e in Af||(Af[e]=!0,Et(...i))}function em(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}function $i(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(si[i&255]+si[i>>8&255]+si[i>>16&255]+si[i>>24&255]+"-"+si[e&255]+si[e>>8&255]+"-"+si[e>>16&15|64]+si[e>>24&255]+"-"+si[t&63|128]+si[t>>8&255]+"-"+si[t>>16&255]+si[t>>24&255]+si[n&255]+si[n>>8&255]+si[n>>16&255]+si[n>>24&255]).toLowerCase()}function Xt(i,e,t){return Math.max(e,Math.min(t,i))}function od(i,e){return(i%e+e)%e}function B0(i,e,t,n,s){return n+(i-e)*(s-n)/(t-e)}function k0(i,e,t){return i!==e?(t-i)/(e-i):0}function ra(i,e,t){return(1-t)*i+t*e}function z0(i,e,t,n){return ra(i,e,1-Math.exp(-t*n))}function H0(i,e=1){return e-Math.abs(od(i,e*2)-e)}function G0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*(3-2*i))}function V0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*i*(i*(i*6-15)+10))}function W0(i,e){return i+Math.floor(Math.random()*(e-i+1))}function X0(i,e){return i+Math.random()*(e-i)}function q0(i){return i*(.5-Math.random())}function Y0(i){i!==void 0&&(Rf=i);let e=Rf+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function K0(i){return i*sa}function Z0(i){return i*xr}function $0(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function J0(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function ad(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function j0(i,e,t,n,s){let r=Math.cos,o=Math.sin,a=r(t/2),l=o(t/2),c=r((e+n)/2),h=o((e+n)/2),u=r((e-n)/2),d=o((e-n)/2),f=r((n-e)/2),g=o((n-e)/2);switch(s){case"XYX":i.set(a*h,l*u,l*d,a*c);break;case"YZY":i.set(l*d,a*h,l*u,a*c);break;case"ZXZ":i.set(l*u,l*d,a*h,a*c);break;case"XZX":i.set(a*h,l*g,l*f,a*c);break;case"YXY":i.set(l*f,a*h,l*g,a*c);break;case"ZYZ":i.set(l*g,l*f,a*h,a*c);break;default:Et("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function mh(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function ld(i,e){if(e.constructor===Float32Array)return i;let t=mh(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function cd(i,e){if(e.constructor===Float32Array)return i;let t=mh(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}function Q0(){let i={enabled:!0,workingColorSpace:ui,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===cn&&(s.r=As(s.r),s.g=As(s.g),s.b=As(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===cn&&(s.r=to(s.r),s.g=to(s.g),s.b=to(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===Gs?la:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[ui]:{primaries:e,whitePoint:n,transfer:la,toXYZ:Pf,fromXYZ:If,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:hn},outputColorSpaceConfig:{drawingBufferColorSpace:hn}},[hn]:{primaries:e,whitePoint:n,transfer:cn,toXYZ:Pf,fromXYZ:If,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:hn}}}),i}function As(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function to(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}function eu(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?sc.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Et("Texture: Unable to serialize Texture."),{})}function iu(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}function uu(i,e,t,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){ur.fromArray(i,r);let a=s.x*Math.abs(ur.x)+s.y*Math.abs(ur.y)+s.z*Math.abs(ur.z),l=e.dot(ur),c=t.dot(ur),h=n.dot(ur);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}function zf(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=$i()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}function Rl(i,e,t,n,s,r){$r.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?($o.x=r*$r.x-s*$r.y,$o.y=s*$r.x+r*$r.y):$o.copy($r),i.copy(e),i.x+=$o.x,i.y+=$o.y,i.applyMatrix4(im)}function mg(i,e,t,n,s,r,o,a){let l;if(e.side===Nn?l=n.intersectTriangle(o,r,s,!0,a):l=n.intersectTriangle(s,r,o,e.side===ls,a),l===null)return null;Fl.copy(a),Fl.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(Fl);return c<t.near||c>t.far?null:{distance:c,point:Fl.clone(),object:i}}function Ol(i,e,t,n,s,r,o,a,l,c){i.getVertexPosition(a,Ll),i.getVertexPosition(l,Dl),i.getVertexPosition(c,Nl);let h=mg(i,e,t,n,Ll,Dl,Nl,Xf);if(h){let u=new F;ws.getBarycoord(Xf,Ll,Dl,Nl,u),s&&(h.uv=ws.getInterpolatedAttribute(s,a,l,c,u,new Re)),r&&(h.uv1=ws.getInterpolatedAttribute(r,a,l,c,u,new Re)),o&&(h.normal=ws.getInterpolatedAttribute(o,a,l,c,u,new F),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let d={a,b:l,c,normal:new F,materialIndex:0};ws.getNormal(Ll,Dl,Nl,d.normal),h.face=d,h.barycoord=u}return h}function Gl(i,e,t,n,s,r,o){let a=i.geometry.attributes.position;if(lc.fromBufferAttribute(a,s),cc.fromBufferAttribute(a,r),t.distanceSqToSegment(lc,cc,_u,tp)>n)return;_u.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(_u);if(!(c<e.near||c>e.far))return{distance:c,point:tp.clone().applyMatrix4(i.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:i}}function rp(i,e,t,n,s,r,o){let a=Iu.distanceSqToPoint(i);if(a<t){let l=new F;Iu.closestPointToPoint(i,l),l.applyMatrix4(n);let c=s.ray.origin.distanceTo(l);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:o})}}function hd(){let i=0,e=0,t=0,n=0;function s(r,o,a,l){i=r,e=a,t=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){s(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,u){let d=(o-r)/c-(a-r)/(c+h)+(a-o)/h,f=(a-o)/h-(l-o)/(h+u)+(l-a)/u;d*=h,f*=h,s(o,a,d,f)},calc:function(r){let o=r*r,a=o*r;return i+e*r+t*o+n*a}}}function lp(i,e,t,n,s){let r=(n-e)*.5,o=(s-t)*.5,a=i*i,l=i*a;return(2*t-2*n+r+o)*l+(-3*t+3*n-2*r-o)*a+r*i+t}function _g(i,e){let t=1-i;return t*t*e}function Mg(i,e){return 2*(1-i)*i*e}function Sg(i,e){return i*i*e}function oa(i,e,t,n){return _g(i,e)+Mg(i,t)+Sg(i,n)}function bg(i,e){let t=1-i;return t*t*t*e}function Eg(i,e){let t=1-i;return 3*t*t*i*e}function Tg(i,e){return 3*(1-i)*i*i*e}function wg(i,e){return i*i*i*e}function aa(i,e,t,n,s){return bg(i,e)+Eg(i,t)+Tg(i,n)+wg(i,s)}function Ag(i,e,t=2){let n=e&&e.length,s=n?e[0]*t:i.length,r=sm(i,0,s,t,!0),o=[];if(!r||r.next===r.prev)return o;let a,l,c;if(n&&(r=Lg(i,e,r,t)),i.length>80*t){a=i[0],l=i[1];let h=a,u=l;for(let d=t;d<s;d+=t){let f=i[d],g=i[d+1];f<a&&(a=f),g<l&&(l=g),f>h&&(h=f),g>u&&(u=g)}c=Math.max(h-a,u-l),c=c!==0?32767/c:0}return Ra(r,o,t,a,l,c,0),o}function sm(i,e,t,n,s){let r;if(s===Vg(i,e,t,n)>0)for(let o=e;o<t;o+=n)r=cp(o/n|0,i[o],i[o+1],r);else for(let o=t-n;o>=e;o-=n)r=cp(o/n|0,i[o],i[o+1],r);return r&&po(r,r.next)&&(Pa(r),r=r.next),r}function _r(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(po(t,t.next)||Bn(t.prev,t,t.next)===0)){if(Pa(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function Ra(i,e,t,n,s,r,o){if(!i)return;!o&&r&&Og(i,n,s,r);let a=i;for(;i.prev!==i.next;){let l=i.prev,c=i.next;if(r?Cg(i,n,s,r):Rg(i)){e.push(l.i,i.i,c.i),Pa(i),i=c.next,a=c.next;continue}if(i=c,i===a){o?o===1?(i=Pg(_r(i),e),Ra(i,e,t,n,s,r,2)):o===2&&Ig(i,e,t,n,s,r):Ra(_r(i),e,t,n,s,r,1);break}}}function Rg(i){let e=i.prev,t=i,n=i.next;if(Bn(e,t,n)>=0)return!1;let s=e.x,r=t.x,o=n.x,a=e.y,l=t.y,c=n.y,h=Math.min(s,r,o),u=Math.min(a,l,c),d=Math.max(s,r,o),f=Math.max(a,l,c),g=n.next;for(;g!==e;){if(g.x>=h&&g.x<=d&&g.y>=u&&g.y<=f&&na(s,a,r,l,o,c,g.x,g.y)&&Bn(g.prev,g,g.next)>=0)return!1;g=g.next}return!0}function Cg(i,e,t,n){let s=i.prev,r=i,o=i.next;if(Bn(s,r,o)>=0)return!1;let a=s.x,l=r.x,c=o.x,h=s.y,u=r.y,d=o.y,f=Math.min(a,l,c),g=Math.min(h,u,d),b=Math.max(a,l,c),m=Math.max(h,u,d),p=Lu(f,g,e,t,n),y=Lu(b,m,e,t,n),_=i.prevZ,M=i.nextZ;for(;_&&_.z>=p&&M&&M.z<=y;){if(_.x>=f&&_.x<=b&&_.y>=g&&_.y<=m&&_!==s&&_!==o&&na(a,h,l,u,c,d,_.x,_.y)&&Bn(_.prev,_,_.next)>=0||(_=_.prevZ,M.x>=f&&M.x<=b&&M.y>=g&&M.y<=m&&M!==s&&M!==o&&na(a,h,l,u,c,d,M.x,M.y)&&Bn(M.prev,M,M.next)>=0))return!1;M=M.nextZ}for(;_&&_.z>=p;){if(_.x>=f&&_.x<=b&&_.y>=g&&_.y<=m&&_!==s&&_!==o&&na(a,h,l,u,c,d,_.x,_.y)&&Bn(_.prev,_,_.next)>=0)return!1;_=_.prevZ}for(;M&&M.z<=y;){if(M.x>=f&&M.x<=b&&M.y>=g&&M.y<=m&&M!==s&&M!==o&&na(a,h,l,u,c,d,M.x,M.y)&&Bn(M.prev,M,M.next)>=0)return!1;M=M.nextZ}return!0}function Pg(i,e){let t=i;do{let n=t.prev,s=t.next.next;!po(n,s)&&om(n,t,t.next,s)&&Ca(n,s)&&Ca(s,n)&&(e.push(n.i,t.i,s.i),Pa(t),Pa(t.next),t=i=s),t=t.next}while(t!==i);return _r(t)}function Ig(i,e,t,n,s,r){let o=i;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&zg(o,a)){let l=am(o,a);o=_r(o,o.next),l=_r(l,l.next),Ra(o,e,t,n,s,r,0),Ra(l,e,t,n,s,r,0);return}a=a.next}o=o.next}while(o!==i)}function Lg(i,e,t,n){let s=[];for(let r=0,o=e.length;r<o;r++){let a=e[r]*n,l=r<o-1?e[r+1]*n:i.length,c=sm(i,a,l,n,!1);c===c.next&&(c.steiner=!0),s.push(kg(c))}s.sort(Dg);for(let r=0;r<s.length;r++)t=Ng(s[r],t);return t}function Dg(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(e.next.y-e.y)/(e.next.x-e.x);t=n-s}return t}function Ng(i,e){let t=Ug(i,e);if(!t)return e;let n=am(t,i);return _r(n,n.next),_r(t,t.next)}function Ug(i,e){let t=e,n=i.x,s=i.y,r=-1/0,o;if(po(i,t))return t;do{if(po(i,t.next))return t.next;if(s<=t.y&&s>=t.next.y&&t.next.y!==t.y){let u=t.x+(s-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(u<=n&&u>r&&(r=u,o=t.x<t.next.x?t:t.next,u===n))return o}t=t.next}while(t!==e);if(!o)return null;let a=o,l=o.x,c=o.y,h=1/0;t=o;do{if(n>=t.x&&t.x>=l&&n!==t.x&&rm(s<c?n:r,s,l,c,s<c?r:n,s,t.x,t.y)){let u=Math.abs(s-t.y)/(n-t.x);Ca(t,i)&&(u<h||u===h&&(t.x>o.x||t.x===o.x&&Fg(o,t)))&&(o=t,h=u)}t=t.next}while(t!==a);return o}function Fg(i,e){return Bn(i.prev,i,e.prev)<0&&Bn(e.next,i,i.next)<0}function Og(i,e,t,n){let s=i;do s.z===0&&(s.z=Lu(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,Bg(s)}function Bg(i){let e,t=1;do{let n=i,s;i=null;let r=null;for(e=0;n;){e++;let o=n,a=0;for(let c=0;c<t&&(a++,o=o.nextZ,!!o);c++);let l=t;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||n.z<=o.z)?(s=n,n=n.nextZ,a--):(s=o,o=o.nextZ,l--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=o}r.nextZ=null,t*=2}while(e>1);return i}function Lu(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function kg(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function rm(i,e,t,n,s,r,o,a){return(s-o)*(e-a)>=(i-o)*(r-a)&&(i-o)*(n-a)>=(t-o)*(e-a)&&(t-o)*(r-a)>=(s-o)*(n-a)}function na(i,e,t,n,s,r,o,a){return!(i===o&&e===a)&&rm(i,e,t,n,s,r,o,a)}function zg(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!Hg(i,e)&&(Ca(i,e)&&Ca(e,i)&&Gg(i,e)&&(Bn(i.prev,i,e.prev)||Bn(i,e.prev,e))||po(i,e)&&Bn(i.prev,i,i.next)>0&&Bn(e.prev,e,e.next)>0)}function Bn(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function po(i,e){return i.x===e.x&&i.y===e.y}function om(i,e,t,n){let s=ql(Bn(i,e,t)),r=ql(Bn(i,e,n)),o=ql(Bn(t,n,i)),a=ql(Bn(t,n,e));return!!(s!==r&&o!==a||s===0&&Xl(i,t,e)||r===0&&Xl(i,n,e)||o===0&&Xl(t,i,n)||a===0&&Xl(t,e,n))}function Xl(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function ql(i){return i>0?1:i<0?-1:0}function Hg(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&om(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function Ca(i,e){return Bn(i.prev,i,i.next)<0?Bn(i,e,i.next)>=0&&Bn(i,i.prev,e)>=0:Bn(i,e,i.prev)<0||Bn(i,i.next,e)<0}function Gg(i,e){let t=i,n=!1,s=(i.x+e.x)/2,r=(i.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function am(i,e){let t=Du(i.i,i.x,i.y),n=Du(e.i,e.x,e.y),s=i.next,r=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function cp(i,e,t,n){let s=Du(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function Pa(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function Du(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Vg(i,e,t,n){let s=0;for(let r=e,o=t-n;r<t;r+=n)s+=(i[o]-i[r])*(i[r+1]+i[o+1]),o=r;return s}function hp(i){let e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function up(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}function Xg(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];t.shapes.push(r.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}function qg(i,e){if(e.shapes=[],Array.isArray(i))for(let t=0,n=i.length;t<n;t++){let s=i[t];e.shapes.push(s.uuid)}else e.shapes.push(i.uuid);return e}function Pr(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(dp(s))s.isRenderTargetTexture?(Et("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(dp(s[0])){let r=[];for(let o=0,a=s.length;o<a;o++)r[o]=s[o].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function ai(i){let e={};for(let t=0;t<i.length;t++){let n=Pr(i[t]);for(let s in n)e[s]=n[s]}return e}function dp(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function Yg(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function ud(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:zt.workingColorSpace}function Js(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function ia(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}function $g(i){function e(s,r){return i[s]-i[r]}let t=i.length,n=new Array(t);for(let s=0;s!==t;++s)n[s]=s;return n.sort(e),n}function fp(i,e,t){let n=i.length,s=new i.constructor(n);for(let r=0,o=0;o!==n;++r){let a=t[r]*e;for(let l=0;l!==e;++l)s[o++]=i[a+l]}return s}function Jg(i,e,t,n){let s=1,r=i[0];for(;r!==void 0&&r[n]===void 0;)r=i[s++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(e.push(r.time),t.push(...o)),r=i[s++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(e.push(r.time),o.toArray(t,t.length)),r=i[s++];while(r!==void 0);else do o=r[n],o!==void 0&&(e.push(r.time),t.push(o)),r=i[s++];while(r!==void 0)}function lm(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function jg(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function Qg(i,e,t,n,s){let r=(i-e)/(s-e);for(let o=0;o<8;o++){let a=lm(r,e,t,n,s)-i;if(Math.abs(a)<1e-10)break;let l=jg(r,e,t,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}function pp(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function mp(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}function ex(i){switch(i.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return Us;case"vector":case"vector2":case"vector3":case"vector4":return nr;case"color":return Da;case"quaternion":return Fs;case"bool":case"boolean":return Ns;case"string":return Os}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+i)}function tx(i){if(i.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");let e=ex(i.type);if(i.times===void 0){let n=[],s=[];Jg(i.keys,n,s,"value"),i.times=n,i.values=s}let t;return e.parse!==void 0?t=e.parse(i):t=new e(i.name,i.times,i.values,i.interpolation),ia(i.settings)&&(t.settings={inTangents:Js(i.settings.inTangents,Float32Array),outTangents:Js(i.settings.outTangents,Float32Array)}),t}function gp(i){try{let e=i.slice(i.indexOf(":")+1);return new URL(e).protocol==="blob:"}catch{return!1}}function nx(){this._document.hidden===!1&&this.reset()}function Sp(i,e){return i.distance-e.distance}function zu(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){let r=i.children;for(let o=0,a=r.length;o<a;o++)zu(r[o],e,t,!0)}}function pd(i,e,t,n){let s=ux(n);switch(t){case ju:return i*e;case Uc:return i*e/s.components*s.byteLength;case Fc:return i*e/s.components*s.byteLength;case sr:return i*e*2/s.components*s.byteLength;case Oc:return i*e*2/s.components*s.byteLength;case Qu:return i*e*3/s.components*s.byteLength;case xi:return i*e*4/s.components*s.byteLength;case Bc:return i*e*4/s.components*s.byteLength;case Ka:case Za:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case $a:case Ja:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case zc:case Gc:return Math.max(i,16)*Math.max(e,8)/4;case kc:case Hc:return Math.max(i,8)*Math.max(e,8)/2;case Vc:case Wc:case qc:case Yc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Xc:case ja:case Kc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Zc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case $c:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Jc:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case jc:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case Qc:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case eh:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case th:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case nh:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case ih:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case sh:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case rh:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case oh:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case ah:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case lh:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case ch:case hh:case uh:return Math.ceil(i/4)*Math.ceil(e/4)*16;case dh:case fh:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Qa:case ph:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function ux(i){switch(i){case oi:case Ku:return{byteLength:1,components:1};case Eo:case Zu:case Hn:return{byteLength:2,components:1};case Dc:case Nc:return{byteLength:2,components:4};case Ki:case Lc:case Si:return{byteLength:4,components:1};case $u:case Ju:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}var wc,bp,Gu,Ep,Tr,Tp,_o,ls,Nn,An,ei,Mo,qn,Vu,Wu,Ac,Pi,wp,Ap,Rp,Cp,wr,Pp,Ip,Lp,Xu,qu,za,Dp,Ha,Np,Up,Fp,Op,Bp,kp,Jl,jl,Ql,no,ec,tc,nc,ic,Rc,zp,Hp,cs,Ga,Va,Wa,Ar,Xa,qa,Ya,wu,Gp,Yu,Rr,So,Cc,Pc,Kn,wi,io,Dn,Ic,Cr,Xn,bo,Ii,oi,Ku,Zu,Eo,Lc,Ki,Si,Hn,Dc,Nc,Hs,$u,Ju,ju,Qu,xi,Rs,Zi,Uc,Fc,sr,Oc,Bc,Ka,Za,$a,Ja,kc,zc,Hc,Gc,Vc,Wc,Xc,qc,Yc,ja,Kc,Zc,$c,Jc,jc,Qc,eh,th,nh,ih,sh,rh,oh,ah,lh,ch,hh,uh,dh,fh,Qa,ph,mr,gr,Zl,Au,Ru,Cu,Pu,Vp,ed,el,To,Wp,wo,Xp,Gs,hn,ui,la,cn,$l,qp,Yp,Kp,Zp,td,$p,Jp,nd,id,sd,rd,Ai,so,Af,oo,tm,ns,si,Rf,sa,xr,gh,Re,bn,F,jh,Cf,Ft,Qh,Pf,If,zt,Or,sc,eg,ao,tg,tu,Zn,un,rc,En,ha,oc,ut,Br,zi,ng,ig,qs,vl,vi,Lf,Df,pi,lo,sg,Nf,kr,_s,_l,Xo,rg,og,Uf,Ff,Of,Bf,ag,zr,nu,dn,yt,lg,co,nm,Ys,Ml,rt,ri,ua,Cs,Hi,Ms,su,Ss,Hr,Gr,kf,ru,ou,au,lu,cu,hu,ws,$n,bs,Gi,Sl,Vr,Wr,Xr,Ks,Zs,hr,qo,bl,El,ur,Yn,Tl,cg,Ln,da,fa,Ot,hg,Yo,du,mi,ug,Ti,fu,qr,_i,Ko,Qn,en,yr,hi,js,pu,dg,fg,Vi,pg,ni,Wi,Yr,Zo,Kr,Zr,$r,$o,im,wl,Jo,Al,Hf,mu,Gf,is,Es,gu,Cl,Pl,Qs,Gt,Vf,dr,Il,Wf,Ll,Dl,Nl,xu,Ul,Xf,Fl,me,jo,qf,Yf,gg,Kf,Bl,yu,Zf,vu,pa,ho,ss,$f,xg,ma,Ps,Jr,Jf,kl,jf,yg,Qo,ea,Ri,fr,vg,zl,er,Qf,ac,uo,lc,cc,ep,ta,Hl,_u,tp,vr,np,ip,ga,xa,Ci,sp,Iu,Vl,Wl,Xi,ya,di,qi,va,_a,Tt,Ma,rs,Bt,Is,hc,Mi,fo,uc,op,ap,Mu,Su,bu,Ls,Sa,dc,ba,fc,Ea,Ta,wa,pc,mc,Aa,Yi,Nu,es,Mr,Wg,Sr,Zt,mo,Tn,Ds,tr,ii,Kg,Zg,mn,go,Sn,tn,Ia,La,gc,xc,os,yc,vc,_c,Mc,gi,Ns,Da,Us,Sc,Fs,Os,nr,Na,ts,bc,cm,as,Ts,Uu,xo,jr,Ec,Ua,br,Fa,Eu,xp,yp,yo,Yl,Kl,Qi,Oa,$s,vp,_p,Wn,Fu,Bs,Ou,wn,ks,Bu,ir,zs,Tu,Ba,Qr,eo,vo,Tc,ka,dd,ix,fd,sx,rx,ox,ax,lx,cx,hx,ku,Mn,DM,Mp,Er,Hu,md=Jh(()=>{wc="187",bp=0,Gu=1,Ep=2,Tr=1,Tp=2,_o=3,ls=0,Nn=1,An=2,ei=0,Mo=1,qn=2,Vu=3,Wu=4,Ac=5,Pi=100,wp=101,Ap=102,Rp=103,Cp=104,wr=200,Pp=201,Ip=202,Lp=203,Xu=204,qu=205,za=206,Dp=207,Ha=208,Np=209,Up=210,Fp=211,Op=212,Bp=213,kp=214,Jl=0,jl=1,Ql=2,no=3,ec=4,tc=5,nc=6,ic=7,Rc=0,zp=1,Hp=2,cs=0,Ga=1,Va=2,Wa=3,Ar=4,Xa=5,qa=6,Ya=7,wu="attached",Gp="detached",Yu=300,Rr=301,So=302,Cc=303,Pc=304,Kn=1e3,wi=1001,io=1002,Dn=1003,Ic=1004,Cr=1005,Xn=1006,bo=1007,Ii=1008,oi=1009,Ku=1010,Zu=1011,Eo=1012,Lc=1013,Ki=1014,Si=1015,Hn=1016,Dc=1017,Nc=1018,Hs=1020,$u=35902,Ju=35899,ju=1021,Qu=1022,xi=1023,Rs=1026,Zi=1027,Uc=1028,Fc=1029,sr=1030,Oc=1031,Bc=1033,Ka=33776,Za=33777,$a=33778,Ja=33779,kc=35840,zc=35841,Hc=35842,Gc=35843,Vc=36196,Wc=37492,Xc=37496,qc=37488,Yc=37489,ja=37490,Kc=37491,Zc=37808,$c=37809,Jc=37810,jc=37811,Qc=37812,eh=37813,th=37814,nh=37815,ih=37816,sh=37817,rh=37818,oh=37819,ah=37820,lh=37821,ch=36492,hh=36494,uh=36495,dh=36283,fh=36284,Qa=36285,ph=36286,mr=2300,gr=2301,Zl=2302,Au=2303,Ru=2400,Cu=2401,Pu=2402,Vp=2500,ed=0,el=1,To=2,Wp=3200,wo=0,Xp=1,Gs="",hn="srgb",ui="srgb-linear",la="linear",cn="srgb",$l=7680,qp=519,Yp=512,Kp=513,Zp=514,td=515,$p=516,Jp=517,nd=518,id=519,sd=35044,rd="300 es",Ai=2e3,so=2001;Af={},oo=null;tm={[Jl]:Jl,[Ql]:nc,[ec]:ec,[no]:tc,[jl]:jl,[nc]:Ql,[ic]:ic,[tc]:no},ns=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}},si=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Rf=1234567,sa=Math.PI/180,xr=180/Math.PI;gh={DEG2RAD:sa,RAD2DEG:xr,generateUUID:$i,clamp:Xt,euclideanModulo:od,mapLinear:B0,inverseLerp:k0,lerp:ra,damp:z0,pingpong:H0,smoothstep:G0,smootherstep:V0,randInt:W0,randFloat:X0,randFloatSpread:q0,seededRandom:Y0,degToRad:K0,radToDeg:Z0,isPowerOfTwo:$0,ceilPowerOfTwo:J0,floorPowerOfTwo:ad,setQuaternionFromProperEuler:j0,normalize:cd,denormalize:ld},Re=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Xt(this.x,e.x,t.x),this.y=Xt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Xt(this.x,e,t),this.y=Xt(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Xt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*s+e.x,this.y=r*s+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},bn=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,o,a){let l=n[s+0],c=n[s+1],h=n[s+2],u=n[s+3],d=r[o+0],f=r[o+1],g=r[o+2],b=r[o+3];if(u!==b||l!==d||c!==f||h!==g){let m=l*d+c*f+h*g+u*b;m<0&&(d=-d,f=-f,g=-g,b=-b,m=-m);let p=1-a;if(m<.9995){let y=Math.acos(m),_=Math.sin(y);p=Math.sin(p*y)/_,a=Math.sin(a*y)/_,l=l*p+d*a,c=c*p+f*a,h=h*p+g*a,u=u*p+b*a}else{l=l*p+d*a,c=c*p+f*a,h=h*p+g*a,u=u*p+b*a;let y=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=y,c*=y,h*=y,u*=y}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,s,r,o){let a=n[s],l=n[s+1],c=n[s+2],h=n[s+3],u=r[o],d=r[o+1],f=r[o+2],g=r[o+3];return e[t]=a*g+h*u+l*f-c*d,e[t+1]=l*g+h*d+c*u-a*f,e[t+2]=c*g+h*f+a*d-l*u,e[t+3]=h*g-a*u-l*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(s/2),u=a(r/2),d=l(n/2),f=l(s/2),g=l(r/2);switch(o){case"XYZ":this._x=d*h*u+c*f*g,this._y=c*f*u-d*h*g,this._z=c*h*g+d*f*u,this._w=c*h*u-d*f*g;break;case"YXZ":this._x=d*h*u+c*f*g,this._y=c*f*u-d*h*g,this._z=c*h*g-d*f*u,this._w=c*h*u+d*f*g;break;case"ZXY":this._x=d*h*u-c*f*g,this._y=c*f*u+d*h*g,this._z=c*h*g+d*f*u,this._w=c*h*u-d*f*g;break;case"ZYX":this._x=d*h*u-c*f*g,this._y=c*f*u+d*h*g,this._z=c*h*g-d*f*u,this._w=c*h*u+d*f*g;break;case"YZX":this._x=d*h*u+c*f*g,this._y=c*f*u+d*h*g,this._z=c*h*g-d*f*u,this._w=c*h*u-d*f*g;break;case"XZY":this._x=d*h*u-c*f*g,this._y=c*f*u-d*h*g,this._z=c*h*g+d*f*u,this._w=c*h*u+d*f*g;break;default:Et("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],h=t[6],u=t[10],d=n+a+u;if(d>0){let f=.5/Math.sqrt(d+1);this._w=.25/f,this._x=(h-l)*f,this._y=(r-c)*f,this._z=(o-s)*f}else if(n>a&&n>u){let f=2*Math.sqrt(1+n-a-u);this._w=(h-l)/f,this._x=.25*f,this._y=(s+o)/f,this._z=(r+c)/f}else if(a>u){let f=2*Math.sqrt(1+a-n-u);this._w=(r-c)/f,this._x=(s+o)/f,this._y=.25*f,this._z=(l+h)/f}else{let f=2*Math.sqrt(1+u-n-a);this._w=(o-s)/f,this._x=(r+c)/f,this._y=(l+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Xt(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+o*a+s*c-r*l,this._y=s*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-s*a,this._w=o*h-n*a-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=this.dot(e);a<0&&(n=-n,s=-s,r=-r,o=-o,a=-a);let l=1-t;if(a<.9995){let c=Math.acos(a),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},F=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Cf.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Cf.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*s-a*n),h=2*(a*t-r*s),u=2*(r*n-o*t);return this.x=t+l*c+o*u-a*h,this.y=n+l*h+a*c-r*u,this.z=s+l*u+r*h-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Xt(this.x,e.x,t.x),this.y=Xt(this.y,e.y,t.y),this.z=Xt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Xt(this.x,e,t),this.y=Xt(this.y,e,t),this.z=Xt(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=s*l-r*a,this.y=r*o-n*l,this.z=n*a-s*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return jh.copy(this).projectOnVector(e),this.sub(jh)}reflect(e){return this.sub(jh.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Xt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},jh=new F,Cf=new bn,Ft=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c)}set(e,t,n,s,r,o,a,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=a,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],u=n[7],d=n[2],f=n[5],g=n[8],b=s[0],m=s[3],p=s[6],y=s[1],_=s[4],M=s[7],A=s[2],C=s[5],v=s[8];return r[0]=o*b+a*y+l*A,r[3]=o*m+a*_+l*C,r[6]=o*p+a*M+l*v,r[1]=c*b+h*y+u*A,r[4]=c*m+h*_+u*C,r[7]=c*p+h*M+u*v,r[2]=d*b+f*y+g*A,r[5]=d*m+f*_+g*C,r[8]=d*p+f*M+g*v,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8];return t*o*h-t*a*c-n*r*h+n*a*l+s*r*c-s*o*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=h*o-a*c,d=a*l-h*r,f=c*r-o*l,g=t*u+n*d+s*f;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let b=1/g;return e[0]=u*b,e[1]=(s*c-h*n)*b,e[2]=(a*n-s*o)*b,e[3]=d*b,e[4]=(h*t-s*l)*b,e[5]=(s*r-a*t)*b,e[6]=f*b,e[7]=(n*l-c*t)*b,e[8]=(o*t-n*r)*b,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-s*c,s*l,-s*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return pr("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Qh.makeScale(e,t)),this}rotate(e){return pr("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Qh.makeRotation(-e)),this}translate(e,t){return pr("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Qh.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Qh=new Ft,Pf=new Ft().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),If=new Ft().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);zt=Q0();sc=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Or===void 0&&(Or=ro("canvas")),Or.width=e.width,Or.height=e.height;let s=Or.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Or}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=ro("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=As(r[o]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(As(t[n]/255)*255):t[n]=As(t[n]);return{data:t,width:e.width,height:e.height}}else return Et("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},eg=0,ao=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:eg++}),this.uuid=$i(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(eu(s[o].image)):r.push(eu(s[o]))}else r=eu(s);n.url=r}return t||(e.images[this.uuid]=n),n}};tg=0,tu=new F,Zn=class i extends ns{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=wi,s=wi,r=Xn,o=Ii,a=xi,l=oi,c=i.DEFAULT_ANISOTROPY,h=Gs){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:tg++}),this.uuid=$i(),this.name="",this.source=new ao(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Re(0,0),this.repeat=new Re(1,1),this.center=new Re(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ft,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(tu).x}get height(){return this.source.getSize(tu).y}get depth(){return this.source.getSize(tu).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){Et(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Et(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Yu)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Kn:e.x=e.x-Math.floor(e.x);break;case wi:e.x=e.x<0?0:1;break;case io:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Kn:e.y=e.y-Math.floor(e.y);break;case wi:e.y=e.y<0?0:1;break;case io:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Zn.DEFAULT_IMAGE=null;Zn.DEFAULT_MAPPING=Yu;Zn.DEFAULT_ANISOTROPY=1;un=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,c=l[0],h=l[4],u=l[8],d=l[1],f=l[5],g=l[9],b=l[2],m=l[6],p=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-b)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+b)<.1&&Math.abs(g+m)<.1&&Math.abs(c+f+p-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let _=(c+1)/2,M=(f+1)/2,A=(p+1)/2,C=(h+d)/4,v=(u+b)/4,T=(g+m)/4;return _>M&&_>A?_<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(_),s=C/n,r=v/n):M>A?M<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(M),n=C/s,r=T/s):A<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(A),n=v/r,s=T/r),this.set(n,s,r,t),this}let y=Math.sqrt((m-g)*(m-g)+(u-b)*(u-b)+(d-h)*(d-h));return Math.abs(y)<.001&&(y=1),this.x=(m-g)/y,this.y=(u-b)/y,this.z=(d-h)/y,this.w=Math.acos((c+f+p-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Xt(this.x,e.x,t.x),this.y=Xt(this.y,e.y,t.y),this.z=Xt(this.z,e.z,t.z),this.w=Xt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Xt(this.x,e,t),this.y=Xt(this.y,e,t),this.z=Xt(this.z,e,t),this.w=Xt(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},rc=class extends ns{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Xn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new un(0,0,e,t),this.scissorTest=!1,this.viewport=new un(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new Zn({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Xn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new ao(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},En=class extends rc{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},ha=class extends Zn{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Dn,this.minFilter=Dn,this.wrapR=wi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},oc=class extends Zn{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Dn,this.minFilter=Dn,this.wrapR=wi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},ut=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,o,a,l,c,h,u,d,f,g,b,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c,h,u,d,f,g,b,m)}set(e,t,n,s,r,o,a,l,c,h,u,d,f,g,b,m){let p=this.elements;return p[0]=e,p[4]=t,p[8]=n,p[12]=s,p[1]=r,p[5]=o,p[9]=a,p[13]=l,p[2]=c,p[6]=h,p[10]=u,p[14]=d,p[3]=f,p[7]=g,p[11]=b,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/Br.setFromMatrixColumn(e,0).length(),r=1/Br.setFromMatrixColumn(e,1).length(),o=1/Br.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(e.order==="XYZ"){let d=o*h,f=o*u,g=a*h,b=a*u;t[0]=l*h,t[4]=-l*u,t[8]=c,t[1]=f+g*c,t[5]=d-b*c,t[9]=-a*l,t[2]=b-d*c,t[6]=g+f*c,t[10]=o*l}else if(e.order==="YXZ"){let d=l*h,f=l*u,g=c*h,b=c*u;t[0]=d+b*a,t[4]=g*a-f,t[8]=o*c,t[1]=o*u,t[5]=o*h,t[9]=-a,t[2]=f*a-g,t[6]=b+d*a,t[10]=o*l}else if(e.order==="ZXY"){let d=l*h,f=l*u,g=c*h,b=c*u;t[0]=d-b*a,t[4]=-o*u,t[8]=g+f*a,t[1]=f+g*a,t[5]=o*h,t[9]=b-d*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){let d=o*h,f=o*u,g=a*h,b=a*u;t[0]=l*h,t[4]=g*c-f,t[8]=d*c+b,t[1]=l*u,t[5]=b*c+d,t[9]=f*c-g,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){let d=o*l,f=o*c,g=a*l,b=a*c;t[0]=l*h,t[4]=b-d*u,t[8]=g*u+f,t[1]=u,t[5]=o*h,t[9]=-a*h,t[2]=-c*h,t[6]=f*u+g,t[10]=d-b*u}else if(e.order==="XZY"){let d=o*l,f=o*c,g=a*l,b=a*c;t[0]=l*h,t[4]=-u,t[8]=c*h,t[1]=d*u+b,t[5]=o*h,t[9]=f*u-g,t[2]=g*u-f,t[6]=a*h,t[10]=b*u+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(ng,e,ig)}lookAt(e,t,n){let s=this.elements;return vi.subVectors(e,t),vi.lengthSq()===0&&(vi.z=1),vi.normalize(),qs.crossVectors(n,vi),qs.lengthSq()===0&&(Math.abs(n.z)===1?vi.x+=1e-4:vi.z+=1e-4,vi.normalize(),qs.crossVectors(n,vi)),qs.normalize(),vl.crossVectors(vi,qs),s[0]=qs.x,s[4]=vl.x,s[8]=vi.x,s[1]=qs.y,s[5]=vl.y,s[9]=vi.y,s[2]=qs.z,s[6]=vl.z,s[10]=vi.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],u=n[5],d=n[9],f=n[13],g=n[2],b=n[6],m=n[10],p=n[14],y=n[3],_=n[7],M=n[11],A=n[15],C=s[0],v=s[4],T=s[8],U=s[12],S=s[1],P=s[5],R=s[9],z=s[13],N=s[2],V=s[6],j=s[10],Y=s[14],ye=s[3],Q=s[7],fe=s[11],he=s[15];return r[0]=o*C+a*S+l*N+c*ye,r[4]=o*v+a*P+l*V+c*Q,r[8]=o*T+a*R+l*j+c*fe,r[12]=o*U+a*z+l*Y+c*he,r[1]=h*C+u*S+d*N+f*ye,r[5]=h*v+u*P+d*V+f*Q,r[9]=h*T+u*R+d*j+f*fe,r[13]=h*U+u*z+d*Y+f*he,r[2]=g*C+b*S+m*N+p*ye,r[6]=g*v+b*P+m*V+p*Q,r[10]=g*T+b*R+m*j+p*fe,r[14]=g*U+b*z+m*Y+p*he,r[3]=y*C+_*S+M*N+A*ye,r[7]=y*v+_*P+M*V+A*Q,r[11]=y*T+_*R+M*j+A*fe,r[15]=y*U+_*z+M*Y+A*he,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],h=e[2],u=e[6],d=e[10],f=e[14],g=e[3],b=e[7],m=e[11],p=e[15],y=l*f-c*d,_=a*f-c*u,M=a*d-l*u,A=o*f-c*h,C=o*d-l*h,v=o*u-a*h;return t*(b*y-m*_+p*M)-n*(g*y-m*A+p*C)+s*(g*_-b*A+p*v)-r*(g*M-b*C+m*v)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],o=e[5],a=e[9],l=e[2],c=e[6],h=e[10];return t*(o*h-a*c)-n*(r*h-a*l)+s*(r*c-o*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=e[9],d=e[10],f=e[11],g=e[12],b=e[13],m=e[14],p=e[15],y=t*a-n*o,_=t*l-s*o,M=t*c-r*o,A=n*l-s*a,C=n*c-r*a,v=s*c-r*l,T=h*b-u*g,U=h*m-d*g,S=h*p-f*g,P=u*m-d*b,R=u*p-f*b,z=d*p-f*m,N=y*z-_*R+M*P+A*S-C*U+v*T;if(N===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let V=1/N;return e[0]=(a*z-l*R+c*P)*V,e[1]=(s*R-n*z-r*P)*V,e[2]=(b*v-m*C+p*A)*V,e[3]=(d*C-u*v-f*A)*V,e[4]=(l*S-o*z-c*U)*V,e[5]=(t*z-s*S+r*U)*V,e[6]=(m*M-g*v-p*_)*V,e[7]=(h*v-d*M+f*_)*V,e[8]=(o*R-a*S+c*T)*V,e[9]=(n*S-t*R-r*T)*V,e[10]=(g*C-b*M+p*y)*V,e[11]=(u*M-h*C-f*y)*V,e[12]=(a*U-o*P-l*T)*V,e[13]=(t*P-n*U+s*T)*V,e[14]=(b*_-g*A-m*y)*V,e[15]=(h*A-u*_+d*y)*V,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,o=e.x,a=e.y,l=e.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-s*l,c*l+s*a,0,c*a+s*l,h*a+n,h*l-s*o,0,c*l-s*a,h*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,o){return this.set(1,n,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,h=o+o,u=a+a,d=r*c,f=r*h,g=r*u,b=o*h,m=o*u,p=a*u,y=l*c,_=l*h,M=l*u,A=n.x,C=n.y,v=n.z;return s[0]=(1-(b+p))*A,s[1]=(f+M)*A,s[2]=(g-_)*A,s[3]=0,s[4]=(f-M)*C,s[5]=(1-(d+p))*C,s[6]=(m+y)*C,s[7]=0,s[8]=(g+_)*v,s[9]=(m-y)*v,s[10]=(1-(d+b))*v,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let o=Br.set(s[0],s[1],s[2]).length(),a=Br.set(s[4],s[5],s[6]).length(),l=Br.set(s[8],s[9],s[10]).length();r<0&&(o=-o),zi.copy(this);let c=1/o,h=1/a,u=1/l;return zi.elements[0]*=c,zi.elements[1]*=c,zi.elements[2]*=c,zi.elements[4]*=h,zi.elements[5]*=h,zi.elements[6]*=h,zi.elements[8]*=u,zi.elements[9]*=u,zi.elements[10]*=u,t.setFromRotationMatrix(zi),n.x=o,n.y=a,n.z=l,this}makePerspective(e,t,n,s,r,o,a=Ai,l=!1){let c=this.elements,h=2*r/(t-e),u=2*r/(n-s),d=(t+e)/(t-e),f=(n+s)/(n-s),g,b;if(l)g=r/(o-r),b=o*r/(o-r);else if(a===Ai)g=-(o+r)/(o-r),b=-2*o*r/(o-r);else if(a===so)g=-o/(o-r),b=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=b,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,o,a=Ai,l=!1){let c=this.elements,h=2/(t-e),u=2/(n-s),d=-(t+e)/(t-e),f=-(n+s)/(n-s),g,b;if(l)g=1/(o-r),b=o/(o-r);else if(a===Ai)g=-2/(o-r),b=-(o+r)/(o-r);else if(a===so)g=-1/(o-r),b=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=g,c[14]=b,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Br=new F,zi=new ut,ng=new F(0,0,0),ig=new F(1,1,1),qs=new F,vl=new F,vi=new F,Lf=new ut,Df=new bn,pi=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],h=s[9],u=s[2],d=s[6],f=s[10];switch(t){case"XYZ":this._y=Math.asin(Xt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Xt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Xt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Xt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Xt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-Xt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,f),this._y=0);break;default:Et("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Lf.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Lf,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Df.setFromEuler(this),this.setFromQuaternion(Df,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};pi.DEFAULT_ORDER="XYZ";lo=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},sg=0,Nf=new F,kr=new bn,_s=new ut,_l=new F,Xo=new F,rg=new F,og=new bn,Uf=new F(1,0,0),Ff=new F(0,1,0),Of=new F(0,0,1),Bf={type:"added"},ag={type:"removed"},zr={type:"childadded",child:null},nu={type:"childremoved",child:null},dn=class i extends ns{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:sg++}),this.uuid=$i(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new F,t=new pi,n=new bn,s=new F(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ut},normalMatrix:{value:new Ft}}),this.matrix=new ut,this.matrixWorld=new ut,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new lo,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return kr.setFromAxisAngle(e,t),this.quaternion.multiply(kr),this}rotateOnWorldAxis(e,t){return kr.setFromAxisAngle(e,t),this.quaternion.premultiply(kr),this}rotateX(e){return this.rotateOnAxis(Uf,e)}rotateY(e){return this.rotateOnAxis(Ff,e)}rotateZ(e){return this.rotateOnAxis(Of,e)}translateOnAxis(e,t){return Nf.copy(e).applyQuaternion(this.quaternion),this.position.add(Nf.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Uf,e)}translateY(e){return this.translateOnAxis(Ff,e)}translateZ(e){return this.translateOnAxis(Of,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(_s.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?_l.copy(e):_l.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Xo.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?_s.lookAt(Xo,_l,this.up):_s.lookAt(_l,Xo,this.up),this.quaternion.setFromRotationMatrix(_s),s&&(_s.extractRotation(s.matrixWorld),kr.setFromRotationMatrix(_s),this.quaternion.premultiply(kr.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(It("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Bf),zr.child=e,this.dispatchEvent(zr),zr.child=null):It("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(ag),nu.child=e,this.dispatchEvent(nu),nu.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),_s.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),_s.multiply(e.parent.matrixWorld)),e.applyMatrix4(_s),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Bf),zr.child=e,this.dispatchEvent(zr),zr.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Xo,e,rg),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Xo,og,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let u=l[c];r(e.shapes,u)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));s.material=a}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];s.animations.push(r(e.animations,l))}}if(t){let a=o(e.geometries),l=o(e.materials),c=o(e.textures),h=o(e.images),u=o(e.shapes),d=o(e.skeletons),f=o(e.animations),g=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),f.length>0&&(n.animations=f),g.length>0&&(n.nodes=g)}return n.object=s,n;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};dn.DEFAULT_UP=new F(0,1,0);dn.DEFAULT_MATRIX_AUTO_UPDATE=!0;dn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;yt=class extends dn{constructor(){super(),this.isGroup=!0,this.type="Group"}},lg={type:"move"},co=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new yt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new yt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new F,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new F),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new yt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new F,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new F,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){o=!0;for(let b of e.hand.values()){let m=t.getJointPose(b,n),p=this._getHandJoint(c,b);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=h.position.distanceTo(u.position),f=.02,g=.005;c.inputState.pinching&&d>f+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=f-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));a!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.quaternion,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(lg)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new yt;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},nm={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ys={h:0,s:0,l:0},Ml={h:0,s:0,l:0};rt=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=hn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,zt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=zt.workingColorSpace){return this.r=e,this.g=t,this.b=n,zt.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=zt.workingColorSpace){if(e=od(e,1),t=Xt(t,0,1),n=Xt(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=iu(o,r,e+1/3),this.g=iu(o,r,e),this.b=iu(o,r,e-1/3)}return zt.colorSpaceToWorking(this,s),this}setStyle(e,t=hn){function n(r){r!==void 0&&parseFloat(r)<1&&Et("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:Et("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);Et("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=hn){let n=nm[e.toLowerCase()];return n!==void 0?this.setHex(n,t):Et("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=As(e.r),this.g=As(e.g),this.b=As(e.b),this}copyLinearToSRGB(e){return this.r=to(e.r),this.g=to(e.g),this.b=to(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=hn){return zt.workingToColorSpace(ri.copy(this),e),Math.round(Xt(ri.r*255,0,255))*65536+Math.round(Xt(ri.g*255,0,255))*256+Math.round(Xt(ri.b*255,0,255))}getHexString(e=hn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=zt.workingColorSpace){zt.workingToColorSpace(ri.copy(this),t);let n=ri.r,s=ri.g,r=ri.b,o=Math.max(n,s,r),a=Math.min(n,s,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let u=o-a;switch(c=h<=.5?u/(o+a):u/(2-o-a),o){case n:l=(s-r)/u+(s<r?6:0);break;case s:l=(r-n)/u+2;break;case r:l=(n-s)/u+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=zt.workingColorSpace){return zt.workingToColorSpace(ri.copy(this),t),e.r=ri.r,e.g=ri.g,e.b=ri.b,e}getStyle(e=hn){zt.workingToColorSpace(ri.copy(this),e);let t=ri.r,n=ri.g,s=ri.b;return e!==hn?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Ys),this.setHSL(Ys.h+e,Ys.s+t,Ys.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Ys),e.getHSL(Ml);let n=ra(Ys.h,Ml.h,t),s=ra(Ys.s,Ml.s,t),r=ra(Ys.l,Ml.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},ri=new rt;rt.NAMES=nm;ua=class i{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new rt(e),this.density=t}clone(){return new i(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}},Cs=class extends dn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new pi,this.environmentIntensity=1,this.environmentRotation=new pi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Hi=new F,Ms=new F,su=new F,Ss=new F,Hr=new F,Gr=new F,kf=new F,ru=new F,ou=new F,au=new F,lu=new un,cu=new un,hu=new un,ws=class i{constructor(e=new F,t=new F,n=new F){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),Hi.subVectors(e,t),s.cross(Hi);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){Hi.subVectors(s,t),Ms.subVectors(n,t),su.subVectors(e,t);let o=Hi.dot(Hi),a=Hi.dot(Ms),l=Hi.dot(su),c=Ms.dot(Ms),h=Ms.dot(su),u=o*c-a*a;if(u===0)return r.set(0,0,0),null;let d=1/u,f=(c*l-a*h)*d,g=(o*h-a*l)*d;return r.set(1-f-g,g,f)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,Ss)===null?!1:Ss.x>=0&&Ss.y>=0&&Ss.x+Ss.y<=1}static getInterpolation(e,t,n,s,r,o,a,l){return this.getBarycoord(e,t,n,s,Ss)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Ss.x),l.addScaledVector(o,Ss.y),l.addScaledVector(a,Ss.z),l)}static getInterpolatedAttribute(e,t,n,s,r,o){return lu.setScalar(0),cu.setScalar(0),hu.setScalar(0),lu.fromBufferAttribute(e,t),cu.fromBufferAttribute(e,n),hu.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(lu,r.x),o.addScaledVector(cu,r.y),o.addScaledVector(hu,r.z),o}static isFrontFacing(e,t,n,s){return Hi.subVectors(n,t),Ms.subVectors(e,t),Hi.cross(Ms).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Hi.subVectors(this.c,this.b),Ms.subVectors(this.a,this.b),Hi.cross(Ms).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,o,a;Hr.subVectors(s,n),Gr.subVectors(r,n),ru.subVectors(e,n);let l=Hr.dot(ru),c=Gr.dot(ru);if(l<=0&&c<=0)return t.copy(n);ou.subVectors(e,s);let h=Hr.dot(ou),u=Gr.dot(ou);if(h>=0&&u<=h)return t.copy(s);let d=l*u-h*c;if(d<=0&&l>=0&&h<=0&&l-h>0)return o=l/(l-h),t.copy(n).addScaledVector(Hr,o);au.subVectors(e,r);let f=Hr.dot(au),g=Gr.dot(au);if(g>=0&&f<=g)return t.copy(r);let b=f*c-l*g;if(b<=0&&c>=0&&g<=0)return a=c/(c-g),t.copy(n).addScaledVector(Gr,a);let m=h*g-f*u;if(m<=0&&u-h>=0&&f-g>=0)return kf.subVectors(r,s),a=(u-h)/(u-h+(f-g)),t.copy(s).addScaledVector(kf,a);let p=1/(m+b+d);return o=b*p,a=d*p,t.copy(n).addScaledVector(Hr,o).addScaledVector(Gr,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},$n=class{constructor(e=new F(1/0,1/0,1/0),t=new F(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Gi.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Gi.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Gi.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,Gi):Gi.fromBufferAttribute(r,o),Gi.applyMatrix4(e.matrixWorld),this.expandByPoint(Gi);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Sl.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Sl.copy(n.boundingBox)),Sl.applyMatrix4(e.matrixWorld),this.union(Sl)}let s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Gi),Gi.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(qo),bl.subVectors(this.max,qo),Vr.subVectors(e.a,qo),Wr.subVectors(e.b,qo),Xr.subVectors(e.c,qo),Ks.subVectors(Wr,Vr),Zs.subVectors(Xr,Wr),hr.subVectors(Vr,Xr);let t=[0,-Ks.z,Ks.y,0,-Zs.z,Zs.y,0,-hr.z,hr.y,Ks.z,0,-Ks.x,Zs.z,0,-Zs.x,hr.z,0,-hr.x,-Ks.y,Ks.x,0,-Zs.y,Zs.x,0,-hr.y,hr.x,0];return!uu(t,Vr,Wr,Xr,bl)||(t=[1,0,0,0,1,0,0,0,1],!uu(t,Vr,Wr,Xr,bl))?!1:(El.crossVectors(Ks,Zs),t=[El.x,El.y,El.z],uu(t,Vr,Wr,Xr,bl))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Gi).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Gi).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(bs[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),bs[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),bs[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),bs[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),bs[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),bs[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),bs[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),bs[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(bs),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},bs=[new F,new F,new F,new F,new F,new F,new F,new F],Gi=new F,Sl=new $n,Vr=new F,Wr=new F,Xr=new F,Ks=new F,Zs=new F,hr=new F,qo=new F,bl=new F,El=new F,ur=new F;Yn=new F,Tl=new Re,cg=0,Ln=class extends ns{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:cg++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=sd,this.updateRanges=[],this.gpuType=Si,this.version=0,this._normalizationScale=e!==void 0?mh(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Tl.fromBufferAttribute(this,t),Tl.applyMatrix3(e),this.setXY(t,Tl.x,Tl.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Yn.fromBufferAttribute(this,t),Yn.applyMatrix3(e),this.setXYZ(t,Yn.x,Yn.y,Yn.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Yn.fromBufferAttribute(this,t),Yn.applyMatrix4(e),this.setXYZ(t,Yn.x,Yn.y,Yn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Yn.fromBufferAttribute(this,t),Yn.applyNormalMatrix(e),this.setXYZ(t,Yn.x,Yn.y,Yn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Yn.fromBufferAttribute(this,t),Yn.transformDirection(e),this.setXYZ(t,Yn.x,Yn.y,Yn.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):ld(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):cd(e,this.array)}},da=class extends Ln{constructor(e,t,n){super(new Uint16Array(e),t,n)}},fa=class extends Ln{constructor(e,t,n){super(new Uint32Array(e),t,n)}},Ot=class extends Ln{constructor(e,t,n){super(new Float32Array(e),t,n)}},hg=new $n,Yo=new F,du=new F,mi=class{constructor(e=new F,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):hg.setFromPoints(e).getCenter(n);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Yo.subVectors(e,this.center);let t=Yo.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Yo,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(du.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Yo.copy(e.center).add(du)),this.expandByPoint(Yo.copy(e.center).sub(du))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},ug=0,Ti=new ut,fu=new dn,qr=new F,_i=new $n,Ko=new $n,Qn=new F,en=class i extends ns{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:ug++}),this.uuid=$i(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(F0(e)?fa:da)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Ft().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Ti.makeRotationFromQuaternion(e),this.applyMatrix4(Ti),this}rotateX(e){return Ti.makeRotationX(e),this.applyMatrix4(Ti),this}rotateY(e){return Ti.makeRotationY(e),this.applyMatrix4(Ti),this}rotateZ(e){return Ti.makeRotationZ(e),this.applyMatrix4(Ti),this}translate(e,t,n){return Ti.makeTranslation(e,t,n),this.applyMatrix4(Ti),this}scale(e,t,n){return Ti.makeScale(e,t,n),this.applyMatrix4(Ti),this}lookAt(e){return fu.lookAt(e),fu.updateMatrix(),this.applyMatrix4(fu.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(qr).negate(),this.translate(qr.x,qr.y,qr.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let o=e[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Ot(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&Et("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new $n);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){It("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new F(-1/0,-1/0,-1/0),new F(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];_i.setFromBufferAttribute(r),this.morphTargetsRelative?(Qn.addVectors(this.boundingBox.min,_i.min),this.boundingBox.expandByPoint(Qn),Qn.addVectors(this.boundingBox.max,_i.max),this.boundingBox.expandByPoint(Qn)):(this.boundingBox.expandByPoint(_i.min),this.boundingBox.expandByPoint(_i.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&It('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new mi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){It("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new F,1/0);return}if(e){let n=this.boundingSphere.center;if(_i.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){let a=t[r];Ko.setFromBufferAttribute(a),this.morphTargetsRelative?(Qn.addVectors(_i.min,Ko.min),_i.expandByPoint(Qn),Qn.addVectors(_i.max,Ko.max),_i.expandByPoint(Qn)):(_i.expandByPoint(Ko.min),_i.expandByPoint(Ko.max))}_i.getCenter(n);let s=0;for(let r=0,o=e.count;r<o;r++)Qn.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Qn));if(t)for(let r=0,o=t.length;r<o;r++){let a=t[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)Qn.fromBufferAttribute(a,c),l&&(qr.fromBufferAttribute(e,c),Qn.add(qr)),s=Math.max(s,n.distanceToSquared(Qn))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&It('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){It("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==n.count)&&(o=new Ln(new Float32Array(4*n.count),4),this.setAttribute("tangent",o));let a=[],l=[],c=new Uint8Array(n.count);for(let U=0;U<n.count;U++)a[U]=new F,l[U]=new F;let h=new F,u=new F,d=new F,f=new Re,g=new Re,b=new Re,m=new F,p=new F;function y(U,S,P){c[U]=c[S]=c[P]=1,h.fromBufferAttribute(n,U),u.fromBufferAttribute(n,S),d.fromBufferAttribute(n,P),f.fromBufferAttribute(r,U),g.fromBufferAttribute(r,S),b.fromBufferAttribute(r,P),u.sub(h),d.sub(h),g.sub(f),b.sub(f);let R=1/(g.x*b.y-b.x*g.y);isFinite(R)&&(m.copy(u).multiplyScalar(b.y).addScaledVector(d,-g.y).multiplyScalar(R),p.copy(d).multiplyScalar(g.x).addScaledVector(u,-b.x).multiplyScalar(R),a[U].add(m),a[S].add(m),a[P].add(m),l[U].add(p),l[S].add(p),l[P].add(p))}let _=this.groups;_.length===0&&(_=[{start:0,count:e.count}]);for(let U=0,S=_.length;U<S;++U){let P=_[U],R=P.start,z=P.count;for(let N=R,V=R+z;N<V;N+=3)y(e.getX(N+0),e.getX(N+1),e.getX(N+2))}let M=new F,A=new F,C=new F,v=new F;function T(U){C.fromBufferAttribute(s,U),v.copy(C);let S=a[U];M.copy(S),M.sub(C.multiplyScalar(C.dot(S))).normalize(),A.crossVectors(v,S);let R=A.dot(l[U])<0?-1:1;o.setXYZW(U,M.x,M.y,M.z,R)}for(let U=0,S=n.count;U<S;++U)c[U]&&T(U);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new Ln(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,f=n.count;d<f;d++)n.setXYZ(d,0,0,0);let s=new F,r=new F,o=new F,a=new F,l=new F,c=new F,h=new F,u=new F;if(e)for(let d=0,f=e.count;d<f;d+=3){let g=e.getX(d+0),b=e.getX(d+1),m=e.getX(d+2);s.fromBufferAttribute(t,g),r.fromBufferAttribute(t,b),o.fromBufferAttribute(t,m),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),a.fromBufferAttribute(n,g),l.fromBufferAttribute(n,b),c.fromBufferAttribute(n,m),a.add(h),l.add(h),c.add(h),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(b,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let d=0,f=t.count;d<f;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Qn.fromBufferAttribute(e,t),Qn.normalize(),e.setXYZ(t,Qn.x,Qn.y,Qn.z)}toNonIndexed(){function e(a,l){let c=a.array,h=a.itemSize,u=a.normalized,d=new c.constructor(l.length*h),f=0,g=0;for(let b=0,m=l.length;b<m;b++){a.isInterleavedBufferAttribute?f=l[b]*a.data.stride+a.offset:f=l[b]*h;for(let p=0;p<h;p++)d[g++]=c[f++]}return new Ln(d,h,u)}if(this.index===null)return Et("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let a in s){let l=s[a],c=e(l,n);t.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let h=0,u=c.length;h<u;h++){let d=c[h],f=e(d,n);l.push(f)}t.morphAttributes[a]=l}t.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let c=n[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let u=0,d=c.length;u<d;u++){let f=c[u];h.push(f.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(e.data.boundingSphere=a.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],u=r[c];for(let d=0,f=u.length;d<f;d++)h.push(u[d].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let o=e.groups;for(let c=0,h=o.length;c<h;c++){let u=o[c];this.addGroup(u.start,u.count,u.materialIndex)}let a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},yr=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=sd,this.updateRanges=[],this.version=0,this.uuid=$i()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=zf(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=zf(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};hi=new F,js=class i{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s,this._normalizationScale=e!==void 0?mh(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)hi.fromBufferAttribute(this,t),hi.applyMatrix4(e),this.setXYZ(t,hi.x,hi.y,hi.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)hi.fromBufferAttribute(this,t),hi.applyNormalMatrix(e),this.setXYZ(t,hi.x,hi.y,hi.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)hi.fromBufferAttribute(this,t),hi.transformDirection(e),this.setXYZ(t,hi.x,hi.y,hi.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){ca("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new Ln(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new i(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){ca("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):ld(e,this.data.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):cd(e,this.data.array)}},pu=new F,dg=new F,fg=new Ft,Vi=class{constructor(e=new F(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=pu.subVectors(n,t).cross(dg.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(pu),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let o=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(o<0||o>1)?null:t.copy(e.start).addScaledVector(s,o)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||fg.getNormalMatrix(e),s=this.coplanarPoint(pu).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},pg=0,ni=class extends ns{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:pg++}),this.uuid=$i(),this.name="",this.type="Material",this.blending=Mo,this.side=ls,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Xu,this.blendDst=qu,this.blendEquation=Pi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new rt(0,0,0),this.blendAlpha=0,this.depthFunc=no,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=qp,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=$l,this.stencilZFail=$l,this.stencilZPass=$l,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){Et(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Et(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(t){let r=s(e.textures),o=s(e.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new rt().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new Vi().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Re().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Re().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}},Wi=class extends ni{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new rt(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Zo=new F,Kr=new F,Zr=new F,$r=new Re,$o=new Re,im=new ut,wl=new F,Jo=new F,Al=new F,Hf=new Re,mu=new Re,Gf=new Re,is=class extends dn{constructor(e=new Wi){if(super(),this.isSprite=!0,this.type="Sprite",Yr===void 0){Yr=new en;let t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new yr(t,5);Yr.setIndex([0,1,2,0,2,3]),Yr.setAttribute("position",new js(n,3,0,!1)),Yr.setAttribute("uv",new js(n,2,3,!1))}this.geometry=Yr,this.material=e,this.center=new Re(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&It('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Kr.setFromMatrixScale(this.matrixWorld),im.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),Zr.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Kr.multiplyScalar(-Zr.z);let n=this.material.rotation,s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));let o=this.center;Rl(wl.set(-.5,-.5,0),Zr,o,Kr,s,r),Rl(Jo.set(.5,-.5,0),Zr,o,Kr,s,r),Rl(Al.set(.5,.5,0),Zr,o,Kr,s,r),Hf.set(0,0),mu.set(1,0),Gf.set(1,1);let a=e.ray.intersectTriangle(wl,Jo,Al,!1,Zo);if(a===null&&(Rl(Jo.set(-.5,.5,0),Zr,o,Kr,s,r),mu.set(0,1),a=e.ray.intersectTriangle(wl,Al,Jo,!1,Zo),a===null))return;let l=e.ray.origin.distanceTo(Zo);l<e.near||l>e.far||t.push({distance:l,point:Zo.clone(),uv:ws.getInterpolation(Zo,wl,Jo,Al,Hf,mu,Gf,new Re),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t}};Es=new F,gu=new F,Cl=new F,Pl=new F,Qs=class{constructor(e=new F,t=new F(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Es)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=Es.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Es.copy(this.origin).addScaledVector(this.direction,t),Es.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){gu.copy(e).add(t).multiplyScalar(.5),Cl.copy(t).sub(e).normalize(),Pl.copy(this.origin).sub(gu);let r=e.distanceTo(t)*.5,o=-this.direction.dot(Cl),a=Pl.dot(this.direction),l=-Pl.dot(Cl),c=Pl.lengthSq(),h=Math.abs(1-o*o),u,d,f,g;if(h>0)if(u=o*l-a,d=o*a-l,g=r*h,u>=0)if(d>=-g)if(d<=g){let b=1/h;u*=b,d*=b,f=u*(u+o*d+2*a)+d*(o*u+d+2*l)+c}else d=r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d=-r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d<=-g?(u=Math.max(0,-(-o*r+a)),d=u>0?-r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c):d<=g?(u=0,d=Math.min(Math.max(-r,-l),r),f=d*(d+2*l)+c):(u=Math.max(0,-(o*r+a)),d=u>0?r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c);else d=o>0?-r:r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(gu).addScaledVector(Cl,d),f}intersectSphere(e,t){if(e.radius<0)return null;Es.subVectors(e.center,this.origin);let n=Es.dot(this.direction),s=Es.dot(Es)-n*n,r=e.radius*e.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,t):this.at(a,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,o,a,l,c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,s=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,s=(e.min.x-d.x)*c),h>=0?(r=(e.min.y-d.y)*h,o=(e.max.y-d.y)*h):(r=(e.max.y-d.y)*h,o=(e.min.y-d.y)*h),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(e.min.z-d.z)*u,l=(e.max.z-d.z)*u):(a=(e.max.z-d.z)*u,l=(e.min.z-d.z)*u),n>l||a>s)||((a>n||n!==n)&&(n=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,Es)!==null}intersectTriangle(e,t,n,s,r){let o=this.origin,a=this.direction,l=a.x,c=a.y,h=a.z,u=e.x-o.x,d=e.y-o.y,f=e.z-o.z,g=t.x-o.x,b=t.y-o.y,m=t.z-o.z,p=n.x-o.x,y=n.y-o.y,_=n.z-o.z,M=Math.abs(l),A=Math.abs(c),C=Math.abs(h),v,T,U,S,P,R,z,N,V,j,Y,ye;if(M>=A&&M>=C?(U=l,R=u,V=g,ye=p,l>=0?(v=c,T=h,S=d,P=f,z=b,N=m,j=y,Y=_):(v=h,T=c,S=f,P=d,z=m,N=b,j=_,Y=y)):A>=C?(U=c,R=d,V=b,ye=y,c>=0?(v=h,T=l,S=f,P=u,z=m,N=g,j=_,Y=p):(v=l,T=h,S=u,P=f,z=g,N=m,j=p,Y=_)):(U=h,R=f,V=m,ye=_,h>=0?(v=l,T=c,S=u,P=d,z=g,N=b,j=p,Y=y):(v=c,T=l,S=d,P=u,z=b,N=g,j=y,Y=p)),U===0)return null;let Q=v/U,fe=T/U,he=1/U,Me=S-Q*R,Le=P-fe*R,pe=z-Q*V,Pe=N-fe*V,Be=j-Q*ye,Ne=Y-fe*ye,Ce=Be*Pe-Ne*pe,Ge=Me*Ne-Le*Be,ct=pe*Le-Pe*Me;if(s){if(Ce<0||Ge<0||ct<0)return null}else if((Ce<0||Ge<0||ct<0)&&(Ce>0||Ge>0||ct>0))return null;let Ze=Ce+Ge+ct;if(Ze===0)return null;let ft=he*(Ce*R+Ge*V+ct*ye);return(Ze>0?ft<0:ft>0)?null:this.at(ft/Ze,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Gt=class extends ni{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new rt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pi,this.combine=Rc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},Vf=new ut,dr=new Qs,Il=new mi,Wf=new F,Ll=new F,Dl=new F,Nl=new F,xu=new F,Ul=new F,Xf=new F,Fl=new F,me=class extends dn{constructor(e=new en,t=new Gt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let a=this.morphTargetInfluences;if(r&&a){Ul.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=a[l],u=r[l];h!==0&&(xu.fromBufferAttribute(u,e),o?Ul.addScaledVector(xu,h):Ul.addScaledVector(xu.sub(t),h))}t.add(Ul)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Il.copy(n.boundingSphere),Il.applyMatrix4(r),dr.copy(e.ray).recast(e.near),!(Il.containsPoint(dr.origin)===!1&&(dr.intersectSphere(Il,Wf)===null||dr.origin.distanceToSquared(Wf)>(e.far-e.near)**2))&&(Vf.copy(r).invert(),dr.copy(e.ray).applyMatrix4(Vf),!(n.boundingBox!==null&&dr.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,dr)))}_computeIntersections(e,t,n){let s,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,b=d.length;g<b;g++){let m=d[g],p=o[m.materialIndex],y=Math.max(m.start,f.start),_=Math.min(a.count,Math.min(m.start+m.count,f.start+f.count));for(let M=y,A=_;M<A;M+=3){let C=a.getX(M),v=a.getX(M+1),T=a.getX(M+2);s=Ol(this,p,e,n,c,h,u,C,v,T),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,f.start),b=Math.min(a.count,f.start+f.count);for(let m=g,p=b;m<p;m+=3){let y=a.getX(m),_=a.getX(m+1),M=a.getX(m+2);s=Ol(this,o,e,n,c,h,u,y,_,M),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let g=0,b=d.length;g<b;g++){let m=d[g],p=o[m.materialIndex],y=Math.max(m.start,f.start),_=Math.min(l.count,Math.min(m.start+m.count,f.start+f.count));for(let M=y,A=_;M<A;M+=3){let C=M,v=M+1,T=M+2;s=Ol(this,p,e,n,c,h,u,C,v,T),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,f.start),b=Math.min(l.count,f.start+f.count);for(let m=g,p=b;m<p;m+=3){let y=m,_=m+1,M=m+2;s=Ol(this,o,e,n,c,h,u,y,_,M),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}}};jo=new un,qf=new un,Yf=new un,gg=new un,Kf=new ut,Bl=new F,yu=new mi,Zf=new ut,vu=new Qs,pa=class extends me{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=wu,this.bindMatrix=new ut,this.bindMatrixInverse=new ut,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new $n),this.boundingBox.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,Bl),this.boundingBox.expandByPoint(Bl)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new mi),this.boundingSphere.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,Bl),this.boundingSphere.expandByPoint(Bl)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}raycast(e,t){let n=this.material,s=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),yu.copy(this.boundingSphere),yu.applyMatrix4(s),e.ray.intersectsSphere(yu)!==!1&&(Zf.copy(s).invert(),vu.copy(e.ray).applyMatrix4(Zf),!(this.boundingBox!==null&&vu.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(e,t,vu)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new un,t=this.geometry.attributes.skinWeight;for(let n=0,s=t.count;n<s;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r!==1/0?e.multiplyScalar(r):e.set(1,0,0,0),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===wu?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===Gp?this.bindMatrixInverse.copy(this.bindMatrix).invert():Et("SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,s=this.geometry;qf.fromBufferAttribute(s.attributes.skinIndex,e),Yf.fromBufferAttribute(s.attributes.skinWeight,e),t.isVector4?(jo.copy(t),t.set(0,0,0,0)):(jo.set(t.x,t.y,t.z,1),t.set(0,0,0)),jo.applyMatrix4(this.bindMatrix);for(let r=0;r<4;r++){let o=Yf.getComponent(r);if(o!==0){let a=qf.getComponent(r);Kf.multiplyMatrices(n.bones[a].matrixWorld,n.boneInverses[a]),t.addScaledVector(gg.copy(jo).applyMatrix4(Kf),o)}}return t.isVector4&&(t.w=jo.w),t.applyMatrix4(this.bindMatrixInverse)}},ho=class extends dn{constructor(){super(),this.isBone=!0,this.type="Bone"}},ss=class extends Zn{constructor(e=null,t=1,n=1,s,r,o,a,l,c=Dn,h=Dn,u,d){super(null,o,a,l,c,h,s,r,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},$f=new ut,xg=new ut,ma=class i{constructor(e=[],t=[]){this.uuid=$i(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){Et("Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,s=this.bones.length;n<s;n++)this.boneInverses.push(new ut)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let n=new ut;this.bones[e]&&n.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&n.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,s=this.boneTexture;for(let r=0,o=e.length;r<o;r++){let a=e[r]?e[r].matrixWorld:xg;$f.multiplyMatrices(a,t[r]),$f.toArray(n,r*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new i(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new ss(t,e,e,xi,Si);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let s=this.bones[t];if(s.name===e)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,s=e.bones.length;n<s;n++){let r=e.bones[n],o=t[r];o===void 0&&(Et("Skeleton: No bone found with UUID:",r),o=new ho),this.bones.push(o),this.boneInverses.push(new ut().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let s=0,r=t.length;s<r;s++){let o=t[s];e.bones.push(o.uuid);let a=n[s];e.boneInverses.push(a.toArray())}return e}},Ps=class extends Ln{constructor(e,t,n,s=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Jr=new ut,Jf=new ut,kl=[],jf=new $n,yg=new ut,Qo=new me,ea=new mi,Ri=class extends me{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Ps(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,yg)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new $n),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Jr),jf.copy(e.boundingBox).applyMatrix4(Jr),this.boundingBox.union(jf)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new mi),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Jr),ea.copy(e.boundingSphere).applyMatrix4(Jr),this.boundingSphere.union(ea)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=e*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(e,t){let n=this.matrixWorld,s=this.count;if(Qo.geometry=this.geometry,Qo.material=this.material,Qo.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ea.copy(this.boundingSphere),ea.applyMatrix4(n),e.ray.intersectsSphere(ea)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Jr),Jf.multiplyMatrices(n,Jr),Qo.matrixWorld=Jf,Qo.raycast(e,kl);for(let o=0,a=kl.length;o<a;o++){let l=kl[o];l.instanceId=r,l.object=this,t.push(l)}kl.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new Ps(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new ss(new Float32Array(s*this.count),s,this.count,Uc,Si));let r=this.morphTexture.source.data.data,o=0;for(let c=0;c<n.length;c++)o+=n[c];let a=this.geometry.morphTargetsRelative?1:1-o,l=s*e;return r[l]=a,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},fr=new mi,vg=new Re(.5,.5),zl=new F,er=class{constructor(e=new Vi,t=new Vi,n=new Vi,s=new Vi,r=new Vi,o=new Vi){this.planes=[e,t,n,s,r,o]}set(e,t,n,s,r,o){let a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Ai,n=!1){let s=this.planes,r=e.elements,o=r[0],a=r[1],l=r[2],c=r[3],h=r[4],u=r[5],d=r[6],f=r[7],g=r[8],b=r[9],m=r[10],p=r[11],y=r[12],_=r[13],M=r[14],A=r[15];if(s[0].setComponents(c-o,f-h,p-g,A-y).normalize(),s[1].setComponents(c+o,f+h,p+g,A+y).normalize(),s[2].setComponents(c+a,f+u,p+b,A+_).normalize(),s[3].setComponents(c-a,f-u,p-b,A-_).normalize(),n)s[4].setComponents(l,d,m,M).normalize(),s[5].setComponents(c-l,f-d,p-m,A-M).normalize();else if(s[4].setComponents(c-l,f-d,p-m,A-M).normalize(),t===Ai)s[5].setComponents(c+l,f+d,p+m,A+M).normalize();else if(t===so)s[5].setComponents(l,d,m,M).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),fr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),fr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(fr)}intersectsSprite(e){fr.center.set(0,0,0);let t=vg.distanceTo(e.center);return fr.radius=.7071067811865476+t,fr.applyMatrix4(e.matrixWorld),this.intersectsSphere(fr)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(zl.x=s.normal.x>0?e.max.x:e.min.x,zl.y=s.normal.y>0?e.max.y:e.min.y,zl.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(zl)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Qf=new ut,ac=class i{constructor(){this.coordinateSystem=Ai,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];Qf.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new er),n[s].setFromProjectionMatrix(Qf,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new er),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}},uo=class extends ni{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new rt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},lc=new F,cc=new F,ep=new ut,ta=new Qs,Hl=new mi,_u=new F,tp=new F,vr=class extends dn{constructor(e=new en,t=new uo){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)lc.fromBufferAttribute(t,s-1),cc.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=lc.distanceTo(cc);e.setAttribute("lineDistance",new Ot(n,1))}else Et("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Hl.copy(n.boundingSphere),Hl.applyMatrix4(s),Hl.radius+=r,e.ray.intersectsSphere(Hl)===!1)return;ep.copy(s).invert(),ta.copy(e.ray).applyMatrix4(ep);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){let f=Math.max(0,o.start),g=Math.min(h.count,o.start+o.count);for(let b=f,m=g-1;b<m;b+=c){let p=h.getX(b),y=h.getX(b+1),_=Gl(this,e,ta,l,p,y,b);_&&t.push(_)}if(this.isLineLoop){let b=h.getX(g-1),m=h.getX(f),p=Gl(this,e,ta,l,b,m,g-1);p&&t.push(p)}}else{let f=Math.max(0,o.start),g=Math.min(d.count,o.start+o.count);for(let b=f,m=g-1;b<m;b+=c){let p=Gl(this,e,ta,l,b,b+1,b);p&&t.push(p)}if(this.isLineLoop){let b=Gl(this,e,ta,l,g-1,f,g-1);b&&t.push(b)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};np=new F,ip=new F,ga=class extends vr{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)np.fromBufferAttribute(t,s),ip.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+np.distanceTo(ip);e.setAttribute("lineDistance",new Ot(n,1))}else Et("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},xa=class extends vr{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type="LineLoop"}},Ci=class extends ni{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new rt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},sp=new ut,Iu=new Qs,Vl=new mi,Wl=new F,Xi=class extends dn{constructor(e=new en,t=new Ci){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Vl.copy(n.boundingSphere),Vl.applyMatrix4(s),Vl.radius+=r,e.ray.intersectsSphere(Vl)===!1)return;sp.copy(s).invert(),Iu.copy(e.ray).applyMatrix4(sp);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=n.index,u=n.attributes.position;if(c!==null){let d=Math.max(0,o.start),f=Math.min(c.count,o.start+o.count);for(let g=d,b=f;g<b;g++){let m=c.getX(g);Wl.fromBufferAttribute(u,m),rp(Wl,m,l,s,e,t,this)}}else{let d=Math.max(0,o.start),f=Math.min(u.count,o.start+o.count);for(let g=d,b=f;g<b;g++)Wl.fromBufferAttribute(u,g),rp(Wl,g,l,s,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};ya=class extends Zn{constructor(e=[],t=Rr,n,s,r,o,a,l,c,h){super(e,t,n,s,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},di=class extends Zn{constructor(e,t,n,s,r,o,a,l,c){super(e,t,n,s,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},qi=class extends Zn{constructor(e,t,n=Ki,s,r,o,a=Dn,l=Dn,c,h=Rs,u=1){if(h!==Rs&&h!==Zi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:e,height:t,depth:u};super(d,s,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new ao(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},va=class extends qi{constructor(e,t=Ki,n=Rr,s,r,o=Dn,a=Dn,l,c=Rs){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,n,s,r,o,a,l,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},_a=class extends Zn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Tt=class i extends en{constructor(e=1,t=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],h=[],u=[],d=0,f=0;g("z","y","x",-1,-1,n,t,e,o,r,0),g("z","y","x",1,-1,n,t,-e,o,r,1),g("x","z","y",1,1,e,n,t,s,o,2),g("x","z","y",1,-1,e,n,-t,s,o,3),g("x","y","z",1,-1,e,t,n,s,r,4),g("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Ot(c,3)),this.setAttribute("normal",new Ot(h,3)),this.setAttribute("uv",new Ot(u,2));function g(b,m,p,y,_,M,A,C,v,T,U){let S=M/v,P=A/T,R=M/2,z=A/2,N=C/2,V=v+1,j=T+1,Y=0,ye=0,Q=new F;for(let fe=0;fe<j;fe++){let he=fe*P-z;for(let Me=0;Me<V;Me++){let Le=Me*S-R;Q[b]=Le*y,Q[m]=he*_,Q[p]=N,c.push(Q.x,Q.y,Q.z),Q[b]=0,Q[m]=0,Q[p]=C>0?1:-1,h.push(Q.x,Q.y,Q.z),u.push(Me/v),u.push(1-fe/T),Y+=1}}for(let fe=0;fe<T;fe++)for(let he=0;he<v;he++){let Me=d+he+V*fe,Le=d+he+V*(fe+1),pe=d+(he+1)+V*(fe+1),Pe=d+(he+1)+V*fe;l.push(Me,Le,Pe),l.push(Le,pe,Pe),ye+=6}a.addGroup(f,ye,U),f+=ye,d+=Y}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},Ma=class i extends en{constructor(e=1,t=1,n=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:n,radialSegments:s,heightSegments:r},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));let o=[],a=[],l=[],c=[],h=t/2,u=Math.PI/2*e,d=t,f=2*u+d,g=n*2+r,b=s+1,m=new F,p=new F;for(let y=0;y<=g;y++){let _=0,M=0,A=0,C=0;if(y<=n){let U=y/n,S=U*Math.PI/2;M=-h-e*Math.cos(S),A=e*Math.sin(S),C=-e*Math.cos(S),_=U*u}else if(y<=n+r){let U=(y-n)/r;M=-h+U*t,A=e,C=0,_=u+U*d}else{let U=(y-n-r)/n,S=U*Math.PI/2;M=h+e*Math.sin(S),A=e*Math.cos(S),C=e*Math.sin(S),_=u+d+U*u}let v=Math.max(0,Math.min(1,_/f)),T=0;y===0?T=.5/s:y===g&&(T=-.5/s);for(let U=0;U<=s;U++){let S=U/s,P=S*Math.PI*2,R=Math.sin(P),z=Math.cos(P);p.x=-A*z,p.y=M,p.z=A*R,a.push(p.x,p.y,p.z),m.set(-A*z,C,A*R),m.normalize(),l.push(m.x,m.y,m.z),c.push(S+T,v)}if(y>0){let U=(y-1)*b;for(let S=0;S<s;S++){let P=U+S,R=U+S+1,z=y*b+S,N=y*b+S+1;o.push(P,R,z),o.push(R,N,z)}}}this.setIndex(o),this.setAttribute("position",new Ot(a,3)),this.setAttribute("normal",new Ot(l,3)),this.setAttribute("uv",new Ot(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},rs=class i extends en{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);let r=[],o=[],a=[],l=[],c=new F,h=new Re;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let u=0,d=3;u<=t;u++,d+=3){let f=n+u/t*s;c.x=e*Math.cos(f),c.y=e*Math.sin(f),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[d]/e+1)/2,h.y=(o[d+1]/e+1)/2,l.push(h.x,h.y)}for(let u=1;u<=t;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new Ot(o,3)),this.setAttribute("normal",new Ot(a,3)),this.setAttribute("uv",new Ot(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Bt=class i extends en{constructor(e=1,t=1,n=1,s=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],d=[],f=[],g=0,b=[],m=n/2,p=0;y(),o===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(h),this.setAttribute("position",new Ot(u,3)),this.setAttribute("normal",new Ot(d,3)),this.setAttribute("uv",new Ot(f,2));function y(){let M=new F,A=new F,C=0,v=(t-e)/n;for(let T=0;T<=r;T++){let U=[],S=T/r,P=S*(t-e)+e;for(let R=0;R<=s;R++){let z=R/s,N=z*l+a,V=Math.sin(N),j=Math.cos(N);A.x=P*V,A.y=-S*n+m,A.z=P*j,u.push(A.x,A.y,A.z),M.set(V,v,j).normalize(),d.push(M.x,M.y,M.z),f.push(z,1-S),U.push(g++)}b.push(U)}for(let T=0;T<s;T++)for(let U=0;U<r;U++){let S=b[U][T],P=b[U+1][T],R=b[U+1][T+1],z=b[U][T+1];(e>0||U!==0)&&(h.push(S,P,z),C+=3),(t>0||U!==r-1)&&(h.push(P,R,z),C+=3)}c.addGroup(p,C,0),p+=C}function _(M){let A=g,C=new Re,v=new F,T=0,U=M===!0?e:t,S=M===!0?1:-1;for(let R=1;R<=s;R++)u.push(0,m*S,0),d.push(0,S,0),f.push(.5,.5),g++;let P=g;for(let R=0;R<=s;R++){let N=R/s*l+a,V=Math.cos(N),j=Math.sin(N);v.x=U*j,v.y=m*S,v.z=U*V,u.push(v.x,v.y,v.z),d.push(0,S,0),C.x=V*.5+.5,C.y=j*.5*S+.5,f.push(C.x,C.y),g++}for(let R=0;R<s;R++){let z=A+R,N=P+R;M===!0?h.push(N,N+1,z):h.push(N+1,N,z),T+=3}c.addGroup(p,T,M===!0?1:2),p+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Is=class i extends Bt{constructor(e=1,t=1,n=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,n,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new i(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},hc=class i extends en{constructor(e=[],t=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:s};let r=[],o=[];a(s),c(n),h(),this.setAttribute("position",new Ot(r,3)),this.setAttribute("normal",new Ot(r.slice(),3)),this.setAttribute("uv",new Ot(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(y){let _=new F,M=new F,A=new F;for(let C=0;C<t.length;C+=3)f(t[C+0],_),f(t[C+1],M),f(t[C+2],A),l(_,M,A,y)}function l(y,_,M,A){let C=A+1,v=[];for(let T=0;T<=C;T++){v[T]=[];let U=y.clone().lerp(M,T/C),S=_.clone().lerp(M,T/C),P=C-T;for(let R=0;R<=P;R++)R===0&&T===C?v[T][R]=U:v[T][R]=U.clone().lerp(S,R/P)}for(let T=0;T<C;T++)for(let U=0;U<2*(C-T)-1;U++){let S=Math.floor(U/2);U%2===0?(d(v[T][S+1]),d(v[T+1][S]),d(v[T][S])):(d(v[T][S+1]),d(v[T+1][S+1]),d(v[T+1][S]))}}function c(y){let _=new F;for(let M=0;M<r.length;M+=3)_.x=r[M+0],_.y=r[M+1],_.z=r[M+2],_.normalize().multiplyScalar(y),r[M+0]=_.x,r[M+1]=_.y,r[M+2]=_.z}function h(){let y=new F;for(let _=0;_<r.length;_+=3){y.x=r[_+0],y.y=r[_+1],y.z=r[_+2];let M=m(y)/2/Math.PI+.5,A=p(y)/Math.PI+.5;o.push(M,1-A)}g(),u()}function u(){for(let y=0;y<o.length;y+=6){let _=o[y+0],M=o[y+2],A=o[y+4],C=Math.max(_,M,A),v=Math.min(_,M,A);C>.9&&v<.1&&(_<.2&&(o[y+0]+=1),M<.2&&(o[y+2]+=1),A<.2&&(o[y+4]+=1))}}function d(y){r.push(y.x,y.y,y.z)}function f(y,_){let M=y*3;_.x=e[M+0],_.y=e[M+1],_.z=e[M+2]}function g(){let y=new F,_=new F,M=new F,A=new F,C=new Re,v=new Re,T=new Re;for(let U=0,S=0;U<r.length;U+=9,S+=6){y.set(r[U+0],r[U+1],r[U+2]),_.set(r[U+3],r[U+4],r[U+5]),M.set(r[U+6],r[U+7],r[U+8]),C.set(o[S+0],o[S+1]),v.set(o[S+2],o[S+3]),T.set(o[S+4],o[S+5]),A.copy(y).add(_).add(M).divideScalar(3);let P=m(A);b(C,S+0,y,P),b(v,S+2,_,P),b(T,S+4,M,P)}}function b(y,_,M,A){A<0&&y.x===1&&(o[_]=y.x-1),M.x===0&&M.z===0&&(o[_]=A/2/Math.PI+.5)}function m(y){return Math.atan2(y.z,-y.x)}function p(y){return Math.atan2(-y.y,Math.sqrt(y.x*y.x+y.z*y.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.vertices,e.indices,e.radius,e.detail)}},Mi=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Et("Curve: .getPoint() not implemented.")}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,s=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)n=this.getPoint(o/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),s=0,r=n.length,o;t?o=t:o=e*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),c=n[s]-o,c<0)a=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===o)return s/(r-1);let h=n[s],d=n[s+1]-h,f=(o-h)/d;return(s+f)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),l=t||(o.isVector2?new Re:new F);return l.copy(a).sub(o).normalize(),l}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new F,s=[],r=[],o=[],a=new F,l=new ut;for(let f=0;f<=e;f++){let g=f/e;s[f]=this.getTangentAt(g,new F)}r[0]=new F,o[0]=new F;let c=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),d=Math.abs(s[0].z);h<=c&&(c=h,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let f=1;f<=e;f++){if(r[f]=r[f-1].clone(),o[f]=o[f-1].clone(),a.crossVectors(s[f-1],s[f]),a.length()>Number.EPSILON){a.normalize();let g=Math.acos(Xt(s[f-1].dot(s[f]),-1,1));r[f].applyMatrix4(l.makeRotationAxis(a,g))}o[f].crossVectors(s[f],r[f])}if(t===!0){let f=Math.acos(Xt(r[0].dot(r[e]),-1,1));f/=e,s[0].dot(a.crossVectors(r[0],r[e]))>0&&(f=-f);for(let g=1;g<=e;g++)r[g].applyMatrix4(l.makeRotationAxis(s[g],f*g)),o[g].crossVectors(s[g],r[g])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},fo=class extends Mi{constructor(e=0,t=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(e,t=new Re){let n=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+e*r,l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),d=l-this.aX,f=c-this.aY;l=d*h-f*u+this.aX,c=d*u+f*h+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},uc=class extends fo{constructor(e,t,n,s,r,o){super(e,t,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};op=new F,ap=new F,Mu=new hd,Su=new hd,bu=new hd,Ls=class extends Mi{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new F){let n=t,s=this.points,r=s.length,o=(r-(this.closed?0:1))*e,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=s[(a-1)%r]:(ap.subVectors(s[0],s[1]).add(s[0]),c=ap);let u=s[a%r],d=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(op.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=op),this.curveType==="centripetal"||this.curveType==="chordal"){let f=this.curveType==="chordal"?.5:.25,g=Math.pow(c.distanceToSquared(u),f),b=Math.pow(u.distanceToSquared(d),f),m=Math.pow(d.distanceToSquared(h),f);b<1e-4&&(b=1),g<1e-4&&(g=b),m<1e-4&&(m=b),Mu.initNonuniformCatmullRom(c.x,u.x,d.x,h.x,g,b,m),Su.initNonuniformCatmullRom(c.y,u.y,d.y,h.y,g,b,m),bu.initNonuniformCatmullRom(c.z,u.z,d.z,h.z,g,b,m)}else this.curveType==="catmullrom"&&(Mu.initCatmullRom(c.x,u.x,d.x,h.x,this.tension),Su.initCatmullRom(c.y,u.y,d.y,h.y,this.tension),bu.initCatmullRom(c.z,u.z,d.z,h.z,this.tension));return n.set(Mu.calc(l),Su.calc(l),bu.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new F().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};Sa=class extends Mi{constructor(e=new Re,t=new Re,n=new Re,s=new Re){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new Re){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(aa(e,s.x,r.x,o.x,a.x),aa(e,s.y,r.y,o.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},dc=class extends Mi{constructor(e=new F,t=new F,n=new F,s=new F){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new F){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(aa(e,s.x,r.x,o.x,a.x),aa(e,s.y,r.y,o.y,a.y),aa(e,s.z,r.z,o.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},ba=class extends Mi{constructor(e=new Re,t=new Re){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Re){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Re){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},fc=class extends Mi{constructor(e=new F,t=new F){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new F){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new F){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Ea=class extends Mi{constructor(e=new Re,t=new Re,n=new Re){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Re){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(oa(e,s.x,r.x,o.x),oa(e,s.y,r.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Ta=class extends Mi{constructor(e=new F,t=new F,n=new F){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new F){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(oa(e,s.x,r.x,o.x),oa(e,s.y,r.y,o.y),oa(e,s.z,r.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},wa=class extends Mi{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Re){let n=t,s=this.points,r=(s.length-1)*e,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],c=s[o],h=s[o>s.length-2?s.length-1:o+1],u=s[o>s.length-3?s.length-1:o+2];return n.set(lp(a,l.x,c.x,h.x,u.x),lp(a,l.y,c.y,h.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new Re().fromArray(s))}return this}},pc=Object.freeze({__proto__:null,ArcCurve:uc,CatmullRomCurve3:Ls,CubicBezierCurve:Sa,CubicBezierCurve3:dc,EllipseCurve:fo,LineCurve:ba,LineCurve3:fc,QuadraticBezierCurve:Ea,QuadraticBezierCurve3:Ta,SplineCurve:wa}),mc=class extends Mi{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new pc[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let o=s[r]-n,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let s=0,r=this.curves;s<r.length;s++){let o=r[s],a=o.isEllipseCurve?e*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?e*o.points.length:e,l=o.getPoints(a);for(let c=0;c<l.length;c++){let h=l[c];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(new pc[s.type]().fromJSON(s))}return this.cacheLengths=null,this}},Aa=class extends mc{constructor(e){super(),this.type="Path",this.currentPoint=new Re,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new ba(this.currentPoint.clone(),new Re(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){let r=new Ea(this.currentPoint.clone(),new Re(e,t),new Re(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,r,o){let a=new Sa(this.currentPoint.clone(),new Re(e,t),new Re(n,s),new Re(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),n=new wa(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,r,o){let a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+a,t+l,n,s,r,o),this}absarc(e,t,n,s,r,o){return this.absellipse(e,t,n,n,s,r,o),this}ellipse(e,t,n,s,r,o,a,l){let c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+c,t+h,n,s,r,o,a,l),this}absellipse(e,t,n,s,r,o,a,l){let c=new fo(e,t,n,s,r,o,a,l);if(this.curves.length>0){let u=c.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(c);let h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Yi=class extends Aa{constructor(e){super(e),this.uuid=$i(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(new Aa().fromJSON(s))}return this}};Nu=class{static triangulate(e,t,n=2){return Ag(e,t,n)}},es=class i{static area(e){let t=e.length,n=0;for(let s=t-1,r=0;r<t;s=r++)n+=e[s].x*e[r].y-e[r].x*e[s].y;return n*.5}static isClockWise(e){return i.area(e)<0}static triangulateShape(e,t){let n=[],s=[],r=[];hp(e),up(n,e);let o=e.length;t.forEach(hp);for(let l=0;l<t.length;l++)s.push(o),o+=t[l].length,up(n,t[l]);let a=Nu.triangulate(n,s);for(let l=0;l<a.length;l+=3)r.push(a.slice(l,l+3));return r}};Mr=class i extends en{constructor(e=new Yi([new Re(.5,.5),new Re(-.5,.5),new Re(-.5,-.5),new Re(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,s=[],r=[];for(let a=0,l=e.length;a<l;a++){let c=e[a];o(c)}this.setAttribute("position",new Ot(s,3)),this.setAttribute("uv",new Ot(r,2)),this.computeVertexNormals();function o(a){let l=[],c=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,u=t.depth!==void 0?t.depth:1,d=t.bevelEnabled!==void 0?t.bevelEnabled:!0,f=t.bevelThickness!==void 0?t.bevelThickness:.2,g=t.bevelSize!==void 0?t.bevelSize:f-.1,b=t.bevelOffset!==void 0?t.bevelOffset:0,m=t.bevelSegments!==void 0?t.bevelSegments:3,p=t.extrudePath,y=t.UVGenerator!==void 0?t.UVGenerator:Wg,_,M=!1,A,C,v,T;if(p){_=p.getSpacedPoints(h),M=!0,d=!1;let Se=p.isCatmullRomCurve3?p.closed:!1;A=p.computeFrenetFrames(h,Se),C=new F,v=new F,T=new F}d||(m=0,f=0,g=0,b=0);let U=a.extractPoints(c),S=U.shape,P=U.holes;if(!es.isClockWise(S)){S=S.reverse();for(let Se=0,te=P.length;Se<te;Se++){let x=P[Se];es.isClockWise(x)&&(P[Se]=x.reverse())}}function z(Se){let x=10000000000000001e-36,Ae=Se[0];for(let q=1;q<=Se.length;q++){let ve=q%Se.length,Ie=Se[ve],ot=Ie.x-Ae.x,tt=Ie.y-Ae.y,ke=ot*ot+tt*tt,W=Math.max(Math.abs(Ie.x),Math.abs(Ie.y),Math.abs(Ae.x),Math.abs(Ae.y)),Mt=x*W*W;if(ke<=Mt){Se.splice(ve,1),q--;continue}Ae=Ie}}z(S),P.forEach(z);let N=P.length,V=S;for(let Se=0;Se<N;Se++){let te=P[Se];S=S.concat(te)}function j(Se,te,x){return te||It("ExtrudeGeometry: vec does not exist"),Se.clone().addScaledVector(te,x)}let Y=S.length;function ye(Se,te,x){let Ae,q,ve,Ie=Se.x-te.x,ot=Se.y-te.y,tt=x.x-Se.x,ke=x.y-Se.y,W=Ie*Ie+ot*ot,Mt=Ie*ke-ot*tt;if(Math.abs(Mt)>Number.EPSILON){let gt=Math.sqrt(W),St=Math.sqrt(tt*tt+ke*ke),Te=te.x-ot/gt,xt=te.y+Ie/gt,Qe=x.x-ke/St,$e=x.y+tt/St,O=((Qe-Te)*ke-($e-xt)*tt)/(Ie*ke-ot*tt);Ae=Te+Ie*O-Se.x,q=xt+ot*O-Se.y;let w=Ae*Ae+q*q;if(w<=2)return new Re(Ae,q);ve=Math.sqrt(w/2)}else{let gt=!1;Ie>Number.EPSILON?tt>Number.EPSILON&&(gt=!0):Ie<-Number.EPSILON?tt<-Number.EPSILON&&(gt=!0):Math.sign(ot)===Math.sign(ke)&&(gt=!0),gt?(Ae=-ot,q=Ie,ve=Math.sqrt(W)):(Ae=Ie,q=ot,ve=Math.sqrt(W/2))}return new Re(Ae/ve,q/ve)}let Q=[];for(let Se=0,te=V.length,x=te-1,Ae=Se+1;Se<te;Se++,x++,Ae++)x===te&&(x=0),Ae===te&&(Ae=0),Q[Se]=ye(V[Se],V[x],V[Ae]);let fe=[],he,Me=Q.concat();for(let Se=0,te=N;Se<te;Se++){let x=P[Se];he=[];for(let Ae=0,q=x.length,ve=q-1,Ie=Ae+1;Ae<q;Ae++,ve++,Ie++)ve===q&&(ve=0),Ie===q&&(Ie=0),he[Ae]=ye(x[Ae],x[ve],x[Ie]);fe.push(he),Me=Me.concat(he)}let Le;if(m===0)Le=es.triangulateShape(V,P);else{let Se=[],te=[];for(let x=0;x<m;x++){let Ae=x/m,q=f*Math.cos(Ae*Math.PI/2),ve=g*Math.sin(Ae*Math.PI/2)+b;for(let Ie=0,ot=V.length;Ie<ot;Ie++){let tt=j(V[Ie],Q[Ie],ve);Ge(tt.x,tt.y,-q),Ae===0&&Se.push(tt)}for(let Ie=0,ot=N;Ie<ot;Ie++){let tt=P[Ie];he=fe[Ie];let ke=[];for(let W=0,Mt=tt.length;W<Mt;W++){let gt=j(tt[W],he[W],ve);Ge(gt.x,gt.y,-q),Ae===0&&ke.push(gt)}Ae===0&&te.push(ke)}}Le=es.triangulateShape(Se,te)}let pe=Le.length,Pe=g+b;for(let Se=0;Se<Y;Se++){let te=d?j(S[Se],Me[Se],Pe):S[Se];M?(v.copy(A.normals[0]).multiplyScalar(te.x),C.copy(A.binormals[0]).multiplyScalar(te.y),T.copy(_[0]).add(v).add(C),Ge(T.x,T.y,T.z)):Ge(te.x,te.y,0)}for(let Se=1;Se<=h;Se++)for(let te=0;te<Y;te++){let x=d?j(S[te],Me[te],Pe):S[te];M?(v.copy(A.normals[Se]).multiplyScalar(x.x),C.copy(A.binormals[Se]).multiplyScalar(x.y),T.copy(_[Se]).add(v).add(C),Ge(T.x,T.y,T.z)):Ge(x.x,x.y,u/h*Se)}for(let Se=m-1;Se>=0;Se--){let te=Se/m,x=f*Math.cos(te*Math.PI/2),Ae=g*Math.sin(te*Math.PI/2)+b;for(let q=0,ve=V.length;q<ve;q++){let Ie=j(V[q],Q[q],Ae);Ge(Ie.x,Ie.y,u+x)}for(let q=0,ve=P.length;q<ve;q++){let Ie=P[q];he=fe[q];for(let ot=0,tt=Ie.length;ot<tt;ot++){let ke=j(Ie[ot],he[ot],Ae);M?Ge(ke.x,ke.y+_[h-1].y,_[h-1].x+x):Ge(ke.x,ke.y,u+x)}}}Be(),Ne();function Be(){let Se=s.length/3;if(d){let te=0,x=Y*te;for(let Ae=0;Ae<pe;Ae++){let q=Le[Ae];ct(q[2]+x,q[1]+x,q[0]+x)}te=h+m*2,x=Y*te;for(let Ae=0;Ae<pe;Ae++){let q=Le[Ae];ct(q[0]+x,q[1]+x,q[2]+x)}}else{for(let te=0;te<pe;te++){let x=Le[te];ct(x[2],x[1],x[0])}for(let te=0;te<pe;te++){let x=Le[te];ct(x[0]+Y*h,x[1]+Y*h,x[2]+Y*h)}}n.addGroup(Se,s.length/3-Se,0)}function Ne(){let Se=s.length/3,te=0;Ce(V,te),te+=V.length;for(let x=0,Ae=P.length;x<Ae;x++){let q=P[x];Ce(q,te),te+=q.length}n.addGroup(Se,s.length/3-Se,1)}function Ce(Se,te){let x=Se.length;for(;--x>=0;){let Ae=x,q=x-1;q<0&&(q=Se.length-1);for(let ve=0,Ie=h+m*2;ve<Ie;ve++){let ot=Y*ve,tt=Y*(ve+1),ke=te+Ae+ot,W=te+q+ot,Mt=te+q+tt,gt=te+Ae+tt;Ze(ke,W,Mt,gt)}}}function Ge(Se,te,x){l.push(Se),l.push(te),l.push(x)}function ct(Se,te,x){ft(Se),ft(te),ft(x);let Ae=s.length/3,q=y.generateTopUV(n,s,Ae-3,Ae-2,Ae-1);et(q[0]),et(q[1]),et(q[2])}function Ze(Se,te,x,Ae){ft(Se),ft(te),ft(Ae),ft(te),ft(x),ft(Ae);let q=s.length/3,ve=y.generateSideWallUV(n,s,q-6,q-3,q-2,q-1);et(ve[0]),et(ve[1]),et(ve[3]),et(ve[1]),et(ve[2]),et(ve[3])}function ft(Se){s.push(l[Se*3+0]),s.push(l[Se*3+1]),s.push(l[Se*3+2])}function et(Se){r.push(Se.x),r.push(Se.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return Xg(t,n,e)}static fromJSON(e,t){let n=[];for(let r=0,o=e.shapes.length;r<o;r++){let a=t[e.shapes[r]];n.push(a)}let s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new pc[s.type]().fromJSON(s)),new i(n,e.options)}},Wg={generateTopUV:function(i,e,t,n,s){let r=e[t*3],o=e[t*3+1],a=e[n*3],l=e[n*3+1],c=e[s*3],h=e[s*3+1];return[new Re(r,o),new Re(a,l),new Re(c,h)]},generateSideWallUV:function(i,e,t,n,s,r){let o=e[t*3],a=e[t*3+1],l=e[t*3+2],c=e[n*3],h=e[n*3+1],u=e[n*3+2],d=e[s*3],f=e[s*3+1],g=e[s*3+2],b=e[r*3],m=e[r*3+1],p=e[r*3+2];return Math.abs(a-h)<Math.abs(o-c)?[new Re(o,1-l),new Re(c,1-u),new Re(d,1-g),new Re(b,1-p)]:[new Re(a,1-l),new Re(h,1-u),new Re(f,1-g),new Re(m,1-p)]}};Sr=class i extends hc{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new i(e.radius,e.detail)}},Zt=class i extends en{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,o=t/2,a=Math.floor(n),l=Math.floor(s),c=a+1,h=l+1,u=e/a,d=t/l,f=[],g=[],b=[],m=[];for(let p=0;p<h;p++){let y=p*d-o;for(let _=0;_<c;_++){let M=_*u-r;g.push(M,-y,0),b.push(0,0,1),m.push(_/a),m.push(1-p/l)}}for(let p=0;p<l;p++)for(let y=0;y<a;y++){let _=y+c*p,M=y+c*(p+1),A=y+1+c*(p+1),C=y+1+c*p;f.push(_,M,C),f.push(M,A,C)}this.setIndex(f),this.setAttribute("position",new Ot(g,3)),this.setAttribute("normal",new Ot(b,3)),this.setAttribute("uv",new Ot(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}},mo=class i extends en{constructor(e=new Yi([new Re(0,.5),new Re(-.5,-.5),new Re(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};let n=[],s=[],r=[],o=[],a=0,l=0;if(Array.isArray(e)===!1)c(e);else for(let h=0;h<e.length;h++)c(e[h]),this.addGroup(a,l,h),a+=l,l=0;this.setIndex(n),this.setAttribute("position",new Ot(s,3)),this.setAttribute("normal",new Ot(r,3)),this.setAttribute("uv",new Ot(o,2));function c(h){let u=s.length/3,d=h.extractPoints(t),f=d.shape,g=d.holes;es.isClockWise(f)===!1&&(f=f.reverse());for(let m=0,p=g.length;m<p;m++){let y=g[m];es.isClockWise(y)===!0&&(g[m]=y.reverse())}let b=es.triangulateShape(f,g);for(let m=0,p=g.length;m<p;m++){let y=g[m];f=f.concat(y)}for(let m=0,p=f.length;m<p;m++){let y=f[m];s.push(y.x,y.y,0),r.push(0,0,1),o.push(y.x,y.y)}for(let m=0,p=b.length;m<p;m++){let y=b[m],_=y[0]+u,M=y[1]+u,A=y[2]+u;n.push(_,M,A),l+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes;return qg(t,e)}static fromJSON(e,t){let n=[];for(let s=0,r=e.shapes.length;s<r;s++){let o=t[e.shapes[s]];n.push(o)}return new i(n,e.curveSegments)}};Tn=class i extends en{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let l=Math.min(o+a,Math.PI),c=0,h=[],u=new F,d=new F,f=[],g=[],b=[],m=[];for(let p=0;p<=n;p++){let y=[],_=p/n,M=o+_*a,A=e*Math.cos(M),C=Math.sqrt(e*e-A*A),v=0;p===0&&o===0?v=.5/t:p===n&&l===Math.PI&&(v=-.5/t);for(let T=0;T<=t;T++){let U=T/t,S=s+U*r;u.x=-C*Math.cos(S),u.y=A,u.z=C*Math.sin(S),g.push(u.x,u.y,u.z),d.copy(u).normalize(),b.push(d.x,d.y,d.z),m.push(U+v,1-_),y.push(c++)}h.push(y)}for(let p=0;p<n;p++)for(let y=0;y<t;y++){let _=h[p][y+1],M=h[p][y],A=h[p+1][y],C=h[p+1][y+1];(p!==0||o>0)&&f.push(_,M,C),(p!==n-1||l<Math.PI)&&f.push(M,A,C)}this.setIndex(f),this.setAttribute("position",new Ot(g,3)),this.setAttribute("normal",new Ot(b,3)),this.setAttribute("uv",new Ot(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}},Ds=class i extends en{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,o=0,a=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:o,thetaLength:a},n=Math.floor(n),s=Math.floor(s);let l=[],c=[],h=[],u=[],d=new F,f=new F,g=new F;for(let b=0;b<=n;b++){let m=o+b/n*a;for(let p=0;p<=s;p++){let y=p/s*r;f.x=(e+t*Math.cos(m))*Math.cos(y),f.y=(e+t*Math.cos(m))*Math.sin(y),f.z=t*Math.sin(m),c.push(f.x,f.y,f.z),d.x=e*Math.cos(y),d.y=e*Math.sin(y),g.subVectors(f,d).normalize(),h.push(g.x,g.y,g.z),u.push(p/s),u.push(b/n)}}for(let b=1;b<=n;b++)for(let m=1;m<=s;m++){let p=(s+1)*b+m-1,y=(s+1)*(b-1)+m-1,_=(s+1)*(b-1)+m,M=(s+1)*b+m;l.push(p,y,M),l.push(y,_,M)}this.setIndex(l),this.setAttribute("position",new Ot(c,3)),this.setAttribute("normal",new Ot(h,3)),this.setAttribute("uv",new Ot(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}},tr=class i extends en{constructor(e=new Ta(new F(-1,-1,0),new F(-1,1,0),new F(1,1,0)),t=64,n=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:s,closed:r};let o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new F,l=new F,c=new Re,h=new F,u=[],d=[],f=[],g=[];b(),this.setIndex(g),this.setAttribute("position",new Ot(u,3)),this.setAttribute("normal",new Ot(d,3)),this.setAttribute("uv",new Ot(f,2));function b(){for(let _=0;_<t;_++)m(_);m(r===!1?t:0),y(),p()}function m(_){h=e.getPointAt(_/t,h);let M=o.normals[_],A=o.binormals[_];for(let C=0;C<=s;C++){let v=C/s*Math.PI*2,T=Math.sin(v),U=-Math.cos(v);l.x=U*M.x+T*A.x,l.y=U*M.y+T*A.y,l.z=U*M.z+T*A.z,l.normalize(),d.push(l.x,l.y,l.z),a.x=h.x+n*l.x,a.y=h.y+n*l.y,a.z=h.z+n*l.z,u.push(a.x,a.y,a.z)}}function p(){for(let _=1;_<=t;_++)for(let M=1;M<=s;M++){let A=(s+1)*(_-1)+(M-1),C=(s+1)*_+(M-1),v=(s+1)*_+M,T=(s+1)*(_-1)+M;g.push(A,C,T),g.push(C,v,T)}}function y(){for(let _=0;_<=t;_++)for(let M=0;M<=s;M++)c.x=_/t,c.y=M/s,f.push(c.x,c.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new i(new pc[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}};ii={clone:Pr,merge:ai},Kg=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Zg=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,mn=class extends ni{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Kg,this.fragmentShader=Zg,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Pr(e.uniforms),this.uniformsGroups=Yg(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new rt().setHex(s.value);break;case"v2":this.uniforms[n].value=new Re().fromArray(s.value);break;case"v3":this.uniforms[n].value=new F().fromArray(s.value);break;case"v4":this.uniforms[n].value=new un().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Ft().fromArray(s.value);break;case"m4":this.uniforms[n].value=new ut().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},go=class extends mn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},Sn=class extends ni{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new rt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new rt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=wo,this.normalScale=new Re(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},tn=class extends Sn{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Re(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Xt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new rt(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new rt(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new rt(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return pr('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){pr('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},Ia=class extends ni{constructor(e){super(),this.isMeshNormalMaterial=!0,this.type="MeshNormalMaterial",this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=wo,this.normalScale=new Re(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.flatShading=!1,this.setValues(e)}copy(e){return super.copy(e),this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.flatShading=e.flatShading,this}},La=class extends ni{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new rt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new rt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=wo,this.normalScale=new Re(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pi,this.combine=Rc,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},gc=class extends ni{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Wp,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},xc=class extends ni{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};os=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<s)){for(let a=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=t[++n],e<s)break e}o=t.length;break t}if(!(e>=r)){let a=t[1];e<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){let a=n+o>>>1;e<t[a]?o=a:n=a+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},yc=class extends os{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Ru,endingEnd:Ru}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,o=e+1,a=s[r],l=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case Cu:r=e,a=2*t-n;break;case Pu:r=s.length-2,a=t+s[r]-s[r+1];break;default:r=e,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case Cu:o=e,l=2*n-t;break;case Pu:o=1,l=n+s[1]-s[0];break;default:o=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-a),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,g=(n-t)/(s-t),b=g*g,m=b*g,p=-d*m+2*d*b-d*g,y=(1+d)*m+(-1.5-2*d)*b+(-.5+d)*g+1,_=(-1-f)*m+(1.5+f)*b+.5*g,M=f*m-f*b;for(let A=0;A!==a;++A)r[A]=p*o[h+A]+y*o[c+A]+_*o[l+A]+M*o[u+A];return r}},vc=class extends os{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=(n-t)/(s-t),u=1-h;for(let d=0;d!==a;++d)r[d]=o[c+d]*u+o[l+d]*h;return r}},_c=class extends os{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},Mc=class extends os{interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this.inTangents,u=this.outTangents;if(!h||!u){let g=(n-t)/(s-t),b=1-g;for(let m=0;m!==a;++m)r[m]=o[c+m]*b+o[l+m]*g;return r}let d=a*2,f=e-1;for(let g=0;g!==a;++g){let b=o[c+g],m=o[l+g],p=f*d+g*2,y=u[p],_=u[p+1],M=e*d+g*2,A=h[M],C=h[M+1],v=Qg(n,t,y,A,s);r[g]=lm(v,b,_,C,m)}return r}};gi=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=Js(t,this.TimeBufferType),this.values=Js(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:Js(e.times,Array),values:Js(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),ia(e.settings)&&(n.settings={inTangents:Js(e.settings.inTangents,Array),outTangents:Js(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new _c(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new vc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new yc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Mc(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case mr:t=this.InterpolantFactoryMethodDiscrete;break;case gr:t=this.InterpolantFactoryMethodLinear;break;case Zl:t=this.InterpolantFactoryMethodSmooth;break;case Au:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Et("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return mr;case this.InterpolantFactoryMethodLinear:return gr;case this.InterpolantFactoryMethodSmooth:return Zl;case this.InterpolantFactoryMethodBezier:return Au}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;ia(this.settings)&&(pp(this.settings.inTangents,e),pp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;ia(this.settings)&&(mp(this.settings.inTangents,e),mp(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(It("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(It("KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){It("KeyframeTrack: Time is not a valid number.",this,a,l),e=!1;break}if(o!==null&&o>l){It("KeyframeTrack: Out of order keys.",this,a,l,o),e=!1;break}o=l}if(s!==void 0&&O0(s))for(let a=0,l=s.length;a!==l;++a){let c=s[a];if(isNaN(c)){It("KeyframeTrack: Value is not a valid number.",this,a,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Zl,r=e.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=e[a],h=e[a+1];if(c!==h&&(a!==1||c!==e[0]))if(s)l=!0;else{let u=a*n,d=u-n,f=u+n;for(let g=0;g!==n;++g){let b=t[u+g];if(b!==t[d+g]||b!==t[f+g]){l=!0;break}}}if(l){if(a!==o){e[o]=e[a];let u=a*n,d=o*n;for(let f=0;f!==n;++f)t[d+f]=t[u+f]}++o}}if(r>0){e[o]=e[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)t[l+c]=t[a+c];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,ia(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};gi.prototype.ValueTypeName="";gi.prototype.TimeBufferType=Float32Array;gi.prototype.ValueBufferType=Float32Array;gi.prototype.DefaultInterpolation=gr;Ns=class extends gi{constructor(e,t,n){super(e,t,n)}};Ns.prototype.ValueTypeName="bool";Ns.prototype.ValueBufferType=Array;Ns.prototype.DefaultInterpolation=mr;Ns.prototype.InterpolantFactoryMethodLinear=void 0;Ns.prototype.InterpolantFactoryMethodSmooth=void 0;Da=class extends gi{constructor(e,t,n,s){super(e,t,n,s)}};Da.prototype.ValueTypeName="color";Us=class extends gi{constructor(e,t,n,s){super(e,t,n,s)}};Us.prototype.ValueTypeName="number";Sc=class extends os{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-t)/(s-t),c=e*a;for(let h=c+a;c!==h;c+=4)bn.slerpFlat(r,0,o,c-a,o,c,l);return r}},Fs=class extends gi{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new Sc(this.times,this.values,this.getValueSize(),e)}};Fs.prototype.ValueTypeName="quaternion";Fs.prototype.InterpolantFactoryMethodSmooth=void 0;Os=class extends gi{constructor(e,t,n){super(e,t,n)}};Os.prototype.ValueTypeName="string";Os.prototype.ValueBufferType=Array;Os.prototype.DefaultInterpolation=mr;Os.prototype.InterpolantFactoryMethodLinear=void 0;Os.prototype.InterpolantFactoryMethodSmooth=void 0;nr=class extends gi{constructor(e,t,n,s){super(e,t,n,s)}};nr.prototype.ValueTypeName="vector";Na=class{constructor(e="",t=-1,n=[],s=Vp){this.name=e,this.tracks=n,this.duration=t,this.blendMode=s,this.uuid=$i(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){let t=[],n=e.tracks,s=1/(e.fps||1);for(let o=0,a=n.length;o!==a;++o)t.push(tx(n[o]).scale(s));let r=new this(e.name,e.duration,t,e.blendMode);return r.uuid=e.uuid,r.userData=JSON.parse(e.userData||"{}"),r}static toJSON(e){let t=[],n=e.tracks,s={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let r=0,o=n.length;r!==o;++r)t.push(gi.toJSON(n[r]));return s}static CreateFromMorphTargetSequence(e,t,n,s){let r=t.length,o=[];for(let a=0;a<r;a++){let l=[],c=[];l.push((a+r-1)%r,a,(a+1)%r),c.push(0,1,0);let h=$g(l);l=fp(l,1,h),c=fp(c,1,h),!s&&l[0]===0&&(l.push(r),c.push(c[0])),o.push(new Us(".morphTargetInfluences["+t[a].name+"]",l,c).scale(1/n))}return new this(e,-1,o)}static findByName(e,t){let n=e;if(!Array.isArray(e)){let s=e;n=s.geometry&&s.geometry.animations||s.animations}for(let s=0;s<n.length;s++)if(n[s].name===t)return n[s];return null}static CreateClipsFromMorphTargetSequences(e,t,n){let s={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,l=e.length;a<l;a++){let c=e[a],h=c.name.match(r);if(h&&h.length>1){let u=h[1],d=s[u];d||(s[u]=d=[]),d.push(c)}}let o=[];for(let a in s)o.push(this.CreateFromMorphTargetSequence(a,s[a],t,n));return o}resetDuration(){let e=this.tracks,t=0;for(let n=0,s=e.length;n!==s;++n){let r=this.tracks[n];t=Math.max(t,r.times[r.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e=e&&this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){let e=[];for(let n=0;n<this.tracks.length;n++)e.push(this.tracks[n].clone());let t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}};ts={enabled:!1,files:{},add:function(i,e){this.enabled!==!1&&(gp(i)||(this.files[i]=e))},get:function(i){if(this.enabled!==!1&&!gp(i))return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}};bc=class{constructor(e,t,n){let s=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){let u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=c.length;u<d;u+=2){let f=c[u],g=c[u+1];if(f.global&&(f.lastIndex=0),f.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},cm=new bc,as=class{constructor(e){this.manager=e!==void 0?e:cm,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};as.DEFAULT_MATERIAL_NAME="__DEFAULT";Ts={},Uu=class extends Error{constructor(e,t){super(e),this.response=t}},xo=class extends as{constructor(e){super(e),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=ts.get(`file:${e}`);if(r!==void 0){this.manager.itemStart(e),setTimeout(()=>{t&&t(r),this.manager.itemEnd(e)},0);return}if(Ts[e]!==void 0){Ts[e].push({onLoad:t,onProgress:n,onError:s});return}Ts[e]=[],Ts[e].push({onLoad:t,onProgress:n,onError:s});let o=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),a=this.mimeType,l=this.responseType;fetch(o).then(c=>{if(c.status===200||c.status===0){if(c.status===0&&Et("FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||c.body===void 0||c.body.getReader===void 0)return c;let h=Ts[e],u=c.body.getReader(),d=c.headers.get("X-File-Size")||c.headers.get("Content-Length"),f=d?parseInt(d):0,g=f!==0,b=0,m=new ReadableStream({start(p){y();function y(){u.read().then(({done:_,value:M})=>{if(_)p.close();else{b+=M.byteLength;let A=new ProgressEvent("progress",{lengthComputable:g,loaded:b,total:f});for(let C=0,v=h.length;C<v;C++){let T=h[C];T.onProgress&&T.onProgress(A)}p.enqueue(M),y()}},_=>{p.error(_)})}}});return new Response(m)}else throw new Uu(`fetch for "${c.url}" responded with ${c.status}: ${c.statusText}`,c)}).then(c=>{switch(l){case"arraybuffer":return c.arrayBuffer();case"blob":return c.blob();case"document":return c.text().then(h=>new DOMParser().parseFromString(h,a));case"json":return c.json();default:if(a==="")return c.text();{let u=/charset="?([^;"\s]*)"?/i.exec(a),d=u&&u[1]?u[1].toLowerCase():void 0,f=new TextDecoder(d);return c.arrayBuffer().then(g=>f.decode(g))}}}).then(c=>{ts.add(`file:${e}`,c);let h=Ts[e];delete Ts[e];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onLoad&&f.onLoad(c)}}).catch(c=>{let h=Ts[e];if(h===void 0)throw this.manager.itemError(e),c;delete Ts[e];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onError&&f.onError(c)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},jr=new WeakMap,Ec=class extends as{constructor(e){super(e)}load(e,t,n,s){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=ts.get(`image:${e}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(e),setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);else{let u=jr.get(o);u===void 0&&(u=[],jr.set(o,u)),u.push({onLoad:t,onError:s})}return o}let a=ro("img");function l(){h(),t&&t(this);let u=jr.get(this)||[];for(let d=0;d<u.length;d++){let f=u[d];f.onLoad&&f.onLoad(this)}jr.delete(this),r.manager.itemEnd(e)}function c(u){h(),s&&s(u),ts.remove(`image:${e}`);let d=jr.get(this)||[];for(let f=0;f<d.length;f++){let g=d[f];g.onError&&g.onError(u)}jr.delete(this),r.manager.itemError(e),r.manager.itemEnd(e)}function h(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),ts.add(`image:${e}`,a),r.manager.itemStart(e),a.fetchPriority=this.priority,a.src=e,a}},Ua=class extends as{constructor(e){super(e)}load(e,t,n,s){let r=new Zn,o=new Ec(this.manager);return o.setPriority(this.priority),o.setCache(this.cache),o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(e,function(a){r.image=a,r.needsUpdate=!0,t!==void 0&&t(r)},n,s),r}},br=class extends dn{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new rt(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Fa=class extends br{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(dn.DEFAULT_UP),this.updateMatrix(),this.groundColor=new rt(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Eu=new ut,xp=new F,yp=new F,yo=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Re(512,512),this.mapType=oi,this.map=null,this.mapPass=null,this.matrix=new ut,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new er,this._frameExtents=new Re(1,1),this._viewportCount=1,this._viewports=[new un(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;xp.setFromMatrixPosition(e.matrixWorld),t.position.copy(xp),yp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(yp),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){Eu.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Eu,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,o=s?s.z/r.x:1,a=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===so||e.reversedDepth?t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,1,0,0,0,0,1):t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,.5,.5,0,0,0,1),t.multiply(Eu)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Yl=new F,Kl=new bn,Qi=new F,Oa=class extends dn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ut,this.projectionMatrix=new ut,this.projectionMatrixInverse=new ut,this.coordinateSystem=Ai,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Yl,Kl,Qi),Qi.x===1&&Qi.y===1&&Qi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Yl,Kl,Qi.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Yl,Kl,Qi),Qi.x===1&&Qi.y===1&&Qi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Yl,Kl,Qi.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},$s=new F,vp=new Re,_p=new Re,Wn=class extends Oa{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=xr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(sa*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return xr*2*Math.atan(Math.tan(sa*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){$s.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set($s.x,$s.y).multiplyScalar(-e/$s.z),$s.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set($s.x,$s.y).multiplyScalar(-e/$s.z)}getViewSize(e,t){return this.getViewBounds(e,vp,_p),t.subVectors(_p,vp)}setViewOffset(e,t,n,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(sa*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,t-=o.offsetY*n/c,s*=o.width/l,n*=o.height/c}let a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Fu=class extends yo{constructor(){super(new Wn(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=xr*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},Bs=class extends br{constructor(e,t,n=0,s=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(dn.DEFAULT_UP),this.updateMatrix(),this.target=new dn,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new Fu}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},Ou=class extends yo{constructor(){super(new Wn(90,1,.5,500)),this.isPointLightShadow=!0}},wn=class extends br{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new Ou}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},ks=class extends Oa{constructor(e=-1,t=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,o=n+e,a=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Bu=class extends yo{constructor(){super(new ks(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},ir=class extends br{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(dn.DEFAULT_UP),this.updateMatrix(),this.target=new dn,this.shadow=new Bu}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},zs=class{static extractUrlBase(e){let t=e.lastIndexOf("/");return t===-1?"./":e.slice(0,t+1)}static resolveURL(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}},Tu=new WeakMap,Ba=class extends as{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&Et("ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&Et("ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=ts.get(`image-bitmap:${e}`);if(o!==void 0){if(r.manager.itemStart(e),o.then){o.then(c=>{Tu.has(o)===!0?(s&&s(Tu.get(o)),r.manager.itemError(e),r.manager.itemEnd(e)):(t&&t(c),r.manager.itemEnd(e))});return}setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);return}let a={};a.credentials=this.withCredentials||this.crossOrigin!=="anonymous"?"include":"same-origin",a.headers=this.requestHeader,a.priority=this.priority,a.cache=this.cache,a.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let l=fetch(e,a).then(function(c){return c.blob()}).then(function(c){return createImageBitmap(c,Object.assign({},r.options,{colorSpaceConversion:"none"}))}).then(function(c){return ts.add(`image-bitmap:${e}`,c),t&&t(c),r.manager.itemEnd(e),c}).catch(function(c){s&&s(c),Tu.set(l,c),ts.remove(`image-bitmap:${e}`),r.manager.itemError(e),r.manager.itemEnd(e)});ts.add(`image-bitmap:${e}`,l),r.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},Qr=-90,eo=1,vo=class extends dn{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Wn(Qr,eo,e,t);s.layers=this.layers,this.add(s);let r=new Wn(Qr,eo,e,t);r.layers=this.layers,this.add(r);let o=new Wn(Qr,eo,e,t);o.layers=this.layers,this.add(o);let a=new Wn(Qr,eo,e,t);a.layers=this.layers,this.add(a);let l=new Wn(Qr,eo,e,t);l.layers=this.layers,this.add(l);let c=new Wn(Qr,eo,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,o,a,l]=t;for(let c of t)this.remove(c);if(e===Ai)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===so)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,h]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;let b=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let m=!1;e.isWebGLRenderer===!0?m=e.state.buffers.depth.getReversed():m=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,2,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,3,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=b,e.setRenderTarget(n,5,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,d,f),e.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},Tc=class extends Wn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},ka=class{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=nx.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}};dd="\\[\\]\\.:\\/",ix=new RegExp("["+dd+"]","g"),fd="[^"+dd+"]",sx="[^"+dd.replace("\\.","")+"]",rx=/((?:WC+[\/:])*)/.source.replace("WC",fd),ox=/(WCOD+)?/.source.replace("WCOD",sx),ax=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",fd),lx=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",fd),cx=new RegExp("^"+rx+ox+ax+lx+"$"),hx=["material","materials","bones","map"],ku=class{constructor(e,t,n){let s=n||Mn.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},Mn=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(ix,"")}static parseTrackName(e){let t=cx.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);hx.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===t||a.uuid===t)return a;let l=n(a.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){Et("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){It("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){It("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){It("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){It("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){It("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){It("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){It("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let o=e[s];if(o===void 0){let c=t.nodeName;It("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){It("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){It("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Mn.Composite=ku;Mn.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Mn.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Mn.prototype.GetterByBindingType=[Mn.prototype._getValue_direct,Mn.prototype._getValue_array,Mn.prototype._getValue_arrayElement,Mn.prototype._getValue_toArray];Mn.prototype.SetterByBindingTypeAndVersioning=[[Mn.prototype._setValue_direct,Mn.prototype._setValue_direct_setNeedsUpdate,Mn.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Mn.prototype._setValue_array,Mn.prototype._setValue_array_setNeedsUpdate,Mn.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Mn.prototype._setValue_arrayElement,Mn.prototype._setValue_arrayElement_setNeedsUpdate,Mn.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Mn.prototype._setValue_fromArray,Mn.prototype._setValue_fromArray_setNeedsUpdate,Mn.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];DM=new Float32Array(1),Mp=new ut,Er=class{constructor(e,t,n=0,s=1/0){this.ray=new Qs(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new lo,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):It("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Mp.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Mp),this}intersectObject(e,t=!0,n=[]){return zu(e,this,n,t),n.sort(Sp),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)zu(e[s],this,n,t);return n.sort(Sp),n}};Hu=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:wc}}));typeof window<"u"&&(window.__THREE__?Et("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=wc)});function Im(){let i=null,e=!1,t=null,n=null;function s(r,o){n=i.requestAnimationFrame(s),t(r,o)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function dx(i){let e=new WeakMap;function t(a,l){let c=a.array,h=a.usage,u=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,h),a.onUploadCallback();let f;if(c instanceof Float32Array)f=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)f=i.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)f=i.SHORT;else if(c instanceof Uint32Array)f=i.UNSIGNED_INT;else if(c instanceof Int32Array)f=i.INT;else if(c instanceof Int8Array)f=i.BYTE;else if(c instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:f,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,l,c){let h=l.array,u=l.updateRanges;if(i.bindBuffer(c,a),u.length===0)i.bufferSubData(c,0,h);else{u.sort((f,g)=>f.start-g.start);let d=0;for(let f=1;f<u.length;f++){let g=u[d],b=u[f];b.start<=g.start+g.count+1?g.count=Math.max(g.count,b.start+b.count-g.start):(++d,u[d]=b)}u.length=d+1;for(let f=0,g=u.length;f<g;f++){let b=u[f];i.bufferSubData(c,b.start*h.BYTES_PER_ELEMENT,h,b.start,b.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=e.get(a);l&&(i.deleteBuffer(l.buffer),e.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=e.get(a);(!h||h.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let c=e.get(a);if(c===void 0)e.set(a,t(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}function Yv(i,e,t,n,s,r){let o=new rt(0),a=s===!0?0:1,l,c,h=null,u=0,d=null;function f(y){let _=y.isScene===!0?y.background:null;if(_&&_.isTexture){let M=y.backgroundBlurriness>0;_=e.get(_,M)}return _}function g(y){let _=!1,M=f(y);M===null?m(o,a):M&&M.isColor&&(m(M,1),_=!0);let A=i.xr.getEnvironmentBlendMode();A==="additive"?t.buffers.color.setClear(0,0,0,1,r):A==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||_)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function b(y,_){let M=f(_);M&&M.isCubeTexture?(c===void 0&&(c=new me(new Tt(1,1,1),new mn({name:"BackgroundCubeMaterial",uniforms:Pr(us.backgroundCube.uniforms),vertexShader:us.backgroundCube.vertexShader,fragmentShader:us.backgroundCube.fragmentShader,side:Nn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(A,C,v){this.matrixWorld.copyPosition(v.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=M,c.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(qv.makeRotationFromEuler(_.backgroundRotation)).transpose(),M.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Lm),c.material.toneMapped=zt.getTransfer(M.colorSpace)!==cn,(h!==M||u!==M.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,h=M,u=M.version,d=i.toneMapping),c.layers.enableAll(),y.unshift(c,c.geometry,c.material,0,0,null)):M&&M.isTexture&&(l===void 0&&(l=new me(new Zt(2,2),new mn({name:"BackgroundMaterial",uniforms:Pr(us.background.uniforms),vertexShader:us.background.vertexShader,fragmentShader:us.background.fragmentShader,side:ls,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=M,l.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,l.material.toneMapped=zt.getTransfer(M.colorSpace)!==cn,M.matrixAutoUpdate===!0&&M.updateMatrix(),l.material.uniforms.uvTransform.value.copy(M.matrix),(h!==M||u!==M.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,h=M,u=M.version,d=i.toneMapping),l.layers.enableAll(),y.unshift(l,l.geometry,l.material,0,0,null))}function m(y,_){y.getRGB(xh,ud(i)),t.buffers.color.setClear(xh.r,xh.g,xh.b,_,r)}function p(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return o},setClearColor:function(y,_=1){o.set(y),a=_,m(o,a)},getClearAlpha:function(){return a},setClearAlpha:function(y){a=y,m(o,a)},render:g,addToRenderList:b,dispose:p}}function Kv(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,o=!1;function a(P,R,z,N,V){let j=!1,Y=u(P,N,z,R);r!==Y&&(r=Y,c(r.object)),j=f(P,N,z,V),j&&g(P,N,z,V),V!==null&&e.update(V,i.ELEMENT_ARRAY_BUFFER),(j||o)&&(o=!1,M(P,R,z,N),V!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(V).buffer))}function l(){return i.createVertexArray()}function c(P){return i.bindVertexArray(P)}function h(P){return i.deleteVertexArray(P)}function u(P,R,z,N){let V=N.wireframe===!0,j=n[R.id];j===void 0&&(j={},n[R.id]=j);let Y=P.isInstancedMesh===!0?P.id:0,ye=j[Y];ye===void 0&&(ye={},j[Y]=ye);let Q=ye[z.id];Q===void 0&&(Q={},ye[z.id]=Q);let fe=Q[V];return fe===void 0&&(fe=d(l()),Q[V]=fe),fe}function d(P){let R=[],z=[],N=[];for(let V=0;V<t;V++)R[V]=0,z[V]=0,N[V]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:R,enabledAttributes:z,attributeDivisors:N,object:P,attributes:{},index:null}}function f(P,R,z,N){let V=r.attributes,j=R.attributes,Y=0,ye=z.getAttributes();for(let Q in ye)if(ye[Q].location>=0){let he=V[Q],Me=j[Q];if(Me===void 0&&(Q==="instanceMatrix"&&P.instanceMatrix&&(Me=P.instanceMatrix),Q==="instanceColor"&&P.instanceColor&&(Me=P.instanceColor)),he===void 0||he.attribute!==Me||Me&&he.data!==Me.data)return!0;Y++}return r.attributesNum!==Y||r.index!==N}function g(P,R,z,N){let V={},j=R.attributes,Y=0,ye=z.getAttributes();for(let Q in ye)if(ye[Q].location>=0){let he=j[Q];he===void 0&&(Q==="instanceMatrix"&&P.instanceMatrix&&(he=P.instanceMatrix),Q==="instanceColor"&&P.instanceColor&&(he=P.instanceColor));let Me={};Me.attribute=he,he&&he.data&&(Me.data=he.data),V[Q]=Me,Y++}r.attributes=V,r.attributesNum=Y,r.index=N}function b(){let P=r.newAttributes;for(let R=0,z=P.length;R<z;R++)P[R]=0}function m(P){p(P,0)}function p(P,R){let z=r.newAttributes,N=r.enabledAttributes,V=r.attributeDivisors;z[P]=1,N[P]===0&&(i.enableVertexAttribArray(P),N[P]=1),V[P]!==R&&(i.vertexAttribDivisor(P,R),V[P]=R)}function y(){let P=r.newAttributes,R=r.enabledAttributes;for(let z=0,N=R.length;z<N;z++)R[z]!==P[z]&&(i.disableVertexAttribArray(z),R[z]=0)}function _(P,R,z,N,V,j,Y){Y===!0?i.vertexAttribIPointer(P,R,z,V,j):i.vertexAttribPointer(P,R,z,N,V,j)}function M(P,R,z,N){b();let V=N.attributes,j=z.getAttributes(),Y=R.defaultAttributeValues;for(let ye in j){let Q=j[ye];if(Q.location>=0){let fe=V[ye];if(fe===void 0&&(ye==="instanceMatrix"&&P.instanceMatrix&&(fe=P.instanceMatrix),ye==="instanceColor"&&P.instanceColor&&(fe=P.instanceColor)),fe!==void 0){let he=fe.normalized,Me=fe.itemSize,Le=e.get(fe);if(Le===void 0)continue;let pe=Le.buffer,Pe=Le.type,Be=Le.bytesPerElement,Ne=Pe===i.INT||Pe===i.UNSIGNED_INT||fe.gpuType===Lc;if(fe.isInterleavedBufferAttribute){let Ce=fe.data,Ge=Ce.isInterleavedBuffer===!0?Ce.stride:Ce.itemSize,ct=fe.offset;if(Ce.isInstancedInterleavedBuffer||Ce.isInstancedBufferAttribute){for(let Ze=0;Ze<Q.locationSize;Ze++)p(Q.location+Ze,Ce.meshPerAttribute);P.isInstancedMesh!==!0&&N._maxInstanceCount===void 0&&(N._maxInstanceCount=Ce.meshPerAttribute*Ce.count)}else for(let Ze=0;Ze<Q.locationSize;Ze++)m(Q.location+Ze);i.bindBuffer(i.ARRAY_BUFFER,pe);for(let Ze=0;Ze<Q.locationSize;Ze++)_(Q.location+Ze,Me/Q.locationSize,Pe,he,Ge*Be,(ct+Me/Q.locationSize*Ze)*Be,Ne)}else{if(fe.isInstancedBufferAttribute){for(let Ce=0;Ce<Q.locationSize;Ce++)p(Q.location+Ce,fe.meshPerAttribute);P.isInstancedMesh!==!0&&N._maxInstanceCount===void 0&&(N._maxInstanceCount=fe.meshPerAttribute*fe.count)}else for(let Ce=0;Ce<Q.locationSize;Ce++)m(Q.location+Ce);i.bindBuffer(i.ARRAY_BUFFER,pe);for(let Ce=0;Ce<Q.locationSize;Ce++)_(Q.location+Ce,Me/Q.locationSize,Pe,he,Me*Be,Me/Q.locationSize*Ce*Be,Ne)}}else if(Y!==void 0){let he=Y[ye];if(he!==void 0)switch(he.length){case 2:i.vertexAttrib2fv(Q.location,he);break;case 3:i.vertexAttrib3fv(Q.location,he);break;case 4:i.vertexAttrib4fv(Q.location,he);break;default:i.vertexAttrib1fv(Q.location,he)}}}}y()}function A(){U();for(let P in n){let R=n[P];for(let z in R){let N=R[z];for(let V in N){let j=N[V];for(let Y in j)h(j[Y].object),delete j[Y];delete N[V]}}delete n[P]}}function C(P){if(n[P.id]===void 0)return;let R=n[P.id];for(let z in R){let N=R[z];for(let V in N){let j=N[V];for(let Y in j)h(j[Y].object),delete j[Y];delete N[V]}}delete n[P.id]}function v(P){for(let R in n){let z=n[R];for(let N in z){let V=z[N];if(V[P.id]===void 0)continue;let j=V[P.id];for(let Y in j)h(j[Y].object),delete j[Y];delete V[P.id]}}}function T(P){for(let R in n){let z=n[R],N=P.isInstancedMesh===!0?P.id:0,V=z[N];if(V!==void 0){for(let j in V){let Y=V[j];for(let ye in Y)h(Y[ye].object),delete Y[ye];delete V[j]}delete z[N],Object.keys(z).length===0&&delete n[R]}}}function U(){S(),o=!0,r!==s&&(r=s,c(r.object))}function S(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:U,resetDefaultState:S,dispose:A,releaseStatesOfGeometry:C,releaseStatesOfObject:T,releaseStatesOfProgram:v,initAttributes:b,enableAttribute:m,disableUnusedAttributes:y}}function Zv(i,e,t){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),t.update(c,n,1)}function o(l,c,h){h!==0&&(i.drawArraysInstanced(n,l,c,h),t.update(c,n,h))}function a(l,c,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let d=0;for(let f=0;f<h;f++)d+=c[f];t.update(d,n,1)}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a}function $v(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let v=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(v.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(v){return!(v!==xi&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(v){let T=v===Hn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(v!==oi&&v!==Si&&!T&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(v){if(v==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";v="mediump"}return v==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(Et("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let u=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),d=t.logarithmicDepthBuffer===!0&&u===!1;t.reversedDepthBuffer===!0&&u===!1&&Et("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&u===!0&&Et("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),b=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),y=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),_=i.getParameter(i.MAX_VARYING_VECTORS),M=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),A=i.getParameter(i.MAX_SAMPLES),C=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:u,maxTextures:f,maxVertexTextures:g,maxTextureSize:b,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:y,maxVaryings:_,maxFragmentUniforms:M,maxSamples:A,samples:C}}function Jv(i){let e=this,t=null,n=0,s=!1,r=!1,o=new Vi,a=new Ft,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){let f=u.length!==0||d||n!==0||s;return s=d,n=u.length,f},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){t=h(u,d,0)},this.setState=function(u,d,f){let g=u.clippingPlanes,b=u.clipIntersection,m=u.clipShadows,p=i.get(u);if(!s||g===null||g.length===0||r&&!m)r?h(null):c();else{let y=r?0:n,_=y*4,M=p.clippingState||null;l.value=M,M=h(g,d,_,f);for(let A=0;A!==_;++A)M[A]=t[A];p.clippingState=M,this.numIntersection=b?this.numPlanes:0,this.numPlanes+=y}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(u,d,f,g){let b=u!==null?u.length:0,m=null;if(b!==0){if(m=l.value,g!==!0||m===null){let p=f+b*4,y=d.matrixWorldInverse;a.getNormalMatrix(y),(m===null||m.length<p)&&(m=new Float32Array(p));for(let _=0,M=f;_!==b;++_,M+=4)o.copy(u[_]).applyMatrix4(y,a),o.normal.toArray(m,M),m[M+3]=o.constant}l.value=m,l.needsUpdate=!0}return e.numPlanes=b,e.numIntersection=0,m}}function um(i,e,t){return new il(i,{minFilter:Ii,generateMipmaps:e,type:Hn,colorSpace:ui,depthBuffer:t})}function sl(i,e,t){return new mn({name:i,uniforms:e,vertexShader:Vt.cube_vert,fragmentShader:t,side:Nn,blending:ei,depthTest:!1,depthWrite:!1})}function i_(){return sl("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Dm}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function s_(){return sl("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Nm}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function r_(){return sl("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Qv}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function dm(){return sl("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function fm(){return sl("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function o_(i){let e=new WeakMap,t=new WeakMap,n=null;function s(d,f=!1){return d==null?null:f?o(d):r(d)}function r(d){if(d&&d.isTexture){let f=d.mapping;if(f===Cc||f===Pc)if(e.has(d)){let g=e.get(d).texture;return a(g,d.mapping)}else{let g=d.image;if(g&&g.height>0){let b=new il(g.height);return b.fromEquirectangularTexture(i,d),e.set(d,b),d.addEventListener("dispose",c),a(b.texture,d.mapping)}else return null}}return d}function o(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let f=d.mapping,g=f===Cc||f===Pc,b=f===Rr||f===So;if(g||b){let m=t.get(d),p=m!==void 0?m.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==p)return n===null&&(n=new Ro(i)),m=g?n.fromEquirectangular(d,m):n.fromCubemap(d,m),m.texture.pmremVersion=d.pmremVersion,t.set(d,m),m.texture;if(m!==void 0)return m.texture;{let y=d.image;return g&&y&&y.height>0||b&&y&&l(y)?(n===null&&(n=new Ro(i)),m=g?n.fromEquirectangular(d):n.fromCubemap(d),m.texture.pmremVersion=d.pmremVersion,t.set(d,m),d.addEventListener("dispose",h),m.texture):null}}}return d}function a(d,f){return f===Cc?d.mapping=Rr:f===Pc&&(d.mapping=So),d}function l(d){let f=0,g=6;for(let b=0;b<g;b++)d[b]!==void 0&&f++;return f===g}function c(d){let f=d.target;f.removeEventListener("dispose",c);let g=e.get(f);g!==void 0&&(e.delete(f),g.dispose())}function h(d){let f=d.target;f.removeEventListener("dispose",h);let g=t.get(f);g!==void 0&&(t.delete(f),g.dispose())}function u(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:u}}function a_(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&pr("WebGLRenderer: "+n+" extension not supported."),s}}}function l_(i,e,t,n){let s={},r=new WeakMap,o=new FinalizationRegistry(g=>delete s[g]);function a(g){l(g.target)}function l(g){g.index!==null&&e.remove(g.index);for(let m in g.attributes)e.remove(g.attributes[m]);g.removeEventListener("dispose",a),delete s[g.id],o.unregister(g);let b=r.get(g);b&&(e.remove(b),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,t.memory.geometries--}function c(g,b){return s[b.id]!==void 0||(b.addEventListener("dispose",a),s[b.id]=new WeakRef(b),o.register(b,b.id,b),t.memory.geometries++),b}function h(g){let b=g.attributes;for(let m in b)e.update(b[m],i.ARRAY_BUFFER)}function u(g){let b=g.index,m=g.attributes.position,p=0;if(m===void 0)return;let y=b!==null?b.array.length:m.array.length/3-1,_=m.count>=65535?fa:da,M=new _(Math.ceil(y/3)*6,1),A=M.array;if(b!==null){let v=b.array;p=b.version;for(let T=0,U=0;T<y;T+=3){let S=v[T+0],P=v[T+1],R=v[T+2];A[U++]=S,A[U++]=P,A[U++]=P,A[U++]=R,A[U++]=R,A[U++]=S}}else{p=m.version;for(let v=0,T=0;v<y;v+=3){let U=v+0,S=v+1,P=v+2;A[T++]=U,A[T++]=S,A[T++]=S,A[T++]=P,A[T++]=P,A[T++]=U}}M.version=p;let C=r.get(g);C&&e.remove(C),r.set(g,M)}function d(g){let b=r.get(g);if(b){let m=g.index;m!==null&&b.version<m.version&&u(g)}else u(g);return r.get(g)}function f(){for(let g in s){let b=s[g].deref();b!==void 0&&l(b)}}return{get:c,update:h,getWireframeAttribute:d,dispose:f}}function c_(i,e,t){let n;function s(u){n=u}let r,o;function a(u){r=u.type,o=u.bytesPerElement}function l(u,d){i.drawElements(n,d,r,u*o),t.update(d,n,1)}function c(u,d,f){f!==0&&(i.drawElementsInstanced(n,d,r,u*o,f),t.update(d,n,f))}function h(u,d,f){if(f===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,u,0,f);let b=0;for(let m=0;m<f;m++)b+=d[m];t.update(b,n,1)}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function h_(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(t.calls++,o){case i.TRIANGLES:t.triangles+=a*(r/3);break;case i.LINES:t.lines+=a*(r/2);break;case i.LINE_STRIP:t.lines+=a*(r-1);break;case i.LINE_LOOP:t.lines+=a*r;break;case i.POINTS:t.points+=a*r;break;default:It("WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function u_(i,e,t){let n=new WeakMap,s=new un;function r(o,a,l){let c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0,d=n.get(a);if(d===void 0||d.count!==u){let U=function(){v.dispose(),n.delete(a),a.removeEventListener("dispose",U)};d!==void 0&&d.texture.dispose();let f=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,b=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],y=a.morphAttributes.color||[],_=0;f===!0&&(_=1),g===!0&&(_=2),b===!0&&(_=3);let M=a.attributes.position.count*_,A=1;M>e.maxTextureSize&&(A=Math.ceil(M/e.maxTextureSize),M=e.maxTextureSize);let C=new Float32Array(M*A*4*u),v=new ha(C,M,A,u);v.type=Si,v.needsUpdate=!0;let T=_*4;for(let S=0;S<u;S++){let P=m[S],R=p[S],z=y[S],N=M*A*4*S;for(let V=0;V<P.count;V++){let j=V*T;f===!0&&(s.fromBufferAttribute(P,V),C[N+j+0]=s.x,C[N+j+1]=s.y,C[N+j+2]=s.z,C[N+j+3]=0),g===!0&&(s.fromBufferAttribute(R,V),C[N+j+4]=s.x,C[N+j+5]=s.y,C[N+j+6]=s.z,C[N+j+7]=0),b===!0&&(s.fromBufferAttribute(z,V),C[N+j+8]=s.x,C[N+j+9]=s.y,C[N+j+10]=s.z,C[N+j+11]=z.itemSize===4?s.w:1)}}d={count:u,texture:v,size:new Re(M,A)},n.set(a,d),a.addEventListener("dispose",U)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,t);else{let f=0;for(let b=0;b<c.length;b++)f+=c[b];let g=a.morphTargetsRelative?1:1-f;l.getUniforms().setValue(i,"morphTargetBaseInfluence",g),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function d_(i,e,t,n,s){let r=new WeakMap;function o(c){let h=s.render.frame,u=c.geometry,d=e.get(c,u);if(r.get(d)!==h&&(e.update(d),r.set(d,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let f=c.skeleton;r.get(f)!==h&&(f.update(),r.set(f,h))}return d}function a(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:o,dispose:a}}function p_(i,e,t,n,s,r){let o=new En(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),a=null,l=null,c=null,h=new en;h.setAttribute("position",new Ot([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Ot([0,2,0,0,2,0],2));let u=new go({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),d=new me(h,u),f=new ks(-1,1,1,-1,0,1),g=null,b=null,m=!1,p,y=null,_=[],M=!1;this.setSize=function(A,C){o.setSize(A,C),a!==null&&a.setSize(A,C),l!==null&&l.setSize(A,C);for(let v=0;v<_.length;v++){let T=_[v];T.setSize&&T.setSize(A,C)}},this.setEffects=function(A){_=A,M=_.length>0&&_[0].isRenderPass===!0;let C=o.width,v=o.height;_.length>0&&a===null&&(a=new En(C,v,{type:Hn,depthBuffer:!1,stencilBuffer:!1}),l=new En(C,v,{type:Hn,depthBuffer:!1,stencilBuffer:!1}));let T=s===!0&&_.some(U=>U.needsDepthTexture===!0);T!==(o.depthTexture!==null)&&(T===!0&&c===null&&(c=new qi(C,v),r===!0&&(c.format=Zi,c.type=Hs)),o.dispose(),o.depthTexture=T?c:null,o.resolveDepthBuffer=T,o.storeMultisampledDepthBuffer=T);for(let U=0;U<_.length;U++){let S=_[U];S.setSize&&S.setSize(C,v),T&&S.needsDepthTexture===!0&&S.setDepthTexture&&S.setDepthTexture(c)}},this.begin=function(A,C){if(m||A.toneMapping===cs&&_.length===0)return!1;if(y=C,C!==null){let v=C.width,T=C.height;(o.width!==v||o.height!==T)&&this.setSize(v,T)}return M===!1&&A.setRenderTarget(o),p=A.toneMapping,A.toneMapping=cs,!0},this.hasRenderPass=function(){return M},this.end=function(A,C){A.toneMapping=p,m=!0;let v=o,T=a;for(let U=0;U<_.length;U++){let S=_[U];S.enabled!==!1&&(S.render(A,T,v,C),S.needsSwap!==!1&&(v=T,T=T===a?l:a))}if(g!==A.outputColorSpace||b!==A.toneMapping){g=A.outputColorSpace,b=A.toneMapping,u.defines={},zt.getTransfer(g)===cn&&(u.defines.SRGB_TRANSFER="");let U=f_[b];U&&(u.defines[U]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=v.texture,A.setRenderTarget(y),A.render(d,f),y=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){o.dispose(),a!==null&&a.dispose(),l!==null&&l.dispose(),h.dispose(),u.dispose()}}function Co(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=pm[s];if(r===void 0&&(r=new Float32Array(s),pm[s]=r),e!==0){n.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,i[o].toArray(r,a)}return r}function Jn(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function jn(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function _h(i,e){let t=mm[e];t===void 0&&(t=new Int32Array(e),mm[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function m_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function g_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Jn(t,e))return;i.uniform2fv(this.addr,e),jn(t,e)}}function x_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Jn(t,e))return;i.uniform3fv(this.addr,e),jn(t,e)}}function y_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Jn(t,e))return;i.uniform4fv(this.addr,e),jn(t,e)}}function v_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Jn(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),jn(t,e)}else{if(Jn(t,n))return;ym.set(n),i.uniformMatrix2fv(this.addr,!1,ym),jn(t,n)}}function __(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Jn(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),jn(t,e)}else{if(Jn(t,n))return;xm.set(n),i.uniformMatrix3fv(this.addr,!1,xm),jn(t,n)}}function M_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Jn(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),jn(t,e)}else{if(Jn(t,n))return;gm.set(n),i.uniformMatrix4fv(this.addr,!1,gm),jn(t,n)}}function S_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function b_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Jn(t,e))return;i.uniform2iv(this.addr,e),jn(t,e)}}function E_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Jn(t,e))return;i.uniform3iv(this.addr,e),jn(t,e)}}function T_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Jn(t,e))return;i.uniform4iv(this.addr,e),jn(t,e)}}function w_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function A_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Jn(t,e))return;i.uniform2uiv(this.addr,e),jn(t,e)}}function R_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Jn(t,e))return;i.uniform3uiv(this.addr,e),jn(t,e)}}function C_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Jn(t,e))return;i.uniform4uiv(this.addr,e),jn(t,e)}}function Mh(i){return i.version===0&&(i.compareFunction=id,i.needsUpdate=!0),i}function P_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=Mh(Fm):r=Um,t.setTexture2D(e||r,s)}function I_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||km,s)}function L_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=Mh(Om):r=zm,t.setTextureCube(e||r,s)}function D_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||Bm,s)}function N_(i){switch(i){case 5126:return m_;case 35664:return g_;case 35665:return x_;case 35666:return y_;case 35674:return v_;case 35675:return __;case 35676:return M_;case 5124:case 35670:return S_;case 35667:case 35671:return b_;case 35668:case 35672:return E_;case 35669:case 35673:return T_;case 5125:return w_;case 36294:return A_;case 36295:return R_;case 36296:return C_;case 35678:case 36198:case 36298:case 36306:case 35682:return P_;case 35679:case 36299:case 36307:return I_;case 35680:case 36300:case 36308:case 36293:return L_;case 36289:case 36303:case 36311:case 36292:return D_}}function U_(i,e){i.uniform1fv(this.addr,e)}function F_(i,e){let t=Co(e,this.size,2);i.uniform2fv(this.addr,t)}function O_(i,e){let t=Co(e,this.size,3);i.uniform3fv(this.addr,t)}function B_(i,e){let t=Co(e,this.size,4);i.uniform4fv(this.addr,t)}function k_(i,e){let t=Co(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function z_(i,e){let t=Co(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function H_(i,e){let t=Co(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function G_(i,e){i.uniform1iv(this.addr,e)}function V_(i,e){i.uniform2iv(this.addr,e)}function W_(i,e){i.uniform3iv(this.addr,e)}function X_(i,e){i.uniform4iv(this.addr,e)}function q_(i,e){i.uniform1uiv(this.addr,e)}function Y_(i,e){i.uniform2uiv(this.addr,e)}function K_(i,e){i.uniform3uiv(this.addr,e)}function Z_(i,e){i.uniform4uiv(this.addr,e)}function $_(i,e,t){let n=this.cache,s=e.length,r=_h(t,s);Jn(n,r)||(i.uniform1iv(this.addr,r),jn(n,r));let o;this.type===i.SAMPLER_2D_SHADOW?o=Mh(Fm):o=Um;for(let a=0;a!==s;++a)t.setTexture2D(e[a]||o,r[a])}function J_(i,e,t){let n=this.cache,s=e.length,r=_h(t,s);Jn(n,r)||(i.uniform1iv(this.addr,r),jn(n,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||km,r[o])}function j_(i,e,t){let n=this.cache,s=e.length,r=_h(t,s);Jn(n,r)||(i.uniform1iv(this.addr,r),jn(n,r));let o;this.type===i.SAMPLER_CUBE_SHADOW?o=Mh(Om):o=zm;for(let a=0;a!==s;++a)t.setTextureCube(e[a]||o,r[a])}function Q_(i,e,t){let n=this.cache,s=e.length,r=_h(t,s);Jn(n,r)||(i.uniform1iv(this.addr,r),jn(n,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||Bm,r[o])}function e1(i){switch(i){case 5126:return U_;case 35664:return F_;case 35665:return O_;case 35666:return B_;case 35674:return k_;case 35675:return z_;case 35676:return H_;case 5124:case 35670:return G_;case 35667:case 35671:return V_;case 35668:case 35672:return W_;case 35669:case 35673:return X_;case 5125:return q_;case 36294:return Y_;case 36295:return K_;case 36296:return Z_;case 35678:case 36198:case 36298:case 36306:case 35682:return $_;case 35679:case 36299:case 36307:return J_;case 35680:case 36300:case 36308:case 36293:return j_;case 36289:case 36303:case 36311:case 36292:return Q_}}function vm(i,e){i.seq.push(e),i.map[e.id]=e}function t1(i,e,t){let n=i.name,s=n.length;for(gd.lastIndex=0;;){let r=gd.exec(n),o=gd.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){vm(t,c===void 0?new yd(a,i,e):new vd(a,i,e));break}else{let u=t.map[a];u===void 0&&(u=new _d(a),vm(t,u)),t=u}}}function _m(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}function s1(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){let a=o+1;n.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return n.join(`
`)}function r1(i){zt._getMatrix(Mm,zt.workingColorSpace,i);let e=`mat3( ${Mm.elements.map(t=>t.toFixed(4))} )`;switch(zt.getTransfer(i)){case la:return[e,"LinearTransferOETF"];case cn:return[e,"sRGBTransferOETF"];default:return Et("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function Sm(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return t.toUpperCase()+`

`+r+`

`+s1(i.getShaderSource(e),a)}else return r}function o1(i,e){let t=r1(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}function l1(i,e){let t=a1[e];return t===void 0?(Et("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}function c1(){zt.getLuminanceCoefficients(yh);let i=yh.x.toFixed(4),e=yh.y.toFixed(4),t=yh.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function h1(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(nl).join(`
`)}function u1(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function d1(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),o=r.name,a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:i.getAttribLocation(e,o),locationSize:a}}return t}function nl(i){return i!==""}function bm(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function Em(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}function Md(i){return i.replace(f1,p1)}function p1(i,e){let t=Vt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Md(t)}function Tm(i){return i.replace(m1,g1)}function g1(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function wm(i){let e=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?e+=`
#define HIGH_PRECISION`:i.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function y1(i){return x1[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}function _1(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":v1[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}function S1(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":M1[i.combine]||"ENVMAP_BLENDING_NONE"}function b1(i,e,t,n){let s=i.getContext(),r=t.defines,o=t.vertexShader,a=t.fragmentShader,l=y1(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=_1(t),u=S1(t),d=h1(t),f=u1(r),g=s.createProgram(),b,m,p=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(b=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(nl).join(`
`),b.length>0&&(b+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(nl).join(`
`),m.length>0&&(m+=`
`)):(b=[wm(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(nl).join(`
`),m=[wm(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==cs?"#define TONE_MAPPING":"",t.toneMapping!==cs?Vt.tonemapping_pars_fragment:"",t.toneMapping!==cs?l1("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Vt.colorspace_pars_fragment,o1("linearToOutputTexel",t.outputColorSpace),c1(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(nl).join(`
`)),o=Md(o),o=bm(o,t),o=Em(o,t),a=Md(a),a=bm(a,t),a=Em(a,t),o=Tm(o),a=Tm(a),t.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,b=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+b,m=["#define varying in",t.glslVersion===rd?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===rd?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let y=p+b+o,_=p+m+a,M=_m(s,s.VERTEX_SHADER,y),A=_m(s,s.FRAGMENT_SHADER,_);s.attachShader(g,M),s.attachShader(g,A),t.index0AttributeName!==void 0?s.bindAttribLocation(g,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(g,0,"position"),s.linkProgram(g);function C(S){if(i.debug.checkShaderErrors){let P=s.getProgramInfoLog(g)||"",R=s.getShaderInfoLog(M)||"",z=s.getShaderInfoLog(A)||"",N=P.trim(),V=R.trim(),j=z.trim(),Y=!0,ye=!0;if(s.getProgramParameter(g,s.LINK_STATUS)===!1)if(Y=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,g,M,A);else{let Q=Sm(s,M,"vertex"),fe=Sm(s,A,"fragment");It("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(g,s.VALIDATE_STATUS)+`

Material Name: `+S.name+`
Material Type: `+S.type+`

Program Info Log: `+N+`
`+Q+`
`+fe)}else N!==""?Et("WebGLProgram: Program Info Log:",N):(V===""||j==="")&&(ye=!1);ye&&(S.diagnostics={runnable:Y,programLog:N,vertexShader:{log:V,prefix:b},fragmentShader:{log:j,prefix:m}})}s.deleteShader(M),s.deleteShader(A),v=new Ao(s,g),T=d1(s,g)}let v;this.getUniforms=function(){return v===void 0&&C(this),v};let T;this.getAttributes=function(){return T===void 0&&C(this),T};let U=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return U===!1&&(U=s.getProgramParameter(g,n1)),U},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(g),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=i1++,this.cacheKey=e,this.usedTimes=1,this.program=g,this.vertexShader=M,this.fragmentShader=A,this}function T1(i){return i===sr||i===ja||i===Qa}function w1(i,e,t,n,s,r){let o=new lo,a=new Sd,l=new Set,c=[],h=new Map,u=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function f(v){return l.add(v),v===0?"uv":`uv${v}`}function g(v,T,U,S,P,R){let z=S.fog,N=P.geometry,V=v.isMeshStandardMaterial||v.isMeshLambertMaterial||v.isMeshPhongMaterial?S.environment:null,j=v.isMeshStandardMaterial||v.isMeshLambertMaterial&&!v.envMap||v.isMeshPhongMaterial&&!v.envMap,Y=e.get(v.envMap||V,j),ye=d[v.type],Q=n.precision;v.precision!==null&&(Q=n.getMaxPrecision(v.precision),Q!==v.precision&&Et("WebGLProgram.getParameters:",v.precision,"not supported, using",Q,"instead."));let fe=N.morphAttributes.position||N.morphAttributes.normal||N.morphAttributes.color,he=fe!==void 0?fe.length:0,Me=0;N.morphAttributes.position!==void 0&&(Me=1),N.morphAttributes.normal!==void 0&&(Me=2),N.morphAttributes.color!==void 0&&(Me=3);let Le,pe,Pe,Be;if(ye){let le=us[ye];Le=le.vertexShader,pe=le.fragmentShader}else{Le=v.vertexShader,pe=v.fragmentShader;let le=a.getVertexShaderStage(v),Ve=a.getFragmentShaderStage(v);a.update(v,le,Ve),Pe=le.id,Be=Ve.id}let Ne=i.getRenderTarget(),Ce=i.state.buffers.depth.getReversed(),Ge=P.isInstancedMesh===!0,ct=P.isBatchedMesh===!0,Ze=!!v.map,ft=!!v.matcap,et=!!Y,Se=et&&Y.isPMREMTexture===!0,te=!!v.aoMap,x=!!v.lightMap,Ae=!!v.bumpMap&&v.wireframe===!1,q=!!v.normalMap,ve=!!v.displacementMap,Ie=!!v.emissiveMap,ot=!!v.metalnessMap,tt=!!v.roughnessMap,ke=v.anisotropy>0,W=v.clearcoat>0,Mt=v.diffuseRoughness>0,gt=v.dispersion>0,St=v.retroreflectivity>0,Te=v.iridescence>0,xt=v.sheen>0,Qe=v.transmission>0,$e=ke&&!!v.anisotropyMap,O=W&&!!v.clearcoatMap,w=W&&!!v.clearcoatNormalMap,re=W&&!!v.clearcoatRoughnessMap,we=Mt&&!!v.diffuseRoughnessMap,be=Te&&!!v.iridescenceMap,Fe=Te&&!!v.iridescenceThicknessMap,De=xt&&!!v.sheenColorMap,_e=xt&&!!v.sheenRoughnessMap,H=!!v.specularMap,J=!!v.specularColorMap,D=!!v.specularIntensityMap,X=Qe&&!!v.transmissionMap,$=Qe&&!!v.thicknessMap,ge=!!v.gradientMap,ce=!!v.alphaMap,oe=v.alphaTest>0,E=!!v.alphaHash,B=!!v.extensions,k=cs;v.toneMapped&&(Ne===null||Ne.isXRRenderTarget===!0)&&(k=i.toneMapping);let xe=Se?Y.isCompressedCubeTexture?Y.image[0].mipmaps:Y.mipmaps:null,ae={shaderID:ye,shaderType:v.type,shaderName:v.name,vertexShader:Le,fragmentShader:pe,defines:v.defines,customVertexShaderID:Pe,customFragmentShaderID:Be,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:Q,batching:ct,batchingColor:ct&&P._colorsTexture!==null,instancing:Ge,instancingColor:Ge&&P.instanceColor!==null,instancingMorph:Ge&&P.morphTexture!==null,outputColorSpace:Ne===null?i.outputColorSpace:Ne.isXRRenderTarget===!0?Ne.texture.colorSpace:zt.workingColorSpace,alphaToCoverage:!!v.alphaToCoverage,map:Ze,matcap:ft,envMap:et,envMapMode:et&&Y.mapping,envMapPMREM:Se,envMapMaxLod:Se?xe.length-1:null,envMapSize:Se?xe[0].width:null,aoMap:te,lightMap:x,bumpMap:Ae,normalMap:q,displacementMap:ve,emissiveMap:Ie,normalMapObjectSpace:q&&v.normalMapType===Xp,normalMapTangentSpace:q&&v.normalMapType===wo,packedNormalMap:q&&v.normalMapType===wo&&T1(v.normalMap.format),metalnessMap:ot,roughnessMap:tt,anisotropy:ke,anisotropyMap:$e,clearcoat:W,clearcoatMap:O,clearcoatNormalMap:w,clearcoatRoughnessMap:re,diffuseRoughness:Mt,diffuseRoughnessMap:we,dispersion:gt,retroreflection:St,iridescence:Te,iridescenceMap:be,iridescenceThicknessMap:Fe,sheen:xt,sheenColorMap:De,sheenRoughnessMap:_e,specularMap:H,specularColorMap:J,specularIntensityMap:D,transmission:Qe,transmissionMap:X,thicknessMap:$,gradientMap:ge,opaque:v.transparent===!1&&v.blending===Mo&&v.alphaToCoverage===!1,alphaMap:ce,alphaTest:oe,alphaHash:E,combine:v.combine,mapUv:Ze&&f(v.map.channel),aoMapUv:te&&f(v.aoMap.channel),lightMapUv:x&&f(v.lightMap.channel),bumpMapUv:Ae&&f(v.bumpMap.channel),normalMapUv:q&&f(v.normalMap.channel),displacementMapUv:ve&&f(v.displacementMap.channel),emissiveMapUv:Ie&&f(v.emissiveMap.channel),metalnessMapUv:ot&&f(v.metalnessMap.channel),roughnessMapUv:tt&&f(v.roughnessMap.channel),anisotropyMapUv:$e&&f(v.anisotropyMap.channel),clearcoatMapUv:O&&f(v.clearcoatMap.channel),clearcoatNormalMapUv:w&&f(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:re&&f(v.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:we&&f(v.diffuseRoughnessMap.channel),iridescenceMapUv:be&&f(v.iridescenceMap.channel),iridescenceThicknessMapUv:Fe&&f(v.iridescenceThicknessMap.channel),sheenColorMapUv:De&&f(v.sheenColorMap.channel),sheenRoughnessMapUv:_e&&f(v.sheenRoughnessMap.channel),specularMapUv:H&&f(v.specularMap.channel),specularColorMapUv:J&&f(v.specularColorMap.channel),specularIntensityMapUv:D&&f(v.specularIntensityMap.channel),transmissionMapUv:X&&f(v.transmissionMap.channel),thicknessMapUv:$&&f(v.thicknessMap.channel),alphaMapUv:ce&&f(v.alphaMap.channel),vertexTangents:!!N.attributes.tangent&&(q||ke),vertexNormals:!!N.attributes.normal,vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!N.attributes.color&&N.attributes.color.itemSize===4,pointsUvs:P.isPoints===!0&&!!N.attributes.uv&&(Ze||ce),fog:!!z,useFog:v.fog===!0,fogExp2:!!z&&z.isFogExp2,flatShading:v.wireframe===!1&&(v.flatShading===!0||N.attributes.normal===void 0&&q===!1&&(v.isMeshLambertMaterial||v.isMeshPhongMaterial||v.isMeshStandardMaterial||v.isMeshPhysicalMaterial)),sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:Ce,skinning:P.isSkinnedMesh===!0,hasPositionAttribute:N.attributes.position!==void 0,morphTargets:N.morphAttributes.position!==void 0,morphNormals:N.morphAttributes.normal!==void 0,morphColors:N.morphAttributes.color!==void 0,morphTargetsCount:he,morphTextureStride:Me,numSunLights:T.sun.length,numDirLights:T.directional.length,numPointLights:T.point.length,numSpotLights:T.spot.length,numSpotLightMaps:T.spotLightMap.length,numRectAreaLights:T.rectArea.length,numHemiLights:T.hemi.length,numSunLightShadows:T.sunShadowMap.length,numDirLightShadows:T.directionalShadowMap.length,numPointLightShadows:T.pointShadowMap.length,numSpotLightShadows:T.spotShadowMap.length,numSpotLightShadowsWithMaps:T.numSpotLightShadowsWithMaps,numLightProbes:T.numLightProbes,numLightProbeGrids:R.filter(le=>le.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:v.dithering,shadowMapEnabled:i.shadowMap.enabled&&U.length>0,shadowMapType:i.shadowMap.type,toneMapping:k,decodeVideoTexture:Ze&&v.map.isVideoTexture===!0&&zt.getTransfer(v.map.colorSpace)===cn,decodeVideoTextureEmissive:Ie&&v.emissiveMap.isVideoTexture===!0&&zt.getTransfer(v.emissiveMap.colorSpace)===cn,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===An,flipSided:v.side===Nn,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:B&&v.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(B&&v.extensions.multiDraw===!0||ct)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return ae.vertexUv1s=l.has(1),ae.vertexUv2s=l.has(2),ae.vertexUv3s=l.has(3),l.clear(),ae}function b(v){let T=[];if(v.shaderID?T.push(v.shaderID):(T.push(v.customVertexShaderID),T.push(v.customFragmentShaderID)),v.defines!==void 0)for(let U in v.defines)T.push(U),T.push(v.defines[U]);return v.isRawShaderMaterial===!1&&(m(T,v),p(T,v),T.push(i.outputColorSpace)),T.push(v.customProgramCacheKey),T.join()}function m(v,T){v.push(T.precision),v.push(T.outputColorSpace),v.push(T.envMapMode),v.push(T.envMapPMREM),v.push(T.envMapMaxLod),v.push(T.envMapSize),v.push(T.mapUv),v.push(T.alphaMapUv),v.push(T.lightMapUv),v.push(T.aoMapUv),v.push(T.bumpMapUv),v.push(T.normalMapUv),v.push(T.displacementMapUv),v.push(T.emissiveMapUv),v.push(T.metalnessMapUv),v.push(T.roughnessMapUv),v.push(T.anisotropyMapUv),v.push(T.clearcoatMapUv),v.push(T.clearcoatNormalMapUv),v.push(T.clearcoatRoughnessMapUv),v.push(T.diffuseRoughnessMapUv),v.push(T.iridescenceMapUv),v.push(T.iridescenceThicknessMapUv),v.push(T.sheenColorMapUv),v.push(T.sheenRoughnessMapUv),v.push(T.specularMapUv),v.push(T.specularColorMapUv),v.push(T.specularIntensityMapUv),v.push(T.transmissionMapUv),v.push(T.thicknessMapUv),v.push(T.combine),v.push(T.fogExp2),v.push(T.sizeAttenuation),v.push(T.morphTargetsCount),v.push(T.numSunLights),v.push(T.numDirLights),v.push(T.numPointLights),v.push(T.numSpotLights),v.push(T.numSpotLightMaps),v.push(T.numHemiLights),v.push(T.numRectAreaLights),v.push(T.numSunLightShadows),v.push(T.numDirLightShadows),v.push(T.numPointLightShadows),v.push(T.numSpotLightShadows),v.push(T.numSpotLightShadowsWithMaps),v.push(T.numLightProbes),v.push(T.numLightProbeGrids),v.push(T.shadowMapType),v.push(T.toneMapping),v.push(T.numClippingPlanes),v.push(T.numClipIntersection),v.push(T.depthPacking)}function p(v,T){o.disableAll(),T.instancing&&o.enable(0),T.instancingColor&&o.enable(1),T.instancingMorph&&o.enable(2),T.matcap&&o.enable(3),T.envMap&&o.enable(4),T.normalMapObjectSpace&&o.enable(5),T.normalMapTangentSpace&&o.enable(6),T.clearcoat&&o.enable(7),T.iridescence&&o.enable(8),T.alphaTest&&o.enable(9),T.vertexColors&&o.enable(10),T.vertexAlphas&&o.enable(11),T.vertexUv1s&&o.enable(12),T.vertexUv2s&&o.enable(13),T.vertexUv3s&&o.enable(14),T.vertexTangents&&o.enable(15),T.anisotropy&&o.enable(16),T.alphaHash&&o.enable(17),T.batching&&o.enable(18),T.dispersion&&o.enable(19),T.retroreflection&&o.enable(24),T.diffuseRoughness&&o.enable(25),T.batchingColor&&o.enable(20),T.gradientMap&&o.enable(21),T.packedNormalMap&&o.enable(22),T.vertexNormals&&o.enable(23),v.push(o.mask),o.disableAll(),T.fog&&o.enable(0),T.useFog&&o.enable(1),T.flatShading&&o.enable(2),T.logarithmicDepthBuffer&&o.enable(3),T.reversedDepthBuffer&&o.enable(4),T.skinning&&o.enable(5),T.morphTargets&&o.enable(6),T.morphNormals&&o.enable(7),T.morphColors&&o.enable(8),T.premultipliedAlpha&&o.enable(9),T.shadowMapEnabled&&o.enable(10),T.doubleSided&&o.enable(11),T.flipSided&&o.enable(12),T.useDepthPacking&&o.enable(13),T.dithering&&o.enable(14),T.transmission&&o.enable(15),T.sheen&&o.enable(16),T.opaque&&o.enable(17),T.pointsUvs&&o.enable(18),T.decodeVideoTexture&&o.enable(19),T.decodeVideoTextureEmissive&&o.enable(20),T.alphaToCoverage&&o.enable(21),T.numLightProbeGrids>0&&o.enable(22),T.hasPositionAttribute&&o.enable(23),v.push(o.mask)}function y(v){let T=d[v.type],U;if(T){let S=us[T];U=ii.clone(S.uniforms)}else U=v.uniforms;return U}function _(v,T){let U=h.get(T);return U!==void 0?++U.usedTimes:(U=new b1(i,T,v,s),c.push(U),h.set(T,U)),U}function M(v){if(--v.usedTimes===0){let T=c.indexOf(v);c[T]=c[c.length-1],c.pop(),h.delete(v.cacheKey),v.destroy()}}function A(v){a.remove(v)}function C(){a.dispose()}return{getParameters:g,getProgramCacheKey:b,getUniforms:y,acquireProgram:_,releaseProgram:M,releaseShaderCache:A,programs:c,dispose:C}}function A1(){let i=new WeakMap;function e(o){return i.has(o)}function t(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,l){i.get(o)[a]=l}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function R1(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function Am(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Rm(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function o(d){let f=0;return d.isInstancedMesh&&(f+=2),d.isSkinnedMesh&&(f+=1),f}function a(d,f,g,b,m,p){let y=i[e];return y===void 0?(y={id:d.id,object:d,geometry:f,material:g,materialVariant:o(d),groupOrder:b,renderOrder:d.renderOrder,z:m,group:p},i[e]=y):(y.id=d.id,y.object=d,y.geometry=f,y.material=g,y.materialVariant=o(d),y.groupOrder=b,y.renderOrder=d.renderOrder,y.z=m,y.group=p),e++,y}function l(d,f,g,b,m,p,y){y.reversedDepth===!0&&(m=-m);let _=a(d,f,g,b,m,p);g.transmission>0?n.push(_):g.transparent===!0?s.push(_):t.push(_)}function c(d,f,g,b,m,p){let y=a(d,f,g,b,m,p);g.transmission>0?n.unshift(y):g.transparent===!0?s.unshift(y):t.unshift(y)}function h(d,f){t.length>1&&t.sort(d||R1),n.length>1&&n.sort(f||Am),s.length>1&&s.sort(f||Am)}function u(){for(let d=e,f=i.length;d<f;d++){let g=i[d];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:u,sort:h}}function C1(){let i=new WeakMap;function e(n,s){let r=i.get(n),o;return r===void 0?(o=new Rm,i.set(n,[o])):s>=r.length?(o=new Rm,r.push(o)):o=r[s],o}function t(){i=new WeakMap}return{get:e,dispose:t}}function P1(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new F,color:new rt};break;case"SpotLight":t={position:new F,direction:new F,color:new rt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new F,color:new rt,distance:0,decay:0};break;case"HemisphereLight":t={direction:new F,skyColor:new rt,groundColor:new rt};break;case"RectAreaLight":t={color:new rt,position:new F,halfWidth:new F,halfHeight:new F};break}return i[e.id]=t,t}}}function I1(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Re};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Re};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Re,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}function D1(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function N1(i){let e=new P1,t=I1(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new F);let s=new F,r=new ut,o=new ut;function a(c){let h=0,u=0,d=0;for(let R=0;R<9;R++)n.probe[R].set(0,0,0);let f=0,g=0,b=0,m=0,p=0,y=0,_=0,M=0,A=0,C=0,v=0,T=0,U=0,S=0;c.sort(D1);for(let R=0,z=c.length;R<z;R++){let N=c[R],V=N.color,j=N.intensity,Y=N.distance,ye=null;if(N.shadow&&N.shadow.map&&(N.shadow.map.texture.format===sr?ye=N.shadow.map.texture:ye=N.shadow.map.depthTexture||N.shadow.map.texture),N.isAmbientLight)h+=V.r*j,u+=V.g*j,d+=V.b*j;else if(N.isLightProbe){for(let Q=0;Q<9;Q++)n.probe[Q].addScaledVector(N.sh.coefficients[Q],j);S++}else if(N.isSunLight){let Q=e.get(N);if(Q.color.copy(N.color).multiplyScalar(N.intensity),N.castShadow){let fe=N.shadow,he=t.get(N);he.shadowIntensity=fe.intensity,he.shadowBias=fe.bias,he.shadowNormalBias=fe.normalBias,he.shadowRadius=fe.radius,he.shadowMapSize.copy(fe.mapSize).multiply(fe.getFrameExtents()),n.sunShadow[g]=he,n.sunShadowMap[g]=ye;let Me=fe.getViewportCount();for(let Le=0;Le<Me;Le++)n.sunShadowMatrix[b+Le]=fe.getMatrix(Le),n.sunShadowCascade[b+Le]=fe._cascadeData[Le];b+=Me,g++}n.sun[f]=Q,f++}else if(N.isDirectionalLight){let Q=e.get(N);if(Q.color.copy(N.color).multiplyScalar(N.intensity),N.castShadow){let fe=N.shadow,he=t.get(N);he.shadowIntensity=fe.intensity,he.shadowBias=fe.bias,he.shadowNormalBias=fe.normalBias,he.shadowRadius=fe.radius,he.shadowMapSize=fe.mapSize,n.directionalShadow[m]=he,n.directionalShadowMap[m]=ye,n.directionalShadowMatrix[m]=N.shadow.matrix,A++}n.directional[m]=Q,m++}else if(N.isSpotLight){let Q=e.get(N);Q.position.setFromMatrixPosition(N.matrixWorld),Q.color.copy(V).multiplyScalar(j),Q.distance=Y,Q.coneCos=Math.cos(N.angle),Q.penumbraCos=Math.cos(N.angle*(1-N.penumbra)),Q.decay=N.decay,n.spot[y]=Q;let fe=N.shadow;if(N.map&&(n.spotLightMap[T]=N.map,T++,fe.updateMatrices(N),N.castShadow&&U++),n.spotLightMatrix[y]=fe.matrix,N.castShadow){let he=t.get(N);he.shadowIntensity=fe.intensity,he.shadowBias=fe.bias,he.shadowNormalBias=fe.normalBias,he.shadowRadius=fe.radius,he.shadowMapSize=fe.mapSize,n.spotShadow[y]=he,n.spotShadowMap[y]=ye,v++}y++}else if(N.isRectAreaLight){let Q=e.get(N);Q.color.copy(V).multiplyScalar(j),Q.halfWidth.set(N.width*.5,0,0),Q.halfHeight.set(0,N.height*.5,0),n.rectArea[_]=Q,_++}else if(N.isPointLight){let Q=e.get(N);if(Q.color.copy(N.color).multiplyScalar(N.intensity),Q.distance=N.distance,Q.decay=N.decay,N.castShadow){let fe=N.shadow,he=t.get(N);he.shadowIntensity=fe.intensity,he.shadowBias=fe.bias,he.shadowNormalBias=fe.normalBias,he.shadowRadius=fe.radius,he.shadowMapSize=fe.mapSize,he.shadowCameraNear=fe.camera.near,he.shadowCameraFar=fe.camera.far,n.pointShadow[p]=he,n.pointShadowMap[p]=ye,n.pointShadowMatrix[p]=N.shadow.matrix,C++}n.point[p]=Q,p++}else if(N.isHemisphereLight){let Q=e.get(N);Q.skyColor.copy(N.color).multiplyScalar(j),Q.groundColor.copy(N.groundColor).multiplyScalar(j),n.hemi[M]=Q,M++}}_>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=at.LTC_FLOAT_1,n.rectAreaLTC2=at.LTC_FLOAT_2):(n.rectAreaLTC1=at.LTC_HALF_1,n.rectAreaLTC2=at.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=d;let P=n.hash;(P.sunLength!==f||P.directionalLength!==m||P.pointLength!==p||P.spotLength!==y||P.rectAreaLength!==_||P.hemiLength!==M||P.numSunShadows!==g||P.numDirectionalShadows!==A||P.numPointShadows!==C||P.numSpotShadows!==v||P.numSpotMaps!==T||P.numLightProbes!==S)&&(n.sun.length=f,n.directional.length=m,n.spot.length=y,n.rectArea.length=_,n.point.length=p,n.hemi.length=M,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=b,n.sunShadowCascade.length=b,n.directionalShadow.length=A,n.directionalShadowMap.length=A,n.directionalShadowMatrix.length=A,n.pointShadow.length=C,n.pointShadowMap.length=C,n.pointShadowMatrix.length=C,n.spotShadow.length=v,n.spotShadowMap.length=v,n.spotLightMatrix.length=v+T-U,n.spotLightMap.length=T,n.numSpotLightShadowsWithMaps=U,n.numLightProbes=S,P.sunLength=f,P.directionalLength=m,P.pointLength=p,P.spotLength=y,P.rectAreaLength=_,P.hemiLength=M,P.numSunShadows=g,P.numDirectionalShadows=A,P.numPointShadows=C,P.numSpotShadows=v,P.numSpotMaps=T,P.numLightProbes=S,n.version=L1++)}function l(c,h){let u=0,d=0,f=0,g=0,b=0,m=0,p=h.matrixWorldInverse;for(let y=0,_=c.length;y<_;y++){let M=c[y];if(M.isSunLight){let A=n.sun[u];A.direction.setFromMatrixPosition(M.matrixWorld),A.direction.transformDirection(p),u++}else if(M.isDirectionalLight){let A=n.directional[d];A.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),A.direction.sub(s),A.direction.transformDirection(p),d++}else if(M.isSpotLight){let A=n.spot[g];A.position.setFromMatrixPosition(M.matrixWorld),A.position.applyMatrix4(p),A.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),A.direction.sub(s),A.direction.transformDirection(p),g++}else if(M.isRectAreaLight){let A=n.rectArea[b];A.position.setFromMatrixPosition(M.matrixWorld),A.position.applyMatrix4(p),o.identity(),r.copy(M.matrixWorld),r.premultiply(p),o.extractRotation(r),A.halfWidth.set(M.width*.5,0,0),A.halfHeight.set(0,M.height*.5,0),A.halfWidth.applyMatrix4(o),A.halfHeight.applyMatrix4(o),b++}else if(M.isPointLight){let A=n.point[f];A.position.setFromMatrixPosition(M.matrixWorld),A.position.applyMatrix4(p),f++}else if(M.isHemisphereLight){let A=n.hemi[m];A.direction.setFromMatrixPosition(M.matrixWorld),A.direction.transformDirection(p),m++}}}return{setup:a,setupView:l,state:n}}function Cm(i){let e=new N1(i),t=[],n=[],s=[];function r(u){h.camera=u,t.length=0,n.length=0,s.length=0}function o(u){u.isLightProbeGrid?s.push(u):t.push(u)}function a(u){n.push(u)}function l(){e.setup(t),s.sort((u,d)=>u.priority-d.priority||u.id-d.id)}function c(u){e.setupView(t,u)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:o,pushShadow:a}}function U1(i){let e=new WeakMap;function t(s,r=0){let o=e.get(s),a;return o===void 0?(a=new Cm(i),e.set(s,[a])):r>=o.length?(a=new Cm(i),o.push(a)):a=o[r],a}function n(){e=new WeakMap}return{get:t,dispose:n}}function z1(i,e,t){let n=new er,s=new Re,r=new Re,o=new un,a=new gc,l=new xc,c={},h=t.maxTextureSize,u={[ls]:Nn,[Nn]:ls,[An]:An},d=new mn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Re},radius:{value:4}},vertexShader:F1,fragmentShader:O1}),f=d.clone();f.defines.HORIZONTAL_PASS=1;let g=new en;g.setAttribute("position",new Ln(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let b=new me(g,d),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Tr;let p=this.type;this.render=function(C,v,T){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||C.length===0)return;this.type===Tp&&(Et("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Tr);let U=i.getRenderTarget(),S=i.getActiveCubeFace(),P=i.getActiveMipmapLevel(),R=i.state;R.setBlending(ei),R.buffers.depth.getReversed()===!0?R.buffers.color.setClear(0,0,0,0):R.buffers.color.setClear(1,1,1,1),R.buffers.depth.setTest(!0),R.setScissorTest(!1);let z=p!==this.type;z&&v.traverse(function(N){N.material&&(Array.isArray(N.material)?N.material.forEach(V=>V.needsUpdate=!0):N.material.needsUpdate=!0)});for(let N=0,V=C.length;N<V;N++){let j=C[N],Y=j.shadow;if(Y===void 0){Et("WebGLShadowMap:",j,"has no shadow.");continue}if(Y.autoUpdate===!1&&Y.needsUpdate===!1)continue;s.copy(Y.mapSize);let ye=Y.getFrameExtents();s.multiply(ye),r.copy(Y.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/ye.x),s.x=r.x*ye.x,Y.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/ye.y),s.y=r.y*ye.y,Y.mapSize.y=r.y));let Q=i.state.buffers.depth.getReversed();if(Y.camera._reversedDepth=Q,Y.map===null||z===!0){if(Y.map!==null&&(Y.map.depthTexture!==null&&(Y.map.depthTexture.dispose(),Y.map.depthTexture=null),Y.map.dispose()),this.type===_o){if(j.isPointLight){Et("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}Y.map=new En(s.x,s.y,{format:sr,type:Hn,minFilter:Xn,magFilter:Xn,generateMipmaps:!1}),Y.map.texture.name=j.name+".shadowMap",Y.map.depthTexture=new qi(s.x,s.y,Si),Y.map.depthTexture.name=j.name+".shadowMapDepth",Y.map.depthTexture.format=Rs,Y.map.depthTexture.compareFunction=null,Y.map.depthTexture.minFilter=Dn,Y.map.depthTexture.magFilter=Dn}else j.isPointLight?(Y.map=new il(s.x),Y.map.depthTexture=new va(s.x,Ki)):(Y.map=new En(s.x,s.y),Y.map.depthTexture=new qi(s.x,s.y,Ki)),Y.map.depthTexture.name=j.name+".shadowMap",Y.map.depthTexture.format=Rs,this.type===Tr?(Y.map.depthTexture.compareFunction=Q?nd:td,Y.map.depthTexture.minFilter=Xn,Y.map.depthTexture.magFilter=Xn):(Y.map.depthTexture.compareFunction=null,Y.map.depthTexture.minFilter=Dn,Y.map.depthTexture.magFilter=Dn);Y.camera.updateProjectionMatrix()}Y.map.isWebGLCubeRenderTarget!==!0&&(Y.map.width!==s.x||Y.map.height!==s.y)&&Y.map.setSize(s.x,s.y);let fe=Y.map.isWebGLCubeRenderTarget?6:Y.getViewportCount();j.isPointLight!==!0&&Y.updateMatrices(j,T);let he=(Y.camera.layers.mask&4294967294)!==0?Y.camera.layers:T.layers;for(let Me=0;Me<fe;Me++){let Le=Y.getCamera(Me);if(j.isPointLight){let pe=Y.camera,Pe=Y.matrix,Be=j.distance||pe.far;Be!==pe.far&&(pe.far=Be,pe.updateProjectionMatrix()),tl.setFromMatrixPosition(j.matrixWorld),pe.position.copy(tl),xd.copy(pe.position),xd.add(B1[Me]),pe.up.copy(k1[Me]),pe.lookAt(xd),pe.updateMatrixWorld(),Pe.makeTranslation(-tl.x,-tl.y,-tl.z),Pm.multiplyMatrices(pe.projectionMatrix,pe.matrixWorldInverse),Y._frustum.setFromProjectionMatrix(Pm,pe.coordinateSystem,pe.reversedDepth)}if(Y.map.isWebGLCubeRenderTarget)i.setRenderTarget(Y.map,Me),i.clear();else{Me===0&&(i.setRenderTarget(Y.map),i.clear());let pe=Y.getViewport(Me);o.set(r.x*pe.x,r.y*pe.y,r.x*pe.z,r.y*pe.w),R.viewport(o)}n=Y.getFrustum(Me),M(v,T,Le,j,he,this.type)}Y.isPointLightShadow!==!0&&this.type===_o&&y(Y,T),Y.needsUpdate=!1}p=this.type,m.needsUpdate=!1,i.setRenderTarget(U,S,P)};function y(C,v){let T=e.update(b);d.defines.VSM_SAMPLES!==C.blurSamples&&(d.defines.VSM_SAMPLES=C.blurSamples,f.defines.VSM_SAMPLES=C.blurSamples,d.needsUpdate=!0,f.needsUpdate=!0),C.mapPass===null?C.mapPass=new En(s.x,s.y,{format:sr,type:Hn}):(C.mapPass.width!==C.map.width||C.mapPass.height!==C.map.height)&&C.mapPass.setSize(C.map.width,C.map.height),d.uniforms.shadow_pass.value=C.map.depthTexture,d.uniforms.resolution.value.set(C.map.width,C.map.height),d.uniforms.radius.value=C.radius,i.setRenderTarget(C.mapPass),i.clear(),i.renderBufferDirect(v,null,T,d,b,null),f.uniforms.shadow_pass.value=C.mapPass.texture,f.uniforms.resolution.value.set(C.map.width,C.map.height),f.uniforms.radius.value=C.radius,i.setRenderTarget(C.map),i.clear(),i.renderBufferDirect(v,null,T,f,b,null)}function _(C,v,T,U){let S=null,P=T.isPointLight===!0?C.customDistanceMaterial:C.customDepthMaterial;if(P!==void 0)S=P;else if(S=T.isPointLight===!0?l:a,i.localClippingEnabled&&v.clipShadows===!0&&Array.isArray(v.clippingPlanes)&&v.clippingPlanes.length!==0||v.displacementMap&&v.displacementScale!==0||v.alphaMap&&v.alphaTest>0||v.map&&v.alphaTest>0||v.alphaToCoverage===!0){let R=S.uuid,z=v.uuid,N=c[R];N===void 0&&(N={},c[R]=N);let V=N[z];V===void 0&&(V=S.clone(),N[z]=V,v.addEventListener("dispose",A)),S=V}if(S.visible=v.visible,S.wireframe=v.wireframe,U===_o?S.side=v.shadowSide!==null?v.shadowSide:v.side:S.side=v.shadowSide!==null?v.shadowSide:u[v.side],S.alphaMap=v.alphaMap,S.alphaTest=v.alphaToCoverage===!0?.5:v.alphaTest,S.map=v.map,S.clipShadows=v.clipShadows,S.clippingPlanes=v.clippingPlanes,S.clipIntersection=v.clipIntersection,S.displacementMap=v.displacementMap,S.displacementScale=v.displacementScale,S.displacementBias=v.displacementBias,S.wireframeLinewidth=v.wireframeLinewidth,S.linewidth=v.linewidth,T.isPointLight===!0&&S.isMeshDistanceMaterial===!0){let R=i.properties.get(S);R.light=T}return S}function M(C,v,T,U,S,P){if(C.visible===!1)return;if(C.layers.test(S)&&(C.isMesh||C.isLine||C.isPoints)&&(C.castShadow||C.receiveShadow&&P===_o)&&(!C.frustumCulled||C.intersectsFrustum(n))){C.modelViewMatrix.multiplyMatrices(T.matrixWorldInverse,C.matrixWorld);let N=e.update(C),V=C.material;if(Array.isArray(V)){let j=N.groups;for(let Y=0,ye=j.length;Y<ye;Y++){let Q=j[Y],fe=V[Q.materialIndex];if(fe&&fe.visible){let he=_(C,fe,U,P);C.onBeforeShadow(i,C,v,T,N,he,Q),i.renderBufferDirect(T,null,N,he,C,Q),C.onAfterShadow(i,C,v,T,N,he,Q)}}}else if(V.visible){let j=_(C,V,U,P);C.onBeforeShadow(i,C,v,T,N,j,null),i.renderBufferDirect(T,null,N,j,C,null),C.onAfterShadow(i,C,v,T,N,j,null)}}let z=C.children;for(let N=0,V=z.length;N<V;N++)M(z[N],v,T,U,S,P)}function A(C){C.target.removeEventListener("dispose",A);for(let T in c){let U=c[T],S=C.target.uuid;S in U&&(U[S].dispose(),delete U[S])}}}function H1(i,e){function t(){let D=!1,X=new un,$=null,ge=new un(0,0,0,0);return{setMask:function(ce){$!==ce&&!D&&(i.colorMask(ce,ce,ce,ce),$=ce)},setLocked:function(ce){D=ce},setClear:function(ce,oe,E,B,k){k===!0&&(ce*=B,oe*=B,E*=B),X.set(ce,oe,E,B),ge.equals(X)===!1&&(i.clearColor(ce,oe,E,B),ge.copy(X))},reset:function(){D=!1,$=null,ge.set(-1,0,0,0)}}}function n(){let D=!1,X=!1,$=null,ge=null,ce=null;return{setReversed:function(oe){if(X!==oe){let E=e.get("EXT_clip_control");oe?E.clipControlEXT(E.LOWER_LEFT_EXT,E.ZERO_TO_ONE_EXT):E.clipControlEXT(E.LOWER_LEFT_EXT,E.NEGATIVE_ONE_TO_ONE_EXT),X=oe;let B=ce;ce=null,this.setClear(B)}},getReversed:function(){return X},setTest:function(oe){oe?Ce(i.DEPTH_TEST):Ge(i.DEPTH_TEST)},setMask:function(oe){$!==oe&&!D&&(i.depthMask(oe),$=oe)},setFunc:function(oe){if(X&&(oe=tm[oe]),ge!==oe){switch(oe){case Jl:i.depthFunc(i.NEVER);break;case jl:i.depthFunc(i.ALWAYS);break;case Ql:i.depthFunc(i.LESS);break;case no:i.depthFunc(i.LEQUAL);break;case ec:i.depthFunc(i.EQUAL);break;case tc:i.depthFunc(i.GEQUAL);break;case nc:i.depthFunc(i.GREATER);break;case ic:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}ge=oe}},setLocked:function(oe){D=oe},setClear:function(oe){ce!==oe&&(ce=oe,X&&(oe=1-oe),i.clearDepth(oe))},reset:function(){D=!1,$=null,ge=null,ce=null,X=!1}}}function s(){let D=!1,X=null,$=null,ge=null,ce=null,oe=null,E=null,B=null,k=null;return{setTest:function(xe){D||(xe?Ce(i.STENCIL_TEST):Ge(i.STENCIL_TEST))},setMask:function(xe){X!==xe&&!D&&(i.stencilMask(xe),X=xe)},setFunc:function(xe,ae,le){($!==xe||ge!==ae||ce!==le)&&(i.stencilFunc(xe,ae,le),$=xe,ge=ae,ce=le)},setOp:function(xe,ae,le){(oe!==xe||E!==ae||B!==le)&&(i.stencilOp(xe,ae,le),oe=xe,E=ae,B=le)},setLocked:function(xe){D=xe},setClear:function(xe){k!==xe&&(i.clearStencil(xe),k=xe)},reset:function(){D=!1,X=null,$=null,ge=null,ce=null,oe=null,E=null,B=null,k=null}}}let r=new t,o=new n,a=new s,l={},c=new WeakMap,h={},u={},d={},f=new WeakMap,g=[],b=null,m=!1,p=null,y=null,_=null,M=null,A=null,C=null,v=null,T=new rt(0,0,0),U=0,S=!1,P=null,R=null,z=null,N=null,V=null,j=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),Y=!1,ye=0,Q=i.getParameter(i.VERSION);Q.indexOf("WebGL")!==-1?(ye=parseFloat(/^WebGL (\d)/.exec(Q)[1]),Y=ye>=1):Q.indexOf("OpenGL ES")!==-1&&(ye=parseFloat(/^OpenGL ES (\d)/.exec(Q)[1]),Y=ye>=2);let fe=null,he={},Me=i.getParameter(i.SCISSOR_BOX),Le=i.getParameter(i.VIEWPORT),pe=new un().fromArray(Me),Pe=new un().fromArray(Le);function Be(D,X,$,ge){let ce=new Uint8Array(4),oe=i.createTexture();i.bindTexture(D,oe),i.texParameteri(D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(D,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let E=0;E<$;E++)D===i.TEXTURE_3D||D===i.TEXTURE_2D_ARRAY?i.texImage3D(X,0,i.RGBA,1,1,ge,0,i.RGBA,i.UNSIGNED_BYTE,ce):i.texImage2D(X+E,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ce);return oe}let Ne={};Ne[i.TEXTURE_2D]=Be(i.TEXTURE_2D,i.TEXTURE_2D,1),Ne[i.TEXTURE_CUBE_MAP]=Be(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ne[i.TEXTURE_2D_ARRAY]=Be(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ne[i.TEXTURE_3D]=Be(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),Ce(i.DEPTH_TEST),o.setFunc(no),Ae(!1),q(Gu),Ce(i.CULL_FACE),te(ei);function Ce(D){h[D]!==!0&&(i.enable(D),h[D]=!0)}function Ge(D){h[D]!==!1&&(i.disable(D),h[D]=!1)}function ct(D,X){return d[D]!==X?(i.bindFramebuffer(D,X),d[D]=X,D===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=X),D===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=X),!0):!1}function Ze(D,X){let $=g,ge=!1;if(D){$=f.get(X),$===void 0&&($=[],f.set(X,$));let ce=D.textures;if($.length!==ce.length||$[0]!==i.COLOR_ATTACHMENT0){for(let oe=0,E=ce.length;oe<E;oe++)$[oe]=i.COLOR_ATTACHMENT0+oe;$.length=ce.length,ge=!0}}else $[0]!==i.BACK&&($[0]=i.BACK,ge=!0);ge&&i.drawBuffers($)}function ft(D){return b!==D?(i.useProgram(D),b=D,!0):!1}let et={[Pi]:i.FUNC_ADD,[wp]:i.FUNC_SUBTRACT,[Ap]:i.FUNC_REVERSE_SUBTRACT};et[Rp]=i.MIN,et[Cp]=i.MAX;let Se={[wr]:i.ZERO,[Pp]:i.ONE,[Ip]:i.SRC_COLOR,[Xu]:i.SRC_ALPHA,[Up]:i.SRC_ALPHA_SATURATE,[Ha]:i.DST_COLOR,[za]:i.DST_ALPHA,[Lp]:i.ONE_MINUS_SRC_COLOR,[qu]:i.ONE_MINUS_SRC_ALPHA,[Np]:i.ONE_MINUS_DST_COLOR,[Dp]:i.ONE_MINUS_DST_ALPHA,[Fp]:i.CONSTANT_COLOR,[Op]:i.ONE_MINUS_CONSTANT_COLOR,[Bp]:i.CONSTANT_ALPHA,[kp]:i.ONE_MINUS_CONSTANT_ALPHA};function te(D,X,$,ge,ce,oe,E,B,k,xe){if(D===ei){m===!0&&(Ge(i.BLEND),m=!1);return}if(m===!1&&(Ce(i.BLEND),m=!0),D!==Ac){if(D!==p||xe!==S){if((y!==Pi||A!==Pi)&&(i.blendEquation(i.FUNC_ADD),y=Pi,A=Pi),xe)switch(D){case Mo:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case qn:i.blendFunc(i.ONE,i.ONE);break;case Vu:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Wu:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:It("WebGLState: Invalid blending: ",D);break}else switch(D){case Mo:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case qn:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Vu:It("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Wu:It("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:It("WebGLState: Invalid blending: ",D);break}_=null,M=null,C=null,v=null,T.set(0,0,0),U=0,p=D,S=xe}return}ce=ce||X,oe=oe||$,E=E||ge,(X!==y||ce!==A)&&(i.blendEquationSeparate(et[X],et[ce]),y=X,A=ce),($!==_||ge!==M||oe!==C||E!==v)&&(i.blendFuncSeparate(Se[$],Se[ge],Se[oe],Se[E]),_=$,M=ge,C=oe,v=E),(B.equals(T)===!1||k!==U)&&(i.blendColor(B.r,B.g,B.b,k),T.copy(B),U=k),p=D,S=!1}function x(D,X){D.side===An?Ge(i.CULL_FACE):Ce(i.CULL_FACE);let $=D.side===Nn;X&&($=!$),Ae($),D.blending===Mo&&D.transparent===!1?te(ei):te(D.blending,D.blendEquation,D.blendSrc,D.blendDst,D.blendEquationAlpha,D.blendSrcAlpha,D.blendDstAlpha,D.blendColor,D.blendAlpha,D.premultipliedAlpha),o.setFunc(D.depthFunc),o.setTest(D.depthTest),o.setMask(D.depthWrite),r.setMask(D.colorWrite);let ge=D.stencilWrite;a.setTest(ge),ge&&(a.setMask(D.stencilWriteMask),a.setFunc(D.stencilFunc,D.stencilRef,D.stencilFuncMask),a.setOp(D.stencilFail,D.stencilZFail,D.stencilZPass)),Ie(D.polygonOffset,D.polygonOffsetFactor,D.polygonOffsetUnits),D.alphaToCoverage===!0?Ce(i.SAMPLE_ALPHA_TO_COVERAGE):Ge(i.SAMPLE_ALPHA_TO_COVERAGE)}function Ae(D){P!==D&&(D?i.frontFace(i.CW):i.frontFace(i.CCW),P=D)}function q(D){D!==bp?(Ce(i.CULL_FACE),D!==R&&(D===Gu?i.cullFace(i.BACK):D===Ep?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Ge(i.CULL_FACE),R=D}function ve(D){D!==z&&(Y&&i.lineWidth(D),z=D)}function Ie(D,X,$){D?(Ce(i.POLYGON_OFFSET_FILL),(N!==X||V!==$)&&(N=X,V=$,o.getReversed()&&(X=-X,$=-$),i.polygonOffset(X,$))):Ge(i.POLYGON_OFFSET_FILL)}function ot(D){D?Ce(i.SCISSOR_TEST):Ge(i.SCISSOR_TEST)}function tt(D){D===void 0&&(D=i.TEXTURE0+j-1),fe!==D&&(i.activeTexture(D),fe=D)}function ke(D,X,$){$===void 0&&(fe===null?$=i.TEXTURE0+j-1:$=fe);let ge=he[$];ge===void 0&&(ge={type:void 0,texture:void 0},he[$]=ge),(ge.type!==D||ge.texture!==X)&&(fe!==$&&(i.activeTexture($),fe=$),i.bindTexture(D,X||Ne[D]),ge.type=D,ge.texture=X)}function W(){let D=he[fe];D!==void 0&&D.type!==void 0&&(i.bindTexture(D.type,null),D.type=void 0,D.texture=void 0)}function Mt(){try{i.compressedTexImage2D(...arguments)}catch(D){It("WebGLState:",D)}}function gt(){try{i.compressedTexImage3D(...arguments)}catch(D){It("WebGLState:",D)}}function St(){try{i.texSubImage2D(...arguments)}catch(D){It("WebGLState:",D)}}function Te(){try{i.texSubImage3D(...arguments)}catch(D){It("WebGLState:",D)}}function xt(){try{i.compressedTexSubImage2D(...arguments)}catch(D){It("WebGLState:",D)}}function Qe(){try{i.compressedTexSubImage3D(...arguments)}catch(D){It("WebGLState:",D)}}function $e(){try{i.texStorage2D(...arguments)}catch(D){It("WebGLState:",D)}}function O(){try{i.texStorage3D(...arguments)}catch(D){It("WebGLState:",D)}}function w(){try{i.texImage2D(...arguments)}catch(D){It("WebGLState:",D)}}function re(){try{i.texImage3D(...arguments)}catch(D){It("WebGLState:",D)}}function we(D){return u[D]!==void 0?u[D]:i.getParameter(D)}function be(D,X){u[D]!==X&&(i.pixelStorei(D,X),u[D]=X)}function Fe(D){pe.equals(D)===!1&&(i.scissor(D.x,D.y,D.z,D.w),pe.copy(D))}function De(D){Pe.equals(D)===!1&&(i.viewport(D.x,D.y,D.z,D.w),Pe.copy(D))}function _e(D,X){let $=c.get(X);$===void 0&&($=new WeakMap,c.set(X,$));let ge=$.get(D);ge===void 0&&(ge=i.getUniformBlockIndex(X,D.name),i.uniformBlockBinding(X,ge,ge),$.set(D,ge))}function H(D,X,$){let ce=c.get(X).get(D);l[ce]!==$&&(i.bindBufferBase(i.UNIFORM_BUFFER,ce,$),l[ce]=$)}function J(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},u={},fe=null,he={},d={},l={},f=new WeakMap,g=[],b=null,m=!1,p=null,y=null,_=null,M=null,A=null,C=null,v=null,T=new rt(0,0,0),U=0,S=!1,P=null,R=null,z=null,N=null,V=null,pe.set(0,0,i.canvas.width,i.canvas.height),Pe.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:Ce,disable:Ge,bindFramebuffer:ct,drawBuffers:Ze,useProgram:ft,setBlending:te,setMaterial:x,setFlipSided:Ae,setCullFace:q,setLineWidth:ve,setPolygonOffset:Ie,setScissorTest:ot,activeTexture:tt,bindTexture:ke,unbindTexture:W,compressedTexImage2D:Mt,compressedTexImage3D:gt,texImage2D:w,texImage3D:re,pixelStorei:be,getParameter:we,updateUBOMapping:_e,uniformBlockBinding:H,texStorage2D:$e,texStorage3D:O,texSubImage2D:St,texSubImage3D:Te,compressedTexSubImage2D:xt,compressedTexSubImage3D:Qe,scissor:Fe,viewport:De,reset:J}}function G1(i,e,t,n,s,r,o){let a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Re,h=new WeakMap,u=new Set,d,f=new WeakMap,g=new Set,b=new FinalizationRegistry(O=>g.delete(O)),m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(O,w){return m?new OffscreenCanvas(O,w):ro("canvas")}function y(O,w,re){let we=1,be=$e(O);if((be.width>re||be.height>re)&&(we=re/Math.max(be.width,be.height)),we<1)if(typeof HTMLImageElement<"u"&&O instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&O instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&O instanceof ImageBitmap||typeof VideoFrame<"u"&&O instanceof VideoFrame){let Fe=Math.floor(we*be.width),De=Math.floor(we*be.height);d===void 0&&(d=p(Fe,De));let _e=w?p(Fe,De):d;return _e.width=Fe,_e.height=De,_e.getContext("2d").drawImage(O,0,0,Fe,De),Et("WebGLRenderer: Texture has been resized from ("+be.width+"x"+be.height+") to ("+Fe+"x"+De+")."),_e}else return"data"in O&&Et("WebGLRenderer: Image in DataTexture is too big ("+be.width+"x"+be.height+")."),O;return O}function _(O){return O.generateMipmaps}function M(O){i.generateMipmap(O)}function A(O){return O.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:O.isWebGL3DRenderTarget?i.TEXTURE_3D:O.isWebGLArrayRenderTarget||O.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function C(O,w,re,we,be,Fe=!1){if(O!==null){if(i[O]!==void 0)return i[O];Et("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+O+"'")}let De;we&&(De=e.get("EXT_texture_norm16"),De||Et("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let _e=w;if(w===i.RED&&(re===i.FLOAT&&(_e=i.R32F),re===i.HALF_FLOAT&&(_e=i.R16F),re===i.UNSIGNED_BYTE&&(_e=i.R8),re===i.UNSIGNED_SHORT&&De&&(_e=De.R16_EXT),re===i.SHORT&&De&&(_e=De.R16_SNORM_EXT)),w===i.RED_INTEGER&&(re===i.UNSIGNED_BYTE&&(_e=i.R8UI),re===i.UNSIGNED_SHORT&&(_e=i.R16UI),re===i.UNSIGNED_INT&&(_e=i.R32UI),re===i.BYTE&&(_e=i.R8I),re===i.SHORT&&(_e=i.R16I),re===i.INT&&(_e=i.R32I)),w===i.RG&&(re===i.FLOAT&&(_e=i.RG32F),re===i.HALF_FLOAT&&(_e=i.RG16F),re===i.UNSIGNED_BYTE&&(_e=i.RG8),re===i.UNSIGNED_SHORT&&De&&(_e=De.RG16_EXT),re===i.SHORT&&De&&(_e=De.RG16_SNORM_EXT)),w===i.RG_INTEGER&&(re===i.UNSIGNED_BYTE&&(_e=i.RG8UI),re===i.UNSIGNED_SHORT&&(_e=i.RG16UI),re===i.UNSIGNED_INT&&(_e=i.RG32UI),re===i.BYTE&&(_e=i.RG8I),re===i.SHORT&&(_e=i.RG16I),re===i.INT&&(_e=i.RG32I)),w===i.RGB_INTEGER&&(re===i.UNSIGNED_BYTE&&(_e=i.RGB8UI),re===i.UNSIGNED_SHORT&&(_e=i.RGB16UI),re===i.UNSIGNED_INT&&(_e=i.RGB32UI),re===i.BYTE&&(_e=i.RGB8I),re===i.SHORT&&(_e=i.RGB16I),re===i.INT&&(_e=i.RGB32I)),w===i.RGBA_INTEGER&&(re===i.UNSIGNED_BYTE&&(_e=i.RGBA8UI),re===i.UNSIGNED_SHORT&&(_e=i.RGBA16UI),re===i.UNSIGNED_INT&&(_e=i.RGBA32UI),re===i.BYTE&&(_e=i.RGBA8I),re===i.SHORT&&(_e=i.RGBA16I),re===i.INT&&(_e=i.RGBA32I)),w===i.RGB&&(re===i.UNSIGNED_SHORT&&De&&(_e=De.RGB16_EXT),re===i.SHORT&&De&&(_e=De.RGB16_SNORM_EXT),re===i.UNSIGNED_INT_5_9_9_9_REV&&(_e=i.RGB9_E5),re===i.UNSIGNED_INT_10F_11F_11F_REV&&(_e=i.R11F_G11F_B10F)),w===i.RGBA){let H=Fe?la:zt.getTransfer(be);re===i.FLOAT&&(_e=i.RGBA32F),re===i.HALF_FLOAT&&(_e=i.RGBA16F),re===i.UNSIGNED_BYTE&&(_e=H===cn?i.SRGB8_ALPHA8:i.RGBA8),re===i.UNSIGNED_SHORT&&De&&(_e=De.RGBA16_EXT),re===i.SHORT&&De&&(_e=De.RGBA16_SNORM_EXT),re===i.UNSIGNED_SHORT_4_4_4_4&&(_e=i.RGBA4),re===i.UNSIGNED_SHORT_5_5_5_1&&(_e=i.RGB5_A1)}return(_e===i.R16F||_e===i.R32F||_e===i.RG16F||_e===i.RG32F||_e===i.RGBA16F||_e===i.RGBA32F)&&e.get("EXT_color_buffer_float"),_e}function v(O,w){let re;return O?w===null||w===Ki||w===Hs?re=i.DEPTH24_STENCIL8:w===Si?re=i.DEPTH32F_STENCIL8:w===Eo&&(re=i.DEPTH24_STENCIL8,Et("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):w===null||w===Ki||w===Hs?re=i.DEPTH_COMPONENT24:w===Si?re=i.DEPTH_COMPONENT32F:w===Eo&&(re=i.DEPTH_COMPONENT16),re}function T(O,w){return _(O)===!0||O.isFramebufferTexture&&O.minFilter!==Dn&&O.minFilter!==Xn?Math.log2(Math.max(w.width,w.height))+1:O.mipmaps.length>0?O.mipmaps.length:O.isCompressedTexture&&Array.isArray(O.image)?w.mipmaps.length:1}function U(O){let w=new WeakRef(O);n.get(O).__ref=w,g.add(w),b.register(O,w,w)}function S(O){let w=n.get(O).__ref;w!==void 0&&(g.delete(w),b.unregister(w))}function P(O){z(O.target)}function R(O){N(O.target)}function z(O){O.removeEventListener("dispose",P),S(O),j(O),O.isVideoTexture&&h.delete(O),O.isHTMLTexture&&u.delete(O)}function N(O){O.removeEventListener("dispose",R),S(O),ye(O)}function V(){for(let O of g){let w=O.deref();w!==void 0&&(w.isRenderTarget===!0?N(w):z(w))}g.clear(),u.clear()}function j(O){let w=n.get(O);if(w.__webglInit===void 0)return;let re=O.source,we=f.get(re);if(we){let be=we[w.__cacheKey];be.usedTimes--,be.usedTimes===0&&Y(O),Object.keys(we).length===0&&f.delete(re)}n.remove(O)}function Y(O){let w=n.get(O);i.deleteTexture(w.__webglTexture);let re=O.source,we=f.get(re);delete we[w.__cacheKey],o.memory.textures--}function ye(O){let w=n.get(O);w.__depthDisposeCallback&&w.__depthDisposeCallback();let re=O.depthTexture;if(re&&re.renderTarget===O&&z(re),O.isWebGLCubeRenderTarget)for(let be=0;be<6;be++){if(Array.isArray(w.__webglFramebuffer[be]))for(let Fe=0;Fe<w.__webglFramebuffer[be].length;Fe++)i.deleteFramebuffer(w.__webglFramebuffer[be][Fe]);else i.deleteFramebuffer(w.__webglFramebuffer[be]);w.__webglDepthbuffer&&i.deleteRenderbuffer(w.__webglDepthbuffer[be])}else{if(Array.isArray(w.__webglFramebuffer))for(let be=0;be<w.__webglFramebuffer.length;be++)i.deleteFramebuffer(w.__webglFramebuffer[be]);else i.deleteFramebuffer(w.__webglFramebuffer);if(w.__webglDepthbuffer&&i.deleteRenderbuffer(w.__webglDepthbuffer),w.__webglMultisampledFramebuffer&&i.deleteFramebuffer(w.__webglMultisampledFramebuffer),w.__webglColorRenderbuffer)for(let be=0;be<w.__webglColorRenderbuffer.length;be++)w.__webglColorRenderbuffer[be]&&i.deleteRenderbuffer(w.__webglColorRenderbuffer[be]);w.__webglDepthRenderbuffer&&i.deleteRenderbuffer(w.__webglDepthRenderbuffer)}let we=O.textures;for(let be=0,Fe=we.length;be<Fe;be++){let De=n.get(we[be]);De.__webglTexture&&(i.deleteTexture(De.__webglTexture),o.memory.textures--),n.remove(we[be])}n.remove(O)}let Q=0;function fe(){Q=0}function he(){return Q}function Me(O){Q=O}function Le(){let O=Q;return O>=s.maxTextures&&Et("WebGLTextures: Trying to use "+(O+1)+" texture units while this GPU supports only "+s.maxTextures),Q+=1,O}function pe(O){let w=[];return w.push(O.wrapS),w.push(O.wrapT),w.push(O.wrapR||0),w.push(O.magFilter),w.push(O.minFilter),w.push(O.anisotropy),w.push(O.internalFormat),w.push(O.format),w.push(O.type),w.push(O.generateMipmaps),w.push(O.mipmapsAutoUpdate),w.push(O.premultiplyAlpha),w.push(O.flipY),w.push(O.unpackAlignment),w.push(O.colorSpace),w.join()}function Pe(O,w){let re=n.get(O);if(O.isVideoTexture&&xt(O),O.isRenderTargetTexture===!1&&O.isExternalTexture!==!0&&O.version>0&&re.__version!==O.version){let we=O.image;if(we===null)Et("WebGLRenderer: Texture marked for update but no image data found.");else if(we.complete===!1)Et("WebGLRenderer: Texture marked for update but image is incomplete");else{x(re,O,w);return}}else O.isExternalTexture&&(re.__webglTexture=O.sourceTexture?O.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,re.__webglTexture,i.TEXTURE0+w)}function Be(O,w){let re=n.get(O);if(O.isRenderTargetTexture===!1&&O.version>0&&re.__version!==O.version){x(re,O,w);return}else O.isExternalTexture&&(re.__webglTexture=O.sourceTexture?O.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,re.__webglTexture,i.TEXTURE0+w)}function Ne(O,w){let re=n.get(O);if(O.isRenderTargetTexture===!1&&O.version>0&&re.__version!==O.version){x(re,O,w);return}t.bindTexture(i.TEXTURE_3D,re.__webglTexture,i.TEXTURE0+w)}function Ce(O,w){let re=n.get(O);if(O.version>0&&re.__version!==O.version){Ae(re,O,w);return}t.bindTexture(i.TEXTURE_CUBE_MAP,re.__webglTexture,i.TEXTURE0+w)}let Ge={[Kn]:i.REPEAT,[wi]:i.CLAMP_TO_EDGE,[io]:i.MIRRORED_REPEAT},ct={[Dn]:i.NEAREST,[Ic]:i.NEAREST_MIPMAP_NEAREST,[Cr]:i.NEAREST_MIPMAP_LINEAR,[Xn]:i.LINEAR,[bo]:i.LINEAR_MIPMAP_NEAREST,[Ii]:i.LINEAR_MIPMAP_LINEAR},Ze={[Yp]:i.NEVER,[id]:i.ALWAYS,[Kp]:i.LESS,[td]:i.LEQUAL,[Zp]:i.EQUAL,[nd]:i.GEQUAL,[$p]:i.GREATER,[Jp]:i.NOTEQUAL};function ft(O,w){if(w.type===Si&&e.has("OES_texture_float_linear")===!1&&(w.magFilter===Xn||w.magFilter===bo||w.magFilter===Cr||w.magFilter===Ii||w.minFilter===Xn||w.minFilter===bo||w.minFilter===Cr||w.minFilter===Ii)&&Et("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(O,i.TEXTURE_WRAP_S,Ge[w.wrapS]),i.texParameteri(O,i.TEXTURE_WRAP_T,Ge[w.wrapT]),(O===i.TEXTURE_3D||O===i.TEXTURE_2D_ARRAY)&&i.texParameteri(O,i.TEXTURE_WRAP_R,Ge[w.wrapR]),i.texParameteri(O,i.TEXTURE_MAG_FILTER,ct[w.magFilter]),i.texParameteri(O,i.TEXTURE_MIN_FILTER,ct[w.minFilter]),w.compareFunction&&(i.texParameteri(O,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(O,i.TEXTURE_COMPARE_FUNC,Ze[w.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(w.magFilter===Dn||w.minFilter!==Cr&&w.minFilter!==Ii||w.type===Si&&e.has("OES_texture_float_linear")===!1)return;if(w.anisotropy>1||n.get(w).__currentAnisotropy){let re=e.get("EXT_texture_filter_anisotropic");i.texParameterf(O,re.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(w.anisotropy,s.getMaxAnisotropy())),n.get(w).__currentAnisotropy=w.anisotropy}}}function et(O,w){let re=!1;O.__webglInit===void 0&&(O.__webglInit=!0,w.addEventListener("dispose",P),U(w));let we=w.source,be=f.get(we);be===void 0&&(be={},f.set(we,be));let Fe=pe(w);if(Fe!==O.__cacheKey){be[Fe]===void 0&&(be[Fe]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,re=!0),be[Fe].usedTimes++;let De=be[O.__cacheKey];De!==void 0&&(be[O.__cacheKey].usedTimes--,De.usedTimes===0&&Y(w)),O.__cacheKey=Fe,O.__webglTexture=be[Fe].texture}return re}function Se(O,w,re){return Math.floor(Math.floor(O/re)/w)}function te(O,w,re,we){let Fe=O.updateRanges;if(Fe.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,w.width,w.height,re,we,w.data);else{Fe.sort((D,X)=>D.start-X.start);let De=0;for(let D=1;D<Fe.length;D++){let X=Fe[De],$=Fe[D],ge=X.start+X.count,ce=Se($.start,w.width,4),oe=Se(X.start,w.width,4);$.start<=ge+1&&ce===oe&&Se($.start+$.count-1,w.width,4)===ce?X.count=Math.max(X.count,$.start+$.count-X.start):(++De,Fe[De]=$)}Fe.length=De+1;let _e=t.getParameter(i.UNPACK_ROW_LENGTH),H=t.getParameter(i.UNPACK_SKIP_PIXELS),J=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,w.width);for(let D=0,X=Fe.length;D<X;D++){let $=Fe[D],ge=Math.floor($.start/4),ce=Math.ceil($.count/4),oe=ge%w.width,E=Math.floor(ge/w.width),B=ce,k=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,oe),t.pixelStorei(i.UNPACK_SKIP_ROWS,E),t.texSubImage2D(i.TEXTURE_2D,0,oe,E,B,k,re,we,w.data)}O.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,_e),t.pixelStorei(i.UNPACK_SKIP_PIXELS,H),t.pixelStorei(i.UNPACK_SKIP_ROWS,J)}}function x(O,w,re){let we=i.TEXTURE_2D;(w.isDataArrayTexture||w.isCompressedArrayTexture)&&(we=i.TEXTURE_2D_ARRAY),w.isData3DTexture&&(we=i.TEXTURE_3D);let be=et(O,w),Fe=w.source;t.bindTexture(we,O.__webglTexture,i.TEXTURE0+re);let De=n.get(Fe);if(Fe.version!==De.__version||be===!0){if(t.activeTexture(i.TEXTURE0+re),(typeof ImageBitmap<"u"&&w.image instanceof ImageBitmap)===!1){let k=zt.getPrimaries(zt.workingColorSpace),xe=w.colorSpace===Gs?null:zt.getPrimaries(w.colorSpace),ae=w.colorSpace===Gs||k===xe?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,w.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,ae)}t.pixelStorei(i.UNPACK_ALIGNMENT,w.unpackAlignment);let H=y(w.image,!1,s.maxTextureSize);H=Qe(w,H);let J=r.convert(w.format,w.colorSpace),D=r.convert(w.type),X=C(w.internalFormat,J,D,w.normalized,w.colorSpace,w.isVideoTexture);ft(we,w);let $,ge=w.mipmaps,ce=w.isVideoTexture!==!0,oe=De.__version===void 0||be===!0,E=Fe.dataReady,B=T(w,H);if(w.isDepthTexture)X=v(w.format===Zi,w.type),oe&&(ce?t.texStorage2D(i.TEXTURE_2D,1,X,H.width,H.height):t.texImage2D(i.TEXTURE_2D,0,X,H.width,H.height,0,J,D,null));else if(w.isDataTexture)if(ge.length>0){ce&&oe&&t.texStorage2D(i.TEXTURE_2D,B,X,ge[0].width,ge[0].height);for(let k=0,xe=ge.length;k<xe;k++)$=ge[k],ce?E&&t.texSubImage2D(i.TEXTURE_2D,k,0,0,$.width,$.height,J,D,$.data):t.texImage2D(i.TEXTURE_2D,k,X,$.width,$.height,0,J,D,$.data);w.generateMipmaps=!1}else ce?(oe&&t.texStorage2D(i.TEXTURE_2D,B,X,H.width,H.height),E&&te(w,H,J,D)):t.texImage2D(i.TEXTURE_2D,0,X,H.width,H.height,0,J,D,H.data);else if(w.isCompressedTexture)if(w.isCompressedArrayTexture){ce&&oe&&t.texStorage3D(i.TEXTURE_2D_ARRAY,B,X,ge[0].width,ge[0].height,H.depth);for(let k=0,xe=ge.length;k<xe;k++)if($=ge[k],w.format!==xi)if(J!==null)if(ce){if(E)if(w.layerUpdates.size>0){let ae=pd($.width,$.height,w.format,w.type);for(let le of w.layerUpdates){let Ve=$.data.subarray(le*ae/$.data.BYTES_PER_ELEMENT,(le+1)*ae/$.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,k,0,0,le,$.width,$.height,1,J,Ve)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,k,0,0,0,$.width,$.height,H.depth,J,$.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,k,X,$.width,$.height,H.depth,0,$.data,0,0);else Et("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ce?E&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,k,0,0,0,$.width,$.height,H.depth,J,D,$.data):t.texImage3D(i.TEXTURE_2D_ARRAY,k,X,$.width,$.height,H.depth,0,J,D,$.data);w.layerUpdates.size>0&&w.clearLayerUpdates()}else{ce&&oe&&t.texStorage2D(i.TEXTURE_2D,B,X,ge[0].width,ge[0].height);for(let k=0,xe=ge.length;k<xe;k++)$=ge[k],w.format!==xi?J!==null?ce?E&&t.compressedTexSubImage2D(i.TEXTURE_2D,k,0,0,$.width,$.height,J,$.data):t.compressedTexImage2D(i.TEXTURE_2D,k,X,$.width,$.height,0,$.data):Et("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ce?E&&t.texSubImage2D(i.TEXTURE_2D,k,0,0,$.width,$.height,J,D,$.data):t.texImage2D(i.TEXTURE_2D,k,X,$.width,$.height,0,J,D,$.data)}else if(w.isDataArrayTexture)if(ce){if(oe&&t.texStorage3D(i.TEXTURE_2D_ARRAY,B,X,H.width,H.height,H.depth),E)if(w.layerUpdates.size>0){let k=pd(H.width,H.height,w.format,w.type);for(let xe of w.layerUpdates){let ae=H.data.subarray(xe*k/H.data.BYTES_PER_ELEMENT,(xe+1)*k/H.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,xe,H.width,H.height,1,J,D,ae)}w.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,H.width,H.height,H.depth,J,D,H.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,X,H.width,H.height,H.depth,0,J,D,H.data);else if(w.isData3DTexture)ce?(oe&&t.texStorage3D(i.TEXTURE_3D,B,X,H.width,H.height,H.depth),E&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,H.width,H.height,H.depth,J,D,H.data)):t.texImage3D(i.TEXTURE_3D,0,X,H.width,H.height,H.depth,0,J,D,H.data);else if(w.isFramebufferTexture){if(oe)if(ce)t.texStorage2D(i.TEXTURE_2D,B,X,H.width,H.height);else{let k=H.width,xe=H.height;for(let ae=0;ae<B;ae++)t.texImage2D(i.TEXTURE_2D,ae,X,k,xe,0,J,D,null),k>>=1,xe>>=1}}else if(w.isHTMLTexture){if("texElementImage2D"in i){let k=i.canvas;if(k.hasAttribute("layoutsubtree")||k.setAttribute("layoutsubtree","true"),H.parentNode!==k){k.appendChild(H),u.add(w),k.onpaint=xe=>{let ae=xe.changedElements;for(let le of u)ae.includes(le.image)&&(le.needsUpdate=!0)},k.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,H);else{let ae=i.RGBA,le=i.RGBA,Ve=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,ae,le,Ve,H)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(ge.length>0){if(ce&&oe){let k=$e(ge[0]);t.texStorage2D(i.TEXTURE_2D,B,X,k.width,k.height)}for(let k=0,xe=ge.length;k<xe;k++)$=ge[k],ce?E&&t.texSubImage2D(i.TEXTURE_2D,k,0,0,J,D,$):t.texImage2D(i.TEXTURE_2D,k,X,J,D,$);w.generateMipmaps=!1}else if(ce){if(oe){let k=$e(H);t.texStorage2D(i.TEXTURE_2D,B,X,k.width,k.height)}E&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,J,D,H)}else t.texImage2D(i.TEXTURE_2D,0,X,J,D,H);_(w)&&w.mipmapsAutoUpdate===!0&&M(we),De.__version=Fe.version,w.onUpdate&&w.onUpdate(w)}O.__version=w.version}function Ae(O,w,re){if(w.image.length!==6)return;let we=et(O,w),be=w.source;t.bindTexture(i.TEXTURE_CUBE_MAP,O.__webglTexture,i.TEXTURE0+re);let Fe=n.get(be);if(be.version!==Fe.__version||we===!0){t.activeTexture(i.TEXTURE0+re);let De=zt.getPrimaries(zt.workingColorSpace),_e=w.colorSpace===Gs?null:zt.getPrimaries(w.colorSpace),H=w.colorSpace===Gs||De===_e?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,w.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,w.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,H);let J=w.isCompressedTexture||w.image[0].isCompressedTexture,D=w.image[0]&&w.image[0].isDataTexture,X=[];for(let le=0;le<6;le++)!J&&!D?X[le]=y(w.image[le],!0,s.maxCubemapSize):X[le]=D?w.image[le].image:w.image[le],X[le]=Qe(w,X[le]);let $=X[0],ge=r.convert(w.format,w.colorSpace),ce=r.convert(w.type),oe=C(w.internalFormat,ge,ce,w.normalized,w.colorSpace),E=w.isVideoTexture!==!0,B=Fe.__version===void 0||we===!0,k=be.dataReady,xe=T(w,$);ft(i.TEXTURE_CUBE_MAP,w);let ae;if(w.isDepthTexture){if(oe=v(w.format===Zi,w.type),B)if(E)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,oe,$.width,$.height);else for(let le=0;le<6;le++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,0,oe,$.width,$.height,0,ge,ce,null)}else if(J){E&&B&&t.texStorage2D(i.TEXTURE_CUBE_MAP,xe,oe,$.width,$.height);for(let le=0;le<6;le++){ae=X[le].mipmaps;for(let Ve=0;Ve<ae.length;Ve++){let qe=ae[Ve];w.format!==xi?ge!==null?E?k&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,Ve,0,0,qe.width,qe.height,ge,qe.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,Ve,oe,qe.width,qe.height,0,qe.data):Et("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):E?k&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,Ve,0,0,qe.width,qe.height,ge,ce,qe.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,Ve,oe,qe.width,qe.height,0,ge,ce,qe.data)}}}else{if(ae=w.mipmaps,E&&B){ae.length>0&&xe++;let le=$e(X[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,xe,oe,le.width,le.height)}for(let le=0;le<6;le++)if(D){E?k&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,0,0,0,X[le].width,X[le].height,ge,ce,X[le].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,0,oe,X[le].width,X[le].height,0,ge,ce,X[le].data);for(let Ve=0;Ve<ae.length;Ve++){let Ue=ae[Ve].image[le].image;E?k&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,Ve+1,0,0,Ue.width,Ue.height,ge,ce,Ue.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,Ve+1,oe,Ue.width,Ue.height,0,ge,ce,Ue.data)}}else{E?k&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,0,0,0,ge,ce,X[le]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,0,oe,ge,ce,X[le]);for(let Ve=0;Ve<ae.length;Ve++){let qe=ae[Ve];E?k&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,Ve+1,0,0,ge,ce,qe.image[le]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+le,Ve+1,oe,ge,ce,qe.image[le])}}}_(w)&&w.mipmapsAutoUpdate===!0&&M(i.TEXTURE_CUBE_MAP),Fe.__version=be.version,w.onUpdate&&w.onUpdate(w)}O.__version=w.version}function q(O,w,re,we,be,Fe){let De=r.convert(re.format,re.colorSpace),_e=r.convert(re.type),H=C(re.internalFormat,De,_e,re.normalized,re.colorSpace),J=n.get(w),D=n.get(re);if(D.__renderTarget=w,!J.__hasExternalTextures){let X=Math.max(1,w.width>>Fe),$=Math.max(1,w.height>>Fe);be===i.TEXTURE_3D||be===i.TEXTURE_2D_ARRAY?t.texImage3D(be,Fe,H,X,$,w.depth,0,De,_e,null):t.texImage2D(be,Fe,H,X,$,0,De,_e,null)}t.bindFramebuffer(i.FRAMEBUFFER,O),Te(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,we,be,D.__webglTexture,0,St(w)):(be===i.TEXTURE_2D||be>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&be<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,we,be,D.__webglTexture,Fe),t.bindFramebuffer(i.FRAMEBUFFER,null)}function ve(O,w,re){if(i.bindRenderbuffer(i.RENDERBUFFER,O),w.depthBuffer){let we=w.depthTexture,be=we&&we.isDepthTexture?we.type:null,Fe=v(w.stencilBuffer,be),De=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;Te(w)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,St(w),Fe,w.width,w.height):re?i.renderbufferStorageMultisample(i.RENDERBUFFER,St(w),Fe,w.width,w.height):i.renderbufferStorage(i.RENDERBUFFER,Fe,w.width,w.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,De,i.RENDERBUFFER,O)}else{let we=w.textures;for(let be=0;be<we.length;be++){let Fe=we[be],De=r.convert(Fe.format,Fe.colorSpace),_e=r.convert(Fe.type),H=C(Fe.internalFormat,De,_e,Fe.normalized,Fe.colorSpace);Te(w)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,St(w),H,w.width,w.height):re?i.renderbufferStorageMultisample(i.RENDERBUFFER,St(w),H,w.width,w.height):i.renderbufferStorage(i.RENDERBUFFER,H,w.width,w.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Ie(O,w,re){let we=w.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,O),!(w.depthTexture&&w.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let be=n.get(w.depthTexture);be.__renderTarget=w;let Fe=we?w.depthTexture.image[0]:w.depthTexture.image;(!be.__webglTexture||Fe.width!==w.width||Fe.height!==w.height)&&(Fe.width=w.width,Fe.height=w.height,w.depthTexture.needsUpdate=!0),we?Ce(w.depthTexture,0):Pe(w.depthTexture,0);let De=be.__webglTexture,_e=St(w),H=we?i.TEXTURE_CUBE_MAP_POSITIVE_X+re:i.TEXTURE_2D,J=w.depthTexture.format===Zi?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(w.depthTexture.format===Rs)Te(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,J,H,De,0,_e):i.framebufferTexture2D(i.FRAMEBUFFER,J,H,De,0);else if(w.depthTexture.format===Zi)Te(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,J,H,De,0,_e):i.framebufferTexture2D(i.FRAMEBUFFER,J,H,De,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function ot(O){let w=n.get(O),re=O.isWebGLCubeRenderTarget===!0;if(w.__boundDepthTexture!==O.depthTexture){let we=O.depthTexture;if(w.__depthDisposeCallback&&w.__depthDisposeCallback(),we){let be=()=>{delete w.__boundDepthTexture,delete w.__depthDisposeCallback,we.removeEventListener("dispose",be)};we.addEventListener("dispose",be),w.__depthDisposeCallback=be}w.__boundDepthTexture=we}if(O.depthTexture&&!w.__autoAllocateDepthBuffer)if(re)for(let we=0;we<6;we++)Ie(w.__webglFramebuffer[we],O,we);else O.texture.mipmaps.length>0?Ie(w.__webglFramebuffer[0],O,0):Ie(w.__webglFramebuffer,O,0);else if(re){w.__webglDepthbuffer=[];for(let we=0;we<6;we++)if(t.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer[we]),w.__webglDepthbuffer[we]===void 0)w.__webglDepthbuffer[we]=i.createRenderbuffer(),ve(w.__webglDepthbuffer[we],O,!1);else{let be=O.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Fe=w.__webglDepthbuffer[we];i.bindRenderbuffer(i.RENDERBUFFER,Fe),i.framebufferRenderbuffer(i.FRAMEBUFFER,be,i.RENDERBUFFER,Fe)}}else if(O.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer),w.__webglDepthbuffer===void 0)w.__webglDepthbuffer=i.createRenderbuffer(),ve(w.__webglDepthbuffer,O,!1);else{let be=O.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Fe=w.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Fe),i.framebufferRenderbuffer(i.FRAMEBUFFER,be,i.RENDERBUFFER,Fe)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function tt(O,w,re){let we=n.get(O);w!==void 0&&q(we.__webglFramebuffer,O,O.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),re!==void 0&&ot(O)}function ke(O){let w=O.texture,re=n.get(O),we=n.get(w);O.addEventListener("dispose",R),U(O);let be=O.textures,Fe=O.isWebGLCubeRenderTarget===!0,De=be.length>1;if(De||(we.__webglTexture===void 0&&(we.__webglTexture=i.createTexture()),we.__version=w.version,o.memory.textures++),Fe){re.__webglFramebuffer=[];for(let _e=0;_e<6;_e++)if(w.mipmaps.length>0){re.__webglFramebuffer[_e]=[];for(let H=0;H<w.mipmaps.length;H++)re.__webglFramebuffer[_e][H]=i.createFramebuffer()}else re.__webglFramebuffer[_e]=i.createFramebuffer()}else{if(w.mipmaps.length>0){re.__webglFramebuffer=[];for(let _e=0;_e<w.mipmaps.length;_e++)re.__webglFramebuffer[_e]=i.createFramebuffer()}else re.__webglFramebuffer=i.createFramebuffer();if(De)for(let _e=0,H=be.length;_e<H;_e++){let J=n.get(be[_e]);J.__webglTexture===void 0&&(J.__webglTexture=i.createTexture(),o.memory.textures++)}if(O.samples>0&&Te(O)===!1){re.__webglMultisampledFramebuffer=i.createFramebuffer(),re.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,re.__webglMultisampledFramebuffer);for(let _e=0;_e<be.length;_e++){let H=be[_e];re.__webglColorRenderbuffer[_e]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,re.__webglColorRenderbuffer[_e]);let J=r.convert(H.format,H.colorSpace),D=r.convert(H.type),X=C(H.internalFormat,J,D,H.normalized,H.colorSpace,O.isXRRenderTarget===!0),$=St(O);i.renderbufferStorageMultisample(i.RENDERBUFFER,$,X,O.width,O.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+_e,i.RENDERBUFFER,re.__webglColorRenderbuffer[_e])}i.bindRenderbuffer(i.RENDERBUFFER,null),O.depthBuffer&&(re.__webglDepthRenderbuffer=i.createRenderbuffer(),ve(re.__webglDepthRenderbuffer,O,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(Fe){t.bindTexture(i.TEXTURE_CUBE_MAP,we.__webglTexture),ft(i.TEXTURE_CUBE_MAP,w);for(let _e=0;_e<6;_e++)if(w.mipmaps.length>0)for(let H=0;H<w.mipmaps.length;H++)q(re.__webglFramebuffer[_e][H],O,w,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+_e,H);else q(re.__webglFramebuffer[_e],O,w,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+_e,0);_(w)?M(i.TEXTURE_CUBE_MAP):w.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,w.mipmaps.length-1),t.unbindTexture()}else if(De){for(let _e=0,H=be.length;_e<H;_e++){let J=be[_e],D=n.get(J),X=i.TEXTURE_2D;(O.isWebGL3DRenderTarget||O.isWebGLArrayRenderTarget)&&(X=O.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(X,D.__webglTexture),ft(X,J),q(re.__webglFramebuffer,O,J,i.COLOR_ATTACHMENT0+_e,X,0),_(J)&&M(X)}t.unbindTexture()}else{let _e=i.TEXTURE_2D;if((O.isWebGL3DRenderTarget||O.isWebGLArrayRenderTarget)&&(_e=O.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(_e,we.__webglTexture),ft(_e,w),w.mipmaps.length>0)for(let H=0;H<w.mipmaps.length;H++)q(re.__webglFramebuffer[H],O,w,i.COLOR_ATTACHMENT0,_e,H);else q(re.__webglFramebuffer,O,w,i.COLOR_ATTACHMENT0,_e,0);_(w)?M(_e):w.mipmaps.length>0&&i.texParameteri(_e,i.TEXTURE_MAX_LEVEL,w.mipmaps.length-1),t.unbindTexture()}O.depthBuffer&&ot(O)}function W(O){let w=O.textures;for(let re=0,we=w.length;re<we;re++){let be=w[re];if(_(be)&&be.mipmapsAutoUpdate===!0){let Fe=A(O),De=n.get(be).__webglTexture;t.bindTexture(Fe,De),M(Fe),t.unbindTexture()}}}let Mt=[];function gt(O){if(O.samples>0){if(Te(O)===!1){let w=O.textures,re=O.width,we=O.height,be=i.COLOR_BUFFER_BIT,Fe=O.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,De=n.get(O),_e=w.length>1;if(_e)for(let J=0;J<w.length;J++)t.bindFramebuffer(i.FRAMEBUFFER,De.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+J,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,De.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+J,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,De.__webglMultisampledFramebuffer),O.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,De.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,De.__webglFramebuffer);for(let J=0;J<w.length;J++){if(O.resolveDepthBuffer&&(O.depthBuffer&&(be|=i.DEPTH_BUFFER_BIT),O.stencilBuffer&&O.resolveStencilBuffer&&(be|=i.STENCIL_BUFFER_BIT)),_e){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,De.__webglColorRenderbuffer[J]);let D=n.get(w[J]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,D,0)}i.blitFramebuffer(0,0,re,we,0,0,re,we,be,i.NEAREST),l===!0&&(Mt.length=0,Mt.push(i.COLOR_ATTACHMENT0+J),O.depthBuffer&&O.storeMultisampledDepthBuffer===!1&&Mt.push(Fe),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Mt))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),_e)for(let J=0;J<w.length;J++){t.bindFramebuffer(i.FRAMEBUFFER,De.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+J,i.RENDERBUFFER,De.__webglColorRenderbuffer[J]);let D=n.get(w[J]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,De.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+J,i.TEXTURE_2D,D,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,De.__webglMultisampledFramebuffer)}else if(O.depthBuffer&&O.storeMultisampledDepthBuffer===!1&&l){let w=O.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[w])}}}function St(O){return Math.min(s.maxSamples,O.samples)}function Te(O){let w=n.get(O);return O.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&w.__useRenderToTexture!==!1}function xt(O){let w=o.render.frame;h.get(O)!==w&&(h.set(O,w),O.update())}function Qe(O,w){let re=O.colorSpace,we=O.format,be=O.type;return O.isCompressedTexture===!0||O.isVideoTexture===!0||re!==ui&&re!==Gs&&(zt.getTransfer(re)===cn?(we!==xi||be!==oi)&&Et("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):It("WebGLTextures: Unsupported texture color space:",re)),w}function $e(O){return typeof HTMLImageElement<"u"&&O instanceof HTMLImageElement?(c.width=O.naturalWidth||O.width,c.height=O.naturalHeight||O.height):typeof VideoFrame<"u"&&O instanceof VideoFrame?(c.width=O.displayWidth,c.height=O.displayHeight):(c.width=O.width,c.height=O.height),c}this.allocateTextureUnit=Le,this.resetTextureUnits=fe,this.getTextureUnits=he,this.setTextureUnits=Me,this.setTexture2D=Pe,this.setTexture2DArray=Be,this.setTexture3D=Ne,this.setTextureCube=Ce,this.rebindTextures=tt,this.setupRenderTarget=ke,this.updateRenderTargetMipmap=W,this.updateMultisampleRenderTarget=gt,this.setupDepthRenderbuffer=ot,this.setupFrameBufferTexture=q,this.useMultisampledRTT=Te,this.dispose=V}function V1(i,e){function t(n,s=Gs){let r,o=zt.getTransfer(s);if(n===oi)return i.UNSIGNED_BYTE;if(n===Dc)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Nc)return i.UNSIGNED_SHORT_5_5_5_1;if(n===$u)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Ju)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Ku)return i.BYTE;if(n===Zu)return i.SHORT;if(n===Eo)return i.UNSIGNED_SHORT;if(n===Lc)return i.INT;if(n===Ki)return i.UNSIGNED_INT;if(n===Si)return i.FLOAT;if(n===Hn)return i.HALF_FLOAT;if(n===ju)return i.ALPHA;if(n===Qu)return i.RGB;if(n===xi)return i.RGBA;if(n===Rs)return i.DEPTH_COMPONENT;if(n===Zi)return i.DEPTH_STENCIL;if(n===Uc)return i.RED;if(n===Fc)return i.RED_INTEGER;if(n===sr)return i.RG;if(n===Oc)return i.RG_INTEGER;if(n===Bc)return i.RGBA_INTEGER;if(n===Ka||n===Za||n===$a||n===Ja)if(o===cn)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Ka)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Za)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===$a)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Ja)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Ka)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Za)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===$a)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Ja)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===kc||n===zc||n===Hc||n===Gc)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===kc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===zc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Hc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Gc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Vc||n===Wc||n===Xc||n===qc||n===Yc||n===ja||n===Kc)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Vc||n===Wc)return o===cn?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Xc)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===qc)return r.COMPRESSED_R11_EAC;if(n===Yc)return r.COMPRESSED_SIGNED_R11_EAC;if(n===ja)return r.COMPRESSED_RG11_EAC;if(n===Kc)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Zc||n===$c||n===Jc||n===jc||n===Qc||n===eh||n===th||n===nh||n===ih||n===sh||n===rh||n===oh||n===ah||n===lh)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Zc)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===$c)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Jc)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===jc)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Qc)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===eh)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===th)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===nh)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===ih)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===sh)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===rh)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===oh)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===ah)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===lh)return o===cn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===ch||n===hh||n===uh)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===ch)return o===cn?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===hh)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===uh)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===dh||n===fh||n===Qa||n===ph)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===dh)return r.COMPRESSED_RED_RGTC1_EXT;if(n===fh)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Qa)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===ph)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Hs?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}function Y1(i,e){function t(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,ud(i)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,y,_,M){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?r(m,p):p.isMeshLambertMaterial?(r(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(r(m,p),u(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(r(m,p),d(m,p),p.isMeshPhysicalMaterial&&f(m,p,M)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),b(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(o(m,p),p.isLineDashedMaterial&&a(m,p)):p.isPointsMaterial?l(m,p,y,_):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,t(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===Nn&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,t(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===Nn&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,t(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,t(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,t(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let y=e.get(p),_=y.envMap,M=y.envMapRotation;_&&(m.envMap.value=_,m.envMapRotation.value.setFromMatrix4(q1.makeRotationFromEuler(M)).transpose(),_.isCubeTexture&&_.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(Hm),m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,t(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,t(p.aoMap,m.aoMapTransform))}function o(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform))}function a(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function l(m,p,y,_){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*y,m.scale.value=_*.5,p.map&&(m.map.value=p.map,t(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function u(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function d(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,t(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,t(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function f(m,p,y){m.ior.value=p.ior,p.diffuseRoughness>0&&(m.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=p.diffuseRoughnessMap,t(p.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,t(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,t(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,t(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,t(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,t(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Nn&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.retroreflectivity>0&&(m.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,t(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,t(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=y.texture,m.transmissionSamplerSize.value.set(y.width,y.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,t(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,t(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,t(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,t(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,t(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function b(m,p){let y=e.get(p).light;m.referencePosition.value.setFromMatrixPosition(y.matrixWorld),m.nearDistance.value=y.shadow.camera.near,m.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function K1(i,e,t,n){let s={},r={};function o(y,_){let M=_.program;n.uniformBlockBinding(y,M,s[y.id])}function a(y,_){let M=s[y.id];M===void 0&&(g(y),M=l(y),s[y.id]=M,y.addEventListener("dispose",m));let A=_.program;n.updateUBOMapping(y,A);let C=e.render.frame;r[y.id]!==C&&(c(y),r[y.id]=C)}function l(y){let _=i.createBuffer(),M=y.__size,A=y.usage;return i.bindBuffer(i.UNIFORM_BUFFER,_),i.bufferData(i.UNIFORM_BUFFER,M,A),i.bindBuffer(i.UNIFORM_BUFFER,null),_}function c(y){let _=s[y.id],M=y.uniforms,A=y.__cache;i.bindBuffer(i.UNIFORM_BUFFER,_);for(let C=0,v=M.length;C<v;C++){let T=M[C];if(Array.isArray(T))for(let U=0,S=T.length;U<S;U++)h(T[U],C,U,A);else h(T,C,0,A)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(y,_,M,A){if(d(y,_,M,A)===!0){let C=y.__offset,v=y.value;if(Array.isArray(v)){let T=0;for(let U=0;U<v.length;U++){let S=v[U],P=b(S,!0);u(S,y.__data,T),T+=P.storage/Float32Array.BYTES_PER_ELEMENT}}else u(v,y.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,C,y.__data)}}function u(y,_,M){typeof y=="number"||typeof y=="boolean"?_[M]=y:y.isMatrix3?(_[M]=y.elements[0],_[M+1]=y.elements[1],_[M+2]=y.elements[2],_[M+3]=0,_[M+4]=y.elements[3],_[M+5]=y.elements[4],_[M+6]=y.elements[5],_[M+7]=0,_[M+8]=y.elements[6],_[M+9]=y.elements[7],_[M+10]=y.elements[8],_[M+11]=0):ArrayBuffer.isView(y)?_.set(y.subarray(0,_.length-M),M):y.toArray(_,M)}function d(y,_,M,A){let C=y.value,v=_+"_"+M;if(Array.isArray(C)){A[v]===void 0&&(A[v]=[]);let T=A[v],U=!1;for(let S=0;S<C.length;S++)f(C[S],T,S)===!0&&(U=!0);return U}return f(C,A,v)}function f(y,_,M){if(_[M]===void 0)return typeof y=="number"||typeof y=="boolean"?_[M]=y:ArrayBuffer.isView(y)?_[M]=y.slice():_[M]=y.clone(),!0;{let A=_[M];if(typeof y=="number"||typeof y=="boolean"){if(A!==y)return _[M]=y,!0}else{if(ArrayBuffer.isView(y))return!0;if(A.equals(y)===!1)return A.copy(y),!0}}return!1}function g(y){let _=y.uniforms,M=0,A=16;for(let v=0,T=_.length;v<T;v++){let U=Array.isArray(_[v])?_[v]:[_[v]];for(let S=0,P=U.length;S<P;S++){let R=U[S],z=Array.isArray(R.value)?R.value:[R.value],N=Array.isArray(_[v])||Array.isArray(R.value),V=M;for(let Y=0,ye=z.length;Y<ye;Y++){let Q=z[Y],fe=b(Q,N),he=M%A,Me=he%fe.boundary,Le=he+Me;M+=Me,Le!==0&&A-Le<fe.storage&&(M+=A-Le),Y===0&&(V=M),M+=fe.storage}let j=R.type==="int"?Int32Array:R.type==="uint"?Uint32Array:Float32Array;R.__data=new j((M-V)/Float32Array.BYTES_PER_ELEMENT),R.__offset=V}}let C=M%A;return C>0&&(M+=A-C),y.__size=M,y.__cache={},this}function b(y,_){let M={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(M.boundary=4,M.storage=4):y.isVector2?(M.boundary=8,M.storage=8):y.isVector3||y.isColor?(M.boundary=16,M.storage=12):y.isVector4?(M.boundary=16,M.storage=16):y.isMatrix3?(M.boundary=16,M.storage=48):y.isMatrix4?(M.boundary=16,M.storage=64):y.isTexture?Et("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(y)?(M.boundary=16,M.storage=y.byteLength):Et("WebGLRenderer: Unsupported uniform value type.",y),_===!0&&(M.boundary=16,M.storage=Math.ceil(M.storage/16)*16),M}function m(y){let _=y.target;_.removeEventListener("dispose",m),i.deleteBuffer(s[_.id]),delete s[_.id],delete r[_.id]}function p(){for(let y in s)i.deleteBuffer(s[y]);s={},r={}}return{bind:o,update:a,dispose:p}}function $1(){return hs===null&&(hs=new ss(Z1,16,16,sr,Hn),hs.name="DFG_LUT",hs.minFilter=Xn,hs.magFilter=Xn,hs.wrapS=wi,hs.wrapT=wi,hs.generateMipmaps=!1,hs.needsUpdate=!0),hs}var fx,px,mx,gx,xx,yx,vx,_x,Mx,Sx,bx,Ex,Tx,wx,Ax,Rx,Cx,Px,Ix,Lx,Dx,Nx,Ux,Fx,Ox,Bx,kx,zx,Hx,Gx,Vx,Wx,Xx,qx,Yx,Kx,Zx,$x,Jx,jx,Qx,ey,ty,ny,iy,sy,ry,oy,ay,ly,cy,hy,uy,dy,fy,py,my,gy,xy,yy,vy,_y,My,Sy,by,Ey,Ty,wy,Ay,Ry,Cy,Py,Iy,Ly,Dy,Ny,Uy,Fy,Oy,By,ky,zy,Hy,Gy,Vy,Wy,Xy,qy,Yy,Ky,Zy,$y,Jy,jy,Qy,ev,tv,nv,iv,sv,rv,ov,av,lv,cv,hv,uv,dv,fv,pv,mv,gv,xv,yv,vv,_v,Mv,Sv,bv,Ev,Tv,wv,Av,Rv,Cv,Pv,Iv,Lv,Dv,Nv,Uv,Fv,Ov,Bv,kv,zv,Hv,Gv,Vv,Wv,Xv,Vt,at,us,xh,qv,Lm,il,hm,jv,Qv,Dm,Nm,e_,t_,n_,Ro,f_,Um,Fm,Om,Bm,km,zm,pm,mm,gm,xm,ym,yd,vd,_d,gd,Ao,n1,i1,Mm,a1,yh,f1,m1,x1,v1,M1,E1,Sd,bd,L1,F1,O1,B1,k1,Pm,tl,xd,W1,X1,Ed,Td,q1,Hm,Z1,hs,vh,Cn=Jh(()=>{md();md();fx=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,px=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,mx=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,gx=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,xx=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,yx=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,vx=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,_x=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Mx=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,Sx=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,bx=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Ex=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Tx=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,wx=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Ax=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Rx=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Cx=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Px=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Ix=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Lx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Dx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Nx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Ux=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Fx=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Ox=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,Bx=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,kx=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,zx=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Hx=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Gx="gl_FragColor = linearToOutputTexel( gl_FragColor );",Vx=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Wx=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,Xx=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,qx=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Yx=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Kx=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Zx=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,$x=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Jx=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,jx=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Qx=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,ey=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,ty=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,ny=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,iy=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,sy=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,ry=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,oy=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,ay=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,ly=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,cy=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,hy=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,uy=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,dy=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,fy=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,py=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,my=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,gy=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,xy=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,yy=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,vy=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,_y=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,My=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Sy=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,by=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Ey=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Ty=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,wy=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Ay=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ry=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Cy=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Py=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Iy=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Ly=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Dy=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Ny=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Uy=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Fy=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Oy=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,By=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,ky=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,zy=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Hy=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,Gy=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Vy=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Wy=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Xy=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,qy=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Yy=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Ky=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,Zy=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,$y=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Jy=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,jy=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Qy=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,ev=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,tv=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,nv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,iv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,sv=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,rv=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,ov=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,av=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,lv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,cv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,hv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,uv=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,dv=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,fv=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,pv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,mv=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,gv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,xv=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,yv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,vv=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,_v=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Mv=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,Sv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,bv=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ev=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Tv=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,wv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Av=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Rv=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Cv=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Pv=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Iv=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Lv=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Dv=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Nv=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Uv=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Fv=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Ov=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Bv=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,kv=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,zv=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Hv=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Gv=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Vv=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Wv=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Xv=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Vt={alphahash_fragment:fx,alphahash_pars_fragment:px,alphamap_fragment:mx,alphamap_pars_fragment:gx,alphatest_fragment:xx,alphatest_pars_fragment:yx,aomap_fragment:vx,aomap_pars_fragment:_x,batching_pars_vertex:Mx,batching_vertex:Sx,begin_vertex:bx,beginnormal_vertex:Ex,bsdfs:Tx,iridescence_fragment:wx,bumpmap_pars_fragment:Ax,clipping_planes_fragment:Rx,clipping_planes_pars_fragment:Cx,clipping_planes_pars_vertex:Px,clipping_planes_vertex:Ix,color_fragment:Lx,color_pars_fragment:Dx,color_pars_vertex:Nx,color_vertex:Ux,common:Fx,defaultnormal_vertex:Ox,displacementmap_pars_vertex:Bx,displacementmap_vertex:kx,emissivemap_fragment:zx,emissivemap_pars_fragment:Hx,colorspace_fragment:Gx,colorspace_pars_fragment:Vx,envmap_fragment:Wx,envmap_common_pars_fragment:Xx,envmap_pars_fragment:qx,envmap_pars_vertex:Yx,envmap_physical_pars_fragment:sy,envmap_vertex:Kx,fog_vertex:Zx,fog_pars_vertex:$x,fog_fragment:Jx,fog_pars_fragment:jx,gradientmap_pars_fragment:Qx,lightmap_pars_fragment:ey,lights_lambert_fragment:ty,lights_lambert_pars_fragment:ny,lights_pars_begin:iy,lights_toon_fragment:ry,lights_toon_pars_fragment:oy,lights_phong_fragment:ay,lights_phong_pars_fragment:ly,lights_physical_fragment:cy,lights_physical_pars_fragment:hy,lights_fragment_begin:uy,lights_fragment_maps:dy,lights_fragment_end:fy,lightprobes_pars_fragment:py,logdepthbuf_fragment:my,logdepthbuf_pars_fragment:gy,logdepthbuf_pars_vertex:xy,logdepthbuf_vertex:yy,map_fragment:vy,map_pars_fragment:_y,map_particle_fragment:My,map_particle_pars_fragment:Sy,metalnessmap_fragment:by,metalnessmap_pars_fragment:Ey,morphinstance_vertex:Ty,morphcolor_vertex:wy,morphnormal_vertex:Ay,morphtarget_pars_vertex:Ry,morphtarget_vertex:Cy,normal_fragment_begin:Py,normal_fragment_maps:Iy,normal_pars_fragment:Ly,normal_pars_vertex:Dy,normal_vertex:Ny,normalmap_pars_fragment:Uy,clearcoat_normal_fragment_begin:Fy,clearcoat_normal_fragment_maps:Oy,clearcoat_pars_fragment:By,iridescence_pars_fragment:ky,opaque_fragment:zy,packing:Hy,premultiplied_alpha_fragment:Gy,project_vertex:Vy,dithering_fragment:Wy,dithering_pars_fragment:Xy,roughnessmap_fragment:qy,roughnessmap_pars_fragment:Yy,shadowmap_pars_fragment:Ky,shadowmap_pars_vertex:Zy,shadowmap_vertex:$y,shadowmask_pars_fragment:Jy,skinbase_vertex:jy,skinning_pars_vertex:Qy,skinning_vertex:ev,skinnormal_vertex:tv,specularmap_fragment:nv,specularmap_pars_fragment:iv,tonemapping_fragment:sv,tonemapping_pars_fragment:rv,transmission_fragment:ov,transmission_pars_fragment:av,uv_pars_fragment:lv,uv_pars_vertex:cv,uv_vertex:hv,worldpos_vertex:uv,background_vert:dv,background_frag:fv,backgroundCube_vert:pv,backgroundCube_frag:mv,cube_vert:gv,cube_frag:xv,depth_vert:yv,depth_frag:vv,distance_vert:_v,distance_frag:Mv,equirect_vert:Sv,equirect_frag:bv,linedashed_vert:Ev,linedashed_frag:Tv,meshbasic_vert:wv,meshbasic_frag:Av,meshlambert_vert:Rv,meshlambert_frag:Cv,meshmatcap_vert:Pv,meshmatcap_frag:Iv,meshnormal_vert:Lv,meshnormal_frag:Dv,meshphong_vert:Nv,meshphong_frag:Uv,meshphysical_vert:Fv,meshphysical_frag:Ov,meshtoon_vert:Bv,meshtoon_frag:kv,points_vert:zv,points_frag:Hv,shadow_vert:Gv,shadow_frag:Vv,sprite_vert:Wv,sprite_frag:Xv},at={common:{diffuse:{value:new rt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ft},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ft}},envmap:{envMap:{value:null},envMapRotation:{value:new Ft},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ft}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ft}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ft},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ft},normalScale:{value:new Re(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ft},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ft}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ft}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ft}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new rt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new rt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0},uvTransform:{value:new Ft}},sprite:{diffuse:{value:new rt(16777215)},opacity:{value:1},center:{value:new Re(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ft},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0}}},us={basic:{uniforms:ai([at.common,at.specularmap,at.envmap,at.aomap,at.lightmap,at.fog]),vertexShader:Vt.meshbasic_vert,fragmentShader:Vt.meshbasic_frag},lambert:{uniforms:ai([at.common,at.specularmap,at.envmap,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.fog,at.lights,{emissive:{value:new rt(0)},envMapIntensity:{value:1}}]),vertexShader:Vt.meshlambert_vert,fragmentShader:Vt.meshlambert_frag},phong:{uniforms:ai([at.common,at.specularmap,at.envmap,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.fog,at.lights,{emissive:{value:new rt(0)},specular:{value:new rt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Vt.meshphong_vert,fragmentShader:Vt.meshphong_frag},standard:{uniforms:ai([at.common,at.envmap,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.roughnessmap,at.metalnessmap,at.fog,at.lights,{emissive:{value:new rt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Vt.meshphysical_vert,fragmentShader:Vt.meshphysical_frag},toon:{uniforms:ai([at.common,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.gradientmap,at.fog,at.lights,{emissive:{value:new rt(0)}}]),vertexShader:Vt.meshtoon_vert,fragmentShader:Vt.meshtoon_frag},matcap:{uniforms:ai([at.common,at.bumpmap,at.normalmap,at.displacementmap,at.fog,{matcap:{value:null}}]),vertexShader:Vt.meshmatcap_vert,fragmentShader:Vt.meshmatcap_frag},points:{uniforms:ai([at.points,at.fog]),vertexShader:Vt.points_vert,fragmentShader:Vt.points_frag},dashed:{uniforms:ai([at.common,at.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Vt.linedashed_vert,fragmentShader:Vt.linedashed_frag},depth:{uniforms:ai([at.common,at.displacementmap]),vertexShader:Vt.depth_vert,fragmentShader:Vt.depth_frag},normal:{uniforms:ai([at.common,at.bumpmap,at.normalmap,at.displacementmap,{opacity:{value:1}}]),vertexShader:Vt.meshnormal_vert,fragmentShader:Vt.meshnormal_frag},sprite:{uniforms:ai([at.sprite,at.fog]),vertexShader:Vt.sprite_vert,fragmentShader:Vt.sprite_frag},background:{uniforms:{uvTransform:{value:new Ft},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Vt.background_vert,fragmentShader:Vt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ft}},vertexShader:Vt.backgroundCube_vert,fragmentShader:Vt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Vt.cube_vert,fragmentShader:Vt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Vt.equirect_vert,fragmentShader:Vt.equirect_frag},distance:{uniforms:ai([at.common,at.displacementmap,{referencePosition:{value:new F},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Vt.distance_vert,fragmentShader:Vt.distance_frag},shadow:{uniforms:ai([at.lights,at.fog,{color:{value:new rt(0)},opacity:{value:1}}]),vertexShader:Vt.shadow_vert,fragmentShader:Vt.shadow_frag}};us.physical={uniforms:ai([us.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ft},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ft},clearcoatNormalScale:{value:new Re(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ft},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Ft},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ft},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ft},sheen:{value:0},sheenColor:{value:new rt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ft},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ft},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ft},transmissionSamplerSize:{value:new Re},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ft},attenuationDistance:{value:0},attenuationColor:{value:new rt(0)},specularColor:{value:new rt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ft},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ft},anisotropyVector:{value:new Re},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ft}}]),vertexShader:Vt.meshphysical_vert,fragmentShader:Vt.meshphysical_frag};xh={r:0,b:0,g:0},qv=new ut,Lm=new Ft;Lm.set(-1,0,0,0,1,0,0,0,1);il=class extends En{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new ya(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new Tt(5,5,5),r=new mn({name:"CubemapFromEquirect",uniforms:Pr(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Nn,blending:ei});r.uniforms.tEquirect.value=t;let o=new me(s,r),a=t.minFilter;return t.minFilter===Ii&&(t.minFilter=Xn),new vo(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,n,s);e.setRenderTarget(r)}},hm=256,jv=3,Qv=20,Dm=256,Nm=16,e_=3,t_=new F,n_=new rt,Ro=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new vo(1,10,null),this._boxMesh=new me(new Tt(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:o=256,position:a=t_}=r,l=this._renderer;this._setSize(o);let c=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let u=l.autoClear,d=l.autoClearColor,f=l.autoClearDepth,g=l.autoClearStencil,b=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,b===null&&(e.background=l.getClearColor(n_));let m=new vo(n,s,h);return m.position.copy(a),m.update(l,e),l.autoClear=u,l.autoClearColor=d,l.autoClearDepth=f,l.autoClearStencil=g,e.background=b,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=fm(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=dm(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(hm,ad(e))}_fromTexture(e,t){e.mapping===Rr||e.mapping===So?this._setSize(e.image.length===0?hm:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=um(e,!1,!1),n=Math.log2(e)-jv;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=um(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let o=e.width>>t;e.viewport.set(0,0,o,o),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===Rr||e.mapping===So?(this._cubemapMaterial===null&&(this._cubemapMaterial=fm()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=dm()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=i_(),this._integrationMaterial=s_());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/Nm);for(let o=0;o<=n;o++){let a=i.lodToRoughness(o,n);if(o>n-e_)r.roughness.value=a,this._renderCube(e,o,this._integrationMaterial);else{let l=a>0?Math.log2(t)+.5*Math.log2(6/(Dm*Math.pow(a,4)))+.5:0;s.roughness.value=a,s.lodBias.value=l,this._renderCube(e,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=r_());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};f_={[Ga]:"LINEAR_TONE_MAPPING",[Va]:"REINHARD_TONE_MAPPING",[Wa]:"CINEON_TONE_MAPPING",[Ar]:"ACES_FILMIC_TONE_MAPPING",[qa]:"AGX_TONE_MAPPING",[Ya]:"NEUTRAL_TONE_MAPPING",[Xa]:"CUSTOM_TONE_MAPPING"};Um=new Zn,Fm=new qi(1,1),Om=new va(1),Bm=new ha,km=new oc,zm=new ya,pm=[],mm=[],gm=new Float32Array(16),xm=new Float32Array(9),ym=new Float32Array(4);yd=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=N_(t.type)}},vd=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=e1(t.type)}},_d=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(e,t[a.id],n)}}},gd=/(\w+)(\])?(\[|\.)?/g;Ao=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let o=0;o<n;++o){let a=e.getActiveUniform(t,o),l=e.getUniformLocation(t,a.name);t1(a,l,this)}let s=[],r=[];for(let o of this.seq)o.type===e.SAMPLER_2D_SHADOW||o.type===e.SAMPLER_CUBE_SHADOW||o.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(o):r.push(o);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,o=t.length;r!==o;++r){let a=t[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let o=e[s];o.id in t&&n.push(o)}return n}};n1=37297,i1=0;Mm=new Ft;a1={[Ga]:"Linear",[Va]:"Reinhard",[Wa]:"Cineon",[Ar]:"ACESFilmic",[qa]:"AgX",[Ya]:"Neutral",[Xa]:"Custom"};yh=new F;f1=/^[ \t]*#include +<([\w\d./]+)>/gm;m1=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;x1={[Tr]:"SHADOWMAP_TYPE_PCF",[_o]:"SHADOWMAP_TYPE_VSM"};v1={[So]:"ENVMAP_MODE_REFRACTION"};M1={[Rc]:"ENVMAP_BLENDING_MULTIPLY",[zp]:"ENVMAP_BLENDING_MIX",[Hp]:"ENVMAP_BLENDING_ADD"};E1=0,Sd=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new bd(e),t.set(e,n)),n}},bd=class{constructor(e){this.id=E1++,this.code=e,this.usedTimes=0}};L1=0;F1=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,O1=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,B1=[new F(1,0,0),new F(-1,0,0),new F(0,1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1)],k1=[new F(0,-1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1),new F(0,-1,0),new F(0,-1,0)],Pm=new ut,tl=new F,xd=new F;W1=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,X1=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Ed=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new _a(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new mn({vertexShader:W1,fragmentShader:X1,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new me(new Zt(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Td=class extends ns{constructor(e,t){super();let n=this,s=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,u=null,d=null,f=null,g=null,b=typeof XRWebGLBinding<"u",m=new Ed,p={},y=t.getContextAttributes(),_=null,M=null,A=[],C=[],v=new Re,T=null,U=null,S=new Wn;S.viewport=new un;let P=new Wn;P.viewport=new un;let R=[S,P],z=new Tc,N=null,V=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(pe){let Pe=A[pe];return Pe===void 0&&(Pe=new co,A[pe]=Pe),Pe.getTargetRaySpace()},this.getControllerGrip=function(pe){let Pe=A[pe];return Pe===void 0&&(Pe=new co,A[pe]=Pe),Pe.getGripSpace()},this.getHand=function(pe){let Pe=A[pe];return Pe===void 0&&(Pe=new co,A[pe]=Pe),Pe.getHandSpace()};function j(pe){let Pe=C.indexOf(pe.inputSource);if(Pe===-1)return;let Be=A[Pe];Be!==void 0&&(Be.update(pe.inputSource,pe.frame,c||o),Be.dispatchEvent({type:pe.type,data:pe.inputSource}))}function Y(){s.removeEventListener("select",j),s.removeEventListener("selectstart",j),s.removeEventListener("selectend",j),s.removeEventListener("squeeze",j),s.removeEventListener("squeezestart",j),s.removeEventListener("squeezeend",j),s.removeEventListener("end",Y),s.removeEventListener("inputsourceschange",ye);for(let pe=0;pe<A.length;pe++){let Pe=C[pe];Pe!==null&&(C[pe]=null,A[pe].disconnect(Pe))}N=null,V=null,m.reset();for(let pe in p)delete p[pe];if(e.setRenderTarget(_),f=null,d=null,u=null,s=null,M=null,Le.stop(),n.isPresenting=!1,e.setPixelRatio(T),e.setSize(v.width,v.height,!1),U!==null){let pe=U.camera;pe.fov=U.fov,pe.zoom=U.zoom,pe.updateProjectionMatrix(),U=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(pe){r=pe,n.isPresenting===!0&&Et("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(pe){a=pe,n.isPresenting===!0&&Et("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(pe){c=pe},this.getBaseLayer=function(){return d!==null?d:f},this.getBinding=function(){return u===null&&b&&(u=new XRWebGLBinding(s,t)),u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(pe){if(s=pe,s!==null){if(_=e.getRenderTarget(),s.addEventListener("select",j),s.addEventListener("selectstart",j),s.addEventListener("selectend",j),s.addEventListener("squeeze",j),s.addEventListener("squeezestart",j),s.addEventListener("squeezeend",j),s.addEventListener("end",Y),s.addEventListener("inputsourceschange",ye),y.xrCompatible!==!0&&await t.makeXRCompatible(),T=e.getPixelRatio(),e.getSize(v),b&&"createProjectionLayer"in XRWebGLBinding.prototype){let Be=null,Ne=null,Ce=null;y.depth&&(Ce=y.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Be=y.stencil?Zi:Rs,Ne=y.stencil?Hs:Ki);let Ge={colorFormat:t.RGBA8,depthFormat:Ce,scaleFactor:r};u=this.getBinding(),d=u.createProjectionLayer(Ge),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),M=new En(d.textureWidth,d.textureHeight,{format:xi,type:oi,depthTexture:new qi(d.textureWidth,d.textureHeight,Ne,void 0,void 0,void 0,void 0,void 0,void 0,Be),stencilBuffer:y.stencil,colorSpace:e.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let Be={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,t,Be),s.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),M=new En(f.framebufferWidth,f.framebufferHeight,{format:xi,type:oi,colorSpace:e.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),Le.setContext(s),Le.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function ye(pe){for(let Pe=0;Pe<pe.removed.length;Pe++){let Be=pe.removed[Pe],Ne=C.indexOf(Be);Ne>=0&&(C[Ne]=null,A[Ne].disconnect(Be))}for(let Pe=0;Pe<pe.added.length;Pe++){let Be=pe.added[Pe],Ne=C.indexOf(Be);if(Ne===-1){for(let Ge=0;Ge<A.length;Ge++)if(Ge>=C.length){C.push(Be),Ne=Ge;break}else if(C[Ge]===null){C[Ge]=Be,Ne=Ge;break}if(Ne===-1)break}let Ce=A[Ne];Ce&&Ce.connect(Be)}}function Q(pe,Pe){Pe===null?pe.matrixWorld.copy(pe.matrix):pe.matrixWorld.multiplyMatrices(Pe.matrixWorld,pe.matrix),pe.matrixWorldInverse.copy(pe.matrixWorld).invert()}this.updateCamera=function(pe){if(s===null)return;let Pe=pe.near,Be=pe.far;m.texture!==null&&(m.depthNear>0&&(Pe=m.depthNear),m.depthFar>0&&(Be=m.depthFar)),z.near=P.near=S.near=Pe,z.far=P.far=S.far=Be,(N!==z.near||V!==z.far)&&(s.updateRenderState({depthNear:z.near,depthFar:z.far}),N=z.near,V=z.far),z.layers.mask=pe.layers.mask|6,S.layers.mask=z.layers.mask&-5,P.layers.mask=z.layers.mask&-3;let Ne=pe.parent,Ce=z.cameras;Q(z,Ne);for(let Ge=0;Ge<Ce.length;Ge++)Q(Ce[Ge],Ne);z.projectionMatrix.copy(S.projectionMatrix),z.projectionMatrixInverse.copy(S.projectionMatrixInverse),U===null&&pe.isPerspectiveCamera&&(U={camera:pe,fov:pe.fov,zoom:pe.zoom}),fe(pe,z,Ne)};function fe(pe,Pe,Be){Be===null?pe.matrix.copy(Pe.matrixWorld):(pe.matrix.copy(Be.matrixWorld),pe.matrix.invert(),pe.matrix.multiply(Pe.matrixWorld)),pe.matrix.decompose(pe.position,pe.quaternion,pe.scale),pe.updateMatrixWorld(!0),pe.projectionMatrix.copy(Pe.projectionMatrix),pe.projectionMatrixInverse.copy(Pe.projectionMatrixInverse),pe.isPerspectiveCamera&&(pe.fov=xr*2*Math.atan(1/pe.projectionMatrix.elements[5]),pe.zoom=1)}this.getCamera=function(){return z},this.getFoveation=function(){if(!(d===null&&f===null))return l},this.setFoveation=function(pe){l=pe,d!==null&&(d.fixedFoveation=pe),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=pe)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(z)},this.getCameraTexture=function(pe){return p[pe]};let he=null;function Me(pe,Pe){if(h=Pe.getViewerPose(c||o),g=Pe,h!==null){let Be=h.views;f!==null&&(e.setRenderTargetFramebuffer(M,f.framebuffer),e.setRenderTarget(M));let Ne=!1;Be.length!==z.cameras.length&&(z.cameras.length=0,Ne=!0);for(let Ze=0;Ze<Be.length;Ze++){let ft=Be[Ze],et=null;if(f!==null)et=f.getViewport(ft);else{let te=u.getViewSubImage(d,ft);et=te.viewport,Ze===0&&(e.setRenderTargetTextures(M,te.colorTexture,te.depthStencilTexture),e.setRenderTarget(M))}let Se=R[Ze];Se===void 0&&(Se=new Wn,Se.layers.enable(Ze),Se.viewport=new un,R[Ze]=Se),Se.matrix.fromArray(ft.transform.matrix),Se.matrix.decompose(Se.position,Se.quaternion,Se.scale),Se.projectionMatrix.fromArray(ft.projectionMatrix),Se.projectionMatrixInverse.copy(Se.projectionMatrix).invert(),Se.viewport.set(et.x,et.y,et.width,et.height),Ze===0&&(z.matrix.copy(Se.matrix),z.matrix.decompose(z.position,z.quaternion,z.scale)),Ne===!0&&z.cameras.push(Se)}let Ce=s.enabledFeatures;if(Ce&&Ce.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&b){u=n.getBinding();let Ze=u.getDepthInformation(Be[0]);Ze&&Ze.isValid&&Ze.texture&&m.init(Ze,s.renderState)}if(Ce&&Ce.includes("camera-access")&&b){e.state.unbindTexture(),u=n.getBinding();for(let Ze=0;Ze<Be.length;Ze++){let ft=Be[Ze].camera;if(ft){let et=p[ft];et||(et=new _a,p[ft]=et);let Se=u.getCameraImage(ft);et.sourceTexture=Se}}}}for(let Be=0;Be<A.length;Be++){let Ne=C[Be],Ce=A[Be];Ne!==null&&Ce!==void 0&&Ce.update(Ne,Pe,c||o)}he&&he(pe,Pe),Pe.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:Pe}),g=null}let Le=new Im;Le.setAnimationLoop(Me),this.setAnimationLoop=function(pe){he=pe},this.dispose=function(){}}},q1=new ut,Hm=new Ft;Hm.set(-1,0,0,0,1,0,0,0,1);Z1=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),hs=null;vh=class{constructor(e={}){let{canvas:t=jp(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=oi}=e;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=o;let b=f,m=new Set([Bc,Oc,Fc]),p=new Set([oi,Ki,Eo,Hs,Dc,Nc]),y=new Uint32Array(4),_=new Int32Array(4),M={textures:[],min:[],max:[],resolution:[]},A=null,C=null,v=[],T=[],U=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=cs,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let S=this,P=!1,R=null,z=null,N=null,V=null;this._outputColorSpace=hn;let j=0,Y=0,ye=null,Q=-1,fe=null,he=new un,Me=new un,Le=null,pe=new rt(0),Pe=0,Be=t.width,Ne=t.height,Ce=1,Ge=null,ct=null,Ze=new un(0,0,Be,Ne),ft=new un(0,0,Be,Ne),et=!1,Se=new er,te=new ac,x=!1,Ae=!1,q=new ut,ve=new F,Ie=new un,ot={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},tt=!1;function ke(){return ye===null?Ce:1}let W=n;function Mt(L,Z){return t.getContext(L,Z)}let gt,St,Te,xt,Qe,$e,O,w,re,we,be,Fe,De,_e,H,J,D,X,$,ge,ce,oe,E;try{let L={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${wc}`),t.addEventListener("webglcontextlost",xe,!1),t.addEventListener("webglcontextrestored",ae,!1),t.addEventListener("webglcontextcreationerror",le,!1),W===null){let Z="webgl2";if(W=Mt(Z,L),W===null)throw Mt(Z)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}B()}catch(L){throw t.removeEventListener("webglcontextlost",xe,!1),t.removeEventListener("webglcontextrestored",ae,!1),t.removeEventListener("webglcontextcreationerror",le,!1),It("WebGLRenderer: "+L.message),L}function B(){gt=new a_(W),gt.init(),ce=new V1(W,gt),St=new $v(W,gt,e,ce),Te=new H1(W,gt),St.reversedDepthBuffer&&d&&Te.buffers.depth.setReversed(!0),z=W.createFramebuffer(),N=W.createFramebuffer(),V=W.createFramebuffer(),xt=new h_(W),Qe=new A1,$e=new G1(W,gt,Te,Qe,St,ce,xt),O=new o_(S),w=new dx(W),oe=new Kv(W,w),re=new l_(W,w,xt,oe),we=new d_(W,re,w,oe,xt),X=new u_(W,St,$e),H=new Jv(Qe),be=new w1(S,O,gt,St,oe,H),Fe=new Y1(S,Qe),De=new C1,_e=new U1(gt),D=new Yv(S,O,Te,we,g,l),J=new z1(S,we,St),E=new K1(W,xt,St,Te),$=new Zv(W,gt,xt),ge=new c_(W,gt,xt),xt.programs=be.programs,S.capabilities=St,S.extensions=gt,S.properties=Qe,S.renderLists=De,S.shadowMap=J,S.state=Te,S.info=xt}b!==oi&&(U=new p_(b,t.width,t.height,a,s,r));let k=new Td(S,W);this.xr=k,this.getContext=function(){return W},this.getContextAttributes=function(){return W.getContextAttributes()},this.forceContextLoss=function(){let L=gt.get("WEBGL_lose_context");L&&L.loseContext()},this.forceContextRestore=function(){let L=gt.get("WEBGL_lose_context");L&&L.restoreContext()},this.getPixelRatio=function(){return Ce},this.setPixelRatio=function(L){L!==void 0&&(Ce=L,this.setSize(Be,Ne,!1))},this.getSize=function(L){return L.set(Be,Ne)},this.setSize=function(L,Z,ue=!0){if(k.isPresenting){Et("WebGLRenderer: Can't change size while VR device is presenting.");return}Be=L,Ne=Z,t.width=Math.floor(L*Ce),t.height=Math.floor(Z*Ce),ue===!0&&(t.style.width=L+"px",t.style.height=Z+"px"),U!==null&&U.setSize(t.width,t.height),this.setViewport(0,0,L,Z)},this.getDrawingBufferSize=function(L){return L.set(Be*Ce,Ne*Ce).floor()},this.setDrawingBufferSize=function(L,Z,ue){Be=L,Ne=Z,Ce=ue,t.width=Math.floor(L*ue),t.height=Math.floor(Z*ue),this.setViewport(0,0,L,Z)},this.setEffects=function(L){if(b===oi){It("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(L){for(let Z=0;Z<L.length;Z++)if(L[Z].isOutputPass===!0){Et("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}U.setEffects(L||[])},this.getCurrentViewport=function(L){return L.copy(he)},this.getViewport=function(L){return L.copy(Ze)},this.setViewport=function(L,Z,ue,se){L.isVector4?Ze.set(L.x,L.y,L.z,L.w):Ze.set(L,Z,ue,se),Te.viewport(he.copy(Ze).multiplyScalar(ke()).round())},this.getScissor=function(L){return L.copy(ft)},this.setScissor=function(L,Z,ue,se){L.isVector4?ft.set(L.x,L.y,L.z,L.w):ft.set(L,Z,ue,se),Te.scissor(Me.copy(ft).multiplyScalar(ke()).round())},this.getScissorTest=function(){return et},this.setScissorTest=function(L){Te.setScissorTest(et=L)},this.setOpaqueSort=function(L){Ge=L},this.setTransparentSort=function(L){ct=L},this.getClearColor=function(L){return L.copy(D.getClearColor())},this.setClearColor=function(){D.setClearColor(...arguments)},this.getClearAlpha=function(){return D.getClearAlpha()},this.setClearAlpha=function(){D.setClearAlpha(...arguments)},this.clear=function(L=!0,Z=!0,ue=!0){let se=0;if(L){let ie=!1;if(ye!==null){let ze=ye.texture.format;ie=m.has(ze)}if(ie){let ze=ye.texture.type,je=p.has(ze),Ye=D.getClearColor(),st=D.getClearAlpha(),pt=Ye.r,Pt=Ye.g,kt=Ye.b;je?(y[0]=pt,y[1]=Pt,y[2]=kt,y[3]=st,W.clearBufferuiv(W.COLOR,0,y)):(_[0]=pt,_[1]=Pt,_[2]=kt,_[3]=st,W.clearBufferiv(W.COLOR,0,_))}else se|=W.COLOR_BUFFER_BIT}Z&&(se|=W.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),ue&&(se|=W.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),se!==0&&W.clear(se)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(L){L.setRenderer(this),R=L},this.dispose=function(){t.removeEventListener("webglcontextlost",xe,!1),t.removeEventListener("webglcontextrestored",ae,!1),t.removeEventListener("webglcontextcreationerror",le,!1),D.dispose(),De.dispose(),_e.dispose(),$e.dispose(),Qe.dispose(),O.dispose(),we.dispose(),re.dispose(),oe.dispose(),E.dispose(),be.dispose(),k.dispose(),k.removeEventListener("sessionstart",Ee),k.removeEventListener("sessionend",We),Je.stop()};function xe(L){L.preventDefault(),ca("WebGLRenderer: Context Lost."),P=!0}function ae(){ca("WebGLRenderer: Context Restored."),P=!1;let L=xt.autoReset,Z=J.enabled,ue=J.autoUpdate,se=J.needsUpdate,ie=J.type;B(),xt.autoReset=L,J.enabled=Z,J.autoUpdate=ue,J.needsUpdate=se,J.type=ie}function le(L){It("WebGLRenderer: A WebGL context could not be created. Reason: ",L.statusMessage)}function Ve(L){let Z=L.target;Z.removeEventListener("dispose",Ve),qe(Z)}function qe(L){Ue(L),Qe.remove(L)}function Ue(L){let Z=Qe.get(L).programs;Z!==void 0&&(Z.forEach(function(ue){be.releaseProgram(ue)}),L.isShaderMaterial&&be.releaseShaderCache(L))}this.renderBufferDirect=function(L,Z,ue,se,ie,ze){Z===null&&(Z=ot);let je=ie.isMesh&&ie.matrixWorld.determinantAffine()<0,Ye=Xe(L,Z,ue,se,ie);Te.setMaterial(se,je);let st=ue.index,pt=1;if(se.wireframe===!0){if(st=re.getWireframeAttribute(ue),st===void 0)return;pt=2}let Pt=ue.drawRange,kt=ue.attributes.position,mt=Pt.start*pt,Kt=(Pt.start+Pt.count)*pt;ze!==null&&(mt=Math.max(mt,ze.start*pt),Kt=Math.min(Kt,(ze.start+ze.count)*pt)),st!==null?(mt=Math.max(mt,0),Kt=Math.min(Kt,st.count)):kt!=null&&(mt=Math.max(mt,0),Kt=Math.min(Kt,kt.count));let _n=Kt-mt;if(_n<0||_n===1/0)return;oe.setup(ie,se,Ye,ue,st);let an,ln=$;if(st!==null&&(an=w.get(st),ln=ge,ln.setIndex(an)),ie.isMesh)se.wireframe===!0?(Te.setLineWidth(se.wireframeLinewidth*ke()),ln.setMode(W.LINES)):ln.setMode(W.TRIANGLES);else if(ie.isLine){let In=se.linewidth;In===void 0&&(In=1),Te.setLineWidth(In*ke()),ie.isLineSegments?ln.setMode(W.LINES):ie.isLineLoop?ln.setMode(W.LINE_LOOP):ln.setMode(W.LINE_STRIP)}else ie.isPoints?ln.setMode(W.POINTS):ie.isSprite&&ln.setMode(W.TRIANGLES);if(ie.isBatchedMesh)if(gt.get("WEBGL_multi_draw"))ln.renderMultiDraw(ie._multiDrawStarts,ie._multiDrawCounts,ie._multiDrawCount);else{let In=ie._multiDrawStarts,ht=ie._multiDrawCounts,ti=ie._multiDrawCount,sn=st?w.get(st).bytesPerElement:1,Ji=Qe.get(se).currentProgram.getUniforms();for(let zn=0;zn<ti;zn++)Ji.setValue(W,"_gl_DrawID",zn),ln.render(In[zn]/sn,ht[zn])}else if(ie.isInstancedMesh)ln.renderInstances(mt,_n,ie.count);else if(ue.isInstancedBufferGeometry){let In=ue._maxInstanceCount!==void 0?ue._maxInstanceCount:1/0,ht=Math.min(ue.instanceCount,In);ln.renderInstances(mt,_n,ht)}else ln.render(mt,_n)};function At(L,Z,ue,se){R!==null&&L.isNodeMaterial&&R.setObject(se,L),x===!0&&H.setState(L,ue,!1),L.transparent===!0&&L.side===An&&L.forceSinglePass===!1?(L.side=Nn,L.needsUpdate=!0,G(L,Z,se),L.side=ls,L.needsUpdate=!0,G(L,Z,se),L.side=An):G(L,Z,se)}this.compile=function(L,Z,ue=null){ue===null&&(ue=L),R!==null&&R.renderStart(L,Z,ue),C=_e.get(ue),C.init(Z),T.push(C),ue.traverseVisible(function(ie){ie.isLight&&ie.layers.test(Z.layers)&&(C.pushLight(ie),ie.castShadow&&C.pushShadow(ie))}),L!==ue&&L.traverseVisible(function(ie){ie.isLight&&ie.layers.test(Z.layers)&&(C.pushLight(ie),ie.castShadow&&C.pushShadow(ie))}),C.setupLights(),R!==null&&R.updateLights(C.state.lightsArray),Ae=this.localClippingEnabled,x=H.init(this.clippingPlanes,Ae),x===!0&&H.setGlobalState(this.clippingPlanes,Z),R!==null&&J.render(C.state.shadowsArray,ue,Z);let se=new Set;return L.traverse(function(ie){if(!(ie.isMesh||ie.isPoints||ie.isLine||ie.isSprite))return;let ze=ie.material;if(ze)if(Array.isArray(ze))for(let je=0;je<ze.length;je++){let Ye=ze[je];At(Ye,ue,Z,ie),se.add(Ye)}else At(ze,ue,Z,ie),se.add(ze)}),C=T.pop(),R!==null&&R.renderEnd(),se},this.compileAsync=function(L,Z,ue=null){let se=this.compile(L,Z,ue);return new Promise(ie=>{function ze(){if(se.forEach(function(je){let st=Qe.get(je).currentProgram;(st===void 0||st.isReady())&&se.delete(je)}),se.size===0){ie(L);return}setTimeout(ze,10)}gt.get("KHR_parallel_shader_compile")!==null?ze():setTimeout(ze,10)})};let nt=null;function K(L){nt&&nt(L)}function Ee(){Je.stop()}function We(){Je.start()}let Je=new Im;Je.setAnimationLoop(K),typeof self<"u"&&Je.setContext(self),this.setAnimationLoop=function(L){nt=L,k.setAnimationLoop(L),L===null?Je.stop():Je.start()},k.addEventListener("sessionstart",Ee),k.addEventListener("sessionend",We),this.render=function(L,Z){if(Z!==void 0&&Z.isCamera!==!0){It("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(P===!0)return;R!==null&&R.renderStart(L,Z);let ue=k.enabled===!0&&k.isPresenting===!0,se=U!==null&&(ye===null||ue)&&U.begin(S,ye);if(L.matrixWorldAutoUpdate===!0&&L.updateMatrixWorld(),Z.parent===null&&Z.matrixWorldAutoUpdate===!0&&Z.updateMatrixWorld(),k.enabled===!0&&k.isPresenting===!0&&(U===null||U.isCompositing()===!1)&&(k.cameraAutoUpdate===!0&&k.updateCamera(Z),Z=k.getCamera()),L.isScene===!0&&L.onBeforeRender(S,L,Z,ye),C=_e.get(L,T.length),C.init(Z),C.state.textureUnits=$e.getTextureUnits(),T.push(C),q.multiplyMatrices(Z.projectionMatrix,Z.matrixWorldInverse),Z.isArrayCamera?te.setFromArrayCamera(Z):Se.setFromProjectionMatrix(q,Ai,Z.reversedDepth),Ae=this.localClippingEnabled,x=H.init(this.clippingPlanes,Ae),A=De.get(L,v.length),A.init(),v.push(A),this.info.render.frame++,k.enabled===!0&&k.isPresenting===!0){let je=S.xr.getDepthSensingMesh();je!==null&&dt(je,Z,-1/0,S.sortObjects)}dt(L,Z,0,S.sortObjects),A.finish(),R!==null&&R.updateLights(C.state.lightsArray),S.sortObjects===!0&&A.sort(Ge,ct),tt=k.enabled===!1||k.isPresenting===!1||k.hasDepthSensing()===!1,tt&&D.addToRenderList(A,L),this.info.autoReset===!0&&this.info.reset(),x===!0&&H.beginShadows();let ie=C.state.shadowsArray;if(J.render(ie,L,Z),x===!0&&H.endShadows(),(se&&U.hasRenderPass())===!1){let je=A.opaque,Ye=A.transmissive;if(C.setupLights(),Z.isArrayCamera){let st=Z.cameras;if(Ye.length>0)for(let pt=0,Pt=st.length;pt<Pt;pt++){let kt=st[pt];Rt(je,Ye,L,kt)}tt&&D.render(L);for(let pt=0,Pt=st.length;pt<Pt;pt++){let kt=st[pt];it(A,L,kt,kt.viewport)}}else Ye.length>0&&Rt(je,Ye,L,Z),tt&&D.render(L),it(A,L,Z)}ye!==null&&Y===0&&($e.updateMultisampleRenderTarget(ye),$e.updateRenderTargetMipmap(ye)),se&&U.end(S),L.isScene===!0&&L.onAfterRender(S,L,Z),oe.resetDefaultState(),Q=-1,fe=null,T.pop(),T.length>0?(C=T[T.length-1],$e.setTextureUnits(C.state.textureUnits),x===!0&&H.setGlobalState(S.clippingPlanes,C.state.camera)):C=null,v.pop(),v.length>0?A=v[v.length-1]:A=null,R!==null&&R.renderEnd()};function dt(L,Z,ue,se){if(L.visible===!1)return;if(L.layers.test(Z.layers)){if(L.isGroup)ue=L.renderOrder;else if(L.isLOD)L.autoUpdate===!0&&L.update(Z);else if(L.isLight)C.pushLight(L),L.castShadow&&C.pushShadow(L);else if(L.isSprite){let je=Z.isArrayCamera?te:Se;if(!L.frustumCulled||L.intersectsFrustum(je)){se&&Ie.setFromMatrixPosition(L.matrixWorld).applyMatrix4(q);let Ye=we.update(L),st=L.material;st.visible&&A.push(L,Ye,st,ue,Ie.z,null,Z)}}else if(L.isMesh||L.isLine||L.isPoints){let je=Z.isArrayCamera?te:Se;if(!L.frustumCulled||L.intersectsFrustum(je)){let Ye=we.update(L),st=L.material;if(se&&(L.boundingSphere!==void 0?(L.boundingSphere===null&&L.computeBoundingSphere(),Ie.copy(L.boundingSphere.center)):(Ye.boundingSphere===null&&Ye.computeBoundingSphere(),Ie.copy(Ye.boundingSphere.center)),Ie.applyMatrix4(L.matrixWorld).applyMatrix4(q)),Array.isArray(st)){let pt=Ye.groups;for(let Pt=0,kt=pt.length;Pt<kt;Pt++){let mt=pt[Pt],Kt=st[mt.materialIndex];Kt&&Kt.visible&&A.push(L,Ye,Kt,ue,Ie.z,mt,Z)}}else st.visible&&A.push(L,Ye,st,ue,Ie.z,null,Z)}}}let ze=L.children;for(let je=0,Ye=ze.length;je<Ye;je++)dt(ze[je],Z,ue,se)}function it(L,Z,ue,se){let{opaque:ie,transmissive:ze,transparent:je}=L;C.setupLightsView(ue),x===!0&&H.setGlobalState(S.clippingPlanes,ue),se&&Te.viewport(he.copy(se)),ie.length>0&&Jt(ie,Z,ue),ze.length>0&&Jt(ze,Z,ue),je.length>0&&Jt(je,Z,ue),Te.buffers.depth.setTest(!0),Te.buffers.depth.setMask(!0),Te.buffers.color.setMask(!0),Te.setPolygonOffset(!1)}function Rt(L,Z,ue,se){if((ue.isScene===!0?ue.overrideMaterial:null)!==null)return;if(C.state.transmissionRenderTarget[se.id]===void 0){let mt=gt.has("EXT_color_buffer_half_float")||gt.has("EXT_color_buffer_float");C.state.transmissionRenderTarget[se.id]=new En(1,1,{generateMipmaps:!0,type:mt?Hn:oi,minFilter:Ii,samples:Math.max(4,St.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:zt.workingColorSpace})}let ze=C.state.transmissionRenderTarget[se.id],je=se.viewport||he;ze.setSize(je.z*S.transmissionResolutionScale,je.w*S.transmissionResolutionScale);let Ye=S.getRenderTarget(),st=S.getActiveCubeFace(),pt=S.getActiveMipmapLevel();S.setRenderTarget(ze),S.getClearColor(pe),Pe=S.getClearAlpha(),Pe<1&&S.setClearColor(16777215,.5),S.clear(),tt&&D.render(ue);let Pt=S.toneMapping;S.toneMapping=cs;let kt=se.viewport;if(se.viewport!==void 0&&(se.viewport=void 0),C.setupLightsView(se),x===!0&&H.setGlobalState(S.clippingPlanes,se),Jt(L,ue,se),$e.updateMultisampleRenderTarget(ze),$e.updateRenderTargetMipmap(ze),gt.has("WEBGL_multisampled_render_to_texture")===!1){let mt=!1;for(let Kt=0,_n=Z.length;Kt<_n;Kt++){let an=Z[Kt],{object:ln,geometry:In,material:ht,group:ti}=an;if(ht.side===An&&ln.layers.test(se.layers)){let sn=ht.side;ht.side=Nn,ht.needsUpdate=!0,Ht(ln,ue,se,In,ht,ti),ht.side=sn,ht.needsUpdate=!0,mt=!0}}mt===!0&&($e.updateMultisampleRenderTarget(ze),$e.updateRenderTargetMipmap(ze))}S.setRenderTarget(Ye,st,pt),S.setClearColor(pe,Pe),kt!==void 0&&(se.viewport=kt),S.toneMapping=Pt}function Jt(L,Z,ue){let se=Z.isScene===!0?Z.overrideMaterial:null;for(let ie=0,ze=L.length;ie<ze;ie++){let je=L[ie],{object:Ye,geometry:st,group:pt}=je,Pt=je.material;Pt.allowOverride===!0&&se!==null&&(Pt=se),Ye.layers.test(ue.layers)&&Ht(Ye,Z,ue,st,Pt,pt)}}function Ht(L,Z,ue,se,ie,ze){R!==null&&ie.isNodeMaterial&&R.setObject(L,ie),L.onBeforeRender(S,Z,ue,se,ie,ze),L.modelViewMatrix.multiplyMatrices(ue.matrixWorldInverse,L.matrixWorld),L.normalMatrix.getNormalMatrix(L.modelViewMatrix),ie.onBeforeRender(S,Z,ue,se,L,ze),ie.transparent===!0&&ie.side===An&&ie.forceSinglePass===!1?(ie.side=Nn,ie.needsUpdate=!0,S.renderBufferDirect(ue,Z,se,ie,L,ze),ie.side=ls,ie.needsUpdate=!0,S.renderBufferDirect(ue,Z,se,ie,L,ze),ie.side=An):S.renderBufferDirect(ue,Z,se,ie,L,ze),L.onAfterRender(S,Z,ue,se,ie,ze)}function bt(L){let Z=0;for(let ue of L)ue.texture!==null&&Z++;return Z}function G(L,Z,ue){Z.isScene!==!0&&(Z=ot);let se=Qe.get(L),ie=C.state.lights,ze=C.state.shadowsArray,je=ie.state.version,Ye=be.getParameters(L,ie.state,ze,Z,ue,C.state.lightProbeGridArray),st=be.getProgramCacheKey(Ye),pt=se.programs;se.environment=L.isMeshStandardMaterial||L.isMeshLambertMaterial||L.isMeshPhongMaterial?Z.environment:null,se.fog=Z.fog;let Pt=L.isMeshStandardMaterial||L.isMeshLambertMaterial&&!L.envMap||L.isMeshPhongMaterial&&!L.envMap;se.envMap=O.get(L.envMap||se.environment,Pt),se.envMapRotation=se.environment!==null&&L.envMap===null?Z.environmentRotation:L.envMapRotation,pt===void 0&&(L.addEventListener("dispose",Ve),pt=new Map,se.programs=pt,se.programVariants=new Map);let kt=pt.get(st);if(kt!==void 0){if(se.currentProgram===kt&&se.lightsStateVersion===je)return Oe(L,Ye),kt}else Ye.uniforms=be.getUniforms(L),R!==null&&L.isNodeMaterial&&R.build(L,ue,Ye),L.onBeforeCompile(Ye,S),kt=be.acquireProgram(Ye,st),pt.set(st,kt),se.uniforms=Ye.uniforms;let mt=se.uniforms;return(!L.isShaderMaterial&&!L.isRawShaderMaterial||L.clipping===!0)&&(mt.clippingPlanes=H.uniform),Oe(L,Ye),se.needsLights=jt(L),se.lightsStateVersion=je,se.needsLights&&(mt.ambientLightColor.value=ie.state.ambient,mt.lightProbe.value=ie.state.probe,mt.sunLights.value=ie.state.sun,mt.sunLightShadows.value=ie.state.sunShadow,mt.directionalLights.value=ie.state.directional,mt.directionalLightShadows.value=ie.state.directionalShadow,mt.spotLights.value=ie.state.spot,mt.spotLightShadows.value=ie.state.spotShadow,mt.rectAreaLights.value=ie.state.rectArea,mt.ltc_1.value=ie.state.rectAreaLTC1,mt.ltc_2.value=ie.state.rectAreaLTC2,mt.pointLights.value=ie.state.point,mt.pointLightShadows.value=ie.state.pointShadow,mt.hemisphereLights.value=ie.state.hemi,mt.sunShadowMatrix.value=ie.state.sunShadowMatrix,mt.sunShadowCascade.value=ie.state.sunShadowCascade,mt.directionalShadowMatrix.value=ie.state.directionalShadowMatrix,mt.spotLightMatrix.value=ie.state.spotLightMatrix,mt.spotLightMap.value=ie.state.spotLightMap,mt.pointShadowMatrix.value=ie.state.pointShadowMatrix),se.numLightProbeGrids=bt(C.state.lightProbeGridArray),se.currentProgram=kt,se.uniformsList=null,kt}function ne(L,Z,ue,se,ie){let ze=Qe.get(L),je=ze.currentProgram.id+","+se+","+ie,Ye=ze.programVariants.get(je);return Ye===void 0?(Ye=G(L,Z,ue),ze.programVariants.set(je,Ye)):(ze.currentProgram=Ye,ze.uniformsList=null,ze.outputColorSpace=se,ze.toneMapping=ie),Ye}function de(L){if(L.uniformsList===null){let Z=L.currentProgram.getUniforms();L.uniformsList=Ao.seqWithValue(Z.seq,L.uniforms)}return L.uniformsList}function Oe(L,Z){let ue=Qe.get(L);ue.outputColorSpace=Z.outputColorSpace,ue.batching=Z.batching,ue.batchingColor=Z.batchingColor,ue.instancing=Z.instancing,ue.instancingColor=Z.instancingColor,ue.instancingMorph=Z.instancingMorph,ue.skinning=Z.skinning,ue.morphTargets=Z.morphTargets,ue.morphNormals=Z.morphNormals,ue.morphColors=Z.morphColors,ue.morphTargetsCount=Z.morphTargetsCount,ue.numClippingPlanes=Z.numClippingPlanes,ue.numIntersection=Z.numClipIntersection,ue.vertexAlphas=Z.vertexAlphas,ue.vertexTangents=Z.vertexTangents,ue.toneMapping=Z.toneMapping}function Xe(L,Z,ue,se,ie){Z.isScene!==!0&&(Z=ot),$e.resetTextureUnits();let ze=Z.fog,je=se.isMeshStandardMaterial||se.isMeshLambertMaterial||se.isMeshPhongMaterial?Z.environment:null,Ye=ye===null?S.outputColorSpace:ye.isXRRenderTarget===!0?ye.texture.colorSpace:zt.workingColorSpace,st=se.isMeshStandardMaterial||se.isMeshLambertMaterial&&!se.envMap||se.isMeshPhongMaterial&&!se.envMap,pt=O.get(se.envMap||je,st),Pt=se.vertexColors===!0&&!!ue.attributes.color&&ue.attributes.color.itemSize===4,kt=!!ue.attributes.tangent&&(!!se.normalMap||se.anisotropy>0),mt=!!ue.morphAttributes.position,Kt=!!ue.morphAttributes.normal,_n=!!ue.morphAttributes.color,an=cs;se.toneMapped&&(ye===null||ye.isXRRenderTarget===!0)&&(an=S.toneMapping);let ln=ue.morphAttributes.position||ue.morphAttributes.normal||ue.morphAttributes.color,In=ln!==void 0?ln.length:0,ht=Qe.get(se),ti=C.state.lights;if(x===!0&&(Ae===!0||L!==fe)){let Rn=L===fe&&se.id===Q;H.setState(se,L,Rn)}let sn=!1,Ji=!1;se.version===ht.__version?ht.needsLights&&ht.lightsStateVersion!==ti.state.version||ie.isBatchedMesh&&ht.batching===!1||!ie.isBatchedMesh&&ht.batching===!0||ie.isBatchedMesh&&ht.batchingColor===!0&&ie._colorsTexture===null||ie.isBatchedMesh&&ht.batchingColor===!1&&ie._colorsTexture!==null||ie.isInstancedMesh&&ht.instancing===!1||!ie.isInstancedMesh&&ht.instancing===!0||ie.isSkinnedMesh&&ht.skinning===!1||!ie.isSkinnedMesh&&ht.skinning===!0||ie.isInstancedMesh&&ht.instancingColor===!0&&ie.instanceColor===null||ie.isInstancedMesh&&ht.instancingColor===!1&&ie.instanceColor!==null||ie.isInstancedMesh&&ht.instancingMorph===!0&&ie.morphTexture===null||ie.isInstancedMesh&&ht.instancingMorph===!1&&ie.morphTexture!==null||ht.envMap!==pt||se.fog===!0&&ht.fog!==ze||ht.numClippingPlanes!==void 0&&(ht.numClippingPlanes!==H.numPlanes||ht.numIntersection!==H.numIntersection)||ht.vertexAlphas!==Pt||ht.vertexTangents!==kt||ht.morphTargets!==mt||ht.morphNormals!==Kt||ht.morphColors!==_n||ht.morphTargetsCount!==In||ht.numLightProbeGrids!==bt(C.state.lightProbeGridArray)?sn=!0:(ht.outputColorSpace!==Ye||ht.toneMapping!==an)&&(Ji=!0):(sn=!0,ht.__version=se.version);let zn=ht.currentProgram;(sn===!0||Ji===!0)&&(zn=Ji===!0?ne(se,Z,ie,Ye,an):G(se,Z,ie),R&&se.isNodeMaterial&&R.onUpdateProgram(se,zn,ht));let ys=!1,bi=!1,Oi=!1,Qt=zn.getUniforms(),Gn=ht.uniforms;if(Te.useProgram(zn.program)&&(ys=!0,bi=!0,Oi=!0),se.id!==Q&&(Q=se.id,bi=!0),ys||fe!==L){Te.buffers.depth.getReversed()&&L.reversedDepth!==!0&&(L._reversedDepth=!0,L.updateProjectionMatrix()),Qt.setValue(W,"projectionMatrix",L.projectionMatrix),Qt.setValue(W,"viewMatrix",L.matrixWorldInverse);let Vn=Qt.map.cameraPosition;Vn!==void 0&&Vn.setValue(W,ve.setFromMatrixPosition(L.matrixWorld)),St.logarithmicDepthBuffer&&Qt.setValue(W,"logDepthBufFC",2/(Math.log(L.far+1)/Math.LN2)),(se.isMeshPhongMaterial||se.isMeshToonMaterial||se.isMeshLambertMaterial||se.isMeshBasicMaterial||se.isMeshStandardMaterial||se.isShaderMaterial)&&Qt.setValue(W,"isOrthographic",L.isOrthographicCamera===!0),fe!==L&&(fe=L,bi=!0,Oi=!0)}if(ht.needsLights&&(ti.state.sunShadowMap.length>0&&Qt.setValue(W,"sunShadowMap",ti.state.sunShadowMap,$e),ti.state.directionalShadowMap.length>0&&Qt.setValue(W,"directionalShadowMap",ti.state.directionalShadowMap,$e),ti.state.spotShadowMap.length>0&&Qt.setValue(W,"spotShadowMap",ti.state.spotShadowMap,$e),ti.state.pointShadowMap.length>0&&Qt.setValue(W,"pointShadowMap",ti.state.pointShadowMap,$e)),ie.isSkinnedMesh){Qt.setOptional(W,ie,"bindMatrix"),Qt.setOptional(W,ie,"bindMatrixInverse");let Rn=ie.skeleton;Rn&&(Rn.boneTexture===null&&Rn.computeBoneTexture(),Qt.setValue(W,"boneTexture",Rn.boneTexture,$e))}ie.isBatchedMesh&&(Qt.setOptional(W,ie,"batchingTexture"),Qt.setValue(W,"batchingTexture",ie._matricesTexture,$e),Qt.setOptional(W,ie,"batchingIdTexture"),Qt.setValue(W,"batchingIdTexture",ie._indirectTexture,$e),Qt.setOptional(W,ie,"batchingColorTexture"),ie._colorsTexture!==null&&Qt.setValue(W,"batchingColorTexture",ie._colorsTexture,$e));let yi=ue.morphAttributes;if((yi.position!==void 0||yi.normal!==void 0||yi.color!==void 0)&&X.update(ie,ue,zn),(bi||ht.receiveShadow!==ie.receiveShadow)&&(ht.receiveShadow=ie.receiveShadow,Qt.setValue(W,"receiveShadow",ie.receiveShadow)),(se.isMeshStandardMaterial||se.isMeshLambertMaterial||se.isMeshPhongMaterial)&&se.envMap===null&&Z.environment!==null&&(Gn.envMapIntensity.value=Z.environmentIntensity),Gn.dfgLUT!==void 0&&(Gn.dfgLUT.value=$1()),bi){if(Qt.setValue(W,"toneMappingExposure",S.toneMappingExposure),ht.needsLights&&vt(Gn,Oi),ze&&se.fog===!0&&Fe.refreshFogUniforms(Gn,ze),Fe.refreshMaterialUniforms(Gn,se,Ce,Ne,C.state.transmissionRenderTarget[L.id]),ht.needsLights&&ht.numLightProbeGrids>0){let Rn=M,Vn=0;for(let Ei of C.state.lightProbeGridArray)Ei.texture!==null&&(Rn.textures[Vn]=Ei.texture,Rn.min[Vn]=Ei.boundingBox.min,Rn.max[Vn]=Ei.boundingBox.max,Rn.resolution[Vn]=Ei.resolution,Vn++);for(let Ei in Rn)Rn[Ei].length=Vn;Gn.probesSH.value=Rn.textures,Gn.probesMin.value=Rn.min,Gn.probesMax.value=Rn.max,Gn.probesResolution.value=Rn.resolution}Ao.upload(W,de(ht),Gn,$e)}if(se.isShaderMaterial&&se.uniformsNeedUpdate===!0&&(Ao.upload(W,de(ht),Gn,$e),se.uniformsNeedUpdate=!1),se.isSpriteMaterial&&Qt.setValue(W,"center",ie.center),Qt.setValue(W,"modelViewMatrix",ie.modelViewMatrix),Qt.setValue(W,"normalMatrix",ie.normalMatrix),Qt.setValue(W,"modelMatrix",ie.matrixWorld),se.uniformsGroups!==void 0){let Rn=se.uniformsGroups;for(let Vn=0,Ei=Rn.length;Vn<Ei;Vn++){let Go=Rn[Vn];E.update(Go,zn),E.bind(Go,zn)}}return zn}function vt(L,Z){L.ambientLightColor.needsUpdate=Z,L.lightProbe.needsUpdate=Z,L.sunLights.needsUpdate=Z,L.sunLightShadows.needsUpdate=Z,L.directionalLights.needsUpdate=Z,L.directionalLightShadows.needsUpdate=Z,L.pointLights.needsUpdate=Z,L.pointLightShadows.needsUpdate=Z,L.spotLights.needsUpdate=Z,L.spotLightShadows.needsUpdate=Z,L.rectAreaLights.needsUpdate=Z,L.hemisphereLights.needsUpdate=Z}function jt(L){return L.isMeshLambertMaterial||L.isMeshToonMaterial||L.isMeshPhongMaterial||L.isMeshStandardMaterial||L.isShadowMaterial||L.isShaderMaterial&&L.lights===!0}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return Y},this.getRenderTarget=function(){return ye},this.setRenderTargetTextures=function(L,Z,ue){let se=Qe.get(L);se.__autoAllocateDepthBuffer=L.resolveDepthBuffer===!1,se.__autoAllocateDepthBuffer===!1&&(se.__useRenderToTexture=!1),Qe.get(L.texture).__webglTexture=Z,Qe.get(L.depthTexture).__webglTexture=se.__autoAllocateDepthBuffer?void 0:ue,se.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(L,Z){let ue=Qe.get(L);ue.__webglFramebuffer=Z,ue.__useDefaultFramebuffer=Z===void 0},this.setRenderTarget=function(L,Z=0,ue=0){ye=L,j=Z,Y=ue;let se=null,ie=!1,ze=!1;if(L){let Ye=Qe.get(L);if(Ye.__useDefaultFramebuffer!==void 0){Te.bindFramebuffer(W.FRAMEBUFFER,Ye.__webglFramebuffer),he.copy(L.viewport),Me.copy(L.scissor),Le=L.scissorTest,Te.viewport(he),Te.scissor(Me),Te.setScissorTest(Le),Q=-1;return}else if(Ye.__webglFramebuffer===void 0)$e.setupRenderTarget(L);else if(Ye.__hasExternalTextures)$e.rebindTextures(L,Qe.get(L.texture).__webglTexture,Qe.get(L.depthTexture).__webglTexture);else if(L.depthBuffer){let Pt=L.depthTexture;if(Ye.__boundDepthTexture!==Pt){if(Pt!==null&&Qe.has(Pt)&&(L.width!==Pt.image.width||L.height!==Pt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");$e.setupDepthRenderbuffer(L)}}let st=L.texture;(st.isData3DTexture||st.isDataArrayTexture||st.isCompressedArrayTexture)&&(ze=!0);let pt=Qe.get(L).__webglFramebuffer;L.isWebGLCubeRenderTarget?(Array.isArray(pt[Z])?se=pt[Z][ue]:se=pt[Z],ie=!0):L.samples>0&&$e.useMultisampledRTT(L)===!1?se=Qe.get(L).__webglMultisampledFramebuffer:Array.isArray(pt)?se=pt[ue]:se=pt,he.copy(L.viewport),Me.copy(L.scissor),Le=L.scissorTest}else he.copy(Ze).multiplyScalar(Ce).floor(),Me.copy(ft).multiplyScalar(Ce).floor(),Le=et;if(ue!==0&&(se=z),Te.bindFramebuffer(W.FRAMEBUFFER,se)&&Te.drawBuffers(L,se),Te.viewport(he),Te.scissor(Me),Te.setScissorTest(Le),ie){let Ye=Qe.get(L.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_CUBE_MAP_POSITIVE_X+Z,Ye.__webglTexture,ue)}else if(ze){let Ye=Z;for(let st=0;st<L.textures.length;st++){let pt=Qe.get(L.textures[st]);W.framebufferTextureLayer(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0+st,pt.__webglTexture,ue,Ye)}}else if(L!==null&&ue!==0){let Ye=Qe.get(L.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,Ye.__webglTexture,ue)}Q=-1};function vn(L){let Z=Qe.get(L);return(Z.__readFormat!==L.format||Z.__readType!==L.type)&&(Z.__readFormat=L.format,Z.__readType=L.type,Z.__formatReadable=St.textureFormatReadable(L.format),Z.__typeReadable=St.textureTypeReadable(L.type)),Z}this.readRenderTargetPixels=function(L,Z,ue,se,ie,ze,je,Ye=0){if(!(L&&L.isWebGLRenderTarget)){It("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let st=Qe.get(L).__webglFramebuffer;if(L.isWebGLCubeRenderTarget&&je!==void 0&&(st=st[je],Array.isArray(st)&&(st=st[0])),st){Te.bindFramebuffer(W.FRAMEBUFFER,st);try{let pt=L.textures[Ye],Pt=pt.format,kt=pt.type;L.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+Ye);let mt=vn(pt);if(mt.__formatReadable===!1){It("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(mt.__typeReadable===!1){It("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}Z>=0&&Z<=L.width-se&&ue>=0&&ue<=L.height-ie&&W.readPixels(Z,ue,se,ie,ce.convert(Pt),ce.convert(kt),ze)}finally{let pt=ye!==null?Qe.get(ye).__webglFramebuffer:null;Te.bindFramebuffer(W.FRAMEBUFFER,pt)}}},this.readRenderTargetPixelsAsync=async function(L,Z,ue,se,ie,ze,je,Ye=0){if(!(L&&L.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let st=Qe.get(L).__webglFramebuffer;if(L.isWebGLCubeRenderTarget&&je!==void 0&&(st=st[je],Array.isArray(st)&&(st=st[0])),st)if(Z>=0&&Z<=L.width-se&&ue>=0&&ue<=L.height-ie){Te.bindFramebuffer(W.FRAMEBUFFER,st);let pt=L.textures[Ye],Pt=pt.format,kt=pt.type;L.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+Ye);let mt=vn(pt);if(mt.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(mt.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Kt=W.createBuffer();W.bindBuffer(W.PIXEL_PACK_BUFFER,Kt),W.bufferData(W.PIXEL_PACK_BUFFER,ze.byteLength,W.STREAM_READ),W.readPixels(Z,ue,se,ie,ce.convert(Pt),ce.convert(kt),0),W.bindBuffer(W.PIXEL_PACK_BUFFER,null);let _n=ye!==null?Qe.get(ye).__webglFramebuffer:null;Te.bindFramebuffer(W.FRAMEBUFFER,_n);let an=W.fenceSync(W.SYNC_GPU_COMMANDS_COMPLETE,0);return W.flush(),await em(W,an,4),W.bindBuffer(W.PIXEL_PACK_BUFFER,Kt),W.getBufferSubData(W.PIXEL_PACK_BUFFER,0,ze),W.bindBuffer(W.PIXEL_PACK_BUFFER,null),W.deleteBuffer(Kt),W.deleteSync(an),ze}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(L,Z=null,ue=0){let se=Math.pow(2,-ue),ie=Math.floor(L.image.width*se),ze=Math.floor(L.image.height*se),je=Z!==null?Z.x:0,Ye=Z!==null?Z.y:0;$e.setTexture2D(L,0),W.copyTexSubImage2D(W.TEXTURE_2D,ue,0,0,je,Ye,ie,ze),Te.unbindTexture()},this.copyTextureToTexture=function(L,Z,ue=null,se=null,ie=0,ze=0){let je,Ye,st,pt,Pt,kt,mt,Kt,_n,an=L.isCompressedTexture?L.mipmaps[ze]:L.image;if(ue!==null)je=ue.max.x-ue.min.x,Ye=ue.max.y-ue.min.y,st=ue.isBox3?ue.max.z-ue.min.z:1,pt=ue.min.x,Pt=ue.min.y,kt=ue.isBox3?ue.min.z:0;else{let Qt=Math.pow(2,-ie);je=Math.floor(an.width*Qt),Ye=Math.floor(an.height*Qt),L.isDataArrayTexture?st=an.depth:L.isData3DTexture?st=Math.floor(an.depth*Qt):st=1,pt=0,Pt=0,kt=0}se!==null?(mt=se.x,Kt=se.y,_n=se.z):(mt=0,Kt=0,_n=0);let ln=ce.convert(Z.format),In=ce.convert(Z.type),ht;Z.isData3DTexture?($e.setTexture3D(Z,0),ht=W.TEXTURE_3D):Z.isDataArrayTexture||Z.isCompressedArrayTexture?($e.setTexture2DArray(Z,0),ht=W.TEXTURE_2D_ARRAY):($e.setTexture2D(Z,0),ht=W.TEXTURE_2D),Te.activeTexture(W.TEXTURE0),Te.pixelStorei(W.UNPACK_FLIP_Y_WEBGL,Z.flipY),Te.pixelStorei(W.UNPACK_PREMULTIPLY_ALPHA_WEBGL,Z.premultiplyAlpha),Te.pixelStorei(W.UNPACK_ALIGNMENT,Z.unpackAlignment);let ti=Te.getParameter(W.UNPACK_ROW_LENGTH),sn=Te.getParameter(W.UNPACK_IMAGE_HEIGHT),Ji=Te.getParameter(W.UNPACK_SKIP_PIXELS),zn=Te.getParameter(W.UNPACK_SKIP_ROWS),ys=Te.getParameter(W.UNPACK_SKIP_IMAGES);Te.pixelStorei(W.UNPACK_ROW_LENGTH,an.width),Te.pixelStorei(W.UNPACK_IMAGE_HEIGHT,an.height),Te.pixelStorei(W.UNPACK_SKIP_PIXELS,pt),Te.pixelStorei(W.UNPACK_SKIP_ROWS,Pt),Te.pixelStorei(W.UNPACK_SKIP_IMAGES,kt);let bi=L.isDataArrayTexture||L.isData3DTexture,Oi=Z.isDataArrayTexture||Z.isData3DTexture;if(L.isDepthTexture){let Qt=Qe.get(L),Gn=Qe.get(Z),yi=Qe.get(Qt.__renderTarget),Rn=Qe.get(Gn.__renderTarget);Te.bindFramebuffer(W.READ_FRAMEBUFFER,yi.__webglFramebuffer),Te.bindFramebuffer(W.DRAW_FRAMEBUFFER,Rn.__webglFramebuffer);for(let Vn=0;Vn<st;Vn++)bi&&(W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Qe.get(L).__webglTexture,ie,kt+Vn),W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Qe.get(Z).__webglTexture,ze,_n+Vn)),W.blitFramebuffer(pt,Pt,pt+je,Pt+Ye,mt,Kt,mt+je,Kt+Ye,W.DEPTH_BUFFER_BIT,W.NEAREST);Te.bindFramebuffer(W.READ_FRAMEBUFFER,null),Te.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else if(ie!==0||L.isRenderTargetTexture||Qe.has(L)){let Qt=Qe.get(L),Gn=Qe.get(Z);Te.bindFramebuffer(W.READ_FRAMEBUFFER,N),Te.bindFramebuffer(W.DRAW_FRAMEBUFFER,V);for(let yi=0;yi<st;yi++)bi?W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Qt.__webglTexture,ie,kt+yi):W.framebufferTexture2D(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,Qt.__webglTexture,ie),Oi?W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Gn.__webglTexture,ze,_n+yi):W.framebufferTexture2D(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,Gn.__webglTexture,ze),ie!==0?W.blitFramebuffer(pt,Pt,pt+je,Pt+Ye,mt,Kt,mt+je,Kt+Ye,W.COLOR_BUFFER_BIT,W.NEAREST):Oi?W.copyTexSubImage3D(ht,ze,mt,Kt,_n+yi,pt,Pt,je,Ye):W.copyTexSubImage2D(ht,ze,mt,Kt,pt,Pt,je,Ye);Te.bindFramebuffer(W.READ_FRAMEBUFFER,null),Te.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else Oi?L.isDataTexture||L.isData3DTexture?W.texSubImage3D(ht,ze,mt,Kt,_n,je,Ye,st,ln,In,an.data):Z.isCompressedArrayTexture?W.compressedTexSubImage3D(ht,ze,mt,Kt,_n,je,Ye,st,ln,an.data):W.texSubImage3D(ht,ze,mt,Kt,_n,je,Ye,st,ln,In,an):L.isDataTexture?W.texSubImage2D(W.TEXTURE_2D,ze,mt,Kt,je,Ye,ln,In,an.data):L.isCompressedTexture?W.compressedTexSubImage2D(W.TEXTURE_2D,ze,mt,Kt,an.width,an.height,ln,an.data):W.texSubImage2D(W.TEXTURE_2D,ze,mt,Kt,je,Ye,ln,In,an);Te.pixelStorei(W.UNPACK_ROW_LENGTH,ti),Te.pixelStorei(W.UNPACK_IMAGE_HEIGHT,sn),Te.pixelStorei(W.UNPACK_SKIP_PIXELS,Ji),Te.pixelStorei(W.UNPACK_SKIP_ROWS,zn),Te.pixelStorei(W.UNPACK_SKIP_IMAGES,ys),ze===0&&Z.generateMipmaps===!0&&Z.mipmapsAutoUpdate===!0&&W.generateMipmap(ht),Te.unbindTexture()},this.initRenderTarget=function(L){Qe.get(L).__webglFramebuffer===void 0&&$e.setupRenderTarget(L)},this.initTexture=function(L){L.isCubeTexture?$e.setTextureCube(L,0):L.isData3DTexture?$e.setTexture3D(L,0):L.isDataArrayTexture||L.isCompressedArrayTexture?$e.setTexture2DArray(L,0):$e.setTexture2D(L,0),Te.unbindTexture()},this.resetState=function(){j=0,Y=0,ye=null,Te.reset(),oe.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ai}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=zt._getDrawingBufferColorSpace(e),t.unpackColorSpace=zt._getUnpackColorSpace()}}});var R0={};U0(R0,{RsRender:()=>xf});var T0,xs,Ho,AM,RM,w0,Ur,zh,ml,Hh,CM,A0,Gh,xf,C0=Jh(()=>{Cn();T0=10,xs=32,Ho=12,AM=64,RM=16,w0=/water|ocean|sea\b|sky/i,Ur=new ut,zh=new ut,ml=new rt,Hh=new F,CM=new F,A0=new ut,Gh=new ut,xf=class i{static async start(e,t){if(t.gpuState!=="ready"||!t.mod||!t.mod.N0Frame)throw new Error(t.gpuError||"WebGPU module not ready");let n=e.renderer.domElement,s=document.createElement("canvas");s.id="rsframe",s.setAttribute("aria-label","Rust WebGPU renderer"),Object.assign(s.style,{position:"fixed",inset:"0",width:"100%",height:"100%",zIndex:getComputedStyle(n).zIndex||"0",pointerEvents:"none"}),n.after(s);let r=new i(e,s);return r.size(),r.f=await t.mod.N0Frame.create(s),r.size(!0),r.install(),r}constructor(e,t){this.a=e,this.c=t,this.f=null,this.geo=new Map,this.inst=new Float32Array(xs*4096),this.draw=new Uint32Array(4*1024),this.lights=new Float32Array(Ho*256),this.p=new Float32Array(AM),this.layers=new Map,this.nextLayer=0,this.atlasMax=0,this.maps=0,this.pal=new Float32Array(16*256),this.palN=0,this.skinned=0,this.dlayers=new Map,this.nextData=0,this.dataMax=0,this.matQ=i.matLevel(),this.statsBuf=new Float64Array(8),this.error=null,this.lastFrame=-1,this.skipped=0,this.drawn=0}static matLevel(){let e=new URLSearchParams(location.search),t=e.get("rsmat");if(e.get("rstex")==="0")return 0;if(t!=null&&t!=="")return Math.max(0,Math.min(3,+t|0));let n=document.documentElement.dataset.quality||"high";return n==="low"?1:n==="med"||n==="medium"?2:3}size(e){let t=Math.min(devicePixelRatio||1,this.a.pr||1.5),n=Math.max(2,Math.round(innerWidth*t)),s=Math.max(2,Math.round(innerHeight*t));(this.c.width!==n||this.c.height!==s||e)&&(this.c.width=n,this.c.height=s,this.f&&this.f.resize(n,s))}install(){let e=this.a.renderer;this.orig=e.render.bind(e),this.a.renderer.domElement.style.opacity="0",e.render=(t,n)=>{if(!n||!(n.isPerspectiveCamera||n.isOrthographicCamera)||!t||t.children.length<2)return;let s=this.a.frameId??Math.floor(performance.now()*1e3);if(s!==this.lastFrame){this.lastFrame=s;try{this.render(t,n)}catch(r){this.error=String(r?.message||r),console.error("rs render:",this.error),this.stop()}}}}stop(){this.orig&&(this.a.renderer.render=this.orig,this.a.renderer.domElement.style.opacity=""),this.c.remove();try{this.f&&this.f.free()}catch{}this.f=null}farGeometry(e){let t=e.userData.hole,n=[t.x,t.y,t.z,t.w].map(f=>Math.round(f/200)).join(","),s=e.geometry,r=e.userData._rsFar;if(r&&r.key===n&&r.src===s)return r.g;let o=s.attributes.position,a=s.index.array,l=e.matrixWorld.elements,c=[],h=f=>l[0]*o.getX(f)+l[4]*o.getY(f)+l[8]*o.getZ(f)+l[12],u=f=>l[2]*o.getX(f)+l[6]*o.getY(f)+l[10]*o.getZ(f)+l[14];for(let f=0;f<a.length;f+=3){let g=a[f],b=a[f+1],m=a[f+2],p=(h(g)+h(b)+h(m))/3,y=(u(g)+u(b)+u(m))/3;p>t.x&&y>t.y&&p<t.z&&y<t.w||c.push(g,b,m)}if(r&&r.g){let f=this.geo.get(r.g);f&&(this.f.mesh_free(f.id),this.geo.delete(r.g)),r.g.dispose()}let d=new en;for(let f in s.attributes)d.setAttribute(f,s.attributes[f]);return d.setIndex(c),e.userData._rsFar={key:n,src:s,g:d},d}mesh(e,t){let n=e.attributes.position;if(!n)return-1;let s=(t?t.uHeight.value.version*1e12:0)+n.version+(e.attributes.normal?e.attributes.normal.version:0)*1e6+(e.index?e.index.version*1e9:0),r=this.geo.get(e);if(r&&r.ver===s)return r.id;e.attributes.normal||e.computeVertexNormals();let o=n.count,a=e.attributes.normal,l=e.attributes.color,c=e.attributes.aBase,h=new Float32Array(o*T0),u=t&&t.uHeight.value.image.data,d=t&&t.uN.value,f=t&&t.uS.value,g=d+1,b=(y,_)=>u[Math.min(d,Math.max(0,_))*g+Math.min(d,Math.max(0,y))];for(let y=0;y<o;y++){let _=y*T0;if(h[_]=n.getX(y),h[_+1]=n.getY(y),h[_+2]=n.getZ(y),h[_+3]=a.getX(y),h[_+4]=a.getY(y),h[_+5]=a.getZ(y),u){let M=Math.floor((h[_]/f+.5)*d+.5),A=Math.floor((h[_+2]/f+.5)*d+.5),C=f/d;h[_+1]=b(M,A);let v=b(M-1,A)-b(M+1,A),T=b(M,A-1)-b(M,A+1),U=2*C,S=Math.hypot(v,U,T);h[_+3]=v/S,h[_+4]=U/S,h[_+5]=T/S}l?(h[_+6]=l.getX(y),h[_+7]=l.getY(y),h[_+8]=l.getZ(y),h[_+9]=c?c.getX(y):l.itemSize>3?l.getW(y):1):h[_+6]=h[_+7]=h[_+8]=h[_+9]=1}if(r&&r.n===o&&r.idxVer===(e.index?e.index.version:0))return this.f.mesh_update(r.id,h),r.ver=s,r.id;r&&this.f.mesh_free(r.id);let m;if(e.index)m=e.index.array instanceof Uint32Array?e.index.array:Uint32Array.from(e.index.array);else{m=new Uint32Array(o-o%3);for(let y=0;y<m.length;y++)m[y]=y}e.drawRange&&e.drawRange.count!==1/0&&e.index&&(m=m.subarray(e.drawRange.start,e.drawRange.start+e.drawRange.count));let p=this.f.mesh_add(h,m);return this.geo.set(e,{id:p,ver:s,n:o,idxVer:e.index?e.index.version:0,uvOK:!1}),p}material(e,t){if(Array.isArray(e)&&(e=e[0]),!e||e.visible===!1||e.side===Nn||e.transparent&&(e.blending===qn||e.opacity<.02)||e.isShaderMaterial||e.isRawShaderMaterial||w0.test(t.name||"")||w0.test(e.name||""))return null;let n=this._mo||(this._mo=new Float32Array(RM)),s=this.matQ,r=e.color||ml.setRGB(.6,.6,.58);n[0]=r.r,n[1]=r.g,n[2]=r.b,n[3]=e.transparent?e.opacity:1,n[4]=e.roughness??.7,n[5]=e.metalness??0;let o=e.emissive?(e.emissive.r+e.emissive.g+e.emissive.b)/3*(e.emissiveIntensity??1):0;n[6]=e.isMeshBasicMaterial?1.2:o*3,n[7]=0,n[8]=0,n[9]=1,n[10]=0,n[11]=0,n[12]=n[13]=n[14]=n[15]=-1,n.tex=null,s>=2&&e.userData&&e.userData.u&&/windows/.test(e.customProgramCacheKey?e.customProgramCacheKey():"")&&(n[7]=2);let a=e.userData&&e.userData.fl,l=e.map&&e.map.image?e.map:null;if(l&&s>=1)if(a&&(n[8]=a.tile,n[9]=e.userData.real&&l.userData.aspect||1),a&&e.userData.real)if(s>=3&&a.bump){let c=this.layer(l,!0);c>=0&&(n[10]=a.bump,n[11]=c)}else n[8]=0;else{let c=this.layer(l);c>=0?(n[7]=4+c,n.tex=l):n[8]=0}if(s>=2){let c=e.normalMap&&e.normalMap.image?e.normalMap:null;if(c){let d=this.layer(c,!0);d>=0&&(n[12]=d,!n.tex&&!n[8]&&(n.tex=c))}let h=e.metalnessMap&&e.metalnessMap.image?e.metalnessMap:e.roughnessMap&&e.roughnessMap.image?e.roughnessMap:null;if(h&&(!e.roughnessMap||!e.metalnessMap||e.roughnessMap===e.metalnessMap)){let d=this.layer(h,!0);d>=0&&(n[13]=d,!n.tex&&!n[8]&&(n.tex=h))}let u=e.emissiveMap&&e.emissiveMap.image?e.emissiveMap:null;if(u){let d=this.layer(u);d>=0&&(n[14]=d,!n.tex&&!n[8]&&(n.tex=u),n[6]<=0&&(n[6]=3))}}return e.clearcoat>0&&(n[4]=Math.min(n[4],.25)),n}layer(e,t){let n=e&&e.image,s=t?this.f.tex_set_data:this.f.tex_set;if(!n||!(n.width>0)||!s)return-1;let r=t?this.dlayers:this.layers,o=r.get(e);if(!o){let a=t?this.dataMax||=this.f.constructor.data_layers?this.f.constructor.data_layers():12:this.atlasMax||=this.f.constructor.atlas_layers?this.f.constructor.atlas_layers():16;if((t?this.nextData:this.nextLayer)>=a)return-1;o={layer:t?this.nextData++:this.nextLayer++,ver:-1},r.set(e,o),this.maps=this.layers.size+this.dlayers.size}if(o.ver!==e.version||e.isVideoTexture)try{let a=this._tc||(this._tc=document.createElement("canvas"));a.width=a.height=512;let l=this._tg||(this._tg=a.getContext("2d",{willReadFrequently:!0}));l.clearRect(0,0,512,512),l.drawImage(n,0,0,512,512);let c=new Uint8Array(l.getImageData(0,0,512,512).data.buffer);t?this.f.tex_set_data(o.layer,c):this.f.tex_set(o.layer,c),o.ver=e.version}catch{return o.ver=e.version,-1}return o.layer}uvs(e,t,n){let s=n.flipY!==!1,r=n.repeat,o=n.offset,a=(s?"f":"n")+(r?r.x+","+r.y:"")+(o?":"+o.x+","+o.y:""),l=this.geo.get(e);if(!l||l.uvOK&&l.uvKey===a||!this.f.mesh_set_uv)return;let c=e.attributes.uv;if(!c)return;let h=c.count,u=new Float32Array(h*2),d=r?r.x:1,f=r?r.y:1,g=o?o.x:0,b=o?o.y:0;for(let m=0;m<h;m++){let p=c.getX(m)*d+g,y=c.getY(m)*f+b;u[m*2]=p,u[m*2+1]=s?1-y:y}try{this.f.mesh_set_uv(t,u),l.uvOK=!0,l.uvKey=a}catch{l.uvOK=!0}}lampLights(e,t,n,s){let r=e.userData.lamp;for(let o=0;o<e.count;o++){e.getMatrixAt(o,zh),Ur.multiplyMatrices(e.matrixWorld,zh);let a=Ur.elements[12],l=Ur.elements[13]+r,c=Ur.elements[14],h=(a-t.x)**2+(c-t.z)**2;h<22500&&s.push({x:a,y:l,z:c,d:h})}}skinData(e,t){let n=this.geo.get(e);if(!n||n.skinOK||!this.f.mesh_set_skin)return;n.skinOK=!0;let s=e.attributes.skinIndex,r=e.attributes.skinWeight;if(!s||!r)return;let o=s.count,a=new Float32Array(o*8);for(let l=0;l<o;l++)a[l*8]=s.getX(l),a[l*8+1]=s.getY(l),a[l*8+2]=s.getZ(l),a[l*8+3]=s.getW(l),a[l*8+4]=r.getX(l),a[l*8+5]=r.getY(l),a[l*8+6]=r.getZ(l),a[l*8+7]=r.getW(l);try{this.f.mesh_set_skin(t,a)}catch{}}palette(e){let t=e.skeleton;if(!t||!t.bones.length||!this.f.set_palette)return-1;let n=t.bones.length;if(this.palN+n>8192)return-1;this.pal=this.grow("pal",(this.palN+n)*16,16);for(let r=0;r<n;r++)Gh.multiplyMatrices(t.bones[r].matrixWorld,t.boneInverses[r]),Gh.premultiply(e.bindMatrixInverse),Gh.multiply(e.bindMatrix),this.pal.set(Gh.elements,(this.palN+r)*16);let s=this.palN;return this.palN+=n,this.skinned++,s}grow(e,t,n){let s=this[e];if(s.length>=t)return s;let r=new s.constructor(Math.max(t,s.length*2)+n*64);return r.set(s),this[e]=r}render(e,t){this.size(),e.updateMatrixWorld(),t.parent===null&&t.updateMatrixWorld(),this.palN=0,this.skinned=0;let n=this.a.env?this.a.env.day:1,s=Math.max(0,Math.min(1,(.4-n)/.25)),r=[],o=new Map,a=0,l=0,c=null,h=-1,u=t.getWorldPosition(CM),d=[],f=(S,P,R,z,N,V,j)=>{let Y=R[3]<1,ye=Y?-S-1:S,Q=o.get(ye);Q||o.set(ye,Q={at:[],shadow:0,gl:Y,id:S,dist:0}),Q.shadow|=j&&!Y?1:0,Y&&(Q.dist+=(P.elements[12]-u.x)**2+(P.elements[13]-u.y)**2+(P.elements[14]-u.z)**2);let fe=this.grow("inst",(a+1)*xs,xs),he=a*xs;fe.set(P.elements,he),fe[he+16]=z,fe[he+17]=N,fe[he+18]=V,fe[he+19]=R[3],fe[he+20]=R[4],fe[he+21]=R[5],fe[he+22]=R[6],fe[he+23]=R[7];for(let Me=0;Me<8;Me++)fe[he+24+Me]=R[8+Me];Q.at.push(a),a++};e.traverseVisible(S=>{if(S.isDirectionalLight){S.intensity>h&&(h=S.intensity,c=S);return}if((S.isPointLight||S.isSpotLight)&&S.intensity>0){d.push(S);return}if(S.isInstancedMesh&&S.userData.lamp&&s>.02&&this.lampLights(S,u,s,r),!S.isMesh||S.isSprite||this.a.grass&&S===this.a.grass.mesh)return;let P=this.material(S.material,S);if(!P)return;let R=S.userData.hole?this.farGeometry(S):null,z=this.a.terrain,N=z&&S===z.mesh&&z.uniforms;N&&(P[7]=1);let V=this.mesh(R||S.geometry,N?z.uniforms:null);if(V<0)return;P.tex&&this.uvs(S.geometry,V,P.tex),S.isSkinnedMesh&&(this.skinData(S.geometry,V),P[15]=this.palette(S));let j=S.castShadow!==!1;if(S.isInstancedMesh){let Y=S.instanceColor;for(let ye=0;ye<S.count;ye++)S.getMatrixAt(ye,zh),Ur.multiplyMatrices(S.matrixWorld,zh),Y?(S.getColorAt(ye,ml),f(V,Ur,P,ml.r*P[0],ml.g*P[1],ml.b*P[2],j)):f(V,Ur,P,P[0],P[1],P[2],j)}else f(V,S.matrixWorld,P,P[0],P[1],P[2],j)});let g=this.inst.slice(0,a*xs),b=0,m=0,p=[...o.values()].sort((S,P)=>S.gl-P.gl||(S.gl?P.dist/P.at.length-S.dist/S.at.length:0));for(let S of p){let P=this.grow("draw",(m+1)*4,4);P[m*4]=S.id,P[m*4+1]=b,P[m*4+2]=S.at.length,P[m*4+3]=S.shadow|(S.gl?2:0),m++;for(let R of S.at)this.inst.set(g.subarray(R*xs,R*xs+xs),b++*xs)}d.sort((S,P)=>S.getWorldPosition(Hh).distanceToSquared(u)-P.getWorldPosition(Hh).distanceToSquared(u));let y=Math.min(d.length,256);for(let S of d.slice(0,y)){let P=this.lights,R=l*Ho,z=S.getWorldPosition(Hh),N=S.intensity*(S.isSpotLight,1);if(P[R]=z.x,P[R+1]=z.y,P[R+2]=z.z,P[R+3]=S.distance>0?S.distance:40,P[R+4]=S.color.r*N,P[R+5]=S.color.g*N,P[R+6]=S.color.b*N,P[R+7]=S.isSpotLight?1:0,S.isSpotLight){let V=S.target.getWorldPosition(new F).sub(z).normalize();P[R+8]=V.x,P[R+9]=V.y,P[R+10]=V.z,P[R+11]=Math.cos(S.angle)}else P[R+8]=0,P[R+9]=-1,P[R+10]=0,P[R+11]=-1;l++}if(this.extra&&this.extra.length)for(let S of this.extra)r.push({x:S[0],y:S[1],z:S[2],d:(S[0]-u.x)**2+(S[2]-u.z)**2,e:S});if(r.length){r.sort((P,R)=>P.d-R.d);let S=this.grow("lights",(l+Math.min(r.length,1024-l))*Ho,Ho);for(let P=0;P<r.length&&l<1024;P++,l++){let R=r[P],z=l*Ho;S[z]=R.x,S[z+1]=R.y,S[z+2]=R.z,R.e?(S[z+3]=R.e[3],S[z+4]=R.e[4],S[z+5]=R.e[5],S[z+6]=R.e[6]):(S[z+3]=24,S[z+4]=22*s,S[z+5]=14*s,S[z+6]=6.5*s),S[z+7]=0,S[z+8]=0,S[z+9]=-1,S[z+10]=0,S[z+11]=-1}}this.palN&&this.f.set_palette(this.pal.subarray(0,this.palN*16)),this.f.set_frame(this.inst.subarray(0,a*xs),this.draw.subarray(0,m*4),this.lights.subarray(0,l*Ho));let _=this.p;_.set(t.matrixWorldInverse.elements,0),_.set(t.projectionMatrix.elements,16),A0.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse).invert(),_.set(A0.elements,32),_[48]=u.x,_[49]=u.y,_[50]=u.z,_[51]=performance.now()/1e3;let M=Hh.set(.4,.8,.3);c&&(c.getWorldPosition(M),M.sub(c.target.getWorldPosition(new F)));let A=this.a.env&&this.a.env.p;if(A&&A.time!=null&&!c){let S=(A.time-6)/12*Math.PI;M.set(Math.cos(S),Math.sin(S),.3)}let C=this.a.env&&this.a.env.shared&&this.a.env.shared.uSun;C&&M.copy(C.value),M.normalize(),_[52]=M.x,_[53]=M.y,_[54]=M.z,_[55]=t.near||.1;let v=this.a.weather||{};_[56]=v.wet||0,_[61]=v.rain||0;let T=this.a.geo;_[57]=T&&T.active?-.4:this.a.water&&this.a.water.mesh&&this.a.water.mesh.visible?this.a.water.level:-1e9;let U=e.fog;_[58]=U?U.density!=null?U.density*.6:1.6/Math.max(U.far,50):.0012,_[59]=this.exposure??1,_[60]=t.isOrthographicCamera?1:0,_[62]=this.shadowRange??90,this.f.render(_),this.drawn++}info(){if(!this.f)return{on:!1,error:this.error};this.f.stats_into(this.statsBuf);let e=this.statsBuf;return{on:!0,adapter:this.f.adapter(),drawCalls:e[0],triangles:e[1],gpuMs:e[2]<0?null:+e[2].toFixed(3),frames:e[3],meshes:e[4],vertices:e[5],instances:e[6],lights:e[7],skinned:this.skinned,error:this.error}}}});Cn();Cn();var ds={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};Cn();Cn();var fi=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},J1=new ks(-1,1,1,-1,0,1),wd=class extends en{constructor(){super(),this.setAttribute("position",new Ot([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new Ot([0,2,0,0,2,0],2))}},j1=new wd,fs=class{constructor(e){this._mesh=new me(j1,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,J1)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};var Po=class extends fi{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof mn?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=ii.clone(e.uniforms),this.material=new mn({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new fs(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var rl=class extends fi{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){let s=e.getContext(),r=e.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let o,a;this.inverse?(o=0,a=1):(o=1,a=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),r.buffers.stencil.setFunc(s.ALWAYS,o,4294967295),r.buffers.stencil.setClear(a),r.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(s.EQUAL,1,4294967295),r.buffers.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),r.buffers.stencil.setLocked(!0)}},Sh=class extends fi{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var bh=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let n=e.getSize(new Re);this._width=n.width,this._height=n.height,t=new En(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:Hn}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new Po(ds),this.copyPass.material.blending=ei,this.timer=new ka}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),n=!1;for(let s=0,r=this.passes.length;s<r;s++){let o=this.passes[s];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),o.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),o.needsSwap){if(n){let a=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(a.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(a.EQUAL,1,4294967295)}this.swapBuffers()}rl!==void 0&&(o instanceof rl?n=!0:o instanceof Sh&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new Re);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let n=this._width*this._pixelRatio,s=this._height*this._pixelRatio;this.renderTarget1.setSize(n,s),this.renderTarget2.setSize(n,s);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(n,s)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};Cn();var Eh=class extends fi{constructor(e,t,n=null,s=null,r=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=s,this.clearAlpha=r,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new rt}render(e,t,n){let s=e.autoClear;e.autoClear=!1;let r,o;this.overrideMaterial!==null&&(o=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(r=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(r),this.overrideMaterial!==null&&(this.scene.overrideMaterial=o),e.autoClear=s}};Cn();Cn();var Gm={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new rt(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};var Io=class i extends fi{constructor(e,t=1,n,s){super(),this.strength=t,this.radius=n,this.threshold=s,this.resolution=e!==void 0?new Re(e.x,e.y):new Re(256,256),this.clearColor=new rt(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new En(r,o,{type:Hn,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){let u=new En(r,o,{type:Hn,depthBuffer:!1});u.texture.name="UnrealBloomPass.h"+h,u.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(u);let d=new En(r,o,{type:Hn,depthBuffer:!1});d.texture.name="UnrealBloomPass.v"+h,d.texture.generateMipmaps=!1,this.renderTargetsVertical.push(d),r=Math.round(r/2),o=Math.round(o/2)}let a=Gm;this.highPassUniforms=ii.clone(a.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new mn({uniforms:this.highPassUniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new Re(1/r,1/o),r=Math.round(r/2),o=Math.round(o/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new F(1,1,1),new F(1,1,1),new F(1,1,1),new F(1,1,1),new F(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=ii.clone(ds.uniforms),this.blendMaterial=new mn({uniforms:this.copyUniforms,vertexShader:ds.vertexShader,fragmentShader:ds.fragmentShader,premultipliedAlpha:!0,blending:qn,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new rt,this._oldClearAlpha=1,this._basic=new Gt,this._fsQuad=new fs(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),s=Math.round(t/2);this.renderTargetBright.setSize(n,s);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(n,s),this.renderTargetsVertical[r].setSize(n,s),this.separableBlurMaterials[r].uniforms.invSize.value=new Re(1/n,1/s),n=Math.round(n/2),s=Math.round(s/2)}render(e,t,n,s,r){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();let o=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),r&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=n.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=n.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let a=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=a.texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),a=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(n),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=o}_getSeparableBlurMaterial(e){let t=[],n=e/3;for(let o=0;o<e;o++)t.push(.39894*Math.exp(-.5*o*o/(n*n))/n);let s=[],r=[];for(let o=1;o<e;o+=2){let a=t[o],l=o+1<e?t[o+1]:0,c=a+l;s.push((o*a+(o+1)*l)/c),r.push(c)}return new mn({defines:{KERNEL_PAIRS:s.length},uniforms:{colorTexture:{value:null},invSize:{value:new Re(.5,.5)},direction:{value:new Re(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:s},gaussianWeights:{value:r}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float centerWeight;
				uniform float gaussianOffsets[KERNEL_PAIRS];
				uniform float gaussianWeights[KERNEL_PAIRS];

				void main() {

					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

					for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

						vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`})}_getCompositeMaterial(e){return new mn({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`})}};Io.BlurDirectionX=new Re(1,0);Io.BlurDirectionY=new Re(0,1);Cn();var ol={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};var Th=class extends fi{constructor(){super(),this.isOutputPass=!0,this.uniforms=ii.clone(ol.uniforms),this.material=new go({name:ol.name,uniforms:this.uniforms,vertexShader:ol.vertexShader,fragmentShader:ol.fragmentShader}),this._fsQuad=new fs(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},zt.getTransfer(this._outputColorSpace)===cn&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Ga?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Va?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Wa?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Ar?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===qa?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Ya?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===Xa&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};Cn();Cn();var al={name:"GTAOShader",defines:{PERSPECTIVE_CAMERA:1,SAMPLES:16,NORMAL_VECTOR_TYPE:1,SCREEN_SPACE_RADIUS:0,SCREEN_SPACE_RADIUS_SCALE:100,SCENE_CLIP_BOX:0},uniforms:{tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Re},cameraNear:{value:null},cameraFar:{value:null},cameraProjectionMatrix:{value:new ut},cameraProjectionMatrixInverse:{value:new ut},cameraWorldMatrix:{value:new ut},radius:{value:.25},distanceExponent:{value:1},thickness:{value:1},distanceFallOff:{value:1},scale:{value:1},sceneBoxMin:{value:new F(-1,-1,-1)},sceneBoxMax:{value:new F(1,1,1)}},vertexShader:`

		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`
		varying vec2 vUv;
		uniform highp sampler2D tNormal;
		uniform highp sampler2D tDepth;
		uniform sampler2D tNoise;
		uniform vec2 resolution;
		uniform float cameraNear;
		uniform float cameraFar;
		uniform mat4 cameraProjectionMatrix;
		uniform mat4 cameraProjectionMatrixInverse;
		uniform mat4 cameraWorldMatrix;
		uniform float radius;
		uniform float distanceExponent;
		uniform float thickness;
		uniform float distanceFallOff;
		uniform float scale;
		#if SCENE_CLIP_BOX == 1
			uniform vec3 sceneBoxMin;
			uniform vec3 sceneBoxMax;
		#endif

		#include <common>
		#include <packing>

		#ifndef FRAGMENT_OUTPUT
		#define FRAGMENT_OUTPUT vec4(vec3(ao), 1.)
		#endif

		vec3 getViewPosition( const in vec2 screenPosition, const in float depth ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				vec4 clipSpacePosition = vec4( vec2( screenPosition ) * 2.0 - 1.0, depth, 1.0 );
			#else
				vec4 clipSpacePosition = vec4( vec3( screenPosition, depth ) * 2.0 - 1.0, 1.0 );
			#endif
			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
			return viewSpacePosition.xyz / viewSpacePosition.w;
		}

		float getDepth(const vec2 uv) {
			return textureLod(tDepth, uv.xy, 0.0).r;
		}

		float fetchDepth(const ivec2 uv) {
			return texelFetch(tDepth, uv.xy, 0).r;
		}

		float getViewZ(const in float depth) {
			#if PERSPECTIVE_CAMERA == 1
				return perspectiveDepthToViewZ(depth, cameraNear, cameraFar);
			#else
				return orthographicDepthToViewZ(depth, cameraNear, cameraFar);
			#endif
		}

		vec3 computeNormalFromDepth(const vec2 uv) {
			vec2 size = vec2(textureSize(tDepth, 0));
			ivec2 p = ivec2(uv * size);
			float c0 = fetchDepth(p);
			float l2 = fetchDepth(p - ivec2(2, 0));
			float l1 = fetchDepth(p - ivec2(1, 0));
			float r1 = fetchDepth(p + ivec2(1, 0));
			float r2 = fetchDepth(p + ivec2(2, 0));
			float b2 = fetchDepth(p - ivec2(0, 2));
			float b1 = fetchDepth(p - ivec2(0, 1));
			float t1 = fetchDepth(p + ivec2(0, 1));
			float t2 = fetchDepth(p + ivec2(0, 2));
			float dl = abs((2.0 * l1 - l2) - c0);
			float dr = abs((2.0 * r1 - r2) - c0);
			float db = abs((2.0 * b1 - b2) - c0);
			float dt = abs((2.0 * t1 - t2) - c0);
			vec3 ce = getViewPosition(uv, c0).xyz;
			vec3 dpdx = (dl < dr) ? ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz : -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;
			vec3 dpdy = (db < dt) ? ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz : -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;
			return normalize(cross(dpdx, dpdy));
		}

		vec3 getViewNormal(const vec2 uv) {
			#if NORMAL_VECTOR_TYPE == 2
				return normalize(textureLod(tNormal, uv, 0.).rgb);
			#elif NORMAL_VECTOR_TYPE == 1
				return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
			#else
				return computeNormalFromDepth(uv);
			#endif
		}

		vec3 getSceneUvAndDepth(vec3 sampleViewPos) {
			vec4 sampleClipPos = cameraProjectionMatrix * vec4(sampleViewPos, 1.);
			vec2 sampleUv = sampleClipPos.xy / sampleClipPos.w * 0.5 + 0.5;
			float sampleSceneDepth = getDepth(sampleUv);
			return vec3(sampleUv, sampleSceneDepth);
		}

		void main() {
			float depth = getDepth(vUv.xy);

			#ifdef USE_REVERSED_DEPTH_BUFFER
				if (depth <= 0.0) {
					discard;
					return;
				}
			#else
				if (depth >= 1.0) {
					discard;
					return;
				}
			#endif
			
			vec3 viewPos = getViewPosition(vUv, depth);
			vec3 viewNormal = getViewNormal(vUv);

			float radiusToUse = radius;
			float distanceFalloffToUse = thickness;
			#if SCREEN_SPACE_RADIUS == 1
				float radiusScale = getViewPosition(vec2(0.5 + float(SCREEN_SPACE_RADIUS_SCALE) / resolution.x, 0.0), depth).x;
				radiusToUse *= radiusScale;
				distanceFalloffToUse *= radiusScale;
			#endif

			#if SCENE_CLIP_BOX == 1
				vec3 worldPos = (cameraWorldMatrix * vec4(viewPos, 1.0)).xyz;
				float boxDistance = length(max(vec3(0.0), max(sceneBoxMin - worldPos, worldPos - sceneBoxMax)));
				if (boxDistance > radiusToUse) {
					discard;
					return;
				}
			#endif

			vec2 noiseResolution = vec2(textureSize(tNoise, 0));
			vec2 noiseUv = vUv * resolution / noiseResolution;
			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);
			vec3 randomVec = noiseTexel.xyz * 2.0 - 1.0;
			vec3 tangent = normalize(vec3(randomVec.xy, 0.));
			vec3 bitangent = vec3(-tangent.y, tangent.x, 0.);
			mat3 kernelMatrix = mat3(tangent, bitangent, vec3(0., 0., 1.));

			const int DIRECTIONS = SAMPLES < 30 ? 3 : 5;
			const int STEPS = (SAMPLES + DIRECTIONS - 1) / DIRECTIONS;
			float ao = 0.0;
			for (int i = 0; i < DIRECTIONS; ++i) {

				float angle = float(i) / float(DIRECTIONS) * PI;
				vec4 sampleDir = vec4(cos(angle), sin(angle), 0., 0.5 + 0.5 * noiseTexel.w);
				sampleDir.xyz = normalize(kernelMatrix * sampleDir.xyz);

				#if PERSPECTIVE_CAMERA == 1
					vec3 viewDir = normalize(-viewPos.xyz);
				#else
					vec3 viewDir = vec3(0., 0., 1.);
				#endif
				vec3 sliceBitangent = normalize(cross(sampleDir.xyz, viewDir));
				vec3 sliceTangent = cross(sliceBitangent, viewDir);
				vec3 normalInSlice = normalize(viewNormal - sliceBitangent * dot(viewNormal, sliceBitangent));

				vec3 tangentToNormalInSlice = cross(normalInSlice, sliceBitangent);
				vec2 cosHorizons = vec2(dot(viewDir, tangentToNormalInSlice), dot(viewDir, -tangentToNormalInSlice));

				for (int j = 0; j < STEPS; ++j) {
					vec3 sampleViewOffset = sampleDir.xyz * radiusToUse * sampleDir.w * pow(float(j + 1) / float(STEPS), distanceExponent);

					vec3 sampleSceneUvDepth = getSceneUvAndDepth(viewPos + sampleViewOffset);
					vec3 sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);
					vec3 viewDelta = sampleSceneViewPos - viewPos;
					if (abs(viewDelta.z) < thickness) {
						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
						cosHorizons.x += max(0., (sampleCosHorizon - cosHorizons.x) * mix(1., 2. / float(j + 2), distanceFallOff));
					}

					sampleSceneUvDepth = getSceneUvAndDepth(viewPos - sampleViewOffset);
					sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);
					viewDelta = sampleSceneViewPos - viewPos;
					if (abs(viewDelta.z) < thickness) {
						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
						cosHorizons.y += max(0., (sampleCosHorizon - cosHorizons.y) * mix(1., 2. / float(j + 2), distanceFallOff));
					}
				}

				vec2 sinHorizons = sqrt(1. - cosHorizons * cosHorizons);
				float nx = dot(normalInSlice, sliceTangent);
				float ny = dot(normalInSlice, viewDir);
				float nxb = 1. / 2. * (acos(cosHorizons.y) - acos(cosHorizons.x) + sinHorizons.x * cosHorizons.x - sinHorizons.y * cosHorizons.y);
				float nyb = 1. / 2. * (2. - cosHorizons.x * cosHorizons.x - cosHorizons.y * cosHorizons.y);
				float occlusion = nx * nxb + ny * nyb;
				ao += occlusion;
			}

			ao = clamp(ao / float(DIRECTIONS), 0., 1.);
		#if SCENE_CLIP_BOX == 1
			ao = mix(ao, 1., smoothstep(0., radiusToUse, boxDistance));
		#endif
			ao = pow(ao, scale);

			gl_FragColor = FRAGMENT_OUTPUT;
		}`},ll={name:"GTAODepthShader",defines:{PERSPECTIVE_CAMERA:1},uniforms:{tDepth:{value:null},cameraNear:{value:null},cameraFar:{value:null}},vertexShader:`
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`
		uniform sampler2D tDepth;
		uniform float cameraNear;
		uniform float cameraFar;
		varying vec2 vUv;

		#include <packing>

		float getLinearDepth( const in vec2 screenPosition ) {
			#if PERSPECTIVE_CAMERA == 1
				float fragCoordZ = texture2D( tDepth, screenPosition ).x;
				float viewZ = perspectiveDepthToViewZ( fragCoordZ, cameraNear, cameraFar );
				return viewZToOrthographicDepth( viewZ, cameraNear, cameraFar );
			#else
				return texture2D( tDepth, screenPosition ).x;
			#endif
		}

		void main() {
			float depth = getLinearDepth( vUv );
			gl_FragColor = vec4( vec3( 1.0 - depth ), 1.0 );

		}`},wh={name:"GTAOBlendShader",uniforms:{tDiffuse:{value:null},intensity:{value:1}},vertexShader:`
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`
		uniform float intensity;
		uniform sampler2D tDiffuse;
		varying vec2 vUv;

		void main() {
			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = vec4(mix(vec3(1.), texel.rgb, intensity), texel.a);
		}`};function Vm(i=5){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=Q1(e),n=t.length,s=new Uint8Array(n*4);for(let o=0;o<n;++o){let a=t[o],l=2*Math.PI*a/n,c=new F(Math.cos(l),Math.sin(l),0).normalize();s[o*4]=(c.x*.5+.5)*255,s[o*4+1]=(c.y*.5+.5)*255,s[o*4+2]=127,s[o*4+3]=255}let r=new ss(s,e,e);return r.wrapS=Kn,r.wrapT=Kn,r.needsUpdate=!0,r}function Q1(i){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=e*e,n=Array(t).fill(0),s=Math.floor(e/2),r=e-1;for(let o=1;o<=t;){if(s===-1&&r===e?(r=e-2,s=0):(r===e&&(r=0),s<0&&(s=e-1)),n[s*e+r]!==0){r-=2,s++;continue}else n[s*e+r]=o++;r++,s--}return n}Cn();var cl={name:"PoissonDenoiseShader",defines:{SAMPLES:16,SAMPLE_VECTORS:Ad(16,2,1),NORMAL_VECTOR_TYPE:1},uniforms:{tDiffuse:{value:null},tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Re},cameraProjectionMatrixInverse:{value:new ut},lumaPhi:{value:5},depthPhi:{value:5},normalPhi:{value:5},radius:{value:4},index:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`

		varying vec2 vUv;

		uniform sampler2D tDiffuse;
		uniform sampler2D tNormal;
		uniform sampler2D tDepth;
		uniform sampler2D tNoise;
		uniform vec2 resolution;
		uniform mat4 cameraProjectionMatrixInverse;
		uniform float lumaPhi;
		uniform float depthPhi;
		uniform float normalPhi;
		uniform float radius;
		uniform int index;

		#include <common>
		#include <packing>

		#ifndef SAMPLE_LUMINANCE
		#define SAMPLE_LUMINANCE dot(vec3(0.2125, 0.7154, 0.0721), a)
		#endif

		#ifndef FRAGMENT_OUTPUT
		#define FRAGMENT_OUTPUT vec4(denoised, 1.)
		#endif

		float getLuminance(const in vec3 a) {
			return SAMPLE_LUMINANCE;
		}

		const vec3 poissonDisk[SAMPLES] = SAMPLE_VECTORS;

		vec3 getViewPosition( const in vec2 screenPosition, const in float depth ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				vec4 clipSpacePosition = vec4( vec2( screenPosition ) * 2.0 - 1.0, depth, 1.0 );
			#else
				vec4 clipSpacePosition = vec4( vec3( screenPosition, depth ) * 2.0 - 1.0, 1.0 );
			#endif
			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
			return viewSpacePosition.xyz / viewSpacePosition.w;
		}

		float getDepth(const vec2 uv) {
			return textureLod(tDepth, uv.xy, 0.0).r;
		}

		float fetchDepth(const ivec2 uv) {
			return texelFetch(tDepth, uv.xy, 0).r;
		}

		vec3 computeNormalFromDepth(const vec2 uv) {
			vec2 size = vec2(textureSize(tDepth, 0));
			ivec2 p = ivec2(uv * size);
			float c0 = fetchDepth(p);
			float l2 = fetchDepth(p - ivec2(2, 0));
			float l1 = fetchDepth(p - ivec2(1, 0));
			float r1 = fetchDepth(p + ivec2(1, 0));
			float r2 = fetchDepth(p + ivec2(2, 0));
			float b2 = fetchDepth(p - ivec2(0, 2));
			float b1 = fetchDepth(p - ivec2(0, 1));
			float t1 = fetchDepth(p + ivec2(0, 1));
			float t2 = fetchDepth(p + ivec2(0, 2));
			float dl = abs((2.0 * l1 - l2) - c0);
			float dr = abs((2.0 * r1 - r2) - c0);
			float db = abs((2.0 * b1 - b2) - c0);
			float dt = abs((2.0 * t1 - t2) - c0);
			vec3 ce = getViewPosition(uv, c0).xyz;
			vec3 dpdx = (dl < dr) ?  ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz
									: -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;
			vec3 dpdy = (db < dt) ?  ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz
									: -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;
			return normalize(cross(dpdx, dpdy));
		}

		vec3 getViewNormal(const vec2 uv) {
		#if NORMAL_VECTOR_TYPE == 2
			return normalize(textureLod(tNormal, uv, 0.).rgb);
		#elif NORMAL_VECTOR_TYPE == 1
			return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
		#else
			return computeNormalFromDepth(uv);
		#endif
		}

		void denoiseSample(in vec3 center, in vec3 viewNormal, in vec3 viewPos, in vec2 sampleUv, inout vec3 denoised, inout float totalWeight) {
			vec4 sampleTexel = textureLod(tDiffuse, sampleUv, 0.0);
			float sampleDepth = getDepth(sampleUv);
			vec3 sampleNormal = getViewNormal(sampleUv);
			vec3 neighborColor = sampleTexel.rgb;
			vec3 viewPosSample = getViewPosition(sampleUv, sampleDepth);

			float normalDiff = dot(viewNormal, sampleNormal);
			float normalSimilarity = pow(max(normalDiff, 0.), normalPhi);
			float lumaDiff = abs(getLuminance(neighborColor) - getLuminance(center));
			float lumaSimilarity = max(1.0 - lumaDiff / lumaPhi, 0.0);
			float depthDiff = abs(dot(viewPos - viewPosSample, viewNormal));
			float depthSimilarity = max(1. - depthDiff / depthPhi, 0.);
			float w = lumaSimilarity * depthSimilarity * normalSimilarity;

			denoised += w * neighborColor;
			totalWeight += w;
		}

		void main() {
			float depth = getDepth(vUv.xy);
			vec3 viewNormal = getViewNormal(vUv);
			if (depth == 1. || dot(viewNormal, viewNormal) == 0.) {
				discard;
				return;
			}
			vec4 texel = textureLod(tDiffuse, vUv, 0.0);
			vec3 center = texel.rgb;
			vec3 viewPos = getViewPosition(vUv, depth);

			vec2 noiseResolution = vec2(textureSize(tNoise, 0));
			vec2 noiseUv = vUv * resolution / noiseResolution;
			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);
      		vec2 noiseVec = vec2(sin(noiseTexel[index % 4] * 2. * PI), cos(noiseTexel[index % 4] * 2. * PI));
    		mat2 rotationMatrix = mat2(noiseVec.x, -noiseVec.y, noiseVec.x, noiseVec.y);

			float totalWeight = 1.0;
			vec3 denoised = texel.rgb;
			for (int i = 0; i < SAMPLES; i++) {
				vec3 sampleDir = poissonDisk[i];
				vec2 offset = rotationMatrix * (sampleDir.xy * (1. + sampleDir.z * (radius - 1.)) / resolution);
				vec2 sampleUv = vUv + offset;
				denoiseSample(center, viewNormal, viewPos, sampleUv, denoised, totalWeight);
			}

			if (totalWeight > 0.) {
				denoised /= totalWeight;
			}
			gl_FragColor = FRAGMENT_OUTPUT;
		}`};function Ad(i,e,t){let n=eM(i,e,t),s="vec3[SAMPLES](";for(let r=0;r<i;r++){let o=n[r];s+=`vec3(${o.x}, ${o.y}, ${o.z})${r<i-1?",":")"}`}return s}function eM(i,e,t){let n=[];for(let s=0;s<i;s++){let r=2*Math.PI*e*s/i,o=Math.pow(s/(i-1),t);n.push(new F(Math.cos(r),Math.sin(r),o))}return n}var Ah=class{constructor(e=Math){this.grad3=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]],this.grad4=[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]],this.p=[];for(let t=0;t<256;t++)this.p[t]=Math.floor(e.random()*256);this.perm=[];for(let t=0;t<512;t++)this.perm[t]=this.p[t&255];this.simplex=[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]}noise(e,t){let n,s,r,o=.5*(Math.sqrt(3)-1),a=(e+t)*o,l=Math.floor(e+a),c=Math.floor(t+a),h=(3-Math.sqrt(3))/6,u=(l+c)*h,d=l-u,f=c-u,g=e-d,b=t-f,m,p;g>b?(m=1,p=0):(m=0,p=1);let y=g-m+h,_=b-p+h,M=g-1+2*h,A=b-1+2*h,C=l&255,v=c&255,T=this.perm[C+this.perm[v]]%12,U=this.perm[C+m+this.perm[v+p]]%12,S=this.perm[C+1+this.perm[v+1]]%12,P=.5-g*g-b*b;P<0?n=0:(P*=P,n=P*P*this._dot(this.grad3[T],g,b));let R=.5-y*y-_*_;R<0?s=0:(R*=R,s=R*R*this._dot(this.grad3[U],y,_));let z=.5-M*M-A*A;return z<0?r=0:(z*=z,r=z*z*this._dot(this.grad3[S],M,A)),70*(n+s+r)}noise3d(e,t,n){let s,r,o,a,c=(e+t+n)*.3333333333333333,h=Math.floor(e+c),u=Math.floor(t+c),d=Math.floor(n+c),f=1/6,g=(h+u+d)*f,b=h-g,m=u-g,p=d-g,y=e-b,_=t-m,M=n-p,A,C,v,T,U,S;y>=_?_>=M?(A=1,C=0,v=0,T=1,U=1,S=0):y>=M?(A=1,C=0,v=0,T=1,U=0,S=1):(A=0,C=0,v=1,T=1,U=0,S=1):_<M?(A=0,C=0,v=1,T=0,U=1,S=1):y<M?(A=0,C=1,v=0,T=0,U=1,S=1):(A=0,C=1,v=0,T=1,U=1,S=0);let P=y-A+f,R=_-C+f,z=M-v+f,N=y-T+2*f,V=_-U+2*f,j=M-S+2*f,Y=y-1+3*f,ye=_-1+3*f,Q=M-1+3*f,fe=h&255,he=u&255,Me=d&255,Le=this.perm[fe+this.perm[he+this.perm[Me]]]%12,pe=this.perm[fe+A+this.perm[he+C+this.perm[Me+v]]]%12,Pe=this.perm[fe+T+this.perm[he+U+this.perm[Me+S]]]%12,Be=this.perm[fe+1+this.perm[he+1+this.perm[Me+1]]]%12,Ne=.6-y*y-_*_-M*M;Ne<0?s=0:(Ne*=Ne,s=Ne*Ne*this._dot3(this.grad3[Le],y,_,M));let Ce=.6-P*P-R*R-z*z;Ce<0?r=0:(Ce*=Ce,r=Ce*Ce*this._dot3(this.grad3[pe],P,R,z));let Ge=.6-N*N-V*V-j*j;Ge<0?o=0:(Ge*=Ge,o=Ge*Ge*this._dot3(this.grad3[Pe],N,V,j));let ct=.6-Y*Y-ye*ye-Q*Q;return ct<0?a=0:(ct*=ct,a=ct*ct*this._dot3(this.grad3[Be],Y,ye,Q)),32*(s+r+o+a)}noise4d(e,t,n,s){let r=this.grad4,o=this.simplex,a=this.perm,l=(Math.sqrt(5)-1)/4,c=(5-Math.sqrt(5))/20,h,u,d,f,g,b=(e+t+n+s)*l,m=Math.floor(e+b),p=Math.floor(t+b),y=Math.floor(n+b),_=Math.floor(s+b),M=(m+p+y+_)*c,A=m-M,C=p-M,v=y-M,T=_-M,U=e-A,S=t-C,P=n-v,R=s-T,z=U>S?32:0,N=U>P?16:0,V=S>P?8:0,j=U>R?4:0,Y=S>R?2:0,ye=P>R?1:0,Q=z+N+V+j+Y+ye,fe=o[Q][0]>=3?1:0,he=o[Q][1]>=3?1:0,Me=o[Q][2]>=3?1:0,Le=o[Q][3]>=3?1:0,pe=o[Q][0]>=2?1:0,Pe=o[Q][1]>=2?1:0,Be=o[Q][2]>=2?1:0,Ne=o[Q][3]>=2?1:0,Ce=o[Q][0]>=1?1:0,Ge=o[Q][1]>=1?1:0,ct=o[Q][2]>=1?1:0,Ze=o[Q][3]>=1?1:0,ft=U-fe+c,et=S-he+c,Se=P-Me+c,te=R-Le+c,x=U-pe+2*c,Ae=S-Pe+2*c,q=P-Be+2*c,ve=R-Ne+2*c,Ie=U-Ce+3*c,ot=S-Ge+3*c,tt=P-ct+3*c,ke=R-Ze+3*c,W=U-1+4*c,Mt=S-1+4*c,gt=P-1+4*c,St=R-1+4*c,Te=m&255,xt=p&255,Qe=y&255,$e=_&255,O=a[Te+a[xt+a[Qe+a[$e]]]]%32,w=a[Te+fe+a[xt+he+a[Qe+Me+a[$e+Le]]]]%32,re=a[Te+pe+a[xt+Pe+a[Qe+Be+a[$e+Ne]]]]%32,we=a[Te+Ce+a[xt+Ge+a[Qe+ct+a[$e+Ze]]]]%32,be=a[Te+1+a[xt+1+a[Qe+1+a[$e+1]]]]%32,Fe=.6-U*U-S*S-P*P-R*R;Fe<0?h=0:(Fe*=Fe,h=Fe*Fe*this._dot4(r[O],U,S,P,R));let De=.6-ft*ft-et*et-Se*Se-te*te;De<0?u=0:(De*=De,u=De*De*this._dot4(r[w],ft,et,Se,te));let _e=.6-x*x-Ae*Ae-q*q-ve*ve;_e<0?d=0:(_e*=_e,d=_e*_e*this._dot4(r[re],x,Ae,q,ve));let H=.6-Ie*Ie-ot*ot-tt*tt-ke*ke;H<0?f=0:(H*=H,f=H*H*this._dot4(r[we],Ie,ot,tt,ke));let J=.6-W*W-Mt*Mt-gt*gt-St*St;return J<0?g=0:(J*=J,g=J*J*this._dot4(r[be],W,Mt,gt,St)),27*(h+u+d+f+g)}_dot(e,t,n){return e[0]*t+e[1]*n}_dot3(e,t,n,s){return e[0]*t+e[1]*n+e[2]*s}_dot4(e,t,n,s,r){return e[0]*t+e[1]*n+e[2]*s+e[3]*r}};var hl=class i extends fi{constructor(e,t,n=512,s=512,r,o,a){super(),this.width=n,this.height=s,this.clear=!0,this.camera=t,this.scene=e,this.output=0,this._renderGBuffer=!0,this._visibilityCache=[],this.blendIntensity=1,this.pdRings=2,this.pdRadiusExponent=2,this.pdSamples=16,this.gtaoNoiseTexture=Vm(),this.pdNoiseTexture=this._generateNoise(),this.gtaoRenderTarget=new En(this.width,this.height,{type:Hn,depthBuffer:!1}),this.pdRenderTarget=this.gtaoRenderTarget.clone(),this.gtaoMaterial=new mn({defines:Object.assign({},al.defines),uniforms:ii.clone(al.uniforms),vertexShader:al.vertexShader,fragmentShader:al.fragmentShader,blending:ei,depthTest:!1,depthWrite:!1}),this.gtaoMaterial.defines.PERSPECTIVE_CAMERA=this.camera.isPerspectiveCamera?1:0,this.gtaoMaterial.uniforms.tNoise.value=this.gtaoNoiseTexture,this.gtaoMaterial.uniforms.resolution.value.set(this.width,this.height),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.normalMaterial=new Ia,this.normalMaterial.blending=ei,this.pdMaterial=new mn({defines:Object.assign({},cl.defines),uniforms:ii.clone(cl.uniforms),vertexShader:cl.vertexShader,fragmentShader:cl.fragmentShader,depthTest:!1,depthWrite:!1}),this.pdMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.pdMaterial.uniforms.tNoise.value=this.pdNoiseTexture,this.pdMaterial.uniforms.resolution.value.set(this.width,this.height),this.pdMaterial.uniforms.lumaPhi.value=10,this.pdMaterial.uniforms.depthPhi.value=2,this.pdMaterial.uniforms.normalPhi.value=3,this.pdMaterial.uniforms.radius.value=8,this.depthRenderMaterial=new mn({defines:Object.assign({},ll.defines),uniforms:ii.clone(ll.uniforms),vertexShader:ll.vertexShader,fragmentShader:ll.fragmentShader,blending:ei}),this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this.copyMaterial=new mn({uniforms:ii.clone(ds.uniforms),vertexShader:ds.vertexShader,fragmentShader:ds.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blendSrc:Ha,blendDst:wr,blendEquation:Pi,blendSrcAlpha:za,blendDstAlpha:wr,blendEquationAlpha:Pi}),this.blendMaterial=new mn({uniforms:ii.clone(wh.uniforms),vertexShader:wh.vertexShader,fragmentShader:wh.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blending:Ac,blendSrc:Ha,blendDst:wr,blendEquation:Pi,blendSrcAlpha:za,blendDstAlpha:wr,blendEquationAlpha:Pi}),this._fsQuad=new fs(null),this._originalClearColor=new rt,this.setGBuffer(r?r.depthTexture:void 0,r?r.normalTexture:void 0),o!==void 0&&this.updateGtaoMaterial(o),a!==void 0&&this.updatePdMaterial(a)}setSize(e,t){this.width=e,this.height=t,this.gtaoRenderTarget.setSize(e,t),this.normalRenderTarget&&this.normalRenderTarget.setSize(e,t),this.pdRenderTarget.setSize(e,t),this.gtaoMaterial.uniforms.resolution.value.set(e,t),this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.pdMaterial.uniforms.resolution.value.set(e,t),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse)}dispose(){this.gtaoNoiseTexture.dispose(),this.pdNoiseTexture.dispose(),this.normalRenderTarget&&this.normalRenderTarget.dispose(),this.gtaoRenderTarget.dispose(),this.pdRenderTarget.dispose(),this.normalMaterial.dispose(),this.pdMaterial.dispose(),this.copyMaterial.dispose(),this.depthRenderMaterial.dispose(),this._fsQuad.dispose()}get gtaoMap(){return this.pdRenderTarget.texture}setGBuffer(e,t){if(e!==void 0)this.depthTexture=e,this.normalTexture=t,this._renderGBuffer=!1;else{if(this.normalRenderTarget===void 0){let s=new qi;s.format=Zi,s.type=Hs,this.normalRenderTarget=new En(this.width,this.height,{minFilter:Dn,magFilter:Dn,type:Hn,depthTexture:s})}this.depthTexture=this.normalRenderTarget.depthTexture,this.normalTexture=this.normalRenderTarget.texture,this._renderGBuffer=!0}let n=this.normalTexture?1:0;this.gtaoMaterial.defines.NORMAL_VECTOR_TYPE=n,this.gtaoMaterial.needsUpdate=!0,this.gtaoMaterial.uniforms.tNormal.value=this.normalTexture,this.gtaoMaterial.uniforms.tDepth.value=this.depthTexture,this.pdMaterial.defines.NORMAL_VECTOR_TYPE=n,this.pdMaterial.needsUpdate=!0,this.pdMaterial.uniforms.tNormal.value=this.normalTexture,this.pdMaterial.uniforms.tDepth.value=this.depthTexture,this.depthRenderMaterial.uniforms.tDepth.value=this.depthTexture}setSceneClipBox(e){e?(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX!==1,this.gtaoMaterial.defines.SCENE_CLIP_BOX=1,this.gtaoMaterial.uniforms.sceneBoxMin.value.copy(e.min),this.gtaoMaterial.uniforms.sceneBoxMax.value.copy(e.max)):(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX===0,this.gtaoMaterial.defines.SCENE_CLIP_BOX=0)}updateGtaoMaterial(e){e.radius!==void 0&&(this.gtaoMaterial.uniforms.radius.value=e.radius),e.distanceExponent!==void 0&&(this.gtaoMaterial.uniforms.distanceExponent.value=e.distanceExponent),e.thickness!==void 0&&(this.gtaoMaterial.uniforms.thickness.value=e.thickness),e.distanceFallOff!==void 0&&(this.gtaoMaterial.uniforms.distanceFallOff.value=e.distanceFallOff,this.gtaoMaterial.needsUpdate=!0),e.scale!==void 0&&(this.gtaoMaterial.uniforms.scale.value=e.scale),e.samples!==void 0&&e.samples!==this.gtaoMaterial.defines.SAMPLES&&(this.gtaoMaterial.defines.SAMPLES=e.samples,this.gtaoMaterial.needsUpdate=!0),e.screenSpaceRadius!==void 0&&(e.screenSpaceRadius?1:0)!==this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS&&(this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS=e.screenSpaceRadius?1:0,this.gtaoMaterial.needsUpdate=!0)}updatePdMaterial(e){let t=!1;e.lumaPhi!==void 0&&(this.pdMaterial.uniforms.lumaPhi.value=e.lumaPhi),e.depthPhi!==void 0&&(this.pdMaterial.uniforms.depthPhi.value=e.depthPhi),e.normalPhi!==void 0&&(this.pdMaterial.uniforms.normalPhi.value=e.normalPhi),e.radius!==void 0&&e.radius!==this.radius&&(this.pdMaterial.uniforms.radius.value=e.radius),e.radiusExponent!==void 0&&e.radiusExponent!==this.pdRadiusExponent&&(this.pdRadiusExponent=e.radiusExponent,t=!0),e.rings!==void 0&&e.rings!==this.pdRings&&(this.pdRings=e.rings,t=!0),e.samples!==void 0&&e.samples!==this.pdSamples&&(this.pdSamples=e.samples,t=!0),t&&(this.pdMaterial.defines.SAMPLES=this.pdSamples,this.pdMaterial.defines.SAMPLE_VECTORS=Ad(this.pdSamples,this.pdRings,this.pdRadiusExponent),this.pdMaterial.needsUpdate=!0)}render(e,t,n){switch(this._renderGBuffer&&(this._overrideVisibility(),this._renderOverride(e,this.normalMaterial,this.normalRenderTarget,7829503,1),this._restoreVisibility()),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(this.camera.matrixWorld),this._renderPass(e,this.gtaoMaterial,this.gtaoRenderTarget,16777215,1),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this._renderPass(e,this.pdMaterial,this.pdRenderTarget,16777215,1),this.output){case i.OUTPUT.Off:break;case i.OUTPUT.Diffuse:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.AO:this.copyMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Denoise:this.copyMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Depth:this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this._renderPass(e,this.depthRenderMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Normal:this.copyMaterial.uniforms.tDiffuse.value=this.normalTexture||null,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Default:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t),this.blendMaterial.uniforms.intensity.value=this.blendIntensity,this.blendMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this._renderPass(e,this.blendMaterial,this.renderToScreen?null:t);break;default:console.warn("THREE.GTAOPass: Unknown output type.")}}_renderPass(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this._fsQuad.material=t,this._fsQuad.render(e),e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_renderOverride(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s=t.clearColor||s,r=t.clearAlpha||r,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this.scene.overrideMaterial=t,e.render(this.scene,this.camera),this.scene.overrideMaterial=null,e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_overrideVisibility(){let e=this.scene,t=this._visibilityCache;e.traverse(function(n){(n.isPoints||n.isLine||n.isLine2)&&n.visible&&(n.visible=!1,t.push(n))})}_restoreVisibility(){let e=this._visibilityCache;for(let t=0;t<e.length;t++)e[t].visible=!0;e.length=0}_generateNoise(e=64){let t=new Ah,n=e*e*4,s=new Uint8Array(n);for(let o=0;o<e;o++)for(let a=0;a<e;a++){let l=o,c=a;s[(o*e+a)*4]=(t.noise(l,c)*.5+.5)*255,s[(o*e+a)*4+1]=(t.noise(l+e,c)*.5+.5)*255,s[(o*e+a)*4+2]=(t.noise(l,c+e)*.5+.5)*255,s[(o*e+a)*4+3]=(t.noise(l+e,c+e)*.5+.5)*255}let r=new ss(s,e,e,xi,oi);return r.wrapS=Kn,r.wrapT=Kn,r.needsUpdate=!0,r}};hl.OUTPUT={Off:-1,Default:0,Diffuse:1,Depth:2,Normal:3,AO:4,Denoise:5};Cn();var Rh=new URL("./engine/",import.meta.url),Lt={state:"off",ambient:null,mem:null,mod:null,gpu:"off",gpuError:null,error:null,adapter:null,ms:0},Rd=()=>new URLSearchParams(location.search),Wm=null,Cd=(i=8e3)=>Wm||(Wm=tM(i));async function tM(i){try{if(typeof navigator>"u"||!navigator.gpu||typeof navigator.gpu.requestAdapter!="function")return Lt.gpuError="navigator.gpu is missing",!1;if(Rd().get("gpu")==="0")return Lt.gpuError="turned off with ?gpu=0",!1;let e=await Promise.race([navigator.gpu.requestAdapter(),new Promise(t=>setTimeout(()=>t(null),i))]);return e||(Lt.gpuError="no WebGPU adapter within "+i+" ms"),!!e}catch(e){return Lt.gpuError=String(e&&e.message||e),!1}}function Pd(){let i=Rd().get("gpu");if(i==="0")return!1;if(i==="1")return!0;try{return localStorage.getItem("n0ise-gpu")==="1"}catch{return!1}}var Lo=null;function Id(i=!1){return Lo&&(!i||Lt.gpu==="ready")?Lo:Lo&&i?Lo=Lo.then(()=>Xm()):Lo=(async()=>{let e=performance.now();try{if(typeof WebAssembly!="object"||Rd().get("rust")==="0")return Lt.state="unavailable",Lt.error="disabled",Lt;Lt.state="loading";let t=await import(new URL("n0engine.js",Rh).href),n=await t.default({module_or_path:new URL("n0engine_bg.wasm",Rh)});Lt.mod=t,Lt.mem=n.memory,Lt.state="ready",Lt.ms=performance.now()-e}catch(t){Lt.state="unavailable",Lt.error=String(t&&t.message||t)}return i&&await Xm(),Lt})()}async function Xm(){if(Lt.gpu==="ready"||Lt.gpu==="unavailable")return Lt;Lt.gpu="loading";try{if(!await Cd())throw new Error("WebGPU not available");let i=await import(new URL("gpu/n0engine_gpu.js",Rh).href);if(await i.default({module_or_path:new URL("gpu/n0engine_gpu_bg.wasm",Rh)}),!i.N0Frame)throw new Error("this build has no N0Frame");Lt.gpuMod=i,Lt.gpu="ready"}catch(i){Lt.gpu="unavailable",Lt.gpuError=String(i&&i.message||i)}return Lt}function Ch(i,e,t,n,s,r){if(Lt.state!=="ready"||!Lt.mod||!Lt.mod.N0Ambient)return null;try{return new Lt.mod.N0Ambient(i,e,new Float32Array(t),new Float32Array(n),s,r)}catch(o){return Lt.error=String(o&&o.message||o),null}}var Ir=(i,e,t=Float32Array)=>new t(Lt.mem.buffer,i,e);function qm(i,e){if(Lt.state!=="ready"||!Lt.mod||!Lt.mod.N0RoomAnim)return null;try{return new Lt.mod.N0RoomAnim(new Float32Array(i),new Float32Array(e))}catch(t){return Lt.error=String(t&&t.message||t),null}}Cn();Cn();Cn();function Km(i,e=!1){let t=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),s=new Set(Object.keys(i[0].morphAttributes)),r={},o={},a=i[0].morphTargetsRelative,l=new en;l.morphTargetsRelative=a;let c=0;for(let h=0;h<i.length;++h){let u=i[h],d=0,f=0;if(t!==(u.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let g in u.attributes){if(!n.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+g+'" attribute exists among all geometries, or in none of them.'),null;r[g]===void 0&&(r[g]=[]),r[g].push(u.attributes[g]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==u.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let g in u.morphAttributes){if(!s.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;if(u.morphAttributes[g].length!==i[0].morphAttributes[g].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have the same number of morph targets for the "'+g+'" morph attribute.'),null;o[g]===void 0&&(o[g]=[]),o[g].push(u.morphAttributes[g]),f++}if(f!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of morph attributes."),null;if(e){let g;if(t)g=u.index.count;else if(u.attributes.position!==void 0)g=u.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,g,h),c+=g}}if(t){let h=0,u=[];for(let d=0;d<i.length;++d){let f=i[d].index;for(let g=0;g<f.count;++g)u.push(f.getX(g)+h);h+=i[d].attributes.position.count}l.setIndex(u)}for(let h in r){let u=Ym(r[h]);if(!u)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,u)}for(let h in o){let u=o[h][0].length;if(u!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let d=0;d<u;++d){let f=[];for(let b=0;b<o[h].length;++b)f.push(o[h][b][d]);let g=Ym(f);if(!g)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(g)}}}return l}function Ym(i){let e,t,n,s=-1,r=0;for(let c=0;c<i.length;++c){let h=i[c];if(e===void 0&&(e=h.array.constructor),e!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=h.itemSize),t!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=h.gpuType),s!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*t}let o=new e(r),a=new Ln(o,t,n),l=0;for(let c=0;c<i.length;++c){let h=i[c];if(h.isInterleavedBufferAttribute){let u=l/t;for(let d=0,f=h.count;d<f;d++)for(let g=0;g<t;g++){let b=h.getComponent(d,g);a.setComponent(d+u,g,b)}}else o.set(h.array,l);l+=h.count*t}return s!==void 0&&(a.gpuType=s),a}function Ld(i,e){if(e===ed)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),i;if(e===To||e===el){let t=i.getIndex();if(t===null){let r=[],o=i.getAttribute("position");if(o!==void 0){for(let a=0;a<o.count;a++)r.push(a);i.setIndex(r),t=i.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),i}let n=t.count-2,s=[];if(e===To)for(let r=1;r<=n;r++)s.push(t.getX(0)),s.push(t.getX(r)),s.push(t.getX(r+1));else for(let r=0;r<n;r++)r%2===0?(s.push(t.getX(r)),s.push(t.getX(r+1)),s.push(t.getX(r+2))):(s.push(t.getX(r+2)),s.push(t.getX(r+1)),s.push(t.getX(r)));return s.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles."),i.setIndex(s),i.clearGroups(),i}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),i}function Zm(i){let e=new Map,t=new Map,n=i.clone();return $m(i,n,function(s,r){e.set(r,s),t.set(s,r)}),n.traverse(function(s){if(!s.isSkinnedMesh)return;let r=s,o=e.get(s),a=o.skeleton.bones;r.skeleton=o.skeleton.clone(),r.bindMatrix.copy(o.bindMatrix),r.skeleton.bones=a.map(function(l){return t.get(l)}),r.bind(r.skeleton,r.bindMatrix)}),n}function $m(i,e,t){t(i,e);for(let n=0;n<i.children.length;n++)$m(i.children[n],e.children[n],t)}var Ph=class extends as{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new kd(t)}),this.register(function(t){return new zd(t)}),this.register(function(t){return new Hd(t)}),this.register(function(t){return new $d(t)}),this.register(function(t){return new Jd(t)}),this.register(function(t){return new jd(t)}),this.register(function(t){return new Vd(t)}),this.register(function(t){return new Wd(t)}),this.register(function(t){return new Xd(t)}),this.register(function(t){return new qd(t)}),this.register(function(t){return new Bd(t)}),this.register(function(t){return new Yd(t)}),this.register(function(t){return new Gd(t)}),this.register(function(t){return new Zd(t)}),this.register(function(t){return new Kd(t)}),this.register(function(t){return new Fd(t)}),this.register(function(t){return new Ih(t,qt.EXT_MESHOPT_COMPRESSION)}),this.register(function(t){return new Ih(t,qt.KHR_MESHOPT_COMPRESSION)}),this.register(function(t){return new Qd(t)})}load(e,t,n,s){let r=this,o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){let c=zs.extractUrlBase(e);o=zs.resolveURL(c,this.path)}else o=zs.extractUrlBase(e);this.manager.itemStart(e);let a=function(c){s?s(c):console.error(c),r.manager.itemError(e),r.manager.itemEnd(e)},l=new xo(this.manager);l.setPriority(this.priority),l.setCache(this.cache),l.setPath(this.path),l.setResponseType("arraybuffer"),l.setRequestHeader(this.requestHeader),l.setWithCredentials(this.withCredentials),l.load(e,function(c){try{r.parse(c,o,function(h){t(h),r.manager.itemEnd(e)},a)}catch(h){a(h)}},n,a)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,s){let r,o={},a={},l=new TextDecoder;if(typeof e=="string")r=JSON.parse(e);else if(e instanceof ArrayBuffer)if(l.decode(new Uint8Array(e,0,4))===t0){try{o[qt.KHR_BINARY_GLTF]=new ef(e)}catch(u){s&&s(u);return}r=JSON.parse(o[qt.KHR_BINARY_GLTF].content)}else r=JSON.parse(l.decode(e));else r=e;if(r.asset===void 0||r.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let c=new lf(r,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){let u=this.pluginCallbacks[h](c);u.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[u.name]=u,o[u.name]=!0}if(r.extensionsUsed)for(let h=0;h<r.extensionsUsed.length;++h){let u=r.extensionsUsed[h],d=r.extensionsRequired||[];switch(u){case qt.KHR_MATERIALS_UNLIT:o[u]=new Od;break;case qt.KHR_DRACO_MESH_COMPRESSION:o[u]=new tf(r,this.dracoLoader);break;case qt.KHR_TEXTURE_TRANSFORM:o[u]=new nf;break;case qt.KHR_MESH_QUANTIZATION:o[u]=new sf;break;default:d.indexOf(u)>=0&&a[u]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+u+'".')}}c.setExtensions(o),c.setPlugins(a),c.parse(n,s)}parseAsync(e,t){let n=this;return new Promise(function(s,r){n.parse(e,t,s,r)})}};function nM(){let i={};return{get:function(e){return i[e]},add:function(e,t){i[e]=t},remove:function(e){delete i[e]},removeAll:function(){i={}}}}function kn(i,e,t){let n=i.json.materials[e];return n.extensions&&n.extensions[t]?n.extensions[t]:null}var qt={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DIFFUSE_ROUGHNESS:"KHR_materials_diffuse_roughness",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",KHR_MESHOPT_COMPRESSION:"KHR_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},Fd=class{constructor(e){this.parser=e,this.name=qt.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,s=t.length;n<s;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n="light:"+e,s=t.cache.get(n);if(s)return s;let r=t.json,l=((r.extensions&&r.extensions[this.name]||{}).lights||[])[e],c,h=new rt(16777215);l.color!==void 0&&h.setRGB(l.color[0],l.color[1],l.color[2],ui);let u=l.range!==void 0?l.range:0;switch(l.type){case"directional":c=new ir(h),c.target.position.set(0,0,-1),c.add(c.target);break;case"point":c=new wn(h),c.distance=u;break;case"spot":c=new Bs(h),c.distance=u,l.spot=l.spot||{},l.spot.innerConeAngle=l.spot.innerConeAngle!==void 0?l.spot.innerConeAngle:0,l.spot.outerConeAngle=l.spot.outerConeAngle!==void 0?l.spot.outerConeAngle:Math.PI/4,c.angle=l.spot.outerConeAngle,c.penumbra=1-l.spot.innerConeAngle/l.spot.outerConeAngle,c.target.position.set(0,0,-1),c.add(c.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+l.type)}return c.position.set(0,0,0),ps(c,l),l.intensity!==void 0&&(c.intensity=l.intensity),c.name=t.createUniqueName(l.name||"light_"+e),s=Promise.resolve(c),t.cache.add(n,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],a=(r.extensions&&r.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(l){return n._getNodeRef(t.cache,a,l)})}},Od=class{constructor(){this.name=qt.KHR_MATERIALS_UNLIT}getMaterialType(){return Gt}extendParams(e,t,n){let s=[];e.color=new rt(1,1,1),e.opacity=1;let r=t.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){let o=r.baseColorFactor;e.color.setRGB(o[0],o[1],o[2],ui),e.opacity=o[3]}r.baseColorTexture!==void 0&&s.push(n.assignTexture(e,"map",r.baseColorTexture,hn))}return Promise.all(s)}},Bd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},kd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatMap",n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatRoughnessMap",n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(s.push(this.parser.assignTexture(t,"clearcoatNormalMap",n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let r=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Re(r,r)}return Promise.all(s)}},zd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.diffuseRoughness=n.diffuseRoughnessFactor!==void 0?n.diffuseRoughnessFactor:0,n.diffuseRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"diffuseRoughnessMap",n.diffuseRoughnessTexture)),Promise.all(s)}},Hd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_DISPERSION}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion!==void 0?n.dispersion:0),Promise.resolve()}},Gd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceMap",n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceThicknessMap",n.iridescenceThicknessTexture)),Promise.all(s)}},Vd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_SHEEN}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(t.sheenColor=new rt(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let r=n.sheenColorFactor;t.sheenColor.setRGB(r[0],r[1],r[2],ui)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenColorMap",n.sheenColorTexture,hn)),n.sheenRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenRoughnessMap",n.sheenRoughnessTexture)),Promise.all(s)}},Wd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&s.push(this.parser.assignTexture(t,"transmissionMap",n.transmissionTexture)),Promise.all(s)}},Xd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_VOLUME}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.thickness=n.thicknessFactor!==void 0?n.thicknessFactor:0,n.thicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"thicknessMap",n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let r=n.attenuationColor||[1,1,1];return t.attenuationColor=new rt().setRGB(r[0],r[1],r[2],ui),Promise.all(s)}},qd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_IOR}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);return n===null||(t.ior=n.ior!==void 0?n.ior:1.5,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},Yd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_SPECULAR}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.specularIntensity=n.specularFactor!==void 0?n.specularFactor:1,n.specularTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularIntensityMap",n.specularTexture));let r=n.specularColorFactor||[1,1,1];return t.specularColor=new rt().setRGB(r[0],r[1],r[2],ui),n.specularColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularColorMap",n.specularColorTexture,hn)),Promise.all(s)}},Kd=class{constructor(e){this.parser=e,this.name=qt.EXT_MATERIALS_BUMP}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.bumpScale=n.bumpFactor!==void 0?n.bumpFactor:1,n.bumpTexture!==void 0&&s.push(this.parser.assignTexture(t,"bumpMap",n.bumpTexture)),Promise.all(s)}},Zd=class{constructor(e){this.parser=e,this.name=qt.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return kn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=kn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&s.push(this.parser.assignTexture(t,"anisotropyMap",n.anisotropyTexture)),Promise.all(s)}},$d=class{constructor(e){this.parser=e,this.name=qt.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,s=n.textures[e];if(!s.extensions||!s.extensions[this.name])return null;let r=s.extensions[this.name],o=t.options.ktx2Loader;if(!o){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,r.source,o)}},Jd=class{constructor(e){this.parser=e,this.name=qt.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},jd=class{constructor(e){this.parser=e,this.name=qt.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},Ih=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let s=n.extensions[this.name],r=this.parser.getDependency("buffer",s.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(a){let l=s.byteOffset||0,c=s.byteLength||0,h=s.count,u=s.byteStride,d=new Uint8Array(a,l,c);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(h,u,d,s.mode,s.filter).then(function(f){return f.buffer}):o.ready.then(function(){let f=new ArrayBuffer(h*u);return o.decodeGltfBuffer(new Uint8Array(f),h,u,d,s.mode,s.filter),f})})}else return null}},Qd=class{constructor(e){this.name=qt.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let s=t.meshes[n.mesh];for(let c of s.primitives)if(c.mode!==Li.TRIANGLES&&c.mode!==Li.TRIANGLE_STRIP&&c.mode!==Li.TRIANGLE_FAN&&c.mode!==void 0)return null;let o=n.extensions[this.name].attributes,a=[],l={};for(let c in o)a.push(this.parser.getDependency("accessor",o[c]).then(h=>(l[c]=h,l[c])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(c=>{let h=c.pop(),u=h.isGroup?h.children:[h],d=c[0].count,f=[];for(let g of u){let b=new ut,m=new F,p=new bn,y=new F(1,1,1),_=new Ri(g.geometry,g.material,d);for(let A=0;A<d;A++)l.TRANSLATION&&m.fromBufferAttribute(l.TRANSLATION,A),l.ROTATION&&p.fromBufferAttribute(l.ROTATION,A),l.SCALE&&y.fromBufferAttribute(l.SCALE,A),_.setMatrixAt(A,b.compose(m,p,y));let M=null;for(let A in l)if(A==="_COLOR_0"){let C=l[A];_.instanceColor=new Ps(C.array,C.itemSize,C.normalized)}else if(A!=="TRANSLATION"&&A!=="ROTATION"&&A!=="SCALE"){if(M===null){let v=_.geometry;M=new en,M.name=v.name;for(let T in v.attributes)M.setAttribute(T,v.attributes[T]);for(let T in v.morphAttributes)M.morphAttributes[T]=v.morphAttributes[T];v.index!==null&&M.setIndex(v.index),M.morphTargetsRelative=v.morphTargetsRelative;for(let T of v.groups)M.addGroup(T.start,T.count,T.materialIndex);v.boundingBox!==null&&(M.boundingBox=v.boundingBox.clone()),v.boundingSphere!==null&&(M.boundingSphere=v.boundingSphere.clone()),M.drawRange.start=v.drawRange.start,M.drawRange.count=v.drawRange.count,M.userData=Object.assign({},v.userData),_.geometry=M}let C=l[A];M.setAttribute(A,new Ps(C.array,C.itemSize,C.normalized))}dn.prototype.copy.call(_,g),this.parser.assignFinalMaterial(_),f.push(_)}return h.isGroup?(h.clear(),h.add(...f),h):f[0]}))}},t0="glTF",ul=12,Jm={JSON:1313821514,BIN:5130562},ef=class{constructor(e){this.name=qt.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,ul),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==t0)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let s=this.header.length-ul,r=new DataView(e,ul),o=0;for(;o<s;){let a=r.getUint32(o,!0);o+=4;let l=r.getUint32(o,!0);if(o+=4,l===Jm.JSON){let c=new Uint8Array(e,ul+o,a);this.content=n.decode(c)}else if(l===Jm.BIN){let c=ul+o;this.body=e.slice(c,c+a)}o+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},tf=class{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=qt.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,s=this.dracoLoader,r=e.extensions[this.name].bufferView,o=e.extensions[this.name].attributes,a={},l={},c={};for(let h in o){let u=of[h]||h.toLowerCase();a[u]=o[h]}for(let h in e.attributes){let u=of[h]||h.toLowerCase();if(o[h]!==void 0){let d=n.accessors[e.attributes[h]],f=Do[d.componentType];c[u]=f.name,l[u]=d.normalized===!0}}return t.getDependency("bufferView",r).then(function(h){return new Promise(function(u,d){s.decodeDracoFile(h,function(f){for(let g in f.attributes){let b=f.attributes[g],m=l[g];m!==void 0&&(b.normalized=m)}u(f)},a,c,ui,d)})})}},nf=class{constructor(){this.name=qt.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let n=Math.cos(e.rotation),s=Math.sin(e.rotation);e.matrix.set(e.repeat.x*n,e.repeat.y*s,e.offset.x,-e.repeat.x*s,e.repeat.y*n,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},sf=class{constructor(){this.name=qt.KHR_MESH_QUANTIZATION}},Lh=class extends os{constructor(e,t,n,s){super(e,t,n,s)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s*3+s;for(let o=0;o!==s;o++)t[o]=n[r+o];return t}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=a*2,c=a*3,h=s-t,u=(n-t)/h,d=u*u,f=d*u,g=e*c,b=g-c,m=-2*f+3*d,p=f-d,y=1-m,_=p-d+u;for(let M=0;M!==a;M++){let A=o[b+M+a],C=o[b+M+l]*h,v=o[g+M+a],T=o[g+M]*h;r[M]=y*A+_*C+m*v+p*T}return r}},iM=new bn,rf=class extends Lh{interpolate_(e,t,n,s){let r=super.interpolate_(e,t,n,s);return iM.fromArray(r).normalize().toArray(r),r}},Li={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},Do={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},jm={9728:Dn,9729:Xn,9984:Ic,9985:bo,9986:Cr,9987:Ii},Qm={33071:wi,33648:io,10497:Kn},Dd={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},of={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},rr={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},sM={CUBICSPLINE:void 0,LINEAR:gr,STEP:mr},Nd={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function rM(i){return i.DefaultMaterial===void 0&&(i.DefaultMaterial=new Sn({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:ls})),i.DefaultMaterial}function Lr(i,e,t){for(let n in t.extensions)i[n]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[n]=t.extensions[n])}function ps(i,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(i.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function oM(i,e,t){let n=!1,s=!1,r=!1;for(let c=0,h=e.length;c<h;c++){let u=e[c];if(u.POSITION!==void 0&&(n=!0),u.NORMAL!==void 0&&(s=!0),u.COLOR_0!==void 0&&(r=!0),n&&s&&r)break}if(!n&&!s&&!r)return Promise.resolve(i);let o=[],a=[],l=[];for(let c=0,h=e.length;c<h;c++){let u=e[c];if(n){let d=u.POSITION!==void 0?t.getDependency("accessor",u.POSITION):i.attributes.position;o.push(d)}if(s){let d=u.NORMAL!==void 0?t.getDependency("accessor",u.NORMAL):i.attributes.normal;a.push(d)}if(r){let d=u.COLOR_0!==void 0?t.getDependency("accessor",u.COLOR_0):i.attributes.color;l.push(d)}}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l)]).then(function(c){let h=c[0],u=c[1],d=c[2];return n&&(i.morphAttributes.position=h),s&&(i.morphAttributes.normal=u),r&&(i.morphAttributes.color=d),i.morphTargetsRelative=!0,i})}function aM(i,e){if(i.updateMorphTargets(),e.weights!==void 0)for(let t=0,n=e.weights.length;t<n;t++)i.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){let t=e.extras.targetNames;if(i.morphTargetInfluences.length===t.length){i.morphTargetDictionary={};for(let n=0,s=t.length;n<s;n++)i.morphTargetDictionary[t[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function lM(i){let e,t=i.extensions&&i.extensions[qt.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Ud(t.attributes):e=i.indices+":"+Ud(i.attributes)+":"+i.mode,i.targets!==void 0)for(let n=0,s=i.targets.length;n<s;n++)e+=":"+Ud(i.targets[n]);return e}function Ud(i){let e="",t=Object.keys(i).sort();for(let n=0,s=t.length;n<s;n++)e+=t[n]+":"+i[t[n]]+";";return e}function af(i){switch(i){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function cM(i){return i.search(/\.jpe?g($|\?)/i)>0||i.search(/^data\:image\/jpeg/)===0?"image/jpeg":i.search(/\.webp($|\?)/i)>0||i.search(/^data\:image\/webp/)===0?"image/webp":i.search(/\.ktx2($|\?)/i)>0||i.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}var hM=new ut,lf=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new nM,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,s=-1,r=!1,o=-1;if(typeof navigator<"u"&&typeof navigator.userAgent<"u"){let a=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(a)===!0;let l=a.match(/Version\/(\d+)/);s=n&&l?parseInt(l[1],10):-1,r=a.indexOf("Firefox")>-1,o=r?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&s<17||r&&o<98?(this.textureLoader=new Ua(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)):(this.textureLoader=new Ba(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new xo(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType("arraybuffer"),(this.options.withCredentials||this.options.crossOrigin==="use-credentials")&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,s=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(o){let a={scene:o[0][s.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:s.asset,parser:n,userData:{}};return Lr(r,a,s),ps(a,s),Promise.all(n._invokeAll(function(l){return l.afterRoot&&l.afterRoot(a)})).then(function(){for(let l of a.scenes)l.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let s=0,r=t.length;s<r;s++){let o=t[s].joints;for(let a=0,l=o.length;a<l;a++)e[o[a]].isBone=!0}for(let s=0,r=e.length;s<r;s++){let o=e[s];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(n[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let s=n.clone(),r=(o,a)=>{let l=this.associations.get(o);l!=null&&this.associations.set(a,l);for(let[c,h]of o.children.entries())r(h,a.children[c])};return r(n,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let s=e(t[n]);if(s)return s}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let s=0;s<t.length;s++){let r=e(t[s]);r&&n.push(r)}return n}getDependency(e,t){let n=e+":"+t,s=this.cache.get(n);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(r){return r.loadNode&&r.loadNode(t)});break;case"mesh":s=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(n,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(r,o){return n.getDependency(e,o)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[qt.KHR_BINARY_GLTF].body);let s=this.options;return new Promise(function(r,o){n.load(zs.resolveURL(t.uri,s.path),r,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(n){let s=t.byteLength||0,r=t.byteOffset||0;return n.slice(r,r+s)})}loadAccessor(e){let t=this,n=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){let o=Dd[s.type],a=Do[s.componentType],l=s.normalized===!0,c=new a(s.count*o);return Promise.resolve(new Ln(c,o,l))}let r=[];return s.bufferView!==void 0?r.push(this.getDependency("bufferView",s.bufferView)):r.push(null),s.sparse!==void 0&&(r.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(r).then(function(o){let a=o[0],l=Dd[s.type],c=Do[s.componentType],h=c.BYTES_PER_ELEMENT,u=h*l,d=s.byteOffset||0,f=s.bufferView!==void 0?n.bufferViews[s.bufferView].byteStride:void 0,g=s.normalized===!0,b,m;if(f&&f!==u){let p=Math.floor(d/f),y="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+p+":"+s.count,_=t.cache.get(y);_||(b=new c(a,p*f,s.count*f/h),_=new yr(b,f/h),t.cache.add(y,_)),m=new js(_,l,d%f/h,g)}else a===null?b=new c(s.count*l):b=new c(a,d,s.count*l),m=new Ln(b,l,g);if(s.sparse!==void 0){let p=Dd.SCALAR,y=Do[s.sparse.indices.componentType],_=s.sparse.indices.byteOffset||0,M=s.sparse.values.byteOffset||0,A=new y(o[1],_,s.sparse.count*p),C=new c(o[2],M,s.sparse.count*l);a!==null&&(m=new Ln(m.array.slice(),m.itemSize,m.normalized)),m.normalized=!1;for(let v=0,T=A.length;v<T;v++){let U=A[v];if(m.setX(U,C[v*l]),l>=2&&m.setY(U,C[v*l+1]),l>=3&&m.setZ(U,C[v*l+2]),l>=4&&m.setW(U,C[v*l+3]),l>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}m.normalized=g}return m})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,o=t.images[r],a=this.textureLoader;if(o.uri){let l=n.manager.getHandler(o.uri);l!==null&&(a=l)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){let s=this,r=this.json,o=r.textures[e],a=r.images[t],l=(a.uri||a.bufferView)+":"+o.sampler;if(this.textureCache[l])return this.textureCache[l];let c=this.loadImageSource(t,n).then(function(h){h.flipY=!1,h.name=o.name||a.name||"",h.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(h.name=a.uri);let d=(r.samplers||{})[o.sampler]||{};return h.magFilter=jm[d.magFilter]||Xn,h.minFilter=jm[d.minFilter]||Ii,h.wrapS=Qm[d.wrapS]||Kn,h.wrapT=Qm[d.wrapT]||Kn,h.generateMipmaps=!h.isCompressedTexture&&h.minFilter!==Dn&&h.minFilter!==Xn,s.associations.set(h,{textures:e}),h}).catch(function(){return null});return this.textureCache[l]=c,c}loadImageSource(e,t){let n=this,s=this.json,r=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(d=>d.clone());let o=s.images[e],a=self.URL||self.webkitURL,l=o.uri||"",c=!1,h;if(t.isKTX2Loader===!0&&o.bufferView!==void 0)h=n.getDependency("bufferView",o.bufferView).then(function(d){return new Promise(function(f,g){t.parse(d,f,g)})});else{if(o.bufferView!==void 0)l=n.getDependency("bufferView",o.bufferView).then(function(d){c=!0;let f=new Blob([d],{type:o.mimeType});return l=a.createObjectURL(f),l});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");h=Promise.resolve(l).then(function(d){return new Promise(function(f,g){let b=f;t.isImageBitmapLoader===!0&&(b=function(m){let p=new Zn(m);p.needsUpdate=!0,f(p)}),t.load(zs.resolveURL(d,r.path),b,void 0,g)})})}let u=h.then(function(d){return c===!0&&a.revokeObjectURL(l),ps(d,o),d.userData.mimeType=o.mimeType||cM(o.uri),d}).catch(function(d){throw console.error("THREE.GLTFLoader: Couldn't load texture",l),d});return this.sourceCache[e]=u,u}assignTexture(e,t,n,s){let r=this;return this.getDependency("texture",n.index).then(function(o){if(!o)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(o=o.clone(),o.channel=n.texCoord),r.extensions[qt.KHR_TEXTURE_TRANSFORM]){let a=n.extensions!==void 0?n.extensions[qt.KHR_TEXTURE_TRANSFORM]:void 0;if(a){let l=r.associations.get(o);o=r.extensions[qt.KHR_TEXTURE_TRANSFORM].extendTexture(o,a),r.associations.set(o,l)}}return s!==void 0&&(o.colorSpace=s),e[t]=o,o})}assignFinalMaterial(e){let t=e.geometry,n=e.material,s=t.attributes.tangent===void 0,r=t.attributes.color!==void 0,o=t.attributes.normal===void 0;if(e.isPoints){let a="PointsMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new Ci,ni.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,l.sizeAttenuation=!1,this.cache.add(a,l)),n=l}else if(e.isLine){let a="LineBasicMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new uo,ni.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,this.cache.add(a,l)),n=l}if(s||r||o){let a="ClonedMaterial:"+n.uuid+":";s&&(a+="derivative-tangents:"),r&&(a+="vertex-colors:"),o&&(a+="flat-shading:");let l=this.cache.get(a);l||(l=n.clone(),r&&(l.vertexColors=!0),o&&(l.flatShading=!0),s&&(l.normalScale&&(l.normalScale.y*=-1),l.clearcoatNormalScale&&(l.clearcoatNormalScale.y*=-1)),this.cache.add(a,l),this.associations.set(l,this.associations.get(n))),n=l}e.material=n}getMaterialType(){return Sn}loadMaterial(e){let t=this,n=this.json,s=this.extensions,r=n.materials[e],o,a={},l=r.extensions||{},c=[];if(l[qt.KHR_MATERIALS_UNLIT]){let u=s[qt.KHR_MATERIALS_UNLIT];o=u.getMaterialType(),c.push(u.extendParams(a,r,t))}else{let u=r.pbrMetallicRoughness||{};if(a.color=new rt(1,1,1),a.opacity=1,Array.isArray(u.baseColorFactor)){let d=u.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],ui),a.opacity=d[3]}u.baseColorTexture!==void 0&&c.push(t.assignTexture(a,"map",u.baseColorTexture,hn)),a.metalness=u.metallicFactor!==void 0?u.metallicFactor:1,a.roughness=u.roughnessFactor!==void 0?u.roughnessFactor:1,u.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(a,"metalnessMap",u.metallicRoughnessTexture)),c.push(t.assignTexture(a,"roughnessMap",u.metallicRoughnessTexture))),o=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(e,a)})))}r.doubleSided===!0&&(a.side=An);let h=r.alphaMode||Nd.OPAQUE;if(h===Nd.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,h===Nd.MASK&&(a.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&o!==Gt&&(c.push(t.assignTexture(a,"normalMap",r.normalTexture)),a.normalScale=new Re(1,1),r.normalTexture.scale!==void 0)){let u=r.normalTexture.scale;a.normalScale.set(u,u)}if(r.occlusionTexture!==void 0&&o!==Gt&&(c.push(t.assignTexture(a,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&o!==Gt){let u=r.emissiveFactor;a.emissive=new rt().setRGB(u[0],u[1],u[2],ui)}return r.emissiveTexture!==void 0&&o!==Gt&&c.push(t.assignTexture(a,"emissiveMap",r.emissiveTexture,hn)),Promise.all(c).then(function(){let u=new o(a);return r.name&&(u.name=r.name),ps(u,r),t.associations.set(u,{materials:e}),r.extensions&&Lr(s,u,r),u})}createUniqueName(e){let t=Mn.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,n=this.extensions,s=this.primitiveCache;function r(a){return n[qt.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,t).then(function(l){return e0(l,a,t)})}let o=[];for(let a=0,l=e.length;a<l;a++){let c=e[a],h=lM(c),u=s[h];if(u)o.push(u.promise);else{let d;c.extensions&&c.extensions[qt.KHR_DRACO_MESH_COMPRESSION]?d=r(c):d=e0(new en,c,t),c.mode===Li.TRIANGLE_STRIP?d=d.then(f=>Ld(f,el)):c.mode===Li.TRIANGLE_FAN&&(d=d.then(f=>Ld(f,To))),s[h]={primitive:c,promise:d},o.push(d)}}return Promise.all(o)}loadMesh(e){let t=this,n=this.json,s=this.extensions,r=n.meshes[e],o=r.primitives,a=[];for(let l=0,c=o.length;l<c;l++){let h=o[l].material===void 0?rM(this.cache):this.getDependency("material",o[l].material);a.push(h)}return a.push(t.loadGeometries(o)),Promise.all(a).then(async function(l){let c=l.slice(0,l.length-1),h=l[l.length-1],u=[];for(let f=0,g=h.length;f<g;f++){let b=h[f],m=o[f],p,y=c[f];if(m.mode===Li.TRIANGLES||m.mode===Li.TRIANGLE_STRIP||m.mode===Li.TRIANGLE_FAN||m.mode===void 0){let _=r.isSkinnedMesh===!0,M=b.hasAttribute("skinIndex")&&b.hasAttribute("skinWeight");_&&M===!1&&console.warn("THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled."),p=_&&M?new pa(b,y):new me(b,y),p.isSkinnedMesh===!0&&p.normalizeSkinWeights()}else if(m.mode===Li.LINES)p=new ga(b,y);else if(m.mode===Li.LINE_STRIP)p=new vr(b,y);else if(m.mode===Li.LINE_LOOP)p=new xa(b,y);else if(m.mode===Li.POINTS)p=new Xi(b,y);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+m.mode);Object.keys(p.geometry.morphAttributes).length>0&&aM(p,r),p.name=t.createUniqueName(r.name||"mesh_"+e),ps(p,r),m.extensions&&Lr(s,p,m),t.assignFinalMaterial(p),u.push(p)}for(let f=0,g=u.length;f<g;f++)t.associations.set(u[f],{meshes:e,primitives:f});if(u.length===1)return r.extensions&&Lr(s,u[0],r),u[0];let d=new yt;r.extensions&&Lr(s,d,r),t.associations.set(d,{meshes:e});for(let f=0,g=u.length;f<g;f++)d.add(u[f]);return d})}loadCamera(e){let t,n=this.json.cameras[e],s=n[n.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?t=new Wn(gh.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):n.type==="orthographic"&&(t=new ks(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),ps(t,n),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],n=[];for(let s=0,r=t.joints.length;s<r;s++)n.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",t.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(s){let r=s.pop(),o=s,a=[],l=[];for(let c=0,h=o.length;c<h;c++){let u=o[c];if(u){a.push(u);let d=new ut;r!==null&&d.fromArray(r.array,c*16),l.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[c])}return new ma(a,l)})}loadAnimation(e){let t=this.json,n=this,s=t.animations[e],r=s.name?s.name:"animation_"+e,o=[],a=[],l=[],c=[],h=[];for(let u=0,d=s.channels.length;u<d;u++){let f=s.channels[u],g=s.samplers[f.sampler],b=f.target,m=b.node,p=s.parameters!==void 0?s.parameters[g.input]:g.input,y=s.parameters!==void 0?s.parameters[g.output]:g.output;b.node!==void 0&&(o.push(this.getDependency("node",m)),a.push(this.getDependency("accessor",p)),l.push(this.getDependency("accessor",y)),c.push(g),h.push(b))}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l),Promise.all(c),Promise.all(h)]).then(function(u){let d=u[0],f=u[1],g=u[2],b=u[3],m=u[4],p=[];for(let _=0,M=d.length;_<M;_++){let A=d[_],C=f[_],v=g[_],T=b[_],U=m[_];if(A===void 0)continue;A.updateMatrix&&A.updateMatrix();let S=n._createAnimationTracks(A,C,v,T,U);if(S)for(let P=0;P<S.length;P++)p.push(S[P])}let y=new Na(r,void 0,p);return ps(y,s),y})}createNodeMesh(e){let t=this.json,n=this,s=t.nodes[e];return s.mesh===void 0?null:n.getDependency("mesh",s.mesh).then(function(r){let o=n._getNodeRef(n.meshCache,s.mesh,r);return s.weights!==void 0&&o.traverse(function(a){if(a.isMesh)for(let l=0,c=s.weights.length;l<c;l++)a.morphTargetInfluences[l]=s.weights[l]}),o})}loadNode(e){let t=this.json,n=this,s=t.nodes[e],r=n._loadNodeShallow(e),o=[],a=s.children||[];for(let c=0,h=a.length;c<h;c++)o.push(n.getDependency("node",a[c]));let l=s.skin===void 0?Promise.resolve(null):n.getDependency("skin",s.skin);return Promise.all([r,Promise.all(o),l]).then(function(c){let h=c[0],u=c[1],d=c[2];d!==null&&h.traverse(function(f){f.isSkinnedMesh&&f.bind(d,hM)});for(let f=0,g=u.length;f<g;f++)h.add(u[f]);if(h.userData.pivot!==void 0&&u.length>0){let f=h.userData.pivot,g=u[0];h.pivot=new F().fromArray(f),h.position.x-=f[0],h.position.y-=f[1],h.position.z-=f[2],g.position.set(0,0,0),delete h.userData.pivot}return h})}_loadNodeShallow(e){let t=this.json,n=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let r=t.nodes[e],o=r.name?s.createUniqueName(r.name):"",a=[],l=s._invokeOne(function(c){return c.createNodeMesh&&c.createNodeMesh(e)});return l&&a.push(l),r.camera!==void 0&&a.push(s.getDependency("camera",r.camera).then(function(c){return s._getNodeRef(s.cameraCache,r.camera,c)})),s._invokeAll(function(c){return c.createNodeAttachment&&c.createNodeAttachment(e)}).forEach(function(c){a.push(c)}),this.nodeCache[e]=Promise.all(a).then(function(c){let h;if(r.isBone===!0?h=new ho:c.length>1?h=new yt:c.length===1?h=c[0]:h=new dn,h!==c[0])for(let u=0,d=c.length;u<d;u++)h.add(c[u]);if(r.name&&(h.userData.name=r.name,h.name=o),ps(h,r),r.extensions&&Lr(n,h,r),r.matrix!==void 0){let u=new ut;u.fromArray(r.matrix),h.applyMatrix4(u)}else r.translation!==void 0&&h.position.fromArray(r.translation),r.rotation!==void 0&&h.quaternion.fromArray(r.rotation),r.scale!==void 0&&h.scale.fromArray(r.scale);if(!s.associations.has(h))s.associations.set(h,{});else if(r.mesh!==void 0&&s.meshCache.refs[r.mesh]>1){let u=s.associations.get(h);s.associations.set(h,{...u})}return s.associations.get(h).nodes=e,h}),this.nodeCache[e]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],s=this,r=new yt;n.name&&(r.name=s.createUniqueName(n.name)),ps(r,n),n.extensions&&Lr(t,r,n);let o=n.nodes||[],a=[];for(let l=0,c=o.length;l<c;l++)a.push(s.getDependency("node",o[l]));return Promise.all(a).then(function(l){for(let h=0,u=l.length;h<u;h++){let d=l[h];d.parent!==null?r.add(Zm(d)):r.add(d)}let c=h=>{let u=new Map;for(let[d,f]of s.associations)(d instanceof ni||d instanceof Zn)&&u.set(d,f);return h.traverse(d=>{let f=s.associations.get(d);f!=null&&u.set(d,f)}),u};return s.associations=c(r),r})}_createAnimationTracks(e,t,n,s,r){let o=[],a=e.name?e.name:e.uuid,l=[];function c(f){f.morphTargetInfluences&&l.push(f.name?f.name:f.uuid)}rr[r.path]===rr.weights?(c(e),e.isGroup&&e.children.forEach(c)):l.push(a);let h;switch(rr[r.path]){case rr.weights:h=Us;break;case rr.rotation:h=Fs;break;case rr.translation:case rr.scale:h=nr;break;default:switch(n.itemSize){case 1:h=Us;break;case 2:case 3:default:h=nr;break}break}let u=s.interpolation!==void 0?sM[s.interpolation]:gr,d=this._getArrayFromAccessor(n);for(let f=0,g=l.length;f<g;f++){let b=new h(l[f]+"."+rr[r.path],t.array,d,u);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(b),o.push(b)}return o}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let n=af(t.constructor),s=new Float32Array(t.length);for(let r=0,o=t.length;r<o;r++)s[r]=t[r]*n;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(n){let s=this instanceof Fs?rf:Lh;return new s(this.times,this.values,this.getValueSize()/3,n)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function uM(i,e,t){let n=e.attributes,s=new $n;if(n.POSITION!==void 0){let a=t.json.accessors[n.POSITION],l=a.min,c=a.max;if(l!==void 0&&c!==void 0){if(s.set(new F(l[0],l[1],l[2]),new F(c[0],c[1],c[2])),a.normalized){let h=af(Do[a.componentType]);s.min.multiplyScalar(h),s.max.multiplyScalar(h)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let r=e.targets;if(r!==void 0){let a=new F,l=new F;for(let c=0,h=r.length;c<h;c++){let u=r[c];if(u.POSITION!==void 0){let d=t.json.accessors[u.POSITION],f=d.min,g=d.max;if(f!==void 0&&g!==void 0){if(l.setX(Math.max(Math.abs(f[0]),Math.abs(g[0]))),l.setY(Math.max(Math.abs(f[1]),Math.abs(g[1]))),l.setZ(Math.max(Math.abs(f[2]),Math.abs(g[2]))),d.normalized){let b=af(Do[d.componentType]);l.multiplyScalar(b)}a.max(l)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(a)}i.boundingBox=s;let o=new mi;s.getCenter(o.center),o.radius=s.min.distanceTo(s.max)/2,i.boundingSphere=o}function e0(i,e,t){let n=e.attributes,s=[];function r(o,a){return t.getDependency("accessor",o).then(function(l){i.setAttribute(a,l)})}for(let o in n){let a=of[o]||o.toLowerCase();a in i.attributes||s.push(r(n[o],a))}if(e.indices!==void 0&&!i.index){let o=t.getDependency("accessor",e.indices).then(function(a){i.setIndex(a)});s.push(o)}return zt.workingColorSpace!==ui&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${zt.workingColorSpace}" not supported.`),ps(i,e),uM(i,e,t),Promise.all(s).then(function(){return e.targets!==void 0?oM(i,e.targets,t):i})}var nn=(i,e)=>i+Math.random()*(e-i);function gn(i,e){let t=document.createElement("canvas");return t.width=i,t.height=e,t}function fn(i,e,t=!0){let n=new di(i);return t&&(n.colorSpace=hn),n.anisotropy=8,e&&(n.wrapS=n.wrapT=Kn,n.repeat.set(e[0],e[1])),n}function or(i,e,t,n){let s=i.getImageData(0,0,e,t),r=s.data;for(let o=0;o<r.length;o+=4){let a=(Math.random()-.5)*n;r[o]+=a,r[o+1]+=a,r[o+2]+=a}i.putImageData(s,0,0)}var on=i=>new Sn(i),Nr=.775,dM=-2.1,No=6,Di=3,Dr=4.5,Uo=-.25,Wt={x:-2.25,y:1.62,z:-2.5,w:1.3,h:1.4};function n0(i,{mobile:e}){let t=[],n={},s=(K,Ee,We,Je,dt,it,Rt,Jt=i)=>{let Ht=new me(new Tt(K,Ee,We),Je);return Ht.position.set(dt,it,Rt),Jt.add(Ht),Ht},r=(K,Ee,We,Je,dt,it,Rt,Jt=i,Ht=24)=>{let bt=new me(new Bt(K,Ee,We,Ht),Je);return bt.position.set(dt,it,Rt),Jt.add(bt),bt},o=(()=>{let K=gn(64,64),Ee=K.getContext("2d"),We=Ee.createRadialGradient(32,32,2,32,32,32);return We.addColorStop(0,"rgba(0,0,0,.65)"),We.addColorStop(1,"rgba(0,0,0,0)"),Ee.fillStyle=We,Ee.fillRect(0,0,64,64),fn(K)})(),a=new Gt({map:o,transparent:!0,depthWrite:!1,fog:!1}),l=(K,Ee,We,Je,dt=.003)=>{let it=new me(new Zt(We,Je),a);it.rotation.x=-Math.PI/2,it.position.set(K,dt,Ee),it.userData.noCast=!0,i.add(it)},c=gn(1024,1024),h=gn(1024,1024);{let K=c.getContext("2d");K.fillStyle="#3d3f44",K.fillRect(0,0,1024,1024);for(let We=0;We<900;We++){let Je=nn(0,1024),dt=nn(0,1024),it=nn(20,120),Rt=K.createRadialGradient(Je,dt,0,Je,dt,it),Jt=nn(-1,1);Rt.addColorStop(0,Jt>0?"rgba(255,255,255,.025)":"rgba(0,0,0,.035)"),Rt.addColorStop(1,"rgba(0,0,0,0)"),K.fillStyle=Rt,K.fillRect(Je-it,dt-it,it*2,it*2)}or(K,1024,1024,7);let Ee=h.getContext("2d");Ee.fillStyle="#bdbdbd",Ee.fillRect(0,0,1024,1024),or(Ee,1024,1024,70)}n.wall=on({map:fn(c,[2,1]),roughnessMap:fn(h,[2,1],!1),roughness:.92,bumpMap:fn(h,[2,1],!1),bumpScale:.25});let u=gn(1024,1024),d=gn(1024,1024);{let K=u.getContext("2d"),Ee=d.getContext("2d"),We=1024/8;for(let Je=0;Je<8;Je++){let dt=-nn(0,400);for(;dt<1024;){let it=nn(300,700),Rt=[nn(88,118),nn(58,78),nn(36,50)];K.fillStyle=`rgb(${Rt[0]|0},${Rt[1]|0},${Rt[2]|0})`,K.fillRect(dt,Je*We,it,We);for(let Jt=0;Jt<26;Jt++){K.strokeStyle=`rgba(${nn(30,60)|0},${nn(18,35)|0},10,${nn(.08,.3)})`,K.lineWidth=nn(.6,2.2),K.beginPath();let Ht=Je*We+nn(0,We);K.moveTo(dt,Ht);for(let bt=dt;bt<=dt+it;bt+=40)Ht+=nn(-1.5,1.5),K.lineTo(bt,Ht);K.stroke()}Math.random()<.35&&(K.fillStyle="rgba(40,22,10,.35)",K.beginPath(),K.ellipse(dt+nn(40,it-40),Je*We+nn(20,We-20),nn(4,9),nn(2,5),0,0,7),K.fill()),Ee.fillStyle=`rgb(${nn(90,150)|0},${nn(90,150)|0},${nn(90,150)|0})`,Ee.fillRect(dt,Je*We,it,We),K.fillStyle="rgba(10,6,3,.85)",K.fillRect(dt,Je*We,2,We),Ee.fillStyle="#fff",Ee.fillRect(dt,Je*We,2,We),dt+=it}K.fillStyle="rgba(10,6,3,.85)",K.fillRect(0,Je*We,1024,2),Ee.fillStyle="#fff",Ee.fillRect(0,Je*We,1024,2)}or(K,1024,1024,10),or(Ee,1024,1024,40)}let f=fn(u,[2.2,1.6]);n.carp=on({map:f,roughnessMap:fn(d,[2.2,1.6],!1),roughness:.75,bumpMap:fn(d,[2.2,1.6],!1),bumpScale:-.6,envMapIntensity:1.2});let g=gn(512,256);{let K=g.getContext("2d");K.fillStyle="#5a3a24",K.fillRect(0,0,512,256);for(let Ee=0;Ee<70;Ee++){K.strokeStyle=`rgba(${nn(20,40)|0},${nn(10,20)|0},5,${nn(.15,.45)})`,K.lineWidth=nn(1,3),K.beginPath();let We=nn(0,256);K.moveTo(0,We);for(let Je=0;Je<=512;Je+=32)We+=nn(-2,2),K.lineTo(Je,We);K.stroke()}or(K,512,256,12)}let b=fn(g);n.wood=on({map:b,bumpMap:b,bumpScale:.6,roughness:.5}),n.beige=new tn({color:14274486,roughness:.5,clearcoat:.25,clearcoatRoughness:.5}),n.beigeDark=on({color:12168853,roughness:.6}),n.black=on({color:1447446,roughness:.45}),n.metal=on({color:10133672,metalness:.9,roughness:.3});let m=new me(new Zt(No,Dr),n.carp);m.rotation.x=-Math.PI/2,m.position.set(0,0,Uo),i.add(m);let p=new me(new Zt(No,Dr),on({color:14210252,roughness:.95}));p.rotation.x=Math.PI/2,p.position.set(0,Di,Uo),i.add(p);let y=new me(new Zt(Dr,Di),n.wall);y.rotation.y=-Math.PI/2,y.position.set(3,Di/2,Uo),i.add(y);let _=new me(new Zt(No,Di),n.wall);_.rotation.y=Math.PI,_.position.set(0,Di/2,2),i.add(_),[m,p,y,_].forEach(K=>{K.receiveShadow=!0,K.userData.noCast=!0});let M=on({color:15131352,roughness:.5}),A=-2.5,C=Wt.x-Wt.w/2,v=Wt.x+Wt.w/2,T=Wt.y-Wt.h/2,U=Wt.y+Wt.h/2;[[No,T,0,T/2],[No,Di-U,0,(Di+U)/2],[C+3,Wt.h,(C-3)/2,Wt.y],[3-v,Wt.h,(3+v)/2,Wt.y]].forEach(([K,Ee,We,Je])=>{let dt=s(K,Ee,.1,n.wall,We,Je,A-.05);dt.castShadow=dt.receiveShadow=!0}),[[Wt.w+.1,.06,.12,Wt.x,T,A],[Wt.w+.1,.06,.12,Wt.x,U,A],[.06,Wt.h,.12,C,Wt.y,A],[.06,Wt.h,.12,v,Wt.y,A],[Wt.w,.035,.05,Wt.x,Wt.y-Wt.h*.18,A+.02]].forEach(K=>s(...K.slice(0,3),M,...K.slice(3))),s(Wt.w+.2,.03,.2,M,Wt.x,T-.02,A+.1);let S=on({color:13617336,roughness:.6});s(No,.1,.02,S,0,.05,-2.49).userData.noCast=!0,s(.02,.1,Dr,S,2.99,.05,Uo).userData.noCast=!0;let P=on({color:14999764,roughness:.55,side:An}),R=new yt;R.position.set(Wt.x,U-.02,A+.06),i.add(R);for(let K=0;K<18;K++){let Ee=s(Wt.w-.05,.005,.045,P,0,-.04-K*.074,0,R);Ee.rotation.x=.9,Ee.userData.action="blinds"}s(Wt.w,.04,.06,M,Wt.x,U-.01,A+.06).userData.action="blinds";let z=new me(new Zt(Wt.w,Wt.h),new tn({color:16777215,roughness:.02,metalness:0,transparent:!0,opacity:.035,envMapIntensity:.12,depthWrite:!1}));z.position.set(Wt.x,Wt.y,A+.005),z.userData={noCast:!0,action:"window"},i.add(z),t.push(z),t.push(R);let N={w:Dr,h:Di,cw:e?1536:2048,ch:e?1024:1365},V=gn(N.cw,N.ch),j=gn(N.cw/2,N.ch/2);fM(V,j);let Y=fn(V),ye=fn(j,null,!1),Q=new me(new Zt(Dr,Di),on({map:Y,roughness:.92,bumpMap:ye,bumpScale:1.15}));Q.rotation.y=Math.PI/2,Q.position.set(-3,Di/2,Uo),Q.receiveShadow=!0,Q.userData.noCast=!0,i.add(Q);let fe=gn(N.cw,N.ch),he=fn(fe),Me=new me(new Zt(Dr,Di),new tn({map:he,emissiveMap:he,emissive:16777215,emissiveIntensity:.11,bumpMap:ye,bumpScale:1.05,transparent:!0,roughness:.55,clearcoat:.28,clearcoatRoughness:.25,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2}));Me.rotation.y=Math.PI/2,Me.position.set(-2.995,Di/2,Uo),Me.receiveShadow=!0,Me.userData={noCast:!0,action:"wall"},i.add(Me);let Le=Nr,pe=dM;s(1.9,.035,.8,n.wood,0,Le-.0175,pe),[[-.9,-.36],[.9,-.36],[-.9,.36],[.9,.36]].forEach(([K,Ee])=>s(.05,Le-.035,.05,n.wood,K,(Le-.035)/2,pe+Ee)),s(.45,.5,.72,n.wood,-.67,.5,pe),s(.4,.2,.01,n.wood,-.67,.38,pe+.365),s(.12,.015,.02,n.metal,-.67,.42,pe+.375);let Pe=new yt;Pe.position.set(-.67,.62,pe+.365),i.add(Pe),s(.4,.2,.01,n.wood,0,0,0,Pe),s(.12,.015,.02,n.metal,0,.04,.01,Pe);let Be=on({color:2759698,roughness:.9});s(.38,.008,.62,Be,0,-.085,-.31,Pe),s(.008,.15,.62,Be,-.186,-.015,-.31,Pe),s(.008,.15,.62,Be,.186,-.015,-.31,Pe),s(.38,.15,.008,Be,0,-.015,-.62,Pe),Pe.traverse(K=>K.userData.action="drawer"),t.push(Pe),l(0,pe,2.4,1.3);let Ne=new yt;Ne.position.set(0,Le,-2.18),i.add(Ne),r(.13,.15,.02,n.beige,0,.01,0,Ne,32),s(.1,.05,.1,n.beige,0,.04,0,Ne),s(.47,.41,.09,n.beige,0,.27,.175,Ne);let Ce=new Tt(.43,.37,.34);{let K=Ce.attributes.position;for(let Ee=0;Ee<K.count;Ee++)K.getZ(Ee)<0&&(K.setX(Ee,K.getX(Ee)*.62),K.setY(Ee,K.getY(Ee)*.64+.02));Ce.computeVertexNormals()}let Ge=new me(Ce,n.beige);Ge.position.set(0,.26,-.04),Ne.add(Ge);for(let K=0;K<8;K++)s(.2,.006,.004,n.beigeDark,0,.37,-.05-K*.018,Ne).rotation.x=-.2;let ct=on({color:4867645,roughness:.7});s(.39,.02,.01,ct,0,.418,.222,Ne),s(.39,.02,.01,ct,0,.122,.222,Ne),s(.02,.3,.01,ct,-.185,.27,.222,Ne),s(.02,.3,.01,ct,.185,.27,.222,Ne);let Ze=.35,ft=.265,et=new Zt(Ze,ft,24,18);{let K=et.attributes.position;for(let Ee=0;Ee<K.count;Ee++){let We=K.getX(Ee)/(Ze/2),Je=K.getY(Ee)/(ft/2);K.setZ(Ee,.012*(1-We*We*.6)*(1-Je*Je*.6))}et.computeVertexNormals()}let Se=gn(640,480),te=fn(Se),x=new me(et,new Gt({map:te}));x.position.set(0,.27,.214),Ne.add(x);let Ae=new me(et,new tn({color:1053720,roughness:.04,envMapIntensity:1.6,transparent:!0,opacity:.2,clearcoat:1}));Ae.position.set(0,.27,.216),Ae.userData.noCast=!0,Ne.add(Ae);let q=gn(256,48);{let K=q.getContext("2d");K.fillStyle="#d9cfb6",K.fillRect(0,0,256,48),K.fillStyle="#6b6455",K.font='bold 30px "Arial Black",Arial',K.fillText("n0ise",8,36),K.font="14px Arial",K.fillText('SyncView 17"',140,32)}let ve=new me(new Zt(.12,.0225),on({map:fn(q),roughness:.6}));ve.position.set(-.1,.095,.2205),Ne.add(ve),s(.025,.018,.01,n.beigeDark,.17,.095,.222,Ne);let Ie=new Gt({color:3348992}),ot=new me(new Tn(.0045,10,10),Ie);ot.position.set(.135,.095,.222),Ne.add(ot);let tt=gn(64,64);{let K=tt.getContext("2d");K.fillStyle="#ffe96b",K.fillRect(0,0,64,64),K.fillStyle="#334",K.font="bold 14px Comic Sans MS, cursive",K.fillText("brb",14,28),K.fillText("\u263A",24,50)}let ke=new me(new Zt(.055,.055),on({map:fn(tt),roughness:.9,side:An}));ke.position.set(.215,.39,.2215),ke.rotation.z=-.15,Ne.add(ke),Ne.traverse(K=>K.userData.action="monitor"),t.push(Ne);let W=new F;Ne.updateMatrixWorld(!0),x.getWorldPosition(W),W.z+=.012;let Mt=new wn(10471679,0,2.6,2);Mt.position.copy(W).add(new F(0,0,.25)),i.add(Mt);let gt=new yt;gt.position.set(0,Le,-1.84),i.add(gt),s(.42,.02,.15,n.beige,0,.01,0,gt).rotation.x=.06;let St=new Ri(new Tt(.021,.01,.021),on({color:15261900,roughness:.6}),90);{let K=new ut,Ee=0;for(let We=0;We<5;We++)for(let Je=0;Je<18;Je++)K.makeTranslation(-.19+Je*.0225,.025-We*.0013,-.045+We*.024),St.setMatrixAt(Ee++,K)}gt.add(St),gt.traverse(K=>K.userData.action="keyboard"),t.push(gt),s(.26,.003,.21,on({color:1710666,roughness:1}),.36,Le+.0015,-1.86);let Te=new me(new Tn(.03,16,12),n.beige);Te.scale.set(1,.55,1.6),Te.position.set(.36,Le+.012,-1.86),i.add(Te),s(.2,.46,.46,n.beige,.62,.23,-2.15),l(.62,-2.15,.6,.7),[.38,.33].forEach(K=>s(.16,.035,.01,n.beigeDark,.62,K,-1.917)),s(.1,.008,.01,n.black,.62,.27,-1.917);let xt=new me(new Tn(.005,8,8),new Gt({color:3407718}));xt.position.set(.68,.12,-1.917),i.add(xt),[-.36,.36].forEach(K=>{s(.1,.17,.11,n.beige,K,Le+.085,-2.1);let Ee=r(.03,.03,.01,n.black,K,Le+.1,-2.044);Ee.rotation.x=Math.PI/2;let We=r(.014,.014,.01,n.black,K,Le+.035,-2.044,i,16);We.rotation.x=Math.PI/2}),i.add(new me(new tr(new Ls([new F(0,Le+.12,-2.36),new F(.1,Le+.02,-2.46),new F(.4,Le-.02,-2.48),new F(.55,.4,-2.45),new F(.62,.2,-2.38)]),40,.006,6),n.black));let Qe=new tn({color:9048096,metalness:.5,roughness:.3,clearcoat:.6}),$e=new yt;$e.position.set(-.72,Le,-2.22),i.add($e),r(.07,.08,.02,Qe,0,.01,0,$e),r(.008,.008,.32,n.metal,0,.17,.03,$e,8).rotation.x=.2;let O=r(.008,.008,.26,n.metal,.06,.38,.12,$e,8);O.rotation.z=-1,O.rotation.x=.3;let w=new me(new Is(.08,.13,24,1,!0),new Sn({color:9048096,metalness:.6,roughness:.35,side:An}));w.position.set(.17,.42,.18),w.rotation.set(.35,0,.7),$e.add(w),w.userData.noCast=!0;let re=new Gt({color:16769704});re.color.multiplyScalar(3);let we=new me(new Tn(.025,12,12),re);we.position.set(.16,.4,.18),$e.add(we),we.userData.noCast=!0;let be=new Bs(16756838,9,4.5,.75,.55,2);be.position.set(-.56,Le+.39,-2.04),be.target.position.set(-.2,Le,-1.85),i.add(be,be.target),be.castShadow=!0,be.shadow.mapSize.set(e?512:1024,e?512:1024),be.shadow.bias=-5e-4,be.shadow.normalBias=.02,be.shadow.camera.near=.05,be.shadow.radius=4;let Fe=new wn(16751189,.6,3,2);Fe.position.set(-.55,Le+.5,-2),i.add(Fe),$e.traverse(K=>K.userData.action="lamp"),t.push($e);let De=new yt;De.position.set(.76,Le,-2.3),i.add(De);let _e=on({color:12172484,metalness:1,roughness:.2});r(.035,.06,.09,_e,0,.045,0,De),r(.02,.034,.05,_e,0,.3,0,De);let H=new me(new Bt(.034,.05,.2,24,1,!0),new Gt({color:6950746,transparent:!0,opacity:.55,side:An}));H.position.y=.19,H.userData.noCast=!0,De.add(H);let J=new Gt({color:new rt(16734762).multiplyScalar(1.8)}),D=[0,1,2,3].map(K=>{let Ee=new me(new Tn(.016+K*.003,14,12),J);return De.add(Ee),Ee.userData={ph:K*1.7,sp:.25+K*.07,noCast:!0},Ee}),X=new wn(16726650,.9,2.2,2);X.position.set(.76,Le+.2,-2.15),i.add(X);let $=new yt;$.position.set(.56,Le,-1.86),i.add($);{let K=new tn({color:1381653,roughness:.25,clearcoat:.8});r(.035,.032,.09,K,0,.045,0,$);let Ee=new me(new Ds(.025,.007,8,16,Math.PI),K);Ee.position.set(.035,.05,0),Ee.rotation.z=-Math.PI/2,$.add(Ee);let We=r(.031,.031,.002,new tn({color:1707269,roughness:.05,clearcoat:1}),0,.075,0,$);We.userData.noCast=!0}for(let K=0;K<9;K++)r(.06,.06,.0025,on({color:K%3?13620960:15263999,metalness:.8,roughness:.15}),-.42,Le+.002+K*.0028,-2.28,i,32);r(.006,.006,.1,n.black,-.42,Le+.05,-2.28,i,8),[0,1,2].forEach(K=>{let Ee=s(.14,.012,.125,on({color:[1928090,11545178,14211288][K],roughness:.5}),-.28,Le+.006+K*.012,-1.9);Ee.rotation.y=.2+K*.15}),s(.3,.08,.18,on({color:1381658,roughness:.4}),-.15,.04,-2.25),s(.28,.03,.2,on({color:1118481,roughness:.5}),-.15,.095,-2.25);let ge=new yt;ge.position.set(.25,0,-1.2),ge.rotation.y=-.35,i.add(ge);let ce=on({color:1776934,roughness:.95});r(.24,.24,.07,ce,0,.48,0,ge,28),r(.025,.025,.38,n.metal,0,.25,0,ge,10);for(let K=0;K<5;K++){let Ee=s(.3,.025,.04,n.black,0,.05,0,ge);Ee.rotation.y=K*Math.PI*2/5,Ee.translateX(.15)}let oe=s(.42,.5,.06,ce,0,.85,.22,ge);oe.rotation.x=-.12,s(.04,.3,.03,n.metal,0,.6,.24,ge),l(.25,-1.2,.8,.8),ge.traverse(K=>{K.userData.action="chair"}),t.push(ge),s(.24,.025,1.3,n.wood,2.87,1.3,-1.2),s(.24,.025,1.3,n.wood,2.87,1.72,-1.2);{let K=new Ri(new Tt(.12,.125,.011),on({roughness:.4}),56),Ee=new ut,We=new rt;for(let Je=0;Je<56;Je++){let dt=Je<30?0:1,it=dt?Je-30:Je;Ee.makeTranslation(2.88,(dt?1.733:1.313)+.0625,-1.8+it*.0125+(dt?.15:0)),K.setMatrixAt(Je,Ee),We.setHSL(Math.random(),.6,nn(.25,.6)),K.setColorAt(Je,We)}i.add(K)}let E=gn(512,512);{let K=E.getContext("2d");K.fillStyle="#cfc6b4",K.fillRect(0,0,512,512),["#2c2a28","#8a6a4a","#2c2a28"].forEach((Ee,We)=>{K.strokeStyle=Ee,K.lineWidth=[10,4,10][We],K.beginPath(),K.arc(256,256,226-We*14,0,7),K.stroke()});for(let Ee=0;Ee<6;Ee++)K.strokeStyle=Ee%2?"#8a6a4a":"#2c2a28",K.lineWidth=6,K.beginPath(),K.arc(256,256,120-Ee*16,0,7),K.stroke();for(let Ee=0;Ee<512;Ee+=3)K.fillStyle=`rgba(0,0,0,${.04+Math.random()*.05})`,K.fillRect(0,Ee,512,1);or(K,512,512,26)}let B=fn(E),k=new me(new rs(1.1,64),on({map:B,bumpMap:B,bumpScale:1,roughness:1}));k.rotation.x=-Math.PI/2,k.position.set(.3,.004,-.8),k.receiveShadow=!0,k.userData.noCast=!0,i.add(k);for(let K of[-1,1]){let Ee=K*.765;s(.41,.022,.11,n.wood,Ee,1.505,-2.445),s(.41,.032,.012,n.black,Ee,1.521,-2.394);let We=K<0?"#ff632e":"#89ced0",Je=K<0?"#241828":"#14282d",dt=gn(512,512),it=dt.getContext("2d");it.fillStyle=Je,it.fillRect(0,0,512,512),it.strokeStyle=We,it.lineWidth=5;for(let Ht=0;Ht<23;Ht++)it.beginPath(),it.ellipse(256+75*Math.sin(Ht*.24),205,185-Ht*5,145-Ht*4,Ht*.14,0,Math.PI*2),it.stroke();it.fillStyle="#fff3cf",it.font="bold 67px sans-serif",it.fillText(K<0?"OFF AXIS":"RIPTIDE",23,453),it.font="20px monospace",it.fillText("N0ISE RECORDS   /   33 RPM",28,486),or(it,512,512,25);let Rt=r(.146,.146,.005,n.black,Ee+K*.052,1.673,-2.463);Rt.rotation.x=Math.PI/2-.11;let Jt=s(.305,.305,.009,on({map:fn(dt),roughness:.68}),Ee-K*.034,1.67,-2.445);Jt.rotation.x=-.11}for(let K of[0,.023]){let Ee=new Ls([[.32,1.65],[.36,1.43],[.34,1.22],[.26,.81]].map(([We,Je])=>new F(We+K,Je,-2.476)));i.add(new me(new tr(Ee,20,.005,6),n.black))}s(1.35,.036,.24,n.wood,2.29,1.41,-2.38);for(let K=0;K<18;K++){let Ee=.21+.085*Math.abs(Math.sin(K*17));s(.038,Ee,.16,on({color:[9455412,12884827,2632240,4285285,14537390][K%5]}),1.72+K*.04,1.428+Ee/2,-2.38)}let ae=[{w:.6,h:.85,pos:[-1.32,1.9,-2.485],ry:0,rz:.03},{w:.62,h:.88,pos:[1.36,1.86,-2.485],ry:0,rz:-.025},{w:.7,h:1,pos:[2.985,1.72,.15],ry:-Math.PI/2,rz:.015},{w:.44,h:.3,pos:[2.68,1.71,-2.485],ry:0,rz:-.04}].map((K,Ee)=>{let Je=Math.round(512*K.h/K.w),dt=gn(512,Je);cf(Ee,dt.getContext("2d"),512,Je);let it=fn(dt),Rt=new me(new Zt(K.w,K.h),on({map:it,roughness:.75}));Rt.position.set(...K.pos),Rt.rotation.set(0,K.ry,K.rz),Rt.receiveShadow=!0,Rt.userData={action:"poster",idx:Ee,noCast:!0},i.add(Rt);let Jt=on({color:16117968,transparent:!0,opacity:.7,roughness:.8});return[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([Ht,bt])=>{let G=new me(new Zt(.07,.025),Jt);G.position.set(Ht*K.w/2*.92,bt*K.h/2*.95,.002),G.rotation.z=Ht*bt*.6,G.userData={action:"poster",idx:Ee,noCast:!0},Rt.add(G)}),t.push(Rt),{mesh:Rt,canvas:dt,tex:it,i:Ee}}),le=new yt;le.position.set(2.15,0,.1),i.add(le),s(1.45,.05,1.12,n.wood,0,.62,0,le),[[-.66,-.5],[.66,-.5],[-.66,.5],[.66,.5]].forEach(([K,Ee])=>s(.06,.6,.06,n.wood,K,.3,Ee,le)),l(2.15,.1,1.9,1.6);let Ve=s(.4,.18,.12,on({color:2763312,roughness:.4,metalness:.4}),2.8,1.31+.09,-.9);Ve.rotation.y=-.6,i.traverse(K=>{K.isMesh&&(K.userData.noCast||(K.castShadow=!0),K.receiveShadow=!0)}),s(1.25,.03,.29,n.wood,2.29,1.02,-2.355);let qe=[["boombox",.2,2.8,1.3125,-.9,-.6],["potted_plant_01",.8,-1.75,0,-2.3,0],["metal_trash_can",.45,1.1,0,-2.2,0],["wicker_basket_01",.3,-1.28,0,-1.98,.3,.5],["alarm_clock_01",.09,.3,Le,-2.3,.3],["book_encyclopedia_set_01",.22,2.85,1.7325,-.79,-1.57,.38],["vintage_radio_transceiver",.22,2.86,1.7325,-1.13,-1.57,.26],["throw_pillows_01",.2,-1,0,-.5,.5],["spray_paint_bottles",.3,-2.6,0,-1.2,.8],["wooden_stool_01",.45,-2.6,0,-.1,.2],["potted_plant_02",.34,-2.04,.915,-2.36,.2,.26],["ceramic_vase_01",.2,-2.55,.915,-2.36,.3,.13],["gamepad",.055,-.51,Le,-1.83,.24,.17],["binder_notebook",.035,.76,Le,-1.89,-.08,.24],["portable_cassette_player",.08,-.5,Le,-2.066,-.25,.125],["cassette_player",.15,2.56,1.428,-2.37,-.2,.23],["filmstrip_projector_8mm",.28,2.63,1.035,-2.35,-.4,.31],["vintage_video_camera",.19,2.16,1.035,-2.35,-.4,.3],["security_camera_01",.23,-2.83,2.74,1.69,.9,.28],["american_football",.17,1.42,0,-2.18,.4,.27],["spray_paint_bottles_02",.25,-2.68,0,.5,.5,.33]],Ue=new Ph,At={loaded:0,total:qe.length,failed:0},nt=(K,Ee,We,Je,dt)=>{let it=new yt;if(K==="potted_plant_01"){it.add(new me(new Bt(Ee*.2,Ee*.15,Ee*.3,16),on({color:9063215})));let Rt=new me(new Sr(Ee*.3,1),on({color:3103284,roughness:.9}));Rt.position.y=Ee*.55,it.add(Rt),it.position.set(We,Je+Ee*.15,dt)}else it.add(new me(new Tt(Ee*.8,Ee,Ee*.8),on({color:5591103,roughness:.8}))),it.position.set(We,Je+Ee/2,dt);it.traverse(Rt=>{Rt.isMesh&&(Rt.castShadow=Rt.receiveShadow=!0)}),i.add(it)};return At.start=async K=>{let Ee=async([Je,dt,it,Rt,Jt,Ht,bt])=>{try{let G=await Promise.race([Ue.loadAsync(`assets/room-props/${Je}/model.gltf`).then(Xe=>Xe.scene),new Promise((Xe,vt)=>setTimeout(()=>vt(new Error("timeout")),25e3))]),ne=new $n().setFromObject(G),de=Math.min(dt/Math.max(.001,ne.max.y-ne.min.y),bt?bt/Math.max(.001,ne.max.x-ne.min.x,ne.max.z-ne.min.z):1e9);G.scale.setScalar(de),ne.setFromObject(G),G.position.set(-(ne.min.x+ne.max.x)/2,-ne.min.y,-(ne.min.z+ne.max.z)/2);let Oe=new yt;Oe.name=Je,Oe.position.set(it,Rt,Jt),Oe.rotation.y=Ht,Oe.add(G),i.add(Oe),G.traverse(Xe=>{Xe.isMesh&&(Xe.castShadow=Xe.receiveShadow=!0)}),Je==="boombox"&&(Ve.visible=!1)}catch{At.failed++,["potted_plant_01","metal_trash_can","wicker_basket_01"].includes(Je)&&nt(Je,dt,it,Rt,Jt)}At.loaded++,K&&K(At.loaded,At.total,Je)},We=[...qe];await Promise.all([0,1].map(async()=>{for(;We.length;)await Ee(We.shift())}))},{interactive:t,drawer:Pe,kb:gt,mug:$,mat:n,box:s,cyl:r,ao:l,posters:ae,mon:Ne,screen:x,scrC:Se,scrTex:te,screenWorld:W,glow:Mt,ledMat:Ie,lamp:$e,spot:be,warm:Fe,bulbMat:re,blobs:D,lavaL:X,table:le,paintCv:fe,paintTex:he,paint:Me,wallTex:Y,WALL:N,props:At,blinds:R,SW:Ze,SH:ft}}function cf(i,e,t,n){if(e.save(),i===0){e.fillStyle="#050505",e.fillRect(0,0,t,n);for(let r=0;r<n;r+=14)for(let o=0;o<t;o+=14){let a=Math.hypot(o-t*.6,r-n*.42)/(t*.75),l=Math.max(0,6*(1-a));e.fillStyle="#e8e8e8",e.beginPath(),e.arc(o,r,l,0,7),e.fill()}e.font=`900 ${t*.3}px "Arial Black",Arial`,e.fillStyle="#ff1f4b",e.fillText("n0ise",t*.05+6,n*.62+6),e.fillStyle="#fff",e.fillText("n0ise",t*.05,n*.62),e.font=`bold ${t*.035}px monospace`,e.fillStyle="#ff1f4b",e.fillText("SIGNAL / STATIC \u2014 VOL.01",t*.06,n*.08),e.fillStyle="#fff",e.fillText("LIVE FROM THE NOISE FLOOR",t*.06,n*.92);for(let r=t*.62;r<t*.94;r+=nn(3,9))e.fillRect(r,n*.88,nn(1,4),n*.06)}else if(i===1){e.fillStyle="#c6ff00",e.fillRect(0,0,t,n),e.strokeStyle="rgba(0,0,0,.18)";for(let r=0;r<t;r+=t/12)e.beginPath(),e.moveTo(r,0),e.lineTo(r,n),e.stroke();for(let r=0;r<n;r+=t/12)e.beginPath(),e.moveTo(0,r),e.lineTo(t,r),e.stroke();e.fillStyle="#000",e.font=`900 ${t*.2}px "Arial Black",Arial`,["NOISE","IS THE","SIGNAL"].forEach((r,o)=>e.fillText(r,t*.05,n*(.28+o*.2))),e.beginPath(),e.arc(t*.78,n*.84,t*.13,0,7),e.lineWidth=5,e.stroke(),e.font=`bold ${t*.045}px monospace`,e.fillText("AWAKEN",t*.68,n*.85),e.font=`bold ${t*.03}px monospace`,e.fillText("n0ise.net",t*.06,n*.95)}else if(i===2){let r=e.createLinearGradient(0,0,0,n);r.addColorStop(0,"#08104a"),r.addColorStop(1,"#00a3c8"),e.fillStyle=r,e.fillRect(0,0,t,n);let o=e.createRadialGradient(t*.4,n*.36,t*.04,t*.5,n*.42,t*.36);o.addColorStop(0,"#fff"),o.addColorStop(.35,"#c9d6ff"),o.addColorStop(.7,"#5a3cff"),o.addColorStop(1,"#120a40"),e.fillStyle=o,e.beginPath(),e.arc(t*.5,n*.42,t*.36,0,7),e.fill(),e.fillStyle="#fff";for(let a=0;a<7;a++){let l=nn(.08,.92)*t,c=nn(.06,.75)*n,h=nn(6,16);e.beginPath(),e.moveTo(l,c-h),e.lineTo(l+h*.25,c),e.lineTo(l,c+h),e.lineTo(l-h*.25,c),e.fill(),e.beginPath(),e.moveTo(l-h,c),e.lineTo(l,c+h*.25),e.lineTo(l+h,c),e.lineTo(l,c-h*.25),e.fill()}e.font=`900 ${t*.12}px "Arial Black",Arial`,e.fillStyle="#ff7a00",e.fillText("ANTI",t*.07,n*.86),e.fillStyle="#fff",e.fillText("CALVIN",t*.07,n*.96)}else e.fillStyle="#f4f1ea",e.fillRect(0,0,t,n),e.fillStyle="#e0102a",e.beginPath(),e.arc(t*.14,n*.5,n*.16,0,7),e.fill(),e.fillStyle="#111",e.font=`900 ${n*.42}px "Arial Black",Arial`,e.fillText("n0ise",t*.27,n*.66),e.font=`bold ${n*.1}px monospace`,e.fillText("\u25CF REC  00:00:00",t*.27,n*.88);e.restore();let s=e.createRadialGradient(t/2,n/2,t*.3,t/2,n/2,t*.9);s.addColorStop(0,"rgba(0,0,0,0)"),s.addColorStop(1,"rgba(40,30,10,.35)"),e.fillStyle=s,e.fillRect(0,0,t,n),e.fillStyle="rgba(255,255,255,.08)",e.fillRect(0,n*.5,t,2),or(e,t,n,18)}function fM(i,e){let t=i.getContext("2d"),n=i.width,s=i.height,r=e.getContext("2d"),o=e.width/n,a=11,l=()=>(a=a*16807%2147483647)/2147483647;t.fillStyle="#59534e",t.fillRect(0,0,n,s),r.fillStyle="#000",r.fillRect(0,0,e.width,e.height);let c=s/3/(.075/.0105*1)/1,h=s/(3/.075),u=h*215/65,d=h*.16;for(let p=0,y=0;y<s;p++,y+=h){let _=p%2?u/2:0;for(let M=-_;M<n;M+=u){let A=.85+l()*.3,C=[165*A,153*A,141*A];t.fillStyle=`rgb(${C[0]|0},${C[1]|0},${C[2]|0})`,t.fillRect(M+d/2,y+d/2,u-d,h-d);let v=t.createLinearGradient(0,y+d/2,0,y+h-d/2);v.addColorStop(0,"#fff9e78a"),v.addColorStop(.09,"#fff9e700"),v.addColorStop(.77,"#180e0a00"),v.addColorStop(1,"#180e0a73"),t.fillStyle=v,t.fillRect(M+d/2,y+d/2,u-d,h-d);for(let T=0;T<24;T++)t.fillStyle=l()<.5?"#21171040":"#faf2db50",t.fillRect(M+l()*u,y+(l()<.5?d/2:h-d),l()*7,l()*4);for(let T=0;T<14;T++)t.fillStyle=`rgba(${l()<.5?255:60},${l()<.5?250:55},${l()<.5?240:50},${l()*.08})`,t.fillRect(M+d/2+l()*(u-d-6),y+d/2+l()*(h-d-4),2+l()*8,1+l()*4);r.fillStyle=`rgb(${200+l()*55|0},${200+l()*55|0},${200+l()*55|0})`,r.fillRect((M+d/2)*o,(y+d/2)*o,(u-d)*o,(h-d)*o),l()<.08&&(r.fillStyle="#777",r.fillRect((M+d+l()*u*.6)*o,(y+d+l()*h*.4)*o,6*o*3,3*o*3))}}let f=t.createLinearGradient(0,s,0,s*.75);f.addColorStop(0,"rgba(40,34,28,.45)"),f.addColorStop(1,"rgba(40,34,28,0)"),t.fillStyle=f,t.fillRect(0,s*.75,n,s*.25);for(let p=0;p<10;p++){let y=l()*n,_=20+l()*60;f=t.createLinearGradient(0,0,0,s*(.15+l()*.3)),f.addColorStop(0,"rgba(70,60,45,.22)"),f.addColorStop(1,"rgba(70,60,45,0)"),t.fillStyle=f,t.fillRect(y,0,_,s*.45)}let g=["#e0102a","#c6ff00","#f4f1ea","#ffd400","#111111","#2f5fd0","#ff7a00","#f4f1ea"];for(let p=0;p<22;p++){let y=n*(.07+l()*.07),_=y*(1.25+l()*.4),M=n*(.66+l()*.3)-y/2,A=s*(.08+l()*.62),C=g[l()*g.length|0],v=g[l()*g.length|0];v===C&&(v="#111111"),t.save(),t.translate(M+y/2,A+_/2),t.rotate((l()-.5)*.08),t.fillStyle=C,t.fillRect(-y/2,-_/2,y,_),t.fillStyle=v;let T=l()*4|0;if(T===0)t.beginPath(),t.arc(0,-_*.1,y*.3,0,7),t.fill();else if(T===1)for(let U=0;U<6;U++)t.fillRect(-y/2+y*.08,-_/2+_*(.1+U*.1),y*(.3+l()*.55),_*.05);else if(T===2)t.beginPath(),t.moveTo(-y/2,_/2),t.lineTo(0,-_*.4),t.lineTo(y/2,_/2),t.fill();else for(let U=0;U<y;U+=y/8)t.fillRect(-y/2+U,-_/2,y/16,_);t.fillStyle=C==="#111111"?"#fff":"#000",t.font=`900 ${y*.16}px "Arial Black",Arial`,t.fillText(["NOISE","LIVE","STATIC","VOL."+(l()*9|0),"SIGNAL","n0ise","DEGAUSS","15.7K"][l()*8|0],-y*.44,_*.42),t.globalCompositeOperation="multiply",t.globalAlpha=.25,t.drawImage(i,M,A,y,_,-y/2,-_/2,y,_),t.globalAlpha=1,t.globalCompositeOperation="source-over",l()<.5&&(t.fillStyle="#8a8478",t.beginPath(),t.moveTo(y/2,-_/2),t.lineTo(y/2-y*l()*.3,-_/2),t.lineTo(y/2,-_/2+_*l()*.2),t.fill()),t.restore()}let b=t.getImageData(0,0,n,s),m=b.data;for(let p=0;p<m.length;p+=4){let y=(l()-.5)*32;m[p]+=y,m[p+1]+=y,m[p+2]+=y}t.putImageData(b,0,0)}var i0="n0ise-room-secrets",hf={tape:"The tape in the drawer",polaroid:"Under the keyboard",uv:"Writing in the dark",lava:"Lava lamp, three times",coffee:"Finish the coffee",ghost:"Caught N0BODY three times",zine:"Read the zine to the end",bside:"The B-side",letters:"N 0 I S E",tabletop:"Floor to tabletop",bowl:"Round the bowl"};function s0({scene:i,camera:e,dom:t,W:n,sfx:s,toast:r,onUse:o}){let a=G=>new Sn(G),l=new Map,c=n.interactive,h=(G,ne)=>(G.traverse(de=>{de.userData.action="item",de.userData.item=G}),l.set(G,ne),c.push(G),G),u={};try{u=JSON.parse(localStorage.getItem(i0)||"{}")}catch{}let d=G=>{if(!u[G]){u[G]=1;try{localStorage.setItem(i0,JSON.stringify(u))}catch{}s.secret&&s.secret(),r(`Secret found \xB7 ${hf[G]} \xB7 ${Object.keys(u).length}/${Object.keys(hf).length}`)}},f=Nr,g=(G,ne)=>{let de=gn(256,128),Oe=de.getContext("2d");return Oe.fillStyle="#16161a",Oe.fillRect(0,0,256,128),Oe.fillStyle=G,Oe.fillRect(0,30,256,68),Oe.fillStyle="#111",Oe.font='900 34px "Arial Black",Arial',Oe.fillText(ne,14,78),Oe.fillStyle="#fff",Oe.font="bold 12px monospace",Oe.fillText("n0ise \xB7 400ml \xB7 matt",14,116),fn(de)},b=(G,ne)=>{let de=new yt,Oe=new me(new Bt(.033,.033,.19,28,1,!0),new tn({map:g(G,ne),metalness:.55,roughness:.35,clearcoat:.7}));Oe.position.y=.095,de.add(Oe);let Xe=new me(new rs(.033,24),a({color:2184,metalness:1,roughness:.3}));Xe.rotation.x=Math.PI/2,Xe.position.y=.001,de.add(Xe);let vt=new me(new Tn(.033,24,10,0,Math.PI*2,0,Math.PI/2),a({color:12896464,metalness:1,roughness:.2}));vt.position.y=.19,vt.scale.y=.6,de.add(vt);let jt=new me(new Bt(.029,.031,.05,24),new tn({color:G,roughness:.3,clearcoat:.5}));return jt.position.y=.225,de.add(jt),de.traverse(vn=>{vn.isMesh&&(vn.castShadow=vn.receiveShadow=!0)}),i.add(de),de};[["#e8152f","RED",-2.72,-.9,0],["#ffd400","YELLOW",-2.62,-.98,.6],["#19c3ff","CYAN",-2.78,-1.05,1.4],["#111111","BLACK",-2.55,-.82,2]].forEach(([G,ne,de,Oe,Xe],vt)=>{let jt=b(G,ne);jt.position.set(de,0,Oe),jt.rotation.y=Xe,vt===3&&(jt.rotation.z=Math.PI/2,jt.position.y=.033),h(jt,{name:`${ne.toLowerCase()} can`,desc:"Shake it. Load it. Hit the wall.",use:{label:"Load this colour",fn:()=>{o("spray",G)}}})});let m=new yt;{let G=gn(512,128),ne=G.getContext("2d");ne.fillStyle="#e8e2d4",ne.fillRect(0,0,512,128),ne.fillStyle="#e0102a",ne.font='900 80px "Arial Black",Arial',ne.fillText("n0ise",80,96),ne.fillStyle="#111";for(let ie=0;ie<8;ie++)ne.fillRect(20+ie*60,6,30,4);let de=gn(256,64);{let ie=de.getContext("2d");ie.fillStyle="#141414",ie.fillRect(0,0,256,64);for(let ze=0;ze<3e3;ze++)ie.fillStyle=`rgba(255,255,255,${Math.random()*.1})`,ie.fillRect(Math.random()*256,Math.random()*64,1,1)}let Oe=new Yi,Xe=.4,vt=.1;Oe.moveTo(-Xe+vt,-vt),Oe.lineTo(Xe-vt,-vt),Oe.absarc(Xe-vt,0,vt,-Math.PI/2,Math.PI/2),Oe.lineTo(-Xe+vt,vt),Oe.absarc(-Xe+vt,0,vt,Math.PI/2,Math.PI*1.5);let jt=new Mr(Oe,{depth:.012,bevelEnabled:!0,bevelSize:.003,bevelThickness:.003,bevelSegments:2});jt.center();let vn=jt.attributes.uv,L=jt.attributes.position;for(let ie=0;ie<vn.count;ie++)vn.setXY(ie,(L.getX(ie)+Xe)/(2*Xe),(L.getY(ie)+vt)/(2*vt));let Z=new me(jt,[a({map:fn(de),roughness:1}),a({map:fn(G),roughness:.6})]);m.add(Z);let ue=a({color:12106948,metalness:.9,roughness:.35}),se=a({color:15788760,roughness:.5});[-.27,.27].forEach(ie=>{let ze=new me(new Tt(.04,.16,.03),ue);ze.position.set(ie,0,-.028),m.add(ze),[-.075,.075].forEach(je=>{let Ye=new me(new Bt(.027,.027,.032,18),se);Ye.position.set(ie,je,-.05),m.add(Ye)})}),m.traverse(ie=>{ie.isMesh&&(ie.castShadow=ie.receiveShadow=!0)}),m.position.set(1.72,.42,-2.4),m.rotation.set(-.12,0,Math.PI/2-.05),m.rotateY(Math.PI),i.add(m)}h(m,{name:"skateboard",desc:'8.0" deck, grip worn on the tail. Ride it in the park on the table.',use:{label:"Skate the park",fn:()=>o("skate")}});let p=new yt;{let G=gn(256,160),ne=G.getContext("2d");ne.fillStyle="#1a1a1a",ne.fillRect(0,0,256,160),ne.fillStyle="#f2efe6",ne.fillRect(16,14,224,72),ne.fillStyle="#e0102a",ne.fillRect(16,14,224,14),ne.fillStyle="#111",ne.font='bold 20px "Comic Sans MS",cursive',ne.fillText("noise floor mix",26,64),ne.font="12px monospace",ne.fillText("side A \xB7 do not tape over",26,80),ne.fillStyle="#333",ne.fillRect(56,96,144,44),ne.fillStyle="#ddd",[86,170].forEach(Oe=>{ne.beginPath(),ne.arc(Oe,118,14,0,7),ne.fill()});let de=new me(new Tt(.1,.012,.064),[a({color:1710618,roughness:.5}),a({color:1710618}),a({map:fn(G),roughness:.5}),a({color:1710618}),a({color:1710618}),a({color:1710618})]);p.add(de)}p.position.set(-.05,-.075,-.3),p.rotation.y=.3,n.drawer.add(p),h(p,{name:"cassette",desc:'"noise floor mix". Someone hid this.',secret:"tape",use:{label:"Play it on the boombox",fn:()=>o("tape")}});let y=new yt;{let G=gn(256,300),ne=G.getContext("2d");ne.fillStyle="#f4f2ec",ne.fillRect(0,0,256,300);let de=ne.createLinearGradient(0,16,0,236);de.addColorStop(0,"#1b2440"),de.addColorStop(.6,"#ff7a40"),de.addColorStop(1,"#2a1a1a"),ne.fillStyle=de,ne.fillRect(16,16,224,220),ne.fillStyle="#0b0b10";for(let Xe=16;Xe<240;Xe+=18){let vt=30+Math.random()*90;ne.fillRect(Xe,236-vt,16,vt)}ne.fillStyle="#ffe0a0",ne.beginPath(),ne.arc(170,120,18,0,7),ne.fill(),ne.fillStyle="#223",ne.font='22px "Comic Sans MS",cursive',ne.fillText("the roof, 3am",40,276);let Oe=new me(new Zt(.075,.088),a({map:fn(G),roughness:.4,side:An}));Oe.rotation.x=-Math.PI/2,y.add(Oe)}y.position.set(.06,f+.0012,-1.83),y.rotation.y=.25,i.add(y),h(y,{name:"polaroid",desc:'"the roof, 3am". On the back: look out the window at night.',secret:"polaroid"}),n.mug&&h(n.mug,{name:"coffee",desc:"Cold. Black. Still drinkable?",use:{label:"Take a sip",fn:()=>{_++,s.sip&&s.sip(),_>=3?(d("coffee"),r("Mug empty. You feel awake.")):r(["Cold.","Still cold."][_-1]||"")}}});let _=0,M=(G,ne,de,Oe,Xe,vt,jt,vn,L)=>{let Z=new yt,ue=gn(512,Math.round(512*ne/G)),se=ue.getContext("2d");L(se,ue.width,ue.height);let ie=a({map:fn(ue),roughness:.8}),ze=a({color:Oe,roughness:.8}),je=new me(new Tt(G,de,ne),[ze,ze,ie,ze,ze,ze]);return je.position.y=de/2,je.castShadow=je.receiveShadow=!0,Z.add(je),Z.position.set(Xe,vt,jt),Z.rotation.y=vn,i.add(Z),Z},A=M(.15,.21,.004,16052714,-.55,0,-.35,.5,(G,ne,de)=>{G.fillStyle="#f4f1ea",G.fillRect(0,0,ne,de),G.fillStyle="#111",G.font='900 120px "Arial Black",Arial',G.fillText("n0ise",20,140),G.fillStyle="#e0102a",G.fillRect(20,170,ne-40,8),G.fillStyle="#111",G.font="bold 34px monospace",G.fillText("ZINE #3 \xB7 FREE",24,230),G.font="28px monospace",["how to degauss","the noise floor","skate the room","N0BODY speaks"].forEach((Oe,Xe)=>G.fillText("\xB7 "+Oe,24,300+Xe*44));for(let Oe=0;Oe<9e3;Oe++)G.fillStyle=`rgba(0,0,0,${Math.random()*.05})`,G.fillRect(Math.random()*ne,Math.random()*de,2,2)});h(A,{name:"n0ise zine #3",desc:"Photocopied, stapled, a bit damp.",use:{label:"Read it",fn:()=>o("read","zine")}});let C=M(.16,.22,.012,1710618,.38,f,-2.32,-.25,(G,ne,de)=>{G.fillStyle="#202020",G.fillRect(0,0,ne,de),G.fillStyle="#c6ff00",G.fillRect(ne-60,0,24,de),G.fillStyle="#eee",G.font='bold 40px "Comic Sans MS",cursive',G.fillText("sketches",40,120),G.font="26px monospace",G.fillText("do not read",44,170)});h(C,{name:"sketchbook",desc:"Black cover, elastic band, a lime stripe.",use:{label:"Flip through",fn:()=>o("read","sketch")}});let v=new yt;v.position.set(2.55,0,-1.95),v.rotation.y=-.3,i.add(v);{let G=a({color:9071172,roughness:.85});[[.34,.02,.34,0,.01,0],[.34,.24,.02,0,.12,-.16],[.34,.24,.02,0,.12,.16],[.02,.24,.34,-.16,.12,0],[.02,.24,.34,.16,.12,0]].forEach(([ne,de,Oe,Xe,vt,jt])=>{let vn=new me(new Tt(ne,de,Oe),G);vn.position.set(Xe,vt,jt),vn.castShadow=vn.receiveShadow=!0,v.add(vn)})}[["n0ise FM vol.1","#e0102a",2],["static garden","#19c3ff",3],["night bus","#ffd400",4],["B-side (do not play)","#111111",5]].forEach(([G,ne,de],Oe)=>{let Xe=gn(256,256),vt=Xe.getContext("2d");vt.fillStyle=ne,vt.fillRect(0,0,256,256),vt.fillStyle=ne==="#111111"?"#c6ff00":"#111",vt.font='900 34px "Arial Black",Arial',vt.fillText(G.split(" ")[0],16,60),vt.font="bold 18px monospace",vt.fillText(G,16,230),vt.beginPath(),vt.arc(190,120,40,0,7),vt.globalAlpha=.25,vt.fill(),vt.globalAlpha=1;let jt=new yt,vn=new me(new Tt(.31,.31,.006),[a({color:ne}),a({color:ne}),a({color:ne}),a({color:ne}),a({map:fn(Xe),roughness:.6}),a({color:546})]);vn.castShadow=!0,jt.add(vn),jt.position.set(0,.17,-.11+Oe*.06),jt.rotation.x=-.18,v.add(jt),h(jt,{name:G,desc:Oe===3?"Hand-written label: do not play.":'12", 33\u2153. Sleeve is a little worn.',use:{label:"Put it on",fn:()=>o("record",{name:G,v:de})}})});let U=new yt;{let G=new me(new Ds(.075,.009,8,24,Math.PI),a({color:1381653,roughness:.5}));U.add(G),[-1,1].forEach(ne=>{let de=new me(new Bt(.035,.035,.03,20),a({color:546,roughness:.4}));de.rotation.z=Math.PI/2,de.position.set(ne*.075,0,0),U.add(de)})}U.position.set(-.3,f+.04,-2.05),U.rotation.set(-Math.PI/2+.2,0,.4),U.traverse(G=>{G.isMesh&&(G.castShadow=!0)}),i.add(U),h(U,{name:"headphones",desc:"Closed back, one cushion is peeling. Good for the radio.",use:{label:"Listen closer",fn:()=>o("radio")}});let S=a({color:14217274,roughness:.85}),P=new me(new Tn(.033,20,14),S);P.castShadow=!0,P.position.set(-.9,.033,-.9),i.add(P),P.userData.action="ball",c.push(P);let R=new F,z=!1;function N(){let G=new F(0,0,-1).applyQuaternion(e.quaternion);P.position.copy(e.position).addScaledVector(G,.3),R.copy(G).multiplyScalar(6.5),R.y+=1.2,z=!0,s.pick&&s.pick()}function V(G){if(!z)return;R.y-=9.8*G,P.position.addScaledVector(R,G);let ne=P.position,de=.033,Oe=0,Xe=Math.abs(ne.x)<.95&&ne.z>-2.5&&ne.z<-1.7&&ne.y<Nr+de&&ne.y>Nr-.1;ne.y<de&&(ne.y=de,R.y<0&&(Oe=Math.abs(R.y),R.y*=-.62,R.x*=.86,R.z*=.86)),Xe&&R.y<0&&(ne.y=Nr+de,Oe=Math.abs(R.y),R.y*=-.55),(ne.x<-2.96+de||ne.x>2.96-de)&&(ne.x=Math.max(-2.96+de,Math.min(2.96-de,ne.x)),Oe=Math.abs(R.x),R.x*=-.7),(ne.z<-2.45+de||ne.z>1.96-de)&&(ne.z=Math.max(-2.45+de,Math.min(1.96-de,ne.z)),Oe=Math.abs(R.z),R.z*=-.7),ne.y>2.97&&(ne.y=2.97,R.y*=-.5),P.rotation.x+=R.z*G/de,P.rotation.z-=R.x*G/de,Oe>.6&&s.drop&&s.drop(),ne.y<=de+.001&&R.length()<.08&&(z=!1),ne.y<=de+.001&&(R.x*=Math.pow(.4,G),R.z*=Math.pow(.4,G))}let j=new yt;i.add(j);let Y=new Gt({color:16760944}),ye=34,Q=[];for(let G=0;G<ye;G++){let ne=G/(ye-1),de=-2.35+ne*4.2,Oe=2.62-Math.sin(ne*3%1*Math.PI)*.14,Xe=new me(new Tn(.012,8,6),Y);Xe.position.set(-2.93,Oe,de),j.add(Xe)}{let G=j.children.map(de=>de.position.clone()),ne=new me(new tr(new Ls(G),120,.0025,4),a({color:546}));j.add(ne)}for(let G=0;G<4;G++){let ne=new wn(16756832,0,3.2,1.6);ne.position.set(-2.75,2.45,-2+G*1.25),i.add(ne),Q.push(ne)}j.traverse(G=>{G.userData.action="fairy",G.userData.noCast=!0}),c.push(j);let fe=new yt;fe.position.set(2.15+.7,.652,.1-.5),i.add(fe);{let G=a({color:1776411,metalness:.5,roughness:.4}),ne=new me(new Bt(.006,.006,.42,8),G);ne.position.set(0,.21,0),fe.add(ne);let de=new me(new Bt(.006,.006,.3,8),G);de.rotation.z=1.1,de.position.set(-.12,.46,.05),fe.add(de);let Oe=new me(new Is(.05,.08,20,1,!0),new Sn({color:1776411,metalness:.5,roughness:.4,side:An}));Oe.position.set(-.26,.52,.1),Oe.rotation.z=-.6,fe.add(Oe)}let he=new me(new Tn(.018,10,8),new Gt({color:3354152}));he.position.set(-.255,.5,.1),fe.add(he);let Me=new Bs(16773340,0,3,.75,.6,1.4);Me.position.set(2.15+.7-.26,.652+.48,.1-.5+.1),Me.target.position.set(2.15-.1,.66,.12),i.add(Me,Me.target),Me.castShadow=!0,Me.shadow.mapSize.set(1024,1024),Me.shadow.bias=-8e-4,Me.shadow.radius=3,fe.traverse(G=>{G.userData.action="clamp",G.userData.noCast=!0}),c.push(fe);let Le=null,pe=null,Pe=0;function Be(G){Pe=G;let ne=Le??G>.35,de=pe??G>.35;Q.forEach((Oe,Xe)=>Oe.intensity=ne?.55+.05*Xe%2:0),Y.color.set(ne?16760944:3813414),ne&&Y.color.multiplyScalar(3),Me.intensity=de?1.4:0,he.material.color.set(de?16773852:3354152),de&&he.material.color.multiplyScalar(4)}let Ne=new yt;Ne.position.set(.1,3,-1.1),i.add(Ne);{let G=new me(new Bt(.004,.004,.3,6),a({color:273}));G.position.y=-.15,Ne.add(G);let ne=new me(new Bt(.09,.24,.2,32,1,!0),a({color:1907999,metalness:.4,roughness:.5,side:An}));ne.position.y=-.38,Ne.add(ne),ne.userData.noCast=!0}let Ce=new Gt({color:3354152}),Ge=new me(new Tn(.045,16,12),Ce);Ge.position.y=-.42,Ne.add(Ge);let ct=new wn(16766624,0,7,1.6);ct.position.set(.1,2.52,-1.1),ct.castShadow=!0,ct.shadow.mapSize.set(512,512),ct.shadow.bias=-.002,i.add(ct);let Ze=new yt;Ze.position.set(-.95,1.25,-2.49),i.add(Ze);{let G=new me(new Tt(.075,.115,.008),a({color:15262938,roughness:.4}));Ze.add(G);let ne=new me(new Tt(.018,.032,.016),a({color:16052456,roughness:.35}));ne.position.z=.01,ne.rotation.x=.25,Ze.add(ne),Ze.userData.toggle=ne}Ze.traverse(G=>G.userData.action="switch"),c.push(Ze);let ft=!1,et=G=>{ft=G,ct.intensity=G?5.5:0,Ce.color.set(G?16773336:3354152),G&&Ce.color.multiplyScalar(4),Ze.userData.toggle.rotation.x=G?-.25:.25,s.switch&&s.switch(),ve()},Se=new yt;Se.position.set(-2.93,2.72,-.25),i.add(Se);{let G=new me(new Bt(.014,.014,.6,12),new Gt({color:2234931}));G.rotation.x=Math.PI/2,Se.add(G),Se.userData.tube=G;let ne=new me(new Tt(.03,.03,.64),a({color:546,metalness:.6,roughness:.4}));ne.position.x=-.02,Se.add(ne)}Se.traverse(G=>G.userData.action="uv"),c.push(Se);let te=new wn(8011007,0,4.5,1.8);te.position.set(-2.75,2.6,-.25),i.add(te);let x=gn(1024,512);{let G=x.getContext("2d");G.font='900 150px "Arial Black",Arial',G.lineWidth=10,G.strokeStyle="#39ff88",G.fillStyle="rgba(57,255,136,.25)",G.save(),G.translate(80,220),G.rotate(-.06),G.fillText("THE NOISE",0,0),G.strokeText("THE NOISE",0,0),G.fillText("IS THE KEY",30,160),G.strokeText("IS THE KEY",30,160),G.restore(),G.font='40px "Comic Sans MS",cursive',G.fillStyle="#ff4af0",G.fillText("type n0ise anywhere in the room",160,470)}let Ae=new me(new Zt(2,1),new Gt({map:fn(x),transparent:!0,opacity:0,blending:qn,depthWrite:!1}));Ae.rotation.y=Math.PI/2,Ae.position.set(-2.985,1.35,-.9),Ae.userData.noCast=!0,i.add(Ae);let q=!1;function ve(){let G=!ft&&!(n.spot.intensity>0);Ae.userData.target=q?G?1:.18:0}let Ie=G=>{q=G,te.intensity=G?3:0,Se.userData.tube.material.color.set(G?11563263:2234931),G&&Se.userData.tube.material.color.multiplyScalar(2.5),s.switch&&s.switch(),ve()},ot=tt()?140:320;function tt(){return matchMedia("(pointer:coarse)").matches}let ke=new Float32Array(ot*3),W=[];for(let G=0;G<ot;G++)ke[G*3]=-2.9+Math.random()*2.4,ke[G*3+1]=.3+Math.random()*2.4,ke[G*3+2]=-2.4+Math.random()*2.6,W.push(Math.random()*6.28);let Mt=new en;Mt.setAttribute("position",new Ln(ke,3));let gt=(()=>{let G=gn(32,32),ne=G.getContext("2d"),de=ne.createRadialGradient(16,16,0,16,16,16);return de.addColorStop(0,"rgba(255,255,255,1)"),de.addColorStop(1,"rgba(255,255,255,0)"),ne.fillStyle=de,ne.fillRect(0,0,32,32),fn(G)})(),St=new Ci({map:gt,size:.009,transparent:!0,opacity:.5,depthWrite:!1,blending:qn,color:16773853}),Te=null,xt=new Xi(Mt,St);xt.frustumCulled=!1,i.add(xt);let Qe=0,$e=0,O=[16734762,2817946,3832575,16722902,16769066],w=null,re=new F,we=new bn,be=new bn,Fe=new bn,De=new wn(16777215,0,1.2,2);i.add(De);let _e=.42;function H(G){if(w)return;let ne=l.get(G);w={obj:G,info:ne,parent:G.parent,lp:G.position.clone(),lq:G.quaternion.clone(),ls:G.scale.clone(),t:0,back:!1},G.updateMatrixWorld(!0),w.wp=G.getWorldPosition(new F),w.wq=G.getWorldQuaternion(new bn),w.ws=G.getWorldScale(new F),i.attach(G);let de=new $n().setFromObject(G),Oe=de.getSize(new F).length();return w.k=Math.min(3,.2/Math.max(.02,Oe)),w.c=de.getCenter(new F).sub(w.wp),be.identity(),_e=.42,s.pick&&s.pick(),ne.secret&&d(ne.secret),ne}function J(){!w||w.back||(w.back=!0,w.t=0,w.fp=w.obj.position.clone(),w.fq=w.obj.quaternion.clone(),w.fs=w.obj.scale.clone(),s.drop&&s.drop())}function D(G,ne){if(!w)return;let de=new bn().setFromAxisAngle(new F(0,1,0),G*.01),Oe=new bn().setFromAxisAngle(new F(1,0,0),ne*.01);be.premultiply(de).premultiply(Oe)}let X=G=>1-Math.pow(1-Math.min(1,G),3),$=!1,ge=0,ce=0,oe=!1,E=null;function B(G,ne){if(E){let Xe=E();ge=Xe[0],ce=Xe[1]}else ge+=(($?.34:0)-ge)*Math.min(1,G*8),ce+=((oe?1:0)-ce)*Math.min(1,G*7);if(n.drawer.position.z=-2.1+.365+ge,n.kb.position.set(0,Nr+ce*.06,-1.84+ce*.12),n.kb.rotation.x=-ce*.5,Te)Te.step(G),ke.set(Ir(Te.dust_ptr(),ot*3));else for(let Xe=0;Xe<ot;Xe++)W[Xe]+=G*.3,ke[Xe*3]+=Math.sin(W[Xe]*1.3)*4e-4,ke[Xe*3+1]+=Math.sin(W[Xe])*3e-4-8e-5,ke[Xe*3+2]+=Math.cos(W[Xe]*.9)*4e-4,ke[Xe*3+1]<.2&&(ke[Xe*3+1]=2.7);if(Mt.attributes.position.needsUpdate=!0,V(G),Ae.material.opacity+=((Ae.userData.target||0)-Ae.material.opacity)*Math.min(1,G*3),!w)return;let de=w;de.t+=G/.55;let Oe=X(de.t);if(de.back)de.obj.position.lerpVectors(de.fp,de.wp,Oe),de.obj.quaternion.slerpQuaternions(de.fq,de.wq,Oe),de.obj.scale.lerpVectors(de.fs,de.ws,Oe),De.intensity=.6*(1-Oe),de.t>=1&&(de.parent.attach(de.obj),de.obj.position.copy(de.lp),de.obj.quaternion.copy(de.lq),de.obj.scale.copy(de.ls),w=null,De.intensity=0,k.onDrop&&k.onDrop());else{let Xe=new F(0,0,-1).applyQuaternion(e.quaternion);re.copy(e.position).addScaledVector(Xe,_e),Fe.copy(e.quaternion).multiply(be);let vt=re.clone().sub(de.c.clone().multiplyScalar(de.k));de.obj.position.lerpVectors(de.wp,vt,Oe),de.obj.quaternion.slerpQuaternions(de.wq,Fe,Oe),de.obj.scale.copy(de.ws).multiplyScalar(1+(de.k-1)*Oe),De.position.copy(e.position).add(new F(.15,.2,0).applyQuaternion(e.quaternion)),De.intensity=.6*Oe}}let k={throwBall:N,nightLights:Be,toggleFairy(){return Le=!(Le??Pe>.35),Be(Pe),s.switch&&s.switch(),Le},toggleClamp(){return pe=!(pe??Pe>.35),Be(Pe),s.switch&&s.switch(),pe},tick:B,pickUp:H,putDown:J,rotateBy:D,zoom:G=>{_e=Math.min(.7,Math.max(.25,_e+G))},get held(){return w&&!w.back?w:null},get busy(){return!!w},itemOf:G=>G&&G.userData.item,info:G=>l.get(G),toggleDrawer(){return $=!$,s.drawer&&s.drawer(),$},toggleKeyboard(){return oe=!oe,s.pick&&s.pick(),oe},toggleCeil(){return et(!ft),ft},get ceilOn(){return ft},toggleUV(){return Ie(!q),q},checkUV:ve,lavaClick(){return Qe++,s.click(),Qe%3===0?($e=($e+1)%O.length,n.blobs[0].material.color.set(O[$e]).multiplyScalar(1.8),n.lavaL.color.set(O[$e]),d("lava"),!0):!1},secret:d,found:()=>Object.keys(u).length,total:Object.keys(hf).length,setDust(G){St.opacity=.15+.55*G},get drawerOpen(){return $},get kbUp(){return oe},setRustAnim(G){E=G},useRust(){return Te?!0:(Te=Ch(ot,7,[-2.9,.3,-2.4],[-.5,2.7,.2],.2,2.7),Te&&ke.set(Ir(Te.dust_ptr(),ot*3)),!!Te)}},xe="n0ise-desk",ae={};try{ae=JSON.parse(localStorage.getItem(xe)||"{}")}catch{}let le=()=>{try{localStorage.setItem(xe,JSON.stringify(ae))}catch{r("That photo is too big to save. Try a smaller one.")}},Ve=(G,ne,de,Oe=0)=>(G.position.set(ne,f,de),G.rotation.y=Oe,G.traverse(Xe=>{Xe.isMesh&&(Xe.castShadow=Xe.receiveShadow=!0)}),i.add(G),G),qe=Ve(new yt,.86,-2.1,-.55),Ue=gn(256,320),At=fn(Ue),nt=G=>{let ne=Ue.getContext("2d");if(ne.fillStyle="#eee",ne.fillRect(0,0,256,320),!G){ne.fillStyle="#bbb",ne.font="bold 22px monospace",ne.textAlign="center",ne.fillText("your photo",128,170),At.needsUpdate=!0;return}let de=new Image;de.onload=()=>{let Oe=Math.max(256/de.width,320/de.height);ne.drawImage(de,(256-de.width*Oe)/2,(320-de.height*Oe)/2,de.width*Oe,de.height*Oe),At.needsUpdate=!0},de.src=G};nt(ae.photo);{let G=new tn({color:2759956,roughness:.4,clearcoat:.6}),ne=new me(new Tt(.13,.16,.012),G);ne.position.y=.08,ne.rotation.x=-.18,qe.add(ne);let de=new me(new Zt(.108,.135),a({map:At,roughness:.3}));de.position.set(0,0,.0065),ne.add(de);let Oe=new me(new Tt(.02,.14,.006),G);Oe.position.set(0,.07,-.04),Oe.rotation.x=.35,qe.add(Oe)}let K=G=>{let ne=new Image;ne.onload=()=>{let de=gn(256,320),Oe=de.getContext("2d"),Xe=Math.max(256/ne.width,320/ne.height);Oe.drawImage(ne,(256-ne.width*Xe)/2,(320-ne.height*Xe)/2,ne.width*Xe,ne.height*Xe),ae.photo=de.toDataURL("image/jpeg",.82),le(),nt(ae.photo)},ne.src=G};h(qe,{name:"photo frame",desc:"Put your own picture in it. It stays on this desk.",use:{label:"Choose a photo",fn:()=>{let G=document.createElement("input");G.type="file",G.accept="image/*",G.onchange=()=>{let ne=G.files[0];if(ne){let de=URL.createObjectURL(ne);K(de)}},G.click()}}});let We=gn(256,360),Je=fn(We),dt=()=>{let G=We.getContext("2d");G.fillStyle="#fdf6c8",G.fillRect(0,0,256,360),G.strokeStyle="rgba(80,120,200,.35)";for(let Xe=60;Xe<360;Xe+=28)G.beginPath(),G.moveTo(0,Xe),G.lineTo(256,Xe),G.stroke();G.fillStyle="#d33",G.fillRect(28,0,2,360),G.fillStyle="#1b1b6b",G.font='22px "Comic Sans MS","Bradley Hand",cursive';let ne=(ae.note||"to do: skate more").split(/\s+/),de="",Oe=54;ne.forEach(Xe=>{G.measureText(de+Xe).width>200&&(G.fillText(de,38,Oe),Oe+=28,de=""),de+=Xe+" "}),G.fillText(de,38,Oe),Je.needsUpdate=!0};dt();let it=Ve(new yt,-.8,-1.83,.25);{let G=new me(new Tt(.1,.008,.14),[a({color:15919824}),a({color:15919824}),a({map:Je,roughness:.9}),a({color:15919824}),a({color:15919824}),a({color:15919824})]);G.position.y=.004,it.add(G);let ne=new me(new Bt(.0035,.0035,.13,8),a({color:1720238,roughness:.3}));ne.rotation.set(Math.PI/2,0,.4),ne.position.set(.06,.006,0),it.add(ne)}h(it,{name:"notepad",desc:"Write anything. It stays on this desk.",use:{label:"Write on it",fn:()=>{let G=prompt("Write a note",ae.note||"");G!=null&&(ae.note=G.slice(0,160),le(),dt())}}});let Rt=Ve(new yt,-.6,-1.82,.3);{let G=a({color:1776413,roughness:.5}),ne=a({color:12106948,metalness:1,roughness:.25}),de=new me(new Tt(.12,.07,.045),G);de.position.y=.035,Rt.add(de);let Oe=new me(new Tt(.12,.012,.045),ne);Oe.position.y=.074,Rt.add(Oe);let Xe=new me(new Bt(.022,.024,.035,24),G);Xe.rotation.x=Math.PI/2,Xe.position.set(-.01,.035,.038),Rt.add(Xe);let vt=new me(new rs(.016,20),new tn({color:1053724,roughness:0,metalness:.2,clearcoat:1}));vt.position.set(-.01,.035,.0561),Rt.add(vt);let jt=new me(new Bt(.006,.006,.006,10),ne);jt.position.set(.04,.083,0),Rt.add(jt)}h(Rt,{name:"film camera",desc:"24 shots left. The photo lands in the frame on the desk.",use:{label:"Take a photo",fn:()=>o("snap")}});let Jt=Ve(new yt,.78,-1.8,.4);{let G=[16777215,16765952,13638684,16742912,1726166,1286986],ne=.019,de=new Zt(.016,.016),Oe=new me(new Tt(.057,.057,.057),a({color:789516,roughness:.5}));Oe.position.y=.0285,Jt.add(Oe);let Xe=new F(0,0,1);[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].forEach((vt,jt)=>{let vn=new F(...vt),L=new F(vt[1]||vt[2]?1:0,0,vt[0]?1:0),Z=new F().crossVectors(vn,L);for(let ue=-1;ue<=1;ue++)for(let se=-1;se<=1;se++){let ie=new me(de,a({color:G[(jt+ue*3+se*5+9)%6],roughness:.35}));ie.quaternion.setFromUnitVectors(Xe,vn),ie.position.copy(vn).multiplyScalar(.0286).addScaledVector(L,ue*ne).addScaledVector(Z,se*ne),ie.position.y+=.0285,Jt.add(ie)}})}h(Jt,{name:"cube puzzle",desc:"Scrambled. Nobody has ever solved it.",use:{label:"Twist it",fn:()=>{s.click&&s.click(),Jt.children.slice(1).forEach(G=>G.material.color.setHex([16777215,16765952,13638684,16742912,1726166,1286986][Math.random()*6|0]))}}});let Ht=Ve(new yt,-.88,-2.06);{let G=new tn({color:2829104,metalness:.6,roughness:.35}),ne=new me(new Bt(.035,.032,.1,20,1,!0),G);ne.position.y=.05,Ht.add(ne),[[14694970,.01,.005,.2],[1710618,-.012,.008,-.15],[15777824,.004,-.012,.1],[2777816,-.006,-.002,-.25]].forEach(([de,Oe,Xe,vt])=>{let jt=new me(new Bt(.004,.004,.15,6),a({color:de,roughness:.4}));jt.position.set(Oe,.08,Xe),jt.rotation.set(vt*.6,0,vt),Ht.add(jt)})}h(Ht,{name:"pencil cup",desc:"Four pens. One works."});let bt=Ve(new yt,-.88,-2.38);{let G=new me(new Bt(.04,.032,.06,18),a({color:12938053,roughness:.9}));G.position.y=.03,bt.add(G);let ne=a({color:6262618,roughness:.7});for(let de=0;de<14;de++){let Oe=new me(new Tn(.014,8,6),ne),Xe=de*2.4,vt=.008+de*.0018;Oe.scale.set(.6,1.6,.6),Oe.position.set(Math.cos(Xe)*vt,.07+(14-de)*.0012,Math.sin(Xe)*vt),Oe.rotation.set(Math.sin(Xe)*.9,0,-Math.cos(Xe)*.9),bt.add(Oe)}}return h(bt,{name:"succulent",desc:"Watered once a month. Thriving out of spite."}),k.setPhoto=K,k}var uf=[{id:"nfm",name:"n0ise FM",sub:"lo-fi, made live in your browser",gen:"lofi"},{id:"gs",name:"Groove Salad",sub:"SomaFM \xB7 downtempo",url:"https://ice1.somafm.com/groovesalad-128-mp3"},{id:"lush",name:"Lush",sub:"SomaFM \xB7 vocals, chill",url:"https://ice1.somafm.com/lush-128-mp3"},{id:"fluid",name:"Fluid",sub:"SomaFM \xB7 instrumental hip-hop",url:"https://ice1.somafm.com/fluid-128-mp3"},{id:"vw",name:"Vaporwaves",sub:"SomaFM",url:"https://ice1.somafm.com/vaporwaves-128-mp3"},{id:"dz",name:"Drone Zone",sub:"SomaFM \xB7 ambient",url:"https://ice1.somafm.com/dronezone-128-mp3"},{id:"dc",name:"DEF CON Radio",sub:"SomaFM \xB7 music for hacking",url:"https://ice1.somafm.com/defcon-128-mp3"},{id:"nts",name:"NTS 1",sub:"live radio, London",url:"https://stream-relay-geo.ntslive.net/stream"},{id:"ws",name:"World Service",sub:"BBC \xB7 news and talk",url:"https://stream.live.vc.bbcmedia.co.uk/bbc_world_service"}];function r0(){let i=null,e=null,t=null,n=!1,s=!1,r={},o=null,a=null,l=null,c=.7,h=()=>{},u=R=>{let z=i.sampleRate*3,N=i.createBuffer(2,z,i.sampleRate);for(let V=0;V<2;V++){let j=N.getChannelData(V),Y=0,ye=0,Q=0,fe=0;for(let he=0;he<z;he++){let Me=Math.random()*2-1;R==="brown"?(Y=(Y+.02*Me)/1.02,j[he]=Y*3.5):R==="pink"?(ye=.99765*ye+Me*.099,Q=.963*Q+Me*.2965,fe=.57*fe+Me*1.0526,j[he]=(ye+Q+fe+Me*.1848)*.18):j[he]=Me}}return N},d=(R,z,N="lowpass",V=.7,j=0)=>{let Y=i.createBufferSource();Y.buffer=R,Y.loop=!0,Y.loopStart=Math.random();let ye=i.createBiquadFilter();ye.type=N,ye.frequency.value=z,ye.Q.value=V;let Q=i.createGain();return Q.gain.value=j,Y.connect(ye).connect(Q).connect(t),Y.start(),{g:Q,f:ye}};function f(R,z){if(s)return;s=!0,i=R,e=z,t=i.createGain(),t.gain.value=1,t.connect(e);let N=u("brown"),V=u("pink");r.pink=V,r.brown=N,r.room=d(N,180,"lowpass",.7,.05),r.city=d(V,500,"bandpass",.5,0),r.cityLow=d(N,120,"lowpass",.7,0),r.rain=null;let j=i.createOscillator();j.frequency.value=15734,r.whine=i.createGain(),r.whine.gain.value=0,j.connect(r.whine).connect(t),j.start(),setTimeout(A,2e3)}let g=(R,z,N,V,j)=>{R.gain.setValueAtTime(0,z),R.gain.linearRampToValueAtTime(V,z+N),R.gain.exponentialRampToValueAtTime(1e-4,z+N+j)};function b(){let R=i.currentTime,z=i.createBufferSource();z.buffer=r.pink;let N=i.createBiquadFilter();N.type="bandpass",N.Q.value=.9;let V=i.createGain(),j=i.createStereoPanner(),Y=3+Math.random()*3,ye=Math.random()<.5?-1:1;N.frequency.setValueAtTime(260,R),N.frequency.linearRampToValueAtTime(520,R+Y*.5),N.frequency.linearRampToValueAtTime(220,R+Y),j.pan.setValueAtTime(-.8*ye,R),j.pan.linearRampToValueAtTime(.8*ye,R+Y),V.gain.setValueAtTime(0,R),V.gain.linearRampToValueAtTime(.16*_.out,R+Y*.5),V.gain.linearRampToValueAtTime(0,R+Y),z.connect(N).connect(V).connect(j).connect(t),z.start(R),z.stop(R+Y+.1)}function m(){let R=i.currentTime,z=2+(Math.random()*5|0),N=2400+Math.random()*1800,V=i.createStereoPanner();V.pan.value=Math.random()*1.6-.8,V.connect(t);for(let j=0;j<z;j++){let Y=i.createOscillator(),ye=i.createGain(),Q=R+j*(.11+Math.random()*.08);Y.frequency.setValueAtTime(N,Q),Y.frequency.exponentialRampToValueAtTime(N*(1.3+Math.random()*.6),Q+.06),Y.frequency.exponentialRampToValueAtTime(N*.9,Q+.1),g(ye,Q,.01,.025*_.out,.1),Y.connect(ye).connect(V),Y.start(Q),Y.stop(Q+.15)}}function p(){let R=i.currentTime,z=i.createOscillator(),N=i.createOscillator(),V=i.createGain(),j=i.createGain(),Y=i.createStereoPanner();Y.pan.value=Math.random()*1.4-.7,z.frequency.value=4300+Math.random()*500,N.frequency.value=28+Math.random()*10,V.gain.value=.5,N.connect(V.gain);let ye=.25+Math.random()*.35;j.gain.setValueAtTime(0,R),j.gain.linearRampToValueAtTime(.012*_.out,R+.03),j.gain.setValueAtTime(.012*_.out,R+ye),j.gain.linearRampToValueAtTime(0,R+ye+.05),z.connect(V).connect(j).connect(Y).connect(t),z.start(R),N.start(R),z.stop(R+ye+.1),N.stop(R+ye+.1)}function y(){let R=i.currentTime,z=i.createBufferSource();z.buffer=r.pink;let N=i.createBiquadFilter();N.type="highpass",N.frequency.value=3e3;let V=i.createGain();g(V,R,.001,.03,.02),z.connect(N).connect(V).connect(t),z.start(R),z.stop(R+.05)}let _={day:0,out:.3,blinds:1,power:!1},M=0;function A(){i&&(setTimeout(A,250),!n&&(Math.random()<.018*(.4+_.day)&&b(),_.day>.4&&Math.random()<.03*_.day&&m(),_.day<.4&&Math.random()<.12*(1-_.day)&&p(),M++,M%4===0&&y()))}function C(R){if(Object.assign(_,R),!i)return;let z=i.currentTime;_.out=(.35+.65*_.blinds)*(.45+.55*_.day),r.city.g.gain.setTargetAtTime(.05*_.out,z,.5),r.cityLow.g.gain.setTargetAtTime(.06*_.out,z,.5),r.whine.gain.setTargetAtTime(_.power?.0035:0,z,.2)}function v(){o&&(o.pause(),o.removeAttribute("src"),o.load(),o=null),a&&(a.stop(),a=null),l=null,h(null)}function T(R){if(v(),l=R,R.gen){a=pM(i,t,c,R.gen==="tape"?1:R.v||0),h(R);return}o=new Audio,o.preload="none",o.src=R.url,o.volume=n?0:c,o.play().then(()=>h(R,"playing")).catch(()=>h(R,"error")),o.onerror=()=>h(R,"error"),o.onwaiting=()=>h(R,"buffering"),o.onplaying=()=>h(R,"playing"),h(R,"buffering")}function U(){}function S(R){c=R,o&&(o.volume=n?0:R),a&&a.vol(R)}function P(R){n=R,o&&(o.volume=R?0:c),e&&e.gain.setTargetAtTime(R?0:.6,i.currentTime,.05)}return{init:f,update:C,play:T,stop:v,setVol:S,setMuted:P,get current(){return l},set onState(R){h=R},get level(){return a?a.level():o&&!o.paused?.5+.5*Math.random():0}}}function pM(i,e,t,n){let s=i.createGain();s.gain.value=t*.9;let r=i.createBiquadFilter();r.type="lowpass",r.frequency.value=n===1||n===5?2400:3800,s.connect(r).connect(e);let o=i.createDynamicsCompressor();o.connect(s);let a=[{bpm:74,p:[[62,65,69,72],[67,71,74,77],[60,64,67,71],[57,60,64,67]]},{bpm:84,p:[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]]},{bpm:78,p:[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]]},{bpm:68,p:[[64,67,71,74],[60,64,67,71],[57,60,64,67],[59,62,66,69]]},{bpm:90,p:[[55,58,62,65],[53,57,60,63],[51,55,58,62],[50,53,57,60]]},{bpm:62,p:[[49,52,56,59],[54,57,61,64],[47,51,54,57],[52,56,59,63]]}][n|0]||{bpm:74,p:[]},l=a.bpm,c=60/l,h=c/4,u=i.currentTime+.1,d=0,f=!1,g=0,b=a.p,m=S=>440*Math.pow(2,(S-69)/12),p=i.createBuffer(1,i.sampleRate,i.sampleRate);{let S=p.getChannelData(0);for(let P=0;P<S.length;P++)S[P]=Math.random()*2-1}let y=i.createBufferSource();{let S=i.createBuffer(1,i.sampleRate*2,i.sampleRate),P=S.getChannelData(0);for(let z=0;z<P.length;z++)P[z]=Math.random()<9e-4?(Math.random()-.5)*.8:(Math.random()-.5)*.01;y.buffer=S,y.loop=!0;let R=i.createGain();R.gain.value=.35,y.connect(R).connect(s),y.start()}let _=S=>{let P=i.createOscillator(),R=i.createGain();P.frequency.setValueAtTime(120,S),P.frequency.exponentialRampToValueAtTime(42,S+.12),R.gain.setValueAtTime(.9,S),R.gain.exponentialRampToValueAtTime(.001,S+.3),P.connect(R).connect(o),P.start(S),P.stop(S+.32),g=1},M=S=>{let P=i.createBufferSource();P.buffer=p;let R=i.createBiquadFilter();R.type="bandpass",R.frequency.value=1800,R.Q.value=.6;let z=i.createGain();z.gain.setValueAtTime(.45,S),z.gain.exponentialRampToValueAtTime(.001,S+.18),P.connect(R).connect(z).connect(o),P.start(S),P.stop(S+.2)},A=(S,P)=>{let R=i.createBufferSource();R.buffer=p;let z=i.createBiquadFilter();z.type="highpass",z.frequency.value=7e3;let N=i.createGain();N.gain.setValueAtTime(P,S),N.gain.exponentialRampToValueAtTime(.001,S+.05),R.connect(z).connect(N).connect(o),R.start(S),R.stop(S+.06)},C=(S,P,R)=>P.forEach((z,N)=>{let V=i.createOscillator(),j=i.createOscillator(),Y=i.createGain();V.type="sine",j.type="triangle",V.frequency.value=m(z),j.frequency.value=m(z)*2.001;let ye=S+N*.012;Y.gain.setValueAtTime(0,ye),Y.gain.linearRampToValueAtTime(.07,ye+.015),Y.gain.exponentialRampToValueAtTime(.02,ye+.5),Y.gain.exponentialRampToValueAtTime(.001,ye+R);let Q=i.createGain();Q.gain.value=.25,V.connect(Y),j.connect(Q).connect(Y),Y.connect(o),V.start(ye),j.start(ye),V.stop(ye+R+.05),j.stop(ye+R+.05)}),v=(S,P,R)=>{let z=i.createOscillator(),N=i.createGain();z.type="sine",z.frequency.value=m(P-24),N.gain.setValueAtTime(.35,S),N.gain.exponentialRampToValueAtTime(.001,S+R),z.connect(N).connect(o),z.start(S),z.stop(S+R+.05)},T=S=>S%2?h*.18:0;function U(){if(!f){for(;u<i.currentTime+.25;){let S=d%16,P=Math.floor(d/16)%4,R=u+T(S);(S===0||S===10||S===7&&Math.random()<.4)&&_(R),(S===4||S===12)&&M(R+.01),S%2===0?A(R,S%4?.08:.14):Math.random()<.3&&A(R,.04),S===0&&C(R,b[P],c*3.6),S===8&&Math.random()<.6&&C(R,b[P].slice(1).map(z=>z+12),c*1.5),S===0&&v(R,b[P][0],c*1.8),S===10&&v(R,b[P][0]+(Math.random()<.5?7:0),c*1.2),u+=h,d++}g*=.9,setTimeout(U,50)}}return U(),{stop(){f=!0,s.gain.setTargetAtTime(0,i.currentTime,.1),setTimeout(()=>{try{y.stop()}catch{}s.disconnect()},600)},vol(S){s.gain.setTargetAtTime(S*.9,i.currentTime,.05)},level(){return g}}}Cn();Cn();var o0=new F,mM=new bn,a0=new F,Dh=class extends dn{constructor(e=document.createElement("div")){super(),this.isCSS3DObject=!0,this.element=e,this.element.style.position="absolute",this.element.style.pointerEvents="auto",this.element.style.userSelect="none",this.element.setAttribute("draggable",!1),this.addEventListener("removed",function(){this.traverse(function(t){t.element&&t.element instanceof t.element.ownerDocument.defaultView.Element&&t.element.parentNode!==null&&t.element.remove()})})}copy(e,t){return super.copy(e,t),this.element=e.element.cloneNode(!0),this}};var ms=new ut,gM=new ut,Nh=class{constructor(e={}){let t=this,n,s,r,o,a={camera:{style:""},objects:new WeakMap},l=e.element!==void 0?e.element:document.createElement("div");l.style.overflow="hidden",this.domElement=l;let c=document.createElement("div");c.style.transformOrigin="0 0",c.style.pointerEvents="none",l.appendChild(c);let h=document.createElement("div");h.style.transformStyle="preserve-3d",c.appendChild(h),this.getSize=function(){return{width:n,height:s}},this.render=function(m,p){let y=p.projectionMatrix.elements[5]*o;p.view&&p.view.enabled?(c.style.transform=`translate( ${-p.view.offsetX*(n/p.view.width)}px, ${-p.view.offsetY*(s/p.view.height)}px )`,c.style.transform+=`scale( ${p.view.fullWidth/p.view.width}, ${p.view.fullHeight/p.view.height} )`):c.style.transform="",m.matrixWorldAutoUpdate===!0&&m.updateMatrixWorld(),p.parent===null&&p.matrixWorldAutoUpdate===!0&&p.updateMatrixWorld();let _,M;p.isOrthographicCamera&&(_=-(p.right+p.left)/2,M=(p.top+p.bottom)/2);let A=p.view&&p.view.enabled?p.view.height/p.view.fullHeight:1,C=p.isOrthographicCamera?`scale( ${A} )scale(`+y+")translate("+u(_)+"px,"+u(M)+"px)"+d(p.matrixWorldInverse):`scale( ${A} )translateZ(`+y+"px)"+d(p.matrixWorldInverse),T=(p.isPerspectiveCamera?"perspective("+y+"px) ":"")+C+"translate("+r+"px,"+o+"px)";a.camera.style!==T&&(h.style.transform=T,a.camera.style=T),b(m,m,p,C)},this.setSize=function(m,p){n=m,s=p,r=n/2,o=s/2,l.style.width=m+"px",l.style.height=p+"px",c.style.width=m+"px",c.style.height=p+"px",h.style.width=m+"px",h.style.height=p+"px"};function u(m){return Math.abs(m)<1e-10?0:m}function d(m){let p=m.elements;return"matrix3d("+u(p[0])+","+u(-p[1])+","+u(p[2])+","+u(p[3])+","+u(p[4])+","+u(-p[5])+","+u(p[6])+","+u(p[7])+","+u(p[8])+","+u(-p[9])+","+u(p[10])+","+u(p[11])+","+u(p[12])+","+u(-p[13])+","+u(p[14])+","+u(p[15])+")"}function f(m){let p=m.elements;return"translate(-50%,-50%)"+("matrix3d("+u(p[0])+","+u(p[1])+","+u(p[2])+","+u(p[3])+","+u(-p[4])+","+u(-p[5])+","+u(-p[6])+","+u(-p[7])+","+u(p[8])+","+u(p[9])+","+u(p[10])+","+u(p[11])+","+u(p[12])+","+u(p[13])+","+u(p[14])+","+u(p[15])+")")}function g(m){m.isCSS3DObject&&(m.element.style.display="none");for(let p=0,y=m.children.length;p<y;p++)g(m.children[p])}function b(m,p,y,_){if(m.visible===!1){g(m);return}if(m.isCSS3DObject){let M=m.layers.test(y.layers)===!0,A=m.element;if(A.style.display=M===!0?"":"none",M===!0){m.onBeforeRender(t,p,y);let C;m.isCSS3DSprite?(ms.copy(y.matrixWorldInverse),ms.transpose(),m.rotation2D!==0&&ms.multiply(gM.makeRotationZ(m.rotation2D)),m.matrixWorld.decompose(o0,mM,a0),ms.setPosition(o0),ms.scale(a0),ms.elements[3]=0,ms.elements[7]=0,ms.elements[11]=0,ms.elements[15]=1,C=f(ms)):C=f(m.matrixWorld);let v=a.objects.get(m);if(v===void 0||v.style!==C){A.style.transform=C;let T={style:C};a.objects.set(m,T)}A.parentNode!==h&&h.appendChild(A),m.onAfterRender(t,p,y)}}for(let M=0,A=m.children.length;M<A;M++)b(m.children[M],p,y,_)}}};var l0="n0ise-room-tv",Un={x:0,y:1.89,z:-2.47,w:1.04,h:.585};function xM(i){if(i=(i||"").trim(),!i)return null;let e=i.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/);if(e){let t=(i.match(/[?&]t=(\d+)/)||[])[1];return{kind:"frame",src:`https://www.youtube-nocookie.com/embed/${e[1]}?autoplay=1&playsinline=1&rel=0&modestbranding=1${t?"&start="+t:""}`}}return e=i.match(/vimeo\.com\/(?:video\/)?(\d+)/),e?{kind:"frame",src:`https://player.vimeo.com/video/${e[1]}?autoplay=1`}:(e=i.match(/twitch\.tv\/(\w+)/),e?{kind:"frame",src:`https://player.twitch.tv/?channel=${e[1]}&parent=${location.hostname}`}:/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(i)?{kind:"video",src:i}:/^https:\/\//.test(i)?{kind:"frame",src:i}:null)}function c0(i,{interactive:e}){let t=new yt;t.position.set(Un.x,Un.y,Un.z),i.add(t);let n=new me(new Tt(Un.w+.018,Un.h+.018,.022),new tn({color:789518,roughness:.35,clearcoat:.4}));t.add(n);let s=new tn({color:328966,roughness:.08,clearcoat:1,clearcoatRoughness:.05,emissive:0}),r=new me(new Zt(Un.w,Un.h),s);r.position.z=.0116,t.add(r);let o=new me(new Tn(.003,8,8),new Gt({color:16719904}));o.position.set(Un.w/2-.01,-Un.h/2-.005,.012),t.add(o);let a=new me(new Tt(.08,.08,.04),new Sn({color:546,metalness:.6,roughness:.4}));a.position.z=-.03,t.add(a),n.castShadow=!0,t.traverse(P=>P.userData.action="tv"),e.push(t);let l=new En(480,270),c=new Wn(58,16/9,.05,12);c.position.set(-2.65,2.83,1.6);let h=new Gt({map:l.texture,color:11068671}),u=document.createElement("canvas");u.width=512,u.height=288;let d=u.getContext("2d"),f=new di(u),g=new me(r.geometry,new Gt({map:f,transparent:!0,depthWrite:!1}));g.position.z=.012,g.userData.action="tv",t.add(g);let b=0;function m(P,R,z){if(A||R<b)return;b=R+.125,c.lookAt(z.x*.55,.75,z.z*.55-.55);let N=P.getRenderTarget();r.visible=g.visible=!1;try{P.setRenderTarget(l),P.render(i,c)}finally{P.setRenderTarget(N),r.visible=g.visible=!0}r.material=h,d.clearRect(0,0,512,288),d.fillStyle="rgba(0,0,0,.2)";for(let V=0;V<288;V+=4)d.fillRect(0,V,512,1);d.fillStyle="#fa4639",d.fillRect(20,20,14,14),d.font="bold 20px monospace",d.fillStyle="white",d.fillText("LIVE  /  01",46,34),d.fillText(new Date().toTimeString().slice(0,8),392,266),f.needsUpdate=!0}let p=new wn(10469631,0,2.2,2);p.position.set(Un.x,Un.y,Un.z+.35),i.add(p);let y=new Nh;y.setSize(innerWidth,innerHeight);let _=y.domElement;_.id="css3d",document.body.insertBefore(_,document.getElementById("grain"));let M=new Cs,A=null,C=1280;function v(P){T();let R=document.createElement("div");R.className="tvwrap",R.style.width=C+"px",R.style.height=Math.round(C*Un.h/Un.w)+"px";let z;P.kind==="video"?(z=document.createElement("video"),z.src=P.src,z.autoplay=!0,z.controls=!0,z.playsInline=!0,z.loop=!0):(z=document.createElement("iframe"),z.src=P.src,z.allow="autoplay; encrypted-media; picture-in-picture; fullscreen",z.allowFullscreen=!0,z.referrerPolicy="strict-origin-when-cross-origin",z.title="TV"),r.material=s,g.visible=!1,R.appendChild(z),A=new Dh(R);let N=Un.w/C;A.scale.setScalar(N),A.position.set(Un.x,Un.y,Un.z+.012),M.add(A),o.material.color.set(3211104),p.intensity=.5,s.emissive.set(659488)}function T(){A&&(M.remove(A),A.element.remove(),A=null),o.material.color.set(16719904),p.intensity=0,s.emissive.set(0)}let U=null;try{U=localStorage.getItem(l0)}catch{}let S=!0;return{preview:m,group:t,get on(){return!!A},get last(){return U},play(P){let R=xM(P);if(!R)return!1;U=P;try{localStorage.setItem(l0,P)}catch{}return v(R),!0},off:T,setVisible(P){S=P,_.style.visibility=P?"visible":"hidden"},setInteractive(P){_.classList.toggle("live",P)},render(P){A&&S&&(p.intensity=.35+Math.random()*.15,y.render(M,P))},resize(){y.setSize(innerWidth,innerHeight)},viewPose(){return{pos:new F(Un.x-.15,Un.y-.05,Un.z+1.25),look:new F(Un.x,Un.y,Un.z),fov:50}}}}Cn();var df={monitor:[.32,1.32,-2],shelf:[2.78,2.02,-1.2],window:[-2.2,1.25,-2.3],park:[2.1,1.1,.1],wall:[-2.5,1.9,-.4],tv:[2.32,2.1,-2.3],chair:[.3,1.1,-1],lamp:[-.7,1.35,-2]},h0=[[-1.75,.55,-2.15,"behind the plant"],[0,.18,-2.25,"under the desk"],[2.86,1.88,-.5,"between the books"],[2.15+.333,.83,.1+.117,"in the bowl"],[-2.6,.62,-.05,"on the stool"],[1.1,.62,-2.2,"in the bin"]],yM={hello:["Oh. Hi.","You came back.","It's quieter in here than in Studio."],idle:["I like this room.","Have you looked out the window at night?","The tape in the drawer is mine. Don't tell anyone.","Try the blacklight with the lamps off.","Type my name. Well, the room's name.","Somewhere there's a letter under the desk.","The plank goes all the way up to the table."],skate:["Go!","Grind the bowl. Round and round.","I can't skate. No feet."],paint:["Ooh, colour.","Hold still and it drips."],pick:["Looking at that one.","Careful, that's fragile. Probably."],night:["Zzz.","\u2026five more minutes."],caught:["Hey!","You found me.","Okay okay, I'll come out."]},ar=i=>{let e=yM[i];return e[Math.random()*e.length|0]};function vM(){return globalThis.N0body?Promise.resolve(globalThis.N0body):new Promise((i,e)=>{let t=document.createElement("script");t.src="studio-app/n0body.js",t.onload=()=>{try{i(globalThis.N0body||(0,eval)("N0body"))}catch(n){e(n)}},t.onerror=e,document.head.appendChild(t)})}function u0({scene:i,camera:e,interactive:t,toast:n,onCaught:s}){let r=document.createElement("canvas");r.width=r.height=160,r.setAttribute("aria-hidden","true"),r.style.cssText="position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none;z-index:0",document.body.appendChild(r);let o=new di(r);o.colorSpace=hn,o.minFilter=Xn;let a=new mn({uniforms:{map:{value:o},tint:{value:new rt(1,1,1)},op:{value:1}},transparent:!0,depthWrite:!1,blending:qn,vertexShader:"varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}",fragmentShader:"uniform sampler2D map;uniform vec3 tint;uniform float op;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;c=max(c-vec3(.12),0.)*1.25;gl_FragColor=vec4(c*tint*op,1.);}"}),l=new me(new Zt(1,1),a);l.scale.setScalar(.34),l.renderOrder=5,l.userData={action:"ghost",noCast:!0},l.frustumCulled=!1,i.add(l),t.push(l);let c=new wn(14674175,.12,1.4,2);i.add(c);let h=document.createElement("div");h.id="ghostSay",document.body.appendChild(h);let u=null,d="monitor",f=new F(...df.monitor),g=f.clone(),b=null,m=0,p=0,y=8,_=null,M=!1;l.position.copy(g),vM().then(S=>{u=S.create({canvas:r,size:160,options:{effect:"DITHER",reverse:!0},ignoreReduced:!1}),u.setMood&&u.setMood("CURIOUS"),setTimeout(()=>A(ar("hello")),2500)}).catch(()=>{l.visible=!1});function A(S,P=3.2){S&&(h.textContent=S,h.classList.add("on"),p=P)}function C(S){d=S,f.set(...df[S]),b=null}function v(){let S=h0[Math.random()*h0.length|0];b=S,f.set(S[0],S[1],S[2])}let T=new F,U={get obj(){return l},react(S){if(u){try{u.react(S)}catch{}M&&S!=="idle"&&(M=!1)}},say:A,poke(){u&&(u.poke&&u.poke(),b?(m++,A(ar("caught")),m>=3&&s&&s(),n&&n(`Found N0BODY ${b[3]} \xB7 ${Math.min(m,3)}/3`),b=null,C("monitor"),setTimeout(()=>v(),9e3)):(A(ar(Math.random()<.5?"idle":"hello")),Math.random()<.5&&setTimeout(()=>{v(),A("Bet you can't find me.",2)},2200)))},follow(S){_=S},nudge(S){S==="paint"?(C("wall"),A(ar("paint"))):S==="pick"?A(ar("pick")):S==="skate"&&A(ar("skate"))},tick(S,P,{night:R,state:z}){if(_){_.getWorldPosition(T);let V=new F().setFromMatrixColumn(e.matrixWorld,0);f.copy(T).addScaledVector(V,.16+Math.sin(P*.7)*.03).add(new F(0,.13+Math.sin(P*1.1)*.02,0))}else if(!b&&(y-=S,y<=0))if(y=14+Math.random()*16,Math.random()<.35)v();else{let V=Object.keys(df);C(V[Math.random()*V.length|0]),Math.random()<.4&&!R&&A(ar("idle"))}g.lerp(f,1-Math.exp(-S*(_?3:1.1))),l.position.copy(g),l.position.y+=Math.sin(P*1.6)*.025;let N=_?.07:b?.16:.34;if(l.scale.setScalar(l.scale.x+(N-l.scale.x)*Math.min(1,S*3)),a.uniforms.op.value=b?.55:1,c.position.copy(l.position),c.intensity=(R?.35:.08)*(b?.3:1)*(_?.06:1),R&&!M&&!_&&Math.random()<S*.01&&u){M=!0;try{u.setMood("SLEEP")}catch{}A(ar("night"),2)}if(u&&u.frames!==U._f&&(U._f=u.frames,o.needsUpdate=!0),_&&p>0&&(p=Math.min(p,1.2)),p>0){p-=S,T.copy(l.position),T.y+=l.scale.y*.6,T.project(e);let V=T.z<1&&Math.abs(T.x)<1.1&&Math.abs(T.y)<1.1&&z!=="site";h.style.transform=`translate(${(T.x+1)/2*innerWidth}px,${(1-T.y)/2*innerHeight}px) translate(-50%,-120%)`,h.style.opacity=V?1:0,p<=0&&h.classList.remove("on")}}};return U}var d0={zine:{title:"n0ise zine #3",secret:"zine",pages:["<h3>How to degauss</h3><p>Old monitors build up magnetism and the colours bruise at the corners. The fix is a button that sends a big decaying current through a coil round the tube. You hear a <i>thunk</i> and a hum, the picture wobbles, and the colour comes back clean.</p><p>Every time you switch on the monitor in this room, it degausses. Listen for it.</p>","<h3>The noise floor</h3><p>Every recording has a level below which there is only hiss: the noise floor. Most people spend their time trying to get above it.</p><p>We think the interesting stuff lives down there. Grain, static, the room tone between songs. Turn the radio off and listen to the room for a minute.</p>","<h3>Skate the room</h3><p>Free skate starts on the floor. The plank by the table goes all the way up. The table edge is grindable all the way round. The bowl has steel coping: ride it in a circle long enough and something happens.</p><p>Five letters are hidden around the room. One is somewhere you would only look if you were very small.</p>","<h3>N0BODY speaks</h3><p>Specimen 003 started in Studio, watching layers. It got bored and moved in here. It likes the monitor, the window at night, and hiding.</p><p>If you see a faint dithered shape somewhere strange, click it. It pretends to be annoyed. It is not annoyed.</p>",'<h3>Back page</h3><p>Things we know are in this room: a tape nobody admits to, a photo under the keyboard, writing that only shows in the dark, and a record that says do not play.</p><p class="sig">\u2014 made at night, photocopied at the library, left on the floor for you</p>']},sketch:{title:"sketchbook",pages:['<h3>p. 1</h3><p class="hand">ideas for the room:<br>\xB7 window you can actually look out of<br>\xB7 a radio that plays real stations<br>\xB7 the ghost should live here<br>\xB7 skateable floor??</p>','<h3>p. 7</h3><p class="hand">CRT colour test: red bleeds, green is sharp, blue is soft. Shadow mask = tiny dots. The phosphor glow lingers. Try scanline depth 55.</p>','<h3>p. 12</h3><p class="hand">trick list:<br>hold space, let go = ollie<br>J + arrow = flip (\u2190 kick, \u2192 heel, \u2191 tre, \u2193 varial)<br>K + arrow = grab<br>shift = manual (balance!)<br>Q / E spin \xB7 on vert you come back down by yourself</p>','<h3>p. 13</h3><p class="hand">the bowl: 2.7 high, steel coping, 4.2 radius. Grind it all the way round and do not look at the balance bar.</p>']}};Cn();var Uh=class extends Cs{constructor(){super(),this.name="RoomEnvironment",this.position.y=-3.5;let e=new Tt;e.deleteAttribute("uv");let t=new Sn({side:Nn}),n=new Sn,s=new wn(16777215,900,28,2);s.position.set(.418,16.199,.3),this.add(s);let r=new me(e,t);r.position.set(-.757,13.219,.717),r.scale.set(31.713,28.305,28.591),this.add(r);let o=new Ri(e,n,6),a=new dn;a.position.set(-10.906,2.009,1.846),a.rotation.set(0,-.195,0),a.scale.set(2.328,7.905,4.651),a.updateMatrix(),o.setMatrixAt(0,a.matrix),a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),a.updateMatrix(),o.setMatrixAt(1,a.matrix),a.position.set(6.167,.857,7.803),a.rotation.set(0,.561,0),a.scale.set(3.927,6.285,3.687),a.updateMatrix(),o.setMatrixAt(2,a.matrix),a.position.set(-2.017,.018,6.124),a.rotation.set(0,.333,0),a.scale.set(2.002,4.566,2.064),a.updateMatrix(),o.setMatrixAt(3,a.matrix),a.position.set(2.291,-.756,-2.621),a.rotation.set(0,-.286,0),a.scale.set(1.546,1.552,1.496),a.updateMatrix(),o.setMatrixAt(4,a.matrix),a.position.set(-2.193,-.369,-5.547),a.rotation.set(0,.516,0),a.scale.set(3.875,3.487,2.986),a.updateMatrix(),o.setMatrixAt(5,a.matrix),this.add(o);let l=new me(e,Fo(50));l.position.set(-16.116,14.37,8.208),l.scale.set(.1,2.428,2.739),this.add(l);let c=new me(e,Fo(50));c.position.set(-16.109,18.021,-8.207),c.scale.set(.1,2.425,2.751),this.add(c);let h=new me(e,Fo(17));h.position.set(14.904,12.198,-1.832),h.scale.set(.15,4.265,6.331),this.add(h);let u=new me(e,Fo(43));u.position.set(-.462,8.89,14.52),u.scale.set(4.38,5.441,.088),this.add(u);let d=new me(e,Fo(20));d.position.set(3.235,11.486,-12.541),d.scale.set(2.5,2,.1),this.add(d);let f=new me(e,Fo(100));f.position.set(0,20,0),f.scale.set(1,.1,1),this.add(f)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function Fo(i){return new La({color:0,emissive:16777215,emissiveIntensity:i})}Cn();Cn();var dl=class i extends me{constructor(){let e=i.SkyShader,t=new mn({name:e.name,uniforms:ii.clone(e.uniforms),vertexShader:e.vertexShader,fragmentShader:e.fragmentShader,side:Nn,depthWrite:!1});super(new Tt(1,1,1),t),this.isSky=!0}};dl.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new F},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0}},vertexShader:`
		uniform vec3 sunPosition;
		uniform float rayleigh;
		uniform float turbidity;
		uniform float mieCoefficient;

		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying float vSunfade;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		// constants for atmospheric scattering
		const float e = 2.71828182845904523536028747135266249775724709369995957;
		const float pi = 3.141592653589793238462643383279502884197169;

		// wavelength of used primaries, according to preetham
		const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
		// this pre-calculation replaces older TotalRayleigh(vec3 lambda) function:
		// (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
		const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

		// mie stuff
		// K coefficient for the primaries
		const float v = 4.0;
		const vec3 K = vec3( 0.686, 0.678, 0.666 );
		// MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
		const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );

		// earth shadow hack
		// cutoffAngle = pi / 1.95;
		const float cutoffAngle = 1.6110731556870734;
		const float steepness = 1.5;
		const float EE = 1000.0;

		float sunIntensity( float zenithAngleCos ) {
			zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
			return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
		}

		vec3 totalMie( float T ) {
			float c = ( 0.2 * T ) * 10E-18;
			return 0.434 * c * MieConst;
		}

		void main() {

			vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
			vWorldPosition = worldPosition.xyz;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			gl_Position.z = gl_Position.w; // set z to camera.far

			vSunDirection = normalize( sunPosition );

			vSunE = sunIntensity( vSunDirection.y );

			vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );

			float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );

			// extinction (absorption + out scattering)
			// rayleigh coefficients
			vBetaR = totalRayleigh * rayleighCoefficient;

			// mie coefficients
			vBetaM = totalMie( turbidity ) * mieCoefficient;

		}`,fragmentShader:`
		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		uniform float mieDirectionalG;
		uniform float cloudScale;
		uniform float cloudSpeed;
		uniform float cloudCoverage;
		uniform float cloudDensity;
		uniform float cloudElevation;
		uniform float showSunDisc;
		uniform float time;

		// gradient at a lattice corner; sinless hash so every GPU produces the same clouds
		vec2 gradient( vec2 i ) {
			vec3 p = fract( i.xyx * vec3( 0.1031, 0.1030, 0.0973 ) );
			p += dot( p, p.yzx + 33.33 );
			return fract( ( p.xx + p.yz ) * p.zy ) * 2.0 - 1.0;
		}

		// 2D gradient noise: isotropic lobes like Perlin at value-noise cost
		float noise( vec2 p ) {
			vec2 i = floor( p );
			vec2 f = fract( p );
			vec2 u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); // quintic fade
			float a = dot( gradient( i ), f );
			float b = dot( gradient( i + vec2( 1.0, 0.0 ) ), f - vec2( 1.0, 0.0 ) );
			float c = dot( gradient( i + vec2( 0.0, 1.0 ) ), f - vec2( 0.0, 1.0 ) );
			float d = dot( gradient( i + vec2( 1.0, 1.0 ) ), f - vec2( 1.0, 1.0 ) );
			return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y ) * 1.6; // ~[-1,1]
		}

		// fbm; per-octave drift makes clouds billow instead of scrolling as a rigid stamp
		float fbm( vec2 p, float drift ) {
			float result = 0.0;
			float amplitude = 1.0;
			for ( int i = 0; i < 4; i ++ ) {
				result += amplitude * noise( p );
				amplitude *= 0.5;
				p = p * 2.0 + drift;
			}
			return result;
		}

		// constants for atmospheric scattering
		const float pi = 3.141592653589793238462643383279502884197169;

		const float n = 1.0003; // refractive index of air
		const float N = 2.545E25; // number of molecules per unit volume for air at 288.15K and 1013mb (sea level -45 celsius)

		// optical length at zenith for molecules
		const float rayleighZenithLength = 8.4E3;
		const float mieZenithLength = 1.25E3;
		// 66 arc seconds -> degrees, and the cosine of that
		const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;

		// 3.0 / ( 16.0 * pi )
		const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
		// 1.0 / ( 4.0 * pi )
		const float ONE_OVER_FOURPI = 0.07957747154594767;

		float rayleighPhase( float cosTheta ) {
			return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
		}

		float hgPhase( float cosTheta, float g ) {
			float g2 = pow( g, 2.0 );
			float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
			return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
		}

		void main() {

			vec3 direction = normalize( vWorldPosition - cameraPosition );

			// optical length
			// cutoff angle at 90 to avoid singularity in next formula.
			float zenithAngle = acos( max( 0.0, direction.y ) );
			float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
			float sR = rayleighZenithLength * inverse;
			float sM = mieZenithLength * inverse;

			// combined extinction factor
			vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );

			// in scattering
			float cosTheta = dot( direction, vSunDirection );

			float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
			vec3 betaRTheta = vBetaR * rPhase;

			float mPhase = hgPhase( cosTheta, mieDirectionalG );
			vec3 betaMTheta = vBetaM * mPhase;

			vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
			Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - vSunDirection.y, 5.0 ), 0.0, 1.0 ) );

			// nightsky
			float theta = acos( direction.y ); // elevation --> y-axis, [-pi/2, pi/2]
			float phi = atan( direction.z, direction.x ); // azimuth --> x-axis [-pi/2, pi/2]
			vec2 uv = vec2( phi, theta ) / vec2( 2.0 * pi, pi ) + vec2( 0.5, 0.0 );
			vec3 L0 = vec3( 0.1 ) * Fex;

			// composition + solar disc
			float sundisc = clamp( ( cosTheta - sunAngularDiameterCos ) * 50000.0, 0.0, 1.0 ) * showSunDisc;
			vec3 sundiscColor = ( 760.0 * sundisc ) * min( vSunE * Fex, 80.0 );

			vec3 texColor = ( Lin + L0 ) * 0.04 + sundiscColor + vec3( 0.0, 0.0003, 0.00075 );

			// Clouds
			if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {

				// Project to cloud plane (higher elevation = clouds appear lower/closer)
				float elevation = mix( 1.0, 0.1, cloudElevation );
				vec2 cloudUV = direction.xz / ( direction.y * elevation );
				cloudUV *= cloudScale;
				cloudUV += time * cloudSpeed;

				// Cloud density field
				float evolve = time * cloudSpeed * 300.0;
				float cloudNoise = clamp( fbm( cloudUV * 1000.0, evolve ) * 0.7 + 0.5, 0.0, 1.0 );

				// Large-scale coverage variation: clear gaps next to dense banks
				float region = noise( cloudUV * 300.0 ) * 0.37 + 0.5;
				float cov = clamp( cloudCoverage + ( region - 0.5 ) * 0.6, 0.0, 1.0 );

				// Carve clouds where noise rises above the coverage level
				float threshold = 1.0 - cov;
				float cloudMask = smoothstep( threshold, threshold + 0.3, cloudNoise );

				// Fade clouds near horizon (adjusted by elevation)
				float horizonFade = smoothstep( 0.0, 0.03 + 0.06 * cloudElevation, direction.y );
				cloudMask *= horizonFade;

				// Cloud lighting from the sky's own radiance
				float dayFactor = smoothstep( -0.08, 0.3, vSunDirection.y );
				vec3 sunColor = vSunE * Fex * 0.22 * 0.04; // 0.22 ~ albedo/pi, 0.04 = exposure; the aerial composite adds the eye-leg extinction
				vec3 skyAmbient = Lin * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

				// Beer-powder self-shadow from the sampled density
				float depth = max( 0.0, cloudNoise - threshold );
				float beer = exp( depth * -4.0 );
				float powder = 1.0 - beer * beer; // beer*beer == exp(-8*depth)
				float shade = mix( 0.45, 1.0, clamp( beer * powder * 2.6, 0.0, 1.0 ) ); // 2.6 = 1/0.385, normalizes beer*powder peak to 1

				// Henyey-Greenstein forward lobe ( g = 0.7 ): silver lining on rims toward the sun
				float silver = clamp( 0.51 / pow( 1.49 - cosTheta * 1.4, 1.5 ), 0.0, 3.0 ); // 0.51=1-g^2, 1.49=1+g^2, 1.4=2g
				float edge = cloudMask * ( 1.0 - cloudMask ) * 4.0;

				vec3 cloudColor = skyAmbient + sunColor * shade;
				cloudColor += sunColor * silver * edge * 0.6;
				cloudColor *= max( dayFactor, 0.03 );

				// Cloud opacity via Beer's law: density sets how solid the clouds get
				float alpha = ( 1.0 - exp( depth * cloudDensity * -12.0 ) ) * horizonFade;

				// Occlude the sun disc/glow behind opaque cloud
				texColor -= L0 * 0.04 * alpha;

				// Composite through the atmosphere so distant clouds dissolve into haze
				vec3 cloudAerial = mix( texColor, cloudColor, Fex );
				texColor = mix( texColor, cloudAerial, alpha );

			}

			gl_FragColor = vec4( texColor, 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};var gs=i=>new rt(i),Oo=(i,e,t)=>{let n=Math.min(1,Math.max(0,(t-i)/(e-i)));return n*n*(3-2*n)},Bo=()=>{let i=new Date;return i.getHours()+i.getMinutes()/60+i.getSeconds()/3600},xn=-9.5;function f0(i,{center:e,mobile:t}){let n=new yt;i.add(n);let s=new dl;s.scale.setScalar(900),n.add(s);let r=s.material.uniforms;Object.assign(r.turbidity,{value:4.5}),r.rayleigh.value=1.4,r.mieCoefficient.value=.004,r.mieDirectionalG.value=.82,r.cloudCoverage.value=.42,r.cloudDensity.value=.5,r.cloudElevation.value=.6,r.gain={value:1},r.night={value:0},r.moonDir={value:new F(0,1,0)},s.material.fragmentShader=s.material.fragmentShader.replace("uniform float time;",`uniform float time;uniform float gain;uniform float night;uniform vec3 moonDir;
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`).replace("gl_FragColor = vec4( texColor, 1.0 );",`
     vec3 dir=normalize(vWorldPosition-cameraPosition);
     texColor*=gain;
     // night: deep blue base, stars that twinkle, a moon with a soft halo
     vec3 nb=mix(vec3(.012,.018,.04),vec3(.002,.004,.012),clamp(dir.y*1.6,0.,1.));
     texColor+=nb*night;
     vec3 sp=floor(dir*420.);float st=hs(sp);float s=step(.9965,st)*smoothstep(.02,.25,dir.y);
     texColor+=vec3(.9,.95,1.)*s*night*(.5+.5*sin(time*3.+st*90.))*1.4;
     float md=dot(dir,normalize(moonDir));
     texColor+=vec3(.95,.97,1.)*smoothstep(.99985,.9999,md)*night*3.;
     texColor+=vec3(.35,.45,.7)*pow(max(md,0.),900.)*night*.5;
     gl_FragColor = vec4( texColor, 1.0 );`);let o=n.children.length,a=H=>new Sn(H),l=(H,J,D)=>{let X=document.createElement("canvas");X.width=H,X.height=J,D(X.getContext("2d"),H,J);let $=new di(X);return $.colorSpace=hn,$.anisotropy=8,$},c=9,h=()=>(c=c*16807%2147483647)/2147483647,u=l(1024,256,(H,J,D)=>{H.fillStyle="#2b2b2e",H.fillRect(0,0,J,D);for(let X=0;X<9e3;X++)H.fillStyle=`rgba(${120+h()*80|0},${120+h()*80|0},${120+h()*80|0},.08)`,H.fillRect(h()*J,h()*D,2,2);H.fillStyle="#d8c890";for(let X=0;X<J;X+=64)H.fillRect(X,D/2-3,34,6);H.fillStyle="#bbb",H.fillRect(0,10,J,4),H.fillRect(0,D-14,J,4)});u.wrapS=Kn,u.repeat.set(12,1);let d=new me(new Zt(240,9),a({map:u,roughness:.85}));d.rotation.x=-Math.PI/2,d.position.set(0,xn,-9),d.receiveShadow=!0,n.add(d);let f=a({color:7828332,roughness:.9});[[-3.2,4],[-14.8,4]].forEach(([H,J])=>{let D=new me(new Tt(240,.18,J),f);D.position.set(0,xn+.09,H),D.receiveShadow=!0,n.add(D)});let g=new me(new Zt(600,600),a({color:2237982,roughness:1}));g.rotation.x=-Math.PI/2,g.position.set(0,xn-.02,-200),n.add(g);let b=(H,J)=>l(256,512,(D,X,$)=>{if(D.fillStyle=H?"#000":J,D.fillRect(0,0,X,$),!H)for(let ge=0;ge<4e3;ge++)D.fillStyle=`rgba(0,0,0,${h()*.08})`,D.fillRect(h()*X,h()*$,3,3);for(let ge=14;ge<$-20;ge+=32)for(let ce=12;ce<X-20;ce+=30)H?h()<.24&&(D.fillStyle=["#ffcf86","#ffe4b0","#bcd8ff","#ffb070","#fff3d6"][h()*5|0],D.globalAlpha=.55+h()*.45,D.fillRect(ce+3,ge+4,13,15),D.globalAlpha=1,h()<.4&&(D.fillStyle="rgba(0,0,0,.6)",D.fillRect(ce+2,ge+2,7,20))):(D.fillStyle="#1b2028",D.fillRect(ce,ge,20,24),D.fillStyle="rgba(160,190,220,.25)",D.fillRect(ce+2,ge+2,8,10),D.fillStyle="rgba(255,255,255,.35)",D.fillRect(ce-1,ge+24,22,2))}),m=["#8a5a44","#7a6a5a","#a07a5a","#5b5550","#9a8f80","#6e4a3a","#b8a890"],p=[],y=(H,J,D,X,$,ge)=>{let ce=b(!1,m[ge%m.length]),oe=b(!0);[ce,oe].forEach(xe=>{xe.wrapS=xe.wrapT=Kn,xe.repeat.set(Math.max(.3,D/20),$/45)});let E=a({map:ce,emissiveMap:oe,emissive:16777215,emissiveIntensity:0,roughness:.85}),B=new me(new Tt(D,$,X),E);B.position.set(H,xn+$/2,J),B.castShadow=B.receiveShadow=!0,n.add(B),p.push(E);let k=new me(new Tt(D+.3,.4,X+.3),a({color:3815478,roughness:.9}));if(k.position.set(H,xn+$+.2,J),n.add(k),h()<.5){let xe=new me(new Bt(.9,.9,1.6,12),a({color:5917242,roughness:.9}));xe.position.set(H+D*.2,xn+$+1.2,J),n.add(xe)}},_=["#1d3b2f","#3b1d24","#22283b","#3a2f1a","#2a2a2a"].map((H,J)=>l(256,128,(D,X,$)=>{D.fillStyle=H,D.fillRect(0,0,X,$),D.fillStyle=["#e9d8a6","#f2f2f2","#ffcf86","#a6e3d8","#ff8f70"][J],D.font="bold 30px Arial",D.textAlign="center",D.fillText(["DELI","LAUNDRY","BOOKS","RECORDS","PIZZA"][J],X/2,38),D.fillStyle="#0d1014",D.fillRect(10,52,X-20,$-58),D.fillStyle="rgba(255,220,160,.5)";for(let ge=0;ge<7;ge++)D.fillRect(20+h()*(X-60),60+h()*40,10+h()*24,8+h()*20);D.fillStyle="rgba(255,255,255,.18)",D.fillRect(14,56,X*.35,4)})),M=_.map(H=>{let J=H.image,D=document.createElement("canvas");D.width=J.width,D.height=J.height;let X=D.getContext("2d");X.drawImage(J,0,0),X.globalCompositeOperation="multiply",X.fillStyle="#bbb",X.fillRect(0,0,D.width,D.height);let $=new di(D);return $.colorSpace=hn,$}),A=_.map((H,J)=>a({map:H,emissiveMap:M[J],emissive:16777215,emissiveIntensity:0,roughness:.4})),C=a({color:4867136,roughness:.8}),v=a({color:1842464,metalness:.5,roughness:.6}),T=[8003359,2050606,2240591,7033888],U=-70;for(;U<70;){let H=7+h()*10,J=6.5+h()*6.5,D=U+H/2,X=-19;y(D,-25,H,12,J,h()*9|0);let $=h()*5|0,ge=new me(new Zt(H*.86,3),A[$]);ge.position.set(D,xn+1.7,X+.03),n.add(ge);let ce=new me(new Tt(H*.8,.08,1.1),a({color:T[h()*4|0],roughness:.9}));if(ce.position.set(D,xn+3.35,X+.55),ce.rotation.x=.25,n.add(ce),[[xn+3.6,.25,.3],[xn+J-.25,.5,.6]].forEach(([oe,E,B])=>{let k=new me(new Tt(H+.1,E,B),C);k.position.set(D,oe,X+B/2),n.add(k)}),h()<.5&&J>8.5){let oe=D+(h()-.5)*H*.3;for(let E=xn+6.2;E<xn+J-1;E+=2.9){let B=new me(new Tt(2.6,.06,1),v);B.position.set(oe,E,X+.5),n.add(B);let k=new me(new Tt(2.6,.9,.03),v);k.position.set(oe,E+.45,X+1),n.add(k);let xe=new me(new Tt(.4,3.1,.04),v);xe.position.set(oe+.9,E-1.4,X+.75),xe.rotation.x=.3,n.add(xe)}}U+=H+.1}for(let H=0;H<26;H++)y(-110+H*9+h()*4,-60-h()*30,9+h()*8,10+h()*8,22+h()*50,h()*9|0);let S=l(2048,256,(H,J,D)=>{let X=0;for(;X<J;){let $=20+h()*50,ge=40+h()*190;H.fillStyle="#fff",H.fillRect(X,D-ge,$,ge),h()<.2&&H.fillRect(X+$/2-1,D-ge-30,2,30),X+=$+h()*4}}),P=l(2048,256,(H,J,D)=>{H.fillStyle="#000",H.fillRect(0,0,J,D);for(let X=0;X<2600;X++)H.fillStyle=["#ffd890","#fff0c8","#9fc8ff"][h()*3|0],H.globalAlpha=h(),H.fillRect(h()*J,D-h()*180,2,2);H.globalAlpha=1}),R=new Gt({map:S,transparent:!0,color:7042180,fog:!1,depthWrite:!1,side:Nn,alphaTest:.5}),z=new Gt({map:P,transparent:!0,blending:qn,fog:!1,depthWrite:!1,side:Nn,opacity:0}),N=new Bt(260,260,60,64,1,!0,Math.PI*.65,Math.PI*.7),V=new me(N,R),j=new me(N,z);V.position.set(0,xn+28,0),j.position.copy(V.position),j.scale.setScalar(.999),n.add(V,j);let Y=a({color:2763824,metalness:.6,roughness:.5}),ye=new Sn({color:546,emissive:16757596,emissiveIntensity:0}),Q=l(64,64,H=>{let J=H.createRadialGradient(32,32,0,32,32,32);J.addColorStop(0,"rgba(255,200,130,1)"),J.addColorStop(.25,"rgba(255,170,90,.45)"),J.addColorStop(1,"rgba(255,150,60,0)"),H.fillStyle=J,H.fillRect(0,0,64,64)}),fe=new Wi({map:Q,blending:qn,depthWrite:!1,transparent:!0,opacity:0,fog:!1}),he=[];[[-4.6,-1,3],[-13.4,1,-2]].forEach(([H,J,D])=>{for(let X=-7;X<=7;X++){let $=X*10+D,ge=new me(new Bt(.07,.12,6,8),Y);ge.position.set($,xn+3,H),n.add(ge);let ce=new me(new Bt(.2,.24,.7,8),Y);ce.position.set($,xn+.35,H),n.add(ce);let oe=new me(new Tt(.07,.07,1.4),Y);oe.position.set($,xn+5.95,H+J*.65),n.add(oe);let E=new me(new Tt(.4,.14,.6),ye);E.position.set($,xn+5.9,H+J*1.3),n.add(E);let B=new is(fe);B.scale.set(3,3,1),B.position.set($,xn+5.75,H+J*1.3),n.add(B),he.push([$,H+J*1.3])}});let Me=l(128,128,H=>{let J=H.createRadialGradient(64,64,0,64,64,64);J.addColorStop(0,"rgba(255,180,100,.9)"),J.addColorStop(1,"rgba(255,150,60,0)"),H.fillStyle=J,H.fillRect(0,0,128,128)}),Le=new Gt({map:Me,transparent:!0,blending:qn,depthWrite:!1,opacity:0,fog:!1});he.forEach(([H,J])=>{let D=new me(new Zt(9,9),Le);D.rotation.x=-Math.PI/2,D.position.set(H,xn+.2,J),n.add(D)});let pe=a({color:3878178,roughness:1}),Pe=l(256,256,(H,J,D)=>{H.clearRect(0,0,J,D);for(let X=0;X<150;X++){let $=h()*6.28,ge=Math.sqrt(h())*108,ce=128+Math.cos($)*ge,oe=128+Math.sin($)*ge;H.save(),H.translate(ce,oe),H.rotate(h()*6.28);let E=60+h()*70|0;H.fillStyle=`rgb(${E*.45|0},${E},${E*.35|0})`,H.beginPath(),H.ellipse(0,0,7+h()*4,3.5+h()*2,0,0,6.28),H.fill(),H.restore()}}),Be={value:0},Ne=a({map:Pe,alphaTest:.45,side:An,roughness:.8});Ne.onBeforeCompile=H=>{H.uniforms.uT=Be,H.vertexShader=`uniform float uT;
`+H.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vec3 ip=instanceMatrix[3].xyz;float gw=sin(uT*.9+ip.x*.07)*.5+.5;float w=(sin(uT*1.6+ip.x*.4+ip.y*.9)*.07+sin(uT*4.3+ip.z*2.1+position.x*3.)*.025)*(.4+gw);transformed.x+=w*(1.+position.y*.6);transformed.y+=w*.4*position.x;`)};let Ce=[];for(let H=-7;H<=7;H++)Ce.push([H*11-4+h()*3,-16.2]),Math.abs(H*11+2)>6&&Ce.push([H*11+2+h()*2,-2.6]);let Ge=34,ct=new Ri(new Zt(1.5,1.5),Ne,Ce.length*Ge);ct.castShadow=!0;let Ze=new ut,ft=new bn,et=new pi,Se=new F,te=new F,x=0,Ae=[];Ce.forEach(([H,J])=>{let D=3+h()*1.2,X=1.7+h()*.6,$=new yt;$.position.set(H,xn,J),n.add($),Ae.push($);let ge=new me(new Bt(.12,.2,D,7),pe);ge.position.y=D/2,ge.castShadow=!0,$.add(ge);for(let ce=0;ce<4;ce++){let oe=1.2+h()*.6,E=new me(new Bt(.04,.08,oe,5),pe),B=ce*1.57+h()*.6;E.position.set(Math.cos(B)*oe*.3,D-.3+h()*.5,Math.sin(B)*oe*.3),E.rotation.set(Math.sin(B)*.8,0,-Math.cos(B)*.8),$.add(E)}for(let ce=0;ce<Ge;ce++){let oe=h()*6.28,E=h()*2-1,B=Math.cbrt(h());Se.set(H+Math.cos(oe)*Math.sqrt(1-E*E)*X*B,xn+D+.7+E*X*.8*B,J+Math.sin(oe)*Math.sqrt(1-E*E)*X*B),et.set(h()*6.28,h()*6.28,h()*6.28),ft.setFromEuler(et);let k=.8+h()*.6;te.set(k,k,k),Ze.compose(Se,ft,te),ct.setMatrixAt(x++,Ze)}}),ct.instanceMatrix.needsUpdate=!0,n.add(ct);let q=new me(new Tt(240,.12,.9),a({color:3096612,roughness:1}));q.position.set(0,xn+.2,-1.6),n.add(q);{n.updateMatrixWorld(!0);let H=new ut().copy(n.matrixWorld).invert(),J=new Map;n.children.slice(o).forEach(D=>D.traverse(X=>{X.isMesh&&!X.isInstancedMesh&&!Array.isArray(X.material)&&X.geometry.index&&(J.get(X.material)||J.set(X.material,[]).get(X.material)).push(X)})),J.forEach((D,X)=>{if(D.length<2)return;let $=D.map(oe=>{let E=oe.geometry.clone();for(let B of Object.keys(E.attributes))["position","normal","uv"].includes(B)||E.deleteAttribute(B);return E.applyMatrix4(new ut().multiplyMatrices(H,oe.matrixWorld))}),ge=Km($,!1);if(!ge)return;let ce=new me(ge,X);ce.castShadow=D.some(oe=>oe.castShadow),ce.receiveShadow=D.some(oe=>oe.receiveShadow),ce.renderOrder=D[0].renderOrder,D.forEach(oe=>oe.parent.remove(oe)),n.add(ce)})}let ve=[9051164,1846346,14211280,2236962,5267562,11569706],Ie=H=>{let J=new yt,D=a({color:H,metalness:.6,roughness:.35}),X=new me(new Tt(4.2,.75,1.8),D);X.position.y=.65,J.add(X);let $=new me(new Tt(2.2,.6,1.6),a({color:1053720,metalness:.8,roughness:.15}));$.position.set(-.2,1.3,0),J.add($);let ge=a({color:273,roughness:.8});return[[-1.3,.85],[1.3,.85],[-1.3,-.85],[1.3,-.85]].forEach(([ce,oe])=>{let E=new me(new Bt(.34,.34,.25,12),ge);E.rotation.x=Math.PI/2,E.position.set(ce,.34,oe),J.add(E)}),J.traverse(ce=>{ce.isMesh&&(ce.castShadow=!0)}),J};for(let H=0;H<7;H++){let J=Ie(ve[H%6]);J.position.set(-50+H*15+h()*5,xn,-5.9),n.add(J)}let ot=new Wi({map:Q,color:15660287,blending:qn,depthWrite:!1,transparent:!0,fog:!1}),tt=new Wi({map:Q,color:16719904,blending:qn,depthWrite:!1,transparent:!0,fog:!1}),ke=[0,1,2,3].map(H=>{let J=Ie(ve[(H*2+1)%6]),D=H%2?1:-1;return J.userData={dir:D,sp:8+h()*6,x:-80+h()*160,lane:D>0?-7.6:-10.4},J.rotation.y=D>0?0:Math.PI,[[2.15,.55],[2.15,-.55]].forEach(([X,$])=>{let ge=new is(ot);ge.position.set(X,.7,$),ge.scale.setScalar(.9),J.add(ge)}),[[-2.15,.6],[-2.15,-.6]].forEach(([X,$])=>{let ge=new is(tt);ge.position.set(X,.75,$),ge.scale.setScalar(.5),J.add(ge)}),n.add(J),J}),W=new me(new Zt(3,7.6),a({map:l(128,256,H=>{H.fillStyle="#303033",H.fillRect(0,0,128,256),H.fillStyle="#dad6be";for(let J=5;J<256;J+=26)H.fillRect(6,J,116,12)})}));W.rotation.x=-Math.PI/2,W.position.set(4,xn+.015,-9),n.add(W);let Mt=new Gt;for(let[H,J]of[[1,-4.8],[7,-13.2]]){let D=new me(new Bt(.06,.08,3,6),Y);D.position.set(H,xn+1.5,J),n.add(D);let X=new me(new Tt(.34,.46,.34),Mt);X.position.set(H,xn+3,J),n.add(X)}let gt=[];{let H=[2763312,6957610,2771562,13154458,3824186,9071146,1118481,11553386],J=[14725258,9067066,13146746,5913130,1578e4];for(let D=0;D<18;D++){let X=new yt,$=a({color:H[D%H.length],roughness:.85}),ge=a({color:2237482,roughness:.9}),ce=new me(new Ma(.22,.62,4,8),$);ce.position.y=1.15,X.add(ce);let oe=new me(new Tn(.12,10,8),a({color:J[D%J.length],roughness:.7}));oe.position.y=1.68,X.add(oe);let E=[0,1].map(k=>{let xe=new yt;xe.position.set(0,.85,k?.1:-.1);let ae=new me(new Tt(.12,.85,.12),ge);return ae.position.y=-.42,xe.add(ae),X.add(xe),xe});if(D%4===0){let k=new me(new Tt(.6,.3,.22),a({color:[9071178,546,15261904][D%3],roughness:.9}));k.position.set(.9,.35,.25),X.add(k)}if(D%5===1){let k=new me(new Is(.55,.25,12),a({color:273,roughness:.5}));k.position.y=2.1,X.add(k)}X.traverse(k=>{k.isMesh&&(k.castShadow=!0)});let B=D%2?1:-1;X.userData={dir:B,sp:1.1+h()*.6,x:-70+h()*140,z:D%2?-2.6-h()*1.2:-14.2-h()*1.2,L:E,ph:h()*6},X.rotation.y=B>0?0:Math.PI,n.add(X),gt.push(X)}}let St=new is(new Wi({map:Q,color:16728128,blending:qn,depthWrite:!1,transparent:!0,fog:!1}));St.scale.setScalar(1.5),n.add(St),i.fog=new ua(10466508,.0042);let Te=new ir(16773312,0);Te.castShadow=!0,Te.target.position.set(-.5,.6,-1.2),i.add(Te,Te.target),Object.assign(Te.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),Te.shadow.bias=-3e-4,Te.shadow.normalBias=.03;let xt=new ir(9085183,0);xt.castShadow=!t,xt.shadow.mapSize.set(1024,1024),Object.assign(xt.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),xt.shadow.normalBias=.03,i.add(xt,xt.target),xt.target.position.copy(Te.target.position);let Qe=new Fa(3818096,1314314,.4);i.add(Qe);let $e=new wn(10465535,0,7,2);$e.position.set(e.x+.3,e.y-.1,e.z+.6),i.add($e);let O={hem:gs(2765400)},w={hem:gs(11569802)},re={hem:gs(13624575)},we={hour:12,day:1,sunEl:60,exposure:1,group:n},be=(H,J,D)=>new F(Math.sin(H*Math.PI/180)*Math.cos(J*Math.PI/180),Math.sin(J*Math.PI/180),-Math.cos(H*Math.PI/180)*Math.cos(J*Math.PI/180)).multiplyScalar(D),Fe=new F;function De(H){H=(H%24+24)%24,we.hour=H;let J=Math.sin((H-6)/12*Math.PI)*62,D=(H+12)%24,X=Math.sin((D-6)/12*Math.PI)*50,$=(H-12)*9,ge=(D-12)*9,ce=Oo(-6,10,J),oe=Math.exp(-Math.pow((J-2)/9,2));we.day=ce,we.sunEl=J,we.dusk=oe,Fe.copy(be($,J,1)),r.sunPosition.value.copy(Fe),r.moonDir.value.copy(be(ge,Math.max(X,4),1)),r.gain.value=Oo(-12,2,J),r.night.value=1-Oo(-8,6,J),r.cloudCoverage.value=.38+.1*Math.sin(H*.7),Te.position.copy(e).add(be($,Math.max(5,J),14)),Te.intensity=3.2*Oo(0,12,J),Te.color.set(16773592).lerp(gs(16746560),oe),xt.position.copy(e).add(be(ge,Math.max(10,X),14)),xt.intensity=(.35+.9*Oo(-2,10,X))*(1-ce),Qe.color.copy(O.hem).lerp(re.hem,ce).lerp(w.hem,oe*.6),Qe.groundColor.set(789e3).lerp(gs(6969930),ce),Qe.intensity=.42+.68*ce,$e.color.set(8361432).lerp(gs(13624063),ce).lerp(gs(16752752),oe*.7),$e.intensity=.6+2*ce;let E=1-Oo(-6,6,J);return p.forEach((B,k)=>B.emissiveIntensity=E*1.15),z.opacity=E,R.color.set(9082536).lerp(gs(724502),E),ye.emissiveIntensity=E*6,A.forEach(B=>B.emissiveIntensity=.15+E*1.4),fe.opacity=E,Le.opacity=E*.55,ot.opacity=.15+E*.85,tt.opacity=.2+E*.8,i.fog.color.set(658968).lerp(gs(11124696),ce).lerp(gs(13144192),oe*.5),we.exposure=1.3-.5*ce,we.nightk=E,we}we.setHour=De,we.sunL=Te,we.moonL=xt,we.hemi=Qe,we.spill=$e,we.sky=s;let _e=0;return we.tick=(H,J=.016)=>{r.time.value=H,Be.value=H;let D=H%26;Mt.color.set(D<8?16721681:D>24?16755456:3604371);let X=Math.max(0,D-8),$=90/16*(X<2?X*X/4:X<16?X-1:16-(18-X)**2/4);ke.forEach((ce,oe)=>{let E=ce.userData,B=($+90*(Math.floor(H/26)+Math.floor(oe/2)))%180;ce.position.set(4+E.dir*(B-5-(B>95?180:0)),xn,E.lane)}),gt.forEach((ce,oe)=>{let E=ce.userData,B=!0;if(oe<2){let xe=Math.floor(H/26)%2?-1:1,ae=Math.max(0,Math.min(1,(D-.4-oe*.6)/6.6));B=ae>0&&ae<1,E.x=3.4+oe*1.2,E.z=-9+xe*(.5-ae)*10,ce.rotation.y=xe*Math.PI/2}else E.x+=E.dir*E.sp*J,E.x>75&&(E.x=-75),E.x<-75&&(E.x=75);B&&(E.ph+=J*E.sp*3.6);let k=B?Math.sin(E.ph):0;ce.position.set(E.x,xn+(E.z<-5.2&&E.z>-12.8?0:.18)+Math.abs(k)*.04,E.z),E.L[0].rotation.z=k*.5,E.L[1].rotation.z=-k*.5}),_e+=J;let ge=_e*.012%1;St.position.set(-200+ge*400,80+Math.sin(ge*6)*4,-180),St.material.opacity=(Math.sin(H*6)>.6?1:0)*we.nightk},De(Bo()),we}Cn();var p0="n0ise-room-spray2",m0=i=>()=>{i|=0,i=i+1831565813|0;let e=Math.imul(i^i>>>15,1|i);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},g0=["#e8152f","#ff6a00","#ffd400","#c6ff00","#19c3ff","#2a44ff","#ff2bd6","#ffffff","#111111","#7b5cff"],ko=new Map;function _M(i,e){e=Math.max(2,Math.round(e));let t=i+e;if(ko.has(t))return ko.get(t);let n=document.createElement("canvas");n.width=n.height=e*2;let s=n.getContext("2d"),r=s.createRadialGradient(e,e,0,e,e,e),o=new rt(i).convertLinearToSRGB(),a=`${o.r*255|0},${o.g*255|0},${o.b*255|0}`;return r.addColorStop(0,`rgba(${a},.82)`),r.addColorStop(.35,`rgba(${a},.58)`),r.addColorStop(.7,`rgba(${a},.18)`),r.addColorStop(1,`rgba(${a},0)`),s.fillStyle=r,s.fillRect(0,0,e*2,e*2),ko.set(t,n),ko.size>200&&ko.delete(ko.keys().next().value),n}function x0({paintCv:i,paintTex:e,paint:t,camera:n,dom:s,panel:r,onChange:o,sfx:a,scene:l}){let c=i.getContext("2d"),h=i.width/2048,u=[],d=null,f=!1,g=[],b=[],m={color:g0[0],cap:"soft",size:30,drips:!0,flow:.7},p=new Er,y=new Re,_=(q,ve,Ie,ot)=>{let tt=m0(q.seed+ot*977),ke=q.r*h,W=q.f??.7;if(q.cap==="chisel"){c.fillStyle=q.c,c.globalAlpha=.35+.6*W,c.beginPath(),c.ellipse(ve,Ie,ke,ke*.25,-.72,0,Math.PI*2),c.fill(),c.globalAlpha=1;return}q.cap==="solid"&&(c.fillStyle=q.c,c.globalAlpha=.6*W,c.beginPath(),c.arc(ve,Ie,ke*.78,0,Math.PI*2),c.fill()),c.globalAlpha=.42*W+.16;let Mt=_M(q.c,ke*1.25);c.drawImage(Mt,ve-Mt.width/2+(tt()-.5)*ke*.15,Ie-Mt.height/2+(tt()-.5)*ke*.15),c.fillStyle=q.c;let gt=Math.round(14+ke*.9);for(let St=0;St<gt;St++){let Te=tt()*6.283,xt=tt(),Qe=xt<.7?Math.pow(tt(),.8)*ke*1.1:ke*(1.1+tt()*1.1),$e=(.5+tt()*1.3)*Math.max(.7,h);c.globalAlpha=(q.cap==="solid"?.08:W)*(xt<.7?.22:.4)*(.5+tt()*.5),c.fillRect(ve+Math.cos(Te)*Qe,Ie+Math.sin(Te)*Qe,$e,$e)}c.globalAlpha=1},M=q=>{let ve=m0(q.x*31+q.y);c.strokeStyle=q.c,c.fillStyle=q.c,c.lineCap="round",c.globalAlpha=.92,c.lineWidth=q.w,c.beginPath(),c.moveTo(q.x,q.y);let Ie=q.x,ot=Math.max(2,q.l/6|0);for(let tt=1;tt<=ot;tt++)Ie+=(ve()-.5)*.8*h,c.lineTo(Ie,q.y+q.l*tt/ot);c.stroke(),c.lineWidth=q.w*.55,c.beginPath(),c.moveTo(q.x,q.y),c.lineTo(Ie,q.y+q.l*.9),c.stroke(),c.beginPath(),c.ellipse(Ie,q.y+q.l,q.w*.72,q.w*.95,0,0,7),c.fill(),c.globalAlpha=1},A=q=>{if(q.t==="d")M(q);else for(let ve=0;ve<q.p.length;ve+=2)_(q,q.p[ve],q.p[ve+1],ve)},C=()=>{c.clearRect(0,0,i.width,i.height),u.forEach(q=>{A(q),q.runs?.forEach(M)}),e.needsUpdate=!0},v=()=>{try{let q=JSON.stringify(u);q.length<25e5&&localStorage.setItem(p0,q)}catch{}};try{u=JSON.parse(localStorage.getItem(p0)||"[]")||[],u.length&&C()}catch{u=[]}let T=q=>{let ve=s.getBoundingClientRect();return y.set((q.clientX-ve.left)/ve.width*2-1,-((q.clientY-ve.top)/ve.height)*2+1),p.setFromCamera(y,n),p.intersectObject(t)[0]},U=q=>q&&q.uv?[q.uv.x*i.width,(1-q.uv.y)*i.height]:null,S=new yt;S.visible=!1,l&&l.add(S);let P=new Sn({color:m.color,roughness:.35});{let q=new tn({color:2105380,metalness:.7,roughness:.3,clearcoat:.6}),ve=new me(new Bt(.033,.033,.19,24),q);ve.rotation.z=Math.PI/2,S.add(ve);let Ie=new me(new Bt(.0335,.0335,.07,24),P);Ie.rotation.z=Math.PI/2,Ie.position.x=-.02,S.add(Ie);let ot=new me(new Tn(.033,20,12,0,Math.PI*2,0,Math.PI/2),new Sn({color:12106948,metalness:1,roughness:.25}));ot.rotation.z=Math.PI/2,ot.position.x=.095,S.add(ot);let tt=new me(new Bt(.009,.009,.018,12),new Sn({color:15658734,roughness:.6}));tt.rotation.z=Math.PI/2,tt.position.x=.135,S.add(tt)}let R=z();function z(){return 600}let N=new Float32Array(R*3),V=new Float32Array(R*3),j=new Float32Array(R),Y=new en;Y.setAttribute("position",new Ln(N,3));let ye=new Ci({color:m.color,size:.008,transparent:!0,opacity:.6,depthWrite:!1,sizeAttenuation:!0}),Q=new Xi(Y,ye);Q.frustumCulled=!1,l&&l.add(Q);let fe=0,he=new F(1,0,0),Me=new F,Le=new F,pe=!1;function Pe(q){if(!q)return;Me.copy(q.point),Le.copy(n.position).sub(Me).normalize();let ve=Me.clone().addScaledVector(he,.17);ve.z+=.11,ve.y-=.07,S.position.lerp(ve,S.visible?.5:1),S.lookAt(Me),S.rotateY(-Math.PI/2),S.visible=!0}let Be=null,Ne=0,Ce=0,Ge=(q,ve)=>{if(q=Math.round(q),ve=Math.round(ve),Be){let Ie=q-Be[0],ot=ve-Be[1],tt=Math.hypot(Ie,ot),ke=Math.max(1,m.size*h*(d.cap==="chisel"?.09:.28));if(tt<ke){Ne+=0;return}let W=Math.ceil(tt/ke);for(let Mt=1;Mt<=W;Mt++){let gt=Math.round(Be[0]+Ie*Mt/W),St=Math.round(Be[1]+ot*Mt/W);d.p.push(gt,St),_(d,gt,St,d.p.length-2)}Ne=Math.max(0,Ne-tt/(m.size*h)*.25)}else d.p.push(q,ve),_(d,q,ve,0);Be=[q,ve],e.needsUpdate=!0};s.addEventListener("pointerdown",q=>{if(!f||q.target!==s)return;let ve=T(q),Ie=U(ve);Ie&&(s.setPointerCapture(q.pointerId),Pe(ve),b=[],d={t:"s",cap:m.cap,c:m.color,r:m.size,f:m.flow,seed:Math.random()*1e9|0,p:[]},Be=null,Ne=0,Ge(Ie[0],Ie[1]),a&&a.rattle&&a.rattle(),a&&a.spray(!0),q.preventDefault())}),s.addEventListener("pointermove",q=>{if(!f){S.visible&&(S.visible=!1);return}let ve=T(q);if(pe=!!ve,ve?Pe(ve):d||(S.visible=!1),!d)return;let Ie=U(ve);Ie&&Ge(Ie[0],Ie[1]),q.preventDefault()});let ct=()=>{d&&(u.push(d),d=null,Be=null,v(),o&&o(),a&&a.spray(!1))};s.addEventListener("pointerup",ct),s.addEventListener("pointercancel",ct);let Ze=0,ft=q=>{if(d&&Be&&(Ne+=q,Ze+=q,Ze>.06&&(Ze=0,d.p.push(Be[0],Be[1]),_(d,Be[0],Be[1],d.p.length-2),e.needsUpdate=!0),m.drips&&Ne>.55&&(Ne=.1,g.push({owner:d,x:Be[0]+(Math.random()-.5)*m.size*h*.5,y:Be[1]+m.size*h*.3,l:0,w:Math.max(2,m.size*h*(.1+Math.random()*.08)),c:m.color,sp:(40+Math.random()*50)*h,max:(70+Math.random()*220)*h}))),g=g.filter(ve=>{if(ve.l+=ve.sp*q,c.fillStyle=ve.c,c.globalAlpha=.9,c.beginPath(),c.ellipse(ve.x,ve.y+ve.l,ve.w/2,ve.w*.6,0,0,7),c.fill(),c.globalAlpha=1,e.needsUpdate=!0,ve.sp*=Math.pow(.55,q),ve.l>=ve.max||ve.sp<3*h){let Ie={t:"d",c:ve.c,x:Math.round(ve.x),y:Math.round(ve.y),w:+ve.w.toFixed(1),l:Math.round(ve.l)};return(ve.owner.runs??=[]).push(Ie),M(Ie),v(),!1}return!0}),d&&S.visible){let ve=Le.set(.14,0,0).applyMatrix4(S.matrixWorld).clone(),Ie=Me.clone().sub(ve),ot=Ie.length();Ie.normalize();for(let tt=0;tt<14;tt++){let ke=fe++%R;N[ke*3]=ve.x,N[ke*3+1]=ve.y,N[ke*3+2]=ve.z;let W=ot/(.09+Math.random()*.05),Mt=.25;V[ke*3]=(Ie.x+(Math.random()-.5)*Mt)*W,V[ke*3+1]=(Ie.y+(Math.random()-.5)*Mt)*W,V[ke*3+2]=(Ie.z+(Math.random()-.5)*Mt)*W,j[ke]=.12+Math.random()*.1}}for(let ve=0;ve<R;ve++)j[ve]>0&&(j[ve]-=q,N[ve*3]+=V[ve*3]*q,N[ve*3+1]+=V[ve*3+1]*q,N[ve*3+2]+=V[ve*3+2]*q,N[ve*3]<-2.99&&(N[ve*3]=-2.99,V[ve*3]=0,V[ve*3+1]*=.2,V[ve*3+2]*=.2),j[ve]<=0&&(N[ve*3+1]=-99));Y.attributes.position.needsUpdate=!0};r.innerHTML=`<div class="ph"><button type="button" id="spFold" aria-expanded="true">\u2212 Tools</button><span>Hold still for drips</span></div>
   <div class="sw">${g0.map(q=>`<button type="button" class="swc" data-c="${q}" style="background:${q}" aria-label="colour ${q}"></button>`).join("")}<input type="color" id="spC" value="${m.color}" aria-label="custom colour"></div>
   <div class="row"><button id="spCap" type="button">Soft mist</button><button id="spRedo" type="button">Redo</button></div>
   <label>size <input type="range" id="spS" min="6" max="90" value="${m.size}" aria-label="cap size"></label><label>flow <input type="range" id="spF" min="20" max="100" value="${m.flow*100}" aria-label="flow"></label><label class="chk"><input type="checkbox" id="spD" checked> drips</label>
   <div class="row"><button type="button" id="spU">Undo</button><button type="button" id="spX">Clear wall</button><button type="button" id="spOk" class="pri">Done</button></div>`;let et=q=>{m.color=q,P.color.set(q),ye.color.set(q),r.querySelectorAll(".swc").forEach(ve=>ve.classList.toggle("on",ve.dataset.c===q))};et(m.color),r.querySelectorAll(".swc").forEach(q=>q.onclick=()=>{et(q.dataset.c),a&&a.rattle&&a.rattle()}),r.querySelector("#spC").oninput=q=>et(q.target.value),r.querySelector("#spS").oninput=q=>m.size=+q.target.value,r.querySelector("#spF").oninput=q=>m.flow=q.target.value/100,r.querySelector("#spD").onchange=q=>m.drips=q.target.checked,r.querySelector("#spFold").onclick=q=>{let ve=q.currentTarget.getAttribute("aria-expanded")==="true";q.currentTarget.setAttribute("aria-expanded",String(!ve)),q.currentTarget.textContent=ve?"+ Tools":"\u2212 Tools";for(let Ie of r.querySelectorAll(":scope > :not(.ph), .ph span"))Ie.style.display=ve?"none":""};let Se={soft:"Soft mist",solid:"Fat cap",chisel:"Chisel"};r.querySelector("#spCap").onclick=q=>{m.cap={soft:"solid",solid:"chisel",chisel:"soft"}[m.cap],q.currentTarget.textContent=Se[m.cap]};function te(){g=[],C(),v(),o?.()}function x(){if(d||!u.length)return;let q=u.length-1;for(;q>0&&u[q].t==="d";)q--;b.push(u.splice(q)),te()}function Ae(){!d&&b.length&&(u.push(...b.pop()),te())}return r.querySelector("#spU").onclick=x,r.querySelector("#spRedo").onclick=Ae,window.addEventListener("keydown",q=>{!f||!(q.ctrlKey||q.metaKey)||q.key.toLowerCase()!=="z"||(q.preventDefault(),q.shiftKey?Ae():x())}),r.querySelector("#spX").onclick=()=>{u.length&&confirm("Wipe all the paint off the wall?")&&(b.push(u),u=[],te())},{tick:ft,set active(q){f=q,q||(ct(),S.visible=!1)},get active(){return f},get count(){return u.length},clear(){u=[],b=[],te()},st:m,sel:et}}Cn();var pf=.045,ff=30,lr=13,Yt=Math.PI,zo=Yt*2,fl=(i,e,t)=>Math.min(t,Math.max(e,i)),Ut=i=>i/pf,Ni=i=>{for(;i>Yt;)i-=zo;for(;i<-Yt;)i+=zo;return i},Ui=(i,e,t,n)=>i+(e-i)*(1-Math.exp(-t*n)),li={w:28,d:20},$t={x:Ut(2.15),y:Ut(.652),z:Ut(.1)},wt={x:7.4,z:2.6,R:4.2,F:1.4,H:2.7,half:5.4},gf=[{x0:-14,x1:-9.8,z0:-9.6,z1:-.6,dir:1,R:3.6,H:3.2},{x0:10,x1:14,z0:-9.6,z1:-4,dir:-1,R:3.2,H:2.8}],kh=[{x0:-5,z0:4.2,x1:-1.4,z1:7,h:1.05,grind:1,name:"funbox"},{x0:-6.5,z0:-8.8,x1:1.5,z1:-7.9,h:.8,grind:1,name:"ledge"},{x0:2.2,z0:-6.8,x1:8,z1:-5,h:.35,grind:1,name:"manual pad"}],Oh=[{x0:-7.4,x1:-5,z0:4.2,z1:7,h:1.05,dir:1},{x0:-1.4,x1:1,z0:4.2,z1:7,h:1.05,dir:-1},{x0:wt.x-wt.half-3.2,x1:wt.x-wt.half,z0:wt.z-2.6,z1:wt.z+2.6,h:wt.H,dir:1},{x0:9.6,x1:12.6,z0:-3.2,z1:-.8,h:1.2,dir:-1,kick:1}],v0=[{pts:[[-8,-2.6,1],[-.5,-2.6,1]],name:"rail"},{pts:[[2.4,-9.2,.9],[8.4,-9.2,.9]],name:"rail"}],Bh=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?(e-i.x0)/(i.x1-i.x0):(i.x1-e)/(i.x1-i.x0);return i.h*(i.kick?Math.pow(n,1.5):n)},mf=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?i.x1-e:e-i.x0,s=i.x1-i.x0-i.R;if(n<=s)return i.H;let r=1-Math.min(1,(n-s)/i.R);return i.H*(1-Math.sqrt(Math.max(0,1-r*r)))};function _0(i){if(i<=wt.F)return .25;let e=Math.min(1,(i-wt.F)/(wt.R-wt.F));return .25+(wt.H-.25)*(1-Math.sqrt(Math.max(0,1-e*e)))}function MM(i,e){let t=0;if(Math.abs(i-wt.x)<wt.half&&Math.abs(e-wt.z)<wt.half){let n=Math.hypot(i-wt.x,e-wt.z);t=n<wt.R?_0(n):wt.H}for(let n of kh)i>n.x0&&i<n.x1&&e>n.z0&&e<n.z1&&(t=Math.max(t,n.h));for(let n of Oh){let s=Bh(n,i,e);s!=null&&(t=Math.max(t,s))}for(let n of gf){let s=mf(n,i,e);s!=null&&(t=Math.max(t,s))}return t}var Fh={x0:Ut(-2.96),x1:Ut(2.96),z0:Ut(-2.47),z1:Ut(1.96)},Pn={x0:Ut(-.3),x1:Ut(1.43),z0:Ut(.02),z1:Ut(.2)},Nt={x0:Ut(-.6),x1:Ut(.6),z0:Ut(1.7),z1:Ut(1.96),R:3.6,H:3.4},ci={x0:Ut(-1.95),x1:Ut(-1.75),z0:Ut(.2),z1:Ut(.42),h:2.2},yn={x0:Ut(-.25),x1:Ut(.2),z0:Ut(.95),z1:Ut(1.05),h:1.1},Fi={x0:Ut(2.15-.725),x1:Ut(2.15+.725),z0:Ut(.1-.56),z1:Ut(.1+.56),h:$t.y},SM=[[-.93,-2.48,-.87,-1.72,.76],[.87,-2.48,.93,-1.72,.76],[-.9,-2.46,-.44,-1.74,.76],[.52,-2.38,.72,-1.92,.46],[-.3,-2.34,0,-2.16,.12],[.2,-1.25,.3,-1.15,.5],[.95,-2.35,1.25,-2.05,.45],[-1.7,-2.3,-1.3,-2,.38],[-2,-2.5,-1.5,-2.1,.8],[-2.8,-.3,-2.4,.1,.45],[-2.85,-1.15,-2.5,-.75,.25],[1.4,.5,1.47,.57,.62],[2.83,.5,2.9,.57,.62],[1.4,-.4,1.47,-.33,.62],[2.83,-.4,2.9,-.33,.62],[1.66,-2.47,1.78,-2.33,.84]].map(([i,e,t,n,s])=>({x0:Ut(i),z0:Ut(e),x1:Ut(t),z1:Ut(n),h:Ut(s)})),pl=[{f:(i,e)=>0},{over:1,f:(i,e)=>i>Fi.x0&&i<Fi.x1&&e>Fi.z0&&e<Fi.z1?$t.y+(Math.abs(i-$t.x)<li.w/2&&Math.abs(e-$t.z)<li.d/2?MM(i-$t.x,e-$t.z):0):null},{f:(i,e)=>i>Pn.x0&&i<Pn.x1&&e>Pn.z0&&e<Pn.z1?$t.y*(i-Pn.x0)/(Pn.x1-Pn.x0):null},{f:(i,e)=>{if(i<Nt.x0||i>Nt.x1||e<Nt.z0||e>Nt.z1)return null;let t=Nt.z1-e,n=Nt.z1-Nt.z0-Nt.R;if(t<=n)return Nt.H;let s=1-Math.min(1,(t-n)/Nt.R);return Nt.H*(1-Math.sqrt(Math.max(0,1-s*s)))}},{f:(i,e)=>i>ci.x0&&i<ci.x1&&e>ci.z0&&e<ci.z1?ci.h*Math.pow((i-ci.x0)/(ci.x1-ci.x0),1.4):null},{f:(i,e)=>i>yn.x0&&i<yn.x1&&e>yn.z0&&e<yn.z1?yn.h:null}];function bM(){let i=[],e=(n,s,r)=>i.push({pts:n,name:s,closed:!!r}),t=(n,s,r)=>[n+$t.x,s+$t.z,r+$t.y];for(let n of v0)e(n.pts.map(s=>t(...s)),n.name);for(let n of kh)n.grind&&(e([t(n.x0,n.z0,n.h),t(n.x1,n.z0,n.h)],n.name),e([t(n.x0,n.z1,n.h),t(n.x1,n.z1,n.h)],n.name),e([t(n.x0,n.z0,n.h),t(n.x0,n.z1,n.h)],n.name),e([t(n.x1,n.z0,n.h),t(n.x1,n.z1,n.h)],n.name));{let s=[];for(let r=0;r<36;r++){let o=r/36*zo;s.push(t(wt.x+Math.cos(o)*wt.R,wt.z+Math.sin(o)*wt.R,wt.H))}e(s,"bowl coping",!0)}for(let n of gf){let s=n.dir>0?n.x0+(n.x1-n.x0-n.R)*0+(n.x1-n.x0)-(n.x1-n.x0)+n.x0+(n.x1-n.x0)-(n.x1-n.x0):0,r=n.dir>0?n.x0+(n.x1-n.x0-n.R):n.x1-(n.x1-n.x0-n.R);e([t(r,n.z0,n.H),t(r,n.z1,n.H)],"coping")}return e([[Nt.x0,Nt.z0+(Nt.z1-Nt.z0-Nt.R),Nt.H],[Nt.x1,Nt.z0+(Nt.z1-Nt.z0-Nt.R),Nt.H]],"coping"),e([[Fi.x0,Fi.z0,$t.y],[Fi.x1,Fi.z0,$t.y],[Fi.x1,Fi.z1,$t.y],[Fi.x0,Fi.z1,$t.y]],"table edge",!0),e([[yn.x0,yn.z0,yn.h],[yn.x1,yn.z0,yn.h]],"book ledge"),e([[yn.x0,yn.z1,yn.h],[yn.x1,yn.z1,yn.h]],"book ledge"),e([[Ut(-1.5),Ut(-.35),1.05],[Ut(-.55),Ut(-.35),1.05]],"floor rail"),e([[Pn.x0+2,Pn.z0,0],[Pn.x1,Pn.z0,$t.y]],"plank edge"),i}var y0=bM(),EM=[["N",Ut(.3),Ut(-.75),2.2],["0",Ut(0),Ut(-2.15),1.4],["I",$t.x+wt.x,$t.z+wt.z,$t.y+wt.H+3.4],["S",Ut(0),Ut(1.72),Nt.H+3],["E",Ut(.92),Ut(.11),$t.y*.5+3.2]],TM={none:["kickflip",1,0,250,.36],left:["kickflip",1,0,250,.36],right:["heelflip",-1,0,260,.36],up:["tre flip",1,1,420,.46],down:["varial kickflip",1,.5,330,.42]},wM={none:["indy",90],left:["melon",100],right:["indy",90],up:["nosegrab",110],down:["tailgrab",110]};function M0(i,{table:e,mobile:t,sfx:n,onTrick:s,onCombo:r,onLetter:o,onSecret:a}){let l=new yt;l.scale.setScalar(pf),i.add(l);let c=new yt;c.position.set($t.x,$t.y,$t.z),l.add(c);let h=(E,B=.8,k=0)=>new Sn({color:E,roughness:B,metalness:k}),u=h(10131086,.92),d=h(8223348,.92),f=h(13041408,.7),g=h(12633290,.3,.9),b=h(2105896,.9),m=h(13214314,.7),p=h(11043406,.75),y=(E,B,k=c)=>{let xe=new me(E,B);return xe.castShadow=xe.receiveShadow=!0,k.add(xe),xe},_=(E,B,k,xe,ae,le,Ve,qe=c)=>{let Ue=y(new Tt(E,B,k),xe,qe);return Ue.position.set(ae,le,Ve),Ue},M=(E,B,k,xe,ae,le,Ve,qe,Ue=c,At=0,nt=0,K=0)=>{let Ee=new Zt(B-E,xe-k,ae,le);Ee.rotateX(-Yt/2),Ee.translate((E+B)/2,0,(k+xe)/2);let We=Ee.attributes.position;for(let dt=0;dt<We.count;dt++){let it=Ve(We.getX(dt),We.getZ(dt));We.setY(dt,it??-.01)}Ee.computeVertexNormals();let Je=y(Ee,qe,Ue);return Je.position.set(At,nt,K),Je},A=document.createElement("canvas");A.width=A.height=1024;{let E=A.getContext("2d");E.fillStyle="#8b877f",E.fillRect(0,0,1024,1024);for(let B=0;B<3e4;B++){let k=90+Math.random()*90|0;E.fillStyle=`rgba(${k},${k},${k-6},.1)`,E.fillRect(Math.random()*1024,Math.random()*1024,2,2)}E.strokeStyle="rgba(40,40,40,.35)",E.lineWidth=2;for(let B=0;B<1024;B+=128)E.beginPath(),E.moveTo(B,0),E.lineTo(B,1024),E.stroke(),E.beginPath(),E.moveTo(0,B),E.lineTo(1024,B),E.stroke();E.strokeStyle="#29273044",E.lineWidth=3;for(let B=0;B<20;B++)E.beginPath(),E.arc(360,490,145+B*4,.3,3.6),E.stroke();E.fillStyle="#ffb633cc";for(let B=12;B<1010;B+=32)E.beginPath(),E.moveTo(B,995),E.lineTo(B+12,995),E.lineTo(B+28,1016),E.lineTo(B+16,1016),E.fill();E.fillStyle="#fff4d6bb",E.font="900 26px Arial",E.fillText("FORESHORE   /   PIER 03",62,165),E.fillText("02   \u2192   BANK",166,551);for(let B=58;B<436;B+=52)E.fillRect(B,406,28,5);E.fillStyle="rgba(198,255,0,.55)",E.font="900 110px Arial Black,Arial",E.fillText("n0ise",90,960);for(let B=0;B<14;B++)E.fillStyle=`rgba(0,0,0,${.05+Math.random()*.08})`,E.beginPath(),E.ellipse(Math.random()*1024,Math.random()*1024,20+Math.random()*60,10+Math.random()*30,Math.random()*3,0,7),E.fill()}let C=new di(A);C.colorSpace=hn,C.anisotropy=8;let v=h(16777215,.92);v.map=C;let T=new me(new Zt(li.w,li.d),v);T.rotation.x=-Yt/2,T.receiveShadow=!0,c.add(T),_(li.w+.8,.9,li.d+.8,b,0,-.46,0).castShadow=!1,M(wt.x-wt.half,wt.x+wt.half,wt.z-wt.half,wt.z+wt.half,72,72,(E,B)=>{let k=Math.hypot(E-wt.x,B-wt.z);return k<wt.R?_0(k):wt.H},u),[[0,-1],[0,1],[-1,0],[1,0]].forEach(([E,B])=>_(E?.06:wt.half*2,wt.H,B?.06:wt.half*2,d,wt.x+E*wt.half,wt.H/2,wt.z+B*wt.half));{let E=new me(new Ds(wt.R,.09,8,72),g);E.rotation.x=Yt/2,E.position.set(wt.x,wt.H,wt.z),E.castShadow=!0,c.add(E)}for(let E of gf){M(E.x0,E.x1,E.z0,E.z1,40,8,(xe,ae)=>mf(E,xe,ae),m);let B=E.dir>0?E.x0+(E.x1-E.x0-E.R):E.x1-(E.x1-E.x0-E.R),k=y(new Bt(.09,.09,E.z1-E.z0,10),g);k.rotation.x=Yt/2,k.position.set(B,E.H,(E.z0+E.z1)/2),_(.06,E.H,E.z1-E.z0,p,E.dir>0?E.x0:E.x1,E.H/2,(E.z0+E.z1)/2),[E.z0,E.z1].forEach(xe=>{let ae=new Yi;ae.moveTo(0,0);for(let qe=0;qe<=24;qe++){let Ue=E.x0+(E.x1-E.x0)*qe/24;ae.lineTo(Ue,mf(E,Ue,(E.z0+E.z1)/2)||0)}ae.lineTo(E.x1,0);let le=new mo(ae),Ve=y(le,p);Ve.position.z=xe,Ve.material=p,Ve.material.side=An})}for(let E of kh)_(E.x1-E.x0,E.h,E.z1-E.z0,E.name==="funbox"?m:d,(E.x0+E.x1)/2,E.h/2,(E.z0+E.z1)/2),[[E.x0,E.z0,E.x1,E.z0],[E.x0,E.z1,E.x1,E.z1]].forEach(([B,k,xe])=>{y(new Tt(xe-B+.05,.06,.08),g).position.set((B+xe)/2,E.h,k)});for(let E of Oh)M(E.x0,E.x1,E.z0,E.z1,16,4,(B,k)=>Bh(E,Math.min(E.x1-.001,Math.max(E.x0+.001,B)),Math.min(E.z1-.001,Math.max(E.z0+.001,k))),E.kick?m:f);for(let E of v0){let[B,k]=E.pts,xe=Math.hypot(k[0]-B[0],k[1]-B[1]),ae=y(new Bt(.07,.07,xe,10),g);ae.rotation.z=Yt/2,ae.rotation.y=-Math.atan2(k[1]-B[1],k[0]-B[0]),ae.position.set((B[0]+k[0])/2,B[2],(B[1]+k[1])/2);for(let le of[.05,.95])_(.12,B[2],.12,g,B[0]+(k[0]-B[0])*le,B[2]/2,B[1]+(k[1]-B[1])*le)}[[0,-li.d/2-.15,li.w,.3],[0,li.d/2+.15,li.w,.3],[-li.w/2-.15,0,.3,li.d],[li.w/2+.15,0,.3,li.d]].forEach(([E,B,k,xe])=>_(k,.4,xe,d,E,.2,B)),_(.12,3.4,.12,g,-12.5,1.7,8.5);let U=new me(new Tn(.25,12,8),new Gt({color:new rt(16767392).multiplyScalar(2.5)}));U.position.set(-12.5,3.5,8.5),c.add(U),_(.3,1.6,.3,h(5913122),12.5,.8,8);{let E=new me(new Sr(1.6,1),h(3107386,.9));E.position.set(12.5,2.6,8),E.castShadow=!0,c.add(E)}{let E=_(Pn.x1-Pn.x0+.6,.35,Pn.z1-Pn.z0,m,0,0,0,l),B=Math.hypot(Pn.x1-Pn.x0,$t.y),k=Math.atan2($t.y,Pn.x1-Pn.x0);E.geometry=new Tt(B+.4,.35,Pn.z1-Pn.z0),E.rotation.z=k,E.position.set((Pn.x0+Pn.x1)/2,$t.y/2-.18,(Pn.z0+Pn.z1)/2)}M(Nt.x0,Nt.x1,Nt.z0,Nt.z1,10,30,(E,B)=>pl[3].f(E,B),m,l);{let E=y(new Bt(.09,.09,Nt.x1-Nt.x0,10),g,l);E.rotation.z=Yt/2,E.position.set((Nt.x0+Nt.x1)/2,Nt.H,Nt.z0+(Nt.z1-Nt.z0-Nt.R))}[Nt.x0,Nt.x1].forEach(E=>{let B=new Yi;B.moveTo(Nt.z0,0);for(let xe=0;xe<=24;xe++){let ae=Nt.z0+(Nt.z1-Nt.z0)*xe/24;B.lineTo(ae,pl[3].f((Nt.x0+Nt.x1)/2,Math.min(Nt.z1-.001,ae))||0)}B.lineTo(Nt.z1,0);let k=y(new mo(B),p,l);k.material.side=An,k.rotation.y=-Yt/2,k.position.x=E}),M(ci.x0,ci.x1,ci.z0,ci.z1,10,2,(E,B)=>pl[4].f(Math.min(ci.x1-.001,Math.max(ci.x0+.001,E)),Math.min(ci.z1-.001,Math.max(ci.z0+.001,B))),m,l);{let E=[8003364,2046554,14208952,2763306];for(let B=0;B<3;B++){let k=_(yn.x1-yn.x0-B*.6,yn.h/3,yn.z1-yn.z0-B*.2,h(E[B],.7),(yn.x0+yn.x1)/2+B*.2,yn.h/6+B*yn.h/3,(yn.z0+yn.z1)/2,l);k.rotation.y=(B-1)*.01}}{let E=y0.find(ae=>ae.name==="floor rail"),[B,k]=E.pts,xe=y(new Bt(.08,.08,k[0]-B[0],10),g,l);xe.rotation.z=Yt/2,xe.position.set((B[0]+k[0])/2,B[2],B[1]);for(let ae of[.06,.94])_(.12,B[2],.12,g,B[0]+(k[0]-B[0])*ae,B[2]/2,B[1],l)}let S=l.children.filter(E=>E!==c),P=EM.map(([E,B,k,xe])=>{let ae=document.createElement("canvas");ae.width=ae.height=128;let le=ae.getContext("2d");le.fillStyle="#c6ff00",le.font="900 110px Arial Black,Arial",le.textAlign="center",le.fillText(E,64,104);let Ve=new di(ae);Ve.colorSpace=hn;let qe=new is(new Wi({map:Ve,transparent:!0,depthWrite:!1}));return qe.scale.setScalar(2.2),qe.position.set(B,xe,k),qe.visible=!1,l.add(qe),{ch:E,m:qe,got:!1}}),R=new yt;l.add(R);let z=new yt;R.add(z);let N=new yt;z.add(N);{let E=new Yi,B=1.05,k=.3;E.moveTo(-B+k,-k),E.lineTo(B-k,-k),E.absarc(B-k,0,k,-Yt/2,Yt/2),E.lineTo(-B+k,k),E.absarc(-B+k,0,k,Yt/2,Yt*1.5);let xe=new Mr(E,{depth:.08,bevelEnabled:!1,curveSegments:10});xe.rotateX(Yt/2),xe.translate(0,.42,0);let ae=y(xe,[h(1315860,.95),h(15261904,.55)],N);ae.position.y=0;let le=h(12106948,.35,.9);for(let Ve of[-.62,.62]){_(.14,.12,.5,le,Ve,.3,0,N);for(let qe of[-.27,.27]){let Ue=y(new Bt(.15,.15,.13,14),h(15920344,.5),N);Ue.rotation.x=Yt/2,Ue.position.set(Ve,.17,qe)}}}let V=new yt;z.add(V),V.position.y=.5;let j=h(13146746,.7),Y=h(1908518,.85),ye=h(7038037,.9),Q=h(16052714,.6),fe=h(13041408,.6),he=(E,B,k)=>{let xe=new yt,ae=y(new Tt(B,E,B),k,xe);return ae.position.y=-E/2,xe},Me=new yt;Me.position.y=.82,V.add(Me);let Le=[0,1].map(E=>{let B=he(.42,.2,ye),k=he(.42,.18,ye);B.position.set(E?.38:-.38,0,0),k.position.y=-.42,B.add(k);let xe=_(.34,.12,.2,Q,.05,-.43,0,k);return Me.add(B),{th:B,sh:k}}),pe=new yt;Me.add(pe),_(.5,.62,.32,Y,0,.33,0,pe);let Pe=new yt;Pe.position.y=.78,pe.add(Pe),y(new Tn(.2,14,12),j,Pe);{let E=y(new Tn(.215,14,8,0,zo,0,Yt/2),fe,Pe);E.position.y=.03;let B=_(.22,.03,.2,fe,.14,.05,0,Pe)}let Be=[0,1].map(E=>{let B=he(.32,.13,Y),k=he(.3,.11,j);return B.position.set(0,.58,E?.24:-.24),k.position.y=-.32,B.add(k),pe.add(B),{u:B,f:k}}),Ne=80,Ce=new Float32Array(Ne*3),Ge=new Float32Array(Ne*3),ct=new Float32Array(Ne),Ze=new en;Ze.setAttribute("position",new Ln(Ce,3));let ft=new Xi(Ze,new Ci({color:16760928,size:.1,transparent:!0,depthWrite:!1,blending:qn}));ft.frustumCulled=!1,l.add(ft);let et=0,Se=(E,B,k,xe=1)=>{let ae=et++%Ne;Ce.set([E,B,k],ae*3),Ge.set([(Math.random()-.5)*4*xe,Math.random()*3.5*xe,(Math.random()-.5)*4*xe],ae*3),ct[ae]=.3+Math.random()*.2},te=new me(new rs(1,20),new Gt({color:0,transparent:!0,opacity:.35,depthWrite:!1}));te.rotation.x=-Yt/2,te.scale.set(1.3,.5,1),l.add(te);let x={x:0,y:0,z:0,h:0,vh:0,carve:0,push:0,kick:0,sp:0,vy:0,air:!1,crouch:0,charge:0,jumpHeld:!1,airT:0,flip:null,flipT:0,grab:null,grabT:0,spin:0,spinV:0,manual:null,grind:null,bail:0,fakie:!1,pitch:0,roll:0,vert:!1,slopeVy:0,landT:0,snap:0,bal:0,push:0,ground:0,mode:"park",coasting:0},Ae={list:[],base:0,mult:0,open:!1,end:0},q=0,ve=0,Ie=null,ot="n0ise.skate.line";try{ve=Number(localStorage.getItem(ot))||0}catch{}let tt=(E,B)=>s&&s(E,B);function ke(E,B){Ae.open=!0;let k=Ae.list[Ae.list.length-1];k&&k.n===E?k.k++:Ae.list.push({n:E,k:1}),Ae.base+=B,Ae.mult++,Ae.end=0,Mt()}let W=()=>Ae.list.map(E=>E.n+(E.k>1?" \xD7"+E.k:"")).join(" + ");function Mt(){r&&r({text:W(),base:Math.round(Ae.base),mult:Ae.mult,score:q,bal:x.grind||x.manual?x.bal:null})}function gt(){if(!Ae.open)return;let E=Math.round(Ae.base*Math.max(1,Ae.mult));if(q+=E,E>ve){ve=E;try{localStorage.setItem(ot,String(ve))}catch{}}tt(`${W()}`,`+${E.toLocaleString()}`),Ae.list=[],Ae.base=0,Ae.mult=0,Ae.open=!1,r&&r({text:"",base:0,mult:0,score:q,bal:null})}function St(E){x.bail>0||(x.bail=1.4,Ie=null,x.jumpHeld=!1,x.slide=0,Ae.list=[],Ae.base=0,Ae.mult=0,Ae.open=!1,x.grind=null,x.manual=null,x.flip=null,x.grab=null,x.sp*=.25,n&&n.bail&&n.bail(),n&&n.grind&&n.grind(!1),tt(E||"bail",""),r&&r({text:"",base:0,mult:0,score:q,bal:null}),ce.rumble&&ce.rumble(.9,.35))}let Te=.55;function xt(E,B,k,xe=Te){let ae=-1e9;for(let le of pl){let Ve=le.f(E,B);Ve!=null&&Ve<=k+xe&&Ve>ae&&(ae=Ve)}return ae}function Qe(E,B,k,xe,ae){for(let le of pl){if(le.over){let qe=le.f(E,B),Ue=le.f(xe,ae);if(qe!=null&&Ue==null&&k<qe-.25&&k>qe-3)return!0;continue}let Ve=le.f(E,B);if(Ve!=null&&Ve>k+Te+.15&&!(le.f(xe,ae)!=null&&le.f(xe,ae)>k-Te))return!0}for(let le of SM)if(E>le.x0-.4&&E<le.x1+.4&&B>le.z0-.4&&B<le.z1+.4&&k<le.h-.2&&k+1.8>0)return!0;if(Math.abs(E-$t.x)<li.w/2&&Math.abs(B-$t.z)<li.d/2&&k>$t.y-1){let le=E-$t.x,Ve=B-$t.z,qe=xe-$t.x,Ue=ae-$t.z;for(let nt of kh)if(le>nt.x0&&le<nt.x1&&Ve>nt.z0&&Ve<nt.z1&&!(qe>nt.x0&&qe<nt.x1&&Ue>nt.z0&&Ue<nt.z1)&&k<$t.y+nt.h-.25&&!Oh.some(K=>Bh(K,qe,Ue)!=null))return!0;let At=(nt,K)=>Math.abs(nt-wt.x)<wt.half&&Math.abs(K-wt.z)<wt.half;if(At(le,Ve)&&!At(qe,Ue)&&k<$t.y+wt.H-.25&&!Oh.some(nt=>Bh(nt,qe,Ue)!=null))return!0}return E<Fh.x0||E>Fh.x1||B<Fh.z0||B>Fh.z1}let $e=(E,B,k)=>{let ae=xt(E,B,k,Te+1.5),le=(Ve,qe)=>{let Ue=xt(Ve,qe,ae,1.2);return Ue<-1e8?ae:Ue};return[(le(E+.12,B)-le(E-.12,B))/(2*.12),(le(E,B+.12)-le(E,B-.12))/(2*.12)]},O=!1;function w(E,B){let k=Math.max(1,Math.ceil(E*90));B.flip&&!x.bail&&(Ie={dir:B.dir,ttl:.19});for(let xe=0;xe<k;xe++)Ie&&(Ie.ttl-=E/k)<=0&&(Ie=null),re(E/k,B);$(E),ge(E)}function re(E,B){if(x.bail>0){if(x.bail-=E,x.sp*=Math.pow(.2,E),x.x+=Math.cos(x.h)*x.sp*E,x.z+=Math.sin(x.h)*x.sp*E,x.air){x.vy-=ff*E,x.y+=x.vy*E;let le=xt(x.x,x.z,x.y);x.y<=le&&(x.y=le,x.air=!1,x.vy=0)}if(x.bail<=0){if(xt(x.x,x.z,x.y+.5)<-1e8){ce.reset();return}x.air=!1,x.crouch=0,x.flip=null,x.spin=0,x.y=xt(x.x,x.z,x.y+.5)}return}let k=fl(B.steer||0,-1,1),xe=!!B.jump;xe&&!O&&(x.jumpHeld=!0,x.charge=0),x.jumpHeld&&(x.charge=Math.min(.35,x.charge+E),x.crouch=Ui(x.crouch,1,14,E));let ae=O&&!xe&&x.jumpHeld;if(O=xe,ae&&(x.jumpHeld=!1),x.grind){H(E,B,ae,k);return}if(x.air?Fe(E,B,k):we(E,B,k,ae),x.mode==="free"){for(let le of P)if(!le.got&&le.m.visible&&Math.hypot(x.x-le.m.position.x,x.y+1-le.m.position.y,x.z-le.m.position.z)<1.8){le.got=!0,le.m.visible=!1,n&&n.secret&&n.secret();let Ve=P.filter(qe=>qe.got).length;o&&o(le.ch,Ve,P.length),Ve===P.length&&a&&a("letters")}}x.mode==="free"&&x.y>$t.y-.5&&x.fromFloor&&!x.air&&(x.fromFloor=!1,a&&a("tabletop")),x.y<1&&!x.air&&(x.fromFloor=!0),Ae.open&&!x.air&&!x.grind&&!x.manual&&(Ae.end+=E,Ae.end>.5&&gt())}function we(E,B,k,xe){let[ae,le]=$e(x.x,x.z,x.y),Ve=Math.cos(x.h),qe=Math.sin(x.h),Ue=ae*Ve+le*qe,At=-ae*qe+le*Ve;x.carve=Ui(x.carve,k,k?10:15,E);let nt=fl(x.sp/lr,0,1),K=B.push<0&&Math.abs(k)>.38&&x.sp>3&&!x.manual;if(x.slide=Ui(x.slide,K?k:0,12,E),K&&!x.sliding&&n?.bump?.(),x.sliding=K,x.h+=x.carve*(2.95+Math.abs(x.slide)*2.2-1.28*nt)*(x.manual?.6:1)*E,B.push>0&&!x.manual&&!x.jumpHeld&&x.sp<lr){x.push=(x.push+E*(1.55+.55*nt))%1;let Jt=Math.sin(Yt*Math.min(1,x.push/.58));x.sp+=((1-nt)*29+2+Math.max(0,Ue)*12)*Jt*E*B.push}else x.push=0,B.push<0?x.sp=Math.max(0,x.sp-(K?8:16)*E*-B.push):x.sp-=Math.sign(x.sp)*Math.min(Math.abs(x.sp),(.045*Math.abs(x.sp)+.27)*E);x.sp*=Math.exp(-.08*x.carve*x.carve*E);let Ee=Math.atan(Ue);if(x.sp+=-ff*.6*Math.sin(Ee)*E,x.sp=fl(x.sp,-lr*.7,lr*1.6),x.sp<-.4&&(x.h=Ni(x.h+Yt),x.sp=-x.sp,x.fakie=!x.fakie),x.pitch=Ui(x.pitch,Ee,20,E),x.roll=Ui(x.roll,Math.atan(At),20,E),Ue>3.2&&x.sp>1){x.vSpeed=x.sp,be(x.sp*Math.sin(Ee)*1.02,1.1,!0);return}if(xe){x.manual?.t>.3&&ke(x.manual.nose?"nose manual":"manual",Math.round(x.manual.t*80));let Jt=8.2+x.charge*10;be(Jt+Math.max(0,x.sp*Math.sin(Ee))*.9,x.sp*Math.cos(Ee),!1),x.charge=0,n&&n.pop&&n.pop(),x.vert||ke(x.fakie?"nollie":"ollie",40);return}x.crouch=x.jumpHeld?x.crouch:Ui(x.crouch,Math.max(0,.25-x.sp*.01),6,E),B.manual&&!x.manual&&x.sp>2&&(x.manual={t:0,nose:B.dir==="up"},x.bal=(Math.random()-.5)*.2,n&&n.click&&n.click()),x.manual&&(!B.manual||x.sp<1?(x.manual.t>.3&&ke(x.manual.nose?"nose manual":"manual",Math.round(x.manual.t*80)),x.manual=null):(x.manual.t+=E,x.bal+=(x.bal*1.8+(Math.random()-.5)*1.2)*E+(B.balance||0)*2.6*E,Ae.end=0,Mt(),Math.abs(x.bal)>1&&(x.manual=null,St("lost the manual"))));let We=x.sp*Math.cos(Ee),Je=x.x+Math.cos(x.h)*We*E,dt=x.z+Math.sin(x.h)*We*E;Qe(Je,dt,x.y,x.x,x.z)?(Qe(Je,x.z,x.y,x.x,x.z)?Qe(x.x,dt,x.y,x.x,x.z)||(x.z=dt):(x.x=Je,x.h=Math.atan2(0,Math.cos(x.h))||x.h),x.sp>6&&(n&&n.bump&&n.bump(),ce.rumble&&ce.rumble(.4,.1)),x.sp*=.55,x.h=Ni(x.h+Yt*.08*(Math.random()<.5?-1:1))):(x.x=Je,x.z=dt);let it=x.y,Rt=xt(x.x,x.z,x.y,Te+Math.abs(Ue)*We*E*1.6);if(x.slopeVy=(Rt-it)/Math.max(E,1e-4),it-Rt>.12+Math.abs(We)*E*.5){x.air=!0,x.airT=0,x.vy=Math.max(Math.min(x.lastSlopeVy||0,14),-2),x.vh=x.h,x.flip=null,x.grab=null,x.spin=0,x.vert=!1,x.manual=null,x.y=it,x.startY=it,x.vy>2&&!x.fakie&&ke("air",30);return}x.y=Rt,x.lastSlopeVy=x.slopeVy,x.vh=x.h}function be(E,B,k){x.air=!0,x.airT=0,x.vy=E,x.vh=x.h,x.vert=k,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.manual=null,x.startY=x.y,x.crouch=.2,k&&(x.launchH=x.h,x.vh=Ni(x.h+Yt)),x.sp=B}function Fe(E,B,k){if(x.airT+=E,Ie&&!x.flip&&!x.grab&&x.airT<1.5){let nt=TM[Ie.dir||"none"];Ie=null,x.flip={name:nt[0],sx:nt[1],sy:nt[2],pts:nt[3],dur:nt[4],t:0},n&&n.pop&&n.pop()}if(x.flip&&x.flip.t<1&&(x.flip.t+=E/x.flip.dur,x.flip.t>=1&&(x.flip.t=1,ke(x.fakie?"fakie "+x.flip.name:x.flip.name,x.flip.pts),x.flip.done=1)),B.grab&&!x.flip&&!x.grab){let nt=wM[B.dir||"none"];x.grab={name:nt[0],pts:nt[1],t:0}}x.grab&&(x.grab.t+=E,B.grab||(x.grab.t>.2&&ke(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null));let xe=(k+(B.spin||0))*7.5;x.spinV=Ui(x.spinV,xe,10,E),x.h=Ni(x.h+x.spinV*E),x.spin+=x.spinV*E,x.vert&&Math.abs(k)+Math.abs(B.spin||0)<.1&&(x.h=Ni(x.h+Ni(x.vh-x.h)*Math.min(1,E*3.2))),x.pitch=Ui(x.pitch,0,6,E),x.roll=Ui(x.roll,0,6,E),x.vy-=ff*E;let ae=x.y+x.vy*E,le=Math.cos(x.vh)*x.sp*E,Ve=Math.sin(x.vh)*x.sp*E,qe=x.x+(x.vert?-Math.cos(x.vh)*0:0)+le,Ue=x.z+Ve;if(x.vert&&(qe=x.x+Math.cos(x.vh)*x.sp*E,Ue=x.z+Math.sin(x.vh)*x.sp*E),Qe(qe,Ue,ae,x.x,x.z)&&!x.vert&&(x.sp*=.3,qe=x.x,Ue=x.z),x.x=qe,x.z=Ue,x.vy<4&&x.airT>.08&&(!x.flip||x.flip.done)&&_e(B))return;let At=xt(x.x,x.z,x.y,.3);ae<=At&&x.vy<=0?(x.y=At,De(B)):x.y=ae}function De(E){let B=-x.vy,k=Ni(x.h-x.vh),xe=Math.abs(k);x.flip&&!x.flip.done&&x.flip.t>=.7&&(x.flip.t=1,ke(x.fakie?"fakie "+x.flip.name:x.flip.name,Math.round(x.flip.pts*.8)));let ae=x.flip&&x.flip.t<.7,le=!!x.grab;if(ae){St("landed on the board"),x.air=!1,x.vy=0;return}if(xe>.85&&xe<Yt-.85){St("sideways"),x.air=!1,x.vy=0;return}let Ve=xe>=Yt-.85,qe=Math.round(Math.abs(x.spin)/Yt);if(qe>=1&&!x.vert&&ke((Ve?x.fakie?"":"fakie ":"")+qe*180+(x.spin>0?" fs":" bs"),qe*120),x.vert){let Ee=Math.round(Math.abs(Ni(x.h-x.launchH))/Yt)*180;ke(Ee>=360?`${Ee} on vert`:"vert air",Math.round(60+x.airT*140))}le&&(ke(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null),Ve&&!x.vert&&(x.fakie=!x.fakie);let Ue=Math.min(xe,Yt-xe);x.vert||(x.h=x.vh,Ue<.16&&B>5&&(x.flip?.done||qe)?ke("bolts",75):Ue>.42&&(x.sp*=.74,n?.bump?.()));let[At,nt]=$e(x.x,x.z,x.y),K=Math.hypot(At,nt);if(x.vert)x.h=Ni(x.launchH+Yt),x.sp=Math.min(lr*1.5,Math.max(x.vSpeed*.92,B));else if(K>.4){let Ee=-At/K,We=-nt/K;x.h=Math.atan2(We,Ee),x.sp=Math.max(x.sp,Math.min(lr*1.5,B*.95))}x.air=!1,x.vy=0,x.vert=!1,x.flip=null,x.spin=0,x.spinV=0,x.crouch=Math.min(1,.4+B*.04),x.landT=.25,B>20&&ke("big drop",Math.round(B*8)),Ae.end=0,n&&n.land&&n.land(),ce.rumble&&ce.rumble(Math.min(1,.2+B*.03),.12),E.manual&&x.sp>2&&(x.manual={t:0,nose:E.dir==="up"},x.bal=0)}function _e(E){for(let B of y0){let k=B.pts.length,xe=B.closed?k:k-1;for(let ae=0;ae<xe;ae++){let le=B.pts[ae],Ve=B.pts[(ae+1)%k],qe=Ve[0]-le[0],Ue=Ve[1]-le[1],At=qe*qe+Ue*Ue;if(!At)continue;let nt=fl(((x.x-le[0])*qe+(x.z-le[1])*Ue)/At,0,1),K=le[0]+qe*nt,Ee=le[1]+Ue*nt,We=le[2]+(Ve[2]-le[2])*nt;if(Math.hypot(x.x-K,x.z-Ee)>.75||x.y<We-.5||x.y>We+.9||!B.closed&&(nt<=0&&ae===0||nt>=1&&ae===xe-1))continue;let dt=Math.atan2(Ue,qe),it=Math.abs(Ni(dt-x.vh)),Rt=Math.min(it,Yt-it),Jt;if(Rt<.75)Jt=E.dir==="up"?"nosegrind":E.dir==="down"?"5-0":E.dir==="left"?"crooked":E.dir==="right"?"smith":"50-50";else if(Rt>1.05)Jt=E.dir==="up"?"noseslide":E.dir==="down"?"tailslide":"boardslide";else continue;let Ht=it<Yt/2?1:-1,bt=Rt>1.05;x.grind={r:B,k:ae,t:nt,dir:Ht,type:Jt,slide:bt,time:0,name:B.name},x.air=!1,x.vy=0,x.snap=1,x.sx=x.x,x.sy=x.y,x.sz=x.z,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.vert=!1,x.sp=Math.max(x.sp,bt?5:6),x.bal=(Math.random()-.5)*.3,n&&n.land&&n.land(),n&&n.grind&&n.grind(!0),ce.rumble&&ce.rumble(.5,.08);for(let G=0;G<10;G++)Se(K,We+.1,Ee,1.4);return!0}}return!1}function H(E,B,k,xe){let ae=x.grind,le=ae.r,Ve=le.pts.length,qe=le.closed?Ve:Ve-1,Ue=le.pts[ae.k],At=le.pts[(ae.k+1)%Ve],nt=Math.hypot(At[0]-Ue[0],At[1]-Ue[1]);for(ae.t+=ae.dir*x.sp*E/nt,ae.time+=E,x.sp=Math.max(4,x.sp-(ae.slide?1.6:.8)*E);ae.t>1||ae.t<0;)if(ae.t>1)if(ae.k<qe-1||le.closed)ae.k=(ae.k+1)%qe,ae.t=(ae.t-1)*nt,Ue=le.pts[ae.k],At=le.pts[(ae.k+1)%Ve],nt=Math.hypot(At[0]-Ue[0],At[1]-Ue[1]),ae.t/=nt;else{J(!1);return}else if(ae.k>0||le.closed){ae.k=(ae.k-1+qe)%qe,Ue=le.pts[ae.k],At=le.pts[(ae.k+1)%Ve];let it=nt;nt=Math.hypot(At[0]-Ue[0],At[1]-Ue[1]),ae.t=1+ae.t*it/nt}else{J(!1);return}let K=Ue[0]+(At[0]-Ue[0])*ae.t,Ee=Ue[1]+(At[1]-Ue[1])*ae.t,We=Ue[2]+(At[2]-Ue[2])*ae.t,Je=Math.atan2(At[1]-Ue[1],At[0]-Ue[0])+(ae.dir<0?Yt:0);x.vh=Je,x.h=ae.slide?Ni(Je+Yt/2):Je,x.snap=Math.max(0,x.snap-E*9);let dt=1-x.snap*x.snap;if(x.x=x.sx+(K-x.sx)*dt,x.z=x.sz+(Ee-x.sz)*dt,x.y=x.sy+(We-x.sy)*dt,x.snap<=0&&(x.x=K,x.z=Ee,x.y=We),x.bal+=(x.bal*1.5+(Math.random()-.5)*1.1)*E+xe*2.4*E,Mt(),Math.random()<.7&&Se(K+(Math.random()-.5)*.3,We+.08,Ee+(Math.random()-.5)*.3),x.pitch=Ui(x.pitch,Math.atan2(At[2]-Ue[2],nt)*ae.dir,10,E),x.roll=0,x.crouch=Ui(x.crouch,.55,8,E),Math.abs(x.bal)>1){J(!1,!0);return}k&&J(!0)}function J(E,B){let k=x.grind;x.grind=null,n&&n.grind&&n.grind(!1);let xe=(k.name==="bowl coping"||k.name==="coping"?"coping ":k.name==="table edge"?"table ":"")+k.type;if(ke(xe,Math.round(80+k.time*220)),k.name==="bowl coping"&&k.time>2.5&&a&&a("bowl"),x.air=!0,x.airT=.05,x.vy=E?8.2:B?.5:2.2,x.startY=x.y,x.vert=!1,x.spin=0,x.spinV=0,x.flip=null,x.grab=null,B){let ae=x.bal>0?1:-1;x.vh=Ni(x.vh+ae*.9),x.sp*=.6}x.h=x.vh,E&&n&&n.pop&&n.pop()}let D=new bn,X=new pi(0,0,0,"YXZ");function $(E){R.position.set(x.x,x.y,x.z),R.rotation.set(0,-x.h-(x.air||x.grind?0:x.slide*.95),0),z.rotation.set(x.roll*.9,0,x.pitch*.95,"YXZ");let B=x.crouch,k=x.air?1:0,xe=performance.now()/1e3,ae=!k&&!x.grind&&!x.manual&&!x.bail,le=ae?x.carve*fl(x.sp/lr,0,1):0;if(x.kick=Ui(x.kick,ae?Math.sin(x.push*Yt):0,24,E),z.rotation.x+=le*.13,Le.forEach((Ue,At)=>{let nt=.15+B*1.1;Ue.th.rotation.z=nt*(At?1:-1)*.5,Ue.sh.rotation.z=-nt*(At?1:-1)*.9,Ue.th.rotation.x=0}),Le[0].th.rotation.x=-x.kick*.58,Le[0].th.rotation.z-=x.kick*.86,Le[0].sh.rotation.z-=x.kick*.26,Me.position.y=.82-B*.28-x.kick*.08,V.rotation.y=-le*.18,pe.rotation.z=-B*.25-x.kick*.26+(x.manual?(x.manual.nose?.35:-.25)+x.bal*.3:0)+(x.grind?x.bal*.35:0),pe.rotation.x=x.grind?x.bal*.2:le*.34,Be.forEach((Ue,At)=>{let nt=At?1:-1;Ue.u.rotation.x=nt*(.35+k*.7+(x.grind||x.manual?1.1:0)+Math.abs(x.bal)*.6),Ue.u.rotation.z=.2+nt*x.kick*.68,Ue.f.rotation.z=-.3}),x.grab){let Ue=x.grab.name==="melon"||x.grab.name==="tailgrab"?-1:1;Be[1].u.rotation.z=-1.2*Ue,Be[1].u.rotation.x=.2,Me.position.y=.62,Le.forEach(At=>{At.th.rotation.z*=1.6,At.sh.rotation.z*=1.4})}if(V.position.y=.5+(x.air?.15:0),N.rotation.set(0,0,0),N.position.y=0,x.flip){let Ue=x.flip.t,At=Ue*Ue*(3-2*Ue);N.rotation.x=x.flip.sx*At*zo,N.rotation.y=x.flip.sy*At*zo,N.position.y=Math.sin(Ue*Yt)*.12,V.position.y+=Math.sin(Ue*Yt)*.25}if(x.grind){let Ue=x.grind.type;(Ue==="nosegrind"||Ue==="noseslide")&&(z.rotation.z-=.16),(Ue==="5-0"||Ue==="tailslide")&&(z.rotation.z+=.16),(Ue==="crooked"||Ue==="smith")&&(N.rotation.y=.32)}if(x.manual&&(z.rotation.z+=x.manual.nose?-.22:.22),x.bail>0){let Ue=1-x.bail/1.4;V.rotation.z=-Math.min(1.3,Ue*5),V.position.y=.5-Math.min(.6,Ue*2),N.position.x=Math.min(2.5,Ue*6),N.rotation.z=Ue*3}else V.rotation.z=0,N.position.x=0,x.air&&!x.flip&&!x.vert&&(N.rotation.z=.28*Math.sin(Yt*Math.min(1,x.airT/.32)));let Ve=xt(x.x,x.z,x.y+.1,.2);te.position.set(x.x,(Ve>-1e8?Ve:x.y)+.03,x.z),te.rotation.z=-x.h;let qe=Math.max(0,x.y-Ve);te.material.opacity=.35/(1+qe*.3),x.landT>0&&(x.landT-=E)}function ge(E){for(let k=0;k<Ne;k++)ct[k]>0?(ct[k]-=E,Ge[k*3+1]-=12*E,Ce[k*3]+=Ge[k*3]*E,Ce[k*3+1]+=Ge[k*3+1]*E,Ce[k*3+2]+=Ge[k*3+2]*E,ct[k]<=0&&(Ce[k*3+1]=-500)):Ce[k*3+1]=-500;Ze.attributes.position.needsUpdate=!0,n&&n.roll&&n.roll(x.air||x.bail>0?0:Math.min(1,Math.abs(x.sp)/lr),!!x.grind);let B=performance.now()/1e3;P.forEach((k,xe)=>{k.m.visible&&(k.m.position.y+=Math.sin(B*2+xe)*.004,k.m.material.rotation=Math.sin(B+xe)*.2)})}let ce={root:l,sk:R,P:x,park:c,get score(){return q},get best(){return ve},reset(E){E=E||x.mode,x.mode=E,Ie=null,r?.({text:"",bal:null}),Object.assign(x,{slide:0,sliding:!1,lastSlopeVy:0,spinV:0,landT:0,h:E==="free"?-Yt/2:0,vh:0,carve:0,push:0,kick:0,sp:0,vy:0,air:!1,flip:null,grab:null,grind:null,manual:null,bail:0,spin:0,fakie:!1,crouch:0,charge:0,jumpHeld:!1,vert:!1,pitch:0,roll:0}),E==="free"?(x.x=Ut(.2),x.z=Ut(-.4),x.y=0,x.h=0):(x.x=$t.x-6,x.z=$t.z+1.5,x.y=$t.y),O=!1,P.forEach(B=>B.m.visible=E==="free"&&!B.got),S.forEach(B=>B.visible=!0),Ae.list=[],Ae.base=0,Ae.mult=0,Ae.open=!1,n&&n.grind&&n.grind(!1),$(0)},update:w,cameraTarget(E){return l.updateMatrixWorld(!0),R.getWorldPosition(E)},camHeading(){return x.air&&x.vert?x.launchH+Yt:x.grind||x.air?x.vh:x.h},get speed(){return x.sp},get inAir(){return x.air},get grinding(){return!!x.grind},letters:()=>P.filter(E=>E.got).map(E=>E.ch),light:null},oe=new wn(16767392,.03,.9,2);return oe.position.set(Ut(2.15)*pf-.56,.652+.16,.1+.38),ce.light=oe,i.add(oe),ce.reset("park"),ce}var S0="n0ise-room-crt",b0="desktop.html";function E0({$:i,getRect:e,onExit:t,sfx:n}){let s=i("crt"),r=i("tube"),o=i("vp"),a=i("site"),l=i("apptitle"),c=!0,h=!1,u=!1,d=!1,f=!1;try{c=localStorage.getItem(S0)!=="0"}catch{}let g=1024;function b(){if(!u)return;let M=innerWidth,A=innerHeight,C;if(!c||h){let v=i("sitebar").getBoundingClientRect().bottom+6;C={x:0,y:v,w:M,h:A-v}}else C=e();if(r.style.cssText=`left:${C.x}px;top:${C.y}px;width:${C.w}px;height:${C.h}px`,!c||h)o.style.cssText=`width:${C.w}px;height:${C.h}px;transform:none`;else{let v=Math.min(1,Math.max(.62,C.w/g)),T=Math.round(C.w/v),U=Math.round(C.h/v);o.style.cssText=`width:${T}px;height:${U}px;transform:scale(${C.w/T},${C.h/U});`}}function m(M,A=!0){if(c=M,s.classList.toggle("flat",!M),A)try{localStorage.setItem(S0,M?"1":"0")}catch{}i("btnCrt").setAttribute("aria-pressed",M),i("btnCrt").textContent="CRT "+(M?"on":"off"),b()}function p(M){h=M,s.classList.toggle("full",M),i("btnFull").setAttribute("aria-pressed",M),b()}let y=M=>{try{a.contentWindow&&a.contentWindow.postMessage(M,location.origin)}catch{}};function _(){f||(f=!0,a.src=b0+"?room=1")}return addEventListener("message",M=>{if(M.origin!==location.origin||M.source!==a.contentWindow)return;let A=M.data;!A||typeof A!="object"||(A.type==="n0.desktop.ready"?(d=!0,u&&y({type:"n0.desktop.active",active:!0})):A.type==="n0.desktop.exit"?u&&t():A.type==="n0.desktop.title"&&typeof A.title=="string"&&(l.textContent=A.title.slice(0,40)))}),i("btnCrt").onclick=()=>m(!c),i("btnFull").onclick=()=>p(!h),i("btnRoom").onclick=()=>t(),i("btnTab").onclick=()=>window.open(b0,"_blank","noopener"),m(c,!1),{get covered(){return h||!c},get open(){return u},get crtOn(){return c},get ready(){return d},setCRT:m,layout:b,preload:_,show(){_(),u=!0,s.style.display="block",s.classList.add("app"),b(),requestAnimationFrame(()=>s.classList.add("vis")),r.classList.remove("off"),r.classList.add("on"),setTimeout(()=>r.classList.remove("on"),420),y({type:"n0.desktop.active",active:!0}),a.focus&&setTimeout(()=>{try{a.focus()}catch{}},60)},hide(M){if(!u)return M&&M();u=!1,y({type:"n0.desktop.active",active:!1}),r.classList.add("off"),setTimeout(()=>{s.classList.remove("vis"),s.style.display="none",r.classList.remove("off"),M&&M()},c?300:100)}}}var Vh=null;try{Vh=localStorage.getItem("n0ise-entry")}catch{}if(self!==top)location.replace("hub.html");else if(Vh==="apps"&&!/[?&](room|skip)/.test(location.search))location.replace("desktop.html");else{let S=function(I,ee,He,Ke){if(!p||_)return;let lt=p.currentTime,Dt=p.createOscillator(),_t=p.createGain();Dt.type=He,Dt.frequency.value=I,_t.gain.setValueAtTime(Ke,lt),_t.gain.exponentialRampToValueAtTime(.001,lt+ee),Dt.connect(_t).connect(y),Dt.start(lt),Dt.stop(lt+ee+.02)},P=function(){if(!p)try{p=new(window.AudioContext||window.webkitAudioContext),y=p.createGain(),y.gain.value=_?0:.6,y.connect(p.destination);let I=p.sampleRate*2,ee=p.createBuffer(1,I,p.sampleRate),He=ee.getChannelData(0),Ke=0;for(let _t=0;_t<I;_t++){let Ct=Math.random()*2-1;Ke=(Ke+.02*Ct)/1.02,He[_t]=Ke*3}let lt=(_t,Ct="lowpass",rn=1)=>{let Fn=p.createBufferSource();Fn.buffer=ee,Fn.loop=!0;let pn=p.createBiquadFilter();pn.type=Ct,pn.frequency.value=_t,pn.Q.value=rn;let ki=p.createGain();return ki.gain.value=0,Fn.connect(pn).connect(ki).connect(y),Fn.start(),[ki,pn]};[A,C]=lt(600,"bandpass",.8),[v]=lt(3500,"highpass"),[T]=lt(5e3,"highpass");let Dt=p.createOscillator();Dt.frequency.value=60,M=p.createGain(),M.gain.value=0,Dt.connect(M).connect(y),Dt.start(),V.init(p,y)}catch{p=null}},R=function(){if(!p)return;let I=p.currentTime,ee=p.createOscillator(),He=p.createGain();ee.type="sawtooth",ee.frequency.setValueAtTime(90,I),ee.frequency.exponentialRampToValueAtTime(35,I+.7),He.gain.setValueAtTime(.25,I),He.gain.exponentialRampToValueAtTime(.001,I+.8),ee.connect(He).connect(y),ee.start(I),ee.stop(I+.85),M.gain.setTargetAtTime(.018,I+.4,.3)},z=function(I){S(I,.6,"square",.05)},N=function(I,ee,He){if(!p||_)return;let Ke=p.currentTime,lt=Math.ceil(p.sampleRate*ee),Dt=p.createBuffer(1,lt,p.sampleRate),_t=Dt.getChannelData(0);for(let pn=0;pn<lt;pn++)_t[pn]=(Math.random()*2-1)*(1-pn/lt);let Ct=p.createBufferSource();Ct.buffer=Dt;let rn=p.createBiquadFilter();rn.type="bandpass",rn.frequency.value=I;let Fn=p.createGain();Fn.gain.value=He,Ct.connect(rn).connect(Fn).connect(y),Ct.start(Ke)},Y=function(I,ee,He){let Ke=j[I];if(!Ke)return;let lt=new Image;lt.onload=()=>{let Dt=Ke.canvas.getContext("2d"),_t=Ke.canvas.width,Ct=Ke.canvas.height,rn=Math.max(_t/lt.width,Ct/lt.height);if(Dt.drawImage(lt,(_t-lt.width*rn)/2,(Ct-lt.height*rn)/2,lt.width*rn,lt.height*rn),Ke.tex.needsUpdate=!0,He)try{localStorage.setItem("n0ise-room-poster-"+I,Ke.canvas.toDataURL("image/jpeg",.85))}catch{}},lt.src=ee},ye=function(){j.forEach(I=>{cf(I.i,I.canvas.getContext("2d"),I.canvas.width,I.canvas.height),I.tex.needsUpdate=!0;try{localStorage.removeItem("n0ise-room-poster-"+I.i)}catch{}})},Be=function(){let I=a.fov*Math.PI/180,ee=2*Math.atan(Math.tan(I/2)*a.aspect),He=Math.max(.235/Math.tan(ee/2),.215/Math.tan(I/2))/.9;return{pos:pe.clone().add(new F(0,0,He)),look:pe.clone()}},Ne=function(){a.position.copy(Ge),a.lookAt(ct),a.updateMatrixWorld(!0);let I=1e9,ee=1e9,He=-1e9,Ke=-1e9;for(let lt of[-1,1])for(let Dt of[-1,1]){Pe.set(pe.x+lt*g.SW/2,pe.y+Dt*g.SH/2,pe.z).project(a);let _t=(Pe.x+1)/2*innerWidth,Ct=(1-Pe.y)/2*innerHeight;I=Math.min(I,_t),He=Math.max(He,_t),ee=Math.min(ee,Ct),Ke=Math.max(Ke,Ct)}return{x:I,y:ee,w:He-I,h:Ke-ee}},ot=function(I,ee,He){x={fp:Ge.clone(),fl:ct.clone(),ff:a.fov,to:I,t:0,dur:ee,done:He}},ke=function(I){te=I,document.body.dataset.s=I,["btnWall","btnPark","btnRoom2"].forEach(()=>{}),i("dock").querySelectorAll("button[data-v]").forEach(ee=>ee.setAttribute("aria-pressed",ee.dataset.v===I))},W=function(I,ee=1.3){te==="site"||te==="booting"||te==="zoom"||te==="leaving"||te==="skate"||te==="inspect"||(_n(),Le.active=!1,I==="window"&&ze(!0),ot(Se[I](),ee),ke(I),St(),I==="wall"&&(he.nudge("paint"),Le.active=!0,i("sprayPanel").classList.add("on")),I==="tv"&&i("tvPanel").classList.add("on"))},$e=function(){te!=="room"&&te!=="seat"||(Qe=te==="seat",U.click(),Ce.preload(),Te||(Te=!0,xt=0,R(),g.ledMat.color.set(5111674).multiplyScalar(2)),ke("zoom"),i("hint").innerHTML="powering on\u2026",ot(Se.site(),.45,O))},O=function(){ke("site"),Ce.show(),x=null},w=function(){te==="site"&&(ke("leaving"),U.click(),Ce.hide(()=>{let I=Qe?"seat":"room";ot(Se[I](),.5,()=>{ke(I),St()})}))},De=function(I="park"){if(te!=="skate"){if(I==="park"&&te!=="park"){(Mt[te]||te==="wall")&&(W("park",1),tt(()=>De()));return}I==="free"&&!Mt[te]&&te!=="park"&&te!=="wall"||(we.clear(),document.activeElement&&document.activeElement.blur&&document.activeElement.blur(),Me.reset(I),D=I,he.follow(Me.sk),he.nudge("skate"),i("letters").textContent=I==="free"?Me.letters().join(" "):"",_n(),Le.active=!1,ke("skate"),a.near=.008,a.updateProjectionMatrix(),i("touch").classList.toggle("on",e||matchMedia("(pointer:coarse)").matches),i("run").style.display=i("skx").style.display="block",i("hint").innerHTML=e?"":"<b>W</b> push \xB7 <b>A/D</b> steer \xB7 hold <b>Space</b>, release to ollie \xB7 <b>J</b>+arrow flip \xB7 hold <b>K</b>+arrow grab \xB7 hold <b>Shift</b> manual \xB7 <b>Q/E</b> spin \xB7 land on rails to grind \xB7 <b>R</b> reset \xB7 controller works too",$=!1,ge=null,H.init=!0,Q.innerHTML=(I==="free"?"free skate \xB7 find N 0 I S E":"drop in")+"<small>"+(e?"Swipe Ollie to flip":"S + turn to slide \xB7 right stick \u2193 then flick")+"</small>",Q.style.opacity=1,fe=3,ve=60)}},_e=function(){te==="skate"&&(we.clear(),Object.keys(oe).forEach(I=>oe[I]=!1),he.follow(null),i("touch").classList.remove("on"),i("run").style.display=i("skx").style.display="none",a.near=.02,a.updateProjectionMatrix(),ke(D==="free"?"room":"park"),ot(D==="free"?Se.room():Se.park(),1,()=>{}),i("combo").innerHTML="",i("bal").style.opacity=0,i("letters").textContent="",St(),U.roll&&U.roll(0,0),U.grind(!1),Q.style.opacity=0)},X=function(I){Me.cameraTarget(J);let ee=Me.camHeading(),He=pn=>{for(;pn>Math.PI;)pn-=2*Math.PI;for(;pn<-Math.PI;)pn+=2*Math.PI;return pn};H.h=H.init?ee:H.h+He(ee-H.h)*Math.min(1,I*(Me.inAir?2.3:5.5));let Ke=Math.min(1,Me.speed/13),lt=Math.cos(H.h),Dt=Math.sin(H.h),_t=.184+Ke*.04,Ct=.079+(Me.inAir?.024:0)-.014*Me.P.crouch,rn=new F(J.x-lt*_t-Dt*.034,J.y+Ct,J.z-Dt*_t+lt*.034),Fn=new F(J.x+lt*(.05+Ke*.05),J.y+.03,J.z+Dt*(.05+Ke*.05));H.init?(Ge.copy(rn),ct.copy(Fn),H.init=!1):(Ge.lerp(rn,1-Math.exp(-I*11)),ct.lerp(Fn,1-Math.exp(-I*12))),Ge.y=Math.max(Ge.y,.02),Ge.x=Math.max(-2.9,Math.min(2.9,Ge.x)),Ge.z=Math.max(-2.42,Math.min(1.9,Ge.z)),ve=58+Ke*12},ce=function(I){let ee=On=>we.has(On),He=ee("KeyA")||ee("ArrowLeft"),Ke=ee("KeyD")||ee("ArrowRight"),lt=ee("KeyW")||ee("ArrowUp"),Dt=ee("KeyS")||ee("ArrowDown"),_t=(Ke?1:0)-(He?1:0),Ct=(lt?1:0)-(Dt?1:0),rn=ee("Space"),Fn=ee("KeyK"),pn=ee("ShiftLeft")||ee("ShiftRight")||ee("KeyL"),ki=(ee("KeyE")?1:0)-(ee("KeyQ")?1:0),vs=be;be=!1;let Vo=lt?"up":Dt?"down":He?"left":Ke?"right":"none";oe.on&&(_t=oe.x,Ct=oe.y<-.3?1:oe.y>.35?-1:0,Vo=oe.y<-.5?"up":oe.y>.5?"down":oe.x<-.5?"left":oe.x>.5?"right":"none"),rn=rn||oe.jump,Fn=Fn||oe.grab,pn=pn||oe.manual,oe.flip&&(vs=!0,oe.flip=!1),oe.push&&(Ct=1);let ji=navigator.getGamepads?[...navigator.getGamepads()].find(On=>On&&On.connected):null;if(ji){let On=Xs=>!!ji.buttons[Xs]?.pressed,xl=Xs=>ji.buttons[Xs]?.value||0,Fr=ji.axes[0]||0,Wo=ji.axes[1]||0;Math.abs(Fr)>.12&&(_t=Math.sign(Fr)*(Math.abs(Fr)-.12)/.88),On(14)&&(_t=-1),On(15)&&(_t=1);let wf=Math.hypot(Fr,Wo)>.5?Math.abs(Wo)>Math.abs(Fr)?Wo<0?"up":"down":Fr<0?"left":"right":On(12)?"up":On(13)?"down":On(14)?"left":On(15)?"right":"none";wf!=="none"&&(Vo=wf),(xl(7)>.1||On(12)||Wo<-.6)&&(Ct=Math.max(xl(7),On(12)||Wo<-.6?1:0)),(xl(6)>.3||On(13)&&!On(1))&&(Ct=-Math.max(xl(6),.6));let yl=ji.axes[2]||0,$h=ji.axes[3]||0;$h>.65&&!Me.inAir&&($=!0),$&&($h>.22&&Math.abs(yl)<.65?rn=!0:($=!1,ge={until:performance.now()+130})),ge&&performance.now()<ge.until&&(Math.abs(yl)>.58||$h<-.65)&&(vs=!0,Vo=Math.abs(yl)>.58?yl<0?"left":"right":"up",ge=null),rn=rn||On(0),Fn=Fn||On(1),pn=pn||On(3),On(2)&&!Fe[2]&&(vs=!0),ki+=(On(5)?1:0)-(On(4)?1:0),On(8)&&!Fe[8]&&Me.reset(),On(9)&&!Fe[9]&&_e(),Fe=ji.buttons.map(Xs=>Xs.pressed),Me.rumble=(Xs,D0)=>{try{ji.vibrationActuator&&ji.vibrationActuator.playEffect("dual-rumble",{duration:D0*1e3,strongMagnitude:Xs,weakMagnitude:Xs*.6})}catch{}}}oe.flick&&(Vo=oe.flick,vs=!0,oe.flick=null),Object.assign(re,{steer:_t,push:Ct,jump:rn,flip:vs,grab:Fn,manual:pn,dir:Vo,spin:ki,balance:_t})},Ee=function(){let I=g.interactive,ee=I.length;if(!Ue||!ee)return I;nt.length<ee*6&&(nt=new Float32Array(ee*12));for(let _t=0;_t<ee;_t++){K.setFromObject(I[_t]);let Ct=_t*6;K.isEmpty()?(nt[Ct]=nt[Ct+1]=nt[Ct+2]=1e9,nt[Ct+3]=nt[Ct+4]=nt[Ct+5]=1000000001):(nt[Ct]=K.min.x-.002,nt[Ct+1]=K.min.y-.002,nt[Ct+2]=K.min.z-.002,nt[Ct+3]=K.max.x+.002,nt[Ct+4]=K.max.y+.002,nt[Ct+5]=K.max.z+.002)}let He=E.ray,Ke=Ue.pick(He.origin.x,He.origin.y,He.origin.z,He.direction.x,He.direction.y,He.direction.z,nt.subarray(0,ee*6)),lt=Ir(Ue.hits_ptr(),Ke,Uint32Array),Dt=[];for(let _t=0;_t<Ke;_t++)Dt.push(I[lt[_t]]);return Dt},We=function(I){B.set(I.clientX/innerWidth*2-1,-(I.clientY/innerHeight)*2+1),E.setFromCamera(B,a);let ee=E.intersectObjects(Ee(),!0)[0];return ee?ee.object.userData:null},Ht=function(I){I&&(Rt.textContent=I,Rt.classList.add("on"),clearTimeout(Jt),Jt=setTimeout(()=>Rt.classList.remove("on"),2600))},Oe=function(I){ne=d0[I],de=0,Xe(),i("reader").classList.add("on"),he.react("select")},Xe=function(){let I=ne;i("rdTitle").textContent=I.title,i("rdBody").innerHTML=I.pages[de],i("rdNum").textContent=`${de+1} / ${I.pages.length}`,i("rdPrev").disabled=de===0,i("rdNext").textContent=de===I.pages.length-1?"Close":"Next",de===I.pages.length-1&&I.secret&&bt.secret(I.secret)},Z=function(I){let ee=bt.pickUp(I);if(!ee)return;he&&he.nudge("pick"),vt(),L=te,ke("inspect"),k.style.display="none",_n(),i("insName").textContent=ee.name,i("insDesc").textContent=ee.desc||"";let He=i("insUse");He.hidden=!ee.use,ee.use&&(He.textContent=ee.use.label),i("inspect").classList.add("on"),i("inspect")._info=ee,St()},ue=function(I){if(te!=="inspect"){I&&I();return}vn=I||null,bt.putDown(),i("inspect").classList.remove("on")},ze=function(I){se=I,U.drawer()},st=function(I){P(),V.play(I)},mt=function(){kt=6,Ht("you are the noise."),U.secret()},Kt=function(){return document.querySelector(".panel.on")},_n=function(){document.querySelectorAll(".panel.on").forEach(I=>I.classList.remove("on"))},an=function(I){let ee=i(I),He=!ee.classList.contains("on");_n(),ee.classList.toggle("on",He)},zn=function(I){b.setHour(I),r.toneMappingExposure=b.exposure,sn.textContent=Ji(I)+(In==null?" (your time)":" (preview)"),ht.value=I,o.environmentIntensity=.45+.85*b.day,bt.nightLights(b.nightk||0),bt.setDust(b.day),V.update({day:b.day}),g.glow.intensity=Te?g.glow.intensity:0,ys=!0},Qt=function(){ys=!1,o.environment=null;let I=l.fromScene(o,.03,.05,1200,{position:new F(0,1.35,-.8)});Oi&&Oi.dispose(),Oi=I,o.environment=I.texture},P0=function(){Xh++,Xh%90===1&&(qh=[],r.shadowMap.autoUpdate=!1,o.traverse(ee=>{ee.isLight&&ee.castShadow&&(ee.shadow.autoUpdate=!1,qh.push(ee))}));let I=te==="skate"?1:t==="high"?2:4;qh.forEach((ee,He)=>{ee.intensity>.01&&ee.visible&&(Xh+He)%I===0&&(ee.shadow.needsUpdate=!0)}),r.shadowMap.needsUpdate=!0},vf=function(){if(Ei(),P(),ln(_),!n.has("skip"))if(Wh.checked)try{localStorage.setItem("n0ise-entry","room")}catch{}else try{localStorage.removeItem("n0ise-entry")}catch{}Go.classList.add("out"),setTimeout(()=>Go.remove(),1100),ot(Se.room(),n.has("skip")?.15:.85,()=>{}),ke("room"),St()},I0=function(I,ee,He,Ke){if(Ke<.4){I.fillStyle="#000",I.fillRect(0,0,ee,He);let lt=Ke/.4,Dt=Math.max(2,He*Math.pow(lt,3));I.fillStyle="#e8f4ff",I.fillRect(ee*(.5-.5*Math.min(1,lt*2.5)),He/2-Dt/2,ee*Math.min(1,lt*2.5),Dt)}else{I.fillStyle="#000",I.fillRect(0,0,ee,He),I.fillStyle="#b8c4ff",I.font="18px monospace";let lt=["Orchard BIOS v2.0.03  (c) 2003","","Memory test: 262144K OK","Mounting /static .......... ok","Loading Orchard OS"],Dt=Math.floor((Ke-.4)/.3);lt.slice(0,Dt).forEach((_t,Ct)=>I.fillText(_t,24,40+Ct*26)),Ke>2.2&&(I.fillStyle="#c6ff00",I.fillText("[ Orchard OS ]",24,200))}I.fillStyle="rgba(0,0,0,.22)";for(let lt=0;lt<He;lt+=3)I.fillRect(0,lt,ee,1);g.scrTex.needsUpdate=!0},Zh=function(){let I=Math.min(Sf.getDelta(),.05),ee=Sf.elapsedTime;if(x){x.t+=I/x.dur;let Ke=Ie(Math.min(1,x.t));if(Ge.lerpVectors(x.fp,x.to.pos,Ke),ct.lerpVectors(x.fl,x.to.look,Ke),a.fov=x.ff+((x.to.fov||50)-x.ff)*Ke,a.updateProjectionMatrix(),x.t>=1){let lt=x.done;x=null,lt&&lt()}}else if(Mt[te]||te==="intro"){let Ke=Se[te==="intro"?"room":te](),lt=te==="intro"?.6:te==="seat"?14:3,Dt=te==="room"||te==="intro"?1:.35;gl.copy(Ke.pos).add(new F(Ae*.1+Math.sin(ee*.4)*.01,-q*.05+Math.sin(ee*.7)*.006,0));let _t=1-Math.exp(-I*lt);Ge.lerp(gl,_t),gl.copy(Ke.look).add(new F(Ae*1.9*Dt,-q*.7*Dt,0)),ct.lerp(gl,_t),Math.abs(a.fov-Ke.fov)>.05&&(a.fov+=(Ke.fov-a.fov)*_t,a.updateProjectionMatrix())}else if(te==="skate"){ce(I),Me.update(I,re);let Ke=Math.round(Math.abs(Me.speed)*3.6)+" km/h  \xB7  "+(Me.P.grind?"GRIND":Me.P.manual?"MANUAL":Me.P.sliding&&!Me.inAir?"SLIDE":Me.P.fakie?"FAKIE":"REG")+"  \xB7  BEST "+Me.best;i("run").textContent!==Ke&&(i("run").textContent=Ke),i("run").style.setProperty("--load",(Me.P.jumpHeld?Me.P.charge/.35*100:0)+"%"),X(I),Math.abs(a.fov-ve)>.05&&(a.fov+=(ve-a.fov)*Math.min(1,I*4),a.updateProjectionMatrix())}if(a.position.copy(Ge),a.lookAt(ct),te==="skate"){let Ke=Me.P;a.rotateZ(-.036*Ke.carve*Math.min(1,Math.abs(Ke.sp)/10)*(Ke.air?0:1)),a.rotateX(-.025*Math.sin(Math.PI*Math.max(0,Ke.landT)/.25))}if(Ws?(Ws.set_targets(se,bt.drawerOpen,bt.kbUp),Ws.step(ee,I),cr=Ir(Ws.out_ptr(),Ws.out_len()),g.blobs.forEach((Ke,lt)=>{let Dt=5+lt*4;Ke.position.set(cr[Dt],cr[Dt+1],cr[Dt+2]),Ke.scale.y=cr[Dt+3]}),g.lavaL.intensity=cr[3]):(g.blobs.forEach(Ke=>{let lt=Ke.userData;Ke.position.set(Math.sin(ee*.6+lt.ph)*.012,.12+(Math.sin(ee*lt.sp+lt.ph)*.5+.5)*.13,Math.cos(ee*.5+lt.ph)*.01),Ke.scale.y=1+Math.sin(ee*1.3+lt.ph)*.25}),g.lavaL.intensity=.8+Math.sin(ee*1.7)*.15),Te&&(xt+=I,xt<2.4&&ee-bf>1/20&&(I0(g.scrC.getContext("2d"),640,480,xt),bf=ee),g.glow.intensity=(xt<.4?xt*.2:te==="site"?.03:.12)+Math.sin(ee*90)*.004),Gn+=I,Gn>1&&In==null&&(Gn=0,zn(Bo())),b.tick(ee,I),Le.tick(I),bt.tick(I,ee),he.tick(I,ee,{night:(b.nightk||0)>.5,state:te}),f.uniforms.t.value=ee%10,ie=Ws?cr[0]:ie+((se?1:0)-ie)*Math.min(1,I*3),g.blinds.scale.y=1-ie*.88,g.blinds.children.forEach((Ke,lt)=>{Ke.rotation.x=.25+ie*.6}),V.update({blinds:.3+.7*ie,power:Te&&te!=="site"}),kt>0){kt-=I;let Ke=Math.sin(ee*14)>0;g.spot.intensity=Ke?14:0,g.lavaL.color.setHSL(ee*.5%1,1,.5),kt<=0&&(g.spot.intensity=qe?9:0)}bi+=I,ys&&bi>1.2&&te!=="site"&&(bi=0,Qt());let He=V.level;if(He&&g.blobs&&(pt.intensity=.12+He*.3),fe>0&&(fe-=I,fe<.5&&(Q.style.opacity=Math.max(0,fe*2))),te==="site"&&ee-Ef<(Ce.covered?1:1/10)){requestAnimationFrame(Zh);return}if(Ef=ee,d.strength=te==="site"?.08:.12,d.threshold=.9+.6*b.day,P0(),(te==="room"||te==="tv")&&je.preview(r,ee,ct),Kh.frameId=++L0,Bi&&Bi.f?r.render(o,a):h.render(),G){G=!1;try{bt.setPhoto(r.domElement.toDataURL("image/jpeg",.85))}catch{}}je.setVisible(te!=="site"&&te!=="skate"&&te!=="booting"&&te!=="zoom"),je.render(a),requestAnimationFrame(Zh)},Tf=function(){if(a.aspect=innerWidth/innerHeight,a.updateProjectionMatrix(),r.setSize(innerWidth,innerHeight),h.setSize(innerWidth,innerHeight),je&&je.resize(),te==="site"){let I=Be();Ge.copy(I.pos),ct.copy(I.look)}Ce.layout()},i=I=>document.getElementById(I),e=matchMedia("(pointer:coarse)").matches||innerWidth<700,t=e?"low":"high";try{t=localStorage.getItem("n0ise-quality")||t}catch{}let n=new URLSearchParams(location.search),s=i("gl"),r;try{r=new vh({canvas:s,antialias:!e,powerPreference:"high-performance"})}catch(I){throw i("load").textContent="WebGL is not available here, so the room cannot render. Open the hub instead.",i("load").innerHTML+=' <a href="hub.html" style="color:#c6ff00">open hub</a>',I}r.setPixelRatio(Math.min(devicePixelRatio,t==="high"?2:1.25)),r.setSize(innerWidth,innerHeight),r.outputColorSpace=hn,r.toneMapping=Ar,r.shadowMap.enabled=!0,r.shadowMap.type=Tr;let o=new Cs;o.background=new rt(328970);let a=new Wn(50,innerWidth/innerHeight,.02,1500),l=new Ro(r);o.environment=l.fromScene(new Uh,.04).texture,o.environmentIntensity=.3;let c=new Re;r.getDrawingBufferSize(c);let h=new bh(r,new En(c.x,c.y,{type:Hn,samples:e?0:4}));h.addPass(new Eh(o,a));let u=new hl(o,a,c.x,c.y);u.updateGtaoMaterial({radius:.35,distanceExponent:1.5,thickness:1,scale:1.2,samples:12}),u.blendIntensity=.85,h.addPass(u),u.enabled=t==="high";let d=new Io(new Re(innerWidth/2,innerHeight/2),.35,.5,.9);h.addPass(d),h.addPass(new Th);let f=new Po({uniforms:{tDiffuse:{value:null},t:{value:0},vig:{value:.32},grain:{value:.035}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`uniform sampler2D tDiffuse;uniform float t,vig,grain;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
 void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*.006;vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
 c*=1.-vig*smoothstep(.1,.7,r*1.6);c+=(h(vUv*vec2(1920.,1080.))-.5)*grain;gl_FragColor=vec4(c,1.);}`});h.addPass(f);let g=n0(o,{mobile:e}),b=f0(o,{center:new F(Wt.x,Wt.y,Wt.z),mobile:e});o.traverse(I=>{I.isMesh&&I.material&&I.material.isShaderMaterial&&(I.castShadow=!1)});let m=b.sunL;m.shadow.mapSize.set(t==="high"?2048:1024,t==="high"?2048:1024),m.shadow.radius=3,g.spot.shadow.radius=5;let p=null,y=null,_=!1,M=null,A=null,C=null,v=null,T=null,U={click(){S(2400,.03,"sine",.08)},pop(){S(180,.07,"square",.12)},land(){S(90,.12,"triangle",.18)},bail(){S(70,.25,"sawtooth",.14)},bump(){S(120,.05,"square",.08)},rattle(){if(!(!p||_))for(let I=0;I<5;I++)setTimeout(()=>S(3200+Math.random()*900,.025,"square",.03),I*70)},pick(){S(520,.05,"triangle",.06)},drop(){S(160,.09,"triangle",.1)},drawer(){N(300,.35,.12)},switch(){S(1800,.015,"square",.12),setTimeout(()=>S(900,.02,"square",.08),25)},secret(){[0,1,2].forEach(I=>setTimeout(()=>S([660,880,1320][I],.18,"sine",.07),I*110))},sip(){N(900,.25,.06)},roll(I,ee){A&&(A.gain.value=I*.06*(ee?0:1),C.frequency.value=300+I*1400)},grind(I){v&&v.gain.setTargetAtTime(I?.1:0,p.currentTime,.03)},spray(I){T&&T.gain.setTargetAtTime(I?.1:0,p.currentTime,.02)}},V=r0(),j=g.posters;j.forEach((I,ee)=>{let He=null;try{He=localStorage.getItem("n0ise-room-poster-"+ee)}catch{}He&&Y(ee,He)});let Q=i("score"),fe=0,he=null,Me=M0(o,{table:g.table,mobile:e,sfx:U,onTrick:(I,ee)=>{Q.innerHTML=`${I}${ee?`<b>${ee}</b>`:""}<small>score ${Me.score.toLocaleString()}</small>`,Q.style.opacity=1,fe=ee?2.6:1.6,ee&&he&&he.react(ee?"colour":"warning"),!ee&&he&&he.react("undo")},onCombo:I=>{i("combo").innerHTML=I.text?`${I.text}<b>${I.base.toLocaleString()} \xD7 ${I.mult}</b>`:"";let ee=i("bal");ee.style.opacity=I.bal==null?0:1,I.bal!=null&&(ee.firstElementChild.style.left=50+Math.max(-1,Math.min(1,I.bal))*46+"%")},onLetter:(I,ee,He)=>{Ht(`${I} \xB7 ${ee}/${He} letters`),i("letters").textContent=Me.letters().join(" ")},onSecret:I=>bt.secret(I)});g.table.traverse(I=>{I.userData.action="park"}),g.interactive.push(g.table),Me.park.traverse(I=>{I.userData.action="park"}),g.interactive.push(Me.park),Me.light.position.set(2.15-.56,.652+.16,.1+.38);let Le=x0({paintCv:g.paintCv,paintTex:g.paintTex,paint:g.paint,camera:a,dom:s,panel:i("sprayPanel"),sfx:U,scene:o}),pe=g.screenWorld,Pe=new F,Ce=E0({$:i,getRect:Ne,onExit:()=>w(),sfx:U});setTimeout(()=>(window.requestIdleCallback||(I=>setTimeout(I,300)))(()=>Ce.preload(),{timeout:3e3}),2500),i("crt").classList.toggle("mob",e);let Ge=new F(.5,1.75,1.85),ct=new F(0,1,-2.3),Ze=()=>a.aspect,ft=()=>Ze()<1.3?1+(1.3-Ze())*1.1:1,et={y:-.1,p:-.2,drag:null},Se={room(){let I=ft();return{pos:new F(.1,1.42,.25+(I-1)*1.4),look:new F(0,1.23,-2.3),fov:50+(I-1)*14}},wall(){let I=ft(),ee=Math.min(3.6,2.3*I+.2);return{pos:new F(-3+ee,1.5,-.25),look:new F(-3,1.5,-.25),fov:50}},park(){return Ze()<.9?{pos:new F(.35,1.15,.1),look:new F(2.15,.66,.1),fov:70}:{pos:new F(2.15-1.2,1.35,Math.min(1.75,.1+1.15*ft())),look:new F(2.15,.66,.1),fov:50}},site(){return{...Be(),fov:50}},window(){return{pos:new F(Wt.x+.12,1.72,-2.08),look:new F(Wt.x-.4,-.6,-9),fov:Ze()<1?75:58}},seat(){let I=new F(.14,1.22,-1.02),ee=Math.cos(et.p);return{pos:I,look:I.clone().add(new F(Math.sin(et.y)*ee,Math.sin(et.p),-Math.cos(et.y)*ee)),fov:Ze()<1?72:60}},tv(){let I=je.viewPose();return Ze()<1&&(I.pos.z+=.45,I.fov=62),I}},te="intro",x=null,Ae=0,q=0,ve=50,Ie=I=>I<.5?4*I*I*I:1-Math.pow(-2*I+2,3)/2,tt=I=>{if(x){let ee=x.done;x.done=()=>{ee&&ee(),I()}}else I()},Mt={room:1,window:1,tv:1,seat:1},gt={room:"click the <b>monitor</b> \xB7 pick things up \xB7 open things \xB7 find what's hidden",wall:"drag on the bricks to <b>spray</b> \xB7 hold still and it runs",park:"press <b>Skate</b> or click the park to drop in",seat:"drag to look around \xB7 click the <b>monitor</b> to use it \xB7 click anything to pick it up",window:"the street, three floors down \xB7 click the <b>glass</b> to go back",tv:"paste a link \xB7 the TV plays it",inspect:"drag to turn it \xB7 scroll to bring it closer",skate:""},St=()=>{i("hint").innerHTML=gt[te]||""},Te=!1,xt=0,Qe=!1,re={steer:0,push:0,jump:!1,flip:!1,grab:!1,manual:!1,dir:"none",spin:0,balance:0},we=new Set,be=!1,Fe=[],H={pos:new F,look:new F,h:0,init:!0},J=new F,D="park",$=!1,ge=null;addEventListener("keydown",I=>{if(!(I.target.matches&&I.target.matches("input,textarea"))){if(I.code==="Escape"){te==="site"?w():te==="skate"?_e():te==="inspect"?ue():Kt()?_n():(te==="wall"||te==="park"||te==="window"||te==="tv"||te==="seat")&&W("room");return}if((te==="room"||te==="seat")&&I.code==="Enter"&&$e(),te==="seat"){let ee={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08],KeyA:[.12,0],KeyD:[-.12,0],KeyW:[0,.08],KeyS:[0,-.08]}[I.code];ee&&(et.y=Math.max(-2.5,Math.min(2.5,et.y+ee[0])),et.p=Math.max(-1,Math.min(.75,et.p+ee[1])),I.preventDefault())}if(te==="skate"){if(I.repeat){["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(I.code)&&I.preventDefault();return}we.add(I.code),(I.code==="KeyJ"||I.code==="KeyF")&&(be=!0),I.code==="KeyR"&&Me.reset(),["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(I.code)&&I.preventDefault()}}}),addEventListener("gamepadconnected",()=>Ht("Controller connected. A ollie \xB7 X flip \xB7 B grab \xB7 Y manual \xB7 LB/RB spin \xB7 RT push")),addEventListener("keyup",I=>we.delete(I.code)),addEventListener("blur",()=>we.clear());let oe={on:!1,x:0,y:0,manual:!1,jump:!1,grab:!1,flip:!1,push:!1};{let I=i("stick"),ee=I.firstElementChild,He=_t=>{let Ct=I.getBoundingClientRect(),rn=Ct.left+Ct.width/2,Fn=Ct.top+Ct.height/2,pn=(_t.clientX-rn)/(Ct.width/2),ki=(_t.clientY-Fn)/(Ct.height/2),vs=Math.hypot(pn,ki);vs>1&&(pn/=vs,ki/=vs),oe.x=Math.abs(pn)<.12?0:pn,oe.y=ki,ee.style.transform=`translate(${pn*40}px,${ki*40}px)`};I.addEventListener("pointerdown",_t=>{oe.on=!0,I.setPointerCapture(_t.pointerId),He(_t)}),I.addEventListener("pointermove",_t=>{oe.on&&He(_t)});let Ke=()=>{oe.on=!1,oe.x=oe.y=0,ee.style.transform=""};I.addEventListener("pointerup",Ke),I.addEventListener("pointercancel",Ke);let lt=(_t,Ct)=>{let rn=i(_t);rn.addEventListener("pointerdown",Fn=>{oe[Ct]=!0,rn.setPointerCapture(Fn.pointerId)}),["pointerup","pointercancel"].forEach(Fn=>rn.addEventListener(Fn,()=>oe[Ct]=!1))},Dt;i("aOllie").addEventListener("pointerdown",_t=>Dt=[_t.clientX,_t.clientY]),i("aOllie").addEventListener("pointerup",_t=>{if(!Dt)return;let Ct=_t.clientX-Dt[0],rn=_t.clientY-Dt[1];Dt=null,Math.hypot(Ct,rn)>25&&(oe.flick=Math.abs(Ct)>Math.abs(rn)?Ct<0?"left":"right":rn<0?"up":"down")}),lt("aOllie","jump"),lt("aShove","grab"),lt("aMan","manual"),lt("aPush","push"),i("aFlip").addEventListener("pointerdown",()=>oe.flip=!0)}let E=new Er,B=new Re,k=i("tip"),xe=i("file"),ae=null,le=null,Ve=0,qe=!0,Ue=null,At=0,nt=new Float32Array(6*256),K=new $n,Je={chair:()=>te==="seat"?"stand up":"sit at the desk",monitor:()=>Te?"enter n0ise":"power on",lamp:()=>qe?"lamp off":"lamp on",poster:()=>"swap poster art",wall:()=>"spray the wall",park:()=>"skate park",item:I=>"pick up \xB7 "+(bt.info(I.item)||{}).name,drawer:()=>"open drawer",keyboard:()=>"lift keyboard",switch:()=>bt.ceilOn?"ceiling light off":"ceiling light on",uv:()=>"blacklight",blinds:()=>se?"lower blinds":"raise blinds",window:()=>te==="window"?"back to the room":"look outside",ghost:()=>"N0BODY",ball:()=>"throw",fairy:()=>"fairy lights",clamp:()=>"park lamp",tv:()=>"TV",radio:()=>"boombox",lava:()=>"lava lamp"},dt=()=>te==="room"||te==="park"||te==="wall"||te==="window"||te==="tv";s.addEventListener("pointermove",I=>{if(te==="seat"){if(Ae=q=0,et.drag){let He=3.2/innerWidth*(a.fov/60);if(et.y=Math.max(-2.5,Math.min(2.5,et.y-(I.clientX-et.drag[0])*He)),et.p=Math.max(-1,Math.min(.75,et.p+(I.clientY-et.drag[1])*He)),et.drag=[I.clientX,I.clientY],Math.hypot(I.clientX-le[0],I.clientY-le[1])>8){k.style.display="none";return}}}else Mt[te]&&(Ae=I.clientX/innerWidth*2-1,q=I.clientY/innerHeight*2-1);if(te==="inspect"&&it){bt.rotateBy(I.clientX-it[0],I.clientY-it[1]),it=[I.clientX,I.clientY];return}if(!dt()){k.style.display="none";return}if(I.pointerType==="touch"||Le.active){k.style.display="none",s.style.cursor=Le.active?"crosshair":"";return}ae=We(I),ae&&ae.action&&(Mt[te]||ae.action==="park"||ae.action==="wall")&&Je[ae.action]?(k.style.display="block",k.style.left=I.clientX+"px",k.style.top=I.clientY+"px",k.textContent=Je[ae.action](ae),s.style.cursor="pointer"):(k.style.display="none",s.style.cursor="")});let it=null;s.addEventListener("pointerdown",I=>{le=[I.clientX,I.clientY],te==="seat"&&(et.drag=[I.clientX,I.clientY],s.setPointerCapture(I.pointerId)),te==="inspect"&&(it=[I.clientX,I.clientY],s.setPointerCapture(I.pointerId))}),s.addEventListener("wheel",I=>{te==="inspect"&&(bt.zoom(I.deltaY*6e-4),I.preventDefault())},{passive:!1}),s.addEventListener("pointerup",I=>{if(it=null,et.drag=null,!le||Math.hypot(I.clientX-le[0],I.clientY-le[1])>8||Le.active||te==="inspect")return;let ee=We(I);if(!ee)return;if(te==="window"){(ee.action==="window"||ee.action==="blinds")&&W("room");return}if(!Mt[te]){ee.action==="park"&&(te==="park"?De():W("park"));return}let He=ee.action;He==="monitor"?te==="room"||te==="seat"?$e():W("room"):He==="chair"?te==="seat"?W("room"):(et.y=-.1,et.p=-.2,W("seat",1.1)):He==="lamp"?(qe=!qe,U.switch(),g.spot.intensity=qe?9:0,g.warm.intensity=qe?.6:0,g.bulbMat.color.set(qe?16769704:3354664),qe&&g.bulbMat.color.multiplyScalar(3),bt.checkUV()):He==="poster"?(Ve=ee.idx,xe.value="",xe.click()):He==="park"?W("park"):He==="wall"?W("wall"):He==="item"?Z(ee.item):He==="drawer"?Ht(bt.toggleDrawer()?"Something's in here.":""):He==="keyboard"?bt.toggleKeyboard():He==="switch"?bt.toggleCeil():He==="uv"?bt.toggleUV():He==="blinds"?ze(!se):He==="window"?W("window"):He==="tv"?W("tv"):He==="radio"?an("radioPanel"):He==="lava"?bt.lavaClick():He==="ghost"?he.poke():He==="ball"?bt.throwBall():He==="fairy"?bt.toggleFairy():He==="clamp"&&bt.toggleClamp()}),xe.addEventListener("change",()=>{let I=xe.files[0];if(!I)return;let ee=new FileReader;ee.onload=()=>Y(Ve,ee.result,!0),ee.readAsDataURL(I)});let Rt=i("toast"),Jt=0,bt=s0({scene:o,camera:a,dom:s,W:g,sfx:U,toast:Ht,onUse(I,ee){I==="spray"?(Le.sel(ee),Ht("Colour loaded. Go paint."),ue(()=>W("wall"))):I==="skate"?ue(()=>De()):I==="tape"?(ue(),st({id:"tape",name:"noise floor mix",sub:"the tape from the drawer",gen:"tape"})):I==="record"?(ue(),st({id:"rec"+ee.v,name:ee.name,sub:"vinyl",gen:"lofi",v:ee.v}),ee.v===5&&bt.secret("bside"),he&&he.say(ee.v===5?"\u2026you played it.":"Good one.")):I==="radio"?ue(()=>an("radioPanel")):I==="read"?(ue(),Oe(ee)):I==="snap"&&ue(()=>setTimeout(()=>{G=!0,U.click();let He=document.createElement("div");He.style.cssText="position:fixed;inset:0;background:#fff;z-index:40;pointer-events:none;transition:opacity .6s",document.body.appendChild(He),requestAnimationFrame(()=>requestAnimationFrame(()=>{He.style.opacity=0,setTimeout(()=>He.remove(),700)})),Ht("Snapped. It's in the frame on the desk.")},450))}}),G=!1;he=u0({scene:o,camera:a,interactive:g.interactive,toast:Ht,onCaught:()=>bt.secret("ghost")});let ne=null,de=0;i("rdPrev").onclick=()=>{de>0&&(de--,Xe(),U.click())},i("rdNext").onclick=()=>{de<ne.pages.length-1?(de++,Xe(),U.click()):i("reader").classList.remove("on")},i("rdX").onclick=()=>i("reader").classList.remove("on");let vt=()=>{i("secrets").textContent=`secrets ${bt.found()}/${bt.total}`};vt();let jt=bt.secret;bt.secret=I=>{jt(I),vt()};let vn=null,L="room";bt.onDrop=()=>{ke(L),St();let I=vn;vn=null,I&&I()},i("insUse").onclick=()=>{let I=i("inspect")._info;I&&I.use&&I.use.fn()},i("insDrop").onclick=()=>ue();{let I=new me(new Tt(.44,.24,.18),new Gt({visible:!1}));I.position.set(2.8,1.42,-.9),I.rotation.y=-.6,I.userData.action="radio",o.add(I),g.interactive.push(I)}g.blobs[0].parent.traverse(I=>I.userData.action="lava"),g.interactive.push(g.blobs[0].parent);let se=!1,ie=0,je=c0(o,{interactive:g.interactive});i("tvUrl").value=je.last||"",i("tvPanel").addEventListener("submit",I=>{I.preventDefault();let ee=je.play(i("tvUrl").value);i("tvErr").textContent=ee?"":"That link doesn't look like a video. Paste a YouTube, Vimeo or Twitch link, or a direct .mp4.",ee&&(U.click(),te!=="tv"&&W("tv"))}),i("tvOff").onclick=()=>{je.off(),U.click()},i("tvBack").onclick=()=>W("room");let Ye=i("radioPanel");Ye.querySelector(".st").innerHTML=uf.map(I=>`<button type="button" data-id="${I.id}"><b>${I.name}</b><small>${I.sub}</small></button>`).join(""),V.onState=(I,ee)=>{Ye.querySelectorAll(".st button").forEach(He=>He.classList.toggle("on",!!I&&He.dataset.id===I.id)),i("rNow").textContent=I?`${ee==="error"?"can't reach ":ee==="buffering"?"tuning ":"on air \xB7 "}${I.name}`:"off",pt.intensity=I?.25:0},Ye.querySelector(".st").addEventListener("click",I=>{let ee=I.target.closest("button");if(!ee)return;let He=uf.find(Ke=>Ke.id===ee.dataset.id);if(V.current&&V.current.id===He.id){V.stop();return}st(He)}),i("rForm").addEventListener("submit",I=>{I.preventDefault();let ee=i("rUrl").value.trim();if(!/^https?:\/\//.test(ee)){i("rNow").textContent="Paste a full link that starts with https://";return}st({id:"url",name:ee.replace(/^https?:\/\//,"").slice(0,40),sub:"your link",url:ee})}),i("rOff").onclick=()=>V.stop(),i("rVol").oninput=I=>V.setVol(I.target.value/100);let pt=new wn(8060864,0,1.2,2);pt.position.set(2.62,1.45,-.78),o.add(pt);let Pt="";addEventListener("keydown",I=>{I.target.matches&&I.target.matches("input,textarea")||(Pt=(Pt+I.key).slice(-5).toLowerCase(),(Pt==="n0ise"||Pt==="noise")&&(Pt="",mt()))});let kt=0;i("dock").addEventListener("click",I=>{let ee=I.target.closest("button");if(!ee)return;U.click();let He=ee.dataset.v;if(te==="inspect"&&ue(),He){W(te===He?"room":He);return}if(ee.id==="bRadio"){an("radioPanel");return}if(ee.id==="bRoom"&&W("room"),ee.id==="bSpray"&&(te!=="wall"&&W("wall"),Le.active=!0,an("sprayPanel"),i("sprayPanel").classList.contains("on")||(Le.active=!1)),ee.id==="bFree"){if(te==="skate")return;Mt[te]||W("room",.6),tt(()=>De("free"));return}ee.id==="bPlay"&&De(),ee.id==="bTime"&&an("time")}),i("sprayPanel").addEventListener("click",I=>{I.target.id==="spOk"&&(Le.active=!1,_n())});let ln=I=>{_=I,V.setMuted(I),y&&(y.gain.value=_?0:.6),i("mute").textContent=_?"sound off":"sound on"};i("mute").onclick=()=>ln(!_),i("reset").onclick=ye,i("skx").onclick=_e,i("parkGo").onclick=()=>{U.click(),De()},i("crtTop").onclick=()=>{Ce.setCRT(!Ce.crtOn),i("crtTop").textContent=Ce.crtOn?"CRT on":"CRT off"},i("crtTop").textContent=Ce.crtOn?"CRT on":"CRT off";let In=n.has("hour")?+n.get("hour"):null,ht=i("hourS"),ti=i("hourLive"),sn=i("hourL"),Ji=I=>String(Math.floor(I)).padStart(2,"0")+":"+String(Math.floor(I%1*60)).padStart(2,"0"),ys=!0,bi=0,Oi=null;ht.oninput=()=>{In=+ht.value,zn(In)},ti.onclick=()=>{In=null,zn(Bo())},zn(In??Bo());let Gn=0,yi=i("bar").firstElementChild,Rn=i("brandsub"),Vn=!1,Ei=()=>{Vn||(Vn=!0,g.props.start((I,ee)=>{I===ee&&(ys=!0),yi.style.width=Math.round(I/ee*100)+"%",Rn.textContent=I<ee?`dressing the room ${I}/${ee}`:g.props.failed?`room ready \xB7 ${g.props.failed} props offline, stand-ins used`:"room ready"}))},Go=i("splash");i("load").textContent="room ready",i("splash").classList.add("ready");let Wh=i("sRemember");Wh.checked=!!Vh;let Xh=0,qh=[],yf=I=>{t=I;try{localStorage.setItem("n0ise-quality",I)}catch{}u.enabled=I==="high",r.setPixelRatio(Math.min(devicePixelRatio,I==="high"?2:1)),Tf(),document.querySelectorAll("#sQual button").forEach(ee=>ee.setAttribute("aria-pressed",ee.dataset.q===I))};yf(t),i("sQual").addEventListener("click",I=>{let ee=I.target.closest("button");ee&&yf(ee.dataset.q)}),i("sSound").onclick=()=>{ln(!_),i("sSound").setAttribute("aria-pressed",!_),i("sSound").textContent=_?"Sound off":"Sound on"},window.__n0boot&&window.__n0boot.muted&&(ln(!0),i("sSound").setAttribute("aria-pressed","false"),i("sSound").textContent="Sound off"),(()=>{let I=Bo();i("sTime").textContent=`${Ji(I)} \xB7 ${I>=20||I<6?"night":I<8?"dawn":I<17?"day":"dusk"} outside`})(),i("sEnter").onclick=vf,i("sApps").onclick=()=>{try{Wh.checked?localStorage.setItem("n0ise-entry","apps"):localStorage.removeItem("n0ise-entry")}catch{}location.href="desktop.html"},(n.has("skip")||Vh==="room"&&n.has("room")||window.__n0boot&&window.__n0boot.enter)&&vf();{let I=navigator.connection||{};I.saveData||/^(slow-2g|2g|3g)$/.test(I.effectiveType||"")||(window.requestIdleCallback||setTimeout)(()=>setTimeout(Ei,2500),{timeout:8e3})}let _f=performance.now(),Mf=0,Sf={getDelta(){let I=performance.now(),ee=(I-_f)/1e3;return _f=I,Mf+=Math.min(ee,.05),ee},get elapsedTime(){return Mf}},bf=0,Ef=0,gl=new F;i("crt").addEventListener("transitionend",()=>{});let Bi=null,Yh=!1,L0=0,Ws=null,cr=null,Kh={renderer:r,pr:1.5,frameId:0};Zh(),addEventListener("resize",Tf),window.N0ISE_ROOM={monitorXY:()=>(a.updateMatrixWorld(!0),Pe.copy(pe).project(a),[(Pe.x+1)/2*innerWidth,(1-Pe.y)/2*innerHeight]),ex:bt,tv:je,room:V,inspect:Z,putDown:ue,setBlinds:ze,setPoster:(I,ee)=>Y(I,ee,!0),resetPosters:ye,setHour:I=>{In=I,zn(I)},state:()=>te,scene:o,camera:a,skate:Me,spray:Le,screenUI:Ce,goView:W,enterMonitor:$e,enterSkate:De,props:g.props};{let He=function(){Bi&&(Bi.stop(),Bi=null),I&&I.setAttribute("aria-pressed","false")},I=i("sGpu");async function ee(){if(!(Bi||Yh)){Yh=!0;try{if(await Id(!0),Lt.gpu!=="ready")throw new Error(Lt.gpuError||"WebGPU module not ready");let{RsRender:Ke}=await Promise.resolve().then(()=>(C0(),R0));Kh.pr=r.getPixelRatio(),Bi=await Ke.start(Kh,{gpuState:"ready",mod:Lt.gpuMod,gpuError:Lt.gpuError}),I&&I.setAttribute("aria-pressed","true")}catch(Ke){Lt.gpuError=String(Ke&&Ke.message||Ke),Bi=null,I&&I.setAttribute("aria-pressed","false");try{localStorage.removeItem("n0ise-gpu")}catch{}Ht("Rust GPU renderer unavailable here, staying on WebGL")}Yh=!1}}I&&(I.onclick=()=>{let Ke=!Bi;try{Ke?localStorage.setItem("n0ise-gpu","1"):localStorage.removeItem("n0ise-gpu")}catch{}Ke?ee():He()}),(window.requestIdleCallback||setTimeout)(async()=>{if(await Id(!1),Lt.state==="ready"){Ue=Ch(1,1,[0,0,0],[1,1,1],0,1),bt.useRust();let Ke=qm(g.blobs.map(lt=>lt.userData.ph),g.blobs.map(lt=>lt.userData.sp));Ke&&(Ke.set_targets(se,bt.drawerOpen,bt.kbUp),Ke.step(0,0),Ws=Ke,bt.setRustAnim(()=>{let lt=Ir(Ke.out_ptr(),3);return[lt[1],lt[2]]}))}Cd(Pd()?4e4:8e3).then(Ke=>{if(!Ke){Lt.gpu="unavailable";return}I&&(I.hidden=!1),Pd()&&ee()})},{timeout:3e3}),window.N0ISE_ROOM.pickCheck=(Ke,lt)=>{let Dt={clientX:Ke,clientY:lt},_t=We(Dt),Ct=Ue;Ue=null;let rn=We(Dt);return Ue=Ct,[_t&&_t.action||null,rn&&rn.action||null]},window.N0ISE_ROOM.rust=()=>({engine:Lt.state,engineMs:Math.round(Lt.ms),ambient:!!Ue,anim:!!Ws,gpu:Lt.gpu,gpuRender:!!(Bi&&Bi.f),gpuError:Lt.gpuError,error:Lt.error})}}
