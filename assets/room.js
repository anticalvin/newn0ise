var R0=Object.defineProperty;var Gh=(i,e)=>()=>(i&&(e=i(i=0)),e);var C0=(i,e)=>{for(var t in e)R0(i,t,{get:e[t],enumerable:!0})};function P0(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function I0(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function to(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function qp(){let i=to("canvas");return i.style.display="block",i}function na(...i){let e="THREE."+i.shift();no?no("log",e,...i):console.log(e,...i)}function Yp(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function vt(...i){i=Yp(i);let e="THREE."+i.shift();if(no)no("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function Tt(...i){i=Yp(i);let e="THREE."+i.shift();if(no)no("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function hr(...i){let e=i.join(" ");e in Mf||(Mf[e]=!0,vt(...i))}function Kp(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}function Ki(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(ii[i&255]+ii[i>>8&255]+ii[i>>16&255]+ii[i>>24&255]+"-"+ii[e&255]+ii[e>>8&255]+"-"+ii[e>>16&15|64]+ii[e>>24&255]+"-"+ii[t&63|128]+ii[t>>8&255]+"-"+ii[t>>16&255]+ii[t>>24&255]+ii[n&255]+ii[n>>8&255]+ii[n>>16&255]+ii[n>>24&255]).toLowerCase()}function kt(i,e,t){return Math.max(e,Math.min(t,i))}function Ju(i,e){return(i%e+e)%e}function L0(i,e,t,n,s){return n+(i-e)*(s-n)/(t-e)}function D0(i,e,t){return i!==e?(t-i)/(e-i):0}function jo(i,e,t){return(1-t)*i+t*e}function N0(i,e,t,n){return jo(i,e,1-Math.exp(-t*n))}function U0(i,e=1){return e-Math.abs(Ju(i,e*2)-e)}function F0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*(3-2*i))}function O0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*i*(i*(i*6-15)+10))}function B0(i,e){return i+Math.floor(Math.random()*(e-i+1))}function z0(i,e){return i+Math.random()*(e-i)}function H0(i){return i*(.5-Math.random())}function k0(i){i!==void 0&&(Sf=i);let e=Sf+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function G0(i){return i*Jo}function V0(i){return i*fr}function W0(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function X0(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function ju(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function q0(i,e,t,n,s){let r=Math.cos,o=Math.sin,a=r(t/2),l=o(t/2),c=r((e+n)/2),h=o((e+n)/2),u=r((e-n)/2),d=o((e-n)/2),p=r((n-e)/2),m=o((n-e)/2);switch(s){case"XYX":i.set(a*h,l*u,l*d,a*c);break;case"YZY":i.set(l*d,a*h,l*u,a*c);break;case"ZXZ":i.set(l*u,l*d,a*h,a*c);break;case"XZX":i.set(a*h,l*m,l*p,a*c);break;case"YXY":i.set(l*p,a*h,l*m,a*c);break;case"ZYZ":i.set(l*m,l*p,a*h,a*c);break;default:vt("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function lh(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Qu(i,e){if(e.constructor===Float32Array)return i;let t=lh(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function ed(i,e){if(e.constructor===Float32Array)return i;let t=lh(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}function Y0(){let i={enabled:!0,workingColorSpace:hi,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===sn&&(s.r=bs(s.r),s.g=bs(s.g),s.b=bs(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===sn&&(s.r=Jr(s.r),s.g=Jr(s.g),s.b=Jr(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===Os?ta:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[hi]:{primaries:e,whitePoint:n,transfer:ta,toXYZ:Ef,fromXYZ:Tf,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:on},outputColorSpaceConfig:{drawingBufferColorSpace:on}},[on]:{primaries:e,whitePoint:n,transfer:sn,toXYZ:Ef,fromXYZ:Tf,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:on}}}),i}function bs(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Jr(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}function Xh(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Jl.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(vt("Texture: Unable to serialize Texture."),{})}function Kh(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}function nu(i,e,t,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){ar.fromArray(i,r);let a=s.x*Math.abs(ar.x)+s.y*Math.abs(ar.y)+s.z*Math.abs(ar.z),l=e.dot(ar),c=t.dot(ar),h=n.dot(ar);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}function Nf(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=Ki()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}function Ml(i,e,t,n,s,r){qr.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?(Vo.x=r*qr.x-s*qr.y,Vo.y=s*qr.x+r*qr.y):Vo.copy(qr),i.copy(e),i.x+=Vo.x,i.y+=Vo.y,i.applyMatrix4(Jp)}function cg(i,e,t,n,s,r,o,a){let l;if(e.side===Ln?l=n.intersectTriangle(o,r,s,!0,a):l=n.intersectTriangle(s,r,o,e.side===os,a),l===null)return null;Cl.copy(a),Cl.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(Cl);return c<t.near||c>t.far?null:{distance:c,point:Cl.clone(),object:i}}function Pl(i,e,t,n,s,r,o,a,l,c){i.getVertexPosition(a,Tl),i.getVertexPosition(l,wl),i.getVertexPosition(c,Al);let h=cg(i,e,t,n,Tl,wl,Al,zf);if(h){let u=new F;Ss.getBarycoord(zf,Tl,wl,Al,u),s&&(h.uv=Ss.getInterpolatedAttribute(s,a,l,c,u,new Re)),r&&(h.uv1=Ss.getInterpolatedAttribute(r,a,l,c,u,new Re)),o&&(h.normal=Ss.getInterpolatedAttribute(o,a,l,c,u,new F),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let d={a,b:l,c,normal:new F,materialIndex:0};Ss.getNormal(Tl,wl,Al,d.normal),h.face=d,h.barycoord=u}return h}function Ul(i,e,t,n,s,r,o){let a=i.geometry.attributes.position;if(tc.fromBufferAttribute(a,s),nc.fromBufferAttribute(a,r),t.distanceSqToSegment(tc,nc,uu,$f)>n)return;uu.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(uu);if(!(c<e.near||c>e.far))return{distance:c,point:$f.clone().applyMatrix4(i.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:i}}function Qf(i,e,t,n,s,r,o){let a=Su.distanceSqToPoint(i);if(a<t){let l=new F;Su.closestPointToPoint(i,l),l.applyMatrix4(n);let c=s.ray.origin.distanceTo(l);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:o})}}function td(){let i=0,e=0,t=0,n=0;function s(r,o,a,l){i=r,e=a,t=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){s(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,u){let d=(o-r)/c-(a-r)/(c+h)+(a-o)/h,p=(a-o)/h-(l-o)/(h+u)+(l-a)/u;d*=h,p*=h,s(o,a,d,p)},calc:function(r){let o=r*r,a=o*r;return i+e*r+t*o+n*a}}}function np(i,e,t,n,s){let r=(n-e)*.5,o=(s-t)*.5,a=i*i,l=i*a;return(2*t-2*n+r+o)*l+(-3*t+3*n-2*r-o)*a+r*i+t}function pg(i,e){let t=1-i;return t*t*e}function mg(i,e){return 2*(1-i)*i*e}function gg(i,e){return i*i*e}function Qo(i,e,t,n){return pg(i,e)+mg(i,t)+gg(i,n)}function xg(i,e){let t=1-i;return t*t*t*e}function vg(i,e){let t=1-i;return 3*t*t*i*e}function yg(i,e){return 3*(1-i)*i*i*e}function _g(i,e){return i*i*i*e}function ea(i,e,t,n,s){return xg(i,e)+vg(i,t)+yg(i,n)+_g(i,s)}function Mg(i,e,t=2){let n=e&&e.length,s=n?e[0]*t:i.length,r=jp(i,0,s,t,!0),o=[];if(!r||r.next===r.prev)return o;let a,l,c;if(n&&(r=wg(i,e,r,t)),i.length>80*t){a=i[0],l=i[1];let h=a,u=l;for(let d=t;d<s;d+=t){let p=i[d],m=i[d+1];p<a&&(a=p),m<l&&(l=m),p>h&&(h=p),m>u&&(u=m)}c=Math.max(h-a,u-l),c=c!==0?32767/c:0}return Ma(r,o,t,a,l,c,0),o}function jp(i,e,t,n,s){let r;if(s===Og(i,e,t,n)>0)for(let o=e;o<t;o+=n)r=ip(o/n|0,i[o],i[o+1],r);else for(let o=t-n;o>=e;o-=n)r=ip(o/n|0,i[o],i[o+1],r);return r&&co(r,r.next)&&(ba(r),r=r.next),r}function gr(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(co(t,t.next)||Fn(t.prev,t,t.next)===0)){if(ba(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function Ma(i,e,t,n,s,r,o){if(!i)return;!o&&r&&Ig(i,n,s,r);let a=i;for(;i.prev!==i.next;){let l=i.prev,c=i.next;if(r?bg(i,n,s,r):Sg(i)){e.push(l.i,i.i,c.i),ba(i),i=c.next,a=c.next;continue}if(i=c,i===a){o?o===1?(i=Eg(gr(i),e),Ma(i,e,t,n,s,r,2)):o===2&&Tg(i,e,t,n,s,r):Ma(gr(i),e,t,n,s,r,1);break}}}function Sg(i){let e=i.prev,t=i,n=i.next;if(Fn(e,t,n)>=0)return!1;let s=e.x,r=t.x,o=n.x,a=e.y,l=t.y,c=n.y,h=Math.min(s,r,o),u=Math.min(a,l,c),d=Math.max(s,r,o),p=Math.max(a,l,c),m=n.next;for(;m!==e;){if(m.x>=h&&m.x<=d&&m.y>=u&&m.y<=p&&$o(s,a,r,l,o,c,m.x,m.y)&&Fn(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function bg(i,e,t,n){let s=i.prev,r=i,o=i.next;if(Fn(s,r,o)>=0)return!1;let a=s.x,l=r.x,c=o.x,h=s.y,u=r.y,d=o.y,p=Math.min(a,l,c),m=Math.min(h,u,d),S=Math.max(a,l,c),g=Math.max(h,u,d),f=bu(p,m,e,t,n),v=bu(S,g,e,t,n),M=i.prevZ,_=i.nextZ;for(;M&&M.z>=f&&_&&_.z<=v;){if(M.x>=p&&M.x<=S&&M.y>=m&&M.y<=g&&M!==s&&M!==o&&$o(a,h,l,u,c,d,M.x,M.y)&&Fn(M.prev,M,M.next)>=0||(M=M.prevZ,_.x>=p&&_.x<=S&&_.y>=m&&_.y<=g&&_!==s&&_!==o&&$o(a,h,l,u,c,d,_.x,_.y)&&Fn(_.prev,_,_.next)>=0))return!1;_=_.nextZ}for(;M&&M.z>=f;){if(M.x>=p&&M.x<=S&&M.y>=m&&M.y<=g&&M!==s&&M!==o&&$o(a,h,l,u,c,d,M.x,M.y)&&Fn(M.prev,M,M.next)>=0)return!1;M=M.prevZ}for(;_&&_.z<=v;){if(_.x>=p&&_.x<=S&&_.y>=m&&_.y<=g&&_!==s&&_!==o&&$o(a,h,l,u,c,d,_.x,_.y)&&Fn(_.prev,_,_.next)>=0)return!1;_=_.nextZ}return!0}function Eg(i,e){let t=i;do{let n=t.prev,s=t.next.next;!co(n,s)&&em(n,t,t.next,s)&&Sa(n,s)&&Sa(s,n)&&(e.push(n.i,t.i,s.i),ba(t),ba(t.next),t=i=s),t=t.next}while(t!==i);return gr(t)}function Tg(i,e,t,n,s,r){let o=i;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&Ng(o,a)){let l=tm(o,a);o=gr(o,o.next),l=gr(l,l.next),Ma(o,e,t,n,s,r,0),Ma(l,e,t,n,s,r,0);return}a=a.next}o=o.next}while(o!==i)}function wg(i,e,t,n){let s=[];for(let r=0,o=e.length;r<o;r++){let a=e[r]*n,l=r<o-1?e[r+1]*n:i.length,c=jp(i,a,l,n,!1);c===c.next&&(c.steiner=!0),s.push(Dg(c))}s.sort(Ag);for(let r=0;r<s.length;r++)t=Rg(s[r],t);return t}function Ag(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(e.next.y-e.y)/(e.next.x-e.x);t=n-s}return t}function Rg(i,e){let t=Cg(i,e);if(!t)return e;let n=tm(t,i);return gr(n,n.next),gr(t,t.next)}function Cg(i,e){let t=e,n=i.x,s=i.y,r=-1/0,o;if(co(i,t))return t;do{if(co(i,t.next))return t.next;if(s<=t.y&&s>=t.next.y&&t.next.y!==t.y){let u=t.x+(s-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(u<=n&&u>r&&(r=u,o=t.x<t.next.x?t:t.next,u===n))return o}t=t.next}while(t!==e);if(!o)return null;let a=o,l=o.x,c=o.y,h=1/0;t=o;do{if(n>=t.x&&t.x>=l&&n!==t.x&&Qp(s<c?n:r,s,l,c,s<c?r:n,s,t.x,t.y)){let u=Math.abs(s-t.y)/(n-t.x);Sa(t,i)&&(u<h||u===h&&(t.x>o.x||t.x===o.x&&Pg(o,t)))&&(o=t,h=u)}t=t.next}while(t!==a);return o}function Pg(i,e){return Fn(i.prev,i,e.prev)<0&&Fn(e.next,i,i.next)<0}function Ig(i,e,t,n){let s=i;do s.z===0&&(s.z=bu(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,Lg(s)}function Lg(i){let e,t=1;do{let n=i,s;i=null;let r=null;for(e=0;n;){e++;let o=n,a=0;for(let c=0;c<t&&(a++,o=o.nextZ,!!o);c++);let l=t;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||n.z<=o.z)?(s=n,n=n.nextZ,a--):(s=o,o=o.nextZ,l--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=o}r.nextZ=null,t*=2}while(e>1);return i}function bu(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function Dg(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function Qp(i,e,t,n,s,r,o,a){return(s-o)*(e-a)>=(i-o)*(r-a)&&(i-o)*(n-a)>=(t-o)*(e-a)&&(t-o)*(r-a)>=(s-o)*(n-a)}function $o(i,e,t,n,s,r,o,a){return!(i===o&&e===a)&&Qp(i,e,t,n,s,r,o,a)}function Ng(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!Ug(i,e)&&(Sa(i,e)&&Sa(e,i)&&Fg(i,e)&&(Fn(i.prev,i,e.prev)||Fn(i,e.prev,e))||co(i,e)&&Fn(i.prev,i,i.next)>0&&Fn(e.prev,e,e.next)>0)}function Fn(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function co(i,e){return i.x===e.x&&i.y===e.y}function em(i,e,t,n){let s=zl(Fn(i,e,t)),r=zl(Fn(i,e,n)),o=zl(Fn(t,n,i)),a=zl(Fn(t,n,e));return!!(s!==r&&o!==a||s===0&&Bl(i,t,e)||r===0&&Bl(i,n,e)||o===0&&Bl(t,i,n)||a===0&&Bl(t,e,n))}function Bl(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function zl(i){return i>0?1:i<0?-1:0}function Ug(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&em(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function Sa(i,e){return Fn(i.prev,i,i.next)<0?Fn(i,e,i.next)>=0&&Fn(i,i.prev,e)>=0:Fn(i,e,i.prev)<0||Fn(i,i.next,e)<0}function Fg(i,e){let t=i,n=!1,s=(i.x+e.x)/2,r=(i.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function tm(i,e){let t=Eu(i.i,i.x,i.y),n=Eu(e.i,e.x,e.y),s=i.next,r=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function ip(i,e,t,n){let s=Eu(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function ba(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function Eu(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Og(i,e,t,n){let s=0;for(let r=e,o=t-n;r<t;r+=n)s+=(i[o]-i[r])*(i[r+1]+i[o+1]),o=r;return s}function sp(i){let e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function rp(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}function zg(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];t.shapes.push(r.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}function Hg(i,e){if(e.shapes=[],Array.isArray(i))for(let t=0,n=i.length;t<n;t++){let s=i[t];e.shapes.push(s.uuid)}else e.shapes.push(i.uuid);return e}function wr(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(op(s))s.isRenderTargetTexture?(vt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(op(s[0])){let r=[];for(let o=0,a=s.length;o<a;o++)r[o]=s[o].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function oi(i){let e={};for(let t=0;t<i.length;t++){let n=wr(i[t]);for(let s in n)e[s]=n[s]}return e}function op(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function kg(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function nd(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:Bt.workingColorSpace}function Ks(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function Zo(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}function Wg(i){function e(s,r){return i[s]-i[r]}let t=i.length,n=new Array(t);for(let s=0;s!==t;++s)n[s]=s;return n.sort(e),n}function ap(i,e,t){let n=i.length,s=new i.constructor(n);for(let r=0,o=0;o!==n;++r){let a=t[r]*e;for(let l=0;l!==e;++l)s[o++]=i[a+l]}return s}function Xg(i,e,t,n){let s=1,r=i[0];for(;r!==void 0&&r[n]===void 0;)r=i[s++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(e.push(r.time),t.push(...o)),r=i[s++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(e.push(r.time),o.toArray(t,t.length)),r=i[s++];while(r!==void 0);else do o=r[n],o!==void 0&&(e.push(r.time),t.push(o)),r=i[s++];while(r!==void 0)}function nm(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function qg(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function Yg(i,e,t,n,s){let r=(i-e)/(s-e);for(let o=0;o<8;o++){let a=nm(r,e,t,n,s)-i;if(Math.abs(a)<1e-10)break;let l=qg(r,e,t,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}function lp(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function cp(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}function Kg(i){switch(i.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return Ps;case"vector":case"vector2":case"vector3":case"vector4":return Qs;case"color":return wa;case"quaternion":return Is;case"bool":case"boolean":return Cs;case"string":return Ls}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+i)}function $g(i){if(i.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");let e=Kg(i.type);if(i.times===void 0){let n=[],s=[];Xg(i.keys,n,s,"value"),i.times=n,i.values=s}let t;return e.parse!==void 0?t=e.parse(i):t=new e(i.name,i.times,i.values,i.interpolation),Zo(i.settings)&&(t.settings={inTangents:Ks(i.settings.inTangents,Float32Array),outTangents:Ks(i.settings.outTangents,Float32Array)}),t}function hp(i){try{let e=i.slice(i.indexOf(":")+1);return new URL(e).protocol==="blob:"}catch{return!1}}function Zg(){this._document.hidden===!1&&this.reset()}function gp(i,e){return i.distance-e.distance}function Iu(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){let r=i.children;for(let o=0,a=r.length;o<a;o++)Iu(r[o],e,t,!0)}}function rd(i,e,t,n){let s=rx(n);switch(t){case Vu:return i*e;case Rc:return i*e/s.components*s.byteLength;case Cc:return i*e/s.components*s.byteLength;case nr:return i*e*2/s.components*s.byteLength;case Pc:return i*e*2/s.components*s.byteLength;case Wu:return i*e*3/s.components*s.byteLength;case gi:return i*e*4/s.components*s.byteLength;case Ic:return i*e*4/s.components*s.byteLength;case Ga:case Va:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Wa:case Xa:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Dc:case Uc:return Math.max(i,16)*Math.max(e,8)/4;case Lc:case Nc:return Math.max(i,8)*Math.max(e,8)/2;case Fc:case Oc:case zc:case Hc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Bc:case qa:case kc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Gc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Vc:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Wc:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case Xc:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case qc:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case Yc:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case Kc:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case $c:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case Zc:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case Jc:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case jc:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case Qc:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case eh:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case th:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case nh:case ih:case sh:return Math.ceil(i/4)*Math.ceil(e/4)*16;case rh:case oh:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Ya:case ah:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function rx(i){switch(i){case ri:case zu:return{byteLength:1,components:1};case _o:case Hu:case Bn:return{byteLength:2,components:1};case wc:case Ac:return{byteLength:2,components:4};case qi:case Tc:case bi:return{byteLength:4,components:1};case ku:case Gu:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}var yc,xp,Du,vp,Mr,yp,go,os,Ln,Sn,ei,xo,Kn,Nu,Uu,_c,Ii,_p,Mp,Sp,bp,Sr,Ep,Tp,wp,Fu,Ou,Na,Ap,Ua,Rp,Cp,Pp,Ip,Lp,Dp,Wl,Xl,ql,jr,Yl,Kl,$l,Zl,Mc,Np,Up,as,Fa,Oa,Ba,br,za,Ha,ka,xu,Fp,Bu,Er,vo,Sc,bc,Xn,Ai,Qr,Pn,Ec,Tr,Hn,yo,Li,ri,zu,Hu,_o,Tc,qi,bi,Bn,wc,Ac,Fs,ku,Gu,Vu,Wu,gi,Es,Yi,Rc,Cc,nr,Pc,Ic,Ga,Va,Wa,Xa,Lc,Dc,Nc,Uc,Fc,Oc,Bc,zc,Hc,qa,kc,Gc,Vc,Wc,Xc,qc,Yc,Kc,$c,Zc,Jc,jc,Qc,eh,th,nh,ih,sh,rh,oh,Ya,ah,ur,dr,Gl,vu,yu,_u,Mu,Op,Xu,Ka,Mo,Bp,So,zp,Os,on,hi,ta,sn,Vl,Hp,kp,Gp,Vp,qu,Wp,Xp,Yu,Ku,$u,Zu,Ri,eo,Mf,no,$p,es,ii,Sf,Jo,fr,ch,Re,yn,F,Vh,bf,It,Wh,Ef,Tf,Bt,Dr,Jl,K0,io,$0,qh,qn,ln,jl,In,ia,Ql,lt,Nr,Bi,Z0,J0,Vs,dl,yi,wf,Af,fi,so,j0,Rf,Ur,gs,fl,Bo,Q0,eg,Cf,Pf,If,Lf,tg,Fr,Yh,cn,dt,ng,ro,Zp,Ws,pl,$e,si,sa,Ts,zi,xs,$h,vs,Or,Br,Df,Zh,Jh,jh,Qh,eu,tu,Ss,Yn,ys,Hi,ml,zr,Hr,kr,Xs,qs,or,zo,gl,xl,ar,Gn,vl,ig,Cn,ra,oa,Nt,sg,Ho,iu,pi,rg,wi,su,Gr,_i,ko,Qn,nn,pr,ci,$s,ru,og,ag,ki,lg,ti,Gi,Vr,Go,Wr,Xr,qr,Vo,Jp,yl,Wo,_l,Uf,ou,Ff,ts,_s,au,Sl,bl,Zs,Kt,Of,lr,El,Bf,Tl,wl,Al,lu,Rl,zf,Cl,ge,Xo,Hf,kf,hg,Gf,Il,cu,Vf,hu,aa,oo,ns,Wf,ug,la,ws,Yr,Xf,Ll,qf,dg,qo,Yo,Ci,cr,fg,Dl,Js,Yf,ec,ao,tc,nc,Kf,Ko,Nl,uu,$f,mr,Zf,Jf,ca,ha,Pi,jf,Su,Fl,Ol,Vi,ua,Mi,Wi,da,fa,_t,pa,is,Ot,As,ic,Si,lo,sc,ep,tp,du,fu,pu,js,ma,rc,ga,oc,xa,va,ya,ac,lc,_a,Xi,Tu,ji,xr,Bg,vr,$t,ho,_n,Rs,yr,ni,Gg,Vg,un,uo,gn,en,Ea,Ta,cc,hc,ss,uc,dc,fc,pc,mi,Cs,wa,Ps,mc,Is,Ls,Qs,Aa,Qi,gc,im,rs,Ms,wu,fo,Kr,xc,Ra,er,Ca,mu,up,dp,po,Hl,kl,Ji,Pa,Ys,fp,pp,Wn,Au,Ds,Ru,Mn,Ns,Cu,tr,Ia,Us,gu,La,$r,Zr,mo,vc,Da,id,Jg,sd,jg,Qg,ex,tx,nx,ix,sx,Pu,mn,C1,mp,_r,Lu,od=Gh(()=>{yc="187",xp=0,Du=1,vp=2,Mr=1,yp=2,go=3,os=0,Ln=1,Sn=2,ei=0,xo=1,Kn=2,Nu=3,Uu=4,_c=5,Ii=100,_p=101,Mp=102,Sp=103,bp=104,Sr=200,Ep=201,Tp=202,wp=203,Fu=204,Ou=205,Na=206,Ap=207,Ua=208,Rp=209,Cp=210,Pp=211,Ip=212,Lp=213,Dp=214,Wl=0,Xl=1,ql=2,jr=3,Yl=4,Kl=5,$l=6,Zl=7,Mc=0,Np=1,Up=2,as=0,Fa=1,Oa=2,Ba=3,br=4,za=5,Ha=6,ka=7,xu="attached",Fp="detached",Bu=300,Er=301,vo=302,Sc=303,bc=304,Xn=1e3,Ai=1001,Qr=1002,Pn=1003,Ec=1004,Tr=1005,Hn=1006,yo=1007,Li=1008,ri=1009,zu=1010,Hu=1011,_o=1012,Tc=1013,qi=1014,bi=1015,Bn=1016,wc=1017,Ac=1018,Fs=1020,ku=35902,Gu=35899,Vu=1021,Wu=1022,gi=1023,Es=1026,Yi=1027,Rc=1028,Cc=1029,nr=1030,Pc=1031,Ic=1033,Ga=33776,Va=33777,Wa=33778,Xa=33779,Lc=35840,Dc=35841,Nc=35842,Uc=35843,Fc=36196,Oc=37492,Bc=37496,zc=37488,Hc=37489,qa=37490,kc=37491,Gc=37808,Vc=37809,Wc=37810,Xc=37811,qc=37812,Yc=37813,Kc=37814,$c=37815,Zc=37816,Jc=37817,jc=37818,Qc=37819,eh=37820,th=37821,nh=36492,ih=36494,sh=36495,rh=36283,oh=36284,Ya=36285,ah=36286,ur=2300,dr=2301,Gl=2302,vu=2303,yu=2400,_u=2401,Mu=2402,Op=2500,Xu=0,Ka=1,Mo=2,Bp=3200,So=0,zp=1,Os="",on="srgb",hi="srgb-linear",ta="linear",sn="srgb",Vl=7680,Hp=519,kp=512,Gp=513,Vp=514,qu=515,Wp=516,Xp=517,Yu=518,Ku=519,$u=35044,Zu="300 es",Ri=2e3,eo=2001;Mf={},no=null;$p={[Wl]:Wl,[ql]:$l,[Yl]:Yl,[jr]:Kl,[Xl]:Xl,[$l]:ql,[Zl]:Zl,[Kl]:jr},es=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}},ii=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Sf=1234567,Jo=Math.PI/180,fr=180/Math.PI;ch={DEG2RAD:Jo,RAD2DEG:fr,generateUUID:Ki,clamp:kt,euclideanModulo:Ju,mapLinear:L0,inverseLerp:D0,lerp:jo,damp:N0,pingpong:U0,smoothstep:F0,smootherstep:O0,randInt:B0,randFloat:z0,randFloatSpread:H0,seededRandom:k0,degToRad:G0,radToDeg:V0,isPowerOfTwo:W0,ceilPowerOfTwo:X0,floorPowerOfTwo:ju,setQuaternionFromProperEuler:q0,normalize:ed,denormalize:Qu},Re=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=kt(this.x,e.x,t.x),this.y=kt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=kt(this.x,e,t),this.y=kt(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(kt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(kt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*s+e.x,this.y=r*s+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},yn=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,o,a){let l=n[s+0],c=n[s+1],h=n[s+2],u=n[s+3],d=r[o+0],p=r[o+1],m=r[o+2],S=r[o+3];if(u!==S||l!==d||c!==p||h!==m){let g=l*d+c*p+h*m+u*S;g<0&&(d=-d,p=-p,m=-m,S=-S,g=-g);let f=1-a;if(g<.9995){let v=Math.acos(g),M=Math.sin(v);f=Math.sin(f*v)/M,a=Math.sin(a*v)/M,l=l*f+d*a,c=c*f+p*a,h=h*f+m*a,u=u*f+S*a}else{l=l*f+d*a,c=c*f+p*a,h=h*f+m*a,u=u*f+S*a;let v=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=v,c*=v,h*=v,u*=v}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,s,r,o){let a=n[s],l=n[s+1],c=n[s+2],h=n[s+3],u=r[o],d=r[o+1],p=r[o+2],m=r[o+3];return e[t]=a*m+h*u+l*p-c*d,e[t+1]=l*m+h*d+c*u-a*p,e[t+2]=c*m+h*p+a*d-l*u,e[t+3]=h*m-a*u-l*d-c*p,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(s/2),u=a(r/2),d=l(n/2),p=l(s/2),m=l(r/2);switch(o){case"XYZ":this._x=d*h*u+c*p*m,this._y=c*p*u-d*h*m,this._z=c*h*m+d*p*u,this._w=c*h*u-d*p*m;break;case"YXZ":this._x=d*h*u+c*p*m,this._y=c*p*u-d*h*m,this._z=c*h*m-d*p*u,this._w=c*h*u+d*p*m;break;case"ZXY":this._x=d*h*u-c*p*m,this._y=c*p*u+d*h*m,this._z=c*h*m+d*p*u,this._w=c*h*u-d*p*m;break;case"ZYX":this._x=d*h*u-c*p*m,this._y=c*p*u+d*h*m,this._z=c*h*m-d*p*u,this._w=c*h*u+d*p*m;break;case"YZX":this._x=d*h*u+c*p*m,this._y=c*p*u+d*h*m,this._z=c*h*m-d*p*u,this._w=c*h*u-d*p*m;break;case"XZY":this._x=d*h*u-c*p*m,this._y=c*p*u-d*h*m,this._z=c*h*m+d*p*u,this._w=c*h*u+d*p*m;break;default:vt("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],h=t[6],u=t[10],d=n+a+u;if(d>0){let p=.5/Math.sqrt(d+1);this._w=.25/p,this._x=(h-l)*p,this._y=(r-c)*p,this._z=(o-s)*p}else if(n>a&&n>u){let p=2*Math.sqrt(1+n-a-u);this._w=(h-l)/p,this._x=.25*p,this._y=(s+o)/p,this._z=(r+c)/p}else if(a>u){let p=2*Math.sqrt(1+a-n-u);this._w=(r-c)/p,this._x=(s+o)/p,this._y=.25*p,this._z=(l+h)/p}else{let p=2*Math.sqrt(1+u-n-a);this._w=(o-s)/p,this._x=(r+c)/p,this._y=(l+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(kt(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+o*a+s*c-r*l,this._y=s*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-s*a,this._w=o*h-n*a-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=this.dot(e);a<0&&(n=-n,s=-s,r=-r,o=-o,a=-a);let l=1-t;if(a<.9995){let c=Math.acos(a),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},F=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(bf.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(bf.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*s-a*n),h=2*(a*t-r*s),u=2*(r*n-o*t);return this.x=t+l*c+o*u-a*h,this.y=n+l*h+a*c-r*u,this.z=s+l*u+r*h-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=kt(this.x,e.x,t.x),this.y=kt(this.y,e.y,t.y),this.z=kt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=kt(this.x,e,t),this.y=kt(this.y,e,t),this.z=kt(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(kt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=s*l-r*a,this.y=r*o-n*l,this.z=n*a-s*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Vh.copy(this).projectOnVector(e),this.sub(Vh)}reflect(e){return this.sub(Vh.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(kt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Vh=new F,bf=new yn,It=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c)}set(e,t,n,s,r,o,a,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=a,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],u=n[7],d=n[2],p=n[5],m=n[8],S=s[0],g=s[3],f=s[6],v=s[1],M=s[4],_=s[7],T=s[2],A=s[5],y=s[8];return r[0]=o*S+a*v+l*T,r[3]=o*g+a*M+l*A,r[6]=o*f+a*_+l*y,r[1]=c*S+h*v+u*T,r[4]=c*g+h*M+u*A,r[7]=c*f+h*_+u*y,r[2]=d*S+p*v+m*T,r[5]=d*g+p*M+m*A,r[8]=d*f+p*_+m*y,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8];return t*o*h-t*a*c-n*r*h+n*a*l+s*r*c-s*o*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=h*o-a*c,d=a*l-h*r,p=c*r-o*l,m=t*u+n*d+s*p;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let S=1/m;return e[0]=u*S,e[1]=(s*c-h*n)*S,e[2]=(a*n-s*o)*S,e[3]=d*S,e[4]=(h*t-s*l)*S,e[5]=(s*r-a*t)*S,e[6]=p*S,e[7]=(n*l-c*t)*S,e[8]=(o*t-n*r)*S,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-s*c,s*l,-s*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return hr("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Wh.makeScale(e,t)),this}rotate(e){return hr("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Wh.makeRotation(-e)),this}translate(e,t){return hr("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Wh.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Wh=new It,Ef=new It().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Tf=new It().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Bt=Y0();Jl=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Dr===void 0&&(Dr=to("canvas")),Dr.width=e.width,Dr.height=e.height;let s=Dr.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Dr}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=to("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=bs(r[o]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(bs(t[n]/255)*255):t[n]=bs(t[n]);return{data:t,width:e.width,height:e.height}}else return vt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},K0=0,io=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:K0++}),this.uuid=Ki(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(Xh(s[o].image)):r.push(Xh(s[o]))}else r=Xh(s);n.url=r}return t||(e.images[this.uuid]=n),n}};$0=0,qh=new F,qn=class i extends es{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=Ai,s=Ai,r=Hn,o=Li,a=gi,l=ri,c=i.DEFAULT_ANISOTROPY,h=Os){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:$0++}),this.uuid=Ki(),this.name="",this.source=new io(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Re(0,0),this.repeat=new Re(1,1),this.center=new Re(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new It,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(qh).x}get height(){return this.source.getSize(qh).y}get depth(){return this.source.getSize(qh).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){vt(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){vt(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Bu)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Xn:e.x=e.x-Math.floor(e.x);break;case Ai:e.x=e.x<0?0:1;break;case Qr:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Xn:e.y=e.y-Math.floor(e.y);break;case Ai:e.y=e.y<0?0:1;break;case Qr:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};qn.DEFAULT_IMAGE=null;qn.DEFAULT_MAPPING=Bu;qn.DEFAULT_ANISOTROPY=1;ln=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,c=l[0],h=l[4],u=l[8],d=l[1],p=l[5],m=l[9],S=l[2],g=l[6],f=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-S)<.01&&Math.abs(m-g)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+S)<.1&&Math.abs(m+g)<.1&&Math.abs(c+p+f-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let M=(c+1)/2,_=(p+1)/2,T=(f+1)/2,A=(h+d)/4,y=(u+S)/4,b=(m+g)/4;return M>_&&M>T?M<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(M),s=A/n,r=y/n):_>T?_<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(_),n=A/s,r=b/s):T<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(T),n=y/r,s=b/r),this.set(n,s,r,t),this}let v=Math.sqrt((g-m)*(g-m)+(u-S)*(u-S)+(d-h)*(d-h));return Math.abs(v)<.001&&(v=1),this.x=(g-m)/v,this.y=(u-S)/v,this.z=(d-h)/v,this.w=Math.acos((c+p+f-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=kt(this.x,e.x,t.x),this.y=kt(this.y,e.y,t.y),this.z=kt(this.z,e.z,t.z),this.w=kt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=kt(this.x,e,t),this.y=kt(this.y,e,t),this.z=kt(this.z,e,t),this.w=kt(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(kt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},jl=class extends es{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Hn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new ln(0,0,e,t),this.scissorTest=!1,this.viewport=new ln(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new qn({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Hn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new io(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},In=class extends jl{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},ia=class extends qn{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Pn,this.minFilter=Pn,this.wrapR=Ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},Ql=class extends qn{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Pn,this.minFilter=Pn,this.wrapR=Ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},lt=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,o,a,l,c,h,u,d,p,m,S,g){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c,h,u,d,p,m,S,g)}set(e,t,n,s,r,o,a,l,c,h,u,d,p,m,S,g){let f=this.elements;return f[0]=e,f[4]=t,f[8]=n,f[12]=s,f[1]=r,f[5]=o,f[9]=a,f[13]=l,f[2]=c,f[6]=h,f[10]=u,f[14]=d,f[3]=p,f[7]=m,f[11]=S,f[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/Nr.setFromMatrixColumn(e,0).length(),r=1/Nr.setFromMatrixColumn(e,1).length(),o=1/Nr.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(e.order==="XYZ"){let d=o*h,p=o*u,m=a*h,S=a*u;t[0]=l*h,t[4]=-l*u,t[8]=c,t[1]=p+m*c,t[5]=d-S*c,t[9]=-a*l,t[2]=S-d*c,t[6]=m+p*c,t[10]=o*l}else if(e.order==="YXZ"){let d=l*h,p=l*u,m=c*h,S=c*u;t[0]=d+S*a,t[4]=m*a-p,t[8]=o*c,t[1]=o*u,t[5]=o*h,t[9]=-a,t[2]=p*a-m,t[6]=S+d*a,t[10]=o*l}else if(e.order==="ZXY"){let d=l*h,p=l*u,m=c*h,S=c*u;t[0]=d-S*a,t[4]=-o*u,t[8]=m+p*a,t[1]=p+m*a,t[5]=o*h,t[9]=S-d*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){let d=o*h,p=o*u,m=a*h,S=a*u;t[0]=l*h,t[4]=m*c-p,t[8]=d*c+S,t[1]=l*u,t[5]=S*c+d,t[9]=p*c-m,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){let d=o*l,p=o*c,m=a*l,S=a*c;t[0]=l*h,t[4]=S-d*u,t[8]=m*u+p,t[1]=u,t[5]=o*h,t[9]=-a*h,t[2]=-c*h,t[6]=p*u+m,t[10]=d-S*u}else if(e.order==="XZY"){let d=o*l,p=o*c,m=a*l,S=a*c;t[0]=l*h,t[4]=-u,t[8]=c*h,t[1]=d*u+S,t[5]=o*h,t[9]=p*u-m,t[2]=m*u-p,t[6]=a*h,t[10]=S*u+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Z0,e,J0)}lookAt(e,t,n){let s=this.elements;return yi.subVectors(e,t),yi.lengthSq()===0&&(yi.z=1),yi.normalize(),Vs.crossVectors(n,yi),Vs.lengthSq()===0&&(Math.abs(n.z)===1?yi.x+=1e-4:yi.z+=1e-4,yi.normalize(),Vs.crossVectors(n,yi)),Vs.normalize(),dl.crossVectors(yi,Vs),s[0]=Vs.x,s[4]=dl.x,s[8]=yi.x,s[1]=Vs.y,s[5]=dl.y,s[9]=yi.y,s[2]=Vs.z,s[6]=dl.z,s[10]=yi.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],u=n[5],d=n[9],p=n[13],m=n[2],S=n[6],g=n[10],f=n[14],v=n[3],M=n[7],_=n[11],T=n[15],A=s[0],y=s[4],b=s[8],L=s[12],R=s[1],U=s[5],I=s[9],k=s[13],O=s[2],X=s[6],te=s[10],Z=s[14],ye=s[3],re=s[7],ve=s[11],fe=s[15];return r[0]=o*A+a*R+l*O+c*ye,r[4]=o*y+a*U+l*X+c*re,r[8]=o*b+a*I+l*te+c*ve,r[12]=o*L+a*k+l*Z+c*fe,r[1]=h*A+u*R+d*O+p*ye,r[5]=h*y+u*U+d*X+p*re,r[9]=h*b+u*I+d*te+p*ve,r[13]=h*L+u*k+d*Z+p*fe,r[2]=m*A+S*R+g*O+f*ye,r[6]=m*y+S*U+g*X+f*re,r[10]=m*b+S*I+g*te+f*ve,r[14]=m*L+S*k+g*Z+f*fe,r[3]=v*A+M*R+_*O+T*ye,r[7]=v*y+M*U+_*X+T*re,r[11]=v*b+M*I+_*te+T*ve,r[15]=v*L+M*k+_*Z+T*fe,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],h=e[2],u=e[6],d=e[10],p=e[14],m=e[3],S=e[7],g=e[11],f=e[15],v=l*p-c*d,M=a*p-c*u,_=a*d-l*u,T=o*p-c*h,A=o*d-l*h,y=o*u-a*h;return t*(S*v-g*M+f*_)-n*(m*v-g*T+f*A)+s*(m*M-S*T+f*y)-r*(m*_-S*A+g*y)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],o=e[5],a=e[9],l=e[2],c=e[6],h=e[10];return t*(o*h-a*c)-n*(r*h-a*l)+s*(r*c-o*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=e[9],d=e[10],p=e[11],m=e[12],S=e[13],g=e[14],f=e[15],v=t*a-n*o,M=t*l-s*o,_=t*c-r*o,T=n*l-s*a,A=n*c-r*a,y=s*c-r*l,b=h*S-u*m,L=h*g-d*m,R=h*f-p*m,U=u*g-d*S,I=u*f-p*S,k=d*f-p*g,O=v*k-M*I+_*U+T*R-A*L+y*b;if(O===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let X=1/O;return e[0]=(a*k-l*I+c*U)*X,e[1]=(s*I-n*k-r*U)*X,e[2]=(S*y-g*A+f*T)*X,e[3]=(d*A-u*y-p*T)*X,e[4]=(l*R-o*k-c*L)*X,e[5]=(t*k-s*R+r*L)*X,e[6]=(g*_-m*y-f*M)*X,e[7]=(h*y-d*_+p*M)*X,e[8]=(o*I-a*R+c*b)*X,e[9]=(n*R-t*I-r*b)*X,e[10]=(m*A-S*_+f*v)*X,e[11]=(u*_-h*A-p*v)*X,e[12]=(a*L-o*U-l*b)*X,e[13]=(t*U-n*L+s*b)*X,e[14]=(S*M-m*T-g*v)*X,e[15]=(h*T-u*M+d*v)*X,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,o=e.x,a=e.y,l=e.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-s*l,c*l+s*a,0,c*a+s*l,h*a+n,h*l-s*o,0,c*l-s*a,h*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,o){return this.set(1,n,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,h=o+o,u=a+a,d=r*c,p=r*h,m=r*u,S=o*h,g=o*u,f=a*u,v=l*c,M=l*h,_=l*u,T=n.x,A=n.y,y=n.z;return s[0]=(1-(S+f))*T,s[1]=(p+_)*T,s[2]=(m-M)*T,s[3]=0,s[4]=(p-_)*A,s[5]=(1-(d+f))*A,s[6]=(g+v)*A,s[7]=0,s[8]=(m+M)*y,s[9]=(g-v)*y,s[10]=(1-(d+S))*y,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let o=Nr.set(s[0],s[1],s[2]).length(),a=Nr.set(s[4],s[5],s[6]).length(),l=Nr.set(s[8],s[9],s[10]).length();r<0&&(o=-o),Bi.copy(this);let c=1/o,h=1/a,u=1/l;return Bi.elements[0]*=c,Bi.elements[1]*=c,Bi.elements[2]*=c,Bi.elements[4]*=h,Bi.elements[5]*=h,Bi.elements[6]*=h,Bi.elements[8]*=u,Bi.elements[9]*=u,Bi.elements[10]*=u,t.setFromRotationMatrix(Bi),n.x=o,n.y=a,n.z=l,this}makePerspective(e,t,n,s,r,o,a=Ri,l=!1){let c=this.elements,h=2*r/(t-e),u=2*r/(n-s),d=(t+e)/(t-e),p=(n+s)/(n-s),m,S;if(l)m=r/(o-r),S=o*r/(o-r);else if(a===Ri)m=-(o+r)/(o-r),S=-2*o*r/(o-r);else if(a===eo)m=-o/(o-r),S=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=p,c[13]=0,c[2]=0,c[6]=0,c[10]=m,c[14]=S,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,o,a=Ri,l=!1){let c=this.elements,h=2/(t-e),u=2/(n-s),d=-(t+e)/(t-e),p=-(n+s)/(n-s),m,S;if(l)m=1/(o-r),S=o/(o-r);else if(a===Ri)m=-2/(o-r),S=-(o+r)/(o-r);else if(a===eo)m=-1/(o-r),S=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=p,c[2]=0,c[6]=0,c[10]=m,c[14]=S,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Nr=new F,Bi=new lt,Z0=new F(0,0,0),J0=new F(1,1,1),Vs=new F,dl=new F,yi=new F,wf=new lt,Af=new yn,fi=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],h=s[9],u=s[2],d=s[6],p=s[10];switch(t){case"XYZ":this._y=Math.asin(kt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-kt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,p),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(kt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-kt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,p),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(kt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,p));break;case"XZY":this._z=Math.asin(-kt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,p),this._y=0);break;default:vt("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return wf.makeRotationFromQuaternion(e),this.setFromRotationMatrix(wf,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Af.setFromEuler(this),this.setFromQuaternion(Af,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};fi.DEFAULT_ORDER="XYZ";so=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},j0=0,Rf=new F,Ur=new yn,gs=new lt,fl=new F,Bo=new F,Q0=new F,eg=new yn,Cf=new F(1,0,0),Pf=new F(0,1,0),If=new F(0,0,1),Lf={type:"added"},tg={type:"removed"},Fr={type:"childadded",child:null},Yh={type:"childremoved",child:null},cn=class i extends es{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:j0++}),this.uuid=Ki(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new F,t=new fi,n=new yn,s=new F(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new lt},normalMatrix:{value:new It}}),this.matrix=new lt,this.matrixWorld=new lt,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new so,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Ur.setFromAxisAngle(e,t),this.quaternion.multiply(Ur),this}rotateOnWorldAxis(e,t){return Ur.setFromAxisAngle(e,t),this.quaternion.premultiply(Ur),this}rotateX(e){return this.rotateOnAxis(Cf,e)}rotateY(e){return this.rotateOnAxis(Pf,e)}rotateZ(e){return this.rotateOnAxis(If,e)}translateOnAxis(e,t){return Rf.copy(e).applyQuaternion(this.quaternion),this.position.add(Rf.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Cf,e)}translateY(e){return this.translateOnAxis(Pf,e)}translateZ(e){return this.translateOnAxis(If,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(gs.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?fl.copy(e):fl.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Bo.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?gs.lookAt(Bo,fl,this.up):gs.lookAt(fl,Bo,this.up),this.quaternion.setFromRotationMatrix(gs),s&&(gs.extractRotation(s.matrixWorld),Ur.setFromRotationMatrix(gs),this.quaternion.premultiply(Ur.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Tt("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Lf),Fr.child=e,this.dispatchEvent(Fr),Fr.child=null):Tt("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(tg),Yh.child=e,this.dispatchEvent(Yh),Yh.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),gs.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),gs.multiply(e.parent.matrixWorld)),e.applyMatrix4(gs),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Lf),Fr.child=e,this.dispatchEvent(Fr),Fr.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Bo,e,Q0),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Bo,eg,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let u=l[c];r(e.shapes,u)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));s.material=a}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];s.animations.push(r(e.animations,l))}}if(t){let a=o(e.geometries),l=o(e.materials),c=o(e.textures),h=o(e.images),u=o(e.shapes),d=o(e.skeletons),p=o(e.animations),m=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),p.length>0&&(n.animations=p),m.length>0&&(n.nodes=m)}return n.object=s,n;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};cn.DEFAULT_UP=new F(0,1,0);cn.DEFAULT_MATRIX_AUTO_UPDATE=!0;cn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;dt=class extends cn{constructor(){super(),this.isGroup=!0,this.type="Group"}},ng={type:"move"},ro=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new dt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new dt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new F,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new F),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new dt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new F,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new F,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){o=!0;for(let S of e.hand.values()){let g=t.getJointPose(S,n),f=this._getHandJoint(c,S);g!==null&&(f.matrix.fromArray(g.transform.matrix),f.matrix.decompose(f.position,f.quaternion,f.scale),f.matrixWorldNeedsUpdate=!0,f.jointRadius=g.radius),f.visible=g!==null}let h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=h.position.distanceTo(u.position),p=.02,m=.005;c.inputState.pinching&&d>p+m?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=p-m&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));a!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.quaternion,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(ng)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new dt;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Zp={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ws={h:0,s:0,l:0},pl={h:0,s:0,l:0};$e=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=on){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Bt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=Bt.workingColorSpace){return this.r=e,this.g=t,this.b=n,Bt.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=Bt.workingColorSpace){if(e=Ju(e,1),t=kt(t,0,1),n=kt(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=Kh(o,r,e+1/3),this.g=Kh(o,r,e),this.b=Kh(o,r,e-1/3)}return Bt.colorSpaceToWorking(this,s),this}setStyle(e,t=on){function n(r){r!==void 0&&parseFloat(r)<1&&vt("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:vt("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);vt("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=on){let n=Zp[e.toLowerCase()];return n!==void 0?this.setHex(n,t):vt("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=bs(e.r),this.g=bs(e.g),this.b=bs(e.b),this}copyLinearToSRGB(e){return this.r=Jr(e.r),this.g=Jr(e.g),this.b=Jr(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=on){return Bt.workingToColorSpace(si.copy(this),e),Math.round(kt(si.r*255,0,255))*65536+Math.round(kt(si.g*255,0,255))*256+Math.round(kt(si.b*255,0,255))}getHexString(e=on){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Bt.workingColorSpace){Bt.workingToColorSpace(si.copy(this),t);let n=si.r,s=si.g,r=si.b,o=Math.max(n,s,r),a=Math.min(n,s,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let u=o-a;switch(c=h<=.5?u/(o+a):u/(2-o-a),o){case n:l=(s-r)/u+(s<r?6:0);break;case s:l=(r-n)/u+2;break;case r:l=(n-s)/u+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=Bt.workingColorSpace){return Bt.workingToColorSpace(si.copy(this),t),e.r=si.r,e.g=si.g,e.b=si.b,e}getStyle(e=on){Bt.workingToColorSpace(si.copy(this),e);let t=si.r,n=si.g,s=si.b;return e!==on?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Ws),this.setHSL(Ws.h+e,Ws.s+t,Ws.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Ws),e.getHSL(pl);let n=jo(Ws.h,pl.h,t),s=jo(Ws.s,pl.s,t),r=jo(Ws.l,pl.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},si=new $e;$e.NAMES=Zp;sa=class i{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new $e(e),this.density=t}clone(){return new i(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}},Ts=class extends cn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new fi,this.environmentIntensity=1,this.environmentRotation=new fi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},zi=new F,xs=new F,$h=new F,vs=new F,Or=new F,Br=new F,Df=new F,Zh=new F,Jh=new F,jh=new F,Qh=new ln,eu=new ln,tu=new ln,Ss=class i{constructor(e=new F,t=new F,n=new F){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),zi.subVectors(e,t),s.cross(zi);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){zi.subVectors(s,t),xs.subVectors(n,t),$h.subVectors(e,t);let o=zi.dot(zi),a=zi.dot(xs),l=zi.dot($h),c=xs.dot(xs),h=xs.dot($h),u=o*c-a*a;if(u===0)return r.set(0,0,0),null;let d=1/u,p=(c*l-a*h)*d,m=(o*h-a*l)*d;return r.set(1-p-m,m,p)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,vs)===null?!1:vs.x>=0&&vs.y>=0&&vs.x+vs.y<=1}static getInterpolation(e,t,n,s,r,o,a,l){return this.getBarycoord(e,t,n,s,vs)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,vs.x),l.addScaledVector(o,vs.y),l.addScaledVector(a,vs.z),l)}static getInterpolatedAttribute(e,t,n,s,r,o){return Qh.setScalar(0),eu.setScalar(0),tu.setScalar(0),Qh.fromBufferAttribute(e,t),eu.fromBufferAttribute(e,n),tu.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(Qh,r.x),o.addScaledVector(eu,r.y),o.addScaledVector(tu,r.z),o}static isFrontFacing(e,t,n,s){return zi.subVectors(n,t),xs.subVectors(e,t),zi.cross(xs).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return zi.subVectors(this.c,this.b),xs.subVectors(this.a,this.b),zi.cross(xs).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,o,a;Or.subVectors(s,n),Br.subVectors(r,n),Zh.subVectors(e,n);let l=Or.dot(Zh),c=Br.dot(Zh);if(l<=0&&c<=0)return t.copy(n);Jh.subVectors(e,s);let h=Or.dot(Jh),u=Br.dot(Jh);if(h>=0&&u<=h)return t.copy(s);let d=l*u-h*c;if(d<=0&&l>=0&&h<=0&&l-h>0)return o=l/(l-h),t.copy(n).addScaledVector(Or,o);jh.subVectors(e,r);let p=Or.dot(jh),m=Br.dot(jh);if(m>=0&&p<=m)return t.copy(r);let S=p*c-l*m;if(S<=0&&c>=0&&m<=0)return a=c/(c-m),t.copy(n).addScaledVector(Br,a);let g=h*m-p*u;if(g<=0&&u-h>=0&&p-m>=0)return Df.subVectors(r,s),a=(u-h)/(u-h+(p-m)),t.copy(s).addScaledVector(Df,a);let f=1/(g+S+d);return o=S*f,a=d*f,t.copy(n).addScaledVector(Or,o).addScaledVector(Br,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Yn=class{constructor(e=new F(1/0,1/0,1/0),t=new F(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Hi.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Hi.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Hi.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,Hi):Hi.fromBufferAttribute(r,o),Hi.applyMatrix4(e.matrixWorld),this.expandByPoint(Hi);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),ml.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),ml.copy(n.boundingBox)),ml.applyMatrix4(e.matrixWorld),this.union(ml)}let s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Hi),Hi.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(zo),gl.subVectors(this.max,zo),zr.subVectors(e.a,zo),Hr.subVectors(e.b,zo),kr.subVectors(e.c,zo),Xs.subVectors(Hr,zr),qs.subVectors(kr,Hr),or.subVectors(zr,kr);let t=[0,-Xs.z,Xs.y,0,-qs.z,qs.y,0,-or.z,or.y,Xs.z,0,-Xs.x,qs.z,0,-qs.x,or.z,0,-or.x,-Xs.y,Xs.x,0,-qs.y,qs.x,0,-or.y,or.x,0];return!nu(t,zr,Hr,kr,gl)||(t=[1,0,0,0,1,0,0,0,1],!nu(t,zr,Hr,kr,gl))?!1:(xl.crossVectors(Xs,qs),t=[xl.x,xl.y,xl.z],nu(t,zr,Hr,kr,gl))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Hi).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Hi).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(ys[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ys[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ys[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ys[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ys[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ys[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ys[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ys[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ys),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ys=[new F,new F,new F,new F,new F,new F,new F,new F],Hi=new F,ml=new Yn,zr=new F,Hr=new F,kr=new F,Xs=new F,qs=new F,or=new F,zo=new F,gl=new F,xl=new F,ar=new F;Gn=new F,vl=new Re,ig=0,Cn=class extends es{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:ig++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=$u,this.updateRanges=[],this.gpuType=bi,this.version=0,this._normalizationScale=e!==void 0?lh(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)vl.fromBufferAttribute(this,t),vl.applyMatrix3(e),this.setXY(t,vl.x,vl.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Gn.fromBufferAttribute(this,t),Gn.applyMatrix3(e),this.setXYZ(t,Gn.x,Gn.y,Gn.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Gn.fromBufferAttribute(this,t),Gn.applyMatrix4(e),this.setXYZ(t,Gn.x,Gn.y,Gn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Gn.fromBufferAttribute(this,t),Gn.applyNormalMatrix(e),this.setXYZ(t,Gn.x,Gn.y,Gn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Gn.fromBufferAttribute(this,t),Gn.transformDirection(e),this.setXYZ(t,Gn.x,Gn.y,Gn.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):Qu(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):ed(e,this.array)}},ra=class extends Cn{constructor(e,t,n){super(new Uint16Array(e),t,n)}},oa=class extends Cn{constructor(e,t,n){super(new Uint32Array(e),t,n)}},Nt=class extends Cn{constructor(e,t,n){super(new Float32Array(e),t,n)}},sg=new Yn,Ho=new F,iu=new F,pi=class{constructor(e=new F,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):sg.setFromPoints(e).getCenter(n);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Ho.subVectors(e,this.center);let t=Ho.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Ho,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(iu.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Ho.copy(e.center).add(iu)),this.expandByPoint(Ho.copy(e.center).sub(iu))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},rg=0,wi=new lt,su=new cn,Gr=new F,_i=new Yn,ko=new Yn,Qn=new F,nn=class i extends es{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:rg++}),this.uuid=Ki(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(P0(e)?oa:ra)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new It().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return wi.makeRotationFromQuaternion(e),this.applyMatrix4(wi),this}rotateX(e){return wi.makeRotationX(e),this.applyMatrix4(wi),this}rotateY(e){return wi.makeRotationY(e),this.applyMatrix4(wi),this}rotateZ(e){return wi.makeRotationZ(e),this.applyMatrix4(wi),this}translate(e,t,n){return wi.makeTranslation(e,t,n),this.applyMatrix4(wi),this}scale(e,t,n){return wi.makeScale(e,t,n),this.applyMatrix4(wi),this}lookAt(e){return su.lookAt(e),su.updateMatrix(),this.applyMatrix4(su.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Gr).negate(),this.translate(Gr.x,Gr.y,Gr.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let o=e[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Nt(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&vt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Yn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Tt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new F(-1/0,-1/0,-1/0),new F(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];_i.setFromBufferAttribute(r),this.morphTargetsRelative?(Qn.addVectors(this.boundingBox.min,_i.min),this.boundingBox.expandByPoint(Qn),Qn.addVectors(this.boundingBox.max,_i.max),this.boundingBox.expandByPoint(Qn)):(this.boundingBox.expandByPoint(_i.min),this.boundingBox.expandByPoint(_i.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Tt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new pi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Tt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new F,1/0);return}if(e){let n=this.boundingSphere.center;if(_i.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){let a=t[r];ko.setFromBufferAttribute(a),this.morphTargetsRelative?(Qn.addVectors(_i.min,ko.min),_i.expandByPoint(Qn),Qn.addVectors(_i.max,ko.max),_i.expandByPoint(Qn)):(_i.expandByPoint(ko.min),_i.expandByPoint(ko.max))}_i.getCenter(n);let s=0;for(let r=0,o=e.count;r<o;r++)Qn.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Qn));if(t)for(let r=0,o=t.length;r<o;r++){let a=t[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)Qn.fromBufferAttribute(a,c),l&&(Gr.fromBufferAttribute(e,c),Qn.add(Gr)),s=Math.max(s,n.distanceToSquared(Qn))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&Tt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){Tt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==n.count)&&(o=new Cn(new Float32Array(4*n.count),4),this.setAttribute("tangent",o));let a=[],l=[],c=new Uint8Array(n.count);for(let L=0;L<n.count;L++)a[L]=new F,l[L]=new F;let h=new F,u=new F,d=new F,p=new Re,m=new Re,S=new Re,g=new F,f=new F;function v(L,R,U){c[L]=c[R]=c[U]=1,h.fromBufferAttribute(n,L),u.fromBufferAttribute(n,R),d.fromBufferAttribute(n,U),p.fromBufferAttribute(r,L),m.fromBufferAttribute(r,R),S.fromBufferAttribute(r,U),u.sub(h),d.sub(h),m.sub(p),S.sub(p);let I=1/(m.x*S.y-S.x*m.y);isFinite(I)&&(g.copy(u).multiplyScalar(S.y).addScaledVector(d,-m.y).multiplyScalar(I),f.copy(d).multiplyScalar(m.x).addScaledVector(u,-S.x).multiplyScalar(I),a[L].add(g),a[R].add(g),a[U].add(g),l[L].add(f),l[R].add(f),l[U].add(f))}let M=this.groups;M.length===0&&(M=[{start:0,count:e.count}]);for(let L=0,R=M.length;L<R;++L){let U=M[L],I=U.start,k=U.count;for(let O=I,X=I+k;O<X;O+=3)v(e.getX(O+0),e.getX(O+1),e.getX(O+2))}let _=new F,T=new F,A=new F,y=new F;function b(L){A.fromBufferAttribute(s,L),y.copy(A);let R=a[L];_.copy(R),_.sub(A.multiplyScalar(A.dot(R))).normalize(),T.crossVectors(y,R);let I=T.dot(l[L])<0?-1:1;o.setXYZW(L,_.x,_.y,_.z,I)}for(let L=0,R=n.count;L<R;++L)c[L]&&b(L);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new Cn(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,p=n.count;d<p;d++)n.setXYZ(d,0,0,0);let s=new F,r=new F,o=new F,a=new F,l=new F,c=new F,h=new F,u=new F;if(e)for(let d=0,p=e.count;d<p;d+=3){let m=e.getX(d+0),S=e.getX(d+1),g=e.getX(d+2);s.fromBufferAttribute(t,m),r.fromBufferAttribute(t,S),o.fromBufferAttribute(t,g),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),a.fromBufferAttribute(n,m),l.fromBufferAttribute(n,S),c.fromBufferAttribute(n,g),a.add(h),l.add(h),c.add(h),n.setXYZ(m,a.x,a.y,a.z),n.setXYZ(S,l.x,l.y,l.z),n.setXYZ(g,c.x,c.y,c.z)}else for(let d=0,p=t.count;d<p;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Qn.fromBufferAttribute(e,t),Qn.normalize(),e.setXYZ(t,Qn.x,Qn.y,Qn.z)}toNonIndexed(){function e(a,l){let c=a.array,h=a.itemSize,u=a.normalized,d=new c.constructor(l.length*h),p=0,m=0;for(let S=0,g=l.length;S<g;S++){a.isInterleavedBufferAttribute?p=l[S]*a.data.stride+a.offset:p=l[S]*h;for(let f=0;f<h;f++)d[m++]=c[p++]}return new Cn(d,h,u)}if(this.index===null)return vt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let a in s){let l=s[a],c=e(l,n);t.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let h=0,u=c.length;h<u;h++){let d=c[h],p=e(d,n);l.push(p)}t.morphAttributes[a]=l}t.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let c=n[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let u=0,d=c.length;u<d;u++){let p=c[u];h.push(p.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(e.data.boundingSphere=a.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],u=r[c];for(let d=0,p=u.length;d<p;d++)h.push(u[d].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let o=e.groups;for(let c=0,h=o.length;c<h;c++){let u=o[c];this.addGroup(u.start,u.count,u.materialIndex)}let a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},pr=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=$u,this.updateRanges=[],this.version=0,this.uuid=Ki()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Nf(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Nf(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};ci=new F,$s=class i{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s,this._normalizationScale=e!==void 0?lh(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)ci.fromBufferAttribute(this,t),ci.applyMatrix4(e),this.setXYZ(t,ci.x,ci.y,ci.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)ci.fromBufferAttribute(this,t),ci.applyNormalMatrix(e),this.setXYZ(t,ci.x,ci.y,ci.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)ci.fromBufferAttribute(this,t),ci.transformDirection(e),this.setXYZ(t,ci.x,ci.y,ci.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){na("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new Cn(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new i(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){na("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):Qu(e,this.data.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):ed(e,this.data.array)}},ru=new F,og=new F,ag=new It,ki=class{constructor(e=new F(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=ru.subVectors(n,t).cross(og.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(ru),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let o=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(o<0||o>1)?null:t.copy(e.start).addScaledVector(s,o)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||ag.getNormalMatrix(e),s=this.coplanarPoint(ru).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},lg=0,ti=class extends es{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:lg++}),this.uuid=Ki(),this.name="",this.type="Material",this.blending=xo,this.side=os,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Fu,this.blendDst=Ou,this.blendEquation=Ii,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new $e(0,0,0),this.blendAlpha=0,this.depthFunc=jr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Hp,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Vl,this.stencilZFail=Vl,this.stencilZPass=Vl,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){vt(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){vt(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(t){let r=s(e.textures),o=s(e.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new $e().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new ki().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Re().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Re().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}},Gi=class extends ti{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new $e(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Go=new F,Wr=new F,Xr=new F,qr=new Re,Vo=new Re,Jp=new lt,yl=new F,Wo=new F,_l=new F,Uf=new Re,ou=new Re,Ff=new Re,ts=class extends cn{constructor(e=new Gi){if(super(),this.isSprite=!0,this.type="Sprite",Vr===void 0){Vr=new nn;let t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new pr(t,5);Vr.setIndex([0,1,2,0,2,3]),Vr.setAttribute("position",new $s(n,3,0,!1)),Vr.setAttribute("uv",new $s(n,2,3,!1))}this.geometry=Vr,this.material=e,this.center=new Re(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&Tt('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Wr.setFromMatrixScale(this.matrixWorld),Jp.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),Xr.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Wr.multiplyScalar(-Xr.z);let n=this.material.rotation,s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));let o=this.center;Ml(yl.set(-.5,-.5,0),Xr,o,Wr,s,r),Ml(Wo.set(.5,-.5,0),Xr,o,Wr,s,r),Ml(_l.set(.5,.5,0),Xr,o,Wr,s,r),Uf.set(0,0),ou.set(1,0),Ff.set(1,1);let a=e.ray.intersectTriangle(yl,Wo,_l,!1,Go);if(a===null&&(Ml(Wo.set(-.5,.5,0),Xr,o,Wr,s,r),ou.set(0,1),a=e.ray.intersectTriangle(yl,_l,Wo,!1,Go),a===null))return;let l=e.ray.origin.distanceTo(Go);l<e.near||l>e.far||t.push({distance:l,point:Go.clone(),uv:Ss.getInterpolation(Go,yl,Wo,_l,Uf,ou,Ff,new Re),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t}};_s=new F,au=new F,Sl=new F,bl=new F,Zs=class{constructor(e=new F,t=new F(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,_s)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=_s.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(_s.copy(this.origin).addScaledVector(this.direction,t),_s.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){au.copy(e).add(t).multiplyScalar(.5),Sl.copy(t).sub(e).normalize(),bl.copy(this.origin).sub(au);let r=e.distanceTo(t)*.5,o=-this.direction.dot(Sl),a=bl.dot(this.direction),l=-bl.dot(Sl),c=bl.lengthSq(),h=Math.abs(1-o*o),u,d,p,m;if(h>0)if(u=o*l-a,d=o*a-l,m=r*h,u>=0)if(d>=-m)if(d<=m){let S=1/h;u*=S,d*=S,p=u*(u+o*d+2*a)+d*(o*u+d+2*l)+c}else d=r,u=Math.max(0,-(o*d+a)),p=-u*u+d*(d+2*l)+c;else d=-r,u=Math.max(0,-(o*d+a)),p=-u*u+d*(d+2*l)+c;else d<=-m?(u=Math.max(0,-(-o*r+a)),d=u>0?-r:Math.min(Math.max(-r,-l),r),p=-u*u+d*(d+2*l)+c):d<=m?(u=0,d=Math.min(Math.max(-r,-l),r),p=d*(d+2*l)+c):(u=Math.max(0,-(o*r+a)),d=u>0?r:Math.min(Math.max(-r,-l),r),p=-u*u+d*(d+2*l)+c);else d=o>0?-r:r,u=Math.max(0,-(o*d+a)),p=-u*u+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(au).addScaledVector(Sl,d),p}intersectSphere(e,t){if(e.radius<0)return null;_s.subVectors(e.center,this.origin);let n=_s.dot(this.direction),s=_s.dot(_s)-n*n,r=e.radius*e.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,t):this.at(a,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,o,a,l,c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,s=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,s=(e.min.x-d.x)*c),h>=0?(r=(e.min.y-d.y)*h,o=(e.max.y-d.y)*h):(r=(e.max.y-d.y)*h,o=(e.min.y-d.y)*h),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(e.min.z-d.z)*u,l=(e.max.z-d.z)*u):(a=(e.max.z-d.z)*u,l=(e.min.z-d.z)*u),n>l||a>s)||((a>n||n!==n)&&(n=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,_s)!==null}intersectTriangle(e,t,n,s,r){let o=this.origin,a=this.direction,l=a.x,c=a.y,h=a.z,u=e.x-o.x,d=e.y-o.y,p=e.z-o.z,m=t.x-o.x,S=t.y-o.y,g=t.z-o.z,f=n.x-o.x,v=n.y-o.y,M=n.z-o.z,_=Math.abs(l),T=Math.abs(c),A=Math.abs(h),y,b,L,R,U,I,k,O,X,te,Z,ye;if(_>=T&&_>=A?(L=l,I=u,X=m,ye=f,l>=0?(y=c,b=h,R=d,U=p,k=S,O=g,te=v,Z=M):(y=h,b=c,R=p,U=d,k=g,O=S,te=M,Z=v)):T>=A?(L=c,I=d,X=S,ye=v,c>=0?(y=h,b=l,R=p,U=u,k=g,O=m,te=M,Z=f):(y=l,b=h,R=u,U=p,k=m,O=g,te=f,Z=M)):(L=h,I=p,X=g,ye=M,h>=0?(y=l,b=c,R=u,U=d,k=m,O=S,te=f,Z=v):(y=c,b=l,R=d,U=u,k=S,O=m,te=v,Z=f)),L===0)return null;let re=y/L,ve=b/L,fe=1/L,_e=R-re*I,Be=U-ve*I,de=k-re*X,Ae=O-ve*X,Le=te-re*ye,Ge=Z-ve*ye,Ce=Le*Ae-Ge*de,Ue=_e*Ge-Be*Le,at=de*Be-Ae*_e;if(s){if(Ce<0||Ue<0||at<0)return null}else if((Ce<0||Ue<0||at<0)&&(Ce>0||Ue>0||at>0))return null;let We=Ce+Ue+at;if(We===0)return null;let rt=fe*(Ce*I+Ue*X+at*ye);return(We>0?rt<0:rt>0)?null:this.at(rt/We,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Kt=class extends ti{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new $e(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new fi,this.combine=Mc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},Of=new lt,lr=new Zs,El=new pi,Bf=new F,Tl=new F,wl=new F,Al=new F,lu=new F,Rl=new F,zf=new F,Cl=new F,ge=class extends cn{constructor(e=new nn,t=new Kt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let a=this.morphTargetInfluences;if(r&&a){Rl.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=a[l],u=r[l];h!==0&&(lu.fromBufferAttribute(u,e),o?Rl.addScaledVector(lu,h):Rl.addScaledVector(lu.sub(t),h))}t.add(Rl)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),El.copy(n.boundingSphere),El.applyMatrix4(r),lr.copy(e.ray).recast(e.near),!(El.containsPoint(lr.origin)===!1&&(lr.intersectSphere(El,Bf)===null||lr.origin.distanceToSquared(Bf)>(e.far-e.near)**2))&&(Of.copy(r).invert(),lr.copy(e.ray).applyMatrix4(Of),!(n.boundingBox!==null&&lr.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,lr)))}_computeIntersections(e,t,n){let s,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,p=r.drawRange;if(a!==null)if(Array.isArray(o))for(let m=0,S=d.length;m<S;m++){let g=d[m],f=o[g.materialIndex],v=Math.max(g.start,p.start),M=Math.min(a.count,Math.min(g.start+g.count,p.start+p.count));for(let _=v,T=M;_<T;_+=3){let A=a.getX(_),y=a.getX(_+1),b=a.getX(_+2);s=Pl(this,f,e,n,c,h,u,A,y,b),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{let m=Math.max(0,p.start),S=Math.min(a.count,p.start+p.count);for(let g=m,f=S;g<f;g+=3){let v=a.getX(g),M=a.getX(g+1),_=a.getX(g+2);s=Pl(this,o,e,n,c,h,u,v,M,_),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let m=0,S=d.length;m<S;m++){let g=d[m],f=o[g.materialIndex],v=Math.max(g.start,p.start),M=Math.min(l.count,Math.min(g.start+g.count,p.start+p.count));for(let _=v,T=M;_<T;_+=3){let A=_,y=_+1,b=_+2;s=Pl(this,f,e,n,c,h,u,A,y,b),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{let m=Math.max(0,p.start),S=Math.min(l.count,p.start+p.count);for(let g=m,f=S;g<f;g+=3){let v=g,M=g+1,_=g+2;s=Pl(this,o,e,n,c,h,u,v,M,_),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}}};Xo=new ln,Hf=new ln,kf=new ln,hg=new ln,Gf=new lt,Il=new F,cu=new pi,Vf=new lt,hu=new Zs,aa=class extends ge{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=xu,this.bindMatrix=new lt,this.bindMatrixInverse=new lt,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new Yn),this.boundingBox.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,Il),this.boundingBox.expandByPoint(Il)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new pi),this.boundingSphere.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,Il),this.boundingSphere.expandByPoint(Il)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}raycast(e,t){let n=this.material,s=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),cu.copy(this.boundingSphere),cu.applyMatrix4(s),e.ray.intersectsSphere(cu)!==!1&&(Vf.copy(s).invert(),hu.copy(e.ray).applyMatrix4(Vf),!(this.boundingBox!==null&&hu.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(e,t,hu)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new ln,t=this.geometry.attributes.skinWeight;for(let n=0,s=t.count;n<s;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r!==1/0?e.multiplyScalar(r):e.set(1,0,0,0),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===xu?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===Fp?this.bindMatrixInverse.copy(this.bindMatrix).invert():vt("SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,s=this.geometry;Hf.fromBufferAttribute(s.attributes.skinIndex,e),kf.fromBufferAttribute(s.attributes.skinWeight,e),t.isVector4?(Xo.copy(t),t.set(0,0,0,0)):(Xo.set(t.x,t.y,t.z,1),t.set(0,0,0)),Xo.applyMatrix4(this.bindMatrix);for(let r=0;r<4;r++){let o=kf.getComponent(r);if(o!==0){let a=Hf.getComponent(r);Gf.multiplyMatrices(n.bones[a].matrixWorld,n.boneInverses[a]),t.addScaledVector(hg.copy(Xo).applyMatrix4(Gf),o)}}return t.isVector4&&(t.w=Xo.w),t.applyMatrix4(this.bindMatrixInverse)}},oo=class extends cn{constructor(){super(),this.isBone=!0,this.type="Bone"}},ns=class extends qn{constructor(e=null,t=1,n=1,s,r,o,a,l,c=Pn,h=Pn,u,d){super(null,o,a,l,c,h,s,r,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Wf=new lt,ug=new lt,la=class i{constructor(e=[],t=[]){this.uuid=Ki(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){vt("Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,s=this.bones.length;n<s;n++)this.boneInverses.push(new lt)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let n=new lt;this.bones[e]&&n.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&n.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,s=this.boneTexture;for(let r=0,o=e.length;r<o;r++){let a=e[r]?e[r].matrixWorld:ug;Wf.multiplyMatrices(a,t[r]),Wf.toArray(n,r*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new i(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new ns(t,e,e,gi,bi);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let s=this.bones[t];if(s.name===e)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,s=e.bones.length;n<s;n++){let r=e.bones[n],o=t[r];o===void 0&&(vt("Skeleton: No bone found with UUID:",r),o=new oo),this.bones.push(o),this.boneInverses.push(new lt().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let s=0,r=t.length;s<r;s++){let o=t[s];e.bones.push(o.uuid);let a=n[s];e.boneInverses.push(a.toArray())}return e}},ws=class extends Cn{constructor(e,t,n,s=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Yr=new lt,Xf=new lt,Ll=[],qf=new Yn,dg=new lt,qo=new ge,Yo=new pi,Ci=class extends ge{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new ws(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,dg)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Yn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Yr),qf.copy(e.boundingBox).applyMatrix4(Yr),this.boundingBox.union(qf)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new pi),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Yr),Yo.copy(e.boundingSphere).applyMatrix4(Yr),this.boundingSphere.union(Yo)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=e*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(e,t){let n=this.matrixWorld,s=this.count;if(qo.geometry=this.geometry,qo.material=this.material,qo.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Yo.copy(this.boundingSphere),Yo.applyMatrix4(n),e.ray.intersectsSphere(Yo)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Yr),Xf.multiplyMatrices(n,Yr),qo.matrixWorld=Xf,qo.raycast(e,Ll);for(let o=0,a=Ll.length;o<a;o++){let l=Ll[o];l.instanceId=r,l.object=this,t.push(l)}Ll.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new ws(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new ns(new Float32Array(s*this.count),s,this.count,Rc,bi));let r=this.morphTexture.source.data.data,o=0;for(let c=0;c<n.length;c++)o+=n[c];let a=this.geometry.morphTargetsRelative?1:1-o,l=s*e;return r[l]=a,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},cr=new pi,fg=new Re(.5,.5),Dl=new F,Js=class{constructor(e=new ki,t=new ki,n=new ki,s=new ki,r=new ki,o=new ki){this.planes=[e,t,n,s,r,o]}set(e,t,n,s,r,o){let a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Ri,n=!1){let s=this.planes,r=e.elements,o=r[0],a=r[1],l=r[2],c=r[3],h=r[4],u=r[5],d=r[6],p=r[7],m=r[8],S=r[9],g=r[10],f=r[11],v=r[12],M=r[13],_=r[14],T=r[15];if(s[0].setComponents(c-o,p-h,f-m,T-v).normalize(),s[1].setComponents(c+o,p+h,f+m,T+v).normalize(),s[2].setComponents(c+a,p+u,f+S,T+M).normalize(),s[3].setComponents(c-a,p-u,f-S,T-M).normalize(),n)s[4].setComponents(l,d,g,_).normalize(),s[5].setComponents(c-l,p-d,f-g,T-_).normalize();else if(s[4].setComponents(c-l,p-d,f-g,T-_).normalize(),t===Ri)s[5].setComponents(c+l,p+d,f+g,T+_).normalize();else if(t===eo)s[5].setComponents(l,d,g,_).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),cr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),cr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(cr)}intersectsSprite(e){cr.center.set(0,0,0);let t=fg.distanceTo(e.center);return cr.radius=.7071067811865476+t,cr.applyMatrix4(e.matrixWorld),this.intersectsSphere(cr)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(Dl.x=s.normal.x>0?e.max.x:e.min.x,Dl.y=s.normal.y>0?e.max.y:e.min.y,Dl.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(Dl)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Yf=new lt,ec=class i{constructor(){this.coordinateSystem=Ri,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];Yf.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new Js),n[s].setFromProjectionMatrix(Yf,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new Js),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}},ao=class extends ti{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new $e(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},tc=new F,nc=new F,Kf=new lt,Ko=new Zs,Nl=new pi,uu=new F,$f=new F,mr=class extends cn{constructor(e=new nn,t=new ao){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)tc.fromBufferAttribute(t,s-1),nc.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=tc.distanceTo(nc);e.setAttribute("lineDistance",new Nt(n,1))}else vt("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Nl.copy(n.boundingSphere),Nl.applyMatrix4(s),Nl.radius+=r,e.ray.intersectsSphere(Nl)===!1)return;Kf.copy(s).invert(),Ko.copy(e.ray).applyMatrix4(Kf);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){let p=Math.max(0,o.start),m=Math.min(h.count,o.start+o.count);for(let S=p,g=m-1;S<g;S+=c){let f=h.getX(S),v=h.getX(S+1),M=Ul(this,e,Ko,l,f,v,S);M&&t.push(M)}if(this.isLineLoop){let S=h.getX(m-1),g=h.getX(p),f=Ul(this,e,Ko,l,S,g,m-1);f&&t.push(f)}}else{let p=Math.max(0,o.start),m=Math.min(d.count,o.start+o.count);for(let S=p,g=m-1;S<g;S+=c){let f=Ul(this,e,Ko,l,S,S+1,S);f&&t.push(f)}if(this.isLineLoop){let S=Ul(this,e,Ko,l,m-1,p,m-1);S&&t.push(S)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};Zf=new F,Jf=new F,ca=class extends mr{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)Zf.fromBufferAttribute(t,s),Jf.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Zf.distanceTo(Jf);e.setAttribute("lineDistance",new Nt(n,1))}else vt("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},ha=class extends mr{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type="LineLoop"}},Pi=class extends ti{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new $e(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},jf=new lt,Su=new Zs,Fl=new pi,Ol=new F,Vi=class extends cn{constructor(e=new nn,t=new Pi){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Fl.copy(n.boundingSphere),Fl.applyMatrix4(s),Fl.radius+=r,e.ray.intersectsSphere(Fl)===!1)return;jf.copy(s).invert(),Su.copy(e.ray).applyMatrix4(jf);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=n.index,u=n.attributes.position;if(c!==null){let d=Math.max(0,o.start),p=Math.min(c.count,o.start+o.count);for(let m=d,S=p;m<S;m++){let g=c.getX(m);Ol.fromBufferAttribute(u,g),Qf(Ol,g,l,s,e,t,this)}}else{let d=Math.max(0,o.start),p=Math.min(u.count,o.start+o.count);for(let m=d,S=p;m<S;m++)Ol.fromBufferAttribute(u,m),Qf(Ol,m,l,s,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};ua=class extends qn{constructor(e=[],t=Er,n,s,r,o,a,l,c,h){super(e,t,n,s,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Mi=class extends qn{constructor(e,t,n,s,r,o,a,l,c){super(e,t,n,s,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Wi=class extends qn{constructor(e,t,n=qi,s,r,o,a=Pn,l=Pn,c,h=Es,u=1){if(h!==Es&&h!==Yi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:e,height:t,depth:u};super(d,s,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new io(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},da=class extends Wi{constructor(e,t=qi,n=Er,s,r,o=Pn,a=Pn,l,c=Es){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,n,s,r,o,a,l,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},fa=class extends qn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},_t=class i extends nn{constructor(e=1,t=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],h=[],u=[],d=0,p=0;m("z","y","x",-1,-1,n,t,e,o,r,0),m("z","y","x",1,-1,n,t,-e,o,r,1),m("x","z","y",1,1,e,n,t,s,o,2),m("x","z","y",1,-1,e,n,-t,s,o,3),m("x","y","z",1,-1,e,t,n,s,r,4),m("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Nt(c,3)),this.setAttribute("normal",new Nt(h,3)),this.setAttribute("uv",new Nt(u,2));function m(S,g,f,v,M,_,T,A,y,b,L){let R=_/y,U=T/b,I=_/2,k=T/2,O=A/2,X=y+1,te=b+1,Z=0,ye=0,re=new F;for(let ve=0;ve<te;ve++){let fe=ve*U-k;for(let _e=0;_e<X;_e++){let Be=_e*R-I;re[S]=Be*v,re[g]=fe*M,re[f]=O,c.push(re.x,re.y,re.z),re[S]=0,re[g]=0,re[f]=A>0?1:-1,h.push(re.x,re.y,re.z),u.push(_e/y),u.push(1-ve/b),Z+=1}}for(let ve=0;ve<b;ve++)for(let fe=0;fe<y;fe++){let _e=d+fe+X*ve,Be=d+fe+X*(ve+1),de=d+(fe+1)+X*(ve+1),Ae=d+(fe+1)+X*ve;l.push(_e,Be,Ae),l.push(Be,de,Ae),ye+=6}a.addGroup(p,ye,L),p+=ye,d+=Z}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},pa=class i extends nn{constructor(e=1,t=1,n=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:n,radialSegments:s,heightSegments:r},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));let o=[],a=[],l=[],c=[],h=t/2,u=Math.PI/2*e,d=t,p=2*u+d,m=n*2+r,S=s+1,g=new F,f=new F;for(let v=0;v<=m;v++){let M=0,_=0,T=0,A=0;if(v<=n){let L=v/n,R=L*Math.PI/2;_=-h-e*Math.cos(R),T=e*Math.sin(R),A=-e*Math.cos(R),M=L*u}else if(v<=n+r){let L=(v-n)/r;_=-h+L*t,T=e,A=0,M=u+L*d}else{let L=(v-n-r)/n,R=L*Math.PI/2;_=h+e*Math.sin(R),T=e*Math.cos(R),A=e*Math.sin(R),M=u+d+L*u}let y=Math.max(0,Math.min(1,M/p)),b=0;v===0?b=.5/s:v===m&&(b=-.5/s);for(let L=0;L<=s;L++){let R=L/s,U=R*Math.PI*2,I=Math.sin(U),k=Math.cos(U);f.x=-T*k,f.y=_,f.z=T*I,a.push(f.x,f.y,f.z),g.set(-T*k,A,T*I),g.normalize(),l.push(g.x,g.y,g.z),c.push(R+b,y)}if(v>0){let L=(v-1)*S;for(let R=0;R<s;R++){let U=L+R,I=L+R+1,k=v*S+R,O=v*S+R+1;o.push(U,I,k),o.push(I,O,k)}}}this.setIndex(o),this.setAttribute("position",new Nt(a,3)),this.setAttribute("normal",new Nt(l,3)),this.setAttribute("uv",new Nt(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},is=class i extends nn{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);let r=[],o=[],a=[],l=[],c=new F,h=new Re;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let u=0,d=3;u<=t;u++,d+=3){let p=n+u/t*s;c.x=e*Math.cos(p),c.y=e*Math.sin(p),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[d]/e+1)/2,h.y=(o[d+1]/e+1)/2,l.push(h.x,h.y)}for(let u=1;u<=t;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new Nt(o,3)),this.setAttribute("normal",new Nt(a,3)),this.setAttribute("uv",new Nt(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Ot=class i extends nn{constructor(e=1,t=1,n=1,s=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],d=[],p=[],m=0,S=[],g=n/2,f=0;v(),o===!1&&(e>0&&M(!0),t>0&&M(!1)),this.setIndex(h),this.setAttribute("position",new Nt(u,3)),this.setAttribute("normal",new Nt(d,3)),this.setAttribute("uv",new Nt(p,2));function v(){let _=new F,T=new F,A=0,y=(t-e)/n;for(let b=0;b<=r;b++){let L=[],R=b/r,U=R*(t-e)+e;for(let I=0;I<=s;I++){let k=I/s,O=k*l+a,X=Math.sin(O),te=Math.cos(O);T.x=U*X,T.y=-R*n+g,T.z=U*te,u.push(T.x,T.y,T.z),_.set(X,y,te).normalize(),d.push(_.x,_.y,_.z),p.push(k,1-R),L.push(m++)}S.push(L)}for(let b=0;b<s;b++)for(let L=0;L<r;L++){let R=S[L][b],U=S[L+1][b],I=S[L+1][b+1],k=S[L][b+1];(e>0||L!==0)&&(h.push(R,U,k),A+=3),(t>0||L!==r-1)&&(h.push(U,I,k),A+=3)}c.addGroup(f,A,0),f+=A}function M(_){let T=m,A=new Re,y=new F,b=0,L=_===!0?e:t,R=_===!0?1:-1;for(let I=1;I<=s;I++)u.push(0,g*R,0),d.push(0,R,0),p.push(.5,.5),m++;let U=m;for(let I=0;I<=s;I++){let O=I/s*l+a,X=Math.cos(O),te=Math.sin(O);y.x=L*te,y.y=g*R,y.z=L*X,u.push(y.x,y.y,y.z),d.push(0,R,0),A.x=X*.5+.5,A.y=te*.5*R+.5,p.push(A.x,A.y),m++}for(let I=0;I<s;I++){let k=T+I,O=U+I;_===!0?h.push(O,O+1,k):h.push(O+1,O,k),b+=3}c.addGroup(f,b,_===!0?1:2),f+=b}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},As=class i extends Ot{constructor(e=1,t=1,n=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,n,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new i(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},ic=class i extends nn{constructor(e=[],t=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:s};let r=[],o=[];a(s),c(n),h(),this.setAttribute("position",new Nt(r,3)),this.setAttribute("normal",new Nt(r.slice(),3)),this.setAttribute("uv",new Nt(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(v){let M=new F,_=new F,T=new F;for(let A=0;A<t.length;A+=3)p(t[A+0],M),p(t[A+1],_),p(t[A+2],T),l(M,_,T,v)}function l(v,M,_,T){let A=T+1,y=[];for(let b=0;b<=A;b++){y[b]=[];let L=v.clone().lerp(_,b/A),R=M.clone().lerp(_,b/A),U=A-b;for(let I=0;I<=U;I++)I===0&&b===A?y[b][I]=L:y[b][I]=L.clone().lerp(R,I/U)}for(let b=0;b<A;b++)for(let L=0;L<2*(A-b)-1;L++){let R=Math.floor(L/2);L%2===0?(d(y[b][R+1]),d(y[b+1][R]),d(y[b][R])):(d(y[b][R+1]),d(y[b+1][R+1]),d(y[b+1][R]))}}function c(v){let M=new F;for(let _=0;_<r.length;_+=3)M.x=r[_+0],M.y=r[_+1],M.z=r[_+2],M.normalize().multiplyScalar(v),r[_+0]=M.x,r[_+1]=M.y,r[_+2]=M.z}function h(){let v=new F;for(let M=0;M<r.length;M+=3){v.x=r[M+0],v.y=r[M+1],v.z=r[M+2];let _=g(v)/2/Math.PI+.5,T=f(v)/Math.PI+.5;o.push(_,1-T)}m(),u()}function u(){for(let v=0;v<o.length;v+=6){let M=o[v+0],_=o[v+2],T=o[v+4],A=Math.max(M,_,T),y=Math.min(M,_,T);A>.9&&y<.1&&(M<.2&&(o[v+0]+=1),_<.2&&(o[v+2]+=1),T<.2&&(o[v+4]+=1))}}function d(v){r.push(v.x,v.y,v.z)}function p(v,M){let _=v*3;M.x=e[_+0],M.y=e[_+1],M.z=e[_+2]}function m(){let v=new F,M=new F,_=new F,T=new F,A=new Re,y=new Re,b=new Re;for(let L=0,R=0;L<r.length;L+=9,R+=6){v.set(r[L+0],r[L+1],r[L+2]),M.set(r[L+3],r[L+4],r[L+5]),_.set(r[L+6],r[L+7],r[L+8]),A.set(o[R+0],o[R+1]),y.set(o[R+2],o[R+3]),b.set(o[R+4],o[R+5]),T.copy(v).add(M).add(_).divideScalar(3);let U=g(T);S(A,R+0,v,U),S(y,R+2,M,U),S(b,R+4,_,U)}}function S(v,M,_,T){T<0&&v.x===1&&(o[M]=v.x-1),_.x===0&&_.z===0&&(o[M]=T/2/Math.PI+.5)}function g(v){return Math.atan2(v.z,-v.x)}function f(v){return Math.atan2(-v.y,Math.sqrt(v.x*v.x+v.z*v.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.vertices,e.indices,e.radius,e.detail)}},Si=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){vt("Curve: .getPoint() not implemented.")}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,s=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)n=this.getPoint(o/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),s=0,r=n.length,o;t?o=t:o=e*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),c=n[s]-o,c<0)a=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===o)return s/(r-1);let h=n[s],d=n[s+1]-h,p=(o-h)/d;return(s+p)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),l=t||(o.isVector2?new Re:new F);return l.copy(a).sub(o).normalize(),l}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new F,s=[],r=[],o=[],a=new F,l=new lt;for(let p=0;p<=e;p++){let m=p/e;s[p]=this.getTangentAt(m,new F)}r[0]=new F,o[0]=new F;let c=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),d=Math.abs(s[0].z);h<=c&&(c=h,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let p=1;p<=e;p++){if(r[p]=r[p-1].clone(),o[p]=o[p-1].clone(),a.crossVectors(s[p-1],s[p]),a.length()>Number.EPSILON){a.normalize();let m=Math.acos(kt(s[p-1].dot(s[p]),-1,1));r[p].applyMatrix4(l.makeRotationAxis(a,m))}o[p].crossVectors(s[p],r[p])}if(t===!0){let p=Math.acos(kt(r[0].dot(r[e]),-1,1));p/=e,s[0].dot(a.crossVectors(r[0],r[e]))>0&&(p=-p);for(let m=1;m<=e;m++)r[m].applyMatrix4(l.makeRotationAxis(s[m],p*m)),o[m].crossVectors(s[m],r[m])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},lo=class extends Si{constructor(e=0,t=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(e,t=new Re){let n=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+e*r,l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),d=l-this.aX,p=c-this.aY;l=d*h-p*u+this.aX,c=d*u+p*h+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},sc=class extends lo{constructor(e,t,n,s,r,o){super(e,t,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};ep=new F,tp=new F,du=new td,fu=new td,pu=new td,js=class extends Si{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new F){let n=t,s=this.points,r=s.length,o=(r-(this.closed?0:1))*e,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=s[(a-1)%r]:(tp.subVectors(s[0],s[1]).add(s[0]),c=tp);let u=s[a%r],d=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(ep.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=ep),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,m=Math.pow(c.distanceToSquared(u),p),S=Math.pow(u.distanceToSquared(d),p),g=Math.pow(d.distanceToSquared(h),p);S<1e-4&&(S=1),m<1e-4&&(m=S),g<1e-4&&(g=S),du.initNonuniformCatmullRom(c.x,u.x,d.x,h.x,m,S,g),fu.initNonuniformCatmullRom(c.y,u.y,d.y,h.y,m,S,g),pu.initNonuniformCatmullRom(c.z,u.z,d.z,h.z,m,S,g)}else this.curveType==="catmullrom"&&(du.initCatmullRom(c.x,u.x,d.x,h.x,this.tension),fu.initCatmullRom(c.y,u.y,d.y,h.y,this.tension),pu.initCatmullRom(c.z,u.z,d.z,h.z,this.tension));return n.set(du.calc(l),fu.calc(l),pu.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new F().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};ma=class extends Si{constructor(e=new Re,t=new Re,n=new Re,s=new Re){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new Re){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ea(e,s.x,r.x,o.x,a.x),ea(e,s.y,r.y,o.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},rc=class extends Si{constructor(e=new F,t=new F,n=new F,s=new F){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new F){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ea(e,s.x,r.x,o.x,a.x),ea(e,s.y,r.y,o.y,a.y),ea(e,s.z,r.z,o.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},ga=class extends Si{constructor(e=new Re,t=new Re){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Re){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Re){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},oc=class extends Si{constructor(e=new F,t=new F){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new F){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new F){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},xa=class extends Si{constructor(e=new Re,t=new Re,n=new Re){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Re){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(Qo(e,s.x,r.x,o.x),Qo(e,s.y,r.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},va=class extends Si{constructor(e=new F,t=new F,n=new F){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new F){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(Qo(e,s.x,r.x,o.x),Qo(e,s.y,r.y,o.y),Qo(e,s.z,r.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ya=class extends Si{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Re){let n=t,s=this.points,r=(s.length-1)*e,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],c=s[o],h=s[o>s.length-2?s.length-1:o+1],u=s[o>s.length-3?s.length-1:o+2];return n.set(np(a,l.x,c.x,h.x,u.x),np(a,l.y,c.y,h.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new Re().fromArray(s))}return this}},ac=Object.freeze({__proto__:null,ArcCurve:sc,CatmullRomCurve3:js,CubicBezierCurve:ma,CubicBezierCurve3:rc,EllipseCurve:lo,LineCurve:ga,LineCurve3:oc,QuadraticBezierCurve:xa,QuadraticBezierCurve3:va,SplineCurve:ya}),lc=class extends Si{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new ac[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let o=s[r]-n,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let s=0,r=this.curves;s<r.length;s++){let o=r[s],a=o.isEllipseCurve?e*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?e*o.points.length:e,l=o.getPoints(a);for(let c=0;c<l.length;c++){let h=l[c];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(new ac[s.type]().fromJSON(s))}return this.cacheLengths=null,this}},_a=class extends lc{constructor(e){super(),this.type="Path",this.currentPoint=new Re,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new ga(this.currentPoint.clone(),new Re(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){let r=new xa(this.currentPoint.clone(),new Re(e,t),new Re(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,r,o){let a=new ma(this.currentPoint.clone(),new Re(e,t),new Re(n,s),new Re(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),n=new ya(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,r,o){let a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+a,t+l,n,s,r,o),this}absarc(e,t,n,s,r,o){return this.absellipse(e,t,n,n,s,r,o),this}ellipse(e,t,n,s,r,o,a,l){let c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+c,t+h,n,s,r,o,a,l),this}absellipse(e,t,n,s,r,o,a,l){let c=new lo(e,t,n,s,r,o,a,l);if(this.curves.length>0){let u=c.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(c);let h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Xi=class extends _a{constructor(e){super(e),this.uuid=Ki(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(new _a().fromJSON(s))}return this}};Tu=class{static triangulate(e,t,n=2){return Mg(e,t,n)}},ji=class i{static area(e){let t=e.length,n=0;for(let s=t-1,r=0;r<t;s=r++)n+=e[s].x*e[r].y-e[r].x*e[s].y;return n*.5}static isClockWise(e){return i.area(e)<0}static triangulateShape(e,t){let n=[],s=[],r=[];sp(e),rp(n,e);let o=e.length;t.forEach(sp);for(let l=0;l<t.length;l++)s.push(o),o+=t[l].length,rp(n,t[l]);let a=Tu.triangulate(n,s);for(let l=0;l<a.length;l+=3)r.push(a.slice(l,l+3));return r}};xr=class i extends nn{constructor(e=new Xi([new Re(.5,.5),new Re(-.5,.5),new Re(-.5,-.5),new Re(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,s=[],r=[];for(let a=0,l=e.length;a<l;a++){let c=e[a];o(c)}this.setAttribute("position",new Nt(s,3)),this.setAttribute("uv",new Nt(r,2)),this.computeVertexNormals();function o(a){let l=[],c=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,u=t.depth!==void 0?t.depth:1,d=t.bevelEnabled!==void 0?t.bevelEnabled:!0,p=t.bevelThickness!==void 0?t.bevelThickness:.2,m=t.bevelSize!==void 0?t.bevelSize:p-.1,S=t.bevelOffset!==void 0?t.bevelOffset:0,g=t.bevelSegments!==void 0?t.bevelSegments:3,f=t.extrudePath,v=t.UVGenerator!==void 0?t.UVGenerator:Bg,M,_=!1,T,A,y,b;if(f){M=f.getSpacedPoints(h),_=!0,d=!1;let Y=f.isCatmullRomCurve3?f.closed:!1;T=f.computeFrenetFrames(h,Y),A=new F,y=new F,b=new F}d||(g=0,p=0,m=0,S=0);let L=a.extractPoints(c),R=L.shape,U=L.holes;if(!ji.isClockWise(R)){R=R.reverse();for(let Y=0,$=U.length;Y<$;Y++){let x=U[Y];ji.isClockWise(x)&&(U[Y]=x.reverse())}}function k(Y){let x=10000000000000001e-36,Me=Y[0];for(let Te=1;Te<=Y.length;Te++){let Ze=Te%Y.length,He=Y[Ze],Ke=He.x-Me.x,pt=He.y-Me.y,je=Ke*Ke+pt*pt,W=Math.max(Math.abs(He.x),Math.abs(He.y),Math.abs(Me.x),Math.abs(Me.y)),St=x*W*W;if(je<=St){Y.splice(Ze,1),Te--;continue}Me=He}}k(R),U.forEach(k);let O=U.length,X=R;for(let Y=0;Y<O;Y++){let $=U[Y];R=R.concat($)}function te(Y,$,x){return $||Tt("ExtrudeGeometry: vec does not exist"),Y.clone().addScaledVector($,x)}let Z=R.length;function ye(Y,$,x){let Me,Te,Ze,He=Y.x-$.x,Ke=Y.y-$.y,pt=x.x-Y.x,je=x.y-Y.y,W=He*He+Ke*Ke,St=He*je-Ke*pt;if(Math.abs(St)>Number.EPSILON){let tt=Math.sqrt(W),ut=Math.sqrt(pt*pt+je*je),Pe=$.x-Ke/tt,wt=$.y+He/tt,Xe=x.x-je/ut,ot=x.y+pt/ut,B=((Xe-Pe)*je-(ot-wt)*pt)/(He*je-Ke*pt);Me=Pe+He*B-Y.x,Te=wt+Ke*B-Y.y;let w=Me*Me+Te*Te;if(w<=2)return new Re(Me,Te);Ze=Math.sqrt(w/2)}else{let tt=!1;He>Number.EPSILON?pt>Number.EPSILON&&(tt=!0):He<-Number.EPSILON?pt<-Number.EPSILON&&(tt=!0):Math.sign(Ke)===Math.sign(je)&&(tt=!0),tt?(Me=-Ke,Te=He,Ze=Math.sqrt(W)):(Me=He,Te=Ke,Ze=Math.sqrt(W/2))}return new Re(Me/Ze,Te/Ze)}let re=[];for(let Y=0,$=X.length,x=$-1,Me=Y+1;Y<$;Y++,x++,Me++)x===$&&(x=0),Me===$&&(Me=0),re[Y]=ye(X[Y],X[x],X[Me]);let ve=[],fe,_e=re.concat();for(let Y=0,$=O;Y<$;Y++){let x=U[Y];fe=[];for(let Me=0,Te=x.length,Ze=Te-1,He=Me+1;Me<Te;Me++,Ze++,He++)Ze===Te&&(Ze=0),He===Te&&(He=0),fe[Me]=ye(x[Me],x[Ze],x[He]);ve.push(fe),_e=_e.concat(fe)}let Be;if(g===0)Be=ji.triangulateShape(X,U);else{let Y=[],$=[];for(let x=0;x<g;x++){let Me=x/g,Te=p*Math.cos(Me*Math.PI/2),Ze=m*Math.sin(Me*Math.PI/2)+S;for(let He=0,Ke=X.length;He<Ke;He++){let pt=te(X[He],re[He],Ze);Ue(pt.x,pt.y,-Te),Me===0&&Y.push(pt)}for(let He=0,Ke=O;He<Ke;He++){let pt=U[He];fe=ve[He];let je=[];for(let W=0,St=pt.length;W<St;W++){let tt=te(pt[W],fe[W],Ze);Ue(tt.x,tt.y,-Te),Me===0&&je.push(tt)}Me===0&&$.push(je)}}Be=ji.triangulateShape(Y,$)}let de=Be.length,Ae=m+S;for(let Y=0;Y<Z;Y++){let $=d?te(R[Y],_e[Y],Ae):R[Y];_?(y.copy(T.normals[0]).multiplyScalar($.x),A.copy(T.binormals[0]).multiplyScalar($.y),b.copy(M[0]).add(y).add(A),Ue(b.x,b.y,b.z)):Ue($.x,$.y,0)}for(let Y=1;Y<=h;Y++)for(let $=0;$<Z;$++){let x=d?te(R[$],_e[$],Ae):R[$];_?(y.copy(T.normals[Y]).multiplyScalar(x.x),A.copy(T.binormals[Y]).multiplyScalar(x.y),b.copy(M[Y]).add(y).add(A),Ue(b.x,b.y,b.z)):Ue(x.x,x.y,u/h*Y)}for(let Y=g-1;Y>=0;Y--){let $=Y/g,x=p*Math.cos($*Math.PI/2),Me=m*Math.sin($*Math.PI/2)+S;for(let Te=0,Ze=X.length;Te<Ze;Te++){let He=te(X[Te],re[Te],Me);Ue(He.x,He.y,u+x)}for(let Te=0,Ze=U.length;Te<Ze;Te++){let He=U[Te];fe=ve[Te];for(let Ke=0,pt=He.length;Ke<pt;Ke++){let je=te(He[Ke],fe[Ke],Me);_?Ue(je.x,je.y+M[h-1].y,M[h-1].x+x):Ue(je.x,je.y,u+x)}}}Le(),Ge();function Le(){let Y=s.length/3;if(d){let $=0,x=Z*$;for(let Me=0;Me<de;Me++){let Te=Be[Me];at(Te[2]+x,Te[1]+x,Te[0]+x)}$=h+g*2,x=Z*$;for(let Me=0;Me<de;Me++){let Te=Be[Me];at(Te[0]+x,Te[1]+x,Te[2]+x)}}else{for(let $=0;$<de;$++){let x=Be[$];at(x[2],x[1],x[0])}for(let $=0;$<de;$++){let x=Be[$];at(x[0]+Z*h,x[1]+Z*h,x[2]+Z*h)}}n.addGroup(Y,s.length/3-Y,0)}function Ge(){let Y=s.length/3,$=0;Ce(X,$),$+=X.length;for(let x=0,Me=U.length;x<Me;x++){let Te=U[x];Ce(Te,$),$+=Te.length}n.addGroup(Y,s.length/3-Y,1)}function Ce(Y,$){let x=Y.length;for(;--x>=0;){let Me=x,Te=x-1;Te<0&&(Te=Y.length-1);for(let Ze=0,He=h+g*2;Ze<He;Ze++){let Ke=Z*Ze,pt=Z*(Ze+1),je=$+Me+Ke,W=$+Te+Ke,St=$+Te+pt,tt=$+Me+pt;We(je,W,St,tt)}}}function Ue(Y,$,x){l.push(Y),l.push($),l.push(x)}function at(Y,$,x){rt(Y),rt($),rt(x);let Me=s.length/3,Te=v.generateTopUV(n,s,Me-3,Me-2,Me-1);he(Te[0]),he(Te[1]),he(Te[2])}function We(Y,$,x,Me){rt(Y),rt($),rt(Me),rt($),rt(x),rt(Me);let Te=s.length/3,Ze=v.generateSideWallUV(n,s,Te-6,Te-3,Te-2,Te-1);he(Ze[0]),he(Ze[1]),he(Ze[3]),he(Ze[1]),he(Ze[2]),he(Ze[3])}function rt(Y){s.push(l[Y*3+0]),s.push(l[Y*3+1]),s.push(l[Y*3+2])}function he(Y){r.push(Y.x),r.push(Y.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return zg(t,n,e)}static fromJSON(e,t){let n=[];for(let r=0,o=e.shapes.length;r<o;r++){let a=t[e.shapes[r]];n.push(a)}let s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new ac[s.type]().fromJSON(s)),new i(n,e.options)}},Bg={generateTopUV:function(i,e,t,n,s){let r=e[t*3],o=e[t*3+1],a=e[n*3],l=e[n*3+1],c=e[s*3],h=e[s*3+1];return[new Re(r,o),new Re(a,l),new Re(c,h)]},generateSideWallUV:function(i,e,t,n,s,r){let o=e[t*3],a=e[t*3+1],l=e[t*3+2],c=e[n*3],h=e[n*3+1],u=e[n*3+2],d=e[s*3],p=e[s*3+1],m=e[s*3+2],S=e[r*3],g=e[r*3+1],f=e[r*3+2];return Math.abs(a-h)<Math.abs(o-c)?[new Re(o,1-l),new Re(c,1-u),new Re(d,1-m),new Re(S,1-f)]:[new Re(a,1-l),new Re(h,1-u),new Re(p,1-m),new Re(g,1-f)]}};vr=class i extends ic{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new i(e.radius,e.detail)}},$t=class i extends nn{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,o=t/2,a=Math.floor(n),l=Math.floor(s),c=a+1,h=l+1,u=e/a,d=t/l,p=[],m=[],S=[],g=[];for(let f=0;f<h;f++){let v=f*d-o;for(let M=0;M<c;M++){let _=M*u-r;m.push(_,-v,0),S.push(0,0,1),g.push(M/a),g.push(1-f/l)}}for(let f=0;f<l;f++)for(let v=0;v<a;v++){let M=v+c*f,_=v+c*(f+1),T=v+1+c*(f+1),A=v+1+c*f;p.push(M,_,A),p.push(_,T,A)}this.setIndex(p),this.setAttribute("position",new Nt(m,3)),this.setAttribute("normal",new Nt(S,3)),this.setAttribute("uv",new Nt(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}},ho=class i extends nn{constructor(e=new Xi([new Re(0,.5),new Re(-.5,-.5),new Re(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};let n=[],s=[],r=[],o=[],a=0,l=0;if(Array.isArray(e)===!1)c(e);else for(let h=0;h<e.length;h++)c(e[h]),this.addGroup(a,l,h),a+=l,l=0;this.setIndex(n),this.setAttribute("position",new Nt(s,3)),this.setAttribute("normal",new Nt(r,3)),this.setAttribute("uv",new Nt(o,2));function c(h){let u=s.length/3,d=h.extractPoints(t),p=d.shape,m=d.holes;ji.isClockWise(p)===!1&&(p=p.reverse());for(let g=0,f=m.length;g<f;g++){let v=m[g];ji.isClockWise(v)===!0&&(m[g]=v.reverse())}let S=ji.triangulateShape(p,m);for(let g=0,f=m.length;g<f;g++){let v=m[g];p=p.concat(v)}for(let g=0,f=p.length;g<f;g++){let v=p[g];s.push(v.x,v.y,0),r.push(0,0,1),o.push(v.x,v.y)}for(let g=0,f=S.length;g<f;g++){let v=S[g],M=v[0]+u,_=v[1]+u,T=v[2]+u;n.push(M,_,T),l+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes;return Hg(t,e)}static fromJSON(e,t){let n=[];for(let s=0,r=e.shapes.length;s<r;s++){let o=t[e.shapes[s]];n.push(o)}return new i(n,e.curveSegments)}};_n=class i extends nn{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let l=Math.min(o+a,Math.PI),c=0,h=[],u=new F,d=new F,p=[],m=[],S=[],g=[];for(let f=0;f<=n;f++){let v=[],M=f/n,_=o+M*a,T=e*Math.cos(_),A=Math.sqrt(e*e-T*T),y=0;f===0&&o===0?y=.5/t:f===n&&l===Math.PI&&(y=-.5/t);for(let b=0;b<=t;b++){let L=b/t,R=s+L*r;u.x=-A*Math.cos(R),u.y=T,u.z=A*Math.sin(R),m.push(u.x,u.y,u.z),d.copy(u).normalize(),S.push(d.x,d.y,d.z),g.push(L+y,1-M),v.push(c++)}h.push(v)}for(let f=0;f<n;f++)for(let v=0;v<t;v++){let M=h[f][v+1],_=h[f][v],T=h[f+1][v],A=h[f+1][v+1];(f!==0||o>0)&&p.push(M,_,A),(f!==n-1||l<Math.PI)&&p.push(_,T,A)}this.setIndex(p),this.setAttribute("position",new Nt(m,3)),this.setAttribute("normal",new Nt(S,3)),this.setAttribute("uv",new Nt(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}},Rs=class i extends nn{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,o=0,a=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:o,thetaLength:a},n=Math.floor(n),s=Math.floor(s);let l=[],c=[],h=[],u=[],d=new F,p=new F,m=new F;for(let S=0;S<=n;S++){let g=o+S/n*a;for(let f=0;f<=s;f++){let v=f/s*r;p.x=(e+t*Math.cos(g))*Math.cos(v),p.y=(e+t*Math.cos(g))*Math.sin(v),p.z=t*Math.sin(g),c.push(p.x,p.y,p.z),d.x=e*Math.cos(v),d.y=e*Math.sin(v),m.subVectors(p,d).normalize(),h.push(m.x,m.y,m.z),u.push(f/s),u.push(S/n)}}for(let S=1;S<=n;S++)for(let g=1;g<=s;g++){let f=(s+1)*S+g-1,v=(s+1)*(S-1)+g-1,M=(s+1)*(S-1)+g,_=(s+1)*S+g;l.push(f,v,_),l.push(v,M,_)}this.setIndex(l),this.setAttribute("position",new Nt(c,3)),this.setAttribute("normal",new Nt(h,3)),this.setAttribute("uv",new Nt(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}},yr=class i extends nn{constructor(e=new va(new F(-1,-1,0),new F(-1,1,0),new F(1,1,0)),t=64,n=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:s,closed:r};let o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new F,l=new F,c=new Re,h=new F,u=[],d=[],p=[],m=[];S(),this.setIndex(m),this.setAttribute("position",new Nt(u,3)),this.setAttribute("normal",new Nt(d,3)),this.setAttribute("uv",new Nt(p,2));function S(){for(let M=0;M<t;M++)g(M);g(r===!1?t:0),v(),f()}function g(M){h=e.getPointAt(M/t,h);let _=o.normals[M],T=o.binormals[M];for(let A=0;A<=s;A++){let y=A/s*Math.PI*2,b=Math.sin(y),L=-Math.cos(y);l.x=L*_.x+b*T.x,l.y=L*_.y+b*T.y,l.z=L*_.z+b*T.z,l.normalize(),d.push(l.x,l.y,l.z),a.x=h.x+n*l.x,a.y=h.y+n*l.y,a.z=h.z+n*l.z,u.push(a.x,a.y,a.z)}}function f(){for(let M=1;M<=t;M++)for(let _=1;_<=s;_++){let T=(s+1)*(M-1)+(_-1),A=(s+1)*M+(_-1),y=(s+1)*M+_,b=(s+1)*(M-1)+_;m.push(T,A,b),m.push(A,y,b)}}function v(){for(let M=0;M<=t;M++)for(let _=0;_<=s;_++)c.x=M/t,c.y=_/s,p.push(c.x,c.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new i(new ac[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}};ni={clone:wr,merge:oi},Gg=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Vg=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,un=class extends ti{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Gg,this.fragmentShader=Vg,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=wr(e.uniforms),this.uniformsGroups=kg(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new $e().setHex(s.value);break;case"v2":this.uniforms[n].value=new Re().fromArray(s.value);break;case"v3":this.uniforms[n].value=new F().fromArray(s.value);break;case"v4":this.uniforms[n].value=new ln().fromArray(s.value);break;case"m3":this.uniforms[n].value=new It().fromArray(s.value);break;case"m4":this.uniforms[n].value=new lt().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},uo=class extends un{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},gn=class extends ti{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new $e(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new $e(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=So,this.normalScale=new Re(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new fi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},en=class extends gn{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Re(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return kt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new $e(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new $e(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new $e(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return hr('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){hr('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},Ea=class extends ti{constructor(e){super(),this.isMeshNormalMaterial=!0,this.type="MeshNormalMaterial",this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=So,this.normalScale=new Re(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.flatShading=!1,this.setValues(e)}copy(e){return super.copy(e),this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.flatShading=e.flatShading,this}},Ta=class extends ti{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new $e(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new $e(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=So,this.normalScale=new Re(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new fi,this.combine=Mc,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},cc=class extends ti{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Bp,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},hc=class extends ti{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};ss=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<s)){for(let a=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=t[++n],e<s)break e}o=t.length;break t}if(!(e>=r)){let a=t[1];e<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){let a=n+o>>>1;e<t[a]?o=a:n=a+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},uc=class extends ss{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:yu,endingEnd:yu}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,o=e+1,a=s[r],l=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case _u:r=e,a=2*t-n;break;case Mu:r=s.length-2,a=t+s[r]-s[r+1];break;default:r=e,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case _u:o=e,l=2*n-t;break;case Mu:o=1,l=n+s[1]-s[0];break;default:o=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-a),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,p=this._weightNext,m=(n-t)/(s-t),S=m*m,g=S*m,f=-d*g+2*d*S-d*m,v=(1+d)*g+(-1.5-2*d)*S+(-.5+d)*m+1,M=(-1-p)*g+(1.5+p)*S+.5*m,_=p*g-p*S;for(let T=0;T!==a;++T)r[T]=f*o[h+T]+v*o[c+T]+M*o[l+T]+_*o[u+T];return r}},dc=class extends ss{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=(n-t)/(s-t),u=1-h;for(let d=0;d!==a;++d)r[d]=o[c+d]*u+o[l+d]*h;return r}},fc=class extends ss{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},pc=class extends ss{interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this.inTangents,u=this.outTangents;if(!h||!u){let m=(n-t)/(s-t),S=1-m;for(let g=0;g!==a;++g)r[g]=o[c+g]*S+o[l+g]*m;return r}let d=a*2,p=e-1;for(let m=0;m!==a;++m){let S=o[c+m],g=o[l+m],f=p*d+m*2,v=u[f],M=u[f+1],_=e*d+m*2,T=h[_],A=h[_+1],y=Yg(n,t,v,T,s);r[m]=nm(y,S,M,A,g)}return r}};mi=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=Ks(t,this.TimeBufferType),this.values=Ks(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:Ks(e.times,Array),values:Ks(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),Zo(e.settings)&&(n.settings={inTangents:Ks(e.settings.inTangents,Array),outTangents:Ks(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new fc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new dc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new uc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new pc(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ur:t=this.InterpolantFactoryMethodDiscrete;break;case dr:t=this.InterpolantFactoryMethodLinear;break;case Gl:t=this.InterpolantFactoryMethodSmooth;break;case vu:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return vt("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ur;case this.InterpolantFactoryMethodLinear:return dr;case this.InterpolantFactoryMethodSmooth:return Gl;case this.InterpolantFactoryMethodBezier:return vu}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;Zo(this.settings)&&(lp(this.settings.inTangents,e),lp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;Zo(this.settings)&&(cp(this.settings.inTangents,e),cp(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Tt("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(Tt("KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){Tt("KeyframeTrack: Time is not a valid number.",this,a,l),e=!1;break}if(o!==null&&o>l){Tt("KeyframeTrack: Out of order keys.",this,a,l,o),e=!1;break}o=l}if(s!==void 0&&I0(s))for(let a=0,l=s.length;a!==l;++a){let c=s[a];if(isNaN(c)){Tt("KeyframeTrack: Value is not a valid number.",this,a,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Gl,r=e.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=e[a],h=e[a+1];if(c!==h&&(a!==1||c!==e[0]))if(s)l=!0;else{let u=a*n,d=u-n,p=u+n;for(let m=0;m!==n;++m){let S=t[u+m];if(S!==t[d+m]||S!==t[p+m]){l=!0;break}}}if(l){if(a!==o){e[o]=e[a];let u=a*n,d=o*n;for(let p=0;p!==n;++p)t[d+p]=t[u+p]}++o}}if(r>0){e[o]=e[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)t[l+c]=t[a+c];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,Zo(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};mi.prototype.ValueTypeName="";mi.prototype.TimeBufferType=Float32Array;mi.prototype.ValueBufferType=Float32Array;mi.prototype.DefaultInterpolation=dr;Cs=class extends mi{constructor(e,t,n){super(e,t,n)}};Cs.prototype.ValueTypeName="bool";Cs.prototype.ValueBufferType=Array;Cs.prototype.DefaultInterpolation=ur;Cs.prototype.InterpolantFactoryMethodLinear=void 0;Cs.prototype.InterpolantFactoryMethodSmooth=void 0;wa=class extends mi{constructor(e,t,n,s){super(e,t,n,s)}};wa.prototype.ValueTypeName="color";Ps=class extends mi{constructor(e,t,n,s){super(e,t,n,s)}};Ps.prototype.ValueTypeName="number";mc=class extends ss{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-t)/(s-t),c=e*a;for(let h=c+a;c!==h;c+=4)yn.slerpFlat(r,0,o,c-a,o,c,l);return r}},Is=class extends mi{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new mc(this.times,this.values,this.getValueSize(),e)}};Is.prototype.ValueTypeName="quaternion";Is.prototype.InterpolantFactoryMethodSmooth=void 0;Ls=class extends mi{constructor(e,t,n){super(e,t,n)}};Ls.prototype.ValueTypeName="string";Ls.prototype.ValueBufferType=Array;Ls.prototype.DefaultInterpolation=ur;Ls.prototype.InterpolantFactoryMethodLinear=void 0;Ls.prototype.InterpolantFactoryMethodSmooth=void 0;Qs=class extends mi{constructor(e,t,n,s){super(e,t,n,s)}};Qs.prototype.ValueTypeName="vector";Aa=class{constructor(e="",t=-1,n=[],s=Op){this.name=e,this.tracks=n,this.duration=t,this.blendMode=s,this.uuid=Ki(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){let t=[],n=e.tracks,s=1/(e.fps||1);for(let o=0,a=n.length;o!==a;++o)t.push($g(n[o]).scale(s));let r=new this(e.name,e.duration,t,e.blendMode);return r.uuid=e.uuid,r.userData=JSON.parse(e.userData||"{}"),r}static toJSON(e){let t=[],n=e.tracks,s={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let r=0,o=n.length;r!==o;++r)t.push(mi.toJSON(n[r]));return s}static CreateFromMorphTargetSequence(e,t,n,s){let r=t.length,o=[];for(let a=0;a<r;a++){let l=[],c=[];l.push((a+r-1)%r,a,(a+1)%r),c.push(0,1,0);let h=Wg(l);l=ap(l,1,h),c=ap(c,1,h),!s&&l[0]===0&&(l.push(r),c.push(c[0])),o.push(new Ps(".morphTargetInfluences["+t[a].name+"]",l,c).scale(1/n))}return new this(e,-1,o)}static findByName(e,t){let n=e;if(!Array.isArray(e)){let s=e;n=s.geometry&&s.geometry.animations||s.animations}for(let s=0;s<n.length;s++)if(n[s].name===t)return n[s];return null}static CreateClipsFromMorphTargetSequences(e,t,n){let s={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,l=e.length;a<l;a++){let c=e[a],h=c.name.match(r);if(h&&h.length>1){let u=h[1],d=s[u];d||(s[u]=d=[]),d.push(c)}}let o=[];for(let a in s)o.push(this.CreateFromMorphTargetSequence(a,s[a],t,n));return o}resetDuration(){let e=this.tracks,t=0;for(let n=0,s=e.length;n!==s;++n){let r=this.tracks[n];t=Math.max(t,r.times[r.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e=e&&this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){let e=[];for(let n=0;n<this.tracks.length;n++)e.push(this.tracks[n].clone());let t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}};Qi={enabled:!1,files:{},add:function(i,e){this.enabled!==!1&&(hp(i)||(this.files[i]=e))},get:function(i){if(this.enabled!==!1&&!hp(i))return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}};gc=class{constructor(e,t,n){let s=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){let u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=c.length;u<d;u+=2){let p=c[u],m=c[u+1];if(p.global&&(p.lastIndex=0),p.test(h))return m}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},im=new gc,rs=class{constructor(e){this.manager=e!==void 0?e:im,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};rs.DEFAULT_MATERIAL_NAME="__DEFAULT";Ms={},wu=class extends Error{constructor(e,t){super(e),this.response=t}},fo=class extends rs{constructor(e){super(e),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=Qi.get(`file:${e}`);if(r!==void 0){this.manager.itemStart(e),setTimeout(()=>{t&&t(r),this.manager.itemEnd(e)},0);return}if(Ms[e]!==void 0){Ms[e].push({onLoad:t,onProgress:n,onError:s});return}Ms[e]=[],Ms[e].push({onLoad:t,onProgress:n,onError:s});let o=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),a=this.mimeType,l=this.responseType;fetch(o).then(c=>{if(c.status===200||c.status===0){if(c.status===0&&vt("FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||c.body===void 0||c.body.getReader===void 0)return c;let h=Ms[e],u=c.body.getReader(),d=c.headers.get("X-File-Size")||c.headers.get("Content-Length"),p=d?parseInt(d):0,m=p!==0,S=0,g=new ReadableStream({start(f){v();function v(){u.read().then(({done:M,value:_})=>{if(M)f.close();else{S+=_.byteLength;let T=new ProgressEvent("progress",{lengthComputable:m,loaded:S,total:p});for(let A=0,y=h.length;A<y;A++){let b=h[A];b.onProgress&&b.onProgress(T)}f.enqueue(_),v()}},M=>{f.error(M)})}}});return new Response(g)}else throw new wu(`fetch for "${c.url}" responded with ${c.status}: ${c.statusText}`,c)}).then(c=>{switch(l){case"arraybuffer":return c.arrayBuffer();case"blob":return c.blob();case"document":return c.text().then(h=>new DOMParser().parseFromString(h,a));case"json":return c.json();default:if(a==="")return c.text();{let u=/charset="?([^;"\s]*)"?/i.exec(a),d=u&&u[1]?u[1].toLowerCase():void 0,p=new TextDecoder(d);return c.arrayBuffer().then(m=>p.decode(m))}}}).then(c=>{Qi.add(`file:${e}`,c);let h=Ms[e];delete Ms[e];for(let u=0,d=h.length;u<d;u++){let p=h[u];p.onLoad&&p.onLoad(c)}}).catch(c=>{let h=Ms[e];if(h===void 0)throw this.manager.itemError(e),c;delete Ms[e];for(let u=0,d=h.length;u<d;u++){let p=h[u];p.onError&&p.onError(c)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},Kr=new WeakMap,xc=class extends rs{constructor(e){super(e)}load(e,t,n,s){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=Qi.get(`image:${e}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(e),setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);else{let u=Kr.get(o);u===void 0&&(u=[],Kr.set(o,u)),u.push({onLoad:t,onError:s})}return o}let a=to("img");function l(){h(),t&&t(this);let u=Kr.get(this)||[];for(let d=0;d<u.length;d++){let p=u[d];p.onLoad&&p.onLoad(this)}Kr.delete(this),r.manager.itemEnd(e)}function c(u){h(),s&&s(u),Qi.remove(`image:${e}`);let d=Kr.get(this)||[];for(let p=0;p<d.length;p++){let m=d[p];m.onError&&m.onError(u)}Kr.delete(this),r.manager.itemError(e),r.manager.itemEnd(e)}function h(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),Qi.add(`image:${e}`,a),r.manager.itemStart(e),a.fetchPriority=this.priority,a.src=e,a}},Ra=class extends rs{constructor(e){super(e)}load(e,t,n,s){let r=new qn,o=new xc(this.manager);return o.setPriority(this.priority),o.setCache(this.cache),o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(e,function(a){r.image=a,r.needsUpdate=!0,t!==void 0&&t(r)},n,s),r}},er=class extends cn{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new $e(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Ca=class extends er{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.groundColor=new $e(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},mu=new lt,up=new F,dp=new F,po=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Re(512,512),this.mapType=ri,this.map=null,this.mapPass=null,this.matrix=new lt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Js,this._frameExtents=new Re(1,1),this._viewportCount=1,this._viewports=[new ln(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;up.setFromMatrixPosition(e.matrixWorld),t.position.copy(up),dp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(dp),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){mu.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(mu,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,o=s?s.z/r.x:1,a=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===eo||e.reversedDepth?t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,1,0,0,0,0,1):t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,.5,.5,0,0,0,1),t.multiply(mu)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Hl=new F,kl=new yn,Ji=new F,Pa=class extends cn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new lt,this.projectionMatrix=new lt,this.projectionMatrixInverse=new lt,this.coordinateSystem=Ri,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Hl,kl,Ji),Ji.x===1&&Ji.y===1&&Ji.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Hl,kl,Ji.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Hl,kl,Ji),Ji.x===1&&Ji.y===1&&Ji.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Hl,kl,Ji.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Ys=new F,fp=new Re,pp=new Re,Wn=class extends Pa{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=fr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(Jo*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return fr*2*Math.atan(Math.tan(Jo*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Ys.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Ys.x,Ys.y).multiplyScalar(-e/Ys.z),Ys.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Ys.x,Ys.y).multiplyScalar(-e/Ys.z)}getViewSize(e,t){return this.getViewBounds(e,fp,pp),t.subVectors(pp,fp)}setViewOffset(e,t,n,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(Jo*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,t-=o.offsetY*n/c,s*=o.width/l,n*=o.height/c}let a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Au=class extends po{constructor(){super(new Wn(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=fr*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},Ds=class extends er{constructor(e,t,n=0,s=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.target=new cn,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new Au}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},Ru=class extends po{constructor(){super(new Wn(90,1,.5,500)),this.isPointLightShadow=!0}},Mn=class extends er{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new Ru}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},Ns=class extends Pa{constructor(e=-1,t=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,o=n+e,a=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Cu=class extends po{constructor(){super(new Ns(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},tr=class extends er{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.target=new cn,this.shadow=new Cu}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},Ia=class extends er{constructor(e,t,n=10,s=10){super(e,t),this.isRectAreaLight=!0,this.type="RectAreaLight",this.width=n,this.height=s}get power(){return this.intensity*this.width*this.height*Math.PI}set power(e){this.intensity=e/(this.width*this.height*Math.PI)}copy(e){return super.copy(e),this.width=e.width,this.height=e.height,this}toJSON(e){let t=super.toJSON(e);return t.object.width=this.width,t.object.height=this.height,t}},Us=class{static extractUrlBase(e){let t=e.lastIndexOf("/");return t===-1?"./":e.slice(0,t+1)}static resolveURL(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}},gu=new WeakMap,La=class extends rs{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&vt("ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&vt("ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=Qi.get(`image-bitmap:${e}`);if(o!==void 0){if(r.manager.itemStart(e),o.then){o.then(c=>{gu.has(o)===!0?(s&&s(gu.get(o)),r.manager.itemError(e),r.manager.itemEnd(e)):(t&&t(c),r.manager.itemEnd(e))});return}setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);return}let a={};a.credentials=this.withCredentials||this.crossOrigin!=="anonymous"?"include":"same-origin",a.headers=this.requestHeader,a.priority=this.priority,a.cache=this.cache,a.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let l=fetch(e,a).then(function(c){return c.blob()}).then(function(c){return createImageBitmap(c,Object.assign({},r.options,{colorSpaceConversion:"none"}))}).then(function(c){return Qi.add(`image-bitmap:${e}`,c),t&&t(c),r.manager.itemEnd(e),c}).catch(function(c){s&&s(c),gu.set(l,c),Qi.remove(`image-bitmap:${e}`),r.manager.itemError(e),r.manager.itemEnd(e)});Qi.add(`image-bitmap:${e}`,l),r.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},$r=-90,Zr=1,mo=class extends cn{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Wn($r,Zr,e,t);s.layers=this.layers,this.add(s);let r=new Wn($r,Zr,e,t);r.layers=this.layers,this.add(r);let o=new Wn($r,Zr,e,t);o.layers=this.layers,this.add(o);let a=new Wn($r,Zr,e,t);a.layers=this.layers,this.add(a);let l=new Wn($r,Zr,e,t);l.layers=this.layers,this.add(l);let c=new Wn($r,Zr,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,o,a,l]=t;for(let c of t)this.remove(c);if(e===Ri)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===eo)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,h]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),m=e.xr.enabled;e.xr.enabled=!1;let S=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let g=!1;e.isWebGLRenderer===!0?g=e.state.buffers.depth.getReversed():g=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,2,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,3,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=S,e.setRenderTarget(n,5,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,d,p),e.xr.enabled=m,n.texture.needsPMREMUpdate=!0}},vc=class extends Wn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},Da=class{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=Zg.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}};id="\\[\\]\\.:\\/",Jg=new RegExp("["+id+"]","g"),sd="[^"+id+"]",jg="[^"+id.replace("\\.","")+"]",Qg=/((?:WC+[\/:])*)/.source.replace("WC",sd),ex=/(WCOD+)?/.source.replace("WCOD",jg),tx=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",sd),nx=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",sd),ix=new RegExp("^"+Qg+ex+tx+nx+"$"),sx=["material","materials","bones","map"],Pu=class{constructor(e,t,n){let s=n||mn.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},mn=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(Jg,"")}static parseTrackName(e){let t=ix.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);sx.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===t||a.uuid===t)return a;let l=n(a.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){vt("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){Tt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Tt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Tt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Tt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Tt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){Tt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){Tt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let o=e[s];if(o===void 0){let c=t.nodeName;Tt("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){Tt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Tt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};mn.Composite=Pu;mn.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};mn.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};mn.prototype.GetterByBindingType=[mn.prototype._getValue_direct,mn.prototype._getValue_array,mn.prototype._getValue_arrayElement,mn.prototype._getValue_toArray];mn.prototype.SetterByBindingTypeAndVersioning=[[mn.prototype._setValue_direct,mn.prototype._setValue_direct_setNeedsUpdate,mn.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[mn.prototype._setValue_array,mn.prototype._setValue_array_setNeedsUpdate,mn.prototype._setValue_array_setMatrixWorldNeedsUpdate],[mn.prototype._setValue_arrayElement,mn.prototype._setValue_arrayElement_setNeedsUpdate,mn.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[mn.prototype._setValue_fromArray,mn.prototype._setValue_fromArray_setNeedsUpdate,mn.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];C1=new Float32Array(1),mp=new lt,_r=class{constructor(e,t,n=0,s=1/0){this.ray=new Zs(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new so,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Tt("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return mp.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(mp),this}intersectObject(e,t=!0,n=[]){return Iu(e,this,n,t),n.sort(gp),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)Iu(e[s],this,n,t);return n.sort(gp),n}};Lu=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:yc}}));typeof window<"u"&&(window.__THREE__?vt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=yc)});function Tm(){let i=null,e=!1,t=null,n=null;function s(r,o){n=i.requestAnimationFrame(s),t(r,o)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function ox(i){let e=new WeakMap;function t(a,l){let c=a.array,h=a.usage,u=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,h),a.onUploadCallback();let p;if(c instanceof Float32Array)p=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)p=i.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?p=i.HALF_FLOAT:p=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)p=i.SHORT;else if(c instanceof Uint32Array)p=i.UNSIGNED_INT;else if(c instanceof Int32Array)p=i.INT;else if(c instanceof Int8Array)p=i.BYTE;else if(c instanceof Uint8Array)p=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)p=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:p,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,l,c){let h=l.array,u=l.updateRanges;if(i.bindBuffer(c,a),u.length===0)i.bufferSubData(c,0,h);else{u.sort((p,m)=>p.start-m.start);let d=0;for(let p=1;p<u.length;p++){let m=u[d],S=u[p];S.start<=m.start+m.count+1?m.count=Math.max(m.count,S.start+S.count-m.start):(++d,u[d]=S)}u.length=d+1;for(let p=0,m=u.length;p<m;p++){let S=u[p];i.bufferSubData(c,S.start*h.BYTES_PER_ELEMENT,h,S.start,S.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=e.get(a);l&&(i.deleteBuffer(l.buffer),e.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=e.get(a);(!h||h.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let c=e.get(a);if(c===void 0)e.set(a,t(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}function ky(i,e,t,n,s,r){let o=new $e(0),a=s===!0?0:1,l,c,h=null,u=0,d=null;function p(v){let M=v.isScene===!0?v.background:null;if(M&&M.isTexture){let _=v.backgroundBlurriness>0;M=e.get(M,_)}return M}function m(v){let M=!1,_=p(v);_===null?g(o,a):_&&_.isColor&&(g(_,1),M=!0);let T=i.xr.getEnvironmentBlendMode();T==="additive"?t.buffers.color.setClear(0,0,0,1,r):T==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||M)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function S(v,M){let _=p(M);_&&_.isCubeTexture?(c===void 0&&(c=new ge(new _t(1,1,1),new un({name:"BackgroundCubeMaterial",uniforms:wr(cs.backgroundCube.uniforms),vertexShader:cs.backgroundCube.vertexShader,fragmentShader:cs.backgroundCube.fragmentShader,side:Ln,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(T,A,y){this.matrixWorld.copyPosition(y.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=_,c.material.uniforms.backgroundBlurriness.value=M.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(Hy.makeRotationFromEuler(M.backgroundRotation)).transpose(),_.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(wm),c.material.toneMapped=Bt.getTransfer(_.colorSpace)!==sn,(h!==_||u!==_.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,h=_,u=_.version,d=i.toneMapping),c.layers.enableAll(),v.unshift(c,c.geometry,c.material,0,0,null)):_&&_.isTexture&&(l===void 0&&(l=new ge(new $t(2,2),new un({name:"BackgroundMaterial",uniforms:wr(cs.background.uniforms),vertexShader:cs.background.vertexShader,fragmentShader:cs.background.fragmentShader,side:os,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=_,l.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,l.material.toneMapped=Bt.getTransfer(_.colorSpace)!==sn,_.matrixAutoUpdate===!0&&_.updateMatrix(),l.material.uniforms.uvTransform.value.copy(_.matrix),(h!==_||u!==_.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,h=_,u=_.version,d=i.toneMapping),l.layers.enableAll(),v.unshift(l,l.geometry,l.material,0,0,null))}function g(v,M){v.getRGB(hh,nd(i)),t.buffers.color.setClear(hh.r,hh.g,hh.b,M,r)}function f(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return o},setClearColor:function(v,M=1){o.set(v),a=M,g(o,a)},getClearAlpha:function(){return a},setClearAlpha:function(v){a=v,g(o,a)},render:m,addToRenderList:S,dispose:f}}function Gy(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,o=!1;function a(U,I,k,O,X){let te=!1,Z=u(U,O,k,I);r!==Z&&(r=Z,c(r.object)),te=p(U,O,k,X),te&&m(U,O,k,X),X!==null&&e.update(X,i.ELEMENT_ARRAY_BUFFER),(te||o)&&(o=!1,_(U,I,k,O),X!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(X).buffer))}function l(){return i.createVertexArray()}function c(U){return i.bindVertexArray(U)}function h(U){return i.deleteVertexArray(U)}function u(U,I,k,O){let X=O.wireframe===!0,te=n[I.id];te===void 0&&(te={},n[I.id]=te);let Z=U.isInstancedMesh===!0?U.id:0,ye=te[Z];ye===void 0&&(ye={},te[Z]=ye);let re=ye[k.id];re===void 0&&(re={},ye[k.id]=re);let ve=re[X];return ve===void 0&&(ve=d(l()),re[X]=ve),ve}function d(U){let I=[],k=[],O=[];for(let X=0;X<t;X++)I[X]=0,k[X]=0,O[X]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:I,enabledAttributes:k,attributeDivisors:O,object:U,attributes:{},index:null}}function p(U,I,k,O){let X=r.attributes,te=I.attributes,Z=0,ye=k.getAttributes();for(let re in ye)if(ye[re].location>=0){let fe=X[re],_e=te[re];if(_e===void 0&&(re==="instanceMatrix"&&U.instanceMatrix&&(_e=U.instanceMatrix),re==="instanceColor"&&U.instanceColor&&(_e=U.instanceColor)),fe===void 0||fe.attribute!==_e||_e&&fe.data!==_e.data)return!0;Z++}return r.attributesNum!==Z||r.index!==O}function m(U,I,k,O){let X={},te=I.attributes,Z=0,ye=k.getAttributes();for(let re in ye)if(ye[re].location>=0){let fe=te[re];fe===void 0&&(re==="instanceMatrix"&&U.instanceMatrix&&(fe=U.instanceMatrix),re==="instanceColor"&&U.instanceColor&&(fe=U.instanceColor));let _e={};_e.attribute=fe,fe&&fe.data&&(_e.data=fe.data),X[re]=_e,Z++}r.attributes=X,r.attributesNum=Z,r.index=O}function S(){let U=r.newAttributes;for(let I=0,k=U.length;I<k;I++)U[I]=0}function g(U){f(U,0)}function f(U,I){let k=r.newAttributes,O=r.enabledAttributes,X=r.attributeDivisors;k[U]=1,O[U]===0&&(i.enableVertexAttribArray(U),O[U]=1),X[U]!==I&&(i.vertexAttribDivisor(U,I),X[U]=I)}function v(){let U=r.newAttributes,I=r.enabledAttributes;for(let k=0,O=I.length;k<O;k++)I[k]!==U[k]&&(i.disableVertexAttribArray(k),I[k]=0)}function M(U,I,k,O,X,te,Z){Z===!0?i.vertexAttribIPointer(U,I,k,X,te):i.vertexAttribPointer(U,I,k,O,X,te)}function _(U,I,k,O){S();let X=O.attributes,te=k.getAttributes(),Z=I.defaultAttributeValues;for(let ye in te){let re=te[ye];if(re.location>=0){let ve=X[ye];if(ve===void 0&&(ye==="instanceMatrix"&&U.instanceMatrix&&(ve=U.instanceMatrix),ye==="instanceColor"&&U.instanceColor&&(ve=U.instanceColor)),ve!==void 0){let fe=ve.normalized,_e=ve.itemSize,Be=e.get(ve);if(Be===void 0)continue;let de=Be.buffer,Ae=Be.type,Le=Be.bytesPerElement,Ge=Ae===i.INT||Ae===i.UNSIGNED_INT||ve.gpuType===Tc;if(ve.isInterleavedBufferAttribute){let Ce=ve.data,Ue=Ce.isInterleavedBuffer===!0?Ce.stride:Ce.itemSize,at=ve.offset;if(Ce.isInstancedInterleavedBuffer||Ce.isInstancedBufferAttribute){for(let We=0;We<re.locationSize;We++)f(re.location+We,Ce.meshPerAttribute);U.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=Ce.meshPerAttribute*Ce.count)}else for(let We=0;We<re.locationSize;We++)g(re.location+We);i.bindBuffer(i.ARRAY_BUFFER,de);for(let We=0;We<re.locationSize;We++)M(re.location+We,_e/re.locationSize,Ae,fe,Ue*Le,(at+_e/re.locationSize*We)*Le,Ge)}else{if(ve.isInstancedBufferAttribute){for(let Ce=0;Ce<re.locationSize;Ce++)f(re.location+Ce,ve.meshPerAttribute);U.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=ve.meshPerAttribute*ve.count)}else for(let Ce=0;Ce<re.locationSize;Ce++)g(re.location+Ce);i.bindBuffer(i.ARRAY_BUFFER,de);for(let Ce=0;Ce<re.locationSize;Ce++)M(re.location+Ce,_e/re.locationSize,Ae,fe,_e*Le,_e/re.locationSize*Ce*Le,Ge)}}else if(Z!==void 0){let fe=Z[ye];if(fe!==void 0)switch(fe.length){case 2:i.vertexAttrib2fv(re.location,fe);break;case 3:i.vertexAttrib3fv(re.location,fe);break;case 4:i.vertexAttrib4fv(re.location,fe);break;default:i.vertexAttrib1fv(re.location,fe)}}}}v()}function T(){L();for(let U in n){let I=n[U];for(let k in I){let O=I[k];for(let X in O){let te=O[X];for(let Z in te)h(te[Z].object),delete te[Z];delete O[X]}}delete n[U]}}function A(U){if(n[U.id]===void 0)return;let I=n[U.id];for(let k in I){let O=I[k];for(let X in O){let te=O[X];for(let Z in te)h(te[Z].object),delete te[Z];delete O[X]}}delete n[U.id]}function y(U){for(let I in n){let k=n[I];for(let O in k){let X=k[O];if(X[U.id]===void 0)continue;let te=X[U.id];for(let Z in te)h(te[Z].object),delete te[Z];delete X[U.id]}}}function b(U){for(let I in n){let k=n[I],O=U.isInstancedMesh===!0?U.id:0,X=k[O];if(X!==void 0){for(let te in X){let Z=X[te];for(let ye in Z)h(Z[ye].object),delete Z[ye];delete X[te]}delete k[O],Object.keys(k).length===0&&delete n[I]}}}function L(){R(),o=!0,r!==s&&(r=s,c(r.object))}function R(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:L,resetDefaultState:R,dispose:T,releaseStatesOfGeometry:A,releaseStatesOfObject:b,releaseStatesOfProgram:y,initAttributes:S,enableAttribute:g,disableUnusedAttributes:v}}function Vy(i,e,t){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),t.update(c,n,1)}function o(l,c,h){h!==0&&(i.drawArraysInstanced(n,l,c,h),t.update(c,n,h))}function a(l,c,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let d=0;for(let p=0;p<h;p++)d+=c[p];t.update(d,n,1)}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a}function Wy(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let y=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(y.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(y){return!(y!==gi&&n.convert(y)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(y){let b=y===Bn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(y!==ri&&y!==bi&&!b&&n.convert(y)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(y){if(y==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";y="mediump"}return y==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(vt("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let u=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),d=t.logarithmicDepthBuffer===!0&&u===!1;t.reversedDepthBuffer===!0&&u===!1&&vt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&u===!0&&vt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let p=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),m=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),S=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),f=i.getParameter(i.MAX_VERTEX_ATTRIBS),v=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),M=i.getParameter(i.MAX_VARYING_VECTORS),_=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),T=i.getParameter(i.MAX_SAMPLES),A=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:u,maxTextures:p,maxVertexTextures:m,maxTextureSize:S,maxCubemapSize:g,maxAttributes:f,maxVertexUniforms:v,maxVaryings:M,maxFragmentUniforms:_,maxSamples:T,samples:A}}function Xy(i){let e=this,t=null,n=0,s=!1,r=!1,o=new ki,a=new It,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){let p=u.length!==0||d||n!==0||s;return s=d,n=u.length,p},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){t=h(u,d,0)},this.setState=function(u,d,p){let m=u.clippingPlanes,S=u.clipIntersection,g=u.clipShadows,f=i.get(u);if(!s||m===null||m.length===0||r&&!g)r?h(null):c();else{let v=r?0:n,M=v*4,_=f.clippingState||null;l.value=_,_=h(m,d,M,p);for(let T=0;T!==M;++T)_[T]=t[T];f.clippingState=_,this.numIntersection=S?this.numPlanes:0,this.numPlanes+=v}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(u,d,p,m){let S=u!==null?u.length:0,g=null;if(S!==0){if(g=l.value,m!==!0||g===null){let f=p+S*4,v=d.matrixWorldInverse;a.getNormalMatrix(v),(g===null||g.length<f)&&(g=new Float32Array(f));for(let M=0,_=p;M!==S;++M,_+=4)o.copy(u[M]).applyMatrix4(v,a),o.normal.toArray(g,_),g[_+3]=o.constant}l.value=g,l.needsUpdate=!0}return e.numPlanes=S,e.numIntersection=0,g}}function rm(i,e,t){return new Ja(i,{minFilter:Li,generateMipmaps:e,type:Bn,colorSpace:hi,depthBuffer:t})}function ja(i,e,t){return new un({name:i,uniforms:e,vertexShader:zt.cube_vert,fragmentShader:t,side:Ln,blending:ei,depthTest:!1,depthWrite:!1})}function Jy(){return ja("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Am}u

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
	`)}function jy(){return ja("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Rm}},`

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
	`)}function Qy(){return ja("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Yy}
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
	`)}function om(){return ja("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function am(){return ja("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function e_(i){let e=new WeakMap,t=new WeakMap,n=null;function s(d,p=!1){return d==null?null:p?o(d):r(d)}function r(d){if(d&&d.isTexture){let p=d.mapping;if(p===Sc||p===bc)if(e.has(d)){let m=e.get(d).texture;return a(m,d.mapping)}else{let m=d.image;if(m&&m.height>0){let S=new Ja(m.height);return S.fromEquirectangularTexture(i,d),e.set(d,S),d.addEventListener("dispose",c),a(S.texture,d.mapping)}else return null}}return d}function o(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let p=d.mapping,m=p===Sc||p===bc,S=p===Er||p===vo;if(m||S){let g=t.get(d),f=g!==void 0?g.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==f)return n===null&&(n=new Eo(i)),g=m?n.fromEquirectangular(d,g):n.fromCubemap(d,g),g.texture.pmremVersion=d.pmremVersion,t.set(d,g),g.texture;if(g!==void 0)return g.texture;{let v=d.image;return m&&v&&v.height>0||S&&v&&l(v)?(n===null&&(n=new Eo(i)),g=m?n.fromEquirectangular(d):n.fromCubemap(d),g.texture.pmremVersion=d.pmremVersion,t.set(d,g),d.addEventListener("dispose",h),g.texture):null}}}return d}function a(d,p){return p===Sc?d.mapping=Er:p===bc&&(d.mapping=vo),d}function l(d){let p=0,m=6;for(let S=0;S<m;S++)d[S]!==void 0&&p++;return p===m}function c(d){let p=d.target;p.removeEventListener("dispose",c);let m=e.get(p);m!==void 0&&(e.delete(p),m.dispose())}function h(d){let p=d.target;p.removeEventListener("dispose",h);let m=t.get(p);m!==void 0&&(t.delete(p),m.dispose())}function u(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:u}}function t_(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&hr("WebGLRenderer: "+n+" extension not supported."),s}}}function n_(i,e,t,n){let s={},r=new WeakMap,o=new FinalizationRegistry(m=>delete s[m]);function a(m){l(m.target)}function l(m){m.index!==null&&e.remove(m.index);for(let g in m.attributes)e.remove(m.attributes[g]);m.removeEventListener("dispose",a),delete s[m.id],o.unregister(m);let S=r.get(m);S&&(e.remove(S),r.delete(m)),n.releaseStatesOfGeometry(m),m.isInstancedBufferGeometry===!0&&delete m._maxInstanceCount,t.memory.geometries--}function c(m,S){return s[S.id]!==void 0||(S.addEventListener("dispose",a),s[S.id]=new WeakRef(S),o.register(S,S.id,S),t.memory.geometries++),S}function h(m){let S=m.attributes;for(let g in S)e.update(S[g],i.ARRAY_BUFFER)}function u(m){let S=m.index,g=m.attributes.position,f=0;if(g===void 0)return;let v=S!==null?S.array.length:g.array.length/3-1,M=g.count>=65535?oa:ra,_=new M(Math.ceil(v/3)*6,1),T=_.array;if(S!==null){let y=S.array;f=S.version;for(let b=0,L=0;b<v;b+=3){let R=y[b+0],U=y[b+1],I=y[b+2];T[L++]=R,T[L++]=U,T[L++]=U,T[L++]=I,T[L++]=I,T[L++]=R}}else{f=g.version;for(let y=0,b=0;y<v;y+=3){let L=y+0,R=y+1,U=y+2;T[b++]=L,T[b++]=R,T[b++]=R,T[b++]=U,T[b++]=U,T[b++]=L}}_.version=f;let A=r.get(m);A&&e.remove(A),r.set(m,_)}function d(m){let S=r.get(m);if(S){let g=m.index;g!==null&&S.version<g.version&&u(m)}else u(m);return r.get(m)}function p(){for(let m in s){let S=s[m].deref();S!==void 0&&l(S)}}return{get:c,update:h,getWireframeAttribute:d,dispose:p}}function i_(i,e,t){let n;function s(u){n=u}let r,o;function a(u){r=u.type,o=u.bytesPerElement}function l(u,d){i.drawElements(n,d,r,u*o),t.update(d,n,1)}function c(u,d,p){p!==0&&(i.drawElementsInstanced(n,d,r,u*o,p),t.update(d,n,p))}function h(u,d,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,u,0,p);let S=0;for(let g=0;g<p;g++)S+=d[g];t.update(S,n,1)}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function s_(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(t.calls++,o){case i.TRIANGLES:t.triangles+=a*(r/3);break;case i.LINES:t.lines+=a*(r/2);break;case i.LINE_STRIP:t.lines+=a*(r-1);break;case i.LINE_LOOP:t.lines+=a*r;break;case i.POINTS:t.points+=a*r;break;default:Tt("WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function r_(i,e,t){let n=new WeakMap,s=new ln;function r(o,a,l){let c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0,d=n.get(a);if(d===void 0||d.count!==u){let L=function(){y.dispose(),n.delete(a),a.removeEventListener("dispose",L)};d!==void 0&&d.texture.dispose();let p=a.morphAttributes.position!==void 0,m=a.morphAttributes.normal!==void 0,S=a.morphAttributes.color!==void 0,g=a.morphAttributes.position||[],f=a.morphAttributes.normal||[],v=a.morphAttributes.color||[],M=0;p===!0&&(M=1),m===!0&&(M=2),S===!0&&(M=3);let _=a.attributes.position.count*M,T=1;_>e.maxTextureSize&&(T=Math.ceil(_/e.maxTextureSize),_=e.maxTextureSize);let A=new Float32Array(_*T*4*u),y=new ia(A,_,T,u);y.type=bi,y.needsUpdate=!0;let b=M*4;for(let R=0;R<u;R++){let U=g[R],I=f[R],k=v[R],O=_*T*4*R;for(let X=0;X<U.count;X++){let te=X*b;p===!0&&(s.fromBufferAttribute(U,X),A[O+te+0]=s.x,A[O+te+1]=s.y,A[O+te+2]=s.z,A[O+te+3]=0),m===!0&&(s.fromBufferAttribute(I,X),A[O+te+4]=s.x,A[O+te+5]=s.y,A[O+te+6]=s.z,A[O+te+7]=0),S===!0&&(s.fromBufferAttribute(k,X),A[O+te+8]=s.x,A[O+te+9]=s.y,A[O+te+10]=s.z,A[O+te+11]=k.itemSize===4?s.w:1)}}d={count:u,texture:y,size:new Re(_,T)},n.set(a,d),a.addEventListener("dispose",L)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,t);else{let p=0;for(let S=0;S<c.length;S++)p+=c[S];let m=a.morphTargetsRelative?1:1-p;l.getUniforms().setValue(i,"morphTargetBaseInfluence",m),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function o_(i,e,t,n,s){let r=new WeakMap;function o(c){let h=s.render.frame,u=c.geometry,d=e.get(c,u);if(r.get(d)!==h&&(e.update(d),r.set(d,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let p=c.skeleton;r.get(p)!==h&&(p.update(),r.set(p,h))}return d}function a(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:o,dispose:a}}function l_(i,e,t,n,s,r){let o=new In(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),a=null,l=null,c=null,h=new nn;h.setAttribute("position",new Nt([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Nt([0,2,0,0,2,0],2));let u=new uo({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),d=new ge(h,u),p=new Ns(-1,1,1,-1,0,1),m=null,S=null,g=!1,f,v=null,M=[],_=!1;this.setSize=function(T,A){o.setSize(T,A),a!==null&&a.setSize(T,A),l!==null&&l.setSize(T,A);for(let y=0;y<M.length;y++){let b=M[y];b.setSize&&b.setSize(T,A)}},this.setEffects=function(T){M=T,_=M.length>0&&M[0].isRenderPass===!0;let A=o.width,y=o.height;M.length>0&&a===null&&(a=new In(A,y,{type:Bn,depthBuffer:!1,stencilBuffer:!1}),l=new In(A,y,{type:Bn,depthBuffer:!1,stencilBuffer:!1}));let b=s===!0&&M.some(L=>L.needsDepthTexture===!0);b!==(o.depthTexture!==null)&&(b===!0&&c===null&&(c=new Wi(A,y),r===!0&&(c.format=Yi,c.type=Fs)),o.dispose(),o.depthTexture=b?c:null,o.resolveDepthBuffer=b,o.storeMultisampledDepthBuffer=b);for(let L=0;L<M.length;L++){let R=M[L];R.setSize&&R.setSize(A,y),b&&R.needsDepthTexture===!0&&R.setDepthTexture&&R.setDepthTexture(c)}},this.begin=function(T,A){if(g||T.toneMapping===as&&M.length===0)return!1;if(v=A,A!==null){let y=A.width,b=A.height;(o.width!==y||o.height!==b)&&this.setSize(y,b)}return _===!1&&T.setRenderTarget(o),f=T.toneMapping,T.toneMapping=as,!0},this.hasRenderPass=function(){return _},this.end=function(T,A){T.toneMapping=f,g=!0;let y=o,b=a;for(let L=0;L<M.length;L++){let R=M[L];R.enabled!==!1&&(R.render(T,b,y,A),R.needsSwap!==!1&&(y=b,b=b===a?l:a))}if(m!==T.outputColorSpace||S!==T.toneMapping){m=T.outputColorSpace,S=T.toneMapping,u.defines={},Bt.getTransfer(m)===sn&&(u.defines.SRGB_TRANSFER="");let L=a_[S];L&&(u.defines[L]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=y.texture,T.setRenderTarget(v),T.render(d,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),a!==null&&a.dispose(),l!==null&&l.dispose(),h.dispose(),u.dispose()}}function To(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=lm[s];if(r===void 0&&(r=new Float32Array(s),lm[s]=r),e!==0){n.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,i[o].toArray(r,a)}return r}function $n(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Zn(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function fh(i,e){let t=cm[e];t===void 0&&(t=new Int32Array(e),cm[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function c_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function h_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if($n(t,e))return;i.uniform2fv(this.addr,e),Zn(t,e)}}function u_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if($n(t,e))return;i.uniform3fv(this.addr,e),Zn(t,e)}}function d_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if($n(t,e))return;i.uniform4fv(this.addr,e),Zn(t,e)}}function f_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if($n(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Zn(t,e)}else{if($n(t,n))return;dm.set(n),i.uniformMatrix2fv(this.addr,!1,dm),Zn(t,n)}}function p_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if($n(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Zn(t,e)}else{if($n(t,n))return;um.set(n),i.uniformMatrix3fv(this.addr,!1,um),Zn(t,n)}}function m_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if($n(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Zn(t,e)}else{if($n(t,n))return;hm.set(n),i.uniformMatrix4fv(this.addr,!1,hm),Zn(t,n)}}function g_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function x_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if($n(t,e))return;i.uniform2iv(this.addr,e),Zn(t,e)}}function v_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if($n(t,e))return;i.uniform3iv(this.addr,e),Zn(t,e)}}function y_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if($n(t,e))return;i.uniform4iv(this.addr,e),Zn(t,e)}}function __(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function M_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if($n(t,e))return;i.uniform2uiv(this.addr,e),Zn(t,e)}}function S_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if($n(t,e))return;i.uniform3uiv(this.addr,e),Zn(t,e)}}function b_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if($n(t,e))return;i.uniform4uiv(this.addr,e),Zn(t,e)}}function ph(i){return i.version===0&&(i.compareFunction=Ku,i.needsUpdate=!0),i}function E_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=ph(Pm):r=Cm,t.setTexture2D(e||r,s)}function T_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||Dm,s)}function w_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=ph(Im):r=Nm,t.setTextureCube(e||r,s)}function A_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||Lm,s)}function R_(i){switch(i){case 5126:return c_;case 35664:return h_;case 35665:return u_;case 35666:return d_;case 35674:return f_;case 35675:return p_;case 35676:return m_;case 5124:case 35670:return g_;case 35667:case 35671:return x_;case 35668:case 35672:return v_;case 35669:case 35673:return y_;case 5125:return __;case 36294:return M_;case 36295:return S_;case 36296:return b_;case 35678:case 36198:case 36298:case 36306:case 35682:return E_;case 35679:case 36299:case 36307:return T_;case 35680:case 36300:case 36308:case 36293:return w_;case 36289:case 36303:case 36311:case 36292:return A_}}function C_(i,e){i.uniform1fv(this.addr,e)}function P_(i,e){let t=To(e,this.size,2);i.uniform2fv(this.addr,t)}function I_(i,e){let t=To(e,this.size,3);i.uniform3fv(this.addr,t)}function L_(i,e){let t=To(e,this.size,4);i.uniform4fv(this.addr,t)}function D_(i,e){let t=To(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function N_(i,e){let t=To(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function U_(i,e){let t=To(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function F_(i,e){i.uniform1iv(this.addr,e)}function O_(i,e){i.uniform2iv(this.addr,e)}function B_(i,e){i.uniform3iv(this.addr,e)}function z_(i,e){i.uniform4iv(this.addr,e)}function H_(i,e){i.uniform1uiv(this.addr,e)}function k_(i,e){i.uniform2uiv(this.addr,e)}function G_(i,e){i.uniform3uiv(this.addr,e)}function V_(i,e){i.uniform4uiv(this.addr,e)}function W_(i,e,t){let n=this.cache,s=e.length,r=fh(t,s);$n(n,r)||(i.uniform1iv(this.addr,r),Zn(n,r));let o;this.type===i.SAMPLER_2D_SHADOW?o=ph(Pm):o=Cm;for(let a=0;a!==s;++a)t.setTexture2D(e[a]||o,r[a])}function X_(i,e,t){let n=this.cache,s=e.length,r=fh(t,s);$n(n,r)||(i.uniform1iv(this.addr,r),Zn(n,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||Dm,r[o])}function q_(i,e,t){let n=this.cache,s=e.length,r=fh(t,s);$n(n,r)||(i.uniform1iv(this.addr,r),Zn(n,r));let o;this.type===i.SAMPLER_CUBE_SHADOW?o=ph(Im):o=Nm;for(let a=0;a!==s;++a)t.setTextureCube(e[a]||o,r[a])}function Y_(i,e,t){let n=this.cache,s=e.length,r=fh(t,s);$n(n,r)||(i.uniform1iv(this.addr,r),Zn(n,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||Lm,r[o])}function K_(i){switch(i){case 5126:return C_;case 35664:return P_;case 35665:return I_;case 35666:return L_;case 35674:return D_;case 35675:return N_;case 35676:return U_;case 5124:case 35670:return F_;case 35667:case 35671:return O_;case 35668:case 35672:return B_;case 35669:case 35673:return z_;case 5125:return H_;case 36294:return k_;case 36295:return G_;case 36296:return V_;case 35678:case 36198:case 36298:case 36306:case 35682:return W_;case 35679:case 36299:case 36307:return X_;case 35680:case 36300:case 36308:case 36293:return q_;case 36289:case 36303:case 36311:case 36292:return Y_}}function fm(i,e){i.seq.push(e),i.map[e.id]=e}function $_(i,e,t){let n=i.name,s=n.length;for(ad.lastIndex=0;;){let r=ad.exec(n),o=ad.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){fm(t,c===void 0?new cd(a,i,e):new hd(a,i,e));break}else{let u=t.map[a];u===void 0&&(u=new ud(a),fm(t,u)),t=u}}}function pm(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}function j_(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){let a=o+1;n.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return n.join(`
`)}function Q_(i){Bt._getMatrix(mm,Bt.workingColorSpace,i);let e=`mat3( ${mm.elements.map(t=>t.toFixed(4))} )`;switch(Bt.getTransfer(i)){case ta:return[e,"LinearTransferOETF"];case sn:return[e,"sRGBTransferOETF"];default:return vt("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function gm(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return t.toUpperCase()+`

`+r+`

`+j_(i.getShaderSource(e),a)}else return r}function eM(i,e){let t=Q_(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}function nM(i,e){let t=tM[e];return t===void 0?(vt("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}function iM(){Bt.getLuminanceCoefficients(uh);let i=uh.x.toFixed(4),e=uh.y.toFixed(4),t=uh.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function sM(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Za).join(`
`)}function rM(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function oM(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),o=r.name,a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:i.getAttribLocation(e,o),locationSize:a}}return t}function Za(i){return i!==""}function xm(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function vm(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}function dd(i){return i.replace(aM,lM)}function lM(i,e){let t=zt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return dd(t)}function ym(i){return i.replace(cM,hM)}function hM(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function _m(i){let e=`precision ${i.precision} float;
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
#define LOW_PRECISION`),e}function dM(i){return uM[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}function pM(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":fM[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}function gM(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":mM[i.combine]||"ENVMAP_BLENDING_NONE"}function xM(i,e,t,n){let s=i.getContext(),r=t.defines,o=t.vertexShader,a=t.fragmentShader,l=dM(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=pM(t),u=gM(t),d=sM(t),p=rM(r),m=s.createProgram(),S,g,f=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(S=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Za).join(`
`),S.length>0&&(S+=`
`),g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Za).join(`
`),g.length>0&&(g+=`
`)):(S=[_m(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Za).join(`
`),g=[_m(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==as?"#define TONE_MAPPING":"",t.toneMapping!==as?zt.tonemapping_pars_fragment:"",t.toneMapping!==as?nM("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",zt.colorspace_pars_fragment,eM("linearToOutputTexel",t.outputColorSpace),iM(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Za).join(`
`)),o=dd(o),o=xm(o,t),o=vm(o,t),a=dd(a),a=xm(a,t),a=vm(a,t),o=ym(o),a=ym(a),t.isRawShaderMaterial!==!0&&(f=`#version 300 es
`,S=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+S,g=["#define varying in",t.glslVersion===Zu?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Zu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+g);let v=f+S+o,M=f+g+a,_=pm(s,s.VERTEX_SHADER,v),T=pm(s,s.FRAGMENT_SHADER,M);s.attachShader(m,_),s.attachShader(m,T),t.index0AttributeName!==void 0?s.bindAttribLocation(m,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(m,0,"position"),s.linkProgram(m);function A(R){if(i.debug.checkShaderErrors){let U=s.getProgramInfoLog(m)||"",I=s.getShaderInfoLog(_)||"",k=s.getShaderInfoLog(T)||"",O=U.trim(),X=I.trim(),te=k.trim(),Z=!0,ye=!0;if(s.getProgramParameter(m,s.LINK_STATUS)===!1)if(Z=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,m,_,T);else{let re=gm(s,_,"vertex"),ve=gm(s,T,"fragment");Tt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(m,s.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+O+`
`+re+`
`+ve)}else O!==""?vt("WebGLProgram: Program Info Log:",O):(X===""||te==="")&&(ye=!1);ye&&(R.diagnostics={runnable:Z,programLog:O,vertexShader:{log:X,prefix:S},fragmentShader:{log:te,prefix:g}})}s.deleteShader(_),s.deleteShader(T),y=new bo(s,m),b=oM(s,m)}let y;this.getUniforms=function(){return y===void 0&&A(this),y};let b;this.getAttributes=function(){return b===void 0&&A(this),b};let L=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return L===!1&&(L=s.getProgramParameter(m,Z_)),L},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(m),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=J_++,this.cacheKey=e,this.usedTimes=1,this.program=m,this.vertexShader=_,this.fragmentShader=T,this}function yM(i){return i===nr||i===qa||i===Ya}function _M(i,e,t,n,s,r){let o=new so,a=new fd,l=new Set,c=[],h=new Map,u=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function p(y){return l.add(y),y===0?"uv":`uv${y}`}function m(y,b,L,R,U,I){let k=R.fog,O=U.geometry,X=y.isMeshStandardMaterial||y.isMeshLambertMaterial||y.isMeshPhongMaterial?R.environment:null,te=y.isMeshStandardMaterial||y.isMeshLambertMaterial&&!y.envMap||y.isMeshPhongMaterial&&!y.envMap,Z=e.get(y.envMap||X,te),ye=d[y.type],re=n.precision;y.precision!==null&&(re=n.getMaxPrecision(y.precision),re!==y.precision&&vt("WebGLProgram.getParameters:",y.precision,"not supported, using",re,"instead."));let ve=O.morphAttributes.position||O.morphAttributes.normal||O.morphAttributes.color,fe=ve!==void 0?ve.length:0,_e=0;O.morphAttributes.position!==void 0&&(_e=1),O.morphAttributes.normal!==void 0&&(_e=2),O.morphAttributes.color!==void 0&&(_e=3);let Be,de,Ae,Le;if(ye){let pe=cs[ye];Be=pe.vertexShader,de=pe.fragmentShader}else{Be=y.vertexShader,de=y.fragmentShader;let pe=a.getVertexShaderStage(y),qe=a.getFragmentShaderStage(y);a.update(y,pe,qe),Ae=pe.id,Le=qe.id}let Ge=i.getRenderTarget(),Ce=i.state.buffers.depth.getReversed(),Ue=U.isInstancedMesh===!0,at=U.isBatchedMesh===!0,We=!!y.map,rt=!!y.matcap,he=!!Z,Y=he&&Z.isPMREMTexture===!0,$=!!y.aoMap,x=!!y.lightMap,Me=!!y.bumpMap&&y.wireframe===!1,Te=!!y.normalMap,Ze=!!y.displacementMap,He=!!y.emissiveMap,Ke=!!y.metalnessMap,pt=!!y.roughnessMap,je=y.anisotropy>0,W=y.clearcoat>0,St=y.diffuseRoughness>0,tt=y.dispersion>0,ut=y.retroreflectivity>0,Pe=y.iridescence>0,wt=y.sheen>0,Xe=y.transmission>0,ot=je&&!!y.anisotropyMap,B=W&&!!y.clearcoatMap,w=W&&!!y.clearcoatNormalMap,le=W&&!!y.clearcoatRoughnessMap,we=St&&!!y.diffuseRoughnessMap,Se=Pe&&!!y.iridescenceMap,De=Pe&&!!y.iridescenceThicknessMap,q=wt&&!!y.sheenColorMap,V=wt&&!!y.sheenRoughnessMap,G=!!y.specularMap,ee=!!y.specularColorMap,N=!!y.specularIntensityMap,ne=Xe&&!!y.transmissionMap,j=Xe&&!!y.thicknessMap,E=!!y.gradientMap,D=!!y.alphaMap,z=y.alphaTest>0,ue=!!y.alphaHash,ce=!!y.extensions,oe=as;y.toneMapped&&(Ge===null||Ge.isXRRenderTarget===!0)&&(oe=i.toneMapping);let be=Y?Z.isCompressedCubeTexture?Z.image[0].mipmaps:Z.mipmaps:null,Ee={shaderID:ye,shaderType:y.type,shaderName:y.name,vertexShader:Be,fragmentShader:de,defines:y.defines,customVertexShaderID:Ae,customFragmentShaderID:Le,isRawShaderMaterial:y.isRawShaderMaterial===!0,glslVersion:y.glslVersion,precision:re,batching:at,batchingColor:at&&U._colorsTexture!==null,instancing:Ue,instancingColor:Ue&&U.instanceColor!==null,instancingMorph:Ue&&U.morphTexture!==null,outputColorSpace:Ge===null?i.outputColorSpace:Ge.isXRRenderTarget===!0?Ge.texture.colorSpace:Bt.workingColorSpace,alphaToCoverage:!!y.alphaToCoverage,map:We,matcap:rt,envMap:he,envMapMode:he&&Z.mapping,envMapPMREM:Y,envMapMaxLod:Y?be.length-1:null,envMapSize:Y?be[0].width:null,aoMap:$,lightMap:x,bumpMap:Me,normalMap:Te,displacementMap:Ze,emissiveMap:He,normalMapObjectSpace:Te&&y.normalMapType===zp,normalMapTangentSpace:Te&&y.normalMapType===So,packedNormalMap:Te&&y.normalMapType===So&&yM(y.normalMap.format),metalnessMap:Ke,roughnessMap:pt,anisotropy:je,anisotropyMap:ot,clearcoat:W,clearcoatMap:B,clearcoatNormalMap:w,clearcoatRoughnessMap:le,diffuseRoughness:St,diffuseRoughnessMap:we,dispersion:tt,retroreflection:ut,iridescence:Pe,iridescenceMap:Se,iridescenceThicknessMap:De,sheen:wt,sheenColorMap:q,sheenRoughnessMap:V,specularMap:G,specularColorMap:ee,specularIntensityMap:N,transmission:Xe,transmissionMap:ne,thicknessMap:j,gradientMap:E,opaque:y.transparent===!1&&y.blending===xo&&y.alphaToCoverage===!1,alphaMap:D,alphaTest:z,alphaHash:ue,combine:y.combine,mapUv:We&&p(y.map.channel),aoMapUv:$&&p(y.aoMap.channel),lightMapUv:x&&p(y.lightMap.channel),bumpMapUv:Me&&p(y.bumpMap.channel),normalMapUv:Te&&p(y.normalMap.channel),displacementMapUv:Ze&&p(y.displacementMap.channel),emissiveMapUv:He&&p(y.emissiveMap.channel),metalnessMapUv:Ke&&p(y.metalnessMap.channel),roughnessMapUv:pt&&p(y.roughnessMap.channel),anisotropyMapUv:ot&&p(y.anisotropyMap.channel),clearcoatMapUv:B&&p(y.clearcoatMap.channel),clearcoatNormalMapUv:w&&p(y.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:le&&p(y.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:we&&p(y.diffuseRoughnessMap.channel),iridescenceMapUv:Se&&p(y.iridescenceMap.channel),iridescenceThicknessMapUv:De&&p(y.iridescenceThicknessMap.channel),sheenColorMapUv:q&&p(y.sheenColorMap.channel),sheenRoughnessMapUv:V&&p(y.sheenRoughnessMap.channel),specularMapUv:G&&p(y.specularMap.channel),specularColorMapUv:ee&&p(y.specularColorMap.channel),specularIntensityMapUv:N&&p(y.specularIntensityMap.channel),transmissionMapUv:ne&&p(y.transmissionMap.channel),thicknessMapUv:j&&p(y.thicknessMap.channel),alphaMapUv:D&&p(y.alphaMap.channel),vertexTangents:!!O.attributes.tangent&&(Te||je),vertexNormals:!!O.attributes.normal,vertexColors:y.vertexColors,vertexAlphas:y.vertexColors===!0&&!!O.attributes.color&&O.attributes.color.itemSize===4,pointsUvs:U.isPoints===!0&&!!O.attributes.uv&&(We||D),fog:!!k,useFog:y.fog===!0,fogExp2:!!k&&k.isFogExp2,flatShading:y.wireframe===!1&&(y.flatShading===!0||O.attributes.normal===void 0&&Te===!1&&(y.isMeshLambertMaterial||y.isMeshPhongMaterial||y.isMeshStandardMaterial||y.isMeshPhysicalMaterial)),sizeAttenuation:y.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:Ce,skinning:U.isSkinnedMesh===!0,hasPositionAttribute:O.attributes.position!==void 0,morphTargets:O.morphAttributes.position!==void 0,morphNormals:O.morphAttributes.normal!==void 0,morphColors:O.morphAttributes.color!==void 0,morphTargetsCount:fe,morphTextureStride:_e,numSunLights:b.sun.length,numDirLights:b.directional.length,numPointLights:b.point.length,numSpotLights:b.spot.length,numSpotLightMaps:b.spotLightMap.length,numRectAreaLights:b.rectArea.length,numHemiLights:b.hemi.length,numSunLightShadows:b.sunShadowMap.length,numDirLightShadows:b.directionalShadowMap.length,numPointLightShadows:b.pointShadowMap.length,numSpotLightShadows:b.spotShadowMap.length,numSpotLightShadowsWithMaps:b.numSpotLightShadowsWithMaps,numLightProbes:b.numLightProbes,numLightProbeGrids:I.filter(pe=>pe.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:y.dithering,shadowMapEnabled:i.shadowMap.enabled&&L.length>0,shadowMapType:i.shadowMap.type,toneMapping:oe,decodeVideoTexture:We&&y.map.isVideoTexture===!0&&Bt.getTransfer(y.map.colorSpace)===sn,decodeVideoTextureEmissive:He&&y.emissiveMap.isVideoTexture===!0&&Bt.getTransfer(y.emissiveMap.colorSpace)===sn,premultipliedAlpha:y.premultipliedAlpha,doubleSided:y.side===Sn,flipSided:y.side===Ln,useDepthPacking:y.depthPacking>=0,depthPacking:y.depthPacking||0,index0AttributeName:y.index0AttributeName,extensionClipCullDistance:ce&&y.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(ce&&y.extensions.multiDraw===!0||at)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:y.customProgramCacheKey()};return Ee.vertexUv1s=l.has(1),Ee.vertexUv2s=l.has(2),Ee.vertexUv3s=l.has(3),l.clear(),Ee}function S(y){let b=[];if(y.shaderID?b.push(y.shaderID):(b.push(y.customVertexShaderID),b.push(y.customFragmentShaderID)),y.defines!==void 0)for(let L in y.defines)b.push(L),b.push(y.defines[L]);return y.isRawShaderMaterial===!1&&(g(b,y),f(b,y),b.push(i.outputColorSpace)),b.push(y.customProgramCacheKey),b.join()}function g(y,b){y.push(b.precision),y.push(b.outputColorSpace),y.push(b.envMapMode),y.push(b.envMapPMREM),y.push(b.envMapMaxLod),y.push(b.envMapSize),y.push(b.mapUv),y.push(b.alphaMapUv),y.push(b.lightMapUv),y.push(b.aoMapUv),y.push(b.bumpMapUv),y.push(b.normalMapUv),y.push(b.displacementMapUv),y.push(b.emissiveMapUv),y.push(b.metalnessMapUv),y.push(b.roughnessMapUv),y.push(b.anisotropyMapUv),y.push(b.clearcoatMapUv),y.push(b.clearcoatNormalMapUv),y.push(b.clearcoatRoughnessMapUv),y.push(b.diffuseRoughnessMapUv),y.push(b.iridescenceMapUv),y.push(b.iridescenceThicknessMapUv),y.push(b.sheenColorMapUv),y.push(b.sheenRoughnessMapUv),y.push(b.specularMapUv),y.push(b.specularColorMapUv),y.push(b.specularIntensityMapUv),y.push(b.transmissionMapUv),y.push(b.thicknessMapUv),y.push(b.combine),y.push(b.fogExp2),y.push(b.sizeAttenuation),y.push(b.morphTargetsCount),y.push(b.numSunLights),y.push(b.numDirLights),y.push(b.numPointLights),y.push(b.numSpotLights),y.push(b.numSpotLightMaps),y.push(b.numHemiLights),y.push(b.numRectAreaLights),y.push(b.numSunLightShadows),y.push(b.numDirLightShadows),y.push(b.numPointLightShadows),y.push(b.numSpotLightShadows),y.push(b.numSpotLightShadowsWithMaps),y.push(b.numLightProbes),y.push(b.numLightProbeGrids),y.push(b.shadowMapType),y.push(b.toneMapping),y.push(b.numClippingPlanes),y.push(b.numClipIntersection),y.push(b.depthPacking)}function f(y,b){o.disableAll(),b.instancing&&o.enable(0),b.instancingColor&&o.enable(1),b.instancingMorph&&o.enable(2),b.matcap&&o.enable(3),b.envMap&&o.enable(4),b.normalMapObjectSpace&&o.enable(5),b.normalMapTangentSpace&&o.enable(6),b.clearcoat&&o.enable(7),b.iridescence&&o.enable(8),b.alphaTest&&o.enable(9),b.vertexColors&&o.enable(10),b.vertexAlphas&&o.enable(11),b.vertexUv1s&&o.enable(12),b.vertexUv2s&&o.enable(13),b.vertexUv3s&&o.enable(14),b.vertexTangents&&o.enable(15),b.anisotropy&&o.enable(16),b.alphaHash&&o.enable(17),b.batching&&o.enable(18),b.dispersion&&o.enable(19),b.retroreflection&&o.enable(24),b.diffuseRoughness&&o.enable(25),b.batchingColor&&o.enable(20),b.gradientMap&&o.enable(21),b.packedNormalMap&&o.enable(22),b.vertexNormals&&o.enable(23),y.push(o.mask),o.disableAll(),b.fog&&o.enable(0),b.useFog&&o.enable(1),b.flatShading&&o.enable(2),b.logarithmicDepthBuffer&&o.enable(3),b.reversedDepthBuffer&&o.enable(4),b.skinning&&o.enable(5),b.morphTargets&&o.enable(6),b.morphNormals&&o.enable(7),b.morphColors&&o.enable(8),b.premultipliedAlpha&&o.enable(9),b.shadowMapEnabled&&o.enable(10),b.doubleSided&&o.enable(11),b.flipSided&&o.enable(12),b.useDepthPacking&&o.enable(13),b.dithering&&o.enable(14),b.transmission&&o.enable(15),b.sheen&&o.enable(16),b.opaque&&o.enable(17),b.pointsUvs&&o.enable(18),b.decodeVideoTexture&&o.enable(19),b.decodeVideoTextureEmissive&&o.enable(20),b.alphaToCoverage&&o.enable(21),b.numLightProbeGrids>0&&o.enable(22),b.hasPositionAttribute&&o.enable(23),y.push(o.mask)}function v(y){let b=d[y.type],L;if(b){let R=cs[b];L=ni.clone(R.uniforms)}else L=y.uniforms;return L}function M(y,b){let L=h.get(b);return L!==void 0?++L.usedTimes:(L=new xM(i,b,y,s),c.push(L),h.set(b,L)),L}function _(y){if(--y.usedTimes===0){let b=c.indexOf(y);c[b]=c[c.length-1],c.pop(),h.delete(y.cacheKey),y.destroy()}}function T(y){a.remove(y)}function A(){a.dispose()}return{getParameters:m,getProgramCacheKey:S,getUniforms:v,acquireProgram:M,releaseProgram:_,releaseShaderCache:T,programs:c,dispose:A}}function MM(){let i=new WeakMap;function e(o){return i.has(o)}function t(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,l){i.get(o)[a]=l}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function SM(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function Mm(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Sm(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function o(d){let p=0;return d.isInstancedMesh&&(p+=2),d.isSkinnedMesh&&(p+=1),p}function a(d,p,m,S,g,f){let v=i[e];return v===void 0?(v={id:d.id,object:d,geometry:p,material:m,materialVariant:o(d),groupOrder:S,renderOrder:d.renderOrder,z:g,group:f},i[e]=v):(v.id=d.id,v.object=d,v.geometry=p,v.material=m,v.materialVariant=o(d),v.groupOrder=S,v.renderOrder=d.renderOrder,v.z=g,v.group=f),e++,v}function l(d,p,m,S,g,f,v){v.reversedDepth===!0&&(g=-g);let M=a(d,p,m,S,g,f);m.transmission>0?n.push(M):m.transparent===!0?s.push(M):t.push(M)}function c(d,p,m,S,g,f){let v=a(d,p,m,S,g,f);m.transmission>0?n.unshift(v):m.transparent===!0?s.unshift(v):t.unshift(v)}function h(d,p){t.length>1&&t.sort(d||SM),n.length>1&&n.sort(p||Mm),s.length>1&&s.sort(p||Mm)}function u(){for(let d=e,p=i.length;d<p;d++){let m=i[d];if(m.id===null)break;m.id=null,m.object=null,m.geometry=null,m.material=null,m.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:u,sort:h}}function bM(){let i=new WeakMap;function e(n,s){let r=i.get(n),o;return r===void 0?(o=new Sm,i.set(n,[o])):s>=r.length?(o=new Sm,r.push(o)):o=r[s],o}function t(){i=new WeakMap}return{get:e,dispose:t}}function EM(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new F,color:new $e};break;case"SpotLight":t={position:new F,direction:new F,color:new $e,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new F,color:new $e,distance:0,decay:0};break;case"HemisphereLight":t={direction:new F,skyColor:new $e,groundColor:new $e};break;case"RectAreaLight":t={color:new $e,position:new F,halfWidth:new F,halfHeight:new F};break}return i[e.id]=t,t}}}function TM(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Re};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Re};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Re,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}function AM(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function RM(i){let e=new EM,t=TM(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new F);let s=new F,r=new lt,o=new lt;function a(c){let h=0,u=0,d=0;for(let I=0;I<9;I++)n.probe[I].set(0,0,0);let p=0,m=0,S=0,g=0,f=0,v=0,M=0,_=0,T=0,A=0,y=0,b=0,L=0,R=0;c.sort(AM);for(let I=0,k=c.length;I<k;I++){let O=c[I],X=O.color,te=O.intensity,Z=O.distance,ye=null;if(O.shadow&&O.shadow.map&&(O.shadow.map.texture.format===nr?ye=O.shadow.map.texture:ye=O.shadow.map.depthTexture||O.shadow.map.texture),O.isAmbientLight)h+=X.r*te,u+=X.g*te,d+=X.b*te;else if(O.isLightProbe){for(let re=0;re<9;re++)n.probe[re].addScaledVector(O.sh.coefficients[re],te);R++}else if(O.isSunLight){let re=e.get(O);if(re.color.copy(O.color).multiplyScalar(O.intensity),O.castShadow){let ve=O.shadow,fe=t.get(O);fe.shadowIntensity=ve.intensity,fe.shadowBias=ve.bias,fe.shadowNormalBias=ve.normalBias,fe.shadowRadius=ve.radius,fe.shadowMapSize.copy(ve.mapSize).multiply(ve.getFrameExtents()),n.sunShadow[m]=fe,n.sunShadowMap[m]=ye;let _e=ve.getViewportCount();for(let Be=0;Be<_e;Be++)n.sunShadowMatrix[S+Be]=ve.getMatrix(Be),n.sunShadowCascade[S+Be]=ve._cascadeData[Be];S+=_e,m++}n.sun[p]=re,p++}else if(O.isDirectionalLight){let re=e.get(O);if(re.color.copy(O.color).multiplyScalar(O.intensity),O.castShadow){let ve=O.shadow,fe=t.get(O);fe.shadowIntensity=ve.intensity,fe.shadowBias=ve.bias,fe.shadowNormalBias=ve.normalBias,fe.shadowRadius=ve.radius,fe.shadowMapSize=ve.mapSize,n.directionalShadow[g]=fe,n.directionalShadowMap[g]=ye,n.directionalShadowMatrix[g]=O.shadow.matrix,T++}n.directional[g]=re,g++}else if(O.isSpotLight){let re=e.get(O);re.position.setFromMatrixPosition(O.matrixWorld),re.color.copy(X).multiplyScalar(te),re.distance=Z,re.coneCos=Math.cos(O.angle),re.penumbraCos=Math.cos(O.angle*(1-O.penumbra)),re.decay=O.decay,n.spot[v]=re;let ve=O.shadow;if(O.map&&(n.spotLightMap[b]=O.map,b++,ve.updateMatrices(O),O.castShadow&&L++),n.spotLightMatrix[v]=ve.matrix,O.castShadow){let fe=t.get(O);fe.shadowIntensity=ve.intensity,fe.shadowBias=ve.bias,fe.shadowNormalBias=ve.normalBias,fe.shadowRadius=ve.radius,fe.shadowMapSize=ve.mapSize,n.spotShadow[v]=fe,n.spotShadowMap[v]=ye,y++}v++}else if(O.isRectAreaLight){let re=e.get(O);re.color.copy(X).multiplyScalar(te),re.halfWidth.set(O.width*.5,0,0),re.halfHeight.set(0,O.height*.5,0),n.rectArea[M]=re,M++}else if(O.isPointLight){let re=e.get(O);if(re.color.copy(O.color).multiplyScalar(O.intensity),re.distance=O.distance,re.decay=O.decay,O.castShadow){let ve=O.shadow,fe=t.get(O);fe.shadowIntensity=ve.intensity,fe.shadowBias=ve.bias,fe.shadowNormalBias=ve.normalBias,fe.shadowRadius=ve.radius,fe.shadowMapSize=ve.mapSize,fe.shadowCameraNear=ve.camera.near,fe.shadowCameraFar=ve.camera.far,n.pointShadow[f]=fe,n.pointShadowMap[f]=ye,n.pointShadowMatrix[f]=O.shadow.matrix,A++}n.point[f]=re,f++}else if(O.isHemisphereLight){let re=e.get(O);re.skyColor.copy(O.color).multiplyScalar(te),re.groundColor.copy(O.groundColor).multiplyScalar(te),n.hemi[_]=re,_++}}M>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Je.LTC_FLOAT_1,n.rectAreaLTC2=Je.LTC_FLOAT_2):(n.rectAreaLTC1=Je.LTC_HALF_1,n.rectAreaLTC2=Je.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=d;let U=n.hash;(U.sunLength!==p||U.directionalLength!==g||U.pointLength!==f||U.spotLength!==v||U.rectAreaLength!==M||U.hemiLength!==_||U.numSunShadows!==m||U.numDirectionalShadows!==T||U.numPointShadows!==A||U.numSpotShadows!==y||U.numSpotMaps!==b||U.numLightProbes!==R)&&(n.sun.length=p,n.directional.length=g,n.spot.length=v,n.rectArea.length=M,n.point.length=f,n.hemi.length=_,n.sunShadow.length=m,n.sunShadowMap.length=m,n.sunShadowMatrix.length=S,n.sunShadowCascade.length=S,n.directionalShadow.length=T,n.directionalShadowMap.length=T,n.directionalShadowMatrix.length=T,n.pointShadow.length=A,n.pointShadowMap.length=A,n.pointShadowMatrix.length=A,n.spotShadow.length=y,n.spotShadowMap.length=y,n.spotLightMatrix.length=y+b-L,n.spotLightMap.length=b,n.numSpotLightShadowsWithMaps=L,n.numLightProbes=R,U.sunLength=p,U.directionalLength=g,U.pointLength=f,U.spotLength=v,U.rectAreaLength=M,U.hemiLength=_,U.numSunShadows=m,U.numDirectionalShadows=T,U.numPointShadows=A,U.numSpotShadows=y,U.numSpotMaps=b,U.numLightProbes=R,n.version=wM++)}function l(c,h){let u=0,d=0,p=0,m=0,S=0,g=0,f=h.matrixWorldInverse;for(let v=0,M=c.length;v<M;v++){let _=c[v];if(_.isSunLight){let T=n.sun[u];T.direction.setFromMatrixPosition(_.matrixWorld),T.direction.transformDirection(f),u++}else if(_.isDirectionalLight){let T=n.directional[d];T.direction.setFromMatrixPosition(_.matrixWorld),s.setFromMatrixPosition(_.target.matrixWorld),T.direction.sub(s),T.direction.transformDirection(f),d++}else if(_.isSpotLight){let T=n.spot[m];T.position.setFromMatrixPosition(_.matrixWorld),T.position.applyMatrix4(f),T.direction.setFromMatrixPosition(_.matrixWorld),s.setFromMatrixPosition(_.target.matrixWorld),T.direction.sub(s),T.direction.transformDirection(f),m++}else if(_.isRectAreaLight){let T=n.rectArea[S];T.position.setFromMatrixPosition(_.matrixWorld),T.position.applyMatrix4(f),o.identity(),r.copy(_.matrixWorld),r.premultiply(f),o.extractRotation(r),T.halfWidth.set(_.width*.5,0,0),T.halfHeight.set(0,_.height*.5,0),T.halfWidth.applyMatrix4(o),T.halfHeight.applyMatrix4(o),S++}else if(_.isPointLight){let T=n.point[p];T.position.setFromMatrixPosition(_.matrixWorld),T.position.applyMatrix4(f),p++}else if(_.isHemisphereLight){let T=n.hemi[g];T.direction.setFromMatrixPosition(_.matrixWorld),T.direction.transformDirection(f),g++}}}return{setup:a,setupView:l,state:n}}function bm(i){let e=new RM(i),t=[],n=[],s=[];function r(u){h.camera=u,t.length=0,n.length=0,s.length=0}function o(u){u.isLightProbeGrid?s.push(u):t.push(u)}function a(u){n.push(u)}function l(){e.setup(t),s.sort((u,d)=>u.priority-d.priority||u.id-d.id)}function c(u){e.setupView(t,u)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:o,pushShadow:a}}function CM(i){let e=new WeakMap;function t(s,r=0){let o=e.get(s),a;return o===void 0?(a=new bm(i),e.set(s,[a])):r>=o.length?(a=new bm(i),o.push(a)):a=o[r],a}function n(){e=new WeakMap}return{get:t,dispose:n}}function NM(i,e,t){let n=new Js,s=new Re,r=new Re,o=new ln,a=new cc,l=new hc,c={},h=t.maxTextureSize,u={[os]:Ln,[Ln]:os,[Sn]:Sn},d=new un({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Re},radius:{value:4}},vertexShader:PM,fragmentShader:IM}),p=d.clone();p.defines.HORIZONTAL_PASS=1;let m=new nn;m.setAttribute("position",new Cn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let S=new ge(m,d),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Mr;let f=this.type;this.render=function(A,y,b){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||A.length===0)return;this.type===yp&&(vt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Mr);let L=i.getRenderTarget(),R=i.getActiveCubeFace(),U=i.getActiveMipmapLevel(),I=i.state;I.setBlending(ei),I.buffers.depth.getReversed()===!0?I.buffers.color.setClear(0,0,0,0):I.buffers.color.setClear(1,1,1,1),I.buffers.depth.setTest(!0),I.setScissorTest(!1);let k=f!==this.type;k&&y.traverse(function(O){O.material&&(Array.isArray(O.material)?O.material.forEach(X=>X.needsUpdate=!0):O.material.needsUpdate=!0)});for(let O=0,X=A.length;O<X;O++){let te=A[O],Z=te.shadow;if(Z===void 0){vt("WebGLShadowMap:",te,"has no shadow.");continue}if(Z.autoUpdate===!1&&Z.needsUpdate===!1)continue;s.copy(Z.mapSize);let ye=Z.getFrameExtents();s.multiply(ye),r.copy(Z.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/ye.x),s.x=r.x*ye.x,Z.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/ye.y),s.y=r.y*ye.y,Z.mapSize.y=r.y));let re=i.state.buffers.depth.getReversed();if(Z.camera._reversedDepth=re,Z.map===null||k===!0){if(Z.map!==null&&(Z.map.depthTexture!==null&&(Z.map.depthTexture.dispose(),Z.map.depthTexture=null),Z.map.dispose()),this.type===go){if(te.isPointLight){vt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}Z.map=new In(s.x,s.y,{format:nr,type:Bn,minFilter:Hn,magFilter:Hn,generateMipmaps:!1}),Z.map.texture.name=te.name+".shadowMap",Z.map.depthTexture=new Wi(s.x,s.y,bi),Z.map.depthTexture.name=te.name+".shadowMapDepth",Z.map.depthTexture.format=Es,Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=Pn,Z.map.depthTexture.magFilter=Pn}else te.isPointLight?(Z.map=new Ja(s.x),Z.map.depthTexture=new da(s.x,qi)):(Z.map=new In(s.x,s.y),Z.map.depthTexture=new Wi(s.x,s.y,qi)),Z.map.depthTexture.name=te.name+".shadowMap",Z.map.depthTexture.format=Es,this.type===Mr?(Z.map.depthTexture.compareFunction=re?Yu:qu,Z.map.depthTexture.minFilter=Hn,Z.map.depthTexture.magFilter=Hn):(Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=Pn,Z.map.depthTexture.magFilter=Pn);Z.camera.updateProjectionMatrix()}Z.map.isWebGLCubeRenderTarget!==!0&&(Z.map.width!==s.x||Z.map.height!==s.y)&&Z.map.setSize(s.x,s.y);let ve=Z.map.isWebGLCubeRenderTarget?6:Z.getViewportCount();te.isPointLight!==!0&&Z.updateMatrices(te,b);let fe=(Z.camera.layers.mask&4294967294)!==0?Z.camera.layers:b.layers;for(let _e=0;_e<ve;_e++){let Be=Z.getCamera(_e);if(te.isPointLight){let de=Z.camera,Ae=Z.matrix,Le=te.distance||de.far;Le!==de.far&&(de.far=Le,de.updateProjectionMatrix()),$a.setFromMatrixPosition(te.matrixWorld),de.position.copy($a),ld.copy(de.position),ld.add(LM[_e]),de.up.copy(DM[_e]),de.lookAt(ld),de.updateMatrixWorld(),Ae.makeTranslation(-$a.x,-$a.y,-$a.z),Em.multiplyMatrices(de.projectionMatrix,de.matrixWorldInverse),Z._frustum.setFromProjectionMatrix(Em,de.coordinateSystem,de.reversedDepth)}if(Z.map.isWebGLCubeRenderTarget)i.setRenderTarget(Z.map,_e),i.clear();else{_e===0&&(i.setRenderTarget(Z.map),i.clear());let de=Z.getViewport(_e);o.set(r.x*de.x,r.y*de.y,r.x*de.z,r.y*de.w),I.viewport(o)}n=Z.getFrustum(_e),_(y,b,Be,te,fe,this.type)}Z.isPointLightShadow!==!0&&this.type===go&&v(Z,b),Z.needsUpdate=!1}f=this.type,g.needsUpdate=!1,i.setRenderTarget(L,R,U)};function v(A,y){let b=e.update(S);d.defines.VSM_SAMPLES!==A.blurSamples&&(d.defines.VSM_SAMPLES=A.blurSamples,p.defines.VSM_SAMPLES=A.blurSamples,d.needsUpdate=!0,p.needsUpdate=!0),A.mapPass===null?A.mapPass=new In(s.x,s.y,{format:nr,type:Bn}):(A.mapPass.width!==A.map.width||A.mapPass.height!==A.map.height)&&A.mapPass.setSize(A.map.width,A.map.height),d.uniforms.shadow_pass.value=A.map.depthTexture,d.uniforms.resolution.value.set(A.map.width,A.map.height),d.uniforms.radius.value=A.radius,i.setRenderTarget(A.mapPass),i.clear(),i.renderBufferDirect(y,null,b,d,S,null),p.uniforms.shadow_pass.value=A.mapPass.texture,p.uniforms.resolution.value.set(A.map.width,A.map.height),p.uniforms.radius.value=A.radius,i.setRenderTarget(A.map),i.clear(),i.renderBufferDirect(y,null,b,p,S,null)}function M(A,y,b,L){let R=null,U=b.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(U!==void 0)R=U;else if(R=b.isPointLight===!0?l:a,i.localClippingEnabled&&y.clipShadows===!0&&Array.isArray(y.clippingPlanes)&&y.clippingPlanes.length!==0||y.displacementMap&&y.displacementScale!==0||y.alphaMap&&y.alphaTest>0||y.map&&y.alphaTest>0||y.alphaToCoverage===!0){let I=R.uuid,k=y.uuid,O=c[I];O===void 0&&(O={},c[I]=O);let X=O[k];X===void 0&&(X=R.clone(),O[k]=X,y.addEventListener("dispose",T)),R=X}if(R.visible=y.visible,R.wireframe=y.wireframe,L===go?R.side=y.shadowSide!==null?y.shadowSide:y.side:R.side=y.shadowSide!==null?y.shadowSide:u[y.side],R.alphaMap=y.alphaMap,R.alphaTest=y.alphaToCoverage===!0?.5:y.alphaTest,R.map=y.map,R.clipShadows=y.clipShadows,R.clippingPlanes=y.clippingPlanes,R.clipIntersection=y.clipIntersection,R.displacementMap=y.displacementMap,R.displacementScale=y.displacementScale,R.displacementBias=y.displacementBias,R.wireframeLinewidth=y.wireframeLinewidth,R.linewidth=y.linewidth,b.isPointLight===!0&&R.isMeshDistanceMaterial===!0){let I=i.properties.get(R);I.light=b}return R}function _(A,y,b,L,R,U){if(A.visible===!1)return;if(A.layers.test(R)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&U===go)&&(!A.frustumCulled||A.intersectsFrustum(n))){A.modelViewMatrix.multiplyMatrices(b.matrixWorldInverse,A.matrixWorld);let O=e.update(A),X=A.material;if(Array.isArray(X)){let te=O.groups;for(let Z=0,ye=te.length;Z<ye;Z++){let re=te[Z],ve=X[re.materialIndex];if(ve&&ve.visible){let fe=M(A,ve,L,U);A.onBeforeShadow(i,A,y,b,O,fe,re),i.renderBufferDirect(b,null,O,fe,A,re),A.onAfterShadow(i,A,y,b,O,fe,re)}}}else if(X.visible){let te=M(A,X,L,U);A.onBeforeShadow(i,A,y,b,O,te,null),i.renderBufferDirect(b,null,O,te,A,null),A.onAfterShadow(i,A,y,b,O,te,null)}}let k=A.children;for(let O=0,X=k.length;O<X;O++)_(k[O],y,b,L,R,U)}function T(A){A.target.removeEventListener("dispose",T);for(let b in c){let L=c[b],R=A.target.uuid;R in L&&(L[R].dispose(),delete L[R])}}}function UM(i,e){function t(){let N=!1,ne=new ln,j=null,E=new ln(0,0,0,0);return{setMask:function(D){j!==D&&!N&&(i.colorMask(D,D,D,D),j=D)},setLocked:function(D){N=D},setClear:function(D,z,ue,ce,oe){oe===!0&&(D*=ce,z*=ce,ue*=ce),ne.set(D,z,ue,ce),E.equals(ne)===!1&&(i.clearColor(D,z,ue,ce),E.copy(ne))},reset:function(){N=!1,j=null,E.set(-1,0,0,0)}}}function n(){let N=!1,ne=!1,j=null,E=null,D=null;return{setReversed:function(z){if(ne!==z){let ue=e.get("EXT_clip_control");z?ue.clipControlEXT(ue.LOWER_LEFT_EXT,ue.ZERO_TO_ONE_EXT):ue.clipControlEXT(ue.LOWER_LEFT_EXT,ue.NEGATIVE_ONE_TO_ONE_EXT),ne=z;let ce=D;D=null,this.setClear(ce)}},getReversed:function(){return ne},setTest:function(z){z?Ce(i.DEPTH_TEST):Ue(i.DEPTH_TEST)},setMask:function(z){j!==z&&!N&&(i.depthMask(z),j=z)},setFunc:function(z){if(ne&&(z=$p[z]),E!==z){switch(z){case Wl:i.depthFunc(i.NEVER);break;case Xl:i.depthFunc(i.ALWAYS);break;case ql:i.depthFunc(i.LESS);break;case jr:i.depthFunc(i.LEQUAL);break;case Yl:i.depthFunc(i.EQUAL);break;case Kl:i.depthFunc(i.GEQUAL);break;case $l:i.depthFunc(i.GREATER);break;case Zl:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}E=z}},setLocked:function(z){N=z},setClear:function(z){D!==z&&(D=z,ne&&(z=1-z),i.clearDepth(z))},reset:function(){N=!1,j=null,E=null,D=null,ne=!1}}}function s(){let N=!1,ne=null,j=null,E=null,D=null,z=null,ue=null,ce=null,oe=null;return{setTest:function(be){N||(be?Ce(i.STENCIL_TEST):Ue(i.STENCIL_TEST))},setMask:function(be){ne!==be&&!N&&(i.stencilMask(be),ne=be)},setFunc:function(be,Ee,pe){(j!==be||E!==Ee||D!==pe)&&(i.stencilFunc(be,Ee,pe),j=be,E=Ee,D=pe)},setOp:function(be,Ee,pe){(z!==be||ue!==Ee||ce!==pe)&&(i.stencilOp(be,Ee,pe),z=be,ue=Ee,ce=pe)},setLocked:function(be){N=be},setClear:function(be){oe!==be&&(i.clearStencil(be),oe=be)},reset:function(){N=!1,ne=null,j=null,E=null,D=null,z=null,ue=null,ce=null,oe=null}}}let r=new t,o=new n,a=new s,l={},c=new WeakMap,h={},u={},d={},p=new WeakMap,m=[],S=null,g=!1,f=null,v=null,M=null,_=null,T=null,A=null,y=null,b=new $e(0,0,0),L=0,R=!1,U=null,I=null,k=null,O=null,X=null,te=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),Z=!1,ye=0,re=i.getParameter(i.VERSION);re.indexOf("WebGL")!==-1?(ye=parseFloat(/^WebGL (\d)/.exec(re)[1]),Z=ye>=1):re.indexOf("OpenGL ES")!==-1&&(ye=parseFloat(/^OpenGL ES (\d)/.exec(re)[1]),Z=ye>=2);let ve=null,fe={},_e=i.getParameter(i.SCISSOR_BOX),Be=i.getParameter(i.VIEWPORT),de=new ln().fromArray(_e),Ae=new ln().fromArray(Be);function Le(N,ne,j,E){let D=new Uint8Array(4),z=i.createTexture();i.bindTexture(N,z),i.texParameteri(N,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(N,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let ue=0;ue<j;ue++)N===i.TEXTURE_3D||N===i.TEXTURE_2D_ARRAY?i.texImage3D(ne,0,i.RGBA,1,1,E,0,i.RGBA,i.UNSIGNED_BYTE,D):i.texImage2D(ne+ue,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,D);return z}let Ge={};Ge[i.TEXTURE_2D]=Le(i.TEXTURE_2D,i.TEXTURE_2D,1),Ge[i.TEXTURE_CUBE_MAP]=Le(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ge[i.TEXTURE_2D_ARRAY]=Le(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ge[i.TEXTURE_3D]=Le(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),Ce(i.DEPTH_TEST),o.setFunc(jr),Me(!1),Te(Du),Ce(i.CULL_FACE),$(ei);function Ce(N){h[N]!==!0&&(i.enable(N),h[N]=!0)}function Ue(N){h[N]!==!1&&(i.disable(N),h[N]=!1)}function at(N,ne){return d[N]!==ne?(i.bindFramebuffer(N,ne),d[N]=ne,N===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=ne),N===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=ne),!0):!1}function We(N,ne){let j=m,E=!1;if(N){j=p.get(ne),j===void 0&&(j=[],p.set(ne,j));let D=N.textures;if(j.length!==D.length||j[0]!==i.COLOR_ATTACHMENT0){for(let z=0,ue=D.length;z<ue;z++)j[z]=i.COLOR_ATTACHMENT0+z;j.length=D.length,E=!0}}else j[0]!==i.BACK&&(j[0]=i.BACK,E=!0);E&&i.drawBuffers(j)}function rt(N){return S!==N?(i.useProgram(N),S=N,!0):!1}let he={[Ii]:i.FUNC_ADD,[_p]:i.FUNC_SUBTRACT,[Mp]:i.FUNC_REVERSE_SUBTRACT};he[Sp]=i.MIN,he[bp]=i.MAX;let Y={[Sr]:i.ZERO,[Ep]:i.ONE,[Tp]:i.SRC_COLOR,[Fu]:i.SRC_ALPHA,[Cp]:i.SRC_ALPHA_SATURATE,[Ua]:i.DST_COLOR,[Na]:i.DST_ALPHA,[wp]:i.ONE_MINUS_SRC_COLOR,[Ou]:i.ONE_MINUS_SRC_ALPHA,[Rp]:i.ONE_MINUS_DST_COLOR,[Ap]:i.ONE_MINUS_DST_ALPHA,[Pp]:i.CONSTANT_COLOR,[Ip]:i.ONE_MINUS_CONSTANT_COLOR,[Lp]:i.CONSTANT_ALPHA,[Dp]:i.ONE_MINUS_CONSTANT_ALPHA};function $(N,ne,j,E,D,z,ue,ce,oe,be){if(N===ei){g===!0&&(Ue(i.BLEND),g=!1);return}if(g===!1&&(Ce(i.BLEND),g=!0),N!==_c){if(N!==f||be!==R){if((v!==Ii||T!==Ii)&&(i.blendEquation(i.FUNC_ADD),v=Ii,T=Ii),be)switch(N){case xo:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Kn:i.blendFunc(i.ONE,i.ONE);break;case Nu:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Uu:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:Tt("WebGLState: Invalid blending: ",N);break}else switch(N){case xo:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Kn:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Nu:Tt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Uu:Tt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Tt("WebGLState: Invalid blending: ",N);break}M=null,_=null,A=null,y=null,b.set(0,0,0),L=0,f=N,R=be}return}D=D||ne,z=z||j,ue=ue||E,(ne!==v||D!==T)&&(i.blendEquationSeparate(he[ne],he[D]),v=ne,T=D),(j!==M||E!==_||z!==A||ue!==y)&&(i.blendFuncSeparate(Y[j],Y[E],Y[z],Y[ue]),M=j,_=E,A=z,y=ue),(ce.equals(b)===!1||oe!==L)&&(i.blendColor(ce.r,ce.g,ce.b,oe),b.copy(ce),L=oe),f=N,R=!1}function x(N,ne){N.side===Sn?Ue(i.CULL_FACE):Ce(i.CULL_FACE);let j=N.side===Ln;ne&&(j=!j),Me(j),N.blending===xo&&N.transparent===!1?$(ei):$(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),o.setFunc(N.depthFunc),o.setTest(N.depthTest),o.setMask(N.depthWrite),r.setMask(N.colorWrite);let E=N.stencilWrite;a.setTest(E),E&&(a.setMask(N.stencilWriteMask),a.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),a.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),He(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?Ce(i.SAMPLE_ALPHA_TO_COVERAGE):Ue(i.SAMPLE_ALPHA_TO_COVERAGE)}function Me(N){U!==N&&(N?i.frontFace(i.CW):i.frontFace(i.CCW),U=N)}function Te(N){N!==xp?(Ce(i.CULL_FACE),N!==I&&(N===Du?i.cullFace(i.BACK):N===vp?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Ue(i.CULL_FACE),I=N}function Ze(N){N!==k&&(Z&&i.lineWidth(N),k=N)}function He(N,ne,j){N?(Ce(i.POLYGON_OFFSET_FILL),(O!==ne||X!==j)&&(O=ne,X=j,o.getReversed()&&(ne=-ne,j=-j),i.polygonOffset(ne,j))):Ue(i.POLYGON_OFFSET_FILL)}function Ke(N){N?Ce(i.SCISSOR_TEST):Ue(i.SCISSOR_TEST)}function pt(N){N===void 0&&(N=i.TEXTURE0+te-1),ve!==N&&(i.activeTexture(N),ve=N)}function je(N,ne,j){j===void 0&&(ve===null?j=i.TEXTURE0+te-1:j=ve);let E=fe[j];E===void 0&&(E={type:void 0,texture:void 0},fe[j]=E),(E.type!==N||E.texture!==ne)&&(ve!==j&&(i.activeTexture(j),ve=j),i.bindTexture(N,ne||Ge[N]),E.type=N,E.texture=ne)}function W(){let N=fe[ve];N!==void 0&&N.type!==void 0&&(i.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function St(){try{i.compressedTexImage2D(...arguments)}catch(N){Tt("WebGLState:",N)}}function tt(){try{i.compressedTexImage3D(...arguments)}catch(N){Tt("WebGLState:",N)}}function ut(){try{i.texSubImage2D(...arguments)}catch(N){Tt("WebGLState:",N)}}function Pe(){try{i.texSubImage3D(...arguments)}catch(N){Tt("WebGLState:",N)}}function wt(){try{i.compressedTexSubImage2D(...arguments)}catch(N){Tt("WebGLState:",N)}}function Xe(){try{i.compressedTexSubImage3D(...arguments)}catch(N){Tt("WebGLState:",N)}}function ot(){try{i.texStorage2D(...arguments)}catch(N){Tt("WebGLState:",N)}}function B(){try{i.texStorage3D(...arguments)}catch(N){Tt("WebGLState:",N)}}function w(){try{i.texImage2D(...arguments)}catch(N){Tt("WebGLState:",N)}}function le(){try{i.texImage3D(...arguments)}catch(N){Tt("WebGLState:",N)}}function we(N){return u[N]!==void 0?u[N]:i.getParameter(N)}function Se(N,ne){u[N]!==ne&&(i.pixelStorei(N,ne),u[N]=ne)}function De(N){de.equals(N)===!1&&(i.scissor(N.x,N.y,N.z,N.w),de.copy(N))}function q(N){Ae.equals(N)===!1&&(i.viewport(N.x,N.y,N.z,N.w),Ae.copy(N))}function V(N,ne){let j=c.get(ne);j===void 0&&(j=new WeakMap,c.set(ne,j));let E=j.get(N);E===void 0&&(E=i.getUniformBlockIndex(ne,N.name),i.uniformBlockBinding(ne,E,E),j.set(N,E))}function G(N,ne,j){let D=c.get(ne).get(N);l[D]!==j&&(i.bindBufferBase(i.UNIFORM_BUFFER,D,j),l[D]=j)}function ee(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},u={},ve=null,fe={},d={},l={},p=new WeakMap,m=[],S=null,g=!1,f=null,v=null,M=null,_=null,T=null,A=null,y=null,b=new $e(0,0,0),L=0,R=!1,U=null,I=null,k=null,O=null,X=null,de.set(0,0,i.canvas.width,i.canvas.height),Ae.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:Ce,disable:Ue,bindFramebuffer:at,drawBuffers:We,useProgram:rt,setBlending:$,setMaterial:x,setFlipSided:Me,setCullFace:Te,setLineWidth:Ze,setPolygonOffset:He,setScissorTest:Ke,activeTexture:pt,bindTexture:je,unbindTexture:W,compressedTexImage2D:St,compressedTexImage3D:tt,texImage2D:w,texImage3D:le,pixelStorei:Se,getParameter:we,updateUBOMapping:V,uniformBlockBinding:G,texStorage2D:ot,texStorage3D:B,texSubImage2D:ut,texSubImage3D:Pe,compressedTexSubImage2D:wt,compressedTexSubImage3D:Xe,scissor:De,viewport:q,reset:ee}}function FM(i,e,t,n,s,r,o){let a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Re,h=new WeakMap,u=new Set,d,p=new WeakMap,m=new Set,S=new FinalizationRegistry(B=>m.delete(B)),g=!1;try{g=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function f(B,w){return g?new OffscreenCanvas(B,w):to("canvas")}function v(B,w,le){let we=1,Se=ot(B);if((Se.width>le||Se.height>le)&&(we=le/Math.max(Se.width,Se.height)),we<1)if(typeof HTMLImageElement<"u"&&B instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&B instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&B instanceof ImageBitmap||typeof VideoFrame<"u"&&B instanceof VideoFrame){let De=Math.floor(we*Se.width),q=Math.floor(we*Se.height);d===void 0&&(d=f(De,q));let V=w?f(De,q):d;return V.width=De,V.height=q,V.getContext("2d").drawImage(B,0,0,De,q),vt("WebGLRenderer: Texture has been resized from ("+Se.width+"x"+Se.height+") to ("+De+"x"+q+")."),V}else return"data"in B&&vt("WebGLRenderer: Image in DataTexture is too big ("+Se.width+"x"+Se.height+")."),B;return B}function M(B){return B.generateMipmaps}function _(B){i.generateMipmap(B)}function T(B){return B.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:B.isWebGL3DRenderTarget?i.TEXTURE_3D:B.isWebGLArrayRenderTarget||B.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function A(B,w,le,we,Se,De=!1){if(B!==null){if(i[B]!==void 0)return i[B];vt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+B+"'")}let q;we&&(q=e.get("EXT_texture_norm16"),q||vt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let V=w;if(w===i.RED&&(le===i.FLOAT&&(V=i.R32F),le===i.HALF_FLOAT&&(V=i.R16F),le===i.UNSIGNED_BYTE&&(V=i.R8),le===i.UNSIGNED_SHORT&&q&&(V=q.R16_EXT),le===i.SHORT&&q&&(V=q.R16_SNORM_EXT)),w===i.RED_INTEGER&&(le===i.UNSIGNED_BYTE&&(V=i.R8UI),le===i.UNSIGNED_SHORT&&(V=i.R16UI),le===i.UNSIGNED_INT&&(V=i.R32UI),le===i.BYTE&&(V=i.R8I),le===i.SHORT&&(V=i.R16I),le===i.INT&&(V=i.R32I)),w===i.RG&&(le===i.FLOAT&&(V=i.RG32F),le===i.HALF_FLOAT&&(V=i.RG16F),le===i.UNSIGNED_BYTE&&(V=i.RG8),le===i.UNSIGNED_SHORT&&q&&(V=q.RG16_EXT),le===i.SHORT&&q&&(V=q.RG16_SNORM_EXT)),w===i.RG_INTEGER&&(le===i.UNSIGNED_BYTE&&(V=i.RG8UI),le===i.UNSIGNED_SHORT&&(V=i.RG16UI),le===i.UNSIGNED_INT&&(V=i.RG32UI),le===i.BYTE&&(V=i.RG8I),le===i.SHORT&&(V=i.RG16I),le===i.INT&&(V=i.RG32I)),w===i.RGB_INTEGER&&(le===i.UNSIGNED_BYTE&&(V=i.RGB8UI),le===i.UNSIGNED_SHORT&&(V=i.RGB16UI),le===i.UNSIGNED_INT&&(V=i.RGB32UI),le===i.BYTE&&(V=i.RGB8I),le===i.SHORT&&(V=i.RGB16I),le===i.INT&&(V=i.RGB32I)),w===i.RGBA_INTEGER&&(le===i.UNSIGNED_BYTE&&(V=i.RGBA8UI),le===i.UNSIGNED_SHORT&&(V=i.RGBA16UI),le===i.UNSIGNED_INT&&(V=i.RGBA32UI),le===i.BYTE&&(V=i.RGBA8I),le===i.SHORT&&(V=i.RGBA16I),le===i.INT&&(V=i.RGBA32I)),w===i.RGB&&(le===i.UNSIGNED_SHORT&&q&&(V=q.RGB16_EXT),le===i.SHORT&&q&&(V=q.RGB16_SNORM_EXT),le===i.UNSIGNED_INT_5_9_9_9_REV&&(V=i.RGB9_E5),le===i.UNSIGNED_INT_10F_11F_11F_REV&&(V=i.R11F_G11F_B10F)),w===i.RGBA){let G=De?ta:Bt.getTransfer(Se);le===i.FLOAT&&(V=i.RGBA32F),le===i.HALF_FLOAT&&(V=i.RGBA16F),le===i.UNSIGNED_BYTE&&(V=G===sn?i.SRGB8_ALPHA8:i.RGBA8),le===i.UNSIGNED_SHORT&&q&&(V=q.RGBA16_EXT),le===i.SHORT&&q&&(V=q.RGBA16_SNORM_EXT),le===i.UNSIGNED_SHORT_4_4_4_4&&(V=i.RGBA4),le===i.UNSIGNED_SHORT_5_5_5_1&&(V=i.RGB5_A1)}return(V===i.R16F||V===i.R32F||V===i.RG16F||V===i.RG32F||V===i.RGBA16F||V===i.RGBA32F)&&e.get("EXT_color_buffer_float"),V}function y(B,w){let le;return B?w===null||w===qi||w===Fs?le=i.DEPTH24_STENCIL8:w===bi?le=i.DEPTH32F_STENCIL8:w===_o&&(le=i.DEPTH24_STENCIL8,vt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):w===null||w===qi||w===Fs?le=i.DEPTH_COMPONENT24:w===bi?le=i.DEPTH_COMPONENT32F:w===_o&&(le=i.DEPTH_COMPONENT16),le}function b(B,w){return M(B)===!0||B.isFramebufferTexture&&B.minFilter!==Pn&&B.minFilter!==Hn?Math.log2(Math.max(w.width,w.height))+1:B.mipmaps.length>0?B.mipmaps.length:B.isCompressedTexture&&Array.isArray(B.image)?w.mipmaps.length:1}function L(B){let w=new WeakRef(B);n.get(B).__ref=w,m.add(w),S.register(B,w,w)}function R(B){let w=n.get(B).__ref;w!==void 0&&(m.delete(w),S.unregister(w))}function U(B){k(B.target)}function I(B){O(B.target)}function k(B){B.removeEventListener("dispose",U),R(B),te(B),B.isVideoTexture&&h.delete(B),B.isHTMLTexture&&u.delete(B)}function O(B){B.removeEventListener("dispose",I),R(B),ye(B)}function X(){for(let B of m){let w=B.deref();w!==void 0&&(w.isRenderTarget===!0?O(w):k(w))}m.clear(),u.clear()}function te(B){let w=n.get(B);if(w.__webglInit===void 0)return;let le=B.source,we=p.get(le);if(we){let Se=we[w.__cacheKey];Se.usedTimes--,Se.usedTimes===0&&Z(B),Object.keys(we).length===0&&p.delete(le)}n.remove(B)}function Z(B){let w=n.get(B);i.deleteTexture(w.__webglTexture);let le=B.source,we=p.get(le);delete we[w.__cacheKey],o.memory.textures--}function ye(B){let w=n.get(B);w.__depthDisposeCallback&&w.__depthDisposeCallback();let le=B.depthTexture;if(le&&le.renderTarget===B&&k(le),B.isWebGLCubeRenderTarget)for(let Se=0;Se<6;Se++){if(Array.isArray(w.__webglFramebuffer[Se]))for(let De=0;De<w.__webglFramebuffer[Se].length;De++)i.deleteFramebuffer(w.__webglFramebuffer[Se][De]);else i.deleteFramebuffer(w.__webglFramebuffer[Se]);w.__webglDepthbuffer&&i.deleteRenderbuffer(w.__webglDepthbuffer[Se])}else{if(Array.isArray(w.__webglFramebuffer))for(let Se=0;Se<w.__webglFramebuffer.length;Se++)i.deleteFramebuffer(w.__webglFramebuffer[Se]);else i.deleteFramebuffer(w.__webglFramebuffer);if(w.__webglDepthbuffer&&i.deleteRenderbuffer(w.__webglDepthbuffer),w.__webglMultisampledFramebuffer&&i.deleteFramebuffer(w.__webglMultisampledFramebuffer),w.__webglColorRenderbuffer)for(let Se=0;Se<w.__webglColorRenderbuffer.length;Se++)w.__webglColorRenderbuffer[Se]&&i.deleteRenderbuffer(w.__webglColorRenderbuffer[Se]);w.__webglDepthRenderbuffer&&i.deleteRenderbuffer(w.__webglDepthRenderbuffer)}let we=B.textures;for(let Se=0,De=we.length;Se<De;Se++){let q=n.get(we[Se]);q.__webglTexture&&(i.deleteTexture(q.__webglTexture),o.memory.textures--),n.remove(we[Se])}n.remove(B)}let re=0;function ve(){re=0}function fe(){return re}function _e(B){re=B}function Be(){let B=re;return B>=s.maxTextures&&vt("WebGLTextures: Trying to use "+(B+1)+" texture units while this GPU supports only "+s.maxTextures),re+=1,B}function de(B){let w=[];return w.push(B.wrapS),w.push(B.wrapT),w.push(B.wrapR||0),w.push(B.magFilter),w.push(B.minFilter),w.push(B.anisotropy),w.push(B.internalFormat),w.push(B.format),w.push(B.type),w.push(B.generateMipmaps),w.push(B.mipmapsAutoUpdate),w.push(B.premultiplyAlpha),w.push(B.flipY),w.push(B.unpackAlignment),w.push(B.colorSpace),w.join()}function Ae(B,w){let le=n.get(B);if(B.isVideoTexture&&wt(B),B.isRenderTargetTexture===!1&&B.isExternalTexture!==!0&&B.version>0&&le.__version!==B.version){let we=B.image;if(we===null)vt("WebGLRenderer: Texture marked for update but no image data found.");else if(we.complete===!1)vt("WebGLRenderer: Texture marked for update but image is incomplete");else{x(le,B,w);return}}else B.isExternalTexture&&(le.__webglTexture=B.sourceTexture?B.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,le.__webglTexture,i.TEXTURE0+w)}function Le(B,w){let le=n.get(B);if(B.isRenderTargetTexture===!1&&B.version>0&&le.__version!==B.version){x(le,B,w);return}else B.isExternalTexture&&(le.__webglTexture=B.sourceTexture?B.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,le.__webglTexture,i.TEXTURE0+w)}function Ge(B,w){let le=n.get(B);if(B.isRenderTargetTexture===!1&&B.version>0&&le.__version!==B.version){x(le,B,w);return}t.bindTexture(i.TEXTURE_3D,le.__webglTexture,i.TEXTURE0+w)}function Ce(B,w){let le=n.get(B);if(B.version>0&&le.__version!==B.version){Me(le,B,w);return}t.bindTexture(i.TEXTURE_CUBE_MAP,le.__webglTexture,i.TEXTURE0+w)}let Ue={[Xn]:i.REPEAT,[Ai]:i.CLAMP_TO_EDGE,[Qr]:i.MIRRORED_REPEAT},at={[Pn]:i.NEAREST,[Ec]:i.NEAREST_MIPMAP_NEAREST,[Tr]:i.NEAREST_MIPMAP_LINEAR,[Hn]:i.LINEAR,[yo]:i.LINEAR_MIPMAP_NEAREST,[Li]:i.LINEAR_MIPMAP_LINEAR},We={[kp]:i.NEVER,[Ku]:i.ALWAYS,[Gp]:i.LESS,[qu]:i.LEQUAL,[Vp]:i.EQUAL,[Yu]:i.GEQUAL,[Wp]:i.GREATER,[Xp]:i.NOTEQUAL};function rt(B,w){if(w.type===bi&&e.has("OES_texture_float_linear")===!1&&(w.magFilter===Hn||w.magFilter===yo||w.magFilter===Tr||w.magFilter===Li||w.minFilter===Hn||w.minFilter===yo||w.minFilter===Tr||w.minFilter===Li)&&vt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(B,i.TEXTURE_WRAP_S,Ue[w.wrapS]),i.texParameteri(B,i.TEXTURE_WRAP_T,Ue[w.wrapT]),(B===i.TEXTURE_3D||B===i.TEXTURE_2D_ARRAY)&&i.texParameteri(B,i.TEXTURE_WRAP_R,Ue[w.wrapR]),i.texParameteri(B,i.TEXTURE_MAG_FILTER,at[w.magFilter]),i.texParameteri(B,i.TEXTURE_MIN_FILTER,at[w.minFilter]),w.compareFunction&&(i.texParameteri(B,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(B,i.TEXTURE_COMPARE_FUNC,We[w.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(w.magFilter===Pn||w.minFilter!==Tr&&w.minFilter!==Li||w.type===bi&&e.has("OES_texture_float_linear")===!1)return;if(w.anisotropy>1||n.get(w).__currentAnisotropy){let le=e.get("EXT_texture_filter_anisotropic");i.texParameterf(B,le.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(w.anisotropy,s.getMaxAnisotropy())),n.get(w).__currentAnisotropy=w.anisotropy}}}function he(B,w){let le=!1;B.__webglInit===void 0&&(B.__webglInit=!0,w.addEventListener("dispose",U),L(w));let we=w.source,Se=p.get(we);Se===void 0&&(Se={},p.set(we,Se));let De=de(w);if(De!==B.__cacheKey){Se[De]===void 0&&(Se[De]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,le=!0),Se[De].usedTimes++;let q=Se[B.__cacheKey];q!==void 0&&(Se[B.__cacheKey].usedTimes--,q.usedTimes===0&&Z(w)),B.__cacheKey=De,B.__webglTexture=Se[De].texture}return le}function Y(B,w,le){return Math.floor(Math.floor(B/le)/w)}function $(B,w,le,we){let De=B.updateRanges;if(De.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,w.width,w.height,le,we,w.data);else{De.sort((N,ne)=>N.start-ne.start);let q=0;for(let N=1;N<De.length;N++){let ne=De[q],j=De[N],E=ne.start+ne.count,D=Y(j.start,w.width,4),z=Y(ne.start,w.width,4);j.start<=E+1&&D===z&&Y(j.start+j.count-1,w.width,4)===D?ne.count=Math.max(ne.count,j.start+j.count-ne.start):(++q,De[q]=j)}De.length=q+1;let V=t.getParameter(i.UNPACK_ROW_LENGTH),G=t.getParameter(i.UNPACK_SKIP_PIXELS),ee=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,w.width);for(let N=0,ne=De.length;N<ne;N++){let j=De[N],E=Math.floor(j.start/4),D=Math.ceil(j.count/4),z=E%w.width,ue=Math.floor(E/w.width),ce=D,oe=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,z),t.pixelStorei(i.UNPACK_SKIP_ROWS,ue),t.texSubImage2D(i.TEXTURE_2D,0,z,ue,ce,oe,le,we,w.data)}B.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,V),t.pixelStorei(i.UNPACK_SKIP_PIXELS,G),t.pixelStorei(i.UNPACK_SKIP_ROWS,ee)}}function x(B,w,le){let we=i.TEXTURE_2D;(w.isDataArrayTexture||w.isCompressedArrayTexture)&&(we=i.TEXTURE_2D_ARRAY),w.isData3DTexture&&(we=i.TEXTURE_3D);let Se=he(B,w),De=w.source;t.bindTexture(we,B.__webglTexture,i.TEXTURE0+le);let q=n.get(De);if(De.version!==q.__version||Se===!0){if(t.activeTexture(i.TEXTURE0+le),(typeof ImageBitmap<"u"&&w.image instanceof ImageBitmap)===!1){let oe=Bt.getPrimaries(Bt.workingColorSpace),be=w.colorSpace===Os?null:Bt.getPrimaries(w.colorSpace),Ee=w.colorSpace===Os||oe===be?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,w.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ee)}t.pixelStorei(i.UNPACK_ALIGNMENT,w.unpackAlignment);let G=v(w.image,!1,s.maxTextureSize);G=Xe(w,G);let ee=r.convert(w.format,w.colorSpace),N=r.convert(w.type),ne=A(w.internalFormat,ee,N,w.normalized,w.colorSpace,w.isVideoTexture);rt(we,w);let j,E=w.mipmaps,D=w.isVideoTexture!==!0,z=q.__version===void 0||Se===!0,ue=De.dataReady,ce=b(w,G);if(w.isDepthTexture)ne=y(w.format===Yi,w.type),z&&(D?t.texStorage2D(i.TEXTURE_2D,1,ne,G.width,G.height):t.texImage2D(i.TEXTURE_2D,0,ne,G.width,G.height,0,ee,N,null));else if(w.isDataTexture)if(E.length>0){D&&z&&t.texStorage2D(i.TEXTURE_2D,ce,ne,E[0].width,E[0].height);for(let oe=0,be=E.length;oe<be;oe++)j=E[oe],D?ue&&t.texSubImage2D(i.TEXTURE_2D,oe,0,0,j.width,j.height,ee,N,j.data):t.texImage2D(i.TEXTURE_2D,oe,ne,j.width,j.height,0,ee,N,j.data);w.generateMipmaps=!1}else D?(z&&t.texStorage2D(i.TEXTURE_2D,ce,ne,G.width,G.height),ue&&$(w,G,ee,N)):t.texImage2D(i.TEXTURE_2D,0,ne,G.width,G.height,0,ee,N,G.data);else if(w.isCompressedTexture)if(w.isCompressedArrayTexture){D&&z&&t.texStorage3D(i.TEXTURE_2D_ARRAY,ce,ne,E[0].width,E[0].height,G.depth);for(let oe=0,be=E.length;oe<be;oe++)if(j=E[oe],w.format!==gi)if(ee!==null)if(D){if(ue)if(w.layerUpdates.size>0){let Ee=rd(j.width,j.height,w.format,w.type);for(let pe of w.layerUpdates){let qe=j.data.subarray(pe*Ee/j.data.BYTES_PER_ELEMENT,(pe+1)*Ee/j.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,oe,0,0,pe,j.width,j.height,1,ee,qe)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,oe,0,0,0,j.width,j.height,G.depth,ee,j.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,oe,ne,j.width,j.height,G.depth,0,j.data,0,0);else vt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else D?ue&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,oe,0,0,0,j.width,j.height,G.depth,ee,N,j.data):t.texImage3D(i.TEXTURE_2D_ARRAY,oe,ne,j.width,j.height,G.depth,0,ee,N,j.data);w.layerUpdates.size>0&&w.clearLayerUpdates()}else{D&&z&&t.texStorage2D(i.TEXTURE_2D,ce,ne,E[0].width,E[0].height);for(let oe=0,be=E.length;oe<be;oe++)j=E[oe],w.format!==gi?ee!==null?D?ue&&t.compressedTexSubImage2D(i.TEXTURE_2D,oe,0,0,j.width,j.height,ee,j.data):t.compressedTexImage2D(i.TEXTURE_2D,oe,ne,j.width,j.height,0,j.data):vt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):D?ue&&t.texSubImage2D(i.TEXTURE_2D,oe,0,0,j.width,j.height,ee,N,j.data):t.texImage2D(i.TEXTURE_2D,oe,ne,j.width,j.height,0,ee,N,j.data)}else if(w.isDataArrayTexture)if(D){if(z&&t.texStorage3D(i.TEXTURE_2D_ARRAY,ce,ne,G.width,G.height,G.depth),ue)if(w.layerUpdates.size>0){let oe=rd(G.width,G.height,w.format,w.type);for(let be of w.layerUpdates){let Ee=G.data.subarray(be*oe/G.data.BYTES_PER_ELEMENT,(be+1)*oe/G.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,be,G.width,G.height,1,ee,N,Ee)}w.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,G.width,G.height,G.depth,ee,N,G.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,ne,G.width,G.height,G.depth,0,ee,N,G.data);else if(w.isData3DTexture)D?(z&&t.texStorage3D(i.TEXTURE_3D,ce,ne,G.width,G.height,G.depth),ue&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,G.width,G.height,G.depth,ee,N,G.data)):t.texImage3D(i.TEXTURE_3D,0,ne,G.width,G.height,G.depth,0,ee,N,G.data);else if(w.isFramebufferTexture){if(z)if(D)t.texStorage2D(i.TEXTURE_2D,ce,ne,G.width,G.height);else{let oe=G.width,be=G.height;for(let Ee=0;Ee<ce;Ee++)t.texImage2D(i.TEXTURE_2D,Ee,ne,oe,be,0,ee,N,null),oe>>=1,be>>=1}}else if(w.isHTMLTexture){if("texElementImage2D"in i){let oe=i.canvas;if(oe.hasAttribute("layoutsubtree")||oe.setAttribute("layoutsubtree","true"),G.parentNode!==oe){oe.appendChild(G),u.add(w),oe.onpaint=be=>{let Ee=be.changedElements;for(let pe of u)Ee.includes(pe.image)&&(pe.needsUpdate=!0)},oe.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,G);else{let Ee=i.RGBA,pe=i.RGBA,qe=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,Ee,pe,qe,G)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(E.length>0){if(D&&z){let oe=ot(E[0]);t.texStorage2D(i.TEXTURE_2D,ce,ne,oe.width,oe.height)}for(let oe=0,be=E.length;oe<be;oe++)j=E[oe],D?ue&&t.texSubImage2D(i.TEXTURE_2D,oe,0,0,ee,N,j):t.texImage2D(i.TEXTURE_2D,oe,ne,ee,N,j);w.generateMipmaps=!1}else if(D){if(z){let oe=ot(G);t.texStorage2D(i.TEXTURE_2D,ce,ne,oe.width,oe.height)}ue&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,ee,N,G)}else t.texImage2D(i.TEXTURE_2D,0,ne,ee,N,G);M(w)&&w.mipmapsAutoUpdate===!0&&_(we),q.__version=De.version,w.onUpdate&&w.onUpdate(w)}B.__version=w.version}function Me(B,w,le){if(w.image.length!==6)return;let we=he(B,w),Se=w.source;t.bindTexture(i.TEXTURE_CUBE_MAP,B.__webglTexture,i.TEXTURE0+le);let De=n.get(Se);if(Se.version!==De.__version||we===!0){t.activeTexture(i.TEXTURE0+le);let q=Bt.getPrimaries(Bt.workingColorSpace),V=w.colorSpace===Os?null:Bt.getPrimaries(w.colorSpace),G=w.colorSpace===Os||q===V?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,w.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,w.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,G);let ee=w.isCompressedTexture||w.image[0].isCompressedTexture,N=w.image[0]&&w.image[0].isDataTexture,ne=[];for(let pe=0;pe<6;pe++)!ee&&!N?ne[pe]=v(w.image[pe],!0,s.maxCubemapSize):ne[pe]=N?w.image[pe].image:w.image[pe],ne[pe]=Xe(w,ne[pe]);let j=ne[0],E=r.convert(w.format,w.colorSpace),D=r.convert(w.type),z=A(w.internalFormat,E,D,w.normalized,w.colorSpace),ue=w.isVideoTexture!==!0,ce=De.__version===void 0||we===!0,oe=Se.dataReady,be=b(w,j);rt(i.TEXTURE_CUBE_MAP,w);let Ee;if(w.isDepthTexture){if(z=y(w.format===Yi,w.type),ce)if(ue)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,z,j.width,j.height);else for(let pe=0;pe<6;pe++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,z,j.width,j.height,0,E,D,null)}else if(ee){ue&&ce&&t.texStorage2D(i.TEXTURE_CUBE_MAP,be,z,j.width,j.height);for(let pe=0;pe<6;pe++){Ee=ne[pe].mipmaps;for(let qe=0;qe<Ee.length;qe++){let nt=Ee[qe];w.format!==gi?E!==null?ue?oe&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,qe,0,0,nt.width,nt.height,E,nt.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,qe,z,nt.width,nt.height,0,nt.data):vt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):ue?oe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,qe,0,0,nt.width,nt.height,E,D,nt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,qe,z,nt.width,nt.height,0,E,D,nt.data)}}}else{if(Ee=w.mipmaps,ue&&ce){Ee.length>0&&be++;let pe=ot(ne[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,be,z,pe.width,pe.height)}for(let pe=0;pe<6;pe++)if(N){ue?oe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,0,0,ne[pe].width,ne[pe].height,E,D,ne[pe].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,z,ne[pe].width,ne[pe].height,0,E,D,ne[pe].data);for(let qe=0;qe<Ee.length;qe++){let gt=Ee[qe].image[pe].image;ue?oe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,qe+1,0,0,gt.width,gt.height,E,D,gt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,qe+1,z,gt.width,gt.height,0,E,D,gt.data)}}else{ue?oe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,0,0,E,D,ne[pe]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,z,E,D,ne[pe]);for(let qe=0;qe<Ee.length;qe++){let nt=Ee[qe];ue?oe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,qe+1,0,0,E,D,nt.image[pe]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+pe,qe+1,z,E,D,nt.image[pe])}}}M(w)&&w.mipmapsAutoUpdate===!0&&_(i.TEXTURE_CUBE_MAP),De.__version=Se.version,w.onUpdate&&w.onUpdate(w)}B.__version=w.version}function Te(B,w,le,we,Se,De){let q=r.convert(le.format,le.colorSpace),V=r.convert(le.type),G=A(le.internalFormat,q,V,le.normalized,le.colorSpace),ee=n.get(w),N=n.get(le);if(N.__renderTarget=w,!ee.__hasExternalTextures){let ne=Math.max(1,w.width>>De),j=Math.max(1,w.height>>De);Se===i.TEXTURE_3D||Se===i.TEXTURE_2D_ARRAY?t.texImage3D(Se,De,G,ne,j,w.depth,0,q,V,null):t.texImage2D(Se,De,G,ne,j,0,q,V,null)}t.bindFramebuffer(i.FRAMEBUFFER,B),Pe(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,we,Se,N.__webglTexture,0,ut(w)):(Se===i.TEXTURE_2D||Se>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&Se<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,we,Se,N.__webglTexture,De),t.bindFramebuffer(i.FRAMEBUFFER,null)}function Ze(B,w,le){if(i.bindRenderbuffer(i.RENDERBUFFER,B),w.depthBuffer){let we=w.depthTexture,Se=we&&we.isDepthTexture?we.type:null,De=y(w.stencilBuffer,Se),q=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;Pe(w)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ut(w),De,w.width,w.height):le?i.renderbufferStorageMultisample(i.RENDERBUFFER,ut(w),De,w.width,w.height):i.renderbufferStorage(i.RENDERBUFFER,De,w.width,w.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,q,i.RENDERBUFFER,B)}else{let we=w.textures;for(let Se=0;Se<we.length;Se++){let De=we[Se],q=r.convert(De.format,De.colorSpace),V=r.convert(De.type),G=A(De.internalFormat,q,V,De.normalized,De.colorSpace);Pe(w)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ut(w),G,w.width,w.height):le?i.renderbufferStorageMultisample(i.RENDERBUFFER,ut(w),G,w.width,w.height):i.renderbufferStorage(i.RENDERBUFFER,G,w.width,w.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function He(B,w,le){let we=w.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,B),!(w.depthTexture&&w.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let Se=n.get(w.depthTexture);Se.__renderTarget=w;let De=we?w.depthTexture.image[0]:w.depthTexture.image;(!Se.__webglTexture||De.width!==w.width||De.height!==w.height)&&(De.width=w.width,De.height=w.height,w.depthTexture.needsUpdate=!0),we?Ce(w.depthTexture,0):Ae(w.depthTexture,0);let q=Se.__webglTexture,V=ut(w),G=we?i.TEXTURE_CUBE_MAP_POSITIVE_X+le:i.TEXTURE_2D,ee=w.depthTexture.format===Yi?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(w.depthTexture.format===Es)Pe(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ee,G,q,0,V):i.framebufferTexture2D(i.FRAMEBUFFER,ee,G,q,0);else if(w.depthTexture.format===Yi)Pe(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ee,G,q,0,V):i.framebufferTexture2D(i.FRAMEBUFFER,ee,G,q,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Ke(B){let w=n.get(B),le=B.isWebGLCubeRenderTarget===!0;if(w.__boundDepthTexture!==B.depthTexture){let we=B.depthTexture;if(w.__depthDisposeCallback&&w.__depthDisposeCallback(),we){let Se=()=>{delete w.__boundDepthTexture,delete w.__depthDisposeCallback,we.removeEventListener("dispose",Se)};we.addEventListener("dispose",Se),w.__depthDisposeCallback=Se}w.__boundDepthTexture=we}if(B.depthTexture&&!w.__autoAllocateDepthBuffer)if(le)for(let we=0;we<6;we++)He(w.__webglFramebuffer[we],B,we);else B.texture.mipmaps.length>0?He(w.__webglFramebuffer[0],B,0):He(w.__webglFramebuffer,B,0);else if(le){w.__webglDepthbuffer=[];for(let we=0;we<6;we++)if(t.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer[we]),w.__webglDepthbuffer[we]===void 0)w.__webglDepthbuffer[we]=i.createRenderbuffer(),Ze(w.__webglDepthbuffer[we],B,!1);else{let Se=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,De=w.__webglDepthbuffer[we];i.bindRenderbuffer(i.RENDERBUFFER,De),i.framebufferRenderbuffer(i.FRAMEBUFFER,Se,i.RENDERBUFFER,De)}}else if(B.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer),w.__webglDepthbuffer===void 0)w.__webglDepthbuffer=i.createRenderbuffer(),Ze(w.__webglDepthbuffer,B,!1);else{let Se=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,De=w.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,De),i.framebufferRenderbuffer(i.FRAMEBUFFER,Se,i.RENDERBUFFER,De)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function pt(B,w,le){let we=n.get(B);w!==void 0&&Te(we.__webglFramebuffer,B,B.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),le!==void 0&&Ke(B)}function je(B){let w=B.texture,le=n.get(B),we=n.get(w);B.addEventListener("dispose",I),L(B);let Se=B.textures,De=B.isWebGLCubeRenderTarget===!0,q=Se.length>1;if(q||(we.__webglTexture===void 0&&(we.__webglTexture=i.createTexture()),we.__version=w.version,o.memory.textures++),De){le.__webglFramebuffer=[];for(let V=0;V<6;V++)if(w.mipmaps.length>0){le.__webglFramebuffer[V]=[];for(let G=0;G<w.mipmaps.length;G++)le.__webglFramebuffer[V][G]=i.createFramebuffer()}else le.__webglFramebuffer[V]=i.createFramebuffer()}else{if(w.mipmaps.length>0){le.__webglFramebuffer=[];for(let V=0;V<w.mipmaps.length;V++)le.__webglFramebuffer[V]=i.createFramebuffer()}else le.__webglFramebuffer=i.createFramebuffer();if(q)for(let V=0,G=Se.length;V<G;V++){let ee=n.get(Se[V]);ee.__webglTexture===void 0&&(ee.__webglTexture=i.createTexture(),o.memory.textures++)}if(B.samples>0&&Pe(B)===!1){le.__webglMultisampledFramebuffer=i.createFramebuffer(),le.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,le.__webglMultisampledFramebuffer);for(let V=0;V<Se.length;V++){let G=Se[V];le.__webglColorRenderbuffer[V]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,le.__webglColorRenderbuffer[V]);let ee=r.convert(G.format,G.colorSpace),N=r.convert(G.type),ne=A(G.internalFormat,ee,N,G.normalized,G.colorSpace,B.isXRRenderTarget===!0),j=ut(B);i.renderbufferStorageMultisample(i.RENDERBUFFER,j,ne,B.width,B.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+V,i.RENDERBUFFER,le.__webglColorRenderbuffer[V])}i.bindRenderbuffer(i.RENDERBUFFER,null),B.depthBuffer&&(le.__webglDepthRenderbuffer=i.createRenderbuffer(),Ze(le.__webglDepthRenderbuffer,B,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(De){t.bindTexture(i.TEXTURE_CUBE_MAP,we.__webglTexture),rt(i.TEXTURE_CUBE_MAP,w);for(let V=0;V<6;V++)if(w.mipmaps.length>0)for(let G=0;G<w.mipmaps.length;G++)Te(le.__webglFramebuffer[V][G],B,w,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+V,G);else Te(le.__webglFramebuffer[V],B,w,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+V,0);M(w)?_(i.TEXTURE_CUBE_MAP):w.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,w.mipmaps.length-1),t.unbindTexture()}else if(q){for(let V=0,G=Se.length;V<G;V++){let ee=Se[V],N=n.get(ee),ne=i.TEXTURE_2D;(B.isWebGL3DRenderTarget||B.isWebGLArrayRenderTarget)&&(ne=B.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(ne,N.__webglTexture),rt(ne,ee),Te(le.__webglFramebuffer,B,ee,i.COLOR_ATTACHMENT0+V,ne,0),M(ee)&&_(ne)}t.unbindTexture()}else{let V=i.TEXTURE_2D;if((B.isWebGL3DRenderTarget||B.isWebGLArrayRenderTarget)&&(V=B.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(V,we.__webglTexture),rt(V,w),w.mipmaps.length>0)for(let G=0;G<w.mipmaps.length;G++)Te(le.__webglFramebuffer[G],B,w,i.COLOR_ATTACHMENT0,V,G);else Te(le.__webglFramebuffer,B,w,i.COLOR_ATTACHMENT0,V,0);M(w)?_(V):w.mipmaps.length>0&&i.texParameteri(V,i.TEXTURE_MAX_LEVEL,w.mipmaps.length-1),t.unbindTexture()}B.depthBuffer&&Ke(B)}function W(B){let w=B.textures;for(let le=0,we=w.length;le<we;le++){let Se=w[le];if(M(Se)&&Se.mipmapsAutoUpdate===!0){let De=T(B),q=n.get(Se).__webglTexture;t.bindTexture(De,q),_(De),t.unbindTexture()}}}let St=[];function tt(B){if(B.samples>0){if(Pe(B)===!1){let w=B.textures,le=B.width,we=B.height,Se=i.COLOR_BUFFER_BIT,De=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,q=n.get(B),V=w.length>1;if(V)for(let ee=0;ee<w.length;ee++)t.bindFramebuffer(i.FRAMEBUFFER,q.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,q.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,q.__webglMultisampledFramebuffer),B.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglFramebuffer);for(let ee=0;ee<w.length;ee++){if(B.resolveDepthBuffer&&(B.depthBuffer&&(Se|=i.DEPTH_BUFFER_BIT),B.stencilBuffer&&B.resolveStencilBuffer&&(Se|=i.STENCIL_BUFFER_BIT)),V){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,q.__webglColorRenderbuffer[ee]);let N=n.get(w[ee]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,N,0)}i.blitFramebuffer(0,0,le,we,0,0,le,we,Se,i.NEAREST),l===!0&&(St.length=0,St.push(i.COLOR_ATTACHMENT0+ee),B.depthBuffer&&B.storeMultisampledDepthBuffer===!1&&St.push(De),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,St))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),V)for(let ee=0;ee<w.length;ee++){t.bindFramebuffer(i.FRAMEBUFFER,q.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.RENDERBUFFER,q.__webglColorRenderbuffer[ee]);let N=n.get(w[ee]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,q.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.TEXTURE_2D,N,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglMultisampledFramebuffer)}else if(B.depthBuffer&&B.storeMultisampledDepthBuffer===!1&&l){let w=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[w])}}}function ut(B){return Math.min(s.maxSamples,B.samples)}function Pe(B){let w=n.get(B);return B.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&w.__useRenderToTexture!==!1}function wt(B){let w=o.render.frame;h.get(B)!==w&&(h.set(B,w),B.update())}function Xe(B,w){let le=B.colorSpace,we=B.format,Se=B.type;return B.isCompressedTexture===!0||B.isVideoTexture===!0||le!==hi&&le!==Os&&(Bt.getTransfer(le)===sn?(we!==gi||Se!==ri)&&vt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Tt("WebGLTextures: Unsupported texture color space:",le)),w}function ot(B){return typeof HTMLImageElement<"u"&&B instanceof HTMLImageElement?(c.width=B.naturalWidth||B.width,c.height=B.naturalHeight||B.height):typeof VideoFrame<"u"&&B instanceof VideoFrame?(c.width=B.displayWidth,c.height=B.displayHeight):(c.width=B.width,c.height=B.height),c}this.allocateTextureUnit=Be,this.resetTextureUnits=ve,this.getTextureUnits=fe,this.setTextureUnits=_e,this.setTexture2D=Ae,this.setTexture2DArray=Le,this.setTexture3D=Ge,this.setTextureCube=Ce,this.rebindTextures=pt,this.setupRenderTarget=je,this.updateRenderTargetMipmap=W,this.updateMultisampleRenderTarget=tt,this.setupDepthRenderbuffer=Ke,this.setupFrameBufferTexture=Te,this.useMultisampledRTT=Pe,this.dispose=X}function OM(i,e){function t(n,s=Os){let r,o=Bt.getTransfer(s);if(n===ri)return i.UNSIGNED_BYTE;if(n===wc)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Ac)return i.UNSIGNED_SHORT_5_5_5_1;if(n===ku)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Gu)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===zu)return i.BYTE;if(n===Hu)return i.SHORT;if(n===_o)return i.UNSIGNED_SHORT;if(n===Tc)return i.INT;if(n===qi)return i.UNSIGNED_INT;if(n===bi)return i.FLOAT;if(n===Bn)return i.HALF_FLOAT;if(n===Vu)return i.ALPHA;if(n===Wu)return i.RGB;if(n===gi)return i.RGBA;if(n===Es)return i.DEPTH_COMPONENT;if(n===Yi)return i.DEPTH_STENCIL;if(n===Rc)return i.RED;if(n===Cc)return i.RED_INTEGER;if(n===nr)return i.RG;if(n===Pc)return i.RG_INTEGER;if(n===Ic)return i.RGBA_INTEGER;if(n===Ga||n===Va||n===Wa||n===Xa)if(o===sn)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Ga)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Va)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Wa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Xa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Ga)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Va)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Wa)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Xa)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Lc||n===Dc||n===Nc||n===Uc)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Lc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Dc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Nc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Uc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Fc||n===Oc||n===Bc||n===zc||n===Hc||n===qa||n===kc)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Fc||n===Oc)return o===sn?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Bc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===zc)return r.COMPRESSED_R11_EAC;if(n===Hc)return r.COMPRESSED_SIGNED_R11_EAC;if(n===qa)return r.COMPRESSED_RG11_EAC;if(n===kc)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Gc||n===Vc||n===Wc||n===Xc||n===qc||n===Yc||n===Kc||n===$c||n===Zc||n===Jc||n===jc||n===Qc||n===eh||n===th)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Gc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Vc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Wc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Xc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===qc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Yc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Kc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===$c)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Zc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Jc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===jc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Qc)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===eh)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===th)return o===sn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===nh||n===ih||n===sh)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===nh)return o===sn?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===ih)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===sh)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===rh||n===oh||n===Ya||n===ah)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===rh)return r.COMPRESSED_RED_RGTC1_EXT;if(n===oh)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ya)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===ah)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Fs?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}function kM(i,e){function t(g,f){g.matrixAutoUpdate===!0&&g.updateMatrix(),f.value.copy(g.matrix)}function n(g,f){f.color.getRGB(g.fogColor.value,nd(i)),f.isFog?(g.fogNear.value=f.near,g.fogFar.value=f.far):f.isFogExp2&&(g.fogDensity.value=f.density)}function s(g,f,v,M,_){f.isNodeMaterial?f.uniformsNeedUpdate=!1:f.isMeshBasicMaterial?r(g,f):f.isMeshLambertMaterial?(r(g,f),f.envMap&&(g.envMapIntensity.value=f.envMapIntensity)):f.isMeshToonMaterial?(r(g,f),u(g,f)):f.isMeshPhongMaterial?(r(g,f),h(g,f),f.envMap&&(g.envMapIntensity.value=f.envMapIntensity)):f.isMeshStandardMaterial?(r(g,f),d(g,f),f.isMeshPhysicalMaterial&&p(g,f,_)):f.isMeshMatcapMaterial?(r(g,f),m(g,f)):f.isMeshDepthMaterial?r(g,f):f.isMeshDistanceMaterial?(r(g,f),S(g,f)):f.isMeshNormalMaterial?r(g,f):f.isLineBasicMaterial?(o(g,f),f.isLineDashedMaterial&&a(g,f)):f.isPointsMaterial?l(g,f,v,M):f.isSpriteMaterial?c(g,f):f.isShadowMaterial?(g.color.value.copy(f.color),g.opacity.value=f.opacity):f.isShaderMaterial&&(f.uniformsNeedUpdate=!1)}function r(g,f){g.opacity.value=f.opacity,f.color&&g.diffuse.value.copy(f.color),f.emissive&&g.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity),f.map&&(g.map.value=f.map,t(f.map,g.mapTransform)),f.alphaMap&&(g.alphaMap.value=f.alphaMap,t(f.alphaMap,g.alphaMapTransform)),f.bumpMap&&(g.bumpMap.value=f.bumpMap,t(f.bumpMap,g.bumpMapTransform),g.bumpScale.value=f.bumpScale,f.side===Ln&&(g.bumpScale.value*=-1)),f.normalMap&&(g.normalMap.value=f.normalMap,t(f.normalMap,g.normalMapTransform),g.normalScale.value.copy(f.normalScale),f.side===Ln&&g.normalScale.value.negate()),f.displacementMap&&(g.displacementMap.value=f.displacementMap,t(f.displacementMap,g.displacementMapTransform),g.displacementScale.value=f.displacementScale,g.displacementBias.value=f.displacementBias),f.emissiveMap&&(g.emissiveMap.value=f.emissiveMap,t(f.emissiveMap,g.emissiveMapTransform)),f.specularMap&&(g.specularMap.value=f.specularMap,t(f.specularMap,g.specularMapTransform)),f.alphaTest>0&&(g.alphaTest.value=f.alphaTest);let v=e.get(f),M=v.envMap,_=v.envMapRotation;M&&(g.envMap.value=M,g.envMapRotation.value.setFromMatrix4(HM.makeRotationFromEuler(_)).transpose(),M.isCubeTexture&&M.isRenderTargetTexture===!1&&g.envMapRotation.value.premultiply(Um),g.reflectivity.value=f.reflectivity,g.ior.value=f.ior,g.refractionRatio.value=f.refractionRatio),f.lightMap&&(g.lightMap.value=f.lightMap,g.lightMapIntensity.value=f.lightMapIntensity,t(f.lightMap,g.lightMapTransform)),f.aoMap&&(g.aoMap.value=f.aoMap,g.aoMapIntensity.value=f.aoMapIntensity,t(f.aoMap,g.aoMapTransform))}function o(g,f){g.diffuse.value.copy(f.color),g.opacity.value=f.opacity,f.map&&(g.map.value=f.map,t(f.map,g.mapTransform))}function a(g,f){g.dashSize.value=f.dashSize,g.totalSize.value=f.dashSize+f.gapSize,g.scale.value=f.scale}function l(g,f,v,M){g.diffuse.value.copy(f.color),g.opacity.value=f.opacity,g.size.value=f.size*v,g.scale.value=M*.5,f.map&&(g.map.value=f.map,t(f.map,g.uvTransform)),f.alphaMap&&(g.alphaMap.value=f.alphaMap,t(f.alphaMap,g.alphaMapTransform)),f.alphaTest>0&&(g.alphaTest.value=f.alphaTest)}function c(g,f){g.diffuse.value.copy(f.color),g.opacity.value=f.opacity,g.rotation.value=f.rotation,f.map&&(g.map.value=f.map,t(f.map,g.mapTransform)),f.alphaMap&&(g.alphaMap.value=f.alphaMap,t(f.alphaMap,g.alphaMapTransform)),f.alphaTest>0&&(g.alphaTest.value=f.alphaTest)}function h(g,f){g.specular.value.copy(f.specular),g.shininess.value=Math.max(f.shininess,1e-4)}function u(g,f){f.gradientMap&&(g.gradientMap.value=f.gradientMap)}function d(g,f){g.metalness.value=f.metalness,f.metalnessMap&&(g.metalnessMap.value=f.metalnessMap,t(f.metalnessMap,g.metalnessMapTransform)),g.roughness.value=f.roughness,f.roughnessMap&&(g.roughnessMap.value=f.roughnessMap,t(f.roughnessMap,g.roughnessMapTransform)),f.envMap&&(g.envMapIntensity.value=f.envMapIntensity)}function p(g,f,v){g.ior.value=f.ior,f.diffuseRoughness>0&&(g.diffuseRoughness.value=f.diffuseRoughness,f.diffuseRoughnessMap&&(g.diffuseRoughnessMap.value=f.diffuseRoughnessMap,t(f.diffuseRoughnessMap,g.diffuseRoughnessMapTransform))),f.sheen>0&&(g.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen),g.sheenRoughness.value=f.sheenRoughness,f.sheenColorMap&&(g.sheenColorMap.value=f.sheenColorMap,t(f.sheenColorMap,g.sheenColorMapTransform)),f.sheenRoughnessMap&&(g.sheenRoughnessMap.value=f.sheenRoughnessMap,t(f.sheenRoughnessMap,g.sheenRoughnessMapTransform))),f.clearcoat>0&&(g.clearcoat.value=f.clearcoat,g.clearcoatRoughness.value=f.clearcoatRoughness,f.clearcoatMap&&(g.clearcoatMap.value=f.clearcoatMap,t(f.clearcoatMap,g.clearcoatMapTransform)),f.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=f.clearcoatRoughnessMap,t(f.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),f.clearcoatNormalMap&&(g.clearcoatNormalMap.value=f.clearcoatNormalMap,t(f.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(f.clearcoatNormalScale),f.side===Ln&&g.clearcoatNormalScale.value.negate())),f.dispersion>0&&(g.dispersion.value=f.dispersion),f.retroreflectivity>0&&(g.retroreflectivity.value=f.retroreflectivity),f.iridescence>0&&(g.iridescence.value=f.iridescence,g.iridescenceIOR.value=f.iridescenceIOR,g.iridescenceThicknessMinimum.value=f.iridescenceThicknessMinimum,g.iridescenceThicknessMaximum.value=f.iridescenceThicknessMaximum,f.iridescenceMap&&(g.iridescenceMap.value=f.iridescenceMap,t(f.iridescenceMap,g.iridescenceMapTransform)),f.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=f.iridescenceThicknessMap,t(f.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),f.transmission>0&&(g.transmission.value=f.transmission,g.transmissionSamplerMap.value=v.texture,g.transmissionSamplerSize.value.set(v.width,v.height),f.transmissionMap&&(g.transmissionMap.value=f.transmissionMap,t(f.transmissionMap,g.transmissionMapTransform)),g.thickness.value=f.thickness,f.thicknessMap&&(g.thicknessMap.value=f.thicknessMap,t(f.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=f.attenuationDistance,g.attenuationColor.value.copy(f.attenuationColor)),f.anisotropy>0&&(g.anisotropyVector.value.set(f.anisotropy*Math.cos(f.anisotropyRotation),f.anisotropy*Math.sin(f.anisotropyRotation)),f.anisotropyMap&&(g.anisotropyMap.value=f.anisotropyMap,t(f.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=f.specularIntensity,g.specularColor.value.copy(f.specularColor),f.specularColorMap&&(g.specularColorMap.value=f.specularColorMap,t(f.specularColorMap,g.specularColorMapTransform)),f.specularIntensityMap&&(g.specularIntensityMap.value=f.specularIntensityMap,t(f.specularIntensityMap,g.specularIntensityMapTransform))}function m(g,f){f.matcap&&(g.matcap.value=f.matcap)}function S(g,f){let v=e.get(f).light;g.referencePosition.value.setFromMatrixPosition(v.matrixWorld),g.nearDistance.value=v.shadow.camera.near,g.farDistance.value=v.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function GM(i,e,t,n){let s={},r={};function o(v,M){let _=M.program;n.uniformBlockBinding(v,_,s[v.id])}function a(v,M){let _=s[v.id];_===void 0&&(m(v),_=l(v),s[v.id]=_,v.addEventListener("dispose",g));let T=M.program;n.updateUBOMapping(v,T);let A=e.render.frame;r[v.id]!==A&&(c(v),r[v.id]=A)}function l(v){let M=i.createBuffer(),_=v.__size,T=v.usage;return i.bindBuffer(i.UNIFORM_BUFFER,M),i.bufferData(i.UNIFORM_BUFFER,_,T),i.bindBuffer(i.UNIFORM_BUFFER,null),M}function c(v){let M=s[v.id],_=v.uniforms,T=v.__cache;i.bindBuffer(i.UNIFORM_BUFFER,M);for(let A=0,y=_.length;A<y;A++){let b=_[A];if(Array.isArray(b))for(let L=0,R=b.length;L<R;L++)h(b[L],A,L,T);else h(b,A,0,T)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(v,M,_,T){if(d(v,M,_,T)===!0){let A=v.__offset,y=v.value;if(Array.isArray(y)){let b=0;for(let L=0;L<y.length;L++){let R=y[L],U=S(R,!0);u(R,v.__data,b),b+=U.storage/Float32Array.BYTES_PER_ELEMENT}}else u(y,v.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,A,v.__data)}}function u(v,M,_){typeof v=="number"||typeof v=="boolean"?M[_]=v:v.isMatrix3?(M[_]=v.elements[0],M[_+1]=v.elements[1],M[_+2]=v.elements[2],M[_+3]=0,M[_+4]=v.elements[3],M[_+5]=v.elements[4],M[_+6]=v.elements[5],M[_+7]=0,M[_+8]=v.elements[6],M[_+9]=v.elements[7],M[_+10]=v.elements[8],M[_+11]=0):ArrayBuffer.isView(v)?M.set(v.subarray(0,M.length-_),_):v.toArray(M,_)}function d(v,M,_,T){let A=v.value,y=M+"_"+_;if(Array.isArray(A)){T[y]===void 0&&(T[y]=[]);let b=T[y],L=!1;for(let R=0;R<A.length;R++)p(A[R],b,R)===!0&&(L=!0);return L}return p(A,T,y)}function p(v,M,_){if(M[_]===void 0)return typeof v=="number"||typeof v=="boolean"?M[_]=v:ArrayBuffer.isView(v)?M[_]=v.slice():M[_]=v.clone(),!0;{let T=M[_];if(typeof v=="number"||typeof v=="boolean"){if(T!==v)return M[_]=v,!0}else{if(ArrayBuffer.isView(v))return!0;if(T.equals(v)===!1)return T.copy(v),!0}}return!1}function m(v){let M=v.uniforms,_=0,T=16;for(let y=0,b=M.length;y<b;y++){let L=Array.isArray(M[y])?M[y]:[M[y]];for(let R=0,U=L.length;R<U;R++){let I=L[R],k=Array.isArray(I.value)?I.value:[I.value],O=Array.isArray(M[y])||Array.isArray(I.value),X=_;for(let Z=0,ye=k.length;Z<ye;Z++){let re=k[Z],ve=S(re,O),fe=_%T,_e=fe%ve.boundary,Be=fe+_e;_+=_e,Be!==0&&T-Be<ve.storage&&(_+=T-Be),Z===0&&(X=_),_+=ve.storage}let te=I.type==="int"?Int32Array:I.type==="uint"?Uint32Array:Float32Array;I.__data=new te((_-X)/Float32Array.BYTES_PER_ELEMENT),I.__offset=X}}let A=_%T;return A>0&&(_+=T-A),v.__size=_,v.__cache={},this}function S(v,M){let _={boundary:0,storage:0};return typeof v=="number"||typeof v=="boolean"?(_.boundary=4,_.storage=4):v.isVector2?(_.boundary=8,_.storage=8):v.isVector3||v.isColor?(_.boundary=16,_.storage=12):v.isVector4?(_.boundary=16,_.storage=16):v.isMatrix3?(_.boundary=16,_.storage=48):v.isMatrix4?(_.boundary=16,_.storage=64):v.isTexture?vt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(v)?(_.boundary=16,_.storage=v.byteLength):vt("WebGLRenderer: Unsupported uniform value type.",v),M===!0&&(_.boundary=16,_.storage=Math.ceil(_.storage/16)*16),_}function g(v){let M=v.target;M.removeEventListener("dispose",g),i.deleteBuffer(s[M.id]),delete s[M.id],delete r[M.id]}function f(){for(let v in s)i.deleteBuffer(s[v]);s={},r={}}return{bind:o,update:a,dispose:f}}function WM(){return ls===null&&(ls=new ns(VM,16,16,nr,Bn),ls.name="DFG_LUT",ls.minFilter=Hn,ls.magFilter=Hn,ls.wrapS=Ai,ls.wrapT=Ai,ls.generateMipmaps=!1,ls.needsUpdate=!0),ls}var ax,lx,cx,hx,ux,dx,fx,px,mx,gx,xx,vx,yx,_x,Mx,Sx,bx,Ex,Tx,wx,Ax,Rx,Cx,Px,Ix,Lx,Dx,Nx,Ux,Fx,Ox,Bx,zx,Hx,kx,Gx,Vx,Wx,Xx,qx,Yx,Kx,$x,Zx,Jx,jx,Qx,ev,tv,nv,iv,sv,rv,ov,av,lv,cv,hv,uv,dv,fv,pv,mv,gv,xv,vv,yv,_v,Mv,Sv,bv,Ev,Tv,wv,Av,Rv,Cv,Pv,Iv,Lv,Dv,Nv,Uv,Fv,Ov,Bv,zv,Hv,kv,Gv,Vv,Wv,Xv,qv,Yv,Kv,$v,Zv,Jv,jv,Qv,ey,ty,ny,iy,sy,ry,oy,ay,ly,cy,hy,uy,dy,fy,py,my,gy,xy,vy,yy,_y,My,Sy,by,Ey,Ty,wy,Ay,Ry,Cy,Py,Iy,Ly,Dy,Ny,Uy,Fy,Oy,By,zy,zt,Je,cs,hh,Hy,wm,Ja,sm,qy,Yy,Am,Rm,Ky,$y,Zy,Eo,a_,Cm,Pm,Im,Lm,Dm,Nm,lm,cm,hm,um,dm,cd,hd,ud,ad,bo,Z_,J_,mm,tM,uh,aM,cM,uM,fM,mM,vM,fd,pd,wM,PM,IM,LM,DM,Em,$a,ld,BM,zM,md,gd,HM,Um,VM,ls,dh,Tn=Gh(()=>{od();od();ax=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,lx=`#ifdef USE_ALPHAHASH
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
#endif`,cx=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,hx=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,ux=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,dx=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,fx=`#ifdef USE_AOMAP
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
#endif`,px=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,mx=`#ifdef USE_BATCHING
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
#endif`,gx=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,xx=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,vx=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,yx=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,_x=`#ifdef USE_IRIDESCENCE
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
#endif`,Mx=`#ifdef USE_BUMPMAP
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
#endif`,Sx=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,bx=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Ex=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Tx=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,wx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Ax=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Rx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Cx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Px=`#define PI 3.141592653589793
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
} // validated`,Ix=`vec3 transformedNormal = objectNormal;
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
#endif`,Lx=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Dx=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Nx=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Ux=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Fx="gl_FragColor = linearToOutputTexel( gl_FragColor );",Ox=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Bx=`#ifdef USE_ENVMAP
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
#endif`,zx=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Hx=`#ifdef USE_ENVMAP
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
#endif`,kx=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Gx=`#ifdef USE_ENVMAP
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
#endif`,Vx=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Wx=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Xx=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,qx=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Yx=`#ifdef USE_GRADIENTMAP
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
}`,Kx=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,$x=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Zx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Jx=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,jx=`#ifdef USE_ENVMAP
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
#endif`,Qx=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,ev=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,tv=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,nv=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,iv=`PhysicalMaterial material;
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
#endif`,sv=`uniform sampler2D dfgLUT;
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
}`,rv=`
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
#endif`,ov=`#if defined( RE_IndirectDiffuse )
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
#endif`,av=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lv=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,cv=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,hv=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,uv=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,dv=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,fv=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,pv=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,mv=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,gv=`#if defined( USE_POINTS_UV )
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
#endif`,xv=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,vv=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,yv=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,_v=`#if defined( USE_MORPHCOLORS )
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
#endif`,Mv=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Sv=`#ifdef USE_MORPHTARGETS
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
#endif`,bv=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ev=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Tv=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,wv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Av=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Rv=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Cv=`#ifdef USE_NORMALMAP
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
#endif`,Pv=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Iv=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Lv=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Dv=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Nv=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Uv=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Fv=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Ov=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Bv=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,zv=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Hv=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,kv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Gv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Vv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Wv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Xv=`float getShadowMask() {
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
}`,qv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Yv=`#ifdef USE_SKINNING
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
#endif`,Kv=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,$v=`#ifdef USE_SKINNING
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
#endif`,Zv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Jv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,jv=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Qv=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,ey=`#ifdef USE_TRANSMISSION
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
#endif`,ty=`#ifdef USE_TRANSMISSION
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
#endif`,ny=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,iy=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,sy=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ry=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,oy=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,ay=`uniform sampler2D t2D;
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
}`,ly=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cy=`uniform float backgroundBlurriness;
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
}`,hy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,uy=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,dy=`#include <common>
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
}`,fy=`#if DEPTH_PACKING == 3200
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
}`,py=`#define DISTANCE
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
}`,my=`#define DISTANCE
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
}`,gy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,xy=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,vy=`uniform float scale;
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
}`,yy=`uniform vec3 diffuse;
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
}`,_y=`#include <common>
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
}`,My=`uniform vec3 diffuse;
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
}`,Sy=`#define LAMBERT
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
}`,by=`#define LAMBERT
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
}`,Ey=`#define MATCAP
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
}`,Ty=`#define MATCAP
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
}`,wy=`#define NORMAL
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
}`,Ay=`#define NORMAL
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
}`,Ry=`#define PHONG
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
}`,Cy=`#define PHONG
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
}`,Py=`#define STANDARD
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
}`,Iy=`#define STANDARD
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
}`,Ly=`#define TOON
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
}`,Dy=`#define TOON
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
}`,Ny=`uniform float size;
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
}`,Uy=`uniform vec3 diffuse;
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
}`,Fy=`#include <common>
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
}`,Oy=`uniform vec3 color;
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
}`,By=`uniform float rotation;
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
}`,zy=`uniform vec3 diffuse;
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
}`,zt={alphahash_fragment:ax,alphahash_pars_fragment:lx,alphamap_fragment:cx,alphamap_pars_fragment:hx,alphatest_fragment:ux,alphatest_pars_fragment:dx,aomap_fragment:fx,aomap_pars_fragment:px,batching_pars_vertex:mx,batching_vertex:gx,begin_vertex:xx,beginnormal_vertex:vx,bsdfs:yx,iridescence_fragment:_x,bumpmap_pars_fragment:Mx,clipping_planes_fragment:Sx,clipping_planes_pars_fragment:bx,clipping_planes_pars_vertex:Ex,clipping_planes_vertex:Tx,color_fragment:wx,color_pars_fragment:Ax,color_pars_vertex:Rx,color_vertex:Cx,common:Px,defaultnormal_vertex:Ix,displacementmap_pars_vertex:Lx,displacementmap_vertex:Dx,emissivemap_fragment:Nx,emissivemap_pars_fragment:Ux,colorspace_fragment:Fx,colorspace_pars_fragment:Ox,envmap_fragment:Bx,envmap_common_pars_fragment:zx,envmap_pars_fragment:Hx,envmap_pars_vertex:kx,envmap_physical_pars_fragment:jx,envmap_vertex:Gx,fog_vertex:Vx,fog_pars_vertex:Wx,fog_fragment:Xx,fog_pars_fragment:qx,gradientmap_pars_fragment:Yx,lightmap_pars_fragment:Kx,lights_lambert_fragment:$x,lights_lambert_pars_fragment:Zx,lights_pars_begin:Jx,lights_toon_fragment:Qx,lights_toon_pars_fragment:ev,lights_phong_fragment:tv,lights_phong_pars_fragment:nv,lights_physical_fragment:iv,lights_physical_pars_fragment:sv,lights_fragment_begin:rv,lights_fragment_maps:ov,lights_fragment_end:av,lightprobes_pars_fragment:lv,logdepthbuf_fragment:cv,logdepthbuf_pars_fragment:hv,logdepthbuf_pars_vertex:uv,logdepthbuf_vertex:dv,map_fragment:fv,map_pars_fragment:pv,map_particle_fragment:mv,map_particle_pars_fragment:gv,metalnessmap_fragment:xv,metalnessmap_pars_fragment:vv,morphinstance_vertex:yv,morphcolor_vertex:_v,morphnormal_vertex:Mv,morphtarget_pars_vertex:Sv,morphtarget_vertex:bv,normal_fragment_begin:Ev,normal_fragment_maps:Tv,normal_pars_fragment:wv,normal_pars_vertex:Av,normal_vertex:Rv,normalmap_pars_fragment:Cv,clearcoat_normal_fragment_begin:Pv,clearcoat_normal_fragment_maps:Iv,clearcoat_pars_fragment:Lv,iridescence_pars_fragment:Dv,opaque_fragment:Nv,packing:Uv,premultiplied_alpha_fragment:Fv,project_vertex:Ov,dithering_fragment:Bv,dithering_pars_fragment:zv,roughnessmap_fragment:Hv,roughnessmap_pars_fragment:kv,shadowmap_pars_fragment:Gv,shadowmap_pars_vertex:Vv,shadowmap_vertex:Wv,shadowmask_pars_fragment:Xv,skinbase_vertex:qv,skinning_pars_vertex:Yv,skinning_vertex:Kv,skinnormal_vertex:$v,specularmap_fragment:Zv,specularmap_pars_fragment:Jv,tonemapping_fragment:jv,tonemapping_pars_fragment:Qv,transmission_fragment:ey,transmission_pars_fragment:ty,uv_pars_fragment:ny,uv_pars_vertex:iy,uv_vertex:sy,worldpos_vertex:ry,background_vert:oy,background_frag:ay,backgroundCube_vert:ly,backgroundCube_frag:cy,cube_vert:hy,cube_frag:uy,depth_vert:dy,depth_frag:fy,distance_vert:py,distance_frag:my,equirect_vert:gy,equirect_frag:xy,linedashed_vert:vy,linedashed_frag:yy,meshbasic_vert:_y,meshbasic_frag:My,meshlambert_vert:Sy,meshlambert_frag:by,meshmatcap_vert:Ey,meshmatcap_frag:Ty,meshnormal_vert:wy,meshnormal_frag:Ay,meshphong_vert:Ry,meshphong_frag:Cy,meshphysical_vert:Py,meshphysical_frag:Iy,meshtoon_vert:Ly,meshtoon_frag:Dy,points_vert:Ny,points_frag:Uy,shadow_vert:Fy,shadow_frag:Oy,sprite_vert:By,sprite_frag:zy},Je={common:{diffuse:{value:new $e(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new It},alphaMap:{value:null},alphaMapTransform:{value:new It},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new It}},envmap:{envMap:{value:null},envMapRotation:{value:new It},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new It}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new It}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new It},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new It},normalScale:{value:new Re(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new It},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new It}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new It}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new It}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new $e(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new $e(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new It},alphaTest:{value:0},uvTransform:{value:new It}},sprite:{diffuse:{value:new $e(16777215)},opacity:{value:1},center:{value:new Re(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new It},alphaMap:{value:null},alphaMapTransform:{value:new It},alphaTest:{value:0}}},cs={basic:{uniforms:oi([Je.common,Je.specularmap,Je.envmap,Je.aomap,Je.lightmap,Je.fog]),vertexShader:zt.meshbasic_vert,fragmentShader:zt.meshbasic_frag},lambert:{uniforms:oi([Je.common,Je.specularmap,Je.envmap,Je.aomap,Je.lightmap,Je.emissivemap,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.fog,Je.lights,{emissive:{value:new $e(0)},envMapIntensity:{value:1}}]),vertexShader:zt.meshlambert_vert,fragmentShader:zt.meshlambert_frag},phong:{uniforms:oi([Je.common,Je.specularmap,Je.envmap,Je.aomap,Je.lightmap,Je.emissivemap,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.fog,Je.lights,{emissive:{value:new $e(0)},specular:{value:new $e(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:zt.meshphong_vert,fragmentShader:zt.meshphong_frag},standard:{uniforms:oi([Je.common,Je.envmap,Je.aomap,Je.lightmap,Je.emissivemap,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.roughnessmap,Je.metalnessmap,Je.fog,Je.lights,{emissive:{value:new $e(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag},toon:{uniforms:oi([Je.common,Je.aomap,Je.lightmap,Je.emissivemap,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.gradientmap,Je.fog,Je.lights,{emissive:{value:new $e(0)}}]),vertexShader:zt.meshtoon_vert,fragmentShader:zt.meshtoon_frag},matcap:{uniforms:oi([Je.common,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.fog,{matcap:{value:null}}]),vertexShader:zt.meshmatcap_vert,fragmentShader:zt.meshmatcap_frag},points:{uniforms:oi([Je.points,Je.fog]),vertexShader:zt.points_vert,fragmentShader:zt.points_frag},dashed:{uniforms:oi([Je.common,Je.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:zt.linedashed_vert,fragmentShader:zt.linedashed_frag},depth:{uniforms:oi([Je.common,Je.displacementmap]),vertexShader:zt.depth_vert,fragmentShader:zt.depth_frag},normal:{uniforms:oi([Je.common,Je.bumpmap,Je.normalmap,Je.displacementmap,{opacity:{value:1}}]),vertexShader:zt.meshnormal_vert,fragmentShader:zt.meshnormal_frag},sprite:{uniforms:oi([Je.sprite,Je.fog]),vertexShader:zt.sprite_vert,fragmentShader:zt.sprite_frag},background:{uniforms:{uvTransform:{value:new It},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:zt.background_vert,fragmentShader:zt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new It}},vertexShader:zt.backgroundCube_vert,fragmentShader:zt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:zt.cube_vert,fragmentShader:zt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:zt.equirect_vert,fragmentShader:zt.equirect_frag},distance:{uniforms:oi([Je.common,Je.displacementmap,{referencePosition:{value:new F},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:zt.distance_vert,fragmentShader:zt.distance_frag},shadow:{uniforms:oi([Je.lights,Je.fog,{color:{value:new $e(0)},opacity:{value:1}}]),vertexShader:zt.shadow_vert,fragmentShader:zt.shadow_frag}};cs.physical={uniforms:oi([cs.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new It},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new It},clearcoatNormalScale:{value:new Re(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new It},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new It},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new It},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new It},sheen:{value:0},sheenColor:{value:new $e(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new It},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new It},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new It},transmissionSamplerSize:{value:new Re},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new It},attenuationDistance:{value:0},attenuationColor:{value:new $e(0)},specularColor:{value:new $e(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new It},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new It},anisotropyVector:{value:new Re},anisotropyMap:{value:null},anisotropyMapTransform:{value:new It}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag};hh={r:0,b:0,g:0},Hy=new lt,wm=new It;wm.set(-1,0,0,0,1,0,0,0,1);Ja=class extends In{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new ua(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new _t(5,5,5),r=new un({name:"CubemapFromEquirect",uniforms:wr(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ln,blending:ei});r.uniforms.tEquirect.value=t;let o=new ge(s,r),a=t.minFilter;return t.minFilter===Li&&(t.minFilter=Hn),new mo(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,n,s);e.setRenderTarget(r)}},sm=256,qy=3,Yy=20,Am=256,Rm=16,Ky=3,$y=new F,Zy=new $e,Eo=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new mo(1,10,null),this._boxMesh=new ge(new _t(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:o=256,position:a=$y}=r,l=this._renderer;this._setSize(o);let c=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let u=l.autoClear,d=l.autoClearColor,p=l.autoClearDepth,m=l.autoClearStencil,S=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,S===null&&(e.background=l.getClearColor(Zy));let g=new mo(n,s,h);return g.position.copy(a),g.update(l,e),l.autoClear=u,l.autoClearColor=d,l.autoClearDepth=p,l.autoClearStencil=m,e.background=S,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=am(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=om(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(sm,ju(e))}_fromTexture(e,t){e.mapping===Er||e.mapping===vo?this._setSize(e.image.length===0?sm:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=rm(e,!1,!1),n=Math.log2(e)-qy;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=rm(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let o=e.width>>t;e.viewport.set(0,0,o,o),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===Er||e.mapping===vo?(this._cubemapMaterial===null&&(this._cubemapMaterial=am()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=om()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=Jy(),this._integrationMaterial=jy());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/Rm);for(let o=0;o<=n;o++){let a=i.lodToRoughness(o,n);if(o>n-Ky)r.roughness.value=a,this._renderCube(e,o,this._integrationMaterial);else{let l=a>0?Math.log2(t)+.5*Math.log2(6/(Am*Math.pow(a,4)))+.5:0;s.roughness.value=a,s.lodBias.value=l,this._renderCube(e,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Qy());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};a_={[Fa]:"LINEAR_TONE_MAPPING",[Oa]:"REINHARD_TONE_MAPPING",[Ba]:"CINEON_TONE_MAPPING",[br]:"ACES_FILMIC_TONE_MAPPING",[Ha]:"AGX_TONE_MAPPING",[ka]:"NEUTRAL_TONE_MAPPING",[za]:"CUSTOM_TONE_MAPPING"};Cm=new qn,Pm=new Wi(1,1),Im=new da(1),Lm=new ia,Dm=new Ql,Nm=new ua,lm=[],cm=[],hm=new Float32Array(16),um=new Float32Array(9),dm=new Float32Array(4);cd=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=R_(t.type)}},hd=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=K_(t.type)}},ud=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(e,t[a.id],n)}}},ad=/(\w+)(\])?(\[|\.)?/g;bo=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let o=0;o<n;++o){let a=e.getActiveUniform(t,o),l=e.getUniformLocation(t,a.name);$_(a,l,this)}let s=[],r=[];for(let o of this.seq)o.type===e.SAMPLER_2D_SHADOW||o.type===e.SAMPLER_CUBE_SHADOW||o.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(o):r.push(o);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,o=t.length;r!==o;++r){let a=t[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let o=e[s];o.id in t&&n.push(o)}return n}};Z_=37297,J_=0;mm=new It;tM={[Fa]:"Linear",[Oa]:"Reinhard",[Ba]:"Cineon",[br]:"ACESFilmic",[Ha]:"AgX",[ka]:"Neutral",[za]:"Custom"};uh=new F;aM=/^[ \t]*#include +<([\w\d./]+)>/gm;cM=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;uM={[Mr]:"SHADOWMAP_TYPE_PCF",[go]:"SHADOWMAP_TYPE_VSM"};fM={[vo]:"ENVMAP_MODE_REFRACTION"};mM={[Mc]:"ENVMAP_BLENDING_MULTIPLY",[Np]:"ENVMAP_BLENDING_MIX",[Up]:"ENVMAP_BLENDING_ADD"};vM=0,fd=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new pd(e),t.set(e,n)),n}},pd=class{constructor(e){this.id=vM++,this.code=e,this.usedTimes=0}};wM=0;PM=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,IM=`uniform sampler2D shadow_pass;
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
}`,LM=[new F(1,0,0),new F(-1,0,0),new F(0,1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1)],DM=[new F(0,-1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1),new F(0,-1,0),new F(0,-1,0)],Em=new lt,$a=new F,ld=new F;BM=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,zM=`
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

}`,md=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new fa(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new un({vertexShader:BM,fragmentShader:zM,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new ge(new $t(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},gd=class extends es{constructor(e,t){super();let n=this,s=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,u=null,d=null,p=null,m=null,S=typeof XRWebGLBinding<"u",g=new md,f={},v=t.getContextAttributes(),M=null,_=null,T=[],A=[],y=new Re,b=null,L=null,R=new Wn;R.viewport=new ln;let U=new Wn;U.viewport=new ln;let I=[R,U],k=new vc,O=null,X=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(de){let Ae=T[de];return Ae===void 0&&(Ae=new ro,T[de]=Ae),Ae.getTargetRaySpace()},this.getControllerGrip=function(de){let Ae=T[de];return Ae===void 0&&(Ae=new ro,T[de]=Ae),Ae.getGripSpace()},this.getHand=function(de){let Ae=T[de];return Ae===void 0&&(Ae=new ro,T[de]=Ae),Ae.getHandSpace()};function te(de){let Ae=A.indexOf(de.inputSource);if(Ae===-1)return;let Le=T[Ae];Le!==void 0&&(Le.update(de.inputSource,de.frame,c||o),Le.dispatchEvent({type:de.type,data:de.inputSource}))}function Z(){s.removeEventListener("select",te),s.removeEventListener("selectstart",te),s.removeEventListener("selectend",te),s.removeEventListener("squeeze",te),s.removeEventListener("squeezestart",te),s.removeEventListener("squeezeend",te),s.removeEventListener("end",Z),s.removeEventListener("inputsourceschange",ye);for(let de=0;de<T.length;de++){let Ae=A[de];Ae!==null&&(A[de]=null,T[de].disconnect(Ae))}O=null,X=null,g.reset();for(let de in f)delete f[de];if(e.setRenderTarget(M),p=null,d=null,u=null,s=null,_=null,Be.stop(),n.isPresenting=!1,e.setPixelRatio(b),e.setSize(y.width,y.height,!1),L!==null){let de=L.camera;de.fov=L.fov,de.zoom=L.zoom,de.updateProjectionMatrix(),L=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(de){r=de,n.isPresenting===!0&&vt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(de){a=de,n.isPresenting===!0&&vt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(de){c=de},this.getBaseLayer=function(){return d!==null?d:p},this.getBinding=function(){return u===null&&S&&(u=new XRWebGLBinding(s,t)),u},this.getFrame=function(){return m},this.getSession=function(){return s},this.setSession=async function(de){if(s=de,s!==null){if(M=e.getRenderTarget(),s.addEventListener("select",te),s.addEventListener("selectstart",te),s.addEventListener("selectend",te),s.addEventListener("squeeze",te),s.addEventListener("squeezestart",te),s.addEventListener("squeezeend",te),s.addEventListener("end",Z),s.addEventListener("inputsourceschange",ye),v.xrCompatible!==!0&&await t.makeXRCompatible(),b=e.getPixelRatio(),e.getSize(y),S&&"createProjectionLayer"in XRWebGLBinding.prototype){let Le=null,Ge=null,Ce=null;v.depth&&(Ce=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Le=v.stencil?Yi:Es,Ge=v.stencil?Fs:qi);let Ue={colorFormat:t.RGBA8,depthFormat:Ce,scaleFactor:r};u=this.getBinding(),d=u.createProjectionLayer(Ue),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),_=new In(d.textureWidth,d.textureHeight,{format:gi,type:ri,depthTexture:new Wi(d.textureWidth,d.textureHeight,Ge,void 0,void 0,void 0,void 0,void 0,void 0,Le),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let Le={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:r};p=new XRWebGLLayer(s,t,Le),s.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),_=new In(p.framebufferWidth,p.framebufferHeight,{format:gi,type:ri,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}_.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),Be.setContext(s),Be.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function ye(de){for(let Ae=0;Ae<de.removed.length;Ae++){let Le=de.removed[Ae],Ge=A.indexOf(Le);Ge>=0&&(A[Ge]=null,T[Ge].disconnect(Le))}for(let Ae=0;Ae<de.added.length;Ae++){let Le=de.added[Ae],Ge=A.indexOf(Le);if(Ge===-1){for(let Ue=0;Ue<T.length;Ue++)if(Ue>=A.length){A.push(Le),Ge=Ue;break}else if(A[Ue]===null){A[Ue]=Le,Ge=Ue;break}if(Ge===-1)break}let Ce=T[Ge];Ce&&Ce.connect(Le)}}function re(de,Ae){Ae===null?de.matrixWorld.copy(de.matrix):de.matrixWorld.multiplyMatrices(Ae.matrixWorld,de.matrix),de.matrixWorldInverse.copy(de.matrixWorld).invert()}this.updateCamera=function(de){if(s===null)return;let Ae=de.near,Le=de.far;g.texture!==null&&(g.depthNear>0&&(Ae=g.depthNear),g.depthFar>0&&(Le=g.depthFar)),k.near=U.near=R.near=Ae,k.far=U.far=R.far=Le,(O!==k.near||X!==k.far)&&(s.updateRenderState({depthNear:k.near,depthFar:k.far}),O=k.near,X=k.far),k.layers.mask=de.layers.mask|6,R.layers.mask=k.layers.mask&-5,U.layers.mask=k.layers.mask&-3;let Ge=de.parent,Ce=k.cameras;re(k,Ge);for(let Ue=0;Ue<Ce.length;Ue++)re(Ce[Ue],Ge);k.projectionMatrix.copy(R.projectionMatrix),k.projectionMatrixInverse.copy(R.projectionMatrixInverse),L===null&&de.isPerspectiveCamera&&(L={camera:de,fov:de.fov,zoom:de.zoom}),ve(de,k,Ge)};function ve(de,Ae,Le){Le===null?de.matrix.copy(Ae.matrixWorld):(de.matrix.copy(Le.matrixWorld),de.matrix.invert(),de.matrix.multiply(Ae.matrixWorld)),de.matrix.decompose(de.position,de.quaternion,de.scale),de.updateMatrixWorld(!0),de.projectionMatrix.copy(Ae.projectionMatrix),de.projectionMatrixInverse.copy(Ae.projectionMatrixInverse),de.isPerspectiveCamera&&(de.fov=fr*2*Math.atan(1/de.projectionMatrix.elements[5]),de.zoom=1)}this.getCamera=function(){return k},this.getFoveation=function(){if(!(d===null&&p===null))return l},this.setFoveation=function(de){l=de,d!==null&&(d.fixedFoveation=de),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=de)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(k)},this.getCameraTexture=function(de){return f[de]};let fe=null;function _e(de,Ae){if(h=Ae.getViewerPose(c||o),m=Ae,h!==null){let Le=h.views;p!==null&&(e.setRenderTargetFramebuffer(_,p.framebuffer),e.setRenderTarget(_));let Ge=!1;Le.length!==k.cameras.length&&(k.cameras.length=0,Ge=!0);for(let We=0;We<Le.length;We++){let rt=Le[We],he=null;if(p!==null)he=p.getViewport(rt);else{let $=u.getViewSubImage(d,rt);he=$.viewport,We===0&&(e.setRenderTargetTextures(_,$.colorTexture,$.depthStencilTexture),e.setRenderTarget(_))}let Y=I[We];Y===void 0&&(Y=new Wn,Y.layers.enable(We),Y.viewport=new ln,I[We]=Y),Y.matrix.fromArray(rt.transform.matrix),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.projectionMatrix.fromArray(rt.projectionMatrix),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert(),Y.viewport.set(he.x,he.y,he.width,he.height),We===0&&(k.matrix.copy(Y.matrix),k.matrix.decompose(k.position,k.quaternion,k.scale)),Ge===!0&&k.cameras.push(Y)}let Ce=s.enabledFeatures;if(Ce&&Ce.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&S){u=n.getBinding();let We=u.getDepthInformation(Le[0]);We&&We.isValid&&We.texture&&g.init(We,s.renderState)}if(Ce&&Ce.includes("camera-access")&&S){e.state.unbindTexture(),u=n.getBinding();for(let We=0;We<Le.length;We++){let rt=Le[We].camera;if(rt){let he=f[rt];he||(he=new fa,f[rt]=he);let Y=u.getCameraImage(rt);he.sourceTexture=Y}}}}for(let Le=0;Le<T.length;Le++){let Ge=A[Le],Ce=T[Le];Ge!==null&&Ce!==void 0&&Ce.update(Ge,Ae,c||o)}fe&&fe(de,Ae),Ae.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:Ae}),m=null}let Be=new Tm;Be.setAnimationLoop(_e),this.setAnimationLoop=function(de){fe=de},this.dispose=function(){}}},HM=new lt,Um=new It;Um.set(-1,0,0,0,1,0,0,0,1);VM=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),ls=null;dh=class{constructor(e={}){let{canvas:t=qp(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:p=ri}=e;this.isWebGLRenderer=!0;let m;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");m=n.getContextAttributes().alpha}else m=o;let S=p,g=new Set([Ic,Pc,Cc]),f=new Set([ri,qi,_o,Fs,wc,Ac]),v=new Uint32Array(4),M=new Int32Array(4),_={textures:[],min:[],max:[],resolution:[]},T=null,A=null,y=[],b=[],L=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=as,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let R=this,U=!1,I=null,k=null,O=null,X=null;this._outputColorSpace=on;let te=0,Z=0,ye=null,re=-1,ve=null,fe=new ln,_e=new ln,Be=null,de=new $e(0),Ae=0,Le=t.width,Ge=t.height,Ce=1,Ue=null,at=null,We=new ln(0,0,Le,Ge),rt=new ln(0,0,Le,Ge),he=!1,Y=new Js,$=new ec,x=!1,Me=!1,Te=new lt,Ze=new F,He=new ln,Ke={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},pt=!1;function je(){return ye===null?Ce:1}let W=n;function St(C,K){return t.getContext(C,K)}let tt,ut,Pe,wt,Xe,ot,B,w,le,we,Se,De,q,V,G,ee,N,ne,j,E,D,z,ue;try{let C={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${yc}`),t.addEventListener("webglcontextlost",be,!1),t.addEventListener("webglcontextrestored",Ee,!1),t.addEventListener("webglcontextcreationerror",pe,!1),W===null){let K="webgl2";if(W=St(K,C),W===null)throw St(K)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}ce()}catch(C){throw t.removeEventListener("webglcontextlost",be,!1),t.removeEventListener("webglcontextrestored",Ee,!1),t.removeEventListener("webglcontextcreationerror",pe,!1),Tt("WebGLRenderer: "+C.message),C}function ce(){tt=new t_(W),tt.init(),D=new OM(W,tt),ut=new Wy(W,tt,e,D),Pe=new UM(W,tt),ut.reversedDepthBuffer&&d&&Pe.buffers.depth.setReversed(!0),k=W.createFramebuffer(),O=W.createFramebuffer(),X=W.createFramebuffer(),wt=new s_(W),Xe=new MM,ot=new FM(W,tt,Pe,Xe,ut,D,wt),B=new e_(R),w=new ox(W),z=new Gy(W,w),le=new n_(W,w,wt,z),we=new o_(W,le,w,z,wt),ne=new r_(W,ut,ot),G=new Xy(Xe),Se=new _M(R,B,tt,ut,z,G),De=new kM(R,Xe),q=new bM,V=new CM(tt),N=new ky(R,B,Pe,we,m,l),ee=new NM(R,we,ut),ue=new GM(W,wt,ut,Pe),j=new Vy(W,tt,wt),E=new i_(W,tt,wt),wt.programs=Se.programs,R.capabilities=ut,R.extensions=tt,R.properties=Xe,R.renderLists=q,R.shadowMap=ee,R.state=Pe,R.info=wt}S!==ri&&(L=new l_(S,t.width,t.height,a,s,r));let oe=new gd(R,W);this.xr=oe,this.getContext=function(){return W},this.getContextAttributes=function(){return W.getContextAttributes()},this.forceContextLoss=function(){let C=tt.get("WEBGL_lose_context");C&&C.loseContext()},this.forceContextRestore=function(){let C=tt.get("WEBGL_lose_context");C&&C.restoreContext()},this.getPixelRatio=function(){return Ce},this.setPixelRatio=function(C){C!==void 0&&(Ce=C,this.setSize(Le,Ge,!1))},this.getSize=function(C){return C.set(Le,Ge)},this.setSize=function(C,K,me=!0){if(oe.isPresenting){vt("WebGLRenderer: Can't change size while VR device is presenting.");return}Le=C,Ge=K,t.width=Math.floor(C*Ce),t.height=Math.floor(K*Ce),me===!0&&(t.style.width=C+"px",t.style.height=K+"px"),L!==null&&L.setSize(t.width,t.height),this.setViewport(0,0,C,K)},this.getDrawingBufferSize=function(C){return C.set(Le*Ce,Ge*Ce).floor()},this.setDrawingBufferSize=function(C,K,me){Le=C,Ge=K,Ce=me,t.width=Math.floor(C*me),t.height=Math.floor(K*me),this.setViewport(0,0,C,K)},this.setEffects=function(C){if(S===ri){Tt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(C){for(let K=0;K<C.length;K++)if(C[K].isOutputPass===!0){vt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}L.setEffects(C||[])},this.getCurrentViewport=function(C){return C.copy(fe)},this.getViewport=function(C){return C.copy(We)},this.setViewport=function(C,K,me,se){C.isVector4?We.set(C.x,C.y,C.z,C.w):We.set(C,K,me,se),Pe.viewport(fe.copy(We).multiplyScalar(je()).round())},this.getScissor=function(C){return C.copy(rt)},this.setScissor=function(C,K,me,se){C.isVector4?rt.set(C.x,C.y,C.z,C.w):rt.set(C,K,me,se),Pe.scissor(_e.copy(rt).multiplyScalar(je()).round())},this.getScissorTest=function(){return he},this.setScissorTest=function(C){Pe.setScissorTest(he=C)},this.setOpaqueSort=function(C){Ue=C},this.setTransparentSort=function(C){at=C},this.getClearColor=function(C){return C.copy(N.getClearColor())},this.setClearColor=function(){N.setClearColor(...arguments)},this.getClearAlpha=function(){return N.getClearAlpha()},this.setClearAlpha=function(){N.setClearAlpha(...arguments)},this.clear=function(C=!0,K=!0,me=!0){let se=0;if(C){let ae=!1;if(ye!==null){let Oe=ye.texture.format;ae=g.has(Oe)}if(ae){let Oe=ye.texture.type,et=f.has(Oe),ke=N.getClearColor(),Ye=N.getClearAlpha(),ct=ke.r,Ct=ke.g,Wt=ke.b;et?(v[0]=ct,v[1]=Ct,v[2]=Wt,v[3]=Ye,W.clearBufferuiv(W.COLOR,0,v)):(M[0]=ct,M[1]=Ct,M[2]=Wt,M[3]=Ye,W.clearBufferiv(W.COLOR,0,M))}else se|=W.COLOR_BUFFER_BIT}K&&(se|=W.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),me&&(se|=W.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),se!==0&&W.clear(se)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(C){C.setRenderer(this),I=C},this.dispose=function(){t.removeEventListener("webglcontextlost",be,!1),t.removeEventListener("webglcontextrestored",Ee,!1),t.removeEventListener("webglcontextcreationerror",pe,!1),N.dispose(),q.dispose(),V.dispose(),ot.dispose(),Xe.dispose(),B.dispose(),we.dispose(),le.dispose(),z.dispose(),ue.dispose(),Se.dispose(),oe.dispose(),oe.removeEventListener("sessionstart",Ve),oe.removeEventListener("sessionend",Qe),mt.stop()};function be(C){C.preventDefault(),na("WebGLRenderer: Context Lost."),U=!0}function Ee(){na("WebGLRenderer: Context Restored."),U=!1;let C=wt.autoReset,K=ee.enabled,me=ee.autoUpdate,se=ee.needsUpdate,ae=ee.type;ce(),wt.autoReset=C,ee.enabled=K,ee.autoUpdate=me,ee.needsUpdate=se,ee.type=ae}function pe(C){Tt("WebGLRenderer: A WebGL context could not be created. Reason: ",C.statusMessage)}function qe(C){let K=C.target;K.removeEventListener("dispose",qe),nt(K)}function nt(C){gt(C),Xe.remove(C)}function gt(C){let K=Xe.get(C).programs;K!==void 0&&(K.forEach(function(me){Se.releaseProgram(me)}),C.isShaderMaterial&&Se.releaseShaderCache(C))}this.renderBufferDirect=function(C,K,me,se,ae,Oe){K===null&&(K=Ke);let et=ae.isMesh&&ae.matrixWorld.determinantAffine()<0,ke=xt(C,K,me,se,ae);Pe.setMaterial(se,et);let Ye=me.index,ct=1;if(se.wireframe===!0){if(Ye=le.getWireframeAttribute(me),Ye===void 0)return;ct=2}let Ct=me.drawRange,Wt=me.attributes.position,st=Ct.start*ct,Ft=(Ct.start+Ct.count)*ct;Oe!==null&&(st=Math.max(st,Oe.start*ct),Ft=Math.min(Ft,(Oe.start+Oe.count)*ct)),Ye!==null?(st=Math.max(st,0),Ft=Math.min(Ft,Ye.count)):Wt!=null&&(st=Math.max(st,0),Ft=Math.min(Ft,Wt.count));let En=Ft-st;if(En<0||En===1/0)return;z.setup(ae,se,ke,me,Ye);let Qt,rn=j;if(Ye!==null&&(Qt=w.get(Ye),rn=E,rn.setIndex(Qt)),ae.isMesh)se.wireframe===!0?(Pe.setLineWidth(se.wireframeLinewidth*je()),rn.setMode(W.LINES)):rn.setMode(W.TRIANGLES);else if(ae.isLine){let Jn=se.linewidth;Jn===void 0&&(Jn=1),Pe.setLineWidth(Jn*je()),ae.isLineSegments?rn.setMode(W.LINES):ae.isLineLoop?rn.setMode(W.LINE_LOOP):rn.setMode(W.LINE_STRIP)}else ae.isPoints?rn.setMode(W.POINTS):ae.isSprite&&rn.setMode(W.TRIANGLES);if(ae.isBatchedMesh)if(tt.get("WEBGL_multi_draw"))rn.renderMultiDraw(ae._multiDrawStarts,ae._multiDrawCounts,ae._multiDrawCount);else{let Jn=ae._multiDrawStarts,ht=ae._multiDrawCounts,jn=ae._multiDrawCount,Yt=Ye?w.get(Ye).bytesPerElement:1,Ti=Xe.get(se).currentProgram.getUniforms();for(let kn=0;kn<jn;kn++)Ti.setValue(W,"_gl_DrawID",kn),rn.render(Jn[kn]/Yt,ht[kn])}else if(ae.isInstancedMesh)rn.renderInstances(st,En,ae.count);else if(me.isInstancedBufferGeometry){let Jn=me._maxInstanceCount!==void 0?me._maxInstanceCount:1/0,ht=Math.min(me.instanceCount,Jn);rn.renderInstances(st,En,ht)}else rn.render(st,En)};function Zt(C,K,me,se){I!==null&&C.isNodeMaterial&&I.setObject(se,C),x===!0&&G.setState(C,me,!1),C.transparent===!0&&C.side===Sn&&C.forceSinglePass===!1?(C.side=Ln,C.needsUpdate=!0,J(C,K,se),C.side=os,C.needsUpdate=!0,J(C,K,se),C.side=Sn):J(C,K,se)}this.compile=function(C,K,me=null){me===null&&(me=C),I!==null&&I.renderStart(C,K,me),A=V.get(me),A.init(K),b.push(A),me.traverseVisible(function(ae){ae.isLight&&ae.layers.test(K.layers)&&(A.pushLight(ae),ae.castShadow&&A.pushShadow(ae))}),C!==me&&C.traverseVisible(function(ae){ae.isLight&&ae.layers.test(K.layers)&&(A.pushLight(ae),ae.castShadow&&A.pushShadow(ae))}),A.setupLights(),I!==null&&I.updateLights(A.state.lightsArray),Me=this.localClippingEnabled,x=G.init(this.clippingPlanes,Me),x===!0&&G.setGlobalState(this.clippingPlanes,K),I!==null&&ee.render(A.state.shadowsArray,me,K);let se=new Set;return C.traverse(function(ae){if(!(ae.isMesh||ae.isPoints||ae.isLine||ae.isSprite))return;let Oe=ae.material;if(Oe)if(Array.isArray(Oe))for(let et=0;et<Oe.length;et++){let ke=Oe[et];Zt(ke,me,K,ae),se.add(ke)}else Zt(Oe,me,K,ae),se.add(Oe)}),A=b.pop(),I!==null&&I.renderEnd(),se},this.compileAsync=function(C,K,me=null){let se=this.compile(C,K,me);return new Promise(ae=>{function Oe(){if(se.forEach(function(et){let Ye=Xe.get(et).currentProgram;(Ye===void 0||Ye.isReady())&&se.delete(et)}),se.size===0){ae(C);return}setTimeout(Oe,10)}tt.get("KHR_parallel_shader_compile")!==null?Oe():setTimeout(Oe,10)})};let ie=null;function Ie(C){ie&&ie(C)}function Ve(){mt.stop()}function Qe(){mt.start()}let mt=new Tm;mt.setAnimationLoop(Ie),typeof self<"u"&&mt.setContext(self),this.setAnimationLoop=function(C){ie=C,oe.setAnimationLoop(C),C===null?mt.stop():mt.start()},oe.addEventListener("sessionstart",Ve),oe.addEventListener("sessionend",Qe),this.render=function(C,K){if(K!==void 0&&K.isCamera!==!0){Tt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(U===!0)return;I!==null&&I.renderStart(C,K);let me=oe.enabled===!0&&oe.isPresenting===!0,se=L!==null&&(ye===null||me)&&L.begin(R,ye);if(C.matrixWorldAutoUpdate===!0&&C.updateMatrixWorld(),K.parent===null&&K.matrixWorldAutoUpdate===!0&&K.updateMatrixWorld(),oe.enabled===!0&&oe.isPresenting===!0&&(L===null||L.isCompositing()===!1)&&(oe.cameraAutoUpdate===!0&&oe.updateCamera(K),K=oe.getCamera()),C.isScene===!0&&C.onBeforeRender(R,C,K,ye),A=V.get(C,b.length),A.init(K),A.state.textureUnits=ot.getTextureUnits(),b.push(A),Te.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse),K.isArrayCamera?$.setFromArrayCamera(K):Y.setFromProjectionMatrix(Te,Ri,K.reversedDepth),Me=this.localClippingEnabled,x=G.init(this.clippingPlanes,Me),T=q.get(C,y.length),T.init(),y.push(T),this.info.render.frame++,oe.enabled===!0&&oe.isPresenting===!0){let et=R.xr.getDepthSensingMesh();et!==null&&Et(et,K,-1/0,R.sortObjects)}Et(C,K,0,R.sortObjects),T.finish(),I!==null&&I.updateLights(A.state.lightsArray),R.sortObjects===!0&&T.sort(Ue,at),pt=oe.enabled===!1||oe.isPresenting===!1||oe.hasDepthSensing()===!1,pt&&N.addToRenderList(T,C),this.info.autoReset===!0&&this.info.reset(),x===!0&&G.beginShadows();let ae=A.state.shadowsArray;if(ee.render(ae,C,K),x===!0&&G.endShadows(),(se&&L.hasRenderPass())===!1){let et=T.opaque,ke=T.transmissive;if(A.setupLights(),K.isArrayCamera){let Ye=K.cameras;if(ke.length>0)for(let ct=0,Ct=Ye.length;ct<Ct;ct++){let Wt=Ye[ct];jt(et,ke,C,Wt)}pt&&N.render(C);for(let ct=0,Ct=Ye.length;ct<Ct;ct++){let Wt=Ye[ct];Lt(T,C,Wt,Wt.viewport)}}else ke.length>0&&jt(et,ke,C,K),pt&&N.render(C),Lt(T,C,K)}ye!==null&&Z===0&&(ot.updateMultisampleRenderTarget(ye),ot.updateRenderTargetMipmap(ye)),se&&L.end(R),C.isScene===!0&&C.onAfterRender(R,C,K),z.resetDefaultState(),re=-1,ve=null,b.pop(),b.length>0?(A=b[b.length-1],ot.setTextureUnits(A.state.textureUnits),x===!0&&G.setGlobalState(R.clippingPlanes,A.state.camera)):A=null,y.pop(),y.length>0?T=y[y.length-1]:T=null,I!==null&&I.renderEnd()};function Et(C,K,me,se){if(C.visible===!1)return;if(C.layers.test(K.layers)){if(C.isGroup)me=C.renderOrder;else if(C.isLOD)C.autoUpdate===!0&&C.update(K);else if(C.isLight)A.pushLight(C),C.castShadow&&A.pushShadow(C);else if(C.isSprite){let et=K.isArrayCamera?$:Y;if(!C.frustumCulled||C.intersectsFrustum(et)){se&&He.setFromMatrixPosition(C.matrixWorld).applyMatrix4(Te);let ke=we.update(C),Ye=C.material;Ye.visible&&T.push(C,ke,Ye,me,He.z,null,K)}}else if(C.isMesh||C.isLine||C.isPoints){let et=K.isArrayCamera?$:Y;if(!C.frustumCulled||C.intersectsFrustum(et)){let ke=we.update(C),Ye=C.material;if(se&&(C.boundingSphere!==void 0?(C.boundingSphere===null&&C.computeBoundingSphere(),He.copy(C.boundingSphere.center)):(ke.boundingSphere===null&&ke.computeBoundingSphere(),He.copy(ke.boundingSphere.center)),He.applyMatrix4(C.matrixWorld).applyMatrix4(Te)),Array.isArray(Ye)){let ct=ke.groups;for(let Ct=0,Wt=ct.length;Ct<Wt;Ct++){let st=ct[Ct],Ft=Ye[st.materialIndex];Ft&&Ft.visible&&T.push(C,ke,Ft,me,He.z,st,K)}}else Ye.visible&&T.push(C,ke,Ye,me,He.z,null,K)}}}let Oe=C.children;for(let et=0,ke=Oe.length;et<ke;et++)Et(Oe[et],K,me,se)}function Lt(C,K,me,se){let{opaque:ae,transmissive:Oe,transparent:et}=C;A.setupLightsView(me),x===!0&&G.setGlobalState(R.clippingPlanes,me),se&&Pe.viewport(fe.copy(se)),ae.length>0&&yt(ae,K,me),Oe.length>0&&yt(Oe,K,me),et.length>0&&yt(et,K,me),Pe.buffers.depth.setTest(!0),Pe.buffers.depth.setMask(!0),Pe.buffers.color.setMask(!0),Pe.setPolygonOffset(!1)}function jt(C,K,me,se){if((me.isScene===!0?me.overrideMaterial:null)!==null)return;if(A.state.transmissionRenderTarget[se.id]===void 0){let st=tt.has("EXT_color_buffer_half_float")||tt.has("EXT_color_buffer_float");A.state.transmissionRenderTarget[se.id]=new In(1,1,{generateMipmaps:!0,type:st?Bn:ri,minFilter:Li,samples:Math.max(4,ut.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Bt.workingColorSpace})}let Oe=A.state.transmissionRenderTarget[se.id],et=se.viewport||fe;Oe.setSize(et.z*R.transmissionResolutionScale,et.w*R.transmissionResolutionScale);let ke=R.getRenderTarget(),Ye=R.getActiveCubeFace(),ct=R.getActiveMipmapLevel();R.setRenderTarget(Oe),R.getClearColor(de),Ae=R.getClearAlpha(),Ae<1&&R.setClearColor(16777215,.5),R.clear(),pt&&N.render(me);let Ct=R.toneMapping;R.toneMapping=as;let Wt=se.viewport;if(se.viewport!==void 0&&(se.viewport=void 0),A.setupLightsView(se),x===!0&&G.setGlobalState(R.clippingPlanes,se),yt(C,me,se),ot.updateMultisampleRenderTarget(Oe),ot.updateRenderTargetMipmap(Oe),tt.has("WEBGL_multisampled_render_to_texture")===!1){let st=!1;for(let Ft=0,En=K.length;Ft<En;Ft++){let Qt=K[Ft],{object:rn,geometry:Jn,material:ht,group:jn}=Qt;if(ht.side===Sn&&rn.layers.test(se.layers)){let Yt=ht.side;ht.side=Ln,ht.needsUpdate=!0,Rn(rn,me,se,Jn,ht,jn),ht.side=Yt,ht.needsUpdate=!0,st=!0}}st===!0&&(ot.updateMultisampleRenderTarget(Oe),ot.updateRenderTargetMipmap(Oe))}R.setRenderTarget(ke,Ye,ct),R.setClearColor(de,Ae),Wt!==void 0&&(se.viewport=Wt),R.toneMapping=Ct}function yt(C,K,me){let se=K.isScene===!0?K.overrideMaterial:null;for(let ae=0,Oe=C.length;ae<Oe;ae++){let et=C[ae],{object:ke,geometry:Ye,group:ct}=et,Ct=et.material;Ct.allowOverride===!0&&se!==null&&(Ct=se),ke.layers.test(me.layers)&&Rn(ke,K,me,Ye,Ct,ct)}}function Rn(C,K,me,se,ae,Oe){I!==null&&ae.isNodeMaterial&&I.setObject(C,ae),C.onBeforeRender(R,K,me,se,ae,Oe),C.modelViewMatrix.multiplyMatrices(me.matrixWorldInverse,C.matrixWorld),C.normalMatrix.getNormalMatrix(C.modelViewMatrix),ae.onBeforeRender(R,K,me,se,C,Oe),ae.transparent===!0&&ae.side===Sn&&ae.forceSinglePass===!1?(ae.side=Ln,ae.needsUpdate=!0,R.renderBufferDirect(me,K,se,ae,C,Oe),ae.side=os,ae.needsUpdate=!0,R.renderBufferDirect(me,K,se,ae,C,Oe),ae.side=Sn):R.renderBufferDirect(me,K,se,ae,C,Oe),C.onAfterRender(R,K,me,se,ae,Oe)}function H(C){let K=0;for(let me of C)me.texture!==null&&K++;return K}function J(C,K,me){K.isScene!==!0&&(K=Ke);let se=Xe.get(C),ae=A.state.lights,Oe=A.state.shadowsArray,et=ae.state.version,ke=Se.getParameters(C,ae.state,Oe,K,me,A.state.lightProbeGridArray),Ye=Se.getProgramCacheKey(ke),ct=se.programs;se.environment=C.isMeshStandardMaterial||C.isMeshLambertMaterial||C.isMeshPhongMaterial?K.environment:null,se.fog=K.fog;let Ct=C.isMeshStandardMaterial||C.isMeshLambertMaterial&&!C.envMap||C.isMeshPhongMaterial&&!C.envMap;se.envMap=B.get(C.envMap||se.environment,Ct),se.envMapRotation=se.environment!==null&&C.envMap===null?K.environmentRotation:C.envMapRotation,ct===void 0&&(C.addEventListener("dispose",qe),ct=new Map,se.programs=ct,se.programVariants=new Map);let Wt=ct.get(Ye);if(Wt!==void 0){if(se.currentProgram===Wt&&se.lightsStateVersion===et)return ze(C,ke),Wt}else ke.uniforms=Se.getUniforms(C),I!==null&&C.isNodeMaterial&&I.build(C,me,ke),C.onBeforeCompile(ke,R),Wt=Se.acquireProgram(ke,Ye),ct.set(Ye,Wt),se.uniforms=ke.uniforms;let st=se.uniforms;return(!C.isShaderMaterial&&!C.isRawShaderMaterial||C.clipping===!0)&&(st.clippingPlanes=G.uniform),ze(C,ke),se.needsLights=bn(C),se.lightsStateVersion=et,se.needsLights&&(st.ambientLightColor.value=ae.state.ambient,st.lightProbe.value=ae.state.probe,st.sunLights.value=ae.state.sun,st.sunLightShadows.value=ae.state.sunShadow,st.directionalLights.value=ae.state.directional,st.directionalLightShadows.value=ae.state.directionalShadow,st.spotLights.value=ae.state.spot,st.spotLightShadows.value=ae.state.spotShadow,st.rectAreaLights.value=ae.state.rectArea,st.ltc_1.value=ae.state.rectAreaLTC1,st.ltc_2.value=ae.state.rectAreaLTC2,st.pointLights.value=ae.state.point,st.pointLightShadows.value=ae.state.pointShadow,st.hemisphereLights.value=ae.state.hemi,st.sunShadowMatrix.value=ae.state.sunShadowMatrix,st.sunShadowCascade.value=ae.state.sunShadowCascade,st.directionalShadowMatrix.value=ae.state.directionalShadowMatrix,st.spotLightMatrix.value=ae.state.spotLightMatrix,st.spotLightMap.value=ae.state.spotLightMap,st.pointShadowMatrix.value=ae.state.pointShadowMatrix),se.numLightProbeGrids=H(A.state.lightProbeGridArray),se.currentProgram=Wt,se.uniformsList=null,Wt}function xe(C,K,me,se,ae){let Oe=Xe.get(C),et=Oe.currentProgram.id+","+se+","+ae,ke=Oe.programVariants.get(et);return ke===void 0?(ke=J(C,K,me),Oe.programVariants.set(et,ke)):(Oe.currentProgram=ke,Oe.uniformsList=null,Oe.outputColorSpace=se,Oe.toneMapping=ae),ke}function Ne(C){if(C.uniformsList===null){let K=C.currentProgram.getUniforms();C.uniformsList=bo.seqWithValue(K.seq,C.uniforms)}return C.uniformsList}function ze(C,K){let me=Xe.get(C);me.outputColorSpace=K.outputColorSpace,me.batching=K.batching,me.batchingColor=K.batchingColor,me.instancing=K.instancing,me.instancingColor=K.instancingColor,me.instancingMorph=K.instancingMorph,me.skinning=K.skinning,me.morphTargets=K.morphTargets,me.morphNormals=K.morphNormals,me.morphColors=K.morphColors,me.morphTargetsCount=K.morphTargetsCount,me.numClippingPlanes=K.numClippingPlanes,me.numIntersection=K.numClipIntersection,me.vertexAlphas=K.vertexAlphas,me.vertexTangents=K.vertexTangents,me.toneMapping=K.toneMapping}function xt(C,K,me,se,ae){K.isScene!==!0&&(K=Ke),ot.resetTextureUnits();let Oe=K.fog,et=se.isMeshStandardMaterial||se.isMeshLambertMaterial||se.isMeshPhongMaterial?K.environment:null,ke=ye===null?R.outputColorSpace:ye.isXRRenderTarget===!0?ye.texture.colorSpace:Bt.workingColorSpace,Ye=se.isMeshStandardMaterial||se.isMeshLambertMaterial&&!se.envMap||se.isMeshPhongMaterial&&!se.envMap,ct=B.get(se.envMap||et,Ye),Ct=se.vertexColors===!0&&!!me.attributes.color&&me.attributes.color.itemSize===4,Wt=!!me.attributes.tangent&&(!!se.normalMap||se.anisotropy>0),st=!!me.morphAttributes.position,Ft=!!me.morphAttributes.normal,En=!!me.morphAttributes.color,Qt=as;se.toneMapped&&(ye===null||ye.isXRRenderTarget===!0)&&(Qt=R.toneMapping);let rn=me.morphAttributes.position||me.morphAttributes.normal||me.morphAttributes.color,Jn=rn!==void 0?rn.length:0,ht=Xe.get(se),jn=A.state.lights;if(x===!0&&(Me===!0||C!==ve)){let vn=C===ve&&se.id===re;G.setState(se,C,vn)}let Yt=!1,Ti=!1;se.version===ht.__version?ht.needsLights&&ht.lightsStateVersion!==jn.state.version||ae.isBatchedMesh&&ht.batching===!1||!ae.isBatchedMesh&&ht.batching===!0||ae.isBatchedMesh&&ht.batchingColor===!0&&ae._colorsTexture===null||ae.isBatchedMesh&&ht.batchingColor===!1&&ae._colorsTexture!==null||ae.isInstancedMesh&&ht.instancing===!1||!ae.isInstancedMesh&&ht.instancing===!0||ae.isSkinnedMesh&&ht.skinning===!1||!ae.isSkinnedMesh&&ht.skinning===!0||ae.isInstancedMesh&&ht.instancingColor===!0&&ae.instanceColor===null||ae.isInstancedMesh&&ht.instancingColor===!1&&ae.instanceColor!==null||ae.isInstancedMesh&&ht.instancingMorph===!0&&ae.morphTexture===null||ae.isInstancedMesh&&ht.instancingMorph===!1&&ae.morphTexture!==null||ht.envMap!==ct||se.fog===!0&&ht.fog!==Oe||ht.numClippingPlanes!==void 0&&(ht.numClippingPlanes!==G.numPlanes||ht.numIntersection!==G.numIntersection)||ht.vertexAlphas!==Ct||ht.vertexTangents!==Wt||ht.morphTargets!==st||ht.morphNormals!==Ft||ht.morphColors!==En||ht.morphTargetsCount!==Jn||ht.numLightProbeGrids!==H(A.state.lightProbeGridArray)?Yt=!0:(ht.outputColorSpace!==ke||ht.toneMapping!==Qt)&&(Ti=!0):(Yt=!0,ht.__version=se.version);let kn=ht.currentProgram;(Yt===!0||Ti===!0)&&(kn=Ti===!0?xe(se,K,ae,ke,Qt):J(se,K,ae),I&&se.isNodeMaterial&&I.onUpdateProgram(se,kn,ht));let Hs=!1,$i=!1,Fi=!1,Jt=kn.getUniforms(),Vn=ht.uniforms;if(Pe.useProgram(kn.program)&&(Hs=!0,$i=!0,Fi=!0),se.id!==re&&(re=se.id,$i=!0),Hs||ve!==C){Pe.buffers.depth.getReversed()&&C.reversedDepth!==!0&&(C._reversedDepth=!0,C.updateProjectionMatrix()),Jt.setValue(W,"projectionMatrix",C.projectionMatrix),Jt.setValue(W,"viewMatrix",C.matrixWorldInverse);let zn=Jt.map.cameraPosition;zn!==void 0&&zn.setValue(W,Ze.setFromMatrixPosition(C.matrixWorld)),ut.logarithmicDepthBuffer&&Jt.setValue(W,"logDepthBufFC",2/(Math.log(C.far+1)/Math.LN2)),(se.isMeshPhongMaterial||se.isMeshToonMaterial||se.isMeshLambertMaterial||se.isMeshBasicMaterial||se.isMeshStandardMaterial||se.isShaderMaterial)&&Jt.setValue(W,"isOrthographic",C.isOrthographicCamera===!0),ve!==C&&(ve=C,$i=!0,Fi=!0)}if(ht.needsLights&&(jn.state.sunShadowMap.length>0&&Jt.setValue(W,"sunShadowMap",jn.state.sunShadowMap,ot),jn.state.directionalShadowMap.length>0&&Jt.setValue(W,"directionalShadowMap",jn.state.directionalShadowMap,ot),jn.state.spotShadowMap.length>0&&Jt.setValue(W,"spotShadowMap",jn.state.spotShadowMap,ot),jn.state.pointShadowMap.length>0&&Jt.setValue(W,"pointShadowMap",jn.state.pointShadowMap,ot)),ae.isSkinnedMesh){Jt.setOptional(W,ae,"bindMatrix"),Jt.setOptional(W,ae,"bindMatrixInverse");let vn=ae.skeleton;vn&&(vn.boneTexture===null&&vn.computeBoneTexture(),Jt.setValue(W,"boneTexture",vn.boneTexture,ot))}ae.isBatchedMesh&&(Jt.setOptional(W,ae,"batchingTexture"),Jt.setValue(W,"batchingTexture",ae._matricesTexture,ot),Jt.setOptional(W,ae,"batchingIdTexture"),Jt.setValue(W,"batchingIdTexture",ae._indirectTexture,ot),Jt.setOptional(W,ae,"batchingColorTexture"),ae._colorsTexture!==null&&Jt.setValue(W,"batchingColorTexture",ae._colorsTexture,ot));let di=me.morphAttributes;if((di.position!==void 0||di.normal!==void 0||di.color!==void 0)&&ne.update(ae,me,kn),($i||ht.receiveShadow!==ae.receiveShadow)&&(ht.receiveShadow=ae.receiveShadow,Jt.setValue(W,"receiveShadow",ae.receiveShadow)),(se.isMeshStandardMaterial||se.isMeshLambertMaterial||se.isMeshPhongMaterial)&&se.envMap===null&&K.environment!==null&&(Vn.envMapIntensity.value=K.environmentIntensity),Vn.dfgLUT!==void 0&&(Vn.dfgLUT.value=WM()),$i){if(Jt.setValue(W,"toneMappingExposure",R.toneMappingExposure),ht.needsLights&&Vt(Vn,Fi),Oe&&se.fog===!0&&De.refreshFogUniforms(Vn,Oe),De.refreshMaterialUniforms(Vn,se,Ce,Ge,A.state.transmissionRenderTarget[C.id]),ht.needsLights&&ht.numLightProbeGrids>0){let vn=_,zn=0;for(let vi of A.state.lightProbeGridArray)vi.texture!==null&&(vn.textures[zn]=vi.texture,vn.min[zn]=vi.boundingBox.min,vn.max[zn]=vi.boundingBox.max,vn.resolution[zn]=vi.resolution,zn++);for(let vi in vn)vn[vi].length=zn;Vn.probesSH.value=vn.textures,Vn.probesMin.value=vn.min,Vn.probesMax.value=vn.max,Vn.probesResolution.value=vn.resolution}bo.upload(W,Ne(ht),Vn,ot)}if(se.isShaderMaterial&&se.uniformsNeedUpdate===!0&&(bo.upload(W,Ne(ht),Vn,ot),se.uniformsNeedUpdate=!1),se.isSpriteMaterial&&Jt.setValue(W,"center",ae.center),Jt.setValue(W,"modelViewMatrix",ae.modelViewMatrix),Jt.setValue(W,"normalMatrix",ae.normalMatrix),Jt.setValue(W,"modelMatrix",ae.matrixWorld),se.uniformsGroups!==void 0){let vn=se.uniformsGroups;for(let zn=0,vi=vn.length;zn<vi;zn++){let Ir=vn[zn];ue.update(Ir,kn),ue.bind(Ir,kn)}}return kn}function Vt(C,K){C.ambientLightColor.needsUpdate=K,C.lightProbe.needsUpdate=K,C.sunLights.needsUpdate=K,C.sunLightShadows.needsUpdate=K,C.directionalLights.needsUpdate=K,C.directionalLightShadows.needsUpdate=K,C.pointLights.needsUpdate=K,C.pointLightShadows.needsUpdate=K,C.spotLights.needsUpdate=K,C.spotLightShadows.needsUpdate=K,C.rectAreaLights.needsUpdate=K,C.hemisphereLights.needsUpdate=K}function bn(C){return C.isMeshLambertMaterial||C.isMeshToonMaterial||C.isMeshPhongMaterial||C.isMeshStandardMaterial||C.isShadowMaterial||C.isShaderMaterial&&C.lights===!0}this.getActiveCubeFace=function(){return te},this.getActiveMipmapLevel=function(){return Z},this.getRenderTarget=function(){return ye},this.setRenderTargetTextures=function(C,K,me){let se=Xe.get(C);se.__autoAllocateDepthBuffer=C.resolveDepthBuffer===!1,se.__autoAllocateDepthBuffer===!1&&(se.__useRenderToTexture=!1),Xe.get(C.texture).__webglTexture=K,Xe.get(C.depthTexture).__webglTexture=se.__autoAllocateDepthBuffer?void 0:me,se.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(C,K){let me=Xe.get(C);me.__webglFramebuffer=K,me.__useDefaultFramebuffer=K===void 0},this.setRenderTarget=function(C,K=0,me=0){ye=C,te=K,Z=me;let se=null,ae=!1,Oe=!1;if(C){let ke=Xe.get(C);if(ke.__useDefaultFramebuffer!==void 0){Pe.bindFramebuffer(W.FRAMEBUFFER,ke.__webglFramebuffer),fe.copy(C.viewport),_e.copy(C.scissor),Be=C.scissorTest,Pe.viewport(fe),Pe.scissor(_e),Pe.setScissorTest(Be),re=-1;return}else if(ke.__webglFramebuffer===void 0)ot.setupRenderTarget(C);else if(ke.__hasExternalTextures)ot.rebindTextures(C,Xe.get(C.texture).__webglTexture,Xe.get(C.depthTexture).__webglTexture);else if(C.depthBuffer){let Ct=C.depthTexture;if(ke.__boundDepthTexture!==Ct){if(Ct!==null&&Xe.has(Ct)&&(C.width!==Ct.image.width||C.height!==Ct.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");ot.setupDepthRenderbuffer(C)}}let Ye=C.texture;(Ye.isData3DTexture||Ye.isDataArrayTexture||Ye.isCompressedArrayTexture)&&(Oe=!0);let ct=Xe.get(C).__webglFramebuffer;C.isWebGLCubeRenderTarget?(Array.isArray(ct[K])?se=ct[K][me]:se=ct[K],ae=!0):C.samples>0&&ot.useMultisampledRTT(C)===!1?se=Xe.get(C).__webglMultisampledFramebuffer:Array.isArray(ct)?se=ct[me]:se=ct,fe.copy(C.viewport),_e.copy(C.scissor),Be=C.scissorTest}else fe.copy(We).multiplyScalar(Ce).floor(),_e.copy(rt).multiplyScalar(Ce).floor(),Be=he;if(me!==0&&(se=k),Pe.bindFramebuffer(W.FRAMEBUFFER,se)&&Pe.drawBuffers(C,se),Pe.viewport(fe),Pe.scissor(_e),Pe.setScissorTest(Be),ae){let ke=Xe.get(C.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_CUBE_MAP_POSITIVE_X+K,ke.__webglTexture,me)}else if(Oe){let ke=K;for(let Ye=0;Ye<C.textures.length;Ye++){let ct=Xe.get(C.textures[Ye]);W.framebufferTextureLayer(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0+Ye,ct.__webglTexture,me,ke)}}else if(C!==null&&me!==0){let ke=Xe.get(C.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,ke.__webglTexture,me)}re=-1};function xi(C){let K=Xe.get(C);return(K.__readFormat!==C.format||K.__readType!==C.type)&&(K.__readFormat=C.format,K.__readType=C.type,K.__formatReadable=ut.textureFormatReadable(C.format),K.__typeReadable=ut.textureTypeReadable(C.type)),K}this.readRenderTargetPixels=function(C,K,me,se,ae,Oe,et,ke=0){if(!(C&&C.isWebGLRenderTarget)){Tt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ye=Xe.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&et!==void 0&&(Ye=Ye[et],Array.isArray(Ye)&&(Ye=Ye[0])),Ye){Pe.bindFramebuffer(W.FRAMEBUFFER,Ye);try{let ct=C.textures[ke],Ct=ct.format,Wt=ct.type;C.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+ke);let st=xi(ct);if(st.__formatReadable===!1){Tt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(st.__typeReadable===!1){Tt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}K>=0&&K<=C.width-se&&me>=0&&me<=C.height-ae&&W.readPixels(K,me,se,ae,D.convert(Ct),D.convert(Wt),Oe)}finally{let ct=ye!==null?Xe.get(ye).__webglFramebuffer:null;Pe.bindFramebuffer(W.FRAMEBUFFER,ct)}}},this.readRenderTargetPixelsAsync=async function(C,K,me,se,ae,Oe,et,ke=0){if(!(C&&C.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ye=Xe.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&et!==void 0&&(Ye=Ye[et],Array.isArray(Ye)&&(Ye=Ye[0])),Ye)if(K>=0&&K<=C.width-se&&me>=0&&me<=C.height-ae){Pe.bindFramebuffer(W.FRAMEBUFFER,Ye);let ct=C.textures[ke],Ct=ct.format,Wt=ct.type;C.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+ke);let st=xi(ct);if(st.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(st.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Ft=W.createBuffer();W.bindBuffer(W.PIXEL_PACK_BUFFER,Ft),W.bufferData(W.PIXEL_PACK_BUFFER,Oe.byteLength,W.STREAM_READ),W.readPixels(K,me,se,ae,D.convert(Ct),D.convert(Wt),0),W.bindBuffer(W.PIXEL_PACK_BUFFER,null);let En=ye!==null?Xe.get(ye).__webglFramebuffer:null;Pe.bindFramebuffer(W.FRAMEBUFFER,En);let Qt=W.fenceSync(W.SYNC_GPU_COMMANDS_COMPLETE,0);return W.flush(),await Kp(W,Qt,4),W.bindBuffer(W.PIXEL_PACK_BUFFER,Ft),W.getBufferSubData(W.PIXEL_PACK_BUFFER,0,Oe),W.bindBuffer(W.PIXEL_PACK_BUFFER,null),W.deleteBuffer(Ft),W.deleteSync(Qt),Oe}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(C,K=null,me=0){let se=Math.pow(2,-me),ae=Math.floor(C.image.width*se),Oe=Math.floor(C.image.height*se),et=K!==null?K.x:0,ke=K!==null?K.y:0;ot.setTexture2D(C,0),W.copyTexSubImage2D(W.TEXTURE_2D,me,0,0,et,ke,ae,Oe),Pe.unbindTexture()},this.copyTextureToTexture=function(C,K,me=null,se=null,ae=0,Oe=0){let et,ke,Ye,ct,Ct,Wt,st,Ft,En,Qt=C.isCompressedTexture?C.mipmaps[Oe]:C.image;if(me!==null)et=me.max.x-me.min.x,ke=me.max.y-me.min.y,Ye=me.isBox3?me.max.z-me.min.z:1,ct=me.min.x,Ct=me.min.y,Wt=me.isBox3?me.min.z:0;else{let Jt=Math.pow(2,-ae);et=Math.floor(Qt.width*Jt),ke=Math.floor(Qt.height*Jt),C.isDataArrayTexture?Ye=Qt.depth:C.isData3DTexture?Ye=Math.floor(Qt.depth*Jt):Ye=1,ct=0,Ct=0,Wt=0}se!==null?(st=se.x,Ft=se.y,En=se.z):(st=0,Ft=0,En=0);let rn=D.convert(K.format),Jn=D.convert(K.type),ht;K.isData3DTexture?(ot.setTexture3D(K,0),ht=W.TEXTURE_3D):K.isDataArrayTexture||K.isCompressedArrayTexture?(ot.setTexture2DArray(K,0),ht=W.TEXTURE_2D_ARRAY):(ot.setTexture2D(K,0),ht=W.TEXTURE_2D),Pe.activeTexture(W.TEXTURE0),Pe.pixelStorei(W.UNPACK_FLIP_Y_WEBGL,K.flipY),Pe.pixelStorei(W.UNPACK_PREMULTIPLY_ALPHA_WEBGL,K.premultiplyAlpha),Pe.pixelStorei(W.UNPACK_ALIGNMENT,K.unpackAlignment);let jn=Pe.getParameter(W.UNPACK_ROW_LENGTH),Yt=Pe.getParameter(W.UNPACK_IMAGE_HEIGHT),Ti=Pe.getParameter(W.UNPACK_SKIP_PIXELS),kn=Pe.getParameter(W.UNPACK_SKIP_ROWS),Hs=Pe.getParameter(W.UNPACK_SKIP_IMAGES);Pe.pixelStorei(W.UNPACK_ROW_LENGTH,Qt.width),Pe.pixelStorei(W.UNPACK_IMAGE_HEIGHT,Qt.height),Pe.pixelStorei(W.UNPACK_SKIP_PIXELS,ct),Pe.pixelStorei(W.UNPACK_SKIP_ROWS,Ct),Pe.pixelStorei(W.UNPACK_SKIP_IMAGES,Wt);let $i=C.isDataArrayTexture||C.isData3DTexture,Fi=K.isDataArrayTexture||K.isData3DTexture;if(C.isDepthTexture){let Jt=Xe.get(C),Vn=Xe.get(K),di=Xe.get(Jt.__renderTarget),vn=Xe.get(Vn.__renderTarget);Pe.bindFramebuffer(W.READ_FRAMEBUFFER,di.__webglFramebuffer),Pe.bindFramebuffer(W.DRAW_FRAMEBUFFER,vn.__webglFramebuffer);for(let zn=0;zn<Ye;zn++)$i&&(W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Xe.get(C).__webglTexture,ae,Wt+zn),W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Xe.get(K).__webglTexture,Oe,En+zn)),W.blitFramebuffer(ct,Ct,ct+et,Ct+ke,st,Ft,st+et,Ft+ke,W.DEPTH_BUFFER_BIT,W.NEAREST);Pe.bindFramebuffer(W.READ_FRAMEBUFFER,null),Pe.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else if(ae!==0||C.isRenderTargetTexture||Xe.has(C)){let Jt=Xe.get(C),Vn=Xe.get(K);Pe.bindFramebuffer(W.READ_FRAMEBUFFER,O),Pe.bindFramebuffer(W.DRAW_FRAMEBUFFER,X);for(let di=0;di<Ye;di++)$i?W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Jt.__webglTexture,ae,Wt+di):W.framebufferTexture2D(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,Jt.__webglTexture,ae),Fi?W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Vn.__webglTexture,Oe,En+di):W.framebufferTexture2D(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,Vn.__webglTexture,Oe),ae!==0?W.blitFramebuffer(ct,Ct,ct+et,Ct+ke,st,Ft,st+et,Ft+ke,W.COLOR_BUFFER_BIT,W.NEAREST):Fi?W.copyTexSubImage3D(ht,Oe,st,Ft,En+di,ct,Ct,et,ke):W.copyTexSubImage2D(ht,Oe,st,Ft,ct,Ct,et,ke);Pe.bindFramebuffer(W.READ_FRAMEBUFFER,null),Pe.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else Fi?C.isDataTexture||C.isData3DTexture?W.texSubImage3D(ht,Oe,st,Ft,En,et,ke,Ye,rn,Jn,Qt.data):K.isCompressedArrayTexture?W.compressedTexSubImage3D(ht,Oe,st,Ft,En,et,ke,Ye,rn,Qt.data):W.texSubImage3D(ht,Oe,st,Ft,En,et,ke,Ye,rn,Jn,Qt):C.isDataTexture?W.texSubImage2D(W.TEXTURE_2D,Oe,st,Ft,et,ke,rn,Jn,Qt.data):C.isCompressedTexture?W.compressedTexSubImage2D(W.TEXTURE_2D,Oe,st,Ft,Qt.width,Qt.height,rn,Qt.data):W.texSubImage2D(W.TEXTURE_2D,Oe,st,Ft,et,ke,rn,Jn,Qt);Pe.pixelStorei(W.UNPACK_ROW_LENGTH,jn),Pe.pixelStorei(W.UNPACK_IMAGE_HEIGHT,Yt),Pe.pixelStorei(W.UNPACK_SKIP_PIXELS,Ti),Pe.pixelStorei(W.UNPACK_SKIP_ROWS,kn),Pe.pixelStorei(W.UNPACK_SKIP_IMAGES,Hs),Oe===0&&K.generateMipmaps===!0&&K.mipmapsAutoUpdate===!0&&W.generateMipmap(ht),Pe.unbindTexture()},this.initRenderTarget=function(C){Xe.get(C).__webglFramebuffer===void 0&&ot.setupRenderTarget(C)},this.initTexture=function(C){C.isCubeTexture?ot.setTextureCube(C,0):C.isData3DTexture?ot.setTexture3D(C,0):C.isDataArrayTexture||C.isCompressedArrayTexture?ot.setTexture2DArray(C,0):ot.setTexture2D(C,0),Pe.unbindTexture()},this.resetState=function(){te=0,Z=0,ye=null,Pe.reset(),z.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ri}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Bt._getDrawingBufferColorSpace(e),t.unpackColorSpace=Bt._getUnpackColorSpace()}}});var S0={};C0(S0,{RsRender:()=>uf});var v0,ms,cf,E1,y0,hf,_0,cl,Nh,T1,M0,uf,b0=Gh(()=>{Tn();v0=10,ms=24,cf=12,E1=64,y0=/water|ocean|sea\b|sky/i,hf=new lt,_0=new lt,cl=new $e,Nh=new F,T1=new F,M0=new lt,uf=class i{static async start(e,t){if(t.gpuState!=="ready"||!t.mod||!t.mod.N0Frame)throw new Error(t.gpuError||"WebGPU module not ready");let n=e.renderer.domElement,s=document.createElement("canvas");s.id="rsframe",s.setAttribute("aria-label","Rust WebGPU renderer"),Object.assign(s.style,{position:"fixed",inset:"0",width:"100%",height:"100%",zIndex:getComputedStyle(n).zIndex||"0",pointerEvents:"none"}),n.after(s);let r=new i(e,s);return r.size(),r.f=await t.mod.N0Frame.create(s),r.size(!0),r.install(),r}constructor(e,t){this.a=e,this.c=t,this.f=null,this.geo=new Map,this.inst=new Float32Array(ms*4096),this.draw=new Uint32Array(4*1024),this.lights=new Float32Array(cf*256),this.p=new Float32Array(E1),this.statsBuf=new Float64Array(8),this.error=null,this.lastFrame=-1,this.skipped=0,this.drawn=0}size(e){let t=Math.min(devicePixelRatio||1,this.a.pr||1.5),n=Math.max(2,Math.round(innerWidth*t)),s=Math.max(2,Math.round(innerHeight*t));(this.c.width!==n||this.c.height!==s||e)&&(this.c.width=n,this.c.height=s,this.f&&this.f.resize(n,s))}install(){let e=this.a.renderer;this.orig=e.render.bind(e),this.a.renderer.domElement.style.opacity="0",e.render=(t,n)=>{if(!n||!(n.isPerspectiveCamera||n.isOrthographicCamera)||!t||t.children.length<2)return;let s=this.a.frameId??Math.floor(performance.now()*1e3);if(s!==this.lastFrame){this.lastFrame=s;try{this.render(t,n)}catch(r){this.error=String(r?.message||r),console.error("rs render:",this.error),this.stop()}}}}stop(){this.orig&&(this.a.renderer.render=this.orig,this.a.renderer.domElement.style.opacity=""),this.c.remove();try{this.f&&this.f.free()}catch{}this.f=null}mesh(e,t){let n=e.attributes.position;if(!n)return-1;let s=(t?t.uHeight.value.version*1e12:0)+n.version+(e.attributes.normal?e.attributes.normal.version:0)*1e6+(e.index?e.index.version*1e9:0),r=this.geo.get(e);if(r&&r.ver===s)return r.id;e.attributes.normal||e.computeVertexNormals();let o=n.count,a=e.attributes.normal,l=e.attributes.color,c=new Float32Array(o*v0),h=t&&t.uHeight.value.image.data,u=t&&t.uN.value,d=t&&t.uS.value,p=u+1,m=(f,v)=>h[Math.min(u,Math.max(0,v))*p+Math.min(u,Math.max(0,f))];for(let f=0;f<o;f++){let v=f*v0;if(c[v]=n.getX(f),c[v+1]=n.getY(f),c[v+2]=n.getZ(f),c[v+3]=a.getX(f),c[v+4]=a.getY(f),c[v+5]=a.getZ(f),h){let M=Math.floor((c[v]/d+.5)*u+.5),_=Math.floor((c[v+2]/d+.5)*u+.5),T=d/u;c[v+1]=m(M,_);let A=m(M-1,_)-m(M+1,_),y=m(M,_-1)-m(M,_+1),b=2*T,L=Math.hypot(A,b,y);c[v+3]=A/L,c[v+4]=b/L,c[v+5]=y/L}l?(c[v+6]=l.getX(f),c[v+7]=l.getY(f),c[v+8]=l.getZ(f),c[v+9]=l.itemSize>3?l.getW(f):1):c[v+6]=c[v+7]=c[v+8]=c[v+9]=1}if(r&&r.n===o&&r.idxVer===(e.index?e.index.version:0))return this.f.mesh_update(r.id,c),r.ver=s,r.id;r&&this.f.mesh_free(r.id);let S;if(e.index)S=e.index.array instanceof Uint32Array?e.index.array:Uint32Array.from(e.index.array);else{S=new Uint32Array(o-o%3);for(let f=0;f<S.length;f++)S[f]=f}e.drawRange&&e.drawRange.count!==1/0&&e.index&&(S=S.subarray(e.drawRange.start,e.drawRange.start+e.drawRange.count));let g=this.f.mesh_add(c,S);return this.geo.set(e,{id:g,ver:s,n:o,idxVer:e.index?e.index.version:0}),g}material(e,t){if(Array.isArray(e)&&(e=e[0]),!e||e.visible===!1||e.side===Ln||e.transparent&&e.opacity<.6||e.isShaderMaterial||e.isRawShaderMaterial||y0.test(t.name||"")||y0.test(e.name||""))return null;let n=this._mo||(this._mo=new Float32Array(8)),s=e.color||cl.setRGB(.6,.6,.58);n[0]=s.r,n[1]=s.g,n[2]=s.b,n[3]=1,n[4]=e.roughness??.7,n[5]=e.metalness??0;let r=e.emissive?(e.emissive.r+e.emissive.g+e.emissive.b)/3*(e.emissiveIntensity??1):0;return n[6]=e.isMeshBasicMaterial?1.2:r*3,n[7]=0,e.clearcoat>0&&(n[4]=Math.min(n[4],.25)),n}grow(e,t,n){let s=this[e];if(s.length>=t)return s;let r=new s.constructor(Math.max(t,s.length*2)+n*64);return r.set(s),this[e]=r}render(e,t){this.size(),e.updateMatrixWorld(),t.parent===null&&t.updateMatrixWorld();let n=new Map,s=0,r=0,o=null,a=-1,l=t.getWorldPosition(T1),c=[],h=(_,T,A,y,b,L,R)=>{let U=n.get(_);U||n.set(_,U={at:[],shadow:0}),U.shadow|=R?1:0;let I=this.grow("inst",(s+1)*ms,ms),k=s*ms;I.set(T.elements,k),I[k+16]=y,I[k+17]=b,I[k+18]=L,I[k+19]=1,I[k+20]=A[4],I[k+21]=A[5],I[k+22]=A[6],I[k+23]=A[7],U.at.push(s),s++};e.traverseVisible(_=>{if(_.isDirectionalLight){_.intensity>a&&(a=_.intensity,o=_);return}if((_.isPointLight||_.isSpotLight)&&_.intensity>0){c.push(_);return}if(!_.isMesh||_.isSprite||this.a.grass&&_===this.a.grass.mesh)return;let T=this.material(_.material,_);if(!T)return;let A=this.a.terrain,y=A&&_===A.mesh&&A.uniforms;y&&(T[7]=1);let b=this.mesh(_.geometry,y?A.uniforms:null);if(b<0)return;let L=_.castShadow!==!1;if(_.isInstancedMesh){let R=_.instanceColor;for(let U=0;U<_.count;U++)_.getMatrixAt(U,_0),hf.multiplyMatrices(_.matrixWorld,_0),R?(_.getColorAt(U,cl),h(b,hf,T,cl.r*T[0],cl.g*T[1],cl.b*T[2],L)):h(b,hf,T,T[0],T[1],T[2],L)}else h(b,_.matrixWorld,T,T[0],T[1],T[2],L)});let u=this.inst.slice(0,s*ms),d=0,p=0;for(let[_,T]of n){let A=this.grow("draw",(p+1)*4,4);A[p*4]=_,A[p*4+1]=d,A[p*4+2]=T.at.length,A[p*4+3]=T.shadow,p++;for(let y of T.at)this.inst.set(u.subarray(y*ms,y*ms+ms),d++*ms)}c.sort((_,T)=>_.getWorldPosition(Nh).distanceToSquared(l)-T.getWorldPosition(Nh).distanceToSquared(l));for(let _ of c.slice(0,256)){let T=this.lights,A=r*cf,y=_.getWorldPosition(Nh),b=_.intensity*(_.isSpotLight,1);if(T[A]=y.x,T[A+1]=y.y,T[A+2]=y.z,T[A+3]=_.distance>0?_.distance:40,T[A+4]=_.color.r*b,T[A+5]=_.color.g*b,T[A+6]=_.color.b*b,T[A+7]=_.isSpotLight?1:0,_.isSpotLight){let L=_.target.getWorldPosition(new F).sub(y).normalize();T[A+8]=L.x,T[A+9]=L.y,T[A+10]=L.z,T[A+11]=Math.cos(_.angle)}else T[A+8]=0,T[A+9]=-1,T[A+10]=0,T[A+11]=-1;r++}this.f.set_frame(this.inst.subarray(0,s*ms),this.draw.subarray(0,p*4),this.lights.subarray(0,r*cf));let m=this.p;m.set(t.matrixWorldInverse.elements,0),m.set(t.projectionMatrix.elements,16),M0.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse).invert(),m.set(M0.elements,32),m[48]=l.x,m[49]=l.y,m[50]=l.z,m[51]=performance.now()/1e3;let S=Nh.set(.4,.8,.3);o&&(o.getWorldPosition(S),S.sub(o.target.getWorldPosition(new F)));let g=this.a.env&&this.a.env.p;if(g&&g.time!=null&&!o){let _=(g.time-6)/12*Math.PI;S.set(Math.cos(_),Math.sin(_),.3)}S.normalize(),m[52]=S.x,m[53]=S.y,m[54]=S.z,m[55]=t.near||.1;let f=this.a.weather||{};m[56]=f.wet||0,m[61]=f.rain||0;let v=this.a.geo;m[57]=v&&v.active?-.4:this.a.water&&this.a.water.mesh&&this.a.water.mesh.visible?this.a.water.level:-1e9;let M=e.fog;m[58]=M?M.density!=null?M.density*.6:1.6/Math.max(M.far,50):.0012,m[59]=this.exposure??1,m[60]=t.isOrthographicCamera?1:0,m[62]=this.shadowRange??90,this.f.render(m),this.drawn++}info(){if(!this.f)return{on:!1,error:this.error};this.f.stats_into(this.statsBuf);let e=this.statsBuf;return{on:!0,adapter:this.f.adapter(),drawCalls:e[0],triangles:e[1],gpuMs:e[2]<0?null:+e[2].toFixed(3),frames:e[3],meshes:e[4],vertices:e[5],instances:e[6],lights:e[7],error:this.error}}}});Tn();Tn();var hs={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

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


		}`};Tn();Tn();var ui=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},XM=new Ns(-1,1,1,-1,0,1),xd=class extends nn{constructor(){super(),this.setAttribute("position",new Nt([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new Nt([0,2,0,0,2,0],2))}},qM=new xd,us=class{constructor(e){this._mesh=new ge(qM,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,XM)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};var wo=class extends ui{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof un?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=ni.clone(e.uniforms),this.material=new un({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new us(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var Qa=class extends ui{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){let s=e.getContext(),r=e.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let o,a;this.inverse?(o=0,a=1):(o=1,a=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),r.buffers.stencil.setFunc(s.ALWAYS,o,4294967295),r.buffers.stencil.setClear(a),r.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(s.EQUAL,1,4294967295),r.buffers.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),r.buffers.stencil.setLocked(!0)}},mh=class extends ui{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var gh=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let n=e.getSize(new Re);this._width=n.width,this._height=n.height,t=new In(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:Bn}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new wo(hs),this.copyPass.material.blending=ei,this.timer=new Da}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),n=!1;for(let s=0,r=this.passes.length;s<r;s++){let o=this.passes[s];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),o.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),o.needsSwap){if(n){let a=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(a.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(a.EQUAL,1,4294967295)}this.swapBuffers()}Qa!==void 0&&(o instanceof Qa?n=!0:o instanceof mh&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new Re);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let n=this._width*this._pixelRatio,s=this._height*this._pixelRatio;this.renderTarget1.setSize(n,s),this.renderTarget2.setSize(n,s);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(n,s)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};Tn();var xh=class extends ui{constructor(e,t,n=null,s=null,r=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=s,this.clearAlpha=r,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new $e}render(e,t,n){let s=e.autoClear;e.autoClear=!1;let r,o;this.overrideMaterial!==null&&(o=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(r=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(r),this.overrideMaterial!==null&&(this.scene.overrideMaterial=o),e.autoClear=s}};Tn();Tn();var Fm={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new $e(0)},defaultOpacity:{value:0}},vertexShader:`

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

		}`};var Ao=class i extends ui{constructor(e,t=1,n,s){super(),this.strength=t,this.radius=n,this.threshold=s,this.resolution=e!==void 0?new Re(e.x,e.y):new Re(256,256),this.clearColor=new $e(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new In(r,o,{type:Bn,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){let u=new In(r,o,{type:Bn,depthBuffer:!1});u.texture.name="UnrealBloomPass.h"+h,u.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(u);let d=new In(r,o,{type:Bn,depthBuffer:!1});d.texture.name="UnrealBloomPass.v"+h,d.texture.generateMipmaps=!1,this.renderTargetsVertical.push(d),r=Math.round(r/2),o=Math.round(o/2)}let a=Fm;this.highPassUniforms=ni.clone(a.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new un({uniforms:this.highPassUniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new Re(1/r,1/o),r=Math.round(r/2),o=Math.round(o/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new F(1,1,1),new F(1,1,1),new F(1,1,1),new F(1,1,1),new F(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=ni.clone(hs.uniforms),this.blendMaterial=new un({uniforms:this.copyUniforms,vertexShader:hs.vertexShader,fragmentShader:hs.fragmentShader,premultipliedAlpha:!0,blending:Kn,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new $e,this._oldClearAlpha=1,this._basic=new Kt,this._fsQuad=new us(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),s=Math.round(t/2);this.renderTargetBright.setSize(n,s);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(n,s),this.renderTargetsVertical[r].setSize(n,s),this.separableBlurMaterials[r].uniforms.invSize.value=new Re(1/n,1/s),n=Math.round(n/2),s=Math.round(s/2)}render(e,t,n,s,r){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();let o=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),r&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=n.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=n.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let a=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=a.texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),a=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(n),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=o}_getSeparableBlurMaterial(e){let t=[],n=e/3;for(let o=0;o<e;o++)t.push(.39894*Math.exp(-.5*o*o/(n*n))/n);let s=[],r=[];for(let o=1;o<e;o+=2){let a=t[o],l=o+1<e?t[o+1]:0,c=a+l;s.push((o*a+(o+1)*l)/c),r.push(c)}return new un({defines:{KERNEL_PAIRS:s.length},uniforms:{colorTexture:{value:null},invSize:{value:new Re(.5,.5)},direction:{value:new Re(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:s},gaussianWeights:{value:r}},vertexShader:`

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

				}`})}};Ao.BlurDirectionX=new Re(1,0);Ao.BlurDirectionY=new Re(0,1);Tn();var el={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`};var vh=class extends ui{constructor(){super(),this.isOutputPass=!0,this.uniforms=ni.clone(el.uniforms),this.material=new uo({name:el.name,uniforms:this.uniforms,vertexShader:el.vertexShader,fragmentShader:el.fragmentShader}),this._fsQuad=new us(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},Bt.getTransfer(this._outputColorSpace)===sn&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Fa?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Oa?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Ba?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===br?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Ha?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===ka?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===za&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};Tn();Tn();var tl={name:"GTAOShader",defines:{PERSPECTIVE_CAMERA:1,SAMPLES:16,NORMAL_VECTOR_TYPE:1,SCREEN_SPACE_RADIUS:0,SCREEN_SPACE_RADIUS_SCALE:100,SCENE_CLIP_BOX:0},uniforms:{tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Re},cameraNear:{value:null},cameraFar:{value:null},cameraProjectionMatrix:{value:new lt},cameraProjectionMatrixInverse:{value:new lt},cameraWorldMatrix:{value:new lt},radius:{value:.25},distanceExponent:{value:1},thickness:{value:1},distanceFallOff:{value:1},scale:{value:1},sceneBoxMin:{value:new F(-1,-1,-1)},sceneBoxMax:{value:new F(1,1,1)}},vertexShader:`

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
		}`},nl={name:"GTAODepthShader",defines:{PERSPECTIVE_CAMERA:1},uniforms:{tDepth:{value:null},cameraNear:{value:null},cameraFar:{value:null}},vertexShader:`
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

		}`},yh={name:"GTAOBlendShader",uniforms:{tDiffuse:{value:null},intensity:{value:1}},vertexShader:`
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
		}`};function Om(i=5){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=YM(e),n=t.length,s=new Uint8Array(n*4);for(let o=0;o<n;++o){let a=t[o],l=2*Math.PI*a/n,c=new F(Math.cos(l),Math.sin(l),0).normalize();s[o*4]=(c.x*.5+.5)*255,s[o*4+1]=(c.y*.5+.5)*255,s[o*4+2]=127,s[o*4+3]=255}let r=new ns(s,e,e);return r.wrapS=Xn,r.wrapT=Xn,r.needsUpdate=!0,r}function YM(i){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=e*e,n=Array(t).fill(0),s=Math.floor(e/2),r=e-1;for(let o=1;o<=t;){if(s===-1&&r===e?(r=e-2,s=0):(r===e&&(r=0),s<0&&(s=e-1)),n[s*e+r]!==0){r-=2,s++;continue}else n[s*e+r]=o++;r++,s--}return n}Tn();var il={name:"PoissonDenoiseShader",defines:{SAMPLES:16,SAMPLE_VECTORS:vd(16,2,1),NORMAL_VECTOR_TYPE:1},uniforms:{tDiffuse:{value:null},tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Re},cameraProjectionMatrixInverse:{value:new lt},lumaPhi:{value:5},depthPhi:{value:5},normalPhi:{value:5},radius:{value:4},index:{value:0}},vertexShader:`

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
		}`};function vd(i,e,t){let n=KM(i,e,t),s="vec3[SAMPLES](";for(let r=0;r<i;r++){let o=n[r];s+=`vec3(${o.x}, ${o.y}, ${o.z})${r<i-1?",":")"}`}return s}function KM(i,e,t){let n=[];for(let s=0;s<i;s++){let r=2*Math.PI*e*s/i,o=Math.pow(s/(i-1),t);n.push(new F(Math.cos(r),Math.sin(r),o))}return n}var _h=class{constructor(e=Math){this.grad3=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]],this.grad4=[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]],this.p=[];for(let t=0;t<256;t++)this.p[t]=Math.floor(e.random()*256);this.perm=[];for(let t=0;t<512;t++)this.perm[t]=this.p[t&255];this.simplex=[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]}noise(e,t){let n,s,r,o=.5*(Math.sqrt(3)-1),a=(e+t)*o,l=Math.floor(e+a),c=Math.floor(t+a),h=(3-Math.sqrt(3))/6,u=(l+c)*h,d=l-u,p=c-u,m=e-d,S=t-p,g,f;m>S?(g=1,f=0):(g=0,f=1);let v=m-g+h,M=S-f+h,_=m-1+2*h,T=S-1+2*h,A=l&255,y=c&255,b=this.perm[A+this.perm[y]]%12,L=this.perm[A+g+this.perm[y+f]]%12,R=this.perm[A+1+this.perm[y+1]]%12,U=.5-m*m-S*S;U<0?n=0:(U*=U,n=U*U*this._dot(this.grad3[b],m,S));let I=.5-v*v-M*M;I<0?s=0:(I*=I,s=I*I*this._dot(this.grad3[L],v,M));let k=.5-_*_-T*T;return k<0?r=0:(k*=k,r=k*k*this._dot(this.grad3[R],_,T)),70*(n+s+r)}noise3d(e,t,n){let s,r,o,a,c=(e+t+n)*.3333333333333333,h=Math.floor(e+c),u=Math.floor(t+c),d=Math.floor(n+c),p=1/6,m=(h+u+d)*p,S=h-m,g=u-m,f=d-m,v=e-S,M=t-g,_=n-f,T,A,y,b,L,R;v>=M?M>=_?(T=1,A=0,y=0,b=1,L=1,R=0):v>=_?(T=1,A=0,y=0,b=1,L=0,R=1):(T=0,A=0,y=1,b=1,L=0,R=1):M<_?(T=0,A=0,y=1,b=0,L=1,R=1):v<_?(T=0,A=1,y=0,b=0,L=1,R=1):(T=0,A=1,y=0,b=1,L=1,R=0);let U=v-T+p,I=M-A+p,k=_-y+p,O=v-b+2*p,X=M-L+2*p,te=_-R+2*p,Z=v-1+3*p,ye=M-1+3*p,re=_-1+3*p,ve=h&255,fe=u&255,_e=d&255,Be=this.perm[ve+this.perm[fe+this.perm[_e]]]%12,de=this.perm[ve+T+this.perm[fe+A+this.perm[_e+y]]]%12,Ae=this.perm[ve+b+this.perm[fe+L+this.perm[_e+R]]]%12,Le=this.perm[ve+1+this.perm[fe+1+this.perm[_e+1]]]%12,Ge=.6-v*v-M*M-_*_;Ge<0?s=0:(Ge*=Ge,s=Ge*Ge*this._dot3(this.grad3[Be],v,M,_));let Ce=.6-U*U-I*I-k*k;Ce<0?r=0:(Ce*=Ce,r=Ce*Ce*this._dot3(this.grad3[de],U,I,k));let Ue=.6-O*O-X*X-te*te;Ue<0?o=0:(Ue*=Ue,o=Ue*Ue*this._dot3(this.grad3[Ae],O,X,te));let at=.6-Z*Z-ye*ye-re*re;return at<0?a=0:(at*=at,a=at*at*this._dot3(this.grad3[Le],Z,ye,re)),32*(s+r+o+a)}noise4d(e,t,n,s){let r=this.grad4,o=this.simplex,a=this.perm,l=(Math.sqrt(5)-1)/4,c=(5-Math.sqrt(5))/20,h,u,d,p,m,S=(e+t+n+s)*l,g=Math.floor(e+S),f=Math.floor(t+S),v=Math.floor(n+S),M=Math.floor(s+S),_=(g+f+v+M)*c,T=g-_,A=f-_,y=v-_,b=M-_,L=e-T,R=t-A,U=n-y,I=s-b,k=L>R?32:0,O=L>U?16:0,X=R>U?8:0,te=L>I?4:0,Z=R>I?2:0,ye=U>I?1:0,re=k+O+X+te+Z+ye,ve=o[re][0]>=3?1:0,fe=o[re][1]>=3?1:0,_e=o[re][2]>=3?1:0,Be=o[re][3]>=3?1:0,de=o[re][0]>=2?1:0,Ae=o[re][1]>=2?1:0,Le=o[re][2]>=2?1:0,Ge=o[re][3]>=2?1:0,Ce=o[re][0]>=1?1:0,Ue=o[re][1]>=1?1:0,at=o[re][2]>=1?1:0,We=o[re][3]>=1?1:0,rt=L-ve+c,he=R-fe+c,Y=U-_e+c,$=I-Be+c,x=L-de+2*c,Me=R-Ae+2*c,Te=U-Le+2*c,Ze=I-Ge+2*c,He=L-Ce+3*c,Ke=R-Ue+3*c,pt=U-at+3*c,je=I-We+3*c,W=L-1+4*c,St=R-1+4*c,tt=U-1+4*c,ut=I-1+4*c,Pe=g&255,wt=f&255,Xe=v&255,ot=M&255,B=a[Pe+a[wt+a[Xe+a[ot]]]]%32,w=a[Pe+ve+a[wt+fe+a[Xe+_e+a[ot+Be]]]]%32,le=a[Pe+de+a[wt+Ae+a[Xe+Le+a[ot+Ge]]]]%32,we=a[Pe+Ce+a[wt+Ue+a[Xe+at+a[ot+We]]]]%32,Se=a[Pe+1+a[wt+1+a[Xe+1+a[ot+1]]]]%32,De=.6-L*L-R*R-U*U-I*I;De<0?h=0:(De*=De,h=De*De*this._dot4(r[B],L,R,U,I));let q=.6-rt*rt-he*he-Y*Y-$*$;q<0?u=0:(q*=q,u=q*q*this._dot4(r[w],rt,he,Y,$));let V=.6-x*x-Me*Me-Te*Te-Ze*Ze;V<0?d=0:(V*=V,d=V*V*this._dot4(r[le],x,Me,Te,Ze));let G=.6-He*He-Ke*Ke-pt*pt-je*je;G<0?p=0:(G*=G,p=G*G*this._dot4(r[we],He,Ke,pt,je));let ee=.6-W*W-St*St-tt*tt-ut*ut;return ee<0?m=0:(ee*=ee,m=ee*ee*this._dot4(r[Se],W,St,tt,ut)),27*(h+u+d+p+m)}_dot(e,t,n){return e[0]*t+e[1]*n}_dot3(e,t,n,s){return e[0]*t+e[1]*n+e[2]*s}_dot4(e,t,n,s,r){return e[0]*t+e[1]*n+e[2]*s+e[3]*r}};var sl=class i extends ui{constructor(e,t,n=512,s=512,r,o,a){super(),this.width=n,this.height=s,this.clear=!0,this.camera=t,this.scene=e,this.output=0,this._renderGBuffer=!0,this._visibilityCache=[],this.blendIntensity=1,this.pdRings=2,this.pdRadiusExponent=2,this.pdSamples=16,this.gtaoNoiseTexture=Om(),this.pdNoiseTexture=this._generateNoise(),this.gtaoRenderTarget=new In(this.width,this.height,{type:Bn,depthBuffer:!1}),this.pdRenderTarget=this.gtaoRenderTarget.clone(),this.gtaoMaterial=new un({defines:Object.assign({},tl.defines),uniforms:ni.clone(tl.uniforms),vertexShader:tl.vertexShader,fragmentShader:tl.fragmentShader,blending:ei,depthTest:!1,depthWrite:!1}),this.gtaoMaterial.defines.PERSPECTIVE_CAMERA=this.camera.isPerspectiveCamera?1:0,this.gtaoMaterial.uniforms.tNoise.value=this.gtaoNoiseTexture,this.gtaoMaterial.uniforms.resolution.value.set(this.width,this.height),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.normalMaterial=new Ea,this.normalMaterial.blending=ei,this.pdMaterial=new un({defines:Object.assign({},il.defines),uniforms:ni.clone(il.uniforms),vertexShader:il.vertexShader,fragmentShader:il.fragmentShader,depthTest:!1,depthWrite:!1}),this.pdMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.pdMaterial.uniforms.tNoise.value=this.pdNoiseTexture,this.pdMaterial.uniforms.resolution.value.set(this.width,this.height),this.pdMaterial.uniforms.lumaPhi.value=10,this.pdMaterial.uniforms.depthPhi.value=2,this.pdMaterial.uniforms.normalPhi.value=3,this.pdMaterial.uniforms.radius.value=8,this.depthRenderMaterial=new un({defines:Object.assign({},nl.defines),uniforms:ni.clone(nl.uniforms),vertexShader:nl.vertexShader,fragmentShader:nl.fragmentShader,blending:ei}),this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this.copyMaterial=new un({uniforms:ni.clone(hs.uniforms),vertexShader:hs.vertexShader,fragmentShader:hs.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blendSrc:Ua,blendDst:Sr,blendEquation:Ii,blendSrcAlpha:Na,blendDstAlpha:Sr,blendEquationAlpha:Ii}),this.blendMaterial=new un({uniforms:ni.clone(yh.uniforms),vertexShader:yh.vertexShader,fragmentShader:yh.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blending:_c,blendSrc:Ua,blendDst:Sr,blendEquation:Ii,blendSrcAlpha:Na,blendDstAlpha:Sr,blendEquationAlpha:Ii}),this._fsQuad=new us(null),this._originalClearColor=new $e,this.setGBuffer(r?r.depthTexture:void 0,r?r.normalTexture:void 0),o!==void 0&&this.updateGtaoMaterial(o),a!==void 0&&this.updatePdMaterial(a)}setSize(e,t){this.width=e,this.height=t,this.gtaoRenderTarget.setSize(e,t),this.normalRenderTarget&&this.normalRenderTarget.setSize(e,t),this.pdRenderTarget.setSize(e,t),this.gtaoMaterial.uniforms.resolution.value.set(e,t),this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.pdMaterial.uniforms.resolution.value.set(e,t),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse)}dispose(){this.gtaoNoiseTexture.dispose(),this.pdNoiseTexture.dispose(),this.normalRenderTarget&&this.normalRenderTarget.dispose(),this.gtaoRenderTarget.dispose(),this.pdRenderTarget.dispose(),this.normalMaterial.dispose(),this.pdMaterial.dispose(),this.copyMaterial.dispose(),this.depthRenderMaterial.dispose(),this._fsQuad.dispose()}get gtaoMap(){return this.pdRenderTarget.texture}setGBuffer(e,t){if(e!==void 0)this.depthTexture=e,this.normalTexture=t,this._renderGBuffer=!1;else{if(this.normalRenderTarget===void 0){let s=new Wi;s.format=Yi,s.type=Fs,this.normalRenderTarget=new In(this.width,this.height,{minFilter:Pn,magFilter:Pn,type:Bn,depthTexture:s})}this.depthTexture=this.normalRenderTarget.depthTexture,this.normalTexture=this.normalRenderTarget.texture,this._renderGBuffer=!0}let n=this.normalTexture?1:0;this.gtaoMaterial.defines.NORMAL_VECTOR_TYPE=n,this.gtaoMaterial.needsUpdate=!0,this.gtaoMaterial.uniforms.tNormal.value=this.normalTexture,this.gtaoMaterial.uniforms.tDepth.value=this.depthTexture,this.pdMaterial.defines.NORMAL_VECTOR_TYPE=n,this.pdMaterial.needsUpdate=!0,this.pdMaterial.uniforms.tNormal.value=this.normalTexture,this.pdMaterial.uniforms.tDepth.value=this.depthTexture,this.depthRenderMaterial.uniforms.tDepth.value=this.depthTexture}setSceneClipBox(e){e?(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX!==1,this.gtaoMaterial.defines.SCENE_CLIP_BOX=1,this.gtaoMaterial.uniforms.sceneBoxMin.value.copy(e.min),this.gtaoMaterial.uniforms.sceneBoxMax.value.copy(e.max)):(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX===0,this.gtaoMaterial.defines.SCENE_CLIP_BOX=0)}updateGtaoMaterial(e){e.radius!==void 0&&(this.gtaoMaterial.uniforms.radius.value=e.radius),e.distanceExponent!==void 0&&(this.gtaoMaterial.uniforms.distanceExponent.value=e.distanceExponent),e.thickness!==void 0&&(this.gtaoMaterial.uniforms.thickness.value=e.thickness),e.distanceFallOff!==void 0&&(this.gtaoMaterial.uniforms.distanceFallOff.value=e.distanceFallOff,this.gtaoMaterial.needsUpdate=!0),e.scale!==void 0&&(this.gtaoMaterial.uniforms.scale.value=e.scale),e.samples!==void 0&&e.samples!==this.gtaoMaterial.defines.SAMPLES&&(this.gtaoMaterial.defines.SAMPLES=e.samples,this.gtaoMaterial.needsUpdate=!0),e.screenSpaceRadius!==void 0&&(e.screenSpaceRadius?1:0)!==this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS&&(this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS=e.screenSpaceRadius?1:0,this.gtaoMaterial.needsUpdate=!0)}updatePdMaterial(e){let t=!1;e.lumaPhi!==void 0&&(this.pdMaterial.uniforms.lumaPhi.value=e.lumaPhi),e.depthPhi!==void 0&&(this.pdMaterial.uniforms.depthPhi.value=e.depthPhi),e.normalPhi!==void 0&&(this.pdMaterial.uniforms.normalPhi.value=e.normalPhi),e.radius!==void 0&&e.radius!==this.radius&&(this.pdMaterial.uniforms.radius.value=e.radius),e.radiusExponent!==void 0&&e.radiusExponent!==this.pdRadiusExponent&&(this.pdRadiusExponent=e.radiusExponent,t=!0),e.rings!==void 0&&e.rings!==this.pdRings&&(this.pdRings=e.rings,t=!0),e.samples!==void 0&&e.samples!==this.pdSamples&&(this.pdSamples=e.samples,t=!0),t&&(this.pdMaterial.defines.SAMPLES=this.pdSamples,this.pdMaterial.defines.SAMPLE_VECTORS=vd(this.pdSamples,this.pdRings,this.pdRadiusExponent),this.pdMaterial.needsUpdate=!0)}render(e,t,n){switch(this._renderGBuffer&&(this._overrideVisibility(),this._renderOverride(e,this.normalMaterial,this.normalRenderTarget,7829503,1),this._restoreVisibility()),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(this.camera.matrixWorld),this._renderPass(e,this.gtaoMaterial,this.gtaoRenderTarget,16777215,1),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this._renderPass(e,this.pdMaterial,this.pdRenderTarget,16777215,1),this.output){case i.OUTPUT.Off:break;case i.OUTPUT.Diffuse:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.AO:this.copyMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Denoise:this.copyMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Depth:this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this._renderPass(e,this.depthRenderMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Normal:this.copyMaterial.uniforms.tDiffuse.value=this.normalTexture||null,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Default:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=ei,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t),this.blendMaterial.uniforms.intensity.value=this.blendIntensity,this.blendMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this._renderPass(e,this.blendMaterial,this.renderToScreen?null:t);break;default:console.warn("THREE.GTAOPass: Unknown output type.")}}_renderPass(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this._fsQuad.material=t,this._fsQuad.render(e),e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_renderOverride(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s=t.clearColor||s,r=t.clearAlpha||r,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this.scene.overrideMaterial=t,e.render(this.scene,this.camera),this.scene.overrideMaterial=null,e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_overrideVisibility(){let e=this.scene,t=this._visibilityCache;e.traverse(function(n){(n.isPoints||n.isLine||n.isLine2)&&n.visible&&(n.visible=!1,t.push(n))})}_restoreVisibility(){let e=this._visibilityCache;for(let t=0;t<e.length;t++)e[t].visible=!0;e.length=0}_generateNoise(e=64){let t=new _h,n=e*e*4,s=new Uint8Array(n);for(let o=0;o<e;o++)for(let a=0;a<e;a++){let l=o,c=a;s[(o*e+a)*4]=(t.noise(l,c)*.5+.5)*255,s[(o*e+a)*4+1]=(t.noise(l+e,c)*.5+.5)*255,s[(o*e+a)*4+2]=(t.noise(l,c+e)*.5+.5)*255,s[(o*e+a)*4+3]=(t.noise(l+e,c+e)*.5+.5)*255}let r=new ns(s,e,e,gi,ri);return r.wrapS=Xn,r.wrapT=Xn,r.needsUpdate=!0,r}};sl.OUTPUT={Off:-1,Default:0,Diffuse:1,Depth:2,Normal:3,AO:4,Denoise:5};Tn();var Mh=new URL("./engine/",import.meta.url),Ut={state:"off",ambient:null,mem:null,mod:null,gpu:"off",gpuError:null,error:null,adapter:null,ms:0},yd=()=>new URLSearchParams(location.search),Bm=null,_d=(i=8e3)=>Bm||(Bm=$M(i));async function $M(i){try{if(typeof navigator>"u"||!navigator.gpu||typeof navigator.gpu.requestAdapter!="function")return Ut.gpuError="navigator.gpu is missing",!1;if(yd().get("gpu")==="0")return Ut.gpuError="turned off with ?gpu=0",!1;let e=await Promise.race([navigator.gpu.requestAdapter(),new Promise(t=>setTimeout(()=>t(null),i))]);return e||(Ut.gpuError="no WebGPU adapter within "+i+" ms"),!!e}catch(e){return Ut.gpuError=String(e&&e.message||e),!1}}function Md(){let i=yd().get("gpu");if(i==="0")return!1;if(i==="1")return!0;try{return localStorage.getItem("n0ise-gpu")==="1"}catch{return!1}}var Ro=null;function Sd(i=!1){return Ro&&(!i||Ut.gpu==="ready")?Ro:Ro&&i?Ro=Ro.then(()=>zm()):Ro=(async()=>{let e=performance.now();try{if(typeof WebAssembly!="object"||yd().get("rust")==="0")return Ut.state="unavailable",Ut.error="disabled",Ut;Ut.state="loading";let t=await import(new URL("n0engine.js",Mh).href),n=await t.default({module_or_path:new URL("n0engine_bg.wasm",Mh)});Ut.mod=t,Ut.mem=n.memory,Ut.state="ready",Ut.ms=performance.now()-e}catch(t){Ut.state="unavailable",Ut.error=String(t&&t.message||t)}return i&&await zm(),Ut})()}async function zm(){if(Ut.gpu==="ready"||Ut.gpu==="unavailable")return Ut;Ut.gpu="loading";try{if(!await _d())throw new Error("WebGPU not available");let i=await import(new URL("gpu/n0engine_gpu.js",Mh).href);if(await i.default({module_or_path:new URL("gpu/n0engine_gpu_bg.wasm",Mh)}),!i.N0Frame)throw new Error("this build has no N0Frame");Ut.gpuMod=i,Ut.gpu="ready"}catch(i){Ut.gpu="unavailable",Ut.gpuError=String(i&&i.message||i)}return Ut}function Sh(i,e,t,n,s,r){if(Ut.state!=="ready"||!Ut.mod||!Ut.mod.N0Ambient)return null;try{return new Ut.mod.N0Ambient(i,e,new Float32Array(t),new Float32Array(n),s,r)}catch(o){return Ut.error=String(o&&o.message||o),null}}var rl=(i,e,t=Float32Array)=>new t(Ut.mem.buffer,i,e);Tn();Tn();Tn();function km(i,e=!1){let t=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),s=new Set(Object.keys(i[0].morphAttributes)),r={},o={},a=i[0].morphTargetsRelative,l=new nn;l.morphTargetsRelative=a;let c=0;for(let h=0;h<i.length;++h){let u=i[h],d=0,p=0;if(t!==(u.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let m in u.attributes){if(!n.has(m))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+m+'" attribute exists among all geometries, or in none of them.'),null;r[m]===void 0&&(r[m]=[]),r[m].push(u.attributes[m]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==u.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let m in u.morphAttributes){if(!s.has(m))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;if(u.morphAttributes[m].length!==i[0].morphAttributes[m].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have the same number of morph targets for the "'+m+'" morph attribute.'),null;o[m]===void 0&&(o[m]=[]),o[m].push(u.morphAttributes[m]),p++}if(p!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of morph attributes."),null;if(e){let m;if(t)m=u.index.count;else if(u.attributes.position!==void 0)m=u.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,m,h),c+=m}}if(t){let h=0,u=[];for(let d=0;d<i.length;++d){let p=i[d].index;for(let m=0;m<p.count;++m)u.push(p.getX(m)+h);h+=i[d].attributes.position.count}l.setIndex(u)}for(let h in r){let u=Hm(r[h]);if(!u)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,u)}for(let h in o){let u=o[h][0].length;if(u!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let d=0;d<u;++d){let p=[];for(let S=0;S<o[h].length;++S)p.push(o[h][S][d]);let m=Hm(p);if(!m)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(m)}}}return l}function Hm(i){let e,t,n,s=-1,r=0;for(let c=0;c<i.length;++c){let h=i[c];if(e===void 0&&(e=h.array.constructor),e!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=h.itemSize),t!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=h.gpuType),s!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*t}let o=new e(r),a=new Cn(o,t,n),l=0;for(let c=0;c<i.length;++c){let h=i[c];if(h.isInterleavedBufferAttribute){let u=l/t;for(let d=0,p=h.count;d<p;d++)for(let m=0;m<t;m++){let S=h.getComponent(d,m);a.setComponent(d+u,m,S)}}else o.set(h.array,l);l+=h.count*t}return s!==void 0&&(a.gpuType=s),a}function bd(i,e){if(e===Xu)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),i;if(e===Mo||e===Ka){let t=i.getIndex();if(t===null){let r=[],o=i.getAttribute("position");if(o!==void 0){for(let a=0;a<o.count;a++)r.push(a);i.setIndex(r),t=i.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),i}let n=t.count-2,s=[];if(e===Mo)for(let r=1;r<=n;r++)s.push(t.getX(0)),s.push(t.getX(r)),s.push(t.getX(r+1));else for(let r=0;r<n;r++)r%2===0?(s.push(t.getX(r)),s.push(t.getX(r+1)),s.push(t.getX(r+2))):(s.push(t.getX(r+2)),s.push(t.getX(r+1)),s.push(t.getX(r)));return s.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles."),i.setIndex(s),i.clearGroups(),i}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),i}function Gm(i){let e=new Map,t=new Map,n=i.clone();return Vm(i,n,function(s,r){e.set(r,s),t.set(s,r)}),n.traverse(function(s){if(!s.isSkinnedMesh)return;let r=s,o=e.get(s),a=o.skeleton.bones;r.skeleton=o.skeleton.clone(),r.bindMatrix.copy(o.bindMatrix),r.skeleton.bones=a.map(function(l){return t.get(l)}),r.bind(r.skeleton,r.bindMatrix)}),n}function Vm(i,e,t){t(i,e);for(let n=0;n<i.children.length;n++)Vm(i.children[n],e.children[n],t)}var bh=class extends rs{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new Pd(t)}),this.register(function(t){return new Id(t)}),this.register(function(t){return new Ld(t)}),this.register(function(t){return new kd(t)}),this.register(function(t){return new Gd(t)}),this.register(function(t){return new Vd(t)}),this.register(function(t){return new Nd(t)}),this.register(function(t){return new Ud(t)}),this.register(function(t){return new Fd(t)}),this.register(function(t){return new Od(t)}),this.register(function(t){return new Cd(t)}),this.register(function(t){return new Bd(t)}),this.register(function(t){return new Dd(t)}),this.register(function(t){return new Hd(t)}),this.register(function(t){return new zd(t)}),this.register(function(t){return new Ad(t)}),this.register(function(t){return new Eh(t,Gt.EXT_MESHOPT_COMPRESSION)}),this.register(function(t){return new Eh(t,Gt.KHR_MESHOPT_COMPRESSION)}),this.register(function(t){return new Wd(t)})}load(e,t,n,s){let r=this,o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){let c=Us.extractUrlBase(e);o=Us.resolveURL(c,this.path)}else o=Us.extractUrlBase(e);this.manager.itemStart(e);let a=function(c){s?s(c):console.error(c),r.manager.itemError(e),r.manager.itemEnd(e)},l=new fo(this.manager);l.setPriority(this.priority),l.setCache(this.cache),l.setPath(this.path),l.setResponseType("arraybuffer"),l.setRequestHeader(this.requestHeader),l.setWithCredentials(this.withCredentials),l.load(e,function(c){try{r.parse(c,o,function(h){t(h),r.manager.itemEnd(e)},a)}catch(h){a(h)}},n,a)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,s){let r,o={},a={},l=new TextDecoder;if(typeof e=="string")r=JSON.parse(e);else if(e instanceof ArrayBuffer)if(l.decode(new Uint8Array(e,0,4))===Km){try{o[Gt.KHR_BINARY_GLTF]=new Xd(e)}catch(u){s&&s(u);return}r=JSON.parse(o[Gt.KHR_BINARY_GLTF].content)}else r=JSON.parse(l.decode(e));else r=e;if(r.asset===void 0||r.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let c=new jd(r,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){let u=this.pluginCallbacks[h](c);u.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[u.name]=u,o[u.name]=!0}if(r.extensionsUsed)for(let h=0;h<r.extensionsUsed.length;++h){let u=r.extensionsUsed[h],d=r.extensionsRequired||[];switch(u){case Gt.KHR_MATERIALS_UNLIT:o[u]=new Rd;break;case Gt.KHR_DRACO_MESH_COMPRESSION:o[u]=new qd(r,this.dracoLoader);break;case Gt.KHR_TEXTURE_TRANSFORM:o[u]=new Yd;break;case Gt.KHR_MESH_QUANTIZATION:o[u]=new Kd;break;default:d.indexOf(u)>=0&&a[u]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+u+'".')}}c.setExtensions(o),c.setPlugins(a),c.parse(n,s)}parseAsync(e,t){let n=this;return new Promise(function(s,r){n.parse(e,t,s,r)})}};function ZM(){let i={};return{get:function(e){return i[e]},add:function(e,t){i[e]=t},remove:function(e){delete i[e]},removeAll:function(){i={}}}}function On(i,e,t){let n=i.json.materials[e];return n.extensions&&n.extensions[t]?n.extensions[t]:null}var Gt={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DIFFUSE_ROUGHNESS:"KHR_materials_diffuse_roughness",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",KHR_MESHOPT_COMPRESSION:"KHR_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},Ad=class{constructor(e){this.parser=e,this.name=Gt.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,s=t.length;n<s;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n="light:"+e,s=t.cache.get(n);if(s)return s;let r=t.json,l=((r.extensions&&r.extensions[this.name]||{}).lights||[])[e],c,h=new $e(16777215);l.color!==void 0&&h.setRGB(l.color[0],l.color[1],l.color[2],hi);let u=l.range!==void 0?l.range:0;switch(l.type){case"directional":c=new tr(h),c.target.position.set(0,0,-1),c.add(c.target);break;case"point":c=new Mn(h),c.distance=u;break;case"spot":c=new Ds(h),c.distance=u,l.spot=l.spot||{},l.spot.innerConeAngle=l.spot.innerConeAngle!==void 0?l.spot.innerConeAngle:0,l.spot.outerConeAngle=l.spot.outerConeAngle!==void 0?l.spot.outerConeAngle:Math.PI/4,c.angle=l.spot.outerConeAngle,c.penumbra=1-l.spot.innerConeAngle/l.spot.outerConeAngle,c.target.position.set(0,0,-1),c.add(c.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+l.type)}return c.position.set(0,0,0),ds(c,l),l.intensity!==void 0&&(c.intensity=l.intensity),c.name=t.createUniqueName(l.name||"light_"+e),s=Promise.resolve(c),t.cache.add(n,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],a=(r.extensions&&r.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(l){return n._getNodeRef(t.cache,a,l)})}},Rd=class{constructor(){this.name=Gt.KHR_MATERIALS_UNLIT}getMaterialType(){return Kt}extendParams(e,t,n){let s=[];e.color=new $e(1,1,1),e.opacity=1;let r=t.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){let o=r.baseColorFactor;e.color.setRGB(o[0],o[1],o[2],hi),e.opacity=o[3]}r.baseColorTexture!==void 0&&s.push(n.assignTexture(e,"map",r.baseColorTexture,on))}return Promise.all(s)}},Cd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},Pd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatMap",n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatRoughnessMap",n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(s.push(this.parser.assignTexture(t,"clearcoatNormalMap",n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let r=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Re(r,r)}return Promise.all(s)}},Id=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.diffuseRoughness=n.diffuseRoughnessFactor!==void 0?n.diffuseRoughnessFactor:0,n.diffuseRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"diffuseRoughnessMap",n.diffuseRoughnessTexture)),Promise.all(s)}},Ld=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_DISPERSION}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion!==void 0?n.dispersion:0),Promise.resolve()}},Dd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceMap",n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceThicknessMap",n.iridescenceThicknessTexture)),Promise.all(s)}},Nd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_SHEEN}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(t.sheenColor=new $e(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let r=n.sheenColorFactor;t.sheenColor.setRGB(r[0],r[1],r[2],hi)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenColorMap",n.sheenColorTexture,on)),n.sheenRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenRoughnessMap",n.sheenRoughnessTexture)),Promise.all(s)}},Ud=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&s.push(this.parser.assignTexture(t,"transmissionMap",n.transmissionTexture)),Promise.all(s)}},Fd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_VOLUME}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.thickness=n.thicknessFactor!==void 0?n.thicknessFactor:0,n.thicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"thicknessMap",n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let r=n.attenuationColor||[1,1,1];return t.attenuationColor=new $e().setRGB(r[0],r[1],r[2],hi),Promise.all(s)}},Od=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_IOR}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);return n===null||(t.ior=n.ior!==void 0?n.ior:1.5,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},Bd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_SPECULAR}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.specularIntensity=n.specularFactor!==void 0?n.specularFactor:1,n.specularTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularIntensityMap",n.specularTexture));let r=n.specularColorFactor||[1,1,1];return t.specularColor=new $e().setRGB(r[0],r[1],r[2],hi),n.specularColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularColorMap",n.specularColorTexture,on)),Promise.all(s)}},zd=class{constructor(e){this.parser=e,this.name=Gt.EXT_MATERIALS_BUMP}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.bumpScale=n.bumpFactor!==void 0?n.bumpFactor:1,n.bumpTexture!==void 0&&s.push(this.parser.assignTexture(t,"bumpMap",n.bumpTexture)),Promise.all(s)}},Hd=class{constructor(e){this.parser=e,this.name=Gt.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return On(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=On(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&s.push(this.parser.assignTexture(t,"anisotropyMap",n.anisotropyTexture)),Promise.all(s)}},kd=class{constructor(e){this.parser=e,this.name=Gt.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,s=n.textures[e];if(!s.extensions||!s.extensions[this.name])return null;let r=s.extensions[this.name],o=t.options.ktx2Loader;if(!o){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,r.source,o)}},Gd=class{constructor(e){this.parser=e,this.name=Gt.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},Vd=class{constructor(e){this.parser=e,this.name=Gt.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},Eh=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let s=n.extensions[this.name],r=this.parser.getDependency("buffer",s.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(a){let l=s.byteOffset||0,c=s.byteLength||0,h=s.count,u=s.byteStride,d=new Uint8Array(a,l,c);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(h,u,d,s.mode,s.filter).then(function(p){return p.buffer}):o.ready.then(function(){let p=new ArrayBuffer(h*u);return o.decodeGltfBuffer(new Uint8Array(p),h,u,d,s.mode,s.filter),p})})}else return null}},Wd=class{constructor(e){this.name=Gt.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let s=t.meshes[n.mesh];for(let c of s.primitives)if(c.mode!==Di.TRIANGLES&&c.mode!==Di.TRIANGLE_STRIP&&c.mode!==Di.TRIANGLE_FAN&&c.mode!==void 0)return null;let o=n.extensions[this.name].attributes,a=[],l={};for(let c in o)a.push(this.parser.getDependency("accessor",o[c]).then(h=>(l[c]=h,l[c])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(c=>{let h=c.pop(),u=h.isGroup?h.children:[h],d=c[0].count,p=[];for(let m of u){let S=new lt,g=new F,f=new yn,v=new F(1,1,1),M=new Ci(m.geometry,m.material,d);for(let T=0;T<d;T++)l.TRANSLATION&&g.fromBufferAttribute(l.TRANSLATION,T),l.ROTATION&&f.fromBufferAttribute(l.ROTATION,T),l.SCALE&&v.fromBufferAttribute(l.SCALE,T),M.setMatrixAt(T,S.compose(g,f,v));let _=null;for(let T in l)if(T==="_COLOR_0"){let A=l[T];M.instanceColor=new ws(A.array,A.itemSize,A.normalized)}else if(T!=="TRANSLATION"&&T!=="ROTATION"&&T!=="SCALE"){if(_===null){let y=M.geometry;_=new nn,_.name=y.name;for(let b in y.attributes)_.setAttribute(b,y.attributes[b]);for(let b in y.morphAttributes)_.morphAttributes[b]=y.morphAttributes[b];y.index!==null&&_.setIndex(y.index),_.morphTargetsRelative=y.morphTargetsRelative;for(let b of y.groups)_.addGroup(b.start,b.count,b.materialIndex);y.boundingBox!==null&&(_.boundingBox=y.boundingBox.clone()),y.boundingSphere!==null&&(_.boundingSphere=y.boundingSphere.clone()),_.drawRange.start=y.drawRange.start,_.drawRange.count=y.drawRange.count,_.userData=Object.assign({},y.userData),M.geometry=_}let A=l[T];_.setAttribute(T,new ws(A.array,A.itemSize,A.normalized))}cn.prototype.copy.call(M,m),this.parser.assignFinalMaterial(M),p.push(M)}return h.isGroup?(h.clear(),h.add(...p),h):p[0]}))}},Km="glTF",ol=12,Wm={JSON:1313821514,BIN:5130562},Xd=class{constructor(e){this.name=Gt.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,ol),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==Km)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let s=this.header.length-ol,r=new DataView(e,ol),o=0;for(;o<s;){let a=r.getUint32(o,!0);o+=4;let l=r.getUint32(o,!0);if(o+=4,l===Wm.JSON){let c=new Uint8Array(e,ol+o,a);this.content=n.decode(c)}else if(l===Wm.BIN){let c=ol+o;this.body=e.slice(c,c+a)}o+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},qd=class{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=Gt.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,s=this.dracoLoader,r=e.extensions[this.name].bufferView,o=e.extensions[this.name].attributes,a={},l={},c={};for(let h in o){let u=Zd[h]||h.toLowerCase();a[u]=o[h]}for(let h in e.attributes){let u=Zd[h]||h.toLowerCase();if(o[h]!==void 0){let d=n.accessors[e.attributes[h]],p=Co[d.componentType];c[u]=p.name,l[u]=d.normalized===!0}}return t.getDependency("bufferView",r).then(function(h){return new Promise(function(u,d){s.decodeDracoFile(h,function(p){for(let m in p.attributes){let S=p.attributes[m],g=l[m];g!==void 0&&(S.normalized=g)}u(p)},a,c,hi,d)})})}},Yd=class{constructor(){this.name=Gt.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let n=Math.cos(e.rotation),s=Math.sin(e.rotation);e.matrix.set(e.repeat.x*n,e.repeat.y*s,e.offset.x,-e.repeat.x*s,e.repeat.y*n,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},Kd=class{constructor(){this.name=Gt.KHR_MESH_QUANTIZATION}},Th=class extends ss{constructor(e,t,n,s){super(e,t,n,s)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s*3+s;for(let o=0;o!==s;o++)t[o]=n[r+o];return t}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=a*2,c=a*3,h=s-t,u=(n-t)/h,d=u*u,p=d*u,m=e*c,S=m-c,g=-2*p+3*d,f=p-d,v=1-g,M=f-d+u;for(let _=0;_!==a;_++){let T=o[S+_+a],A=o[S+_+l]*h,y=o[m+_+a],b=o[m+_]*h;r[_]=v*T+M*A+g*y+f*b}return r}},JM=new yn,$d=class extends Th{interpolate_(e,t,n,s){let r=super.interpolate_(e,t,n,s);return JM.fromArray(r).normalize().toArray(r),r}},Di={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},Co={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},Xm={9728:Pn,9729:Hn,9984:Ec,9985:yo,9986:Tr,9987:Li},qm={33071:Ai,33648:Qr,10497:Xn},Ed={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Zd={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},ir={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},jM={CUBICSPLINE:void 0,LINEAR:dr,STEP:ur},Td={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function QM(i){return i.DefaultMaterial===void 0&&(i.DefaultMaterial=new gn({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:os})),i.DefaultMaterial}function Ar(i,e,t){for(let n in t.extensions)i[n]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[n]=t.extensions[n])}function ds(i,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(i.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function e1(i,e,t){let n=!1,s=!1,r=!1;for(let c=0,h=e.length;c<h;c++){let u=e[c];if(u.POSITION!==void 0&&(n=!0),u.NORMAL!==void 0&&(s=!0),u.COLOR_0!==void 0&&(r=!0),n&&s&&r)break}if(!n&&!s&&!r)return Promise.resolve(i);let o=[],a=[],l=[];for(let c=0,h=e.length;c<h;c++){let u=e[c];if(n){let d=u.POSITION!==void 0?t.getDependency("accessor",u.POSITION):i.attributes.position;o.push(d)}if(s){let d=u.NORMAL!==void 0?t.getDependency("accessor",u.NORMAL):i.attributes.normal;a.push(d)}if(r){let d=u.COLOR_0!==void 0?t.getDependency("accessor",u.COLOR_0):i.attributes.color;l.push(d)}}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l)]).then(function(c){let h=c[0],u=c[1],d=c[2];return n&&(i.morphAttributes.position=h),s&&(i.morphAttributes.normal=u),r&&(i.morphAttributes.color=d),i.morphTargetsRelative=!0,i})}function t1(i,e){if(i.updateMorphTargets(),e.weights!==void 0)for(let t=0,n=e.weights.length;t<n;t++)i.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){let t=e.extras.targetNames;if(i.morphTargetInfluences.length===t.length){i.morphTargetDictionary={};for(let n=0,s=t.length;n<s;n++)i.morphTargetDictionary[t[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function n1(i){let e,t=i.extensions&&i.extensions[Gt.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+wd(t.attributes):e=i.indices+":"+wd(i.attributes)+":"+i.mode,i.targets!==void 0)for(let n=0,s=i.targets.length;n<s;n++)e+=":"+wd(i.targets[n]);return e}function wd(i){let e="",t=Object.keys(i).sort();for(let n=0,s=t.length;n<s;n++)e+=t[n]+":"+i[t[n]]+";";return e}function Jd(i){switch(i){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function i1(i){return i.search(/\.jpe?g($|\?)/i)>0||i.search(/^data\:image\/jpeg/)===0?"image/jpeg":i.search(/\.webp($|\?)/i)>0||i.search(/^data\:image\/webp/)===0?"image/webp":i.search(/\.ktx2($|\?)/i)>0||i.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}var s1=new lt,jd=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new ZM,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,s=-1,r=!1,o=-1;if(typeof navigator<"u"&&typeof navigator.userAgent<"u"){let a=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(a)===!0;let l=a.match(/Version\/(\d+)/);s=n&&l?parseInt(l[1],10):-1,r=a.indexOf("Firefox")>-1,o=r?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&s<17||r&&o<98?(this.textureLoader=new Ra(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)):(this.textureLoader=new La(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new fo(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType("arraybuffer"),(this.options.withCredentials||this.options.crossOrigin==="use-credentials")&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,s=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(o){let a={scene:o[0][s.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:s.asset,parser:n,userData:{}};return Ar(r,a,s),ds(a,s),Promise.all(n._invokeAll(function(l){return l.afterRoot&&l.afterRoot(a)})).then(function(){for(let l of a.scenes)l.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let s=0,r=t.length;s<r;s++){let o=t[s].joints;for(let a=0,l=o.length;a<l;a++)e[o[a]].isBone=!0}for(let s=0,r=e.length;s<r;s++){let o=e[s];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(n[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let s=n.clone(),r=(o,a)=>{let l=this.associations.get(o);l!=null&&this.associations.set(a,l);for(let[c,h]of o.children.entries())r(h,a.children[c])};return r(n,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let s=e(t[n]);if(s)return s}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let s=0;s<t.length;s++){let r=e(t[s]);r&&n.push(r)}return n}getDependency(e,t){let n=e+":"+t,s=this.cache.get(n);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(r){return r.loadNode&&r.loadNode(t)});break;case"mesh":s=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(n,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(r,o){return n.getDependency(e,o)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[Gt.KHR_BINARY_GLTF].body);let s=this.options;return new Promise(function(r,o){n.load(Us.resolveURL(t.uri,s.path),r,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(n){let s=t.byteLength||0,r=t.byteOffset||0;return n.slice(r,r+s)})}loadAccessor(e){let t=this,n=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){let o=Ed[s.type],a=Co[s.componentType],l=s.normalized===!0,c=new a(s.count*o);return Promise.resolve(new Cn(c,o,l))}let r=[];return s.bufferView!==void 0?r.push(this.getDependency("bufferView",s.bufferView)):r.push(null),s.sparse!==void 0&&(r.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(r).then(function(o){let a=o[0],l=Ed[s.type],c=Co[s.componentType],h=c.BYTES_PER_ELEMENT,u=h*l,d=s.byteOffset||0,p=s.bufferView!==void 0?n.bufferViews[s.bufferView].byteStride:void 0,m=s.normalized===!0,S,g;if(p&&p!==u){let f=Math.floor(d/p),v="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+f+":"+s.count,M=t.cache.get(v);M||(S=new c(a,f*p,s.count*p/h),M=new pr(S,p/h),t.cache.add(v,M)),g=new $s(M,l,d%p/h,m)}else a===null?S=new c(s.count*l):S=new c(a,d,s.count*l),g=new Cn(S,l,m);if(s.sparse!==void 0){let f=Ed.SCALAR,v=Co[s.sparse.indices.componentType],M=s.sparse.indices.byteOffset||0,_=s.sparse.values.byteOffset||0,T=new v(o[1],M,s.sparse.count*f),A=new c(o[2],_,s.sparse.count*l);a!==null&&(g=new Cn(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let y=0,b=T.length;y<b;y++){let L=T[y];if(g.setX(L,A[y*l]),l>=2&&g.setY(L,A[y*l+1]),l>=3&&g.setZ(L,A[y*l+2]),l>=4&&g.setW(L,A[y*l+3]),l>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=m}return g})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,o=t.images[r],a=this.textureLoader;if(o.uri){let l=n.manager.getHandler(o.uri);l!==null&&(a=l)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){let s=this,r=this.json,o=r.textures[e],a=r.images[t],l=(a.uri||a.bufferView)+":"+o.sampler;if(this.textureCache[l])return this.textureCache[l];let c=this.loadImageSource(t,n).then(function(h){h.flipY=!1,h.name=o.name||a.name||"",h.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(h.name=a.uri);let d=(r.samplers||{})[o.sampler]||{};return h.magFilter=Xm[d.magFilter]||Hn,h.minFilter=Xm[d.minFilter]||Li,h.wrapS=qm[d.wrapS]||Xn,h.wrapT=qm[d.wrapT]||Xn,h.generateMipmaps=!h.isCompressedTexture&&h.minFilter!==Pn&&h.minFilter!==Hn,s.associations.set(h,{textures:e}),h}).catch(function(){return null});return this.textureCache[l]=c,c}loadImageSource(e,t){let n=this,s=this.json,r=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(d=>d.clone());let o=s.images[e],a=self.URL||self.webkitURL,l=o.uri||"",c=!1,h;if(t.isKTX2Loader===!0&&o.bufferView!==void 0)h=n.getDependency("bufferView",o.bufferView).then(function(d){return new Promise(function(p,m){t.parse(d,p,m)})});else{if(o.bufferView!==void 0)l=n.getDependency("bufferView",o.bufferView).then(function(d){c=!0;let p=new Blob([d],{type:o.mimeType});return l=a.createObjectURL(p),l});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");h=Promise.resolve(l).then(function(d){return new Promise(function(p,m){let S=p;t.isImageBitmapLoader===!0&&(S=function(g){let f=new qn(g);f.needsUpdate=!0,p(f)}),t.load(Us.resolveURL(d,r.path),S,void 0,m)})})}let u=h.then(function(d){return c===!0&&a.revokeObjectURL(l),ds(d,o),d.userData.mimeType=o.mimeType||i1(o.uri),d}).catch(function(d){throw console.error("THREE.GLTFLoader: Couldn't load texture",l),d});return this.sourceCache[e]=u,u}assignTexture(e,t,n,s){let r=this;return this.getDependency("texture",n.index).then(function(o){if(!o)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(o=o.clone(),o.channel=n.texCoord),r.extensions[Gt.KHR_TEXTURE_TRANSFORM]){let a=n.extensions!==void 0?n.extensions[Gt.KHR_TEXTURE_TRANSFORM]:void 0;if(a){let l=r.associations.get(o);o=r.extensions[Gt.KHR_TEXTURE_TRANSFORM].extendTexture(o,a),r.associations.set(o,l)}}return s!==void 0&&(o.colorSpace=s),e[t]=o,o})}assignFinalMaterial(e){let t=e.geometry,n=e.material,s=t.attributes.tangent===void 0,r=t.attributes.color!==void 0,o=t.attributes.normal===void 0;if(e.isPoints){let a="PointsMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new Pi,ti.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,l.sizeAttenuation=!1,this.cache.add(a,l)),n=l}else if(e.isLine){let a="LineBasicMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new ao,ti.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,this.cache.add(a,l)),n=l}if(s||r||o){let a="ClonedMaterial:"+n.uuid+":";s&&(a+="derivative-tangents:"),r&&(a+="vertex-colors:"),o&&(a+="flat-shading:");let l=this.cache.get(a);l||(l=n.clone(),r&&(l.vertexColors=!0),o&&(l.flatShading=!0),s&&(l.normalScale&&(l.normalScale.y*=-1),l.clearcoatNormalScale&&(l.clearcoatNormalScale.y*=-1)),this.cache.add(a,l),this.associations.set(l,this.associations.get(n))),n=l}e.material=n}getMaterialType(){return gn}loadMaterial(e){let t=this,n=this.json,s=this.extensions,r=n.materials[e],o,a={},l=r.extensions||{},c=[];if(l[Gt.KHR_MATERIALS_UNLIT]){let u=s[Gt.KHR_MATERIALS_UNLIT];o=u.getMaterialType(),c.push(u.extendParams(a,r,t))}else{let u=r.pbrMetallicRoughness||{};if(a.color=new $e(1,1,1),a.opacity=1,Array.isArray(u.baseColorFactor)){let d=u.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],hi),a.opacity=d[3]}u.baseColorTexture!==void 0&&c.push(t.assignTexture(a,"map",u.baseColorTexture,on)),a.metalness=u.metallicFactor!==void 0?u.metallicFactor:1,a.roughness=u.roughnessFactor!==void 0?u.roughnessFactor:1,u.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(a,"metalnessMap",u.metallicRoughnessTexture)),c.push(t.assignTexture(a,"roughnessMap",u.metallicRoughnessTexture))),o=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(e,a)})))}r.doubleSided===!0&&(a.side=Sn);let h=r.alphaMode||Td.OPAQUE;if(h===Td.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,h===Td.MASK&&(a.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&o!==Kt&&(c.push(t.assignTexture(a,"normalMap",r.normalTexture)),a.normalScale=new Re(1,1),r.normalTexture.scale!==void 0)){let u=r.normalTexture.scale;a.normalScale.set(u,u)}if(r.occlusionTexture!==void 0&&o!==Kt&&(c.push(t.assignTexture(a,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&o!==Kt){let u=r.emissiveFactor;a.emissive=new $e().setRGB(u[0],u[1],u[2],hi)}return r.emissiveTexture!==void 0&&o!==Kt&&c.push(t.assignTexture(a,"emissiveMap",r.emissiveTexture,on)),Promise.all(c).then(function(){let u=new o(a);return r.name&&(u.name=r.name),ds(u,r),t.associations.set(u,{materials:e}),r.extensions&&Ar(s,u,r),u})}createUniqueName(e){let t=mn.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,n=this.extensions,s=this.primitiveCache;function r(a){return n[Gt.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,t).then(function(l){return Ym(l,a,t)})}let o=[];for(let a=0,l=e.length;a<l;a++){let c=e[a],h=n1(c),u=s[h];if(u)o.push(u.promise);else{let d;c.extensions&&c.extensions[Gt.KHR_DRACO_MESH_COMPRESSION]?d=r(c):d=Ym(new nn,c,t),c.mode===Di.TRIANGLE_STRIP?d=d.then(p=>bd(p,Ka)):c.mode===Di.TRIANGLE_FAN&&(d=d.then(p=>bd(p,Mo))),s[h]={primitive:c,promise:d},o.push(d)}}return Promise.all(o)}loadMesh(e){let t=this,n=this.json,s=this.extensions,r=n.meshes[e],o=r.primitives,a=[];for(let l=0,c=o.length;l<c;l++){let h=o[l].material===void 0?QM(this.cache):this.getDependency("material",o[l].material);a.push(h)}return a.push(t.loadGeometries(o)),Promise.all(a).then(async function(l){let c=l.slice(0,l.length-1),h=l[l.length-1],u=[];for(let p=0,m=h.length;p<m;p++){let S=h[p],g=o[p],f,v=c[p];if(g.mode===Di.TRIANGLES||g.mode===Di.TRIANGLE_STRIP||g.mode===Di.TRIANGLE_FAN||g.mode===void 0){let M=r.isSkinnedMesh===!0,_=S.hasAttribute("skinIndex")&&S.hasAttribute("skinWeight");M&&_===!1&&console.warn("THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled."),f=M&&_?new aa(S,v):new ge(S,v),f.isSkinnedMesh===!0&&f.normalizeSkinWeights()}else if(g.mode===Di.LINES)f=new ca(S,v);else if(g.mode===Di.LINE_STRIP)f=new mr(S,v);else if(g.mode===Di.LINE_LOOP)f=new ha(S,v);else if(g.mode===Di.POINTS)f=new Vi(S,v);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(f.geometry.morphAttributes).length>0&&t1(f,r),f.name=t.createUniqueName(r.name||"mesh_"+e),ds(f,r),g.extensions&&Ar(s,f,g),t.assignFinalMaterial(f),u.push(f)}for(let p=0,m=u.length;p<m;p++)t.associations.set(u[p],{meshes:e,primitives:p});if(u.length===1)return r.extensions&&Ar(s,u[0],r),u[0];let d=new dt;r.extensions&&Ar(s,d,r),t.associations.set(d,{meshes:e});for(let p=0,m=u.length;p<m;p++)d.add(u[p]);return d})}loadCamera(e){let t,n=this.json.cameras[e],s=n[n.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?t=new Wn(ch.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):n.type==="orthographic"&&(t=new Ns(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),ds(t,n),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],n=[];for(let s=0,r=t.joints.length;s<r;s++)n.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",t.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(s){let r=s.pop(),o=s,a=[],l=[];for(let c=0,h=o.length;c<h;c++){let u=o[c];if(u){a.push(u);let d=new lt;r!==null&&d.fromArray(r.array,c*16),l.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[c])}return new la(a,l)})}loadAnimation(e){let t=this.json,n=this,s=t.animations[e],r=s.name?s.name:"animation_"+e,o=[],a=[],l=[],c=[],h=[];for(let u=0,d=s.channels.length;u<d;u++){let p=s.channels[u],m=s.samplers[p.sampler],S=p.target,g=S.node,f=s.parameters!==void 0?s.parameters[m.input]:m.input,v=s.parameters!==void 0?s.parameters[m.output]:m.output;S.node!==void 0&&(o.push(this.getDependency("node",g)),a.push(this.getDependency("accessor",f)),l.push(this.getDependency("accessor",v)),c.push(m),h.push(S))}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l),Promise.all(c),Promise.all(h)]).then(function(u){let d=u[0],p=u[1],m=u[2],S=u[3],g=u[4],f=[];for(let M=0,_=d.length;M<_;M++){let T=d[M],A=p[M],y=m[M],b=S[M],L=g[M];if(T===void 0)continue;T.updateMatrix&&T.updateMatrix();let R=n._createAnimationTracks(T,A,y,b,L);if(R)for(let U=0;U<R.length;U++)f.push(R[U])}let v=new Aa(r,void 0,f);return ds(v,s),v})}createNodeMesh(e){let t=this.json,n=this,s=t.nodes[e];return s.mesh===void 0?null:n.getDependency("mesh",s.mesh).then(function(r){let o=n._getNodeRef(n.meshCache,s.mesh,r);return s.weights!==void 0&&o.traverse(function(a){if(a.isMesh)for(let l=0,c=s.weights.length;l<c;l++)a.morphTargetInfluences[l]=s.weights[l]}),o})}loadNode(e){let t=this.json,n=this,s=t.nodes[e],r=n._loadNodeShallow(e),o=[],a=s.children||[];for(let c=0,h=a.length;c<h;c++)o.push(n.getDependency("node",a[c]));let l=s.skin===void 0?Promise.resolve(null):n.getDependency("skin",s.skin);return Promise.all([r,Promise.all(o),l]).then(function(c){let h=c[0],u=c[1],d=c[2];d!==null&&h.traverse(function(p){p.isSkinnedMesh&&p.bind(d,s1)});for(let p=0,m=u.length;p<m;p++)h.add(u[p]);if(h.userData.pivot!==void 0&&u.length>0){let p=h.userData.pivot,m=u[0];h.pivot=new F().fromArray(p),h.position.x-=p[0],h.position.y-=p[1],h.position.z-=p[2],m.position.set(0,0,0),delete h.userData.pivot}return h})}_loadNodeShallow(e){let t=this.json,n=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let r=t.nodes[e],o=r.name?s.createUniqueName(r.name):"",a=[],l=s._invokeOne(function(c){return c.createNodeMesh&&c.createNodeMesh(e)});return l&&a.push(l),r.camera!==void 0&&a.push(s.getDependency("camera",r.camera).then(function(c){return s._getNodeRef(s.cameraCache,r.camera,c)})),s._invokeAll(function(c){return c.createNodeAttachment&&c.createNodeAttachment(e)}).forEach(function(c){a.push(c)}),this.nodeCache[e]=Promise.all(a).then(function(c){let h;if(r.isBone===!0?h=new oo:c.length>1?h=new dt:c.length===1?h=c[0]:h=new cn,h!==c[0])for(let u=0,d=c.length;u<d;u++)h.add(c[u]);if(r.name&&(h.userData.name=r.name,h.name=o),ds(h,r),r.extensions&&Ar(n,h,r),r.matrix!==void 0){let u=new lt;u.fromArray(r.matrix),h.applyMatrix4(u)}else r.translation!==void 0&&h.position.fromArray(r.translation),r.rotation!==void 0&&h.quaternion.fromArray(r.rotation),r.scale!==void 0&&h.scale.fromArray(r.scale);if(!s.associations.has(h))s.associations.set(h,{});else if(r.mesh!==void 0&&s.meshCache.refs[r.mesh]>1){let u=s.associations.get(h);s.associations.set(h,{...u})}return s.associations.get(h).nodes=e,h}),this.nodeCache[e]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],s=this,r=new dt;n.name&&(r.name=s.createUniqueName(n.name)),ds(r,n),n.extensions&&Ar(t,r,n);let o=n.nodes||[],a=[];for(let l=0,c=o.length;l<c;l++)a.push(s.getDependency("node",o[l]));return Promise.all(a).then(function(l){for(let h=0,u=l.length;h<u;h++){let d=l[h];d.parent!==null?r.add(Gm(d)):r.add(d)}let c=h=>{let u=new Map;for(let[d,p]of s.associations)(d instanceof ti||d instanceof qn)&&u.set(d,p);return h.traverse(d=>{let p=s.associations.get(d);p!=null&&u.set(d,p)}),u};return s.associations=c(r),r})}_createAnimationTracks(e,t,n,s,r){let o=[],a=e.name?e.name:e.uuid,l=[];function c(p){p.morphTargetInfluences&&l.push(p.name?p.name:p.uuid)}ir[r.path]===ir.weights?(c(e),e.isGroup&&e.children.forEach(c)):l.push(a);let h;switch(ir[r.path]){case ir.weights:h=Ps;break;case ir.rotation:h=Is;break;case ir.translation:case ir.scale:h=Qs;break;default:switch(n.itemSize){case 1:h=Ps;break;case 2:case 3:default:h=Qs;break}break}let u=s.interpolation!==void 0?jM[s.interpolation]:dr,d=this._getArrayFromAccessor(n);for(let p=0,m=l.length;p<m;p++){let S=new h(l[p]+"."+ir[r.path],t.array,d,u);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(S),o.push(S)}return o}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let n=Jd(t.constructor),s=new Float32Array(t.length);for(let r=0,o=t.length;r<o;r++)s[r]=t[r]*n;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(n){let s=this instanceof Is?$d:Th;return new s(this.times,this.values,this.getValueSize()/3,n)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function r1(i,e,t){let n=e.attributes,s=new Yn;if(n.POSITION!==void 0){let a=t.json.accessors[n.POSITION],l=a.min,c=a.max;if(l!==void 0&&c!==void 0){if(s.set(new F(l[0],l[1],l[2]),new F(c[0],c[1],c[2])),a.normalized){let h=Jd(Co[a.componentType]);s.min.multiplyScalar(h),s.max.multiplyScalar(h)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let r=e.targets;if(r!==void 0){let a=new F,l=new F;for(let c=0,h=r.length;c<h;c++){let u=r[c];if(u.POSITION!==void 0){let d=t.json.accessors[u.POSITION],p=d.min,m=d.max;if(p!==void 0&&m!==void 0){if(l.setX(Math.max(Math.abs(p[0]),Math.abs(m[0]))),l.setY(Math.max(Math.abs(p[1]),Math.abs(m[1]))),l.setZ(Math.max(Math.abs(p[2]),Math.abs(m[2]))),d.normalized){let S=Jd(Co[d.componentType]);l.multiplyScalar(S)}a.max(l)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(a)}i.boundingBox=s;let o=new pi;s.getCenter(o.center),o.radius=s.min.distanceTo(s.max)/2,i.boundingSphere=o}function Ym(i,e,t){let n=e.attributes,s=[];function r(o,a){return t.getDependency("accessor",o).then(function(l){i.setAttribute(a,l)})}for(let o in n){let a=Zd[o]||o.toLowerCase();a in i.attributes||s.push(r(n[o],a))}if(e.indices!==void 0&&!i.index){let o=t.getDependency("accessor",e.indices).then(function(a){i.setIndex(a)});s.push(o)}return Bt.workingColorSpace!==hi&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${Bt.workingColorSpace}" not supported.`),ds(i,e),r1(i,e,t),Promise.all(s).then(function(){return e.targets!==void 0?e1(i,e.targets,t):i})}var o1="https://api.polyhaven.com",wh=new Map,a1=i=>(wh.has(i)||wh.set(i,fetch(i).then(e=>{if(!e.ok)throw new Error("HTTP "+e.status);return e.json()}).catch(e=>{throw wh.delete(i),e})),wh.get(i));async function $m(i,e,t="1k"){let n=await a1(o1+"/files/"+e),s=n.gltf&&(n.gltf[t]||n.gltf["1k"]||n.gltf["2k"]||Object.values(n.gltf)[0]),r=s&&s.gltf;if(!r)throw new Error("no model file");let o=await(await fetch(r.url)).json(),a=r.include||{},l=u=>u&&a[u]&&a[u].url||u;(o.buffers||[]).forEach(u=>{u.uri&&(u.uri=l(u.uri))}),(o.images||[]).forEach(u=>{u.uri&&(u.uri=l(u.uri))});let h=(await new Promise((u,d)=>i.parse(JSON.stringify(o),"",u,d))).scene;return h.traverse(u=>{u.isMesh&&u.material&&(Array.isArray(u.material)?u.material:[u.material]).forEach(d=>{d.map&&(d.map.anisotropy=8)})}),h}var tn=(i,e)=>i+Math.random()*(e-i);function xn(i,e){let t=document.createElement("canvas");return t.width=i,t.height=e,t}function dn(i,e,t=!0){let n=new Mi(i);return t&&(n.colorSpace=on),n.anisotropy=8,e&&(n.wrapS=n.wrapT=Xn,n.repeat.set(e[0],e[1])),n}function Cr(i,e,t,n){let s=i.getImageData(0,0,e,t),r=s.data;for(let o=0;o<r.length;o+=4){let a=(Math.random()-.5)*n;r[o]+=a,r[o+1]+=a,r[o+2]+=a}i.putImageData(s,0,0)}var an=i=>new gn(i),Pr=.775,l1=-2.1,Po=6,Ni=3,Rr=4.5,Io=-.25,Ht={x:-2.25,y:1.62,z:-2.5,w:1.3,h:1.4};function Zm(i,{mobile:e}){let t=[],n={},s=(ie,Ie,Ve,Qe,mt,Et,Lt,jt=i)=>{let yt=new ge(new _t(ie,Ie,Ve),Qe);return yt.position.set(mt,Et,Lt),jt.add(yt),yt},r=(ie,Ie,Ve,Qe,mt,Et,Lt,jt=i,yt=24)=>{let Rn=new ge(new Ot(ie,Ie,Ve,yt),Qe);return Rn.position.set(mt,Et,Lt),jt.add(Rn),Rn},o=(()=>{let ie=xn(64,64),Ie=ie.getContext("2d"),Ve=Ie.createRadialGradient(32,32,2,32,32,32);return Ve.addColorStop(0,"rgba(0,0,0,.65)"),Ve.addColorStop(1,"rgba(0,0,0,0)"),Ie.fillStyle=Ve,Ie.fillRect(0,0,64,64),dn(ie)})(),a=new Kt({map:o,transparent:!0,depthWrite:!1,fog:!1}),l=(ie,Ie,Ve,Qe,mt=.003)=>{let Et=new ge(new $t(Ve,Qe),a);Et.rotation.x=-Math.PI/2,Et.position.set(ie,mt,Ie),Et.userData.noCast=!0,i.add(Et)},c=xn(1024,1024),h=xn(1024,1024);{let ie=c.getContext("2d");ie.fillStyle="#3d3f44",ie.fillRect(0,0,1024,1024);for(let Ve=0;Ve<900;Ve++){let Qe=tn(0,1024),mt=tn(0,1024),Et=tn(20,120),Lt=ie.createRadialGradient(Qe,mt,0,Qe,mt,Et),jt=tn(-1,1);Lt.addColorStop(0,jt>0?"rgba(255,255,255,.025)":"rgba(0,0,0,.035)"),Lt.addColorStop(1,"rgba(0,0,0,0)"),ie.fillStyle=Lt,ie.fillRect(Qe-Et,mt-Et,Et*2,Et*2)}Cr(ie,1024,1024,7);let Ie=h.getContext("2d");Ie.fillStyle="#bdbdbd",Ie.fillRect(0,0,1024,1024),Cr(Ie,1024,1024,70)}n.wall=an({map:dn(c,[2,1]),roughnessMap:dn(h,[2,1],!1),roughness:.92,bumpMap:dn(h,[2,1],!1),bumpScale:.25});let u=xn(1024,1024),d=xn(1024,1024);{let ie=u.getContext("2d"),Ie=d.getContext("2d"),Ve=1024/8;for(let Qe=0;Qe<8;Qe++){let mt=-tn(0,400);for(;mt<1024;){let Et=tn(300,700),Lt=[tn(88,118),tn(58,78),tn(36,50)];ie.fillStyle=`rgb(${Lt[0]|0},${Lt[1]|0},${Lt[2]|0})`,ie.fillRect(mt,Qe*Ve,Et,Ve);for(let jt=0;jt<26;jt++){ie.strokeStyle=`rgba(${tn(30,60)|0},${tn(18,35)|0},10,${tn(.08,.3)})`,ie.lineWidth=tn(.6,2.2),ie.beginPath();let yt=Qe*Ve+tn(0,Ve);ie.moveTo(mt,yt);for(let Rn=mt;Rn<=mt+Et;Rn+=40)yt+=tn(-1.5,1.5),ie.lineTo(Rn,yt);ie.stroke()}Math.random()<.35&&(ie.fillStyle="rgba(40,22,10,.35)",ie.beginPath(),ie.ellipse(mt+tn(40,Et-40),Qe*Ve+tn(20,Ve-20),tn(4,9),tn(2,5),0,0,7),ie.fill()),Ie.fillStyle=`rgb(${tn(90,150)|0},${tn(90,150)|0},${tn(90,150)|0})`,Ie.fillRect(mt,Qe*Ve,Et,Ve),ie.fillStyle="rgba(10,6,3,.85)",ie.fillRect(mt,Qe*Ve,2,Ve),Ie.fillStyle="#fff",Ie.fillRect(mt,Qe*Ve,2,Ve),mt+=Et}ie.fillStyle="rgba(10,6,3,.85)",ie.fillRect(0,Qe*Ve,1024,2),Ie.fillStyle="#fff",Ie.fillRect(0,Qe*Ve,1024,2)}Cr(ie,1024,1024,10),Cr(Ie,1024,1024,40)}let p=dn(u,[2.2,1.6]);n.carp=an({map:p,roughnessMap:dn(d,[2.2,1.6],!1),roughness:.75,bumpMap:dn(d,[2.2,1.6],!1),bumpScale:-.6,envMapIntensity:1.2});let m=xn(512,256);{let ie=m.getContext("2d");ie.fillStyle="#5a3a24",ie.fillRect(0,0,512,256);for(let Ie=0;Ie<70;Ie++){ie.strokeStyle=`rgba(${tn(20,40)|0},${tn(10,20)|0},5,${tn(.15,.45)})`,ie.lineWidth=tn(1,3),ie.beginPath();let Ve=tn(0,256);ie.moveTo(0,Ve);for(let Qe=0;Qe<=512;Qe+=32)Ve+=tn(-2,2),ie.lineTo(Qe,Ve);ie.stroke()}Cr(ie,512,256,12)}let S=dn(m);n.wood=an({map:S,bumpMap:S,bumpScale:.6,roughness:.5}),n.beige=new en({color:14274486,roughness:.5,clearcoat:.25,clearcoatRoughness:.5}),n.beigeDark=an({color:12168853,roughness:.6}),n.black=an({color:1447446,roughness:.45}),n.metal=an({color:10133672,metalness:.9,roughness:.3});let g=new ge(new $t(Po,Rr),n.carp);g.rotation.x=-Math.PI/2,g.position.set(0,0,Io),i.add(g);let f=new ge(new $t(Po,Rr),an({color:14210252,roughness:.95}));f.rotation.x=Math.PI/2,f.position.set(0,Ni,Io),i.add(f);let v=new ge(new $t(Rr,Ni),n.wall);v.rotation.y=-Math.PI/2,v.position.set(3,Ni/2,Io),i.add(v);let M=new ge(new $t(Po,Ni),n.wall);M.rotation.y=Math.PI,M.position.set(0,Ni/2,2),i.add(M),[g,f,v,M].forEach(ie=>{ie.receiveShadow=!0,ie.userData.noCast=!0});let _=an({color:15131352,roughness:.5}),T=-2.5,A=Ht.x-Ht.w/2,y=Ht.x+Ht.w/2,b=Ht.y-Ht.h/2,L=Ht.y+Ht.h/2;[[Po,b,0,b/2],[Po,Ni-L,0,(Ni+L)/2],[A+3,Ht.h,(A-3)/2,Ht.y],[3-y,Ht.h,(3+y)/2,Ht.y]].forEach(([ie,Ie,Ve,Qe])=>{let mt=s(ie,Ie,.1,n.wall,Ve,Qe,T-.05);mt.castShadow=mt.receiveShadow=!0}),[[Ht.w+.1,.06,.12,Ht.x,b,T],[Ht.w+.1,.06,.12,Ht.x,L,T],[.06,Ht.h,.12,A,Ht.y,T],[.06,Ht.h,.12,y,Ht.y,T],[Ht.w,.035,.05,Ht.x,Ht.y-Ht.h*.18,T+.02]].forEach(ie=>s(...ie.slice(0,3),_,...ie.slice(3))),s(Ht.w+.2,.03,.2,_,Ht.x,b-.02,T+.1);let R=an({color:13617336,roughness:.6});s(Po,.1,.02,R,0,.05,-2.49).userData.noCast=!0,s(.02,.1,Rr,R,2.99,.05,Io).userData.noCast=!0;let U=an({color:14999764,roughness:.55,side:Sn}),I=new dt;I.position.set(Ht.x,L-.02,T+.06),i.add(I);for(let ie=0;ie<18;ie++){let Ie=s(Ht.w-.05,.005,.045,U,0,-.04-ie*.074,0,I);Ie.rotation.x=.9,Ie.userData.action="blinds"}s(Ht.w,.04,.06,_,Ht.x,L-.01,T+.06).userData.action="blinds";let k=new ge(new $t(Ht.w,Ht.h),new en({color:16777215,roughness:.02,metalness:0,transparent:!0,opacity:.035,envMapIntensity:.12,depthWrite:!1}));k.position.set(Ht.x,Ht.y,T+.005),k.userData={noCast:!0,action:"window"},i.add(k),t.push(k),t.push(I);let O={w:Rr,h:Ni,cw:e?1536:2048,ch:e?1024:1365},X=xn(O.cw,O.ch),te=xn(O.cw/2,O.ch/2);c1(X,te);let Z=dn(X),ye=new ge(new $t(Rr,Ni),an({map:Z,roughness:.92,bumpMap:dn(te,null,!1),bumpScale:2.2}));ye.rotation.y=Math.PI/2,ye.position.set(-3,Ni/2,Io),ye.receiveShadow=!0,ye.userData.noCast=!0,i.add(ye);let re=xn(O.cw,O.ch),ve=dn(re),fe=new ge(new $t(Rr,Ni),new en({map:ve,emissiveMap:ve,emissive:16777215,emissiveIntensity:.2,transparent:!0,roughness:.38,clearcoat:.6,clearcoatRoughness:.25,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2}));fe.rotation.y=Math.PI/2,fe.position.set(-2.995,Ni/2,Io),fe.receiveShadow=!0,fe.userData={noCast:!0,action:"wall"},i.add(fe);let _e=Pr,Be=l1;s(1.9,.035,.8,n.wood,0,_e-.0175,Be),[[-.9,-.36],[.9,-.36],[-.9,.36],[.9,.36]].forEach(([ie,Ie])=>s(.05,_e-.035,.05,n.wood,ie,(_e-.035)/2,Be+Ie)),s(.45,.5,.72,n.wood,-.67,.5,Be),s(.4,.2,.01,n.wood,-.67,.38,Be+.365),s(.12,.015,.02,n.metal,-.67,.42,Be+.375);let de=new dt;de.position.set(-.67,.62,Be+.365),i.add(de),s(.4,.2,.01,n.wood,0,0,0,de),s(.12,.015,.02,n.metal,0,.04,.01,de);let Ae=an({color:2759698,roughness:.9});s(.38,.008,.62,Ae,0,-.085,-.31,de),s(.008,.15,.62,Ae,-.186,-.015,-.31,de),s(.008,.15,.62,Ae,.186,-.015,-.31,de),s(.38,.15,.008,Ae,0,-.015,-.62,de),de.traverse(ie=>ie.userData.action="drawer"),t.push(de),l(0,Be,2.4,1.3);let Le=new dt;Le.position.set(0,_e,-2.18),i.add(Le),r(.13,.15,.02,n.beige,0,.01,0,Le,32),s(.1,.05,.1,n.beige,0,.04,0,Le),s(.47,.41,.09,n.beige,0,.27,.175,Le);let Ge=new _t(.43,.37,.34);{let ie=Ge.attributes.position;for(let Ie=0;Ie<ie.count;Ie++)ie.getZ(Ie)<0&&(ie.setX(Ie,ie.getX(Ie)*.62),ie.setY(Ie,ie.getY(Ie)*.64+.02));Ge.computeVertexNormals()}let Ce=new ge(Ge,n.beige);Ce.position.set(0,.26,-.04),Le.add(Ce);for(let ie=0;ie<8;ie++)s(.2,.006,.004,n.beigeDark,0,.37,-.05-ie*.018,Le).rotation.x=-.2;let Ue=an({color:4867645,roughness:.7});s(.39,.02,.01,Ue,0,.418,.222,Le),s(.39,.02,.01,Ue,0,.122,.222,Le),s(.02,.3,.01,Ue,-.185,.27,.222,Le),s(.02,.3,.01,Ue,.185,.27,.222,Le);let at=.35,We=.265,rt=new $t(at,We,24,18);{let ie=rt.attributes.position;for(let Ie=0;Ie<ie.count;Ie++){let Ve=ie.getX(Ie)/(at/2),Qe=ie.getY(Ie)/(We/2);ie.setZ(Ie,.012*(1-Ve*Ve*.6)*(1-Qe*Qe*.6))}rt.computeVertexNormals()}let he=xn(640,480),Y=dn(he),$=new ge(rt,new Kt({map:Y}));$.position.set(0,.27,.214),Le.add($);let x=new ge(rt,new en({color:1053720,roughness:.04,envMapIntensity:1.6,transparent:!0,opacity:.2,clearcoat:1}));x.position.set(0,.27,.216),x.userData.noCast=!0,Le.add(x);let Me=xn(256,48);{let ie=Me.getContext("2d");ie.fillStyle="#d9cfb6",ie.fillRect(0,0,256,48),ie.fillStyle="#6b6455",ie.font='bold 30px "Arial Black",Arial',ie.fillText("n0ise",8,36),ie.font="14px Arial",ie.fillText('SyncView 17"',140,32)}let Te=new ge(new $t(.12,.0225),an({map:dn(Me),roughness:.6}));Te.position.set(-.1,.095,.2205),Le.add(Te),s(.025,.018,.01,n.beigeDark,.17,.095,.222,Le);let Ze=new Kt({color:3348992}),He=new ge(new _n(.0045,10,10),Ze);He.position.set(.135,.095,.222),Le.add(He);let Ke=xn(64,64);{let ie=Ke.getContext("2d");ie.fillStyle="#ffe96b",ie.fillRect(0,0,64,64),ie.fillStyle="#334",ie.font="bold 14px Comic Sans MS, cursive",ie.fillText("brb",14,28),ie.fillText("\u263A",24,50)}let pt=new ge(new $t(.055,.055),an({map:dn(Ke),roughness:.9,side:Sn}));pt.position.set(.215,.39,.2215),pt.rotation.z=-.15,Le.add(pt),Le.traverse(ie=>ie.userData.action="monitor"),t.push(Le);let je=new F;Le.updateMatrixWorld(!0),$.getWorldPosition(je),je.z+=.012;let W=new Mn(10471679,0,2.6,2);W.position.copy(je).add(new F(0,0,.25)),i.add(W);let St=new dt;St.position.set(0,_e,-1.84),i.add(St),s(.42,.02,.15,n.beige,0,.01,0,St).rotation.x=.06;let tt=new Ci(new _t(.021,.01,.021),an({color:15261900,roughness:.6}),90);{let ie=new lt,Ie=0;for(let Ve=0;Ve<5;Ve++)for(let Qe=0;Qe<18;Qe++)ie.makeTranslation(-.19+Qe*.0225,.025-Ve*.0013,-.045+Ve*.024),tt.setMatrixAt(Ie++,ie)}St.add(tt),St.traverse(ie=>ie.userData.action="keyboard"),t.push(St),s(.26,.003,.21,an({color:1710666,roughness:1}),.36,_e+.0015,-1.86);let ut=new ge(new _n(.03,16,12),n.beige);ut.scale.set(1,.55,1.6),ut.position.set(.36,_e+.012,-1.86),i.add(ut),s(.2,.46,.46,n.beige,.62,.23,-2.15),l(.62,-2.15,.6,.7),[.38,.33].forEach(ie=>s(.16,.035,.01,n.beigeDark,.62,ie,-1.917)),s(.1,.008,.01,n.black,.62,.27,-1.917);let Pe=new ge(new _n(.005,8,8),new Kt({color:3407718}));Pe.position.set(.68,.12,-1.917),i.add(Pe),[-.36,.36].forEach(ie=>{s(.1,.17,.11,n.beige,ie,_e+.085,-2.1);let Ie=r(.03,.03,.01,n.black,ie,_e+.1,-2.044);Ie.rotation.x=Math.PI/2;let Ve=r(.014,.014,.01,n.black,ie,_e+.035,-2.044,i,16);Ve.rotation.x=Math.PI/2}),i.add(new ge(new yr(new js([new F(0,_e+.12,-2.36),new F(.1,_e+.02,-2.46),new F(.4,_e-.02,-2.48),new F(.55,.4,-2.45),new F(.62,.2,-2.38)]),40,.006,6),n.black));let wt=new en({color:9048096,metalness:.5,roughness:.3,clearcoat:.6}),Xe=new dt;Xe.position.set(-.72,_e,-2.22),i.add(Xe),r(.07,.08,.02,wt,0,.01,0,Xe),r(.008,.008,.32,n.metal,0,.17,.03,Xe,8).rotation.x=.2;let ot=r(.008,.008,.26,n.metal,.06,.38,.12,Xe,8);ot.rotation.z=-1,ot.rotation.x=.3;let B=new ge(new As(.08,.13,24,1,!0),new gn({color:9048096,metalness:.6,roughness:.35,side:Sn}));B.position.set(.17,.42,.18),B.rotation.set(.35,0,.7),Xe.add(B),B.userData.noCast=!0;let w=new Kt({color:16769704});w.color.multiplyScalar(3);let le=new ge(new _n(.025,12,12),w);le.position.set(.16,.4,.18),Xe.add(le),le.userData.noCast=!0;let we=new Ds(16756838,9,4.5,.75,.55,2);we.position.set(-.56,_e+.39,-2.04),we.target.position.set(-.2,_e,-1.85),i.add(we,we.target),we.castShadow=!0,we.shadow.mapSize.set(e?512:1024,e?512:1024),we.shadow.bias=-5e-4,we.shadow.normalBias=.02,we.shadow.camera.near=.05,we.shadow.radius=4;let Se=new Mn(16751189,.6,3,2);Se.position.set(-.55,_e+.5,-2),i.add(Se),Xe.traverse(ie=>ie.userData.action="lamp"),t.push(Xe);let De=new dt;De.position.set(.76,_e,-2.3),i.add(De);let q=an({color:12172484,metalness:1,roughness:.2});r(.035,.06,.09,q,0,.045,0,De),r(.02,.034,.05,q,0,.3,0,De);let V=new ge(new Ot(.034,.05,.2,24,1,!0),new Kt({color:6950746,transparent:!0,opacity:.55,side:Sn}));V.position.y=.19,V.userData.noCast=!0,De.add(V);let G=new Kt({color:new $e(16734762).multiplyScalar(1.8)}),ee=[0,1,2,3].map(ie=>{let Ie=new ge(new _n(.016+ie*.003,14,12),G);return De.add(Ie),Ie.userData={ph:ie*1.7,sp:.25+ie*.07,noCast:!0},Ie}),N=new Mn(16726650,.9,2.2,2);N.position.set(.76,_e+.2,-2.15),i.add(N);let ne=new dt;ne.position.set(.56,_e,-1.86),i.add(ne);{let ie=new en({color:1381653,roughness:.25,clearcoat:.8});r(.035,.032,.09,ie,0,.045,0,ne);let Ie=new ge(new Rs(.025,.007,8,16,Math.PI),ie);Ie.position.set(.035,.05,0),Ie.rotation.z=-Math.PI/2,ne.add(Ie);let Ve=r(.031,.031,.002,new en({color:1707269,roughness:.05,clearcoat:1}),0,.075,0,ne);Ve.userData.noCast=!0}for(let ie=0;ie<9;ie++)r(.06,.06,.0025,an({color:ie%3?13620960:15263999,metalness:.8,roughness:.15}),-.42,_e+.002+ie*.0028,-2.28,i,32);r(.006,.006,.1,n.black,-.42,_e+.05,-2.28,i,8),[0,1,2].forEach(ie=>{let Ie=s(.14,.012,.125,an({color:[1928090,11545178,14211288][ie],roughness:.5}),-.28,_e+.006+ie*.012,-1.9);Ie.rotation.y=.2+ie*.15}),s(.3,.08,.18,an({color:1381658,roughness:.4}),-.15,.04,-2.25),s(.28,.03,.2,an({color:1118481,roughness:.5}),-.15,.095,-2.25);let j=new dt;j.position.set(.25,0,-1.2),j.rotation.y=-.35,i.add(j);let E=an({color:1776934,roughness:.95});r(.24,.24,.07,E,0,.48,0,j,28),r(.025,.025,.38,n.metal,0,.25,0,j,10);for(let ie=0;ie<5;ie++){let Ie=s(.3,.025,.04,n.black,0,.05,0,j);Ie.rotation.y=ie*Math.PI*2/5,Ie.translateX(.15)}let D=s(.42,.5,.06,E,0,.85,.22,j);D.rotation.x=-.12,s(.04,.3,.03,n.metal,0,.6,.24,j),l(.25,-1.2,.8,.8),j.traverse(ie=>{ie.userData.action="chair"}),t.push(j),s(.24,.025,1.3,n.wood,2.87,1.3,-1.2),s(.24,.025,1.3,n.wood,2.87,1.72,-1.2);{let ie=new Ci(new _t(.12,.125,.011),an({roughness:.4}),56),Ie=new lt,Ve=new $e;for(let Qe=0;Qe<56;Qe++){let mt=Qe<30?0:1,Et=mt?Qe-30:Qe;Ie.makeTranslation(2.88,(mt?1.733:1.313)+.0625,-1.8+Et*.0125+(mt?.15:0)),ie.setMatrixAt(Qe,Ie),Ve.setHSL(Math.random(),.6,tn(.25,.6)),ie.setColorAt(Qe,Ve)}i.add(ie)}let z=xn(512,512);{let ie=z.getContext("2d");ie.fillStyle="#cfc6b4",ie.fillRect(0,0,512,512),["#2c2a28","#8a6a4a","#2c2a28"].forEach((Ie,Ve)=>{ie.strokeStyle=Ie,ie.lineWidth=[10,4,10][Ve],ie.beginPath(),ie.arc(256,256,226-Ve*14,0,7),ie.stroke()});for(let Ie=0;Ie<6;Ie++)ie.strokeStyle=Ie%2?"#8a6a4a":"#2c2a28",ie.lineWidth=6,ie.beginPath(),ie.arc(256,256,120-Ie*16,0,7),ie.stroke();for(let Ie=0;Ie<512;Ie+=3)ie.fillStyle=`rgba(0,0,0,${.04+Math.random()*.05})`,ie.fillRect(0,Ie,512,1);Cr(ie,512,512,26)}let ue=dn(z),ce=new ge(new is(1.1,64),an({map:ue,bumpMap:ue,bumpScale:1,roughness:1}));ce.rotation.x=-Math.PI/2,ce.position.set(.3,.004,-.8),ce.receiveShadow=!0,ce.userData.noCast=!0,i.add(ce);let be=[{w:.6,h:.85,pos:[-1.32,1.9,-2.485],ry:0,rz:.03},{w:.62,h:.88,pos:[1.36,1.86,-2.485],ry:0,rz:-.025},{w:.7,h:1,pos:[2.985,1.72,.15],ry:-Math.PI/2,rz:.015},{w:.44,h:.3,pos:[.05,2.3,-2.485],ry:0,rz:-.04}].map((ie,Ie)=>{let Qe=Math.round(512*ie.h/ie.w),mt=xn(512,Qe);Qd(Ie,mt.getContext("2d"),512,Qe);let Et=dn(mt),Lt=new ge(new $t(ie.w,ie.h),an({map:Et,roughness:.75}));Lt.position.set(...ie.pos),Lt.rotation.set(0,ie.ry,ie.rz),Lt.receiveShadow=!0,Lt.userData={action:"poster",idx:Ie,noCast:!0},i.add(Lt);let jt=an({color:16117968,transparent:!0,opacity:.7,roughness:.8});return[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([yt,Rn])=>{let H=new ge(new $t(.07,.025),jt);H.position.set(yt*ie.w/2*.92,Rn*ie.h/2*.95,.002),H.rotation.z=yt*Rn*.6,H.userData={action:"poster",idx:Ie,noCast:!0},Lt.add(H)}),t.push(Lt),{mesh:Lt,canvas:mt,tex:Et,i:Ie}}),Ee=new dt;Ee.position.set(2.15,0,.1),i.add(Ee),s(1.45,.05,1.12,n.wood,0,.62,0,Ee),[[-.66,-.5],[.66,-.5],[-.66,.5],[.66,.5]].forEach(([ie,Ie])=>s(.06,.6,.06,n.wood,ie,.3,Ie,Ee)),l(2.15,.1,1.9,1.6);let pe=s(.4,.18,.12,an({color:2763312,roughness:.4,metalness:.4}),2.8,1.31+.09,-.9);pe.rotation.y=-.6,i.traverse(ie=>{ie.isMesh&&(ie.userData.noCast||(ie.castShadow=!0),ie.receiveShadow=!0)});let qe=[["boombox",.2,2.8,1.3125,-.9,-.6],["potted_plant_01",.8,-1.75,0,-2.3,0],["metal_trash_can",.45,1.1,0,-2.2,0],["wicker_basket_01",.3,-1.28,0,-1.98,.3,.5],["alarm_clock_01",.09,.3,_e,-2.3,.3],["decorative_book_set_01",.22,2.85,1.7375,-.5,-.4],["vintage_radio_transceiver",.22,2.84,1.7375,-1.55,-1.2],["throw_pillows_01",.2,-1,0,-.5,.5],["spray_paint_bottles",.3,-2.6,0,-1.2,.8],["wooden_stool_01",.45,-2.6,0,-.1,.2]],nt=new bh,gt={loaded:0,total:qe.length,failed:0},Zt=(ie,Ie,Ve,Qe,mt)=>{let Et=new dt;if(ie==="potted_plant_01"){Et.add(new ge(new Ot(Ie*.2,Ie*.15,Ie*.3,16),an({color:9063215})));let Lt=new ge(new vr(Ie*.3,1),an({color:3103284,roughness:.9}));Lt.position.y=Ie*.55,Et.add(Lt),Et.position.set(Ve,Qe+Ie*.15,mt)}else Et.add(new ge(new _t(Ie*.8,Ie,Ie*.8),an({color:5591103,roughness:.8}))),Et.position.set(Ve,Qe+Ie/2,mt);Et.traverse(Lt=>{Lt.isMesh&&(Lt.castShadow=Lt.receiveShadow=!0)}),i.add(Et)};return gt.start=async ie=>{let Ie=async([Qe,mt,Et,Lt,jt,yt,Rn])=>{try{let H=await Promise.race([$m(nt,Qe,"1k"),new Promise((ze,xt)=>setTimeout(()=>xt(new Error("timeout")),25e3))]),J=new Yn().setFromObject(H),xe=Math.min(mt/Math.max(.001,J.max.y-J.min.y),Rn?Rn/Math.max(.001,J.max.x-J.min.x,J.max.z-J.min.z):1e9);H.scale.setScalar(xe),J.setFromObject(H),H.position.set(-(J.min.x+J.max.x)/2,-J.min.y,-(J.min.z+J.max.z)/2);let Ne=new dt;Ne.position.set(Et,Lt,jt),Ne.rotation.y=yt,Ne.add(H),i.add(Ne),H.traverse(ze=>{ze.isMesh&&(ze.castShadow=ze.receiveShadow=!0)}),Qe==="boombox"&&(pe.visible=!1)}catch{gt.failed++,["potted_plant_01","metal_trash_can","wicker_basket_01"].includes(Qe)&&Zt(Qe,mt,Et,Lt,jt)}gt.loaded++,ie&&ie(gt.loaded,gt.total,Qe)},Ve=[...qe];await Promise.all([0,1].map(async()=>{for(;Ve.length;)await Ie(Ve.shift())}))},{interactive:t,drawer:de,kb:St,mug:ne,mat:n,box:s,cyl:r,ao:l,posters:be,mon:Le,screen:$,scrC:he,scrTex:Y,screenWorld:je,glow:W,ledMat:Ze,lamp:Xe,spot:we,warm:Se,bulbMat:w,blobs:ee,lavaL:N,table:Ee,paintCv:re,paintTex:ve,paint:fe,wallTex:Z,WALL:O,props:gt,blinds:I,SW:at,SH:We}}function Qd(i,e,t,n){if(e.save(),i===0){e.fillStyle="#050505",e.fillRect(0,0,t,n);for(let r=0;r<n;r+=14)for(let o=0;o<t;o+=14){let a=Math.hypot(o-t*.6,r-n*.42)/(t*.75),l=Math.max(0,6*(1-a));e.fillStyle="#e8e8e8",e.beginPath(),e.arc(o,r,l,0,7),e.fill()}e.font=`900 ${t*.3}px "Arial Black",Arial`,e.fillStyle="#ff1f4b",e.fillText("n0ise",t*.05+6,n*.62+6),e.fillStyle="#fff",e.fillText("n0ise",t*.05,n*.62),e.font=`bold ${t*.035}px monospace`,e.fillStyle="#ff1f4b",e.fillText("SIGNAL / STATIC \u2014 VOL.01",t*.06,n*.08),e.fillStyle="#fff",e.fillText("LIVE FROM THE NOISE FLOOR",t*.06,n*.92);for(let r=t*.62;r<t*.94;r+=tn(3,9))e.fillRect(r,n*.88,tn(1,4),n*.06)}else if(i===1){e.fillStyle="#c6ff00",e.fillRect(0,0,t,n),e.strokeStyle="rgba(0,0,0,.18)";for(let r=0;r<t;r+=t/12)e.beginPath(),e.moveTo(r,0),e.lineTo(r,n),e.stroke();for(let r=0;r<n;r+=t/12)e.beginPath(),e.moveTo(0,r),e.lineTo(t,r),e.stroke();e.fillStyle="#000",e.font=`900 ${t*.2}px "Arial Black",Arial`,["NOISE","IS THE","SIGNAL"].forEach((r,o)=>e.fillText(r,t*.05,n*(.28+o*.2))),e.beginPath(),e.arc(t*.78,n*.84,t*.13,0,7),e.lineWidth=5,e.stroke(),e.font=`bold ${t*.045}px monospace`,e.fillText("AWAKEN",t*.68,n*.85),e.font=`bold ${t*.03}px monospace`,e.fillText("n0ise.net",t*.06,n*.95)}else if(i===2){let r=e.createLinearGradient(0,0,0,n);r.addColorStop(0,"#08104a"),r.addColorStop(1,"#00a3c8"),e.fillStyle=r,e.fillRect(0,0,t,n);let o=e.createRadialGradient(t*.4,n*.36,t*.04,t*.5,n*.42,t*.36);o.addColorStop(0,"#fff"),o.addColorStop(.35,"#c9d6ff"),o.addColorStop(.7,"#5a3cff"),o.addColorStop(1,"#120a40"),e.fillStyle=o,e.beginPath(),e.arc(t*.5,n*.42,t*.36,0,7),e.fill(),e.fillStyle="#fff";for(let a=0;a<7;a++){let l=tn(.08,.92)*t,c=tn(.06,.75)*n,h=tn(6,16);e.beginPath(),e.moveTo(l,c-h),e.lineTo(l+h*.25,c),e.lineTo(l,c+h),e.lineTo(l-h*.25,c),e.fill(),e.beginPath(),e.moveTo(l-h,c),e.lineTo(l,c+h*.25),e.lineTo(l+h,c),e.lineTo(l,c-h*.25),e.fill()}e.font=`900 ${t*.12}px "Arial Black",Arial`,e.fillStyle="#ff7a00",e.fillText("ANTI",t*.07,n*.86),e.fillStyle="#fff",e.fillText("CALVIN",t*.07,n*.96)}else e.fillStyle="#f4f1ea",e.fillRect(0,0,t,n),e.fillStyle="#e0102a",e.beginPath(),e.arc(t*.14,n*.5,n*.16,0,7),e.fill(),e.fillStyle="#111",e.font=`900 ${n*.42}px "Arial Black",Arial`,e.fillText("n0ise",t*.27,n*.66),e.font=`bold ${n*.1}px monospace`,e.fillText("\u25CF REC  00:00:00",t*.27,n*.88);e.restore();let s=e.createRadialGradient(t/2,n/2,t*.3,t/2,n/2,t*.9);s.addColorStop(0,"rgba(0,0,0,0)"),s.addColorStop(1,"rgba(40,30,10,.35)"),e.fillStyle=s,e.fillRect(0,0,t,n),e.fillStyle="rgba(255,255,255,.08)",e.fillRect(0,n*.5,t,2),Cr(e,t,n,18)}function c1(i,e){let t=i.getContext("2d"),n=i.width,s=i.height,r=e.getContext("2d"),o=e.width/n,a=11,l=()=>(a=a*16807%2147483647)/2147483647;t.fillStyle="#8a8478",t.fillRect(0,0,n,s),r.fillStyle="#000",r.fillRect(0,0,e.width,e.height);let c=s/3/(.075/.0105*1)/1,h=s/(3/.075),u=h*215/65,d=h*.16;for(let f=0,v=0;v<s;f++,v+=h){let M=f%2?u/2:0;for(let _=-M;_<n;_+=u){let T=.85+l()*.3,A=[176*T,170*T,158*T];t.fillStyle=`rgb(${A[0]|0},${A[1]|0},${A[2]|0})`,t.fillRect(_+d/2,v+d/2,u-d,h-d);for(let y=0;y<14;y++)t.fillStyle=`rgba(${l()<.5?255:60},${l()<.5?250:55},${l()<.5?240:50},${l()*.08})`,t.fillRect(_+d/2+l()*(u-d-6),v+d/2+l()*(h-d-4),2+l()*8,1+l()*4);r.fillStyle=`rgb(${200+l()*55|0},${200+l()*55|0},${200+l()*55|0})`,r.fillRect((_+d/2)*o,(v+d/2)*o,(u-d)*o,(h-d)*o),l()<.08&&(r.fillStyle="#777",r.fillRect((_+d+l()*u*.6)*o,(v+d+l()*h*.4)*o,6*o*3,3*o*3))}}let p=t.createLinearGradient(0,s,0,s*.75);p.addColorStop(0,"rgba(40,34,28,.45)"),p.addColorStop(1,"rgba(40,34,28,0)"),t.fillStyle=p,t.fillRect(0,s*.75,n,s*.25);for(let f=0;f<10;f++){let v=l()*n,M=20+l()*60;p=t.createLinearGradient(0,0,0,s*(.15+l()*.3)),p.addColorStop(0,"rgba(70,60,45,.22)"),p.addColorStop(1,"rgba(70,60,45,0)"),t.fillStyle=p,t.fillRect(v,0,M,s*.45)}let m=["#e0102a","#c6ff00","#f4f1ea","#ffd400","#111111","#2f5fd0","#ff7a00","#f4f1ea"];for(let f=0;f<22;f++){let v=n*(.07+l()*.07),M=v*(1.25+l()*.4),_=n*(.66+l()*.3)-v/2,T=s*(.08+l()*.62),A=m[l()*m.length|0],y=m[l()*m.length|0];y===A&&(y="#111111"),t.save(),t.translate(_+v/2,T+M/2),t.rotate((l()-.5)*.08),t.fillStyle=A,t.fillRect(-v/2,-M/2,v,M),t.fillStyle=y;let b=l()*4|0;if(b===0)t.beginPath(),t.arc(0,-M*.1,v*.3,0,7),t.fill();else if(b===1)for(let L=0;L<6;L++)t.fillRect(-v/2+v*.08,-M/2+M*(.1+L*.1),v*(.3+l()*.55),M*.05);else if(b===2)t.beginPath(),t.moveTo(-v/2,M/2),t.lineTo(0,-M*.4),t.lineTo(v/2,M/2),t.fill();else for(let L=0;L<v;L+=v/8)t.fillRect(-v/2+L,-M/2,v/16,M);t.fillStyle=A==="#111111"?"#fff":"#000",t.font=`900 ${v*.16}px "Arial Black",Arial`,t.fillText(["NOISE","LIVE","STATIC","VOL."+(l()*9|0),"SIGNAL","n0ise","DEGAUSS","15.7K"][l()*8|0],-v*.44,M*.42),t.globalCompositeOperation="multiply",t.globalAlpha=.25,t.drawImage(i,_,T,v,M,-v/2,-M/2,v,M),t.globalAlpha=1,t.globalCompositeOperation="source-over",l()<.5&&(t.fillStyle="#8a8478",t.beginPath(),t.moveTo(v/2,-M/2),t.lineTo(v/2-v*l()*.3,-M/2),t.lineTo(v/2,-M/2+M*l()*.2),t.fill()),t.restore()}let S=t.getImageData(0,0,n,s),g=S.data;for(let f=0;f<g.length;f+=4){let v=(l()-.5)*14;g[f]+=v,g[f+1]+=v,g[f+2]+=v}t.putImageData(S,0,0)}var Jm="n0ise-room-secrets",ef={tape:"The tape in the drawer",polaroid:"Under the keyboard",uv:"Writing in the dark",lava:"Lava lamp, three times",coffee:"Finish the coffee",ghost:"Caught N0BODY three times",zine:"Read the zine to the end",bside:"The B-side",letters:"N 0 I S E",tabletop:"Floor to tabletop",bowl:"Round the bowl"};function jm({scene:i,camera:e,dom:t,W:n,sfx:s,toast:r,onUse:o}){let a=H=>new gn(H),l=new Map,c=n.interactive,h=(H,J)=>(H.traverse(xe=>{xe.userData.action="item",xe.userData.item=H}),l.set(H,J),c.push(H),H),u={};try{u=JSON.parse(localStorage.getItem(Jm)||"{}")}catch{}let d=H=>{if(!u[H]){u[H]=1;try{localStorage.setItem(Jm,JSON.stringify(u))}catch{}s.secret&&s.secret(),r(`Secret found \xB7 ${ef[H]} \xB7 ${Object.keys(u).length}/${Object.keys(ef).length}`)}},p=Pr,m=(H,J)=>{let xe=xn(256,128),Ne=xe.getContext("2d");return Ne.fillStyle="#16161a",Ne.fillRect(0,0,256,128),Ne.fillStyle=H,Ne.fillRect(0,30,256,68),Ne.fillStyle="#111",Ne.font='900 34px "Arial Black",Arial',Ne.fillText(J,14,78),Ne.fillStyle="#fff",Ne.font="bold 12px monospace",Ne.fillText("n0ise \xB7 400ml \xB7 matt",14,116),dn(xe)},S=(H,J)=>{let xe=new dt,Ne=new ge(new Ot(.033,.033,.19,28,1,!0),new en({map:m(H,J),metalness:.55,roughness:.35,clearcoat:.7}));Ne.position.y=.095,xe.add(Ne);let ze=new ge(new is(.033,24),a({color:2184,metalness:1,roughness:.3}));ze.rotation.x=Math.PI/2,ze.position.y=.001,xe.add(ze);let xt=new ge(new _n(.033,24,10,0,Math.PI*2,0,Math.PI/2),a({color:12896464,metalness:1,roughness:.2}));xt.position.y=.19,xt.scale.y=.6,xe.add(xt);let Vt=new ge(new Ot(.029,.031,.05,24),new en({color:H,roughness:.3,clearcoat:.5}));return Vt.position.y=.225,xe.add(Vt),xe.traverse(bn=>{bn.isMesh&&(bn.castShadow=bn.receiveShadow=!0)}),i.add(xe),xe};[["#e8152f","RED",-2.72,-.9,0],["#ffd400","YELLOW",-2.62,-.98,.6],["#19c3ff","CYAN",-2.78,-1.05,1.4],["#111111","BLACK",-2.55,-.82,2]].forEach(([H,J,xe,Ne,ze],xt)=>{let Vt=S(H,J);Vt.position.set(xe,0,Ne),Vt.rotation.y=ze,xt===3&&(Vt.rotation.z=Math.PI/2,Vt.position.y=.033),h(Vt,{name:`${J.toLowerCase()} can`,desc:"Shake it. Load it. Hit the wall.",use:{label:"Load this colour",fn:()=>{o("spray",H)}}})});let g=new dt;{let H=xn(512,128),J=H.getContext("2d");J.fillStyle="#e8e2d4",J.fillRect(0,0,512,128),J.fillStyle="#e0102a",J.font='900 80px "Arial Black",Arial',J.fillText("n0ise",80,96),J.fillStyle="#111";for(let se=0;se<8;se++)J.fillRect(20+se*60,6,30,4);let xe=xn(256,64);{let se=xe.getContext("2d");se.fillStyle="#141414",se.fillRect(0,0,256,64);for(let ae=0;ae<3e3;ae++)se.fillStyle=`rgba(255,255,255,${Math.random()*.1})`,se.fillRect(Math.random()*256,Math.random()*64,1,1)}let Ne=new Xi,ze=.4,xt=.1;Ne.moveTo(-ze+xt,-xt),Ne.lineTo(ze-xt,-xt),Ne.absarc(ze-xt,0,xt,-Math.PI/2,Math.PI/2),Ne.lineTo(-ze+xt,xt),Ne.absarc(-ze+xt,0,xt,Math.PI/2,Math.PI*1.5);let Vt=new xr(Ne,{depth:.012,bevelEnabled:!0,bevelSize:.003,bevelThickness:.003,bevelSegments:2});Vt.center();let bn=Vt.attributes.uv,xi=Vt.attributes.position;for(let se=0;se<bn.count;se++)bn.setXY(se,(xi.getX(se)+ze)/(2*ze),(xi.getY(se)+xt)/(2*xt));let C=new ge(Vt,[a({map:dn(xe),roughness:1}),a({map:dn(H),roughness:.6})]);g.add(C);let K=a({color:12106948,metalness:.9,roughness:.35}),me=a({color:15788760,roughness:.5});[-.27,.27].forEach(se=>{let ae=new ge(new _t(.04,.16,.03),K);ae.position.set(se,0,-.028),g.add(ae),[-.075,.075].forEach(Oe=>{let et=new ge(new Ot(.027,.027,.032,18),me);et.position.set(se,Oe,-.05),g.add(et)})}),g.traverse(se=>{se.isMesh&&(se.castShadow=se.receiveShadow=!0)}),g.position.set(1.72,.42,-2.4),g.rotation.set(-.12,0,Math.PI/2-.05),g.rotateY(Math.PI),i.add(g)}h(g,{name:"skateboard",desc:'8.0" deck, grip worn on the tail. Ride it in the park on the table.',use:{label:"Skate the park",fn:()=>o("skate")}});let f=new dt;{let H=xn(256,160),J=H.getContext("2d");J.fillStyle="#1a1a1a",J.fillRect(0,0,256,160),J.fillStyle="#f2efe6",J.fillRect(16,14,224,72),J.fillStyle="#e0102a",J.fillRect(16,14,224,14),J.fillStyle="#111",J.font='bold 20px "Comic Sans MS",cursive',J.fillText("noise floor mix",26,64),J.font="12px monospace",J.fillText("side A \xB7 do not tape over",26,80),J.fillStyle="#333",J.fillRect(56,96,144,44),J.fillStyle="#ddd",[86,170].forEach(Ne=>{J.beginPath(),J.arc(Ne,118,14,0,7),J.fill()});let xe=new ge(new _t(.1,.012,.064),[a({color:1710618,roughness:.5}),a({color:1710618}),a({map:dn(H),roughness:.5}),a({color:1710618}),a({color:1710618}),a({color:1710618})]);f.add(xe)}f.position.set(-.05,-.075,-.3),f.rotation.y=.3,n.drawer.add(f),h(f,{name:"cassette",desc:'"noise floor mix". Someone hid this.',secret:"tape",use:{label:"Play it on the boombox",fn:()=>o("tape")}});let v=new dt;{let H=xn(256,300),J=H.getContext("2d");J.fillStyle="#f4f2ec",J.fillRect(0,0,256,300);let xe=J.createLinearGradient(0,16,0,236);xe.addColorStop(0,"#1b2440"),xe.addColorStop(.6,"#ff7a40"),xe.addColorStop(1,"#2a1a1a"),J.fillStyle=xe,J.fillRect(16,16,224,220),J.fillStyle="#0b0b10";for(let ze=16;ze<240;ze+=18){let xt=30+Math.random()*90;J.fillRect(ze,236-xt,16,xt)}J.fillStyle="#ffe0a0",J.beginPath(),J.arc(170,120,18,0,7),J.fill(),J.fillStyle="#223",J.font='22px "Comic Sans MS",cursive',J.fillText("the roof, 3am",40,276);let Ne=new ge(new $t(.075,.088),a({map:dn(H),roughness:.4,side:Sn}));Ne.rotation.x=-Math.PI/2,v.add(Ne)}v.position.set(.06,p+.0012,-1.83),v.rotation.y=.25,i.add(v),h(v,{name:"polaroid",desc:'"the roof, 3am". On the back: look out the window at night.',secret:"polaroid"}),n.mug&&h(n.mug,{name:"coffee",desc:"Cold. Black. Still drinkable?",use:{label:"Take a sip",fn:()=>{M++,s.sip&&s.sip(),M>=3?(d("coffee"),r("Mug empty. You feel awake.")):r(["Cold.","Still cold."][M-1]||"")}}});let M=0,_=(H,J,xe,Ne,ze,xt,Vt,bn,xi)=>{let C=new dt,K=xn(512,Math.round(512*J/H)),me=K.getContext("2d");xi(me,K.width,K.height);let se=a({map:dn(K),roughness:.8}),ae=a({color:Ne,roughness:.8}),Oe=new ge(new _t(H,xe,J),[ae,ae,se,ae,ae,ae]);return Oe.position.y=xe/2,Oe.castShadow=Oe.receiveShadow=!0,C.add(Oe),C.position.set(ze,xt,Vt),C.rotation.y=bn,i.add(C),C},T=_(.15,.21,.004,16052714,-.55,0,-.35,.5,(H,J,xe)=>{H.fillStyle="#f4f1ea",H.fillRect(0,0,J,xe),H.fillStyle="#111",H.font='900 120px "Arial Black",Arial',H.fillText("n0ise",20,140),H.fillStyle="#e0102a",H.fillRect(20,170,J-40,8),H.fillStyle="#111",H.font="bold 34px monospace",H.fillText("ZINE #3 \xB7 FREE",24,230),H.font="28px monospace",["how to degauss","the noise floor","skate the room","N0BODY speaks"].forEach((Ne,ze)=>H.fillText("\xB7 "+Ne,24,300+ze*44));for(let Ne=0;Ne<9e3;Ne++)H.fillStyle=`rgba(0,0,0,${Math.random()*.05})`,H.fillRect(Math.random()*J,Math.random()*xe,2,2)});h(T,{name:"n0ise zine #3",desc:"Photocopied, stapled, a bit damp.",use:{label:"Read it",fn:()=>o("read","zine")}});let A=_(.16,.22,.012,1710618,.38,p,-2.32,-.25,(H,J,xe)=>{H.fillStyle="#202020",H.fillRect(0,0,J,xe),H.fillStyle="#c6ff00",H.fillRect(J-60,0,24,xe),H.fillStyle="#eee",H.font='bold 40px "Comic Sans MS",cursive',H.fillText("sketches",40,120),H.font="26px monospace",H.fillText("do not read",44,170)});h(A,{name:"sketchbook",desc:"Black cover, elastic band, a lime stripe.",use:{label:"Flip through",fn:()=>o("read","sketch")}});let y=new dt;y.position.set(2.55,0,-1.95),y.rotation.y=-.3,i.add(y);{let H=a({color:9071172,roughness:.85});[[.34,.02,.34,0,.01,0],[.34,.24,.02,0,.12,-.16],[.34,.24,.02,0,.12,.16],[.02,.24,.34,-.16,.12,0],[.02,.24,.34,.16,.12,0]].forEach(([J,xe,Ne,ze,xt,Vt])=>{let bn=new ge(new _t(J,xe,Ne),H);bn.position.set(ze,xt,Vt),bn.castShadow=bn.receiveShadow=!0,y.add(bn)})}[["n0ise FM vol.1","#e0102a",2],["static garden","#19c3ff",3],["night bus","#ffd400",4],["B-side (do not play)","#111111",5]].forEach(([H,J,xe],Ne)=>{let ze=xn(256,256),xt=ze.getContext("2d");xt.fillStyle=J,xt.fillRect(0,0,256,256),xt.fillStyle=J==="#111111"?"#c6ff00":"#111",xt.font='900 34px "Arial Black",Arial',xt.fillText(H.split(" ")[0],16,60),xt.font="bold 18px monospace",xt.fillText(H,16,230),xt.beginPath(),xt.arc(190,120,40,0,7),xt.globalAlpha=.25,xt.fill(),xt.globalAlpha=1;let Vt=new dt,bn=new ge(new _t(.31,.31,.006),[a({color:J}),a({color:J}),a({color:J}),a({color:J}),a({map:dn(ze),roughness:.6}),a({color:546})]);bn.castShadow=!0,Vt.add(bn),Vt.position.set(0,.17,-.11+Ne*.06),Vt.rotation.x=-.18,y.add(Vt),h(Vt,{name:H,desc:Ne===3?"Hand-written label: do not play.":'12", 33\u2153. Sleeve is a little worn.',use:{label:"Put it on",fn:()=>o("record",{name:H,v:xe})}})});let L=new dt;{let H=new ge(new Rs(.075,.009,8,24,Math.PI),a({color:1381653,roughness:.5}));L.add(H),[-1,1].forEach(J=>{let xe=new ge(new Ot(.035,.035,.03,20),a({color:546,roughness:.4}));xe.rotation.z=Math.PI/2,xe.position.set(J*.075,0,0),L.add(xe)})}L.position.set(-.3,p+.04,-2.05),L.rotation.set(-Math.PI/2+.2,0,.4),L.traverse(H=>{H.isMesh&&(H.castShadow=!0)}),i.add(L),h(L,{name:"headphones",desc:"Closed back, one cushion is peeling. Good for the radio.",use:{label:"Listen closer",fn:()=>o("radio")}});let R=a({color:14217274,roughness:.85}),U=new ge(new _n(.033,20,14),R);U.castShadow=!0,U.position.set(-.9,.033,-.9),i.add(U),U.userData.action="ball",c.push(U);let I=new F,k=!1;function O(){let H=new F(0,0,-1).applyQuaternion(e.quaternion);U.position.copy(e.position).addScaledVector(H,.3),I.copy(H).multiplyScalar(6.5),I.y+=1.2,k=!0,s.pick&&s.pick()}function X(H){if(!k)return;I.y-=9.8*H,U.position.addScaledVector(I,H);let J=U.position,xe=.033,Ne=0,ze=Math.abs(J.x)<.95&&J.z>-2.5&&J.z<-1.7&&J.y<Pr+xe&&J.y>Pr-.1;J.y<xe&&(J.y=xe,I.y<0&&(Ne=Math.abs(I.y),I.y*=-.62,I.x*=.86,I.z*=.86)),ze&&I.y<0&&(J.y=Pr+xe,Ne=Math.abs(I.y),I.y*=-.55),(J.x<-2.96+xe||J.x>2.96-xe)&&(J.x=Math.max(-2.96+xe,Math.min(2.96-xe,J.x)),Ne=Math.abs(I.x),I.x*=-.7),(J.z<-2.45+xe||J.z>1.96-xe)&&(J.z=Math.max(-2.45+xe,Math.min(1.96-xe,J.z)),Ne=Math.abs(I.z),I.z*=-.7),J.y>2.97&&(J.y=2.97,I.y*=-.5),U.rotation.x+=I.z*H/xe,U.rotation.z-=I.x*H/xe,Ne>.6&&s.drop&&s.drop(),J.y<=xe+.001&&I.length()<.08&&(k=!1),J.y<=xe+.001&&(I.x*=Math.pow(.4,H),I.z*=Math.pow(.4,H))}let te=new dt;i.add(te);let Z=new Kt({color:16760944}),ye=34,re=[];for(let H=0;H<ye;H++){let J=H/(ye-1),xe=-2.35+J*4.2,Ne=2.62-Math.sin(J*3%1*Math.PI)*.14,ze=new ge(new _n(.012,8,6),Z);ze.position.set(-2.93,Ne,xe),te.add(ze)}{let H=te.children.map(xe=>xe.position.clone()),J=new ge(new yr(new js(H),120,.0025,4),a({color:546}));te.add(J)}for(let H=0;H<4;H++){let J=new Mn(16756832,0,3.2,1.6);J.position.set(-2.75,2.45,-2+H*1.25),i.add(J),re.push(J)}te.traverse(H=>{H.userData.action="fairy",H.userData.noCast=!0}),c.push(te);let ve=new dt;ve.position.set(2.15+.7,.652,.1-.5),i.add(ve);{let H=a({color:1776411,metalness:.5,roughness:.4}),J=new ge(new Ot(.006,.006,.42,8),H);J.position.set(0,.21,0),ve.add(J);let xe=new ge(new Ot(.006,.006,.3,8),H);xe.rotation.z=1.1,xe.position.set(-.12,.46,.05),ve.add(xe);let Ne=new ge(new As(.05,.08,20,1,!0),new gn({color:1776411,metalness:.5,roughness:.4,side:Sn}));Ne.position.set(-.26,.52,.1),Ne.rotation.z=-.6,ve.add(Ne)}let fe=new ge(new _n(.018,10,8),new Kt({color:3354152}));fe.position.set(-.255,.5,.1),ve.add(fe);let _e=new Ds(16773340,0,3,.75,.6,1.4);_e.position.set(2.15+.7-.26,.652+.48,.1-.5+.1),_e.target.position.set(2.15-.1,.66,.12),i.add(_e,_e.target),_e.castShadow=!0,_e.shadow.mapSize.set(1024,1024),_e.shadow.bias=-8e-4,_e.shadow.radius=3,ve.traverse(H=>{H.userData.action="clamp",H.userData.noCast=!0}),c.push(ve);let Be=null,de=null,Ae=0;function Le(H){Ae=H;let J=Be??H>.35,xe=de??H>.35;re.forEach((Ne,ze)=>Ne.intensity=J?.55+.05*ze%2:0),Z.color.set(J?16760944:3813414),J&&Z.color.multiplyScalar(3),_e.intensity=xe?1.4:0,fe.material.color.set(xe?16773852:3354152),xe&&fe.material.color.multiplyScalar(4)}let Ge=new dt;Ge.position.set(.1,3,-1.1),i.add(Ge);{let H=new ge(new Ot(.004,.004,.3,6),a({color:273}));H.position.y=-.15,Ge.add(H);let J=new ge(new Ot(.09,.24,.2,32,1,!0),a({color:1907999,metalness:.4,roughness:.5,side:Sn}));J.position.y=-.38,Ge.add(J),J.userData.noCast=!0}let Ce=new Kt({color:3354152}),Ue=new ge(new _n(.045,16,12),Ce);Ue.position.y=-.42,Ge.add(Ue);let at=new Mn(16766624,0,7,1.6);at.position.set(.1,2.52,-1.1),at.castShadow=!0,at.shadow.mapSize.set(512,512),at.shadow.bias=-.002,i.add(at);let We=new dt;We.position.set(-.95,1.25,-2.49),i.add(We);{let H=new ge(new _t(.075,.115,.008),a({color:15262938,roughness:.4}));We.add(H);let J=new ge(new _t(.018,.032,.016),a({color:16052456,roughness:.35}));J.position.z=.01,J.rotation.x=.25,We.add(J),We.userData.toggle=J}We.traverse(H=>H.userData.action="switch"),c.push(We);let rt=!1,he=H=>{rt=H,at.intensity=H?5.5:0,Ce.color.set(H?16773336:3354152),H&&Ce.color.multiplyScalar(4),We.userData.toggle.rotation.x=H?-.25:.25,s.switch&&s.switch(),Ze()},Y=new dt;Y.position.set(-2.93,2.72,-.25),i.add(Y);{let H=new ge(new Ot(.014,.014,.6,12),new Kt({color:2234931}));H.rotation.x=Math.PI/2,Y.add(H),Y.userData.tube=H;let J=new ge(new _t(.03,.03,.64),a({color:546,metalness:.6,roughness:.4}));J.position.x=-.02,Y.add(J)}Y.traverse(H=>H.userData.action="uv"),c.push(Y);let $=new Mn(8011007,0,4.5,1.8);$.position.set(-2.75,2.6,-.25),i.add($);let x=xn(1024,512);{let H=x.getContext("2d");H.font='900 150px "Arial Black",Arial',H.lineWidth=10,H.strokeStyle="#39ff88",H.fillStyle="rgba(57,255,136,.25)",H.save(),H.translate(80,220),H.rotate(-.06),H.fillText("THE NOISE",0,0),H.strokeText("THE NOISE",0,0),H.fillText("IS THE KEY",30,160),H.strokeText("IS THE KEY",30,160),H.restore(),H.font='40px "Comic Sans MS",cursive',H.fillStyle="#ff4af0",H.fillText("type n0ise anywhere in the room",160,470)}let Me=new ge(new $t(2,1),new Kt({map:dn(x),transparent:!0,opacity:0,blending:Kn,depthWrite:!1}));Me.rotation.y=Math.PI/2,Me.position.set(-2.985,1.35,-.9),Me.userData.noCast=!0,i.add(Me);let Te=!1;function Ze(){let H=!rt&&!(n.spot.intensity>0);Me.userData.target=Te?H?1:.18:0}let He=H=>{Te=H,$.intensity=H?3:0,Y.userData.tube.material.color.set(H?11563263:2234931),H&&Y.userData.tube.material.color.multiplyScalar(2.5),s.switch&&s.switch(),Ze()},Ke=pt()?140:320;function pt(){return matchMedia("(pointer:coarse)").matches}let je=new Float32Array(Ke*3),W=[];for(let H=0;H<Ke;H++)je[H*3]=-2.9+Math.random()*2.4,je[H*3+1]=.3+Math.random()*2.4,je[H*3+2]=-2.4+Math.random()*2.6,W.push(Math.random()*6.28);let St=new nn;St.setAttribute("position",new Cn(je,3));let tt=(()=>{let H=xn(32,32),J=H.getContext("2d"),xe=J.createRadialGradient(16,16,0,16,16,16);return xe.addColorStop(0,"rgba(255,255,255,1)"),xe.addColorStop(1,"rgba(255,255,255,0)"),J.fillStyle=xe,J.fillRect(0,0,32,32),dn(H)})(),ut=new Pi({map:tt,size:.009,transparent:!0,opacity:.5,depthWrite:!1,blending:Kn,color:16773853}),Pe=null,wt=new Vi(St,ut);wt.frustumCulled=!1,i.add(wt);let Xe=0,ot=0,B=[16734762,2817946,3832575,16722902,16769066],w=null,le=new F,we=new yn,Se=new yn,De=new yn,q=new Mn(16777215,0,1.2,2);i.add(q);let V=.42;function G(H){if(w)return;let J=l.get(H);w={obj:H,info:J,parent:H.parent,lp:H.position.clone(),lq:H.quaternion.clone(),ls:H.scale.clone(),t:0,back:!1},H.updateMatrixWorld(!0),w.wp=H.getWorldPosition(new F),w.wq=H.getWorldQuaternion(new yn),w.ws=H.getWorldScale(new F),i.attach(H);let xe=new Yn().setFromObject(H),Ne=xe.getSize(new F).length();return w.k=Math.min(3,.2/Math.max(.02,Ne)),w.c=xe.getCenter(new F).sub(w.wp),Se.identity(),V=.42,s.pick&&s.pick(),J.secret&&d(J.secret),J}function ee(){!w||w.back||(w.back=!0,w.t=0,w.fp=w.obj.position.clone(),w.fq=w.obj.quaternion.clone(),w.fs=w.obj.scale.clone(),s.drop&&s.drop())}function N(H,J){if(!w)return;let xe=new yn().setFromAxisAngle(new F(0,1,0),H*.01),Ne=new yn().setFromAxisAngle(new F(1,0,0),J*.01);Se.premultiply(xe).premultiply(Ne)}let ne=H=>1-Math.pow(1-Math.min(1,H),3),j=!1,E=0,D=0,z=!1;function ue(H,J){if(E+=((j?.34:0)-E)*Math.min(1,H*8),n.drawer.position.z=-2.1+.365+E,D+=((z?1:0)-D)*Math.min(1,H*7),n.kb.position.set(0,Pr+D*.06,-1.84+D*.12),n.kb.rotation.x=-D*.5,Pe)Pe.step(H),je.set(rl(Pe.dust_ptr(),Ke*3));else for(let ze=0;ze<Ke;ze++)W[ze]+=H*.3,je[ze*3]+=Math.sin(W[ze]*1.3)*4e-4,je[ze*3+1]+=Math.sin(W[ze])*3e-4-8e-5,je[ze*3+2]+=Math.cos(W[ze]*.9)*4e-4,je[ze*3+1]<.2&&(je[ze*3+1]=2.7);if(St.attributes.position.needsUpdate=!0,X(H),Me.material.opacity+=((Me.userData.target||0)-Me.material.opacity)*Math.min(1,H*3),!w)return;let xe=w;xe.t+=H/.55;let Ne=ne(xe.t);if(xe.back)xe.obj.position.lerpVectors(xe.fp,xe.wp,Ne),xe.obj.quaternion.slerpQuaternions(xe.fq,xe.wq,Ne),xe.obj.scale.lerpVectors(xe.fs,xe.ws,Ne),q.intensity=.6*(1-Ne),xe.t>=1&&(xe.parent.attach(xe.obj),xe.obj.position.copy(xe.lp),xe.obj.quaternion.copy(xe.lq),xe.obj.scale.copy(xe.ls),w=null,q.intensity=0,ce.onDrop&&ce.onDrop());else{let ze=new F(0,0,-1).applyQuaternion(e.quaternion);le.copy(e.position).addScaledVector(ze,V),De.copy(e.quaternion).multiply(Se);let xt=le.clone().sub(xe.c.clone().multiplyScalar(xe.k));xe.obj.position.lerpVectors(xe.wp,xt,Ne),xe.obj.quaternion.slerpQuaternions(xe.wq,De,Ne),xe.obj.scale.copy(xe.ws).multiplyScalar(1+(xe.k-1)*Ne),q.position.copy(e.position).add(new F(.15,.2,0).applyQuaternion(e.quaternion)),q.intensity=.6*Ne}}let ce={throwBall:O,nightLights:Le,toggleFairy(){return Be=!(Be??Ae>.35),Le(Ae),s.switch&&s.switch(),Be},toggleClamp(){return de=!(de??Ae>.35),Le(Ae),s.switch&&s.switch(),de},tick:ue,pickUp:G,putDown:ee,rotateBy:N,zoom:H=>{V=Math.min(.7,Math.max(.25,V+H))},get held(){return w&&!w.back?w:null},get busy(){return!!w},itemOf:H=>H&&H.userData.item,info:H=>l.get(H),toggleDrawer(){return j=!j,s.drawer&&s.drawer(),j},toggleKeyboard(){return z=!z,s.pick&&s.pick(),z},toggleCeil(){return he(!rt),rt},get ceilOn(){return rt},toggleUV(){return He(!Te),Te},checkUV:Ze,lavaClick(){return Xe++,s.click(),Xe%3===0?(ot=(ot+1)%B.length,n.blobs[0].material.color.set(B[ot]).multiplyScalar(1.8),n.lavaL.color.set(B[ot]),d("lava"),!0):!1},secret:d,found:()=>Object.keys(u).length,total:Object.keys(ef).length,setDust(H){ut.opacity=.15+.55*H},useRust(){return Pe?!0:(Pe=Sh(Ke,7,[-2.9,.3,-2.4],[-.5,2.7,.2],.2,2.7),Pe&&je.set(rl(Pe.dust_ptr(),Ke*3)),!!Pe)}},oe="n0ise-desk",be={};try{be=JSON.parse(localStorage.getItem(oe)||"{}")}catch{}let Ee=()=>{try{localStorage.setItem(oe,JSON.stringify(be))}catch{r("That photo is too big to save. Try a smaller one.")}},pe=(H,J,xe,Ne=0)=>(H.position.set(J,p,xe),H.rotation.y=Ne,H.traverse(ze=>{ze.isMesh&&(ze.castShadow=ze.receiveShadow=!0)}),i.add(H),H),qe=pe(new dt,.86,-2.1,-.55),nt=xn(256,320),gt=dn(nt),Zt=H=>{let J=nt.getContext("2d");if(J.fillStyle="#eee",J.fillRect(0,0,256,320),!H){J.fillStyle="#bbb",J.font="bold 22px monospace",J.textAlign="center",J.fillText("your photo",128,170),gt.needsUpdate=!0;return}let xe=new Image;xe.onload=()=>{let Ne=Math.max(256/xe.width,320/xe.height);J.drawImage(xe,(256-xe.width*Ne)/2,(320-xe.height*Ne)/2,xe.width*Ne,xe.height*Ne),gt.needsUpdate=!0},xe.src=H};Zt(be.photo);{let H=new en({color:2759956,roughness:.4,clearcoat:.6}),J=new ge(new _t(.13,.16,.012),H);J.position.y=.08,J.rotation.x=-.18,qe.add(J);let xe=new ge(new $t(.108,.135),a({map:gt,roughness:.3}));xe.position.set(0,0,.0065),J.add(xe);let Ne=new ge(new _t(.02,.14,.006),H);Ne.position.set(0,.07,-.04),Ne.rotation.x=.35,qe.add(Ne)}let ie=H=>{let J=new Image;J.onload=()=>{let xe=xn(256,320),Ne=xe.getContext("2d"),ze=Math.max(256/J.width,320/J.height);Ne.drawImage(J,(256-J.width*ze)/2,(320-J.height*ze)/2,J.width*ze,J.height*ze),be.photo=xe.toDataURL("image/jpeg",.82),Ee(),Zt(be.photo)},J.src=H};h(qe,{name:"photo frame",desc:"Put your own picture in it. It stays on this desk.",use:{label:"Choose a photo",fn:()=>{let H=document.createElement("input");H.type="file",H.accept="image/*",H.onchange=()=>{let J=H.files[0];if(J){let xe=URL.createObjectURL(J);ie(xe)}},H.click()}}});let Ve=xn(256,360),Qe=dn(Ve),mt=()=>{let H=Ve.getContext("2d");H.fillStyle="#fdf6c8",H.fillRect(0,0,256,360),H.strokeStyle="rgba(80,120,200,.35)";for(let ze=60;ze<360;ze+=28)H.beginPath(),H.moveTo(0,ze),H.lineTo(256,ze),H.stroke();H.fillStyle="#d33",H.fillRect(28,0,2,360),H.fillStyle="#1b1b6b",H.font='22px "Comic Sans MS","Bradley Hand",cursive';let J=(be.note||"to do: skate more").split(/\s+/),xe="",Ne=54;J.forEach(ze=>{H.measureText(xe+ze).width>200&&(H.fillText(xe,38,Ne),Ne+=28,xe=""),xe+=ze+" "}),H.fillText(xe,38,Ne),Qe.needsUpdate=!0};mt();let Et=pe(new dt,-.8,-1.83,.25);{let H=new ge(new _t(.1,.008,.14),[a({color:15919824}),a({color:15919824}),a({map:Qe,roughness:.9}),a({color:15919824}),a({color:15919824}),a({color:15919824})]);H.position.y=.004,Et.add(H);let J=new ge(new Ot(.0035,.0035,.13,8),a({color:1720238,roughness:.3}));J.rotation.set(Math.PI/2,0,.4),J.position.set(.06,.006,0),Et.add(J)}h(Et,{name:"notepad",desc:"Write anything. It stays on this desk.",use:{label:"Write on it",fn:()=>{let H=prompt("Write a note",be.note||"");H!=null&&(be.note=H.slice(0,160),Ee(),mt())}}});let Lt=pe(new dt,-.6,-1.82,.3);{let H=a({color:1776413,roughness:.5}),J=a({color:12106948,metalness:1,roughness:.25}),xe=new ge(new _t(.12,.07,.045),H);xe.position.y=.035,Lt.add(xe);let Ne=new ge(new _t(.12,.012,.045),J);Ne.position.y=.074,Lt.add(Ne);let ze=new ge(new Ot(.022,.024,.035,24),H);ze.rotation.x=Math.PI/2,ze.position.set(-.01,.035,.038),Lt.add(ze);let xt=new ge(new is(.016,20),new en({color:1053724,roughness:0,metalness:.2,clearcoat:1}));xt.position.set(-.01,.035,.0561),Lt.add(xt);let Vt=new ge(new Ot(.006,.006,.006,10),J);Vt.position.set(.04,.083,0),Lt.add(Vt)}h(Lt,{name:"film camera",desc:"24 shots left. The photo lands in the frame on the desk.",use:{label:"Take a photo",fn:()=>o("snap")}});let jt=pe(new dt,.78,-1.8,.4);{let H=[16777215,16765952,13638684,16742912,1726166,1286986],J=.019,xe=new $t(.016,.016),Ne=new ge(new _t(.057,.057,.057),a({color:789516,roughness:.5}));Ne.position.y=.0285,jt.add(Ne);let ze=new F(0,0,1);[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].forEach((xt,Vt)=>{let bn=new F(...xt),xi=new F(xt[1]||xt[2]?1:0,0,xt[0]?1:0),C=new F().crossVectors(bn,xi);for(let K=-1;K<=1;K++)for(let me=-1;me<=1;me++){let se=new ge(xe,a({color:H[(Vt+K*3+me*5+9)%6],roughness:.35}));se.quaternion.setFromUnitVectors(ze,bn),se.position.copy(bn).multiplyScalar(.0286).addScaledVector(xi,K*J).addScaledVector(C,me*J),se.position.y+=.0285,jt.add(se)}})}h(jt,{name:"cube puzzle",desc:"Scrambled. Nobody has ever solved it.",use:{label:"Twist it",fn:()=>{s.click&&s.click(),jt.children.slice(1).forEach(H=>H.material.color.setHex([16777215,16765952,13638684,16742912,1726166,1286986][Math.random()*6|0]))}}});let yt=pe(new dt,-.88,-2.06);{let H=new en({color:2829104,metalness:.6,roughness:.35}),J=new ge(new Ot(.035,.032,.1,20,1,!0),H);J.position.y=.05,yt.add(J),[[14694970,.01,.005,.2],[1710618,-.012,.008,-.15],[15777824,.004,-.012,.1],[2777816,-.006,-.002,-.25]].forEach(([xe,Ne,ze,xt])=>{let Vt=new ge(new Ot(.004,.004,.15,6),a({color:xe,roughness:.4}));Vt.position.set(Ne,.08,ze),Vt.rotation.set(xt*.6,0,xt),yt.add(Vt)})}h(yt,{name:"pencil cup",desc:"Four pens. One works."});let Rn=pe(new dt,-.88,-2.38);{let H=new ge(new Ot(.04,.032,.06,18),a({color:12938053,roughness:.9}));H.position.y=.03,Rn.add(H);let J=a({color:6262618,roughness:.7});for(let xe=0;xe<14;xe++){let Ne=new ge(new _n(.014,8,6),J),ze=xe*2.4,xt=.008+xe*.0018;Ne.scale.set(.6,1.6,.6),Ne.position.set(Math.cos(ze)*xt,.07+(14-xe)*.0012,Math.sin(ze)*xt),Ne.rotation.set(Math.sin(ze)*.9,0,-Math.cos(ze)*.9),Rn.add(Ne)}}return h(Rn,{name:"succulent",desc:"Watered once a month. Thriving out of spite."}),ce.setPhoto=ie,ce}var tf=[{id:"nfm",name:"n0ise FM",sub:"lo-fi, made live in your browser",gen:"lofi"},{id:"gs",name:"Groove Salad",sub:"SomaFM \xB7 downtempo",url:"https://ice1.somafm.com/groovesalad-128-mp3"},{id:"lush",name:"Lush",sub:"SomaFM \xB7 vocals, chill",url:"https://ice1.somafm.com/lush-128-mp3"},{id:"fluid",name:"Fluid",sub:"SomaFM \xB7 instrumental hip-hop",url:"https://ice1.somafm.com/fluid-128-mp3"},{id:"vw",name:"Vaporwaves",sub:"SomaFM",url:"https://ice1.somafm.com/vaporwaves-128-mp3"},{id:"dz",name:"Drone Zone",sub:"SomaFM \xB7 ambient",url:"https://ice1.somafm.com/dronezone-128-mp3"},{id:"dc",name:"DEF CON Radio",sub:"SomaFM \xB7 music for hacking",url:"https://ice1.somafm.com/defcon-128-mp3"},{id:"nts",name:"NTS 1",sub:"live radio, London",url:"https://stream-relay-geo.ntslive.net/stream"},{id:"ws",name:"World Service",sub:"BBC \xB7 news and talk",url:"https://stream.live.vc.bbcmedia.co.uk/bbc_world_service"}];function Qm(){let i=null,e=null,t=null,n=!1,s=!1,r={},o=null,a=null,l=null,c=.7,h=()=>{},u=I=>{let k=i.sampleRate*3,O=i.createBuffer(2,k,i.sampleRate);for(let X=0;X<2;X++){let te=O.getChannelData(X),Z=0,ye=0,re=0,ve=0;for(let fe=0;fe<k;fe++){let _e=Math.random()*2-1;I==="brown"?(Z=(Z+.02*_e)/1.02,te[fe]=Z*3.5):I==="pink"?(ye=.99765*ye+_e*.099,re=.963*re+_e*.2965,ve=.57*ve+_e*1.0526,te[fe]=(ye+re+ve+_e*.1848)*.18):te[fe]=_e}}return O},d=(I,k,O="lowpass",X=.7,te=0)=>{let Z=i.createBufferSource();Z.buffer=I,Z.loop=!0,Z.loopStart=Math.random();let ye=i.createBiquadFilter();ye.type=O,ye.frequency.value=k,ye.Q.value=X;let re=i.createGain();return re.gain.value=te,Z.connect(ye).connect(re).connect(t),Z.start(),{g:re,f:ye}};function p(I,k){if(s)return;s=!0,i=I,e=k,t=i.createGain(),t.gain.value=1,t.connect(e);let O=u("brown"),X=u("pink");r.pink=X,r.brown=O,r.room=d(O,180,"lowpass",.7,.05),r.city=d(X,500,"bandpass",.5,0),r.cityLow=d(O,120,"lowpass",.7,0),r.rain=null;let te=i.createOscillator();te.frequency.value=15734,r.whine=i.createGain(),r.whine.gain.value=0,te.connect(r.whine).connect(t),te.start(),setTimeout(T,2e3)}let m=(I,k,O,X,te)=>{I.gain.setValueAtTime(0,k),I.gain.linearRampToValueAtTime(X,k+O),I.gain.exponentialRampToValueAtTime(1e-4,k+O+te)};function S(){let I=i.currentTime,k=i.createBufferSource();k.buffer=r.pink;let O=i.createBiquadFilter();O.type="bandpass",O.Q.value=.9;let X=i.createGain(),te=i.createStereoPanner(),Z=3+Math.random()*3,ye=Math.random()<.5?-1:1;O.frequency.setValueAtTime(260,I),O.frequency.linearRampToValueAtTime(520,I+Z*.5),O.frequency.linearRampToValueAtTime(220,I+Z),te.pan.setValueAtTime(-.8*ye,I),te.pan.linearRampToValueAtTime(.8*ye,I+Z),X.gain.setValueAtTime(0,I),X.gain.linearRampToValueAtTime(.16*M.out,I+Z*.5),X.gain.linearRampToValueAtTime(0,I+Z),k.connect(O).connect(X).connect(te).connect(t),k.start(I),k.stop(I+Z+.1)}function g(){let I=i.currentTime,k=2+(Math.random()*5|0),O=2400+Math.random()*1800,X=i.createStereoPanner();X.pan.value=Math.random()*1.6-.8,X.connect(t);for(let te=0;te<k;te++){let Z=i.createOscillator(),ye=i.createGain(),re=I+te*(.11+Math.random()*.08);Z.frequency.setValueAtTime(O,re),Z.frequency.exponentialRampToValueAtTime(O*(1.3+Math.random()*.6),re+.06),Z.frequency.exponentialRampToValueAtTime(O*.9,re+.1),m(ye,re,.01,.025*M.out,.1),Z.connect(ye).connect(X),Z.start(re),Z.stop(re+.15)}}function f(){let I=i.currentTime,k=i.createOscillator(),O=i.createOscillator(),X=i.createGain(),te=i.createGain(),Z=i.createStereoPanner();Z.pan.value=Math.random()*1.4-.7,k.frequency.value=4300+Math.random()*500,O.frequency.value=28+Math.random()*10,X.gain.value=.5,O.connect(X.gain);let ye=.25+Math.random()*.35;te.gain.setValueAtTime(0,I),te.gain.linearRampToValueAtTime(.012*M.out,I+.03),te.gain.setValueAtTime(.012*M.out,I+ye),te.gain.linearRampToValueAtTime(0,I+ye+.05),k.connect(X).connect(te).connect(Z).connect(t),k.start(I),O.start(I),k.stop(I+ye+.1),O.stop(I+ye+.1)}function v(){let I=i.currentTime,k=i.createBufferSource();k.buffer=r.pink;let O=i.createBiquadFilter();O.type="highpass",O.frequency.value=3e3;let X=i.createGain();m(X,I,.001,.03,.02),k.connect(O).connect(X).connect(t),k.start(I),k.stop(I+.05)}let M={day:0,out:.3,blinds:1,power:!1},_=0;function T(){i&&(setTimeout(T,250),!n&&(Math.random()<.018*(.4+M.day)&&S(),M.day>.4&&Math.random()<.03*M.day&&g(),M.day<.4&&Math.random()<.12*(1-M.day)&&f(),_++,_%4===0&&v()))}function A(I){if(Object.assign(M,I),!i)return;let k=i.currentTime;M.out=(.35+.65*M.blinds)*(.45+.55*M.day),r.city.g.gain.setTargetAtTime(.05*M.out,k,.5),r.cityLow.g.gain.setTargetAtTime(.06*M.out,k,.5),r.whine.gain.setTargetAtTime(M.power?.0035:0,k,.2)}function y(){o&&(o.pause(),o.removeAttribute("src"),o.load(),o=null),a&&(a.stop(),a=null),l=null,h(null)}function b(I){if(y(),l=I,I.gen){a=h1(i,t,c,I.gen==="tape"?1:I.v||0),h(I);return}o=new Audio,o.preload="none",o.src=I.url,o.volume=n?0:c,o.play().then(()=>h(I,"playing")).catch(()=>h(I,"error")),o.onerror=()=>h(I,"error"),o.onwaiting=()=>h(I,"buffering"),o.onplaying=()=>h(I,"playing"),h(I,"buffering")}function L(){}function R(I){c=I,o&&(o.volume=n?0:I),a&&a.vol(I)}function U(I){n=I,o&&(o.volume=I?0:c),e&&e.gain.setTargetAtTime(I?0:.6,i.currentTime,.05)}return{init:p,update:A,play:b,stop:y,setVol:R,setMuted:U,get current(){return l},set onState(I){h=I},get level(){return a?a.level():o&&!o.paused?.5+.5*Math.random():0}}}function h1(i,e,t,n){let s=i.createGain();s.gain.value=t*.9;let r=i.createBiquadFilter();r.type="lowpass",r.frequency.value=n===1||n===5?2400:3800,s.connect(r).connect(e);let o=i.createDynamicsCompressor();o.connect(s);let a=[{bpm:74,p:[[62,65,69,72],[67,71,74,77],[60,64,67,71],[57,60,64,67]]},{bpm:84,p:[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]]},{bpm:78,p:[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]]},{bpm:68,p:[[64,67,71,74],[60,64,67,71],[57,60,64,67],[59,62,66,69]]},{bpm:90,p:[[55,58,62,65],[53,57,60,63],[51,55,58,62],[50,53,57,60]]},{bpm:62,p:[[49,52,56,59],[54,57,61,64],[47,51,54,57],[52,56,59,63]]}][n|0]||{bpm:74,p:[]},l=a.bpm,c=60/l,h=c/4,u=i.currentTime+.1,d=0,p=!1,m=0,S=a.p,g=R=>440*Math.pow(2,(R-69)/12),f=i.createBuffer(1,i.sampleRate,i.sampleRate);{let R=f.getChannelData(0);for(let U=0;U<R.length;U++)R[U]=Math.random()*2-1}let v=i.createBufferSource();{let R=i.createBuffer(1,i.sampleRate*2,i.sampleRate),U=R.getChannelData(0);for(let k=0;k<U.length;k++)U[k]=Math.random()<9e-4?(Math.random()-.5)*.8:(Math.random()-.5)*.01;v.buffer=R,v.loop=!0;let I=i.createGain();I.gain.value=.35,v.connect(I).connect(s),v.start()}let M=R=>{let U=i.createOscillator(),I=i.createGain();U.frequency.setValueAtTime(120,R),U.frequency.exponentialRampToValueAtTime(42,R+.12),I.gain.setValueAtTime(.9,R),I.gain.exponentialRampToValueAtTime(.001,R+.3),U.connect(I).connect(o),U.start(R),U.stop(R+.32),m=1},_=R=>{let U=i.createBufferSource();U.buffer=f;let I=i.createBiquadFilter();I.type="bandpass",I.frequency.value=1800,I.Q.value=.6;let k=i.createGain();k.gain.setValueAtTime(.45,R),k.gain.exponentialRampToValueAtTime(.001,R+.18),U.connect(I).connect(k).connect(o),U.start(R),U.stop(R+.2)},T=(R,U)=>{let I=i.createBufferSource();I.buffer=f;let k=i.createBiquadFilter();k.type="highpass",k.frequency.value=7e3;let O=i.createGain();O.gain.setValueAtTime(U,R),O.gain.exponentialRampToValueAtTime(.001,R+.05),I.connect(k).connect(O).connect(o),I.start(R),I.stop(R+.06)},A=(R,U,I)=>U.forEach((k,O)=>{let X=i.createOscillator(),te=i.createOscillator(),Z=i.createGain();X.type="sine",te.type="triangle",X.frequency.value=g(k),te.frequency.value=g(k)*2.001;let ye=R+O*.012;Z.gain.setValueAtTime(0,ye),Z.gain.linearRampToValueAtTime(.07,ye+.015),Z.gain.exponentialRampToValueAtTime(.02,ye+.5),Z.gain.exponentialRampToValueAtTime(.001,ye+I);let re=i.createGain();re.gain.value=.25,X.connect(Z),te.connect(re).connect(Z),Z.connect(o),X.start(ye),te.start(ye),X.stop(ye+I+.05),te.stop(ye+I+.05)}),y=(R,U,I)=>{let k=i.createOscillator(),O=i.createGain();k.type="sine",k.frequency.value=g(U-24),O.gain.setValueAtTime(.35,R),O.gain.exponentialRampToValueAtTime(.001,R+I),k.connect(O).connect(o),k.start(R),k.stop(R+I+.05)},b=R=>R%2?h*.18:0;function L(){if(!p){for(;u<i.currentTime+.25;){let R=d%16,U=Math.floor(d/16)%4,I=u+b(R);(R===0||R===10||R===7&&Math.random()<.4)&&M(I),(R===4||R===12)&&_(I+.01),R%2===0?T(I,R%4?.08:.14):Math.random()<.3&&T(I,.04),R===0&&A(I,S[U],c*3.6),R===8&&Math.random()<.6&&A(I,S[U].slice(1).map(k=>k+12),c*1.5),R===0&&y(I,S[U][0],c*1.8),R===10&&y(I,S[U][0]+(Math.random()<.5?7:0),c*1.2),u+=h,d++}m*=.9,setTimeout(L,50)}}return L(),{stop(){p=!0,s.gain.setTargetAtTime(0,i.currentTime,.1),setTimeout(()=>{try{v.stop()}catch{}s.disconnect()},600)},vol(R){s.gain.setTargetAtTime(R*.9,i.currentTime,.05)},level(){return m}}}Tn();Tn();var e0=new F,u1=new yn,t0=new F,Ah=class extends cn{constructor(e=document.createElement("div")){super(),this.isCSS3DObject=!0,this.element=e,this.element.style.position="absolute",this.element.style.pointerEvents="auto",this.element.style.userSelect="none",this.element.setAttribute("draggable",!1),this.addEventListener("removed",function(){this.traverse(function(t){t.element&&t.element instanceof t.element.ownerDocument.defaultView.Element&&t.element.parentNode!==null&&t.element.remove()})})}copy(e,t){return super.copy(e,t),this.element=e.element.cloneNode(!0),this}};var fs=new lt,d1=new lt,Rh=class{constructor(e={}){let t=this,n,s,r,o,a={camera:{style:""},objects:new WeakMap},l=e.element!==void 0?e.element:document.createElement("div");l.style.overflow="hidden",this.domElement=l;let c=document.createElement("div");c.style.transformOrigin="0 0",c.style.pointerEvents="none",l.appendChild(c);let h=document.createElement("div");h.style.transformStyle="preserve-3d",c.appendChild(h),this.getSize=function(){return{width:n,height:s}},this.render=function(g,f){let v=f.projectionMatrix.elements[5]*o;f.view&&f.view.enabled?(c.style.transform=`translate( ${-f.view.offsetX*(n/f.view.width)}px, ${-f.view.offsetY*(s/f.view.height)}px )`,c.style.transform+=`scale( ${f.view.fullWidth/f.view.width}, ${f.view.fullHeight/f.view.height} )`):c.style.transform="",g.matrixWorldAutoUpdate===!0&&g.updateMatrixWorld(),f.parent===null&&f.matrixWorldAutoUpdate===!0&&f.updateMatrixWorld();let M,_;f.isOrthographicCamera&&(M=-(f.right+f.left)/2,_=(f.top+f.bottom)/2);let T=f.view&&f.view.enabled?f.view.height/f.view.fullHeight:1,A=f.isOrthographicCamera?`scale( ${T} )scale(`+v+")translate("+u(M)+"px,"+u(_)+"px)"+d(f.matrixWorldInverse):`scale( ${T} )translateZ(`+v+"px)"+d(f.matrixWorldInverse),b=(f.isPerspectiveCamera?"perspective("+v+"px) ":"")+A+"translate("+r+"px,"+o+"px)";a.camera.style!==b&&(h.style.transform=b,a.camera.style=b),S(g,g,f,A)},this.setSize=function(g,f){n=g,s=f,r=n/2,o=s/2,l.style.width=g+"px",l.style.height=f+"px",c.style.width=g+"px",c.style.height=f+"px",h.style.width=g+"px",h.style.height=f+"px"};function u(g){return Math.abs(g)<1e-10?0:g}function d(g){let f=g.elements;return"matrix3d("+u(f[0])+","+u(-f[1])+","+u(f[2])+","+u(f[3])+","+u(f[4])+","+u(-f[5])+","+u(f[6])+","+u(f[7])+","+u(f[8])+","+u(-f[9])+","+u(f[10])+","+u(f[11])+","+u(f[12])+","+u(-f[13])+","+u(f[14])+","+u(f[15])+")"}function p(g){let f=g.elements;return"translate(-50%,-50%)"+("matrix3d("+u(f[0])+","+u(f[1])+","+u(f[2])+","+u(f[3])+","+u(-f[4])+","+u(-f[5])+","+u(-f[6])+","+u(-f[7])+","+u(f[8])+","+u(f[9])+","+u(f[10])+","+u(f[11])+","+u(f[12])+","+u(f[13])+","+u(f[14])+","+u(f[15])+")")}function m(g){g.isCSS3DObject&&(g.element.style.display="none");for(let f=0,v=g.children.length;f<v;f++)m(g.children[f])}function S(g,f,v,M){if(g.visible===!1){m(g);return}if(g.isCSS3DObject){let _=g.layers.test(v.layers)===!0,T=g.element;if(T.style.display=_===!0?"":"none",_===!0){g.onBeforeRender(t,f,v);let A;g.isCSS3DSprite?(fs.copy(v.matrixWorldInverse),fs.transpose(),g.rotation2D!==0&&fs.multiply(d1.makeRotationZ(g.rotation2D)),g.matrixWorld.decompose(e0,u1,t0),fs.setPosition(e0),fs.scale(t0),fs.elements[3]=0,fs.elements[7]=0,fs.elements[11]=0,fs.elements[15]=1,A=p(fs)):A=p(g.matrixWorld);let y=a.objects.get(g);if(y===void 0||y.style!==A){T.style.transform=A;let b={style:A};a.objects.set(g,b)}T.parentNode!==h&&h.appendChild(T),g.onAfterRender(t,f,v)}}for(let _=0,T=g.children.length;_<T;_++)S(g.children[_],f,v,M)}}};var n0="n0ise-room-tv",Dn={x:2.3,y:1.6,z:-2.47,w:1.04,h:.585};function f1(i){if(i=(i||"").trim(),!i)return null;let e=i.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/);if(e){let t=(i.match(/[?&]t=(\d+)/)||[])[1];return{kind:"frame",src:`https://www.youtube-nocookie.com/embed/${e[1]}?autoplay=1&playsinline=1&rel=0&modestbranding=1${t?"&start="+t:""}`}}return e=i.match(/vimeo\.com\/(?:video\/)?(\d+)/),e?{kind:"frame",src:`https://player.vimeo.com/video/${e[1]}?autoplay=1`}:(e=i.match(/twitch\.tv\/(\w+)/),e?{kind:"frame",src:`https://player.twitch.tv/?channel=${e[1]}&parent=${location.hostname}`}:/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(i)?{kind:"video",src:i}:/^https:\/\//.test(i)?{kind:"frame",src:i}:null)}function i0(i,{interactive:e}){let t=new dt;t.position.set(Dn.x,Dn.y,Dn.z),i.add(t);let n=new ge(new _t(Dn.w+.018,Dn.h+.018,.022),new en({color:789518,roughness:.35,clearcoat:.4}));t.add(n);let s=new en({color:328966,roughness:.08,clearcoat:1,clearcoatRoughness:.05,emissive:0}),r=new ge(new $t(Dn.w,Dn.h),s);r.position.z=.0116,t.add(r);let o=new ge(new _n(.003,8,8),new Kt({color:16719904}));o.position.set(Dn.w/2-.01,-Dn.h/2-.005,.012),t.add(o);let a=new ge(new _t(.08,.08,.04),new gn({color:546,metalness:.6,roughness:.4}));a.position.z=-.03,t.add(a),n.castShadow=!0,t.traverse(M=>M.userData.action="tv"),e.push(t);let l=(new Ia,null),c=new Mn(10469631,0,2.2,2);c.position.set(Dn.x,Dn.y,Dn.z+.35),i.add(c);let h=new Rh;h.setSize(innerWidth,innerHeight);let u=h.domElement;u.id="css3d",document.body.insertBefore(u,document.getElementById("grain"));let d=new Ts,p=null,m=1280;function S(M){g();let _=document.createElement("div");_.className="tvwrap",_.style.width=m+"px",_.style.height=Math.round(m*Dn.h/Dn.w)+"px";let T;M.kind==="video"?(T=document.createElement("video"),T.src=M.src,T.autoplay=!0,T.controls=!0,T.playsInline=!0,T.loop=!0):(T=document.createElement("iframe"),T.src=M.src,T.allow="autoplay; encrypted-media; picture-in-picture; fullscreen",T.allowFullscreen=!0,T.referrerPolicy="strict-origin-when-cross-origin",T.title="TV"),_.appendChild(T),p=new Ah(_);let A=Dn.w/m;p.scale.setScalar(A),p.position.set(Dn.x,Dn.y,Dn.z+.012),d.add(p),o.material.color.set(3211104),c.intensity=.5,s.emissive.set(659488)}function g(){p&&(d.remove(p),p.element.remove(),p=null),o.material.color.set(16719904),c.intensity=0,s.emissive.set(0)}let f=null;try{f=localStorage.getItem(n0)}catch{}let v=!0;return{group:t,get on(){return!!p},get last(){return f},play(M){let _=f1(M);if(!_)return!1;f=M;try{localStorage.setItem(n0,M)}catch{}return S(_),!0},off:g,setVisible(M){v=M,u.style.visibility=M?"visible":"hidden"},setInteractive(M){u.classList.toggle("live",M)},render(M){p&&v&&(c.intensity=.35+Math.random()*.15,h.render(d,M))},resize(){h.setSize(innerWidth,innerHeight)},viewPose(){return{pos:new F(Dn.x-.15,Dn.y-.05,Dn.z+1.25),look:new F(Dn.x,Dn.y,Dn.z),fov:50}}}}Tn();var nf={monitor:[.32,1.32,-2],shelf:[2.78,2.02,-1.2],window:[-2.2,1.25,-2.3],park:[2.1,1.1,.1],wall:[-2.5,1.9,-.4],tv:[2.32,2.1,-2.3],chair:[.3,1.1,-1],lamp:[-.7,1.35,-2]},s0=[[-1.75,.55,-2.15,"behind the plant"],[0,.18,-2.25,"under the desk"],[2.86,1.88,-.5,"between the books"],[2.15+.333,.83,.1+.117,"in the bowl"],[-2.6,.62,-.05,"on the stool"],[1.1,.62,-2.2,"in the bin"]],p1={hello:["Oh. Hi.","You came back.","It's quieter in here than in Studio."],idle:["I like this room.","Have you looked out the window at night?","The tape in the drawer is mine. Don't tell anyone.","Try the blacklight with the lamps off.","Type my name. Well, the room's name.","Somewhere there's a letter under the desk.","The plank goes all the way up to the table."],skate:["Go!","Grind the bowl. Round and round.","I can't skate. No feet."],paint:["Ooh, colour.","Hold still and it drips."],pick:["Looking at that one.","Careful, that's fragile. Probably."],night:["Zzz.","\u2026five more minutes."],caught:["Hey!","You found me.","Okay okay, I'll come out."]},sr=i=>{let e=p1[i];return e[Math.random()*e.length|0]};function m1(){return globalThis.N0body?Promise.resolve(globalThis.N0body):new Promise((i,e)=>{let t=document.createElement("script");t.src="studio-app/n0body.js",t.onload=()=>{try{i(globalThis.N0body||(0,eval)("N0body"))}catch(n){e(n)}},t.onerror=e,document.head.appendChild(t)})}function r0({scene:i,camera:e,interactive:t,toast:n,onCaught:s}){let r=document.createElement("canvas");r.width=r.height=160,r.setAttribute("aria-hidden","true"),r.style.cssText="position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none;z-index:0",document.body.appendChild(r);let o=new Mi(r);o.colorSpace=on,o.minFilter=Hn;let a=new un({uniforms:{map:{value:o},tint:{value:new $e(1,1,1)},op:{value:1}},transparent:!0,depthWrite:!1,blending:Kn,vertexShader:"varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}",fragmentShader:"uniform sampler2D map;uniform vec3 tint;uniform float op;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;c=max(c-vec3(.12),0.)*1.25;gl_FragColor=vec4(c*tint*op,1.);}"}),l=new ge(new $t(1,1),a);l.scale.setScalar(.34),l.renderOrder=5,l.userData={action:"ghost",noCast:!0},l.frustumCulled=!1,i.add(l),t.push(l);let c=new Mn(14674175,.12,1.4,2);i.add(c);let h=document.createElement("div");h.id="ghostSay",document.body.appendChild(h);let u=null,d="monitor",p=new F(...nf.monitor),m=p.clone(),S=null,g=0,f=0,v=8,M=null,_=!1;l.position.copy(m),m1().then(R=>{u=R.create({canvas:r,size:160,options:{effect:"DITHER",reverse:!0},ignoreReduced:!1}),u.setMood&&u.setMood("CURIOUS"),setTimeout(()=>T(sr("hello")),2500)}).catch(()=>{l.visible=!1});function T(R,U=3.2){R&&(h.textContent=R,h.classList.add("on"),f=U)}function A(R){d=R,p.set(...nf[R]),S=null}function y(){let R=s0[Math.random()*s0.length|0];S=R,p.set(R[0],R[1],R[2])}let b=new F,L={get obj(){return l},react(R){if(u){try{u.react(R)}catch{}_&&R!=="idle"&&(_=!1)}},say:T,poke(){u&&(u.poke&&u.poke(),S?(g++,T(sr("caught")),g>=3&&s&&s(),n&&n(`Found N0BODY ${S[3]} \xB7 ${Math.min(g,3)}/3`),S=null,A("monitor"),setTimeout(()=>y(),9e3)):(T(sr(Math.random()<.5?"idle":"hello")),Math.random()<.5&&setTimeout(()=>{y(),T("Bet you can't find me.",2)},2200)))},follow(R){M=R},nudge(R){R==="paint"?(A("wall"),T(sr("paint"))):R==="pick"?T(sr("pick")):R==="skate"&&T(sr("skate"))},tick(R,U,{night:I,state:k}){if(M){M.getWorldPosition(b);let X=new F().setFromMatrixColumn(e.matrixWorld,0);p.copy(b).addScaledVector(X,.16+Math.sin(U*.7)*.03).add(new F(0,.13+Math.sin(U*1.1)*.02,0))}else if(!S&&(v-=R,v<=0))if(v=14+Math.random()*16,Math.random()<.35)y();else{let X=Object.keys(nf);A(X[Math.random()*X.length|0]),Math.random()<.4&&!I&&T(sr("idle"))}m.lerp(p,1-Math.exp(-R*(M?3:1.1))),l.position.copy(m),l.position.y+=Math.sin(U*1.6)*.025;let O=M?.07:S?.16:.34;if(l.scale.setScalar(l.scale.x+(O-l.scale.x)*Math.min(1,R*3)),a.uniforms.op.value=S?.55:1,c.position.copy(l.position),c.intensity=(I?.35:.08)*(S?.3:1)*(M?.06:1),I&&!_&&!M&&Math.random()<R*.01&&u){_=!0;try{u.setMood("SLEEP")}catch{}T(sr("night"),2)}if(u&&u.frames!==L._f&&(L._f=u.frames,o.needsUpdate=!0),M&&f>0&&(f=Math.min(f,1.2)),f>0){f-=R,b.copy(l.position),b.y+=l.scale.y*.6,b.project(e);let X=b.z<1&&Math.abs(b.x)<1.1&&Math.abs(b.y)<1.1&&k!=="site";h.style.transform=`translate(${(b.x+1)/2*innerWidth}px,${(1-b.y)/2*innerHeight}px) translate(-50%,-120%)`,h.style.opacity=X?1:0,f<=0&&h.classList.remove("on")}}};return L}var o0={zine:{title:"n0ise zine #3",secret:"zine",pages:["<h3>How to degauss</h3><p>Old monitors build up magnetism and the colours bruise at the corners. The fix is a button that sends a big decaying current through a coil round the tube. You hear a <i>thunk</i> and a hum, the picture wobbles, and the colour comes back clean.</p><p>Every time you switch on the monitor in this room, it degausses. Listen for it.</p>","<h3>The noise floor</h3><p>Every recording has a level below which there is only hiss: the noise floor. Most people spend their time trying to get above it.</p><p>We think the interesting stuff lives down there. Grain, static, the room tone between songs. Turn the radio off and listen to the room for a minute.</p>","<h3>Skate the room</h3><p>Free skate starts on the floor. The plank by the table goes all the way up. The table edge is grindable all the way round. The bowl has steel coping: ride it in a circle long enough and something happens.</p><p>Five letters are hidden around the room. One is somewhere you would only look if you were very small.</p>","<h3>N0BODY speaks</h3><p>Specimen 003 started in Studio, watching layers. It got bored and moved in here. It likes the monitor, the window at night, and hiding.</p><p>If you see a faint dithered shape somewhere strange, click it. It pretends to be annoyed. It is not annoyed.</p>",'<h3>Back page</h3><p>Things we know are in this room: a tape nobody admits to, a photo under the keyboard, writing that only shows in the dark, and a record that says do not play.</p><p class="sig">\u2014 made at night, photocopied at the library, left on the floor for you</p>']},sketch:{title:"sketchbook",pages:['<h3>p. 1</h3><p class="hand">ideas for the room:<br>\xB7 window you can actually look out of<br>\xB7 a radio that plays real stations<br>\xB7 the ghost should live here<br>\xB7 skateable floor??</p>','<h3>p. 7</h3><p class="hand">CRT colour test: red bleeds, green is sharp, blue is soft. Shadow mask = tiny dots. The phosphor glow lingers. Try scanline depth 55.</p>','<h3>p. 12</h3><p class="hand">trick list:<br>hold space, let go = ollie<br>J + arrow = flip (\u2190 kick, \u2192 heel, \u2191 tre, \u2193 varial)<br>K + arrow = grab<br>shift = manual (balance!)<br>Q / E spin \xB7 on vert you come back down by yourself</p>','<h3>p. 13</h3><p class="hand">the bowl: 2.7 high, steel coping, 4.2 radius. Grind it all the way round and do not look at the balance bar.</p>']}};Tn();var Ch=class extends Ts{constructor(){super(),this.name="RoomEnvironment",this.position.y=-3.5;let e=new _t;e.deleteAttribute("uv");let t=new gn({side:Ln}),n=new gn,s=new Mn(16777215,900,28,2);s.position.set(.418,16.199,.3),this.add(s);let r=new ge(e,t);r.position.set(-.757,13.219,.717),r.scale.set(31.713,28.305,28.591),this.add(r);let o=new Ci(e,n,6),a=new cn;a.position.set(-10.906,2.009,1.846),a.rotation.set(0,-.195,0),a.scale.set(2.328,7.905,4.651),a.updateMatrix(),o.setMatrixAt(0,a.matrix),a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),a.updateMatrix(),o.setMatrixAt(1,a.matrix),a.position.set(6.167,.857,7.803),a.rotation.set(0,.561,0),a.scale.set(3.927,6.285,3.687),a.updateMatrix(),o.setMatrixAt(2,a.matrix),a.position.set(-2.017,.018,6.124),a.rotation.set(0,.333,0),a.scale.set(2.002,4.566,2.064),a.updateMatrix(),o.setMatrixAt(3,a.matrix),a.position.set(2.291,-.756,-2.621),a.rotation.set(0,-.286,0),a.scale.set(1.546,1.552,1.496),a.updateMatrix(),o.setMatrixAt(4,a.matrix),a.position.set(-2.193,-.369,-5.547),a.rotation.set(0,.516,0),a.scale.set(3.875,3.487,2.986),a.updateMatrix(),o.setMatrixAt(5,a.matrix),this.add(o);let l=new ge(e,Lo(50));l.position.set(-16.116,14.37,8.208),l.scale.set(.1,2.428,2.739),this.add(l);let c=new ge(e,Lo(50));c.position.set(-16.109,18.021,-8.207),c.scale.set(.1,2.425,2.751),this.add(c);let h=new ge(e,Lo(17));h.position.set(14.904,12.198,-1.832),h.scale.set(.15,4.265,6.331),this.add(h);let u=new ge(e,Lo(43));u.position.set(-.462,8.89,14.52),u.scale.set(4.38,5.441,.088),this.add(u);let d=new ge(e,Lo(20));d.position.set(3.235,11.486,-12.541),d.scale.set(2.5,2,.1),this.add(d);let p=new ge(e,Lo(100));p.position.set(0,20,0),p.scale.set(1,.1,1),this.add(p)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function Lo(i){return new Ta({color:0,emissive:16777215,emissiveIntensity:i})}Tn();Tn();var al=class i extends ge{constructor(){let e=i.SkyShader,t=new un({name:e.name,uniforms:ni.clone(e.uniforms),vertexShader:e.vertexShader,fragmentShader:e.fragmentShader,side:Ln,depthWrite:!1});super(new _t(1,1,1),t),this.isSky=!0}};al.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new F},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0}},vertexShader:`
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

		}`};var ps=i=>new $e(i),Do=(i,e,t)=>{let n=Math.min(1,Math.max(0,(t-i)/(e-i)));return n*n*(3-2*n)},No=()=>{let i=new Date;return i.getHours()+i.getMinutes()/60+i.getSeconds()/3600},wn=-9.5;function a0(i,{center:e,mobile:t}){let n=new dt;i.add(n);let s=new al;s.scale.setScalar(900),n.add(s);let r=s.material.uniforms;Object.assign(r.turbidity,{value:4.5}),r.rayleigh.value=1.4,r.mieCoefficient.value=.004,r.mieDirectionalG.value=.82,r.cloudCoverage.value=.42,r.cloudDensity.value=.5,r.cloudElevation.value=.6,r.gain={value:1},r.night={value:0},r.moonDir={value:new F(0,1,0)},s.material.fragmentShader=s.material.fragmentShader.replace("uniform float time;",`uniform float time;uniform float gain;uniform float night;uniform vec3 moonDir;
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
     gl_FragColor = vec4( texColor, 1.0 );`);let o=n.children.length,a=q=>new gn(q),l=(q,V,G)=>{let ee=document.createElement("canvas");ee.width=q,ee.height=V,G(ee.getContext("2d"),q,V);let N=new Mi(ee);return N.colorSpace=on,N.anisotropy=8,N},c=9,h=()=>(c=c*16807%2147483647)/2147483647,u=l(1024,256,(q,V,G)=>{q.fillStyle="#2b2b2e",q.fillRect(0,0,V,G);for(let ee=0;ee<9e3;ee++)q.fillStyle=`rgba(${120+h()*80|0},${120+h()*80|0},${120+h()*80|0},.08)`,q.fillRect(h()*V,h()*G,2,2);q.fillStyle="#d8c890";for(let ee=0;ee<V;ee+=64)q.fillRect(ee,G/2-3,34,6);q.fillStyle="#bbb",q.fillRect(0,10,V,4),q.fillRect(0,G-14,V,4)});u.wrapS=Xn,u.repeat.set(12,1);let d=new ge(new $t(240,9),a({map:u,roughness:.85}));d.rotation.x=-Math.PI/2,d.position.set(0,wn,-9),d.receiveShadow=!0,n.add(d);let p=a({color:7828332,roughness:.9});[[-3.2,4],[-14.8,4]].forEach(([q,V])=>{let G=new ge(new _t(240,.18,V),p);G.position.set(0,wn+.09,q),G.receiveShadow=!0,n.add(G)});let m=new ge(new $t(600,600),a({color:2237982,roughness:1}));m.rotation.x=-Math.PI/2,m.position.set(0,wn-.02,-200),n.add(m);let S=(q,V)=>l(256,512,(G,ee,N)=>{if(G.fillStyle=q?"#000":V,G.fillRect(0,0,ee,N),!q)for(let ne=0;ne<4e3;ne++)G.fillStyle=`rgba(0,0,0,${h()*.08})`,G.fillRect(h()*ee,h()*N,3,3);for(let ne=14;ne<N-20;ne+=32)for(let j=12;j<ee-20;j+=30)q?h()<.24&&(G.fillStyle=["#ffcf86","#ffe4b0","#bcd8ff","#ffb070","#fff3d6"][h()*5|0],G.globalAlpha=.55+h()*.45,G.fillRect(j+3,ne+4,13,15),G.globalAlpha=1,h()<.4&&(G.fillStyle="rgba(0,0,0,.6)",G.fillRect(j+2,ne+2,7,20))):(G.fillStyle="#1b2028",G.fillRect(j,ne,20,24),G.fillStyle="rgba(160,190,220,.25)",G.fillRect(j+2,ne+2,8,10),G.fillStyle="rgba(255,255,255,.35)",G.fillRect(j-1,ne+24,22,2))}),g=["#8a5a44","#7a6a5a","#a07a5a","#5b5550","#9a8f80","#6e4a3a","#b8a890"],f=[],v=(q,V,G,ee,N,ne)=>{let j=S(!1,g[ne%g.length]),E=S(!0);[j,E].forEach(ce=>{ce.wrapS=ce.wrapT=Xn,ce.repeat.set(Math.max(.3,G/20),N/45)});let D=a({map:j,emissiveMap:E,emissive:16777215,emissiveIntensity:0,roughness:.85}),z=new ge(new _t(G,N,ee),D);z.position.set(q,wn+N/2,V),z.castShadow=z.receiveShadow=!0,n.add(z),f.push(D);let ue=new ge(new _t(G+.3,.4,ee+.3),a({color:3815478,roughness:.9}));if(ue.position.set(q,wn+N+.2,V),n.add(ue),h()<.5){let ce=new ge(new Ot(.9,.9,1.6,12),a({color:5917242,roughness:.9}));ce.position.set(q+G*.2,wn+N+1.2,V),n.add(ce)}},M=["#1d3b2f","#3b1d24","#22283b","#3a2f1a","#2a2a2a"].map((q,V)=>l(256,128,(G,ee,N)=>{G.fillStyle=q,G.fillRect(0,0,ee,N),G.fillStyle=["#e9d8a6","#f2f2f2","#ffcf86","#a6e3d8","#ff8f70"][V],G.font="bold 30px Arial",G.textAlign="center",G.fillText(["DELI","LAUNDRY","BOOKS","RECORDS","PIZZA"][V],ee/2,38),G.fillStyle="#0d1014",G.fillRect(10,52,ee-20,N-58),G.fillStyle="rgba(255,220,160,.5)";for(let ne=0;ne<7;ne++)G.fillRect(20+h()*(ee-60),60+h()*40,10+h()*24,8+h()*20);G.fillStyle="rgba(255,255,255,.18)",G.fillRect(14,56,ee*.35,4)})),_=M.map(q=>{let V=q.image,G=document.createElement("canvas");G.width=V.width,G.height=V.height;let ee=G.getContext("2d");ee.drawImage(V,0,0),ee.globalCompositeOperation="multiply",ee.fillStyle="#bbb",ee.fillRect(0,0,G.width,G.height);let N=new Mi(G);return N.colorSpace=on,N}),T=M.map((q,V)=>a({map:q,emissiveMap:_[V],emissive:16777215,emissiveIntensity:0,roughness:.4})),A=a({color:4867136,roughness:.8}),y=a({color:1842464,metalness:.5,roughness:.6}),b=[8003359,2050606,2240591,7033888],L=-70;for(;L<70;){let q=7+h()*10,V=6.5+h()*6.5,G=L+q/2,ee=-19;v(G,-25,q,12,V,h()*9|0);let N=h()*5|0,ne=new ge(new $t(q*.86,3),T[N]);ne.position.set(G,wn+1.7,ee+.03),n.add(ne);let j=new ge(new _t(q*.8,.08,1.1),a({color:b[h()*4|0],roughness:.9}));if(j.position.set(G,wn+3.35,ee+.55),j.rotation.x=.25,n.add(j),[[wn+3.6,.25,.3],[wn+V-.25,.5,.6]].forEach(([E,D,z])=>{let ue=new ge(new _t(q+.1,D,z),A);ue.position.set(G,E,ee+z/2),n.add(ue)}),h()<.5&&V>8.5){let E=G+(h()-.5)*q*.3;for(let D=wn+6.2;D<wn+V-1;D+=2.9){let z=new ge(new _t(2.6,.06,1),y);z.position.set(E,D,ee+.5),n.add(z);let ue=new ge(new _t(2.6,.9,.03),y);ue.position.set(E,D+.45,ee+1),n.add(ue);let ce=new ge(new _t(.4,3.1,.04),y);ce.position.set(E+.9,D-1.4,ee+.75),ce.rotation.x=.3,n.add(ce)}}L+=q+.1}for(let q=0;q<26;q++)v(-110+q*9+h()*4,-60-h()*30,9+h()*8,10+h()*8,22+h()*50,h()*9|0);let R=l(2048,256,(q,V,G)=>{let ee=0;for(;ee<V;){let N=20+h()*50,ne=40+h()*190;q.fillStyle="#fff",q.fillRect(ee,G-ne,N,ne),h()<.2&&q.fillRect(ee+N/2-1,G-ne-30,2,30),ee+=N+h()*4}}),U=l(2048,256,(q,V,G)=>{q.fillStyle="#000",q.fillRect(0,0,V,G);for(let ee=0;ee<2600;ee++)q.fillStyle=["#ffd890","#fff0c8","#9fc8ff"][h()*3|0],q.globalAlpha=h(),q.fillRect(h()*V,G-h()*180,2,2);q.globalAlpha=1}),I=new Kt({map:R,transparent:!0,color:7042180,fog:!1,depthWrite:!1,side:Ln,alphaTest:.5}),k=new Kt({map:U,transparent:!0,blending:Kn,fog:!1,depthWrite:!1,side:Ln,opacity:0}),O=new Ot(260,260,60,64,1,!0,Math.PI*.65,Math.PI*.7),X=new ge(O,I),te=new ge(O,k);X.position.set(0,wn+28,0),te.position.copy(X.position),te.scale.setScalar(.999),n.add(X,te);let Z=a({color:2763824,metalness:.6,roughness:.5}),ye=new gn({color:546,emissive:16757596,emissiveIntensity:0}),re=l(64,64,q=>{let V=q.createRadialGradient(32,32,0,32,32,32);V.addColorStop(0,"rgba(255,200,130,1)"),V.addColorStop(.25,"rgba(255,170,90,.45)"),V.addColorStop(1,"rgba(255,150,60,0)"),q.fillStyle=V,q.fillRect(0,0,64,64)}),ve=new Gi({map:re,blending:Kn,depthWrite:!1,transparent:!0,opacity:0,fog:!1}),fe=[];[[-4.6,-1,3],[-13.4,1,-2]].forEach(([q,V,G])=>{for(let ee=-7;ee<=7;ee++){let N=ee*10+G,ne=new ge(new Ot(.07,.12,6,8),Z);ne.position.set(N,wn+3,q),n.add(ne);let j=new ge(new Ot(.2,.24,.7,8),Z);j.position.set(N,wn+.35,q),n.add(j);let E=new ge(new _t(.07,.07,1.4),Z);E.position.set(N,wn+5.95,q+V*.65),n.add(E);let D=new ge(new _t(.4,.14,.6),ye);D.position.set(N,wn+5.9,q+V*1.3),n.add(D);let z=new ts(ve);z.scale.set(3,3,1),z.position.set(N,wn+5.75,q+V*1.3),n.add(z),fe.push([N,q+V*1.3])}});let _e=l(128,128,q=>{let V=q.createRadialGradient(64,64,0,64,64,64);V.addColorStop(0,"rgba(255,180,100,.9)"),V.addColorStop(1,"rgba(255,150,60,0)"),q.fillStyle=V,q.fillRect(0,0,128,128)}),Be=new Kt({map:_e,transparent:!0,blending:Kn,depthWrite:!1,opacity:0,fog:!1});fe.forEach(([q,V])=>{let G=new ge(new $t(9,9),Be);G.rotation.x=-Math.PI/2,G.position.set(q,wn+.2,V),n.add(G)});let de=a({color:3878178,roughness:1}),Ae=l(256,256,(q,V,G)=>{q.clearRect(0,0,V,G);for(let ee=0;ee<150;ee++){let N=h()*6.28,ne=Math.sqrt(h())*108,j=128+Math.cos(N)*ne,E=128+Math.sin(N)*ne;q.save(),q.translate(j,E),q.rotate(h()*6.28);let D=60+h()*70|0;q.fillStyle=`rgb(${D*.45|0},${D},${D*.35|0})`,q.beginPath(),q.ellipse(0,0,7+h()*4,3.5+h()*2,0,0,6.28),q.fill(),q.restore()}}),Le={value:0},Ge=a({map:Ae,alphaTest:.45,side:Sn,roughness:.8});Ge.onBeforeCompile=q=>{q.uniforms.uT=Le,q.vertexShader=`uniform float uT;
`+q.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vec3 ip=instanceMatrix[3].xyz;float gw=sin(uT*.9+ip.x*.07)*.5+.5;float w=(sin(uT*1.6+ip.x*.4+ip.y*.9)*.07+sin(uT*4.3+ip.z*2.1+position.x*3.)*.025)*(.4+gw);transformed.x+=w*(1.+position.y*.6);transformed.y+=w*.4*position.x;`)};let Ce=[];for(let q=-7;q<=7;q++)Ce.push([q*11-4+h()*3,-16.2]),Math.abs(q*11+2)>6&&Ce.push([q*11+2+h()*2,-2.6]);let Ue=34,at=new Ci(new $t(1.5,1.5),Ge,Ce.length*Ue);at.castShadow=!0;let We=new lt,rt=new yn,he=new fi,Y=new F,$=new F,x=0,Me=[];Ce.forEach(([q,V])=>{let G=3+h()*1.2,ee=1.7+h()*.6,N=new dt;N.position.set(q,wn,V),n.add(N),Me.push(N);let ne=new ge(new Ot(.12,.2,G,7),de);ne.position.y=G/2,ne.castShadow=!0,N.add(ne);for(let j=0;j<4;j++){let E=1.2+h()*.6,D=new ge(new Ot(.04,.08,E,5),de),z=j*1.57+h()*.6;D.position.set(Math.cos(z)*E*.3,G-.3+h()*.5,Math.sin(z)*E*.3),D.rotation.set(Math.sin(z)*.8,0,-Math.cos(z)*.8),N.add(D)}for(let j=0;j<Ue;j++){let E=h()*6.28,D=h()*2-1,z=Math.cbrt(h());Y.set(q+Math.cos(E)*Math.sqrt(1-D*D)*ee*z,wn+G+.7+D*ee*.8*z,V+Math.sin(E)*Math.sqrt(1-D*D)*ee*z),he.set(h()*6.28,h()*6.28,h()*6.28),rt.setFromEuler(he);let ue=.8+h()*.6;$.set(ue,ue,ue),We.compose(Y,rt,$),at.setMatrixAt(x++,We)}}),at.instanceMatrix.needsUpdate=!0,n.add(at);let Te=new ge(new _t(240,.12,.9),a({color:3096612,roughness:1}));Te.position.set(0,wn+.2,-1.6),n.add(Te);{n.updateMatrixWorld(!0);let q=new lt().copy(n.matrixWorld).invert(),V=new Map;n.children.slice(o).forEach(G=>G.traverse(ee=>{ee.isMesh&&!ee.isInstancedMesh&&!Array.isArray(ee.material)&&ee.geometry.index&&(V.get(ee.material)||V.set(ee.material,[]).get(ee.material)).push(ee)})),V.forEach((G,ee)=>{if(G.length<2)return;let N=G.map(E=>{let D=E.geometry.clone();for(let z of Object.keys(D.attributes))["position","normal","uv"].includes(z)||D.deleteAttribute(z);return D.applyMatrix4(new lt().multiplyMatrices(q,E.matrixWorld))}),ne=km(N,!1);if(!ne)return;let j=new ge(ne,ee);j.castShadow=G.some(E=>E.castShadow),j.receiveShadow=G.some(E=>E.receiveShadow),j.renderOrder=G[0].renderOrder,G.forEach(E=>E.parent.remove(E)),n.add(j)})}let Ze=[9051164,1846346,14211280,2236962,5267562,11569706],He=q=>{let V=new dt,G=a({color:q,metalness:.6,roughness:.35}),ee=new ge(new _t(4.2,.75,1.8),G);ee.position.y=.65,V.add(ee);let N=new ge(new _t(2.2,.6,1.6),a({color:1053720,metalness:.8,roughness:.15}));N.position.set(-.2,1.3,0),V.add(N);let ne=a({color:273,roughness:.8});return[[-1.3,.85],[1.3,.85],[-1.3,-.85],[1.3,-.85]].forEach(([j,E])=>{let D=new ge(new Ot(.34,.34,.25,12),ne);D.rotation.x=Math.PI/2,D.position.set(j,.34,E),V.add(D)}),V.traverse(j=>{j.isMesh&&(j.castShadow=!0)}),V};for(let q=0;q<7;q++){let V=He(Ze[q%6]);V.position.set(-50+q*15+h()*5,wn,-5.9),n.add(V)}let Ke=new Gi({map:re,color:15660287,blending:Kn,depthWrite:!1,transparent:!0,fog:!1}),pt=new Gi({map:re,color:16719904,blending:Kn,depthWrite:!1,transparent:!0,fog:!1}),je=[0,1,2,3].map(q=>{let V=He(Ze[(q*2+1)%6]),G=q%2?1:-1;return V.userData={dir:G,sp:8+h()*6,x:-80+h()*160,lane:G>0?-7.6:-10.4},V.rotation.y=G>0?0:Math.PI,[[2.15,.55],[2.15,-.55]].forEach(([ee,N])=>{let ne=new ts(Ke);ne.position.set(ee,.7,N),ne.scale.setScalar(.9),V.add(ne)}),[[-2.15,.6],[-2.15,-.6]].forEach(([ee,N])=>{let ne=new ts(pt);ne.position.set(ee,.75,N),ne.scale.setScalar(.5),V.add(ne)}),n.add(V),V}),W=[];{let q=[2763312,6957610,2771562,13154458,3824186,9071146,1118481,11553386],V=[14725258,9067066,13146746,5913130,1578e4];for(let G=0;G<18;G++){let ee=new dt,N=a({color:q[G%q.length],roughness:.85}),ne=a({color:2237482,roughness:.9}),j=new ge(new pa(.22,.62,4,8),N);j.position.y=1.15,ee.add(j);let E=new ge(new _n(.12,10,8),a({color:V[G%V.length],roughness:.7}));E.position.y=1.68,ee.add(E);let D=[0,1].map(ue=>{let ce=new dt;ce.position.set(0,.85,ue?.1:-.1);let oe=new ge(new _t(.12,.85,.12),ne);return oe.position.y=-.42,ce.add(oe),ee.add(ce),ce});if(G%4===0){let ue=new ge(new _t(.6,.3,.22),a({color:[9071178,546,15261904][G%3],roughness:.9}));ue.position.set(.9,.35,.25),ee.add(ue)}if(G%5===1){let ue=new ge(new As(.55,.25,12),a({color:273,roughness:.5}));ue.position.y=2.1,ee.add(ue)}ee.traverse(ue=>{ue.isMesh&&(ue.castShadow=!0)});let z=G%2?1:-1;ee.userData={dir:z,sp:1.1+h()*.6,x:-70+h()*140,z:G%2?-2.6-h()*1.2:-14.2-h()*1.2,L:D,ph:h()*6},ee.rotation.y=z>0?0:Math.PI,n.add(ee),W.push(ee)}}let St=new ts(new Gi({map:re,color:16728128,blending:Kn,depthWrite:!1,transparent:!0,fog:!1}));St.scale.setScalar(1.5),n.add(St),i.fog=new sa(10466508,.0042);let tt=new tr(16773312,0);tt.castShadow=!0,tt.target.position.set(-.5,.6,-1.2),i.add(tt,tt.target),Object.assign(tt.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),tt.shadow.bias=-3e-4,tt.shadow.normalBias=.03;let ut=new tr(9085183,0);ut.castShadow=!t,ut.shadow.mapSize.set(1024,1024),Object.assign(ut.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),ut.shadow.normalBias=.03,i.add(ut,ut.target),ut.target.position.copy(tt.target.position);let Pe=new Ca(3818096,1314314,.4);i.add(Pe);let wt=new Mn(10465535,0,7,2);wt.position.set(e.x+.3,e.y-.1,e.z+.6),i.add(wt);let Xe={hem:ps(2765400)},ot={hem:ps(11569802)},B={hem:ps(13624575)},w={hour:12,day:1,sunEl:60,exposure:1,group:n},le=(q,V,G)=>new F(Math.sin(q*Math.PI/180)*Math.cos(V*Math.PI/180),Math.sin(V*Math.PI/180),-Math.cos(q*Math.PI/180)*Math.cos(V*Math.PI/180)).multiplyScalar(G),we=new F;function Se(q){q=(q%24+24)%24,w.hour=q;let V=Math.sin((q-6)/12*Math.PI)*62,G=(q+12)%24,ee=Math.sin((G-6)/12*Math.PI)*50,N=(q-12)*9,ne=(G-12)*9,j=Do(-6,10,V),E=Math.exp(-Math.pow((V-2)/9,2));w.day=j,w.sunEl=V,w.dusk=E,we.copy(le(N,V,1)),r.sunPosition.value.copy(we),r.moonDir.value.copy(le(ne,Math.max(ee,4),1)),r.gain.value=Do(-12,2,V),r.night.value=1-Do(-8,6,V),r.cloudCoverage.value=.38+.1*Math.sin(q*.7),tt.position.copy(e).add(le(N,Math.max(5,V),14)),tt.intensity=3.2*Do(0,12,V),tt.color.set(16773592).lerp(ps(16746560),E),ut.position.copy(e).add(le(ne,Math.max(10,ee),14)),ut.intensity=(.35+.9*Do(-2,10,ee))*(1-j),Pe.color.copy(Xe.hem).lerp(B.hem,j).lerp(ot.hem,E*.6),Pe.groundColor.set(789e3).lerp(ps(6969930),j),Pe.intensity=.42+.68*j,wt.color.set(8361432).lerp(ps(13624063),j).lerp(ps(16752752),E*.7),wt.intensity=.6+2*j;let D=1-Do(-6,6,V);return f.forEach((z,ue)=>z.emissiveIntensity=D*1.15),k.opacity=D,I.color.set(9082536).lerp(ps(724502),D),ye.emissiveIntensity=D*6,T.forEach(z=>z.emissiveIntensity=.15+D*1.4),ve.opacity=D,Be.opacity=D*.55,Ke.opacity=.15+D*.85,pt.opacity=.2+D*.8,i.fog.color.set(658968).lerp(ps(11124696),j).lerp(ps(13144192),E*.5),w.exposure=1.3-.5*j,w.nightk=D,w}w.setHour=Se,w.sunL=tt,w.moonL=ut,w.hemi=Pe,w.spill=wt,w.sky=s;let De=0;return w.tick=(q,V=.016)=>{r.time.value=q,Le.value=q,je.forEach(ee=>{let N=ee.userData;N.x+=N.dir*N.sp*V,N.x>90&&(N.x=-90),N.x<-90&&(N.x=90),ee.position.set(N.x,wn,N.lane)}),W.forEach(ee=>{let N=ee.userData;N.x+=N.dir*N.sp*V,N.x>75&&(N.x=-75),N.x<-75&&(N.x=75),N.ph+=V*N.sp*3.6,ee.position.set(N.x,wn+.18+Math.abs(Math.sin(N.ph))*.04,N.z),N.L[0].rotation.z=Math.sin(N.ph)*.5,N.L[1].rotation.z=-Math.sin(N.ph)*.5}),De+=V;let G=De*.012%1;St.position.set(-200+G*400,80+Math.sin(G*6)*4,-180),St.material.opacity=(Math.sin(q*6)>.6?1:0)*w.nightk},Se(No()),w}Tn();var l0="n0ise-room-spray2",c0=i=>()=>{i|=0,i=i+1831565813|0;let e=Math.imul(i^i>>>15,1|i);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},h0=["#e8152f","#ff6a00","#ffd400","#c6ff00","#19c3ff","#2a44ff","#ff2bd6","#ffffff","#111111","#7b5cff"],Uo=new Map;function g1(i,e){e=Math.max(2,Math.round(e));let t=i+e;if(Uo.has(t))return Uo.get(t);let n=document.createElement("canvas");n.width=n.height=e*2;let s=n.getContext("2d"),r=s.createRadialGradient(e,e,0,e,e,e),o=new $e(i),a=`${o.r*255|0},${o.g*255|0},${o.b*255|0}`;return r.addColorStop(0,`rgba(${a},.82)`),r.addColorStop(.35,`rgba(${a},.58)`),r.addColorStop(.7,`rgba(${a},.18)`),r.addColorStop(1,`rgba(${a},0)`),s.fillStyle=r,s.fillRect(0,0,e*2,e*2),Uo.set(t,n),Uo.size>200&&Uo.delete(Uo.keys().next().value),n}function u0({paintCv:i,paintTex:e,paint:t,camera:n,dom:s,panel:r,onChange:o,sfx:a,scene:l}){let c=i.getContext("2d"),h=i.width/2048,u=[],d=null,p=!1,m=[],S={color:h0[0],size:30,drips:!0,flow:.7},g=new _r,f=new Re,v=(he,Y,$,x)=>{let Me=c0(he.seed+x*977),Te=he.r*h,Ze=he.f??.7;c.globalAlpha=.42*Ze+.16;let He=g1(he.c,Te*1.25);c.drawImage(He,Y-He.width/2+(Me()-.5)*Te*.15,$-He.height/2+(Me()-.5)*Te*.15),c.fillStyle=he.c;let Ke=Math.round(14+Te*.9);for(let pt=0;pt<Ke;pt++){let je=Me()*6.283,W=Me(),St=W<.7?Math.pow(Me(),.8)*Te*1.1:Te*(1.1+Me()*1.1),tt=(.5+Me()*1.3)*Math.max(.7,h);c.globalAlpha=(W<.7?.22:.4)*(.5+Me()*.5),c.fillRect(Y+Math.cos(je)*St,$+Math.sin(je)*St,tt,tt)}c.globalAlpha=1},M=he=>{let Y=c0(he.x*31+he.y);c.strokeStyle=he.c,c.fillStyle=he.c,c.lineCap="round",c.globalAlpha=.92,c.lineWidth=he.w,c.beginPath(),c.moveTo(he.x,he.y);let $=he.x,x=Math.max(2,he.l/6|0);for(let Me=1;Me<=x;Me++)$+=(Y()-.5)*.8*h,c.lineTo($,he.y+he.l*Me/x);c.stroke(),c.lineWidth=he.w*.55,c.beginPath(),c.moveTo(he.x,he.y),c.lineTo($,he.y+he.l*.9),c.stroke(),c.beginPath(),c.ellipse($,he.y+he.l,he.w*.72,he.w*.95,0,0,7),c.fill(),c.globalAlpha=1},_=he=>{if(he.t==="d")M(he);else for(let Y=0;Y<he.p.length;Y+=2)v(he,he.p[Y],he.p[Y+1],Y)},T=()=>{c.clearRect(0,0,i.width,i.height),u.forEach(_),e.needsUpdate=!0},A=()=>{try{let he=JSON.stringify(u);he.length<25e5&&localStorage.setItem(l0,he)}catch{}};try{u=JSON.parse(localStorage.getItem(l0)||"[]")||[],u.length&&T()}catch{u=[]}let y=he=>{let Y=s.getBoundingClientRect();return f.set((he.clientX-Y.left)/Y.width*2-1,-((he.clientY-Y.top)/Y.height)*2+1),g.setFromCamera(f,n),g.intersectObject(t)[0]},b=he=>he&&he.uv?[he.uv.x*i.width,(1-he.uv.y)*i.height]:null,L=new dt;L.visible=!1,l&&l.add(L);let R=new gn({color:S.color,roughness:.35});{let he=new en({color:2105380,metalness:.7,roughness:.3,clearcoat:.6}),Y=new ge(new Ot(.033,.033,.19,24),he);Y.rotation.z=Math.PI/2,L.add(Y);let $=new ge(new Ot(.0335,.0335,.07,24),R);$.rotation.z=Math.PI/2,$.position.x=-.02,L.add($);let x=new ge(new _n(.033,20,12,0,Math.PI*2,0,Math.PI/2),new gn({color:12106948,metalness:1,roughness:.25}));x.rotation.z=Math.PI/2,x.position.x=.095,L.add(x);let Me=new ge(new Ot(.009,.009,.018,12),new gn({color:15658734,roughness:.6}));Me.rotation.z=Math.PI/2,Me.position.x=.135,L.add(Me)}let U=I();function I(){return 600}let k=new Float32Array(U*3),O=new Float32Array(U*3),X=new Float32Array(U),te=new nn;te.setAttribute("position",new Cn(k,3));let Z=new Pi({color:S.color,size:.008,transparent:!0,opacity:.6,depthWrite:!1,sizeAttenuation:!0}),ye=new Vi(te,Z);ye.frustumCulled=!1,l&&l.add(ye);let re=0,ve=new F(1,0,0),fe=new F,_e=new F,Be=!1;function de(he){if(!he)return;fe.copy(he.point),_e.copy(n.position).sub(fe).normalize();let Y=fe.clone().addScaledVector(ve,.17);Y.z+=.11,Y.y-=.07,L.position.lerp(Y,L.visible?.5:1),L.lookAt(fe),L.rotateY(-Math.PI/2),L.visible=!0}let Ae=null,Le=0,Ge=0,Ce=(he,Y)=>{if(he=Math.round(he),Y=Math.round(Y),Ae){let $=he-Ae[0],x=Y-Ae[1],Me=Math.hypot($,x),Te=Math.max(2,S.size*h*.28);if(Me<Te){Le+=0;return}let Ze=Math.ceil(Me/Te);for(let He=1;He<=Ze;He++){let Ke=Math.round(Ae[0]+$*He/Ze),pt=Math.round(Ae[1]+x*He/Ze);d.p.push(Ke,pt),v(d,Ke,pt,d.p.length-2)}Le=Math.max(0,Le-Me/(S.size*h)*.25)}else d.p.push(he,Y),v(d,he,Y,0);Ae=[he,Y],e.needsUpdate=!0};s.addEventListener("pointerdown",he=>{if(!p||he.target!==s)return;let Y=y(he),$=b(Y);$&&(s.setPointerCapture(he.pointerId),de(Y),d={t:"s",c:S.color,r:S.size,f:S.flow,seed:Math.random()*1e9|0,p:[]},Ae=null,Le=0,Ce($[0],$[1]),a&&a.rattle&&a.rattle(),a&&a.spray(!0),he.preventDefault())}),s.addEventListener("pointermove",he=>{if(!p){L.visible&&(L.visible=!1);return}let Y=y(he);if(Be=!!Y,Y?de(Y):d||(L.visible=!1),!d)return;let $=b(Y);$&&Ce($[0],$[1]),he.preventDefault()});let Ue=()=>{d&&(d.p.length>2400&&(d.p.length=2400),u.push(d),d=null,Ae=null,A(),o&&o(),a&&a.spray(!1))};s.addEventListener("pointerup",Ue),s.addEventListener("pointercancel",Ue);let at=0,We=he=>{if(d&&Ae&&(Le+=he,at+=he,at>.06&&(at=0,d.p.push(Ae[0],Ae[1]),v(d,Ae[0],Ae[1],d.p.length-2),e.needsUpdate=!0),S.drips&&Le>.55&&(Le=.1,m.push({x:Ae[0]+(Math.random()-.5)*S.size*h*.5,y:Ae[1]+S.size*h*.3,l:0,w:Math.max(2,S.size*h*(.1+Math.random()*.08)),c:S.color,sp:(40+Math.random()*50)*h,max:(70+Math.random()*220)*h}))),m=m.filter(Y=>{if(Y.l+=Y.sp*he,c.fillStyle=Y.c,c.globalAlpha=.9,c.beginPath(),c.ellipse(Y.x,Y.y+Y.l,Y.w/2,Y.w*.6,0,0,7),c.fill(),c.globalAlpha=1,e.needsUpdate=!0,Y.sp*=Math.pow(.55,he),Y.l>=Y.max||Y.sp<3*h){let $={t:"d",c:Y.c,x:Math.round(Y.x),y:Math.round(Y.y),w:+Y.w.toFixed(1),l:Math.round(Y.l)};return u.push($),M($),A(),!1}return!0}),d&&L.visible){let Y=_e.set(.14,0,0).applyMatrix4(L.matrixWorld).clone(),$=fe.clone().sub(Y),x=$.length();$.normalize();for(let Me=0;Me<14;Me++){let Te=re++%U;k[Te*3]=Y.x,k[Te*3+1]=Y.y,k[Te*3+2]=Y.z;let Ze=x/(.09+Math.random()*.05),He=.25;O[Te*3]=($.x+(Math.random()-.5)*He)*Ze,O[Te*3+1]=($.y+(Math.random()-.5)*He)*Ze,O[Te*3+2]=($.z+(Math.random()-.5)*He)*Ze,X[Te]=.12+Math.random()*.1}}for(let Y=0;Y<U;Y++)X[Y]>0&&(X[Y]-=he,k[Y*3]+=O[Y*3]*he,k[Y*3+1]+=O[Y*3+1]*he,k[Y*3+2]+=O[Y*3+2]*he,k[Y*3]<-2.99&&(k[Y*3]=-2.99,O[Y*3]=0,O[Y*3+1]*=.2,O[Y*3+2]*=.2),X[Y]<=0&&(k[Y*3+1]=-99));te.attributes.position.needsUpdate=!0};r.innerHTML=`<div class="ph"><b>Spray</b><span>drag on the wall \xB7 hold still to make it run</span></div>
   <div class="sw">${h0.map(he=>`<button type="button" class="swc" data-c="${he}" style="background:${he}" aria-label="colour ${he}"></button>`).join("")}<input type="color" id="spC" value="${S.color}" aria-label="custom colour"></div>
   <label>cap <input type="range" id="spS" min="6" max="90" value="${S.size}" aria-label="cap size"></label><label>flow <input type="range" id="spF" min="20" max="100" value="${S.flow*100}" aria-label="flow"></label><label class="chk"><input type="checkbox" id="spD" checked> drips</label>
   <div class="row"><button type="button" id="spU">Undo</button><button type="button" id="spX">Clear wall</button><button type="button" id="spOk" class="pri">Done</button></div>`;let rt=he=>{S.color=he,R.color.set(he),Z.color.set(he),r.querySelectorAll(".swc").forEach(Y=>Y.classList.toggle("on",Y.dataset.c===he))};return rt(S.color),r.querySelectorAll(".swc").forEach(he=>he.onclick=()=>{rt(he.dataset.c),a&&a.rattle&&a.rattle()}),r.querySelector("#spC").oninput=he=>rt(he.target.value),r.querySelector("#spS").oninput=he=>S.size=+he.target.value,r.querySelector("#spF").oninput=he=>S.flow=he.target.value/100,r.querySelector("#spD").onchange=he=>S.drips=he.target.checked,r.querySelector("#spU").onclick=()=>{for(u.pop();u.length&&u[u.length-1].t==="d"&&u.length>1&&u[u.length-2].t==="d";)u.pop();T(),A()},r.querySelector("#spX").onclick=()=>{u.length&&!confirm("Wipe all the paint off the wall?")||(u=[],T(),A())},{tick:We,set active(he){p=he,he||(L.visible=!1)},get active(){return p},get count(){return u.length},clear(){u=[],T(),A()},st:S,sel:rt}}Tn();var of=.045,sf=30,rr=13,Xt=Math.PI,Fo=Xt*2,rf=(i,e,t)=>Math.min(t,Math.max(e,i)),Rt=i=>i/of,Ei=i=>{for(;i>Xt;)i-=Fo;for(;i<-Xt;)i+=Fo;return i},zs=(i,e,t,n)=>i+(e-i)*(1-Math.exp(-t*n)),ai={w:28,d:20},qt={x:Rt(2.15),y:Rt(.652),z:Rt(.1)},Mt={x:7.4,z:2.6,R:4.2,F:1.4,H:2.7,half:5.4},lf=[{x0:-14,x1:-9.8,z0:-9.6,z1:-.6,dir:1,R:3.6,H:3.2},{x0:10,x1:14,z0:-9.6,z1:-4,dir:-1,R:3.2,H:2.8}],Dh=[{x0:-5,z0:4.2,x1:-1.4,z1:7,h:1.05,grind:1,name:"funbox"},{x0:-6.5,z0:-8.8,x1:1.5,z1:-7.9,h:.8,grind:1,name:"ledge"},{x0:2.2,z0:-6.8,x1:8,z1:-5,h:.35,grind:1,name:"manual pad"}],Ih=[{x0:-7.4,x1:-5,z0:4.2,z1:7,h:1.05,dir:1},{x0:-1.4,x1:1,z0:4.2,z1:7,h:1.05,dir:-1},{x0:Mt.x-Mt.half-3.2,x1:Mt.x-Mt.half,z0:Mt.z-2.6,z1:Mt.z+2.6,h:Mt.H,dir:1},{x0:9.6,x1:12.6,z0:-3.2,z1:-.8,h:1.2,dir:-1,kick:1}],f0=[{pts:[[-8,-2.6,1],[-.5,-2.6,1]],name:"rail"},{pts:[[2.4,-9.2,.9],[8.4,-9.2,.9]],name:"rail"}],Lh=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?(e-i.x0)/(i.x1-i.x0):(i.x1-e)/(i.x1-i.x0);return i.h*(i.kick?Math.pow(n,1.5):n)},af=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?i.x1-e:e-i.x0,s=i.x1-i.x0-i.R;if(n<=s)return i.H;let r=1-Math.min(1,(n-s)/i.R);return i.H*(1-Math.sqrt(Math.max(0,1-r*r)))};function p0(i){if(i<=Mt.F)return .25;let e=Math.min(1,(i-Mt.F)/(Mt.R-Mt.F));return .25+(Mt.H-.25)*(1-Math.sqrt(Math.max(0,1-e*e)))}function x1(i,e){let t=0;if(Math.abs(i-Mt.x)<Mt.half&&Math.abs(e-Mt.z)<Mt.half){let n=Math.hypot(i-Mt.x,e-Mt.z);t=n<Mt.R?p0(n):Mt.H}for(let n of Dh)i>n.x0&&i<n.x1&&e>n.z0&&e<n.z1&&(t=Math.max(t,n.h));for(let n of Ih){let s=Lh(n,i,e);s!=null&&(t=Math.max(t,s))}for(let n of lf){let s=af(n,i,e);s!=null&&(t=Math.max(t,s))}return t}var Ph={x0:Rt(-2.96),x1:Rt(2.96),z0:Rt(-2.47),z1:Rt(1.96)},An={x0:Rt(-.3),x1:Rt(1.43),z0:Rt(.02),z1:Rt(.2)},At={x0:Rt(-.6),x1:Rt(.6),z0:Rt(1.7),z1:Rt(1.96),R:3.6,H:3.4},li={x0:Rt(-1.95),x1:Rt(-1.75),z0:Rt(.2),z1:Rt(.42),h:2.2},fn={x0:Rt(-.25),x1:Rt(.2),z0:Rt(.95),z1:Rt(1.05),h:1.1},Ui={x0:Rt(2.15-.725),x1:Rt(2.15+.725),z0:Rt(.1-.56),z1:Rt(.1+.56),h:qt.y},v1=[[-.93,-2.48,-.87,-1.72,.76],[.87,-2.48,.93,-1.72,.76],[-.9,-2.46,-.44,-1.74,.76],[.52,-2.38,.72,-1.92,.46],[-.3,-2.34,0,-2.16,.12],[.2,-1.25,.3,-1.15,.5],[.95,-2.35,1.25,-2.05,.45],[-1.7,-2.3,-1.3,-2,.38],[-2,-2.5,-1.5,-2.1,.8],[-2.8,-.3,-2.4,.1,.45],[-2.85,-1.15,-2.5,-.75,.25],[1.4,.5,1.47,.57,.62],[2.83,.5,2.9,.57,.62],[1.4,-.4,1.47,-.33,.62],[2.83,-.4,2.9,-.33,.62],[1.66,-2.47,1.78,-2.33,.84]].map(([i,e,t,n,s])=>({x0:Rt(i),z0:Rt(e),x1:Rt(t),z1:Rt(n),h:Rt(s)})),ll=[{f:(i,e)=>0},{over:1,f:(i,e)=>i>Ui.x0&&i<Ui.x1&&e>Ui.z0&&e<Ui.z1?qt.y+(Math.abs(i-qt.x)<ai.w/2&&Math.abs(e-qt.z)<ai.d/2?x1(i-qt.x,e-qt.z):0):null},{f:(i,e)=>i>An.x0&&i<An.x1&&e>An.z0&&e<An.z1?qt.y*(i-An.x0)/(An.x1-An.x0):null},{f:(i,e)=>{if(i<At.x0||i>At.x1||e<At.z0||e>At.z1)return null;let t=At.z1-e,n=At.z1-At.z0-At.R;if(t<=n)return At.H;let s=1-Math.min(1,(t-n)/At.R);return At.H*(1-Math.sqrt(Math.max(0,1-s*s)))}},{f:(i,e)=>i>li.x0&&i<li.x1&&e>li.z0&&e<li.z1?li.h*Math.pow((i-li.x0)/(li.x1-li.x0),1.4):null},{f:(i,e)=>i>fn.x0&&i<fn.x1&&e>fn.z0&&e<fn.z1?fn.h:null}];function y1(){let i=[],e=(n,s,r)=>i.push({pts:n,name:s,closed:!!r}),t=(n,s,r)=>[n+qt.x,s+qt.z,r+qt.y];for(let n of f0)e(n.pts.map(s=>t(...s)),n.name);for(let n of Dh)n.grind&&(e([t(n.x0,n.z0,n.h),t(n.x1,n.z0,n.h)],n.name),e([t(n.x0,n.z1,n.h),t(n.x1,n.z1,n.h)],n.name),e([t(n.x0,n.z0,n.h),t(n.x0,n.z1,n.h)],n.name),e([t(n.x1,n.z0,n.h),t(n.x1,n.z1,n.h)],n.name));{let s=[];for(let r=0;r<36;r++){let o=r/36*Fo;s.push(t(Mt.x+Math.cos(o)*Mt.R,Mt.z+Math.sin(o)*Mt.R,Mt.H))}e(s,"bowl coping",!0)}for(let n of lf){let s=n.dir>0?n.x0+(n.x1-n.x0-n.R)*0+(n.x1-n.x0)-(n.x1-n.x0)+n.x0+(n.x1-n.x0)-(n.x1-n.x0):0,r=n.dir>0?n.x0+(n.x1-n.x0-n.R):n.x1-(n.x1-n.x0-n.R);e([t(r,n.z0,n.H),t(r,n.z1,n.H)],"coping")}return e([[At.x0,At.z0+(At.z1-At.z0-At.R),At.H],[At.x1,At.z0+(At.z1-At.z0-At.R),At.H]],"coping"),e([[Ui.x0,Ui.z0,qt.y],[Ui.x1,Ui.z0,qt.y],[Ui.x1,Ui.z1,qt.y],[Ui.x0,Ui.z1,qt.y]],"table edge",!0),e([[fn.x0,fn.z0,fn.h],[fn.x1,fn.z0,fn.h]],"book ledge"),e([[fn.x0,fn.z1,fn.h],[fn.x1,fn.z1,fn.h]],"book ledge"),e([[Rt(-1.5),Rt(-.35),1.05],[Rt(-.55),Rt(-.35),1.05]],"floor rail"),e([[An.x0+2,An.z0,0],[An.x1,An.z0,qt.y]],"plank edge"),i}var d0=y1(),_1=[["N",Rt(.3),Rt(-.75),2.2],["0",Rt(0),Rt(-2.15),1.4],["I",qt.x+Mt.x,qt.z+Mt.z,qt.y+Mt.H+3.4],["S",Rt(0),Rt(1.72),At.H+3],["E",Rt(.92),Rt(.11),qt.y*.5+3.2]],M1={none:["kickflip",1,0,250,.36],left:["kickflip",1,0,250,.36],right:["heelflip",-1,0,260,.36],up:["tre flip",1,1,420,.46],down:["varial kickflip",1,.5,330,.42]},S1={none:["indy",90],left:["melon",100],right:["indy",90],up:["nosegrab",110],down:["tailgrab",110]};function m0(i,{table:e,mobile:t,sfx:n,onTrick:s,onCombo:r,onLetter:o,onSecret:a}){let l=new dt;l.scale.setScalar(of),i.add(l);let c=new dt;c.position.set(qt.x,qt.y,qt.z),l.add(c);let h=(E,D=.8,z=0)=>new gn({color:E,roughness:D,metalness:z}),u=h(10131086,.92),d=h(8223348,.92),p=h(13041408,.7),m=h(12633290,.3,.9),S=h(2105896,.9),g=h(13214314,.7),f=h(11043406,.75),v=(E,D,z=c)=>{let ue=new ge(E,D);return ue.castShadow=ue.receiveShadow=!0,z.add(ue),ue},M=(E,D,z,ue,ce,oe,be,Ee=c)=>{let pe=v(new _t(E,D,z),ue,Ee);return pe.position.set(ce,oe,be),pe},_=(E,D,z,ue,ce,oe,be,Ee,pe=c,qe=0,nt=0,gt=0)=>{let Zt=new $t(D-E,ue-z,ce,oe);Zt.rotateX(-Xt/2),Zt.translate((E+D)/2,0,(z+ue)/2);let ie=Zt.attributes.position;for(let Ve=0;Ve<ie.count;Ve++){let Qe=be(ie.getX(Ve),ie.getZ(Ve));ie.setY(Ve,Qe??-.01)}Zt.computeVertexNormals();let Ie=v(Zt,Ee,pe);return Ie.position.set(qe,nt,gt),Ie},T=document.createElement("canvas");T.width=T.height=1024;{let E=T.getContext("2d");E.fillStyle="#8b877f",E.fillRect(0,0,1024,1024);for(let D=0;D<3e4;D++){let z=90+Math.random()*90|0;E.fillStyle=`rgba(${z},${z},${z-6},.1)`,E.fillRect(Math.random()*1024,Math.random()*1024,2,2)}E.strokeStyle="rgba(40,40,40,.35)",E.lineWidth=2;for(let D=0;D<1024;D+=128)E.beginPath(),E.moveTo(D,0),E.lineTo(D,1024),E.stroke(),E.beginPath(),E.moveTo(0,D),E.lineTo(1024,D),E.stroke();E.fillStyle="rgba(198,255,0,.55)",E.font="900 110px Arial Black,Arial",E.fillText("n0ise",90,960);for(let D=0;D<14;D++)E.fillStyle=`rgba(0,0,0,${.05+Math.random()*.08})`,E.beginPath(),E.ellipse(Math.random()*1024,Math.random()*1024,20+Math.random()*60,10+Math.random()*30,Math.random()*3,0,7),E.fill()}let A=new Mi(T);A.colorSpace=on,A.anisotropy=8;let y=h(16777215,.92);y.map=A;let b=new ge(new $t(ai.w,ai.d),y);b.rotation.x=-Xt/2,b.receiveShadow=!0,c.add(b),M(ai.w+.8,.9,ai.d+.8,S,0,-.46,0).castShadow=!1,_(Mt.x-Mt.half,Mt.x+Mt.half,Mt.z-Mt.half,Mt.z+Mt.half,72,72,(E,D)=>{let z=Math.hypot(E-Mt.x,D-Mt.z);return z<Mt.R?p0(z):Mt.H},u),[[0,-1],[0,1],[-1,0],[1,0]].forEach(([E,D])=>M(E?.06:Mt.half*2,Mt.H,D?.06:Mt.half*2,d,Mt.x+E*Mt.half,Mt.H/2,Mt.z+D*Mt.half));{let E=new ge(new Rs(Mt.R,.09,8,72),m);E.rotation.x=Xt/2,E.position.set(Mt.x,Mt.H,Mt.z),E.castShadow=!0,c.add(E)}for(let E of lf){_(E.x0,E.x1,E.z0,E.z1,40,8,(ue,ce)=>af(E,ue,ce),g);let D=E.dir>0?E.x0+(E.x1-E.x0-E.R):E.x1-(E.x1-E.x0-E.R),z=v(new Ot(.09,.09,E.z1-E.z0,10),m);z.rotation.x=Xt/2,z.position.set(D,E.H,(E.z0+E.z1)/2),M(.06,E.H,E.z1-E.z0,f,E.dir>0?E.x0:E.x1,E.H/2,(E.z0+E.z1)/2),[E.z0,E.z1].forEach(ue=>{let ce=new Xi;ce.moveTo(0,0);for(let Ee=0;Ee<=24;Ee++){let pe=E.x0+(E.x1-E.x0)*Ee/24;ce.lineTo(pe,af(E,pe,(E.z0+E.z1)/2)||0)}ce.lineTo(E.x1,0);let oe=new ho(ce),be=v(oe,f);be.position.z=ue,be.material=f,be.material.side=Sn})}for(let E of Dh)M(E.x1-E.x0,E.h,E.z1-E.z0,E.name==="funbox"?g:d,(E.x0+E.x1)/2,E.h/2,(E.z0+E.z1)/2),[[E.x0,E.z0,E.x1,E.z0],[E.x0,E.z1,E.x1,E.z1]].forEach(([D,z,ue])=>{v(new _t(ue-D+.05,.06,.08),m).position.set((D+ue)/2,E.h,z)});for(let E of Ih)_(E.x0,E.x1,E.z0,E.z1,16,4,(D,z)=>Lh(E,Math.min(E.x1-.001,Math.max(E.x0+.001,D)),Math.min(E.z1-.001,Math.max(E.z0+.001,z))),E.kick?g:p);for(let E of f0){let[D,z]=E.pts,ue=Math.hypot(z[0]-D[0],z[1]-D[1]),ce=v(new Ot(.07,.07,ue,10),m);ce.rotation.z=Xt/2,ce.rotation.y=-Math.atan2(z[1]-D[1],z[0]-D[0]),ce.position.set((D[0]+z[0])/2,D[2],(D[1]+z[1])/2);for(let oe of[.05,.95])M(.12,D[2],.12,m,D[0]+(z[0]-D[0])*oe,D[2]/2,D[1]+(z[1]-D[1])*oe)}[[0,-ai.d/2-.15,ai.w,.3],[0,ai.d/2+.15,ai.w,.3],[-ai.w/2-.15,0,.3,ai.d],[ai.w/2+.15,0,.3,ai.d]].forEach(([E,D,z,ue])=>M(z,.4,ue,d,E,.2,D)),M(.12,3.4,.12,m,-12.5,1.7,8.5);let L=new ge(new _n(.25,12,8),new Kt({color:new $e(16767392).multiplyScalar(2.5)}));L.position.set(-12.5,3.5,8.5),c.add(L),M(.3,1.6,.3,h(5913122),12.5,.8,8);{let E=new ge(new vr(1.6,1),h(3107386,.9));E.position.set(12.5,2.6,8),E.castShadow=!0,c.add(E)}{let E=M(An.x1-An.x0+.6,.35,An.z1-An.z0,g,0,0,0,l),D=Math.hypot(An.x1-An.x0,qt.y),z=Math.atan2(qt.y,An.x1-An.x0);E.geometry=new _t(D+.4,.35,An.z1-An.z0),E.rotation.z=z,E.position.set((An.x0+An.x1)/2,qt.y/2-.18,(An.z0+An.z1)/2)}_(At.x0,At.x1,At.z0,At.z1,10,30,(E,D)=>ll[3].f(E,D),g,l);{let E=v(new Ot(.09,.09,At.x1-At.x0,10),m,l);E.rotation.z=Xt/2,E.position.set((At.x0+At.x1)/2,At.H,At.z0+(At.z1-At.z0-At.R))}[At.x0,At.x1].forEach(E=>{let D=new Xi;D.moveTo(At.z0,0);for(let ue=0;ue<=24;ue++){let ce=At.z0+(At.z1-At.z0)*ue/24;D.lineTo(ce,ll[3].f((At.x0+At.x1)/2,Math.min(At.z1-.001,ce))||0)}D.lineTo(At.z1,0);let z=v(new ho(D),f,l);z.material.side=Sn,z.rotation.y=-Xt/2,z.position.x=E}),_(li.x0,li.x1,li.z0,li.z1,10,2,(E,D)=>ll[4].f(Math.min(li.x1-.001,Math.max(li.x0+.001,E)),Math.min(li.z1-.001,Math.max(li.z0+.001,D))),g,l);{let E=[8003364,2046554,14208952,2763306];for(let D=0;D<3;D++){let z=M(fn.x1-fn.x0-D*.6,fn.h/3,fn.z1-fn.z0-D*.2,h(E[D],.7),(fn.x0+fn.x1)/2+D*.2,fn.h/6+D*fn.h/3,(fn.z0+fn.z1)/2,l);z.rotation.y=(D-1)*.01}}{let E=d0.find(ce=>ce.name==="floor rail"),[D,z]=E.pts,ue=v(new Ot(.08,.08,z[0]-D[0],10),m,l);ue.rotation.z=Xt/2,ue.position.set((D[0]+z[0])/2,D[2],D[1]);for(let ce of[.06,.94])M(.12,D[2],.12,m,D[0]+(z[0]-D[0])*ce,D[2]/2,D[1],l)}let R=l.children.filter(E=>E!==c),U=_1.map(([E,D,z,ue])=>{let ce=document.createElement("canvas");ce.width=ce.height=128;let oe=ce.getContext("2d");oe.fillStyle="#c6ff00",oe.font="900 110px Arial Black,Arial",oe.textAlign="center",oe.fillText(E,64,104);let be=new Mi(ce);be.colorSpace=on;let Ee=new ts(new Gi({map:be,transparent:!0,depthWrite:!1}));return Ee.scale.setScalar(2.2),Ee.position.set(D,ue,z),Ee.visible=!1,l.add(Ee),{ch:E,m:Ee,got:!1}}),I=new dt;l.add(I);let k=new dt;I.add(k);let O=new dt;k.add(O);{let E=new Xi,D=1.05,z=.3;E.moveTo(-D+z,-z),E.lineTo(D-z,-z),E.absarc(D-z,0,z,-Xt/2,Xt/2),E.lineTo(-D+z,z),E.absarc(-D+z,0,z,Xt/2,Xt*1.5);let ue=new xr(E,{depth:.08,bevelEnabled:!1,curveSegments:10});ue.rotateX(Xt/2),ue.translate(0,.42,0);let ce=v(ue,[h(1315860,.95),h(15261904,.55)],O);ce.position.y=0;let oe=h(12106948,.35,.9);for(let be of[-.62,.62]){M(.14,.12,.5,oe,be,.3,0,O);for(let Ee of[-.27,.27]){let pe=v(new Ot(.15,.15,.13,14),h(15920344,.5),O);pe.rotation.x=Xt/2,pe.position.set(be,.17,Ee)}}}let X=new dt;k.add(X),X.position.y=.5;let te=h(13146746,.7),Z=h(1908518,.85),ye=h(7038037,.9),re=h(16052714,.6),ve=h(13041408,.6),fe=(E,D,z)=>{let ue=new dt,ce=v(new _t(D,E,D),z,ue);return ce.position.y=-E/2,ue},_e=new dt;_e.position.y=.82,X.add(_e);let Be=[0,1].map(E=>{let D=fe(.42,.2,ye),z=fe(.42,.18,ye);D.position.set(E?.38:-.38,0,0),z.position.y=-.42,D.add(z);let ue=M(.34,.12,.2,re,.05,-.43,0,z);return _e.add(D),{th:D,sh:z}}),de=new dt;_e.add(de),M(.5,.62,.32,Z,0,.33,0,de);let Ae=new dt;Ae.position.y=.78,de.add(Ae),v(new _n(.2,14,12),te,Ae);{let E=v(new _n(.215,14,8,0,Fo,0,Xt/2),ve,Ae);E.position.y=.03;let D=M(.22,.03,.2,ve,.14,.05,0,Ae)}let Le=[0,1].map(E=>{let D=fe(.32,.13,Z),z=fe(.3,.11,te);return D.position.set(0,.58,E?.24:-.24),z.position.y=-.32,D.add(z),de.add(D),{u:D,f:z}}),Ge=80,Ce=new Float32Array(Ge*3),Ue=new Float32Array(Ge*3),at=new Float32Array(Ge),We=new nn;We.setAttribute("position",new Cn(Ce,3));let rt=new Vi(We,new Pi({color:16760928,size:.1,transparent:!0,depthWrite:!1,blending:Kn}));rt.frustumCulled=!1,l.add(rt);let he=0,Y=(E,D,z,ue=1)=>{let ce=he++%Ge;Ce.set([E,D,z],ce*3),Ue.set([(Math.random()-.5)*4*ue,Math.random()*3.5*ue,(Math.random()-.5)*4*ue],ce*3),at[ce]=.3+Math.random()*.2},$=new ge(new is(1,20),new Kt({color:0,transparent:!0,opacity:.35,depthWrite:!1}));$.rotation.x=-Xt/2,$.scale.set(1.3,.5,1),l.add($);let x={x:0,y:0,z:0,h:0,vh:0,sp:0,vy:0,air:!1,crouch:0,charge:0,jumpHeld:!1,airT:0,flip:null,flipT:0,grab:null,grabT:0,spin:0,spinV:0,manual:null,grind:null,bail:0,fakie:!1,pitch:0,roll:0,vert:!1,slopeVy:0,landT:0,snap:0,bal:0,push:0,ground:0,mode:"park",coasting:0},Me={list:[],base:0,mult:0,open:!1,end:0},Te=0,Ze=0,He=(E,D)=>s&&s(E,D);function Ke(E,D){Me.open=!0;let z=Me.list[Me.list.length-1];z&&z.n===E?z.k++:Me.list.push({n:E,k:1}),Me.base+=D,Me.mult++,Me.end=0,je()}let pt=()=>Me.list.map(E=>E.n+(E.k>1?" \xD7"+E.k:"")).join(" + ");function je(){r&&r({text:pt(),base:Math.round(Me.base),mult:Me.mult,score:Te,bal:x.grind||x.manual?x.bal:null})}function W(){if(!Me.open)return;let E=Math.round(Me.base*Math.max(1,Me.mult));Te+=E,Ze=Math.max(Ze,E),He(`${pt()}`,`+${E.toLocaleString()}`),Me.list=[],Me.base=0,Me.mult=0,Me.open=!1,r&&r({text:"",base:0,mult:0,score:Te,bal:null})}function St(E){x.bail>0||(x.bail=1.4,Me.list=[],Me.base=0,Me.mult=0,Me.open=!1,x.grind=null,x.manual=null,x.flip=null,x.grab=null,x.sp*=.25,n&&n.bail&&n.bail(),n&&n.grind&&n.grind(!1),He(E||"bail",""),r&&r({text:"",base:0,mult:0,score:Te,bal:null}),ne.rumble&&ne.rumble(.9,.35))}let tt=.55;function ut(E,D,z,ue=tt){let ce=-1e9;for(let oe of ll){let be=oe.f(E,D);be!=null&&be<=z+ue&&be>ce&&(ce=be)}return ce}function Pe(E,D,z,ue,ce){for(let oe of ll){if(oe.over){let Ee=oe.f(E,D),pe=oe.f(ue,ce);if(Ee!=null&&pe==null&&z<Ee-.25&&z>Ee-3)return!0;continue}let be=oe.f(E,D);if(be!=null&&be>z+tt+.15&&!(oe.f(ue,ce)!=null&&oe.f(ue,ce)>z-tt))return!0}for(let oe of v1)if(E>oe.x0-.4&&E<oe.x1+.4&&D>oe.z0-.4&&D<oe.z1+.4&&z<oe.h-.2&&z+1.8>0)return!0;if(Math.abs(E-qt.x)<ai.w/2&&Math.abs(D-qt.z)<ai.d/2&&z>qt.y-1){let oe=E-qt.x,be=D-qt.z,Ee=ue-qt.x,pe=ce-qt.z;for(let nt of Dh)if(oe>nt.x0&&oe<nt.x1&&be>nt.z0&&be<nt.z1&&!(Ee>nt.x0&&Ee<nt.x1&&pe>nt.z0&&pe<nt.z1)&&z<qt.y+nt.h-.25&&!Ih.some(gt=>Lh(gt,Ee,pe)!=null))return!0;let qe=(nt,gt)=>Math.abs(nt-Mt.x)<Mt.half&&Math.abs(gt-Mt.z)<Mt.half;if(qe(oe,be)&&!qe(Ee,pe)&&z<qt.y+Mt.H-.25&&!Ih.some(nt=>Lh(nt,Ee,pe)!=null))return!0}return E<Ph.x0||E>Ph.x1||D<Ph.z0||D>Ph.z1}let wt=(E,D,z)=>{let ce=ut(E,D,z,tt+1.5),oe=(be,Ee)=>{let pe=ut(be,Ee,ce,1.2);return pe<-1e8?ce:pe};return[(oe(E+.12,D)-oe(E-.12,D))/(2*.12),(oe(E,D+.12)-oe(E,D-.12))/(2*.12)]},Xe=!1;function ot(E,D){if(E=Math.min(E,.033),x.bail>0){if(x.bail-=E,x.sp*=Math.pow(.2,E),x.x+=Math.cos(x.h)*x.sp*E,x.z+=Math.sin(x.h)*x.sp*E,x.air){x.vy-=sf*E,x.y+=x.vy*E;let oe=ut(x.x,x.z,x.y);x.y<=oe&&(x.y=oe,x.air=!1,x.vy=0)}x.bail<=0&&(x.air=!1,x.crouch=0,x.flip=null,x.spin=0,x.y=ut(x.x,x.z,x.y+.5)),ee(E),N(E);return}let z=rf(D.steer||0,-1,1),ue=!!D.jump;ue&&!Xe&&(x.jumpHeld=!0,x.charge=0),x.jumpHeld&&(x.charge=Math.min(.35,x.charge+E),x.crouch=zs(x.crouch,1,14,E));let ce=Xe&&!ue&&x.jumpHeld;if(Xe=ue,ce&&(x.jumpHeld=!1),x.grind){De(E,D,ce,z),ee(E),N(E);return}if(x.air?le(E,D,z):B(E,D,z,ce),x.mode==="free"){for(let oe of U)if(!oe.got&&oe.m.visible&&Math.hypot(x.x-oe.m.position.x,x.y+1-oe.m.position.y,x.z-oe.m.position.z)<1.8){oe.got=!0,oe.m.visible=!1,n&&n.secret&&n.secret();let be=U.filter(Ee=>Ee.got).length;o&&o(oe.ch,be,U.length),be===U.length&&a&&a("letters")}}x.mode==="free"&&x.y>qt.y-.5&&x.fromFloor&&!x.air&&(x.fromFloor=!1,a&&a("tabletop")),x.y<1&&!x.air&&(x.fromFloor=!0),Me.open&&!x.air&&!x.grind&&!x.manual&&(Me.end+=E,Me.end>.5&&W()),ee(E),N(E)}function B(E,D,z,ue){let[ce,oe]=wt(x.x,x.z,x.y),be=Math.cos(x.h),Ee=Math.sin(x.h),pe=ce*be+oe*Ee,qe=-ce*Ee+oe*be,nt=z*(2.9-Math.min(1.4,Math.abs(x.sp)*.09))*(x.manual?.6:1);x.h+=nt*E,D.push>0&&!x.manual?x.sp<rr&&(x.sp+=((rr-x.sp)*1.8+Math.max(0,pe)*9)*E*D.push,x.push+=E*7):D.push<0?x.sp=Math.max(0,x.sp-16*E*-D.push):x.sp-=x.sp*.06*E+Math.sign(x.sp)*.35*E;let gt=Math.atan(pe);if(x.sp+=-sf*.6*Math.sin(gt)*E,x.sp=rf(x.sp,-rr*.7,rr*1.6),x.sp<-.4&&(x.h=Ei(x.h+Xt),x.sp=-x.sp,x.fakie=!x.fakie),x.pitch=zs(x.pitch,gt,20,E),x.roll=zs(x.roll,Math.atan(qe),20,E),pe>3.2&&x.sp>1){x.vSpeed=x.sp,w(x.sp*Math.sin(gt)*1.02,1.1,!0);return}if(ue){let mt=8.2+x.charge*10;w(mt+Math.max(0,x.sp*Math.sin(gt))*.9,x.sp*Math.cos(gt),!1),x.charge=0,n&&n.pop&&n.pop(),x.vert||Ke(x.fakie?"nollie":"ollie",40);return}x.crouch=x.jumpHeld?x.crouch:zs(x.crouch,Math.max(0,.25-x.sp*.01),6,E),D.manual&&!x.manual&&x.sp>2&&(x.manual={t:0,nose:D.dir==="up"},x.bal=(Math.random()-.5)*.2,n&&n.click&&n.click()),x.manual&&(D.manual?(x.manual.t+=E,x.bal+=(x.bal*1.8+(Math.random()-.5)*1.2)*E+(D.balance||0)*2.6*E,Me.end=0,je(),Math.abs(x.bal)>1&&(x.manual=null,St("lost the manual"))):(x.manual.t>.3&&Ke(x.manual.nose?"nose manual":"manual",Math.round(x.manual.t*80)),x.manual=null));let Zt=x.sp*Math.cos(gt),ie=x.x+Math.cos(x.h)*Zt*E,Ie=x.z+Math.sin(x.h)*Zt*E;Pe(ie,Ie,x.y,x.x,x.z)?(Pe(ie,x.z,x.y,x.x,x.z)?Pe(x.x,Ie,x.y,x.x,x.z)||(x.z=Ie):(x.x=ie,x.h=Math.atan2(0,Math.cos(x.h))||x.h),x.sp>6&&(n&&n.bump&&n.bump(),ne.rumble&&ne.rumble(.4,.1)),x.sp*=.55,x.h=Ei(x.h+Xt*.08*(Math.random()<.5?-1:1))):(x.x=ie,x.z=Ie);let Ve=x.y,Qe=ut(x.x,x.z,x.y,tt+Math.abs(pe)*Zt*E*1.6);if(x.slopeVy=(Qe-Ve)/Math.max(E,1e-4),Ve-Qe>.12+Math.abs(Zt)*E*.5){x.air=!0,x.airT=0,x.vy=Math.max(Math.min(x.lastSlopeVy||0,14),-2),x.vh=x.h,x.flip=null,x.grab=null,x.spin=0,x.vert=!1,x.manual=null,x.y=Ve,x.startY=Ve,x.vy>2&&!x.fakie&&Ke("air",30);return}x.y=Qe,x.lastSlopeVy=x.slopeVy,x.vh=x.h}function w(E,D,z){x.air=!0,x.airT=0,x.vy=E,x.vh=x.h,x.vert=z,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.manual=null,x.startY=x.y,x.crouch=.2,z&&(x.launchH=x.h,x.vh=Ei(x.h+Xt)),x.sp=D}function le(E,D,z){if(x.airT+=E,D.flip&&!x.flip&&!x.grab&&x.airT<1.5){let nt=M1[D.dir||"none"];x.flip={name:nt[0],sx:nt[1],sy:nt[2],pts:nt[3],dur:nt[4],t:0},n&&n.pop&&n.pop()}if(x.flip&&x.flip.t<1&&(x.flip.t+=E/x.flip.dur,x.flip.t>=1&&(x.flip.t=1,Ke(x.fakie?"fakie "+x.flip.name:x.flip.name,x.flip.pts),x.flip.done=1)),D.grab&&!x.flip&&!x.grab){let nt=S1[D.dir||"none"];x.grab={name:nt[0],pts:nt[1],t:0}}x.grab&&(x.grab.t+=E,D.grab||(x.grab.t>.2&&Ke(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null));let ue=(z+(D.spin||0))*7.5;x.spinV=zs(x.spinV,ue,10,E),x.h=Ei(x.h+x.spinV*E),x.spin+=x.spinV*E,x.vert&&Math.abs(z)+Math.abs(D.spin||0)<.1&&(x.h=Ei(x.h+Ei(x.vh-x.h)*Math.min(1,E*3.2))),x.pitch=zs(x.pitch,0,6,E),x.roll=zs(x.roll,0,6,E),x.vy-=sf*E;let ce=x.y+x.vy*E,oe=Math.cos(x.vh)*x.sp*E,be=Math.sin(x.vh)*x.sp*E,Ee=x.x+(x.vert?-Math.cos(x.vh)*0:0)+oe,pe=x.z+be;if(x.vert&&(Ee=x.x+Math.cos(x.vh)*x.sp*E,pe=x.z+Math.sin(x.vh)*x.sp*E),Pe(Ee,pe,ce,x.x,x.z)&&!x.vert&&(x.sp*=.3,Ee=x.x,pe=x.z),x.x=Ee,x.z=pe,x.vy<4&&x.airT>.08&&Se(D))return;let qe=ut(x.x,x.z,x.y,.3);ce<=qe&&x.vy<=0?(x.y=qe,we(D)):x.y=ce}function we(E){let D=-x.vy,z=Ei(x.h-x.vh),ue=Math.abs(z);x.flip&&!x.flip.done&&x.flip.t>=.7&&(x.flip.t=1,Ke(x.fakie?"fakie "+x.flip.name:x.flip.name,Math.round(x.flip.pts*.8)));let ce=x.flip&&x.flip.t<.7,oe=!!x.grab;if(ce){St("landed on the board"),x.air=!1,x.vy=0;return}if(ue>.85&&ue<Xt-.85){St("sideways"),x.air=!1,x.vy=0;return}let be=ue>=Xt-.85,Ee=Math.round(Math.abs(x.spin)/Xt);if(Ee>=1&&!x.vert&&Ke((be?x.fakie?"":"fakie ":"")+Ee*180+(x.spin>0?" fs":" bs"),Ee*120),x.vert){let gt=Math.round(Math.abs(Ei(x.h-x.launchH))/Xt)*180;Ke(gt>=360?`${gt} on vert`:"vert air",Math.round(60+x.airT*140))}oe&&(Ke(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null),be&&!x.vert&&(x.fakie=!x.fakie),x.h=x.vert?x.h:be?Ei(x.vh+Xt):x.vh,be&&!x.vert&&(x.h=x.vh,x.fakie=x.fakie);let[pe,qe]=wt(x.x,x.z,x.y),nt=Math.hypot(pe,qe);if(x.vert)x.h=Ei(x.launchH+Xt),x.sp=Math.min(rr*1.5,Math.max(x.vSpeed*.92,D));else if(nt>.4){let gt=-pe/nt,Zt=-qe/nt;x.h=Math.atan2(Zt,gt),x.sp=Math.max(x.sp,Math.min(rr*1.5,D*.95))}x.air=!1,x.vy=0,x.vert=!1,x.flip=null,x.spin=0,x.spinV=0,x.crouch=Math.min(1,.4+D*.04),x.landT=.25,D>20&&Ke("big drop",Math.round(D*8)),Me.end=0,n&&n.land&&n.land(),ne.rumble&&ne.rumble(Math.min(1,.2+D*.03),.12),E.manual&&x.sp>2&&(x.manual={t:0,nose:E.dir==="up"},x.bal=0)}function Se(E){for(let D of d0){let z=D.pts.length,ue=D.closed?z:z-1;for(let ce=0;ce<ue;ce++){let oe=D.pts[ce],be=D.pts[(ce+1)%z],Ee=be[0]-oe[0],pe=be[1]-oe[1],qe=Ee*Ee+pe*pe;if(!qe)continue;let nt=rf(((x.x-oe[0])*Ee+(x.z-oe[1])*pe)/qe,0,1),gt=oe[0]+Ee*nt,Zt=oe[1]+pe*nt,ie=oe[2]+(be[2]-oe[2])*nt;if(Math.hypot(x.x-gt,x.z-Zt)>.75||x.y<ie-.5||x.y>ie+.9||!D.closed&&(nt<=0&&ce===0||nt>=1&&ce===ue-1))continue;let Ve=Math.atan2(pe,Ee),Qe=Math.abs(Ei(Ve-x.vh)),mt=Math.min(Qe,Xt-Qe),Et;if(mt<.75)Et=E.dir==="up"?"nosegrind":E.dir==="down"?"5-0":E.dir==="left"?"crooked":E.dir==="right"?"smith":"50-50";else if(mt>1.05)Et=E.dir==="up"?"noseslide":E.dir==="down"?"tailslide":"boardslide";else continue;let Lt=Qe<Xt/2?1:-1,jt=mt>1.05;x.grind={r:D,k:ce,t:nt,dir:Lt,type:Et,slide:jt,time:0,name:D.name},x.air=!1,x.vy=0,x.snap=1,x.sx=x.x,x.sy=x.y,x.sz=x.z,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.vert=!1,x.sp=Math.max(x.sp,jt?5:6),x.bal=(Math.random()-.5)*.3,n&&n.land&&n.land(),n&&n.grind&&n.grind(!0),ne.rumble&&ne.rumble(.5,.08);for(let yt=0;yt<10;yt++)Y(gt,ie+.1,Zt,1.4);return!0}}return!1}function De(E,D,z,ue){let ce=x.grind,oe=ce.r,be=oe.pts.length,Ee=oe.closed?be:be-1,pe=oe.pts[ce.k],qe=oe.pts[(ce.k+1)%be],nt=Math.hypot(qe[0]-pe[0],qe[1]-pe[1]);for(ce.t+=ce.dir*x.sp*E/nt,ce.time+=E,x.sp=Math.max(4,x.sp-(ce.slide?1.6:.8)*E);ce.t>1||ce.t<0;)if(ce.t>1)if(ce.k<Ee-1||oe.closed)ce.k=(ce.k+1)%Ee,ce.t=(ce.t-1)*nt,pe=oe.pts[ce.k],qe=oe.pts[(ce.k+1)%be],nt=Math.hypot(qe[0]-pe[0],qe[1]-pe[1]),ce.t/=nt;else{q(!1);return}else if(ce.k>0||oe.closed){ce.k=(ce.k-1+Ee)%Ee,pe=oe.pts[ce.k],qe=oe.pts[(ce.k+1)%be];let Qe=nt;nt=Math.hypot(qe[0]-pe[0],qe[1]-pe[1]),ce.t=1+ce.t*Qe/nt}else{q(!1);return}let gt=pe[0]+(qe[0]-pe[0])*ce.t,Zt=pe[1]+(qe[1]-pe[1])*ce.t,ie=pe[2]+(qe[2]-pe[2])*ce.t,Ie=Math.atan2(qe[1]-pe[1],qe[0]-pe[0])+(ce.dir<0?Xt:0);x.vh=Ie,x.h=ce.slide?Ei(Ie+Xt/2):Ie,x.snap=Math.max(0,x.snap-E*9);let Ve=1-x.snap*x.snap;if(x.x=x.sx+(gt-x.sx)*Ve,x.z=x.sz+(Zt-x.sz)*Ve,x.y=x.sy+(ie-x.sy)*Ve,x.snap<=0&&(x.x=gt,x.z=Zt,x.y=ie),x.bal+=(x.bal*1.5+(Math.random()-.5)*1.1)*E+ue*2.4*E,je(),Math.random()<.7&&Y(gt+(Math.random()-.5)*.3,ie+.08,Zt+(Math.random()-.5)*.3),x.pitch=zs(x.pitch,Math.atan2(qe[2]-pe[2],nt)*ce.dir,10,E),x.roll=0,x.crouch=zs(x.crouch,.55,8,E),Math.abs(x.bal)>1){q(!1,!0);return}z&&q(!0)}function q(E,D){let z=x.grind;x.grind=null,n&&n.grind&&n.grind(!1);let ue=(z.name==="bowl coping"||z.name==="coping"?"coping ":z.name==="table edge"?"table ":"")+z.type;if(Ke(ue,Math.round(80+z.time*220)),z.name==="bowl coping"&&z.time>2.5&&a&&a("bowl"),x.air=!0,x.airT=.05,x.vy=E?8.2:D?.5:2.2,x.startY=x.y,x.vert=!1,x.spin=0,x.spinV=0,x.flip=null,x.grab=null,D){let ce=x.bal>0?1:-1;x.vh=Ei(x.vh+ce*.9),x.sp*=.6}x.h=x.vh,E&&n&&n.pop&&n.pop()}let V=new yn,G=new fi(0,0,0,"YXZ");function ee(E){I.position.set(x.x,x.y,x.z),I.rotation.set(0,-x.h,0),k.rotation.set(x.roll*.9,0,x.pitch*.95,"YXZ");let D=x.crouch,z=x.air?1:0,ue=performance.now()/1e3,ce=!x.air&&!x.grind&&!x.manual&&x.sp<rr*.95&&x.push>0&&(x.lastPush=(x.lastPush||0)+E)<.4;if(Be.forEach((Ee,pe)=>{let qe=.15+D*1.1;Ee.th.rotation.z=qe*(pe?1:-1)*.5,Ee.sh.rotation.z=-qe*(pe?1:-1)*.9,Ee.th.rotation.x=0}),_e.position.y=.82-D*.28,X.rotation.y=Xt/2*0,de.rotation.z=-D*.25+(x.manual?(x.manual.nose?.35:-.25)+x.bal*.3:0)+(x.grind?x.bal*.35:0),de.rotation.x=x.grind?x.bal*.2:0,Le.forEach((Ee,pe)=>{let qe=pe?1:-1;Ee.u.rotation.x=qe*(.35+z*.7+(x.grind||x.manual?1.1:0)+Math.abs(x.bal)*.6),Ee.u.rotation.z=.2,Ee.f.rotation.z=-.3}),x.grab){let Ee=x.grab.name==="melon"||x.grab.name==="tailgrab"?-1:1;Le[1].u.rotation.z=-1.2*Ee,Le[1].u.rotation.x=.2,_e.position.y=.62,Be.forEach(pe=>{pe.th.rotation.z*=1.6,pe.sh.rotation.z*=1.4})}if(X.position.y=.5+(x.air?.15:0),O.rotation.set(0,0,0),O.position.y=0,x.flip){let Ee=x.flip.t,pe=1-Math.pow(1-Ee,2);O.rotation.x=x.flip.sx*pe*Fo,O.rotation.y=x.flip.sy*pe*Fo,O.position.y=Math.sin(Ee*Xt)*.55,X.position.y+=Math.sin(Ee*Xt)*.25}if(x.grind&&x.grind.slide&&(O.rotation.y=Xt/2),x.manual&&(k.rotation.z+=x.manual.nose?-.22:.22),x.bail>0){let Ee=1-x.bail/1.4;X.rotation.z=-Math.min(1.3,Ee*5),X.position.y=.5-Math.min(.6,Ee*2),O.position.x=Math.min(2.5,Ee*6),O.rotation.z=Ee*3}else X.rotation.z=0,O.position.x=0,O.rotation.z=0;let oe=ut(x.x,x.z,x.y+.1,.2);$.position.set(x.x,(oe>-1e8?oe:x.y)+.03,x.z),$.rotation.z=-x.h;let be=Math.max(0,x.y-oe);$.material.opacity=.35/(1+be*.3),x.landT>0&&(x.landT-=E)}function N(E){for(let z=0;z<Ge;z++)at[z]>0?(at[z]-=E,Ue[z*3+1]-=12*E,Ce[z*3]+=Ue[z*3]*E,Ce[z*3+1]+=Ue[z*3+1]*E,Ce[z*3+2]+=Ue[z*3+2]*E,at[z]<=0&&(Ce[z*3+1]=-500)):Ce[z*3+1]=-500;We.attributes.position.needsUpdate=!0,n&&n.roll&&n.roll(x.air||x.bail>0?0:Math.min(1,Math.abs(x.sp)/rr),!!x.grind);let D=performance.now()/1e3;U.forEach((z,ue)=>{z.m.visible&&(z.m.position.y+=Math.sin(D*2+ue)*.004,z.m.material.rotation=Math.sin(D+ue)*.2)})}let ne={root:l,sk:I,P:x,park:c,get score(){return Te},get best(){return Ze},reset(E){E=E||x.mode,x.mode=E,Object.assign(x,{h:E==="free"?-Xt/2:0,vh:0,sp:0,vy:0,air:!1,flip:null,grab:null,grind:null,manual:null,bail:0,spin:0,fakie:!1,crouch:0,charge:0,jumpHeld:!1,vert:!1,pitch:0,roll:0}),E==="free"?(x.x=Rt(.2),x.z=Rt(-.4),x.y=0,x.h=0):(x.x=qt.x-6,x.z=qt.z+1.5,x.y=qt.y),Xe=!1,U.forEach(D=>D.m.visible=E==="free"&&!D.got),R.forEach(D=>D.visible=!0),Me.list=[],Me.base=0,Me.mult=0,Me.open=!1,n&&n.grind&&n.grind(!1),ee(0)},update:ot,cameraTarget(E){return l.updateMatrixWorld(!0),I.getWorldPosition(E)},camHeading(){return x.air&&x.vert?x.launchH+Xt:x.grind||x.air?x.vh:x.h},get speed(){return x.sp},get inAir(){return x.air},get grinding(){return!!x.grind},letters:()=>U.filter(E=>E.got).map(E=>E.ch),light:null},j=new Mn(16767392,.03,.9,2);return j.position.set(Rt(2.15)*of-.56,.652+.16,.1+.38),ne.light=j,i.add(j),ne.reset("park"),ne}var b1=[["Camera","effects.html?cam=1","\u25C9"],["Studio","studio-app.html","\u270E"],["Effects","effects.html","\u25A6"],["Lab","lab.html","\u0192"],["3D","studio.html","\u25C7"],["Character","character.html","\u263A"],["Nodes","nodes.html","\u2318"],["Core","core.html","\u25B6"],["After Hours","after-hours.html","\u263E"],["Physics","physics.html","\u269B"],["Hub","hub.html","\u2302"]],g0="n0ise-room-crt";function x0({$:i,getRect:e,onExit:t,sfx:n}){let s=i("crt"),r=i("tube"),o=i("vp"),a=i("site"),l=i("launcher"),c=i("apptitle"),h=!0,u=!1,d=!1,p=null;try{h=localStorage.getItem(g0)!=="0"}catch{}let m=1024,S=768;l.innerHTML=`<div class="lh"><b>n0ise</b><span>signal \xB7 static \xB7 art</span></div><div class="lg">${b1.map(([b,L,R])=>`<button type="button" class="ic" data-u="${L}" data-n="${b}"><i>${R}</i><span>${b}</span></button>`).join("")}</div><div class="lf"><span id="clk"></span><span>click an icon \xB7 esc returns to the room</span></div>`;for(let b of["pointerover","focusin","touchstart"])l.addEventListener(b,L=>{let R=L.target.closest&&L.target.closest(".ic");R&&window.n0Prefetch&&window.n0Prefetch(R.dataset.u)},{passive:!0});let g=l.querySelector("#clk"),f=()=>{let b=new Date;g.textContent=b.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})};f(),setInterval(f,15e3);function v(){if(!d)return;let b=innerWidth,L=innerHeight,R;if(!h||u?R={x:0,y:46,w:b,h:L-46}:R=e(),r.style.cssText=`left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px`,!h||u)o.style.cssText=`width:${R.w}px;height:${R.h}px;transform:none`;else{let U=Math.min(1,Math.max(.62,R.w/m)),I=Math.round(R.w/U),k=Math.round(R.h/U);o.style.cssText=`width:${I}px;height:${k}px;transform:scale(${R.w/I},${R.h/k});`}}function M(b,L=!0){if(h=b,s.classList.toggle("flat",!b),L)try{localStorage.setItem(g0,b?"1":"0")}catch{}i("btnCrt").setAttribute("aria-pressed",b),i("btnCrt").textContent="CRT "+(b?"on":"off"),v()}function _(b){u=b,s.classList.toggle("full",b),i("btnFull").setAttribute("aria-pressed",b),v()}function T(b,L){p={u:b,n:L},c.textContent=L,a.src=b,s.classList.add("app"),n&&n.click(),a.onload=()=>s.classList.add("loaded")}function A(){p=null,c.textContent="desktop",s.classList.remove("app","loaded"),a.src="about:blank"}l.addEventListener("click",b=>{let L=b.target.closest(".ic");L&&T(L.dataset.u,L.dataset.n)}),i("btnHome").onclick=A,i("btnCrt").onclick=()=>M(!h),i("btnFull").onclick=()=>_(!u),i("btnRoom").onclick=()=>t(),i("btnTab").onclick=()=>{p&&y(p.u)};let y=b=>window.open(b,"_blank","noopener");return M(h,!1),{get open(){return d},get crtOn(){return h},setCRT:M,layout:v,show(){d=!0,s.style.display="block",A(),v(),requestAnimationFrame(()=>s.classList.add("vis")),r.classList.remove("off"),r.classList.add("on"),setTimeout(()=>r.classList.remove("on"),900)},hide(b){if(!d)return b&&b();d=!1,r.classList.add("off"),setTimeout(()=>{s.classList.remove("vis"),s.style.display="none",r.classList.remove("off"),a.src="about:blank",b&&b()},h?420:120)},home:A}}var Uh=null;try{Uh=localStorage.getItem("n0ise-entry")}catch{}if(self!==top)location.replace("hub.html");else if(Uh==="apps"&&!/[?&](room|skip)/.test(location.search))location.replace("hub.html");else{let R=function(P,Q,Fe,it){if(!f||M)return;let ft=f.currentTime,Pt=f.createOscillator(),bt=f.createGain();Pt.type=Fe,Pt.frequency.value=P,bt.gain.setValueAtTime(it,ft),bt.gain.exponentialRampToValueAtTime(.001,ft+Q),Pt.connect(bt).connect(v),Pt.start(ft),Pt.stop(ft+Q+.02)},U=function(){if(!f)try{f=new(window.AudioContext||window.webkitAudioContext),v=f.createGain(),v.gain.value=M?0:.6,v.connect(f.destination);let P=f.sampleRate*2,Q=f.createBuffer(1,P,f.sampleRate),Fe=Q.getChannelData(0),it=0;for(let bt=0;bt<P;bt++){let Dt=Math.random()*2-1;it=(it+.02*Dt)/1.02,Fe[bt]=it*3}let ft=(bt,Dt="lowpass",hn=1)=>{let Nn=f.createBufferSource();Nn.buffer=Q,Nn.loop=!0;let pn=f.createBiquadFilter();pn.type=Dt,pn.frequency.value=bt,pn.Q.value=hn;let Zi=f.createGain();return Zi.gain.value=0,Nn.connect(pn).connect(Zi).connect(v),Nn.start(),[Zi,pn]};[T,A]=ft(600,"bandpass",.8),[y]=ft(3500,"highpass"),[b]=ft(5e3,"highpass");let Pt=f.createOscillator();Pt.frequency.value=60,_=f.createGain(),_.gain.value=0,Pt.connect(_).connect(v),Pt.start(),X.init(f,v)}catch{f=null}},I=function(){if(!f)return;let P=f.currentTime,Q=f.createOscillator(),Fe=f.createGain();Q.type="sawtooth",Q.frequency.setValueAtTime(90,P),Q.frequency.exponentialRampToValueAtTime(35,P+.7),Fe.gain.setValueAtTime(.25,P),Fe.gain.exponentialRampToValueAtTime(.001,P+.8),Q.connect(Fe).connect(v),Q.start(P),Q.stop(P+.85),_.gain.setTargetAtTime(.018,P+.4,.3)},k=function(P){R(P,.6,"square",.05)},O=function(P,Q,Fe){if(!f||M)return;let it=f.currentTime,ft=Math.ceil(f.sampleRate*Q),Pt=f.createBuffer(1,ft,f.sampleRate),bt=Pt.getChannelData(0);for(let pn=0;pn<ft;pn++)bt[pn]=(Math.random()*2-1)*(1-pn/ft);let Dt=f.createBufferSource();Dt.buffer=Pt;let hn=f.createBiquadFilter();hn.type="bandpass",hn.frequency.value=P;let Nn=f.createGain();Nn.gain.value=Fe,Dt.connect(hn).connect(Nn).connect(v),Dt.start(it)},Z=function(P,Q,Fe){let it=te[P];if(!it)return;let ft=new Image;ft.onload=()=>{let Pt=it.canvas.getContext("2d"),bt=it.canvas.width,Dt=it.canvas.height,hn=Math.max(bt/ft.width,Dt/ft.height);if(Pt.drawImage(ft,(bt-ft.width*hn)/2,(Dt-ft.height*hn)/2,ft.width*hn,ft.height*hn),it.tex.needsUpdate=!0,Fe)try{localStorage.setItem("n0ise-room-poster-"+P,it.canvas.toDataURL("image/jpeg",.85))}catch{}},ft.src=Q},ye=function(){te.forEach(P=>{Qd(P.i,P.canvas.getContext("2d"),P.canvas.width,P.canvas.height),P.tex.needsUpdate=!0;try{localStorage.removeItem("n0ise-room-poster-"+P.i)}catch{}})},Le=function(){let P=a.fov*Math.PI/180,Q=2*Math.atan(Math.tan(P/2)*a.aspect),Fe=Math.max(.235/Math.tan(Q/2),.215/Math.tan(P/2))/.9;return{pos:de.clone().add(new F(0,0,Fe)),look:de.clone()}},Ge=function(){a.position.copy(Ue),a.lookAt(at),a.updateMatrixWorld(!0);let P=1e9,Q=1e9,Fe=-1e9,it=-1e9;for(let ft of[-1,1])for(let Pt of[-1,1]){Ae.set(de.x+ft*m.SW/2,de.y+Pt*m.SH/2,de.z).project(a);let bt=(Ae.x+1)/2*innerWidth,Dt=(1-Ae.y)/2*innerHeight;P=Math.min(P,bt),Fe=Math.max(Fe,bt),Q=Math.min(Q,Dt),it=Math.max(it,Dt)}return{x:P,y:Q,w:Fe-P,h:it-Q}},Ke=function(P,Q,Fe){x={fp:Ue.clone(),fl:at.clone(),ff:a.fov,to:P,t:0,dur:Q,done:Fe}},je=function(P){$=P,document.body.dataset.s=P,["btnWall","btnPark","btnRoom2"].forEach(()=>{}),i("dock").querySelectorAll("button[data-v]").forEach(Q=>Q.setAttribute("aria-pressed",Q.dataset.v===P))},W=function(P,Q=1.3){$==="site"||$==="booting"||$==="zoom"||$==="leaving"||$==="skate"||$==="inspect"||(st(),Be.active=!1,P==="window"&&se(!0),Ke(Y[P](),Q),je(P),ut(),P==="wall"&&(fe.nudge("paint"),Be.active=!0,i("sprayPanel").classList.add("on")),P==="tv"&&i("tvPanel").classList.add("on"))},ot=function(){if($!=="room"&&$!=="seat")return;Xe=$==="seat";let P=()=>{je("zoom"),Ke(Y.site(),1.5,B)};if(Pe)L.click(),P();else{Pe=!0,wt=0,je("booting"),I(),m.ledMat.color.set(5111674).multiplyScalar(2);let Q=Y.site();Ke({pos:Q.pos.clone().add(new F(.02,.1,.8)),look:Q.look,fov:50},1.6),setTimeout(P,2e3)}},B=function(){je("site"),Ce.show(),x=null},w=function(){$==="site"&&(je("leaving"),L.click(),Ce.hide(()=>{let P=Xe?"seat":"room";Ke(Y[P](),1.5,()=>{je(P),ut()})}))},q=function(P="park"){if($!=="skate"){if(P==="park"&&$!=="park"){(St[$]||$==="wall")&&(W("park",1),pt(()=>q()));return}P==="free"&&!St[$]&&$!=="park"&&$!=="wall"||(we.clear(),document.activeElement&&document.activeElement.blur&&document.activeElement.blur(),_e.reset(P),N=P,fe.follow(_e.sk),fe.nudge("skate"),i("letters").textContent=P==="free"?_e.letters().join(" "):"",st(),Be.active=!1,je("skate"),a.near=.008,a.updateProjectionMatrix(),i("touch").classList.toggle("on",e||matchMedia("(pointer:coarse)").matches),i("skx").style.display="block",i("hint").innerHTML=e?"":"<b>W</b> push \xB7 <b>A/D</b> steer \xB7 hold <b>Space</b>, release to ollie \xB7 <b>J</b>+arrow flip \xB7 hold <b>K</b>+arrow grab \xB7 hold <b>Shift</b> manual \xB7 <b>Q/E</b> spin \xB7 land on rails to grind \xB7 <b>R</b> reset \xB7 controller works too",G.init=!0,re.innerHTML=(P==="free"?"free skate \xB7 find N 0 I S E":"drop in")+"<small>score 0</small>",re.style.opacity=1,ve=3,Ze=60)}},V=function(){$==="skate"&&(we.clear(),Object.keys(E).forEach(P=>E[P]=!1),fe.follow(null),i("touch").classList.remove("on"),i("skx").style.display="none",a.near=.02,a.updateProjectionMatrix(),je(N==="free"?"room":"park"),Ke(N==="free"?Y.room():Y.park(),1,()=>{}),i("combo").innerHTML="",i("bal").style.opacity=0,i("letters").textContent="",ut(),L.roll&&L.roll(0,0),L.grind(!1),re.style.opacity=0)},ne=function(P){_e.cameraTarget(ee);let Q=_e.camHeading(),Fe=pn=>{for(;pn>Math.PI;)pn-=2*Math.PI;for(;pn<-Math.PI;)pn+=2*Math.PI;return pn};G.h=G.init?Q:G.h+Fe(Q-G.h)*Math.min(1,P*(_e.inAir?1.6:3.2));let it=Math.min(1,_e.speed/13),ft=Math.cos(G.h),Pt=Math.sin(G.h),bt=.24+it*.07,Dt=.1+(_e.inAir?.02:0),hn=new F(ee.x-ft*bt,ee.y+Dt,ee.z-Pt*bt),Nn=new F(ee.x+ft*(.05+it*.05),ee.y+.03,ee.z+Pt*(.05+it*.05));G.init?(Ue.copy(hn),at.copy(Nn),G.init=!1):(Ue.lerp(hn,1-Math.exp(-P*7)),at.lerp(Nn,1-Math.exp(-P*12))),Ue.y=Math.max(Ue.y,.02),Ue.x=Math.max(-2.9,Math.min(2.9,Ue.x)),Ue.z=Math.max(-2.42,Math.min(1.9,Ue.z)),Ze=58+it*12},j=function(P){let Q=Un=>we.has(Un),Fe=Q("KeyA")||Q("ArrowLeft"),it=Q("KeyD")||Q("ArrowRight"),ft=Q("KeyW")||Q("ArrowUp"),Pt=Q("KeyS")||Q("ArrowDown"),bt=(it?1:0)-(Fe?1:0),Dt=(ft?1:0)-(Pt?1:0),hn=Q("Space"),Nn=Q("KeyK"),pn=Q("ShiftLeft")||Q("ShiftRight")||Q("KeyL"),Zi=(Q("KeyE")?1:0)-(Q("KeyQ")?1:0),Hh=Se;Se=!1;let kh=ft?"up":Pt?"down":Fe?"left":it?"right":"none";E.on&&(bt=E.x,Dt=E.y<-.3?1:E.y>.35?-1:0,kh=E.y<-.5?"up":E.y>.5?"down":E.x<-.5?"left":E.x>.5?"right":"none"),hn=hn||E.jump,Nn=Nn||E.grab,pn=pn||E.manual,E.flip&&(Hh=!0,E.flip=!1),E.push&&(Dt=1);let ks=navigator.getGamepads?[...navigator.getGamepads()].find(Un=>Un&&Un.connected):null;if(ks){let Un=Gs=>!!ks.buttons[Gs]?.pressed,ul=Gs=>ks.buttons[Gs]?.value||0,Lr=ks.axes[0]||0,Oo=ks.axes[1]||0;Math.abs(Lr)>.12&&(bt=Math.sign(Lr)*(Math.abs(Lr)-.12)/.88),Un(14)&&(bt=-1),Un(15)&&(bt=1);let _f=Math.hypot(Lr,Oo)>.5?Math.abs(Oo)>Math.abs(Lr)?Oo<0?"up":"down":Lr<0?"left":"right":Un(12)?"up":Un(13)?"down":Un(14)?"left":Un(15)?"right":"none";_f!=="none"&&(kh=_f),(ul(7)>.1||Un(12)||Oo<-.6)&&(Dt=Math.max(ul(7),Un(12)||Oo<-.6?1:0)),(ul(6)>.3||Un(13)&&!Un(1))&&(Dt=-Math.max(ul(6),.6)),hn=hn||Un(0),Nn=Nn||Un(1),pn=pn||Un(3),Un(2)&&!De[2]&&(Hh=!0),Zi+=(Un(5)?1:0)-(Un(4)?1:0),Un(8)&&!De[8]&&_e.reset(),Un(9)&&!De[9]&&V(),De=ks.buttons.map(Gs=>Gs.pressed),_e.rumble=(Gs,A0)=>{try{ks.vibrationActuator&&ks.vibrationActuator.playEffect("dual-rumble",{duration:A0*1e3,strongMagnitude:Gs,weakMagnitude:Gs*.6})}catch{}}}Object.assign(le,{steer:bt,push:Dt,jump:hn,flip:Hh,grab:Nn,manual:pn,dir:kh,spin:Zi,balance:bt})},ie=function(){let P=m.interactive,Q=P.length;if(!qe||!Q)return P;gt.length<Q*6&&(gt=new Float32Array(Q*12));for(let bt=0;bt<Q;bt++){Zt.setFromObject(P[bt]);let Dt=bt*6;Zt.isEmpty()?(gt[Dt]=gt[Dt+1]=gt[Dt+2]=1e9,gt[Dt+3]=gt[Dt+4]=gt[Dt+5]=1000000001):(gt[Dt]=Zt.min.x-.002,gt[Dt+1]=Zt.min.y-.002,gt[Dt+2]=Zt.min.z-.002,gt[Dt+3]=Zt.max.x+.002,gt[Dt+4]=Zt.max.y+.002,gt[Dt+5]=Zt.max.z+.002)}let Fe=D.ray,it=qe.pick(Fe.origin.x,Fe.origin.y,Fe.origin.z,Fe.direction.x,Fe.direction.y,Fe.direction.z,gt.subarray(0,Q*6)),ft=rl(qe.hits_ptr(),it,Uint32Array),Pt=[];for(let bt=0;bt<it;bt++)Pt.push(P[ft[bt]]);return Pt},Ie=function(P){z.set(P.clientX/innerWidth*2-1,-(P.clientY/innerHeight)*2+1),D.setFromCamera(z,a);let Q=D.intersectObjects(ie(),!0)[0];return Q?Q.object.userData:null},jt=function(P){P&&(Et.textContent=P,Et.classList.add("on"),clearTimeout(Lt),Lt=setTimeout(()=>Et.classList.remove("on"),2600))},xe=function(P){H=o0[P],J=0,Ne(),i("reader").classList.add("on"),fe.react("select")},Ne=function(){let P=H;i("rdTitle").textContent=P.title,i("rdBody").innerHTML=P.pages[J],i("rdNum").textContent=`${J+1} / ${P.pages.length}`,i("rdPrev").disabled=J===0,i("rdNext").textContent=J===P.pages.length-1?"Close":"Next",J===P.pages.length-1&&P.secret&&yt.secret(P.secret)},xi=function(P){let Q=yt.pickUp(P);if(!Q)return;fe&&fe.nudge("pick"),ze(),bn=$,je("inspect"),ue.style.display="none",st(),i("insName").textContent=Q.name,i("insDesc").textContent=Q.desc||"";let Fe=i("insUse");Fe.hidden=!Q.use,Q.use&&(Fe.textContent=Q.use.label),i("inspect").classList.add("on"),i("inspect")._info=Q,ut()},C=function(P){if($!=="inspect"){P&&P();return}Vt=P||null,yt.putDown(),i("inspect").classList.remove("on")},se=function(P){K=P,L.drawer()},et=function(P){U(),X.play(P)},Ct=function(){ct=6,jt("you are the noise."),L.secret()},Wt=function(){return document.querySelector(".panel.on")},st=function(){document.querySelectorAll(".panel.on").forEach(P=>P.classList.remove("on"))},Ft=function(P){let Q=i(P),Fe=!Q.classList.contains("on");st(),Q.classList.toggle("on",Fe)},Yt=function(P){S.setHour(P),r.toneMappingExposure=S.exposure,ht.textContent=jn(P)+(Qt==null?" (your time)":" (preview)"),rn.value=P,o.environmentIntensity=.45+.85*S.day,yt.nightLights(S.nightk||0),yt.setDust(S.day),X.update({day:S.day}),m.glow.intensity=Pe?m.glow.intensity:0,Ti=!0},$i=function(){Ti=!1;let P=[ae.group.visible];m.mon.visible=!0;let Q=l.fromScene(o,.03,.05,1200,{position:new F(0,1.35,-.8)});Hs&&Hs.dispose(),Hs=Q,o.environment=Q.texture},E0=function(){Ir++,Ir%90===1&&(Fh=[],r.shadowMap.autoUpdate=!1,o.traverse(Q=>{Q.isLight&&Q.castShadow&&(Q.shadow.autoUpdate=!1,Fh.push(Q))}));let P=$==="skate"?1:t==="high"?2:4;Fh.forEach((Q,Fe)=>{Q.intensity>.01&&Q.visible&&(Ir+Fe)%P===0&&(Q.shadow.needsUpdate=!0)}),r.shadowMap.needsUpdate=!0},ff=function(){if(vn(),U(),En(M),vi.checked)try{localStorage.setItem("n0ise-entry","room")}catch{}else try{localStorage.removeItem("n0ise-entry")}catch{}zn.classList.add("out"),setTimeout(()=>zn.remove(),1100),Ke(Y.room(),2.6,()=>{}),je("room"),ut()},T0=function(P,Q,Fe,it){if(it<.4){P.fillStyle="#000",P.fillRect(0,0,Q,Fe);let ft=it/.4,Pt=Math.max(2,Fe*Math.pow(ft,3));P.fillStyle="#e8f4ff",P.fillRect(Q*(.5-.5*Math.min(1,ft*2.5)),Fe/2-Pt/2,Q*Math.min(1,ft*2.5),Pt)}else{P.fillStyle="#000",P.fillRect(0,0,Q,Fe),P.fillStyle="#b8c4ff",P.font="18px monospace";let ft=["n0ise BIOS v2.0.03  (c) 2003","","Memory test: 262144K OK","Mounting /static .......... ok","Loading n0ise.exe"],Pt=Math.floor((it-.4)/.3);ft.slice(0,Pt).forEach((bt,Dt)=>P.fillText(bt,24,40+Dt*26)),it>2.2&&(P.fillStyle="#c6ff00",P.fillText("[ desktop ]",24,200))}P.fillStyle="rgba(0,0,0,.22)";for(let ft=0;ft<Fe;ft+=3)P.fillRect(0,ft,Q,1);m.scrTex.needsUpdate=!0},zh=function(){let P=Math.min(gf.getDelta(),.05),Q=gf.elapsedTime;if(x){x.t+=P/x.dur;let it=He(Math.min(1,x.t));if(Ue.lerpVectors(x.fp,x.to.pos,it),at.lerpVectors(x.fl,x.to.look,it),a.fov=x.ff+((x.to.fov||50)-x.ff)*it,a.updateProjectionMatrix(),x.t>=1){let ft=x.done;x=null,ft&&ft()}}else if(St[$]||$==="intro"){let it=Y[$==="intro"?"room":$](),ft=$==="intro"?.6:$==="seat"?14:3,Pt=$==="room"||$==="intro"?1:.35;hl.copy(it.pos).add(new F(Me*.1+Math.sin(Q*.4)*.01,-Te*.05+Math.sin(Q*.7)*.006,0));let bt=1-Math.exp(-P*ft);Ue.lerp(hl,bt),hl.copy(it.look).add(new F(Me*1.9*Pt,-Te*.7*Pt,0)),at.lerp(hl,bt),Math.abs(a.fov-it.fov)>.05&&(a.fov+=(it.fov-a.fov)*bt,a.updateProjectionMatrix())}else $==="skate"&&(j(P),_e.update(P,le),ne(P),Math.abs(a.fov-Ze)>.05&&(a.fov+=(Ze-a.fov)*Math.min(1,P*4),a.updateProjectionMatrix()));if(a.position.copy(Ue),a.lookAt(at),m.blobs.forEach(it=>{let ft=it.userData;it.position.set(Math.sin(Q*.6+ft.ph)*.012,.12+(Math.sin(Q*ft.sp+ft.ph)*.5+.5)*.13,Math.cos(Q*.5+ft.ph)*.01),it.scale.y=1+Math.sin(Q*1.3+ft.ph)*.25}),m.lavaL.intensity=.8+Math.sin(Q*1.7)*.15,Pe&&(wt+=P,Q-xf>1/20&&(T0(m.scrC.getContext("2d"),640,480,wt),xf=Q),m.glow.intensity=(wt<.4?wt*.2:$==="site"?.03:.12)+Math.sin(Q*90)*.004),Fi+=P,Fi>1&&Qt==null&&(Fi=0,Yt(No())),S.tick(Q,P),Be.tick(P),yt.tick(P,Q),fe.tick(P,Q,{night:(S.nightk||0)>.5,state:$}),p.uniforms.t.value=Q%10,me+=((K?1:0)-me)*Math.min(1,P*3),m.blinds.scale.y=1-me*.88,m.blinds.children.forEach((it,ft)=>{it.rotation.x=.25+me*.6}),X.update({blinds:.3+.7*me,power:Pe&&$!=="site"}),ct>0){ct-=P;let it=Math.sin(Q*14)>0;m.spot.intensity=it?14:0,m.lavaL.color.setHSL(Q*.5%1,1,.5),ct<=0&&(m.spot.intensity=pe?9:0)}kn+=P,Ti&&kn>1.2&&$!=="site"&&(kn=0,$i());let Fe=X.level;if(Fe&&m.blobs&&(ke.intensity=.12+Fe*.3),ve>0&&(ve-=P,ve<.5&&(re.style.opacity=Math.max(0,ve*2))),$==="site"&&Q-vf<1/24){requestAnimationFrame(zh);return}if(vf=Q,d.strength=$==="site"?.12:.38,d.threshold=.9+.6*S.day,E0(),Bh.frameId=++w0,Oi&&Oi.f?r.render(o,a):h.render(),Rn){Rn=!1;try{yt.setPhoto(r.domElement.toDataURL("image/jpeg",.85))}catch{}}ae.setVisible($!=="site"&&$!=="skate"&&$!=="booting"&&$!=="zoom"),ae.render(a),requestAnimationFrame(zh)},yf=function(){if(a.aspect=innerWidth/innerHeight,a.updateProjectionMatrix(),r.setSize(innerWidth,innerHeight),h.setSize(innerWidth,innerHeight),ae&&ae.resize(),$==="site"){let P=Le();Ue.copy(P.pos),at.copy(P.look)}Ce.layout()},i=P=>document.getElementById(P),e=matchMedia("(pointer:coarse)").matches||innerWidth<700,t=e?"low":"high";try{t=localStorage.getItem("n0ise-quality")||t}catch{}let n=new URLSearchParams(location.search),s=i("gl"),r;try{r=new dh({canvas:s,antialias:!e,powerPreference:"high-performance"})}catch(P){throw i("load").textContent="WebGL is not available here, so the room cannot render. Open the hub instead.",i("load").innerHTML+=' <a href="hub.html" style="color:#c6ff00">open hub</a>',P}r.setPixelRatio(Math.min(devicePixelRatio,t==="high"?2:1.25)),r.setSize(innerWidth,innerHeight),r.outputColorSpace=on,r.toneMapping=br,r.shadowMap.enabled=!0,r.shadowMap.type=Mr;let o=new Ts;o.background=new $e(328970);let a=new Wn(50,innerWidth/innerHeight,.02,1500),l=new Eo(r);o.environment=l.fromScene(new Ch,.04).texture,o.environmentIntensity=.3;let c=new Re;r.getDrawingBufferSize(c);let h=new gh(r,new In(c.x,c.y,{type:Bn,samples:e?0:4}));h.addPass(new xh(o,a));let u=new sl(o,a,c.x,c.y);u.updateGtaoMaterial({radius:.35,distanceExponent:1.5,thickness:1,scale:1.2,samples:12}),u.blendIntensity=.85,h.addPass(u),u.enabled=t==="high";let d=new Ao(new Re(innerWidth/2,innerHeight/2),.35,.5,.9);h.addPass(d),h.addPass(new vh);let p=new wo({uniforms:{tDiffuse:{value:null},t:{value:0},vig:{value:.32},grain:{value:.035}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`uniform sampler2D tDiffuse;uniform float t,vig,grain;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
 void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*.006;vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
 c*=1.-vig*smoothstep(.1,.7,r*1.6);c+=(h(vUv*vec2(1920.,1080.))-.5)*grain;gl_FragColor=vec4(c,1.);}`});h.addPass(p);let m=Zm(o,{mobile:e}),S=a0(o,{center:new F(Ht.x,Ht.y,Ht.z),mobile:e});o.traverse(P=>{P.isMesh&&P.material&&P.material.isShaderMaterial&&(P.castShadow=!1)});let g=S.sunL;g.shadow.mapSize.set(t==="high"?2048:1024,t==="high"?2048:1024),g.shadow.radius=3,m.spot.shadow.radius=5;let f=null,v=null,M=!1,_=null,T=null,A=null,y=null,b=null,L={click(){R(2400,.03,"sine",.08)},pop(){R(180,.07,"square",.12)},land(){R(90,.12,"triangle",.18)},bail(){R(70,.25,"sawtooth",.14)},bump(){R(120,.05,"square",.08)},rattle(){if(!(!f||M))for(let P=0;P<5;P++)setTimeout(()=>R(3200+Math.random()*900,.025,"square",.03),P*70)},pick(){R(520,.05,"triangle",.06)},drop(){R(160,.09,"triangle",.1)},drawer(){O(300,.35,.12)},switch(){R(1800,.015,"square",.12),setTimeout(()=>R(900,.02,"square",.08),25)},secret(){[0,1,2].forEach(P=>setTimeout(()=>R([660,880,1320][P],.18,"sine",.07),P*110))},sip(){O(900,.25,.06)},roll(P,Q){T&&(T.gain.value=P*.06*(Q?0:1),A.frequency.value=300+P*1400)},grind(P){y&&y.gain.setTargetAtTime(P?.1:0,f.currentTime,.03)},spray(P){b&&b.gain.setTargetAtTime(P?.1:0,f.currentTime,.02)}},X=Qm(),te=m.posters;te.forEach((P,Q)=>{let Fe=null;try{Fe=localStorage.getItem("n0ise-room-poster-"+Q)}catch{}Fe&&Z(Q,Fe)});let re=i("score"),ve=0,fe=null,_e=m0(o,{table:m.table,mobile:e,sfx:L,onTrick:(P,Q)=>{re.innerHTML=`${P}${Q?`<b>${Q}</b>`:""}<small>score ${_e.score.toLocaleString()}</small>`,re.style.opacity=1,ve=Q?2.6:1.6,Q&&fe&&fe.react(Q?"colour":"warning"),!Q&&fe&&fe.react("undo")},onCombo:P=>{i("combo").innerHTML=P.text?`${P.text}<b>${P.base.toLocaleString()} \xD7 ${P.mult}</b>`:"";let Q=i("bal");Q.style.opacity=P.bal==null?0:1,P.bal!=null&&(Q.firstElementChild.style.left=50+Math.max(-1,Math.min(1,P.bal))*46+"%")},onLetter:(P,Q,Fe)=>{jt(`${P} \xB7 ${Q}/${Fe} letters`),i("letters").textContent=_e.letters().join(" ")},onSecret:P=>yt.secret(P)});m.table.traverse(P=>{P.userData.action="park"}),m.interactive.push(m.table),_e.park.traverse(P=>{P.userData.action="park"}),m.interactive.push(_e.park),_e.light.position.set(2.15-.56,.652+.16,.1+.38);let Be=u0({paintCv:m.paintCv,paintTex:m.paintTex,paint:m.paint,camera:a,dom:s,panel:i("sprayPanel"),sfx:L,scene:o}),de=m.screenWorld,Ae=new F,Ce=x0({$:i,getRect:Ge,onExit:()=>w(),sfx:L});i("crt").classList.toggle("mob",e);let Ue=new F(.5,1.75,1.85),at=new F(0,1,-2.3),We=()=>a.aspect,rt=()=>We()<1.3?1+(1.3-We())*1.1:1,he={y:-.1,p:-.2,drag:null},Y={room(){let P=rt();return{pos:new F(.1,1.42,.25+(P-1)*1.4),look:new F(0,1.05,-2.3),fov:50+(P-1)*14}},wall(){let P=rt(),Q=Math.min(3.6,2.3*P+.2);return{pos:new F(-3+Q,1.5,-.25),look:new F(-3,1.5,-.25),fov:50}},park(){return We()<.9?{pos:new F(.35,1.15,.1),look:new F(2.15,.66,.1),fov:70}:{pos:new F(2.15-1.2,1.35,Math.min(1.75,.1+1.15*rt())),look:new F(2.15,.66,.1),fov:50}},site(){return{...Le(),fov:50}},window(){return{pos:new F(Ht.x+.12,1.72,-2.08),look:new F(Ht.x-.4,-.6,-9),fov:We()<1?75:58}},seat(){let P=new F(.14,1.22,-1.02),Q=Math.cos(he.p);return{pos:P,look:P.clone().add(new F(Math.sin(he.y)*Q,Math.sin(he.p),-Math.cos(he.y)*Q)),fov:We()<1?72:60}},tv(){let P=ae.viewPose();return We()<1&&(P.pos.z+=.45,P.fov=62),P}},$="intro",x=null,Me=0,Te=0,Ze=50,He=P=>P<.5?4*P*P*P:1-Math.pow(-2*P+2,3)/2,pt=P=>{if(x){let Q=x.done;x.done=()=>{Q&&Q(),P()}}else P()},St={room:1,window:1,tv:1,seat:1},tt={room:"click the <b>monitor</b> \xB7 pick things up \xB7 open things \xB7 find what's hidden",wall:"drag on the bricks to <b>spray</b> \xB7 hold still and it runs",park:"press <b>Skate</b> or click the park to drop in",seat:"drag to look around \xB7 click the <b>monitor</b> to use it \xB7 click anything to pick it up",window:"the street, three floors down \xB7 click the <b>glass</b> to go back",tv:"paste a link \xB7 the TV plays it",inspect:"drag to turn it \xB7 scroll to bring it closer",skate:""},ut=()=>{i("hint").innerHTML=tt[$]||""},Pe=!1,wt=0,Xe=!1,le={steer:0,push:0,jump:!1,flip:!1,grab:!1,manual:!1,dir:"none",spin:0,balance:0},we=new Set,Se=!1,De=[],G={pos:new F,look:new F,h:0,init:!0},ee=new F,N="park";addEventListener("keydown",P=>{if(!(P.target.matches&&P.target.matches("input,textarea"))){if(P.code==="Escape"){$==="site"?w():$==="skate"?V():$==="inspect"?C():Wt()?st():($==="wall"||$==="park"||$==="window"||$==="tv"||$==="seat")&&W("room");return}if(($==="room"||$==="seat")&&P.code==="Enter"&&ot(),$==="seat"){let Q={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08],KeyA:[.12,0],KeyD:[-.12,0],KeyW:[0,.08],KeyS:[0,-.08]}[P.code];Q&&(he.y=Math.max(-2.5,Math.min(2.5,he.y+Q[0])),he.p=Math.max(-1,Math.min(.75,he.p+Q[1])),P.preventDefault())}if($==="skate"){if(P.repeat){["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(P.code)&&P.preventDefault();return}we.add(P.code),(P.code==="KeyJ"||P.code==="KeyF")&&(Se=!0),P.code==="KeyR"&&_e.reset(),["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(P.code)&&P.preventDefault()}}}),addEventListener("gamepadconnected",()=>jt("Controller connected. A ollie \xB7 X flip \xB7 B grab \xB7 Y manual \xB7 LB/RB spin \xB7 RT push")),addEventListener("keyup",P=>we.delete(P.code)),addEventListener("blur",()=>we.clear());let E={on:!1,x:0,y:0,manual:!1,jump:!1,grab:!1,flip:!1,push:!1};{let P=i("stick"),Q=P.firstElementChild,Fe=Pt=>{let bt=P.getBoundingClientRect(),Dt=bt.left+bt.width/2,hn=bt.top+bt.height/2,Nn=(Pt.clientX-Dt)/(bt.width/2),pn=(Pt.clientY-hn)/(bt.height/2),Zi=Math.hypot(Nn,pn);Zi>1&&(Nn/=Zi,pn/=Zi),E.x=Math.abs(Nn)<.12?0:Nn,E.y=pn,Q.style.transform=`translate(${Nn*40}px,${pn*40}px)`};P.addEventListener("pointerdown",Pt=>{E.on=!0,P.setPointerCapture(Pt.pointerId),Fe(Pt)}),P.addEventListener("pointermove",Pt=>{E.on&&Fe(Pt)});let it=()=>{E.on=!1,E.x=E.y=0,Q.style.transform=""};P.addEventListener("pointerup",it),P.addEventListener("pointercancel",it);let ft=(Pt,bt)=>{let Dt=i(Pt);Dt.addEventListener("pointerdown",hn=>{E[bt]=!0,Dt.setPointerCapture(hn.pointerId)}),["pointerup","pointercancel"].forEach(hn=>Dt.addEventListener(hn,()=>E[bt]=!1))};ft("aOllie","jump"),ft("aShove","grab"),ft("aMan","manual"),ft("aPush","push"),i("aFlip").addEventListener("pointerdown",()=>E.flip=!0)}let D=new _r,z=new Re,ue=i("tip"),ce=i("file"),oe=null,be=null,Ee=0,pe=!0,qe=null,nt=0,gt=new Float32Array(6*256),Zt=new Yn,Ve={chair:()=>$==="seat"?"stand up":"sit at the desk",monitor:()=>Pe?"enter n0ise":"power on",lamp:()=>pe?"lamp off":"lamp on",poster:()=>"swap poster art",wall:()=>"spray the wall",park:()=>"skate park",item:P=>"pick up \xB7 "+(yt.info(P.item)||{}).name,drawer:()=>"open drawer",keyboard:()=>"lift keyboard",switch:()=>yt.ceilOn?"ceiling light off":"ceiling light on",uv:()=>"blacklight",blinds:()=>K?"lower blinds":"raise blinds",window:()=>$==="window"?"back to the room":"look outside",ghost:()=>"N0BODY",ball:()=>"throw",fairy:()=>"fairy lights",clamp:()=>"park lamp",tv:()=>"TV",radio:()=>"boombox",lava:()=>"lava lamp"},Qe=()=>$==="room"||$==="park"||$==="wall"||$==="window"||$==="tv";s.addEventListener("pointermove",P=>{if($==="seat"){if(Me=Te=0,he.drag){let Fe=3.2/innerWidth*(a.fov/60);if(he.y=Math.max(-2.5,Math.min(2.5,he.y-(P.clientX-he.drag[0])*Fe)),he.p=Math.max(-1,Math.min(.75,he.p+(P.clientY-he.drag[1])*Fe)),he.drag=[P.clientX,P.clientY],Math.hypot(P.clientX-be[0],P.clientY-be[1])>8){ue.style.display="none";return}}}else St[$]&&(Me=P.clientX/innerWidth*2-1,Te=P.clientY/innerHeight*2-1);if($==="inspect"&&mt){yt.rotateBy(P.clientX-mt[0],P.clientY-mt[1]),mt=[P.clientX,P.clientY];return}if(!Qe()){ue.style.display="none";return}if(P.pointerType==="touch"||Be.active){ue.style.display="none",s.style.cursor=Be.active?"crosshair":"";return}oe=Ie(P),oe&&oe.action&&(St[$]||oe.action==="park"||oe.action==="wall")&&Ve[oe.action]?(ue.style.display="block",ue.style.left=P.clientX+"px",ue.style.top=P.clientY+"px",ue.textContent=Ve[oe.action](oe),s.style.cursor="pointer"):(ue.style.display="none",s.style.cursor="")});let mt=null;s.addEventListener("pointerdown",P=>{be=[P.clientX,P.clientY],$==="seat"&&(he.drag=[P.clientX,P.clientY],s.setPointerCapture(P.pointerId)),$==="inspect"&&(mt=[P.clientX,P.clientY],s.setPointerCapture(P.pointerId))}),s.addEventListener("wheel",P=>{$==="inspect"&&(yt.zoom(P.deltaY*6e-4),P.preventDefault())},{passive:!1}),s.addEventListener("pointerup",P=>{if(mt=null,he.drag=null,!be||Math.hypot(P.clientX-be[0],P.clientY-be[1])>8||Be.active||$==="inspect")return;let Q=Ie(P);if(!Q)return;if($==="window"){(Q.action==="window"||Q.action==="blinds")&&W("room");return}if(!St[$]){Q.action==="park"&&($==="park"?q():W("park"));return}let Fe=Q.action;Fe==="monitor"?$==="room"||$==="seat"?ot():W("room"):Fe==="chair"?$==="seat"?W("room"):(he.y=-.1,he.p=-.2,W("seat",1.1)):Fe==="lamp"?(pe=!pe,L.switch(),m.spot.intensity=pe?9:0,m.warm.intensity=pe?.6:0,m.bulbMat.color.set(pe?16769704:3354664),pe&&m.bulbMat.color.multiplyScalar(3),yt.checkUV()):Fe==="poster"?(Ee=Q.idx,ce.value="",ce.click()):Fe==="park"?W("park"):Fe==="wall"?W("wall"):Fe==="item"?xi(Q.item):Fe==="drawer"?jt(yt.toggleDrawer()?"Something's in here.":""):Fe==="keyboard"?yt.toggleKeyboard():Fe==="switch"?yt.toggleCeil():Fe==="uv"?yt.toggleUV():Fe==="blinds"?se(!K):Fe==="window"?W("window"):Fe==="tv"?W("tv"):Fe==="radio"?Ft("radioPanel"):Fe==="lava"?yt.lavaClick():Fe==="ghost"?fe.poke():Fe==="ball"?yt.throwBall():Fe==="fairy"?yt.toggleFairy():Fe==="clamp"&&yt.toggleClamp()}),ce.addEventListener("change",()=>{let P=ce.files[0];if(!P)return;let Q=new FileReader;Q.onload=()=>Z(Ee,Q.result,!0),Q.readAsDataURL(P)});let Et=i("toast"),Lt=0,yt=jm({scene:o,camera:a,dom:s,W:m,sfx:L,toast:jt,onUse(P,Q){P==="spray"?(Be.sel(Q),jt("Colour loaded. Go paint."),C(()=>W("wall"))):P==="skate"?C(()=>q()):P==="tape"?(C(),et({id:"tape",name:"noise floor mix",sub:"the tape from the drawer",gen:"tape"})):P==="record"?(C(),et({id:"rec"+Q.v,name:Q.name,sub:"vinyl",gen:"lofi",v:Q.v}),Q.v===5&&yt.secret("bside"),fe&&fe.say(Q.v===5?"\u2026you played it.":"Good one.")):P==="radio"?C(()=>Ft("radioPanel")):P==="read"?(C(),xe(Q)):P==="snap"&&C(()=>setTimeout(()=>{Rn=!0,L.click();let Fe=document.createElement("div");Fe.style.cssText="position:fixed;inset:0;background:#fff;z-index:40;pointer-events:none;transition:opacity .6s",document.body.appendChild(Fe),requestAnimationFrame(()=>requestAnimationFrame(()=>{Fe.style.opacity=0,setTimeout(()=>Fe.remove(),700)})),jt("Snapped. It's in the frame on the desk.")},450))}}),Rn=!1;fe=r0({scene:o,camera:a,interactive:m.interactive,toast:jt,onCaught:()=>yt.secret("ghost")});let H=null,J=0;i("rdPrev").onclick=()=>{J>0&&(J--,Ne(),L.click())},i("rdNext").onclick=()=>{J<H.pages.length-1?(J++,Ne(),L.click()):i("reader").classList.remove("on")},i("rdX").onclick=()=>i("reader").classList.remove("on");let ze=()=>{i("secrets").textContent=`secrets ${yt.found()}/${yt.total}`};ze();let xt=yt.secret;yt.secret=P=>{xt(P),ze()};let Vt=null,bn="room";yt.onDrop=()=>{je(bn),ut();let P=Vt;Vt=null,P&&P()},i("insUse").onclick=()=>{let P=i("inspect")._info;P&&P.use&&P.use.fn()},i("insDrop").onclick=()=>C();{let P=new ge(new _t(.44,.24,.18),new Kt({visible:!1}));P.position.set(2.8,1.42,-.9),P.rotation.y=-.6,P.userData.action="radio",o.add(P),m.interactive.push(P)}m.blobs[0].parent.traverse(P=>P.userData.action="lava"),m.interactive.push(m.blobs[0].parent);let K=!1,me=0,ae=i0(o,{interactive:m.interactive});i("tvUrl").value=ae.last||"",i("tvPanel").addEventListener("submit",P=>{P.preventDefault();let Q=ae.play(i("tvUrl").value);i("tvErr").textContent=Q?"":"That link doesn't look like a video. Paste a YouTube, Vimeo or Twitch link, or a direct .mp4.",Q&&(L.click(),$!=="tv"&&W("tv"))}),i("tvOff").onclick=()=>{ae.off(),L.click()},i("tvBack").onclick=()=>W("room");let Oe=i("radioPanel");Oe.querySelector(".st").innerHTML=tf.map(P=>`<button type="button" data-id="${P.id}"><b>${P.name}</b><small>${P.sub}</small></button>`).join(""),X.onState=(P,Q)=>{Oe.querySelectorAll(".st button").forEach(Fe=>Fe.classList.toggle("on",!!P&&Fe.dataset.id===P.id)),i("rNow").textContent=P?`${Q==="error"?"can't reach ":Q==="buffering"?"tuning ":"on air \xB7 "}${P.name}`:"off",ke.intensity=P?.25:0},Oe.querySelector(".st").addEventListener("click",P=>{let Q=P.target.closest("button");if(!Q)return;let Fe=tf.find(it=>it.id===Q.dataset.id);if(X.current&&X.current.id===Fe.id){X.stop();return}et(Fe)}),i("rForm").addEventListener("submit",P=>{P.preventDefault();let Q=i("rUrl").value.trim();if(!/^https?:\/\//.test(Q)){i("rNow").textContent="Paste a full link that starts with https://";return}et({id:"url",name:Q.replace(/^https?:\/\//,"").slice(0,40),sub:"your link",url:Q})}),i("rOff").onclick=()=>X.stop(),i("rVol").oninput=P=>X.setVol(P.target.value/100);let ke=new Mn(8060864,0,1.2,2);ke.position.set(2.62,1.45,-.78),o.add(ke);let Ye="";addEventListener("keydown",P=>{P.target.matches&&P.target.matches("input,textarea")||(Ye=(Ye+P.key).slice(-5).toLowerCase(),(Ye==="n0ise"||Ye==="noise")&&(Ye="",Ct()))});let ct=0;i("dock").addEventListener("click",P=>{let Q=P.target.closest("button");if(!Q)return;L.click();let Fe=Q.dataset.v;if($==="inspect"&&C(),Fe){W($===Fe?"room":Fe);return}if(Q.id==="bRadio"){Ft("radioPanel");return}if(Q.id==="bRoom"&&W("room"),Q.id==="bSpray"&&($!=="wall"&&W("wall"),Be.active=!0,Ft("sprayPanel"),i("sprayPanel").classList.contains("on")||(Be.active=!1)),Q.id==="bFree"){if($==="skate")return;St[$]||W("room",.6),pt(()=>q("free"));return}Q.id==="bPlay"&&q(),Q.id==="bTime"&&Ft("time")}),i("sprayPanel").addEventListener("click",P=>{P.target.id==="spOk"&&(Be.active=!1,st())});let En=P=>{M=P,X.setMuted(P),v&&(v.gain.value=M?0:.6),i("mute").textContent=M?"sound off":"sound on"};i("mute").onclick=()=>En(!M),i("reset").onclick=ye,i("skx").onclick=V,i("parkGo").onclick=()=>{L.click(),q()},i("crtTop").onclick=()=>{Ce.setCRT(!Ce.crtOn),i("crtTop").textContent=Ce.crtOn?"CRT on":"CRT off"},i("crtTop").textContent=Ce.crtOn?"CRT on":"CRT off";let Qt=n.has("hour")?+n.get("hour"):null,rn=i("hourS"),Jn=i("hourLive"),ht=i("hourL"),jn=P=>String(Math.floor(P)).padStart(2,"0")+":"+String(Math.floor(P%1*60)).padStart(2,"0"),Ti=!0,kn=0,Hs=null;rn.oninput=()=>{Qt=+rn.value,Yt(Qt)},Jn.onclick=()=>{Qt=null,Yt(No())},Yt(Qt??No());let Fi=0,Jt=i("bar").firstElementChild,Vn=i("brandsub"),di=!1,vn=()=>{di||(di=!0,m.props.start((P,Q)=>{Ti=!0,Jt.style.width=Math.round(P/Q*100)+"%",Vn.textContent=P<Q?`dressing the room ${P}/${Q}`:m.props.failed?`room ready \xB7 ${m.props.failed} props offline, stand-ins used`:"room ready"}))},zn=i("splash");i("load").textContent="room ready",i("splash").classList.add("ready");let vi=i("sRemember");vi.checked=!!Uh;let Ir=0,Fh=[],df=P=>{t=P;try{localStorage.setItem("n0ise-quality",P)}catch{}u.enabled=P==="high",r.setPixelRatio(Math.min(devicePixelRatio,P==="high"?2:1)),yf(),document.querySelectorAll("#sQual button").forEach(Q=>Q.setAttribute("aria-pressed",Q.dataset.q===P))};df(t),i("sQual").addEventListener("click",P=>{let Q=P.target.closest("button");Q&&df(Q.dataset.q)}),i("sSound").onclick=()=>{En(!M),i("sSound").setAttribute("aria-pressed",!M),i("sSound").textContent=M?"Sound off":"Sound on"},window.__n0boot&&window.__n0boot.muted&&(En(!0),i("sSound").setAttribute("aria-pressed","false"),i("sSound").textContent="Sound off"),(()=>{let P=No();i("sTime").textContent=`${jn(P)} \xB7 ${P>=20||P<6?"night":P<8?"dawn":P<17?"day":"dusk"} outside`})(),i("sEnter").onclick=ff,i("sApps").onclick=()=>{try{vi.checked?localStorage.setItem("n0ise-entry","apps"):localStorage.removeItem("n0ise-entry")}catch{}location.href="hub.html"},(n.has("skip")||Uh==="room"&&n.has("room")||window.__n0boot&&window.__n0boot.enter)&&ff();{let P=navigator.connection||{};P.saveData||/^(slow-2g|2g|3g)$/.test(P.effectiveType||"")||(window.requestIdleCallback||setTimeout)(()=>setTimeout(vn,2500),{timeout:8e3})}let pf=performance.now(),mf=0,gf={getDelta(){let P=performance.now(),Q=(P-pf)/1e3;return pf=P,mf+=Math.min(Q,.05),Q},get elapsedTime(){return mf}},xf=0,vf=0,hl=new F;i("crt").addEventListener("transitionend",()=>{});let Oi=null,Oh=!1,w0=0,Bh={renderer:r,pr:1.5,frameId:0};zh(),addEventListener("resize",yf),window.N0ISE_ROOM={ex:yt,tv:ae,room:X,inspect:xi,putDown:C,setBlinds:se,setPoster:(P,Q)=>Z(P,Q,!0),resetPosters:ye,setHour:P=>{Qt=P,Yt(P)},state:()=>$,scene:o,camera:a,skate:_e,spray:Be,screenUI:Ce,goView:W,enterMonitor:ot,enterSkate:q,props:m.props};{let Fe=function(){Oi&&(Oi.stop(),Oi=null),P&&P.setAttribute("aria-pressed","false")},P=i("sGpu");async function Q(){if(!(Oi||Oh)){Oh=!0;try{if(await Sd(!0),Ut.gpu!=="ready")throw new Error(Ut.gpuError||"WebGPU module not ready");let{RsRender:it}=await Promise.resolve().then(()=>(b0(),S0));Bh.pr=r.getPixelRatio(),Oi=await it.start(Bh,{gpuState:"ready",mod:Ut.gpuMod,gpuError:Ut.gpuError}),P&&P.setAttribute("aria-pressed","true")}catch(it){Ut.gpuError=String(it&&it.message||it),Oi=null,P&&P.setAttribute("aria-pressed","false");try{localStorage.removeItem("n0ise-gpu")}catch{}jt("Rust GPU renderer unavailable here, staying on WebGL")}Oh=!1}}P&&(P.onclick=()=>{let it=!Oi;try{it?localStorage.setItem("n0ise-gpu","1"):localStorage.removeItem("n0ise-gpu")}catch{}it?Q():Fe()}),(window.requestIdleCallback||setTimeout)(async()=>{await Sd(!1),Ut.state==="ready"&&(qe=Sh(1,1,[0,0,0],[1,1,1],0,1),yt.useRust()),_d(Md()?4e4:8e3).then(it=>{if(!it){Ut.gpu="unavailable";return}P&&(P.hidden=!1),Md()&&Q()})},{timeout:3e3}),window.N0ISE_ROOM.pickCheck=(it,ft)=>{let Pt={clientX:it,clientY:ft},bt=Ie(Pt),Dt=qe;qe=null;let hn=Ie(Pt);return qe=Dt,[bt&&bt.action||null,hn&&hn.action||null]},window.N0ISE_ROOM.rust=()=>({engine:Ut.state,engineMs:Math.round(Ut.ms),ambient:!!qe,gpu:Ut.gpu,gpuRender:!!(Oi&&Oi.f),gpuError:Ut.gpuError,error:Ut.error})}}
