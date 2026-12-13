var L0=Object.defineProperty;var Xh=(i,e)=>()=>(i&&(e=i(i=0)),e);var D0=(i,e)=>{for(var t in e)L0(i,t,{get:e[t],enumerable:!0})};function N0(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function U0(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function so(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function $p(){let i=so("canvas");return i.style.display="block",i}function ra(...i){let e="THREE."+i.shift();ro?ro("log",e,...i):console.log(e,...i)}function Zp(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function yt(...i){i=Zp(i);let e="THREE."+i.shift();if(ro)ro("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function wt(...i){i=Zp(i);let e="THREE."+i.shift();if(ro)ro("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function dr(...i){let e=i.join(" ");e in Ef||(Ef[e]=!0,yt(...i))}function Jp(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}function Ki(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(si[i&255]+si[i>>8&255]+si[i>>16&255]+si[i>>24&255]+"-"+si[e&255]+si[e>>8&255]+"-"+si[e>>16&15|64]+si[e>>24&255]+"-"+si[t&63|128]+si[t>>8&255]+"-"+si[t>>16&255]+si[t>>24&255]+si[n&255]+si[n>>8&255]+si[n>>16&255]+si[n>>24&255]).toLowerCase()}function Ht(i,e,t){return Math.max(e,Math.min(t,i))}function ed(i,e){return(i%e+e)%e}function F0(i,e,t,n,s){return n+(i-e)*(s-n)/(t-e)}function O0(i,e,t){return i!==e?(t-i)/(e-i):0}function ta(i,e,t){return(1-t)*i+t*e}function B0(i,e,t,n){return ta(i,e,1-Math.exp(-t*n))}function k0(i,e=1){return e-Math.abs(ed(i,e*2)-e)}function z0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*(3-2*i))}function H0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*i*(i*(i*6-15)+10))}function G0(i,e){return i+Math.floor(Math.random()*(e-i+1))}function V0(i,e){return i+Math.random()*(e-i)}function W0(i){return i*(.5-Math.random())}function X0(i){i!==void 0&&(Tf=i);let e=Tf+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function q0(i){return i*ea}function Y0(i){return i*mr}function K0(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function $0(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function td(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function Z0(i,e,t,n,s){let r=Math.cos,o=Math.sin,a=r(t/2),l=o(t/2),c=r((e+n)/2),h=o((e+n)/2),u=r((e-n)/2),d=o((e-n)/2),f=r((n-e)/2),g=o((n-e)/2);switch(s){case"XYX":i.set(a*h,l*u,l*d,a*c);break;case"YZY":i.set(l*d,a*h,l*u,a*c);break;case"ZXZ":i.set(l*u,l*d,a*h,a*c);break;case"XZX":i.set(a*h,l*g,l*f,a*c);break;case"YXY":i.set(l*f,a*h,l*g,a*c);break;case"ZYZ":i.set(l*g,l*f,a*h,a*c);break;default:yt("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function hh(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function nd(i,e){if(e.constructor===Float32Array)return i;let t=hh(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function id(i,e){if(e.constructor===Float32Array)return i;let t=hh(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}function J0(){let i={enabled:!0,workingColorSpace:ui,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===sn&&(s.r=bs(s.r),s.g=bs(s.g),s.b=bs(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===sn&&(s.r=eo(s.r),s.g=eo(s.g),s.b=eo(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===Os?sa:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[ui]:{primaries:e,whitePoint:n,transfer:sa,toXYZ:Af,fromXYZ:Rf,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:on},outputColorSpaceConfig:{drawingBufferColorSpace:on}},[on]:{primaries:e,whitePoint:n,transfer:sn,toXYZ:Af,fromXYZ:Rf,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:on}}}),i}function bs(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function eo(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}function Kh(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Ql.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(yt("Texture: Unable to serialize Texture."),{})}function Jh(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}function ru(i,e,t,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){cr.fromArray(i,r);let a=s.x*Math.abs(cr.x)+s.y*Math.abs(cr.y)+s.z*Math.abs(cr.z),l=e.dot(cr),c=t.dot(cr),h=n.dot(cr);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}function Of(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=Ki()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}function bl(i,e,t,n,s,r){$r.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?(qo.x=r*$r.x-s*$r.y,qo.y=s*$r.x+r*$r.y):qo.copy($r),i.copy(e),i.x+=qo.x,i.y+=qo.y,i.applyMatrix4(em)}function fg(i,e,t,n,s,r,o,a){let l;if(e.side===Ln?l=n.intersectTriangle(o,r,s,!0,a):l=n.intersectTriangle(s,r,o,e.side===os,a),l===null)return null;Il.copy(a),Il.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(Il);return c<t.near||c>t.far?null:{distance:c,point:Il.clone(),object:i}}function Ll(i,e,t,n,s,r,o,a,l,c){i.getVertexPosition(a,Al),i.getVertexPosition(l,Rl),i.getVertexPosition(c,Cl);let h=fg(i,e,t,n,Al,Rl,Cl,Gf);if(h){let u=new O;Ss.getBarycoord(Gf,Al,Rl,Cl,u),s&&(h.uv=Ss.getInterpolatedAttribute(s,a,l,c,u,new Ae)),r&&(h.uv1=Ss.getInterpolatedAttribute(r,a,l,c,u,new Ae)),o&&(h.normal=Ss.getInterpolatedAttribute(o,a,l,c,u,new O),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let d={a,b:l,c,normal:new O,materialIndex:0};Ss.getNormal(Al,Rl,Cl,d.normal),h.face=d,h.barycoord=u}return h}function Ol(i,e,t,n,s,r,o){let a=i.geometry.attributes.position;if(ic.fromBufferAttribute(a,s),sc.fromBufferAttribute(a,r),t.distanceSqToSegment(ic,sc,pu,jf)>n)return;pu.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(pu);if(!(c<e.near||c>e.far))return{distance:c,point:jf.clone().applyMatrix4(i.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:i}}function np(i,e,t,n,s,r,o){let a=Tu.distanceSqToPoint(i);if(a<t){let l=new O;Tu.closestPointToPoint(i,l),l.applyMatrix4(n);let c=s.ray.origin.distanceTo(l);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:o})}}function sd(){let i=0,e=0,t=0,n=0;function s(r,o,a,l){i=r,e=a,t=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){s(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,u){let d=(o-r)/c-(a-r)/(c+h)+(a-o)/h,f=(a-o)/h-(l-o)/(h+u)+(l-a)/u;d*=h,f*=h,s(o,a,d,f)},calc:function(r){let o=r*r,a=o*r;return i+e*r+t*o+n*a}}}function rp(i,e,t,n,s){let r=(n-e)*.5,o=(s-t)*.5,a=i*i,l=i*a;return(2*t-2*n+r+o)*l+(-3*t+3*n-2*r-o)*a+r*i+t}function vg(i,e){let t=1-i;return t*t*e}function yg(i,e){return 2*(1-i)*i*e}function _g(i,e){return i*i*e}function na(i,e,t,n){return vg(i,e)+yg(i,t)+_g(i,n)}function Mg(i,e){let t=1-i;return t*t*t*e}function Sg(i,e){let t=1-i;return 3*t*t*i*e}function bg(i,e){return 3*(1-i)*i*i*e}function Eg(i,e){return i*i*i*e}function ia(i,e,t,n,s){return Mg(i,e)+Sg(i,t)+bg(i,n)+Eg(i,s)}function Tg(i,e,t=2){let n=e&&e.length,s=n?e[0]*t:i.length,r=tm(i,0,s,t,!0),o=[];if(!r||r.next===r.prev)return o;let a,l,c;if(n&&(r=Pg(i,e,r,t)),i.length>80*t){a=i[0],l=i[1];let h=a,u=l;for(let d=t;d<s;d+=t){let f=i[d],g=i[d+1];f<a&&(a=f),g<l&&(l=g),f>h&&(h=f),g>u&&(u=g)}c=Math.max(h-a,u-l),c=c!==0?32767/c:0}return Ea(r,o,t,a,l,c,0),o}function tm(i,e,t,n,s){let r;if(s===Hg(i,e,t,n)>0)for(let o=e;o<t;o+=n)r=op(o/n|0,i[o],i[o+1],r);else for(let o=t-n;o>=e;o-=n)r=op(o/n|0,i[o],i[o+1],r);return r&&fo(r,r.next)&&(wa(r),r=r.next),r}function vr(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(fo(t,t.next)||On(t.prev,t,t.next)===0)){if(wa(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function Ea(i,e,t,n,s,r,o){if(!i)return;!o&&r&&Ug(i,n,s,r);let a=i;for(;i.prev!==i.next;){let l=i.prev,c=i.next;if(r?Ag(i,n,s,r):wg(i)){e.push(l.i,i.i,c.i),wa(i),i=c.next,a=c.next;continue}if(i=c,i===a){o?o===1?(i=Rg(vr(i),e),Ea(i,e,t,n,s,r,2)):o===2&&Cg(i,e,t,n,s,r):Ea(vr(i),e,t,n,s,r,1);break}}}function wg(i){let e=i.prev,t=i,n=i.next;if(On(e,t,n)>=0)return!1;let s=e.x,r=t.x,o=n.x,a=e.y,l=t.y,c=n.y,h=Math.min(s,r,o),u=Math.min(a,l,c),d=Math.max(s,r,o),f=Math.max(a,l,c),g=n.next;for(;g!==e;){if(g.x>=h&&g.x<=d&&g.y>=u&&g.y<=f&&jo(s,a,r,l,o,c,g.x,g.y)&&On(g.prev,g,g.next)>=0)return!1;g=g.next}return!0}function Ag(i,e,t,n){let s=i.prev,r=i,o=i.next;if(On(s,r,o)>=0)return!1;let a=s.x,l=r.x,c=o.x,h=s.y,u=r.y,d=o.y,f=Math.min(a,l,c),g=Math.min(h,u,d),M=Math.max(a,l,c),m=Math.max(h,u,d),p=wu(f,g,e,t,n),y=wu(M,m,e,t,n),_=i.prevZ,S=i.nextZ;for(;_&&_.z>=p&&S&&S.z<=y;){if(_.x>=f&&_.x<=M&&_.y>=g&&_.y<=m&&_!==s&&_!==o&&jo(a,h,l,u,c,d,_.x,_.y)&&On(_.prev,_,_.next)>=0||(_=_.prevZ,S.x>=f&&S.x<=M&&S.y>=g&&S.y<=m&&S!==s&&S!==o&&jo(a,h,l,u,c,d,S.x,S.y)&&On(S.prev,S,S.next)>=0))return!1;S=S.nextZ}for(;_&&_.z>=p;){if(_.x>=f&&_.x<=M&&_.y>=g&&_.y<=m&&_!==s&&_!==o&&jo(a,h,l,u,c,d,_.x,_.y)&&On(_.prev,_,_.next)>=0)return!1;_=_.prevZ}for(;S&&S.z<=y;){if(S.x>=f&&S.x<=M&&S.y>=g&&S.y<=m&&S!==s&&S!==o&&jo(a,h,l,u,c,d,S.x,S.y)&&On(S.prev,S,S.next)>=0)return!1;S=S.nextZ}return!0}function Rg(i,e){let t=i;do{let n=t.prev,s=t.next.next;!fo(n,s)&&im(n,t,t.next,s)&&Ta(n,s)&&Ta(s,n)&&(e.push(n.i,t.i,s.i),wa(t),wa(t.next),t=i=s),t=t.next}while(t!==i);return vr(t)}function Cg(i,e,t,n,s,r){let o=i;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&Bg(o,a)){let l=sm(o,a);o=vr(o,o.next),l=vr(l,l.next),Ea(o,e,t,n,s,r,0),Ea(l,e,t,n,s,r,0);return}a=a.next}o=o.next}while(o!==i)}function Pg(i,e,t,n){let s=[];for(let r=0,o=e.length;r<o;r++){let a=e[r]*n,l=r<o-1?e[r+1]*n:i.length,c=tm(i,a,l,n,!1);c===c.next&&(c.steiner=!0),s.push(Og(c))}s.sort(Ig);for(let r=0;r<s.length;r++)t=Lg(s[r],t);return t}function Ig(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(e.next.y-e.y)/(e.next.x-e.x);t=n-s}return t}function Lg(i,e){let t=Dg(i,e);if(!t)return e;let n=sm(t,i);return vr(n,n.next),vr(t,t.next)}function Dg(i,e){let t=e,n=i.x,s=i.y,r=-1/0,o;if(fo(i,t))return t;do{if(fo(i,t.next))return t.next;if(s<=t.y&&s>=t.next.y&&t.next.y!==t.y){let u=t.x+(s-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(u<=n&&u>r&&(r=u,o=t.x<t.next.x?t:t.next,u===n))return o}t=t.next}while(t!==e);if(!o)return null;let a=o,l=o.x,c=o.y,h=1/0;t=o;do{if(n>=t.x&&t.x>=l&&n!==t.x&&nm(s<c?n:r,s,l,c,s<c?r:n,s,t.x,t.y)){let u=Math.abs(s-t.y)/(n-t.x);Ta(t,i)&&(u<h||u===h&&(t.x>o.x||t.x===o.x&&Ng(o,t)))&&(o=t,h=u)}t=t.next}while(t!==a);return o}function Ng(i,e){return On(i.prev,i,e.prev)<0&&On(e.next,i,i.next)<0}function Ug(i,e,t,n){let s=i;do s.z===0&&(s.z=wu(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,Fg(s)}function Fg(i){let e,t=1;do{let n=i,s;i=null;let r=null;for(e=0;n;){e++;let o=n,a=0;for(let c=0;c<t&&(a++,o=o.nextZ,!!o);c++);let l=t;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||n.z<=o.z)?(s=n,n=n.nextZ,a--):(s=o,o=o.nextZ,l--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=o}r.nextZ=null,t*=2}while(e>1);return i}function wu(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function Og(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function nm(i,e,t,n,s,r,o,a){return(s-o)*(e-a)>=(i-o)*(r-a)&&(i-o)*(n-a)>=(t-o)*(e-a)&&(t-o)*(r-a)>=(s-o)*(n-a)}function jo(i,e,t,n,s,r,o,a){return!(i===o&&e===a)&&nm(i,e,t,n,s,r,o,a)}function Bg(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!kg(i,e)&&(Ta(i,e)&&Ta(e,i)&&zg(i,e)&&(On(i.prev,i,e.prev)||On(i,e.prev,e))||fo(i,e)&&On(i.prev,i,i.next)>0&&On(e.prev,e,e.next)>0)}function On(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function fo(i,e){return i.x===e.x&&i.y===e.y}function im(i,e,t,n){let s=Hl(On(i,e,t)),r=Hl(On(i,e,n)),o=Hl(On(t,n,i)),a=Hl(On(t,n,e));return!!(s!==r&&o!==a||s===0&&zl(i,t,e)||r===0&&zl(i,n,e)||o===0&&zl(t,i,n)||a===0&&zl(t,e,n))}function zl(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function Hl(i){return i>0?1:i<0?-1:0}function kg(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&im(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function Ta(i,e){return On(i.prev,i,i.next)<0?On(i,e,i.next)>=0&&On(i,i.prev,e)>=0:On(i,e,i.prev)<0||On(i,i.next,e)<0}function zg(i,e){let t=i,n=!1,s=(i.x+e.x)/2,r=(i.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function sm(i,e){let t=Au(i.i,i.x,i.y),n=Au(e.i,e.x,e.y),s=i.next,r=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function op(i,e,t,n){let s=Au(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function wa(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function Au(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Hg(i,e,t,n){let s=0;for(let r=e,o=t-n;r<t;r+=n)s+=(i[o]-i[r])*(i[r+1]+i[o+1]),o=r;return s}function ap(i){let e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function lp(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}function Vg(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];t.shapes.push(r.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}function Wg(i,e){if(e.shapes=[],Array.isArray(i))for(let t=0,n=i.length;t<n;t++){let s=i[t];e.shapes.push(s.uuid)}else e.shapes.push(i.uuid);return e}function Rr(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(cp(s))s.isRenderTargetTexture?(yt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(cp(s[0])){let r=[];for(let o=0,a=s.length;o<a;o++)r[o]=s[o].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function ai(i){let e={};for(let t=0;t<i.length;t++){let n=Rr(i[t]);for(let s in n)e[s]=n[s]}return e}function cp(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function Xg(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function rd(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:Bt.workingColorSpace}function $s(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function Qo(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}function Kg(i){function e(s,r){return i[s]-i[r]}let t=i.length,n=new Array(t);for(let s=0;s!==t;++s)n[s]=s;return n.sort(e),n}function hp(i,e,t){let n=i.length,s=new i.constructor(n);for(let r=0,o=0;o!==n;++r){let a=t[r]*e;for(let l=0;l!==e;++l)s[o++]=i[a+l]}return s}function $g(i,e,t,n){let s=1,r=i[0];for(;r!==void 0&&r[n]===void 0;)r=i[s++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(e.push(r.time),t.push(...o)),r=i[s++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(e.push(r.time),o.toArray(t,t.length)),r=i[s++];while(r!==void 0);else do o=r[n],o!==void 0&&(e.push(r.time),t.push(o)),r=i[s++];while(r!==void 0)}function rm(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function Zg(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function Jg(i,e,t,n,s){let r=(i-e)/(s-e);for(let o=0;o<8;o++){let a=rm(r,e,t,n,s)-i;if(Math.abs(a)<1e-10)break;let l=Zg(r,e,t,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}function up(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function dp(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}function jg(i){switch(i.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return Ps;case"vector":case"vector2":case"vector3":case"vector4":return er;case"color":return Ca;case"quaternion":return Is;case"bool":case"boolean":return Cs;case"string":return Ls}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+i)}function Qg(i){if(i.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");let e=jg(i.type);if(i.times===void 0){let n=[],s=[];$g(i.keys,n,s,"value"),i.times=n,i.values=s}let t;return e.parse!==void 0?t=e.parse(i):t=new e(i.name,i.times,i.values,i.interpolation),Qo(i.settings)&&(t.settings={inTangents:$s(i.settings.inTangents,Float32Array),outTangents:$s(i.settings.outTangents,Float32Array)}),t}function fp(i){try{let e=i.slice(i.indexOf(":")+1);return new URL(e).protocol==="blob:"}catch{return!1}}function ex(){this._document.hidden===!1&&this.reset()}function yp(i,e){return i.distance-e.distance}function Nu(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){let r=i.children;for(let o=0,a=r.length;o<a;o++)Nu(r[o],e,t,!0)}}function ld(i,e,t,n){let s=cx(n);switch(t){case qu:return i*e;case Pc:return i*e/s.components*s.byteLength;case Ic:return i*e/s.components*s.byteLength;case ir:return i*e*2/s.components*s.byteLength;case Lc:return i*e*2/s.components*s.byteLength;case Yu:return i*e*3/s.components*s.byteLength;case xi:return i*e*4/s.components*s.byteLength;case Dc:return i*e*4/s.components*s.byteLength;case Xa:case qa:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Ya:case Ka:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Uc:case Oc:return Math.max(i,16)*Math.max(e,8)/4;case Nc:case Fc:return Math.max(i,8)*Math.max(e,8)/2;case Bc:case kc:case Hc:case Gc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case zc:case $a:case Vc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Wc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Xc:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case qc:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case Yc:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case Kc:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case $c:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case Zc:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case Jc:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case jc:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case Qc:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case eh:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case th:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case nh:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case ih:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case sh:case rh:case oh:return Math.ceil(i/4)*Math.ceil(e/4)*16;case ah:case lh:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Za:case ch:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function cx(i){switch(i){case oi:case Gu:return{byteLength:1,components:1};case bo:case Vu:case kn:return{byteLength:2,components:1};case Rc:case Cc:return{byteLength:2,components:4};case qi:case Ac:case bi:return{byteLength:4,components:1};case Wu:case Xu:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}var Mc,_p,Fu,Mp,br,Sp,yo,os,Ln,bn,ti,_o,Gn,Ou,Bu,Sc,Ii,bp,Ep,Tp,wp,Er,Ap,Rp,Cp,ku,zu,Oa,Pp,Ba,Ip,Lp,Dp,Np,Up,Fp,ql,Yl,Kl,to,$l,Zl,Jl,jl,bc,Op,Bp,as,ka,za,Ha,Tr,Ga,Va,Wa,_u,kp,Hu,wr,Mo,Ec,Tc,Yn,Ai,no,Pn,wc,Ar,Hn,So,Li,oi,Gu,Vu,bo,Ac,qi,bi,kn,Rc,Cc,Fs,Wu,Xu,qu,Yu,xi,Es,Yi,Pc,Ic,ir,Lc,Dc,Xa,qa,Ya,Ka,Nc,Uc,Fc,Oc,Bc,kc,zc,Hc,Gc,$a,Vc,Wc,Xc,qc,Yc,Kc,$c,Zc,Jc,jc,Qc,eh,th,nh,ih,sh,rh,oh,ah,lh,Za,ch,fr,pr,Wl,Mu,Su,bu,Eu,zp,Ku,Ja,Eo,Hp,To,Gp,Os,on,ui,sa,sn,Xl,Vp,Wp,Xp,qp,$u,Yp,Kp,Zu,Ju,ju,Qu,Ri,io,Ef,ro,jp,es,si,Tf,ea,mr,uh,Ae,_n,O,qh,wf,Lt,Yh,Af,Rf,Bt,Fr,Ql,j0,oo,Q0,$h,Kn,ln,ec,In,oa,tc,ct,Or,Bi,eg,tg,Ws,pl,yi,Cf,Pf,pi,ao,ng,If,Br,gs,ml,Ho,ig,sg,Lf,Df,Nf,Uf,rg,kr,Zh,cn,ft,og,lo,Qp,Xs,gl,Ze,ri,aa,Ts,ki,xs,jh,vs,zr,Hr,Ff,Qh,eu,tu,nu,iu,su,Ss,$n,ys,zi,xl,Gr,Vr,Wr,qs,Ys,lr,Go,vl,yl,cr,Wn,_l,ag,Cn,la,ca,Nt,lg,Vo,ou,mi,cg,wi,au,Xr,_i,Wo,ei,Qt,gr,hi,Zs,lu,hg,ug,Hi,dg,ni,Gi,qr,Xo,Yr,Kr,$r,qo,em,Ml,Yo,Sl,Bf,cu,kf,ts,_s,hu,El,Tl,Js,$t,zf,hr,wl,Hf,Al,Rl,Cl,uu,Pl,Gf,Il,ve,Ko,Vf,Wf,pg,Xf,Dl,du,qf,fu,ha,co,ns,Yf,mg,ua,ws,Zr,Kf,Nl,$f,gg,$o,Zo,Ci,ur,xg,Ul,js,Zf,nc,ho,ic,sc,Jf,Jo,Fl,pu,jf,xr,Qf,ep,da,fa,Pi,tp,Tu,Bl,kl,Vi,pa,Mi,Wi,ma,ga,_t,xa,is,Ot,As,rc,Si,uo,oc,ip,sp,mu,gu,xu,Qs,va,ac,ya,lc,_a,Ma,Sa,cc,hc,ba,Xi,Ru,ji,yr,Gg,_r,Zt,po,Mn,Rs,Mr,ii,qg,Yg,un,mo,gn,tn,Aa,Ra,uc,dc,ss,fc,pc,mc,gc,gi,Cs,Ca,Ps,xc,Is,Ls,er,Pa,Qi,vc,om,rs,Ms,Cu,go,Jr,yc,Ia,tr,La,vu,pp,mp,xo,Gl,Vl,Ji,Da,Ks,gp,xp,qn,Pu,Ds,Iu,Sn,Ns,Lu,nr,Na,Us,yu,Ua,jr,Qr,vo,_c,Fa,od,tx,ad,nx,ix,sx,rx,ox,ax,lx,Du,mn,N1,vp,Sr,Uu,cd=Xh(()=>{Mc="187",_p=0,Fu=1,Mp=2,br=1,Sp=2,yo=3,os=0,Ln=1,bn=2,ti=0,_o=1,Gn=2,Ou=3,Bu=4,Sc=5,Ii=100,bp=101,Ep=102,Tp=103,wp=104,Er=200,Ap=201,Rp=202,Cp=203,ku=204,zu=205,Oa=206,Pp=207,Ba=208,Ip=209,Lp=210,Dp=211,Np=212,Up=213,Fp=214,ql=0,Yl=1,Kl=2,to=3,$l=4,Zl=5,Jl=6,jl=7,bc=0,Op=1,Bp=2,as=0,ka=1,za=2,Ha=3,Tr=4,Ga=5,Va=6,Wa=7,_u="attached",kp="detached",Hu=300,wr=301,Mo=302,Ec=303,Tc=304,Yn=1e3,Ai=1001,no=1002,Pn=1003,wc=1004,Ar=1005,Hn=1006,So=1007,Li=1008,oi=1009,Gu=1010,Vu=1011,bo=1012,Ac=1013,qi=1014,bi=1015,kn=1016,Rc=1017,Cc=1018,Fs=1020,Wu=35902,Xu=35899,qu=1021,Yu=1022,xi=1023,Es=1026,Yi=1027,Pc=1028,Ic=1029,ir=1030,Lc=1031,Dc=1033,Xa=33776,qa=33777,Ya=33778,Ka=33779,Nc=35840,Uc=35841,Fc=35842,Oc=35843,Bc=36196,kc=37492,zc=37496,Hc=37488,Gc=37489,$a=37490,Vc=37491,Wc=37808,Xc=37809,qc=37810,Yc=37811,Kc=37812,$c=37813,Zc=37814,Jc=37815,jc=37816,Qc=37817,eh=37818,th=37819,nh=37820,ih=37821,sh=36492,rh=36494,oh=36495,ah=36283,lh=36284,Za=36285,ch=36286,fr=2300,pr=2301,Wl=2302,Mu=2303,Su=2400,bu=2401,Eu=2402,zp=2500,Ku=0,Ja=1,Eo=2,Hp=3200,To=0,Gp=1,Os="",on="srgb",ui="srgb-linear",sa="linear",sn="srgb",Xl=7680,Vp=519,Wp=512,Xp=513,qp=514,$u=515,Yp=516,Kp=517,Zu=518,Ju=519,ju=35044,Qu="300 es",Ri=2e3,io=2001;Ef={},ro=null;jp={[ql]:ql,[Kl]:Jl,[$l]:$l,[to]:Zl,[Yl]:Yl,[Jl]:Kl,[jl]:jl,[Zl]:to},es=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}},si=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Tf=1234567,ea=Math.PI/180,mr=180/Math.PI;uh={DEG2RAD:ea,RAD2DEG:mr,generateUUID:Ki,clamp:Ht,euclideanModulo:ed,mapLinear:F0,inverseLerp:O0,lerp:ta,damp:B0,pingpong:k0,smoothstep:z0,smootherstep:H0,randInt:G0,randFloat:V0,randFloatSpread:W0,seededRandom:X0,degToRad:q0,radToDeg:Y0,isPowerOfTwo:K0,ceilPowerOfTwo:$0,floorPowerOfTwo:td,setQuaternionFromProperEuler:Z0,normalize:id,denormalize:nd},Ae=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Ht(this.x,e.x,t.x),this.y=Ht(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Ht(this.x,e,t),this.y=Ht(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Ht(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Ht(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*s+e.x,this.y=r*s+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},_n=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,o,a){let l=n[s+0],c=n[s+1],h=n[s+2],u=n[s+3],d=r[o+0],f=r[o+1],g=r[o+2],M=r[o+3];if(u!==M||l!==d||c!==f||h!==g){let m=l*d+c*f+h*g+u*M;m<0&&(d=-d,f=-f,g=-g,M=-M,m=-m);let p=1-a;if(m<.9995){let y=Math.acos(m),_=Math.sin(y);p=Math.sin(p*y)/_,a=Math.sin(a*y)/_,l=l*p+d*a,c=c*p+f*a,h=h*p+g*a,u=u*p+M*a}else{l=l*p+d*a,c=c*p+f*a,h=h*p+g*a,u=u*p+M*a;let y=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=y,c*=y,h*=y,u*=y}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,s,r,o){let a=n[s],l=n[s+1],c=n[s+2],h=n[s+3],u=r[o],d=r[o+1],f=r[o+2],g=r[o+3];return e[t]=a*g+h*u+l*f-c*d,e[t+1]=l*g+h*d+c*u-a*f,e[t+2]=c*g+h*f+a*d-l*u,e[t+3]=h*g-a*u-l*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(s/2),u=a(r/2),d=l(n/2),f=l(s/2),g=l(r/2);switch(o){case"XYZ":this._x=d*h*u+c*f*g,this._y=c*f*u-d*h*g,this._z=c*h*g+d*f*u,this._w=c*h*u-d*f*g;break;case"YXZ":this._x=d*h*u+c*f*g,this._y=c*f*u-d*h*g,this._z=c*h*g-d*f*u,this._w=c*h*u+d*f*g;break;case"ZXY":this._x=d*h*u-c*f*g,this._y=c*f*u+d*h*g,this._z=c*h*g+d*f*u,this._w=c*h*u-d*f*g;break;case"ZYX":this._x=d*h*u-c*f*g,this._y=c*f*u+d*h*g,this._z=c*h*g-d*f*u,this._w=c*h*u+d*f*g;break;case"YZX":this._x=d*h*u+c*f*g,this._y=c*f*u+d*h*g,this._z=c*h*g-d*f*u,this._w=c*h*u-d*f*g;break;case"XZY":this._x=d*h*u-c*f*g,this._y=c*f*u-d*h*g,this._z=c*h*g+d*f*u,this._w=c*h*u+d*f*g;break;default:yt("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],h=t[6],u=t[10],d=n+a+u;if(d>0){let f=.5/Math.sqrt(d+1);this._w=.25/f,this._x=(h-l)*f,this._y=(r-c)*f,this._z=(o-s)*f}else if(n>a&&n>u){let f=2*Math.sqrt(1+n-a-u);this._w=(h-l)/f,this._x=.25*f,this._y=(s+o)/f,this._z=(r+c)/f}else if(a>u){let f=2*Math.sqrt(1+a-n-u);this._w=(r-c)/f,this._x=(s+o)/f,this._y=.25*f,this._z=(l+h)/f}else{let f=2*Math.sqrt(1+u-n-a);this._w=(o-s)/f,this._x=(r+c)/f,this._y=(l+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Ht(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+o*a+s*c-r*l,this._y=s*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-s*a,this._w=o*h-n*a-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=this.dot(e);a<0&&(n=-n,s=-s,r=-r,o=-o,a=-a);let l=1-t;if(a<.9995){let c=Math.acos(a),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},O=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(wf.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(wf.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*s-a*n),h=2*(a*t-r*s),u=2*(r*n-o*t);return this.x=t+l*c+o*u-a*h,this.y=n+l*h+a*c-r*u,this.z=s+l*u+r*h-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Ht(this.x,e.x,t.x),this.y=Ht(this.y,e.y,t.y),this.z=Ht(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Ht(this.x,e,t),this.y=Ht(this.y,e,t),this.z=Ht(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Ht(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=s*l-r*a,this.y=r*o-n*l,this.z=n*a-s*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return qh.copy(this).projectOnVector(e),this.sub(qh)}reflect(e){return this.sub(qh.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Ht(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},qh=new O,wf=new _n,Lt=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c)}set(e,t,n,s,r,o,a,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=a,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],u=n[7],d=n[2],f=n[5],g=n[8],M=s[0],m=s[3],p=s[6],y=s[1],_=s[4],S=s[7],R=s[2],T=s[5],v=s[8];return r[0]=o*M+a*y+l*R,r[3]=o*m+a*_+l*T,r[6]=o*p+a*S+l*v,r[1]=c*M+h*y+u*R,r[4]=c*m+h*_+u*T,r[7]=c*p+h*S+u*v,r[2]=d*M+f*y+g*R,r[5]=d*m+f*_+g*T,r[8]=d*p+f*S+g*v,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8];return t*o*h-t*a*c-n*r*h+n*a*l+s*r*c-s*o*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=h*o-a*c,d=a*l-h*r,f=c*r-o*l,g=t*u+n*d+s*f;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let M=1/g;return e[0]=u*M,e[1]=(s*c-h*n)*M,e[2]=(a*n-s*o)*M,e[3]=d*M,e[4]=(h*t-s*l)*M,e[5]=(s*r-a*t)*M,e[6]=f*M,e[7]=(n*l-c*t)*M,e[8]=(o*t-n*r)*M,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-s*c,s*l,-s*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return dr("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Yh.makeScale(e,t)),this}rotate(e){return dr("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Yh.makeRotation(-e)),this}translate(e,t){return dr("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Yh.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Yh=new Lt,Af=new Lt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Rf=new Lt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Bt=J0();Ql=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Fr===void 0&&(Fr=so("canvas")),Fr.width=e.width,Fr.height=e.height;let s=Fr.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Fr}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=so("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=bs(r[o]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(bs(t[n]/255)*255):t[n]=bs(t[n]);return{data:t,width:e.width,height:e.height}}else return yt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},j0=0,oo=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:j0++}),this.uuid=Ki(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(Kh(s[o].image)):r.push(Kh(s[o]))}else r=Kh(s);n.url=r}return t||(e.images[this.uuid]=n),n}};Q0=0,$h=new O,Kn=class i extends es{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=Ai,s=Ai,r=Hn,o=Li,a=xi,l=oi,c=i.DEFAULT_ANISOTROPY,h=Os){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Q0++}),this.uuid=Ki(),this.name="",this.source=new oo(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Ae(0,0),this.repeat=new Ae(1,1),this.center=new Ae(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Lt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize($h).x}get height(){return this.source.getSize($h).y}get depth(){return this.source.getSize($h).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){yt(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){yt(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Hu)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Yn:e.x=e.x-Math.floor(e.x);break;case Ai:e.x=e.x<0?0:1;break;case no:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Yn:e.y=e.y-Math.floor(e.y);break;case Ai:e.y=e.y<0?0:1;break;case no:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Kn.DEFAULT_IMAGE=null;Kn.DEFAULT_MAPPING=Hu;Kn.DEFAULT_ANISOTROPY=1;ln=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,c=l[0],h=l[4],u=l[8],d=l[1],f=l[5],g=l[9],M=l[2],m=l[6],p=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-M)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+M)<.1&&Math.abs(g+m)<.1&&Math.abs(c+f+p-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let _=(c+1)/2,S=(f+1)/2,R=(p+1)/2,T=(h+d)/4,v=(u+M)/4,b=(g+m)/4;return _>S&&_>R?_<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(_),s=T/n,r=v/n):S>R?S<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(S),n=T/s,r=b/s):R<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(R),n=v/r,s=b/r),this.set(n,s,r,t),this}let y=Math.sqrt((m-g)*(m-g)+(u-M)*(u-M)+(d-h)*(d-h));return Math.abs(y)<.001&&(y=1),this.x=(m-g)/y,this.y=(u-M)/y,this.z=(d-h)/y,this.w=Math.acos((c+f+p-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Ht(this.x,e.x,t.x),this.y=Ht(this.y,e.y,t.y),this.z=Ht(this.z,e.z,t.z),this.w=Ht(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Ht(this.x,e,t),this.y=Ht(this.y,e,t),this.z=Ht(this.z,e,t),this.w=Ht(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Ht(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},ec=class extends es{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Hn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new ln(0,0,e,t),this.scissorTest=!1,this.viewport=new ln(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new Kn({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Hn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new oo(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},In=class extends ec{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},oa=class extends Kn{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Pn,this.minFilter=Pn,this.wrapR=Ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},tc=class extends Kn{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Pn,this.minFilter=Pn,this.wrapR=Ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},ct=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,o,a,l,c,h,u,d,f,g,M,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c,h,u,d,f,g,M,m)}set(e,t,n,s,r,o,a,l,c,h,u,d,f,g,M,m){let p=this.elements;return p[0]=e,p[4]=t,p[8]=n,p[12]=s,p[1]=r,p[5]=o,p[9]=a,p[13]=l,p[2]=c,p[6]=h,p[10]=u,p[14]=d,p[3]=f,p[7]=g,p[11]=M,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/Or.setFromMatrixColumn(e,0).length(),r=1/Or.setFromMatrixColumn(e,1).length(),o=1/Or.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(e.order==="XYZ"){let d=o*h,f=o*u,g=a*h,M=a*u;t[0]=l*h,t[4]=-l*u,t[8]=c,t[1]=f+g*c,t[5]=d-M*c,t[9]=-a*l,t[2]=M-d*c,t[6]=g+f*c,t[10]=o*l}else if(e.order==="YXZ"){let d=l*h,f=l*u,g=c*h,M=c*u;t[0]=d+M*a,t[4]=g*a-f,t[8]=o*c,t[1]=o*u,t[5]=o*h,t[9]=-a,t[2]=f*a-g,t[6]=M+d*a,t[10]=o*l}else if(e.order==="ZXY"){let d=l*h,f=l*u,g=c*h,M=c*u;t[0]=d-M*a,t[4]=-o*u,t[8]=g+f*a,t[1]=f+g*a,t[5]=o*h,t[9]=M-d*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){let d=o*h,f=o*u,g=a*h,M=a*u;t[0]=l*h,t[4]=g*c-f,t[8]=d*c+M,t[1]=l*u,t[5]=M*c+d,t[9]=f*c-g,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){let d=o*l,f=o*c,g=a*l,M=a*c;t[0]=l*h,t[4]=M-d*u,t[8]=g*u+f,t[1]=u,t[5]=o*h,t[9]=-a*h,t[2]=-c*h,t[6]=f*u+g,t[10]=d-M*u}else if(e.order==="XZY"){let d=o*l,f=o*c,g=a*l,M=a*c;t[0]=l*h,t[4]=-u,t[8]=c*h,t[1]=d*u+M,t[5]=o*h,t[9]=f*u-g,t[2]=g*u-f,t[6]=a*h,t[10]=M*u+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(eg,e,tg)}lookAt(e,t,n){let s=this.elements;return yi.subVectors(e,t),yi.lengthSq()===0&&(yi.z=1),yi.normalize(),Ws.crossVectors(n,yi),Ws.lengthSq()===0&&(Math.abs(n.z)===1?yi.x+=1e-4:yi.z+=1e-4,yi.normalize(),Ws.crossVectors(n,yi)),Ws.normalize(),pl.crossVectors(yi,Ws),s[0]=Ws.x,s[4]=pl.x,s[8]=yi.x,s[1]=Ws.y,s[5]=pl.y,s[9]=yi.y,s[2]=Ws.z,s[6]=pl.z,s[10]=yi.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],u=n[5],d=n[9],f=n[13],g=n[2],M=n[6],m=n[10],p=n[14],y=n[3],_=n[7],S=n[11],R=n[15],T=s[0],v=s[4],b=s[8],I=s[12],A=s[1],F=s[5],L=s[9],G=s[13],U=s[2],X=s[6],J=s[10],$=s[14],xe=s[3],se=s[7],ye=s[11],fe=s[15];return r[0]=o*T+a*A+l*U+c*xe,r[4]=o*v+a*F+l*X+c*se,r[8]=o*b+a*L+l*J+c*ye,r[12]=o*I+a*G+l*$+c*fe,r[1]=h*T+u*A+d*U+f*xe,r[5]=h*v+u*F+d*X+f*se,r[9]=h*b+u*L+d*J+f*ye,r[13]=h*I+u*G+d*$+f*fe,r[2]=g*T+M*A+m*U+p*xe,r[6]=g*v+M*F+m*X+p*se,r[10]=g*b+M*L+m*J+p*ye,r[14]=g*I+M*G+m*$+p*fe,r[3]=y*T+_*A+S*U+R*xe,r[7]=y*v+_*F+S*X+R*se,r[11]=y*b+_*L+S*J+R*ye,r[15]=y*I+_*G+S*$+R*fe,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],h=e[2],u=e[6],d=e[10],f=e[14],g=e[3],M=e[7],m=e[11],p=e[15],y=l*f-c*d,_=a*f-c*u,S=a*d-l*u,R=o*f-c*h,T=o*d-l*h,v=o*u-a*h;return t*(M*y-m*_+p*S)-n*(g*y-m*R+p*T)+s*(g*_-M*R+p*v)-r*(g*S-M*T+m*v)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],o=e[5],a=e[9],l=e[2],c=e[6],h=e[10];return t*(o*h-a*c)-n*(r*h-a*l)+s*(r*c-o*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=e[9],d=e[10],f=e[11],g=e[12],M=e[13],m=e[14],p=e[15],y=t*a-n*o,_=t*l-s*o,S=t*c-r*o,R=n*l-s*a,T=n*c-r*a,v=s*c-r*l,b=h*M-u*g,I=h*m-d*g,A=h*p-f*g,F=u*m-d*M,L=u*p-f*M,G=d*p-f*m,U=y*G-_*L+S*F+R*A-T*I+v*b;if(U===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let X=1/U;return e[0]=(a*G-l*L+c*F)*X,e[1]=(s*L-n*G-r*F)*X,e[2]=(M*v-m*T+p*R)*X,e[3]=(d*T-u*v-f*R)*X,e[4]=(l*A-o*G-c*I)*X,e[5]=(t*G-s*A+r*I)*X,e[6]=(m*S-g*v-p*_)*X,e[7]=(h*v-d*S+f*_)*X,e[8]=(o*L-a*A+c*b)*X,e[9]=(n*A-t*L-r*b)*X,e[10]=(g*T-M*S+p*y)*X,e[11]=(u*S-h*T-f*y)*X,e[12]=(a*I-o*F-l*b)*X,e[13]=(t*F-n*I+s*b)*X,e[14]=(M*_-g*R-m*y)*X,e[15]=(h*R-u*_+d*y)*X,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,o=e.x,a=e.y,l=e.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-s*l,c*l+s*a,0,c*a+s*l,h*a+n,h*l-s*o,0,c*l-s*a,h*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,o){return this.set(1,n,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,h=o+o,u=a+a,d=r*c,f=r*h,g=r*u,M=o*h,m=o*u,p=a*u,y=l*c,_=l*h,S=l*u,R=n.x,T=n.y,v=n.z;return s[0]=(1-(M+p))*R,s[1]=(f+S)*R,s[2]=(g-_)*R,s[3]=0,s[4]=(f-S)*T,s[5]=(1-(d+p))*T,s[6]=(m+y)*T,s[7]=0,s[8]=(g+_)*v,s[9]=(m-y)*v,s[10]=(1-(d+M))*v,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let o=Or.set(s[0],s[1],s[2]).length(),a=Or.set(s[4],s[5],s[6]).length(),l=Or.set(s[8],s[9],s[10]).length();r<0&&(o=-o),Bi.copy(this);let c=1/o,h=1/a,u=1/l;return Bi.elements[0]*=c,Bi.elements[1]*=c,Bi.elements[2]*=c,Bi.elements[4]*=h,Bi.elements[5]*=h,Bi.elements[6]*=h,Bi.elements[8]*=u,Bi.elements[9]*=u,Bi.elements[10]*=u,t.setFromRotationMatrix(Bi),n.x=o,n.y=a,n.z=l,this}makePerspective(e,t,n,s,r,o,a=Ri,l=!1){let c=this.elements,h=2*r/(t-e),u=2*r/(n-s),d=(t+e)/(t-e),f=(n+s)/(n-s),g,M;if(l)g=r/(o-r),M=o*r/(o-r);else if(a===Ri)g=-(o+r)/(o-r),M=-2*o*r/(o-r);else if(a===io)g=-o/(o-r),M=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=M,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,o,a=Ri,l=!1){let c=this.elements,h=2/(t-e),u=2/(n-s),d=-(t+e)/(t-e),f=-(n+s)/(n-s),g,M;if(l)g=1/(o-r),M=o/(o-r);else if(a===Ri)g=-2/(o-r),M=-(o+r)/(o-r);else if(a===io)g=-1/(o-r),M=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=g,c[14]=M,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Or=new O,Bi=new ct,eg=new O(0,0,0),tg=new O(1,1,1),Ws=new O,pl=new O,yi=new O,Cf=new ct,Pf=new _n,pi=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],h=s[9],u=s[2],d=s[6],f=s[10];switch(t){case"XYZ":this._y=Math.asin(Ht(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Ht(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Ht(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Ht(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Ht(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-Ht(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,f),this._y=0);break;default:yt("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Cf.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Cf,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Pf.setFromEuler(this),this.setFromQuaternion(Pf,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};pi.DEFAULT_ORDER="XYZ";ao=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},ng=0,If=new O,Br=new _n,gs=new ct,ml=new O,Ho=new O,ig=new O,sg=new _n,Lf=new O(1,0,0),Df=new O(0,1,0),Nf=new O(0,0,1),Uf={type:"added"},rg={type:"removed"},kr={type:"childadded",child:null},Zh={type:"childremoved",child:null},cn=class i extends es{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ng++}),this.uuid=Ki(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new O,t=new pi,n=new _n,s=new O(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ct},normalMatrix:{value:new Lt}}),this.matrix=new ct,this.matrixWorld=new ct,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new ao,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Br.setFromAxisAngle(e,t),this.quaternion.multiply(Br),this}rotateOnWorldAxis(e,t){return Br.setFromAxisAngle(e,t),this.quaternion.premultiply(Br),this}rotateX(e){return this.rotateOnAxis(Lf,e)}rotateY(e){return this.rotateOnAxis(Df,e)}rotateZ(e){return this.rotateOnAxis(Nf,e)}translateOnAxis(e,t){return If.copy(e).applyQuaternion(this.quaternion),this.position.add(If.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Lf,e)}translateY(e){return this.translateOnAxis(Df,e)}translateZ(e){return this.translateOnAxis(Nf,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(gs.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?ml.copy(e):ml.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Ho.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?gs.lookAt(Ho,ml,this.up):gs.lookAt(ml,Ho,this.up),this.quaternion.setFromRotationMatrix(gs),s&&(gs.extractRotation(s.matrixWorld),Br.setFromRotationMatrix(gs),this.quaternion.premultiply(Br.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(wt("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Uf),kr.child=e,this.dispatchEvent(kr),kr.child=null):wt("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(rg),Zh.child=e,this.dispatchEvent(Zh),Zh.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),gs.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),gs.multiply(e.parent.matrixWorld)),e.applyMatrix4(gs),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Uf),kr.child=e,this.dispatchEvent(kr),kr.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ho,e,ig),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ho,sg,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let u=l[c];r(e.shapes,u)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));s.material=a}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];s.animations.push(r(e.animations,l))}}if(t){let a=o(e.geometries),l=o(e.materials),c=o(e.textures),h=o(e.images),u=o(e.shapes),d=o(e.skeletons),f=o(e.animations),g=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),f.length>0&&(n.animations=f),g.length>0&&(n.nodes=g)}return n.object=s,n;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};cn.DEFAULT_UP=new O(0,1,0);cn.DEFAULT_MATRIX_AUTO_UPDATE=!0;cn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;ft=class extends cn{constructor(){super(),this.isGroup=!0,this.type="Group"}},og={type:"move"},lo=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new ft,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new ft,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new O,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new O),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new ft,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new O,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new O,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){o=!0;for(let M of e.hand.values()){let m=t.getJointPose(M,n),p=this._getHandJoint(c,M);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=h.position.distanceTo(u.position),f=.02,g=.005;c.inputState.pinching&&d>f+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=f-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));a!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.quaternion,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(og)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new ft;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Qp={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Xs={h:0,s:0,l:0},gl={h:0,s:0,l:0};Ze=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=on){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Bt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=Bt.workingColorSpace){return this.r=e,this.g=t,this.b=n,Bt.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=Bt.workingColorSpace){if(e=ed(e,1),t=Ht(t,0,1),n=Ht(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=Jh(o,r,e+1/3),this.g=Jh(o,r,e),this.b=Jh(o,r,e-1/3)}return Bt.colorSpaceToWorking(this,s),this}setStyle(e,t=on){function n(r){r!==void 0&&parseFloat(r)<1&&yt("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:yt("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);yt("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=on){let n=Qp[e.toLowerCase()];return n!==void 0?this.setHex(n,t):yt("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=bs(e.r),this.g=bs(e.g),this.b=bs(e.b),this}copyLinearToSRGB(e){return this.r=eo(e.r),this.g=eo(e.g),this.b=eo(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=on){return Bt.workingToColorSpace(ri.copy(this),e),Math.round(Ht(ri.r*255,0,255))*65536+Math.round(Ht(ri.g*255,0,255))*256+Math.round(Ht(ri.b*255,0,255))}getHexString(e=on){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Bt.workingColorSpace){Bt.workingToColorSpace(ri.copy(this),t);let n=ri.r,s=ri.g,r=ri.b,o=Math.max(n,s,r),a=Math.min(n,s,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let u=o-a;switch(c=h<=.5?u/(o+a):u/(2-o-a),o){case n:l=(s-r)/u+(s<r?6:0);break;case s:l=(r-n)/u+2;break;case r:l=(n-s)/u+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=Bt.workingColorSpace){return Bt.workingToColorSpace(ri.copy(this),t),e.r=ri.r,e.g=ri.g,e.b=ri.b,e}getStyle(e=on){Bt.workingToColorSpace(ri.copy(this),e);let t=ri.r,n=ri.g,s=ri.b;return e!==on?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Xs),this.setHSL(Xs.h+e,Xs.s+t,Xs.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Xs),e.getHSL(gl);let n=ta(Xs.h,gl.h,t),s=ta(Xs.s,gl.s,t),r=ta(Xs.l,gl.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},ri=new Ze;Ze.NAMES=Qp;aa=class i{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new Ze(e),this.density=t}clone(){return new i(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}},Ts=class extends cn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new pi,this.environmentIntensity=1,this.environmentRotation=new pi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},ki=new O,xs=new O,jh=new O,vs=new O,zr=new O,Hr=new O,Ff=new O,Qh=new O,eu=new O,tu=new O,nu=new ln,iu=new ln,su=new ln,Ss=class i{constructor(e=new O,t=new O,n=new O){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),ki.subVectors(e,t),s.cross(ki);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){ki.subVectors(s,t),xs.subVectors(n,t),jh.subVectors(e,t);let o=ki.dot(ki),a=ki.dot(xs),l=ki.dot(jh),c=xs.dot(xs),h=xs.dot(jh),u=o*c-a*a;if(u===0)return r.set(0,0,0),null;let d=1/u,f=(c*l-a*h)*d,g=(o*h-a*l)*d;return r.set(1-f-g,g,f)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,vs)===null?!1:vs.x>=0&&vs.y>=0&&vs.x+vs.y<=1}static getInterpolation(e,t,n,s,r,o,a,l){return this.getBarycoord(e,t,n,s,vs)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,vs.x),l.addScaledVector(o,vs.y),l.addScaledVector(a,vs.z),l)}static getInterpolatedAttribute(e,t,n,s,r,o){return nu.setScalar(0),iu.setScalar(0),su.setScalar(0),nu.fromBufferAttribute(e,t),iu.fromBufferAttribute(e,n),su.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(nu,r.x),o.addScaledVector(iu,r.y),o.addScaledVector(su,r.z),o}static isFrontFacing(e,t,n,s){return ki.subVectors(n,t),xs.subVectors(e,t),ki.cross(xs).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return ki.subVectors(this.c,this.b),xs.subVectors(this.a,this.b),ki.cross(xs).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,o,a;zr.subVectors(s,n),Hr.subVectors(r,n),Qh.subVectors(e,n);let l=zr.dot(Qh),c=Hr.dot(Qh);if(l<=0&&c<=0)return t.copy(n);eu.subVectors(e,s);let h=zr.dot(eu),u=Hr.dot(eu);if(h>=0&&u<=h)return t.copy(s);let d=l*u-h*c;if(d<=0&&l>=0&&h<=0&&l-h>0)return o=l/(l-h),t.copy(n).addScaledVector(zr,o);tu.subVectors(e,r);let f=zr.dot(tu),g=Hr.dot(tu);if(g>=0&&f<=g)return t.copy(r);let M=f*c-l*g;if(M<=0&&c>=0&&g<=0)return a=c/(c-g),t.copy(n).addScaledVector(Hr,a);let m=h*g-f*u;if(m<=0&&u-h>=0&&f-g>=0)return Ff.subVectors(r,s),a=(u-h)/(u-h+(f-g)),t.copy(s).addScaledVector(Ff,a);let p=1/(m+M+d);return o=M*p,a=d*p,t.copy(n).addScaledVector(zr,o).addScaledVector(Hr,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},$n=class{constructor(e=new O(1/0,1/0,1/0),t=new O(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(zi.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(zi.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=zi.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,zi):zi.fromBufferAttribute(r,o),zi.applyMatrix4(e.matrixWorld),this.expandByPoint(zi);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),xl.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),xl.copy(n.boundingBox)),xl.applyMatrix4(e.matrixWorld),this.union(xl)}let s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,zi),zi.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Go),vl.subVectors(this.max,Go),Gr.subVectors(e.a,Go),Vr.subVectors(e.b,Go),Wr.subVectors(e.c,Go),qs.subVectors(Vr,Gr),Ys.subVectors(Wr,Vr),lr.subVectors(Gr,Wr);let t=[0,-qs.z,qs.y,0,-Ys.z,Ys.y,0,-lr.z,lr.y,qs.z,0,-qs.x,Ys.z,0,-Ys.x,lr.z,0,-lr.x,-qs.y,qs.x,0,-Ys.y,Ys.x,0,-lr.y,lr.x,0];return!ru(t,Gr,Vr,Wr,vl)||(t=[1,0,0,0,1,0,0,0,1],!ru(t,Gr,Vr,Wr,vl))?!1:(yl.crossVectors(qs,Ys),t=[yl.x,yl.y,yl.z],ru(t,Gr,Vr,Wr,vl))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,zi).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(zi).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(ys[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ys[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ys[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ys[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ys[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ys[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ys[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ys[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ys),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ys=[new O,new O,new O,new O,new O,new O,new O,new O],zi=new O,xl=new $n,Gr=new O,Vr=new O,Wr=new O,qs=new O,Ys=new O,lr=new O,Go=new O,vl=new O,yl=new O,cr=new O;Wn=new O,_l=new Ae,ag=0,Cn=class extends es{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:ag++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=ju,this.updateRanges=[],this.gpuType=bi,this.version=0,this._normalizationScale=e!==void 0?hh(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)_l.fromBufferAttribute(this,t),_l.applyMatrix3(e),this.setXY(t,_l.x,_l.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Wn.fromBufferAttribute(this,t),Wn.applyMatrix3(e),this.setXYZ(t,Wn.x,Wn.y,Wn.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Wn.fromBufferAttribute(this,t),Wn.applyMatrix4(e),this.setXYZ(t,Wn.x,Wn.y,Wn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Wn.fromBufferAttribute(this,t),Wn.applyNormalMatrix(e),this.setXYZ(t,Wn.x,Wn.y,Wn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Wn.fromBufferAttribute(this,t),Wn.transformDirection(e),this.setXYZ(t,Wn.x,Wn.y,Wn.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):nd(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):id(e,this.array)}},la=class extends Cn{constructor(e,t,n){super(new Uint16Array(e),t,n)}},ca=class extends Cn{constructor(e,t,n){super(new Uint32Array(e),t,n)}},Nt=class extends Cn{constructor(e,t,n){super(new Float32Array(e),t,n)}},lg=new $n,Vo=new O,ou=new O,mi=class{constructor(e=new O,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):lg.setFromPoints(e).getCenter(n);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Vo.subVectors(e,this.center);let t=Vo.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Vo,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(ou.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Vo.copy(e.center).add(ou)),this.expandByPoint(Vo.copy(e.center).sub(ou))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},cg=0,wi=new ct,au=new cn,Xr=new O,_i=new $n,Wo=new $n,ei=new O,Qt=class i extends es{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:cg++}),this.uuid=Ki(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(N0(e)?ca:la)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Lt().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return wi.makeRotationFromQuaternion(e),this.applyMatrix4(wi),this}rotateX(e){return wi.makeRotationX(e),this.applyMatrix4(wi),this}rotateY(e){return wi.makeRotationY(e),this.applyMatrix4(wi),this}rotateZ(e){return wi.makeRotationZ(e),this.applyMatrix4(wi),this}translate(e,t,n){return wi.makeTranslation(e,t,n),this.applyMatrix4(wi),this}scale(e,t,n){return wi.makeScale(e,t,n),this.applyMatrix4(wi),this}lookAt(e){return au.lookAt(e),au.updateMatrix(),this.applyMatrix4(au.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Xr).negate(),this.translate(Xr.x,Xr.y,Xr.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let o=e[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Nt(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&yt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new $n);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){wt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new O(-1/0,-1/0,-1/0),new O(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];_i.setFromBufferAttribute(r),this.morphTargetsRelative?(ei.addVectors(this.boundingBox.min,_i.min),this.boundingBox.expandByPoint(ei),ei.addVectors(this.boundingBox.max,_i.max),this.boundingBox.expandByPoint(ei)):(this.boundingBox.expandByPoint(_i.min),this.boundingBox.expandByPoint(_i.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&wt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new mi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){wt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new O,1/0);return}if(e){let n=this.boundingSphere.center;if(_i.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){let a=t[r];Wo.setFromBufferAttribute(a),this.morphTargetsRelative?(ei.addVectors(_i.min,Wo.min),_i.expandByPoint(ei),ei.addVectors(_i.max,Wo.max),_i.expandByPoint(ei)):(_i.expandByPoint(Wo.min),_i.expandByPoint(Wo.max))}_i.getCenter(n);let s=0;for(let r=0,o=e.count;r<o;r++)ei.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(ei));if(t)for(let r=0,o=t.length;r<o;r++){let a=t[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)ei.fromBufferAttribute(a,c),l&&(Xr.fromBufferAttribute(e,c),ei.add(Xr)),s=Math.max(s,n.distanceToSquared(ei))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&wt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){wt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==n.count)&&(o=new Cn(new Float32Array(4*n.count),4),this.setAttribute("tangent",o));let a=[],l=[],c=new Uint8Array(n.count);for(let I=0;I<n.count;I++)a[I]=new O,l[I]=new O;let h=new O,u=new O,d=new O,f=new Ae,g=new Ae,M=new Ae,m=new O,p=new O;function y(I,A,F){c[I]=c[A]=c[F]=1,h.fromBufferAttribute(n,I),u.fromBufferAttribute(n,A),d.fromBufferAttribute(n,F),f.fromBufferAttribute(r,I),g.fromBufferAttribute(r,A),M.fromBufferAttribute(r,F),u.sub(h),d.sub(h),g.sub(f),M.sub(f);let L=1/(g.x*M.y-M.x*g.y);isFinite(L)&&(m.copy(u).multiplyScalar(M.y).addScaledVector(d,-g.y).multiplyScalar(L),p.copy(d).multiplyScalar(g.x).addScaledVector(u,-M.x).multiplyScalar(L),a[I].add(m),a[A].add(m),a[F].add(m),l[I].add(p),l[A].add(p),l[F].add(p))}let _=this.groups;_.length===0&&(_=[{start:0,count:e.count}]);for(let I=0,A=_.length;I<A;++I){let F=_[I],L=F.start,G=F.count;for(let U=L,X=L+G;U<X;U+=3)y(e.getX(U+0),e.getX(U+1),e.getX(U+2))}let S=new O,R=new O,T=new O,v=new O;function b(I){T.fromBufferAttribute(s,I),v.copy(T);let A=a[I];S.copy(A),S.sub(T.multiplyScalar(T.dot(A))).normalize(),R.crossVectors(v,A);let L=R.dot(l[I])<0?-1:1;o.setXYZW(I,S.x,S.y,S.z,L)}for(let I=0,A=n.count;I<A;++I)c[I]&&b(I);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new Cn(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,f=n.count;d<f;d++)n.setXYZ(d,0,0,0);let s=new O,r=new O,o=new O,a=new O,l=new O,c=new O,h=new O,u=new O;if(e)for(let d=0,f=e.count;d<f;d+=3){let g=e.getX(d+0),M=e.getX(d+1),m=e.getX(d+2);s.fromBufferAttribute(t,g),r.fromBufferAttribute(t,M),o.fromBufferAttribute(t,m),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),a.fromBufferAttribute(n,g),l.fromBufferAttribute(n,M),c.fromBufferAttribute(n,m),a.add(h),l.add(h),c.add(h),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(M,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let d=0,f=t.count;d<f;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)ei.fromBufferAttribute(e,t),ei.normalize(),e.setXYZ(t,ei.x,ei.y,ei.z)}toNonIndexed(){function e(a,l){let c=a.array,h=a.itemSize,u=a.normalized,d=new c.constructor(l.length*h),f=0,g=0;for(let M=0,m=l.length;M<m;M++){a.isInterleavedBufferAttribute?f=l[M]*a.data.stride+a.offset:f=l[M]*h;for(let p=0;p<h;p++)d[g++]=c[f++]}return new Cn(d,h,u)}if(this.index===null)return yt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let a in s){let l=s[a],c=e(l,n);t.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let h=0,u=c.length;h<u;h++){let d=c[h],f=e(d,n);l.push(f)}t.morphAttributes[a]=l}t.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let c=n[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let u=0,d=c.length;u<d;u++){let f=c[u];h.push(f.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(e.data.boundingSphere=a.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],u=r[c];for(let d=0,f=u.length;d<f;d++)h.push(u[d].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let o=e.groups;for(let c=0,h=o.length;c<h;c++){let u=o[c];this.addGroup(u.start,u.count,u.materialIndex)}let a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},gr=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=ju,this.updateRanges=[],this.version=0,this.uuid=Ki()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Of(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Of(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};hi=new O,Zs=class i{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s,this._normalizationScale=e!==void 0?hh(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)hi.fromBufferAttribute(this,t),hi.applyMatrix4(e),this.setXYZ(t,hi.x,hi.y,hi.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)hi.fromBufferAttribute(this,t),hi.applyNormalMatrix(e),this.setXYZ(t,hi.x,hi.y,hi.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)hi.fromBufferAttribute(this,t),hi.transformDirection(e),this.setXYZ(t,hi.x,hi.y,hi.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){ra("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new Cn(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new i(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){ra("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):nd(e,this.data.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):id(e,this.data.array)}},lu=new O,hg=new O,ug=new Lt,Hi=class{constructor(e=new O(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=lu.subVectors(n,t).cross(hg.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(lu),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let o=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(o<0||o>1)?null:t.copy(e.start).addScaledVector(s,o)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||ug.getNormalMatrix(e),s=this.coplanarPoint(lu).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},dg=0,ni=class extends es{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:dg++}),this.uuid=Ki(),this.name="",this.type="Material",this.blending=_o,this.side=os,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=ku,this.blendDst=zu,this.blendEquation=Ii,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ze(0,0,0),this.blendAlpha=0,this.depthFunc=to,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Vp,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Xl,this.stencilZFail=Xl,this.stencilZPass=Xl,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){yt(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){yt(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(t){let r=s(e.textures),o=s(e.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new Ze().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new Hi().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Ae().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Ae().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}},Gi=class extends ni{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new Ze(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Xo=new O,Yr=new O,Kr=new O,$r=new Ae,qo=new Ae,em=new ct,Ml=new O,Yo=new O,Sl=new O,Bf=new Ae,cu=new Ae,kf=new Ae,ts=class extends cn{constructor(e=new Gi){if(super(),this.isSprite=!0,this.type="Sprite",qr===void 0){qr=new Qt;let t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new gr(t,5);qr.setIndex([0,1,2,0,2,3]),qr.setAttribute("position",new Zs(n,3,0,!1)),qr.setAttribute("uv",new Zs(n,2,3,!1))}this.geometry=qr,this.material=e,this.center=new Ae(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&wt('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Yr.setFromMatrixScale(this.matrixWorld),em.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),Kr.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Yr.multiplyScalar(-Kr.z);let n=this.material.rotation,s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));let o=this.center;bl(Ml.set(-.5,-.5,0),Kr,o,Yr,s,r),bl(Yo.set(.5,-.5,0),Kr,o,Yr,s,r),bl(Sl.set(.5,.5,0),Kr,o,Yr,s,r),Bf.set(0,0),cu.set(1,0),kf.set(1,1);let a=e.ray.intersectTriangle(Ml,Yo,Sl,!1,Xo);if(a===null&&(bl(Yo.set(-.5,.5,0),Kr,o,Yr,s,r),cu.set(0,1),a=e.ray.intersectTriangle(Ml,Sl,Yo,!1,Xo),a===null))return;let l=e.ray.origin.distanceTo(Xo);l<e.near||l>e.far||t.push({distance:l,point:Xo.clone(),uv:Ss.getInterpolation(Xo,Ml,Yo,Sl,Bf,cu,kf,new Ae),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t}};_s=new O,hu=new O,El=new O,Tl=new O,Js=class{constructor(e=new O,t=new O(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,_s)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=_s.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(_s.copy(this.origin).addScaledVector(this.direction,t),_s.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){hu.copy(e).add(t).multiplyScalar(.5),El.copy(t).sub(e).normalize(),Tl.copy(this.origin).sub(hu);let r=e.distanceTo(t)*.5,o=-this.direction.dot(El),a=Tl.dot(this.direction),l=-Tl.dot(El),c=Tl.lengthSq(),h=Math.abs(1-o*o),u,d,f,g;if(h>0)if(u=o*l-a,d=o*a-l,g=r*h,u>=0)if(d>=-g)if(d<=g){let M=1/h;u*=M,d*=M,f=u*(u+o*d+2*a)+d*(o*u+d+2*l)+c}else d=r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d=-r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d<=-g?(u=Math.max(0,-(-o*r+a)),d=u>0?-r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c):d<=g?(u=0,d=Math.min(Math.max(-r,-l),r),f=d*(d+2*l)+c):(u=Math.max(0,-(o*r+a)),d=u>0?r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c);else d=o>0?-r:r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(hu).addScaledVector(El,d),f}intersectSphere(e,t){if(e.radius<0)return null;_s.subVectors(e.center,this.origin);let n=_s.dot(this.direction),s=_s.dot(_s)-n*n,r=e.radius*e.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,t):this.at(a,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,o,a,l,c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,s=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,s=(e.min.x-d.x)*c),h>=0?(r=(e.min.y-d.y)*h,o=(e.max.y-d.y)*h):(r=(e.max.y-d.y)*h,o=(e.min.y-d.y)*h),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(e.min.z-d.z)*u,l=(e.max.z-d.z)*u):(a=(e.max.z-d.z)*u,l=(e.min.z-d.z)*u),n>l||a>s)||((a>n||n!==n)&&(n=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,_s)!==null}intersectTriangle(e,t,n,s,r){let o=this.origin,a=this.direction,l=a.x,c=a.y,h=a.z,u=e.x-o.x,d=e.y-o.y,f=e.z-o.z,g=t.x-o.x,M=t.y-o.y,m=t.z-o.z,p=n.x-o.x,y=n.y-o.y,_=n.z-o.z,S=Math.abs(l),R=Math.abs(c),T=Math.abs(h),v,b,I,A,F,L,G,U,X,J,$,xe;if(S>=R&&S>=T?(I=l,L=u,X=g,xe=p,l>=0?(v=c,b=h,A=d,F=f,G=M,U=m,J=y,$=_):(v=h,b=c,A=f,F=d,G=m,U=M,J=_,$=y)):R>=T?(I=c,L=d,X=M,xe=y,c>=0?(v=h,b=l,A=f,F=u,G=m,U=g,J=_,$=p):(v=l,b=h,A=u,F=f,G=g,U=m,J=p,$=_)):(I=h,L=f,X=m,xe=_,h>=0?(v=l,b=c,A=u,F=d,G=g,U=M,J=p,$=y):(v=c,b=l,A=d,F=u,G=M,U=g,J=y,$=p)),I===0)return null;let se=v/I,ye=b/I,fe=1/I,_e=A-se*L,Be=F-ye*L,de=G-se*X,we=U-ye*X,Le=J-se*xe,Ge=$-ye*xe,Pe=Le*we-Ge*de,Ue=_e*Ge-Be*Le,lt=de*Be-we*_e;if(s){if(Pe<0||Ue<0||lt<0)return null}else if((Pe<0||Ue<0||lt<0)&&(Pe>0||Ue>0||lt>0))return null;let We=Pe+Ue+lt;if(We===0)return null;let ot=fe*(Pe*L+Ue*X+lt*xe);return(We>0?ot<0:ot>0)?null:this.at(ot/We,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},$t=class extends ni{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Ze(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pi,this.combine=bc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},zf=new ct,hr=new Js,wl=new mi,Hf=new O,Al=new O,Rl=new O,Cl=new O,uu=new O,Pl=new O,Gf=new O,Il=new O,ve=class extends cn{constructor(e=new Qt,t=new $t){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let a=this.morphTargetInfluences;if(r&&a){Pl.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=a[l],u=r[l];h!==0&&(uu.fromBufferAttribute(u,e),o?Pl.addScaledVector(uu,h):Pl.addScaledVector(uu.sub(t),h))}t.add(Pl)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),wl.copy(n.boundingSphere),wl.applyMatrix4(r),hr.copy(e.ray).recast(e.near),!(wl.containsPoint(hr.origin)===!1&&(hr.intersectSphere(wl,Hf)===null||hr.origin.distanceToSquared(Hf)>(e.far-e.near)**2))&&(zf.copy(r).invert(),hr.copy(e.ray).applyMatrix4(zf),!(n.boundingBox!==null&&hr.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,hr)))}_computeIntersections(e,t,n){let s,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,M=d.length;g<M;g++){let m=d[g],p=o[m.materialIndex],y=Math.max(m.start,f.start),_=Math.min(a.count,Math.min(m.start+m.count,f.start+f.count));for(let S=y,R=_;S<R;S+=3){let T=a.getX(S),v=a.getX(S+1),b=a.getX(S+2);s=Ll(this,p,e,n,c,h,u,T,v,b),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,f.start),M=Math.min(a.count,f.start+f.count);for(let m=g,p=M;m<p;m+=3){let y=a.getX(m),_=a.getX(m+1),S=a.getX(m+2);s=Ll(this,o,e,n,c,h,u,y,_,S),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let g=0,M=d.length;g<M;g++){let m=d[g],p=o[m.materialIndex],y=Math.max(m.start,f.start),_=Math.min(l.count,Math.min(m.start+m.count,f.start+f.count));for(let S=y,R=_;S<R;S+=3){let T=S,v=S+1,b=S+2;s=Ll(this,p,e,n,c,h,u,T,v,b),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,f.start),M=Math.min(l.count,f.start+f.count);for(let m=g,p=M;m<p;m+=3){let y=m,_=m+1,S=m+2;s=Ll(this,o,e,n,c,h,u,y,_,S),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}}};Ko=new ln,Vf=new ln,Wf=new ln,pg=new ln,Xf=new ct,Dl=new O,du=new mi,qf=new ct,fu=new Js,ha=class extends ve{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=_u,this.bindMatrix=new ct,this.bindMatrixInverse=new ct,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new $n),this.boundingBox.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,Dl),this.boundingBox.expandByPoint(Dl)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new mi),this.boundingSphere.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,Dl),this.boundingSphere.expandByPoint(Dl)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}raycast(e,t){let n=this.material,s=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),du.copy(this.boundingSphere),du.applyMatrix4(s),e.ray.intersectsSphere(du)!==!1&&(qf.copy(s).invert(),fu.copy(e.ray).applyMatrix4(qf),!(this.boundingBox!==null&&fu.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(e,t,fu)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new ln,t=this.geometry.attributes.skinWeight;for(let n=0,s=t.count;n<s;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r!==1/0?e.multiplyScalar(r):e.set(1,0,0,0),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===_u?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===kp?this.bindMatrixInverse.copy(this.bindMatrix).invert():yt("SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,s=this.geometry;Vf.fromBufferAttribute(s.attributes.skinIndex,e),Wf.fromBufferAttribute(s.attributes.skinWeight,e),t.isVector4?(Ko.copy(t),t.set(0,0,0,0)):(Ko.set(t.x,t.y,t.z,1),t.set(0,0,0)),Ko.applyMatrix4(this.bindMatrix);for(let r=0;r<4;r++){let o=Wf.getComponent(r);if(o!==0){let a=Vf.getComponent(r);Xf.multiplyMatrices(n.bones[a].matrixWorld,n.boneInverses[a]),t.addScaledVector(pg.copy(Ko).applyMatrix4(Xf),o)}}return t.isVector4&&(t.w=Ko.w),t.applyMatrix4(this.bindMatrixInverse)}},co=class extends cn{constructor(){super(),this.isBone=!0,this.type="Bone"}},ns=class extends Kn{constructor(e=null,t=1,n=1,s,r,o,a,l,c=Pn,h=Pn,u,d){super(null,o,a,l,c,h,s,r,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Yf=new ct,mg=new ct,ua=class i{constructor(e=[],t=[]){this.uuid=Ki(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){yt("Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,s=this.bones.length;n<s;n++)this.boneInverses.push(new ct)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let n=new ct;this.bones[e]&&n.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&n.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,s=this.boneTexture;for(let r=0,o=e.length;r<o;r++){let a=e[r]?e[r].matrixWorld:mg;Yf.multiplyMatrices(a,t[r]),Yf.toArray(n,r*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new i(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new ns(t,e,e,xi,bi);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let s=this.bones[t];if(s.name===e)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,s=e.bones.length;n<s;n++){let r=e.bones[n],o=t[r];o===void 0&&(yt("Skeleton: No bone found with UUID:",r),o=new co),this.bones.push(o),this.boneInverses.push(new ct().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let s=0,r=t.length;s<r;s++){let o=t[s];e.bones.push(o.uuid);let a=n[s];e.boneInverses.push(a.toArray())}return e}},ws=class extends Cn{constructor(e,t,n,s=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Zr=new ct,Kf=new ct,Nl=[],$f=new $n,gg=new ct,$o=new ve,Zo=new mi,Ci=class extends ve{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new ws(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,gg)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new $n),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Zr),$f.copy(e.boundingBox).applyMatrix4(Zr),this.boundingBox.union($f)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new mi),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Zr),Zo.copy(e.boundingSphere).applyMatrix4(Zr),this.boundingSphere.union(Zo)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=e*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(e,t){let n=this.matrixWorld,s=this.count;if($o.geometry=this.geometry,$o.material=this.material,$o.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Zo.copy(this.boundingSphere),Zo.applyMatrix4(n),e.ray.intersectsSphere(Zo)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Zr),Kf.multiplyMatrices(n,Zr),$o.matrixWorld=Kf,$o.raycast(e,Nl);for(let o=0,a=Nl.length;o<a;o++){let l=Nl[o];l.instanceId=r,l.object=this,t.push(l)}Nl.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new ws(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new ns(new Float32Array(s*this.count),s,this.count,Pc,bi));let r=this.morphTexture.source.data.data,o=0;for(let c=0;c<n.length;c++)o+=n[c];let a=this.geometry.morphTargetsRelative?1:1-o,l=s*e;return r[l]=a,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},ur=new mi,xg=new Ae(.5,.5),Ul=new O,js=class{constructor(e=new Hi,t=new Hi,n=new Hi,s=new Hi,r=new Hi,o=new Hi){this.planes=[e,t,n,s,r,o]}set(e,t,n,s,r,o){let a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Ri,n=!1){let s=this.planes,r=e.elements,o=r[0],a=r[1],l=r[2],c=r[3],h=r[4],u=r[5],d=r[6],f=r[7],g=r[8],M=r[9],m=r[10],p=r[11],y=r[12],_=r[13],S=r[14],R=r[15];if(s[0].setComponents(c-o,f-h,p-g,R-y).normalize(),s[1].setComponents(c+o,f+h,p+g,R+y).normalize(),s[2].setComponents(c+a,f+u,p+M,R+_).normalize(),s[3].setComponents(c-a,f-u,p-M,R-_).normalize(),n)s[4].setComponents(l,d,m,S).normalize(),s[5].setComponents(c-l,f-d,p-m,R-S).normalize();else if(s[4].setComponents(c-l,f-d,p-m,R-S).normalize(),t===Ri)s[5].setComponents(c+l,f+d,p+m,R+S).normalize();else if(t===io)s[5].setComponents(l,d,m,S).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),ur.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),ur.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(ur)}intersectsSprite(e){ur.center.set(0,0,0);let t=xg.distanceTo(e.center);return ur.radius=.7071067811865476+t,ur.applyMatrix4(e.matrixWorld),this.intersectsSphere(ur)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(Ul.x=s.normal.x>0?e.max.x:e.min.x,Ul.y=s.normal.y>0?e.max.y:e.min.y,Ul.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(Ul)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Zf=new ct,nc=class i{constructor(){this.coordinateSystem=Ri,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];Zf.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new js),n[s].setFromProjectionMatrix(Zf,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new js),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}},ho=class extends ni{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new Ze(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},ic=new O,sc=new O,Jf=new ct,Jo=new Js,Fl=new mi,pu=new O,jf=new O,xr=class extends cn{constructor(e=new Qt,t=new ho){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)ic.fromBufferAttribute(t,s-1),sc.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=ic.distanceTo(sc);e.setAttribute("lineDistance",new Nt(n,1))}else yt("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Fl.copy(n.boundingSphere),Fl.applyMatrix4(s),Fl.radius+=r,e.ray.intersectsSphere(Fl)===!1)return;Jf.copy(s).invert(),Jo.copy(e.ray).applyMatrix4(Jf);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){let f=Math.max(0,o.start),g=Math.min(h.count,o.start+o.count);for(let M=f,m=g-1;M<m;M+=c){let p=h.getX(M),y=h.getX(M+1),_=Ol(this,e,Jo,l,p,y,M);_&&t.push(_)}if(this.isLineLoop){let M=h.getX(g-1),m=h.getX(f),p=Ol(this,e,Jo,l,M,m,g-1);p&&t.push(p)}}else{let f=Math.max(0,o.start),g=Math.min(d.count,o.start+o.count);for(let M=f,m=g-1;M<m;M+=c){let p=Ol(this,e,Jo,l,M,M+1,M);p&&t.push(p)}if(this.isLineLoop){let M=Ol(this,e,Jo,l,g-1,f,g-1);M&&t.push(M)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};Qf=new O,ep=new O,da=class extends xr{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)Qf.fromBufferAttribute(t,s),ep.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Qf.distanceTo(ep);e.setAttribute("lineDistance",new Nt(n,1))}else yt("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},fa=class extends xr{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type="LineLoop"}},Pi=class extends ni{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Ze(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},tp=new ct,Tu=new Js,Bl=new mi,kl=new O,Vi=class extends cn{constructor(e=new Qt,t=new Pi){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Bl.copy(n.boundingSphere),Bl.applyMatrix4(s),Bl.radius+=r,e.ray.intersectsSphere(Bl)===!1)return;tp.copy(s).invert(),Tu.copy(e.ray).applyMatrix4(tp);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=n.index,u=n.attributes.position;if(c!==null){let d=Math.max(0,o.start),f=Math.min(c.count,o.start+o.count);for(let g=d,M=f;g<M;g++){let m=c.getX(g);kl.fromBufferAttribute(u,m),np(kl,m,l,s,e,t,this)}}else{let d=Math.max(0,o.start),f=Math.min(u.count,o.start+o.count);for(let g=d,M=f;g<M;g++)kl.fromBufferAttribute(u,g),np(kl,g,l,s,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};pa=class extends Kn{constructor(e=[],t=wr,n,s,r,o,a,l,c,h){super(e,t,n,s,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Mi=class extends Kn{constructor(e,t,n,s,r,o,a,l,c){super(e,t,n,s,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Wi=class extends Kn{constructor(e,t,n=qi,s,r,o,a=Pn,l=Pn,c,h=Es,u=1){if(h!==Es&&h!==Yi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:e,height:t,depth:u};super(d,s,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new oo(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},ma=class extends Wi{constructor(e,t=qi,n=wr,s,r,o=Pn,a=Pn,l,c=Es){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,n,s,r,o,a,l,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},ga=class extends Kn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},_t=class i extends Qt{constructor(e=1,t=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],h=[],u=[],d=0,f=0;g("z","y","x",-1,-1,n,t,e,o,r,0),g("z","y","x",1,-1,n,t,-e,o,r,1),g("x","z","y",1,1,e,n,t,s,o,2),g("x","z","y",1,-1,e,n,-t,s,o,3),g("x","y","z",1,-1,e,t,n,s,r,4),g("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Nt(c,3)),this.setAttribute("normal",new Nt(h,3)),this.setAttribute("uv",new Nt(u,2));function g(M,m,p,y,_,S,R,T,v,b,I){let A=S/v,F=R/b,L=S/2,G=R/2,U=T/2,X=v+1,J=b+1,$=0,xe=0,se=new O;for(let ye=0;ye<J;ye++){let fe=ye*F-G;for(let _e=0;_e<X;_e++){let Be=_e*A-L;se[M]=Be*y,se[m]=fe*_,se[p]=U,c.push(se.x,se.y,se.z),se[M]=0,se[m]=0,se[p]=T>0?1:-1,h.push(se.x,se.y,se.z),u.push(_e/v),u.push(1-ye/b),$+=1}}for(let ye=0;ye<b;ye++)for(let fe=0;fe<v;fe++){let _e=d+fe+X*ye,Be=d+fe+X*(ye+1),de=d+(fe+1)+X*(ye+1),we=d+(fe+1)+X*ye;l.push(_e,Be,we),l.push(Be,de,we),xe+=6}a.addGroup(f,xe,I),f+=xe,d+=$}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},xa=class i extends Qt{constructor(e=1,t=1,n=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:n,radialSegments:s,heightSegments:r},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));let o=[],a=[],l=[],c=[],h=t/2,u=Math.PI/2*e,d=t,f=2*u+d,g=n*2+r,M=s+1,m=new O,p=new O;for(let y=0;y<=g;y++){let _=0,S=0,R=0,T=0;if(y<=n){let I=y/n,A=I*Math.PI/2;S=-h-e*Math.cos(A),R=e*Math.sin(A),T=-e*Math.cos(A),_=I*u}else if(y<=n+r){let I=(y-n)/r;S=-h+I*t,R=e,T=0,_=u+I*d}else{let I=(y-n-r)/n,A=I*Math.PI/2;S=h+e*Math.sin(A),R=e*Math.cos(A),T=e*Math.sin(A),_=u+d+I*u}let v=Math.max(0,Math.min(1,_/f)),b=0;y===0?b=.5/s:y===g&&(b=-.5/s);for(let I=0;I<=s;I++){let A=I/s,F=A*Math.PI*2,L=Math.sin(F),G=Math.cos(F);p.x=-R*G,p.y=S,p.z=R*L,a.push(p.x,p.y,p.z),m.set(-R*G,T,R*L),m.normalize(),l.push(m.x,m.y,m.z),c.push(A+b,v)}if(y>0){let I=(y-1)*M;for(let A=0;A<s;A++){let F=I+A,L=I+A+1,G=y*M+A,U=y*M+A+1;o.push(F,L,G),o.push(L,U,G)}}}this.setIndex(o),this.setAttribute("position",new Nt(a,3)),this.setAttribute("normal",new Nt(l,3)),this.setAttribute("uv",new Nt(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},is=class i extends Qt{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);let r=[],o=[],a=[],l=[],c=new O,h=new Ae;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let u=0,d=3;u<=t;u++,d+=3){let f=n+u/t*s;c.x=e*Math.cos(f),c.y=e*Math.sin(f),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[d]/e+1)/2,h.y=(o[d+1]/e+1)/2,l.push(h.x,h.y)}for(let u=1;u<=t;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new Nt(o,3)),this.setAttribute("normal",new Nt(a,3)),this.setAttribute("uv",new Nt(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Ot=class i extends Qt{constructor(e=1,t=1,n=1,s=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],d=[],f=[],g=0,M=[],m=n/2,p=0;y(),o===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(h),this.setAttribute("position",new Nt(u,3)),this.setAttribute("normal",new Nt(d,3)),this.setAttribute("uv",new Nt(f,2));function y(){let S=new O,R=new O,T=0,v=(t-e)/n;for(let b=0;b<=r;b++){let I=[],A=b/r,F=A*(t-e)+e;for(let L=0;L<=s;L++){let G=L/s,U=G*l+a,X=Math.sin(U),J=Math.cos(U);R.x=F*X,R.y=-A*n+m,R.z=F*J,u.push(R.x,R.y,R.z),S.set(X,v,J).normalize(),d.push(S.x,S.y,S.z),f.push(G,1-A),I.push(g++)}M.push(I)}for(let b=0;b<s;b++)for(let I=0;I<r;I++){let A=M[I][b],F=M[I+1][b],L=M[I+1][b+1],G=M[I][b+1];(e>0||I!==0)&&(h.push(A,F,G),T+=3),(t>0||I!==r-1)&&(h.push(F,L,G),T+=3)}c.addGroup(p,T,0),p+=T}function _(S){let R=g,T=new Ae,v=new O,b=0,I=S===!0?e:t,A=S===!0?1:-1;for(let L=1;L<=s;L++)u.push(0,m*A,0),d.push(0,A,0),f.push(.5,.5),g++;let F=g;for(let L=0;L<=s;L++){let U=L/s*l+a,X=Math.cos(U),J=Math.sin(U);v.x=I*J,v.y=m*A,v.z=I*X,u.push(v.x,v.y,v.z),d.push(0,A,0),T.x=X*.5+.5,T.y=J*.5*A+.5,f.push(T.x,T.y),g++}for(let L=0;L<s;L++){let G=R+L,U=F+L;S===!0?h.push(U,U+1,G):h.push(U+1,U,G),b+=3}c.addGroup(p,b,S===!0?1:2),p+=b}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},As=class i extends Ot{constructor(e=1,t=1,n=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,n,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new i(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},rc=class i extends Qt{constructor(e=[],t=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:s};let r=[],o=[];a(s),c(n),h(),this.setAttribute("position",new Nt(r,3)),this.setAttribute("normal",new Nt(r.slice(),3)),this.setAttribute("uv",new Nt(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(y){let _=new O,S=new O,R=new O;for(let T=0;T<t.length;T+=3)f(t[T+0],_),f(t[T+1],S),f(t[T+2],R),l(_,S,R,y)}function l(y,_,S,R){let T=R+1,v=[];for(let b=0;b<=T;b++){v[b]=[];let I=y.clone().lerp(S,b/T),A=_.clone().lerp(S,b/T),F=T-b;for(let L=0;L<=F;L++)L===0&&b===T?v[b][L]=I:v[b][L]=I.clone().lerp(A,L/F)}for(let b=0;b<T;b++)for(let I=0;I<2*(T-b)-1;I++){let A=Math.floor(I/2);I%2===0?(d(v[b][A+1]),d(v[b+1][A]),d(v[b][A])):(d(v[b][A+1]),d(v[b+1][A+1]),d(v[b+1][A]))}}function c(y){let _=new O;for(let S=0;S<r.length;S+=3)_.x=r[S+0],_.y=r[S+1],_.z=r[S+2],_.normalize().multiplyScalar(y),r[S+0]=_.x,r[S+1]=_.y,r[S+2]=_.z}function h(){let y=new O;for(let _=0;_<r.length;_+=3){y.x=r[_+0],y.y=r[_+1],y.z=r[_+2];let S=m(y)/2/Math.PI+.5,R=p(y)/Math.PI+.5;o.push(S,1-R)}g(),u()}function u(){for(let y=0;y<o.length;y+=6){let _=o[y+0],S=o[y+2],R=o[y+4],T=Math.max(_,S,R),v=Math.min(_,S,R);T>.9&&v<.1&&(_<.2&&(o[y+0]+=1),S<.2&&(o[y+2]+=1),R<.2&&(o[y+4]+=1))}}function d(y){r.push(y.x,y.y,y.z)}function f(y,_){let S=y*3;_.x=e[S+0],_.y=e[S+1],_.z=e[S+2]}function g(){let y=new O,_=new O,S=new O,R=new O,T=new Ae,v=new Ae,b=new Ae;for(let I=0,A=0;I<r.length;I+=9,A+=6){y.set(r[I+0],r[I+1],r[I+2]),_.set(r[I+3],r[I+4],r[I+5]),S.set(r[I+6],r[I+7],r[I+8]),T.set(o[A+0],o[A+1]),v.set(o[A+2],o[A+3]),b.set(o[A+4],o[A+5]),R.copy(y).add(_).add(S).divideScalar(3);let F=m(R);M(T,A+0,y,F),M(v,A+2,_,F),M(b,A+4,S,F)}}function M(y,_,S,R){R<0&&y.x===1&&(o[_]=y.x-1),S.x===0&&S.z===0&&(o[_]=R/2/Math.PI+.5)}function m(y){return Math.atan2(y.z,-y.x)}function p(y){return Math.atan2(-y.y,Math.sqrt(y.x*y.x+y.z*y.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.vertices,e.indices,e.radius,e.detail)}},Si=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){yt("Curve: .getPoint() not implemented.")}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,s=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)n=this.getPoint(o/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),s=0,r=n.length,o;t?o=t:o=e*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),c=n[s]-o,c<0)a=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===o)return s/(r-1);let h=n[s],d=n[s+1]-h,f=(o-h)/d;return(s+f)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),l=t||(o.isVector2?new Ae:new O);return l.copy(a).sub(o).normalize(),l}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new O,s=[],r=[],o=[],a=new O,l=new ct;for(let f=0;f<=e;f++){let g=f/e;s[f]=this.getTangentAt(g,new O)}r[0]=new O,o[0]=new O;let c=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),d=Math.abs(s[0].z);h<=c&&(c=h,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let f=1;f<=e;f++){if(r[f]=r[f-1].clone(),o[f]=o[f-1].clone(),a.crossVectors(s[f-1],s[f]),a.length()>Number.EPSILON){a.normalize();let g=Math.acos(Ht(s[f-1].dot(s[f]),-1,1));r[f].applyMatrix4(l.makeRotationAxis(a,g))}o[f].crossVectors(s[f],r[f])}if(t===!0){let f=Math.acos(Ht(r[0].dot(r[e]),-1,1));f/=e,s[0].dot(a.crossVectors(r[0],r[e]))>0&&(f=-f);for(let g=1;g<=e;g++)r[g].applyMatrix4(l.makeRotationAxis(s[g],f*g)),o[g].crossVectors(s[g],r[g])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},uo=class extends Si{constructor(e=0,t=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(e,t=new Ae){let n=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+e*r,l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),d=l-this.aX,f=c-this.aY;l=d*h-f*u+this.aX,c=d*u+f*h+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},oc=class extends uo{constructor(e,t,n,s,r,o){super(e,t,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};ip=new O,sp=new O,mu=new sd,gu=new sd,xu=new sd,Qs=class extends Si{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new O){let n=t,s=this.points,r=s.length,o=(r-(this.closed?0:1))*e,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=s[(a-1)%r]:(sp.subVectors(s[0],s[1]).add(s[0]),c=sp);let u=s[a%r],d=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(ip.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=ip),this.curveType==="centripetal"||this.curveType==="chordal"){let f=this.curveType==="chordal"?.5:.25,g=Math.pow(c.distanceToSquared(u),f),M=Math.pow(u.distanceToSquared(d),f),m=Math.pow(d.distanceToSquared(h),f);M<1e-4&&(M=1),g<1e-4&&(g=M),m<1e-4&&(m=M),mu.initNonuniformCatmullRom(c.x,u.x,d.x,h.x,g,M,m),gu.initNonuniformCatmullRom(c.y,u.y,d.y,h.y,g,M,m),xu.initNonuniformCatmullRom(c.z,u.z,d.z,h.z,g,M,m)}else this.curveType==="catmullrom"&&(mu.initCatmullRom(c.x,u.x,d.x,h.x,this.tension),gu.initCatmullRom(c.y,u.y,d.y,h.y,this.tension),xu.initCatmullRom(c.z,u.z,d.z,h.z,this.tension));return n.set(mu.calc(l),gu.calc(l),xu.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new O().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};va=class extends Si{constructor(e=new Ae,t=new Ae,n=new Ae,s=new Ae){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new Ae){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ia(e,s.x,r.x,o.x,a.x),ia(e,s.y,r.y,o.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},ac=class extends Si{constructor(e=new O,t=new O,n=new O,s=new O){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new O){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ia(e,s.x,r.x,o.x,a.x),ia(e,s.y,r.y,o.y,a.y),ia(e,s.z,r.z,o.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},ya=class extends Si{constructor(e=new Ae,t=new Ae){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Ae){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Ae){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},lc=class extends Si{constructor(e=new O,t=new O){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new O){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new O){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},_a=class extends Si{constructor(e=new Ae,t=new Ae,n=new Ae){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Ae){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(na(e,s.x,r.x,o.x),na(e,s.y,r.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Ma=class extends Si{constructor(e=new O,t=new O,n=new O){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new O){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(na(e,s.x,r.x,o.x),na(e,s.y,r.y,o.y),na(e,s.z,r.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Sa=class extends Si{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Ae){let n=t,s=this.points,r=(s.length-1)*e,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],c=s[o],h=s[o>s.length-2?s.length-1:o+1],u=s[o>s.length-3?s.length-1:o+2];return n.set(rp(a,l.x,c.x,h.x,u.x),rp(a,l.y,c.y,h.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new Ae().fromArray(s))}return this}},cc=Object.freeze({__proto__:null,ArcCurve:oc,CatmullRomCurve3:Qs,CubicBezierCurve:va,CubicBezierCurve3:ac,EllipseCurve:uo,LineCurve:ya,LineCurve3:lc,QuadraticBezierCurve:_a,QuadraticBezierCurve3:Ma,SplineCurve:Sa}),hc=class extends Si{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new cc[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let o=s[r]-n,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let s=0,r=this.curves;s<r.length;s++){let o=r[s],a=o.isEllipseCurve?e*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?e*o.points.length:e,l=o.getPoints(a);for(let c=0;c<l.length;c++){let h=l[c];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(new cc[s.type]().fromJSON(s))}return this.cacheLengths=null,this}},ba=class extends hc{constructor(e){super(),this.type="Path",this.currentPoint=new Ae,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new ya(this.currentPoint.clone(),new Ae(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){let r=new _a(this.currentPoint.clone(),new Ae(e,t),new Ae(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,r,o){let a=new va(this.currentPoint.clone(),new Ae(e,t),new Ae(n,s),new Ae(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),n=new Sa(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,r,o){let a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+a,t+l,n,s,r,o),this}absarc(e,t,n,s,r,o){return this.absellipse(e,t,n,n,s,r,o),this}ellipse(e,t,n,s,r,o,a,l){let c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+c,t+h,n,s,r,o,a,l),this}absellipse(e,t,n,s,r,o,a,l){let c=new uo(e,t,n,s,r,o,a,l);if(this.curves.length>0){let u=c.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(c);let h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Xi=class extends ba{constructor(e){super(e),this.uuid=Ki(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(new ba().fromJSON(s))}return this}};Ru=class{static triangulate(e,t,n=2){return Tg(e,t,n)}},ji=class i{static area(e){let t=e.length,n=0;for(let s=t-1,r=0;r<t;s=r++)n+=e[s].x*e[r].y-e[r].x*e[s].y;return n*.5}static isClockWise(e){return i.area(e)<0}static triangulateShape(e,t){let n=[],s=[],r=[];ap(e),lp(n,e);let o=e.length;t.forEach(ap);for(let l=0;l<t.length;l++)s.push(o),o+=t[l].length,lp(n,t[l]);let a=Ru.triangulate(n,s);for(let l=0;l<a.length;l+=3)r.push(a.slice(l,l+3));return r}};yr=class i extends Qt{constructor(e=new Xi([new Ae(.5,.5),new Ae(-.5,.5),new Ae(-.5,-.5),new Ae(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,s=[],r=[];for(let a=0,l=e.length;a<l;a++){let c=e[a];o(c)}this.setAttribute("position",new Nt(s,3)),this.setAttribute("uv",new Nt(r,2)),this.computeVertexNormals();function o(a){let l=[],c=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,u=t.depth!==void 0?t.depth:1,d=t.bevelEnabled!==void 0?t.bevelEnabled:!0,f=t.bevelThickness!==void 0?t.bevelThickness:.2,g=t.bevelSize!==void 0?t.bevelSize:f-.1,M=t.bevelOffset!==void 0?t.bevelOffset:0,m=t.bevelSegments!==void 0?t.bevelSegments:3,p=t.extrudePath,y=t.UVGenerator!==void 0?t.UVGenerator:Gg,_,S=!1,R,T,v,b;if(p){_=p.getSpacedPoints(h),S=!0,d=!1;let Y=p.isCatmullRomCurve3?p.closed:!1;R=p.computeFrenetFrames(h,Y),T=new O,v=new O,b=new O}d||(m=0,f=0,g=0,M=0);let I=a.extractPoints(c),A=I.shape,F=I.holes;if(!ji.isClockWise(A)){A=A.reverse();for(let Y=0,Z=F.length;Y<Z;Y++){let x=F[Y];ji.isClockWise(x)&&(F[Y]=x.reverse())}}function G(Y){let x=10000000000000001e-36,Me=Y[0];for(let Ee=1;Ee<=Y.length;Ee++){let Je=Ee%Y.length,ze=Y[Je],$e=ze.x-Me.x,mt=ze.y-Me.y,et=$e*$e+mt*mt,W=Math.max(Math.abs(ze.x),Math.abs(ze.y),Math.abs(Me.x),Math.abs(Me.y)),St=x*W*W;if(et<=St){Y.splice(Je,1),Ee--;continue}Me=ze}}G(A),F.forEach(G);let U=F.length,X=A;for(let Y=0;Y<U;Y++){let Z=F[Y];A=A.concat(Z)}function J(Y,Z,x){return Z||wt("ExtrudeGeometry: vec does not exist"),Y.clone().addScaledVector(Z,x)}let $=A.length;function xe(Y,Z,x){let Me,Ee,Je,ze=Y.x-Z.x,$e=Y.y-Z.y,mt=x.x-Y.x,et=x.y-Y.y,W=ze*ze+$e*$e,St=ze*et-$e*mt;if(Math.abs(St)>Number.EPSILON){let st=Math.sqrt(W),dt=Math.sqrt(mt*mt+et*et),Ie=Z.x-$e/st,Rt=Z.y+ze/st,Xe=x.x-et/dt,at=x.y+mt/dt,B=((Xe-Ie)*et-(at-Rt)*mt)/(ze*et-$e*mt);Me=Ie+ze*B-Y.x,Ee=Rt+$e*B-Y.y;let w=Me*Me+Ee*Ee;if(w<=2)return new Ae(Me,Ee);Je=Math.sqrt(w/2)}else{let st=!1;ze>Number.EPSILON?mt>Number.EPSILON&&(st=!0):ze<-Number.EPSILON?mt<-Number.EPSILON&&(st=!0):Math.sign($e)===Math.sign(et)&&(st=!0),st?(Me=-$e,Ee=ze,Je=Math.sqrt(W)):(Me=ze,Ee=$e,Je=Math.sqrt(W/2))}return new Ae(Me/Je,Ee/Je)}let se=[];for(let Y=0,Z=X.length,x=Z-1,Me=Y+1;Y<Z;Y++,x++,Me++)x===Z&&(x=0),Me===Z&&(Me=0),se[Y]=xe(X[Y],X[x],X[Me]);let ye=[],fe,_e=se.concat();for(let Y=0,Z=U;Y<Z;Y++){let x=F[Y];fe=[];for(let Me=0,Ee=x.length,Je=Ee-1,ze=Me+1;Me<Ee;Me++,Je++,ze++)Je===Ee&&(Je=0),ze===Ee&&(ze=0),fe[Me]=xe(x[Me],x[Je],x[ze]);ye.push(fe),_e=_e.concat(fe)}let Be;if(m===0)Be=ji.triangulateShape(X,F);else{let Y=[],Z=[];for(let x=0;x<m;x++){let Me=x/m,Ee=f*Math.cos(Me*Math.PI/2),Je=g*Math.sin(Me*Math.PI/2)+M;for(let ze=0,$e=X.length;ze<$e;ze++){let mt=J(X[ze],se[ze],Je);Ue(mt.x,mt.y,-Ee),Me===0&&Y.push(mt)}for(let ze=0,$e=U;ze<$e;ze++){let mt=F[ze];fe=ye[ze];let et=[];for(let W=0,St=mt.length;W<St;W++){let st=J(mt[W],fe[W],Je);Ue(st.x,st.y,-Ee),Me===0&&et.push(st)}Me===0&&Z.push(et)}}Be=ji.triangulateShape(Y,Z)}let de=Be.length,we=g+M;for(let Y=0;Y<$;Y++){let Z=d?J(A[Y],_e[Y],we):A[Y];S?(v.copy(R.normals[0]).multiplyScalar(Z.x),T.copy(R.binormals[0]).multiplyScalar(Z.y),b.copy(_[0]).add(v).add(T),Ue(b.x,b.y,b.z)):Ue(Z.x,Z.y,0)}for(let Y=1;Y<=h;Y++)for(let Z=0;Z<$;Z++){let x=d?J(A[Z],_e[Z],we):A[Z];S?(v.copy(R.normals[Y]).multiplyScalar(x.x),T.copy(R.binormals[Y]).multiplyScalar(x.y),b.copy(_[Y]).add(v).add(T),Ue(b.x,b.y,b.z)):Ue(x.x,x.y,u/h*Y)}for(let Y=m-1;Y>=0;Y--){let Z=Y/m,x=f*Math.cos(Z*Math.PI/2),Me=g*Math.sin(Z*Math.PI/2)+M;for(let Ee=0,Je=X.length;Ee<Je;Ee++){let ze=J(X[Ee],se[Ee],Me);Ue(ze.x,ze.y,u+x)}for(let Ee=0,Je=F.length;Ee<Je;Ee++){let ze=F[Ee];fe=ye[Ee];for(let $e=0,mt=ze.length;$e<mt;$e++){let et=J(ze[$e],fe[$e],Me);S?Ue(et.x,et.y+_[h-1].y,_[h-1].x+x):Ue(et.x,et.y,u+x)}}}Le(),Ge();function Le(){let Y=s.length/3;if(d){let Z=0,x=$*Z;for(let Me=0;Me<de;Me++){let Ee=Be[Me];lt(Ee[2]+x,Ee[1]+x,Ee[0]+x)}Z=h+m*2,x=$*Z;for(let Me=0;Me<de;Me++){let Ee=Be[Me];lt(Ee[0]+x,Ee[1]+x,Ee[2]+x)}}else{for(let Z=0;Z<de;Z++){let x=Be[Z];lt(x[2],x[1],x[0])}for(let Z=0;Z<de;Z++){let x=Be[Z];lt(x[0]+$*h,x[1]+$*h,x[2]+$*h)}}n.addGroup(Y,s.length/3-Y,0)}function Ge(){let Y=s.length/3,Z=0;Pe(X,Z),Z+=X.length;for(let x=0,Me=F.length;x<Me;x++){let Ee=F[x];Pe(Ee,Z),Z+=Ee.length}n.addGroup(Y,s.length/3-Y,1)}function Pe(Y,Z){let x=Y.length;for(;--x>=0;){let Me=x,Ee=x-1;Ee<0&&(Ee=Y.length-1);for(let Je=0,ze=h+m*2;Je<ze;Je++){let $e=$*Je,mt=$*(Je+1),et=Z+Me+$e,W=Z+Ee+$e,St=Z+Ee+mt,st=Z+Me+mt;We(et,W,St,st)}}}function Ue(Y,Z,x){l.push(Y),l.push(Z),l.push(x)}function lt(Y,Z,x){ot(Y),ot(Z),ot(x);let Me=s.length/3,Ee=y.generateTopUV(n,s,Me-3,Me-2,Me-1);ue(Ee[0]),ue(Ee[1]),ue(Ee[2])}function We(Y,Z,x,Me){ot(Y),ot(Z),ot(Me),ot(Z),ot(x),ot(Me);let Ee=s.length/3,Je=y.generateSideWallUV(n,s,Ee-6,Ee-3,Ee-2,Ee-1);ue(Je[0]),ue(Je[1]),ue(Je[3]),ue(Je[1]),ue(Je[2]),ue(Je[3])}function ot(Y){s.push(l[Y*3+0]),s.push(l[Y*3+1]),s.push(l[Y*3+2])}function ue(Y){r.push(Y.x),r.push(Y.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return Vg(t,n,e)}static fromJSON(e,t){let n=[];for(let r=0,o=e.shapes.length;r<o;r++){let a=t[e.shapes[r]];n.push(a)}let s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new cc[s.type]().fromJSON(s)),new i(n,e.options)}},Gg={generateTopUV:function(i,e,t,n,s){let r=e[t*3],o=e[t*3+1],a=e[n*3],l=e[n*3+1],c=e[s*3],h=e[s*3+1];return[new Ae(r,o),new Ae(a,l),new Ae(c,h)]},generateSideWallUV:function(i,e,t,n,s,r){let o=e[t*3],a=e[t*3+1],l=e[t*3+2],c=e[n*3],h=e[n*3+1],u=e[n*3+2],d=e[s*3],f=e[s*3+1],g=e[s*3+2],M=e[r*3],m=e[r*3+1],p=e[r*3+2];return Math.abs(a-h)<Math.abs(o-c)?[new Ae(o,1-l),new Ae(c,1-u),new Ae(d,1-g),new Ae(M,1-p)]:[new Ae(a,1-l),new Ae(h,1-u),new Ae(f,1-g),new Ae(m,1-p)]}};_r=class i extends rc{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new i(e.radius,e.detail)}},Zt=class i extends Qt{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,o=t/2,a=Math.floor(n),l=Math.floor(s),c=a+1,h=l+1,u=e/a,d=t/l,f=[],g=[],M=[],m=[];for(let p=0;p<h;p++){let y=p*d-o;for(let _=0;_<c;_++){let S=_*u-r;g.push(S,-y,0),M.push(0,0,1),m.push(_/a),m.push(1-p/l)}}for(let p=0;p<l;p++)for(let y=0;y<a;y++){let _=y+c*p,S=y+c*(p+1),R=y+1+c*(p+1),T=y+1+c*p;f.push(_,S,T),f.push(S,R,T)}this.setIndex(f),this.setAttribute("position",new Nt(g,3)),this.setAttribute("normal",new Nt(M,3)),this.setAttribute("uv",new Nt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}},po=class i extends Qt{constructor(e=new Xi([new Ae(0,.5),new Ae(-.5,-.5),new Ae(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};let n=[],s=[],r=[],o=[],a=0,l=0;if(Array.isArray(e)===!1)c(e);else for(let h=0;h<e.length;h++)c(e[h]),this.addGroup(a,l,h),a+=l,l=0;this.setIndex(n),this.setAttribute("position",new Nt(s,3)),this.setAttribute("normal",new Nt(r,3)),this.setAttribute("uv",new Nt(o,2));function c(h){let u=s.length/3,d=h.extractPoints(t),f=d.shape,g=d.holes;ji.isClockWise(f)===!1&&(f=f.reverse());for(let m=0,p=g.length;m<p;m++){let y=g[m];ji.isClockWise(y)===!0&&(g[m]=y.reverse())}let M=ji.triangulateShape(f,g);for(let m=0,p=g.length;m<p;m++){let y=g[m];f=f.concat(y)}for(let m=0,p=f.length;m<p;m++){let y=f[m];s.push(y.x,y.y,0),r.push(0,0,1),o.push(y.x,y.y)}for(let m=0,p=M.length;m<p;m++){let y=M[m],_=y[0]+u,S=y[1]+u,R=y[2]+u;n.push(_,S,R),l+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes;return Wg(t,e)}static fromJSON(e,t){let n=[];for(let s=0,r=e.shapes.length;s<r;s++){let o=t[e.shapes[s]];n.push(o)}return new i(n,e.curveSegments)}};Mn=class i extends Qt{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let l=Math.min(o+a,Math.PI),c=0,h=[],u=new O,d=new O,f=[],g=[],M=[],m=[];for(let p=0;p<=n;p++){let y=[],_=p/n,S=o+_*a,R=e*Math.cos(S),T=Math.sqrt(e*e-R*R),v=0;p===0&&o===0?v=.5/t:p===n&&l===Math.PI&&(v=-.5/t);for(let b=0;b<=t;b++){let I=b/t,A=s+I*r;u.x=-T*Math.cos(A),u.y=R,u.z=T*Math.sin(A),g.push(u.x,u.y,u.z),d.copy(u).normalize(),M.push(d.x,d.y,d.z),m.push(I+v,1-_),y.push(c++)}h.push(y)}for(let p=0;p<n;p++)for(let y=0;y<t;y++){let _=h[p][y+1],S=h[p][y],R=h[p+1][y],T=h[p+1][y+1];(p!==0||o>0)&&f.push(_,S,T),(p!==n-1||l<Math.PI)&&f.push(S,R,T)}this.setIndex(f),this.setAttribute("position",new Nt(g,3)),this.setAttribute("normal",new Nt(M,3)),this.setAttribute("uv",new Nt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}},Rs=class i extends Qt{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,o=0,a=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:o,thetaLength:a},n=Math.floor(n),s=Math.floor(s);let l=[],c=[],h=[],u=[],d=new O,f=new O,g=new O;for(let M=0;M<=n;M++){let m=o+M/n*a;for(let p=0;p<=s;p++){let y=p/s*r;f.x=(e+t*Math.cos(m))*Math.cos(y),f.y=(e+t*Math.cos(m))*Math.sin(y),f.z=t*Math.sin(m),c.push(f.x,f.y,f.z),d.x=e*Math.cos(y),d.y=e*Math.sin(y),g.subVectors(f,d).normalize(),h.push(g.x,g.y,g.z),u.push(p/s),u.push(M/n)}}for(let M=1;M<=n;M++)for(let m=1;m<=s;m++){let p=(s+1)*M+m-1,y=(s+1)*(M-1)+m-1,_=(s+1)*(M-1)+m,S=(s+1)*M+m;l.push(p,y,S),l.push(y,_,S)}this.setIndex(l),this.setAttribute("position",new Nt(c,3)),this.setAttribute("normal",new Nt(h,3)),this.setAttribute("uv",new Nt(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}},Mr=class i extends Qt{constructor(e=new Ma(new O(-1,-1,0),new O(-1,1,0),new O(1,1,0)),t=64,n=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:s,closed:r};let o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new O,l=new O,c=new Ae,h=new O,u=[],d=[],f=[],g=[];M(),this.setIndex(g),this.setAttribute("position",new Nt(u,3)),this.setAttribute("normal",new Nt(d,3)),this.setAttribute("uv",new Nt(f,2));function M(){for(let _=0;_<t;_++)m(_);m(r===!1?t:0),y(),p()}function m(_){h=e.getPointAt(_/t,h);let S=o.normals[_],R=o.binormals[_];for(let T=0;T<=s;T++){let v=T/s*Math.PI*2,b=Math.sin(v),I=-Math.cos(v);l.x=I*S.x+b*R.x,l.y=I*S.y+b*R.y,l.z=I*S.z+b*R.z,l.normalize(),d.push(l.x,l.y,l.z),a.x=h.x+n*l.x,a.y=h.y+n*l.y,a.z=h.z+n*l.z,u.push(a.x,a.y,a.z)}}function p(){for(let _=1;_<=t;_++)for(let S=1;S<=s;S++){let R=(s+1)*(_-1)+(S-1),T=(s+1)*_+(S-1),v=(s+1)*_+S,b=(s+1)*(_-1)+S;g.push(R,T,b),g.push(T,v,b)}}function y(){for(let _=0;_<=t;_++)for(let S=0;S<=s;S++)c.x=_/t,c.y=S/s,f.push(c.x,c.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new i(new cc[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}};ii={clone:Rr,merge:ai},qg=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Yg=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,un=class extends ni{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=qg,this.fragmentShader=Yg,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Rr(e.uniforms),this.uniformsGroups=Xg(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new Ze().setHex(s.value);break;case"v2":this.uniforms[n].value=new Ae().fromArray(s.value);break;case"v3":this.uniforms[n].value=new O().fromArray(s.value);break;case"v4":this.uniforms[n].value=new ln().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Lt().fromArray(s.value);break;case"m4":this.uniforms[n].value=new ct().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},mo=class extends un{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},gn=class extends ni{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Ze(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ze(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=To,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},tn=class extends gn{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Ae(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Ht(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new Ze(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new Ze(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new Ze(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return dr('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){dr('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},Aa=class extends ni{constructor(e){super(),this.isMeshNormalMaterial=!0,this.type="MeshNormalMaterial",this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=To,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.flatShading=!1,this.setValues(e)}copy(e){return super.copy(e),this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.flatShading=e.flatShading,this}},Ra=class extends ni{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new Ze(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ze(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=To,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pi,this.combine=bc,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},uc=class extends ni{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Hp,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},dc=class extends ni{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};ss=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<s)){for(let a=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=t[++n],e<s)break e}o=t.length;break t}if(!(e>=r)){let a=t[1];e<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){let a=n+o>>>1;e<t[a]?o=a:n=a+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},fc=class extends ss{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Su,endingEnd:Su}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,o=e+1,a=s[r],l=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case bu:r=e,a=2*t-n;break;case Eu:r=s.length-2,a=t+s[r]-s[r+1];break;default:r=e,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case bu:o=e,l=2*n-t;break;case Eu:o=1,l=n+s[1]-s[0];break;default:o=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-a),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,g=(n-t)/(s-t),M=g*g,m=M*g,p=-d*m+2*d*M-d*g,y=(1+d)*m+(-1.5-2*d)*M+(-.5+d)*g+1,_=(-1-f)*m+(1.5+f)*M+.5*g,S=f*m-f*M;for(let R=0;R!==a;++R)r[R]=p*o[h+R]+y*o[c+R]+_*o[l+R]+S*o[u+R];return r}},pc=class extends ss{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=(n-t)/(s-t),u=1-h;for(let d=0;d!==a;++d)r[d]=o[c+d]*u+o[l+d]*h;return r}},mc=class extends ss{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},gc=class extends ss{interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this.inTangents,u=this.outTangents;if(!h||!u){let g=(n-t)/(s-t),M=1-g;for(let m=0;m!==a;++m)r[m]=o[c+m]*M+o[l+m]*g;return r}let d=a*2,f=e-1;for(let g=0;g!==a;++g){let M=o[c+g],m=o[l+g],p=f*d+g*2,y=u[p],_=u[p+1],S=e*d+g*2,R=h[S],T=h[S+1],v=Jg(n,t,y,R,s);r[g]=rm(v,M,_,T,m)}return r}};gi=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=$s(t,this.TimeBufferType),this.values=$s(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:$s(e.times,Array),values:$s(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),Qo(e.settings)&&(n.settings={inTangents:$s(e.settings.inTangents,Array),outTangents:$s(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new mc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new pc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new fc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new gc(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case fr:t=this.InterpolantFactoryMethodDiscrete;break;case pr:t=this.InterpolantFactoryMethodLinear;break;case Wl:t=this.InterpolantFactoryMethodSmooth;break;case Mu:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return yt("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return fr;case this.InterpolantFactoryMethodLinear:return pr;case this.InterpolantFactoryMethodSmooth:return Wl;case this.InterpolantFactoryMethodBezier:return Mu}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;Qo(this.settings)&&(up(this.settings.inTangents,e),up(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;Qo(this.settings)&&(dp(this.settings.inTangents,e),dp(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(wt("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(wt("KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){wt("KeyframeTrack: Time is not a valid number.",this,a,l),e=!1;break}if(o!==null&&o>l){wt("KeyframeTrack: Out of order keys.",this,a,l,o),e=!1;break}o=l}if(s!==void 0&&U0(s))for(let a=0,l=s.length;a!==l;++a){let c=s[a];if(isNaN(c)){wt("KeyframeTrack: Value is not a valid number.",this,a,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Wl,r=e.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=e[a],h=e[a+1];if(c!==h&&(a!==1||c!==e[0]))if(s)l=!0;else{let u=a*n,d=u-n,f=u+n;for(let g=0;g!==n;++g){let M=t[u+g];if(M!==t[d+g]||M!==t[f+g]){l=!0;break}}}if(l){if(a!==o){e[o]=e[a];let u=a*n,d=o*n;for(let f=0;f!==n;++f)t[d+f]=t[u+f]}++o}}if(r>0){e[o]=e[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)t[l+c]=t[a+c];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,Qo(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};gi.prototype.ValueTypeName="";gi.prototype.TimeBufferType=Float32Array;gi.prototype.ValueBufferType=Float32Array;gi.prototype.DefaultInterpolation=pr;Cs=class extends gi{constructor(e,t,n){super(e,t,n)}};Cs.prototype.ValueTypeName="bool";Cs.prototype.ValueBufferType=Array;Cs.prototype.DefaultInterpolation=fr;Cs.prototype.InterpolantFactoryMethodLinear=void 0;Cs.prototype.InterpolantFactoryMethodSmooth=void 0;Ca=class extends gi{constructor(e,t,n,s){super(e,t,n,s)}};Ca.prototype.ValueTypeName="color";Ps=class extends gi{constructor(e,t,n,s){super(e,t,n,s)}};Ps.prototype.ValueTypeName="number";xc=class extends ss{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-t)/(s-t),c=e*a;for(let h=c+a;c!==h;c+=4)_n.slerpFlat(r,0,o,c-a,o,c,l);return r}},Is=class extends gi{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new xc(this.times,this.values,this.getValueSize(),e)}};Is.prototype.ValueTypeName="quaternion";Is.prototype.InterpolantFactoryMethodSmooth=void 0;Ls=class extends gi{constructor(e,t,n){super(e,t,n)}};Ls.prototype.ValueTypeName="string";Ls.prototype.ValueBufferType=Array;Ls.prototype.DefaultInterpolation=fr;Ls.prototype.InterpolantFactoryMethodLinear=void 0;Ls.prototype.InterpolantFactoryMethodSmooth=void 0;er=class extends gi{constructor(e,t,n,s){super(e,t,n,s)}};er.prototype.ValueTypeName="vector";Pa=class{constructor(e="",t=-1,n=[],s=zp){this.name=e,this.tracks=n,this.duration=t,this.blendMode=s,this.uuid=Ki(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){let t=[],n=e.tracks,s=1/(e.fps||1);for(let o=0,a=n.length;o!==a;++o)t.push(Qg(n[o]).scale(s));let r=new this(e.name,e.duration,t,e.blendMode);return r.uuid=e.uuid,r.userData=JSON.parse(e.userData||"{}"),r}static toJSON(e){let t=[],n=e.tracks,s={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let r=0,o=n.length;r!==o;++r)t.push(gi.toJSON(n[r]));return s}static CreateFromMorphTargetSequence(e,t,n,s){let r=t.length,o=[];for(let a=0;a<r;a++){let l=[],c=[];l.push((a+r-1)%r,a,(a+1)%r),c.push(0,1,0);let h=Kg(l);l=hp(l,1,h),c=hp(c,1,h),!s&&l[0]===0&&(l.push(r),c.push(c[0])),o.push(new Ps(".morphTargetInfluences["+t[a].name+"]",l,c).scale(1/n))}return new this(e,-1,o)}static findByName(e,t){let n=e;if(!Array.isArray(e)){let s=e;n=s.geometry&&s.geometry.animations||s.animations}for(let s=0;s<n.length;s++)if(n[s].name===t)return n[s];return null}static CreateClipsFromMorphTargetSequences(e,t,n){let s={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,l=e.length;a<l;a++){let c=e[a],h=c.name.match(r);if(h&&h.length>1){let u=h[1],d=s[u];d||(s[u]=d=[]),d.push(c)}}let o=[];for(let a in s)o.push(this.CreateFromMorphTargetSequence(a,s[a],t,n));return o}resetDuration(){let e=this.tracks,t=0;for(let n=0,s=e.length;n!==s;++n){let r=this.tracks[n];t=Math.max(t,r.times[r.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e=e&&this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){let e=[];for(let n=0;n<this.tracks.length;n++)e.push(this.tracks[n].clone());let t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}};Qi={enabled:!1,files:{},add:function(i,e){this.enabled!==!1&&(fp(i)||(this.files[i]=e))},get:function(i){if(this.enabled!==!1&&!fp(i))return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}};vc=class{constructor(e,t,n){let s=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){let u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=c.length;u<d;u+=2){let f=c[u],g=c[u+1];if(f.global&&(f.lastIndex=0),f.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},om=new vc,rs=class{constructor(e){this.manager=e!==void 0?e:om,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};rs.DEFAULT_MATERIAL_NAME="__DEFAULT";Ms={},Cu=class extends Error{constructor(e,t){super(e),this.response=t}},go=class extends rs{constructor(e){super(e),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=Qi.get(`file:${e}`);if(r!==void 0){this.manager.itemStart(e),setTimeout(()=>{t&&t(r),this.manager.itemEnd(e)},0);return}if(Ms[e]!==void 0){Ms[e].push({onLoad:t,onProgress:n,onError:s});return}Ms[e]=[],Ms[e].push({onLoad:t,onProgress:n,onError:s});let o=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),a=this.mimeType,l=this.responseType;fetch(o).then(c=>{if(c.status===200||c.status===0){if(c.status===0&&yt("FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||c.body===void 0||c.body.getReader===void 0)return c;let h=Ms[e],u=c.body.getReader(),d=c.headers.get("X-File-Size")||c.headers.get("Content-Length"),f=d?parseInt(d):0,g=f!==0,M=0,m=new ReadableStream({start(p){y();function y(){u.read().then(({done:_,value:S})=>{if(_)p.close();else{M+=S.byteLength;let R=new ProgressEvent("progress",{lengthComputable:g,loaded:M,total:f});for(let T=0,v=h.length;T<v;T++){let b=h[T];b.onProgress&&b.onProgress(R)}p.enqueue(S),y()}},_=>{p.error(_)})}}});return new Response(m)}else throw new Cu(`fetch for "${c.url}" responded with ${c.status}: ${c.statusText}`,c)}).then(c=>{switch(l){case"arraybuffer":return c.arrayBuffer();case"blob":return c.blob();case"document":return c.text().then(h=>new DOMParser().parseFromString(h,a));case"json":return c.json();default:if(a==="")return c.text();{let u=/charset="?([^;"\s]*)"?/i.exec(a),d=u&&u[1]?u[1].toLowerCase():void 0,f=new TextDecoder(d);return c.arrayBuffer().then(g=>f.decode(g))}}}).then(c=>{Qi.add(`file:${e}`,c);let h=Ms[e];delete Ms[e];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onLoad&&f.onLoad(c)}}).catch(c=>{let h=Ms[e];if(h===void 0)throw this.manager.itemError(e),c;delete Ms[e];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onError&&f.onError(c)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},Jr=new WeakMap,yc=class extends rs{constructor(e){super(e)}load(e,t,n,s){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=Qi.get(`image:${e}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(e),setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);else{let u=Jr.get(o);u===void 0&&(u=[],Jr.set(o,u)),u.push({onLoad:t,onError:s})}return o}let a=so("img");function l(){h(),t&&t(this);let u=Jr.get(this)||[];for(let d=0;d<u.length;d++){let f=u[d];f.onLoad&&f.onLoad(this)}Jr.delete(this),r.manager.itemEnd(e)}function c(u){h(),s&&s(u),Qi.remove(`image:${e}`);let d=Jr.get(this)||[];for(let f=0;f<d.length;f++){let g=d[f];g.onError&&g.onError(u)}Jr.delete(this),r.manager.itemError(e),r.manager.itemEnd(e)}function h(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),Qi.add(`image:${e}`,a),r.manager.itemStart(e),a.fetchPriority=this.priority,a.src=e,a}},Ia=class extends rs{constructor(e){super(e)}load(e,t,n,s){let r=new Kn,o=new yc(this.manager);return o.setPriority(this.priority),o.setCache(this.cache),o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(e,function(a){r.image=a,r.needsUpdate=!0,t!==void 0&&t(r)},n,s),r}},tr=class extends cn{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Ze(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},La=class extends tr{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ze(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},vu=new ct,pp=new O,mp=new O,xo=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ae(512,512),this.mapType=oi,this.map=null,this.mapPass=null,this.matrix=new ct,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new js,this._frameExtents=new Ae(1,1),this._viewportCount=1,this._viewports=[new ln(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;pp.setFromMatrixPosition(e.matrixWorld),t.position.copy(pp),mp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(mp),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){vu.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(vu,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,o=s?s.z/r.x:1,a=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===io||e.reversedDepth?t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,1,0,0,0,0,1):t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,.5,.5,0,0,0,1),t.multiply(vu)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Gl=new O,Vl=new _n,Ji=new O,Da=class extends cn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ct,this.projectionMatrix=new ct,this.projectionMatrixInverse=new ct,this.coordinateSystem=Ri,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Gl,Vl,Ji),Ji.x===1&&Ji.y===1&&Ji.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Gl,Vl,Ji.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Gl,Vl,Ji),Ji.x===1&&Ji.y===1&&Ji.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Gl,Vl,Ji.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Ks=new O,gp=new Ae,xp=new Ae,qn=class extends Da{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=mr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(ea*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return mr*2*Math.atan(Math.tan(ea*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Ks.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Ks.x,Ks.y).multiplyScalar(-e/Ks.z),Ks.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Ks.x,Ks.y).multiplyScalar(-e/Ks.z)}getViewSize(e,t){return this.getViewBounds(e,gp,xp),t.subVectors(xp,gp)}setViewOffset(e,t,n,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(ea*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,t-=o.offsetY*n/c,s*=o.width/l,n*=o.height/c}let a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Pu=class extends xo{constructor(){super(new qn(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=mr*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},Ds=class extends tr{constructor(e,t,n=0,s=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.target=new cn,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new Pu}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},Iu=class extends xo{constructor(){super(new qn(90,1,.5,500)),this.isPointLightShadow=!0}},Sn=class extends tr{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new Iu}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},Ns=class extends Da{constructor(e=-1,t=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,o=n+e,a=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Lu=class extends xo{constructor(){super(new Ns(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},nr=class extends tr{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.target=new cn,this.shadow=new Lu}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},Na=class extends tr{constructor(e,t,n=10,s=10){super(e,t),this.isRectAreaLight=!0,this.type="RectAreaLight",this.width=n,this.height=s}get power(){return this.intensity*this.width*this.height*Math.PI}set power(e){this.intensity=e/(this.width*this.height*Math.PI)}copy(e){return super.copy(e),this.width=e.width,this.height=e.height,this}toJSON(e){let t=super.toJSON(e);return t.object.width=this.width,t.object.height=this.height,t}},Us=class{static extractUrlBase(e){let t=e.lastIndexOf("/");return t===-1?"./":e.slice(0,t+1)}static resolveURL(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}},yu=new WeakMap,Ua=class extends rs{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&yt("ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&yt("ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=Qi.get(`image-bitmap:${e}`);if(o!==void 0){if(r.manager.itemStart(e),o.then){o.then(c=>{yu.has(o)===!0?(s&&s(yu.get(o)),r.manager.itemError(e),r.manager.itemEnd(e)):(t&&t(c),r.manager.itemEnd(e))});return}setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);return}let a={};a.credentials=this.withCredentials||this.crossOrigin!=="anonymous"?"include":"same-origin",a.headers=this.requestHeader,a.priority=this.priority,a.cache=this.cache,a.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let l=fetch(e,a).then(function(c){return c.blob()}).then(function(c){return createImageBitmap(c,Object.assign({},r.options,{colorSpaceConversion:"none"}))}).then(function(c){return Qi.add(`image-bitmap:${e}`,c),t&&t(c),r.manager.itemEnd(e),c}).catch(function(c){s&&s(c),yu.set(l,c),Qi.remove(`image-bitmap:${e}`),r.manager.itemError(e),r.manager.itemEnd(e)});Qi.add(`image-bitmap:${e}`,l),r.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},jr=-90,Qr=1,vo=class extends cn{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new qn(jr,Qr,e,t);s.layers=this.layers,this.add(s);let r=new qn(jr,Qr,e,t);r.layers=this.layers,this.add(r);let o=new qn(jr,Qr,e,t);o.layers=this.layers,this.add(o);let a=new qn(jr,Qr,e,t);a.layers=this.layers,this.add(a);let l=new qn(jr,Qr,e,t);l.layers=this.layers,this.add(l);let c=new qn(jr,Qr,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,o,a,l]=t;for(let c of t)this.remove(c);if(e===Ri)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===io)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,h]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;let M=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let m=!1;e.isWebGLRenderer===!0?m=e.state.buffers.depth.getReversed():m=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,2,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,3,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=M,e.setRenderTarget(n,5,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,d,f),e.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},_c=class extends qn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},Fa=class{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=ex.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}};od="\\[\\]\\.:\\/",tx=new RegExp("["+od+"]","g"),ad="[^"+od+"]",nx="[^"+od.replace("\\.","")+"]",ix=/((?:WC+[\/:])*)/.source.replace("WC",ad),sx=/(WCOD+)?/.source.replace("WCOD",nx),rx=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",ad),ox=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",ad),ax=new RegExp("^"+ix+sx+rx+ox+"$"),lx=["material","materials","bones","map"],Du=class{constructor(e,t,n){let s=n||mn.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},mn=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(tx,"")}static parseTrackName(e){let t=ax.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);lx.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===t||a.uuid===t)return a;let l=n(a.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){yt("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){wt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){wt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){wt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){wt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){wt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){wt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){wt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let o=e[s];if(o===void 0){let c=t.nodeName;wt("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){wt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){wt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};mn.Composite=Du;mn.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};mn.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};mn.prototype.GetterByBindingType=[mn.prototype._getValue_direct,mn.prototype._getValue_array,mn.prototype._getValue_arrayElement,mn.prototype._getValue_toArray];mn.prototype.SetterByBindingTypeAndVersioning=[[mn.prototype._setValue_direct,mn.prototype._setValue_direct_setNeedsUpdate,mn.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[mn.prototype._setValue_array,mn.prototype._setValue_array_setNeedsUpdate,mn.prototype._setValue_array_setMatrixWorldNeedsUpdate],[mn.prototype._setValue_arrayElement,mn.prototype._setValue_arrayElement_setNeedsUpdate,mn.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[mn.prototype._setValue_fromArray,mn.prototype._setValue_fromArray_setNeedsUpdate,mn.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];N1=new Float32Array(1),vp=new ct,Sr=class{constructor(e,t,n=0,s=1/0){this.ray=new Js(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new ao,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):wt("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return vp.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(vp),this}intersectObject(e,t=!0,n=[]){return Nu(e,this,n,t),n.sort(yp),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)Nu(e[s],this,n,t);return n.sort(yp),n}};Uu=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Mc}}));typeof window<"u"&&(window.__THREE__?yt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Mc)});function Rm(){let i=null,e=!1,t=null,n=null;function s(r,o){n=i.requestAnimationFrame(s),t(r,o)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function hx(i){let e=new WeakMap;function t(a,l){let c=a.array,h=a.usage,u=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,h),a.onUploadCallback();let f;if(c instanceof Float32Array)f=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)f=i.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)f=i.SHORT;else if(c instanceof Uint32Array)f=i.UNSIGNED_INT;else if(c instanceof Int32Array)f=i.INT;else if(c instanceof Int8Array)f=i.BYTE;else if(c instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:f,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,l,c){let h=l.array,u=l.updateRanges;if(i.bindBuffer(c,a),u.length===0)i.bufferSubData(c,0,h);else{u.sort((f,g)=>f.start-g.start);let d=0;for(let f=1;f<u.length;f++){let g=u[d],M=u[f];M.start<=g.start+g.count+1?g.count=Math.max(g.count,M.start+M.count-g.start):(++d,u[d]=M)}u.length=d+1;for(let f=0,g=u.length;f<g;f++){let M=u[f];i.bufferSubData(c,M.start*h.BYTES_PER_ELEMENT,h,M.start,M.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=e.get(a);l&&(i.deleteBuffer(l.buffer),e.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=e.get(a);(!h||h.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let c=e.get(a);if(c===void 0)e.set(a,t(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}function Xy(i,e,t,n,s,r){let o=new Ze(0),a=s===!0?0:1,l,c,h=null,u=0,d=null;function f(y){let _=y.isScene===!0?y.background:null;if(_&&_.isTexture){let S=y.backgroundBlurriness>0;_=e.get(_,S)}return _}function g(y){let _=!1,S=f(y);S===null?m(o,a):S&&S.isColor&&(m(S,1),_=!0);let R=i.xr.getEnvironmentBlendMode();R==="additive"?t.buffers.color.setClear(0,0,0,1,r):R==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||_)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function M(y,_){let S=f(_);S&&S.isCubeTexture?(c===void 0&&(c=new ve(new _t(1,1,1),new un({name:"BackgroundCubeMaterial",uniforms:Rr(cs.backgroundCube.uniforms),vertexShader:cs.backgroundCube.vertexShader,fragmentShader:cs.backgroundCube.fragmentShader,side:Ln,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(R,T,v){this.matrixWorld.copyPosition(v.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=S,c.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(Wy.makeRotationFromEuler(_.backgroundRotation)).transpose(),S.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Cm),c.material.toneMapped=Bt.getTransfer(S.colorSpace)!==sn,(h!==S||u!==S.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,h=S,u=S.version,d=i.toneMapping),c.layers.enableAll(),y.unshift(c,c.geometry,c.material,0,0,null)):S&&S.isTexture&&(l===void 0&&(l=new ve(new Zt(2,2),new un({name:"BackgroundMaterial",uniforms:Rr(cs.background.uniforms),vertexShader:cs.background.vertexShader,fragmentShader:cs.background.fragmentShader,side:os,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=S,l.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,l.material.toneMapped=Bt.getTransfer(S.colorSpace)!==sn,S.matrixAutoUpdate===!0&&S.updateMatrix(),l.material.uniforms.uvTransform.value.copy(S.matrix),(h!==S||u!==S.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,h=S,u=S.version,d=i.toneMapping),l.layers.enableAll(),y.unshift(l,l.geometry,l.material,0,0,null))}function m(y,_){y.getRGB(dh,rd(i)),t.buffers.color.setClear(dh.r,dh.g,dh.b,_,r)}function p(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return o},setClearColor:function(y,_=1){o.set(y),a=_,m(o,a)},getClearAlpha:function(){return a},setClearAlpha:function(y){a=y,m(o,a)},render:g,addToRenderList:M,dispose:p}}function qy(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,o=!1;function a(F,L,G,U,X){let J=!1,$=u(F,U,G,L);r!==$&&(r=$,c(r.object)),J=f(F,U,G,X),J&&g(F,U,G,X),X!==null&&e.update(X,i.ELEMENT_ARRAY_BUFFER),(J||o)&&(o=!1,S(F,L,G,U),X!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(X).buffer))}function l(){return i.createVertexArray()}function c(F){return i.bindVertexArray(F)}function h(F){return i.deleteVertexArray(F)}function u(F,L,G,U){let X=U.wireframe===!0,J=n[L.id];J===void 0&&(J={},n[L.id]=J);let $=F.isInstancedMesh===!0?F.id:0,xe=J[$];xe===void 0&&(xe={},J[$]=xe);let se=xe[G.id];se===void 0&&(se={},xe[G.id]=se);let ye=se[X];return ye===void 0&&(ye=d(l()),se[X]=ye),ye}function d(F){let L=[],G=[],U=[];for(let X=0;X<t;X++)L[X]=0,G[X]=0,U[X]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:L,enabledAttributes:G,attributeDivisors:U,object:F,attributes:{},index:null}}function f(F,L,G,U){let X=r.attributes,J=L.attributes,$=0,xe=G.getAttributes();for(let se in xe)if(xe[se].location>=0){let fe=X[se],_e=J[se];if(_e===void 0&&(se==="instanceMatrix"&&F.instanceMatrix&&(_e=F.instanceMatrix),se==="instanceColor"&&F.instanceColor&&(_e=F.instanceColor)),fe===void 0||fe.attribute!==_e||_e&&fe.data!==_e.data)return!0;$++}return r.attributesNum!==$||r.index!==U}function g(F,L,G,U){let X={},J=L.attributes,$=0,xe=G.getAttributes();for(let se in xe)if(xe[se].location>=0){let fe=J[se];fe===void 0&&(se==="instanceMatrix"&&F.instanceMatrix&&(fe=F.instanceMatrix),se==="instanceColor"&&F.instanceColor&&(fe=F.instanceColor));let _e={};_e.attribute=fe,fe&&fe.data&&(_e.data=fe.data),X[se]=_e,$++}r.attributes=X,r.attributesNum=$,r.index=U}function M(){let F=r.newAttributes;for(let L=0,G=F.length;L<G;L++)F[L]=0}function m(F){p(F,0)}function p(F,L){let G=r.newAttributes,U=r.enabledAttributes,X=r.attributeDivisors;G[F]=1,U[F]===0&&(i.enableVertexAttribArray(F),U[F]=1),X[F]!==L&&(i.vertexAttribDivisor(F,L),X[F]=L)}function y(){let F=r.newAttributes,L=r.enabledAttributes;for(let G=0,U=L.length;G<U;G++)L[G]!==F[G]&&(i.disableVertexAttribArray(G),L[G]=0)}function _(F,L,G,U,X,J,$){$===!0?i.vertexAttribIPointer(F,L,G,X,J):i.vertexAttribPointer(F,L,G,U,X,J)}function S(F,L,G,U){M();let X=U.attributes,J=G.getAttributes(),$=L.defaultAttributeValues;for(let xe in J){let se=J[xe];if(se.location>=0){let ye=X[xe];if(ye===void 0&&(xe==="instanceMatrix"&&F.instanceMatrix&&(ye=F.instanceMatrix),xe==="instanceColor"&&F.instanceColor&&(ye=F.instanceColor)),ye!==void 0){let fe=ye.normalized,_e=ye.itemSize,Be=e.get(ye);if(Be===void 0)continue;let de=Be.buffer,we=Be.type,Le=Be.bytesPerElement,Ge=we===i.INT||we===i.UNSIGNED_INT||ye.gpuType===Ac;if(ye.isInterleavedBufferAttribute){let Pe=ye.data,Ue=Pe.isInterleavedBuffer===!0?Pe.stride:Pe.itemSize,lt=ye.offset;if(Pe.isInstancedInterleavedBuffer||Pe.isInstancedBufferAttribute){for(let We=0;We<se.locationSize;We++)p(se.location+We,Pe.meshPerAttribute);F.isInstancedMesh!==!0&&U._maxInstanceCount===void 0&&(U._maxInstanceCount=Pe.meshPerAttribute*Pe.count)}else for(let We=0;We<se.locationSize;We++)m(se.location+We);i.bindBuffer(i.ARRAY_BUFFER,de);for(let We=0;We<se.locationSize;We++)_(se.location+We,_e/se.locationSize,we,fe,Ue*Le,(lt+_e/se.locationSize*We)*Le,Ge)}else{if(ye.isInstancedBufferAttribute){for(let Pe=0;Pe<se.locationSize;Pe++)p(se.location+Pe,ye.meshPerAttribute);F.isInstancedMesh!==!0&&U._maxInstanceCount===void 0&&(U._maxInstanceCount=ye.meshPerAttribute*ye.count)}else for(let Pe=0;Pe<se.locationSize;Pe++)m(se.location+Pe);i.bindBuffer(i.ARRAY_BUFFER,de);for(let Pe=0;Pe<se.locationSize;Pe++)_(se.location+Pe,_e/se.locationSize,we,fe,_e*Le,_e/se.locationSize*Pe*Le,Ge)}}else if($!==void 0){let fe=$[xe];if(fe!==void 0)switch(fe.length){case 2:i.vertexAttrib2fv(se.location,fe);break;case 3:i.vertexAttrib3fv(se.location,fe);break;case 4:i.vertexAttrib4fv(se.location,fe);break;default:i.vertexAttrib1fv(se.location,fe)}}}}y()}function R(){I();for(let F in n){let L=n[F];for(let G in L){let U=L[G];for(let X in U){let J=U[X];for(let $ in J)h(J[$].object),delete J[$];delete U[X]}}delete n[F]}}function T(F){if(n[F.id]===void 0)return;let L=n[F.id];for(let G in L){let U=L[G];for(let X in U){let J=U[X];for(let $ in J)h(J[$].object),delete J[$];delete U[X]}}delete n[F.id]}function v(F){for(let L in n){let G=n[L];for(let U in G){let X=G[U];if(X[F.id]===void 0)continue;let J=X[F.id];for(let $ in J)h(J[$].object),delete J[$];delete X[F.id]}}}function b(F){for(let L in n){let G=n[L],U=F.isInstancedMesh===!0?F.id:0,X=G[U];if(X!==void 0){for(let J in X){let $=X[J];for(let xe in $)h($[xe].object),delete $[xe];delete X[J]}delete G[U],Object.keys(G).length===0&&delete n[L]}}}function I(){A(),o=!0,r!==s&&(r=s,c(r.object))}function A(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:I,resetDefaultState:A,dispose:R,releaseStatesOfGeometry:T,releaseStatesOfObject:b,releaseStatesOfProgram:v,initAttributes:M,enableAttribute:m,disableUnusedAttributes:y}}function Yy(i,e,t){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),t.update(c,n,1)}function o(l,c,h){h!==0&&(i.drawArraysInstanced(n,l,c,h),t.update(c,n,h))}function a(l,c,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let d=0;for(let f=0;f<h;f++)d+=c[f];t.update(d,n,1)}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a}function Ky(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let v=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(v.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(v){return!(v!==xi&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(v){let b=v===kn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(v!==oi&&v!==bi&&!b&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(v){if(v==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";v="mediump"}return v==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(yt("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let u=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),d=t.logarithmicDepthBuffer===!0&&u===!1;t.reversedDepthBuffer===!0&&u===!1&&yt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&u===!0&&yt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),M=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),y=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),_=i.getParameter(i.MAX_VARYING_VECTORS),S=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),R=i.getParameter(i.MAX_SAMPLES),T=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:u,maxTextures:f,maxVertexTextures:g,maxTextureSize:M,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:y,maxVaryings:_,maxFragmentUniforms:S,maxSamples:R,samples:T}}function $y(i){let e=this,t=null,n=0,s=!1,r=!1,o=new Hi,a=new Lt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){let f=u.length!==0||d||n!==0||s;return s=d,n=u.length,f},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){t=h(u,d,0)},this.setState=function(u,d,f){let g=u.clippingPlanes,M=u.clipIntersection,m=u.clipShadows,p=i.get(u);if(!s||g===null||g.length===0||r&&!m)r?h(null):c();else{let y=r?0:n,_=y*4,S=p.clippingState||null;l.value=S,S=h(g,d,_,f);for(let R=0;R!==_;++R)S[R]=t[R];p.clippingState=S,this.numIntersection=M?this.numPlanes:0,this.numPlanes+=y}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(u,d,f,g){let M=u!==null?u.length:0,m=null;if(M!==0){if(m=l.value,g!==!0||m===null){let p=f+M*4,y=d.matrixWorldInverse;a.getNormalMatrix(y),(m===null||m.length<p)&&(m=new Float32Array(p));for(let _=0,S=f;_!==M;++_,S+=4)o.copy(u[_]).applyMatrix4(y,a),o.normal.toArray(m,S),m[S+3]=o.constant}l.value=m,l.needsUpdate=!0}return e.numPlanes=M,e.numIntersection=0,m}}function lm(i,e,t){return new el(i,{minFilter:Li,generateMipmaps:e,type:kn,colorSpace:ui,depthBuffer:t})}function tl(i,e,t){return new un({name:i,uniforms:e,vertexShader:kt.cube_vert,fragmentShader:t,side:Ln,blending:ti,depthTest:!1,depthWrite:!1})}function t_(){return tl("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Pm}u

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
	`)}function n_(){return tl("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Im}},`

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
	`)}function i_(){return tl("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Jy}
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
	`)}function cm(){return tl("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function hm(){return tl("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function s_(i){let e=new WeakMap,t=new WeakMap,n=null;function s(d,f=!1){return d==null?null:f?o(d):r(d)}function r(d){if(d&&d.isTexture){let f=d.mapping;if(f===Ec||f===Tc)if(e.has(d)){let g=e.get(d).texture;return a(g,d.mapping)}else{let g=d.image;if(g&&g.height>0){let M=new el(g.height);return M.fromEquirectangularTexture(i,d),e.set(d,M),d.addEventListener("dispose",c),a(M.texture,d.mapping)}else return null}}return d}function o(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let f=d.mapping,g=f===Ec||f===Tc,M=f===wr||f===Mo;if(g||M){let m=t.get(d),p=m!==void 0?m.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==p)return n===null&&(n=new Ao(i)),m=g?n.fromEquirectangular(d,m):n.fromCubemap(d,m),m.texture.pmremVersion=d.pmremVersion,t.set(d,m),m.texture;if(m!==void 0)return m.texture;{let y=d.image;return g&&y&&y.height>0||M&&y&&l(y)?(n===null&&(n=new Ao(i)),m=g?n.fromEquirectangular(d):n.fromCubemap(d),m.texture.pmremVersion=d.pmremVersion,t.set(d,m),d.addEventListener("dispose",h),m.texture):null}}}return d}function a(d,f){return f===Ec?d.mapping=wr:f===Tc&&(d.mapping=Mo),d}function l(d){let f=0,g=6;for(let M=0;M<g;M++)d[M]!==void 0&&f++;return f===g}function c(d){let f=d.target;f.removeEventListener("dispose",c);let g=e.get(f);g!==void 0&&(e.delete(f),g.dispose())}function h(d){let f=d.target;f.removeEventListener("dispose",h);let g=t.get(f);g!==void 0&&(t.delete(f),g.dispose())}function u(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:u}}function r_(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&dr("WebGLRenderer: "+n+" extension not supported."),s}}}function o_(i,e,t,n){let s={},r=new WeakMap,o=new FinalizationRegistry(g=>delete s[g]);function a(g){l(g.target)}function l(g){g.index!==null&&e.remove(g.index);for(let m in g.attributes)e.remove(g.attributes[m]);g.removeEventListener("dispose",a),delete s[g.id],o.unregister(g);let M=r.get(g);M&&(e.remove(M),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,t.memory.geometries--}function c(g,M){return s[M.id]!==void 0||(M.addEventListener("dispose",a),s[M.id]=new WeakRef(M),o.register(M,M.id,M),t.memory.geometries++),M}function h(g){let M=g.attributes;for(let m in M)e.update(M[m],i.ARRAY_BUFFER)}function u(g){let M=g.index,m=g.attributes.position,p=0;if(m===void 0)return;let y=M!==null?M.array.length:m.array.length/3-1,_=m.count>=65535?ca:la,S=new _(Math.ceil(y/3)*6,1),R=S.array;if(M!==null){let v=M.array;p=M.version;for(let b=0,I=0;b<y;b+=3){let A=v[b+0],F=v[b+1],L=v[b+2];R[I++]=A,R[I++]=F,R[I++]=F,R[I++]=L,R[I++]=L,R[I++]=A}}else{p=m.version;for(let v=0,b=0;v<y;v+=3){let I=v+0,A=v+1,F=v+2;R[b++]=I,R[b++]=A,R[b++]=A,R[b++]=F,R[b++]=F,R[b++]=I}}S.version=p;let T=r.get(g);T&&e.remove(T),r.set(g,S)}function d(g){let M=r.get(g);if(M){let m=g.index;m!==null&&M.version<m.version&&u(g)}else u(g);return r.get(g)}function f(){for(let g in s){let M=s[g].deref();M!==void 0&&l(M)}}return{get:c,update:h,getWireframeAttribute:d,dispose:f}}function a_(i,e,t){let n;function s(u){n=u}let r,o;function a(u){r=u.type,o=u.bytesPerElement}function l(u,d){i.drawElements(n,d,r,u*o),t.update(d,n,1)}function c(u,d,f){f!==0&&(i.drawElementsInstanced(n,d,r,u*o,f),t.update(d,n,f))}function h(u,d,f){if(f===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,u,0,f);let M=0;for(let m=0;m<f;m++)M+=d[m];t.update(M,n,1)}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function l_(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(t.calls++,o){case i.TRIANGLES:t.triangles+=a*(r/3);break;case i.LINES:t.lines+=a*(r/2);break;case i.LINE_STRIP:t.lines+=a*(r-1);break;case i.LINE_LOOP:t.lines+=a*r;break;case i.POINTS:t.points+=a*r;break;default:wt("WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function c_(i,e,t){let n=new WeakMap,s=new ln;function r(o,a,l){let c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0,d=n.get(a);if(d===void 0||d.count!==u){let I=function(){v.dispose(),n.delete(a),a.removeEventListener("dispose",I)};d!==void 0&&d.texture.dispose();let f=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,M=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],y=a.morphAttributes.color||[],_=0;f===!0&&(_=1),g===!0&&(_=2),M===!0&&(_=3);let S=a.attributes.position.count*_,R=1;S>e.maxTextureSize&&(R=Math.ceil(S/e.maxTextureSize),S=e.maxTextureSize);let T=new Float32Array(S*R*4*u),v=new oa(T,S,R,u);v.type=bi,v.needsUpdate=!0;let b=_*4;for(let A=0;A<u;A++){let F=m[A],L=p[A],G=y[A],U=S*R*4*A;for(let X=0;X<F.count;X++){let J=X*b;f===!0&&(s.fromBufferAttribute(F,X),T[U+J+0]=s.x,T[U+J+1]=s.y,T[U+J+2]=s.z,T[U+J+3]=0),g===!0&&(s.fromBufferAttribute(L,X),T[U+J+4]=s.x,T[U+J+5]=s.y,T[U+J+6]=s.z,T[U+J+7]=0),M===!0&&(s.fromBufferAttribute(G,X),T[U+J+8]=s.x,T[U+J+9]=s.y,T[U+J+10]=s.z,T[U+J+11]=G.itemSize===4?s.w:1)}}d={count:u,texture:v,size:new Ae(S,R)},n.set(a,d),a.addEventListener("dispose",I)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,t);else{let f=0;for(let M=0;M<c.length;M++)f+=c[M];let g=a.morphTargetsRelative?1:1-f;l.getUniforms().setValue(i,"morphTargetBaseInfluence",g),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function h_(i,e,t,n,s){let r=new WeakMap;function o(c){let h=s.render.frame,u=c.geometry,d=e.get(c,u);if(r.get(d)!==h&&(e.update(d),r.set(d,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let f=c.skeleton;r.get(f)!==h&&(f.update(),r.set(f,h))}return d}function a(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:o,dispose:a}}function d_(i,e,t,n,s,r){let o=new In(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),a=null,l=null,c=null,h=new Qt;h.setAttribute("position",new Nt([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Nt([0,2,0,0,2,0],2));let u=new mo({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),d=new ve(h,u),f=new Ns(-1,1,1,-1,0,1),g=null,M=null,m=!1,p,y=null,_=[],S=!1;this.setSize=function(R,T){o.setSize(R,T),a!==null&&a.setSize(R,T),l!==null&&l.setSize(R,T);for(let v=0;v<_.length;v++){let b=_[v];b.setSize&&b.setSize(R,T)}},this.setEffects=function(R){_=R,S=_.length>0&&_[0].isRenderPass===!0;let T=o.width,v=o.height;_.length>0&&a===null&&(a=new In(T,v,{type:kn,depthBuffer:!1,stencilBuffer:!1}),l=new In(T,v,{type:kn,depthBuffer:!1,stencilBuffer:!1}));let b=s===!0&&_.some(I=>I.needsDepthTexture===!0);b!==(o.depthTexture!==null)&&(b===!0&&c===null&&(c=new Wi(T,v),r===!0&&(c.format=Yi,c.type=Fs)),o.dispose(),o.depthTexture=b?c:null,o.resolveDepthBuffer=b,o.storeMultisampledDepthBuffer=b);for(let I=0;I<_.length;I++){let A=_[I];A.setSize&&A.setSize(T,v),b&&A.needsDepthTexture===!0&&A.setDepthTexture&&A.setDepthTexture(c)}},this.begin=function(R,T){if(m||R.toneMapping===as&&_.length===0)return!1;if(y=T,T!==null){let v=T.width,b=T.height;(o.width!==v||o.height!==b)&&this.setSize(v,b)}return S===!1&&R.setRenderTarget(o),p=R.toneMapping,R.toneMapping=as,!0},this.hasRenderPass=function(){return S},this.end=function(R,T){R.toneMapping=p,m=!0;let v=o,b=a;for(let I=0;I<_.length;I++){let A=_[I];A.enabled!==!1&&(A.render(R,b,v,T),A.needsSwap!==!1&&(v=b,b=b===a?l:a))}if(g!==R.outputColorSpace||M!==R.toneMapping){g=R.outputColorSpace,M=R.toneMapping,u.defines={},Bt.getTransfer(g)===sn&&(u.defines.SRGB_TRANSFER="");let I=u_[M];I&&(u.defines[I]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=v.texture,R.setRenderTarget(y),R.render(d,f),y=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){o.dispose(),a!==null&&a.dispose(),l!==null&&l.dispose(),h.dispose(),u.dispose()}}function Ro(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=um[s];if(r===void 0&&(r=new Float32Array(s),um[s]=r),e!==0){n.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,i[o].toArray(r,a)}return r}function Zn(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Jn(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function mh(i,e){let t=dm[e];t===void 0&&(t=new Int32Array(e),dm[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function f_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function p_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Zn(t,e))return;i.uniform2fv(this.addr,e),Jn(t,e)}}function m_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Zn(t,e))return;i.uniform3fv(this.addr,e),Jn(t,e)}}function g_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Zn(t,e))return;i.uniform4fv(this.addr,e),Jn(t,e)}}function x_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Zn(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Jn(t,e)}else{if(Zn(t,n))return;mm.set(n),i.uniformMatrix2fv(this.addr,!1,mm),Jn(t,n)}}function v_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Zn(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Jn(t,e)}else{if(Zn(t,n))return;pm.set(n),i.uniformMatrix3fv(this.addr,!1,pm),Jn(t,n)}}function y_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Zn(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Jn(t,e)}else{if(Zn(t,n))return;fm.set(n),i.uniformMatrix4fv(this.addr,!1,fm),Jn(t,n)}}function __(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function M_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Zn(t,e))return;i.uniform2iv(this.addr,e),Jn(t,e)}}function S_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Zn(t,e))return;i.uniform3iv(this.addr,e),Jn(t,e)}}function b_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Zn(t,e))return;i.uniform4iv(this.addr,e),Jn(t,e)}}function E_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function T_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Zn(t,e))return;i.uniform2uiv(this.addr,e),Jn(t,e)}}function w_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Zn(t,e))return;i.uniform3uiv(this.addr,e),Jn(t,e)}}function A_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Zn(t,e))return;i.uniform4uiv(this.addr,e),Jn(t,e)}}function gh(i){return i.version===0&&(i.compareFunction=Ju,i.needsUpdate=!0),i}function R_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=gh(Dm):r=Lm,t.setTexture2D(e||r,s)}function C_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||Fm,s)}function P_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=gh(Nm):r=Om,t.setTextureCube(e||r,s)}function I_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||Um,s)}function L_(i){switch(i){case 5126:return f_;case 35664:return p_;case 35665:return m_;case 35666:return g_;case 35674:return x_;case 35675:return v_;case 35676:return y_;case 5124:case 35670:return __;case 35667:case 35671:return M_;case 35668:case 35672:return S_;case 35669:case 35673:return b_;case 5125:return E_;case 36294:return T_;case 36295:return w_;case 36296:return A_;case 35678:case 36198:case 36298:case 36306:case 35682:return R_;case 35679:case 36299:case 36307:return C_;case 35680:case 36300:case 36308:case 36293:return P_;case 36289:case 36303:case 36311:case 36292:return I_}}function D_(i,e){i.uniform1fv(this.addr,e)}function N_(i,e){let t=Ro(e,this.size,2);i.uniform2fv(this.addr,t)}function U_(i,e){let t=Ro(e,this.size,3);i.uniform3fv(this.addr,t)}function F_(i,e){let t=Ro(e,this.size,4);i.uniform4fv(this.addr,t)}function O_(i,e){let t=Ro(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function B_(i,e){let t=Ro(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function k_(i,e){let t=Ro(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function z_(i,e){i.uniform1iv(this.addr,e)}function H_(i,e){i.uniform2iv(this.addr,e)}function G_(i,e){i.uniform3iv(this.addr,e)}function V_(i,e){i.uniform4iv(this.addr,e)}function W_(i,e){i.uniform1uiv(this.addr,e)}function X_(i,e){i.uniform2uiv(this.addr,e)}function q_(i,e){i.uniform3uiv(this.addr,e)}function Y_(i,e){i.uniform4uiv(this.addr,e)}function K_(i,e,t){let n=this.cache,s=e.length,r=mh(t,s);Zn(n,r)||(i.uniform1iv(this.addr,r),Jn(n,r));let o;this.type===i.SAMPLER_2D_SHADOW?o=gh(Dm):o=Lm;for(let a=0;a!==s;++a)t.setTexture2D(e[a]||o,r[a])}function $_(i,e,t){let n=this.cache,s=e.length,r=mh(t,s);Zn(n,r)||(i.uniform1iv(this.addr,r),Jn(n,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||Fm,r[o])}function Z_(i,e,t){let n=this.cache,s=e.length,r=mh(t,s);Zn(n,r)||(i.uniform1iv(this.addr,r),Jn(n,r));let o;this.type===i.SAMPLER_CUBE_SHADOW?o=gh(Nm):o=Om;for(let a=0;a!==s;++a)t.setTextureCube(e[a]||o,r[a])}function J_(i,e,t){let n=this.cache,s=e.length,r=mh(t,s);Zn(n,r)||(i.uniform1iv(this.addr,r),Jn(n,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||Um,r[o])}function j_(i){switch(i){case 5126:return D_;case 35664:return N_;case 35665:return U_;case 35666:return F_;case 35674:return O_;case 35675:return B_;case 35676:return k_;case 5124:case 35670:return z_;case 35667:case 35671:return H_;case 35668:case 35672:return G_;case 35669:case 35673:return V_;case 5125:return W_;case 36294:return X_;case 36295:return q_;case 36296:return Y_;case 35678:case 36198:case 36298:case 36306:case 35682:return K_;case 35679:case 36299:case 36307:return $_;case 35680:case 36300:case 36308:case 36293:return Z_;case 36289:case 36303:case 36311:case 36292:return J_}}function gm(i,e){i.seq.push(e),i.map[e.id]=e}function Q_(i,e,t){let n=i.name,s=n.length;for(hd.lastIndex=0;;){let r=hd.exec(n),o=hd.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){gm(t,c===void 0?new dd(a,i,e):new fd(a,i,e));break}else{let u=t.map[a];u===void 0&&(u=new pd(a),gm(t,u)),t=u}}}function xm(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}function nM(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){let a=o+1;n.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return n.join(`
`)}function iM(i){Bt._getMatrix(vm,Bt.workingColorSpace,i);let e=`mat3( ${vm.elements.map(t=>t.toFixed(4))} )`;switch(Bt.getTransfer(i)){case sa:return[e,"LinearTransferOETF"];case sn:return[e,"sRGBTransferOETF"];default:return yt("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function ym(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return t.toUpperCase()+`

`+r+`

`+nM(i.getShaderSource(e),a)}else return r}function sM(i,e){let t=iM(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}function oM(i,e){let t=rM[e];return t===void 0?(yt("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}function aM(){Bt.getLuminanceCoefficients(fh);let i=fh.x.toFixed(4),e=fh.y.toFixed(4),t=fh.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function lM(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Qa).join(`
`)}function cM(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function hM(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),o=r.name,a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:i.getAttribLocation(e,o),locationSize:a}}return t}function Qa(i){return i!==""}function _m(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function Mm(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}function md(i){return i.replace(uM,dM)}function dM(i,e){let t=kt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return md(t)}function Sm(i){return i.replace(fM,pM)}function pM(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function bm(i){let e=`precision ${i.precision} float;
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
#define LOW_PRECISION`),e}function gM(i){return mM[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}function vM(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":xM[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}function _M(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":yM[i.combine]||"ENVMAP_BLENDING_NONE"}function MM(i,e,t,n){let s=i.getContext(),r=t.defines,o=t.vertexShader,a=t.fragmentShader,l=gM(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=vM(t),u=_M(t),d=lM(t),f=cM(r),g=s.createProgram(),M,m,p=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(M=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(Qa).join(`
`),M.length>0&&(M+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(Qa).join(`
`),m.length>0&&(m+=`
`)):(M=[bm(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Qa).join(`
`),m=[bm(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==as?"#define TONE_MAPPING":"",t.toneMapping!==as?kt.tonemapping_pars_fragment:"",t.toneMapping!==as?oM("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",kt.colorspace_pars_fragment,sM("linearToOutputTexel",t.outputColorSpace),aM(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Qa).join(`
`)),o=md(o),o=_m(o,t),o=Mm(o,t),a=md(a),a=_m(a,t),a=Mm(a,t),o=Sm(o),a=Sm(a),t.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,M=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+M,m=["#define varying in",t.glslVersion===Qu?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Qu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let y=p+M+o,_=p+m+a,S=xm(s,s.VERTEX_SHADER,y),R=xm(s,s.FRAGMENT_SHADER,_);s.attachShader(g,S),s.attachShader(g,R),t.index0AttributeName!==void 0?s.bindAttribLocation(g,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(g,0,"position"),s.linkProgram(g);function T(A){if(i.debug.checkShaderErrors){let F=s.getProgramInfoLog(g)||"",L=s.getShaderInfoLog(S)||"",G=s.getShaderInfoLog(R)||"",U=F.trim(),X=L.trim(),J=G.trim(),$=!0,xe=!0;if(s.getProgramParameter(g,s.LINK_STATUS)===!1)if($=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,g,S,R);else{let se=ym(s,S,"vertex"),ye=ym(s,R,"fragment");wt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(g,s.VALIDATE_STATUS)+`

Material Name: `+A.name+`
Material Type: `+A.type+`

Program Info Log: `+U+`
`+se+`
`+ye)}else U!==""?yt("WebGLProgram: Program Info Log:",U):(X===""||J==="")&&(xe=!1);xe&&(A.diagnostics={runnable:$,programLog:U,vertexShader:{log:X,prefix:M},fragmentShader:{log:J,prefix:m}})}s.deleteShader(S),s.deleteShader(R),v=new wo(s,g),b=hM(s,g)}let v;this.getUniforms=function(){return v===void 0&&T(this),v};let b;this.getAttributes=function(){return b===void 0&&T(this),b};let I=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return I===!1&&(I=s.getProgramParameter(g,eM)),I},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(g),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=tM++,this.cacheKey=e,this.usedTimes=1,this.program=g,this.vertexShader=S,this.fragmentShader=R,this}function bM(i){return i===ir||i===$a||i===Za}function EM(i,e,t,n,s,r){let o=new ao,a=new gd,l=new Set,c=[],h=new Map,u=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function f(v){return l.add(v),v===0?"uv":`uv${v}`}function g(v,b,I,A,F,L){let G=A.fog,U=F.geometry,X=v.isMeshStandardMaterial||v.isMeshLambertMaterial||v.isMeshPhongMaterial?A.environment:null,J=v.isMeshStandardMaterial||v.isMeshLambertMaterial&&!v.envMap||v.isMeshPhongMaterial&&!v.envMap,$=e.get(v.envMap||X,J),xe=d[v.type],se=n.precision;v.precision!==null&&(se=n.getMaxPrecision(v.precision),se!==v.precision&&yt("WebGLProgram.getParameters:",v.precision,"not supported, using",se,"instead."));let ye=U.morphAttributes.position||U.morphAttributes.normal||U.morphAttributes.color,fe=ye!==void 0?ye.length:0,_e=0;U.morphAttributes.position!==void 0&&(_e=1),U.morphAttributes.normal!==void 0&&(_e=2),U.morphAttributes.color!==void 0&&(_e=3);let Be,de,we,Le;if(xe){let ge=cs[xe];Be=ge.vertexShader,de=ge.fragmentShader}else{Be=v.vertexShader,de=v.fragmentShader;let ge=a.getVertexShaderStage(v),Ve=a.getFragmentShaderStage(v);a.update(v,ge,Ve),we=ge.id,Le=Ve.id}let Ge=i.getRenderTarget(),Pe=i.state.buffers.depth.getReversed(),Ue=F.isInstancedMesh===!0,lt=F.isBatchedMesh===!0,We=!!v.map,ot=!!v.matcap,ue=!!$,Y=ue&&$.isPMREMTexture===!0,Z=!!v.aoMap,x=!!v.lightMap,Me=!!v.bumpMap&&v.wireframe===!1,Ee=!!v.normalMap,Je=!!v.displacementMap,ze=!!v.emissiveMap,$e=!!v.metalnessMap,mt=!!v.roughnessMap,et=v.anisotropy>0,W=v.clearcoat>0,St=v.diffuseRoughness>0,st=v.dispersion>0,dt=v.retroreflectivity>0,Ie=v.iridescence>0,Rt=v.sheen>0,Xe=v.transmission>0,at=et&&!!v.anisotropyMap,B=W&&!!v.clearcoatMap,w=W&&!!v.clearcoatNormalMap,ae=W&&!!v.clearcoatRoughnessMap,Te=St&&!!v.diffuseRoughnessMap,Se=Ie&&!!v.iridescenceMap,De=Ie&&!!v.iridescenceThicknessMap,q=Rt&&!!v.sheenColorMap,V=Rt&&!!v.sheenRoughnessMap,H=!!v.specularMap,ee=!!v.specularColorMap,N=!!v.specularIntensityMap,ne=Xe&&!!v.transmissionMap,j=Xe&&!!v.thicknessMap,E=!!v.gradientMap,D=!!v.alphaMap,z=v.alphaTest>0,ce=!!v.alphaHash,he=!!v.extensions,re=as;v.toneMapped&&(Ge===null||Ge.isXRRenderTarget===!0)&&(re=i.toneMapping);let Re=Y?$.isCompressedCubeTexture?$.image[0].mipmaps:$.mipmaps:null,be={shaderID:xe,shaderType:v.type,shaderName:v.name,vertexShader:Be,fragmentShader:de,defines:v.defines,customVertexShaderID:we,customFragmentShaderID:Le,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:se,batching:lt,batchingColor:lt&&F._colorsTexture!==null,instancing:Ue,instancingColor:Ue&&F.instanceColor!==null,instancingMorph:Ue&&F.morphTexture!==null,outputColorSpace:Ge===null?i.outputColorSpace:Ge.isXRRenderTarget===!0?Ge.texture.colorSpace:Bt.workingColorSpace,alphaToCoverage:!!v.alphaToCoverage,map:We,matcap:ot,envMap:ue,envMapMode:ue&&$.mapping,envMapPMREM:Y,envMapMaxLod:Y?Re.length-1:null,envMapSize:Y?Re[0].width:null,aoMap:Z,lightMap:x,bumpMap:Me,normalMap:Ee,displacementMap:Je,emissiveMap:ze,normalMapObjectSpace:Ee&&v.normalMapType===Gp,normalMapTangentSpace:Ee&&v.normalMapType===To,packedNormalMap:Ee&&v.normalMapType===To&&bM(v.normalMap.format),metalnessMap:$e,roughnessMap:mt,anisotropy:et,anisotropyMap:at,clearcoat:W,clearcoatMap:B,clearcoatNormalMap:w,clearcoatRoughnessMap:ae,diffuseRoughness:St,diffuseRoughnessMap:Te,dispersion:st,retroreflection:dt,iridescence:Ie,iridescenceMap:Se,iridescenceThicknessMap:De,sheen:Rt,sheenColorMap:q,sheenRoughnessMap:V,specularMap:H,specularColorMap:ee,specularIntensityMap:N,transmission:Xe,transmissionMap:ne,thicknessMap:j,gradientMap:E,opaque:v.transparent===!1&&v.blending===_o&&v.alphaToCoverage===!1,alphaMap:D,alphaTest:z,alphaHash:ce,combine:v.combine,mapUv:We&&f(v.map.channel),aoMapUv:Z&&f(v.aoMap.channel),lightMapUv:x&&f(v.lightMap.channel),bumpMapUv:Me&&f(v.bumpMap.channel),normalMapUv:Ee&&f(v.normalMap.channel),displacementMapUv:Je&&f(v.displacementMap.channel),emissiveMapUv:ze&&f(v.emissiveMap.channel),metalnessMapUv:$e&&f(v.metalnessMap.channel),roughnessMapUv:mt&&f(v.roughnessMap.channel),anisotropyMapUv:at&&f(v.anisotropyMap.channel),clearcoatMapUv:B&&f(v.clearcoatMap.channel),clearcoatNormalMapUv:w&&f(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ae&&f(v.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Te&&f(v.diffuseRoughnessMap.channel),iridescenceMapUv:Se&&f(v.iridescenceMap.channel),iridescenceThicknessMapUv:De&&f(v.iridescenceThicknessMap.channel),sheenColorMapUv:q&&f(v.sheenColorMap.channel),sheenRoughnessMapUv:V&&f(v.sheenRoughnessMap.channel),specularMapUv:H&&f(v.specularMap.channel),specularColorMapUv:ee&&f(v.specularColorMap.channel),specularIntensityMapUv:N&&f(v.specularIntensityMap.channel),transmissionMapUv:ne&&f(v.transmissionMap.channel),thicknessMapUv:j&&f(v.thicknessMap.channel),alphaMapUv:D&&f(v.alphaMap.channel),vertexTangents:!!U.attributes.tangent&&(Ee||et),vertexNormals:!!U.attributes.normal,vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!U.attributes.color&&U.attributes.color.itemSize===4,pointsUvs:F.isPoints===!0&&!!U.attributes.uv&&(We||D),fog:!!G,useFog:v.fog===!0,fogExp2:!!G&&G.isFogExp2,flatShading:v.wireframe===!1&&(v.flatShading===!0||U.attributes.normal===void 0&&Ee===!1&&(v.isMeshLambertMaterial||v.isMeshPhongMaterial||v.isMeshStandardMaterial||v.isMeshPhysicalMaterial)),sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:Pe,skinning:F.isSkinnedMesh===!0,hasPositionAttribute:U.attributes.position!==void 0,morphTargets:U.morphAttributes.position!==void 0,morphNormals:U.morphAttributes.normal!==void 0,morphColors:U.morphAttributes.color!==void 0,morphTargetsCount:fe,morphTextureStride:_e,numSunLights:b.sun.length,numDirLights:b.directional.length,numPointLights:b.point.length,numSpotLights:b.spot.length,numSpotLightMaps:b.spotLightMap.length,numRectAreaLights:b.rectArea.length,numHemiLights:b.hemi.length,numSunLightShadows:b.sunShadowMap.length,numDirLightShadows:b.directionalShadowMap.length,numPointLightShadows:b.pointShadowMap.length,numSpotLightShadows:b.spotShadowMap.length,numSpotLightShadowsWithMaps:b.numSpotLightShadowsWithMaps,numLightProbes:b.numLightProbes,numLightProbeGrids:L.filter(ge=>ge.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:v.dithering,shadowMapEnabled:i.shadowMap.enabled&&I.length>0,shadowMapType:i.shadowMap.type,toneMapping:re,decodeVideoTexture:We&&v.map.isVideoTexture===!0&&Bt.getTransfer(v.map.colorSpace)===sn,decodeVideoTextureEmissive:ze&&v.emissiveMap.isVideoTexture===!0&&Bt.getTransfer(v.emissiveMap.colorSpace)===sn,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===bn,flipSided:v.side===Ln,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:he&&v.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(he&&v.extensions.multiDraw===!0||lt)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return be.vertexUv1s=l.has(1),be.vertexUv2s=l.has(2),be.vertexUv3s=l.has(3),l.clear(),be}function M(v){let b=[];if(v.shaderID?b.push(v.shaderID):(b.push(v.customVertexShaderID),b.push(v.customFragmentShaderID)),v.defines!==void 0)for(let I in v.defines)b.push(I),b.push(v.defines[I]);return v.isRawShaderMaterial===!1&&(m(b,v),p(b,v),b.push(i.outputColorSpace)),b.push(v.customProgramCacheKey),b.join()}function m(v,b){v.push(b.precision),v.push(b.outputColorSpace),v.push(b.envMapMode),v.push(b.envMapPMREM),v.push(b.envMapMaxLod),v.push(b.envMapSize),v.push(b.mapUv),v.push(b.alphaMapUv),v.push(b.lightMapUv),v.push(b.aoMapUv),v.push(b.bumpMapUv),v.push(b.normalMapUv),v.push(b.displacementMapUv),v.push(b.emissiveMapUv),v.push(b.metalnessMapUv),v.push(b.roughnessMapUv),v.push(b.anisotropyMapUv),v.push(b.clearcoatMapUv),v.push(b.clearcoatNormalMapUv),v.push(b.clearcoatRoughnessMapUv),v.push(b.diffuseRoughnessMapUv),v.push(b.iridescenceMapUv),v.push(b.iridescenceThicknessMapUv),v.push(b.sheenColorMapUv),v.push(b.sheenRoughnessMapUv),v.push(b.specularMapUv),v.push(b.specularColorMapUv),v.push(b.specularIntensityMapUv),v.push(b.transmissionMapUv),v.push(b.thicknessMapUv),v.push(b.combine),v.push(b.fogExp2),v.push(b.sizeAttenuation),v.push(b.morphTargetsCount),v.push(b.numSunLights),v.push(b.numDirLights),v.push(b.numPointLights),v.push(b.numSpotLights),v.push(b.numSpotLightMaps),v.push(b.numHemiLights),v.push(b.numRectAreaLights),v.push(b.numSunLightShadows),v.push(b.numDirLightShadows),v.push(b.numPointLightShadows),v.push(b.numSpotLightShadows),v.push(b.numSpotLightShadowsWithMaps),v.push(b.numLightProbes),v.push(b.numLightProbeGrids),v.push(b.shadowMapType),v.push(b.toneMapping),v.push(b.numClippingPlanes),v.push(b.numClipIntersection),v.push(b.depthPacking)}function p(v,b){o.disableAll(),b.instancing&&o.enable(0),b.instancingColor&&o.enable(1),b.instancingMorph&&o.enable(2),b.matcap&&o.enable(3),b.envMap&&o.enable(4),b.normalMapObjectSpace&&o.enable(5),b.normalMapTangentSpace&&o.enable(6),b.clearcoat&&o.enable(7),b.iridescence&&o.enable(8),b.alphaTest&&o.enable(9),b.vertexColors&&o.enable(10),b.vertexAlphas&&o.enable(11),b.vertexUv1s&&o.enable(12),b.vertexUv2s&&o.enable(13),b.vertexUv3s&&o.enable(14),b.vertexTangents&&o.enable(15),b.anisotropy&&o.enable(16),b.alphaHash&&o.enable(17),b.batching&&o.enable(18),b.dispersion&&o.enable(19),b.retroreflection&&o.enable(24),b.diffuseRoughness&&o.enable(25),b.batchingColor&&o.enable(20),b.gradientMap&&o.enable(21),b.packedNormalMap&&o.enable(22),b.vertexNormals&&o.enable(23),v.push(o.mask),o.disableAll(),b.fog&&o.enable(0),b.useFog&&o.enable(1),b.flatShading&&o.enable(2),b.logarithmicDepthBuffer&&o.enable(3),b.reversedDepthBuffer&&o.enable(4),b.skinning&&o.enable(5),b.morphTargets&&o.enable(6),b.morphNormals&&o.enable(7),b.morphColors&&o.enable(8),b.premultipliedAlpha&&o.enable(9),b.shadowMapEnabled&&o.enable(10),b.doubleSided&&o.enable(11),b.flipSided&&o.enable(12),b.useDepthPacking&&o.enable(13),b.dithering&&o.enable(14),b.transmission&&o.enable(15),b.sheen&&o.enable(16),b.opaque&&o.enable(17),b.pointsUvs&&o.enable(18),b.decodeVideoTexture&&o.enable(19),b.decodeVideoTextureEmissive&&o.enable(20),b.alphaToCoverage&&o.enable(21),b.numLightProbeGrids>0&&o.enable(22),b.hasPositionAttribute&&o.enable(23),v.push(o.mask)}function y(v){let b=d[v.type],I;if(b){let A=cs[b];I=ii.clone(A.uniforms)}else I=v.uniforms;return I}function _(v,b){let I=h.get(b);return I!==void 0?++I.usedTimes:(I=new MM(i,b,v,s),c.push(I),h.set(b,I)),I}function S(v){if(--v.usedTimes===0){let b=c.indexOf(v);c[b]=c[c.length-1],c.pop(),h.delete(v.cacheKey),v.destroy()}}function R(v){a.remove(v)}function T(){a.dispose()}return{getParameters:g,getProgramCacheKey:M,getUniforms:y,acquireProgram:_,releaseProgram:S,releaseShaderCache:R,programs:c,dispose:T}}function TM(){let i=new WeakMap;function e(o){return i.has(o)}function t(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,l){i.get(o)[a]=l}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function wM(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function Em(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Tm(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function o(d){let f=0;return d.isInstancedMesh&&(f+=2),d.isSkinnedMesh&&(f+=1),f}function a(d,f,g,M,m,p){let y=i[e];return y===void 0?(y={id:d.id,object:d,geometry:f,material:g,materialVariant:o(d),groupOrder:M,renderOrder:d.renderOrder,z:m,group:p},i[e]=y):(y.id=d.id,y.object=d,y.geometry=f,y.material=g,y.materialVariant=o(d),y.groupOrder=M,y.renderOrder=d.renderOrder,y.z=m,y.group=p),e++,y}function l(d,f,g,M,m,p,y){y.reversedDepth===!0&&(m=-m);let _=a(d,f,g,M,m,p);g.transmission>0?n.push(_):g.transparent===!0?s.push(_):t.push(_)}function c(d,f,g,M,m,p){let y=a(d,f,g,M,m,p);g.transmission>0?n.unshift(y):g.transparent===!0?s.unshift(y):t.unshift(y)}function h(d,f){t.length>1&&t.sort(d||wM),n.length>1&&n.sort(f||Em),s.length>1&&s.sort(f||Em)}function u(){for(let d=e,f=i.length;d<f;d++){let g=i[d];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:u,sort:h}}function AM(){let i=new WeakMap;function e(n,s){let r=i.get(n),o;return r===void 0?(o=new Tm,i.set(n,[o])):s>=r.length?(o=new Tm,r.push(o)):o=r[s],o}function t(){i=new WeakMap}return{get:e,dispose:t}}function RM(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new O,color:new Ze};break;case"SpotLight":t={position:new O,direction:new O,color:new Ze,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new O,color:new Ze,distance:0,decay:0};break;case"HemisphereLight":t={direction:new O,skyColor:new Ze,groundColor:new Ze};break;case"RectAreaLight":t={color:new Ze,position:new O,halfWidth:new O,halfHeight:new O};break}return i[e.id]=t,t}}}function CM(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}function IM(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function LM(i){let e=new RM,t=CM(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new O);let s=new O,r=new ct,o=new ct;function a(c){let h=0,u=0,d=0;for(let L=0;L<9;L++)n.probe[L].set(0,0,0);let f=0,g=0,M=0,m=0,p=0,y=0,_=0,S=0,R=0,T=0,v=0,b=0,I=0,A=0;c.sort(IM);for(let L=0,G=c.length;L<G;L++){let U=c[L],X=U.color,J=U.intensity,$=U.distance,xe=null;if(U.shadow&&U.shadow.map&&(U.shadow.map.texture.format===ir?xe=U.shadow.map.texture:xe=U.shadow.map.depthTexture||U.shadow.map.texture),U.isAmbientLight)h+=X.r*J,u+=X.g*J,d+=X.b*J;else if(U.isLightProbe){for(let se=0;se<9;se++)n.probe[se].addScaledVector(U.sh.coefficients[se],J);A++}else if(U.isSunLight){let se=e.get(U);if(se.color.copy(U.color).multiplyScalar(U.intensity),U.castShadow){let ye=U.shadow,fe=t.get(U);fe.shadowIntensity=ye.intensity,fe.shadowBias=ye.bias,fe.shadowNormalBias=ye.normalBias,fe.shadowRadius=ye.radius,fe.shadowMapSize.copy(ye.mapSize).multiply(ye.getFrameExtents()),n.sunShadow[g]=fe,n.sunShadowMap[g]=xe;let _e=ye.getViewportCount();for(let Be=0;Be<_e;Be++)n.sunShadowMatrix[M+Be]=ye.getMatrix(Be),n.sunShadowCascade[M+Be]=ye._cascadeData[Be];M+=_e,g++}n.sun[f]=se,f++}else if(U.isDirectionalLight){let se=e.get(U);if(se.color.copy(U.color).multiplyScalar(U.intensity),U.castShadow){let ye=U.shadow,fe=t.get(U);fe.shadowIntensity=ye.intensity,fe.shadowBias=ye.bias,fe.shadowNormalBias=ye.normalBias,fe.shadowRadius=ye.radius,fe.shadowMapSize=ye.mapSize,n.directionalShadow[m]=fe,n.directionalShadowMap[m]=xe,n.directionalShadowMatrix[m]=U.shadow.matrix,R++}n.directional[m]=se,m++}else if(U.isSpotLight){let se=e.get(U);se.position.setFromMatrixPosition(U.matrixWorld),se.color.copy(X).multiplyScalar(J),se.distance=$,se.coneCos=Math.cos(U.angle),se.penumbraCos=Math.cos(U.angle*(1-U.penumbra)),se.decay=U.decay,n.spot[y]=se;let ye=U.shadow;if(U.map&&(n.spotLightMap[b]=U.map,b++,ye.updateMatrices(U),U.castShadow&&I++),n.spotLightMatrix[y]=ye.matrix,U.castShadow){let fe=t.get(U);fe.shadowIntensity=ye.intensity,fe.shadowBias=ye.bias,fe.shadowNormalBias=ye.normalBias,fe.shadowRadius=ye.radius,fe.shadowMapSize=ye.mapSize,n.spotShadow[y]=fe,n.spotShadowMap[y]=xe,v++}y++}else if(U.isRectAreaLight){let se=e.get(U);se.color.copy(X).multiplyScalar(J),se.halfWidth.set(U.width*.5,0,0),se.halfHeight.set(0,U.height*.5,0),n.rectArea[_]=se,_++}else if(U.isPointLight){let se=e.get(U);if(se.color.copy(U.color).multiplyScalar(U.intensity),se.distance=U.distance,se.decay=U.decay,U.castShadow){let ye=U.shadow,fe=t.get(U);fe.shadowIntensity=ye.intensity,fe.shadowBias=ye.bias,fe.shadowNormalBias=ye.normalBias,fe.shadowRadius=ye.radius,fe.shadowMapSize=ye.mapSize,fe.shadowCameraNear=ye.camera.near,fe.shadowCameraFar=ye.camera.far,n.pointShadow[p]=fe,n.pointShadowMap[p]=xe,n.pointShadowMatrix[p]=U.shadow.matrix,T++}n.point[p]=se,p++}else if(U.isHemisphereLight){let se=e.get(U);se.skyColor.copy(U.color).multiplyScalar(J),se.groundColor.copy(U.groundColor).multiplyScalar(J),n.hemi[S]=se,S++}}_>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Qe.LTC_FLOAT_1,n.rectAreaLTC2=Qe.LTC_FLOAT_2):(n.rectAreaLTC1=Qe.LTC_HALF_1,n.rectAreaLTC2=Qe.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=d;let F=n.hash;(F.sunLength!==f||F.directionalLength!==m||F.pointLength!==p||F.spotLength!==y||F.rectAreaLength!==_||F.hemiLength!==S||F.numSunShadows!==g||F.numDirectionalShadows!==R||F.numPointShadows!==T||F.numSpotShadows!==v||F.numSpotMaps!==b||F.numLightProbes!==A)&&(n.sun.length=f,n.directional.length=m,n.spot.length=y,n.rectArea.length=_,n.point.length=p,n.hemi.length=S,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=M,n.sunShadowCascade.length=M,n.directionalShadow.length=R,n.directionalShadowMap.length=R,n.directionalShadowMatrix.length=R,n.pointShadow.length=T,n.pointShadowMap.length=T,n.pointShadowMatrix.length=T,n.spotShadow.length=v,n.spotShadowMap.length=v,n.spotLightMatrix.length=v+b-I,n.spotLightMap.length=b,n.numSpotLightShadowsWithMaps=I,n.numLightProbes=A,F.sunLength=f,F.directionalLength=m,F.pointLength=p,F.spotLength=y,F.rectAreaLength=_,F.hemiLength=S,F.numSunShadows=g,F.numDirectionalShadows=R,F.numPointShadows=T,F.numSpotShadows=v,F.numSpotMaps=b,F.numLightProbes=A,n.version=PM++)}function l(c,h){let u=0,d=0,f=0,g=0,M=0,m=0,p=h.matrixWorldInverse;for(let y=0,_=c.length;y<_;y++){let S=c[y];if(S.isSunLight){let R=n.sun[u];R.direction.setFromMatrixPosition(S.matrixWorld),R.direction.transformDirection(p),u++}else if(S.isDirectionalLight){let R=n.directional[d];R.direction.setFromMatrixPosition(S.matrixWorld),s.setFromMatrixPosition(S.target.matrixWorld),R.direction.sub(s),R.direction.transformDirection(p),d++}else if(S.isSpotLight){let R=n.spot[g];R.position.setFromMatrixPosition(S.matrixWorld),R.position.applyMatrix4(p),R.direction.setFromMatrixPosition(S.matrixWorld),s.setFromMatrixPosition(S.target.matrixWorld),R.direction.sub(s),R.direction.transformDirection(p),g++}else if(S.isRectAreaLight){let R=n.rectArea[M];R.position.setFromMatrixPosition(S.matrixWorld),R.position.applyMatrix4(p),o.identity(),r.copy(S.matrixWorld),r.premultiply(p),o.extractRotation(r),R.halfWidth.set(S.width*.5,0,0),R.halfHeight.set(0,S.height*.5,0),R.halfWidth.applyMatrix4(o),R.halfHeight.applyMatrix4(o),M++}else if(S.isPointLight){let R=n.point[f];R.position.setFromMatrixPosition(S.matrixWorld),R.position.applyMatrix4(p),f++}else if(S.isHemisphereLight){let R=n.hemi[m];R.direction.setFromMatrixPosition(S.matrixWorld),R.direction.transformDirection(p),m++}}}return{setup:a,setupView:l,state:n}}function wm(i){let e=new LM(i),t=[],n=[],s=[];function r(u){h.camera=u,t.length=0,n.length=0,s.length=0}function o(u){u.isLightProbeGrid?s.push(u):t.push(u)}function a(u){n.push(u)}function l(){e.setup(t),s.sort((u,d)=>u.priority-d.priority||u.id-d.id)}function c(u){e.setupView(t,u)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:o,pushShadow:a}}function DM(i){let e=new WeakMap;function t(s,r=0){let o=e.get(s),a;return o===void 0?(a=new wm(i),e.set(s,[a])):r>=o.length?(a=new wm(i),o.push(a)):a=o[r],a}function n(){e=new WeakMap}return{get:t,dispose:n}}function BM(i,e,t){let n=new js,s=new Ae,r=new Ae,o=new ln,a=new uc,l=new dc,c={},h=t.maxTextureSize,u={[os]:Ln,[Ln]:os,[bn]:bn},d=new un({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ae},radius:{value:4}},vertexShader:NM,fragmentShader:UM}),f=d.clone();f.defines.HORIZONTAL_PASS=1;let g=new Qt;g.setAttribute("position",new Cn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let M=new ve(g,d),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=br;let p=this.type;this.render=function(T,v,b){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||T.length===0)return;this.type===Sp&&(yt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=br);let I=i.getRenderTarget(),A=i.getActiveCubeFace(),F=i.getActiveMipmapLevel(),L=i.state;L.setBlending(ti),L.buffers.depth.getReversed()===!0?L.buffers.color.setClear(0,0,0,0):L.buffers.color.setClear(1,1,1,1),L.buffers.depth.setTest(!0),L.setScissorTest(!1);let G=p!==this.type;G&&v.traverse(function(U){U.material&&(Array.isArray(U.material)?U.material.forEach(X=>X.needsUpdate=!0):U.material.needsUpdate=!0)});for(let U=0,X=T.length;U<X;U++){let J=T[U],$=J.shadow;if($===void 0){yt("WebGLShadowMap:",J,"has no shadow.");continue}if($.autoUpdate===!1&&$.needsUpdate===!1)continue;s.copy($.mapSize);let xe=$.getFrameExtents();s.multiply(xe),r.copy($.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/xe.x),s.x=r.x*xe.x,$.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/xe.y),s.y=r.y*xe.y,$.mapSize.y=r.y));let se=i.state.buffers.depth.getReversed();if($.camera._reversedDepth=se,$.map===null||G===!0){if($.map!==null&&($.map.depthTexture!==null&&($.map.depthTexture.dispose(),$.map.depthTexture=null),$.map.dispose()),this.type===yo){if(J.isPointLight){yt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}$.map=new In(s.x,s.y,{format:ir,type:kn,minFilter:Hn,magFilter:Hn,generateMipmaps:!1}),$.map.texture.name=J.name+".shadowMap",$.map.depthTexture=new Wi(s.x,s.y,bi),$.map.depthTexture.name=J.name+".shadowMapDepth",$.map.depthTexture.format=Es,$.map.depthTexture.compareFunction=null,$.map.depthTexture.minFilter=Pn,$.map.depthTexture.magFilter=Pn}else J.isPointLight?($.map=new el(s.x),$.map.depthTexture=new ma(s.x,qi)):($.map=new In(s.x,s.y),$.map.depthTexture=new Wi(s.x,s.y,qi)),$.map.depthTexture.name=J.name+".shadowMap",$.map.depthTexture.format=Es,this.type===br?($.map.depthTexture.compareFunction=se?Zu:$u,$.map.depthTexture.minFilter=Hn,$.map.depthTexture.magFilter=Hn):($.map.depthTexture.compareFunction=null,$.map.depthTexture.minFilter=Pn,$.map.depthTexture.magFilter=Pn);$.camera.updateProjectionMatrix()}$.map.isWebGLCubeRenderTarget!==!0&&($.map.width!==s.x||$.map.height!==s.y)&&$.map.setSize(s.x,s.y);let ye=$.map.isWebGLCubeRenderTarget?6:$.getViewportCount();J.isPointLight!==!0&&$.updateMatrices(J,b);let fe=($.camera.layers.mask&4294967294)!==0?$.camera.layers:b.layers;for(let _e=0;_e<ye;_e++){let Be=$.getCamera(_e);if(J.isPointLight){let de=$.camera,we=$.matrix,Le=J.distance||de.far;Le!==de.far&&(de.far=Le,de.updateProjectionMatrix()),ja.setFromMatrixPosition(J.matrixWorld),de.position.copy(ja),ud.copy(de.position),ud.add(FM[_e]),de.up.copy(OM[_e]),de.lookAt(ud),de.updateMatrixWorld(),we.makeTranslation(-ja.x,-ja.y,-ja.z),Am.multiplyMatrices(de.projectionMatrix,de.matrixWorldInverse),$._frustum.setFromProjectionMatrix(Am,de.coordinateSystem,de.reversedDepth)}if($.map.isWebGLCubeRenderTarget)i.setRenderTarget($.map,_e),i.clear();else{_e===0&&(i.setRenderTarget($.map),i.clear());let de=$.getViewport(_e);o.set(r.x*de.x,r.y*de.y,r.x*de.z,r.y*de.w),L.viewport(o)}n=$.getFrustum(_e),S(v,b,Be,J,fe,this.type)}$.isPointLightShadow!==!0&&this.type===yo&&y($,b),$.needsUpdate=!1}p=this.type,m.needsUpdate=!1,i.setRenderTarget(I,A,F)};function y(T,v){let b=e.update(M);d.defines.VSM_SAMPLES!==T.blurSamples&&(d.defines.VSM_SAMPLES=T.blurSamples,f.defines.VSM_SAMPLES=T.blurSamples,d.needsUpdate=!0,f.needsUpdate=!0),T.mapPass===null?T.mapPass=new In(s.x,s.y,{format:ir,type:kn}):(T.mapPass.width!==T.map.width||T.mapPass.height!==T.map.height)&&T.mapPass.setSize(T.map.width,T.map.height),d.uniforms.shadow_pass.value=T.map.depthTexture,d.uniforms.resolution.value.set(T.map.width,T.map.height),d.uniforms.radius.value=T.radius,i.setRenderTarget(T.mapPass),i.clear(),i.renderBufferDirect(v,null,b,d,M,null),f.uniforms.shadow_pass.value=T.mapPass.texture,f.uniforms.resolution.value.set(T.map.width,T.map.height),f.uniforms.radius.value=T.radius,i.setRenderTarget(T.map),i.clear(),i.renderBufferDirect(v,null,b,f,M,null)}function _(T,v,b,I){let A=null,F=b.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(F!==void 0)A=F;else if(A=b.isPointLight===!0?l:a,i.localClippingEnabled&&v.clipShadows===!0&&Array.isArray(v.clippingPlanes)&&v.clippingPlanes.length!==0||v.displacementMap&&v.displacementScale!==0||v.alphaMap&&v.alphaTest>0||v.map&&v.alphaTest>0||v.alphaToCoverage===!0){let L=A.uuid,G=v.uuid,U=c[L];U===void 0&&(U={},c[L]=U);let X=U[G];X===void 0&&(X=A.clone(),U[G]=X,v.addEventListener("dispose",R)),A=X}if(A.visible=v.visible,A.wireframe=v.wireframe,I===yo?A.side=v.shadowSide!==null?v.shadowSide:v.side:A.side=v.shadowSide!==null?v.shadowSide:u[v.side],A.alphaMap=v.alphaMap,A.alphaTest=v.alphaToCoverage===!0?.5:v.alphaTest,A.map=v.map,A.clipShadows=v.clipShadows,A.clippingPlanes=v.clippingPlanes,A.clipIntersection=v.clipIntersection,A.displacementMap=v.displacementMap,A.displacementScale=v.displacementScale,A.displacementBias=v.displacementBias,A.wireframeLinewidth=v.wireframeLinewidth,A.linewidth=v.linewidth,b.isPointLight===!0&&A.isMeshDistanceMaterial===!0){let L=i.properties.get(A);L.light=b}return A}function S(T,v,b,I,A,F){if(T.visible===!1)return;if(T.layers.test(A)&&(T.isMesh||T.isLine||T.isPoints)&&(T.castShadow||T.receiveShadow&&F===yo)&&(!T.frustumCulled||T.intersectsFrustum(n))){T.modelViewMatrix.multiplyMatrices(b.matrixWorldInverse,T.matrixWorld);let U=e.update(T),X=T.material;if(Array.isArray(X)){let J=U.groups;for(let $=0,xe=J.length;$<xe;$++){let se=J[$],ye=X[se.materialIndex];if(ye&&ye.visible){let fe=_(T,ye,I,F);T.onBeforeShadow(i,T,v,b,U,fe,se),i.renderBufferDirect(b,null,U,fe,T,se),T.onAfterShadow(i,T,v,b,U,fe,se)}}}else if(X.visible){let J=_(T,X,I,F);T.onBeforeShadow(i,T,v,b,U,J,null),i.renderBufferDirect(b,null,U,J,T,null),T.onAfterShadow(i,T,v,b,U,J,null)}}let G=T.children;for(let U=0,X=G.length;U<X;U++)S(G[U],v,b,I,A,F)}function R(T){T.target.removeEventListener("dispose",R);for(let b in c){let I=c[b],A=T.target.uuid;A in I&&(I[A].dispose(),delete I[A])}}}function kM(i,e){function t(){let N=!1,ne=new ln,j=null,E=new ln(0,0,0,0);return{setMask:function(D){j!==D&&!N&&(i.colorMask(D,D,D,D),j=D)},setLocked:function(D){N=D},setClear:function(D,z,ce,he,re){re===!0&&(D*=he,z*=he,ce*=he),ne.set(D,z,ce,he),E.equals(ne)===!1&&(i.clearColor(D,z,ce,he),E.copy(ne))},reset:function(){N=!1,j=null,E.set(-1,0,0,0)}}}function n(){let N=!1,ne=!1,j=null,E=null,D=null;return{setReversed:function(z){if(ne!==z){let ce=e.get("EXT_clip_control");z?ce.clipControlEXT(ce.LOWER_LEFT_EXT,ce.ZERO_TO_ONE_EXT):ce.clipControlEXT(ce.LOWER_LEFT_EXT,ce.NEGATIVE_ONE_TO_ONE_EXT),ne=z;let he=D;D=null,this.setClear(he)}},getReversed:function(){return ne},setTest:function(z){z?Pe(i.DEPTH_TEST):Ue(i.DEPTH_TEST)},setMask:function(z){j!==z&&!N&&(i.depthMask(z),j=z)},setFunc:function(z){if(ne&&(z=jp[z]),E!==z){switch(z){case ql:i.depthFunc(i.NEVER);break;case Yl:i.depthFunc(i.ALWAYS);break;case Kl:i.depthFunc(i.LESS);break;case to:i.depthFunc(i.LEQUAL);break;case $l:i.depthFunc(i.EQUAL);break;case Zl:i.depthFunc(i.GEQUAL);break;case Jl:i.depthFunc(i.GREATER);break;case jl:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}E=z}},setLocked:function(z){N=z},setClear:function(z){D!==z&&(D=z,ne&&(z=1-z),i.clearDepth(z))},reset:function(){N=!1,j=null,E=null,D=null,ne=!1}}}function s(){let N=!1,ne=null,j=null,E=null,D=null,z=null,ce=null,he=null,re=null;return{setTest:function(Re){N||(Re?Pe(i.STENCIL_TEST):Ue(i.STENCIL_TEST))},setMask:function(Re){ne!==Re&&!N&&(i.stencilMask(Re),ne=Re)},setFunc:function(Re,be,ge){(j!==Re||E!==be||D!==ge)&&(i.stencilFunc(Re,be,ge),j=Re,E=be,D=ge)},setOp:function(Re,be,ge){(z!==Re||ce!==be||he!==ge)&&(i.stencilOp(Re,be,ge),z=Re,ce=be,he=ge)},setLocked:function(Re){N=Re},setClear:function(Re){re!==Re&&(i.clearStencil(Re),re=Re)},reset:function(){N=!1,ne=null,j=null,E=null,D=null,z=null,ce=null,he=null,re=null}}}let r=new t,o=new n,a=new s,l={},c=new WeakMap,h={},u={},d={},f=new WeakMap,g=[],M=null,m=!1,p=null,y=null,_=null,S=null,R=null,T=null,v=null,b=new Ze(0,0,0),I=0,A=!1,F=null,L=null,G=null,U=null,X=null,J=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),$=!1,xe=0,se=i.getParameter(i.VERSION);se.indexOf("WebGL")!==-1?(xe=parseFloat(/^WebGL (\d)/.exec(se)[1]),$=xe>=1):se.indexOf("OpenGL ES")!==-1&&(xe=parseFloat(/^OpenGL ES (\d)/.exec(se)[1]),$=xe>=2);let ye=null,fe={},_e=i.getParameter(i.SCISSOR_BOX),Be=i.getParameter(i.VIEWPORT),de=new ln().fromArray(_e),we=new ln().fromArray(Be);function Le(N,ne,j,E){let D=new Uint8Array(4),z=i.createTexture();i.bindTexture(N,z),i.texParameteri(N,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(N,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let ce=0;ce<j;ce++)N===i.TEXTURE_3D||N===i.TEXTURE_2D_ARRAY?i.texImage3D(ne,0,i.RGBA,1,1,E,0,i.RGBA,i.UNSIGNED_BYTE,D):i.texImage2D(ne+ce,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,D);return z}let Ge={};Ge[i.TEXTURE_2D]=Le(i.TEXTURE_2D,i.TEXTURE_2D,1),Ge[i.TEXTURE_CUBE_MAP]=Le(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ge[i.TEXTURE_2D_ARRAY]=Le(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ge[i.TEXTURE_3D]=Le(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),Pe(i.DEPTH_TEST),o.setFunc(to),Me(!1),Ee(Fu),Pe(i.CULL_FACE),Z(ti);function Pe(N){h[N]!==!0&&(i.enable(N),h[N]=!0)}function Ue(N){h[N]!==!1&&(i.disable(N),h[N]=!1)}function lt(N,ne){return d[N]!==ne?(i.bindFramebuffer(N,ne),d[N]=ne,N===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=ne),N===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=ne),!0):!1}function We(N,ne){let j=g,E=!1;if(N){j=f.get(ne),j===void 0&&(j=[],f.set(ne,j));let D=N.textures;if(j.length!==D.length||j[0]!==i.COLOR_ATTACHMENT0){for(let z=0,ce=D.length;z<ce;z++)j[z]=i.COLOR_ATTACHMENT0+z;j.length=D.length,E=!0}}else j[0]!==i.BACK&&(j[0]=i.BACK,E=!0);E&&i.drawBuffers(j)}function ot(N){return M!==N?(i.useProgram(N),M=N,!0):!1}let ue={[Ii]:i.FUNC_ADD,[bp]:i.FUNC_SUBTRACT,[Ep]:i.FUNC_REVERSE_SUBTRACT};ue[Tp]=i.MIN,ue[wp]=i.MAX;let Y={[Er]:i.ZERO,[Ap]:i.ONE,[Rp]:i.SRC_COLOR,[ku]:i.SRC_ALPHA,[Lp]:i.SRC_ALPHA_SATURATE,[Ba]:i.DST_COLOR,[Oa]:i.DST_ALPHA,[Cp]:i.ONE_MINUS_SRC_COLOR,[zu]:i.ONE_MINUS_SRC_ALPHA,[Ip]:i.ONE_MINUS_DST_COLOR,[Pp]:i.ONE_MINUS_DST_ALPHA,[Dp]:i.CONSTANT_COLOR,[Np]:i.ONE_MINUS_CONSTANT_COLOR,[Up]:i.CONSTANT_ALPHA,[Fp]:i.ONE_MINUS_CONSTANT_ALPHA};function Z(N,ne,j,E,D,z,ce,he,re,Re){if(N===ti){m===!0&&(Ue(i.BLEND),m=!1);return}if(m===!1&&(Pe(i.BLEND),m=!0),N!==Sc){if(N!==p||Re!==A){if((y!==Ii||R!==Ii)&&(i.blendEquation(i.FUNC_ADD),y=Ii,R=Ii),Re)switch(N){case _o:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Gn:i.blendFunc(i.ONE,i.ONE);break;case Ou:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Bu:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:wt("WebGLState: Invalid blending: ",N);break}else switch(N){case _o:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Gn:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Ou:wt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Bu:wt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:wt("WebGLState: Invalid blending: ",N);break}_=null,S=null,T=null,v=null,b.set(0,0,0),I=0,p=N,A=Re}return}D=D||ne,z=z||j,ce=ce||E,(ne!==y||D!==R)&&(i.blendEquationSeparate(ue[ne],ue[D]),y=ne,R=D),(j!==_||E!==S||z!==T||ce!==v)&&(i.blendFuncSeparate(Y[j],Y[E],Y[z],Y[ce]),_=j,S=E,T=z,v=ce),(he.equals(b)===!1||re!==I)&&(i.blendColor(he.r,he.g,he.b,re),b.copy(he),I=re),p=N,A=!1}function x(N,ne){N.side===bn?Ue(i.CULL_FACE):Pe(i.CULL_FACE);let j=N.side===Ln;ne&&(j=!j),Me(j),N.blending===_o&&N.transparent===!1?Z(ti):Z(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),o.setFunc(N.depthFunc),o.setTest(N.depthTest),o.setMask(N.depthWrite),r.setMask(N.colorWrite);let E=N.stencilWrite;a.setTest(E),E&&(a.setMask(N.stencilWriteMask),a.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),a.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),ze(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?Pe(i.SAMPLE_ALPHA_TO_COVERAGE):Ue(i.SAMPLE_ALPHA_TO_COVERAGE)}function Me(N){F!==N&&(N?i.frontFace(i.CW):i.frontFace(i.CCW),F=N)}function Ee(N){N!==_p?(Pe(i.CULL_FACE),N!==L&&(N===Fu?i.cullFace(i.BACK):N===Mp?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Ue(i.CULL_FACE),L=N}function Je(N){N!==G&&($&&i.lineWidth(N),G=N)}function ze(N,ne,j){N?(Pe(i.POLYGON_OFFSET_FILL),(U!==ne||X!==j)&&(U=ne,X=j,o.getReversed()&&(ne=-ne,j=-j),i.polygonOffset(ne,j))):Ue(i.POLYGON_OFFSET_FILL)}function $e(N){N?Pe(i.SCISSOR_TEST):Ue(i.SCISSOR_TEST)}function mt(N){N===void 0&&(N=i.TEXTURE0+J-1),ye!==N&&(i.activeTexture(N),ye=N)}function et(N,ne,j){j===void 0&&(ye===null?j=i.TEXTURE0+J-1:j=ye);let E=fe[j];E===void 0&&(E={type:void 0,texture:void 0},fe[j]=E),(E.type!==N||E.texture!==ne)&&(ye!==j&&(i.activeTexture(j),ye=j),i.bindTexture(N,ne||Ge[N]),E.type=N,E.texture=ne)}function W(){let N=fe[ye];N!==void 0&&N.type!==void 0&&(i.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function St(){try{i.compressedTexImage2D(...arguments)}catch(N){wt("WebGLState:",N)}}function st(){try{i.compressedTexImage3D(...arguments)}catch(N){wt("WebGLState:",N)}}function dt(){try{i.texSubImage2D(...arguments)}catch(N){wt("WebGLState:",N)}}function Ie(){try{i.texSubImage3D(...arguments)}catch(N){wt("WebGLState:",N)}}function Rt(){try{i.compressedTexSubImage2D(...arguments)}catch(N){wt("WebGLState:",N)}}function Xe(){try{i.compressedTexSubImage3D(...arguments)}catch(N){wt("WebGLState:",N)}}function at(){try{i.texStorage2D(...arguments)}catch(N){wt("WebGLState:",N)}}function B(){try{i.texStorage3D(...arguments)}catch(N){wt("WebGLState:",N)}}function w(){try{i.texImage2D(...arguments)}catch(N){wt("WebGLState:",N)}}function ae(){try{i.texImage3D(...arguments)}catch(N){wt("WebGLState:",N)}}function Te(N){return u[N]!==void 0?u[N]:i.getParameter(N)}function Se(N,ne){u[N]!==ne&&(i.pixelStorei(N,ne),u[N]=ne)}function De(N){de.equals(N)===!1&&(i.scissor(N.x,N.y,N.z,N.w),de.copy(N))}function q(N){we.equals(N)===!1&&(i.viewport(N.x,N.y,N.z,N.w),we.copy(N))}function V(N,ne){let j=c.get(ne);j===void 0&&(j=new WeakMap,c.set(ne,j));let E=j.get(N);E===void 0&&(E=i.getUniformBlockIndex(ne,N.name),i.uniformBlockBinding(ne,E,E),j.set(N,E))}function H(N,ne,j){let D=c.get(ne).get(N);l[D]!==j&&(i.bindBufferBase(i.UNIFORM_BUFFER,D,j),l[D]=j)}function ee(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},u={},ye=null,fe={},d={},l={},f=new WeakMap,g=[],M=null,m=!1,p=null,y=null,_=null,S=null,R=null,T=null,v=null,b=new Ze(0,0,0),I=0,A=!1,F=null,L=null,G=null,U=null,X=null,de.set(0,0,i.canvas.width,i.canvas.height),we.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:Pe,disable:Ue,bindFramebuffer:lt,drawBuffers:We,useProgram:ot,setBlending:Z,setMaterial:x,setFlipSided:Me,setCullFace:Ee,setLineWidth:Je,setPolygonOffset:ze,setScissorTest:$e,activeTexture:mt,bindTexture:et,unbindTexture:W,compressedTexImage2D:St,compressedTexImage3D:st,texImage2D:w,texImage3D:ae,pixelStorei:Se,getParameter:Te,updateUBOMapping:V,uniformBlockBinding:H,texStorage2D:at,texStorage3D:B,texSubImage2D:dt,texSubImage3D:Ie,compressedTexSubImage2D:Rt,compressedTexSubImage3D:Xe,scissor:De,viewport:q,reset:ee}}function zM(i,e,t,n,s,r,o){let a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Ae,h=new WeakMap,u=new Set,d,f=new WeakMap,g=new Set,M=new FinalizationRegistry(B=>g.delete(B)),m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(B,w){return m?new OffscreenCanvas(B,w):so("canvas")}function y(B,w,ae){let Te=1,Se=at(B);if((Se.width>ae||Se.height>ae)&&(Te=ae/Math.max(Se.width,Se.height)),Te<1)if(typeof HTMLImageElement<"u"&&B instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&B instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&B instanceof ImageBitmap||typeof VideoFrame<"u"&&B instanceof VideoFrame){let De=Math.floor(Te*Se.width),q=Math.floor(Te*Se.height);d===void 0&&(d=p(De,q));let V=w?p(De,q):d;return V.width=De,V.height=q,V.getContext("2d").drawImage(B,0,0,De,q),yt("WebGLRenderer: Texture has been resized from ("+Se.width+"x"+Se.height+") to ("+De+"x"+q+")."),V}else return"data"in B&&yt("WebGLRenderer: Image in DataTexture is too big ("+Se.width+"x"+Se.height+")."),B;return B}function _(B){return B.generateMipmaps}function S(B){i.generateMipmap(B)}function R(B){return B.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:B.isWebGL3DRenderTarget?i.TEXTURE_3D:B.isWebGLArrayRenderTarget||B.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function T(B,w,ae,Te,Se,De=!1){if(B!==null){if(i[B]!==void 0)return i[B];yt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+B+"'")}let q;Te&&(q=e.get("EXT_texture_norm16"),q||yt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let V=w;if(w===i.RED&&(ae===i.FLOAT&&(V=i.R32F),ae===i.HALF_FLOAT&&(V=i.R16F),ae===i.UNSIGNED_BYTE&&(V=i.R8),ae===i.UNSIGNED_SHORT&&q&&(V=q.R16_EXT),ae===i.SHORT&&q&&(V=q.R16_SNORM_EXT)),w===i.RED_INTEGER&&(ae===i.UNSIGNED_BYTE&&(V=i.R8UI),ae===i.UNSIGNED_SHORT&&(V=i.R16UI),ae===i.UNSIGNED_INT&&(V=i.R32UI),ae===i.BYTE&&(V=i.R8I),ae===i.SHORT&&(V=i.R16I),ae===i.INT&&(V=i.R32I)),w===i.RG&&(ae===i.FLOAT&&(V=i.RG32F),ae===i.HALF_FLOAT&&(V=i.RG16F),ae===i.UNSIGNED_BYTE&&(V=i.RG8),ae===i.UNSIGNED_SHORT&&q&&(V=q.RG16_EXT),ae===i.SHORT&&q&&(V=q.RG16_SNORM_EXT)),w===i.RG_INTEGER&&(ae===i.UNSIGNED_BYTE&&(V=i.RG8UI),ae===i.UNSIGNED_SHORT&&(V=i.RG16UI),ae===i.UNSIGNED_INT&&(V=i.RG32UI),ae===i.BYTE&&(V=i.RG8I),ae===i.SHORT&&(V=i.RG16I),ae===i.INT&&(V=i.RG32I)),w===i.RGB_INTEGER&&(ae===i.UNSIGNED_BYTE&&(V=i.RGB8UI),ae===i.UNSIGNED_SHORT&&(V=i.RGB16UI),ae===i.UNSIGNED_INT&&(V=i.RGB32UI),ae===i.BYTE&&(V=i.RGB8I),ae===i.SHORT&&(V=i.RGB16I),ae===i.INT&&(V=i.RGB32I)),w===i.RGBA_INTEGER&&(ae===i.UNSIGNED_BYTE&&(V=i.RGBA8UI),ae===i.UNSIGNED_SHORT&&(V=i.RGBA16UI),ae===i.UNSIGNED_INT&&(V=i.RGBA32UI),ae===i.BYTE&&(V=i.RGBA8I),ae===i.SHORT&&(V=i.RGBA16I),ae===i.INT&&(V=i.RGBA32I)),w===i.RGB&&(ae===i.UNSIGNED_SHORT&&q&&(V=q.RGB16_EXT),ae===i.SHORT&&q&&(V=q.RGB16_SNORM_EXT),ae===i.UNSIGNED_INT_5_9_9_9_REV&&(V=i.RGB9_E5),ae===i.UNSIGNED_INT_10F_11F_11F_REV&&(V=i.R11F_G11F_B10F)),w===i.RGBA){let H=De?sa:Bt.getTransfer(Se);ae===i.FLOAT&&(V=i.RGBA32F),ae===i.HALF_FLOAT&&(V=i.RGBA16F),ae===i.UNSIGNED_BYTE&&(V=H===sn?i.SRGB8_ALPHA8:i.RGBA8),ae===i.UNSIGNED_SHORT&&q&&(V=q.RGBA16_EXT),ae===i.SHORT&&q&&(V=q.RGBA16_SNORM_EXT),ae===i.UNSIGNED_SHORT_4_4_4_4&&(V=i.RGBA4),ae===i.UNSIGNED_SHORT_5_5_5_1&&(V=i.RGB5_A1)}return(V===i.R16F||V===i.R32F||V===i.RG16F||V===i.RG32F||V===i.RGBA16F||V===i.RGBA32F)&&e.get("EXT_color_buffer_float"),V}function v(B,w){let ae;return B?w===null||w===qi||w===Fs?ae=i.DEPTH24_STENCIL8:w===bi?ae=i.DEPTH32F_STENCIL8:w===bo&&(ae=i.DEPTH24_STENCIL8,yt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):w===null||w===qi||w===Fs?ae=i.DEPTH_COMPONENT24:w===bi?ae=i.DEPTH_COMPONENT32F:w===bo&&(ae=i.DEPTH_COMPONENT16),ae}function b(B,w){return _(B)===!0||B.isFramebufferTexture&&B.minFilter!==Pn&&B.minFilter!==Hn?Math.log2(Math.max(w.width,w.height))+1:B.mipmaps.length>0?B.mipmaps.length:B.isCompressedTexture&&Array.isArray(B.image)?w.mipmaps.length:1}function I(B){let w=new WeakRef(B);n.get(B).__ref=w,g.add(w),M.register(B,w,w)}function A(B){let w=n.get(B).__ref;w!==void 0&&(g.delete(w),M.unregister(w))}function F(B){G(B.target)}function L(B){U(B.target)}function G(B){B.removeEventListener("dispose",F),A(B),J(B),B.isVideoTexture&&h.delete(B),B.isHTMLTexture&&u.delete(B)}function U(B){B.removeEventListener("dispose",L),A(B),xe(B)}function X(){for(let B of g){let w=B.deref();w!==void 0&&(w.isRenderTarget===!0?U(w):G(w))}g.clear(),u.clear()}function J(B){let w=n.get(B);if(w.__webglInit===void 0)return;let ae=B.source,Te=f.get(ae);if(Te){let Se=Te[w.__cacheKey];Se.usedTimes--,Se.usedTimes===0&&$(B),Object.keys(Te).length===0&&f.delete(ae)}n.remove(B)}function $(B){let w=n.get(B);i.deleteTexture(w.__webglTexture);let ae=B.source,Te=f.get(ae);delete Te[w.__cacheKey],o.memory.textures--}function xe(B){let w=n.get(B);w.__depthDisposeCallback&&w.__depthDisposeCallback();let ae=B.depthTexture;if(ae&&ae.renderTarget===B&&G(ae),B.isWebGLCubeRenderTarget)for(let Se=0;Se<6;Se++){if(Array.isArray(w.__webglFramebuffer[Se]))for(let De=0;De<w.__webglFramebuffer[Se].length;De++)i.deleteFramebuffer(w.__webglFramebuffer[Se][De]);else i.deleteFramebuffer(w.__webglFramebuffer[Se]);w.__webglDepthbuffer&&i.deleteRenderbuffer(w.__webglDepthbuffer[Se])}else{if(Array.isArray(w.__webglFramebuffer))for(let Se=0;Se<w.__webglFramebuffer.length;Se++)i.deleteFramebuffer(w.__webglFramebuffer[Se]);else i.deleteFramebuffer(w.__webglFramebuffer);if(w.__webglDepthbuffer&&i.deleteRenderbuffer(w.__webglDepthbuffer),w.__webglMultisampledFramebuffer&&i.deleteFramebuffer(w.__webglMultisampledFramebuffer),w.__webglColorRenderbuffer)for(let Se=0;Se<w.__webglColorRenderbuffer.length;Se++)w.__webglColorRenderbuffer[Se]&&i.deleteRenderbuffer(w.__webglColorRenderbuffer[Se]);w.__webglDepthRenderbuffer&&i.deleteRenderbuffer(w.__webglDepthRenderbuffer)}let Te=B.textures;for(let Se=0,De=Te.length;Se<De;Se++){let q=n.get(Te[Se]);q.__webglTexture&&(i.deleteTexture(q.__webglTexture),o.memory.textures--),n.remove(Te[Se])}n.remove(B)}let se=0;function ye(){se=0}function fe(){return se}function _e(B){se=B}function Be(){let B=se;return B>=s.maxTextures&&yt("WebGLTextures: Trying to use "+(B+1)+" texture units while this GPU supports only "+s.maxTextures),se+=1,B}function de(B){let w=[];return w.push(B.wrapS),w.push(B.wrapT),w.push(B.wrapR||0),w.push(B.magFilter),w.push(B.minFilter),w.push(B.anisotropy),w.push(B.internalFormat),w.push(B.format),w.push(B.type),w.push(B.generateMipmaps),w.push(B.mipmapsAutoUpdate),w.push(B.premultiplyAlpha),w.push(B.flipY),w.push(B.unpackAlignment),w.push(B.colorSpace),w.join()}function we(B,w){let ae=n.get(B);if(B.isVideoTexture&&Rt(B),B.isRenderTargetTexture===!1&&B.isExternalTexture!==!0&&B.version>0&&ae.__version!==B.version){let Te=B.image;if(Te===null)yt("WebGLRenderer: Texture marked for update but no image data found.");else if(Te.complete===!1)yt("WebGLRenderer: Texture marked for update but image is incomplete");else{x(ae,B,w);return}}else B.isExternalTexture&&(ae.__webglTexture=B.sourceTexture?B.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,ae.__webglTexture,i.TEXTURE0+w)}function Le(B,w){let ae=n.get(B);if(B.isRenderTargetTexture===!1&&B.version>0&&ae.__version!==B.version){x(ae,B,w);return}else B.isExternalTexture&&(ae.__webglTexture=B.sourceTexture?B.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,ae.__webglTexture,i.TEXTURE0+w)}function Ge(B,w){let ae=n.get(B);if(B.isRenderTargetTexture===!1&&B.version>0&&ae.__version!==B.version){x(ae,B,w);return}t.bindTexture(i.TEXTURE_3D,ae.__webglTexture,i.TEXTURE0+w)}function Pe(B,w){let ae=n.get(B);if(B.version>0&&ae.__version!==B.version){Me(ae,B,w);return}t.bindTexture(i.TEXTURE_CUBE_MAP,ae.__webglTexture,i.TEXTURE0+w)}let Ue={[Yn]:i.REPEAT,[Ai]:i.CLAMP_TO_EDGE,[no]:i.MIRRORED_REPEAT},lt={[Pn]:i.NEAREST,[wc]:i.NEAREST_MIPMAP_NEAREST,[Ar]:i.NEAREST_MIPMAP_LINEAR,[Hn]:i.LINEAR,[So]:i.LINEAR_MIPMAP_NEAREST,[Li]:i.LINEAR_MIPMAP_LINEAR},We={[Wp]:i.NEVER,[Ju]:i.ALWAYS,[Xp]:i.LESS,[$u]:i.LEQUAL,[qp]:i.EQUAL,[Zu]:i.GEQUAL,[Yp]:i.GREATER,[Kp]:i.NOTEQUAL};function ot(B,w){if(w.type===bi&&e.has("OES_texture_float_linear")===!1&&(w.magFilter===Hn||w.magFilter===So||w.magFilter===Ar||w.magFilter===Li||w.minFilter===Hn||w.minFilter===So||w.minFilter===Ar||w.minFilter===Li)&&yt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(B,i.TEXTURE_WRAP_S,Ue[w.wrapS]),i.texParameteri(B,i.TEXTURE_WRAP_T,Ue[w.wrapT]),(B===i.TEXTURE_3D||B===i.TEXTURE_2D_ARRAY)&&i.texParameteri(B,i.TEXTURE_WRAP_R,Ue[w.wrapR]),i.texParameteri(B,i.TEXTURE_MAG_FILTER,lt[w.magFilter]),i.texParameteri(B,i.TEXTURE_MIN_FILTER,lt[w.minFilter]),w.compareFunction&&(i.texParameteri(B,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(B,i.TEXTURE_COMPARE_FUNC,We[w.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(w.magFilter===Pn||w.minFilter!==Ar&&w.minFilter!==Li||w.type===bi&&e.has("OES_texture_float_linear")===!1)return;if(w.anisotropy>1||n.get(w).__currentAnisotropy){let ae=e.get("EXT_texture_filter_anisotropic");i.texParameterf(B,ae.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(w.anisotropy,s.getMaxAnisotropy())),n.get(w).__currentAnisotropy=w.anisotropy}}}function ue(B,w){let ae=!1;B.__webglInit===void 0&&(B.__webglInit=!0,w.addEventListener("dispose",F),I(w));let Te=w.source,Se=f.get(Te);Se===void 0&&(Se={},f.set(Te,Se));let De=de(w);if(De!==B.__cacheKey){Se[De]===void 0&&(Se[De]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,ae=!0),Se[De].usedTimes++;let q=Se[B.__cacheKey];q!==void 0&&(Se[B.__cacheKey].usedTimes--,q.usedTimes===0&&$(w)),B.__cacheKey=De,B.__webglTexture=Se[De].texture}return ae}function Y(B,w,ae){return Math.floor(Math.floor(B/ae)/w)}function Z(B,w,ae,Te){let De=B.updateRanges;if(De.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,w.width,w.height,ae,Te,w.data);else{De.sort((N,ne)=>N.start-ne.start);let q=0;for(let N=1;N<De.length;N++){let ne=De[q],j=De[N],E=ne.start+ne.count,D=Y(j.start,w.width,4),z=Y(ne.start,w.width,4);j.start<=E+1&&D===z&&Y(j.start+j.count-1,w.width,4)===D?ne.count=Math.max(ne.count,j.start+j.count-ne.start):(++q,De[q]=j)}De.length=q+1;let V=t.getParameter(i.UNPACK_ROW_LENGTH),H=t.getParameter(i.UNPACK_SKIP_PIXELS),ee=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,w.width);for(let N=0,ne=De.length;N<ne;N++){let j=De[N],E=Math.floor(j.start/4),D=Math.ceil(j.count/4),z=E%w.width,ce=Math.floor(E/w.width),he=D,re=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,z),t.pixelStorei(i.UNPACK_SKIP_ROWS,ce),t.texSubImage2D(i.TEXTURE_2D,0,z,ce,he,re,ae,Te,w.data)}B.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,V),t.pixelStorei(i.UNPACK_SKIP_PIXELS,H),t.pixelStorei(i.UNPACK_SKIP_ROWS,ee)}}function x(B,w,ae){let Te=i.TEXTURE_2D;(w.isDataArrayTexture||w.isCompressedArrayTexture)&&(Te=i.TEXTURE_2D_ARRAY),w.isData3DTexture&&(Te=i.TEXTURE_3D);let Se=ue(B,w),De=w.source;t.bindTexture(Te,B.__webglTexture,i.TEXTURE0+ae);let q=n.get(De);if(De.version!==q.__version||Se===!0){if(t.activeTexture(i.TEXTURE0+ae),(typeof ImageBitmap<"u"&&w.image instanceof ImageBitmap)===!1){let re=Bt.getPrimaries(Bt.workingColorSpace),Re=w.colorSpace===Os?null:Bt.getPrimaries(w.colorSpace),be=w.colorSpace===Os||re===Re?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,w.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,be)}t.pixelStorei(i.UNPACK_ALIGNMENT,w.unpackAlignment);let H=y(w.image,!1,s.maxTextureSize);H=Xe(w,H);let ee=r.convert(w.format,w.colorSpace),N=r.convert(w.type),ne=T(w.internalFormat,ee,N,w.normalized,w.colorSpace,w.isVideoTexture);ot(Te,w);let j,E=w.mipmaps,D=w.isVideoTexture!==!0,z=q.__version===void 0||Se===!0,ce=De.dataReady,he=b(w,H);if(w.isDepthTexture)ne=v(w.format===Yi,w.type),z&&(D?t.texStorage2D(i.TEXTURE_2D,1,ne,H.width,H.height):t.texImage2D(i.TEXTURE_2D,0,ne,H.width,H.height,0,ee,N,null));else if(w.isDataTexture)if(E.length>0){D&&z&&t.texStorage2D(i.TEXTURE_2D,he,ne,E[0].width,E[0].height);for(let re=0,Re=E.length;re<Re;re++)j=E[re],D?ce&&t.texSubImage2D(i.TEXTURE_2D,re,0,0,j.width,j.height,ee,N,j.data):t.texImage2D(i.TEXTURE_2D,re,ne,j.width,j.height,0,ee,N,j.data);w.generateMipmaps=!1}else D?(z&&t.texStorage2D(i.TEXTURE_2D,he,ne,H.width,H.height),ce&&Z(w,H,ee,N)):t.texImage2D(i.TEXTURE_2D,0,ne,H.width,H.height,0,ee,N,H.data);else if(w.isCompressedTexture)if(w.isCompressedArrayTexture){D&&z&&t.texStorage3D(i.TEXTURE_2D_ARRAY,he,ne,E[0].width,E[0].height,H.depth);for(let re=0,Re=E.length;re<Re;re++)if(j=E[re],w.format!==xi)if(ee!==null)if(D){if(ce)if(w.layerUpdates.size>0){let be=ld(j.width,j.height,w.format,w.type);for(let ge of w.layerUpdates){let Ve=j.data.subarray(ge*be/j.data.BYTES_PER_ELEMENT,(ge+1)*be/j.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,re,0,0,ge,j.width,j.height,1,ee,Ve)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,re,0,0,0,j.width,j.height,H.depth,ee,j.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,re,ne,j.width,j.height,H.depth,0,j.data,0,0);else yt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else D?ce&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,re,0,0,0,j.width,j.height,H.depth,ee,N,j.data):t.texImage3D(i.TEXTURE_2D_ARRAY,re,ne,j.width,j.height,H.depth,0,ee,N,j.data);w.layerUpdates.size>0&&w.clearLayerUpdates()}else{D&&z&&t.texStorage2D(i.TEXTURE_2D,he,ne,E[0].width,E[0].height);for(let re=0,Re=E.length;re<Re;re++)j=E[re],w.format!==xi?ee!==null?D?ce&&t.compressedTexSubImage2D(i.TEXTURE_2D,re,0,0,j.width,j.height,ee,j.data):t.compressedTexImage2D(i.TEXTURE_2D,re,ne,j.width,j.height,0,j.data):yt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):D?ce&&t.texSubImage2D(i.TEXTURE_2D,re,0,0,j.width,j.height,ee,N,j.data):t.texImage2D(i.TEXTURE_2D,re,ne,j.width,j.height,0,ee,N,j.data)}else if(w.isDataArrayTexture)if(D){if(z&&t.texStorage3D(i.TEXTURE_2D_ARRAY,he,ne,H.width,H.height,H.depth),ce)if(w.layerUpdates.size>0){let re=ld(H.width,H.height,w.format,w.type);for(let Re of w.layerUpdates){let be=H.data.subarray(Re*re/H.data.BYTES_PER_ELEMENT,(Re+1)*re/H.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Re,H.width,H.height,1,ee,N,be)}w.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,H.width,H.height,H.depth,ee,N,H.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,ne,H.width,H.height,H.depth,0,ee,N,H.data);else if(w.isData3DTexture)D?(z&&t.texStorage3D(i.TEXTURE_3D,he,ne,H.width,H.height,H.depth),ce&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,H.width,H.height,H.depth,ee,N,H.data)):t.texImage3D(i.TEXTURE_3D,0,ne,H.width,H.height,H.depth,0,ee,N,H.data);else if(w.isFramebufferTexture){if(z)if(D)t.texStorage2D(i.TEXTURE_2D,he,ne,H.width,H.height);else{let re=H.width,Re=H.height;for(let be=0;be<he;be++)t.texImage2D(i.TEXTURE_2D,be,ne,re,Re,0,ee,N,null),re>>=1,Re>>=1}}else if(w.isHTMLTexture){if("texElementImage2D"in i){let re=i.canvas;if(re.hasAttribute("layoutsubtree")||re.setAttribute("layoutsubtree","true"),H.parentNode!==re){re.appendChild(H),u.add(w),re.onpaint=Re=>{let be=Re.changedElements;for(let ge of u)be.includes(ge.image)&&(ge.needsUpdate=!0)},re.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,H);else{let be=i.RGBA,ge=i.RGBA,Ve=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,be,ge,Ve,H)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(E.length>0){if(D&&z){let re=at(E[0]);t.texStorage2D(i.TEXTURE_2D,he,ne,re.width,re.height)}for(let re=0,Re=E.length;re<Re;re++)j=E[re],D?ce&&t.texSubImage2D(i.TEXTURE_2D,re,0,0,ee,N,j):t.texImage2D(i.TEXTURE_2D,re,ne,ee,N,j);w.generateMipmaps=!1}else if(D){if(z){let re=at(H);t.texStorage2D(i.TEXTURE_2D,he,ne,re.width,re.height)}ce&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,ee,N,H)}else t.texImage2D(i.TEXTURE_2D,0,ne,ee,N,H);_(w)&&w.mipmapsAutoUpdate===!0&&S(Te),q.__version=De.version,w.onUpdate&&w.onUpdate(w)}B.__version=w.version}function Me(B,w,ae){if(w.image.length!==6)return;let Te=ue(B,w),Se=w.source;t.bindTexture(i.TEXTURE_CUBE_MAP,B.__webglTexture,i.TEXTURE0+ae);let De=n.get(Se);if(Se.version!==De.__version||Te===!0){t.activeTexture(i.TEXTURE0+ae);let q=Bt.getPrimaries(Bt.workingColorSpace),V=w.colorSpace===Os?null:Bt.getPrimaries(w.colorSpace),H=w.colorSpace===Os||q===V?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,w.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,w.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,H);let ee=w.isCompressedTexture||w.image[0].isCompressedTexture,N=w.image[0]&&w.image[0].isDataTexture,ne=[];for(let ge=0;ge<6;ge++)!ee&&!N?ne[ge]=y(w.image[ge],!0,s.maxCubemapSize):ne[ge]=N?w.image[ge].image:w.image[ge],ne[ge]=Xe(w,ne[ge]);let j=ne[0],E=r.convert(w.format,w.colorSpace),D=r.convert(w.type),z=T(w.internalFormat,E,D,w.normalized,w.colorSpace),ce=w.isVideoTexture!==!0,he=De.__version===void 0||Te===!0,re=Se.dataReady,Re=b(w,j);ot(i.TEXTURE_CUBE_MAP,w);let be;if(w.isDepthTexture){if(z=v(w.format===Yi,w.type),he)if(ce)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,z,j.width,j.height);else for(let ge=0;ge<6;ge++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,z,j.width,j.height,0,E,D,null)}else if(ee){ce&&he&&t.texStorage2D(i.TEXTURE_CUBE_MAP,Re,z,j.width,j.height);for(let ge=0;ge<6;ge++){be=ne[ge].mipmaps;for(let Ve=0;Ve<be.length;Ve++){let nt=be[Ve];w.format!==xi?E!==null?ce?re&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,Ve,0,0,nt.width,nt.height,E,nt.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,Ve,z,nt.width,nt.height,0,nt.data):yt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):ce?re&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,Ve,0,0,nt.width,nt.height,E,D,nt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,Ve,z,nt.width,nt.height,0,E,D,nt.data)}}}else{if(be=w.mipmaps,ce&&he){be.length>0&&Re++;let ge=at(ne[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,Re,z,ge.width,ge.height)}for(let ge=0;ge<6;ge++)if(N){ce?re&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,0,0,ne[ge].width,ne[ge].height,E,D,ne[ge].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,z,ne[ge].width,ne[ge].height,0,E,D,ne[ge].data);for(let Ve=0;Ve<be.length;Ve++){let vt=be[Ve].image[ge].image;ce?re&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,Ve+1,0,0,vt.width,vt.height,E,D,vt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,Ve+1,z,vt.width,vt.height,0,E,D,vt.data)}}else{ce?re&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,0,0,E,D,ne[ge]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,z,E,D,ne[ge]);for(let Ve=0;Ve<be.length;Ve++){let nt=be[Ve];ce?re&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,Ve+1,0,0,E,D,nt.image[ge]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,Ve+1,z,E,D,nt.image[ge])}}}_(w)&&w.mipmapsAutoUpdate===!0&&S(i.TEXTURE_CUBE_MAP),De.__version=Se.version,w.onUpdate&&w.onUpdate(w)}B.__version=w.version}function Ee(B,w,ae,Te,Se,De){let q=r.convert(ae.format,ae.colorSpace),V=r.convert(ae.type),H=T(ae.internalFormat,q,V,ae.normalized,ae.colorSpace),ee=n.get(w),N=n.get(ae);if(N.__renderTarget=w,!ee.__hasExternalTextures){let ne=Math.max(1,w.width>>De),j=Math.max(1,w.height>>De);Se===i.TEXTURE_3D||Se===i.TEXTURE_2D_ARRAY?t.texImage3D(Se,De,H,ne,j,w.depth,0,q,V,null):t.texImage2D(Se,De,H,ne,j,0,q,V,null)}t.bindFramebuffer(i.FRAMEBUFFER,B),Ie(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Te,Se,N.__webglTexture,0,dt(w)):(Se===i.TEXTURE_2D||Se>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&Se<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,Te,Se,N.__webglTexture,De),t.bindFramebuffer(i.FRAMEBUFFER,null)}function Je(B,w,ae){if(i.bindRenderbuffer(i.RENDERBUFFER,B),w.depthBuffer){let Te=w.depthTexture,Se=Te&&Te.isDepthTexture?Te.type:null,De=v(w.stencilBuffer,Se),q=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;Ie(w)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,dt(w),De,w.width,w.height):ae?i.renderbufferStorageMultisample(i.RENDERBUFFER,dt(w),De,w.width,w.height):i.renderbufferStorage(i.RENDERBUFFER,De,w.width,w.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,q,i.RENDERBUFFER,B)}else{let Te=w.textures;for(let Se=0;Se<Te.length;Se++){let De=Te[Se],q=r.convert(De.format,De.colorSpace),V=r.convert(De.type),H=T(De.internalFormat,q,V,De.normalized,De.colorSpace);Ie(w)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,dt(w),H,w.width,w.height):ae?i.renderbufferStorageMultisample(i.RENDERBUFFER,dt(w),H,w.width,w.height):i.renderbufferStorage(i.RENDERBUFFER,H,w.width,w.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function ze(B,w,ae){let Te=w.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,B),!(w.depthTexture&&w.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let Se=n.get(w.depthTexture);Se.__renderTarget=w;let De=Te?w.depthTexture.image[0]:w.depthTexture.image;(!Se.__webglTexture||De.width!==w.width||De.height!==w.height)&&(De.width=w.width,De.height=w.height,w.depthTexture.needsUpdate=!0),Te?Pe(w.depthTexture,0):we(w.depthTexture,0);let q=Se.__webglTexture,V=dt(w),H=Te?i.TEXTURE_CUBE_MAP_POSITIVE_X+ae:i.TEXTURE_2D,ee=w.depthTexture.format===Yi?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(w.depthTexture.format===Es)Ie(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ee,H,q,0,V):i.framebufferTexture2D(i.FRAMEBUFFER,ee,H,q,0);else if(w.depthTexture.format===Yi)Ie(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ee,H,q,0,V):i.framebufferTexture2D(i.FRAMEBUFFER,ee,H,q,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function $e(B){let w=n.get(B),ae=B.isWebGLCubeRenderTarget===!0;if(w.__boundDepthTexture!==B.depthTexture){let Te=B.depthTexture;if(w.__depthDisposeCallback&&w.__depthDisposeCallback(),Te){let Se=()=>{delete w.__boundDepthTexture,delete w.__depthDisposeCallback,Te.removeEventListener("dispose",Se)};Te.addEventListener("dispose",Se),w.__depthDisposeCallback=Se}w.__boundDepthTexture=Te}if(B.depthTexture&&!w.__autoAllocateDepthBuffer)if(ae)for(let Te=0;Te<6;Te++)ze(w.__webglFramebuffer[Te],B,Te);else B.texture.mipmaps.length>0?ze(w.__webglFramebuffer[0],B,0):ze(w.__webglFramebuffer,B,0);else if(ae){w.__webglDepthbuffer=[];for(let Te=0;Te<6;Te++)if(t.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer[Te]),w.__webglDepthbuffer[Te]===void 0)w.__webglDepthbuffer[Te]=i.createRenderbuffer(),Je(w.__webglDepthbuffer[Te],B,!1);else{let Se=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,De=w.__webglDepthbuffer[Te];i.bindRenderbuffer(i.RENDERBUFFER,De),i.framebufferRenderbuffer(i.FRAMEBUFFER,Se,i.RENDERBUFFER,De)}}else if(B.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer),w.__webglDepthbuffer===void 0)w.__webglDepthbuffer=i.createRenderbuffer(),Je(w.__webglDepthbuffer,B,!1);else{let Se=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,De=w.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,De),i.framebufferRenderbuffer(i.FRAMEBUFFER,Se,i.RENDERBUFFER,De)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function mt(B,w,ae){let Te=n.get(B);w!==void 0&&Ee(Te.__webglFramebuffer,B,B.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),ae!==void 0&&$e(B)}function et(B){let w=B.texture,ae=n.get(B),Te=n.get(w);B.addEventListener("dispose",L),I(B);let Se=B.textures,De=B.isWebGLCubeRenderTarget===!0,q=Se.length>1;if(q||(Te.__webglTexture===void 0&&(Te.__webglTexture=i.createTexture()),Te.__version=w.version,o.memory.textures++),De){ae.__webglFramebuffer=[];for(let V=0;V<6;V++)if(w.mipmaps.length>0){ae.__webglFramebuffer[V]=[];for(let H=0;H<w.mipmaps.length;H++)ae.__webglFramebuffer[V][H]=i.createFramebuffer()}else ae.__webglFramebuffer[V]=i.createFramebuffer()}else{if(w.mipmaps.length>0){ae.__webglFramebuffer=[];for(let V=0;V<w.mipmaps.length;V++)ae.__webglFramebuffer[V]=i.createFramebuffer()}else ae.__webglFramebuffer=i.createFramebuffer();if(q)for(let V=0,H=Se.length;V<H;V++){let ee=n.get(Se[V]);ee.__webglTexture===void 0&&(ee.__webglTexture=i.createTexture(),o.memory.textures++)}if(B.samples>0&&Ie(B)===!1){ae.__webglMultisampledFramebuffer=i.createFramebuffer(),ae.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,ae.__webglMultisampledFramebuffer);for(let V=0;V<Se.length;V++){let H=Se[V];ae.__webglColorRenderbuffer[V]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,ae.__webglColorRenderbuffer[V]);let ee=r.convert(H.format,H.colorSpace),N=r.convert(H.type),ne=T(H.internalFormat,ee,N,H.normalized,H.colorSpace,B.isXRRenderTarget===!0),j=dt(B);i.renderbufferStorageMultisample(i.RENDERBUFFER,j,ne,B.width,B.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+V,i.RENDERBUFFER,ae.__webglColorRenderbuffer[V])}i.bindRenderbuffer(i.RENDERBUFFER,null),B.depthBuffer&&(ae.__webglDepthRenderbuffer=i.createRenderbuffer(),Je(ae.__webglDepthRenderbuffer,B,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(De){t.bindTexture(i.TEXTURE_CUBE_MAP,Te.__webglTexture),ot(i.TEXTURE_CUBE_MAP,w);for(let V=0;V<6;V++)if(w.mipmaps.length>0)for(let H=0;H<w.mipmaps.length;H++)Ee(ae.__webglFramebuffer[V][H],B,w,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+V,H);else Ee(ae.__webglFramebuffer[V],B,w,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+V,0);_(w)?S(i.TEXTURE_CUBE_MAP):w.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,w.mipmaps.length-1),t.unbindTexture()}else if(q){for(let V=0,H=Se.length;V<H;V++){let ee=Se[V],N=n.get(ee),ne=i.TEXTURE_2D;(B.isWebGL3DRenderTarget||B.isWebGLArrayRenderTarget)&&(ne=B.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(ne,N.__webglTexture),ot(ne,ee),Ee(ae.__webglFramebuffer,B,ee,i.COLOR_ATTACHMENT0+V,ne,0),_(ee)&&S(ne)}t.unbindTexture()}else{let V=i.TEXTURE_2D;if((B.isWebGL3DRenderTarget||B.isWebGLArrayRenderTarget)&&(V=B.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(V,Te.__webglTexture),ot(V,w),w.mipmaps.length>0)for(let H=0;H<w.mipmaps.length;H++)Ee(ae.__webglFramebuffer[H],B,w,i.COLOR_ATTACHMENT0,V,H);else Ee(ae.__webglFramebuffer,B,w,i.COLOR_ATTACHMENT0,V,0);_(w)?S(V):w.mipmaps.length>0&&i.texParameteri(V,i.TEXTURE_MAX_LEVEL,w.mipmaps.length-1),t.unbindTexture()}B.depthBuffer&&$e(B)}function W(B){let w=B.textures;for(let ae=0,Te=w.length;ae<Te;ae++){let Se=w[ae];if(_(Se)&&Se.mipmapsAutoUpdate===!0){let De=R(B),q=n.get(Se).__webglTexture;t.bindTexture(De,q),S(De),t.unbindTexture()}}}let St=[];function st(B){if(B.samples>0){if(Ie(B)===!1){let w=B.textures,ae=B.width,Te=B.height,Se=i.COLOR_BUFFER_BIT,De=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,q=n.get(B),V=w.length>1;if(V)for(let ee=0;ee<w.length;ee++)t.bindFramebuffer(i.FRAMEBUFFER,q.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,q.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,q.__webglMultisampledFramebuffer),B.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglFramebuffer);for(let ee=0;ee<w.length;ee++){if(B.resolveDepthBuffer&&(B.depthBuffer&&(Se|=i.DEPTH_BUFFER_BIT),B.stencilBuffer&&B.resolveStencilBuffer&&(Se|=i.STENCIL_BUFFER_BIT)),V){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,q.__webglColorRenderbuffer[ee]);let N=n.get(w[ee]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,N,0)}i.blitFramebuffer(0,0,ae,Te,0,0,ae,Te,Se,i.NEAREST),l===!0&&(St.length=0,St.push(i.COLOR_ATTACHMENT0+ee),B.depthBuffer&&B.storeMultisampledDepthBuffer===!1&&St.push(De),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,St))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),V)for(let ee=0;ee<w.length;ee++){t.bindFramebuffer(i.FRAMEBUFFER,q.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.RENDERBUFFER,q.__webglColorRenderbuffer[ee]);let N=n.get(w[ee]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,q.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.TEXTURE_2D,N,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglMultisampledFramebuffer)}else if(B.depthBuffer&&B.storeMultisampledDepthBuffer===!1&&l){let w=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[w])}}}function dt(B){return Math.min(s.maxSamples,B.samples)}function Ie(B){let w=n.get(B);return B.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&w.__useRenderToTexture!==!1}function Rt(B){let w=o.render.frame;h.get(B)!==w&&(h.set(B,w),B.update())}function Xe(B,w){let ae=B.colorSpace,Te=B.format,Se=B.type;return B.isCompressedTexture===!0||B.isVideoTexture===!0||ae!==ui&&ae!==Os&&(Bt.getTransfer(ae)===sn?(Te!==xi||Se!==oi)&&yt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):wt("WebGLTextures: Unsupported texture color space:",ae)),w}function at(B){return typeof HTMLImageElement<"u"&&B instanceof HTMLImageElement?(c.width=B.naturalWidth||B.width,c.height=B.naturalHeight||B.height):typeof VideoFrame<"u"&&B instanceof VideoFrame?(c.width=B.displayWidth,c.height=B.displayHeight):(c.width=B.width,c.height=B.height),c}this.allocateTextureUnit=Be,this.resetTextureUnits=ye,this.getTextureUnits=fe,this.setTextureUnits=_e,this.setTexture2D=we,this.setTexture2DArray=Le,this.setTexture3D=Ge,this.setTextureCube=Pe,this.rebindTextures=mt,this.setupRenderTarget=et,this.updateRenderTargetMipmap=W,this.updateMultisampleRenderTarget=st,this.setupDepthRenderbuffer=$e,this.setupFrameBufferTexture=Ee,this.useMultisampledRTT=Ie,this.dispose=X}function HM(i,e){function t(n,s=Os){let r,o=Bt.getTransfer(s);if(n===oi)return i.UNSIGNED_BYTE;if(n===Rc)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Cc)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Wu)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Xu)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Gu)return i.BYTE;if(n===Vu)return i.SHORT;if(n===bo)return i.UNSIGNED_SHORT;if(n===Ac)return i.INT;if(n===qi)return i.UNSIGNED_INT;if(n===bi)return i.FLOAT;if(n===kn)return i.HALF_FLOAT;if(n===qu)return i.ALPHA;if(n===Yu)return i.RGB;if(n===xi)return i.RGBA;if(n===Es)return i.DEPTH_COMPONENT;if(n===Yi)return i.DEPTH_STENCIL;if(n===Pc)return i.RED;if(n===Ic)return i.RED_INTEGER;if(n===ir)return i.RG;if(n===Lc)return i.RG_INTEGER;if(n===Dc)return i.RGBA_INTEGER;if(n===Xa||n===qa||n===Ya||n===Ka)if(o===sn)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Xa)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===qa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Ya)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Ka)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Xa)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===qa)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Ya)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Ka)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Nc||n===Uc||n===Fc||n===Oc)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Nc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Uc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Fc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Oc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Bc||n===kc||n===zc||n===Hc||n===Gc||n===$a||n===Vc)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Bc||n===kc)return o===sn?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===zc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Hc)return r.COMPRESSED_R11_EAC;if(n===Gc)return r.COMPRESSED_SIGNED_R11_EAC;if(n===$a)return r.COMPRESSED_RG11_EAC;if(n===Vc)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Wc||n===Xc||n===qc||n===Yc||n===Kc||n===$c||n===Zc||n===Jc||n===jc||n===Qc||n===eh||n===th||n===nh||n===ih)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Wc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Xc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===qc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Yc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Kc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===$c)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Zc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Jc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===jc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Qc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===eh)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===th)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===nh)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===ih)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===sh||n===rh||n===oh)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===sh)return o===sn?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===rh)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===oh)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===ah||n===lh||n===Za||n===ch)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===ah)return r.COMPRESSED_RED_RGTC1_EXT;if(n===lh)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Za)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===ch)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Fs?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}function XM(i,e){function t(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,rd(i)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,y,_,S){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?r(m,p):p.isMeshLambertMaterial?(r(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(r(m,p),u(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(r(m,p),d(m,p),p.isMeshPhysicalMaterial&&f(m,p,S)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),M(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(o(m,p),p.isLineDashedMaterial&&a(m,p)):p.isPointsMaterial?l(m,p,y,_):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,t(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===Ln&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,t(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===Ln&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,t(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,t(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,t(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let y=e.get(p),_=y.envMap,S=y.envMapRotation;_&&(m.envMap.value=_,m.envMapRotation.value.setFromMatrix4(WM.makeRotationFromEuler(S)).transpose(),_.isCubeTexture&&_.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(Bm),m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,t(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,t(p.aoMap,m.aoMapTransform))}function o(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform))}function a(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function l(m,p,y,_){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*y,m.scale.value=_*.5,p.map&&(m.map.value=p.map,t(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function u(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function d(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,t(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,t(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function f(m,p,y){m.ior.value=p.ior,p.diffuseRoughness>0&&(m.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=p.diffuseRoughnessMap,t(p.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,t(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,t(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,t(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,t(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,t(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Ln&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.retroreflectivity>0&&(m.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,t(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,t(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=y.texture,m.transmissionSamplerSize.value.set(y.width,y.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,t(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,t(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,t(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,t(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,t(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function M(m,p){let y=e.get(p).light;m.referencePosition.value.setFromMatrixPosition(y.matrixWorld),m.nearDistance.value=y.shadow.camera.near,m.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function qM(i,e,t,n){let s={},r={};function o(y,_){let S=_.program;n.uniformBlockBinding(y,S,s[y.id])}function a(y,_){let S=s[y.id];S===void 0&&(g(y),S=l(y),s[y.id]=S,y.addEventListener("dispose",m));let R=_.program;n.updateUBOMapping(y,R);let T=e.render.frame;r[y.id]!==T&&(c(y),r[y.id]=T)}function l(y){let _=i.createBuffer(),S=y.__size,R=y.usage;return i.bindBuffer(i.UNIFORM_BUFFER,_),i.bufferData(i.UNIFORM_BUFFER,S,R),i.bindBuffer(i.UNIFORM_BUFFER,null),_}function c(y){let _=s[y.id],S=y.uniforms,R=y.__cache;i.bindBuffer(i.UNIFORM_BUFFER,_);for(let T=0,v=S.length;T<v;T++){let b=S[T];if(Array.isArray(b))for(let I=0,A=b.length;I<A;I++)h(b[I],T,I,R);else h(b,T,0,R)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(y,_,S,R){if(d(y,_,S,R)===!0){let T=y.__offset,v=y.value;if(Array.isArray(v)){let b=0;for(let I=0;I<v.length;I++){let A=v[I],F=M(A,!0);u(A,y.__data,b),b+=F.storage/Float32Array.BYTES_PER_ELEMENT}}else u(v,y.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,T,y.__data)}}function u(y,_,S){typeof y=="number"||typeof y=="boolean"?_[S]=y:y.isMatrix3?(_[S]=y.elements[0],_[S+1]=y.elements[1],_[S+2]=y.elements[2],_[S+3]=0,_[S+4]=y.elements[3],_[S+5]=y.elements[4],_[S+6]=y.elements[5],_[S+7]=0,_[S+8]=y.elements[6],_[S+9]=y.elements[7],_[S+10]=y.elements[8],_[S+11]=0):ArrayBuffer.isView(y)?_.set(y.subarray(0,_.length-S),S):y.toArray(_,S)}function d(y,_,S,R){let T=y.value,v=_+"_"+S;if(Array.isArray(T)){R[v]===void 0&&(R[v]=[]);let b=R[v],I=!1;for(let A=0;A<T.length;A++)f(T[A],b,A)===!0&&(I=!0);return I}return f(T,R,v)}function f(y,_,S){if(_[S]===void 0)return typeof y=="number"||typeof y=="boolean"?_[S]=y:ArrayBuffer.isView(y)?_[S]=y.slice():_[S]=y.clone(),!0;{let R=_[S];if(typeof y=="number"||typeof y=="boolean"){if(R!==y)return _[S]=y,!0}else{if(ArrayBuffer.isView(y))return!0;if(R.equals(y)===!1)return R.copy(y),!0}}return!1}function g(y){let _=y.uniforms,S=0,R=16;for(let v=0,b=_.length;v<b;v++){let I=Array.isArray(_[v])?_[v]:[_[v]];for(let A=0,F=I.length;A<F;A++){let L=I[A],G=Array.isArray(L.value)?L.value:[L.value],U=Array.isArray(_[v])||Array.isArray(L.value),X=S;for(let $=0,xe=G.length;$<xe;$++){let se=G[$],ye=M(se,U),fe=S%R,_e=fe%ye.boundary,Be=fe+_e;S+=_e,Be!==0&&R-Be<ye.storage&&(S+=R-Be),$===0&&(X=S),S+=ye.storage}let J=L.type==="int"?Int32Array:L.type==="uint"?Uint32Array:Float32Array;L.__data=new J((S-X)/Float32Array.BYTES_PER_ELEMENT),L.__offset=X}}let T=S%R;return T>0&&(S+=R-T),y.__size=S,y.__cache={},this}function M(y,_){let S={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(S.boundary=4,S.storage=4):y.isVector2?(S.boundary=8,S.storage=8):y.isVector3||y.isColor?(S.boundary=16,S.storage=12):y.isVector4?(S.boundary=16,S.storage=16):y.isMatrix3?(S.boundary=16,S.storage=48):y.isMatrix4?(S.boundary=16,S.storage=64):y.isTexture?yt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(y)?(S.boundary=16,S.storage=y.byteLength):yt("WebGLRenderer: Unsupported uniform value type.",y),_===!0&&(S.boundary=16,S.storage=Math.ceil(S.storage/16)*16),S}function m(y){let _=y.target;_.removeEventListener("dispose",m),i.deleteBuffer(s[_.id]),delete s[_.id],delete r[_.id]}function p(){for(let y in s)i.deleteBuffer(s[y]);s={},r={}}return{bind:o,update:a,dispose:p}}function KM(){return ls===null&&(ls=new ns(YM,16,16,ir,kn),ls.name="DFG_LUT",ls.minFilter=Hn,ls.magFilter=Hn,ls.wrapS=Ai,ls.wrapT=Ai,ls.generateMipmaps=!1,ls.needsUpdate=!0),ls}var ux,dx,fx,px,mx,gx,xx,vx,yx,_x,Mx,Sx,bx,Ex,Tx,wx,Ax,Rx,Cx,Px,Ix,Lx,Dx,Nx,Ux,Fx,Ox,Bx,kx,zx,Hx,Gx,Vx,Wx,Xx,qx,Yx,Kx,$x,Zx,Jx,jx,Qx,ev,tv,nv,iv,sv,rv,ov,av,lv,cv,hv,uv,dv,fv,pv,mv,gv,xv,vv,yv,_v,Mv,Sv,bv,Ev,Tv,wv,Av,Rv,Cv,Pv,Iv,Lv,Dv,Nv,Uv,Fv,Ov,Bv,kv,zv,Hv,Gv,Vv,Wv,Xv,qv,Yv,Kv,$v,Zv,Jv,jv,Qv,ey,ty,ny,iy,sy,ry,oy,ay,ly,cy,hy,uy,dy,fy,py,my,gy,xy,vy,yy,_y,My,Sy,by,Ey,Ty,wy,Ay,Ry,Cy,Py,Iy,Ly,Dy,Ny,Uy,Fy,Oy,By,ky,zy,Hy,Gy,Vy,kt,Qe,cs,dh,Wy,Cm,el,am,Zy,Jy,Pm,Im,jy,Qy,e_,Ao,u_,Lm,Dm,Nm,Um,Fm,Om,um,dm,fm,pm,mm,dd,fd,pd,hd,wo,eM,tM,vm,rM,fh,uM,fM,mM,xM,yM,SM,gd,xd,PM,NM,UM,FM,OM,Am,ja,ud,GM,VM,vd,yd,WM,Bm,YM,ls,ph,Tn=Xh(()=>{cd();cd();ux=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,dx=`#ifdef USE_ALPHAHASH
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
#endif`,fx=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,px=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,mx=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,gx=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,xx=`#ifdef USE_AOMAP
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
#endif`,vx=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,yx=`#ifdef USE_BATCHING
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
#endif`,_x=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Mx=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Sx=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bx=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Ex=`#ifdef USE_IRIDESCENCE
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
#endif`,Tx=`#ifdef USE_BUMPMAP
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
#endif`,wx=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Ax=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Rx=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Cx=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Px=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Ix=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Lx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Dx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Nx=`#define PI 3.141592653589793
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
} // validated`,Ux=`vec3 transformedNormal = objectNormal;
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
#endif`,Fx=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Ox=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Bx=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,kx=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,zx="gl_FragColor = linearToOutputTexel( gl_FragColor );",Hx=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Gx=`#ifdef USE_ENVMAP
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
#endif`,Vx=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Wx=`#ifdef USE_ENVMAP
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
#endif`,Xx=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,qx=`#ifdef USE_ENVMAP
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
#endif`,Yx=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Kx=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,$x=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Zx=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Jx=`#ifdef USE_GRADIENTMAP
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
}`,jx=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Qx=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,ev=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,tv=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,nv=`#ifdef USE_ENVMAP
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
#endif`,iv=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,sv=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,rv=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,ov=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,av=`PhysicalMaterial material;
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
#endif`,lv=`uniform sampler2D dfgLUT;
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
}`,cv=`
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
#endif`,hv=`#if defined( RE_IndirectDiffuse )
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
#endif`,uv=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,dv=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,fv=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,pv=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,mv=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,gv=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,xv=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,vv=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,yv=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,_v=`#if defined( USE_POINTS_UV )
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
#endif`,Mv=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Sv=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,bv=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Ev=`#if defined( USE_MORPHCOLORS )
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
#endif`,Tv=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,wv=`#ifdef USE_MORPHTARGETS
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
#endif`,Av=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Rv=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Cv=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Pv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Iv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Lv=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Dv=`#ifdef USE_NORMALMAP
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
#endif`,Nv=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Uv=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Fv=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Ov=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Bv=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,kv=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,zv=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Hv=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Gv=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Vv=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Wv=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Xv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,qv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Yv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Kv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,$v=`float getShadowMask() {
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
}`,Zv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Jv=`#ifdef USE_SKINNING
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
#endif`,jv=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Qv=`#ifdef USE_SKINNING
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
#endif`,ey=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,ty=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,ny=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,iy=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,sy=`#ifdef USE_TRANSMISSION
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
#endif`,ry=`#ifdef USE_TRANSMISSION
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
#endif`,oy=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ay=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ly=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,cy=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,hy=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,uy=`uniform sampler2D t2D;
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
}`,dy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,fy=`uniform float backgroundBlurriness;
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
}`,py=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,my=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,gy=`#include <common>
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
}`,xy=`#if DEPTH_PACKING == 3200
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
}`,vy=`#define DISTANCE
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
}`,yy=`#define DISTANCE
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
}`,_y=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,My=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Sy=`uniform float scale;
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
}`,by=`uniform vec3 diffuse;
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
}`,Ey=`#include <common>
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
}`,Ty=`uniform vec3 diffuse;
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
}`,wy=`#define LAMBERT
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
}`,Ay=`#define LAMBERT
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
}`,Ry=`#define MATCAP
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
}`,Cy=`#define MATCAP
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
}`,Py=`#define NORMAL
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
}`,Iy=`#define NORMAL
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
}`,Ly=`#define PHONG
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
}`,Dy=`#define PHONG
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
}`,Ny=`#define STANDARD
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
}`,Uy=`#define STANDARD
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
}`,Fy=`#define TOON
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
}`,Oy=`#define TOON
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
}`,By=`uniform float size;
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
}`,ky=`uniform vec3 diffuse;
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
}`,zy=`#include <common>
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
}`,Hy=`uniform vec3 color;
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
}`,Gy=`uniform float rotation;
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
}`,Vy=`uniform vec3 diffuse;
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
}`,kt={alphahash_fragment:ux,alphahash_pars_fragment:dx,alphamap_fragment:fx,alphamap_pars_fragment:px,alphatest_fragment:mx,alphatest_pars_fragment:gx,aomap_fragment:xx,aomap_pars_fragment:vx,batching_pars_vertex:yx,batching_vertex:_x,begin_vertex:Mx,beginnormal_vertex:Sx,bsdfs:bx,iridescence_fragment:Ex,bumpmap_pars_fragment:Tx,clipping_planes_fragment:wx,clipping_planes_pars_fragment:Ax,clipping_planes_pars_vertex:Rx,clipping_planes_vertex:Cx,color_fragment:Px,color_pars_fragment:Ix,color_pars_vertex:Lx,color_vertex:Dx,common:Nx,defaultnormal_vertex:Ux,displacementmap_pars_vertex:Fx,displacementmap_vertex:Ox,emissivemap_fragment:Bx,emissivemap_pars_fragment:kx,colorspace_fragment:zx,colorspace_pars_fragment:Hx,envmap_fragment:Gx,envmap_common_pars_fragment:Vx,envmap_pars_fragment:Wx,envmap_pars_vertex:Xx,envmap_physical_pars_fragment:nv,envmap_vertex:qx,fog_vertex:Yx,fog_pars_vertex:Kx,fog_fragment:$x,fog_pars_fragment:Zx,gradientmap_pars_fragment:Jx,lightmap_pars_fragment:jx,lights_lambert_fragment:Qx,lights_lambert_pars_fragment:ev,lights_pars_begin:tv,lights_toon_fragment:iv,lights_toon_pars_fragment:sv,lights_phong_fragment:rv,lights_phong_pars_fragment:ov,lights_physical_fragment:av,lights_physical_pars_fragment:lv,lights_fragment_begin:cv,lights_fragment_maps:hv,lights_fragment_end:uv,lightprobes_pars_fragment:dv,logdepthbuf_fragment:fv,logdepthbuf_pars_fragment:pv,logdepthbuf_pars_vertex:mv,logdepthbuf_vertex:gv,map_fragment:xv,map_pars_fragment:vv,map_particle_fragment:yv,map_particle_pars_fragment:_v,metalnessmap_fragment:Mv,metalnessmap_pars_fragment:Sv,morphinstance_vertex:bv,morphcolor_vertex:Ev,morphnormal_vertex:Tv,morphtarget_pars_vertex:wv,morphtarget_vertex:Av,normal_fragment_begin:Rv,normal_fragment_maps:Cv,normal_pars_fragment:Pv,normal_pars_vertex:Iv,normal_vertex:Lv,normalmap_pars_fragment:Dv,clearcoat_normal_fragment_begin:Nv,clearcoat_normal_fragment_maps:Uv,clearcoat_pars_fragment:Fv,iridescence_pars_fragment:Ov,opaque_fragment:Bv,packing:kv,premultiplied_alpha_fragment:zv,project_vertex:Hv,dithering_fragment:Gv,dithering_pars_fragment:Vv,roughnessmap_fragment:Wv,roughnessmap_pars_fragment:Xv,shadowmap_pars_fragment:qv,shadowmap_pars_vertex:Yv,shadowmap_vertex:Kv,shadowmask_pars_fragment:$v,skinbase_vertex:Zv,skinning_pars_vertex:Jv,skinning_vertex:jv,skinnormal_vertex:Qv,specularmap_fragment:ey,specularmap_pars_fragment:ty,tonemapping_fragment:ny,tonemapping_pars_fragment:iy,transmission_fragment:sy,transmission_pars_fragment:ry,uv_pars_fragment:oy,uv_pars_vertex:ay,uv_vertex:ly,worldpos_vertex:cy,background_vert:hy,background_frag:uy,backgroundCube_vert:dy,backgroundCube_frag:fy,cube_vert:py,cube_frag:my,depth_vert:gy,depth_frag:xy,distance_vert:vy,distance_frag:yy,equirect_vert:_y,equirect_frag:My,linedashed_vert:Sy,linedashed_frag:by,meshbasic_vert:Ey,meshbasic_frag:Ty,meshlambert_vert:wy,meshlambert_frag:Ay,meshmatcap_vert:Ry,meshmatcap_frag:Cy,meshnormal_vert:Py,meshnormal_frag:Iy,meshphong_vert:Ly,meshphong_frag:Dy,meshphysical_vert:Ny,meshphysical_frag:Uy,meshtoon_vert:Fy,meshtoon_frag:Oy,points_vert:By,points_frag:ky,shadow_vert:zy,shadow_frag:Hy,sprite_vert:Gy,sprite_frag:Vy},Qe={common:{diffuse:{value:new Ze(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Lt},alphaMap:{value:null},alphaMapTransform:{value:new Lt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Lt}},envmap:{envMap:{value:null},envMapRotation:{value:new Lt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Lt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Lt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Lt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Lt},normalScale:{value:new Ae(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Lt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Lt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Lt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Lt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ze(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Ze(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Lt},alphaTest:{value:0},uvTransform:{value:new Lt}},sprite:{diffuse:{value:new Ze(16777215)},opacity:{value:1},center:{value:new Ae(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Lt},alphaMap:{value:null},alphaMapTransform:{value:new Lt},alphaTest:{value:0}}},cs={basic:{uniforms:ai([Qe.common,Qe.specularmap,Qe.envmap,Qe.aomap,Qe.lightmap,Qe.fog]),vertexShader:kt.meshbasic_vert,fragmentShader:kt.meshbasic_frag},lambert:{uniforms:ai([Qe.common,Qe.specularmap,Qe.envmap,Qe.aomap,Qe.lightmap,Qe.emissivemap,Qe.bumpmap,Qe.normalmap,Qe.displacementmap,Qe.fog,Qe.lights,{emissive:{value:new Ze(0)},envMapIntensity:{value:1}}]),vertexShader:kt.meshlambert_vert,fragmentShader:kt.meshlambert_frag},phong:{uniforms:ai([Qe.common,Qe.specularmap,Qe.envmap,Qe.aomap,Qe.lightmap,Qe.emissivemap,Qe.bumpmap,Qe.normalmap,Qe.displacementmap,Qe.fog,Qe.lights,{emissive:{value:new Ze(0)},specular:{value:new Ze(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:kt.meshphong_vert,fragmentShader:kt.meshphong_frag},standard:{uniforms:ai([Qe.common,Qe.envmap,Qe.aomap,Qe.lightmap,Qe.emissivemap,Qe.bumpmap,Qe.normalmap,Qe.displacementmap,Qe.roughnessmap,Qe.metalnessmap,Qe.fog,Qe.lights,{emissive:{value:new Ze(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag},toon:{uniforms:ai([Qe.common,Qe.aomap,Qe.lightmap,Qe.emissivemap,Qe.bumpmap,Qe.normalmap,Qe.displacementmap,Qe.gradientmap,Qe.fog,Qe.lights,{emissive:{value:new Ze(0)}}]),vertexShader:kt.meshtoon_vert,fragmentShader:kt.meshtoon_frag},matcap:{uniforms:ai([Qe.common,Qe.bumpmap,Qe.normalmap,Qe.displacementmap,Qe.fog,{matcap:{value:null}}]),vertexShader:kt.meshmatcap_vert,fragmentShader:kt.meshmatcap_frag},points:{uniforms:ai([Qe.points,Qe.fog]),vertexShader:kt.points_vert,fragmentShader:kt.points_frag},dashed:{uniforms:ai([Qe.common,Qe.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:kt.linedashed_vert,fragmentShader:kt.linedashed_frag},depth:{uniforms:ai([Qe.common,Qe.displacementmap]),vertexShader:kt.depth_vert,fragmentShader:kt.depth_frag},normal:{uniforms:ai([Qe.common,Qe.bumpmap,Qe.normalmap,Qe.displacementmap,{opacity:{value:1}}]),vertexShader:kt.meshnormal_vert,fragmentShader:kt.meshnormal_frag},sprite:{uniforms:ai([Qe.sprite,Qe.fog]),vertexShader:kt.sprite_vert,fragmentShader:kt.sprite_frag},background:{uniforms:{uvTransform:{value:new Lt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:kt.background_vert,fragmentShader:kt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Lt}},vertexShader:kt.backgroundCube_vert,fragmentShader:kt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:kt.cube_vert,fragmentShader:kt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:kt.equirect_vert,fragmentShader:kt.equirect_frag},distance:{uniforms:ai([Qe.common,Qe.displacementmap,{referencePosition:{value:new O},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:kt.distance_vert,fragmentShader:kt.distance_frag},shadow:{uniforms:ai([Qe.lights,Qe.fog,{color:{value:new Ze(0)},opacity:{value:1}}]),vertexShader:kt.shadow_vert,fragmentShader:kt.shadow_frag}};cs.physical={uniforms:ai([cs.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Lt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Lt},clearcoatNormalScale:{value:new Ae(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Lt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Lt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Lt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Lt},sheen:{value:0},sheenColor:{value:new Ze(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Lt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Lt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Lt},transmissionSamplerSize:{value:new Ae},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Lt},attenuationDistance:{value:0},attenuationColor:{value:new Ze(0)},specularColor:{value:new Ze(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Lt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Lt},anisotropyVector:{value:new Ae},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Lt}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag};dh={r:0,b:0,g:0},Wy=new ct,Cm=new Lt;Cm.set(-1,0,0,0,1,0,0,0,1);el=class extends In{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new pa(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new _t(5,5,5),r=new un({name:"CubemapFromEquirect",uniforms:Rr(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ln,blending:ti});r.uniforms.tEquirect.value=t;let o=new ve(s,r),a=t.minFilter;return t.minFilter===Li&&(t.minFilter=Hn),new vo(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,n,s);e.setRenderTarget(r)}},am=256,Zy=3,Jy=20,Pm=256,Im=16,jy=3,Qy=new O,e_=new Ze,Ao=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new vo(1,10,null),this._boxMesh=new ve(new _t(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:o=256,position:a=Qy}=r,l=this._renderer;this._setSize(o);let c=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let u=l.autoClear,d=l.autoClearColor,f=l.autoClearDepth,g=l.autoClearStencil,M=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,M===null&&(e.background=l.getClearColor(e_));let m=new vo(n,s,h);return m.position.copy(a),m.update(l,e),l.autoClear=u,l.autoClearColor=d,l.autoClearDepth=f,l.autoClearStencil=g,e.background=M,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=hm(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=cm(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(am,td(e))}_fromTexture(e,t){e.mapping===wr||e.mapping===Mo?this._setSize(e.image.length===0?am:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=lm(e,!1,!1),n=Math.log2(e)-Zy;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=lm(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let o=e.width>>t;e.viewport.set(0,0,o,o),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===wr||e.mapping===Mo?(this._cubemapMaterial===null&&(this._cubemapMaterial=hm()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=cm()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=t_(),this._integrationMaterial=n_());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/Im);for(let o=0;o<=n;o++){let a=i.lodToRoughness(o,n);if(o>n-jy)r.roughness.value=a,this._renderCube(e,o,this._integrationMaterial);else{let l=a>0?Math.log2(t)+.5*Math.log2(6/(Pm*Math.pow(a,4)))+.5:0;s.roughness.value=a,s.lodBias.value=l,this._renderCube(e,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=i_());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};u_={[ka]:"LINEAR_TONE_MAPPING",[za]:"REINHARD_TONE_MAPPING",[Ha]:"CINEON_TONE_MAPPING",[Tr]:"ACES_FILMIC_TONE_MAPPING",[Va]:"AGX_TONE_MAPPING",[Wa]:"NEUTRAL_TONE_MAPPING",[Ga]:"CUSTOM_TONE_MAPPING"};Lm=new Kn,Dm=new Wi(1,1),Nm=new ma(1),Um=new oa,Fm=new tc,Om=new pa,um=[],dm=[],fm=new Float32Array(16),pm=new Float32Array(9),mm=new Float32Array(4);dd=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=L_(t.type)}},fd=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=j_(t.type)}},pd=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(e,t[a.id],n)}}},hd=/(\w+)(\])?(\[|\.)?/g;wo=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let o=0;o<n;++o){let a=e.getActiveUniform(t,o),l=e.getUniformLocation(t,a.name);Q_(a,l,this)}let s=[],r=[];for(let o of this.seq)o.type===e.SAMPLER_2D_SHADOW||o.type===e.SAMPLER_CUBE_SHADOW||o.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(o):r.push(o);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,o=t.length;r!==o;++r){let a=t[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let o=e[s];o.id in t&&n.push(o)}return n}};eM=37297,tM=0;vm=new Lt;rM={[ka]:"Linear",[za]:"Reinhard",[Ha]:"Cineon",[Tr]:"ACESFilmic",[Va]:"AgX",[Wa]:"Neutral",[Ga]:"Custom"};fh=new O;uM=/^[ \t]*#include +<([\w\d./]+)>/gm;fM=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;mM={[br]:"SHADOWMAP_TYPE_PCF",[yo]:"SHADOWMAP_TYPE_VSM"};xM={[Mo]:"ENVMAP_MODE_REFRACTION"};yM={[bc]:"ENVMAP_BLENDING_MULTIPLY",[Op]:"ENVMAP_BLENDING_MIX",[Bp]:"ENVMAP_BLENDING_ADD"};SM=0,gd=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new xd(e),t.set(e,n)),n}},xd=class{constructor(e){this.id=SM++,this.code=e,this.usedTimes=0}};PM=0;NM=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,UM=`uniform sampler2D shadow_pass;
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
}`,FM=[new O(1,0,0),new O(-1,0,0),new O(0,1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1)],OM=[new O(0,-1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1),new O(0,-1,0),new O(0,-1,0)],Am=new ct,ja=new O,ud=new O;GM=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,VM=`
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

}`,vd=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new ga(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new un({vertexShader:GM,fragmentShader:VM,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new ve(new Zt(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},yd=class extends es{constructor(e,t){super();let n=this,s=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,u=null,d=null,f=null,g=null,M=typeof XRWebGLBinding<"u",m=new vd,p={},y=t.getContextAttributes(),_=null,S=null,R=[],T=[],v=new Ae,b=null,I=null,A=new qn;A.viewport=new ln;let F=new qn;F.viewport=new ln;let L=[A,F],G=new _c,U=null,X=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(de){let we=R[de];return we===void 0&&(we=new lo,R[de]=we),we.getTargetRaySpace()},this.getControllerGrip=function(de){let we=R[de];return we===void 0&&(we=new lo,R[de]=we),we.getGripSpace()},this.getHand=function(de){let we=R[de];return we===void 0&&(we=new lo,R[de]=we),we.getHandSpace()};function J(de){let we=T.indexOf(de.inputSource);if(we===-1)return;let Le=R[we];Le!==void 0&&(Le.update(de.inputSource,de.frame,c||o),Le.dispatchEvent({type:de.type,data:de.inputSource}))}function $(){s.removeEventListener("select",J),s.removeEventListener("selectstart",J),s.removeEventListener("selectend",J),s.removeEventListener("squeeze",J),s.removeEventListener("squeezestart",J),s.removeEventListener("squeezeend",J),s.removeEventListener("end",$),s.removeEventListener("inputsourceschange",xe);for(let de=0;de<R.length;de++){let we=T[de];we!==null&&(T[de]=null,R[de].disconnect(we))}U=null,X=null,m.reset();for(let de in p)delete p[de];if(e.setRenderTarget(_),f=null,d=null,u=null,s=null,S=null,Be.stop(),n.isPresenting=!1,e.setPixelRatio(b),e.setSize(v.width,v.height,!1),I!==null){let de=I.camera;de.fov=I.fov,de.zoom=I.zoom,de.updateProjectionMatrix(),I=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(de){r=de,n.isPresenting===!0&&yt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(de){a=de,n.isPresenting===!0&&yt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(de){c=de},this.getBaseLayer=function(){return d!==null?d:f},this.getBinding=function(){return u===null&&M&&(u=new XRWebGLBinding(s,t)),u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(de){if(s=de,s!==null){if(_=e.getRenderTarget(),s.addEventListener("select",J),s.addEventListener("selectstart",J),s.addEventListener("selectend",J),s.addEventListener("squeeze",J),s.addEventListener("squeezestart",J),s.addEventListener("squeezeend",J),s.addEventListener("end",$),s.addEventListener("inputsourceschange",xe),y.xrCompatible!==!0&&await t.makeXRCompatible(),b=e.getPixelRatio(),e.getSize(v),M&&"createProjectionLayer"in XRWebGLBinding.prototype){let Le=null,Ge=null,Pe=null;y.depth&&(Pe=y.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Le=y.stencil?Yi:Es,Ge=y.stencil?Fs:qi);let Ue={colorFormat:t.RGBA8,depthFormat:Pe,scaleFactor:r};u=this.getBinding(),d=u.createProjectionLayer(Ue),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),S=new In(d.textureWidth,d.textureHeight,{format:xi,type:oi,depthTexture:new Wi(d.textureWidth,d.textureHeight,Ge,void 0,void 0,void 0,void 0,void 0,void 0,Le),stencilBuffer:y.stencil,colorSpace:e.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let Le={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,t,Le),s.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),S=new In(f.framebufferWidth,f.framebufferHeight,{format:xi,type:oi,colorSpace:e.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),Be.setContext(s),Be.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function xe(de){for(let we=0;we<de.removed.length;we++){let Le=de.removed[we],Ge=T.indexOf(Le);Ge>=0&&(T[Ge]=null,R[Ge].disconnect(Le))}for(let we=0;we<de.added.length;we++){let Le=de.added[we],Ge=T.indexOf(Le);if(Ge===-1){for(let Ue=0;Ue<R.length;Ue++)if(Ue>=T.length){T.push(Le),Ge=Ue;break}else if(T[Ue]===null){T[Ue]=Le,Ge=Ue;break}if(Ge===-1)break}let Pe=R[Ge];Pe&&Pe.connect(Le)}}function se(de,we){we===null?de.matrixWorld.copy(de.matrix):de.matrixWorld.multiplyMatrices(we.matrixWorld,de.matrix),de.matrixWorldInverse.copy(de.matrixWorld).invert()}this.updateCamera=function(de){if(s===null)return;let we=de.near,Le=de.far;m.texture!==null&&(m.depthNear>0&&(we=m.depthNear),m.depthFar>0&&(Le=m.depthFar)),G.near=F.near=A.near=we,G.far=F.far=A.far=Le,(U!==G.near||X!==G.far)&&(s.updateRenderState({depthNear:G.near,depthFar:G.far}),U=G.near,X=G.far),G.layers.mask=de.layers.mask|6,A.layers.mask=G.layers.mask&-5,F.layers.mask=G.layers.mask&-3;let Ge=de.parent,Pe=G.cameras;se(G,Ge);for(let Ue=0;Ue<Pe.length;Ue++)se(Pe[Ue],Ge);G.projectionMatrix.copy(A.projectionMatrix),G.projectionMatrixInverse.copy(A.projectionMatrixInverse),I===null&&de.isPerspectiveCamera&&(I={camera:de,fov:de.fov,zoom:de.zoom}),ye(de,G,Ge)};function ye(de,we,Le){Le===null?de.matrix.copy(we.matrixWorld):(de.matrix.copy(Le.matrixWorld),de.matrix.invert(),de.matrix.multiply(we.matrixWorld)),de.matrix.decompose(de.position,de.quaternion,de.scale),de.updateMatrixWorld(!0),de.projectionMatrix.copy(we.projectionMatrix),de.projectionMatrixInverse.copy(we.projectionMatrixInverse),de.isPerspectiveCamera&&(de.fov=mr*2*Math.atan(1/de.projectionMatrix.elements[5]),de.zoom=1)}this.getCamera=function(){return G},this.getFoveation=function(){if(!(d===null&&f===null))return l},this.setFoveation=function(de){l=de,d!==null&&(d.fixedFoveation=de),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=de)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(G)},this.getCameraTexture=function(de){return p[de]};let fe=null;function _e(de,we){if(h=we.getViewerPose(c||o),g=we,h!==null){let Le=h.views;f!==null&&(e.setRenderTargetFramebuffer(S,f.framebuffer),e.setRenderTarget(S));let Ge=!1;Le.length!==G.cameras.length&&(G.cameras.length=0,Ge=!0);for(let We=0;We<Le.length;We++){let ot=Le[We],ue=null;if(f!==null)ue=f.getViewport(ot);else{let Z=u.getViewSubImage(d,ot);ue=Z.viewport,We===0&&(e.setRenderTargetTextures(S,Z.colorTexture,Z.depthStencilTexture),e.setRenderTarget(S))}let Y=L[We];Y===void 0&&(Y=new qn,Y.layers.enable(We),Y.viewport=new ln,L[We]=Y),Y.matrix.fromArray(ot.transform.matrix),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.projectionMatrix.fromArray(ot.projectionMatrix),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert(),Y.viewport.set(ue.x,ue.y,ue.width,ue.height),We===0&&(G.matrix.copy(Y.matrix),G.matrix.decompose(G.position,G.quaternion,G.scale)),Ge===!0&&G.cameras.push(Y)}let Pe=s.enabledFeatures;if(Pe&&Pe.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&M){u=n.getBinding();let We=u.getDepthInformation(Le[0]);We&&We.isValid&&We.texture&&m.init(We,s.renderState)}if(Pe&&Pe.includes("camera-access")&&M){e.state.unbindTexture(),u=n.getBinding();for(let We=0;We<Le.length;We++){let ot=Le[We].camera;if(ot){let ue=p[ot];ue||(ue=new ga,p[ot]=ue);let Y=u.getCameraImage(ot);ue.sourceTexture=Y}}}}for(let Le=0;Le<R.length;Le++){let Ge=T[Le],Pe=R[Le];Ge!==null&&Pe!==void 0&&Pe.update(Ge,we,c||o)}fe&&fe(de,we),we.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:we}),g=null}let Be=new Rm;Be.setAnimationLoop(_e),this.setAnimationLoop=function(de){fe=de},this.dispose=function(){}}},WM=new ct,Bm=new Lt;Bm.set(-1,0,0,0,1,0,0,0,1);YM=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),ls=null;ph=class{constructor(e={}){let{canvas:t=$p(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=oi}=e;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=o;let M=f,m=new Set([Dc,Lc,Ic]),p=new Set([oi,qi,bo,Fs,Rc,Cc]),y=new Uint32Array(4),_=new Int32Array(4),S={textures:[],min:[],max:[],resolution:[]},R=null,T=null,v=[],b=[],I=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=as,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let A=this,F=!1,L=null,G=null,U=null,X=null;this._outputColorSpace=on;let J=0,$=0,xe=null,se=-1,ye=null,fe=new ln,_e=new ln,Be=null,de=new Ze(0),we=0,Le=t.width,Ge=t.height,Pe=1,Ue=null,lt=null,We=new ln(0,0,Le,Ge),ot=new ln(0,0,Le,Ge),ue=!1,Y=new js,Z=new nc,x=!1,Me=!1,Ee=new ct,Je=new O,ze=new ln,$e={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},mt=!1;function et(){return xe===null?Pe:1}let W=n;function St(C,K){return t.getContext(C,K)}let st,dt,Ie,Rt,Xe,at,B,w,ae,Te,Se,De,q,V,H,ee,N,ne,j,E,D,z,ce;try{let C={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Mc}`),t.addEventListener("webglcontextlost",Re,!1),t.addEventListener("webglcontextrestored",be,!1),t.addEventListener("webglcontextcreationerror",ge,!1),W===null){let K="webgl2";if(W=St(K,C),W===null)throw St(K)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}he()}catch(C){throw t.removeEventListener("webglcontextlost",Re,!1),t.removeEventListener("webglcontextrestored",be,!1),t.removeEventListener("webglcontextcreationerror",ge,!1),wt("WebGLRenderer: "+C.message),C}function he(){st=new r_(W),st.init(),D=new HM(W,st),dt=new Ky(W,st,e,D),Ie=new kM(W,st),dt.reversedDepthBuffer&&d&&Ie.buffers.depth.setReversed(!0),G=W.createFramebuffer(),U=W.createFramebuffer(),X=W.createFramebuffer(),Rt=new l_(W),Xe=new TM,at=new zM(W,st,Ie,Xe,dt,D,Rt),B=new s_(A),w=new hx(W),z=new qy(W,w),ae=new o_(W,w,Rt,z),Te=new h_(W,ae,w,z,Rt),ne=new c_(W,dt,at),H=new $y(Xe),Se=new EM(A,B,st,dt,z,H),De=new XM(A,Xe),q=new AM,V=new DM(st),N=new Xy(A,B,Ie,Te,g,l),ee=new BM(A,Te,dt),ce=new qM(W,Rt,dt,Ie),j=new Yy(W,st,Rt),E=new a_(W,st,Rt),Rt.programs=Se.programs,A.capabilities=dt,A.extensions=st,A.properties=Xe,A.renderLists=q,A.shadowMap=ee,A.state=Ie,A.info=Rt}M!==oi&&(I=new d_(M,t.width,t.height,a,s,r));let re=new yd(A,W);this.xr=re,this.getContext=function(){return W},this.getContextAttributes=function(){return W.getContextAttributes()},this.forceContextLoss=function(){let C=st.get("WEBGL_lose_context");C&&C.loseContext()},this.forceContextRestore=function(){let C=st.get("WEBGL_lose_context");C&&C.restoreContext()},this.getPixelRatio=function(){return Pe},this.setPixelRatio=function(C){C!==void 0&&(Pe=C,this.setSize(Le,Ge,!1))},this.getSize=function(C){return C.set(Le,Ge)},this.setSize=function(C,K,pe=!0){if(re.isPresenting){yt("WebGLRenderer: Can't change size while VR device is presenting.");return}Le=C,Ge=K,t.width=Math.floor(C*Pe),t.height=Math.floor(K*Pe),pe===!0&&(t.style.width=C+"px",t.style.height=K+"px"),I!==null&&I.setSize(t.width,t.height),this.setViewport(0,0,C,K)},this.getDrawingBufferSize=function(C){return C.set(Le*Pe,Ge*Pe).floor()},this.setDrawingBufferSize=function(C,K,pe){Le=C,Ge=K,Pe=pe,t.width=Math.floor(C*pe),t.height=Math.floor(K*pe),this.setViewport(0,0,C,K)},this.setEffects=function(C){if(M===oi){wt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(C){for(let K=0;K<C.length;K++)if(C[K].isOutputPass===!0){yt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}I.setEffects(C||[])},this.getCurrentViewport=function(C){return C.copy(fe)},this.getViewport=function(C){return C.copy(We)},this.setViewport=function(C,K,pe,le){C.isVector4?We.set(C.x,C.y,C.z,C.w):We.set(C,K,pe,le),Ie.viewport(fe.copy(We).multiplyScalar(et()).round())},this.getScissor=function(C){return C.copy(ot)},this.setScissor=function(C,K,pe,le){C.isVector4?ot.set(C.x,C.y,C.z,C.w):ot.set(C,K,pe,le),Ie.scissor(_e.copy(ot).multiplyScalar(et()).round())},this.getScissorTest=function(){return ue},this.setScissorTest=function(C){Ie.setScissorTest(ue=C)},this.setOpaqueSort=function(C){Ue=C},this.setTransparentSort=function(C){lt=C},this.getClearColor=function(C){return C.copy(N.getClearColor())},this.setClearColor=function(){N.setClearColor(...arguments)},this.getClearAlpha=function(){return N.getClearAlpha()},this.setClearAlpha=function(){N.setClearAlpha(...arguments)},this.clear=function(C=!0,K=!0,pe=!0){let le=0;if(C){let te=!1;if(xe!==null){let Fe=xe.texture.format;te=m.has(Fe)}if(te){let Fe=xe.texture.type,je=p.has(Fe),ke=N.getClearColor(),Ke=N.getClearAlpha(),ht=ke.r,It=ke.g,Vt=ke.b;je?(y[0]=ht,y[1]=It,y[2]=Vt,y[3]=Ke,W.clearBufferuiv(W.COLOR,0,y)):(_[0]=ht,_[1]=It,_[2]=Vt,_[3]=Ke,W.clearBufferiv(W.COLOR,0,_))}else le|=W.COLOR_BUFFER_BIT}K&&(le|=W.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),pe&&(le|=W.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),le!==0&&W.clear(le)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(C){C.setRenderer(this),L=C},this.dispose=function(){t.removeEventListener("webglcontextlost",Re,!1),t.removeEventListener("webglcontextrestored",be,!1),t.removeEventListener("webglcontextcreationerror",ge,!1),N.dispose(),q.dispose(),V.dispose(),at.dispose(),Xe.dispose(),B.dispose(),Te.dispose(),ae.dispose(),z.dispose(),ce.dispose(),Se.dispose(),re.dispose(),re.removeEventListener("sessionstart",qe),re.removeEventListener("sessionend",tt),gt.stop()};function Re(C){C.preventDefault(),ra("WebGLRenderer: Context Lost."),F=!0}function be(){ra("WebGLRenderer: Context Restored."),F=!1;let C=Rt.autoReset,K=ee.enabled,pe=ee.autoUpdate,le=ee.needsUpdate,te=ee.type;he(),Rt.autoReset=C,ee.enabled=K,ee.autoUpdate=pe,ee.needsUpdate=le,ee.type=te}function ge(C){wt("WebGLRenderer: A WebGL context could not be created. Reason: ",C.statusMessage)}function Ve(C){let K=C.target;K.removeEventListener("dispose",Ve),nt(K)}function nt(C){vt(C),Xe.remove(C)}function vt(C){let K=Xe.get(C).programs;K!==void 0&&(K.forEach(function(pe){Se.releaseProgram(pe)}),C.isShaderMaterial&&Se.releaseShaderCache(C))}this.renderBufferDirect=function(C,K,pe,le,te,Fe){K===null&&(K=$e);let je=te.isMesh&&te.matrixWorld.determinantAffine()<0,ke=He(C,K,pe,le,te);Ie.setMaterial(le,je);let Ke=pe.index,ht=1;if(le.wireframe===!0){if(Ke=ae.getWireframeAttribute(pe),Ke===void 0)return;ht=2}let It=pe.drawRange,Vt=pe.attributes.position,rt=It.start*ht,Ft=(It.start+It.count)*ht;Fe!==null&&(rt=Math.max(rt,Fe.start*ht),Ft=Math.min(Ft,(Fe.start+Fe.count)*ht)),Ke!==null?(rt=Math.max(rt,0),Ft=Math.min(Ft,Ke.count)):Vt!=null&&(rt=Math.max(rt,0),Ft=Math.min(Ft,Vt.count));let En=Ft-rt;if(En<0||En===1/0)return;z.setup(te,le,ke,pe,Ke);let en,rn=j;if(Ke!==null&&(en=w.get(Ke),rn=E,rn.setIndex(en)),te.isMesh)le.wireframe===!0?(Ie.setLineWidth(le.wireframeLinewidth*et()),rn.setMode(W.LINES)):rn.setMode(W.TRIANGLES);else if(te.isLine){let jn=le.linewidth;jn===void 0&&(jn=1),Ie.setLineWidth(jn*et()),te.isLineSegments?rn.setMode(W.LINES):te.isLineLoop?rn.setMode(W.LINE_LOOP):rn.setMode(W.LINE_STRIP)}else te.isPoints?rn.setMode(W.POINTS):te.isSprite&&rn.setMode(W.TRIANGLES);if(te.isBatchedMesh)if(st.get("WEBGL_multi_draw"))rn.renderMultiDraw(te._multiDrawStarts,te._multiDrawCounts,te._multiDrawCount);else{let jn=te._multiDrawStarts,ut=te._multiDrawCounts,Qn=te._multiDrawCount,Kt=Ke?w.get(Ke).bytesPerElement:1,Ti=Xe.get(le).currentProgram.getUniforms();for(let Vn=0;Vn<Qn;Vn++)Ti.setValue(W,"_gl_DrawID",Vn),rn.render(jn[Vn]/Kt,ut[Vn])}else if(te.isInstancedMesh)rn.renderInstances(rt,En,te.count);else if(pe.isInstancedBufferGeometry){let jn=pe._maxInstanceCount!==void 0?pe._maxInstanceCount:1/0,ut=Math.min(pe.instanceCount,jn);rn.renderInstances(rt,En,ut)}else rn.render(rt,En)};function qt(C,K,pe,le){L!==null&&C.isNodeMaterial&&L.setObject(le,C),x===!0&&H.setState(C,pe,!1),C.transparent===!0&&C.side===bn&&C.forceSinglePass===!1?(C.side=Ln,C.needsUpdate=!0,k(C,K,le),C.side=os,C.needsUpdate=!0,k(C,K,le),C.side=bn):k(C,K,le)}this.compile=function(C,K,pe=null){pe===null&&(pe=C),L!==null&&L.renderStart(C,K,pe),T=V.get(pe),T.init(K),b.push(T),pe.traverseVisible(function(te){te.isLight&&te.layers.test(K.layers)&&(T.pushLight(te),te.castShadow&&T.pushShadow(te))}),C!==pe&&C.traverseVisible(function(te){te.isLight&&te.layers.test(K.layers)&&(T.pushLight(te),te.castShadow&&T.pushShadow(te))}),T.setupLights(),L!==null&&L.updateLights(T.state.lightsArray),Me=this.localClippingEnabled,x=H.init(this.clippingPlanes,Me),x===!0&&H.setGlobalState(this.clippingPlanes,K),L!==null&&ee.render(T.state.shadowsArray,pe,K);let le=new Set;return C.traverse(function(te){if(!(te.isMesh||te.isPoints||te.isLine||te.isSprite))return;let Fe=te.material;if(Fe)if(Array.isArray(Fe))for(let je=0;je<Fe.length;je++){let ke=Fe[je];qt(ke,pe,K,te),le.add(ke)}else qt(Fe,pe,K,te),le.add(Fe)}),T=b.pop(),L!==null&&L.renderEnd(),le},this.compileAsync=function(C,K,pe=null){let le=this.compile(C,K,pe);return new Promise(te=>{function Fe(){if(le.forEach(function(je){let Ke=Xe.get(je).currentProgram;(Ke===void 0||Ke.isReady())&&le.delete(je)}),le.size===0){te(C);return}setTimeout(Fe,10)}st.get("KHR_parallel_shader_compile")!==null?Fe():setTimeout(Fe,10)})};let ie=null;function Ce(C){ie&&ie(C)}function qe(){gt.stop()}function tt(){gt.start()}let gt=new Rm;gt.setAnimationLoop(Ce),typeof self<"u"&&gt.setContext(self),this.setAnimationLoop=function(C){ie=C,re.setAnimationLoop(C),C===null?gt.stop():gt.start()},re.addEventListener("sessionstart",qe),re.addEventListener("sessionend",tt),this.render=function(C,K){if(K!==void 0&&K.isCamera!==!0){wt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(F===!0)return;L!==null&&L.renderStart(C,K);let pe=re.enabled===!0&&re.isPresenting===!0,le=I!==null&&(xe===null||pe)&&I.begin(A,xe);if(C.matrixWorldAutoUpdate===!0&&C.updateMatrixWorld(),K.parent===null&&K.matrixWorldAutoUpdate===!0&&K.updateMatrixWorld(),re.enabled===!0&&re.isPresenting===!0&&(I===null||I.isCompositing()===!1)&&(re.cameraAutoUpdate===!0&&re.updateCamera(K),K=re.getCamera()),C.isScene===!0&&C.onBeforeRender(A,C,K,xe),T=V.get(C,b.length),T.init(K),T.state.textureUnits=at.getTextureUnits(),b.push(T),Ee.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse),K.isArrayCamera?Z.setFromArrayCamera(K):Y.setFromProjectionMatrix(Ee,Ri,K.reversedDepth),Me=this.localClippingEnabled,x=H.init(this.clippingPlanes,Me),R=q.get(C,v.length),R.init(),v.push(R),this.info.render.frame++,re.enabled===!0&&re.isPresenting===!0){let je=A.xr.getDepthSensingMesh();je!==null&&Et(je,K,-1/0,A.sortObjects)}Et(C,K,0,A.sortObjects),R.finish(),L!==null&&L.updateLights(T.state.lightsArray),A.sortObjects===!0&&R.sort(Ue,lt),mt=re.enabled===!1||re.isPresenting===!1||re.hasDepthSensing()===!1,mt&&N.addToRenderList(R,C),this.info.autoReset===!0&&this.info.reset(),x===!0&&H.beginShadows();let te=T.state.shadowsArray;if(ee.render(te,C,K),x===!0&&H.endShadows(),(le&&I.hasRenderPass())===!1){let je=R.opaque,ke=R.transmissive;if(T.setupLights(),K.isArrayCamera){let Ke=K.cameras;if(ke.length>0)for(let ht=0,It=Ke.length;ht<It;ht++){let Vt=Ke[ht];Jt(je,ke,C,Vt)}mt&&N.render(C);for(let ht=0,It=Ke.length;ht<It;ht++){let Vt=Ke[ht];Ut(R,C,Vt,Vt.viewport)}}else ke.length>0&&Jt(je,ke,C,K),mt&&N.render(C),Ut(R,C,K)}xe!==null&&$===0&&(at.updateMultisampleRenderTarget(xe),at.updateRenderTargetMipmap(xe)),le&&I.end(A),C.isScene===!0&&C.onAfterRender(A,C,K),z.resetDefaultState(),se=-1,ye=null,b.pop(),b.length>0?(T=b[b.length-1],at.setTextureUnits(T.state.textureUnits),x===!0&&H.setGlobalState(A.clippingPlanes,T.state.camera)):T=null,v.pop(),v.length>0?R=v[v.length-1]:R=null,L!==null&&L.renderEnd()};function Et(C,K,pe,le){if(C.visible===!1)return;if(C.layers.test(K.layers)){if(C.isGroup)pe=C.renderOrder;else if(C.isLOD)C.autoUpdate===!0&&C.update(K);else if(C.isLight)T.pushLight(C),C.castShadow&&T.pushShadow(C);else if(C.isSprite){let je=K.isArrayCamera?Z:Y;if(!C.frustumCulled||C.intersectsFrustum(je)){le&&ze.setFromMatrixPosition(C.matrixWorld).applyMatrix4(Ee);let ke=Te.update(C),Ke=C.material;Ke.visible&&R.push(C,ke,Ke,pe,ze.z,null,K)}}else if(C.isMesh||C.isLine||C.isPoints){let je=K.isArrayCamera?Z:Y;if(!C.frustumCulled||C.intersectsFrustum(je)){let ke=Te.update(C),Ke=C.material;if(le&&(C.boundingSphere!==void 0?(C.boundingSphere===null&&C.computeBoundingSphere(),ze.copy(C.boundingSphere.center)):(ke.boundingSphere===null&&ke.computeBoundingSphere(),ze.copy(ke.boundingSphere.center)),ze.applyMatrix4(C.matrixWorld).applyMatrix4(Ee)),Array.isArray(Ke)){let ht=ke.groups;for(let It=0,Vt=ht.length;It<Vt;It++){let rt=ht[It],Ft=Ke[rt.materialIndex];Ft&&Ft.visible&&R.push(C,ke,Ft,pe,ze.z,rt,K)}}else Ke.visible&&R.push(C,ke,Ke,pe,ze.z,null,K)}}}let Fe=C.children;for(let je=0,ke=Fe.length;je<ke;je++)Et(Fe[je],K,pe,le)}function Ut(C,K,pe,le){let{opaque:te,transmissive:Fe,transparent:je}=C;T.setupLightsView(pe),x===!0&&H.setGlobalState(A.clippingPlanes,pe),le&&Ie.viewport(fe.copy(le)),te.length>0&&pt(te,K,pe),Fe.length>0&&pt(Fe,K,pe),je.length>0&&pt(je,K,pe),Ie.buffers.depth.setTest(!0),Ie.buffers.depth.setMask(!0),Ie.buffers.color.setMask(!0),Ie.setPolygonOffset(!1)}function Jt(C,K,pe,le){if((pe.isScene===!0?pe.overrideMaterial:null)!==null)return;if(T.state.transmissionRenderTarget[le.id]===void 0){let rt=st.has("EXT_color_buffer_half_float")||st.has("EXT_color_buffer_float");T.state.transmissionRenderTarget[le.id]=new In(1,1,{generateMipmaps:!0,type:rt?kn:oi,minFilter:Li,samples:Math.max(4,dt.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Bt.workingColorSpace})}let Fe=T.state.transmissionRenderTarget[le.id],je=le.viewport||fe;Fe.setSize(je.z*A.transmissionResolutionScale,je.w*A.transmissionResolutionScale);let ke=A.getRenderTarget(),Ke=A.getActiveCubeFace(),ht=A.getActiveMipmapLevel();A.setRenderTarget(Fe),A.getClearColor(de),we=A.getClearAlpha(),we<1&&A.setClearColor(16777215,.5),A.clear(),mt&&N.render(pe);let It=A.toneMapping;A.toneMapping=as;let Vt=le.viewport;if(le.viewport!==void 0&&(le.viewport=void 0),T.setupLightsView(le),x===!0&&H.setGlobalState(A.clippingPlanes,le),pt(C,pe,le),at.updateMultisampleRenderTarget(Fe),at.updateRenderTargetMipmap(Fe),st.has("WEBGL_multisampled_render_to_texture")===!1){let rt=!1;for(let Ft=0,En=K.length;Ft<En;Ft++){let en=K[Ft],{object:rn,geometry:jn,material:ut,group:Qn}=en;if(ut.side===bn&&rn.layers.test(le.layers)){let Kt=ut.side;ut.side=Ln,ut.needsUpdate=!0,Rn(rn,pe,le,jn,ut,Qn),ut.side=Kt,ut.needsUpdate=!0,rt=!0}}rt===!0&&(at.updateMultisampleRenderTarget(Fe),at.updateRenderTargetMipmap(Fe))}A.setRenderTarget(ke,Ke,ht),A.setClearColor(de,we),Vt!==void 0&&(le.viewport=Vt),A.toneMapping=It}function pt(C,K,pe){let le=K.isScene===!0?K.overrideMaterial:null;for(let te=0,Fe=C.length;te<Fe;te++){let je=C[te],{object:ke,geometry:Ke,group:ht}=je,It=je.material;It.allowOverride===!0&&le!==null&&(It=le),ke.layers.test(pe.layers)&&Rn(ke,K,pe,Ke,It,ht)}}function Rn(C,K,pe,le,te,Fe){L!==null&&te.isNodeMaterial&&L.setObject(C,te),C.onBeforeRender(A,K,pe,le,te,Fe),C.modelViewMatrix.multiplyMatrices(pe.matrixWorldInverse,C.matrixWorld),C.normalMatrix.getNormalMatrix(C.modelViewMatrix),te.onBeforeRender(A,K,pe,le,C,Fe),te.transparent===!0&&te.side===bn&&te.forceSinglePass===!1?(te.side=Ln,te.needsUpdate=!0,A.renderBufferDirect(pe,K,le,te,C,Fe),te.side=os,te.needsUpdate=!0,A.renderBufferDirect(pe,K,le,te,C,Fe),te.side=bn):A.renderBufferDirect(pe,K,le,te,C,Fe),C.onAfterRender(A,K,pe,le,te,Fe)}function Nn(C){let K=0;for(let pe of C)pe.texture!==null&&K++;return K}function k(C,K,pe){K.isScene!==!0&&(K=$e);let le=Xe.get(C),te=T.state.lights,Fe=T.state.shadowsArray,je=te.state.version,ke=Se.getParameters(C,te.state,Fe,K,pe,T.state.lightProbeGridArray),Ke=Se.getProgramCacheKey(ke),ht=le.programs;le.environment=C.isMeshStandardMaterial||C.isMeshLambertMaterial||C.isMeshPhongMaterial?K.environment:null,le.fog=K.fog;let It=C.isMeshStandardMaterial||C.isMeshLambertMaterial&&!C.envMap||C.isMeshPhongMaterial&&!C.envMap;le.envMap=B.get(C.envMap||le.environment,It),le.envMapRotation=le.environment!==null&&C.envMap===null?K.environmentRotation:C.envMapRotation,ht===void 0&&(C.addEventListener("dispose",Ve),ht=new Map,le.programs=ht,le.programVariants=new Map);let Vt=ht.get(Ke);if(Vt!==void 0){if(le.currentProgram===Vt&&le.lightsStateVersion===je)return Ne(C,ke),Vt}else ke.uniforms=Se.getUniforms(C),L!==null&&C.isNodeMaterial&&L.build(C,pe,ke),C.onBeforeCompile(ke,A),Vt=Se.acquireProgram(ke,Ke),ht.set(Ke,Vt),le.uniforms=ke.uniforms;let rt=le.uniforms;return(!C.isShaderMaterial&&!C.isRawShaderMaterial||C.clipping===!0)&&(rt.clippingPlanes=H.uniform),Ne(C,ke),le.needsLights=Yt(C),le.lightsStateVersion=je,le.needsLights&&(rt.ambientLightColor.value=te.state.ambient,rt.lightProbe.value=te.state.probe,rt.sunLights.value=te.state.sun,rt.sunLightShadows.value=te.state.sunShadow,rt.directionalLights.value=te.state.directional,rt.directionalLightShadows.value=te.state.directionalShadow,rt.spotLights.value=te.state.spot,rt.spotLightShadows.value=te.state.spotShadow,rt.rectAreaLights.value=te.state.rectArea,rt.ltc_1.value=te.state.rectAreaLTC1,rt.ltc_2.value=te.state.rectAreaLTC2,rt.pointLights.value=te.state.point,rt.pointLightShadows.value=te.state.pointShadow,rt.hemisphereLights.value=te.state.hemi,rt.sunShadowMatrix.value=te.state.sunShadowMatrix,rt.sunShadowCascade.value=te.state.sunShadowCascade,rt.directionalShadowMatrix.value=te.state.directionalShadowMatrix,rt.spotLightMatrix.value=te.state.spotLightMatrix,rt.spotLightMap.value=te.state.spotLightMap,rt.pointShadowMatrix.value=te.state.pointShadowMatrix),le.numLightProbeGrids=Nn(T.state.lightProbeGridArray),le.currentProgram=Vt,le.uniformsList=null,Vt}function oe(C,K,pe,le,te){let Fe=Xe.get(C),je=Fe.currentProgram.id+","+le+","+te,ke=Fe.programVariants.get(je);return ke===void 0?(ke=k(C,K,pe),Fe.programVariants.set(je,ke)):(Fe.currentProgram=ke,Fe.uniformsList=null,Fe.outputColorSpace=le,Fe.toneMapping=te),ke}function me(C){if(C.uniformsList===null){let K=C.currentProgram.getUniforms();C.uniformsList=wo.seqWithValue(K.seq,C.uniforms)}return C.uniformsList}function Ne(C,K){let pe=Xe.get(C);pe.outputColorSpace=K.outputColorSpace,pe.batching=K.batching,pe.batchingColor=K.batchingColor,pe.instancing=K.instancing,pe.instancingColor=K.instancingColor,pe.instancingMorph=K.instancingMorph,pe.skinning=K.skinning,pe.morphTargets=K.morphTargets,pe.morphNormals=K.morphNormals,pe.morphColors=K.morphColors,pe.morphTargetsCount=K.morphTargetsCount,pe.numClippingPlanes=K.numClippingPlanes,pe.numIntersection=K.numClipIntersection,pe.vertexAlphas=K.vertexAlphas,pe.vertexTangents=K.vertexTangents,pe.toneMapping=K.toneMapping}function He(C,K,pe,le,te){K.isScene!==!0&&(K=$e),at.resetTextureUnits();let Fe=K.fog,je=le.isMeshStandardMaterial||le.isMeshLambertMaterial||le.isMeshPhongMaterial?K.environment:null,ke=xe===null?A.outputColorSpace:xe.isXRRenderTarget===!0?xe.texture.colorSpace:Bt.workingColorSpace,Ke=le.isMeshStandardMaterial||le.isMeshLambertMaterial&&!le.envMap||le.isMeshPhongMaterial&&!le.envMap,ht=B.get(le.envMap||je,Ke),It=le.vertexColors===!0&&!!pe.attributes.color&&pe.attributes.color.itemSize===4,Vt=!!pe.attributes.tangent&&(!!le.normalMap||le.anisotropy>0),rt=!!pe.morphAttributes.position,Ft=!!pe.morphAttributes.normal,En=!!pe.morphAttributes.color,en=as;le.toneMapped&&(xe===null||xe.isXRRenderTarget===!0)&&(en=A.toneMapping);let rn=pe.morphAttributes.position||pe.morphAttributes.normal||pe.morphAttributes.color,jn=rn!==void 0?rn.length:0,ut=Xe.get(le),Qn=T.state.lights;if(x===!0&&(Me===!0||C!==ye)){let yn=C===ye&&le.id===se;H.setState(le,C,yn)}let Kt=!1,Ti=!1;le.version===ut.__version?ut.needsLights&&ut.lightsStateVersion!==Qn.state.version||te.isBatchedMesh&&ut.batching===!1||!te.isBatchedMesh&&ut.batching===!0||te.isBatchedMesh&&ut.batchingColor===!0&&te._colorsTexture===null||te.isBatchedMesh&&ut.batchingColor===!1&&te._colorsTexture!==null||te.isInstancedMesh&&ut.instancing===!1||!te.isInstancedMesh&&ut.instancing===!0||te.isSkinnedMesh&&ut.skinning===!1||!te.isSkinnedMesh&&ut.skinning===!0||te.isInstancedMesh&&ut.instancingColor===!0&&te.instanceColor===null||te.isInstancedMesh&&ut.instancingColor===!1&&te.instanceColor!==null||te.isInstancedMesh&&ut.instancingMorph===!0&&te.morphTexture===null||te.isInstancedMesh&&ut.instancingMorph===!1&&te.morphTexture!==null||ut.envMap!==ht||le.fog===!0&&ut.fog!==Fe||ut.numClippingPlanes!==void 0&&(ut.numClippingPlanes!==H.numPlanes||ut.numIntersection!==H.numIntersection)||ut.vertexAlphas!==It||ut.vertexTangents!==Vt||ut.morphTargets!==rt||ut.morphNormals!==Ft||ut.morphColors!==En||ut.morphTargetsCount!==jn||ut.numLightProbeGrids!==Nn(T.state.lightProbeGridArray)?Kt=!0:(ut.outputColorSpace!==ke||ut.toneMapping!==en)&&(Ti=!0):(Kt=!0,ut.__version=le.version);let Vn=ut.currentProgram;(Kt===!0||Ti===!0)&&(Vn=Ti===!0?oe(le,K,te,ke,en):k(le,K,te),L&&le.isNodeMaterial&&L.onUpdateProgram(le,Vn,ut));let zs=!1,$i=!1,Fi=!1,jt=Vn.getUniforms(),Xn=ut.uniforms;if(Ie.useProgram(Vn.program)&&(zs=!0,$i=!0,Fi=!0),le.id!==se&&(se=le.id,$i=!0),zs||ye!==C){Ie.buffers.depth.getReversed()&&C.reversedDepth!==!0&&(C._reversedDepth=!0,C.updateProjectionMatrix()),jt.setValue(W,"projectionMatrix",C.projectionMatrix),jt.setValue(W,"viewMatrix",C.matrixWorldInverse);let zn=jt.map.cameraPosition;zn!==void 0&&zn.setValue(W,Je.setFromMatrixPosition(C.matrixWorld)),dt.logarithmicDepthBuffer&&jt.setValue(W,"logDepthBufFC",2/(Math.log(C.far+1)/Math.LN2)),(le.isMeshPhongMaterial||le.isMeshToonMaterial||le.isMeshLambertMaterial||le.isMeshBasicMaterial||le.isMeshStandardMaterial||le.isShaderMaterial)&&jt.setValue(W,"isOrthographic",C.isOrthographicCamera===!0),ye!==C&&(ye=C,$i=!0,Fi=!0)}if(ut.needsLights&&(Qn.state.sunShadowMap.length>0&&jt.setValue(W,"sunShadowMap",Qn.state.sunShadowMap,at),Qn.state.directionalShadowMap.length>0&&jt.setValue(W,"directionalShadowMap",Qn.state.directionalShadowMap,at),Qn.state.spotShadowMap.length>0&&jt.setValue(W,"spotShadowMap",Qn.state.spotShadowMap,at),Qn.state.pointShadowMap.length>0&&jt.setValue(W,"pointShadowMap",Qn.state.pointShadowMap,at)),te.isSkinnedMesh){jt.setOptional(W,te,"bindMatrix"),jt.setOptional(W,te,"bindMatrixInverse");let yn=te.skeleton;yn&&(yn.boneTexture===null&&yn.computeBoneTexture(),jt.setValue(W,"boneTexture",yn.boneTexture,at))}te.isBatchedMesh&&(jt.setOptional(W,te,"batchingTexture"),jt.setValue(W,"batchingTexture",te._matricesTexture,at),jt.setOptional(W,te,"batchingIdTexture"),jt.setValue(W,"batchingIdTexture",te._indirectTexture,at),jt.setOptional(W,te,"batchingColorTexture"),te._colorsTexture!==null&&jt.setValue(W,"batchingColorTexture",te._colorsTexture,at));let fi=pe.morphAttributes;if((fi.position!==void 0||fi.normal!==void 0||fi.color!==void 0)&&ne.update(te,pe,Vn),($i||ut.receiveShadow!==te.receiveShadow)&&(ut.receiveShadow=te.receiveShadow,jt.setValue(W,"receiveShadow",te.receiveShadow)),(le.isMeshStandardMaterial||le.isMeshLambertMaterial||le.isMeshPhongMaterial)&&le.envMap===null&&K.environment!==null&&(Xn.envMapIntensity.value=K.environmentIntensity),Xn.dfgLUT!==void 0&&(Xn.dfgLUT.value=KM()),$i){if(jt.setValue(W,"toneMappingExposure",A.toneMappingExposure),ut.needsLights&&xt(Xn,Fi),Fe&&le.fog===!0&&De.refreshFogUniforms(Xn,Fe),De.refreshMaterialUniforms(Xn,le,Pe,Ge,T.state.transmissionRenderTarget[C.id]),ut.needsLights&&ut.numLightProbeGrids>0){let yn=S,zn=0;for(let vi of T.state.lightProbeGridArray)vi.texture!==null&&(yn.textures[zn]=vi.texture,yn.min[zn]=vi.boundingBox.min,yn.max[zn]=vi.boundingBox.max,yn.resolution[zn]=vi.resolution,zn++);for(let vi in yn)yn[vi].length=zn;Xn.probesSH.value=yn.textures,Xn.probesMin.value=yn.min,Xn.probesMax.value=yn.max,Xn.probesResolution.value=yn.resolution}wo.upload(W,me(ut),Xn,at)}if(le.isShaderMaterial&&le.uniformsNeedUpdate===!0&&(wo.upload(W,me(ut),Xn,at),le.uniformsNeedUpdate=!1),le.isSpriteMaterial&&jt.setValue(W,"center",te.center),jt.setValue(W,"modelViewMatrix",te.modelViewMatrix),jt.setValue(W,"normalMatrix",te.normalMatrix),jt.setValue(W,"modelMatrix",te.matrixWorld),le.uniformsGroups!==void 0){let yn=le.uniformsGroups;for(let zn=0,vi=yn.length;zn<vi;zn++){let Nr=yn[zn];ce.update(Nr,Vn),ce.bind(Nr,Vn)}}return Vn}function xt(C,K){C.ambientLightColor.needsUpdate=K,C.lightProbe.needsUpdate=K,C.sunLights.needsUpdate=K,C.sunLightShadows.needsUpdate=K,C.directionalLights.needsUpdate=K,C.directionalLightShadows.needsUpdate=K,C.pointLights.needsUpdate=K,C.pointLightShadows.needsUpdate=K,C.spotLights.needsUpdate=K,C.spotLightShadows.needsUpdate=K,C.rectAreaLights.needsUpdate=K,C.hemisphereLights.needsUpdate=K}function Yt(C){return C.isMeshLambertMaterial||C.isMeshToonMaterial||C.isMeshPhongMaterial||C.isMeshStandardMaterial||C.isShadowMaterial||C.isShaderMaterial&&C.lights===!0}this.getActiveCubeFace=function(){return J},this.getActiveMipmapLevel=function(){return $},this.getRenderTarget=function(){return xe},this.setRenderTargetTextures=function(C,K,pe){let le=Xe.get(C);le.__autoAllocateDepthBuffer=C.resolveDepthBuffer===!1,le.__autoAllocateDepthBuffer===!1&&(le.__useRenderToTexture=!1),Xe.get(C.texture).__webglTexture=K,Xe.get(C.depthTexture).__webglTexture=le.__autoAllocateDepthBuffer?void 0:pe,le.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(C,K){let pe=Xe.get(C);pe.__webglFramebuffer=K,pe.__useDefaultFramebuffer=K===void 0},this.setRenderTarget=function(C,K=0,pe=0){xe=C,J=K,$=pe;let le=null,te=!1,Fe=!1;if(C){let ke=Xe.get(C);if(ke.__useDefaultFramebuffer!==void 0){Ie.bindFramebuffer(W.FRAMEBUFFER,ke.__webglFramebuffer),fe.copy(C.viewport),_e.copy(C.scissor),Be=C.scissorTest,Ie.viewport(fe),Ie.scissor(_e),Ie.setScissorTest(Be),se=-1;return}else if(ke.__webglFramebuffer===void 0)at.setupRenderTarget(C);else if(ke.__hasExternalTextures)at.rebindTextures(C,Xe.get(C.texture).__webglTexture,Xe.get(C.depthTexture).__webglTexture);else if(C.depthBuffer){let It=C.depthTexture;if(ke.__boundDepthTexture!==It){if(It!==null&&Xe.has(It)&&(C.width!==It.image.width||C.height!==It.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");at.setupDepthRenderbuffer(C)}}let Ke=C.texture;(Ke.isData3DTexture||Ke.isDataArrayTexture||Ke.isCompressedArrayTexture)&&(Fe=!0);let ht=Xe.get(C).__webglFramebuffer;C.isWebGLCubeRenderTarget?(Array.isArray(ht[K])?le=ht[K][pe]:le=ht[K],te=!0):C.samples>0&&at.useMultisampledRTT(C)===!1?le=Xe.get(C).__webglMultisampledFramebuffer:Array.isArray(ht)?le=ht[pe]:le=ht,fe.copy(C.viewport),_e.copy(C.scissor),Be=C.scissorTest}else fe.copy(We).multiplyScalar(Pe).floor(),_e.copy(ot).multiplyScalar(Pe).floor(),Be=ue;if(pe!==0&&(le=G),Ie.bindFramebuffer(W.FRAMEBUFFER,le)&&Ie.drawBuffers(C,le),Ie.viewport(fe),Ie.scissor(_e),Ie.setScissorTest(Be),te){let ke=Xe.get(C.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_CUBE_MAP_POSITIVE_X+K,ke.__webglTexture,pe)}else if(Fe){let ke=K;for(let Ke=0;Ke<C.textures.length;Ke++){let ht=Xe.get(C.textures[Ke]);W.framebufferTextureLayer(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0+Ke,ht.__webglTexture,pe,ke)}}else if(C!==null&&pe!==0){let ke=Xe.get(C.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,ke.__webglTexture,pe)}se=-1};function vn(C){let K=Xe.get(C);return(K.__readFormat!==C.format||K.__readType!==C.type)&&(K.__readFormat=C.format,K.__readType=C.type,K.__formatReadable=dt.textureFormatReadable(C.format),K.__typeReadable=dt.textureTypeReadable(C.type)),K}this.readRenderTargetPixels=function(C,K,pe,le,te,Fe,je,ke=0){if(!(C&&C.isWebGLRenderTarget)){wt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ke=Xe.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&je!==void 0&&(Ke=Ke[je],Array.isArray(Ke)&&(Ke=Ke[0])),Ke){Ie.bindFramebuffer(W.FRAMEBUFFER,Ke);try{let ht=C.textures[ke],It=ht.format,Vt=ht.type;C.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+ke);let rt=vn(ht);if(rt.__formatReadable===!1){wt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(rt.__typeReadable===!1){wt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}K>=0&&K<=C.width-le&&pe>=0&&pe<=C.height-te&&W.readPixels(K,pe,le,te,D.convert(It),D.convert(Vt),Fe)}finally{let ht=xe!==null?Xe.get(xe).__webglFramebuffer:null;Ie.bindFramebuffer(W.FRAMEBUFFER,ht)}}},this.readRenderTargetPixelsAsync=async function(C,K,pe,le,te,Fe,je,ke=0){if(!(C&&C.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ke=Xe.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&je!==void 0&&(Ke=Ke[je],Array.isArray(Ke)&&(Ke=Ke[0])),Ke)if(K>=0&&K<=C.width-le&&pe>=0&&pe<=C.height-te){Ie.bindFramebuffer(W.FRAMEBUFFER,Ke);let ht=C.textures[ke],It=ht.format,Vt=ht.type;C.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+ke);let rt=vn(ht);if(rt.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(rt.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Ft=W.createBuffer();W.bindBuffer(W.PIXEL_PACK_BUFFER,Ft),W.bufferData(W.PIXEL_PACK_BUFFER,Fe.byteLength,W.STREAM_READ),W.readPixels(K,pe,le,te,D.convert(It),D.convert(Vt),0),W.bindBuffer(W.PIXEL_PACK_BUFFER,null);let En=xe!==null?Xe.get(xe).__webglFramebuffer:null;Ie.bindFramebuffer(W.FRAMEBUFFER,En);let en=W.fenceSync(W.SYNC_GPU_COMMANDS_COMPLETE,0);return W.flush(),await Jp(W,en,4),W.bindBuffer(W.PIXEL_PACK_BUFFER,Ft),W.getBufferSubData(W.PIXEL_PACK_BUFFER,0,Fe),W.bindBuffer(W.PIXEL_PACK_BUFFER,null),W.deleteBuffer(Ft),W.deleteSync(en),Fe}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(C,K=null,pe=0){let le=Math.pow(2,-pe),te=Math.floor(C.image.width*le),Fe=Math.floor(C.image.height*le),je=K!==null?K.x:0,ke=K!==null?K.y:0;at.setTexture2D(C,0),W.copyTexSubImage2D(W.TEXTURE_2D,pe,0,0,je,ke,te,Fe),Ie.unbindTexture()},this.copyTextureToTexture=function(C,K,pe=null,le=null,te=0,Fe=0){let je,ke,Ke,ht,It,Vt,rt,Ft,En,en=C.isCompressedTexture?C.mipmaps[Fe]:C.image;if(pe!==null)je=pe.max.x-pe.min.x,ke=pe.max.y-pe.min.y,Ke=pe.isBox3?pe.max.z-pe.min.z:1,ht=pe.min.x,It=pe.min.y,Vt=pe.isBox3?pe.min.z:0;else{let jt=Math.pow(2,-te);je=Math.floor(en.width*jt),ke=Math.floor(en.height*jt),C.isDataArrayTexture?Ke=en.depth:C.isData3DTexture?Ke=Math.floor(en.depth*jt):Ke=1,ht=0,It=0,Vt=0}le!==null?(rt=le.x,Ft=le.y,En=le.z):(rt=0,Ft=0,En=0);let rn=D.convert(K.format),jn=D.convert(K.type),ut;K.isData3DTexture?(at.setTexture3D(K,0),ut=W.TEXTURE_3D):K.isDataArrayTexture||K.isCompressedArrayTexture?(at.setTexture2DArray(K,0),ut=W.TEXTURE_2D_ARRAY):(at.setTexture2D(K,0),ut=W.TEXTURE_2D),Ie.activeTexture(W.TEXTURE0),Ie.pixelStorei(W.UNPACK_FLIP_Y_WEBGL,K.flipY),Ie.pixelStorei(W.UNPACK_PREMULTIPLY_ALPHA_WEBGL,K.premultiplyAlpha),Ie.pixelStorei(W.UNPACK_ALIGNMENT,K.unpackAlignment);let Qn=Ie.getParameter(W.UNPACK_ROW_LENGTH),Kt=Ie.getParameter(W.UNPACK_IMAGE_HEIGHT),Ti=Ie.getParameter(W.UNPACK_SKIP_PIXELS),Vn=Ie.getParameter(W.UNPACK_SKIP_ROWS),zs=Ie.getParameter(W.UNPACK_SKIP_IMAGES);Ie.pixelStorei(W.UNPACK_ROW_LENGTH,en.width),Ie.pixelStorei(W.UNPACK_IMAGE_HEIGHT,en.height),Ie.pixelStorei(W.UNPACK_SKIP_PIXELS,ht),Ie.pixelStorei(W.UNPACK_SKIP_ROWS,It),Ie.pixelStorei(W.UNPACK_SKIP_IMAGES,Vt);let $i=C.isDataArrayTexture||C.isData3DTexture,Fi=K.isDataArrayTexture||K.isData3DTexture;if(C.isDepthTexture){let jt=Xe.get(C),Xn=Xe.get(K),fi=Xe.get(jt.__renderTarget),yn=Xe.get(Xn.__renderTarget);Ie.bindFramebuffer(W.READ_FRAMEBUFFER,fi.__webglFramebuffer),Ie.bindFramebuffer(W.DRAW_FRAMEBUFFER,yn.__webglFramebuffer);for(let zn=0;zn<Ke;zn++)$i&&(W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Xe.get(C).__webglTexture,te,Vt+zn),W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Xe.get(K).__webglTexture,Fe,En+zn)),W.blitFramebuffer(ht,It,ht+je,It+ke,rt,Ft,rt+je,Ft+ke,W.DEPTH_BUFFER_BIT,W.NEAREST);Ie.bindFramebuffer(W.READ_FRAMEBUFFER,null),Ie.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else if(te!==0||C.isRenderTargetTexture||Xe.has(C)){let jt=Xe.get(C),Xn=Xe.get(K);Ie.bindFramebuffer(W.READ_FRAMEBUFFER,U),Ie.bindFramebuffer(W.DRAW_FRAMEBUFFER,X);for(let fi=0;fi<Ke;fi++)$i?W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,jt.__webglTexture,te,Vt+fi):W.framebufferTexture2D(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,jt.__webglTexture,te),Fi?W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Xn.__webglTexture,Fe,En+fi):W.framebufferTexture2D(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,Xn.__webglTexture,Fe),te!==0?W.blitFramebuffer(ht,It,ht+je,It+ke,rt,Ft,rt+je,Ft+ke,W.COLOR_BUFFER_BIT,W.NEAREST):Fi?W.copyTexSubImage3D(ut,Fe,rt,Ft,En+fi,ht,It,je,ke):W.copyTexSubImage2D(ut,Fe,rt,Ft,ht,It,je,ke);Ie.bindFramebuffer(W.READ_FRAMEBUFFER,null),Ie.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else Fi?C.isDataTexture||C.isData3DTexture?W.texSubImage3D(ut,Fe,rt,Ft,En,je,ke,Ke,rn,jn,en.data):K.isCompressedArrayTexture?W.compressedTexSubImage3D(ut,Fe,rt,Ft,En,je,ke,Ke,rn,en.data):W.texSubImage3D(ut,Fe,rt,Ft,En,je,ke,Ke,rn,jn,en):C.isDataTexture?W.texSubImage2D(W.TEXTURE_2D,Fe,rt,Ft,je,ke,rn,jn,en.data):C.isCompressedTexture?W.compressedTexSubImage2D(W.TEXTURE_2D,Fe,rt,Ft,en.width,en.height,rn,en.data):W.texSubImage2D(W.TEXTURE_2D,Fe,rt,Ft,je,ke,rn,jn,en);Ie.pixelStorei(W.UNPACK_ROW_LENGTH,Qn),Ie.pixelStorei(W.UNPACK_IMAGE_HEIGHT,Kt),Ie.pixelStorei(W.UNPACK_SKIP_PIXELS,Ti),Ie.pixelStorei(W.UNPACK_SKIP_ROWS,Vn),Ie.pixelStorei(W.UNPACK_SKIP_IMAGES,zs),Fe===0&&K.generateMipmaps===!0&&K.mipmapsAutoUpdate===!0&&W.generateMipmap(ut),Ie.unbindTexture()},this.initRenderTarget=function(C){Xe.get(C).__webglFramebuffer===void 0&&at.setupRenderTarget(C)},this.initTexture=function(C){C.isCubeTexture?at.setTextureCube(C,0):C.isData3DTexture?at.setTexture3D(C,0):C.isDataArrayTexture||C.isCompressedArrayTexture?at.setTexture2DArray(C,0):at.setTexture2D(C,0),Ie.unbindTexture()},this.resetState=function(){J=0,$=0,xe=null,Ie.reset(),z.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ri}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Bt._getDrawingBufferColorSpace(e),t.unpackColorSpace=Bt._getUnpackColorSpace()}}});var w0={};D0(w0,{RsRender:()=>pf});var S0,ms,df,R1,C1,b0,ff,E0,ul,Fh,P1,T0,Oh,pf,A0=Xh(()=>{Tn();S0=10,ms=32,df=12,R1=64,C1=16,b0=/water|ocean|sea\b|sky/i,ff=new ct,E0=new ct,ul=new Ze,Fh=new O,P1=new O,T0=new ct,Oh=new ct,pf=class i{static async start(e,t){if(t.gpuState!=="ready"||!t.mod||!t.mod.N0Frame)throw new Error(t.gpuError||"WebGPU module not ready");let n=e.renderer.domElement,s=document.createElement("canvas");s.id="rsframe",s.setAttribute("aria-label","Rust WebGPU renderer"),Object.assign(s.style,{position:"fixed",inset:"0",width:"100%",height:"100%",zIndex:getComputedStyle(n).zIndex||"0",pointerEvents:"none"}),n.after(s);let r=new i(e,s);return r.size(),r.f=await t.mod.N0Frame.create(s),r.size(!0),r.install(),r}constructor(e,t){this.a=e,this.c=t,this.f=null,this.geo=new Map,this.inst=new Float32Array(ms*4096),this.draw=new Uint32Array(4*1024),this.lights=new Float32Array(df*256),this.p=new Float32Array(R1),this.layers=new Map,this.nextLayer=0,this.atlasMax=0,this.maps=0,this.pal=new Float32Array(16*256),this.palN=0,this.skinned=0,this.dlayers=new Map,this.nextData=0,this.dataMax=0,this.matQ=i.matLevel(),this.statsBuf=new Float64Array(8),this.error=null,this.lastFrame=-1,this.skipped=0,this.drawn=0}static matLevel(){let e=new URLSearchParams(location.search),t=e.get("rsmat");if(e.get("rstex")==="0")return 0;if(t!=null&&t!=="")return Math.max(0,Math.min(3,+t|0));let n=document.documentElement.dataset.quality||"high";return n==="low"?1:n==="med"||n==="medium"?2:3}size(e){let t=Math.min(devicePixelRatio||1,this.a.pr||1.5),n=Math.max(2,Math.round(innerWidth*t)),s=Math.max(2,Math.round(innerHeight*t));(this.c.width!==n||this.c.height!==s||e)&&(this.c.width=n,this.c.height=s,this.f&&this.f.resize(n,s))}install(){let e=this.a.renderer;this.orig=e.render.bind(e),this.a.renderer.domElement.style.opacity="0",e.render=(t,n)=>{if(!n||!(n.isPerspectiveCamera||n.isOrthographicCamera)||!t||t.children.length<2)return;let s=this.a.frameId??Math.floor(performance.now()*1e3);if(s!==this.lastFrame){this.lastFrame=s;try{this.render(t,n)}catch(r){this.error=String(r?.message||r),console.error("rs render:",this.error),this.stop()}}}}stop(){this.orig&&(this.a.renderer.render=this.orig,this.a.renderer.domElement.style.opacity=""),this.c.remove();try{this.f&&this.f.free()}catch{}this.f=null}farGeometry(e){let t=e.userData.hole,n=[t.x,t.y,t.z,t.w].map(f=>Math.round(f/200)).join(","),s=e.geometry,r=e.userData._rsFar;if(r&&r.key===n&&r.src===s)return r.g;let o=s.attributes.position,a=s.index.array,l=e.matrixWorld.elements,c=[],h=f=>l[0]*o.getX(f)+l[4]*o.getY(f)+l[8]*o.getZ(f)+l[12],u=f=>l[2]*o.getX(f)+l[6]*o.getY(f)+l[10]*o.getZ(f)+l[14];for(let f=0;f<a.length;f+=3){let g=a[f],M=a[f+1],m=a[f+2],p=(h(g)+h(M)+h(m))/3,y=(u(g)+u(M)+u(m))/3;p>t.x&&y>t.y&&p<t.z&&y<t.w||c.push(g,M,m)}if(r&&r.g){let f=this.geo.get(r.g);f&&(this.f.mesh_free(f.id),this.geo.delete(r.g)),r.g.dispose()}let d=new Qt;for(let f in s.attributes)d.setAttribute(f,s.attributes[f]);return d.setIndex(c),e.userData._rsFar={key:n,src:s,g:d},d}mesh(e,t){let n=e.attributes.position;if(!n)return-1;let s=(t?t.uHeight.value.version*1e12:0)+n.version+(e.attributes.normal?e.attributes.normal.version:0)*1e6+(e.index?e.index.version*1e9:0),r=this.geo.get(e);if(r&&r.ver===s)return r.id;e.attributes.normal||e.computeVertexNormals();let o=n.count,a=e.attributes.normal,l=e.attributes.color,c=e.attributes.aBase,h=new Float32Array(o*S0),u=t&&t.uHeight.value.image.data,d=t&&t.uN.value,f=t&&t.uS.value,g=d+1,M=(y,_)=>u[Math.min(d,Math.max(0,_))*g+Math.min(d,Math.max(0,y))];for(let y=0;y<o;y++){let _=y*S0;if(h[_]=n.getX(y),h[_+1]=n.getY(y),h[_+2]=n.getZ(y),h[_+3]=a.getX(y),h[_+4]=a.getY(y),h[_+5]=a.getZ(y),u){let S=Math.floor((h[_]/f+.5)*d+.5),R=Math.floor((h[_+2]/f+.5)*d+.5),T=f/d;h[_+1]=M(S,R);let v=M(S-1,R)-M(S+1,R),b=M(S,R-1)-M(S,R+1),I=2*T,A=Math.hypot(v,I,b);h[_+3]=v/A,h[_+4]=I/A,h[_+5]=b/A}l?(h[_+6]=l.getX(y),h[_+7]=l.getY(y),h[_+8]=l.getZ(y),h[_+9]=c?c.getX(y):l.itemSize>3?l.getW(y):1):h[_+6]=h[_+7]=h[_+8]=h[_+9]=1}if(r&&r.n===o&&r.idxVer===(e.index?e.index.version:0))return this.f.mesh_update(r.id,h),r.ver=s,r.id;r&&this.f.mesh_free(r.id);let m;if(e.index)m=e.index.array instanceof Uint32Array?e.index.array:Uint32Array.from(e.index.array);else{m=new Uint32Array(o-o%3);for(let y=0;y<m.length;y++)m[y]=y}e.drawRange&&e.drawRange.count!==1/0&&e.index&&(m=m.subarray(e.drawRange.start,e.drawRange.start+e.drawRange.count));let p=this.f.mesh_add(h,m);return this.geo.set(e,{id:p,ver:s,n:o,idxVer:e.index?e.index.version:0,uvOK:!1}),p}material(e,t){if(Array.isArray(e)&&(e=e[0]),!e||e.visible===!1||e.side===Ln||e.transparent&&(e.blending===Gn||e.opacity<.02)||e.isShaderMaterial||e.isRawShaderMaterial||b0.test(t.name||"")||b0.test(e.name||""))return null;let n=this._mo||(this._mo=new Float32Array(C1)),s=this.matQ,r=e.color||ul.setRGB(.6,.6,.58);n[0]=r.r,n[1]=r.g,n[2]=r.b,n[3]=e.transparent?e.opacity:1,n[4]=e.roughness??.7,n[5]=e.metalness??0;let o=e.emissive?(e.emissive.r+e.emissive.g+e.emissive.b)/3*(e.emissiveIntensity??1):0;n[6]=e.isMeshBasicMaterial?1.2:o*3,n[7]=0,n[8]=0,n[9]=1,n[10]=0,n[11]=0,n[12]=n[13]=n[14]=n[15]=-1,n.tex=null,s>=2&&e.userData&&e.userData.u&&/windows/.test(e.customProgramCacheKey?e.customProgramCacheKey():"")&&(n[7]=2);let a=e.userData&&e.userData.fl,l=e.map&&e.map.image?e.map:null;if(l&&s>=1)if(a&&(n[8]=a.tile,n[9]=e.userData.real&&l.userData.aspect||1),a&&e.userData.real)if(s>=3&&a.bump){let c=this.layer(l,!0);c>=0&&(n[10]=a.bump,n[11]=c)}else n[8]=0;else{let c=this.layer(l);c>=0?(n[7]=4+c,n.tex=l):n[8]=0}if(s>=2){let c=e.normalMap&&e.normalMap.image?e.normalMap:null;if(c){let d=this.layer(c,!0);d>=0&&(n[12]=d,!n.tex&&!n[8]&&(n.tex=c))}let h=e.metalnessMap&&e.metalnessMap.image?e.metalnessMap:e.roughnessMap&&e.roughnessMap.image?e.roughnessMap:null;if(h&&(!e.roughnessMap||!e.metalnessMap||e.roughnessMap===e.metalnessMap)){let d=this.layer(h,!0);d>=0&&(n[13]=d,!n.tex&&!n[8]&&(n.tex=h))}let u=e.emissiveMap&&e.emissiveMap.image?e.emissiveMap:null;if(u){let d=this.layer(u);d>=0&&(n[14]=d,!n.tex&&!n[8]&&(n.tex=u),n[6]<=0&&(n[6]=3))}}return e.clearcoat>0&&(n[4]=Math.min(n[4],.25)),n}layer(e,t){let n=e&&e.image,s=t?this.f.tex_set_data:this.f.tex_set;if(!n||!(n.width>0)||!s)return-1;let r=t?this.dlayers:this.layers,o=r.get(e);if(!o){let a=t?this.dataMax||=this.f.constructor.data_layers?this.f.constructor.data_layers():12:this.atlasMax||=this.f.constructor.atlas_layers?this.f.constructor.atlas_layers():16;if((t?this.nextData:this.nextLayer)>=a)return-1;o={layer:t?this.nextData++:this.nextLayer++,ver:-1},r.set(e,o),this.maps=this.layers.size+this.dlayers.size}if(o.ver!==e.version||e.isVideoTexture)try{let a=this._tc||(this._tc=document.createElement("canvas"));a.width=a.height=512;let l=this._tg||(this._tg=a.getContext("2d",{willReadFrequently:!0}));l.clearRect(0,0,512,512),l.drawImage(n,0,0,512,512);let c=new Uint8Array(l.getImageData(0,0,512,512).data.buffer);t?this.f.tex_set_data(o.layer,c):this.f.tex_set(o.layer,c),o.ver=e.version}catch{return o.ver=e.version,-1}return o.layer}uvs(e,t,n){let s=n.flipY!==!1,r=n.repeat,o=n.offset,a=(s?"f":"n")+(r?r.x+","+r.y:"")+(o?":"+o.x+","+o.y:""),l=this.geo.get(e);if(!l||l.uvOK&&l.uvKey===a||!this.f.mesh_set_uv)return;let c=e.attributes.uv;if(!c)return;let h=c.count,u=new Float32Array(h*2),d=r?r.x:1,f=r?r.y:1,g=o?o.x:0,M=o?o.y:0;for(let m=0;m<h;m++){let p=c.getX(m)*d+g,y=c.getY(m)*f+M;u[m*2]=p,u[m*2+1]=s?1-y:y}try{this.f.mesh_set_uv(t,u),l.uvOK=!0,l.uvKey=a}catch{l.uvOK=!0}}skinData(e,t){let n=this.geo.get(e);if(!n||n.skinOK||!this.f.mesh_set_skin)return;n.skinOK=!0;let s=e.attributes.skinIndex,r=e.attributes.skinWeight;if(!s||!r)return;let o=s.count,a=new Float32Array(o*8);for(let l=0;l<o;l++)a[l*8]=s.getX(l),a[l*8+1]=s.getY(l),a[l*8+2]=s.getZ(l),a[l*8+3]=s.getW(l),a[l*8+4]=r.getX(l),a[l*8+5]=r.getY(l),a[l*8+6]=r.getZ(l),a[l*8+7]=r.getW(l);try{this.f.mesh_set_skin(t,a)}catch{}}palette(e){let t=e.skeleton;if(!t||!t.bones.length||!this.f.set_palette)return-1;let n=t.bones.length;if(this.palN+n>8192)return-1;this.pal=this.grow("pal",(this.palN+n)*16,16);for(let r=0;r<n;r++)Oh.multiplyMatrices(t.bones[r].matrixWorld,t.boneInverses[r]),Oh.premultiply(e.bindMatrixInverse),Oh.multiply(e.bindMatrix),this.pal.set(Oh.elements,(this.palN+r)*16);let s=this.palN;return this.palN+=n,this.skinned++,s}grow(e,t,n){let s=this[e];if(s.length>=t)return s;let r=new s.constructor(Math.max(t,s.length*2)+n*64);return r.set(s),this[e]=r}render(e,t){this.size(),e.updateMatrixWorld(),t.parent===null&&t.updateMatrixWorld(),this.palN=0,this.skinned=0;let n=new Map,s=0,r=0,o=null,a=-1,l=t.getWorldPosition(P1),c=[],h=(T,v,b,I,A,F,L)=>{let G=b[3]<1,U=G?-T-1:T,X=n.get(U);X||n.set(U,X={at:[],shadow:0,gl:G,id:T,dist:0}),X.shadow|=L&&!G?1:0,G&&(X.dist+=(v.elements[12]-l.x)**2+(v.elements[13]-l.y)**2+(v.elements[14]-l.z)**2);let J=this.grow("inst",(s+1)*ms,ms),$=s*ms;J.set(v.elements,$),J[$+16]=I,J[$+17]=A,J[$+18]=F,J[$+19]=b[3],J[$+20]=b[4],J[$+21]=b[5],J[$+22]=b[6],J[$+23]=b[7];for(let xe=0;xe<8;xe++)J[$+24+xe]=b[8+xe];X.at.push(s),s++};e.traverseVisible(T=>{if(T.isDirectionalLight){T.intensity>a&&(a=T.intensity,o=T);return}if((T.isPointLight||T.isSpotLight)&&T.intensity>0){c.push(T);return}if(!T.isMesh||T.isSprite||this.a.grass&&T===this.a.grass.mesh)return;let v=this.material(T.material,T);if(!v)return;let b=T.userData.hole?this.farGeometry(T):null,I=this.a.terrain,A=I&&T===I.mesh&&I.uniforms;A&&(v[7]=1);let F=this.mesh(b||T.geometry,A?I.uniforms:null);if(F<0)return;v.tex&&this.uvs(T.geometry,F,v.tex),T.isSkinnedMesh&&(this.skinData(T.geometry,F),v[15]=this.palette(T));let L=T.castShadow!==!1;if(T.isInstancedMesh){let G=T.instanceColor;for(let U=0;U<T.count;U++)T.getMatrixAt(U,E0),ff.multiplyMatrices(T.matrixWorld,E0),G?(T.getColorAt(U,ul),h(F,ff,v,ul.r*v[0],ul.g*v[1],ul.b*v[2],L)):h(F,ff,v,v[0],v[1],v[2],L)}else h(F,T.matrixWorld,v,v[0],v[1],v[2],L)});let u=this.inst.slice(0,s*ms),d=0,f=0,g=[...n.values()].sort((T,v)=>T.gl-v.gl||(T.gl?v.dist/v.at.length-T.dist/T.at.length:0));for(let T of g){let v=this.grow("draw",(f+1)*4,4);v[f*4]=T.id,v[f*4+1]=d,v[f*4+2]=T.at.length,v[f*4+3]=T.shadow|(T.gl?2:0),f++;for(let b of T.at)this.inst.set(u.subarray(b*ms,b*ms+ms),d++*ms)}c.sort((T,v)=>T.getWorldPosition(Fh).distanceToSquared(l)-v.getWorldPosition(Fh).distanceToSquared(l));for(let T of c.slice(0,256)){let v=this.lights,b=r*df,I=T.getWorldPosition(Fh),A=T.intensity*(T.isSpotLight,1);if(v[b]=I.x,v[b+1]=I.y,v[b+2]=I.z,v[b+3]=T.distance>0?T.distance:40,v[b+4]=T.color.r*A,v[b+5]=T.color.g*A,v[b+6]=T.color.b*A,v[b+7]=T.isSpotLight?1:0,T.isSpotLight){let F=T.target.getWorldPosition(new O).sub(I).normalize();v[b+8]=F.x,v[b+9]=F.y,v[b+10]=F.z,v[b+11]=Math.cos(T.angle)}else v[b+8]=0,v[b+9]=-1,v[b+10]=0,v[b+11]=-1;r++}this.palN&&this.f.set_palette(this.pal.subarray(0,this.palN*16)),this.f.set_frame(this.inst.subarray(0,s*ms),this.draw.subarray(0,f*4),this.lights.subarray(0,r*df));let M=this.p;M.set(t.matrixWorldInverse.elements,0),M.set(t.projectionMatrix.elements,16),T0.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse).invert(),M.set(T0.elements,32),M[48]=l.x,M[49]=l.y,M[50]=l.z,M[51]=performance.now()/1e3;let m=Fh.set(.4,.8,.3);o&&(o.getWorldPosition(m),m.sub(o.target.getWorldPosition(new O)));let p=this.a.env&&this.a.env.p;if(p&&p.time!=null&&!o){let T=(p.time-6)/12*Math.PI;m.set(Math.cos(T),Math.sin(T),.3)}let y=this.a.env&&this.a.env.shared&&this.a.env.shared.uSun;y&&m.copy(y.value),m.normalize(),M[52]=m.x,M[53]=m.y,M[54]=m.z,M[55]=t.near||.1;let _=this.a.weather||{};M[56]=_.wet||0,M[61]=_.rain||0;let S=this.a.geo;M[57]=S&&S.active?-.4:this.a.water&&this.a.water.mesh&&this.a.water.mesh.visible?this.a.water.level:-1e9;let R=e.fog;M[58]=R?R.density!=null?R.density*.6:1.6/Math.max(R.far,50):.0012,M[59]=this.exposure??1,M[60]=t.isOrthographicCamera?1:0,M[62]=this.shadowRange??90,this.f.render(M),this.drawn++}info(){if(!this.f)return{on:!1,error:this.error};this.f.stats_into(this.statsBuf);let e=this.statsBuf;return{on:!0,adapter:this.f.adapter(),drawCalls:e[0],triangles:e[1],gpuMs:e[2]<0?null:+e[2].toFixed(3),frames:e[3],meshes:e[4],vertices:e[5],instances:e[6],lights:e[7],skinned:this.skinned,error:this.error}}}});Tn();Tn();var hs={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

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


		}`};Tn();Tn();var di=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},$M=new Ns(-1,1,1,-1,0,1),_d=class extends Qt{constructor(){super(),this.setAttribute("position",new Nt([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new Nt([0,2,0,0,2,0],2))}},ZM=new _d,us=class{constructor(e){this._mesh=new ve(ZM,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,$M)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};var Co=class extends di{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof un?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=ii.clone(e.uniforms),this.material=new un({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new us(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var nl=class extends di{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){let s=e.getContext(),r=e.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let o,a;this.inverse?(o=0,a=1):(o=1,a=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),r.buffers.stencil.setFunc(s.ALWAYS,o,4294967295),r.buffers.stencil.setClear(a),r.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(s.EQUAL,1,4294967295),r.buffers.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),r.buffers.stencil.setLocked(!0)}},xh=class extends di{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var vh=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let n=e.getSize(new Ae);this._width=n.width,this._height=n.height,t=new In(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:kn}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new Co(hs),this.copyPass.material.blending=ti,this.timer=new Fa}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),n=!1;for(let s=0,r=this.passes.length;s<r;s++){let o=this.passes[s];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),o.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),o.needsSwap){if(n){let a=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(a.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(a.EQUAL,1,4294967295)}this.swapBuffers()}nl!==void 0&&(o instanceof nl?n=!0:o instanceof xh&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new Ae);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let n=this._width*this._pixelRatio,s=this._height*this._pixelRatio;this.renderTarget1.setSize(n,s),this.renderTarget2.setSize(n,s);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(n,s)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};Tn();var yh=class extends di{constructor(e,t,n=null,s=null,r=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=s,this.clearAlpha=r,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new Ze}render(e,t,n){let s=e.autoClear;e.autoClear=!1;let r,o;this.overrideMaterial!==null&&(o=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(r=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(r),this.overrideMaterial!==null&&(this.scene.overrideMaterial=o),e.autoClear=s}};Tn();Tn();var km={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new Ze(0)},defaultOpacity:{value:0}},vertexShader:`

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

		}`};var Po=class i extends di{constructor(e,t=1,n,s){super(),this.strength=t,this.radius=n,this.threshold=s,this.resolution=e!==void 0?new Ae(e.x,e.y):new Ae(256,256),this.clearColor=new Ze(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new In(r,o,{type:kn,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){let u=new In(r,o,{type:kn,depthBuffer:!1});u.texture.name="UnrealBloomPass.h"+h,u.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(u);let d=new In(r,o,{type:kn,depthBuffer:!1});d.texture.name="UnrealBloomPass.v"+h,d.texture.generateMipmaps=!1,this.renderTargetsVertical.push(d),r=Math.round(r/2),o=Math.round(o/2)}let a=km;this.highPassUniforms=ii.clone(a.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new un({uniforms:this.highPassUniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new Ae(1/r,1/o),r=Math.round(r/2),o=Math.round(o/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new O(1,1,1),new O(1,1,1),new O(1,1,1),new O(1,1,1),new O(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=ii.clone(hs.uniforms),this.blendMaterial=new un({uniforms:this.copyUniforms,vertexShader:hs.vertexShader,fragmentShader:hs.fragmentShader,premultipliedAlpha:!0,blending:Gn,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new Ze,this._oldClearAlpha=1,this._basic=new $t,this._fsQuad=new us(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),s=Math.round(t/2);this.renderTargetBright.setSize(n,s);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(n,s),this.renderTargetsVertical[r].setSize(n,s),this.separableBlurMaterials[r].uniforms.invSize.value=new Ae(1/n,1/s),n=Math.round(n/2),s=Math.round(s/2)}render(e,t,n,s,r){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();let o=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),r&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=n.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=n.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let a=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=a.texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),a=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(n),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=o}_getSeparableBlurMaterial(e){let t=[],n=e/3;for(let o=0;o<e;o++)t.push(.39894*Math.exp(-.5*o*o/(n*n))/n);let s=[],r=[];for(let o=1;o<e;o+=2){let a=t[o],l=o+1<e?t[o+1]:0,c=a+l;s.push((o*a+(o+1)*l)/c),r.push(c)}return new un({defines:{KERNEL_PAIRS:s.length},uniforms:{colorTexture:{value:null},invSize:{value:new Ae(.5,.5)},direction:{value:new Ae(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:s},gaussianWeights:{value:r}},vertexShader:`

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

				}`})}_getCompositeMaterial(e){return new un({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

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

				}`})}};Po.BlurDirectionX=new Ae(1,0);Po.BlurDirectionY=new Ae(0,1);Tn();var il={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`};var _h=class extends di{constructor(){super(),this.isOutputPass=!0,this.uniforms=ii.clone(il.uniforms),this.material=new mo({name:il.name,uniforms:this.uniforms,vertexShader:il.vertexShader,fragmentShader:il.fragmentShader}),this._fsQuad=new us(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},Bt.getTransfer(this._outputColorSpace)===sn&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===ka?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===za?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Ha?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Tr?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Va?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Wa?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===Ga&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};Tn();Tn();var sl={name:"GTAOShader",defines:{PERSPECTIVE_CAMERA:1,SAMPLES:16,NORMAL_VECTOR_TYPE:1,SCREEN_SPACE_RADIUS:0,SCREEN_SPACE_RADIUS_SCALE:100,SCENE_CLIP_BOX:0},uniforms:{tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Ae},cameraNear:{value:null},cameraFar:{value:null},cameraProjectionMatrix:{value:new ct},cameraProjectionMatrixInverse:{value:new ct},cameraWorldMatrix:{value:new ct},radius:{value:.25},distanceExponent:{value:1},thickness:{value:1},distanceFallOff:{value:1},scale:{value:1},sceneBoxMin:{value:new O(-1,-1,-1)},sceneBoxMax:{value:new O(1,1,1)}},vertexShader:`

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
		}`},rl={name:"GTAODepthShader",defines:{PERSPECTIVE_CAMERA:1},uniforms:{tDepth:{value:null},cameraNear:{value:null},cameraFar:{value:null}},vertexShader:`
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

		}`},Mh={name:"GTAOBlendShader",uniforms:{tDiffuse:{value:null},intensity:{value:1}},vertexShader:`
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
		}`};function zm(i=5){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=JM(e),n=t.length,s=new Uint8Array(n*4);for(let o=0;o<n;++o){let a=t[o],l=2*Math.PI*a/n,c=new O(Math.cos(l),Math.sin(l),0).normalize();s[o*4]=(c.x*.5+.5)*255,s[o*4+1]=(c.y*.5+.5)*255,s[o*4+2]=127,s[o*4+3]=255}let r=new ns(s,e,e);return r.wrapS=Yn,r.wrapT=Yn,r.needsUpdate=!0,r}function JM(i){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=e*e,n=Array(t).fill(0),s=Math.floor(e/2),r=e-1;for(let o=1;o<=t;){if(s===-1&&r===e?(r=e-2,s=0):(r===e&&(r=0),s<0&&(s=e-1)),n[s*e+r]!==0){r-=2,s++;continue}else n[s*e+r]=o++;r++,s--}return n}Tn();var ol={name:"PoissonDenoiseShader",defines:{SAMPLES:16,SAMPLE_VECTORS:Md(16,2,1),NORMAL_VECTOR_TYPE:1},uniforms:{tDiffuse:{value:null},tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Ae},cameraProjectionMatrixInverse:{value:new ct},lumaPhi:{value:5},depthPhi:{value:5},normalPhi:{value:5},radius:{value:4},index:{value:0}},vertexShader:`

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
		}`};function Md(i,e,t){let n=jM(i,e,t),s="vec3[SAMPLES](";for(let r=0;r<i;r++){let o=n[r];s+=`vec3(${o.x}, ${o.y}, ${o.z})${r<i-1?",":")"}`}return s}function jM(i,e,t){let n=[];for(let s=0;s<i;s++){let r=2*Math.PI*e*s/i,o=Math.pow(s/(i-1),t);n.push(new O(Math.cos(r),Math.sin(r),o))}return n}var Sh=class{constructor(e=Math){this.grad3=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]],this.grad4=[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]],this.p=[];for(let t=0;t<256;t++)this.p[t]=Math.floor(e.random()*256);this.perm=[];for(let t=0;t<512;t++)this.perm[t]=this.p[t&255];this.simplex=[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]}noise(e,t){let n,s,r,o=.5*(Math.sqrt(3)-1),a=(e+t)*o,l=Math.floor(e+a),c=Math.floor(t+a),h=(3-Math.sqrt(3))/6,u=(l+c)*h,d=l-u,f=c-u,g=e-d,M=t-f,m,p;g>M?(m=1,p=0):(m=0,p=1);let y=g-m+h,_=M-p+h,S=g-1+2*h,R=M-1+2*h,T=l&255,v=c&255,b=this.perm[T+this.perm[v]]%12,I=this.perm[T+m+this.perm[v+p]]%12,A=this.perm[T+1+this.perm[v+1]]%12,F=.5-g*g-M*M;F<0?n=0:(F*=F,n=F*F*this._dot(this.grad3[b],g,M));let L=.5-y*y-_*_;L<0?s=0:(L*=L,s=L*L*this._dot(this.grad3[I],y,_));let G=.5-S*S-R*R;return G<0?r=0:(G*=G,r=G*G*this._dot(this.grad3[A],S,R)),70*(n+s+r)}noise3d(e,t,n){let s,r,o,a,c=(e+t+n)*.3333333333333333,h=Math.floor(e+c),u=Math.floor(t+c),d=Math.floor(n+c),f=1/6,g=(h+u+d)*f,M=h-g,m=u-g,p=d-g,y=e-M,_=t-m,S=n-p,R,T,v,b,I,A;y>=_?_>=S?(R=1,T=0,v=0,b=1,I=1,A=0):y>=S?(R=1,T=0,v=0,b=1,I=0,A=1):(R=0,T=0,v=1,b=1,I=0,A=1):_<S?(R=0,T=0,v=1,b=0,I=1,A=1):y<S?(R=0,T=1,v=0,b=0,I=1,A=1):(R=0,T=1,v=0,b=1,I=1,A=0);let F=y-R+f,L=_-T+f,G=S-v+f,U=y-b+2*f,X=_-I+2*f,J=S-A+2*f,$=y-1+3*f,xe=_-1+3*f,se=S-1+3*f,ye=h&255,fe=u&255,_e=d&255,Be=this.perm[ye+this.perm[fe+this.perm[_e]]]%12,de=this.perm[ye+R+this.perm[fe+T+this.perm[_e+v]]]%12,we=this.perm[ye+b+this.perm[fe+I+this.perm[_e+A]]]%12,Le=this.perm[ye+1+this.perm[fe+1+this.perm[_e+1]]]%12,Ge=.6-y*y-_*_-S*S;Ge<0?s=0:(Ge*=Ge,s=Ge*Ge*this._dot3(this.grad3[Be],y,_,S));let Pe=.6-F*F-L*L-G*G;Pe<0?r=0:(Pe*=Pe,r=Pe*Pe*this._dot3(this.grad3[de],F,L,G));let Ue=.6-U*U-X*X-J*J;Ue<0?o=0:(Ue*=Ue,o=Ue*Ue*this._dot3(this.grad3[we],U,X,J));let lt=.6-$*$-xe*xe-se*se;return lt<0?a=0:(lt*=lt,a=lt*lt*this._dot3(this.grad3[Le],$,xe,se)),32*(s+r+o+a)}noise4d(e,t,n,s){let r=this.grad4,o=this.simplex,a=this.perm,l=(Math.sqrt(5)-1)/4,c=(5-Math.sqrt(5))/20,h,u,d,f,g,M=(e+t+n+s)*l,m=Math.floor(e+M),p=Math.floor(t+M),y=Math.floor(n+M),_=Math.floor(s+M),S=(m+p+y+_)*c,R=m-S,T=p-S,v=y-S,b=_-S,I=e-R,A=t-T,F=n-v,L=s-b,G=I>A?32:0,U=I>F?16:0,X=A>F?8:0,J=I>L?4:0,$=A>L?2:0,xe=F>L?1:0,se=G+U+X+J+$+xe,ye=o[se][0]>=3?1:0,fe=o[se][1]>=3?1:0,_e=o[se][2]>=3?1:0,Be=o[se][3]>=3?1:0,de=o[se][0]>=2?1:0,we=o[se][1]>=2?1:0,Le=o[se][2]>=2?1:0,Ge=o[se][3]>=2?1:0,Pe=o[se][0]>=1?1:0,Ue=o[se][1]>=1?1:0,lt=o[se][2]>=1?1:0,We=o[se][3]>=1?1:0,ot=I-ye+c,ue=A-fe+c,Y=F-_e+c,Z=L-Be+c,x=I-de+2*c,Me=A-we+2*c,Ee=F-Le+2*c,Je=L-Ge+2*c,ze=I-Pe+3*c,$e=A-Ue+3*c,mt=F-lt+3*c,et=L-We+3*c,W=I-1+4*c,St=A-1+4*c,st=F-1+4*c,dt=L-1+4*c,Ie=m&255,Rt=p&255,Xe=y&255,at=_&255,B=a[Ie+a[Rt+a[Xe+a[at]]]]%32,w=a[Ie+ye+a[Rt+fe+a[Xe+_e+a[at+Be]]]]%32,ae=a[Ie+de+a[Rt+we+a[Xe+Le+a[at+Ge]]]]%32,Te=a[Ie+Pe+a[Rt+Ue+a[Xe+lt+a[at+We]]]]%32,Se=a[Ie+1+a[Rt+1+a[Xe+1+a[at+1]]]]%32,De=.6-I*I-A*A-F*F-L*L;De<0?h=0:(De*=De,h=De*De*this._dot4(r[B],I,A,F,L));let q=.6-ot*ot-ue*ue-Y*Y-Z*Z;q<0?u=0:(q*=q,u=q*q*this._dot4(r[w],ot,ue,Y,Z));let V=.6-x*x-Me*Me-Ee*Ee-Je*Je;V<0?d=0:(V*=V,d=V*V*this._dot4(r[ae],x,Me,Ee,Je));let H=.6-ze*ze-$e*$e-mt*mt-et*et;H<0?f=0:(H*=H,f=H*H*this._dot4(r[Te],ze,$e,mt,et));let ee=.6-W*W-St*St-st*st-dt*dt;return ee<0?g=0:(ee*=ee,g=ee*ee*this._dot4(r[Se],W,St,st,dt)),27*(h+u+d+f+g)}_dot(e,t,n){return e[0]*t+e[1]*n}_dot3(e,t,n,s){return e[0]*t+e[1]*n+e[2]*s}_dot4(e,t,n,s,r){return e[0]*t+e[1]*n+e[2]*s+e[3]*r}};var al=class i extends di{constructor(e,t,n=512,s=512,r,o,a){super(),this.width=n,this.height=s,this.clear=!0,this.camera=t,this.scene=e,this.output=0,this._renderGBuffer=!0,this._visibilityCache=[],this.blendIntensity=1,this.pdRings=2,this.pdRadiusExponent=2,this.pdSamples=16,this.gtaoNoiseTexture=zm(),this.pdNoiseTexture=this._generateNoise(),this.gtaoRenderTarget=new In(this.width,this.height,{type:kn,depthBuffer:!1}),this.pdRenderTarget=this.gtaoRenderTarget.clone(),this.gtaoMaterial=new un({defines:Object.assign({},sl.defines),uniforms:ii.clone(sl.uniforms),vertexShader:sl.vertexShader,fragmentShader:sl.fragmentShader,blending:ti,depthTest:!1,depthWrite:!1}),this.gtaoMaterial.defines.PERSPECTIVE_CAMERA=this.camera.isPerspectiveCamera?1:0,this.gtaoMaterial.uniforms.tNoise.value=this.gtaoNoiseTexture,this.gtaoMaterial.uniforms.resolution.value.set(this.width,this.height),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.normalMaterial=new Aa,this.normalMaterial.blending=ti,this.pdMaterial=new un({defines:Object.assign({},ol.defines),uniforms:ii.clone(ol.uniforms),vertexShader:ol.vertexShader,fragmentShader:ol.fragmentShader,depthTest:!1,depthWrite:!1}),this.pdMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.pdMaterial.uniforms.tNoise.value=this.pdNoiseTexture,this.pdMaterial.uniforms.resolution.value.set(this.width,this.height),this.pdMaterial.uniforms.lumaPhi.value=10,this.pdMaterial.uniforms.depthPhi.value=2,this.pdMaterial.uniforms.normalPhi.value=3,this.pdMaterial.uniforms.radius.value=8,this.depthRenderMaterial=new un({defines:Object.assign({},rl.defines),uniforms:ii.clone(rl.uniforms),vertexShader:rl.vertexShader,fragmentShader:rl.fragmentShader,blending:ti}),this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this.copyMaterial=new un({uniforms:ii.clone(hs.uniforms),vertexShader:hs.vertexShader,fragmentShader:hs.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blendSrc:Ba,blendDst:Er,blendEquation:Ii,blendSrcAlpha:Oa,blendDstAlpha:Er,blendEquationAlpha:Ii}),this.blendMaterial=new un({uniforms:ii.clone(Mh.uniforms),vertexShader:Mh.vertexShader,fragmentShader:Mh.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blending:Sc,blendSrc:Ba,blendDst:Er,blendEquation:Ii,blendSrcAlpha:Oa,blendDstAlpha:Er,blendEquationAlpha:Ii}),this._fsQuad=new us(null),this._originalClearColor=new Ze,this.setGBuffer(r?r.depthTexture:void 0,r?r.normalTexture:void 0),o!==void 0&&this.updateGtaoMaterial(o),a!==void 0&&this.updatePdMaterial(a)}setSize(e,t){this.width=e,this.height=t,this.gtaoRenderTarget.setSize(e,t),this.normalRenderTarget&&this.normalRenderTarget.setSize(e,t),this.pdRenderTarget.setSize(e,t),this.gtaoMaterial.uniforms.resolution.value.set(e,t),this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.pdMaterial.uniforms.resolution.value.set(e,t),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse)}dispose(){this.gtaoNoiseTexture.dispose(),this.pdNoiseTexture.dispose(),this.normalRenderTarget&&this.normalRenderTarget.dispose(),this.gtaoRenderTarget.dispose(),this.pdRenderTarget.dispose(),this.normalMaterial.dispose(),this.pdMaterial.dispose(),this.copyMaterial.dispose(),this.depthRenderMaterial.dispose(),this._fsQuad.dispose()}get gtaoMap(){return this.pdRenderTarget.texture}setGBuffer(e,t){if(e!==void 0)this.depthTexture=e,this.normalTexture=t,this._renderGBuffer=!1;else{if(this.normalRenderTarget===void 0){let s=new Wi;s.format=Yi,s.type=Fs,this.normalRenderTarget=new In(this.width,this.height,{minFilter:Pn,magFilter:Pn,type:kn,depthTexture:s})}this.depthTexture=this.normalRenderTarget.depthTexture,this.normalTexture=this.normalRenderTarget.texture,this._renderGBuffer=!0}let n=this.normalTexture?1:0;this.gtaoMaterial.defines.NORMAL_VECTOR_TYPE=n,this.gtaoMaterial.needsUpdate=!0,this.gtaoMaterial.uniforms.tNormal.value=this.normalTexture,this.gtaoMaterial.uniforms.tDepth.value=this.depthTexture,this.pdMaterial.defines.NORMAL_VECTOR_TYPE=n,this.pdMaterial.needsUpdate=!0,this.pdMaterial.uniforms.tNormal.value=this.normalTexture,this.pdMaterial.uniforms.tDepth.value=this.depthTexture,this.depthRenderMaterial.uniforms.tDepth.value=this.depthTexture}setSceneClipBox(e){e?(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX!==1,this.gtaoMaterial.defines.SCENE_CLIP_BOX=1,this.gtaoMaterial.uniforms.sceneBoxMin.value.copy(e.min),this.gtaoMaterial.uniforms.sceneBoxMax.value.copy(e.max)):(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX===0,this.gtaoMaterial.defines.SCENE_CLIP_BOX=0)}updateGtaoMaterial(e){e.radius!==void 0&&(this.gtaoMaterial.uniforms.radius.value=e.radius),e.distanceExponent!==void 0&&(this.gtaoMaterial.uniforms.distanceExponent.value=e.distanceExponent),e.thickness!==void 0&&(this.gtaoMaterial.uniforms.thickness.value=e.thickness),e.distanceFallOff!==void 0&&(this.gtaoMaterial.uniforms.distanceFallOff.value=e.distanceFallOff,this.gtaoMaterial.needsUpdate=!0),e.scale!==void 0&&(this.gtaoMaterial.uniforms.scale.value=e.scale),e.samples!==void 0&&e.samples!==this.gtaoMaterial.defines.SAMPLES&&(this.gtaoMaterial.defines.SAMPLES=e.samples,this.gtaoMaterial.needsUpdate=!0),e.screenSpaceRadius!==void 0&&(e.screenSpaceRadius?1:0)!==this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS&&(this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS=e.screenSpaceRadius?1:0,this.gtaoMaterial.needsUpdate=!0)}updatePdMaterial(e){let t=!1;e.lumaPhi!==void 0&&(this.pdMaterial.uniforms.lumaPhi.value=e.lumaPhi),e.depthPhi!==void 0&&(this.pdMaterial.uniforms.depthPhi.value=e.depthPhi),e.normalPhi!==void 0&&(this.pdMaterial.uniforms.normalPhi.value=e.normalPhi),e.radius!==void 0&&e.radius!==this.radius&&(this.pdMaterial.uniforms.radius.value=e.radius),e.radiusExponent!==void 0&&e.radiusExponent!==this.pdRadiusExponent&&(this.pdRadiusExponent=e.radiusExponent,t=!0),e.rings!==void 0&&e.rings!==this.pdRings&&(this.pdRings=e.rings,t=!0),e.samples!==void 0&&e.samples!==this.pdSamples&&(this.pdSamples=e.samples,t=!0),t&&(this.pdMaterial.defines.SAMPLES=this.pdSamples,this.pdMaterial.defines.SAMPLE_VECTORS=Md(this.pdSamples,this.pdRings,this.pdRadiusExponent),this.pdMaterial.needsUpdate=!0)}render(e,t,n){switch(this._renderGBuffer&&(this._overrideVisibility(),this._renderOverride(e,this.normalMaterial,this.normalRenderTarget,7829503,1),this._restoreVisibility()),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(this.camera.matrixWorld),this._renderPass(e,this.gtaoMaterial,this.gtaoRenderTarget,16777215,1),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this._renderPass(e,this.pdMaterial,this.pdRenderTarget,16777215,1),this.output){case i.OUTPUT.Off:break;case i.OUTPUT.Diffuse:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.AO:this.copyMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Denoise:this.copyMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Depth:this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this._renderPass(e,this.depthRenderMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Normal:this.copyMaterial.uniforms.tDiffuse.value=this.normalTexture||null,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Default:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t),this.blendMaterial.uniforms.intensity.value=this.blendIntensity,this.blendMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this._renderPass(e,this.blendMaterial,this.renderToScreen?null:t);break;default:console.warn("THREE.GTAOPass: Unknown output type.")}}_renderPass(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this._fsQuad.material=t,this._fsQuad.render(e),e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_renderOverride(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s=t.clearColor||s,r=t.clearAlpha||r,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this.scene.overrideMaterial=t,e.render(this.scene,this.camera),this.scene.overrideMaterial=null,e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_overrideVisibility(){let e=this.scene,t=this._visibilityCache;e.traverse(function(n){(n.isPoints||n.isLine||n.isLine2)&&n.visible&&(n.visible=!1,t.push(n))})}_restoreVisibility(){let e=this._visibilityCache;for(let t=0;t<e.length;t++)e[t].visible=!0;e.length=0}_generateNoise(e=64){let t=new Sh,n=e*e*4,s=new Uint8Array(n);for(let o=0;o<e;o++)for(let a=0;a<e;a++){let l=o,c=a;s[(o*e+a)*4]=(t.noise(l,c)*.5+.5)*255,s[(o*e+a)*4+1]=(t.noise(l+e,c)*.5+.5)*255,s[(o*e+a)*4+2]=(t.noise(l,c+e)*.5+.5)*255,s[(o*e+a)*4+3]=(t.noise(l+e,c+e)*.5+.5)*255}let r=new ns(s,e,e,xi,oi);return r.wrapS=Yn,r.wrapT=Yn,r.needsUpdate=!0,r}};al.OUTPUT={Off:-1,Default:0,Diffuse:1,Depth:2,Normal:3,AO:4,Denoise:5};Tn();var bh=new URL("./engine/",import.meta.url),At={state:"off",ambient:null,mem:null,mod:null,gpu:"off",gpuError:null,error:null,adapter:null,ms:0},Sd=()=>new URLSearchParams(location.search),Hm=null,bd=(i=8e3)=>Hm||(Hm=QM(i));async function QM(i){try{if(typeof navigator>"u"||!navigator.gpu||typeof navigator.gpu.requestAdapter!="function")return At.gpuError="navigator.gpu is missing",!1;if(Sd().get("gpu")==="0")return At.gpuError="turned off with ?gpu=0",!1;let e=await Promise.race([navigator.gpu.requestAdapter(),new Promise(t=>setTimeout(()=>t(null),i))]);return e||(At.gpuError="no WebGPU adapter within "+i+" ms"),!!e}catch(e){return At.gpuError=String(e&&e.message||e),!1}}function Ed(){let i=Sd().get("gpu");if(i==="0")return!1;if(i==="1")return!0;try{return localStorage.getItem("n0ise-gpu")==="1"}catch{return!1}}var Io=null;function Td(i=!1){return Io&&(!i||At.gpu==="ready")?Io:Io&&i?Io=Io.then(()=>Gm()):Io=(async()=>{let e=performance.now();try{if(typeof WebAssembly!="object"||Sd().get("rust")==="0")return At.state="unavailable",At.error="disabled",At;At.state="loading";let t=await import(new URL("n0engine.js",bh).href),n=await t.default({module_or_path:new URL("n0engine_bg.wasm",bh)});At.mod=t,At.mem=n.memory,At.state="ready",At.ms=performance.now()-e}catch(t){At.state="unavailable",At.error=String(t&&t.message||t)}return i&&await Gm(),At})()}async function Gm(){if(At.gpu==="ready"||At.gpu==="unavailable")return At;At.gpu="loading";try{if(!await bd())throw new Error("WebGPU not available");let i=await import(new URL("gpu/n0engine_gpu.js",bh).href);if(await i.default({module_or_path:new URL("gpu/n0engine_gpu_bg.wasm",bh)}),!i.N0Frame)throw new Error("this build has no N0Frame");At.gpuMod=i,At.gpu="ready"}catch(i){At.gpu="unavailable",At.gpuError=String(i&&i.message||i)}return At}function Eh(i,e,t,n,s,r){if(At.state!=="ready"||!At.mod||!At.mod.N0Ambient)return null;try{return new At.mod.N0Ambient(i,e,new Float32Array(t),new Float32Array(n),s,r)}catch(o){return At.error=String(o&&o.message||o),null}}var Cr=(i,e,t=Float32Array)=>new t(At.mem.buffer,i,e);function Vm(i,e){if(At.state!=="ready"||!At.mod||!At.mod.N0RoomAnim)return null;try{return new At.mod.N0RoomAnim(new Float32Array(i),new Float32Array(e))}catch(t){return At.error=String(t&&t.message||t),null}}Tn();Tn();Tn();function Xm(i,e=!1){let t=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),s=new Set(Object.keys(i[0].morphAttributes)),r={},o={},a=i[0].morphTargetsRelative,l=new Qt;l.morphTargetsRelative=a;let c=0;for(let h=0;h<i.length;++h){let u=i[h],d=0,f=0;if(t!==(u.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let g in u.attributes){if(!n.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+g+'" attribute exists among all geometries, or in none of them.'),null;r[g]===void 0&&(r[g]=[]),r[g].push(u.attributes[g]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==u.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let g in u.morphAttributes){if(!s.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;if(u.morphAttributes[g].length!==i[0].morphAttributes[g].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have the same number of morph targets for the "'+g+'" morph attribute.'),null;o[g]===void 0&&(o[g]=[]),o[g].push(u.morphAttributes[g]),f++}if(f!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of morph attributes."),null;if(e){let g;if(t)g=u.index.count;else if(u.attributes.position!==void 0)g=u.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,g,h),c+=g}}if(t){let h=0,u=[];for(let d=0;d<i.length;++d){let f=i[d].index;for(let g=0;g<f.count;++g)u.push(f.getX(g)+h);h+=i[d].attributes.position.count}l.setIndex(u)}for(let h in r){let u=Wm(r[h]);if(!u)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,u)}for(let h in o){let u=o[h][0].length;if(u!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let d=0;d<u;++d){let f=[];for(let M=0;M<o[h].length;++M)f.push(o[h][M][d]);let g=Wm(f);if(!g)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(g)}}}return l}function Wm(i){let e,t,n,s=-1,r=0;for(let c=0;c<i.length;++c){let h=i[c];if(e===void 0&&(e=h.array.constructor),e!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=h.itemSize),t!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=h.gpuType),s!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*t}let o=new e(r),a=new Cn(o,t,n),l=0;for(let c=0;c<i.length;++c){let h=i[c];if(h.isInterleavedBufferAttribute){let u=l/t;for(let d=0,f=h.count;d<f;d++)for(let g=0;g<t;g++){let M=h.getComponent(d,g);a.setComponent(d+u,g,M)}}else o.set(h.array,l);l+=h.count*t}return s!==void 0&&(a.gpuType=s),a}function wd(i,e){if(e===Ku)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),i;if(e===Eo||e===Ja){let t=i.getIndex();if(t===null){let r=[],o=i.getAttribute("position");if(o!==void 0){for(let a=0;a<o.count;a++)r.push(a);i.setIndex(r),t=i.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),i}let n=t.count-2,s=[];if(e===Eo)for(let r=1;r<=n;r++)s.push(t.getX(0)),s.push(t.getX(r)),s.push(t.getX(r+1));else for(let r=0;r<n;r++)r%2===0?(s.push(t.getX(r)),s.push(t.getX(r+1)),s.push(t.getX(r+2))):(s.push(t.getX(r+2)),s.push(t.getX(r+1)),s.push(t.getX(r)));return s.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles."),i.setIndex(s),i.clearGroups(),i}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),i}function qm(i){let e=new Map,t=new Map,n=i.clone();return Ym(i,n,function(s,r){e.set(r,s),t.set(s,r)}),n.traverse(function(s){if(!s.isSkinnedMesh)return;let r=s,o=e.get(s),a=o.skeleton.bones;r.skeleton=o.skeleton.clone(),r.bindMatrix.copy(o.bindMatrix),r.skeleton.bones=a.map(function(l){return t.get(l)}),r.bind(r.skeleton,r.bindMatrix)}),n}function Ym(i,e,t){t(i,e);for(let n=0;n<i.children.length;n++)Ym(i.children[n],e.children[n],t)}var Th=class extends rs{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new Dd(t)}),this.register(function(t){return new Nd(t)}),this.register(function(t){return new Ud(t)}),this.register(function(t){return new Wd(t)}),this.register(function(t){return new Xd(t)}),this.register(function(t){return new qd(t)}),this.register(function(t){return new Od(t)}),this.register(function(t){return new Bd(t)}),this.register(function(t){return new kd(t)}),this.register(function(t){return new zd(t)}),this.register(function(t){return new Ld(t)}),this.register(function(t){return new Hd(t)}),this.register(function(t){return new Fd(t)}),this.register(function(t){return new Vd(t)}),this.register(function(t){return new Gd(t)}),this.register(function(t){return new Pd(t)}),this.register(function(t){return new wh(t,Gt.EXT_MESHOPT_COMPRESSION)}),this.register(function(t){return new wh(t,Gt.KHR_MESHOPT_COMPRESSION)}),this.register(function(t){return new Yd(t)})}load(e,t,n,s){let r=this,o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){let c=Us.extractUrlBase(e);o=Us.resolveURL(c,this.path)}else o=Us.extractUrlBase(e);this.manager.itemStart(e);let a=function(c){s?s(c):console.error(c),r.manager.itemError(e),r.manager.itemEnd(e)},l=new go(this.manager);l.setPriority(this.priority),l.setCache(this.cache),l.setPath(this.path),l.setResponseType("arraybuffer"),l.setRequestHeader(this.requestHeader),l.setWithCredentials(this.withCredentials),l.load(e,function(c){try{r.parse(c,o,function(h){t(h),r.manager.itemEnd(e)},a)}catch(h){a(h)}},n,a)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,s){let r,o={},a={},l=new TextDecoder;if(typeof e=="string")r=JSON.parse(e);else if(e instanceof ArrayBuffer)if(l.decode(new Uint8Array(e,0,4))===jm){try{o[Gt.KHR_BINARY_GLTF]=new Kd(e)}catch(u){s&&s(u);return}r=JSON.parse(o[Gt.KHR_BINARY_GLTF].content)}else r=JSON.parse(l.decode(e));else r=e;if(r.asset===void 0||r.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let c=new tf(r,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){let u=this.pluginCallbacks[h](c);u.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[u.name]=u,o[u.name]=!0}if(r.extensionsUsed)for(let h=0;h<r.extensionsUsed.length;++h){let u=r.extensionsUsed[h],d=r.extensionsRequired||[];switch(u){case Gt.KHR_MATERIALS_UNLIT:o[u]=new Id;break;case Gt.KHR_DRACO_MESH_COMPRESSION:o[u]=new $d(r,this.dracoLoader);break;case Gt.KHR_TEXTURE_TRANSFORM:o[u]=new Zd;break;case Gt.KHR_MESH_QUANTIZATION:o[u]=new Jd;break;default:d.indexOf(u)>=0&&a[u]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+u+'".')}}c.setExtensions(o),c.setPlugins(a),c.parse(n,s)}parseAsync(e,t){let n=this;return new Promise(function(s,r){n.parse(e,t,s,r)})}};function e1(){let i={};return{get:function(e){return i[e]},add:function(e,t){i[e]=t},remove:function(e){delete i[e]},removeAll:function(){i={}}}}function Bn(i,e,t){let n=i.json.materials[e];return n.extensions&&n.extensions[t]?n.extensions[t]:null}var Gt={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DIFFUSE_ROUGHNESS:"KHR_materials_diffuse_roughness",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",KHR_MESHOPT_COMPRESSION:"KHR_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},Pd=class{constructor(e){this.parser=e,this.name=Gt.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,s=t.length;n<s;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n="light:"+e,s=t.cache.get(n);if(s)return s;let r=t.json,l=((r.extensions&&r.extensions[this.name]||{}).lights||[])[e],c,h=new Ze(16777215);l.color!==void 0&&h.setRGB(l.color[0],l.color[1],l.color[2],ui);let u=l.range!==void 0?l.range:0;switch(l.type){case"directional":c=new nr(h),c.target.position.set(0,0,-1),c.add(c.target);break;case"point":c=new Sn(h),c.distance=u;break;case"spot":c=new Ds(h),c.distance=u,l.spot=l.spot||{},l.spot.innerConeAngle=l.spot.innerConeAngle!==void 0?l.spot.innerConeAngle:0,l.spot.outerConeAngle=l.spot.outerConeAngle!==void 0?l.spot.outerConeAngle:Math.PI/4,c.angle=l.spot.outerConeAngle,c.penumbra=1-l.spot.innerConeAngle/l.spot.outerConeAngle,c.target.position.set(0,0,-1),c.add(c.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+l.type)}return c.position.set(0,0,0),ds(c,l),l.intensity!==void 0&&(c.intensity=l.intensity),c.name=t.createUniqueName(l.name||"light_"+e),s=Promise.resolve(c),t.cache.add(n,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],a=(r.extensions&&r.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(l){return n._getNodeRef(t.cache,a,l)})}},Id=class{constructor(){this.name=Gt.KHR_MATERIALS_UNLIT}getMaterialType(){return $t}extendParams(e,t,n){let s=[];e.color=new Ze(1,1,1),e.opacity=1;let r=t.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){let o=r.baseColorFactor;e.color.setRGB(o[0],o[1],o[2],ui),e.opacity=o[3]}r.baseColorTexture!==void 0&&s.push(n.assignTexture(e,"map",r.baseColorTexture,on))}return Promise.all(s)}},Ld=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},Dd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatMap",n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatRoughnessMap",n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(s.push(this.parser.assignTexture(t,"clearcoatNormalMap",n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let r=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Ae(r,r)}return Promise.all(s)}},Nd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.diffuseRoughness=n.diffuseRoughnessFactor!==void 0?n.diffuseRoughnessFactor:0,n.diffuseRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"diffuseRoughnessMap",n.diffuseRoughnessTexture)),Promise.all(s)}},Ud=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_DISPERSION}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion!==void 0?n.dispersion:0),Promise.resolve()}},Fd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceMap",n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceThicknessMap",n.iridescenceThicknessTexture)),Promise.all(s)}},Od=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_SHEEN}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(t.sheenColor=new Ze(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let r=n.sheenColorFactor;t.sheenColor.setRGB(r[0],r[1],r[2],ui)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenColorMap",n.sheenColorTexture,on)),n.sheenRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenRoughnessMap",n.sheenRoughnessTexture)),Promise.all(s)}},Bd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&s.push(this.parser.assignTexture(t,"transmissionMap",n.transmissionTexture)),Promise.all(s)}},kd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_VOLUME}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.thickness=n.thicknessFactor!==void 0?n.thicknessFactor:0,n.thicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"thicknessMap",n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let r=n.attenuationColor||[1,1,1];return t.attenuationColor=new Ze().setRGB(r[0],r[1],r[2],ui),Promise.all(s)}},zd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_IOR}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);return n===null||(t.ior=n.ior!==void 0?n.ior:1.5,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},Hd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_SPECULAR}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.specularIntensity=n.specularFactor!==void 0?n.specularFactor:1,n.specularTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularIntensityMap",n.specularTexture));let r=n.specularColorFactor||[1,1,1];return t.specularColor=new Ze().setRGB(r[0],r[1],r[2],ui),n.specularColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularColorMap",n.specularColorTexture,on)),Promise.all(s)}},Gd=class{constructor(e){this.parser=e,this.name=Gt.EXT_MATERIALS_BUMP}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.bumpScale=n.bumpFactor!==void 0?n.bumpFactor:1,n.bumpTexture!==void 0&&s.push(this.parser.assignTexture(t,"bumpMap",n.bumpTexture)),Promise.all(s)}},Vd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?tn:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&s.push(this.parser.assignTexture(t,"anisotropyMap",n.anisotropyTexture)),Promise.all(s)}},Wd=class{constructor(e){this.parser=e,this.name=Gt.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,s=n.textures[e];if(!s.extensions||!s.extensions[this.name])return null;let r=s.extensions[this.name],o=t.options.ktx2Loader;if(!o){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,r.source,o)}},Xd=class{constructor(e){this.parser=e,this.name=Gt.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},qd=class{constructor(e){this.parser=e,this.name=Gt.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},wh=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let s=n.extensions[this.name],r=this.parser.getDependency("buffer",s.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(a){let l=s.byteOffset||0,c=s.byteLength||0,h=s.count,u=s.byteStride,d=new Uint8Array(a,l,c);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(h,u,d,s.mode,s.filter).then(function(f){return f.buffer}):o.ready.then(function(){let f=new ArrayBuffer(h*u);return o.decodeGltfBuffer(new Uint8Array(f),h,u,d,s.mode,s.filter),f})})}else return null}},Yd=class{constructor(e){this.name=Gt.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let s=t.meshes[n.mesh];for(let c of s.primitives)if(c.mode!==Di.TRIANGLES&&c.mode!==Di.TRIANGLE_STRIP&&c.mode!==Di.TRIANGLE_FAN&&c.mode!==void 0)return null;let o=n.extensions[this.name].attributes,a=[],l={};for(let c in o)a.push(this.parser.getDependency("accessor",o[c]).then(h=>(l[c]=h,l[c])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(c=>{let h=c.pop(),u=h.isGroup?h.children:[h],d=c[0].count,f=[];for(let g of u){let M=new ct,m=new O,p=new _n,y=new O(1,1,1),_=new Ci(g.geometry,g.material,d);for(let R=0;R<d;R++)l.TRANSLATION&&m.fromBufferAttribute(l.TRANSLATION,R),l.ROTATION&&p.fromBufferAttribute(l.ROTATION,R),l.SCALE&&y.fromBufferAttribute(l.SCALE,R),_.setMatrixAt(R,M.compose(m,p,y));let S=null;for(let R in l)if(R==="_COLOR_0"){let T=l[R];_.instanceColor=new ws(T.array,T.itemSize,T.normalized)}else if(R!=="TRANSLATION"&&R!=="ROTATION"&&R!=="SCALE"){if(S===null){let v=_.geometry;S=new Qt,S.name=v.name;for(let b in v.attributes)S.setAttribute(b,v.attributes[b]);for(let b in v.morphAttributes)S.morphAttributes[b]=v.morphAttributes[b];v.index!==null&&S.setIndex(v.index),S.morphTargetsRelative=v.morphTargetsRelative;for(let b of v.groups)S.addGroup(b.start,b.count,b.materialIndex);v.boundingBox!==null&&(S.boundingBox=v.boundingBox.clone()),v.boundingSphere!==null&&(S.boundingSphere=v.boundingSphere.clone()),S.drawRange.start=v.drawRange.start,S.drawRange.count=v.drawRange.count,S.userData=Object.assign({},v.userData),_.geometry=S}let T=l[R];S.setAttribute(R,new ws(T.array,T.itemSize,T.normalized))}cn.prototype.copy.call(_,g),this.parser.assignFinalMaterial(_),f.push(_)}return h.isGroup?(h.clear(),h.add(...f),h):f[0]}))}},jm="glTF",ll=12,Km={JSON:1313821514,BIN:5130562},Kd=class{constructor(e){this.name=Gt.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,ll),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==jm)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let s=this.header.length-ll,r=new DataView(e,ll),o=0;for(;o<s;){let a=r.getUint32(o,!0);o+=4;let l=r.getUint32(o,!0);if(o+=4,l===Km.JSON){let c=new Uint8Array(e,ll+o,a);this.content=n.decode(c)}else if(l===Km.BIN){let c=ll+o;this.body=e.slice(c,c+a)}o+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},$d=class{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=Gt.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,s=this.dracoLoader,r=e.extensions[this.name].bufferView,o=e.extensions[this.name].attributes,a={},l={},c={};for(let h in o){let u=Qd[h]||h.toLowerCase();a[u]=o[h]}for(let h in e.attributes){let u=Qd[h]||h.toLowerCase();if(o[h]!==void 0){let d=n.accessors[e.attributes[h]],f=Lo[d.componentType];c[u]=f.name,l[u]=d.normalized===!0}}return t.getDependency("bufferView",r).then(function(h){return new Promise(function(u,d){s.decodeDracoFile(h,function(f){for(let g in f.attributes){let M=f.attributes[g],m=l[g];m!==void 0&&(M.normalized=m)}u(f)},a,c,ui,d)})})}},Zd=class{constructor(){this.name=Gt.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let n=Math.cos(e.rotation),s=Math.sin(e.rotation);e.matrix.set(e.repeat.x*n,e.repeat.y*s,e.offset.x,-e.repeat.x*s,e.repeat.y*n,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},Jd=class{constructor(){this.name=Gt.KHR_MESH_QUANTIZATION}},Ah=class extends ss{constructor(e,t,n,s){super(e,t,n,s)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s*3+s;for(let o=0;o!==s;o++)t[o]=n[r+o];return t}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=a*2,c=a*3,h=s-t,u=(n-t)/h,d=u*u,f=d*u,g=e*c,M=g-c,m=-2*f+3*d,p=f-d,y=1-m,_=p-d+u;for(let S=0;S!==a;S++){let R=o[M+S+a],T=o[M+S+l]*h,v=o[g+S+a],b=o[g+S]*h;r[S]=y*R+_*T+m*v+p*b}return r}},t1=new _n,jd=class extends Ah{interpolate_(e,t,n,s){let r=super.interpolate_(e,t,n,s);return t1.fromArray(r).normalize().toArray(r),r}},Di={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},Lo={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},$m={9728:Pn,9729:Hn,9984:wc,9985:So,9986:Ar,9987:Li},Zm={33071:Ai,33648:no,10497:Yn},Ad={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Qd={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},sr={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},n1={CUBICSPLINE:void 0,LINEAR:pr,STEP:fr},Rd={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function i1(i){return i.DefaultMaterial===void 0&&(i.DefaultMaterial=new gn({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:os})),i.DefaultMaterial}function Pr(i,e,t){for(let n in t.extensions)i[n]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[n]=t.extensions[n])}function ds(i,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(i.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function s1(i,e,t){let n=!1,s=!1,r=!1;for(let c=0,h=e.length;c<h;c++){let u=e[c];if(u.POSITION!==void 0&&(n=!0),u.NORMAL!==void 0&&(s=!0),u.COLOR_0!==void 0&&(r=!0),n&&s&&r)break}if(!n&&!s&&!r)return Promise.resolve(i);let o=[],a=[],l=[];for(let c=0,h=e.length;c<h;c++){let u=e[c];if(n){let d=u.POSITION!==void 0?t.getDependency("accessor",u.POSITION):i.attributes.position;o.push(d)}if(s){let d=u.NORMAL!==void 0?t.getDependency("accessor",u.NORMAL):i.attributes.normal;a.push(d)}if(r){let d=u.COLOR_0!==void 0?t.getDependency("accessor",u.COLOR_0):i.attributes.color;l.push(d)}}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l)]).then(function(c){let h=c[0],u=c[1],d=c[2];return n&&(i.morphAttributes.position=h),s&&(i.morphAttributes.normal=u),r&&(i.morphAttributes.color=d),i.morphTargetsRelative=!0,i})}function r1(i,e){if(i.updateMorphTargets(),e.weights!==void 0)for(let t=0,n=e.weights.length;t<n;t++)i.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){let t=e.extras.targetNames;if(i.morphTargetInfluences.length===t.length){i.morphTargetDictionary={};for(let n=0,s=t.length;n<s;n++)i.morphTargetDictionary[t[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function o1(i){let e,t=i.extensions&&i.extensions[Gt.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Cd(t.attributes):e=i.indices+":"+Cd(i.attributes)+":"+i.mode,i.targets!==void 0)for(let n=0,s=i.targets.length;n<s;n++)e+=":"+Cd(i.targets[n]);return e}function Cd(i){let e="",t=Object.keys(i).sort();for(let n=0,s=t.length;n<s;n++)e+=t[n]+":"+i[t[n]]+";";return e}function ef(i){switch(i){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function a1(i){return i.search(/\.jpe?g($|\?)/i)>0||i.search(/^data\:image\/jpeg/)===0?"image/jpeg":i.search(/\.webp($|\?)/i)>0||i.search(/^data\:image\/webp/)===0?"image/webp":i.search(/\.ktx2($|\?)/i)>0||i.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}var l1=new ct,tf=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new e1,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,s=-1,r=!1,o=-1;if(typeof navigator<"u"&&typeof navigator.userAgent<"u"){let a=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(a)===!0;let l=a.match(/Version\/(\d+)/);s=n&&l?parseInt(l[1],10):-1,r=a.indexOf("Firefox")>-1,o=r?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&s<17||r&&o<98?(this.textureLoader=new Ia(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)):(this.textureLoader=new Ua(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new go(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType("arraybuffer"),(this.options.withCredentials||this.options.crossOrigin==="use-credentials")&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,s=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(o){let a={scene:o[0][s.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:s.asset,parser:n,userData:{}};return Pr(r,a,s),ds(a,s),Promise.all(n._invokeAll(function(l){return l.afterRoot&&l.afterRoot(a)})).then(function(){for(let l of a.scenes)l.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let s=0,r=t.length;s<r;s++){let o=t[s].joints;for(let a=0,l=o.length;a<l;a++)e[o[a]].isBone=!0}for(let s=0,r=e.length;s<r;s++){let o=e[s];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(n[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let s=n.clone(),r=(o,a)=>{let l=this.associations.get(o);l!=null&&this.associations.set(a,l);for(let[c,h]of o.children.entries())r(h,a.children[c])};return r(n,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let s=e(t[n]);if(s)return s}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let s=0;s<t.length;s++){let r=e(t[s]);r&&n.push(r)}return n}getDependency(e,t){let n=e+":"+t,s=this.cache.get(n);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(r){return r.loadNode&&r.loadNode(t)});break;case"mesh":s=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(n,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(r,o){return n.getDependency(e,o)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[Gt.KHR_BINARY_GLTF].body);let s=this.options;return new Promise(function(r,o){n.load(Us.resolveURL(t.uri,s.path),r,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(n){let s=t.byteLength||0,r=t.byteOffset||0;return n.slice(r,r+s)})}loadAccessor(e){let t=this,n=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){let o=Ad[s.type],a=Lo[s.componentType],l=s.normalized===!0,c=new a(s.count*o);return Promise.resolve(new Cn(c,o,l))}let r=[];return s.bufferView!==void 0?r.push(this.getDependency("bufferView",s.bufferView)):r.push(null),s.sparse!==void 0&&(r.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(r).then(function(o){let a=o[0],l=Ad[s.type],c=Lo[s.componentType],h=c.BYTES_PER_ELEMENT,u=h*l,d=s.byteOffset||0,f=s.bufferView!==void 0?n.bufferViews[s.bufferView].byteStride:void 0,g=s.normalized===!0,M,m;if(f&&f!==u){let p=Math.floor(d/f),y="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+p+":"+s.count,_=t.cache.get(y);_||(M=new c(a,p*f,s.count*f/h),_=new gr(M,f/h),t.cache.add(y,_)),m=new Zs(_,l,d%f/h,g)}else a===null?M=new c(s.count*l):M=new c(a,d,s.count*l),m=new Cn(M,l,g);if(s.sparse!==void 0){let p=Ad.SCALAR,y=Lo[s.sparse.indices.componentType],_=s.sparse.indices.byteOffset||0,S=s.sparse.values.byteOffset||0,R=new y(o[1],_,s.sparse.count*p),T=new c(o[2],S,s.sparse.count*l);a!==null&&(m=new Cn(m.array.slice(),m.itemSize,m.normalized)),m.normalized=!1;for(let v=0,b=R.length;v<b;v++){let I=R[v];if(m.setX(I,T[v*l]),l>=2&&m.setY(I,T[v*l+1]),l>=3&&m.setZ(I,T[v*l+2]),l>=4&&m.setW(I,T[v*l+3]),l>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}m.normalized=g}return m})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,o=t.images[r],a=this.textureLoader;if(o.uri){let l=n.manager.getHandler(o.uri);l!==null&&(a=l)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){let s=this,r=this.json,o=r.textures[e],a=r.images[t],l=(a.uri||a.bufferView)+":"+o.sampler;if(this.textureCache[l])return this.textureCache[l];let c=this.loadImageSource(t,n).then(function(h){h.flipY=!1,h.name=o.name||a.name||"",h.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(h.name=a.uri);let d=(r.samplers||{})[o.sampler]||{};return h.magFilter=$m[d.magFilter]||Hn,h.minFilter=$m[d.minFilter]||Li,h.wrapS=Zm[d.wrapS]||Yn,h.wrapT=Zm[d.wrapT]||Yn,h.generateMipmaps=!h.isCompressedTexture&&h.minFilter!==Pn&&h.minFilter!==Hn,s.associations.set(h,{textures:e}),h}).catch(function(){return null});return this.textureCache[l]=c,c}loadImageSource(e,t){let n=this,s=this.json,r=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(d=>d.clone());let o=s.images[e],a=self.URL||self.webkitURL,l=o.uri||"",c=!1,h;if(t.isKTX2Loader===!0&&o.bufferView!==void 0)h=n.getDependency("bufferView",o.bufferView).then(function(d){return new Promise(function(f,g){t.parse(d,f,g)})});else{if(o.bufferView!==void 0)l=n.getDependency("bufferView",o.bufferView).then(function(d){c=!0;let f=new Blob([d],{type:o.mimeType});return l=a.createObjectURL(f),l});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");h=Promise.resolve(l).then(function(d){return new Promise(function(f,g){let M=f;t.isImageBitmapLoader===!0&&(M=function(m){let p=new Kn(m);p.needsUpdate=!0,f(p)}),t.load(Us.resolveURL(d,r.path),M,void 0,g)})})}let u=h.then(function(d){return c===!0&&a.revokeObjectURL(l),ds(d,o),d.userData.mimeType=o.mimeType||a1(o.uri),d}).catch(function(d){throw console.error("THREE.GLTFLoader: Couldn't load texture",l),d});return this.sourceCache[e]=u,u}assignTexture(e,t,n,s){let r=this;return this.getDependency("texture",n.index).then(function(o){if(!o)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(o=o.clone(),o.channel=n.texCoord),r.extensions[Gt.KHR_TEXTURE_TRANSFORM]){let a=n.extensions!==void 0?n.extensions[Gt.KHR_TEXTURE_TRANSFORM]:void 0;if(a){let l=r.associations.get(o);o=r.extensions[Gt.KHR_TEXTURE_TRANSFORM].extendTexture(o,a),r.associations.set(o,l)}}return s!==void 0&&(o.colorSpace=s),e[t]=o,o})}assignFinalMaterial(e){let t=e.geometry,n=e.material,s=t.attributes.tangent===void 0,r=t.attributes.color!==void 0,o=t.attributes.normal===void 0;if(e.isPoints){let a="PointsMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new Pi,ni.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,l.sizeAttenuation=!1,this.cache.add(a,l)),n=l}else if(e.isLine){let a="LineBasicMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new ho,ni.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,this.cache.add(a,l)),n=l}if(s||r||o){let a="ClonedMaterial:"+n.uuid+":";s&&(a+="derivative-tangents:"),r&&(a+="vertex-colors:"),o&&(a+="flat-shading:");let l=this.cache.get(a);l||(l=n.clone(),r&&(l.vertexColors=!0),o&&(l.flatShading=!0),s&&(l.normalScale&&(l.normalScale.y*=-1),l.clearcoatNormalScale&&(l.clearcoatNormalScale.y*=-1)),this.cache.add(a,l),this.associations.set(l,this.associations.get(n))),n=l}e.material=n}getMaterialType(){return gn}loadMaterial(e){let t=this,n=this.json,s=this.extensions,r=n.materials[e],o,a={},l=r.extensions||{},c=[];if(l[Gt.KHR_MATERIALS_UNLIT]){let u=s[Gt.KHR_MATERIALS_UNLIT];o=u.getMaterialType(),c.push(u.extendParams(a,r,t))}else{let u=r.pbrMetallicRoughness||{};if(a.color=new Ze(1,1,1),a.opacity=1,Array.isArray(u.baseColorFactor)){let d=u.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],ui),a.opacity=d[3]}u.baseColorTexture!==void 0&&c.push(t.assignTexture(a,"map",u.baseColorTexture,on)),a.metalness=u.metallicFactor!==void 0?u.metallicFactor:1,a.roughness=u.roughnessFactor!==void 0?u.roughnessFactor:1,u.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(a,"metalnessMap",u.metallicRoughnessTexture)),c.push(t.assignTexture(a,"roughnessMap",u.metallicRoughnessTexture))),o=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(e,a)})))}r.doubleSided===!0&&(a.side=bn);let h=r.alphaMode||Rd.OPAQUE;if(h===Rd.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,h===Rd.MASK&&(a.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&o!==$t&&(c.push(t.assignTexture(a,"normalMap",r.normalTexture)),a.normalScale=new Ae(1,1),r.normalTexture.scale!==void 0)){let u=r.normalTexture.scale;a.normalScale.set(u,u)}if(r.occlusionTexture!==void 0&&o!==$t&&(c.push(t.assignTexture(a,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&o!==$t){let u=r.emissiveFactor;a.emissive=new Ze().setRGB(u[0],u[1],u[2],ui)}return r.emissiveTexture!==void 0&&o!==$t&&c.push(t.assignTexture(a,"emissiveMap",r.emissiveTexture,on)),Promise.all(c).then(function(){let u=new o(a);return r.name&&(u.name=r.name),ds(u,r),t.associations.set(u,{materials:e}),r.extensions&&Pr(s,u,r),u})}createUniqueName(e){let t=mn.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,n=this.extensions,s=this.primitiveCache;function r(a){return n[Gt.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,t).then(function(l){return Jm(l,a,t)})}let o=[];for(let a=0,l=e.length;a<l;a++){let c=e[a],h=o1(c),u=s[h];if(u)o.push(u.promise);else{let d;c.extensions&&c.extensions[Gt.KHR_DRACO_MESH_COMPRESSION]?d=r(c):d=Jm(new Qt,c,t),c.mode===Di.TRIANGLE_STRIP?d=d.then(f=>wd(f,Ja)):c.mode===Di.TRIANGLE_FAN&&(d=d.then(f=>wd(f,Eo))),s[h]={primitive:c,promise:d},o.push(d)}}return Promise.all(o)}loadMesh(e){let t=this,n=this.json,s=this.extensions,r=n.meshes[e],o=r.primitives,a=[];for(let l=0,c=o.length;l<c;l++){let h=o[l].material===void 0?i1(this.cache):this.getDependency("material",o[l].material);a.push(h)}return a.push(t.loadGeometries(o)),Promise.all(a).then(async function(l){let c=l.slice(0,l.length-1),h=l[l.length-1],u=[];for(let f=0,g=h.length;f<g;f++){let M=h[f],m=o[f],p,y=c[f];if(m.mode===Di.TRIANGLES||m.mode===Di.TRIANGLE_STRIP||m.mode===Di.TRIANGLE_FAN||m.mode===void 0){let _=r.isSkinnedMesh===!0,S=M.hasAttribute("skinIndex")&&M.hasAttribute("skinWeight");_&&S===!1&&console.warn("THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled."),p=_&&S?new ha(M,y):new ve(M,y),p.isSkinnedMesh===!0&&p.normalizeSkinWeights()}else if(m.mode===Di.LINES)p=new da(M,y);else if(m.mode===Di.LINE_STRIP)p=new xr(M,y);else if(m.mode===Di.LINE_LOOP)p=new fa(M,y);else if(m.mode===Di.POINTS)p=new Vi(M,y);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+m.mode);Object.keys(p.geometry.morphAttributes).length>0&&r1(p,r),p.name=t.createUniqueName(r.name||"mesh_"+e),ds(p,r),m.extensions&&Pr(s,p,m),t.assignFinalMaterial(p),u.push(p)}for(let f=0,g=u.length;f<g;f++)t.associations.set(u[f],{meshes:e,primitives:f});if(u.length===1)return r.extensions&&Pr(s,u[0],r),u[0];let d=new ft;r.extensions&&Pr(s,d,r),t.associations.set(d,{meshes:e});for(let f=0,g=u.length;f<g;f++)d.add(u[f]);return d})}loadCamera(e){let t,n=this.json.cameras[e],s=n[n.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?t=new qn(uh.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):n.type==="orthographic"&&(t=new Ns(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),ds(t,n),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],n=[];for(let s=0,r=t.joints.length;s<r;s++)n.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",t.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(s){let r=s.pop(),o=s,a=[],l=[];for(let c=0,h=o.length;c<h;c++){let u=o[c];if(u){a.push(u);let d=new ct;r!==null&&d.fromArray(r.array,c*16),l.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[c])}return new ua(a,l)})}loadAnimation(e){let t=this.json,n=this,s=t.animations[e],r=s.name?s.name:"animation_"+e,o=[],a=[],l=[],c=[],h=[];for(let u=0,d=s.channels.length;u<d;u++){let f=s.channels[u],g=s.samplers[f.sampler],M=f.target,m=M.node,p=s.parameters!==void 0?s.parameters[g.input]:g.input,y=s.parameters!==void 0?s.parameters[g.output]:g.output;M.node!==void 0&&(o.push(this.getDependency("node",m)),a.push(this.getDependency("accessor",p)),l.push(this.getDependency("accessor",y)),c.push(g),h.push(M))}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l),Promise.all(c),Promise.all(h)]).then(function(u){let d=u[0],f=u[1],g=u[2],M=u[3],m=u[4],p=[];for(let _=0,S=d.length;_<S;_++){let R=d[_],T=f[_],v=g[_],b=M[_],I=m[_];if(R===void 0)continue;R.updateMatrix&&R.updateMatrix();let A=n._createAnimationTracks(R,T,v,b,I);if(A)for(let F=0;F<A.length;F++)p.push(A[F])}let y=new Pa(r,void 0,p);return ds(y,s),y})}createNodeMesh(e){let t=this.json,n=this,s=t.nodes[e];return s.mesh===void 0?null:n.getDependency("mesh",s.mesh).then(function(r){let o=n._getNodeRef(n.meshCache,s.mesh,r);return s.weights!==void 0&&o.traverse(function(a){if(a.isMesh)for(let l=0,c=s.weights.length;l<c;l++)a.morphTargetInfluences[l]=s.weights[l]}),o})}loadNode(e){let t=this.json,n=this,s=t.nodes[e],r=n._loadNodeShallow(e),o=[],a=s.children||[];for(let c=0,h=a.length;c<h;c++)o.push(n.getDependency("node",a[c]));let l=s.skin===void 0?Promise.resolve(null):n.getDependency("skin",s.skin);return Promise.all([r,Promise.all(o),l]).then(function(c){let h=c[0],u=c[1],d=c[2];d!==null&&h.traverse(function(f){f.isSkinnedMesh&&f.bind(d,l1)});for(let f=0,g=u.length;f<g;f++)h.add(u[f]);if(h.userData.pivot!==void 0&&u.length>0){let f=h.userData.pivot,g=u[0];h.pivot=new O().fromArray(f),h.position.x-=f[0],h.position.y-=f[1],h.position.z-=f[2],g.position.set(0,0,0),delete h.userData.pivot}return h})}_loadNodeShallow(e){let t=this.json,n=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let r=t.nodes[e],o=r.name?s.createUniqueName(r.name):"",a=[],l=s._invokeOne(function(c){return c.createNodeMesh&&c.createNodeMesh(e)});return l&&a.push(l),r.camera!==void 0&&a.push(s.getDependency("camera",r.camera).then(function(c){return s._getNodeRef(s.cameraCache,r.camera,c)})),s._invokeAll(function(c){return c.createNodeAttachment&&c.createNodeAttachment(e)}).forEach(function(c){a.push(c)}),this.nodeCache[e]=Promise.all(a).then(function(c){let h;if(r.isBone===!0?h=new co:c.length>1?h=new ft:c.length===1?h=c[0]:h=new cn,h!==c[0])for(let u=0,d=c.length;u<d;u++)h.add(c[u]);if(r.name&&(h.userData.name=r.name,h.name=o),ds(h,r),r.extensions&&Pr(n,h,r),r.matrix!==void 0){let u=new ct;u.fromArray(r.matrix),h.applyMatrix4(u)}else r.translation!==void 0&&h.position.fromArray(r.translation),r.rotation!==void 0&&h.quaternion.fromArray(r.rotation),r.scale!==void 0&&h.scale.fromArray(r.scale);if(!s.associations.has(h))s.associations.set(h,{});else if(r.mesh!==void 0&&s.meshCache.refs[r.mesh]>1){let u=s.associations.get(h);s.associations.set(h,{...u})}return s.associations.get(h).nodes=e,h}),this.nodeCache[e]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],s=this,r=new ft;n.name&&(r.name=s.createUniqueName(n.name)),ds(r,n),n.extensions&&Pr(t,r,n);let o=n.nodes||[],a=[];for(let l=0,c=o.length;l<c;l++)a.push(s.getDependency("node",o[l]));return Promise.all(a).then(function(l){for(let h=0,u=l.length;h<u;h++){let d=l[h];d.parent!==null?r.add(qm(d)):r.add(d)}let c=h=>{let u=new Map;for(let[d,f]of s.associations)(d instanceof ni||d instanceof Kn)&&u.set(d,f);return h.traverse(d=>{let f=s.associations.get(d);f!=null&&u.set(d,f)}),u};return s.associations=c(r),r})}_createAnimationTracks(e,t,n,s,r){let o=[],a=e.name?e.name:e.uuid,l=[];function c(f){f.morphTargetInfluences&&l.push(f.name?f.name:f.uuid)}sr[r.path]===sr.weights?(c(e),e.isGroup&&e.children.forEach(c)):l.push(a);let h;switch(sr[r.path]){case sr.weights:h=Ps;break;case sr.rotation:h=Is;break;case sr.translation:case sr.scale:h=er;break;default:switch(n.itemSize){case 1:h=Ps;break;case 2:case 3:default:h=er;break}break}let u=s.interpolation!==void 0?n1[s.interpolation]:pr,d=this._getArrayFromAccessor(n);for(let f=0,g=l.length;f<g;f++){let M=new h(l[f]+"."+sr[r.path],t.array,d,u);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(M),o.push(M)}return o}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let n=ef(t.constructor),s=new Float32Array(t.length);for(let r=0,o=t.length;r<o;r++)s[r]=t[r]*n;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(n){let s=this instanceof Is?jd:Ah;return new s(this.times,this.values,this.getValueSize()/3,n)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function c1(i,e,t){let n=e.attributes,s=new $n;if(n.POSITION!==void 0){let a=t.json.accessors[n.POSITION],l=a.min,c=a.max;if(l!==void 0&&c!==void 0){if(s.set(new O(l[0],l[1],l[2]),new O(c[0],c[1],c[2])),a.normalized){let h=ef(Lo[a.componentType]);s.min.multiplyScalar(h),s.max.multiplyScalar(h)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let r=e.targets;if(r!==void 0){let a=new O,l=new O;for(let c=0,h=r.length;c<h;c++){let u=r[c];if(u.POSITION!==void 0){let d=t.json.accessors[u.POSITION],f=d.min,g=d.max;if(f!==void 0&&g!==void 0){if(l.setX(Math.max(Math.abs(f[0]),Math.abs(g[0]))),l.setY(Math.max(Math.abs(f[1]),Math.abs(g[1]))),l.setZ(Math.max(Math.abs(f[2]),Math.abs(g[2]))),d.normalized){let M=ef(Lo[d.componentType]);l.multiplyScalar(M)}a.max(l)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(a)}i.boundingBox=s;let o=new mi;s.getCenter(o.center),o.radius=s.min.distanceTo(s.max)/2,i.boundingSphere=o}function Jm(i,e,t){let n=e.attributes,s=[];function r(o,a){return t.getDependency("accessor",o).then(function(l){i.setAttribute(a,l)})}for(let o in n){let a=Qd[o]||o.toLowerCase();a in i.attributes||s.push(r(n[o],a))}if(e.indices!==void 0&&!i.index){let o=t.getDependency("accessor",e.indices).then(function(a){i.setIndex(a)});s.push(o)}return Bt.workingColorSpace!==ui&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${Bt.workingColorSpace}" not supported.`),ds(i,e),c1(i,e,t),Promise.all(s).then(function(){return e.targets!==void 0?s1(i,e.targets,t):i})}var h1="https://api.polyhaven.com",Rh=new Map,u1=i=>(Rh.has(i)||Rh.set(i,fetch(i).then(e=>{if(!e.ok)throw new Error("HTTP "+e.status);return e.json()}).catch(e=>{throw Rh.delete(i),e})),Rh.get(i));async function Qm(i,e,t="1k"){let n=await u1(h1+"/files/"+e),s=n.gltf&&(n.gltf[t]||n.gltf["1k"]||n.gltf["2k"]||Object.values(n.gltf)[0]),r=s&&s.gltf;if(!r)throw new Error("no model file");let o=await(await fetch(r.url)).json(),a=r.include||{},l=u=>u&&a[u]&&a[u].url||u;(o.buffers||[]).forEach(u=>{u.uri&&(u.uri=l(u.uri))}),(o.images||[]).forEach(u=>{u.uri&&(u.uri=l(u.uri))});let h=(await new Promise((u,d)=>i.parse(JSON.stringify(o),"",u,d))).scene;return h.traverse(u=>{u.isMesh&&u.material&&(Array.isArray(u.material)?u.material:[u.material]).forEach(d=>{d.map&&(d.map.anisotropy=8)})}),h}var nn=(i,e)=>i+Math.random()*(e-i);function xn(i,e){let t=document.createElement("canvas");return t.width=i,t.height=e,t}function dn(i,e,t=!0){let n=new Mi(i);return t&&(n.colorSpace=on),n.anisotropy=8,e&&(n.wrapS=n.wrapT=Yn,n.repeat.set(e[0],e[1])),n}function Lr(i,e,t,n){let s=i.getImageData(0,0,e,t),r=s.data;for(let o=0;o<r.length;o+=4){let a=(Math.random()-.5)*n;r[o]+=a,r[o+1]+=a,r[o+2]+=a}i.putImageData(s,0,0)}var an=i=>new gn(i),Dr=.775,d1=-2.1,Do=6,Ni=3,Ir=4.5,No=-.25,zt={x:-2.25,y:1.62,z:-2.5,w:1.3,h:1.4};function e0(i,{mobile:e}){let t=[],n={},s=(ie,Ce,qe,tt,gt,Et,Ut,Jt=i)=>{let pt=new ve(new _t(ie,Ce,qe),tt);return pt.position.set(gt,Et,Ut),Jt.add(pt),pt},r=(ie,Ce,qe,tt,gt,Et,Ut,Jt=i,pt=24)=>{let Rn=new ve(new Ot(ie,Ce,qe,pt),tt);return Rn.position.set(gt,Et,Ut),Jt.add(Rn),Rn},o=(()=>{let ie=xn(64,64),Ce=ie.getContext("2d"),qe=Ce.createRadialGradient(32,32,2,32,32,32);return qe.addColorStop(0,"rgba(0,0,0,.65)"),qe.addColorStop(1,"rgba(0,0,0,0)"),Ce.fillStyle=qe,Ce.fillRect(0,0,64,64),dn(ie)})(),a=new $t({map:o,transparent:!0,depthWrite:!1,fog:!1}),l=(ie,Ce,qe,tt,gt=.003)=>{let Et=new ve(new Zt(qe,tt),a);Et.rotation.x=-Math.PI/2,Et.position.set(ie,gt,Ce),Et.userData.noCast=!0,i.add(Et)},c=xn(1024,1024),h=xn(1024,1024);{let ie=c.getContext("2d");ie.fillStyle="#3d3f44",ie.fillRect(0,0,1024,1024);for(let qe=0;qe<900;qe++){let tt=nn(0,1024),gt=nn(0,1024),Et=nn(20,120),Ut=ie.createRadialGradient(tt,gt,0,tt,gt,Et),Jt=nn(-1,1);Ut.addColorStop(0,Jt>0?"rgba(255,255,255,.025)":"rgba(0,0,0,.035)"),Ut.addColorStop(1,"rgba(0,0,0,0)"),ie.fillStyle=Ut,ie.fillRect(tt-Et,gt-Et,Et*2,Et*2)}Lr(ie,1024,1024,7);let Ce=h.getContext("2d");Ce.fillStyle="#bdbdbd",Ce.fillRect(0,0,1024,1024),Lr(Ce,1024,1024,70)}n.wall=an({map:dn(c,[2,1]),roughnessMap:dn(h,[2,1],!1),roughness:.92,bumpMap:dn(h,[2,1],!1),bumpScale:.25});let u=xn(1024,1024),d=xn(1024,1024);{let ie=u.getContext("2d"),Ce=d.getContext("2d"),qe=1024/8;for(let tt=0;tt<8;tt++){let gt=-nn(0,400);for(;gt<1024;){let Et=nn(300,700),Ut=[nn(88,118),nn(58,78),nn(36,50)];ie.fillStyle=`rgb(${Ut[0]|0},${Ut[1]|0},${Ut[2]|0})`,ie.fillRect(gt,tt*qe,Et,qe);for(let Jt=0;Jt<26;Jt++){ie.strokeStyle=`rgba(${nn(30,60)|0},${nn(18,35)|0},10,${nn(.08,.3)})`,ie.lineWidth=nn(.6,2.2),ie.beginPath();let pt=tt*qe+nn(0,qe);ie.moveTo(gt,pt);for(let Rn=gt;Rn<=gt+Et;Rn+=40)pt+=nn(-1.5,1.5),ie.lineTo(Rn,pt);ie.stroke()}Math.random()<.35&&(ie.fillStyle="rgba(40,22,10,.35)",ie.beginPath(),ie.ellipse(gt+nn(40,Et-40),tt*qe+nn(20,qe-20),nn(4,9),nn(2,5),0,0,7),ie.fill()),Ce.fillStyle=`rgb(${nn(90,150)|0},${nn(90,150)|0},${nn(90,150)|0})`,Ce.fillRect(gt,tt*qe,Et,qe),ie.fillStyle="rgba(10,6,3,.85)",ie.fillRect(gt,tt*qe,2,qe),Ce.fillStyle="#fff",Ce.fillRect(gt,tt*qe,2,qe),gt+=Et}ie.fillStyle="rgba(10,6,3,.85)",ie.fillRect(0,tt*qe,1024,2),Ce.fillStyle="#fff",Ce.fillRect(0,tt*qe,1024,2)}Lr(ie,1024,1024,10),Lr(Ce,1024,1024,40)}let f=dn(u,[2.2,1.6]);n.carp=an({map:f,roughnessMap:dn(d,[2.2,1.6],!1),roughness:.75,bumpMap:dn(d,[2.2,1.6],!1),bumpScale:-.6,envMapIntensity:1.2});let g=xn(512,256);{let ie=g.getContext("2d");ie.fillStyle="#5a3a24",ie.fillRect(0,0,512,256);for(let Ce=0;Ce<70;Ce++){ie.strokeStyle=`rgba(${nn(20,40)|0},${nn(10,20)|0},5,${nn(.15,.45)})`,ie.lineWidth=nn(1,3),ie.beginPath();let qe=nn(0,256);ie.moveTo(0,qe);for(let tt=0;tt<=512;tt+=32)qe+=nn(-2,2),ie.lineTo(tt,qe);ie.stroke()}Lr(ie,512,256,12)}let M=dn(g);n.wood=an({map:M,bumpMap:M,bumpScale:.6,roughness:.5}),n.beige=new tn({color:14274486,roughness:.5,clearcoat:.25,clearcoatRoughness:.5}),n.beigeDark=an({color:12168853,roughness:.6}),n.black=an({color:1447446,roughness:.45}),n.metal=an({color:10133672,metalness:.9,roughness:.3});let m=new ve(new Zt(Do,Ir),n.carp);m.rotation.x=-Math.PI/2,m.position.set(0,0,No),i.add(m);let p=new ve(new Zt(Do,Ir),an({color:14210252,roughness:.95}));p.rotation.x=Math.PI/2,p.position.set(0,Ni,No),i.add(p);let y=new ve(new Zt(Ir,Ni),n.wall);y.rotation.y=-Math.PI/2,y.position.set(3,Ni/2,No),i.add(y);let _=new ve(new Zt(Do,Ni),n.wall);_.rotation.y=Math.PI,_.position.set(0,Ni/2,2),i.add(_),[m,p,y,_].forEach(ie=>{ie.receiveShadow=!0,ie.userData.noCast=!0});let S=an({color:15131352,roughness:.5}),R=-2.5,T=zt.x-zt.w/2,v=zt.x+zt.w/2,b=zt.y-zt.h/2,I=zt.y+zt.h/2;[[Do,b,0,b/2],[Do,Ni-I,0,(Ni+I)/2],[T+3,zt.h,(T-3)/2,zt.y],[3-v,zt.h,(3+v)/2,zt.y]].forEach(([ie,Ce,qe,tt])=>{let gt=s(ie,Ce,.1,n.wall,qe,tt,R-.05);gt.castShadow=gt.receiveShadow=!0}),[[zt.w+.1,.06,.12,zt.x,b,R],[zt.w+.1,.06,.12,zt.x,I,R],[.06,zt.h,.12,T,zt.y,R],[.06,zt.h,.12,v,zt.y,R],[zt.w,.035,.05,zt.x,zt.y-zt.h*.18,R+.02]].forEach(ie=>s(...ie.slice(0,3),S,...ie.slice(3))),s(zt.w+.2,.03,.2,S,zt.x,b-.02,R+.1);let A=an({color:13617336,roughness:.6});s(Do,.1,.02,A,0,.05,-2.49).userData.noCast=!0,s(.02,.1,Ir,A,2.99,.05,No).userData.noCast=!0;let F=an({color:14999764,roughness:.55,side:bn}),L=new ft;L.position.set(zt.x,I-.02,R+.06),i.add(L);for(let ie=0;ie<18;ie++){let Ce=s(zt.w-.05,.005,.045,F,0,-.04-ie*.074,0,L);Ce.rotation.x=.9,Ce.userData.action="blinds"}s(zt.w,.04,.06,S,zt.x,I-.01,R+.06).userData.action="blinds";let G=new ve(new Zt(zt.w,zt.h),new tn({color:16777215,roughness:.02,metalness:0,transparent:!0,opacity:.035,envMapIntensity:.12,depthWrite:!1}));G.position.set(zt.x,zt.y,R+.005),G.userData={noCast:!0,action:"window"},i.add(G),t.push(G),t.push(L);let U={w:Ir,h:Ni,cw:e?1536:2048,ch:e?1024:1365},X=xn(U.cw,U.ch),J=xn(U.cw/2,U.ch/2);f1(X,J);let $=dn(X),xe=new ve(new Zt(Ir,Ni),an({map:$,roughness:.92,bumpMap:dn(J,null,!1),bumpScale:2.2}));xe.rotation.y=Math.PI/2,xe.position.set(-3,Ni/2,No),xe.receiveShadow=!0,xe.userData.noCast=!0,i.add(xe);let se=xn(U.cw,U.ch),ye=dn(se),fe=new ve(new Zt(Ir,Ni),new tn({map:ye,emissiveMap:ye,emissive:16777215,emissiveIntensity:.2,transparent:!0,roughness:.38,clearcoat:.6,clearcoatRoughness:.25,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2}));fe.rotation.y=Math.PI/2,fe.position.set(-2.995,Ni/2,No),fe.receiveShadow=!0,fe.userData={noCast:!0,action:"wall"},i.add(fe);let _e=Dr,Be=d1;s(1.9,.035,.8,n.wood,0,_e-.0175,Be),[[-.9,-.36],[.9,-.36],[-.9,.36],[.9,.36]].forEach(([ie,Ce])=>s(.05,_e-.035,.05,n.wood,ie,(_e-.035)/2,Be+Ce)),s(.45,.5,.72,n.wood,-.67,.5,Be),s(.4,.2,.01,n.wood,-.67,.38,Be+.365),s(.12,.015,.02,n.metal,-.67,.42,Be+.375);let de=new ft;de.position.set(-.67,.62,Be+.365),i.add(de),s(.4,.2,.01,n.wood,0,0,0,de),s(.12,.015,.02,n.metal,0,.04,.01,de);let we=an({color:2759698,roughness:.9});s(.38,.008,.62,we,0,-.085,-.31,de),s(.008,.15,.62,we,-.186,-.015,-.31,de),s(.008,.15,.62,we,.186,-.015,-.31,de),s(.38,.15,.008,we,0,-.015,-.62,de),de.traverse(ie=>ie.userData.action="drawer"),t.push(de),l(0,Be,2.4,1.3);let Le=new ft;Le.position.set(0,_e,-2.18),i.add(Le),r(.13,.15,.02,n.beige,0,.01,0,Le,32),s(.1,.05,.1,n.beige,0,.04,0,Le),s(.47,.41,.09,n.beige,0,.27,.175,Le);let Ge=new _t(.43,.37,.34);{let ie=Ge.attributes.position;for(let Ce=0;Ce<ie.count;Ce++)ie.getZ(Ce)<0&&(ie.setX(Ce,ie.getX(Ce)*.62),ie.setY(Ce,ie.getY(Ce)*.64+.02));Ge.computeVertexNormals()}let Pe=new ve(Ge,n.beige);Pe.position.set(0,.26,-.04),Le.add(Pe);for(let ie=0;ie<8;ie++)s(.2,.006,.004,n.beigeDark,0,.37,-.05-ie*.018,Le).rotation.x=-.2;let Ue=an({color:4867645,roughness:.7});s(.39,.02,.01,Ue,0,.418,.222,Le),s(.39,.02,.01,Ue,0,.122,.222,Le),s(.02,.3,.01,Ue,-.185,.27,.222,Le),s(.02,.3,.01,Ue,.185,.27,.222,Le);let lt=.35,We=.265,ot=new Zt(lt,We,24,18);{let ie=ot.attributes.position;for(let Ce=0;Ce<ie.count;Ce++){let qe=ie.getX(Ce)/(lt/2),tt=ie.getY(Ce)/(We/2);ie.setZ(Ce,.012*(1-qe*qe*.6)*(1-tt*tt*.6))}ot.computeVertexNormals()}let ue=xn(640,480),Y=dn(ue),Z=new ve(ot,new $t({map:Y}));Z.position.set(0,.27,.214),Le.add(Z);let x=new ve(ot,new tn({color:1053720,roughness:.04,envMapIntensity:1.6,transparent:!0,opacity:.2,clearcoat:1}));x.position.set(0,.27,.216),x.userData.noCast=!0,Le.add(x);let Me=xn(256,48);{let ie=Me.getContext("2d");ie.fillStyle="#d9cfb6",ie.fillRect(0,0,256,48),ie.fillStyle="#6b6455",ie.font='bold 30px "Arial Black",Arial',ie.fillText("n0ise",8,36),ie.font="14px Arial",ie.fillText('SyncView 17"',140,32)}let Ee=new ve(new Zt(.12,.0225),an({map:dn(Me),roughness:.6}));Ee.position.set(-.1,.095,.2205),Le.add(Ee),s(.025,.018,.01,n.beigeDark,.17,.095,.222,Le);let Je=new $t({color:3348992}),ze=new ve(new Mn(.0045,10,10),Je);ze.position.set(.135,.095,.222),Le.add(ze);let $e=xn(64,64);{let ie=$e.getContext("2d");ie.fillStyle="#ffe96b",ie.fillRect(0,0,64,64),ie.fillStyle="#334",ie.font="bold 14px Comic Sans MS, cursive",ie.fillText("brb",14,28),ie.fillText("\u263A",24,50)}let mt=new ve(new Zt(.055,.055),an({map:dn($e),roughness:.9,side:bn}));mt.position.set(.215,.39,.2215),mt.rotation.z=-.15,Le.add(mt),Le.traverse(ie=>ie.userData.action="monitor"),t.push(Le);let et=new O;Le.updateMatrixWorld(!0),Z.getWorldPosition(et),et.z+=.012;let W=new Sn(10471679,0,2.6,2);W.position.copy(et).add(new O(0,0,.25)),i.add(W);let St=new ft;St.position.set(0,_e,-1.84),i.add(St),s(.42,.02,.15,n.beige,0,.01,0,St).rotation.x=.06;let st=new Ci(new _t(.021,.01,.021),an({color:15261900,roughness:.6}),90);{let ie=new ct,Ce=0;for(let qe=0;qe<5;qe++)for(let tt=0;tt<18;tt++)ie.makeTranslation(-.19+tt*.0225,.025-qe*.0013,-.045+qe*.024),st.setMatrixAt(Ce++,ie)}St.add(st),St.traverse(ie=>ie.userData.action="keyboard"),t.push(St),s(.26,.003,.21,an({color:1710666,roughness:1}),.36,_e+.0015,-1.86);let dt=new ve(new Mn(.03,16,12),n.beige);dt.scale.set(1,.55,1.6),dt.position.set(.36,_e+.012,-1.86),i.add(dt),s(.2,.46,.46,n.beige,.62,.23,-2.15),l(.62,-2.15,.6,.7),[.38,.33].forEach(ie=>s(.16,.035,.01,n.beigeDark,.62,ie,-1.917)),s(.1,.008,.01,n.black,.62,.27,-1.917);let Ie=new ve(new Mn(.005,8,8),new $t({color:3407718}));Ie.position.set(.68,.12,-1.917),i.add(Ie),[-.36,.36].forEach(ie=>{s(.1,.17,.11,n.beige,ie,_e+.085,-2.1);let Ce=r(.03,.03,.01,n.black,ie,_e+.1,-2.044);Ce.rotation.x=Math.PI/2;let qe=r(.014,.014,.01,n.black,ie,_e+.035,-2.044,i,16);qe.rotation.x=Math.PI/2}),i.add(new ve(new Mr(new Qs([new O(0,_e+.12,-2.36),new O(.1,_e+.02,-2.46),new O(.4,_e-.02,-2.48),new O(.55,.4,-2.45),new O(.62,.2,-2.38)]),40,.006,6),n.black));let Rt=new tn({color:9048096,metalness:.5,roughness:.3,clearcoat:.6}),Xe=new ft;Xe.position.set(-.72,_e,-2.22),i.add(Xe),r(.07,.08,.02,Rt,0,.01,0,Xe),r(.008,.008,.32,n.metal,0,.17,.03,Xe,8).rotation.x=.2;let at=r(.008,.008,.26,n.metal,.06,.38,.12,Xe,8);at.rotation.z=-1,at.rotation.x=.3;let B=new ve(new As(.08,.13,24,1,!0),new gn({color:9048096,metalness:.6,roughness:.35,side:bn}));B.position.set(.17,.42,.18),B.rotation.set(.35,0,.7),Xe.add(B),B.userData.noCast=!0;let w=new $t({color:16769704});w.color.multiplyScalar(3);let ae=new ve(new Mn(.025,12,12),w);ae.position.set(.16,.4,.18),Xe.add(ae),ae.userData.noCast=!0;let Te=new Ds(16756838,9,4.5,.75,.55,2);Te.position.set(-.56,_e+.39,-2.04),Te.target.position.set(-.2,_e,-1.85),i.add(Te,Te.target),Te.castShadow=!0,Te.shadow.mapSize.set(e?512:1024,e?512:1024),Te.shadow.bias=-5e-4,Te.shadow.normalBias=.02,Te.shadow.camera.near=.05,Te.shadow.radius=4;let Se=new Sn(16751189,.6,3,2);Se.position.set(-.55,_e+.5,-2),i.add(Se),Xe.traverse(ie=>ie.userData.action="lamp"),t.push(Xe);let De=new ft;De.position.set(.76,_e,-2.3),i.add(De);let q=an({color:12172484,metalness:1,roughness:.2});r(.035,.06,.09,q,0,.045,0,De),r(.02,.034,.05,q,0,.3,0,De);let V=new ve(new Ot(.034,.05,.2,24,1,!0),new $t({color:6950746,transparent:!0,opacity:.55,side:bn}));V.position.y=.19,V.userData.noCast=!0,De.add(V);let H=new $t({color:new Ze(16734762).multiplyScalar(1.8)}),ee=[0,1,2,3].map(ie=>{let Ce=new ve(new Mn(.016+ie*.003,14,12),H);return De.add(Ce),Ce.userData={ph:ie*1.7,sp:.25+ie*.07,noCast:!0},Ce}),N=new Sn(16726650,.9,2.2,2);N.position.set(.76,_e+.2,-2.15),i.add(N);let ne=new ft;ne.position.set(.56,_e,-1.86),i.add(ne);{let ie=new tn({color:1381653,roughness:.25,clearcoat:.8});r(.035,.032,.09,ie,0,.045,0,ne);let Ce=new ve(new Rs(.025,.007,8,16,Math.PI),ie);Ce.position.set(.035,.05,0),Ce.rotation.z=-Math.PI/2,ne.add(Ce);let qe=r(.031,.031,.002,new tn({color:1707269,roughness:.05,clearcoat:1}),0,.075,0,ne);qe.userData.noCast=!0}for(let ie=0;ie<9;ie++)r(.06,.06,.0025,an({color:ie%3?13620960:15263999,metalness:.8,roughness:.15}),-.42,_e+.002+ie*.0028,-2.28,i,32);r(.006,.006,.1,n.black,-.42,_e+.05,-2.28,i,8),[0,1,2].forEach(ie=>{let Ce=s(.14,.012,.125,an({color:[1928090,11545178,14211288][ie],roughness:.5}),-.28,_e+.006+ie*.012,-1.9);Ce.rotation.y=.2+ie*.15}),s(.3,.08,.18,an({color:1381658,roughness:.4}),-.15,.04,-2.25),s(.28,.03,.2,an({color:1118481,roughness:.5}),-.15,.095,-2.25);let j=new ft;j.position.set(.25,0,-1.2),j.rotation.y=-.35,i.add(j);let E=an({color:1776934,roughness:.95});r(.24,.24,.07,E,0,.48,0,j,28),r(.025,.025,.38,n.metal,0,.25,0,j,10);for(let ie=0;ie<5;ie++){let Ce=s(.3,.025,.04,n.black,0,.05,0,j);Ce.rotation.y=ie*Math.PI*2/5,Ce.translateX(.15)}let D=s(.42,.5,.06,E,0,.85,.22,j);D.rotation.x=-.12,s(.04,.3,.03,n.metal,0,.6,.24,j),l(.25,-1.2,.8,.8),j.traverse(ie=>{ie.userData.action="chair"}),t.push(j),s(.24,.025,1.3,n.wood,2.87,1.3,-1.2),s(.24,.025,1.3,n.wood,2.87,1.72,-1.2);{let ie=new Ci(new _t(.12,.125,.011),an({roughness:.4}),56),Ce=new ct,qe=new Ze;for(let tt=0;tt<56;tt++){let gt=tt<30?0:1,Et=gt?tt-30:tt;Ce.makeTranslation(2.88,(gt?1.733:1.313)+.0625,-1.8+Et*.0125+(gt?.15:0)),ie.setMatrixAt(tt,Ce),qe.setHSL(Math.random(),.6,nn(.25,.6)),ie.setColorAt(tt,qe)}i.add(ie)}let z=xn(512,512);{let ie=z.getContext("2d");ie.fillStyle="#cfc6b4",ie.fillRect(0,0,512,512),["#2c2a28","#8a6a4a","#2c2a28"].forEach((Ce,qe)=>{ie.strokeStyle=Ce,ie.lineWidth=[10,4,10][qe],ie.beginPath(),ie.arc(256,256,226-qe*14,0,7),ie.stroke()});for(let Ce=0;Ce<6;Ce++)ie.strokeStyle=Ce%2?"#8a6a4a":"#2c2a28",ie.lineWidth=6,ie.beginPath(),ie.arc(256,256,120-Ce*16,0,7),ie.stroke();for(let Ce=0;Ce<512;Ce+=3)ie.fillStyle=`rgba(0,0,0,${.04+Math.random()*.05})`,ie.fillRect(0,Ce,512,1);Lr(ie,512,512,26)}let ce=dn(z),he=new ve(new is(1.1,64),an({map:ce,bumpMap:ce,bumpScale:1,roughness:1}));he.rotation.x=-Math.PI/2,he.position.set(.3,.004,-.8),he.receiveShadow=!0,he.userData.noCast=!0,i.add(he);let Re=[{w:.6,h:.85,pos:[-1.32,1.9,-2.485],ry:0,rz:.03},{w:.62,h:.88,pos:[1.36,1.86,-2.485],ry:0,rz:-.025},{w:.7,h:1,pos:[2.985,1.72,.15],ry:-Math.PI/2,rz:.015},{w:.44,h:.3,pos:[.05,2.3,-2.485],ry:0,rz:-.04}].map((ie,Ce)=>{let tt=Math.round(512*ie.h/ie.w),gt=xn(512,tt);nf(Ce,gt.getContext("2d"),512,tt);let Et=dn(gt),Ut=new ve(new Zt(ie.w,ie.h),an({map:Et,roughness:.75}));Ut.position.set(...ie.pos),Ut.rotation.set(0,ie.ry,ie.rz),Ut.receiveShadow=!0,Ut.userData={action:"poster",idx:Ce,noCast:!0},i.add(Ut);let Jt=an({color:16117968,transparent:!0,opacity:.7,roughness:.8});return[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([pt,Rn])=>{let Nn=new ve(new Zt(.07,.025),Jt);Nn.position.set(pt*ie.w/2*.92,Rn*ie.h/2*.95,.002),Nn.rotation.z=pt*Rn*.6,Nn.userData={action:"poster",idx:Ce,noCast:!0},Ut.add(Nn)}),t.push(Ut),{mesh:Ut,canvas:gt,tex:Et,i:Ce}}),be=new ft;be.position.set(2.15,0,.1),i.add(be),s(1.45,.05,1.12,n.wood,0,.62,0,be),[[-.66,-.5],[.66,-.5],[-.66,.5],[.66,.5]].forEach(([ie,Ce])=>s(.06,.6,.06,n.wood,ie,.3,Ce,be)),l(2.15,.1,1.9,1.6);let ge=s(.4,.18,.12,an({color:2763312,roughness:.4,metalness:.4}),2.8,1.31+.09,-.9);ge.rotation.y=-.6,i.traverse(ie=>{ie.isMesh&&(ie.userData.noCast||(ie.castShadow=!0),ie.receiveShadow=!0)});let Ve=[["boombox",.2,2.8,1.3125,-.9,-.6],["potted_plant_01",.8,-1.75,0,-2.3,0],["metal_trash_can",.45,1.1,0,-2.2,0],["wicker_basket_01",.3,-1.28,0,-1.98,.3,.5],["alarm_clock_01",.09,.3,_e,-2.3,.3],["decorative_book_set_01",.22,2.85,1.7375,-.5,-.4],["vintage_radio_transceiver",.22,2.84,1.7375,-1.55,-1.2],["throw_pillows_01",.2,-1,0,-.5,.5],["spray_paint_bottles",.3,-2.6,0,-1.2,.8],["wooden_stool_01",.45,-2.6,0,-.1,.2]],nt=new Th,vt={loaded:0,total:Ve.length,failed:0},qt=(ie,Ce,qe,tt,gt)=>{let Et=new ft;if(ie==="potted_plant_01"){Et.add(new ve(new Ot(Ce*.2,Ce*.15,Ce*.3,16),an({color:9063215})));let Ut=new ve(new _r(Ce*.3,1),an({color:3103284,roughness:.9}));Ut.position.y=Ce*.55,Et.add(Ut),Et.position.set(qe,tt+Ce*.15,gt)}else Et.add(new ve(new _t(Ce*.8,Ce,Ce*.8),an({color:5591103,roughness:.8}))),Et.position.set(qe,tt+Ce/2,gt);Et.traverse(Ut=>{Ut.isMesh&&(Ut.castShadow=Ut.receiveShadow=!0)}),i.add(Et)};return vt.start=async ie=>{let Ce=async([tt,gt,Et,Ut,Jt,pt,Rn])=>{try{let Nn=await Promise.race([Qm(nt,tt,"1k"),new Promise((Ne,He)=>setTimeout(()=>He(new Error("timeout")),25e3))]),k=new $n().setFromObject(Nn),oe=Math.min(gt/Math.max(.001,k.max.y-k.min.y),Rn?Rn/Math.max(.001,k.max.x-k.min.x,k.max.z-k.min.z):1e9);Nn.scale.setScalar(oe),k.setFromObject(Nn),Nn.position.set(-(k.min.x+k.max.x)/2,-k.min.y,-(k.min.z+k.max.z)/2);let me=new ft;me.position.set(Et,Ut,Jt),me.rotation.y=pt,me.add(Nn),i.add(me),Nn.traverse(Ne=>{Ne.isMesh&&(Ne.castShadow=Ne.receiveShadow=!0)}),tt==="boombox"&&(ge.visible=!1)}catch{vt.failed++,["potted_plant_01","metal_trash_can","wicker_basket_01"].includes(tt)&&qt(tt,gt,Et,Ut,Jt)}vt.loaded++,ie&&ie(vt.loaded,vt.total,tt)},qe=[...Ve];await Promise.all([0,1].map(async()=>{for(;qe.length;)await Ce(qe.shift())}))},{interactive:t,drawer:de,kb:St,mug:ne,mat:n,box:s,cyl:r,ao:l,posters:Re,mon:Le,screen:Z,scrC:ue,scrTex:Y,screenWorld:et,glow:W,ledMat:Je,lamp:Xe,spot:Te,warm:Se,bulbMat:w,blobs:ee,lavaL:N,table:be,paintCv:se,paintTex:ye,paint:fe,wallTex:$,WALL:U,props:vt,blinds:L,SW:lt,SH:We}}function nf(i,e,t,n){if(e.save(),i===0){e.fillStyle="#050505",e.fillRect(0,0,t,n);for(let r=0;r<n;r+=14)for(let o=0;o<t;o+=14){let a=Math.hypot(o-t*.6,r-n*.42)/(t*.75),l=Math.max(0,6*(1-a));e.fillStyle="#e8e8e8",e.beginPath(),e.arc(o,r,l,0,7),e.fill()}e.font=`900 ${t*.3}px "Arial Black",Arial`,e.fillStyle="#ff1f4b",e.fillText("n0ise",t*.05+6,n*.62+6),e.fillStyle="#fff",e.fillText("n0ise",t*.05,n*.62),e.font=`bold ${t*.035}px monospace`,e.fillStyle="#ff1f4b",e.fillText("SIGNAL / STATIC \u2014 VOL.01",t*.06,n*.08),e.fillStyle="#fff",e.fillText("LIVE FROM THE NOISE FLOOR",t*.06,n*.92);for(let r=t*.62;r<t*.94;r+=nn(3,9))e.fillRect(r,n*.88,nn(1,4),n*.06)}else if(i===1){e.fillStyle="#c6ff00",e.fillRect(0,0,t,n),e.strokeStyle="rgba(0,0,0,.18)";for(let r=0;r<t;r+=t/12)e.beginPath(),e.moveTo(r,0),e.lineTo(r,n),e.stroke();for(let r=0;r<n;r+=t/12)e.beginPath(),e.moveTo(0,r),e.lineTo(t,r),e.stroke();e.fillStyle="#000",e.font=`900 ${t*.2}px "Arial Black",Arial`,["NOISE","IS THE","SIGNAL"].forEach((r,o)=>e.fillText(r,t*.05,n*(.28+o*.2))),e.beginPath(),e.arc(t*.78,n*.84,t*.13,0,7),e.lineWidth=5,e.stroke(),e.font=`bold ${t*.045}px monospace`,e.fillText("AWAKEN",t*.68,n*.85),e.font=`bold ${t*.03}px monospace`,e.fillText("n0ise.net",t*.06,n*.95)}else if(i===2){let r=e.createLinearGradient(0,0,0,n);r.addColorStop(0,"#08104a"),r.addColorStop(1,"#00a3c8"),e.fillStyle=r,e.fillRect(0,0,t,n);let o=e.createRadialGradient(t*.4,n*.36,t*.04,t*.5,n*.42,t*.36);o.addColorStop(0,"#fff"),o.addColorStop(.35,"#c9d6ff"),o.addColorStop(.7,"#5a3cff"),o.addColorStop(1,"#120a40"),e.fillStyle=o,e.beginPath(),e.arc(t*.5,n*.42,t*.36,0,7),e.fill(),e.fillStyle="#fff";for(let a=0;a<7;a++){let l=nn(.08,.92)*t,c=nn(.06,.75)*n,h=nn(6,16);e.beginPath(),e.moveTo(l,c-h),e.lineTo(l+h*.25,c),e.lineTo(l,c+h),e.lineTo(l-h*.25,c),e.fill(),e.beginPath(),e.moveTo(l-h,c),e.lineTo(l,c+h*.25),e.lineTo(l+h,c),e.lineTo(l,c-h*.25),e.fill()}e.font=`900 ${t*.12}px "Arial Black",Arial`,e.fillStyle="#ff7a00",e.fillText("ANTI",t*.07,n*.86),e.fillStyle="#fff",e.fillText("CALVIN",t*.07,n*.96)}else e.fillStyle="#f4f1ea",e.fillRect(0,0,t,n),e.fillStyle="#e0102a",e.beginPath(),e.arc(t*.14,n*.5,n*.16,0,7),e.fill(),e.fillStyle="#111",e.font=`900 ${n*.42}px "Arial Black",Arial`,e.fillText("n0ise",t*.27,n*.66),e.font=`bold ${n*.1}px monospace`,e.fillText("\u25CF REC  00:00:00",t*.27,n*.88);e.restore();let s=e.createRadialGradient(t/2,n/2,t*.3,t/2,n/2,t*.9);s.addColorStop(0,"rgba(0,0,0,0)"),s.addColorStop(1,"rgba(40,30,10,.35)"),e.fillStyle=s,e.fillRect(0,0,t,n),e.fillStyle="rgba(255,255,255,.08)",e.fillRect(0,n*.5,t,2),Lr(e,t,n,18)}function f1(i,e){let t=i.getContext("2d"),n=i.width,s=i.height,r=e.getContext("2d"),o=e.width/n,a=11,l=()=>(a=a*16807%2147483647)/2147483647;t.fillStyle="#8a8478",t.fillRect(0,0,n,s),r.fillStyle="#000",r.fillRect(0,0,e.width,e.height);let c=s/3/(.075/.0105*1)/1,h=s/(3/.075),u=h*215/65,d=h*.16;for(let p=0,y=0;y<s;p++,y+=h){let _=p%2?u/2:0;for(let S=-_;S<n;S+=u){let R=.85+l()*.3,T=[176*R,170*R,158*R];t.fillStyle=`rgb(${T[0]|0},${T[1]|0},${T[2]|0})`,t.fillRect(S+d/2,y+d/2,u-d,h-d);for(let v=0;v<14;v++)t.fillStyle=`rgba(${l()<.5?255:60},${l()<.5?250:55},${l()<.5?240:50},${l()*.08})`,t.fillRect(S+d/2+l()*(u-d-6),y+d/2+l()*(h-d-4),2+l()*8,1+l()*4);r.fillStyle=`rgb(${200+l()*55|0},${200+l()*55|0},${200+l()*55|0})`,r.fillRect((S+d/2)*o,(y+d/2)*o,(u-d)*o,(h-d)*o),l()<.08&&(r.fillStyle="#777",r.fillRect((S+d+l()*u*.6)*o,(y+d+l()*h*.4)*o,6*o*3,3*o*3))}}let f=t.createLinearGradient(0,s,0,s*.75);f.addColorStop(0,"rgba(40,34,28,.45)"),f.addColorStop(1,"rgba(40,34,28,0)"),t.fillStyle=f,t.fillRect(0,s*.75,n,s*.25);for(let p=0;p<10;p++){let y=l()*n,_=20+l()*60;f=t.createLinearGradient(0,0,0,s*(.15+l()*.3)),f.addColorStop(0,"rgba(70,60,45,.22)"),f.addColorStop(1,"rgba(70,60,45,0)"),t.fillStyle=f,t.fillRect(y,0,_,s*.45)}let g=["#e0102a","#c6ff00","#f4f1ea","#ffd400","#111111","#2f5fd0","#ff7a00","#f4f1ea"];for(let p=0;p<22;p++){let y=n*(.07+l()*.07),_=y*(1.25+l()*.4),S=n*(.66+l()*.3)-y/2,R=s*(.08+l()*.62),T=g[l()*g.length|0],v=g[l()*g.length|0];v===T&&(v="#111111"),t.save(),t.translate(S+y/2,R+_/2),t.rotate((l()-.5)*.08),t.fillStyle=T,t.fillRect(-y/2,-_/2,y,_),t.fillStyle=v;let b=l()*4|0;if(b===0)t.beginPath(),t.arc(0,-_*.1,y*.3,0,7),t.fill();else if(b===1)for(let I=0;I<6;I++)t.fillRect(-y/2+y*.08,-_/2+_*(.1+I*.1),y*(.3+l()*.55),_*.05);else if(b===2)t.beginPath(),t.moveTo(-y/2,_/2),t.lineTo(0,-_*.4),t.lineTo(y/2,_/2),t.fill();else for(let I=0;I<y;I+=y/8)t.fillRect(-y/2+I,-_/2,y/16,_);t.fillStyle=T==="#111111"?"#fff":"#000",t.font=`900 ${y*.16}px "Arial Black",Arial`,t.fillText(["NOISE","LIVE","STATIC","VOL."+(l()*9|0),"SIGNAL","n0ise","DEGAUSS","15.7K"][l()*8|0],-y*.44,_*.42),t.globalCompositeOperation="multiply",t.globalAlpha=.25,t.drawImage(i,S,R,y,_,-y/2,-_/2,y,_),t.globalAlpha=1,t.globalCompositeOperation="source-over",l()<.5&&(t.fillStyle="#8a8478",t.beginPath(),t.moveTo(y/2,-_/2),t.lineTo(y/2-y*l()*.3,-_/2),t.lineTo(y/2,-_/2+_*l()*.2),t.fill()),t.restore()}let M=t.getImageData(0,0,n,s),m=M.data;for(let p=0;p<m.length;p+=4){let y=(l()-.5)*14;m[p]+=y,m[p+1]+=y,m[p+2]+=y}t.putImageData(M,0,0)}var t0="n0ise-room-secrets",sf={tape:"The tape in the drawer",polaroid:"Under the keyboard",uv:"Writing in the dark",lava:"Lava lamp, three times",coffee:"Finish the coffee",ghost:"Caught N0BODY three times",zine:"Read the zine to the end",bside:"The B-side",letters:"N 0 I S E",tabletop:"Floor to tabletop",bowl:"Round the bowl"};function n0({scene:i,camera:e,dom:t,W:n,sfx:s,toast:r,onUse:o}){let a=k=>new gn(k),l=new Map,c=n.interactive,h=(k,oe)=>(k.traverse(me=>{me.userData.action="item",me.userData.item=k}),l.set(k,oe),c.push(k),k),u={};try{u=JSON.parse(localStorage.getItem(t0)||"{}")}catch{}let d=k=>{if(!u[k]){u[k]=1;try{localStorage.setItem(t0,JSON.stringify(u))}catch{}s.secret&&s.secret(),r(`Secret found \xB7 ${sf[k]} \xB7 ${Object.keys(u).length}/${Object.keys(sf).length}`)}},f=Dr,g=(k,oe)=>{let me=xn(256,128),Ne=me.getContext("2d");return Ne.fillStyle="#16161a",Ne.fillRect(0,0,256,128),Ne.fillStyle=k,Ne.fillRect(0,30,256,68),Ne.fillStyle="#111",Ne.font='900 34px "Arial Black",Arial',Ne.fillText(oe,14,78),Ne.fillStyle="#fff",Ne.font="bold 12px monospace",Ne.fillText("n0ise \xB7 400ml \xB7 matt",14,116),dn(me)},M=(k,oe)=>{let me=new ft,Ne=new ve(new Ot(.033,.033,.19,28,1,!0),new tn({map:g(k,oe),metalness:.55,roughness:.35,clearcoat:.7}));Ne.position.y=.095,me.add(Ne);let He=new ve(new is(.033,24),a({color:2184,metalness:1,roughness:.3}));He.rotation.x=Math.PI/2,He.position.y=.001,me.add(He);let xt=new ve(new Mn(.033,24,10,0,Math.PI*2,0,Math.PI/2),a({color:12896464,metalness:1,roughness:.2}));xt.position.y=.19,xt.scale.y=.6,me.add(xt);let Yt=new ve(new Ot(.029,.031,.05,24),new tn({color:k,roughness:.3,clearcoat:.5}));return Yt.position.y=.225,me.add(Yt),me.traverse(vn=>{vn.isMesh&&(vn.castShadow=vn.receiveShadow=!0)}),i.add(me),me};[["#e8152f","RED",-2.72,-.9,0],["#ffd400","YELLOW",-2.62,-.98,.6],["#19c3ff","CYAN",-2.78,-1.05,1.4],["#111111","BLACK",-2.55,-.82,2]].forEach(([k,oe,me,Ne,He],xt)=>{let Yt=M(k,oe);Yt.position.set(me,0,Ne),Yt.rotation.y=He,xt===3&&(Yt.rotation.z=Math.PI/2,Yt.position.y=.033),h(Yt,{name:`${oe.toLowerCase()} can`,desc:"Shake it. Load it. Hit the wall.",use:{label:"Load this colour",fn:()=>{o("spray",k)}}})});let m=new ft;{let k=xn(512,128),oe=k.getContext("2d");oe.fillStyle="#e8e2d4",oe.fillRect(0,0,512,128),oe.fillStyle="#e0102a",oe.font='900 80px "Arial Black",Arial',oe.fillText("n0ise",80,96),oe.fillStyle="#111";for(let te=0;te<8;te++)oe.fillRect(20+te*60,6,30,4);let me=xn(256,64);{let te=me.getContext("2d");te.fillStyle="#141414",te.fillRect(0,0,256,64);for(let Fe=0;Fe<3e3;Fe++)te.fillStyle=`rgba(255,255,255,${Math.random()*.1})`,te.fillRect(Math.random()*256,Math.random()*64,1,1)}let Ne=new Xi,He=.4,xt=.1;Ne.moveTo(-He+xt,-xt),Ne.lineTo(He-xt,-xt),Ne.absarc(He-xt,0,xt,-Math.PI/2,Math.PI/2),Ne.lineTo(-He+xt,xt),Ne.absarc(-He+xt,0,xt,Math.PI/2,Math.PI*1.5);let Yt=new yr(Ne,{depth:.012,bevelEnabled:!0,bevelSize:.003,bevelThickness:.003,bevelSegments:2});Yt.center();let vn=Yt.attributes.uv,C=Yt.attributes.position;for(let te=0;te<vn.count;te++)vn.setXY(te,(C.getX(te)+He)/(2*He),(C.getY(te)+xt)/(2*xt));let K=new ve(Yt,[a({map:dn(me),roughness:1}),a({map:dn(k),roughness:.6})]);m.add(K);let pe=a({color:12106948,metalness:.9,roughness:.35}),le=a({color:15788760,roughness:.5});[-.27,.27].forEach(te=>{let Fe=new ve(new _t(.04,.16,.03),pe);Fe.position.set(te,0,-.028),m.add(Fe),[-.075,.075].forEach(je=>{let ke=new ve(new Ot(.027,.027,.032,18),le);ke.position.set(te,je,-.05),m.add(ke)})}),m.traverse(te=>{te.isMesh&&(te.castShadow=te.receiveShadow=!0)}),m.position.set(1.72,.42,-2.4),m.rotation.set(-.12,0,Math.PI/2-.05),m.rotateY(Math.PI),i.add(m)}h(m,{name:"skateboard",desc:'8.0" deck, grip worn on the tail. Ride it in the park on the table.',use:{label:"Skate the park",fn:()=>o("skate")}});let p=new ft;{let k=xn(256,160),oe=k.getContext("2d");oe.fillStyle="#1a1a1a",oe.fillRect(0,0,256,160),oe.fillStyle="#f2efe6",oe.fillRect(16,14,224,72),oe.fillStyle="#e0102a",oe.fillRect(16,14,224,14),oe.fillStyle="#111",oe.font='bold 20px "Comic Sans MS",cursive',oe.fillText("noise floor mix",26,64),oe.font="12px monospace",oe.fillText("side A \xB7 do not tape over",26,80),oe.fillStyle="#333",oe.fillRect(56,96,144,44),oe.fillStyle="#ddd",[86,170].forEach(Ne=>{oe.beginPath(),oe.arc(Ne,118,14,0,7),oe.fill()});let me=new ve(new _t(.1,.012,.064),[a({color:1710618,roughness:.5}),a({color:1710618}),a({map:dn(k),roughness:.5}),a({color:1710618}),a({color:1710618}),a({color:1710618})]);p.add(me)}p.position.set(-.05,-.075,-.3),p.rotation.y=.3,n.drawer.add(p),h(p,{name:"cassette",desc:'"noise floor mix". Someone hid this.',secret:"tape",use:{label:"Play it on the boombox",fn:()=>o("tape")}});let y=new ft;{let k=xn(256,300),oe=k.getContext("2d");oe.fillStyle="#f4f2ec",oe.fillRect(0,0,256,300);let me=oe.createLinearGradient(0,16,0,236);me.addColorStop(0,"#1b2440"),me.addColorStop(.6,"#ff7a40"),me.addColorStop(1,"#2a1a1a"),oe.fillStyle=me,oe.fillRect(16,16,224,220),oe.fillStyle="#0b0b10";for(let He=16;He<240;He+=18){let xt=30+Math.random()*90;oe.fillRect(He,236-xt,16,xt)}oe.fillStyle="#ffe0a0",oe.beginPath(),oe.arc(170,120,18,0,7),oe.fill(),oe.fillStyle="#223",oe.font='22px "Comic Sans MS",cursive',oe.fillText("the roof, 3am",40,276);let Ne=new ve(new Zt(.075,.088),a({map:dn(k),roughness:.4,side:bn}));Ne.rotation.x=-Math.PI/2,y.add(Ne)}y.position.set(.06,f+.0012,-1.83),y.rotation.y=.25,i.add(y),h(y,{name:"polaroid",desc:'"the roof, 3am". On the back: look out the window at night.',secret:"polaroid"}),n.mug&&h(n.mug,{name:"coffee",desc:"Cold. Black. Still drinkable?",use:{label:"Take a sip",fn:()=>{_++,s.sip&&s.sip(),_>=3?(d("coffee"),r("Mug empty. You feel awake.")):r(["Cold.","Still cold."][_-1]||"")}}});let _=0,S=(k,oe,me,Ne,He,xt,Yt,vn,C)=>{let K=new ft,pe=xn(512,Math.round(512*oe/k)),le=pe.getContext("2d");C(le,pe.width,pe.height);let te=a({map:dn(pe),roughness:.8}),Fe=a({color:Ne,roughness:.8}),je=new ve(new _t(k,me,oe),[Fe,Fe,te,Fe,Fe,Fe]);return je.position.y=me/2,je.castShadow=je.receiveShadow=!0,K.add(je),K.position.set(He,xt,Yt),K.rotation.y=vn,i.add(K),K},R=S(.15,.21,.004,16052714,-.55,0,-.35,.5,(k,oe,me)=>{k.fillStyle="#f4f1ea",k.fillRect(0,0,oe,me),k.fillStyle="#111",k.font='900 120px "Arial Black",Arial',k.fillText("n0ise",20,140),k.fillStyle="#e0102a",k.fillRect(20,170,oe-40,8),k.fillStyle="#111",k.font="bold 34px monospace",k.fillText("ZINE #3 \xB7 FREE",24,230),k.font="28px monospace",["how to degauss","the noise floor","skate the room","N0BODY speaks"].forEach((Ne,He)=>k.fillText("\xB7 "+Ne,24,300+He*44));for(let Ne=0;Ne<9e3;Ne++)k.fillStyle=`rgba(0,0,0,${Math.random()*.05})`,k.fillRect(Math.random()*oe,Math.random()*me,2,2)});h(R,{name:"n0ise zine #3",desc:"Photocopied, stapled, a bit damp.",use:{label:"Read it",fn:()=>o("read","zine")}});let T=S(.16,.22,.012,1710618,.38,f,-2.32,-.25,(k,oe,me)=>{k.fillStyle="#202020",k.fillRect(0,0,oe,me),k.fillStyle="#c6ff00",k.fillRect(oe-60,0,24,me),k.fillStyle="#eee",k.font='bold 40px "Comic Sans MS",cursive',k.fillText("sketches",40,120),k.font="26px monospace",k.fillText("do not read",44,170)});h(T,{name:"sketchbook",desc:"Black cover, elastic band, a lime stripe.",use:{label:"Flip through",fn:()=>o("read","sketch")}});let v=new ft;v.position.set(2.55,0,-1.95),v.rotation.y=-.3,i.add(v);{let k=a({color:9071172,roughness:.85});[[.34,.02,.34,0,.01,0],[.34,.24,.02,0,.12,-.16],[.34,.24,.02,0,.12,.16],[.02,.24,.34,-.16,.12,0],[.02,.24,.34,.16,.12,0]].forEach(([oe,me,Ne,He,xt,Yt])=>{let vn=new ve(new _t(oe,me,Ne),k);vn.position.set(He,xt,Yt),vn.castShadow=vn.receiveShadow=!0,v.add(vn)})}[["n0ise FM vol.1","#e0102a",2],["static garden","#19c3ff",3],["night bus","#ffd400",4],["B-side (do not play)","#111111",5]].forEach(([k,oe,me],Ne)=>{let He=xn(256,256),xt=He.getContext("2d");xt.fillStyle=oe,xt.fillRect(0,0,256,256),xt.fillStyle=oe==="#111111"?"#c6ff00":"#111",xt.font='900 34px "Arial Black",Arial',xt.fillText(k.split(" ")[0],16,60),xt.font="bold 18px monospace",xt.fillText(k,16,230),xt.beginPath(),xt.arc(190,120,40,0,7),xt.globalAlpha=.25,xt.fill(),xt.globalAlpha=1;let Yt=new ft,vn=new ve(new _t(.31,.31,.006),[a({color:oe}),a({color:oe}),a({color:oe}),a({color:oe}),a({map:dn(He),roughness:.6}),a({color:546})]);vn.castShadow=!0,Yt.add(vn),Yt.position.set(0,.17,-.11+Ne*.06),Yt.rotation.x=-.18,v.add(Yt),h(Yt,{name:k,desc:Ne===3?"Hand-written label: do not play.":'12", 33\u2153. Sleeve is a little worn.',use:{label:"Put it on",fn:()=>o("record",{name:k,v:me})}})});let I=new ft;{let k=new ve(new Rs(.075,.009,8,24,Math.PI),a({color:1381653,roughness:.5}));I.add(k),[-1,1].forEach(oe=>{let me=new ve(new Ot(.035,.035,.03,20),a({color:546,roughness:.4}));me.rotation.z=Math.PI/2,me.position.set(oe*.075,0,0),I.add(me)})}I.position.set(-.3,f+.04,-2.05),I.rotation.set(-Math.PI/2+.2,0,.4),I.traverse(k=>{k.isMesh&&(k.castShadow=!0)}),i.add(I),h(I,{name:"headphones",desc:"Closed back, one cushion is peeling. Good for the radio.",use:{label:"Listen closer",fn:()=>o("radio")}});let A=a({color:14217274,roughness:.85}),F=new ve(new Mn(.033,20,14),A);F.castShadow=!0,F.position.set(-.9,.033,-.9),i.add(F),F.userData.action="ball",c.push(F);let L=new O,G=!1;function U(){let k=new O(0,0,-1).applyQuaternion(e.quaternion);F.position.copy(e.position).addScaledVector(k,.3),L.copy(k).multiplyScalar(6.5),L.y+=1.2,G=!0,s.pick&&s.pick()}function X(k){if(!G)return;L.y-=9.8*k,F.position.addScaledVector(L,k);let oe=F.position,me=.033,Ne=0,He=Math.abs(oe.x)<.95&&oe.z>-2.5&&oe.z<-1.7&&oe.y<Dr+me&&oe.y>Dr-.1;oe.y<me&&(oe.y=me,L.y<0&&(Ne=Math.abs(L.y),L.y*=-.62,L.x*=.86,L.z*=.86)),He&&L.y<0&&(oe.y=Dr+me,Ne=Math.abs(L.y),L.y*=-.55),(oe.x<-2.96+me||oe.x>2.96-me)&&(oe.x=Math.max(-2.96+me,Math.min(2.96-me,oe.x)),Ne=Math.abs(L.x),L.x*=-.7),(oe.z<-2.45+me||oe.z>1.96-me)&&(oe.z=Math.max(-2.45+me,Math.min(1.96-me,oe.z)),Ne=Math.abs(L.z),L.z*=-.7),oe.y>2.97&&(oe.y=2.97,L.y*=-.5),F.rotation.x+=L.z*k/me,F.rotation.z-=L.x*k/me,Ne>.6&&s.drop&&s.drop(),oe.y<=me+.001&&L.length()<.08&&(G=!1),oe.y<=me+.001&&(L.x*=Math.pow(.4,k),L.z*=Math.pow(.4,k))}let J=new ft;i.add(J);let $=new $t({color:16760944}),xe=34,se=[];for(let k=0;k<xe;k++){let oe=k/(xe-1),me=-2.35+oe*4.2,Ne=2.62-Math.sin(oe*3%1*Math.PI)*.14,He=new ve(new Mn(.012,8,6),$);He.position.set(-2.93,Ne,me),J.add(He)}{let k=J.children.map(me=>me.position.clone()),oe=new ve(new Mr(new Qs(k),120,.0025,4),a({color:546}));J.add(oe)}for(let k=0;k<4;k++){let oe=new Sn(16756832,0,3.2,1.6);oe.position.set(-2.75,2.45,-2+k*1.25),i.add(oe),se.push(oe)}J.traverse(k=>{k.userData.action="fairy",k.userData.noCast=!0}),c.push(J);let ye=new ft;ye.position.set(2.15+.7,.652,.1-.5),i.add(ye);{let k=a({color:1776411,metalness:.5,roughness:.4}),oe=new ve(new Ot(.006,.006,.42,8),k);oe.position.set(0,.21,0),ye.add(oe);let me=new ve(new Ot(.006,.006,.3,8),k);me.rotation.z=1.1,me.position.set(-.12,.46,.05),ye.add(me);let Ne=new ve(new As(.05,.08,20,1,!0),new gn({color:1776411,metalness:.5,roughness:.4,side:bn}));Ne.position.set(-.26,.52,.1),Ne.rotation.z=-.6,ye.add(Ne)}let fe=new ve(new Mn(.018,10,8),new $t({color:3354152}));fe.position.set(-.255,.5,.1),ye.add(fe);let _e=new Ds(16773340,0,3,.75,.6,1.4);_e.position.set(2.15+.7-.26,.652+.48,.1-.5+.1),_e.target.position.set(2.15-.1,.66,.12),i.add(_e,_e.target),_e.castShadow=!0,_e.shadow.mapSize.set(1024,1024),_e.shadow.bias=-8e-4,_e.shadow.radius=3,ye.traverse(k=>{k.userData.action="clamp",k.userData.noCast=!0}),c.push(ye);let Be=null,de=null,we=0;function Le(k){we=k;let oe=Be??k>.35,me=de??k>.35;se.forEach((Ne,He)=>Ne.intensity=oe?.55+.05*He%2:0),$.color.set(oe?16760944:3813414),oe&&$.color.multiplyScalar(3),_e.intensity=me?1.4:0,fe.material.color.set(me?16773852:3354152),me&&fe.material.color.multiplyScalar(4)}let Ge=new ft;Ge.position.set(.1,3,-1.1),i.add(Ge);{let k=new ve(new Ot(.004,.004,.3,6),a({color:273}));k.position.y=-.15,Ge.add(k);let oe=new ve(new Ot(.09,.24,.2,32,1,!0),a({color:1907999,metalness:.4,roughness:.5,side:bn}));oe.position.y=-.38,Ge.add(oe),oe.userData.noCast=!0}let Pe=new $t({color:3354152}),Ue=new ve(new Mn(.045,16,12),Pe);Ue.position.y=-.42,Ge.add(Ue);let lt=new Sn(16766624,0,7,1.6);lt.position.set(.1,2.52,-1.1),lt.castShadow=!0,lt.shadow.mapSize.set(512,512),lt.shadow.bias=-.002,i.add(lt);let We=new ft;We.position.set(-.95,1.25,-2.49),i.add(We);{let k=new ve(new _t(.075,.115,.008),a({color:15262938,roughness:.4}));We.add(k);let oe=new ve(new _t(.018,.032,.016),a({color:16052456,roughness:.35}));oe.position.z=.01,oe.rotation.x=.25,We.add(oe),We.userData.toggle=oe}We.traverse(k=>k.userData.action="switch"),c.push(We);let ot=!1,ue=k=>{ot=k,lt.intensity=k?5.5:0,Pe.color.set(k?16773336:3354152),k&&Pe.color.multiplyScalar(4),We.userData.toggle.rotation.x=k?-.25:.25,s.switch&&s.switch(),Je()},Y=new ft;Y.position.set(-2.93,2.72,-.25),i.add(Y);{let k=new ve(new Ot(.014,.014,.6,12),new $t({color:2234931}));k.rotation.x=Math.PI/2,Y.add(k),Y.userData.tube=k;let oe=new ve(new _t(.03,.03,.64),a({color:546,metalness:.6,roughness:.4}));oe.position.x=-.02,Y.add(oe)}Y.traverse(k=>k.userData.action="uv"),c.push(Y);let Z=new Sn(8011007,0,4.5,1.8);Z.position.set(-2.75,2.6,-.25),i.add(Z);let x=xn(1024,512);{let k=x.getContext("2d");k.font='900 150px "Arial Black",Arial',k.lineWidth=10,k.strokeStyle="#39ff88",k.fillStyle="rgba(57,255,136,.25)",k.save(),k.translate(80,220),k.rotate(-.06),k.fillText("THE NOISE",0,0),k.strokeText("THE NOISE",0,0),k.fillText("IS THE KEY",30,160),k.strokeText("IS THE KEY",30,160),k.restore(),k.font='40px "Comic Sans MS",cursive',k.fillStyle="#ff4af0",k.fillText("type n0ise anywhere in the room",160,470)}let Me=new ve(new Zt(2,1),new $t({map:dn(x),transparent:!0,opacity:0,blending:Gn,depthWrite:!1}));Me.rotation.y=Math.PI/2,Me.position.set(-2.985,1.35,-.9),Me.userData.noCast=!0,i.add(Me);let Ee=!1;function Je(){let k=!ot&&!(n.spot.intensity>0);Me.userData.target=Ee?k?1:.18:0}let ze=k=>{Ee=k,Z.intensity=k?3:0,Y.userData.tube.material.color.set(k?11563263:2234931),k&&Y.userData.tube.material.color.multiplyScalar(2.5),s.switch&&s.switch(),Je()},$e=mt()?140:320;function mt(){return matchMedia("(pointer:coarse)").matches}let et=new Float32Array($e*3),W=[];for(let k=0;k<$e;k++)et[k*3]=-2.9+Math.random()*2.4,et[k*3+1]=.3+Math.random()*2.4,et[k*3+2]=-2.4+Math.random()*2.6,W.push(Math.random()*6.28);let St=new Qt;St.setAttribute("position",new Cn(et,3));let st=(()=>{let k=xn(32,32),oe=k.getContext("2d"),me=oe.createRadialGradient(16,16,0,16,16,16);return me.addColorStop(0,"rgba(255,255,255,1)"),me.addColorStop(1,"rgba(255,255,255,0)"),oe.fillStyle=me,oe.fillRect(0,0,32,32),dn(k)})(),dt=new Pi({map:st,size:.009,transparent:!0,opacity:.5,depthWrite:!1,blending:Gn,color:16773853}),Ie=null,Rt=new Vi(St,dt);Rt.frustumCulled=!1,i.add(Rt);let Xe=0,at=0,B=[16734762,2817946,3832575,16722902,16769066],w=null,ae=new O,Te=new _n,Se=new _n,De=new _n,q=new Sn(16777215,0,1.2,2);i.add(q);let V=.42;function H(k){if(w)return;let oe=l.get(k);w={obj:k,info:oe,parent:k.parent,lp:k.position.clone(),lq:k.quaternion.clone(),ls:k.scale.clone(),t:0,back:!1},k.updateMatrixWorld(!0),w.wp=k.getWorldPosition(new O),w.wq=k.getWorldQuaternion(new _n),w.ws=k.getWorldScale(new O),i.attach(k);let me=new $n().setFromObject(k),Ne=me.getSize(new O).length();return w.k=Math.min(3,.2/Math.max(.02,Ne)),w.c=me.getCenter(new O).sub(w.wp),Se.identity(),V=.42,s.pick&&s.pick(),oe.secret&&d(oe.secret),oe}function ee(){!w||w.back||(w.back=!0,w.t=0,w.fp=w.obj.position.clone(),w.fq=w.obj.quaternion.clone(),w.fs=w.obj.scale.clone(),s.drop&&s.drop())}function N(k,oe){if(!w)return;let me=new _n().setFromAxisAngle(new O(0,1,0),k*.01),Ne=new _n().setFromAxisAngle(new O(1,0,0),oe*.01);Se.premultiply(me).premultiply(Ne)}let ne=k=>1-Math.pow(1-Math.min(1,k),3),j=!1,E=0,D=0,z=!1,ce=null;function he(k,oe){if(ce){let He=ce();E=He[0],D=He[1]}else E+=((j?.34:0)-E)*Math.min(1,k*8),D+=((z?1:0)-D)*Math.min(1,k*7);if(n.drawer.position.z=-2.1+.365+E,n.kb.position.set(0,Dr+D*.06,-1.84+D*.12),n.kb.rotation.x=-D*.5,Ie)Ie.step(k),et.set(Cr(Ie.dust_ptr(),$e*3));else for(let He=0;He<$e;He++)W[He]+=k*.3,et[He*3]+=Math.sin(W[He]*1.3)*4e-4,et[He*3+1]+=Math.sin(W[He])*3e-4-8e-5,et[He*3+2]+=Math.cos(W[He]*.9)*4e-4,et[He*3+1]<.2&&(et[He*3+1]=2.7);if(St.attributes.position.needsUpdate=!0,X(k),Me.material.opacity+=((Me.userData.target||0)-Me.material.opacity)*Math.min(1,k*3),!w)return;let me=w;me.t+=k/.55;let Ne=ne(me.t);if(me.back)me.obj.position.lerpVectors(me.fp,me.wp,Ne),me.obj.quaternion.slerpQuaternions(me.fq,me.wq,Ne),me.obj.scale.lerpVectors(me.fs,me.ws,Ne),q.intensity=.6*(1-Ne),me.t>=1&&(me.parent.attach(me.obj),me.obj.position.copy(me.lp),me.obj.quaternion.copy(me.lq),me.obj.scale.copy(me.ls),w=null,q.intensity=0,re.onDrop&&re.onDrop());else{let He=new O(0,0,-1).applyQuaternion(e.quaternion);ae.copy(e.position).addScaledVector(He,V),De.copy(e.quaternion).multiply(Se);let xt=ae.clone().sub(me.c.clone().multiplyScalar(me.k));me.obj.position.lerpVectors(me.wp,xt,Ne),me.obj.quaternion.slerpQuaternions(me.wq,De,Ne),me.obj.scale.copy(me.ws).multiplyScalar(1+(me.k-1)*Ne),q.position.copy(e.position).add(new O(.15,.2,0).applyQuaternion(e.quaternion)),q.intensity=.6*Ne}}let re={throwBall:U,nightLights:Le,toggleFairy(){return Be=!(Be??we>.35),Le(we),s.switch&&s.switch(),Be},toggleClamp(){return de=!(de??we>.35),Le(we),s.switch&&s.switch(),de},tick:he,pickUp:H,putDown:ee,rotateBy:N,zoom:k=>{V=Math.min(.7,Math.max(.25,V+k))},get held(){return w&&!w.back?w:null},get busy(){return!!w},itemOf:k=>k&&k.userData.item,info:k=>l.get(k),toggleDrawer(){return j=!j,s.drawer&&s.drawer(),j},toggleKeyboard(){return z=!z,s.pick&&s.pick(),z},toggleCeil(){return ue(!ot),ot},get ceilOn(){return ot},toggleUV(){return ze(!Ee),Ee},checkUV:Je,lavaClick(){return Xe++,s.click(),Xe%3===0?(at=(at+1)%B.length,n.blobs[0].material.color.set(B[at]).multiplyScalar(1.8),n.lavaL.color.set(B[at]),d("lava"),!0):!1},secret:d,found:()=>Object.keys(u).length,total:Object.keys(sf).length,setDust(k){dt.opacity=.15+.55*k},get drawerOpen(){return j},get kbUp(){return z},setRustAnim(k){ce=k},useRust(){return Ie?!0:(Ie=Eh($e,7,[-2.9,.3,-2.4],[-.5,2.7,.2],.2,2.7),Ie&&et.set(Cr(Ie.dust_ptr(),$e*3)),!!Ie)}},Re="n0ise-desk",be={};try{be=JSON.parse(localStorage.getItem(Re)||"{}")}catch{}let ge=()=>{try{localStorage.setItem(Re,JSON.stringify(be))}catch{r("That photo is too big to save. Try a smaller one.")}},Ve=(k,oe,me,Ne=0)=>(k.position.set(oe,f,me),k.rotation.y=Ne,k.traverse(He=>{He.isMesh&&(He.castShadow=He.receiveShadow=!0)}),i.add(k),k),nt=Ve(new ft,.86,-2.1,-.55),vt=xn(256,320),qt=dn(vt),ie=k=>{let oe=vt.getContext("2d");if(oe.fillStyle="#eee",oe.fillRect(0,0,256,320),!k){oe.fillStyle="#bbb",oe.font="bold 22px monospace",oe.textAlign="center",oe.fillText("your photo",128,170),qt.needsUpdate=!0;return}let me=new Image;me.onload=()=>{let Ne=Math.max(256/me.width,320/me.height);oe.drawImage(me,(256-me.width*Ne)/2,(320-me.height*Ne)/2,me.width*Ne,me.height*Ne),qt.needsUpdate=!0},me.src=k};ie(be.photo);{let k=new tn({color:2759956,roughness:.4,clearcoat:.6}),oe=new ve(new _t(.13,.16,.012),k);oe.position.y=.08,oe.rotation.x=-.18,nt.add(oe);let me=new ve(new Zt(.108,.135),a({map:qt,roughness:.3}));me.position.set(0,0,.0065),oe.add(me);let Ne=new ve(new _t(.02,.14,.006),k);Ne.position.set(0,.07,-.04),Ne.rotation.x=.35,nt.add(Ne)}let Ce=k=>{let oe=new Image;oe.onload=()=>{let me=xn(256,320),Ne=me.getContext("2d"),He=Math.max(256/oe.width,320/oe.height);Ne.drawImage(oe,(256-oe.width*He)/2,(320-oe.height*He)/2,oe.width*He,oe.height*He),be.photo=me.toDataURL("image/jpeg",.82),ge(),ie(be.photo)},oe.src=k};h(nt,{name:"photo frame",desc:"Put your own picture in it. It stays on this desk.",use:{label:"Choose a photo",fn:()=>{let k=document.createElement("input");k.type="file",k.accept="image/*",k.onchange=()=>{let oe=k.files[0];if(oe){let me=URL.createObjectURL(oe);Ce(me)}},k.click()}}});let tt=xn(256,360),gt=dn(tt),Et=()=>{let k=tt.getContext("2d");k.fillStyle="#fdf6c8",k.fillRect(0,0,256,360),k.strokeStyle="rgba(80,120,200,.35)";for(let He=60;He<360;He+=28)k.beginPath(),k.moveTo(0,He),k.lineTo(256,He),k.stroke();k.fillStyle="#d33",k.fillRect(28,0,2,360),k.fillStyle="#1b1b6b",k.font='22px "Comic Sans MS","Bradley Hand",cursive';let oe=(be.note||"to do: skate more").split(/\s+/),me="",Ne=54;oe.forEach(He=>{k.measureText(me+He).width>200&&(k.fillText(me,38,Ne),Ne+=28,me=""),me+=He+" "}),k.fillText(me,38,Ne),gt.needsUpdate=!0};Et();let Ut=Ve(new ft,-.8,-1.83,.25);{let k=new ve(new _t(.1,.008,.14),[a({color:15919824}),a({color:15919824}),a({map:gt,roughness:.9}),a({color:15919824}),a({color:15919824}),a({color:15919824})]);k.position.y=.004,Ut.add(k);let oe=new ve(new Ot(.0035,.0035,.13,8),a({color:1720238,roughness:.3}));oe.rotation.set(Math.PI/2,0,.4),oe.position.set(.06,.006,0),Ut.add(oe)}h(Ut,{name:"notepad",desc:"Write anything. It stays on this desk.",use:{label:"Write on it",fn:()=>{let k=prompt("Write a note",be.note||"");k!=null&&(be.note=k.slice(0,160),ge(),Et())}}});let Jt=Ve(new ft,-.6,-1.82,.3);{let k=a({color:1776413,roughness:.5}),oe=a({color:12106948,metalness:1,roughness:.25}),me=new ve(new _t(.12,.07,.045),k);me.position.y=.035,Jt.add(me);let Ne=new ve(new _t(.12,.012,.045),oe);Ne.position.y=.074,Jt.add(Ne);let He=new ve(new Ot(.022,.024,.035,24),k);He.rotation.x=Math.PI/2,He.position.set(-.01,.035,.038),Jt.add(He);let xt=new ve(new is(.016,20),new tn({color:1053724,roughness:0,metalness:.2,clearcoat:1}));xt.position.set(-.01,.035,.0561),Jt.add(xt);let Yt=new ve(new Ot(.006,.006,.006,10),oe);Yt.position.set(.04,.083,0),Jt.add(Yt)}h(Jt,{name:"film camera",desc:"24 shots left. The photo lands in the frame on the desk.",use:{label:"Take a photo",fn:()=>o("snap")}});let pt=Ve(new ft,.78,-1.8,.4);{let k=[16777215,16765952,13638684,16742912,1726166,1286986],oe=.019,me=new Zt(.016,.016),Ne=new ve(new _t(.057,.057,.057),a({color:789516,roughness:.5}));Ne.position.y=.0285,pt.add(Ne);let He=new O(0,0,1);[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].forEach((xt,Yt)=>{let vn=new O(...xt),C=new O(xt[1]||xt[2]?1:0,0,xt[0]?1:0),K=new O().crossVectors(vn,C);for(let pe=-1;pe<=1;pe++)for(let le=-1;le<=1;le++){let te=new ve(me,a({color:k[(Yt+pe*3+le*5+9)%6],roughness:.35}));te.quaternion.setFromUnitVectors(He,vn),te.position.copy(vn).multiplyScalar(.0286).addScaledVector(C,pe*oe).addScaledVector(K,le*oe),te.position.y+=.0285,pt.add(te)}})}h(pt,{name:"cube puzzle",desc:"Scrambled. Nobody has ever solved it.",use:{label:"Twist it",fn:()=>{s.click&&s.click(),pt.children.slice(1).forEach(k=>k.material.color.setHex([16777215,16765952,13638684,16742912,1726166,1286986][Math.random()*6|0]))}}});let Rn=Ve(new ft,-.88,-2.06);{let k=new tn({color:2829104,metalness:.6,roughness:.35}),oe=new ve(new Ot(.035,.032,.1,20,1,!0),k);oe.position.y=.05,Rn.add(oe),[[14694970,.01,.005,.2],[1710618,-.012,.008,-.15],[15777824,.004,-.012,.1],[2777816,-.006,-.002,-.25]].forEach(([me,Ne,He,xt])=>{let Yt=new ve(new Ot(.004,.004,.15,6),a({color:me,roughness:.4}));Yt.position.set(Ne,.08,He),Yt.rotation.set(xt*.6,0,xt),Rn.add(Yt)})}h(Rn,{name:"pencil cup",desc:"Four pens. One works."});let Nn=Ve(new ft,-.88,-2.38);{let k=new ve(new Ot(.04,.032,.06,18),a({color:12938053,roughness:.9}));k.position.y=.03,Nn.add(k);let oe=a({color:6262618,roughness:.7});for(let me=0;me<14;me++){let Ne=new ve(new Mn(.014,8,6),oe),He=me*2.4,xt=.008+me*.0018;Ne.scale.set(.6,1.6,.6),Ne.position.set(Math.cos(He)*xt,.07+(14-me)*.0012,Math.sin(He)*xt),Ne.rotation.set(Math.sin(He)*.9,0,-Math.cos(He)*.9),Nn.add(Ne)}}return h(Nn,{name:"succulent",desc:"Watered once a month. Thriving out of spite."}),re.setPhoto=Ce,re}var rf=[{id:"nfm",name:"n0ise FM",sub:"lo-fi, made live in your browser",gen:"lofi"},{id:"gs",name:"Groove Salad",sub:"SomaFM \xB7 downtempo",url:"https://ice1.somafm.com/groovesalad-128-mp3"},{id:"lush",name:"Lush",sub:"SomaFM \xB7 vocals, chill",url:"https://ice1.somafm.com/lush-128-mp3"},{id:"fluid",name:"Fluid",sub:"SomaFM \xB7 instrumental hip-hop",url:"https://ice1.somafm.com/fluid-128-mp3"},{id:"vw",name:"Vaporwaves",sub:"SomaFM",url:"https://ice1.somafm.com/vaporwaves-128-mp3"},{id:"dz",name:"Drone Zone",sub:"SomaFM \xB7 ambient",url:"https://ice1.somafm.com/dronezone-128-mp3"},{id:"dc",name:"DEF CON Radio",sub:"SomaFM \xB7 music for hacking",url:"https://ice1.somafm.com/defcon-128-mp3"},{id:"nts",name:"NTS 1",sub:"live radio, London",url:"https://stream-relay-geo.ntslive.net/stream"},{id:"ws",name:"World Service",sub:"BBC \xB7 news and talk",url:"https://stream.live.vc.bbcmedia.co.uk/bbc_world_service"}];function i0(){let i=null,e=null,t=null,n=!1,s=!1,r={},o=null,a=null,l=null,c=.7,h=()=>{},u=L=>{let G=i.sampleRate*3,U=i.createBuffer(2,G,i.sampleRate);for(let X=0;X<2;X++){let J=U.getChannelData(X),$=0,xe=0,se=0,ye=0;for(let fe=0;fe<G;fe++){let _e=Math.random()*2-1;L==="brown"?($=($+.02*_e)/1.02,J[fe]=$*3.5):L==="pink"?(xe=.99765*xe+_e*.099,se=.963*se+_e*.2965,ye=.57*ye+_e*1.0526,J[fe]=(xe+se+ye+_e*.1848)*.18):J[fe]=_e}}return U},d=(L,G,U="lowpass",X=.7,J=0)=>{let $=i.createBufferSource();$.buffer=L,$.loop=!0,$.loopStart=Math.random();let xe=i.createBiquadFilter();xe.type=U,xe.frequency.value=G,xe.Q.value=X;let se=i.createGain();return se.gain.value=J,$.connect(xe).connect(se).connect(t),$.start(),{g:se,f:xe}};function f(L,G){if(s)return;s=!0,i=L,e=G,t=i.createGain(),t.gain.value=1,t.connect(e);let U=u("brown"),X=u("pink");r.pink=X,r.brown=U,r.room=d(U,180,"lowpass",.7,.05),r.city=d(X,500,"bandpass",.5,0),r.cityLow=d(U,120,"lowpass",.7,0),r.rain=null;let J=i.createOscillator();J.frequency.value=15734,r.whine=i.createGain(),r.whine.gain.value=0,J.connect(r.whine).connect(t),J.start(),setTimeout(R,2e3)}let g=(L,G,U,X,J)=>{L.gain.setValueAtTime(0,G),L.gain.linearRampToValueAtTime(X,G+U),L.gain.exponentialRampToValueAtTime(1e-4,G+U+J)};function M(){let L=i.currentTime,G=i.createBufferSource();G.buffer=r.pink;let U=i.createBiquadFilter();U.type="bandpass",U.Q.value=.9;let X=i.createGain(),J=i.createStereoPanner(),$=3+Math.random()*3,xe=Math.random()<.5?-1:1;U.frequency.setValueAtTime(260,L),U.frequency.linearRampToValueAtTime(520,L+$*.5),U.frequency.linearRampToValueAtTime(220,L+$),J.pan.setValueAtTime(-.8*xe,L),J.pan.linearRampToValueAtTime(.8*xe,L+$),X.gain.setValueAtTime(0,L),X.gain.linearRampToValueAtTime(.16*_.out,L+$*.5),X.gain.linearRampToValueAtTime(0,L+$),G.connect(U).connect(X).connect(J).connect(t),G.start(L),G.stop(L+$+.1)}function m(){let L=i.currentTime,G=2+(Math.random()*5|0),U=2400+Math.random()*1800,X=i.createStereoPanner();X.pan.value=Math.random()*1.6-.8,X.connect(t);for(let J=0;J<G;J++){let $=i.createOscillator(),xe=i.createGain(),se=L+J*(.11+Math.random()*.08);$.frequency.setValueAtTime(U,se),$.frequency.exponentialRampToValueAtTime(U*(1.3+Math.random()*.6),se+.06),$.frequency.exponentialRampToValueAtTime(U*.9,se+.1),g(xe,se,.01,.025*_.out,.1),$.connect(xe).connect(X),$.start(se),$.stop(se+.15)}}function p(){let L=i.currentTime,G=i.createOscillator(),U=i.createOscillator(),X=i.createGain(),J=i.createGain(),$=i.createStereoPanner();$.pan.value=Math.random()*1.4-.7,G.frequency.value=4300+Math.random()*500,U.frequency.value=28+Math.random()*10,X.gain.value=.5,U.connect(X.gain);let xe=.25+Math.random()*.35;J.gain.setValueAtTime(0,L),J.gain.linearRampToValueAtTime(.012*_.out,L+.03),J.gain.setValueAtTime(.012*_.out,L+xe),J.gain.linearRampToValueAtTime(0,L+xe+.05),G.connect(X).connect(J).connect($).connect(t),G.start(L),U.start(L),G.stop(L+xe+.1),U.stop(L+xe+.1)}function y(){let L=i.currentTime,G=i.createBufferSource();G.buffer=r.pink;let U=i.createBiquadFilter();U.type="highpass",U.frequency.value=3e3;let X=i.createGain();g(X,L,.001,.03,.02),G.connect(U).connect(X).connect(t),G.start(L),G.stop(L+.05)}let _={day:0,out:.3,blinds:1,power:!1},S=0;function R(){i&&(setTimeout(R,250),!n&&(Math.random()<.018*(.4+_.day)&&M(),_.day>.4&&Math.random()<.03*_.day&&m(),_.day<.4&&Math.random()<.12*(1-_.day)&&p(),S++,S%4===0&&y()))}function T(L){if(Object.assign(_,L),!i)return;let G=i.currentTime;_.out=(.35+.65*_.blinds)*(.45+.55*_.day),r.city.g.gain.setTargetAtTime(.05*_.out,G,.5),r.cityLow.g.gain.setTargetAtTime(.06*_.out,G,.5),r.whine.gain.setTargetAtTime(_.power?.0035:0,G,.2)}function v(){o&&(o.pause(),o.removeAttribute("src"),o.load(),o=null),a&&(a.stop(),a=null),l=null,h(null)}function b(L){if(v(),l=L,L.gen){a=p1(i,t,c,L.gen==="tape"?1:L.v||0),h(L);return}o=new Audio,o.preload="none",o.src=L.url,o.volume=n?0:c,o.play().then(()=>h(L,"playing")).catch(()=>h(L,"error")),o.onerror=()=>h(L,"error"),o.onwaiting=()=>h(L,"buffering"),o.onplaying=()=>h(L,"playing"),h(L,"buffering")}function I(){}function A(L){c=L,o&&(o.volume=n?0:L),a&&a.vol(L)}function F(L){n=L,o&&(o.volume=L?0:c),e&&e.gain.setTargetAtTime(L?0:.6,i.currentTime,.05)}return{init:f,update:T,play:b,stop:v,setVol:A,setMuted:F,get current(){return l},set onState(L){h=L},get level(){return a?a.level():o&&!o.paused?.5+.5*Math.random():0}}}function p1(i,e,t,n){let s=i.createGain();s.gain.value=t*.9;let r=i.createBiquadFilter();r.type="lowpass",r.frequency.value=n===1||n===5?2400:3800,s.connect(r).connect(e);let o=i.createDynamicsCompressor();o.connect(s);let a=[{bpm:74,p:[[62,65,69,72],[67,71,74,77],[60,64,67,71],[57,60,64,67]]},{bpm:84,p:[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]]},{bpm:78,p:[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]]},{bpm:68,p:[[64,67,71,74],[60,64,67,71],[57,60,64,67],[59,62,66,69]]},{bpm:90,p:[[55,58,62,65],[53,57,60,63],[51,55,58,62],[50,53,57,60]]},{bpm:62,p:[[49,52,56,59],[54,57,61,64],[47,51,54,57],[52,56,59,63]]}][n|0]||{bpm:74,p:[]},l=a.bpm,c=60/l,h=c/4,u=i.currentTime+.1,d=0,f=!1,g=0,M=a.p,m=A=>440*Math.pow(2,(A-69)/12),p=i.createBuffer(1,i.sampleRate,i.sampleRate);{let A=p.getChannelData(0);for(let F=0;F<A.length;F++)A[F]=Math.random()*2-1}let y=i.createBufferSource();{let A=i.createBuffer(1,i.sampleRate*2,i.sampleRate),F=A.getChannelData(0);for(let G=0;G<F.length;G++)F[G]=Math.random()<9e-4?(Math.random()-.5)*.8:(Math.random()-.5)*.01;y.buffer=A,y.loop=!0;let L=i.createGain();L.gain.value=.35,y.connect(L).connect(s),y.start()}let _=A=>{let F=i.createOscillator(),L=i.createGain();F.frequency.setValueAtTime(120,A),F.frequency.exponentialRampToValueAtTime(42,A+.12),L.gain.setValueAtTime(.9,A),L.gain.exponentialRampToValueAtTime(.001,A+.3),F.connect(L).connect(o),F.start(A),F.stop(A+.32),g=1},S=A=>{let F=i.createBufferSource();F.buffer=p;let L=i.createBiquadFilter();L.type="bandpass",L.frequency.value=1800,L.Q.value=.6;let G=i.createGain();G.gain.setValueAtTime(.45,A),G.gain.exponentialRampToValueAtTime(.001,A+.18),F.connect(L).connect(G).connect(o),F.start(A),F.stop(A+.2)},R=(A,F)=>{let L=i.createBufferSource();L.buffer=p;let G=i.createBiquadFilter();G.type="highpass",G.frequency.value=7e3;let U=i.createGain();U.gain.setValueAtTime(F,A),U.gain.exponentialRampToValueAtTime(.001,A+.05),L.connect(G).connect(U).connect(o),L.start(A),L.stop(A+.06)},T=(A,F,L)=>F.forEach((G,U)=>{let X=i.createOscillator(),J=i.createOscillator(),$=i.createGain();X.type="sine",J.type="triangle",X.frequency.value=m(G),J.frequency.value=m(G)*2.001;let xe=A+U*.012;$.gain.setValueAtTime(0,xe),$.gain.linearRampToValueAtTime(.07,xe+.015),$.gain.exponentialRampToValueAtTime(.02,xe+.5),$.gain.exponentialRampToValueAtTime(.001,xe+L);let se=i.createGain();se.gain.value=.25,X.connect($),J.connect(se).connect($),$.connect(o),X.start(xe),J.start(xe),X.stop(xe+L+.05),J.stop(xe+L+.05)}),v=(A,F,L)=>{let G=i.createOscillator(),U=i.createGain();G.type="sine",G.frequency.value=m(F-24),U.gain.setValueAtTime(.35,A),U.gain.exponentialRampToValueAtTime(.001,A+L),G.connect(U).connect(o),G.start(A),G.stop(A+L+.05)},b=A=>A%2?h*.18:0;function I(){if(!f){for(;u<i.currentTime+.25;){let A=d%16,F=Math.floor(d/16)%4,L=u+b(A);(A===0||A===10||A===7&&Math.random()<.4)&&_(L),(A===4||A===12)&&S(L+.01),A%2===0?R(L,A%4?.08:.14):Math.random()<.3&&R(L,.04),A===0&&T(L,M[F],c*3.6),A===8&&Math.random()<.6&&T(L,M[F].slice(1).map(G=>G+12),c*1.5),A===0&&v(L,M[F][0],c*1.8),A===10&&v(L,M[F][0]+(Math.random()<.5?7:0),c*1.2),u+=h,d++}g*=.9,setTimeout(I,50)}}return I(),{stop(){f=!0,s.gain.setTargetAtTime(0,i.currentTime,.1),setTimeout(()=>{try{y.stop()}catch{}s.disconnect()},600)},vol(A){s.gain.setTargetAtTime(A*.9,i.currentTime,.05)},level(){return g}}}Tn();Tn();var s0=new O,m1=new _n,r0=new O,Ch=class extends cn{constructor(e=document.createElement("div")){super(),this.isCSS3DObject=!0,this.element=e,this.element.style.position="absolute",this.element.style.pointerEvents="auto",this.element.style.userSelect="none",this.element.setAttribute("draggable",!1),this.addEventListener("removed",function(){this.traverse(function(t){t.element&&t.element instanceof t.element.ownerDocument.defaultView.Element&&t.element.parentNode!==null&&t.element.remove()})})}copy(e,t){return super.copy(e,t),this.element=e.element.cloneNode(!0),this}};var fs=new ct,g1=new ct,Ph=class{constructor(e={}){let t=this,n,s,r,o,a={camera:{style:""},objects:new WeakMap},l=e.element!==void 0?e.element:document.createElement("div");l.style.overflow="hidden",this.domElement=l;let c=document.createElement("div");c.style.transformOrigin="0 0",c.style.pointerEvents="none",l.appendChild(c);let h=document.createElement("div");h.style.transformStyle="preserve-3d",c.appendChild(h),this.getSize=function(){return{width:n,height:s}},this.render=function(m,p){let y=p.projectionMatrix.elements[5]*o;p.view&&p.view.enabled?(c.style.transform=`translate( ${-p.view.offsetX*(n/p.view.width)}px, ${-p.view.offsetY*(s/p.view.height)}px )`,c.style.transform+=`scale( ${p.view.fullWidth/p.view.width}, ${p.view.fullHeight/p.view.height} )`):c.style.transform="",m.matrixWorldAutoUpdate===!0&&m.updateMatrixWorld(),p.parent===null&&p.matrixWorldAutoUpdate===!0&&p.updateMatrixWorld();let _,S;p.isOrthographicCamera&&(_=-(p.right+p.left)/2,S=(p.top+p.bottom)/2);let R=p.view&&p.view.enabled?p.view.height/p.view.fullHeight:1,T=p.isOrthographicCamera?`scale( ${R} )scale(`+y+")translate("+u(_)+"px,"+u(S)+"px)"+d(p.matrixWorldInverse):`scale( ${R} )translateZ(`+y+"px)"+d(p.matrixWorldInverse),b=(p.isPerspectiveCamera?"perspective("+y+"px) ":"")+T+"translate("+r+"px,"+o+"px)";a.camera.style!==b&&(h.style.transform=b,a.camera.style=b),M(m,m,p,T)},this.setSize=function(m,p){n=m,s=p,r=n/2,o=s/2,l.style.width=m+"px",l.style.height=p+"px",c.style.width=m+"px",c.style.height=p+"px",h.style.width=m+"px",h.style.height=p+"px"};function u(m){return Math.abs(m)<1e-10?0:m}function d(m){let p=m.elements;return"matrix3d("+u(p[0])+","+u(-p[1])+","+u(p[2])+","+u(p[3])+","+u(p[4])+","+u(-p[5])+","+u(p[6])+","+u(p[7])+","+u(p[8])+","+u(-p[9])+","+u(p[10])+","+u(p[11])+","+u(p[12])+","+u(-p[13])+","+u(p[14])+","+u(p[15])+")"}function f(m){let p=m.elements;return"translate(-50%,-50%)"+("matrix3d("+u(p[0])+","+u(p[1])+","+u(p[2])+","+u(p[3])+","+u(-p[4])+","+u(-p[5])+","+u(-p[6])+","+u(-p[7])+","+u(p[8])+","+u(p[9])+","+u(p[10])+","+u(p[11])+","+u(p[12])+","+u(p[13])+","+u(p[14])+","+u(p[15])+")")}function g(m){m.isCSS3DObject&&(m.element.style.display="none");for(let p=0,y=m.children.length;p<y;p++)g(m.children[p])}function M(m,p,y,_){if(m.visible===!1){g(m);return}if(m.isCSS3DObject){let S=m.layers.test(y.layers)===!0,R=m.element;if(R.style.display=S===!0?"":"none",S===!0){m.onBeforeRender(t,p,y);let T;m.isCSS3DSprite?(fs.copy(y.matrixWorldInverse),fs.transpose(),m.rotation2D!==0&&fs.multiply(g1.makeRotationZ(m.rotation2D)),m.matrixWorld.decompose(s0,m1,r0),fs.setPosition(s0),fs.scale(r0),fs.elements[3]=0,fs.elements[7]=0,fs.elements[11]=0,fs.elements[15]=1,T=f(fs)):T=f(m.matrixWorld);let v=a.objects.get(m);if(v===void 0||v.style!==T){R.style.transform=T;let b={style:T};a.objects.set(m,b)}R.parentNode!==h&&h.appendChild(R),m.onAfterRender(t,p,y)}}for(let S=0,R=m.children.length;S<R;S++)M(m.children[S],p,y,_)}}};var o0="n0ise-room-tv",Dn={x:2.3,y:1.6,z:-2.47,w:1.04,h:.585};function x1(i){if(i=(i||"").trim(),!i)return null;let e=i.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/);if(e){let t=(i.match(/[?&]t=(\d+)/)||[])[1];return{kind:"frame",src:`https://www.youtube-nocookie.com/embed/${e[1]}?autoplay=1&playsinline=1&rel=0&modestbranding=1${t?"&start="+t:""}`}}return e=i.match(/vimeo\.com\/(?:video\/)?(\d+)/),e?{kind:"frame",src:`https://player.vimeo.com/video/${e[1]}?autoplay=1`}:(e=i.match(/twitch\.tv\/(\w+)/),e?{kind:"frame",src:`https://player.twitch.tv/?channel=${e[1]}&parent=${location.hostname}`}:/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(i)?{kind:"video",src:i}:/^https:\/\//.test(i)?{kind:"frame",src:i}:null)}function a0(i,{interactive:e}){let t=new ft;t.position.set(Dn.x,Dn.y,Dn.z),i.add(t);let n=new ve(new _t(Dn.w+.018,Dn.h+.018,.022),new tn({color:789518,roughness:.35,clearcoat:.4}));t.add(n);let s=new tn({color:328966,roughness:.08,clearcoat:1,clearcoatRoughness:.05,emissive:0}),r=new ve(new Zt(Dn.w,Dn.h),s);r.position.z=.0116,t.add(r);let o=new ve(new Mn(.003,8,8),new $t({color:16719904}));o.position.set(Dn.w/2-.01,-Dn.h/2-.005,.012),t.add(o);let a=new ve(new _t(.08,.08,.04),new gn({color:546,metalness:.6,roughness:.4}));a.position.z=-.03,t.add(a),n.castShadow=!0,t.traverse(_=>_.userData.action="tv"),e.push(t);let l=(new Na,null),c=new Sn(10469631,0,2.2,2);c.position.set(Dn.x,Dn.y,Dn.z+.35),i.add(c);let h=new Ph;h.setSize(innerWidth,innerHeight);let u=h.domElement;u.id="css3d",document.body.insertBefore(u,document.getElementById("grain"));let d=new Ts,f=null,g=1280;function M(_){m();let S=document.createElement("div");S.className="tvwrap",S.style.width=g+"px",S.style.height=Math.round(g*Dn.h/Dn.w)+"px";let R;_.kind==="video"?(R=document.createElement("video"),R.src=_.src,R.autoplay=!0,R.controls=!0,R.playsInline=!0,R.loop=!0):(R=document.createElement("iframe"),R.src=_.src,R.allow="autoplay; encrypted-media; picture-in-picture; fullscreen",R.allowFullscreen=!0,R.referrerPolicy="strict-origin-when-cross-origin",R.title="TV"),S.appendChild(R),f=new Ch(S);let T=Dn.w/g;f.scale.setScalar(T),f.position.set(Dn.x,Dn.y,Dn.z+.012),d.add(f),o.material.color.set(3211104),c.intensity=.5,s.emissive.set(659488)}function m(){f&&(d.remove(f),f.element.remove(),f=null),o.material.color.set(16719904),c.intensity=0,s.emissive.set(0)}let p=null;try{p=localStorage.getItem(o0)}catch{}let y=!0;return{group:t,get on(){return!!f},get last(){return p},play(_){let S=x1(_);if(!S)return!1;p=_;try{localStorage.setItem(o0,_)}catch{}return M(S),!0},off:m,setVisible(_){y=_,u.style.visibility=_?"visible":"hidden"},setInteractive(_){u.classList.toggle("live",_)},render(_){f&&y&&(c.intensity=.35+Math.random()*.15,h.render(d,_))},resize(){h.setSize(innerWidth,innerHeight)},viewPose(){return{pos:new O(Dn.x-.15,Dn.y-.05,Dn.z+1.25),look:new O(Dn.x,Dn.y,Dn.z),fov:50}}}}Tn();var of={monitor:[.32,1.32,-2],shelf:[2.78,2.02,-1.2],window:[-2.2,1.25,-2.3],park:[2.1,1.1,.1],wall:[-2.5,1.9,-.4],tv:[2.32,2.1,-2.3],chair:[.3,1.1,-1],lamp:[-.7,1.35,-2]},l0=[[-1.75,.55,-2.15,"behind the plant"],[0,.18,-2.25,"under the desk"],[2.86,1.88,-.5,"between the books"],[2.15+.333,.83,.1+.117,"in the bowl"],[-2.6,.62,-.05,"on the stool"],[1.1,.62,-2.2,"in the bin"]],v1={hello:["Oh. Hi.","You came back.","It's quieter in here than in Studio."],idle:["I like this room.","Have you looked out the window at night?","The tape in the drawer is mine. Don't tell anyone.","Try the blacklight with the lamps off.","Type my name. Well, the room's name.","Somewhere there's a letter under the desk.","The plank goes all the way up to the table."],skate:["Go!","Grind the bowl. Round and round.","I can't skate. No feet."],paint:["Ooh, colour.","Hold still and it drips."],pick:["Looking at that one.","Careful, that's fragile. Probably."],night:["Zzz.","\u2026five more minutes."],caught:["Hey!","You found me.","Okay okay, I'll come out."]},rr=i=>{let e=v1[i];return e[Math.random()*e.length|0]};function y1(){return globalThis.N0body?Promise.resolve(globalThis.N0body):new Promise((i,e)=>{let t=document.createElement("script");t.src="studio-app/n0body.js",t.onload=()=>{try{i(globalThis.N0body||(0,eval)("N0body"))}catch(n){e(n)}},t.onerror=e,document.head.appendChild(t)})}function c0({scene:i,camera:e,interactive:t,toast:n,onCaught:s}){let r=document.createElement("canvas");r.width=r.height=160,r.setAttribute("aria-hidden","true"),r.style.cssText="position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none;z-index:0",document.body.appendChild(r);let o=new Mi(r);o.colorSpace=on,o.minFilter=Hn;let a=new un({uniforms:{map:{value:o},tint:{value:new Ze(1,1,1)},op:{value:1}},transparent:!0,depthWrite:!1,blending:Gn,vertexShader:"varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}",fragmentShader:"uniform sampler2D map;uniform vec3 tint;uniform float op;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;c=max(c-vec3(.12),0.)*1.25;gl_FragColor=vec4(c*tint*op,1.);}"}),l=new ve(new Zt(1,1),a);l.scale.setScalar(.34),l.renderOrder=5,l.userData={action:"ghost",noCast:!0},l.frustumCulled=!1,i.add(l),t.push(l);let c=new Sn(14674175,.12,1.4,2);i.add(c);let h=document.createElement("div");h.id="ghostSay",document.body.appendChild(h);let u=null,d="monitor",f=new O(...of.monitor),g=f.clone(),M=null,m=0,p=0,y=8,_=null,S=!1;l.position.copy(g),y1().then(A=>{u=A.create({canvas:r,size:160,options:{effect:"DITHER",reverse:!0},ignoreReduced:!1}),u.setMood&&u.setMood("CURIOUS"),setTimeout(()=>R(rr("hello")),2500)}).catch(()=>{l.visible=!1});function R(A,F=3.2){A&&(h.textContent=A,h.classList.add("on"),p=F)}function T(A){d=A,f.set(...of[A]),M=null}function v(){let A=l0[Math.random()*l0.length|0];M=A,f.set(A[0],A[1],A[2])}let b=new O,I={get obj(){return l},react(A){if(u){try{u.react(A)}catch{}S&&A!=="idle"&&(S=!1)}},say:R,poke(){u&&(u.poke&&u.poke(),M?(m++,R(rr("caught")),m>=3&&s&&s(),n&&n(`Found N0BODY ${M[3]} \xB7 ${Math.min(m,3)}/3`),M=null,T("monitor"),setTimeout(()=>v(),9e3)):(R(rr(Math.random()<.5?"idle":"hello")),Math.random()<.5&&setTimeout(()=>{v(),R("Bet you can't find me.",2)},2200)))},follow(A){_=A},nudge(A){A==="paint"?(T("wall"),R(rr("paint"))):A==="pick"?R(rr("pick")):A==="skate"&&R(rr("skate"))},tick(A,F,{night:L,state:G}){if(_){_.getWorldPosition(b);let X=new O().setFromMatrixColumn(e.matrixWorld,0);f.copy(b).addScaledVector(X,.16+Math.sin(F*.7)*.03).add(new O(0,.13+Math.sin(F*1.1)*.02,0))}else if(!M&&(y-=A,y<=0))if(y=14+Math.random()*16,Math.random()<.35)v();else{let X=Object.keys(of);T(X[Math.random()*X.length|0]),Math.random()<.4&&!L&&R(rr("idle"))}g.lerp(f,1-Math.exp(-A*(_?3:1.1))),l.position.copy(g),l.position.y+=Math.sin(F*1.6)*.025;let U=_?.07:M?.16:.34;if(l.scale.setScalar(l.scale.x+(U-l.scale.x)*Math.min(1,A*3)),a.uniforms.op.value=M?.55:1,c.position.copy(l.position),c.intensity=(L?.35:.08)*(M?.3:1)*(_?.06:1),L&&!S&&!_&&Math.random()<A*.01&&u){S=!0;try{u.setMood("SLEEP")}catch{}R(rr("night"),2)}if(u&&u.frames!==I._f&&(I._f=u.frames,o.needsUpdate=!0),_&&p>0&&(p=Math.min(p,1.2)),p>0){p-=A,b.copy(l.position),b.y+=l.scale.y*.6,b.project(e);let X=b.z<1&&Math.abs(b.x)<1.1&&Math.abs(b.y)<1.1&&G!=="site";h.style.transform=`translate(${(b.x+1)/2*innerWidth}px,${(1-b.y)/2*innerHeight}px) translate(-50%,-120%)`,h.style.opacity=X?1:0,p<=0&&h.classList.remove("on")}}};return I}var h0={zine:{title:"n0ise zine #3",secret:"zine",pages:["<h3>How to degauss</h3><p>Old monitors build up magnetism and the colours bruise at the corners. The fix is a button that sends a big decaying current through a coil round the tube. You hear a <i>thunk</i> and a hum, the picture wobbles, and the colour comes back clean.</p><p>Every time you switch on the monitor in this room, it degausses. Listen for it.</p>","<h3>The noise floor</h3><p>Every recording has a level below which there is only hiss: the noise floor. Most people spend their time trying to get above it.</p><p>We think the interesting stuff lives down there. Grain, static, the room tone between songs. Turn the radio off and listen to the room for a minute.</p>","<h3>Skate the room</h3><p>Free skate starts on the floor. The plank by the table goes all the way up. The table edge is grindable all the way round. The bowl has steel coping: ride it in a circle long enough and something happens.</p><p>Five letters are hidden around the room. One is somewhere you would only look if you were very small.</p>","<h3>N0BODY speaks</h3><p>Specimen 003 started in Studio, watching layers. It got bored and moved in here. It likes the monitor, the window at night, and hiding.</p><p>If you see a faint dithered shape somewhere strange, click it. It pretends to be annoyed. It is not annoyed.</p>",'<h3>Back page</h3><p>Things we know are in this room: a tape nobody admits to, a photo under the keyboard, writing that only shows in the dark, and a record that says do not play.</p><p class="sig">\u2014 made at night, photocopied at the library, left on the floor for you</p>']},sketch:{title:"sketchbook",pages:['<h3>p. 1</h3><p class="hand">ideas for the room:<br>\xB7 window you can actually look out of<br>\xB7 a radio that plays real stations<br>\xB7 the ghost should live here<br>\xB7 skateable floor??</p>','<h3>p. 7</h3><p class="hand">CRT colour test: red bleeds, green is sharp, blue is soft. Shadow mask = tiny dots. The phosphor glow lingers. Try scanline depth 55.</p>','<h3>p. 12</h3><p class="hand">trick list:<br>hold space, let go = ollie<br>J + arrow = flip (\u2190 kick, \u2192 heel, \u2191 tre, \u2193 varial)<br>K + arrow = grab<br>shift = manual (balance!)<br>Q / E spin \xB7 on vert you come back down by yourself</p>','<h3>p. 13</h3><p class="hand">the bowl: 2.7 high, steel coping, 4.2 radius. Grind it all the way round and do not look at the balance bar.</p>']}};Tn();var Ih=class extends Ts{constructor(){super(),this.name="RoomEnvironment",this.position.y=-3.5;let e=new _t;e.deleteAttribute("uv");let t=new gn({side:Ln}),n=new gn,s=new Sn(16777215,900,28,2);s.position.set(.418,16.199,.3),this.add(s);let r=new ve(e,t);r.position.set(-.757,13.219,.717),r.scale.set(31.713,28.305,28.591),this.add(r);let o=new Ci(e,n,6),a=new cn;a.position.set(-10.906,2.009,1.846),a.rotation.set(0,-.195,0),a.scale.set(2.328,7.905,4.651),a.updateMatrix(),o.setMatrixAt(0,a.matrix),a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),a.updateMatrix(),o.setMatrixAt(1,a.matrix),a.position.set(6.167,.857,7.803),a.rotation.set(0,.561,0),a.scale.set(3.927,6.285,3.687),a.updateMatrix(),o.setMatrixAt(2,a.matrix),a.position.set(-2.017,.018,6.124),a.rotation.set(0,.333,0),a.scale.set(2.002,4.566,2.064),a.updateMatrix(),o.setMatrixAt(3,a.matrix),a.position.set(2.291,-.756,-2.621),a.rotation.set(0,-.286,0),a.scale.set(1.546,1.552,1.496),a.updateMatrix(),o.setMatrixAt(4,a.matrix),a.position.set(-2.193,-.369,-5.547),a.rotation.set(0,.516,0),a.scale.set(3.875,3.487,2.986),a.updateMatrix(),o.setMatrixAt(5,a.matrix),this.add(o);let l=new ve(e,Uo(50));l.position.set(-16.116,14.37,8.208),l.scale.set(.1,2.428,2.739),this.add(l);let c=new ve(e,Uo(50));c.position.set(-16.109,18.021,-8.207),c.scale.set(.1,2.425,2.751),this.add(c);let h=new ve(e,Uo(17));h.position.set(14.904,12.198,-1.832),h.scale.set(.15,4.265,6.331),this.add(h);let u=new ve(e,Uo(43));u.position.set(-.462,8.89,14.52),u.scale.set(4.38,5.441,.088),this.add(u);let d=new ve(e,Uo(20));d.position.set(3.235,11.486,-12.541),d.scale.set(2.5,2,.1),this.add(d);let f=new ve(e,Uo(100));f.position.set(0,20,0),f.scale.set(1,.1,1),this.add(f)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function Uo(i){return new Ra({color:0,emissive:16777215,emissiveIntensity:i})}Tn();Tn();var cl=class i extends ve{constructor(){let e=i.SkyShader,t=new un({name:e.name,uniforms:ii.clone(e.uniforms),vertexShader:e.vertexShader,fragmentShader:e.fragmentShader,side:Ln,depthWrite:!1});super(new _t(1,1,1),t),this.isSky=!0}};cl.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new O},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0}},vertexShader:`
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

		}`};var ps=i=>new Ze(i),Fo=(i,e,t)=>{let n=Math.min(1,Math.max(0,(t-i)/(e-i)));return n*n*(3-2*n)},Oo=()=>{let i=new Date;return i.getHours()+i.getMinutes()/60+i.getSeconds()/3600},wn=-9.5;function u0(i,{center:e,mobile:t}){let n=new ft;i.add(n);let s=new cl;s.scale.setScalar(900),n.add(s);let r=s.material.uniforms;Object.assign(r.turbidity,{value:4.5}),r.rayleigh.value=1.4,r.mieCoefficient.value=.004,r.mieDirectionalG.value=.82,r.cloudCoverage.value=.42,r.cloudDensity.value=.5,r.cloudElevation.value=.6,r.gain={value:1},r.night={value:0},r.moonDir={value:new O(0,1,0)},s.material.fragmentShader=s.material.fragmentShader.replace("uniform float time;",`uniform float time;uniform float gain;uniform float night;uniform vec3 moonDir;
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
     gl_FragColor = vec4( texColor, 1.0 );`);let o=n.children.length,a=q=>new gn(q),l=(q,V,H)=>{let ee=document.createElement("canvas");ee.width=q,ee.height=V,H(ee.getContext("2d"),q,V);let N=new Mi(ee);return N.colorSpace=on,N.anisotropy=8,N},c=9,h=()=>(c=c*16807%2147483647)/2147483647,u=l(1024,256,(q,V,H)=>{q.fillStyle="#2b2b2e",q.fillRect(0,0,V,H);for(let ee=0;ee<9e3;ee++)q.fillStyle=`rgba(${120+h()*80|0},${120+h()*80|0},${120+h()*80|0},.08)`,q.fillRect(h()*V,h()*H,2,2);q.fillStyle="#d8c890";for(let ee=0;ee<V;ee+=64)q.fillRect(ee,H/2-3,34,6);q.fillStyle="#bbb",q.fillRect(0,10,V,4),q.fillRect(0,H-14,V,4)});u.wrapS=Yn,u.repeat.set(12,1);let d=new ve(new Zt(240,9),a({map:u,roughness:.85}));d.rotation.x=-Math.PI/2,d.position.set(0,wn,-9),d.receiveShadow=!0,n.add(d);let f=a({color:7828332,roughness:.9});[[-3.2,4],[-14.8,4]].forEach(([q,V])=>{let H=new ve(new _t(240,.18,V),f);H.position.set(0,wn+.09,q),H.receiveShadow=!0,n.add(H)});let g=new ve(new Zt(600,600),a({color:2237982,roughness:1}));g.rotation.x=-Math.PI/2,g.position.set(0,wn-.02,-200),n.add(g);let M=(q,V)=>l(256,512,(H,ee,N)=>{if(H.fillStyle=q?"#000":V,H.fillRect(0,0,ee,N),!q)for(let ne=0;ne<4e3;ne++)H.fillStyle=`rgba(0,0,0,${h()*.08})`,H.fillRect(h()*ee,h()*N,3,3);for(let ne=14;ne<N-20;ne+=32)for(let j=12;j<ee-20;j+=30)q?h()<.24&&(H.fillStyle=["#ffcf86","#ffe4b0","#bcd8ff","#ffb070","#fff3d6"][h()*5|0],H.globalAlpha=.55+h()*.45,H.fillRect(j+3,ne+4,13,15),H.globalAlpha=1,h()<.4&&(H.fillStyle="rgba(0,0,0,.6)",H.fillRect(j+2,ne+2,7,20))):(H.fillStyle="#1b2028",H.fillRect(j,ne,20,24),H.fillStyle="rgba(160,190,220,.25)",H.fillRect(j+2,ne+2,8,10),H.fillStyle="rgba(255,255,255,.35)",H.fillRect(j-1,ne+24,22,2))}),m=["#8a5a44","#7a6a5a","#a07a5a","#5b5550","#9a8f80","#6e4a3a","#b8a890"],p=[],y=(q,V,H,ee,N,ne)=>{let j=M(!1,m[ne%m.length]),E=M(!0);[j,E].forEach(he=>{he.wrapS=he.wrapT=Yn,he.repeat.set(Math.max(.3,H/20),N/45)});let D=a({map:j,emissiveMap:E,emissive:16777215,emissiveIntensity:0,roughness:.85}),z=new ve(new _t(H,N,ee),D);z.position.set(q,wn+N/2,V),z.castShadow=z.receiveShadow=!0,n.add(z),p.push(D);let ce=new ve(new _t(H+.3,.4,ee+.3),a({color:3815478,roughness:.9}));if(ce.position.set(q,wn+N+.2,V),n.add(ce),h()<.5){let he=new ve(new Ot(.9,.9,1.6,12),a({color:5917242,roughness:.9}));he.position.set(q+H*.2,wn+N+1.2,V),n.add(he)}},_=["#1d3b2f","#3b1d24","#22283b","#3a2f1a","#2a2a2a"].map((q,V)=>l(256,128,(H,ee,N)=>{H.fillStyle=q,H.fillRect(0,0,ee,N),H.fillStyle=["#e9d8a6","#f2f2f2","#ffcf86","#a6e3d8","#ff8f70"][V],H.font="bold 30px Arial",H.textAlign="center",H.fillText(["DELI","LAUNDRY","BOOKS","RECORDS","PIZZA"][V],ee/2,38),H.fillStyle="#0d1014",H.fillRect(10,52,ee-20,N-58),H.fillStyle="rgba(255,220,160,.5)";for(let ne=0;ne<7;ne++)H.fillRect(20+h()*(ee-60),60+h()*40,10+h()*24,8+h()*20);H.fillStyle="rgba(255,255,255,.18)",H.fillRect(14,56,ee*.35,4)})),S=_.map(q=>{let V=q.image,H=document.createElement("canvas");H.width=V.width,H.height=V.height;let ee=H.getContext("2d");ee.drawImage(V,0,0),ee.globalCompositeOperation="multiply",ee.fillStyle="#bbb",ee.fillRect(0,0,H.width,H.height);let N=new Mi(H);return N.colorSpace=on,N}),R=_.map((q,V)=>a({map:q,emissiveMap:S[V],emissive:16777215,emissiveIntensity:0,roughness:.4})),T=a({color:4867136,roughness:.8}),v=a({color:1842464,metalness:.5,roughness:.6}),b=[8003359,2050606,2240591,7033888],I=-70;for(;I<70;){let q=7+h()*10,V=6.5+h()*6.5,H=I+q/2,ee=-19;y(H,-25,q,12,V,h()*9|0);let N=h()*5|0,ne=new ve(new Zt(q*.86,3),R[N]);ne.position.set(H,wn+1.7,ee+.03),n.add(ne);let j=new ve(new _t(q*.8,.08,1.1),a({color:b[h()*4|0],roughness:.9}));if(j.position.set(H,wn+3.35,ee+.55),j.rotation.x=.25,n.add(j),[[wn+3.6,.25,.3],[wn+V-.25,.5,.6]].forEach(([E,D,z])=>{let ce=new ve(new _t(q+.1,D,z),T);ce.position.set(H,E,ee+z/2),n.add(ce)}),h()<.5&&V>8.5){let E=H+(h()-.5)*q*.3;for(let D=wn+6.2;D<wn+V-1;D+=2.9){let z=new ve(new _t(2.6,.06,1),v);z.position.set(E,D,ee+.5),n.add(z);let ce=new ve(new _t(2.6,.9,.03),v);ce.position.set(E,D+.45,ee+1),n.add(ce);let he=new ve(new _t(.4,3.1,.04),v);he.position.set(E+.9,D-1.4,ee+.75),he.rotation.x=.3,n.add(he)}}I+=q+.1}for(let q=0;q<26;q++)y(-110+q*9+h()*4,-60-h()*30,9+h()*8,10+h()*8,22+h()*50,h()*9|0);let A=l(2048,256,(q,V,H)=>{let ee=0;for(;ee<V;){let N=20+h()*50,ne=40+h()*190;q.fillStyle="#fff",q.fillRect(ee,H-ne,N,ne),h()<.2&&q.fillRect(ee+N/2-1,H-ne-30,2,30),ee+=N+h()*4}}),F=l(2048,256,(q,V,H)=>{q.fillStyle="#000",q.fillRect(0,0,V,H);for(let ee=0;ee<2600;ee++)q.fillStyle=["#ffd890","#fff0c8","#9fc8ff"][h()*3|0],q.globalAlpha=h(),q.fillRect(h()*V,H-h()*180,2,2);q.globalAlpha=1}),L=new $t({map:A,transparent:!0,color:7042180,fog:!1,depthWrite:!1,side:Ln,alphaTest:.5}),G=new $t({map:F,transparent:!0,blending:Gn,fog:!1,depthWrite:!1,side:Ln,opacity:0}),U=new Ot(260,260,60,64,1,!0,Math.PI*.65,Math.PI*.7),X=new ve(U,L),J=new ve(U,G);X.position.set(0,wn+28,0),J.position.copy(X.position),J.scale.setScalar(.999),n.add(X,J);let $=a({color:2763824,metalness:.6,roughness:.5}),xe=new gn({color:546,emissive:16757596,emissiveIntensity:0}),se=l(64,64,q=>{let V=q.createRadialGradient(32,32,0,32,32,32);V.addColorStop(0,"rgba(255,200,130,1)"),V.addColorStop(.25,"rgba(255,170,90,.45)"),V.addColorStop(1,"rgba(255,150,60,0)"),q.fillStyle=V,q.fillRect(0,0,64,64)}),ye=new Gi({map:se,blending:Gn,depthWrite:!1,transparent:!0,opacity:0,fog:!1}),fe=[];[[-4.6,-1,3],[-13.4,1,-2]].forEach(([q,V,H])=>{for(let ee=-7;ee<=7;ee++){let N=ee*10+H,ne=new ve(new Ot(.07,.12,6,8),$);ne.position.set(N,wn+3,q),n.add(ne);let j=new ve(new Ot(.2,.24,.7,8),$);j.position.set(N,wn+.35,q),n.add(j);let E=new ve(new _t(.07,.07,1.4),$);E.position.set(N,wn+5.95,q+V*.65),n.add(E);let D=new ve(new _t(.4,.14,.6),xe);D.position.set(N,wn+5.9,q+V*1.3),n.add(D);let z=new ts(ye);z.scale.set(3,3,1),z.position.set(N,wn+5.75,q+V*1.3),n.add(z),fe.push([N,q+V*1.3])}});let _e=l(128,128,q=>{let V=q.createRadialGradient(64,64,0,64,64,64);V.addColorStop(0,"rgba(255,180,100,.9)"),V.addColorStop(1,"rgba(255,150,60,0)"),q.fillStyle=V,q.fillRect(0,0,128,128)}),Be=new $t({map:_e,transparent:!0,blending:Gn,depthWrite:!1,opacity:0,fog:!1});fe.forEach(([q,V])=>{let H=new ve(new Zt(9,9),Be);H.rotation.x=-Math.PI/2,H.position.set(q,wn+.2,V),n.add(H)});let de=a({color:3878178,roughness:1}),we=l(256,256,(q,V,H)=>{q.clearRect(0,0,V,H);for(let ee=0;ee<150;ee++){let N=h()*6.28,ne=Math.sqrt(h())*108,j=128+Math.cos(N)*ne,E=128+Math.sin(N)*ne;q.save(),q.translate(j,E),q.rotate(h()*6.28);let D=60+h()*70|0;q.fillStyle=`rgb(${D*.45|0},${D},${D*.35|0})`,q.beginPath(),q.ellipse(0,0,7+h()*4,3.5+h()*2,0,0,6.28),q.fill(),q.restore()}}),Le={value:0},Ge=a({map:we,alphaTest:.45,side:bn,roughness:.8});Ge.onBeforeCompile=q=>{q.uniforms.uT=Le,q.vertexShader=`uniform float uT;
`+q.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vec3 ip=instanceMatrix[3].xyz;float gw=sin(uT*.9+ip.x*.07)*.5+.5;float w=(sin(uT*1.6+ip.x*.4+ip.y*.9)*.07+sin(uT*4.3+ip.z*2.1+position.x*3.)*.025)*(.4+gw);transformed.x+=w*(1.+position.y*.6);transformed.y+=w*.4*position.x;`)};let Pe=[];for(let q=-7;q<=7;q++)Pe.push([q*11-4+h()*3,-16.2]),Math.abs(q*11+2)>6&&Pe.push([q*11+2+h()*2,-2.6]);let Ue=34,lt=new Ci(new Zt(1.5,1.5),Ge,Pe.length*Ue);lt.castShadow=!0;let We=new ct,ot=new _n,ue=new pi,Y=new O,Z=new O,x=0,Me=[];Pe.forEach(([q,V])=>{let H=3+h()*1.2,ee=1.7+h()*.6,N=new ft;N.position.set(q,wn,V),n.add(N),Me.push(N);let ne=new ve(new Ot(.12,.2,H,7),de);ne.position.y=H/2,ne.castShadow=!0,N.add(ne);for(let j=0;j<4;j++){let E=1.2+h()*.6,D=new ve(new Ot(.04,.08,E,5),de),z=j*1.57+h()*.6;D.position.set(Math.cos(z)*E*.3,H-.3+h()*.5,Math.sin(z)*E*.3),D.rotation.set(Math.sin(z)*.8,0,-Math.cos(z)*.8),N.add(D)}for(let j=0;j<Ue;j++){let E=h()*6.28,D=h()*2-1,z=Math.cbrt(h());Y.set(q+Math.cos(E)*Math.sqrt(1-D*D)*ee*z,wn+H+.7+D*ee*.8*z,V+Math.sin(E)*Math.sqrt(1-D*D)*ee*z),ue.set(h()*6.28,h()*6.28,h()*6.28),ot.setFromEuler(ue);let ce=.8+h()*.6;Z.set(ce,ce,ce),We.compose(Y,ot,Z),lt.setMatrixAt(x++,We)}}),lt.instanceMatrix.needsUpdate=!0,n.add(lt);let Ee=new ve(new _t(240,.12,.9),a({color:3096612,roughness:1}));Ee.position.set(0,wn+.2,-1.6),n.add(Ee);{n.updateMatrixWorld(!0);let q=new ct().copy(n.matrixWorld).invert(),V=new Map;n.children.slice(o).forEach(H=>H.traverse(ee=>{ee.isMesh&&!ee.isInstancedMesh&&!Array.isArray(ee.material)&&ee.geometry.index&&(V.get(ee.material)||V.set(ee.material,[]).get(ee.material)).push(ee)})),V.forEach((H,ee)=>{if(H.length<2)return;let N=H.map(E=>{let D=E.geometry.clone();for(let z of Object.keys(D.attributes))["position","normal","uv"].includes(z)||D.deleteAttribute(z);return D.applyMatrix4(new ct().multiplyMatrices(q,E.matrixWorld))}),ne=Xm(N,!1);if(!ne)return;let j=new ve(ne,ee);j.castShadow=H.some(E=>E.castShadow),j.receiveShadow=H.some(E=>E.receiveShadow),j.renderOrder=H[0].renderOrder,H.forEach(E=>E.parent.remove(E)),n.add(j)})}let Je=[9051164,1846346,14211280,2236962,5267562,11569706],ze=q=>{let V=new ft,H=a({color:q,metalness:.6,roughness:.35}),ee=new ve(new _t(4.2,.75,1.8),H);ee.position.y=.65,V.add(ee);let N=new ve(new _t(2.2,.6,1.6),a({color:1053720,metalness:.8,roughness:.15}));N.position.set(-.2,1.3,0),V.add(N);let ne=a({color:273,roughness:.8});return[[-1.3,.85],[1.3,.85],[-1.3,-.85],[1.3,-.85]].forEach(([j,E])=>{let D=new ve(new Ot(.34,.34,.25,12),ne);D.rotation.x=Math.PI/2,D.position.set(j,.34,E),V.add(D)}),V.traverse(j=>{j.isMesh&&(j.castShadow=!0)}),V};for(let q=0;q<7;q++){let V=ze(Je[q%6]);V.position.set(-50+q*15+h()*5,wn,-5.9),n.add(V)}let $e=new Gi({map:se,color:15660287,blending:Gn,depthWrite:!1,transparent:!0,fog:!1}),mt=new Gi({map:se,color:16719904,blending:Gn,depthWrite:!1,transparent:!0,fog:!1}),et=[0,1,2,3].map(q=>{let V=ze(Je[(q*2+1)%6]),H=q%2?1:-1;return V.userData={dir:H,sp:8+h()*6,x:-80+h()*160,lane:H>0?-7.6:-10.4},V.rotation.y=H>0?0:Math.PI,[[2.15,.55],[2.15,-.55]].forEach(([ee,N])=>{let ne=new ts($e);ne.position.set(ee,.7,N),ne.scale.setScalar(.9),V.add(ne)}),[[-2.15,.6],[-2.15,-.6]].forEach(([ee,N])=>{let ne=new ts(mt);ne.position.set(ee,.75,N),ne.scale.setScalar(.5),V.add(ne)}),n.add(V),V}),W=[];{let q=[2763312,6957610,2771562,13154458,3824186,9071146,1118481,11553386],V=[14725258,9067066,13146746,5913130,1578e4];for(let H=0;H<18;H++){let ee=new ft,N=a({color:q[H%q.length],roughness:.85}),ne=a({color:2237482,roughness:.9}),j=new ve(new xa(.22,.62,4,8),N);j.position.y=1.15,ee.add(j);let E=new ve(new Mn(.12,10,8),a({color:V[H%V.length],roughness:.7}));E.position.y=1.68,ee.add(E);let D=[0,1].map(ce=>{let he=new ft;he.position.set(0,.85,ce?.1:-.1);let re=new ve(new _t(.12,.85,.12),ne);return re.position.y=-.42,he.add(re),ee.add(he),he});if(H%4===0){let ce=new ve(new _t(.6,.3,.22),a({color:[9071178,546,15261904][H%3],roughness:.9}));ce.position.set(.9,.35,.25),ee.add(ce)}if(H%5===1){let ce=new ve(new As(.55,.25,12),a({color:273,roughness:.5}));ce.position.y=2.1,ee.add(ce)}ee.traverse(ce=>{ce.isMesh&&(ce.castShadow=!0)});let z=H%2?1:-1;ee.userData={dir:z,sp:1.1+h()*.6,x:-70+h()*140,z:H%2?-2.6-h()*1.2:-14.2-h()*1.2,L:D,ph:h()*6},ee.rotation.y=z>0?0:Math.PI,n.add(ee),W.push(ee)}}let St=new ts(new Gi({map:se,color:16728128,blending:Gn,depthWrite:!1,transparent:!0,fog:!1}));St.scale.setScalar(1.5),n.add(St),i.fog=new aa(10466508,.0042);let st=new nr(16773312,0);st.castShadow=!0,st.target.position.set(-.5,.6,-1.2),i.add(st,st.target),Object.assign(st.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),st.shadow.bias=-3e-4,st.shadow.normalBias=.03;let dt=new nr(9085183,0);dt.castShadow=!t,dt.shadow.mapSize.set(1024,1024),Object.assign(dt.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),dt.shadow.normalBias=.03,i.add(dt,dt.target),dt.target.position.copy(st.target.position);let Ie=new La(3818096,1314314,.4);i.add(Ie);let Rt=new Sn(10465535,0,7,2);Rt.position.set(e.x+.3,e.y-.1,e.z+.6),i.add(Rt);let Xe={hem:ps(2765400)},at={hem:ps(11569802)},B={hem:ps(13624575)},w={hour:12,day:1,sunEl:60,exposure:1,group:n},ae=(q,V,H)=>new O(Math.sin(q*Math.PI/180)*Math.cos(V*Math.PI/180),Math.sin(V*Math.PI/180),-Math.cos(q*Math.PI/180)*Math.cos(V*Math.PI/180)).multiplyScalar(H),Te=new O;function Se(q){q=(q%24+24)%24,w.hour=q;let V=Math.sin((q-6)/12*Math.PI)*62,H=(q+12)%24,ee=Math.sin((H-6)/12*Math.PI)*50,N=(q-12)*9,ne=(H-12)*9,j=Fo(-6,10,V),E=Math.exp(-Math.pow((V-2)/9,2));w.day=j,w.sunEl=V,w.dusk=E,Te.copy(ae(N,V,1)),r.sunPosition.value.copy(Te),r.moonDir.value.copy(ae(ne,Math.max(ee,4),1)),r.gain.value=Fo(-12,2,V),r.night.value=1-Fo(-8,6,V),r.cloudCoverage.value=.38+.1*Math.sin(q*.7),st.position.copy(e).add(ae(N,Math.max(5,V),14)),st.intensity=3.2*Fo(0,12,V),st.color.set(16773592).lerp(ps(16746560),E),dt.position.copy(e).add(ae(ne,Math.max(10,ee),14)),dt.intensity=(.35+.9*Fo(-2,10,ee))*(1-j),Ie.color.copy(Xe.hem).lerp(B.hem,j).lerp(at.hem,E*.6),Ie.groundColor.set(789e3).lerp(ps(6969930),j),Ie.intensity=.42+.68*j,Rt.color.set(8361432).lerp(ps(13624063),j).lerp(ps(16752752),E*.7),Rt.intensity=.6+2*j;let D=1-Fo(-6,6,V);return p.forEach((z,ce)=>z.emissiveIntensity=D*1.15),G.opacity=D,L.color.set(9082536).lerp(ps(724502),D),xe.emissiveIntensity=D*6,R.forEach(z=>z.emissiveIntensity=.15+D*1.4),ye.opacity=D,Be.opacity=D*.55,$e.opacity=.15+D*.85,mt.opacity=.2+D*.8,i.fog.color.set(658968).lerp(ps(11124696),j).lerp(ps(13144192),E*.5),w.exposure=1.3-.5*j,w.nightk=D,w}w.setHour=Se,w.sunL=st,w.moonL=dt,w.hemi=Ie,w.spill=Rt,w.sky=s;let De=0;return w.tick=(q,V=.016)=>{r.time.value=q,Le.value=q,et.forEach(ee=>{let N=ee.userData;N.x+=N.dir*N.sp*V,N.x>90&&(N.x=-90),N.x<-90&&(N.x=90),ee.position.set(N.x,wn,N.lane)}),W.forEach(ee=>{let N=ee.userData;N.x+=N.dir*N.sp*V,N.x>75&&(N.x=-75),N.x<-75&&(N.x=75),N.ph+=V*N.sp*3.6,ee.position.set(N.x,wn+.18+Math.abs(Math.sin(N.ph))*.04,N.z),N.L[0].rotation.z=Math.sin(N.ph)*.5,N.L[1].rotation.z=-Math.sin(N.ph)*.5}),De+=V;let H=De*.012%1;St.position.set(-200+H*400,80+Math.sin(H*6)*4,-180),St.material.opacity=(Math.sin(q*6)>.6?1:0)*w.nightk},Se(Oo()),w}Tn();var d0="n0ise-room-spray2",f0=i=>()=>{i|=0,i=i+1831565813|0;let e=Math.imul(i^i>>>15,1|i);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},p0=["#e8152f","#ff6a00","#ffd400","#c6ff00","#19c3ff","#2a44ff","#ff2bd6","#ffffff","#111111","#7b5cff"],Bo=new Map;function _1(i,e){e=Math.max(2,Math.round(e));let t=i+e;if(Bo.has(t))return Bo.get(t);let n=document.createElement("canvas");n.width=n.height=e*2;let s=n.getContext("2d"),r=s.createRadialGradient(e,e,0,e,e,e),o=new Ze(i),a=`${o.r*255|0},${o.g*255|0},${o.b*255|0}`;return r.addColorStop(0,`rgba(${a},.82)`),r.addColorStop(.35,`rgba(${a},.58)`),r.addColorStop(.7,`rgba(${a},.18)`),r.addColorStop(1,`rgba(${a},0)`),s.fillStyle=r,s.fillRect(0,0,e*2,e*2),Bo.set(t,n),Bo.size>200&&Bo.delete(Bo.keys().next().value),n}function m0({paintCv:i,paintTex:e,paint:t,camera:n,dom:s,panel:r,onChange:o,sfx:a,scene:l}){let c=i.getContext("2d"),h=i.width/2048,u=[],d=null,f=!1,g=[],M={color:p0[0],size:30,drips:!0,flow:.7},m=new Sr,p=new Ae,y=(ue,Y,Z,x)=>{let Me=f0(ue.seed+x*977),Ee=ue.r*h,Je=ue.f??.7;c.globalAlpha=.42*Je+.16;let ze=_1(ue.c,Ee*1.25);c.drawImage(ze,Y-ze.width/2+(Me()-.5)*Ee*.15,Z-ze.height/2+(Me()-.5)*Ee*.15),c.fillStyle=ue.c;let $e=Math.round(14+Ee*.9);for(let mt=0;mt<$e;mt++){let et=Me()*6.283,W=Me(),St=W<.7?Math.pow(Me(),.8)*Ee*1.1:Ee*(1.1+Me()*1.1),st=(.5+Me()*1.3)*Math.max(.7,h);c.globalAlpha=(W<.7?.22:.4)*(.5+Me()*.5),c.fillRect(Y+Math.cos(et)*St,Z+Math.sin(et)*St,st,st)}c.globalAlpha=1},_=ue=>{let Y=f0(ue.x*31+ue.y);c.strokeStyle=ue.c,c.fillStyle=ue.c,c.lineCap="round",c.globalAlpha=.92,c.lineWidth=ue.w,c.beginPath(),c.moveTo(ue.x,ue.y);let Z=ue.x,x=Math.max(2,ue.l/6|0);for(let Me=1;Me<=x;Me++)Z+=(Y()-.5)*.8*h,c.lineTo(Z,ue.y+ue.l*Me/x);c.stroke(),c.lineWidth=ue.w*.55,c.beginPath(),c.moveTo(ue.x,ue.y),c.lineTo(Z,ue.y+ue.l*.9),c.stroke(),c.beginPath(),c.ellipse(Z,ue.y+ue.l,ue.w*.72,ue.w*.95,0,0,7),c.fill(),c.globalAlpha=1},S=ue=>{if(ue.t==="d")_(ue);else for(let Y=0;Y<ue.p.length;Y+=2)y(ue,ue.p[Y],ue.p[Y+1],Y)},R=()=>{c.clearRect(0,0,i.width,i.height),u.forEach(S),e.needsUpdate=!0},T=()=>{try{let ue=JSON.stringify(u);ue.length<25e5&&localStorage.setItem(d0,ue)}catch{}};try{u=JSON.parse(localStorage.getItem(d0)||"[]")||[],u.length&&R()}catch{u=[]}let v=ue=>{let Y=s.getBoundingClientRect();return p.set((ue.clientX-Y.left)/Y.width*2-1,-((ue.clientY-Y.top)/Y.height)*2+1),m.setFromCamera(p,n),m.intersectObject(t)[0]},b=ue=>ue&&ue.uv?[ue.uv.x*i.width,(1-ue.uv.y)*i.height]:null,I=new ft;I.visible=!1,l&&l.add(I);let A=new gn({color:M.color,roughness:.35});{let ue=new tn({color:2105380,metalness:.7,roughness:.3,clearcoat:.6}),Y=new ve(new Ot(.033,.033,.19,24),ue);Y.rotation.z=Math.PI/2,I.add(Y);let Z=new ve(new Ot(.0335,.0335,.07,24),A);Z.rotation.z=Math.PI/2,Z.position.x=-.02,I.add(Z);let x=new ve(new Mn(.033,20,12,0,Math.PI*2,0,Math.PI/2),new gn({color:12106948,metalness:1,roughness:.25}));x.rotation.z=Math.PI/2,x.position.x=.095,I.add(x);let Me=new ve(new Ot(.009,.009,.018,12),new gn({color:15658734,roughness:.6}));Me.rotation.z=Math.PI/2,Me.position.x=.135,I.add(Me)}let F=L();function L(){return 600}let G=new Float32Array(F*3),U=new Float32Array(F*3),X=new Float32Array(F),J=new Qt;J.setAttribute("position",new Cn(G,3));let $=new Pi({color:M.color,size:.008,transparent:!0,opacity:.6,depthWrite:!1,sizeAttenuation:!0}),xe=new Vi(J,$);xe.frustumCulled=!1,l&&l.add(xe);let se=0,ye=new O(1,0,0),fe=new O,_e=new O,Be=!1;function de(ue){if(!ue)return;fe.copy(ue.point),_e.copy(n.position).sub(fe).normalize();let Y=fe.clone().addScaledVector(ye,.17);Y.z+=.11,Y.y-=.07,I.position.lerp(Y,I.visible?.5:1),I.lookAt(fe),I.rotateY(-Math.PI/2),I.visible=!0}let we=null,Le=0,Ge=0,Pe=(ue,Y)=>{if(ue=Math.round(ue),Y=Math.round(Y),we){let Z=ue-we[0],x=Y-we[1],Me=Math.hypot(Z,x),Ee=Math.max(2,M.size*h*.28);if(Me<Ee){Le+=0;return}let Je=Math.ceil(Me/Ee);for(let ze=1;ze<=Je;ze++){let $e=Math.round(we[0]+Z*ze/Je),mt=Math.round(we[1]+x*ze/Je);d.p.push($e,mt),y(d,$e,mt,d.p.length-2)}Le=Math.max(0,Le-Me/(M.size*h)*.25)}else d.p.push(ue,Y),y(d,ue,Y,0);we=[ue,Y],e.needsUpdate=!0};s.addEventListener("pointerdown",ue=>{if(!f||ue.target!==s)return;let Y=v(ue),Z=b(Y);Z&&(s.setPointerCapture(ue.pointerId),de(Y),d={t:"s",c:M.color,r:M.size,f:M.flow,seed:Math.random()*1e9|0,p:[]},we=null,Le=0,Pe(Z[0],Z[1]),a&&a.rattle&&a.rattle(),a&&a.spray(!0),ue.preventDefault())}),s.addEventListener("pointermove",ue=>{if(!f){I.visible&&(I.visible=!1);return}let Y=v(ue);if(Be=!!Y,Y?de(Y):d||(I.visible=!1),!d)return;let Z=b(Y);Z&&Pe(Z[0],Z[1]),ue.preventDefault()});let Ue=()=>{d&&(d.p.length>2400&&(d.p.length=2400),u.push(d),d=null,we=null,T(),o&&o(),a&&a.spray(!1))};s.addEventListener("pointerup",Ue),s.addEventListener("pointercancel",Ue);let lt=0,We=ue=>{if(d&&we&&(Le+=ue,lt+=ue,lt>.06&&(lt=0,d.p.push(we[0],we[1]),y(d,we[0],we[1],d.p.length-2),e.needsUpdate=!0),M.drips&&Le>.55&&(Le=.1,g.push({x:we[0]+(Math.random()-.5)*M.size*h*.5,y:we[1]+M.size*h*.3,l:0,w:Math.max(2,M.size*h*(.1+Math.random()*.08)),c:M.color,sp:(40+Math.random()*50)*h,max:(70+Math.random()*220)*h}))),g=g.filter(Y=>{if(Y.l+=Y.sp*ue,c.fillStyle=Y.c,c.globalAlpha=.9,c.beginPath(),c.ellipse(Y.x,Y.y+Y.l,Y.w/2,Y.w*.6,0,0,7),c.fill(),c.globalAlpha=1,e.needsUpdate=!0,Y.sp*=Math.pow(.55,ue),Y.l>=Y.max||Y.sp<3*h){let Z={t:"d",c:Y.c,x:Math.round(Y.x),y:Math.round(Y.y),w:+Y.w.toFixed(1),l:Math.round(Y.l)};return u.push(Z),_(Z),T(),!1}return!0}),d&&I.visible){let Y=_e.set(.14,0,0).applyMatrix4(I.matrixWorld).clone(),Z=fe.clone().sub(Y),x=Z.length();Z.normalize();for(let Me=0;Me<14;Me++){let Ee=se++%F;G[Ee*3]=Y.x,G[Ee*3+1]=Y.y,G[Ee*3+2]=Y.z;let Je=x/(.09+Math.random()*.05),ze=.25;U[Ee*3]=(Z.x+(Math.random()-.5)*ze)*Je,U[Ee*3+1]=(Z.y+(Math.random()-.5)*ze)*Je,U[Ee*3+2]=(Z.z+(Math.random()-.5)*ze)*Je,X[Ee]=.12+Math.random()*.1}}for(let Y=0;Y<F;Y++)X[Y]>0&&(X[Y]-=ue,G[Y*3]+=U[Y*3]*ue,G[Y*3+1]+=U[Y*3+1]*ue,G[Y*3+2]+=U[Y*3+2]*ue,G[Y*3]<-2.99&&(G[Y*3]=-2.99,U[Y*3]=0,U[Y*3+1]*=.2,U[Y*3+2]*=.2),X[Y]<=0&&(G[Y*3+1]=-99));J.attributes.position.needsUpdate=!0};r.innerHTML=`<div class="ph"><b>Spray</b><span>drag on the wall \xB7 hold still to make it run</span></div>
   <div class="sw">${p0.map(ue=>`<button type="button" class="swc" data-c="${ue}" style="background:${ue}" aria-label="colour ${ue}"></button>`).join("")}<input type="color" id="spC" value="${M.color}" aria-label="custom colour"></div>
   <label>cap <input type="range" id="spS" min="6" max="90" value="${M.size}" aria-label="cap size"></label><label>flow <input type="range" id="spF" min="20" max="100" value="${M.flow*100}" aria-label="flow"></label><label class="chk"><input type="checkbox" id="spD" checked> drips</label>
   <div class="row"><button type="button" id="spU">Undo</button><button type="button" id="spX">Clear wall</button><button type="button" id="spOk" class="pri">Done</button></div>`;let ot=ue=>{M.color=ue,A.color.set(ue),$.color.set(ue),r.querySelectorAll(".swc").forEach(Y=>Y.classList.toggle("on",Y.dataset.c===ue))};return ot(M.color),r.querySelectorAll(".swc").forEach(ue=>ue.onclick=()=>{ot(ue.dataset.c),a&&a.rattle&&a.rattle()}),r.querySelector("#spC").oninput=ue=>ot(ue.target.value),r.querySelector("#spS").oninput=ue=>M.size=+ue.target.value,r.querySelector("#spF").oninput=ue=>M.flow=ue.target.value/100,r.querySelector("#spD").onchange=ue=>M.drips=ue.target.checked,r.querySelector("#spU").onclick=()=>{for(u.pop();u.length&&u[u.length-1].t==="d"&&u.length>1&&u[u.length-2].t==="d";)u.pop();R(),T()},r.querySelector("#spX").onclick=()=>{u.length&&!confirm("Wipe all the paint off the wall?")||(u=[],R(),T())},{tick:We,set active(ue){f=ue,ue||(I.visible=!1)},get active(){return f},get count(){return u.length},clear(){u=[],R(),T()},st:M,sel:ot}}Tn();var cf=.045,af=30,or=13,Wt=Math.PI,ko=Wt*2,lf=(i,e,t)=>Math.min(t,Math.max(e,i)),Pt=i=>i/cf,Ei=i=>{for(;i>Wt;)i-=ko;for(;i<-Wt;)i+=ko;return i},ks=(i,e,t,n)=>i+(e-i)*(1-Math.exp(-t*n)),li={w:28,d:20},Xt={x:Pt(2.15),y:Pt(.652),z:Pt(.1)},Mt={x:7.4,z:2.6,R:4.2,F:1.4,H:2.7,half:5.4},uf=[{x0:-14,x1:-9.8,z0:-9.6,z1:-.6,dir:1,R:3.6,H:3.2},{x0:10,x1:14,z0:-9.6,z1:-4,dir:-1,R:3.2,H:2.8}],Uh=[{x0:-5,z0:4.2,x1:-1.4,z1:7,h:1.05,grind:1,name:"funbox"},{x0:-6.5,z0:-8.8,x1:1.5,z1:-7.9,h:.8,grind:1,name:"ledge"},{x0:2.2,z0:-6.8,x1:8,z1:-5,h:.35,grind:1,name:"manual pad"}],Dh=[{x0:-7.4,x1:-5,z0:4.2,z1:7,h:1.05,dir:1},{x0:-1.4,x1:1,z0:4.2,z1:7,h:1.05,dir:-1},{x0:Mt.x-Mt.half-3.2,x1:Mt.x-Mt.half,z0:Mt.z-2.6,z1:Mt.z+2.6,h:Mt.H,dir:1},{x0:9.6,x1:12.6,z0:-3.2,z1:-.8,h:1.2,dir:-1,kick:1}],x0=[{pts:[[-8,-2.6,1],[-.5,-2.6,1]],name:"rail"},{pts:[[2.4,-9.2,.9],[8.4,-9.2,.9]],name:"rail"}],Nh=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?(e-i.x0)/(i.x1-i.x0):(i.x1-e)/(i.x1-i.x0);return i.h*(i.kick?Math.pow(n,1.5):n)},hf=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?i.x1-e:e-i.x0,s=i.x1-i.x0-i.R;if(n<=s)return i.H;let r=1-Math.min(1,(n-s)/i.R);return i.H*(1-Math.sqrt(Math.max(0,1-r*r)))};function v0(i){if(i<=Mt.F)return .25;let e=Math.min(1,(i-Mt.F)/(Mt.R-Mt.F));return .25+(Mt.H-.25)*(1-Math.sqrt(Math.max(0,1-e*e)))}function M1(i,e){let t=0;if(Math.abs(i-Mt.x)<Mt.half&&Math.abs(e-Mt.z)<Mt.half){let n=Math.hypot(i-Mt.x,e-Mt.z);t=n<Mt.R?v0(n):Mt.H}for(let n of Uh)i>n.x0&&i<n.x1&&e>n.z0&&e<n.z1&&(t=Math.max(t,n.h));for(let n of Dh){let s=Nh(n,i,e);s!=null&&(t=Math.max(t,s))}for(let n of uf){let s=hf(n,i,e);s!=null&&(t=Math.max(t,s))}return t}var Lh={x0:Pt(-2.96),x1:Pt(2.96),z0:Pt(-2.47),z1:Pt(1.96)},An={x0:Pt(-.3),x1:Pt(1.43),z0:Pt(.02),z1:Pt(.2)},Ct={x0:Pt(-.6),x1:Pt(.6),z0:Pt(1.7),z1:Pt(1.96),R:3.6,H:3.4},ci={x0:Pt(-1.95),x1:Pt(-1.75),z0:Pt(.2),z1:Pt(.42),h:2.2},fn={x0:Pt(-.25),x1:Pt(.2),z0:Pt(.95),z1:Pt(1.05),h:1.1},Ui={x0:Pt(2.15-.725),x1:Pt(2.15+.725),z0:Pt(.1-.56),z1:Pt(.1+.56),h:Xt.y},S1=[[-.93,-2.48,-.87,-1.72,.76],[.87,-2.48,.93,-1.72,.76],[-.9,-2.46,-.44,-1.74,.76],[.52,-2.38,.72,-1.92,.46],[-.3,-2.34,0,-2.16,.12],[.2,-1.25,.3,-1.15,.5],[.95,-2.35,1.25,-2.05,.45],[-1.7,-2.3,-1.3,-2,.38],[-2,-2.5,-1.5,-2.1,.8],[-2.8,-.3,-2.4,.1,.45],[-2.85,-1.15,-2.5,-.75,.25],[1.4,.5,1.47,.57,.62],[2.83,.5,2.9,.57,.62],[1.4,-.4,1.47,-.33,.62],[2.83,-.4,2.9,-.33,.62],[1.66,-2.47,1.78,-2.33,.84]].map(([i,e,t,n,s])=>({x0:Pt(i),z0:Pt(e),x1:Pt(t),z1:Pt(n),h:Pt(s)})),hl=[{f:(i,e)=>0},{over:1,f:(i,e)=>i>Ui.x0&&i<Ui.x1&&e>Ui.z0&&e<Ui.z1?Xt.y+(Math.abs(i-Xt.x)<li.w/2&&Math.abs(e-Xt.z)<li.d/2?M1(i-Xt.x,e-Xt.z):0):null},{f:(i,e)=>i>An.x0&&i<An.x1&&e>An.z0&&e<An.z1?Xt.y*(i-An.x0)/(An.x1-An.x0):null},{f:(i,e)=>{if(i<Ct.x0||i>Ct.x1||e<Ct.z0||e>Ct.z1)return null;let t=Ct.z1-e,n=Ct.z1-Ct.z0-Ct.R;if(t<=n)return Ct.H;let s=1-Math.min(1,(t-n)/Ct.R);return Ct.H*(1-Math.sqrt(Math.max(0,1-s*s)))}},{f:(i,e)=>i>ci.x0&&i<ci.x1&&e>ci.z0&&e<ci.z1?ci.h*Math.pow((i-ci.x0)/(ci.x1-ci.x0),1.4):null},{f:(i,e)=>i>fn.x0&&i<fn.x1&&e>fn.z0&&e<fn.z1?fn.h:null}];function b1(){let i=[],e=(n,s,r)=>i.push({pts:n,name:s,closed:!!r}),t=(n,s,r)=>[n+Xt.x,s+Xt.z,r+Xt.y];for(let n of x0)e(n.pts.map(s=>t(...s)),n.name);for(let n of Uh)n.grind&&(e([t(n.x0,n.z0,n.h),t(n.x1,n.z0,n.h)],n.name),e([t(n.x0,n.z1,n.h),t(n.x1,n.z1,n.h)],n.name),e([t(n.x0,n.z0,n.h),t(n.x0,n.z1,n.h)],n.name),e([t(n.x1,n.z0,n.h),t(n.x1,n.z1,n.h)],n.name));{let s=[];for(let r=0;r<36;r++){let o=r/36*ko;s.push(t(Mt.x+Math.cos(o)*Mt.R,Mt.z+Math.sin(o)*Mt.R,Mt.H))}e(s,"bowl coping",!0)}for(let n of uf){let s=n.dir>0?n.x0+(n.x1-n.x0-n.R)*0+(n.x1-n.x0)-(n.x1-n.x0)+n.x0+(n.x1-n.x0)-(n.x1-n.x0):0,r=n.dir>0?n.x0+(n.x1-n.x0-n.R):n.x1-(n.x1-n.x0-n.R);e([t(r,n.z0,n.H),t(r,n.z1,n.H)],"coping")}return e([[Ct.x0,Ct.z0+(Ct.z1-Ct.z0-Ct.R),Ct.H],[Ct.x1,Ct.z0+(Ct.z1-Ct.z0-Ct.R),Ct.H]],"coping"),e([[Ui.x0,Ui.z0,Xt.y],[Ui.x1,Ui.z0,Xt.y],[Ui.x1,Ui.z1,Xt.y],[Ui.x0,Ui.z1,Xt.y]],"table edge",!0),e([[fn.x0,fn.z0,fn.h],[fn.x1,fn.z0,fn.h]],"book ledge"),e([[fn.x0,fn.z1,fn.h],[fn.x1,fn.z1,fn.h]],"book ledge"),e([[Pt(-1.5),Pt(-.35),1.05],[Pt(-.55),Pt(-.35),1.05]],"floor rail"),e([[An.x0+2,An.z0,0],[An.x1,An.z0,Xt.y]],"plank edge"),i}var g0=b1(),E1=[["N",Pt(.3),Pt(-.75),2.2],["0",Pt(0),Pt(-2.15),1.4],["I",Xt.x+Mt.x,Xt.z+Mt.z,Xt.y+Mt.H+3.4],["S",Pt(0),Pt(1.72),Ct.H+3],["E",Pt(.92),Pt(.11),Xt.y*.5+3.2]],T1={none:["kickflip",1,0,250,.36],left:["kickflip",1,0,250,.36],right:["heelflip",-1,0,260,.36],up:["tre flip",1,1,420,.46],down:["varial kickflip",1,.5,330,.42]},w1={none:["indy",90],left:["melon",100],right:["indy",90],up:["nosegrab",110],down:["tailgrab",110]};function y0(i,{table:e,mobile:t,sfx:n,onTrick:s,onCombo:r,onLetter:o,onSecret:a}){let l=new ft;l.scale.setScalar(cf),i.add(l);let c=new ft;c.position.set(Xt.x,Xt.y,Xt.z),l.add(c);let h=(E,D=.8,z=0)=>new gn({color:E,roughness:D,metalness:z}),u=h(10131086,.92),d=h(8223348,.92),f=h(13041408,.7),g=h(12633290,.3,.9),M=h(2105896,.9),m=h(13214314,.7),p=h(11043406,.75),y=(E,D,z=c)=>{let ce=new ve(E,D);return ce.castShadow=ce.receiveShadow=!0,z.add(ce),ce},_=(E,D,z,ce,he,re,Re,be=c)=>{let ge=y(new _t(E,D,z),ce,be);return ge.position.set(he,re,Re),ge},S=(E,D,z,ce,he,re,Re,be,ge=c,Ve=0,nt=0,vt=0)=>{let qt=new Zt(D-E,ce-z,he,re);qt.rotateX(-Wt/2),qt.translate((E+D)/2,0,(z+ce)/2);let ie=qt.attributes.position;for(let qe=0;qe<ie.count;qe++){let tt=Re(ie.getX(qe),ie.getZ(qe));ie.setY(qe,tt??-.01)}qt.computeVertexNormals();let Ce=y(qt,be,ge);return Ce.position.set(Ve,nt,vt),Ce},R=document.createElement("canvas");R.width=R.height=1024;{let E=R.getContext("2d");E.fillStyle="#8b877f",E.fillRect(0,0,1024,1024);for(let D=0;D<3e4;D++){let z=90+Math.random()*90|0;E.fillStyle=`rgba(${z},${z},${z-6},.1)`,E.fillRect(Math.random()*1024,Math.random()*1024,2,2)}E.strokeStyle="rgba(40,40,40,.35)",E.lineWidth=2;for(let D=0;D<1024;D+=128)E.beginPath(),E.moveTo(D,0),E.lineTo(D,1024),E.stroke(),E.beginPath(),E.moveTo(0,D),E.lineTo(1024,D),E.stroke();E.fillStyle="rgba(198,255,0,.55)",E.font="900 110px Arial Black,Arial",E.fillText("n0ise",90,960);for(let D=0;D<14;D++)E.fillStyle=`rgba(0,0,0,${.05+Math.random()*.08})`,E.beginPath(),E.ellipse(Math.random()*1024,Math.random()*1024,20+Math.random()*60,10+Math.random()*30,Math.random()*3,0,7),E.fill()}let T=new Mi(R);T.colorSpace=on,T.anisotropy=8;let v=h(16777215,.92);v.map=T;let b=new ve(new Zt(li.w,li.d),v);b.rotation.x=-Wt/2,b.receiveShadow=!0,c.add(b),_(li.w+.8,.9,li.d+.8,M,0,-.46,0).castShadow=!1,S(Mt.x-Mt.half,Mt.x+Mt.half,Mt.z-Mt.half,Mt.z+Mt.half,72,72,(E,D)=>{let z=Math.hypot(E-Mt.x,D-Mt.z);return z<Mt.R?v0(z):Mt.H},u),[[0,-1],[0,1],[-1,0],[1,0]].forEach(([E,D])=>_(E?.06:Mt.half*2,Mt.H,D?.06:Mt.half*2,d,Mt.x+E*Mt.half,Mt.H/2,Mt.z+D*Mt.half));{let E=new ve(new Rs(Mt.R,.09,8,72),g);E.rotation.x=Wt/2,E.position.set(Mt.x,Mt.H,Mt.z),E.castShadow=!0,c.add(E)}for(let E of uf){S(E.x0,E.x1,E.z0,E.z1,40,8,(ce,he)=>hf(E,ce,he),m);let D=E.dir>0?E.x0+(E.x1-E.x0-E.R):E.x1-(E.x1-E.x0-E.R),z=y(new Ot(.09,.09,E.z1-E.z0,10),g);z.rotation.x=Wt/2,z.position.set(D,E.H,(E.z0+E.z1)/2),_(.06,E.H,E.z1-E.z0,p,E.dir>0?E.x0:E.x1,E.H/2,(E.z0+E.z1)/2),[E.z0,E.z1].forEach(ce=>{let he=new Xi;he.moveTo(0,0);for(let be=0;be<=24;be++){let ge=E.x0+(E.x1-E.x0)*be/24;he.lineTo(ge,hf(E,ge,(E.z0+E.z1)/2)||0)}he.lineTo(E.x1,0);let re=new po(he),Re=y(re,p);Re.position.z=ce,Re.material=p,Re.material.side=bn})}for(let E of Uh)_(E.x1-E.x0,E.h,E.z1-E.z0,E.name==="funbox"?m:d,(E.x0+E.x1)/2,E.h/2,(E.z0+E.z1)/2),[[E.x0,E.z0,E.x1,E.z0],[E.x0,E.z1,E.x1,E.z1]].forEach(([D,z,ce])=>{y(new _t(ce-D+.05,.06,.08),g).position.set((D+ce)/2,E.h,z)});for(let E of Dh)S(E.x0,E.x1,E.z0,E.z1,16,4,(D,z)=>Nh(E,Math.min(E.x1-.001,Math.max(E.x0+.001,D)),Math.min(E.z1-.001,Math.max(E.z0+.001,z))),E.kick?m:f);for(let E of x0){let[D,z]=E.pts,ce=Math.hypot(z[0]-D[0],z[1]-D[1]),he=y(new Ot(.07,.07,ce,10),g);he.rotation.z=Wt/2,he.rotation.y=-Math.atan2(z[1]-D[1],z[0]-D[0]),he.position.set((D[0]+z[0])/2,D[2],(D[1]+z[1])/2);for(let re of[.05,.95])_(.12,D[2],.12,g,D[0]+(z[0]-D[0])*re,D[2]/2,D[1]+(z[1]-D[1])*re)}[[0,-li.d/2-.15,li.w,.3],[0,li.d/2+.15,li.w,.3],[-li.w/2-.15,0,.3,li.d],[li.w/2+.15,0,.3,li.d]].forEach(([E,D,z,ce])=>_(z,.4,ce,d,E,.2,D)),_(.12,3.4,.12,g,-12.5,1.7,8.5);let I=new ve(new Mn(.25,12,8),new $t({color:new Ze(16767392).multiplyScalar(2.5)}));I.position.set(-12.5,3.5,8.5),c.add(I),_(.3,1.6,.3,h(5913122),12.5,.8,8);{let E=new ve(new _r(1.6,1),h(3107386,.9));E.position.set(12.5,2.6,8),E.castShadow=!0,c.add(E)}{let E=_(An.x1-An.x0+.6,.35,An.z1-An.z0,m,0,0,0,l),D=Math.hypot(An.x1-An.x0,Xt.y),z=Math.atan2(Xt.y,An.x1-An.x0);E.geometry=new _t(D+.4,.35,An.z1-An.z0),E.rotation.z=z,E.position.set((An.x0+An.x1)/2,Xt.y/2-.18,(An.z0+An.z1)/2)}S(Ct.x0,Ct.x1,Ct.z0,Ct.z1,10,30,(E,D)=>hl[3].f(E,D),m,l);{let E=y(new Ot(.09,.09,Ct.x1-Ct.x0,10),g,l);E.rotation.z=Wt/2,E.position.set((Ct.x0+Ct.x1)/2,Ct.H,Ct.z0+(Ct.z1-Ct.z0-Ct.R))}[Ct.x0,Ct.x1].forEach(E=>{let D=new Xi;D.moveTo(Ct.z0,0);for(let ce=0;ce<=24;ce++){let he=Ct.z0+(Ct.z1-Ct.z0)*ce/24;D.lineTo(he,hl[3].f((Ct.x0+Ct.x1)/2,Math.min(Ct.z1-.001,he))||0)}D.lineTo(Ct.z1,0);let z=y(new po(D),p,l);z.material.side=bn,z.rotation.y=-Wt/2,z.position.x=E}),S(ci.x0,ci.x1,ci.z0,ci.z1,10,2,(E,D)=>hl[4].f(Math.min(ci.x1-.001,Math.max(ci.x0+.001,E)),Math.min(ci.z1-.001,Math.max(ci.z0+.001,D))),m,l);{let E=[8003364,2046554,14208952,2763306];for(let D=0;D<3;D++){let z=_(fn.x1-fn.x0-D*.6,fn.h/3,fn.z1-fn.z0-D*.2,h(E[D],.7),(fn.x0+fn.x1)/2+D*.2,fn.h/6+D*fn.h/3,(fn.z0+fn.z1)/2,l);z.rotation.y=(D-1)*.01}}{let E=g0.find(he=>he.name==="floor rail"),[D,z]=E.pts,ce=y(new Ot(.08,.08,z[0]-D[0],10),g,l);ce.rotation.z=Wt/2,ce.position.set((D[0]+z[0])/2,D[2],D[1]);for(let he of[.06,.94])_(.12,D[2],.12,g,D[0]+(z[0]-D[0])*he,D[2]/2,D[1],l)}let A=l.children.filter(E=>E!==c),F=E1.map(([E,D,z,ce])=>{let he=document.createElement("canvas");he.width=he.height=128;let re=he.getContext("2d");re.fillStyle="#c6ff00",re.font="900 110px Arial Black,Arial",re.textAlign="center",re.fillText(E,64,104);let Re=new Mi(he);Re.colorSpace=on;let be=new ts(new Gi({map:Re,transparent:!0,depthWrite:!1}));return be.scale.setScalar(2.2),be.position.set(D,ce,z),be.visible=!1,l.add(be),{ch:E,m:be,got:!1}}),L=new ft;l.add(L);let G=new ft;L.add(G);let U=new ft;G.add(U);{let E=new Xi,D=1.05,z=.3;E.moveTo(-D+z,-z),E.lineTo(D-z,-z),E.absarc(D-z,0,z,-Wt/2,Wt/2),E.lineTo(-D+z,z),E.absarc(-D+z,0,z,Wt/2,Wt*1.5);let ce=new yr(E,{depth:.08,bevelEnabled:!1,curveSegments:10});ce.rotateX(Wt/2),ce.translate(0,.42,0);let he=y(ce,[h(1315860,.95),h(15261904,.55)],U);he.position.y=0;let re=h(12106948,.35,.9);for(let Re of[-.62,.62]){_(.14,.12,.5,re,Re,.3,0,U);for(let be of[-.27,.27]){let ge=y(new Ot(.15,.15,.13,14),h(15920344,.5),U);ge.rotation.x=Wt/2,ge.position.set(Re,.17,be)}}}let X=new ft;G.add(X),X.position.y=.5;let J=h(13146746,.7),$=h(1908518,.85),xe=h(7038037,.9),se=h(16052714,.6),ye=h(13041408,.6),fe=(E,D,z)=>{let ce=new ft,he=y(new _t(D,E,D),z,ce);return he.position.y=-E/2,ce},_e=new ft;_e.position.y=.82,X.add(_e);let Be=[0,1].map(E=>{let D=fe(.42,.2,xe),z=fe(.42,.18,xe);D.position.set(E?.38:-.38,0,0),z.position.y=-.42,D.add(z);let ce=_(.34,.12,.2,se,.05,-.43,0,z);return _e.add(D),{th:D,sh:z}}),de=new ft;_e.add(de),_(.5,.62,.32,$,0,.33,0,de);let we=new ft;we.position.y=.78,de.add(we),y(new Mn(.2,14,12),J,we);{let E=y(new Mn(.215,14,8,0,ko,0,Wt/2),ye,we);E.position.y=.03;let D=_(.22,.03,.2,ye,.14,.05,0,we)}let Le=[0,1].map(E=>{let D=fe(.32,.13,$),z=fe(.3,.11,J);return D.position.set(0,.58,E?.24:-.24),z.position.y=-.32,D.add(z),de.add(D),{u:D,f:z}}),Ge=80,Pe=new Float32Array(Ge*3),Ue=new Float32Array(Ge*3),lt=new Float32Array(Ge),We=new Qt;We.setAttribute("position",new Cn(Pe,3));let ot=new Vi(We,new Pi({color:16760928,size:.1,transparent:!0,depthWrite:!1,blending:Gn}));ot.frustumCulled=!1,l.add(ot);let ue=0,Y=(E,D,z,ce=1)=>{let he=ue++%Ge;Pe.set([E,D,z],he*3),Ue.set([(Math.random()-.5)*4*ce,Math.random()*3.5*ce,(Math.random()-.5)*4*ce],he*3),lt[he]=.3+Math.random()*.2},Z=new ve(new is(1,20),new $t({color:0,transparent:!0,opacity:.35,depthWrite:!1}));Z.rotation.x=-Wt/2,Z.scale.set(1.3,.5,1),l.add(Z);let x={x:0,y:0,z:0,h:0,vh:0,sp:0,vy:0,air:!1,crouch:0,charge:0,jumpHeld:!1,airT:0,flip:null,flipT:0,grab:null,grabT:0,spin:0,spinV:0,manual:null,grind:null,bail:0,fakie:!1,pitch:0,roll:0,vert:!1,slopeVy:0,landT:0,snap:0,bal:0,push:0,ground:0,mode:"park",coasting:0},Me={list:[],base:0,mult:0,open:!1,end:0},Ee=0,Je=0,ze=(E,D)=>s&&s(E,D);function $e(E,D){Me.open=!0;let z=Me.list[Me.list.length-1];z&&z.n===E?z.k++:Me.list.push({n:E,k:1}),Me.base+=D,Me.mult++,Me.end=0,et()}let mt=()=>Me.list.map(E=>E.n+(E.k>1?" \xD7"+E.k:"")).join(" + ");function et(){r&&r({text:mt(),base:Math.round(Me.base),mult:Me.mult,score:Ee,bal:x.grind||x.manual?x.bal:null})}function W(){if(!Me.open)return;let E=Math.round(Me.base*Math.max(1,Me.mult));Ee+=E,Je=Math.max(Je,E),ze(`${mt()}`,`+${E.toLocaleString()}`),Me.list=[],Me.base=0,Me.mult=0,Me.open=!1,r&&r({text:"",base:0,mult:0,score:Ee,bal:null})}function St(E){x.bail>0||(x.bail=1.4,Me.list=[],Me.base=0,Me.mult=0,Me.open=!1,x.grind=null,x.manual=null,x.flip=null,x.grab=null,x.sp*=.25,n&&n.bail&&n.bail(),n&&n.grind&&n.grind(!1),ze(E||"bail",""),r&&r({text:"",base:0,mult:0,score:Ee,bal:null}),ne.rumble&&ne.rumble(.9,.35))}let st=.55;function dt(E,D,z,ce=st){let he=-1e9;for(let re of hl){let Re=re.f(E,D);Re!=null&&Re<=z+ce&&Re>he&&(he=Re)}return he}function Ie(E,D,z,ce,he){for(let re of hl){if(re.over){let be=re.f(E,D),ge=re.f(ce,he);if(be!=null&&ge==null&&z<be-.25&&z>be-3)return!0;continue}let Re=re.f(E,D);if(Re!=null&&Re>z+st+.15&&!(re.f(ce,he)!=null&&re.f(ce,he)>z-st))return!0}for(let re of S1)if(E>re.x0-.4&&E<re.x1+.4&&D>re.z0-.4&&D<re.z1+.4&&z<re.h-.2&&z+1.8>0)return!0;if(Math.abs(E-Xt.x)<li.w/2&&Math.abs(D-Xt.z)<li.d/2&&z>Xt.y-1){let re=E-Xt.x,Re=D-Xt.z,be=ce-Xt.x,ge=he-Xt.z;for(let nt of Uh)if(re>nt.x0&&re<nt.x1&&Re>nt.z0&&Re<nt.z1&&!(be>nt.x0&&be<nt.x1&&ge>nt.z0&&ge<nt.z1)&&z<Xt.y+nt.h-.25&&!Dh.some(vt=>Nh(vt,be,ge)!=null))return!0;let Ve=(nt,vt)=>Math.abs(nt-Mt.x)<Mt.half&&Math.abs(vt-Mt.z)<Mt.half;if(Ve(re,Re)&&!Ve(be,ge)&&z<Xt.y+Mt.H-.25&&!Dh.some(nt=>Nh(nt,be,ge)!=null))return!0}return E<Lh.x0||E>Lh.x1||D<Lh.z0||D>Lh.z1}let Rt=(E,D,z)=>{let he=dt(E,D,z,st+1.5),re=(Re,be)=>{let ge=dt(Re,be,he,1.2);return ge<-1e8?he:ge};return[(re(E+.12,D)-re(E-.12,D))/(2*.12),(re(E,D+.12)-re(E,D-.12))/(2*.12)]},Xe=!1;function at(E,D){if(E=Math.min(E,.033),x.bail>0){if(x.bail-=E,x.sp*=Math.pow(.2,E),x.x+=Math.cos(x.h)*x.sp*E,x.z+=Math.sin(x.h)*x.sp*E,x.air){x.vy-=af*E,x.y+=x.vy*E;let re=dt(x.x,x.z,x.y);x.y<=re&&(x.y=re,x.air=!1,x.vy=0)}x.bail<=0&&(x.air=!1,x.crouch=0,x.flip=null,x.spin=0,x.y=dt(x.x,x.z,x.y+.5)),ee(E),N(E);return}let z=lf(D.steer||0,-1,1),ce=!!D.jump;ce&&!Xe&&(x.jumpHeld=!0,x.charge=0),x.jumpHeld&&(x.charge=Math.min(.35,x.charge+E),x.crouch=ks(x.crouch,1,14,E));let he=Xe&&!ce&&x.jumpHeld;if(Xe=ce,he&&(x.jumpHeld=!1),x.grind){De(E,D,he,z),ee(E),N(E);return}if(x.air?ae(E,D,z):B(E,D,z,he),x.mode==="free"){for(let re of F)if(!re.got&&re.m.visible&&Math.hypot(x.x-re.m.position.x,x.y+1-re.m.position.y,x.z-re.m.position.z)<1.8){re.got=!0,re.m.visible=!1,n&&n.secret&&n.secret();let Re=F.filter(be=>be.got).length;o&&o(re.ch,Re,F.length),Re===F.length&&a&&a("letters")}}x.mode==="free"&&x.y>Xt.y-.5&&x.fromFloor&&!x.air&&(x.fromFloor=!1,a&&a("tabletop")),x.y<1&&!x.air&&(x.fromFloor=!0),Me.open&&!x.air&&!x.grind&&!x.manual&&(Me.end+=E,Me.end>.5&&W()),ee(E),N(E)}function B(E,D,z,ce){let[he,re]=Rt(x.x,x.z,x.y),Re=Math.cos(x.h),be=Math.sin(x.h),ge=he*Re+re*be,Ve=-he*be+re*Re,nt=z*(2.9-Math.min(1.4,Math.abs(x.sp)*.09))*(x.manual?.6:1);x.h+=nt*E,D.push>0&&!x.manual?x.sp<or&&(x.sp+=((or-x.sp)*1.8+Math.max(0,ge)*9)*E*D.push,x.push+=E*7):D.push<0?x.sp=Math.max(0,x.sp-16*E*-D.push):x.sp-=x.sp*.06*E+Math.sign(x.sp)*.35*E;let vt=Math.atan(ge);if(x.sp+=-af*.6*Math.sin(vt)*E,x.sp=lf(x.sp,-or*.7,or*1.6),x.sp<-.4&&(x.h=Ei(x.h+Wt),x.sp=-x.sp,x.fakie=!x.fakie),x.pitch=ks(x.pitch,vt,20,E),x.roll=ks(x.roll,Math.atan(Ve),20,E),ge>3.2&&x.sp>1){x.vSpeed=x.sp,w(x.sp*Math.sin(vt)*1.02,1.1,!0);return}if(ce){let gt=8.2+x.charge*10;w(gt+Math.max(0,x.sp*Math.sin(vt))*.9,x.sp*Math.cos(vt),!1),x.charge=0,n&&n.pop&&n.pop(),x.vert||$e(x.fakie?"nollie":"ollie",40);return}x.crouch=x.jumpHeld?x.crouch:ks(x.crouch,Math.max(0,.25-x.sp*.01),6,E),D.manual&&!x.manual&&x.sp>2&&(x.manual={t:0,nose:D.dir==="up"},x.bal=(Math.random()-.5)*.2,n&&n.click&&n.click()),x.manual&&(D.manual?(x.manual.t+=E,x.bal+=(x.bal*1.8+(Math.random()-.5)*1.2)*E+(D.balance||0)*2.6*E,Me.end=0,et(),Math.abs(x.bal)>1&&(x.manual=null,St("lost the manual"))):(x.manual.t>.3&&$e(x.manual.nose?"nose manual":"manual",Math.round(x.manual.t*80)),x.manual=null));let qt=x.sp*Math.cos(vt),ie=x.x+Math.cos(x.h)*qt*E,Ce=x.z+Math.sin(x.h)*qt*E;Ie(ie,Ce,x.y,x.x,x.z)?(Ie(ie,x.z,x.y,x.x,x.z)?Ie(x.x,Ce,x.y,x.x,x.z)||(x.z=Ce):(x.x=ie,x.h=Math.atan2(0,Math.cos(x.h))||x.h),x.sp>6&&(n&&n.bump&&n.bump(),ne.rumble&&ne.rumble(.4,.1)),x.sp*=.55,x.h=Ei(x.h+Wt*.08*(Math.random()<.5?-1:1))):(x.x=ie,x.z=Ce);let qe=x.y,tt=dt(x.x,x.z,x.y,st+Math.abs(ge)*qt*E*1.6);if(x.slopeVy=(tt-qe)/Math.max(E,1e-4),qe-tt>.12+Math.abs(qt)*E*.5){x.air=!0,x.airT=0,x.vy=Math.max(Math.min(x.lastSlopeVy||0,14),-2),x.vh=x.h,x.flip=null,x.grab=null,x.spin=0,x.vert=!1,x.manual=null,x.y=qe,x.startY=qe,x.vy>2&&!x.fakie&&$e("air",30);return}x.y=tt,x.lastSlopeVy=x.slopeVy,x.vh=x.h}function w(E,D,z){x.air=!0,x.airT=0,x.vy=E,x.vh=x.h,x.vert=z,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.manual=null,x.startY=x.y,x.crouch=.2,z&&(x.launchH=x.h,x.vh=Ei(x.h+Wt)),x.sp=D}function ae(E,D,z){if(x.airT+=E,D.flip&&!x.flip&&!x.grab&&x.airT<1.5){let nt=T1[D.dir||"none"];x.flip={name:nt[0],sx:nt[1],sy:nt[2],pts:nt[3],dur:nt[4],t:0},n&&n.pop&&n.pop()}if(x.flip&&x.flip.t<1&&(x.flip.t+=E/x.flip.dur,x.flip.t>=1&&(x.flip.t=1,$e(x.fakie?"fakie "+x.flip.name:x.flip.name,x.flip.pts),x.flip.done=1)),D.grab&&!x.flip&&!x.grab){let nt=w1[D.dir||"none"];x.grab={name:nt[0],pts:nt[1],t:0}}x.grab&&(x.grab.t+=E,D.grab||(x.grab.t>.2&&$e(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null));let ce=(z+(D.spin||0))*7.5;x.spinV=ks(x.spinV,ce,10,E),x.h=Ei(x.h+x.spinV*E),x.spin+=x.spinV*E,x.vert&&Math.abs(z)+Math.abs(D.spin||0)<.1&&(x.h=Ei(x.h+Ei(x.vh-x.h)*Math.min(1,E*3.2))),x.pitch=ks(x.pitch,0,6,E),x.roll=ks(x.roll,0,6,E),x.vy-=af*E;let he=x.y+x.vy*E,re=Math.cos(x.vh)*x.sp*E,Re=Math.sin(x.vh)*x.sp*E,be=x.x+(x.vert?-Math.cos(x.vh)*0:0)+re,ge=x.z+Re;if(x.vert&&(be=x.x+Math.cos(x.vh)*x.sp*E,ge=x.z+Math.sin(x.vh)*x.sp*E),Ie(be,ge,he,x.x,x.z)&&!x.vert&&(x.sp*=.3,be=x.x,ge=x.z),x.x=be,x.z=ge,x.vy<4&&x.airT>.08&&Se(D))return;let Ve=dt(x.x,x.z,x.y,.3);he<=Ve&&x.vy<=0?(x.y=Ve,Te(D)):x.y=he}function Te(E){let D=-x.vy,z=Ei(x.h-x.vh),ce=Math.abs(z);x.flip&&!x.flip.done&&x.flip.t>=.7&&(x.flip.t=1,$e(x.fakie?"fakie "+x.flip.name:x.flip.name,Math.round(x.flip.pts*.8)));let he=x.flip&&x.flip.t<.7,re=!!x.grab;if(he){St("landed on the board"),x.air=!1,x.vy=0;return}if(ce>.85&&ce<Wt-.85){St("sideways"),x.air=!1,x.vy=0;return}let Re=ce>=Wt-.85,be=Math.round(Math.abs(x.spin)/Wt);if(be>=1&&!x.vert&&$e((Re?x.fakie?"":"fakie ":"")+be*180+(x.spin>0?" fs":" bs"),be*120),x.vert){let vt=Math.round(Math.abs(Ei(x.h-x.launchH))/Wt)*180;$e(vt>=360?`${vt} on vert`:"vert air",Math.round(60+x.airT*140))}re&&($e(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null),Re&&!x.vert&&(x.fakie=!x.fakie),x.h=x.vert?x.h:Re?Ei(x.vh+Wt):x.vh,Re&&!x.vert&&(x.h=x.vh,x.fakie=x.fakie);let[ge,Ve]=Rt(x.x,x.z,x.y),nt=Math.hypot(ge,Ve);if(x.vert)x.h=Ei(x.launchH+Wt),x.sp=Math.min(or*1.5,Math.max(x.vSpeed*.92,D));else if(nt>.4){let vt=-ge/nt,qt=-Ve/nt;x.h=Math.atan2(qt,vt),x.sp=Math.max(x.sp,Math.min(or*1.5,D*.95))}x.air=!1,x.vy=0,x.vert=!1,x.flip=null,x.spin=0,x.spinV=0,x.crouch=Math.min(1,.4+D*.04),x.landT=.25,D>20&&$e("big drop",Math.round(D*8)),Me.end=0,n&&n.land&&n.land(),ne.rumble&&ne.rumble(Math.min(1,.2+D*.03),.12),E.manual&&x.sp>2&&(x.manual={t:0,nose:E.dir==="up"},x.bal=0)}function Se(E){for(let D of g0){let z=D.pts.length,ce=D.closed?z:z-1;for(let he=0;he<ce;he++){let re=D.pts[he],Re=D.pts[(he+1)%z],be=Re[0]-re[0],ge=Re[1]-re[1],Ve=be*be+ge*ge;if(!Ve)continue;let nt=lf(((x.x-re[0])*be+(x.z-re[1])*ge)/Ve,0,1),vt=re[0]+be*nt,qt=re[1]+ge*nt,ie=re[2]+(Re[2]-re[2])*nt;if(Math.hypot(x.x-vt,x.z-qt)>.75||x.y<ie-.5||x.y>ie+.9||!D.closed&&(nt<=0&&he===0||nt>=1&&he===ce-1))continue;let qe=Math.atan2(ge,be),tt=Math.abs(Ei(qe-x.vh)),gt=Math.min(tt,Wt-tt),Et;if(gt<.75)Et=E.dir==="up"?"nosegrind":E.dir==="down"?"5-0":E.dir==="left"?"crooked":E.dir==="right"?"smith":"50-50";else if(gt>1.05)Et=E.dir==="up"?"noseslide":E.dir==="down"?"tailslide":"boardslide";else continue;let Ut=tt<Wt/2?1:-1,Jt=gt>1.05;x.grind={r:D,k:he,t:nt,dir:Ut,type:Et,slide:Jt,time:0,name:D.name},x.air=!1,x.vy=0,x.snap=1,x.sx=x.x,x.sy=x.y,x.sz=x.z,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.vert=!1,x.sp=Math.max(x.sp,Jt?5:6),x.bal=(Math.random()-.5)*.3,n&&n.land&&n.land(),n&&n.grind&&n.grind(!0),ne.rumble&&ne.rumble(.5,.08);for(let pt=0;pt<10;pt++)Y(vt,ie+.1,qt,1.4);return!0}}return!1}function De(E,D,z,ce){let he=x.grind,re=he.r,Re=re.pts.length,be=re.closed?Re:Re-1,ge=re.pts[he.k],Ve=re.pts[(he.k+1)%Re],nt=Math.hypot(Ve[0]-ge[0],Ve[1]-ge[1]);for(he.t+=he.dir*x.sp*E/nt,he.time+=E,x.sp=Math.max(4,x.sp-(he.slide?1.6:.8)*E);he.t>1||he.t<0;)if(he.t>1)if(he.k<be-1||re.closed)he.k=(he.k+1)%be,he.t=(he.t-1)*nt,ge=re.pts[he.k],Ve=re.pts[(he.k+1)%Re],nt=Math.hypot(Ve[0]-ge[0],Ve[1]-ge[1]),he.t/=nt;else{q(!1);return}else if(he.k>0||re.closed){he.k=(he.k-1+be)%be,ge=re.pts[he.k],Ve=re.pts[(he.k+1)%Re];let tt=nt;nt=Math.hypot(Ve[0]-ge[0],Ve[1]-ge[1]),he.t=1+he.t*tt/nt}else{q(!1);return}let vt=ge[0]+(Ve[0]-ge[0])*he.t,qt=ge[1]+(Ve[1]-ge[1])*he.t,ie=ge[2]+(Ve[2]-ge[2])*he.t,Ce=Math.atan2(Ve[1]-ge[1],Ve[0]-ge[0])+(he.dir<0?Wt:0);x.vh=Ce,x.h=he.slide?Ei(Ce+Wt/2):Ce,x.snap=Math.max(0,x.snap-E*9);let qe=1-x.snap*x.snap;if(x.x=x.sx+(vt-x.sx)*qe,x.z=x.sz+(qt-x.sz)*qe,x.y=x.sy+(ie-x.sy)*qe,x.snap<=0&&(x.x=vt,x.z=qt,x.y=ie),x.bal+=(x.bal*1.5+(Math.random()-.5)*1.1)*E+ce*2.4*E,et(),Math.random()<.7&&Y(vt+(Math.random()-.5)*.3,ie+.08,qt+(Math.random()-.5)*.3),x.pitch=ks(x.pitch,Math.atan2(Ve[2]-ge[2],nt)*he.dir,10,E),x.roll=0,x.crouch=ks(x.crouch,.55,8,E),Math.abs(x.bal)>1){q(!1,!0);return}z&&q(!0)}function q(E,D){let z=x.grind;x.grind=null,n&&n.grind&&n.grind(!1);let ce=(z.name==="bowl coping"||z.name==="coping"?"coping ":z.name==="table edge"?"table ":"")+z.type;if($e(ce,Math.round(80+z.time*220)),z.name==="bowl coping"&&z.time>2.5&&a&&a("bowl"),x.air=!0,x.airT=.05,x.vy=E?8.2:D?.5:2.2,x.startY=x.y,x.vert=!1,x.spin=0,x.spinV=0,x.flip=null,x.grab=null,D){let he=x.bal>0?1:-1;x.vh=Ei(x.vh+he*.9),x.sp*=.6}x.h=x.vh,E&&n&&n.pop&&n.pop()}let V=new _n,H=new pi(0,0,0,"YXZ");function ee(E){L.position.set(x.x,x.y,x.z),L.rotation.set(0,-x.h,0),G.rotation.set(x.roll*.9,0,x.pitch*.95,"YXZ");let D=x.crouch,z=x.air?1:0,ce=performance.now()/1e3,he=!x.air&&!x.grind&&!x.manual&&x.sp<or*.95&&x.push>0&&(x.lastPush=(x.lastPush||0)+E)<.4;if(Be.forEach((be,ge)=>{let Ve=.15+D*1.1;be.th.rotation.z=Ve*(ge?1:-1)*.5,be.sh.rotation.z=-Ve*(ge?1:-1)*.9,be.th.rotation.x=0}),_e.position.y=.82-D*.28,X.rotation.y=Wt/2*0,de.rotation.z=-D*.25+(x.manual?(x.manual.nose?.35:-.25)+x.bal*.3:0)+(x.grind?x.bal*.35:0),de.rotation.x=x.grind?x.bal*.2:0,Le.forEach((be,ge)=>{let Ve=ge?1:-1;be.u.rotation.x=Ve*(.35+z*.7+(x.grind||x.manual?1.1:0)+Math.abs(x.bal)*.6),be.u.rotation.z=.2,be.f.rotation.z=-.3}),x.grab){let be=x.grab.name==="melon"||x.grab.name==="tailgrab"?-1:1;Le[1].u.rotation.z=-1.2*be,Le[1].u.rotation.x=.2,_e.position.y=.62,Be.forEach(ge=>{ge.th.rotation.z*=1.6,ge.sh.rotation.z*=1.4})}if(X.position.y=.5+(x.air?.15:0),U.rotation.set(0,0,0),U.position.y=0,x.flip){let be=x.flip.t,ge=1-Math.pow(1-be,2);U.rotation.x=x.flip.sx*ge*ko,U.rotation.y=x.flip.sy*ge*ko,U.position.y=Math.sin(be*Wt)*.55,X.position.y+=Math.sin(be*Wt)*.25}if(x.grind&&x.grind.slide&&(U.rotation.y=Wt/2),x.manual&&(G.rotation.z+=x.manual.nose?-.22:.22),x.bail>0){let be=1-x.bail/1.4;X.rotation.z=-Math.min(1.3,be*5),X.position.y=.5-Math.min(.6,be*2),U.position.x=Math.min(2.5,be*6),U.rotation.z=be*3}else X.rotation.z=0,U.position.x=0,U.rotation.z=0;let re=dt(x.x,x.z,x.y+.1,.2);Z.position.set(x.x,(re>-1e8?re:x.y)+.03,x.z),Z.rotation.z=-x.h;let Re=Math.max(0,x.y-re);Z.material.opacity=.35/(1+Re*.3),x.landT>0&&(x.landT-=E)}function N(E){for(let z=0;z<Ge;z++)lt[z]>0?(lt[z]-=E,Ue[z*3+1]-=12*E,Pe[z*3]+=Ue[z*3]*E,Pe[z*3+1]+=Ue[z*3+1]*E,Pe[z*3+2]+=Ue[z*3+2]*E,lt[z]<=0&&(Pe[z*3+1]=-500)):Pe[z*3+1]=-500;We.attributes.position.needsUpdate=!0,n&&n.roll&&n.roll(x.air||x.bail>0?0:Math.min(1,Math.abs(x.sp)/or),!!x.grind);let D=performance.now()/1e3;F.forEach((z,ce)=>{z.m.visible&&(z.m.position.y+=Math.sin(D*2+ce)*.004,z.m.material.rotation=Math.sin(D+ce)*.2)})}let ne={root:l,sk:L,P:x,park:c,get score(){return Ee},get best(){return Je},reset(E){E=E||x.mode,x.mode=E,Object.assign(x,{h:E==="free"?-Wt/2:0,vh:0,sp:0,vy:0,air:!1,flip:null,grab:null,grind:null,manual:null,bail:0,spin:0,fakie:!1,crouch:0,charge:0,jumpHeld:!1,vert:!1,pitch:0,roll:0}),E==="free"?(x.x=Pt(.2),x.z=Pt(-.4),x.y=0,x.h=0):(x.x=Xt.x-6,x.z=Xt.z+1.5,x.y=Xt.y),Xe=!1,F.forEach(D=>D.m.visible=E==="free"&&!D.got),A.forEach(D=>D.visible=!0),Me.list=[],Me.base=0,Me.mult=0,Me.open=!1,n&&n.grind&&n.grind(!1),ee(0)},update:at,cameraTarget(E){return l.updateMatrixWorld(!0),L.getWorldPosition(E)},camHeading(){return x.air&&x.vert?x.launchH+Wt:x.grind||x.air?x.vh:x.h},get speed(){return x.sp},get inAir(){return x.air},get grinding(){return!!x.grind},letters:()=>F.filter(E=>E.got).map(E=>E.ch),light:null},j=new Sn(16767392,.03,.9,2);return j.position.set(Pt(2.15)*cf-.56,.652+.16,.1+.38),ne.light=j,i.add(j),ne.reset("park"),ne}var A1=[["Camera","effects.html?cam=1","\u25C9"],["Studio","studio-app.html","\u270E"],["Effects","effects.html","\u25A6"],["Lab","lab.html","\u0192"],["3D","studio.html","\u25C7"],["Character","character.html","\u263A"],["Nodes","nodes.html","\u2318"],["Core","core.html","\u25B6"],["After Hours","after-hours.html","\u263E"],["Physics","physics.html","\u269B"],["Hub","hub.html","\u2302"]],_0="n0ise-room-crt";function M0({$:i,getRect:e,onExit:t,sfx:n}){let s=i("crt"),r=i("tube"),o=i("vp"),a=i("site"),l=i("launcher"),c=i("apptitle"),h=!0,u=!1,d=!1,f=null;try{h=localStorage.getItem(_0)!=="0"}catch{}let g=1024,M=768;l.innerHTML=`<div class="lh"><b>n0ise</b><span>signal \xB7 static \xB7 art</span></div><div class="lg">${A1.map(([b,I,A])=>`<button type="button" class="ic" data-u="${I}" data-n="${b}"><i>${A}</i><span>${b}</span></button>`).join("")}</div><div class="lf"><span id="clk"></span><span>click an icon \xB7 esc returns to the room</span></div>`;for(let b of["pointerover","focusin","touchstart"])l.addEventListener(b,I=>{let A=I.target.closest&&I.target.closest(".ic");A&&window.n0Prefetch&&window.n0Prefetch(A.dataset.u)},{passive:!0});let m=l.querySelector("#clk"),p=()=>{let b=new Date;m.textContent=b.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})};p(),setInterval(p,15e3);function y(){if(!d)return;let b=innerWidth,I=innerHeight,A;if(!h||u?A={x:0,y:46,w:b,h:I-46}:A=e(),r.style.cssText=`left:${A.x}px;top:${A.y}px;width:${A.w}px;height:${A.h}px`,!h||u)o.style.cssText=`width:${A.w}px;height:${A.h}px;transform:none`;else{let F=Math.min(1,Math.max(.62,A.w/g)),L=Math.round(A.w/F),G=Math.round(A.h/F);o.style.cssText=`width:${L}px;height:${G}px;transform:scale(${A.w/L},${A.h/G});`}}function _(b,I=!0){if(h=b,s.classList.toggle("flat",!b),I)try{localStorage.setItem(_0,b?"1":"0")}catch{}i("btnCrt").setAttribute("aria-pressed",b),i("btnCrt").textContent="CRT "+(b?"on":"off"),y()}function S(b){u=b,s.classList.toggle("full",b),i("btnFull").setAttribute("aria-pressed",b),y()}function R(b,I){f={u:b,n:I},c.textContent=I,a.src=b,s.classList.add("app"),n&&n.click(),a.onload=()=>s.classList.add("loaded")}function T(){f=null,c.textContent="desktop",s.classList.remove("app","loaded"),a.src="about:blank"}l.addEventListener("click",b=>{let I=b.target.closest(".ic");I&&R(I.dataset.u,I.dataset.n)}),i("btnHome").onclick=T,i("btnCrt").onclick=()=>_(!h),i("btnFull").onclick=()=>S(!u),i("btnRoom").onclick=()=>t(),i("btnTab").onclick=()=>{f&&v(f.u)};let v=b=>window.open(b,"_blank","noopener");return _(h,!1),{get open(){return d},get crtOn(){return h},setCRT:_,layout:y,show(){d=!0,s.style.display="block",T(),y(),requestAnimationFrame(()=>s.classList.add("vis")),r.classList.remove("off"),r.classList.add("on"),setTimeout(()=>r.classList.remove("on"),900)},hide(b){if(!d)return b&&b();d=!1,r.classList.add("off"),setTimeout(()=>{s.classList.remove("vis"),s.style.display="none",r.classList.remove("off"),a.src="about:blank",b&&b()},h?420:120)},home:T}}var Bh=null;try{Bh=localStorage.getItem("n0ise-entry")}catch{}if(self!==top)location.replace("hub.html");else if(Bh==="apps"&&!/[?&](room|skip)/.test(location.search))location.replace("hub.html");else{let A=function(P,Q,Oe,Ye){if(!p||_)return;let it=p.currentTime,Tt=p.createOscillator(),bt=p.createGain();Tt.type=Oe,Tt.frequency.value=P,bt.gain.setValueAtTime(Ye,it),bt.gain.exponentialRampToValueAtTime(.001,it+Q),Tt.connect(bt).connect(y),Tt.start(it),Tt.stop(it+Q+.02)},F=function(){if(!p)try{p=new(window.AudioContext||window.webkitAudioContext),y=p.createGain(),y.gain.value=_?0:.6,y.connect(p.destination);let P=p.sampleRate*2,Q=p.createBuffer(1,P,p.sampleRate),Oe=Q.getChannelData(0),Ye=0;for(let bt=0;bt<P;bt++){let Dt=Math.random()*2-1;Ye=(Ye+.02*Dt)/1.02,Oe[bt]=Ye*3}let it=(bt,Dt="lowpass",hn=1)=>{let Un=p.createBufferSource();Un.buffer=Q,Un.loop=!0;let pn=p.createBiquadFilter();pn.type=Dt,pn.frequency.value=bt,pn.Q.value=hn;let Zi=p.createGain();return Zi.gain.value=0,Un.connect(pn).connect(Zi).connect(y),Un.start(),[Zi,pn]};[R,T]=it(600,"bandpass",.8),[v]=it(3500,"highpass"),[b]=it(5e3,"highpass");let Tt=p.createOscillator();Tt.frequency.value=60,S=p.createGain(),S.gain.value=0,Tt.connect(S).connect(y),Tt.start(),X.init(p,y)}catch{p=null}},L=function(){if(!p)return;let P=p.currentTime,Q=p.createOscillator(),Oe=p.createGain();Q.type="sawtooth",Q.frequency.setValueAtTime(90,P),Q.frequency.exponentialRampToValueAtTime(35,P+.7),Oe.gain.setValueAtTime(.25,P),Oe.gain.exponentialRampToValueAtTime(.001,P+.8),Q.connect(Oe).connect(y),Q.start(P),Q.stop(P+.85),S.gain.setTargetAtTime(.018,P+.4,.3)},G=function(P){A(P,.6,"square",.05)},U=function(P,Q,Oe){if(!p||_)return;let Ye=p.currentTime,it=Math.ceil(p.sampleRate*Q),Tt=p.createBuffer(1,it,p.sampleRate),bt=Tt.getChannelData(0);for(let pn=0;pn<it;pn++)bt[pn]=(Math.random()*2-1)*(1-pn/it);let Dt=p.createBufferSource();Dt.buffer=Tt;let hn=p.createBiquadFilter();hn.type="bandpass",hn.frequency.value=P;let Un=p.createGain();Un.gain.value=Oe,Dt.connect(hn).connect(Un).connect(y),Dt.start(Ye)},$=function(P,Q,Oe){let Ye=J[P];if(!Ye)return;let it=new Image;it.onload=()=>{let Tt=Ye.canvas.getContext("2d"),bt=Ye.canvas.width,Dt=Ye.canvas.height,hn=Math.max(bt/it.width,Dt/it.height);if(Tt.drawImage(it,(bt-it.width*hn)/2,(Dt-it.height*hn)/2,it.width*hn,it.height*hn),Ye.tex.needsUpdate=!0,Oe)try{localStorage.setItem("n0ise-room-poster-"+P,Ye.canvas.toDataURL("image/jpeg",.85))}catch{}},it.src=Q},xe=function(){J.forEach(P=>{nf(P.i,P.canvas.getContext("2d"),P.canvas.width,P.canvas.height),P.tex.needsUpdate=!0;try{localStorage.removeItem("n0ise-room-poster-"+P.i)}catch{}})},Le=function(){let P=a.fov*Math.PI/180,Q=2*Math.atan(Math.tan(P/2)*a.aspect),Oe=Math.max(.235/Math.tan(Q/2),.215/Math.tan(P/2))/.9;return{pos:de.clone().add(new O(0,0,Oe)),look:de.clone()}},Ge=function(){a.position.copy(Ue),a.lookAt(lt),a.updateMatrixWorld(!0);let P=1e9,Q=1e9,Oe=-1e9,Ye=-1e9;for(let it of[-1,1])for(let Tt of[-1,1]){we.set(de.x+it*g.SW/2,de.y+Tt*g.SH/2,de.z).project(a);let bt=(we.x+1)/2*innerWidth,Dt=(1-we.y)/2*innerHeight;P=Math.min(P,bt),Oe=Math.max(Oe,bt),Q=Math.min(Q,Dt),Ye=Math.max(Ye,Dt)}return{x:P,y:Q,w:Oe-P,h:Ye-Q}},$e=function(P,Q,Oe){x={fp:Ue.clone(),fl:lt.clone(),ff:a.fov,to:P,t:0,dur:Q,done:Oe}},et=function(P){Z=P,document.body.dataset.s=P,["btnWall","btnPark","btnRoom2"].forEach(()=>{}),i("dock").querySelectorAll("button[data-v]").forEach(Q=>Q.setAttribute("aria-pressed",Q.dataset.v===P))},W=function(P,Q=1.3){Z==="site"||Z==="booting"||Z==="zoom"||Z==="leaving"||Z==="skate"||Z==="inspect"||(rt(),Be.active=!1,P==="window"&&le(!0),$e(Y[P](),Q),et(P),dt(),P==="wall"&&(fe.nudge("paint"),Be.active=!0,i("sprayPanel").classList.add("on")),P==="tv"&&i("tvPanel").classList.add("on"))},at=function(){if(Z!=="room"&&Z!=="seat")return;Xe=Z==="seat";let P=()=>{et("zoom"),$e(Y.site(),1.5,B)};if(Ie)I.click(),P();else{Ie=!0,Rt=0,et("booting"),L(),g.ledMat.color.set(5111674).multiplyScalar(2);let Q=Y.site();$e({pos:Q.pos.clone().add(new O(.02,.1,.8)),look:Q.look,fov:50},1.6),setTimeout(P,2e3)}},B=function(){et("site"),Pe.show(),x=null},w=function(){Z==="site"&&(et("leaving"),I.click(),Pe.hide(()=>{let P=Xe?"seat":"room";$e(Y[P](),1.5,()=>{et(P),dt()})}))},q=function(P="park"){if(Z!=="skate"){if(P==="park"&&Z!=="park"){(St[Z]||Z==="wall")&&(W("park",1),mt(()=>q()));return}P==="free"&&!St[Z]&&Z!=="park"&&Z!=="wall"||(Te.clear(),document.activeElement&&document.activeElement.blur&&document.activeElement.blur(),_e.reset(P),N=P,fe.follow(_e.sk),fe.nudge("skate"),i("letters").textContent=P==="free"?_e.letters().join(" "):"",rt(),Be.active=!1,et("skate"),a.near=.008,a.updateProjectionMatrix(),i("touch").classList.toggle("on",e||matchMedia("(pointer:coarse)").matches),i("skx").style.display="block",i("hint").innerHTML=e?"":"<b>W</b> push \xB7 <b>A/D</b> steer \xB7 hold <b>Space</b>, release to ollie \xB7 <b>J</b>+arrow flip \xB7 hold <b>K</b>+arrow grab \xB7 hold <b>Shift</b> manual \xB7 <b>Q/E</b> spin \xB7 land on rails to grind \xB7 <b>R</b> reset \xB7 controller works too",H.init=!0,se.innerHTML=(P==="free"?"free skate \xB7 find N 0 I S E":"drop in")+"<small>score 0</small>",se.style.opacity=1,ye=3,Je=60)}},V=function(){Z==="skate"&&(Te.clear(),Object.keys(E).forEach(P=>E[P]=!1),fe.follow(null),i("touch").classList.remove("on"),i("skx").style.display="none",a.near=.02,a.updateProjectionMatrix(),et(N==="free"?"room":"park"),$e(N==="free"?Y.room():Y.park(),1,()=>{}),i("combo").innerHTML="",i("bal").style.opacity=0,i("letters").textContent="",dt(),I.roll&&I.roll(0,0),I.grind(!1),se.style.opacity=0)},ne=function(P){_e.cameraTarget(ee);let Q=_e.camHeading(),Oe=pn=>{for(;pn>Math.PI;)pn-=2*Math.PI;for(;pn<-Math.PI;)pn+=2*Math.PI;return pn};H.h=H.init?Q:H.h+Oe(Q-H.h)*Math.min(1,P*(_e.inAir?1.6:3.2));let Ye=Math.min(1,_e.speed/13),it=Math.cos(H.h),Tt=Math.sin(H.h),bt=.24+Ye*.07,Dt=.1+(_e.inAir?.02:0),hn=new O(ee.x-it*bt,ee.y+Dt,ee.z-Tt*bt),Un=new O(ee.x+it*(.05+Ye*.05),ee.y+.03,ee.z+Tt*(.05+Ye*.05));H.init?(Ue.copy(hn),lt.copy(Un),H.init=!1):(Ue.lerp(hn,1-Math.exp(-P*7)),lt.lerp(Un,1-Math.exp(-P*12))),Ue.y=Math.max(Ue.y,.02),Ue.x=Math.max(-2.9,Math.min(2.9,Ue.x)),Ue.z=Math.max(-2.42,Math.min(1.9,Ue.z)),Je=58+Ye*12},j=function(P){let Q=Fn=>Te.has(Fn),Oe=Q("KeyA")||Q("ArrowLeft"),Ye=Q("KeyD")||Q("ArrowRight"),it=Q("KeyW")||Q("ArrowUp"),Tt=Q("KeyS")||Q("ArrowDown"),bt=(Ye?1:0)-(Oe?1:0),Dt=(it?1:0)-(Tt?1:0),hn=Q("Space"),Un=Q("KeyK"),pn=Q("ShiftLeft")||Q("ShiftRight")||Q("KeyL"),Zi=(Q("KeyE")?1:0)-(Q("KeyQ")?1:0),Vh=Se;Se=!1;let Wh=it?"up":Tt?"down":Oe?"left":Ye?"right":"none";E.on&&(bt=E.x,Dt=E.y<-.3?1:E.y>.35?-1:0,Wh=E.y<-.5?"up":E.y>.5?"down":E.x<-.5?"left":E.x>.5?"right":"none"),hn=hn||E.jump,Un=Un||E.grab,pn=pn||E.manual,E.flip&&(Vh=!0,E.flip=!1),E.push&&(Dt=1);let Gs=navigator.getGamepads?[...navigator.getGamepads()].find(Fn=>Fn&&Fn.connected):null;if(Gs){let Fn=Vs=>!!Gs.buttons[Vs]?.pressed,fl=Vs=>Gs.buttons[Vs]?.value||0,Ur=Gs.axes[0]||0,zo=Gs.axes[1]||0;Math.abs(Ur)>.12&&(bt=Math.sign(Ur)*(Math.abs(Ur)-.12)/.88),Fn(14)&&(bt=-1),Fn(15)&&(bt=1);let bf=Math.hypot(Ur,zo)>.5?Math.abs(zo)>Math.abs(Ur)?zo<0?"up":"down":Ur<0?"left":"right":Fn(12)?"up":Fn(13)?"down":Fn(14)?"left":Fn(15)?"right":"none";bf!=="none"&&(Wh=bf),(fl(7)>.1||Fn(12)||zo<-.6)&&(Dt=Math.max(fl(7),Fn(12)||zo<-.6?1:0)),(fl(6)>.3||Fn(13)&&!Fn(1))&&(Dt=-Math.max(fl(6),.6)),hn=hn||Fn(0),Un=Un||Fn(1),pn=pn||Fn(3),Fn(2)&&!De[2]&&(Vh=!0),Zi+=(Fn(5)?1:0)-(Fn(4)?1:0),Fn(8)&&!De[8]&&_e.reset(),Fn(9)&&!De[9]&&V(),De=Gs.buttons.map(Vs=>Vs.pressed),_e.rumble=(Vs,I0)=>{try{Gs.vibrationActuator&&Gs.vibrationActuator.playEffect("dual-rumble",{duration:I0*1e3,strongMagnitude:Vs,weakMagnitude:Vs*.6})}catch{}}}Object.assign(ae,{steer:bt,push:Dt,jump:hn,flip:Vh,grab:Un,manual:pn,dir:Wh,spin:Zi,balance:bt})},ie=function(){let P=g.interactive,Q=P.length;if(!Ve||!Q)return P;vt.length<Q*6&&(vt=new Float32Array(Q*12));for(let bt=0;bt<Q;bt++){qt.setFromObject(P[bt]);let Dt=bt*6;qt.isEmpty()?(vt[Dt]=vt[Dt+1]=vt[Dt+2]=1e9,vt[Dt+3]=vt[Dt+4]=vt[Dt+5]=1000000001):(vt[Dt]=qt.min.x-.002,vt[Dt+1]=qt.min.y-.002,vt[Dt+2]=qt.min.z-.002,vt[Dt+3]=qt.max.x+.002,vt[Dt+4]=qt.max.y+.002,vt[Dt+5]=qt.max.z+.002)}let Oe=D.ray,Ye=Ve.pick(Oe.origin.x,Oe.origin.y,Oe.origin.z,Oe.direction.x,Oe.direction.y,Oe.direction.z,vt.subarray(0,Q*6)),it=Cr(Ve.hits_ptr(),Ye,Uint32Array),Tt=[];for(let bt=0;bt<Ye;bt++)Tt.push(P[it[bt]]);return Tt},Ce=function(P){z.set(P.clientX/innerWidth*2-1,-(P.clientY/innerHeight)*2+1),D.setFromCamera(z,a);let Q=D.intersectObjects(ie(),!0)[0];return Q?Q.object.userData:null},Jt=function(P){P&&(Et.textContent=P,Et.classList.add("on"),clearTimeout(Ut),Ut=setTimeout(()=>Et.classList.remove("on"),2600))},oe=function(P){Nn=h0[P],k=0,me(),i("reader").classList.add("on"),fe.react("select")},me=function(){let P=Nn;i("rdTitle").textContent=P.title,i("rdBody").innerHTML=P.pages[k],i("rdNum").textContent=`${k+1} / ${P.pages.length}`,i("rdPrev").disabled=k===0,i("rdNext").textContent=k===P.pages.length-1?"Close":"Next",k===P.pages.length-1&&P.secret&&pt.secret(P.secret)},vn=function(P){let Q=pt.pickUp(P);if(!Q)return;fe&&fe.nudge("pick"),Ne(),Yt=Z,et("inspect"),ce.style.display="none",rt(),i("insName").textContent=Q.name,i("insDesc").textContent=Q.desc||"";let Oe=i("insUse");Oe.hidden=!Q.use,Q.use&&(Oe.textContent=Q.use.label),i("inspect").classList.add("on"),i("inspect")._info=Q,dt()},C=function(P){if(Z!=="inspect"){P&&P();return}xt=P||null,pt.putDown(),i("inspect").classList.remove("on")},le=function(P){K=P,I.drawer()},je=function(P){F(),X.play(P)},It=function(){ht=6,Jt("you are the noise."),I.secret()},Vt=function(){return document.querySelector(".panel.on")},rt=function(){document.querySelectorAll(".panel.on").forEach(P=>P.classList.remove("on"))},Ft=function(P){let Q=i(P),Oe=!Q.classList.contains("on");rt(),Q.classList.toggle("on",Oe)},Kt=function(P){M.setHour(P),r.toneMappingExposure=M.exposure,ut.textContent=Qn(P)+(en==null?" (your time)":" (preview)"),rn.value=P,o.environmentIntensity=.45+.85*M.day,pt.nightLights(M.nightk||0),pt.setDust(M.day),X.update({day:M.day}),g.glow.intensity=Ie?g.glow.intensity:0,Ti=!0},$i=function(){Ti=!1;let P=[te.group.visible];g.mon.visible=!0;let Q=l.fromScene(o,.03,.05,1200,{position:new O(0,1.35,-.8)});zs&&zs.dispose(),zs=Q,o.environment=Q.texture},R0=function(){Nr++,Nr%90===1&&(kh=[],r.shadowMap.autoUpdate=!1,o.traverse(Q=>{Q.isLight&&Q.castShadow&&(Q.shadow.autoUpdate=!1,kh.push(Q))}));let P=Z==="skate"?1:t==="high"?2:4;kh.forEach((Q,Oe)=>{Q.intensity>.01&&Q.visible&&(Nr+Oe)%P===0&&(Q.shadow.needsUpdate=!0)}),r.shadowMap.needsUpdate=!0},gf=function(){if(yn(),F(),En(_),vi.checked)try{localStorage.setItem("n0ise-entry","room")}catch{}else try{localStorage.removeItem("n0ise-entry")}catch{}zn.classList.add("out"),setTimeout(()=>zn.remove(),1100),$e(Y.room(),2.6,()=>{}),et("room"),dt()},C0=function(P,Q,Oe,Ye){if(Ye<.4){P.fillStyle="#000",P.fillRect(0,0,Q,Oe);let it=Ye/.4,Tt=Math.max(2,Oe*Math.pow(it,3));P.fillStyle="#e8f4ff",P.fillRect(Q*(.5-.5*Math.min(1,it*2.5)),Oe/2-Tt/2,Q*Math.min(1,it*2.5),Tt)}else{P.fillStyle="#000",P.fillRect(0,0,Q,Oe),P.fillStyle="#b8c4ff",P.font="18px monospace";let it=["n0ise BIOS v2.0.03  (c) 2003","","Memory test: 262144K OK","Mounting /static .......... ok","Loading n0ise.exe"],Tt=Math.floor((Ye-.4)/.3);it.slice(0,Tt).forEach((bt,Dt)=>P.fillText(bt,24,40+Dt*26)),Ye>2.2&&(P.fillStyle="#c6ff00",P.fillText("[ desktop ]",24,200))}P.fillStyle="rgba(0,0,0,.22)";for(let it=0;it<Oe;it+=3)P.fillRect(0,it,Q,1);g.scrTex.needsUpdate=!0},Gh=function(){let P=Math.min(yf.getDelta(),.05),Q=yf.elapsedTime;if(x){x.t+=P/x.dur;let Ye=ze(Math.min(1,x.t));if(Ue.lerpVectors(x.fp,x.to.pos,Ye),lt.lerpVectors(x.fl,x.to.look,Ye),a.fov=x.ff+((x.to.fov||50)-x.ff)*Ye,a.updateProjectionMatrix(),x.t>=1){let it=x.done;x=null,it&&it()}}else if(St[Z]||Z==="intro"){let Ye=Y[Z==="intro"?"room":Z](),it=Z==="intro"?.6:Z==="seat"?14:3,Tt=Z==="room"||Z==="intro"?1:.35;dl.copy(Ye.pos).add(new O(Me*.1+Math.sin(Q*.4)*.01,-Ee*.05+Math.sin(Q*.7)*.006,0));let bt=1-Math.exp(-P*it);Ue.lerp(dl,bt),dl.copy(Ye.look).add(new O(Me*1.9*Tt,-Ee*.7*Tt,0)),lt.lerp(dl,bt),Math.abs(a.fov-Ye.fov)>.05&&(a.fov+=(Ye.fov-a.fov)*bt,a.updateProjectionMatrix())}else Z==="skate"&&(j(P),_e.update(P,ae),ne(P),Math.abs(a.fov-Je)>.05&&(a.fov+=(Je-a.fov)*Math.min(1,P*4),a.updateProjectionMatrix()));if(a.position.copy(Ue),a.lookAt(lt),Hs?(Hs.set_targets(K,pt.drawerOpen,pt.kbUp),Hs.step(Q,P),ar=Cr(Hs.out_ptr(),Hs.out_len()),g.blobs.forEach((Ye,it)=>{let Tt=5+it*4;Ye.position.set(ar[Tt],ar[Tt+1],ar[Tt+2]),Ye.scale.y=ar[Tt+3]}),g.lavaL.intensity=ar[3]):(g.blobs.forEach(Ye=>{let it=Ye.userData;Ye.position.set(Math.sin(Q*.6+it.ph)*.012,.12+(Math.sin(Q*it.sp+it.ph)*.5+.5)*.13,Math.cos(Q*.5+it.ph)*.01),Ye.scale.y=1+Math.sin(Q*1.3+it.ph)*.25}),g.lavaL.intensity=.8+Math.sin(Q*1.7)*.15),Ie&&(Rt+=P,Q-_f>1/20&&(C0(g.scrC.getContext("2d"),640,480,Rt),_f=Q),g.glow.intensity=(Rt<.4?Rt*.2:Z==="site"?.03:.12)+Math.sin(Q*90)*.004),Fi+=P,Fi>1&&en==null&&(Fi=0,Kt(Oo())),M.tick(Q,P),Be.tick(P),pt.tick(P,Q),fe.tick(P,Q,{night:(M.nightk||0)>.5,state:Z}),f.uniforms.t.value=Q%10,pe=Hs?ar[0]:pe+((K?1:0)-pe)*Math.min(1,P*3),g.blinds.scale.y=1-pe*.88,g.blinds.children.forEach((Ye,it)=>{Ye.rotation.x=.25+pe*.6}),X.update({blinds:.3+.7*pe,power:Ie&&Z!=="site"}),ht>0){ht-=P;let Ye=Math.sin(Q*14)>0;g.spot.intensity=Ye?14:0,g.lavaL.color.setHSL(Q*.5%1,1,.5),ht<=0&&(g.spot.intensity=ge?9:0)}Vn+=P,Ti&&Vn>1.2&&Z!=="site"&&(Vn=0,$i());let Oe=X.level;if(Oe&&g.blobs&&(ke.intensity=.12+Oe*.3),ye>0&&(ye-=P,ye<.5&&(se.style.opacity=Math.max(0,ye*2))),Z==="site"&&Q-Mf<1/24){requestAnimationFrame(Gh);return}if(Mf=Q,d.strength=Z==="site"?.12:.38,d.threshold=.9+.6*M.day,R0(),Hh.frameId=++P0,Oi&&Oi.f?r.render(o,a):h.render(),Rn){Rn=!1;try{pt.setPhoto(r.domElement.toDataURL("image/jpeg",.85))}catch{}}te.setVisible(Z!=="site"&&Z!=="skate"&&Z!=="booting"&&Z!=="zoom"),te.render(a),requestAnimationFrame(Gh)},Sf=function(){if(a.aspect=innerWidth/innerHeight,a.updateProjectionMatrix(),r.setSize(innerWidth,innerHeight),h.setSize(innerWidth,innerHeight),te&&te.resize(),Z==="site"){let P=Le();Ue.copy(P.pos),lt.copy(P.look)}Pe.layout()},i=P=>document.getElementById(P),e=matchMedia("(pointer:coarse)").matches||innerWidth<700,t=e?"low":"high";try{t=localStorage.getItem("n0ise-quality")||t}catch{}let n=new URLSearchParams(location.search),s=i("gl"),r;try{r=new ph({canvas:s,antialias:!e,powerPreference:"high-performance"})}catch(P){throw i("load").textContent="WebGL is not available here, so the room cannot render. Open the hub instead.",i("load").innerHTML+=' <a href="hub.html" style="color:#c6ff00">open hub</a>',P}r.setPixelRatio(Math.min(devicePixelRatio,t==="high"?2:1.25)),r.setSize(innerWidth,innerHeight),r.outputColorSpace=on,r.toneMapping=Tr,r.shadowMap.enabled=!0,r.shadowMap.type=br;let o=new Ts;o.background=new Ze(328970);let a=new qn(50,innerWidth/innerHeight,.02,1500),l=new Ao(r);o.environment=l.fromScene(new Ih,.04).texture,o.environmentIntensity=.3;let c=new Ae;r.getDrawingBufferSize(c);let h=new vh(r,new In(c.x,c.y,{type:kn,samples:e?0:4}));h.addPass(new yh(o,a));let u=new al(o,a,c.x,c.y);u.updateGtaoMaterial({radius:.35,distanceExponent:1.5,thickness:1,scale:1.2,samples:12}),u.blendIntensity=.85,h.addPass(u),u.enabled=t==="high";let d=new Po(new Ae(innerWidth/2,innerHeight/2),.35,.5,.9);h.addPass(d),h.addPass(new _h);let f=new Co({uniforms:{tDiffuse:{value:null},t:{value:0},vig:{value:.32},grain:{value:.035}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`uniform sampler2D tDiffuse;uniform float t,vig,grain;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
 void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*.006;vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
 c*=1.-vig*smoothstep(.1,.7,r*1.6);c+=(h(vUv*vec2(1920.,1080.))-.5)*grain;gl_FragColor=vec4(c,1.);}`});h.addPass(f);let g=e0(o,{mobile:e}),M=u0(o,{center:new O(zt.x,zt.y,zt.z),mobile:e});o.traverse(P=>{P.isMesh&&P.material&&P.material.isShaderMaterial&&(P.castShadow=!1)});let m=M.sunL;m.shadow.mapSize.set(t==="high"?2048:1024,t==="high"?2048:1024),m.shadow.radius=3,g.spot.shadow.radius=5;let p=null,y=null,_=!1,S=null,R=null,T=null,v=null,b=null,I={click(){A(2400,.03,"sine",.08)},pop(){A(180,.07,"square",.12)},land(){A(90,.12,"triangle",.18)},bail(){A(70,.25,"sawtooth",.14)},bump(){A(120,.05,"square",.08)},rattle(){if(!(!p||_))for(let P=0;P<5;P++)setTimeout(()=>A(3200+Math.random()*900,.025,"square",.03),P*70)},pick(){A(520,.05,"triangle",.06)},drop(){A(160,.09,"triangle",.1)},drawer(){U(300,.35,.12)},switch(){A(1800,.015,"square",.12),setTimeout(()=>A(900,.02,"square",.08),25)},secret(){[0,1,2].forEach(P=>setTimeout(()=>A([660,880,1320][P],.18,"sine",.07),P*110))},sip(){U(900,.25,.06)},roll(P,Q){R&&(R.gain.value=P*.06*(Q?0:1),T.frequency.value=300+P*1400)},grind(P){v&&v.gain.setTargetAtTime(P?.1:0,p.currentTime,.03)},spray(P){b&&b.gain.setTargetAtTime(P?.1:0,p.currentTime,.02)}},X=i0(),J=g.posters;J.forEach((P,Q)=>{let Oe=null;try{Oe=localStorage.getItem("n0ise-room-poster-"+Q)}catch{}Oe&&$(Q,Oe)});let se=i("score"),ye=0,fe=null,_e=y0(o,{table:g.table,mobile:e,sfx:I,onTrick:(P,Q)=>{se.innerHTML=`${P}${Q?`<b>${Q}</b>`:""}<small>score ${_e.score.toLocaleString()}</small>`,se.style.opacity=1,ye=Q?2.6:1.6,Q&&fe&&fe.react(Q?"colour":"warning"),!Q&&fe&&fe.react("undo")},onCombo:P=>{i("combo").innerHTML=P.text?`${P.text}<b>${P.base.toLocaleString()} \xD7 ${P.mult}</b>`:"";let Q=i("bal");Q.style.opacity=P.bal==null?0:1,P.bal!=null&&(Q.firstElementChild.style.left=50+Math.max(-1,Math.min(1,P.bal))*46+"%")},onLetter:(P,Q,Oe)=>{Jt(`${P} \xB7 ${Q}/${Oe} letters`),i("letters").textContent=_e.letters().join(" ")},onSecret:P=>pt.secret(P)});g.table.traverse(P=>{P.userData.action="park"}),g.interactive.push(g.table),_e.park.traverse(P=>{P.userData.action="park"}),g.interactive.push(_e.park),_e.light.position.set(2.15-.56,.652+.16,.1+.38);let Be=m0({paintCv:g.paintCv,paintTex:g.paintTex,paint:g.paint,camera:a,dom:s,panel:i("sprayPanel"),sfx:I,scene:o}),de=g.screenWorld,we=new O,Pe=M0({$:i,getRect:Ge,onExit:()=>w(),sfx:I});i("crt").classList.toggle("mob",e);let Ue=new O(.5,1.75,1.85),lt=new O(0,1,-2.3),We=()=>a.aspect,ot=()=>We()<1.3?1+(1.3-We())*1.1:1,ue={y:-.1,p:-.2,drag:null},Y={room(){let P=ot();return{pos:new O(.1,1.42,.25+(P-1)*1.4),look:new O(0,1.05,-2.3),fov:50+(P-1)*14}},wall(){let P=ot(),Q=Math.min(3.6,2.3*P+.2);return{pos:new O(-3+Q,1.5,-.25),look:new O(-3,1.5,-.25),fov:50}},park(){return We()<.9?{pos:new O(.35,1.15,.1),look:new O(2.15,.66,.1),fov:70}:{pos:new O(2.15-1.2,1.35,Math.min(1.75,.1+1.15*ot())),look:new O(2.15,.66,.1),fov:50}},site(){return{...Le(),fov:50}},window(){return{pos:new O(zt.x+.12,1.72,-2.08),look:new O(zt.x-.4,-.6,-9),fov:We()<1?75:58}},seat(){let P=new O(.14,1.22,-1.02),Q=Math.cos(ue.p);return{pos:P,look:P.clone().add(new O(Math.sin(ue.y)*Q,Math.sin(ue.p),-Math.cos(ue.y)*Q)),fov:We()<1?72:60}},tv(){let P=te.viewPose();return We()<1&&(P.pos.z+=.45,P.fov=62),P}},Z="intro",x=null,Me=0,Ee=0,Je=50,ze=P=>P<.5?4*P*P*P:1-Math.pow(-2*P+2,3)/2,mt=P=>{if(x){let Q=x.done;x.done=()=>{Q&&Q(),P()}}else P()},St={room:1,window:1,tv:1,seat:1},st={room:"click the <b>monitor</b> \xB7 pick things up \xB7 open things \xB7 find what's hidden",wall:"drag on the bricks to <b>spray</b> \xB7 hold still and it runs",park:"press <b>Skate</b> or click the park to drop in",seat:"drag to look around \xB7 click the <b>monitor</b> to use it \xB7 click anything to pick it up",window:"the street, three floors down \xB7 click the <b>glass</b> to go back",tv:"paste a link \xB7 the TV plays it",inspect:"drag to turn it \xB7 scroll to bring it closer",skate:""},dt=()=>{i("hint").innerHTML=st[Z]||""},Ie=!1,Rt=0,Xe=!1,ae={steer:0,push:0,jump:!1,flip:!1,grab:!1,manual:!1,dir:"none",spin:0,balance:0},Te=new Set,Se=!1,De=[],H={pos:new O,look:new O,h:0,init:!0},ee=new O,N="park";addEventListener("keydown",P=>{if(!(P.target.matches&&P.target.matches("input,textarea"))){if(P.code==="Escape"){Z==="site"?w():Z==="skate"?V():Z==="inspect"?C():Vt()?rt():(Z==="wall"||Z==="park"||Z==="window"||Z==="tv"||Z==="seat")&&W("room");return}if((Z==="room"||Z==="seat")&&P.code==="Enter"&&at(),Z==="seat"){let Q={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08],KeyA:[.12,0],KeyD:[-.12,0],KeyW:[0,.08],KeyS:[0,-.08]}[P.code];Q&&(ue.y=Math.max(-2.5,Math.min(2.5,ue.y+Q[0])),ue.p=Math.max(-1,Math.min(.75,ue.p+Q[1])),P.preventDefault())}if(Z==="skate"){if(P.repeat){["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(P.code)&&P.preventDefault();return}Te.add(P.code),(P.code==="KeyJ"||P.code==="KeyF")&&(Se=!0),P.code==="KeyR"&&_e.reset(),["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(P.code)&&P.preventDefault()}}}),addEventListener("gamepadconnected",()=>Jt("Controller connected. A ollie \xB7 X flip \xB7 B grab \xB7 Y manual \xB7 LB/RB spin \xB7 RT push")),addEventListener("keyup",P=>Te.delete(P.code)),addEventListener("blur",()=>Te.clear());let E={on:!1,x:0,y:0,manual:!1,jump:!1,grab:!1,flip:!1,push:!1};{let P=i("stick"),Q=P.firstElementChild,Oe=Tt=>{let bt=P.getBoundingClientRect(),Dt=bt.left+bt.width/2,hn=bt.top+bt.height/2,Un=(Tt.clientX-Dt)/(bt.width/2),pn=(Tt.clientY-hn)/(bt.height/2),Zi=Math.hypot(Un,pn);Zi>1&&(Un/=Zi,pn/=Zi),E.x=Math.abs(Un)<.12?0:Un,E.y=pn,Q.style.transform=`translate(${Un*40}px,${pn*40}px)`};P.addEventListener("pointerdown",Tt=>{E.on=!0,P.setPointerCapture(Tt.pointerId),Oe(Tt)}),P.addEventListener("pointermove",Tt=>{E.on&&Oe(Tt)});let Ye=()=>{E.on=!1,E.x=E.y=0,Q.style.transform=""};P.addEventListener("pointerup",Ye),P.addEventListener("pointercancel",Ye);let it=(Tt,bt)=>{let Dt=i(Tt);Dt.addEventListener("pointerdown",hn=>{E[bt]=!0,Dt.setPointerCapture(hn.pointerId)}),["pointerup","pointercancel"].forEach(hn=>Dt.addEventListener(hn,()=>E[bt]=!1))};it("aOllie","jump"),it("aShove","grab"),it("aMan","manual"),it("aPush","push"),i("aFlip").addEventListener("pointerdown",()=>E.flip=!0)}let D=new Sr,z=new Ae,ce=i("tip"),he=i("file"),re=null,Re=null,be=0,ge=!0,Ve=null,nt=0,vt=new Float32Array(6*256),qt=new $n,qe={chair:()=>Z==="seat"?"stand up":"sit at the desk",monitor:()=>Ie?"enter n0ise":"power on",lamp:()=>ge?"lamp off":"lamp on",poster:()=>"swap poster art",wall:()=>"spray the wall",park:()=>"skate park",item:P=>"pick up \xB7 "+(pt.info(P.item)||{}).name,drawer:()=>"open drawer",keyboard:()=>"lift keyboard",switch:()=>pt.ceilOn?"ceiling light off":"ceiling light on",uv:()=>"blacklight",blinds:()=>K?"lower blinds":"raise blinds",window:()=>Z==="window"?"back to the room":"look outside",ghost:()=>"N0BODY",ball:()=>"throw",fairy:()=>"fairy lights",clamp:()=>"park lamp",tv:()=>"TV",radio:()=>"boombox",lava:()=>"lava lamp"},tt=()=>Z==="room"||Z==="park"||Z==="wall"||Z==="window"||Z==="tv";s.addEventListener("pointermove",P=>{if(Z==="seat"){if(Me=Ee=0,ue.drag){let Oe=3.2/innerWidth*(a.fov/60);if(ue.y=Math.max(-2.5,Math.min(2.5,ue.y-(P.clientX-ue.drag[0])*Oe)),ue.p=Math.max(-1,Math.min(.75,ue.p+(P.clientY-ue.drag[1])*Oe)),ue.drag=[P.clientX,P.clientY],Math.hypot(P.clientX-Re[0],P.clientY-Re[1])>8){ce.style.display="none";return}}}else St[Z]&&(Me=P.clientX/innerWidth*2-1,Ee=P.clientY/innerHeight*2-1);if(Z==="inspect"&&gt){pt.rotateBy(P.clientX-gt[0],P.clientY-gt[1]),gt=[P.clientX,P.clientY];return}if(!tt()){ce.style.display="none";return}if(P.pointerType==="touch"||Be.active){ce.style.display="none",s.style.cursor=Be.active?"crosshair":"";return}re=Ce(P),re&&re.action&&(St[Z]||re.action==="park"||re.action==="wall")&&qe[re.action]?(ce.style.display="block",ce.style.left=P.clientX+"px",ce.style.top=P.clientY+"px",ce.textContent=qe[re.action](re),s.style.cursor="pointer"):(ce.style.display="none",s.style.cursor="")});let gt=null;s.addEventListener("pointerdown",P=>{Re=[P.clientX,P.clientY],Z==="seat"&&(ue.drag=[P.clientX,P.clientY],s.setPointerCapture(P.pointerId)),Z==="inspect"&&(gt=[P.clientX,P.clientY],s.setPointerCapture(P.pointerId))}),s.addEventListener("wheel",P=>{Z==="inspect"&&(pt.zoom(P.deltaY*6e-4),P.preventDefault())},{passive:!1}),s.addEventListener("pointerup",P=>{if(gt=null,ue.drag=null,!Re||Math.hypot(P.clientX-Re[0],P.clientY-Re[1])>8||Be.active||Z==="inspect")return;let Q=Ce(P);if(!Q)return;if(Z==="window"){(Q.action==="window"||Q.action==="blinds")&&W("room");return}if(!St[Z]){Q.action==="park"&&(Z==="park"?q():W("park"));return}let Oe=Q.action;Oe==="monitor"?Z==="room"||Z==="seat"?at():W("room"):Oe==="chair"?Z==="seat"?W("room"):(ue.y=-.1,ue.p=-.2,W("seat",1.1)):Oe==="lamp"?(ge=!ge,I.switch(),g.spot.intensity=ge?9:0,g.warm.intensity=ge?.6:0,g.bulbMat.color.set(ge?16769704:3354664),ge&&g.bulbMat.color.multiplyScalar(3),pt.checkUV()):Oe==="poster"?(be=Q.idx,he.value="",he.click()):Oe==="park"?W("park"):Oe==="wall"?W("wall"):Oe==="item"?vn(Q.item):Oe==="drawer"?Jt(pt.toggleDrawer()?"Something's in here.":""):Oe==="keyboard"?pt.toggleKeyboard():Oe==="switch"?pt.toggleCeil():Oe==="uv"?pt.toggleUV():Oe==="blinds"?le(!K):Oe==="window"?W("window"):Oe==="tv"?W("tv"):Oe==="radio"?Ft("radioPanel"):Oe==="lava"?pt.lavaClick():Oe==="ghost"?fe.poke():Oe==="ball"?pt.throwBall():Oe==="fairy"?pt.toggleFairy():Oe==="clamp"&&pt.toggleClamp()}),he.addEventListener("change",()=>{let P=he.files[0];if(!P)return;let Q=new FileReader;Q.onload=()=>$(be,Q.result,!0),Q.readAsDataURL(P)});let Et=i("toast"),Ut=0,pt=n0({scene:o,camera:a,dom:s,W:g,sfx:I,toast:Jt,onUse(P,Q){P==="spray"?(Be.sel(Q),Jt("Colour loaded. Go paint."),C(()=>W("wall"))):P==="skate"?C(()=>q()):P==="tape"?(C(),je({id:"tape",name:"noise floor mix",sub:"the tape from the drawer",gen:"tape"})):P==="record"?(C(),je({id:"rec"+Q.v,name:Q.name,sub:"vinyl",gen:"lofi",v:Q.v}),Q.v===5&&pt.secret("bside"),fe&&fe.say(Q.v===5?"\u2026you played it.":"Good one.")):P==="radio"?C(()=>Ft("radioPanel")):P==="read"?(C(),oe(Q)):P==="snap"&&C(()=>setTimeout(()=>{Rn=!0,I.click();let Oe=document.createElement("div");Oe.style.cssText="position:fixed;inset:0;background:#fff;z-index:40;pointer-events:none;transition:opacity .6s",document.body.appendChild(Oe),requestAnimationFrame(()=>requestAnimationFrame(()=>{Oe.style.opacity=0,setTimeout(()=>Oe.remove(),700)})),Jt("Snapped. It's in the frame on the desk.")},450))}}),Rn=!1;fe=c0({scene:o,camera:a,interactive:g.interactive,toast:Jt,onCaught:()=>pt.secret("ghost")});let Nn=null,k=0;i("rdPrev").onclick=()=>{k>0&&(k--,me(),I.click())},i("rdNext").onclick=()=>{k<Nn.pages.length-1?(k++,me(),I.click()):i("reader").classList.remove("on")},i("rdX").onclick=()=>i("reader").classList.remove("on");let Ne=()=>{i("secrets").textContent=`secrets ${pt.found()}/${pt.total}`};Ne();let He=pt.secret;pt.secret=P=>{He(P),Ne()};let xt=null,Yt="room";pt.onDrop=()=>{et(Yt),dt();let P=xt;xt=null,P&&P()},i("insUse").onclick=()=>{let P=i("inspect")._info;P&&P.use&&P.use.fn()},i("insDrop").onclick=()=>C();{let P=new ve(new _t(.44,.24,.18),new $t({visible:!1}));P.position.set(2.8,1.42,-.9),P.rotation.y=-.6,P.userData.action="radio",o.add(P),g.interactive.push(P)}g.blobs[0].parent.traverse(P=>P.userData.action="lava"),g.interactive.push(g.blobs[0].parent);let K=!1,pe=0,te=a0(o,{interactive:g.interactive});i("tvUrl").value=te.last||"",i("tvPanel").addEventListener("submit",P=>{P.preventDefault();let Q=te.play(i("tvUrl").value);i("tvErr").textContent=Q?"":"That link doesn't look like a video. Paste a YouTube, Vimeo or Twitch link, or a direct .mp4.",Q&&(I.click(),Z!=="tv"&&W("tv"))}),i("tvOff").onclick=()=>{te.off(),I.click()},i("tvBack").onclick=()=>W("room");let Fe=i("radioPanel");Fe.querySelector(".st").innerHTML=rf.map(P=>`<button type="button" data-id="${P.id}"><b>${P.name}</b><small>${P.sub}</small></button>`).join(""),X.onState=(P,Q)=>{Fe.querySelectorAll(".st button").forEach(Oe=>Oe.classList.toggle("on",!!P&&Oe.dataset.id===P.id)),i("rNow").textContent=P?`${Q==="error"?"can't reach ":Q==="buffering"?"tuning ":"on air \xB7 "}${P.name}`:"off",ke.intensity=P?.25:0},Fe.querySelector(".st").addEventListener("click",P=>{let Q=P.target.closest("button");if(!Q)return;let Oe=rf.find(Ye=>Ye.id===Q.dataset.id);if(X.current&&X.current.id===Oe.id){X.stop();return}je(Oe)}),i("rForm").addEventListener("submit",P=>{P.preventDefault();let Q=i("rUrl").value.trim();if(!/^https?:\/\//.test(Q)){i("rNow").textContent="Paste a full link that starts with https://";return}je({id:"url",name:Q.replace(/^https?:\/\//,"").slice(0,40),sub:"your link",url:Q})}),i("rOff").onclick=()=>X.stop(),i("rVol").oninput=P=>X.setVol(P.target.value/100);let ke=new Sn(8060864,0,1.2,2);ke.position.set(2.62,1.45,-.78),o.add(ke);let Ke="";addEventListener("keydown",P=>{P.target.matches&&P.target.matches("input,textarea")||(Ke=(Ke+P.key).slice(-5).toLowerCase(),(Ke==="n0ise"||Ke==="noise")&&(Ke="",It()))});let ht=0;i("dock").addEventListener("click",P=>{let Q=P.target.closest("button");if(!Q)return;I.click();let Oe=Q.dataset.v;if(Z==="inspect"&&C(),Oe){W(Z===Oe?"room":Oe);return}if(Q.id==="bRadio"){Ft("radioPanel");return}if(Q.id==="bRoom"&&W("room"),Q.id==="bSpray"&&(Z!=="wall"&&W("wall"),Be.active=!0,Ft("sprayPanel"),i("sprayPanel").classList.contains("on")||(Be.active=!1)),Q.id==="bFree"){if(Z==="skate")return;St[Z]||W("room",.6),mt(()=>q("free"));return}Q.id==="bPlay"&&q(),Q.id==="bTime"&&Ft("time")}),i("sprayPanel").addEventListener("click",P=>{P.target.id==="spOk"&&(Be.active=!1,rt())});let En=P=>{_=P,X.setMuted(P),y&&(y.gain.value=_?0:.6),i("mute").textContent=_?"sound off":"sound on"};i("mute").onclick=()=>En(!_),i("reset").onclick=xe,i("skx").onclick=V,i("parkGo").onclick=()=>{I.click(),q()},i("crtTop").onclick=()=>{Pe.setCRT(!Pe.crtOn),i("crtTop").textContent=Pe.crtOn?"CRT on":"CRT off"},i("crtTop").textContent=Pe.crtOn?"CRT on":"CRT off";let en=n.has("hour")?+n.get("hour"):null,rn=i("hourS"),jn=i("hourLive"),ut=i("hourL"),Qn=P=>String(Math.floor(P)).padStart(2,"0")+":"+String(Math.floor(P%1*60)).padStart(2,"0"),Ti=!0,Vn=0,zs=null;rn.oninput=()=>{en=+rn.value,Kt(en)},jn.onclick=()=>{en=null,Kt(Oo())},Kt(en??Oo());let Fi=0,jt=i("bar").firstElementChild,Xn=i("brandsub"),fi=!1,yn=()=>{fi||(fi=!0,g.props.start((P,Q)=>{Ti=!0,jt.style.width=Math.round(P/Q*100)+"%",Xn.textContent=P<Q?`dressing the room ${P}/${Q}`:g.props.failed?`room ready \xB7 ${g.props.failed} props offline, stand-ins used`:"room ready"}))},zn=i("splash");i("load").textContent="room ready",i("splash").classList.add("ready");let vi=i("sRemember");vi.checked=!!Bh;let Nr=0,kh=[],mf=P=>{t=P;try{localStorage.setItem("n0ise-quality",P)}catch{}u.enabled=P==="high",r.setPixelRatio(Math.min(devicePixelRatio,P==="high"?2:1)),Sf(),document.querySelectorAll("#sQual button").forEach(Q=>Q.setAttribute("aria-pressed",Q.dataset.q===P))};mf(t),i("sQual").addEventListener("click",P=>{let Q=P.target.closest("button");Q&&mf(Q.dataset.q)}),i("sSound").onclick=()=>{En(!_),i("sSound").setAttribute("aria-pressed",!_),i("sSound").textContent=_?"Sound off":"Sound on"},window.__n0boot&&window.__n0boot.muted&&(En(!0),i("sSound").setAttribute("aria-pressed","false"),i("sSound").textContent="Sound off"),(()=>{let P=Oo();i("sTime").textContent=`${Qn(P)} \xB7 ${P>=20||P<6?"night":P<8?"dawn":P<17?"day":"dusk"} outside`})(),i("sEnter").onclick=gf,i("sApps").onclick=()=>{try{vi.checked?localStorage.setItem("n0ise-entry","apps"):localStorage.removeItem("n0ise-entry")}catch{}location.href="hub.html"},(n.has("skip")||Bh==="room"&&n.has("room")||window.__n0boot&&window.__n0boot.enter)&&gf();{let P=navigator.connection||{};P.saveData||/^(slow-2g|2g|3g)$/.test(P.effectiveType||"")||(window.requestIdleCallback||setTimeout)(()=>setTimeout(yn,2500),{timeout:8e3})}let xf=performance.now(),vf=0,yf={getDelta(){let P=performance.now(),Q=(P-xf)/1e3;return xf=P,vf+=Math.min(Q,.05),Q},get elapsedTime(){return vf}},_f=0,Mf=0,dl=new O;i("crt").addEventListener("transitionend",()=>{});let Oi=null,zh=!1,P0=0,Hs=null,ar=null,Hh={renderer:r,pr:1.5,frameId:0};Gh(),addEventListener("resize",Sf),window.N0ISE_ROOM={ex:pt,tv:te,room:X,inspect:vn,putDown:C,setBlinds:le,setPoster:(P,Q)=>$(P,Q,!0),resetPosters:xe,setHour:P=>{en=P,Kt(P)},state:()=>Z,scene:o,camera:a,skate:_e,spray:Be,screenUI:Pe,goView:W,enterMonitor:at,enterSkate:q,props:g.props};{let Oe=function(){Oi&&(Oi.stop(),Oi=null),P&&P.setAttribute("aria-pressed","false")},P=i("sGpu");async function Q(){if(!(Oi||zh)){zh=!0;try{if(await Td(!0),At.gpu!=="ready")throw new Error(At.gpuError||"WebGPU module not ready");let{RsRender:Ye}=await Promise.resolve().then(()=>(A0(),w0));Hh.pr=r.getPixelRatio(),Oi=await Ye.start(Hh,{gpuState:"ready",mod:At.gpuMod,gpuError:At.gpuError}),P&&P.setAttribute("aria-pressed","true")}catch(Ye){At.gpuError=String(Ye&&Ye.message||Ye),Oi=null,P&&P.setAttribute("aria-pressed","false");try{localStorage.removeItem("n0ise-gpu")}catch{}Jt("Rust GPU renderer unavailable here, staying on WebGL")}zh=!1}}P&&(P.onclick=()=>{let Ye=!Oi;try{Ye?localStorage.setItem("n0ise-gpu","1"):localStorage.removeItem("n0ise-gpu")}catch{}Ye?Q():Oe()}),(window.requestIdleCallback||setTimeout)(async()=>{if(await Td(!1),At.state==="ready"){Ve=Eh(1,1,[0,0,0],[1,1,1],0,1),pt.useRust();let Ye=Vm(g.blobs.map(it=>it.userData.ph),g.blobs.map(it=>it.userData.sp));Ye&&(Ye.set_targets(K,pt.drawerOpen,pt.kbUp),Ye.step(0,0),Hs=Ye,pt.setRustAnim(()=>{let it=Cr(Ye.out_ptr(),3);return[it[1],it[2]]}))}bd(Ed()?4e4:8e3).then(Ye=>{if(!Ye){At.gpu="unavailable";return}P&&(P.hidden=!1),Ed()&&Q()})},{timeout:3e3}),window.N0ISE_ROOM.pickCheck=(Ye,it)=>{let Tt={clientX:Ye,clientY:it},bt=Ce(Tt),Dt=Ve;Ve=null;let hn=Ce(Tt);return Ve=Dt,[bt&&bt.action||null,hn&&hn.action||null]},window.N0ISE_ROOM.rust=()=>({engine:At.state,engineMs:Math.round(At.ms),ambient:!!Ve,anim:!!Hs,gpu:At.gpu,gpuRender:!!(Oi&&Oi.f),gpuError:At.gpuError,error:At.error})}}
