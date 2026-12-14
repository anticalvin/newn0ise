var P0=Object.defineProperty;var Yh=(i,e)=>()=>(i&&(e=i(i=0)),e);var I0=(i,e)=>{for(var t in e)P0(i,t,{get:e[t],enumerable:!0})};function L0(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function D0(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function ro(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function Kp(){let i=ro("canvas");return i.style.display="block",i}function aa(...i){let e="THREE."+i.shift();oo?oo("log",e,...i):console.log(e,...i)}function Zp(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function yt(...i){i=Zp(i);let e="THREE."+i.shift();if(oo)oo("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function Rt(...i){i=Zp(i);let e="THREE."+i.shift();if(oo)oo("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function fr(...i){let e=i.join(" ");e in bf||(bf[e]=!0,yt(...i))}function $p(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}function Ki(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(si[i&255]+si[i>>8&255]+si[i>>16&255]+si[i>>24&255]+"-"+si[e&255]+si[e>>8&255]+"-"+si[e>>16&15|64]+si[e>>24&255]+"-"+si[t&63|128]+si[t>>8&255]+"-"+si[t>>16&255]+si[t>>24&255]+si[n&255]+si[n>>8&255]+si[n>>16&255]+si[n>>24&255]).toLowerCase()}function Vt(i,e,t){return Math.max(e,Math.min(t,i))}function nd(i,e){return(i%e+e)%e}function N0(i,e,t,n,s){return n+(i-e)*(s-n)/(t-e)}function U0(i,e,t){return i!==e?(t-i)/(e-i):0}function ia(i,e,t){return(1-t)*i+t*e}function F0(i,e,t,n){return ia(i,e,1-Math.exp(-t*n))}function O0(i,e=1){return e-Math.abs(nd(i,e*2)-e)}function B0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*(3-2*i))}function k0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*i*(i*(i*6-15)+10))}function z0(i,e){return i+Math.floor(Math.random()*(e-i+1))}function H0(i,e){return i+Math.random()*(e-i)}function G0(i){return i*(.5-Math.random())}function V0(i){i!==void 0&&(Ef=i);let e=Ef+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function W0(i){return i*na}function X0(i){return i*gr}function q0(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function Y0(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function id(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function K0(i,e,t,n,s){let r=Math.cos,o=Math.sin,a=r(t/2),l=o(t/2),c=r((e+n)/2),h=o((e+n)/2),u=r((e-n)/2),d=o((e-n)/2),f=r((n-e)/2),g=o((n-e)/2);switch(s){case"XYX":i.set(a*h,l*u,l*d,a*c);break;case"YZY":i.set(l*d,a*h,l*u,a*c);break;case"ZXZ":i.set(l*u,l*d,a*h,a*c);break;case"XZX":i.set(a*h,l*g,l*f,a*c);break;case"YXY":i.set(l*f,a*h,l*g,a*c);break;case"ZYZ":i.set(l*g,l*f,a*h,a*c);break;default:yt("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function dh(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function sd(i,e){if(e.constructor===Float32Array)return i;let t=dh(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function rd(i,e){if(e.constructor===Float32Array)return i;let t=dh(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}function Z0(){let i={enabled:!0,workingColorSpace:ui,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===rn&&(s.r=Es(s.r),s.g=Es(s.g),s.b=Es(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===rn&&(s.r=to(s.r),s.g=to(s.g),s.b=to(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===ks?oa:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[ui]:{primaries:e,whitePoint:n,transfer:oa,toXYZ:wf,fromXYZ:Af,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:an},outputColorSpaceConfig:{drawingBufferColorSpace:an}},[an]:{primaries:e,whitePoint:n,transfer:rn,toXYZ:wf,fromXYZ:Af,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:an}}}),i}function Es(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function to(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}function $h(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?tc.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(yt("Texture: Unable to serialize Texture."),{})}function Qh(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}function au(i,e,t,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){hr.fromArray(i,r);let a=s.x*Math.abs(hr.x)+s.y*Math.abs(hr.y)+s.z*Math.abs(hr.z),l=e.dot(hr),c=t.dot(hr),h=n.dot(hr);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}function Ff(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=Ki()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}function Tl(i,e,t,n,s,r){$r.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?(Ko.x=r*$r.x-s*$r.y,Ko.y=s*$r.x+r*$r.y):Ko.copy($r),i.copy(e),i.x+=Ko.x,i.y+=Ko.y,i.applyMatrix4(Qp)}function ug(i,e,t,n,s,r,o,a){let l;if(e.side===Dn?l=n.intersectTriangle(o,r,s,!0,a):l=n.intersectTriangle(s,r,o,e.side===as,a),l===null)return null;Dl.copy(a),Dl.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(Dl);return c<t.near||c>t.far?null:{distance:c,point:Dl.clone(),object:i}}function Nl(i,e,t,n,s,r,o,a,l,c){i.getVertexPosition(a,Cl),i.getVertexPosition(l,Pl),i.getVertexPosition(c,Il);let h=ug(i,e,t,n,Cl,Pl,Il,Hf);if(h){let u=new O;bs.getBarycoord(Hf,Cl,Pl,Il,u),s&&(h.uv=bs.getInterpolatedAttribute(s,a,l,c,u,new Ae)),r&&(h.uv1=bs.getInterpolatedAttribute(r,a,l,c,u,new Ae)),o&&(h.normal=bs.getInterpolatedAttribute(o,a,l,c,u,new O),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let d={a,b:l,c,normal:new O,materialIndex:0};bs.getNormal(Cl,Pl,Il,d.normal),h.face=d,h.barycoord=u}return h}function kl(i,e,t,n,s,r,o){let a=i.geometry.attributes.position;if(rc.fromBufferAttribute(a,s),oc.fromBufferAttribute(a,r),t.distanceSqToSegment(rc,oc,gu,Jf)>n)return;gu.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(gu);if(!(c<e.near||c>e.far))return{distance:c,point:Jf.clone().applyMatrix4(i.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:i}}function tp(i,e,t,n,s,r,o){let a=Au.distanceSqToPoint(i);if(a<t){let l=new O;Au.closestPointToPoint(i,l),l.applyMatrix4(n);let c=s.ray.origin.distanceTo(l);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:o})}}function od(){let i=0,e=0,t=0,n=0;function s(r,o,a,l){i=r,e=a,t=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){s(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,u){let d=(o-r)/c-(a-r)/(c+h)+(a-o)/h,f=(a-o)/h-(l-o)/(h+u)+(l-a)/u;d*=h,f*=h,s(o,a,d,f)},calc:function(r){let o=r*r,a=o*r;return i+e*r+t*o+n*a}}}function sp(i,e,t,n,s){let r=(n-e)*.5,o=(s-t)*.5,a=i*i,l=i*a;return(2*t-2*n+r+o)*l+(-3*t+3*n-2*r-o)*a+r*i+t}function gg(i,e){let t=1-i;return t*t*e}function xg(i,e){return 2*(1-i)*i*e}function vg(i,e){return i*i*e}function sa(i,e,t,n){return gg(i,e)+xg(i,t)+vg(i,n)}function yg(i,e){let t=1-i;return t*t*t*e}function _g(i,e){let t=1-i;return 3*t*t*i*e}function Mg(i,e){return 3*(1-i)*i*i*e}function Sg(i,e){return i*i*i*e}function ra(i,e,t,n,s){return yg(i,e)+_g(i,t)+Mg(i,n)+Sg(i,s)}function bg(i,e,t=2){let n=e&&e.length,s=n?e[0]*t:i.length,r=em(i,0,s,t,!0),o=[];if(!r||r.next===r.prev)return o;let a,l,c;if(n&&(r=Rg(i,e,r,t)),i.length>80*t){a=i[0],l=i[1];let h=a,u=l;for(let d=t;d<s;d+=t){let f=i[d],g=i[d+1];f<a&&(a=f),g<l&&(l=g),f>h&&(h=f),g>u&&(u=g)}c=Math.max(h-a,u-l),c=c!==0?32767/c:0}return wa(r,o,t,a,l,c,0),o}function em(i,e,t,n,s){let r;if(s===kg(i,e,t,n)>0)for(let o=e;o<t;o+=n)r=rp(o/n|0,i[o],i[o+1],r);else for(let o=t-n;o>=e;o-=n)r=rp(o/n|0,i[o],i[o+1],r);return r&&po(r,r.next)&&(Ra(r),r=r.next),r}function yr(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(po(t,t.next)||On(t.prev,t,t.next)===0)){if(Ra(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function wa(i,e,t,n,s,r,o){if(!i)return;!o&&r&&Dg(i,n,s,r);let a=i;for(;i.prev!==i.next;){let l=i.prev,c=i.next;if(r?Tg(i,n,s,r):Eg(i)){e.push(l.i,i.i,c.i),Ra(i),i=c.next,a=c.next;continue}if(i=c,i===a){o?o===1?(i=wg(yr(i),e),wa(i,e,t,n,s,r,2)):o===2&&Ag(i,e,t,n,s,r):wa(yr(i),e,t,n,s,r,1);break}}}function Eg(i){let e=i.prev,t=i,n=i.next;if(On(e,t,n)>=0)return!1;let s=e.x,r=t.x,o=n.x,a=e.y,l=t.y,c=n.y,h=Math.min(s,r,o),u=Math.min(a,l,c),d=Math.max(s,r,o),f=Math.max(a,l,c),g=n.next;for(;g!==e;){if(g.x>=h&&g.x<=d&&g.y>=u&&g.y<=f&&ea(s,a,r,l,o,c,g.x,g.y)&&On(g.prev,g,g.next)>=0)return!1;g=g.next}return!0}function Tg(i,e,t,n){let s=i.prev,r=i,o=i.next;if(On(s,r,o)>=0)return!1;let a=s.x,l=r.x,c=o.x,h=s.y,u=r.y,d=o.y,f=Math.min(a,l,c),g=Math.min(h,u,d),b=Math.max(a,l,c),m=Math.max(h,u,d),p=Ru(f,g,e,t,n),v=Ru(b,m,e,t,n),_=i.prevZ,M=i.nextZ;for(;_&&_.z>=p&&M&&M.z<=v;){if(_.x>=f&&_.x<=b&&_.y>=g&&_.y<=m&&_!==s&&_!==o&&ea(a,h,l,u,c,d,_.x,_.y)&&On(_.prev,_,_.next)>=0||(_=_.prevZ,M.x>=f&&M.x<=b&&M.y>=g&&M.y<=m&&M!==s&&M!==o&&ea(a,h,l,u,c,d,M.x,M.y)&&On(M.prev,M,M.next)>=0))return!1;M=M.nextZ}for(;_&&_.z>=p;){if(_.x>=f&&_.x<=b&&_.y>=g&&_.y<=m&&_!==s&&_!==o&&ea(a,h,l,u,c,d,_.x,_.y)&&On(_.prev,_,_.next)>=0)return!1;_=_.prevZ}for(;M&&M.z<=v;){if(M.x>=f&&M.x<=b&&M.y>=g&&M.y<=m&&M!==s&&M!==o&&ea(a,h,l,u,c,d,M.x,M.y)&&On(M.prev,M,M.next)>=0)return!1;M=M.nextZ}return!0}function wg(i,e){let t=i;do{let n=t.prev,s=t.next.next;!po(n,s)&&nm(n,t,t.next,s)&&Aa(n,s)&&Aa(s,n)&&(e.push(n.i,t.i,s.i),Ra(t),Ra(t.next),t=i=s),t=t.next}while(t!==i);return yr(t)}function Ag(i,e,t,n,s,r){let o=i;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&Fg(o,a)){let l=im(o,a);o=yr(o,o.next),l=yr(l,l.next),wa(o,e,t,n,s,r,0),wa(l,e,t,n,s,r,0);return}a=a.next}o=o.next}while(o!==i)}function Rg(i,e,t,n){let s=[];for(let r=0,o=e.length;r<o;r++){let a=e[r]*n,l=r<o-1?e[r+1]*n:i.length,c=em(i,a,l,n,!1);c===c.next&&(c.steiner=!0),s.push(Ug(c))}s.sort(Cg);for(let r=0;r<s.length;r++)t=Pg(s[r],t);return t}function Cg(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(e.next.y-e.y)/(e.next.x-e.x);t=n-s}return t}function Pg(i,e){let t=Ig(i,e);if(!t)return e;let n=im(t,i);return yr(n,n.next),yr(t,t.next)}function Ig(i,e){let t=e,n=i.x,s=i.y,r=-1/0,o;if(po(i,t))return t;do{if(po(i,t.next))return t.next;if(s<=t.y&&s>=t.next.y&&t.next.y!==t.y){let u=t.x+(s-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(u<=n&&u>r&&(r=u,o=t.x<t.next.x?t:t.next,u===n))return o}t=t.next}while(t!==e);if(!o)return null;let a=o,l=o.x,c=o.y,h=1/0;t=o;do{if(n>=t.x&&t.x>=l&&n!==t.x&&tm(s<c?n:r,s,l,c,s<c?r:n,s,t.x,t.y)){let u=Math.abs(s-t.y)/(n-t.x);Aa(t,i)&&(u<h||u===h&&(t.x>o.x||t.x===o.x&&Lg(o,t)))&&(o=t,h=u)}t=t.next}while(t!==a);return o}function Lg(i,e){return On(i.prev,i,e.prev)<0&&On(e.next,i,i.next)<0}function Dg(i,e,t,n){let s=i;do s.z===0&&(s.z=Ru(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,Ng(s)}function Ng(i){let e,t=1;do{let n=i,s;i=null;let r=null;for(e=0;n;){e++;let o=n,a=0;for(let c=0;c<t&&(a++,o=o.nextZ,!!o);c++);let l=t;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||n.z<=o.z)?(s=n,n=n.nextZ,a--):(s=o,o=o.nextZ,l--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=o}r.nextZ=null,t*=2}while(e>1);return i}function Ru(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function Ug(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function tm(i,e,t,n,s,r,o,a){return(s-o)*(e-a)>=(i-o)*(r-a)&&(i-o)*(n-a)>=(t-o)*(e-a)&&(t-o)*(r-a)>=(s-o)*(n-a)}function ea(i,e,t,n,s,r,o,a){return!(i===o&&e===a)&&tm(i,e,t,n,s,r,o,a)}function Fg(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!Og(i,e)&&(Aa(i,e)&&Aa(e,i)&&Bg(i,e)&&(On(i.prev,i,e.prev)||On(i,e.prev,e))||po(i,e)&&On(i.prev,i,i.next)>0&&On(e.prev,e,e.next)>0)}function On(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function po(i,e){return i.x===e.x&&i.y===e.y}function nm(i,e,t,n){let s=Vl(On(i,e,t)),r=Vl(On(i,e,n)),o=Vl(On(t,n,i)),a=Vl(On(t,n,e));return!!(s!==r&&o!==a||s===0&&Gl(i,t,e)||r===0&&Gl(i,n,e)||o===0&&Gl(t,i,n)||a===0&&Gl(t,e,n))}function Gl(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function Vl(i){return i>0?1:i<0?-1:0}function Og(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&nm(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function Aa(i,e){return On(i.prev,i,i.next)<0?On(i,e,i.next)>=0&&On(i,i.prev,e)>=0:On(i,e,i.prev)<0||On(i,i.next,e)<0}function Bg(i,e){let t=i,n=!1,s=(i.x+e.x)/2,r=(i.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function im(i,e){let t=Cu(i.i,i.x,i.y),n=Cu(e.i,e.x,e.y),s=i.next,r=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function rp(i,e,t,n){let s=Cu(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function Ra(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function Cu(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function kg(i,e,t,n){let s=0;for(let r=e,o=t-n;r<t;r+=n)s+=(i[o]-i[r])*(i[r+1]+i[o+1]),o=r;return s}function op(i){let e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function ap(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}function Hg(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];t.shapes.push(r.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}function Gg(i,e){if(e.shapes=[],Array.isArray(i))for(let t=0,n=i.length;t<n;t++){let s=i[t];e.shapes.push(s.uuid)}else e.shapes.push(i.uuid);return e}function Cr(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(lp(s))s.isRenderTargetTexture?(yt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(lp(s[0])){let r=[];for(let o=0,a=s.length;o<a;o++)r[o]=s[o].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function ai(i){let e={};for(let t=0;t<i.length;t++){let n=Cr(i[t]);for(let s in n)e[s]=n[s]}return e}function lp(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function Vg(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function ad(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:kt.workingColorSpace}function $s(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function ta(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}function qg(i){function e(s,r){return i[s]-i[r]}let t=i.length,n=new Array(t);for(let s=0;s!==t;++s)n[s]=s;return n.sort(e),n}function cp(i,e,t){let n=i.length,s=new i.constructor(n);for(let r=0,o=0;o!==n;++r){let a=t[r]*e;for(let l=0;l!==e;++l)s[o++]=i[a+l]}return s}function Yg(i,e,t,n){let s=1,r=i[0];for(;r!==void 0&&r[n]===void 0;)r=i[s++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(e.push(r.time),t.push(...o)),r=i[s++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(e.push(r.time),o.toArray(t,t.length)),r=i[s++];while(r!==void 0);else do o=r[n],o!==void 0&&(e.push(r.time),t.push(o)),r=i[s++];while(r!==void 0)}function sm(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function Kg(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function Zg(i,e,t,n,s){let r=(i-e)/(s-e);for(let o=0;o<8;o++){let a=sm(r,e,t,n,s)-i;if(Math.abs(a)<1e-10)break;let l=Kg(r,e,t,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}function hp(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function up(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}function $g(i){switch(i.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return Ls;case"vector":case"vector2":case"vector3":case"vector4":return tr;case"color":return Ia;case"quaternion":return Ds;case"bool":case"boolean":return Is;case"string":return Ns}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+i)}function Jg(i){if(i.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");let e=$g(i.type);if(i.times===void 0){let n=[],s=[];Yg(i.keys,n,s,"value"),i.times=n,i.values=s}let t;return e.parse!==void 0?t=e.parse(i):t=new e(i.name,i.times,i.values,i.interpolation),ta(i.settings)&&(t.settings={inTangents:$s(i.settings.inTangents,Float32Array),outTangents:$s(i.settings.outTangents,Float32Array)}),t}function dp(i){try{let e=i.slice(i.indexOf(":")+1);return new URL(e).protocol==="blob:"}catch{return!1}}function jg(){this._document.hidden===!1&&this.reset()}function vp(i,e){return i.distance-e.distance}function Fu(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){let r=i.children;for(let o=0,a=r.length;o<a;o++)Fu(r[o],e,t,!0)}}function hd(i,e,t,n){let s=ax(n);switch(t){case Ku:return i*e;case Lc:return i*e/s.components*s.byteLength;case Dc:return i*e/s.components*s.byteLength;case ir:return i*e*2/s.components*s.byteLength;case Nc:return i*e*2/s.components*s.byteLength;case Zu:return i*e*3/s.components*s.byteLength;case vi:return i*e*4/s.components*s.byteLength;case Uc:return i*e*4/s.components*s.byteLength;case qa:case Ya:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Ka:case Za:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Oc:case kc:return Math.max(i,16)*Math.max(e,8)/4;case Fc:case Bc:return Math.max(i,8)*Math.max(e,8)/2;case zc:case Hc:case Vc:case Wc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Gc:case $a:case Xc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case qc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Yc:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Kc:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case Zc:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case $c:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case Jc:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case jc:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case Qc:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case eh:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case th:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case nh:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case ih:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case sh:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case rh:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case oh:case ah:case lh:return Math.ceil(i/4)*Math.ceil(e/4)*16;case ch:case hh:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Ja:case uh:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function ax(i){switch(i){case oi:case Wu:return{byteLength:1,components:1};case Eo:case Xu:case kn:return{byteLength:2,components:1};case Pc:case Ic:return{byteLength:2,components:4};case qi:case Cc:case bi:return{byteLength:4,components:1};case qu:case Yu:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}var bc,yp,Bu,_p,Er,Mp,_o,as,Dn,Tn,ti,Mo,Vn,ku,zu,Ec,Ii,Sp,bp,Ep,Tp,Tr,wp,Ap,Rp,Hu,Gu,Ba,Cp,ka,Pp,Ip,Lp,Dp,Np,Up,Kl,Zl,$l,no,Jl,jl,Ql,ec,Tc,Fp,Op,ls,za,Ha,Ga,wr,Va,Wa,Xa,Su,Bp,Vu,Ar,So,wc,Ac,Yn,Ai,io,Ln,Rc,Rr,Gn,bo,Li,oi,Wu,Xu,Eo,Cc,qi,bi,kn,Pc,Ic,Bs,qu,Yu,Ku,Zu,vi,Ts,Yi,Lc,Dc,ir,Nc,Uc,qa,Ya,Ka,Za,Fc,Oc,Bc,kc,zc,Hc,Gc,Vc,Wc,$a,Xc,qc,Yc,Kc,Zc,$c,Jc,jc,Qc,eh,th,nh,ih,sh,rh,oh,ah,lh,ch,hh,Ja,uh,pr,mr,ql,bu,Eu,Tu,wu,kp,$u,ja,To,zp,wo,Hp,ks,an,ui,oa,rn,Yl,Gp,Vp,Wp,Xp,Ju,qp,Yp,ju,Qu,ed,td,Ri,so,bf,oo,Jp,ts,si,Ef,na,gr,fh,Ae,Mn,O,Kh,Tf,Dt,Zh,wf,Af,kt,Or,tc,$0,ao,J0,Jh,Kn,ln,nc,Sn,la,ic,ht,Br,Bi,j0,Q0,Xs,gl,_i,Rf,Cf,mi,lo,eg,Pf,kr,xs,xl,Vo,tg,ng,If,Lf,Df,Nf,ig,zr,jh,cn,mt,sg,co,jp,qs,vl,nt,ri,ca,ws,ki,vs,eu,ys,Hr,Gr,Uf,tu,nu,iu,su,ru,ou,bs,Zn,_s,zi,yl,Vr,Wr,Xr,Ys,Ks,cr,Wo,_l,Ml,hr,Xn,Sl,rg,In,ha,ua,Ut,og,Xo,lu,gi,ag,wi,cu,qr,Mi,qo,ei,jt,xr,hi,Js,hu,lg,cg,Hi,hg,ni,Gi,Yr,Yo,Kr,Zr,$r,Ko,Qp,bl,Zo,El,Of,uu,Bf,ns,Ms,du,wl,Al,js,Wt,kf,ur,Rl,zf,Cl,Pl,Il,fu,Ll,Hf,Dl,xe,$o,Gf,Vf,dg,Wf,Ul,pu,Xf,mu,da,ho,is,qf,fg,fa,As,Jr,Yf,Fl,Kf,pg,Jo,jo,Ci,dr,mg,Ol,Qs,Zf,sc,uo,rc,oc,$f,Qo,Bl,gu,Jf,vr,jf,Qf,pa,ma,Pi,ep,Au,zl,Hl,Vi,ga,di,Wi,xa,va,_t,ya,ss,Bt,Rs,ac,Si,fo,lc,np,ip,xu,vu,yu,Cs,_a,cc,Ma,hc,Sa,ba,Ea,uc,dc,Ta,Xi,Pu,Qi,_r,zg,Mr,$t,mo,bn,Ps,er,ii,Wg,Xg,fn,go,vn,en,Ca,Pa,fc,pc,rs,mc,gc,xc,vc,xi,Is,Ia,Ls,yc,Ds,Ns,tr,La,es,_c,rm,os,Ss,Iu,xo,jr,Mc,Da,Sr,Na,_u,fp,pp,vo,Wl,Xl,ji,Ua,Zs,mp,gp,Hn,Lu,Us,Du,En,Fs,Nu,nr,Os,Mu,Fa,Qr,eo,yo,Sc,Oa,ld,Qg,cd,ex,tx,nx,ix,sx,rx,ox,Uu,xn,CM,xp,br,Ou,ud=Yh(()=>{bc="187",yp=0,Bu=1,_p=2,Er=1,Mp=2,_o=3,as=0,Dn=1,Tn=2,ti=0,Mo=1,Vn=2,ku=3,zu=4,Ec=5,Ii=100,Sp=101,bp=102,Ep=103,Tp=104,Tr=200,wp=201,Ap=202,Rp=203,Hu=204,Gu=205,Ba=206,Cp=207,ka=208,Pp=209,Ip=210,Lp=211,Dp=212,Np=213,Up=214,Kl=0,Zl=1,$l=2,no=3,Jl=4,jl=5,Ql=6,ec=7,Tc=0,Fp=1,Op=2,ls=0,za=1,Ha=2,Ga=3,wr=4,Va=5,Wa=6,Xa=7,Su="attached",Bp="detached",Vu=300,Ar=301,So=302,wc=303,Ac=304,Yn=1e3,Ai=1001,io=1002,Ln=1003,Rc=1004,Rr=1005,Gn=1006,bo=1007,Li=1008,oi=1009,Wu=1010,Xu=1011,Eo=1012,Cc=1013,qi=1014,bi=1015,kn=1016,Pc=1017,Ic=1018,Bs=1020,qu=35902,Yu=35899,Ku=1021,Zu=1022,vi=1023,Ts=1026,Yi=1027,Lc=1028,Dc=1029,ir=1030,Nc=1031,Uc=1033,qa=33776,Ya=33777,Ka=33778,Za=33779,Fc=35840,Oc=35841,Bc=35842,kc=35843,zc=36196,Hc=37492,Gc=37496,Vc=37488,Wc=37489,$a=37490,Xc=37491,qc=37808,Yc=37809,Kc=37810,Zc=37811,$c=37812,Jc=37813,jc=37814,Qc=37815,eh=37816,th=37817,nh=37818,ih=37819,sh=37820,rh=37821,oh=36492,ah=36494,lh=36495,ch=36283,hh=36284,Ja=36285,uh=36286,pr=2300,mr=2301,ql=2302,bu=2303,Eu=2400,Tu=2401,wu=2402,kp=2500,$u=0,ja=1,To=2,zp=3200,wo=0,Hp=1,ks="",an="srgb",ui="srgb-linear",oa="linear",rn="srgb",Yl=7680,Gp=519,Vp=512,Wp=513,Xp=514,Ju=515,qp=516,Yp=517,ju=518,Qu=519,ed=35044,td="300 es",Ri=2e3,so=2001;bf={},oo=null;Jp={[Kl]:Kl,[$l]:Ql,[Jl]:Jl,[no]:jl,[Zl]:Zl,[Ql]:$l,[ec]:ec,[jl]:no},ts=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}},si=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Ef=1234567,na=Math.PI/180,gr=180/Math.PI;fh={DEG2RAD:na,RAD2DEG:gr,generateUUID:Ki,clamp:Vt,euclideanModulo:nd,mapLinear:N0,inverseLerp:U0,lerp:ia,damp:F0,pingpong:O0,smoothstep:B0,smootherstep:k0,randInt:z0,randFloat:H0,randFloatSpread:G0,seededRandom:V0,degToRad:W0,radToDeg:X0,isPowerOfTwo:q0,ceilPowerOfTwo:Y0,floorPowerOfTwo:id,setQuaternionFromProperEuler:K0,normalize:rd,denormalize:sd},Ae=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Vt(this.x,e.x,t.x),this.y=Vt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Vt(this.x,e,t),this.y=Vt(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Vt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*s+e.x,this.y=r*s+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Mn=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,o,a){let l=n[s+0],c=n[s+1],h=n[s+2],u=n[s+3],d=r[o+0],f=r[o+1],g=r[o+2],b=r[o+3];if(u!==b||l!==d||c!==f||h!==g){let m=l*d+c*f+h*g+u*b;m<0&&(d=-d,f=-f,g=-g,b=-b,m=-m);let p=1-a;if(m<.9995){let v=Math.acos(m),_=Math.sin(v);p=Math.sin(p*v)/_,a=Math.sin(a*v)/_,l=l*p+d*a,c=c*p+f*a,h=h*p+g*a,u=u*p+b*a}else{l=l*p+d*a,c=c*p+f*a,h=h*p+g*a,u=u*p+b*a;let v=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=v,c*=v,h*=v,u*=v}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,s,r,o){let a=n[s],l=n[s+1],c=n[s+2],h=n[s+3],u=r[o],d=r[o+1],f=r[o+2],g=r[o+3];return e[t]=a*g+h*u+l*f-c*d,e[t+1]=l*g+h*d+c*u-a*f,e[t+2]=c*g+h*f+a*d-l*u,e[t+3]=h*g-a*u-l*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(s/2),u=a(r/2),d=l(n/2),f=l(s/2),g=l(r/2);switch(o){case"XYZ":this._x=d*h*u+c*f*g,this._y=c*f*u-d*h*g,this._z=c*h*g+d*f*u,this._w=c*h*u-d*f*g;break;case"YXZ":this._x=d*h*u+c*f*g,this._y=c*f*u-d*h*g,this._z=c*h*g-d*f*u,this._w=c*h*u+d*f*g;break;case"ZXY":this._x=d*h*u-c*f*g,this._y=c*f*u+d*h*g,this._z=c*h*g+d*f*u,this._w=c*h*u-d*f*g;break;case"ZYX":this._x=d*h*u-c*f*g,this._y=c*f*u+d*h*g,this._z=c*h*g-d*f*u,this._w=c*h*u+d*f*g;break;case"YZX":this._x=d*h*u+c*f*g,this._y=c*f*u+d*h*g,this._z=c*h*g-d*f*u,this._w=c*h*u-d*f*g;break;case"XZY":this._x=d*h*u-c*f*g,this._y=c*f*u-d*h*g,this._z=c*h*g+d*f*u,this._w=c*h*u+d*f*g;break;default:yt("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],h=t[6],u=t[10],d=n+a+u;if(d>0){let f=.5/Math.sqrt(d+1);this._w=.25/f,this._x=(h-l)*f,this._y=(r-c)*f,this._z=(o-s)*f}else if(n>a&&n>u){let f=2*Math.sqrt(1+n-a-u);this._w=(h-l)/f,this._x=.25*f,this._y=(s+o)/f,this._z=(r+c)/f}else if(a>u){let f=2*Math.sqrt(1+a-n-u);this._w=(r-c)/f,this._x=(s+o)/f,this._y=.25*f,this._z=(l+h)/f}else{let f=2*Math.sqrt(1+u-n-a);this._w=(o-s)/f,this._x=(r+c)/f,this._y=(l+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Vt(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+o*a+s*c-r*l,this._y=s*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-s*a,this._w=o*h-n*a-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=this.dot(e);a<0&&(n=-n,s=-s,r=-r,o=-o,a=-a);let l=1-t;if(a<.9995){let c=Math.acos(a),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},O=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Tf.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Tf.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*s-a*n),h=2*(a*t-r*s),u=2*(r*n-o*t);return this.x=t+l*c+o*u-a*h,this.y=n+l*h+a*c-r*u,this.z=s+l*u+r*h-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Vt(this.x,e.x,t.x),this.y=Vt(this.y,e.y,t.y),this.z=Vt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Vt(this.x,e,t),this.y=Vt(this.y,e,t),this.z=Vt(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=s*l-r*a,this.y=r*o-n*l,this.z=n*a-s*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Kh.copy(this).projectOnVector(e),this.sub(Kh)}reflect(e){return this.sub(Kh.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(Vt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Kh=new O,Tf=new Mn,Dt=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c)}set(e,t,n,s,r,o,a,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=a,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],u=n[7],d=n[2],f=n[5],g=n[8],b=s[0],m=s[3],p=s[6],v=s[1],_=s[4],M=s[7],A=s[2],C=s[5],y=s[8];return r[0]=o*b+a*v+l*A,r[3]=o*m+a*_+l*C,r[6]=o*p+a*M+l*y,r[1]=c*b+h*v+u*A,r[4]=c*m+h*_+u*C,r[7]=c*p+h*M+u*y,r[2]=d*b+f*v+g*A,r[5]=d*m+f*_+g*C,r[8]=d*p+f*M+g*y,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8];return t*o*h-t*a*c-n*r*h+n*a*l+s*r*c-s*o*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=h*o-a*c,d=a*l-h*r,f=c*r-o*l,g=t*u+n*d+s*f;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let b=1/g;return e[0]=u*b,e[1]=(s*c-h*n)*b,e[2]=(a*n-s*o)*b,e[3]=d*b,e[4]=(h*t-s*l)*b,e[5]=(s*r-a*t)*b,e[6]=f*b,e[7]=(n*l-c*t)*b,e[8]=(o*t-n*r)*b,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-s*c,s*l,-s*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return fr("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Zh.makeScale(e,t)),this}rotate(e){return fr("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Zh.makeRotation(-e)),this}translate(e,t){return fr("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Zh.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Zh=new Dt,wf=new Dt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Af=new Dt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);kt=Z0();tc=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Or===void 0&&(Or=ro("canvas")),Or.width=e.width,Or.height=e.height;let s=Or.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Or}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=ro("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=Es(r[o]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(Es(t[n]/255)*255):t[n]=Es(t[n]);return{data:t,width:e.width,height:e.height}}else return yt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},$0=0,ao=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:$0++}),this.uuid=Ki(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push($h(s[o].image)):r.push($h(s[o]))}else r=$h(s);n.url=r}return t||(e.images[this.uuid]=n),n}};J0=0,Jh=new O,Kn=class i extends ts{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=Ai,s=Ai,r=Gn,o=Li,a=vi,l=oi,c=i.DEFAULT_ANISOTROPY,h=ks){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:J0++}),this.uuid=Ki(),this.name="",this.source=new ao(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Ae(0,0),this.repeat=new Ae(1,1),this.center=new Ae(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Dt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Jh).x}get height(){return this.source.getSize(Jh).y}get depth(){return this.source.getSize(Jh).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){yt(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){yt(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Vu)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Yn:e.x=e.x-Math.floor(e.x);break;case Ai:e.x=e.x<0?0:1;break;case io:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Yn:e.y=e.y-Math.floor(e.y);break;case Ai:e.y=e.y<0?0:1;break;case io:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Kn.DEFAULT_IMAGE=null;Kn.DEFAULT_MAPPING=Vu;Kn.DEFAULT_ANISOTROPY=1;ln=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,c=l[0],h=l[4],u=l[8],d=l[1],f=l[5],g=l[9],b=l[2],m=l[6],p=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-b)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+b)<.1&&Math.abs(g+m)<.1&&Math.abs(c+f+p-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let _=(c+1)/2,M=(f+1)/2,A=(p+1)/2,C=(h+d)/4,y=(u+b)/4,w=(g+m)/4;return _>M&&_>A?_<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(_),s=C/n,r=y/n):M>A?M<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(M),n=C/s,r=w/s):A<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(A),n=y/r,s=w/r),this.set(n,s,r,t),this}let v=Math.sqrt((m-g)*(m-g)+(u-b)*(u-b)+(d-h)*(d-h));return Math.abs(v)<.001&&(v=1),this.x=(m-g)/v,this.y=(u-b)/v,this.z=(d-h)/v,this.w=Math.acos((c+f+p-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Vt(this.x,e.x,t.x),this.y=Vt(this.y,e.y,t.y),this.z=Vt(this.z,e.z,t.z),this.w=Vt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Vt(this.x,e,t),this.y=Vt(this.y,e,t),this.z=Vt(this.z,e,t),this.w=Vt(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},nc=class extends ts{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Gn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new ln(0,0,e,t),this.scissorTest=!1,this.viewport=new ln(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new Kn({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Gn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new ao(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},Sn=class extends nc{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},la=class extends Kn{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Ln,this.minFilter=Ln,this.wrapR=Ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},ic=class extends Kn{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Ln,this.minFilter=Ln,this.wrapR=Ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},ht=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,o,a,l,c,h,u,d,f,g,b,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c,h,u,d,f,g,b,m)}set(e,t,n,s,r,o,a,l,c,h,u,d,f,g,b,m){let p=this.elements;return p[0]=e,p[4]=t,p[8]=n,p[12]=s,p[1]=r,p[5]=o,p[9]=a,p[13]=l,p[2]=c,p[6]=h,p[10]=u,p[14]=d,p[3]=f,p[7]=g,p[11]=b,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/Br.setFromMatrixColumn(e,0).length(),r=1/Br.setFromMatrixColumn(e,1).length(),o=1/Br.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(e.order==="XYZ"){let d=o*h,f=o*u,g=a*h,b=a*u;t[0]=l*h,t[4]=-l*u,t[8]=c,t[1]=f+g*c,t[5]=d-b*c,t[9]=-a*l,t[2]=b-d*c,t[6]=g+f*c,t[10]=o*l}else if(e.order==="YXZ"){let d=l*h,f=l*u,g=c*h,b=c*u;t[0]=d+b*a,t[4]=g*a-f,t[8]=o*c,t[1]=o*u,t[5]=o*h,t[9]=-a,t[2]=f*a-g,t[6]=b+d*a,t[10]=o*l}else if(e.order==="ZXY"){let d=l*h,f=l*u,g=c*h,b=c*u;t[0]=d-b*a,t[4]=-o*u,t[8]=g+f*a,t[1]=f+g*a,t[5]=o*h,t[9]=b-d*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){let d=o*h,f=o*u,g=a*h,b=a*u;t[0]=l*h,t[4]=g*c-f,t[8]=d*c+b,t[1]=l*u,t[5]=b*c+d,t[9]=f*c-g,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){let d=o*l,f=o*c,g=a*l,b=a*c;t[0]=l*h,t[4]=b-d*u,t[8]=g*u+f,t[1]=u,t[5]=o*h,t[9]=-a*h,t[2]=-c*h,t[6]=f*u+g,t[10]=d-b*u}else if(e.order==="XZY"){let d=o*l,f=o*c,g=a*l,b=a*c;t[0]=l*h,t[4]=-u,t[8]=c*h,t[1]=d*u+b,t[5]=o*h,t[9]=f*u-g,t[2]=g*u-f,t[6]=a*h,t[10]=b*u+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(j0,e,Q0)}lookAt(e,t,n){let s=this.elements;return _i.subVectors(e,t),_i.lengthSq()===0&&(_i.z=1),_i.normalize(),Xs.crossVectors(n,_i),Xs.lengthSq()===0&&(Math.abs(n.z)===1?_i.x+=1e-4:_i.z+=1e-4,_i.normalize(),Xs.crossVectors(n,_i)),Xs.normalize(),gl.crossVectors(_i,Xs),s[0]=Xs.x,s[4]=gl.x,s[8]=_i.x,s[1]=Xs.y,s[5]=gl.y,s[9]=_i.y,s[2]=Xs.z,s[6]=gl.z,s[10]=_i.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],u=n[5],d=n[9],f=n[13],g=n[2],b=n[6],m=n[10],p=n[14],v=n[3],_=n[7],M=n[11],A=n[15],C=s[0],y=s[4],w=s[8],F=s[12],S=s[1],I=s[5],R=s[9],k=s[13],N=s[2],V=s[6],J=s[10],Z=s[14],ve=s[3],j=s[7],fe=s[11],de=s[15];return r[0]=o*C+a*S+l*N+c*ve,r[4]=o*y+a*I+l*V+c*j,r[8]=o*w+a*R+l*J+c*fe,r[12]=o*F+a*k+l*Z+c*de,r[1]=h*C+u*S+d*N+f*ve,r[5]=h*y+u*I+d*V+f*j,r[9]=h*w+u*R+d*J+f*fe,r[13]=h*F+u*k+d*Z+f*de,r[2]=g*C+b*S+m*N+p*ve,r[6]=g*y+b*I+m*V+p*j,r[10]=g*w+b*R+m*J+p*fe,r[14]=g*F+b*k+m*Z+p*de,r[3]=v*C+_*S+M*N+A*ve,r[7]=v*y+_*I+M*V+A*j,r[11]=v*w+_*R+M*J+A*fe,r[15]=v*F+_*k+M*Z+A*de,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],h=e[2],u=e[6],d=e[10],f=e[14],g=e[3],b=e[7],m=e[11],p=e[15],v=l*f-c*d,_=a*f-c*u,M=a*d-l*u,A=o*f-c*h,C=o*d-l*h,y=o*u-a*h;return t*(b*v-m*_+p*M)-n*(g*v-m*A+p*C)+s*(g*_-b*A+p*y)-r*(g*M-b*C+m*y)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],o=e[5],a=e[9],l=e[2],c=e[6],h=e[10];return t*(o*h-a*c)-n*(r*h-a*l)+s*(r*c-o*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=e[9],d=e[10],f=e[11],g=e[12],b=e[13],m=e[14],p=e[15],v=t*a-n*o,_=t*l-s*o,M=t*c-r*o,A=n*l-s*a,C=n*c-r*a,y=s*c-r*l,w=h*b-u*g,F=h*m-d*g,S=h*p-f*g,I=u*m-d*b,R=u*p-f*b,k=d*p-f*m,N=v*k-_*R+M*I+A*S-C*F+y*w;if(N===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let V=1/N;return e[0]=(a*k-l*R+c*I)*V,e[1]=(s*R-n*k-r*I)*V,e[2]=(b*y-m*C+p*A)*V,e[3]=(d*C-u*y-f*A)*V,e[4]=(l*S-o*k-c*F)*V,e[5]=(t*k-s*S+r*F)*V,e[6]=(m*M-g*y-p*_)*V,e[7]=(h*y-d*M+f*_)*V,e[8]=(o*R-a*S+c*w)*V,e[9]=(n*S-t*R-r*w)*V,e[10]=(g*C-b*M+p*v)*V,e[11]=(u*M-h*C-f*v)*V,e[12]=(a*F-o*I-l*w)*V,e[13]=(t*I-n*F+s*w)*V,e[14]=(b*_-g*A-m*v)*V,e[15]=(h*A-u*_+d*v)*V,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,o=e.x,a=e.y,l=e.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-s*l,c*l+s*a,0,c*a+s*l,h*a+n,h*l-s*o,0,c*l-s*a,h*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,o){return this.set(1,n,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,h=o+o,u=a+a,d=r*c,f=r*h,g=r*u,b=o*h,m=o*u,p=a*u,v=l*c,_=l*h,M=l*u,A=n.x,C=n.y,y=n.z;return s[0]=(1-(b+p))*A,s[1]=(f+M)*A,s[2]=(g-_)*A,s[3]=0,s[4]=(f-M)*C,s[5]=(1-(d+p))*C,s[6]=(m+v)*C,s[7]=0,s[8]=(g+_)*y,s[9]=(m-v)*y,s[10]=(1-(d+b))*y,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let o=Br.set(s[0],s[1],s[2]).length(),a=Br.set(s[4],s[5],s[6]).length(),l=Br.set(s[8],s[9],s[10]).length();r<0&&(o=-o),Bi.copy(this);let c=1/o,h=1/a,u=1/l;return Bi.elements[0]*=c,Bi.elements[1]*=c,Bi.elements[2]*=c,Bi.elements[4]*=h,Bi.elements[5]*=h,Bi.elements[6]*=h,Bi.elements[8]*=u,Bi.elements[9]*=u,Bi.elements[10]*=u,t.setFromRotationMatrix(Bi),n.x=o,n.y=a,n.z=l,this}makePerspective(e,t,n,s,r,o,a=Ri,l=!1){let c=this.elements,h=2*r/(t-e),u=2*r/(n-s),d=(t+e)/(t-e),f=(n+s)/(n-s),g,b;if(l)g=r/(o-r),b=o*r/(o-r);else if(a===Ri)g=-(o+r)/(o-r),b=-2*o*r/(o-r);else if(a===so)g=-o/(o-r),b=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=b,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,o,a=Ri,l=!1){let c=this.elements,h=2/(t-e),u=2/(n-s),d=-(t+e)/(t-e),f=-(n+s)/(n-s),g,b;if(l)g=1/(o-r),b=o/(o-r);else if(a===Ri)g=-2/(o-r),b=-(o+r)/(o-r);else if(a===so)g=-1/(o-r),b=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=g,c[14]=b,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Br=new O,Bi=new ht,j0=new O(0,0,0),Q0=new O(1,1,1),Xs=new O,gl=new O,_i=new O,Rf=new ht,Cf=new Mn,mi=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],h=s[9],u=s[2],d=s[6],f=s[10];switch(t){case"XYZ":this._y=Math.asin(Vt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Vt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Vt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Vt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Vt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-Vt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,f),this._y=0);break;default:yt("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Rf.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Rf,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Cf.setFromEuler(this),this.setFromQuaternion(Cf,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};mi.DEFAULT_ORDER="XYZ";lo=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},eg=0,Pf=new O,kr=new Mn,xs=new ht,xl=new O,Vo=new O,tg=new O,ng=new Mn,If=new O(1,0,0),Lf=new O(0,1,0),Df=new O(0,0,1),Nf={type:"added"},ig={type:"removed"},zr={type:"childadded",child:null},jh={type:"childremoved",child:null},cn=class i extends ts{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:eg++}),this.uuid=Ki(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new O,t=new mi,n=new Mn,s=new O(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ht},normalMatrix:{value:new Dt}}),this.matrix=new ht,this.matrixWorld=new ht,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new lo,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return kr.setFromAxisAngle(e,t),this.quaternion.multiply(kr),this}rotateOnWorldAxis(e,t){return kr.setFromAxisAngle(e,t),this.quaternion.premultiply(kr),this}rotateX(e){return this.rotateOnAxis(If,e)}rotateY(e){return this.rotateOnAxis(Lf,e)}rotateZ(e){return this.rotateOnAxis(Df,e)}translateOnAxis(e,t){return Pf.copy(e).applyQuaternion(this.quaternion),this.position.add(Pf.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(If,e)}translateY(e){return this.translateOnAxis(Lf,e)}translateZ(e){return this.translateOnAxis(Df,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(xs.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?xl.copy(e):xl.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Vo.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?xs.lookAt(Vo,xl,this.up):xs.lookAt(xl,Vo,this.up),this.quaternion.setFromRotationMatrix(xs),s&&(xs.extractRotation(s.matrixWorld),kr.setFromRotationMatrix(xs),this.quaternion.premultiply(kr.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Rt("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Nf),zr.child=e,this.dispatchEvent(zr),zr.child=null):Rt("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(ig),jh.child=e,this.dispatchEvent(jh),jh.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),xs.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),xs.multiply(e.parent.matrixWorld)),e.applyMatrix4(xs),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Nf),zr.child=e,this.dispatchEvent(zr),zr.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Vo,e,tg),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Vo,ng,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let u=l[c];r(e.shapes,u)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));s.material=a}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];s.animations.push(r(e.animations,l))}}if(t){let a=o(e.geometries),l=o(e.materials),c=o(e.textures),h=o(e.images),u=o(e.shapes),d=o(e.skeletons),f=o(e.animations),g=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),f.length>0&&(n.animations=f),g.length>0&&(n.nodes=g)}return n.object=s,n;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};cn.DEFAULT_UP=new O(0,1,0);cn.DEFAULT_MATRIX_AUTO_UPDATE=!0;cn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;mt=class extends cn{constructor(){super(),this.isGroup=!0,this.type="Group"}},sg={type:"move"},co=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new mt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new mt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new O,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new O),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new mt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new O,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new O,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){o=!0;for(let b of e.hand.values()){let m=t.getJointPose(b,n),p=this._getHandJoint(c,b);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=h.position.distanceTo(u.position),f=.02,g=.005;c.inputState.pinching&&d>f+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=f-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));a!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.quaternion,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(sg)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new mt;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},jp={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},qs={h:0,s:0,l:0},vl={h:0,s:0,l:0};nt=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=an){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,kt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=kt.workingColorSpace){return this.r=e,this.g=t,this.b=n,kt.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=kt.workingColorSpace){if(e=nd(e,1),t=Vt(t,0,1),n=Vt(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=Qh(o,r,e+1/3),this.g=Qh(o,r,e),this.b=Qh(o,r,e-1/3)}return kt.colorSpaceToWorking(this,s),this}setStyle(e,t=an){function n(r){r!==void 0&&parseFloat(r)<1&&yt("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:yt("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);yt("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=an){let n=jp[e.toLowerCase()];return n!==void 0?this.setHex(n,t):yt("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Es(e.r),this.g=Es(e.g),this.b=Es(e.b),this}copyLinearToSRGB(e){return this.r=to(e.r),this.g=to(e.g),this.b=to(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=an){return kt.workingToColorSpace(ri.copy(this),e),Math.round(Vt(ri.r*255,0,255))*65536+Math.round(Vt(ri.g*255,0,255))*256+Math.round(Vt(ri.b*255,0,255))}getHexString(e=an){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=kt.workingColorSpace){kt.workingToColorSpace(ri.copy(this),t);let n=ri.r,s=ri.g,r=ri.b,o=Math.max(n,s,r),a=Math.min(n,s,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let u=o-a;switch(c=h<=.5?u/(o+a):u/(2-o-a),o){case n:l=(s-r)/u+(s<r?6:0);break;case s:l=(r-n)/u+2;break;case r:l=(n-s)/u+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=kt.workingColorSpace){return kt.workingToColorSpace(ri.copy(this),t),e.r=ri.r,e.g=ri.g,e.b=ri.b,e}getStyle(e=an){kt.workingToColorSpace(ri.copy(this),e);let t=ri.r,n=ri.g,s=ri.b;return e!==an?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(qs),this.setHSL(qs.h+e,qs.s+t,qs.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(qs),e.getHSL(vl);let n=ia(qs.h,vl.h,t),s=ia(qs.s,vl.s,t),r=ia(qs.l,vl.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},ri=new nt;nt.NAMES=jp;ca=class i{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new nt(e),this.density=t}clone(){return new i(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}},ws=class extends cn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new mi,this.environmentIntensity=1,this.environmentRotation=new mi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},ki=new O,vs=new O,eu=new O,ys=new O,Hr=new O,Gr=new O,Uf=new O,tu=new O,nu=new O,iu=new O,su=new ln,ru=new ln,ou=new ln,bs=class i{constructor(e=new O,t=new O,n=new O){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),ki.subVectors(e,t),s.cross(ki);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){ki.subVectors(s,t),vs.subVectors(n,t),eu.subVectors(e,t);let o=ki.dot(ki),a=ki.dot(vs),l=ki.dot(eu),c=vs.dot(vs),h=vs.dot(eu),u=o*c-a*a;if(u===0)return r.set(0,0,0),null;let d=1/u,f=(c*l-a*h)*d,g=(o*h-a*l)*d;return r.set(1-f-g,g,f)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,ys)===null?!1:ys.x>=0&&ys.y>=0&&ys.x+ys.y<=1}static getInterpolation(e,t,n,s,r,o,a,l){return this.getBarycoord(e,t,n,s,ys)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,ys.x),l.addScaledVector(o,ys.y),l.addScaledVector(a,ys.z),l)}static getInterpolatedAttribute(e,t,n,s,r,o){return su.setScalar(0),ru.setScalar(0),ou.setScalar(0),su.fromBufferAttribute(e,t),ru.fromBufferAttribute(e,n),ou.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(su,r.x),o.addScaledVector(ru,r.y),o.addScaledVector(ou,r.z),o}static isFrontFacing(e,t,n,s){return ki.subVectors(n,t),vs.subVectors(e,t),ki.cross(vs).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return ki.subVectors(this.c,this.b),vs.subVectors(this.a,this.b),ki.cross(vs).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,o,a;Hr.subVectors(s,n),Gr.subVectors(r,n),tu.subVectors(e,n);let l=Hr.dot(tu),c=Gr.dot(tu);if(l<=0&&c<=0)return t.copy(n);nu.subVectors(e,s);let h=Hr.dot(nu),u=Gr.dot(nu);if(h>=0&&u<=h)return t.copy(s);let d=l*u-h*c;if(d<=0&&l>=0&&h<=0&&l-h>0)return o=l/(l-h),t.copy(n).addScaledVector(Hr,o);iu.subVectors(e,r);let f=Hr.dot(iu),g=Gr.dot(iu);if(g>=0&&f<=g)return t.copy(r);let b=f*c-l*g;if(b<=0&&c>=0&&g<=0)return a=c/(c-g),t.copy(n).addScaledVector(Gr,a);let m=h*g-f*u;if(m<=0&&u-h>=0&&f-g>=0)return Uf.subVectors(r,s),a=(u-h)/(u-h+(f-g)),t.copy(s).addScaledVector(Uf,a);let p=1/(m+b+d);return o=b*p,a=d*p,t.copy(n).addScaledVector(Hr,o).addScaledVector(Gr,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Zn=class{constructor(e=new O(1/0,1/0,1/0),t=new O(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(zi.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(zi.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=zi.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,zi):zi.fromBufferAttribute(r,o),zi.applyMatrix4(e.matrixWorld),this.expandByPoint(zi);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),yl.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),yl.copy(n.boundingBox)),yl.applyMatrix4(e.matrixWorld),this.union(yl)}let s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,zi),zi.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Wo),_l.subVectors(this.max,Wo),Vr.subVectors(e.a,Wo),Wr.subVectors(e.b,Wo),Xr.subVectors(e.c,Wo),Ys.subVectors(Wr,Vr),Ks.subVectors(Xr,Wr),cr.subVectors(Vr,Xr);let t=[0,-Ys.z,Ys.y,0,-Ks.z,Ks.y,0,-cr.z,cr.y,Ys.z,0,-Ys.x,Ks.z,0,-Ks.x,cr.z,0,-cr.x,-Ys.y,Ys.x,0,-Ks.y,Ks.x,0,-cr.y,cr.x,0];return!au(t,Vr,Wr,Xr,_l)||(t=[1,0,0,0,1,0,0,0,1],!au(t,Vr,Wr,Xr,_l))?!1:(Ml.crossVectors(Ys,Ks),t=[Ml.x,Ml.y,Ml.z],au(t,Vr,Wr,Xr,_l))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,zi).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(zi).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(_s[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),_s[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),_s[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),_s[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),_s[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),_s[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),_s[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),_s[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(_s),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},_s=[new O,new O,new O,new O,new O,new O,new O,new O],zi=new O,yl=new Zn,Vr=new O,Wr=new O,Xr=new O,Ys=new O,Ks=new O,cr=new O,Wo=new O,_l=new O,Ml=new O,hr=new O;Xn=new O,Sl=new Ae,rg=0,In=class extends ts{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:rg++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=ed,this.updateRanges=[],this.gpuType=bi,this.version=0,this._normalizationScale=e!==void 0?dh(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Sl.fromBufferAttribute(this,t),Sl.applyMatrix3(e),this.setXY(t,Sl.x,Sl.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Xn.fromBufferAttribute(this,t),Xn.applyMatrix3(e),this.setXYZ(t,Xn.x,Xn.y,Xn.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Xn.fromBufferAttribute(this,t),Xn.applyMatrix4(e),this.setXYZ(t,Xn.x,Xn.y,Xn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Xn.fromBufferAttribute(this,t),Xn.applyNormalMatrix(e),this.setXYZ(t,Xn.x,Xn.y,Xn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Xn.fromBufferAttribute(this,t),Xn.transformDirection(e),this.setXYZ(t,Xn.x,Xn.y,Xn.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):sd(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):rd(e,this.array)}},ha=class extends In{constructor(e,t,n){super(new Uint16Array(e),t,n)}},ua=class extends In{constructor(e,t,n){super(new Uint32Array(e),t,n)}},Ut=class extends In{constructor(e,t,n){super(new Float32Array(e),t,n)}},og=new Zn,Xo=new O,lu=new O,gi=class{constructor(e=new O,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):og.setFromPoints(e).getCenter(n);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Xo.subVectors(e,this.center);let t=Xo.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Xo,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(lu.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Xo.copy(e.center).add(lu)),this.expandByPoint(Xo.copy(e.center).sub(lu))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},ag=0,wi=new ht,cu=new cn,qr=new O,Mi=new Zn,qo=new Zn,ei=new O,jt=class i extends ts{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:ag++}),this.uuid=Ki(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(L0(e)?ua:ha)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Dt().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return wi.makeRotationFromQuaternion(e),this.applyMatrix4(wi),this}rotateX(e){return wi.makeRotationX(e),this.applyMatrix4(wi),this}rotateY(e){return wi.makeRotationY(e),this.applyMatrix4(wi),this}rotateZ(e){return wi.makeRotationZ(e),this.applyMatrix4(wi),this}translate(e,t,n){return wi.makeTranslation(e,t,n),this.applyMatrix4(wi),this}scale(e,t,n){return wi.makeScale(e,t,n),this.applyMatrix4(wi),this}lookAt(e){return cu.lookAt(e),cu.updateMatrix(),this.applyMatrix4(cu.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(qr).negate(),this.translate(qr.x,qr.y,qr.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let o=e[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Ut(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&yt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Zn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Rt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new O(-1/0,-1/0,-1/0),new O(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];Mi.setFromBufferAttribute(r),this.morphTargetsRelative?(ei.addVectors(this.boundingBox.min,Mi.min),this.boundingBox.expandByPoint(ei),ei.addVectors(this.boundingBox.max,Mi.max),this.boundingBox.expandByPoint(ei)):(this.boundingBox.expandByPoint(Mi.min),this.boundingBox.expandByPoint(Mi.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Rt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new gi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Rt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new O,1/0);return}if(e){let n=this.boundingSphere.center;if(Mi.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){let a=t[r];qo.setFromBufferAttribute(a),this.morphTargetsRelative?(ei.addVectors(Mi.min,qo.min),Mi.expandByPoint(ei),ei.addVectors(Mi.max,qo.max),Mi.expandByPoint(ei)):(Mi.expandByPoint(qo.min),Mi.expandByPoint(qo.max))}Mi.getCenter(n);let s=0;for(let r=0,o=e.count;r<o;r++)ei.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(ei));if(t)for(let r=0,o=t.length;r<o;r++){let a=t[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)ei.fromBufferAttribute(a,c),l&&(qr.fromBufferAttribute(e,c),ei.add(qr)),s=Math.max(s,n.distanceToSquared(ei))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&Rt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){Rt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==n.count)&&(o=new In(new Float32Array(4*n.count),4),this.setAttribute("tangent",o));let a=[],l=[],c=new Uint8Array(n.count);for(let F=0;F<n.count;F++)a[F]=new O,l[F]=new O;let h=new O,u=new O,d=new O,f=new Ae,g=new Ae,b=new Ae,m=new O,p=new O;function v(F,S,I){c[F]=c[S]=c[I]=1,h.fromBufferAttribute(n,F),u.fromBufferAttribute(n,S),d.fromBufferAttribute(n,I),f.fromBufferAttribute(r,F),g.fromBufferAttribute(r,S),b.fromBufferAttribute(r,I),u.sub(h),d.sub(h),g.sub(f),b.sub(f);let R=1/(g.x*b.y-b.x*g.y);isFinite(R)&&(m.copy(u).multiplyScalar(b.y).addScaledVector(d,-g.y).multiplyScalar(R),p.copy(d).multiplyScalar(g.x).addScaledVector(u,-b.x).multiplyScalar(R),a[F].add(m),a[S].add(m),a[I].add(m),l[F].add(p),l[S].add(p),l[I].add(p))}let _=this.groups;_.length===0&&(_=[{start:0,count:e.count}]);for(let F=0,S=_.length;F<S;++F){let I=_[F],R=I.start,k=I.count;for(let N=R,V=R+k;N<V;N+=3)v(e.getX(N+0),e.getX(N+1),e.getX(N+2))}let M=new O,A=new O,C=new O,y=new O;function w(F){C.fromBufferAttribute(s,F),y.copy(C);let S=a[F];M.copy(S),M.sub(C.multiplyScalar(C.dot(S))).normalize(),A.crossVectors(y,S);let R=A.dot(l[F])<0?-1:1;o.setXYZW(F,M.x,M.y,M.z,R)}for(let F=0,S=n.count;F<S;++F)c[F]&&w(F);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new In(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,f=n.count;d<f;d++)n.setXYZ(d,0,0,0);let s=new O,r=new O,o=new O,a=new O,l=new O,c=new O,h=new O,u=new O;if(e)for(let d=0,f=e.count;d<f;d+=3){let g=e.getX(d+0),b=e.getX(d+1),m=e.getX(d+2);s.fromBufferAttribute(t,g),r.fromBufferAttribute(t,b),o.fromBufferAttribute(t,m),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),a.fromBufferAttribute(n,g),l.fromBufferAttribute(n,b),c.fromBufferAttribute(n,m),a.add(h),l.add(h),c.add(h),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(b,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let d=0,f=t.count;d<f;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)ei.fromBufferAttribute(e,t),ei.normalize(),e.setXYZ(t,ei.x,ei.y,ei.z)}toNonIndexed(){function e(a,l){let c=a.array,h=a.itemSize,u=a.normalized,d=new c.constructor(l.length*h),f=0,g=0;for(let b=0,m=l.length;b<m;b++){a.isInterleavedBufferAttribute?f=l[b]*a.data.stride+a.offset:f=l[b]*h;for(let p=0;p<h;p++)d[g++]=c[f++]}return new In(d,h,u)}if(this.index===null)return yt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let a in s){let l=s[a],c=e(l,n);t.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let h=0,u=c.length;h<u;h++){let d=c[h],f=e(d,n);l.push(f)}t.morphAttributes[a]=l}t.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let c=n[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let u=0,d=c.length;u<d;u++){let f=c[u];h.push(f.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(e.data.boundingSphere=a.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],u=r[c];for(let d=0,f=u.length;d<f;d++)h.push(u[d].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let o=e.groups;for(let c=0,h=o.length;c<h;c++){let u=o[c];this.addGroup(u.start,u.count,u.materialIndex)}let a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},xr=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=ed,this.updateRanges=[],this.version=0,this.uuid=Ki()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Ff(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Ff(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};hi=new O,Js=class i{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s,this._normalizationScale=e!==void 0?dh(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)hi.fromBufferAttribute(this,t),hi.applyMatrix4(e),this.setXYZ(t,hi.x,hi.y,hi.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)hi.fromBufferAttribute(this,t),hi.applyNormalMatrix(e),this.setXYZ(t,hi.x,hi.y,hi.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)hi.fromBufferAttribute(this,t),hi.transformDirection(e),this.setXYZ(t,hi.x,hi.y,hi.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){aa("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new In(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new i(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){aa("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):sd(e,this.data.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):rd(e,this.data.array)}},hu=new O,lg=new O,cg=new Dt,Hi=class{constructor(e=new O(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=hu.subVectors(n,t).cross(lg.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(hu),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let o=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(o<0||o>1)?null:t.copy(e.start).addScaledVector(s,o)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||cg.getNormalMatrix(e),s=this.coplanarPoint(hu).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},hg=0,ni=class extends ts{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:hg++}),this.uuid=Ki(),this.name="",this.type="Material",this.blending=Mo,this.side=as,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Hu,this.blendDst=Gu,this.blendEquation=Ii,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new nt(0,0,0),this.blendAlpha=0,this.depthFunc=no,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Gp,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Yl,this.stencilZFail=Yl,this.stencilZPass=Yl,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){yt(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){yt(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(t){let r=s(e.textures),o=s(e.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new nt().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new Hi().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Ae().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Ae().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}},Gi=class extends ni{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new nt(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Yo=new O,Kr=new O,Zr=new O,$r=new Ae,Ko=new Ae,Qp=new ht,bl=new O,Zo=new O,El=new O,Of=new Ae,uu=new Ae,Bf=new Ae,ns=class extends cn{constructor(e=new Gi){if(super(),this.isSprite=!0,this.type="Sprite",Yr===void 0){Yr=new jt;let t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new xr(t,5);Yr.setIndex([0,1,2,0,2,3]),Yr.setAttribute("position",new Js(n,3,0,!1)),Yr.setAttribute("uv",new Js(n,2,3,!1))}this.geometry=Yr,this.material=e,this.center=new Ae(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&Rt('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Kr.setFromMatrixScale(this.matrixWorld),Qp.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),Zr.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Kr.multiplyScalar(-Zr.z);let n=this.material.rotation,s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));let o=this.center;Tl(bl.set(-.5,-.5,0),Zr,o,Kr,s,r),Tl(Zo.set(.5,-.5,0),Zr,o,Kr,s,r),Tl(El.set(.5,.5,0),Zr,o,Kr,s,r),Of.set(0,0),uu.set(1,0),Bf.set(1,1);let a=e.ray.intersectTriangle(bl,Zo,El,!1,Yo);if(a===null&&(Tl(Zo.set(-.5,.5,0),Zr,o,Kr,s,r),uu.set(0,1),a=e.ray.intersectTriangle(bl,El,Zo,!1,Yo),a===null))return;let l=e.ray.origin.distanceTo(Yo);l<e.near||l>e.far||t.push({distance:l,point:Yo.clone(),uv:bs.getInterpolation(Yo,bl,Zo,El,Of,uu,Bf,new Ae),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t}};Ms=new O,du=new O,wl=new O,Al=new O,js=class{constructor(e=new O,t=new O(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Ms)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=Ms.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Ms.copy(this.origin).addScaledVector(this.direction,t),Ms.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){du.copy(e).add(t).multiplyScalar(.5),wl.copy(t).sub(e).normalize(),Al.copy(this.origin).sub(du);let r=e.distanceTo(t)*.5,o=-this.direction.dot(wl),a=Al.dot(this.direction),l=-Al.dot(wl),c=Al.lengthSq(),h=Math.abs(1-o*o),u,d,f,g;if(h>0)if(u=o*l-a,d=o*a-l,g=r*h,u>=0)if(d>=-g)if(d<=g){let b=1/h;u*=b,d*=b,f=u*(u+o*d+2*a)+d*(o*u+d+2*l)+c}else d=r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d=-r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d<=-g?(u=Math.max(0,-(-o*r+a)),d=u>0?-r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c):d<=g?(u=0,d=Math.min(Math.max(-r,-l),r),f=d*(d+2*l)+c):(u=Math.max(0,-(o*r+a)),d=u>0?r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c);else d=o>0?-r:r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(du).addScaledVector(wl,d),f}intersectSphere(e,t){if(e.radius<0)return null;Ms.subVectors(e.center,this.origin);let n=Ms.dot(this.direction),s=Ms.dot(Ms)-n*n,r=e.radius*e.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,t):this.at(a,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,o,a,l,c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,s=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,s=(e.min.x-d.x)*c),h>=0?(r=(e.min.y-d.y)*h,o=(e.max.y-d.y)*h):(r=(e.max.y-d.y)*h,o=(e.min.y-d.y)*h),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(e.min.z-d.z)*u,l=(e.max.z-d.z)*u):(a=(e.max.z-d.z)*u,l=(e.min.z-d.z)*u),n>l||a>s)||((a>n||n!==n)&&(n=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,Ms)!==null}intersectTriangle(e,t,n,s,r){let o=this.origin,a=this.direction,l=a.x,c=a.y,h=a.z,u=e.x-o.x,d=e.y-o.y,f=e.z-o.z,g=t.x-o.x,b=t.y-o.y,m=t.z-o.z,p=n.x-o.x,v=n.y-o.y,_=n.z-o.z,M=Math.abs(l),A=Math.abs(c),C=Math.abs(h),y,w,F,S,I,R,k,N,V,J,Z,ve;if(M>=A&&M>=C?(F=l,R=u,V=g,ve=p,l>=0?(y=c,w=h,S=d,I=f,k=b,N=m,J=v,Z=_):(y=h,w=c,S=f,I=d,k=m,N=b,J=_,Z=v)):A>=C?(F=c,R=d,V=b,ve=v,c>=0?(y=h,w=l,S=f,I=u,k=m,N=g,J=_,Z=p):(y=l,w=h,S=u,I=f,k=g,N=m,J=p,Z=_)):(F=h,R=f,V=m,ve=_,h>=0?(y=l,w=c,S=u,I=d,k=g,N=b,J=p,Z=v):(y=c,w=l,S=d,I=u,k=b,N=g,J=v,Z=p)),F===0)return null;let j=y/F,fe=w/F,de=1/F,Se=S-j*R,Pe=I-fe*R,pe=k-j*V,Ce=N-fe*V,Oe=J-j*ve,Ne=Z-fe*ve,Re=Oe*Ce-Ne*pe,ze=Se*Ne-Pe*Oe,at=pe*Pe-Ce*Se;if(s){if(Re<0||ze<0||at<0)return null}else if((Re<0||ze<0||at<0)&&(Re>0||ze>0||at>0))return null;let qe=Re+ze+at;if(qe===0)return null;let ut=de*(Re*R+ze*V+at*ve);return(qe>0?ut<0:ut>0)?null:this.at(ut/qe,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Wt=class extends ni{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new nt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new mi,this.combine=Tc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},kf=new ht,ur=new js,Rl=new gi,zf=new O,Cl=new O,Pl=new O,Il=new O,fu=new O,Ll=new O,Hf=new O,Dl=new O,xe=class extends cn{constructor(e=new jt,t=new Wt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let a=this.morphTargetInfluences;if(r&&a){Ll.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=a[l],u=r[l];h!==0&&(fu.fromBufferAttribute(u,e),o?Ll.addScaledVector(fu,h):Ll.addScaledVector(fu.sub(t),h))}t.add(Ll)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Rl.copy(n.boundingSphere),Rl.applyMatrix4(r),ur.copy(e.ray).recast(e.near),!(Rl.containsPoint(ur.origin)===!1&&(ur.intersectSphere(Rl,zf)===null||ur.origin.distanceToSquared(zf)>(e.far-e.near)**2))&&(kf.copy(r).invert(),ur.copy(e.ray).applyMatrix4(kf),!(n.boundingBox!==null&&ur.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,ur)))}_computeIntersections(e,t,n){let s,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,b=d.length;g<b;g++){let m=d[g],p=o[m.materialIndex],v=Math.max(m.start,f.start),_=Math.min(a.count,Math.min(m.start+m.count,f.start+f.count));for(let M=v,A=_;M<A;M+=3){let C=a.getX(M),y=a.getX(M+1),w=a.getX(M+2);s=Nl(this,p,e,n,c,h,u,C,y,w),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,f.start),b=Math.min(a.count,f.start+f.count);for(let m=g,p=b;m<p;m+=3){let v=a.getX(m),_=a.getX(m+1),M=a.getX(m+2);s=Nl(this,o,e,n,c,h,u,v,_,M),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let g=0,b=d.length;g<b;g++){let m=d[g],p=o[m.materialIndex],v=Math.max(m.start,f.start),_=Math.min(l.count,Math.min(m.start+m.count,f.start+f.count));for(let M=v,A=_;M<A;M+=3){let C=M,y=M+1,w=M+2;s=Nl(this,p,e,n,c,h,u,C,y,w),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,f.start),b=Math.min(l.count,f.start+f.count);for(let m=g,p=b;m<p;m+=3){let v=m,_=m+1,M=m+2;s=Nl(this,o,e,n,c,h,u,v,_,M),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}}};$o=new ln,Gf=new ln,Vf=new ln,dg=new ln,Wf=new ht,Ul=new O,pu=new gi,Xf=new ht,mu=new js,da=class extends xe{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=Su,this.bindMatrix=new ht,this.bindMatrixInverse=new ht,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new Zn),this.boundingBox.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,Ul),this.boundingBox.expandByPoint(Ul)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new gi),this.boundingSphere.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,Ul),this.boundingSphere.expandByPoint(Ul)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}raycast(e,t){let n=this.material,s=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),pu.copy(this.boundingSphere),pu.applyMatrix4(s),e.ray.intersectsSphere(pu)!==!1&&(Xf.copy(s).invert(),mu.copy(e.ray).applyMatrix4(Xf),!(this.boundingBox!==null&&mu.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(e,t,mu)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new ln,t=this.geometry.attributes.skinWeight;for(let n=0,s=t.count;n<s;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r!==1/0?e.multiplyScalar(r):e.set(1,0,0,0),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===Su?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===Bp?this.bindMatrixInverse.copy(this.bindMatrix).invert():yt("SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,s=this.geometry;Gf.fromBufferAttribute(s.attributes.skinIndex,e),Vf.fromBufferAttribute(s.attributes.skinWeight,e),t.isVector4?($o.copy(t),t.set(0,0,0,0)):($o.set(t.x,t.y,t.z,1),t.set(0,0,0)),$o.applyMatrix4(this.bindMatrix);for(let r=0;r<4;r++){let o=Vf.getComponent(r);if(o!==0){let a=Gf.getComponent(r);Wf.multiplyMatrices(n.bones[a].matrixWorld,n.boneInverses[a]),t.addScaledVector(dg.copy($o).applyMatrix4(Wf),o)}}return t.isVector4&&(t.w=$o.w),t.applyMatrix4(this.bindMatrixInverse)}},ho=class extends cn{constructor(){super(),this.isBone=!0,this.type="Bone"}},is=class extends Kn{constructor(e=null,t=1,n=1,s,r,o,a,l,c=Ln,h=Ln,u,d){super(null,o,a,l,c,h,s,r,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},qf=new ht,fg=new ht,fa=class i{constructor(e=[],t=[]){this.uuid=Ki(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){yt("Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,s=this.bones.length;n<s;n++)this.boneInverses.push(new ht)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let n=new ht;this.bones[e]&&n.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&n.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,s=this.boneTexture;for(let r=0,o=e.length;r<o;r++){let a=e[r]?e[r].matrixWorld:fg;qf.multiplyMatrices(a,t[r]),qf.toArray(n,r*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new i(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new is(t,e,e,vi,bi);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let s=this.bones[t];if(s.name===e)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,s=e.bones.length;n<s;n++){let r=e.bones[n],o=t[r];o===void 0&&(yt("Skeleton: No bone found with UUID:",r),o=new ho),this.bones.push(o),this.boneInverses.push(new ht().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let s=0,r=t.length;s<r;s++){let o=t[s];e.bones.push(o.uuid);let a=n[s];e.boneInverses.push(a.toArray())}return e}},As=class extends In{constructor(e,t,n,s=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Jr=new ht,Yf=new ht,Fl=[],Kf=new Zn,pg=new ht,Jo=new xe,jo=new gi,Ci=class extends xe{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new As(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,pg)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Zn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Jr),Kf.copy(e.boundingBox).applyMatrix4(Jr),this.boundingBox.union(Kf)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new gi),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Jr),jo.copy(e.boundingSphere).applyMatrix4(Jr),this.boundingSphere.union(jo)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=e*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(e,t){let n=this.matrixWorld,s=this.count;if(Jo.geometry=this.geometry,Jo.material=this.material,Jo.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),jo.copy(this.boundingSphere),jo.applyMatrix4(n),e.ray.intersectsSphere(jo)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Jr),Yf.multiplyMatrices(n,Jr),Jo.matrixWorld=Yf,Jo.raycast(e,Fl);for(let o=0,a=Fl.length;o<a;o++){let l=Fl[o];l.instanceId=r,l.object=this,t.push(l)}Fl.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new As(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new is(new Float32Array(s*this.count),s,this.count,Lc,bi));let r=this.morphTexture.source.data.data,o=0;for(let c=0;c<n.length;c++)o+=n[c];let a=this.geometry.morphTargetsRelative?1:1-o,l=s*e;return r[l]=a,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},dr=new gi,mg=new Ae(.5,.5),Ol=new O,Qs=class{constructor(e=new Hi,t=new Hi,n=new Hi,s=new Hi,r=new Hi,o=new Hi){this.planes=[e,t,n,s,r,o]}set(e,t,n,s,r,o){let a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Ri,n=!1){let s=this.planes,r=e.elements,o=r[0],a=r[1],l=r[2],c=r[3],h=r[4],u=r[5],d=r[6],f=r[7],g=r[8],b=r[9],m=r[10],p=r[11],v=r[12],_=r[13],M=r[14],A=r[15];if(s[0].setComponents(c-o,f-h,p-g,A-v).normalize(),s[1].setComponents(c+o,f+h,p+g,A+v).normalize(),s[2].setComponents(c+a,f+u,p+b,A+_).normalize(),s[3].setComponents(c-a,f-u,p-b,A-_).normalize(),n)s[4].setComponents(l,d,m,M).normalize(),s[5].setComponents(c-l,f-d,p-m,A-M).normalize();else if(s[4].setComponents(c-l,f-d,p-m,A-M).normalize(),t===Ri)s[5].setComponents(c+l,f+d,p+m,A+M).normalize();else if(t===so)s[5].setComponents(l,d,m,M).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),dr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),dr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(dr)}intersectsSprite(e){dr.center.set(0,0,0);let t=mg.distanceTo(e.center);return dr.radius=.7071067811865476+t,dr.applyMatrix4(e.matrixWorld),this.intersectsSphere(dr)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(Ol.x=s.normal.x>0?e.max.x:e.min.x,Ol.y=s.normal.y>0?e.max.y:e.min.y,Ol.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(Ol)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Zf=new ht,sc=class i{constructor(){this.coordinateSystem=Ri,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];Zf.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new Qs),n[s].setFromProjectionMatrix(Zf,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new Qs),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}},uo=class extends ni{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new nt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},rc=new O,oc=new O,$f=new ht,Qo=new js,Bl=new gi,gu=new O,Jf=new O,vr=class extends cn{constructor(e=new jt,t=new uo){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)rc.fromBufferAttribute(t,s-1),oc.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=rc.distanceTo(oc);e.setAttribute("lineDistance",new Ut(n,1))}else yt("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Bl.copy(n.boundingSphere),Bl.applyMatrix4(s),Bl.radius+=r,e.ray.intersectsSphere(Bl)===!1)return;$f.copy(s).invert(),Qo.copy(e.ray).applyMatrix4($f);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){let f=Math.max(0,o.start),g=Math.min(h.count,o.start+o.count);for(let b=f,m=g-1;b<m;b+=c){let p=h.getX(b),v=h.getX(b+1),_=kl(this,e,Qo,l,p,v,b);_&&t.push(_)}if(this.isLineLoop){let b=h.getX(g-1),m=h.getX(f),p=kl(this,e,Qo,l,b,m,g-1);p&&t.push(p)}}else{let f=Math.max(0,o.start),g=Math.min(d.count,o.start+o.count);for(let b=f,m=g-1;b<m;b+=c){let p=kl(this,e,Qo,l,b,b+1,b);p&&t.push(p)}if(this.isLineLoop){let b=kl(this,e,Qo,l,g-1,f,g-1);b&&t.push(b)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};jf=new O,Qf=new O,pa=class extends vr{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)jf.fromBufferAttribute(t,s),Qf.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+jf.distanceTo(Qf);e.setAttribute("lineDistance",new Ut(n,1))}else yt("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},ma=class extends vr{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type="LineLoop"}},Pi=class extends ni{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new nt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},ep=new ht,Au=new js,zl=new gi,Hl=new O,Vi=class extends cn{constructor(e=new jt,t=new Pi){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),zl.copy(n.boundingSphere),zl.applyMatrix4(s),zl.radius+=r,e.ray.intersectsSphere(zl)===!1)return;ep.copy(s).invert(),Au.copy(e.ray).applyMatrix4(ep);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=n.index,u=n.attributes.position;if(c!==null){let d=Math.max(0,o.start),f=Math.min(c.count,o.start+o.count);for(let g=d,b=f;g<b;g++){let m=c.getX(g);Hl.fromBufferAttribute(u,m),tp(Hl,m,l,s,e,t,this)}}else{let d=Math.max(0,o.start),f=Math.min(u.count,o.start+o.count);for(let g=d,b=f;g<b;g++)Hl.fromBufferAttribute(u,g),tp(Hl,g,l,s,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};ga=class extends Kn{constructor(e=[],t=Ar,n,s,r,o,a,l,c,h){super(e,t,n,s,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},di=class extends Kn{constructor(e,t,n,s,r,o,a,l,c){super(e,t,n,s,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Wi=class extends Kn{constructor(e,t,n=qi,s,r,o,a=Ln,l=Ln,c,h=Ts,u=1){if(h!==Ts&&h!==Yi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:e,height:t,depth:u};super(d,s,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new ao(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},xa=class extends Wi{constructor(e,t=qi,n=Ar,s,r,o=Ln,a=Ln,l,c=Ts){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,n,s,r,o,a,l,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},va=class extends Kn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},_t=class i extends jt{constructor(e=1,t=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],h=[],u=[],d=0,f=0;g("z","y","x",-1,-1,n,t,e,o,r,0),g("z","y","x",1,-1,n,t,-e,o,r,1),g("x","z","y",1,1,e,n,t,s,o,2),g("x","z","y",1,-1,e,n,-t,s,o,3),g("x","y","z",1,-1,e,t,n,s,r,4),g("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Ut(c,3)),this.setAttribute("normal",new Ut(h,3)),this.setAttribute("uv",new Ut(u,2));function g(b,m,p,v,_,M,A,C,y,w,F){let S=M/y,I=A/w,R=M/2,k=A/2,N=C/2,V=y+1,J=w+1,Z=0,ve=0,j=new O;for(let fe=0;fe<J;fe++){let de=fe*I-k;for(let Se=0;Se<V;Se++){let Pe=Se*S-R;j[b]=Pe*v,j[m]=de*_,j[p]=N,c.push(j.x,j.y,j.z),j[b]=0,j[m]=0,j[p]=C>0?1:-1,h.push(j.x,j.y,j.z),u.push(Se/y),u.push(1-fe/w),Z+=1}}for(let fe=0;fe<w;fe++)for(let de=0;de<y;de++){let Se=d+de+V*fe,Pe=d+de+V*(fe+1),pe=d+(de+1)+V*(fe+1),Ce=d+(de+1)+V*fe;l.push(Se,Pe,Ce),l.push(Pe,pe,Ce),ve+=6}a.addGroup(f,ve,F),f+=ve,d+=Z}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},ya=class i extends jt{constructor(e=1,t=1,n=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:n,radialSegments:s,heightSegments:r},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));let o=[],a=[],l=[],c=[],h=t/2,u=Math.PI/2*e,d=t,f=2*u+d,g=n*2+r,b=s+1,m=new O,p=new O;for(let v=0;v<=g;v++){let _=0,M=0,A=0,C=0;if(v<=n){let F=v/n,S=F*Math.PI/2;M=-h-e*Math.cos(S),A=e*Math.sin(S),C=-e*Math.cos(S),_=F*u}else if(v<=n+r){let F=(v-n)/r;M=-h+F*t,A=e,C=0,_=u+F*d}else{let F=(v-n-r)/n,S=F*Math.PI/2;M=h+e*Math.sin(S),A=e*Math.cos(S),C=e*Math.sin(S),_=u+d+F*u}let y=Math.max(0,Math.min(1,_/f)),w=0;v===0?w=.5/s:v===g&&(w=-.5/s);for(let F=0;F<=s;F++){let S=F/s,I=S*Math.PI*2,R=Math.sin(I),k=Math.cos(I);p.x=-A*k,p.y=M,p.z=A*R,a.push(p.x,p.y,p.z),m.set(-A*k,C,A*R),m.normalize(),l.push(m.x,m.y,m.z),c.push(S+w,y)}if(v>0){let F=(v-1)*b;for(let S=0;S<s;S++){let I=F+S,R=F+S+1,k=v*b+S,N=v*b+S+1;o.push(I,R,k),o.push(R,N,k)}}}this.setIndex(o),this.setAttribute("position",new Ut(a,3)),this.setAttribute("normal",new Ut(l,3)),this.setAttribute("uv",new Ut(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},ss=class i extends jt{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);let r=[],o=[],a=[],l=[],c=new O,h=new Ae;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let u=0,d=3;u<=t;u++,d+=3){let f=n+u/t*s;c.x=e*Math.cos(f),c.y=e*Math.sin(f),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[d]/e+1)/2,h.y=(o[d+1]/e+1)/2,l.push(h.x,h.y)}for(let u=1;u<=t;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new Ut(o,3)),this.setAttribute("normal",new Ut(a,3)),this.setAttribute("uv",new Ut(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Bt=class i extends jt{constructor(e=1,t=1,n=1,s=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],d=[],f=[],g=0,b=[],m=n/2,p=0;v(),o===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(h),this.setAttribute("position",new Ut(u,3)),this.setAttribute("normal",new Ut(d,3)),this.setAttribute("uv",new Ut(f,2));function v(){let M=new O,A=new O,C=0,y=(t-e)/n;for(let w=0;w<=r;w++){let F=[],S=w/r,I=S*(t-e)+e;for(let R=0;R<=s;R++){let k=R/s,N=k*l+a,V=Math.sin(N),J=Math.cos(N);A.x=I*V,A.y=-S*n+m,A.z=I*J,u.push(A.x,A.y,A.z),M.set(V,y,J).normalize(),d.push(M.x,M.y,M.z),f.push(k,1-S),F.push(g++)}b.push(F)}for(let w=0;w<s;w++)for(let F=0;F<r;F++){let S=b[F][w],I=b[F+1][w],R=b[F+1][w+1],k=b[F][w+1];(e>0||F!==0)&&(h.push(S,I,k),C+=3),(t>0||F!==r-1)&&(h.push(I,R,k),C+=3)}c.addGroup(p,C,0),p+=C}function _(M){let A=g,C=new Ae,y=new O,w=0,F=M===!0?e:t,S=M===!0?1:-1;for(let R=1;R<=s;R++)u.push(0,m*S,0),d.push(0,S,0),f.push(.5,.5),g++;let I=g;for(let R=0;R<=s;R++){let N=R/s*l+a,V=Math.cos(N),J=Math.sin(N);y.x=F*J,y.y=m*S,y.z=F*V,u.push(y.x,y.y,y.z),d.push(0,S,0),C.x=V*.5+.5,C.y=J*.5*S+.5,f.push(C.x,C.y),g++}for(let R=0;R<s;R++){let k=A+R,N=I+R;M===!0?h.push(N,N+1,k):h.push(N+1,N,k),w+=3}c.addGroup(p,w,M===!0?1:2),p+=w}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Rs=class i extends Bt{constructor(e=1,t=1,n=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,n,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new i(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},ac=class i extends jt{constructor(e=[],t=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:s};let r=[],o=[];a(s),c(n),h(),this.setAttribute("position",new Ut(r,3)),this.setAttribute("normal",new Ut(r.slice(),3)),this.setAttribute("uv",new Ut(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(v){let _=new O,M=new O,A=new O;for(let C=0;C<t.length;C+=3)f(t[C+0],_),f(t[C+1],M),f(t[C+2],A),l(_,M,A,v)}function l(v,_,M,A){let C=A+1,y=[];for(let w=0;w<=C;w++){y[w]=[];let F=v.clone().lerp(M,w/C),S=_.clone().lerp(M,w/C),I=C-w;for(let R=0;R<=I;R++)R===0&&w===C?y[w][R]=F:y[w][R]=F.clone().lerp(S,R/I)}for(let w=0;w<C;w++)for(let F=0;F<2*(C-w)-1;F++){let S=Math.floor(F/2);F%2===0?(d(y[w][S+1]),d(y[w+1][S]),d(y[w][S])):(d(y[w][S+1]),d(y[w+1][S+1]),d(y[w+1][S]))}}function c(v){let _=new O;for(let M=0;M<r.length;M+=3)_.x=r[M+0],_.y=r[M+1],_.z=r[M+2],_.normalize().multiplyScalar(v),r[M+0]=_.x,r[M+1]=_.y,r[M+2]=_.z}function h(){let v=new O;for(let _=0;_<r.length;_+=3){v.x=r[_+0],v.y=r[_+1],v.z=r[_+2];let M=m(v)/2/Math.PI+.5,A=p(v)/Math.PI+.5;o.push(M,1-A)}g(),u()}function u(){for(let v=0;v<o.length;v+=6){let _=o[v+0],M=o[v+2],A=o[v+4],C=Math.max(_,M,A),y=Math.min(_,M,A);C>.9&&y<.1&&(_<.2&&(o[v+0]+=1),M<.2&&(o[v+2]+=1),A<.2&&(o[v+4]+=1))}}function d(v){r.push(v.x,v.y,v.z)}function f(v,_){let M=v*3;_.x=e[M+0],_.y=e[M+1],_.z=e[M+2]}function g(){let v=new O,_=new O,M=new O,A=new O,C=new Ae,y=new Ae,w=new Ae;for(let F=0,S=0;F<r.length;F+=9,S+=6){v.set(r[F+0],r[F+1],r[F+2]),_.set(r[F+3],r[F+4],r[F+5]),M.set(r[F+6],r[F+7],r[F+8]),C.set(o[S+0],o[S+1]),y.set(o[S+2],o[S+3]),w.set(o[S+4],o[S+5]),A.copy(v).add(_).add(M).divideScalar(3);let I=m(A);b(C,S+0,v,I),b(y,S+2,_,I),b(w,S+4,M,I)}}function b(v,_,M,A){A<0&&v.x===1&&(o[_]=v.x-1),M.x===0&&M.z===0&&(o[_]=A/2/Math.PI+.5)}function m(v){return Math.atan2(v.z,-v.x)}function p(v){return Math.atan2(-v.y,Math.sqrt(v.x*v.x+v.z*v.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.vertices,e.indices,e.radius,e.detail)}},Si=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){yt("Curve: .getPoint() not implemented.")}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,s=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)n=this.getPoint(o/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),s=0,r=n.length,o;t?o=t:o=e*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),c=n[s]-o,c<0)a=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===o)return s/(r-1);let h=n[s],d=n[s+1]-h,f=(o-h)/d;return(s+f)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),l=t||(o.isVector2?new Ae:new O);return l.copy(a).sub(o).normalize(),l}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new O,s=[],r=[],o=[],a=new O,l=new ht;for(let f=0;f<=e;f++){let g=f/e;s[f]=this.getTangentAt(g,new O)}r[0]=new O,o[0]=new O;let c=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),d=Math.abs(s[0].z);h<=c&&(c=h,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let f=1;f<=e;f++){if(r[f]=r[f-1].clone(),o[f]=o[f-1].clone(),a.crossVectors(s[f-1],s[f]),a.length()>Number.EPSILON){a.normalize();let g=Math.acos(Vt(s[f-1].dot(s[f]),-1,1));r[f].applyMatrix4(l.makeRotationAxis(a,g))}o[f].crossVectors(s[f],r[f])}if(t===!0){let f=Math.acos(Vt(r[0].dot(r[e]),-1,1));f/=e,s[0].dot(a.crossVectors(r[0],r[e]))>0&&(f=-f);for(let g=1;g<=e;g++)r[g].applyMatrix4(l.makeRotationAxis(s[g],f*g)),o[g].crossVectors(s[g],r[g])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},fo=class extends Si{constructor(e=0,t=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(e,t=new Ae){let n=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+e*r,l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),d=l-this.aX,f=c-this.aY;l=d*h-f*u+this.aX,c=d*u+f*h+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},lc=class extends fo{constructor(e,t,n,s,r,o){super(e,t,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};np=new O,ip=new O,xu=new od,vu=new od,yu=new od,Cs=class extends Si{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new O){let n=t,s=this.points,r=s.length,o=(r-(this.closed?0:1))*e,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=s[(a-1)%r]:(ip.subVectors(s[0],s[1]).add(s[0]),c=ip);let u=s[a%r],d=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(np.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=np),this.curveType==="centripetal"||this.curveType==="chordal"){let f=this.curveType==="chordal"?.5:.25,g=Math.pow(c.distanceToSquared(u),f),b=Math.pow(u.distanceToSquared(d),f),m=Math.pow(d.distanceToSquared(h),f);b<1e-4&&(b=1),g<1e-4&&(g=b),m<1e-4&&(m=b),xu.initNonuniformCatmullRom(c.x,u.x,d.x,h.x,g,b,m),vu.initNonuniformCatmullRom(c.y,u.y,d.y,h.y,g,b,m),yu.initNonuniformCatmullRom(c.z,u.z,d.z,h.z,g,b,m)}else this.curveType==="catmullrom"&&(xu.initCatmullRom(c.x,u.x,d.x,h.x,this.tension),vu.initCatmullRom(c.y,u.y,d.y,h.y,this.tension),yu.initCatmullRom(c.z,u.z,d.z,h.z,this.tension));return n.set(xu.calc(l),vu.calc(l),yu.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new O().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};_a=class extends Si{constructor(e=new Ae,t=new Ae,n=new Ae,s=new Ae){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new Ae){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ra(e,s.x,r.x,o.x,a.x),ra(e,s.y,r.y,o.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},cc=class extends Si{constructor(e=new O,t=new O,n=new O,s=new O){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new O){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(ra(e,s.x,r.x,o.x,a.x),ra(e,s.y,r.y,o.y,a.y),ra(e,s.z,r.z,o.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},Ma=class extends Si{constructor(e=new Ae,t=new Ae){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Ae){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Ae){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},hc=class extends Si{constructor(e=new O,t=new O){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new O){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new O){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Sa=class extends Si{constructor(e=new Ae,t=new Ae,n=new Ae){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Ae){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(sa(e,s.x,r.x,o.x),sa(e,s.y,r.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ba=class extends Si{constructor(e=new O,t=new O,n=new O){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new O){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(sa(e,s.x,r.x,o.x),sa(e,s.y,r.y,o.y),sa(e,s.z,r.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Ea=class extends Si{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Ae){let n=t,s=this.points,r=(s.length-1)*e,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],c=s[o],h=s[o>s.length-2?s.length-1:o+1],u=s[o>s.length-3?s.length-1:o+2];return n.set(sp(a,l.x,c.x,h.x,u.x),sp(a,l.y,c.y,h.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new Ae().fromArray(s))}return this}},uc=Object.freeze({__proto__:null,ArcCurve:lc,CatmullRomCurve3:Cs,CubicBezierCurve:_a,CubicBezierCurve3:cc,EllipseCurve:fo,LineCurve:Ma,LineCurve3:hc,QuadraticBezierCurve:Sa,QuadraticBezierCurve3:ba,SplineCurve:Ea}),dc=class extends Si{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new uc[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let o=s[r]-n,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let s=0,r=this.curves;s<r.length;s++){let o=r[s],a=o.isEllipseCurve?e*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?e*o.points.length:e,l=o.getPoints(a);for(let c=0;c<l.length;c++){let h=l[c];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(new uc[s.type]().fromJSON(s))}return this.cacheLengths=null,this}},Ta=class extends dc{constructor(e){super(),this.type="Path",this.currentPoint=new Ae,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new Ma(this.currentPoint.clone(),new Ae(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){let r=new Sa(this.currentPoint.clone(),new Ae(e,t),new Ae(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,r,o){let a=new _a(this.currentPoint.clone(),new Ae(e,t),new Ae(n,s),new Ae(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),n=new Ea(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,r,o){let a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+a,t+l,n,s,r,o),this}absarc(e,t,n,s,r,o){return this.absellipse(e,t,n,n,s,r,o),this}ellipse(e,t,n,s,r,o,a,l){let c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+c,t+h,n,s,r,o,a,l),this}absellipse(e,t,n,s,r,o,a,l){let c=new fo(e,t,n,s,r,o,a,l);if(this.curves.length>0){let u=c.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(c);let h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Xi=class extends Ta{constructor(e){super(e),this.uuid=Ki(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(new Ta().fromJSON(s))}return this}};Pu=class{static triangulate(e,t,n=2){return bg(e,t,n)}},Qi=class i{static area(e){let t=e.length,n=0;for(let s=t-1,r=0;r<t;s=r++)n+=e[s].x*e[r].y-e[r].x*e[s].y;return n*.5}static isClockWise(e){return i.area(e)<0}static triangulateShape(e,t){let n=[],s=[],r=[];op(e),ap(n,e);let o=e.length;t.forEach(op);for(let l=0;l<t.length;l++)s.push(o),o+=t[l].length,ap(n,t[l]);let a=Pu.triangulate(n,s);for(let l=0;l<a.length;l+=3)r.push(a.slice(l,l+3));return r}};_r=class i extends jt{constructor(e=new Xi([new Ae(.5,.5),new Ae(-.5,.5),new Ae(-.5,-.5),new Ae(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,s=[],r=[];for(let a=0,l=e.length;a<l;a++){let c=e[a];o(c)}this.setAttribute("position",new Ut(s,3)),this.setAttribute("uv",new Ut(r,2)),this.computeVertexNormals();function o(a){let l=[],c=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,u=t.depth!==void 0?t.depth:1,d=t.bevelEnabled!==void 0?t.bevelEnabled:!0,f=t.bevelThickness!==void 0?t.bevelThickness:.2,g=t.bevelSize!==void 0?t.bevelSize:f-.1,b=t.bevelOffset!==void 0?t.bevelOffset:0,m=t.bevelSegments!==void 0?t.bevelSegments:3,p=t.extrudePath,v=t.UVGenerator!==void 0?t.UVGenerator:zg,_,M=!1,A,C,y,w;if(p){_=p.getSpacedPoints(h),M=!0,d=!1;let _e=p.isCatmullRomCurve3?p.closed:!1;A=p.computeFrenetFrames(h,_e),C=new O,y=new O,w=new O}d||(m=0,f=0,g=0,b=0);let F=a.extractPoints(c),S=F.shape,I=F.holes;if(!Qi.isClockWise(S)){S=S.reverse();for(let _e=0,se=I.length;_e<se;_e++){let x=I[_e];Qi.isClockWise(x)&&(I[_e]=x.reverse())}}function k(_e){let x=10000000000000001e-36,Ee=_e[0];for(let Y=1;Y<=_e.length;Y++){let ye=Y%_e.length,Le=_e[ye],Xe=Le.x-Ee.x,et=Le.y-Ee.y,Ge=Xe*Xe+et*et,W=Math.max(Math.abs(Le.x),Math.abs(Le.y),Math.abs(Ee.x),Math.abs(Ee.y)),gt=x*W*W;if(Ge<=gt){_e.splice(ye,1),Y--;continue}Ee=Le}}k(S),I.forEach(k);let N=I.length,V=S;for(let _e=0;_e<N;_e++){let se=I[_e];S=S.concat(se)}function J(_e,se,x){return se||Rt("ExtrudeGeometry: vec does not exist"),_e.clone().addScaledVector(se,x)}let Z=S.length;function ve(_e,se,x){let Ee,Y,ye,Le=_e.x-se.x,Xe=_e.y-se.y,et=x.x-_e.x,Ge=x.y-_e.y,W=Le*Le+Xe*Xe,gt=Le*Ge-Xe*et;if(Math.abs(gt)>Number.EPSILON){let tt=Math.sqrt(W),ct=Math.sqrt(et*et+Ge*Ge),Te=se.x-Xe/tt,wt=se.y+Le/tt,it=x.x-Ge/ct,$e=x.y+et/ct,B=((it-Te)*Ge-($e-wt)*et)/(Le*Ge-Xe*et);Ee=Te+Le*B-_e.x,Y=wt+Xe*B-_e.y;let T=Ee*Ee+Y*Y;if(T<=2)return new Ae(Ee,Y);ye=Math.sqrt(T/2)}else{let tt=!1;Le>Number.EPSILON?et>Number.EPSILON&&(tt=!0):Le<-Number.EPSILON?et<-Number.EPSILON&&(tt=!0):Math.sign(Xe)===Math.sign(Ge)&&(tt=!0),tt?(Ee=-Xe,Y=Le,ye=Math.sqrt(W)):(Ee=Le,Y=Xe,ye=Math.sqrt(W/2))}return new Ae(Ee/ye,Y/ye)}let j=[];for(let _e=0,se=V.length,x=se-1,Ee=_e+1;_e<se;_e++,x++,Ee++)x===se&&(x=0),Ee===se&&(Ee=0),j[_e]=ve(V[_e],V[x],V[Ee]);let fe=[],de,Se=j.concat();for(let _e=0,se=N;_e<se;_e++){let x=I[_e];de=[];for(let Ee=0,Y=x.length,ye=Y-1,Le=Ee+1;Ee<Y;Ee++,ye++,Le++)ye===Y&&(ye=0),Le===Y&&(Le=0),de[Ee]=ve(x[Ee],x[ye],x[Le]);fe.push(de),Se=Se.concat(de)}let Pe;if(m===0)Pe=Qi.triangulateShape(V,I);else{let _e=[],se=[];for(let x=0;x<m;x++){let Ee=x/m,Y=f*Math.cos(Ee*Math.PI/2),ye=g*Math.sin(Ee*Math.PI/2)+b;for(let Le=0,Xe=V.length;Le<Xe;Le++){let et=J(V[Le],j[Le],ye);ze(et.x,et.y,-Y),Ee===0&&_e.push(et)}for(let Le=0,Xe=N;Le<Xe;Le++){let et=I[Le];de=fe[Le];let Ge=[];for(let W=0,gt=et.length;W<gt;W++){let tt=J(et[W],de[W],ye);ze(tt.x,tt.y,-Y),Ee===0&&Ge.push(tt)}Ee===0&&se.push(Ge)}}Pe=Qi.triangulateShape(_e,se)}let pe=Pe.length,Ce=g+b;for(let _e=0;_e<Z;_e++){let se=d?J(S[_e],Se[_e],Ce):S[_e];M?(y.copy(A.normals[0]).multiplyScalar(se.x),C.copy(A.binormals[0]).multiplyScalar(se.y),w.copy(_[0]).add(y).add(C),ze(w.x,w.y,w.z)):ze(se.x,se.y,0)}for(let _e=1;_e<=h;_e++)for(let se=0;se<Z;se++){let x=d?J(S[se],Se[se],Ce):S[se];M?(y.copy(A.normals[_e]).multiplyScalar(x.x),C.copy(A.binormals[_e]).multiplyScalar(x.y),w.copy(_[_e]).add(y).add(C),ze(w.x,w.y,w.z)):ze(x.x,x.y,u/h*_e)}for(let _e=m-1;_e>=0;_e--){let se=_e/m,x=f*Math.cos(se*Math.PI/2),Ee=g*Math.sin(se*Math.PI/2)+b;for(let Y=0,ye=V.length;Y<ye;Y++){let Le=J(V[Y],j[Y],Ee);ze(Le.x,Le.y,u+x)}for(let Y=0,ye=I.length;Y<ye;Y++){let Le=I[Y];de=fe[Y];for(let Xe=0,et=Le.length;Xe<et;Xe++){let Ge=J(Le[Xe],de[Xe],Ee);M?ze(Ge.x,Ge.y+_[h-1].y,_[h-1].x+x):ze(Ge.x,Ge.y,u+x)}}}Oe(),Ne();function Oe(){let _e=s.length/3;if(d){let se=0,x=Z*se;for(let Ee=0;Ee<pe;Ee++){let Y=Pe[Ee];at(Y[2]+x,Y[1]+x,Y[0]+x)}se=h+m*2,x=Z*se;for(let Ee=0;Ee<pe;Ee++){let Y=Pe[Ee];at(Y[0]+x,Y[1]+x,Y[2]+x)}}else{for(let se=0;se<pe;se++){let x=Pe[se];at(x[2],x[1],x[0])}for(let se=0;se<pe;se++){let x=Pe[se];at(x[0]+Z*h,x[1]+Z*h,x[2]+Z*h)}}n.addGroup(_e,s.length/3-_e,0)}function Ne(){let _e=s.length/3,se=0;Re(V,se),se+=V.length;for(let x=0,Ee=I.length;x<Ee;x++){let Y=I[x];Re(Y,se),se+=Y.length}n.addGroup(_e,s.length/3-_e,1)}function Re(_e,se){let x=_e.length;for(;--x>=0;){let Ee=x,Y=x-1;Y<0&&(Y=_e.length-1);for(let ye=0,Le=h+m*2;ye<Le;ye++){let Xe=Z*ye,et=Z*(ye+1),Ge=se+Ee+Xe,W=se+Y+Xe,gt=se+Y+et,tt=se+Ee+et;qe(Ge,W,gt,tt)}}}function ze(_e,se,x){l.push(_e),l.push(se),l.push(x)}function at(_e,se,x){ut(_e),ut(se),ut(x);let Ee=s.length/3,Y=v.generateTopUV(n,s,Ee-3,Ee-2,Ee-1);je(Y[0]),je(Y[1]),je(Y[2])}function qe(_e,se,x,Ee){ut(_e),ut(se),ut(Ee),ut(se),ut(x),ut(Ee);let Y=s.length/3,ye=v.generateSideWallUV(n,s,Y-6,Y-3,Y-2,Y-1);je(ye[0]),je(ye[1]),je(ye[3]),je(ye[1]),je(ye[2]),je(ye[3])}function ut(_e){s.push(l[_e*3+0]),s.push(l[_e*3+1]),s.push(l[_e*3+2])}function je(_e){r.push(_e.x),r.push(_e.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return Hg(t,n,e)}static fromJSON(e,t){let n=[];for(let r=0,o=e.shapes.length;r<o;r++){let a=t[e.shapes[r]];n.push(a)}let s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new uc[s.type]().fromJSON(s)),new i(n,e.options)}},zg={generateTopUV:function(i,e,t,n,s){let r=e[t*3],o=e[t*3+1],a=e[n*3],l=e[n*3+1],c=e[s*3],h=e[s*3+1];return[new Ae(r,o),new Ae(a,l),new Ae(c,h)]},generateSideWallUV:function(i,e,t,n,s,r){let o=e[t*3],a=e[t*3+1],l=e[t*3+2],c=e[n*3],h=e[n*3+1],u=e[n*3+2],d=e[s*3],f=e[s*3+1],g=e[s*3+2],b=e[r*3],m=e[r*3+1],p=e[r*3+2];return Math.abs(a-h)<Math.abs(o-c)?[new Ae(o,1-l),new Ae(c,1-u),new Ae(d,1-g),new Ae(b,1-p)]:[new Ae(a,1-l),new Ae(h,1-u),new Ae(f,1-g),new Ae(m,1-p)]}};Mr=class i extends ac{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new i(e.radius,e.detail)}},$t=class i extends jt{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,o=t/2,a=Math.floor(n),l=Math.floor(s),c=a+1,h=l+1,u=e/a,d=t/l,f=[],g=[],b=[],m=[];for(let p=0;p<h;p++){let v=p*d-o;for(let _=0;_<c;_++){let M=_*u-r;g.push(M,-v,0),b.push(0,0,1),m.push(_/a),m.push(1-p/l)}}for(let p=0;p<l;p++)for(let v=0;v<a;v++){let _=v+c*p,M=v+c*(p+1),A=v+1+c*(p+1),C=v+1+c*p;f.push(_,M,C),f.push(M,A,C)}this.setIndex(f),this.setAttribute("position",new Ut(g,3)),this.setAttribute("normal",new Ut(b,3)),this.setAttribute("uv",new Ut(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}},mo=class i extends jt{constructor(e=new Xi([new Ae(0,.5),new Ae(-.5,-.5),new Ae(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};let n=[],s=[],r=[],o=[],a=0,l=0;if(Array.isArray(e)===!1)c(e);else for(let h=0;h<e.length;h++)c(e[h]),this.addGroup(a,l,h),a+=l,l=0;this.setIndex(n),this.setAttribute("position",new Ut(s,3)),this.setAttribute("normal",new Ut(r,3)),this.setAttribute("uv",new Ut(o,2));function c(h){let u=s.length/3,d=h.extractPoints(t),f=d.shape,g=d.holes;Qi.isClockWise(f)===!1&&(f=f.reverse());for(let m=0,p=g.length;m<p;m++){let v=g[m];Qi.isClockWise(v)===!0&&(g[m]=v.reverse())}let b=Qi.triangulateShape(f,g);for(let m=0,p=g.length;m<p;m++){let v=g[m];f=f.concat(v)}for(let m=0,p=f.length;m<p;m++){let v=f[m];s.push(v.x,v.y,0),r.push(0,0,1),o.push(v.x,v.y)}for(let m=0,p=b.length;m<p;m++){let v=b[m],_=v[0]+u,M=v[1]+u,A=v[2]+u;n.push(_,M,A),l+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes;return Gg(t,e)}static fromJSON(e,t){let n=[];for(let s=0,r=e.shapes.length;s<r;s++){let o=t[e.shapes[s]];n.push(o)}return new i(n,e.curveSegments)}};bn=class i extends jt{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let l=Math.min(o+a,Math.PI),c=0,h=[],u=new O,d=new O,f=[],g=[],b=[],m=[];for(let p=0;p<=n;p++){let v=[],_=p/n,M=o+_*a,A=e*Math.cos(M),C=Math.sqrt(e*e-A*A),y=0;p===0&&o===0?y=.5/t:p===n&&l===Math.PI&&(y=-.5/t);for(let w=0;w<=t;w++){let F=w/t,S=s+F*r;u.x=-C*Math.cos(S),u.y=A,u.z=C*Math.sin(S),g.push(u.x,u.y,u.z),d.copy(u).normalize(),b.push(d.x,d.y,d.z),m.push(F+y,1-_),v.push(c++)}h.push(v)}for(let p=0;p<n;p++)for(let v=0;v<t;v++){let _=h[p][v+1],M=h[p][v],A=h[p+1][v],C=h[p+1][v+1];(p!==0||o>0)&&f.push(_,M,C),(p!==n-1||l<Math.PI)&&f.push(M,A,C)}this.setIndex(f),this.setAttribute("position",new Ut(g,3)),this.setAttribute("normal",new Ut(b,3)),this.setAttribute("uv",new Ut(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}},Ps=class i extends jt{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,o=0,a=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:o,thetaLength:a},n=Math.floor(n),s=Math.floor(s);let l=[],c=[],h=[],u=[],d=new O,f=new O,g=new O;for(let b=0;b<=n;b++){let m=o+b/n*a;for(let p=0;p<=s;p++){let v=p/s*r;f.x=(e+t*Math.cos(m))*Math.cos(v),f.y=(e+t*Math.cos(m))*Math.sin(v),f.z=t*Math.sin(m),c.push(f.x,f.y,f.z),d.x=e*Math.cos(v),d.y=e*Math.sin(v),g.subVectors(f,d).normalize(),h.push(g.x,g.y,g.z),u.push(p/s),u.push(b/n)}}for(let b=1;b<=n;b++)for(let m=1;m<=s;m++){let p=(s+1)*b+m-1,v=(s+1)*(b-1)+m-1,_=(s+1)*(b-1)+m,M=(s+1)*b+m;l.push(p,v,M),l.push(v,_,M)}this.setIndex(l),this.setAttribute("position",new Ut(c,3)),this.setAttribute("normal",new Ut(h,3)),this.setAttribute("uv",new Ut(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}},er=class i extends jt{constructor(e=new ba(new O(-1,-1,0),new O(-1,1,0),new O(1,1,0)),t=64,n=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:s,closed:r};let o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new O,l=new O,c=new Ae,h=new O,u=[],d=[],f=[],g=[];b(),this.setIndex(g),this.setAttribute("position",new Ut(u,3)),this.setAttribute("normal",new Ut(d,3)),this.setAttribute("uv",new Ut(f,2));function b(){for(let _=0;_<t;_++)m(_);m(r===!1?t:0),v(),p()}function m(_){h=e.getPointAt(_/t,h);let M=o.normals[_],A=o.binormals[_];for(let C=0;C<=s;C++){let y=C/s*Math.PI*2,w=Math.sin(y),F=-Math.cos(y);l.x=F*M.x+w*A.x,l.y=F*M.y+w*A.y,l.z=F*M.z+w*A.z,l.normalize(),d.push(l.x,l.y,l.z),a.x=h.x+n*l.x,a.y=h.y+n*l.y,a.z=h.z+n*l.z,u.push(a.x,a.y,a.z)}}function p(){for(let _=1;_<=t;_++)for(let M=1;M<=s;M++){let A=(s+1)*(_-1)+(M-1),C=(s+1)*_+(M-1),y=(s+1)*_+M,w=(s+1)*(_-1)+M;g.push(A,C,w),g.push(C,y,w)}}function v(){for(let _=0;_<=t;_++)for(let M=0;M<=s;M++)c.x=_/t,c.y=M/s,f.push(c.x,c.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new i(new uc[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}};ii={clone:Cr,merge:ai},Wg=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Xg=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,fn=class extends ni{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Wg,this.fragmentShader=Xg,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Cr(e.uniforms),this.uniformsGroups=Vg(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new nt().setHex(s.value);break;case"v2":this.uniforms[n].value=new Ae().fromArray(s.value);break;case"v3":this.uniforms[n].value=new O().fromArray(s.value);break;case"v4":this.uniforms[n].value=new ln().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Dt().fromArray(s.value);break;case"m4":this.uniforms[n].value=new ht().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},go=class extends fn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},vn=class extends ni{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new nt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new nt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=wo,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new mi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},en=class extends vn{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Ae(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Vt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new nt(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new nt(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new nt(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return fr('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){fr('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},Ca=class extends ni{constructor(e){super(),this.isMeshNormalMaterial=!0,this.type="MeshNormalMaterial",this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=wo,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.flatShading=!1,this.setValues(e)}copy(e){return super.copy(e),this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.flatShading=e.flatShading,this}},Pa=class extends ni{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new nt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new nt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=wo,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new mi,this.combine=Tc,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},fc=class extends ni{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=zp,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},pc=class extends ni{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};rs=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<s)){for(let a=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=t[++n],e<s)break e}o=t.length;break t}if(!(e>=r)){let a=t[1];e<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){let a=n+o>>>1;e<t[a]?o=a:n=a+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},mc=class extends rs{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Eu,endingEnd:Eu}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,o=e+1,a=s[r],l=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case Tu:r=e,a=2*t-n;break;case wu:r=s.length-2,a=t+s[r]-s[r+1];break;default:r=e,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case Tu:o=e,l=2*n-t;break;case wu:o=1,l=n+s[1]-s[0];break;default:o=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-a),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,g=(n-t)/(s-t),b=g*g,m=b*g,p=-d*m+2*d*b-d*g,v=(1+d)*m+(-1.5-2*d)*b+(-.5+d)*g+1,_=(-1-f)*m+(1.5+f)*b+.5*g,M=f*m-f*b;for(let A=0;A!==a;++A)r[A]=p*o[h+A]+v*o[c+A]+_*o[l+A]+M*o[u+A];return r}},gc=class extends rs{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=(n-t)/(s-t),u=1-h;for(let d=0;d!==a;++d)r[d]=o[c+d]*u+o[l+d]*h;return r}},xc=class extends rs{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},vc=class extends rs{interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this.inTangents,u=this.outTangents;if(!h||!u){let g=(n-t)/(s-t),b=1-g;for(let m=0;m!==a;++m)r[m]=o[c+m]*b+o[l+m]*g;return r}let d=a*2,f=e-1;for(let g=0;g!==a;++g){let b=o[c+g],m=o[l+g],p=f*d+g*2,v=u[p],_=u[p+1],M=e*d+g*2,A=h[M],C=h[M+1],y=Zg(n,t,v,A,s);r[g]=sm(y,b,_,C,m)}return r}};xi=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=$s(t,this.TimeBufferType),this.values=$s(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:$s(e.times,Array),values:$s(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),ta(e.settings)&&(n.settings={inTangents:$s(e.settings.inTangents,Array),outTangents:$s(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new xc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new gc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new mc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new vc(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case pr:t=this.InterpolantFactoryMethodDiscrete;break;case mr:t=this.InterpolantFactoryMethodLinear;break;case ql:t=this.InterpolantFactoryMethodSmooth;break;case bu:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return yt("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return pr;case this.InterpolantFactoryMethodLinear:return mr;case this.InterpolantFactoryMethodSmooth:return ql;case this.InterpolantFactoryMethodBezier:return bu}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;ta(this.settings)&&(hp(this.settings.inTangents,e),hp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;ta(this.settings)&&(up(this.settings.inTangents,e),up(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Rt("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(Rt("KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){Rt("KeyframeTrack: Time is not a valid number.",this,a,l),e=!1;break}if(o!==null&&o>l){Rt("KeyframeTrack: Out of order keys.",this,a,l,o),e=!1;break}o=l}if(s!==void 0&&D0(s))for(let a=0,l=s.length;a!==l;++a){let c=s[a];if(isNaN(c)){Rt("KeyframeTrack: Value is not a valid number.",this,a,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===ql,r=e.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=e[a],h=e[a+1];if(c!==h&&(a!==1||c!==e[0]))if(s)l=!0;else{let u=a*n,d=u-n,f=u+n;for(let g=0;g!==n;++g){let b=t[u+g];if(b!==t[d+g]||b!==t[f+g]){l=!0;break}}}if(l){if(a!==o){e[o]=e[a];let u=a*n,d=o*n;for(let f=0;f!==n;++f)t[d+f]=t[u+f]}++o}}if(r>0){e[o]=e[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)t[l+c]=t[a+c];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,ta(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};xi.prototype.ValueTypeName="";xi.prototype.TimeBufferType=Float32Array;xi.prototype.ValueBufferType=Float32Array;xi.prototype.DefaultInterpolation=mr;Is=class extends xi{constructor(e,t,n){super(e,t,n)}};Is.prototype.ValueTypeName="bool";Is.prototype.ValueBufferType=Array;Is.prototype.DefaultInterpolation=pr;Is.prototype.InterpolantFactoryMethodLinear=void 0;Is.prototype.InterpolantFactoryMethodSmooth=void 0;Ia=class extends xi{constructor(e,t,n,s){super(e,t,n,s)}};Ia.prototype.ValueTypeName="color";Ls=class extends xi{constructor(e,t,n,s){super(e,t,n,s)}};Ls.prototype.ValueTypeName="number";yc=class extends rs{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-t)/(s-t),c=e*a;for(let h=c+a;c!==h;c+=4)Mn.slerpFlat(r,0,o,c-a,o,c,l);return r}},Ds=class extends xi{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new yc(this.times,this.values,this.getValueSize(),e)}};Ds.prototype.ValueTypeName="quaternion";Ds.prototype.InterpolantFactoryMethodSmooth=void 0;Ns=class extends xi{constructor(e,t,n){super(e,t,n)}};Ns.prototype.ValueTypeName="string";Ns.prototype.ValueBufferType=Array;Ns.prototype.DefaultInterpolation=pr;Ns.prototype.InterpolantFactoryMethodLinear=void 0;Ns.prototype.InterpolantFactoryMethodSmooth=void 0;tr=class extends xi{constructor(e,t,n,s){super(e,t,n,s)}};tr.prototype.ValueTypeName="vector";La=class{constructor(e="",t=-1,n=[],s=kp){this.name=e,this.tracks=n,this.duration=t,this.blendMode=s,this.uuid=Ki(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){let t=[],n=e.tracks,s=1/(e.fps||1);for(let o=0,a=n.length;o!==a;++o)t.push(Jg(n[o]).scale(s));let r=new this(e.name,e.duration,t,e.blendMode);return r.uuid=e.uuid,r.userData=JSON.parse(e.userData||"{}"),r}static toJSON(e){let t=[],n=e.tracks,s={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let r=0,o=n.length;r!==o;++r)t.push(xi.toJSON(n[r]));return s}static CreateFromMorphTargetSequence(e,t,n,s){let r=t.length,o=[];for(let a=0;a<r;a++){let l=[],c=[];l.push((a+r-1)%r,a,(a+1)%r),c.push(0,1,0);let h=qg(l);l=cp(l,1,h),c=cp(c,1,h),!s&&l[0]===0&&(l.push(r),c.push(c[0])),o.push(new Ls(".morphTargetInfluences["+t[a].name+"]",l,c).scale(1/n))}return new this(e,-1,o)}static findByName(e,t){let n=e;if(!Array.isArray(e)){let s=e;n=s.geometry&&s.geometry.animations||s.animations}for(let s=0;s<n.length;s++)if(n[s].name===t)return n[s];return null}static CreateClipsFromMorphTargetSequences(e,t,n){let s={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,l=e.length;a<l;a++){let c=e[a],h=c.name.match(r);if(h&&h.length>1){let u=h[1],d=s[u];d||(s[u]=d=[]),d.push(c)}}let o=[];for(let a in s)o.push(this.CreateFromMorphTargetSequence(a,s[a],t,n));return o}resetDuration(){let e=this.tracks,t=0;for(let n=0,s=e.length;n!==s;++n){let r=this.tracks[n];t=Math.max(t,r.times[r.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e=e&&this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){let e=[];for(let n=0;n<this.tracks.length;n++)e.push(this.tracks[n].clone());let t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}};es={enabled:!1,files:{},add:function(i,e){this.enabled!==!1&&(dp(i)||(this.files[i]=e))},get:function(i){if(this.enabled!==!1&&!dp(i))return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}};_c=class{constructor(e,t,n){let s=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){let u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=c.length;u<d;u+=2){let f=c[u],g=c[u+1];if(f.global&&(f.lastIndex=0),f.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},rm=new _c,os=class{constructor(e){this.manager=e!==void 0?e:rm,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};os.DEFAULT_MATERIAL_NAME="__DEFAULT";Ss={},Iu=class extends Error{constructor(e,t){super(e),this.response=t}},xo=class extends os{constructor(e){super(e),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=es.get(`file:${e}`);if(r!==void 0){this.manager.itemStart(e),setTimeout(()=>{t&&t(r),this.manager.itemEnd(e)},0);return}if(Ss[e]!==void 0){Ss[e].push({onLoad:t,onProgress:n,onError:s});return}Ss[e]=[],Ss[e].push({onLoad:t,onProgress:n,onError:s});let o=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),a=this.mimeType,l=this.responseType;fetch(o).then(c=>{if(c.status===200||c.status===0){if(c.status===0&&yt("FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||c.body===void 0||c.body.getReader===void 0)return c;let h=Ss[e],u=c.body.getReader(),d=c.headers.get("X-File-Size")||c.headers.get("Content-Length"),f=d?parseInt(d):0,g=f!==0,b=0,m=new ReadableStream({start(p){v();function v(){u.read().then(({done:_,value:M})=>{if(_)p.close();else{b+=M.byteLength;let A=new ProgressEvent("progress",{lengthComputable:g,loaded:b,total:f});for(let C=0,y=h.length;C<y;C++){let w=h[C];w.onProgress&&w.onProgress(A)}p.enqueue(M),v()}},_=>{p.error(_)})}}});return new Response(m)}else throw new Iu(`fetch for "${c.url}" responded with ${c.status}: ${c.statusText}`,c)}).then(c=>{switch(l){case"arraybuffer":return c.arrayBuffer();case"blob":return c.blob();case"document":return c.text().then(h=>new DOMParser().parseFromString(h,a));case"json":return c.json();default:if(a==="")return c.text();{let u=/charset="?([^;"\s]*)"?/i.exec(a),d=u&&u[1]?u[1].toLowerCase():void 0,f=new TextDecoder(d);return c.arrayBuffer().then(g=>f.decode(g))}}}).then(c=>{es.add(`file:${e}`,c);let h=Ss[e];delete Ss[e];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onLoad&&f.onLoad(c)}}).catch(c=>{let h=Ss[e];if(h===void 0)throw this.manager.itemError(e),c;delete Ss[e];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onError&&f.onError(c)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},jr=new WeakMap,Mc=class extends os{constructor(e){super(e)}load(e,t,n,s){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=es.get(`image:${e}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(e),setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);else{let u=jr.get(o);u===void 0&&(u=[],jr.set(o,u)),u.push({onLoad:t,onError:s})}return o}let a=ro("img");function l(){h(),t&&t(this);let u=jr.get(this)||[];for(let d=0;d<u.length;d++){let f=u[d];f.onLoad&&f.onLoad(this)}jr.delete(this),r.manager.itemEnd(e)}function c(u){h(),s&&s(u),es.remove(`image:${e}`);let d=jr.get(this)||[];for(let f=0;f<d.length;f++){let g=d[f];g.onError&&g.onError(u)}jr.delete(this),r.manager.itemError(e),r.manager.itemEnd(e)}function h(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),es.add(`image:${e}`,a),r.manager.itemStart(e),a.fetchPriority=this.priority,a.src=e,a}},Da=class extends os{constructor(e){super(e)}load(e,t,n,s){let r=new Kn,o=new Mc(this.manager);return o.setPriority(this.priority),o.setCache(this.cache),o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(e,function(a){r.image=a,r.needsUpdate=!0,t!==void 0&&t(r)},n,s),r}},Sr=class extends cn{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new nt(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Na=class extends Sr{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.groundColor=new nt(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},_u=new ht,fp=new O,pp=new O,vo=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ae(512,512),this.mapType=oi,this.map=null,this.mapPass=null,this.matrix=new ht,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Qs,this._frameExtents=new Ae(1,1),this._viewportCount=1,this._viewports=[new ln(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;fp.setFromMatrixPosition(e.matrixWorld),t.position.copy(fp),pp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(pp),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){_u.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(_u,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,o=s?s.z/r.x:1,a=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===so||e.reversedDepth?t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,1,0,0,0,0,1):t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,.5,.5,0,0,0,1),t.multiply(_u)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Wl=new O,Xl=new Mn,ji=new O,Ua=class extends cn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ht,this.projectionMatrix=new ht,this.projectionMatrixInverse=new ht,this.coordinateSystem=Ri,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Wl,Xl,ji),ji.x===1&&ji.y===1&&ji.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Wl,Xl,ji.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Wl,Xl,ji),ji.x===1&&ji.y===1&&ji.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Wl,Xl,ji.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Zs=new O,mp=new Ae,gp=new Ae,Hn=class extends Ua{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=gr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(na*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return gr*2*Math.atan(Math.tan(na*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Zs.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Zs.x,Zs.y).multiplyScalar(-e/Zs.z),Zs.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Zs.x,Zs.y).multiplyScalar(-e/Zs.z)}getViewSize(e,t){return this.getViewBounds(e,mp,gp),t.subVectors(gp,mp)}setViewOffset(e,t,n,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(na*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,t-=o.offsetY*n/c,s*=o.width/l,n*=o.height/c}let a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Lu=class extends vo{constructor(){super(new Hn(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=gr*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},Us=class extends Sr{constructor(e,t,n=0,s=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.target=new cn,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new Lu}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},Du=class extends vo{constructor(){super(new Hn(90,1,.5,500)),this.isPointLightShadow=!0}},En=class extends Sr{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new Du}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},Fs=class extends Ua{constructor(e=-1,t=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,o=n+e,a=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Nu=class extends vo{constructor(){super(new Fs(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},nr=class extends Sr{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.target=new cn,this.shadow=new Nu}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},Os=class{static extractUrlBase(e){let t=e.lastIndexOf("/");return t===-1?"./":e.slice(0,t+1)}static resolveURL(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}},Mu=new WeakMap,Fa=class extends os{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&yt("ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&yt("ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=es.get(`image-bitmap:${e}`);if(o!==void 0){if(r.manager.itemStart(e),o.then){o.then(c=>{Mu.has(o)===!0?(s&&s(Mu.get(o)),r.manager.itemError(e),r.manager.itemEnd(e)):(t&&t(c),r.manager.itemEnd(e))});return}setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);return}let a={};a.credentials=this.withCredentials||this.crossOrigin!=="anonymous"?"include":"same-origin",a.headers=this.requestHeader,a.priority=this.priority,a.cache=this.cache,a.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let l=fetch(e,a).then(function(c){return c.blob()}).then(function(c){return createImageBitmap(c,Object.assign({},r.options,{colorSpaceConversion:"none"}))}).then(function(c){return es.add(`image-bitmap:${e}`,c),t&&t(c),r.manager.itemEnd(e),c}).catch(function(c){s&&s(c),Mu.set(l,c),es.remove(`image-bitmap:${e}`),r.manager.itemError(e),r.manager.itemEnd(e)});es.add(`image-bitmap:${e}`,l),r.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},Qr=-90,eo=1,yo=class extends cn{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Hn(Qr,eo,e,t);s.layers=this.layers,this.add(s);let r=new Hn(Qr,eo,e,t);r.layers=this.layers,this.add(r);let o=new Hn(Qr,eo,e,t);o.layers=this.layers,this.add(o);let a=new Hn(Qr,eo,e,t);a.layers=this.layers,this.add(a);let l=new Hn(Qr,eo,e,t);l.layers=this.layers,this.add(l);let c=new Hn(Qr,eo,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,o,a,l]=t;for(let c of t)this.remove(c);if(e===Ri)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===so)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,h]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;let b=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let m=!1;e.isWebGLRenderer===!0?m=e.state.buffers.depth.getReversed():m=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,2,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,3,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=b,e.setRenderTarget(n,5,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,d,f),e.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},Sc=class extends Hn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},Oa=class{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=jg.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}};ld="\\[\\]\\.:\\/",Qg=new RegExp("["+ld+"]","g"),cd="[^"+ld+"]",ex="[^"+ld.replace("\\.","")+"]",tx=/((?:WC+[\/:])*)/.source.replace("WC",cd),nx=/(WCOD+)?/.source.replace("WCOD",ex),ix=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",cd),sx=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",cd),rx=new RegExp("^"+tx+nx+ix+sx+"$"),ox=["material","materials","bones","map"],Uu=class{constructor(e,t,n){let s=n||xn.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},xn=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(Qg,"")}static parseTrackName(e){let t=rx.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);ox.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===t||a.uuid===t)return a;let l=n(a.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){yt("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){Rt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Rt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Rt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Rt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Rt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){Rt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){Rt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let o=e[s];if(o===void 0){let c=t.nodeName;Rt("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){Rt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Rt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};xn.Composite=Uu;xn.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};xn.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};xn.prototype.GetterByBindingType=[xn.prototype._getValue_direct,xn.prototype._getValue_array,xn.prototype._getValue_arrayElement,xn.prototype._getValue_toArray];xn.prototype.SetterByBindingTypeAndVersioning=[[xn.prototype._setValue_direct,xn.prototype._setValue_direct_setNeedsUpdate,xn.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[xn.prototype._setValue_array,xn.prototype._setValue_array_setNeedsUpdate,xn.prototype._setValue_array_setMatrixWorldNeedsUpdate],[xn.prototype._setValue_arrayElement,xn.prototype._setValue_arrayElement_setNeedsUpdate,xn.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[xn.prototype._setValue_fromArray,xn.prototype._setValue_fromArray_setNeedsUpdate,xn.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];CM=new Float32Array(1),xp=new ht,br=class{constructor(e,t,n=0,s=1/0){this.ray=new js(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new lo,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Rt("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return xp.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(xp),this}intersectObject(e,t=!0,n=[]){return Fu(e,this,n,t),n.sort(vp),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)Fu(e[s],this,n,t);return n.sort(vp),n}};Ou=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:bc}}));typeof window<"u"&&(window.__THREE__?yt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=bc)});function Am(){let i=null,e=!1,t=null,n=null;function s(r,o){n=i.requestAnimationFrame(s),t(r,o)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function lx(i){let e=new WeakMap;function t(a,l){let c=a.array,h=a.usage,u=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,h),a.onUploadCallback();let f;if(c instanceof Float32Array)f=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)f=i.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)f=i.SHORT;else if(c instanceof Uint32Array)f=i.UNSIGNED_INT;else if(c instanceof Int32Array)f=i.INT;else if(c instanceof Int8Array)f=i.BYTE;else if(c instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:f,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,l,c){let h=l.array,u=l.updateRanges;if(i.bindBuffer(c,a),u.length===0)i.bufferSubData(c,0,h);else{u.sort((f,g)=>f.start-g.start);let d=0;for(let f=1;f<u.length;f++){let g=u[d],b=u[f];b.start<=g.start+g.count+1?g.count=Math.max(g.count,b.start+b.count-g.start):(++d,u[d]=b)}u.length=d+1;for(let f=0,g=u.length;f<g;f++){let b=u[f];i.bufferSubData(c,b.start*h.BYTES_PER_ELEMENT,h,b.start,b.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=e.get(a);l&&(i.deleteBuffer(l.buffer),e.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=e.get(a);(!h||h.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let c=e.get(a);if(c===void 0)e.set(a,t(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}function Vy(i,e,t,n,s,r){let o=new nt(0),a=s===!0?0:1,l,c,h=null,u=0,d=null;function f(v){let _=v.isScene===!0?v.background:null;if(_&&_.isTexture){let M=v.backgroundBlurriness>0;_=e.get(_,M)}return _}function g(v){let _=!1,M=f(v);M===null?m(o,a):M&&M.isColor&&(m(M,1),_=!0);let A=i.xr.getEnvironmentBlendMode();A==="additive"?t.buffers.color.setClear(0,0,0,1,r):A==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||_)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function b(v,_){let M=f(_);M&&M.isCubeTexture?(c===void 0&&(c=new xe(new _t(1,1,1),new fn({name:"BackgroundCubeMaterial",uniforms:Cr(hs.backgroundCube.uniforms),vertexShader:hs.backgroundCube.vertexShader,fragmentShader:hs.backgroundCube.fragmentShader,side:Dn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(A,C,y){this.matrixWorld.copyPosition(y.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=M,c.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(Gy.makeRotationFromEuler(_.backgroundRotation)).transpose(),M.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Rm),c.material.toneMapped=kt.getTransfer(M.colorSpace)!==rn,(h!==M||u!==M.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,h=M,u=M.version,d=i.toneMapping),c.layers.enableAll(),v.unshift(c,c.geometry,c.material,0,0,null)):M&&M.isTexture&&(l===void 0&&(l=new xe(new $t(2,2),new fn({name:"BackgroundMaterial",uniforms:Cr(hs.background.uniforms),vertexShader:hs.background.vertexShader,fragmentShader:hs.background.fragmentShader,side:as,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=M,l.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,l.material.toneMapped=kt.getTransfer(M.colorSpace)!==rn,M.matrixAutoUpdate===!0&&M.updateMatrix(),l.material.uniforms.uvTransform.value.copy(M.matrix),(h!==M||u!==M.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,h=M,u=M.version,d=i.toneMapping),l.layers.enableAll(),v.unshift(l,l.geometry,l.material,0,0,null))}function m(v,_){v.getRGB(ph,ad(i)),t.buffers.color.setClear(ph.r,ph.g,ph.b,_,r)}function p(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return o},setClearColor:function(v,_=1){o.set(v),a=_,m(o,a)},getClearAlpha:function(){return a},setClearAlpha:function(v){a=v,m(o,a)},render:g,addToRenderList:b,dispose:p}}function Wy(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,o=!1;function a(I,R,k,N,V){let J=!1,Z=u(I,N,k,R);r!==Z&&(r=Z,c(r.object)),J=f(I,N,k,V),J&&g(I,N,k,V),V!==null&&e.update(V,i.ELEMENT_ARRAY_BUFFER),(J||o)&&(o=!1,M(I,R,k,N),V!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(V).buffer))}function l(){return i.createVertexArray()}function c(I){return i.bindVertexArray(I)}function h(I){return i.deleteVertexArray(I)}function u(I,R,k,N){let V=N.wireframe===!0,J=n[R.id];J===void 0&&(J={},n[R.id]=J);let Z=I.isInstancedMesh===!0?I.id:0,ve=J[Z];ve===void 0&&(ve={},J[Z]=ve);let j=ve[k.id];j===void 0&&(j={},ve[k.id]=j);let fe=j[V];return fe===void 0&&(fe=d(l()),j[V]=fe),fe}function d(I){let R=[],k=[],N=[];for(let V=0;V<t;V++)R[V]=0,k[V]=0,N[V]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:R,enabledAttributes:k,attributeDivisors:N,object:I,attributes:{},index:null}}function f(I,R,k,N){let V=r.attributes,J=R.attributes,Z=0,ve=k.getAttributes();for(let j in ve)if(ve[j].location>=0){let de=V[j],Se=J[j];if(Se===void 0&&(j==="instanceMatrix"&&I.instanceMatrix&&(Se=I.instanceMatrix),j==="instanceColor"&&I.instanceColor&&(Se=I.instanceColor)),de===void 0||de.attribute!==Se||Se&&de.data!==Se.data)return!0;Z++}return r.attributesNum!==Z||r.index!==N}function g(I,R,k,N){let V={},J=R.attributes,Z=0,ve=k.getAttributes();for(let j in ve)if(ve[j].location>=0){let de=J[j];de===void 0&&(j==="instanceMatrix"&&I.instanceMatrix&&(de=I.instanceMatrix),j==="instanceColor"&&I.instanceColor&&(de=I.instanceColor));let Se={};Se.attribute=de,de&&de.data&&(Se.data=de.data),V[j]=Se,Z++}r.attributes=V,r.attributesNum=Z,r.index=N}function b(){let I=r.newAttributes;for(let R=0,k=I.length;R<k;R++)I[R]=0}function m(I){p(I,0)}function p(I,R){let k=r.newAttributes,N=r.enabledAttributes,V=r.attributeDivisors;k[I]=1,N[I]===0&&(i.enableVertexAttribArray(I),N[I]=1),V[I]!==R&&(i.vertexAttribDivisor(I,R),V[I]=R)}function v(){let I=r.newAttributes,R=r.enabledAttributes;for(let k=0,N=R.length;k<N;k++)R[k]!==I[k]&&(i.disableVertexAttribArray(k),R[k]=0)}function _(I,R,k,N,V,J,Z){Z===!0?i.vertexAttribIPointer(I,R,k,V,J):i.vertexAttribPointer(I,R,k,N,V,J)}function M(I,R,k,N){b();let V=N.attributes,J=k.getAttributes(),Z=R.defaultAttributeValues;for(let ve in J){let j=J[ve];if(j.location>=0){let fe=V[ve];if(fe===void 0&&(ve==="instanceMatrix"&&I.instanceMatrix&&(fe=I.instanceMatrix),ve==="instanceColor"&&I.instanceColor&&(fe=I.instanceColor)),fe!==void 0){let de=fe.normalized,Se=fe.itemSize,Pe=e.get(fe);if(Pe===void 0)continue;let pe=Pe.buffer,Ce=Pe.type,Oe=Pe.bytesPerElement,Ne=Ce===i.INT||Ce===i.UNSIGNED_INT||fe.gpuType===Cc;if(fe.isInterleavedBufferAttribute){let Re=fe.data,ze=Re.isInterleavedBuffer===!0?Re.stride:Re.itemSize,at=fe.offset;if(Re.isInstancedInterleavedBuffer||Re.isInstancedBufferAttribute){for(let qe=0;qe<j.locationSize;qe++)p(j.location+qe,Re.meshPerAttribute);I.isInstancedMesh!==!0&&N._maxInstanceCount===void 0&&(N._maxInstanceCount=Re.meshPerAttribute*Re.count)}else for(let qe=0;qe<j.locationSize;qe++)m(j.location+qe);i.bindBuffer(i.ARRAY_BUFFER,pe);for(let qe=0;qe<j.locationSize;qe++)_(j.location+qe,Se/j.locationSize,Ce,de,ze*Oe,(at+Se/j.locationSize*qe)*Oe,Ne)}else{if(fe.isInstancedBufferAttribute){for(let Re=0;Re<j.locationSize;Re++)p(j.location+Re,fe.meshPerAttribute);I.isInstancedMesh!==!0&&N._maxInstanceCount===void 0&&(N._maxInstanceCount=fe.meshPerAttribute*fe.count)}else for(let Re=0;Re<j.locationSize;Re++)m(j.location+Re);i.bindBuffer(i.ARRAY_BUFFER,pe);for(let Re=0;Re<j.locationSize;Re++)_(j.location+Re,Se/j.locationSize,Ce,de,Se*Oe,Se/j.locationSize*Re*Oe,Ne)}}else if(Z!==void 0){let de=Z[ve];if(de!==void 0)switch(de.length){case 2:i.vertexAttrib2fv(j.location,de);break;case 3:i.vertexAttrib3fv(j.location,de);break;case 4:i.vertexAttrib4fv(j.location,de);break;default:i.vertexAttrib1fv(j.location,de)}}}}v()}function A(){F();for(let I in n){let R=n[I];for(let k in R){let N=R[k];for(let V in N){let J=N[V];for(let Z in J)h(J[Z].object),delete J[Z];delete N[V]}}delete n[I]}}function C(I){if(n[I.id]===void 0)return;let R=n[I.id];for(let k in R){let N=R[k];for(let V in N){let J=N[V];for(let Z in J)h(J[Z].object),delete J[Z];delete N[V]}}delete n[I.id]}function y(I){for(let R in n){let k=n[R];for(let N in k){let V=k[N];if(V[I.id]===void 0)continue;let J=V[I.id];for(let Z in J)h(J[Z].object),delete J[Z];delete V[I.id]}}}function w(I){for(let R in n){let k=n[R],N=I.isInstancedMesh===!0?I.id:0,V=k[N];if(V!==void 0){for(let J in V){let Z=V[J];for(let ve in Z)h(Z[ve].object),delete Z[ve];delete V[J]}delete k[N],Object.keys(k).length===0&&delete n[R]}}}function F(){S(),o=!0,r!==s&&(r=s,c(r.object))}function S(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:F,resetDefaultState:S,dispose:A,releaseStatesOfGeometry:C,releaseStatesOfObject:w,releaseStatesOfProgram:y,initAttributes:b,enableAttribute:m,disableUnusedAttributes:v}}function Xy(i,e,t){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),t.update(c,n,1)}function o(l,c,h){h!==0&&(i.drawArraysInstanced(n,l,c,h),t.update(c,n,h))}function a(l,c,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let d=0;for(let f=0;f<h;f++)d+=c[f];t.update(d,n,1)}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a}function qy(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let y=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(y.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(y){return!(y!==vi&&n.convert(y)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(y){let w=y===kn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(y!==oi&&y!==bi&&!w&&n.convert(y)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(y){if(y==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";y="mediump"}return y==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(yt("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let u=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),d=t.logarithmicDepthBuffer===!0&&u===!1;t.reversedDepthBuffer===!0&&u===!1&&yt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&u===!0&&yt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),b=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),v=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),_=i.getParameter(i.MAX_VARYING_VECTORS),M=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),A=i.getParameter(i.MAX_SAMPLES),C=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:u,maxTextures:f,maxVertexTextures:g,maxTextureSize:b,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:v,maxVaryings:_,maxFragmentUniforms:M,maxSamples:A,samples:C}}function Yy(i){let e=this,t=null,n=0,s=!1,r=!1,o=new Hi,a=new Dt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){let f=u.length!==0||d||n!==0||s;return s=d,n=u.length,f},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){t=h(u,d,0)},this.setState=function(u,d,f){let g=u.clippingPlanes,b=u.clipIntersection,m=u.clipShadows,p=i.get(u);if(!s||g===null||g.length===0||r&&!m)r?h(null):c();else{let v=r?0:n,_=v*4,M=p.clippingState||null;l.value=M,M=h(g,d,_,f);for(let A=0;A!==_;++A)M[A]=t[A];p.clippingState=M,this.numIntersection=b?this.numPlanes:0,this.numPlanes+=v}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(u,d,f,g){let b=u!==null?u.length:0,m=null;if(b!==0){if(m=l.value,g!==!0||m===null){let p=f+b*4,v=d.matrixWorldInverse;a.getNormalMatrix(v),(m===null||m.length<p)&&(m=new Float32Array(p));for(let _=0,M=f;_!==b;++_,M+=4)o.copy(u[_]).applyMatrix4(v,a),o.normal.toArray(m,M),m[M+3]=o.constant}l.value=m,l.needsUpdate=!0}return e.numPlanes=b,e.numIntersection=0,m}}function am(i,e,t){return new tl(i,{minFilter:Li,generateMipmaps:e,type:kn,colorSpace:ui,depthBuffer:t})}function nl(i,e,t){return new fn({name:i,uniforms:e,vertexShader:zt.cube_vert,fragmentShader:t,side:Dn,blending:ti,depthTest:!1,depthWrite:!1})}function Qy(){return nl("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Cm}u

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
	`)}function e_(){return nl("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Pm}},`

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
	`)}function t_(){return nl("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Zy}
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
	`)}function lm(){return nl("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function cm(){return nl("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function n_(i){let e=new WeakMap,t=new WeakMap,n=null;function s(d,f=!1){return d==null?null:f?o(d):r(d)}function r(d){if(d&&d.isTexture){let f=d.mapping;if(f===wc||f===Ac)if(e.has(d)){let g=e.get(d).texture;return a(g,d.mapping)}else{let g=d.image;if(g&&g.height>0){let b=new tl(g.height);return b.fromEquirectangularTexture(i,d),e.set(d,b),d.addEventListener("dispose",c),a(b.texture,d.mapping)}else return null}}return d}function o(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let f=d.mapping,g=f===wc||f===Ac,b=f===Ar||f===So;if(g||b){let m=t.get(d),p=m!==void 0?m.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==p)return n===null&&(n=new Ro(i)),m=g?n.fromEquirectangular(d,m):n.fromCubemap(d,m),m.texture.pmremVersion=d.pmremVersion,t.set(d,m),m.texture;if(m!==void 0)return m.texture;{let v=d.image;return g&&v&&v.height>0||b&&v&&l(v)?(n===null&&(n=new Ro(i)),m=g?n.fromEquirectangular(d):n.fromCubemap(d),m.texture.pmremVersion=d.pmremVersion,t.set(d,m),d.addEventListener("dispose",h),m.texture):null}}}return d}function a(d,f){return f===wc?d.mapping=Ar:f===Ac&&(d.mapping=So),d}function l(d){let f=0,g=6;for(let b=0;b<g;b++)d[b]!==void 0&&f++;return f===g}function c(d){let f=d.target;f.removeEventListener("dispose",c);let g=e.get(f);g!==void 0&&(e.delete(f),g.dispose())}function h(d){let f=d.target;f.removeEventListener("dispose",h);let g=t.get(f);g!==void 0&&(t.delete(f),g.dispose())}function u(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:u}}function i_(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&fr("WebGLRenderer: "+n+" extension not supported."),s}}}function s_(i,e,t,n){let s={},r=new WeakMap,o=new FinalizationRegistry(g=>delete s[g]);function a(g){l(g.target)}function l(g){g.index!==null&&e.remove(g.index);for(let m in g.attributes)e.remove(g.attributes[m]);g.removeEventListener("dispose",a),delete s[g.id],o.unregister(g);let b=r.get(g);b&&(e.remove(b),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,t.memory.geometries--}function c(g,b){return s[b.id]!==void 0||(b.addEventListener("dispose",a),s[b.id]=new WeakRef(b),o.register(b,b.id,b),t.memory.geometries++),b}function h(g){let b=g.attributes;for(let m in b)e.update(b[m],i.ARRAY_BUFFER)}function u(g){let b=g.index,m=g.attributes.position,p=0;if(m===void 0)return;let v=b!==null?b.array.length:m.array.length/3-1,_=m.count>=65535?ua:ha,M=new _(Math.ceil(v/3)*6,1),A=M.array;if(b!==null){let y=b.array;p=b.version;for(let w=0,F=0;w<v;w+=3){let S=y[w+0],I=y[w+1],R=y[w+2];A[F++]=S,A[F++]=I,A[F++]=I,A[F++]=R,A[F++]=R,A[F++]=S}}else{p=m.version;for(let y=0,w=0;y<v;y+=3){let F=y+0,S=y+1,I=y+2;A[w++]=F,A[w++]=S,A[w++]=S,A[w++]=I,A[w++]=I,A[w++]=F}}M.version=p;let C=r.get(g);C&&e.remove(C),r.set(g,M)}function d(g){let b=r.get(g);if(b){let m=g.index;m!==null&&b.version<m.version&&u(g)}else u(g);return r.get(g)}function f(){for(let g in s){let b=s[g].deref();b!==void 0&&l(b)}}return{get:c,update:h,getWireframeAttribute:d,dispose:f}}function r_(i,e,t){let n;function s(u){n=u}let r,o;function a(u){r=u.type,o=u.bytesPerElement}function l(u,d){i.drawElements(n,d,r,u*o),t.update(d,n,1)}function c(u,d,f){f!==0&&(i.drawElementsInstanced(n,d,r,u*o,f),t.update(d,n,f))}function h(u,d,f){if(f===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,u,0,f);let b=0;for(let m=0;m<f;m++)b+=d[m];t.update(b,n,1)}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function o_(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(t.calls++,o){case i.TRIANGLES:t.triangles+=a*(r/3);break;case i.LINES:t.lines+=a*(r/2);break;case i.LINE_STRIP:t.lines+=a*(r-1);break;case i.LINE_LOOP:t.lines+=a*r;break;case i.POINTS:t.points+=a*r;break;default:Rt("WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function a_(i,e,t){let n=new WeakMap,s=new ln;function r(o,a,l){let c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0,d=n.get(a);if(d===void 0||d.count!==u){let F=function(){y.dispose(),n.delete(a),a.removeEventListener("dispose",F)};d!==void 0&&d.texture.dispose();let f=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,b=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],v=a.morphAttributes.color||[],_=0;f===!0&&(_=1),g===!0&&(_=2),b===!0&&(_=3);let M=a.attributes.position.count*_,A=1;M>e.maxTextureSize&&(A=Math.ceil(M/e.maxTextureSize),M=e.maxTextureSize);let C=new Float32Array(M*A*4*u),y=new la(C,M,A,u);y.type=bi,y.needsUpdate=!0;let w=_*4;for(let S=0;S<u;S++){let I=m[S],R=p[S],k=v[S],N=M*A*4*S;for(let V=0;V<I.count;V++){let J=V*w;f===!0&&(s.fromBufferAttribute(I,V),C[N+J+0]=s.x,C[N+J+1]=s.y,C[N+J+2]=s.z,C[N+J+3]=0),g===!0&&(s.fromBufferAttribute(R,V),C[N+J+4]=s.x,C[N+J+5]=s.y,C[N+J+6]=s.z,C[N+J+7]=0),b===!0&&(s.fromBufferAttribute(k,V),C[N+J+8]=s.x,C[N+J+9]=s.y,C[N+J+10]=s.z,C[N+J+11]=k.itemSize===4?s.w:1)}}d={count:u,texture:y,size:new Ae(M,A)},n.set(a,d),a.addEventListener("dispose",F)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,t);else{let f=0;for(let b=0;b<c.length;b++)f+=c[b];let g=a.morphTargetsRelative?1:1-f;l.getUniforms().setValue(i,"morphTargetBaseInfluence",g),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function l_(i,e,t,n,s){let r=new WeakMap;function o(c){let h=s.render.frame,u=c.geometry,d=e.get(c,u);if(r.get(d)!==h&&(e.update(d),r.set(d,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let f=c.skeleton;r.get(f)!==h&&(f.update(),r.set(f,h))}return d}function a(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:o,dispose:a}}function h_(i,e,t,n,s,r){let o=new Sn(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),a=null,l=null,c=null,h=new jt;h.setAttribute("position",new Ut([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Ut([0,2,0,0,2,0],2));let u=new go({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),d=new xe(h,u),f=new Fs(-1,1,1,-1,0,1),g=null,b=null,m=!1,p,v=null,_=[],M=!1;this.setSize=function(A,C){o.setSize(A,C),a!==null&&a.setSize(A,C),l!==null&&l.setSize(A,C);for(let y=0;y<_.length;y++){let w=_[y];w.setSize&&w.setSize(A,C)}},this.setEffects=function(A){_=A,M=_.length>0&&_[0].isRenderPass===!0;let C=o.width,y=o.height;_.length>0&&a===null&&(a=new Sn(C,y,{type:kn,depthBuffer:!1,stencilBuffer:!1}),l=new Sn(C,y,{type:kn,depthBuffer:!1,stencilBuffer:!1}));let w=s===!0&&_.some(F=>F.needsDepthTexture===!0);w!==(o.depthTexture!==null)&&(w===!0&&c===null&&(c=new Wi(C,y),r===!0&&(c.format=Yi,c.type=Bs)),o.dispose(),o.depthTexture=w?c:null,o.resolveDepthBuffer=w,o.storeMultisampledDepthBuffer=w);for(let F=0;F<_.length;F++){let S=_[F];S.setSize&&S.setSize(C,y),w&&S.needsDepthTexture===!0&&S.setDepthTexture&&S.setDepthTexture(c)}},this.begin=function(A,C){if(m||A.toneMapping===ls&&_.length===0)return!1;if(v=C,C!==null){let y=C.width,w=C.height;(o.width!==y||o.height!==w)&&this.setSize(y,w)}return M===!1&&A.setRenderTarget(o),p=A.toneMapping,A.toneMapping=ls,!0},this.hasRenderPass=function(){return M},this.end=function(A,C){A.toneMapping=p,m=!0;let y=o,w=a;for(let F=0;F<_.length;F++){let S=_[F];S.enabled!==!1&&(S.render(A,w,y,C),S.needsSwap!==!1&&(y=w,w=w===a?l:a))}if(g!==A.outputColorSpace||b!==A.toneMapping){g=A.outputColorSpace,b=A.toneMapping,u.defines={},kt.getTransfer(g)===rn&&(u.defines.SRGB_TRANSFER="");let F=c_[b];F&&(u.defines[F]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=y.texture,A.setRenderTarget(v),A.render(d,f),v=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){o.dispose(),a!==null&&a.dispose(),l!==null&&l.dispose(),h.dispose(),u.dispose()}}function Co(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=hm[s];if(r===void 0&&(r=new Float32Array(s),hm[s]=r),e!==0){n.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,i[o].toArray(r,a)}return r}function $n(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Jn(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function xh(i,e){let t=um[e];t===void 0&&(t=new Int32Array(e),um[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function u_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function d_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if($n(t,e))return;i.uniform2fv(this.addr,e),Jn(t,e)}}function f_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if($n(t,e))return;i.uniform3fv(this.addr,e),Jn(t,e)}}function p_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if($n(t,e))return;i.uniform4fv(this.addr,e),Jn(t,e)}}function m_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if($n(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Jn(t,e)}else{if($n(t,n))return;pm.set(n),i.uniformMatrix2fv(this.addr,!1,pm),Jn(t,n)}}function g_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if($n(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Jn(t,e)}else{if($n(t,n))return;fm.set(n),i.uniformMatrix3fv(this.addr,!1,fm),Jn(t,n)}}function x_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if($n(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Jn(t,e)}else{if($n(t,n))return;dm.set(n),i.uniformMatrix4fv(this.addr,!1,dm),Jn(t,n)}}function v_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function y_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if($n(t,e))return;i.uniform2iv(this.addr,e),Jn(t,e)}}function __(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if($n(t,e))return;i.uniform3iv(this.addr,e),Jn(t,e)}}function M_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if($n(t,e))return;i.uniform4iv(this.addr,e),Jn(t,e)}}function S_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function b_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if($n(t,e))return;i.uniform2uiv(this.addr,e),Jn(t,e)}}function E_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if($n(t,e))return;i.uniform3uiv(this.addr,e),Jn(t,e)}}function T_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if($n(t,e))return;i.uniform4uiv(this.addr,e),Jn(t,e)}}function vh(i){return i.version===0&&(i.compareFunction=Qu,i.needsUpdate=!0),i}function w_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=vh(Lm):r=Im,t.setTexture2D(e||r,s)}function A_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||Um,s)}function R_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=vh(Dm):r=Fm,t.setTextureCube(e||r,s)}function C_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||Nm,s)}function P_(i){switch(i){case 5126:return u_;case 35664:return d_;case 35665:return f_;case 35666:return p_;case 35674:return m_;case 35675:return g_;case 35676:return x_;case 5124:case 35670:return v_;case 35667:case 35671:return y_;case 35668:case 35672:return __;case 35669:case 35673:return M_;case 5125:return S_;case 36294:return b_;case 36295:return E_;case 36296:return T_;case 35678:case 36198:case 36298:case 36306:case 35682:return w_;case 35679:case 36299:case 36307:return A_;case 35680:case 36300:case 36308:case 36293:return R_;case 36289:case 36303:case 36311:case 36292:return C_}}function I_(i,e){i.uniform1fv(this.addr,e)}function L_(i,e){let t=Co(e,this.size,2);i.uniform2fv(this.addr,t)}function D_(i,e){let t=Co(e,this.size,3);i.uniform3fv(this.addr,t)}function N_(i,e){let t=Co(e,this.size,4);i.uniform4fv(this.addr,t)}function U_(i,e){let t=Co(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function F_(i,e){let t=Co(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function O_(i,e){let t=Co(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function B_(i,e){i.uniform1iv(this.addr,e)}function k_(i,e){i.uniform2iv(this.addr,e)}function z_(i,e){i.uniform3iv(this.addr,e)}function H_(i,e){i.uniform4iv(this.addr,e)}function G_(i,e){i.uniform1uiv(this.addr,e)}function V_(i,e){i.uniform2uiv(this.addr,e)}function W_(i,e){i.uniform3uiv(this.addr,e)}function X_(i,e){i.uniform4uiv(this.addr,e)}function q_(i,e,t){let n=this.cache,s=e.length,r=xh(t,s);$n(n,r)||(i.uniform1iv(this.addr,r),Jn(n,r));let o;this.type===i.SAMPLER_2D_SHADOW?o=vh(Lm):o=Im;for(let a=0;a!==s;++a)t.setTexture2D(e[a]||o,r[a])}function Y_(i,e,t){let n=this.cache,s=e.length,r=xh(t,s);$n(n,r)||(i.uniform1iv(this.addr,r),Jn(n,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||Um,r[o])}function K_(i,e,t){let n=this.cache,s=e.length,r=xh(t,s);$n(n,r)||(i.uniform1iv(this.addr,r),Jn(n,r));let o;this.type===i.SAMPLER_CUBE_SHADOW?o=vh(Dm):o=Fm;for(let a=0;a!==s;++a)t.setTextureCube(e[a]||o,r[a])}function Z_(i,e,t){let n=this.cache,s=e.length,r=xh(t,s);$n(n,r)||(i.uniform1iv(this.addr,r),Jn(n,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||Nm,r[o])}function $_(i){switch(i){case 5126:return I_;case 35664:return L_;case 35665:return D_;case 35666:return N_;case 35674:return U_;case 35675:return F_;case 35676:return O_;case 5124:case 35670:return B_;case 35667:case 35671:return k_;case 35668:case 35672:return z_;case 35669:case 35673:return H_;case 5125:return G_;case 36294:return V_;case 36295:return W_;case 36296:return X_;case 35678:case 36198:case 36298:case 36306:case 35682:return q_;case 35679:case 36299:case 36307:return Y_;case 35680:case 36300:case 36308:case 36293:return K_;case 36289:case 36303:case 36311:case 36292:return Z_}}function mm(i,e){i.seq.push(e),i.map[e.id]=e}function J_(i,e,t){let n=i.name,s=n.length;for(dd.lastIndex=0;;){let r=dd.exec(n),o=dd.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){mm(t,c===void 0?new pd(a,i,e):new md(a,i,e));break}else{let u=t.map[a];u===void 0&&(u=new gd(a),mm(t,u)),t=u}}}function gm(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}function e1(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){let a=o+1;n.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return n.join(`
`)}function t1(i){kt._getMatrix(xm,kt.workingColorSpace,i);let e=`mat3( ${xm.elements.map(t=>t.toFixed(4))} )`;switch(kt.getTransfer(i)){case oa:return[e,"LinearTransferOETF"];case rn:return[e,"sRGBTransferOETF"];default:return yt("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function vm(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return t.toUpperCase()+`

`+r+`

`+e1(i.getShaderSource(e),a)}else return r}function n1(i,e){let t=t1(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}function s1(i,e){let t=i1[e];return t===void 0?(yt("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}function r1(){kt.getLuminanceCoefficients(mh);let i=mh.x.toFixed(4),e=mh.y.toFixed(4),t=mh.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function o1(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(el).join(`
`)}function a1(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function l1(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),o=r.name,a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:i.getAttribLocation(e,o),locationSize:a}}return t}function el(i){return i!==""}function ym(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function _m(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}function xd(i){return i.replace(c1,h1)}function h1(i,e){let t=zt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return xd(t)}function Mm(i){return i.replace(u1,d1)}function d1(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Sm(i){let e=`precision ${i.precision} float;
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
#define LOW_PRECISION`),e}function p1(i){return f1[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}function g1(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":m1[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}function v1(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":x1[i.combine]||"ENVMAP_BLENDING_NONE"}function y1(i,e,t,n){let s=i.getContext(),r=t.defines,o=t.vertexShader,a=t.fragmentShader,l=p1(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=g1(t),u=v1(t),d=o1(t),f=a1(r),g=s.createProgram(),b,m,p=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(b=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(el).join(`
`),b.length>0&&(b+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(el).join(`
`),m.length>0&&(m+=`
`)):(b=[Sm(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(el).join(`
`),m=[Sm(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==ls?"#define TONE_MAPPING":"",t.toneMapping!==ls?zt.tonemapping_pars_fragment:"",t.toneMapping!==ls?s1("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",zt.colorspace_pars_fragment,n1("linearToOutputTexel",t.outputColorSpace),r1(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(el).join(`
`)),o=xd(o),o=ym(o,t),o=_m(o,t),a=xd(a),a=ym(a,t),a=_m(a,t),o=Mm(o),a=Mm(a),t.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,b=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+b,m=["#define varying in",t.glslVersion===td?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===td?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let v=p+b+o,_=p+m+a,M=gm(s,s.VERTEX_SHADER,v),A=gm(s,s.FRAGMENT_SHADER,_);s.attachShader(g,M),s.attachShader(g,A),t.index0AttributeName!==void 0?s.bindAttribLocation(g,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(g,0,"position"),s.linkProgram(g);function C(S){if(i.debug.checkShaderErrors){let I=s.getProgramInfoLog(g)||"",R=s.getShaderInfoLog(M)||"",k=s.getShaderInfoLog(A)||"",N=I.trim(),V=R.trim(),J=k.trim(),Z=!0,ve=!0;if(s.getProgramParameter(g,s.LINK_STATUS)===!1)if(Z=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,g,M,A);else{let j=vm(s,M,"vertex"),fe=vm(s,A,"fragment");Rt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(g,s.VALIDATE_STATUS)+`

Material Name: `+S.name+`
Material Type: `+S.type+`

Program Info Log: `+N+`
`+j+`
`+fe)}else N!==""?yt("WebGLProgram: Program Info Log:",N):(V===""||J==="")&&(ve=!1);ve&&(S.diagnostics={runnable:Z,programLog:N,vertexShader:{log:V,prefix:b},fragmentShader:{log:J,prefix:m}})}s.deleteShader(M),s.deleteShader(A),y=new Ao(s,g),w=l1(s,g)}let y;this.getUniforms=function(){return y===void 0&&C(this),y};let w;this.getAttributes=function(){return w===void 0&&C(this),w};let F=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return F===!1&&(F=s.getProgramParameter(g,j_)),F},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(g),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=Q_++,this.cacheKey=e,this.usedTimes=1,this.program=g,this.vertexShader=M,this.fragmentShader=A,this}function M1(i){return i===ir||i===$a||i===Ja}function S1(i,e,t,n,s,r){let o=new lo,a=new vd,l=new Set,c=[],h=new Map,u=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function f(y){return l.add(y),y===0?"uv":`uv${y}`}function g(y,w,F,S,I,R){let k=S.fog,N=I.geometry,V=y.isMeshStandardMaterial||y.isMeshLambertMaterial||y.isMeshPhongMaterial?S.environment:null,J=y.isMeshStandardMaterial||y.isMeshLambertMaterial&&!y.envMap||y.isMeshPhongMaterial&&!y.envMap,Z=e.get(y.envMap||V,J),ve=d[y.type],j=n.precision;y.precision!==null&&(j=n.getMaxPrecision(y.precision),j!==y.precision&&yt("WebGLProgram.getParameters:",y.precision,"not supported, using",j,"instead."));let fe=N.morphAttributes.position||N.morphAttributes.normal||N.morphAttributes.color,de=fe!==void 0?fe.length:0,Se=0;N.morphAttributes.position!==void 0&&(Se=1),N.morphAttributes.normal!==void 0&&(Se=2),N.morphAttributes.color!==void 0&&(Se=3);let Pe,pe,Ce,Oe;if(ve){let ue=hs[ve];Pe=ue.vertexShader,pe=ue.fragmentShader}else{Pe=y.vertexShader,pe=y.fragmentShader;let ue=a.getVertexShaderStage(y),Ve=a.getFragmentShaderStage(y);a.update(y,ue,Ve),Ce=ue.id,Oe=Ve.id}let Ne=i.getRenderTarget(),Re=i.state.buffers.depth.getReversed(),ze=I.isInstancedMesh===!0,at=I.isBatchedMesh===!0,qe=!!y.map,ut=!!y.matcap,je=!!Z,_e=je&&Z.isPMREMTexture===!0,se=!!y.aoMap,x=!!y.lightMap,Ee=!!y.bumpMap&&y.wireframe===!1,Y=!!y.normalMap,ye=!!y.displacementMap,Le=!!y.emissiveMap,Xe=!!y.metalnessMap,et=!!y.roughnessMap,Ge=y.anisotropy>0,W=y.clearcoat>0,gt=y.diffuseRoughness>0,tt=y.dispersion>0,ct=y.retroreflectivity>0,Te=y.iridescence>0,wt=y.sheen>0,it=y.transmission>0,$e=Ge&&!!y.anisotropyMap,B=W&&!!y.clearcoatMap,T=W&&!!y.clearcoatNormalMap,ae=W&&!!y.clearcoatRoughnessMap,Ie=gt&&!!y.diffuseRoughnessMap,Me=Te&&!!y.iridescenceMap,Fe=Te&&!!y.iridescenceThicknessMap,q=wt&&!!y.sheenColorMap,X=wt&&!!y.sheenRoughnessMap,G=!!y.specularMap,te=!!y.specularColorMap,U=!!y.specularIntensityMap,oe=it&&!!y.transmissionMap,Q=it&&!!y.thicknessMap,E=!!y.gradientMap,D=!!y.alphaMap,H=y.alphaTest>0,ce=!!y.alphaHash,he=!!y.extensions,ie=ls;y.toneMapped&&(Ne===null||Ne.isXRRenderTarget===!0)&&(ie=i.toneMapping);let we=_e?Z.isCompressedCubeTexture?Z.image[0].mipmaps:Z.mipmaps:null,De={shaderID:ve,shaderType:y.type,shaderName:y.name,vertexShader:Pe,fragmentShader:pe,defines:y.defines,customVertexShaderID:Ce,customFragmentShaderID:Oe,isRawShaderMaterial:y.isRawShaderMaterial===!0,glslVersion:y.glslVersion,precision:j,batching:at,batchingColor:at&&I._colorsTexture!==null,instancing:ze,instancingColor:ze&&I.instanceColor!==null,instancingMorph:ze&&I.morphTexture!==null,outputColorSpace:Ne===null?i.outputColorSpace:Ne.isXRRenderTarget===!0?Ne.texture.colorSpace:kt.workingColorSpace,alphaToCoverage:!!y.alphaToCoverage,map:qe,matcap:ut,envMap:je,envMapMode:je&&Z.mapping,envMapPMREM:_e,envMapMaxLod:_e?we.length-1:null,envMapSize:_e?we[0].width:null,aoMap:se,lightMap:x,bumpMap:Ee,normalMap:Y,displacementMap:ye,emissiveMap:Le,normalMapObjectSpace:Y&&y.normalMapType===Hp,normalMapTangentSpace:Y&&y.normalMapType===wo,packedNormalMap:Y&&y.normalMapType===wo&&M1(y.normalMap.format),metalnessMap:Xe,roughnessMap:et,anisotropy:Ge,anisotropyMap:$e,clearcoat:W,clearcoatMap:B,clearcoatNormalMap:T,clearcoatRoughnessMap:ae,diffuseRoughness:gt,diffuseRoughnessMap:Ie,dispersion:tt,retroreflection:ct,iridescence:Te,iridescenceMap:Me,iridescenceThicknessMap:Fe,sheen:wt,sheenColorMap:q,sheenRoughnessMap:X,specularMap:G,specularColorMap:te,specularIntensityMap:U,transmission:it,transmissionMap:oe,thicknessMap:Q,gradientMap:E,opaque:y.transparent===!1&&y.blending===Mo&&y.alphaToCoverage===!1,alphaMap:D,alphaTest:H,alphaHash:ce,combine:y.combine,mapUv:qe&&f(y.map.channel),aoMapUv:se&&f(y.aoMap.channel),lightMapUv:x&&f(y.lightMap.channel),bumpMapUv:Ee&&f(y.bumpMap.channel),normalMapUv:Y&&f(y.normalMap.channel),displacementMapUv:ye&&f(y.displacementMap.channel),emissiveMapUv:Le&&f(y.emissiveMap.channel),metalnessMapUv:Xe&&f(y.metalnessMap.channel),roughnessMapUv:et&&f(y.roughnessMap.channel),anisotropyMapUv:$e&&f(y.anisotropyMap.channel),clearcoatMapUv:B&&f(y.clearcoatMap.channel),clearcoatNormalMapUv:T&&f(y.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ae&&f(y.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Ie&&f(y.diffuseRoughnessMap.channel),iridescenceMapUv:Me&&f(y.iridescenceMap.channel),iridescenceThicknessMapUv:Fe&&f(y.iridescenceThicknessMap.channel),sheenColorMapUv:q&&f(y.sheenColorMap.channel),sheenRoughnessMapUv:X&&f(y.sheenRoughnessMap.channel),specularMapUv:G&&f(y.specularMap.channel),specularColorMapUv:te&&f(y.specularColorMap.channel),specularIntensityMapUv:U&&f(y.specularIntensityMap.channel),transmissionMapUv:oe&&f(y.transmissionMap.channel),thicknessMapUv:Q&&f(y.thicknessMap.channel),alphaMapUv:D&&f(y.alphaMap.channel),vertexTangents:!!N.attributes.tangent&&(Y||Ge),vertexNormals:!!N.attributes.normal,vertexColors:y.vertexColors,vertexAlphas:y.vertexColors===!0&&!!N.attributes.color&&N.attributes.color.itemSize===4,pointsUvs:I.isPoints===!0&&!!N.attributes.uv&&(qe||D),fog:!!k,useFog:y.fog===!0,fogExp2:!!k&&k.isFogExp2,flatShading:y.wireframe===!1&&(y.flatShading===!0||N.attributes.normal===void 0&&Y===!1&&(y.isMeshLambertMaterial||y.isMeshPhongMaterial||y.isMeshStandardMaterial||y.isMeshPhysicalMaterial)),sizeAttenuation:y.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:Re,skinning:I.isSkinnedMesh===!0,hasPositionAttribute:N.attributes.position!==void 0,morphTargets:N.morphAttributes.position!==void 0,morphNormals:N.morphAttributes.normal!==void 0,morphColors:N.morphAttributes.color!==void 0,morphTargetsCount:de,morphTextureStride:Se,numSunLights:w.sun.length,numDirLights:w.directional.length,numPointLights:w.point.length,numSpotLights:w.spot.length,numSpotLightMaps:w.spotLightMap.length,numRectAreaLights:w.rectArea.length,numHemiLights:w.hemi.length,numSunLightShadows:w.sunShadowMap.length,numDirLightShadows:w.directionalShadowMap.length,numPointLightShadows:w.pointShadowMap.length,numSpotLightShadows:w.spotShadowMap.length,numSpotLightShadowsWithMaps:w.numSpotLightShadowsWithMaps,numLightProbes:w.numLightProbes,numLightProbeGrids:R.filter(ue=>ue.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:y.dithering,shadowMapEnabled:i.shadowMap.enabled&&F.length>0,shadowMapType:i.shadowMap.type,toneMapping:ie,decodeVideoTexture:qe&&y.map.isVideoTexture===!0&&kt.getTransfer(y.map.colorSpace)===rn,decodeVideoTextureEmissive:Le&&y.emissiveMap.isVideoTexture===!0&&kt.getTransfer(y.emissiveMap.colorSpace)===rn,premultipliedAlpha:y.premultipliedAlpha,doubleSided:y.side===Tn,flipSided:y.side===Dn,useDepthPacking:y.depthPacking>=0,depthPacking:y.depthPacking||0,index0AttributeName:y.index0AttributeName,extensionClipCullDistance:he&&y.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(he&&y.extensions.multiDraw===!0||at)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:y.customProgramCacheKey()};return De.vertexUv1s=l.has(1),De.vertexUv2s=l.has(2),De.vertexUv3s=l.has(3),l.clear(),De}function b(y){let w=[];if(y.shaderID?w.push(y.shaderID):(w.push(y.customVertexShaderID),w.push(y.customFragmentShaderID)),y.defines!==void 0)for(let F in y.defines)w.push(F),w.push(y.defines[F]);return y.isRawShaderMaterial===!1&&(m(w,y),p(w,y),w.push(i.outputColorSpace)),w.push(y.customProgramCacheKey),w.join()}function m(y,w){y.push(w.precision),y.push(w.outputColorSpace),y.push(w.envMapMode),y.push(w.envMapPMREM),y.push(w.envMapMaxLod),y.push(w.envMapSize),y.push(w.mapUv),y.push(w.alphaMapUv),y.push(w.lightMapUv),y.push(w.aoMapUv),y.push(w.bumpMapUv),y.push(w.normalMapUv),y.push(w.displacementMapUv),y.push(w.emissiveMapUv),y.push(w.metalnessMapUv),y.push(w.roughnessMapUv),y.push(w.anisotropyMapUv),y.push(w.clearcoatMapUv),y.push(w.clearcoatNormalMapUv),y.push(w.clearcoatRoughnessMapUv),y.push(w.diffuseRoughnessMapUv),y.push(w.iridescenceMapUv),y.push(w.iridescenceThicknessMapUv),y.push(w.sheenColorMapUv),y.push(w.sheenRoughnessMapUv),y.push(w.specularMapUv),y.push(w.specularColorMapUv),y.push(w.specularIntensityMapUv),y.push(w.transmissionMapUv),y.push(w.thicknessMapUv),y.push(w.combine),y.push(w.fogExp2),y.push(w.sizeAttenuation),y.push(w.morphTargetsCount),y.push(w.numSunLights),y.push(w.numDirLights),y.push(w.numPointLights),y.push(w.numSpotLights),y.push(w.numSpotLightMaps),y.push(w.numHemiLights),y.push(w.numRectAreaLights),y.push(w.numSunLightShadows),y.push(w.numDirLightShadows),y.push(w.numPointLightShadows),y.push(w.numSpotLightShadows),y.push(w.numSpotLightShadowsWithMaps),y.push(w.numLightProbes),y.push(w.numLightProbeGrids),y.push(w.shadowMapType),y.push(w.toneMapping),y.push(w.numClippingPlanes),y.push(w.numClipIntersection),y.push(w.depthPacking)}function p(y,w){o.disableAll(),w.instancing&&o.enable(0),w.instancingColor&&o.enable(1),w.instancingMorph&&o.enable(2),w.matcap&&o.enable(3),w.envMap&&o.enable(4),w.normalMapObjectSpace&&o.enable(5),w.normalMapTangentSpace&&o.enable(6),w.clearcoat&&o.enable(7),w.iridescence&&o.enable(8),w.alphaTest&&o.enable(9),w.vertexColors&&o.enable(10),w.vertexAlphas&&o.enable(11),w.vertexUv1s&&o.enable(12),w.vertexUv2s&&o.enable(13),w.vertexUv3s&&o.enable(14),w.vertexTangents&&o.enable(15),w.anisotropy&&o.enable(16),w.alphaHash&&o.enable(17),w.batching&&o.enable(18),w.dispersion&&o.enable(19),w.retroreflection&&o.enable(24),w.diffuseRoughness&&o.enable(25),w.batchingColor&&o.enable(20),w.gradientMap&&o.enable(21),w.packedNormalMap&&o.enable(22),w.vertexNormals&&o.enable(23),y.push(o.mask),o.disableAll(),w.fog&&o.enable(0),w.useFog&&o.enable(1),w.flatShading&&o.enable(2),w.logarithmicDepthBuffer&&o.enable(3),w.reversedDepthBuffer&&o.enable(4),w.skinning&&o.enable(5),w.morphTargets&&o.enable(6),w.morphNormals&&o.enable(7),w.morphColors&&o.enable(8),w.premultipliedAlpha&&o.enable(9),w.shadowMapEnabled&&o.enable(10),w.doubleSided&&o.enable(11),w.flipSided&&o.enable(12),w.useDepthPacking&&o.enable(13),w.dithering&&o.enable(14),w.transmission&&o.enable(15),w.sheen&&o.enable(16),w.opaque&&o.enable(17),w.pointsUvs&&o.enable(18),w.decodeVideoTexture&&o.enable(19),w.decodeVideoTextureEmissive&&o.enable(20),w.alphaToCoverage&&o.enable(21),w.numLightProbeGrids>0&&o.enable(22),w.hasPositionAttribute&&o.enable(23),y.push(o.mask)}function v(y){let w=d[y.type],F;if(w){let S=hs[w];F=ii.clone(S.uniforms)}else F=y.uniforms;return F}function _(y,w){let F=h.get(w);return F!==void 0?++F.usedTimes:(F=new y1(i,w,y,s),c.push(F),h.set(w,F)),F}function M(y){if(--y.usedTimes===0){let w=c.indexOf(y);c[w]=c[c.length-1],c.pop(),h.delete(y.cacheKey),y.destroy()}}function A(y){a.remove(y)}function C(){a.dispose()}return{getParameters:g,getProgramCacheKey:b,getUniforms:v,acquireProgram:_,releaseProgram:M,releaseShaderCache:A,programs:c,dispose:C}}function b1(){let i=new WeakMap;function e(o){return i.has(o)}function t(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,l){i.get(o)[a]=l}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function E1(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function bm(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Em(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function o(d){let f=0;return d.isInstancedMesh&&(f+=2),d.isSkinnedMesh&&(f+=1),f}function a(d,f,g,b,m,p){let v=i[e];return v===void 0?(v={id:d.id,object:d,geometry:f,material:g,materialVariant:o(d),groupOrder:b,renderOrder:d.renderOrder,z:m,group:p},i[e]=v):(v.id=d.id,v.object=d,v.geometry=f,v.material=g,v.materialVariant=o(d),v.groupOrder=b,v.renderOrder=d.renderOrder,v.z=m,v.group=p),e++,v}function l(d,f,g,b,m,p,v){v.reversedDepth===!0&&(m=-m);let _=a(d,f,g,b,m,p);g.transmission>0?n.push(_):g.transparent===!0?s.push(_):t.push(_)}function c(d,f,g,b,m,p){let v=a(d,f,g,b,m,p);g.transmission>0?n.unshift(v):g.transparent===!0?s.unshift(v):t.unshift(v)}function h(d,f){t.length>1&&t.sort(d||E1),n.length>1&&n.sort(f||bm),s.length>1&&s.sort(f||bm)}function u(){for(let d=e,f=i.length;d<f;d++){let g=i[d];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:u,sort:h}}function T1(){let i=new WeakMap;function e(n,s){let r=i.get(n),o;return r===void 0?(o=new Em,i.set(n,[o])):s>=r.length?(o=new Em,r.push(o)):o=r[s],o}function t(){i=new WeakMap}return{get:e,dispose:t}}function w1(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new O,color:new nt};break;case"SpotLight":t={position:new O,direction:new O,color:new nt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new O,color:new nt,distance:0,decay:0};break;case"HemisphereLight":t={direction:new O,skyColor:new nt,groundColor:new nt};break;case"RectAreaLight":t={color:new nt,position:new O,halfWidth:new O,halfHeight:new O};break}return i[e.id]=t,t}}}function A1(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}function C1(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function P1(i){let e=new w1,t=A1(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new O);let s=new O,r=new ht,o=new ht;function a(c){let h=0,u=0,d=0;for(let R=0;R<9;R++)n.probe[R].set(0,0,0);let f=0,g=0,b=0,m=0,p=0,v=0,_=0,M=0,A=0,C=0,y=0,w=0,F=0,S=0;c.sort(C1);for(let R=0,k=c.length;R<k;R++){let N=c[R],V=N.color,J=N.intensity,Z=N.distance,ve=null;if(N.shadow&&N.shadow.map&&(N.shadow.map.texture.format===ir?ve=N.shadow.map.texture:ve=N.shadow.map.depthTexture||N.shadow.map.texture),N.isAmbientLight)h+=V.r*J,u+=V.g*J,d+=V.b*J;else if(N.isLightProbe){for(let j=0;j<9;j++)n.probe[j].addScaledVector(N.sh.coefficients[j],J);S++}else if(N.isSunLight){let j=e.get(N);if(j.color.copy(N.color).multiplyScalar(N.intensity),N.castShadow){let fe=N.shadow,de=t.get(N);de.shadowIntensity=fe.intensity,de.shadowBias=fe.bias,de.shadowNormalBias=fe.normalBias,de.shadowRadius=fe.radius,de.shadowMapSize.copy(fe.mapSize).multiply(fe.getFrameExtents()),n.sunShadow[g]=de,n.sunShadowMap[g]=ve;let Se=fe.getViewportCount();for(let Pe=0;Pe<Se;Pe++)n.sunShadowMatrix[b+Pe]=fe.getMatrix(Pe),n.sunShadowCascade[b+Pe]=fe._cascadeData[Pe];b+=Se,g++}n.sun[f]=j,f++}else if(N.isDirectionalLight){let j=e.get(N);if(j.color.copy(N.color).multiplyScalar(N.intensity),N.castShadow){let fe=N.shadow,de=t.get(N);de.shadowIntensity=fe.intensity,de.shadowBias=fe.bias,de.shadowNormalBias=fe.normalBias,de.shadowRadius=fe.radius,de.shadowMapSize=fe.mapSize,n.directionalShadow[m]=de,n.directionalShadowMap[m]=ve,n.directionalShadowMatrix[m]=N.shadow.matrix,A++}n.directional[m]=j,m++}else if(N.isSpotLight){let j=e.get(N);j.position.setFromMatrixPosition(N.matrixWorld),j.color.copy(V).multiplyScalar(J),j.distance=Z,j.coneCos=Math.cos(N.angle),j.penumbraCos=Math.cos(N.angle*(1-N.penumbra)),j.decay=N.decay,n.spot[v]=j;let fe=N.shadow;if(N.map&&(n.spotLightMap[w]=N.map,w++,fe.updateMatrices(N),N.castShadow&&F++),n.spotLightMatrix[v]=fe.matrix,N.castShadow){let de=t.get(N);de.shadowIntensity=fe.intensity,de.shadowBias=fe.bias,de.shadowNormalBias=fe.normalBias,de.shadowRadius=fe.radius,de.shadowMapSize=fe.mapSize,n.spotShadow[v]=de,n.spotShadowMap[v]=ve,y++}v++}else if(N.isRectAreaLight){let j=e.get(N);j.color.copy(V).multiplyScalar(J),j.halfWidth.set(N.width*.5,0,0),j.halfHeight.set(0,N.height*.5,0),n.rectArea[_]=j,_++}else if(N.isPointLight){let j=e.get(N);if(j.color.copy(N.color).multiplyScalar(N.intensity),j.distance=N.distance,j.decay=N.decay,N.castShadow){let fe=N.shadow,de=t.get(N);de.shadowIntensity=fe.intensity,de.shadowBias=fe.bias,de.shadowNormalBias=fe.normalBias,de.shadowRadius=fe.radius,de.shadowMapSize=fe.mapSize,de.shadowCameraNear=fe.camera.near,de.shadowCameraFar=fe.camera.far,n.pointShadow[p]=de,n.pointShadowMap[p]=ve,n.pointShadowMatrix[p]=N.shadow.matrix,C++}n.point[p]=j,p++}else if(N.isHemisphereLight){let j=e.get(N);j.skyColor.copy(N.color).multiplyScalar(J),j.groundColor.copy(N.groundColor).multiplyScalar(J),n.hemi[M]=j,M++}}_>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=rt.LTC_FLOAT_1,n.rectAreaLTC2=rt.LTC_FLOAT_2):(n.rectAreaLTC1=rt.LTC_HALF_1,n.rectAreaLTC2=rt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=d;let I=n.hash;(I.sunLength!==f||I.directionalLength!==m||I.pointLength!==p||I.spotLength!==v||I.rectAreaLength!==_||I.hemiLength!==M||I.numSunShadows!==g||I.numDirectionalShadows!==A||I.numPointShadows!==C||I.numSpotShadows!==y||I.numSpotMaps!==w||I.numLightProbes!==S)&&(n.sun.length=f,n.directional.length=m,n.spot.length=v,n.rectArea.length=_,n.point.length=p,n.hemi.length=M,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=b,n.sunShadowCascade.length=b,n.directionalShadow.length=A,n.directionalShadowMap.length=A,n.directionalShadowMatrix.length=A,n.pointShadow.length=C,n.pointShadowMap.length=C,n.pointShadowMatrix.length=C,n.spotShadow.length=y,n.spotShadowMap.length=y,n.spotLightMatrix.length=y+w-F,n.spotLightMap.length=w,n.numSpotLightShadowsWithMaps=F,n.numLightProbes=S,I.sunLength=f,I.directionalLength=m,I.pointLength=p,I.spotLength=v,I.rectAreaLength=_,I.hemiLength=M,I.numSunShadows=g,I.numDirectionalShadows=A,I.numPointShadows=C,I.numSpotShadows=y,I.numSpotMaps=w,I.numLightProbes=S,n.version=R1++)}function l(c,h){let u=0,d=0,f=0,g=0,b=0,m=0,p=h.matrixWorldInverse;for(let v=0,_=c.length;v<_;v++){let M=c[v];if(M.isSunLight){let A=n.sun[u];A.direction.setFromMatrixPosition(M.matrixWorld),A.direction.transformDirection(p),u++}else if(M.isDirectionalLight){let A=n.directional[d];A.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),A.direction.sub(s),A.direction.transformDirection(p),d++}else if(M.isSpotLight){let A=n.spot[g];A.position.setFromMatrixPosition(M.matrixWorld),A.position.applyMatrix4(p),A.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),A.direction.sub(s),A.direction.transformDirection(p),g++}else if(M.isRectAreaLight){let A=n.rectArea[b];A.position.setFromMatrixPosition(M.matrixWorld),A.position.applyMatrix4(p),o.identity(),r.copy(M.matrixWorld),r.premultiply(p),o.extractRotation(r),A.halfWidth.set(M.width*.5,0,0),A.halfHeight.set(0,M.height*.5,0),A.halfWidth.applyMatrix4(o),A.halfHeight.applyMatrix4(o),b++}else if(M.isPointLight){let A=n.point[f];A.position.setFromMatrixPosition(M.matrixWorld),A.position.applyMatrix4(p),f++}else if(M.isHemisphereLight){let A=n.hemi[m];A.direction.setFromMatrixPosition(M.matrixWorld),A.direction.transformDirection(p),m++}}}return{setup:a,setupView:l,state:n}}function Tm(i){let e=new P1(i),t=[],n=[],s=[];function r(u){h.camera=u,t.length=0,n.length=0,s.length=0}function o(u){u.isLightProbeGrid?s.push(u):t.push(u)}function a(u){n.push(u)}function l(){e.setup(t),s.sort((u,d)=>u.priority-d.priority||u.id-d.id)}function c(u){e.setupView(t,u)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:o,pushShadow:a}}function I1(i){let e=new WeakMap;function t(s,r=0){let o=e.get(s),a;return o===void 0?(a=new Tm(i),e.set(s,[a])):r>=o.length?(a=new Tm(i),o.push(a)):a=o[r],a}function n(){e=new WeakMap}return{get:t,dispose:n}}function F1(i,e,t){let n=new Qs,s=new Ae,r=new Ae,o=new ln,a=new fc,l=new pc,c={},h=t.maxTextureSize,u={[as]:Dn,[Dn]:as,[Tn]:Tn},d=new fn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ae},radius:{value:4}},vertexShader:L1,fragmentShader:D1}),f=d.clone();f.defines.HORIZONTAL_PASS=1;let g=new jt;g.setAttribute("position",new In(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let b=new xe(g,d),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Er;let p=this.type;this.render=function(C,y,w){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||C.length===0)return;this.type===Mp&&(yt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Er);let F=i.getRenderTarget(),S=i.getActiveCubeFace(),I=i.getActiveMipmapLevel(),R=i.state;R.setBlending(ti),R.buffers.depth.getReversed()===!0?R.buffers.color.setClear(0,0,0,0):R.buffers.color.setClear(1,1,1,1),R.buffers.depth.setTest(!0),R.setScissorTest(!1);let k=p!==this.type;k&&y.traverse(function(N){N.material&&(Array.isArray(N.material)?N.material.forEach(V=>V.needsUpdate=!0):N.material.needsUpdate=!0)});for(let N=0,V=C.length;N<V;N++){let J=C[N],Z=J.shadow;if(Z===void 0){yt("WebGLShadowMap:",J,"has no shadow.");continue}if(Z.autoUpdate===!1&&Z.needsUpdate===!1)continue;s.copy(Z.mapSize);let ve=Z.getFrameExtents();s.multiply(ve),r.copy(Z.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/ve.x),s.x=r.x*ve.x,Z.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/ve.y),s.y=r.y*ve.y,Z.mapSize.y=r.y));let j=i.state.buffers.depth.getReversed();if(Z.camera._reversedDepth=j,Z.map===null||k===!0){if(Z.map!==null&&(Z.map.depthTexture!==null&&(Z.map.depthTexture.dispose(),Z.map.depthTexture=null),Z.map.dispose()),this.type===_o){if(J.isPointLight){yt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}Z.map=new Sn(s.x,s.y,{format:ir,type:kn,minFilter:Gn,magFilter:Gn,generateMipmaps:!1}),Z.map.texture.name=J.name+".shadowMap",Z.map.depthTexture=new Wi(s.x,s.y,bi),Z.map.depthTexture.name=J.name+".shadowMapDepth",Z.map.depthTexture.format=Ts,Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=Ln,Z.map.depthTexture.magFilter=Ln}else J.isPointLight?(Z.map=new tl(s.x),Z.map.depthTexture=new xa(s.x,qi)):(Z.map=new Sn(s.x,s.y),Z.map.depthTexture=new Wi(s.x,s.y,qi)),Z.map.depthTexture.name=J.name+".shadowMap",Z.map.depthTexture.format=Ts,this.type===Er?(Z.map.depthTexture.compareFunction=j?ju:Ju,Z.map.depthTexture.minFilter=Gn,Z.map.depthTexture.magFilter=Gn):(Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=Ln,Z.map.depthTexture.magFilter=Ln);Z.camera.updateProjectionMatrix()}Z.map.isWebGLCubeRenderTarget!==!0&&(Z.map.width!==s.x||Z.map.height!==s.y)&&Z.map.setSize(s.x,s.y);let fe=Z.map.isWebGLCubeRenderTarget?6:Z.getViewportCount();J.isPointLight!==!0&&Z.updateMatrices(J,w);let de=(Z.camera.layers.mask&4294967294)!==0?Z.camera.layers:w.layers;for(let Se=0;Se<fe;Se++){let Pe=Z.getCamera(Se);if(J.isPointLight){let pe=Z.camera,Ce=Z.matrix,Oe=J.distance||pe.far;Oe!==pe.far&&(pe.far=Oe,pe.updateProjectionMatrix()),Qa.setFromMatrixPosition(J.matrixWorld),pe.position.copy(Qa),fd.copy(pe.position),fd.add(N1[Se]),pe.up.copy(U1[Se]),pe.lookAt(fd),pe.updateMatrixWorld(),Ce.makeTranslation(-Qa.x,-Qa.y,-Qa.z),wm.multiplyMatrices(pe.projectionMatrix,pe.matrixWorldInverse),Z._frustum.setFromProjectionMatrix(wm,pe.coordinateSystem,pe.reversedDepth)}if(Z.map.isWebGLCubeRenderTarget)i.setRenderTarget(Z.map,Se),i.clear();else{Se===0&&(i.setRenderTarget(Z.map),i.clear());let pe=Z.getViewport(Se);o.set(r.x*pe.x,r.y*pe.y,r.x*pe.z,r.y*pe.w),R.viewport(o)}n=Z.getFrustum(Se),M(y,w,Pe,J,de,this.type)}Z.isPointLightShadow!==!0&&this.type===_o&&v(Z,w),Z.needsUpdate=!1}p=this.type,m.needsUpdate=!1,i.setRenderTarget(F,S,I)};function v(C,y){let w=e.update(b);d.defines.VSM_SAMPLES!==C.blurSamples&&(d.defines.VSM_SAMPLES=C.blurSamples,f.defines.VSM_SAMPLES=C.blurSamples,d.needsUpdate=!0,f.needsUpdate=!0),C.mapPass===null?C.mapPass=new Sn(s.x,s.y,{format:ir,type:kn}):(C.mapPass.width!==C.map.width||C.mapPass.height!==C.map.height)&&C.mapPass.setSize(C.map.width,C.map.height),d.uniforms.shadow_pass.value=C.map.depthTexture,d.uniforms.resolution.value.set(C.map.width,C.map.height),d.uniforms.radius.value=C.radius,i.setRenderTarget(C.mapPass),i.clear(),i.renderBufferDirect(y,null,w,d,b,null),f.uniforms.shadow_pass.value=C.mapPass.texture,f.uniforms.resolution.value.set(C.map.width,C.map.height),f.uniforms.radius.value=C.radius,i.setRenderTarget(C.map),i.clear(),i.renderBufferDirect(y,null,w,f,b,null)}function _(C,y,w,F){let S=null,I=w.isPointLight===!0?C.customDistanceMaterial:C.customDepthMaterial;if(I!==void 0)S=I;else if(S=w.isPointLight===!0?l:a,i.localClippingEnabled&&y.clipShadows===!0&&Array.isArray(y.clippingPlanes)&&y.clippingPlanes.length!==0||y.displacementMap&&y.displacementScale!==0||y.alphaMap&&y.alphaTest>0||y.map&&y.alphaTest>0||y.alphaToCoverage===!0){let R=S.uuid,k=y.uuid,N=c[R];N===void 0&&(N={},c[R]=N);let V=N[k];V===void 0&&(V=S.clone(),N[k]=V,y.addEventListener("dispose",A)),S=V}if(S.visible=y.visible,S.wireframe=y.wireframe,F===_o?S.side=y.shadowSide!==null?y.shadowSide:y.side:S.side=y.shadowSide!==null?y.shadowSide:u[y.side],S.alphaMap=y.alphaMap,S.alphaTest=y.alphaToCoverage===!0?.5:y.alphaTest,S.map=y.map,S.clipShadows=y.clipShadows,S.clippingPlanes=y.clippingPlanes,S.clipIntersection=y.clipIntersection,S.displacementMap=y.displacementMap,S.displacementScale=y.displacementScale,S.displacementBias=y.displacementBias,S.wireframeLinewidth=y.wireframeLinewidth,S.linewidth=y.linewidth,w.isPointLight===!0&&S.isMeshDistanceMaterial===!0){let R=i.properties.get(S);R.light=w}return S}function M(C,y,w,F,S,I){if(C.visible===!1)return;if(C.layers.test(S)&&(C.isMesh||C.isLine||C.isPoints)&&(C.castShadow||C.receiveShadow&&I===_o)&&(!C.frustumCulled||C.intersectsFrustum(n))){C.modelViewMatrix.multiplyMatrices(w.matrixWorldInverse,C.matrixWorld);let N=e.update(C),V=C.material;if(Array.isArray(V)){let J=N.groups;for(let Z=0,ve=J.length;Z<ve;Z++){let j=J[Z],fe=V[j.materialIndex];if(fe&&fe.visible){let de=_(C,fe,F,I);C.onBeforeShadow(i,C,y,w,N,de,j),i.renderBufferDirect(w,null,N,de,C,j),C.onAfterShadow(i,C,y,w,N,de,j)}}}else if(V.visible){let J=_(C,V,F,I);C.onBeforeShadow(i,C,y,w,N,J,null),i.renderBufferDirect(w,null,N,J,C,null),C.onAfterShadow(i,C,y,w,N,J,null)}}let k=C.children;for(let N=0,V=k.length;N<V;N++)M(k[N],y,w,F,S,I)}function A(C){C.target.removeEventListener("dispose",A);for(let w in c){let F=c[w],S=C.target.uuid;S in F&&(F[S].dispose(),delete F[S])}}}function O1(i,e){function t(){let U=!1,oe=new ln,Q=null,E=new ln(0,0,0,0);return{setMask:function(D){Q!==D&&!U&&(i.colorMask(D,D,D,D),Q=D)},setLocked:function(D){U=D},setClear:function(D,H,ce,he,ie){ie===!0&&(D*=he,H*=he,ce*=he),oe.set(D,H,ce,he),E.equals(oe)===!1&&(i.clearColor(D,H,ce,he),E.copy(oe))},reset:function(){U=!1,Q=null,E.set(-1,0,0,0)}}}function n(){let U=!1,oe=!1,Q=null,E=null,D=null;return{setReversed:function(H){if(oe!==H){let ce=e.get("EXT_clip_control");H?ce.clipControlEXT(ce.LOWER_LEFT_EXT,ce.ZERO_TO_ONE_EXT):ce.clipControlEXT(ce.LOWER_LEFT_EXT,ce.NEGATIVE_ONE_TO_ONE_EXT),oe=H;let he=D;D=null,this.setClear(he)}},getReversed:function(){return oe},setTest:function(H){H?Re(i.DEPTH_TEST):ze(i.DEPTH_TEST)},setMask:function(H){Q!==H&&!U&&(i.depthMask(H),Q=H)},setFunc:function(H){if(oe&&(H=Jp[H]),E!==H){switch(H){case Kl:i.depthFunc(i.NEVER);break;case Zl:i.depthFunc(i.ALWAYS);break;case $l:i.depthFunc(i.LESS);break;case no:i.depthFunc(i.LEQUAL);break;case Jl:i.depthFunc(i.EQUAL);break;case jl:i.depthFunc(i.GEQUAL);break;case Ql:i.depthFunc(i.GREATER);break;case ec:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}E=H}},setLocked:function(H){U=H},setClear:function(H){D!==H&&(D=H,oe&&(H=1-H),i.clearDepth(H))},reset:function(){U=!1,Q=null,E=null,D=null,oe=!1}}}function s(){let U=!1,oe=null,Q=null,E=null,D=null,H=null,ce=null,he=null,ie=null;return{setTest:function(we){U||(we?Re(i.STENCIL_TEST):ze(i.STENCIL_TEST))},setMask:function(we){oe!==we&&!U&&(i.stencilMask(we),oe=we)},setFunc:function(we,De,ue){(Q!==we||E!==De||D!==ue)&&(i.stencilFunc(we,De,ue),Q=we,E=De,D=ue)},setOp:function(we,De,ue){(H!==we||ce!==De||he!==ue)&&(i.stencilOp(we,De,ue),H=we,ce=De,he=ue)},setLocked:function(we){U=we},setClear:function(we){ie!==we&&(i.clearStencil(we),ie=we)},reset:function(){U=!1,oe=null,Q=null,E=null,D=null,H=null,ce=null,he=null,ie=null}}}let r=new t,o=new n,a=new s,l={},c=new WeakMap,h={},u={},d={},f=new WeakMap,g=[],b=null,m=!1,p=null,v=null,_=null,M=null,A=null,C=null,y=null,w=new nt(0,0,0),F=0,S=!1,I=null,R=null,k=null,N=null,V=null,J=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),Z=!1,ve=0,j=i.getParameter(i.VERSION);j.indexOf("WebGL")!==-1?(ve=parseFloat(/^WebGL (\d)/.exec(j)[1]),Z=ve>=1):j.indexOf("OpenGL ES")!==-1&&(ve=parseFloat(/^OpenGL ES (\d)/.exec(j)[1]),Z=ve>=2);let fe=null,de={},Se=i.getParameter(i.SCISSOR_BOX),Pe=i.getParameter(i.VIEWPORT),pe=new ln().fromArray(Se),Ce=new ln().fromArray(Pe);function Oe(U,oe,Q,E){let D=new Uint8Array(4),H=i.createTexture();i.bindTexture(U,H),i.texParameteri(U,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(U,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let ce=0;ce<Q;ce++)U===i.TEXTURE_3D||U===i.TEXTURE_2D_ARRAY?i.texImage3D(oe,0,i.RGBA,1,1,E,0,i.RGBA,i.UNSIGNED_BYTE,D):i.texImage2D(oe+ce,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,D);return H}let Ne={};Ne[i.TEXTURE_2D]=Oe(i.TEXTURE_2D,i.TEXTURE_2D,1),Ne[i.TEXTURE_CUBE_MAP]=Oe(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ne[i.TEXTURE_2D_ARRAY]=Oe(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ne[i.TEXTURE_3D]=Oe(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),Re(i.DEPTH_TEST),o.setFunc(no),Ee(!1),Y(Bu),Re(i.CULL_FACE),se(ti);function Re(U){h[U]!==!0&&(i.enable(U),h[U]=!0)}function ze(U){h[U]!==!1&&(i.disable(U),h[U]=!1)}function at(U,oe){return d[U]!==oe?(i.bindFramebuffer(U,oe),d[U]=oe,U===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=oe),U===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=oe),!0):!1}function qe(U,oe){let Q=g,E=!1;if(U){Q=f.get(oe),Q===void 0&&(Q=[],f.set(oe,Q));let D=U.textures;if(Q.length!==D.length||Q[0]!==i.COLOR_ATTACHMENT0){for(let H=0,ce=D.length;H<ce;H++)Q[H]=i.COLOR_ATTACHMENT0+H;Q.length=D.length,E=!0}}else Q[0]!==i.BACK&&(Q[0]=i.BACK,E=!0);E&&i.drawBuffers(Q)}function ut(U){return b!==U?(i.useProgram(U),b=U,!0):!1}let je={[Ii]:i.FUNC_ADD,[Sp]:i.FUNC_SUBTRACT,[bp]:i.FUNC_REVERSE_SUBTRACT};je[Ep]=i.MIN,je[Tp]=i.MAX;let _e={[Tr]:i.ZERO,[wp]:i.ONE,[Ap]:i.SRC_COLOR,[Hu]:i.SRC_ALPHA,[Ip]:i.SRC_ALPHA_SATURATE,[ka]:i.DST_COLOR,[Ba]:i.DST_ALPHA,[Rp]:i.ONE_MINUS_SRC_COLOR,[Gu]:i.ONE_MINUS_SRC_ALPHA,[Pp]:i.ONE_MINUS_DST_COLOR,[Cp]:i.ONE_MINUS_DST_ALPHA,[Lp]:i.CONSTANT_COLOR,[Dp]:i.ONE_MINUS_CONSTANT_COLOR,[Np]:i.CONSTANT_ALPHA,[Up]:i.ONE_MINUS_CONSTANT_ALPHA};function se(U,oe,Q,E,D,H,ce,he,ie,we){if(U===ti){m===!0&&(ze(i.BLEND),m=!1);return}if(m===!1&&(Re(i.BLEND),m=!0),U!==Ec){if(U!==p||we!==S){if((v!==Ii||A!==Ii)&&(i.blendEquation(i.FUNC_ADD),v=Ii,A=Ii),we)switch(U){case Mo:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Vn:i.blendFunc(i.ONE,i.ONE);break;case ku:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case zu:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:Rt("WebGLState: Invalid blending: ",U);break}else switch(U){case Mo:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Vn:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case ku:Rt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case zu:Rt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Rt("WebGLState: Invalid blending: ",U);break}_=null,M=null,C=null,y=null,w.set(0,0,0),F=0,p=U,S=we}return}D=D||oe,H=H||Q,ce=ce||E,(oe!==v||D!==A)&&(i.blendEquationSeparate(je[oe],je[D]),v=oe,A=D),(Q!==_||E!==M||H!==C||ce!==y)&&(i.blendFuncSeparate(_e[Q],_e[E],_e[H],_e[ce]),_=Q,M=E,C=H,y=ce),(he.equals(w)===!1||ie!==F)&&(i.blendColor(he.r,he.g,he.b,ie),w.copy(he),F=ie),p=U,S=!1}function x(U,oe){U.side===Tn?ze(i.CULL_FACE):Re(i.CULL_FACE);let Q=U.side===Dn;oe&&(Q=!Q),Ee(Q),U.blending===Mo&&U.transparent===!1?se(ti):se(U.blending,U.blendEquation,U.blendSrc,U.blendDst,U.blendEquationAlpha,U.blendSrcAlpha,U.blendDstAlpha,U.blendColor,U.blendAlpha,U.premultipliedAlpha),o.setFunc(U.depthFunc),o.setTest(U.depthTest),o.setMask(U.depthWrite),r.setMask(U.colorWrite);let E=U.stencilWrite;a.setTest(E),E&&(a.setMask(U.stencilWriteMask),a.setFunc(U.stencilFunc,U.stencilRef,U.stencilFuncMask),a.setOp(U.stencilFail,U.stencilZFail,U.stencilZPass)),Le(U.polygonOffset,U.polygonOffsetFactor,U.polygonOffsetUnits),U.alphaToCoverage===!0?Re(i.SAMPLE_ALPHA_TO_COVERAGE):ze(i.SAMPLE_ALPHA_TO_COVERAGE)}function Ee(U){I!==U&&(U?i.frontFace(i.CW):i.frontFace(i.CCW),I=U)}function Y(U){U!==yp?(Re(i.CULL_FACE),U!==R&&(U===Bu?i.cullFace(i.BACK):U===_p?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):ze(i.CULL_FACE),R=U}function ye(U){U!==k&&(Z&&i.lineWidth(U),k=U)}function Le(U,oe,Q){U?(Re(i.POLYGON_OFFSET_FILL),(N!==oe||V!==Q)&&(N=oe,V=Q,o.getReversed()&&(oe=-oe,Q=-Q),i.polygonOffset(oe,Q))):ze(i.POLYGON_OFFSET_FILL)}function Xe(U){U?Re(i.SCISSOR_TEST):ze(i.SCISSOR_TEST)}function et(U){U===void 0&&(U=i.TEXTURE0+J-1),fe!==U&&(i.activeTexture(U),fe=U)}function Ge(U,oe,Q){Q===void 0&&(fe===null?Q=i.TEXTURE0+J-1:Q=fe);let E=de[Q];E===void 0&&(E={type:void 0,texture:void 0},de[Q]=E),(E.type!==U||E.texture!==oe)&&(fe!==Q&&(i.activeTexture(Q),fe=Q),i.bindTexture(U,oe||Ne[U]),E.type=U,E.texture=oe)}function W(){let U=de[fe];U!==void 0&&U.type!==void 0&&(i.bindTexture(U.type,null),U.type=void 0,U.texture=void 0)}function gt(){try{i.compressedTexImage2D(...arguments)}catch(U){Rt("WebGLState:",U)}}function tt(){try{i.compressedTexImage3D(...arguments)}catch(U){Rt("WebGLState:",U)}}function ct(){try{i.texSubImage2D(...arguments)}catch(U){Rt("WebGLState:",U)}}function Te(){try{i.texSubImage3D(...arguments)}catch(U){Rt("WebGLState:",U)}}function wt(){try{i.compressedTexSubImage2D(...arguments)}catch(U){Rt("WebGLState:",U)}}function it(){try{i.compressedTexSubImage3D(...arguments)}catch(U){Rt("WebGLState:",U)}}function $e(){try{i.texStorage2D(...arguments)}catch(U){Rt("WebGLState:",U)}}function B(){try{i.texStorage3D(...arguments)}catch(U){Rt("WebGLState:",U)}}function T(){try{i.texImage2D(...arguments)}catch(U){Rt("WebGLState:",U)}}function ae(){try{i.texImage3D(...arguments)}catch(U){Rt("WebGLState:",U)}}function Ie(U){return u[U]!==void 0?u[U]:i.getParameter(U)}function Me(U,oe){u[U]!==oe&&(i.pixelStorei(U,oe),u[U]=oe)}function Fe(U){pe.equals(U)===!1&&(i.scissor(U.x,U.y,U.z,U.w),pe.copy(U))}function q(U){Ce.equals(U)===!1&&(i.viewport(U.x,U.y,U.z,U.w),Ce.copy(U))}function X(U,oe){let Q=c.get(oe);Q===void 0&&(Q=new WeakMap,c.set(oe,Q));let E=Q.get(U);E===void 0&&(E=i.getUniformBlockIndex(oe,U.name),i.uniformBlockBinding(oe,E,E),Q.set(U,E))}function G(U,oe,Q){let D=c.get(oe).get(U);l[D]!==Q&&(i.bindBufferBase(i.UNIFORM_BUFFER,D,Q),l[D]=Q)}function te(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},u={},fe=null,de={},d={},l={},f=new WeakMap,g=[],b=null,m=!1,p=null,v=null,_=null,M=null,A=null,C=null,y=null,w=new nt(0,0,0),F=0,S=!1,I=null,R=null,k=null,N=null,V=null,pe.set(0,0,i.canvas.width,i.canvas.height),Ce.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:Re,disable:ze,bindFramebuffer:at,drawBuffers:qe,useProgram:ut,setBlending:se,setMaterial:x,setFlipSided:Ee,setCullFace:Y,setLineWidth:ye,setPolygonOffset:Le,setScissorTest:Xe,activeTexture:et,bindTexture:Ge,unbindTexture:W,compressedTexImage2D:gt,compressedTexImage3D:tt,texImage2D:T,texImage3D:ae,pixelStorei:Me,getParameter:Ie,updateUBOMapping:X,uniformBlockBinding:G,texStorage2D:$e,texStorage3D:B,texSubImage2D:ct,texSubImage3D:Te,compressedTexSubImage2D:wt,compressedTexSubImage3D:it,scissor:Fe,viewport:q,reset:te}}function B1(i,e,t,n,s,r,o){let a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Ae,h=new WeakMap,u=new Set,d,f=new WeakMap,g=new Set,b=new FinalizationRegistry(B=>g.delete(B)),m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(B,T){return m?new OffscreenCanvas(B,T):ro("canvas")}function v(B,T,ae){let Ie=1,Me=$e(B);if((Me.width>ae||Me.height>ae)&&(Ie=ae/Math.max(Me.width,Me.height)),Ie<1)if(typeof HTMLImageElement<"u"&&B instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&B instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&B instanceof ImageBitmap||typeof VideoFrame<"u"&&B instanceof VideoFrame){let Fe=Math.floor(Ie*Me.width),q=Math.floor(Ie*Me.height);d===void 0&&(d=p(Fe,q));let X=T?p(Fe,q):d;return X.width=Fe,X.height=q,X.getContext("2d").drawImage(B,0,0,Fe,q),yt("WebGLRenderer: Texture has been resized from ("+Me.width+"x"+Me.height+") to ("+Fe+"x"+q+")."),X}else return"data"in B&&yt("WebGLRenderer: Image in DataTexture is too big ("+Me.width+"x"+Me.height+")."),B;return B}function _(B){return B.generateMipmaps}function M(B){i.generateMipmap(B)}function A(B){return B.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:B.isWebGL3DRenderTarget?i.TEXTURE_3D:B.isWebGLArrayRenderTarget||B.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function C(B,T,ae,Ie,Me,Fe=!1){if(B!==null){if(i[B]!==void 0)return i[B];yt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+B+"'")}let q;Ie&&(q=e.get("EXT_texture_norm16"),q||yt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let X=T;if(T===i.RED&&(ae===i.FLOAT&&(X=i.R32F),ae===i.HALF_FLOAT&&(X=i.R16F),ae===i.UNSIGNED_BYTE&&(X=i.R8),ae===i.UNSIGNED_SHORT&&q&&(X=q.R16_EXT),ae===i.SHORT&&q&&(X=q.R16_SNORM_EXT)),T===i.RED_INTEGER&&(ae===i.UNSIGNED_BYTE&&(X=i.R8UI),ae===i.UNSIGNED_SHORT&&(X=i.R16UI),ae===i.UNSIGNED_INT&&(X=i.R32UI),ae===i.BYTE&&(X=i.R8I),ae===i.SHORT&&(X=i.R16I),ae===i.INT&&(X=i.R32I)),T===i.RG&&(ae===i.FLOAT&&(X=i.RG32F),ae===i.HALF_FLOAT&&(X=i.RG16F),ae===i.UNSIGNED_BYTE&&(X=i.RG8),ae===i.UNSIGNED_SHORT&&q&&(X=q.RG16_EXT),ae===i.SHORT&&q&&(X=q.RG16_SNORM_EXT)),T===i.RG_INTEGER&&(ae===i.UNSIGNED_BYTE&&(X=i.RG8UI),ae===i.UNSIGNED_SHORT&&(X=i.RG16UI),ae===i.UNSIGNED_INT&&(X=i.RG32UI),ae===i.BYTE&&(X=i.RG8I),ae===i.SHORT&&(X=i.RG16I),ae===i.INT&&(X=i.RG32I)),T===i.RGB_INTEGER&&(ae===i.UNSIGNED_BYTE&&(X=i.RGB8UI),ae===i.UNSIGNED_SHORT&&(X=i.RGB16UI),ae===i.UNSIGNED_INT&&(X=i.RGB32UI),ae===i.BYTE&&(X=i.RGB8I),ae===i.SHORT&&(X=i.RGB16I),ae===i.INT&&(X=i.RGB32I)),T===i.RGBA_INTEGER&&(ae===i.UNSIGNED_BYTE&&(X=i.RGBA8UI),ae===i.UNSIGNED_SHORT&&(X=i.RGBA16UI),ae===i.UNSIGNED_INT&&(X=i.RGBA32UI),ae===i.BYTE&&(X=i.RGBA8I),ae===i.SHORT&&(X=i.RGBA16I),ae===i.INT&&(X=i.RGBA32I)),T===i.RGB&&(ae===i.UNSIGNED_SHORT&&q&&(X=q.RGB16_EXT),ae===i.SHORT&&q&&(X=q.RGB16_SNORM_EXT),ae===i.UNSIGNED_INT_5_9_9_9_REV&&(X=i.RGB9_E5),ae===i.UNSIGNED_INT_10F_11F_11F_REV&&(X=i.R11F_G11F_B10F)),T===i.RGBA){let G=Fe?oa:kt.getTransfer(Me);ae===i.FLOAT&&(X=i.RGBA32F),ae===i.HALF_FLOAT&&(X=i.RGBA16F),ae===i.UNSIGNED_BYTE&&(X=G===rn?i.SRGB8_ALPHA8:i.RGBA8),ae===i.UNSIGNED_SHORT&&q&&(X=q.RGBA16_EXT),ae===i.SHORT&&q&&(X=q.RGBA16_SNORM_EXT),ae===i.UNSIGNED_SHORT_4_4_4_4&&(X=i.RGBA4),ae===i.UNSIGNED_SHORT_5_5_5_1&&(X=i.RGB5_A1)}return(X===i.R16F||X===i.R32F||X===i.RG16F||X===i.RG32F||X===i.RGBA16F||X===i.RGBA32F)&&e.get("EXT_color_buffer_float"),X}function y(B,T){let ae;return B?T===null||T===qi||T===Bs?ae=i.DEPTH24_STENCIL8:T===bi?ae=i.DEPTH32F_STENCIL8:T===Eo&&(ae=i.DEPTH24_STENCIL8,yt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):T===null||T===qi||T===Bs?ae=i.DEPTH_COMPONENT24:T===bi?ae=i.DEPTH_COMPONENT32F:T===Eo&&(ae=i.DEPTH_COMPONENT16),ae}function w(B,T){return _(B)===!0||B.isFramebufferTexture&&B.minFilter!==Ln&&B.minFilter!==Gn?Math.log2(Math.max(T.width,T.height))+1:B.mipmaps.length>0?B.mipmaps.length:B.isCompressedTexture&&Array.isArray(B.image)?T.mipmaps.length:1}function F(B){let T=new WeakRef(B);n.get(B).__ref=T,g.add(T),b.register(B,T,T)}function S(B){let T=n.get(B).__ref;T!==void 0&&(g.delete(T),b.unregister(T))}function I(B){k(B.target)}function R(B){N(B.target)}function k(B){B.removeEventListener("dispose",I),S(B),J(B),B.isVideoTexture&&h.delete(B),B.isHTMLTexture&&u.delete(B)}function N(B){B.removeEventListener("dispose",R),S(B),ve(B)}function V(){for(let B of g){let T=B.deref();T!==void 0&&(T.isRenderTarget===!0?N(T):k(T))}g.clear(),u.clear()}function J(B){let T=n.get(B);if(T.__webglInit===void 0)return;let ae=B.source,Ie=f.get(ae);if(Ie){let Me=Ie[T.__cacheKey];Me.usedTimes--,Me.usedTimes===0&&Z(B),Object.keys(Ie).length===0&&f.delete(ae)}n.remove(B)}function Z(B){let T=n.get(B);i.deleteTexture(T.__webglTexture);let ae=B.source,Ie=f.get(ae);delete Ie[T.__cacheKey],o.memory.textures--}function ve(B){let T=n.get(B);T.__depthDisposeCallback&&T.__depthDisposeCallback();let ae=B.depthTexture;if(ae&&ae.renderTarget===B&&k(ae),B.isWebGLCubeRenderTarget)for(let Me=0;Me<6;Me++){if(Array.isArray(T.__webglFramebuffer[Me]))for(let Fe=0;Fe<T.__webglFramebuffer[Me].length;Fe++)i.deleteFramebuffer(T.__webglFramebuffer[Me][Fe]);else i.deleteFramebuffer(T.__webglFramebuffer[Me]);T.__webglDepthbuffer&&i.deleteRenderbuffer(T.__webglDepthbuffer[Me])}else{if(Array.isArray(T.__webglFramebuffer))for(let Me=0;Me<T.__webglFramebuffer.length;Me++)i.deleteFramebuffer(T.__webglFramebuffer[Me]);else i.deleteFramebuffer(T.__webglFramebuffer);if(T.__webglDepthbuffer&&i.deleteRenderbuffer(T.__webglDepthbuffer),T.__webglMultisampledFramebuffer&&i.deleteFramebuffer(T.__webglMultisampledFramebuffer),T.__webglColorRenderbuffer)for(let Me=0;Me<T.__webglColorRenderbuffer.length;Me++)T.__webglColorRenderbuffer[Me]&&i.deleteRenderbuffer(T.__webglColorRenderbuffer[Me]);T.__webglDepthRenderbuffer&&i.deleteRenderbuffer(T.__webglDepthRenderbuffer)}let Ie=B.textures;for(let Me=0,Fe=Ie.length;Me<Fe;Me++){let q=n.get(Ie[Me]);q.__webglTexture&&(i.deleteTexture(q.__webglTexture),o.memory.textures--),n.remove(Ie[Me])}n.remove(B)}let j=0;function fe(){j=0}function de(){return j}function Se(B){j=B}function Pe(){let B=j;return B>=s.maxTextures&&yt("WebGLTextures: Trying to use "+(B+1)+" texture units while this GPU supports only "+s.maxTextures),j+=1,B}function pe(B){let T=[];return T.push(B.wrapS),T.push(B.wrapT),T.push(B.wrapR||0),T.push(B.magFilter),T.push(B.minFilter),T.push(B.anisotropy),T.push(B.internalFormat),T.push(B.format),T.push(B.type),T.push(B.generateMipmaps),T.push(B.mipmapsAutoUpdate),T.push(B.premultiplyAlpha),T.push(B.flipY),T.push(B.unpackAlignment),T.push(B.colorSpace),T.join()}function Ce(B,T){let ae=n.get(B);if(B.isVideoTexture&&wt(B),B.isRenderTargetTexture===!1&&B.isExternalTexture!==!0&&B.version>0&&ae.__version!==B.version){let Ie=B.image;if(Ie===null)yt("WebGLRenderer: Texture marked for update but no image data found.");else if(Ie.complete===!1)yt("WebGLRenderer: Texture marked for update but image is incomplete");else{x(ae,B,T);return}}else B.isExternalTexture&&(ae.__webglTexture=B.sourceTexture?B.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,ae.__webglTexture,i.TEXTURE0+T)}function Oe(B,T){let ae=n.get(B);if(B.isRenderTargetTexture===!1&&B.version>0&&ae.__version!==B.version){x(ae,B,T);return}else B.isExternalTexture&&(ae.__webglTexture=B.sourceTexture?B.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,ae.__webglTexture,i.TEXTURE0+T)}function Ne(B,T){let ae=n.get(B);if(B.isRenderTargetTexture===!1&&B.version>0&&ae.__version!==B.version){x(ae,B,T);return}t.bindTexture(i.TEXTURE_3D,ae.__webglTexture,i.TEXTURE0+T)}function Re(B,T){let ae=n.get(B);if(B.version>0&&ae.__version!==B.version){Ee(ae,B,T);return}t.bindTexture(i.TEXTURE_CUBE_MAP,ae.__webglTexture,i.TEXTURE0+T)}let ze={[Yn]:i.REPEAT,[Ai]:i.CLAMP_TO_EDGE,[io]:i.MIRRORED_REPEAT},at={[Ln]:i.NEAREST,[Rc]:i.NEAREST_MIPMAP_NEAREST,[Rr]:i.NEAREST_MIPMAP_LINEAR,[Gn]:i.LINEAR,[bo]:i.LINEAR_MIPMAP_NEAREST,[Li]:i.LINEAR_MIPMAP_LINEAR},qe={[Vp]:i.NEVER,[Qu]:i.ALWAYS,[Wp]:i.LESS,[Ju]:i.LEQUAL,[Xp]:i.EQUAL,[ju]:i.GEQUAL,[qp]:i.GREATER,[Yp]:i.NOTEQUAL};function ut(B,T){if(T.type===bi&&e.has("OES_texture_float_linear")===!1&&(T.magFilter===Gn||T.magFilter===bo||T.magFilter===Rr||T.magFilter===Li||T.minFilter===Gn||T.minFilter===bo||T.minFilter===Rr||T.minFilter===Li)&&yt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(B,i.TEXTURE_WRAP_S,ze[T.wrapS]),i.texParameteri(B,i.TEXTURE_WRAP_T,ze[T.wrapT]),(B===i.TEXTURE_3D||B===i.TEXTURE_2D_ARRAY)&&i.texParameteri(B,i.TEXTURE_WRAP_R,ze[T.wrapR]),i.texParameteri(B,i.TEXTURE_MAG_FILTER,at[T.magFilter]),i.texParameteri(B,i.TEXTURE_MIN_FILTER,at[T.minFilter]),T.compareFunction&&(i.texParameteri(B,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(B,i.TEXTURE_COMPARE_FUNC,qe[T.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(T.magFilter===Ln||T.minFilter!==Rr&&T.minFilter!==Li||T.type===bi&&e.has("OES_texture_float_linear")===!1)return;if(T.anisotropy>1||n.get(T).__currentAnisotropy){let ae=e.get("EXT_texture_filter_anisotropic");i.texParameterf(B,ae.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(T.anisotropy,s.getMaxAnisotropy())),n.get(T).__currentAnisotropy=T.anisotropy}}}function je(B,T){let ae=!1;B.__webglInit===void 0&&(B.__webglInit=!0,T.addEventListener("dispose",I),F(T));let Ie=T.source,Me=f.get(Ie);Me===void 0&&(Me={},f.set(Ie,Me));let Fe=pe(T);if(Fe!==B.__cacheKey){Me[Fe]===void 0&&(Me[Fe]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,ae=!0),Me[Fe].usedTimes++;let q=Me[B.__cacheKey];q!==void 0&&(Me[B.__cacheKey].usedTimes--,q.usedTimes===0&&Z(T)),B.__cacheKey=Fe,B.__webglTexture=Me[Fe].texture}return ae}function _e(B,T,ae){return Math.floor(Math.floor(B/ae)/T)}function se(B,T,ae,Ie){let Fe=B.updateRanges;if(Fe.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,T.width,T.height,ae,Ie,T.data);else{Fe.sort((U,oe)=>U.start-oe.start);let q=0;for(let U=1;U<Fe.length;U++){let oe=Fe[q],Q=Fe[U],E=oe.start+oe.count,D=_e(Q.start,T.width,4),H=_e(oe.start,T.width,4);Q.start<=E+1&&D===H&&_e(Q.start+Q.count-1,T.width,4)===D?oe.count=Math.max(oe.count,Q.start+Q.count-oe.start):(++q,Fe[q]=Q)}Fe.length=q+1;let X=t.getParameter(i.UNPACK_ROW_LENGTH),G=t.getParameter(i.UNPACK_SKIP_PIXELS),te=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,T.width);for(let U=0,oe=Fe.length;U<oe;U++){let Q=Fe[U],E=Math.floor(Q.start/4),D=Math.ceil(Q.count/4),H=E%T.width,ce=Math.floor(E/T.width),he=D,ie=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,H),t.pixelStorei(i.UNPACK_SKIP_ROWS,ce),t.texSubImage2D(i.TEXTURE_2D,0,H,ce,he,ie,ae,Ie,T.data)}B.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,X),t.pixelStorei(i.UNPACK_SKIP_PIXELS,G),t.pixelStorei(i.UNPACK_SKIP_ROWS,te)}}function x(B,T,ae){let Ie=i.TEXTURE_2D;(T.isDataArrayTexture||T.isCompressedArrayTexture)&&(Ie=i.TEXTURE_2D_ARRAY),T.isData3DTexture&&(Ie=i.TEXTURE_3D);let Me=je(B,T),Fe=T.source;t.bindTexture(Ie,B.__webglTexture,i.TEXTURE0+ae);let q=n.get(Fe);if(Fe.version!==q.__version||Me===!0){if(t.activeTexture(i.TEXTURE0+ae),(typeof ImageBitmap<"u"&&T.image instanceof ImageBitmap)===!1){let ie=kt.getPrimaries(kt.workingColorSpace),we=T.colorSpace===ks?null:kt.getPrimaries(T.colorSpace),De=T.colorSpace===ks||ie===we?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,T.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,T.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,De)}t.pixelStorei(i.UNPACK_ALIGNMENT,T.unpackAlignment);let G=v(T.image,!1,s.maxTextureSize);G=it(T,G);let te=r.convert(T.format,T.colorSpace),U=r.convert(T.type),oe=C(T.internalFormat,te,U,T.normalized,T.colorSpace,T.isVideoTexture);ut(Ie,T);let Q,E=T.mipmaps,D=T.isVideoTexture!==!0,H=q.__version===void 0||Me===!0,ce=Fe.dataReady,he=w(T,G);if(T.isDepthTexture)oe=y(T.format===Yi,T.type),H&&(D?t.texStorage2D(i.TEXTURE_2D,1,oe,G.width,G.height):t.texImage2D(i.TEXTURE_2D,0,oe,G.width,G.height,0,te,U,null));else if(T.isDataTexture)if(E.length>0){D&&H&&t.texStorage2D(i.TEXTURE_2D,he,oe,E[0].width,E[0].height);for(let ie=0,we=E.length;ie<we;ie++)Q=E[ie],D?ce&&t.texSubImage2D(i.TEXTURE_2D,ie,0,0,Q.width,Q.height,te,U,Q.data):t.texImage2D(i.TEXTURE_2D,ie,oe,Q.width,Q.height,0,te,U,Q.data);T.generateMipmaps=!1}else D?(H&&t.texStorage2D(i.TEXTURE_2D,he,oe,G.width,G.height),ce&&se(T,G,te,U)):t.texImage2D(i.TEXTURE_2D,0,oe,G.width,G.height,0,te,U,G.data);else if(T.isCompressedTexture)if(T.isCompressedArrayTexture){D&&H&&t.texStorage3D(i.TEXTURE_2D_ARRAY,he,oe,E[0].width,E[0].height,G.depth);for(let ie=0,we=E.length;ie<we;ie++)if(Q=E[ie],T.format!==vi)if(te!==null)if(D){if(ce)if(T.layerUpdates.size>0){let De=hd(Q.width,Q.height,T.format,T.type);for(let ue of T.layerUpdates){let Ve=Q.data.subarray(ue*De/Q.data.BYTES_PER_ELEMENT,(ue+1)*De/Q.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ie,0,0,ue,Q.width,Q.height,1,te,Ve)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ie,0,0,0,Q.width,Q.height,G.depth,te,Q.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,ie,oe,Q.width,Q.height,G.depth,0,Q.data,0,0);else yt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else D?ce&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,ie,0,0,0,Q.width,Q.height,G.depth,te,U,Q.data):t.texImage3D(i.TEXTURE_2D_ARRAY,ie,oe,Q.width,Q.height,G.depth,0,te,U,Q.data);T.layerUpdates.size>0&&T.clearLayerUpdates()}else{D&&H&&t.texStorage2D(i.TEXTURE_2D,he,oe,E[0].width,E[0].height);for(let ie=0,we=E.length;ie<we;ie++)Q=E[ie],T.format!==vi?te!==null?D?ce&&t.compressedTexSubImage2D(i.TEXTURE_2D,ie,0,0,Q.width,Q.height,te,Q.data):t.compressedTexImage2D(i.TEXTURE_2D,ie,oe,Q.width,Q.height,0,Q.data):yt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):D?ce&&t.texSubImage2D(i.TEXTURE_2D,ie,0,0,Q.width,Q.height,te,U,Q.data):t.texImage2D(i.TEXTURE_2D,ie,oe,Q.width,Q.height,0,te,U,Q.data)}else if(T.isDataArrayTexture)if(D){if(H&&t.texStorage3D(i.TEXTURE_2D_ARRAY,he,oe,G.width,G.height,G.depth),ce)if(T.layerUpdates.size>0){let ie=hd(G.width,G.height,T.format,T.type);for(let we of T.layerUpdates){let De=G.data.subarray(we*ie/G.data.BYTES_PER_ELEMENT,(we+1)*ie/G.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,we,G.width,G.height,1,te,U,De)}T.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,G.width,G.height,G.depth,te,U,G.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,oe,G.width,G.height,G.depth,0,te,U,G.data);else if(T.isData3DTexture)D?(H&&t.texStorage3D(i.TEXTURE_3D,he,oe,G.width,G.height,G.depth),ce&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,G.width,G.height,G.depth,te,U,G.data)):t.texImage3D(i.TEXTURE_3D,0,oe,G.width,G.height,G.depth,0,te,U,G.data);else if(T.isFramebufferTexture){if(H)if(D)t.texStorage2D(i.TEXTURE_2D,he,oe,G.width,G.height);else{let ie=G.width,we=G.height;for(let De=0;De<he;De++)t.texImage2D(i.TEXTURE_2D,De,oe,ie,we,0,te,U,null),ie>>=1,we>>=1}}else if(T.isHTMLTexture){if("texElementImage2D"in i){let ie=i.canvas;if(ie.hasAttribute("layoutsubtree")||ie.setAttribute("layoutsubtree","true"),G.parentNode!==ie){ie.appendChild(G),u.add(T),ie.onpaint=we=>{let De=we.changedElements;for(let ue of u)De.includes(ue.image)&&(ue.needsUpdate=!0)},ie.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,G);else{let De=i.RGBA,ue=i.RGBA,Ve=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,De,ue,Ve,G)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(E.length>0){if(D&&H){let ie=$e(E[0]);t.texStorage2D(i.TEXTURE_2D,he,oe,ie.width,ie.height)}for(let ie=0,we=E.length;ie<we;ie++)Q=E[ie],D?ce&&t.texSubImage2D(i.TEXTURE_2D,ie,0,0,te,U,Q):t.texImage2D(i.TEXTURE_2D,ie,oe,te,U,Q);T.generateMipmaps=!1}else if(D){if(H){let ie=$e(G);t.texStorage2D(i.TEXTURE_2D,he,oe,ie.width,ie.height)}ce&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,te,U,G)}else t.texImage2D(i.TEXTURE_2D,0,oe,te,U,G);_(T)&&T.mipmapsAutoUpdate===!0&&M(Ie),q.__version=Fe.version,T.onUpdate&&T.onUpdate(T)}B.__version=T.version}function Ee(B,T,ae){if(T.image.length!==6)return;let Ie=je(B,T),Me=T.source;t.bindTexture(i.TEXTURE_CUBE_MAP,B.__webglTexture,i.TEXTURE0+ae);let Fe=n.get(Me);if(Me.version!==Fe.__version||Ie===!0){t.activeTexture(i.TEXTURE0+ae);let q=kt.getPrimaries(kt.workingColorSpace),X=T.colorSpace===ks?null:kt.getPrimaries(T.colorSpace),G=T.colorSpace===ks||q===X?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,T.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,T.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,T.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,G);let te=T.isCompressedTexture||T.image[0].isCompressedTexture,U=T.image[0]&&T.image[0].isDataTexture,oe=[];for(let ue=0;ue<6;ue++)!te&&!U?oe[ue]=v(T.image[ue],!0,s.maxCubemapSize):oe[ue]=U?T.image[ue].image:T.image[ue],oe[ue]=it(T,oe[ue]);let Q=oe[0],E=r.convert(T.format,T.colorSpace),D=r.convert(T.type),H=C(T.internalFormat,E,D,T.normalized,T.colorSpace),ce=T.isVideoTexture!==!0,he=Fe.__version===void 0||Ie===!0,ie=Me.dataReady,we=w(T,Q);ut(i.TEXTURE_CUBE_MAP,T);let De;if(T.isDepthTexture){if(H=y(T.format===Yi,T.type),he)if(ce)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,H,Q.width,Q.height);else for(let ue=0;ue<6;ue++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0,H,Q.width,Q.height,0,E,D,null)}else if(te){ce&&he&&t.texStorage2D(i.TEXTURE_CUBE_MAP,we,H,Q.width,Q.height);for(let ue=0;ue<6;ue++){De=oe[ue].mipmaps;for(let Ve=0;Ve<De.length;Ve++){let Ze=De[Ve];T.format!==vi?E!==null?ce?ie&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,Ve,0,0,Ze.width,Ze.height,E,Ze.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,Ve,H,Ze.width,Ze.height,0,Ze.data):yt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):ce?ie&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,Ve,0,0,Ze.width,Ze.height,E,D,Ze.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,Ve,H,Ze.width,Ze.height,0,E,D,Ze.data)}}}else{if(De=T.mipmaps,ce&&he){De.length>0&&we++;let ue=$e(oe[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,we,H,ue.width,ue.height)}for(let ue=0;ue<6;ue++)if(U){ce?ie&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0,0,0,oe[ue].width,oe[ue].height,E,D,oe[ue].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0,H,oe[ue].width,oe[ue].height,0,E,D,oe[ue].data);for(let Ve=0;Ve<De.length;Ve++){let Tt=De[Ve].image[ue].image;ce?ie&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,Ve+1,0,0,Tt.width,Tt.height,E,D,Tt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,Ve+1,H,Tt.width,Tt.height,0,E,D,Tt.data)}}else{ce?ie&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0,0,0,E,D,oe[ue]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0,H,E,D,oe[ue]);for(let Ve=0;Ve<De.length;Ve++){let Ze=De[Ve];ce?ie&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,Ve+1,0,0,E,D,Ze.image[ue]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ue,Ve+1,H,E,D,Ze.image[ue])}}}_(T)&&T.mipmapsAutoUpdate===!0&&M(i.TEXTURE_CUBE_MAP),Fe.__version=Me.version,T.onUpdate&&T.onUpdate(T)}B.__version=T.version}function Y(B,T,ae,Ie,Me,Fe){let q=r.convert(ae.format,ae.colorSpace),X=r.convert(ae.type),G=C(ae.internalFormat,q,X,ae.normalized,ae.colorSpace),te=n.get(T),U=n.get(ae);if(U.__renderTarget=T,!te.__hasExternalTextures){let oe=Math.max(1,T.width>>Fe),Q=Math.max(1,T.height>>Fe);Me===i.TEXTURE_3D||Me===i.TEXTURE_2D_ARRAY?t.texImage3D(Me,Fe,G,oe,Q,T.depth,0,q,X,null):t.texImage2D(Me,Fe,G,oe,Q,0,q,X,null)}t.bindFramebuffer(i.FRAMEBUFFER,B),Te(T)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ie,Me,U.__webglTexture,0,ct(T)):(Me===i.TEXTURE_2D||Me>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&Me<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,Ie,Me,U.__webglTexture,Fe),t.bindFramebuffer(i.FRAMEBUFFER,null)}function ye(B,T,ae){if(i.bindRenderbuffer(i.RENDERBUFFER,B),T.depthBuffer){let Ie=T.depthTexture,Me=Ie&&Ie.isDepthTexture?Ie.type:null,Fe=y(T.stencilBuffer,Me),q=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;Te(T)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ct(T),Fe,T.width,T.height):ae?i.renderbufferStorageMultisample(i.RENDERBUFFER,ct(T),Fe,T.width,T.height):i.renderbufferStorage(i.RENDERBUFFER,Fe,T.width,T.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,q,i.RENDERBUFFER,B)}else{let Ie=T.textures;for(let Me=0;Me<Ie.length;Me++){let Fe=Ie[Me],q=r.convert(Fe.format,Fe.colorSpace),X=r.convert(Fe.type),G=C(Fe.internalFormat,q,X,Fe.normalized,Fe.colorSpace);Te(T)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ct(T),G,T.width,T.height):ae?i.renderbufferStorageMultisample(i.RENDERBUFFER,ct(T),G,T.width,T.height):i.renderbufferStorage(i.RENDERBUFFER,G,T.width,T.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Le(B,T,ae){let Ie=T.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,B),!(T.depthTexture&&T.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let Me=n.get(T.depthTexture);Me.__renderTarget=T;let Fe=Ie?T.depthTexture.image[0]:T.depthTexture.image;(!Me.__webglTexture||Fe.width!==T.width||Fe.height!==T.height)&&(Fe.width=T.width,Fe.height=T.height,T.depthTexture.needsUpdate=!0),Ie?Re(T.depthTexture,0):Ce(T.depthTexture,0);let q=Me.__webglTexture,X=ct(T),G=Ie?i.TEXTURE_CUBE_MAP_POSITIVE_X+ae:i.TEXTURE_2D,te=T.depthTexture.format===Yi?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(T.depthTexture.format===Ts)Te(T)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,te,G,q,0,X):i.framebufferTexture2D(i.FRAMEBUFFER,te,G,q,0);else if(T.depthTexture.format===Yi)Te(T)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,te,G,q,0,X):i.framebufferTexture2D(i.FRAMEBUFFER,te,G,q,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Xe(B){let T=n.get(B),ae=B.isWebGLCubeRenderTarget===!0;if(T.__boundDepthTexture!==B.depthTexture){let Ie=B.depthTexture;if(T.__depthDisposeCallback&&T.__depthDisposeCallback(),Ie){let Me=()=>{delete T.__boundDepthTexture,delete T.__depthDisposeCallback,Ie.removeEventListener("dispose",Me)};Ie.addEventListener("dispose",Me),T.__depthDisposeCallback=Me}T.__boundDepthTexture=Ie}if(B.depthTexture&&!T.__autoAllocateDepthBuffer)if(ae)for(let Ie=0;Ie<6;Ie++)Le(T.__webglFramebuffer[Ie],B,Ie);else B.texture.mipmaps.length>0?Le(T.__webglFramebuffer[0],B,0):Le(T.__webglFramebuffer,B,0);else if(ae){T.__webglDepthbuffer=[];for(let Ie=0;Ie<6;Ie++)if(t.bindFramebuffer(i.FRAMEBUFFER,T.__webglFramebuffer[Ie]),T.__webglDepthbuffer[Ie]===void 0)T.__webglDepthbuffer[Ie]=i.createRenderbuffer(),ye(T.__webglDepthbuffer[Ie],B,!1);else{let Me=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Fe=T.__webglDepthbuffer[Ie];i.bindRenderbuffer(i.RENDERBUFFER,Fe),i.framebufferRenderbuffer(i.FRAMEBUFFER,Me,i.RENDERBUFFER,Fe)}}else if(B.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,T.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,T.__webglFramebuffer),T.__webglDepthbuffer===void 0)T.__webglDepthbuffer=i.createRenderbuffer(),ye(T.__webglDepthbuffer,B,!1);else{let Me=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Fe=T.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Fe),i.framebufferRenderbuffer(i.FRAMEBUFFER,Me,i.RENDERBUFFER,Fe)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function et(B,T,ae){let Ie=n.get(B);T!==void 0&&Y(Ie.__webglFramebuffer,B,B.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),ae!==void 0&&Xe(B)}function Ge(B){let T=B.texture,ae=n.get(B),Ie=n.get(T);B.addEventListener("dispose",R),F(B);let Me=B.textures,Fe=B.isWebGLCubeRenderTarget===!0,q=Me.length>1;if(q||(Ie.__webglTexture===void 0&&(Ie.__webglTexture=i.createTexture()),Ie.__version=T.version,o.memory.textures++),Fe){ae.__webglFramebuffer=[];for(let X=0;X<6;X++)if(T.mipmaps.length>0){ae.__webglFramebuffer[X]=[];for(let G=0;G<T.mipmaps.length;G++)ae.__webglFramebuffer[X][G]=i.createFramebuffer()}else ae.__webglFramebuffer[X]=i.createFramebuffer()}else{if(T.mipmaps.length>0){ae.__webglFramebuffer=[];for(let X=0;X<T.mipmaps.length;X++)ae.__webglFramebuffer[X]=i.createFramebuffer()}else ae.__webglFramebuffer=i.createFramebuffer();if(q)for(let X=0,G=Me.length;X<G;X++){let te=n.get(Me[X]);te.__webglTexture===void 0&&(te.__webglTexture=i.createTexture(),o.memory.textures++)}if(B.samples>0&&Te(B)===!1){ae.__webglMultisampledFramebuffer=i.createFramebuffer(),ae.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,ae.__webglMultisampledFramebuffer);for(let X=0;X<Me.length;X++){let G=Me[X];ae.__webglColorRenderbuffer[X]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,ae.__webglColorRenderbuffer[X]);let te=r.convert(G.format,G.colorSpace),U=r.convert(G.type),oe=C(G.internalFormat,te,U,G.normalized,G.colorSpace,B.isXRRenderTarget===!0),Q=ct(B);i.renderbufferStorageMultisample(i.RENDERBUFFER,Q,oe,B.width,B.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+X,i.RENDERBUFFER,ae.__webglColorRenderbuffer[X])}i.bindRenderbuffer(i.RENDERBUFFER,null),B.depthBuffer&&(ae.__webglDepthRenderbuffer=i.createRenderbuffer(),ye(ae.__webglDepthRenderbuffer,B,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(Fe){t.bindTexture(i.TEXTURE_CUBE_MAP,Ie.__webglTexture),ut(i.TEXTURE_CUBE_MAP,T);for(let X=0;X<6;X++)if(T.mipmaps.length>0)for(let G=0;G<T.mipmaps.length;G++)Y(ae.__webglFramebuffer[X][G],B,T,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+X,G);else Y(ae.__webglFramebuffer[X],B,T,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+X,0);_(T)?M(i.TEXTURE_CUBE_MAP):T.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,T.mipmaps.length-1),t.unbindTexture()}else if(q){for(let X=0,G=Me.length;X<G;X++){let te=Me[X],U=n.get(te),oe=i.TEXTURE_2D;(B.isWebGL3DRenderTarget||B.isWebGLArrayRenderTarget)&&(oe=B.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(oe,U.__webglTexture),ut(oe,te),Y(ae.__webglFramebuffer,B,te,i.COLOR_ATTACHMENT0+X,oe,0),_(te)&&M(oe)}t.unbindTexture()}else{let X=i.TEXTURE_2D;if((B.isWebGL3DRenderTarget||B.isWebGLArrayRenderTarget)&&(X=B.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(X,Ie.__webglTexture),ut(X,T),T.mipmaps.length>0)for(let G=0;G<T.mipmaps.length;G++)Y(ae.__webglFramebuffer[G],B,T,i.COLOR_ATTACHMENT0,X,G);else Y(ae.__webglFramebuffer,B,T,i.COLOR_ATTACHMENT0,X,0);_(T)?M(X):T.mipmaps.length>0&&i.texParameteri(X,i.TEXTURE_MAX_LEVEL,T.mipmaps.length-1),t.unbindTexture()}B.depthBuffer&&Xe(B)}function W(B){let T=B.textures;for(let ae=0,Ie=T.length;ae<Ie;ae++){let Me=T[ae];if(_(Me)&&Me.mipmapsAutoUpdate===!0){let Fe=A(B),q=n.get(Me).__webglTexture;t.bindTexture(Fe,q),M(Fe),t.unbindTexture()}}}let gt=[];function tt(B){if(B.samples>0){if(Te(B)===!1){let T=B.textures,ae=B.width,Ie=B.height,Me=i.COLOR_BUFFER_BIT,Fe=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,q=n.get(B),X=T.length>1;if(X)for(let te=0;te<T.length;te++)t.bindFramebuffer(i.FRAMEBUFFER,q.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+te,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,q.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+te,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,q.__webglMultisampledFramebuffer),B.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglFramebuffer);for(let te=0;te<T.length;te++){if(B.resolveDepthBuffer&&(B.depthBuffer&&(Me|=i.DEPTH_BUFFER_BIT),B.stencilBuffer&&B.resolveStencilBuffer&&(Me|=i.STENCIL_BUFFER_BIT)),X){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,q.__webglColorRenderbuffer[te]);let U=n.get(T[te]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,U,0)}i.blitFramebuffer(0,0,ae,Ie,0,0,ae,Ie,Me,i.NEAREST),l===!0&&(gt.length=0,gt.push(i.COLOR_ATTACHMENT0+te),B.depthBuffer&&B.storeMultisampledDepthBuffer===!1&&gt.push(Fe),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,gt))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),X)for(let te=0;te<T.length;te++){t.bindFramebuffer(i.FRAMEBUFFER,q.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+te,i.RENDERBUFFER,q.__webglColorRenderbuffer[te]);let U=n.get(T[te]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,q.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+te,i.TEXTURE_2D,U,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglMultisampledFramebuffer)}else if(B.depthBuffer&&B.storeMultisampledDepthBuffer===!1&&l){let T=B.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[T])}}}function ct(B){return Math.min(s.maxSamples,B.samples)}function Te(B){let T=n.get(B);return B.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&T.__useRenderToTexture!==!1}function wt(B){let T=o.render.frame;h.get(B)!==T&&(h.set(B,T),B.update())}function it(B,T){let ae=B.colorSpace,Ie=B.format,Me=B.type;return B.isCompressedTexture===!0||B.isVideoTexture===!0||ae!==ui&&ae!==ks&&(kt.getTransfer(ae)===rn?(Ie!==vi||Me!==oi)&&yt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Rt("WebGLTextures: Unsupported texture color space:",ae)),T}function $e(B){return typeof HTMLImageElement<"u"&&B instanceof HTMLImageElement?(c.width=B.naturalWidth||B.width,c.height=B.naturalHeight||B.height):typeof VideoFrame<"u"&&B instanceof VideoFrame?(c.width=B.displayWidth,c.height=B.displayHeight):(c.width=B.width,c.height=B.height),c}this.allocateTextureUnit=Pe,this.resetTextureUnits=fe,this.getTextureUnits=de,this.setTextureUnits=Se,this.setTexture2D=Ce,this.setTexture2DArray=Oe,this.setTexture3D=Ne,this.setTextureCube=Re,this.rebindTextures=et,this.setupRenderTarget=Ge,this.updateRenderTargetMipmap=W,this.updateMultisampleRenderTarget=tt,this.setupDepthRenderbuffer=Xe,this.setupFrameBufferTexture=Y,this.useMultisampledRTT=Te,this.dispose=V}function k1(i,e){function t(n,s=ks){let r,o=kt.getTransfer(s);if(n===oi)return i.UNSIGNED_BYTE;if(n===Pc)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Ic)return i.UNSIGNED_SHORT_5_5_5_1;if(n===qu)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Yu)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Wu)return i.BYTE;if(n===Xu)return i.SHORT;if(n===Eo)return i.UNSIGNED_SHORT;if(n===Cc)return i.INT;if(n===qi)return i.UNSIGNED_INT;if(n===bi)return i.FLOAT;if(n===kn)return i.HALF_FLOAT;if(n===Ku)return i.ALPHA;if(n===Zu)return i.RGB;if(n===vi)return i.RGBA;if(n===Ts)return i.DEPTH_COMPONENT;if(n===Yi)return i.DEPTH_STENCIL;if(n===Lc)return i.RED;if(n===Dc)return i.RED_INTEGER;if(n===ir)return i.RG;if(n===Nc)return i.RG_INTEGER;if(n===Uc)return i.RGBA_INTEGER;if(n===qa||n===Ya||n===Ka||n===Za)if(o===rn)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===qa)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Ya)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Ka)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Za)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===qa)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Ya)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Ka)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Za)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Fc||n===Oc||n===Bc||n===kc)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Fc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Oc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Bc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===kc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===zc||n===Hc||n===Gc||n===Vc||n===Wc||n===$a||n===Xc)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===zc||n===Hc)return o===rn?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Gc)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Vc)return r.COMPRESSED_R11_EAC;if(n===Wc)return r.COMPRESSED_SIGNED_R11_EAC;if(n===$a)return r.COMPRESSED_RG11_EAC;if(n===Xc)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===qc||n===Yc||n===Kc||n===Zc||n===$c||n===Jc||n===jc||n===Qc||n===eh||n===th||n===nh||n===ih||n===sh||n===rh)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===qc)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Yc)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Kc)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Zc)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===$c)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Jc)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===jc)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Qc)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===eh)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===th)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===nh)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===ih)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===sh)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===rh)return o===rn?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===oh||n===ah||n===lh)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===oh)return o===rn?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===ah)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===lh)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===ch||n===hh||n===Ja||n===uh)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===ch)return r.COMPRESSED_RED_RGTC1_EXT;if(n===hh)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ja)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===uh)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Bs?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}function V1(i,e){function t(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,ad(i)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,v,_,M){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?r(m,p):p.isMeshLambertMaterial?(r(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(r(m,p),u(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(r(m,p),d(m,p),p.isMeshPhysicalMaterial&&f(m,p,M)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),b(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(o(m,p),p.isLineDashedMaterial&&a(m,p)):p.isPointsMaterial?l(m,p,v,_):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,t(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===Dn&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,t(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===Dn&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,t(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,t(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,t(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let v=e.get(p),_=v.envMap,M=v.envMapRotation;_&&(m.envMap.value=_,m.envMapRotation.value.setFromMatrix4(G1.makeRotationFromEuler(M)).transpose(),_.isCubeTexture&&_.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(Om),m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,t(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,t(p.aoMap,m.aoMapTransform))}function o(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform))}function a(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function l(m,p,v,_){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*v,m.scale.value=_*.5,p.map&&(m.map.value=p.map,t(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function u(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function d(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,t(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,t(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function f(m,p,v){m.ior.value=p.ior,p.diffuseRoughness>0&&(m.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=p.diffuseRoughnessMap,t(p.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,t(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,t(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,t(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,t(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,t(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Dn&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.retroreflectivity>0&&(m.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,t(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,t(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=v.texture,m.transmissionSamplerSize.value.set(v.width,v.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,t(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,t(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,t(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,t(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,t(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function b(m,p){let v=e.get(p).light;m.referencePosition.value.setFromMatrixPosition(v.matrixWorld),m.nearDistance.value=v.shadow.camera.near,m.farDistance.value=v.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function W1(i,e,t,n){let s={},r={};function o(v,_){let M=_.program;n.uniformBlockBinding(v,M,s[v.id])}function a(v,_){let M=s[v.id];M===void 0&&(g(v),M=l(v),s[v.id]=M,v.addEventListener("dispose",m));let A=_.program;n.updateUBOMapping(v,A);let C=e.render.frame;r[v.id]!==C&&(c(v),r[v.id]=C)}function l(v){let _=i.createBuffer(),M=v.__size,A=v.usage;return i.bindBuffer(i.UNIFORM_BUFFER,_),i.bufferData(i.UNIFORM_BUFFER,M,A),i.bindBuffer(i.UNIFORM_BUFFER,null),_}function c(v){let _=s[v.id],M=v.uniforms,A=v.__cache;i.bindBuffer(i.UNIFORM_BUFFER,_);for(let C=0,y=M.length;C<y;C++){let w=M[C];if(Array.isArray(w))for(let F=0,S=w.length;F<S;F++)h(w[F],C,F,A);else h(w,C,0,A)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(v,_,M,A){if(d(v,_,M,A)===!0){let C=v.__offset,y=v.value;if(Array.isArray(y)){let w=0;for(let F=0;F<y.length;F++){let S=y[F],I=b(S,!0);u(S,v.__data,w),w+=I.storage/Float32Array.BYTES_PER_ELEMENT}}else u(y,v.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,C,v.__data)}}function u(v,_,M){typeof v=="number"||typeof v=="boolean"?_[M]=v:v.isMatrix3?(_[M]=v.elements[0],_[M+1]=v.elements[1],_[M+2]=v.elements[2],_[M+3]=0,_[M+4]=v.elements[3],_[M+5]=v.elements[4],_[M+6]=v.elements[5],_[M+7]=0,_[M+8]=v.elements[6],_[M+9]=v.elements[7],_[M+10]=v.elements[8],_[M+11]=0):ArrayBuffer.isView(v)?_.set(v.subarray(0,_.length-M),M):v.toArray(_,M)}function d(v,_,M,A){let C=v.value,y=_+"_"+M;if(Array.isArray(C)){A[y]===void 0&&(A[y]=[]);let w=A[y],F=!1;for(let S=0;S<C.length;S++)f(C[S],w,S)===!0&&(F=!0);return F}return f(C,A,y)}function f(v,_,M){if(_[M]===void 0)return typeof v=="number"||typeof v=="boolean"?_[M]=v:ArrayBuffer.isView(v)?_[M]=v.slice():_[M]=v.clone(),!0;{let A=_[M];if(typeof v=="number"||typeof v=="boolean"){if(A!==v)return _[M]=v,!0}else{if(ArrayBuffer.isView(v))return!0;if(A.equals(v)===!1)return A.copy(v),!0}}return!1}function g(v){let _=v.uniforms,M=0,A=16;for(let y=0,w=_.length;y<w;y++){let F=Array.isArray(_[y])?_[y]:[_[y]];for(let S=0,I=F.length;S<I;S++){let R=F[S],k=Array.isArray(R.value)?R.value:[R.value],N=Array.isArray(_[y])||Array.isArray(R.value),V=M;for(let Z=0,ve=k.length;Z<ve;Z++){let j=k[Z],fe=b(j,N),de=M%A,Se=de%fe.boundary,Pe=de+Se;M+=Se,Pe!==0&&A-Pe<fe.storage&&(M+=A-Pe),Z===0&&(V=M),M+=fe.storage}let J=R.type==="int"?Int32Array:R.type==="uint"?Uint32Array:Float32Array;R.__data=new J((M-V)/Float32Array.BYTES_PER_ELEMENT),R.__offset=V}}let C=M%A;return C>0&&(M+=A-C),v.__size=M,v.__cache={},this}function b(v,_){let M={boundary:0,storage:0};return typeof v=="number"||typeof v=="boolean"?(M.boundary=4,M.storage=4):v.isVector2?(M.boundary=8,M.storage=8):v.isVector3||v.isColor?(M.boundary=16,M.storage=12):v.isVector4?(M.boundary=16,M.storage=16):v.isMatrix3?(M.boundary=16,M.storage=48):v.isMatrix4?(M.boundary=16,M.storage=64):v.isTexture?yt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(v)?(M.boundary=16,M.storage=v.byteLength):yt("WebGLRenderer: Unsupported uniform value type.",v),_===!0&&(M.boundary=16,M.storage=Math.ceil(M.storage/16)*16),M}function m(v){let _=v.target;_.removeEventListener("dispose",m),i.deleteBuffer(s[_.id]),delete s[_.id],delete r[_.id]}function p(){for(let v in s)i.deleteBuffer(s[v]);s={},r={}}return{bind:o,update:a,dispose:p}}function q1(){return cs===null&&(cs=new is(X1,16,16,ir,kn),cs.name="DFG_LUT",cs.minFilter=Gn,cs.magFilter=Gn,cs.wrapS=Ai,cs.wrapT=Ai,cs.generateMipmaps=!1,cs.needsUpdate=!0),cs}var cx,hx,ux,dx,fx,px,mx,gx,xx,vx,yx,_x,Mx,Sx,bx,Ex,Tx,wx,Ax,Rx,Cx,Px,Ix,Lx,Dx,Nx,Ux,Fx,Ox,Bx,kx,zx,Hx,Gx,Vx,Wx,Xx,qx,Yx,Kx,Zx,$x,Jx,jx,Qx,ev,tv,nv,iv,sv,rv,ov,av,lv,cv,hv,uv,dv,fv,pv,mv,gv,xv,vv,yv,_v,Mv,Sv,bv,Ev,Tv,wv,Av,Rv,Cv,Pv,Iv,Lv,Dv,Nv,Uv,Fv,Ov,Bv,kv,zv,Hv,Gv,Vv,Wv,Xv,qv,Yv,Kv,Zv,$v,Jv,jv,Qv,ey,ty,ny,iy,sy,ry,oy,ay,ly,cy,hy,uy,dy,fy,py,my,gy,xy,vy,yy,_y,My,Sy,by,Ey,Ty,wy,Ay,Ry,Cy,Py,Iy,Ly,Dy,Ny,Uy,Fy,Oy,By,ky,zy,Hy,zt,rt,hs,ph,Gy,Rm,tl,om,Ky,Zy,Cm,Pm,$y,Jy,jy,Ro,c_,Im,Lm,Dm,Nm,Um,Fm,hm,um,dm,fm,pm,pd,md,gd,dd,Ao,j_,Q_,xm,i1,mh,c1,u1,f1,m1,x1,_1,vd,yd,R1,L1,D1,N1,U1,wm,Qa,fd,z1,H1,_d,Md,G1,Om,X1,cs,gh,An=Yh(()=>{ud();ud();cx=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,hx=`#ifdef USE_ALPHAHASH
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
#endif`,ux=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,dx=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,fx=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,px=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,mx=`#ifdef USE_AOMAP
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
#endif`,gx=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,xx=`#ifdef USE_BATCHING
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
#endif`,vx=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,yx=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,_x=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Mx=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Sx=`#ifdef USE_IRIDESCENCE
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
#endif`,bx=`#ifdef USE_BUMPMAP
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
#endif`,Ex=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Tx=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,wx=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Ax=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Rx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Cx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Px=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Ix=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Lx=`#define PI 3.141592653589793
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
} // validated`,Dx=`vec3 transformedNormal = objectNormal;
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
#endif`,Nx=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Ux=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Fx=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Ox=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Bx="gl_FragColor = linearToOutputTexel( gl_FragColor );",kx=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,zx=`#ifdef USE_ENVMAP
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
#endif`,Hx=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Gx=`#ifdef USE_ENVMAP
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
#endif`,Vx=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Wx=`#ifdef USE_ENVMAP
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
#endif`,Xx=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,qx=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Yx=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Kx=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Zx=`#ifdef USE_GRADIENTMAP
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
}`,$x=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Jx=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,jx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Qx=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,ev=`#ifdef USE_ENVMAP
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
#endif`,tv=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,nv=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,iv=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,sv=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,rv=`PhysicalMaterial material;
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
#endif`,ov=`uniform sampler2D dfgLUT;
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
}`,av=`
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
#endif`,lv=`#if defined( RE_IndirectDiffuse )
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
#endif`,cv=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,hv=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,uv=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,dv=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,fv=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,pv=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,mv=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,gv=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,xv=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,vv=`#if defined( USE_POINTS_UV )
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
#endif`,yv=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,_v=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Mv=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Sv=`#if defined( USE_MORPHCOLORS )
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
#endif`,bv=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ev=`#ifdef USE_MORPHTARGETS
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
#endif`,Tv=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,wv=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Av=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Rv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Cv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Pv=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Iv=`#ifdef USE_NORMALMAP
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
#endif`,Lv=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Dv=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Nv=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Uv=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Fv=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Ov=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Bv=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,kv=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,zv=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Hv=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Gv=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Vv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Wv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Xv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,qv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Yv=`float getShadowMask() {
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
}`,Kv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Zv=`#ifdef USE_SKINNING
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
#endif`,$v=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Jv=`#ifdef USE_SKINNING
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
#endif`,jv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Qv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,ey=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,ty=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,ny=`#ifdef USE_TRANSMISSION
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
#endif`,iy=`#ifdef USE_TRANSMISSION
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
#endif`,sy=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ry=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,oy=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ay=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,ly=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,cy=`uniform sampler2D t2D;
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
}`,hy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,uy=`uniform float backgroundBlurriness;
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
}`,dy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,fy=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,py=`#include <common>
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
}`,my=`#if DEPTH_PACKING == 3200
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
}`,gy=`#define DISTANCE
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
}`,xy=`#define DISTANCE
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
}`,vy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,yy=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,_y=`uniform float scale;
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
}`,My=`uniform vec3 diffuse;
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
}`,Sy=`#include <common>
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
}`,by=`uniform vec3 diffuse;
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
}`,Ey=`#define LAMBERT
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
}`,Ty=`#define LAMBERT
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
}`,wy=`#define MATCAP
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
}`,Ay=`#define MATCAP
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
}`,Ry=`#define NORMAL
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
}`,Cy=`#define NORMAL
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
}`,Py=`#define PHONG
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
}`,Iy=`#define PHONG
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
}`,Ly=`#define STANDARD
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
}`,Dy=`#define STANDARD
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
}`,Ny=`#define TOON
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
}`,Uy=`#define TOON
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
}`,Fy=`uniform float size;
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
}`,Oy=`uniform vec3 diffuse;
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
}`,By=`#include <common>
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
}`,ky=`uniform vec3 color;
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
}`,zy=`uniform float rotation;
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
}`,Hy=`uniform vec3 diffuse;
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
}`,zt={alphahash_fragment:cx,alphahash_pars_fragment:hx,alphamap_fragment:ux,alphamap_pars_fragment:dx,alphatest_fragment:fx,alphatest_pars_fragment:px,aomap_fragment:mx,aomap_pars_fragment:gx,batching_pars_vertex:xx,batching_vertex:vx,begin_vertex:yx,beginnormal_vertex:_x,bsdfs:Mx,iridescence_fragment:Sx,bumpmap_pars_fragment:bx,clipping_planes_fragment:Ex,clipping_planes_pars_fragment:Tx,clipping_planes_pars_vertex:wx,clipping_planes_vertex:Ax,color_fragment:Rx,color_pars_fragment:Cx,color_pars_vertex:Px,color_vertex:Ix,common:Lx,defaultnormal_vertex:Dx,displacementmap_pars_vertex:Nx,displacementmap_vertex:Ux,emissivemap_fragment:Fx,emissivemap_pars_fragment:Ox,colorspace_fragment:Bx,colorspace_pars_fragment:kx,envmap_fragment:zx,envmap_common_pars_fragment:Hx,envmap_pars_fragment:Gx,envmap_pars_vertex:Vx,envmap_physical_pars_fragment:ev,envmap_vertex:Wx,fog_vertex:Xx,fog_pars_vertex:qx,fog_fragment:Yx,fog_pars_fragment:Kx,gradientmap_pars_fragment:Zx,lightmap_pars_fragment:$x,lights_lambert_fragment:Jx,lights_lambert_pars_fragment:jx,lights_pars_begin:Qx,lights_toon_fragment:tv,lights_toon_pars_fragment:nv,lights_phong_fragment:iv,lights_phong_pars_fragment:sv,lights_physical_fragment:rv,lights_physical_pars_fragment:ov,lights_fragment_begin:av,lights_fragment_maps:lv,lights_fragment_end:cv,lightprobes_pars_fragment:hv,logdepthbuf_fragment:uv,logdepthbuf_pars_fragment:dv,logdepthbuf_pars_vertex:fv,logdepthbuf_vertex:pv,map_fragment:mv,map_pars_fragment:gv,map_particle_fragment:xv,map_particle_pars_fragment:vv,metalnessmap_fragment:yv,metalnessmap_pars_fragment:_v,morphinstance_vertex:Mv,morphcolor_vertex:Sv,morphnormal_vertex:bv,morphtarget_pars_vertex:Ev,morphtarget_vertex:Tv,normal_fragment_begin:wv,normal_fragment_maps:Av,normal_pars_fragment:Rv,normal_pars_vertex:Cv,normal_vertex:Pv,normalmap_pars_fragment:Iv,clearcoat_normal_fragment_begin:Lv,clearcoat_normal_fragment_maps:Dv,clearcoat_pars_fragment:Nv,iridescence_pars_fragment:Uv,opaque_fragment:Fv,packing:Ov,premultiplied_alpha_fragment:Bv,project_vertex:kv,dithering_fragment:zv,dithering_pars_fragment:Hv,roughnessmap_fragment:Gv,roughnessmap_pars_fragment:Vv,shadowmap_pars_fragment:Wv,shadowmap_pars_vertex:Xv,shadowmap_vertex:qv,shadowmask_pars_fragment:Yv,skinbase_vertex:Kv,skinning_pars_vertex:Zv,skinning_vertex:$v,skinnormal_vertex:Jv,specularmap_fragment:jv,specularmap_pars_fragment:Qv,tonemapping_fragment:ey,tonemapping_pars_fragment:ty,transmission_fragment:ny,transmission_pars_fragment:iy,uv_pars_fragment:sy,uv_pars_vertex:ry,uv_vertex:oy,worldpos_vertex:ay,background_vert:ly,background_frag:cy,backgroundCube_vert:hy,backgroundCube_frag:uy,cube_vert:dy,cube_frag:fy,depth_vert:py,depth_frag:my,distance_vert:gy,distance_frag:xy,equirect_vert:vy,equirect_frag:yy,linedashed_vert:_y,linedashed_frag:My,meshbasic_vert:Sy,meshbasic_frag:by,meshlambert_vert:Ey,meshlambert_frag:Ty,meshmatcap_vert:wy,meshmatcap_frag:Ay,meshnormal_vert:Ry,meshnormal_frag:Cy,meshphong_vert:Py,meshphong_frag:Iy,meshphysical_vert:Ly,meshphysical_frag:Dy,meshtoon_vert:Ny,meshtoon_frag:Uy,points_vert:Fy,points_frag:Oy,shadow_vert:By,shadow_frag:ky,sprite_vert:zy,sprite_frag:Hy},rt={common:{diffuse:{value:new nt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Dt},alphaMap:{value:null},alphaMapTransform:{value:new Dt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Dt}},envmap:{envMap:{value:null},envMapRotation:{value:new Dt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Dt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Dt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Dt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Dt},normalScale:{value:new Ae(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Dt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Dt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Dt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Dt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new nt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new nt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Dt},alphaTest:{value:0},uvTransform:{value:new Dt}},sprite:{diffuse:{value:new nt(16777215)},opacity:{value:1},center:{value:new Ae(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Dt},alphaMap:{value:null},alphaMapTransform:{value:new Dt},alphaTest:{value:0}}},hs={basic:{uniforms:ai([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.fog]),vertexShader:zt.meshbasic_vert,fragmentShader:zt.meshbasic_frag},lambert:{uniforms:ai([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,rt.lights,{emissive:{value:new nt(0)},envMapIntensity:{value:1}}]),vertexShader:zt.meshlambert_vert,fragmentShader:zt.meshlambert_frag},phong:{uniforms:ai([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,rt.lights,{emissive:{value:new nt(0)},specular:{value:new nt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:zt.meshphong_vert,fragmentShader:zt.meshphong_frag},standard:{uniforms:ai([rt.common,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.roughnessmap,rt.metalnessmap,rt.fog,rt.lights,{emissive:{value:new nt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag},toon:{uniforms:ai([rt.common,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.gradientmap,rt.fog,rt.lights,{emissive:{value:new nt(0)}}]),vertexShader:zt.meshtoon_vert,fragmentShader:zt.meshtoon_frag},matcap:{uniforms:ai([rt.common,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,{matcap:{value:null}}]),vertexShader:zt.meshmatcap_vert,fragmentShader:zt.meshmatcap_frag},points:{uniforms:ai([rt.points,rt.fog]),vertexShader:zt.points_vert,fragmentShader:zt.points_frag},dashed:{uniforms:ai([rt.common,rt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:zt.linedashed_vert,fragmentShader:zt.linedashed_frag},depth:{uniforms:ai([rt.common,rt.displacementmap]),vertexShader:zt.depth_vert,fragmentShader:zt.depth_frag},normal:{uniforms:ai([rt.common,rt.bumpmap,rt.normalmap,rt.displacementmap,{opacity:{value:1}}]),vertexShader:zt.meshnormal_vert,fragmentShader:zt.meshnormal_frag},sprite:{uniforms:ai([rt.sprite,rt.fog]),vertexShader:zt.sprite_vert,fragmentShader:zt.sprite_frag},background:{uniforms:{uvTransform:{value:new Dt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:zt.background_vert,fragmentShader:zt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Dt}},vertexShader:zt.backgroundCube_vert,fragmentShader:zt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:zt.cube_vert,fragmentShader:zt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:zt.equirect_vert,fragmentShader:zt.equirect_frag},distance:{uniforms:ai([rt.common,rt.displacementmap,{referencePosition:{value:new O},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:zt.distance_vert,fragmentShader:zt.distance_frag},shadow:{uniforms:ai([rt.lights,rt.fog,{color:{value:new nt(0)},opacity:{value:1}}]),vertexShader:zt.shadow_vert,fragmentShader:zt.shadow_frag}};hs.physical={uniforms:ai([hs.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Dt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Dt},clearcoatNormalScale:{value:new Ae(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Dt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Dt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Dt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Dt},sheen:{value:0},sheenColor:{value:new nt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Dt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Dt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Dt},transmissionSamplerSize:{value:new Ae},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Dt},attenuationDistance:{value:0},attenuationColor:{value:new nt(0)},specularColor:{value:new nt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Dt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Dt},anisotropyVector:{value:new Ae},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Dt}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag};ph={r:0,b:0,g:0},Gy=new ht,Rm=new Dt;Rm.set(-1,0,0,0,1,0,0,0,1);tl=class extends Sn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new ga(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new _t(5,5,5),r=new fn({name:"CubemapFromEquirect",uniforms:Cr(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Dn,blending:ti});r.uniforms.tEquirect.value=t;let o=new xe(s,r),a=t.minFilter;return t.minFilter===Li&&(t.minFilter=Gn),new yo(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,n,s);e.setRenderTarget(r)}},om=256,Ky=3,Zy=20,Cm=256,Pm=16,$y=3,Jy=new O,jy=new nt,Ro=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new yo(1,10,null),this._boxMesh=new xe(new _t(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:o=256,position:a=Jy}=r,l=this._renderer;this._setSize(o);let c=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let u=l.autoClear,d=l.autoClearColor,f=l.autoClearDepth,g=l.autoClearStencil,b=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,b===null&&(e.background=l.getClearColor(jy));let m=new yo(n,s,h);return m.position.copy(a),m.update(l,e),l.autoClear=u,l.autoClearColor=d,l.autoClearDepth=f,l.autoClearStencil=g,e.background=b,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=cm(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=lm(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(om,id(e))}_fromTexture(e,t){e.mapping===Ar||e.mapping===So?this._setSize(e.image.length===0?om:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=am(e,!1,!1),n=Math.log2(e)-Ky;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=am(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let o=e.width>>t;e.viewport.set(0,0,o,o),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===Ar||e.mapping===So?(this._cubemapMaterial===null&&(this._cubemapMaterial=cm()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=lm()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=Qy(),this._integrationMaterial=e_());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/Pm);for(let o=0;o<=n;o++){let a=i.lodToRoughness(o,n);if(o>n-$y)r.roughness.value=a,this._renderCube(e,o,this._integrationMaterial);else{let l=a>0?Math.log2(t)+.5*Math.log2(6/(Cm*Math.pow(a,4)))+.5:0;s.roughness.value=a,s.lodBias.value=l,this._renderCube(e,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=t_());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};c_={[za]:"LINEAR_TONE_MAPPING",[Ha]:"REINHARD_TONE_MAPPING",[Ga]:"CINEON_TONE_MAPPING",[wr]:"ACES_FILMIC_TONE_MAPPING",[Wa]:"AGX_TONE_MAPPING",[Xa]:"NEUTRAL_TONE_MAPPING",[Va]:"CUSTOM_TONE_MAPPING"};Im=new Kn,Lm=new Wi(1,1),Dm=new xa(1),Nm=new la,Um=new ic,Fm=new ga,hm=[],um=[],dm=new Float32Array(16),fm=new Float32Array(9),pm=new Float32Array(4);pd=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=P_(t.type)}},md=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=$_(t.type)}},gd=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(e,t[a.id],n)}}},dd=/(\w+)(\])?(\[|\.)?/g;Ao=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let o=0;o<n;++o){let a=e.getActiveUniform(t,o),l=e.getUniformLocation(t,a.name);J_(a,l,this)}let s=[],r=[];for(let o of this.seq)o.type===e.SAMPLER_2D_SHADOW||o.type===e.SAMPLER_CUBE_SHADOW||o.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(o):r.push(o);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,o=t.length;r!==o;++r){let a=t[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let o=e[s];o.id in t&&n.push(o)}return n}};j_=37297,Q_=0;xm=new Dt;i1={[za]:"Linear",[Ha]:"Reinhard",[Ga]:"Cineon",[wr]:"ACESFilmic",[Wa]:"AgX",[Xa]:"Neutral",[Va]:"Custom"};mh=new O;c1=/^[ \t]*#include +<([\w\d./]+)>/gm;u1=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;f1={[Er]:"SHADOWMAP_TYPE_PCF",[_o]:"SHADOWMAP_TYPE_VSM"};m1={[So]:"ENVMAP_MODE_REFRACTION"};x1={[Tc]:"ENVMAP_BLENDING_MULTIPLY",[Fp]:"ENVMAP_BLENDING_MIX",[Op]:"ENVMAP_BLENDING_ADD"};_1=0,vd=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new yd(e),t.set(e,n)),n}},yd=class{constructor(e){this.id=_1++,this.code=e,this.usedTimes=0}};R1=0;L1=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,D1=`uniform sampler2D shadow_pass;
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
}`,N1=[new O(1,0,0),new O(-1,0,0),new O(0,1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1)],U1=[new O(0,-1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1),new O(0,-1,0),new O(0,-1,0)],wm=new ht,Qa=new O,fd=new O;z1=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,H1=`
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

}`,_d=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new va(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new fn({vertexShader:z1,fragmentShader:H1,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new xe(new $t(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Md=class extends ts{constructor(e,t){super();let n=this,s=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,u=null,d=null,f=null,g=null,b=typeof XRWebGLBinding<"u",m=new _d,p={},v=t.getContextAttributes(),_=null,M=null,A=[],C=[],y=new Ae,w=null,F=null,S=new Hn;S.viewport=new ln;let I=new Hn;I.viewport=new ln;let R=[S,I],k=new Sc,N=null,V=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(pe){let Ce=A[pe];return Ce===void 0&&(Ce=new co,A[pe]=Ce),Ce.getTargetRaySpace()},this.getControllerGrip=function(pe){let Ce=A[pe];return Ce===void 0&&(Ce=new co,A[pe]=Ce),Ce.getGripSpace()},this.getHand=function(pe){let Ce=A[pe];return Ce===void 0&&(Ce=new co,A[pe]=Ce),Ce.getHandSpace()};function J(pe){let Ce=C.indexOf(pe.inputSource);if(Ce===-1)return;let Oe=A[Ce];Oe!==void 0&&(Oe.update(pe.inputSource,pe.frame,c||o),Oe.dispatchEvent({type:pe.type,data:pe.inputSource}))}function Z(){s.removeEventListener("select",J),s.removeEventListener("selectstart",J),s.removeEventListener("selectend",J),s.removeEventListener("squeeze",J),s.removeEventListener("squeezestart",J),s.removeEventListener("squeezeend",J),s.removeEventListener("end",Z),s.removeEventListener("inputsourceschange",ve);for(let pe=0;pe<A.length;pe++){let Ce=C[pe];Ce!==null&&(C[pe]=null,A[pe].disconnect(Ce))}N=null,V=null,m.reset();for(let pe in p)delete p[pe];if(e.setRenderTarget(_),f=null,d=null,u=null,s=null,M=null,Pe.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(y.width,y.height,!1),F!==null){let pe=F.camera;pe.fov=F.fov,pe.zoom=F.zoom,pe.updateProjectionMatrix(),F=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(pe){r=pe,n.isPresenting===!0&&yt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(pe){a=pe,n.isPresenting===!0&&yt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(pe){c=pe},this.getBaseLayer=function(){return d!==null?d:f},this.getBinding=function(){return u===null&&b&&(u=new XRWebGLBinding(s,t)),u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(pe){if(s=pe,s!==null){if(_=e.getRenderTarget(),s.addEventListener("select",J),s.addEventListener("selectstart",J),s.addEventListener("selectend",J),s.addEventListener("squeeze",J),s.addEventListener("squeezestart",J),s.addEventListener("squeezeend",J),s.addEventListener("end",Z),s.addEventListener("inputsourceschange",ve),v.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(y),b&&"createProjectionLayer"in XRWebGLBinding.prototype){let Oe=null,Ne=null,Re=null;v.depth&&(Re=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Oe=v.stencil?Yi:Ts,Ne=v.stencil?Bs:qi);let ze={colorFormat:t.RGBA8,depthFormat:Re,scaleFactor:r};u=this.getBinding(),d=u.createProjectionLayer(ze),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),M=new Sn(d.textureWidth,d.textureHeight,{format:vi,type:oi,depthTexture:new Wi(d.textureWidth,d.textureHeight,Ne,void 0,void 0,void 0,void 0,void 0,void 0,Oe),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let Oe={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,t,Oe),s.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),M=new Sn(f.framebufferWidth,f.framebufferHeight,{format:vi,type:oi,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),Pe.setContext(s),Pe.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function ve(pe){for(let Ce=0;Ce<pe.removed.length;Ce++){let Oe=pe.removed[Ce],Ne=C.indexOf(Oe);Ne>=0&&(C[Ne]=null,A[Ne].disconnect(Oe))}for(let Ce=0;Ce<pe.added.length;Ce++){let Oe=pe.added[Ce],Ne=C.indexOf(Oe);if(Ne===-1){for(let ze=0;ze<A.length;ze++)if(ze>=C.length){C.push(Oe),Ne=ze;break}else if(C[ze]===null){C[ze]=Oe,Ne=ze;break}if(Ne===-1)break}let Re=A[Ne];Re&&Re.connect(Oe)}}function j(pe,Ce){Ce===null?pe.matrixWorld.copy(pe.matrix):pe.matrixWorld.multiplyMatrices(Ce.matrixWorld,pe.matrix),pe.matrixWorldInverse.copy(pe.matrixWorld).invert()}this.updateCamera=function(pe){if(s===null)return;let Ce=pe.near,Oe=pe.far;m.texture!==null&&(m.depthNear>0&&(Ce=m.depthNear),m.depthFar>0&&(Oe=m.depthFar)),k.near=I.near=S.near=Ce,k.far=I.far=S.far=Oe,(N!==k.near||V!==k.far)&&(s.updateRenderState({depthNear:k.near,depthFar:k.far}),N=k.near,V=k.far),k.layers.mask=pe.layers.mask|6,S.layers.mask=k.layers.mask&-5,I.layers.mask=k.layers.mask&-3;let Ne=pe.parent,Re=k.cameras;j(k,Ne);for(let ze=0;ze<Re.length;ze++)j(Re[ze],Ne);k.projectionMatrix.copy(S.projectionMatrix),k.projectionMatrixInverse.copy(S.projectionMatrixInverse),F===null&&pe.isPerspectiveCamera&&(F={camera:pe,fov:pe.fov,zoom:pe.zoom}),fe(pe,k,Ne)};function fe(pe,Ce,Oe){Oe===null?pe.matrix.copy(Ce.matrixWorld):(pe.matrix.copy(Oe.matrixWorld),pe.matrix.invert(),pe.matrix.multiply(Ce.matrixWorld)),pe.matrix.decompose(pe.position,pe.quaternion,pe.scale),pe.updateMatrixWorld(!0),pe.projectionMatrix.copy(Ce.projectionMatrix),pe.projectionMatrixInverse.copy(Ce.projectionMatrixInverse),pe.isPerspectiveCamera&&(pe.fov=gr*2*Math.atan(1/pe.projectionMatrix.elements[5]),pe.zoom=1)}this.getCamera=function(){return k},this.getFoveation=function(){if(!(d===null&&f===null))return l},this.setFoveation=function(pe){l=pe,d!==null&&(d.fixedFoveation=pe),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=pe)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(k)},this.getCameraTexture=function(pe){return p[pe]};let de=null;function Se(pe,Ce){if(h=Ce.getViewerPose(c||o),g=Ce,h!==null){let Oe=h.views;f!==null&&(e.setRenderTargetFramebuffer(M,f.framebuffer),e.setRenderTarget(M));let Ne=!1;Oe.length!==k.cameras.length&&(k.cameras.length=0,Ne=!0);for(let qe=0;qe<Oe.length;qe++){let ut=Oe[qe],je=null;if(f!==null)je=f.getViewport(ut);else{let se=u.getViewSubImage(d,ut);je=se.viewport,qe===0&&(e.setRenderTargetTextures(M,se.colorTexture,se.depthStencilTexture),e.setRenderTarget(M))}let _e=R[qe];_e===void 0&&(_e=new Hn,_e.layers.enable(qe),_e.viewport=new ln,R[qe]=_e),_e.matrix.fromArray(ut.transform.matrix),_e.matrix.decompose(_e.position,_e.quaternion,_e.scale),_e.projectionMatrix.fromArray(ut.projectionMatrix),_e.projectionMatrixInverse.copy(_e.projectionMatrix).invert(),_e.viewport.set(je.x,je.y,je.width,je.height),qe===0&&(k.matrix.copy(_e.matrix),k.matrix.decompose(k.position,k.quaternion,k.scale)),Ne===!0&&k.cameras.push(_e)}let Re=s.enabledFeatures;if(Re&&Re.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&b){u=n.getBinding();let qe=u.getDepthInformation(Oe[0]);qe&&qe.isValid&&qe.texture&&m.init(qe,s.renderState)}if(Re&&Re.includes("camera-access")&&b){e.state.unbindTexture(),u=n.getBinding();for(let qe=0;qe<Oe.length;qe++){let ut=Oe[qe].camera;if(ut){let je=p[ut];je||(je=new va,p[ut]=je);let _e=u.getCameraImage(ut);je.sourceTexture=_e}}}}for(let Oe=0;Oe<A.length;Oe++){let Ne=C[Oe],Re=A[Oe];Ne!==null&&Re!==void 0&&Re.update(Ne,Ce,c||o)}de&&de(pe,Ce),Ce.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:Ce}),g=null}let Pe=new Am;Pe.setAnimationLoop(Se),this.setAnimationLoop=function(pe){de=pe},this.dispose=function(){}}},G1=new ht,Om=new Dt;Om.set(-1,0,0,0,1,0,0,0,1);X1=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),cs=null;gh=class{constructor(e={}){let{canvas:t=Kp(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=oi}=e;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=o;let b=f,m=new Set([Uc,Nc,Dc]),p=new Set([oi,qi,Eo,Bs,Pc,Ic]),v=new Uint32Array(4),_=new Int32Array(4),M={textures:[],min:[],max:[],resolution:[]},A=null,C=null,y=[],w=[],F=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=ls,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let S=this,I=!1,R=null,k=null,N=null,V=null;this._outputColorSpace=an;let J=0,Z=0,ve=null,j=-1,fe=null,de=new ln,Se=new ln,Pe=null,pe=new nt(0),Ce=0,Oe=t.width,Ne=t.height,Re=1,ze=null,at=null,qe=new ln(0,0,Oe,Ne),ut=new ln(0,0,Oe,Ne),je=!1,_e=new Qs,se=new sc,x=!1,Ee=!1,Y=new ht,ye=new O,Le=new ln,Xe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},et=!1;function Ge(){return ve===null?Re:1}let W=n;function gt(P,K){return t.getContext(P,K)}let tt,ct,Te,wt,it,$e,B,T,ae,Ie,Me,Fe,q,X,G,te,U,oe,Q,E,D,H,ce;try{let P={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${bc}`),t.addEventListener("webglcontextlost",we,!1),t.addEventListener("webglcontextrestored",De,!1),t.addEventListener("webglcontextcreationerror",ue,!1),W===null){let K="webgl2";if(W=gt(K,P),W===null)throw gt(K)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}he()}catch(P){throw t.removeEventListener("webglcontextlost",we,!1),t.removeEventListener("webglcontextrestored",De,!1),t.removeEventListener("webglcontextcreationerror",ue,!1),Rt("WebGLRenderer: "+P.message),P}function he(){tt=new i_(W),tt.init(),D=new k1(W,tt),ct=new qy(W,tt,e,D),Te=new O1(W,tt),ct.reversedDepthBuffer&&d&&Te.buffers.depth.setReversed(!0),k=W.createFramebuffer(),N=W.createFramebuffer(),V=W.createFramebuffer(),wt=new o_(W),it=new b1,$e=new B1(W,tt,Te,it,ct,D,wt),B=new n_(S),T=new lx(W),H=new Wy(W,T),ae=new s_(W,T,wt,H),Ie=new l_(W,ae,T,H,wt),oe=new a_(W,ct,$e),G=new Yy(it),Me=new S1(S,B,tt,ct,H,G),Fe=new V1(S,it),q=new T1,X=new I1(tt),U=new Vy(S,B,Te,Ie,g,l),te=new F1(S,Ie,ct),ce=new W1(W,wt,ct,Te),Q=new Xy(W,tt,wt),E=new r_(W,tt,wt),wt.programs=Me.programs,S.capabilities=ct,S.extensions=tt,S.properties=it,S.renderLists=q,S.shadowMap=te,S.state=Te,S.info=wt}b!==oi&&(F=new h_(b,t.width,t.height,a,s,r));let ie=new Md(S,W);this.xr=ie,this.getContext=function(){return W},this.getContextAttributes=function(){return W.getContextAttributes()},this.forceContextLoss=function(){let P=tt.get("WEBGL_lose_context");P&&P.loseContext()},this.forceContextRestore=function(){let P=tt.get("WEBGL_lose_context");P&&P.restoreContext()},this.getPixelRatio=function(){return Re},this.setPixelRatio=function(P){P!==void 0&&(Re=P,this.setSize(Oe,Ne,!1))},this.getSize=function(P){return P.set(Oe,Ne)},this.setSize=function(P,K,me=!0){if(ie.isPresenting){yt("WebGLRenderer: Can't change size while VR device is presenting.");return}Oe=P,Ne=K,t.width=Math.floor(P*Re),t.height=Math.floor(K*Re),me===!0&&(t.style.width=P+"px",t.style.height=K+"px"),F!==null&&F.setSize(t.width,t.height),this.setViewport(0,0,P,K)},this.getDrawingBufferSize=function(P){return P.set(Oe*Re,Ne*Re).floor()},this.setDrawingBufferSize=function(P,K,me){Oe=P,Ne=K,Re=me,t.width=Math.floor(P*me),t.height=Math.floor(K*me),this.setViewport(0,0,P,K)},this.setEffects=function(P){if(b===oi){Rt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(P){for(let K=0;K<P.length;K++)if(P[K].isOutputPass===!0){yt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}F.setEffects(P||[])},this.getCurrentViewport=function(P){return P.copy(de)},this.getViewport=function(P){return P.copy(qe)},this.setViewport=function(P,K,me,le){P.isVector4?qe.set(P.x,P.y,P.z,P.w):qe.set(P,K,me,le),Te.viewport(de.copy(qe).multiplyScalar(Ge()).round())},this.getScissor=function(P){return P.copy(ut)},this.setScissor=function(P,K,me,le){P.isVector4?ut.set(P.x,P.y,P.z,P.w):ut.set(P,K,me,le),Te.scissor(Se.copy(ut).multiplyScalar(Ge()).round())},this.getScissorTest=function(){return je},this.setScissorTest=function(P){Te.setScissorTest(je=P)},this.setOpaqueSort=function(P){ze=P},this.setTransparentSort=function(P){at=P},this.getClearColor=function(P){return P.copy(U.getClearColor())},this.setClearColor=function(){U.setClearColor(...arguments)},this.getClearAlpha=function(){return U.getClearAlpha()},this.setClearAlpha=function(){U.setClearAlpha(...arguments)},this.clear=function(P=!0,K=!0,me=!0){let le=0;if(P){let ne=!1;if(ve!==null){let Be=ve.texture.format;ne=m.has(Be)}if(ne){let Be=ve.texture.type,st=p.has(Be),We=U.getClearColor(),Qe=U.getClearAlpha(),dt=We.r,Lt=We.g,qt=We.b;st?(v[0]=dt,v[1]=Lt,v[2]=qt,v[3]=Qe,W.clearBufferuiv(W.COLOR,0,v)):(_[0]=dt,_[1]=Lt,_[2]=qt,_[3]=Qe,W.clearBufferiv(W.COLOR,0,_))}else le|=W.COLOR_BUFFER_BIT}K&&(le|=W.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),me&&(le|=W.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),le!==0&&W.clear(le)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(P){P.setRenderer(this),R=P},this.dispose=function(){t.removeEventListener("webglcontextlost",we,!1),t.removeEventListener("webglcontextrestored",De,!1),t.removeEventListener("webglcontextcreationerror",ue,!1),U.dispose(),q.dispose(),X.dispose(),$e.dispose(),it.dispose(),B.dispose(),Ie.dispose(),ae.dispose(),H.dispose(),ce.dispose(),Me.dispose(),ie.dispose(),ie.removeEventListener("sessionstart",be),ie.removeEventListener("sessionend",Ke),Ye.stop()};function we(P){P.preventDefault(),aa("WebGLRenderer: Context Lost."),I=!0}function De(){aa("WebGLRenderer: Context Restored."),I=!1;let P=wt.autoReset,K=te.enabled,me=te.autoUpdate,le=te.needsUpdate,ne=te.type;he(),wt.autoReset=P,te.enabled=K,te.autoUpdate=me,te.needsUpdate=le,te.type=ne}function ue(P){Rt("WebGLRenderer: A WebGL context could not be created. Reason: ",P.statusMessage)}function Ve(P){let K=P.target;K.removeEventListener("dispose",Ve),Ze(K)}function Ze(P){Tt(P),it.remove(P)}function Tt(P){let K=it.get(P).programs;K!==void 0&&(K.forEach(function(me){Me.releaseProgram(me)}),P.isShaderMaterial&&Me.releaseShaderCache(P))}this.renderBufferDirect=function(P,K,me,le,ne,Be){K===null&&(K=Xe);let st=ne.isMesh&&ne.matrixWorld.determinantAffine()<0,We=He(P,K,me,le,ne);Te.setMaterial(le,st);let Qe=me.index,dt=1;if(le.wireframe===!0){if(Qe=ae.getWireframeAttribute(me),Qe===void 0)return;dt=2}let Lt=me.drawRange,qt=me.attributes.position,lt=Lt.start*dt,Ot=(Lt.start+Lt.count)*dt;Be!==null&&(lt=Math.max(lt,Be.start*dt),Ot=Math.min(Ot,(Be.start+Be.count)*dt)),Qe!==null?(lt=Math.max(lt,0),Ot=Math.min(Ot,Qe.count)):qt!=null&&(lt=Math.max(lt,0),Ot=Math.min(Ot,qt.count));let wn=Ot-lt;if(wn<0||wn===1/0)return;H.setup(ne,le,We,me,Qe);let Qt,on=Q;if(Qe!==null&&(Qt=T.get(Qe),on=E,on.setIndex(Qt)),ne.isMesh)le.wireframe===!0?(Te.setLineWidth(le.wireframeLinewidth*Ge()),on.setMode(W.LINES)):on.setMode(W.TRIANGLES);else if(ne.isLine){let jn=le.linewidth;jn===void 0&&(jn=1),Te.setLineWidth(jn*Ge()),ne.isLineSegments?on.setMode(W.LINES):ne.isLineLoop?on.setMode(W.LINE_LOOP):on.setMode(W.LINE_STRIP)}else ne.isPoints?on.setMode(W.POINTS):ne.isSprite&&on.setMode(W.TRIANGLES);if(ne.isBatchedMesh)if(tt.get("WEBGL_multi_draw"))on.renderMultiDraw(ne._multiDrawStarts,ne._multiDrawCounts,ne._multiDrawCount);else{let jn=ne._multiDrawStarts,ft=ne._multiDrawCounts,Qn=ne._multiDrawCount,Zt=Qe?T.get(Qe).bytesPerElement:1,Ti=it.get(le).currentProgram.getUniforms();for(let Wn=0;Wn<Qn;Wn++)Ti.setValue(W,"_gl_DrawID",Wn),on.render(jn[Wn]/Zt,ft[Wn])}else if(ne.isInstancedMesh)on.renderInstances(lt,wn,ne.count);else if(me.isInstancedBufferGeometry){let jn=me._maxInstanceCount!==void 0?me._maxInstanceCount:1/0,ft=Math.min(me.instanceCount,jn);on.renderInstances(lt,wn,ft)}else on.render(lt,wn)};function Ft(P,K,me,le){R!==null&&P.isNodeMaterial&&R.setObject(le,P),x===!0&&G.setState(P,me,!1),P.transparent===!0&&P.side===Tn&&P.forceSinglePass===!1?(P.side=Dn,P.needsUpdate=!0,z(P,K,le),P.side=as,P.needsUpdate=!0,z(P,K,le),P.side=Tn):z(P,K,le)}this.compile=function(P,K,me=null){me===null&&(me=P),R!==null&&R.renderStart(P,K,me),C=X.get(me),C.init(K),w.push(C),me.traverseVisible(function(ne){ne.isLight&&ne.layers.test(K.layers)&&(C.pushLight(ne),ne.castShadow&&C.pushShadow(ne))}),P!==me&&P.traverseVisible(function(ne){ne.isLight&&ne.layers.test(K.layers)&&(C.pushLight(ne),ne.castShadow&&C.pushShadow(ne))}),C.setupLights(),R!==null&&R.updateLights(C.state.lightsArray),Ee=this.localClippingEnabled,x=G.init(this.clippingPlanes,Ee),x===!0&&G.setGlobalState(this.clippingPlanes,K),R!==null&&te.render(C.state.shadowsArray,me,K);let le=new Set;return P.traverse(function(ne){if(!(ne.isMesh||ne.isPoints||ne.isLine||ne.isSprite))return;let Be=ne.material;if(Be)if(Array.isArray(Be))for(let st=0;st<Be.length;st++){let We=Be[st];Ft(We,me,K,ne),le.add(We)}else Ft(Be,me,K,ne),le.add(Be)}),C=w.pop(),R!==null&&R.renderEnd(),le},this.compileAsync=function(P,K,me=null){let le=this.compile(P,K,me);return new Promise(ne=>{function Be(){if(le.forEach(function(st){let Qe=it.get(st).currentProgram;(Qe===void 0||Qe.isReady())&&le.delete(st)}),le.size===0){ne(P);return}setTimeout(Be,10)}tt.get("KHR_parallel_shader_compile")!==null?Be():setTimeout(Be,10)})};let un=null;function $(P){un&&un(P)}function be(){Ye.stop()}function Ke(){Ye.start()}let Ye=new Am;Ye.setAnimationLoop($),typeof self<"u"&&Ye.setContext(self),this.setAnimationLoop=function(P){un=P,ie.setAnimationLoop(P),P===null?Ye.stop():Ye.start()},ie.addEventListener("sessionstart",be),ie.addEventListener("sessionend",Ke),this.render=function(P,K){if(K!==void 0&&K.isCamera!==!0){Rt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(I===!0)return;R!==null&&R.renderStart(P,K);let me=ie.enabled===!0&&ie.isPresenting===!0,le=F!==null&&(ve===null||me)&&F.begin(S,ve);if(P.matrixWorldAutoUpdate===!0&&P.updateMatrixWorld(),K.parent===null&&K.matrixWorldAutoUpdate===!0&&K.updateMatrixWorld(),ie.enabled===!0&&ie.isPresenting===!0&&(F===null||F.isCompositing()===!1)&&(ie.cameraAutoUpdate===!0&&ie.updateCamera(K),K=ie.getCamera()),P.isScene===!0&&P.onBeforeRender(S,P,K,ve),C=X.get(P,w.length),C.init(K),C.state.textureUnits=$e.getTextureUnits(),w.push(C),Y.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse),K.isArrayCamera?se.setFromArrayCamera(K):_e.setFromProjectionMatrix(Y,Ri,K.reversedDepth),Ee=this.localClippingEnabled,x=G.init(this.clippingPlanes,Ee),A=q.get(P,y.length),A.init(),y.push(A),this.info.render.frame++,ie.enabled===!0&&ie.isPresenting===!0){let st=S.xr.getDepthSensingMesh();st!==null&&St(st,K,-1/0,S.sortObjects)}St(P,K,0,S.sortObjects),A.finish(),R!==null&&R.updateLights(C.state.lightsArray),S.sortObjects===!0&&A.sort(ze,at),et=ie.enabled===!1||ie.isPresenting===!1||ie.hasDepthSensing()===!1,et&&U.addToRenderList(A,P),this.info.autoReset===!0&&this.info.reset(),x===!0&&G.beginShadows();let ne=C.state.shadowsArray;if(te.render(ne,P,K),x===!0&&G.endShadows(),(le&&F.hasRenderPass())===!1){let st=A.opaque,We=A.transmissive;if(C.setupLights(),K.isArrayCamera){let Qe=K.cameras;if(We.length>0)for(let dt=0,Lt=Qe.length;dt<Lt;dt++){let qt=Qe[dt];bt(st,We,P,qt)}et&&U.render(P);for(let dt=0,Lt=Qe.length;dt<Lt;dt++){let qt=Qe[dt];xt(A,P,qt,qt.viewport)}}else We.length>0&&bt(st,We,P,K),et&&U.render(P),xt(A,P,K)}ve!==null&&Z===0&&($e.updateMultisampleRenderTarget(ve),$e.updateRenderTargetMipmap(ve)),le&&F.end(S),P.isScene===!0&&P.onAfterRender(S,P,K),H.resetDefaultState(),j=-1,fe=null,w.pop(),w.length>0?(C=w[w.length-1],$e.setTextureUnits(C.state.textureUnits),x===!0&&G.setGlobalState(S.clippingPlanes,C.state.camera)):C=null,y.pop(),y.length>0?A=y[y.length-1]:A=null,R!==null&&R.renderEnd()};function St(P,K,me,le){if(P.visible===!1)return;if(P.layers.test(K.layers)){if(P.isGroup)me=P.renderOrder;else if(P.isLOD)P.autoUpdate===!0&&P.update(K);else if(P.isLight)C.pushLight(P),P.castShadow&&C.pushShadow(P);else if(P.isSprite){let st=K.isArrayCamera?se:_e;if(!P.frustumCulled||P.intersectsFrustum(st)){le&&Le.setFromMatrixPosition(P.matrixWorld).applyMatrix4(Y);let We=Ie.update(P),Qe=P.material;Qe.visible&&A.push(P,We,Qe,me,Le.z,null,K)}}else if(P.isMesh||P.isLine||P.isPoints){let st=K.isArrayCamera?se:_e;if(!P.frustumCulled||P.intersectsFrustum(st)){let We=Ie.update(P),Qe=P.material;if(le&&(P.boundingSphere!==void 0?(P.boundingSphere===null&&P.computeBoundingSphere(),Le.copy(P.boundingSphere.center)):(We.boundingSphere===null&&We.computeBoundingSphere(),Le.copy(We.boundingSphere.center)),Le.applyMatrix4(P.matrixWorld).applyMatrix4(Y)),Array.isArray(Qe)){let dt=We.groups;for(let Lt=0,qt=dt.length;Lt<qt;Lt++){let lt=dt[Lt],Ot=Qe[lt.materialIndex];Ot&&Ot.visible&&A.push(P,We,Ot,me,Le.z,lt,K)}}else Qe.visible&&A.push(P,We,Qe,me,Le.z,null,K)}}}let Be=P.children;for(let st=0,We=Be.length;st<We;st++)St(Be[st],K,me,le)}function xt(P,K,me,le){let{opaque:ne,transmissive:Be,transparent:st}=P;C.setupLightsView(me),x===!0&&G.setGlobalState(S.clippingPlanes,me),le&&Te.viewport(de.copy(le)),ne.length>0&&pt(ne,K,me),Be.length>0&&pt(Be,K,me),st.length>0&&pt(st,K,me),Te.buffers.depth.setTest(!0),Te.buffers.depth.setMask(!0),Te.buffers.color.setMask(!0),Te.setPolygonOffset(!1)}function bt(P,K,me,le){if((me.isScene===!0?me.overrideMaterial:null)!==null)return;if(C.state.transmissionRenderTarget[le.id]===void 0){let lt=tt.has("EXT_color_buffer_half_float")||tt.has("EXT_color_buffer_float");C.state.transmissionRenderTarget[le.id]=new Sn(1,1,{generateMipmaps:!0,type:lt?kn:oi,minFilter:Li,samples:Math.max(4,ct.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:kt.workingColorSpace})}let Be=C.state.transmissionRenderTarget[le.id],st=le.viewport||de;Be.setSize(st.z*S.transmissionResolutionScale,st.w*S.transmissionResolutionScale);let We=S.getRenderTarget(),Qe=S.getActiveCubeFace(),dt=S.getActiveMipmapLevel();S.setRenderTarget(Be),S.getClearColor(pe),Ce=S.getClearAlpha(),Ce<1&&S.setClearColor(16777215,.5),S.clear(),et&&U.render(me);let Lt=S.toneMapping;S.toneMapping=ls;let qt=le.viewport;if(le.viewport!==void 0&&(le.viewport=void 0),C.setupLightsView(le),x===!0&&G.setGlobalState(S.clippingPlanes,le),pt(P,me,le),$e.updateMultisampleRenderTarget(Be),$e.updateRenderTargetMipmap(Be),tt.has("WEBGL_multisampled_render_to_texture")===!1){let lt=!1;for(let Ot=0,wn=K.length;Ot<wn;Ot++){let Qt=K[Ot],{object:on,geometry:jn,material:ft,group:Qn}=Qt;if(ft.side===Tn&&on.layers.test(le.layers)){let Zt=ft.side;ft.side=Dn,ft.needsUpdate=!0,sn(on,me,le,jn,ft,Qn),ft.side=Zt,ft.needsUpdate=!0,lt=!0}}lt===!0&&($e.updateMultisampleRenderTarget(Be),$e.updateRenderTargetMipmap(Be))}S.setRenderTarget(We,Qe,dt),S.setClearColor(pe,Ce),qt!==void 0&&(le.viewport=qt),S.toneMapping=Lt}function pt(P,K,me){let le=K.isScene===!0?K.overrideMaterial:null;for(let ne=0,Be=P.length;ne<Be;ne++){let st=P[ne],{object:We,geometry:Qe,group:dt}=st,Lt=st.material;Lt.allowOverride===!0&&le!==null&&(Lt=le),We.layers.test(me.layers)&&sn(We,K,me,Qe,Lt,dt)}}function sn(P,K,me,le,ne,Be){R!==null&&ne.isNodeMaterial&&R.setObject(P,ne),P.onBeforeRender(S,K,me,le,ne,Be),P.modelViewMatrix.multiplyMatrices(me.matrixWorldInverse,P.matrixWorld),P.normalMatrix.getNormalMatrix(P.modelViewMatrix),ne.onBeforeRender(S,K,me,le,P,Be),ne.transparent===!0&&ne.side===Tn&&ne.forceSinglePass===!1?(ne.side=Dn,ne.needsUpdate=!0,S.renderBufferDirect(me,K,le,ne,P,Be),ne.side=as,ne.needsUpdate=!0,S.renderBufferDirect(me,K,le,ne,P,Be),ne.side=Tn):S.renderBufferDirect(me,K,le,ne,P,Be),P.onAfterRender(S,K,me,le,ne,Be)}function Pn(P){let K=0;for(let me of P)me.texture!==null&&K++;return K}function z(P,K,me){K.isScene!==!0&&(K=Xe);let le=it.get(P),ne=C.state.lights,Be=C.state.shadowsArray,st=ne.state.version,We=Me.getParameters(P,ne.state,Be,K,me,C.state.lightProbeGridArray),Qe=Me.getProgramCacheKey(We),dt=le.programs;le.environment=P.isMeshStandardMaterial||P.isMeshLambertMaterial||P.isMeshPhongMaterial?K.environment:null,le.fog=K.fog;let Lt=P.isMeshStandardMaterial||P.isMeshLambertMaterial&&!P.envMap||P.isMeshPhongMaterial&&!P.envMap;le.envMap=B.get(P.envMap||le.environment,Lt),le.envMapRotation=le.environment!==null&&P.envMap===null?K.environmentRotation:P.envMapRotation,dt===void 0&&(P.addEventListener("dispose",Ve),dt=new Map,le.programs=dt,le.programVariants=new Map);let qt=dt.get(Qe);if(qt!==void 0){if(le.currentProgram===qt&&le.lightsStateVersion===st)return Ue(P,We),qt}else We.uniforms=Me.getUniforms(P),R!==null&&P.isNodeMaterial&&R.build(P,me,We),P.onBeforeCompile(We,S),qt=Me.acquireProgram(We,Qe),dt.set(Qe,qt),le.uniforms=We.uniforms;let lt=le.uniforms;return(!P.isShaderMaterial&&!P.isRawShaderMaterial||P.clipping===!0)&&(lt.clippingPlanes=G.uniform),Ue(P,We),le.needsLights=Kt(P),le.lightsStateVersion=st,le.needsLights&&(lt.ambientLightColor.value=ne.state.ambient,lt.lightProbe.value=ne.state.probe,lt.sunLights.value=ne.state.sun,lt.sunLightShadows.value=ne.state.sunShadow,lt.directionalLights.value=ne.state.directional,lt.directionalLightShadows.value=ne.state.directionalShadow,lt.spotLights.value=ne.state.spot,lt.spotLightShadows.value=ne.state.spotShadow,lt.rectAreaLights.value=ne.state.rectArea,lt.ltc_1.value=ne.state.rectAreaLTC1,lt.ltc_2.value=ne.state.rectAreaLTC2,lt.pointLights.value=ne.state.point,lt.pointLightShadows.value=ne.state.pointShadow,lt.hemisphereLights.value=ne.state.hemi,lt.sunShadowMatrix.value=ne.state.sunShadowMatrix,lt.sunShadowCascade.value=ne.state.sunShadowCascade,lt.directionalShadowMatrix.value=ne.state.directionalShadowMatrix,lt.spotLightMatrix.value=ne.state.spotLightMatrix,lt.spotLightMap.value=ne.state.spotLightMap,lt.pointShadowMatrix.value=ne.state.pointShadowMatrix),le.numLightProbeGrids=Pn(C.state.lightProbeGridArray),le.currentProgram=qt,le.uniformsList=null,qt}function re(P,K,me,le,ne){let Be=it.get(P),st=Be.currentProgram.id+","+le+","+ne,We=Be.programVariants.get(st);return We===void 0?(We=z(P,K,me),Be.programVariants.set(st,We)):(Be.currentProgram=We,Be.uniformsList=null,Be.outputColorSpace=le,Be.toneMapping=ne),We}function ge(P){if(P.uniformsList===null){let K=P.currentProgram.getUniforms();P.uniformsList=Ao.seqWithValue(K.seq,P.uniforms)}return P.uniformsList}function Ue(P,K){let me=it.get(P);me.outputColorSpace=K.outputColorSpace,me.batching=K.batching,me.batchingColor=K.batchingColor,me.instancing=K.instancing,me.instancingColor=K.instancingColor,me.instancingMorph=K.instancingMorph,me.skinning=K.skinning,me.morphTargets=K.morphTargets,me.morphNormals=K.morphNormals,me.morphColors=K.morphColors,me.morphTargetsCount=K.morphTargetsCount,me.numClippingPlanes=K.numClippingPlanes,me.numIntersection=K.numClipIntersection,me.vertexAlphas=K.vertexAlphas,me.vertexTangents=K.vertexTangents,me.toneMapping=K.toneMapping}function He(P,K,me,le,ne){K.isScene!==!0&&(K=Xe),$e.resetTextureUnits();let Be=K.fog,st=le.isMeshStandardMaterial||le.isMeshLambertMaterial||le.isMeshPhongMaterial?K.environment:null,We=ve===null?S.outputColorSpace:ve.isXRRenderTarget===!0?ve.texture.colorSpace:kt.workingColorSpace,Qe=le.isMeshStandardMaterial||le.isMeshLambertMaterial&&!le.envMap||le.isMeshPhongMaterial&&!le.envMap,dt=B.get(le.envMap||st,Qe),Lt=le.vertexColors===!0&&!!me.attributes.color&&me.attributes.color.itemSize===4,qt=!!me.attributes.tangent&&(!!le.normalMap||le.anisotropy>0),lt=!!me.morphAttributes.position,Ot=!!me.morphAttributes.normal,wn=!!me.morphAttributes.color,Qt=ls;le.toneMapped&&(ve===null||ve.isXRRenderTarget===!0)&&(Qt=S.toneMapping);let on=me.morphAttributes.position||me.morphAttributes.normal||me.morphAttributes.color,jn=on!==void 0?on.length:0,ft=it.get(le),Qn=C.state.lights;if(x===!0&&(Ee===!0||P!==fe)){let _n=P===fe&&le.id===j;G.setState(le,P,_n)}let Zt=!1,Ti=!1;le.version===ft.__version?ft.needsLights&&ft.lightsStateVersion!==Qn.state.version||ne.isBatchedMesh&&ft.batching===!1||!ne.isBatchedMesh&&ft.batching===!0||ne.isBatchedMesh&&ft.batchingColor===!0&&ne._colorsTexture===null||ne.isBatchedMesh&&ft.batchingColor===!1&&ne._colorsTexture!==null||ne.isInstancedMesh&&ft.instancing===!1||!ne.isInstancedMesh&&ft.instancing===!0||ne.isSkinnedMesh&&ft.skinning===!1||!ne.isSkinnedMesh&&ft.skinning===!0||ne.isInstancedMesh&&ft.instancingColor===!0&&ne.instanceColor===null||ne.isInstancedMesh&&ft.instancingColor===!1&&ne.instanceColor!==null||ne.isInstancedMesh&&ft.instancingMorph===!0&&ne.morphTexture===null||ne.isInstancedMesh&&ft.instancingMorph===!1&&ne.morphTexture!==null||ft.envMap!==dt||le.fog===!0&&ft.fog!==Be||ft.numClippingPlanes!==void 0&&(ft.numClippingPlanes!==G.numPlanes||ft.numIntersection!==G.numIntersection)||ft.vertexAlphas!==Lt||ft.vertexTangents!==qt||ft.morphTargets!==lt||ft.morphNormals!==Ot||ft.morphColors!==wn||ft.morphTargetsCount!==jn||ft.numLightProbeGrids!==Pn(C.state.lightProbeGridArray)?Zt=!0:(ft.outputColorSpace!==We||ft.toneMapping!==Qt)&&(Ti=!0):(Zt=!0,ft.__version=le.version);let Wn=ft.currentProgram;(Zt===!0||Ti===!0)&&(Wn=Ti===!0?re(le,K,ne,We,Qt):z(le,K,ne),R&&le.isNodeMaterial&&R.onUpdateProgram(le,Wn,ft));let Hs=!1,$i=!1,Fi=!1,Jt=Wn.getUniforms(),qn=ft.uniforms;if(Te.useProgram(Wn.program)&&(Hs=!0,$i=!0,Fi=!0),le.id!==j&&(j=le.id,$i=!0),Hs||fe!==P){Te.buffers.depth.getReversed()&&P.reversedDepth!==!0&&(P._reversedDepth=!0,P.updateProjectionMatrix()),Jt.setValue(W,"projectionMatrix",P.projectionMatrix),Jt.setValue(W,"viewMatrix",P.matrixWorldInverse);let zn=Jt.map.cameraPosition;zn!==void 0&&zn.setValue(W,ye.setFromMatrixPosition(P.matrixWorld)),ct.logarithmicDepthBuffer&&Jt.setValue(W,"logDepthBufFC",2/(Math.log(P.far+1)/Math.LN2)),(le.isMeshPhongMaterial||le.isMeshToonMaterial||le.isMeshLambertMaterial||le.isMeshBasicMaterial||le.isMeshStandardMaterial||le.isShaderMaterial)&&Jt.setValue(W,"isOrthographic",P.isOrthographicCamera===!0),fe!==P&&(fe=P,$i=!0,Fi=!0)}if(ft.needsLights&&(Qn.state.sunShadowMap.length>0&&Jt.setValue(W,"sunShadowMap",Qn.state.sunShadowMap,$e),Qn.state.directionalShadowMap.length>0&&Jt.setValue(W,"directionalShadowMap",Qn.state.directionalShadowMap,$e),Qn.state.spotShadowMap.length>0&&Jt.setValue(W,"spotShadowMap",Qn.state.spotShadowMap,$e),Qn.state.pointShadowMap.length>0&&Jt.setValue(W,"pointShadowMap",Qn.state.pointShadowMap,$e)),ne.isSkinnedMesh){Jt.setOptional(W,ne,"bindMatrix"),Jt.setOptional(W,ne,"bindMatrixInverse");let _n=ne.skeleton;_n&&(_n.boneTexture===null&&_n.computeBoneTexture(),Jt.setValue(W,"boneTexture",_n.boneTexture,$e))}ne.isBatchedMesh&&(Jt.setOptional(W,ne,"batchingTexture"),Jt.setValue(W,"batchingTexture",ne._matricesTexture,$e),Jt.setOptional(W,ne,"batchingIdTexture"),Jt.setValue(W,"batchingIdTexture",ne._indirectTexture,$e),Jt.setOptional(W,ne,"batchingColorTexture"),ne._colorsTexture!==null&&Jt.setValue(W,"batchingColorTexture",ne._colorsTexture,$e));let pi=me.morphAttributes;if((pi.position!==void 0||pi.normal!==void 0||pi.color!==void 0)&&oe.update(ne,me,Wn),($i||ft.receiveShadow!==ne.receiveShadow)&&(ft.receiveShadow=ne.receiveShadow,Jt.setValue(W,"receiveShadow",ne.receiveShadow)),(le.isMeshStandardMaterial||le.isMeshLambertMaterial||le.isMeshPhongMaterial)&&le.envMap===null&&K.environment!==null&&(qn.envMapIntensity.value=K.environmentIntensity),qn.dfgLUT!==void 0&&(qn.dfgLUT.value=q1()),$i){if(Jt.setValue(W,"toneMappingExposure",S.toneMappingExposure),ft.needsLights&&vt(qn,Fi),Be&&le.fog===!0&&Fe.refreshFogUniforms(qn,Be),Fe.refreshMaterialUniforms(qn,le,Re,Ne,C.state.transmissionRenderTarget[P.id]),ft.needsLights&&ft.numLightProbeGrids>0){let _n=M,zn=0;for(let yi of C.state.lightProbeGridArray)yi.texture!==null&&(_n.textures[zn]=yi.texture,_n.min[zn]=yi.boundingBox.min,_n.max[zn]=yi.boundingBox.max,_n.resolution[zn]=yi.resolution,zn++);for(let yi in _n)_n[yi].length=zn;qn.probesSH.value=_n.textures,qn.probesMin.value=_n.min,qn.probesMax.value=_n.max,qn.probesResolution.value=_n.resolution}Ao.upload(W,ge(ft),qn,$e)}if(le.isShaderMaterial&&le.uniformsNeedUpdate===!0&&(Ao.upload(W,ge(ft),qn,$e),le.uniformsNeedUpdate=!1),le.isSpriteMaterial&&Jt.setValue(W,"center",ne.center),Jt.setValue(W,"modelViewMatrix",ne.modelViewMatrix),Jt.setValue(W,"normalMatrix",ne.normalMatrix),Jt.setValue(W,"modelMatrix",ne.matrixWorld),le.uniformsGroups!==void 0){let _n=le.uniformsGroups;for(let zn=0,yi=_n.length;zn<yi;zn++){let Ur=_n[zn];ce.update(Ur,Wn),ce.bind(Ur,Wn)}}return Wn}function vt(P,K){P.ambientLightColor.needsUpdate=K,P.lightProbe.needsUpdate=K,P.sunLights.needsUpdate=K,P.sunLightShadows.needsUpdate=K,P.directionalLights.needsUpdate=K,P.directionalLightShadows.needsUpdate=K,P.pointLights.needsUpdate=K,P.pointLightShadows.needsUpdate=K,P.spotLights.needsUpdate=K,P.spotLightShadows.needsUpdate=K,P.rectAreaLights.needsUpdate=K,P.hemisphereLights.needsUpdate=K}function Kt(P){return P.isMeshLambertMaterial||P.isMeshToonMaterial||P.isMeshPhongMaterial||P.isMeshStandardMaterial||P.isShadowMaterial||P.isShaderMaterial&&P.lights===!0}this.getActiveCubeFace=function(){return J},this.getActiveMipmapLevel=function(){return Z},this.getRenderTarget=function(){return ve},this.setRenderTargetTextures=function(P,K,me){let le=it.get(P);le.__autoAllocateDepthBuffer=P.resolveDepthBuffer===!1,le.__autoAllocateDepthBuffer===!1&&(le.__useRenderToTexture=!1),it.get(P.texture).__webglTexture=K,it.get(P.depthTexture).__webglTexture=le.__autoAllocateDepthBuffer?void 0:me,le.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(P,K){let me=it.get(P);me.__webglFramebuffer=K,me.__useDefaultFramebuffer=K===void 0},this.setRenderTarget=function(P,K=0,me=0){ve=P,J=K,Z=me;let le=null,ne=!1,Be=!1;if(P){let We=it.get(P);if(We.__useDefaultFramebuffer!==void 0){Te.bindFramebuffer(W.FRAMEBUFFER,We.__webglFramebuffer),de.copy(P.viewport),Se.copy(P.scissor),Pe=P.scissorTest,Te.viewport(de),Te.scissor(Se),Te.setScissorTest(Pe),j=-1;return}else if(We.__webglFramebuffer===void 0)$e.setupRenderTarget(P);else if(We.__hasExternalTextures)$e.rebindTextures(P,it.get(P.texture).__webglTexture,it.get(P.depthTexture).__webglTexture);else if(P.depthBuffer){let Lt=P.depthTexture;if(We.__boundDepthTexture!==Lt){if(Lt!==null&&it.has(Lt)&&(P.width!==Lt.image.width||P.height!==Lt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");$e.setupDepthRenderbuffer(P)}}let Qe=P.texture;(Qe.isData3DTexture||Qe.isDataArrayTexture||Qe.isCompressedArrayTexture)&&(Be=!0);let dt=it.get(P).__webglFramebuffer;P.isWebGLCubeRenderTarget?(Array.isArray(dt[K])?le=dt[K][me]:le=dt[K],ne=!0):P.samples>0&&$e.useMultisampledRTT(P)===!1?le=it.get(P).__webglMultisampledFramebuffer:Array.isArray(dt)?le=dt[me]:le=dt,de.copy(P.viewport),Se.copy(P.scissor),Pe=P.scissorTest}else de.copy(qe).multiplyScalar(Re).floor(),Se.copy(ut).multiplyScalar(Re).floor(),Pe=je;if(me!==0&&(le=k),Te.bindFramebuffer(W.FRAMEBUFFER,le)&&Te.drawBuffers(P,le),Te.viewport(de),Te.scissor(Se),Te.setScissorTest(Pe),ne){let We=it.get(P.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_CUBE_MAP_POSITIVE_X+K,We.__webglTexture,me)}else if(Be){let We=K;for(let Qe=0;Qe<P.textures.length;Qe++){let dt=it.get(P.textures[Qe]);W.framebufferTextureLayer(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0+Qe,dt.__webglTexture,me,We)}}else if(P!==null&&me!==0){let We=it.get(P.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,We.__webglTexture,me)}j=-1};function yn(P){let K=it.get(P);return(K.__readFormat!==P.format||K.__readType!==P.type)&&(K.__readFormat=P.format,K.__readType=P.type,K.__formatReadable=ct.textureFormatReadable(P.format),K.__typeReadable=ct.textureTypeReadable(P.type)),K}this.readRenderTargetPixels=function(P,K,me,le,ne,Be,st,We=0){if(!(P&&P.isWebGLRenderTarget)){Rt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Qe=it.get(P).__webglFramebuffer;if(P.isWebGLCubeRenderTarget&&st!==void 0&&(Qe=Qe[st],Array.isArray(Qe)&&(Qe=Qe[0])),Qe){Te.bindFramebuffer(W.FRAMEBUFFER,Qe);try{let dt=P.textures[We],Lt=dt.format,qt=dt.type;P.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+We);let lt=yn(dt);if(lt.__formatReadable===!1){Rt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(lt.__typeReadable===!1){Rt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}K>=0&&K<=P.width-le&&me>=0&&me<=P.height-ne&&W.readPixels(K,me,le,ne,D.convert(Lt),D.convert(qt),Be)}finally{let dt=ve!==null?it.get(ve).__webglFramebuffer:null;Te.bindFramebuffer(W.FRAMEBUFFER,dt)}}},this.readRenderTargetPixelsAsync=async function(P,K,me,le,ne,Be,st,We=0){if(!(P&&P.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Qe=it.get(P).__webglFramebuffer;if(P.isWebGLCubeRenderTarget&&st!==void 0&&(Qe=Qe[st],Array.isArray(Qe)&&(Qe=Qe[0])),Qe)if(K>=0&&K<=P.width-le&&me>=0&&me<=P.height-ne){Te.bindFramebuffer(W.FRAMEBUFFER,Qe);let dt=P.textures[We],Lt=dt.format,qt=dt.type;P.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+We);let lt=yn(dt);if(lt.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(lt.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Ot=W.createBuffer();W.bindBuffer(W.PIXEL_PACK_BUFFER,Ot),W.bufferData(W.PIXEL_PACK_BUFFER,Be.byteLength,W.STREAM_READ),W.readPixels(K,me,le,ne,D.convert(Lt),D.convert(qt),0),W.bindBuffer(W.PIXEL_PACK_BUFFER,null);let wn=ve!==null?it.get(ve).__webglFramebuffer:null;Te.bindFramebuffer(W.FRAMEBUFFER,wn);let Qt=W.fenceSync(W.SYNC_GPU_COMMANDS_COMPLETE,0);return W.flush(),await $p(W,Qt,4),W.bindBuffer(W.PIXEL_PACK_BUFFER,Ot),W.getBufferSubData(W.PIXEL_PACK_BUFFER,0,Be),W.bindBuffer(W.PIXEL_PACK_BUFFER,null),W.deleteBuffer(Ot),W.deleteSync(Qt),Be}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(P,K=null,me=0){let le=Math.pow(2,-me),ne=Math.floor(P.image.width*le),Be=Math.floor(P.image.height*le),st=K!==null?K.x:0,We=K!==null?K.y:0;$e.setTexture2D(P,0),W.copyTexSubImage2D(W.TEXTURE_2D,me,0,0,st,We,ne,Be),Te.unbindTexture()},this.copyTextureToTexture=function(P,K,me=null,le=null,ne=0,Be=0){let st,We,Qe,dt,Lt,qt,lt,Ot,wn,Qt=P.isCompressedTexture?P.mipmaps[Be]:P.image;if(me!==null)st=me.max.x-me.min.x,We=me.max.y-me.min.y,Qe=me.isBox3?me.max.z-me.min.z:1,dt=me.min.x,Lt=me.min.y,qt=me.isBox3?me.min.z:0;else{let Jt=Math.pow(2,-ne);st=Math.floor(Qt.width*Jt),We=Math.floor(Qt.height*Jt),P.isDataArrayTexture?Qe=Qt.depth:P.isData3DTexture?Qe=Math.floor(Qt.depth*Jt):Qe=1,dt=0,Lt=0,qt=0}le!==null?(lt=le.x,Ot=le.y,wn=le.z):(lt=0,Ot=0,wn=0);let on=D.convert(K.format),jn=D.convert(K.type),ft;K.isData3DTexture?($e.setTexture3D(K,0),ft=W.TEXTURE_3D):K.isDataArrayTexture||K.isCompressedArrayTexture?($e.setTexture2DArray(K,0),ft=W.TEXTURE_2D_ARRAY):($e.setTexture2D(K,0),ft=W.TEXTURE_2D),Te.activeTexture(W.TEXTURE0),Te.pixelStorei(W.UNPACK_FLIP_Y_WEBGL,K.flipY),Te.pixelStorei(W.UNPACK_PREMULTIPLY_ALPHA_WEBGL,K.premultiplyAlpha),Te.pixelStorei(W.UNPACK_ALIGNMENT,K.unpackAlignment);let Qn=Te.getParameter(W.UNPACK_ROW_LENGTH),Zt=Te.getParameter(W.UNPACK_IMAGE_HEIGHT),Ti=Te.getParameter(W.UNPACK_SKIP_PIXELS),Wn=Te.getParameter(W.UNPACK_SKIP_ROWS),Hs=Te.getParameter(W.UNPACK_SKIP_IMAGES);Te.pixelStorei(W.UNPACK_ROW_LENGTH,Qt.width),Te.pixelStorei(W.UNPACK_IMAGE_HEIGHT,Qt.height),Te.pixelStorei(W.UNPACK_SKIP_PIXELS,dt),Te.pixelStorei(W.UNPACK_SKIP_ROWS,Lt),Te.pixelStorei(W.UNPACK_SKIP_IMAGES,qt);let $i=P.isDataArrayTexture||P.isData3DTexture,Fi=K.isDataArrayTexture||K.isData3DTexture;if(P.isDepthTexture){let Jt=it.get(P),qn=it.get(K),pi=it.get(Jt.__renderTarget),_n=it.get(qn.__renderTarget);Te.bindFramebuffer(W.READ_FRAMEBUFFER,pi.__webglFramebuffer),Te.bindFramebuffer(W.DRAW_FRAMEBUFFER,_n.__webglFramebuffer);for(let zn=0;zn<Qe;zn++)$i&&(W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,it.get(P).__webglTexture,ne,qt+zn),W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,it.get(K).__webglTexture,Be,wn+zn)),W.blitFramebuffer(dt,Lt,dt+st,Lt+We,lt,Ot,lt+st,Ot+We,W.DEPTH_BUFFER_BIT,W.NEAREST);Te.bindFramebuffer(W.READ_FRAMEBUFFER,null),Te.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else if(ne!==0||P.isRenderTargetTexture||it.has(P)){let Jt=it.get(P),qn=it.get(K);Te.bindFramebuffer(W.READ_FRAMEBUFFER,N),Te.bindFramebuffer(W.DRAW_FRAMEBUFFER,V);for(let pi=0;pi<Qe;pi++)$i?W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,Jt.__webglTexture,ne,qt+pi):W.framebufferTexture2D(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,Jt.__webglTexture,ne),Fi?W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,qn.__webglTexture,Be,wn+pi):W.framebufferTexture2D(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,qn.__webglTexture,Be),ne!==0?W.blitFramebuffer(dt,Lt,dt+st,Lt+We,lt,Ot,lt+st,Ot+We,W.COLOR_BUFFER_BIT,W.NEAREST):Fi?W.copyTexSubImage3D(ft,Be,lt,Ot,wn+pi,dt,Lt,st,We):W.copyTexSubImage2D(ft,Be,lt,Ot,dt,Lt,st,We);Te.bindFramebuffer(W.READ_FRAMEBUFFER,null),Te.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else Fi?P.isDataTexture||P.isData3DTexture?W.texSubImage3D(ft,Be,lt,Ot,wn,st,We,Qe,on,jn,Qt.data):K.isCompressedArrayTexture?W.compressedTexSubImage3D(ft,Be,lt,Ot,wn,st,We,Qe,on,Qt.data):W.texSubImage3D(ft,Be,lt,Ot,wn,st,We,Qe,on,jn,Qt):P.isDataTexture?W.texSubImage2D(W.TEXTURE_2D,Be,lt,Ot,st,We,on,jn,Qt.data):P.isCompressedTexture?W.compressedTexSubImage2D(W.TEXTURE_2D,Be,lt,Ot,Qt.width,Qt.height,on,Qt.data):W.texSubImage2D(W.TEXTURE_2D,Be,lt,Ot,st,We,on,jn,Qt);Te.pixelStorei(W.UNPACK_ROW_LENGTH,Qn),Te.pixelStorei(W.UNPACK_IMAGE_HEIGHT,Zt),Te.pixelStorei(W.UNPACK_SKIP_PIXELS,Ti),Te.pixelStorei(W.UNPACK_SKIP_ROWS,Wn),Te.pixelStorei(W.UNPACK_SKIP_IMAGES,Hs),Be===0&&K.generateMipmaps===!0&&K.mipmapsAutoUpdate===!0&&W.generateMipmap(ft),Te.unbindTexture()},this.initRenderTarget=function(P){it.get(P).__webglFramebuffer===void 0&&$e.setupRenderTarget(P)},this.initTexture=function(P){P.isCubeTexture?$e.setTextureCube(P,0):P.isData3DTexture?$e.setTexture3D(P,0):P.isDataArrayTexture||P.isCompressedArrayTexture?$e.setTexture2DArray(P,0):$e.setTexture2D(P,0),Te.unbindTexture()},this.resetState=function(){J=0,Z=0,ve=null,Te.reset(),H.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ri}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=kt._getDrawingBufferColorSpace(e),t.unpackColorSpace=kt._getUnpackColorSpace()}}});var E0={};I0(E0,{RsRender:()=>ff});var M0,gs,Ho,bM,EM,S0,Nr,Oh,fl,Bh,TM,b0,kh,ff,T0=Yh(()=>{An();M0=10,gs=32,Ho=12,bM=64,EM=16,S0=/water|ocean|sea\b|sky/i,Nr=new ht,Oh=new ht,fl=new nt,Bh=new O,TM=new O,b0=new ht,kh=new ht,ff=class i{static async start(e,t){if(t.gpuState!=="ready"||!t.mod||!t.mod.N0Frame)throw new Error(t.gpuError||"WebGPU module not ready");let n=e.renderer.domElement,s=document.createElement("canvas");s.id="rsframe",s.setAttribute("aria-label","Rust WebGPU renderer"),Object.assign(s.style,{position:"fixed",inset:"0",width:"100%",height:"100%",zIndex:getComputedStyle(n).zIndex||"0",pointerEvents:"none"}),n.after(s);let r=new i(e,s);return r.size(),r.f=await t.mod.N0Frame.create(s),r.size(!0),r.install(),r}constructor(e,t){this.a=e,this.c=t,this.f=null,this.geo=new Map,this.inst=new Float32Array(gs*4096),this.draw=new Uint32Array(4*1024),this.lights=new Float32Array(Ho*256),this.p=new Float32Array(bM),this.layers=new Map,this.nextLayer=0,this.atlasMax=0,this.maps=0,this.pal=new Float32Array(16*256),this.palN=0,this.skinned=0,this.dlayers=new Map,this.nextData=0,this.dataMax=0,this.matQ=i.matLevel(),this.statsBuf=new Float64Array(8),this.error=null,this.lastFrame=-1,this.skipped=0,this.drawn=0}static matLevel(){let e=new URLSearchParams(location.search),t=e.get("rsmat");if(e.get("rstex")==="0")return 0;if(t!=null&&t!=="")return Math.max(0,Math.min(3,+t|0));let n=document.documentElement.dataset.quality||"high";return n==="low"?1:n==="med"||n==="medium"?2:3}size(e){let t=Math.min(devicePixelRatio||1,this.a.pr||1.5),n=Math.max(2,Math.round(innerWidth*t)),s=Math.max(2,Math.round(innerHeight*t));(this.c.width!==n||this.c.height!==s||e)&&(this.c.width=n,this.c.height=s,this.f&&this.f.resize(n,s))}install(){let e=this.a.renderer;this.orig=e.render.bind(e),this.a.renderer.domElement.style.opacity="0",e.render=(t,n)=>{if(!n||!(n.isPerspectiveCamera||n.isOrthographicCamera)||!t||t.children.length<2)return;let s=this.a.frameId??Math.floor(performance.now()*1e3);if(s!==this.lastFrame){this.lastFrame=s;try{this.render(t,n)}catch(r){this.error=String(r?.message||r),console.error("rs render:",this.error),this.stop()}}}}stop(){this.orig&&(this.a.renderer.render=this.orig,this.a.renderer.domElement.style.opacity=""),this.c.remove();try{this.f&&this.f.free()}catch{}this.f=null}farGeometry(e){let t=e.userData.hole,n=[t.x,t.y,t.z,t.w].map(f=>Math.round(f/200)).join(","),s=e.geometry,r=e.userData._rsFar;if(r&&r.key===n&&r.src===s)return r.g;let o=s.attributes.position,a=s.index.array,l=e.matrixWorld.elements,c=[],h=f=>l[0]*o.getX(f)+l[4]*o.getY(f)+l[8]*o.getZ(f)+l[12],u=f=>l[2]*o.getX(f)+l[6]*o.getY(f)+l[10]*o.getZ(f)+l[14];for(let f=0;f<a.length;f+=3){let g=a[f],b=a[f+1],m=a[f+2],p=(h(g)+h(b)+h(m))/3,v=(u(g)+u(b)+u(m))/3;p>t.x&&v>t.y&&p<t.z&&v<t.w||c.push(g,b,m)}if(r&&r.g){let f=this.geo.get(r.g);f&&(this.f.mesh_free(f.id),this.geo.delete(r.g)),r.g.dispose()}let d=new jt;for(let f in s.attributes)d.setAttribute(f,s.attributes[f]);return d.setIndex(c),e.userData._rsFar={key:n,src:s,g:d},d}mesh(e,t){let n=e.attributes.position;if(!n)return-1;let s=(t?t.uHeight.value.version*1e12:0)+n.version+(e.attributes.normal?e.attributes.normal.version:0)*1e6+(e.index?e.index.version*1e9:0),r=this.geo.get(e);if(r&&r.ver===s)return r.id;e.attributes.normal||e.computeVertexNormals();let o=n.count,a=e.attributes.normal,l=e.attributes.color,c=e.attributes.aBase,h=new Float32Array(o*M0),u=t&&t.uHeight.value.image.data,d=t&&t.uN.value,f=t&&t.uS.value,g=d+1,b=(v,_)=>u[Math.min(d,Math.max(0,_))*g+Math.min(d,Math.max(0,v))];for(let v=0;v<o;v++){let _=v*M0;if(h[_]=n.getX(v),h[_+1]=n.getY(v),h[_+2]=n.getZ(v),h[_+3]=a.getX(v),h[_+4]=a.getY(v),h[_+5]=a.getZ(v),u){let M=Math.floor((h[_]/f+.5)*d+.5),A=Math.floor((h[_+2]/f+.5)*d+.5),C=f/d;h[_+1]=b(M,A);let y=b(M-1,A)-b(M+1,A),w=b(M,A-1)-b(M,A+1),F=2*C,S=Math.hypot(y,F,w);h[_+3]=y/S,h[_+4]=F/S,h[_+5]=w/S}l?(h[_+6]=l.getX(v),h[_+7]=l.getY(v),h[_+8]=l.getZ(v),h[_+9]=c?c.getX(v):l.itemSize>3?l.getW(v):1):h[_+6]=h[_+7]=h[_+8]=h[_+9]=1}if(r&&r.n===o&&r.idxVer===(e.index?e.index.version:0))return this.f.mesh_update(r.id,h),r.ver=s,r.id;r&&this.f.mesh_free(r.id);let m;if(e.index)m=e.index.array instanceof Uint32Array?e.index.array:Uint32Array.from(e.index.array);else{m=new Uint32Array(o-o%3);for(let v=0;v<m.length;v++)m[v]=v}e.drawRange&&e.drawRange.count!==1/0&&e.index&&(m=m.subarray(e.drawRange.start,e.drawRange.start+e.drawRange.count));let p=this.f.mesh_add(h,m);return this.geo.set(e,{id:p,ver:s,n:o,idxVer:e.index?e.index.version:0,uvOK:!1}),p}material(e,t){if(Array.isArray(e)&&(e=e[0]),!e||e.visible===!1||e.side===Dn||e.transparent&&(e.blending===Vn||e.opacity<.02)||e.isShaderMaterial||e.isRawShaderMaterial||S0.test(t.name||"")||S0.test(e.name||""))return null;let n=this._mo||(this._mo=new Float32Array(EM)),s=this.matQ,r=e.color||fl.setRGB(.6,.6,.58);n[0]=r.r,n[1]=r.g,n[2]=r.b,n[3]=e.transparent?e.opacity:1,n[4]=e.roughness??.7,n[5]=e.metalness??0;let o=e.emissive?(e.emissive.r+e.emissive.g+e.emissive.b)/3*(e.emissiveIntensity??1):0;n[6]=e.isMeshBasicMaterial?1.2:o*3,n[7]=0,n[8]=0,n[9]=1,n[10]=0,n[11]=0,n[12]=n[13]=n[14]=n[15]=-1,n.tex=null,s>=2&&e.userData&&e.userData.u&&/windows/.test(e.customProgramCacheKey?e.customProgramCacheKey():"")&&(n[7]=2);let a=e.userData&&e.userData.fl,l=e.map&&e.map.image?e.map:null;if(l&&s>=1)if(a&&(n[8]=a.tile,n[9]=e.userData.real&&l.userData.aspect||1),a&&e.userData.real)if(s>=3&&a.bump){let c=this.layer(l,!0);c>=0&&(n[10]=a.bump,n[11]=c)}else n[8]=0;else{let c=this.layer(l);c>=0?(n[7]=4+c,n.tex=l):n[8]=0}if(s>=2){let c=e.normalMap&&e.normalMap.image?e.normalMap:null;if(c){let d=this.layer(c,!0);d>=0&&(n[12]=d,!n.tex&&!n[8]&&(n.tex=c))}let h=e.metalnessMap&&e.metalnessMap.image?e.metalnessMap:e.roughnessMap&&e.roughnessMap.image?e.roughnessMap:null;if(h&&(!e.roughnessMap||!e.metalnessMap||e.roughnessMap===e.metalnessMap)){let d=this.layer(h,!0);d>=0&&(n[13]=d,!n.tex&&!n[8]&&(n.tex=h))}let u=e.emissiveMap&&e.emissiveMap.image?e.emissiveMap:null;if(u){let d=this.layer(u);d>=0&&(n[14]=d,!n.tex&&!n[8]&&(n.tex=u),n[6]<=0&&(n[6]=3))}}return e.clearcoat>0&&(n[4]=Math.min(n[4],.25)),n}layer(e,t){let n=e&&e.image,s=t?this.f.tex_set_data:this.f.tex_set;if(!n||!(n.width>0)||!s)return-1;let r=t?this.dlayers:this.layers,o=r.get(e);if(!o){let a=t?this.dataMax||=this.f.constructor.data_layers?this.f.constructor.data_layers():12:this.atlasMax||=this.f.constructor.atlas_layers?this.f.constructor.atlas_layers():16;if((t?this.nextData:this.nextLayer)>=a)return-1;o={layer:t?this.nextData++:this.nextLayer++,ver:-1},r.set(e,o),this.maps=this.layers.size+this.dlayers.size}if(o.ver!==e.version||e.isVideoTexture)try{let a=this._tc||(this._tc=document.createElement("canvas"));a.width=a.height=512;let l=this._tg||(this._tg=a.getContext("2d",{willReadFrequently:!0}));l.clearRect(0,0,512,512),l.drawImage(n,0,0,512,512);let c=new Uint8Array(l.getImageData(0,0,512,512).data.buffer);t?this.f.tex_set_data(o.layer,c):this.f.tex_set(o.layer,c),o.ver=e.version}catch{return o.ver=e.version,-1}return o.layer}uvs(e,t,n){let s=n.flipY!==!1,r=n.repeat,o=n.offset,a=(s?"f":"n")+(r?r.x+","+r.y:"")+(o?":"+o.x+","+o.y:""),l=this.geo.get(e);if(!l||l.uvOK&&l.uvKey===a||!this.f.mesh_set_uv)return;let c=e.attributes.uv;if(!c)return;let h=c.count,u=new Float32Array(h*2),d=r?r.x:1,f=r?r.y:1,g=o?o.x:0,b=o?o.y:0;for(let m=0;m<h;m++){let p=c.getX(m)*d+g,v=c.getY(m)*f+b;u[m*2]=p,u[m*2+1]=s?1-v:v}try{this.f.mesh_set_uv(t,u),l.uvOK=!0,l.uvKey=a}catch{l.uvOK=!0}}lampLights(e,t,n,s){let r=e.userData.lamp;for(let o=0;o<e.count;o++){e.getMatrixAt(o,Oh),Nr.multiplyMatrices(e.matrixWorld,Oh);let a=Nr.elements[12],l=Nr.elements[13]+r,c=Nr.elements[14],h=(a-t.x)**2+(c-t.z)**2;h<22500&&s.push({x:a,y:l,z:c,d:h})}}skinData(e,t){let n=this.geo.get(e);if(!n||n.skinOK||!this.f.mesh_set_skin)return;n.skinOK=!0;let s=e.attributes.skinIndex,r=e.attributes.skinWeight;if(!s||!r)return;let o=s.count,a=new Float32Array(o*8);for(let l=0;l<o;l++)a[l*8]=s.getX(l),a[l*8+1]=s.getY(l),a[l*8+2]=s.getZ(l),a[l*8+3]=s.getW(l),a[l*8+4]=r.getX(l),a[l*8+5]=r.getY(l),a[l*8+6]=r.getZ(l),a[l*8+7]=r.getW(l);try{this.f.mesh_set_skin(t,a)}catch{}}palette(e){let t=e.skeleton;if(!t||!t.bones.length||!this.f.set_palette)return-1;let n=t.bones.length;if(this.palN+n>8192)return-1;this.pal=this.grow("pal",(this.palN+n)*16,16);for(let r=0;r<n;r++)kh.multiplyMatrices(t.bones[r].matrixWorld,t.boneInverses[r]),kh.premultiply(e.bindMatrixInverse),kh.multiply(e.bindMatrix),this.pal.set(kh.elements,(this.palN+r)*16);let s=this.palN;return this.palN+=n,this.skinned++,s}grow(e,t,n){let s=this[e];if(s.length>=t)return s;let r=new s.constructor(Math.max(t,s.length*2)+n*64);return r.set(s),this[e]=r}render(e,t){this.size(),e.updateMatrixWorld(),t.parent===null&&t.updateMatrixWorld(),this.palN=0,this.skinned=0;let n=this.a.env?this.a.env.day:1,s=Math.max(0,Math.min(1,(.4-n)/.25)),r=[],o=new Map,a=0,l=0,c=null,h=-1,u=t.getWorldPosition(TM),d=[],f=(S,I,R,k,N,V,J)=>{let Z=R[3]<1,ve=Z?-S-1:S,j=o.get(ve);j||o.set(ve,j={at:[],shadow:0,gl:Z,id:S,dist:0}),j.shadow|=J&&!Z?1:0,Z&&(j.dist+=(I.elements[12]-u.x)**2+(I.elements[13]-u.y)**2+(I.elements[14]-u.z)**2);let fe=this.grow("inst",(a+1)*gs,gs),de=a*gs;fe.set(I.elements,de),fe[de+16]=k,fe[de+17]=N,fe[de+18]=V,fe[de+19]=R[3],fe[de+20]=R[4],fe[de+21]=R[5],fe[de+22]=R[6],fe[de+23]=R[7];for(let Se=0;Se<8;Se++)fe[de+24+Se]=R[8+Se];j.at.push(a),a++};e.traverseVisible(S=>{if(S.isDirectionalLight){S.intensity>h&&(h=S.intensity,c=S);return}if((S.isPointLight||S.isSpotLight)&&S.intensity>0){d.push(S);return}if(S.isInstancedMesh&&S.userData.lamp&&s>.02&&this.lampLights(S,u,s,r),!S.isMesh||S.isSprite||this.a.grass&&S===this.a.grass.mesh)return;let I=this.material(S.material,S);if(!I)return;let R=S.userData.hole?this.farGeometry(S):null,k=this.a.terrain,N=k&&S===k.mesh&&k.uniforms;N&&(I[7]=1);let V=this.mesh(R||S.geometry,N?k.uniforms:null);if(V<0)return;I.tex&&this.uvs(S.geometry,V,I.tex),S.isSkinnedMesh&&(this.skinData(S.geometry,V),I[15]=this.palette(S));let J=S.castShadow!==!1;if(S.isInstancedMesh){let Z=S.instanceColor;for(let ve=0;ve<S.count;ve++)S.getMatrixAt(ve,Oh),Nr.multiplyMatrices(S.matrixWorld,Oh),Z?(S.getColorAt(ve,fl),f(V,Nr,I,fl.r*I[0],fl.g*I[1],fl.b*I[2],J)):f(V,Nr,I,I[0],I[1],I[2],J)}else f(V,S.matrixWorld,I,I[0],I[1],I[2],J)});let g=this.inst.slice(0,a*gs),b=0,m=0,p=[...o.values()].sort((S,I)=>S.gl-I.gl||(S.gl?I.dist/I.at.length-S.dist/S.at.length:0));for(let S of p){let I=this.grow("draw",(m+1)*4,4);I[m*4]=S.id,I[m*4+1]=b,I[m*4+2]=S.at.length,I[m*4+3]=S.shadow|(S.gl?2:0),m++;for(let R of S.at)this.inst.set(g.subarray(R*gs,R*gs+gs),b++*gs)}d.sort((S,I)=>S.getWorldPosition(Bh).distanceToSquared(u)-I.getWorldPosition(Bh).distanceToSquared(u));let v=Math.min(d.length,256);for(let S of d.slice(0,v)){let I=this.lights,R=l*Ho,k=S.getWorldPosition(Bh),N=S.intensity*(S.isSpotLight,1);if(I[R]=k.x,I[R+1]=k.y,I[R+2]=k.z,I[R+3]=S.distance>0?S.distance:40,I[R+4]=S.color.r*N,I[R+5]=S.color.g*N,I[R+6]=S.color.b*N,I[R+7]=S.isSpotLight?1:0,S.isSpotLight){let V=S.target.getWorldPosition(new O).sub(k).normalize();I[R+8]=V.x,I[R+9]=V.y,I[R+10]=V.z,I[R+11]=Math.cos(S.angle)}else I[R+8]=0,I[R+9]=-1,I[R+10]=0,I[R+11]=-1;l++}if(this.extra&&this.extra.length)for(let S of this.extra)r.push({x:S[0],y:S[1],z:S[2],d:(S[0]-u.x)**2+(S[2]-u.z)**2,e:S});if(r.length){r.sort((I,R)=>I.d-R.d);let S=this.grow("lights",(l+Math.min(r.length,1024-l))*Ho,Ho);for(let I=0;I<r.length&&l<1024;I++,l++){let R=r[I],k=l*Ho;S[k]=R.x,S[k+1]=R.y,S[k+2]=R.z,R.e?(S[k+3]=R.e[3],S[k+4]=R.e[4],S[k+5]=R.e[5],S[k+6]=R.e[6]):(S[k+3]=24,S[k+4]=22*s,S[k+5]=14*s,S[k+6]=6.5*s),S[k+7]=0,S[k+8]=0,S[k+9]=-1,S[k+10]=0,S[k+11]=-1}}this.palN&&this.f.set_palette(this.pal.subarray(0,this.palN*16)),this.f.set_frame(this.inst.subarray(0,a*gs),this.draw.subarray(0,m*4),this.lights.subarray(0,l*Ho));let _=this.p;_.set(t.matrixWorldInverse.elements,0),_.set(t.projectionMatrix.elements,16),b0.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse).invert(),_.set(b0.elements,32),_[48]=u.x,_[49]=u.y,_[50]=u.z,_[51]=performance.now()/1e3;let M=Bh.set(.4,.8,.3);c&&(c.getWorldPosition(M),M.sub(c.target.getWorldPosition(new O)));let A=this.a.env&&this.a.env.p;if(A&&A.time!=null&&!c){let S=(A.time-6)/12*Math.PI;M.set(Math.cos(S),Math.sin(S),.3)}let C=this.a.env&&this.a.env.shared&&this.a.env.shared.uSun;C&&M.copy(C.value),M.normalize(),_[52]=M.x,_[53]=M.y,_[54]=M.z,_[55]=t.near||.1;let y=this.a.weather||{};_[56]=y.wet||0,_[61]=y.rain||0;let w=this.a.geo;_[57]=w&&w.active?-.4:this.a.water&&this.a.water.mesh&&this.a.water.mesh.visible?this.a.water.level:-1e9;let F=e.fog;_[58]=F?F.density!=null?F.density*.6:1.6/Math.max(F.far,50):.0012,_[59]=this.exposure??1,_[60]=t.isOrthographicCamera?1:0,_[62]=this.shadowRange??90,this.f.render(_),this.drawn++}info(){if(!this.f)return{on:!1,error:this.error};this.f.stats_into(this.statsBuf);let e=this.statsBuf;return{on:!0,adapter:this.f.adapter(),drawCalls:e[0],triangles:e[1],gpuMs:e[2]<0?null:+e[2].toFixed(3),frames:e[3],meshes:e[4],vertices:e[5],instances:e[6],lights:e[7],skinned:this.skinned,error:this.error}}}});An();An();var us={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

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


		}`};An();An();var fi=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},Y1=new Fs(-1,1,1,-1,0,1),Sd=class extends jt{constructor(){super(),this.setAttribute("position",new Ut([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new Ut([0,2,0,0,2,0],2))}},K1=new Sd,ds=class{constructor(e){this._mesh=new xe(K1,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,Y1)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};var Po=class extends fi{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof fn?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=ii.clone(e.uniforms),this.material=new fn({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new ds(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var il=class extends fi{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){let s=e.getContext(),r=e.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let o,a;this.inverse?(o=0,a=1):(o=1,a=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),r.buffers.stencil.setFunc(s.ALWAYS,o,4294967295),r.buffers.stencil.setClear(a),r.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(s.EQUAL,1,4294967295),r.buffers.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),r.buffers.stencil.setLocked(!0)}},yh=class extends fi{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var _h=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let n=e.getSize(new Ae);this._width=n.width,this._height=n.height,t=new Sn(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:kn}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new Po(us),this.copyPass.material.blending=ti,this.timer=new Oa}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),n=!1;for(let s=0,r=this.passes.length;s<r;s++){let o=this.passes[s];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),o.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),o.needsSwap){if(n){let a=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(a.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(a.EQUAL,1,4294967295)}this.swapBuffers()}il!==void 0&&(o instanceof il?n=!0:o instanceof yh&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new Ae);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let n=this._width*this._pixelRatio,s=this._height*this._pixelRatio;this.renderTarget1.setSize(n,s),this.renderTarget2.setSize(n,s);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(n,s)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};An();var Mh=class extends fi{constructor(e,t,n=null,s=null,r=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=s,this.clearAlpha=r,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new nt}render(e,t,n){let s=e.autoClear;e.autoClear=!1;let r,o;this.overrideMaterial!==null&&(o=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(r=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(r),this.overrideMaterial!==null&&(this.scene.overrideMaterial=o),e.autoClear=s}};An();An();var Bm={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new nt(0)},defaultOpacity:{value:0}},vertexShader:`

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

		}`};var Io=class i extends fi{constructor(e,t=1,n,s){super(),this.strength=t,this.radius=n,this.threshold=s,this.resolution=e!==void 0?new Ae(e.x,e.y):new Ae(256,256),this.clearColor=new nt(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new Sn(r,o,{type:kn,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){let u=new Sn(r,o,{type:kn,depthBuffer:!1});u.texture.name="UnrealBloomPass.h"+h,u.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(u);let d=new Sn(r,o,{type:kn,depthBuffer:!1});d.texture.name="UnrealBloomPass.v"+h,d.texture.generateMipmaps=!1,this.renderTargetsVertical.push(d),r=Math.round(r/2),o=Math.round(o/2)}let a=Bm;this.highPassUniforms=ii.clone(a.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new fn({uniforms:this.highPassUniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new Ae(1/r,1/o),r=Math.round(r/2),o=Math.round(o/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new O(1,1,1),new O(1,1,1),new O(1,1,1),new O(1,1,1),new O(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=ii.clone(us.uniforms),this.blendMaterial=new fn({uniforms:this.copyUniforms,vertexShader:us.vertexShader,fragmentShader:us.fragmentShader,premultipliedAlpha:!0,blending:Vn,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new nt,this._oldClearAlpha=1,this._basic=new Wt,this._fsQuad=new ds(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),s=Math.round(t/2);this.renderTargetBright.setSize(n,s);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(n,s),this.renderTargetsVertical[r].setSize(n,s),this.separableBlurMaterials[r].uniforms.invSize.value=new Ae(1/n,1/s),n=Math.round(n/2),s=Math.round(s/2)}render(e,t,n,s,r){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();let o=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),r&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=n.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=n.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let a=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=a.texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),a=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(n),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=o}_getSeparableBlurMaterial(e){let t=[],n=e/3;for(let o=0;o<e;o++)t.push(.39894*Math.exp(-.5*o*o/(n*n))/n);let s=[],r=[];for(let o=1;o<e;o+=2){let a=t[o],l=o+1<e?t[o+1]:0,c=a+l;s.push((o*a+(o+1)*l)/c),r.push(c)}return new fn({defines:{KERNEL_PAIRS:s.length},uniforms:{colorTexture:{value:null},invSize:{value:new Ae(.5,.5)},direction:{value:new Ae(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:s},gaussianWeights:{value:r}},vertexShader:`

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

				}`})}_getCompositeMaterial(e){return new fn({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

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

				}`})}};Io.BlurDirectionX=new Ae(1,0);Io.BlurDirectionY=new Ae(0,1);An();var sl={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`};var Sh=class extends fi{constructor(){super(),this.isOutputPass=!0,this.uniforms=ii.clone(sl.uniforms),this.material=new go({name:sl.name,uniforms:this.uniforms,vertexShader:sl.vertexShader,fragmentShader:sl.fragmentShader}),this._fsQuad=new ds(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},kt.getTransfer(this._outputColorSpace)===rn&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===za?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Ha?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Ga?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===wr?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Wa?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Xa?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===Va&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};An();An();var rl={name:"GTAOShader",defines:{PERSPECTIVE_CAMERA:1,SAMPLES:16,NORMAL_VECTOR_TYPE:1,SCREEN_SPACE_RADIUS:0,SCREEN_SPACE_RADIUS_SCALE:100,SCENE_CLIP_BOX:0},uniforms:{tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Ae},cameraNear:{value:null},cameraFar:{value:null},cameraProjectionMatrix:{value:new ht},cameraProjectionMatrixInverse:{value:new ht},cameraWorldMatrix:{value:new ht},radius:{value:.25},distanceExponent:{value:1},thickness:{value:1},distanceFallOff:{value:1},scale:{value:1},sceneBoxMin:{value:new O(-1,-1,-1)},sceneBoxMax:{value:new O(1,1,1)}},vertexShader:`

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
		}`},ol={name:"GTAODepthShader",defines:{PERSPECTIVE_CAMERA:1},uniforms:{tDepth:{value:null},cameraNear:{value:null},cameraFar:{value:null}},vertexShader:`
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

		}`},bh={name:"GTAOBlendShader",uniforms:{tDiffuse:{value:null},intensity:{value:1}},vertexShader:`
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
		}`};function km(i=5){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=Z1(e),n=t.length,s=new Uint8Array(n*4);for(let o=0;o<n;++o){let a=t[o],l=2*Math.PI*a/n,c=new O(Math.cos(l),Math.sin(l),0).normalize();s[o*4]=(c.x*.5+.5)*255,s[o*4+1]=(c.y*.5+.5)*255,s[o*4+2]=127,s[o*4+3]=255}let r=new is(s,e,e);return r.wrapS=Yn,r.wrapT=Yn,r.needsUpdate=!0,r}function Z1(i){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=e*e,n=Array(t).fill(0),s=Math.floor(e/2),r=e-1;for(let o=1;o<=t;){if(s===-1&&r===e?(r=e-2,s=0):(r===e&&(r=0),s<0&&(s=e-1)),n[s*e+r]!==0){r-=2,s++;continue}else n[s*e+r]=o++;r++,s--}return n}An();var al={name:"PoissonDenoiseShader",defines:{SAMPLES:16,SAMPLE_VECTORS:bd(16,2,1),NORMAL_VECTOR_TYPE:1},uniforms:{tDiffuse:{value:null},tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Ae},cameraProjectionMatrixInverse:{value:new ht},lumaPhi:{value:5},depthPhi:{value:5},normalPhi:{value:5},radius:{value:4},index:{value:0}},vertexShader:`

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
		}`};function bd(i,e,t){let n=$1(i,e,t),s="vec3[SAMPLES](";for(let r=0;r<i;r++){let o=n[r];s+=`vec3(${o.x}, ${o.y}, ${o.z})${r<i-1?",":")"}`}return s}function $1(i,e,t){let n=[];for(let s=0;s<i;s++){let r=2*Math.PI*e*s/i,o=Math.pow(s/(i-1),t);n.push(new O(Math.cos(r),Math.sin(r),o))}return n}var Eh=class{constructor(e=Math){this.grad3=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]],this.grad4=[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]],this.p=[];for(let t=0;t<256;t++)this.p[t]=Math.floor(e.random()*256);this.perm=[];for(let t=0;t<512;t++)this.perm[t]=this.p[t&255];this.simplex=[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]}noise(e,t){let n,s,r,o=.5*(Math.sqrt(3)-1),a=(e+t)*o,l=Math.floor(e+a),c=Math.floor(t+a),h=(3-Math.sqrt(3))/6,u=(l+c)*h,d=l-u,f=c-u,g=e-d,b=t-f,m,p;g>b?(m=1,p=0):(m=0,p=1);let v=g-m+h,_=b-p+h,M=g-1+2*h,A=b-1+2*h,C=l&255,y=c&255,w=this.perm[C+this.perm[y]]%12,F=this.perm[C+m+this.perm[y+p]]%12,S=this.perm[C+1+this.perm[y+1]]%12,I=.5-g*g-b*b;I<0?n=0:(I*=I,n=I*I*this._dot(this.grad3[w],g,b));let R=.5-v*v-_*_;R<0?s=0:(R*=R,s=R*R*this._dot(this.grad3[F],v,_));let k=.5-M*M-A*A;return k<0?r=0:(k*=k,r=k*k*this._dot(this.grad3[S],M,A)),70*(n+s+r)}noise3d(e,t,n){let s,r,o,a,c=(e+t+n)*.3333333333333333,h=Math.floor(e+c),u=Math.floor(t+c),d=Math.floor(n+c),f=1/6,g=(h+u+d)*f,b=h-g,m=u-g,p=d-g,v=e-b,_=t-m,M=n-p,A,C,y,w,F,S;v>=_?_>=M?(A=1,C=0,y=0,w=1,F=1,S=0):v>=M?(A=1,C=0,y=0,w=1,F=0,S=1):(A=0,C=0,y=1,w=1,F=0,S=1):_<M?(A=0,C=0,y=1,w=0,F=1,S=1):v<M?(A=0,C=1,y=0,w=0,F=1,S=1):(A=0,C=1,y=0,w=1,F=1,S=0);let I=v-A+f,R=_-C+f,k=M-y+f,N=v-w+2*f,V=_-F+2*f,J=M-S+2*f,Z=v-1+3*f,ve=_-1+3*f,j=M-1+3*f,fe=h&255,de=u&255,Se=d&255,Pe=this.perm[fe+this.perm[de+this.perm[Se]]]%12,pe=this.perm[fe+A+this.perm[de+C+this.perm[Se+y]]]%12,Ce=this.perm[fe+w+this.perm[de+F+this.perm[Se+S]]]%12,Oe=this.perm[fe+1+this.perm[de+1+this.perm[Se+1]]]%12,Ne=.6-v*v-_*_-M*M;Ne<0?s=0:(Ne*=Ne,s=Ne*Ne*this._dot3(this.grad3[Pe],v,_,M));let Re=.6-I*I-R*R-k*k;Re<0?r=0:(Re*=Re,r=Re*Re*this._dot3(this.grad3[pe],I,R,k));let ze=.6-N*N-V*V-J*J;ze<0?o=0:(ze*=ze,o=ze*ze*this._dot3(this.grad3[Ce],N,V,J));let at=.6-Z*Z-ve*ve-j*j;return at<0?a=0:(at*=at,a=at*at*this._dot3(this.grad3[Oe],Z,ve,j)),32*(s+r+o+a)}noise4d(e,t,n,s){let r=this.grad4,o=this.simplex,a=this.perm,l=(Math.sqrt(5)-1)/4,c=(5-Math.sqrt(5))/20,h,u,d,f,g,b=(e+t+n+s)*l,m=Math.floor(e+b),p=Math.floor(t+b),v=Math.floor(n+b),_=Math.floor(s+b),M=(m+p+v+_)*c,A=m-M,C=p-M,y=v-M,w=_-M,F=e-A,S=t-C,I=n-y,R=s-w,k=F>S?32:0,N=F>I?16:0,V=S>I?8:0,J=F>R?4:0,Z=S>R?2:0,ve=I>R?1:0,j=k+N+V+J+Z+ve,fe=o[j][0]>=3?1:0,de=o[j][1]>=3?1:0,Se=o[j][2]>=3?1:0,Pe=o[j][3]>=3?1:0,pe=o[j][0]>=2?1:0,Ce=o[j][1]>=2?1:0,Oe=o[j][2]>=2?1:0,Ne=o[j][3]>=2?1:0,Re=o[j][0]>=1?1:0,ze=o[j][1]>=1?1:0,at=o[j][2]>=1?1:0,qe=o[j][3]>=1?1:0,ut=F-fe+c,je=S-de+c,_e=I-Se+c,se=R-Pe+c,x=F-pe+2*c,Ee=S-Ce+2*c,Y=I-Oe+2*c,ye=R-Ne+2*c,Le=F-Re+3*c,Xe=S-ze+3*c,et=I-at+3*c,Ge=R-qe+3*c,W=F-1+4*c,gt=S-1+4*c,tt=I-1+4*c,ct=R-1+4*c,Te=m&255,wt=p&255,it=v&255,$e=_&255,B=a[Te+a[wt+a[it+a[$e]]]]%32,T=a[Te+fe+a[wt+de+a[it+Se+a[$e+Pe]]]]%32,ae=a[Te+pe+a[wt+Ce+a[it+Oe+a[$e+Ne]]]]%32,Ie=a[Te+Re+a[wt+ze+a[it+at+a[$e+qe]]]]%32,Me=a[Te+1+a[wt+1+a[it+1+a[$e+1]]]]%32,Fe=.6-F*F-S*S-I*I-R*R;Fe<0?h=0:(Fe*=Fe,h=Fe*Fe*this._dot4(r[B],F,S,I,R));let q=.6-ut*ut-je*je-_e*_e-se*se;q<0?u=0:(q*=q,u=q*q*this._dot4(r[T],ut,je,_e,se));let X=.6-x*x-Ee*Ee-Y*Y-ye*ye;X<0?d=0:(X*=X,d=X*X*this._dot4(r[ae],x,Ee,Y,ye));let G=.6-Le*Le-Xe*Xe-et*et-Ge*Ge;G<0?f=0:(G*=G,f=G*G*this._dot4(r[Ie],Le,Xe,et,Ge));let te=.6-W*W-gt*gt-tt*tt-ct*ct;return te<0?g=0:(te*=te,g=te*te*this._dot4(r[Me],W,gt,tt,ct)),27*(h+u+d+f+g)}_dot(e,t,n){return e[0]*t+e[1]*n}_dot3(e,t,n,s){return e[0]*t+e[1]*n+e[2]*s}_dot4(e,t,n,s,r){return e[0]*t+e[1]*n+e[2]*s+e[3]*r}};var ll=class i extends fi{constructor(e,t,n=512,s=512,r,o,a){super(),this.width=n,this.height=s,this.clear=!0,this.camera=t,this.scene=e,this.output=0,this._renderGBuffer=!0,this._visibilityCache=[],this.blendIntensity=1,this.pdRings=2,this.pdRadiusExponent=2,this.pdSamples=16,this.gtaoNoiseTexture=km(),this.pdNoiseTexture=this._generateNoise(),this.gtaoRenderTarget=new Sn(this.width,this.height,{type:kn,depthBuffer:!1}),this.pdRenderTarget=this.gtaoRenderTarget.clone(),this.gtaoMaterial=new fn({defines:Object.assign({},rl.defines),uniforms:ii.clone(rl.uniforms),vertexShader:rl.vertexShader,fragmentShader:rl.fragmentShader,blending:ti,depthTest:!1,depthWrite:!1}),this.gtaoMaterial.defines.PERSPECTIVE_CAMERA=this.camera.isPerspectiveCamera?1:0,this.gtaoMaterial.uniforms.tNoise.value=this.gtaoNoiseTexture,this.gtaoMaterial.uniforms.resolution.value.set(this.width,this.height),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.normalMaterial=new Ca,this.normalMaterial.blending=ti,this.pdMaterial=new fn({defines:Object.assign({},al.defines),uniforms:ii.clone(al.uniforms),vertexShader:al.vertexShader,fragmentShader:al.fragmentShader,depthTest:!1,depthWrite:!1}),this.pdMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.pdMaterial.uniforms.tNoise.value=this.pdNoiseTexture,this.pdMaterial.uniforms.resolution.value.set(this.width,this.height),this.pdMaterial.uniforms.lumaPhi.value=10,this.pdMaterial.uniforms.depthPhi.value=2,this.pdMaterial.uniforms.normalPhi.value=3,this.pdMaterial.uniforms.radius.value=8,this.depthRenderMaterial=new fn({defines:Object.assign({},ol.defines),uniforms:ii.clone(ol.uniforms),vertexShader:ol.vertexShader,fragmentShader:ol.fragmentShader,blending:ti}),this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this.copyMaterial=new fn({uniforms:ii.clone(us.uniforms),vertexShader:us.vertexShader,fragmentShader:us.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blendSrc:ka,blendDst:Tr,blendEquation:Ii,blendSrcAlpha:Ba,blendDstAlpha:Tr,blendEquationAlpha:Ii}),this.blendMaterial=new fn({uniforms:ii.clone(bh.uniforms),vertexShader:bh.vertexShader,fragmentShader:bh.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blending:Ec,blendSrc:ka,blendDst:Tr,blendEquation:Ii,blendSrcAlpha:Ba,blendDstAlpha:Tr,blendEquationAlpha:Ii}),this._fsQuad=new ds(null),this._originalClearColor=new nt,this.setGBuffer(r?r.depthTexture:void 0,r?r.normalTexture:void 0),o!==void 0&&this.updateGtaoMaterial(o),a!==void 0&&this.updatePdMaterial(a)}setSize(e,t){this.width=e,this.height=t,this.gtaoRenderTarget.setSize(e,t),this.normalRenderTarget&&this.normalRenderTarget.setSize(e,t),this.pdRenderTarget.setSize(e,t),this.gtaoMaterial.uniforms.resolution.value.set(e,t),this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.pdMaterial.uniforms.resolution.value.set(e,t),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse)}dispose(){this.gtaoNoiseTexture.dispose(),this.pdNoiseTexture.dispose(),this.normalRenderTarget&&this.normalRenderTarget.dispose(),this.gtaoRenderTarget.dispose(),this.pdRenderTarget.dispose(),this.normalMaterial.dispose(),this.pdMaterial.dispose(),this.copyMaterial.dispose(),this.depthRenderMaterial.dispose(),this._fsQuad.dispose()}get gtaoMap(){return this.pdRenderTarget.texture}setGBuffer(e,t){if(e!==void 0)this.depthTexture=e,this.normalTexture=t,this._renderGBuffer=!1;else{if(this.normalRenderTarget===void 0){let s=new Wi;s.format=Yi,s.type=Bs,this.normalRenderTarget=new Sn(this.width,this.height,{minFilter:Ln,magFilter:Ln,type:kn,depthTexture:s})}this.depthTexture=this.normalRenderTarget.depthTexture,this.normalTexture=this.normalRenderTarget.texture,this._renderGBuffer=!0}let n=this.normalTexture?1:0;this.gtaoMaterial.defines.NORMAL_VECTOR_TYPE=n,this.gtaoMaterial.needsUpdate=!0,this.gtaoMaterial.uniforms.tNormal.value=this.normalTexture,this.gtaoMaterial.uniforms.tDepth.value=this.depthTexture,this.pdMaterial.defines.NORMAL_VECTOR_TYPE=n,this.pdMaterial.needsUpdate=!0,this.pdMaterial.uniforms.tNormal.value=this.normalTexture,this.pdMaterial.uniforms.tDepth.value=this.depthTexture,this.depthRenderMaterial.uniforms.tDepth.value=this.depthTexture}setSceneClipBox(e){e?(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX!==1,this.gtaoMaterial.defines.SCENE_CLIP_BOX=1,this.gtaoMaterial.uniforms.sceneBoxMin.value.copy(e.min),this.gtaoMaterial.uniforms.sceneBoxMax.value.copy(e.max)):(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX===0,this.gtaoMaterial.defines.SCENE_CLIP_BOX=0)}updateGtaoMaterial(e){e.radius!==void 0&&(this.gtaoMaterial.uniforms.radius.value=e.radius),e.distanceExponent!==void 0&&(this.gtaoMaterial.uniforms.distanceExponent.value=e.distanceExponent),e.thickness!==void 0&&(this.gtaoMaterial.uniforms.thickness.value=e.thickness),e.distanceFallOff!==void 0&&(this.gtaoMaterial.uniforms.distanceFallOff.value=e.distanceFallOff,this.gtaoMaterial.needsUpdate=!0),e.scale!==void 0&&(this.gtaoMaterial.uniforms.scale.value=e.scale),e.samples!==void 0&&e.samples!==this.gtaoMaterial.defines.SAMPLES&&(this.gtaoMaterial.defines.SAMPLES=e.samples,this.gtaoMaterial.needsUpdate=!0),e.screenSpaceRadius!==void 0&&(e.screenSpaceRadius?1:0)!==this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS&&(this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS=e.screenSpaceRadius?1:0,this.gtaoMaterial.needsUpdate=!0)}updatePdMaterial(e){let t=!1;e.lumaPhi!==void 0&&(this.pdMaterial.uniforms.lumaPhi.value=e.lumaPhi),e.depthPhi!==void 0&&(this.pdMaterial.uniforms.depthPhi.value=e.depthPhi),e.normalPhi!==void 0&&(this.pdMaterial.uniforms.normalPhi.value=e.normalPhi),e.radius!==void 0&&e.radius!==this.radius&&(this.pdMaterial.uniforms.radius.value=e.radius),e.radiusExponent!==void 0&&e.radiusExponent!==this.pdRadiusExponent&&(this.pdRadiusExponent=e.radiusExponent,t=!0),e.rings!==void 0&&e.rings!==this.pdRings&&(this.pdRings=e.rings,t=!0),e.samples!==void 0&&e.samples!==this.pdSamples&&(this.pdSamples=e.samples,t=!0),t&&(this.pdMaterial.defines.SAMPLES=this.pdSamples,this.pdMaterial.defines.SAMPLE_VECTORS=bd(this.pdSamples,this.pdRings,this.pdRadiusExponent),this.pdMaterial.needsUpdate=!0)}render(e,t,n){switch(this._renderGBuffer&&(this._overrideVisibility(),this._renderOverride(e,this.normalMaterial,this.normalRenderTarget,7829503,1),this._restoreVisibility()),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(this.camera.matrixWorld),this._renderPass(e,this.gtaoMaterial,this.gtaoRenderTarget,16777215,1),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this._renderPass(e,this.pdMaterial,this.pdRenderTarget,16777215,1),this.output){case i.OUTPUT.Off:break;case i.OUTPUT.Diffuse:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.AO:this.copyMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Denoise:this.copyMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Depth:this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this._renderPass(e,this.depthRenderMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Normal:this.copyMaterial.uniforms.tDiffuse.value=this.normalTexture||null,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Default:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=ti,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t),this.blendMaterial.uniforms.intensity.value=this.blendIntensity,this.blendMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this._renderPass(e,this.blendMaterial,this.renderToScreen?null:t);break;default:console.warn("THREE.GTAOPass: Unknown output type.")}}_renderPass(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this._fsQuad.material=t,this._fsQuad.render(e),e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_renderOverride(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s=t.clearColor||s,r=t.clearAlpha||r,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this.scene.overrideMaterial=t,e.render(this.scene,this.camera),this.scene.overrideMaterial=null,e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_overrideVisibility(){let e=this.scene,t=this._visibilityCache;e.traverse(function(n){(n.isPoints||n.isLine||n.isLine2)&&n.visible&&(n.visible=!1,t.push(n))})}_restoreVisibility(){let e=this._visibilityCache;for(let t=0;t<e.length;t++)e[t].visible=!0;e.length=0}_generateNoise(e=64){let t=new Eh,n=e*e*4,s=new Uint8Array(n);for(let o=0;o<e;o++)for(let a=0;a<e;a++){let l=o,c=a;s[(o*e+a)*4]=(t.noise(l,c)*.5+.5)*255,s[(o*e+a)*4+1]=(t.noise(l+e,c)*.5+.5)*255,s[(o*e+a)*4+2]=(t.noise(l,c+e)*.5+.5)*255,s[(o*e+a)*4+3]=(t.noise(l+e,c+e)*.5+.5)*255}let r=new is(s,e,e,vi,oi);return r.wrapS=Yn,r.wrapT=Yn,r.needsUpdate=!0,r}};ll.OUTPUT={Off:-1,Default:0,Diffuse:1,Depth:2,Normal:3,AO:4,Denoise:5};An();var Th=new URL("./engine/",import.meta.url),Ct={state:"off",ambient:null,mem:null,mod:null,gpu:"off",gpuError:null,error:null,adapter:null,ms:0},Ed=()=>new URLSearchParams(location.search),zm=null,Td=(i=8e3)=>zm||(zm=J1(i));async function J1(i){try{if(typeof navigator>"u"||!navigator.gpu||typeof navigator.gpu.requestAdapter!="function")return Ct.gpuError="navigator.gpu is missing",!1;if(Ed().get("gpu")==="0")return Ct.gpuError="turned off with ?gpu=0",!1;let e=await Promise.race([navigator.gpu.requestAdapter(),new Promise(t=>setTimeout(()=>t(null),i))]);return e||(Ct.gpuError="no WebGPU adapter within "+i+" ms"),!!e}catch(e){return Ct.gpuError=String(e&&e.message||e),!1}}function wd(){let i=Ed().get("gpu");if(i==="0")return!1;if(i==="1")return!0;try{return localStorage.getItem("n0ise-gpu")==="1"}catch{return!1}}var Lo=null;function Ad(i=!1){return Lo&&(!i||Ct.gpu==="ready")?Lo:Lo&&i?Lo=Lo.then(()=>Hm()):Lo=(async()=>{let e=performance.now();try{if(typeof WebAssembly!="object"||Ed().get("rust")==="0")return Ct.state="unavailable",Ct.error="disabled",Ct;Ct.state="loading";let t=await import(new URL("n0engine.js",Th).href),n=await t.default({module_or_path:new URL("n0engine_bg.wasm",Th)});Ct.mod=t,Ct.mem=n.memory,Ct.state="ready",Ct.ms=performance.now()-e}catch(t){Ct.state="unavailable",Ct.error=String(t&&t.message||t)}return i&&await Hm(),Ct})()}async function Hm(){if(Ct.gpu==="ready"||Ct.gpu==="unavailable")return Ct;Ct.gpu="loading";try{if(!await Td())throw new Error("WebGPU not available");let i=await import(new URL("gpu/n0engine_gpu.js",Th).href);if(await i.default({module_or_path:new URL("gpu/n0engine_gpu_bg.wasm",Th)}),!i.N0Frame)throw new Error("this build has no N0Frame");Ct.gpuMod=i,Ct.gpu="ready"}catch(i){Ct.gpu="unavailable",Ct.gpuError=String(i&&i.message||i)}return Ct}function wh(i,e,t,n,s,r){if(Ct.state!=="ready"||!Ct.mod||!Ct.mod.N0Ambient)return null;try{return new Ct.mod.N0Ambient(i,e,new Float32Array(t),new Float32Array(n),s,r)}catch(o){return Ct.error=String(o&&o.message||o),null}}var Pr=(i,e,t=Float32Array)=>new t(Ct.mem.buffer,i,e);function Gm(i,e){if(Ct.state!=="ready"||!Ct.mod||!Ct.mod.N0RoomAnim)return null;try{return new Ct.mod.N0RoomAnim(new Float32Array(i),new Float32Array(e))}catch(t){return Ct.error=String(t&&t.message||t),null}}An();An();An();function Wm(i,e=!1){let t=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),s=new Set(Object.keys(i[0].morphAttributes)),r={},o={},a=i[0].morphTargetsRelative,l=new jt;l.morphTargetsRelative=a;let c=0;for(let h=0;h<i.length;++h){let u=i[h],d=0,f=0;if(t!==(u.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let g in u.attributes){if(!n.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+g+'" attribute exists among all geometries, or in none of them.'),null;r[g]===void 0&&(r[g]=[]),r[g].push(u.attributes[g]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==u.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let g in u.morphAttributes){if(!s.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;if(u.morphAttributes[g].length!==i[0].morphAttributes[g].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have the same number of morph targets for the "'+g+'" morph attribute.'),null;o[g]===void 0&&(o[g]=[]),o[g].push(u.morphAttributes[g]),f++}if(f!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of morph attributes."),null;if(e){let g;if(t)g=u.index.count;else if(u.attributes.position!==void 0)g=u.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,g,h),c+=g}}if(t){let h=0,u=[];for(let d=0;d<i.length;++d){let f=i[d].index;for(let g=0;g<f.count;++g)u.push(f.getX(g)+h);h+=i[d].attributes.position.count}l.setIndex(u)}for(let h in r){let u=Vm(r[h]);if(!u)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,u)}for(let h in o){let u=o[h][0].length;if(u!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let d=0;d<u;++d){let f=[];for(let b=0;b<o[h].length;++b)f.push(o[h][b][d]);let g=Vm(f);if(!g)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(g)}}}return l}function Vm(i){let e,t,n,s=-1,r=0;for(let c=0;c<i.length;++c){let h=i[c];if(e===void 0&&(e=h.array.constructor),e!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=h.itemSize),t!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=h.gpuType),s!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*t}let o=new e(r),a=new In(o,t,n),l=0;for(let c=0;c<i.length;++c){let h=i[c];if(h.isInterleavedBufferAttribute){let u=l/t;for(let d=0,f=h.count;d<f;d++)for(let g=0;g<t;g++){let b=h.getComponent(d,g);a.setComponent(d+u,g,b)}}else o.set(h.array,l);l+=h.count*t}return s!==void 0&&(a.gpuType=s),a}function Rd(i,e){if(e===$u)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),i;if(e===To||e===ja){let t=i.getIndex();if(t===null){let r=[],o=i.getAttribute("position");if(o!==void 0){for(let a=0;a<o.count;a++)r.push(a);i.setIndex(r),t=i.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),i}let n=t.count-2,s=[];if(e===To)for(let r=1;r<=n;r++)s.push(t.getX(0)),s.push(t.getX(r)),s.push(t.getX(r+1));else for(let r=0;r<n;r++)r%2===0?(s.push(t.getX(r)),s.push(t.getX(r+1)),s.push(t.getX(r+2))):(s.push(t.getX(r+2)),s.push(t.getX(r+1)),s.push(t.getX(r)));return s.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles."),i.setIndex(s),i.clearGroups(),i}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),i}function Xm(i){let e=new Map,t=new Map,n=i.clone();return qm(i,n,function(s,r){e.set(r,s),t.set(s,r)}),n.traverse(function(s){if(!s.isSkinnedMesh)return;let r=s,o=e.get(s),a=o.skeleton.bones;r.skeleton=o.skeleton.clone(),r.bindMatrix.copy(o.bindMatrix),r.skeleton.bones=a.map(function(l){return t.get(l)}),r.bind(r.skeleton,r.bindMatrix)}),n}function qm(i,e,t){t(i,e);for(let n=0;n<i.children.length;n++)qm(i.children[n],e.children[n],t)}var Ah=class extends os{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new Ud(t)}),this.register(function(t){return new Fd(t)}),this.register(function(t){return new Od(t)}),this.register(function(t){return new qd(t)}),this.register(function(t){return new Yd(t)}),this.register(function(t){return new Kd(t)}),this.register(function(t){return new kd(t)}),this.register(function(t){return new zd(t)}),this.register(function(t){return new Hd(t)}),this.register(function(t){return new Gd(t)}),this.register(function(t){return new Nd(t)}),this.register(function(t){return new Vd(t)}),this.register(function(t){return new Bd(t)}),this.register(function(t){return new Xd(t)}),this.register(function(t){return new Wd(t)}),this.register(function(t){return new Ld(t)}),this.register(function(t){return new Rh(t,Xt.EXT_MESHOPT_COMPRESSION)}),this.register(function(t){return new Rh(t,Xt.KHR_MESHOPT_COMPRESSION)}),this.register(function(t){return new Zd(t)})}load(e,t,n,s){let r=this,o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){let c=Os.extractUrlBase(e);o=Os.resolveURL(c,this.path)}else o=Os.extractUrlBase(e);this.manager.itemStart(e);let a=function(c){s?s(c):console.error(c),r.manager.itemError(e),r.manager.itemEnd(e)},l=new xo(this.manager);l.setPriority(this.priority),l.setCache(this.cache),l.setPath(this.path),l.setResponseType("arraybuffer"),l.setRequestHeader(this.requestHeader),l.setWithCredentials(this.withCredentials),l.load(e,function(c){try{r.parse(c,o,function(h){t(h),r.manager.itemEnd(e)},a)}catch(h){a(h)}},n,a)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,s){let r,o={},a={},l=new TextDecoder;if(typeof e=="string")r=JSON.parse(e);else if(e instanceof ArrayBuffer)if(l.decode(new Uint8Array(e,0,4))===Jm){try{o[Xt.KHR_BINARY_GLTF]=new $d(e)}catch(u){s&&s(u);return}r=JSON.parse(o[Xt.KHR_BINARY_GLTF].content)}else r=JSON.parse(l.decode(e));else r=e;if(r.asset===void 0||r.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let c=new sf(r,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){let u=this.pluginCallbacks[h](c);u.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[u.name]=u,o[u.name]=!0}if(r.extensionsUsed)for(let h=0;h<r.extensionsUsed.length;++h){let u=r.extensionsUsed[h],d=r.extensionsRequired||[];switch(u){case Xt.KHR_MATERIALS_UNLIT:o[u]=new Dd;break;case Xt.KHR_DRACO_MESH_COMPRESSION:o[u]=new Jd(r,this.dracoLoader);break;case Xt.KHR_TEXTURE_TRANSFORM:o[u]=new jd;break;case Xt.KHR_MESH_QUANTIZATION:o[u]=new Qd;break;default:d.indexOf(u)>=0&&a[u]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+u+'".')}}c.setExtensions(o),c.setPlugins(a),c.parse(n,s)}parseAsync(e,t){let n=this;return new Promise(function(s,r){n.parse(e,t,s,r)})}};function j1(){let i={};return{get:function(e){return i[e]},add:function(e,t){i[e]=t},remove:function(e){delete i[e]},removeAll:function(){i={}}}}function Bn(i,e,t){let n=i.json.materials[e];return n.extensions&&n.extensions[t]?n.extensions[t]:null}var Xt={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DIFFUSE_ROUGHNESS:"KHR_materials_diffuse_roughness",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",KHR_MESHOPT_COMPRESSION:"KHR_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},Ld=class{constructor(e){this.parser=e,this.name=Xt.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,s=t.length;n<s;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n="light:"+e,s=t.cache.get(n);if(s)return s;let r=t.json,l=((r.extensions&&r.extensions[this.name]||{}).lights||[])[e],c,h=new nt(16777215);l.color!==void 0&&h.setRGB(l.color[0],l.color[1],l.color[2],ui);let u=l.range!==void 0?l.range:0;switch(l.type){case"directional":c=new nr(h),c.target.position.set(0,0,-1),c.add(c.target);break;case"point":c=new En(h),c.distance=u;break;case"spot":c=new Us(h),c.distance=u,l.spot=l.spot||{},l.spot.innerConeAngle=l.spot.innerConeAngle!==void 0?l.spot.innerConeAngle:0,l.spot.outerConeAngle=l.spot.outerConeAngle!==void 0?l.spot.outerConeAngle:Math.PI/4,c.angle=l.spot.outerConeAngle,c.penumbra=1-l.spot.innerConeAngle/l.spot.outerConeAngle,c.target.position.set(0,0,-1),c.add(c.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+l.type)}return c.position.set(0,0,0),fs(c,l),l.intensity!==void 0&&(c.intensity=l.intensity),c.name=t.createUniqueName(l.name||"light_"+e),s=Promise.resolve(c),t.cache.add(n,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],a=(r.extensions&&r.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(l){return n._getNodeRef(t.cache,a,l)})}},Dd=class{constructor(){this.name=Xt.KHR_MATERIALS_UNLIT}getMaterialType(){return Wt}extendParams(e,t,n){let s=[];e.color=new nt(1,1,1),e.opacity=1;let r=t.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){let o=r.baseColorFactor;e.color.setRGB(o[0],o[1],o[2],ui),e.opacity=o[3]}r.baseColorTexture!==void 0&&s.push(n.assignTexture(e,"map",r.baseColorTexture,an))}return Promise.all(s)}},Nd=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},Ud=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatMap",n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatRoughnessMap",n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(s.push(this.parser.assignTexture(t,"clearcoatNormalMap",n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let r=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Ae(r,r)}return Promise.all(s)}},Fd=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.diffuseRoughness=n.diffuseRoughnessFactor!==void 0?n.diffuseRoughnessFactor:0,n.diffuseRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"diffuseRoughnessMap",n.diffuseRoughnessTexture)),Promise.all(s)}},Od=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_DISPERSION}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion!==void 0?n.dispersion:0),Promise.resolve()}},Bd=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceMap",n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceThicknessMap",n.iridescenceThicknessTexture)),Promise.all(s)}},kd=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_SHEEN}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(t.sheenColor=new nt(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let r=n.sheenColorFactor;t.sheenColor.setRGB(r[0],r[1],r[2],ui)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenColorMap",n.sheenColorTexture,an)),n.sheenRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenRoughnessMap",n.sheenRoughnessTexture)),Promise.all(s)}},zd=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&s.push(this.parser.assignTexture(t,"transmissionMap",n.transmissionTexture)),Promise.all(s)}},Hd=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_VOLUME}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.thickness=n.thicknessFactor!==void 0?n.thicknessFactor:0,n.thicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"thicknessMap",n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let r=n.attenuationColor||[1,1,1];return t.attenuationColor=new nt().setRGB(r[0],r[1],r[2],ui),Promise.all(s)}},Gd=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_IOR}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);return n===null||(t.ior=n.ior!==void 0?n.ior:1.5,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},Vd=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_SPECULAR}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.specularIntensity=n.specularFactor!==void 0?n.specularFactor:1,n.specularTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularIntensityMap",n.specularTexture));let r=n.specularColorFactor||[1,1,1];return t.specularColor=new nt().setRGB(r[0],r[1],r[2],ui),n.specularColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularColorMap",n.specularColorTexture,an)),Promise.all(s)}},Wd=class{constructor(e){this.parser=e,this.name=Xt.EXT_MATERIALS_BUMP}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.bumpScale=n.bumpFactor!==void 0?n.bumpFactor:1,n.bumpTexture!==void 0&&s.push(this.parser.assignTexture(t,"bumpMap",n.bumpTexture)),Promise.all(s)}},Xd=class{constructor(e){this.parser=e,this.name=Xt.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return Bn(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){let n=Bn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&s.push(this.parser.assignTexture(t,"anisotropyMap",n.anisotropyTexture)),Promise.all(s)}},qd=class{constructor(e){this.parser=e,this.name=Xt.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,s=n.textures[e];if(!s.extensions||!s.extensions[this.name])return null;let r=s.extensions[this.name],o=t.options.ktx2Loader;if(!o){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,r.source,o)}},Yd=class{constructor(e){this.parser=e,this.name=Xt.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},Kd=class{constructor(e){this.parser=e,this.name=Xt.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},Rh=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let s=n.extensions[this.name],r=this.parser.getDependency("buffer",s.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(a){let l=s.byteOffset||0,c=s.byteLength||0,h=s.count,u=s.byteStride,d=new Uint8Array(a,l,c);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(h,u,d,s.mode,s.filter).then(function(f){return f.buffer}):o.ready.then(function(){let f=new ArrayBuffer(h*u);return o.decodeGltfBuffer(new Uint8Array(f),h,u,d,s.mode,s.filter),f})})}else return null}},Zd=class{constructor(e){this.name=Xt.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let s=t.meshes[n.mesh];for(let c of s.primitives)if(c.mode!==Di.TRIANGLES&&c.mode!==Di.TRIANGLE_STRIP&&c.mode!==Di.TRIANGLE_FAN&&c.mode!==void 0)return null;let o=n.extensions[this.name].attributes,a=[],l={};for(let c in o)a.push(this.parser.getDependency("accessor",o[c]).then(h=>(l[c]=h,l[c])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(c=>{let h=c.pop(),u=h.isGroup?h.children:[h],d=c[0].count,f=[];for(let g of u){let b=new ht,m=new O,p=new Mn,v=new O(1,1,1),_=new Ci(g.geometry,g.material,d);for(let A=0;A<d;A++)l.TRANSLATION&&m.fromBufferAttribute(l.TRANSLATION,A),l.ROTATION&&p.fromBufferAttribute(l.ROTATION,A),l.SCALE&&v.fromBufferAttribute(l.SCALE,A),_.setMatrixAt(A,b.compose(m,p,v));let M=null;for(let A in l)if(A==="_COLOR_0"){let C=l[A];_.instanceColor=new As(C.array,C.itemSize,C.normalized)}else if(A!=="TRANSLATION"&&A!=="ROTATION"&&A!=="SCALE"){if(M===null){let y=_.geometry;M=new jt,M.name=y.name;for(let w in y.attributes)M.setAttribute(w,y.attributes[w]);for(let w in y.morphAttributes)M.morphAttributes[w]=y.morphAttributes[w];y.index!==null&&M.setIndex(y.index),M.morphTargetsRelative=y.morphTargetsRelative;for(let w of y.groups)M.addGroup(w.start,w.count,w.materialIndex);y.boundingBox!==null&&(M.boundingBox=y.boundingBox.clone()),y.boundingSphere!==null&&(M.boundingSphere=y.boundingSphere.clone()),M.drawRange.start=y.drawRange.start,M.drawRange.count=y.drawRange.count,M.userData=Object.assign({},y.userData),_.geometry=M}let C=l[A];M.setAttribute(A,new As(C.array,C.itemSize,C.normalized))}cn.prototype.copy.call(_,g),this.parser.assignFinalMaterial(_),f.push(_)}return h.isGroup?(h.clear(),h.add(...f),h):f[0]}))}},Jm="glTF",cl=12,Ym={JSON:1313821514,BIN:5130562},$d=class{constructor(e){this.name=Xt.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,cl),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==Jm)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let s=this.header.length-cl,r=new DataView(e,cl),o=0;for(;o<s;){let a=r.getUint32(o,!0);o+=4;let l=r.getUint32(o,!0);if(o+=4,l===Ym.JSON){let c=new Uint8Array(e,cl+o,a);this.content=n.decode(c)}else if(l===Ym.BIN){let c=cl+o;this.body=e.slice(c,c+a)}o+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},Jd=class{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=Xt.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,s=this.dracoLoader,r=e.extensions[this.name].bufferView,o=e.extensions[this.name].attributes,a={},l={},c={};for(let h in o){let u=tf[h]||h.toLowerCase();a[u]=o[h]}for(let h in e.attributes){let u=tf[h]||h.toLowerCase();if(o[h]!==void 0){let d=n.accessors[e.attributes[h]],f=Do[d.componentType];c[u]=f.name,l[u]=d.normalized===!0}}return t.getDependency("bufferView",r).then(function(h){return new Promise(function(u,d){s.decodeDracoFile(h,function(f){for(let g in f.attributes){let b=f.attributes[g],m=l[g];m!==void 0&&(b.normalized=m)}u(f)},a,c,ui,d)})})}},jd=class{constructor(){this.name=Xt.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let n=Math.cos(e.rotation),s=Math.sin(e.rotation);e.matrix.set(e.repeat.x*n,e.repeat.y*s,e.offset.x,-e.repeat.x*s,e.repeat.y*n,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},Qd=class{constructor(){this.name=Xt.KHR_MESH_QUANTIZATION}},Ch=class extends rs{constructor(e,t,n,s){super(e,t,n,s)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s*3+s;for(let o=0;o!==s;o++)t[o]=n[r+o];return t}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=a*2,c=a*3,h=s-t,u=(n-t)/h,d=u*u,f=d*u,g=e*c,b=g-c,m=-2*f+3*d,p=f-d,v=1-m,_=p-d+u;for(let M=0;M!==a;M++){let A=o[b+M+a],C=o[b+M+l]*h,y=o[g+M+a],w=o[g+M]*h;r[M]=v*A+_*C+m*y+p*w}return r}},Q1=new Mn,ef=class extends Ch{interpolate_(e,t,n,s){let r=super.interpolate_(e,t,n,s);return Q1.fromArray(r).normalize().toArray(r),r}},Di={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},Do={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},Km={9728:Ln,9729:Gn,9984:Rc,9985:bo,9986:Rr,9987:Li},Zm={33071:Ai,33648:io,10497:Yn},Cd={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},tf={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},sr={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},eM={CUBICSPLINE:void 0,LINEAR:mr,STEP:pr},Pd={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function tM(i){return i.DefaultMaterial===void 0&&(i.DefaultMaterial=new vn({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:as})),i.DefaultMaterial}function Ir(i,e,t){for(let n in t.extensions)i[n]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[n]=t.extensions[n])}function fs(i,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(i.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function nM(i,e,t){let n=!1,s=!1,r=!1;for(let c=0,h=e.length;c<h;c++){let u=e[c];if(u.POSITION!==void 0&&(n=!0),u.NORMAL!==void 0&&(s=!0),u.COLOR_0!==void 0&&(r=!0),n&&s&&r)break}if(!n&&!s&&!r)return Promise.resolve(i);let o=[],a=[],l=[];for(let c=0,h=e.length;c<h;c++){let u=e[c];if(n){let d=u.POSITION!==void 0?t.getDependency("accessor",u.POSITION):i.attributes.position;o.push(d)}if(s){let d=u.NORMAL!==void 0?t.getDependency("accessor",u.NORMAL):i.attributes.normal;a.push(d)}if(r){let d=u.COLOR_0!==void 0?t.getDependency("accessor",u.COLOR_0):i.attributes.color;l.push(d)}}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l)]).then(function(c){let h=c[0],u=c[1],d=c[2];return n&&(i.morphAttributes.position=h),s&&(i.morphAttributes.normal=u),r&&(i.morphAttributes.color=d),i.morphTargetsRelative=!0,i})}function iM(i,e){if(i.updateMorphTargets(),e.weights!==void 0)for(let t=0,n=e.weights.length;t<n;t++)i.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){let t=e.extras.targetNames;if(i.morphTargetInfluences.length===t.length){i.morphTargetDictionary={};for(let n=0,s=t.length;n<s;n++)i.morphTargetDictionary[t[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function sM(i){let e,t=i.extensions&&i.extensions[Xt.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Id(t.attributes):e=i.indices+":"+Id(i.attributes)+":"+i.mode,i.targets!==void 0)for(let n=0,s=i.targets.length;n<s;n++)e+=":"+Id(i.targets[n]);return e}function Id(i){let e="",t=Object.keys(i).sort();for(let n=0,s=t.length;n<s;n++)e+=t[n]+":"+i[t[n]]+";";return e}function nf(i){switch(i){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function rM(i){return i.search(/\.jpe?g($|\?)/i)>0||i.search(/^data\:image\/jpeg/)===0?"image/jpeg":i.search(/\.webp($|\?)/i)>0||i.search(/^data\:image\/webp/)===0?"image/webp":i.search(/\.ktx2($|\?)/i)>0||i.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}var oM=new ht,sf=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new j1,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,s=-1,r=!1,o=-1;if(typeof navigator<"u"&&typeof navigator.userAgent<"u"){let a=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(a)===!0;let l=a.match(/Version\/(\d+)/);s=n&&l?parseInt(l[1],10):-1,r=a.indexOf("Firefox")>-1,o=r?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&s<17||r&&o<98?(this.textureLoader=new Da(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)):(this.textureLoader=new Fa(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new xo(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType("arraybuffer"),(this.options.withCredentials||this.options.crossOrigin==="use-credentials")&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,s=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(o){let a={scene:o[0][s.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:s.asset,parser:n,userData:{}};return Ir(r,a,s),fs(a,s),Promise.all(n._invokeAll(function(l){return l.afterRoot&&l.afterRoot(a)})).then(function(){for(let l of a.scenes)l.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let s=0,r=t.length;s<r;s++){let o=t[s].joints;for(let a=0,l=o.length;a<l;a++)e[o[a]].isBone=!0}for(let s=0,r=e.length;s<r;s++){let o=e[s];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(n[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let s=n.clone(),r=(o,a)=>{let l=this.associations.get(o);l!=null&&this.associations.set(a,l);for(let[c,h]of o.children.entries())r(h,a.children[c])};return r(n,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let s=e(t[n]);if(s)return s}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let s=0;s<t.length;s++){let r=e(t[s]);r&&n.push(r)}return n}getDependency(e,t){let n=e+":"+t,s=this.cache.get(n);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(r){return r.loadNode&&r.loadNode(t)});break;case"mesh":s=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(n,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(r,o){return n.getDependency(e,o)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[Xt.KHR_BINARY_GLTF].body);let s=this.options;return new Promise(function(r,o){n.load(Os.resolveURL(t.uri,s.path),r,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(n){let s=t.byteLength||0,r=t.byteOffset||0;return n.slice(r,r+s)})}loadAccessor(e){let t=this,n=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){let o=Cd[s.type],a=Do[s.componentType],l=s.normalized===!0,c=new a(s.count*o);return Promise.resolve(new In(c,o,l))}let r=[];return s.bufferView!==void 0?r.push(this.getDependency("bufferView",s.bufferView)):r.push(null),s.sparse!==void 0&&(r.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(r).then(function(o){let a=o[0],l=Cd[s.type],c=Do[s.componentType],h=c.BYTES_PER_ELEMENT,u=h*l,d=s.byteOffset||0,f=s.bufferView!==void 0?n.bufferViews[s.bufferView].byteStride:void 0,g=s.normalized===!0,b,m;if(f&&f!==u){let p=Math.floor(d/f),v="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+p+":"+s.count,_=t.cache.get(v);_||(b=new c(a,p*f,s.count*f/h),_=new xr(b,f/h),t.cache.add(v,_)),m=new Js(_,l,d%f/h,g)}else a===null?b=new c(s.count*l):b=new c(a,d,s.count*l),m=new In(b,l,g);if(s.sparse!==void 0){let p=Cd.SCALAR,v=Do[s.sparse.indices.componentType],_=s.sparse.indices.byteOffset||0,M=s.sparse.values.byteOffset||0,A=new v(o[1],_,s.sparse.count*p),C=new c(o[2],M,s.sparse.count*l);a!==null&&(m=new In(m.array.slice(),m.itemSize,m.normalized)),m.normalized=!1;for(let y=0,w=A.length;y<w;y++){let F=A[y];if(m.setX(F,C[y*l]),l>=2&&m.setY(F,C[y*l+1]),l>=3&&m.setZ(F,C[y*l+2]),l>=4&&m.setW(F,C[y*l+3]),l>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}m.normalized=g}return m})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,o=t.images[r],a=this.textureLoader;if(o.uri){let l=n.manager.getHandler(o.uri);l!==null&&(a=l)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){let s=this,r=this.json,o=r.textures[e],a=r.images[t],l=(a.uri||a.bufferView)+":"+o.sampler;if(this.textureCache[l])return this.textureCache[l];let c=this.loadImageSource(t,n).then(function(h){h.flipY=!1,h.name=o.name||a.name||"",h.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(h.name=a.uri);let d=(r.samplers||{})[o.sampler]||{};return h.magFilter=Km[d.magFilter]||Gn,h.minFilter=Km[d.minFilter]||Li,h.wrapS=Zm[d.wrapS]||Yn,h.wrapT=Zm[d.wrapT]||Yn,h.generateMipmaps=!h.isCompressedTexture&&h.minFilter!==Ln&&h.minFilter!==Gn,s.associations.set(h,{textures:e}),h}).catch(function(){return null});return this.textureCache[l]=c,c}loadImageSource(e,t){let n=this,s=this.json,r=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(d=>d.clone());let o=s.images[e],a=self.URL||self.webkitURL,l=o.uri||"",c=!1,h;if(t.isKTX2Loader===!0&&o.bufferView!==void 0)h=n.getDependency("bufferView",o.bufferView).then(function(d){return new Promise(function(f,g){t.parse(d,f,g)})});else{if(o.bufferView!==void 0)l=n.getDependency("bufferView",o.bufferView).then(function(d){c=!0;let f=new Blob([d],{type:o.mimeType});return l=a.createObjectURL(f),l});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");h=Promise.resolve(l).then(function(d){return new Promise(function(f,g){let b=f;t.isImageBitmapLoader===!0&&(b=function(m){let p=new Kn(m);p.needsUpdate=!0,f(p)}),t.load(Os.resolveURL(d,r.path),b,void 0,g)})})}let u=h.then(function(d){return c===!0&&a.revokeObjectURL(l),fs(d,o),d.userData.mimeType=o.mimeType||rM(o.uri),d}).catch(function(d){throw console.error("THREE.GLTFLoader: Couldn't load texture",l),d});return this.sourceCache[e]=u,u}assignTexture(e,t,n,s){let r=this;return this.getDependency("texture",n.index).then(function(o){if(!o)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(o=o.clone(),o.channel=n.texCoord),r.extensions[Xt.KHR_TEXTURE_TRANSFORM]){let a=n.extensions!==void 0?n.extensions[Xt.KHR_TEXTURE_TRANSFORM]:void 0;if(a){let l=r.associations.get(o);o=r.extensions[Xt.KHR_TEXTURE_TRANSFORM].extendTexture(o,a),r.associations.set(o,l)}}return s!==void 0&&(o.colorSpace=s),e[t]=o,o})}assignFinalMaterial(e){let t=e.geometry,n=e.material,s=t.attributes.tangent===void 0,r=t.attributes.color!==void 0,o=t.attributes.normal===void 0;if(e.isPoints){let a="PointsMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new Pi,ni.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,l.sizeAttenuation=!1,this.cache.add(a,l)),n=l}else if(e.isLine){let a="LineBasicMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new uo,ni.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,this.cache.add(a,l)),n=l}if(s||r||o){let a="ClonedMaterial:"+n.uuid+":";s&&(a+="derivative-tangents:"),r&&(a+="vertex-colors:"),o&&(a+="flat-shading:");let l=this.cache.get(a);l||(l=n.clone(),r&&(l.vertexColors=!0),o&&(l.flatShading=!0),s&&(l.normalScale&&(l.normalScale.y*=-1),l.clearcoatNormalScale&&(l.clearcoatNormalScale.y*=-1)),this.cache.add(a,l),this.associations.set(l,this.associations.get(n))),n=l}e.material=n}getMaterialType(){return vn}loadMaterial(e){let t=this,n=this.json,s=this.extensions,r=n.materials[e],o,a={},l=r.extensions||{},c=[];if(l[Xt.KHR_MATERIALS_UNLIT]){let u=s[Xt.KHR_MATERIALS_UNLIT];o=u.getMaterialType(),c.push(u.extendParams(a,r,t))}else{let u=r.pbrMetallicRoughness||{};if(a.color=new nt(1,1,1),a.opacity=1,Array.isArray(u.baseColorFactor)){let d=u.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],ui),a.opacity=d[3]}u.baseColorTexture!==void 0&&c.push(t.assignTexture(a,"map",u.baseColorTexture,an)),a.metalness=u.metallicFactor!==void 0?u.metallicFactor:1,a.roughness=u.roughnessFactor!==void 0?u.roughnessFactor:1,u.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(a,"metalnessMap",u.metallicRoughnessTexture)),c.push(t.assignTexture(a,"roughnessMap",u.metallicRoughnessTexture))),o=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(e,a)})))}r.doubleSided===!0&&(a.side=Tn);let h=r.alphaMode||Pd.OPAQUE;if(h===Pd.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,h===Pd.MASK&&(a.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&o!==Wt&&(c.push(t.assignTexture(a,"normalMap",r.normalTexture)),a.normalScale=new Ae(1,1),r.normalTexture.scale!==void 0)){let u=r.normalTexture.scale;a.normalScale.set(u,u)}if(r.occlusionTexture!==void 0&&o!==Wt&&(c.push(t.assignTexture(a,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&o!==Wt){let u=r.emissiveFactor;a.emissive=new nt().setRGB(u[0],u[1],u[2],ui)}return r.emissiveTexture!==void 0&&o!==Wt&&c.push(t.assignTexture(a,"emissiveMap",r.emissiveTexture,an)),Promise.all(c).then(function(){let u=new o(a);return r.name&&(u.name=r.name),fs(u,r),t.associations.set(u,{materials:e}),r.extensions&&Ir(s,u,r),u})}createUniqueName(e){let t=xn.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,n=this.extensions,s=this.primitiveCache;function r(a){return n[Xt.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,t).then(function(l){return $m(l,a,t)})}let o=[];for(let a=0,l=e.length;a<l;a++){let c=e[a],h=sM(c),u=s[h];if(u)o.push(u.promise);else{let d;c.extensions&&c.extensions[Xt.KHR_DRACO_MESH_COMPRESSION]?d=r(c):d=$m(new jt,c,t),c.mode===Di.TRIANGLE_STRIP?d=d.then(f=>Rd(f,ja)):c.mode===Di.TRIANGLE_FAN&&(d=d.then(f=>Rd(f,To))),s[h]={primitive:c,promise:d},o.push(d)}}return Promise.all(o)}loadMesh(e){let t=this,n=this.json,s=this.extensions,r=n.meshes[e],o=r.primitives,a=[];for(let l=0,c=o.length;l<c;l++){let h=o[l].material===void 0?tM(this.cache):this.getDependency("material",o[l].material);a.push(h)}return a.push(t.loadGeometries(o)),Promise.all(a).then(async function(l){let c=l.slice(0,l.length-1),h=l[l.length-1],u=[];for(let f=0,g=h.length;f<g;f++){let b=h[f],m=o[f],p,v=c[f];if(m.mode===Di.TRIANGLES||m.mode===Di.TRIANGLE_STRIP||m.mode===Di.TRIANGLE_FAN||m.mode===void 0){let _=r.isSkinnedMesh===!0,M=b.hasAttribute("skinIndex")&&b.hasAttribute("skinWeight");_&&M===!1&&console.warn("THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled."),p=_&&M?new da(b,v):new xe(b,v),p.isSkinnedMesh===!0&&p.normalizeSkinWeights()}else if(m.mode===Di.LINES)p=new pa(b,v);else if(m.mode===Di.LINE_STRIP)p=new vr(b,v);else if(m.mode===Di.LINE_LOOP)p=new ma(b,v);else if(m.mode===Di.POINTS)p=new Vi(b,v);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+m.mode);Object.keys(p.geometry.morphAttributes).length>0&&iM(p,r),p.name=t.createUniqueName(r.name||"mesh_"+e),fs(p,r),m.extensions&&Ir(s,p,m),t.assignFinalMaterial(p),u.push(p)}for(let f=0,g=u.length;f<g;f++)t.associations.set(u[f],{meshes:e,primitives:f});if(u.length===1)return r.extensions&&Ir(s,u[0],r),u[0];let d=new mt;r.extensions&&Ir(s,d,r),t.associations.set(d,{meshes:e});for(let f=0,g=u.length;f<g;f++)d.add(u[f]);return d})}loadCamera(e){let t,n=this.json.cameras[e],s=n[n.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?t=new Hn(fh.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):n.type==="orthographic"&&(t=new Fs(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),fs(t,n),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],n=[];for(let s=0,r=t.joints.length;s<r;s++)n.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",t.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(s){let r=s.pop(),o=s,a=[],l=[];for(let c=0,h=o.length;c<h;c++){let u=o[c];if(u){a.push(u);let d=new ht;r!==null&&d.fromArray(r.array,c*16),l.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[c])}return new fa(a,l)})}loadAnimation(e){let t=this.json,n=this,s=t.animations[e],r=s.name?s.name:"animation_"+e,o=[],a=[],l=[],c=[],h=[];for(let u=0,d=s.channels.length;u<d;u++){let f=s.channels[u],g=s.samplers[f.sampler],b=f.target,m=b.node,p=s.parameters!==void 0?s.parameters[g.input]:g.input,v=s.parameters!==void 0?s.parameters[g.output]:g.output;b.node!==void 0&&(o.push(this.getDependency("node",m)),a.push(this.getDependency("accessor",p)),l.push(this.getDependency("accessor",v)),c.push(g),h.push(b))}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l),Promise.all(c),Promise.all(h)]).then(function(u){let d=u[0],f=u[1],g=u[2],b=u[3],m=u[4],p=[];for(let _=0,M=d.length;_<M;_++){let A=d[_],C=f[_],y=g[_],w=b[_],F=m[_];if(A===void 0)continue;A.updateMatrix&&A.updateMatrix();let S=n._createAnimationTracks(A,C,y,w,F);if(S)for(let I=0;I<S.length;I++)p.push(S[I])}let v=new La(r,void 0,p);return fs(v,s),v})}createNodeMesh(e){let t=this.json,n=this,s=t.nodes[e];return s.mesh===void 0?null:n.getDependency("mesh",s.mesh).then(function(r){let o=n._getNodeRef(n.meshCache,s.mesh,r);return s.weights!==void 0&&o.traverse(function(a){if(a.isMesh)for(let l=0,c=s.weights.length;l<c;l++)a.morphTargetInfluences[l]=s.weights[l]}),o})}loadNode(e){let t=this.json,n=this,s=t.nodes[e],r=n._loadNodeShallow(e),o=[],a=s.children||[];for(let c=0,h=a.length;c<h;c++)o.push(n.getDependency("node",a[c]));let l=s.skin===void 0?Promise.resolve(null):n.getDependency("skin",s.skin);return Promise.all([r,Promise.all(o),l]).then(function(c){let h=c[0],u=c[1],d=c[2];d!==null&&h.traverse(function(f){f.isSkinnedMesh&&f.bind(d,oM)});for(let f=0,g=u.length;f<g;f++)h.add(u[f]);if(h.userData.pivot!==void 0&&u.length>0){let f=h.userData.pivot,g=u[0];h.pivot=new O().fromArray(f),h.position.x-=f[0],h.position.y-=f[1],h.position.z-=f[2],g.position.set(0,0,0),delete h.userData.pivot}return h})}_loadNodeShallow(e){let t=this.json,n=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let r=t.nodes[e],o=r.name?s.createUniqueName(r.name):"",a=[],l=s._invokeOne(function(c){return c.createNodeMesh&&c.createNodeMesh(e)});return l&&a.push(l),r.camera!==void 0&&a.push(s.getDependency("camera",r.camera).then(function(c){return s._getNodeRef(s.cameraCache,r.camera,c)})),s._invokeAll(function(c){return c.createNodeAttachment&&c.createNodeAttachment(e)}).forEach(function(c){a.push(c)}),this.nodeCache[e]=Promise.all(a).then(function(c){let h;if(r.isBone===!0?h=new ho:c.length>1?h=new mt:c.length===1?h=c[0]:h=new cn,h!==c[0])for(let u=0,d=c.length;u<d;u++)h.add(c[u]);if(r.name&&(h.userData.name=r.name,h.name=o),fs(h,r),r.extensions&&Ir(n,h,r),r.matrix!==void 0){let u=new ht;u.fromArray(r.matrix),h.applyMatrix4(u)}else r.translation!==void 0&&h.position.fromArray(r.translation),r.rotation!==void 0&&h.quaternion.fromArray(r.rotation),r.scale!==void 0&&h.scale.fromArray(r.scale);if(!s.associations.has(h))s.associations.set(h,{});else if(r.mesh!==void 0&&s.meshCache.refs[r.mesh]>1){let u=s.associations.get(h);s.associations.set(h,{...u})}return s.associations.get(h).nodes=e,h}),this.nodeCache[e]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],s=this,r=new mt;n.name&&(r.name=s.createUniqueName(n.name)),fs(r,n),n.extensions&&Ir(t,r,n);let o=n.nodes||[],a=[];for(let l=0,c=o.length;l<c;l++)a.push(s.getDependency("node",o[l]));return Promise.all(a).then(function(l){for(let h=0,u=l.length;h<u;h++){let d=l[h];d.parent!==null?r.add(Xm(d)):r.add(d)}let c=h=>{let u=new Map;for(let[d,f]of s.associations)(d instanceof ni||d instanceof Kn)&&u.set(d,f);return h.traverse(d=>{let f=s.associations.get(d);f!=null&&u.set(d,f)}),u};return s.associations=c(r),r})}_createAnimationTracks(e,t,n,s,r){let o=[],a=e.name?e.name:e.uuid,l=[];function c(f){f.morphTargetInfluences&&l.push(f.name?f.name:f.uuid)}sr[r.path]===sr.weights?(c(e),e.isGroup&&e.children.forEach(c)):l.push(a);let h;switch(sr[r.path]){case sr.weights:h=Ls;break;case sr.rotation:h=Ds;break;case sr.translation:case sr.scale:h=tr;break;default:switch(n.itemSize){case 1:h=Ls;break;case 2:case 3:default:h=tr;break}break}let u=s.interpolation!==void 0?eM[s.interpolation]:mr,d=this._getArrayFromAccessor(n);for(let f=0,g=l.length;f<g;f++){let b=new h(l[f]+"."+sr[r.path],t.array,d,u);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(b),o.push(b)}return o}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let n=nf(t.constructor),s=new Float32Array(t.length);for(let r=0,o=t.length;r<o;r++)s[r]=t[r]*n;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(n){let s=this instanceof Ds?ef:Ch;return new s(this.times,this.values,this.getValueSize()/3,n)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function aM(i,e,t){let n=e.attributes,s=new Zn;if(n.POSITION!==void 0){let a=t.json.accessors[n.POSITION],l=a.min,c=a.max;if(l!==void 0&&c!==void 0){if(s.set(new O(l[0],l[1],l[2]),new O(c[0],c[1],c[2])),a.normalized){let h=nf(Do[a.componentType]);s.min.multiplyScalar(h),s.max.multiplyScalar(h)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let r=e.targets;if(r!==void 0){let a=new O,l=new O;for(let c=0,h=r.length;c<h;c++){let u=r[c];if(u.POSITION!==void 0){let d=t.json.accessors[u.POSITION],f=d.min,g=d.max;if(f!==void 0&&g!==void 0){if(l.setX(Math.max(Math.abs(f[0]),Math.abs(g[0]))),l.setY(Math.max(Math.abs(f[1]),Math.abs(g[1]))),l.setZ(Math.max(Math.abs(f[2]),Math.abs(g[2]))),d.normalized){let b=nf(Do[d.componentType]);l.multiplyScalar(b)}a.max(l)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(a)}i.boundingBox=s;let o=new gi;s.getCenter(o.center),o.radius=s.min.distanceTo(s.max)/2,i.boundingSphere=o}function $m(i,e,t){let n=e.attributes,s=[];function r(o,a){return t.getDependency("accessor",o).then(function(l){i.setAttribute(a,l)})}for(let o in n){let a=tf[o]||o.toLowerCase();a in i.attributes||s.push(r(n[o],a))}if(e.indices!==void 0&&!i.index){let o=t.getDependency("accessor",e.indices).then(function(a){i.setIndex(a)});s.push(o)}return kt.workingColorSpace!==ui&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${kt.workingColorSpace}" not supported.`),fs(i,e),aM(i,e,t),Promise.all(s).then(function(){return e.targets!==void 0?nM(i,e.targets,t):i})}var tn=(i,e)=>i+Math.random()*(e-i);function pn(i,e){let t=document.createElement("canvas");return t.width=i,t.height=e,t}function hn(i,e,t=!0){let n=new di(i);return t&&(n.colorSpace=an),n.anisotropy=8,e&&(n.wrapS=n.wrapT=Yn,n.repeat.set(e[0],e[1])),n}function rr(i,e,t,n){let s=i.getImageData(0,0,e,t),r=s.data;for(let o=0;o<r.length;o+=4){let a=(Math.random()-.5)*n;r[o]+=a,r[o+1]+=a,r[o+2]+=a}i.putImageData(s,0,0)}var nn=i=>new vn(i),Dr=.775,lM=-2.1,No=6,Ni=3,Lr=4.5,Uo=-.25,Ht={x:-2.25,y:1.62,z:-2.5,w:1.3,h:1.4};function jm(i,{mobile:e}){let t=[],n={},s=($,be,Ke,Ye,St,xt,bt,pt=i)=>{let sn=new xe(new _t($,be,Ke),Ye);return sn.position.set(St,xt,bt),pt.add(sn),sn},r=($,be,Ke,Ye,St,xt,bt,pt=i,sn=24)=>{let Pn=new xe(new Bt($,be,Ke,sn),Ye);return Pn.position.set(St,xt,bt),pt.add(Pn),Pn},o=(()=>{let $=pn(64,64),be=$.getContext("2d"),Ke=be.createRadialGradient(32,32,2,32,32,32);return Ke.addColorStop(0,"rgba(0,0,0,.65)"),Ke.addColorStop(1,"rgba(0,0,0,0)"),be.fillStyle=Ke,be.fillRect(0,0,64,64),hn($)})(),a=new Wt({map:o,transparent:!0,depthWrite:!1,fog:!1}),l=($,be,Ke,Ye,St=.003)=>{let xt=new xe(new $t(Ke,Ye),a);xt.rotation.x=-Math.PI/2,xt.position.set($,St,be),xt.userData.noCast=!0,i.add(xt)},c=pn(1024,1024),h=pn(1024,1024);{let $=c.getContext("2d");$.fillStyle="#3d3f44",$.fillRect(0,0,1024,1024);for(let Ke=0;Ke<900;Ke++){let Ye=tn(0,1024),St=tn(0,1024),xt=tn(20,120),bt=$.createRadialGradient(Ye,St,0,Ye,St,xt),pt=tn(-1,1);bt.addColorStop(0,pt>0?"rgba(255,255,255,.025)":"rgba(0,0,0,.035)"),bt.addColorStop(1,"rgba(0,0,0,0)"),$.fillStyle=bt,$.fillRect(Ye-xt,St-xt,xt*2,xt*2)}rr($,1024,1024,7);let be=h.getContext("2d");be.fillStyle="#bdbdbd",be.fillRect(0,0,1024,1024),rr(be,1024,1024,70)}n.wall=nn({map:hn(c,[2,1]),roughnessMap:hn(h,[2,1],!1),roughness:.92,bumpMap:hn(h,[2,1],!1),bumpScale:.25});let u=pn(1024,1024),d=pn(1024,1024);{let $=u.getContext("2d"),be=d.getContext("2d"),Ke=1024/8;for(let Ye=0;Ye<8;Ye++){let St=-tn(0,400);for(;St<1024;){let xt=tn(300,700),bt=[tn(88,118),tn(58,78),tn(36,50)];$.fillStyle=`rgb(${bt[0]|0},${bt[1]|0},${bt[2]|0})`,$.fillRect(St,Ye*Ke,xt,Ke);for(let pt=0;pt<26;pt++){$.strokeStyle=`rgba(${tn(30,60)|0},${tn(18,35)|0},10,${tn(.08,.3)})`,$.lineWidth=tn(.6,2.2),$.beginPath();let sn=Ye*Ke+tn(0,Ke);$.moveTo(St,sn);for(let Pn=St;Pn<=St+xt;Pn+=40)sn+=tn(-1.5,1.5),$.lineTo(Pn,sn);$.stroke()}Math.random()<.35&&($.fillStyle="rgba(40,22,10,.35)",$.beginPath(),$.ellipse(St+tn(40,xt-40),Ye*Ke+tn(20,Ke-20),tn(4,9),tn(2,5),0,0,7),$.fill()),be.fillStyle=`rgb(${tn(90,150)|0},${tn(90,150)|0},${tn(90,150)|0})`,be.fillRect(St,Ye*Ke,xt,Ke),$.fillStyle="rgba(10,6,3,.85)",$.fillRect(St,Ye*Ke,2,Ke),be.fillStyle="#fff",be.fillRect(St,Ye*Ke,2,Ke),St+=xt}$.fillStyle="rgba(10,6,3,.85)",$.fillRect(0,Ye*Ke,1024,2),be.fillStyle="#fff",be.fillRect(0,Ye*Ke,1024,2)}rr($,1024,1024,10),rr(be,1024,1024,40)}let f=hn(u,[2.2,1.6]);n.carp=nn({map:f,roughnessMap:hn(d,[2.2,1.6],!1),roughness:.75,bumpMap:hn(d,[2.2,1.6],!1),bumpScale:-.6,envMapIntensity:1.2});let g=pn(512,256);{let $=g.getContext("2d");$.fillStyle="#5a3a24",$.fillRect(0,0,512,256);for(let be=0;be<70;be++){$.strokeStyle=`rgba(${tn(20,40)|0},${tn(10,20)|0},5,${tn(.15,.45)})`,$.lineWidth=tn(1,3),$.beginPath();let Ke=tn(0,256);$.moveTo(0,Ke);for(let Ye=0;Ye<=512;Ye+=32)Ke+=tn(-2,2),$.lineTo(Ye,Ke);$.stroke()}rr($,512,256,12)}let b=hn(g);n.wood=nn({map:b,bumpMap:b,bumpScale:.6,roughness:.5}),n.beige=new en({color:14274486,roughness:.5,clearcoat:.25,clearcoatRoughness:.5}),n.beigeDark=nn({color:12168853,roughness:.6}),n.black=nn({color:1447446,roughness:.45}),n.metal=nn({color:10133672,metalness:.9,roughness:.3});let m=new xe(new $t(No,Lr),n.carp);m.rotation.x=-Math.PI/2,m.position.set(0,0,Uo),i.add(m);let p=new xe(new $t(No,Lr),nn({color:14210252,roughness:.95}));p.rotation.x=Math.PI/2,p.position.set(0,Ni,Uo),i.add(p);let v=new xe(new $t(Lr,Ni),n.wall);v.rotation.y=-Math.PI/2,v.position.set(3,Ni/2,Uo),i.add(v);let _=new xe(new $t(No,Ni),n.wall);_.rotation.y=Math.PI,_.position.set(0,Ni/2,2),i.add(_),[m,p,v,_].forEach($=>{$.receiveShadow=!0,$.userData.noCast=!0});let M=nn({color:15131352,roughness:.5}),A=-2.5,C=Ht.x-Ht.w/2,y=Ht.x+Ht.w/2,w=Ht.y-Ht.h/2,F=Ht.y+Ht.h/2;[[No,w,0,w/2],[No,Ni-F,0,(Ni+F)/2],[C+3,Ht.h,(C-3)/2,Ht.y],[3-y,Ht.h,(3+y)/2,Ht.y]].forEach(([$,be,Ke,Ye])=>{let St=s($,be,.1,n.wall,Ke,Ye,A-.05);St.castShadow=St.receiveShadow=!0}),[[Ht.w+.1,.06,.12,Ht.x,w,A],[Ht.w+.1,.06,.12,Ht.x,F,A],[.06,Ht.h,.12,C,Ht.y,A],[.06,Ht.h,.12,y,Ht.y,A],[Ht.w,.035,.05,Ht.x,Ht.y-Ht.h*.18,A+.02]].forEach($=>s(...$.slice(0,3),M,...$.slice(3))),s(Ht.w+.2,.03,.2,M,Ht.x,w-.02,A+.1);let S=nn({color:13617336,roughness:.6});s(No,.1,.02,S,0,.05,-2.49).userData.noCast=!0,s(.02,.1,Lr,S,2.99,.05,Uo).userData.noCast=!0;let I=nn({color:14999764,roughness:.55,side:Tn}),R=new mt;R.position.set(Ht.x,F-.02,A+.06),i.add(R);for(let $=0;$<18;$++){let be=s(Ht.w-.05,.005,.045,I,0,-.04-$*.074,0,R);be.rotation.x=.9,be.userData.action="blinds"}s(Ht.w,.04,.06,M,Ht.x,F-.01,A+.06).userData.action="blinds";let k=new xe(new $t(Ht.w,Ht.h),new en({color:16777215,roughness:.02,metalness:0,transparent:!0,opacity:.035,envMapIntensity:.12,depthWrite:!1}));k.position.set(Ht.x,Ht.y,A+.005),k.userData={noCast:!0,action:"window"},i.add(k),t.push(k),t.push(R);let N={w:Lr,h:Ni,cw:e?1536:2048,ch:e?1024:1365},V=pn(N.cw,N.ch),J=pn(N.cw/2,N.ch/2);cM(V,J);let Z=hn(V),ve=hn(J,null,!1),j=new xe(new $t(Lr,Ni),nn({map:Z,roughness:.92,bumpMap:ve,bumpScale:1.15}));j.rotation.y=Math.PI/2,j.position.set(-3,Ni/2,Uo),j.receiveShadow=!0,j.userData.noCast=!0,i.add(j);let fe=pn(N.cw,N.ch),de=hn(fe),Se=new xe(new $t(Lr,Ni),new en({map:de,emissiveMap:de,emissive:16777215,emissiveIntensity:.11,bumpMap:ve,bumpScale:1.05,transparent:!0,roughness:.55,clearcoat:.28,clearcoatRoughness:.25,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2}));Se.rotation.y=Math.PI/2,Se.position.set(-2.995,Ni/2,Uo),Se.receiveShadow=!0,Se.userData={noCast:!0,action:"wall"},i.add(Se);let Pe=Dr,pe=lM;s(1.9,.035,.8,n.wood,0,Pe-.0175,pe),[[-.9,-.36],[.9,-.36],[-.9,.36],[.9,.36]].forEach(([$,be])=>s(.05,Pe-.035,.05,n.wood,$,(Pe-.035)/2,pe+be)),s(.45,.5,.72,n.wood,-.67,.5,pe),s(.4,.2,.01,n.wood,-.67,.38,pe+.365),s(.12,.015,.02,n.metal,-.67,.42,pe+.375);let Ce=new mt;Ce.position.set(-.67,.62,pe+.365),i.add(Ce),s(.4,.2,.01,n.wood,0,0,0,Ce),s(.12,.015,.02,n.metal,0,.04,.01,Ce);let Oe=nn({color:2759698,roughness:.9});s(.38,.008,.62,Oe,0,-.085,-.31,Ce),s(.008,.15,.62,Oe,-.186,-.015,-.31,Ce),s(.008,.15,.62,Oe,.186,-.015,-.31,Ce),s(.38,.15,.008,Oe,0,-.015,-.62,Ce),Ce.traverse($=>$.userData.action="drawer"),t.push(Ce),l(0,pe,2.4,1.3);let Ne=new mt;Ne.position.set(0,Pe,-2.18),i.add(Ne),r(.13,.15,.02,n.beige,0,.01,0,Ne,32),s(.1,.05,.1,n.beige,0,.04,0,Ne),s(.47,.41,.09,n.beige,0,.27,.175,Ne);let Re=new _t(.43,.37,.34);{let $=Re.attributes.position;for(let be=0;be<$.count;be++)$.getZ(be)<0&&($.setX(be,$.getX(be)*.62),$.setY(be,$.getY(be)*.64+.02));Re.computeVertexNormals()}let ze=new xe(Re,n.beige);ze.position.set(0,.26,-.04),Ne.add(ze);for(let $=0;$<8;$++)s(.2,.006,.004,n.beigeDark,0,.37,-.05-$*.018,Ne).rotation.x=-.2;let at=nn({color:4867645,roughness:.7});s(.39,.02,.01,at,0,.418,.222,Ne),s(.39,.02,.01,at,0,.122,.222,Ne),s(.02,.3,.01,at,-.185,.27,.222,Ne),s(.02,.3,.01,at,.185,.27,.222,Ne);let qe=.35,ut=.265,je=new $t(qe,ut,24,18);{let $=je.attributes.position;for(let be=0;be<$.count;be++){let Ke=$.getX(be)/(qe/2),Ye=$.getY(be)/(ut/2);$.setZ(be,.012*(1-Ke*Ke*.6)*(1-Ye*Ye*.6))}je.computeVertexNormals()}let _e=pn(640,480),se=hn(_e),x=new xe(je,new Wt({map:se}));x.position.set(0,.27,.214),Ne.add(x);let Ee=new xe(je,new en({color:1053720,roughness:.04,envMapIntensity:1.6,transparent:!0,opacity:.2,clearcoat:1}));Ee.position.set(0,.27,.216),Ee.userData.noCast=!0,Ne.add(Ee);let Y=pn(256,48);{let $=Y.getContext("2d");$.fillStyle="#d9cfb6",$.fillRect(0,0,256,48),$.fillStyle="#6b6455",$.font='bold 30px "Arial Black",Arial',$.fillText("n0ise",8,36),$.font="14px Arial",$.fillText('SyncView 17"',140,32)}let ye=new xe(new $t(.12,.0225),nn({map:hn(Y),roughness:.6}));ye.position.set(-.1,.095,.2205),Ne.add(ye),s(.025,.018,.01,n.beigeDark,.17,.095,.222,Ne);let Le=new Wt({color:3348992}),Xe=new xe(new bn(.0045,10,10),Le);Xe.position.set(.135,.095,.222),Ne.add(Xe);let et=pn(64,64);{let $=et.getContext("2d");$.fillStyle="#ffe96b",$.fillRect(0,0,64,64),$.fillStyle="#334",$.font="bold 14px Comic Sans MS, cursive",$.fillText("brb",14,28),$.fillText("\u263A",24,50)}let Ge=new xe(new $t(.055,.055),nn({map:hn(et),roughness:.9,side:Tn}));Ge.position.set(.215,.39,.2215),Ge.rotation.z=-.15,Ne.add(Ge),Ne.traverse($=>$.userData.action="monitor"),t.push(Ne);let W=new O;Ne.updateMatrixWorld(!0),x.getWorldPosition(W),W.z+=.012;let gt=new En(10471679,0,2.6,2);gt.position.copy(W).add(new O(0,0,.25)),i.add(gt);let tt=new mt;tt.position.set(0,Pe,-1.84),i.add(tt),s(.42,.02,.15,n.beige,0,.01,0,tt).rotation.x=.06;let ct=new Ci(new _t(.021,.01,.021),nn({color:15261900,roughness:.6}),90);{let $=new ht,be=0;for(let Ke=0;Ke<5;Ke++)for(let Ye=0;Ye<18;Ye++)$.makeTranslation(-.19+Ye*.0225,.025-Ke*.0013,-.045+Ke*.024),ct.setMatrixAt(be++,$)}tt.add(ct),tt.traverse($=>$.userData.action="keyboard"),t.push(tt),s(.26,.003,.21,nn({color:1710666,roughness:1}),.36,Pe+.0015,-1.86);let Te=new xe(new bn(.03,16,12),n.beige);Te.scale.set(1,.55,1.6),Te.position.set(.36,Pe+.012,-1.86),i.add(Te),s(.2,.46,.46,n.beige,.62,.23,-2.15),l(.62,-2.15,.6,.7),[.38,.33].forEach($=>s(.16,.035,.01,n.beigeDark,.62,$,-1.917)),s(.1,.008,.01,n.black,.62,.27,-1.917);let wt=new xe(new bn(.005,8,8),new Wt({color:3407718}));wt.position.set(.68,.12,-1.917),i.add(wt),[-.36,.36].forEach($=>{s(.1,.17,.11,n.beige,$,Pe+.085,-2.1);let be=r(.03,.03,.01,n.black,$,Pe+.1,-2.044);be.rotation.x=Math.PI/2;let Ke=r(.014,.014,.01,n.black,$,Pe+.035,-2.044,i,16);Ke.rotation.x=Math.PI/2}),i.add(new xe(new er(new Cs([new O(0,Pe+.12,-2.36),new O(.1,Pe+.02,-2.46),new O(.4,Pe-.02,-2.48),new O(.55,.4,-2.45),new O(.62,.2,-2.38)]),40,.006,6),n.black));let it=new en({color:9048096,metalness:.5,roughness:.3,clearcoat:.6}),$e=new mt;$e.position.set(-.72,Pe,-2.22),i.add($e),r(.07,.08,.02,it,0,.01,0,$e),r(.008,.008,.32,n.metal,0,.17,.03,$e,8).rotation.x=.2;let B=r(.008,.008,.26,n.metal,.06,.38,.12,$e,8);B.rotation.z=-1,B.rotation.x=.3;let T=new xe(new Rs(.08,.13,24,1,!0),new vn({color:9048096,metalness:.6,roughness:.35,side:Tn}));T.position.set(.17,.42,.18),T.rotation.set(.35,0,.7),$e.add(T),T.userData.noCast=!0;let ae=new Wt({color:16769704});ae.color.multiplyScalar(3);let Ie=new xe(new bn(.025,12,12),ae);Ie.position.set(.16,.4,.18),$e.add(Ie),Ie.userData.noCast=!0;let Me=new Us(16756838,9,4.5,.75,.55,2);Me.position.set(-.56,Pe+.39,-2.04),Me.target.position.set(-.2,Pe,-1.85),i.add(Me,Me.target),Me.castShadow=!0,Me.shadow.mapSize.set(e?512:1024,e?512:1024),Me.shadow.bias=-5e-4,Me.shadow.normalBias=.02,Me.shadow.camera.near=.05,Me.shadow.radius=4;let Fe=new En(16751189,.6,3,2);Fe.position.set(-.55,Pe+.5,-2),i.add(Fe),$e.traverse($=>$.userData.action="lamp"),t.push($e);let q=new mt;q.position.set(.76,Pe,-2.3),i.add(q);let X=nn({color:12172484,metalness:1,roughness:.2});r(.035,.06,.09,X,0,.045,0,q),r(.02,.034,.05,X,0,.3,0,q);let G=new xe(new Bt(.034,.05,.2,24,1,!0),new Wt({color:6950746,transparent:!0,opacity:.55,side:Tn}));G.position.y=.19,G.userData.noCast=!0,q.add(G);let te=new Wt({color:new nt(16734762).multiplyScalar(1.8)}),U=[0,1,2,3].map($=>{let be=new xe(new bn(.016+$*.003,14,12),te);return q.add(be),be.userData={ph:$*1.7,sp:.25+$*.07,noCast:!0},be}),oe=new En(16726650,.9,2.2,2);oe.position.set(.76,Pe+.2,-2.15),i.add(oe);let Q=new mt;Q.position.set(.56,Pe,-1.86),i.add(Q);{let $=new en({color:1381653,roughness:.25,clearcoat:.8});r(.035,.032,.09,$,0,.045,0,Q);let be=new xe(new Ps(.025,.007,8,16,Math.PI),$);be.position.set(.035,.05,0),be.rotation.z=-Math.PI/2,Q.add(be);let Ke=r(.031,.031,.002,new en({color:1707269,roughness:.05,clearcoat:1}),0,.075,0,Q);Ke.userData.noCast=!0}for(let $=0;$<9;$++)r(.06,.06,.0025,nn({color:$%3?13620960:15263999,metalness:.8,roughness:.15}),-.42,Pe+.002+$*.0028,-2.28,i,32);r(.006,.006,.1,n.black,-.42,Pe+.05,-2.28,i,8),[0,1,2].forEach($=>{let be=s(.14,.012,.125,nn({color:[1928090,11545178,14211288][$],roughness:.5}),-.28,Pe+.006+$*.012,-1.9);be.rotation.y=.2+$*.15}),s(.3,.08,.18,nn({color:1381658,roughness:.4}),-.15,.04,-2.25),s(.28,.03,.2,nn({color:1118481,roughness:.5}),-.15,.095,-2.25);let E=new mt;E.position.set(.25,0,-1.2),E.rotation.y=-.35,i.add(E);let D=nn({color:1776934,roughness:.95});r(.24,.24,.07,D,0,.48,0,E,28),r(.025,.025,.38,n.metal,0,.25,0,E,10);for(let $=0;$<5;$++){let be=s(.3,.025,.04,n.black,0,.05,0,E);be.rotation.y=$*Math.PI*2/5,be.translateX(.15)}let H=s(.42,.5,.06,D,0,.85,.22,E);H.rotation.x=-.12,s(.04,.3,.03,n.metal,0,.6,.24,E),l(.25,-1.2,.8,.8),E.traverse($=>{$.userData.action="chair"}),t.push(E),s(.24,.025,1.3,n.wood,2.87,1.3,-1.2),s(.24,.025,1.3,n.wood,2.87,1.72,-1.2);{let $=new Ci(new _t(.12,.125,.011),nn({roughness:.4}),56),be=new ht,Ke=new nt;for(let Ye=0;Ye<56;Ye++){let St=Ye<30?0:1,xt=St?Ye-30:Ye;be.makeTranslation(2.88,(St?1.733:1.313)+.0625,-1.8+xt*.0125+(St?.15:0)),$.setMatrixAt(Ye,be),Ke.setHSL(Math.random(),.6,tn(.25,.6)),$.setColorAt(Ye,Ke)}i.add($)}let ce=pn(512,512);{let $=ce.getContext("2d");$.fillStyle="#cfc6b4",$.fillRect(0,0,512,512),["#2c2a28","#8a6a4a","#2c2a28"].forEach((be,Ke)=>{$.strokeStyle=be,$.lineWidth=[10,4,10][Ke],$.beginPath(),$.arc(256,256,226-Ke*14,0,7),$.stroke()});for(let be=0;be<6;be++)$.strokeStyle=be%2?"#8a6a4a":"#2c2a28",$.lineWidth=6,$.beginPath(),$.arc(256,256,120-be*16,0,7),$.stroke();for(let be=0;be<512;be+=3)$.fillStyle=`rgba(0,0,0,${.04+Math.random()*.05})`,$.fillRect(0,be,512,1);rr($,512,512,26)}let he=hn(ce),ie=new xe(new ss(1.1,64),nn({map:he,bumpMap:he,bumpScale:1,roughness:1}));ie.rotation.x=-Math.PI/2,ie.position.set(.3,.004,-.8),ie.receiveShadow=!0,ie.userData.noCast=!0,i.add(ie);for(let $ of[-1,1]){let be=$*.765;s(.41,.022,.11,n.wood,be,1.505,-2.445),s(.41,.032,.012,n.black,be,1.521,-2.394);let Ke=$<0?"#ff632e":"#89ced0",Ye=$<0?"#241828":"#14282d",St=pn(512,512),xt=St.getContext("2d");xt.fillStyle=Ye,xt.fillRect(0,0,512,512),xt.strokeStyle=Ke,xt.lineWidth=5;for(let sn=0;sn<23;sn++)xt.beginPath(),xt.ellipse(256+75*Math.sin(sn*.24),205,185-sn*5,145-sn*4,sn*.14,0,Math.PI*2),xt.stroke();xt.fillStyle="#fff3cf",xt.font="bold 67px sans-serif",xt.fillText($<0?"OFF AXIS":"RIPTIDE",23,453),xt.font="20px monospace",xt.fillText("N0ISE RECORDS   /   33 RPM",28,486),rr(xt,512,512,25);let bt=r(.146,.146,.005,n.black,be+$*.052,1.673,-2.463);bt.rotation.x=Math.PI/2-.11;let pt=s(.305,.305,.009,nn({map:hn(St),roughness:.68}),be-$*.034,1.67,-2.445);pt.rotation.x=-.11}for(let $ of[0,.023]){let be=new Cs([[.32,1.65],[.36,1.43],[.34,1.22],[.26,.81]].map(([Ke,Ye])=>new O(Ke+$,Ye,-2.476)));i.add(new xe(new er(be,20,.005,6),n.black))}s(1.35,.036,.24,n.wood,2.29,1.41,-2.38);for(let $=0;$<18;$++){let be=.21+.085*Math.abs(Math.sin($*17));s(.038,be,.16,nn({color:[9455412,12884827,2632240,4285285,14537390][$%5]}),1.72+$*.04,1.428+be/2,-2.38)}let De=[{w:.6,h:.85,pos:[-1.32,1.9,-2.485],ry:0,rz:.03},{w:.62,h:.88,pos:[1.36,1.86,-2.485],ry:0,rz:-.025},{w:.7,h:1,pos:[2.985,1.72,.15],ry:-Math.PI/2,rz:.015},{w:.44,h:.3,pos:[2.68,1.71,-2.485],ry:0,rz:-.04}].map(($,be)=>{let Ye=Math.round(512*$.h/$.w),St=pn(512,Ye);rf(be,St.getContext("2d"),512,Ye);let xt=hn(St),bt=new xe(new $t($.w,$.h),nn({map:xt,roughness:.75}));bt.position.set(...$.pos),bt.rotation.set(0,$.ry,$.rz),bt.receiveShadow=!0,bt.userData={action:"poster",idx:be,noCast:!0},i.add(bt);let pt=nn({color:16117968,transparent:!0,opacity:.7,roughness:.8});return[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sn,Pn])=>{let z=new xe(new $t(.07,.025),pt);z.position.set(sn*$.w/2*.92,Pn*$.h/2*.95,.002),z.rotation.z=sn*Pn*.6,z.userData={action:"poster",idx:be,noCast:!0},bt.add(z)}),t.push(bt),{mesh:bt,canvas:St,tex:xt,i:be}}),ue=new mt;ue.position.set(2.15,0,.1),i.add(ue),s(1.45,.05,1.12,n.wood,0,.62,0,ue),[[-.66,-.5],[.66,-.5],[-.66,.5],[.66,.5]].forEach(([$,be])=>s(.06,.6,.06,n.wood,$,.3,be,ue)),l(2.15,.1,1.9,1.6);let Ve=s(.4,.18,.12,nn({color:2763312,roughness:.4,metalness:.4}),2.8,1.31+.09,-.9);Ve.rotation.y=-.6,i.traverse($=>{$.isMesh&&($.userData.noCast||($.castShadow=!0),$.receiveShadow=!0)}),s(1.25,.03,.29,n.wood,2.29,1.02,-2.355);let Ze=[["boombox",.2,2.8,1.3125,-.9,-.6],["potted_plant_01",.8,-1.75,0,-2.3,0],["metal_trash_can",.45,1.1,0,-2.2,0],["wicker_basket_01",.3,-1.28,0,-1.98,.3,.5],["alarm_clock_01",.09,.3,Pe,-2.3,.3],["book_encyclopedia_set_01",.22,2.85,1.7325,-.79,-1.57,.38],["vintage_radio_transceiver",.22,2.86,1.7325,-1.13,-1.57,.26],["throw_pillows_01",.2,-1,0,-.5,.5],["spray_paint_bottles",.3,-2.6,0,-1.2,.8],["wooden_stool_01",.45,-2.6,0,-.1,.2],["potted_plant_02",.34,-2.04,.915,-2.36,.2,.26],["ceramic_vase_01",.2,-2.55,.915,-2.36,.3,.13],["gamepad",.055,-.51,Pe,-1.83,.24,.17],["binder_notebook",.035,.76,Pe,-1.89,-.08,.24],["portable_cassette_player",.08,-.5,Pe,-2.066,-.25,.125],["cassette_player",.15,2.56,1.428,-2.37,-.2,.23],["filmstrip_projector_8mm",.28,2.63,1.035,-2.35,-.4,.31],["vintage_video_camera",.19,2.16,1.035,-2.35,-.4,.3],["security_camera_01",.23,-2.83,2.74,1.69,.9,.28],["american_football",.17,1.42,0,-2.18,.4,.27],["spray_paint_bottles_02",.25,-2.68,0,.5,.5,.33]],Tt=new Ah,Ft={loaded:0,total:Ze.length,failed:0},un=($,be,Ke,Ye,St)=>{let xt=new mt;if($==="potted_plant_01"){xt.add(new xe(new Bt(be*.2,be*.15,be*.3,16),nn({color:9063215})));let bt=new xe(new Mr(be*.3,1),nn({color:3103284,roughness:.9}));bt.position.y=be*.55,xt.add(bt),xt.position.set(Ke,Ye+be*.15,St)}else xt.add(new xe(new _t(be*.8,be,be*.8),nn({color:5591103,roughness:.8}))),xt.position.set(Ke,Ye+be/2,St);xt.traverse(bt=>{bt.isMesh&&(bt.castShadow=bt.receiveShadow=!0)}),i.add(xt)};return Ft.start=async $=>{let be=async([Ye,St,xt,bt,pt,sn,Pn])=>{try{let z=await Promise.race([Tt.loadAsync(`assets/room-props/${Ye}/model.gltf`).then(He=>He.scene),new Promise((He,vt)=>setTimeout(()=>vt(new Error("timeout")),25e3))]),re=new Zn().setFromObject(z),ge=Math.min(St/Math.max(.001,re.max.y-re.min.y),Pn?Pn/Math.max(.001,re.max.x-re.min.x,re.max.z-re.min.z):1e9);z.scale.setScalar(ge),re.setFromObject(z),z.position.set(-(re.min.x+re.max.x)/2,-re.min.y,-(re.min.z+re.max.z)/2);let Ue=new mt;Ue.name=Ye,Ue.position.set(xt,bt,pt),Ue.rotation.y=sn,Ue.add(z),i.add(Ue),z.traverse(He=>{He.isMesh&&(He.castShadow=He.receiveShadow=!0)}),Ye==="boombox"&&(Ve.visible=!1)}catch{Ft.failed++,["potted_plant_01","metal_trash_can","wicker_basket_01"].includes(Ye)&&un(Ye,St,xt,bt,pt)}Ft.loaded++,$&&$(Ft.loaded,Ft.total,Ye)},Ke=[...Ze];await Promise.all([0,1].map(async()=>{for(;Ke.length;)await be(Ke.shift())}))},{interactive:t,drawer:Ce,kb:tt,mug:Q,mat:n,box:s,cyl:r,ao:l,posters:De,mon:Ne,screen:x,scrC:_e,scrTex:se,screenWorld:W,glow:gt,ledMat:Le,lamp:$e,spot:Me,warm:Fe,bulbMat:ae,blobs:U,lavaL:oe,table:ue,paintCv:fe,paintTex:de,paint:Se,wallTex:Z,WALL:N,props:Ft,blinds:R,SW:qe,SH:ut}}function rf(i,e,t,n){if(e.save(),i===0){e.fillStyle="#050505",e.fillRect(0,0,t,n);for(let r=0;r<n;r+=14)for(let o=0;o<t;o+=14){let a=Math.hypot(o-t*.6,r-n*.42)/(t*.75),l=Math.max(0,6*(1-a));e.fillStyle="#e8e8e8",e.beginPath(),e.arc(o,r,l,0,7),e.fill()}e.font=`900 ${t*.3}px "Arial Black",Arial`,e.fillStyle="#ff1f4b",e.fillText("n0ise",t*.05+6,n*.62+6),e.fillStyle="#fff",e.fillText("n0ise",t*.05,n*.62),e.font=`bold ${t*.035}px monospace`,e.fillStyle="#ff1f4b",e.fillText("SIGNAL / STATIC \u2014 VOL.01",t*.06,n*.08),e.fillStyle="#fff",e.fillText("LIVE FROM THE NOISE FLOOR",t*.06,n*.92);for(let r=t*.62;r<t*.94;r+=tn(3,9))e.fillRect(r,n*.88,tn(1,4),n*.06)}else if(i===1){e.fillStyle="#c6ff00",e.fillRect(0,0,t,n),e.strokeStyle="rgba(0,0,0,.18)";for(let r=0;r<t;r+=t/12)e.beginPath(),e.moveTo(r,0),e.lineTo(r,n),e.stroke();for(let r=0;r<n;r+=t/12)e.beginPath(),e.moveTo(0,r),e.lineTo(t,r),e.stroke();e.fillStyle="#000",e.font=`900 ${t*.2}px "Arial Black",Arial`,["NOISE","IS THE","SIGNAL"].forEach((r,o)=>e.fillText(r,t*.05,n*(.28+o*.2))),e.beginPath(),e.arc(t*.78,n*.84,t*.13,0,7),e.lineWidth=5,e.stroke(),e.font=`bold ${t*.045}px monospace`,e.fillText("AWAKEN",t*.68,n*.85),e.font=`bold ${t*.03}px monospace`,e.fillText("n0ise.net",t*.06,n*.95)}else if(i===2){let r=e.createLinearGradient(0,0,0,n);r.addColorStop(0,"#08104a"),r.addColorStop(1,"#00a3c8"),e.fillStyle=r,e.fillRect(0,0,t,n);let o=e.createRadialGradient(t*.4,n*.36,t*.04,t*.5,n*.42,t*.36);o.addColorStop(0,"#fff"),o.addColorStop(.35,"#c9d6ff"),o.addColorStop(.7,"#5a3cff"),o.addColorStop(1,"#120a40"),e.fillStyle=o,e.beginPath(),e.arc(t*.5,n*.42,t*.36,0,7),e.fill(),e.fillStyle="#fff";for(let a=0;a<7;a++){let l=tn(.08,.92)*t,c=tn(.06,.75)*n,h=tn(6,16);e.beginPath(),e.moveTo(l,c-h),e.lineTo(l+h*.25,c),e.lineTo(l,c+h),e.lineTo(l-h*.25,c),e.fill(),e.beginPath(),e.moveTo(l-h,c),e.lineTo(l,c+h*.25),e.lineTo(l+h,c),e.lineTo(l,c-h*.25),e.fill()}e.font=`900 ${t*.12}px "Arial Black",Arial`,e.fillStyle="#ff7a00",e.fillText("ANTI",t*.07,n*.86),e.fillStyle="#fff",e.fillText("CALVIN",t*.07,n*.96)}else e.fillStyle="#f4f1ea",e.fillRect(0,0,t,n),e.fillStyle="#e0102a",e.beginPath(),e.arc(t*.14,n*.5,n*.16,0,7),e.fill(),e.fillStyle="#111",e.font=`900 ${n*.42}px "Arial Black",Arial`,e.fillText("n0ise",t*.27,n*.66),e.font=`bold ${n*.1}px monospace`,e.fillText("\u25CF REC  00:00:00",t*.27,n*.88);e.restore();let s=e.createRadialGradient(t/2,n/2,t*.3,t/2,n/2,t*.9);s.addColorStop(0,"rgba(0,0,0,0)"),s.addColorStop(1,"rgba(40,30,10,.35)"),e.fillStyle=s,e.fillRect(0,0,t,n),e.fillStyle="rgba(255,255,255,.08)",e.fillRect(0,n*.5,t,2),rr(e,t,n,18)}function cM(i,e){let t=i.getContext("2d"),n=i.width,s=i.height,r=e.getContext("2d"),o=e.width/n,a=11,l=()=>(a=a*16807%2147483647)/2147483647;t.fillStyle="#59534e",t.fillRect(0,0,n,s),r.fillStyle="#000",r.fillRect(0,0,e.width,e.height);let c=s/3/(.075/.0105*1)/1,h=s/(3/.075),u=h*215/65,d=h*.16;for(let p=0,v=0;v<s;p++,v+=h){let _=p%2?u/2:0;for(let M=-_;M<n;M+=u){let A=.85+l()*.3,C=[165*A,153*A,141*A];t.fillStyle=`rgb(${C[0]|0},${C[1]|0},${C[2]|0})`,t.fillRect(M+d/2,v+d/2,u-d,h-d);let y=t.createLinearGradient(0,v+d/2,0,v+h-d/2);y.addColorStop(0,"#fff9e78a"),y.addColorStop(.09,"#fff9e700"),y.addColorStop(.77,"#180e0a00"),y.addColorStop(1,"#180e0a73"),t.fillStyle=y,t.fillRect(M+d/2,v+d/2,u-d,h-d);for(let w=0;w<24;w++)t.fillStyle=l()<.5?"#21171040":"#faf2db50",t.fillRect(M+l()*u,v+(l()<.5?d/2:h-d),l()*7,l()*4);for(let w=0;w<14;w++)t.fillStyle=`rgba(${l()<.5?255:60},${l()<.5?250:55},${l()<.5?240:50},${l()*.08})`,t.fillRect(M+d/2+l()*(u-d-6),v+d/2+l()*(h-d-4),2+l()*8,1+l()*4);r.fillStyle=`rgb(${200+l()*55|0},${200+l()*55|0},${200+l()*55|0})`,r.fillRect((M+d/2)*o,(v+d/2)*o,(u-d)*o,(h-d)*o),l()<.08&&(r.fillStyle="#777",r.fillRect((M+d+l()*u*.6)*o,(v+d+l()*h*.4)*o,6*o*3,3*o*3))}}let f=t.createLinearGradient(0,s,0,s*.75);f.addColorStop(0,"rgba(40,34,28,.45)"),f.addColorStop(1,"rgba(40,34,28,0)"),t.fillStyle=f,t.fillRect(0,s*.75,n,s*.25);for(let p=0;p<10;p++){let v=l()*n,_=20+l()*60;f=t.createLinearGradient(0,0,0,s*(.15+l()*.3)),f.addColorStop(0,"rgba(70,60,45,.22)"),f.addColorStop(1,"rgba(70,60,45,0)"),t.fillStyle=f,t.fillRect(v,0,_,s*.45)}let g=["#e0102a","#c6ff00","#f4f1ea","#ffd400","#111111","#2f5fd0","#ff7a00","#f4f1ea"];for(let p=0;p<22;p++){let v=n*(.07+l()*.07),_=v*(1.25+l()*.4),M=n*(.66+l()*.3)-v/2,A=s*(.08+l()*.62),C=g[l()*g.length|0],y=g[l()*g.length|0];y===C&&(y="#111111"),t.save(),t.translate(M+v/2,A+_/2),t.rotate((l()-.5)*.08),t.fillStyle=C,t.fillRect(-v/2,-_/2,v,_),t.fillStyle=y;let w=l()*4|0;if(w===0)t.beginPath(),t.arc(0,-_*.1,v*.3,0,7),t.fill();else if(w===1)for(let F=0;F<6;F++)t.fillRect(-v/2+v*.08,-_/2+_*(.1+F*.1),v*(.3+l()*.55),_*.05);else if(w===2)t.beginPath(),t.moveTo(-v/2,_/2),t.lineTo(0,-_*.4),t.lineTo(v/2,_/2),t.fill();else for(let F=0;F<v;F+=v/8)t.fillRect(-v/2+F,-_/2,v/16,_);t.fillStyle=C==="#111111"?"#fff":"#000",t.font=`900 ${v*.16}px "Arial Black",Arial`,t.fillText(["NOISE","LIVE","STATIC","VOL."+(l()*9|0),"SIGNAL","n0ise","DEGAUSS","15.7K"][l()*8|0],-v*.44,_*.42),t.globalCompositeOperation="multiply",t.globalAlpha=.25,t.drawImage(i,M,A,v,_,-v/2,-_/2,v,_),t.globalAlpha=1,t.globalCompositeOperation="source-over",l()<.5&&(t.fillStyle="#8a8478",t.beginPath(),t.moveTo(v/2,-_/2),t.lineTo(v/2-v*l()*.3,-_/2),t.lineTo(v/2,-_/2+_*l()*.2),t.fill()),t.restore()}let b=t.getImageData(0,0,n,s),m=b.data;for(let p=0;p<m.length;p+=4){let v=(l()-.5)*32;m[p]+=v,m[p+1]+=v,m[p+2]+=v}t.putImageData(b,0,0)}var Qm="n0ise-room-secrets",of={tape:"The tape in the drawer",polaroid:"Under the keyboard",uv:"Writing in the dark",lava:"Lava lamp, three times",coffee:"Finish the coffee",ghost:"Caught N0BODY three times",zine:"Read the zine to the end",bside:"The B-side",letters:"N 0 I S E",tabletop:"Floor to tabletop",bowl:"Round the bowl"};function e0({scene:i,camera:e,dom:t,W:n,sfx:s,toast:r,onUse:o}){let a=z=>new vn(z),l=new Map,c=n.interactive,h=(z,re)=>(z.traverse(ge=>{ge.userData.action="item",ge.userData.item=z}),l.set(z,re),c.push(z),z),u={};try{u=JSON.parse(localStorage.getItem(Qm)||"{}")}catch{}let d=z=>{if(!u[z]){u[z]=1;try{localStorage.setItem(Qm,JSON.stringify(u))}catch{}s.secret&&s.secret(),r(`Secret found \xB7 ${of[z]} \xB7 ${Object.keys(u).length}/${Object.keys(of).length}`)}},f=Dr,g=(z,re)=>{let ge=pn(256,128),Ue=ge.getContext("2d");return Ue.fillStyle="#16161a",Ue.fillRect(0,0,256,128),Ue.fillStyle=z,Ue.fillRect(0,30,256,68),Ue.fillStyle="#111",Ue.font='900 34px "Arial Black",Arial',Ue.fillText(re,14,78),Ue.fillStyle="#fff",Ue.font="bold 12px monospace",Ue.fillText("n0ise \xB7 400ml \xB7 matt",14,116),hn(ge)},b=(z,re)=>{let ge=new mt,Ue=new xe(new Bt(.033,.033,.19,28,1,!0),new en({map:g(z,re),metalness:.55,roughness:.35,clearcoat:.7}));Ue.position.y=.095,ge.add(Ue);let He=new xe(new ss(.033,24),a({color:2184,metalness:1,roughness:.3}));He.rotation.x=Math.PI/2,He.position.y=.001,ge.add(He);let vt=new xe(new bn(.033,24,10,0,Math.PI*2,0,Math.PI/2),a({color:12896464,metalness:1,roughness:.2}));vt.position.y=.19,vt.scale.y=.6,ge.add(vt);let Kt=new xe(new Bt(.029,.031,.05,24),new en({color:z,roughness:.3,clearcoat:.5}));return Kt.position.y=.225,ge.add(Kt),ge.traverse(yn=>{yn.isMesh&&(yn.castShadow=yn.receiveShadow=!0)}),i.add(ge),ge};[["#e8152f","RED",-2.72,-.9,0],["#ffd400","YELLOW",-2.62,-.98,.6],["#19c3ff","CYAN",-2.78,-1.05,1.4],["#111111","BLACK",-2.55,-.82,2]].forEach(([z,re,ge,Ue,He],vt)=>{let Kt=b(z,re);Kt.position.set(ge,0,Ue),Kt.rotation.y=He,vt===3&&(Kt.rotation.z=Math.PI/2,Kt.position.y=.033),h(Kt,{name:`${re.toLowerCase()} can`,desc:"Shake it. Load it. Hit the wall.",use:{label:"Load this colour",fn:()=>{o("spray",z)}}})});let m=new mt;{let z=pn(512,128),re=z.getContext("2d");re.fillStyle="#e8e2d4",re.fillRect(0,0,512,128),re.fillStyle="#e0102a",re.font='900 80px "Arial Black",Arial',re.fillText("n0ise",80,96),re.fillStyle="#111";for(let ne=0;ne<8;ne++)re.fillRect(20+ne*60,6,30,4);let ge=pn(256,64);{let ne=ge.getContext("2d");ne.fillStyle="#141414",ne.fillRect(0,0,256,64);for(let Be=0;Be<3e3;Be++)ne.fillStyle=`rgba(255,255,255,${Math.random()*.1})`,ne.fillRect(Math.random()*256,Math.random()*64,1,1)}let Ue=new Xi,He=.4,vt=.1;Ue.moveTo(-He+vt,-vt),Ue.lineTo(He-vt,-vt),Ue.absarc(He-vt,0,vt,-Math.PI/2,Math.PI/2),Ue.lineTo(-He+vt,vt),Ue.absarc(-He+vt,0,vt,Math.PI/2,Math.PI*1.5);let Kt=new _r(Ue,{depth:.012,bevelEnabled:!0,bevelSize:.003,bevelThickness:.003,bevelSegments:2});Kt.center();let yn=Kt.attributes.uv,P=Kt.attributes.position;for(let ne=0;ne<yn.count;ne++)yn.setXY(ne,(P.getX(ne)+He)/(2*He),(P.getY(ne)+vt)/(2*vt));let K=new xe(Kt,[a({map:hn(ge),roughness:1}),a({map:hn(z),roughness:.6})]);m.add(K);let me=a({color:12106948,metalness:.9,roughness:.35}),le=a({color:15788760,roughness:.5});[-.27,.27].forEach(ne=>{let Be=new xe(new _t(.04,.16,.03),me);Be.position.set(ne,0,-.028),m.add(Be),[-.075,.075].forEach(st=>{let We=new xe(new Bt(.027,.027,.032,18),le);We.position.set(ne,st,-.05),m.add(We)})}),m.traverse(ne=>{ne.isMesh&&(ne.castShadow=ne.receiveShadow=!0)}),m.position.set(1.72,.42,-2.4),m.rotation.set(-.12,0,Math.PI/2-.05),m.rotateY(Math.PI),i.add(m)}h(m,{name:"skateboard",desc:'8.0" deck, grip worn on the tail. Ride it in the park on the table.',use:{label:"Skate the park",fn:()=>o("skate")}});let p=new mt;{let z=pn(256,160),re=z.getContext("2d");re.fillStyle="#1a1a1a",re.fillRect(0,0,256,160),re.fillStyle="#f2efe6",re.fillRect(16,14,224,72),re.fillStyle="#e0102a",re.fillRect(16,14,224,14),re.fillStyle="#111",re.font='bold 20px "Comic Sans MS",cursive',re.fillText("noise floor mix",26,64),re.font="12px monospace",re.fillText("side A \xB7 do not tape over",26,80),re.fillStyle="#333",re.fillRect(56,96,144,44),re.fillStyle="#ddd",[86,170].forEach(Ue=>{re.beginPath(),re.arc(Ue,118,14,0,7),re.fill()});let ge=new xe(new _t(.1,.012,.064),[a({color:1710618,roughness:.5}),a({color:1710618}),a({map:hn(z),roughness:.5}),a({color:1710618}),a({color:1710618}),a({color:1710618})]);p.add(ge)}p.position.set(-.05,-.075,-.3),p.rotation.y=.3,n.drawer.add(p),h(p,{name:"cassette",desc:'"noise floor mix". Someone hid this.',secret:"tape",use:{label:"Play it on the boombox",fn:()=>o("tape")}});let v=new mt;{let z=pn(256,300),re=z.getContext("2d");re.fillStyle="#f4f2ec",re.fillRect(0,0,256,300);let ge=re.createLinearGradient(0,16,0,236);ge.addColorStop(0,"#1b2440"),ge.addColorStop(.6,"#ff7a40"),ge.addColorStop(1,"#2a1a1a"),re.fillStyle=ge,re.fillRect(16,16,224,220),re.fillStyle="#0b0b10";for(let He=16;He<240;He+=18){let vt=30+Math.random()*90;re.fillRect(He,236-vt,16,vt)}re.fillStyle="#ffe0a0",re.beginPath(),re.arc(170,120,18,0,7),re.fill(),re.fillStyle="#223",re.font='22px "Comic Sans MS",cursive',re.fillText("the roof, 3am",40,276);let Ue=new xe(new $t(.075,.088),a({map:hn(z),roughness:.4,side:Tn}));Ue.rotation.x=-Math.PI/2,v.add(Ue)}v.position.set(.06,f+.0012,-1.83),v.rotation.y=.25,i.add(v),h(v,{name:"polaroid",desc:'"the roof, 3am". On the back: look out the window at night.',secret:"polaroid"}),n.mug&&h(n.mug,{name:"coffee",desc:"Cold. Black. Still drinkable?",use:{label:"Take a sip",fn:()=>{_++,s.sip&&s.sip(),_>=3?(d("coffee"),r("Mug empty. You feel awake.")):r(["Cold.","Still cold."][_-1]||"")}}});let _=0,M=(z,re,ge,Ue,He,vt,Kt,yn,P)=>{let K=new mt,me=pn(512,Math.round(512*re/z)),le=me.getContext("2d");P(le,me.width,me.height);let ne=a({map:hn(me),roughness:.8}),Be=a({color:Ue,roughness:.8}),st=new xe(new _t(z,ge,re),[Be,Be,ne,Be,Be,Be]);return st.position.y=ge/2,st.castShadow=st.receiveShadow=!0,K.add(st),K.position.set(He,vt,Kt),K.rotation.y=yn,i.add(K),K},A=M(.15,.21,.004,16052714,-.55,0,-.35,.5,(z,re,ge)=>{z.fillStyle="#f4f1ea",z.fillRect(0,0,re,ge),z.fillStyle="#111",z.font='900 120px "Arial Black",Arial',z.fillText("n0ise",20,140),z.fillStyle="#e0102a",z.fillRect(20,170,re-40,8),z.fillStyle="#111",z.font="bold 34px monospace",z.fillText("ZINE #3 \xB7 FREE",24,230),z.font="28px monospace",["how to degauss","the noise floor","skate the room","N0BODY speaks"].forEach((Ue,He)=>z.fillText("\xB7 "+Ue,24,300+He*44));for(let Ue=0;Ue<9e3;Ue++)z.fillStyle=`rgba(0,0,0,${Math.random()*.05})`,z.fillRect(Math.random()*re,Math.random()*ge,2,2)});h(A,{name:"n0ise zine #3",desc:"Photocopied, stapled, a bit damp.",use:{label:"Read it",fn:()=>o("read","zine")}});let C=M(.16,.22,.012,1710618,.38,f,-2.32,-.25,(z,re,ge)=>{z.fillStyle="#202020",z.fillRect(0,0,re,ge),z.fillStyle="#c6ff00",z.fillRect(re-60,0,24,ge),z.fillStyle="#eee",z.font='bold 40px "Comic Sans MS",cursive',z.fillText("sketches",40,120),z.font="26px monospace",z.fillText("do not read",44,170)});h(C,{name:"sketchbook",desc:"Black cover, elastic band, a lime stripe.",use:{label:"Flip through",fn:()=>o("read","sketch")}});let y=new mt;y.position.set(2.55,0,-1.95),y.rotation.y=-.3,i.add(y);{let z=a({color:9071172,roughness:.85});[[.34,.02,.34,0,.01,0],[.34,.24,.02,0,.12,-.16],[.34,.24,.02,0,.12,.16],[.02,.24,.34,-.16,.12,0],[.02,.24,.34,.16,.12,0]].forEach(([re,ge,Ue,He,vt,Kt])=>{let yn=new xe(new _t(re,ge,Ue),z);yn.position.set(He,vt,Kt),yn.castShadow=yn.receiveShadow=!0,y.add(yn)})}[["n0ise FM vol.1","#e0102a",2],["static garden","#19c3ff",3],["night bus","#ffd400",4],["B-side (do not play)","#111111",5]].forEach(([z,re,ge],Ue)=>{let He=pn(256,256),vt=He.getContext("2d");vt.fillStyle=re,vt.fillRect(0,0,256,256),vt.fillStyle=re==="#111111"?"#c6ff00":"#111",vt.font='900 34px "Arial Black",Arial',vt.fillText(z.split(" ")[0],16,60),vt.font="bold 18px monospace",vt.fillText(z,16,230),vt.beginPath(),vt.arc(190,120,40,0,7),vt.globalAlpha=.25,vt.fill(),vt.globalAlpha=1;let Kt=new mt,yn=new xe(new _t(.31,.31,.006),[a({color:re}),a({color:re}),a({color:re}),a({color:re}),a({map:hn(He),roughness:.6}),a({color:546})]);yn.castShadow=!0,Kt.add(yn),Kt.position.set(0,.17,-.11+Ue*.06),Kt.rotation.x=-.18,y.add(Kt),h(Kt,{name:z,desc:Ue===3?"Hand-written label: do not play.":'12", 33\u2153. Sleeve is a little worn.',use:{label:"Put it on",fn:()=>o("record",{name:z,v:ge})}})});let F=new mt;{let z=new xe(new Ps(.075,.009,8,24,Math.PI),a({color:1381653,roughness:.5}));F.add(z),[-1,1].forEach(re=>{let ge=new xe(new Bt(.035,.035,.03,20),a({color:546,roughness:.4}));ge.rotation.z=Math.PI/2,ge.position.set(re*.075,0,0),F.add(ge)})}F.position.set(-.3,f+.04,-2.05),F.rotation.set(-Math.PI/2+.2,0,.4),F.traverse(z=>{z.isMesh&&(z.castShadow=!0)}),i.add(F),h(F,{name:"headphones",desc:"Closed back, one cushion is peeling. Good for the radio.",use:{label:"Listen closer",fn:()=>o("radio")}});let S=a({color:14217274,roughness:.85}),I=new xe(new bn(.033,20,14),S);I.castShadow=!0,I.position.set(-.9,.033,-.9),i.add(I),I.userData.action="ball",c.push(I);let R=new O,k=!1;function N(){let z=new O(0,0,-1).applyQuaternion(e.quaternion);I.position.copy(e.position).addScaledVector(z,.3),R.copy(z).multiplyScalar(6.5),R.y+=1.2,k=!0,s.pick&&s.pick()}function V(z){if(!k)return;R.y-=9.8*z,I.position.addScaledVector(R,z);let re=I.position,ge=.033,Ue=0,He=Math.abs(re.x)<.95&&re.z>-2.5&&re.z<-1.7&&re.y<Dr+ge&&re.y>Dr-.1;re.y<ge&&(re.y=ge,R.y<0&&(Ue=Math.abs(R.y),R.y*=-.62,R.x*=.86,R.z*=.86)),He&&R.y<0&&(re.y=Dr+ge,Ue=Math.abs(R.y),R.y*=-.55),(re.x<-2.96+ge||re.x>2.96-ge)&&(re.x=Math.max(-2.96+ge,Math.min(2.96-ge,re.x)),Ue=Math.abs(R.x),R.x*=-.7),(re.z<-2.45+ge||re.z>1.96-ge)&&(re.z=Math.max(-2.45+ge,Math.min(1.96-ge,re.z)),Ue=Math.abs(R.z),R.z*=-.7),re.y>2.97&&(re.y=2.97,R.y*=-.5),I.rotation.x+=R.z*z/ge,I.rotation.z-=R.x*z/ge,Ue>.6&&s.drop&&s.drop(),re.y<=ge+.001&&R.length()<.08&&(k=!1),re.y<=ge+.001&&(R.x*=Math.pow(.4,z),R.z*=Math.pow(.4,z))}let J=new mt;i.add(J);let Z=new Wt({color:16760944}),ve=34,j=[];for(let z=0;z<ve;z++){let re=z/(ve-1),ge=-2.35+re*4.2,Ue=2.62-Math.sin(re*3%1*Math.PI)*.14,He=new xe(new bn(.012,8,6),Z);He.position.set(-2.93,Ue,ge),J.add(He)}{let z=J.children.map(ge=>ge.position.clone()),re=new xe(new er(new Cs(z),120,.0025,4),a({color:546}));J.add(re)}for(let z=0;z<4;z++){let re=new En(16756832,0,3.2,1.6);re.position.set(-2.75,2.45,-2+z*1.25),i.add(re),j.push(re)}J.traverse(z=>{z.userData.action="fairy",z.userData.noCast=!0}),c.push(J);let fe=new mt;fe.position.set(2.15+.7,.652,.1-.5),i.add(fe);{let z=a({color:1776411,metalness:.5,roughness:.4}),re=new xe(new Bt(.006,.006,.42,8),z);re.position.set(0,.21,0),fe.add(re);let ge=new xe(new Bt(.006,.006,.3,8),z);ge.rotation.z=1.1,ge.position.set(-.12,.46,.05),fe.add(ge);let Ue=new xe(new Rs(.05,.08,20,1,!0),new vn({color:1776411,metalness:.5,roughness:.4,side:Tn}));Ue.position.set(-.26,.52,.1),Ue.rotation.z=-.6,fe.add(Ue)}let de=new xe(new bn(.018,10,8),new Wt({color:3354152}));de.position.set(-.255,.5,.1),fe.add(de);let Se=new Us(16773340,0,3,.75,.6,1.4);Se.position.set(2.15+.7-.26,.652+.48,.1-.5+.1),Se.target.position.set(2.15-.1,.66,.12),i.add(Se,Se.target),Se.castShadow=!0,Se.shadow.mapSize.set(1024,1024),Se.shadow.bias=-8e-4,Se.shadow.radius=3,fe.traverse(z=>{z.userData.action="clamp",z.userData.noCast=!0}),c.push(fe);let Pe=null,pe=null,Ce=0;function Oe(z){Ce=z;let re=Pe??z>.35,ge=pe??z>.35;j.forEach((Ue,He)=>Ue.intensity=re?.55+.05*He%2:0),Z.color.set(re?16760944:3813414),re&&Z.color.multiplyScalar(3),Se.intensity=ge?1.4:0,de.material.color.set(ge?16773852:3354152),ge&&de.material.color.multiplyScalar(4)}let Ne=new mt;Ne.position.set(.1,3,-1.1),i.add(Ne);{let z=new xe(new Bt(.004,.004,.3,6),a({color:273}));z.position.y=-.15,Ne.add(z);let re=new xe(new Bt(.09,.24,.2,32,1,!0),a({color:1907999,metalness:.4,roughness:.5,side:Tn}));re.position.y=-.38,Ne.add(re),re.userData.noCast=!0}let Re=new Wt({color:3354152}),ze=new xe(new bn(.045,16,12),Re);ze.position.y=-.42,Ne.add(ze);let at=new En(16766624,0,7,1.6);at.position.set(.1,2.52,-1.1),at.castShadow=!0,at.shadow.mapSize.set(512,512),at.shadow.bias=-.002,i.add(at);let qe=new mt;qe.position.set(-.95,1.25,-2.49),i.add(qe);{let z=new xe(new _t(.075,.115,.008),a({color:15262938,roughness:.4}));qe.add(z);let re=new xe(new _t(.018,.032,.016),a({color:16052456,roughness:.35}));re.position.z=.01,re.rotation.x=.25,qe.add(re),qe.userData.toggle=re}qe.traverse(z=>z.userData.action="switch"),c.push(qe);let ut=!1,je=z=>{ut=z,at.intensity=z?5.5:0,Re.color.set(z?16773336:3354152),z&&Re.color.multiplyScalar(4),qe.userData.toggle.rotation.x=z?-.25:.25,s.switch&&s.switch(),ye()},_e=new mt;_e.position.set(-2.93,2.72,-.25),i.add(_e);{let z=new xe(new Bt(.014,.014,.6,12),new Wt({color:2234931}));z.rotation.x=Math.PI/2,_e.add(z),_e.userData.tube=z;let re=new xe(new _t(.03,.03,.64),a({color:546,metalness:.6,roughness:.4}));re.position.x=-.02,_e.add(re)}_e.traverse(z=>z.userData.action="uv"),c.push(_e);let se=new En(8011007,0,4.5,1.8);se.position.set(-2.75,2.6,-.25),i.add(se);let x=pn(1024,512);{let z=x.getContext("2d");z.font='900 150px "Arial Black",Arial',z.lineWidth=10,z.strokeStyle="#39ff88",z.fillStyle="rgba(57,255,136,.25)",z.save(),z.translate(80,220),z.rotate(-.06),z.fillText("THE NOISE",0,0),z.strokeText("THE NOISE",0,0),z.fillText("IS THE KEY",30,160),z.strokeText("IS THE KEY",30,160),z.restore(),z.font='40px "Comic Sans MS",cursive',z.fillStyle="#ff4af0",z.fillText("type n0ise anywhere in the room",160,470)}let Ee=new xe(new $t(2,1),new Wt({map:hn(x),transparent:!0,opacity:0,blending:Vn,depthWrite:!1}));Ee.rotation.y=Math.PI/2,Ee.position.set(-2.985,1.35,-.9),Ee.userData.noCast=!0,i.add(Ee);let Y=!1;function ye(){let z=!ut&&!(n.spot.intensity>0);Ee.userData.target=Y?z?1:.18:0}let Le=z=>{Y=z,se.intensity=z?3:0,_e.userData.tube.material.color.set(z?11563263:2234931),z&&_e.userData.tube.material.color.multiplyScalar(2.5),s.switch&&s.switch(),ye()},Xe=et()?140:320;function et(){return matchMedia("(pointer:coarse)").matches}let Ge=new Float32Array(Xe*3),W=[];for(let z=0;z<Xe;z++)Ge[z*3]=-2.9+Math.random()*2.4,Ge[z*3+1]=.3+Math.random()*2.4,Ge[z*3+2]=-2.4+Math.random()*2.6,W.push(Math.random()*6.28);let gt=new jt;gt.setAttribute("position",new In(Ge,3));let tt=(()=>{let z=pn(32,32),re=z.getContext("2d"),ge=re.createRadialGradient(16,16,0,16,16,16);return ge.addColorStop(0,"rgba(255,255,255,1)"),ge.addColorStop(1,"rgba(255,255,255,0)"),re.fillStyle=ge,re.fillRect(0,0,32,32),hn(z)})(),ct=new Pi({map:tt,size:.009,transparent:!0,opacity:.5,depthWrite:!1,blending:Vn,color:16773853}),Te=null,wt=new Vi(gt,ct);wt.frustumCulled=!1,i.add(wt);let it=0,$e=0,B=[16734762,2817946,3832575,16722902,16769066],T=null,ae=new O,Ie=new Mn,Me=new Mn,Fe=new Mn,q=new En(16777215,0,1.2,2);i.add(q);let X=.42;function G(z){if(T)return;let re=l.get(z);T={obj:z,info:re,parent:z.parent,lp:z.position.clone(),lq:z.quaternion.clone(),ls:z.scale.clone(),t:0,back:!1},z.updateMatrixWorld(!0),T.wp=z.getWorldPosition(new O),T.wq=z.getWorldQuaternion(new Mn),T.ws=z.getWorldScale(new O),i.attach(z);let ge=new Zn().setFromObject(z),Ue=ge.getSize(new O).length();return T.k=Math.min(3,.2/Math.max(.02,Ue)),T.c=ge.getCenter(new O).sub(T.wp),Me.identity(),X=.42,s.pick&&s.pick(),re.secret&&d(re.secret),re}function te(){!T||T.back||(T.back=!0,T.t=0,T.fp=T.obj.position.clone(),T.fq=T.obj.quaternion.clone(),T.fs=T.obj.scale.clone(),s.drop&&s.drop())}function U(z,re){if(!T)return;let ge=new Mn().setFromAxisAngle(new O(0,1,0),z*.01),Ue=new Mn().setFromAxisAngle(new O(1,0,0),re*.01);Me.premultiply(ge).premultiply(Ue)}let oe=z=>1-Math.pow(1-Math.min(1,z),3),Q=!1,E=0,D=0,H=!1,ce=null;function he(z,re){if(ce){let He=ce();E=He[0],D=He[1]}else E+=((Q?.34:0)-E)*Math.min(1,z*8),D+=((H?1:0)-D)*Math.min(1,z*7);if(n.drawer.position.z=-2.1+.365+E,n.kb.position.set(0,Dr+D*.06,-1.84+D*.12),n.kb.rotation.x=-D*.5,Te)Te.step(z),Ge.set(Pr(Te.dust_ptr(),Xe*3));else for(let He=0;He<Xe;He++)W[He]+=z*.3,Ge[He*3]+=Math.sin(W[He]*1.3)*4e-4,Ge[He*3+1]+=Math.sin(W[He])*3e-4-8e-5,Ge[He*3+2]+=Math.cos(W[He]*.9)*4e-4,Ge[He*3+1]<.2&&(Ge[He*3+1]=2.7);if(gt.attributes.position.needsUpdate=!0,V(z),Ee.material.opacity+=((Ee.userData.target||0)-Ee.material.opacity)*Math.min(1,z*3),!T)return;let ge=T;ge.t+=z/.55;let Ue=oe(ge.t);if(ge.back)ge.obj.position.lerpVectors(ge.fp,ge.wp,Ue),ge.obj.quaternion.slerpQuaternions(ge.fq,ge.wq,Ue),ge.obj.scale.lerpVectors(ge.fs,ge.ws,Ue),q.intensity=.6*(1-Ue),ge.t>=1&&(ge.parent.attach(ge.obj),ge.obj.position.copy(ge.lp),ge.obj.quaternion.copy(ge.lq),ge.obj.scale.copy(ge.ls),T=null,q.intensity=0,ie.onDrop&&ie.onDrop());else{let He=new O(0,0,-1).applyQuaternion(e.quaternion);ae.copy(e.position).addScaledVector(He,X),Fe.copy(e.quaternion).multiply(Me);let vt=ae.clone().sub(ge.c.clone().multiplyScalar(ge.k));ge.obj.position.lerpVectors(ge.wp,vt,Ue),ge.obj.quaternion.slerpQuaternions(ge.wq,Fe,Ue),ge.obj.scale.copy(ge.ws).multiplyScalar(1+(ge.k-1)*Ue),q.position.copy(e.position).add(new O(.15,.2,0).applyQuaternion(e.quaternion)),q.intensity=.6*Ue}}let ie={throwBall:N,nightLights:Oe,toggleFairy(){return Pe=!(Pe??Ce>.35),Oe(Ce),s.switch&&s.switch(),Pe},toggleClamp(){return pe=!(pe??Ce>.35),Oe(Ce),s.switch&&s.switch(),pe},tick:he,pickUp:G,putDown:te,rotateBy:U,zoom:z=>{X=Math.min(.7,Math.max(.25,X+z))},get held(){return T&&!T.back?T:null},get busy(){return!!T},itemOf:z=>z&&z.userData.item,info:z=>l.get(z),toggleDrawer(){return Q=!Q,s.drawer&&s.drawer(),Q},toggleKeyboard(){return H=!H,s.pick&&s.pick(),H},toggleCeil(){return je(!ut),ut},get ceilOn(){return ut},toggleUV(){return Le(!Y),Y},checkUV:ye,lavaClick(){return it++,s.click(),it%3===0?($e=($e+1)%B.length,n.blobs[0].material.color.set(B[$e]).multiplyScalar(1.8),n.lavaL.color.set(B[$e]),d("lava"),!0):!1},secret:d,found:()=>Object.keys(u).length,total:Object.keys(of).length,setDust(z){ct.opacity=.15+.55*z},get drawerOpen(){return Q},get kbUp(){return H},setRustAnim(z){ce=z},useRust(){return Te?!0:(Te=wh(Xe,7,[-2.9,.3,-2.4],[-.5,2.7,.2],.2,2.7),Te&&Ge.set(Pr(Te.dust_ptr(),Xe*3)),!!Te)}},we="n0ise-desk",De={};try{De=JSON.parse(localStorage.getItem(we)||"{}")}catch{}let ue=()=>{try{localStorage.setItem(we,JSON.stringify(De))}catch{r("That photo is too big to save. Try a smaller one.")}},Ve=(z,re,ge,Ue=0)=>(z.position.set(re,f,ge),z.rotation.y=Ue,z.traverse(He=>{He.isMesh&&(He.castShadow=He.receiveShadow=!0)}),i.add(z),z),Ze=Ve(new mt,.86,-2.1,-.55),Tt=pn(256,320),Ft=hn(Tt),un=z=>{let re=Tt.getContext("2d");if(re.fillStyle="#eee",re.fillRect(0,0,256,320),!z){re.fillStyle="#bbb",re.font="bold 22px monospace",re.textAlign="center",re.fillText("your photo",128,170),Ft.needsUpdate=!0;return}let ge=new Image;ge.onload=()=>{let Ue=Math.max(256/ge.width,320/ge.height);re.drawImage(ge,(256-ge.width*Ue)/2,(320-ge.height*Ue)/2,ge.width*Ue,ge.height*Ue),Ft.needsUpdate=!0},ge.src=z};un(De.photo);{let z=new en({color:2759956,roughness:.4,clearcoat:.6}),re=new xe(new _t(.13,.16,.012),z);re.position.y=.08,re.rotation.x=-.18,Ze.add(re);let ge=new xe(new $t(.108,.135),a({map:Ft,roughness:.3}));ge.position.set(0,0,.0065),re.add(ge);let Ue=new xe(new _t(.02,.14,.006),z);Ue.position.set(0,.07,-.04),Ue.rotation.x=.35,Ze.add(Ue)}let $=z=>{let re=new Image;re.onload=()=>{let ge=pn(256,320),Ue=ge.getContext("2d"),He=Math.max(256/re.width,320/re.height);Ue.drawImage(re,(256-re.width*He)/2,(320-re.height*He)/2,re.width*He,re.height*He),De.photo=ge.toDataURL("image/jpeg",.82),ue(),un(De.photo)},re.src=z};h(Ze,{name:"photo frame",desc:"Put your own picture in it. It stays on this desk.",use:{label:"Choose a photo",fn:()=>{let z=document.createElement("input");z.type="file",z.accept="image/*",z.onchange=()=>{let re=z.files[0];if(re){let ge=URL.createObjectURL(re);$(ge)}},z.click()}}});let Ke=pn(256,360),Ye=hn(Ke),St=()=>{let z=Ke.getContext("2d");z.fillStyle="#fdf6c8",z.fillRect(0,0,256,360),z.strokeStyle="rgba(80,120,200,.35)";for(let He=60;He<360;He+=28)z.beginPath(),z.moveTo(0,He),z.lineTo(256,He),z.stroke();z.fillStyle="#d33",z.fillRect(28,0,2,360),z.fillStyle="#1b1b6b",z.font='22px "Comic Sans MS","Bradley Hand",cursive';let re=(De.note||"to do: skate more").split(/\s+/),ge="",Ue=54;re.forEach(He=>{z.measureText(ge+He).width>200&&(z.fillText(ge,38,Ue),Ue+=28,ge=""),ge+=He+" "}),z.fillText(ge,38,Ue),Ye.needsUpdate=!0};St();let xt=Ve(new mt,-.8,-1.83,.25);{let z=new xe(new _t(.1,.008,.14),[a({color:15919824}),a({color:15919824}),a({map:Ye,roughness:.9}),a({color:15919824}),a({color:15919824}),a({color:15919824})]);z.position.y=.004,xt.add(z);let re=new xe(new Bt(.0035,.0035,.13,8),a({color:1720238,roughness:.3}));re.rotation.set(Math.PI/2,0,.4),re.position.set(.06,.006,0),xt.add(re)}h(xt,{name:"notepad",desc:"Write anything. It stays on this desk.",use:{label:"Write on it",fn:()=>{let z=prompt("Write a note",De.note||"");z!=null&&(De.note=z.slice(0,160),ue(),St())}}});let bt=Ve(new mt,-.6,-1.82,.3);{let z=a({color:1776413,roughness:.5}),re=a({color:12106948,metalness:1,roughness:.25}),ge=new xe(new _t(.12,.07,.045),z);ge.position.y=.035,bt.add(ge);let Ue=new xe(new _t(.12,.012,.045),re);Ue.position.y=.074,bt.add(Ue);let He=new xe(new Bt(.022,.024,.035,24),z);He.rotation.x=Math.PI/2,He.position.set(-.01,.035,.038),bt.add(He);let vt=new xe(new ss(.016,20),new en({color:1053724,roughness:0,metalness:.2,clearcoat:1}));vt.position.set(-.01,.035,.0561),bt.add(vt);let Kt=new xe(new Bt(.006,.006,.006,10),re);Kt.position.set(.04,.083,0),bt.add(Kt)}h(bt,{name:"film camera",desc:"24 shots left. The photo lands in the frame on the desk.",use:{label:"Take a photo",fn:()=>o("snap")}});let pt=Ve(new mt,.78,-1.8,.4);{let z=[16777215,16765952,13638684,16742912,1726166,1286986],re=.019,ge=new $t(.016,.016),Ue=new xe(new _t(.057,.057,.057),a({color:789516,roughness:.5}));Ue.position.y=.0285,pt.add(Ue);let He=new O(0,0,1);[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].forEach((vt,Kt)=>{let yn=new O(...vt),P=new O(vt[1]||vt[2]?1:0,0,vt[0]?1:0),K=new O().crossVectors(yn,P);for(let me=-1;me<=1;me++)for(let le=-1;le<=1;le++){let ne=new xe(ge,a({color:z[(Kt+me*3+le*5+9)%6],roughness:.35}));ne.quaternion.setFromUnitVectors(He,yn),ne.position.copy(yn).multiplyScalar(.0286).addScaledVector(P,me*re).addScaledVector(K,le*re),ne.position.y+=.0285,pt.add(ne)}})}h(pt,{name:"cube puzzle",desc:"Scrambled. Nobody has ever solved it.",use:{label:"Twist it",fn:()=>{s.click&&s.click(),pt.children.slice(1).forEach(z=>z.material.color.setHex([16777215,16765952,13638684,16742912,1726166,1286986][Math.random()*6|0]))}}});let sn=Ve(new mt,-.88,-2.06);{let z=new en({color:2829104,metalness:.6,roughness:.35}),re=new xe(new Bt(.035,.032,.1,20,1,!0),z);re.position.y=.05,sn.add(re),[[14694970,.01,.005,.2],[1710618,-.012,.008,-.15],[15777824,.004,-.012,.1],[2777816,-.006,-.002,-.25]].forEach(([ge,Ue,He,vt])=>{let Kt=new xe(new Bt(.004,.004,.15,6),a({color:ge,roughness:.4}));Kt.position.set(Ue,.08,He),Kt.rotation.set(vt*.6,0,vt),sn.add(Kt)})}h(sn,{name:"pencil cup",desc:"Four pens. One works."});let Pn=Ve(new mt,-.88,-2.38);{let z=new xe(new Bt(.04,.032,.06,18),a({color:12938053,roughness:.9}));z.position.y=.03,Pn.add(z);let re=a({color:6262618,roughness:.7});for(let ge=0;ge<14;ge++){let Ue=new xe(new bn(.014,8,6),re),He=ge*2.4,vt=.008+ge*.0018;Ue.scale.set(.6,1.6,.6),Ue.position.set(Math.cos(He)*vt,.07+(14-ge)*.0012,Math.sin(He)*vt),Ue.rotation.set(Math.sin(He)*.9,0,-Math.cos(He)*.9),Pn.add(Ue)}}return h(Pn,{name:"succulent",desc:"Watered once a month. Thriving out of spite."}),ie.setPhoto=$,ie}var af=[{id:"nfm",name:"n0ise FM",sub:"lo-fi, made live in your browser",gen:"lofi"},{id:"gs",name:"Groove Salad",sub:"SomaFM \xB7 downtempo",url:"https://ice1.somafm.com/groovesalad-128-mp3"},{id:"lush",name:"Lush",sub:"SomaFM \xB7 vocals, chill",url:"https://ice1.somafm.com/lush-128-mp3"},{id:"fluid",name:"Fluid",sub:"SomaFM \xB7 instrumental hip-hop",url:"https://ice1.somafm.com/fluid-128-mp3"},{id:"vw",name:"Vaporwaves",sub:"SomaFM",url:"https://ice1.somafm.com/vaporwaves-128-mp3"},{id:"dz",name:"Drone Zone",sub:"SomaFM \xB7 ambient",url:"https://ice1.somafm.com/dronezone-128-mp3"},{id:"dc",name:"DEF CON Radio",sub:"SomaFM \xB7 music for hacking",url:"https://ice1.somafm.com/defcon-128-mp3"},{id:"nts",name:"NTS 1",sub:"live radio, London",url:"https://stream-relay-geo.ntslive.net/stream"},{id:"ws",name:"World Service",sub:"BBC \xB7 news and talk",url:"https://stream.live.vc.bbcmedia.co.uk/bbc_world_service"}];function t0(){let i=null,e=null,t=null,n=!1,s=!1,r={},o=null,a=null,l=null,c=.7,h=()=>{},u=R=>{let k=i.sampleRate*3,N=i.createBuffer(2,k,i.sampleRate);for(let V=0;V<2;V++){let J=N.getChannelData(V),Z=0,ve=0,j=0,fe=0;for(let de=0;de<k;de++){let Se=Math.random()*2-1;R==="brown"?(Z=(Z+.02*Se)/1.02,J[de]=Z*3.5):R==="pink"?(ve=.99765*ve+Se*.099,j=.963*j+Se*.2965,fe=.57*fe+Se*1.0526,J[de]=(ve+j+fe+Se*.1848)*.18):J[de]=Se}}return N},d=(R,k,N="lowpass",V=.7,J=0)=>{let Z=i.createBufferSource();Z.buffer=R,Z.loop=!0,Z.loopStart=Math.random();let ve=i.createBiquadFilter();ve.type=N,ve.frequency.value=k,ve.Q.value=V;let j=i.createGain();return j.gain.value=J,Z.connect(ve).connect(j).connect(t),Z.start(),{g:j,f:ve}};function f(R,k){if(s)return;s=!0,i=R,e=k,t=i.createGain(),t.gain.value=1,t.connect(e);let N=u("brown"),V=u("pink");r.pink=V,r.brown=N,r.room=d(N,180,"lowpass",.7,.05),r.city=d(V,500,"bandpass",.5,0),r.cityLow=d(N,120,"lowpass",.7,0),r.rain=null;let J=i.createOscillator();J.frequency.value=15734,r.whine=i.createGain(),r.whine.gain.value=0,J.connect(r.whine).connect(t),J.start(),setTimeout(A,2e3)}let g=(R,k,N,V,J)=>{R.gain.setValueAtTime(0,k),R.gain.linearRampToValueAtTime(V,k+N),R.gain.exponentialRampToValueAtTime(1e-4,k+N+J)};function b(){let R=i.currentTime,k=i.createBufferSource();k.buffer=r.pink;let N=i.createBiquadFilter();N.type="bandpass",N.Q.value=.9;let V=i.createGain(),J=i.createStereoPanner(),Z=3+Math.random()*3,ve=Math.random()<.5?-1:1;N.frequency.setValueAtTime(260,R),N.frequency.linearRampToValueAtTime(520,R+Z*.5),N.frequency.linearRampToValueAtTime(220,R+Z),J.pan.setValueAtTime(-.8*ve,R),J.pan.linearRampToValueAtTime(.8*ve,R+Z),V.gain.setValueAtTime(0,R),V.gain.linearRampToValueAtTime(.16*_.out,R+Z*.5),V.gain.linearRampToValueAtTime(0,R+Z),k.connect(N).connect(V).connect(J).connect(t),k.start(R),k.stop(R+Z+.1)}function m(){let R=i.currentTime,k=2+(Math.random()*5|0),N=2400+Math.random()*1800,V=i.createStereoPanner();V.pan.value=Math.random()*1.6-.8,V.connect(t);for(let J=0;J<k;J++){let Z=i.createOscillator(),ve=i.createGain(),j=R+J*(.11+Math.random()*.08);Z.frequency.setValueAtTime(N,j),Z.frequency.exponentialRampToValueAtTime(N*(1.3+Math.random()*.6),j+.06),Z.frequency.exponentialRampToValueAtTime(N*.9,j+.1),g(ve,j,.01,.025*_.out,.1),Z.connect(ve).connect(V),Z.start(j),Z.stop(j+.15)}}function p(){let R=i.currentTime,k=i.createOscillator(),N=i.createOscillator(),V=i.createGain(),J=i.createGain(),Z=i.createStereoPanner();Z.pan.value=Math.random()*1.4-.7,k.frequency.value=4300+Math.random()*500,N.frequency.value=28+Math.random()*10,V.gain.value=.5,N.connect(V.gain);let ve=.25+Math.random()*.35;J.gain.setValueAtTime(0,R),J.gain.linearRampToValueAtTime(.012*_.out,R+.03),J.gain.setValueAtTime(.012*_.out,R+ve),J.gain.linearRampToValueAtTime(0,R+ve+.05),k.connect(V).connect(J).connect(Z).connect(t),k.start(R),N.start(R),k.stop(R+ve+.1),N.stop(R+ve+.1)}function v(){let R=i.currentTime,k=i.createBufferSource();k.buffer=r.pink;let N=i.createBiquadFilter();N.type="highpass",N.frequency.value=3e3;let V=i.createGain();g(V,R,.001,.03,.02),k.connect(N).connect(V).connect(t),k.start(R),k.stop(R+.05)}let _={day:0,out:.3,blinds:1,power:!1},M=0;function A(){i&&(setTimeout(A,250),!n&&(Math.random()<.018*(.4+_.day)&&b(),_.day>.4&&Math.random()<.03*_.day&&m(),_.day<.4&&Math.random()<.12*(1-_.day)&&p(),M++,M%4===0&&v()))}function C(R){if(Object.assign(_,R),!i)return;let k=i.currentTime;_.out=(.35+.65*_.blinds)*(.45+.55*_.day),r.city.g.gain.setTargetAtTime(.05*_.out,k,.5),r.cityLow.g.gain.setTargetAtTime(.06*_.out,k,.5),r.whine.gain.setTargetAtTime(_.power?.0035:0,k,.2)}function y(){o&&(o.pause(),o.removeAttribute("src"),o.load(),o=null),a&&(a.stop(),a=null),l=null,h(null)}function w(R){if(y(),l=R,R.gen){a=hM(i,t,c,R.gen==="tape"?1:R.v||0),h(R);return}o=new Audio,o.preload="none",o.src=R.url,o.volume=n?0:c,o.play().then(()=>h(R,"playing")).catch(()=>h(R,"error")),o.onerror=()=>h(R,"error"),o.onwaiting=()=>h(R,"buffering"),o.onplaying=()=>h(R,"playing"),h(R,"buffering")}function F(){}function S(R){c=R,o&&(o.volume=n?0:R),a&&a.vol(R)}function I(R){n=R,o&&(o.volume=R?0:c),e&&e.gain.setTargetAtTime(R?0:.6,i.currentTime,.05)}return{init:f,update:C,play:w,stop:y,setVol:S,setMuted:I,get current(){return l},set onState(R){h=R},get level(){return a?a.level():o&&!o.paused?.5+.5*Math.random():0}}}function hM(i,e,t,n){let s=i.createGain();s.gain.value=t*.9;let r=i.createBiquadFilter();r.type="lowpass",r.frequency.value=n===1||n===5?2400:3800,s.connect(r).connect(e);let o=i.createDynamicsCompressor();o.connect(s);let a=[{bpm:74,p:[[62,65,69,72],[67,71,74,77],[60,64,67,71],[57,60,64,67]]},{bpm:84,p:[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]]},{bpm:78,p:[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]]},{bpm:68,p:[[64,67,71,74],[60,64,67,71],[57,60,64,67],[59,62,66,69]]},{bpm:90,p:[[55,58,62,65],[53,57,60,63],[51,55,58,62],[50,53,57,60]]},{bpm:62,p:[[49,52,56,59],[54,57,61,64],[47,51,54,57],[52,56,59,63]]}][n|0]||{bpm:74,p:[]},l=a.bpm,c=60/l,h=c/4,u=i.currentTime+.1,d=0,f=!1,g=0,b=a.p,m=S=>440*Math.pow(2,(S-69)/12),p=i.createBuffer(1,i.sampleRate,i.sampleRate);{let S=p.getChannelData(0);for(let I=0;I<S.length;I++)S[I]=Math.random()*2-1}let v=i.createBufferSource();{let S=i.createBuffer(1,i.sampleRate*2,i.sampleRate),I=S.getChannelData(0);for(let k=0;k<I.length;k++)I[k]=Math.random()<9e-4?(Math.random()-.5)*.8:(Math.random()-.5)*.01;v.buffer=S,v.loop=!0;let R=i.createGain();R.gain.value=.35,v.connect(R).connect(s),v.start()}let _=S=>{let I=i.createOscillator(),R=i.createGain();I.frequency.setValueAtTime(120,S),I.frequency.exponentialRampToValueAtTime(42,S+.12),R.gain.setValueAtTime(.9,S),R.gain.exponentialRampToValueAtTime(.001,S+.3),I.connect(R).connect(o),I.start(S),I.stop(S+.32),g=1},M=S=>{let I=i.createBufferSource();I.buffer=p;let R=i.createBiquadFilter();R.type="bandpass",R.frequency.value=1800,R.Q.value=.6;let k=i.createGain();k.gain.setValueAtTime(.45,S),k.gain.exponentialRampToValueAtTime(.001,S+.18),I.connect(R).connect(k).connect(o),I.start(S),I.stop(S+.2)},A=(S,I)=>{let R=i.createBufferSource();R.buffer=p;let k=i.createBiquadFilter();k.type="highpass",k.frequency.value=7e3;let N=i.createGain();N.gain.setValueAtTime(I,S),N.gain.exponentialRampToValueAtTime(.001,S+.05),R.connect(k).connect(N).connect(o),R.start(S),R.stop(S+.06)},C=(S,I,R)=>I.forEach((k,N)=>{let V=i.createOscillator(),J=i.createOscillator(),Z=i.createGain();V.type="sine",J.type="triangle",V.frequency.value=m(k),J.frequency.value=m(k)*2.001;let ve=S+N*.012;Z.gain.setValueAtTime(0,ve),Z.gain.linearRampToValueAtTime(.07,ve+.015),Z.gain.exponentialRampToValueAtTime(.02,ve+.5),Z.gain.exponentialRampToValueAtTime(.001,ve+R);let j=i.createGain();j.gain.value=.25,V.connect(Z),J.connect(j).connect(Z),Z.connect(o),V.start(ve),J.start(ve),V.stop(ve+R+.05),J.stop(ve+R+.05)}),y=(S,I,R)=>{let k=i.createOscillator(),N=i.createGain();k.type="sine",k.frequency.value=m(I-24),N.gain.setValueAtTime(.35,S),N.gain.exponentialRampToValueAtTime(.001,S+R),k.connect(N).connect(o),k.start(S),k.stop(S+R+.05)},w=S=>S%2?h*.18:0;function F(){if(!f){for(;u<i.currentTime+.25;){let S=d%16,I=Math.floor(d/16)%4,R=u+w(S);(S===0||S===10||S===7&&Math.random()<.4)&&_(R),(S===4||S===12)&&M(R+.01),S%2===0?A(R,S%4?.08:.14):Math.random()<.3&&A(R,.04),S===0&&C(R,b[I],c*3.6),S===8&&Math.random()<.6&&C(R,b[I].slice(1).map(k=>k+12),c*1.5),S===0&&y(R,b[I][0],c*1.8),S===10&&y(R,b[I][0]+(Math.random()<.5?7:0),c*1.2),u+=h,d++}g*=.9,setTimeout(F,50)}}return F(),{stop(){f=!0,s.gain.setTargetAtTime(0,i.currentTime,.1),setTimeout(()=>{try{v.stop()}catch{}s.disconnect()},600)},vol(S){s.gain.setTargetAtTime(S*.9,i.currentTime,.05)},level(){return g}}}An();An();var n0=new O,uM=new Mn,i0=new O,Ph=class extends cn{constructor(e=document.createElement("div")){super(),this.isCSS3DObject=!0,this.element=e,this.element.style.position="absolute",this.element.style.pointerEvents="auto",this.element.style.userSelect="none",this.element.setAttribute("draggable",!1),this.addEventListener("removed",function(){this.traverse(function(t){t.element&&t.element instanceof t.element.ownerDocument.defaultView.Element&&t.element.parentNode!==null&&t.element.remove()})})}copy(e,t){return super.copy(e,t),this.element=e.element.cloneNode(!0),this}};var ps=new ht,dM=new ht,Ih=class{constructor(e={}){let t=this,n,s,r,o,a={camera:{style:""},objects:new WeakMap},l=e.element!==void 0?e.element:document.createElement("div");l.style.overflow="hidden",this.domElement=l;let c=document.createElement("div");c.style.transformOrigin="0 0",c.style.pointerEvents="none",l.appendChild(c);let h=document.createElement("div");h.style.transformStyle="preserve-3d",c.appendChild(h),this.getSize=function(){return{width:n,height:s}},this.render=function(m,p){let v=p.projectionMatrix.elements[5]*o;p.view&&p.view.enabled?(c.style.transform=`translate( ${-p.view.offsetX*(n/p.view.width)}px, ${-p.view.offsetY*(s/p.view.height)}px )`,c.style.transform+=`scale( ${p.view.fullWidth/p.view.width}, ${p.view.fullHeight/p.view.height} )`):c.style.transform="",m.matrixWorldAutoUpdate===!0&&m.updateMatrixWorld(),p.parent===null&&p.matrixWorldAutoUpdate===!0&&p.updateMatrixWorld();let _,M;p.isOrthographicCamera&&(_=-(p.right+p.left)/2,M=(p.top+p.bottom)/2);let A=p.view&&p.view.enabled?p.view.height/p.view.fullHeight:1,C=p.isOrthographicCamera?`scale( ${A} )scale(`+v+")translate("+u(_)+"px,"+u(M)+"px)"+d(p.matrixWorldInverse):`scale( ${A} )translateZ(`+v+"px)"+d(p.matrixWorldInverse),w=(p.isPerspectiveCamera?"perspective("+v+"px) ":"")+C+"translate("+r+"px,"+o+"px)";a.camera.style!==w&&(h.style.transform=w,a.camera.style=w),b(m,m,p,C)},this.setSize=function(m,p){n=m,s=p,r=n/2,o=s/2,l.style.width=m+"px",l.style.height=p+"px",c.style.width=m+"px",c.style.height=p+"px",h.style.width=m+"px",h.style.height=p+"px"};function u(m){return Math.abs(m)<1e-10?0:m}function d(m){let p=m.elements;return"matrix3d("+u(p[0])+","+u(-p[1])+","+u(p[2])+","+u(p[3])+","+u(p[4])+","+u(-p[5])+","+u(p[6])+","+u(p[7])+","+u(p[8])+","+u(-p[9])+","+u(p[10])+","+u(p[11])+","+u(p[12])+","+u(-p[13])+","+u(p[14])+","+u(p[15])+")"}function f(m){let p=m.elements;return"translate(-50%,-50%)"+("matrix3d("+u(p[0])+","+u(p[1])+","+u(p[2])+","+u(p[3])+","+u(-p[4])+","+u(-p[5])+","+u(-p[6])+","+u(-p[7])+","+u(p[8])+","+u(p[9])+","+u(p[10])+","+u(p[11])+","+u(p[12])+","+u(p[13])+","+u(p[14])+","+u(p[15])+")")}function g(m){m.isCSS3DObject&&(m.element.style.display="none");for(let p=0,v=m.children.length;p<v;p++)g(m.children[p])}function b(m,p,v,_){if(m.visible===!1){g(m);return}if(m.isCSS3DObject){let M=m.layers.test(v.layers)===!0,A=m.element;if(A.style.display=M===!0?"":"none",M===!0){m.onBeforeRender(t,p,v);let C;m.isCSS3DSprite?(ps.copy(v.matrixWorldInverse),ps.transpose(),m.rotation2D!==0&&ps.multiply(dM.makeRotationZ(m.rotation2D)),m.matrixWorld.decompose(n0,uM,i0),ps.setPosition(n0),ps.scale(i0),ps.elements[3]=0,ps.elements[7]=0,ps.elements[11]=0,ps.elements[15]=1,C=f(ps)):C=f(m.matrixWorld);let y=a.objects.get(m);if(y===void 0||y.style!==C){A.style.transform=C;let w={style:C};a.objects.set(m,w)}A.parentNode!==h&&h.appendChild(A),m.onAfterRender(t,p,v)}}for(let M=0,A=m.children.length;M<A;M++)b(m.children[M],p,v,_)}}};var s0="n0ise-room-tv",Nn={x:0,y:1.89,z:-2.47,w:1.04,h:.585};function fM(i){if(i=(i||"").trim(),!i)return null;let e=i.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/);if(e){let t=(i.match(/[?&]t=(\d+)/)||[])[1];return{kind:"frame",src:`https://www.youtube-nocookie.com/embed/${e[1]}?autoplay=1&playsinline=1&rel=0&modestbranding=1${t?"&start="+t:""}`}}return e=i.match(/vimeo\.com\/(?:video\/)?(\d+)/),e?{kind:"frame",src:`https://player.vimeo.com/video/${e[1]}?autoplay=1`}:(e=i.match(/twitch\.tv\/(\w+)/),e?{kind:"frame",src:`https://player.twitch.tv/?channel=${e[1]}&parent=${location.hostname}`}:/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(i)?{kind:"video",src:i}:/^https:\/\//.test(i)?{kind:"frame",src:i}:null)}function r0(i,{interactive:e}){let t=new mt;t.position.set(Nn.x,Nn.y,Nn.z),i.add(t);let n=new xe(new _t(Nn.w+.018,Nn.h+.018,.022),new en({color:789518,roughness:.35,clearcoat:.4}));t.add(n);let s=new en({color:328966,roughness:.08,clearcoat:1,clearcoatRoughness:.05,emissive:0}),r=new xe(new $t(Nn.w,Nn.h),s);r.position.z=.0116,t.add(r);let o=new xe(new bn(.003,8,8),new Wt({color:16719904}));o.position.set(Nn.w/2-.01,-Nn.h/2-.005,.012),t.add(o);let a=new xe(new _t(.08,.08,.04),new vn({color:546,metalness:.6,roughness:.4}));a.position.z=-.03,t.add(a),n.castShadow=!0,t.traverse(I=>I.userData.action="tv"),e.push(t);let l=new Sn(480,270),c=new Hn(58,16/9,.05,12);c.position.set(-2.65,2.83,1.6);let h=new Wt({map:l.texture,color:11068671}),u=document.createElement("canvas");u.width=512,u.height=288;let d=u.getContext("2d"),f=new di(u),g=new xe(r.geometry,new Wt({map:f,transparent:!0,depthWrite:!1}));g.position.z=.012,g.userData.action="tv",t.add(g);let b=0;function m(I,R,k){if(A||R<b)return;b=R+.125,c.lookAt(k.x*.55,.75,k.z*.55-.55);let N=I.getRenderTarget();r.visible=g.visible=!1;try{I.setRenderTarget(l),I.render(i,c)}finally{I.setRenderTarget(N),r.visible=g.visible=!0}r.material=h,d.clearRect(0,0,512,288),d.fillStyle="rgba(0,0,0,.2)";for(let V=0;V<288;V+=4)d.fillRect(0,V,512,1);d.fillStyle="#fa4639",d.fillRect(20,20,14,14),d.font="bold 20px monospace",d.fillStyle="white",d.fillText("LIVE  /  01",46,34),d.fillText(new Date().toTimeString().slice(0,8),392,266),f.needsUpdate=!0}let p=new En(10469631,0,2.2,2);p.position.set(Nn.x,Nn.y,Nn.z+.35),i.add(p);let v=new Ih;v.setSize(innerWidth,innerHeight);let _=v.domElement;_.id="css3d",document.body.insertBefore(_,document.getElementById("grain"));let M=new ws,A=null,C=1280;function y(I){w();let R=document.createElement("div");R.className="tvwrap",R.style.width=C+"px",R.style.height=Math.round(C*Nn.h/Nn.w)+"px";let k;I.kind==="video"?(k=document.createElement("video"),k.src=I.src,k.autoplay=!0,k.controls=!0,k.playsInline=!0,k.loop=!0):(k=document.createElement("iframe"),k.src=I.src,k.allow="autoplay; encrypted-media; picture-in-picture; fullscreen",k.allowFullscreen=!0,k.referrerPolicy="strict-origin-when-cross-origin",k.title="TV"),r.material=s,g.visible=!1,R.appendChild(k),A=new Ph(R);let N=Nn.w/C;A.scale.setScalar(N),A.position.set(Nn.x,Nn.y,Nn.z+.012),M.add(A),o.material.color.set(3211104),p.intensity=.5,s.emissive.set(659488)}function w(){A&&(M.remove(A),A.element.remove(),A=null),o.material.color.set(16719904),p.intensity=0,s.emissive.set(0)}let F=null;try{F=localStorage.getItem(s0)}catch{}let S=!0;return{preview:m,group:t,get on(){return!!A},get last(){return F},play(I){let R=fM(I);if(!R)return!1;F=I;try{localStorage.setItem(s0,I)}catch{}return y(R),!0},off:w,setVisible(I){S=I,_.style.visibility=I?"visible":"hidden"},setInteractive(I){_.classList.toggle("live",I)},render(I){A&&S&&(p.intensity=.35+Math.random()*.15,v.render(M,I))},resize(){v.setSize(innerWidth,innerHeight)},viewPose(){return{pos:new O(Nn.x-.15,Nn.y-.05,Nn.z+1.25),look:new O(Nn.x,Nn.y,Nn.z),fov:50}}}}An();var lf={monitor:[.32,1.32,-2],shelf:[2.78,2.02,-1.2],window:[-2.2,1.25,-2.3],park:[2.1,1.1,.1],wall:[-2.5,1.9,-.4],tv:[2.32,2.1,-2.3],chair:[.3,1.1,-1],lamp:[-.7,1.35,-2]},o0=[[-1.75,.55,-2.15,"behind the plant"],[0,.18,-2.25,"under the desk"],[2.86,1.88,-.5,"between the books"],[2.15+.333,.83,.1+.117,"in the bowl"],[-2.6,.62,-.05,"on the stool"],[1.1,.62,-2.2,"in the bin"]],pM={hello:["Oh. Hi.","You came back.","It's quieter in here than in Studio."],idle:["I like this room.","Have you looked out the window at night?","The tape in the drawer is mine. Don't tell anyone.","Try the blacklight with the lamps off.","Type my name. Well, the room's name.","Somewhere there's a letter under the desk.","The plank goes all the way up to the table."],skate:["Go!","Grind the bowl. Round and round.","I can't skate. No feet."],paint:["Ooh, colour.","Hold still and it drips."],pick:["Looking at that one.","Careful, that's fragile. Probably."],night:["Zzz.","\u2026five more minutes."],caught:["Hey!","You found me.","Okay okay, I'll come out."]},or=i=>{let e=pM[i];return e[Math.random()*e.length|0]};function mM(){return globalThis.N0body?Promise.resolve(globalThis.N0body):new Promise((i,e)=>{let t=document.createElement("script");t.src="studio-app/n0body.js",t.onload=()=>{try{i(globalThis.N0body||(0,eval)("N0body"))}catch(n){e(n)}},t.onerror=e,document.head.appendChild(t)})}function a0({scene:i,camera:e,interactive:t,toast:n,onCaught:s}){let r=document.createElement("canvas");r.width=r.height=160,r.setAttribute("aria-hidden","true"),r.style.cssText="position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none;z-index:0",document.body.appendChild(r);let o=new di(r);o.colorSpace=an,o.minFilter=Gn;let a=new fn({uniforms:{map:{value:o},tint:{value:new nt(1,1,1)},op:{value:1}},transparent:!0,depthWrite:!1,blending:Vn,vertexShader:"varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}",fragmentShader:"uniform sampler2D map;uniform vec3 tint;uniform float op;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;c=max(c-vec3(.12),0.)*1.25;gl_FragColor=vec4(c*tint*op,1.);}"}),l=new xe(new $t(1,1),a);l.scale.setScalar(.34),l.renderOrder=5,l.userData={action:"ghost",noCast:!0},l.frustumCulled=!1,i.add(l),t.push(l);let c=new En(14674175,.12,1.4,2);i.add(c);let h=document.createElement("div");h.id="ghostSay",document.body.appendChild(h);let u=null,d="monitor",f=new O(...lf.monitor),g=f.clone(),b=null,m=0,p=0,v=8,_=null,M=!1;l.position.copy(g),mM().then(S=>{u=S.create({canvas:r,size:160,options:{effect:"DITHER",reverse:!0},ignoreReduced:!1}),u.setMood&&u.setMood("CURIOUS"),setTimeout(()=>A(or("hello")),2500)}).catch(()=>{l.visible=!1});function A(S,I=3.2){S&&(h.textContent=S,h.classList.add("on"),p=I)}function C(S){d=S,f.set(...lf[S]),b=null}function y(){let S=o0[Math.random()*o0.length|0];b=S,f.set(S[0],S[1],S[2])}let w=new O,F={get obj(){return l},react(S){if(u){try{u.react(S)}catch{}M&&S!=="idle"&&(M=!1)}},say:A,poke(){u&&(u.poke&&u.poke(),b?(m++,A(or("caught")),m>=3&&s&&s(),n&&n(`Found N0BODY ${b[3]} \xB7 ${Math.min(m,3)}/3`),b=null,C("monitor"),setTimeout(()=>y(),9e3)):(A(or(Math.random()<.5?"idle":"hello")),Math.random()<.5&&setTimeout(()=>{y(),A("Bet you can't find me.",2)},2200)))},follow(S){_=S},nudge(S){S==="paint"?(C("wall"),A(or("paint"))):S==="pick"?A(or("pick")):S==="skate"&&A(or("skate"))},tick(S,I,{night:R,state:k}){if(_){_.getWorldPosition(w);let V=new O().setFromMatrixColumn(e.matrixWorld,0);f.copy(w).addScaledVector(V,.16+Math.sin(I*.7)*.03).add(new O(0,.13+Math.sin(I*1.1)*.02,0))}else if(!b&&(v-=S,v<=0))if(v=14+Math.random()*16,Math.random()<.35)y();else{let V=Object.keys(lf);C(V[Math.random()*V.length|0]),Math.random()<.4&&!R&&A(or("idle"))}g.lerp(f,1-Math.exp(-S*(_?3:1.1))),l.position.copy(g),l.position.y+=Math.sin(I*1.6)*.025;let N=_?.07:b?.16:.34;if(l.scale.setScalar(l.scale.x+(N-l.scale.x)*Math.min(1,S*3)),a.uniforms.op.value=b?.55:1,c.position.copy(l.position),c.intensity=(R?.35:.08)*(b?.3:1)*(_?.06:1),R&&!M&&!_&&Math.random()<S*.01&&u){M=!0;try{u.setMood("SLEEP")}catch{}A(or("night"),2)}if(u&&u.frames!==F._f&&(F._f=u.frames,o.needsUpdate=!0),_&&p>0&&(p=Math.min(p,1.2)),p>0){p-=S,w.copy(l.position),w.y+=l.scale.y*.6,w.project(e);let V=w.z<1&&Math.abs(w.x)<1.1&&Math.abs(w.y)<1.1&&k!=="site";h.style.transform=`translate(${(w.x+1)/2*innerWidth}px,${(1-w.y)/2*innerHeight}px) translate(-50%,-120%)`,h.style.opacity=V?1:0,p<=0&&h.classList.remove("on")}}};return F}var l0={zine:{title:"n0ise zine #3",secret:"zine",pages:["<h3>How to degauss</h3><p>Old monitors build up magnetism and the colours bruise at the corners. The fix is a button that sends a big decaying current through a coil round the tube. You hear a <i>thunk</i> and a hum, the picture wobbles, and the colour comes back clean.</p><p>Every time you switch on the monitor in this room, it degausses. Listen for it.</p>","<h3>The noise floor</h3><p>Every recording has a level below which there is only hiss: the noise floor. Most people spend their time trying to get above it.</p><p>We think the interesting stuff lives down there. Grain, static, the room tone between songs. Turn the radio off and listen to the room for a minute.</p>","<h3>Skate the room</h3><p>Free skate starts on the floor. The plank by the table goes all the way up. The table edge is grindable all the way round. The bowl has steel coping: ride it in a circle long enough and something happens.</p><p>Five letters are hidden around the room. One is somewhere you would only look if you were very small.</p>","<h3>N0BODY speaks</h3><p>Specimen 003 started in Studio, watching layers. It got bored and moved in here. It likes the monitor, the window at night, and hiding.</p><p>If you see a faint dithered shape somewhere strange, click it. It pretends to be annoyed. It is not annoyed.</p>",'<h3>Back page</h3><p>Things we know are in this room: a tape nobody admits to, a photo under the keyboard, writing that only shows in the dark, and a record that says do not play.</p><p class="sig">\u2014 made at night, photocopied at the library, left on the floor for you</p>']},sketch:{title:"sketchbook",pages:['<h3>p. 1</h3><p class="hand">ideas for the room:<br>\xB7 window you can actually look out of<br>\xB7 a radio that plays real stations<br>\xB7 the ghost should live here<br>\xB7 skateable floor??</p>','<h3>p. 7</h3><p class="hand">CRT colour test: red bleeds, green is sharp, blue is soft. Shadow mask = tiny dots. The phosphor glow lingers. Try scanline depth 55.</p>','<h3>p. 12</h3><p class="hand">trick list:<br>hold space, let go = ollie<br>J + arrow = flip (\u2190 kick, \u2192 heel, \u2191 tre, \u2193 varial)<br>K + arrow = grab<br>shift = manual (balance!)<br>Q / E spin \xB7 on vert you come back down by yourself</p>','<h3>p. 13</h3><p class="hand">the bowl: 2.7 high, steel coping, 4.2 radius. Grind it all the way round and do not look at the balance bar.</p>']}};An();var Lh=class extends ws{constructor(){super(),this.name="RoomEnvironment",this.position.y=-3.5;let e=new _t;e.deleteAttribute("uv");let t=new vn({side:Dn}),n=new vn,s=new En(16777215,900,28,2);s.position.set(.418,16.199,.3),this.add(s);let r=new xe(e,t);r.position.set(-.757,13.219,.717),r.scale.set(31.713,28.305,28.591),this.add(r);let o=new Ci(e,n,6),a=new cn;a.position.set(-10.906,2.009,1.846),a.rotation.set(0,-.195,0),a.scale.set(2.328,7.905,4.651),a.updateMatrix(),o.setMatrixAt(0,a.matrix),a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),a.updateMatrix(),o.setMatrixAt(1,a.matrix),a.position.set(6.167,.857,7.803),a.rotation.set(0,.561,0),a.scale.set(3.927,6.285,3.687),a.updateMatrix(),o.setMatrixAt(2,a.matrix),a.position.set(-2.017,.018,6.124),a.rotation.set(0,.333,0),a.scale.set(2.002,4.566,2.064),a.updateMatrix(),o.setMatrixAt(3,a.matrix),a.position.set(2.291,-.756,-2.621),a.rotation.set(0,-.286,0),a.scale.set(1.546,1.552,1.496),a.updateMatrix(),o.setMatrixAt(4,a.matrix),a.position.set(-2.193,-.369,-5.547),a.rotation.set(0,.516,0),a.scale.set(3.875,3.487,2.986),a.updateMatrix(),o.setMatrixAt(5,a.matrix),this.add(o);let l=new xe(e,Fo(50));l.position.set(-16.116,14.37,8.208),l.scale.set(.1,2.428,2.739),this.add(l);let c=new xe(e,Fo(50));c.position.set(-16.109,18.021,-8.207),c.scale.set(.1,2.425,2.751),this.add(c);let h=new xe(e,Fo(17));h.position.set(14.904,12.198,-1.832),h.scale.set(.15,4.265,6.331),this.add(h);let u=new xe(e,Fo(43));u.position.set(-.462,8.89,14.52),u.scale.set(4.38,5.441,.088),this.add(u);let d=new xe(e,Fo(20));d.position.set(3.235,11.486,-12.541),d.scale.set(2.5,2,.1),this.add(d);let f=new xe(e,Fo(100));f.position.set(0,20,0),f.scale.set(1,.1,1),this.add(f)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function Fo(i){return new Pa({color:0,emissive:16777215,emissiveIntensity:i})}An();An();var hl=class i extends xe{constructor(){let e=i.SkyShader,t=new fn({name:e.name,uniforms:ii.clone(e.uniforms),vertexShader:e.vertexShader,fragmentShader:e.fragmentShader,side:Dn,depthWrite:!1});super(new _t(1,1,1),t),this.isSky=!0}};hl.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new O},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0}},vertexShader:`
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

		}`};var ms=i=>new nt(i),Oo=(i,e,t)=>{let n=Math.min(1,Math.max(0,(t-i)/(e-i)));return n*n*(3-2*n)},Bo=()=>{let i=new Date;return i.getHours()+i.getMinutes()/60+i.getSeconds()/3600},Rn=-9.5;function c0(i,{center:e,mobile:t}){let n=new mt;i.add(n);let s=new hl;s.scale.setScalar(900),n.add(s);let r=s.material.uniforms;Object.assign(r.turbidity,{value:4.5}),r.rayleigh.value=1.4,r.mieCoefficient.value=.004,r.mieDirectionalG.value=.82,r.cloudCoverage.value=.42,r.cloudDensity.value=.5,r.cloudElevation.value=.6,r.gain={value:1},r.night={value:0},r.moonDir={value:new O(0,1,0)},s.material.fragmentShader=s.material.fragmentShader.replace("uniform float time;",`uniform float time;uniform float gain;uniform float night;uniform vec3 moonDir;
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
     gl_FragColor = vec4( texColor, 1.0 );`);let o=n.children.length,a=q=>new vn(q),l=(q,X,G)=>{let te=document.createElement("canvas");te.width=q,te.height=X,G(te.getContext("2d"),q,X);let U=new di(te);return U.colorSpace=an,U.anisotropy=8,U},c=9,h=()=>(c=c*16807%2147483647)/2147483647,u=l(1024,256,(q,X,G)=>{q.fillStyle="#2b2b2e",q.fillRect(0,0,X,G);for(let te=0;te<9e3;te++)q.fillStyle=`rgba(${120+h()*80|0},${120+h()*80|0},${120+h()*80|0},.08)`,q.fillRect(h()*X,h()*G,2,2);q.fillStyle="#d8c890";for(let te=0;te<X;te+=64)q.fillRect(te,G/2-3,34,6);q.fillStyle="#bbb",q.fillRect(0,10,X,4),q.fillRect(0,G-14,X,4)});u.wrapS=Yn,u.repeat.set(12,1);let d=new xe(new $t(240,9),a({map:u,roughness:.85}));d.rotation.x=-Math.PI/2,d.position.set(0,Rn,-9),d.receiveShadow=!0,n.add(d);let f=a({color:7828332,roughness:.9});[[-3.2,4],[-14.8,4]].forEach(([q,X])=>{let G=new xe(new _t(240,.18,X),f);G.position.set(0,Rn+.09,q),G.receiveShadow=!0,n.add(G)});let g=new xe(new $t(600,600),a({color:2237982,roughness:1}));g.rotation.x=-Math.PI/2,g.position.set(0,Rn-.02,-200),n.add(g);let b=(q,X)=>l(256,512,(G,te,U)=>{if(G.fillStyle=q?"#000":X,G.fillRect(0,0,te,U),!q)for(let oe=0;oe<4e3;oe++)G.fillStyle=`rgba(0,0,0,${h()*.08})`,G.fillRect(h()*te,h()*U,3,3);for(let oe=14;oe<U-20;oe+=32)for(let Q=12;Q<te-20;Q+=30)q?h()<.24&&(G.fillStyle=["#ffcf86","#ffe4b0","#bcd8ff","#ffb070","#fff3d6"][h()*5|0],G.globalAlpha=.55+h()*.45,G.fillRect(Q+3,oe+4,13,15),G.globalAlpha=1,h()<.4&&(G.fillStyle="rgba(0,0,0,.6)",G.fillRect(Q+2,oe+2,7,20))):(G.fillStyle="#1b2028",G.fillRect(Q,oe,20,24),G.fillStyle="rgba(160,190,220,.25)",G.fillRect(Q+2,oe+2,8,10),G.fillStyle="rgba(255,255,255,.35)",G.fillRect(Q-1,oe+24,22,2))}),m=["#8a5a44","#7a6a5a","#a07a5a","#5b5550","#9a8f80","#6e4a3a","#b8a890"],p=[],v=(q,X,G,te,U,oe)=>{let Q=b(!1,m[oe%m.length]),E=b(!0);[Q,E].forEach(he=>{he.wrapS=he.wrapT=Yn,he.repeat.set(Math.max(.3,G/20),U/45)});let D=a({map:Q,emissiveMap:E,emissive:16777215,emissiveIntensity:0,roughness:.85}),H=new xe(new _t(G,U,te),D);H.position.set(q,Rn+U/2,X),H.castShadow=H.receiveShadow=!0,n.add(H),p.push(D);let ce=new xe(new _t(G+.3,.4,te+.3),a({color:3815478,roughness:.9}));if(ce.position.set(q,Rn+U+.2,X),n.add(ce),h()<.5){let he=new xe(new Bt(.9,.9,1.6,12),a({color:5917242,roughness:.9}));he.position.set(q+G*.2,Rn+U+1.2,X),n.add(he)}},_=["#1d3b2f","#3b1d24","#22283b","#3a2f1a","#2a2a2a"].map((q,X)=>l(256,128,(G,te,U)=>{G.fillStyle=q,G.fillRect(0,0,te,U),G.fillStyle=["#e9d8a6","#f2f2f2","#ffcf86","#a6e3d8","#ff8f70"][X],G.font="bold 30px Arial",G.textAlign="center",G.fillText(["DELI","LAUNDRY","BOOKS","RECORDS","PIZZA"][X],te/2,38),G.fillStyle="#0d1014",G.fillRect(10,52,te-20,U-58),G.fillStyle="rgba(255,220,160,.5)";for(let oe=0;oe<7;oe++)G.fillRect(20+h()*(te-60),60+h()*40,10+h()*24,8+h()*20);G.fillStyle="rgba(255,255,255,.18)",G.fillRect(14,56,te*.35,4)})),M=_.map(q=>{let X=q.image,G=document.createElement("canvas");G.width=X.width,G.height=X.height;let te=G.getContext("2d");te.drawImage(X,0,0),te.globalCompositeOperation="multiply",te.fillStyle="#bbb",te.fillRect(0,0,G.width,G.height);let U=new di(G);return U.colorSpace=an,U}),A=_.map((q,X)=>a({map:q,emissiveMap:M[X],emissive:16777215,emissiveIntensity:0,roughness:.4})),C=a({color:4867136,roughness:.8}),y=a({color:1842464,metalness:.5,roughness:.6}),w=[8003359,2050606,2240591,7033888],F=-70;for(;F<70;){let q=7+h()*10,X=6.5+h()*6.5,G=F+q/2,te=-19;v(G,-25,q,12,X,h()*9|0);let U=h()*5|0,oe=new xe(new $t(q*.86,3),A[U]);oe.position.set(G,Rn+1.7,te+.03),n.add(oe);let Q=new xe(new _t(q*.8,.08,1.1),a({color:w[h()*4|0],roughness:.9}));if(Q.position.set(G,Rn+3.35,te+.55),Q.rotation.x=.25,n.add(Q),[[Rn+3.6,.25,.3],[Rn+X-.25,.5,.6]].forEach(([E,D,H])=>{let ce=new xe(new _t(q+.1,D,H),C);ce.position.set(G,E,te+H/2),n.add(ce)}),h()<.5&&X>8.5){let E=G+(h()-.5)*q*.3;for(let D=Rn+6.2;D<Rn+X-1;D+=2.9){let H=new xe(new _t(2.6,.06,1),y);H.position.set(E,D,te+.5),n.add(H);let ce=new xe(new _t(2.6,.9,.03),y);ce.position.set(E,D+.45,te+1),n.add(ce);let he=new xe(new _t(.4,3.1,.04),y);he.position.set(E+.9,D-1.4,te+.75),he.rotation.x=.3,n.add(he)}}F+=q+.1}for(let q=0;q<26;q++)v(-110+q*9+h()*4,-60-h()*30,9+h()*8,10+h()*8,22+h()*50,h()*9|0);let S=l(2048,256,(q,X,G)=>{let te=0;for(;te<X;){let U=20+h()*50,oe=40+h()*190;q.fillStyle="#fff",q.fillRect(te,G-oe,U,oe),h()<.2&&q.fillRect(te+U/2-1,G-oe-30,2,30),te+=U+h()*4}}),I=l(2048,256,(q,X,G)=>{q.fillStyle="#000",q.fillRect(0,0,X,G);for(let te=0;te<2600;te++)q.fillStyle=["#ffd890","#fff0c8","#9fc8ff"][h()*3|0],q.globalAlpha=h(),q.fillRect(h()*X,G-h()*180,2,2);q.globalAlpha=1}),R=new Wt({map:S,transparent:!0,color:7042180,fog:!1,depthWrite:!1,side:Dn,alphaTest:.5}),k=new Wt({map:I,transparent:!0,blending:Vn,fog:!1,depthWrite:!1,side:Dn,opacity:0}),N=new Bt(260,260,60,64,1,!0,Math.PI*.65,Math.PI*.7),V=new xe(N,R),J=new xe(N,k);V.position.set(0,Rn+28,0),J.position.copy(V.position),J.scale.setScalar(.999),n.add(V,J);let Z=a({color:2763824,metalness:.6,roughness:.5}),ve=new vn({color:546,emissive:16757596,emissiveIntensity:0}),j=l(64,64,q=>{let X=q.createRadialGradient(32,32,0,32,32,32);X.addColorStop(0,"rgba(255,200,130,1)"),X.addColorStop(.25,"rgba(255,170,90,.45)"),X.addColorStop(1,"rgba(255,150,60,0)"),q.fillStyle=X,q.fillRect(0,0,64,64)}),fe=new Gi({map:j,blending:Vn,depthWrite:!1,transparent:!0,opacity:0,fog:!1}),de=[];[[-4.6,-1,3],[-13.4,1,-2]].forEach(([q,X,G])=>{for(let te=-7;te<=7;te++){let U=te*10+G,oe=new xe(new Bt(.07,.12,6,8),Z);oe.position.set(U,Rn+3,q),n.add(oe);let Q=new xe(new Bt(.2,.24,.7,8),Z);Q.position.set(U,Rn+.35,q),n.add(Q);let E=new xe(new _t(.07,.07,1.4),Z);E.position.set(U,Rn+5.95,q+X*.65),n.add(E);let D=new xe(new _t(.4,.14,.6),ve);D.position.set(U,Rn+5.9,q+X*1.3),n.add(D);let H=new ns(fe);H.scale.set(3,3,1),H.position.set(U,Rn+5.75,q+X*1.3),n.add(H),de.push([U,q+X*1.3])}});let Se=l(128,128,q=>{let X=q.createRadialGradient(64,64,0,64,64,64);X.addColorStop(0,"rgba(255,180,100,.9)"),X.addColorStop(1,"rgba(255,150,60,0)"),q.fillStyle=X,q.fillRect(0,0,128,128)}),Pe=new Wt({map:Se,transparent:!0,blending:Vn,depthWrite:!1,opacity:0,fog:!1});de.forEach(([q,X])=>{let G=new xe(new $t(9,9),Pe);G.rotation.x=-Math.PI/2,G.position.set(q,Rn+.2,X),n.add(G)});let pe=a({color:3878178,roughness:1}),Ce=l(256,256,(q,X,G)=>{q.clearRect(0,0,X,G);for(let te=0;te<150;te++){let U=h()*6.28,oe=Math.sqrt(h())*108,Q=128+Math.cos(U)*oe,E=128+Math.sin(U)*oe;q.save(),q.translate(Q,E),q.rotate(h()*6.28);let D=60+h()*70|0;q.fillStyle=`rgb(${D*.45|0},${D},${D*.35|0})`,q.beginPath(),q.ellipse(0,0,7+h()*4,3.5+h()*2,0,0,6.28),q.fill(),q.restore()}}),Oe={value:0},Ne=a({map:Ce,alphaTest:.45,side:Tn,roughness:.8});Ne.onBeforeCompile=q=>{q.uniforms.uT=Oe,q.vertexShader=`uniform float uT;
`+q.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vec3 ip=instanceMatrix[3].xyz;float gw=sin(uT*.9+ip.x*.07)*.5+.5;float w=(sin(uT*1.6+ip.x*.4+ip.y*.9)*.07+sin(uT*4.3+ip.z*2.1+position.x*3.)*.025)*(.4+gw);transformed.x+=w*(1.+position.y*.6);transformed.y+=w*.4*position.x;`)};let Re=[];for(let q=-7;q<=7;q++)Re.push([q*11-4+h()*3,-16.2]),Math.abs(q*11+2)>6&&Re.push([q*11+2+h()*2,-2.6]);let ze=34,at=new Ci(new $t(1.5,1.5),Ne,Re.length*ze);at.castShadow=!0;let qe=new ht,ut=new Mn,je=new mi,_e=new O,se=new O,x=0,Ee=[];Re.forEach(([q,X])=>{let G=3+h()*1.2,te=1.7+h()*.6,U=new mt;U.position.set(q,Rn,X),n.add(U),Ee.push(U);let oe=new xe(new Bt(.12,.2,G,7),pe);oe.position.y=G/2,oe.castShadow=!0,U.add(oe);for(let Q=0;Q<4;Q++){let E=1.2+h()*.6,D=new xe(new Bt(.04,.08,E,5),pe),H=Q*1.57+h()*.6;D.position.set(Math.cos(H)*E*.3,G-.3+h()*.5,Math.sin(H)*E*.3),D.rotation.set(Math.sin(H)*.8,0,-Math.cos(H)*.8),U.add(D)}for(let Q=0;Q<ze;Q++){let E=h()*6.28,D=h()*2-1,H=Math.cbrt(h());_e.set(q+Math.cos(E)*Math.sqrt(1-D*D)*te*H,Rn+G+.7+D*te*.8*H,X+Math.sin(E)*Math.sqrt(1-D*D)*te*H),je.set(h()*6.28,h()*6.28,h()*6.28),ut.setFromEuler(je);let ce=.8+h()*.6;se.set(ce,ce,ce),qe.compose(_e,ut,se),at.setMatrixAt(x++,qe)}}),at.instanceMatrix.needsUpdate=!0,n.add(at);let Y=new xe(new _t(240,.12,.9),a({color:3096612,roughness:1}));Y.position.set(0,Rn+.2,-1.6),n.add(Y);{n.updateMatrixWorld(!0);let q=new ht().copy(n.matrixWorld).invert(),X=new Map;n.children.slice(o).forEach(G=>G.traverse(te=>{te.isMesh&&!te.isInstancedMesh&&!Array.isArray(te.material)&&te.geometry.index&&(X.get(te.material)||X.set(te.material,[]).get(te.material)).push(te)})),X.forEach((G,te)=>{if(G.length<2)return;let U=G.map(E=>{let D=E.geometry.clone();for(let H of Object.keys(D.attributes))["position","normal","uv"].includes(H)||D.deleteAttribute(H);return D.applyMatrix4(new ht().multiplyMatrices(q,E.matrixWorld))}),oe=Wm(U,!1);if(!oe)return;let Q=new xe(oe,te);Q.castShadow=G.some(E=>E.castShadow),Q.receiveShadow=G.some(E=>E.receiveShadow),Q.renderOrder=G[0].renderOrder,G.forEach(E=>E.parent.remove(E)),n.add(Q)})}let ye=[9051164,1846346,14211280,2236962,5267562,11569706],Le=q=>{let X=new mt,G=a({color:q,metalness:.6,roughness:.35}),te=new xe(new _t(4.2,.75,1.8),G);te.position.y=.65,X.add(te);let U=new xe(new _t(2.2,.6,1.6),a({color:1053720,metalness:.8,roughness:.15}));U.position.set(-.2,1.3,0),X.add(U);let oe=a({color:273,roughness:.8});return[[-1.3,.85],[1.3,.85],[-1.3,-.85],[1.3,-.85]].forEach(([Q,E])=>{let D=new xe(new Bt(.34,.34,.25,12),oe);D.rotation.x=Math.PI/2,D.position.set(Q,.34,E),X.add(D)}),X.traverse(Q=>{Q.isMesh&&(Q.castShadow=!0)}),X};for(let q=0;q<7;q++){let X=Le(ye[q%6]);X.position.set(-50+q*15+h()*5,Rn,-5.9),n.add(X)}let Xe=new Gi({map:j,color:15660287,blending:Vn,depthWrite:!1,transparent:!0,fog:!1}),et=new Gi({map:j,color:16719904,blending:Vn,depthWrite:!1,transparent:!0,fog:!1}),Ge=[0,1,2,3].map(q=>{let X=Le(ye[(q*2+1)%6]),G=q%2?1:-1;return X.userData={dir:G,sp:8+h()*6,x:-80+h()*160,lane:G>0?-7.6:-10.4},X.rotation.y=G>0?0:Math.PI,[[2.15,.55],[2.15,-.55]].forEach(([te,U])=>{let oe=new ns(Xe);oe.position.set(te,.7,U),oe.scale.setScalar(.9),X.add(oe)}),[[-2.15,.6],[-2.15,-.6]].forEach(([te,U])=>{let oe=new ns(et);oe.position.set(te,.75,U),oe.scale.setScalar(.5),X.add(oe)}),n.add(X),X}),W=[];{let q=[2763312,6957610,2771562,13154458,3824186,9071146,1118481,11553386],X=[14725258,9067066,13146746,5913130,1578e4];for(let G=0;G<18;G++){let te=new mt,U=a({color:q[G%q.length],roughness:.85}),oe=a({color:2237482,roughness:.9}),Q=new xe(new ya(.22,.62,4,8),U);Q.position.y=1.15,te.add(Q);let E=new xe(new bn(.12,10,8),a({color:X[G%X.length],roughness:.7}));E.position.y=1.68,te.add(E);let D=[0,1].map(ce=>{let he=new mt;he.position.set(0,.85,ce?.1:-.1);let ie=new xe(new _t(.12,.85,.12),oe);return ie.position.y=-.42,he.add(ie),te.add(he),he});if(G%4===0){let ce=new xe(new _t(.6,.3,.22),a({color:[9071178,546,15261904][G%3],roughness:.9}));ce.position.set(.9,.35,.25),te.add(ce)}if(G%5===1){let ce=new xe(new Rs(.55,.25,12),a({color:273,roughness:.5}));ce.position.y=2.1,te.add(ce)}te.traverse(ce=>{ce.isMesh&&(ce.castShadow=!0)});let H=G%2?1:-1;te.userData={dir:H,sp:1.1+h()*.6,x:-70+h()*140,z:G%2?-2.6-h()*1.2:-14.2-h()*1.2,L:D,ph:h()*6},te.rotation.y=H>0?0:Math.PI,n.add(te),W.push(te)}}let gt=new ns(new Gi({map:j,color:16728128,blending:Vn,depthWrite:!1,transparent:!0,fog:!1}));gt.scale.setScalar(1.5),n.add(gt),i.fog=new ca(10466508,.0042);let tt=new nr(16773312,0);tt.castShadow=!0,tt.target.position.set(-.5,.6,-1.2),i.add(tt,tt.target),Object.assign(tt.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),tt.shadow.bias=-3e-4,tt.shadow.normalBias=.03;let ct=new nr(9085183,0);ct.castShadow=!t,ct.shadow.mapSize.set(1024,1024),Object.assign(ct.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),ct.shadow.normalBias=.03,i.add(ct,ct.target),ct.target.position.copy(tt.target.position);let Te=new Na(3818096,1314314,.4);i.add(Te);let wt=new En(10465535,0,7,2);wt.position.set(e.x+.3,e.y-.1,e.z+.6),i.add(wt);let it={hem:ms(2765400)},$e={hem:ms(11569802)},B={hem:ms(13624575)},T={hour:12,day:1,sunEl:60,exposure:1,group:n},ae=(q,X,G)=>new O(Math.sin(q*Math.PI/180)*Math.cos(X*Math.PI/180),Math.sin(X*Math.PI/180),-Math.cos(q*Math.PI/180)*Math.cos(X*Math.PI/180)).multiplyScalar(G),Ie=new O;function Me(q){q=(q%24+24)%24,T.hour=q;let X=Math.sin((q-6)/12*Math.PI)*62,G=(q+12)%24,te=Math.sin((G-6)/12*Math.PI)*50,U=(q-12)*9,oe=(G-12)*9,Q=Oo(-6,10,X),E=Math.exp(-Math.pow((X-2)/9,2));T.day=Q,T.sunEl=X,T.dusk=E,Ie.copy(ae(U,X,1)),r.sunPosition.value.copy(Ie),r.moonDir.value.copy(ae(oe,Math.max(te,4),1)),r.gain.value=Oo(-12,2,X),r.night.value=1-Oo(-8,6,X),r.cloudCoverage.value=.38+.1*Math.sin(q*.7),tt.position.copy(e).add(ae(U,Math.max(5,X),14)),tt.intensity=3.2*Oo(0,12,X),tt.color.set(16773592).lerp(ms(16746560),E),ct.position.copy(e).add(ae(oe,Math.max(10,te),14)),ct.intensity=(.35+.9*Oo(-2,10,te))*(1-Q),Te.color.copy(it.hem).lerp(B.hem,Q).lerp($e.hem,E*.6),Te.groundColor.set(789e3).lerp(ms(6969930),Q),Te.intensity=.42+.68*Q,wt.color.set(8361432).lerp(ms(13624063),Q).lerp(ms(16752752),E*.7),wt.intensity=.6+2*Q;let D=1-Oo(-6,6,X);return p.forEach((H,ce)=>H.emissiveIntensity=D*1.15),k.opacity=D,R.color.set(9082536).lerp(ms(724502),D),ve.emissiveIntensity=D*6,A.forEach(H=>H.emissiveIntensity=.15+D*1.4),fe.opacity=D,Pe.opacity=D*.55,Xe.opacity=.15+D*.85,et.opacity=.2+D*.8,i.fog.color.set(658968).lerp(ms(11124696),Q).lerp(ms(13144192),E*.5),T.exposure=1.3-.5*Q,T.nightk=D,T}T.setHour=Me,T.sunL=tt,T.moonL=ct,T.hemi=Te,T.spill=wt,T.sky=s;let Fe=0;return T.tick=(q,X=.016)=>{r.time.value=q,Oe.value=q,Ge.forEach(te=>{let U=te.userData;U.x+=U.dir*U.sp*X,U.x>90&&(U.x=-90),U.x<-90&&(U.x=90),te.position.set(U.x,Rn,U.lane)}),W.forEach(te=>{let U=te.userData;U.x+=U.dir*U.sp*X,U.x>75&&(U.x=-75),U.x<-75&&(U.x=75),U.ph+=X*U.sp*3.6,te.position.set(U.x,Rn+.18+Math.abs(Math.sin(U.ph))*.04,U.z),U.L[0].rotation.z=Math.sin(U.ph)*.5,U.L[1].rotation.z=-Math.sin(U.ph)*.5}),Fe+=X;let G=Fe*.012%1;gt.position.set(-200+G*400,80+Math.sin(G*6)*4,-180),gt.material.opacity=(Math.sin(q*6)>.6?1:0)*T.nightk},Me(Bo()),T}An();var h0="n0ise-room-spray2",u0=i=>()=>{i|=0,i=i+1831565813|0;let e=Math.imul(i^i>>>15,1|i);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},d0=["#e8152f","#ff6a00","#ffd400","#c6ff00","#19c3ff","#2a44ff","#ff2bd6","#ffffff","#111111","#7b5cff"],ko=new Map;function gM(i,e){e=Math.max(2,Math.round(e));let t=i+e;if(ko.has(t))return ko.get(t);let n=document.createElement("canvas");n.width=n.height=e*2;let s=n.getContext("2d"),r=s.createRadialGradient(e,e,0,e,e,e),o=new nt(i).convertLinearToSRGB(),a=`${o.r*255|0},${o.g*255|0},${o.b*255|0}`;return r.addColorStop(0,`rgba(${a},.82)`),r.addColorStop(.35,`rgba(${a},.58)`),r.addColorStop(.7,`rgba(${a},.18)`),r.addColorStop(1,`rgba(${a},0)`),s.fillStyle=r,s.fillRect(0,0,e*2,e*2),ko.set(t,n),ko.size>200&&ko.delete(ko.keys().next().value),n}function f0({paintCv:i,paintTex:e,paint:t,camera:n,dom:s,panel:r,onChange:o,sfx:a,scene:l}){let c=i.getContext("2d"),h=i.width/2048,u=[],d=null,f=!1,g=[],b=[],m={color:d0[0],cap:"soft",size:30,drips:!0,flow:.7},p=new br,v=new Ae,_=(Y,ye,Le,Xe)=>{let et=u0(Y.seed+Xe*977),Ge=Y.r*h,W=Y.f??.7;if(Y.cap==="chisel"){c.fillStyle=Y.c,c.globalAlpha=.35+.6*W,c.beginPath(),c.ellipse(ye,Le,Ge,Ge*.25,-.72,0,Math.PI*2),c.fill(),c.globalAlpha=1;return}Y.cap==="solid"&&(c.fillStyle=Y.c,c.globalAlpha=.6*W,c.beginPath(),c.arc(ye,Le,Ge*.78,0,Math.PI*2),c.fill()),c.globalAlpha=.42*W+.16;let gt=gM(Y.c,Ge*1.25);c.drawImage(gt,ye-gt.width/2+(et()-.5)*Ge*.15,Le-gt.height/2+(et()-.5)*Ge*.15),c.fillStyle=Y.c;let tt=Math.round(14+Ge*.9);for(let ct=0;ct<tt;ct++){let Te=et()*6.283,wt=et(),it=wt<.7?Math.pow(et(),.8)*Ge*1.1:Ge*(1.1+et()*1.1),$e=(.5+et()*1.3)*Math.max(.7,h);c.globalAlpha=(Y.cap==="solid"?.08:W)*(wt<.7?.22:.4)*(.5+et()*.5),c.fillRect(ye+Math.cos(Te)*it,Le+Math.sin(Te)*it,$e,$e)}c.globalAlpha=1},M=Y=>{let ye=u0(Y.x*31+Y.y);c.strokeStyle=Y.c,c.fillStyle=Y.c,c.lineCap="round",c.globalAlpha=.92,c.lineWidth=Y.w,c.beginPath(),c.moveTo(Y.x,Y.y);let Le=Y.x,Xe=Math.max(2,Y.l/6|0);for(let et=1;et<=Xe;et++)Le+=(ye()-.5)*.8*h,c.lineTo(Le,Y.y+Y.l*et/Xe);c.stroke(),c.lineWidth=Y.w*.55,c.beginPath(),c.moveTo(Y.x,Y.y),c.lineTo(Le,Y.y+Y.l*.9),c.stroke(),c.beginPath(),c.ellipse(Le,Y.y+Y.l,Y.w*.72,Y.w*.95,0,0,7),c.fill(),c.globalAlpha=1},A=Y=>{if(Y.t==="d")M(Y);else for(let ye=0;ye<Y.p.length;ye+=2)_(Y,Y.p[ye],Y.p[ye+1],ye)},C=()=>{c.clearRect(0,0,i.width,i.height),u.forEach(Y=>{A(Y),Y.runs?.forEach(M)}),e.needsUpdate=!0},y=()=>{try{let Y=JSON.stringify(u);Y.length<25e5&&localStorage.setItem(h0,Y)}catch{}};try{u=JSON.parse(localStorage.getItem(h0)||"[]")||[],u.length&&C()}catch{u=[]}let w=Y=>{let ye=s.getBoundingClientRect();return v.set((Y.clientX-ye.left)/ye.width*2-1,-((Y.clientY-ye.top)/ye.height)*2+1),p.setFromCamera(v,n),p.intersectObject(t)[0]},F=Y=>Y&&Y.uv?[Y.uv.x*i.width,(1-Y.uv.y)*i.height]:null,S=new mt;S.visible=!1,l&&l.add(S);let I=new vn({color:m.color,roughness:.35});{let Y=new en({color:2105380,metalness:.7,roughness:.3,clearcoat:.6}),ye=new xe(new Bt(.033,.033,.19,24),Y);ye.rotation.z=Math.PI/2,S.add(ye);let Le=new xe(new Bt(.0335,.0335,.07,24),I);Le.rotation.z=Math.PI/2,Le.position.x=-.02,S.add(Le);let Xe=new xe(new bn(.033,20,12,0,Math.PI*2,0,Math.PI/2),new vn({color:12106948,metalness:1,roughness:.25}));Xe.rotation.z=Math.PI/2,Xe.position.x=.095,S.add(Xe);let et=new xe(new Bt(.009,.009,.018,12),new vn({color:15658734,roughness:.6}));et.rotation.z=Math.PI/2,et.position.x=.135,S.add(et)}let R=k();function k(){return 600}let N=new Float32Array(R*3),V=new Float32Array(R*3),J=new Float32Array(R),Z=new jt;Z.setAttribute("position",new In(N,3));let ve=new Pi({color:m.color,size:.008,transparent:!0,opacity:.6,depthWrite:!1,sizeAttenuation:!0}),j=new Vi(Z,ve);j.frustumCulled=!1,l&&l.add(j);let fe=0,de=new O(1,0,0),Se=new O,Pe=new O,pe=!1;function Ce(Y){if(!Y)return;Se.copy(Y.point),Pe.copy(n.position).sub(Se).normalize();let ye=Se.clone().addScaledVector(de,.17);ye.z+=.11,ye.y-=.07,S.position.lerp(ye,S.visible?.5:1),S.lookAt(Se),S.rotateY(-Math.PI/2),S.visible=!0}let Oe=null,Ne=0,Re=0,ze=(Y,ye)=>{if(Y=Math.round(Y),ye=Math.round(ye),Oe){let Le=Y-Oe[0],Xe=ye-Oe[1],et=Math.hypot(Le,Xe),Ge=Math.max(1,m.size*h*(d.cap==="chisel"?.09:.28));if(et<Ge){Ne+=0;return}let W=Math.ceil(et/Ge);for(let gt=1;gt<=W;gt++){let tt=Math.round(Oe[0]+Le*gt/W),ct=Math.round(Oe[1]+Xe*gt/W);d.p.push(tt,ct),_(d,tt,ct,d.p.length-2)}Ne=Math.max(0,Ne-et/(m.size*h)*.25)}else d.p.push(Y,ye),_(d,Y,ye,0);Oe=[Y,ye],e.needsUpdate=!0};s.addEventListener("pointerdown",Y=>{if(!f||Y.target!==s)return;let ye=w(Y),Le=F(ye);Le&&(s.setPointerCapture(Y.pointerId),Ce(ye),b=[],d={t:"s",cap:m.cap,c:m.color,r:m.size,f:m.flow,seed:Math.random()*1e9|0,p:[]},Oe=null,Ne=0,ze(Le[0],Le[1]),a&&a.rattle&&a.rattle(),a&&a.spray(!0),Y.preventDefault())}),s.addEventListener("pointermove",Y=>{if(!f){S.visible&&(S.visible=!1);return}let ye=w(Y);if(pe=!!ye,ye?Ce(ye):d||(S.visible=!1),!d)return;let Le=F(ye);Le&&ze(Le[0],Le[1]),Y.preventDefault()});let at=()=>{d&&(u.push(d),d=null,Oe=null,y(),o&&o(),a&&a.spray(!1))};s.addEventListener("pointerup",at),s.addEventListener("pointercancel",at);let qe=0,ut=Y=>{if(d&&Oe&&(Ne+=Y,qe+=Y,qe>.06&&(qe=0,d.p.push(Oe[0],Oe[1]),_(d,Oe[0],Oe[1],d.p.length-2),e.needsUpdate=!0),m.drips&&Ne>.55&&(Ne=.1,g.push({owner:d,x:Oe[0]+(Math.random()-.5)*m.size*h*.5,y:Oe[1]+m.size*h*.3,l:0,w:Math.max(2,m.size*h*(.1+Math.random()*.08)),c:m.color,sp:(40+Math.random()*50)*h,max:(70+Math.random()*220)*h}))),g=g.filter(ye=>{if(ye.l+=ye.sp*Y,c.fillStyle=ye.c,c.globalAlpha=.9,c.beginPath(),c.ellipse(ye.x,ye.y+ye.l,ye.w/2,ye.w*.6,0,0,7),c.fill(),c.globalAlpha=1,e.needsUpdate=!0,ye.sp*=Math.pow(.55,Y),ye.l>=ye.max||ye.sp<3*h){let Le={t:"d",c:ye.c,x:Math.round(ye.x),y:Math.round(ye.y),w:+ye.w.toFixed(1),l:Math.round(ye.l)};return(ye.owner.runs??=[]).push(Le),M(Le),y(),!1}return!0}),d&&S.visible){let ye=Pe.set(.14,0,0).applyMatrix4(S.matrixWorld).clone(),Le=Se.clone().sub(ye),Xe=Le.length();Le.normalize();for(let et=0;et<14;et++){let Ge=fe++%R;N[Ge*3]=ye.x,N[Ge*3+1]=ye.y,N[Ge*3+2]=ye.z;let W=Xe/(.09+Math.random()*.05),gt=.25;V[Ge*3]=(Le.x+(Math.random()-.5)*gt)*W,V[Ge*3+1]=(Le.y+(Math.random()-.5)*gt)*W,V[Ge*3+2]=(Le.z+(Math.random()-.5)*gt)*W,J[Ge]=.12+Math.random()*.1}}for(let ye=0;ye<R;ye++)J[ye]>0&&(J[ye]-=Y,N[ye*3]+=V[ye*3]*Y,N[ye*3+1]+=V[ye*3+1]*Y,N[ye*3+2]+=V[ye*3+2]*Y,N[ye*3]<-2.99&&(N[ye*3]=-2.99,V[ye*3]=0,V[ye*3+1]*=.2,V[ye*3+2]*=.2),J[ye]<=0&&(N[ye*3+1]=-99));Z.attributes.position.needsUpdate=!0};r.innerHTML=`<div class="ph"><button type="button" id="spFold" aria-expanded="true">\u2212 Tools</button><span>Hold still for drips</span></div>
   <div class="sw">${d0.map(Y=>`<button type="button" class="swc" data-c="${Y}" style="background:${Y}" aria-label="colour ${Y}"></button>`).join("")}<input type="color" id="spC" value="${m.color}" aria-label="custom colour"></div>
   <div class="row"><button id="spCap" type="button">Soft mist</button><button id="spRedo" type="button">Redo</button></div>
   <label>size <input type="range" id="spS" min="6" max="90" value="${m.size}" aria-label="cap size"></label><label>flow <input type="range" id="spF" min="20" max="100" value="${m.flow*100}" aria-label="flow"></label><label class="chk"><input type="checkbox" id="spD" checked> drips</label>
   <div class="row"><button type="button" id="spU">Undo</button><button type="button" id="spX">Clear wall</button><button type="button" id="spOk" class="pri">Done</button></div>`;let je=Y=>{m.color=Y,I.color.set(Y),ve.color.set(Y),r.querySelectorAll(".swc").forEach(ye=>ye.classList.toggle("on",ye.dataset.c===Y))};je(m.color),r.querySelectorAll(".swc").forEach(Y=>Y.onclick=()=>{je(Y.dataset.c),a&&a.rattle&&a.rattle()}),r.querySelector("#spC").oninput=Y=>je(Y.target.value),r.querySelector("#spS").oninput=Y=>m.size=+Y.target.value,r.querySelector("#spF").oninput=Y=>m.flow=Y.target.value/100,r.querySelector("#spD").onchange=Y=>m.drips=Y.target.checked,r.querySelector("#spFold").onclick=Y=>{let ye=Y.currentTarget.getAttribute("aria-expanded")==="true";Y.currentTarget.setAttribute("aria-expanded",String(!ye)),Y.currentTarget.textContent=ye?"+ Tools":"\u2212 Tools";for(let Le of r.querySelectorAll(":scope > :not(.ph), .ph span"))Le.style.display=ye?"none":""};let _e={soft:"Soft mist",solid:"Fat cap",chisel:"Chisel"};r.querySelector("#spCap").onclick=Y=>{m.cap={soft:"solid",solid:"chisel",chisel:"soft"}[m.cap],Y.currentTarget.textContent=_e[m.cap]};function se(){g=[],C(),y(),o?.()}function x(){if(d||!u.length)return;let Y=u.length-1;for(;Y>0&&u[Y].t==="d";)Y--;b.push(u.splice(Y)),se()}function Ee(){!d&&b.length&&(u.push(...b.pop()),se())}return r.querySelector("#spU").onclick=x,r.querySelector("#spRedo").onclick=Ee,window.addEventListener("keydown",Y=>{!f||!(Y.ctrlKey||Y.metaKey)||Y.key.toLowerCase()!=="z"||(Y.preventDefault(),Y.shiftKey?Ee():x())}),r.querySelector("#spX").onclick=()=>{u.length&&confirm("Wipe all the paint off the wall?")&&(b.push(u),u=[],se())},{tick:ut,set active(Y){f=Y,Y||(at(),S.visible=!1)},get active(){return f},get count(){return u.length},clear(){u=[],b=[],se()},st:m,sel:je}}An();var hf=.045,cf=30,ar=13,Gt=Math.PI,zo=Gt*2,ul=(i,e,t)=>Math.min(t,Math.max(e,i)),It=i=>i/hf,Ei=i=>{for(;i>Gt;)i-=zo;for(;i<-Gt;)i+=zo;return i},Zi=(i,e,t,n)=>i+(e-i)*(1-Math.exp(-t*n)),li={w:28,d:20},Yt={x:It(2.15),y:It(.652),z:It(.1)},Mt={x:7.4,z:2.6,R:4.2,F:1.4,H:2.7,half:5.4},df=[{x0:-14,x1:-9.8,z0:-9.6,z1:-.6,dir:1,R:3.6,H:3.2},{x0:10,x1:14,z0:-9.6,z1:-4,dir:-1,R:3.2,H:2.8}],Fh=[{x0:-5,z0:4.2,x1:-1.4,z1:7,h:1.05,grind:1,name:"funbox"},{x0:-6.5,z0:-8.8,x1:1.5,z1:-7.9,h:.8,grind:1,name:"ledge"},{x0:2.2,z0:-6.8,x1:8,z1:-5,h:.35,grind:1,name:"manual pad"}],Nh=[{x0:-7.4,x1:-5,z0:4.2,z1:7,h:1.05,dir:1},{x0:-1.4,x1:1,z0:4.2,z1:7,h:1.05,dir:-1},{x0:Mt.x-Mt.half-3.2,x1:Mt.x-Mt.half,z0:Mt.z-2.6,z1:Mt.z+2.6,h:Mt.H,dir:1},{x0:9.6,x1:12.6,z0:-3.2,z1:-.8,h:1.2,dir:-1,kick:1}],m0=[{pts:[[-8,-2.6,1],[-.5,-2.6,1]],name:"rail"},{pts:[[2.4,-9.2,.9],[8.4,-9.2,.9]],name:"rail"}],Uh=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?(e-i.x0)/(i.x1-i.x0):(i.x1-e)/(i.x1-i.x0);return i.h*(i.kick?Math.pow(n,1.5):n)},uf=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?i.x1-e:e-i.x0,s=i.x1-i.x0-i.R;if(n<=s)return i.H;let r=1-Math.min(1,(n-s)/i.R);return i.H*(1-Math.sqrt(Math.max(0,1-r*r)))};function g0(i){if(i<=Mt.F)return .25;let e=Math.min(1,(i-Mt.F)/(Mt.R-Mt.F));return .25+(Mt.H-.25)*(1-Math.sqrt(Math.max(0,1-e*e)))}function xM(i,e){let t=0;if(Math.abs(i-Mt.x)<Mt.half&&Math.abs(e-Mt.z)<Mt.half){let n=Math.hypot(i-Mt.x,e-Mt.z);t=n<Mt.R?g0(n):Mt.H}for(let n of Fh)i>n.x0&&i<n.x1&&e>n.z0&&e<n.z1&&(t=Math.max(t,n.h));for(let n of Nh){let s=Uh(n,i,e);s!=null&&(t=Math.max(t,s))}for(let n of df){let s=uf(n,i,e);s!=null&&(t=Math.max(t,s))}return t}var Dh={x0:It(-2.96),x1:It(2.96),z0:It(-2.47),z1:It(1.96)},Cn={x0:It(-.3),x1:It(1.43),z0:It(.02),z1:It(.2)},Pt={x0:It(-.6),x1:It(.6),z0:It(1.7),z1:It(1.96),R:3.6,H:3.4},ci={x0:It(-1.95),x1:It(-1.75),z0:It(.2),z1:It(.42),h:2.2},mn={x0:It(-.25),x1:It(.2),z0:It(.95),z1:It(1.05),h:1.1},Ui={x0:It(2.15-.725),x1:It(2.15+.725),z0:It(.1-.56),z1:It(.1+.56),h:Yt.y},vM=[[-.93,-2.48,-.87,-1.72,.76],[.87,-2.48,.93,-1.72,.76],[-.9,-2.46,-.44,-1.74,.76],[.52,-2.38,.72,-1.92,.46],[-.3,-2.34,0,-2.16,.12],[.2,-1.25,.3,-1.15,.5],[.95,-2.35,1.25,-2.05,.45],[-1.7,-2.3,-1.3,-2,.38],[-2,-2.5,-1.5,-2.1,.8],[-2.8,-.3,-2.4,.1,.45],[-2.85,-1.15,-2.5,-.75,.25],[1.4,.5,1.47,.57,.62],[2.83,.5,2.9,.57,.62],[1.4,-.4,1.47,-.33,.62],[2.83,-.4,2.9,-.33,.62],[1.66,-2.47,1.78,-2.33,.84]].map(([i,e,t,n,s])=>({x0:It(i),z0:It(e),x1:It(t),z1:It(n),h:It(s)})),dl=[{f:(i,e)=>0},{over:1,f:(i,e)=>i>Ui.x0&&i<Ui.x1&&e>Ui.z0&&e<Ui.z1?Yt.y+(Math.abs(i-Yt.x)<li.w/2&&Math.abs(e-Yt.z)<li.d/2?xM(i-Yt.x,e-Yt.z):0):null},{f:(i,e)=>i>Cn.x0&&i<Cn.x1&&e>Cn.z0&&e<Cn.z1?Yt.y*(i-Cn.x0)/(Cn.x1-Cn.x0):null},{f:(i,e)=>{if(i<Pt.x0||i>Pt.x1||e<Pt.z0||e>Pt.z1)return null;let t=Pt.z1-e,n=Pt.z1-Pt.z0-Pt.R;if(t<=n)return Pt.H;let s=1-Math.min(1,(t-n)/Pt.R);return Pt.H*(1-Math.sqrt(Math.max(0,1-s*s)))}},{f:(i,e)=>i>ci.x0&&i<ci.x1&&e>ci.z0&&e<ci.z1?ci.h*Math.pow((i-ci.x0)/(ci.x1-ci.x0),1.4):null},{f:(i,e)=>i>mn.x0&&i<mn.x1&&e>mn.z0&&e<mn.z1?mn.h:null}];function yM(){let i=[],e=(n,s,r)=>i.push({pts:n,name:s,closed:!!r}),t=(n,s,r)=>[n+Yt.x,s+Yt.z,r+Yt.y];for(let n of m0)e(n.pts.map(s=>t(...s)),n.name);for(let n of Fh)n.grind&&(e([t(n.x0,n.z0,n.h),t(n.x1,n.z0,n.h)],n.name),e([t(n.x0,n.z1,n.h),t(n.x1,n.z1,n.h)],n.name),e([t(n.x0,n.z0,n.h),t(n.x0,n.z1,n.h)],n.name),e([t(n.x1,n.z0,n.h),t(n.x1,n.z1,n.h)],n.name));{let s=[];for(let r=0;r<36;r++){let o=r/36*zo;s.push(t(Mt.x+Math.cos(o)*Mt.R,Mt.z+Math.sin(o)*Mt.R,Mt.H))}e(s,"bowl coping",!0)}for(let n of df){let s=n.dir>0?n.x0+(n.x1-n.x0-n.R)*0+(n.x1-n.x0)-(n.x1-n.x0)+n.x0+(n.x1-n.x0)-(n.x1-n.x0):0,r=n.dir>0?n.x0+(n.x1-n.x0-n.R):n.x1-(n.x1-n.x0-n.R);e([t(r,n.z0,n.H),t(r,n.z1,n.H)],"coping")}return e([[Pt.x0,Pt.z0+(Pt.z1-Pt.z0-Pt.R),Pt.H],[Pt.x1,Pt.z0+(Pt.z1-Pt.z0-Pt.R),Pt.H]],"coping"),e([[Ui.x0,Ui.z0,Yt.y],[Ui.x1,Ui.z0,Yt.y],[Ui.x1,Ui.z1,Yt.y],[Ui.x0,Ui.z1,Yt.y]],"table edge",!0),e([[mn.x0,mn.z0,mn.h],[mn.x1,mn.z0,mn.h]],"book ledge"),e([[mn.x0,mn.z1,mn.h],[mn.x1,mn.z1,mn.h]],"book ledge"),e([[It(-1.5),It(-.35),1.05],[It(-.55),It(-.35),1.05]],"floor rail"),e([[Cn.x0+2,Cn.z0,0],[Cn.x1,Cn.z0,Yt.y]],"plank edge"),i}var p0=yM(),_M=[["N",It(.3),It(-.75),2.2],["0",It(0),It(-2.15),1.4],["I",Yt.x+Mt.x,Yt.z+Mt.z,Yt.y+Mt.H+3.4],["S",It(0),It(1.72),Pt.H+3],["E",It(.92),It(.11),Yt.y*.5+3.2]],MM={none:["kickflip",1,0,250,.36],left:["kickflip",1,0,250,.36],right:["heelflip",-1,0,260,.36],up:["tre flip",1,1,420,.46],down:["varial kickflip",1,.5,330,.42]},SM={none:["indy",90],left:["melon",100],right:["indy",90],up:["nosegrab",110],down:["tailgrab",110]};function x0(i,{table:e,mobile:t,sfx:n,onTrick:s,onCombo:r,onLetter:o,onSecret:a}){let l=new mt;l.scale.setScalar(hf),i.add(l);let c=new mt;c.position.set(Yt.x,Yt.y,Yt.z),l.add(c);let h=(E,D=.8,H=0)=>new vn({color:E,roughness:D,metalness:H}),u=h(10131086,.92),d=h(8223348,.92),f=h(13041408,.7),g=h(12633290,.3,.9),b=h(2105896,.9),m=h(13214314,.7),p=h(11043406,.75),v=(E,D,H=c)=>{let ce=new xe(E,D);return ce.castShadow=ce.receiveShadow=!0,H.add(ce),ce},_=(E,D,H,ce,he,ie,we,De=c)=>{let ue=v(new _t(E,D,H),ce,De);return ue.position.set(he,ie,we),ue},M=(E,D,H,ce,he,ie,we,De,ue=c,Ve=0,Ze=0,Tt=0)=>{let Ft=new $t(D-E,ce-H,he,ie);Ft.rotateX(-Gt/2),Ft.translate((E+D)/2,0,(H+ce)/2);let un=Ft.attributes.position;for(let be=0;be<un.count;be++){let Ke=we(un.getX(be),un.getZ(be));un.setY(be,Ke??-.01)}Ft.computeVertexNormals();let $=v(Ft,De,ue);return $.position.set(Ve,Ze,Tt),$},A=document.createElement("canvas");A.width=A.height=1024;{let E=A.getContext("2d");E.fillStyle="#8b877f",E.fillRect(0,0,1024,1024);for(let D=0;D<3e4;D++){let H=90+Math.random()*90|0;E.fillStyle=`rgba(${H},${H},${H-6},.1)`,E.fillRect(Math.random()*1024,Math.random()*1024,2,2)}E.strokeStyle="rgba(40,40,40,.35)",E.lineWidth=2;for(let D=0;D<1024;D+=128)E.beginPath(),E.moveTo(D,0),E.lineTo(D,1024),E.stroke(),E.beginPath(),E.moveTo(0,D),E.lineTo(1024,D),E.stroke();E.fillStyle="rgba(198,255,0,.55)",E.font="900 110px Arial Black,Arial",E.fillText("n0ise",90,960);for(let D=0;D<14;D++)E.fillStyle=`rgba(0,0,0,${.05+Math.random()*.08})`,E.beginPath(),E.ellipse(Math.random()*1024,Math.random()*1024,20+Math.random()*60,10+Math.random()*30,Math.random()*3,0,7),E.fill()}let C=new di(A);C.colorSpace=an,C.anisotropy=8;let y=h(16777215,.92);y.map=C;let w=new xe(new $t(li.w,li.d),y);w.rotation.x=-Gt/2,w.receiveShadow=!0,c.add(w),_(li.w+.8,.9,li.d+.8,b,0,-.46,0).castShadow=!1,M(Mt.x-Mt.half,Mt.x+Mt.half,Mt.z-Mt.half,Mt.z+Mt.half,72,72,(E,D)=>{let H=Math.hypot(E-Mt.x,D-Mt.z);return H<Mt.R?g0(H):Mt.H},u),[[0,-1],[0,1],[-1,0],[1,0]].forEach(([E,D])=>_(E?.06:Mt.half*2,Mt.H,D?.06:Mt.half*2,d,Mt.x+E*Mt.half,Mt.H/2,Mt.z+D*Mt.half));{let E=new xe(new Ps(Mt.R,.09,8,72),g);E.rotation.x=Gt/2,E.position.set(Mt.x,Mt.H,Mt.z),E.castShadow=!0,c.add(E)}for(let E of df){M(E.x0,E.x1,E.z0,E.z1,40,8,(ce,he)=>uf(E,ce,he),m);let D=E.dir>0?E.x0+(E.x1-E.x0-E.R):E.x1-(E.x1-E.x0-E.R),H=v(new Bt(.09,.09,E.z1-E.z0,10),g);H.rotation.x=Gt/2,H.position.set(D,E.H,(E.z0+E.z1)/2),_(.06,E.H,E.z1-E.z0,p,E.dir>0?E.x0:E.x1,E.H/2,(E.z0+E.z1)/2),[E.z0,E.z1].forEach(ce=>{let he=new Xi;he.moveTo(0,0);for(let De=0;De<=24;De++){let ue=E.x0+(E.x1-E.x0)*De/24;he.lineTo(ue,uf(E,ue,(E.z0+E.z1)/2)||0)}he.lineTo(E.x1,0);let ie=new mo(he),we=v(ie,p);we.position.z=ce,we.material=p,we.material.side=Tn})}for(let E of Fh)_(E.x1-E.x0,E.h,E.z1-E.z0,E.name==="funbox"?m:d,(E.x0+E.x1)/2,E.h/2,(E.z0+E.z1)/2),[[E.x0,E.z0,E.x1,E.z0],[E.x0,E.z1,E.x1,E.z1]].forEach(([D,H,ce])=>{v(new _t(ce-D+.05,.06,.08),g).position.set((D+ce)/2,E.h,H)});for(let E of Nh)M(E.x0,E.x1,E.z0,E.z1,16,4,(D,H)=>Uh(E,Math.min(E.x1-.001,Math.max(E.x0+.001,D)),Math.min(E.z1-.001,Math.max(E.z0+.001,H))),E.kick?m:f);for(let E of m0){let[D,H]=E.pts,ce=Math.hypot(H[0]-D[0],H[1]-D[1]),he=v(new Bt(.07,.07,ce,10),g);he.rotation.z=Gt/2,he.rotation.y=-Math.atan2(H[1]-D[1],H[0]-D[0]),he.position.set((D[0]+H[0])/2,D[2],(D[1]+H[1])/2);for(let ie of[.05,.95])_(.12,D[2],.12,g,D[0]+(H[0]-D[0])*ie,D[2]/2,D[1]+(H[1]-D[1])*ie)}[[0,-li.d/2-.15,li.w,.3],[0,li.d/2+.15,li.w,.3],[-li.w/2-.15,0,.3,li.d],[li.w/2+.15,0,.3,li.d]].forEach(([E,D,H,ce])=>_(H,.4,ce,d,E,.2,D)),_(.12,3.4,.12,g,-12.5,1.7,8.5);let F=new xe(new bn(.25,12,8),new Wt({color:new nt(16767392).multiplyScalar(2.5)}));F.position.set(-12.5,3.5,8.5),c.add(F),_(.3,1.6,.3,h(5913122),12.5,.8,8);{let E=new xe(new Mr(1.6,1),h(3107386,.9));E.position.set(12.5,2.6,8),E.castShadow=!0,c.add(E)}{let E=_(Cn.x1-Cn.x0+.6,.35,Cn.z1-Cn.z0,m,0,0,0,l),D=Math.hypot(Cn.x1-Cn.x0,Yt.y),H=Math.atan2(Yt.y,Cn.x1-Cn.x0);E.geometry=new _t(D+.4,.35,Cn.z1-Cn.z0),E.rotation.z=H,E.position.set((Cn.x0+Cn.x1)/2,Yt.y/2-.18,(Cn.z0+Cn.z1)/2)}M(Pt.x0,Pt.x1,Pt.z0,Pt.z1,10,30,(E,D)=>dl[3].f(E,D),m,l);{let E=v(new Bt(.09,.09,Pt.x1-Pt.x0,10),g,l);E.rotation.z=Gt/2,E.position.set((Pt.x0+Pt.x1)/2,Pt.H,Pt.z0+(Pt.z1-Pt.z0-Pt.R))}[Pt.x0,Pt.x1].forEach(E=>{let D=new Xi;D.moveTo(Pt.z0,0);for(let ce=0;ce<=24;ce++){let he=Pt.z0+(Pt.z1-Pt.z0)*ce/24;D.lineTo(he,dl[3].f((Pt.x0+Pt.x1)/2,Math.min(Pt.z1-.001,he))||0)}D.lineTo(Pt.z1,0);let H=v(new mo(D),p,l);H.material.side=Tn,H.rotation.y=-Gt/2,H.position.x=E}),M(ci.x0,ci.x1,ci.z0,ci.z1,10,2,(E,D)=>dl[4].f(Math.min(ci.x1-.001,Math.max(ci.x0+.001,E)),Math.min(ci.z1-.001,Math.max(ci.z0+.001,D))),m,l);{let E=[8003364,2046554,14208952,2763306];for(let D=0;D<3;D++){let H=_(mn.x1-mn.x0-D*.6,mn.h/3,mn.z1-mn.z0-D*.2,h(E[D],.7),(mn.x0+mn.x1)/2+D*.2,mn.h/6+D*mn.h/3,(mn.z0+mn.z1)/2,l);H.rotation.y=(D-1)*.01}}{let E=p0.find(he=>he.name==="floor rail"),[D,H]=E.pts,ce=v(new Bt(.08,.08,H[0]-D[0],10),g,l);ce.rotation.z=Gt/2,ce.position.set((D[0]+H[0])/2,D[2],D[1]);for(let he of[.06,.94])_(.12,D[2],.12,g,D[0]+(H[0]-D[0])*he,D[2]/2,D[1],l)}let S=l.children.filter(E=>E!==c),I=_M.map(([E,D,H,ce])=>{let he=document.createElement("canvas");he.width=he.height=128;let ie=he.getContext("2d");ie.fillStyle="#c6ff00",ie.font="900 110px Arial Black,Arial",ie.textAlign="center",ie.fillText(E,64,104);let we=new di(he);we.colorSpace=an;let De=new ns(new Gi({map:we,transparent:!0,depthWrite:!1}));return De.scale.setScalar(2.2),De.position.set(D,ce,H),De.visible=!1,l.add(De),{ch:E,m:De,got:!1}}),R=new mt;l.add(R);let k=new mt;R.add(k);let N=new mt;k.add(N);{let E=new Xi,D=1.05,H=.3;E.moveTo(-D+H,-H),E.lineTo(D-H,-H),E.absarc(D-H,0,H,-Gt/2,Gt/2),E.lineTo(-D+H,H),E.absarc(-D+H,0,H,Gt/2,Gt*1.5);let ce=new _r(E,{depth:.08,bevelEnabled:!1,curveSegments:10});ce.rotateX(Gt/2),ce.translate(0,.42,0);let he=v(ce,[h(1315860,.95),h(15261904,.55)],N);he.position.y=0;let ie=h(12106948,.35,.9);for(let we of[-.62,.62]){_(.14,.12,.5,ie,we,.3,0,N);for(let De of[-.27,.27]){let ue=v(new Bt(.15,.15,.13,14),h(15920344,.5),N);ue.rotation.x=Gt/2,ue.position.set(we,.17,De)}}}let V=new mt;k.add(V),V.position.y=.5;let J=h(13146746,.7),Z=h(1908518,.85),ve=h(7038037,.9),j=h(16052714,.6),fe=h(13041408,.6),de=(E,D,H)=>{let ce=new mt,he=v(new _t(D,E,D),H,ce);return he.position.y=-E/2,ce},Se=new mt;Se.position.y=.82,V.add(Se);let Pe=[0,1].map(E=>{let D=de(.42,.2,ve),H=de(.42,.18,ve);D.position.set(E?.38:-.38,0,0),H.position.y=-.42,D.add(H);let ce=_(.34,.12,.2,j,.05,-.43,0,H);return Se.add(D),{th:D,sh:H}}),pe=new mt;Se.add(pe),_(.5,.62,.32,Z,0,.33,0,pe);let Ce=new mt;Ce.position.y=.78,pe.add(Ce),v(new bn(.2,14,12),J,Ce);{let E=v(new bn(.215,14,8,0,zo,0,Gt/2),fe,Ce);E.position.y=.03;let D=_(.22,.03,.2,fe,.14,.05,0,Ce)}let Oe=[0,1].map(E=>{let D=de(.32,.13,Z),H=de(.3,.11,J);return D.position.set(0,.58,E?.24:-.24),H.position.y=-.32,D.add(H),pe.add(D),{u:D,f:H}}),Ne=80,Re=new Float32Array(Ne*3),ze=new Float32Array(Ne*3),at=new Float32Array(Ne),qe=new jt;qe.setAttribute("position",new In(Re,3));let ut=new Vi(qe,new Pi({color:16760928,size:.1,transparent:!0,depthWrite:!1,blending:Vn}));ut.frustumCulled=!1,l.add(ut);let je=0,_e=(E,D,H,ce=1)=>{let he=je++%Ne;Re.set([E,D,H],he*3),ze.set([(Math.random()-.5)*4*ce,Math.random()*3.5*ce,(Math.random()-.5)*4*ce],he*3),at[he]=.3+Math.random()*.2},se=new xe(new ss(1,20),new Wt({color:0,transparent:!0,opacity:.35,depthWrite:!1}));se.rotation.x=-Gt/2,se.scale.set(1.3,.5,1),l.add(se);let x={x:0,y:0,z:0,h:0,vh:0,carve:0,push:0,kick:0,sp:0,vy:0,air:!1,crouch:0,charge:0,jumpHeld:!1,airT:0,flip:null,flipT:0,grab:null,grabT:0,spin:0,spinV:0,manual:null,grind:null,bail:0,fakie:!1,pitch:0,roll:0,vert:!1,slopeVy:0,landT:0,snap:0,bal:0,push:0,ground:0,mode:"park",coasting:0},Ee={list:[],base:0,mult:0,open:!1,end:0},Y=0,ye=0,Le=(E,D)=>s&&s(E,D);function Xe(E,D){Ee.open=!0;let H=Ee.list[Ee.list.length-1];H&&H.n===E?H.k++:Ee.list.push({n:E,k:1}),Ee.base+=D,Ee.mult++,Ee.end=0,Ge()}let et=()=>Ee.list.map(E=>E.n+(E.k>1?" \xD7"+E.k:"")).join(" + ");function Ge(){r&&r({text:et(),base:Math.round(Ee.base),mult:Ee.mult,score:Y,bal:x.grind||x.manual?x.bal:null})}function W(){if(!Ee.open)return;let E=Math.round(Ee.base*Math.max(1,Ee.mult));Y+=E,ye=Math.max(ye,E),Le(`${et()}`,`+${E.toLocaleString()}`),Ee.list=[],Ee.base=0,Ee.mult=0,Ee.open=!1,r&&r({text:"",base:0,mult:0,score:Y,bal:null})}function gt(E){x.bail>0||(x.bail=1.4,Ee.list=[],Ee.base=0,Ee.mult=0,Ee.open=!1,x.grind=null,x.manual=null,x.flip=null,x.grab=null,x.sp*=.25,n&&n.bail&&n.bail(),n&&n.grind&&n.grind(!1),Le(E||"bail",""),r&&r({text:"",base:0,mult:0,score:Y,bal:null}),oe.rumble&&oe.rumble(.9,.35))}let tt=.55;function ct(E,D,H,ce=tt){let he=-1e9;for(let ie of dl){let we=ie.f(E,D);we!=null&&we<=H+ce&&we>he&&(he=we)}return he}function Te(E,D,H,ce,he){for(let ie of dl){if(ie.over){let De=ie.f(E,D),ue=ie.f(ce,he);if(De!=null&&ue==null&&H<De-.25&&H>De-3)return!0;continue}let we=ie.f(E,D);if(we!=null&&we>H+tt+.15&&!(ie.f(ce,he)!=null&&ie.f(ce,he)>H-tt))return!0}for(let ie of vM)if(E>ie.x0-.4&&E<ie.x1+.4&&D>ie.z0-.4&&D<ie.z1+.4&&H<ie.h-.2&&H+1.8>0)return!0;if(Math.abs(E-Yt.x)<li.w/2&&Math.abs(D-Yt.z)<li.d/2&&H>Yt.y-1){let ie=E-Yt.x,we=D-Yt.z,De=ce-Yt.x,ue=he-Yt.z;for(let Ze of Fh)if(ie>Ze.x0&&ie<Ze.x1&&we>Ze.z0&&we<Ze.z1&&!(De>Ze.x0&&De<Ze.x1&&ue>Ze.z0&&ue<Ze.z1)&&H<Yt.y+Ze.h-.25&&!Nh.some(Tt=>Uh(Tt,De,ue)!=null))return!0;let Ve=(Ze,Tt)=>Math.abs(Ze-Mt.x)<Mt.half&&Math.abs(Tt-Mt.z)<Mt.half;if(Ve(ie,we)&&!Ve(De,ue)&&H<Yt.y+Mt.H-.25&&!Nh.some(Ze=>Uh(Ze,De,ue)!=null))return!0}return E<Dh.x0||E>Dh.x1||D<Dh.z0||D>Dh.z1}let wt=(E,D,H)=>{let he=ct(E,D,H,tt+1.5),ie=(we,De)=>{let ue=ct(we,De,he,1.2);return ue<-1e8?he:ue};return[(ie(E+.12,D)-ie(E-.12,D))/(2*.12),(ie(E,D+.12)-ie(E,D-.12))/(2*.12)]},it=!1;function $e(E,D){if(E=Math.min(E,.033),x.bail>0){if(x.bail-=E,x.sp*=Math.pow(.2,E),x.x+=Math.cos(x.h)*x.sp*E,x.z+=Math.sin(x.h)*x.sp*E,x.air){x.vy-=cf*E,x.y+=x.vy*E;let ie=ct(x.x,x.z,x.y);x.y<=ie&&(x.y=ie,x.air=!1,x.vy=0)}x.bail<=0&&(x.air=!1,x.crouch=0,x.flip=null,x.spin=0,x.y=ct(x.x,x.z,x.y+.5)),te(E),U(E);return}let H=ul(D.steer||0,-1,1),ce=!!D.jump;ce&&!it&&(x.jumpHeld=!0,x.charge=0),x.jumpHeld&&(x.charge=Math.min(.35,x.charge+E),x.crouch=Zi(x.crouch,1,14,E));let he=it&&!ce&&x.jumpHeld;if(it=ce,he&&(x.jumpHeld=!1),x.grind){Fe(E,D,he,H),te(E),U(E);return}if(x.air?ae(E,D,H):B(E,D,H,he),x.mode==="free"){for(let ie of I)if(!ie.got&&ie.m.visible&&Math.hypot(x.x-ie.m.position.x,x.y+1-ie.m.position.y,x.z-ie.m.position.z)<1.8){ie.got=!0,ie.m.visible=!1,n&&n.secret&&n.secret();let we=I.filter(De=>De.got).length;o&&o(ie.ch,we,I.length),we===I.length&&a&&a("letters")}}x.mode==="free"&&x.y>Yt.y-.5&&x.fromFloor&&!x.air&&(x.fromFloor=!1,a&&a("tabletop")),x.y<1&&!x.air&&(x.fromFloor=!0),Ee.open&&!x.air&&!x.grind&&!x.manual&&(Ee.end+=E,Ee.end>.5&&W()),te(E),U(E)}function B(E,D,H,ce){let[he,ie]=wt(x.x,x.z,x.y),we=Math.cos(x.h),De=Math.sin(x.h),ue=he*we+ie*De,Ve=-he*De+ie*we;x.carve=Zi(x.carve,H,H?10:15,E);let Ze=ul(x.sp/ar,0,1);if(x.h+=x.carve*(2.95-1.28*Ze)*(x.manual?.6:1)*E,D.push>0&&!x.manual&&!x.jumpHeld&&x.sp<ar){x.push=(x.push+E*(1.55+.55*Ze))%1;let Ye=Math.sin(Gt*Math.min(1,x.push/.58));x.sp+=((1-Ze)*29+2+Math.max(0,ue)*12)*Ye*E*D.push}else x.push=0,D.push<0?x.sp=Math.max(0,x.sp-16*E*-D.push):x.sp-=Math.sign(x.sp)*Math.min(Math.abs(x.sp),(.045*Math.abs(x.sp)+.27)*E);x.sp*=Math.exp(-.08*x.carve*x.carve*E);let Tt=Math.atan(ue);if(x.sp+=-cf*.6*Math.sin(Tt)*E,x.sp=ul(x.sp,-ar*.7,ar*1.6),x.sp<-.4&&(x.h=Ei(x.h+Gt),x.sp=-x.sp,x.fakie=!x.fakie),x.pitch=Zi(x.pitch,Tt,20,E),x.roll=Zi(x.roll,Math.atan(Ve),20,E),ue>3.2&&x.sp>1){x.vSpeed=x.sp,T(x.sp*Math.sin(Tt)*1.02,1.1,!0);return}if(ce){let Ye=8.2+x.charge*10;T(Ye+Math.max(0,x.sp*Math.sin(Tt))*.9,x.sp*Math.cos(Tt),!1),x.charge=0,n&&n.pop&&n.pop(),x.vert||Xe(x.fakie?"nollie":"ollie",40);return}x.crouch=x.jumpHeld?x.crouch:Zi(x.crouch,Math.max(0,.25-x.sp*.01),6,E),D.manual&&!x.manual&&x.sp>2&&(x.manual={t:0,nose:D.dir==="up"},x.bal=(Math.random()-.5)*.2,n&&n.click&&n.click()),x.manual&&(D.manual?(x.manual.t+=E,x.bal+=(x.bal*1.8+(Math.random()-.5)*1.2)*E+(D.balance||0)*2.6*E,Ee.end=0,Ge(),Math.abs(x.bal)>1&&(x.manual=null,gt("lost the manual"))):(x.manual.t>.3&&Xe(x.manual.nose?"nose manual":"manual",Math.round(x.manual.t*80)),x.manual=null));let Ft=x.sp*Math.cos(Tt),un=x.x+Math.cos(x.h)*Ft*E,$=x.z+Math.sin(x.h)*Ft*E;Te(un,$,x.y,x.x,x.z)?(Te(un,x.z,x.y,x.x,x.z)?Te(x.x,$,x.y,x.x,x.z)||(x.z=$):(x.x=un,x.h=Math.atan2(0,Math.cos(x.h))||x.h),x.sp>6&&(n&&n.bump&&n.bump(),oe.rumble&&oe.rumble(.4,.1)),x.sp*=.55,x.h=Ei(x.h+Gt*.08*(Math.random()<.5?-1:1))):(x.x=un,x.z=$);let be=x.y,Ke=ct(x.x,x.z,x.y,tt+Math.abs(ue)*Ft*E*1.6);if(x.slopeVy=(Ke-be)/Math.max(E,1e-4),be-Ke>.12+Math.abs(Ft)*E*.5){x.air=!0,x.airT=0,x.vy=Math.max(Math.min(x.lastSlopeVy||0,14),-2),x.vh=x.h,x.flip=null,x.grab=null,x.spin=0,x.vert=!1,x.manual=null,x.y=be,x.startY=be,x.vy>2&&!x.fakie&&Xe("air",30);return}x.y=Ke,x.lastSlopeVy=x.slopeVy,x.vh=x.h}function T(E,D,H){x.air=!0,x.airT=0,x.vy=E,x.vh=x.h,x.vert=H,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.manual=null,x.startY=x.y,x.crouch=.2,H&&(x.launchH=x.h,x.vh=Ei(x.h+Gt)),x.sp=D}function ae(E,D,H){if(x.airT+=E,D.flip&&!x.flip&&!x.grab&&x.airT<1.5){let Ze=MM[D.dir||"none"];x.flip={name:Ze[0],sx:Ze[1],sy:Ze[2],pts:Ze[3],dur:Ze[4],t:0},n&&n.pop&&n.pop()}if(x.flip&&x.flip.t<1&&(x.flip.t+=E/x.flip.dur,x.flip.t>=1&&(x.flip.t=1,Xe(x.fakie?"fakie "+x.flip.name:x.flip.name,x.flip.pts),x.flip.done=1)),D.grab&&!x.flip&&!x.grab){let Ze=SM[D.dir||"none"];x.grab={name:Ze[0],pts:Ze[1],t:0}}x.grab&&(x.grab.t+=E,D.grab||(x.grab.t>.2&&Xe(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null));let ce=(H+(D.spin||0))*7.5;x.spinV=Zi(x.spinV,ce,10,E),x.h=Ei(x.h+x.spinV*E),x.spin+=x.spinV*E,x.vert&&Math.abs(H)+Math.abs(D.spin||0)<.1&&(x.h=Ei(x.h+Ei(x.vh-x.h)*Math.min(1,E*3.2))),x.pitch=Zi(x.pitch,0,6,E),x.roll=Zi(x.roll,0,6,E),x.vy-=cf*E;let he=x.y+x.vy*E,ie=Math.cos(x.vh)*x.sp*E,we=Math.sin(x.vh)*x.sp*E,De=x.x+(x.vert?-Math.cos(x.vh)*0:0)+ie,ue=x.z+we;if(x.vert&&(De=x.x+Math.cos(x.vh)*x.sp*E,ue=x.z+Math.sin(x.vh)*x.sp*E),Te(De,ue,he,x.x,x.z)&&!x.vert&&(x.sp*=.3,De=x.x,ue=x.z),x.x=De,x.z=ue,x.vy<4&&x.airT>.08&&Me(D))return;let Ve=ct(x.x,x.z,x.y,.3);he<=Ve&&x.vy<=0?(x.y=Ve,Ie(D)):x.y=he}function Ie(E){let D=-x.vy,H=Ei(x.h-x.vh),ce=Math.abs(H);x.flip&&!x.flip.done&&x.flip.t>=.7&&(x.flip.t=1,Xe(x.fakie?"fakie "+x.flip.name:x.flip.name,Math.round(x.flip.pts*.8)));let he=x.flip&&x.flip.t<.7,ie=!!x.grab;if(he){gt("landed on the board"),x.air=!1,x.vy=0;return}if(ce>.85&&ce<Gt-.85){gt("sideways"),x.air=!1,x.vy=0;return}let we=ce>=Gt-.85,De=Math.round(Math.abs(x.spin)/Gt);if(De>=1&&!x.vert&&Xe((we?x.fakie?"":"fakie ":"")+De*180+(x.spin>0?" fs":" bs"),De*120),x.vert){let Tt=Math.round(Math.abs(Ei(x.h-x.launchH))/Gt)*180;Xe(Tt>=360?`${Tt} on vert`:"vert air",Math.round(60+x.airT*140))}ie&&(Xe(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null),we&&!x.vert&&(x.fakie=!x.fakie),x.h=x.vert?x.h:we?Ei(x.vh+Gt):x.vh,we&&!x.vert&&(x.h=x.vh,x.fakie=x.fakie);let[ue,Ve]=wt(x.x,x.z,x.y),Ze=Math.hypot(ue,Ve);if(x.vert)x.h=Ei(x.launchH+Gt),x.sp=Math.min(ar*1.5,Math.max(x.vSpeed*.92,D));else if(Ze>.4){let Tt=-ue/Ze,Ft=-Ve/Ze;x.h=Math.atan2(Ft,Tt),x.sp=Math.max(x.sp,Math.min(ar*1.5,D*.95))}x.air=!1,x.vy=0,x.vert=!1,x.flip=null,x.spin=0,x.spinV=0,x.crouch=Math.min(1,.4+D*.04),x.landT=.25,D>20&&Xe("big drop",Math.round(D*8)),Ee.end=0,n&&n.land&&n.land(),oe.rumble&&oe.rumble(Math.min(1,.2+D*.03),.12),E.manual&&x.sp>2&&(x.manual={t:0,nose:E.dir==="up"},x.bal=0)}function Me(E){for(let D of p0){let H=D.pts.length,ce=D.closed?H:H-1;for(let he=0;he<ce;he++){let ie=D.pts[he],we=D.pts[(he+1)%H],De=we[0]-ie[0],ue=we[1]-ie[1],Ve=De*De+ue*ue;if(!Ve)continue;let Ze=ul(((x.x-ie[0])*De+(x.z-ie[1])*ue)/Ve,0,1),Tt=ie[0]+De*Ze,Ft=ie[1]+ue*Ze,un=ie[2]+(we[2]-ie[2])*Ze;if(Math.hypot(x.x-Tt,x.z-Ft)>.75||x.y<un-.5||x.y>un+.9||!D.closed&&(Ze<=0&&he===0||Ze>=1&&he===ce-1))continue;let be=Math.atan2(ue,De),Ke=Math.abs(Ei(be-x.vh)),Ye=Math.min(Ke,Gt-Ke),St;if(Ye<.75)St=E.dir==="up"?"nosegrind":E.dir==="down"?"5-0":E.dir==="left"?"crooked":E.dir==="right"?"smith":"50-50";else if(Ye>1.05)St=E.dir==="up"?"noseslide":E.dir==="down"?"tailslide":"boardslide";else continue;let xt=Ke<Gt/2?1:-1,bt=Ye>1.05;x.grind={r:D,k:he,t:Ze,dir:xt,type:St,slide:bt,time:0,name:D.name},x.air=!1,x.vy=0,x.snap=1,x.sx=x.x,x.sy=x.y,x.sz=x.z,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.vert=!1,x.sp=Math.max(x.sp,bt?5:6),x.bal=(Math.random()-.5)*.3,n&&n.land&&n.land(),n&&n.grind&&n.grind(!0),oe.rumble&&oe.rumble(.5,.08);for(let pt=0;pt<10;pt++)_e(Tt,un+.1,Ft,1.4);return!0}}return!1}function Fe(E,D,H,ce){let he=x.grind,ie=he.r,we=ie.pts.length,De=ie.closed?we:we-1,ue=ie.pts[he.k],Ve=ie.pts[(he.k+1)%we],Ze=Math.hypot(Ve[0]-ue[0],Ve[1]-ue[1]);for(he.t+=he.dir*x.sp*E/Ze,he.time+=E,x.sp=Math.max(4,x.sp-(he.slide?1.6:.8)*E);he.t>1||he.t<0;)if(he.t>1)if(he.k<De-1||ie.closed)he.k=(he.k+1)%De,he.t=(he.t-1)*Ze,ue=ie.pts[he.k],Ve=ie.pts[(he.k+1)%we],Ze=Math.hypot(Ve[0]-ue[0],Ve[1]-ue[1]),he.t/=Ze;else{q(!1);return}else if(he.k>0||ie.closed){he.k=(he.k-1+De)%De,ue=ie.pts[he.k],Ve=ie.pts[(he.k+1)%we];let Ke=Ze;Ze=Math.hypot(Ve[0]-ue[0],Ve[1]-ue[1]),he.t=1+he.t*Ke/Ze}else{q(!1);return}let Tt=ue[0]+(Ve[0]-ue[0])*he.t,Ft=ue[1]+(Ve[1]-ue[1])*he.t,un=ue[2]+(Ve[2]-ue[2])*he.t,$=Math.atan2(Ve[1]-ue[1],Ve[0]-ue[0])+(he.dir<0?Gt:0);x.vh=$,x.h=he.slide?Ei($+Gt/2):$,x.snap=Math.max(0,x.snap-E*9);let be=1-x.snap*x.snap;if(x.x=x.sx+(Tt-x.sx)*be,x.z=x.sz+(Ft-x.sz)*be,x.y=x.sy+(un-x.sy)*be,x.snap<=0&&(x.x=Tt,x.z=Ft,x.y=un),x.bal+=(x.bal*1.5+(Math.random()-.5)*1.1)*E+ce*2.4*E,Ge(),Math.random()<.7&&_e(Tt+(Math.random()-.5)*.3,un+.08,Ft+(Math.random()-.5)*.3),x.pitch=Zi(x.pitch,Math.atan2(Ve[2]-ue[2],Ze)*he.dir,10,E),x.roll=0,x.crouch=Zi(x.crouch,.55,8,E),Math.abs(x.bal)>1){q(!1,!0);return}H&&q(!0)}function q(E,D){let H=x.grind;x.grind=null,n&&n.grind&&n.grind(!1);let ce=(H.name==="bowl coping"||H.name==="coping"?"coping ":H.name==="table edge"?"table ":"")+H.type;if(Xe(ce,Math.round(80+H.time*220)),H.name==="bowl coping"&&H.time>2.5&&a&&a("bowl"),x.air=!0,x.airT=.05,x.vy=E?8.2:D?.5:2.2,x.startY=x.y,x.vert=!1,x.spin=0,x.spinV=0,x.flip=null,x.grab=null,D){let he=x.bal>0?1:-1;x.vh=Ei(x.vh+he*.9),x.sp*=.6}x.h=x.vh,E&&n&&n.pop&&n.pop()}let X=new Mn,G=new mi(0,0,0,"YXZ");function te(E){R.position.set(x.x,x.y,x.z),R.rotation.set(0,-x.h,0),k.rotation.set(x.roll*.9,0,x.pitch*.95,"YXZ");let D=x.crouch,H=x.air?1:0,ce=performance.now()/1e3,he=!H&&!x.grind&&!x.manual&&!x.bail,ie=he?x.carve*ul(x.sp/ar,0,1):0;if(x.kick=Zi(x.kick,he?Math.sin(x.push*Gt):0,24,E),k.rotation.x+=ie*.13,Pe.forEach((ue,Ve)=>{let Ze=.15+D*1.1;ue.th.rotation.z=Ze*(Ve?1:-1)*.5,ue.sh.rotation.z=-Ze*(Ve?1:-1)*.9,ue.th.rotation.x=0}),Pe[0].th.rotation.x=-x.kick*.58,Pe[0].th.rotation.z-=x.kick*.86,Pe[0].sh.rotation.z-=x.kick*.26,Se.position.y=.82-D*.28-x.kick*.08,V.rotation.y=-ie*.18,pe.rotation.z=-D*.25-x.kick*.26+(x.manual?(x.manual.nose?.35:-.25)+x.bal*.3:0)+(x.grind?x.bal*.35:0),pe.rotation.x=x.grind?x.bal*.2:ie*.34,Oe.forEach((ue,Ve)=>{let Ze=Ve?1:-1;ue.u.rotation.x=Ze*(.35+H*.7+(x.grind||x.manual?1.1:0)+Math.abs(x.bal)*.6),ue.u.rotation.z=.2+Ze*x.kick*.68,ue.f.rotation.z=-.3}),x.grab){let ue=x.grab.name==="melon"||x.grab.name==="tailgrab"?-1:1;Oe[1].u.rotation.z=-1.2*ue,Oe[1].u.rotation.x=.2,Se.position.y=.62,Pe.forEach(Ve=>{Ve.th.rotation.z*=1.6,Ve.sh.rotation.z*=1.4})}if(V.position.y=.5+(x.air?.15:0),N.rotation.set(0,0,0),N.position.y=0,x.flip){let ue=x.flip.t,Ve=1-Math.pow(1-ue,2);N.rotation.x=x.flip.sx*Ve*zo,N.rotation.y=x.flip.sy*Ve*zo,N.position.y=Math.sin(ue*Gt)*.55,V.position.y+=Math.sin(ue*Gt)*.25}if(x.grind&&x.grind.slide&&(N.rotation.y=Gt/2),x.manual&&(k.rotation.z+=x.manual.nose?-.22:.22),x.bail>0){let ue=1-x.bail/1.4;V.rotation.z=-Math.min(1.3,ue*5),V.position.y=.5-Math.min(.6,ue*2),N.position.x=Math.min(2.5,ue*6),N.rotation.z=ue*3}else V.rotation.z=0,N.position.x=0,x.air&&!x.flip&&!x.vert&&(N.rotation.z=.28*Math.sin(Gt*Math.min(1,x.airT/.32)));let we=ct(x.x,x.z,x.y+.1,.2);se.position.set(x.x,(we>-1e8?we:x.y)+.03,x.z),se.rotation.z=-x.h;let De=Math.max(0,x.y-we);se.material.opacity=.35/(1+De*.3),x.landT>0&&(x.landT-=E)}function U(E){for(let H=0;H<Ne;H++)at[H]>0?(at[H]-=E,ze[H*3+1]-=12*E,Re[H*3]+=ze[H*3]*E,Re[H*3+1]+=ze[H*3+1]*E,Re[H*3+2]+=ze[H*3+2]*E,at[H]<=0&&(Re[H*3+1]=-500)):Re[H*3+1]=-500;qe.attributes.position.needsUpdate=!0,n&&n.roll&&n.roll(x.air||x.bail>0?0:Math.min(1,Math.abs(x.sp)/ar),!!x.grind);let D=performance.now()/1e3;I.forEach((H,ce)=>{H.m.visible&&(H.m.position.y+=Math.sin(D*2+ce)*.004,H.m.material.rotation=Math.sin(D+ce)*.2)})}let oe={root:l,sk:R,P:x,park:c,get score(){return Y},get best(){return ye},reset(E){E=E||x.mode,x.mode=E,Object.assign(x,{h:E==="free"?-Gt/2:0,vh:0,carve:0,push:0,kick:0,sp:0,vy:0,air:!1,flip:null,grab:null,grind:null,manual:null,bail:0,spin:0,fakie:!1,crouch:0,charge:0,jumpHeld:!1,vert:!1,pitch:0,roll:0}),E==="free"?(x.x=It(.2),x.z=It(-.4),x.y=0,x.h=0):(x.x=Yt.x-6,x.z=Yt.z+1.5,x.y=Yt.y),it=!1,I.forEach(D=>D.m.visible=E==="free"&&!D.got),S.forEach(D=>D.visible=!0),Ee.list=[],Ee.base=0,Ee.mult=0,Ee.open=!1,n&&n.grind&&n.grind(!1),te(0)},update:$e,cameraTarget(E){return l.updateMatrixWorld(!0),R.getWorldPosition(E)},camHeading(){return x.air&&x.vert?x.launchH+Gt:x.grind||x.air?x.vh:x.h},get speed(){return x.sp},get inAir(){return x.air},get grinding(){return!!x.grind},letters:()=>I.filter(E=>E.got).map(E=>E.ch),light:null},Q=new En(16767392,.03,.9,2);return Q.position.set(It(2.15)*hf-.56,.652+.16,.1+.38),oe.light=Q,i.add(Q),oe.reset("park"),oe}var v0="n0ise-room-crt",y0="desktop.html";function _0({$:i,getRect:e,onExit:t,sfx:n}){let s=i("crt"),r=i("tube"),o=i("vp"),a=i("site"),l=i("apptitle"),c=!0,h=!1,u=!1,d=!1,f=!1;try{c=localStorage.getItem(v0)!=="0"}catch{}let g=1024;function b(){if(!u)return;let M=innerWidth,A=innerHeight,C;if(!c||h){let y=i("sitebar").getBoundingClientRect().bottom+6;C={x:0,y,w:M,h:A-y}}else C=e();if(r.style.cssText=`left:${C.x}px;top:${C.y}px;width:${C.w}px;height:${C.h}px`,!c||h)o.style.cssText=`width:${C.w}px;height:${C.h}px;transform:none`;else{let y=Math.min(1,Math.max(.62,C.w/g)),w=Math.round(C.w/y),F=Math.round(C.h/y);o.style.cssText=`width:${w}px;height:${F}px;transform:scale(${C.w/w},${C.h/F});`}}function m(M,A=!0){if(c=M,s.classList.toggle("flat",!M),A)try{localStorage.setItem(v0,M?"1":"0")}catch{}i("btnCrt").setAttribute("aria-pressed",M),i("btnCrt").textContent="CRT "+(M?"on":"off"),b()}function p(M){h=M,s.classList.toggle("full",M),i("btnFull").setAttribute("aria-pressed",M),b()}let v=M=>{try{a.contentWindow&&a.contentWindow.postMessage(M,location.origin)}catch{}};function _(){f||(f=!0,a.src=y0+"?room=1")}return addEventListener("message",M=>{if(M.origin!==location.origin||M.source!==a.contentWindow)return;let A=M.data;!A||typeof A!="object"||(A.type==="n0.desktop.ready"?(d=!0,u&&v({type:"n0.desktop.active",active:!0})):A.type==="n0.desktop.exit"?u&&t():A.type==="n0.desktop.title"&&typeof A.title=="string"&&(l.textContent=A.title.slice(0,40)))}),i("btnCrt").onclick=()=>m(!c),i("btnFull").onclick=()=>p(!h),i("btnRoom").onclick=()=>t(),i("btnTab").onclick=()=>window.open(y0,"_blank","noopener"),m(c,!1),{get covered(){return h||!c},get open(){return u},get crtOn(){return c},get ready(){return d},setCRT:m,layout:b,preload:_,show(){_(),u=!0,s.style.display="block",s.classList.add("app"),b(),requestAnimationFrame(()=>s.classList.add("vis")),r.classList.remove("off"),r.classList.add("on"),setTimeout(()=>r.classList.remove("on"),420),v({type:"n0.desktop.active",active:!0}),a.focus&&setTimeout(()=>{try{a.focus()}catch{}},60)},hide(M){if(!u)return M&&M();u=!1,v({type:"n0.desktop.active",active:!1}),r.classList.add("off"),setTimeout(()=>{s.classList.remove("vis"),s.style.display="none",r.classList.remove("off"),M&&M()},c?300:100)}}}var zh=null;try{zh=localStorage.getItem("n0ise-entry")}catch{}if(self!==top)location.replace("hub.html");else if(zh==="apps"&&!/[?&](room|skip)/.test(location.search))location.replace("desktop.html");else{let S=function(L,ee,ke,Je){if(!p||_)return;let ot=p.currentTime,At=p.createOscillator(),Et=p.createGain();At.type=ke,At.frequency.value=L,Et.gain.setValueAtTime(Je,ot),Et.gain.exponentialRampToValueAtTime(.001,ot+ee),At.connect(Et).connect(v),At.start(ot),At.stop(ot+ee+.02)},I=function(){if(!p)try{p=new(window.AudioContext||window.webkitAudioContext),v=p.createGain(),v.gain.value=_?0:.6,v.connect(p.destination);let L=p.sampleRate*2,ee=p.createBuffer(1,L,p.sampleRate),ke=ee.getChannelData(0),Je=0;for(let Et=0;Et<L;Et++){let Nt=Math.random()*2-1;Je=(Je+.02*Nt)/1.02,ke[Et]=Je*3}let ot=(Et,Nt="lowpass",dn=1)=>{let Un=p.createBufferSource();Un.buffer=ee,Un.loop=!0;let gn=p.createBiquadFilter();gn.type=Nt,gn.frequency.value=Et,gn.Q.value=dn;let Ji=p.createGain();return Ji.gain.value=0,Un.connect(gn).connect(Ji).connect(v),Un.start(),[Ji,gn]};[A,C]=ot(600,"bandpass",.8),[y]=ot(3500,"highpass"),[w]=ot(5e3,"highpass");let At=p.createOscillator();At.frequency.value=60,M=p.createGain(),M.gain.value=0,At.connect(M).connect(v),At.start(),V.init(p,v)}catch{p=null}},R=function(){if(!p)return;let L=p.currentTime,ee=p.createOscillator(),ke=p.createGain();ee.type="sawtooth",ee.frequency.setValueAtTime(90,L),ee.frequency.exponentialRampToValueAtTime(35,L+.7),ke.gain.setValueAtTime(.25,L),ke.gain.exponentialRampToValueAtTime(.001,L+.8),ee.connect(ke).connect(v),ee.start(L),ee.stop(L+.85),M.gain.setTargetAtTime(.018,L+.4,.3)},k=function(L){S(L,.6,"square",.05)},N=function(L,ee,ke){if(!p||_)return;let Je=p.currentTime,ot=Math.ceil(p.sampleRate*ee),At=p.createBuffer(1,ot,p.sampleRate),Et=At.getChannelData(0);for(let gn=0;gn<ot;gn++)Et[gn]=(Math.random()*2-1)*(1-gn/ot);let Nt=p.createBufferSource();Nt.buffer=At;let dn=p.createBiquadFilter();dn.type="bandpass",dn.frequency.value=L;let Un=p.createGain();Un.gain.value=ke,Nt.connect(dn).connect(Un).connect(v),Nt.start(Je)},Z=function(L,ee,ke){let Je=J[L];if(!Je)return;let ot=new Image;ot.onload=()=>{let At=Je.canvas.getContext("2d"),Et=Je.canvas.width,Nt=Je.canvas.height,dn=Math.max(Et/ot.width,Nt/ot.height);if(At.drawImage(ot,(Et-ot.width*dn)/2,(Nt-ot.height*dn)/2,ot.width*dn,ot.height*dn),Je.tex.needsUpdate=!0,ke)try{localStorage.setItem("n0ise-room-poster-"+L,Je.canvas.toDataURL("image/jpeg",.85))}catch{}},ot.src=ee},ve=function(){J.forEach(L=>{rf(L.i,L.canvas.getContext("2d"),L.canvas.width,L.canvas.height),L.tex.needsUpdate=!0;try{localStorage.removeItem("n0ise-room-poster-"+L.i)}catch{}})},Oe=function(){let L=a.fov*Math.PI/180,ee=2*Math.atan(Math.tan(L/2)*a.aspect),ke=Math.max(.235/Math.tan(ee/2),.215/Math.tan(L/2))/.9;return{pos:pe.clone().add(new O(0,0,ke)),look:pe.clone()}},Ne=function(){a.position.copy(ze),a.lookAt(at),a.updateMatrixWorld(!0);let L=1e9,ee=1e9,ke=-1e9,Je=-1e9;for(let ot of[-1,1])for(let At of[-1,1]){Ce.set(pe.x+ot*g.SW/2,pe.y+At*g.SH/2,pe.z).project(a);let Et=(Ce.x+1)/2*innerWidth,Nt=(1-Ce.y)/2*innerHeight;L=Math.min(L,Et),ke=Math.max(ke,Et),ee=Math.min(ee,Nt),Je=Math.max(Je,Nt)}return{x:L,y:ee,w:ke-L,h:Je-ee}},Xe=function(L,ee,ke){x={fp:ze.clone(),fl:at.clone(),ff:a.fov,to:L,t:0,dur:ee,done:ke}},Ge=function(L){se=L,document.body.dataset.s=L,["btnWall","btnPark","btnRoom2"].forEach(()=>{}),i("dock").querySelectorAll("button[data-v]").forEach(ee=>ee.setAttribute("aria-pressed",ee.dataset.v===L))},W=function(L,ee=1.3){se==="site"||se==="booting"||se==="zoom"||se==="leaving"||se==="skate"||se==="inspect"||(lt(),Pe.active=!1,L==="window"&&le(!0),Xe(_e[L](),ee),Ge(L),ct(),L==="wall"&&(de.nudge("paint"),Pe.active=!0,i("sprayPanel").classList.add("on")),L==="tv"&&i("tvPanel").classList.add("on"))},$e=function(){se!=="room"&&se!=="seat"||(it=se==="seat",F.click(),Re.preload(),Te||(Te=!0,wt=0,R(),g.ledMat.color.set(5111674).multiplyScalar(2)),Ge("zoom"),i("hint").innerHTML="powering on\u2026",Xe(_e.site(),.45,B))},B=function(){Ge("site"),Re.show(),x=null},T=function(){se==="site"&&(Ge("leaving"),F.click(),Re.hide(()=>{let L=it?"seat":"room";Xe(_e[L](),.5,()=>{Ge(L),ct()})}))},q=function(L="park"){if(se!=="skate"){if(L==="park"&&se!=="park"){(gt[se]||se==="wall")&&(W("park",1),et(()=>q()));return}L==="free"&&!gt[se]&&se!=="park"&&se!=="wall"||(Ie.clear(),document.activeElement&&document.activeElement.blur&&document.activeElement.blur(),Se.reset(L),U=L,de.follow(Se.sk),de.nudge("skate"),i("letters").textContent=L==="free"?Se.letters().join(" "):"",lt(),Pe.active=!1,Ge("skate"),a.near=.008,a.updateProjectionMatrix(),i("touch").classList.toggle("on",e||matchMedia("(pointer:coarse)").matches),i("skx").style.display="block",i("hint").innerHTML=e?"":"<b>W</b> push \xB7 <b>A/D</b> steer \xB7 hold <b>Space</b>, release to ollie \xB7 <b>J</b>+arrow flip \xB7 hold <b>K</b>+arrow grab \xB7 hold <b>Shift</b> manual \xB7 <b>Q/E</b> spin \xB7 land on rails to grind \xB7 <b>R</b> reset \xB7 controller works too",G.init=!0,j.innerHTML=(L==="free"?"free skate \xB7 find N 0 I S E":"drop in")+"<small>score 0</small>",j.style.opacity=1,fe=3,ye=60)}},X=function(){se==="skate"&&(Ie.clear(),Object.keys(E).forEach(L=>E[L]=!1),de.follow(null),i("touch").classList.remove("on"),i("skx").style.display="none",a.near=.02,a.updateProjectionMatrix(),Ge(U==="free"?"room":"park"),Xe(U==="free"?_e.room():_e.park(),1,()=>{}),i("combo").innerHTML="",i("bal").style.opacity=0,i("letters").textContent="",ct(),F.roll&&F.roll(0,0),F.grind(!1),j.style.opacity=0)},oe=function(L){Se.cameraTarget(te);let ee=Se.camHeading(),ke=gn=>{for(;gn>Math.PI;)gn-=2*Math.PI;for(;gn<-Math.PI;)gn+=2*Math.PI;return gn};G.h=G.init?ee:G.h+ke(ee-G.h)*Math.min(1,L*(Se.inAir?2.3:5.5));let Je=Math.min(1,Se.speed/13),ot=Math.cos(G.h),At=Math.sin(G.h),Et=.184+Je*.04,Nt=.079+(Se.inAir?.024:0)-.014*Se.P.crouch,dn=new O(te.x-ot*Et-At*.034,te.y+Nt,te.z-At*Et+ot*.034),Un=new O(te.x+ot*(.05+Je*.05),te.y+.03,te.z+At*(.05+Je*.05));G.init?(ze.copy(dn),at.copy(Un),G.init=!1):(ze.lerp(dn,1-Math.exp(-L*11)),at.lerp(Un,1-Math.exp(-L*12))),ze.y=Math.max(ze.y,.02),ze.x=Math.max(-2.9,Math.min(2.9,ze.x)),ze.z=Math.max(-2.42,Math.min(1.9,ze.z)),ye=58+Je*12},Q=function(L){let ee=Fn=>Ie.has(Fn),ke=ee("KeyA")||ee("ArrowLeft"),Je=ee("KeyD")||ee("ArrowRight"),ot=ee("KeyW")||ee("ArrowUp"),At=ee("KeyS")||ee("ArrowDown"),Et=(Je?1:0)-(ke?1:0),Nt=(ot?1:0)-(At?1:0),dn=ee("Space"),Un=ee("KeyK"),gn=ee("ShiftLeft")||ee("ShiftRight")||ee("KeyL"),Ji=(ee("KeyE")?1:0)-(ee("KeyQ")?1:0),Xh=Me;Me=!1;let qh=ot?"up":At?"down":ke?"left":Je?"right":"none";E.on&&(Et=E.x,Nt=E.y<-.3?1:E.y>.35?-1:0,qh=E.y<-.5?"up":E.y>.5?"down":E.x<-.5?"left":E.x>.5?"right":"none"),dn=dn||E.jump,Un=Un||E.grab,gn=gn||E.manual,E.flip&&(Xh=!0,E.flip=!1),E.push&&(Nt=1);let Vs=navigator.getGamepads?[...navigator.getGamepads()].find(Fn=>Fn&&Fn.connected):null;if(Vs){let Fn=Ws=>!!Vs.buttons[Ws]?.pressed,ml=Ws=>Vs.buttons[Ws]?.value||0,Fr=Vs.axes[0]||0,Go=Vs.axes[1]||0;Math.abs(Fr)>.12&&(Et=Math.sign(Fr)*(Math.abs(Fr)-.12)/.88),Fn(14)&&(Et=-1),Fn(15)&&(Et=1);let Sf=Math.hypot(Fr,Go)>.5?Math.abs(Go)>Math.abs(Fr)?Go<0?"up":"down":Fr<0?"left":"right":Fn(12)?"up":Fn(13)?"down":Fn(14)?"left":Fn(15)?"right":"none";Sf!=="none"&&(qh=Sf),(ml(7)>.1||Fn(12)||Go<-.6)&&(Nt=Math.max(ml(7),Fn(12)||Go<-.6?1:0)),(ml(6)>.3||Fn(13)&&!Fn(1))&&(Nt=-Math.max(ml(6),.6)),dn=dn||Fn(0),Un=Un||Fn(1),gn=gn||Fn(3),Fn(2)&&!Fe[2]&&(Xh=!0),Ji+=(Fn(5)?1:0)-(Fn(4)?1:0),Fn(8)&&!Fe[8]&&Se.reset(),Fn(9)&&!Fe[9]&&X(),Fe=Vs.buttons.map(Ws=>Ws.pressed),Se.rumble=(Ws,C0)=>{try{Vs.vibrationActuator&&Vs.vibrationActuator.playEffect("dual-rumble",{duration:C0*1e3,strongMagnitude:Ws,weakMagnitude:Ws*.6})}catch{}}}Object.assign(ae,{steer:Et,push:Nt,jump:dn,flip:Xh,grab:Un,manual:gn,dir:qh,spin:Ji,balance:Et})},un=function(){let L=g.interactive,ee=L.length;if(!Ve||!ee)return L;Tt.length<ee*6&&(Tt=new Float32Array(ee*12));for(let Et=0;Et<ee;Et++){Ft.setFromObject(L[Et]);let Nt=Et*6;Ft.isEmpty()?(Tt[Nt]=Tt[Nt+1]=Tt[Nt+2]=1e9,Tt[Nt+3]=Tt[Nt+4]=Tt[Nt+5]=1000000001):(Tt[Nt]=Ft.min.x-.002,Tt[Nt+1]=Ft.min.y-.002,Tt[Nt+2]=Ft.min.z-.002,Tt[Nt+3]=Ft.max.x+.002,Tt[Nt+4]=Ft.max.y+.002,Tt[Nt+5]=Ft.max.z+.002)}let ke=D.ray,Je=Ve.pick(ke.origin.x,ke.origin.y,ke.origin.z,ke.direction.x,ke.direction.y,ke.direction.z,Tt.subarray(0,ee*6)),ot=Pr(Ve.hits_ptr(),Je,Uint32Array),At=[];for(let Et=0;Et<Je;Et++)At.push(L[ot[Et]]);return At},$=function(L){H.set(L.clientX/innerWidth*2-1,-(L.clientY/innerHeight)*2+1),D.setFromCamera(H,a);let ee=D.intersectObjects(un(),!0)[0];return ee?ee.object.userData:null},bt=function(L){L&&(St.textContent=L,St.classList.add("on"),clearTimeout(xt),xt=setTimeout(()=>St.classList.remove("on"),2600))},re=function(L){Pn=l0[L],z=0,ge(),i("reader").classList.add("on"),de.react("select")},ge=function(){let L=Pn;i("rdTitle").textContent=L.title,i("rdBody").innerHTML=L.pages[z],i("rdNum").textContent=`${z+1} / ${L.pages.length}`,i("rdPrev").disabled=z===0,i("rdNext").textContent=z===L.pages.length-1?"Close":"Next",z===L.pages.length-1&&L.secret&&pt.secret(L.secret)},yn=function(L){let ee=pt.pickUp(L);if(!ee)return;de&&de.nudge("pick"),Ue(),Kt=se,Ge("inspect"),ce.style.display="none",lt(),i("insName").textContent=ee.name,i("insDesc").textContent=ee.desc||"";let ke=i("insUse");ke.hidden=!ee.use,ee.use&&(ke.textContent=ee.use.label),i("inspect").classList.add("on"),i("inspect")._info=ee,ct()},P=function(L){if(se!=="inspect"){L&&L();return}vt=L||null,pt.putDown(),i("inspect").classList.remove("on")},le=function(L){K=L,F.drawer()},st=function(L){I(),V.play(L)},Lt=function(){dt=6,bt("you are the noise."),F.secret()},qt=function(){return document.querySelector(".panel.on")},lt=function(){document.querySelectorAll(".panel.on").forEach(L=>L.classList.remove("on"))},Ot=function(L){let ee=i(L),ke=!ee.classList.contains("on");lt(),ee.classList.toggle("on",ke)},Zt=function(L){b.setHour(L),r.toneMappingExposure=b.exposure,ft.textContent=Qn(L)+(Qt==null?" (your time)":" (preview)"),on.value=L,o.environmentIntensity=.45+.85*b.day,pt.nightLights(b.nightk||0),pt.setDust(b.day),V.update({day:b.day}),g.glow.intensity=Te?g.glow.intensity:0,Ti=!0},$i=function(){Ti=!1,o.environment=null;let L=l.fromScene(o,.03,.05,1200,{position:new O(0,1.35,-.8)});Hs&&Hs.dispose(),Hs=L,o.environment=L.texture},w0=function(){Ur++,Ur%90===1&&(Hh=[],r.shadowMap.autoUpdate=!1,o.traverse(ee=>{ee.isLight&&ee.castShadow&&(ee.shadow.autoUpdate=!1,Hh.push(ee))}));let L=se==="skate"?1:t==="high"?2:4;Hh.forEach((ee,ke)=>{ee.intensity>.01&&ee.visible&&(Ur+ke)%L===0&&(ee.shadow.needsUpdate=!0)}),r.shadowMap.needsUpdate=!0},mf=function(){if(_n(),I(),wn(_),!n.has("skip"))if(yi.checked)try{localStorage.setItem("n0ise-entry","room")}catch{}else try{localStorage.removeItem("n0ise-entry")}catch{}zn.classList.add("out"),setTimeout(()=>zn.remove(),1100),Xe(_e.room(),n.has("skip")?.15:.85,()=>{}),Ge("room"),ct()},A0=function(L,ee,ke,Je){if(Je<.4){L.fillStyle="#000",L.fillRect(0,0,ee,ke);let ot=Je/.4,At=Math.max(2,ke*Math.pow(ot,3));L.fillStyle="#e8f4ff",L.fillRect(ee*(.5-.5*Math.min(1,ot*2.5)),ke/2-At/2,ee*Math.min(1,ot*2.5),At)}else{L.fillStyle="#000",L.fillRect(0,0,ee,ke),L.fillStyle="#b8c4ff",L.font="18px monospace";let ot=["n0ise BIOS v2.0.03  (c) 2003","","Memory test: 262144K OK","Mounting /static .......... ok","Loading n0ise.exe"],At=Math.floor((Je-.4)/.3);ot.slice(0,At).forEach((Et,Nt)=>L.fillText(Et,24,40+Nt*26)),Je>2.2&&(L.fillStyle="#c6ff00",L.fillText("[ desktop ]",24,200))}L.fillStyle="rgba(0,0,0,.22)";for(let ot=0;ot<ke;ot+=3)L.fillRect(0,ot,ee,1);g.scrTex.needsUpdate=!0},Wh=function(){let L=Math.min(vf.getDelta(),.05),ee=vf.elapsedTime;if(x){x.t+=L/x.dur;let Je=Le(Math.min(1,x.t));if(ze.lerpVectors(x.fp,x.to.pos,Je),at.lerpVectors(x.fl,x.to.look,Je),a.fov=x.ff+((x.to.fov||50)-x.ff)*Je,a.updateProjectionMatrix(),x.t>=1){let ot=x.done;x=null,ot&&ot()}}else if(gt[se]||se==="intro"){let Je=_e[se==="intro"?"room":se](),ot=se==="intro"?.6:se==="seat"?14:3,At=se==="room"||se==="intro"?1:.35;pl.copy(Je.pos).add(new O(Ee*.1+Math.sin(ee*.4)*.01,-Y*.05+Math.sin(ee*.7)*.006,0));let Et=1-Math.exp(-L*ot);ze.lerp(pl,Et),pl.copy(Je.look).add(new O(Ee*1.9*At,-Y*.7*At,0)),at.lerp(pl,Et),Math.abs(a.fov-Je.fov)>.05&&(a.fov+=(Je.fov-a.fov)*Et,a.updateProjectionMatrix())}else se==="skate"&&(Q(L),Se.update(L,ae),oe(L),Math.abs(a.fov-ye)>.05&&(a.fov+=(ye-a.fov)*Math.min(1,L*4),a.updateProjectionMatrix()));if(a.position.copy(ze),a.lookAt(at),Gs?(Gs.set_targets(K,pt.drawerOpen,pt.kbUp),Gs.step(ee,L),lr=Pr(Gs.out_ptr(),Gs.out_len()),g.blobs.forEach((Je,ot)=>{let At=5+ot*4;Je.position.set(lr[At],lr[At+1],lr[At+2]),Je.scale.y=lr[At+3]}),g.lavaL.intensity=lr[3]):(g.blobs.forEach(Je=>{let ot=Je.userData;Je.position.set(Math.sin(ee*.6+ot.ph)*.012,.12+(Math.sin(ee*ot.sp+ot.ph)*.5+.5)*.13,Math.cos(ee*.5+ot.ph)*.01),Je.scale.y=1+Math.sin(ee*1.3+ot.ph)*.25}),g.lavaL.intensity=.8+Math.sin(ee*1.7)*.15),Te&&(wt+=L,wt<2.4&&ee-yf>1/20&&(A0(g.scrC.getContext("2d"),640,480,wt),yf=ee),g.glow.intensity=(wt<.4?wt*.2:se==="site"?.03:.12)+Math.sin(ee*90)*.004),Fi+=L,Fi>1&&Qt==null&&(Fi=0,Zt(Bo())),b.tick(ee,L),Pe.tick(L),pt.tick(L,ee),de.tick(L,ee,{night:(b.nightk||0)>.5,state:se}),f.uniforms.t.value=ee%10,me=Gs?lr[0]:me+((K?1:0)-me)*Math.min(1,L*3),g.blinds.scale.y=1-me*.88,g.blinds.children.forEach((Je,ot)=>{Je.rotation.x=.25+me*.6}),V.update({blinds:.3+.7*me,power:Te&&se!=="site"}),dt>0){dt-=L;let Je=Math.sin(ee*14)>0;g.spot.intensity=Je?14:0,g.lavaL.color.setHSL(ee*.5%1,1,.5),dt<=0&&(g.spot.intensity=ue?9:0)}Wn+=L,Ti&&Wn>1.2&&se!=="site"&&(Wn=0,$i());let ke=V.level;if(ke&&g.blobs&&(We.intensity=.12+ke*.3),fe>0&&(fe-=L,fe<.5&&(j.style.opacity=Math.max(0,fe*2))),se==="site"&&ee-_f<(Re.covered?1:1/10)){requestAnimationFrame(Wh);return}if(_f=ee,d.strength=se==="site"?.08:.12,d.threshold=.9+.6*b.day,w0(),(se==="room"||se==="tv")&&ne.preview(r,ee,at),Vh.frameId=++R0,Oi&&Oi.f?r.render(o,a):h.render(),sn){sn=!1;try{pt.setPhoto(r.domElement.toDataURL("image/jpeg",.85))}catch{}}ne.setVisible(se!=="site"&&se!=="skate"&&se!=="booting"&&se!=="zoom"),ne.render(a),requestAnimationFrame(Wh)},Mf=function(){if(a.aspect=innerWidth/innerHeight,a.updateProjectionMatrix(),r.setSize(innerWidth,innerHeight),h.setSize(innerWidth,innerHeight),ne&&ne.resize(),se==="site"){let L=Oe();ze.copy(L.pos),at.copy(L.look)}Re.layout()},i=L=>document.getElementById(L),e=matchMedia("(pointer:coarse)").matches||innerWidth<700,t=e?"low":"high";try{t=localStorage.getItem("n0ise-quality")||t}catch{}let n=new URLSearchParams(location.search),s=i("gl"),r;try{r=new gh({canvas:s,antialias:!e,powerPreference:"high-performance"})}catch(L){throw i("load").textContent="WebGL is not available here, so the room cannot render. Open the hub instead.",i("load").innerHTML+=' <a href="hub.html" style="color:#c6ff00">open hub</a>',L}r.setPixelRatio(Math.min(devicePixelRatio,t==="high"?2:1.25)),r.setSize(innerWidth,innerHeight),r.outputColorSpace=an,r.toneMapping=wr,r.shadowMap.enabled=!0,r.shadowMap.type=Er;let o=new ws;o.background=new nt(328970);let a=new Hn(50,innerWidth/innerHeight,.02,1500),l=new Ro(r);o.environment=l.fromScene(new Lh,.04).texture,o.environmentIntensity=.3;let c=new Ae;r.getDrawingBufferSize(c);let h=new _h(r,new Sn(c.x,c.y,{type:kn,samples:e?0:4}));h.addPass(new Mh(o,a));let u=new ll(o,a,c.x,c.y);u.updateGtaoMaterial({radius:.35,distanceExponent:1.5,thickness:1,scale:1.2,samples:12}),u.blendIntensity=.85,h.addPass(u),u.enabled=t==="high";let d=new Io(new Ae(innerWidth/2,innerHeight/2),.35,.5,.9);h.addPass(d),h.addPass(new Sh);let f=new Po({uniforms:{tDiffuse:{value:null},t:{value:0},vig:{value:.32},grain:{value:.035}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`uniform sampler2D tDiffuse;uniform float t,vig,grain;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
 void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*.006;vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
 c*=1.-vig*smoothstep(.1,.7,r*1.6);c+=(h(vUv*vec2(1920.,1080.))-.5)*grain;gl_FragColor=vec4(c,1.);}`});h.addPass(f);let g=jm(o,{mobile:e}),b=c0(o,{center:new O(Ht.x,Ht.y,Ht.z),mobile:e});o.traverse(L=>{L.isMesh&&L.material&&L.material.isShaderMaterial&&(L.castShadow=!1)});let m=b.sunL;m.shadow.mapSize.set(t==="high"?2048:1024,t==="high"?2048:1024),m.shadow.radius=3,g.spot.shadow.radius=5;let p=null,v=null,_=!1,M=null,A=null,C=null,y=null,w=null,F={click(){S(2400,.03,"sine",.08)},pop(){S(180,.07,"square",.12)},land(){S(90,.12,"triangle",.18)},bail(){S(70,.25,"sawtooth",.14)},bump(){S(120,.05,"square",.08)},rattle(){if(!(!p||_))for(let L=0;L<5;L++)setTimeout(()=>S(3200+Math.random()*900,.025,"square",.03),L*70)},pick(){S(520,.05,"triangle",.06)},drop(){S(160,.09,"triangle",.1)},drawer(){N(300,.35,.12)},switch(){S(1800,.015,"square",.12),setTimeout(()=>S(900,.02,"square",.08),25)},secret(){[0,1,2].forEach(L=>setTimeout(()=>S([660,880,1320][L],.18,"sine",.07),L*110))},sip(){N(900,.25,.06)},roll(L,ee){A&&(A.gain.value=L*.06*(ee?0:1),C.frequency.value=300+L*1400)},grind(L){y&&y.gain.setTargetAtTime(L?.1:0,p.currentTime,.03)},spray(L){w&&w.gain.setTargetAtTime(L?.1:0,p.currentTime,.02)}},V=t0(),J=g.posters;J.forEach((L,ee)=>{let ke=null;try{ke=localStorage.getItem("n0ise-room-poster-"+ee)}catch{}ke&&Z(ee,ke)});let j=i("score"),fe=0,de=null,Se=x0(o,{table:g.table,mobile:e,sfx:F,onTrick:(L,ee)=>{j.innerHTML=`${L}${ee?`<b>${ee}</b>`:""}<small>score ${Se.score.toLocaleString()}</small>`,j.style.opacity=1,fe=ee?2.6:1.6,ee&&de&&de.react(ee?"colour":"warning"),!ee&&de&&de.react("undo")},onCombo:L=>{i("combo").innerHTML=L.text?`${L.text}<b>${L.base.toLocaleString()} \xD7 ${L.mult}</b>`:"";let ee=i("bal");ee.style.opacity=L.bal==null?0:1,L.bal!=null&&(ee.firstElementChild.style.left=50+Math.max(-1,Math.min(1,L.bal))*46+"%")},onLetter:(L,ee,ke)=>{bt(`${L} \xB7 ${ee}/${ke} letters`),i("letters").textContent=Se.letters().join(" ")},onSecret:L=>pt.secret(L)});g.table.traverse(L=>{L.userData.action="park"}),g.interactive.push(g.table),Se.park.traverse(L=>{L.userData.action="park"}),g.interactive.push(Se.park),Se.light.position.set(2.15-.56,.652+.16,.1+.38);let Pe=f0({paintCv:g.paintCv,paintTex:g.paintTex,paint:g.paint,camera:a,dom:s,panel:i("sprayPanel"),sfx:F,scene:o}),pe=g.screenWorld,Ce=new O,Re=_0({$:i,getRect:Ne,onExit:()=>T(),sfx:F});setTimeout(()=>(window.requestIdleCallback||(L=>setTimeout(L,300)))(()=>Re.preload(),{timeout:3e3}),2500),i("crt").classList.toggle("mob",e);let ze=new O(.5,1.75,1.85),at=new O(0,1,-2.3),qe=()=>a.aspect,ut=()=>qe()<1.3?1+(1.3-qe())*1.1:1,je={y:-.1,p:-.2,drag:null},_e={room(){let L=ut();return{pos:new O(.1,1.42,.25+(L-1)*1.4),look:new O(0,1.23,-2.3),fov:50+(L-1)*14}},wall(){let L=ut(),ee=Math.min(3.6,2.3*L+.2);return{pos:new O(-3+ee,1.5,-.25),look:new O(-3,1.5,-.25),fov:50}},park(){return qe()<.9?{pos:new O(.35,1.15,.1),look:new O(2.15,.66,.1),fov:70}:{pos:new O(2.15-1.2,1.35,Math.min(1.75,.1+1.15*ut())),look:new O(2.15,.66,.1),fov:50}},site(){return{...Oe(),fov:50}},window(){return{pos:new O(Ht.x+.12,1.72,-2.08),look:new O(Ht.x-.4,-.6,-9),fov:qe()<1?75:58}},seat(){let L=new O(.14,1.22,-1.02),ee=Math.cos(je.p);return{pos:L,look:L.clone().add(new O(Math.sin(je.y)*ee,Math.sin(je.p),-Math.cos(je.y)*ee)),fov:qe()<1?72:60}},tv(){let L=ne.viewPose();return qe()<1&&(L.pos.z+=.45,L.fov=62),L}},se="intro",x=null,Ee=0,Y=0,ye=50,Le=L=>L<.5?4*L*L*L:1-Math.pow(-2*L+2,3)/2,et=L=>{if(x){let ee=x.done;x.done=()=>{ee&&ee(),L()}}else L()},gt={room:1,window:1,tv:1,seat:1},tt={room:"click the <b>monitor</b> \xB7 pick things up \xB7 open things \xB7 find what's hidden",wall:"drag on the bricks to <b>spray</b> \xB7 hold still and it runs",park:"press <b>Skate</b> or click the park to drop in",seat:"drag to look around \xB7 click the <b>monitor</b> to use it \xB7 click anything to pick it up",window:"the street, three floors down \xB7 click the <b>glass</b> to go back",tv:"paste a link \xB7 the TV plays it",inspect:"drag to turn it \xB7 scroll to bring it closer",skate:""},ct=()=>{i("hint").innerHTML=tt[se]||""},Te=!1,wt=0,it=!1,ae={steer:0,push:0,jump:!1,flip:!1,grab:!1,manual:!1,dir:"none",spin:0,balance:0},Ie=new Set,Me=!1,Fe=[],G={pos:new O,look:new O,h:0,init:!0},te=new O,U="park";addEventListener("keydown",L=>{if(!(L.target.matches&&L.target.matches("input,textarea"))){if(L.code==="Escape"){se==="site"?T():se==="skate"?X():se==="inspect"?P():qt()?lt():(se==="wall"||se==="park"||se==="window"||se==="tv"||se==="seat")&&W("room");return}if((se==="room"||se==="seat")&&L.code==="Enter"&&$e(),se==="seat"){let ee={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08],KeyA:[.12,0],KeyD:[-.12,0],KeyW:[0,.08],KeyS:[0,-.08]}[L.code];ee&&(je.y=Math.max(-2.5,Math.min(2.5,je.y+ee[0])),je.p=Math.max(-1,Math.min(.75,je.p+ee[1])),L.preventDefault())}if(se==="skate"){if(L.repeat){["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(L.code)&&L.preventDefault();return}Ie.add(L.code),(L.code==="KeyJ"||L.code==="KeyF")&&(Me=!0),L.code==="KeyR"&&Se.reset(),["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(L.code)&&L.preventDefault()}}}),addEventListener("gamepadconnected",()=>bt("Controller connected. A ollie \xB7 X flip \xB7 B grab \xB7 Y manual \xB7 LB/RB spin \xB7 RT push")),addEventListener("keyup",L=>Ie.delete(L.code)),addEventListener("blur",()=>Ie.clear());let E={on:!1,x:0,y:0,manual:!1,jump:!1,grab:!1,flip:!1,push:!1};{let L=i("stick"),ee=L.firstElementChild,ke=At=>{let Et=L.getBoundingClientRect(),Nt=Et.left+Et.width/2,dn=Et.top+Et.height/2,Un=(At.clientX-Nt)/(Et.width/2),gn=(At.clientY-dn)/(Et.height/2),Ji=Math.hypot(Un,gn);Ji>1&&(Un/=Ji,gn/=Ji),E.x=Math.abs(Un)<.12?0:Un,E.y=gn,ee.style.transform=`translate(${Un*40}px,${gn*40}px)`};L.addEventListener("pointerdown",At=>{E.on=!0,L.setPointerCapture(At.pointerId),ke(At)}),L.addEventListener("pointermove",At=>{E.on&&ke(At)});let Je=()=>{E.on=!1,E.x=E.y=0,ee.style.transform=""};L.addEventListener("pointerup",Je),L.addEventListener("pointercancel",Je);let ot=(At,Et)=>{let Nt=i(At);Nt.addEventListener("pointerdown",dn=>{E[Et]=!0,Nt.setPointerCapture(dn.pointerId)}),["pointerup","pointercancel"].forEach(dn=>Nt.addEventListener(dn,()=>E[Et]=!1))};ot("aOllie","jump"),ot("aShove","grab"),ot("aMan","manual"),ot("aPush","push"),i("aFlip").addEventListener("pointerdown",()=>E.flip=!0)}let D=new br,H=new Ae,ce=i("tip"),he=i("file"),ie=null,we=null,De=0,ue=!0,Ve=null,Ze=0,Tt=new Float32Array(6*256),Ft=new Zn,be={chair:()=>se==="seat"?"stand up":"sit at the desk",monitor:()=>Te?"enter n0ise":"power on",lamp:()=>ue?"lamp off":"lamp on",poster:()=>"swap poster art",wall:()=>"spray the wall",park:()=>"skate park",item:L=>"pick up \xB7 "+(pt.info(L.item)||{}).name,drawer:()=>"open drawer",keyboard:()=>"lift keyboard",switch:()=>pt.ceilOn?"ceiling light off":"ceiling light on",uv:()=>"blacklight",blinds:()=>K?"lower blinds":"raise blinds",window:()=>se==="window"?"back to the room":"look outside",ghost:()=>"N0BODY",ball:()=>"throw",fairy:()=>"fairy lights",clamp:()=>"park lamp",tv:()=>"TV",radio:()=>"boombox",lava:()=>"lava lamp"},Ke=()=>se==="room"||se==="park"||se==="wall"||se==="window"||se==="tv";s.addEventListener("pointermove",L=>{if(se==="seat"){if(Ee=Y=0,je.drag){let ke=3.2/innerWidth*(a.fov/60);if(je.y=Math.max(-2.5,Math.min(2.5,je.y-(L.clientX-je.drag[0])*ke)),je.p=Math.max(-1,Math.min(.75,je.p+(L.clientY-je.drag[1])*ke)),je.drag=[L.clientX,L.clientY],Math.hypot(L.clientX-we[0],L.clientY-we[1])>8){ce.style.display="none";return}}}else gt[se]&&(Ee=L.clientX/innerWidth*2-1,Y=L.clientY/innerHeight*2-1);if(se==="inspect"&&Ye){pt.rotateBy(L.clientX-Ye[0],L.clientY-Ye[1]),Ye=[L.clientX,L.clientY];return}if(!Ke()){ce.style.display="none";return}if(L.pointerType==="touch"||Pe.active){ce.style.display="none",s.style.cursor=Pe.active?"crosshair":"";return}ie=$(L),ie&&ie.action&&(gt[se]||ie.action==="park"||ie.action==="wall")&&be[ie.action]?(ce.style.display="block",ce.style.left=L.clientX+"px",ce.style.top=L.clientY+"px",ce.textContent=be[ie.action](ie),s.style.cursor="pointer"):(ce.style.display="none",s.style.cursor="")});let Ye=null;s.addEventListener("pointerdown",L=>{we=[L.clientX,L.clientY],se==="seat"&&(je.drag=[L.clientX,L.clientY],s.setPointerCapture(L.pointerId)),se==="inspect"&&(Ye=[L.clientX,L.clientY],s.setPointerCapture(L.pointerId))}),s.addEventListener("wheel",L=>{se==="inspect"&&(pt.zoom(L.deltaY*6e-4),L.preventDefault())},{passive:!1}),s.addEventListener("pointerup",L=>{if(Ye=null,je.drag=null,!we||Math.hypot(L.clientX-we[0],L.clientY-we[1])>8||Pe.active||se==="inspect")return;let ee=$(L);if(!ee)return;if(se==="window"){(ee.action==="window"||ee.action==="blinds")&&W("room");return}if(!gt[se]){ee.action==="park"&&(se==="park"?q():W("park"));return}let ke=ee.action;ke==="monitor"?se==="room"||se==="seat"?$e():W("room"):ke==="chair"?se==="seat"?W("room"):(je.y=-.1,je.p=-.2,W("seat",1.1)):ke==="lamp"?(ue=!ue,F.switch(),g.spot.intensity=ue?9:0,g.warm.intensity=ue?.6:0,g.bulbMat.color.set(ue?16769704:3354664),ue&&g.bulbMat.color.multiplyScalar(3),pt.checkUV()):ke==="poster"?(De=ee.idx,he.value="",he.click()):ke==="park"?W("park"):ke==="wall"?W("wall"):ke==="item"?yn(ee.item):ke==="drawer"?bt(pt.toggleDrawer()?"Something's in here.":""):ke==="keyboard"?pt.toggleKeyboard():ke==="switch"?pt.toggleCeil():ke==="uv"?pt.toggleUV():ke==="blinds"?le(!K):ke==="window"?W("window"):ke==="tv"?W("tv"):ke==="radio"?Ot("radioPanel"):ke==="lava"?pt.lavaClick():ke==="ghost"?de.poke():ke==="ball"?pt.throwBall():ke==="fairy"?pt.toggleFairy():ke==="clamp"&&pt.toggleClamp()}),he.addEventListener("change",()=>{let L=he.files[0];if(!L)return;let ee=new FileReader;ee.onload=()=>Z(De,ee.result,!0),ee.readAsDataURL(L)});let St=i("toast"),xt=0,pt=e0({scene:o,camera:a,dom:s,W:g,sfx:F,toast:bt,onUse(L,ee){L==="spray"?(Pe.sel(ee),bt("Colour loaded. Go paint."),P(()=>W("wall"))):L==="skate"?P(()=>q()):L==="tape"?(P(),st({id:"tape",name:"noise floor mix",sub:"the tape from the drawer",gen:"tape"})):L==="record"?(P(),st({id:"rec"+ee.v,name:ee.name,sub:"vinyl",gen:"lofi",v:ee.v}),ee.v===5&&pt.secret("bside"),de&&de.say(ee.v===5?"\u2026you played it.":"Good one.")):L==="radio"?P(()=>Ot("radioPanel")):L==="read"?(P(),re(ee)):L==="snap"&&P(()=>setTimeout(()=>{sn=!0,F.click();let ke=document.createElement("div");ke.style.cssText="position:fixed;inset:0;background:#fff;z-index:40;pointer-events:none;transition:opacity .6s",document.body.appendChild(ke),requestAnimationFrame(()=>requestAnimationFrame(()=>{ke.style.opacity=0,setTimeout(()=>ke.remove(),700)})),bt("Snapped. It's in the frame on the desk.")},450))}}),sn=!1;de=a0({scene:o,camera:a,interactive:g.interactive,toast:bt,onCaught:()=>pt.secret("ghost")});let Pn=null,z=0;i("rdPrev").onclick=()=>{z>0&&(z--,ge(),F.click())},i("rdNext").onclick=()=>{z<Pn.pages.length-1?(z++,ge(),F.click()):i("reader").classList.remove("on")},i("rdX").onclick=()=>i("reader").classList.remove("on");let Ue=()=>{i("secrets").textContent=`secrets ${pt.found()}/${pt.total}`};Ue();let He=pt.secret;pt.secret=L=>{He(L),Ue()};let vt=null,Kt="room";pt.onDrop=()=>{Ge(Kt),ct();let L=vt;vt=null,L&&L()},i("insUse").onclick=()=>{let L=i("inspect")._info;L&&L.use&&L.use.fn()},i("insDrop").onclick=()=>P();{let L=new xe(new _t(.44,.24,.18),new Wt({visible:!1}));L.position.set(2.8,1.42,-.9),L.rotation.y=-.6,L.userData.action="radio",o.add(L),g.interactive.push(L)}g.blobs[0].parent.traverse(L=>L.userData.action="lava"),g.interactive.push(g.blobs[0].parent);let K=!1,me=0,ne=r0(o,{interactive:g.interactive});i("tvUrl").value=ne.last||"",i("tvPanel").addEventListener("submit",L=>{L.preventDefault();let ee=ne.play(i("tvUrl").value);i("tvErr").textContent=ee?"":"That link doesn't look like a video. Paste a YouTube, Vimeo or Twitch link, or a direct .mp4.",ee&&(F.click(),se!=="tv"&&W("tv"))}),i("tvOff").onclick=()=>{ne.off(),F.click()},i("tvBack").onclick=()=>W("room");let Be=i("radioPanel");Be.querySelector(".st").innerHTML=af.map(L=>`<button type="button" data-id="${L.id}"><b>${L.name}</b><small>${L.sub}</small></button>`).join(""),V.onState=(L,ee)=>{Be.querySelectorAll(".st button").forEach(ke=>ke.classList.toggle("on",!!L&&ke.dataset.id===L.id)),i("rNow").textContent=L?`${ee==="error"?"can't reach ":ee==="buffering"?"tuning ":"on air \xB7 "}${L.name}`:"off",We.intensity=L?.25:0},Be.querySelector(".st").addEventListener("click",L=>{let ee=L.target.closest("button");if(!ee)return;let ke=af.find(Je=>Je.id===ee.dataset.id);if(V.current&&V.current.id===ke.id){V.stop();return}st(ke)}),i("rForm").addEventListener("submit",L=>{L.preventDefault();let ee=i("rUrl").value.trim();if(!/^https?:\/\//.test(ee)){i("rNow").textContent="Paste a full link that starts with https://";return}st({id:"url",name:ee.replace(/^https?:\/\//,"").slice(0,40),sub:"your link",url:ee})}),i("rOff").onclick=()=>V.stop(),i("rVol").oninput=L=>V.setVol(L.target.value/100);let We=new En(8060864,0,1.2,2);We.position.set(2.62,1.45,-.78),o.add(We);let Qe="";addEventListener("keydown",L=>{L.target.matches&&L.target.matches("input,textarea")||(Qe=(Qe+L.key).slice(-5).toLowerCase(),(Qe==="n0ise"||Qe==="noise")&&(Qe="",Lt()))});let dt=0;i("dock").addEventListener("click",L=>{let ee=L.target.closest("button");if(!ee)return;F.click();let ke=ee.dataset.v;if(se==="inspect"&&P(),ke){W(se===ke?"room":ke);return}if(ee.id==="bRadio"){Ot("radioPanel");return}if(ee.id==="bRoom"&&W("room"),ee.id==="bSpray"&&(se!=="wall"&&W("wall"),Pe.active=!0,Ot("sprayPanel"),i("sprayPanel").classList.contains("on")||(Pe.active=!1)),ee.id==="bFree"){if(se==="skate")return;gt[se]||W("room",.6),et(()=>q("free"));return}ee.id==="bPlay"&&q(),ee.id==="bTime"&&Ot("time")}),i("sprayPanel").addEventListener("click",L=>{L.target.id==="spOk"&&(Pe.active=!1,lt())});let wn=L=>{_=L,V.setMuted(L),v&&(v.gain.value=_?0:.6),i("mute").textContent=_?"sound off":"sound on"};i("mute").onclick=()=>wn(!_),i("reset").onclick=ve,i("skx").onclick=X,i("parkGo").onclick=()=>{F.click(),q()},i("crtTop").onclick=()=>{Re.setCRT(!Re.crtOn),i("crtTop").textContent=Re.crtOn?"CRT on":"CRT off"},i("crtTop").textContent=Re.crtOn?"CRT on":"CRT off";let Qt=n.has("hour")?+n.get("hour"):null,on=i("hourS"),jn=i("hourLive"),ft=i("hourL"),Qn=L=>String(Math.floor(L)).padStart(2,"0")+":"+String(Math.floor(L%1*60)).padStart(2,"0"),Ti=!0,Wn=0,Hs=null;on.oninput=()=>{Qt=+on.value,Zt(Qt)},jn.onclick=()=>{Qt=null,Zt(Bo())},Zt(Qt??Bo());let Fi=0,Jt=i("bar").firstElementChild,qn=i("brandsub"),pi=!1,_n=()=>{pi||(pi=!0,g.props.start((L,ee)=>{L===ee&&(Ti=!0),Jt.style.width=Math.round(L/ee*100)+"%",qn.textContent=L<ee?`dressing the room ${L}/${ee}`:g.props.failed?`room ready \xB7 ${g.props.failed} props offline, stand-ins used`:"room ready"}))},zn=i("splash");i("load").textContent="room ready",i("splash").classList.add("ready");let yi=i("sRemember");yi.checked=!!zh;let Ur=0,Hh=[],pf=L=>{t=L;try{localStorage.setItem("n0ise-quality",L)}catch{}u.enabled=L==="high",r.setPixelRatio(Math.min(devicePixelRatio,L==="high"?2:1)),Mf(),document.querySelectorAll("#sQual button").forEach(ee=>ee.setAttribute("aria-pressed",ee.dataset.q===L))};pf(t),i("sQual").addEventListener("click",L=>{let ee=L.target.closest("button");ee&&pf(ee.dataset.q)}),i("sSound").onclick=()=>{wn(!_),i("sSound").setAttribute("aria-pressed",!_),i("sSound").textContent=_?"Sound off":"Sound on"},window.__n0boot&&window.__n0boot.muted&&(wn(!0),i("sSound").setAttribute("aria-pressed","false"),i("sSound").textContent="Sound off"),(()=>{let L=Bo();i("sTime").textContent=`${Qn(L)} \xB7 ${L>=20||L<6?"night":L<8?"dawn":L<17?"day":"dusk"} outside`})(),i("sEnter").onclick=mf,i("sApps").onclick=()=>{try{yi.checked?localStorage.setItem("n0ise-entry","apps"):localStorage.removeItem("n0ise-entry")}catch{}location.href="desktop.html"},(n.has("skip")||zh==="room"&&n.has("room")||window.__n0boot&&window.__n0boot.enter)&&mf();{let L=navigator.connection||{};L.saveData||/^(slow-2g|2g|3g)$/.test(L.effectiveType||"")||(window.requestIdleCallback||setTimeout)(()=>setTimeout(_n,2500),{timeout:8e3})}let gf=performance.now(),xf=0,vf={getDelta(){let L=performance.now(),ee=(L-gf)/1e3;return gf=L,xf+=Math.min(ee,.05),ee},get elapsedTime(){return xf}},yf=0,_f=0,pl=new O;i("crt").addEventListener("transitionend",()=>{});let Oi=null,Gh=!1,R0=0,Gs=null,lr=null,Vh={renderer:r,pr:1.5,frameId:0};Wh(),addEventListener("resize",Mf),window.N0ISE_ROOM={monitorXY:()=>(a.updateMatrixWorld(!0),Ce.copy(pe).project(a),[(Ce.x+1)/2*innerWidth,(1-Ce.y)/2*innerHeight]),ex:pt,tv:ne,room:V,inspect:yn,putDown:P,setBlinds:le,setPoster:(L,ee)=>Z(L,ee,!0),resetPosters:ve,setHour:L=>{Qt=L,Zt(L)},state:()=>se,scene:o,camera:a,skate:Se,spray:Pe,screenUI:Re,goView:W,enterMonitor:$e,enterSkate:q,props:g.props};{let ke=function(){Oi&&(Oi.stop(),Oi=null),L&&L.setAttribute("aria-pressed","false")},L=i("sGpu");async function ee(){if(!(Oi||Gh)){Gh=!0;try{if(await Ad(!0),Ct.gpu!=="ready")throw new Error(Ct.gpuError||"WebGPU module not ready");let{RsRender:Je}=await Promise.resolve().then(()=>(T0(),E0));Vh.pr=r.getPixelRatio(),Oi=await Je.start(Vh,{gpuState:"ready",mod:Ct.gpuMod,gpuError:Ct.gpuError}),L&&L.setAttribute("aria-pressed","true")}catch(Je){Ct.gpuError=String(Je&&Je.message||Je),Oi=null,L&&L.setAttribute("aria-pressed","false");try{localStorage.removeItem("n0ise-gpu")}catch{}bt("Rust GPU renderer unavailable here, staying on WebGL")}Gh=!1}}L&&(L.onclick=()=>{let Je=!Oi;try{Je?localStorage.setItem("n0ise-gpu","1"):localStorage.removeItem("n0ise-gpu")}catch{}Je?ee():ke()}),(window.requestIdleCallback||setTimeout)(async()=>{if(await Ad(!1),Ct.state==="ready"){Ve=wh(1,1,[0,0,0],[1,1,1],0,1),pt.useRust();let Je=Gm(g.blobs.map(ot=>ot.userData.ph),g.blobs.map(ot=>ot.userData.sp));Je&&(Je.set_targets(K,pt.drawerOpen,pt.kbUp),Je.step(0,0),Gs=Je,pt.setRustAnim(()=>{let ot=Pr(Je.out_ptr(),3);return[ot[1],ot[2]]}))}Td(wd()?4e4:8e3).then(Je=>{if(!Je){Ct.gpu="unavailable";return}L&&(L.hidden=!1),wd()&&ee()})},{timeout:3e3}),window.N0ISE_ROOM.pickCheck=(Je,ot)=>{let At={clientX:Je,clientY:ot},Et=$(At),Nt=Ve;Ve=null;let dn=$(At);return Ve=Nt,[Et&&Et.action||null,dn&&dn.action||null]},window.N0ISE_ROOM.rust=()=>({engine:Ct.state,engineMs:Math.round(Ct.ms),ambient:!!Ve,anim:!!Gs,gpu:Ct.gpu,gpuRender:!!(Oi&&Oi.f),gpuError:Ct.gpuError,error:Ct.error})}}
