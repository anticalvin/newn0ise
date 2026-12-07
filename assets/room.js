var dc="187";var Xf=0,_u=1,qf=2;var xr=1,Yf=2,ho=3,ns=0,Un=1,_n=2,Zn=0,uo=1,Xn=2,yu=3,Mu=4,fc=5;var Ci=100,Kf=101,$f=102,Zf=103,Jf=104,vr=200,jf=201,Qf=202,ep=203,Su=204,bu=205,Ca=206,tp=207,Pa=208,np=209,ip=210,sp=211,rp=212,op=213,ap=214,Fl=0,Bl=1,zl=2,Yr=3,Hl=4,kl=5,Gl=6,Vl=7,pc=0,lp=1,cp=2,is=0,Ia=1,La=2,Da=3,_r=4,Na=5,Ua=6,Oa=7,iu="attached",hp="detached",Eu=300,yr=301,fo=302,mc=303,gc=304,Vn=1e3,Ti=1001,Kr=1002,wn=1003,xc=1004;var Mr=1005;var Bn=1006,po=1007;var Pi=1008;var ii=1009,Tu=1010,wu=1011,mo=1012,vc=1013,Vi=1014,yi=1015,On=1016,_c=1017,yc=1018,Ls=1020,Au=35902,Ru=35899,Cu=1021,Pu=1022,pi=1023,ys=1026,Wi=1027,Mc=1028,Sc=1029,Zs=1030,bc=1031;var Ec=1033,Fa=33776,Ba=33777,za=33778,Ha=33779,Tc=35840,wc=35841,Ac=35842,Rc=35843,Cc=36196,Pc=37492,Ic=37496,Lc=37488,Dc=37489,ka=37490,Nc=37491,Uc=37808,Oc=37809,Fc=37810,Bc=37811,zc=37812,Hc=37813,kc=37814,Gc=37815,Vc=37816,Wc=37817,Xc=37818,qc=37819,Yc=37820,Kc=37821,$c=36492,Zc=36494,Jc=36495,jc=36283,Qc=36284,Ga=36285,eh=36286;var ar=2300,lr=2301,Ul=2302,su=2303,ru=2400,ou=2401,au=2402,up=2500;var Iu=0,Va=1,go=2,dp=3200;var xo=0,fp=1,Ds="",tn="srgb",li="srgb-linear",Zo="linear",en="srgb";var Ol=7680;var pp=519,mp=512,gp=513,xp=514,Lu=515,vp=516,_p=517,Du=518,Nu=519,Uu=35044;var Ou="300 es",wi=2e3,$r=2001;function qm(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function Ym(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function Zr(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function yp(){let i=Zr("canvas");return i.style.display="block",i}var Kd={},Jr=null;function Jo(...i){let e="THREE."+i.shift();Jr?Jr("log",e,...i):console.log(e,...i)}function Mp(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function mt(...i){i=Mp(i);let e="THREE."+i.shift();if(Jr)Jr("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function Et(...i){i=Mp(i);let e="THREE."+i.shift();if(Jr)Jr("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function or(...i){let e=i.join(" ");e in Kd||(Kd[e]=!0,mt(...i))}function Sp(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}var bp={[Fl]:Fl,[zl]:Gl,[Hl]:Hl,[Yr]:kl,[Bl]:Bl,[Gl]:zl,[Vl]:Vl,[kl]:Yr},Zi=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}},ti=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],$d=1234567,qo=Math.PI/180,cr=180/Math.PI;function Xi(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(ti[i&255]+ti[i>>8&255]+ti[i>>16&255]+ti[i>>24&255]+"-"+ti[e&255]+ti[e>>8&255]+"-"+ti[e>>16&15|64]+ti[e>>24&255]+"-"+ti[t&63|128]+ti[t>>8&255]+"-"+ti[t>>16&255]+ti[t>>24&255]+ti[n&255]+ti[n>>8&255]+ti[n>>16&255]+ti[n>>24&255]).toLowerCase()}function zt(i,e,t){return Math.max(e,Math.min(t,i))}function Fu(i,e){return(i%e+e)%e}function Km(i,e,t,n,s){return n+(i-e)*(s-n)/(t-e)}function $m(i,e,t){return i!==e?(t-i)/(e-i):0}function Yo(i,e,t){return(1-t)*i+t*e}function Zm(i,e,t,n){return Yo(i,e,1-Math.exp(-t*n))}function Jm(i,e=1){return e-Math.abs(Fu(i,e*2)-e)}function jm(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*(3-2*i))}function Qm(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*i*(i*(i*6-15)+10))}function e0(i,e){return i+Math.floor(Math.random()*(e-i+1))}function t0(i,e){return i+Math.random()*(e-i)}function n0(i){return i*(.5-Math.random())}function i0(i){i!==void 0&&($d=i);let e=$d+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function s0(i){return i*qo}function r0(i){return i*cr}function o0(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function a0(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function Bu(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function l0(i,e,t,n,s){let r=Math.cos,o=Math.sin,a=r(t/2),l=o(t/2),c=r((e+n)/2),h=o((e+n)/2),u=r((e-n)/2),d=o((e-n)/2),f=r((n-e)/2),m=o((n-e)/2);switch(s){case"XYX":i.set(a*h,l*u,l*d,a*c);break;case"YZY":i.set(l*d,a*h,l*u,a*c);break;case"ZXZ":i.set(l*u,l*d,a*h,a*c);break;case"XZX":i.set(a*h,l*m,l*f,a*c);break;case"YXY":i.set(l*f,a*h,l*m,a*c);break;case"ZYZ":i.set(l*m,l*f,a*h,a*c);break;default:mt("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function th(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function zu(i,e){if(e.constructor===Float32Array)return i;let t=th(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function Hu(i,e){if(e.constructor===Float32Array)return i;let t=th(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}var nh={DEG2RAD:qo,RAD2DEG:cr,generateUUID:Xi,clamp:zt,euclideanModulo:Fu,mapLinear:Km,inverseLerp:$m,lerp:Yo,damp:Zm,pingpong:Jm,smoothstep:jm,smootherstep:Qm,randInt:e0,randFloat:t0,randFloatSpread:n0,seededRandom:i0,degToRad:s0,radToDeg:r0,isPowerOfTwo:o0,ceilPowerOfTwo:a0,floorPowerOfTwo:Bu,setQuaternionFromProperEuler:l0,normalize:Hu,denormalize:zu},Ae=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=zt(this.x,e.x,t.x),this.y=zt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=zt(this.x,e,t),this.y=zt(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(zt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(zt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*s+e.x,this.y=r*s+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},gn=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,o,a){let l=n[s+0],c=n[s+1],h=n[s+2],u=n[s+3],d=r[o+0],f=r[o+1],m=r[o+2],S=r[o+3];if(u!==S||l!==d||c!==f||h!==m){let g=l*d+c*f+h*m+u*S;g<0&&(d=-d,f=-f,m=-m,S=-S,g=-g);let p=1-a;if(g<.9995){let v=Math.acos(g),y=Math.sin(v);p=Math.sin(p*v)/y,a=Math.sin(a*v)/y,l=l*p+d*a,c=c*p+f*a,h=h*p+m*a,u=u*p+S*a}else{l=l*p+d*a,c=c*p+f*a,h=h*p+m*a,u=u*p+S*a;let v=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=v,c*=v,h*=v,u*=v}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,s,r,o){let a=n[s],l=n[s+1],c=n[s+2],h=n[s+3],u=r[o],d=r[o+1],f=r[o+2],m=r[o+3];return e[t]=a*m+h*u+l*f-c*d,e[t+1]=l*m+h*d+c*u-a*f,e[t+2]=c*m+h*f+a*d-l*u,e[t+3]=h*m-a*u-l*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(s/2),u=a(r/2),d=l(n/2),f=l(s/2),m=l(r/2);switch(o){case"XYZ":this._x=d*h*u+c*f*m,this._y=c*f*u-d*h*m,this._z=c*h*m+d*f*u,this._w=c*h*u-d*f*m;break;case"YXZ":this._x=d*h*u+c*f*m,this._y=c*f*u-d*h*m,this._z=c*h*m-d*f*u,this._w=c*h*u+d*f*m;break;case"ZXY":this._x=d*h*u-c*f*m,this._y=c*f*u+d*h*m,this._z=c*h*m+d*f*u,this._w=c*h*u-d*f*m;break;case"ZYX":this._x=d*h*u-c*f*m,this._y=c*f*u+d*h*m,this._z=c*h*m-d*f*u,this._w=c*h*u+d*f*m;break;case"YZX":this._x=d*h*u+c*f*m,this._y=c*f*u+d*h*m,this._z=c*h*m-d*f*u,this._w=c*h*u-d*f*m;break;case"XZY":this._x=d*h*u-c*f*m,this._y=c*f*u-d*h*m,this._z=c*h*m+d*f*u,this._w=c*h*u+d*f*m;break;default:mt("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],h=t[6],u=t[10],d=n+a+u;if(d>0){let f=.5/Math.sqrt(d+1);this._w=.25/f,this._x=(h-l)*f,this._y=(r-c)*f,this._z=(o-s)*f}else if(n>a&&n>u){let f=2*Math.sqrt(1+n-a-u);this._w=(h-l)/f,this._x=.25*f,this._y=(s+o)/f,this._z=(r+c)/f}else if(a>u){let f=2*Math.sqrt(1+a-n-u);this._w=(r-c)/f,this._x=(s+o)/f,this._y=.25*f,this._z=(l+h)/f}else{let f=2*Math.sqrt(1+u-n-a);this._w=(o-s)/f,this._x=(r+c)/f,this._y=(l+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(zt(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+o*a+s*c-r*l,this._y=s*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-s*a,this._w=o*h-n*a-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=this.dot(e);a<0&&(n=-n,s=-s,r=-r,o=-o,a=-a);let l=1-t;if(a<.9995){let c=Math.acos(a),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},F=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Zd.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Zd.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*s-a*n),h=2*(a*t-r*s),u=2*(r*n-o*t);return this.x=t+l*c+o*u-a*h,this.y=n+l*h+a*c-r*u,this.z=s+l*u+r*h-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=zt(this.x,e.x,t.x),this.y=zt(this.y,e.y,t.y),this.z=zt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=zt(this.x,e,t),this.y=zt(this.y,e,t),this.z=zt(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(zt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=s*l-r*a,this.y=r*o-n*l,this.z=n*a-s*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Ch.copy(this).projectOnVector(e),this.sub(Ch)}reflect(e){return this.sub(Ch.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(zt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Ch=new F,Zd=new gn,Rt=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c)}set(e,t,n,s,r,o,a,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=a,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],u=n[7],d=n[2],f=n[5],m=n[8],S=s[0],g=s[3],p=s[6],v=s[1],y=s[4],M=s[7],A=s[2],R=s[5],_=s[8];return r[0]=o*S+a*v+l*A,r[3]=o*g+a*y+l*R,r[6]=o*p+a*M+l*_,r[1]=c*S+h*v+u*A,r[4]=c*g+h*y+u*R,r[7]=c*p+h*M+u*_,r[2]=d*S+f*v+m*A,r[5]=d*g+f*y+m*R,r[8]=d*p+f*M+m*_,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8];return t*o*h-t*a*c-n*r*h+n*a*l+s*r*c-s*o*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=h*o-a*c,d=a*l-h*r,f=c*r-o*l,m=t*u+n*d+s*f;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let S=1/m;return e[0]=u*S,e[1]=(s*c-h*n)*S,e[2]=(a*n-s*o)*S,e[3]=d*S,e[4]=(h*t-s*l)*S,e[5]=(s*r-a*t)*S,e[6]=f*S,e[7]=(n*l-c*t)*S,e[8]=(o*t-n*r)*S,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-s*c,s*l,-s*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return or("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Ph.makeScale(e,t)),this}rotate(e){return or("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Ph.makeRotation(-e)),this}translate(e,t){return or("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Ph.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Ph=new Rt,Jd=new Rt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),jd=new Rt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function c0(){let i={enabled:!0,workingColorSpace:li,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===en&&(s.r=_s(s.r),s.g=_s(s.g),s.b=_s(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===en&&(s.r=qr(s.r),s.g=qr(s.g),s.b=qr(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===Ds?Zo:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[li]:{primaries:e,whitePoint:n,transfer:Zo,toXYZ:Jd,fromXYZ:jd,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:tn},outputColorSpaceConfig:{drawingBufferColorSpace:tn}},[tn]:{primaries:e,whitePoint:n,transfer:en,toXYZ:Jd,fromXYZ:jd,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:tn}}}),i}var Nt=c0();function _s(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function qr(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var Rr,Wl=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Rr===void 0&&(Rr=Zr("canvas")),Rr.width=e.width,Rr.height=e.height;let s=Rr.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Rr}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Zr("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=_s(r[o]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(_s(t[n]/255)*255):t[n]=_s(t[n]);return{data:t,width:e.width,height:e.height}}else return mt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},h0=0,jr=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:h0++}),this.uuid=Xi(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(Ih(s[o].image)):r.push(Ih(s[o]))}else r=Ih(s);n.url=r}return t||(e.images[this.uuid]=n),n}};function Ih(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Wl.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(mt("Texture: Unable to serialize Texture."),{})}var u0=0,Lh=new F,Wn=class i extends Zi{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=Ti,s=Ti,r=Bn,o=Pi,a=pi,l=ii,c=i.DEFAULT_ANISOTROPY,h=Ds){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:u0++}),this.uuid=Xi(),this.name="",this.source=new jr(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Ae(0,0),this.repeat=new Ae(1,1),this.center=new Ae(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Rt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Lh).x}get height(){return this.source.getSize(Lh).y}get depth(){return this.source.getSize(Lh).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){mt(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){mt(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Eu)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Vn:e.x=e.x-Math.floor(e.x);break;case Ti:e.x=e.x<0?0:1;break;case Kr:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Vn:e.y=e.y-Math.floor(e.y);break;case Ti:e.y=e.y<0?0:1;break;case Kr:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Wn.DEFAULT_IMAGE=null;Wn.DEFAULT_MAPPING=Eu;Wn.DEFAULT_ANISOTROPY=1;var on=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,c=l[0],h=l[4],u=l[8],d=l[1],f=l[5],m=l[9],S=l[2],g=l[6],p=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-S)<.01&&Math.abs(m-g)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+S)<.1&&Math.abs(m+g)<.1&&Math.abs(c+f+p-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let y=(c+1)/2,M=(f+1)/2,A=(p+1)/2,R=(h+d)/4,_=(u+S)/4,E=(m+g)/4;return y>M&&y>A?y<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(y),s=R/n,r=_/n):M>A?M<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(M),n=R/s,r=E/s):A<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(A),n=_/r,s=E/r),this.set(n,s,r,t),this}let v=Math.sqrt((g-m)*(g-m)+(u-S)*(u-S)+(d-h)*(d-h));return Math.abs(v)<.001&&(v=1),this.x=(g-m)/v,this.y=(u-S)/v,this.z=(d-h)/v,this.w=Math.acos((c+f+p-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=zt(this.x,e.x,t.x),this.y=zt(this.y,e.y,t.y),this.z=zt(this.z,e.z,t.z),this.w=zt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=zt(this.x,e,t),this.y=zt(this.y,e,t),this.z=zt(this.z,e,t),this.w=zt(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(zt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Xl=class extends Zi{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Bn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new on(0,0,e,t),this.scissorTest=!1,this.viewport=new on(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new Wn({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Bn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new jr(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},An=class extends Xl{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},jo=class extends Wn{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=wn,this.minFilter=wn,this.wrapR=Ti,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var ql=class extends Wn{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=wn,this.minFilter=wn,this.wrapR=Ti,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}};var dt=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,o,a,l,c,h,u,d,f,m,S,g){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c,h,u,d,f,m,S,g)}set(e,t,n,s,r,o,a,l,c,h,u,d,f,m,S,g){let p=this.elements;return p[0]=e,p[4]=t,p[8]=n,p[12]=s,p[1]=r,p[5]=o,p[9]=a,p[13]=l,p[2]=c,p[6]=h,p[10]=u,p[14]=d,p[3]=f,p[7]=m,p[11]=S,p[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/Cr.setFromMatrixColumn(e,0).length(),r=1/Cr.setFromMatrixColumn(e,1).length(),o=1/Cr.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(e.order==="XYZ"){let d=o*h,f=o*u,m=a*h,S=a*u;t[0]=l*h,t[4]=-l*u,t[8]=c,t[1]=f+m*c,t[5]=d-S*c,t[9]=-a*l,t[2]=S-d*c,t[6]=m+f*c,t[10]=o*l}else if(e.order==="YXZ"){let d=l*h,f=l*u,m=c*h,S=c*u;t[0]=d+S*a,t[4]=m*a-f,t[8]=o*c,t[1]=o*u,t[5]=o*h,t[9]=-a,t[2]=f*a-m,t[6]=S+d*a,t[10]=o*l}else if(e.order==="ZXY"){let d=l*h,f=l*u,m=c*h,S=c*u;t[0]=d-S*a,t[4]=-o*u,t[8]=m+f*a,t[1]=f+m*a,t[5]=o*h,t[9]=S-d*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){let d=o*h,f=o*u,m=a*h,S=a*u;t[0]=l*h,t[4]=m*c-f,t[8]=d*c+S,t[1]=l*u,t[5]=S*c+d,t[9]=f*c-m,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){let d=o*l,f=o*c,m=a*l,S=a*c;t[0]=l*h,t[4]=S-d*u,t[8]=m*u+f,t[1]=u,t[5]=o*h,t[9]=-a*h,t[2]=-c*h,t[6]=f*u+m,t[10]=d-S*u}else if(e.order==="XZY"){let d=o*l,f=o*c,m=a*l,S=a*c;t[0]=l*h,t[4]=-u,t[8]=c*h,t[1]=d*u+S,t[5]=o*h,t[9]=f*u-m,t[2]=m*u-f,t[6]=a*h,t[10]=S*u+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(d0,e,f0)}lookAt(e,t,n){let s=this.elements;return gi.subVectors(e,t),gi.lengthSq()===0&&(gi.z=1),gi.normalize(),Fs.crossVectors(n,gi),Fs.lengthSq()===0&&(Math.abs(n.z)===1?gi.x+=1e-4:gi.z+=1e-4,gi.normalize(),Fs.crossVectors(n,gi)),Fs.normalize(),rl.crossVectors(gi,Fs),s[0]=Fs.x,s[4]=rl.x,s[8]=gi.x,s[1]=Fs.y,s[5]=rl.y,s[9]=gi.y,s[2]=Fs.z,s[6]=rl.z,s[10]=gi.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],u=n[5],d=n[9],f=n[13],m=n[2],S=n[6],g=n[10],p=n[14],v=n[3],y=n[7],M=n[11],A=n[15],R=s[0],_=s[4],E=s[8],D=s[12],w=s[1],B=s[5],I=s[9],G=s[13],O=s[2],X=s[6],ee=s[10],Z=s[14],_e=s[3],re=s[7],ve=s[11],me=s[15];return r[0]=o*R+a*w+l*O+c*_e,r[4]=o*_+a*B+l*X+c*re,r[8]=o*E+a*I+l*ee+c*ve,r[12]=o*D+a*G+l*Z+c*me,r[1]=h*R+u*w+d*O+f*_e,r[5]=h*_+u*B+d*X+f*re,r[9]=h*E+u*I+d*ee+f*ve,r[13]=h*D+u*G+d*Z+f*me,r[2]=m*R+S*w+g*O+p*_e,r[6]=m*_+S*B+g*X+p*re,r[10]=m*E+S*I+g*ee+p*ve,r[14]=m*D+S*G+g*Z+p*me,r[3]=v*R+y*w+M*O+A*_e,r[7]=v*_+y*B+M*X+A*re,r[11]=v*E+y*I+M*ee+A*ve,r[15]=v*D+y*G+M*Z+A*me,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],h=e[2],u=e[6],d=e[10],f=e[14],m=e[3],S=e[7],g=e[11],p=e[15],v=l*f-c*d,y=a*f-c*u,M=a*d-l*u,A=o*f-c*h,R=o*d-l*h,_=o*u-a*h;return t*(S*v-g*y+p*M)-n*(m*v-g*A+p*R)+s*(m*y-S*A+p*_)-r*(m*M-S*R+g*_)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],o=e[5],a=e[9],l=e[2],c=e[6],h=e[10];return t*(o*h-a*c)-n*(r*h-a*l)+s*(r*c-o*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=e[9],d=e[10],f=e[11],m=e[12],S=e[13],g=e[14],p=e[15],v=t*a-n*o,y=t*l-s*o,M=t*c-r*o,A=n*l-s*a,R=n*c-r*a,_=s*c-r*l,E=h*S-u*m,D=h*g-d*m,w=h*p-f*m,B=u*g-d*S,I=u*p-f*S,G=d*p-f*g,O=v*G-y*I+M*B+A*w-R*D+_*E;if(O===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let X=1/O;return e[0]=(a*G-l*I+c*B)*X,e[1]=(s*I-n*G-r*B)*X,e[2]=(S*_-g*R+p*A)*X,e[3]=(d*R-u*_-f*A)*X,e[4]=(l*w-o*G-c*D)*X,e[5]=(t*G-s*w+r*D)*X,e[6]=(g*M-m*_-p*y)*X,e[7]=(h*_-d*M+f*y)*X,e[8]=(o*I-a*w+c*E)*X,e[9]=(n*w-t*I-r*E)*X,e[10]=(m*R-S*M+p*v)*X,e[11]=(u*M-h*R-f*v)*X,e[12]=(a*D-o*B-l*E)*X,e[13]=(t*B-n*D+s*E)*X,e[14]=(S*y-m*A-g*v)*X,e[15]=(h*A-u*y+d*v)*X,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,o=e.x,a=e.y,l=e.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-s*l,c*l+s*a,0,c*a+s*l,h*a+n,h*l-s*o,0,c*l-s*a,h*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,o){return this.set(1,n,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,h=o+o,u=a+a,d=r*c,f=r*h,m=r*u,S=o*h,g=o*u,p=a*u,v=l*c,y=l*h,M=l*u,A=n.x,R=n.y,_=n.z;return s[0]=(1-(S+p))*A,s[1]=(f+M)*A,s[2]=(m-y)*A,s[3]=0,s[4]=(f-M)*R,s[5]=(1-(d+p))*R,s[6]=(g+v)*R,s[7]=0,s[8]=(m+y)*_,s[9]=(g-v)*_,s[10]=(1-(d+S))*_,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let o=Cr.set(s[0],s[1],s[2]).length(),a=Cr.set(s[4],s[5],s[6]).length(),l=Cr.set(s[8],s[9],s[10]).length();r<0&&(o=-o),Ui.copy(this);let c=1/o,h=1/a,u=1/l;return Ui.elements[0]*=c,Ui.elements[1]*=c,Ui.elements[2]*=c,Ui.elements[4]*=h,Ui.elements[5]*=h,Ui.elements[6]*=h,Ui.elements[8]*=u,Ui.elements[9]*=u,Ui.elements[10]*=u,t.setFromRotationMatrix(Ui),n.x=o,n.y=a,n.z=l,this}makePerspective(e,t,n,s,r,o,a=wi,l=!1){let c=this.elements,h=2*r/(t-e),u=2*r/(n-s),d=(t+e)/(t-e),f=(n+s)/(n-s),m,S;if(l)m=r/(o-r),S=o*r/(o-r);else if(a===wi)m=-(o+r)/(o-r),S=-2*o*r/(o-r);else if(a===$r)m=-o/(o-r),S=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=m,c[14]=S,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,o,a=wi,l=!1){let c=this.elements,h=2/(t-e),u=2/(n-s),d=-(t+e)/(t-e),f=-(n+s)/(n-s),m,S;if(l)m=1/(o-r),S=o/(o-r);else if(a===wi)m=-2/(o-r),S=-(o+r)/(o-r);else if(a===$r)m=-1/(o-r),S=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=m,c[14]=S,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Cr=new F,Ui=new dt,d0=new F(0,0,0),f0=new F(1,1,1),Fs=new F,rl=new F,gi=new F,Qd=new dt,ef=new gn,ui=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],h=s[9],u=s[2],d=s[6],f=s[10];switch(t){case"XYZ":this._y=Math.asin(zt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-zt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(zt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-zt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(zt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-zt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,f),this._y=0);break;default:mt("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Qd.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Qd,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return ef.setFromEuler(this),this.setFromQuaternion(ef,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ui.DEFAULT_ORDER="XYZ";var Qr=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},p0=0,tf=new F,Pr=new gn,ds=new dt,ol=new F,Do=new F,m0=new F,g0=new gn,nf=new F(1,0,0),sf=new F(0,1,0),rf=new F(0,0,1),of={type:"added"},x0={type:"removed"},Ir={type:"childadded",child:null},Dh={type:"childremoved",child:null},an=class i extends Zi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:p0++}),this.uuid=Xi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new F,t=new ui,n=new gn,s=new F(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new dt},normalMatrix:{value:new Rt}}),this.matrix=new dt,this.matrixWorld=new dt,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Qr,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Pr.setFromAxisAngle(e,t),this.quaternion.multiply(Pr),this}rotateOnWorldAxis(e,t){return Pr.setFromAxisAngle(e,t),this.quaternion.premultiply(Pr),this}rotateX(e){return this.rotateOnAxis(nf,e)}rotateY(e){return this.rotateOnAxis(sf,e)}rotateZ(e){return this.rotateOnAxis(rf,e)}translateOnAxis(e,t){return tf.copy(e).applyQuaternion(this.quaternion),this.position.add(tf.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(nf,e)}translateY(e){return this.translateOnAxis(sf,e)}translateZ(e){return this.translateOnAxis(rf,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ds.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?ol.copy(e):ol.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Do.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ds.lookAt(Do,ol,this.up):ds.lookAt(ol,Do,this.up),this.quaternion.setFromRotationMatrix(ds),s&&(ds.extractRotation(s.matrixWorld),Pr.setFromRotationMatrix(ds),this.quaternion.premultiply(Pr.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Et("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(of),Ir.child=e,this.dispatchEvent(Ir),Ir.child=null):Et("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(x0),Dh.child=e,this.dispatchEvent(Dh),Dh.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ds.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ds.multiply(e.parent.matrixWorld)),e.applyMatrix4(ds),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(of),Ir.child=e,this.dispatchEvent(Ir),Ir.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Do,e,m0),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Do,g0,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let u=l[c];r(e.shapes,u)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));s.material=a}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];s.animations.push(r(e.animations,l))}}if(t){let a=o(e.geometries),l=o(e.materials),c=o(e.textures),h=o(e.images),u=o(e.shapes),d=o(e.skeletons),f=o(e.animations),m=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),f.length>0&&(n.animations=f),m.length>0&&(n.nodes=m)}return n.object=s,n;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};an.DEFAULT_UP=new F(0,1,0);an.DEFAULT_MATRIX_AUTO_UPDATE=!0;an.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var ut=class extends an{constructor(){super(),this.isGroup=!0,this.type="Group"}},v0={type:"move"},eo=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new ut,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new ut,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new F,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new F),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new ut,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new F,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new F,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){o=!0;for(let S of e.hand.values()){let g=t.getJointPose(S,n),p=this._getHandJoint(c,S);g!==null&&(p.matrix.fromArray(g.transform.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=g.radius),p.visible=g!==null}let h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=h.position.distanceTo(u.position),f=.02,m=.005;c.inputState.pinching&&d>f+m?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=f-m&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));a!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.quaternion,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(v0)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new ut;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Ep={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Bs={h:0,s:0,l:0},al={h:0,s:0,l:0};function Nh(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}var $e=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=tn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Nt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=Nt.workingColorSpace){return this.r=e,this.g=t,this.b=n,Nt.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=Nt.workingColorSpace){if(e=Fu(e,1),t=zt(t,0,1),n=zt(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=Nh(o,r,e+1/3),this.g=Nh(o,r,e),this.b=Nh(o,r,e-1/3)}return Nt.colorSpaceToWorking(this,s),this}setStyle(e,t=tn){function n(r){r!==void 0&&parseFloat(r)<1&&mt("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:mt("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);mt("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=tn){let n=Ep[e.toLowerCase()];return n!==void 0?this.setHex(n,t):mt("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=_s(e.r),this.g=_s(e.g),this.b=_s(e.b),this}copyLinearToSRGB(e){return this.r=qr(e.r),this.g=qr(e.g),this.b=qr(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=tn){return Nt.workingToColorSpace(ni.copy(this),e),Math.round(zt(ni.r*255,0,255))*65536+Math.round(zt(ni.g*255,0,255))*256+Math.round(zt(ni.b*255,0,255))}getHexString(e=tn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Nt.workingColorSpace){Nt.workingToColorSpace(ni.copy(this),t);let n=ni.r,s=ni.g,r=ni.b,o=Math.max(n,s,r),a=Math.min(n,s,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let u=o-a;switch(c=h<=.5?u/(o+a):u/(2-o-a),o){case n:l=(s-r)/u+(s<r?6:0);break;case s:l=(r-n)/u+2;break;case r:l=(n-s)/u+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=Nt.workingColorSpace){return Nt.workingToColorSpace(ni.copy(this),t),e.r=ni.r,e.g=ni.g,e.b=ni.b,e}getStyle(e=tn){Nt.workingToColorSpace(ni.copy(this),e);let t=ni.r,n=ni.g,s=ni.b;return e!==tn?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Bs),this.setHSL(Bs.h+e,Bs.s+t,Bs.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Bs),e.getHSL(al);let n=Yo(Bs.h,al.h,t),s=Yo(Bs.s,al.s,t),r=Yo(Bs.l,al.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},ni=new $e;$e.NAMES=Ep;var Qo=class i{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new $e(e),this.density=t}clone(){return new i(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var Ms=class extends an{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new ui,this.environmentIntensity=1,this.environmentRotation=new ui,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Oi=new F,fs=new F,Uh=new F,ps=new F,Lr=new F,Dr=new F,af=new F,Oh=new F,Fh=new F,Bh=new F,zh=new on,Hh=new on,kh=new on,vs=class i{constructor(e=new F,t=new F,n=new F){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),Oi.subVectors(e,t),s.cross(Oi);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){Oi.subVectors(s,t),fs.subVectors(n,t),Uh.subVectors(e,t);let o=Oi.dot(Oi),a=Oi.dot(fs),l=Oi.dot(Uh),c=fs.dot(fs),h=fs.dot(Uh),u=o*c-a*a;if(u===0)return r.set(0,0,0),null;let d=1/u,f=(c*l-a*h)*d,m=(o*h-a*l)*d;return r.set(1-f-m,m,f)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,ps)===null?!1:ps.x>=0&&ps.y>=0&&ps.x+ps.y<=1}static getInterpolation(e,t,n,s,r,o,a,l){return this.getBarycoord(e,t,n,s,ps)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,ps.x),l.addScaledVector(o,ps.y),l.addScaledVector(a,ps.z),l)}static getInterpolatedAttribute(e,t,n,s,r,o){return zh.setScalar(0),Hh.setScalar(0),kh.setScalar(0),zh.fromBufferAttribute(e,t),Hh.fromBufferAttribute(e,n),kh.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(zh,r.x),o.addScaledVector(Hh,r.y),o.addScaledVector(kh,r.z),o}static isFrontFacing(e,t,n,s){return Oi.subVectors(n,t),fs.subVectors(e,t),Oi.cross(fs).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Oi.subVectors(this.c,this.b),fs.subVectors(this.a,this.b),Oi.cross(fs).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,o,a;Lr.subVectors(s,n),Dr.subVectors(r,n),Oh.subVectors(e,n);let l=Lr.dot(Oh),c=Dr.dot(Oh);if(l<=0&&c<=0)return t.copy(n);Fh.subVectors(e,s);let h=Lr.dot(Fh),u=Dr.dot(Fh);if(h>=0&&u<=h)return t.copy(s);let d=l*u-h*c;if(d<=0&&l>=0&&h<=0&&l-h>0)return o=l/(l-h),t.copy(n).addScaledVector(Lr,o);Bh.subVectors(e,r);let f=Lr.dot(Bh),m=Dr.dot(Bh);if(m>=0&&f<=m)return t.copy(r);let S=f*c-l*m;if(S<=0&&c>=0&&m<=0)return a=c/(c-m),t.copy(n).addScaledVector(Dr,a);let g=h*m-f*u;if(g<=0&&u-h>=0&&f-m>=0)return af.subVectors(r,s),a=(u-h)/(u-h+(f-m)),t.copy(s).addScaledVector(af,a);let p=1/(g+S+d);return o=S*p,a=d*p,t.copy(n).addScaledVector(Lr,o).addScaledVector(Dr,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},jn=class{constructor(e=new F(1/0,1/0,1/0),t=new F(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Fi.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Fi.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Fi.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,Fi):Fi.fromBufferAttribute(r,o),Fi.applyMatrix4(e.matrixWorld),this.expandByPoint(Fi);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),ll.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),ll.copy(n.boundingBox)),ll.applyMatrix4(e.matrixWorld),this.union(ll)}let s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Fi),Fi.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(No),cl.subVectors(this.max,No),Nr.subVectors(e.a,No),Ur.subVectors(e.b,No),Or.subVectors(e.c,No),zs.subVectors(Ur,Nr),Hs.subVectors(Or,Ur),nr.subVectors(Nr,Or);let t=[0,-zs.z,zs.y,0,-Hs.z,Hs.y,0,-nr.z,nr.y,zs.z,0,-zs.x,Hs.z,0,-Hs.x,nr.z,0,-nr.x,-zs.y,zs.x,0,-Hs.y,Hs.x,0,-nr.y,nr.x,0];return!Gh(t,Nr,Ur,Or,cl)||(t=[1,0,0,0,1,0,0,0,1],!Gh(t,Nr,Ur,Or,cl))?!1:(hl.crossVectors(zs,Hs),t=[hl.x,hl.y,hl.z],Gh(t,Nr,Ur,Or,cl))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Fi).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Fi).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(ms[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ms[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ms[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ms[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ms[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ms[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ms[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ms[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ms),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ms=[new F,new F,new F,new F,new F,new F,new F,new F],Fi=new F,ll=new jn,Nr=new F,Ur=new F,Or=new F,zs=new F,Hs=new F,nr=new F,No=new F,cl=new F,hl=new F,ir=new F;function Gh(i,e,t,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){ir.fromArray(i,r);let a=s.x*Math.abs(ir.x)+s.y*Math.abs(ir.y)+s.z*Math.abs(ir.z),l=e.dot(ir),c=t.dot(ir),h=n.dot(ir);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}var Hn=new F,ul=new Ae,_0=0,Tn=class extends Zi{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:_0++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=Uu,this.updateRanges=[],this.gpuType=yi,this.version=0,this._normalizationScale=e!==void 0?th(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)ul.fromBufferAttribute(this,t),ul.applyMatrix3(e),this.setXY(t,ul.x,ul.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Hn.fromBufferAttribute(this,t),Hn.applyMatrix3(e),this.setXYZ(t,Hn.x,Hn.y,Hn.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Hn.fromBufferAttribute(this,t),Hn.applyMatrix4(e),this.setXYZ(t,Hn.x,Hn.y,Hn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Hn.fromBufferAttribute(this,t),Hn.applyNormalMatrix(e),this.setXYZ(t,Hn.x,Hn.y,Hn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Hn.fromBufferAttribute(this,t),Hn.transformDirection(e),this.setXYZ(t,Hn.x,Hn.y,Hn.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):zu(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):Hu(e,this.array)}};var ea=class extends Tn{constructor(e,t,n){super(new Uint16Array(e),t,n)}};var ta=class extends Tn{constructor(e,t,n){super(new Uint32Array(e),t,n)}};var Pt=class extends Tn{constructor(e,t,n){super(new Float32Array(e),t,n)}},y0=new jn,Uo=new F,Vh=new F,di=class{constructor(e=new F,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):y0.setFromPoints(e).getCenter(n);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Uo.subVectors(e,this.center);let t=Uo.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Uo,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Vh.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Uo.copy(e.center).add(Vh)),this.expandByPoint(Uo.copy(e.center).sub(Vh))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},M0=0,Ei=new dt,Wh=new an,Fr=new F,xi=new jn,Oo=new jn,$n=new F,Jt=class i extends Zi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:M0++}),this.uuid=Xi(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(qm(e)?ta:ea)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Rt().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Ei.makeRotationFromQuaternion(e),this.applyMatrix4(Ei),this}rotateX(e){return Ei.makeRotationX(e),this.applyMatrix4(Ei),this}rotateY(e){return Ei.makeRotationY(e),this.applyMatrix4(Ei),this}rotateZ(e){return Ei.makeRotationZ(e),this.applyMatrix4(Ei),this}translate(e,t,n){return Ei.makeTranslation(e,t,n),this.applyMatrix4(Ei),this}scale(e,t,n){return Ei.makeScale(e,t,n),this.applyMatrix4(Ei),this}lookAt(e){return Wh.lookAt(e),Wh.updateMatrix(),this.applyMatrix4(Wh.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Fr).negate(),this.translate(Fr.x,Fr.y,Fr.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let o=e[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Pt(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&mt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new jn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Et("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new F(-1/0,-1/0,-1/0),new F(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];xi.setFromBufferAttribute(r),this.morphTargetsRelative?($n.addVectors(this.boundingBox.min,xi.min),this.boundingBox.expandByPoint($n),$n.addVectors(this.boundingBox.max,xi.max),this.boundingBox.expandByPoint($n)):(this.boundingBox.expandByPoint(xi.min),this.boundingBox.expandByPoint(xi.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Et('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new di);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Et("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new F,1/0);return}if(e){let n=this.boundingSphere.center;if(xi.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){let a=t[r];Oo.setFromBufferAttribute(a),this.morphTargetsRelative?($n.addVectors(xi.min,Oo.min),xi.expandByPoint($n),$n.addVectors(xi.max,Oo.max),xi.expandByPoint($n)):(xi.expandByPoint(Oo.min),xi.expandByPoint(Oo.max))}xi.getCenter(n);let s=0;for(let r=0,o=e.count;r<o;r++)$n.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared($n));if(t)for(let r=0,o=t.length;r<o;r++){let a=t[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)$n.fromBufferAttribute(a,c),l&&(Fr.fromBufferAttribute(e,c),$n.add(Fr)),s=Math.max(s,n.distanceToSquared($n))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&Et('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){Et("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==n.count)&&(o=new Tn(new Float32Array(4*n.count),4),this.setAttribute("tangent",o));let a=[],l=[],c=new Uint8Array(n.count);for(let D=0;D<n.count;D++)a[D]=new F,l[D]=new F;let h=new F,u=new F,d=new F,f=new Ae,m=new Ae,S=new Ae,g=new F,p=new F;function v(D,w,B){c[D]=c[w]=c[B]=1,h.fromBufferAttribute(n,D),u.fromBufferAttribute(n,w),d.fromBufferAttribute(n,B),f.fromBufferAttribute(r,D),m.fromBufferAttribute(r,w),S.fromBufferAttribute(r,B),u.sub(h),d.sub(h),m.sub(f),S.sub(f);let I=1/(m.x*S.y-S.x*m.y);isFinite(I)&&(g.copy(u).multiplyScalar(S.y).addScaledVector(d,-m.y).multiplyScalar(I),p.copy(d).multiplyScalar(m.x).addScaledVector(u,-S.x).multiplyScalar(I),a[D].add(g),a[w].add(g),a[B].add(g),l[D].add(p),l[w].add(p),l[B].add(p))}let y=this.groups;y.length===0&&(y=[{start:0,count:e.count}]);for(let D=0,w=y.length;D<w;++D){let B=y[D],I=B.start,G=B.count;for(let O=I,X=I+G;O<X;O+=3)v(e.getX(O+0),e.getX(O+1),e.getX(O+2))}let M=new F,A=new F,R=new F,_=new F;function E(D){R.fromBufferAttribute(s,D),_.copy(R);let w=a[D];M.copy(w),M.sub(R.multiplyScalar(R.dot(w))).normalize(),A.crossVectors(_,w);let I=A.dot(l[D])<0?-1:1;o.setXYZW(D,M.x,M.y,M.z,I)}for(let D=0,w=n.count;D<w;++D)c[D]&&E(D);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new Tn(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,f=n.count;d<f;d++)n.setXYZ(d,0,0,0);let s=new F,r=new F,o=new F,a=new F,l=new F,c=new F,h=new F,u=new F;if(e)for(let d=0,f=e.count;d<f;d+=3){let m=e.getX(d+0),S=e.getX(d+1),g=e.getX(d+2);s.fromBufferAttribute(t,m),r.fromBufferAttribute(t,S),o.fromBufferAttribute(t,g),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),a.fromBufferAttribute(n,m),l.fromBufferAttribute(n,S),c.fromBufferAttribute(n,g),a.add(h),l.add(h),c.add(h),n.setXYZ(m,a.x,a.y,a.z),n.setXYZ(S,l.x,l.y,l.z),n.setXYZ(g,c.x,c.y,c.z)}else for(let d=0,f=t.count;d<f;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)$n.fromBufferAttribute(e,t),$n.normalize(),e.setXYZ(t,$n.x,$n.y,$n.z)}toNonIndexed(){function e(a,l){let c=a.array,h=a.itemSize,u=a.normalized,d=new c.constructor(l.length*h),f=0,m=0;for(let S=0,g=l.length;S<g;S++){a.isInterleavedBufferAttribute?f=l[S]*a.data.stride+a.offset:f=l[S]*h;for(let p=0;p<h;p++)d[m++]=c[f++]}return new Tn(d,h,u)}if(this.index===null)return mt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let a in s){let l=s[a],c=e(l,n);t.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let h=0,u=c.length;h<u;h++){let d=c[h],f=e(d,n);l.push(f)}t.morphAttributes[a]=l}t.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let c=n[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let u=0,d=c.length;u<d;u++){let f=c[u];h.push(f.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(e.data.boundingSphere=a.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],u=r[c];for(let d=0,f=u.length;d<f;d++)h.push(u[d].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let o=e.groups;for(let c=0,h=o.length;c<h;c++){let u=o[c];this.addGroup(u.start,u.count,u.materialIndex)}let a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},hr=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=Uu,this.updateRanges=[],this.version=0,this.uuid=Xi()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=lf(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=lf(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function lf(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=Xi()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}var ai=new F,Vs=class i{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s,this._normalizationScale=e!==void 0?th(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)ai.fromBufferAttribute(this,t),ai.applyMatrix4(e),this.setXYZ(t,ai.x,ai.y,ai.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)ai.fromBufferAttribute(this,t),ai.applyNormalMatrix(e),this.setXYZ(t,ai.x,ai.y,ai.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)ai.fromBufferAttribute(this,t),ai.transformDirection(e),this.setXYZ(t,ai.x,ai.y,ai.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){Jo("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new Tn(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new i(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){Jo("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):zu(e,this.data.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):Hu(e,this.data.array)}},Xh=new F,S0=new F,b0=new Rt,Bi=class{constructor(e=new F(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=Xh.subVectors(n,t).cross(S0.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(Xh),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let o=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(o<0||o>1)?null:t.copy(e.start).addScaledVector(s,o)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||b0.getNormalMatrix(e),s=this.coplanarPoint(Xh).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},E0=0,Qn=class extends Zi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:E0++}),this.uuid=Xi(),this.name="",this.type="Material",this.blending=uo,this.side=ns,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Su,this.blendDst=bu,this.blendEquation=Ci,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new $e(0,0,0),this.blendAlpha=0,this.depthFunc=Yr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=pp,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ol,this.stencilZFail=Ol,this.stencilZPass=Ol,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){mt(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){mt(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(t){let r=s(e.textures),o=s(e.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new $e().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new Bi().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Ae().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Ae().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}},zi=class extends Qn{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new $e(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Br,Fo=new F,zr=new F,Hr=new F,kr=new Ae,Bo=new Ae,Tp=new dt,dl=new F,zo=new F,fl=new F,cf=new Ae,qh=new Ae,hf=new Ae,Ji=class extends an{constructor(e=new zi){if(super(),this.isSprite=!0,this.type="Sprite",Br===void 0){Br=new Jt;let t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new hr(t,5);Br.setIndex([0,1,2,0,2,3]),Br.setAttribute("position",new Vs(n,3,0,!1)),Br.setAttribute("uv",new Vs(n,2,3,!1))}this.geometry=Br,this.material=e,this.center=new Ae(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&Et('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),zr.setFromMatrixScale(this.matrixWorld),Tp.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),Hr.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&zr.multiplyScalar(-Hr.z);let n=this.material.rotation,s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));let o=this.center;pl(dl.set(-.5,-.5,0),Hr,o,zr,s,r),pl(zo.set(.5,-.5,0),Hr,o,zr,s,r),pl(fl.set(.5,.5,0),Hr,o,zr,s,r),cf.set(0,0),qh.set(1,0),hf.set(1,1);let a=e.ray.intersectTriangle(dl,zo,fl,!1,Fo);if(a===null&&(pl(zo.set(-.5,.5,0),Hr,o,zr,s,r),qh.set(0,1),a=e.ray.intersectTriangle(dl,fl,zo,!1,Fo),a===null))return;let l=e.ray.origin.distanceTo(Fo);l<e.near||l>e.far||t.push({distance:l,point:Fo.clone(),uv:vs.getInterpolation(Fo,dl,zo,fl,cf,qh,hf,new Ae),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t}};function pl(i,e,t,n,s,r){kr.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?(Bo.x=r*kr.x-s*kr.y,Bo.y=s*kr.x+r*kr.y):Bo.copy(kr),i.copy(e),i.x+=Bo.x,i.y+=Bo.y,i.applyMatrix4(Tp)}var gs=new F,Yh=new F,ml=new F,gl=new F,Ws=class{constructor(e=new F,t=new F(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,gs)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=gs.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(gs.copy(this.origin).addScaledVector(this.direction,t),gs.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){Yh.copy(e).add(t).multiplyScalar(.5),ml.copy(t).sub(e).normalize(),gl.copy(this.origin).sub(Yh);let r=e.distanceTo(t)*.5,o=-this.direction.dot(ml),a=gl.dot(this.direction),l=-gl.dot(ml),c=gl.lengthSq(),h=Math.abs(1-o*o),u,d,f,m;if(h>0)if(u=o*l-a,d=o*a-l,m=r*h,u>=0)if(d>=-m)if(d<=m){let S=1/h;u*=S,d*=S,f=u*(u+o*d+2*a)+d*(o*u+d+2*l)+c}else d=r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d=-r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;else d<=-m?(u=Math.max(0,-(-o*r+a)),d=u>0?-r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c):d<=m?(u=0,d=Math.min(Math.max(-r,-l),r),f=d*(d+2*l)+c):(u=Math.max(0,-(o*r+a)),d=u>0?r:Math.min(Math.max(-r,-l),r),f=-u*u+d*(d+2*l)+c);else d=o>0?-r:r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(Yh).addScaledVector(ml,d),f}intersectSphere(e,t){if(e.radius<0)return null;gs.subVectors(e.center,this.origin);let n=gs.dot(this.direction),s=gs.dot(gs)-n*n,r=e.radius*e.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,t):this.at(a,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,o,a,l,c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,s=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,s=(e.min.x-d.x)*c),h>=0?(r=(e.min.y-d.y)*h,o=(e.max.y-d.y)*h):(r=(e.max.y-d.y)*h,o=(e.min.y-d.y)*h),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(e.min.z-d.z)*u,l=(e.max.z-d.z)*u):(a=(e.max.z-d.z)*u,l=(e.min.z-d.z)*u),n>l||a>s)||((a>n||n!==n)&&(n=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,gs)!==null}intersectTriangle(e,t,n,s,r){let o=this.origin,a=this.direction,l=a.x,c=a.y,h=a.z,u=e.x-o.x,d=e.y-o.y,f=e.z-o.z,m=t.x-o.x,S=t.y-o.y,g=t.z-o.z,p=n.x-o.x,v=n.y-o.y,y=n.z-o.z,M=Math.abs(l),A=Math.abs(c),R=Math.abs(h),_,E,D,w,B,I,G,O,X,ee,Z,_e;if(M>=A&&M>=R?(D=l,I=u,X=m,_e=p,l>=0?(_=c,E=h,w=d,B=f,G=S,O=g,ee=v,Z=y):(_=h,E=c,w=f,B=d,G=g,O=S,ee=y,Z=v)):A>=R?(D=c,I=d,X=S,_e=v,c>=0?(_=h,E=l,w=f,B=u,G=g,O=m,ee=y,Z=p):(_=l,E=h,w=u,B=f,G=m,O=g,ee=p,Z=y)):(D=h,I=f,X=g,_e=y,h>=0?(_=l,E=c,w=u,B=d,G=m,O=S,ee=p,Z=v):(_=c,E=l,w=d,B=u,G=S,O=m,ee=v,Z=p)),D===0)return null;let re=_/D,ve=E/D,me=1/D,ye=w-re*I,Fe=B-ve*I,pe=G-re*X,we=O-ve*X,Ie=ee-re*_e,Xe=Z-ve*_e,Ce=Ie*we-Xe*pe,Oe=ye*Xe-Fe*Ie,st=pe*Fe-we*ye;if(s){if(Ce<0||Oe<0||st<0)return null}else if((Ce<0||Oe<0||st<0)&&(Ce>0||Oe>0||st>0))return null;let qe=Ce+Oe+st;if(qe===0)return null;let it=me*(Ce*I+Oe*X+st*_e);return(qe>0?it<0:it>0)?null:this.at(it/qe,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Xt=class extends Qn{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new $e(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ui,this.combine=pc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},uf=new dt,sr=new Ws,xl=new di,df=new F,vl=new F,_l=new F,yl=new F,Kh=new F,Ml=new F,ff=new F,Sl=new F,xe=class extends an{constructor(e=new Jt,t=new Xt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let a=this.morphTargetInfluences;if(r&&a){Ml.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=a[l],u=r[l];h!==0&&(Kh.fromBufferAttribute(u,e),o?Ml.addScaledVector(Kh,h):Ml.addScaledVector(Kh.sub(t),h))}t.add(Ml)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),xl.copy(n.boundingSphere),xl.applyMatrix4(r),sr.copy(e.ray).recast(e.near),!(xl.containsPoint(sr.origin)===!1&&(sr.intersectSphere(xl,df)===null||sr.origin.distanceToSquared(df)>(e.far-e.near)**2))&&(uf.copy(r).invert(),sr.copy(e.ray).applyMatrix4(uf),!(n.boundingBox!==null&&sr.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,sr)))}_computeIntersections(e,t,n){let s,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let m=0,S=d.length;m<S;m++){let g=d[m],p=o[g.materialIndex],v=Math.max(g.start,f.start),y=Math.min(a.count,Math.min(g.start+g.count,f.start+f.count));for(let M=v,A=y;M<A;M+=3){let R=a.getX(M),_=a.getX(M+1),E=a.getX(M+2);s=bl(this,p,e,n,c,h,u,R,_,E),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{let m=Math.max(0,f.start),S=Math.min(a.count,f.start+f.count);for(let g=m,p=S;g<p;g+=3){let v=a.getX(g),y=a.getX(g+1),M=a.getX(g+2);s=bl(this,o,e,n,c,h,u,v,y,M),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let m=0,S=d.length;m<S;m++){let g=d[m],p=o[g.materialIndex],v=Math.max(g.start,f.start),y=Math.min(l.count,Math.min(g.start+g.count,f.start+f.count));for(let M=v,A=y;M<A;M+=3){let R=M,_=M+1,E=M+2;s=bl(this,p,e,n,c,h,u,R,_,E),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{let m=Math.max(0,f.start),S=Math.min(l.count,f.start+f.count);for(let g=m,p=S;g<p;g+=3){let v=g,y=g+1,M=g+2;s=bl(this,o,e,n,c,h,u,v,y,M),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}}};function T0(i,e,t,n,s,r,o,a){let l;if(e.side===Un?l=n.intersectTriangle(o,r,s,!0,a):l=n.intersectTriangle(s,r,o,e.side===ns,a),l===null)return null;Sl.copy(a),Sl.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(Sl);return c<t.near||c>t.far?null:{distance:c,point:Sl.clone(),object:i}}function bl(i,e,t,n,s,r,o,a,l,c){i.getVertexPosition(a,vl),i.getVertexPosition(l,_l),i.getVertexPosition(c,yl);let h=T0(i,e,t,n,vl,_l,yl,ff);if(h){let u=new F;vs.getBarycoord(ff,vl,_l,yl,u),s&&(h.uv=vs.getInterpolatedAttribute(s,a,l,c,u,new Ae)),r&&(h.uv1=vs.getInterpolatedAttribute(r,a,l,c,u,new Ae)),o&&(h.normal=vs.getInterpolatedAttribute(o,a,l,c,u,new F),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let d={a,b:l,c,normal:new F,materialIndex:0};vs.getNormal(vl,_l,yl,d.normal),h.face=d,h.barycoord=u}return h}var Ho=new on,pf=new on,mf=new on,w0=new on,gf=new dt,El=new F,$h=new di,xf=new dt,Zh=new Ws,na=class extends xe{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=iu,this.bindMatrix=new dt,this.bindMatrixInverse=new dt,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new jn),this.boundingBox.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,El),this.boundingBox.expandByPoint(El)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new di),this.boundingSphere.makeEmpty();let t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,El),this.boundingSphere.expandByPoint(El)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}raycast(e,t){let n=this.material,s=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),$h.copy(this.boundingSphere),$h.applyMatrix4(s),e.ray.intersectsSphere($h)!==!1&&(xf.copy(s).invert(),Zh.copy(e.ray).applyMatrix4(xf),!(this.boundingBox!==null&&Zh.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(e,t,Zh)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new on,t=this.geometry.attributes.skinWeight;for(let n=0,s=t.count;n<s;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r!==1/0?e.multiplyScalar(r):e.set(1,0,0,0),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===iu?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===hp?this.bindMatrixInverse.copy(this.bindMatrix).invert():mt("SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,s=this.geometry;pf.fromBufferAttribute(s.attributes.skinIndex,e),mf.fromBufferAttribute(s.attributes.skinWeight,e),t.isVector4?(Ho.copy(t),t.set(0,0,0,0)):(Ho.set(t.x,t.y,t.z,1),t.set(0,0,0)),Ho.applyMatrix4(this.bindMatrix);for(let r=0;r<4;r++){let o=mf.getComponent(r);if(o!==0){let a=pf.getComponent(r);gf.multiplyMatrices(n.bones[a].matrixWorld,n.boneInverses[a]),t.addScaledVector(w0.copy(Ho).applyMatrix4(gf),o)}}return t.isVector4&&(t.w=Ho.w),t.applyMatrix4(this.bindMatrixInverse)}},to=class extends an{constructor(){super(),this.isBone=!0,this.type="Bone"}},ji=class extends Wn{constructor(e=null,t=1,n=1,s,r,o,a,l,c=wn,h=wn,u,d){super(null,o,a,l,c,h,s,r,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},vf=new dt,A0=new dt,ia=class i{constructor(e=[],t=[]){this.uuid=Xi(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){mt("Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,s=this.bones.length;n<s;n++)this.boneInverses.push(new dt)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let n=new dt;this.bones[e]&&n.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&n.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let n=this.bones[e];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,s=this.boneTexture;for(let r=0,o=e.length;r<o;r++){let a=e[r]?e[r].matrixWorld:A0;vf.multiplyMatrices(a,t[r]),vf.toArray(n,r*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new i(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new ji(t,e,e,pi,yi);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let s=this.bones[t];if(s.name===e)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,s=e.bones.length;n<s;n++){let r=e.bones[n],o=t[r];o===void 0&&(mt("Skeleton: No bone found with UUID:",r),o=new to),this.bones.push(o),this.boneInverses.push(new dt().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let s=0,r=t.length;s<r;s++){let o=t[s];e.bones.push(o.uuid);let a=n[s];e.boneInverses.push(a.toArray())}return e}},Ss=class extends Tn{constructor(e,t,n,s=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Gr=new dt,_f=new dt,Tl=[],yf=new jn,R0=new dt,ko=new xe,Go=new di,Ai=class extends xe{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Ss(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,R0)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new jn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Gr),yf.copy(e.boundingBox).applyMatrix4(Gr),this.boundingBox.union(yf)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new di),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Gr),Go.copy(e.boundingSphere).applyMatrix4(Gr),this.boundingSphere.union(Go)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=e*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(e,t){let n=this.matrixWorld,s=this.count;if(ko.geometry=this.geometry,ko.material=this.material,ko.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Go.copy(this.boundingSphere),Go.applyMatrix4(n),e.ray.intersectsSphere(Go)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Gr),_f.multiplyMatrices(n,Gr),ko.matrixWorld=_f,ko.raycast(e,Tl);for(let o=0,a=Tl.length;o<a;o++){let l=Tl[o];l.instanceId=r,l.object=this,t.push(l)}Tl.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new Ss(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new ji(new Float32Array(s*this.count),s,this.count,Mc,yi));let r=this.morphTexture.source.data.data,o=0;for(let c=0;c<n.length;c++)o+=n[c];let a=this.geometry.morphTargetsRelative?1:1-o,l=s*e;return r[l]=a,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},rr=new di,C0=new Ae(.5,.5),wl=new F,Xs=class{constructor(e=new Bi,t=new Bi,n=new Bi,s=new Bi,r=new Bi,o=new Bi){this.planes=[e,t,n,s,r,o]}set(e,t,n,s,r,o){let a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=wi,n=!1){let s=this.planes,r=e.elements,o=r[0],a=r[1],l=r[2],c=r[3],h=r[4],u=r[5],d=r[6],f=r[7],m=r[8],S=r[9],g=r[10],p=r[11],v=r[12],y=r[13],M=r[14],A=r[15];if(s[0].setComponents(c-o,f-h,p-m,A-v).normalize(),s[1].setComponents(c+o,f+h,p+m,A+v).normalize(),s[2].setComponents(c+a,f+u,p+S,A+y).normalize(),s[3].setComponents(c-a,f-u,p-S,A-y).normalize(),n)s[4].setComponents(l,d,g,M).normalize(),s[5].setComponents(c-l,f-d,p-g,A-M).normalize();else if(s[4].setComponents(c-l,f-d,p-g,A-M).normalize(),t===wi)s[5].setComponents(c+l,f+d,p+g,A+M).normalize();else if(t===$r)s[5].setComponents(l,d,g,M).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),rr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),rr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(rr)}intersectsSprite(e){rr.center.set(0,0,0);let t=C0.distanceTo(e.center);return rr.radius=.7071067811865476+t,rr.applyMatrix4(e.matrixWorld),this.intersectsSphere(rr)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(wl.x=s.normal.x>0?e.max.x:e.min.x,wl.y=s.normal.y>0?e.max.y:e.min.y,wl.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(wl)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Mf=new dt,Yl=class i{constructor(){this.coordinateSystem=wi,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];Mf.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new Xs),n[s].setFromProjectionMatrix(Mf,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new Xs),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}};var no=class extends Qn{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new $e(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},Kl=new F,$l=new F,Sf=new dt,Vo=new Ws,Al=new di,Jh=new F,bf=new F,ur=class extends an{constructor(e=new Jt,t=new no){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)Kl.fromBufferAttribute(t,s-1),$l.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=Kl.distanceTo($l);e.setAttribute("lineDistance",new Pt(n,1))}else mt("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Al.copy(n.boundingSphere),Al.applyMatrix4(s),Al.radius+=r,e.ray.intersectsSphere(Al)===!1)return;Sf.copy(s).invert(),Vo.copy(e.ray).applyMatrix4(Sf);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){let f=Math.max(0,o.start),m=Math.min(h.count,o.start+o.count);for(let S=f,g=m-1;S<g;S+=c){let p=h.getX(S),v=h.getX(S+1),y=Rl(this,e,Vo,l,p,v,S);y&&t.push(y)}if(this.isLineLoop){let S=h.getX(m-1),g=h.getX(f),p=Rl(this,e,Vo,l,S,g,m-1);p&&t.push(p)}}else{let f=Math.max(0,o.start),m=Math.min(d.count,o.start+o.count);for(let S=f,g=m-1;S<g;S+=c){let p=Rl(this,e,Vo,l,S,S+1,S);p&&t.push(p)}if(this.isLineLoop){let S=Rl(this,e,Vo,l,m-1,f,m-1);S&&t.push(S)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function Rl(i,e,t,n,s,r,o){let a=i.geometry.attributes.position;if(Kl.fromBufferAttribute(a,s),$l.fromBufferAttribute(a,r),t.distanceSqToSegment(Kl,$l,Jh,bf)>n)return;Jh.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(Jh);if(!(c<e.near||c>e.far))return{distance:c,point:bf.clone().applyMatrix4(i.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:i}}var Ef=new F,Tf=new F,sa=class extends ur{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)Ef.fromBufferAttribute(t,s),Tf.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Ef.distanceTo(Tf);e.setAttribute("lineDistance",new Pt(n,1))}else mt("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},ra=class extends ur{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type="LineLoop"}},Ri=class extends Qn{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new $e(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},wf=new dt,lu=new Ws,Cl=new di,Pl=new F,Hi=class extends an{constructor(e=new Jt,t=new Ri){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Cl.copy(n.boundingSphere),Cl.applyMatrix4(s),Cl.radius+=r,e.ray.intersectsSphere(Cl)===!1)return;wf.copy(s).invert(),lu.copy(e.ray).applyMatrix4(wf);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=n.index,u=n.attributes.position;if(c!==null){let d=Math.max(0,o.start),f=Math.min(c.count,o.start+o.count);for(let m=d,S=f;m<S;m++){let g=c.getX(m);Pl.fromBufferAttribute(u,g),Af(Pl,g,l,s,e,t,this)}}else{let d=Math.max(0,o.start),f=Math.min(u.count,o.start+o.count);for(let m=d,S=f;m<S;m++)Pl.fromBufferAttribute(u,m),Af(Pl,m,l,s,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function Af(i,e,t,n,s,r,o){let a=lu.distanceSqToPoint(i);if(a<t){let l=new F;lu.closestPointToPoint(i,l),l.applyMatrix4(n);let c=s.ray.origin.distanceTo(l);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:o})}}var oa=class extends Wn{constructor(e=[],t=yr,n,s,r,o,a,l,c,h){super(e,t,n,s,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},vi=class extends Wn{constructor(e,t,n,s,r,o,a,l,c){super(e,t,n,s,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}};var ki=class extends Wn{constructor(e,t,n=Vi,s,r,o,a=wn,l=wn,c,h=ys,u=1){if(h!==ys&&h!==Wi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:e,height:t,depth:u};super(d,s,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new jr(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},aa=class extends ki{constructor(e,t=Vi,n=yr,s,r,o=wn,a=wn,l,c=ys){let h={width:e,height:e,depth:1},u=[h,h,h,h,h,h];super(e,e,t,n,s,r,o,a,l,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},la=class extends Wn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},xt=class i extends Jt{constructor(e=1,t=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],h=[],u=[],d=0,f=0;m("z","y","x",-1,-1,n,t,e,o,r,0),m("z","y","x",1,-1,n,t,-e,o,r,1),m("x","z","y",1,1,e,n,t,s,o,2),m("x","z","y",1,-1,e,n,-t,s,o,3),m("x","y","z",1,-1,e,t,n,s,r,4),m("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Pt(c,3)),this.setAttribute("normal",new Pt(h,3)),this.setAttribute("uv",new Pt(u,2));function m(S,g,p,v,y,M,A,R,_,E,D){let w=M/_,B=A/E,I=M/2,G=A/2,O=R/2,X=_+1,ee=E+1,Z=0,_e=0,re=new F;for(let ve=0;ve<ee;ve++){let me=ve*B-G;for(let ye=0;ye<X;ye++){let Fe=ye*w-I;re[S]=Fe*v,re[g]=me*y,re[p]=O,c.push(re.x,re.y,re.z),re[S]=0,re[g]=0,re[p]=R>0?1:-1,h.push(re.x,re.y,re.z),u.push(ye/_),u.push(1-ve/E),Z+=1}}for(let ve=0;ve<E;ve++)for(let me=0;me<_;me++){let ye=d+me+X*ve,Fe=d+me+X*(ve+1),pe=d+(me+1)+X*(ve+1),we=d+(me+1)+X*ve;l.push(ye,Fe,we),l.push(Fe,pe,we),_e+=6}a.addGroup(f,_e,D),f+=_e,d+=Z}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},ca=class i extends Jt{constructor(e=1,t=1,n=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:n,radialSegments:s,heightSegments:r},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));let o=[],a=[],l=[],c=[],h=t/2,u=Math.PI/2*e,d=t,f=2*u+d,m=n*2+r,S=s+1,g=new F,p=new F;for(let v=0;v<=m;v++){let y=0,M=0,A=0,R=0;if(v<=n){let D=v/n,w=D*Math.PI/2;M=-h-e*Math.cos(w),A=e*Math.sin(w),R=-e*Math.cos(w),y=D*u}else if(v<=n+r){let D=(v-n)/r;M=-h+D*t,A=e,R=0,y=u+D*d}else{let D=(v-n-r)/n,w=D*Math.PI/2;M=h+e*Math.sin(w),A=e*Math.cos(w),R=e*Math.sin(w),y=u+d+D*u}let _=Math.max(0,Math.min(1,y/f)),E=0;v===0?E=.5/s:v===m&&(E=-.5/s);for(let D=0;D<=s;D++){let w=D/s,B=w*Math.PI*2,I=Math.sin(B),G=Math.cos(B);p.x=-A*G,p.y=M,p.z=A*I,a.push(p.x,p.y,p.z),g.set(-A*G,R,A*I),g.normalize(),l.push(g.x,g.y,g.z),c.push(w+E,_)}if(v>0){let D=(v-1)*S;for(let w=0;w<s;w++){let B=D+w,I=D+w+1,G=v*S+w,O=v*S+w+1;o.push(B,I,G),o.push(I,O,G)}}}this.setIndex(o),this.setAttribute("position",new Pt(a,3)),this.setAttribute("normal",new Pt(l,3)),this.setAttribute("uv",new Pt(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},Qi=class i extends Jt{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);let r=[],o=[],a=[],l=[],c=new F,h=new Ae;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let u=0,d=3;u<=t;u++,d+=3){let f=n+u/t*s;c.x=e*Math.cos(f),c.y=e*Math.sin(f),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[d]/e+1)/2,h.y=(o[d+1]/e+1)/2,l.push(h.x,h.y)}for(let u=1;u<=t;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new Pt(o,3)),this.setAttribute("normal",new Pt(a,3)),this.setAttribute("uv",new Pt(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Lt=class i extends Jt{constructor(e=1,t=1,n=1,s=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],d=[],f=[],m=0,S=[],g=n/2,p=0;v(),o===!1&&(e>0&&y(!0),t>0&&y(!1)),this.setIndex(h),this.setAttribute("position",new Pt(u,3)),this.setAttribute("normal",new Pt(d,3)),this.setAttribute("uv",new Pt(f,2));function v(){let M=new F,A=new F,R=0,_=(t-e)/n;for(let E=0;E<=r;E++){let D=[],w=E/r,B=w*(t-e)+e;for(let I=0;I<=s;I++){let G=I/s,O=G*l+a,X=Math.sin(O),ee=Math.cos(O);A.x=B*X,A.y=-w*n+g,A.z=B*ee,u.push(A.x,A.y,A.z),M.set(X,_,ee).normalize(),d.push(M.x,M.y,M.z),f.push(G,1-w),D.push(m++)}S.push(D)}for(let E=0;E<s;E++)for(let D=0;D<r;D++){let w=S[D][E],B=S[D+1][E],I=S[D+1][E+1],G=S[D][E+1];(e>0||D!==0)&&(h.push(w,B,G),R+=3),(t>0||D!==r-1)&&(h.push(B,I,G),R+=3)}c.addGroup(p,R,0),p+=R}function y(M){let A=m,R=new Ae,_=new F,E=0,D=M===!0?e:t,w=M===!0?1:-1;for(let I=1;I<=s;I++)u.push(0,g*w,0),d.push(0,w,0),f.push(.5,.5),m++;let B=m;for(let I=0;I<=s;I++){let O=I/s*l+a,X=Math.cos(O),ee=Math.sin(O);_.x=D*ee,_.y=g*w,_.z=D*X,u.push(_.x,_.y,_.z),d.push(0,w,0),R.x=X*.5+.5,R.y=ee*.5*w+.5,f.push(R.x,R.y),m++}for(let I=0;I<s;I++){let G=A+I,O=B+I;M===!0?h.push(O,O+1,G):h.push(O+1,O,G),E+=3}c.addGroup(p,E,M===!0?1:2),p+=E}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},bs=class i extends Lt{constructor(e=1,t=1,n=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,n,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new i(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Zl=class i extends Jt{constructor(e=[],t=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:s};let r=[],o=[];a(s),c(n),h(),this.setAttribute("position",new Pt(r,3)),this.setAttribute("normal",new Pt(r.slice(),3)),this.setAttribute("uv",new Pt(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(v){let y=new F,M=new F,A=new F;for(let R=0;R<t.length;R+=3)f(t[R+0],y),f(t[R+1],M),f(t[R+2],A),l(y,M,A,v)}function l(v,y,M,A){let R=A+1,_=[];for(let E=0;E<=R;E++){_[E]=[];let D=v.clone().lerp(M,E/R),w=y.clone().lerp(M,E/R),B=R-E;for(let I=0;I<=B;I++)I===0&&E===R?_[E][I]=D:_[E][I]=D.clone().lerp(w,I/B)}for(let E=0;E<R;E++)for(let D=0;D<2*(R-E)-1;D++){let w=Math.floor(D/2);D%2===0?(d(_[E][w+1]),d(_[E+1][w]),d(_[E][w])):(d(_[E][w+1]),d(_[E+1][w+1]),d(_[E+1][w]))}}function c(v){let y=new F;for(let M=0;M<r.length;M+=3)y.x=r[M+0],y.y=r[M+1],y.z=r[M+2],y.normalize().multiplyScalar(v),r[M+0]=y.x,r[M+1]=y.y,r[M+2]=y.z}function h(){let v=new F;for(let y=0;y<r.length;y+=3){v.x=r[y+0],v.y=r[y+1],v.z=r[y+2];let M=g(v)/2/Math.PI+.5,A=p(v)/Math.PI+.5;o.push(M,1-A)}m(),u()}function u(){for(let v=0;v<o.length;v+=6){let y=o[v+0],M=o[v+2],A=o[v+4],R=Math.max(y,M,A),_=Math.min(y,M,A);R>.9&&_<.1&&(y<.2&&(o[v+0]+=1),M<.2&&(o[v+2]+=1),A<.2&&(o[v+4]+=1))}}function d(v){r.push(v.x,v.y,v.z)}function f(v,y){let M=v*3;y.x=e[M+0],y.y=e[M+1],y.z=e[M+2]}function m(){let v=new F,y=new F,M=new F,A=new F,R=new Ae,_=new Ae,E=new Ae;for(let D=0,w=0;D<r.length;D+=9,w+=6){v.set(r[D+0],r[D+1],r[D+2]),y.set(r[D+3],r[D+4],r[D+5]),M.set(r[D+6],r[D+7],r[D+8]),R.set(o[w+0],o[w+1]),_.set(o[w+2],o[w+3]),E.set(o[w+4],o[w+5]),A.copy(v).add(y).add(M).divideScalar(3);let B=g(A);S(R,w+0,v,B),S(_,w+2,y,B),S(E,w+4,M,B)}}function S(v,y,M,A){A<0&&v.x===1&&(o[y]=v.x-1),M.x===0&&M.z===0&&(o[y]=A/2/Math.PI+.5)}function g(v){return Math.atan2(v.z,-v.x)}function p(v){return Math.atan2(-v.y,Math.sqrt(v.x*v.x+v.z*v.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.vertices,e.indices,e.radius,e.detail)}};var _i=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){mt("Curve: .getPoint() not implemented.")}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,s=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)n=this.getPoint(o/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),s=0,r=n.length,o;t?o=t:o=e*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),c=n[s]-o,c<0)a=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===o)return s/(r-1);let h=n[s],d=n[s+1]-h,f=(o-h)/d;return(s+f)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),l=t||(o.isVector2?new Ae:new F);return l.copy(a).sub(o).normalize(),l}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new F,s=[],r=[],o=[],a=new F,l=new dt;for(let f=0;f<=e;f++){let m=f/e;s[f]=this.getTangentAt(m,new F)}r[0]=new F,o[0]=new F;let c=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),d=Math.abs(s[0].z);h<=c&&(c=h,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let f=1;f<=e;f++){if(r[f]=r[f-1].clone(),o[f]=o[f-1].clone(),a.crossVectors(s[f-1],s[f]),a.length()>Number.EPSILON){a.normalize();let m=Math.acos(zt(s[f-1].dot(s[f]),-1,1));r[f].applyMatrix4(l.makeRotationAxis(a,m))}o[f].crossVectors(s[f],r[f])}if(t===!0){let f=Math.acos(zt(r[0].dot(r[e]),-1,1));f/=e,s[0].dot(a.crossVectors(r[0],r[e]))>0&&(f=-f);for(let m=1;m<=e;m++)r[m].applyMatrix4(l.makeRotationAxis(s[m],f*m)),o[m].crossVectors(s[m],r[m])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},io=class extends _i{constructor(e=0,t=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(e,t=new Ae){let n=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+e*r,l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),d=l-this.aX,f=c-this.aY;l=d*h-f*u+this.aX,c=d*u+f*h+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},Jl=class extends io{constructor(e,t,n,s,r,o){super(e,t,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};function ku(){let i=0,e=0,t=0,n=0;function s(r,o,a,l){i=r,e=a,t=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){s(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,u){let d=(o-r)/c-(a-r)/(c+h)+(a-o)/h,f=(a-o)/h-(l-o)/(h+u)+(l-a)/u;d*=h,f*=h,s(o,a,d,f)},calc:function(r){let o=r*r,a=o*r;return i+e*r+t*o+n*a}}}var Rf=new F,Cf=new F,jh=new ku,Qh=new ku,eu=new ku,qs=class extends _i{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new F){let n=t,s=this.points,r=s.length,o=(r-(this.closed?0:1))*e,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=s[(a-1)%r]:(Cf.subVectors(s[0],s[1]).add(s[0]),c=Cf);let u=s[a%r],d=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(Rf.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=Rf),this.curveType==="centripetal"||this.curveType==="chordal"){let f=this.curveType==="chordal"?.5:.25,m=Math.pow(c.distanceToSquared(u),f),S=Math.pow(u.distanceToSquared(d),f),g=Math.pow(d.distanceToSquared(h),f);S<1e-4&&(S=1),m<1e-4&&(m=S),g<1e-4&&(g=S),jh.initNonuniformCatmullRom(c.x,u.x,d.x,h.x,m,S,g),Qh.initNonuniformCatmullRom(c.y,u.y,d.y,h.y,m,S,g),eu.initNonuniformCatmullRom(c.z,u.z,d.z,h.z,m,S,g)}else this.curveType==="catmullrom"&&(jh.initCatmullRom(c.x,u.x,d.x,h.x,this.tension),Qh.initCatmullRom(c.y,u.y,d.y,h.y,this.tension),eu.initCatmullRom(c.z,u.z,d.z,h.z,this.tension));return n.set(jh.calc(l),Qh.calc(l),eu.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new F().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Pf(i,e,t,n,s){let r=(n-e)*.5,o=(s-t)*.5,a=i*i,l=i*a;return(2*t-2*n+r+o)*l+(-3*t+3*n-2*r-o)*a+r*i+t}function P0(i,e){let t=1-i;return t*t*e}function I0(i,e){return 2*(1-i)*i*e}function L0(i,e){return i*i*e}function Ko(i,e,t,n){return P0(i,e)+I0(i,t)+L0(i,n)}function D0(i,e){let t=1-i;return t*t*t*e}function N0(i,e){let t=1-i;return 3*t*t*i*e}function U0(i,e){return 3*(1-i)*i*i*e}function O0(i,e){return i*i*i*e}function $o(i,e,t,n,s){return D0(i,e)+N0(i,t)+U0(i,n)+O0(i,s)}var ha=class extends _i{constructor(e=new Ae,t=new Ae,n=new Ae,s=new Ae){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new Ae){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set($o(e,s.x,r.x,o.x,a.x),$o(e,s.y,r.y,o.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},jl=class extends _i{constructor(e=new F,t=new F,n=new F,s=new F){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new F){let n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set($o(e,s.x,r.x,o.x,a.x),$o(e,s.y,r.y,o.y,a.y),$o(e,s.z,r.z,o.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},ua=class extends _i{constructor(e=new Ae,t=new Ae){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Ae){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Ae){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Ql=class extends _i{constructor(e=new F,t=new F){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new F){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new F){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},da=class extends _i{constructor(e=new Ae,t=new Ae,n=new Ae){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Ae){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(Ko(e,s.x,r.x,o.x),Ko(e,s.y,r.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},fa=class extends _i{constructor(e=new F,t=new F,n=new F){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new F){let n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(Ko(e,s.x,r.x,o.x),Ko(e,s.y,r.y,o.y),Ko(e,s.z,r.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},pa=class extends _i{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Ae){let n=t,s=this.points,r=(s.length-1)*e,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],c=s[o],h=s[o>s.length-2?s.length-1:o+1],u=s[o>s.length-3?s.length-1:o+2];return n.set(Pf(a,l.x,c.x,h.x,u.x),Pf(a,l.y,c.y,h.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new Ae().fromArray(s))}return this}},ec=Object.freeze({__proto__:null,ArcCurve:Jl,CatmullRomCurve3:qs,CubicBezierCurve:ha,CubicBezierCurve3:jl,EllipseCurve:io,LineCurve:ua,LineCurve3:Ql,QuadraticBezierCurve:da,QuadraticBezierCurve3:fa,SplineCurve:pa}),tc=class extends _i{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new ec[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let o=s[r]-n,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let s=0,r=this.curves;s<r.length;s++){let o=r[s],a=o.isEllipseCurve?e*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?e*o.points.length:e,l=o.getPoints(a);for(let c=0;c<l.length;c++){let h=l[c];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(new ec[s.type]().fromJSON(s))}return this.cacheLengths=null,this}},ma=class extends tc{constructor(e){super(),this.type="Path",this.currentPoint=new Ae,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new ua(this.currentPoint.clone(),new Ae(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){let r=new da(this.currentPoint.clone(),new Ae(e,t),new Ae(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,r,o){let a=new ha(this.currentPoint.clone(),new Ae(e,t),new Ae(n,s),new Ae(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),n=new pa(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,r,o){let a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+a,t+l,n,s,r,o),this}absarc(e,t,n,s,r,o){return this.absellipse(e,t,n,n,s,r,o),this}ellipse(e,t,n,s,r,o,a,l){let c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+c,t+h,n,s,r,o,a,l),this}absellipse(e,t,n,s,r,o,a,l){let c=new io(e,t,n,s,r,o,a,l);if(this.curves.length>0){let u=c.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(c);let h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Gi=class extends ma{constructor(e){super(e),this.uuid=Xi(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(new ma().fromJSON(s))}return this}};function F0(i,e,t=2){let n=e&&e.length,s=n?e[0]*t:i.length,r=wp(i,0,s,t,!0),o=[];if(!r||r.next===r.prev)return o;let a,l,c;if(n&&(r=G0(i,e,r,t)),i.length>80*t){a=i[0],l=i[1];let h=a,u=l;for(let d=t;d<s;d+=t){let f=i[d],m=i[d+1];f<a&&(a=f),m<l&&(l=m),f>h&&(h=f),m>u&&(u=m)}c=Math.max(h-a,u-l),c=c!==0?32767/c:0}return ga(r,o,t,a,l,c,0),o}function wp(i,e,t,n,s){let r;if(s===Q0(i,e,t,n)>0)for(let o=e;o<t;o+=n)r=If(o/n|0,i[o],i[o+1],r);else for(let o=t-n;o>=e;o-=n)r=If(o/n|0,i[o],i[o+1],r);return r&&so(r,r.next)&&(va(r),r=r.next),r}function dr(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(so(t,t.next)||Dn(t.prev,t,t.next)===0)){if(va(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function ga(i,e,t,n,s,r,o){if(!i)return;!o&&r&&Y0(i,n,s,r);let a=i;for(;i.prev!==i.next;){let l=i.prev,c=i.next;if(r?z0(i,n,s,r):B0(i)){e.push(l.i,i.i,c.i),va(i),i=c.next,a=c.next;continue}if(i=c,i===a){o?o===1?(i=H0(dr(i),e),ga(i,e,t,n,s,r,2)):o===2&&k0(i,e,t,n,s,r):ga(dr(i),e,t,n,s,r,1);break}}}function B0(i){let e=i.prev,t=i,n=i.next;if(Dn(e,t,n)>=0)return!1;let s=e.x,r=t.x,o=n.x,a=e.y,l=t.y,c=n.y,h=Math.min(s,r,o),u=Math.min(a,l,c),d=Math.max(s,r,o),f=Math.max(a,l,c),m=n.next;for(;m!==e;){if(m.x>=h&&m.x<=d&&m.y>=u&&m.y<=f&&Wo(s,a,r,l,o,c,m.x,m.y)&&Dn(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function z0(i,e,t,n){let s=i.prev,r=i,o=i.next;if(Dn(s,r,o)>=0)return!1;let a=s.x,l=r.x,c=o.x,h=s.y,u=r.y,d=o.y,f=Math.min(a,l,c),m=Math.min(h,u,d),S=Math.max(a,l,c),g=Math.max(h,u,d),p=cu(f,m,e,t,n),v=cu(S,g,e,t,n),y=i.prevZ,M=i.nextZ;for(;y&&y.z>=p&&M&&M.z<=v;){if(y.x>=f&&y.x<=S&&y.y>=m&&y.y<=g&&y!==s&&y!==o&&Wo(a,h,l,u,c,d,y.x,y.y)&&Dn(y.prev,y,y.next)>=0||(y=y.prevZ,M.x>=f&&M.x<=S&&M.y>=m&&M.y<=g&&M!==s&&M!==o&&Wo(a,h,l,u,c,d,M.x,M.y)&&Dn(M.prev,M,M.next)>=0))return!1;M=M.nextZ}for(;y&&y.z>=p;){if(y.x>=f&&y.x<=S&&y.y>=m&&y.y<=g&&y!==s&&y!==o&&Wo(a,h,l,u,c,d,y.x,y.y)&&Dn(y.prev,y,y.next)>=0)return!1;y=y.prevZ}for(;M&&M.z<=v;){if(M.x>=f&&M.x<=S&&M.y>=m&&M.y<=g&&M!==s&&M!==o&&Wo(a,h,l,u,c,d,M.x,M.y)&&Dn(M.prev,M,M.next)>=0)return!1;M=M.nextZ}return!0}function H0(i,e){let t=i;do{let n=t.prev,s=t.next.next;!so(n,s)&&Rp(n,t,t.next,s)&&xa(n,s)&&xa(s,n)&&(e.push(n.i,t.i,s.i),va(t),va(t.next),t=i=s),t=t.next}while(t!==i);return dr(t)}function k0(i,e,t,n,s,r){let o=i;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&Z0(o,a)){let l=Cp(o,a);o=dr(o,o.next),l=dr(l,l.next),ga(o,e,t,n,s,r,0),ga(l,e,t,n,s,r,0);return}a=a.next}o=o.next}while(o!==i)}function G0(i,e,t,n){let s=[];for(let r=0,o=e.length;r<o;r++){let a=e[r]*n,l=r<o-1?e[r+1]*n:i.length,c=wp(i,a,l,n,!1);c===c.next&&(c.steiner=!0),s.push($0(c))}s.sort(V0);for(let r=0;r<s.length;r++)t=W0(s[r],t);return t}function V0(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(e.next.y-e.y)/(e.next.x-e.x);t=n-s}return t}function W0(i,e){let t=X0(i,e);if(!t)return e;let n=Cp(t,i);return dr(n,n.next),dr(t,t.next)}function X0(i,e){let t=e,n=i.x,s=i.y,r=-1/0,o;if(so(i,t))return t;do{if(so(i,t.next))return t.next;if(s<=t.y&&s>=t.next.y&&t.next.y!==t.y){let u=t.x+(s-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(u<=n&&u>r&&(r=u,o=t.x<t.next.x?t:t.next,u===n))return o}t=t.next}while(t!==e);if(!o)return null;let a=o,l=o.x,c=o.y,h=1/0;t=o;do{if(n>=t.x&&t.x>=l&&n!==t.x&&Ap(s<c?n:r,s,l,c,s<c?r:n,s,t.x,t.y)){let u=Math.abs(s-t.y)/(n-t.x);xa(t,i)&&(u<h||u===h&&(t.x>o.x||t.x===o.x&&q0(o,t)))&&(o=t,h=u)}t=t.next}while(t!==a);return o}function q0(i,e){return Dn(i.prev,i,e.prev)<0&&Dn(e.next,i,i.next)<0}function Y0(i,e,t,n){let s=i;do s.z===0&&(s.z=cu(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,K0(s)}function K0(i){let e,t=1;do{let n=i,s;i=null;let r=null;for(e=0;n;){e++;let o=n,a=0;for(let c=0;c<t&&(a++,o=o.nextZ,!!o);c++);let l=t;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||n.z<=o.z)?(s=n,n=n.nextZ,a--):(s=o,o=o.nextZ,l--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=o}r.nextZ=null,t*=2}while(e>1);return i}function cu(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function $0(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function Ap(i,e,t,n,s,r,o,a){return(s-o)*(e-a)>=(i-o)*(r-a)&&(i-o)*(n-a)>=(t-o)*(e-a)&&(t-o)*(r-a)>=(s-o)*(n-a)}function Wo(i,e,t,n,s,r,o,a){return!(i===o&&e===a)&&Ap(i,e,t,n,s,r,o,a)}function Z0(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!J0(i,e)&&(xa(i,e)&&xa(e,i)&&j0(i,e)&&(Dn(i.prev,i,e.prev)||Dn(i,e.prev,e))||so(i,e)&&Dn(i.prev,i,i.next)>0&&Dn(e.prev,e,e.next)>0)}function Dn(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function so(i,e){return i.x===e.x&&i.y===e.y}function Rp(i,e,t,n){let s=Ll(Dn(i,e,t)),r=Ll(Dn(i,e,n)),o=Ll(Dn(t,n,i)),a=Ll(Dn(t,n,e));return!!(s!==r&&o!==a||s===0&&Il(i,t,e)||r===0&&Il(i,n,e)||o===0&&Il(t,i,n)||a===0&&Il(t,e,n))}function Il(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function Ll(i){return i>0?1:i<0?-1:0}function J0(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&Rp(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function xa(i,e){return Dn(i.prev,i,i.next)<0?Dn(i,e,i.next)>=0&&Dn(i,i.prev,e)>=0:Dn(i,e,i.prev)<0||Dn(i,i.next,e)<0}function j0(i,e){let t=i,n=!1,s=(i.x+e.x)/2,r=(i.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function Cp(i,e){let t=hu(i.i,i.x,i.y),n=hu(e.i,e.x,e.y),s=i.next,r=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function If(i,e,t,n){let s=hu(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function va(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function hu(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Q0(i,e,t,n){let s=0;for(let r=e,o=t-n;r<t;r+=n)s+=(i[o]-i[r])*(i[r+1]+i[o+1]),o=r;return s}var uu=class{static triangulate(e,t,n=2){return F0(e,t,n)}},Ki=class i{static area(e){let t=e.length,n=0;for(let s=t-1,r=0;r<t;s=r++)n+=e[s].x*e[r].y-e[r].x*e[s].y;return n*.5}static isClockWise(e){return i.area(e)<0}static triangulateShape(e,t){let n=[],s=[],r=[];Lf(e),Df(n,e);let o=e.length;t.forEach(Lf);for(let l=0;l<t.length;l++)s.push(o),o+=t[l].length,Df(n,t[l]);let a=uu.triangulate(n,s);for(let l=0;l<a.length;l+=3)r.push(a.slice(l,l+3));return r}};function Lf(i){let e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function Df(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}var fr=class i extends Jt{constructor(e=new Gi([new Ae(.5,.5),new Ae(-.5,.5),new Ae(-.5,-.5),new Ae(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,s=[],r=[];for(let a=0,l=e.length;a<l;a++){let c=e[a];o(c)}this.setAttribute("position",new Pt(s,3)),this.setAttribute("uv",new Pt(r,2)),this.computeVertexNormals();function o(a){let l=[],c=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,u=t.depth!==void 0?t.depth:1,d=t.bevelEnabled!==void 0?t.bevelEnabled:!0,f=t.bevelThickness!==void 0?t.bevelThickness:.2,m=t.bevelSize!==void 0?t.bevelSize:f-.1,S=t.bevelOffset!==void 0?t.bevelOffset:0,g=t.bevelSegments!==void 0?t.bevelSegments:3,p=t.extrudePath,v=t.UVGenerator!==void 0?t.UVGenerator:eg,y,M=!1,A,R,_,E;if(p){y=p.getSpacedPoints(h),M=!0,d=!1;let Y=p.isCatmullRomCurve3?p.closed:!1;A=p.computeFrenetFrames(h,Y),R=new F,_=new F,E=new F}d||(g=0,f=0,m=0,S=0);let D=a.extractPoints(c),w=D.shape,B=D.holes;if(!Ki.isClockWise(w)){w=w.reverse();for(let Y=0,K=B.length;Y<K;Y++){let x=B[Y];Ki.isClockWise(x)&&(B[Y]=x.reverse())}}function G(Y){let x=10000000000000001e-36,Me=Y[0];for(let Te=1;Te<=Y.length;Te++){let Ke=Te%Y.length,He=Y[Ke],Ze=He.x-Me.x,ft=He.y-Me.y,tt=Ze*Ze+ft*ft,V=Math.max(Math.abs(He.x),Math.abs(He.y),Math.abs(Me.x),Math.abs(Me.y)),_t=x*V*V;if(tt<=_t){Y.splice(Ke,1),Te--;continue}Me=He}}G(w),B.forEach(G);let O=B.length,X=w;for(let Y=0;Y<O;Y++){let K=B[Y];w=w.concat(K)}function ee(Y,K,x){return K||Et("ExtrudeGeometry: vec does not exist"),Y.clone().addScaledVector(K,x)}let Z=w.length;function _e(Y,K,x){let Me,Te,Ke,He=Y.x-K.x,Ze=Y.y-K.y,ft=x.x-Y.x,tt=x.y-Y.y,V=He*He+Ze*Ze,_t=He*tt-Ze*ft;if(Math.abs(_t)>Number.EPSILON){let nt=Math.sqrt(V),ct=Math.sqrt(ft*ft+tt*tt),De=K.x-Ze/nt,Tt=K.y+He/nt,We=x.x-tt/ct,rt=x.y+ft/ct,U=((We-De)*tt-(rt-Tt)*ft)/(He*tt-Ze*ft);Me=De+He*U-Y.x,Te=Tt+Ze*U-Y.y;let T=Me*Me+Te*Te;if(T<=2)return new Ae(Me,Te);Ke=Math.sqrt(T/2)}else{let nt=!1;He>Number.EPSILON?ft>Number.EPSILON&&(nt=!0):He<-Number.EPSILON?ft<-Number.EPSILON&&(nt=!0):Math.sign(Ze)===Math.sign(tt)&&(nt=!0),nt?(Me=-Ze,Te=He,Ke=Math.sqrt(V)):(Me=He,Te=Ze,Ke=Math.sqrt(V/2))}return new Ae(Me/Ke,Te/Ke)}let re=[];for(let Y=0,K=X.length,x=K-1,Me=Y+1;Y<K;Y++,x++,Me++)x===K&&(x=0),Me===K&&(Me=0),re[Y]=_e(X[Y],X[x],X[Me]);let ve=[],me,ye=re.concat();for(let Y=0,K=O;Y<K;Y++){let x=B[Y];me=[];for(let Me=0,Te=x.length,Ke=Te-1,He=Me+1;Me<Te;Me++,Ke++,He++)Ke===Te&&(Ke=0),He===Te&&(He=0),me[Me]=_e(x[Me],x[Ke],x[He]);ve.push(me),ye=ye.concat(me)}let Fe;if(g===0)Fe=Ki.triangulateShape(X,B);else{let Y=[],K=[];for(let x=0;x<g;x++){let Me=x/g,Te=f*Math.cos(Me*Math.PI/2),Ke=m*Math.sin(Me*Math.PI/2)+S;for(let He=0,Ze=X.length;He<Ze;He++){let ft=ee(X[He],re[He],Ke);Oe(ft.x,ft.y,-Te),Me===0&&Y.push(ft)}for(let He=0,Ze=O;He<Ze;He++){let ft=B[He];me=ve[He];let tt=[];for(let V=0,_t=ft.length;V<_t;V++){let nt=ee(ft[V],me[V],Ke);Oe(nt.x,nt.y,-Te),Me===0&&tt.push(nt)}Me===0&&K.push(tt)}}Fe=Ki.triangulateShape(Y,K)}let pe=Fe.length,we=m+S;for(let Y=0;Y<Z;Y++){let K=d?ee(w[Y],ye[Y],we):w[Y];M?(_.copy(A.normals[0]).multiplyScalar(K.x),R.copy(A.binormals[0]).multiplyScalar(K.y),E.copy(y[0]).add(_).add(R),Oe(E.x,E.y,E.z)):Oe(K.x,K.y,0)}for(let Y=1;Y<=h;Y++)for(let K=0;K<Z;K++){let x=d?ee(w[K],ye[K],we):w[K];M?(_.copy(A.normals[Y]).multiplyScalar(x.x),R.copy(A.binormals[Y]).multiplyScalar(x.y),E.copy(y[Y]).add(_).add(R),Oe(E.x,E.y,E.z)):Oe(x.x,x.y,u/h*Y)}for(let Y=g-1;Y>=0;Y--){let K=Y/g,x=f*Math.cos(K*Math.PI/2),Me=m*Math.sin(K*Math.PI/2)+S;for(let Te=0,Ke=X.length;Te<Ke;Te++){let He=ee(X[Te],re[Te],Me);Oe(He.x,He.y,u+x)}for(let Te=0,Ke=B.length;Te<Ke;Te++){let He=B[Te];me=ve[Te];for(let Ze=0,ft=He.length;Ze<ft;Ze++){let tt=ee(He[Ze],me[Ze],Me);M?Oe(tt.x,tt.y+y[h-1].y,y[h-1].x+x):Oe(tt.x,tt.y,u+x)}}}Ie(),Xe();function Ie(){let Y=s.length/3;if(d){let K=0,x=Z*K;for(let Me=0;Me<pe;Me++){let Te=Fe[Me];st(Te[2]+x,Te[1]+x,Te[0]+x)}K=h+g*2,x=Z*K;for(let Me=0;Me<pe;Me++){let Te=Fe[Me];st(Te[0]+x,Te[1]+x,Te[2]+x)}}else{for(let K=0;K<pe;K++){let x=Fe[K];st(x[2],x[1],x[0])}for(let K=0;K<pe;K++){let x=Fe[K];st(x[0]+Z*h,x[1]+Z*h,x[2]+Z*h)}}n.addGroup(Y,s.length/3-Y,0)}function Xe(){let Y=s.length/3,K=0;Ce(X,K),K+=X.length;for(let x=0,Me=B.length;x<Me;x++){let Te=B[x];Ce(Te,K),K+=Te.length}n.addGroup(Y,s.length/3-Y,1)}function Ce(Y,K){let x=Y.length;for(;--x>=0;){let Me=x,Te=x-1;Te<0&&(Te=Y.length-1);for(let Ke=0,He=h+g*2;Ke<He;Ke++){let Ze=Z*Ke,ft=Z*(Ke+1),tt=K+Me+Ze,V=K+Te+Ze,_t=K+Te+ft,nt=K+Me+ft;qe(tt,V,_t,nt)}}}function Oe(Y,K,x){l.push(Y),l.push(K),l.push(x)}function st(Y,K,x){it(Y),it(K),it(x);let Me=s.length/3,Te=v.generateTopUV(n,s,Me-3,Me-2,Me-1);de(Te[0]),de(Te[1]),de(Te[2])}function qe(Y,K,x,Me){it(Y),it(K),it(Me),it(K),it(x),it(Me);let Te=s.length/3,Ke=v.generateSideWallUV(n,s,Te-6,Te-3,Te-2,Te-1);de(Ke[0]),de(Ke[1]),de(Ke[3]),de(Ke[1]),de(Ke[2]),de(Ke[3])}function it(Y){s.push(l[Y*3+0]),s.push(l[Y*3+1]),s.push(l[Y*3+2])}function de(Y){r.push(Y.x),r.push(Y.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return tg(t,n,e)}static fromJSON(e,t){let n=[];for(let r=0,o=e.shapes.length;r<o;r++){let a=t[e.shapes[r]];n.push(a)}let s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new ec[s.type]().fromJSON(s)),new i(n,e.options)}},eg={generateTopUV:function(i,e,t,n,s){let r=e[t*3],o=e[t*3+1],a=e[n*3],l=e[n*3+1],c=e[s*3],h=e[s*3+1];return[new Ae(r,o),new Ae(a,l),new Ae(c,h)]},generateSideWallUV:function(i,e,t,n,s,r){let o=e[t*3],a=e[t*3+1],l=e[t*3+2],c=e[n*3],h=e[n*3+1],u=e[n*3+2],d=e[s*3],f=e[s*3+1],m=e[s*3+2],S=e[r*3],g=e[r*3+1],p=e[r*3+2];return Math.abs(a-h)<Math.abs(o-c)?[new Ae(o,1-l),new Ae(c,1-u),new Ae(d,1-m),new Ae(S,1-p)]:[new Ae(a,1-l),new Ae(h,1-u),new Ae(f,1-m),new Ae(g,1-p)]}};function tg(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];t.shapes.push(r.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}var pr=class i extends Zl{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new i(e.radius,e.detail)}};var qt=class i extends Jt{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,o=t/2,a=Math.floor(n),l=Math.floor(s),c=a+1,h=l+1,u=e/a,d=t/l,f=[],m=[],S=[],g=[];for(let p=0;p<h;p++){let v=p*d-o;for(let y=0;y<c;y++){let M=y*u-r;m.push(M,-v,0),S.push(0,0,1),g.push(y/a),g.push(1-p/l)}}for(let p=0;p<l;p++)for(let v=0;v<a;v++){let y=v+c*p,M=v+c*(p+1),A=v+1+c*(p+1),R=v+1+c*p;f.push(y,M,R),f.push(M,A,R)}this.setIndex(f),this.setAttribute("position",new Pt(m,3)),this.setAttribute("normal",new Pt(S,3)),this.setAttribute("uv",new Pt(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}};var ro=class i extends Jt{constructor(e=new Gi([new Ae(0,.5),new Ae(-.5,-.5),new Ae(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};let n=[],s=[],r=[],o=[],a=0,l=0;if(Array.isArray(e)===!1)c(e);else for(let h=0;h<e.length;h++)c(e[h]),this.addGroup(a,l,h),a+=l,l=0;this.setIndex(n),this.setAttribute("position",new Pt(s,3)),this.setAttribute("normal",new Pt(r,3)),this.setAttribute("uv",new Pt(o,2));function c(h){let u=s.length/3,d=h.extractPoints(t),f=d.shape,m=d.holes;Ki.isClockWise(f)===!1&&(f=f.reverse());for(let g=0,p=m.length;g<p;g++){let v=m[g];Ki.isClockWise(v)===!0&&(m[g]=v.reverse())}let S=Ki.triangulateShape(f,m);for(let g=0,p=m.length;g<p;g++){let v=m[g];f=f.concat(v)}for(let g=0,p=f.length;g<p;g++){let v=f[g];s.push(v.x,v.y,0),r.push(0,0,1),o.push(v.x,v.y)}for(let g=0,p=S.length;g<p;g++){let v=S[g],y=v[0]+u,M=v[1]+u,A=v[2]+u;n.push(y,M,A),l+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes;return ng(t,e)}static fromJSON(e,t){let n=[];for(let s=0,r=e.shapes.length;s<r;s++){let o=t[e.shapes[s]];n.push(o)}return new i(n,e.curveSegments)}};function ng(i,e){if(e.shapes=[],Array.isArray(i))for(let t=0,n=i.length;t<n;t++){let s=i[t];e.shapes.push(s.uuid)}else e.shapes.push(i.uuid);return e}var xn=class i extends Jt{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let l=Math.min(o+a,Math.PI),c=0,h=[],u=new F,d=new F,f=[],m=[],S=[],g=[];for(let p=0;p<=n;p++){let v=[],y=p/n,M=o+y*a,A=e*Math.cos(M),R=Math.sqrt(e*e-A*A),_=0;p===0&&o===0?_=.5/t:p===n&&l===Math.PI&&(_=-.5/t);for(let E=0;E<=t;E++){let D=E/t,w=s+D*r;u.x=-R*Math.cos(w),u.y=A,u.z=R*Math.sin(w),m.push(u.x,u.y,u.z),d.copy(u).normalize(),S.push(d.x,d.y,d.z),g.push(D+_,1-y),v.push(c++)}h.push(v)}for(let p=0;p<n;p++)for(let v=0;v<t;v++){let y=h[p][v+1],M=h[p][v],A=h[p+1][v],R=h[p+1][v+1];(p!==0||o>0)&&f.push(y,M,R),(p!==n-1||l<Math.PI)&&f.push(M,A,R)}this.setIndex(f),this.setAttribute("position",new Pt(m,3)),this.setAttribute("normal",new Pt(S,3)),this.setAttribute("uv",new Pt(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};var Es=class i extends Jt{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,o=0,a=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:o,thetaLength:a},n=Math.floor(n),s=Math.floor(s);let l=[],c=[],h=[],u=[],d=new F,f=new F,m=new F;for(let S=0;S<=n;S++){let g=o+S/n*a;for(let p=0;p<=s;p++){let v=p/s*r;f.x=(e+t*Math.cos(g))*Math.cos(v),f.y=(e+t*Math.cos(g))*Math.sin(v),f.z=t*Math.sin(g),c.push(f.x,f.y,f.z),d.x=e*Math.cos(v),d.y=e*Math.sin(v),m.subVectors(f,d).normalize(),h.push(m.x,m.y,m.z),u.push(p/s),u.push(S/n)}}for(let S=1;S<=n;S++)for(let g=1;g<=s;g++){let p=(s+1)*S+g-1,v=(s+1)*(S-1)+g-1,y=(s+1)*(S-1)+g,M=(s+1)*S+g;l.push(p,v,M),l.push(v,y,M)}this.setIndex(l),this.setAttribute("position",new Pt(c,3)),this.setAttribute("normal",new Pt(h,3)),this.setAttribute("uv",new Pt(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}};var mr=class i extends Jt{constructor(e=new fa(new F(-1,-1,0),new F(-1,1,0),new F(1,1,0)),t=64,n=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:s,closed:r};let o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new F,l=new F,c=new Ae,h=new F,u=[],d=[],f=[],m=[];S(),this.setIndex(m),this.setAttribute("position",new Pt(u,3)),this.setAttribute("normal",new Pt(d,3)),this.setAttribute("uv",new Pt(f,2));function S(){for(let y=0;y<t;y++)g(y);g(r===!1?t:0),v(),p()}function g(y){h=e.getPointAt(y/t,h);let M=o.normals[y],A=o.binormals[y];for(let R=0;R<=s;R++){let _=R/s*Math.PI*2,E=Math.sin(_),D=-Math.cos(_);l.x=D*M.x+E*A.x,l.y=D*M.y+E*A.y,l.z=D*M.z+E*A.z,l.normalize(),d.push(l.x,l.y,l.z),a.x=h.x+n*l.x,a.y=h.y+n*l.y,a.z=h.z+n*l.z,u.push(a.x,a.y,a.z)}}function p(){for(let y=1;y<=t;y++)for(let M=1;M<=s;M++){let A=(s+1)*(y-1)+(M-1),R=(s+1)*y+(M-1),_=(s+1)*y+M,E=(s+1)*(y-1)+M;m.push(A,R,E),m.push(R,_,E)}}function v(){for(let y=0;y<=t;y++)for(let M=0;M<=s;M++)c.x=y/t,c.y=M/s,f.push(c.x,c.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new i(new ec[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}};function Sr(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(Nf(s))s.isRenderTargetTexture?(mt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(Nf(s[0])){let r=[];for(let o=0,a=s.length;o<a;o++)r[o]=s[o].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function si(i){let e={};for(let t=0;t<i.length;t++){let n=Sr(i[t]);for(let s in n)e[s]=n[s]}return e}function Nf(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function ig(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function Gu(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:Nt.workingColorSpace}var ei={clone:Sr,merge:si},sg=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,rg=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,cn=class extends Qn{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=sg,this.fragmentShader=rg,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Sr(e.uniforms),this.uniformsGroups=ig(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new $e().setHex(s.value);break;case"v2":this.uniforms[n].value=new Ae().fromArray(s.value);break;case"v3":this.uniforms[n].value=new F().fromArray(s.value);break;case"v4":this.uniforms[n].value=new on().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Rt().fromArray(s.value);break;case"m4":this.uniforms[n].value=new dt().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},oo=class extends cn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},pn=class extends Qn{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new $e(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new $e(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=xo,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ui,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},$t=class extends pn{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Ae(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return zt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new $e(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new $e(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new $e(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return or('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){or('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}};var _a=class extends Qn{constructor(e){super(),this.isMeshNormalMaterial=!0,this.type="MeshNormalMaterial",this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=xo,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.flatShading=!1,this.setValues(e)}copy(e){return super.copy(e),this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.flatShading=e.flatShading,this}},ya=class extends Qn{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new $e(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new $e(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=xo,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ui,this.combine=pc,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},nc=class extends Qn{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=dp,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},ic=class extends Qn{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function Gs(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function Xo(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}function og(i){function e(s,r){return i[s]-i[r]}let t=i.length,n=new Array(t);for(let s=0;s!==t;++s)n[s]=s;return n.sort(e),n}function Uf(i,e,t){let n=i.length,s=new i.constructor(n);for(let r=0,o=0;o!==n;++r){let a=t[r]*e;for(let l=0;l!==e;++l)s[o++]=i[a+l]}return s}function ag(i,e,t,n){let s=1,r=i[0];for(;r!==void 0&&r[n]===void 0;)r=i[s++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(e.push(r.time),t.push(...o)),r=i[s++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(e.push(r.time),o.toArray(t,t.length)),r=i[s++];while(r!==void 0);else do o=r[n],o!==void 0&&(e.push(r.time),t.push(o)),r=i[s++];while(r!==void 0)}var es=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<s)){for(let a=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=t[++n],e<s)break e}o=t.length;break t}if(!(e>=r)){let a=t[1];e<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){let a=n+o>>>1;e<t[a]?o=a:n=a+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},sc=class extends es{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ru,endingEnd:ru}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,o=e+1,a=s[r],l=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case ou:r=e,a=2*t-n;break;case au:r=s.length-2,a=t+s[r]-s[r+1];break;default:r=e,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case ou:o=e,l=2*n-t;break;case au:o=1,l=n+s[1]-s[0];break;default:o=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-a),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,m=(n-t)/(s-t),S=m*m,g=S*m,p=-d*g+2*d*S-d*m,v=(1+d)*g+(-1.5-2*d)*S+(-.5+d)*m+1,y=(-1-f)*g+(1.5+f)*S+.5*m,M=f*g-f*S;for(let A=0;A!==a;++A)r[A]=p*o[h+A]+v*o[c+A]+y*o[l+A]+M*o[u+A];return r}},rc=class extends es{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=(n-t)/(s-t),u=1-h;for(let d=0;d!==a;++d)r[d]=o[c+d]*u+o[l+d]*h;return r}},oc=class extends es{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},ac=class extends es{interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this.inTangents,u=this.outTangents;if(!h||!u){let m=(n-t)/(s-t),S=1-m;for(let g=0;g!==a;++g)r[g]=o[c+g]*S+o[l+g]*m;return r}let d=a*2,f=e-1;for(let m=0;m!==a;++m){let S=o[c+m],g=o[l+m],p=f*d+m*2,v=u[p],y=u[p+1],M=e*d+m*2,A=h[M],R=h[M+1],_=cg(n,t,v,A,s);r[m]=Pp(_,S,y,R,g)}return r}};function Pp(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function lg(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function cg(i,e,t,n,s){let r=(i-e)/(s-e);for(let o=0;o<8;o++){let a=Pp(r,e,t,n,s)-i;if(Math.abs(a)<1e-10)break;let l=lg(r,e,t,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}var fi=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=Gs(t,this.TimeBufferType),this.values=Gs(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:Gs(e.times,Array),values:Gs(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),Xo(e.settings)&&(n.settings={inTangents:Gs(e.settings.inTangents,Array),outTangents:Gs(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new oc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new rc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new sc(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new ac(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ar:t=this.InterpolantFactoryMethodDiscrete;break;case lr:t=this.InterpolantFactoryMethodLinear;break;case Ul:t=this.InterpolantFactoryMethodSmooth;break;case su:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return mt("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ar;case this.InterpolantFactoryMethodLinear:return lr;case this.InterpolantFactoryMethodSmooth:return Ul;case this.InterpolantFactoryMethodBezier:return su}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;Xo(this.settings)&&(Of(this.settings.inTangents,e),Of(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;Xo(this.settings)&&(Ff(this.settings.inTangents,e),Ff(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Et("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(Et("KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){Et("KeyframeTrack: Time is not a valid number.",this,a,l),e=!1;break}if(o!==null&&o>l){Et("KeyframeTrack: Out of order keys.",this,a,l,o),e=!1;break}o=l}if(s!==void 0&&Ym(s))for(let a=0,l=s.length;a!==l;++a){let c=s[a];if(isNaN(c)){Et("KeyframeTrack: Value is not a valid number.",this,a,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Ul,r=e.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=e[a],h=e[a+1];if(c!==h&&(a!==1||c!==e[0]))if(s)l=!0;else{let u=a*n,d=u-n,f=u+n;for(let m=0;m!==n;++m){let S=t[u+m];if(S!==t[d+m]||S!==t[f+m]){l=!0;break}}}if(l){if(a!==o){e[o]=e[a];let u=a*n,d=o*n;for(let f=0;f!==n;++f)t[d+f]=t[u+f]}++o}}if(r>0){e[o]=e[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)t[l+c]=t[a+c];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,Xo(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function Of(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function Ff(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}fi.prototype.ValueTypeName="";fi.prototype.TimeBufferType=Float32Array;fi.prototype.ValueBufferType=Float32Array;fi.prototype.DefaultInterpolation=lr;var Ts=class extends fi{constructor(e,t,n){super(e,t,n)}};Ts.prototype.ValueTypeName="bool";Ts.prototype.ValueBufferType=Array;Ts.prototype.DefaultInterpolation=ar;Ts.prototype.InterpolantFactoryMethodLinear=void 0;Ts.prototype.InterpolantFactoryMethodSmooth=void 0;var Ma=class extends fi{constructor(e,t,n,s){super(e,t,n,s)}};Ma.prototype.ValueTypeName="color";var ws=class extends fi{constructor(e,t,n,s){super(e,t,n,s)}};ws.prototype.ValueTypeName="number";var lc=class extends es{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-t)/(s-t),c=e*a;for(let h=c+a;c!==h;c+=4)gn.slerpFlat(r,0,o,c-a,o,c,l);return r}},As=class extends fi{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new lc(this.times,this.values,this.getValueSize(),e)}};As.prototype.ValueTypeName="quaternion";As.prototype.InterpolantFactoryMethodSmooth=void 0;var Rs=class extends fi{constructor(e,t,n){super(e,t,n)}};Rs.prototype.ValueTypeName="string";Rs.prototype.ValueBufferType=Array;Rs.prototype.DefaultInterpolation=ar;Rs.prototype.InterpolantFactoryMethodLinear=void 0;Rs.prototype.InterpolantFactoryMethodSmooth=void 0;var Ys=class extends fi{constructor(e,t,n,s){super(e,t,n,s)}};Ys.prototype.ValueTypeName="vector";var Sa=class{constructor(e="",t=-1,n=[],s=up){this.name=e,this.tracks=n,this.duration=t,this.blendMode=s,this.uuid=Xi(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){let t=[],n=e.tracks,s=1/(e.fps||1);for(let o=0,a=n.length;o!==a;++o)t.push(ug(n[o]).scale(s));let r=new this(e.name,e.duration,t,e.blendMode);return r.uuid=e.uuid,r.userData=JSON.parse(e.userData||"{}"),r}static toJSON(e){let t=[],n=e.tracks,s={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let r=0,o=n.length;r!==o;++r)t.push(fi.toJSON(n[r]));return s}static CreateFromMorphTargetSequence(e,t,n,s){let r=t.length,o=[];for(let a=0;a<r;a++){let l=[],c=[];l.push((a+r-1)%r,a,(a+1)%r),c.push(0,1,0);let h=og(l);l=Uf(l,1,h),c=Uf(c,1,h),!s&&l[0]===0&&(l.push(r),c.push(c[0])),o.push(new ws(".morphTargetInfluences["+t[a].name+"]",l,c).scale(1/n))}return new this(e,-1,o)}static findByName(e,t){let n=e;if(!Array.isArray(e)){let s=e;n=s.geometry&&s.geometry.animations||s.animations}for(let s=0;s<n.length;s++)if(n[s].name===t)return n[s];return null}static CreateClipsFromMorphTargetSequences(e,t,n){let s={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,l=e.length;a<l;a++){let c=e[a],h=c.name.match(r);if(h&&h.length>1){let u=h[1],d=s[u];d||(s[u]=d=[]),d.push(c)}}let o=[];for(let a in s)o.push(this.CreateFromMorphTargetSequence(a,s[a],t,n));return o}resetDuration(){let e=this.tracks,t=0;for(let n=0,s=e.length;n!==s;++n){let r=this.tracks[n];t=Math.max(t,r.times[r.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e=e&&this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){let e=[];for(let n=0;n<this.tracks.length;n++)e.push(this.tracks[n].clone());let t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}};function hg(i){switch(i.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return ws;case"vector":case"vector2":case"vector3":case"vector4":return Ys;case"color":return Ma;case"quaternion":return As;case"bool":case"boolean":return Ts;case"string":return Rs}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+i)}function ug(i){if(i.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");let e=hg(i.type);if(i.times===void 0){let n=[],s=[];ag(i.keys,n,s,"value"),i.times=n,i.values=s}let t;return e.parse!==void 0?t=e.parse(i):t=new e(i.name,i.times,i.values,i.interpolation),Xo(i.settings)&&(t.settings={inTangents:Gs(i.settings.inTangents,Float32Array),outTangents:Gs(i.settings.outTangents,Float32Array)}),t}var $i={enabled:!1,files:{},add:function(i,e){this.enabled!==!1&&(Bf(i)||(this.files[i]=e))},get:function(i){if(this.enabled!==!1&&!Bf(i))return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}};function Bf(i){try{let e=i.slice(i.indexOf(":")+1);return new URL(e).protocol==="blob:"}catch{return!1}}var cc=class{constructor(e,t,n){let s=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){let u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=c.length;u<d;u+=2){let f=c[u],m=c[u+1];if(f.global&&(f.lastIndex=0),f.test(h))return m}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Ip=new cc,ts=class{constructor(e){this.manager=e!==void 0?e:Ip,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};ts.DEFAULT_MATERIAL_NAME="__DEFAULT";var xs={},du=class extends Error{constructor(e,t){super(e),this.response=t}},ao=class extends ts{constructor(e){super(e),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=$i.get(`file:${e}`);if(r!==void 0){this.manager.itemStart(e),setTimeout(()=>{t&&t(r),this.manager.itemEnd(e)},0);return}if(xs[e]!==void 0){xs[e].push({onLoad:t,onProgress:n,onError:s});return}xs[e]=[],xs[e].push({onLoad:t,onProgress:n,onError:s});let o=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),a=this.mimeType,l=this.responseType;fetch(o).then(c=>{if(c.status===200||c.status===0){if(c.status===0&&mt("FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||c.body===void 0||c.body.getReader===void 0)return c;let h=xs[e],u=c.body.getReader(),d=c.headers.get("X-File-Size")||c.headers.get("Content-Length"),f=d?parseInt(d):0,m=f!==0,S=0,g=new ReadableStream({start(p){v();function v(){u.read().then(({done:y,value:M})=>{if(y)p.close();else{S+=M.byteLength;let A=new ProgressEvent("progress",{lengthComputable:m,loaded:S,total:f});for(let R=0,_=h.length;R<_;R++){let E=h[R];E.onProgress&&E.onProgress(A)}p.enqueue(M),v()}},y=>{p.error(y)})}}});return new Response(g)}else throw new du(`fetch for "${c.url}" responded with ${c.status}: ${c.statusText}`,c)}).then(c=>{switch(l){case"arraybuffer":return c.arrayBuffer();case"blob":return c.blob();case"document":return c.text().then(h=>new DOMParser().parseFromString(h,a));case"json":return c.json();default:if(a==="")return c.text();{let u=/charset="?([^;"\s]*)"?/i.exec(a),d=u&&u[1]?u[1].toLowerCase():void 0,f=new TextDecoder(d);return c.arrayBuffer().then(m=>f.decode(m))}}}).then(c=>{$i.add(`file:${e}`,c);let h=xs[e];delete xs[e];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onLoad&&f.onLoad(c)}}).catch(c=>{let h=xs[e];if(h===void 0)throw this.manager.itemError(e),c;delete xs[e];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onError&&f.onError(c)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}};var Vr=new WeakMap,hc=class extends ts{constructor(e){super(e)}load(e,t,n,s){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=$i.get(`image:${e}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(e),setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);else{let u=Vr.get(o);u===void 0&&(u=[],Vr.set(o,u)),u.push({onLoad:t,onError:s})}return o}let a=Zr("img");function l(){h(),t&&t(this);let u=Vr.get(this)||[];for(let d=0;d<u.length;d++){let f=u[d];f.onLoad&&f.onLoad(this)}Vr.delete(this),r.manager.itemEnd(e)}function c(u){h(),s&&s(u),$i.remove(`image:${e}`);let d=Vr.get(this)||[];for(let f=0;f<d.length;f++){let m=d[f];m.onError&&m.onError(u)}Vr.delete(this),r.manager.itemError(e),r.manager.itemEnd(e)}function h(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),$i.add(`image:${e}`,a),r.manager.itemStart(e),a.fetchPriority=this.priority,a.src=e,a}};var ba=class extends ts{constructor(e){super(e)}load(e,t,n,s){let r=new Wn,o=new hc(this.manager);return o.setPriority(this.priority),o.setCache(this.cache),o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(e,function(a){r.image=a,r.needsUpdate=!0,t!==void 0&&t(r)},n,s),r}},Ks=class extends an{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new $e(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Ea=class extends Ks{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(an.DEFAULT_UP),this.updateMatrix(),this.groundColor=new $e(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},tu=new dt,zf=new F,Hf=new F,lo=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ae(512,512),this.mapType=ii,this.map=null,this.mapPass=null,this.matrix=new dt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Xs,this._frameExtents=new Ae(1,1),this._viewportCount=1,this._viewports=[new on(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;zf.setFromMatrixPosition(e.matrixWorld),t.position.copy(zf),Hf.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Hf),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){tu.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(tu,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,o=s?s.z/r.x:1,a=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===$r||e.reversedDepth?t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,1,0,0,0,0,1):t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,.5,.5,0,0,0,1),t.multiply(tu)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Dl=new F,Nl=new gn,Yi=new F,Ta=class extends an{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new dt,this.projectionMatrix=new dt,this.projectionMatrixInverse=new dt,this.coordinateSystem=wi,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Dl,Nl,Yi),Yi.x===1&&Yi.y===1&&Yi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Dl,Nl,Yi.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Dl,Nl,Yi),Yi.x===1&&Yi.y===1&&Yi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Dl,Nl,Yi.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},ks=new F,kf=new Ae,Gf=new Ae,Gn=class extends Ta{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=cr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(qo*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return cr*2*Math.atan(Math.tan(qo*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){ks.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(ks.x,ks.y).multiplyScalar(-e/ks.z),ks.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ks.x,ks.y).multiplyScalar(-e/ks.z)}getViewSize(e,t){return this.getViewBounds(e,kf,Gf),t.subVectors(Gf,kf)}setViewOffset(e,t,n,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(qo*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,t-=o.offsetY*n/c,s*=o.width/l,n*=o.height/c}let a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},fu=class extends lo{constructor(){super(new Gn(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=cr*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},Cs=class extends Ks{constructor(e,t,n=0,s=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(an.DEFAULT_UP),this.updateMatrix(),this.target=new an,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new fu}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},pu=class extends lo{constructor(){super(new Gn(90,1,.5,500)),this.isPointLightShadow=!0}},vn=class extends Ks{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new pu}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},Ps=class extends Ta{constructor(e=-1,t=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,o=n+e,a=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},mu=class extends lo{constructor(){super(new Ps(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},$s=class extends Ks{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(an.DEFAULT_UP),this.updateMatrix(),this.target=new an,this.shadow=new mu}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}};var wa=class extends Ks{constructor(e,t,n=10,s=10){super(e,t),this.isRectAreaLight=!0,this.type="RectAreaLight",this.width=n,this.height=s}get power(){return this.intensity*this.width*this.height*Math.PI}set power(e){this.intensity=e/(this.width*this.height*Math.PI)}copy(e){return super.copy(e),this.width=e.width,this.height=e.height,this}toJSON(e){let t=super.toJSON(e);return t.object.width=this.width,t.object.height=this.height,t}};var Is=class{static extractUrlBase(e){let t=e.lastIndexOf("/");return t===-1?"./":e.slice(0,t+1)}static resolveURL(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}};var nu=new WeakMap,Aa=class extends ts{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&mt("ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&mt("ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let r=this,o=$i.get(`image-bitmap:${e}`);if(o!==void 0){if(r.manager.itemStart(e),o.then){o.then(c=>{nu.has(o)===!0?(s&&s(nu.get(o)),r.manager.itemError(e),r.manager.itemEnd(e)):(t&&t(c),r.manager.itemEnd(e))});return}setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);return}let a={};a.credentials=this.withCredentials||this.crossOrigin!=="anonymous"?"include":"same-origin",a.headers=this.requestHeader,a.priority=this.priority,a.cache=this.cache,a.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let l=fetch(e,a).then(function(c){return c.blob()}).then(function(c){return createImageBitmap(c,Object.assign({},r.options,{colorSpaceConversion:"none"}))}).then(function(c){return $i.add(`image-bitmap:${e}`,c),t&&t(c),r.manager.itemEnd(e),c}).catch(function(c){s&&s(c),nu.set(l,c),$i.remove(`image-bitmap:${e}`),r.manager.itemError(e),r.manager.itemEnd(e)});$i.add(`image-bitmap:${e}`,l),r.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}};var Wr=-90,Xr=1,co=class extends an{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Gn(Wr,Xr,e,t);s.layers=this.layers,this.add(s);let r=new Gn(Wr,Xr,e,t);r.layers=this.layers,this.add(r);let o=new Gn(Wr,Xr,e,t);o.layers=this.layers,this.add(o);let a=new Gn(Wr,Xr,e,t);a.layers=this.layers,this.add(a);let l=new Gn(Wr,Xr,e,t);l.layers=this.layers,this.add(l);let c=new Gn(Wr,Xr,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,o,a,l]=t;for(let c of t)this.remove(c);if(e===wi)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===$r)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,h]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),m=e.xr.enabled;e.xr.enabled=!1;let S=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let g=!1;e.isWebGLRenderer===!0?g=e.state.buffers.depth.getReversed():g=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,2,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,3,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=S,e.setRenderTarget(n,5,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(u,d,f),e.xr.enabled=m,n.texture.needsPMREMUpdate=!0}},uc=class extends Gn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},Ra=class{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=dg.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}};function dg(){this._document.hidden===!1&&this.reset()}var Vu="\\[\\]\\.:\\/",fg=new RegExp("["+Vu+"]","g"),Wu="[^"+Vu+"]",pg="[^"+Vu.replace("\\.","")+"]",mg=/((?:WC+[\/:])*)/.source.replace("WC",Wu),gg=/(WCOD+)?/.source.replace("WCOD",pg),xg=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Wu),vg=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Wu),_g=new RegExp("^"+mg+gg+xg+vg+"$"),yg=["material","materials","bones","map"],gu=class{constructor(e,t,n){let s=n||fn.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},fn=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(fg,"")}static parseTrackName(e){let t=_g.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);yg.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===t||a.uuid===t)return a;let l=n(a.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){mt("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){Et("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Et("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Et("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Et("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Et("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){Et("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){Et("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let o=e[s];if(o===void 0){let c=t.nodeName;Et("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){Et("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Et("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};fn.Composite=gu;fn.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};fn.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};fn.prototype.GetterByBindingType=[fn.prototype._getValue_direct,fn.prototype._getValue_array,fn.prototype._getValue_arrayElement,fn.prototype._getValue_toArray];fn.prototype.SetterByBindingTypeAndVersioning=[[fn.prototype._setValue_direct,fn.prototype._setValue_direct_setNeedsUpdate,fn.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[fn.prototype._setValue_array,fn.prototype._setValue_array_setNeedsUpdate,fn.prototype._setValue_array_setMatrixWorldNeedsUpdate],[fn.prototype._setValue_arrayElement,fn.prototype._setValue_arrayElement_setNeedsUpdate,fn.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[fn.prototype._setValue_fromArray,fn.prototype._setValue_fromArray_setNeedsUpdate,fn.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var HM=new Float32Array(1);var Vf=new dt,gr=class{constructor(e,t,n=0,s=1/0){this.ray=new Ws(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new Qr,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Et("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Vf.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Vf),this}intersectObject(e,t=!0,n=[]){return xu(e,this,n,t),n.sort(Wf),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)xu(e[s],this,n,t);return n.sort(Wf),n}};function Wf(i,e){return i.distance-e.distance}function xu(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){let r=i.children;for(let o=0,a=r.length;o<a;o++)xu(r[o],e,t,!0)}}var vu=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};function Xu(i,e,t,n){let s=Mg(n);switch(t){case Cu:return i*e;case Mc:return i*e/s.components*s.byteLength;case Sc:return i*e/s.components*s.byteLength;case Zs:return i*e*2/s.components*s.byteLength;case bc:return i*e*2/s.components*s.byteLength;case Pu:return i*e*3/s.components*s.byteLength;case pi:return i*e*4/s.components*s.byteLength;case Ec:return i*e*4/s.components*s.byteLength;case Fa:case Ba:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case za:case Ha:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case wc:case Rc:return Math.max(i,16)*Math.max(e,8)/4;case Tc:case Ac:return Math.max(i,8)*Math.max(e,8)/2;case Cc:case Pc:case Lc:case Dc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Ic:case ka:case Nc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Uc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Oc:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Fc:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case Bc:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case zc:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case Hc:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case kc:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case Gc:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case Vc:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case Wc:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case Xc:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case qc:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case Yc:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case Kc:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case $c:case Zc:case Jc:return Math.ceil(i/4)*Math.ceil(e/4)*16;case jc:case Qc:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Ga:case eh:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function Mg(i){switch(i){case ii:case Tu:return{byteLength:1,components:1};case mo:case wu:case On:return{byteLength:2,components:1};case _c:case yc:return{byteLength:2,components:4};case Vi:case vc:case yi:return{byteLength:4,components:1};case Au:case Ru:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:dc}}));typeof window<"u"&&(window.__THREE__?mt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=dc);function Qp(){let i=null,e=!1,t=null,n=null;function s(r,o){n=i.requestAnimationFrame(s),t(r,o)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function Sg(i){let e=new WeakMap;function t(a,l){let c=a.array,h=a.usage,u=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,h),a.onUploadCallback();let f;if(c instanceof Float32Array)f=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)f=i.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)f=i.SHORT;else if(c instanceof Uint32Array)f=i.UNSIGNED_INT;else if(c instanceof Int32Array)f=i.INT;else if(c instanceof Int8Array)f=i.BYTE;else if(c instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:f,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,l,c){let h=l.array,u=l.updateRanges;if(i.bindBuffer(c,a),u.length===0)i.bufferSubData(c,0,h);else{u.sort((f,m)=>f.start-m.start);let d=0;for(let f=1;f<u.length;f++){let m=u[d],S=u[f];S.start<=m.start+m.count+1?m.count=Math.max(m.count,S.start+S.count-m.start):(++d,u[d]=S)}u.length=d+1;for(let f=0,m=u.length;f<m;f++){let S=u[f];i.bufferSubData(c,S.start*h.BYTES_PER_ELEMENT,h,S.start,S.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=e.get(a);l&&(i.deleteBuffer(l.buffer),e.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=e.get(a);(!h||h.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let c=e.get(a);if(c===void 0)e.set(a,t(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}var bg=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Eg=`#ifdef USE_ALPHAHASH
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
#endif`,Tg=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,wg=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Ag=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Rg=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Cg=`#ifdef USE_AOMAP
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
#endif`,Pg=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Ig=`#ifdef USE_BATCHING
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
#endif`,Lg=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Dg=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Ng=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Ug=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Og=`#ifdef USE_IRIDESCENCE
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
#endif`,Fg=`#ifdef USE_BUMPMAP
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
#endif`,Bg=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,zg=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Hg=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,kg=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Gg=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Vg=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Wg=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Xg=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,qg=`#define PI 3.141592653589793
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
} // validated`,Yg=`vec3 transformedNormal = objectNormal;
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
#endif`,Kg=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,$g=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Zg=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Jg=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,jg="gl_FragColor = linearToOutputTexel( gl_FragColor );",Qg=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,ex=`#ifdef USE_ENVMAP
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
#endif`,tx=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,nx=`#ifdef USE_ENVMAP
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
#endif`,ix=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,sx=`#ifdef USE_ENVMAP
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
#endif`,rx=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,ox=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,ax=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,lx=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,cx=`#ifdef USE_GRADIENTMAP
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
}`,hx=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,ux=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,dx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,fx=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,px=`#ifdef USE_ENVMAP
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
#endif`,mx=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,gx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,xx=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,vx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,_x=`PhysicalMaterial material;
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
#endif`,yx=`uniform sampler2D dfgLUT;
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
}`,Mx=`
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
#endif`,Sx=`#if defined( RE_IndirectDiffuse )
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
#endif`,bx=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Ex=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Tx=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,wx=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ax=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Rx=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Cx=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Px=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Ix=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Lx=`#if defined( USE_POINTS_UV )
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
#endif`,Dx=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Nx=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Ux=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Ox=`#if defined( USE_MORPHCOLORS )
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
#endif`,Fx=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Bx=`#ifdef USE_MORPHTARGETS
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
#endif`,zx=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Hx=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,kx=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Gx=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Vx=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Wx=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Xx=`#ifdef USE_NORMALMAP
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
#endif`,qx=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Yx=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Kx=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,$x=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Zx=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Jx=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,jx=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Qx=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ev=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,tv=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,nv=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,iv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,sv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,rv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,ov=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,av=`float getShadowMask() {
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
}`,lv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,cv=`#ifdef USE_SKINNING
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
#endif`,hv=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,uv=`#ifdef USE_SKINNING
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
#endif`,dv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,fv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,pv=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,mv=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,gv=`#ifdef USE_TRANSMISSION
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
#endif`,xv=`#ifdef USE_TRANSMISSION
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
#endif`,vv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,_v=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,yv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Mv=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Sv=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,bv=`uniform sampler2D t2D;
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
}`,Ev=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Tv=`uniform float backgroundBlurriness;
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
}`,wv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Av=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Rv=`#include <common>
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
}`,Cv=`#if DEPTH_PACKING == 3200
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
}`,Pv=`#define DISTANCE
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
}`,Iv=`#define DISTANCE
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
}`,Lv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Dv=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Nv=`uniform float scale;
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
}`,Uv=`uniform vec3 diffuse;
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
}`,Ov=`#include <common>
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
}`,Fv=`uniform vec3 diffuse;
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
}`,Bv=`#define LAMBERT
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
}`,zv=`#define LAMBERT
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
}`,Hv=`#define MATCAP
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
}`,kv=`#define MATCAP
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
}`,Gv=`#define NORMAL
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
}`,Vv=`#define NORMAL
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
}`,Wv=`#define PHONG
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
}`,Xv=`#define PHONG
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
}`,qv=`#define STANDARD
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
}`,Yv=`#define STANDARD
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
}`,Kv=`#define TOON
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
}`,$v=`#define TOON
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
}`,Zv=`uniform float size;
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
}`,Jv=`uniform vec3 diffuse;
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
}`,jv=`#include <common>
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
}`,Qv=`uniform vec3 color;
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
}`,e_=`uniform float rotation;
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
}`,t_=`uniform vec3 diffuse;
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
}`,Ft={alphahash_fragment:bg,alphahash_pars_fragment:Eg,alphamap_fragment:Tg,alphamap_pars_fragment:wg,alphatest_fragment:Ag,alphatest_pars_fragment:Rg,aomap_fragment:Cg,aomap_pars_fragment:Pg,batching_pars_vertex:Ig,batching_vertex:Lg,begin_vertex:Dg,beginnormal_vertex:Ng,bsdfs:Ug,iridescence_fragment:Og,bumpmap_pars_fragment:Fg,clipping_planes_fragment:Bg,clipping_planes_pars_fragment:zg,clipping_planes_pars_vertex:Hg,clipping_planes_vertex:kg,color_fragment:Gg,color_pars_fragment:Vg,color_pars_vertex:Wg,color_vertex:Xg,common:qg,defaultnormal_vertex:Yg,displacementmap_pars_vertex:Kg,displacementmap_vertex:$g,emissivemap_fragment:Zg,emissivemap_pars_fragment:Jg,colorspace_fragment:jg,colorspace_pars_fragment:Qg,envmap_fragment:ex,envmap_common_pars_fragment:tx,envmap_pars_fragment:nx,envmap_pars_vertex:ix,envmap_physical_pars_fragment:px,envmap_vertex:sx,fog_vertex:rx,fog_pars_vertex:ox,fog_fragment:ax,fog_pars_fragment:lx,gradientmap_pars_fragment:cx,lightmap_pars_fragment:hx,lights_lambert_fragment:ux,lights_lambert_pars_fragment:dx,lights_pars_begin:fx,lights_toon_fragment:mx,lights_toon_pars_fragment:gx,lights_phong_fragment:xx,lights_phong_pars_fragment:vx,lights_physical_fragment:_x,lights_physical_pars_fragment:yx,lights_fragment_begin:Mx,lights_fragment_maps:Sx,lights_fragment_end:bx,lightprobes_pars_fragment:Ex,logdepthbuf_fragment:Tx,logdepthbuf_pars_fragment:wx,logdepthbuf_pars_vertex:Ax,logdepthbuf_vertex:Rx,map_fragment:Cx,map_pars_fragment:Px,map_particle_fragment:Ix,map_particle_pars_fragment:Lx,metalnessmap_fragment:Dx,metalnessmap_pars_fragment:Nx,morphinstance_vertex:Ux,morphcolor_vertex:Ox,morphnormal_vertex:Fx,morphtarget_pars_vertex:Bx,morphtarget_vertex:zx,normal_fragment_begin:Hx,normal_fragment_maps:kx,normal_pars_fragment:Gx,normal_pars_vertex:Vx,normal_vertex:Wx,normalmap_pars_fragment:Xx,clearcoat_normal_fragment_begin:qx,clearcoat_normal_fragment_maps:Yx,clearcoat_pars_fragment:Kx,iridescence_pars_fragment:$x,opaque_fragment:Zx,packing:Jx,premultiplied_alpha_fragment:jx,project_vertex:Qx,dithering_fragment:ev,dithering_pars_fragment:tv,roughnessmap_fragment:nv,roughnessmap_pars_fragment:iv,shadowmap_pars_fragment:sv,shadowmap_pars_vertex:rv,shadowmap_vertex:ov,shadowmask_pars_fragment:av,skinbase_vertex:lv,skinning_pars_vertex:cv,skinning_vertex:hv,skinnormal_vertex:uv,specularmap_fragment:dv,specularmap_pars_fragment:fv,tonemapping_fragment:pv,tonemapping_pars_fragment:mv,transmission_fragment:gv,transmission_pars_fragment:xv,uv_pars_fragment:vv,uv_pars_vertex:_v,uv_vertex:yv,worldpos_vertex:Mv,background_vert:Sv,background_frag:bv,backgroundCube_vert:Ev,backgroundCube_frag:Tv,cube_vert:wv,cube_frag:Av,depth_vert:Rv,depth_frag:Cv,distance_vert:Pv,distance_frag:Iv,equirect_vert:Lv,equirect_frag:Dv,linedashed_vert:Nv,linedashed_frag:Uv,meshbasic_vert:Ov,meshbasic_frag:Fv,meshlambert_vert:Bv,meshlambert_frag:zv,meshmatcap_vert:Hv,meshmatcap_frag:kv,meshnormal_vert:Gv,meshnormal_frag:Vv,meshphong_vert:Wv,meshphong_frag:Xv,meshphysical_vert:qv,meshphysical_frag:Yv,meshtoon_vert:Kv,meshtoon_frag:$v,points_vert:Zv,points_frag:Jv,shadow_vert:jv,shadow_frag:Qv,sprite_vert:e_,sprite_frag:t_},Je={common:{diffuse:{value:new $e(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Rt},alphaMap:{value:null},alphaMapTransform:{value:new Rt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Rt}},envmap:{envMap:{value:null},envMapRotation:{value:new Rt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Rt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Rt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Rt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Rt},normalScale:{value:new Ae(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Rt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Rt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Rt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Rt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new $e(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new $e(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Rt},alphaTest:{value:0},uvTransform:{value:new Rt}},sprite:{diffuse:{value:new $e(16777215)},opacity:{value:1},center:{value:new Ae(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Rt},alphaMap:{value:null},alphaMapTransform:{value:new Rt},alphaTest:{value:0}}},rs={basic:{uniforms:si([Je.common,Je.specularmap,Je.envmap,Je.aomap,Je.lightmap,Je.fog]),vertexShader:Ft.meshbasic_vert,fragmentShader:Ft.meshbasic_frag},lambert:{uniforms:si([Je.common,Je.specularmap,Je.envmap,Je.aomap,Je.lightmap,Je.emissivemap,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.fog,Je.lights,{emissive:{value:new $e(0)},envMapIntensity:{value:1}}]),vertexShader:Ft.meshlambert_vert,fragmentShader:Ft.meshlambert_frag},phong:{uniforms:si([Je.common,Je.specularmap,Je.envmap,Je.aomap,Je.lightmap,Je.emissivemap,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.fog,Je.lights,{emissive:{value:new $e(0)},specular:{value:new $e(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Ft.meshphong_vert,fragmentShader:Ft.meshphong_frag},standard:{uniforms:si([Je.common,Je.envmap,Je.aomap,Je.lightmap,Je.emissivemap,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.roughnessmap,Je.metalnessmap,Je.fog,Je.lights,{emissive:{value:new $e(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Ft.meshphysical_vert,fragmentShader:Ft.meshphysical_frag},toon:{uniforms:si([Je.common,Je.aomap,Je.lightmap,Je.emissivemap,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.gradientmap,Je.fog,Je.lights,{emissive:{value:new $e(0)}}]),vertexShader:Ft.meshtoon_vert,fragmentShader:Ft.meshtoon_frag},matcap:{uniforms:si([Je.common,Je.bumpmap,Je.normalmap,Je.displacementmap,Je.fog,{matcap:{value:null}}]),vertexShader:Ft.meshmatcap_vert,fragmentShader:Ft.meshmatcap_frag},points:{uniforms:si([Je.points,Je.fog]),vertexShader:Ft.points_vert,fragmentShader:Ft.points_frag},dashed:{uniforms:si([Je.common,Je.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Ft.linedashed_vert,fragmentShader:Ft.linedashed_frag},depth:{uniforms:si([Je.common,Je.displacementmap]),vertexShader:Ft.depth_vert,fragmentShader:Ft.depth_frag},normal:{uniforms:si([Je.common,Je.bumpmap,Je.normalmap,Je.displacementmap,{opacity:{value:1}}]),vertexShader:Ft.meshnormal_vert,fragmentShader:Ft.meshnormal_frag},sprite:{uniforms:si([Je.sprite,Je.fog]),vertexShader:Ft.sprite_vert,fragmentShader:Ft.sprite_frag},background:{uniforms:{uvTransform:{value:new Rt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Ft.background_vert,fragmentShader:Ft.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Rt}},vertexShader:Ft.backgroundCube_vert,fragmentShader:Ft.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Ft.cube_vert,fragmentShader:Ft.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Ft.equirect_vert,fragmentShader:Ft.equirect_frag},distance:{uniforms:si([Je.common,Je.displacementmap,{referencePosition:{value:new F},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Ft.distance_vert,fragmentShader:Ft.distance_frag},shadow:{uniforms:si([Je.lights,Je.fog,{color:{value:new $e(0)},opacity:{value:1}}]),vertexShader:Ft.shadow_vert,fragmentShader:Ft.shadow_frag}};rs.physical={uniforms:si([rs.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Rt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Rt},clearcoatNormalScale:{value:new Ae(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Rt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Rt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Rt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Rt},sheen:{value:0},sheenColor:{value:new $e(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Rt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Rt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Rt},transmissionSamplerSize:{value:new Ae},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Rt},attenuationDistance:{value:0},attenuationColor:{value:new $e(0)},specularColor:{value:new $e(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Rt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Rt},anisotropyVector:{value:new Ae},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Rt}}]),vertexShader:Ft.meshphysical_vert,fragmentShader:Ft.meshphysical_frag};var ih={r:0,b:0,g:0},n_=new dt,em=new Rt;em.set(-1,0,0,0,1,0,0,0,1);function i_(i,e,t,n,s,r){let o=new $e(0),a=s===!0?0:1,l,c,h=null,u=0,d=null;function f(v){let y=v.isScene===!0?v.background:null;if(y&&y.isTexture){let M=v.backgroundBlurriness>0;y=e.get(y,M)}return y}function m(v){let y=!1,M=f(v);M===null?g(o,a):M&&M.isColor&&(g(M,1),y=!0);let A=i.xr.getEnvironmentBlendMode();A==="additive"?t.buffers.color.setClear(0,0,0,1,r):A==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||y)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function S(v,y){let M=f(y);M&&M.isCubeTexture?(c===void 0&&(c=new xe(new xt(1,1,1),new cn({name:"BackgroundCubeMaterial",uniforms:Sr(rs.backgroundCube.uniforms),vertexShader:rs.backgroundCube.vertexShader,fragmentShader:rs.backgroundCube.fragmentShader,side:Un,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(A,R,_){this.matrixWorld.copyPosition(_.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=M,c.material.uniforms.backgroundBlurriness.value=y.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(n_.makeRotationFromEuler(y.backgroundRotation)).transpose(),M.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(em),c.material.toneMapped=Nt.getTransfer(M.colorSpace)!==en,(h!==M||u!==M.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,h=M,u=M.version,d=i.toneMapping),c.layers.enableAll(),v.unshift(c,c.geometry,c.material,0,0,null)):M&&M.isTexture&&(l===void 0&&(l=new xe(new qt(2,2),new cn({name:"BackgroundMaterial",uniforms:Sr(rs.background.uniforms),vertexShader:rs.background.vertexShader,fragmentShader:rs.background.fragmentShader,side:ns,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=M,l.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,l.material.toneMapped=Nt.getTransfer(M.colorSpace)!==en,M.matrixAutoUpdate===!0&&M.updateMatrix(),l.material.uniforms.uvTransform.value.copy(M.matrix),(h!==M||u!==M.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,h=M,u=M.version,d=i.toneMapping),l.layers.enableAll(),v.unshift(l,l.geometry,l.material,0,0,null))}function g(v,y){v.getRGB(ih,Gu(i)),t.buffers.color.setClear(ih.r,ih.g,ih.b,y,r)}function p(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return o},setClearColor:function(v,y=1){o.set(v),a=y,g(o,a)},getClearAlpha:function(){return a},setClearAlpha:function(v){a=v,g(o,a)},render:m,addToRenderList:S,dispose:p}}function s_(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,o=!1;function a(B,I,G,O,X){let ee=!1,Z=u(B,O,G,I);r!==Z&&(r=Z,c(r.object)),ee=f(B,O,G,X),ee&&m(B,O,G,X),X!==null&&e.update(X,i.ELEMENT_ARRAY_BUFFER),(ee||o)&&(o=!1,M(B,I,G,O),X!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(X).buffer))}function l(){return i.createVertexArray()}function c(B){return i.bindVertexArray(B)}function h(B){return i.deleteVertexArray(B)}function u(B,I,G,O){let X=O.wireframe===!0,ee=n[I.id];ee===void 0&&(ee={},n[I.id]=ee);let Z=B.isInstancedMesh===!0?B.id:0,_e=ee[Z];_e===void 0&&(_e={},ee[Z]=_e);let re=_e[G.id];re===void 0&&(re={},_e[G.id]=re);let ve=re[X];return ve===void 0&&(ve=d(l()),re[X]=ve),ve}function d(B){let I=[],G=[],O=[];for(let X=0;X<t;X++)I[X]=0,G[X]=0,O[X]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:I,enabledAttributes:G,attributeDivisors:O,object:B,attributes:{},index:null}}function f(B,I,G,O){let X=r.attributes,ee=I.attributes,Z=0,_e=G.getAttributes();for(let re in _e)if(_e[re].location>=0){let me=X[re],ye=ee[re];if(ye===void 0&&(re==="instanceMatrix"&&B.instanceMatrix&&(ye=B.instanceMatrix),re==="instanceColor"&&B.instanceColor&&(ye=B.instanceColor)),me===void 0||me.attribute!==ye||ye&&me.data!==ye.data)return!0;Z++}return r.attributesNum!==Z||r.index!==O}function m(B,I,G,O){let X={},ee=I.attributes,Z=0,_e=G.getAttributes();for(let re in _e)if(_e[re].location>=0){let me=ee[re];me===void 0&&(re==="instanceMatrix"&&B.instanceMatrix&&(me=B.instanceMatrix),re==="instanceColor"&&B.instanceColor&&(me=B.instanceColor));let ye={};ye.attribute=me,me&&me.data&&(ye.data=me.data),X[re]=ye,Z++}r.attributes=X,r.attributesNum=Z,r.index=O}function S(){let B=r.newAttributes;for(let I=0,G=B.length;I<G;I++)B[I]=0}function g(B){p(B,0)}function p(B,I){let G=r.newAttributes,O=r.enabledAttributes,X=r.attributeDivisors;G[B]=1,O[B]===0&&(i.enableVertexAttribArray(B),O[B]=1),X[B]!==I&&(i.vertexAttribDivisor(B,I),X[B]=I)}function v(){let B=r.newAttributes,I=r.enabledAttributes;for(let G=0,O=I.length;G<O;G++)I[G]!==B[G]&&(i.disableVertexAttribArray(G),I[G]=0)}function y(B,I,G,O,X,ee,Z){Z===!0?i.vertexAttribIPointer(B,I,G,X,ee):i.vertexAttribPointer(B,I,G,O,X,ee)}function M(B,I,G,O){S();let X=O.attributes,ee=G.getAttributes(),Z=I.defaultAttributeValues;for(let _e in ee){let re=ee[_e];if(re.location>=0){let ve=X[_e];if(ve===void 0&&(_e==="instanceMatrix"&&B.instanceMatrix&&(ve=B.instanceMatrix),_e==="instanceColor"&&B.instanceColor&&(ve=B.instanceColor)),ve!==void 0){let me=ve.normalized,ye=ve.itemSize,Fe=e.get(ve);if(Fe===void 0)continue;let pe=Fe.buffer,we=Fe.type,Ie=Fe.bytesPerElement,Xe=we===i.INT||we===i.UNSIGNED_INT||ve.gpuType===vc;if(ve.isInterleavedBufferAttribute){let Ce=ve.data,Oe=Ce.isInterleavedBuffer===!0?Ce.stride:Ce.itemSize,st=ve.offset;if(Ce.isInstancedInterleavedBuffer||Ce.isInstancedBufferAttribute){for(let qe=0;qe<re.locationSize;qe++)p(re.location+qe,Ce.meshPerAttribute);B.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=Ce.meshPerAttribute*Ce.count)}else for(let qe=0;qe<re.locationSize;qe++)g(re.location+qe);i.bindBuffer(i.ARRAY_BUFFER,pe);for(let qe=0;qe<re.locationSize;qe++)y(re.location+qe,ye/re.locationSize,we,me,Oe*Ie,(st+ye/re.locationSize*qe)*Ie,Xe)}else{if(ve.isInstancedBufferAttribute){for(let Ce=0;Ce<re.locationSize;Ce++)p(re.location+Ce,ve.meshPerAttribute);B.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=ve.meshPerAttribute*ve.count)}else for(let Ce=0;Ce<re.locationSize;Ce++)g(re.location+Ce);i.bindBuffer(i.ARRAY_BUFFER,pe);for(let Ce=0;Ce<re.locationSize;Ce++)y(re.location+Ce,ye/re.locationSize,we,me,ye*Ie,ye/re.locationSize*Ce*Ie,Xe)}}else if(Z!==void 0){let me=Z[_e];if(me!==void 0)switch(me.length){case 2:i.vertexAttrib2fv(re.location,me);break;case 3:i.vertexAttrib3fv(re.location,me);break;case 4:i.vertexAttrib4fv(re.location,me);break;default:i.vertexAttrib1fv(re.location,me)}}}}v()}function A(){D();for(let B in n){let I=n[B];for(let G in I){let O=I[G];for(let X in O){let ee=O[X];for(let Z in ee)h(ee[Z].object),delete ee[Z];delete O[X]}}delete n[B]}}function R(B){if(n[B.id]===void 0)return;let I=n[B.id];for(let G in I){let O=I[G];for(let X in O){let ee=O[X];for(let Z in ee)h(ee[Z].object),delete ee[Z];delete O[X]}}delete n[B.id]}function _(B){for(let I in n){let G=n[I];for(let O in G){let X=G[O];if(X[B.id]===void 0)continue;let ee=X[B.id];for(let Z in ee)h(ee[Z].object),delete ee[Z];delete X[B.id]}}}function E(B){for(let I in n){let G=n[I],O=B.isInstancedMesh===!0?B.id:0,X=G[O];if(X!==void 0){for(let ee in X){let Z=X[ee];for(let _e in Z)h(Z[_e].object),delete Z[_e];delete X[ee]}delete G[O],Object.keys(G).length===0&&delete n[I]}}}function D(){w(),o=!0,r!==s&&(r=s,c(r.object))}function w(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:D,resetDefaultState:w,dispose:A,releaseStatesOfGeometry:R,releaseStatesOfObject:E,releaseStatesOfProgram:_,initAttributes:S,enableAttribute:g,disableUnusedAttributes:v}}function r_(i,e,t){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),t.update(c,n,1)}function o(l,c,h){h!==0&&(i.drawArraysInstanced(n,l,c,h),t.update(c,n,h))}function a(l,c,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let d=0;for(let f=0;f<h;f++)d+=c[f];t.update(d,n,1)}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a}function o_(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let _=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(_.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(_){return!(_!==pi&&n.convert(_)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(_){let E=_===On&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(_!==ii&&_!==yi&&!E&&n.convert(_)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(_){if(_==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";_="mediump"}return _==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(mt("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let u=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),d=t.logarithmicDepthBuffer===!0&&u===!1;t.reversedDepthBuffer===!0&&u===!1&&mt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&u===!0&&mt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),m=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),S=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),v=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),y=i.getParameter(i.MAX_VARYING_VECTORS),M=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),A=i.getParameter(i.MAX_SAMPLES),R=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:u,maxTextures:f,maxVertexTextures:m,maxTextureSize:S,maxCubemapSize:g,maxAttributes:p,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:M,maxSamples:A,samples:R}}function a_(i){let e=this,t=null,n=0,s=!1,r=!1,o=new Bi,a=new Rt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){let f=u.length!==0||d||n!==0||s;return s=d,n=u.length,f},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){t=h(u,d,0)},this.setState=function(u,d,f){let m=u.clippingPlanes,S=u.clipIntersection,g=u.clipShadows,p=i.get(u);if(!s||m===null||m.length===0||r&&!g)r?h(null):c();else{let v=r?0:n,y=v*4,M=p.clippingState||null;l.value=M,M=h(m,d,y,f);for(let A=0;A!==y;++A)M[A]=t[A];p.clippingState=M,this.numIntersection=S?this.numPlanes:0,this.numPlanes+=v}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(u,d,f,m){let S=u!==null?u.length:0,g=null;if(S!==0){if(g=l.value,m!==!0||g===null){let p=f+S*4,v=d.matrixWorldInverse;a.getNormalMatrix(v),(g===null||g.length<p)&&(g=new Float32Array(p));for(let y=0,M=f;y!==S;++y,M+=4)o.copy(u[y]).applyMatrix4(v,a),o.normal.toArray(g,M),g[M+3]=o.constant}l.value=g,l.needsUpdate=!0}return e.numPlanes=S,e.numIntersection=0,g}}var qa=class extends An{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new oa(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new xt(5,5,5),r=new cn({name:"CubemapFromEquirect",uniforms:Sr(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Un,blending:Zn});r.uniforms.tEquirect.value=t;let o=new xe(s,r),a=t.minFilter;return t.minFilter===Pi&&(t.minFilter=Bn),new co(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,n,s);e.setRenderTarget(r)}},Lp=256,l_=3,c_=20,tm=256,nm=16,h_=3,u_=new F,d_=new $e,_o=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new co(1,10,null),this._boxMesh=new xe(new xt(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:o=256,position:a=u_}=r,l=this._renderer;this._setSize(o);let c=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let u=l.autoClear,d=l.autoClearColor,f=l.autoClearDepth,m=l.autoClearStencil,S=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,S===null&&(e.background=l.getClearColor(d_));let g=new co(n,s,h);return g.position.copy(a),g.update(l,e),l.autoClear=u,l.autoClearColor=d,l.autoClearDepth=f,l.autoClearStencil=m,e.background=S,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Up(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Np(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Lp,Bu(e))}_fromTexture(e,t){e.mapping===yr||e.mapping===fo?this._setSize(e.image.length===0?Lp:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Dp(e,!1,!1),n=Math.log2(e)-l_;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Dp(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let o=e.width>>t;e.viewport.set(0,0,o,o),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===yr||e.mapping===fo?(this._cubemapMaterial===null&&(this._cubemapMaterial=Up()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Np()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=f_(),this._integrationMaterial=p_());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/nm);for(let o=0;o<=n;o++){let a=i.lodToRoughness(o,n);if(o>n-h_)r.roughness.value=a,this._renderCube(e,o,this._integrationMaterial);else{let l=a>0?Math.log2(t)+.5*Math.log2(6/(tm*Math.pow(a,4)))+.5:0;s.roughness.value=a,s.lodBias.value=l,this._renderCube(e,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=m_());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};function Dp(i,e,t){return new qa(i,{minFilter:Pi,generateMipmaps:e,type:On,colorSpace:li,depthBuffer:t})}function Ya(i,e,t){return new cn({name:i,uniforms:e,vertexShader:Ft.cube_vert,fragmentShader:t,side:Un,blending:Zn,depthTest:!1,depthWrite:!1})}function f_(){return Ya("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${tm}u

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
	`)}function p_(){return Ya("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:nm}},`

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
	`)}function m_(){return Ya("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${c_}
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
	`)}function Np(){return Ya("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function Up(){return Ya("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function g_(i){let e=new WeakMap,t=new WeakMap,n=null;function s(d,f=!1){return d==null?null:f?o(d):r(d)}function r(d){if(d&&d.isTexture){let f=d.mapping;if(f===mc||f===gc)if(e.has(d)){let m=e.get(d).texture;return a(m,d.mapping)}else{let m=d.image;if(m&&m.height>0){let S=new qa(m.height);return S.fromEquirectangularTexture(i,d),e.set(d,S),d.addEventListener("dispose",c),a(S.texture,d.mapping)}else return null}}return d}function o(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let f=d.mapping,m=f===mc||f===gc,S=f===yr||f===fo;if(m||S){let g=t.get(d),p=g!==void 0?g.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==p)return n===null&&(n=new _o(i)),g=m?n.fromEquirectangular(d,g):n.fromCubemap(d,g),g.texture.pmremVersion=d.pmremVersion,t.set(d,g),g.texture;if(g!==void 0)return g.texture;{let v=d.image;return m&&v&&v.height>0||S&&v&&l(v)?(n===null&&(n=new _o(i)),g=m?n.fromEquirectangular(d):n.fromCubemap(d),g.texture.pmremVersion=d.pmremVersion,t.set(d,g),d.addEventListener("dispose",h),g.texture):null}}}return d}function a(d,f){return f===mc?d.mapping=yr:f===gc&&(d.mapping=fo),d}function l(d){let f=0,m=6;for(let S=0;S<m;S++)d[S]!==void 0&&f++;return f===m}function c(d){let f=d.target;f.removeEventListener("dispose",c);let m=e.get(f);m!==void 0&&(e.delete(f),m.dispose())}function h(d){let f=d.target;f.removeEventListener("dispose",h);let m=t.get(f);m!==void 0&&(t.delete(f),m.dispose())}function u(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:u}}function x_(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&or("WebGLRenderer: "+n+" extension not supported."),s}}}function v_(i,e,t,n){let s={},r=new WeakMap,o=new FinalizationRegistry(m=>delete s[m]);function a(m){l(m.target)}function l(m){m.index!==null&&e.remove(m.index);for(let g in m.attributes)e.remove(m.attributes[g]);m.removeEventListener("dispose",a),delete s[m.id],o.unregister(m);let S=r.get(m);S&&(e.remove(S),r.delete(m)),n.releaseStatesOfGeometry(m),m.isInstancedBufferGeometry===!0&&delete m._maxInstanceCount,t.memory.geometries--}function c(m,S){return s[S.id]!==void 0||(S.addEventListener("dispose",a),s[S.id]=new WeakRef(S),o.register(S,S.id,S),t.memory.geometries++),S}function h(m){let S=m.attributes;for(let g in S)e.update(S[g],i.ARRAY_BUFFER)}function u(m){let S=m.index,g=m.attributes.position,p=0;if(g===void 0)return;let v=S!==null?S.array.length:g.array.length/3-1,y=g.count>=65535?ta:ea,M=new y(Math.ceil(v/3)*6,1),A=M.array;if(S!==null){let _=S.array;p=S.version;for(let E=0,D=0;E<v;E+=3){let w=_[E+0],B=_[E+1],I=_[E+2];A[D++]=w,A[D++]=B,A[D++]=B,A[D++]=I,A[D++]=I,A[D++]=w}}else{p=g.version;for(let _=0,E=0;_<v;_+=3){let D=_+0,w=_+1,B=_+2;A[E++]=D,A[E++]=w,A[E++]=w,A[E++]=B,A[E++]=B,A[E++]=D}}M.version=p;let R=r.get(m);R&&e.remove(R),r.set(m,M)}function d(m){let S=r.get(m);if(S){let g=m.index;g!==null&&S.version<g.version&&u(m)}else u(m);return r.get(m)}function f(){for(let m in s){let S=s[m].deref();S!==void 0&&l(S)}}return{get:c,update:h,getWireframeAttribute:d,dispose:f}}function __(i,e,t){let n;function s(u){n=u}let r,o;function a(u){r=u.type,o=u.bytesPerElement}function l(u,d){i.drawElements(n,d,r,u*o),t.update(d,n,1)}function c(u,d,f){f!==0&&(i.drawElementsInstanced(n,d,r,u*o,f),t.update(d,n,f))}function h(u,d,f){if(f===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,u,0,f);let S=0;for(let g=0;g<f;g++)S+=d[g];t.update(S,n,1)}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function y_(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(t.calls++,o){case i.TRIANGLES:t.triangles+=a*(r/3);break;case i.LINES:t.lines+=a*(r/2);break;case i.LINE_STRIP:t.lines+=a*(r-1);break;case i.LINE_LOOP:t.lines+=a*r;break;case i.POINTS:t.points+=a*r;break;default:Et("WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function M_(i,e,t){let n=new WeakMap,s=new on;function r(o,a,l){let c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0,d=n.get(a);if(d===void 0||d.count!==u){let D=function(){_.dispose(),n.delete(a),a.removeEventListener("dispose",D)};d!==void 0&&d.texture.dispose();let f=a.morphAttributes.position!==void 0,m=a.morphAttributes.normal!==void 0,S=a.morphAttributes.color!==void 0,g=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],v=a.morphAttributes.color||[],y=0;f===!0&&(y=1),m===!0&&(y=2),S===!0&&(y=3);let M=a.attributes.position.count*y,A=1;M>e.maxTextureSize&&(A=Math.ceil(M/e.maxTextureSize),M=e.maxTextureSize);let R=new Float32Array(M*A*4*u),_=new jo(R,M,A,u);_.type=yi,_.needsUpdate=!0;let E=y*4;for(let w=0;w<u;w++){let B=g[w],I=p[w],G=v[w],O=M*A*4*w;for(let X=0;X<B.count;X++){let ee=X*E;f===!0&&(s.fromBufferAttribute(B,X),R[O+ee+0]=s.x,R[O+ee+1]=s.y,R[O+ee+2]=s.z,R[O+ee+3]=0),m===!0&&(s.fromBufferAttribute(I,X),R[O+ee+4]=s.x,R[O+ee+5]=s.y,R[O+ee+6]=s.z,R[O+ee+7]=0),S===!0&&(s.fromBufferAttribute(G,X),R[O+ee+8]=s.x,R[O+ee+9]=s.y,R[O+ee+10]=s.z,R[O+ee+11]=G.itemSize===4?s.w:1)}}d={count:u,texture:_,size:new Ae(M,A)},n.set(a,d),a.addEventListener("dispose",D)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,t);else{let f=0;for(let S=0;S<c.length;S++)f+=c[S];let m=a.morphTargetsRelative?1:1-f;l.getUniforms().setValue(i,"morphTargetBaseInfluence",m),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function S_(i,e,t,n,s){let r=new WeakMap;function o(c){let h=s.render.frame,u=c.geometry,d=e.get(c,u);if(r.get(d)!==h&&(e.update(d),r.set(d,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let f=c.skeleton;r.get(f)!==h&&(f.update(),r.set(f,h))}return d}function a(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:o,dispose:a}}var b_={[Ia]:"LINEAR_TONE_MAPPING",[La]:"REINHARD_TONE_MAPPING",[Da]:"CINEON_TONE_MAPPING",[_r]:"ACES_FILMIC_TONE_MAPPING",[Ua]:"AGX_TONE_MAPPING",[Oa]:"NEUTRAL_TONE_MAPPING",[Na]:"CUSTOM_TONE_MAPPING"};function E_(i,e,t,n,s,r){let o=new An(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),a=null,l=null,c=null,h=new Jt;h.setAttribute("position",new Pt([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Pt([0,2,0,0,2,0],2));let u=new oo({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),d=new xe(h,u),f=new Ps(-1,1,1,-1,0,1),m=null,S=null,g=!1,p,v=null,y=[],M=!1;this.setSize=function(A,R){o.setSize(A,R),a!==null&&a.setSize(A,R),l!==null&&l.setSize(A,R);for(let _=0;_<y.length;_++){let E=y[_];E.setSize&&E.setSize(A,R)}},this.setEffects=function(A){y=A,M=y.length>0&&y[0].isRenderPass===!0;let R=o.width,_=o.height;y.length>0&&a===null&&(a=new An(R,_,{type:On,depthBuffer:!1,stencilBuffer:!1}),l=new An(R,_,{type:On,depthBuffer:!1,stencilBuffer:!1}));let E=s===!0&&y.some(D=>D.needsDepthTexture===!0);E!==(o.depthTexture!==null)&&(E===!0&&c===null&&(c=new ki(R,_),r===!0&&(c.format=Wi,c.type=Ls)),o.dispose(),o.depthTexture=E?c:null,o.resolveDepthBuffer=E,o.storeMultisampledDepthBuffer=E);for(let D=0;D<y.length;D++){let w=y[D];w.setSize&&w.setSize(R,_),E&&w.needsDepthTexture===!0&&w.setDepthTexture&&w.setDepthTexture(c)}},this.begin=function(A,R){if(g||A.toneMapping===is&&y.length===0)return!1;if(v=R,R!==null){let _=R.width,E=R.height;(o.width!==_||o.height!==E)&&this.setSize(_,E)}return M===!1&&A.setRenderTarget(o),p=A.toneMapping,A.toneMapping=is,!0},this.hasRenderPass=function(){return M},this.end=function(A,R){A.toneMapping=p,g=!0;let _=o,E=a;for(let D=0;D<y.length;D++){let w=y[D];w.enabled!==!1&&(w.render(A,E,_,R),w.needsSwap!==!1&&(_=E,E=E===a?l:a))}if(m!==A.outputColorSpace||S!==A.toneMapping){m=A.outputColorSpace,S=A.toneMapping,u.defines={},Nt.getTransfer(m)===en&&(u.defines.SRGB_TRANSFER="");let D=b_[S];D&&(u.defines[D]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=_.texture,A.setRenderTarget(v),A.render(d,f),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),a!==null&&a.dispose(),l!==null&&l.dispose(),h.dispose(),u.dispose()}}var im=new Wn,sm=new ki(1,1),rm=new aa(1),om=new jo,am=new ql,lm=new oa,Op=[],Fp=[],Bp=new Float32Array(16),zp=new Float32Array(9),Hp=new Float32Array(4);function yo(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=Op[s];if(r===void 0&&(r=new Float32Array(s),Op[s]=r),e!==0){n.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,i[o].toArray(r,a)}return r}function qn(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Yn(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function oh(i,e){let t=Fp[e];t===void 0&&(t=new Int32Array(e),Fp[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function T_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function w_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(qn(t,e))return;i.uniform2fv(this.addr,e),Yn(t,e)}}function A_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(qn(t,e))return;i.uniform3fv(this.addr,e),Yn(t,e)}}function R_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(qn(t,e))return;i.uniform4fv(this.addr,e),Yn(t,e)}}function C_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(qn(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Yn(t,e)}else{if(qn(t,n))return;Hp.set(n),i.uniformMatrix2fv(this.addr,!1,Hp),Yn(t,n)}}function P_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(qn(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Yn(t,e)}else{if(qn(t,n))return;zp.set(n),i.uniformMatrix3fv(this.addr,!1,zp),Yn(t,n)}}function I_(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(qn(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Yn(t,e)}else{if(qn(t,n))return;Bp.set(n),i.uniformMatrix4fv(this.addr,!1,Bp),Yn(t,n)}}function L_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function D_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(qn(t,e))return;i.uniform2iv(this.addr,e),Yn(t,e)}}function N_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(qn(t,e))return;i.uniform3iv(this.addr,e),Yn(t,e)}}function U_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(qn(t,e))return;i.uniform4iv(this.addr,e),Yn(t,e)}}function O_(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function F_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(qn(t,e))return;i.uniform2uiv(this.addr,e),Yn(t,e)}}function B_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(qn(t,e))return;i.uniform3uiv(this.addr,e),Yn(t,e)}}function z_(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(qn(t,e))return;i.uniform4uiv(this.addr,e),Yn(t,e)}}function ah(i){return i.version===0&&(i.compareFunction=Nu,i.needsUpdate=!0),i}function H_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=ah(sm):r=im,t.setTexture2D(e||r,s)}function k_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||am,s)}function G_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=ah(rm):r=lm,t.setTextureCube(e||r,s)}function V_(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||om,s)}function W_(i){switch(i){case 5126:return T_;case 35664:return w_;case 35665:return A_;case 35666:return R_;case 35674:return C_;case 35675:return P_;case 35676:return I_;case 5124:case 35670:return L_;case 35667:case 35671:return D_;case 35668:case 35672:return N_;case 35669:case 35673:return U_;case 5125:return O_;case 36294:return F_;case 36295:return B_;case 36296:return z_;case 35678:case 36198:case 36298:case 36306:case 35682:return H_;case 35679:case 36299:case 36307:return k_;case 35680:case 36300:case 36308:case 36293:return G_;case 36289:case 36303:case 36311:case 36292:return V_}}function X_(i,e){i.uniform1fv(this.addr,e)}function q_(i,e){let t=yo(e,this.size,2);i.uniform2fv(this.addr,t)}function Y_(i,e){let t=yo(e,this.size,3);i.uniform3fv(this.addr,t)}function K_(i,e){let t=yo(e,this.size,4);i.uniform4fv(this.addr,t)}function $_(i,e){let t=yo(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function Z_(i,e){let t=yo(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function J_(i,e){let t=yo(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function j_(i,e){i.uniform1iv(this.addr,e)}function Q_(i,e){i.uniform2iv(this.addr,e)}function ey(i,e){i.uniform3iv(this.addr,e)}function ty(i,e){i.uniform4iv(this.addr,e)}function ny(i,e){i.uniform1uiv(this.addr,e)}function iy(i,e){i.uniform2uiv(this.addr,e)}function sy(i,e){i.uniform3uiv(this.addr,e)}function ry(i,e){i.uniform4uiv(this.addr,e)}function oy(i,e,t){let n=this.cache,s=e.length,r=oh(t,s);qn(n,r)||(i.uniform1iv(this.addr,r),Yn(n,r));let o;this.type===i.SAMPLER_2D_SHADOW?o=ah(sm):o=im;for(let a=0;a!==s;++a)t.setTexture2D(e[a]||o,r[a])}function ay(i,e,t){let n=this.cache,s=e.length,r=oh(t,s);qn(n,r)||(i.uniform1iv(this.addr,r),Yn(n,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||am,r[o])}function ly(i,e,t){let n=this.cache,s=e.length,r=oh(t,s);qn(n,r)||(i.uniform1iv(this.addr,r),Yn(n,r));let o;this.type===i.SAMPLER_CUBE_SHADOW?o=ah(rm):o=lm;for(let a=0;a!==s;++a)t.setTextureCube(e[a]||o,r[a])}function cy(i,e,t){let n=this.cache,s=e.length,r=oh(t,s);qn(n,r)||(i.uniform1iv(this.addr,r),Yn(n,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||om,r[o])}function hy(i){switch(i){case 5126:return X_;case 35664:return q_;case 35665:return Y_;case 35666:return K_;case 35674:return $_;case 35675:return Z_;case 35676:return J_;case 5124:case 35670:return j_;case 35667:case 35671:return Q_;case 35668:case 35672:return ey;case 35669:case 35673:return ty;case 5125:return ny;case 36294:return iy;case 36295:return sy;case 36296:return ry;case 35678:case 36198:case 36298:case 36306:case 35682:return oy;case 35679:case 36299:case 36307:return ay;case 35680:case 36300:case 36308:case 36293:return ly;case 36289:case 36303:case 36311:case 36292:return cy}}var Ku=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=W_(t.type)}},$u=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=hy(t.type)}},Zu=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(e,t[a.id],n)}}},qu=/(\w+)(\])?(\[|\.)?/g;function kp(i,e){i.seq.push(e),i.map[e.id]=e}function uy(i,e,t){let n=i.name,s=n.length;for(qu.lastIndex=0;;){let r=qu.exec(n),o=qu.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){kp(t,c===void 0?new Ku(a,i,e):new $u(a,i,e));break}else{let u=t.map[a];u===void 0&&(u=new Zu(a),kp(t,u)),t=u}}}var vo=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let o=0;o<n;++o){let a=e.getActiveUniform(t,o),l=e.getUniformLocation(t,a.name);uy(a,l,this)}let s=[],r=[];for(let o of this.seq)o.type===e.SAMPLER_2D_SHADOW||o.type===e.SAMPLER_CUBE_SHADOW||o.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(o):r.push(o);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,o=t.length;r!==o;++r){let a=t[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let o=e[s];o.id in t&&n.push(o)}return n}};function Gp(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}var dy=37297,fy=0;function py(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){let a=o+1;n.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return n.join(`
`)}var Vp=new Rt;function my(i){Nt._getMatrix(Vp,Nt.workingColorSpace,i);let e=`mat3( ${Vp.elements.map(t=>t.toFixed(4))} )`;switch(Nt.getTransfer(i)){case Zo:return[e,"LinearTransferOETF"];case en:return[e,"sRGBTransferOETF"];default:return mt("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function Wp(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return t.toUpperCase()+`

`+r+`

`+py(i.getShaderSource(e),a)}else return r}function gy(i,e){let t=my(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var xy={[Ia]:"Linear",[La]:"Reinhard",[Da]:"Cineon",[_r]:"ACESFilmic",[Ua]:"AgX",[Oa]:"Neutral",[Na]:"Custom"};function vy(i,e){let t=xy[e];return t===void 0?(mt("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var sh=new F;function _y(){Nt.getLuminanceCoefficients(sh);let i=sh.x.toFixed(4),e=sh.y.toFixed(4),t=sh.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function yy(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Xa).join(`
`)}function My(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function Sy(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),o=r.name,a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:i.getAttribLocation(e,o),locationSize:a}}return t}function Xa(i){return i!==""}function Xp(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function qp(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var by=/^[ \t]*#include +<([\w\d./]+)>/gm;function Ju(i){return i.replace(by,Ey)}function Ey(i,e){let t=Ft[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Ju(t)}var Ty=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Yp(i){return i.replace(Ty,wy)}function wy(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Kp(i){let e=`precision ${i.precision} float;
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
#define LOW_PRECISION`),e}var Ay={[xr]:"SHADOWMAP_TYPE_PCF",[ho]:"SHADOWMAP_TYPE_VSM"};function Ry(i){return Ay[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var Cy={[fo]:"ENVMAP_MODE_REFRACTION"};function Py(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":Cy[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var Iy={[pc]:"ENVMAP_BLENDING_MULTIPLY",[lp]:"ENVMAP_BLENDING_MIX",[cp]:"ENVMAP_BLENDING_ADD"};function Ly(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":Iy[i.combine]||"ENVMAP_BLENDING_NONE"}function Dy(i,e,t,n){let s=i.getContext(),r=t.defines,o=t.vertexShader,a=t.fragmentShader,l=Ry(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=Py(t),u=Ly(t),d=yy(t),f=My(r),m=s.createProgram(),S,g,p=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(S=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(Xa).join(`
`),S.length>0&&(S+=`
`),g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(Xa).join(`
`),g.length>0&&(g+=`
`)):(S=[Kp(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Xa).join(`
`),g=[Kp(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==is?"#define TONE_MAPPING":"",t.toneMapping!==is?Ft.tonemapping_pars_fragment:"",t.toneMapping!==is?vy("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Ft.colorspace_pars_fragment,gy("linearToOutputTexel",t.outputColorSpace),_y(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Xa).join(`
`)),o=Ju(o),o=Xp(o,t),o=qp(o,t),a=Ju(a),a=Xp(a,t),a=qp(a,t),o=Yp(o),a=Yp(a),t.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,S=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+S,g=["#define varying in",t.glslVersion===Ou?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Ou?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+g);let v=p+S+o,y=p+g+a,M=Gp(s,s.VERTEX_SHADER,v),A=Gp(s,s.FRAGMENT_SHADER,y);s.attachShader(m,M),s.attachShader(m,A),t.index0AttributeName!==void 0?s.bindAttribLocation(m,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(m,0,"position"),s.linkProgram(m);function R(w){if(i.debug.checkShaderErrors){let B=s.getProgramInfoLog(m)||"",I=s.getShaderInfoLog(M)||"",G=s.getShaderInfoLog(A)||"",O=B.trim(),X=I.trim(),ee=G.trim(),Z=!0,_e=!0;if(s.getProgramParameter(m,s.LINK_STATUS)===!1)if(Z=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,m,M,A);else{let re=Wp(s,M,"vertex"),ve=Wp(s,A,"fragment");Et("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(m,s.VALIDATE_STATUS)+`

Material Name: `+w.name+`
Material Type: `+w.type+`

Program Info Log: `+O+`
`+re+`
`+ve)}else O!==""?mt("WebGLProgram: Program Info Log:",O):(X===""||ee==="")&&(_e=!1);_e&&(w.diagnostics={runnable:Z,programLog:O,vertexShader:{log:X,prefix:S},fragmentShader:{log:ee,prefix:g}})}s.deleteShader(M),s.deleteShader(A),_=new vo(s,m),E=Sy(s,m)}let _;this.getUniforms=function(){return _===void 0&&R(this),_};let E;this.getAttributes=function(){return E===void 0&&R(this),E};let D=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return D===!1&&(D=s.getProgramParameter(m,dy)),D},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(m),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=fy++,this.cacheKey=e,this.usedTimes=1,this.program=m,this.vertexShader=M,this.fragmentShader=A,this}var Ny=0,ju=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Qu(e),t.set(e,n)),n}},Qu=class{constructor(e){this.id=Ny++,this.code=e,this.usedTimes=0}};function Uy(i){return i===Zs||i===ka||i===Ga}function Oy(i,e,t,n,s,r){let o=new Qr,a=new ju,l=new Set,c=[],h=new Map,u=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function f(_){return l.add(_),_===0?"uv":`uv${_}`}function m(_,E,D,w,B,I){let G=w.fog,O=B.geometry,X=_.isMeshStandardMaterial||_.isMeshLambertMaterial||_.isMeshPhongMaterial?w.environment:null,ee=_.isMeshStandardMaterial||_.isMeshLambertMaterial&&!_.envMap||_.isMeshPhongMaterial&&!_.envMap,Z=e.get(_.envMap||X,ee),_e=d[_.type],re=n.precision;_.precision!==null&&(re=n.getMaxPrecision(_.precision),re!==_.precision&&mt("WebGLProgram.getParameters:",_.precision,"not supported, using",re,"instead."));let ve=O.morphAttributes.position||O.morphAttributes.normal||O.morphAttributes.color,me=ve!==void 0?ve.length:0,ye=0;O.morphAttributes.position!==void 0&&(ye=1),O.morphAttributes.normal!==void 0&&(ye=2),O.morphAttributes.color!==void 0&&(ye=3);let Fe,pe,we,Ie;if(_e){let ge=rs[_e];Fe=ge.vertexShader,pe=ge.fragmentShader}else{Fe=_.vertexShader,pe=_.fragmentShader;let ge=a.getVertexShaderStage(_),je=a.getFragmentShaderStage(_);a.update(_,ge,je),we=ge.id,Ie=je.id}let Xe=i.getRenderTarget(),Ce=i.state.buffers.depth.getReversed(),Oe=B.isInstancedMesh===!0,st=B.isBatchedMesh===!0,qe=!!_.map,it=!!_.matcap,de=!!Z,Y=de&&Z.isPMREMTexture===!0,K=!!_.aoMap,x=!!_.lightMap,Me=!!_.bumpMap&&_.wireframe===!1,Te=!!_.normalMap,Ke=!!_.displacementMap,He=!!_.emissiveMap,Ze=!!_.metalnessMap,ft=!!_.roughnessMap,tt=_.anisotropy>0,V=_.clearcoat>0,_t=_.diffuseRoughness>0,nt=_.dispersion>0,ct=_.retroreflectivity>0,De=_.iridescence>0,Tt=_.sheen>0,We=_.transmission>0,rt=tt&&!!_.anisotropyMap,U=V&&!!_.clearcoatMap,T=V&&!!_.clearcoatNormalMap,le=V&&!!_.clearcoatRoughnessMap,Ee=_t&&!!_.diffuseRoughnessMap,Se=De&&!!_.iridescenceMap,Le=De&&!!_.iridescenceThicknessMap,q=Tt&&!!_.sheenColorMap,W=Tt&&!!_.sheenRoughnessMap,k=!!_.specularMap,j=!!_.specularColorMap,N=!!_.specularIntensityMap,Q=We&&!!_.transmissionMap,J=We&&!!_.thicknessMap,b=!!_.gradientMap,L=!!_.alphaMap,z=_.alphaTest>0,ce=!!_.alphaHash,he=!!_.extensions,te=is;_.toneMapped&&(Xe===null||Xe.isXRRenderTarget===!0)&&(te=i.toneMapping);let Re=Y?Z.isCompressedCubeTexture?Z.image[0].mipmaps:Z.mipmaps:null,be={shaderID:_e,shaderType:_.type,shaderName:_.name,vertexShader:Fe,fragmentShader:pe,defines:_.defines,customVertexShaderID:we,customFragmentShaderID:Ie,isRawShaderMaterial:_.isRawShaderMaterial===!0,glslVersion:_.glslVersion,precision:re,batching:st,batchingColor:st&&B._colorsTexture!==null,instancing:Oe,instancingColor:Oe&&B.instanceColor!==null,instancingMorph:Oe&&B.morphTexture!==null,outputColorSpace:Xe===null?i.outputColorSpace:Xe.isXRRenderTarget===!0?Xe.texture.colorSpace:Nt.workingColorSpace,alphaToCoverage:!!_.alphaToCoverage,map:qe,matcap:it,envMap:de,envMapMode:de&&Z.mapping,envMapPMREM:Y,envMapMaxLod:Y?Re.length-1:null,envMapSize:Y?Re[0].width:null,aoMap:K,lightMap:x,bumpMap:Me,normalMap:Te,displacementMap:Ke,emissiveMap:He,normalMapObjectSpace:Te&&_.normalMapType===fp,normalMapTangentSpace:Te&&_.normalMapType===xo,packedNormalMap:Te&&_.normalMapType===xo&&Uy(_.normalMap.format),metalnessMap:Ze,roughnessMap:ft,anisotropy:tt,anisotropyMap:rt,clearcoat:V,clearcoatMap:U,clearcoatNormalMap:T,clearcoatRoughnessMap:le,diffuseRoughness:_t,diffuseRoughnessMap:Ee,dispersion:nt,retroreflection:ct,iridescence:De,iridescenceMap:Se,iridescenceThicknessMap:Le,sheen:Tt,sheenColorMap:q,sheenRoughnessMap:W,specularMap:k,specularColorMap:j,specularIntensityMap:N,transmission:We,transmissionMap:Q,thicknessMap:J,gradientMap:b,opaque:_.transparent===!1&&_.blending===uo&&_.alphaToCoverage===!1,alphaMap:L,alphaTest:z,alphaHash:ce,combine:_.combine,mapUv:qe&&f(_.map.channel),aoMapUv:K&&f(_.aoMap.channel),lightMapUv:x&&f(_.lightMap.channel),bumpMapUv:Me&&f(_.bumpMap.channel),normalMapUv:Te&&f(_.normalMap.channel),displacementMapUv:Ke&&f(_.displacementMap.channel),emissiveMapUv:He&&f(_.emissiveMap.channel),metalnessMapUv:Ze&&f(_.metalnessMap.channel),roughnessMapUv:ft&&f(_.roughnessMap.channel),anisotropyMapUv:rt&&f(_.anisotropyMap.channel),clearcoatMapUv:U&&f(_.clearcoatMap.channel),clearcoatNormalMapUv:T&&f(_.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:le&&f(_.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Ee&&f(_.diffuseRoughnessMap.channel),iridescenceMapUv:Se&&f(_.iridescenceMap.channel),iridescenceThicknessMapUv:Le&&f(_.iridescenceThicknessMap.channel),sheenColorMapUv:q&&f(_.sheenColorMap.channel),sheenRoughnessMapUv:W&&f(_.sheenRoughnessMap.channel),specularMapUv:k&&f(_.specularMap.channel),specularColorMapUv:j&&f(_.specularColorMap.channel),specularIntensityMapUv:N&&f(_.specularIntensityMap.channel),transmissionMapUv:Q&&f(_.transmissionMap.channel),thicknessMapUv:J&&f(_.thicknessMap.channel),alphaMapUv:L&&f(_.alphaMap.channel),vertexTangents:!!O.attributes.tangent&&(Te||tt),vertexNormals:!!O.attributes.normal,vertexColors:_.vertexColors,vertexAlphas:_.vertexColors===!0&&!!O.attributes.color&&O.attributes.color.itemSize===4,pointsUvs:B.isPoints===!0&&!!O.attributes.uv&&(qe||L),fog:!!G,useFog:_.fog===!0,fogExp2:!!G&&G.isFogExp2,flatShading:_.wireframe===!1&&(_.flatShading===!0||O.attributes.normal===void 0&&Te===!1&&(_.isMeshLambertMaterial||_.isMeshPhongMaterial||_.isMeshStandardMaterial||_.isMeshPhysicalMaterial)),sizeAttenuation:_.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:Ce,skinning:B.isSkinnedMesh===!0,hasPositionAttribute:O.attributes.position!==void 0,morphTargets:O.morphAttributes.position!==void 0,morphNormals:O.morphAttributes.normal!==void 0,morphColors:O.morphAttributes.color!==void 0,morphTargetsCount:me,morphTextureStride:ye,numSunLights:E.sun.length,numDirLights:E.directional.length,numPointLights:E.point.length,numSpotLights:E.spot.length,numSpotLightMaps:E.spotLightMap.length,numRectAreaLights:E.rectArea.length,numHemiLights:E.hemi.length,numSunLightShadows:E.sunShadowMap.length,numDirLightShadows:E.directionalShadowMap.length,numPointLightShadows:E.pointShadowMap.length,numSpotLightShadows:E.spotShadowMap.length,numSpotLightShadowsWithMaps:E.numSpotLightShadowsWithMaps,numLightProbes:E.numLightProbes,numLightProbeGrids:I.filter(ge=>ge.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:_.dithering,shadowMapEnabled:i.shadowMap.enabled&&D.length>0,shadowMapType:i.shadowMap.type,toneMapping:te,decodeVideoTexture:qe&&_.map.isVideoTexture===!0&&Nt.getTransfer(_.map.colorSpace)===en,decodeVideoTextureEmissive:He&&_.emissiveMap.isVideoTexture===!0&&Nt.getTransfer(_.emissiveMap.colorSpace)===en,premultipliedAlpha:_.premultipliedAlpha,doubleSided:_.side===_n,flipSided:_.side===Un,useDepthPacking:_.depthPacking>=0,depthPacking:_.depthPacking||0,index0AttributeName:_.index0AttributeName,extensionClipCullDistance:he&&_.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(he&&_.extensions.multiDraw===!0||st)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:_.customProgramCacheKey()};return be.vertexUv1s=l.has(1),be.vertexUv2s=l.has(2),be.vertexUv3s=l.has(3),l.clear(),be}function S(_){let E=[];if(_.shaderID?E.push(_.shaderID):(E.push(_.customVertexShaderID),E.push(_.customFragmentShaderID)),_.defines!==void 0)for(let D in _.defines)E.push(D),E.push(_.defines[D]);return _.isRawShaderMaterial===!1&&(g(E,_),p(E,_),E.push(i.outputColorSpace)),E.push(_.customProgramCacheKey),E.join()}function g(_,E){_.push(E.precision),_.push(E.outputColorSpace),_.push(E.envMapMode),_.push(E.envMapPMREM),_.push(E.envMapMaxLod),_.push(E.envMapSize),_.push(E.mapUv),_.push(E.alphaMapUv),_.push(E.lightMapUv),_.push(E.aoMapUv),_.push(E.bumpMapUv),_.push(E.normalMapUv),_.push(E.displacementMapUv),_.push(E.emissiveMapUv),_.push(E.metalnessMapUv),_.push(E.roughnessMapUv),_.push(E.anisotropyMapUv),_.push(E.clearcoatMapUv),_.push(E.clearcoatNormalMapUv),_.push(E.clearcoatRoughnessMapUv),_.push(E.diffuseRoughnessMapUv),_.push(E.iridescenceMapUv),_.push(E.iridescenceThicknessMapUv),_.push(E.sheenColorMapUv),_.push(E.sheenRoughnessMapUv),_.push(E.specularMapUv),_.push(E.specularColorMapUv),_.push(E.specularIntensityMapUv),_.push(E.transmissionMapUv),_.push(E.thicknessMapUv),_.push(E.combine),_.push(E.fogExp2),_.push(E.sizeAttenuation),_.push(E.morphTargetsCount),_.push(E.numSunLights),_.push(E.numDirLights),_.push(E.numPointLights),_.push(E.numSpotLights),_.push(E.numSpotLightMaps),_.push(E.numHemiLights),_.push(E.numRectAreaLights),_.push(E.numSunLightShadows),_.push(E.numDirLightShadows),_.push(E.numPointLightShadows),_.push(E.numSpotLightShadows),_.push(E.numSpotLightShadowsWithMaps),_.push(E.numLightProbes),_.push(E.numLightProbeGrids),_.push(E.shadowMapType),_.push(E.toneMapping),_.push(E.numClippingPlanes),_.push(E.numClipIntersection),_.push(E.depthPacking)}function p(_,E){o.disableAll(),E.instancing&&o.enable(0),E.instancingColor&&o.enable(1),E.instancingMorph&&o.enable(2),E.matcap&&o.enable(3),E.envMap&&o.enable(4),E.normalMapObjectSpace&&o.enable(5),E.normalMapTangentSpace&&o.enable(6),E.clearcoat&&o.enable(7),E.iridescence&&o.enable(8),E.alphaTest&&o.enable(9),E.vertexColors&&o.enable(10),E.vertexAlphas&&o.enable(11),E.vertexUv1s&&o.enable(12),E.vertexUv2s&&o.enable(13),E.vertexUv3s&&o.enable(14),E.vertexTangents&&o.enable(15),E.anisotropy&&o.enable(16),E.alphaHash&&o.enable(17),E.batching&&o.enable(18),E.dispersion&&o.enable(19),E.retroreflection&&o.enable(24),E.diffuseRoughness&&o.enable(25),E.batchingColor&&o.enable(20),E.gradientMap&&o.enable(21),E.packedNormalMap&&o.enable(22),E.vertexNormals&&o.enable(23),_.push(o.mask),o.disableAll(),E.fog&&o.enable(0),E.useFog&&o.enable(1),E.flatShading&&o.enable(2),E.logarithmicDepthBuffer&&o.enable(3),E.reversedDepthBuffer&&o.enable(4),E.skinning&&o.enable(5),E.morphTargets&&o.enable(6),E.morphNormals&&o.enable(7),E.morphColors&&o.enable(8),E.premultipliedAlpha&&o.enable(9),E.shadowMapEnabled&&o.enable(10),E.doubleSided&&o.enable(11),E.flipSided&&o.enable(12),E.useDepthPacking&&o.enable(13),E.dithering&&o.enable(14),E.transmission&&o.enable(15),E.sheen&&o.enable(16),E.opaque&&o.enable(17),E.pointsUvs&&o.enable(18),E.decodeVideoTexture&&o.enable(19),E.decodeVideoTextureEmissive&&o.enable(20),E.alphaToCoverage&&o.enable(21),E.numLightProbeGrids>0&&o.enable(22),E.hasPositionAttribute&&o.enable(23),_.push(o.mask)}function v(_){let E=d[_.type],D;if(E){let w=rs[E];D=ei.clone(w.uniforms)}else D=_.uniforms;return D}function y(_,E){let D=h.get(E);return D!==void 0?++D.usedTimes:(D=new Dy(i,E,_,s),c.push(D),h.set(E,D)),D}function M(_){if(--_.usedTimes===0){let E=c.indexOf(_);c[E]=c[c.length-1],c.pop(),h.delete(_.cacheKey),_.destroy()}}function A(_){a.remove(_)}function R(){a.dispose()}return{getParameters:m,getProgramCacheKey:S,getUniforms:v,acquireProgram:y,releaseProgram:M,releaseShaderCache:A,programs:c,dispose:R}}function Fy(){let i=new WeakMap;function e(o){return i.has(o)}function t(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,l){i.get(o)[a]=l}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function By(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function $p(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Zp(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function o(d){let f=0;return d.isInstancedMesh&&(f+=2),d.isSkinnedMesh&&(f+=1),f}function a(d,f,m,S,g,p){let v=i[e];return v===void 0?(v={id:d.id,object:d,geometry:f,material:m,materialVariant:o(d),groupOrder:S,renderOrder:d.renderOrder,z:g,group:p},i[e]=v):(v.id=d.id,v.object=d,v.geometry=f,v.material=m,v.materialVariant=o(d),v.groupOrder=S,v.renderOrder=d.renderOrder,v.z=g,v.group=p),e++,v}function l(d,f,m,S,g,p,v){v.reversedDepth===!0&&(g=-g);let y=a(d,f,m,S,g,p);m.transmission>0?n.push(y):m.transparent===!0?s.push(y):t.push(y)}function c(d,f,m,S,g,p){let v=a(d,f,m,S,g,p);m.transmission>0?n.unshift(v):m.transparent===!0?s.unshift(v):t.unshift(v)}function h(d,f){t.length>1&&t.sort(d||By),n.length>1&&n.sort(f||$p),s.length>1&&s.sort(f||$p)}function u(){for(let d=e,f=i.length;d<f;d++){let m=i[d];if(m.id===null)break;m.id=null,m.object=null,m.geometry=null,m.material=null,m.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:u,sort:h}}function zy(){let i=new WeakMap;function e(n,s){let r=i.get(n),o;return r===void 0?(o=new Zp,i.set(n,[o])):s>=r.length?(o=new Zp,r.push(o)):o=r[s],o}function t(){i=new WeakMap}return{get:e,dispose:t}}function Hy(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new F,color:new $e};break;case"SpotLight":t={position:new F,direction:new F,color:new $e,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new F,color:new $e,distance:0,decay:0};break;case"HemisphereLight":t={direction:new F,skyColor:new $e,groundColor:new $e};break;case"RectAreaLight":t={color:new $e,position:new F,halfWidth:new F,halfHeight:new F};break}return i[e.id]=t,t}}}function ky(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}var Gy=0;function Vy(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function Wy(i){let e=new Hy,t=ky(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new F);let s=new F,r=new dt,o=new dt;function a(c){let h=0,u=0,d=0;for(let I=0;I<9;I++)n.probe[I].set(0,0,0);let f=0,m=0,S=0,g=0,p=0,v=0,y=0,M=0,A=0,R=0,_=0,E=0,D=0,w=0;c.sort(Vy);for(let I=0,G=c.length;I<G;I++){let O=c[I],X=O.color,ee=O.intensity,Z=O.distance,_e=null;if(O.shadow&&O.shadow.map&&(O.shadow.map.texture.format===Zs?_e=O.shadow.map.texture:_e=O.shadow.map.depthTexture||O.shadow.map.texture),O.isAmbientLight)h+=X.r*ee,u+=X.g*ee,d+=X.b*ee;else if(O.isLightProbe){for(let re=0;re<9;re++)n.probe[re].addScaledVector(O.sh.coefficients[re],ee);w++}else if(O.isSunLight){let re=e.get(O);if(re.color.copy(O.color).multiplyScalar(O.intensity),O.castShadow){let ve=O.shadow,me=t.get(O);me.shadowIntensity=ve.intensity,me.shadowBias=ve.bias,me.shadowNormalBias=ve.normalBias,me.shadowRadius=ve.radius,me.shadowMapSize.copy(ve.mapSize).multiply(ve.getFrameExtents()),n.sunShadow[m]=me,n.sunShadowMap[m]=_e;let ye=ve.getViewportCount();for(let Fe=0;Fe<ye;Fe++)n.sunShadowMatrix[S+Fe]=ve.getMatrix(Fe),n.sunShadowCascade[S+Fe]=ve._cascadeData[Fe];S+=ye,m++}n.sun[f]=re,f++}else if(O.isDirectionalLight){let re=e.get(O);if(re.color.copy(O.color).multiplyScalar(O.intensity),O.castShadow){let ve=O.shadow,me=t.get(O);me.shadowIntensity=ve.intensity,me.shadowBias=ve.bias,me.shadowNormalBias=ve.normalBias,me.shadowRadius=ve.radius,me.shadowMapSize=ve.mapSize,n.directionalShadow[g]=me,n.directionalShadowMap[g]=_e,n.directionalShadowMatrix[g]=O.shadow.matrix,A++}n.directional[g]=re,g++}else if(O.isSpotLight){let re=e.get(O);re.position.setFromMatrixPosition(O.matrixWorld),re.color.copy(X).multiplyScalar(ee),re.distance=Z,re.coneCos=Math.cos(O.angle),re.penumbraCos=Math.cos(O.angle*(1-O.penumbra)),re.decay=O.decay,n.spot[v]=re;let ve=O.shadow;if(O.map&&(n.spotLightMap[E]=O.map,E++,ve.updateMatrices(O),O.castShadow&&D++),n.spotLightMatrix[v]=ve.matrix,O.castShadow){let me=t.get(O);me.shadowIntensity=ve.intensity,me.shadowBias=ve.bias,me.shadowNormalBias=ve.normalBias,me.shadowRadius=ve.radius,me.shadowMapSize=ve.mapSize,n.spotShadow[v]=me,n.spotShadowMap[v]=_e,_++}v++}else if(O.isRectAreaLight){let re=e.get(O);re.color.copy(X).multiplyScalar(ee),re.halfWidth.set(O.width*.5,0,0),re.halfHeight.set(0,O.height*.5,0),n.rectArea[y]=re,y++}else if(O.isPointLight){let re=e.get(O);if(re.color.copy(O.color).multiplyScalar(O.intensity),re.distance=O.distance,re.decay=O.decay,O.castShadow){let ve=O.shadow,me=t.get(O);me.shadowIntensity=ve.intensity,me.shadowBias=ve.bias,me.shadowNormalBias=ve.normalBias,me.shadowRadius=ve.radius,me.shadowMapSize=ve.mapSize,me.shadowCameraNear=ve.camera.near,me.shadowCameraFar=ve.camera.far,n.pointShadow[p]=me,n.pointShadowMap[p]=_e,n.pointShadowMatrix[p]=O.shadow.matrix,R++}n.point[p]=re,p++}else if(O.isHemisphereLight){let re=e.get(O);re.skyColor.copy(O.color).multiplyScalar(ee),re.groundColor.copy(O.groundColor).multiplyScalar(ee),n.hemi[M]=re,M++}}y>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Je.LTC_FLOAT_1,n.rectAreaLTC2=Je.LTC_FLOAT_2):(n.rectAreaLTC1=Je.LTC_HALF_1,n.rectAreaLTC2=Je.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=d;let B=n.hash;(B.sunLength!==f||B.directionalLength!==g||B.pointLength!==p||B.spotLength!==v||B.rectAreaLength!==y||B.hemiLength!==M||B.numSunShadows!==m||B.numDirectionalShadows!==A||B.numPointShadows!==R||B.numSpotShadows!==_||B.numSpotMaps!==E||B.numLightProbes!==w)&&(n.sun.length=f,n.directional.length=g,n.spot.length=v,n.rectArea.length=y,n.point.length=p,n.hemi.length=M,n.sunShadow.length=m,n.sunShadowMap.length=m,n.sunShadowMatrix.length=S,n.sunShadowCascade.length=S,n.directionalShadow.length=A,n.directionalShadowMap.length=A,n.directionalShadowMatrix.length=A,n.pointShadow.length=R,n.pointShadowMap.length=R,n.pointShadowMatrix.length=R,n.spotShadow.length=_,n.spotShadowMap.length=_,n.spotLightMatrix.length=_+E-D,n.spotLightMap.length=E,n.numSpotLightShadowsWithMaps=D,n.numLightProbes=w,B.sunLength=f,B.directionalLength=g,B.pointLength=p,B.spotLength=v,B.rectAreaLength=y,B.hemiLength=M,B.numSunShadows=m,B.numDirectionalShadows=A,B.numPointShadows=R,B.numSpotShadows=_,B.numSpotMaps=E,B.numLightProbes=w,n.version=Gy++)}function l(c,h){let u=0,d=0,f=0,m=0,S=0,g=0,p=h.matrixWorldInverse;for(let v=0,y=c.length;v<y;v++){let M=c[v];if(M.isSunLight){let A=n.sun[u];A.direction.setFromMatrixPosition(M.matrixWorld),A.direction.transformDirection(p),u++}else if(M.isDirectionalLight){let A=n.directional[d];A.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),A.direction.sub(s),A.direction.transformDirection(p),d++}else if(M.isSpotLight){let A=n.spot[m];A.position.setFromMatrixPosition(M.matrixWorld),A.position.applyMatrix4(p),A.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),A.direction.sub(s),A.direction.transformDirection(p),m++}else if(M.isRectAreaLight){let A=n.rectArea[S];A.position.setFromMatrixPosition(M.matrixWorld),A.position.applyMatrix4(p),o.identity(),r.copy(M.matrixWorld),r.premultiply(p),o.extractRotation(r),A.halfWidth.set(M.width*.5,0,0),A.halfHeight.set(0,M.height*.5,0),A.halfWidth.applyMatrix4(o),A.halfHeight.applyMatrix4(o),S++}else if(M.isPointLight){let A=n.point[f];A.position.setFromMatrixPosition(M.matrixWorld),A.position.applyMatrix4(p),f++}else if(M.isHemisphereLight){let A=n.hemi[g];A.direction.setFromMatrixPosition(M.matrixWorld),A.direction.transformDirection(p),g++}}}return{setup:a,setupView:l,state:n}}function Jp(i){let e=new Wy(i),t=[],n=[],s=[];function r(u){h.camera=u,t.length=0,n.length=0,s.length=0}function o(u){u.isLightProbeGrid?s.push(u):t.push(u)}function a(u){n.push(u)}function l(){e.setup(t),s.sort((u,d)=>u.priority-d.priority||u.id-d.id)}function c(u){e.setupView(t,u)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:o,pushShadow:a}}function Xy(i){let e=new WeakMap;function t(s,r=0){let o=e.get(s),a;return o===void 0?(a=new Jp(i),e.set(s,[a])):r>=o.length?(a=new Jp(i),o.push(a)):a=o[r],a}function n(){e=new WeakMap}return{get:t,dispose:n}}var qy=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Yy=`uniform sampler2D shadow_pass;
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
}`,Ky=[new F(1,0,0),new F(-1,0,0),new F(0,1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1)],$y=[new F(0,-1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1),new F(0,-1,0),new F(0,-1,0)],jp=new dt,Wa=new F,Yu=new F;function Zy(i,e,t){let n=new Xs,s=new Ae,r=new Ae,o=new on,a=new nc,l=new ic,c={},h=t.maxTextureSize,u={[ns]:Un,[Un]:ns,[_n]:_n},d=new cn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ae},radius:{value:4}},vertexShader:qy,fragmentShader:Yy}),f=d.clone();f.defines.HORIZONTAL_PASS=1;let m=new Jt;m.setAttribute("position",new Tn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let S=new xe(m,d),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=xr;let p=this.type;this.render=function(R,_,E){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||R.length===0)return;this.type===Yf&&(mt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=xr);let D=i.getRenderTarget(),w=i.getActiveCubeFace(),B=i.getActiveMipmapLevel(),I=i.state;I.setBlending(Zn),I.buffers.depth.getReversed()===!0?I.buffers.color.setClear(0,0,0,0):I.buffers.color.setClear(1,1,1,1),I.buffers.depth.setTest(!0),I.setScissorTest(!1);let G=p!==this.type;G&&_.traverse(function(O){O.material&&(Array.isArray(O.material)?O.material.forEach(X=>X.needsUpdate=!0):O.material.needsUpdate=!0)});for(let O=0,X=R.length;O<X;O++){let ee=R[O],Z=ee.shadow;if(Z===void 0){mt("WebGLShadowMap:",ee,"has no shadow.");continue}if(Z.autoUpdate===!1&&Z.needsUpdate===!1)continue;s.copy(Z.mapSize);let _e=Z.getFrameExtents();s.multiply(_e),r.copy(Z.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/_e.x),s.x=r.x*_e.x,Z.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/_e.y),s.y=r.y*_e.y,Z.mapSize.y=r.y));let re=i.state.buffers.depth.getReversed();if(Z.camera._reversedDepth=re,Z.map===null||G===!0){if(Z.map!==null&&(Z.map.depthTexture!==null&&(Z.map.depthTexture.dispose(),Z.map.depthTexture=null),Z.map.dispose()),this.type===ho){if(ee.isPointLight){mt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}Z.map=new An(s.x,s.y,{format:Zs,type:On,minFilter:Bn,magFilter:Bn,generateMipmaps:!1}),Z.map.texture.name=ee.name+".shadowMap",Z.map.depthTexture=new ki(s.x,s.y,yi),Z.map.depthTexture.name=ee.name+".shadowMapDepth",Z.map.depthTexture.format=ys,Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=wn,Z.map.depthTexture.magFilter=wn}else ee.isPointLight?(Z.map=new qa(s.x),Z.map.depthTexture=new aa(s.x,Vi)):(Z.map=new An(s.x,s.y),Z.map.depthTexture=new ki(s.x,s.y,Vi)),Z.map.depthTexture.name=ee.name+".shadowMap",Z.map.depthTexture.format=ys,this.type===xr?(Z.map.depthTexture.compareFunction=re?Du:Lu,Z.map.depthTexture.minFilter=Bn,Z.map.depthTexture.magFilter=Bn):(Z.map.depthTexture.compareFunction=null,Z.map.depthTexture.minFilter=wn,Z.map.depthTexture.magFilter=wn);Z.camera.updateProjectionMatrix()}Z.map.isWebGLCubeRenderTarget!==!0&&(Z.map.width!==s.x||Z.map.height!==s.y)&&Z.map.setSize(s.x,s.y);let ve=Z.map.isWebGLCubeRenderTarget?6:Z.getViewportCount();ee.isPointLight!==!0&&Z.updateMatrices(ee,E);let me=(Z.camera.layers.mask&4294967294)!==0?Z.camera.layers:E.layers;for(let ye=0;ye<ve;ye++){let Fe=Z.getCamera(ye);if(ee.isPointLight){let pe=Z.camera,we=Z.matrix,Ie=ee.distance||pe.far;Ie!==pe.far&&(pe.far=Ie,pe.updateProjectionMatrix()),Wa.setFromMatrixPosition(ee.matrixWorld),pe.position.copy(Wa),Yu.copy(pe.position),Yu.add(Ky[ye]),pe.up.copy($y[ye]),pe.lookAt(Yu),pe.updateMatrixWorld(),we.makeTranslation(-Wa.x,-Wa.y,-Wa.z),jp.multiplyMatrices(pe.projectionMatrix,pe.matrixWorldInverse),Z._frustum.setFromProjectionMatrix(jp,pe.coordinateSystem,pe.reversedDepth)}if(Z.map.isWebGLCubeRenderTarget)i.setRenderTarget(Z.map,ye),i.clear();else{ye===0&&(i.setRenderTarget(Z.map),i.clear());let pe=Z.getViewport(ye);o.set(r.x*pe.x,r.y*pe.y,r.x*pe.z,r.y*pe.w),I.viewport(o)}n=Z.getFrustum(ye),M(_,E,Fe,ee,me,this.type)}Z.isPointLightShadow!==!0&&this.type===ho&&v(Z,E),Z.needsUpdate=!1}p=this.type,g.needsUpdate=!1,i.setRenderTarget(D,w,B)};function v(R,_){let E=e.update(S);d.defines.VSM_SAMPLES!==R.blurSamples&&(d.defines.VSM_SAMPLES=R.blurSamples,f.defines.VSM_SAMPLES=R.blurSamples,d.needsUpdate=!0,f.needsUpdate=!0),R.mapPass===null?R.mapPass=new An(s.x,s.y,{format:Zs,type:On}):(R.mapPass.width!==R.map.width||R.mapPass.height!==R.map.height)&&R.mapPass.setSize(R.map.width,R.map.height),d.uniforms.shadow_pass.value=R.map.depthTexture,d.uniforms.resolution.value.set(R.map.width,R.map.height),d.uniforms.radius.value=R.radius,i.setRenderTarget(R.mapPass),i.clear(),i.renderBufferDirect(_,null,E,d,S,null),f.uniforms.shadow_pass.value=R.mapPass.texture,f.uniforms.resolution.value.set(R.map.width,R.map.height),f.uniforms.radius.value=R.radius,i.setRenderTarget(R.map),i.clear(),i.renderBufferDirect(_,null,E,f,S,null)}function y(R,_,E,D){let w=null,B=E.isPointLight===!0?R.customDistanceMaterial:R.customDepthMaterial;if(B!==void 0)w=B;else if(w=E.isPointLight===!0?l:a,i.localClippingEnabled&&_.clipShadows===!0&&Array.isArray(_.clippingPlanes)&&_.clippingPlanes.length!==0||_.displacementMap&&_.displacementScale!==0||_.alphaMap&&_.alphaTest>0||_.map&&_.alphaTest>0||_.alphaToCoverage===!0){let I=w.uuid,G=_.uuid,O=c[I];O===void 0&&(O={},c[I]=O);let X=O[G];X===void 0&&(X=w.clone(),O[G]=X,_.addEventListener("dispose",A)),w=X}if(w.visible=_.visible,w.wireframe=_.wireframe,D===ho?w.side=_.shadowSide!==null?_.shadowSide:_.side:w.side=_.shadowSide!==null?_.shadowSide:u[_.side],w.alphaMap=_.alphaMap,w.alphaTest=_.alphaToCoverage===!0?.5:_.alphaTest,w.map=_.map,w.clipShadows=_.clipShadows,w.clippingPlanes=_.clippingPlanes,w.clipIntersection=_.clipIntersection,w.displacementMap=_.displacementMap,w.displacementScale=_.displacementScale,w.displacementBias=_.displacementBias,w.wireframeLinewidth=_.wireframeLinewidth,w.linewidth=_.linewidth,E.isPointLight===!0&&w.isMeshDistanceMaterial===!0){let I=i.properties.get(w);I.light=E}return w}function M(R,_,E,D,w,B){if(R.visible===!1)return;if(R.layers.test(w)&&(R.isMesh||R.isLine||R.isPoints)&&(R.castShadow||R.receiveShadow&&B===ho)&&(!R.frustumCulled||R.intersectsFrustum(n))){R.modelViewMatrix.multiplyMatrices(E.matrixWorldInverse,R.matrixWorld);let O=e.update(R),X=R.material;if(Array.isArray(X)){let ee=O.groups;for(let Z=0,_e=ee.length;Z<_e;Z++){let re=ee[Z],ve=X[re.materialIndex];if(ve&&ve.visible){let me=y(R,ve,D,B);R.onBeforeShadow(i,R,_,E,O,me,re),i.renderBufferDirect(E,null,O,me,R,re),R.onAfterShadow(i,R,_,E,O,me,re)}}}else if(X.visible){let ee=y(R,X,D,B);R.onBeforeShadow(i,R,_,E,O,ee,null),i.renderBufferDirect(E,null,O,ee,R,null),R.onAfterShadow(i,R,_,E,O,ee,null)}}let G=R.children;for(let O=0,X=G.length;O<X;O++)M(G[O],_,E,D,w,B)}function A(R){R.target.removeEventListener("dispose",A);for(let E in c){let D=c[E],w=R.target.uuid;w in D&&(D[w].dispose(),delete D[w])}}}function Jy(i,e){function t(){let N=!1,Q=new on,J=null,b=new on(0,0,0,0);return{setMask:function(L){J!==L&&!N&&(i.colorMask(L,L,L,L),J=L)},setLocked:function(L){N=L},setClear:function(L,z,ce,he,te){te===!0&&(L*=he,z*=he,ce*=he),Q.set(L,z,ce,he),b.equals(Q)===!1&&(i.clearColor(L,z,ce,he),b.copy(Q))},reset:function(){N=!1,J=null,b.set(-1,0,0,0)}}}function n(){let N=!1,Q=!1,J=null,b=null,L=null;return{setReversed:function(z){if(Q!==z){let ce=e.get("EXT_clip_control");z?ce.clipControlEXT(ce.LOWER_LEFT_EXT,ce.ZERO_TO_ONE_EXT):ce.clipControlEXT(ce.LOWER_LEFT_EXT,ce.NEGATIVE_ONE_TO_ONE_EXT),Q=z;let he=L;L=null,this.setClear(he)}},getReversed:function(){return Q},setTest:function(z){z?Ce(i.DEPTH_TEST):Oe(i.DEPTH_TEST)},setMask:function(z){J!==z&&!N&&(i.depthMask(z),J=z)},setFunc:function(z){if(Q&&(z=bp[z]),b!==z){switch(z){case Fl:i.depthFunc(i.NEVER);break;case Bl:i.depthFunc(i.ALWAYS);break;case zl:i.depthFunc(i.LESS);break;case Yr:i.depthFunc(i.LEQUAL);break;case Hl:i.depthFunc(i.EQUAL);break;case kl:i.depthFunc(i.GEQUAL);break;case Gl:i.depthFunc(i.GREATER);break;case Vl:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}b=z}},setLocked:function(z){N=z},setClear:function(z){L!==z&&(L=z,Q&&(z=1-z),i.clearDepth(z))},reset:function(){N=!1,J=null,b=null,L=null,Q=!1}}}function s(){let N=!1,Q=null,J=null,b=null,L=null,z=null,ce=null,he=null,te=null;return{setTest:function(Re){N||(Re?Ce(i.STENCIL_TEST):Oe(i.STENCIL_TEST))},setMask:function(Re){Q!==Re&&!N&&(i.stencilMask(Re),Q=Re)},setFunc:function(Re,be,ge){(J!==Re||b!==be||L!==ge)&&(i.stencilFunc(Re,be,ge),J=Re,b=be,L=ge)},setOp:function(Re,be,ge){(z!==Re||ce!==be||he!==ge)&&(i.stencilOp(Re,be,ge),z=Re,ce=be,he=ge)},setLocked:function(Re){N=Re},setClear:function(Re){te!==Re&&(i.clearStencil(Re),te=Re)},reset:function(){N=!1,Q=null,J=null,b=null,L=null,z=null,ce=null,he=null,te=null}}}let r=new t,o=new n,a=new s,l={},c=new WeakMap,h={},u={},d={},f=new WeakMap,m=[],S=null,g=!1,p=null,v=null,y=null,M=null,A=null,R=null,_=null,E=new $e(0,0,0),D=0,w=!1,B=null,I=null,G=null,O=null,X=null,ee=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),Z=!1,_e=0,re=i.getParameter(i.VERSION);re.indexOf("WebGL")!==-1?(_e=parseFloat(/^WebGL (\d)/.exec(re)[1]),Z=_e>=1):re.indexOf("OpenGL ES")!==-1&&(_e=parseFloat(/^OpenGL ES (\d)/.exec(re)[1]),Z=_e>=2);let ve=null,me={},ye=i.getParameter(i.SCISSOR_BOX),Fe=i.getParameter(i.VIEWPORT),pe=new on().fromArray(ye),we=new on().fromArray(Fe);function Ie(N,Q,J,b){let L=new Uint8Array(4),z=i.createTexture();i.bindTexture(N,z),i.texParameteri(N,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(N,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let ce=0;ce<J;ce++)N===i.TEXTURE_3D||N===i.TEXTURE_2D_ARRAY?i.texImage3D(Q,0,i.RGBA,1,1,b,0,i.RGBA,i.UNSIGNED_BYTE,L):i.texImage2D(Q+ce,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,L);return z}let Xe={};Xe[i.TEXTURE_2D]=Ie(i.TEXTURE_2D,i.TEXTURE_2D,1),Xe[i.TEXTURE_CUBE_MAP]=Ie(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Xe[i.TEXTURE_2D_ARRAY]=Ie(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Xe[i.TEXTURE_3D]=Ie(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),Ce(i.DEPTH_TEST),o.setFunc(Yr),Me(!1),Te(_u),Ce(i.CULL_FACE),K(Zn);function Ce(N){h[N]!==!0&&(i.enable(N),h[N]=!0)}function Oe(N){h[N]!==!1&&(i.disable(N),h[N]=!1)}function st(N,Q){return d[N]!==Q?(i.bindFramebuffer(N,Q),d[N]=Q,N===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=Q),N===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=Q),!0):!1}function qe(N,Q){let J=m,b=!1;if(N){J=f.get(Q),J===void 0&&(J=[],f.set(Q,J));let L=N.textures;if(J.length!==L.length||J[0]!==i.COLOR_ATTACHMENT0){for(let z=0,ce=L.length;z<ce;z++)J[z]=i.COLOR_ATTACHMENT0+z;J.length=L.length,b=!0}}else J[0]!==i.BACK&&(J[0]=i.BACK,b=!0);b&&i.drawBuffers(J)}function it(N){return S!==N?(i.useProgram(N),S=N,!0):!1}let de={[Ci]:i.FUNC_ADD,[Kf]:i.FUNC_SUBTRACT,[$f]:i.FUNC_REVERSE_SUBTRACT};de[Zf]=i.MIN,de[Jf]=i.MAX;let Y={[vr]:i.ZERO,[jf]:i.ONE,[Qf]:i.SRC_COLOR,[Su]:i.SRC_ALPHA,[ip]:i.SRC_ALPHA_SATURATE,[Pa]:i.DST_COLOR,[Ca]:i.DST_ALPHA,[ep]:i.ONE_MINUS_SRC_COLOR,[bu]:i.ONE_MINUS_SRC_ALPHA,[np]:i.ONE_MINUS_DST_COLOR,[tp]:i.ONE_MINUS_DST_ALPHA,[sp]:i.CONSTANT_COLOR,[rp]:i.ONE_MINUS_CONSTANT_COLOR,[op]:i.CONSTANT_ALPHA,[ap]:i.ONE_MINUS_CONSTANT_ALPHA};function K(N,Q,J,b,L,z,ce,he,te,Re){if(N===Zn){g===!0&&(Oe(i.BLEND),g=!1);return}if(g===!1&&(Ce(i.BLEND),g=!0),N!==fc){if(N!==p||Re!==w){if((v!==Ci||A!==Ci)&&(i.blendEquation(i.FUNC_ADD),v=Ci,A=Ci),Re)switch(N){case uo:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Xn:i.blendFunc(i.ONE,i.ONE);break;case yu:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Mu:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:Et("WebGLState: Invalid blending: ",N);break}else switch(N){case uo:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Xn:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case yu:Et("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Mu:Et("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Et("WebGLState: Invalid blending: ",N);break}y=null,M=null,R=null,_=null,E.set(0,0,0),D=0,p=N,w=Re}return}L=L||Q,z=z||J,ce=ce||b,(Q!==v||L!==A)&&(i.blendEquationSeparate(de[Q],de[L]),v=Q,A=L),(J!==y||b!==M||z!==R||ce!==_)&&(i.blendFuncSeparate(Y[J],Y[b],Y[z],Y[ce]),y=J,M=b,R=z,_=ce),(he.equals(E)===!1||te!==D)&&(i.blendColor(he.r,he.g,he.b,te),E.copy(he),D=te),p=N,w=!1}function x(N,Q){N.side===_n?Oe(i.CULL_FACE):Ce(i.CULL_FACE);let J=N.side===Un;Q&&(J=!J),Me(J),N.blending===uo&&N.transparent===!1?K(Zn):K(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),o.setFunc(N.depthFunc),o.setTest(N.depthTest),o.setMask(N.depthWrite),r.setMask(N.colorWrite);let b=N.stencilWrite;a.setTest(b),b&&(a.setMask(N.stencilWriteMask),a.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),a.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),He(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?Ce(i.SAMPLE_ALPHA_TO_COVERAGE):Oe(i.SAMPLE_ALPHA_TO_COVERAGE)}function Me(N){B!==N&&(N?i.frontFace(i.CW):i.frontFace(i.CCW),B=N)}function Te(N){N!==Xf?(Ce(i.CULL_FACE),N!==I&&(N===_u?i.cullFace(i.BACK):N===qf?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Oe(i.CULL_FACE),I=N}function Ke(N){N!==G&&(Z&&i.lineWidth(N),G=N)}function He(N,Q,J){N?(Ce(i.POLYGON_OFFSET_FILL),(O!==Q||X!==J)&&(O=Q,X=J,o.getReversed()&&(Q=-Q,J=-J),i.polygonOffset(Q,J))):Oe(i.POLYGON_OFFSET_FILL)}function Ze(N){N?Ce(i.SCISSOR_TEST):Oe(i.SCISSOR_TEST)}function ft(N){N===void 0&&(N=i.TEXTURE0+ee-1),ve!==N&&(i.activeTexture(N),ve=N)}function tt(N,Q,J){J===void 0&&(ve===null?J=i.TEXTURE0+ee-1:J=ve);let b=me[J];b===void 0&&(b={type:void 0,texture:void 0},me[J]=b),(b.type!==N||b.texture!==Q)&&(ve!==J&&(i.activeTexture(J),ve=J),i.bindTexture(N,Q||Xe[N]),b.type=N,b.texture=Q)}function V(){let N=me[ve];N!==void 0&&N.type!==void 0&&(i.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function _t(){try{i.compressedTexImage2D(...arguments)}catch(N){Et("WebGLState:",N)}}function nt(){try{i.compressedTexImage3D(...arguments)}catch(N){Et("WebGLState:",N)}}function ct(){try{i.texSubImage2D(...arguments)}catch(N){Et("WebGLState:",N)}}function De(){try{i.texSubImage3D(...arguments)}catch(N){Et("WebGLState:",N)}}function Tt(){try{i.compressedTexSubImage2D(...arguments)}catch(N){Et("WebGLState:",N)}}function We(){try{i.compressedTexSubImage3D(...arguments)}catch(N){Et("WebGLState:",N)}}function rt(){try{i.texStorage2D(...arguments)}catch(N){Et("WebGLState:",N)}}function U(){try{i.texStorage3D(...arguments)}catch(N){Et("WebGLState:",N)}}function T(){try{i.texImage2D(...arguments)}catch(N){Et("WebGLState:",N)}}function le(){try{i.texImage3D(...arguments)}catch(N){Et("WebGLState:",N)}}function Ee(N){return u[N]!==void 0?u[N]:i.getParameter(N)}function Se(N,Q){u[N]!==Q&&(i.pixelStorei(N,Q),u[N]=Q)}function Le(N){pe.equals(N)===!1&&(i.scissor(N.x,N.y,N.z,N.w),pe.copy(N))}function q(N){we.equals(N)===!1&&(i.viewport(N.x,N.y,N.z,N.w),we.copy(N))}function W(N,Q){let J=c.get(Q);J===void 0&&(J=new WeakMap,c.set(Q,J));let b=J.get(N);b===void 0&&(b=i.getUniformBlockIndex(Q,N.name),i.uniformBlockBinding(Q,b,b),J.set(N,b))}function k(N,Q,J){let L=c.get(Q).get(N);l[L]!==J&&(i.bindBufferBase(i.UNIFORM_BUFFER,L,J),l[L]=J)}function j(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},u={},ve=null,me={},d={},l={},f=new WeakMap,m=[],S=null,g=!1,p=null,v=null,y=null,M=null,A=null,R=null,_=null,E=new $e(0,0,0),D=0,w=!1,B=null,I=null,G=null,O=null,X=null,pe.set(0,0,i.canvas.width,i.canvas.height),we.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:Ce,disable:Oe,bindFramebuffer:st,drawBuffers:qe,useProgram:it,setBlending:K,setMaterial:x,setFlipSided:Me,setCullFace:Te,setLineWidth:Ke,setPolygonOffset:He,setScissorTest:Ze,activeTexture:ft,bindTexture:tt,unbindTexture:V,compressedTexImage2D:_t,compressedTexImage3D:nt,texImage2D:T,texImage3D:le,pixelStorei:Se,getParameter:Ee,updateUBOMapping:W,uniformBlockBinding:k,texStorage2D:rt,texStorage3D:U,texSubImage2D:ct,texSubImage3D:De,compressedTexSubImage2D:Tt,compressedTexSubImage3D:We,scissor:Le,viewport:q,reset:j}}function jy(i,e,t,n,s,r,o){let a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Ae,h=new WeakMap,u=new Set,d,f=new WeakMap,m=new Set,S=new FinalizationRegistry(U=>m.delete(U)),g=!1;try{g=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(U,T){return g?new OffscreenCanvas(U,T):Zr("canvas")}function v(U,T,le){let Ee=1,Se=rt(U);if((Se.width>le||Se.height>le)&&(Ee=le/Math.max(Se.width,Se.height)),Ee<1)if(typeof HTMLImageElement<"u"&&U instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&U instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&U instanceof ImageBitmap||typeof VideoFrame<"u"&&U instanceof VideoFrame){let Le=Math.floor(Ee*Se.width),q=Math.floor(Ee*Se.height);d===void 0&&(d=p(Le,q));let W=T?p(Le,q):d;return W.width=Le,W.height=q,W.getContext("2d").drawImage(U,0,0,Le,q),mt("WebGLRenderer: Texture has been resized from ("+Se.width+"x"+Se.height+") to ("+Le+"x"+q+")."),W}else return"data"in U&&mt("WebGLRenderer: Image in DataTexture is too big ("+Se.width+"x"+Se.height+")."),U;return U}function y(U){return U.generateMipmaps}function M(U){i.generateMipmap(U)}function A(U){return U.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:U.isWebGL3DRenderTarget?i.TEXTURE_3D:U.isWebGLArrayRenderTarget||U.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function R(U,T,le,Ee,Se,Le=!1){if(U!==null){if(i[U]!==void 0)return i[U];mt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+U+"'")}let q;Ee&&(q=e.get("EXT_texture_norm16"),q||mt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let W=T;if(T===i.RED&&(le===i.FLOAT&&(W=i.R32F),le===i.HALF_FLOAT&&(W=i.R16F),le===i.UNSIGNED_BYTE&&(W=i.R8),le===i.UNSIGNED_SHORT&&q&&(W=q.R16_EXT),le===i.SHORT&&q&&(W=q.R16_SNORM_EXT)),T===i.RED_INTEGER&&(le===i.UNSIGNED_BYTE&&(W=i.R8UI),le===i.UNSIGNED_SHORT&&(W=i.R16UI),le===i.UNSIGNED_INT&&(W=i.R32UI),le===i.BYTE&&(W=i.R8I),le===i.SHORT&&(W=i.R16I),le===i.INT&&(W=i.R32I)),T===i.RG&&(le===i.FLOAT&&(W=i.RG32F),le===i.HALF_FLOAT&&(W=i.RG16F),le===i.UNSIGNED_BYTE&&(W=i.RG8),le===i.UNSIGNED_SHORT&&q&&(W=q.RG16_EXT),le===i.SHORT&&q&&(W=q.RG16_SNORM_EXT)),T===i.RG_INTEGER&&(le===i.UNSIGNED_BYTE&&(W=i.RG8UI),le===i.UNSIGNED_SHORT&&(W=i.RG16UI),le===i.UNSIGNED_INT&&(W=i.RG32UI),le===i.BYTE&&(W=i.RG8I),le===i.SHORT&&(W=i.RG16I),le===i.INT&&(W=i.RG32I)),T===i.RGB_INTEGER&&(le===i.UNSIGNED_BYTE&&(W=i.RGB8UI),le===i.UNSIGNED_SHORT&&(W=i.RGB16UI),le===i.UNSIGNED_INT&&(W=i.RGB32UI),le===i.BYTE&&(W=i.RGB8I),le===i.SHORT&&(W=i.RGB16I),le===i.INT&&(W=i.RGB32I)),T===i.RGBA_INTEGER&&(le===i.UNSIGNED_BYTE&&(W=i.RGBA8UI),le===i.UNSIGNED_SHORT&&(W=i.RGBA16UI),le===i.UNSIGNED_INT&&(W=i.RGBA32UI),le===i.BYTE&&(W=i.RGBA8I),le===i.SHORT&&(W=i.RGBA16I),le===i.INT&&(W=i.RGBA32I)),T===i.RGB&&(le===i.UNSIGNED_SHORT&&q&&(W=q.RGB16_EXT),le===i.SHORT&&q&&(W=q.RGB16_SNORM_EXT),le===i.UNSIGNED_INT_5_9_9_9_REV&&(W=i.RGB9_E5),le===i.UNSIGNED_INT_10F_11F_11F_REV&&(W=i.R11F_G11F_B10F)),T===i.RGBA){let k=Le?Zo:Nt.getTransfer(Se);le===i.FLOAT&&(W=i.RGBA32F),le===i.HALF_FLOAT&&(W=i.RGBA16F),le===i.UNSIGNED_BYTE&&(W=k===en?i.SRGB8_ALPHA8:i.RGBA8),le===i.UNSIGNED_SHORT&&q&&(W=q.RGBA16_EXT),le===i.SHORT&&q&&(W=q.RGBA16_SNORM_EXT),le===i.UNSIGNED_SHORT_4_4_4_4&&(W=i.RGBA4),le===i.UNSIGNED_SHORT_5_5_5_1&&(W=i.RGB5_A1)}return(W===i.R16F||W===i.R32F||W===i.RG16F||W===i.RG32F||W===i.RGBA16F||W===i.RGBA32F)&&e.get("EXT_color_buffer_float"),W}function _(U,T){let le;return U?T===null||T===Vi||T===Ls?le=i.DEPTH24_STENCIL8:T===yi?le=i.DEPTH32F_STENCIL8:T===mo&&(le=i.DEPTH24_STENCIL8,mt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):T===null||T===Vi||T===Ls?le=i.DEPTH_COMPONENT24:T===yi?le=i.DEPTH_COMPONENT32F:T===mo&&(le=i.DEPTH_COMPONENT16),le}function E(U,T){return y(U)===!0||U.isFramebufferTexture&&U.minFilter!==wn&&U.minFilter!==Bn?Math.log2(Math.max(T.width,T.height))+1:U.mipmaps.length>0?U.mipmaps.length:U.isCompressedTexture&&Array.isArray(U.image)?T.mipmaps.length:1}function D(U){let T=new WeakRef(U);n.get(U).__ref=T,m.add(T),S.register(U,T,T)}function w(U){let T=n.get(U).__ref;T!==void 0&&(m.delete(T),S.unregister(T))}function B(U){G(U.target)}function I(U){O(U.target)}function G(U){U.removeEventListener("dispose",B),w(U),ee(U),U.isVideoTexture&&h.delete(U),U.isHTMLTexture&&u.delete(U)}function O(U){U.removeEventListener("dispose",I),w(U),_e(U)}function X(){for(let U of m){let T=U.deref();T!==void 0&&(T.isRenderTarget===!0?O(T):G(T))}m.clear(),u.clear()}function ee(U){let T=n.get(U);if(T.__webglInit===void 0)return;let le=U.source,Ee=f.get(le);if(Ee){let Se=Ee[T.__cacheKey];Se.usedTimes--,Se.usedTimes===0&&Z(U),Object.keys(Ee).length===0&&f.delete(le)}n.remove(U)}function Z(U){let T=n.get(U);i.deleteTexture(T.__webglTexture);let le=U.source,Ee=f.get(le);delete Ee[T.__cacheKey],o.memory.textures--}function _e(U){let T=n.get(U);T.__depthDisposeCallback&&T.__depthDisposeCallback();let le=U.depthTexture;if(le&&le.renderTarget===U&&G(le),U.isWebGLCubeRenderTarget)for(let Se=0;Se<6;Se++){if(Array.isArray(T.__webglFramebuffer[Se]))for(let Le=0;Le<T.__webglFramebuffer[Se].length;Le++)i.deleteFramebuffer(T.__webglFramebuffer[Se][Le]);else i.deleteFramebuffer(T.__webglFramebuffer[Se]);T.__webglDepthbuffer&&i.deleteRenderbuffer(T.__webglDepthbuffer[Se])}else{if(Array.isArray(T.__webglFramebuffer))for(let Se=0;Se<T.__webglFramebuffer.length;Se++)i.deleteFramebuffer(T.__webglFramebuffer[Se]);else i.deleteFramebuffer(T.__webglFramebuffer);if(T.__webglDepthbuffer&&i.deleteRenderbuffer(T.__webglDepthbuffer),T.__webglMultisampledFramebuffer&&i.deleteFramebuffer(T.__webglMultisampledFramebuffer),T.__webglColorRenderbuffer)for(let Se=0;Se<T.__webglColorRenderbuffer.length;Se++)T.__webglColorRenderbuffer[Se]&&i.deleteRenderbuffer(T.__webglColorRenderbuffer[Se]);T.__webglDepthRenderbuffer&&i.deleteRenderbuffer(T.__webglDepthRenderbuffer)}let Ee=U.textures;for(let Se=0,Le=Ee.length;Se<Le;Se++){let q=n.get(Ee[Se]);q.__webglTexture&&(i.deleteTexture(q.__webglTexture),o.memory.textures--),n.remove(Ee[Se])}n.remove(U)}let re=0;function ve(){re=0}function me(){return re}function ye(U){re=U}function Fe(){let U=re;return U>=s.maxTextures&&mt("WebGLTextures: Trying to use "+(U+1)+" texture units while this GPU supports only "+s.maxTextures),re+=1,U}function pe(U){let T=[];return T.push(U.wrapS),T.push(U.wrapT),T.push(U.wrapR||0),T.push(U.magFilter),T.push(U.minFilter),T.push(U.anisotropy),T.push(U.internalFormat),T.push(U.format),T.push(U.type),T.push(U.generateMipmaps),T.push(U.mipmapsAutoUpdate),T.push(U.premultiplyAlpha),T.push(U.flipY),T.push(U.unpackAlignment),T.push(U.colorSpace),T.join()}function we(U,T){let le=n.get(U);if(U.isVideoTexture&&Tt(U),U.isRenderTargetTexture===!1&&U.isExternalTexture!==!0&&U.version>0&&le.__version!==U.version){let Ee=U.image;if(Ee===null)mt("WebGLRenderer: Texture marked for update but no image data found.");else if(Ee.complete===!1)mt("WebGLRenderer: Texture marked for update but image is incomplete");else{x(le,U,T);return}}else U.isExternalTexture&&(le.__webglTexture=U.sourceTexture?U.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,le.__webglTexture,i.TEXTURE0+T)}function Ie(U,T){let le=n.get(U);if(U.isRenderTargetTexture===!1&&U.version>0&&le.__version!==U.version){x(le,U,T);return}else U.isExternalTexture&&(le.__webglTexture=U.sourceTexture?U.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,le.__webglTexture,i.TEXTURE0+T)}function Xe(U,T){let le=n.get(U);if(U.isRenderTargetTexture===!1&&U.version>0&&le.__version!==U.version){x(le,U,T);return}t.bindTexture(i.TEXTURE_3D,le.__webglTexture,i.TEXTURE0+T)}function Ce(U,T){let le=n.get(U);if(U.version>0&&le.__version!==U.version){Me(le,U,T);return}t.bindTexture(i.TEXTURE_CUBE_MAP,le.__webglTexture,i.TEXTURE0+T)}let Oe={[Vn]:i.REPEAT,[Ti]:i.CLAMP_TO_EDGE,[Kr]:i.MIRRORED_REPEAT},st={[wn]:i.NEAREST,[xc]:i.NEAREST_MIPMAP_NEAREST,[Mr]:i.NEAREST_MIPMAP_LINEAR,[Bn]:i.LINEAR,[po]:i.LINEAR_MIPMAP_NEAREST,[Pi]:i.LINEAR_MIPMAP_LINEAR},qe={[mp]:i.NEVER,[Nu]:i.ALWAYS,[gp]:i.LESS,[Lu]:i.LEQUAL,[xp]:i.EQUAL,[Du]:i.GEQUAL,[vp]:i.GREATER,[_p]:i.NOTEQUAL};function it(U,T){if(T.type===yi&&e.has("OES_texture_float_linear")===!1&&(T.magFilter===Bn||T.magFilter===po||T.magFilter===Mr||T.magFilter===Pi||T.minFilter===Bn||T.minFilter===po||T.minFilter===Mr||T.minFilter===Pi)&&mt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(U,i.TEXTURE_WRAP_S,Oe[T.wrapS]),i.texParameteri(U,i.TEXTURE_WRAP_T,Oe[T.wrapT]),(U===i.TEXTURE_3D||U===i.TEXTURE_2D_ARRAY)&&i.texParameteri(U,i.TEXTURE_WRAP_R,Oe[T.wrapR]),i.texParameteri(U,i.TEXTURE_MAG_FILTER,st[T.magFilter]),i.texParameteri(U,i.TEXTURE_MIN_FILTER,st[T.minFilter]),T.compareFunction&&(i.texParameteri(U,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(U,i.TEXTURE_COMPARE_FUNC,qe[T.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(T.magFilter===wn||T.minFilter!==Mr&&T.minFilter!==Pi||T.type===yi&&e.has("OES_texture_float_linear")===!1)return;if(T.anisotropy>1||n.get(T).__currentAnisotropy){let le=e.get("EXT_texture_filter_anisotropic");i.texParameterf(U,le.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(T.anisotropy,s.getMaxAnisotropy())),n.get(T).__currentAnisotropy=T.anisotropy}}}function de(U,T){let le=!1;U.__webglInit===void 0&&(U.__webglInit=!0,T.addEventListener("dispose",B),D(T));let Ee=T.source,Se=f.get(Ee);Se===void 0&&(Se={},f.set(Ee,Se));let Le=pe(T);if(Le!==U.__cacheKey){Se[Le]===void 0&&(Se[Le]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,le=!0),Se[Le].usedTimes++;let q=Se[U.__cacheKey];q!==void 0&&(Se[U.__cacheKey].usedTimes--,q.usedTimes===0&&Z(T)),U.__cacheKey=Le,U.__webglTexture=Se[Le].texture}return le}function Y(U,T,le){return Math.floor(Math.floor(U/le)/T)}function K(U,T,le,Ee){let Le=U.updateRanges;if(Le.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,T.width,T.height,le,Ee,T.data);else{Le.sort((N,Q)=>N.start-Q.start);let q=0;for(let N=1;N<Le.length;N++){let Q=Le[q],J=Le[N],b=Q.start+Q.count,L=Y(J.start,T.width,4),z=Y(Q.start,T.width,4);J.start<=b+1&&L===z&&Y(J.start+J.count-1,T.width,4)===L?Q.count=Math.max(Q.count,J.start+J.count-Q.start):(++q,Le[q]=J)}Le.length=q+1;let W=t.getParameter(i.UNPACK_ROW_LENGTH),k=t.getParameter(i.UNPACK_SKIP_PIXELS),j=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,T.width);for(let N=0,Q=Le.length;N<Q;N++){let J=Le[N],b=Math.floor(J.start/4),L=Math.ceil(J.count/4),z=b%T.width,ce=Math.floor(b/T.width),he=L,te=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,z),t.pixelStorei(i.UNPACK_SKIP_ROWS,ce),t.texSubImage2D(i.TEXTURE_2D,0,z,ce,he,te,le,Ee,T.data)}U.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,W),t.pixelStorei(i.UNPACK_SKIP_PIXELS,k),t.pixelStorei(i.UNPACK_SKIP_ROWS,j)}}function x(U,T,le){let Ee=i.TEXTURE_2D;(T.isDataArrayTexture||T.isCompressedArrayTexture)&&(Ee=i.TEXTURE_2D_ARRAY),T.isData3DTexture&&(Ee=i.TEXTURE_3D);let Se=de(U,T),Le=T.source;t.bindTexture(Ee,U.__webglTexture,i.TEXTURE0+le);let q=n.get(Le);if(Le.version!==q.__version||Se===!0){if(t.activeTexture(i.TEXTURE0+le),(typeof ImageBitmap<"u"&&T.image instanceof ImageBitmap)===!1){let te=Nt.getPrimaries(Nt.workingColorSpace),Re=T.colorSpace===Ds?null:Nt.getPrimaries(T.colorSpace),be=T.colorSpace===Ds||te===Re?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,T.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,T.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,be)}t.pixelStorei(i.UNPACK_ALIGNMENT,T.unpackAlignment);let k=v(T.image,!1,s.maxTextureSize);k=We(T,k);let j=r.convert(T.format,T.colorSpace),N=r.convert(T.type),Q=R(T.internalFormat,j,N,T.normalized,T.colorSpace,T.isVideoTexture);it(Ee,T);let J,b=T.mipmaps,L=T.isVideoTexture!==!0,z=q.__version===void 0||Se===!0,ce=Le.dataReady,he=E(T,k);if(T.isDepthTexture)Q=_(T.format===Wi,T.type),z&&(L?t.texStorage2D(i.TEXTURE_2D,1,Q,k.width,k.height):t.texImage2D(i.TEXTURE_2D,0,Q,k.width,k.height,0,j,N,null));else if(T.isDataTexture)if(b.length>0){L&&z&&t.texStorage2D(i.TEXTURE_2D,he,Q,b[0].width,b[0].height);for(let te=0,Re=b.length;te<Re;te++)J=b[te],L?ce&&t.texSubImage2D(i.TEXTURE_2D,te,0,0,J.width,J.height,j,N,J.data):t.texImage2D(i.TEXTURE_2D,te,Q,J.width,J.height,0,j,N,J.data);T.generateMipmaps=!1}else L?(z&&t.texStorage2D(i.TEXTURE_2D,he,Q,k.width,k.height),ce&&K(T,k,j,N)):t.texImage2D(i.TEXTURE_2D,0,Q,k.width,k.height,0,j,N,k.data);else if(T.isCompressedTexture)if(T.isCompressedArrayTexture){L&&z&&t.texStorage3D(i.TEXTURE_2D_ARRAY,he,Q,b[0].width,b[0].height,k.depth);for(let te=0,Re=b.length;te<Re;te++)if(J=b[te],T.format!==pi)if(j!==null)if(L){if(ce)if(T.layerUpdates.size>0){let be=Xu(J.width,J.height,T.format,T.type);for(let ge of T.layerUpdates){let je=J.data.subarray(ge*be/J.data.BYTES_PER_ELEMENT,(ge+1)*be/J.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,te,0,0,ge,J.width,J.height,1,j,je)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,te,0,0,0,J.width,J.height,k.depth,j,J.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,te,Q,J.width,J.height,k.depth,0,J.data,0,0);else mt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else L?ce&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,te,0,0,0,J.width,J.height,k.depth,j,N,J.data):t.texImage3D(i.TEXTURE_2D_ARRAY,te,Q,J.width,J.height,k.depth,0,j,N,J.data);T.layerUpdates.size>0&&T.clearLayerUpdates()}else{L&&z&&t.texStorage2D(i.TEXTURE_2D,he,Q,b[0].width,b[0].height);for(let te=0,Re=b.length;te<Re;te++)J=b[te],T.format!==pi?j!==null?L?ce&&t.compressedTexSubImage2D(i.TEXTURE_2D,te,0,0,J.width,J.height,j,J.data):t.compressedTexImage2D(i.TEXTURE_2D,te,Q,J.width,J.height,0,J.data):mt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):L?ce&&t.texSubImage2D(i.TEXTURE_2D,te,0,0,J.width,J.height,j,N,J.data):t.texImage2D(i.TEXTURE_2D,te,Q,J.width,J.height,0,j,N,J.data)}else if(T.isDataArrayTexture)if(L){if(z&&t.texStorage3D(i.TEXTURE_2D_ARRAY,he,Q,k.width,k.height,k.depth),ce)if(T.layerUpdates.size>0){let te=Xu(k.width,k.height,T.format,T.type);for(let Re of T.layerUpdates){let be=k.data.subarray(Re*te/k.data.BYTES_PER_ELEMENT,(Re+1)*te/k.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Re,k.width,k.height,1,j,N,be)}T.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,k.width,k.height,k.depth,j,N,k.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,Q,k.width,k.height,k.depth,0,j,N,k.data);else if(T.isData3DTexture)L?(z&&t.texStorage3D(i.TEXTURE_3D,he,Q,k.width,k.height,k.depth),ce&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,k.width,k.height,k.depth,j,N,k.data)):t.texImage3D(i.TEXTURE_3D,0,Q,k.width,k.height,k.depth,0,j,N,k.data);else if(T.isFramebufferTexture){if(z)if(L)t.texStorage2D(i.TEXTURE_2D,he,Q,k.width,k.height);else{let te=k.width,Re=k.height;for(let be=0;be<he;be++)t.texImage2D(i.TEXTURE_2D,be,Q,te,Re,0,j,N,null),te>>=1,Re>>=1}}else if(T.isHTMLTexture){if("texElementImage2D"in i){let te=i.canvas;if(te.hasAttribute("layoutsubtree")||te.setAttribute("layoutsubtree","true"),k.parentNode!==te){te.appendChild(k),u.add(T),te.onpaint=Re=>{let be=Re.changedElements;for(let ge of u)be.includes(ge.image)&&(ge.needsUpdate=!0)},te.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,k);else{let be=i.RGBA,ge=i.RGBA,je=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,be,ge,je,k)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(b.length>0){if(L&&z){let te=rt(b[0]);t.texStorage2D(i.TEXTURE_2D,he,Q,te.width,te.height)}for(let te=0,Re=b.length;te<Re;te++)J=b[te],L?ce&&t.texSubImage2D(i.TEXTURE_2D,te,0,0,j,N,J):t.texImage2D(i.TEXTURE_2D,te,Q,j,N,J);T.generateMipmaps=!1}else if(L){if(z){let te=rt(k);t.texStorage2D(i.TEXTURE_2D,he,Q,te.width,te.height)}ce&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,j,N,k)}else t.texImage2D(i.TEXTURE_2D,0,Q,j,N,k);y(T)&&T.mipmapsAutoUpdate===!0&&M(Ee),q.__version=Le.version,T.onUpdate&&T.onUpdate(T)}U.__version=T.version}function Me(U,T,le){if(T.image.length!==6)return;let Ee=de(U,T),Se=T.source;t.bindTexture(i.TEXTURE_CUBE_MAP,U.__webglTexture,i.TEXTURE0+le);let Le=n.get(Se);if(Se.version!==Le.__version||Ee===!0){t.activeTexture(i.TEXTURE0+le);let q=Nt.getPrimaries(Nt.workingColorSpace),W=T.colorSpace===Ds?null:Nt.getPrimaries(T.colorSpace),k=T.colorSpace===Ds||q===W?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,T.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,T.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,T.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,k);let j=T.isCompressedTexture||T.image[0].isCompressedTexture,N=T.image[0]&&T.image[0].isDataTexture,Q=[];for(let ge=0;ge<6;ge++)!j&&!N?Q[ge]=v(T.image[ge],!0,s.maxCubemapSize):Q[ge]=N?T.image[ge].image:T.image[ge],Q[ge]=We(T,Q[ge]);let J=Q[0],b=r.convert(T.format,T.colorSpace),L=r.convert(T.type),z=R(T.internalFormat,b,L,T.normalized,T.colorSpace),ce=T.isVideoTexture!==!0,he=Le.__version===void 0||Ee===!0,te=Se.dataReady,Re=E(T,J);it(i.TEXTURE_CUBE_MAP,T);let be;if(T.isDepthTexture){if(z=_(T.format===Wi,T.type),he)if(ce)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,z,J.width,J.height);else for(let ge=0;ge<6;ge++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,z,J.width,J.height,0,b,L,null)}else if(j){ce&&he&&t.texStorage2D(i.TEXTURE_CUBE_MAP,Re,z,J.width,J.height);for(let ge=0;ge<6;ge++){be=Q[ge].mipmaps;for(let je=0;je<be.length;je++){let Qe=be[je];T.format!==pi?b!==null?ce?te&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,je,0,0,Qe.width,Qe.height,b,Qe.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,je,z,Qe.width,Qe.height,0,Qe.data):mt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):ce?te&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,je,0,0,Qe.width,Qe.height,b,L,Qe.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,je,z,Qe.width,Qe.height,0,b,L,Qe.data)}}}else{if(be=T.mipmaps,ce&&he){be.length>0&&Re++;let ge=rt(Q[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,Re,z,ge.width,ge.height)}for(let ge=0;ge<6;ge++)if(N){ce?te&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,0,0,Q[ge].width,Q[ge].height,b,L,Q[ge].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,z,Q[ge].width,Q[ge].height,0,b,L,Q[ge].data);for(let je=0;je<be.length;je++){let Ct=be[je].image[ge].image;ce?te&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,je+1,0,0,Ct.width,Ct.height,b,L,Ct.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,je+1,z,Ct.width,Ct.height,0,b,L,Ct.data)}}else{ce?te&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,0,0,b,L,Q[ge]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,z,b,L,Q[ge]);for(let je=0;je<be.length;je++){let Qe=be[je];ce?te&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,je+1,0,0,b,L,Qe.image[ge]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,je+1,z,b,L,Qe.image[ge])}}}y(T)&&T.mipmapsAutoUpdate===!0&&M(i.TEXTURE_CUBE_MAP),Le.__version=Se.version,T.onUpdate&&T.onUpdate(T)}U.__version=T.version}function Te(U,T,le,Ee,Se,Le){let q=r.convert(le.format,le.colorSpace),W=r.convert(le.type),k=R(le.internalFormat,q,W,le.normalized,le.colorSpace),j=n.get(T),N=n.get(le);if(N.__renderTarget=T,!j.__hasExternalTextures){let Q=Math.max(1,T.width>>Le),J=Math.max(1,T.height>>Le);Se===i.TEXTURE_3D||Se===i.TEXTURE_2D_ARRAY?t.texImage3D(Se,Le,k,Q,J,T.depth,0,q,W,null):t.texImage2D(Se,Le,k,Q,J,0,q,W,null)}t.bindFramebuffer(i.FRAMEBUFFER,U),De(T)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ee,Se,N.__webglTexture,0,ct(T)):(Se===i.TEXTURE_2D||Se>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&Se<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,Ee,Se,N.__webglTexture,Le),t.bindFramebuffer(i.FRAMEBUFFER,null)}function Ke(U,T,le){if(i.bindRenderbuffer(i.RENDERBUFFER,U),T.depthBuffer){let Ee=T.depthTexture,Se=Ee&&Ee.isDepthTexture?Ee.type:null,Le=_(T.stencilBuffer,Se),q=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;De(T)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ct(T),Le,T.width,T.height):le?i.renderbufferStorageMultisample(i.RENDERBUFFER,ct(T),Le,T.width,T.height):i.renderbufferStorage(i.RENDERBUFFER,Le,T.width,T.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,q,i.RENDERBUFFER,U)}else{let Ee=T.textures;for(let Se=0;Se<Ee.length;Se++){let Le=Ee[Se],q=r.convert(Le.format,Le.colorSpace),W=r.convert(Le.type),k=R(Le.internalFormat,q,W,Le.normalized,Le.colorSpace);De(T)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ct(T),k,T.width,T.height):le?i.renderbufferStorageMultisample(i.RENDERBUFFER,ct(T),k,T.width,T.height):i.renderbufferStorage(i.RENDERBUFFER,k,T.width,T.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function He(U,T,le){let Ee=T.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,U),!(T.depthTexture&&T.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let Se=n.get(T.depthTexture);Se.__renderTarget=T;let Le=Ee?T.depthTexture.image[0]:T.depthTexture.image;(!Se.__webglTexture||Le.width!==T.width||Le.height!==T.height)&&(Le.width=T.width,Le.height=T.height,T.depthTexture.needsUpdate=!0),Ee?Ce(T.depthTexture,0):we(T.depthTexture,0);let q=Se.__webglTexture,W=ct(T),k=Ee?i.TEXTURE_CUBE_MAP_POSITIVE_X+le:i.TEXTURE_2D,j=T.depthTexture.format===Wi?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(T.depthTexture.format===ys)De(T)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,j,k,q,0,W):i.framebufferTexture2D(i.FRAMEBUFFER,j,k,q,0);else if(T.depthTexture.format===Wi)De(T)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,j,k,q,0,W):i.framebufferTexture2D(i.FRAMEBUFFER,j,k,q,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Ze(U){let T=n.get(U),le=U.isWebGLCubeRenderTarget===!0;if(T.__boundDepthTexture!==U.depthTexture){let Ee=U.depthTexture;if(T.__depthDisposeCallback&&T.__depthDisposeCallback(),Ee){let Se=()=>{delete T.__boundDepthTexture,delete T.__depthDisposeCallback,Ee.removeEventListener("dispose",Se)};Ee.addEventListener("dispose",Se),T.__depthDisposeCallback=Se}T.__boundDepthTexture=Ee}if(U.depthTexture&&!T.__autoAllocateDepthBuffer)if(le)for(let Ee=0;Ee<6;Ee++)He(T.__webglFramebuffer[Ee],U,Ee);else U.texture.mipmaps.length>0?He(T.__webglFramebuffer[0],U,0):He(T.__webglFramebuffer,U,0);else if(le){T.__webglDepthbuffer=[];for(let Ee=0;Ee<6;Ee++)if(t.bindFramebuffer(i.FRAMEBUFFER,T.__webglFramebuffer[Ee]),T.__webglDepthbuffer[Ee]===void 0)T.__webglDepthbuffer[Ee]=i.createRenderbuffer(),Ke(T.__webglDepthbuffer[Ee],U,!1);else{let Se=U.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Le=T.__webglDepthbuffer[Ee];i.bindRenderbuffer(i.RENDERBUFFER,Le),i.framebufferRenderbuffer(i.FRAMEBUFFER,Se,i.RENDERBUFFER,Le)}}else if(U.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,T.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,T.__webglFramebuffer),T.__webglDepthbuffer===void 0)T.__webglDepthbuffer=i.createRenderbuffer(),Ke(T.__webglDepthbuffer,U,!1);else{let Se=U.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Le=T.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Le),i.framebufferRenderbuffer(i.FRAMEBUFFER,Se,i.RENDERBUFFER,Le)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function ft(U,T,le){let Ee=n.get(U);T!==void 0&&Te(Ee.__webglFramebuffer,U,U.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),le!==void 0&&Ze(U)}function tt(U){let T=U.texture,le=n.get(U),Ee=n.get(T);U.addEventListener("dispose",I),D(U);let Se=U.textures,Le=U.isWebGLCubeRenderTarget===!0,q=Se.length>1;if(q||(Ee.__webglTexture===void 0&&(Ee.__webglTexture=i.createTexture()),Ee.__version=T.version,o.memory.textures++),Le){le.__webglFramebuffer=[];for(let W=0;W<6;W++)if(T.mipmaps.length>0){le.__webglFramebuffer[W]=[];for(let k=0;k<T.mipmaps.length;k++)le.__webglFramebuffer[W][k]=i.createFramebuffer()}else le.__webglFramebuffer[W]=i.createFramebuffer()}else{if(T.mipmaps.length>0){le.__webglFramebuffer=[];for(let W=0;W<T.mipmaps.length;W++)le.__webglFramebuffer[W]=i.createFramebuffer()}else le.__webglFramebuffer=i.createFramebuffer();if(q)for(let W=0,k=Se.length;W<k;W++){let j=n.get(Se[W]);j.__webglTexture===void 0&&(j.__webglTexture=i.createTexture(),o.memory.textures++)}if(U.samples>0&&De(U)===!1){le.__webglMultisampledFramebuffer=i.createFramebuffer(),le.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,le.__webglMultisampledFramebuffer);for(let W=0;W<Se.length;W++){let k=Se[W];le.__webglColorRenderbuffer[W]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,le.__webglColorRenderbuffer[W]);let j=r.convert(k.format,k.colorSpace),N=r.convert(k.type),Q=R(k.internalFormat,j,N,k.normalized,k.colorSpace,U.isXRRenderTarget===!0),J=ct(U);i.renderbufferStorageMultisample(i.RENDERBUFFER,J,Q,U.width,U.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+W,i.RENDERBUFFER,le.__webglColorRenderbuffer[W])}i.bindRenderbuffer(i.RENDERBUFFER,null),U.depthBuffer&&(le.__webglDepthRenderbuffer=i.createRenderbuffer(),Ke(le.__webglDepthRenderbuffer,U,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(Le){t.bindTexture(i.TEXTURE_CUBE_MAP,Ee.__webglTexture),it(i.TEXTURE_CUBE_MAP,T);for(let W=0;W<6;W++)if(T.mipmaps.length>0)for(let k=0;k<T.mipmaps.length;k++)Te(le.__webglFramebuffer[W][k],U,T,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+W,k);else Te(le.__webglFramebuffer[W],U,T,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+W,0);y(T)?M(i.TEXTURE_CUBE_MAP):T.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,T.mipmaps.length-1),t.unbindTexture()}else if(q){for(let W=0,k=Se.length;W<k;W++){let j=Se[W],N=n.get(j),Q=i.TEXTURE_2D;(U.isWebGL3DRenderTarget||U.isWebGLArrayRenderTarget)&&(Q=U.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(Q,N.__webglTexture),it(Q,j),Te(le.__webglFramebuffer,U,j,i.COLOR_ATTACHMENT0+W,Q,0),y(j)&&M(Q)}t.unbindTexture()}else{let W=i.TEXTURE_2D;if((U.isWebGL3DRenderTarget||U.isWebGLArrayRenderTarget)&&(W=U.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(W,Ee.__webglTexture),it(W,T),T.mipmaps.length>0)for(let k=0;k<T.mipmaps.length;k++)Te(le.__webglFramebuffer[k],U,T,i.COLOR_ATTACHMENT0,W,k);else Te(le.__webglFramebuffer,U,T,i.COLOR_ATTACHMENT0,W,0);y(T)?M(W):T.mipmaps.length>0&&i.texParameteri(W,i.TEXTURE_MAX_LEVEL,T.mipmaps.length-1),t.unbindTexture()}U.depthBuffer&&Ze(U)}function V(U){let T=U.textures;for(let le=0,Ee=T.length;le<Ee;le++){let Se=T[le];if(y(Se)&&Se.mipmapsAutoUpdate===!0){let Le=A(U),q=n.get(Se).__webglTexture;t.bindTexture(Le,q),M(Le),t.unbindTexture()}}}let _t=[];function nt(U){if(U.samples>0){if(De(U)===!1){let T=U.textures,le=U.width,Ee=U.height,Se=i.COLOR_BUFFER_BIT,Le=U.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,q=n.get(U),W=T.length>1;if(W)for(let j=0;j<T.length;j++)t.bindFramebuffer(i.FRAMEBUFFER,q.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+j,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,q.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+j,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,q.__webglMultisampledFramebuffer),U.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglFramebuffer);for(let j=0;j<T.length;j++){if(U.resolveDepthBuffer&&(U.depthBuffer&&(Se|=i.DEPTH_BUFFER_BIT),U.stencilBuffer&&U.resolveStencilBuffer&&(Se|=i.STENCIL_BUFFER_BIT)),W){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,q.__webglColorRenderbuffer[j]);let N=n.get(T[j]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,N,0)}i.blitFramebuffer(0,0,le,Ee,0,0,le,Ee,Se,i.NEAREST),l===!0&&(_t.length=0,_t.push(i.COLOR_ATTACHMENT0+j),U.depthBuffer&&U.storeMultisampledDepthBuffer===!1&&_t.push(Le),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,_t))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),W)for(let j=0;j<T.length;j++){t.bindFramebuffer(i.FRAMEBUFFER,q.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+j,i.RENDERBUFFER,q.__webglColorRenderbuffer[j]);let N=n.get(T[j]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,q.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+j,i.TEXTURE_2D,N,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,q.__webglMultisampledFramebuffer)}else if(U.depthBuffer&&U.storeMultisampledDepthBuffer===!1&&l){let T=U.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[T])}}}function ct(U){return Math.min(s.maxSamples,U.samples)}function De(U){let T=n.get(U);return U.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&T.__useRenderToTexture!==!1}function Tt(U){let T=o.render.frame;h.get(U)!==T&&(h.set(U,T),U.update())}function We(U,T){let le=U.colorSpace,Ee=U.format,Se=U.type;return U.isCompressedTexture===!0||U.isVideoTexture===!0||le!==li&&le!==Ds&&(Nt.getTransfer(le)===en?(Ee!==pi||Se!==ii)&&mt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Et("WebGLTextures: Unsupported texture color space:",le)),T}function rt(U){return typeof HTMLImageElement<"u"&&U instanceof HTMLImageElement?(c.width=U.naturalWidth||U.width,c.height=U.naturalHeight||U.height):typeof VideoFrame<"u"&&U instanceof VideoFrame?(c.width=U.displayWidth,c.height=U.displayHeight):(c.width=U.width,c.height=U.height),c}this.allocateTextureUnit=Fe,this.resetTextureUnits=ve,this.getTextureUnits=me,this.setTextureUnits=ye,this.setTexture2D=we,this.setTexture2DArray=Ie,this.setTexture3D=Xe,this.setTextureCube=Ce,this.rebindTextures=ft,this.setupRenderTarget=tt,this.updateRenderTargetMipmap=V,this.updateMultisampleRenderTarget=nt,this.setupDepthRenderbuffer=Ze,this.setupFrameBufferTexture=Te,this.useMultisampledRTT=De,this.dispose=X}function Qy(i,e){function t(n,s=Ds){let r,o=Nt.getTransfer(s);if(n===ii)return i.UNSIGNED_BYTE;if(n===_c)return i.UNSIGNED_SHORT_4_4_4_4;if(n===yc)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Au)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Ru)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Tu)return i.BYTE;if(n===wu)return i.SHORT;if(n===mo)return i.UNSIGNED_SHORT;if(n===vc)return i.INT;if(n===Vi)return i.UNSIGNED_INT;if(n===yi)return i.FLOAT;if(n===On)return i.HALF_FLOAT;if(n===Cu)return i.ALPHA;if(n===Pu)return i.RGB;if(n===pi)return i.RGBA;if(n===ys)return i.DEPTH_COMPONENT;if(n===Wi)return i.DEPTH_STENCIL;if(n===Mc)return i.RED;if(n===Sc)return i.RED_INTEGER;if(n===Zs)return i.RG;if(n===bc)return i.RG_INTEGER;if(n===Ec)return i.RGBA_INTEGER;if(n===Fa||n===Ba||n===za||n===Ha)if(o===en)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Fa)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Ba)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===za)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Ha)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Fa)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Ba)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===za)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Ha)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Tc||n===wc||n===Ac||n===Rc)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Tc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===wc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Ac)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Rc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Cc||n===Pc||n===Ic||n===Lc||n===Dc||n===ka||n===Nc)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Cc||n===Pc)return o===en?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Ic)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Lc)return r.COMPRESSED_R11_EAC;if(n===Dc)return r.COMPRESSED_SIGNED_R11_EAC;if(n===ka)return r.COMPRESSED_RG11_EAC;if(n===Nc)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Uc||n===Oc||n===Fc||n===Bc||n===zc||n===Hc||n===kc||n===Gc||n===Vc||n===Wc||n===Xc||n===qc||n===Yc||n===Kc)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Uc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Oc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Fc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Bc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===zc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Hc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===kc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Gc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Vc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Wc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Xc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===qc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Yc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Kc)return o===en?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===$c||n===Zc||n===Jc)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===$c)return o===en?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Zc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Jc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===jc||n===Qc||n===Ga||n===eh)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===jc)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Qc)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ga)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===eh)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Ls?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}var eM=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,tM=`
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

}`,ed=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new la(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new cn({vertexShader:eM,fragmentShader:tM,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new xe(new qt(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},td=class extends Zi{constructor(e,t){super();let n=this,s=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,u=null,d=null,f=null,m=null,S=typeof XRWebGLBinding<"u",g=new ed,p={},v=t.getContextAttributes(),y=null,M=null,A=[],R=[],_=new Ae,E=null,D=null,w=new Gn;w.viewport=new on;let B=new Gn;B.viewport=new on;let I=[w,B],G=new uc,O=null,X=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(pe){let we=A[pe];return we===void 0&&(we=new eo,A[pe]=we),we.getTargetRaySpace()},this.getControllerGrip=function(pe){let we=A[pe];return we===void 0&&(we=new eo,A[pe]=we),we.getGripSpace()},this.getHand=function(pe){let we=A[pe];return we===void 0&&(we=new eo,A[pe]=we),we.getHandSpace()};function ee(pe){let we=R.indexOf(pe.inputSource);if(we===-1)return;let Ie=A[we];Ie!==void 0&&(Ie.update(pe.inputSource,pe.frame,c||o),Ie.dispatchEvent({type:pe.type,data:pe.inputSource}))}function Z(){s.removeEventListener("select",ee),s.removeEventListener("selectstart",ee),s.removeEventListener("selectend",ee),s.removeEventListener("squeeze",ee),s.removeEventListener("squeezestart",ee),s.removeEventListener("squeezeend",ee),s.removeEventListener("end",Z),s.removeEventListener("inputsourceschange",_e);for(let pe=0;pe<A.length;pe++){let we=R[pe];we!==null&&(R[pe]=null,A[pe].disconnect(we))}O=null,X=null,g.reset();for(let pe in p)delete p[pe];if(e.setRenderTarget(y),f=null,d=null,u=null,s=null,M=null,Fe.stop(),n.isPresenting=!1,e.setPixelRatio(E),e.setSize(_.width,_.height,!1),D!==null){let pe=D.camera;pe.fov=D.fov,pe.zoom=D.zoom,pe.updateProjectionMatrix(),D=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(pe){r=pe,n.isPresenting===!0&&mt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(pe){a=pe,n.isPresenting===!0&&mt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(pe){c=pe},this.getBaseLayer=function(){return d!==null?d:f},this.getBinding=function(){return u===null&&S&&(u=new XRWebGLBinding(s,t)),u},this.getFrame=function(){return m},this.getSession=function(){return s},this.setSession=async function(pe){if(s=pe,s!==null){if(y=e.getRenderTarget(),s.addEventListener("select",ee),s.addEventListener("selectstart",ee),s.addEventListener("selectend",ee),s.addEventListener("squeeze",ee),s.addEventListener("squeezestart",ee),s.addEventListener("squeezeend",ee),s.addEventListener("end",Z),s.addEventListener("inputsourceschange",_e),v.xrCompatible!==!0&&await t.makeXRCompatible(),E=e.getPixelRatio(),e.getSize(_),S&&"createProjectionLayer"in XRWebGLBinding.prototype){let Ie=null,Xe=null,Ce=null;v.depth&&(Ce=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Ie=v.stencil?Wi:ys,Xe=v.stencil?Ls:Vi);let Oe={colorFormat:t.RGBA8,depthFormat:Ce,scaleFactor:r};u=this.getBinding(),d=u.createProjectionLayer(Oe),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),M=new An(d.textureWidth,d.textureHeight,{format:pi,type:ii,depthTexture:new ki(d.textureWidth,d.textureHeight,Xe,void 0,void 0,void 0,void 0,void 0,void 0,Ie),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let Ie={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,t,Ie),s.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),M=new An(f.framebufferWidth,f.framebufferHeight,{format:pi,type:ii,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),Fe.setContext(s),Fe.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function _e(pe){for(let we=0;we<pe.removed.length;we++){let Ie=pe.removed[we],Xe=R.indexOf(Ie);Xe>=0&&(R[Xe]=null,A[Xe].disconnect(Ie))}for(let we=0;we<pe.added.length;we++){let Ie=pe.added[we],Xe=R.indexOf(Ie);if(Xe===-1){for(let Oe=0;Oe<A.length;Oe++)if(Oe>=R.length){R.push(Ie),Xe=Oe;break}else if(R[Oe]===null){R[Oe]=Ie,Xe=Oe;break}if(Xe===-1)break}let Ce=A[Xe];Ce&&Ce.connect(Ie)}}function re(pe,we){we===null?pe.matrixWorld.copy(pe.matrix):pe.matrixWorld.multiplyMatrices(we.matrixWorld,pe.matrix),pe.matrixWorldInverse.copy(pe.matrixWorld).invert()}this.updateCamera=function(pe){if(s===null)return;let we=pe.near,Ie=pe.far;g.texture!==null&&(g.depthNear>0&&(we=g.depthNear),g.depthFar>0&&(Ie=g.depthFar)),G.near=B.near=w.near=we,G.far=B.far=w.far=Ie,(O!==G.near||X!==G.far)&&(s.updateRenderState({depthNear:G.near,depthFar:G.far}),O=G.near,X=G.far),G.layers.mask=pe.layers.mask|6,w.layers.mask=G.layers.mask&-5,B.layers.mask=G.layers.mask&-3;let Xe=pe.parent,Ce=G.cameras;re(G,Xe);for(let Oe=0;Oe<Ce.length;Oe++)re(Ce[Oe],Xe);G.projectionMatrix.copy(w.projectionMatrix),G.projectionMatrixInverse.copy(w.projectionMatrixInverse),D===null&&pe.isPerspectiveCamera&&(D={camera:pe,fov:pe.fov,zoom:pe.zoom}),ve(pe,G,Xe)};function ve(pe,we,Ie){Ie===null?pe.matrix.copy(we.matrixWorld):(pe.matrix.copy(Ie.matrixWorld),pe.matrix.invert(),pe.matrix.multiply(we.matrixWorld)),pe.matrix.decompose(pe.position,pe.quaternion,pe.scale),pe.updateMatrixWorld(!0),pe.projectionMatrix.copy(we.projectionMatrix),pe.projectionMatrixInverse.copy(we.projectionMatrixInverse),pe.isPerspectiveCamera&&(pe.fov=cr*2*Math.atan(1/pe.projectionMatrix.elements[5]),pe.zoom=1)}this.getCamera=function(){return G},this.getFoveation=function(){if(!(d===null&&f===null))return l},this.setFoveation=function(pe){l=pe,d!==null&&(d.fixedFoveation=pe),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=pe)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(G)},this.getCameraTexture=function(pe){return p[pe]};let me=null;function ye(pe,we){if(h=we.getViewerPose(c||o),m=we,h!==null){let Ie=h.views;f!==null&&(e.setRenderTargetFramebuffer(M,f.framebuffer),e.setRenderTarget(M));let Xe=!1;Ie.length!==G.cameras.length&&(G.cameras.length=0,Xe=!0);for(let qe=0;qe<Ie.length;qe++){let it=Ie[qe],de=null;if(f!==null)de=f.getViewport(it);else{let K=u.getViewSubImage(d,it);de=K.viewport,qe===0&&(e.setRenderTargetTextures(M,K.colorTexture,K.depthStencilTexture),e.setRenderTarget(M))}let Y=I[qe];Y===void 0&&(Y=new Gn,Y.layers.enable(qe),Y.viewport=new on,I[qe]=Y),Y.matrix.fromArray(it.transform.matrix),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.projectionMatrix.fromArray(it.projectionMatrix),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert(),Y.viewport.set(de.x,de.y,de.width,de.height),qe===0&&(G.matrix.copy(Y.matrix),G.matrix.decompose(G.position,G.quaternion,G.scale)),Xe===!0&&G.cameras.push(Y)}let Ce=s.enabledFeatures;if(Ce&&Ce.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&S){u=n.getBinding();let qe=u.getDepthInformation(Ie[0]);qe&&qe.isValid&&qe.texture&&g.init(qe,s.renderState)}if(Ce&&Ce.includes("camera-access")&&S){e.state.unbindTexture(),u=n.getBinding();for(let qe=0;qe<Ie.length;qe++){let it=Ie[qe].camera;if(it){let de=p[it];de||(de=new la,p[it]=de);let Y=u.getCameraImage(it);de.sourceTexture=Y}}}}for(let Ie=0;Ie<A.length;Ie++){let Xe=R[Ie],Ce=A[Ie];Xe!==null&&Ce!==void 0&&Ce.update(Xe,we,c||o)}me&&me(pe,we),we.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:we}),m=null}let Fe=new Qp;Fe.setAnimationLoop(ye),this.setAnimationLoop=function(pe){me=pe},this.dispose=function(){}}},nM=new dt,cm=new Rt;cm.set(-1,0,0,0,1,0,0,0,1);function iM(i,e){function t(g,p){g.matrixAutoUpdate===!0&&g.updateMatrix(),p.value.copy(g.matrix)}function n(g,p){p.color.getRGB(g.fogColor.value,Gu(i)),p.isFog?(g.fogNear.value=p.near,g.fogFar.value=p.far):p.isFogExp2&&(g.fogDensity.value=p.density)}function s(g,p,v,y,M){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?r(g,p):p.isMeshLambertMaterial?(r(g,p),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(r(g,p),u(g,p)):p.isMeshPhongMaterial?(r(g,p),h(g,p),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(r(g,p),d(g,p),p.isMeshPhysicalMaterial&&f(g,p,M)):p.isMeshMatcapMaterial?(r(g,p),m(g,p)):p.isMeshDepthMaterial?r(g,p):p.isMeshDistanceMaterial?(r(g,p),S(g,p)):p.isMeshNormalMaterial?r(g,p):p.isLineBasicMaterial?(o(g,p),p.isLineDashedMaterial&&a(g,p)):p.isPointsMaterial?l(g,p,v,y):p.isSpriteMaterial?c(g,p):p.isShadowMaterial?(g.color.value.copy(p.color),g.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(g,p){g.opacity.value=p.opacity,p.color&&g.diffuse.value.copy(p.color),p.emissive&&g.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(g.map.value=p.map,t(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,t(p.alphaMap,g.alphaMapTransform)),p.bumpMap&&(g.bumpMap.value=p.bumpMap,t(p.bumpMap,g.bumpMapTransform),g.bumpScale.value=p.bumpScale,p.side===Un&&(g.bumpScale.value*=-1)),p.normalMap&&(g.normalMap.value=p.normalMap,t(p.normalMap,g.normalMapTransform),g.normalScale.value.copy(p.normalScale),p.side===Un&&g.normalScale.value.negate()),p.displacementMap&&(g.displacementMap.value=p.displacementMap,t(p.displacementMap,g.displacementMapTransform),g.displacementScale.value=p.displacementScale,g.displacementBias.value=p.displacementBias),p.emissiveMap&&(g.emissiveMap.value=p.emissiveMap,t(p.emissiveMap,g.emissiveMapTransform)),p.specularMap&&(g.specularMap.value=p.specularMap,t(p.specularMap,g.specularMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest);let v=e.get(p),y=v.envMap,M=v.envMapRotation;y&&(g.envMap.value=y,g.envMapRotation.value.setFromMatrix4(nM.makeRotationFromEuler(M)).transpose(),y.isCubeTexture&&y.isRenderTargetTexture===!1&&g.envMapRotation.value.premultiply(cm),g.reflectivity.value=p.reflectivity,g.ior.value=p.ior,g.refractionRatio.value=p.refractionRatio),p.lightMap&&(g.lightMap.value=p.lightMap,g.lightMapIntensity.value=p.lightMapIntensity,t(p.lightMap,g.lightMapTransform)),p.aoMap&&(g.aoMap.value=p.aoMap,g.aoMapIntensity.value=p.aoMapIntensity,t(p.aoMap,g.aoMapTransform))}function o(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,p.map&&(g.map.value=p.map,t(p.map,g.mapTransform))}function a(g,p){g.dashSize.value=p.dashSize,g.totalSize.value=p.dashSize+p.gapSize,g.scale.value=p.scale}function l(g,p,v,y){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.size.value=p.size*v,g.scale.value=y*.5,p.map&&(g.map.value=p.map,t(p.map,g.uvTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,t(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function c(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.rotation.value=p.rotation,p.map&&(g.map.value=p.map,t(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,t(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function h(g,p){g.specular.value.copy(p.specular),g.shininess.value=Math.max(p.shininess,1e-4)}function u(g,p){p.gradientMap&&(g.gradientMap.value=p.gradientMap)}function d(g,p){g.metalness.value=p.metalness,p.metalnessMap&&(g.metalnessMap.value=p.metalnessMap,t(p.metalnessMap,g.metalnessMapTransform)),g.roughness.value=p.roughness,p.roughnessMap&&(g.roughnessMap.value=p.roughnessMap,t(p.roughnessMap,g.roughnessMapTransform)),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)}function f(g,p,v){g.ior.value=p.ior,p.diffuseRoughness>0&&(g.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(g.diffuseRoughnessMap.value=p.diffuseRoughnessMap,t(p.diffuseRoughnessMap,g.diffuseRoughnessMapTransform))),p.sheen>0&&(g.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),g.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(g.sheenColorMap.value=p.sheenColorMap,t(p.sheenColorMap,g.sheenColorMapTransform)),p.sheenRoughnessMap&&(g.sheenRoughnessMap.value=p.sheenRoughnessMap,t(p.sheenRoughnessMap,g.sheenRoughnessMapTransform))),p.clearcoat>0&&(g.clearcoat.value=p.clearcoat,g.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(g.clearcoatMap.value=p.clearcoatMap,t(p.clearcoatMap,g.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,t(p.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(g.clearcoatNormalMap.value=p.clearcoatNormalMap,t(p.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Un&&g.clearcoatNormalScale.value.negate())),p.dispersion>0&&(g.dispersion.value=p.dispersion),p.retroreflectivity>0&&(g.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(g.iridescence.value=p.iridescence,g.iridescenceIOR.value=p.iridescenceIOR,g.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,g.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(g.iridescenceMap.value=p.iridescenceMap,t(p.iridescenceMap,g.iridescenceMapTransform)),p.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=p.iridescenceThicknessMap,t(p.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),p.transmission>0&&(g.transmission.value=p.transmission,g.transmissionSamplerMap.value=v.texture,g.transmissionSamplerSize.value.set(v.width,v.height),p.transmissionMap&&(g.transmissionMap.value=p.transmissionMap,t(p.transmissionMap,g.transmissionMapTransform)),g.thickness.value=p.thickness,p.thicknessMap&&(g.thicknessMap.value=p.thicknessMap,t(p.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=p.attenuationDistance,g.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(g.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(g.anisotropyMap.value=p.anisotropyMap,t(p.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=p.specularIntensity,g.specularColor.value.copy(p.specularColor),p.specularColorMap&&(g.specularColorMap.value=p.specularColorMap,t(p.specularColorMap,g.specularColorMapTransform)),p.specularIntensityMap&&(g.specularIntensityMap.value=p.specularIntensityMap,t(p.specularIntensityMap,g.specularIntensityMapTransform))}function m(g,p){p.matcap&&(g.matcap.value=p.matcap)}function S(g,p){let v=e.get(p).light;g.referencePosition.value.setFromMatrixPosition(v.matrixWorld),g.nearDistance.value=v.shadow.camera.near,g.farDistance.value=v.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function sM(i,e,t,n){let s={},r={};function o(v,y){let M=y.program;n.uniformBlockBinding(v,M,s[v.id])}function a(v,y){let M=s[v.id];M===void 0&&(m(v),M=l(v),s[v.id]=M,v.addEventListener("dispose",g));let A=y.program;n.updateUBOMapping(v,A);let R=e.render.frame;r[v.id]!==R&&(c(v),r[v.id]=R)}function l(v){let y=i.createBuffer(),M=v.__size,A=v.usage;return i.bindBuffer(i.UNIFORM_BUFFER,y),i.bufferData(i.UNIFORM_BUFFER,M,A),i.bindBuffer(i.UNIFORM_BUFFER,null),y}function c(v){let y=s[v.id],M=v.uniforms,A=v.__cache;i.bindBuffer(i.UNIFORM_BUFFER,y);for(let R=0,_=M.length;R<_;R++){let E=M[R];if(Array.isArray(E))for(let D=0,w=E.length;D<w;D++)h(E[D],R,D,A);else h(E,R,0,A)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(v,y,M,A){if(d(v,y,M,A)===!0){let R=v.__offset,_=v.value;if(Array.isArray(_)){let E=0;for(let D=0;D<_.length;D++){let w=_[D],B=S(w,!0);u(w,v.__data,E),E+=B.storage/Float32Array.BYTES_PER_ELEMENT}}else u(_,v.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,R,v.__data)}}function u(v,y,M){typeof v=="number"||typeof v=="boolean"?y[M]=v:v.isMatrix3?(y[M]=v.elements[0],y[M+1]=v.elements[1],y[M+2]=v.elements[2],y[M+3]=0,y[M+4]=v.elements[3],y[M+5]=v.elements[4],y[M+6]=v.elements[5],y[M+7]=0,y[M+8]=v.elements[6],y[M+9]=v.elements[7],y[M+10]=v.elements[8],y[M+11]=0):ArrayBuffer.isView(v)?y.set(v.subarray(0,y.length-M),M):v.toArray(y,M)}function d(v,y,M,A){let R=v.value,_=y+"_"+M;if(Array.isArray(R)){A[_]===void 0&&(A[_]=[]);let E=A[_],D=!1;for(let w=0;w<R.length;w++)f(R[w],E,w)===!0&&(D=!0);return D}return f(R,A,_)}function f(v,y,M){if(y[M]===void 0)return typeof v=="number"||typeof v=="boolean"?y[M]=v:ArrayBuffer.isView(v)?y[M]=v.slice():y[M]=v.clone(),!0;{let A=y[M];if(typeof v=="number"||typeof v=="boolean"){if(A!==v)return y[M]=v,!0}else{if(ArrayBuffer.isView(v))return!0;if(A.equals(v)===!1)return A.copy(v),!0}}return!1}function m(v){let y=v.uniforms,M=0,A=16;for(let _=0,E=y.length;_<E;_++){let D=Array.isArray(y[_])?y[_]:[y[_]];for(let w=0,B=D.length;w<B;w++){let I=D[w],G=Array.isArray(I.value)?I.value:[I.value],O=Array.isArray(y[_])||Array.isArray(I.value),X=M;for(let Z=0,_e=G.length;Z<_e;Z++){let re=G[Z],ve=S(re,O),me=M%A,ye=me%ve.boundary,Fe=me+ye;M+=ye,Fe!==0&&A-Fe<ve.storage&&(M+=A-Fe),Z===0&&(X=M),M+=ve.storage}let ee=I.type==="int"?Int32Array:I.type==="uint"?Uint32Array:Float32Array;I.__data=new ee((M-X)/Float32Array.BYTES_PER_ELEMENT),I.__offset=X}}let R=M%A;return R>0&&(M+=A-R),v.__size=M,v.__cache={},this}function S(v,y){let M={boundary:0,storage:0};return typeof v=="number"||typeof v=="boolean"?(M.boundary=4,M.storage=4):v.isVector2?(M.boundary=8,M.storage=8):v.isVector3||v.isColor?(M.boundary=16,M.storage=12):v.isVector4?(M.boundary=16,M.storage=16):v.isMatrix3?(M.boundary=16,M.storage=48):v.isMatrix4?(M.boundary=16,M.storage=64):v.isTexture?mt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(v)?(M.boundary=16,M.storage=v.byteLength):mt("WebGLRenderer: Unsupported uniform value type.",v),y===!0&&(M.boundary=16,M.storage=Math.ceil(M.storage/16)*16),M}function g(v){let y=v.target;y.removeEventListener("dispose",g),i.deleteBuffer(s[y.id]),delete s[y.id],delete r[y.id]}function p(){for(let v in s)i.deleteBuffer(s[v]);s={},r={}}return{bind:o,update:a,dispose:p}}var rM=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),ss=null;function oM(){return ss===null&&(ss=new ji(rM,16,16,Zs,On),ss.name="DFG_LUT",ss.minFilter=Bn,ss.magFilter=Bn,ss.wrapS=Ti,ss.wrapT=Ti,ss.generateMipmaps=!1,ss.needsUpdate=!0),ss}var rh=class{constructor(e={}){let{canvas:t=yp(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=ii}=e;this.isWebGLRenderer=!0;let m;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");m=n.getContextAttributes().alpha}else m=o;let S=f,g=new Set([Ec,bc,Sc]),p=new Set([ii,Vi,mo,Ls,_c,yc]),v=new Uint32Array(4),y=new Int32Array(4),M={textures:[],min:[],max:[],resolution:[]},A=null,R=null,_=[],E=[],D=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=is,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let w=this,B=!1,I=null,G=null,O=null,X=null;this._outputColorSpace=tn;let ee=0,Z=0,_e=null,re=-1,ve=null,me=new on,ye=new on,Fe=null,pe=new $e(0),we=0,Ie=t.width,Xe=t.height,Ce=1,Oe=null,st=null,qe=new on(0,0,Ie,Xe),it=new on(0,0,Ie,Xe),de=!1,Y=new Xs,K=new Yl,x=!1,Me=!1,Te=new dt,Ke=new F,He=new on,Ze={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ft=!1;function tt(){return _e===null?Ce:1}let V=n;function _t(C,$){return t.getContext(C,$)}let nt,ct,De,Tt,We,rt,U,T,le,Ee,Se,Le,q,W,k,j,N,Q,J,b,L,z,ce;try{let C={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${dc}`),t.addEventListener("webglcontextlost",Re,!1),t.addEventListener("webglcontextrestored",be,!1),t.addEventListener("webglcontextcreationerror",ge,!1),V===null){let $="webgl2";if(V=_t($,C),V===null)throw _t($)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}he()}catch(C){throw t.removeEventListener("webglcontextlost",Re,!1),t.removeEventListener("webglcontextrestored",be,!1),t.removeEventListener("webglcontextcreationerror",ge,!1),Et("WebGLRenderer: "+C.message),C}function he(){nt=new x_(V),nt.init(),L=new Qy(V,nt),ct=new o_(V,nt,e,L),De=new Jy(V,nt),ct.reversedDepthBuffer&&d&&De.buffers.depth.setReversed(!0),G=V.createFramebuffer(),O=V.createFramebuffer(),X=V.createFramebuffer(),Tt=new y_(V),We=new Fy,rt=new jy(V,nt,De,We,ct,L,Tt),U=new g_(w),T=new Sg(V),z=new s_(V,T),le=new v_(V,T,Tt,z),Ee=new S_(V,le,T,z,Tt),Q=new M_(V,ct,rt),k=new a_(We),Se=new Oy(w,U,nt,ct,z,k),Le=new iM(w,We),q=new zy,W=new Xy(nt),N=new i_(w,U,De,Ee,m,l),j=new Zy(w,Ee,ct),ce=new sM(V,Tt,ct,De),J=new r_(V,nt,Tt),b=new __(V,nt,Tt),Tt.programs=Se.programs,w.capabilities=ct,w.extensions=nt,w.properties=We,w.renderLists=q,w.shadowMap=j,w.state=De,w.info=Tt}S!==ii&&(D=new E_(S,t.width,t.height,a,s,r));let te=new td(w,V);this.xr=te,this.getContext=function(){return V},this.getContextAttributes=function(){return V.getContextAttributes()},this.forceContextLoss=function(){let C=nt.get("WEBGL_lose_context");C&&C.loseContext()},this.forceContextRestore=function(){let C=nt.get("WEBGL_lose_context");C&&C.restoreContext()},this.getPixelRatio=function(){return Ce},this.setPixelRatio=function(C){C!==void 0&&(Ce=C,this.setSize(Ie,Xe,!1))},this.getSize=function(C){return C.set(Ie,Xe)},this.setSize=function(C,$,ae=!0){if(te.isPresenting){mt("WebGLRenderer: Can't change size while VR device is presenting.");return}Ie=C,Xe=$,t.width=Math.floor(C*Ce),t.height=Math.floor($*Ce),ae===!0&&(t.style.width=C+"px",t.style.height=$+"px"),D!==null&&D.setSize(t.width,t.height),this.setViewport(0,0,C,$)},this.getDrawingBufferSize=function(C){return C.set(Ie*Ce,Xe*Ce).floor()},this.setDrawingBufferSize=function(C,$,ae){Ie=C,Xe=$,Ce=ae,t.width=Math.floor(C*ae),t.height=Math.floor($*ae),this.setViewport(0,0,C,$)},this.setEffects=function(C){if(S===ii){Et("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(C){for(let $=0;$<C.length;$++)if(C[$].isOutputPass===!0){mt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}D.setEffects(C||[])},this.getCurrentViewport=function(C){return C.copy(me)},this.getViewport=function(C){return C.copy(qe)},this.setViewport=function(C,$,ae,oe){C.isVector4?qe.set(C.x,C.y,C.z,C.w):qe.set(C,$,ae,oe),De.viewport(me.copy(qe).multiplyScalar(tt()).round())},this.getScissor=function(C){return C.copy(it)},this.setScissor=function(C,$,ae,oe){C.isVector4?it.set(C.x,C.y,C.z,C.w):it.set(C,$,ae,oe),De.scissor(ye.copy(it).multiplyScalar(tt()).round())},this.getScissorTest=function(){return de},this.setScissorTest=function(C){De.setScissorTest(de=C)},this.setOpaqueSort=function(C){Oe=C},this.setTransparentSort=function(C){st=C},this.getClearColor=function(C){return C.copy(N.getClearColor())},this.setClearColor=function(){N.setClearColor(...arguments)},this.getClearAlpha=function(){return N.getClearAlpha()},this.setClearAlpha=function(){N.setClearAlpha(...arguments)},this.clear=function(C=!0,$=!0,ae=!0){let oe=0;if(C){let fe=!1;if(_e!==null){let Ve=_e.texture.format;fe=g.has(Ve)}if(fe){let Ve=_e.texture.type,at=p.has(Ve),ze=N.getClearColor(),Ye=N.getClearAlpha(),ht=ze.r,St=ze.g,Ut=ze.b;at?(v[0]=ht,v[1]=St,v[2]=Ut,v[3]=Ye,V.clearBufferuiv(V.COLOR,0,v)):(y[0]=ht,y[1]=St,y[2]=Ut,y[3]=Ye,V.clearBufferiv(V.COLOR,0,y))}else oe|=V.COLOR_BUFFER_BIT}$&&(oe|=V.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),ae&&(oe|=V.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),oe!==0&&V.clear(oe)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(C){C.setRenderer(this),I=C},this.dispose=function(){t.removeEventListener("webglcontextlost",Re,!1),t.removeEventListener("webglcontextrestored",be,!1),t.removeEventListener("webglcontextcreationerror",ge,!1),N.dispose(),q.dispose(),W.dispose(),rt.dispose(),We.dispose(),U.dispose(),Ee.dispose(),le.dispose(),z.dispose(),ce.dispose(),Se.dispose(),te.dispose(),te.removeEventListener("sessionstart",Be),te.removeEventListener("sessionend",Ue),pt.stop()};function Re(C){C.preventDefault(),Jo("WebGLRenderer: Context Lost."),B=!0}function be(){Jo("WebGLRenderer: Context Restored."),B=!1;let C=Tt.autoReset,$=j.enabled,ae=j.autoUpdate,oe=j.needsUpdate,fe=j.type;he(),Tt.autoReset=C,j.enabled=$,j.autoUpdate=ae,j.needsUpdate=oe,j.type=fe}function ge(C){Et("WebGLRenderer: A WebGL context could not be created. Reason: ",C.statusMessage)}function je(C){let $=C.target;$.removeEventListener("dispose",je),Qe($)}function Qe(C){Ct(C),We.remove(C)}function Ct(C){let $=We.get(C).programs;$!==void 0&&($.forEach(function(ae){Se.releaseProgram(ae)}),C.isShaderMaterial&&Se.releaseShaderCache(C))}this.renderBufferDirect=function(C,$,ae,oe,fe,Ve){$===null&&($=Ze);let at=fe.isMesh&&fe.matrixWorld.determinantAffine()<0,ze=Dt(C,$,ae,oe,fe);De.setMaterial(oe,at);let Ye=ae.index,ht=1;if(oe.wireframe===!0){if(Ye=le.getWireframeAttribute(ae),Ye===void 0)return;ht=2}let St=ae.drawRange,Ut=ae.attributes.position,lt=St.start*ht,kt=(St.start+St.count)*ht;Ve!==null&&(lt=Math.max(lt,Ve.start*ht),kt=Math.min(kt,(Ve.start+Ve.count)*ht)),Ye!==null?(lt=Math.max(lt,0),kt=Math.min(kt,Ye.count)):Ut!=null&&(lt=Math.max(lt,0),kt=Math.min(kt,Ut.count));let Pn=kt-lt;if(Pn<0||Pn===1/0)return;z.setup(fe,oe,ze,ae,Ye);let jt,Qt=J;if(Ye!==null&&(jt=T.get(Ye),Qt=b,Qt.setIndex(jt)),fe.isMesh)oe.wireframe===!0?(De.setLineWidth(oe.wireframeLinewidth*tt()),Qt.setMode(V.LINES)):Qt.setMode(V.TRIANGLES);else if(fe.isLine){let zn=oe.linewidth;zn===void 0&&(zn=1),De.setLineWidth(zn*tt()),fe.isLineSegments?Qt.setMode(V.LINES):fe.isLineLoop?Qt.setMode(V.LINE_LOOP):Qt.setMode(V.LINE_STRIP)}else fe.isPoints?Qt.setMode(V.POINTS):fe.isSprite&&Qt.setMode(V.TRIANGLES);if(fe.isBatchedMesh)if(nt.get("WEBGL_multi_draw"))Qt.renderMultiDraw(fe._multiDrawStarts,fe._multiDrawCounts,fe._multiDrawCount);else{let zn=fe._multiDrawStarts,ot=fe._multiDrawCounts,Jn=fe._multiDrawCount,Yt=Ye?T.get(Ye).bytesPerElement:1,us=We.get(oe).currentProgram.getUniforms();for(let Kn=0;Kn<Jn;Kn++)us.setValue(V,"_gl_DrawID",Kn),Qt.render(zn[Kn]/Yt,ot[Kn])}else if(fe.isInstancedMesh)Qt.renderInstances(lt,Pn,fe.count);else if(ae.isInstancedBufferGeometry){let zn=ae._maxInstanceCount!==void 0?ae._maxInstanceCount:1/0,ot=Math.min(ae.instanceCount,zn);Qt.renderInstances(lt,Pn,ot)}else Qt.render(lt,Pn)};function Kt(C,$,ae,oe){I!==null&&C.isNodeMaterial&&I.setObject(oe,C),x===!0&&k.setState(C,ae,!1),C.transparent===!0&&C.side===_n&&C.forceSinglePass===!1?(C.side=Un,C.needsUpdate=!0,ue(C,$,oe),C.side=ns,C.needsUpdate=!0,ue(C,$,oe),C.side=_n):ue(C,$,oe)}this.compile=function(C,$,ae=null){ae===null&&(ae=C),I!==null&&I.renderStart(C,$,ae),R=W.get(ae),R.init($),E.push(R),ae.traverseVisible(function(fe){fe.isLight&&fe.layers.test($.layers)&&(R.pushLight(fe),fe.castShadow&&R.pushShadow(fe))}),C!==ae&&C.traverseVisible(function(fe){fe.isLight&&fe.layers.test($.layers)&&(R.pushLight(fe),fe.castShadow&&R.pushShadow(fe))}),R.setupLights(),I!==null&&I.updateLights(R.state.lightsArray),Me=this.localClippingEnabled,x=k.init(this.clippingPlanes,Me),x===!0&&k.setGlobalState(this.clippingPlanes,$),I!==null&&j.render(R.state.shadowsArray,ae,$);let oe=new Set;return C.traverse(function(fe){if(!(fe.isMesh||fe.isPoints||fe.isLine||fe.isSprite))return;let Ve=fe.material;if(Ve)if(Array.isArray(Ve))for(let at=0;at<Ve.length;at++){let ze=Ve[at];Kt(ze,ae,$,fe),oe.add(ze)}else Kt(Ve,ae,$,fe),oe.add(Ve)}),R=E.pop(),I!==null&&I.renderEnd(),oe},this.compileAsync=function(C,$,ae=null){let oe=this.compile(C,$,ae);return new Promise(fe=>{function Ve(){if(oe.forEach(function(at){let Ye=We.get(at).currentProgram;(Ye===void 0||Ye.isReady())&&oe.delete(at)}),oe.size===0){fe(C);return}setTimeout(Ve,10)}nt.get("KHR_parallel_shader_compile")!==null?Ve():setTimeout(Ve,10)})};let ne=null;function Pe(C){ne&&ne(C)}function Be(){pt.stop()}function Ue(){pt.start()}let pt=new Qp;pt.setAnimationLoop(Pe),typeof self<"u"&&pt.setContext(self),this.setAnimationLoop=function(C){ne=C,te.setAnimationLoop(C),C===null?pt.stop():pt.start()},te.addEventListener("sessionstart",Be),te.addEventListener("sessionend",Ue),this.render=function(C,$){if($!==void 0&&$.isCamera!==!0){Et("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(B===!0)return;I!==null&&I.renderStart(C,$);let ae=te.enabled===!0&&te.isPresenting===!0,oe=D!==null&&(_e===null||ae)&&D.begin(w,_e);if(C.matrixWorldAutoUpdate===!0&&C.updateMatrixWorld(),$.parent===null&&$.matrixWorldAutoUpdate===!0&&$.updateMatrixWorld(),te.enabled===!0&&te.isPresenting===!0&&(D===null||D.isCompositing()===!1)&&(te.cameraAutoUpdate===!0&&te.updateCamera($),$=te.getCamera()),C.isScene===!0&&C.onBeforeRender(w,C,$,_e),R=W.get(C,E.length),R.init($),R.state.textureUnits=rt.getTextureUnits(),E.push(R),Te.multiplyMatrices($.projectionMatrix,$.matrixWorldInverse),$.isArrayCamera?K.setFromArrayCamera($):Y.setFromProjectionMatrix(Te,wi,$.reversedDepth),Me=this.localClippingEnabled,x=k.init(this.clippingPlanes,Me),A=q.get(C,_.length),A.init(),_.push(A),this.info.render.frame++,te.enabled===!0&&te.isPresenting===!0){let at=w.xr.getDepthSensingMesh();at!==null&&yt(at,$,-1/0,w.sortObjects)}yt(C,$,0,w.sortObjects),A.finish(),I!==null&&I.updateLights(R.state.lightsArray),w.sortObjects===!0&&A.sort(Oe,st),ft=te.enabled===!1||te.isPresenting===!1||te.hasDepthSensing()===!1,ft&&N.addToRenderList(A,C),this.info.autoReset===!0&&this.info.reset(),x===!0&&k.beginShadows();let fe=R.state.shadowsArray;if(j.render(fe,C,$),x===!0&&k.endShadows(),(oe&&D.hasRenderPass())===!1){let at=A.opaque,ze=A.transmissive;if(R.setupLights(),$.isArrayCamera){let Ye=$.cameras;if(ze.length>0)for(let ht=0,St=Ye.length;ht<St;ht++){let Ut=Ye[ht];yn(at,ze,C,Ut)}ft&&N.render(C);for(let ht=0,St=Ye.length;ht<St;ht++){let Ut=Ye[ht];bt(A,C,Ut,Ut.viewport)}}else ze.length>0&&yn(at,ze,C,$),ft&&N.render(C),bt(A,C,$)}_e!==null&&Z===0&&(rt.updateMultisampleRenderTarget(_e),rt.updateRenderTargetMipmap(_e)),oe&&D.end(w),C.isScene===!0&&C.onAfterRender(w,C,$),z.resetDefaultState(),re=-1,ve=null,E.pop(),E.length>0?(R=E[E.length-1],rt.setTextureUnits(R.state.textureUnits),x===!0&&k.setGlobalState(w.clippingPlanes,R.state.camera)):R=null,_.pop(),_.length>0?A=_[_.length-1]:A=null,I!==null&&I.renderEnd()};function yt(C,$,ae,oe){if(C.visible===!1)return;if(C.layers.test($.layers)){if(C.isGroup)ae=C.renderOrder;else if(C.isLOD)C.autoUpdate===!0&&C.update($);else if(C.isLight)R.pushLight(C),C.castShadow&&R.pushShadow(C);else if(C.isSprite){let at=$.isArrayCamera?K:Y;if(!C.frustumCulled||C.intersectsFrustum(at)){oe&&He.setFromMatrixPosition(C.matrixWorld).applyMatrix4(Te);let ze=Ee.update(C),Ye=C.material;Ye.visible&&A.push(C,ze,Ye,ae,He.z,null,$)}}else if(C.isMesh||C.isLine||C.isPoints){let at=$.isArrayCamera?K:Y;if(!C.frustumCulled||C.intersectsFrustum(at)){let ze=Ee.update(C),Ye=C.material;if(oe&&(C.boundingSphere!==void 0?(C.boundingSphere===null&&C.computeBoundingSphere(),He.copy(C.boundingSphere.center)):(ze.boundingSphere===null&&ze.computeBoundingSphere(),He.copy(ze.boundingSphere.center)),He.applyMatrix4(C.matrixWorld).applyMatrix4(Te)),Array.isArray(Ye)){let ht=ze.groups;for(let St=0,Ut=ht.length;St<Ut;St++){let lt=ht[St],kt=Ye[lt.materialIndex];kt&&kt.visible&&A.push(C,ze,kt,ae,He.z,lt,$)}}else Ye.visible&&A.push(C,ze,Ye,ae,He.z,null,$)}}}let Ve=C.children;for(let at=0,ze=Ve.length;at<ze;at++)yt(Ve[at],$,ae,oe)}function bt(C,$,ae,oe){let{opaque:fe,transmissive:Ve,transparent:at}=C;R.setupLightsView(ae),x===!0&&k.setGlobalState(w.clippingPlanes,ae),oe&&De.viewport(me.copy(oe)),fe.length>0&&sn(fe,$,ae),Ve.length>0&&sn(Ve,$,ae),at.length>0&&sn(at,$,ae),De.buffers.depth.setTest(!0),De.buffers.depth.setMask(!0),De.buffers.color.setMask(!0),De.setPolygonOffset(!1)}function yn(C,$,ae,oe){if((ae.isScene===!0?ae.overrideMaterial:null)!==null)return;if(R.state.transmissionRenderTarget[oe.id]===void 0){let lt=nt.has("EXT_color_buffer_half_float")||nt.has("EXT_color_buffer_float");R.state.transmissionRenderTarget[oe.id]=new An(1,1,{generateMipmaps:!0,type:lt?On:ii,minFilter:Pi,samples:Math.max(4,ct.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Nt.workingColorSpace})}let Ve=R.state.transmissionRenderTarget[oe.id],at=oe.viewport||me;Ve.setSize(at.z*w.transmissionResolutionScale,at.w*w.transmissionResolutionScale);let ze=w.getRenderTarget(),Ye=w.getActiveCubeFace(),ht=w.getActiveMipmapLevel();w.setRenderTarget(Ve),w.getClearColor(pe),we=w.getClearAlpha(),we<1&&w.setClearColor(16777215,.5),w.clear(),ft&&N.render(ae);let St=w.toneMapping;w.toneMapping=is;let Ut=oe.viewport;if(oe.viewport!==void 0&&(oe.viewport=void 0),R.setupLightsView(oe),x===!0&&k.setGlobalState(w.clippingPlanes,oe),sn(C,ae,oe),rt.updateMultisampleRenderTarget(Ve),rt.updateRenderTargetMipmap(Ve),nt.has("WEBGL_multisampled_render_to_texture")===!1){let lt=!1;for(let kt=0,Pn=$.length;kt<Pn;kt++){let jt=$[kt],{object:Qt,geometry:zn,material:ot,group:Jn}=jt;if(ot.side===_n&&Qt.layers.test(oe.layers)){let Yt=ot.side;ot.side=Un,ot.needsUpdate=!0,H(Qt,ae,oe,zn,ot,Jn),ot.side=Yt,ot.needsUpdate=!0,lt=!0}}lt===!0&&(rt.updateMultisampleRenderTarget(Ve),rt.updateRenderTargetMipmap(Ve))}w.setRenderTarget(ze,Ye,ht),w.setClearColor(pe,we),Ut!==void 0&&(oe.viewport=Ut),w.toneMapping=St}function sn(C,$,ae){let oe=$.isScene===!0?$.overrideMaterial:null;for(let fe=0,Ve=C.length;fe<Ve;fe++){let at=C[fe],{object:ze,geometry:Ye,group:ht}=at,St=at.material;St.allowOverride===!0&&oe!==null&&(St=oe),ze.layers.test(ae.layers)&&H(ze,$,ae,Ye,St,ht)}}function H(C,$,ae,oe,fe,Ve){I!==null&&fe.isNodeMaterial&&I.setObject(C,fe),C.onBeforeRender(w,$,ae,oe,fe,Ve),C.modelViewMatrix.multiplyMatrices(ae.matrixWorldInverse,C.matrixWorld),C.normalMatrix.getNormalMatrix(C.modelViewMatrix),fe.onBeforeRender(w,$,ae,oe,C,Ve),fe.transparent===!0&&fe.side===_n&&fe.forceSinglePass===!1?(fe.side=Un,fe.needsUpdate=!0,w.renderBufferDirect(ae,$,oe,fe,C,Ve),fe.side=ns,fe.needsUpdate=!0,w.renderBufferDirect(ae,$,oe,fe,C,Ve),fe.side=_n):w.renderBufferDirect(ae,$,oe,fe,C,Ve),C.onAfterRender(w,$,ae,oe,fe,Ve)}function ie(C){let $=0;for(let ae of C)ae.texture!==null&&$++;return $}function ue(C,$,ae){$.isScene!==!0&&($=Ze);let oe=We.get(C),fe=R.state.lights,Ve=R.state.shadowsArray,at=fe.state.version,ze=Se.getParameters(C,fe.state,Ve,$,ae,R.state.lightProbeGridArray),Ye=Se.getProgramCacheKey(ze),ht=oe.programs;oe.environment=C.isMeshStandardMaterial||C.isMeshLambertMaterial||C.isMeshPhongMaterial?$.environment:null,oe.fog=$.fog;let St=C.isMeshStandardMaterial||C.isMeshLambertMaterial&&!C.envMap||C.isMeshPhongMaterial&&!C.envMap;oe.envMap=U.get(C.envMap||oe.environment,St),oe.envMapRotation=oe.environment!==null&&C.envMap===null?$.environmentRotation:C.envMapRotation,ht===void 0&&(C.addEventListener("dispose",je),ht=new Map,oe.programs=ht,oe.programVariants=new Map);let Ut=ht.get(Ye);if(Ut!==void 0){if(oe.currentProgram===Ut&&oe.lightsStateVersion===at)return et(C,ze),Ut}else ze.uniforms=Se.getUniforms(C),I!==null&&C.isNodeMaterial&&I.build(C,ae,ze),C.onBeforeCompile(ze,w),Ut=Se.acquireProgram(ze,Ye),ht.set(Ye,Ut),oe.uniforms=ze.uniforms;let lt=oe.uniforms;return(!C.isShaderMaterial&&!C.isRawShaderMaterial||C.clipping===!0)&&(lt.clippingPlanes=k.uniform),et(C,ze),oe.needsLights=mi(C),oe.lightsStateVersion=at,oe.needsLights&&(lt.ambientLightColor.value=fe.state.ambient,lt.lightProbe.value=fe.state.probe,lt.sunLights.value=fe.state.sun,lt.sunLightShadows.value=fe.state.sunShadow,lt.directionalLights.value=fe.state.directional,lt.directionalLightShadows.value=fe.state.directionalShadow,lt.spotLights.value=fe.state.spot,lt.spotLightShadows.value=fe.state.spotShadow,lt.rectAreaLights.value=fe.state.rectArea,lt.ltc_1.value=fe.state.rectAreaLTC1,lt.ltc_2.value=fe.state.rectAreaLTC2,lt.pointLights.value=fe.state.point,lt.pointLightShadows.value=fe.state.pointShadow,lt.hemisphereLights.value=fe.state.hemi,lt.sunShadowMatrix.value=fe.state.sunShadowMatrix,lt.sunShadowCascade.value=fe.state.sunShadowCascade,lt.directionalShadowMatrix.value=fe.state.directionalShadowMatrix,lt.spotLightMatrix.value=fe.state.spotLightMatrix,lt.spotLightMap.value=fe.state.spotLightMap,lt.pointShadowMatrix.value=fe.state.pointShadowMatrix),oe.numLightProbeGrids=ie(R.state.lightProbeGridArray),oe.currentProgram=Ut,oe.uniformsList=null,Ut}function Ne(C,$,ae,oe,fe){let Ve=We.get(C),at=Ve.currentProgram.id+","+oe+","+fe,ze=Ve.programVariants.get(at);return ze===void 0?(ze=ue(C,$,ae),Ve.programVariants.set(at,ze)):(Ve.currentProgram=ze,Ve.uniformsList=null,Ve.outputColorSpace=oe,Ve.toneMapping=fe),ze}function ke(C){if(C.uniformsList===null){let $=C.currentProgram.getUniforms();C.uniformsList=vo.seqWithValue($.seq,C.uniforms)}return C.uniformsList}function et(C,$){let ae=We.get(C);ae.outputColorSpace=$.outputColorSpace,ae.batching=$.batching,ae.batchingColor=$.batchingColor,ae.instancing=$.instancing,ae.instancingColor=$.instancingColor,ae.instancingMorph=$.instancingMorph,ae.skinning=$.skinning,ae.morphTargets=$.morphTargets,ae.morphNormals=$.morphNormals,ae.morphColors=$.morphColors,ae.morphTargetsCount=$.morphTargetsCount,ae.numClippingPlanes=$.numClippingPlanes,ae.numIntersection=$.numClipIntersection,ae.vertexAlphas=$.vertexAlphas,ae.vertexTangents=$.vertexTangents,ae.toneMapping=$.toneMapping}function Dt(C,$,ae,oe,fe){$.isScene!==!0&&($=Ze),rt.resetTextureUnits();let Ve=$.fog,at=oe.isMeshStandardMaterial||oe.isMeshLambertMaterial||oe.isMeshPhongMaterial?$.environment:null,ze=_e===null?w.outputColorSpace:_e.isXRRenderTarget===!0?_e.texture.colorSpace:Nt.workingColorSpace,Ye=oe.isMeshStandardMaterial||oe.isMeshLambertMaterial&&!oe.envMap||oe.isMeshPhongMaterial&&!oe.envMap,ht=U.get(oe.envMap||at,Ye),St=oe.vertexColors===!0&&!!ae.attributes.color&&ae.attributes.color.itemSize===4,Ut=!!ae.attributes.tangent&&(!!oe.normalMap||oe.anisotropy>0),lt=!!ae.morphAttributes.position,kt=!!ae.morphAttributes.normal,Pn=!!ae.morphAttributes.color,jt=is;oe.toneMapped&&(_e===null||_e.isXRRenderTarget===!0)&&(jt=w.toneMapping);let Qt=ae.morphAttributes.position||ae.morphAttributes.normal||ae.morphAttributes.color,zn=Qt!==void 0?Qt.length:0,ot=We.get(oe),Jn=R.state.lights;if(x===!0&&(Me===!0||C!==ve)){let En=C===ve&&oe.id===re;k.setState(oe,C,En)}let Yt=!1,us=!1;oe.version===ot.__version?ot.needsLights&&ot.lightsStateVersion!==Jn.state.version||fe.isBatchedMesh&&ot.batching===!1||!fe.isBatchedMesh&&ot.batching===!0||fe.isBatchedMesh&&ot.batchingColor===!0&&fe._colorsTexture===null||fe.isBatchedMesh&&ot.batchingColor===!1&&fe._colorsTexture!==null||fe.isInstancedMesh&&ot.instancing===!1||!fe.isInstancedMesh&&ot.instancing===!0||fe.isSkinnedMesh&&ot.skinning===!1||!fe.isSkinnedMesh&&ot.skinning===!0||fe.isInstancedMesh&&ot.instancingColor===!0&&fe.instanceColor===null||fe.isInstancedMesh&&ot.instancingColor===!1&&fe.instanceColor!==null||fe.isInstancedMesh&&ot.instancingMorph===!0&&fe.morphTexture===null||fe.isInstancedMesh&&ot.instancingMorph===!1&&fe.morphTexture!==null||ot.envMap!==ht||oe.fog===!0&&ot.fog!==Ve||ot.numClippingPlanes!==void 0&&(ot.numClippingPlanes!==k.numPlanes||ot.numIntersection!==k.numIntersection)||ot.vertexAlphas!==St||ot.vertexTangents!==Ut||ot.morphTargets!==lt||ot.morphNormals!==kt||ot.morphColors!==Pn||ot.morphTargetsCount!==zn||ot.numLightProbeGrids!==ie(R.state.lightProbeGridArray)?Yt=!0:(ot.outputColorSpace!==ze||ot.toneMapping!==jt)&&(us=!0):(Yt=!0,ot.__version=oe.version);let Kn=ot.currentProgram;(Yt===!0||us===!0)&&(Kn=us===!0?Ne(oe,$,fe,ze,jt):ue(oe,$,fe),I&&oe.isNodeMaterial&&I.onUpdateProgram(oe,Kn,ot));let tr=!1,Si=!1,Ni=!1,Wt=Kn.getUniforms(),kn=ot.uniforms;if(De.useProgram(Kn.program)&&(tr=!0,Si=!0,Ni=!0),oe.id!==re&&(re=oe.id,Si=!0),tr||ve!==C){De.buffers.depth.getReversed()&&C.reversedDepth!==!0&&(C._reversedDepth=!0,C.updateProjectionMatrix()),Wt.setValue(V,"projectionMatrix",C.projectionMatrix),Wt.setValue(V,"viewMatrix",C.matrixWorldInverse);let Fn=Wt.map.cameraPosition;Fn!==void 0&&Fn.setValue(V,Ke.setFromMatrixPosition(C.matrixWorld)),ct.logarithmicDepthBuffer&&Wt.setValue(V,"logDepthBufFC",2/(Math.log(C.far+1)/Math.LN2)),(oe.isMeshPhongMaterial||oe.isMeshToonMaterial||oe.isMeshLambertMaterial||oe.isMeshBasicMaterial||oe.isMeshStandardMaterial||oe.isShaderMaterial)&&Wt.setValue(V,"isOrthographic",C.isOrthographicCamera===!0),ve!==C&&(ve=C,Si=!0,Ni=!0)}if(ot.needsLights&&(Jn.state.sunShadowMap.length>0&&Wt.setValue(V,"sunShadowMap",Jn.state.sunShadowMap,rt),Jn.state.directionalShadowMap.length>0&&Wt.setValue(V,"directionalShadowMap",Jn.state.directionalShadowMap,rt),Jn.state.spotShadowMap.length>0&&Wt.setValue(V,"spotShadowMap",Jn.state.spotShadowMap,rt),Jn.state.pointShadowMap.length>0&&Wt.setValue(V,"pointShadowMap",Jn.state.pointShadowMap,rt)),fe.isSkinnedMesh){Wt.setOptional(V,fe,"bindMatrix"),Wt.setOptional(V,fe,"bindMatrixInverse");let En=fe.skeleton;En&&(En.boneTexture===null&&En.computeBoneTexture(),Wt.setValue(V,"boneTexture",En.boneTexture,rt))}fe.isBatchedMesh&&(Wt.setOptional(V,fe,"batchingTexture"),Wt.setValue(V,"batchingTexture",fe._matricesTexture,rt),Wt.setOptional(V,fe,"batchingIdTexture"),Wt.setValue(V,"batchingIdTexture",fe._indirectTexture,rt),Wt.setOptional(V,fe,"batchingColorTexture"),fe._colorsTexture!==null&&Wt.setValue(V,"batchingColorTexture",fe._colorsTexture,rt));let hi=ae.morphAttributes;if((hi.position!==void 0||hi.normal!==void 0||hi.color!==void 0)&&Q.update(fe,ae,Kn),(Si||ot.receiveShadow!==fe.receiveShadow)&&(ot.receiveShadow=fe.receiveShadow,Wt.setValue(V,"receiveShadow",fe.receiveShadow)),(oe.isMeshStandardMaterial||oe.isMeshLambertMaterial||oe.isMeshPhongMaterial)&&oe.envMap===null&&$.environment!==null&&(kn.envMapIntensity.value=$.environmentIntensity),kn.dfgLUT!==void 0&&(kn.dfgLUT.value=oM()),Si){if(Wt.setValue(V,"toneMappingExposure",w.toneMappingExposure),ot.needsLights&&ln(kn,Ni),Ve&&oe.fog===!0&&Le.refreshFogUniforms(kn,Ve),Le.refreshMaterialUniforms(kn,oe,Ce,Xe,R.state.transmissionRenderTarget[C.id]),ot.needsLights&&ot.numLightProbeGrids>0){let En=M,Fn=0;for(let bi of R.state.lightProbeGridArray)bi.texture!==null&&(En.textures[Fn]=bi.texture,En.min[Fn]=bi.boundingBox.min,En.max[Fn]=bi.boundingBox.max,En.resolution[Fn]=bi.resolution,Fn++);for(let bi in En)En[bi].length=Fn;kn.probesSH.value=En.textures,kn.probesMin.value=En.min,kn.probesMax.value=En.max,kn.probesResolution.value=En.resolution}vo.upload(V,ke(ot),kn,rt)}if(oe.isShaderMaterial&&oe.uniformsNeedUpdate===!0&&(vo.upload(V,ke(ot),kn,rt),oe.uniformsNeedUpdate=!1),oe.isSpriteMaterial&&Wt.setValue(V,"center",fe.center),Wt.setValue(V,"modelViewMatrix",fe.modelViewMatrix),Wt.setValue(V,"normalMatrix",fe.normalMatrix),Wt.setValue(V,"modelMatrix",fe.matrixWorld),oe.uniformsGroups!==void 0){let En=oe.uniformsGroups;for(let Fn=0,bi=En.length;Fn<bi;Fn++){let Io=En[Fn];ce.update(Io,Kn),ce.bind(Io,Kn)}}return Kn}function ln(C,$){C.ambientLightColor.needsUpdate=$,C.lightProbe.needsUpdate=$,C.sunLights.needsUpdate=$,C.sunLightShadows.needsUpdate=$,C.directionalLights.needsUpdate=$,C.directionalLightShadows.needsUpdate=$,C.pointLights.needsUpdate=$,C.pointLightShadows.needsUpdate=$,C.spotLights.needsUpdate=$,C.spotLightShadows.needsUpdate=$,C.rectAreaLights.needsUpdate=$,C.hemisphereLights.needsUpdate=$}function mi(C){return C.isMeshLambertMaterial||C.isMeshToonMaterial||C.isMeshPhongMaterial||C.isMeshStandardMaterial||C.isShadowMaterial||C.isShaderMaterial&&C.lights===!0}this.getActiveCubeFace=function(){return ee},this.getActiveMipmapLevel=function(){return Z},this.getRenderTarget=function(){return _e},this.setRenderTargetTextures=function(C,$,ae){let oe=We.get(C);oe.__autoAllocateDepthBuffer=C.resolveDepthBuffer===!1,oe.__autoAllocateDepthBuffer===!1&&(oe.__useRenderToTexture=!1),We.get(C.texture).__webglTexture=$,We.get(C.depthTexture).__webglTexture=oe.__autoAllocateDepthBuffer?void 0:ae,oe.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(C,$){let ae=We.get(C);ae.__webglFramebuffer=$,ae.__useDefaultFramebuffer=$===void 0},this.setRenderTarget=function(C,$=0,ae=0){_e=C,ee=$,Z=ae;let oe=null,fe=!1,Ve=!1;if(C){let ze=We.get(C);if(ze.__useDefaultFramebuffer!==void 0){De.bindFramebuffer(V.FRAMEBUFFER,ze.__webglFramebuffer),me.copy(C.viewport),ye.copy(C.scissor),Fe=C.scissorTest,De.viewport(me),De.scissor(ye),De.setScissorTest(Fe),re=-1;return}else if(ze.__webglFramebuffer===void 0)rt.setupRenderTarget(C);else if(ze.__hasExternalTextures)rt.rebindTextures(C,We.get(C.texture).__webglTexture,We.get(C.depthTexture).__webglTexture);else if(C.depthBuffer){let St=C.depthTexture;if(ze.__boundDepthTexture!==St){if(St!==null&&We.has(St)&&(C.width!==St.image.width||C.height!==St.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");rt.setupDepthRenderbuffer(C)}}let Ye=C.texture;(Ye.isData3DTexture||Ye.isDataArrayTexture||Ye.isCompressedArrayTexture)&&(Ve=!0);let ht=We.get(C).__webglFramebuffer;C.isWebGLCubeRenderTarget?(Array.isArray(ht[$])?oe=ht[$][ae]:oe=ht[$],fe=!0):C.samples>0&&rt.useMultisampledRTT(C)===!1?oe=We.get(C).__webglMultisampledFramebuffer:Array.isArray(ht)?oe=ht[ae]:oe=ht,me.copy(C.viewport),ye.copy(C.scissor),Fe=C.scissorTest}else me.copy(qe).multiplyScalar(Ce).floor(),ye.copy(it).multiplyScalar(Ce).floor(),Fe=de;if(ae!==0&&(oe=G),De.bindFramebuffer(V.FRAMEBUFFER,oe)&&De.drawBuffers(C,oe),De.viewport(me),De.scissor(ye),De.setScissorTest(Fe),fe){let ze=We.get(C.texture);V.framebufferTexture2D(V.FRAMEBUFFER,V.COLOR_ATTACHMENT0,V.TEXTURE_CUBE_MAP_POSITIVE_X+$,ze.__webglTexture,ae)}else if(Ve){let ze=$;for(let Ye=0;Ye<C.textures.length;Ye++){let ht=We.get(C.textures[Ye]);V.framebufferTextureLayer(V.FRAMEBUFFER,V.COLOR_ATTACHMENT0+Ye,ht.__webglTexture,ae,ze)}}else if(C!==null&&ae!==0){let ze=We.get(C.texture);V.framebufferTexture2D(V.FRAMEBUFFER,V.COLOR_ATTACHMENT0,V.TEXTURE_2D,ze.__webglTexture,ae)}re=-1};function Cn(C){let $=We.get(C);return($.__readFormat!==C.format||$.__readType!==C.type)&&($.__readFormat=C.format,$.__readType=C.type,$.__formatReadable=ct.textureFormatReadable(C.format),$.__typeReadable=ct.textureTypeReadable(C.type)),$}this.readRenderTargetPixels=function(C,$,ae,oe,fe,Ve,at,ze=0){if(!(C&&C.isWebGLRenderTarget)){Et("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ye=We.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&at!==void 0&&(Ye=Ye[at],Array.isArray(Ye)&&(Ye=Ye[0])),Ye){De.bindFramebuffer(V.FRAMEBUFFER,Ye);try{let ht=C.textures[ze],St=ht.format,Ut=ht.type;C.textures.length>1&&V.readBuffer(V.COLOR_ATTACHMENT0+ze);let lt=Cn(ht);if(lt.__formatReadable===!1){Et("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(lt.__typeReadable===!1){Et("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}$>=0&&$<=C.width-oe&&ae>=0&&ae<=C.height-fe&&V.readPixels($,ae,oe,fe,L.convert(St),L.convert(Ut),Ve)}finally{let ht=_e!==null?We.get(_e).__webglFramebuffer:null;De.bindFramebuffer(V.FRAMEBUFFER,ht)}}},this.readRenderTargetPixelsAsync=async function(C,$,ae,oe,fe,Ve,at,ze=0){if(!(C&&C.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ye=We.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&at!==void 0&&(Ye=Ye[at],Array.isArray(Ye)&&(Ye=Ye[0])),Ye)if($>=0&&$<=C.width-oe&&ae>=0&&ae<=C.height-fe){De.bindFramebuffer(V.FRAMEBUFFER,Ye);let ht=C.textures[ze],St=ht.format,Ut=ht.type;C.textures.length>1&&V.readBuffer(V.COLOR_ATTACHMENT0+ze);let lt=Cn(ht);if(lt.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(lt.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let kt=V.createBuffer();V.bindBuffer(V.PIXEL_PACK_BUFFER,kt),V.bufferData(V.PIXEL_PACK_BUFFER,Ve.byteLength,V.STREAM_READ),V.readPixels($,ae,oe,fe,L.convert(St),L.convert(Ut),0),V.bindBuffer(V.PIXEL_PACK_BUFFER,null);let Pn=_e!==null?We.get(_e).__webglFramebuffer:null;De.bindFramebuffer(V.FRAMEBUFFER,Pn);let jt=V.fenceSync(V.SYNC_GPU_COMMANDS_COMPLETE,0);return V.flush(),await Sp(V,jt,4),V.bindBuffer(V.PIXEL_PACK_BUFFER,kt),V.getBufferSubData(V.PIXEL_PACK_BUFFER,0,Ve),V.bindBuffer(V.PIXEL_PACK_BUFFER,null),V.deleteBuffer(kt),V.deleteSync(jt),Ve}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(C,$=null,ae=0){let oe=Math.pow(2,-ae),fe=Math.floor(C.image.width*oe),Ve=Math.floor(C.image.height*oe),at=$!==null?$.x:0,ze=$!==null?$.y:0;rt.setTexture2D(C,0),V.copyTexSubImage2D(V.TEXTURE_2D,ae,0,0,at,ze,fe,Ve),De.unbindTexture()},this.copyTextureToTexture=function(C,$,ae=null,oe=null,fe=0,Ve=0){let at,ze,Ye,ht,St,Ut,lt,kt,Pn,jt=C.isCompressedTexture?C.mipmaps[Ve]:C.image;if(ae!==null)at=ae.max.x-ae.min.x,ze=ae.max.y-ae.min.y,Ye=ae.isBox3?ae.max.z-ae.min.z:1,ht=ae.min.x,St=ae.min.y,Ut=ae.isBox3?ae.min.z:0;else{let Wt=Math.pow(2,-fe);at=Math.floor(jt.width*Wt),ze=Math.floor(jt.height*Wt),C.isDataArrayTexture?Ye=jt.depth:C.isData3DTexture?Ye=Math.floor(jt.depth*Wt):Ye=1,ht=0,St=0,Ut=0}oe!==null?(lt=oe.x,kt=oe.y,Pn=oe.z):(lt=0,kt=0,Pn=0);let Qt=L.convert($.format),zn=L.convert($.type),ot;$.isData3DTexture?(rt.setTexture3D($,0),ot=V.TEXTURE_3D):$.isDataArrayTexture||$.isCompressedArrayTexture?(rt.setTexture2DArray($,0),ot=V.TEXTURE_2D_ARRAY):(rt.setTexture2D($,0),ot=V.TEXTURE_2D),De.activeTexture(V.TEXTURE0),De.pixelStorei(V.UNPACK_FLIP_Y_WEBGL,$.flipY),De.pixelStorei(V.UNPACK_PREMULTIPLY_ALPHA_WEBGL,$.premultiplyAlpha),De.pixelStorei(V.UNPACK_ALIGNMENT,$.unpackAlignment);let Jn=De.getParameter(V.UNPACK_ROW_LENGTH),Yt=De.getParameter(V.UNPACK_IMAGE_HEIGHT),us=De.getParameter(V.UNPACK_SKIP_PIXELS),Kn=De.getParameter(V.UNPACK_SKIP_ROWS),tr=De.getParameter(V.UNPACK_SKIP_IMAGES);De.pixelStorei(V.UNPACK_ROW_LENGTH,jt.width),De.pixelStorei(V.UNPACK_IMAGE_HEIGHT,jt.height),De.pixelStorei(V.UNPACK_SKIP_PIXELS,ht),De.pixelStorei(V.UNPACK_SKIP_ROWS,St),De.pixelStorei(V.UNPACK_SKIP_IMAGES,Ut);let Si=C.isDataArrayTexture||C.isData3DTexture,Ni=$.isDataArrayTexture||$.isData3DTexture;if(C.isDepthTexture){let Wt=We.get(C),kn=We.get($),hi=We.get(Wt.__renderTarget),En=We.get(kn.__renderTarget);De.bindFramebuffer(V.READ_FRAMEBUFFER,hi.__webglFramebuffer),De.bindFramebuffer(V.DRAW_FRAMEBUFFER,En.__webglFramebuffer);for(let Fn=0;Fn<Ye;Fn++)Si&&(V.framebufferTextureLayer(V.READ_FRAMEBUFFER,V.COLOR_ATTACHMENT0,We.get(C).__webglTexture,fe,Ut+Fn),V.framebufferTextureLayer(V.DRAW_FRAMEBUFFER,V.COLOR_ATTACHMENT0,We.get($).__webglTexture,Ve,Pn+Fn)),V.blitFramebuffer(ht,St,ht+at,St+ze,lt,kt,lt+at,kt+ze,V.DEPTH_BUFFER_BIT,V.NEAREST);De.bindFramebuffer(V.READ_FRAMEBUFFER,null),De.bindFramebuffer(V.DRAW_FRAMEBUFFER,null)}else if(fe!==0||C.isRenderTargetTexture||We.has(C)){let Wt=We.get(C),kn=We.get($);De.bindFramebuffer(V.READ_FRAMEBUFFER,O),De.bindFramebuffer(V.DRAW_FRAMEBUFFER,X);for(let hi=0;hi<Ye;hi++)Si?V.framebufferTextureLayer(V.READ_FRAMEBUFFER,V.COLOR_ATTACHMENT0,Wt.__webglTexture,fe,Ut+hi):V.framebufferTexture2D(V.READ_FRAMEBUFFER,V.COLOR_ATTACHMENT0,V.TEXTURE_2D,Wt.__webglTexture,fe),Ni?V.framebufferTextureLayer(V.DRAW_FRAMEBUFFER,V.COLOR_ATTACHMENT0,kn.__webglTexture,Ve,Pn+hi):V.framebufferTexture2D(V.DRAW_FRAMEBUFFER,V.COLOR_ATTACHMENT0,V.TEXTURE_2D,kn.__webglTexture,Ve),fe!==0?V.blitFramebuffer(ht,St,ht+at,St+ze,lt,kt,lt+at,kt+ze,V.COLOR_BUFFER_BIT,V.NEAREST):Ni?V.copyTexSubImage3D(ot,Ve,lt,kt,Pn+hi,ht,St,at,ze):V.copyTexSubImage2D(ot,Ve,lt,kt,ht,St,at,ze);De.bindFramebuffer(V.READ_FRAMEBUFFER,null),De.bindFramebuffer(V.DRAW_FRAMEBUFFER,null)}else Ni?C.isDataTexture||C.isData3DTexture?V.texSubImage3D(ot,Ve,lt,kt,Pn,at,ze,Ye,Qt,zn,jt.data):$.isCompressedArrayTexture?V.compressedTexSubImage3D(ot,Ve,lt,kt,Pn,at,ze,Ye,Qt,jt.data):V.texSubImage3D(ot,Ve,lt,kt,Pn,at,ze,Ye,Qt,zn,jt):C.isDataTexture?V.texSubImage2D(V.TEXTURE_2D,Ve,lt,kt,at,ze,Qt,zn,jt.data):C.isCompressedTexture?V.compressedTexSubImage2D(V.TEXTURE_2D,Ve,lt,kt,jt.width,jt.height,Qt,jt.data):V.texSubImage2D(V.TEXTURE_2D,Ve,lt,kt,at,ze,Qt,zn,jt);De.pixelStorei(V.UNPACK_ROW_LENGTH,Jn),De.pixelStorei(V.UNPACK_IMAGE_HEIGHT,Yt),De.pixelStorei(V.UNPACK_SKIP_PIXELS,us),De.pixelStorei(V.UNPACK_SKIP_ROWS,Kn),De.pixelStorei(V.UNPACK_SKIP_IMAGES,tr),Ve===0&&$.generateMipmaps===!0&&$.mipmapsAutoUpdate===!0&&V.generateMipmap(ot),De.unbindTexture()},this.initRenderTarget=function(C){We.get(C).__webglFramebuffer===void 0&&rt.setupRenderTarget(C)},this.initTexture=function(C){C.isCubeTexture?rt.setTextureCube(C,0):C.isData3DTexture?rt.setTexture3D(C,0):C.isDataArrayTexture||C.isCompressedArrayTexture?rt.setTexture2DArray(C,0):rt.setTexture2D(C,0),De.unbindTexture()},this.resetState=function(){ee=0,Z=0,_e=null,De.reset(),z.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return wi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Nt._getDrawingBufferColorSpace(e),t.unpackColorSpace=Nt._getUnpackColorSpace()}};var os={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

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


		}`};var ci=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},aM=new Ps(-1,1,1,-1,0,1),nd=class extends Jt{constructor(){super(),this.setAttribute("position",new Pt([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new Pt([0,2,0,0,2,0],2))}},lM=new nd,as=class{constructor(e){this._mesh=new xe(lM,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,aM)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};var Mo=class extends ci{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof cn?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=ei.clone(e.uniforms),this.material=new cn({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new as(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var Ka=class extends ci{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){let s=e.getContext(),r=e.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let o,a;this.inverse?(o=0,a=1):(o=1,a=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),r.buffers.stencil.setFunc(s.ALWAYS,o,4294967295),r.buffers.stencil.setClear(a),r.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(s.EQUAL,1,4294967295),r.buffers.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),r.buffers.stencil.setLocked(!0)}},lh=class extends ci{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var ch=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let n=e.getSize(new Ae);this._width=n.width,this._height=n.height,t=new An(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:On}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new Mo(os),this.copyPass.material.blending=Zn,this.timer=new Ra}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),n=!1;for(let s=0,r=this.passes.length;s<r;s++){let o=this.passes[s];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),o.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),o.needsSwap){if(n){let a=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(a.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(a.EQUAL,1,4294967295)}this.swapBuffers()}Ka!==void 0&&(o instanceof Ka?n=!0:o instanceof lh&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new Ae);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let n=this._width*this._pixelRatio,s=this._height*this._pixelRatio;this.renderTarget1.setSize(n,s),this.renderTarget2.setSize(n,s);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(n,s)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};var hh=class extends ci{constructor(e,t,n=null,s=null,r=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=s,this.clearAlpha=r,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new $e}render(e,t,n){let s=e.autoClear;e.autoClear=!1;let r,o;this.overrideMaterial!==null&&(o=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(r=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(r),this.overrideMaterial!==null&&(this.scene.overrideMaterial=o),e.autoClear=s}};var hm={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new $e(0)},defaultOpacity:{value:0}},vertexShader:`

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

		}`};var So=class i extends ci{constructor(e,t=1,n,s){super(),this.strength=t,this.radius=n,this.threshold=s,this.resolution=e!==void 0?new Ae(e.x,e.y):new Ae(256,256),this.clearColor=new $e(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new An(r,o,{type:On,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){let u=new An(r,o,{type:On,depthBuffer:!1});u.texture.name="UnrealBloomPass.h"+h,u.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(u);let d=new An(r,o,{type:On,depthBuffer:!1});d.texture.name="UnrealBloomPass.v"+h,d.texture.generateMipmaps=!1,this.renderTargetsVertical.push(d),r=Math.round(r/2),o=Math.round(o/2)}let a=hm;this.highPassUniforms=ei.clone(a.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new cn({uniforms:this.highPassUniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new Ae(1/r,1/o),r=Math.round(r/2),o=Math.round(o/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new F(1,1,1),new F(1,1,1),new F(1,1,1),new F(1,1,1),new F(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=ei.clone(os.uniforms),this.blendMaterial=new cn({uniforms:this.copyUniforms,vertexShader:os.vertexShader,fragmentShader:os.fragmentShader,premultipliedAlpha:!0,blending:Xn,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new $e,this._oldClearAlpha=1,this._basic=new Xt,this._fsQuad=new as(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),s=Math.round(t/2);this.renderTargetBright.setSize(n,s);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(n,s),this.renderTargetsVertical[r].setSize(n,s),this.separableBlurMaterials[r].uniforms.invSize.value=new Ae(1/n,1/s),n=Math.round(n/2),s=Math.round(s/2)}render(e,t,n,s,r){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();let o=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),r&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=n.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=n.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let a=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=a.texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=i.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),a=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(n),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=o}_getSeparableBlurMaterial(e){let t=[],n=e/3;for(let o=0;o<e;o++)t.push(.39894*Math.exp(-.5*o*o/(n*n))/n);let s=[],r=[];for(let o=1;o<e;o+=2){let a=t[o],l=o+1<e?t[o+1]:0,c=a+l;s.push((o*a+(o+1)*l)/c),r.push(c)}return new cn({defines:{KERNEL_PAIRS:s.length},uniforms:{colorTexture:{value:null},invSize:{value:new Ae(.5,.5)},direction:{value:new Ae(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:s},gaussianWeights:{value:r}},vertexShader:`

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

				}`})}_getCompositeMaterial(e){return new cn({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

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

				}`})}};So.BlurDirectionX=new Ae(1,0);So.BlurDirectionY=new Ae(0,1);var $a={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`};var uh=class extends ci{constructor(){super(),this.isOutputPass=!0,this.uniforms=ei.clone($a.uniforms),this.material=new oo({name:$a.name,uniforms:this.uniforms,vertexShader:$a.vertexShader,fragmentShader:$a.fragmentShader}),this._fsQuad=new as(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},Nt.getTransfer(this._outputColorSpace)===en&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Ia?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===La?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Da?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===_r?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Ua?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Oa?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===Na&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var Za={name:"GTAOShader",defines:{PERSPECTIVE_CAMERA:1,SAMPLES:16,NORMAL_VECTOR_TYPE:1,SCREEN_SPACE_RADIUS:0,SCREEN_SPACE_RADIUS_SCALE:100,SCENE_CLIP_BOX:0},uniforms:{tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Ae},cameraNear:{value:null},cameraFar:{value:null},cameraProjectionMatrix:{value:new dt},cameraProjectionMatrixInverse:{value:new dt},cameraWorldMatrix:{value:new dt},radius:{value:.25},distanceExponent:{value:1},thickness:{value:1},distanceFallOff:{value:1},scale:{value:1},sceneBoxMin:{value:new F(-1,-1,-1)},sceneBoxMax:{value:new F(1,1,1)}},vertexShader:`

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
		}`},Ja={name:"GTAODepthShader",defines:{PERSPECTIVE_CAMERA:1},uniforms:{tDepth:{value:null},cameraNear:{value:null},cameraFar:{value:null}},vertexShader:`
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

		}`},dh={name:"GTAOBlendShader",uniforms:{tDiffuse:{value:null},intensity:{value:1}},vertexShader:`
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
		}`};function um(i=5){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=cM(e),n=t.length,s=new Uint8Array(n*4);for(let o=0;o<n;++o){let a=t[o],l=2*Math.PI*a/n,c=new F(Math.cos(l),Math.sin(l),0).normalize();s[o*4]=(c.x*.5+.5)*255,s[o*4+1]=(c.y*.5+.5)*255,s[o*4+2]=127,s[o*4+3]=255}let r=new ji(s,e,e);return r.wrapS=Vn,r.wrapT=Vn,r.needsUpdate=!0,r}function cM(i){let e=Math.floor(i)%2===0?Math.floor(i)+1:Math.floor(i),t=e*e,n=Array(t).fill(0),s=Math.floor(e/2),r=e-1;for(let o=1;o<=t;){if(s===-1&&r===e?(r=e-2,s=0):(r===e&&(r=0),s<0&&(s=e-1)),n[s*e+r]!==0){r-=2,s++;continue}else n[s*e+r]=o++;r++,s--}return n}var ja={name:"PoissonDenoiseShader",defines:{SAMPLES:16,SAMPLE_VECTORS:id(16,2,1),NORMAL_VECTOR_TYPE:1},uniforms:{tDiffuse:{value:null},tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new Ae},cameraProjectionMatrixInverse:{value:new dt},lumaPhi:{value:5},depthPhi:{value:5},normalPhi:{value:5},radius:{value:4},index:{value:0}},vertexShader:`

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
		}`};function id(i,e,t){let n=hM(i,e,t),s="vec3[SAMPLES](";for(let r=0;r<i;r++){let o=n[r];s+=`vec3(${o.x}, ${o.y}, ${o.z})${r<i-1?",":")"}`}return s}function hM(i,e,t){let n=[];for(let s=0;s<i;s++){let r=2*Math.PI*e*s/i,o=Math.pow(s/(i-1),t);n.push(new F(Math.cos(r),Math.sin(r),o))}return n}var fh=class{constructor(e=Math){this.grad3=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]],this.grad4=[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]],this.p=[];for(let t=0;t<256;t++)this.p[t]=Math.floor(e.random()*256);this.perm=[];for(let t=0;t<512;t++)this.perm[t]=this.p[t&255];this.simplex=[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]}noise(e,t){let n,s,r,o=.5*(Math.sqrt(3)-1),a=(e+t)*o,l=Math.floor(e+a),c=Math.floor(t+a),h=(3-Math.sqrt(3))/6,u=(l+c)*h,d=l-u,f=c-u,m=e-d,S=t-f,g,p;m>S?(g=1,p=0):(g=0,p=1);let v=m-g+h,y=S-p+h,M=m-1+2*h,A=S-1+2*h,R=l&255,_=c&255,E=this.perm[R+this.perm[_]]%12,D=this.perm[R+g+this.perm[_+p]]%12,w=this.perm[R+1+this.perm[_+1]]%12,B=.5-m*m-S*S;B<0?n=0:(B*=B,n=B*B*this._dot(this.grad3[E],m,S));let I=.5-v*v-y*y;I<0?s=0:(I*=I,s=I*I*this._dot(this.grad3[D],v,y));let G=.5-M*M-A*A;return G<0?r=0:(G*=G,r=G*G*this._dot(this.grad3[w],M,A)),70*(n+s+r)}noise3d(e,t,n){let s,r,o,a,c=(e+t+n)*.3333333333333333,h=Math.floor(e+c),u=Math.floor(t+c),d=Math.floor(n+c),f=1/6,m=(h+u+d)*f,S=h-m,g=u-m,p=d-m,v=e-S,y=t-g,M=n-p,A,R,_,E,D,w;v>=y?y>=M?(A=1,R=0,_=0,E=1,D=1,w=0):v>=M?(A=1,R=0,_=0,E=1,D=0,w=1):(A=0,R=0,_=1,E=1,D=0,w=1):y<M?(A=0,R=0,_=1,E=0,D=1,w=1):v<M?(A=0,R=1,_=0,E=0,D=1,w=1):(A=0,R=1,_=0,E=1,D=1,w=0);let B=v-A+f,I=y-R+f,G=M-_+f,O=v-E+2*f,X=y-D+2*f,ee=M-w+2*f,Z=v-1+3*f,_e=y-1+3*f,re=M-1+3*f,ve=h&255,me=u&255,ye=d&255,Fe=this.perm[ve+this.perm[me+this.perm[ye]]]%12,pe=this.perm[ve+A+this.perm[me+R+this.perm[ye+_]]]%12,we=this.perm[ve+E+this.perm[me+D+this.perm[ye+w]]]%12,Ie=this.perm[ve+1+this.perm[me+1+this.perm[ye+1]]]%12,Xe=.6-v*v-y*y-M*M;Xe<0?s=0:(Xe*=Xe,s=Xe*Xe*this._dot3(this.grad3[Fe],v,y,M));let Ce=.6-B*B-I*I-G*G;Ce<0?r=0:(Ce*=Ce,r=Ce*Ce*this._dot3(this.grad3[pe],B,I,G));let Oe=.6-O*O-X*X-ee*ee;Oe<0?o=0:(Oe*=Oe,o=Oe*Oe*this._dot3(this.grad3[we],O,X,ee));let st=.6-Z*Z-_e*_e-re*re;return st<0?a=0:(st*=st,a=st*st*this._dot3(this.grad3[Ie],Z,_e,re)),32*(s+r+o+a)}noise4d(e,t,n,s){let r=this.grad4,o=this.simplex,a=this.perm,l=(Math.sqrt(5)-1)/4,c=(5-Math.sqrt(5))/20,h,u,d,f,m,S=(e+t+n+s)*l,g=Math.floor(e+S),p=Math.floor(t+S),v=Math.floor(n+S),y=Math.floor(s+S),M=(g+p+v+y)*c,A=g-M,R=p-M,_=v-M,E=y-M,D=e-A,w=t-R,B=n-_,I=s-E,G=D>w?32:0,O=D>B?16:0,X=w>B?8:0,ee=D>I?4:0,Z=w>I?2:0,_e=B>I?1:0,re=G+O+X+ee+Z+_e,ve=o[re][0]>=3?1:0,me=o[re][1]>=3?1:0,ye=o[re][2]>=3?1:0,Fe=o[re][3]>=3?1:0,pe=o[re][0]>=2?1:0,we=o[re][1]>=2?1:0,Ie=o[re][2]>=2?1:0,Xe=o[re][3]>=2?1:0,Ce=o[re][0]>=1?1:0,Oe=o[re][1]>=1?1:0,st=o[re][2]>=1?1:0,qe=o[re][3]>=1?1:0,it=D-ve+c,de=w-me+c,Y=B-ye+c,K=I-Fe+c,x=D-pe+2*c,Me=w-we+2*c,Te=B-Ie+2*c,Ke=I-Xe+2*c,He=D-Ce+3*c,Ze=w-Oe+3*c,ft=B-st+3*c,tt=I-qe+3*c,V=D-1+4*c,_t=w-1+4*c,nt=B-1+4*c,ct=I-1+4*c,De=g&255,Tt=p&255,We=v&255,rt=y&255,U=a[De+a[Tt+a[We+a[rt]]]]%32,T=a[De+ve+a[Tt+me+a[We+ye+a[rt+Fe]]]]%32,le=a[De+pe+a[Tt+we+a[We+Ie+a[rt+Xe]]]]%32,Ee=a[De+Ce+a[Tt+Oe+a[We+st+a[rt+qe]]]]%32,Se=a[De+1+a[Tt+1+a[We+1+a[rt+1]]]]%32,Le=.6-D*D-w*w-B*B-I*I;Le<0?h=0:(Le*=Le,h=Le*Le*this._dot4(r[U],D,w,B,I));let q=.6-it*it-de*de-Y*Y-K*K;q<0?u=0:(q*=q,u=q*q*this._dot4(r[T],it,de,Y,K));let W=.6-x*x-Me*Me-Te*Te-Ke*Ke;W<0?d=0:(W*=W,d=W*W*this._dot4(r[le],x,Me,Te,Ke));let k=.6-He*He-Ze*Ze-ft*ft-tt*tt;k<0?f=0:(k*=k,f=k*k*this._dot4(r[Ee],He,Ze,ft,tt));let j=.6-V*V-_t*_t-nt*nt-ct*ct;return j<0?m=0:(j*=j,m=j*j*this._dot4(r[Se],V,_t,nt,ct)),27*(h+u+d+f+m)}_dot(e,t,n){return e[0]*t+e[1]*n}_dot3(e,t,n,s){return e[0]*t+e[1]*n+e[2]*s}_dot4(e,t,n,s,r){return e[0]*t+e[1]*n+e[2]*s+e[3]*r}};var Qa=class i extends ci{constructor(e,t,n=512,s=512,r,o,a){super(),this.width=n,this.height=s,this.clear=!0,this.camera=t,this.scene=e,this.output=0,this._renderGBuffer=!0,this._visibilityCache=[],this.blendIntensity=1,this.pdRings=2,this.pdRadiusExponent=2,this.pdSamples=16,this.gtaoNoiseTexture=um(),this.pdNoiseTexture=this._generateNoise(),this.gtaoRenderTarget=new An(this.width,this.height,{type:On,depthBuffer:!1}),this.pdRenderTarget=this.gtaoRenderTarget.clone(),this.gtaoMaterial=new cn({defines:Object.assign({},Za.defines),uniforms:ei.clone(Za.uniforms),vertexShader:Za.vertexShader,fragmentShader:Za.fragmentShader,blending:Zn,depthTest:!1,depthWrite:!1}),this.gtaoMaterial.defines.PERSPECTIVE_CAMERA=this.camera.isPerspectiveCamera?1:0,this.gtaoMaterial.uniforms.tNoise.value=this.gtaoNoiseTexture,this.gtaoMaterial.uniforms.resolution.value.set(this.width,this.height),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.normalMaterial=new _a,this.normalMaterial.blending=Zn,this.pdMaterial=new cn({defines:Object.assign({},ja.defines),uniforms:ei.clone(ja.uniforms),vertexShader:ja.vertexShader,fragmentShader:ja.fragmentShader,depthTest:!1,depthWrite:!1}),this.pdMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.pdMaterial.uniforms.tNoise.value=this.pdNoiseTexture,this.pdMaterial.uniforms.resolution.value.set(this.width,this.height),this.pdMaterial.uniforms.lumaPhi.value=10,this.pdMaterial.uniforms.depthPhi.value=2,this.pdMaterial.uniforms.normalPhi.value=3,this.pdMaterial.uniforms.radius.value=8,this.depthRenderMaterial=new cn({defines:Object.assign({},Ja.defines),uniforms:ei.clone(Ja.uniforms),vertexShader:Ja.vertexShader,fragmentShader:Ja.fragmentShader,blending:Zn}),this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this.copyMaterial=new cn({uniforms:ei.clone(os.uniforms),vertexShader:os.vertexShader,fragmentShader:os.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blendSrc:Pa,blendDst:vr,blendEquation:Ci,blendSrcAlpha:Ca,blendDstAlpha:vr,blendEquationAlpha:Ci}),this.blendMaterial=new cn({uniforms:ei.clone(dh.uniforms),vertexShader:dh.vertexShader,fragmentShader:dh.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blending:fc,blendSrc:Pa,blendDst:vr,blendEquation:Ci,blendSrcAlpha:Ca,blendDstAlpha:vr,blendEquationAlpha:Ci}),this._fsQuad=new as(null),this._originalClearColor=new $e,this.setGBuffer(r?r.depthTexture:void 0,r?r.normalTexture:void 0),o!==void 0&&this.updateGtaoMaterial(o),a!==void 0&&this.updatePdMaterial(a)}setSize(e,t){this.width=e,this.height=t,this.gtaoRenderTarget.setSize(e,t),this.normalRenderTarget&&this.normalRenderTarget.setSize(e,t),this.pdRenderTarget.setSize(e,t),this.gtaoMaterial.uniforms.resolution.value.set(e,t),this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.pdMaterial.uniforms.resolution.value.set(e,t),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse)}dispose(){this.gtaoNoiseTexture.dispose(),this.pdNoiseTexture.dispose(),this.normalRenderTarget&&this.normalRenderTarget.dispose(),this.gtaoRenderTarget.dispose(),this.pdRenderTarget.dispose(),this.normalMaterial.dispose(),this.pdMaterial.dispose(),this.copyMaterial.dispose(),this.depthRenderMaterial.dispose(),this._fsQuad.dispose()}get gtaoMap(){return this.pdRenderTarget.texture}setGBuffer(e,t){if(e!==void 0)this.depthTexture=e,this.normalTexture=t,this._renderGBuffer=!1;else{if(this.normalRenderTarget===void 0){let s=new ki;s.format=Wi,s.type=Ls,this.normalRenderTarget=new An(this.width,this.height,{minFilter:wn,magFilter:wn,type:On,depthTexture:s})}this.depthTexture=this.normalRenderTarget.depthTexture,this.normalTexture=this.normalRenderTarget.texture,this._renderGBuffer=!0}let n=this.normalTexture?1:0;this.gtaoMaterial.defines.NORMAL_VECTOR_TYPE=n,this.gtaoMaterial.needsUpdate=!0,this.gtaoMaterial.uniforms.tNormal.value=this.normalTexture,this.gtaoMaterial.uniforms.tDepth.value=this.depthTexture,this.pdMaterial.defines.NORMAL_VECTOR_TYPE=n,this.pdMaterial.needsUpdate=!0,this.pdMaterial.uniforms.tNormal.value=this.normalTexture,this.pdMaterial.uniforms.tDepth.value=this.depthTexture,this.depthRenderMaterial.uniforms.tDepth.value=this.depthTexture}setSceneClipBox(e){e?(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX!==1,this.gtaoMaterial.defines.SCENE_CLIP_BOX=1,this.gtaoMaterial.uniforms.sceneBoxMin.value.copy(e.min),this.gtaoMaterial.uniforms.sceneBoxMax.value.copy(e.max)):(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX===0,this.gtaoMaterial.defines.SCENE_CLIP_BOX=0)}updateGtaoMaterial(e){e.radius!==void 0&&(this.gtaoMaterial.uniforms.radius.value=e.radius),e.distanceExponent!==void 0&&(this.gtaoMaterial.uniforms.distanceExponent.value=e.distanceExponent),e.thickness!==void 0&&(this.gtaoMaterial.uniforms.thickness.value=e.thickness),e.distanceFallOff!==void 0&&(this.gtaoMaterial.uniforms.distanceFallOff.value=e.distanceFallOff,this.gtaoMaterial.needsUpdate=!0),e.scale!==void 0&&(this.gtaoMaterial.uniforms.scale.value=e.scale),e.samples!==void 0&&e.samples!==this.gtaoMaterial.defines.SAMPLES&&(this.gtaoMaterial.defines.SAMPLES=e.samples,this.gtaoMaterial.needsUpdate=!0),e.screenSpaceRadius!==void 0&&(e.screenSpaceRadius?1:0)!==this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS&&(this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS=e.screenSpaceRadius?1:0,this.gtaoMaterial.needsUpdate=!0)}updatePdMaterial(e){let t=!1;e.lumaPhi!==void 0&&(this.pdMaterial.uniforms.lumaPhi.value=e.lumaPhi),e.depthPhi!==void 0&&(this.pdMaterial.uniforms.depthPhi.value=e.depthPhi),e.normalPhi!==void 0&&(this.pdMaterial.uniforms.normalPhi.value=e.normalPhi),e.radius!==void 0&&e.radius!==this.radius&&(this.pdMaterial.uniforms.radius.value=e.radius),e.radiusExponent!==void 0&&e.radiusExponent!==this.pdRadiusExponent&&(this.pdRadiusExponent=e.radiusExponent,t=!0),e.rings!==void 0&&e.rings!==this.pdRings&&(this.pdRings=e.rings,t=!0),e.samples!==void 0&&e.samples!==this.pdSamples&&(this.pdSamples=e.samples,t=!0),t&&(this.pdMaterial.defines.SAMPLES=this.pdSamples,this.pdMaterial.defines.SAMPLE_VECTORS=id(this.pdSamples,this.pdRings,this.pdRadiusExponent),this.pdMaterial.needsUpdate=!0)}render(e,t,n){switch(this._renderGBuffer&&(this._overrideVisibility(),this._renderOverride(e,this.normalMaterial,this.normalRenderTarget,7829503,1),this._restoreVisibility()),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(this.camera.matrixWorld),this._renderPass(e,this.gtaoMaterial,this.gtaoRenderTarget,16777215,1),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this._renderPass(e,this.pdMaterial,this.pdRenderTarget,16777215,1),this.output){case i.OUTPUT.Off:break;case i.OUTPUT.Diffuse:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=Zn,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.AO:this.copyMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.copyMaterial.blending=Zn,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Denoise:this.copyMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this.copyMaterial.blending=Zn,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Depth:this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this._renderPass(e,this.depthRenderMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Normal:this.copyMaterial.uniforms.tDiffuse.value=this.normalTexture||null,this.copyMaterial.blending=Zn,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t);break;case i.OUTPUT.Default:this.copyMaterial.uniforms.tDiffuse.value=n.texture,this.copyMaterial.blending=Zn,this._renderPass(e,this.copyMaterial,this.renderToScreen?null:t),this.blendMaterial.uniforms.intensity.value=this.blendIntensity,this.blendMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this._renderPass(e,this.blendMaterial,this.renderToScreen?null:t);break;default:console.warn("THREE.GTAOPass: Unknown output type.")}}_renderPass(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this._fsQuad.material=t,this._fsQuad.render(e),e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_renderOverride(e,t,n,s,r){e.getClearColor(this._originalClearColor);let o=e.getClearAlpha(),a=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,s=t.clearColor||s,r=t.clearAlpha||r,s!=null&&(e.setClearColor(s),e.setClearAlpha(r||0),e.clear()),this.scene.overrideMaterial=t,e.render(this.scene,this.camera),this.scene.overrideMaterial=null,e.autoClear=a,e.setClearColor(this._originalClearColor),e.setClearAlpha(o)}_overrideVisibility(){let e=this.scene,t=this._visibilityCache;e.traverse(function(n){(n.isPoints||n.isLine||n.isLine2)&&n.visible&&(n.visible=!1,t.push(n))})}_restoreVisibility(){let e=this._visibilityCache;for(let t=0;t<e.length;t++)e[t].visible=!0;e.length=0}_generateNoise(e=64){let t=new fh,n=e*e*4,s=new Uint8Array(n);for(let o=0;o<e;o++)for(let a=0;a<e;a++){let l=o,c=a;s[(o*e+a)*4]=(t.noise(l,c)*.5+.5)*255,s[(o*e+a)*4+1]=(t.noise(l+e,c)*.5+.5)*255,s[(o*e+a)*4+2]=(t.noise(l,c+e)*.5+.5)*255,s[(o*e+a)*4+3]=(t.noise(l+e,c+e)*.5+.5)*255}let r=new ji(s,e,e,pi,ii);return r.wrapS=Vn,r.wrapT=Vn,r.needsUpdate=!0,r}};Qa.OUTPUT={Off:-1,Default:0,Diffuse:1,Depth:2,Normal:3,AO:4,Denoise:5};function fm(i,e=!1){let t=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),s=new Set(Object.keys(i[0].morphAttributes)),r={},o={},a=i[0].morphTargetsRelative,l=new Jt;l.morphTargetsRelative=a;let c=0;for(let h=0;h<i.length;++h){let u=i[h],d=0,f=0;if(t!==(u.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let m in u.attributes){if(!n.has(m))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+m+'" attribute exists among all geometries, or in none of them.'),null;r[m]===void 0&&(r[m]=[]),r[m].push(u.attributes[m]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==u.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let m in u.morphAttributes){if(!s.has(m))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;if(u.morphAttributes[m].length!==i[0].morphAttributes[m].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have the same number of morph targets for the "'+m+'" morph attribute.'),null;o[m]===void 0&&(o[m]=[]),o[m].push(u.morphAttributes[m]),f++}if(f!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of morph attributes."),null;if(e){let m;if(t)m=u.index.count;else if(u.attributes.position!==void 0)m=u.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,m,h),c+=m}}if(t){let h=0,u=[];for(let d=0;d<i.length;++d){let f=i[d].index;for(let m=0;m<f.count;++m)u.push(f.getX(m)+h);h+=i[d].attributes.position.count}l.setIndex(u)}for(let h in r){let u=dm(r[h]);if(!u)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,u)}for(let h in o){let u=o[h][0].length;if(u!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let d=0;d<u;++d){let f=[];for(let S=0;S<o[h].length;++S)f.push(o[h][S][d]);let m=dm(f);if(!m)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(m)}}}return l}function dm(i){let e,t,n,s=-1,r=0;for(let c=0;c<i.length;++c){let h=i[c];if(e===void 0&&(e=h.array.constructor),e!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=h.itemSize),t!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=h.gpuType),s!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*t}let o=new e(r),a=new Tn(o,t,n),l=0;for(let c=0;c<i.length;++c){let h=i[c];if(h.isInterleavedBufferAttribute){let u=l/t;for(let d=0,f=h.count;d<f;d++)for(let m=0;m<t;m++){let S=h.getComponent(d,m);a.setComponent(d+u,m,S)}}else o.set(h.array,l);l+=h.count*t}return s!==void 0&&(a.gpuType=s),a}function sd(i,e){if(e===Iu)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),i;if(e===go||e===Va){let t=i.getIndex();if(t===null){let r=[],o=i.getAttribute("position");if(o!==void 0){for(let a=0;a<o.count;a++)r.push(a);i.setIndex(r),t=i.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),i}let n=t.count-2,s=[];if(e===go)for(let r=1;r<=n;r++)s.push(t.getX(0)),s.push(t.getX(r)),s.push(t.getX(r+1));else for(let r=0;r<n;r++)r%2===0?(s.push(t.getX(r)),s.push(t.getX(r+1)),s.push(t.getX(r+2))):(s.push(t.getX(r+2)),s.push(t.getX(r+1)),s.push(t.getX(r)));return s.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles."),i.setIndex(s),i.clearGroups(),i}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),i}function pm(i){let e=new Map,t=new Map,n=i.clone();return mm(i,n,function(s,r){e.set(r,s),t.set(s,r)}),n.traverse(function(s){if(!s.isSkinnedMesh)return;let r=s,o=e.get(s),a=o.skeleton.bones;r.skeleton=o.skeleton.clone(),r.bindMatrix.copy(o.bindMatrix),r.skeleton.bones=a.map(function(l){return t.get(l)}),r.bind(r.skeleton,r.bindMatrix)}),n}function mm(i,e,t){t(i,e);for(let n=0;n<i.children.length;n++)mm(i.children[n],e.children[n],t)}var ph=class extends ts{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new ud(t)}),this.register(function(t){return new dd(t)}),this.register(function(t){return new fd(t)}),this.register(function(t){return new Sd(t)}),this.register(function(t){return new bd(t)}),this.register(function(t){return new Ed(t)}),this.register(function(t){return new md(t)}),this.register(function(t){return new gd(t)}),this.register(function(t){return new xd(t)}),this.register(function(t){return new vd(t)}),this.register(function(t){return new hd(t)}),this.register(function(t){return new _d(t)}),this.register(function(t){return new pd(t)}),this.register(function(t){return new Md(t)}),this.register(function(t){return new yd(t)}),this.register(function(t){return new ld(t)}),this.register(function(t){return new mh(t,Ht.EXT_MESHOPT_COMPRESSION)}),this.register(function(t){return new mh(t,Ht.KHR_MESHOPT_COMPRESSION)}),this.register(function(t){return new Td(t)})}load(e,t,n,s){let r=this,o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){let c=Is.extractUrlBase(e);o=Is.resolveURL(c,this.path)}else o=Is.extractUrlBase(e);this.manager.itemStart(e);let a=function(c){s?s(c):console.error(c),r.manager.itemError(e),r.manager.itemEnd(e)},l=new ao(this.manager);l.setPriority(this.priority),l.setCache(this.cache),l.setPath(this.path),l.setResponseType("arraybuffer"),l.setRequestHeader(this.requestHeader),l.setWithCredentials(this.withCredentials),l.load(e,function(c){try{r.parse(c,o,function(h){t(h),r.manager.itemEnd(e)},a)}catch(h){a(h)}},n,a)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,s){let r,o={},a={},l=new TextDecoder;if(typeof e=="string")r=JSON.parse(e);else if(e instanceof ArrayBuffer)if(l.decode(new Uint8Array(e,0,4))===ym){try{o[Ht.KHR_BINARY_GLTF]=new wd(e)}catch(u){s&&s(u);return}r=JSON.parse(o[Ht.KHR_BINARY_GLTF].content)}else r=JSON.parse(l.decode(e));else r=e;if(r.asset===void 0||r.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let c=new Dd(r,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){let u=this.pluginCallbacks[h](c);u.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[u.name]=u,o[u.name]=!0}if(r.extensionsUsed)for(let h=0;h<r.extensionsUsed.length;++h){let u=r.extensionsUsed[h],d=r.extensionsRequired||[];switch(u){case Ht.KHR_MATERIALS_UNLIT:o[u]=new cd;break;case Ht.KHR_DRACO_MESH_COMPRESSION:o[u]=new Ad(r,this.dracoLoader);break;case Ht.KHR_TEXTURE_TRANSFORM:o[u]=new Rd;break;case Ht.KHR_MESH_QUANTIZATION:o[u]=new Cd;break;default:d.indexOf(u)>=0&&a[u]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+u+'".')}}c.setExtensions(o),c.setPlugins(a),c.parse(n,s)}parseAsync(e,t){let n=this;return new Promise(function(s,r){n.parse(e,t,s,r)})}};function uM(){let i={};return{get:function(e){return i[e]},add:function(e,t){i[e]=t},remove:function(e){delete i[e]},removeAll:function(){i={}}}}function Nn(i,e,t){let n=i.json.materials[e];return n.extensions&&n.extensions[t]?n.extensions[t]:null}var Ht={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DIFFUSE_ROUGHNESS:"KHR_materials_diffuse_roughness",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",KHR_MESHOPT_COMPRESSION:"KHR_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},ld=class{constructor(e){this.parser=e,this.name=Ht.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,s=t.length;n<s;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n="light:"+e,s=t.cache.get(n);if(s)return s;let r=t.json,l=((r.extensions&&r.extensions[this.name]||{}).lights||[])[e],c,h=new $e(16777215);l.color!==void 0&&h.setRGB(l.color[0],l.color[1],l.color[2],li);let u=l.range!==void 0?l.range:0;switch(l.type){case"directional":c=new $s(h),c.target.position.set(0,0,-1),c.add(c.target);break;case"point":c=new vn(h),c.distance=u;break;case"spot":c=new Cs(h),c.distance=u,l.spot=l.spot||{},l.spot.innerConeAngle=l.spot.innerConeAngle!==void 0?l.spot.innerConeAngle:0,l.spot.outerConeAngle=l.spot.outerConeAngle!==void 0?l.spot.outerConeAngle:Math.PI/4,c.angle=l.spot.outerConeAngle,c.penumbra=1-l.spot.innerConeAngle/l.spot.outerConeAngle,c.target.position.set(0,0,-1),c.add(c.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+l.type)}return c.position.set(0,0,0),ls(c,l),l.intensity!==void 0&&(c.intensity=l.intensity),c.name=t.createUniqueName(l.name||"light_"+e),s=Promise.resolve(c),t.cache.add(n,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],a=(r.extensions&&r.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(l){return n._getNodeRef(t.cache,a,l)})}},cd=class{constructor(){this.name=Ht.KHR_MATERIALS_UNLIT}getMaterialType(){return Xt}extendParams(e,t,n){let s=[];e.color=new $e(1,1,1),e.opacity=1;let r=t.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){let o=r.baseColorFactor;e.color.setRGB(o[0],o[1],o[2],li),e.opacity=o[3]}r.baseColorTexture!==void 0&&s.push(n.assignTexture(e,"map",r.baseColorTexture,tn))}return Promise.all(s)}},hd=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},ud=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatMap",n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"clearcoatRoughnessMap",n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(s.push(this.parser.assignTexture(t,"clearcoatNormalMap",n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let r=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Ae(r,r)}return Promise.all(s)}},dd=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.diffuseRoughness=n.diffuseRoughnessFactor!==void 0?n.diffuseRoughnessFactor:0,n.diffuseRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"diffuseRoughnessMap",n.diffuseRoughnessTexture)),Promise.all(s)}},fd=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_DISPERSION}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion!==void 0?n.dispersion:0),Promise.resolve()}},pd=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceMap",n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"iridescenceThicknessMap",n.iridescenceThicknessTexture)),Promise.all(s)}},md=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_SHEEN}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];if(t.sheenColor=new $e(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let r=n.sheenColorFactor;t.sheenColor.setRGB(r[0],r[1],r[2],li)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenColorMap",n.sheenColorTexture,tn)),n.sheenRoughnessTexture!==void 0&&s.push(this.parser.assignTexture(t,"sheenRoughnessMap",n.sheenRoughnessTexture)),Promise.all(s)}},gd=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&s.push(this.parser.assignTexture(t,"transmissionMap",n.transmissionTexture)),Promise.all(s)}},xd=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_VOLUME}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.thickness=n.thicknessFactor!==void 0?n.thicknessFactor:0,n.thicknessTexture!==void 0&&s.push(this.parser.assignTexture(t,"thicknessMap",n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let r=n.attenuationColor||[1,1,1];return t.attenuationColor=new $e().setRGB(r[0],r[1],r[2],li),Promise.all(s)}},vd=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_IOR}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);return n===null||(t.ior=n.ior!==void 0?n.ior:1.5,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},_d=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_SPECULAR}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];t.specularIntensity=n.specularFactor!==void 0?n.specularFactor:1,n.specularTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularIntensityMap",n.specularTexture));let r=n.specularColorFactor||[1,1,1];return t.specularColor=new $e().setRGB(r[0],r[1],r[2],li),n.specularColorTexture!==void 0&&s.push(this.parser.assignTexture(t,"specularColorMap",n.specularColorTexture,tn)),Promise.all(s)}},yd=class{constructor(e){this.parser=e,this.name=Ht.EXT_MATERIALS_BUMP}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return t.bumpScale=n.bumpFactor!==void 0?n.bumpFactor:1,n.bumpTexture!==void 0&&s.push(this.parser.assignTexture(t,"bumpMap",n.bumpTexture)),Promise.all(s)}},Md=class{constructor(e){this.parser=e,this.name=Ht.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return Nn(this.parser,e,this.name)!==null?$t:null}extendMaterialParams(e,t){let n=Nn(this.parser,e,this.name);if(n===null)return Promise.resolve();let s=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&s.push(this.parser.assignTexture(t,"anisotropyMap",n.anisotropyTexture)),Promise.all(s)}},Sd=class{constructor(e){this.parser=e,this.name=Ht.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,s=n.textures[e];if(!s.extensions||!s.extensions[this.name])return null;let r=s.extensions[this.name],o=t.options.ktx2Loader;if(!o){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,r.source,o)}},bd=class{constructor(e){this.parser=e,this.name=Ht.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},Ed=class{constructor(e){this.parser=e,this.name=Ht.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;let o=r.extensions[t],a=s.images[o.source],l=n.textureLoader;if(a.uri){let c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}},mh=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let s=n.extensions[this.name],r=this.parser.getDependency("buffer",s.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(a){let l=s.byteOffset||0,c=s.byteLength||0,h=s.count,u=s.byteStride,d=new Uint8Array(a,l,c);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(h,u,d,s.mode,s.filter).then(function(f){return f.buffer}):o.ready.then(function(){let f=new ArrayBuffer(h*u);return o.decodeGltfBuffer(new Uint8Array(f),h,u,d,s.mode,s.filter),f})})}else return null}},Td=class{constructor(e){this.name=Ht.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let s=t.meshes[n.mesh];for(let c of s.primitives)if(c.mode!==Ii.TRIANGLES&&c.mode!==Ii.TRIANGLE_STRIP&&c.mode!==Ii.TRIANGLE_FAN&&c.mode!==void 0)return null;let o=n.extensions[this.name].attributes,a=[],l={};for(let c in o)a.push(this.parser.getDependency("accessor",o[c]).then(h=>(l[c]=h,l[c])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(c=>{let h=c.pop(),u=h.isGroup?h.children:[h],d=c[0].count,f=[];for(let m of u){let S=new dt,g=new F,p=new gn,v=new F(1,1,1),y=new Ai(m.geometry,m.material,d);for(let A=0;A<d;A++)l.TRANSLATION&&g.fromBufferAttribute(l.TRANSLATION,A),l.ROTATION&&p.fromBufferAttribute(l.ROTATION,A),l.SCALE&&v.fromBufferAttribute(l.SCALE,A),y.setMatrixAt(A,S.compose(g,p,v));let M=null;for(let A in l)if(A==="_COLOR_0"){let R=l[A];y.instanceColor=new Ss(R.array,R.itemSize,R.normalized)}else if(A!=="TRANSLATION"&&A!=="ROTATION"&&A!=="SCALE"){if(M===null){let _=y.geometry;M=new Jt,M.name=_.name;for(let E in _.attributes)M.setAttribute(E,_.attributes[E]);for(let E in _.morphAttributes)M.morphAttributes[E]=_.morphAttributes[E];_.index!==null&&M.setIndex(_.index),M.morphTargetsRelative=_.morphTargetsRelative;for(let E of _.groups)M.addGroup(E.start,E.count,E.materialIndex);_.boundingBox!==null&&(M.boundingBox=_.boundingBox.clone()),_.boundingSphere!==null&&(M.boundingSphere=_.boundingSphere.clone()),M.drawRange.start=_.drawRange.start,M.drawRange.count=_.drawRange.count,M.userData=Object.assign({},_.userData),y.geometry=M}let R=l[A];M.setAttribute(A,new Ss(R.array,R.itemSize,R.normalized))}an.prototype.copy.call(y,m),this.parser.assignFinalMaterial(y),f.push(y)}return h.isGroup?(h.clear(),h.add(...f),h):f[0]}))}},ym="glTF",el=12,gm={JSON:1313821514,BIN:5130562},wd=class{constructor(e){this.name=Ht.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,el),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==ym)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let s=this.header.length-el,r=new DataView(e,el),o=0;for(;o<s;){let a=r.getUint32(o,!0);o+=4;let l=r.getUint32(o,!0);if(o+=4,l===gm.JSON){let c=new Uint8Array(e,el+o,a);this.content=n.decode(c)}else if(l===gm.BIN){let c=el+o;this.body=e.slice(c,c+a)}o+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},Ad=class{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=Ht.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,s=this.dracoLoader,r=e.extensions[this.name].bufferView,o=e.extensions[this.name].attributes,a={},l={},c={};for(let h in o){let u=Id[h]||h.toLowerCase();a[u]=o[h]}for(let h in e.attributes){let u=Id[h]||h.toLowerCase();if(o[h]!==void 0){let d=n.accessors[e.attributes[h]],f=bo[d.componentType];c[u]=f.name,l[u]=d.normalized===!0}}return t.getDependency("bufferView",r).then(function(h){return new Promise(function(u,d){s.decodeDracoFile(h,function(f){for(let m in f.attributes){let S=f.attributes[m],g=l[m];g!==void 0&&(S.normalized=g)}u(f)},a,c,li,d)})})}},Rd=class{constructor(){this.name=Ht.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let n=Math.cos(e.rotation),s=Math.sin(e.rotation);e.matrix.set(e.repeat.x*n,e.repeat.y*s,e.offset.x,-e.repeat.x*s,e.repeat.y*n,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},Cd=class{constructor(){this.name=Ht.KHR_MESH_QUANTIZATION}},gh=class extends es{constructor(e,t,n,s){super(e,t,n,s)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s*3+s;for(let o=0;o!==s;o++)t[o]=n[r+o];return t}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=a*2,c=a*3,h=s-t,u=(n-t)/h,d=u*u,f=d*u,m=e*c,S=m-c,g=-2*f+3*d,p=f-d,v=1-g,y=p-d+u;for(let M=0;M!==a;M++){let A=o[S+M+a],R=o[S+M+l]*h,_=o[m+M+a],E=o[m+M]*h;r[M]=v*A+y*R+g*_+p*E}return r}},dM=new gn,Pd=class extends gh{interpolate_(e,t,n,s){let r=super.interpolate_(e,t,n,s);return dM.fromArray(r).normalize().toArray(r),r}},Ii={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},bo={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},xm={9728:wn,9729:Bn,9984:xc,9985:po,9986:Mr,9987:Pi},vm={33071:Ti,33648:Kr,10497:Vn},rd={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Id={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},js={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},fM={CUBICSPLINE:void 0,LINEAR:lr,STEP:ar},od={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function pM(i){return i.DefaultMaterial===void 0&&(i.DefaultMaterial=new pn({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:ns})),i.DefaultMaterial}function br(i,e,t){for(let n in t.extensions)i[n]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[n]=t.extensions[n])}function ls(i,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(i.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function mM(i,e,t){let n=!1,s=!1,r=!1;for(let c=0,h=e.length;c<h;c++){let u=e[c];if(u.POSITION!==void 0&&(n=!0),u.NORMAL!==void 0&&(s=!0),u.COLOR_0!==void 0&&(r=!0),n&&s&&r)break}if(!n&&!s&&!r)return Promise.resolve(i);let o=[],a=[],l=[];for(let c=0,h=e.length;c<h;c++){let u=e[c];if(n){let d=u.POSITION!==void 0?t.getDependency("accessor",u.POSITION):i.attributes.position;o.push(d)}if(s){let d=u.NORMAL!==void 0?t.getDependency("accessor",u.NORMAL):i.attributes.normal;a.push(d)}if(r){let d=u.COLOR_0!==void 0?t.getDependency("accessor",u.COLOR_0):i.attributes.color;l.push(d)}}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l)]).then(function(c){let h=c[0],u=c[1],d=c[2];return n&&(i.morphAttributes.position=h),s&&(i.morphAttributes.normal=u),r&&(i.morphAttributes.color=d),i.morphTargetsRelative=!0,i})}function gM(i,e){if(i.updateMorphTargets(),e.weights!==void 0)for(let t=0,n=e.weights.length;t<n;t++)i.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){let t=e.extras.targetNames;if(i.morphTargetInfluences.length===t.length){i.morphTargetDictionary={};for(let n=0,s=t.length;n<s;n++)i.morphTargetDictionary[t[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function xM(i){let e,t=i.extensions&&i.extensions[Ht.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+ad(t.attributes):e=i.indices+":"+ad(i.attributes)+":"+i.mode,i.targets!==void 0)for(let n=0,s=i.targets.length;n<s;n++)e+=":"+ad(i.targets[n]);return e}function ad(i){let e="",t=Object.keys(i).sort();for(let n=0,s=t.length;n<s;n++)e+=t[n]+":"+i[t[n]]+";";return e}function Ld(i){switch(i){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function vM(i){return i.search(/\.jpe?g($|\?)/i)>0||i.search(/^data\:image\/jpeg/)===0?"image/jpeg":i.search(/\.webp($|\?)/i)>0||i.search(/^data\:image\/webp/)===0?"image/webp":i.search(/\.ktx2($|\?)/i)>0||i.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}var _M=new dt,Dd=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new uM,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,s=-1,r=!1,o=-1;if(typeof navigator<"u"&&typeof navigator.userAgent<"u"){let a=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(a)===!0;let l=a.match(/Version\/(\d+)/);s=n&&l?parseInt(l[1],10):-1,r=a.indexOf("Firefox")>-1,o=r?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&s<17||r&&o<98?(this.textureLoader=new ba(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)):(this.textureLoader=new Aa(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new ao(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType("arraybuffer"),(this.options.withCredentials||this.options.crossOrigin==="use-credentials")&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,s=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(o){let a={scene:o[0][s.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:s.asset,parser:n,userData:{}};return br(r,a,s),ls(a,s),Promise.all(n._invokeAll(function(l){return l.afterRoot&&l.afterRoot(a)})).then(function(){for(let l of a.scenes)l.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let s=0,r=t.length;s<r;s++){let o=t[s].joints;for(let a=0,l=o.length;a<l;a++)e[o[a]].isBone=!0}for(let s=0,r=e.length;s<r;s++){let o=e[s];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(n[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let s=n.clone(),r=(o,a)=>{let l=this.associations.get(o);l!=null&&this.associations.set(a,l);for(let[c,h]of o.children.entries())r(h,a.children[c])};return r(n,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let s=e(t[n]);if(s)return s}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let s=0;s<t.length;s++){let r=e(t[s]);r&&n.push(r)}return n}getDependency(e,t){let n=e+":"+t,s=this.cache.get(n);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(r){return r.loadNode&&r.loadNode(t)});break;case"mesh":s=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(n,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(r,o){return n.getDependency(e,o)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[Ht.KHR_BINARY_GLTF].body);let s=this.options;return new Promise(function(r,o){n.load(Is.resolveURL(t.uri,s.path),r,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(n){let s=t.byteLength||0,r=t.byteOffset||0;return n.slice(r,r+s)})}loadAccessor(e){let t=this,n=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){let o=rd[s.type],a=bo[s.componentType],l=s.normalized===!0,c=new a(s.count*o);return Promise.resolve(new Tn(c,o,l))}let r=[];return s.bufferView!==void 0?r.push(this.getDependency("bufferView",s.bufferView)):r.push(null),s.sparse!==void 0&&(r.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(r).then(function(o){let a=o[0],l=rd[s.type],c=bo[s.componentType],h=c.BYTES_PER_ELEMENT,u=h*l,d=s.byteOffset||0,f=s.bufferView!==void 0?n.bufferViews[s.bufferView].byteStride:void 0,m=s.normalized===!0,S,g;if(f&&f!==u){let p=Math.floor(d/f),v="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+p+":"+s.count,y=t.cache.get(v);y||(S=new c(a,p*f,s.count*f/h),y=new hr(S,f/h),t.cache.add(v,y)),g=new Vs(y,l,d%f/h,m)}else a===null?S=new c(s.count*l):S=new c(a,d,s.count*l),g=new Tn(S,l,m);if(s.sparse!==void 0){let p=rd.SCALAR,v=bo[s.sparse.indices.componentType],y=s.sparse.indices.byteOffset||0,M=s.sparse.values.byteOffset||0,A=new v(o[1],y,s.sparse.count*p),R=new c(o[2],M,s.sparse.count*l);a!==null&&(g=new Tn(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let _=0,E=A.length;_<E;_++){let D=A[_];if(g.setX(D,R[_*l]),l>=2&&g.setY(D,R[_*l+1]),l>=3&&g.setZ(D,R[_*l+2]),l>=4&&g.setW(D,R[_*l+3]),l>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=m}return g})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,o=t.images[r],a=this.textureLoader;if(o.uri){let l=n.manager.getHandler(o.uri);l!==null&&(a=l)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){let s=this,r=this.json,o=r.textures[e],a=r.images[t],l=(a.uri||a.bufferView)+":"+o.sampler;if(this.textureCache[l])return this.textureCache[l];let c=this.loadImageSource(t,n).then(function(h){h.flipY=!1,h.name=o.name||a.name||"",h.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(h.name=a.uri);let d=(r.samplers||{})[o.sampler]||{};return h.magFilter=xm[d.magFilter]||Bn,h.minFilter=xm[d.minFilter]||Pi,h.wrapS=vm[d.wrapS]||Vn,h.wrapT=vm[d.wrapT]||Vn,h.generateMipmaps=!h.isCompressedTexture&&h.minFilter!==wn&&h.minFilter!==Bn,s.associations.set(h,{textures:e}),h}).catch(function(){return null});return this.textureCache[l]=c,c}loadImageSource(e,t){let n=this,s=this.json,r=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(d=>d.clone());let o=s.images[e],a=self.URL||self.webkitURL,l=o.uri||"",c=!1,h;if(t.isKTX2Loader===!0&&o.bufferView!==void 0)h=n.getDependency("bufferView",o.bufferView).then(function(d){return new Promise(function(f,m){t.parse(d,f,m)})});else{if(o.bufferView!==void 0)l=n.getDependency("bufferView",o.bufferView).then(function(d){c=!0;let f=new Blob([d],{type:o.mimeType});return l=a.createObjectURL(f),l});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");h=Promise.resolve(l).then(function(d){return new Promise(function(f,m){let S=f;t.isImageBitmapLoader===!0&&(S=function(g){let p=new Wn(g);p.needsUpdate=!0,f(p)}),t.load(Is.resolveURL(d,r.path),S,void 0,m)})})}let u=h.then(function(d){return c===!0&&a.revokeObjectURL(l),ls(d,o),d.userData.mimeType=o.mimeType||vM(o.uri),d}).catch(function(d){throw console.error("THREE.GLTFLoader: Couldn't load texture",l),d});return this.sourceCache[e]=u,u}assignTexture(e,t,n,s){let r=this;return this.getDependency("texture",n.index).then(function(o){if(!o)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(o=o.clone(),o.channel=n.texCoord),r.extensions[Ht.KHR_TEXTURE_TRANSFORM]){let a=n.extensions!==void 0?n.extensions[Ht.KHR_TEXTURE_TRANSFORM]:void 0;if(a){let l=r.associations.get(o);o=r.extensions[Ht.KHR_TEXTURE_TRANSFORM].extendTexture(o,a),r.associations.set(o,l)}}return s!==void 0&&(o.colorSpace=s),e[t]=o,o})}assignFinalMaterial(e){let t=e.geometry,n=e.material,s=t.attributes.tangent===void 0,r=t.attributes.color!==void 0,o=t.attributes.normal===void 0;if(e.isPoints){let a="PointsMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new Ri,Qn.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,l.sizeAttenuation=!1,this.cache.add(a,l)),n=l}else if(e.isLine){let a="LineBasicMaterial:"+n.uuid,l=this.cache.get(a);l||(l=new no,Qn.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,this.cache.add(a,l)),n=l}if(s||r||o){let a="ClonedMaterial:"+n.uuid+":";s&&(a+="derivative-tangents:"),r&&(a+="vertex-colors:"),o&&(a+="flat-shading:");let l=this.cache.get(a);l||(l=n.clone(),r&&(l.vertexColors=!0),o&&(l.flatShading=!0),s&&(l.normalScale&&(l.normalScale.y*=-1),l.clearcoatNormalScale&&(l.clearcoatNormalScale.y*=-1)),this.cache.add(a,l),this.associations.set(l,this.associations.get(n))),n=l}e.material=n}getMaterialType(){return pn}loadMaterial(e){let t=this,n=this.json,s=this.extensions,r=n.materials[e],o,a={},l=r.extensions||{},c=[];if(l[Ht.KHR_MATERIALS_UNLIT]){let u=s[Ht.KHR_MATERIALS_UNLIT];o=u.getMaterialType(),c.push(u.extendParams(a,r,t))}else{let u=r.pbrMetallicRoughness||{};if(a.color=new $e(1,1,1),a.opacity=1,Array.isArray(u.baseColorFactor)){let d=u.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],li),a.opacity=d[3]}u.baseColorTexture!==void 0&&c.push(t.assignTexture(a,"map",u.baseColorTexture,tn)),a.metalness=u.metallicFactor!==void 0?u.metallicFactor:1,a.roughness=u.roughnessFactor!==void 0?u.roughnessFactor:1,u.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(a,"metalnessMap",u.metallicRoughnessTexture)),c.push(t.assignTexture(a,"roughnessMap",u.metallicRoughnessTexture))),o=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(e,a)})))}r.doubleSided===!0&&(a.side=_n);let h=r.alphaMode||od.OPAQUE;if(h===od.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,h===od.MASK&&(a.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&o!==Xt&&(c.push(t.assignTexture(a,"normalMap",r.normalTexture)),a.normalScale=new Ae(1,1),r.normalTexture.scale!==void 0)){let u=r.normalTexture.scale;a.normalScale.set(u,u)}if(r.occlusionTexture!==void 0&&o!==Xt&&(c.push(t.assignTexture(a,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&o!==Xt){let u=r.emissiveFactor;a.emissive=new $e().setRGB(u[0],u[1],u[2],li)}return r.emissiveTexture!==void 0&&o!==Xt&&c.push(t.assignTexture(a,"emissiveMap",r.emissiveTexture,tn)),Promise.all(c).then(function(){let u=new o(a);return r.name&&(u.name=r.name),ls(u,r),t.associations.set(u,{materials:e}),r.extensions&&br(s,u,r),u})}createUniqueName(e){let t=fn.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,n=this.extensions,s=this.primitiveCache;function r(a){return n[Ht.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,t).then(function(l){return _m(l,a,t)})}let o=[];for(let a=0,l=e.length;a<l;a++){let c=e[a],h=xM(c),u=s[h];if(u)o.push(u.promise);else{let d;c.extensions&&c.extensions[Ht.KHR_DRACO_MESH_COMPRESSION]?d=r(c):d=_m(new Jt,c,t),c.mode===Ii.TRIANGLE_STRIP?d=d.then(f=>sd(f,Va)):c.mode===Ii.TRIANGLE_FAN&&(d=d.then(f=>sd(f,go))),s[h]={primitive:c,promise:d},o.push(d)}}return Promise.all(o)}loadMesh(e){let t=this,n=this.json,s=this.extensions,r=n.meshes[e],o=r.primitives,a=[];for(let l=0,c=o.length;l<c;l++){let h=o[l].material===void 0?pM(this.cache):this.getDependency("material",o[l].material);a.push(h)}return a.push(t.loadGeometries(o)),Promise.all(a).then(async function(l){let c=l.slice(0,l.length-1),h=l[l.length-1],u=[];for(let f=0,m=h.length;f<m;f++){let S=h[f],g=o[f],p,v=c[f];if(g.mode===Ii.TRIANGLES||g.mode===Ii.TRIANGLE_STRIP||g.mode===Ii.TRIANGLE_FAN||g.mode===void 0){let y=r.isSkinnedMesh===!0,M=S.hasAttribute("skinIndex")&&S.hasAttribute("skinWeight");y&&M===!1&&console.warn("THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled."),p=y&&M?new na(S,v):new xe(S,v),p.isSkinnedMesh===!0&&p.normalizeSkinWeights()}else if(g.mode===Ii.LINES)p=new sa(S,v);else if(g.mode===Ii.LINE_STRIP)p=new ur(S,v);else if(g.mode===Ii.LINE_LOOP)p=new ra(S,v);else if(g.mode===Ii.POINTS)p=new Hi(S,v);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(p.geometry.morphAttributes).length>0&&gM(p,r),p.name=t.createUniqueName(r.name||"mesh_"+e),ls(p,r),g.extensions&&br(s,p,g),t.assignFinalMaterial(p),u.push(p)}for(let f=0,m=u.length;f<m;f++)t.associations.set(u[f],{meshes:e,primitives:f});if(u.length===1)return r.extensions&&br(s,u[0],r),u[0];let d=new ut;r.extensions&&br(s,d,r),t.associations.set(d,{meshes:e});for(let f=0,m=u.length;f<m;f++)d.add(u[f]);return d})}loadCamera(e){let t,n=this.json.cameras[e],s=n[n.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?t=new Gn(nh.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):n.type==="orthographic"&&(t=new Ps(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),ls(t,n),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],n=[];for(let s=0,r=t.joints.length;s<r;s++)n.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",t.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(s){let r=s.pop(),o=s,a=[],l=[];for(let c=0,h=o.length;c<h;c++){let u=o[c];if(u){a.push(u);let d=new dt;r!==null&&d.fromArray(r.array,c*16),l.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[c])}return new ia(a,l)})}loadAnimation(e){let t=this.json,n=this,s=t.animations[e],r=s.name?s.name:"animation_"+e,o=[],a=[],l=[],c=[],h=[];for(let u=0,d=s.channels.length;u<d;u++){let f=s.channels[u],m=s.samplers[f.sampler],S=f.target,g=S.node,p=s.parameters!==void 0?s.parameters[m.input]:m.input,v=s.parameters!==void 0?s.parameters[m.output]:m.output;S.node!==void 0&&(o.push(this.getDependency("node",g)),a.push(this.getDependency("accessor",p)),l.push(this.getDependency("accessor",v)),c.push(m),h.push(S))}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l),Promise.all(c),Promise.all(h)]).then(function(u){let d=u[0],f=u[1],m=u[2],S=u[3],g=u[4],p=[];for(let y=0,M=d.length;y<M;y++){let A=d[y],R=f[y],_=m[y],E=S[y],D=g[y];if(A===void 0)continue;A.updateMatrix&&A.updateMatrix();let w=n._createAnimationTracks(A,R,_,E,D);if(w)for(let B=0;B<w.length;B++)p.push(w[B])}let v=new Sa(r,void 0,p);return ls(v,s),v})}createNodeMesh(e){let t=this.json,n=this,s=t.nodes[e];return s.mesh===void 0?null:n.getDependency("mesh",s.mesh).then(function(r){let o=n._getNodeRef(n.meshCache,s.mesh,r);return s.weights!==void 0&&o.traverse(function(a){if(a.isMesh)for(let l=0,c=s.weights.length;l<c;l++)a.morphTargetInfluences[l]=s.weights[l]}),o})}loadNode(e){let t=this.json,n=this,s=t.nodes[e],r=n._loadNodeShallow(e),o=[],a=s.children||[];for(let c=0,h=a.length;c<h;c++)o.push(n.getDependency("node",a[c]));let l=s.skin===void 0?Promise.resolve(null):n.getDependency("skin",s.skin);return Promise.all([r,Promise.all(o),l]).then(function(c){let h=c[0],u=c[1],d=c[2];d!==null&&h.traverse(function(f){f.isSkinnedMesh&&f.bind(d,_M)});for(let f=0,m=u.length;f<m;f++)h.add(u[f]);if(h.userData.pivot!==void 0&&u.length>0){let f=h.userData.pivot,m=u[0];h.pivot=new F().fromArray(f),h.position.x-=f[0],h.position.y-=f[1],h.position.z-=f[2],m.position.set(0,0,0),delete h.userData.pivot}return h})}_loadNodeShallow(e){let t=this.json,n=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let r=t.nodes[e],o=r.name?s.createUniqueName(r.name):"",a=[],l=s._invokeOne(function(c){return c.createNodeMesh&&c.createNodeMesh(e)});return l&&a.push(l),r.camera!==void 0&&a.push(s.getDependency("camera",r.camera).then(function(c){return s._getNodeRef(s.cameraCache,r.camera,c)})),s._invokeAll(function(c){return c.createNodeAttachment&&c.createNodeAttachment(e)}).forEach(function(c){a.push(c)}),this.nodeCache[e]=Promise.all(a).then(function(c){let h;if(r.isBone===!0?h=new to:c.length>1?h=new ut:c.length===1?h=c[0]:h=new an,h!==c[0])for(let u=0,d=c.length;u<d;u++)h.add(c[u]);if(r.name&&(h.userData.name=r.name,h.name=o),ls(h,r),r.extensions&&br(n,h,r),r.matrix!==void 0){let u=new dt;u.fromArray(r.matrix),h.applyMatrix4(u)}else r.translation!==void 0&&h.position.fromArray(r.translation),r.rotation!==void 0&&h.quaternion.fromArray(r.rotation),r.scale!==void 0&&h.scale.fromArray(r.scale);if(!s.associations.has(h))s.associations.set(h,{});else if(r.mesh!==void 0&&s.meshCache.refs[r.mesh]>1){let u=s.associations.get(h);s.associations.set(h,{...u})}return s.associations.get(h).nodes=e,h}),this.nodeCache[e]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],s=this,r=new ut;n.name&&(r.name=s.createUniqueName(n.name)),ls(r,n),n.extensions&&br(t,r,n);let o=n.nodes||[],a=[];for(let l=0,c=o.length;l<c;l++)a.push(s.getDependency("node",o[l]));return Promise.all(a).then(function(l){for(let h=0,u=l.length;h<u;h++){let d=l[h];d.parent!==null?r.add(pm(d)):r.add(d)}let c=h=>{let u=new Map;for(let[d,f]of s.associations)(d instanceof Qn||d instanceof Wn)&&u.set(d,f);return h.traverse(d=>{let f=s.associations.get(d);f!=null&&u.set(d,f)}),u};return s.associations=c(r),r})}_createAnimationTracks(e,t,n,s,r){let o=[],a=e.name?e.name:e.uuid,l=[];function c(f){f.morphTargetInfluences&&l.push(f.name?f.name:f.uuid)}js[r.path]===js.weights?(c(e),e.isGroup&&e.children.forEach(c)):l.push(a);let h;switch(js[r.path]){case js.weights:h=ws;break;case js.rotation:h=As;break;case js.translation:case js.scale:h=Ys;break;default:switch(n.itemSize){case 1:h=ws;break;case 2:case 3:default:h=Ys;break}break}let u=s.interpolation!==void 0?fM[s.interpolation]:lr,d=this._getArrayFromAccessor(n);for(let f=0,m=l.length;f<m;f++){let S=new h(l[f]+"."+js[r.path],t.array,d,u);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(S),o.push(S)}return o}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let n=Ld(t.constructor),s=new Float32Array(t.length);for(let r=0,o=t.length;r<o;r++)s[r]=t[r]*n;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(n){let s=this instanceof As?Pd:gh;return new s(this.times,this.values,this.getValueSize()/3,n)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function yM(i,e,t){let n=e.attributes,s=new jn;if(n.POSITION!==void 0){let a=t.json.accessors[n.POSITION],l=a.min,c=a.max;if(l!==void 0&&c!==void 0){if(s.set(new F(l[0],l[1],l[2]),new F(c[0],c[1],c[2])),a.normalized){let h=Ld(bo[a.componentType]);s.min.multiplyScalar(h),s.max.multiplyScalar(h)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let r=e.targets;if(r!==void 0){let a=new F,l=new F;for(let c=0,h=r.length;c<h;c++){let u=r[c];if(u.POSITION!==void 0){let d=t.json.accessors[u.POSITION],f=d.min,m=d.max;if(f!==void 0&&m!==void 0){if(l.setX(Math.max(Math.abs(f[0]),Math.abs(m[0]))),l.setY(Math.max(Math.abs(f[1]),Math.abs(m[1]))),l.setZ(Math.max(Math.abs(f[2]),Math.abs(m[2]))),d.normalized){let S=Ld(bo[d.componentType]);l.multiplyScalar(S)}a.max(l)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(a)}i.boundingBox=s;let o=new di;s.getCenter(o.center),o.radius=s.min.distanceTo(s.max)/2,i.boundingSphere=o}function _m(i,e,t){let n=e.attributes,s=[];function r(o,a){return t.getDependency("accessor",o).then(function(l){i.setAttribute(a,l)})}for(let o in n){let a=Id[o]||o.toLowerCase();a in i.attributes||s.push(r(n[o],a))}if(e.indices!==void 0&&!i.index){let o=t.getDependency("accessor",e.indices).then(function(a){i.setIndex(a)});s.push(o)}return Nt.workingColorSpace!==li&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${Nt.workingColorSpace}" not supported.`),ls(i,e),yM(i,e,t),Promise.all(s).then(function(){return e.targets!==void 0?mM(i,e.targets,t):i})}var MM="https://api.polyhaven.com",xh=new Map,SM=i=>(xh.has(i)||xh.set(i,fetch(i).then(e=>{if(!e.ok)throw new Error("HTTP "+e.status);return e.json()}).catch(e=>{throw xh.delete(i),e})),xh.get(i));async function Mm(i,e,t="1k"){let n=await SM(MM+"/files/"+e),s=n.gltf&&(n.gltf[t]||n.gltf["1k"]||n.gltf["2k"]||Object.values(n.gltf)[0]),r=s&&s.gltf;if(!r)throw new Error("no model file");let o=await(await fetch(r.url)).json(),a=r.include||{},l=u=>u&&a[u]&&a[u].url||u;(o.buffers||[]).forEach(u=>{u.uri&&(u.uri=l(u.uri))}),(o.images||[]).forEach(u=>{u.uri&&(u.uri=l(u.uri))});let h=(await new Promise((u,d)=>i.parse(JSON.stringify(o),"",u,d))).scene;return h.traverse(u=>{u.isMesh&&u.material&&(Array.isArray(u.material)?u.material:[u.material]).forEach(d=>{d.map&&(d.map.anisotropy=8)})}),h}var Zt=(i,e)=>i+Math.random()*(e-i);function mn(i,e){let t=document.createElement("canvas");return t.width=i,t.height=e,t}function hn(i,e,t=!0){let n=new vi(i);return t&&(n.colorSpace=tn),n.anisotropy=8,e&&(n.wrapS=n.wrapT=Vn,n.repeat.set(e[0],e[1])),n}function Tr(i,e,t,n){let s=i.getImageData(0,0,e,t),r=s.data;for(let o=0;o<r.length;o+=4){let a=(Math.random()-.5)*n;r[o]+=a,r[o+1]+=a,r[o+2]+=a}i.putImageData(s,0,0)}var nn=i=>new pn(i),wr=.775,bM=-2.1,Eo=6,Li=3,Er=4.5,To=-.25,Bt={x:-2.25,y:1.62,z:-2.5,w:1.3,h:1.4};function Sm(i,{mobile:e}){let t=[],n={},s=(ne,Pe,Be,Ue,pt,yt,bt,yn=i)=>{let sn=new xe(new xt(ne,Pe,Be),Ue);return sn.position.set(pt,yt,bt),yn.add(sn),sn},r=(ne,Pe,Be,Ue,pt,yt,bt,yn=i,sn=24)=>{let H=new xe(new Lt(ne,Pe,Be,sn),Ue);return H.position.set(pt,yt,bt),yn.add(H),H},o=(()=>{let ne=mn(64,64),Pe=ne.getContext("2d"),Be=Pe.createRadialGradient(32,32,2,32,32,32);return Be.addColorStop(0,"rgba(0,0,0,.65)"),Be.addColorStop(1,"rgba(0,0,0,0)"),Pe.fillStyle=Be,Pe.fillRect(0,0,64,64),hn(ne)})(),a=new Xt({map:o,transparent:!0,depthWrite:!1,fog:!1}),l=(ne,Pe,Be,Ue,pt=.003)=>{let yt=new xe(new qt(Be,Ue),a);yt.rotation.x=-Math.PI/2,yt.position.set(ne,pt,Pe),yt.userData.noCast=!0,i.add(yt)},c=mn(1024,1024),h=mn(1024,1024);{let ne=c.getContext("2d");ne.fillStyle="#3d3f44",ne.fillRect(0,0,1024,1024);for(let Be=0;Be<900;Be++){let Ue=Zt(0,1024),pt=Zt(0,1024),yt=Zt(20,120),bt=ne.createRadialGradient(Ue,pt,0,Ue,pt,yt),yn=Zt(-1,1);bt.addColorStop(0,yn>0?"rgba(255,255,255,.025)":"rgba(0,0,0,.035)"),bt.addColorStop(1,"rgba(0,0,0,0)"),ne.fillStyle=bt,ne.fillRect(Ue-yt,pt-yt,yt*2,yt*2)}Tr(ne,1024,1024,7);let Pe=h.getContext("2d");Pe.fillStyle="#bdbdbd",Pe.fillRect(0,0,1024,1024),Tr(Pe,1024,1024,70)}n.wall=nn({map:hn(c,[2,1]),roughnessMap:hn(h,[2,1],!1),roughness:.92,bumpMap:hn(h,[2,1],!1),bumpScale:.25});let u=mn(1024,1024),d=mn(1024,1024);{let ne=u.getContext("2d"),Pe=d.getContext("2d"),Be=1024/8;for(let Ue=0;Ue<8;Ue++){let pt=-Zt(0,400);for(;pt<1024;){let yt=Zt(300,700),bt=[Zt(88,118),Zt(58,78),Zt(36,50)];ne.fillStyle=`rgb(${bt[0]|0},${bt[1]|0},${bt[2]|0})`,ne.fillRect(pt,Ue*Be,yt,Be);for(let yn=0;yn<26;yn++){ne.strokeStyle=`rgba(${Zt(30,60)|0},${Zt(18,35)|0},10,${Zt(.08,.3)})`,ne.lineWidth=Zt(.6,2.2),ne.beginPath();let sn=Ue*Be+Zt(0,Be);ne.moveTo(pt,sn);for(let H=pt;H<=pt+yt;H+=40)sn+=Zt(-1.5,1.5),ne.lineTo(H,sn);ne.stroke()}Math.random()<.35&&(ne.fillStyle="rgba(40,22,10,.35)",ne.beginPath(),ne.ellipse(pt+Zt(40,yt-40),Ue*Be+Zt(20,Be-20),Zt(4,9),Zt(2,5),0,0,7),ne.fill()),Pe.fillStyle=`rgb(${Zt(90,150)|0},${Zt(90,150)|0},${Zt(90,150)|0})`,Pe.fillRect(pt,Ue*Be,yt,Be),ne.fillStyle="rgba(10,6,3,.85)",ne.fillRect(pt,Ue*Be,2,Be),Pe.fillStyle="#fff",Pe.fillRect(pt,Ue*Be,2,Be),pt+=yt}ne.fillStyle="rgba(10,6,3,.85)",ne.fillRect(0,Ue*Be,1024,2),Pe.fillStyle="#fff",Pe.fillRect(0,Ue*Be,1024,2)}Tr(ne,1024,1024,10),Tr(Pe,1024,1024,40)}let f=hn(u,[2.2,1.6]);n.carp=nn({map:f,roughnessMap:hn(d,[2.2,1.6],!1),roughness:.75,bumpMap:hn(d,[2.2,1.6],!1),bumpScale:-.6,envMapIntensity:1.2});let m=mn(512,256);{let ne=m.getContext("2d");ne.fillStyle="#5a3a24",ne.fillRect(0,0,512,256);for(let Pe=0;Pe<70;Pe++){ne.strokeStyle=`rgba(${Zt(20,40)|0},${Zt(10,20)|0},5,${Zt(.15,.45)})`,ne.lineWidth=Zt(1,3),ne.beginPath();let Be=Zt(0,256);ne.moveTo(0,Be);for(let Ue=0;Ue<=512;Ue+=32)Be+=Zt(-2,2),ne.lineTo(Ue,Be);ne.stroke()}Tr(ne,512,256,12)}let S=hn(m);n.wood=nn({map:S,bumpMap:S,bumpScale:.6,roughness:.5}),n.beige=new $t({color:14274486,roughness:.5,clearcoat:.25,clearcoatRoughness:.5}),n.beigeDark=nn({color:12168853,roughness:.6}),n.black=nn({color:1447446,roughness:.45}),n.metal=nn({color:10133672,metalness:.9,roughness:.3});let g=new xe(new qt(Eo,Er),n.carp);g.rotation.x=-Math.PI/2,g.position.set(0,0,To),i.add(g);let p=new xe(new qt(Eo,Er),nn({color:14210252,roughness:.95}));p.rotation.x=Math.PI/2,p.position.set(0,Li,To),i.add(p);let v=new xe(new qt(Er,Li),n.wall);v.rotation.y=-Math.PI/2,v.position.set(3,Li/2,To),i.add(v);let y=new xe(new qt(Eo,Li),n.wall);y.rotation.y=Math.PI,y.position.set(0,Li/2,2),i.add(y),[g,p,v,y].forEach(ne=>{ne.receiveShadow=!0,ne.userData.noCast=!0});let M=nn({color:15131352,roughness:.5}),A=-2.5,R=Bt.x-Bt.w/2,_=Bt.x+Bt.w/2,E=Bt.y-Bt.h/2,D=Bt.y+Bt.h/2;[[Eo,E,0,E/2],[Eo,Li-D,0,(Li+D)/2],[R+3,Bt.h,(R-3)/2,Bt.y],[3-_,Bt.h,(3+_)/2,Bt.y]].forEach(([ne,Pe,Be,Ue])=>{let pt=s(ne,Pe,.1,n.wall,Be,Ue,A-.05);pt.castShadow=pt.receiveShadow=!0}),[[Bt.w+.1,.06,.12,Bt.x,E,A],[Bt.w+.1,.06,.12,Bt.x,D,A],[.06,Bt.h,.12,R,Bt.y,A],[.06,Bt.h,.12,_,Bt.y,A],[Bt.w,.035,.05,Bt.x,Bt.y-Bt.h*.18,A+.02]].forEach(ne=>s(...ne.slice(0,3),M,...ne.slice(3))),s(Bt.w+.2,.03,.2,M,Bt.x,E-.02,A+.1);let w=nn({color:13617336,roughness:.6});s(Eo,.1,.02,w,0,.05,-2.49).userData.noCast=!0,s(.02,.1,Er,w,2.99,.05,To).userData.noCast=!0;let B=nn({color:14999764,roughness:.55,side:_n}),I=new ut;I.position.set(Bt.x,D-.02,A+.06),i.add(I);for(let ne=0;ne<18;ne++){let Pe=s(Bt.w-.05,.005,.045,B,0,-.04-ne*.074,0,I);Pe.rotation.x=.9,Pe.userData.action="blinds"}s(Bt.w,.04,.06,M,Bt.x,D-.01,A+.06).userData.action="blinds";let G=new xe(new qt(Bt.w,Bt.h),new $t({color:16777215,roughness:.02,metalness:0,transparent:!0,opacity:.035,envMapIntensity:.12,depthWrite:!1}));G.position.set(Bt.x,Bt.y,A+.005),G.userData={noCast:!0,action:"window"},i.add(G),t.push(G),t.push(I);let O={w:Er,h:Li,cw:e?1536:2048,ch:e?1024:1365},X=mn(O.cw,O.ch),ee=mn(O.cw/2,O.ch/2);EM(X,ee);let Z=hn(X),_e=new xe(new qt(Er,Li),nn({map:Z,roughness:.92,bumpMap:hn(ee,null,!1),bumpScale:2.2}));_e.rotation.y=Math.PI/2,_e.position.set(-3,Li/2,To),_e.receiveShadow=!0,_e.userData.noCast=!0,i.add(_e);let re=mn(O.cw,O.ch),ve=hn(re),me=new xe(new qt(Er,Li),new $t({map:ve,emissiveMap:ve,emissive:16777215,emissiveIntensity:.2,transparent:!0,roughness:.38,clearcoat:.6,clearcoatRoughness:.25,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2}));me.rotation.y=Math.PI/2,me.position.set(-2.995,Li/2,To),me.receiveShadow=!0,me.userData={noCast:!0,action:"wall"},i.add(me);let ye=wr,Fe=bM;s(1.9,.035,.8,n.wood,0,ye-.0175,Fe),[[-.9,-.36],[.9,-.36],[-.9,.36],[.9,.36]].forEach(([ne,Pe])=>s(.05,ye-.035,.05,n.wood,ne,(ye-.035)/2,Fe+Pe)),s(.45,.5,.72,n.wood,-.67,.5,Fe),s(.4,.2,.01,n.wood,-.67,.38,Fe+.365),s(.12,.015,.02,n.metal,-.67,.42,Fe+.375);let pe=new ut;pe.position.set(-.67,.62,Fe+.365),i.add(pe),s(.4,.2,.01,n.wood,0,0,0,pe),s(.12,.015,.02,n.metal,0,.04,.01,pe);let we=nn({color:2759698,roughness:.9});s(.38,.008,.62,we,0,-.085,-.31,pe),s(.008,.15,.62,we,-.186,-.015,-.31,pe),s(.008,.15,.62,we,.186,-.015,-.31,pe),s(.38,.15,.008,we,0,-.015,-.62,pe),pe.traverse(ne=>ne.userData.action="drawer"),t.push(pe),l(0,Fe,2.4,1.3);let Ie=new ut;Ie.position.set(0,ye,-2.18),i.add(Ie),r(.13,.15,.02,n.beige,0,.01,0,Ie,32),s(.1,.05,.1,n.beige,0,.04,0,Ie),s(.47,.41,.09,n.beige,0,.27,.175,Ie);let Xe=new xt(.43,.37,.34);{let ne=Xe.attributes.position;for(let Pe=0;Pe<ne.count;Pe++)ne.getZ(Pe)<0&&(ne.setX(Pe,ne.getX(Pe)*.62),ne.setY(Pe,ne.getY(Pe)*.64+.02));Xe.computeVertexNormals()}let Ce=new xe(Xe,n.beige);Ce.position.set(0,.26,-.04),Ie.add(Ce);for(let ne=0;ne<8;ne++)s(.2,.006,.004,n.beigeDark,0,.37,-.05-ne*.018,Ie).rotation.x=-.2;let Oe=nn({color:4867645,roughness:.7});s(.39,.02,.01,Oe,0,.418,.222,Ie),s(.39,.02,.01,Oe,0,.122,.222,Ie),s(.02,.3,.01,Oe,-.185,.27,.222,Ie),s(.02,.3,.01,Oe,.185,.27,.222,Ie);let st=.35,qe=.265,it=new qt(st,qe,24,18);{let ne=it.attributes.position;for(let Pe=0;Pe<ne.count;Pe++){let Be=ne.getX(Pe)/(st/2),Ue=ne.getY(Pe)/(qe/2);ne.setZ(Pe,.012*(1-Be*Be*.6)*(1-Ue*Ue*.6))}it.computeVertexNormals()}let de=mn(640,480),Y=hn(de),K=new xe(it,new Xt({map:Y}));K.position.set(0,.27,.214),Ie.add(K);let x=new xe(it,new $t({color:1053720,roughness:.04,envMapIntensity:1.6,transparent:!0,opacity:.2,clearcoat:1}));x.position.set(0,.27,.216),x.userData.noCast=!0,Ie.add(x);let Me=mn(256,48);{let ne=Me.getContext("2d");ne.fillStyle="#d9cfb6",ne.fillRect(0,0,256,48),ne.fillStyle="#6b6455",ne.font='bold 30px "Arial Black",Arial',ne.fillText("n0ise",8,36),ne.font="14px Arial",ne.fillText('SyncView 17"',140,32)}let Te=new xe(new qt(.12,.0225),nn({map:hn(Me),roughness:.6}));Te.position.set(-.1,.095,.2205),Ie.add(Te),s(.025,.018,.01,n.beigeDark,.17,.095,.222,Ie);let Ke=new Xt({color:3348992}),He=new xe(new xn(.0045,10,10),Ke);He.position.set(.135,.095,.222),Ie.add(He);let Ze=mn(64,64);{let ne=Ze.getContext("2d");ne.fillStyle="#ffe96b",ne.fillRect(0,0,64,64),ne.fillStyle="#334",ne.font="bold 14px Comic Sans MS, cursive",ne.fillText("brb",14,28),ne.fillText("\u263A",24,50)}let ft=new xe(new qt(.055,.055),nn({map:hn(Ze),roughness:.9,side:_n}));ft.position.set(.215,.39,.2215),ft.rotation.z=-.15,Ie.add(ft),Ie.traverse(ne=>ne.userData.action="monitor"),t.push(Ie);let tt=new F;Ie.updateMatrixWorld(!0),K.getWorldPosition(tt),tt.z+=.012;let V=new vn(10471679,0,2.6,2);V.position.copy(tt).add(new F(0,0,.25)),i.add(V);let _t=new ut;_t.position.set(0,ye,-1.84),i.add(_t),s(.42,.02,.15,n.beige,0,.01,0,_t).rotation.x=.06;let nt=new Ai(new xt(.021,.01,.021),nn({color:15261900,roughness:.6}),90);{let ne=new dt,Pe=0;for(let Be=0;Be<5;Be++)for(let Ue=0;Ue<18;Ue++)ne.makeTranslation(-.19+Ue*.0225,.025-Be*.0013,-.045+Be*.024),nt.setMatrixAt(Pe++,ne)}_t.add(nt),_t.traverse(ne=>ne.userData.action="keyboard"),t.push(_t),s(.26,.003,.21,nn({color:1710666,roughness:1}),.36,ye+.0015,-1.86);let ct=new xe(new xn(.03,16,12),n.beige);ct.scale.set(1,.55,1.6),ct.position.set(.36,ye+.012,-1.86),i.add(ct),s(.2,.46,.46,n.beige,.62,.23,-2.15),l(.62,-2.15,.6,.7),[.38,.33].forEach(ne=>s(.16,.035,.01,n.beigeDark,.62,ne,-1.917)),s(.1,.008,.01,n.black,.62,.27,-1.917);let De=new xe(new xn(.005,8,8),new Xt({color:3407718}));De.position.set(.68,.12,-1.917),i.add(De),[-.36,.36].forEach(ne=>{s(.1,.17,.11,n.beige,ne,ye+.085,-2.1);let Pe=r(.03,.03,.01,n.black,ne,ye+.1,-2.044);Pe.rotation.x=Math.PI/2;let Be=r(.014,.014,.01,n.black,ne,ye+.035,-2.044,i,16);Be.rotation.x=Math.PI/2}),i.add(new xe(new mr(new qs([new F(0,ye+.12,-2.36),new F(.1,ye+.02,-2.46),new F(.4,ye-.02,-2.48),new F(.55,.4,-2.45),new F(.62,.2,-2.38)]),40,.006,6),n.black));let Tt=new $t({color:9048096,metalness:.5,roughness:.3,clearcoat:.6}),We=new ut;We.position.set(-.72,ye,-2.22),i.add(We),r(.07,.08,.02,Tt,0,.01,0,We),r(.008,.008,.32,n.metal,0,.17,.03,We,8).rotation.x=.2;let rt=r(.008,.008,.26,n.metal,.06,.38,.12,We,8);rt.rotation.z=-1,rt.rotation.x=.3;let U=new xe(new bs(.08,.13,24,1,!0),new pn({color:9048096,metalness:.6,roughness:.35,side:_n}));U.position.set(.17,.42,.18),U.rotation.set(.35,0,.7),We.add(U),U.userData.noCast=!0;let T=new Xt({color:16769704});T.color.multiplyScalar(3);let le=new xe(new xn(.025,12,12),T);le.position.set(.16,.4,.18),We.add(le),le.userData.noCast=!0;let Ee=new Cs(16756838,9,4.5,.75,.55,2);Ee.position.set(-.56,ye+.39,-2.04),Ee.target.position.set(-.2,ye,-1.85),i.add(Ee,Ee.target),Ee.castShadow=!0,Ee.shadow.mapSize.set(e?512:1024,e?512:1024),Ee.shadow.bias=-5e-4,Ee.shadow.normalBias=.02,Ee.shadow.camera.near=.05,Ee.shadow.radius=4;let Se=new vn(16751189,.6,3,2);Se.position.set(-.55,ye+.5,-2),i.add(Se),We.traverse(ne=>ne.userData.action="lamp"),t.push(We);let Le=new ut;Le.position.set(.76,ye,-2.3),i.add(Le);let q=nn({color:12172484,metalness:1,roughness:.2});r(.035,.06,.09,q,0,.045,0,Le),r(.02,.034,.05,q,0,.3,0,Le);let W=new xe(new Lt(.034,.05,.2,24,1,!0),new Xt({color:6950746,transparent:!0,opacity:.55,side:_n}));W.position.y=.19,W.userData.noCast=!0,Le.add(W);let k=new Xt({color:new $e(16734762).multiplyScalar(1.8)}),j=[0,1,2,3].map(ne=>{let Pe=new xe(new xn(.016+ne*.003,14,12),k);return Le.add(Pe),Pe.userData={ph:ne*1.7,sp:.25+ne*.07,noCast:!0},Pe}),N=new vn(16726650,.9,2.2,2);N.position.set(.76,ye+.2,-2.15),i.add(N);let Q=new ut;Q.position.set(.56,ye,-1.86),i.add(Q);{let ne=new $t({color:1381653,roughness:.25,clearcoat:.8});r(.035,.032,.09,ne,0,.045,0,Q);let Pe=new xe(new Es(.025,.007,8,16,Math.PI),ne);Pe.position.set(.035,.05,0),Pe.rotation.z=-Math.PI/2,Q.add(Pe);let Be=r(.031,.031,.002,new $t({color:1707269,roughness:.05,clearcoat:1}),0,.075,0,Q);Be.userData.noCast=!0}for(let ne=0;ne<9;ne++)r(.06,.06,.0025,nn({color:ne%3?13620960:15263999,metalness:.8,roughness:.15}),-.42,ye+.002+ne*.0028,-2.28,i,32);r(.006,.006,.1,n.black,-.42,ye+.05,-2.28,i,8),[0,1,2].forEach(ne=>{let Pe=s(.14,.012,.125,nn({color:[1928090,11545178,14211288][ne],roughness:.5}),-.28,ye+.006+ne*.012,-1.9);Pe.rotation.y=.2+ne*.15}),s(.3,.08,.18,nn({color:1381658,roughness:.4}),-.15,.04,-2.25),s(.28,.03,.2,nn({color:1118481,roughness:.5}),-.15,.095,-2.25);let J=new ut;J.position.set(.25,0,-1.2),J.rotation.y=-.35,i.add(J);let b=nn({color:1776934,roughness:.95});r(.24,.24,.07,b,0,.48,0,J,28),r(.025,.025,.38,n.metal,0,.25,0,J,10);for(let ne=0;ne<5;ne++){let Pe=s(.3,.025,.04,n.black,0,.05,0,J);Pe.rotation.y=ne*Math.PI*2/5,Pe.translateX(.15)}let L=s(.42,.5,.06,b,0,.85,.22,J);L.rotation.x=-.12,s(.04,.3,.03,n.metal,0,.6,.24,J),l(.25,-1.2,.8,.8),J.traverse(ne=>{ne.userData.action="chair"}),t.push(J),s(.24,.025,1.3,n.wood,2.87,1.3,-1.2),s(.24,.025,1.3,n.wood,2.87,1.72,-1.2);{let ne=new Ai(new xt(.12,.125,.011),nn({roughness:.4}),56),Pe=new dt,Be=new $e;for(let Ue=0;Ue<56;Ue++){let pt=Ue<30?0:1,yt=pt?Ue-30:Ue;Pe.makeTranslation(2.88,(pt?1.733:1.313)+.0625,-1.8+yt*.0125+(pt?.15:0)),ne.setMatrixAt(Ue,Pe),Be.setHSL(Math.random(),.6,Zt(.25,.6)),ne.setColorAt(Ue,Be)}i.add(ne)}let z=mn(512,512);{let ne=z.getContext("2d");ne.fillStyle="#cfc6b4",ne.fillRect(0,0,512,512),["#2c2a28","#8a6a4a","#2c2a28"].forEach((Pe,Be)=>{ne.strokeStyle=Pe,ne.lineWidth=[10,4,10][Be],ne.beginPath(),ne.arc(256,256,226-Be*14,0,7),ne.stroke()});for(let Pe=0;Pe<6;Pe++)ne.strokeStyle=Pe%2?"#8a6a4a":"#2c2a28",ne.lineWidth=6,ne.beginPath(),ne.arc(256,256,120-Pe*16,0,7),ne.stroke();for(let Pe=0;Pe<512;Pe+=3)ne.fillStyle=`rgba(0,0,0,${.04+Math.random()*.05})`,ne.fillRect(0,Pe,512,1);Tr(ne,512,512,26)}let ce=hn(z),he=new xe(new Qi(1.1,64),nn({map:ce,bumpMap:ce,bumpScale:1,roughness:1}));he.rotation.x=-Math.PI/2,he.position.set(.3,.004,-.8),he.receiveShadow=!0,he.userData.noCast=!0,i.add(he);let Re=[{w:.6,h:.85,pos:[-1.32,1.9,-2.485],ry:0,rz:.03},{w:.62,h:.88,pos:[1.36,1.86,-2.485],ry:0,rz:-.025},{w:.7,h:1,pos:[2.985,1.72,.15],ry:-Math.PI/2,rz:.015},{w:.44,h:.3,pos:[.05,2.3,-2.485],ry:0,rz:-.04}].map((ne,Pe)=>{let Ue=Math.round(512*ne.h/ne.w),pt=mn(512,Ue);Nd(Pe,pt.getContext("2d"),512,Ue);let yt=hn(pt),bt=new xe(new qt(ne.w,ne.h),nn({map:yt,roughness:.75}));bt.position.set(...ne.pos),bt.rotation.set(0,ne.ry,ne.rz),bt.receiveShadow=!0,bt.userData={action:"poster",idx:Pe,noCast:!0},i.add(bt);let yn=nn({color:16117968,transparent:!0,opacity:.7,roughness:.8});return[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sn,H])=>{let ie=new xe(new qt(.07,.025),yn);ie.position.set(sn*ne.w/2*.92,H*ne.h/2*.95,.002),ie.rotation.z=sn*H*.6,ie.userData={action:"poster",idx:Pe,noCast:!0},bt.add(ie)}),t.push(bt),{mesh:bt,canvas:pt,tex:yt,i:Pe}}),be=new ut;be.position.set(2.15,0,.1),i.add(be),s(1.45,.05,1.12,n.wood,0,.62,0,be),[[-.66,-.5],[.66,-.5],[-.66,.5],[.66,.5]].forEach(([ne,Pe])=>s(.06,.6,.06,n.wood,ne,.3,Pe,be)),l(2.15,.1,1.9,1.6);let ge=s(.4,.18,.12,nn({color:2763312,roughness:.4,metalness:.4}),2.8,1.31+.09,-.9);ge.rotation.y=-.6,i.traverse(ne=>{ne.isMesh&&(ne.userData.noCast||(ne.castShadow=!0),ne.receiveShadow=!0)});let je=[["boombox",.2,2.8,1.3125,-.9,-.6],["potted_plant_01",.8,-1.75,0,-2.3,0],["metal_trash_can",.45,1.1,0,-2.2,0],["wicker_basket_01",.3,-1.28,0,-1.98,.3,.5],["alarm_clock_01",.09,.3,ye,-2.3,.3],["decorative_book_set_01",.22,2.85,1.7375,-.5,-.4],["vintage_radio_transceiver",.22,2.84,1.7375,-1.55,-1.2],["throw_pillows_01",.2,-1,0,-.5,.5],["spray_paint_bottles",.3,-2.6,0,-1.2,.8],["wooden_stool_01",.45,-2.6,0,-.1,.2]],Qe=new ph,Ct={loaded:0,total:je.length,failed:0},Kt=(ne,Pe,Be,Ue,pt)=>{let yt=new ut;if(ne==="potted_plant_01"){yt.add(new xe(new Lt(Pe*.2,Pe*.15,Pe*.3,16),nn({color:9063215})));let bt=new xe(new pr(Pe*.3,1),nn({color:3103284,roughness:.9}));bt.position.y=Pe*.55,yt.add(bt),yt.position.set(Be,Ue+Pe*.15,pt)}else yt.add(new xe(new xt(Pe*.8,Pe,Pe*.8),nn({color:5591103,roughness:.8}))),yt.position.set(Be,Ue+Pe/2,pt);yt.traverse(bt=>{bt.isMesh&&(bt.castShadow=bt.receiveShadow=!0)}),i.add(yt)};return Ct.start=async ne=>{let Pe=async([Ue,pt,yt,bt,yn,sn,H])=>{try{let ie=await Promise.race([Mm(Qe,Ue,"1k"),new Promise((et,Dt)=>setTimeout(()=>Dt(new Error("timeout")),25e3))]),ue=new jn().setFromObject(ie),Ne=Math.min(pt/Math.max(.001,ue.max.y-ue.min.y),H?H/Math.max(.001,ue.max.x-ue.min.x,ue.max.z-ue.min.z):1e9);ie.scale.setScalar(Ne),ue.setFromObject(ie),ie.position.set(-(ue.min.x+ue.max.x)/2,-ue.min.y,-(ue.min.z+ue.max.z)/2);let ke=new ut;ke.position.set(yt,bt,yn),ke.rotation.y=sn,ke.add(ie),i.add(ke),ie.traverse(et=>{et.isMesh&&(et.castShadow=et.receiveShadow=!0)}),Ue==="boombox"&&(ge.visible=!1)}catch{Ct.failed++,["potted_plant_01","metal_trash_can","wicker_basket_01"].includes(Ue)&&Kt(Ue,pt,yt,bt,yn)}Ct.loaded++,ne&&ne(Ct.loaded,Ct.total,Ue)},Be=[...je];await Promise.all([0,1].map(async()=>{for(;Be.length;)await Pe(Be.shift())}))},{interactive:t,drawer:pe,kb:_t,mug:Q,mat:n,box:s,cyl:r,ao:l,posters:Re,mon:Ie,screen:K,scrC:de,scrTex:Y,screenWorld:tt,glow:V,ledMat:Ke,lamp:We,spot:Ee,warm:Se,bulbMat:T,blobs:j,lavaL:N,table:be,paintCv:re,paintTex:ve,paint:me,wallTex:Z,WALL:O,props:Ct,blinds:I,SW:st,SH:qe}}function Nd(i,e,t,n){if(e.save(),i===0){e.fillStyle="#050505",e.fillRect(0,0,t,n);for(let r=0;r<n;r+=14)for(let o=0;o<t;o+=14){let a=Math.hypot(o-t*.6,r-n*.42)/(t*.75),l=Math.max(0,6*(1-a));e.fillStyle="#e8e8e8",e.beginPath(),e.arc(o,r,l,0,7),e.fill()}e.font=`900 ${t*.3}px "Arial Black",Arial`,e.fillStyle="#ff1f4b",e.fillText("n0ise",t*.05+6,n*.62+6),e.fillStyle="#fff",e.fillText("n0ise",t*.05,n*.62),e.font=`bold ${t*.035}px monospace`,e.fillStyle="#ff1f4b",e.fillText("SIGNAL / STATIC \u2014 VOL.01",t*.06,n*.08),e.fillStyle="#fff",e.fillText("LIVE FROM THE NOISE FLOOR",t*.06,n*.92);for(let r=t*.62;r<t*.94;r+=Zt(3,9))e.fillRect(r,n*.88,Zt(1,4),n*.06)}else if(i===1){e.fillStyle="#c6ff00",e.fillRect(0,0,t,n),e.strokeStyle="rgba(0,0,0,.18)";for(let r=0;r<t;r+=t/12)e.beginPath(),e.moveTo(r,0),e.lineTo(r,n),e.stroke();for(let r=0;r<n;r+=t/12)e.beginPath(),e.moveTo(0,r),e.lineTo(t,r),e.stroke();e.fillStyle="#000",e.font=`900 ${t*.2}px "Arial Black",Arial`,["NOISE","IS THE","SIGNAL"].forEach((r,o)=>e.fillText(r,t*.05,n*(.28+o*.2))),e.beginPath(),e.arc(t*.78,n*.84,t*.13,0,7),e.lineWidth=5,e.stroke(),e.font=`bold ${t*.045}px monospace`,e.fillText("AWAKEN",t*.68,n*.85),e.font=`bold ${t*.03}px monospace`,e.fillText("n0ise.net",t*.06,n*.95)}else if(i===2){let r=e.createLinearGradient(0,0,0,n);r.addColorStop(0,"#08104a"),r.addColorStop(1,"#00a3c8"),e.fillStyle=r,e.fillRect(0,0,t,n);let o=e.createRadialGradient(t*.4,n*.36,t*.04,t*.5,n*.42,t*.36);o.addColorStop(0,"#fff"),o.addColorStop(.35,"#c9d6ff"),o.addColorStop(.7,"#5a3cff"),o.addColorStop(1,"#120a40"),e.fillStyle=o,e.beginPath(),e.arc(t*.5,n*.42,t*.36,0,7),e.fill(),e.fillStyle="#fff";for(let a=0;a<7;a++){let l=Zt(.08,.92)*t,c=Zt(.06,.75)*n,h=Zt(6,16);e.beginPath(),e.moveTo(l,c-h),e.lineTo(l+h*.25,c),e.lineTo(l,c+h),e.lineTo(l-h*.25,c),e.fill(),e.beginPath(),e.moveTo(l-h,c),e.lineTo(l,c+h*.25),e.lineTo(l+h,c),e.lineTo(l,c-h*.25),e.fill()}e.font=`900 ${t*.12}px "Arial Black",Arial`,e.fillStyle="#ff7a00",e.fillText("ANTI",t*.07,n*.86),e.fillStyle="#fff",e.fillText("CALVIN",t*.07,n*.96)}else e.fillStyle="#f4f1ea",e.fillRect(0,0,t,n),e.fillStyle="#e0102a",e.beginPath(),e.arc(t*.14,n*.5,n*.16,0,7),e.fill(),e.fillStyle="#111",e.font=`900 ${n*.42}px "Arial Black",Arial`,e.fillText("n0ise",t*.27,n*.66),e.font=`bold ${n*.1}px monospace`,e.fillText("\u25CF REC  00:00:00",t*.27,n*.88);e.restore();let s=e.createRadialGradient(t/2,n/2,t*.3,t/2,n/2,t*.9);s.addColorStop(0,"rgba(0,0,0,0)"),s.addColorStop(1,"rgba(40,30,10,.35)"),e.fillStyle=s,e.fillRect(0,0,t,n),e.fillStyle="rgba(255,255,255,.08)",e.fillRect(0,n*.5,t,2),Tr(e,t,n,18)}function EM(i,e){let t=i.getContext("2d"),n=i.width,s=i.height,r=e.getContext("2d"),o=e.width/n,a=11,l=()=>(a=a*16807%2147483647)/2147483647;t.fillStyle="#8a8478",t.fillRect(0,0,n,s),r.fillStyle="#000",r.fillRect(0,0,e.width,e.height);let c=s/3/(.075/.0105*1)/1,h=s/(3/.075),u=h*215/65,d=h*.16;for(let p=0,v=0;v<s;p++,v+=h){let y=p%2?u/2:0;for(let M=-y;M<n;M+=u){let A=.85+l()*.3,R=[176*A,170*A,158*A];t.fillStyle=`rgb(${R[0]|0},${R[1]|0},${R[2]|0})`,t.fillRect(M+d/2,v+d/2,u-d,h-d);for(let _=0;_<14;_++)t.fillStyle=`rgba(${l()<.5?255:60},${l()<.5?250:55},${l()<.5?240:50},${l()*.08})`,t.fillRect(M+d/2+l()*(u-d-6),v+d/2+l()*(h-d-4),2+l()*8,1+l()*4);r.fillStyle=`rgb(${200+l()*55|0},${200+l()*55|0},${200+l()*55|0})`,r.fillRect((M+d/2)*o,(v+d/2)*o,(u-d)*o,(h-d)*o),l()<.08&&(r.fillStyle="#777",r.fillRect((M+d+l()*u*.6)*o,(v+d+l()*h*.4)*o,6*o*3,3*o*3))}}let f=t.createLinearGradient(0,s,0,s*.75);f.addColorStop(0,"rgba(40,34,28,.45)"),f.addColorStop(1,"rgba(40,34,28,0)"),t.fillStyle=f,t.fillRect(0,s*.75,n,s*.25);for(let p=0;p<10;p++){let v=l()*n,y=20+l()*60;f=t.createLinearGradient(0,0,0,s*(.15+l()*.3)),f.addColorStop(0,"rgba(70,60,45,.22)"),f.addColorStop(1,"rgba(70,60,45,0)"),t.fillStyle=f,t.fillRect(v,0,y,s*.45)}let m=["#e0102a","#c6ff00","#f4f1ea","#ffd400","#111111","#2f5fd0","#ff7a00","#f4f1ea"];for(let p=0;p<22;p++){let v=n*(.07+l()*.07),y=v*(1.25+l()*.4),M=n*(.66+l()*.3)-v/2,A=s*(.08+l()*.62),R=m[l()*m.length|0],_=m[l()*m.length|0];_===R&&(_="#111111"),t.save(),t.translate(M+v/2,A+y/2),t.rotate((l()-.5)*.08),t.fillStyle=R,t.fillRect(-v/2,-y/2,v,y),t.fillStyle=_;let E=l()*4|0;if(E===0)t.beginPath(),t.arc(0,-y*.1,v*.3,0,7),t.fill();else if(E===1)for(let D=0;D<6;D++)t.fillRect(-v/2+v*.08,-y/2+y*(.1+D*.1),v*(.3+l()*.55),y*.05);else if(E===2)t.beginPath(),t.moveTo(-v/2,y/2),t.lineTo(0,-y*.4),t.lineTo(v/2,y/2),t.fill();else for(let D=0;D<v;D+=v/8)t.fillRect(-v/2+D,-y/2,v/16,y);t.fillStyle=R==="#111111"?"#fff":"#000",t.font=`900 ${v*.16}px "Arial Black",Arial`,t.fillText(["NOISE","LIVE","STATIC","VOL."+(l()*9|0),"SIGNAL","n0ise","DEGAUSS","15.7K"][l()*8|0],-v*.44,y*.42),t.globalCompositeOperation="multiply",t.globalAlpha=.25,t.drawImage(i,M,A,v,y,-v/2,-y/2,v,y),t.globalAlpha=1,t.globalCompositeOperation="source-over",l()<.5&&(t.fillStyle="#8a8478",t.beginPath(),t.moveTo(v/2,-y/2),t.lineTo(v/2-v*l()*.3,-y/2),t.lineTo(v/2,-y/2+y*l()*.2),t.fill()),t.restore()}let S=t.getImageData(0,0,n,s),g=S.data;for(let p=0;p<g.length;p+=4){let v=(l()-.5)*14;g[p]+=v,g[p+1]+=v,g[p+2]+=v}t.putImageData(S,0,0)}var bm="n0ise-room-secrets",Ud={tape:"The tape in the drawer",polaroid:"Under the keyboard",uv:"Writing in the dark",lava:"Lava lamp, three times",coffee:"Finish the coffee",ghost:"Caught N0BODY three times",zine:"Read the zine to the end",bside:"The B-side",letters:"N 0 I S E",tabletop:"Floor to tabletop",bowl:"Round the bowl"};function Em({scene:i,camera:e,dom:t,W:n,sfx:s,toast:r,onUse:o}){let a=H=>new pn(H),l=new Map,c=n.interactive,h=(H,ie)=>(H.traverse(ue=>{ue.userData.action="item",ue.userData.item=H}),l.set(H,ie),c.push(H),H),u={};try{u=JSON.parse(localStorage.getItem(bm)||"{}")}catch{}let d=H=>{if(!u[H]){u[H]=1;try{localStorage.setItem(bm,JSON.stringify(u))}catch{}s.secret&&s.secret(),r(`Secret found \xB7 ${Ud[H]} \xB7 ${Object.keys(u).length}/${Object.keys(Ud).length}`)}},f=wr,m=(H,ie)=>{let ue=mn(256,128),Ne=ue.getContext("2d");return Ne.fillStyle="#16161a",Ne.fillRect(0,0,256,128),Ne.fillStyle=H,Ne.fillRect(0,30,256,68),Ne.fillStyle="#111",Ne.font='900 34px "Arial Black",Arial',Ne.fillText(ie,14,78),Ne.fillStyle="#fff",Ne.font="bold 12px monospace",Ne.fillText("n0ise \xB7 400ml \xB7 matt",14,116),hn(ue)},S=(H,ie)=>{let ue=new ut,Ne=new xe(new Lt(.033,.033,.19,28,1,!0),new $t({map:m(H,ie),metalness:.55,roughness:.35,clearcoat:.7}));Ne.position.y=.095,ue.add(Ne);let ke=new xe(new Qi(.033,24),a({color:2184,metalness:1,roughness:.3}));ke.rotation.x=Math.PI/2,ke.position.y=.001,ue.add(ke);let et=new xe(new xn(.033,24,10,0,Math.PI*2,0,Math.PI/2),a({color:12896464,metalness:1,roughness:.2}));et.position.y=.19,et.scale.y=.6,ue.add(et);let Dt=new xe(new Lt(.029,.031,.05,24),new $t({color:H,roughness:.3,clearcoat:.5}));return Dt.position.y=.225,ue.add(Dt),ue.traverse(ln=>{ln.isMesh&&(ln.castShadow=ln.receiveShadow=!0)}),i.add(ue),ue};[["#e8152f","RED",-2.72,-.9,0],["#ffd400","YELLOW",-2.62,-.98,.6],["#19c3ff","CYAN",-2.78,-1.05,1.4],["#111111","BLACK",-2.55,-.82,2]].forEach(([H,ie,ue,Ne,ke],et)=>{let Dt=S(H,ie);Dt.position.set(ue,0,Ne),Dt.rotation.y=ke,et===3&&(Dt.rotation.z=Math.PI/2,Dt.position.y=.033),h(Dt,{name:`${ie.toLowerCase()} can`,desc:"Shake it. Load it. Hit the wall.",use:{label:"Load this colour",fn:()=>{o("spray",H)}}})});let g=new ut;{let H=mn(512,128),ie=H.getContext("2d");ie.fillStyle="#e8e2d4",ie.fillRect(0,0,512,128),ie.fillStyle="#e0102a",ie.font='900 80px "Arial Black",Arial',ie.fillText("n0ise",80,96),ie.fillStyle="#111";for(let ae=0;ae<8;ae++)ie.fillRect(20+ae*60,6,30,4);let ue=mn(256,64);{let ae=ue.getContext("2d");ae.fillStyle="#141414",ae.fillRect(0,0,256,64);for(let oe=0;oe<3e3;oe++)ae.fillStyle=`rgba(255,255,255,${Math.random()*.1})`,ae.fillRect(Math.random()*256,Math.random()*64,1,1)}let Ne=new Gi,ke=.4,et=.1;Ne.moveTo(-ke+et,-et),Ne.lineTo(ke-et,-et),Ne.absarc(ke-et,0,et,-Math.PI/2,Math.PI/2),Ne.lineTo(-ke+et,et),Ne.absarc(-ke+et,0,et,Math.PI/2,Math.PI*1.5);let Dt=new fr(Ne,{depth:.012,bevelEnabled:!0,bevelSize:.003,bevelThickness:.003,bevelSegments:2});Dt.center();let ln=Dt.attributes.uv,mi=Dt.attributes.position;for(let ae=0;ae<ln.count;ae++)ln.setXY(ae,(mi.getX(ae)+ke)/(2*ke),(mi.getY(ae)+et)/(2*et));let Cn=new xe(Dt,[a({map:hn(ue),roughness:1}),a({map:hn(H),roughness:.6})]);g.add(Cn);let C=a({color:12106948,metalness:.9,roughness:.35}),$=a({color:15788760,roughness:.5});[-.27,.27].forEach(ae=>{let oe=new xe(new xt(.04,.16,.03),C);oe.position.set(ae,0,-.028),g.add(oe),[-.075,.075].forEach(fe=>{let Ve=new xe(new Lt(.027,.027,.032,18),$);Ve.position.set(ae,fe,-.05),g.add(Ve)})}),g.traverse(ae=>{ae.isMesh&&(ae.castShadow=ae.receiveShadow=!0)}),g.position.set(1.72,.42,-2.4),g.rotation.set(-.12,0,Math.PI/2-.05),g.rotateY(Math.PI),i.add(g)}h(g,{name:"skateboard",desc:'8.0" deck, grip worn on the tail. Ride it in the park on the table.',use:{label:"Skate the park",fn:()=>o("skate")}});let p=new ut;{let H=mn(256,160),ie=H.getContext("2d");ie.fillStyle="#1a1a1a",ie.fillRect(0,0,256,160),ie.fillStyle="#f2efe6",ie.fillRect(16,14,224,72),ie.fillStyle="#e0102a",ie.fillRect(16,14,224,14),ie.fillStyle="#111",ie.font='bold 20px "Comic Sans MS",cursive',ie.fillText("noise floor mix",26,64),ie.font="12px monospace",ie.fillText("side A \xB7 do not tape over",26,80),ie.fillStyle="#333",ie.fillRect(56,96,144,44),ie.fillStyle="#ddd",[86,170].forEach(Ne=>{ie.beginPath(),ie.arc(Ne,118,14,0,7),ie.fill()});let ue=new xe(new xt(.1,.012,.064),[a({color:1710618,roughness:.5}),a({color:1710618}),a({map:hn(H),roughness:.5}),a({color:1710618}),a({color:1710618}),a({color:1710618})]);p.add(ue)}p.position.set(-.05,-.075,-.3),p.rotation.y=.3,n.drawer.add(p),h(p,{name:"cassette",desc:'"noise floor mix". Someone hid this.',secret:"tape",use:{label:"Play it on the boombox",fn:()=>o("tape")}});let v=new ut;{let H=mn(256,300),ie=H.getContext("2d");ie.fillStyle="#f4f2ec",ie.fillRect(0,0,256,300);let ue=ie.createLinearGradient(0,16,0,236);ue.addColorStop(0,"#1b2440"),ue.addColorStop(.6,"#ff7a40"),ue.addColorStop(1,"#2a1a1a"),ie.fillStyle=ue,ie.fillRect(16,16,224,220),ie.fillStyle="#0b0b10";for(let ke=16;ke<240;ke+=18){let et=30+Math.random()*90;ie.fillRect(ke,236-et,16,et)}ie.fillStyle="#ffe0a0",ie.beginPath(),ie.arc(170,120,18,0,7),ie.fill(),ie.fillStyle="#223",ie.font='22px "Comic Sans MS",cursive',ie.fillText("the roof, 3am",40,276);let Ne=new xe(new qt(.075,.088),a({map:hn(H),roughness:.4,side:_n}));Ne.rotation.x=-Math.PI/2,v.add(Ne)}v.position.set(.06,f+.0012,-1.83),v.rotation.y=.25,i.add(v),h(v,{name:"polaroid",desc:'"the roof, 3am". On the back: look out the window at night.',secret:"polaroid"}),n.mug&&h(n.mug,{name:"coffee",desc:"Cold. Black. Still drinkable?",use:{label:"Take a sip",fn:()=>{y++,s.sip&&s.sip(),y>=3?(d("coffee"),r("Mug empty. You feel awake.")):r(["Cold.","Still cold."][y-1]||"")}}});let y=0,M=(H,ie,ue,Ne,ke,et,Dt,ln,mi)=>{let Cn=new ut,C=mn(512,Math.round(512*ie/H)),$=C.getContext("2d");mi($,C.width,C.height);let ae=a({map:hn(C),roughness:.8}),oe=a({color:Ne,roughness:.8}),fe=new xe(new xt(H,ue,ie),[oe,oe,ae,oe,oe,oe]);return fe.position.y=ue/2,fe.castShadow=fe.receiveShadow=!0,Cn.add(fe),Cn.position.set(ke,et,Dt),Cn.rotation.y=ln,i.add(Cn),Cn},A=M(.15,.21,.004,16052714,-.55,0,-.35,.5,(H,ie,ue)=>{H.fillStyle="#f4f1ea",H.fillRect(0,0,ie,ue),H.fillStyle="#111",H.font='900 120px "Arial Black",Arial',H.fillText("n0ise",20,140),H.fillStyle="#e0102a",H.fillRect(20,170,ie-40,8),H.fillStyle="#111",H.font="bold 34px monospace",H.fillText("ZINE #3 \xB7 FREE",24,230),H.font="28px monospace",["how to degauss","the noise floor","skate the room","N0BODY speaks"].forEach((Ne,ke)=>H.fillText("\xB7 "+Ne,24,300+ke*44));for(let Ne=0;Ne<9e3;Ne++)H.fillStyle=`rgba(0,0,0,${Math.random()*.05})`,H.fillRect(Math.random()*ie,Math.random()*ue,2,2)});h(A,{name:"n0ise zine #3",desc:"Photocopied, stapled, a bit damp.",use:{label:"Read it",fn:()=>o("read","zine")}});let R=M(.16,.22,.012,1710618,.38,f,-2.32,-.25,(H,ie,ue)=>{H.fillStyle="#202020",H.fillRect(0,0,ie,ue),H.fillStyle="#c6ff00",H.fillRect(ie-60,0,24,ue),H.fillStyle="#eee",H.font='bold 40px "Comic Sans MS",cursive',H.fillText("sketches",40,120),H.font="26px monospace",H.fillText("do not read",44,170)});h(R,{name:"sketchbook",desc:"Black cover, elastic band, a lime stripe.",use:{label:"Flip through",fn:()=>o("read","sketch")}});let _=new ut;_.position.set(2.55,0,-1.95),_.rotation.y=-.3,i.add(_);{let H=a({color:9071172,roughness:.85});[[.34,.02,.34,0,.01,0],[.34,.24,.02,0,.12,-.16],[.34,.24,.02,0,.12,.16],[.02,.24,.34,-.16,.12,0],[.02,.24,.34,.16,.12,0]].forEach(([ie,ue,Ne,ke,et,Dt])=>{let ln=new xe(new xt(ie,ue,Ne),H);ln.position.set(ke,et,Dt),ln.castShadow=ln.receiveShadow=!0,_.add(ln)})}[["n0ise FM vol.1","#e0102a",2],["static garden","#19c3ff",3],["night bus","#ffd400",4],["B-side (do not play)","#111111",5]].forEach(([H,ie,ue],Ne)=>{let ke=mn(256,256),et=ke.getContext("2d");et.fillStyle=ie,et.fillRect(0,0,256,256),et.fillStyle=ie==="#111111"?"#c6ff00":"#111",et.font='900 34px "Arial Black",Arial',et.fillText(H.split(" ")[0],16,60),et.font="bold 18px monospace",et.fillText(H,16,230),et.beginPath(),et.arc(190,120,40,0,7),et.globalAlpha=.25,et.fill(),et.globalAlpha=1;let Dt=new ut,ln=new xe(new xt(.31,.31,.006),[a({color:ie}),a({color:ie}),a({color:ie}),a({color:ie}),a({map:hn(ke),roughness:.6}),a({color:546})]);ln.castShadow=!0,Dt.add(ln),Dt.position.set(0,.17,-.11+Ne*.06),Dt.rotation.x=-.18,_.add(Dt),h(Dt,{name:H,desc:Ne===3?"Hand-written label: do not play.":'12", 33\u2153. Sleeve is a little worn.',use:{label:"Put it on",fn:()=>o("record",{name:H,v:ue})}})});let D=new ut;{let H=new xe(new Es(.075,.009,8,24,Math.PI),a({color:1381653,roughness:.5}));D.add(H),[-1,1].forEach(ie=>{let ue=new xe(new Lt(.035,.035,.03,20),a({color:546,roughness:.4}));ue.rotation.z=Math.PI/2,ue.position.set(ie*.075,0,0),D.add(ue)})}D.position.set(-.3,f+.04,-2.05),D.rotation.set(-Math.PI/2+.2,0,.4),D.traverse(H=>{H.isMesh&&(H.castShadow=!0)}),i.add(D),h(D,{name:"headphones",desc:"Closed back, one cushion is peeling. Good for the radio.",use:{label:"Listen closer",fn:()=>o("radio")}});let w=a({color:14217274,roughness:.85}),B=new xe(new xn(.033,20,14),w);B.castShadow=!0,B.position.set(-.9,.033,-.9),i.add(B),B.userData.action="ball",c.push(B);let I=new F,G=!1;function O(){let H=new F(0,0,-1).applyQuaternion(e.quaternion);B.position.copy(e.position).addScaledVector(H,.3),I.copy(H).multiplyScalar(6.5),I.y+=1.2,G=!0,s.pick&&s.pick()}function X(H){if(!G)return;I.y-=9.8*H,B.position.addScaledVector(I,H);let ie=B.position,ue=.033,Ne=0,ke=Math.abs(ie.x)<.95&&ie.z>-2.5&&ie.z<-1.7&&ie.y<wr+ue&&ie.y>wr-.1;ie.y<ue&&(ie.y=ue,I.y<0&&(Ne=Math.abs(I.y),I.y*=-.62,I.x*=.86,I.z*=.86)),ke&&I.y<0&&(ie.y=wr+ue,Ne=Math.abs(I.y),I.y*=-.55),(ie.x<-2.96+ue||ie.x>2.96-ue)&&(ie.x=Math.max(-2.96+ue,Math.min(2.96-ue,ie.x)),Ne=Math.abs(I.x),I.x*=-.7),(ie.z<-2.45+ue||ie.z>1.96-ue)&&(ie.z=Math.max(-2.45+ue,Math.min(1.96-ue,ie.z)),Ne=Math.abs(I.z),I.z*=-.7),ie.y>2.97&&(ie.y=2.97,I.y*=-.5),B.rotation.x+=I.z*H/ue,B.rotation.z-=I.x*H/ue,Ne>.6&&s.drop&&s.drop(),ie.y<=ue+.001&&I.length()<.08&&(G=!1),ie.y<=ue+.001&&(I.x*=Math.pow(.4,H),I.z*=Math.pow(.4,H))}let ee=new ut;i.add(ee);let Z=new Xt({color:16760944}),_e=34,re=[];for(let H=0;H<_e;H++){let ie=H/(_e-1),ue=-2.35+ie*4.2,Ne=2.62-Math.sin(ie*3%1*Math.PI)*.14,ke=new xe(new xn(.012,8,6),Z);ke.position.set(-2.93,Ne,ue),ee.add(ke)}{let H=ee.children.map(ue=>ue.position.clone()),ie=new xe(new mr(new qs(H),120,.0025,4),a({color:546}));ee.add(ie)}for(let H=0;H<4;H++){let ie=new vn(16756832,0,3.2,1.6);ie.position.set(-2.75,2.45,-2+H*1.25),i.add(ie),re.push(ie)}ee.traverse(H=>{H.userData.action="fairy",H.userData.noCast=!0}),c.push(ee);let ve=new ut;ve.position.set(2.15+.7,.652,.1-.5),i.add(ve);{let H=a({color:1776411,metalness:.5,roughness:.4}),ie=new xe(new Lt(.006,.006,.42,8),H);ie.position.set(0,.21,0),ve.add(ie);let ue=new xe(new Lt(.006,.006,.3,8),H);ue.rotation.z=1.1,ue.position.set(-.12,.46,.05),ve.add(ue);let Ne=new xe(new bs(.05,.08,20,1,!0),new pn({color:1776411,metalness:.5,roughness:.4,side:_n}));Ne.position.set(-.26,.52,.1),Ne.rotation.z=-.6,ve.add(Ne)}let me=new xe(new xn(.018,10,8),new Xt({color:3354152}));me.position.set(-.255,.5,.1),ve.add(me);let ye=new Cs(16773340,0,3,.75,.6,1.4);ye.position.set(2.15+.7-.26,.652+.48,.1-.5+.1),ye.target.position.set(2.15-.1,.66,.12),i.add(ye,ye.target),ye.castShadow=!0,ye.shadow.mapSize.set(1024,1024),ye.shadow.bias=-8e-4,ye.shadow.radius=3,ve.traverse(H=>{H.userData.action="clamp",H.userData.noCast=!0}),c.push(ve);let Fe=null,pe=null,we=0;function Ie(H){we=H;let ie=Fe??H>.35,ue=pe??H>.35;re.forEach((Ne,ke)=>Ne.intensity=ie?.55+.05*ke%2:0),Z.color.set(ie?16760944:3813414),ie&&Z.color.multiplyScalar(3),ye.intensity=ue?1.4:0,me.material.color.set(ue?16773852:3354152),ue&&me.material.color.multiplyScalar(4)}let Xe=new ut;Xe.position.set(.1,3,-1.1),i.add(Xe);{let H=new xe(new Lt(.004,.004,.3,6),a({color:273}));H.position.y=-.15,Xe.add(H);let ie=new xe(new Lt(.09,.24,.2,32,1,!0),a({color:1907999,metalness:.4,roughness:.5,side:_n}));ie.position.y=-.38,Xe.add(ie),ie.userData.noCast=!0}let Ce=new Xt({color:3354152}),Oe=new xe(new xn(.045,16,12),Ce);Oe.position.y=-.42,Xe.add(Oe);let st=new vn(16766624,0,7,1.6);st.position.set(.1,2.52,-1.1),st.castShadow=!0,st.shadow.mapSize.set(512,512),st.shadow.bias=-.002,i.add(st);let qe=new ut;qe.position.set(-.95,1.25,-2.49),i.add(qe);{let H=new xe(new xt(.075,.115,.008),a({color:15262938,roughness:.4}));qe.add(H);let ie=new xe(new xt(.018,.032,.016),a({color:16052456,roughness:.35}));ie.position.z=.01,ie.rotation.x=.25,qe.add(ie),qe.userData.toggle=ie}qe.traverse(H=>H.userData.action="switch"),c.push(qe);let it=!1,de=H=>{it=H,st.intensity=H?5.5:0,Ce.color.set(H?16773336:3354152),H&&Ce.color.multiplyScalar(4),qe.userData.toggle.rotation.x=H?-.25:.25,s.switch&&s.switch(),Ke()},Y=new ut;Y.position.set(-2.93,2.72,-.25),i.add(Y);{let H=new xe(new Lt(.014,.014,.6,12),new Xt({color:2234931}));H.rotation.x=Math.PI/2,Y.add(H),Y.userData.tube=H;let ie=new xe(new xt(.03,.03,.64),a({color:546,metalness:.6,roughness:.4}));ie.position.x=-.02,Y.add(ie)}Y.traverse(H=>H.userData.action="uv"),c.push(Y);let K=new vn(8011007,0,4.5,1.8);K.position.set(-2.75,2.6,-.25),i.add(K);let x=mn(1024,512);{let H=x.getContext("2d");H.font='900 150px "Arial Black",Arial',H.lineWidth=10,H.strokeStyle="#39ff88",H.fillStyle="rgba(57,255,136,.25)",H.save(),H.translate(80,220),H.rotate(-.06),H.fillText("THE NOISE",0,0),H.strokeText("THE NOISE",0,0),H.fillText("IS THE KEY",30,160),H.strokeText("IS THE KEY",30,160),H.restore(),H.font='40px "Comic Sans MS",cursive',H.fillStyle="#ff4af0",H.fillText("type n0ise anywhere in the room",160,470)}let Me=new xe(new qt(2,1),new Xt({map:hn(x),transparent:!0,opacity:0,blending:Xn,depthWrite:!1}));Me.rotation.y=Math.PI/2,Me.position.set(-2.985,1.35,-.9),Me.userData.noCast=!0,i.add(Me);let Te=!1;function Ke(){let H=!it&&!(n.spot.intensity>0);Me.userData.target=Te?H?1:.18:0}let He=H=>{Te=H,K.intensity=H?3:0,Y.userData.tube.material.color.set(H?11563263:2234931),H&&Y.userData.tube.material.color.multiplyScalar(2.5),s.switch&&s.switch(),Ke()},Ze=ft()?140:320;function ft(){return matchMedia("(pointer:coarse)").matches}let tt=new Float32Array(Ze*3),V=[];for(let H=0;H<Ze;H++)tt[H*3]=-2.9+Math.random()*2.4,tt[H*3+1]=.3+Math.random()*2.4,tt[H*3+2]=-2.4+Math.random()*2.6,V.push(Math.random()*6.28);let _t=new Jt;_t.setAttribute("position",new Tn(tt,3));let nt=(()=>{let H=mn(32,32),ie=H.getContext("2d"),ue=ie.createRadialGradient(16,16,0,16,16,16);return ue.addColorStop(0,"rgba(255,255,255,1)"),ue.addColorStop(1,"rgba(255,255,255,0)"),ie.fillStyle=ue,ie.fillRect(0,0,32,32),hn(H)})(),ct=new Ri({map:nt,size:.009,transparent:!0,opacity:.5,depthWrite:!1,blending:Xn,color:16773853}),De=new Hi(_t,ct);De.frustumCulled=!1,i.add(De);let Tt=0,We=0,rt=[16734762,2817946,3832575,16722902,16769066],U=null,T=new F,le=new gn,Ee=new gn,Se=new gn,Le=new vn(16777215,0,1.2,2);i.add(Le);let q=.42;function W(H){if(U)return;let ie=l.get(H);U={obj:H,info:ie,parent:H.parent,lp:H.position.clone(),lq:H.quaternion.clone(),ls:H.scale.clone(),t:0,back:!1},H.updateMatrixWorld(!0),U.wp=H.getWorldPosition(new F),U.wq=H.getWorldQuaternion(new gn),U.ws=H.getWorldScale(new F),i.attach(H);let ue=new jn().setFromObject(H),Ne=ue.getSize(new F).length();return U.k=Math.min(3,.2/Math.max(.02,Ne)),U.c=ue.getCenter(new F).sub(U.wp),Ee.identity(),q=.42,s.pick&&s.pick(),ie.secret&&d(ie.secret),ie}function k(){!U||U.back||(U.back=!0,U.t=0,U.fp=U.obj.position.clone(),U.fq=U.obj.quaternion.clone(),U.fs=U.obj.scale.clone(),s.drop&&s.drop())}function j(H,ie){if(!U)return;let ue=new gn().setFromAxisAngle(new F(0,1,0),H*.01),Ne=new gn().setFromAxisAngle(new F(1,0,0),ie*.01);Ee.premultiply(ue).premultiply(Ne)}let N=H=>1-Math.pow(1-Math.min(1,H),3),Q=!1,J=0,b=0,L=!1;function z(H,ie){J+=((Q?.34:0)-J)*Math.min(1,H*8),n.drawer.position.z=-2.1+.365+J,b+=((L?1:0)-b)*Math.min(1,H*7),n.kb.position.set(0,wr+b*.06,-1.84+b*.12),n.kb.rotation.x=-b*.5;for(let ke=0;ke<Ze;ke++)V[ke]+=H*.3,tt[ke*3]+=Math.sin(V[ke]*1.3)*4e-4,tt[ke*3+1]+=Math.sin(V[ke])*3e-4-8e-5,tt[ke*3+2]+=Math.cos(V[ke]*.9)*4e-4,tt[ke*3+1]<.2&&(tt[ke*3+1]=2.7);if(_t.attributes.position.needsUpdate=!0,X(H),Me.material.opacity+=((Me.userData.target||0)-Me.material.opacity)*Math.min(1,H*3),!U)return;let ue=U;ue.t+=H/.55;let Ne=N(ue.t);if(ue.back)ue.obj.position.lerpVectors(ue.fp,ue.wp,Ne),ue.obj.quaternion.slerpQuaternions(ue.fq,ue.wq,Ne),ue.obj.scale.lerpVectors(ue.fs,ue.ws,Ne),Le.intensity=.6*(1-Ne),ue.t>=1&&(ue.parent.attach(ue.obj),ue.obj.position.copy(ue.lp),ue.obj.quaternion.copy(ue.lq),ue.obj.scale.copy(ue.ls),U=null,Le.intensity=0,ce.onDrop&&ce.onDrop());else{let ke=new F(0,0,-1).applyQuaternion(e.quaternion);T.copy(e.position).addScaledVector(ke,q),Se.copy(e.quaternion).multiply(Ee);let et=T.clone().sub(ue.c.clone().multiplyScalar(ue.k));ue.obj.position.lerpVectors(ue.wp,et,Ne),ue.obj.quaternion.slerpQuaternions(ue.wq,Se,Ne),ue.obj.scale.copy(ue.ws).multiplyScalar(1+(ue.k-1)*Ne),Le.position.copy(e.position).add(new F(.15,.2,0).applyQuaternion(e.quaternion)),Le.intensity=.6*Ne}}let ce={throwBall:O,nightLights:Ie,toggleFairy(){return Fe=!(Fe??we>.35),Ie(we),s.switch&&s.switch(),Fe},toggleClamp(){return pe=!(pe??we>.35),Ie(we),s.switch&&s.switch(),pe},tick:z,pickUp:W,putDown:k,rotateBy:j,zoom:H=>{q=Math.min(.7,Math.max(.25,q+H))},get held(){return U&&!U.back?U:null},get busy(){return!!U},itemOf:H=>H&&H.userData.item,info:H=>l.get(H),toggleDrawer(){return Q=!Q,s.drawer&&s.drawer(),Q},toggleKeyboard(){return L=!L,s.pick&&s.pick(),L},toggleCeil(){return de(!it),it},get ceilOn(){return it},toggleUV(){return He(!Te),Te},checkUV:Ke,lavaClick(){return Tt++,s.click(),Tt%3===0?(We=(We+1)%rt.length,n.blobs[0].material.color.set(rt[We]).multiplyScalar(1.8),n.lavaL.color.set(rt[We]),d("lava"),!0):!1},secret:d,found:()=>Object.keys(u).length,total:Object.keys(Ud).length,setDust(H){ct.opacity=.15+.55*H}},he="n0ise-desk",te={};try{te=JSON.parse(localStorage.getItem(he)||"{}")}catch{}let Re=()=>{try{localStorage.setItem(he,JSON.stringify(te))}catch{r("That photo is too big to save. Try a smaller one.")}},be=(H,ie,ue,Ne=0)=>(H.position.set(ie,f,ue),H.rotation.y=Ne,H.traverse(ke=>{ke.isMesh&&(ke.castShadow=ke.receiveShadow=!0)}),i.add(H),H),ge=be(new ut,.86,-2.1,-.55),je=mn(256,320),Qe=hn(je),Ct=H=>{let ie=je.getContext("2d");if(ie.fillStyle="#eee",ie.fillRect(0,0,256,320),!H){ie.fillStyle="#bbb",ie.font="bold 22px monospace",ie.textAlign="center",ie.fillText("your photo",128,170),Qe.needsUpdate=!0;return}let ue=new Image;ue.onload=()=>{let Ne=Math.max(256/ue.width,320/ue.height);ie.drawImage(ue,(256-ue.width*Ne)/2,(320-ue.height*Ne)/2,ue.width*Ne,ue.height*Ne),Qe.needsUpdate=!0},ue.src=H};Ct(te.photo);{let H=new $t({color:2759956,roughness:.4,clearcoat:.6}),ie=new xe(new xt(.13,.16,.012),H);ie.position.y=.08,ie.rotation.x=-.18,ge.add(ie);let ue=new xe(new qt(.108,.135),a({map:Qe,roughness:.3}));ue.position.set(0,0,.0065),ie.add(ue);let Ne=new xe(new xt(.02,.14,.006),H);Ne.position.set(0,.07,-.04),Ne.rotation.x=.35,ge.add(Ne)}let Kt=H=>{let ie=new Image;ie.onload=()=>{let ue=mn(256,320),Ne=ue.getContext("2d"),ke=Math.max(256/ie.width,320/ie.height);Ne.drawImage(ie,(256-ie.width*ke)/2,(320-ie.height*ke)/2,ie.width*ke,ie.height*ke),te.photo=ue.toDataURL("image/jpeg",.82),Re(),Ct(te.photo)},ie.src=H};h(ge,{name:"photo frame",desc:"Put your own picture in it. It stays on this desk.",use:{label:"Choose a photo",fn:()=>{let H=document.createElement("input");H.type="file",H.accept="image/*",H.onchange=()=>{let ie=H.files[0];if(ie){let ue=URL.createObjectURL(ie);Kt(ue)}},H.click()}}});let Pe=mn(256,360),Be=hn(Pe),Ue=()=>{let H=Pe.getContext("2d");H.fillStyle="#fdf6c8",H.fillRect(0,0,256,360),H.strokeStyle="rgba(80,120,200,.35)";for(let ke=60;ke<360;ke+=28)H.beginPath(),H.moveTo(0,ke),H.lineTo(256,ke),H.stroke();H.fillStyle="#d33",H.fillRect(28,0,2,360),H.fillStyle="#1b1b6b",H.font='22px "Comic Sans MS","Bradley Hand",cursive';let ie=(te.note||"to do: skate more").split(/\s+/),ue="",Ne=54;ie.forEach(ke=>{H.measureText(ue+ke).width>200&&(H.fillText(ue,38,Ne),Ne+=28,ue=""),ue+=ke+" "}),H.fillText(ue,38,Ne),Be.needsUpdate=!0};Ue();let pt=be(new ut,-.8,-1.83,.25);{let H=new xe(new xt(.1,.008,.14),[a({color:15919824}),a({color:15919824}),a({map:Be,roughness:.9}),a({color:15919824}),a({color:15919824}),a({color:15919824})]);H.position.y=.004,pt.add(H);let ie=new xe(new Lt(.0035,.0035,.13,8),a({color:1720238,roughness:.3}));ie.rotation.set(Math.PI/2,0,.4),ie.position.set(.06,.006,0),pt.add(ie)}h(pt,{name:"notepad",desc:"Write anything. It stays on this desk.",use:{label:"Write on it",fn:()=>{let H=prompt("Write a note",te.note||"");H!=null&&(te.note=H.slice(0,160),Re(),Ue())}}});let yt=be(new ut,-.6,-1.82,.3);{let H=a({color:1776413,roughness:.5}),ie=a({color:12106948,metalness:1,roughness:.25}),ue=new xe(new xt(.12,.07,.045),H);ue.position.y=.035,yt.add(ue);let Ne=new xe(new xt(.12,.012,.045),ie);Ne.position.y=.074,yt.add(Ne);let ke=new xe(new Lt(.022,.024,.035,24),H);ke.rotation.x=Math.PI/2,ke.position.set(-.01,.035,.038),yt.add(ke);let et=new xe(new Qi(.016,20),new $t({color:1053724,roughness:0,metalness:.2,clearcoat:1}));et.position.set(-.01,.035,.0561),yt.add(et);let Dt=new xe(new Lt(.006,.006,.006,10),ie);Dt.position.set(.04,.083,0),yt.add(Dt)}h(yt,{name:"film camera",desc:"24 shots left. The photo lands in the frame on the desk.",use:{label:"Take a photo",fn:()=>o("snap")}});let bt=be(new ut,.78,-1.8,.4);{let H=[16777215,16765952,13638684,16742912,1726166,1286986],ie=.019,ue=new qt(.016,.016),Ne=new xe(new xt(.057,.057,.057),a({color:789516,roughness:.5}));Ne.position.y=.0285,bt.add(Ne);let ke=new F(0,0,1);[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]].forEach((et,Dt)=>{let ln=new F(...et),mi=new F(et[1]||et[2]?1:0,0,et[0]?1:0),Cn=new F().crossVectors(ln,mi);for(let C=-1;C<=1;C++)for(let $=-1;$<=1;$++){let ae=new xe(ue,a({color:H[(Dt+C*3+$*5+9)%6],roughness:.35}));ae.quaternion.setFromUnitVectors(ke,ln),ae.position.copy(ln).multiplyScalar(.0286).addScaledVector(mi,C*ie).addScaledVector(Cn,$*ie),ae.position.y+=.0285,bt.add(ae)}})}h(bt,{name:"cube puzzle",desc:"Scrambled. Nobody has ever solved it.",use:{label:"Twist it",fn:()=>{s.click&&s.click(),bt.children.slice(1).forEach(H=>H.material.color.setHex([16777215,16765952,13638684,16742912,1726166,1286986][Math.random()*6|0]))}}});let yn=be(new ut,-.88,-2.06);{let H=new $t({color:2829104,metalness:.6,roughness:.35}),ie=new xe(new Lt(.035,.032,.1,20,1,!0),H);ie.position.y=.05,yn.add(ie),[[14694970,.01,.005,.2],[1710618,-.012,.008,-.15],[15777824,.004,-.012,.1],[2777816,-.006,-.002,-.25]].forEach(([ue,Ne,ke,et])=>{let Dt=new xe(new Lt(.004,.004,.15,6),a({color:ue,roughness:.4}));Dt.position.set(Ne,.08,ke),Dt.rotation.set(et*.6,0,et),yn.add(Dt)})}h(yn,{name:"pencil cup",desc:"Four pens. One works."});let sn=be(new ut,-.88,-2.38);{let H=new xe(new Lt(.04,.032,.06,18),a({color:12938053,roughness:.9}));H.position.y=.03,sn.add(H);let ie=a({color:6262618,roughness:.7});for(let ue=0;ue<14;ue++){let Ne=new xe(new xn(.014,8,6),ie),ke=ue*2.4,et=.008+ue*.0018;Ne.scale.set(.6,1.6,.6),Ne.position.set(Math.cos(ke)*et,.07+(14-ue)*.0012,Math.sin(ke)*et),Ne.rotation.set(Math.sin(ke)*.9,0,-Math.cos(ke)*.9),sn.add(Ne)}}return h(sn,{name:"succulent",desc:"Watered once a month. Thriving out of spite."}),ce.setPhoto=Kt,ce}var Od=[{id:"nfm",name:"n0ise FM",sub:"lo-fi, made live in your browser",gen:"lofi"},{id:"gs",name:"Groove Salad",sub:"SomaFM \xB7 downtempo",url:"https://ice1.somafm.com/groovesalad-128-mp3"},{id:"lush",name:"Lush",sub:"SomaFM \xB7 vocals, chill",url:"https://ice1.somafm.com/lush-128-mp3"},{id:"fluid",name:"Fluid",sub:"SomaFM \xB7 instrumental hip-hop",url:"https://ice1.somafm.com/fluid-128-mp3"},{id:"vw",name:"Vaporwaves",sub:"SomaFM",url:"https://ice1.somafm.com/vaporwaves-128-mp3"},{id:"dz",name:"Drone Zone",sub:"SomaFM \xB7 ambient",url:"https://ice1.somafm.com/dronezone-128-mp3"},{id:"dc",name:"DEF CON Radio",sub:"SomaFM \xB7 music for hacking",url:"https://ice1.somafm.com/defcon-128-mp3"},{id:"nts",name:"NTS 1",sub:"live radio, London",url:"https://stream-relay-geo.ntslive.net/stream"},{id:"ws",name:"World Service",sub:"BBC \xB7 news and talk",url:"https://stream.live.vc.bbcmedia.co.uk/bbc_world_service"}];function Tm(){let i=null,e=null,t=null,n=!1,s=!1,r={},o=null,a=null,l=null,c=.7,h=()=>{},u=I=>{let G=i.sampleRate*3,O=i.createBuffer(2,G,i.sampleRate);for(let X=0;X<2;X++){let ee=O.getChannelData(X),Z=0,_e=0,re=0,ve=0;for(let me=0;me<G;me++){let ye=Math.random()*2-1;I==="brown"?(Z=(Z+.02*ye)/1.02,ee[me]=Z*3.5):I==="pink"?(_e=.99765*_e+ye*.099,re=.963*re+ye*.2965,ve=.57*ve+ye*1.0526,ee[me]=(_e+re+ve+ye*.1848)*.18):ee[me]=ye}}return O},d=(I,G,O="lowpass",X=.7,ee=0)=>{let Z=i.createBufferSource();Z.buffer=I,Z.loop=!0,Z.loopStart=Math.random();let _e=i.createBiquadFilter();_e.type=O,_e.frequency.value=G,_e.Q.value=X;let re=i.createGain();return re.gain.value=ee,Z.connect(_e).connect(re).connect(t),Z.start(),{g:re,f:_e}};function f(I,G){if(s)return;s=!0,i=I,e=G,t=i.createGain(),t.gain.value=1,t.connect(e);let O=u("brown"),X=u("pink");r.pink=X,r.brown=O,r.room=d(O,180,"lowpass",.7,.05),r.city=d(X,500,"bandpass",.5,0),r.cityLow=d(O,120,"lowpass",.7,0),r.rain=null;let ee=i.createOscillator();ee.frequency.value=15734,r.whine=i.createGain(),r.whine.gain.value=0,ee.connect(r.whine).connect(t),ee.start(),setTimeout(A,2e3)}let m=(I,G,O,X,ee)=>{I.gain.setValueAtTime(0,G),I.gain.linearRampToValueAtTime(X,G+O),I.gain.exponentialRampToValueAtTime(1e-4,G+O+ee)};function S(){let I=i.currentTime,G=i.createBufferSource();G.buffer=r.pink;let O=i.createBiquadFilter();O.type="bandpass",O.Q.value=.9;let X=i.createGain(),ee=i.createStereoPanner(),Z=3+Math.random()*3,_e=Math.random()<.5?-1:1;O.frequency.setValueAtTime(260,I),O.frequency.linearRampToValueAtTime(520,I+Z*.5),O.frequency.linearRampToValueAtTime(220,I+Z),ee.pan.setValueAtTime(-.8*_e,I),ee.pan.linearRampToValueAtTime(.8*_e,I+Z),X.gain.setValueAtTime(0,I),X.gain.linearRampToValueAtTime(.16*y.out,I+Z*.5),X.gain.linearRampToValueAtTime(0,I+Z),G.connect(O).connect(X).connect(ee).connect(t),G.start(I),G.stop(I+Z+.1)}function g(){let I=i.currentTime,G=2+(Math.random()*5|0),O=2400+Math.random()*1800,X=i.createStereoPanner();X.pan.value=Math.random()*1.6-.8,X.connect(t);for(let ee=0;ee<G;ee++){let Z=i.createOscillator(),_e=i.createGain(),re=I+ee*(.11+Math.random()*.08);Z.frequency.setValueAtTime(O,re),Z.frequency.exponentialRampToValueAtTime(O*(1.3+Math.random()*.6),re+.06),Z.frequency.exponentialRampToValueAtTime(O*.9,re+.1),m(_e,re,.01,.025*y.out,.1),Z.connect(_e).connect(X),Z.start(re),Z.stop(re+.15)}}function p(){let I=i.currentTime,G=i.createOscillator(),O=i.createOscillator(),X=i.createGain(),ee=i.createGain(),Z=i.createStereoPanner();Z.pan.value=Math.random()*1.4-.7,G.frequency.value=4300+Math.random()*500,O.frequency.value=28+Math.random()*10,X.gain.value=.5,O.connect(X.gain);let _e=.25+Math.random()*.35;ee.gain.setValueAtTime(0,I),ee.gain.linearRampToValueAtTime(.012*y.out,I+.03),ee.gain.setValueAtTime(.012*y.out,I+_e),ee.gain.linearRampToValueAtTime(0,I+_e+.05),G.connect(X).connect(ee).connect(Z).connect(t),G.start(I),O.start(I),G.stop(I+_e+.1),O.stop(I+_e+.1)}function v(){let I=i.currentTime,G=i.createBufferSource();G.buffer=r.pink;let O=i.createBiquadFilter();O.type="highpass",O.frequency.value=3e3;let X=i.createGain();m(X,I,.001,.03,.02),G.connect(O).connect(X).connect(t),G.start(I),G.stop(I+.05)}let y={day:0,out:.3,blinds:1,power:!1},M=0;function A(){i&&(setTimeout(A,250),!n&&(Math.random()<.018*(.4+y.day)&&S(),y.day>.4&&Math.random()<.03*y.day&&g(),y.day<.4&&Math.random()<.12*(1-y.day)&&p(),M++,M%4===0&&v()))}function R(I){if(Object.assign(y,I),!i)return;let G=i.currentTime;y.out=(.35+.65*y.blinds)*(.45+.55*y.day),r.city.g.gain.setTargetAtTime(.05*y.out,G,.5),r.cityLow.g.gain.setTargetAtTime(.06*y.out,G,.5),r.whine.gain.setTargetAtTime(y.power?.0035:0,G,.2)}function _(){o&&(o.pause(),o.removeAttribute("src"),o.load(),o=null),a&&(a.stop(),a=null),l=null,h(null)}function E(I){if(_(),l=I,I.gen){a=TM(i,t,c,I.gen==="tape"?1:I.v||0),h(I);return}o=new Audio,o.preload="none",o.src=I.url,o.volume=n?0:c,o.play().then(()=>h(I,"playing")).catch(()=>h(I,"error")),o.onerror=()=>h(I,"error"),o.onwaiting=()=>h(I,"buffering"),o.onplaying=()=>h(I,"playing"),h(I,"buffering")}function D(){}function w(I){c=I,o&&(o.volume=n?0:I),a&&a.vol(I)}function B(I){n=I,o&&(o.volume=I?0:c),e&&e.gain.setTargetAtTime(I?0:.6,i.currentTime,.05)}return{init:f,update:R,play:E,stop:_,setVol:w,setMuted:B,get current(){return l},set onState(I){h=I},get level(){return a?a.level():o&&!o.paused?.5+.5*Math.random():0}}}function TM(i,e,t,n){let s=i.createGain();s.gain.value=t*.9;let r=i.createBiquadFilter();r.type="lowpass",r.frequency.value=n===1||n===5?2400:3800,s.connect(r).connect(e);let o=i.createDynamicsCompressor();o.connect(s);let a=[{bpm:74,p:[[62,65,69,72],[67,71,74,77],[60,64,67,71],[57,60,64,67]]},{bpm:84,p:[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]]},{bpm:78,p:[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]]},{bpm:68,p:[[64,67,71,74],[60,64,67,71],[57,60,64,67],[59,62,66,69]]},{bpm:90,p:[[55,58,62,65],[53,57,60,63],[51,55,58,62],[50,53,57,60]]},{bpm:62,p:[[49,52,56,59],[54,57,61,64],[47,51,54,57],[52,56,59,63]]}][n|0]||{bpm:74,p:[]},l=a.bpm,c=60/l,h=c/4,u=i.currentTime+.1,d=0,f=!1,m=0,S=a.p,g=w=>440*Math.pow(2,(w-69)/12),p=i.createBuffer(1,i.sampleRate,i.sampleRate);{let w=p.getChannelData(0);for(let B=0;B<w.length;B++)w[B]=Math.random()*2-1}let v=i.createBufferSource();{let w=i.createBuffer(1,i.sampleRate*2,i.sampleRate),B=w.getChannelData(0);for(let G=0;G<B.length;G++)B[G]=Math.random()<9e-4?(Math.random()-.5)*.8:(Math.random()-.5)*.01;v.buffer=w,v.loop=!0;let I=i.createGain();I.gain.value=.35,v.connect(I).connect(s),v.start()}let y=w=>{let B=i.createOscillator(),I=i.createGain();B.frequency.setValueAtTime(120,w),B.frequency.exponentialRampToValueAtTime(42,w+.12),I.gain.setValueAtTime(.9,w),I.gain.exponentialRampToValueAtTime(.001,w+.3),B.connect(I).connect(o),B.start(w),B.stop(w+.32),m=1},M=w=>{let B=i.createBufferSource();B.buffer=p;let I=i.createBiquadFilter();I.type="bandpass",I.frequency.value=1800,I.Q.value=.6;let G=i.createGain();G.gain.setValueAtTime(.45,w),G.gain.exponentialRampToValueAtTime(.001,w+.18),B.connect(I).connect(G).connect(o),B.start(w),B.stop(w+.2)},A=(w,B)=>{let I=i.createBufferSource();I.buffer=p;let G=i.createBiquadFilter();G.type="highpass",G.frequency.value=7e3;let O=i.createGain();O.gain.setValueAtTime(B,w),O.gain.exponentialRampToValueAtTime(.001,w+.05),I.connect(G).connect(O).connect(o),I.start(w),I.stop(w+.06)},R=(w,B,I)=>B.forEach((G,O)=>{let X=i.createOscillator(),ee=i.createOscillator(),Z=i.createGain();X.type="sine",ee.type="triangle",X.frequency.value=g(G),ee.frequency.value=g(G)*2.001;let _e=w+O*.012;Z.gain.setValueAtTime(0,_e),Z.gain.linearRampToValueAtTime(.07,_e+.015),Z.gain.exponentialRampToValueAtTime(.02,_e+.5),Z.gain.exponentialRampToValueAtTime(.001,_e+I);let re=i.createGain();re.gain.value=.25,X.connect(Z),ee.connect(re).connect(Z),Z.connect(o),X.start(_e),ee.start(_e),X.stop(_e+I+.05),ee.stop(_e+I+.05)}),_=(w,B,I)=>{let G=i.createOscillator(),O=i.createGain();G.type="sine",G.frequency.value=g(B-24),O.gain.setValueAtTime(.35,w),O.gain.exponentialRampToValueAtTime(.001,w+I),G.connect(O).connect(o),G.start(w),G.stop(w+I+.05)},E=w=>w%2?h*.18:0;function D(){if(!f){for(;u<i.currentTime+.25;){let w=d%16,B=Math.floor(d/16)%4,I=u+E(w);(w===0||w===10||w===7&&Math.random()<.4)&&y(I),(w===4||w===12)&&M(I+.01),w%2===0?A(I,w%4?.08:.14):Math.random()<.3&&A(I,.04),w===0&&R(I,S[B],c*3.6),w===8&&Math.random()<.6&&R(I,S[B].slice(1).map(G=>G+12),c*1.5),w===0&&_(I,S[B][0],c*1.8),w===10&&_(I,S[B][0]+(Math.random()<.5?7:0),c*1.2),u+=h,d++}m*=.9,setTimeout(D,50)}}return D(),{stop(){f=!0,s.gain.setTargetAtTime(0,i.currentTime,.1),setTimeout(()=>{try{v.stop()}catch{}s.disconnect()},600)},vol(w){s.gain.setTargetAtTime(w*.9,i.currentTime,.05)},level(){return m}}}var wm=new F,wM=new gn,Am=new F,vh=class extends an{constructor(e=document.createElement("div")){super(),this.isCSS3DObject=!0,this.element=e,this.element.style.position="absolute",this.element.style.pointerEvents="auto",this.element.style.userSelect="none",this.element.setAttribute("draggable",!1),this.addEventListener("removed",function(){this.traverse(function(t){t.element&&t.element instanceof t.element.ownerDocument.defaultView.Element&&t.element.parentNode!==null&&t.element.remove()})})}copy(e,t){return super.copy(e,t),this.element=e.element.cloneNode(!0),this}};var cs=new dt,AM=new dt,_h=class{constructor(e={}){let t=this,n,s,r,o,a={camera:{style:""},objects:new WeakMap},l=e.element!==void 0?e.element:document.createElement("div");l.style.overflow="hidden",this.domElement=l;let c=document.createElement("div");c.style.transformOrigin="0 0",c.style.pointerEvents="none",l.appendChild(c);let h=document.createElement("div");h.style.transformStyle="preserve-3d",c.appendChild(h),this.getSize=function(){return{width:n,height:s}},this.render=function(g,p){let v=p.projectionMatrix.elements[5]*o;p.view&&p.view.enabled?(c.style.transform=`translate( ${-p.view.offsetX*(n/p.view.width)}px, ${-p.view.offsetY*(s/p.view.height)}px )`,c.style.transform+=`scale( ${p.view.fullWidth/p.view.width}, ${p.view.fullHeight/p.view.height} )`):c.style.transform="",g.matrixWorldAutoUpdate===!0&&g.updateMatrixWorld(),p.parent===null&&p.matrixWorldAutoUpdate===!0&&p.updateMatrixWorld();let y,M;p.isOrthographicCamera&&(y=-(p.right+p.left)/2,M=(p.top+p.bottom)/2);let A=p.view&&p.view.enabled?p.view.height/p.view.fullHeight:1,R=p.isOrthographicCamera?`scale( ${A} )scale(`+v+")translate("+u(y)+"px,"+u(M)+"px)"+d(p.matrixWorldInverse):`scale( ${A} )translateZ(`+v+"px)"+d(p.matrixWorldInverse),E=(p.isPerspectiveCamera?"perspective("+v+"px) ":"")+R+"translate("+r+"px,"+o+"px)";a.camera.style!==E&&(h.style.transform=E,a.camera.style=E),S(g,g,p,R)},this.setSize=function(g,p){n=g,s=p,r=n/2,o=s/2,l.style.width=g+"px",l.style.height=p+"px",c.style.width=g+"px",c.style.height=p+"px",h.style.width=g+"px",h.style.height=p+"px"};function u(g){return Math.abs(g)<1e-10?0:g}function d(g){let p=g.elements;return"matrix3d("+u(p[0])+","+u(-p[1])+","+u(p[2])+","+u(p[3])+","+u(p[4])+","+u(-p[5])+","+u(p[6])+","+u(p[7])+","+u(p[8])+","+u(-p[9])+","+u(p[10])+","+u(p[11])+","+u(p[12])+","+u(-p[13])+","+u(p[14])+","+u(p[15])+")"}function f(g){let p=g.elements;return"translate(-50%,-50%)"+("matrix3d("+u(p[0])+","+u(p[1])+","+u(p[2])+","+u(p[3])+","+u(-p[4])+","+u(-p[5])+","+u(-p[6])+","+u(-p[7])+","+u(p[8])+","+u(p[9])+","+u(p[10])+","+u(p[11])+","+u(p[12])+","+u(p[13])+","+u(p[14])+","+u(p[15])+")")}function m(g){g.isCSS3DObject&&(g.element.style.display="none");for(let p=0,v=g.children.length;p<v;p++)m(g.children[p])}function S(g,p,v,y){if(g.visible===!1){m(g);return}if(g.isCSS3DObject){let M=g.layers.test(v.layers)===!0,A=g.element;if(A.style.display=M===!0?"":"none",M===!0){g.onBeforeRender(t,p,v);let R;g.isCSS3DSprite?(cs.copy(v.matrixWorldInverse),cs.transpose(),g.rotation2D!==0&&cs.multiply(AM.makeRotationZ(g.rotation2D)),g.matrixWorld.decompose(wm,wM,Am),cs.setPosition(wm),cs.scale(Am),cs.elements[3]=0,cs.elements[7]=0,cs.elements[11]=0,cs.elements[15]=1,R=f(cs)):R=f(g.matrixWorld);let _=a.objects.get(g);if(_===void 0||_.style!==R){A.style.transform=R;let E={style:R};a.objects.set(g,E)}A.parentNode!==h&&h.appendChild(A),g.onAfterRender(t,p,v)}}for(let M=0,A=g.children.length;M<A;M++)S(g.children[M],p,v,y)}}};var Rm="n0ise-room-tv",Rn={x:2.3,y:1.6,z:-2.47,w:1.04,h:.585};function RM(i){if(i=(i||"").trim(),!i)return null;let e=i.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/);if(e){let t=(i.match(/[?&]t=(\d+)/)||[])[1];return{kind:"frame",src:`https://www.youtube-nocookie.com/embed/${e[1]}?autoplay=1&playsinline=1&rel=0&modestbranding=1${t?"&start="+t:""}`}}return e=i.match(/vimeo\.com\/(?:video\/)?(\d+)/),e?{kind:"frame",src:`https://player.vimeo.com/video/${e[1]}?autoplay=1`}:(e=i.match(/twitch\.tv\/(\w+)/),e?{kind:"frame",src:`https://player.twitch.tv/?channel=${e[1]}&parent=${location.hostname}`}:/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(i)?{kind:"video",src:i}:/^https:\/\//.test(i)?{kind:"frame",src:i}:null)}function Cm(i,{interactive:e}){let t=new ut;t.position.set(Rn.x,Rn.y,Rn.z),i.add(t);let n=new xe(new xt(Rn.w+.018,Rn.h+.018,.022),new $t({color:789518,roughness:.35,clearcoat:.4}));t.add(n);let s=new $t({color:328966,roughness:.08,clearcoat:1,clearcoatRoughness:.05,emissive:0}),r=new xe(new qt(Rn.w,Rn.h),s);r.position.z=.0116,t.add(r);let o=new xe(new xn(.003,8,8),new Xt({color:16719904}));o.position.set(Rn.w/2-.01,-Rn.h/2-.005,.012),t.add(o);let a=new xe(new xt(.08,.08,.04),new pn({color:546,metalness:.6,roughness:.4}));a.position.z=-.03,t.add(a),n.castShadow=!0,t.traverse(y=>y.userData.action="tv"),e.push(t);let l=(new wa,null),c=new vn(10469631,0,2.2,2);c.position.set(Rn.x,Rn.y,Rn.z+.35),i.add(c);let h=new _h;h.setSize(innerWidth,innerHeight);let u=h.domElement;u.id="css3d",document.body.insertBefore(u,document.getElementById("grain"));let d=new Ms,f=null,m=1280;function S(y){g();let M=document.createElement("div");M.className="tvwrap",M.style.width=m+"px",M.style.height=Math.round(m*Rn.h/Rn.w)+"px";let A;y.kind==="video"?(A=document.createElement("video"),A.src=y.src,A.autoplay=!0,A.controls=!0,A.playsInline=!0,A.loop=!0):(A=document.createElement("iframe"),A.src=y.src,A.allow="autoplay; encrypted-media; picture-in-picture; fullscreen",A.allowFullscreen=!0,A.referrerPolicy="strict-origin-when-cross-origin",A.title="TV"),M.appendChild(A),f=new vh(M);let R=Rn.w/m;f.scale.setScalar(R),f.position.set(Rn.x,Rn.y,Rn.z+.012),d.add(f),o.material.color.set(3211104),c.intensity=.5,s.emissive.set(659488)}function g(){f&&(d.remove(f),f.element.remove(),f=null),o.material.color.set(16719904),c.intensity=0,s.emissive.set(0)}let p=null;try{p=localStorage.getItem(Rm)}catch{}let v=!0;return{group:t,get on(){return!!f},get last(){return p},play(y){let M=RM(y);if(!M)return!1;p=y;try{localStorage.setItem(Rm,y)}catch{}return S(M),!0},off:g,setVisible(y){v=y,u.style.visibility=y?"visible":"hidden"},setInteractive(y){u.classList.toggle("live",y)},render(y){f&&v&&(c.intensity=.35+Math.random()*.15,h.render(d,y))},resize(){h.setSize(innerWidth,innerHeight)},viewPose(){return{pos:new F(Rn.x-.15,Rn.y-.05,Rn.z+1.25),look:new F(Rn.x,Rn.y,Rn.z),fov:50}}}}var Fd={monitor:[.32,1.32,-2],shelf:[2.78,2.02,-1.2],window:[-2.2,1.25,-2.3],park:[2.1,1.1,.1],wall:[-2.5,1.9,-.4],tv:[2.32,2.1,-2.3],chair:[.3,1.1,-1],lamp:[-.7,1.35,-2]},Pm=[[-1.75,.55,-2.15,"behind the plant"],[0,.18,-2.25,"under the desk"],[2.86,1.88,-.5,"between the books"],[2.15+.333,.83,.1+.117,"in the bowl"],[-2.6,.62,-.05,"on the stool"],[1.1,.62,-2.2,"in the bin"]],CM={hello:["Oh. Hi.","You came back.","It's quieter in here than in Studio."],idle:["I like this room.","Have you looked out the window at night?","The tape in the drawer is mine. Don't tell anyone.","Try the blacklight with the lamps off.","Type my name. Well, the room's name.","Somewhere there's a letter under the desk.","The plank goes all the way up to the table."],skate:["Go!","Grind the bowl. Round and round.","I can't skate. No feet."],paint:["Ooh, colour.","Hold still and it drips."],pick:["Looking at that one.","Careful, that's fragile. Probably."],night:["Zzz.","\u2026five more minutes."],caught:["Hey!","You found me.","Okay okay, I'll come out."]},Qs=i=>{let e=CM[i];return e[Math.random()*e.length|0]};function PM(){return globalThis.N0body?Promise.resolve(globalThis.N0body):new Promise((i,e)=>{let t=document.createElement("script");t.src="studio-app/n0body.js",t.onload=()=>{try{i(globalThis.N0body||(0,eval)("N0body"))}catch(n){e(n)}},t.onerror=e,document.head.appendChild(t)})}function Im({scene:i,camera:e,interactive:t,toast:n,onCaught:s}){let r=document.createElement("canvas");r.width=r.height=160,r.setAttribute("aria-hidden","true"),r.style.cssText="position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none;z-index:0",document.body.appendChild(r);let o=new vi(r);o.colorSpace=tn,o.minFilter=Bn;let a=new cn({uniforms:{map:{value:o},tint:{value:new $e(1,1,1)},op:{value:1}},transparent:!0,depthWrite:!1,blending:Xn,vertexShader:"varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}",fragmentShader:"uniform sampler2D map;uniform vec3 tint;uniform float op;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;c=max(c-vec3(.12),0.)*1.25;gl_FragColor=vec4(c*tint*op,1.);}"}),l=new xe(new qt(1,1),a);l.scale.setScalar(.34),l.renderOrder=5,l.userData={action:"ghost",noCast:!0},l.frustumCulled=!1,i.add(l),t.push(l);let c=new vn(14674175,.12,1.4,2);i.add(c);let h=document.createElement("div");h.id="ghostSay",document.body.appendChild(h);let u=null,d="monitor",f=new F(...Fd.monitor),m=f.clone(),S=null,g=0,p=0,v=8,y=null,M=!1;l.position.copy(m),PM().then(w=>{u=w.create({canvas:r,size:160,options:{effect:"DITHER",reverse:!0},ignoreReduced:!1}),u.setMood&&u.setMood("CURIOUS"),setTimeout(()=>A(Qs("hello")),2500)}).catch(()=>{l.visible=!1});function A(w,B=3.2){w&&(h.textContent=w,h.classList.add("on"),p=B)}function R(w){d=w,f.set(...Fd[w]),S=null}function _(){let w=Pm[Math.random()*Pm.length|0];S=w,f.set(w[0],w[1],w[2])}let E=new F,D={get obj(){return l},react(w){if(u){try{u.react(w)}catch{}M&&w!=="idle"&&(M=!1)}},say:A,poke(){u&&(u.poke&&u.poke(),S?(g++,A(Qs("caught")),g>=3&&s&&s(),n&&n(`Found N0BODY ${S[3]} \xB7 ${Math.min(g,3)}/3`),S=null,R("monitor"),setTimeout(()=>_(),9e3)):(A(Qs(Math.random()<.5?"idle":"hello")),Math.random()<.5&&setTimeout(()=>{_(),A("Bet you can't find me.",2)},2200)))},follow(w){y=w},nudge(w){w==="paint"?(R("wall"),A(Qs("paint"))):w==="pick"?A(Qs("pick")):w==="skate"&&A(Qs("skate"))},tick(w,B,{night:I,state:G}){if(y){y.getWorldPosition(E);let X=new F().setFromMatrixColumn(e.matrixWorld,0);f.copy(E).addScaledVector(X,.16+Math.sin(B*.7)*.03).add(new F(0,.13+Math.sin(B*1.1)*.02,0))}else if(!S&&(v-=w,v<=0))if(v=14+Math.random()*16,Math.random()<.35)_();else{let X=Object.keys(Fd);R(X[Math.random()*X.length|0]),Math.random()<.4&&!I&&A(Qs("idle"))}m.lerp(f,1-Math.exp(-w*(y?3:1.1))),l.position.copy(m),l.position.y+=Math.sin(B*1.6)*.025;let O=y?.07:S?.16:.34;if(l.scale.setScalar(l.scale.x+(O-l.scale.x)*Math.min(1,w*3)),a.uniforms.op.value=S?.55:1,c.position.copy(l.position),c.intensity=(I?.35:.08)*(S?.3:1)*(y?.06:1),I&&!M&&!y&&Math.random()<w*.01&&u){M=!0;try{u.setMood("SLEEP")}catch{}A(Qs("night"),2)}if(u&&u.frames!==D._f&&(D._f=u.frames,o.needsUpdate=!0),y&&p>0&&(p=Math.min(p,1.2)),p>0){p-=w,E.copy(l.position),E.y+=l.scale.y*.6,E.project(e);let X=E.z<1&&Math.abs(E.x)<1.1&&Math.abs(E.y)<1.1&&G!=="site";h.style.transform=`translate(${(E.x+1)/2*innerWidth}px,${(1-E.y)/2*innerHeight}px) translate(-50%,-120%)`,h.style.opacity=X?1:0,p<=0&&h.classList.remove("on")}}};return D}var Lm={zine:{title:"n0ise zine #3",secret:"zine",pages:["<h3>How to degauss</h3><p>Old monitors build up magnetism and the colours bruise at the corners. The fix is a button that sends a big decaying current through a coil round the tube. You hear a <i>thunk</i> and a hum, the picture wobbles, and the colour comes back clean.</p><p>Every time you switch on the monitor in this room, it degausses. Listen for it.</p>","<h3>The noise floor</h3><p>Every recording has a level below which there is only hiss: the noise floor. Most people spend their time trying to get above it.</p><p>We think the interesting stuff lives down there. Grain, static, the room tone between songs. Turn the radio off and listen to the room for a minute.</p>","<h3>Skate the room</h3><p>Free skate starts on the floor. The plank by the table goes all the way up. The table edge is grindable all the way round. The bowl has steel coping: ride it in a circle long enough and something happens.</p><p>Five letters are hidden around the room. One is somewhere you would only look if you were very small.</p>","<h3>N0BODY speaks</h3><p>Specimen 003 started in Studio, watching layers. It got bored and moved in here. It likes the monitor, the window at night, and hiding.</p><p>If you see a faint dithered shape somewhere strange, click it. It pretends to be annoyed. It is not annoyed.</p>",'<h3>Back page</h3><p>Things we know are in this room: a tape nobody admits to, a photo under the keyboard, writing that only shows in the dark, and a record that says do not play.</p><p class="sig">\u2014 made at night, photocopied at the library, left on the floor for you</p>']},sketch:{title:"sketchbook",pages:['<h3>p. 1</h3><p class="hand">ideas for the room:<br>\xB7 window you can actually look out of<br>\xB7 a radio that plays real stations<br>\xB7 the ghost should live here<br>\xB7 skateable floor??</p>','<h3>p. 7</h3><p class="hand">CRT colour test: red bleeds, green is sharp, blue is soft. Shadow mask = tiny dots. The phosphor glow lingers. Try scanline depth 55.</p>','<h3>p. 12</h3><p class="hand">trick list:<br>hold space, let go = ollie<br>J + arrow = flip (\u2190 kick, \u2192 heel, \u2191 tre, \u2193 varial)<br>K + arrow = grab<br>shift = manual (balance!)<br>Q / E spin \xB7 on vert you come back down by yourself</p>','<h3>p. 13</h3><p class="hand">the bowl: 2.7 high, steel coping, 4.2 radius. Grind it all the way round and do not look at the balance bar.</p>']}};var yh=class extends Ms{constructor(){super(),this.name="RoomEnvironment",this.position.y=-3.5;let e=new xt;e.deleteAttribute("uv");let t=new pn({side:Un}),n=new pn,s=new vn(16777215,900,28,2);s.position.set(.418,16.199,.3),this.add(s);let r=new xe(e,t);r.position.set(-.757,13.219,.717),r.scale.set(31.713,28.305,28.591),this.add(r);let o=new Ai(e,n,6),a=new an;a.position.set(-10.906,2.009,1.846),a.rotation.set(0,-.195,0),a.scale.set(2.328,7.905,4.651),a.updateMatrix(),o.setMatrixAt(0,a.matrix),a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),a.updateMatrix(),o.setMatrixAt(1,a.matrix),a.position.set(6.167,.857,7.803),a.rotation.set(0,.561,0),a.scale.set(3.927,6.285,3.687),a.updateMatrix(),o.setMatrixAt(2,a.matrix),a.position.set(-2.017,.018,6.124),a.rotation.set(0,.333,0),a.scale.set(2.002,4.566,2.064),a.updateMatrix(),o.setMatrixAt(3,a.matrix),a.position.set(2.291,-.756,-2.621),a.rotation.set(0,-.286,0),a.scale.set(1.546,1.552,1.496),a.updateMatrix(),o.setMatrixAt(4,a.matrix),a.position.set(-2.193,-.369,-5.547),a.rotation.set(0,.516,0),a.scale.set(3.875,3.487,2.986),a.updateMatrix(),o.setMatrixAt(5,a.matrix),this.add(o);let l=new xe(e,wo(50));l.position.set(-16.116,14.37,8.208),l.scale.set(.1,2.428,2.739),this.add(l);let c=new xe(e,wo(50));c.position.set(-16.109,18.021,-8.207),c.scale.set(.1,2.425,2.751),this.add(c);let h=new xe(e,wo(17));h.position.set(14.904,12.198,-1.832),h.scale.set(.15,4.265,6.331),this.add(h);let u=new xe(e,wo(43));u.position.set(-.462,8.89,14.52),u.scale.set(4.38,5.441,.088),this.add(u);let d=new xe(e,wo(20));d.position.set(3.235,11.486,-12.541),d.scale.set(2.5,2,.1),this.add(d);let f=new xe(e,wo(100));f.position.set(0,20,0),f.scale.set(1,.1,1),this.add(f)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function wo(i){return new ya({color:0,emissive:16777215,emissiveIntensity:i})}var tl=class i extends xe{constructor(){let e=i.SkyShader,t=new cn({name:e.name,uniforms:ei.clone(e.uniforms),vertexShader:e.vertexShader,fragmentShader:e.fragmentShader,side:Un,depthWrite:!1});super(new xt(1,1,1),t),this.isSky=!0}};tl.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new F},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0}},vertexShader:`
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

		}`};var hs=i=>new $e(i),Ao=(i,e,t)=>{let n=Math.min(1,Math.max(0,(t-i)/(e-i)));return n*n*(3-2*n)},Ro=()=>{let i=new Date;return i.getHours()+i.getMinutes()/60+i.getSeconds()/3600},Sn=-9.5;function Dm(i,{center:e,mobile:t}){let n=new ut;i.add(n);let s=new tl;s.scale.setScalar(900),n.add(s);let r=s.material.uniforms;Object.assign(r.turbidity,{value:4.5}),r.rayleigh.value=1.4,r.mieCoefficient.value=.004,r.mieDirectionalG.value=.82,r.cloudCoverage.value=.42,r.cloudDensity.value=.5,r.cloudElevation.value=.6,r.gain={value:1},r.night={value:0},r.moonDir={value:new F(0,1,0)},s.material.fragmentShader=s.material.fragmentShader.replace("uniform float time;",`uniform float time;uniform float gain;uniform float night;uniform vec3 moonDir;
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
     gl_FragColor = vec4( texColor, 1.0 );`);let o=n.children.length,a=q=>new pn(q),l=(q,W,k)=>{let j=document.createElement("canvas");j.width=q,j.height=W,k(j.getContext("2d"),q,W);let N=new vi(j);return N.colorSpace=tn,N.anisotropy=8,N},c=9,h=()=>(c=c*16807%2147483647)/2147483647,u=l(1024,256,(q,W,k)=>{q.fillStyle="#2b2b2e",q.fillRect(0,0,W,k);for(let j=0;j<9e3;j++)q.fillStyle=`rgba(${120+h()*80|0},${120+h()*80|0},${120+h()*80|0},.08)`,q.fillRect(h()*W,h()*k,2,2);q.fillStyle="#d8c890";for(let j=0;j<W;j+=64)q.fillRect(j,k/2-3,34,6);q.fillStyle="#bbb",q.fillRect(0,10,W,4),q.fillRect(0,k-14,W,4)});u.wrapS=Vn,u.repeat.set(12,1);let d=new xe(new qt(240,9),a({map:u,roughness:.85}));d.rotation.x=-Math.PI/2,d.position.set(0,Sn,-9),d.receiveShadow=!0,n.add(d);let f=a({color:7828332,roughness:.9});[[-3.2,4],[-14.8,4]].forEach(([q,W])=>{let k=new xe(new xt(240,.18,W),f);k.position.set(0,Sn+.09,q),k.receiveShadow=!0,n.add(k)});let m=new xe(new qt(600,600),a({color:2237982,roughness:1}));m.rotation.x=-Math.PI/2,m.position.set(0,Sn-.02,-200),n.add(m);let S=(q,W)=>l(256,512,(k,j,N)=>{if(k.fillStyle=q?"#000":W,k.fillRect(0,0,j,N),!q)for(let Q=0;Q<4e3;Q++)k.fillStyle=`rgba(0,0,0,${h()*.08})`,k.fillRect(h()*j,h()*N,3,3);for(let Q=14;Q<N-20;Q+=32)for(let J=12;J<j-20;J+=30)q?h()<.24&&(k.fillStyle=["#ffcf86","#ffe4b0","#bcd8ff","#ffb070","#fff3d6"][h()*5|0],k.globalAlpha=.55+h()*.45,k.fillRect(J+3,Q+4,13,15),k.globalAlpha=1,h()<.4&&(k.fillStyle="rgba(0,0,0,.6)",k.fillRect(J+2,Q+2,7,20))):(k.fillStyle="#1b2028",k.fillRect(J,Q,20,24),k.fillStyle="rgba(160,190,220,.25)",k.fillRect(J+2,Q+2,8,10),k.fillStyle="rgba(255,255,255,.35)",k.fillRect(J-1,Q+24,22,2))}),g=["#8a5a44","#7a6a5a","#a07a5a","#5b5550","#9a8f80","#6e4a3a","#b8a890"],p=[],v=(q,W,k,j,N,Q)=>{let J=S(!1,g[Q%g.length]),b=S(!0);[J,b].forEach(he=>{he.wrapS=he.wrapT=Vn,he.repeat.set(Math.max(.3,k/20),N/45)});let L=a({map:J,emissiveMap:b,emissive:16777215,emissiveIntensity:0,roughness:.85}),z=new xe(new xt(k,N,j),L);z.position.set(q,Sn+N/2,W),z.castShadow=z.receiveShadow=!0,n.add(z),p.push(L);let ce=new xe(new xt(k+.3,.4,j+.3),a({color:3815478,roughness:.9}));if(ce.position.set(q,Sn+N+.2,W),n.add(ce),h()<.5){let he=new xe(new Lt(.9,.9,1.6,12),a({color:5917242,roughness:.9}));he.position.set(q+k*.2,Sn+N+1.2,W),n.add(he)}},y=["#1d3b2f","#3b1d24","#22283b","#3a2f1a","#2a2a2a"].map((q,W)=>l(256,128,(k,j,N)=>{k.fillStyle=q,k.fillRect(0,0,j,N),k.fillStyle=["#e9d8a6","#f2f2f2","#ffcf86","#a6e3d8","#ff8f70"][W],k.font="bold 30px Arial",k.textAlign="center",k.fillText(["DELI","LAUNDRY","BOOKS","RECORDS","PIZZA"][W],j/2,38),k.fillStyle="#0d1014",k.fillRect(10,52,j-20,N-58),k.fillStyle="rgba(255,220,160,.5)";for(let Q=0;Q<7;Q++)k.fillRect(20+h()*(j-60),60+h()*40,10+h()*24,8+h()*20);k.fillStyle="rgba(255,255,255,.18)",k.fillRect(14,56,j*.35,4)})),M=y.map(q=>{let W=q.image,k=document.createElement("canvas");k.width=W.width,k.height=W.height;let j=k.getContext("2d");j.drawImage(W,0,0),j.globalCompositeOperation="multiply",j.fillStyle="#bbb",j.fillRect(0,0,k.width,k.height);let N=new vi(k);return N.colorSpace=tn,N}),A=y.map((q,W)=>a({map:q,emissiveMap:M[W],emissive:16777215,emissiveIntensity:0,roughness:.4})),R=a({color:4867136,roughness:.8}),_=a({color:1842464,metalness:.5,roughness:.6}),E=[8003359,2050606,2240591,7033888],D=-70;for(;D<70;){let q=7+h()*10,W=6.5+h()*6.5,k=D+q/2,j=-19;v(k,-25,q,12,W,h()*9|0);let N=h()*5|0,Q=new xe(new qt(q*.86,3),A[N]);Q.position.set(k,Sn+1.7,j+.03),n.add(Q);let J=new xe(new xt(q*.8,.08,1.1),a({color:E[h()*4|0],roughness:.9}));if(J.position.set(k,Sn+3.35,j+.55),J.rotation.x=.25,n.add(J),[[Sn+3.6,.25,.3],[Sn+W-.25,.5,.6]].forEach(([b,L,z])=>{let ce=new xe(new xt(q+.1,L,z),R);ce.position.set(k,b,j+z/2),n.add(ce)}),h()<.5&&W>8.5){let b=k+(h()-.5)*q*.3;for(let L=Sn+6.2;L<Sn+W-1;L+=2.9){let z=new xe(new xt(2.6,.06,1),_);z.position.set(b,L,j+.5),n.add(z);let ce=new xe(new xt(2.6,.9,.03),_);ce.position.set(b,L+.45,j+1),n.add(ce);let he=new xe(new xt(.4,3.1,.04),_);he.position.set(b+.9,L-1.4,j+.75),he.rotation.x=.3,n.add(he)}}D+=q+.1}for(let q=0;q<26;q++)v(-110+q*9+h()*4,-60-h()*30,9+h()*8,10+h()*8,22+h()*50,h()*9|0);let w=l(2048,256,(q,W,k)=>{let j=0;for(;j<W;){let N=20+h()*50,Q=40+h()*190;q.fillStyle="#fff",q.fillRect(j,k-Q,N,Q),h()<.2&&q.fillRect(j+N/2-1,k-Q-30,2,30),j+=N+h()*4}}),B=l(2048,256,(q,W,k)=>{q.fillStyle="#000",q.fillRect(0,0,W,k);for(let j=0;j<2600;j++)q.fillStyle=["#ffd890","#fff0c8","#9fc8ff"][h()*3|0],q.globalAlpha=h(),q.fillRect(h()*W,k-h()*180,2,2);q.globalAlpha=1}),I=new Xt({map:w,transparent:!0,color:7042180,fog:!1,depthWrite:!1,side:Un,alphaTest:.5}),G=new Xt({map:B,transparent:!0,blending:Xn,fog:!1,depthWrite:!1,side:Un,opacity:0}),O=new Lt(260,260,60,64,1,!0,Math.PI*.65,Math.PI*.7),X=new xe(O,I),ee=new xe(O,G);X.position.set(0,Sn+28,0),ee.position.copy(X.position),ee.scale.setScalar(.999),n.add(X,ee);let Z=a({color:2763824,metalness:.6,roughness:.5}),_e=new pn({color:546,emissive:16757596,emissiveIntensity:0}),re=l(64,64,q=>{let W=q.createRadialGradient(32,32,0,32,32,32);W.addColorStop(0,"rgba(255,200,130,1)"),W.addColorStop(.25,"rgba(255,170,90,.45)"),W.addColorStop(1,"rgba(255,150,60,0)"),q.fillStyle=W,q.fillRect(0,0,64,64)}),ve=new zi({map:re,blending:Xn,depthWrite:!1,transparent:!0,opacity:0,fog:!1}),me=[];[[-4.6,-1,3],[-13.4,1,-2]].forEach(([q,W,k])=>{for(let j=-7;j<=7;j++){let N=j*10+k,Q=new xe(new Lt(.07,.12,6,8),Z);Q.position.set(N,Sn+3,q),n.add(Q);let J=new xe(new Lt(.2,.24,.7,8),Z);J.position.set(N,Sn+.35,q),n.add(J);let b=new xe(new xt(.07,.07,1.4),Z);b.position.set(N,Sn+5.95,q+W*.65),n.add(b);let L=new xe(new xt(.4,.14,.6),_e);L.position.set(N,Sn+5.9,q+W*1.3),n.add(L);let z=new Ji(ve);z.scale.set(3,3,1),z.position.set(N,Sn+5.75,q+W*1.3),n.add(z),me.push([N,q+W*1.3])}});let ye=l(128,128,q=>{let W=q.createRadialGradient(64,64,0,64,64,64);W.addColorStop(0,"rgba(255,180,100,.9)"),W.addColorStop(1,"rgba(255,150,60,0)"),q.fillStyle=W,q.fillRect(0,0,128,128)}),Fe=new Xt({map:ye,transparent:!0,blending:Xn,depthWrite:!1,opacity:0,fog:!1});me.forEach(([q,W])=>{let k=new xe(new qt(9,9),Fe);k.rotation.x=-Math.PI/2,k.position.set(q,Sn+.2,W),n.add(k)});let pe=a({color:3878178,roughness:1}),we=l(256,256,(q,W,k)=>{q.clearRect(0,0,W,k);for(let j=0;j<150;j++){let N=h()*6.28,Q=Math.sqrt(h())*108,J=128+Math.cos(N)*Q,b=128+Math.sin(N)*Q;q.save(),q.translate(J,b),q.rotate(h()*6.28);let L=60+h()*70|0;q.fillStyle=`rgb(${L*.45|0},${L},${L*.35|0})`,q.beginPath(),q.ellipse(0,0,7+h()*4,3.5+h()*2,0,0,6.28),q.fill(),q.restore()}}),Ie={value:0},Xe=a({map:we,alphaTest:.45,side:_n,roughness:.8});Xe.onBeforeCompile=q=>{q.uniforms.uT=Ie,q.vertexShader=`uniform float uT;
`+q.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vec3 ip=instanceMatrix[3].xyz;float gw=sin(uT*.9+ip.x*.07)*.5+.5;float w=(sin(uT*1.6+ip.x*.4+ip.y*.9)*.07+sin(uT*4.3+ip.z*2.1+position.x*3.)*.025)*(.4+gw);transformed.x+=w*(1.+position.y*.6);transformed.y+=w*.4*position.x;`)};let Ce=[];for(let q=-7;q<=7;q++)Ce.push([q*11-4+h()*3,-16.2]),Math.abs(q*11+2)>6&&Ce.push([q*11+2+h()*2,-2.6]);let Oe=34,st=new Ai(new qt(1.5,1.5),Xe,Ce.length*Oe);st.castShadow=!0;let qe=new dt,it=new gn,de=new ui,Y=new F,K=new F,x=0,Me=[];Ce.forEach(([q,W])=>{let k=3+h()*1.2,j=1.7+h()*.6,N=new ut;N.position.set(q,Sn,W),n.add(N),Me.push(N);let Q=new xe(new Lt(.12,.2,k,7),pe);Q.position.y=k/2,Q.castShadow=!0,N.add(Q);for(let J=0;J<4;J++){let b=1.2+h()*.6,L=new xe(new Lt(.04,.08,b,5),pe),z=J*1.57+h()*.6;L.position.set(Math.cos(z)*b*.3,k-.3+h()*.5,Math.sin(z)*b*.3),L.rotation.set(Math.sin(z)*.8,0,-Math.cos(z)*.8),N.add(L)}for(let J=0;J<Oe;J++){let b=h()*6.28,L=h()*2-1,z=Math.cbrt(h());Y.set(q+Math.cos(b)*Math.sqrt(1-L*L)*j*z,Sn+k+.7+L*j*.8*z,W+Math.sin(b)*Math.sqrt(1-L*L)*j*z),de.set(h()*6.28,h()*6.28,h()*6.28),it.setFromEuler(de);let ce=.8+h()*.6;K.set(ce,ce,ce),qe.compose(Y,it,K),st.setMatrixAt(x++,qe)}}),st.instanceMatrix.needsUpdate=!0,n.add(st);let Te=new xe(new xt(240,.12,.9),a({color:3096612,roughness:1}));Te.position.set(0,Sn+.2,-1.6),n.add(Te);{n.updateMatrixWorld(!0);let q=new dt().copy(n.matrixWorld).invert(),W=new Map;n.children.slice(o).forEach(k=>k.traverse(j=>{j.isMesh&&!j.isInstancedMesh&&!Array.isArray(j.material)&&j.geometry.index&&(W.get(j.material)||W.set(j.material,[]).get(j.material)).push(j)})),W.forEach((k,j)=>{if(k.length<2)return;let N=k.map(b=>{let L=b.geometry.clone();for(let z of Object.keys(L.attributes))["position","normal","uv"].includes(z)||L.deleteAttribute(z);return L.applyMatrix4(new dt().multiplyMatrices(q,b.matrixWorld))}),Q=fm(N,!1);if(!Q)return;let J=new xe(Q,j);J.castShadow=k.some(b=>b.castShadow),J.receiveShadow=k.some(b=>b.receiveShadow),J.renderOrder=k[0].renderOrder,k.forEach(b=>b.parent.remove(b)),n.add(J)})}let Ke=[9051164,1846346,14211280,2236962,5267562,11569706],He=q=>{let W=new ut,k=a({color:q,metalness:.6,roughness:.35}),j=new xe(new xt(4.2,.75,1.8),k);j.position.y=.65,W.add(j);let N=new xe(new xt(2.2,.6,1.6),a({color:1053720,metalness:.8,roughness:.15}));N.position.set(-.2,1.3,0),W.add(N);let Q=a({color:273,roughness:.8});return[[-1.3,.85],[1.3,.85],[-1.3,-.85],[1.3,-.85]].forEach(([J,b])=>{let L=new xe(new Lt(.34,.34,.25,12),Q);L.rotation.x=Math.PI/2,L.position.set(J,.34,b),W.add(L)}),W.traverse(J=>{J.isMesh&&(J.castShadow=!0)}),W};for(let q=0;q<7;q++){let W=He(Ke[q%6]);W.position.set(-50+q*15+h()*5,Sn,-5.9),n.add(W)}let Ze=new zi({map:re,color:15660287,blending:Xn,depthWrite:!1,transparent:!0,fog:!1}),ft=new zi({map:re,color:16719904,blending:Xn,depthWrite:!1,transparent:!0,fog:!1}),tt=[0,1,2,3].map(q=>{let W=He(Ke[(q*2+1)%6]),k=q%2?1:-1;return W.userData={dir:k,sp:8+h()*6,x:-80+h()*160,lane:k>0?-7.6:-10.4},W.rotation.y=k>0?0:Math.PI,[[2.15,.55],[2.15,-.55]].forEach(([j,N])=>{let Q=new Ji(Ze);Q.position.set(j,.7,N),Q.scale.setScalar(.9),W.add(Q)}),[[-2.15,.6],[-2.15,-.6]].forEach(([j,N])=>{let Q=new Ji(ft);Q.position.set(j,.75,N),Q.scale.setScalar(.5),W.add(Q)}),n.add(W),W}),V=[];{let q=[2763312,6957610,2771562,13154458,3824186,9071146,1118481,11553386],W=[14725258,9067066,13146746,5913130,1578e4];for(let k=0;k<18;k++){let j=new ut,N=a({color:q[k%q.length],roughness:.85}),Q=a({color:2237482,roughness:.9}),J=new xe(new ca(.22,.62,4,8),N);J.position.y=1.15,j.add(J);let b=new xe(new xn(.12,10,8),a({color:W[k%W.length],roughness:.7}));b.position.y=1.68,j.add(b);let L=[0,1].map(ce=>{let he=new ut;he.position.set(0,.85,ce?.1:-.1);let te=new xe(new xt(.12,.85,.12),Q);return te.position.y=-.42,he.add(te),j.add(he),he});if(k%4===0){let ce=new xe(new xt(.6,.3,.22),a({color:[9071178,546,15261904][k%3],roughness:.9}));ce.position.set(.9,.35,.25),j.add(ce)}if(k%5===1){let ce=new xe(new bs(.55,.25,12),a({color:273,roughness:.5}));ce.position.y=2.1,j.add(ce)}j.traverse(ce=>{ce.isMesh&&(ce.castShadow=!0)});let z=k%2?1:-1;j.userData={dir:z,sp:1.1+h()*.6,x:-70+h()*140,z:k%2?-2.6-h()*1.2:-14.2-h()*1.2,L,ph:h()*6},j.rotation.y=z>0?0:Math.PI,n.add(j),V.push(j)}}let _t=new Ji(new zi({map:re,color:16728128,blending:Xn,depthWrite:!1,transparent:!0,fog:!1}));_t.scale.setScalar(1.5),n.add(_t),i.fog=new Qo(10466508,.0042);let nt=new $s(16773312,0);nt.castShadow=!0,nt.target.position.set(-.5,.6,-1.2),i.add(nt,nt.target),Object.assign(nt.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),nt.shadow.bias=-3e-4,nt.shadow.normalBias=.03;let ct=new $s(9085183,0);ct.castShadow=!t,ct.shadow.mapSize.set(1024,1024),Object.assign(ct.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30}),ct.shadow.normalBias=.03,i.add(ct,ct.target),ct.target.position.copy(nt.target.position);let De=new Ea(3818096,1314314,.4);i.add(De);let Tt=new vn(10465535,0,7,2);Tt.position.set(e.x+.3,e.y-.1,e.z+.6),i.add(Tt);let We={hem:hs(2765400)},rt={hem:hs(11569802)},U={hem:hs(13624575)},T={hour:12,day:1,sunEl:60,exposure:1,group:n},le=(q,W,k)=>new F(Math.sin(q*Math.PI/180)*Math.cos(W*Math.PI/180),Math.sin(W*Math.PI/180),-Math.cos(q*Math.PI/180)*Math.cos(W*Math.PI/180)).multiplyScalar(k),Ee=new F;function Se(q){q=(q%24+24)%24,T.hour=q;let W=Math.sin((q-6)/12*Math.PI)*62,k=(q+12)%24,j=Math.sin((k-6)/12*Math.PI)*50,N=(q-12)*9,Q=(k-12)*9,J=Ao(-6,10,W),b=Math.exp(-Math.pow((W-2)/9,2));T.day=J,T.sunEl=W,T.dusk=b,Ee.copy(le(N,W,1)),r.sunPosition.value.copy(Ee),r.moonDir.value.copy(le(Q,Math.max(j,4),1)),r.gain.value=Ao(-12,2,W),r.night.value=1-Ao(-8,6,W),r.cloudCoverage.value=.38+.1*Math.sin(q*.7),nt.position.copy(e).add(le(N,Math.max(5,W),14)),nt.intensity=3.2*Ao(0,12,W),nt.color.set(16773592).lerp(hs(16746560),b),ct.position.copy(e).add(le(Q,Math.max(10,j),14)),ct.intensity=(.35+.9*Ao(-2,10,j))*(1-J),De.color.copy(We.hem).lerp(U.hem,J).lerp(rt.hem,b*.6),De.groundColor.set(789e3).lerp(hs(6969930),J),De.intensity=.42+.68*J,Tt.color.set(8361432).lerp(hs(13624063),J).lerp(hs(16752752),b*.7),Tt.intensity=.6+2*J;let L=1-Ao(-6,6,W);return p.forEach((z,ce)=>z.emissiveIntensity=L*1.15),G.opacity=L,I.color.set(9082536).lerp(hs(724502),L),_e.emissiveIntensity=L*6,A.forEach(z=>z.emissiveIntensity=.15+L*1.4),ve.opacity=L,Fe.opacity=L*.55,Ze.opacity=.15+L*.85,ft.opacity=.2+L*.8,i.fog.color.set(658968).lerp(hs(11124696),J).lerp(hs(13144192),b*.5),T.exposure=1.3-.5*J,T.nightk=L,T}T.setHour=Se,T.sunL=nt,T.moonL=ct,T.hemi=De,T.spill=Tt,T.sky=s;let Le=0;return T.tick=(q,W=.016)=>{r.time.value=q,Ie.value=q,tt.forEach(j=>{let N=j.userData;N.x+=N.dir*N.sp*W,N.x>90&&(N.x=-90),N.x<-90&&(N.x=90),j.position.set(N.x,Sn,N.lane)}),V.forEach(j=>{let N=j.userData;N.x+=N.dir*N.sp*W,N.x>75&&(N.x=-75),N.x<-75&&(N.x=75),N.ph+=W*N.sp*3.6,j.position.set(N.x,Sn+.18+Math.abs(Math.sin(N.ph))*.04,N.z),N.L[0].rotation.z=Math.sin(N.ph)*.5,N.L[1].rotation.z=-Math.sin(N.ph)*.5}),Le+=W;let k=Le*.012%1;_t.position.set(-200+k*400,80+Math.sin(k*6)*4,-180),_t.material.opacity=(Math.sin(q*6)>.6?1:0)*T.nightk},Se(Ro()),T}var Nm="n0ise-room-spray2",Um=i=>()=>{i|=0,i=i+1831565813|0;let e=Math.imul(i^i>>>15,1|i);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},Om=["#e8152f","#ff6a00","#ffd400","#c6ff00","#19c3ff","#2a44ff","#ff2bd6","#ffffff","#111111","#7b5cff"],Co=new Map;function IM(i,e){e=Math.max(2,Math.round(e));let t=i+e;if(Co.has(t))return Co.get(t);let n=document.createElement("canvas");n.width=n.height=e*2;let s=n.getContext("2d"),r=s.createRadialGradient(e,e,0,e,e,e),o=new $e(i),a=`${o.r*255|0},${o.g*255|0},${o.b*255|0}`;return r.addColorStop(0,`rgba(${a},.82)`),r.addColorStop(.35,`rgba(${a},.58)`),r.addColorStop(.7,`rgba(${a},.18)`),r.addColorStop(1,`rgba(${a},0)`),s.fillStyle=r,s.fillRect(0,0,e*2,e*2),Co.set(t,n),Co.size>200&&Co.delete(Co.keys().next().value),n}function Fm({paintCv:i,paintTex:e,paint:t,camera:n,dom:s,panel:r,onChange:o,sfx:a,scene:l}){let c=i.getContext("2d"),h=i.width/2048,u=[],d=null,f=!1,m=[],S={color:Om[0],size:30,drips:!0,flow:.7},g=new gr,p=new Ae,v=(de,Y,K,x)=>{let Me=Um(de.seed+x*977),Te=de.r*h,Ke=de.f??.7;c.globalAlpha=.42*Ke+.16;let He=IM(de.c,Te*1.25);c.drawImage(He,Y-He.width/2+(Me()-.5)*Te*.15,K-He.height/2+(Me()-.5)*Te*.15),c.fillStyle=de.c;let Ze=Math.round(14+Te*.9);for(let ft=0;ft<Ze;ft++){let tt=Me()*6.283,V=Me(),_t=V<.7?Math.pow(Me(),.8)*Te*1.1:Te*(1.1+Me()*1.1),nt=(.5+Me()*1.3)*Math.max(.7,h);c.globalAlpha=(V<.7?.22:.4)*(.5+Me()*.5),c.fillRect(Y+Math.cos(tt)*_t,K+Math.sin(tt)*_t,nt,nt)}c.globalAlpha=1},y=de=>{let Y=Um(de.x*31+de.y);c.strokeStyle=de.c,c.fillStyle=de.c,c.lineCap="round",c.globalAlpha=.92,c.lineWidth=de.w,c.beginPath(),c.moveTo(de.x,de.y);let K=de.x,x=Math.max(2,de.l/6|0);for(let Me=1;Me<=x;Me++)K+=(Y()-.5)*.8*h,c.lineTo(K,de.y+de.l*Me/x);c.stroke(),c.lineWidth=de.w*.55,c.beginPath(),c.moveTo(de.x,de.y),c.lineTo(K,de.y+de.l*.9),c.stroke(),c.beginPath(),c.ellipse(K,de.y+de.l,de.w*.72,de.w*.95,0,0,7),c.fill(),c.globalAlpha=1},M=de=>{if(de.t==="d")y(de);else for(let Y=0;Y<de.p.length;Y+=2)v(de,de.p[Y],de.p[Y+1],Y)},A=()=>{c.clearRect(0,0,i.width,i.height),u.forEach(M),e.needsUpdate=!0},R=()=>{try{let de=JSON.stringify(u);de.length<25e5&&localStorage.setItem(Nm,de)}catch{}};try{u=JSON.parse(localStorage.getItem(Nm)||"[]")||[],u.length&&A()}catch{u=[]}let _=de=>{let Y=s.getBoundingClientRect();return p.set((de.clientX-Y.left)/Y.width*2-1,-((de.clientY-Y.top)/Y.height)*2+1),g.setFromCamera(p,n),g.intersectObject(t)[0]},E=de=>de&&de.uv?[de.uv.x*i.width,(1-de.uv.y)*i.height]:null,D=new ut;D.visible=!1,l&&l.add(D);let w=new pn({color:S.color,roughness:.35});{let de=new $t({color:2105380,metalness:.7,roughness:.3,clearcoat:.6}),Y=new xe(new Lt(.033,.033,.19,24),de);Y.rotation.z=Math.PI/2,D.add(Y);let K=new xe(new Lt(.0335,.0335,.07,24),w);K.rotation.z=Math.PI/2,K.position.x=-.02,D.add(K);let x=new xe(new xn(.033,20,12,0,Math.PI*2,0,Math.PI/2),new pn({color:12106948,metalness:1,roughness:.25}));x.rotation.z=Math.PI/2,x.position.x=.095,D.add(x);let Me=new xe(new Lt(.009,.009,.018,12),new pn({color:15658734,roughness:.6}));Me.rotation.z=Math.PI/2,Me.position.x=.135,D.add(Me)}let B=I();function I(){return 600}let G=new Float32Array(B*3),O=new Float32Array(B*3),X=new Float32Array(B),ee=new Jt;ee.setAttribute("position",new Tn(G,3));let Z=new Ri({color:S.color,size:.008,transparent:!0,opacity:.6,depthWrite:!1,sizeAttenuation:!0}),_e=new Hi(ee,Z);_e.frustumCulled=!1,l&&l.add(_e);let re=0,ve=new F(1,0,0),me=new F,ye=new F,Fe=!1;function pe(de){if(!de)return;me.copy(de.point),ye.copy(n.position).sub(me).normalize();let Y=me.clone().addScaledVector(ve,.17);Y.z+=.11,Y.y-=.07,D.position.lerp(Y,D.visible?.5:1),D.lookAt(me),D.rotateY(-Math.PI/2),D.visible=!0}let we=null,Ie=0,Xe=0,Ce=(de,Y)=>{if(de=Math.round(de),Y=Math.round(Y),we){let K=de-we[0],x=Y-we[1],Me=Math.hypot(K,x),Te=Math.max(2,S.size*h*.28);if(Me<Te){Ie+=0;return}let Ke=Math.ceil(Me/Te);for(let He=1;He<=Ke;He++){let Ze=Math.round(we[0]+K*He/Ke),ft=Math.round(we[1]+x*He/Ke);d.p.push(Ze,ft),v(d,Ze,ft,d.p.length-2)}Ie=Math.max(0,Ie-Me/(S.size*h)*.25)}else d.p.push(de,Y),v(d,de,Y,0);we=[de,Y],e.needsUpdate=!0};s.addEventListener("pointerdown",de=>{if(!f||de.target!==s)return;let Y=_(de),K=E(Y);K&&(s.setPointerCapture(de.pointerId),pe(Y),d={t:"s",c:S.color,r:S.size,f:S.flow,seed:Math.random()*1e9|0,p:[]},we=null,Ie=0,Ce(K[0],K[1]),a&&a.rattle&&a.rattle(),a&&a.spray(!0),de.preventDefault())}),s.addEventListener("pointermove",de=>{if(!f){D.visible&&(D.visible=!1);return}let Y=_(de);if(Fe=!!Y,Y?pe(Y):d||(D.visible=!1),!d)return;let K=E(Y);K&&Ce(K[0],K[1]),de.preventDefault()});let Oe=()=>{d&&(d.p.length>2400&&(d.p.length=2400),u.push(d),d=null,we=null,R(),o&&o(),a&&a.spray(!1))};s.addEventListener("pointerup",Oe),s.addEventListener("pointercancel",Oe);let st=0,qe=de=>{if(d&&we&&(Ie+=de,st+=de,st>.06&&(st=0,d.p.push(we[0],we[1]),v(d,we[0],we[1],d.p.length-2),e.needsUpdate=!0),S.drips&&Ie>.55&&(Ie=.1,m.push({x:we[0]+(Math.random()-.5)*S.size*h*.5,y:we[1]+S.size*h*.3,l:0,w:Math.max(2,S.size*h*(.1+Math.random()*.08)),c:S.color,sp:(40+Math.random()*50)*h,max:(70+Math.random()*220)*h}))),m=m.filter(Y=>{if(Y.l+=Y.sp*de,c.fillStyle=Y.c,c.globalAlpha=.9,c.beginPath(),c.ellipse(Y.x,Y.y+Y.l,Y.w/2,Y.w*.6,0,0,7),c.fill(),c.globalAlpha=1,e.needsUpdate=!0,Y.sp*=Math.pow(.55,de),Y.l>=Y.max||Y.sp<3*h){let K={t:"d",c:Y.c,x:Math.round(Y.x),y:Math.round(Y.y),w:+Y.w.toFixed(1),l:Math.round(Y.l)};return u.push(K),y(K),R(),!1}return!0}),d&&D.visible){let Y=ye.set(.14,0,0).applyMatrix4(D.matrixWorld).clone(),K=me.clone().sub(Y),x=K.length();K.normalize();for(let Me=0;Me<14;Me++){let Te=re++%B;G[Te*3]=Y.x,G[Te*3+1]=Y.y,G[Te*3+2]=Y.z;let Ke=x/(.09+Math.random()*.05),He=.25;O[Te*3]=(K.x+(Math.random()-.5)*He)*Ke,O[Te*3+1]=(K.y+(Math.random()-.5)*He)*Ke,O[Te*3+2]=(K.z+(Math.random()-.5)*He)*Ke,X[Te]=.12+Math.random()*.1}}for(let Y=0;Y<B;Y++)X[Y]>0&&(X[Y]-=de,G[Y*3]+=O[Y*3]*de,G[Y*3+1]+=O[Y*3+1]*de,G[Y*3+2]+=O[Y*3+2]*de,G[Y*3]<-2.99&&(G[Y*3]=-2.99,O[Y*3]=0,O[Y*3+1]*=.2,O[Y*3+2]*=.2),X[Y]<=0&&(G[Y*3+1]=-99));ee.attributes.position.needsUpdate=!0};r.innerHTML=`<div class="ph"><b>Spray</b><span>drag on the wall \xB7 hold still to make it run</span></div>
   <div class="sw">${Om.map(de=>`<button type="button" class="swc" data-c="${de}" style="background:${de}" aria-label="colour ${de}"></button>`).join("")}<input type="color" id="spC" value="${S.color}" aria-label="custom colour"></div>
   <label>cap <input type="range" id="spS" min="6" max="90" value="${S.size}" aria-label="cap size"></label><label>flow <input type="range" id="spF" min="20" max="100" value="${S.flow*100}" aria-label="flow"></label><label class="chk"><input type="checkbox" id="spD" checked> drips</label>
   <div class="row"><button type="button" id="spU">Undo</button><button type="button" id="spX">Clear wall</button><button type="button" id="spOk" class="pri">Done</button></div>`;let it=de=>{S.color=de,w.color.set(de),Z.color.set(de),r.querySelectorAll(".swc").forEach(Y=>Y.classList.toggle("on",Y.dataset.c===de))};return it(S.color),r.querySelectorAll(".swc").forEach(de=>de.onclick=()=>{it(de.dataset.c),a&&a.rattle&&a.rattle()}),r.querySelector("#spC").oninput=de=>it(de.target.value),r.querySelector("#spS").oninput=de=>S.size=+de.target.value,r.querySelector("#spF").oninput=de=>S.flow=de.target.value/100,r.querySelector("#spD").onchange=de=>S.drips=de.target.checked,r.querySelector("#spU").onclick=()=>{for(u.pop();u.length&&u[u.length-1].t==="d"&&u.length>1&&u[u.length-2].t==="d";)u.pop();A(),R()},r.querySelector("#spX").onclick=()=>{u.length&&!confirm("Wipe all the paint off the wall?")||(u=[],A(),R())},{tick:qe,set active(de){f=de,de||(D.visible=!1)},get active(){return f},get count(){return u.length},clear(){u=[],A(),R()},st:S,sel:it}}var Hd=.045,Bd=30,er=13,Gt=Math.PI,Po=Gt*2,zd=(i,e,t)=>Math.min(t,Math.max(e,i)),At=i=>i/Hd,Mi=i=>{for(;i>Gt;)i-=Po;for(;i<-Gt;)i+=Po;return i},Ns=(i,e,t,n)=>i+(e-i)*(1-Math.exp(-t*n)),ri={w:28,d:20},Vt={x:At(2.15),y:At(.652),z:At(.1)},vt={x:7.4,z:2.6,R:4.2,F:1.4,H:2.7,half:5.4},Gd=[{x0:-14,x1:-9.8,z0:-9.6,z1:-.6,dir:1,R:3.6,H:3.2},{x0:10,x1:14,z0:-9.6,z1:-4,dir:-1,R:3.2,H:2.8}],Eh=[{x0:-5,z0:4.2,x1:-1.4,z1:7,h:1.05,grind:1,name:"funbox"},{x0:-6.5,z0:-8.8,x1:1.5,z1:-7.9,h:.8,grind:1,name:"ledge"},{x0:2.2,z0:-6.8,x1:8,z1:-5,h:.35,grind:1,name:"manual pad"}],Sh=[{x0:-7.4,x1:-5,z0:4.2,z1:7,h:1.05,dir:1},{x0:-1.4,x1:1,z0:4.2,z1:7,h:1.05,dir:-1},{x0:vt.x-vt.half-3.2,x1:vt.x-vt.half,z0:vt.z-2.6,z1:vt.z+2.6,h:vt.H,dir:1},{x0:9.6,x1:12.6,z0:-3.2,z1:-.8,h:1.2,dir:-1,kick:1}],zm=[{pts:[[-8,-2.6,1],[-.5,-2.6,1]],name:"rail"},{pts:[[2.4,-9.2,.9],[8.4,-9.2,.9]],name:"rail"}],bh=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?(e-i.x0)/(i.x1-i.x0):(i.x1-e)/(i.x1-i.x0);return i.h*(i.kick?Math.pow(n,1.5):n)},kd=(i,e,t)=>{if(e<i.x0||e>i.x1||t<i.z0||t>i.z1)return null;let n=i.dir>0?i.x1-e:e-i.x0,s=i.x1-i.x0-i.R;if(n<=s)return i.H;let r=1-Math.min(1,(n-s)/i.R);return i.H*(1-Math.sqrt(Math.max(0,1-r*r)))};function Hm(i){if(i<=vt.F)return .25;let e=Math.min(1,(i-vt.F)/(vt.R-vt.F));return .25+(vt.H-.25)*(1-Math.sqrt(Math.max(0,1-e*e)))}function LM(i,e){let t=0;if(Math.abs(i-vt.x)<vt.half&&Math.abs(e-vt.z)<vt.half){let n=Math.hypot(i-vt.x,e-vt.z);t=n<vt.R?Hm(n):vt.H}for(let n of Eh)i>n.x0&&i<n.x1&&e>n.z0&&e<n.z1&&(t=Math.max(t,n.h));for(let n of Sh){let s=bh(n,i,e);s!=null&&(t=Math.max(t,s))}for(let n of Gd){let s=kd(n,i,e);s!=null&&(t=Math.max(t,s))}return t}var Mh={x0:At(-2.96),x1:At(2.96),z0:At(-2.47),z1:At(1.96)},bn={x0:At(-.3),x1:At(1.43),z0:At(.02),z1:At(.2)},wt={x0:At(-.6),x1:At(.6),z0:At(1.7),z1:At(1.96),R:3.6,H:3.4},oi={x0:At(-1.95),x1:At(-1.75),z0:At(.2),z1:At(.42),h:2.2},un={x0:At(-.25),x1:At(.2),z0:At(.95),z1:At(1.05),h:1.1},Di={x0:At(2.15-.725),x1:At(2.15+.725),z0:At(.1-.56),z1:At(.1+.56),h:Vt.y},DM=[[-.93,-2.48,-.87,-1.72,.76],[.87,-2.48,.93,-1.72,.76],[-.9,-2.46,-.44,-1.74,.76],[.52,-2.38,.72,-1.92,.46],[-.3,-2.34,0,-2.16,.12],[.2,-1.25,.3,-1.15,.5],[.95,-2.35,1.25,-2.05,.45],[-1.7,-2.3,-1.3,-2,.38],[-2,-2.5,-1.5,-2.1,.8],[-2.8,-.3,-2.4,.1,.45],[-2.85,-1.15,-2.5,-.75,.25],[1.4,.5,1.47,.57,.62],[2.83,.5,2.9,.57,.62],[1.4,-.4,1.47,-.33,.62],[2.83,-.4,2.9,-.33,.62],[1.66,-2.47,1.78,-2.33,.84]].map(([i,e,t,n,s])=>({x0:At(i),z0:At(e),x1:At(t),z1:At(n),h:At(s)})),nl=[{f:(i,e)=>0},{over:1,f:(i,e)=>i>Di.x0&&i<Di.x1&&e>Di.z0&&e<Di.z1?Vt.y+(Math.abs(i-Vt.x)<ri.w/2&&Math.abs(e-Vt.z)<ri.d/2?LM(i-Vt.x,e-Vt.z):0):null},{f:(i,e)=>i>bn.x0&&i<bn.x1&&e>bn.z0&&e<bn.z1?Vt.y*(i-bn.x0)/(bn.x1-bn.x0):null},{f:(i,e)=>{if(i<wt.x0||i>wt.x1||e<wt.z0||e>wt.z1)return null;let t=wt.z1-e,n=wt.z1-wt.z0-wt.R;if(t<=n)return wt.H;let s=1-Math.min(1,(t-n)/wt.R);return wt.H*(1-Math.sqrt(Math.max(0,1-s*s)))}},{f:(i,e)=>i>oi.x0&&i<oi.x1&&e>oi.z0&&e<oi.z1?oi.h*Math.pow((i-oi.x0)/(oi.x1-oi.x0),1.4):null},{f:(i,e)=>i>un.x0&&i<un.x1&&e>un.z0&&e<un.z1?un.h:null}];function NM(){let i=[],e=(n,s,r)=>i.push({pts:n,name:s,closed:!!r}),t=(n,s,r)=>[n+Vt.x,s+Vt.z,r+Vt.y];for(let n of zm)e(n.pts.map(s=>t(...s)),n.name);for(let n of Eh)n.grind&&(e([t(n.x0,n.z0,n.h),t(n.x1,n.z0,n.h)],n.name),e([t(n.x0,n.z1,n.h),t(n.x1,n.z1,n.h)],n.name),e([t(n.x0,n.z0,n.h),t(n.x0,n.z1,n.h)],n.name),e([t(n.x1,n.z0,n.h),t(n.x1,n.z1,n.h)],n.name));{let s=[];for(let r=0;r<36;r++){let o=r/36*Po;s.push(t(vt.x+Math.cos(o)*vt.R,vt.z+Math.sin(o)*vt.R,vt.H))}e(s,"bowl coping",!0)}for(let n of Gd){let s=n.dir>0?n.x0+(n.x1-n.x0-n.R)*0+(n.x1-n.x0)-(n.x1-n.x0)+n.x0+(n.x1-n.x0)-(n.x1-n.x0):0,r=n.dir>0?n.x0+(n.x1-n.x0-n.R):n.x1-(n.x1-n.x0-n.R);e([t(r,n.z0,n.H),t(r,n.z1,n.H)],"coping")}return e([[wt.x0,wt.z0+(wt.z1-wt.z0-wt.R),wt.H],[wt.x1,wt.z0+(wt.z1-wt.z0-wt.R),wt.H]],"coping"),e([[Di.x0,Di.z0,Vt.y],[Di.x1,Di.z0,Vt.y],[Di.x1,Di.z1,Vt.y],[Di.x0,Di.z1,Vt.y]],"table edge",!0),e([[un.x0,un.z0,un.h],[un.x1,un.z0,un.h]],"book ledge"),e([[un.x0,un.z1,un.h],[un.x1,un.z1,un.h]],"book ledge"),e([[At(-1.5),At(-.35),1.05],[At(-.55),At(-.35),1.05]],"floor rail"),e([[bn.x0+2,bn.z0,0],[bn.x1,bn.z0,Vt.y]],"plank edge"),i}var Bm=NM(),UM=[["N",At(.3),At(-.75),2.2],["0",At(0),At(-2.15),1.4],["I",Vt.x+vt.x,Vt.z+vt.z,Vt.y+vt.H+3.4],["S",At(0),At(1.72),wt.H+3],["E",At(.92),At(.11),Vt.y*.5+3.2]],OM={none:["kickflip",1,0,250,.36],left:["kickflip",1,0,250,.36],right:["heelflip",-1,0,260,.36],up:["tre flip",1,1,420,.46],down:["varial kickflip",1,.5,330,.42]},FM={none:["indy",90],left:["melon",100],right:["indy",90],up:["nosegrab",110],down:["tailgrab",110]};function km(i,{table:e,mobile:t,sfx:n,onTrick:s,onCombo:r,onLetter:o,onSecret:a}){let l=new ut;l.scale.setScalar(Hd),i.add(l);let c=new ut;c.position.set(Vt.x,Vt.y,Vt.z),l.add(c);let h=(b,L=.8,z=0)=>new pn({color:b,roughness:L,metalness:z}),u=h(10131086,.92),d=h(8223348,.92),f=h(13041408,.7),m=h(12633290,.3,.9),S=h(2105896,.9),g=h(13214314,.7),p=h(11043406,.75),v=(b,L,z=c)=>{let ce=new xe(b,L);return ce.castShadow=ce.receiveShadow=!0,z.add(ce),ce},y=(b,L,z,ce,he,te,Re,be=c)=>{let ge=v(new xt(b,L,z),ce,be);return ge.position.set(he,te,Re),ge},M=(b,L,z,ce,he,te,Re,be,ge=c,je=0,Qe=0,Ct=0)=>{let Kt=new qt(L-b,ce-z,he,te);Kt.rotateX(-Gt/2),Kt.translate((b+L)/2,0,(z+ce)/2);let ne=Kt.attributes.position;for(let Be=0;Be<ne.count;Be++){let Ue=Re(ne.getX(Be),ne.getZ(Be));ne.setY(Be,Ue??-.01)}Kt.computeVertexNormals();let Pe=v(Kt,be,ge);return Pe.position.set(je,Qe,Ct),Pe},A=document.createElement("canvas");A.width=A.height=1024;{let b=A.getContext("2d");b.fillStyle="#8b877f",b.fillRect(0,0,1024,1024);for(let L=0;L<3e4;L++){let z=90+Math.random()*90|0;b.fillStyle=`rgba(${z},${z},${z-6},.1)`,b.fillRect(Math.random()*1024,Math.random()*1024,2,2)}b.strokeStyle="rgba(40,40,40,.35)",b.lineWidth=2;for(let L=0;L<1024;L+=128)b.beginPath(),b.moveTo(L,0),b.lineTo(L,1024),b.stroke(),b.beginPath(),b.moveTo(0,L),b.lineTo(1024,L),b.stroke();b.fillStyle="rgba(198,255,0,.55)",b.font="900 110px Arial Black,Arial",b.fillText("n0ise",90,960);for(let L=0;L<14;L++)b.fillStyle=`rgba(0,0,0,${.05+Math.random()*.08})`,b.beginPath(),b.ellipse(Math.random()*1024,Math.random()*1024,20+Math.random()*60,10+Math.random()*30,Math.random()*3,0,7),b.fill()}let R=new vi(A);R.colorSpace=tn,R.anisotropy=8;let _=h(16777215,.92);_.map=R;let E=new xe(new qt(ri.w,ri.d),_);E.rotation.x=-Gt/2,E.receiveShadow=!0,c.add(E),y(ri.w+.8,.9,ri.d+.8,S,0,-.46,0).castShadow=!1,M(vt.x-vt.half,vt.x+vt.half,vt.z-vt.half,vt.z+vt.half,72,72,(b,L)=>{let z=Math.hypot(b-vt.x,L-vt.z);return z<vt.R?Hm(z):vt.H},u),[[0,-1],[0,1],[-1,0],[1,0]].forEach(([b,L])=>y(b?.06:vt.half*2,vt.H,L?.06:vt.half*2,d,vt.x+b*vt.half,vt.H/2,vt.z+L*vt.half));{let b=new xe(new Es(vt.R,.09,8,72),m);b.rotation.x=Gt/2,b.position.set(vt.x,vt.H,vt.z),b.castShadow=!0,c.add(b)}for(let b of Gd){M(b.x0,b.x1,b.z0,b.z1,40,8,(ce,he)=>kd(b,ce,he),g);let L=b.dir>0?b.x0+(b.x1-b.x0-b.R):b.x1-(b.x1-b.x0-b.R),z=v(new Lt(.09,.09,b.z1-b.z0,10),m);z.rotation.x=Gt/2,z.position.set(L,b.H,(b.z0+b.z1)/2),y(.06,b.H,b.z1-b.z0,p,b.dir>0?b.x0:b.x1,b.H/2,(b.z0+b.z1)/2),[b.z0,b.z1].forEach(ce=>{let he=new Gi;he.moveTo(0,0);for(let be=0;be<=24;be++){let ge=b.x0+(b.x1-b.x0)*be/24;he.lineTo(ge,kd(b,ge,(b.z0+b.z1)/2)||0)}he.lineTo(b.x1,0);let te=new ro(he),Re=v(te,p);Re.position.z=ce,Re.material=p,Re.material.side=_n})}for(let b of Eh)y(b.x1-b.x0,b.h,b.z1-b.z0,b.name==="funbox"?g:d,(b.x0+b.x1)/2,b.h/2,(b.z0+b.z1)/2),[[b.x0,b.z0,b.x1,b.z0],[b.x0,b.z1,b.x1,b.z1]].forEach(([L,z,ce])=>{v(new xt(ce-L+.05,.06,.08),m).position.set((L+ce)/2,b.h,z)});for(let b of Sh)M(b.x0,b.x1,b.z0,b.z1,16,4,(L,z)=>bh(b,Math.min(b.x1-.001,Math.max(b.x0+.001,L)),Math.min(b.z1-.001,Math.max(b.z0+.001,z))),b.kick?g:f);for(let b of zm){let[L,z]=b.pts,ce=Math.hypot(z[0]-L[0],z[1]-L[1]),he=v(new Lt(.07,.07,ce,10),m);he.rotation.z=Gt/2,he.rotation.y=-Math.atan2(z[1]-L[1],z[0]-L[0]),he.position.set((L[0]+z[0])/2,L[2],(L[1]+z[1])/2);for(let te of[.05,.95])y(.12,L[2],.12,m,L[0]+(z[0]-L[0])*te,L[2]/2,L[1]+(z[1]-L[1])*te)}[[0,-ri.d/2-.15,ri.w,.3],[0,ri.d/2+.15,ri.w,.3],[-ri.w/2-.15,0,.3,ri.d],[ri.w/2+.15,0,.3,ri.d]].forEach(([b,L,z,ce])=>y(z,.4,ce,d,b,.2,L)),y(.12,3.4,.12,m,-12.5,1.7,8.5);let D=new xe(new xn(.25,12,8),new Xt({color:new $e(16767392).multiplyScalar(2.5)}));D.position.set(-12.5,3.5,8.5),c.add(D),y(.3,1.6,.3,h(5913122),12.5,.8,8);{let b=new xe(new pr(1.6,1),h(3107386,.9));b.position.set(12.5,2.6,8),b.castShadow=!0,c.add(b)}{let b=y(bn.x1-bn.x0+.6,.35,bn.z1-bn.z0,g,0,0,0,l),L=Math.hypot(bn.x1-bn.x0,Vt.y),z=Math.atan2(Vt.y,bn.x1-bn.x0);b.geometry=new xt(L+.4,.35,bn.z1-bn.z0),b.rotation.z=z,b.position.set((bn.x0+bn.x1)/2,Vt.y/2-.18,(bn.z0+bn.z1)/2)}M(wt.x0,wt.x1,wt.z0,wt.z1,10,30,(b,L)=>nl[3].f(b,L),g,l);{let b=v(new Lt(.09,.09,wt.x1-wt.x0,10),m,l);b.rotation.z=Gt/2,b.position.set((wt.x0+wt.x1)/2,wt.H,wt.z0+(wt.z1-wt.z0-wt.R))}[wt.x0,wt.x1].forEach(b=>{let L=new Gi;L.moveTo(wt.z0,0);for(let ce=0;ce<=24;ce++){let he=wt.z0+(wt.z1-wt.z0)*ce/24;L.lineTo(he,nl[3].f((wt.x0+wt.x1)/2,Math.min(wt.z1-.001,he))||0)}L.lineTo(wt.z1,0);let z=v(new ro(L),p,l);z.material.side=_n,z.rotation.y=-Gt/2,z.position.x=b}),M(oi.x0,oi.x1,oi.z0,oi.z1,10,2,(b,L)=>nl[4].f(Math.min(oi.x1-.001,Math.max(oi.x0+.001,b)),Math.min(oi.z1-.001,Math.max(oi.z0+.001,L))),g,l);{let b=[8003364,2046554,14208952,2763306];for(let L=0;L<3;L++){let z=y(un.x1-un.x0-L*.6,un.h/3,un.z1-un.z0-L*.2,h(b[L],.7),(un.x0+un.x1)/2+L*.2,un.h/6+L*un.h/3,(un.z0+un.z1)/2,l);z.rotation.y=(L-1)*.01}}{let b=Bm.find(he=>he.name==="floor rail"),[L,z]=b.pts,ce=v(new Lt(.08,.08,z[0]-L[0],10),m,l);ce.rotation.z=Gt/2,ce.position.set((L[0]+z[0])/2,L[2],L[1]);for(let he of[.06,.94])y(.12,L[2],.12,m,L[0]+(z[0]-L[0])*he,L[2]/2,L[1],l)}let w=l.children.filter(b=>b!==c),B=UM.map(([b,L,z,ce])=>{let he=document.createElement("canvas");he.width=he.height=128;let te=he.getContext("2d");te.fillStyle="#c6ff00",te.font="900 110px Arial Black,Arial",te.textAlign="center",te.fillText(b,64,104);let Re=new vi(he);Re.colorSpace=tn;let be=new Ji(new zi({map:Re,transparent:!0,depthWrite:!1}));return be.scale.setScalar(2.2),be.position.set(L,ce,z),be.visible=!1,l.add(be),{ch:b,m:be,got:!1}}),I=new ut;l.add(I);let G=new ut;I.add(G);let O=new ut;G.add(O);{let b=new Gi,L=1.05,z=.3;b.moveTo(-L+z,-z),b.lineTo(L-z,-z),b.absarc(L-z,0,z,-Gt/2,Gt/2),b.lineTo(-L+z,z),b.absarc(-L+z,0,z,Gt/2,Gt*1.5);let ce=new fr(b,{depth:.08,bevelEnabled:!1,curveSegments:10});ce.rotateX(Gt/2),ce.translate(0,.42,0);let he=v(ce,[h(1315860,.95),h(15261904,.55)],O);he.position.y=0;let te=h(12106948,.35,.9);for(let Re of[-.62,.62]){y(.14,.12,.5,te,Re,.3,0,O);for(let be of[-.27,.27]){let ge=v(new Lt(.15,.15,.13,14),h(15920344,.5),O);ge.rotation.x=Gt/2,ge.position.set(Re,.17,be)}}}let X=new ut;G.add(X),X.position.y=.5;let ee=h(13146746,.7),Z=h(1908518,.85),_e=h(7038037,.9),re=h(16052714,.6),ve=h(13041408,.6),me=(b,L,z)=>{let ce=new ut,he=v(new xt(L,b,L),z,ce);return he.position.y=-b/2,ce},ye=new ut;ye.position.y=.82,X.add(ye);let Fe=[0,1].map(b=>{let L=me(.42,.2,_e),z=me(.42,.18,_e);L.position.set(b?.38:-.38,0,0),z.position.y=-.42,L.add(z);let ce=y(.34,.12,.2,re,.05,-.43,0,z);return ye.add(L),{th:L,sh:z}}),pe=new ut;ye.add(pe),y(.5,.62,.32,Z,0,.33,0,pe);let we=new ut;we.position.y=.78,pe.add(we),v(new xn(.2,14,12),ee,we);{let b=v(new xn(.215,14,8,0,Po,0,Gt/2),ve,we);b.position.y=.03;let L=y(.22,.03,.2,ve,.14,.05,0,we)}let Ie=[0,1].map(b=>{let L=me(.32,.13,Z),z=me(.3,.11,ee);return L.position.set(0,.58,b?.24:-.24),z.position.y=-.32,L.add(z),pe.add(L),{u:L,f:z}}),Xe=80,Ce=new Float32Array(Xe*3),Oe=new Float32Array(Xe*3),st=new Float32Array(Xe),qe=new Jt;qe.setAttribute("position",new Tn(Ce,3));let it=new Hi(qe,new Ri({color:16760928,size:.1,transparent:!0,depthWrite:!1,blending:Xn}));it.frustumCulled=!1,l.add(it);let de=0,Y=(b,L,z,ce=1)=>{let he=de++%Xe;Ce.set([b,L,z],he*3),Oe.set([(Math.random()-.5)*4*ce,Math.random()*3.5*ce,(Math.random()-.5)*4*ce],he*3),st[he]=.3+Math.random()*.2},K=new xe(new Qi(1,20),new Xt({color:0,transparent:!0,opacity:.35,depthWrite:!1}));K.rotation.x=-Gt/2,K.scale.set(1.3,.5,1),l.add(K);let x={x:0,y:0,z:0,h:0,vh:0,sp:0,vy:0,air:!1,crouch:0,charge:0,jumpHeld:!1,airT:0,flip:null,flipT:0,grab:null,grabT:0,spin:0,spinV:0,manual:null,grind:null,bail:0,fakie:!1,pitch:0,roll:0,vert:!1,slopeVy:0,landT:0,snap:0,bal:0,push:0,ground:0,mode:"park",coasting:0},Me={list:[],base:0,mult:0,open:!1,end:0},Te=0,Ke=0,He=(b,L)=>s&&s(b,L);function Ze(b,L){Me.open=!0;let z=Me.list[Me.list.length-1];z&&z.n===b?z.k++:Me.list.push({n:b,k:1}),Me.base+=L,Me.mult++,Me.end=0,tt()}let ft=()=>Me.list.map(b=>b.n+(b.k>1?" \xD7"+b.k:"")).join(" + ");function tt(){r&&r({text:ft(),base:Math.round(Me.base),mult:Me.mult,score:Te,bal:x.grind||x.manual?x.bal:null})}function V(){if(!Me.open)return;let b=Math.round(Me.base*Math.max(1,Me.mult));Te+=b,Ke=Math.max(Ke,b),He(`${ft()}`,`+${b.toLocaleString()}`),Me.list=[],Me.base=0,Me.mult=0,Me.open=!1,r&&r({text:"",base:0,mult:0,score:Te,bal:null})}function _t(b){x.bail>0||(x.bail=1.4,Me.list=[],Me.base=0,Me.mult=0,Me.open=!1,x.grind=null,x.manual=null,x.flip=null,x.grab=null,x.sp*=.25,n&&n.bail&&n.bail(),n&&n.grind&&n.grind(!1),He(b||"bail",""),r&&r({text:"",base:0,mult:0,score:Te,bal:null}),Q.rumble&&Q.rumble(.9,.35))}let nt=.55;function ct(b,L,z,ce=nt){let he=-1e9;for(let te of nl){let Re=te.f(b,L);Re!=null&&Re<=z+ce&&Re>he&&(he=Re)}return he}function De(b,L,z,ce,he){for(let te of nl){if(te.over){let be=te.f(b,L),ge=te.f(ce,he);if(be!=null&&ge==null&&z<be-.25&&z>be-3)return!0;continue}let Re=te.f(b,L);if(Re!=null&&Re>z+nt+.15&&!(te.f(ce,he)!=null&&te.f(ce,he)>z-nt))return!0}for(let te of DM)if(b>te.x0-.4&&b<te.x1+.4&&L>te.z0-.4&&L<te.z1+.4&&z<te.h-.2&&z+1.8>0)return!0;if(Math.abs(b-Vt.x)<ri.w/2&&Math.abs(L-Vt.z)<ri.d/2&&z>Vt.y-1){let te=b-Vt.x,Re=L-Vt.z,be=ce-Vt.x,ge=he-Vt.z;for(let Qe of Eh)if(te>Qe.x0&&te<Qe.x1&&Re>Qe.z0&&Re<Qe.z1&&!(be>Qe.x0&&be<Qe.x1&&ge>Qe.z0&&ge<Qe.z1)&&z<Vt.y+Qe.h-.25&&!Sh.some(Ct=>bh(Ct,be,ge)!=null))return!0;let je=(Qe,Ct)=>Math.abs(Qe-vt.x)<vt.half&&Math.abs(Ct-vt.z)<vt.half;if(je(te,Re)&&!je(be,ge)&&z<Vt.y+vt.H-.25&&!Sh.some(Qe=>bh(Qe,be,ge)!=null))return!0}return b<Mh.x0||b>Mh.x1||L<Mh.z0||L>Mh.z1}let Tt=(b,L,z)=>{let he=ct(b,L,z,nt+1.5),te=(Re,be)=>{let ge=ct(Re,be,he,1.2);return ge<-1e8?he:ge};return[(te(b+.12,L)-te(b-.12,L))/(2*.12),(te(b,L+.12)-te(b,L-.12))/(2*.12)]},We=!1;function rt(b,L){if(b=Math.min(b,.033),x.bail>0){if(x.bail-=b,x.sp*=Math.pow(.2,b),x.x+=Math.cos(x.h)*x.sp*b,x.z+=Math.sin(x.h)*x.sp*b,x.air){x.vy-=Bd*b,x.y+=x.vy*b;let te=ct(x.x,x.z,x.y);x.y<=te&&(x.y=te,x.air=!1,x.vy=0)}x.bail<=0&&(x.air=!1,x.crouch=0,x.flip=null,x.spin=0,x.y=ct(x.x,x.z,x.y+.5)),j(b),N(b);return}let z=zd(L.steer||0,-1,1),ce=!!L.jump;ce&&!We&&(x.jumpHeld=!0,x.charge=0),x.jumpHeld&&(x.charge=Math.min(.35,x.charge+b),x.crouch=Ns(x.crouch,1,14,b));let he=We&&!ce&&x.jumpHeld;if(We=ce,he&&(x.jumpHeld=!1),x.grind){Le(b,L,he,z),j(b),N(b);return}if(x.air?le(b,L,z):U(b,L,z,he),x.mode==="free"){for(let te of B)if(!te.got&&te.m.visible&&Math.hypot(x.x-te.m.position.x,x.y+1-te.m.position.y,x.z-te.m.position.z)<1.8){te.got=!0,te.m.visible=!1,n&&n.secret&&n.secret();let Re=B.filter(be=>be.got).length;o&&o(te.ch,Re,B.length),Re===B.length&&a&&a("letters")}}x.mode==="free"&&x.y>Vt.y-.5&&x.fromFloor&&!x.air&&(x.fromFloor=!1,a&&a("tabletop")),x.y<1&&!x.air&&(x.fromFloor=!0),Me.open&&!x.air&&!x.grind&&!x.manual&&(Me.end+=b,Me.end>.5&&V()),j(b),N(b)}function U(b,L,z,ce){let[he,te]=Tt(x.x,x.z,x.y),Re=Math.cos(x.h),be=Math.sin(x.h),ge=he*Re+te*be,je=-he*be+te*Re,Qe=z*(2.9-Math.min(1.4,Math.abs(x.sp)*.09))*(x.manual?.6:1);x.h+=Qe*b,L.push>0&&!x.manual?x.sp<er&&(x.sp+=((er-x.sp)*1.8+Math.max(0,ge)*9)*b*L.push,x.push+=b*7):L.push<0?x.sp=Math.max(0,x.sp-16*b*-L.push):x.sp-=x.sp*.06*b+Math.sign(x.sp)*.35*b;let Ct=Math.atan(ge);if(x.sp+=-Bd*.6*Math.sin(Ct)*b,x.sp=zd(x.sp,-er*.7,er*1.6),x.sp<-.4&&(x.h=Mi(x.h+Gt),x.sp=-x.sp,x.fakie=!x.fakie),x.pitch=Ns(x.pitch,Ct,20,b),x.roll=Ns(x.roll,Math.atan(je),20,b),ge>3.2&&x.sp>1){x.vSpeed=x.sp,T(x.sp*Math.sin(Ct)*1.02,1.1,!0);return}if(ce){let pt=8.2+x.charge*10;T(pt+Math.max(0,x.sp*Math.sin(Ct))*.9,x.sp*Math.cos(Ct),!1),x.charge=0,n&&n.pop&&n.pop(),x.vert||Ze(x.fakie?"nollie":"ollie",40);return}x.crouch=x.jumpHeld?x.crouch:Ns(x.crouch,Math.max(0,.25-x.sp*.01),6,b),L.manual&&!x.manual&&x.sp>2&&(x.manual={t:0,nose:L.dir==="up"},x.bal=(Math.random()-.5)*.2,n&&n.click&&n.click()),x.manual&&(L.manual?(x.manual.t+=b,x.bal+=(x.bal*1.8+(Math.random()-.5)*1.2)*b+(L.balance||0)*2.6*b,Me.end=0,tt(),Math.abs(x.bal)>1&&(x.manual=null,_t("lost the manual"))):(x.manual.t>.3&&Ze(x.manual.nose?"nose manual":"manual",Math.round(x.manual.t*80)),x.manual=null));let Kt=x.sp*Math.cos(Ct),ne=x.x+Math.cos(x.h)*Kt*b,Pe=x.z+Math.sin(x.h)*Kt*b;De(ne,Pe,x.y,x.x,x.z)?(De(ne,x.z,x.y,x.x,x.z)?De(x.x,Pe,x.y,x.x,x.z)||(x.z=Pe):(x.x=ne,x.h=Math.atan2(0,Math.cos(x.h))||x.h),x.sp>6&&(n&&n.bump&&n.bump(),Q.rumble&&Q.rumble(.4,.1)),x.sp*=.55,x.h=Mi(x.h+Gt*.08*(Math.random()<.5?-1:1))):(x.x=ne,x.z=Pe);let Be=x.y,Ue=ct(x.x,x.z,x.y,nt+Math.abs(ge)*Kt*b*1.6);if(x.slopeVy=(Ue-Be)/Math.max(b,1e-4),Be-Ue>.12+Math.abs(Kt)*b*.5){x.air=!0,x.airT=0,x.vy=Math.max(Math.min(x.lastSlopeVy||0,14),-2),x.vh=x.h,x.flip=null,x.grab=null,x.spin=0,x.vert=!1,x.manual=null,x.y=Be,x.startY=Be,x.vy>2&&!x.fakie&&Ze("air",30);return}x.y=Ue,x.lastSlopeVy=x.slopeVy,x.vh=x.h}function T(b,L,z){x.air=!0,x.airT=0,x.vy=b,x.vh=x.h,x.vert=z,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.manual=null,x.startY=x.y,x.crouch=.2,z&&(x.launchH=x.h,x.vh=Mi(x.h+Gt)),x.sp=L}function le(b,L,z){if(x.airT+=b,L.flip&&!x.flip&&!x.grab&&x.airT<1.5){let Qe=OM[L.dir||"none"];x.flip={name:Qe[0],sx:Qe[1],sy:Qe[2],pts:Qe[3],dur:Qe[4],t:0},n&&n.pop&&n.pop()}if(x.flip&&x.flip.t<1&&(x.flip.t+=b/x.flip.dur,x.flip.t>=1&&(x.flip.t=1,Ze(x.fakie?"fakie "+x.flip.name:x.flip.name,x.flip.pts),x.flip.done=1)),L.grab&&!x.flip&&!x.grab){let Qe=FM[L.dir||"none"];x.grab={name:Qe[0],pts:Qe[1],t:0}}x.grab&&(x.grab.t+=b,L.grab||(x.grab.t>.2&&Ze(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null));let ce=(z+(L.spin||0))*7.5;x.spinV=Ns(x.spinV,ce,10,b),x.h=Mi(x.h+x.spinV*b),x.spin+=x.spinV*b,x.vert&&Math.abs(z)+Math.abs(L.spin||0)<.1&&(x.h=Mi(x.h+Mi(x.vh-x.h)*Math.min(1,b*3.2))),x.pitch=Ns(x.pitch,0,6,b),x.roll=Ns(x.roll,0,6,b),x.vy-=Bd*b;let he=x.y+x.vy*b,te=Math.cos(x.vh)*x.sp*b,Re=Math.sin(x.vh)*x.sp*b,be=x.x+(x.vert?-Math.cos(x.vh)*0:0)+te,ge=x.z+Re;if(x.vert&&(be=x.x+Math.cos(x.vh)*x.sp*b,ge=x.z+Math.sin(x.vh)*x.sp*b),De(be,ge,he,x.x,x.z)&&!x.vert&&(x.sp*=.3,be=x.x,ge=x.z),x.x=be,x.z=ge,x.vy<4&&x.airT>.08&&Se(L))return;let je=ct(x.x,x.z,x.y,.3);he<=je&&x.vy<=0?(x.y=je,Ee(L)):x.y=he}function Ee(b){let L=-x.vy,z=Mi(x.h-x.vh),ce=Math.abs(z);x.flip&&!x.flip.done&&x.flip.t>=.7&&(x.flip.t=1,Ze(x.fakie?"fakie "+x.flip.name:x.flip.name,Math.round(x.flip.pts*.8)));let he=x.flip&&x.flip.t<.7,te=!!x.grab;if(he){_t("landed on the board"),x.air=!1,x.vy=0;return}if(ce>.85&&ce<Gt-.85){_t("sideways"),x.air=!1,x.vy=0;return}let Re=ce>=Gt-.85,be=Math.round(Math.abs(x.spin)/Gt);if(be>=1&&!x.vert&&Ze((Re?x.fakie?"":"fakie ":"")+be*180+(x.spin>0?" fs":" bs"),be*120),x.vert){let Ct=Math.round(Math.abs(Mi(x.h-x.launchH))/Gt)*180;Ze(Ct>=360?`${Ct} on vert`:"vert air",Math.round(60+x.airT*140))}te&&(Ze(x.grab.name,Math.round(x.grab.pts*(1+x.grab.t*2))),x.grab=null),Re&&!x.vert&&(x.fakie=!x.fakie),x.h=x.vert?x.h:Re?Mi(x.vh+Gt):x.vh,Re&&!x.vert&&(x.h=x.vh,x.fakie=x.fakie);let[ge,je]=Tt(x.x,x.z,x.y),Qe=Math.hypot(ge,je);if(x.vert)x.h=Mi(x.launchH+Gt),x.sp=Math.min(er*1.5,Math.max(x.vSpeed*.92,L));else if(Qe>.4){let Ct=-ge/Qe,Kt=-je/Qe;x.h=Math.atan2(Kt,Ct),x.sp=Math.max(x.sp,Math.min(er*1.5,L*.95))}x.air=!1,x.vy=0,x.vert=!1,x.flip=null,x.spin=0,x.spinV=0,x.crouch=Math.min(1,.4+L*.04),x.landT=.25,L>20&&Ze("big drop",Math.round(L*8)),Me.end=0,n&&n.land&&n.land(),Q.rumble&&Q.rumble(Math.min(1,.2+L*.03),.12),b.manual&&x.sp>2&&(x.manual={t:0,nose:b.dir==="up"},x.bal=0)}function Se(b){for(let L of Bm){let z=L.pts.length,ce=L.closed?z:z-1;for(let he=0;he<ce;he++){let te=L.pts[he],Re=L.pts[(he+1)%z],be=Re[0]-te[0],ge=Re[1]-te[1],je=be*be+ge*ge;if(!je)continue;let Qe=zd(((x.x-te[0])*be+(x.z-te[1])*ge)/je,0,1),Ct=te[0]+be*Qe,Kt=te[1]+ge*Qe,ne=te[2]+(Re[2]-te[2])*Qe;if(Math.hypot(x.x-Ct,x.z-Kt)>.75||x.y<ne-.5||x.y>ne+.9||!L.closed&&(Qe<=0&&he===0||Qe>=1&&he===ce-1))continue;let Be=Math.atan2(ge,be),Ue=Math.abs(Mi(Be-x.vh)),pt=Math.min(Ue,Gt-Ue),yt;if(pt<.75)yt=b.dir==="up"?"nosegrind":b.dir==="down"?"5-0":b.dir==="left"?"crooked":b.dir==="right"?"smith":"50-50";else if(pt>1.05)yt=b.dir==="up"?"noseslide":b.dir==="down"?"tailslide":"boardslide";else continue;let bt=Ue<Gt/2?1:-1,yn=pt>1.05;x.grind={r:L,k:he,t:Qe,dir:bt,type:yt,slide:yn,time:0,name:L.name},x.air=!1,x.vy=0,x.snap=1,x.sx=x.x,x.sy=x.y,x.sz=x.z,x.flip=null,x.grab=null,x.spin=0,x.spinV=0,x.vert=!1,x.sp=Math.max(x.sp,yn?5:6),x.bal=(Math.random()-.5)*.3,n&&n.land&&n.land(),n&&n.grind&&n.grind(!0),Q.rumble&&Q.rumble(.5,.08);for(let sn=0;sn<10;sn++)Y(Ct,ne+.1,Kt,1.4);return!0}}return!1}function Le(b,L,z,ce){let he=x.grind,te=he.r,Re=te.pts.length,be=te.closed?Re:Re-1,ge=te.pts[he.k],je=te.pts[(he.k+1)%Re],Qe=Math.hypot(je[0]-ge[0],je[1]-ge[1]);for(he.t+=he.dir*x.sp*b/Qe,he.time+=b,x.sp=Math.max(4,x.sp-(he.slide?1.6:.8)*b);he.t>1||he.t<0;)if(he.t>1)if(he.k<be-1||te.closed)he.k=(he.k+1)%be,he.t=(he.t-1)*Qe,ge=te.pts[he.k],je=te.pts[(he.k+1)%Re],Qe=Math.hypot(je[0]-ge[0],je[1]-ge[1]),he.t/=Qe;else{q(!1);return}else if(he.k>0||te.closed){he.k=(he.k-1+be)%be,ge=te.pts[he.k],je=te.pts[(he.k+1)%Re];let Ue=Qe;Qe=Math.hypot(je[0]-ge[0],je[1]-ge[1]),he.t=1+he.t*Ue/Qe}else{q(!1);return}let Ct=ge[0]+(je[0]-ge[0])*he.t,Kt=ge[1]+(je[1]-ge[1])*he.t,ne=ge[2]+(je[2]-ge[2])*he.t,Pe=Math.atan2(je[1]-ge[1],je[0]-ge[0])+(he.dir<0?Gt:0);x.vh=Pe,x.h=he.slide?Mi(Pe+Gt/2):Pe,x.snap=Math.max(0,x.snap-b*9);let Be=1-x.snap*x.snap;if(x.x=x.sx+(Ct-x.sx)*Be,x.z=x.sz+(Kt-x.sz)*Be,x.y=x.sy+(ne-x.sy)*Be,x.snap<=0&&(x.x=Ct,x.z=Kt,x.y=ne),x.bal+=(x.bal*1.5+(Math.random()-.5)*1.1)*b+ce*2.4*b,tt(),Math.random()<.7&&Y(Ct+(Math.random()-.5)*.3,ne+.08,Kt+(Math.random()-.5)*.3),x.pitch=Ns(x.pitch,Math.atan2(je[2]-ge[2],Qe)*he.dir,10,b),x.roll=0,x.crouch=Ns(x.crouch,.55,8,b),Math.abs(x.bal)>1){q(!1,!0);return}z&&q(!0)}function q(b,L){let z=x.grind;x.grind=null,n&&n.grind&&n.grind(!1);let ce=(z.name==="bowl coping"||z.name==="coping"?"coping ":z.name==="table edge"?"table ":"")+z.type;if(Ze(ce,Math.round(80+z.time*220)),z.name==="bowl coping"&&z.time>2.5&&a&&a("bowl"),x.air=!0,x.airT=.05,x.vy=b?8.2:L?.5:2.2,x.startY=x.y,x.vert=!1,x.spin=0,x.spinV=0,x.flip=null,x.grab=null,L){let he=x.bal>0?1:-1;x.vh=Mi(x.vh+he*.9),x.sp*=.6}x.h=x.vh,b&&n&&n.pop&&n.pop()}let W=new gn,k=new ui(0,0,0,"YXZ");function j(b){I.position.set(x.x,x.y,x.z),I.rotation.set(0,-x.h,0),G.rotation.set(x.roll*.9,0,x.pitch*.95,"YXZ");let L=x.crouch,z=x.air?1:0,ce=performance.now()/1e3,he=!x.air&&!x.grind&&!x.manual&&x.sp<er*.95&&x.push>0&&(x.lastPush=(x.lastPush||0)+b)<.4;if(Fe.forEach((be,ge)=>{let je=.15+L*1.1;be.th.rotation.z=je*(ge?1:-1)*.5,be.sh.rotation.z=-je*(ge?1:-1)*.9,be.th.rotation.x=0}),ye.position.y=.82-L*.28,X.rotation.y=Gt/2*0,pe.rotation.z=-L*.25+(x.manual?(x.manual.nose?.35:-.25)+x.bal*.3:0)+(x.grind?x.bal*.35:0),pe.rotation.x=x.grind?x.bal*.2:0,Ie.forEach((be,ge)=>{let je=ge?1:-1;be.u.rotation.x=je*(.35+z*.7+(x.grind||x.manual?1.1:0)+Math.abs(x.bal)*.6),be.u.rotation.z=.2,be.f.rotation.z=-.3}),x.grab){let be=x.grab.name==="melon"||x.grab.name==="tailgrab"?-1:1;Ie[1].u.rotation.z=-1.2*be,Ie[1].u.rotation.x=.2,ye.position.y=.62,Fe.forEach(ge=>{ge.th.rotation.z*=1.6,ge.sh.rotation.z*=1.4})}if(X.position.y=.5+(x.air?.15:0),O.rotation.set(0,0,0),O.position.y=0,x.flip){let be=x.flip.t,ge=1-Math.pow(1-be,2);O.rotation.x=x.flip.sx*ge*Po,O.rotation.y=x.flip.sy*ge*Po,O.position.y=Math.sin(be*Gt)*.55,X.position.y+=Math.sin(be*Gt)*.25}if(x.grind&&x.grind.slide&&(O.rotation.y=Gt/2),x.manual&&(G.rotation.z+=x.manual.nose?-.22:.22),x.bail>0){let be=1-x.bail/1.4;X.rotation.z=-Math.min(1.3,be*5),X.position.y=.5-Math.min(.6,be*2),O.position.x=Math.min(2.5,be*6),O.rotation.z=be*3}else X.rotation.z=0,O.position.x=0,O.rotation.z=0;let te=ct(x.x,x.z,x.y+.1,.2);K.position.set(x.x,(te>-1e8?te:x.y)+.03,x.z),K.rotation.z=-x.h;let Re=Math.max(0,x.y-te);K.material.opacity=.35/(1+Re*.3),x.landT>0&&(x.landT-=b)}function N(b){for(let z=0;z<Xe;z++)st[z]>0?(st[z]-=b,Oe[z*3+1]-=12*b,Ce[z*3]+=Oe[z*3]*b,Ce[z*3+1]+=Oe[z*3+1]*b,Ce[z*3+2]+=Oe[z*3+2]*b,st[z]<=0&&(Ce[z*3+1]=-500)):Ce[z*3+1]=-500;qe.attributes.position.needsUpdate=!0,n&&n.roll&&n.roll(x.air||x.bail>0?0:Math.min(1,Math.abs(x.sp)/er),!!x.grind);let L=performance.now()/1e3;B.forEach((z,ce)=>{z.m.visible&&(z.m.position.y+=Math.sin(L*2+ce)*.004,z.m.material.rotation=Math.sin(L+ce)*.2)})}let Q={root:l,sk:I,P:x,park:c,get score(){return Te},get best(){return Ke},reset(b){b=b||x.mode,x.mode=b,Object.assign(x,{h:b==="free"?-Gt/2:0,vh:0,sp:0,vy:0,air:!1,flip:null,grab:null,grind:null,manual:null,bail:0,spin:0,fakie:!1,crouch:0,charge:0,jumpHeld:!1,vert:!1,pitch:0,roll:0}),b==="free"?(x.x=At(.2),x.z=At(-.4),x.y=0,x.h=0):(x.x=Vt.x-6,x.z=Vt.z+1.5,x.y=Vt.y),We=!1,B.forEach(L=>L.m.visible=b==="free"&&!L.got),w.forEach(L=>L.visible=!0),Me.list=[],Me.base=0,Me.mult=0,Me.open=!1,n&&n.grind&&n.grind(!1),j(0)},update:rt,cameraTarget(b){return l.updateMatrixWorld(!0),I.getWorldPosition(b)},camHeading(){return x.air&&x.vert?x.launchH+Gt:x.grind||x.air?x.vh:x.h},get speed(){return x.sp},get inAir(){return x.air},get grinding(){return!!x.grind},letters:()=>B.filter(b=>b.got).map(b=>b.ch),light:null},J=new vn(16767392,.03,.9,2);return J.position.set(At(2.15)*Hd-.56,.652+.16,.1+.38),Q.light=J,i.add(J),Q.reset("park"),Q}var BM=[["Camera","effects.html?cam=1","\u25C9"],["Studio","studio-app.html","\u270E"],["Effects","effects.html","\u25A6"],["Lab","lab.html","\u0192"],["3D","studio.html","\u25C7"],["Character","character.html","\u263A"],["Nodes","nodes.html","\u2318"],["Core","core.html","\u25B6"],["After Hours","after-hours.html","\u263E"],["Physics","physics.html","\u269B"],["Hub","hub.html","\u2302"]],Gm="n0ise-room-crt";function Vm({$:i,getRect:e,onExit:t,sfx:n}){let s=i("crt"),r=i("tube"),o=i("vp"),a=i("site"),l=i("launcher"),c=i("apptitle"),h=!0,u=!1,d=!1,f=null;try{h=localStorage.getItem(Gm)!=="0"}catch{}let m=1024,S=768;l.innerHTML=`<div class="lh"><b>n0ise</b><span>signal \xB7 static \xB7 art</span></div><div class="lg">${BM.map(([E,D,w])=>`<button type="button" class="ic" data-u="${D}" data-n="${E}"><i>${w}</i><span>${E}</span></button>`).join("")}</div><div class="lf"><span id="clk"></span><span>click an icon \xB7 esc returns to the room</span></div>`;let g=l.querySelector("#clk"),p=()=>{let E=new Date;g.textContent=E.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})};p(),setInterval(p,15e3);function v(){if(!d)return;let E=innerWidth,D=innerHeight,w;if(!h||u?w={x:0,y:46,w:E,h:D-46}:w=e(),r.style.cssText=`left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px`,!h||u)o.style.cssText=`width:${w.w}px;height:${w.h}px;transform:none`;else{let B=Math.min(1,Math.max(.62,w.w/m)),I=Math.round(w.w/B),G=Math.round(w.h/B);o.style.cssText=`width:${I}px;height:${G}px;transform:scale(${w.w/I},${w.h/G});`}}function y(E,D=!0){if(h=E,s.classList.toggle("flat",!E),D)try{localStorage.setItem(Gm,E?"1":"0")}catch{}i("btnCrt").setAttribute("aria-pressed",E),i("btnCrt").textContent="CRT "+(E?"on":"off"),v()}function M(E){u=E,s.classList.toggle("full",E),i("btnFull").setAttribute("aria-pressed",E),v()}function A(E,D){f={u:E,n:D},c.textContent=D,a.src=E,s.classList.add("app"),n&&n.click(),a.onload=()=>s.classList.add("loaded")}function R(){f=null,c.textContent="desktop",s.classList.remove("app","loaded"),a.src="about:blank"}l.addEventListener("click",E=>{let D=E.target.closest(".ic");D&&A(D.dataset.u,D.dataset.n)}),i("btnHome").onclick=R,i("btnCrt").onclick=()=>y(!h),i("btnFull").onclick=()=>M(!u),i("btnRoom").onclick=()=>t(),i("btnTab").onclick=()=>{f&&_(f.u)};let _=E=>window.open(E,"_blank","noopener");return y(h,!1),{get open(){return d},get crtOn(){return h},setCRT:y,layout:v,show(){d=!0,s.style.display="block",R(),v(),requestAnimationFrame(()=>s.classList.add("vis")),r.classList.remove("off"),r.classList.add("on"),setTimeout(()=>r.classList.remove("on"),900)},hide(E){if(!d)return E&&E();d=!1,r.classList.add("off"),setTimeout(()=>{s.classList.remove("vis"),s.style.display="none",r.classList.remove("off"),a.src="about:blank",E&&E()},h?420:120)},home:R}}var Th=null;try{Th=localStorage.getItem("n0ise-entry")}catch{}if(self!==top)location.replace("hub.html");else if(Th==="apps"&&!/[?&](room|skip)/.test(location.search))location.replace("hub.html");else{let w=function(P,se,Ge,Mt){if(!p||y)return;let gt=p.currentTime,Ot=p.createOscillator(),It=p.createGain();Ot.type=Ge,Ot.frequency.value=P,It.gain.setValueAtTime(Mt,gt),It.gain.exponentialRampToValueAtTime(.001,gt+se),Ot.connect(It).connect(v),Ot.start(gt),Ot.stop(gt+se+.02)},B=function(){if(!p)try{p=new(window.AudioContext||window.webkitAudioContext),v=p.createGain(),v.gain.value=y?0:.6,v.connect(p.destination);let P=p.sampleRate*2,se=p.createBuffer(1,P,p.sampleRate),Ge=se.getChannelData(0),Mt=0;for(let It=0;It<P;It++){let rn=Math.random()*2-1;Mt=(Mt+.02*rn)/1.02,Ge[It]=Mt*3}let gt=(It,rn="lowpass",Mn=1)=>{let In=p.createBufferSource();In.buffer=se,In.loop=!0;let dn=p.createBiquadFilter();dn.type=rn,dn.frequency.value=It,dn.Q.value=Mn;let qi=p.createGain();return qi.gain.value=0,In.connect(dn).connect(qi).connect(v),In.start(),[qi,dn]};[A,R]=gt(600,"bandpass",.8),[_]=gt(3500,"highpass"),[E]=gt(5e3,"highpass");let Ot=p.createOscillator();Ot.frequency.value=60,M=p.createGain(),M.gain.value=0,Ot.connect(M).connect(v),Ot.start(),X.init(p,v)}catch{p=null}},I=function(){if(!p)return;let P=p.currentTime,se=p.createOscillator(),Ge=p.createGain();se.type="sawtooth",se.frequency.setValueAtTime(90,P),se.frequency.exponentialRampToValueAtTime(35,P+.7),Ge.gain.setValueAtTime(.25,P),Ge.gain.exponentialRampToValueAtTime(.001,P+.8),se.connect(Ge).connect(v),se.start(P),se.stop(P+.85),M.gain.setTargetAtTime(.018,P+.4,.3)},G=function(P){w(P,.6,"square",.05)},O=function(P,se,Ge){if(!p||y)return;let Mt=p.currentTime,gt=Math.ceil(p.sampleRate*se),Ot=p.createBuffer(1,gt,p.sampleRate),It=Ot.getChannelData(0);for(let dn=0;dn<gt;dn++)It[dn]=(Math.random()*2-1)*(1-dn/gt);let rn=p.createBufferSource();rn.buffer=Ot;let Mn=p.createBiquadFilter();Mn.type="bandpass",Mn.frequency.value=P;let In=p.createGain();In.gain.value=Ge,rn.connect(Mn).connect(In).connect(v),rn.start(Mt)},Z=function(P,se,Ge){let Mt=ee[P];if(!Mt)return;let gt=new Image;gt.onload=()=>{let Ot=Mt.canvas.getContext("2d"),It=Mt.canvas.width,rn=Mt.canvas.height,Mn=Math.max(It/gt.width,rn/gt.height);if(Ot.drawImage(gt,(It-gt.width*Mn)/2,(rn-gt.height*Mn)/2,gt.width*Mn,gt.height*Mn),Mt.tex.needsUpdate=!0,Ge)try{localStorage.setItem("n0ise-room-poster-"+P,Mt.canvas.toDataURL("image/jpeg",.85))}catch{}},gt.src=se},_e=function(){ee.forEach(P=>{Nd(P.i,P.canvas.getContext("2d"),P.canvas.width,P.canvas.height),P.tex.needsUpdate=!0;try{localStorage.removeItem("n0ise-room-poster-"+P.i)}catch{}})},Ie=function(){let P=a.fov*Math.PI/180,se=2*Math.atan(Math.tan(P/2)*a.aspect),Ge=Math.max(.235/Math.tan(se/2),.215/Math.tan(P/2))/.9;return{pos:pe.clone().add(new F(0,0,Ge)),look:pe.clone()}},Xe=function(){a.position.copy(Oe),a.lookAt(st),a.updateMatrixWorld(!0);let P=1e9,se=1e9,Ge=-1e9,Mt=-1e9;for(let gt of[-1,1])for(let Ot of[-1,1]){we.set(pe.x+gt*m.SW/2,pe.y+Ot*m.SH/2,pe.z).project(a);let It=(we.x+1)/2*innerWidth,rn=(1-we.y)/2*innerHeight;P=Math.min(P,It),Ge=Math.max(Ge,It),se=Math.min(se,rn),Mt=Math.max(Mt,rn)}return{x:P,y:se,w:Ge-P,h:Mt-se}},Ze=function(P,se,Ge){x={fp:Oe.clone(),fl:st.clone(),ff:a.fov,to:P,t:0,dur:se,done:Ge}},tt=function(P){K=P,document.body.dataset.s=P,["btnWall","btnPark","btnRoom2"].forEach(()=>{}),i("dock").querySelectorAll("button[data-v]").forEach(se=>se.setAttribute("aria-pressed",se.dataset.v===P))},V=function(P,se=1.3){K==="site"||K==="booting"||K==="zoom"||K==="leaving"||K==="skate"||K==="inspect"||(ze(),Fe.active=!1,P==="window"&&mi(!0),Ze(Y[P](),se),tt(P),ct(),P==="wall"&&(me.nudge("paint"),Fe.active=!0,i("sprayPanel").classList.add("on")),P==="tv"&&i("tvPanel").classList.add("on"))},rt=function(){if(K!=="room"&&K!=="seat")return;We=K==="seat";let P=()=>{tt("zoom"),Ze(Y.site(),1.5,U)};if(De)D.click(),P();else{De=!0,Tt=0,tt("booting"),I(),m.ledMat.color.set(5111674).multiplyScalar(2);let se=Y.site();Ze({pos:se.pos.clone().add(new F(.02,.1,.8)),look:se.look,fov:50},1.6),setTimeout(P,2e3)}},U=function(){tt("site"),Ce.show(),x=null},T=function(){K==="site"&&(tt("leaving"),D.click(),Ce.hide(()=>{let P=We?"seat":"room";Ze(Y[P](),1.5,()=>{tt(P),ct()})}))},q=function(P="park"){if(K!=="skate"){if(P==="park"&&K!=="park"){(_t[K]||K==="wall")&&(V("park",1),ft(()=>q()));return}P==="free"&&!_t[K]&&K!=="park"&&K!=="wall"||(Ee.clear(),document.activeElement&&document.activeElement.blur&&document.activeElement.blur(),ye.reset(P),N=P,me.follow(ye.sk),me.nudge("skate"),i("letters").textContent=P==="free"?ye.letters().join(" "):"",ze(),Fe.active=!1,tt("skate"),a.near=.008,a.updateProjectionMatrix(),i("touch").classList.toggle("on",e||matchMedia("(pointer:coarse)").matches),i("skx").style.display="block",i("hint").innerHTML=e?"":"<b>W</b> push \xB7 <b>A/D</b> steer \xB7 hold <b>Space</b>, release to ollie \xB7 <b>J</b>+arrow flip \xB7 hold <b>K</b>+arrow grab \xB7 hold <b>Shift</b> manual \xB7 <b>Q/E</b> spin \xB7 land on rails to grind \xB7 <b>R</b> reset \xB7 controller works too",k.init=!0,re.innerHTML=(P==="free"?"free skate \xB7 find N 0 I S E":"drop in")+"<small>score 0</small>",re.style.opacity=1,ve=3,Ke=60)}},W=function(){K==="skate"&&(Ee.clear(),Object.keys(b).forEach(P=>b[P]=!1),me.follow(null),i("touch").classList.remove("on"),i("skx").style.display="none",a.near=.02,a.updateProjectionMatrix(),tt(N==="free"?"room":"park"),Ze(N==="free"?Y.room():Y.park(),1,()=>{}),i("combo").innerHTML="",i("bal").style.opacity=0,i("letters").textContent="",ct(),D.roll&&D.roll(0,0),D.grind(!1),re.style.opacity=0)},Q=function(P){ye.cameraTarget(j);let se=ye.camHeading(),Ge=dn=>{for(;dn>Math.PI;)dn-=2*Math.PI;for(;dn<-Math.PI;)dn+=2*Math.PI;return dn};k.h=k.init?se:k.h+Ge(se-k.h)*Math.min(1,P*(ye.inAir?1.6:3.2));let Mt=Math.min(1,ye.speed/13),gt=Math.cos(k.h),Ot=Math.sin(k.h),It=.24+Mt*.07,rn=.1+(ye.inAir?.02:0),Mn=new F(j.x-gt*It,j.y+rn,j.z-Ot*It),In=new F(j.x+gt*(.05+Mt*.05),j.y+.03,j.z+Ot*(.05+Mt*.05));k.init?(Oe.copy(Mn),st.copy(In),k.init=!1):(Oe.lerp(Mn,1-Math.exp(-P*7)),st.lerp(In,1-Math.exp(-P*12))),Oe.y=Math.max(Oe.y,.02),Oe.x=Math.max(-2.9,Math.min(2.9,Oe.x)),Oe.z=Math.max(-2.42,Math.min(1.9,Oe.z)),Ke=58+Mt*12},J=function(P){let se=Ln=>Ee.has(Ln),Ge=se("KeyA")||se("ArrowLeft"),Mt=se("KeyD")||se("ArrowRight"),gt=se("KeyW")||se("ArrowUp"),Ot=se("KeyS")||se("ArrowDown"),It=(Mt?1:0)-(Ge?1:0),rn=(gt?1:0)-(Ot?1:0),Mn=se("Space"),In=se("KeyK"),dn=se("ShiftLeft")||se("ShiftRight")||se("KeyL"),qi=(se("KeyE")?1:0)-(se("KeyQ")?1:0),Ah=Se;Se=!1;let Rh=gt?"up":Ot?"down":Ge?"left":Mt?"right":"none";b.on&&(It=b.x,rn=b.y<-.3?1:b.y>.35?-1:0,Rh=b.y<-.5?"up":b.y>.5?"down":b.x<-.5?"left":b.x>.5?"right":"none"),Mn=Mn||b.jump,In=In||b.grab,dn=dn||b.manual,b.flip&&(Ah=!0,b.flip=!1),b.push&&(rn=1);let Us=navigator.getGamepads?[...navigator.getGamepads()].find(Ln=>Ln&&Ln.connected):null;if(Us){let Ln=Os=>!!Us.buttons[Os]?.pressed,sl=Os=>Us.buttons[Os]?.value||0,Ar=Us.axes[0]||0,Lo=Us.axes[1]||0;Math.abs(Ar)>.12&&(It=Math.sign(Ar)*(Math.abs(Ar)-.12)/.88),Ln(14)&&(It=-1),Ln(15)&&(It=1);let Yd=Math.hypot(Ar,Lo)>.5?Math.abs(Lo)>Math.abs(Ar)?Lo<0?"up":"down":Ar<0?"left":"right":Ln(12)?"up":Ln(13)?"down":Ln(14)?"left":Ln(15)?"right":"none";Yd!=="none"&&(Rh=Yd),(sl(7)>.1||Ln(12)||Lo<-.6)&&(rn=Math.max(sl(7),Ln(12)||Lo<-.6?1:0)),(sl(6)>.3||Ln(13)&&!Ln(1))&&(rn=-Math.max(sl(6),.6)),Mn=Mn||Ln(0),In=In||Ln(1),dn=dn||Ln(3),Ln(2)&&!Le[2]&&(Ah=!0),qi+=(Ln(5)?1:0)-(Ln(4)?1:0),Ln(8)&&!Le[8]&&ye.reset(),Ln(9)&&!Le[9]&&W(),Le=Us.buttons.map(Os=>Os.pressed),ye.rumble=(Os,Xm)=>{try{Us.vibrationActuator&&Us.vibrationActuator.playEffect("dual-rumble",{duration:Xm*1e3,strongMagnitude:Os,weakMagnitude:Os*.6})}catch{}}}Object.assign(le,{steer:It,push:rn,jump:Mn,flip:Ah,grab:In,manual:dn,dir:Rh,spin:qi,balance:It})},je=function(P){z.set(P.clientX/innerWidth*2-1,-(P.clientY/innerHeight)*2+1),L.setFromCamera(z,a);let se=L.intersectObjects(m.interactive,!0)[0];return se?se.object.userData:null},Be=function(P){P&&(ne.textContent=P,ne.classList.add("on"),clearTimeout(Pe),Pe=setTimeout(()=>ne.classList.remove("on"),2600))},yn=function(P){yt=Lm[P],bt=0,sn(),i("reader").classList.add("on"),me.react("select")},sn=function(){let P=yt;i("rdTitle").textContent=P.title,i("rdBody").innerHTML=P.pages[bt],i("rdNum").textContent=`${bt+1} / ${P.pages.length}`,i("rdPrev").disabled=bt===0,i("rdNext").textContent=bt===P.pages.length-1?"Close":"Next",bt===P.pages.length-1&&P.secret&&Ue.secret(P.secret)},ke=function(P){let se=Ue.pickUp(P);if(!se)return;me&&me.nudge("pick"),H(),Ne=K,tt("inspect"),ce.style.display="none",ze(),i("insName").textContent=se.name,i("insDesc").textContent=se.desc||"";let Ge=i("insUse");Ge.hidden=!se.use,se.use&&(Ge.textContent=se.use.label),i("inspect").classList.add("on"),i("inspect")._info=se,ct()},et=function(P){if(K!=="inspect"){P&&P();return}ue=P||null,Ue.putDown(),i("inspect").classList.remove("on")},mi=function(P){Dt=P,D.drawer()},$=function(P){B(),X.play(P)},Ve=function(){fe=6,Be("you are the noise."),D.secret()},at=function(){return document.querySelector(".panel.on")},ze=function(){document.querySelectorAll(".panel.on").forEach(P=>P.classList.remove("on"))},Ye=function(P){let se=i(P),Ge=!se.classList.contains("on");ze(),se.classList.toggle("on",Ge)},jt=function(P){S.setHour(P),r.toneMappingExposure=S.exposure,kt.textContent=Pn(P)+(St==null?" (your time)":" (preview)"),Ut.value=P,o.environmentIntensity=.45+.85*S.day,Ue.nightLights(S.nightk||0),Ue.setDust(S.day),X.update({day:S.day}),m.glow.intensity=De?m.glow.intensity:0,Qt=!0},Jn=function(){Qt=!1;let P=[Cn.group.visible];m.mon.visible=!0;let se=l.fromScene(o,.03,.05,1200,{position:new F(0,1.35,-.8)});ot&&ot.dispose(),ot=se,o.environment=se.texture},kn=function(){Ni++,Ni%90===1&&(Wt=[],r.shadowMap.autoUpdate=!1,o.traverse(se=>{se.isLight&&se.castShadow&&(se.shadow.autoUpdate=!1,Wt.push(se))}));let P=K==="skate"?1:t==="high"?2:4;Wt.forEach((se,Ge)=>{se.intensity>.01&&se.visible&&(Ni+Ge)%P===0&&(se.shadow.needsUpdate=!0)}),r.shadowMap.needsUpdate=!0},Fn=function(){if(B(),ht(y),Si.checked)try{localStorage.setItem("n0ise-entry","room")}catch{}else try{localStorage.removeItem("n0ise-entry")}catch{}tr.classList.add("out"),setTimeout(()=>tr.remove(),1100),Ze(Y.room(),2.6,()=>{}),tt("room"),ct()},Wm=function(P,se,Ge,Mt){if(Mt<.4){P.fillStyle="#000",P.fillRect(0,0,se,Ge);let gt=Mt/.4,Ot=Math.max(2,Ge*Math.pow(gt,3));P.fillStyle="#e8f4ff",P.fillRect(se*(.5-.5*Math.min(1,gt*2.5)),Ge/2-Ot/2,se*Math.min(1,gt*2.5),Ot)}else{P.fillStyle="#000",P.fillRect(0,0,se,Ge),P.fillStyle="#b8c4ff",P.font="18px monospace";let gt=["n0ise BIOS v2.0.03  (c) 2003","","Memory test: 262144K OK","Mounting /static .......... ok","Loading n0ise.exe"],Ot=Math.floor((Mt-.4)/.3);gt.slice(0,Ot).forEach((It,rn)=>P.fillText(It,24,40+rn*26)),Mt>2.2&&(P.fillStyle="#c6ff00",P.fillText("[ desktop ]",24,200))}P.fillStyle="rgba(0,0,0,.22)";for(let gt=0;gt<Ge;gt+=3)P.fillRect(0,gt,se,1);m.scrTex.needsUpdate=!0},wh=function(){let P=Math.min(Vd.getDelta(),.05),se=Vd.elapsedTime;if(x){x.t+=P/x.dur;let Mt=He(Math.min(1,x.t));if(Oe.lerpVectors(x.fp,x.to.pos,Mt),st.lerpVectors(x.fl,x.to.look,Mt),a.fov=x.ff+((x.to.fov||50)-x.ff)*Mt,a.updateProjectionMatrix(),x.t>=1){let gt=x.done;x=null,gt&&gt()}}else if(_t[K]||K==="intro"){let Mt=Y[K==="intro"?"room":K](),gt=K==="intro"?.6:K==="seat"?14:3,Ot=K==="room"||K==="intro"?1:.35;il.copy(Mt.pos).add(new F(Me*.1+Math.sin(se*.4)*.01,-Te*.05+Math.sin(se*.7)*.006,0));let It=1-Math.exp(-P*gt);Oe.lerp(il,It),il.copy(Mt.look).add(new F(Me*1.9*Ot,-Te*.7*Ot,0)),st.lerp(il,It),Math.abs(a.fov-Mt.fov)>.05&&(a.fov+=(Mt.fov-a.fov)*It,a.updateProjectionMatrix())}else K==="skate"&&(J(P),ye.update(P,le),Q(P),Math.abs(a.fov-Ke)>.05&&(a.fov+=(Ke-a.fov)*Math.min(1,P*4),a.updateProjectionMatrix()));if(a.position.copy(Oe),a.lookAt(st),m.blobs.forEach(Mt=>{let gt=Mt.userData;Mt.position.set(Math.sin(se*.6+gt.ph)*.012,.12+(Math.sin(se*gt.sp+gt.ph)*.5+.5)*.13,Math.cos(se*.5+gt.ph)*.01),Mt.scale.y=1+Math.sin(se*1.3+gt.ph)*.25}),m.lavaL.intensity=.8+Math.sin(se*1.7)*.15,De&&(Tt+=P,se-Wd>1/20&&(Wm(m.scrC.getContext("2d"),640,480,Tt),Wd=se),m.glow.intensity=(Tt<.4?Tt*.2:K==="site"?.03:.12)+Math.sin(se*90)*.004),Yt+=P,Yt>1&&St==null&&(Yt=0,jt(Ro())),S.tick(se,P),Fe.tick(P),Ue.tick(P,se),me.tick(P,se,{night:(S.nightk||0)>.5,state:K}),f.uniforms.t.value=se%10,ln+=((Dt?1:0)-ln)*Math.min(1,P*3),m.blinds.scale.y=1-ln*.88,m.blinds.children.forEach((Mt,gt)=>{Mt.rotation.x=.25+ln*.6}),X.update({blinds:.3+.7*ln,power:De&&K!=="site"}),fe>0){fe-=P;let Mt=Math.sin(se*14)>0;m.spot.intensity=Mt?14:0,m.lavaL.color.setHSL(se*.5%1,1,.5),fe<=0&&(m.spot.intensity=ge?9:0)}zn+=P,Qt&&zn>1.2&&K!=="site"&&(zn=0,Jn());let Ge=X.level;if(Ge&&m.blobs&&(ae.intensity=.12+Ge*.3),ve>0&&(ve-=P,ve<.5&&(re.style.opacity=Math.max(0,ve*2))),K==="site"&&se-Xd<1/24){requestAnimationFrame(wh);return}if(Xd=se,d.strength=K==="site"?.12:.38,d.threshold=.9+.6*S.day,kn(),h.render(),pt){pt=!1;try{Ue.setPhoto(r.domElement.toDataURL("image/jpeg",.85))}catch{}}Cn.setVisible(K!=="site"&&K!=="skate"&&K!=="booting"&&K!=="zoom"),Cn.render(a),requestAnimationFrame(wh)},qd=function(){if(a.aspect=innerWidth/innerHeight,a.updateProjectionMatrix(),r.setSize(innerWidth,innerHeight),h.setSize(innerWidth,innerHeight),Cn&&Cn.resize(),K==="site"){let P=Ie();Oe.copy(P.pos),st.copy(P.look)}Ce.layout()},i=P=>document.getElementById(P),e=matchMedia("(pointer:coarse)").matches||innerWidth<700,t=e?"low":"high";try{t=localStorage.getItem("n0ise-quality")||t}catch{}let n=new URLSearchParams(location.search),s=i("gl"),r;try{r=new rh({canvas:s,antialias:!e,powerPreference:"high-performance"})}catch(P){throw i("load").textContent="WebGL is not available here, so the room cannot render. Open the hub instead.",i("load").innerHTML+=' <a href="hub.html" style="color:#c6ff00">open hub</a>',P}r.setPixelRatio(Math.min(devicePixelRatio,t==="high"?2:1.25)),r.setSize(innerWidth,innerHeight),r.outputColorSpace=tn,r.toneMapping=_r,r.shadowMap.enabled=!0,r.shadowMap.type=xr;let o=new Ms;o.background=new $e(328970);let a=new Gn(50,innerWidth/innerHeight,.02,1500),l=new _o(r);o.environment=l.fromScene(new yh,.04).texture,o.environmentIntensity=.3;let c=new Ae;r.getDrawingBufferSize(c);let h=new ch(r,new An(c.x,c.y,{type:On,samples:e?0:4}));h.addPass(new hh(o,a));let u=new Qa(o,a,c.x,c.y);u.updateGtaoMaterial({radius:.35,distanceExponent:1.5,thickness:1,scale:1.2,samples:12}),u.blendIntensity=.85,h.addPass(u),u.enabled=t==="high";let d=new So(new Ae(innerWidth/2,innerHeight/2),.35,.5,.9);h.addPass(d),h.addPass(new uh);let f=new Mo({uniforms:{tDiffuse:{value:null},t:{value:0},vig:{value:.32},grain:{value:.035}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`uniform sampler2D tDiffuse;uniform float t,vig,grain;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
 void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*.006;vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
 c*=1.-vig*smoothstep(.1,.7,r*1.6);c+=(h(vUv*vec2(1920.,1080.))-.5)*grain;gl_FragColor=vec4(c,1.);}`});h.addPass(f);let m=Sm(o,{mobile:e}),S=Dm(o,{center:new F(Bt.x,Bt.y,Bt.z),mobile:e});o.traverse(P=>{P.isMesh&&P.material&&P.material.isShaderMaterial&&(P.castShadow=!1)});let g=S.sunL;g.shadow.mapSize.set(t==="high"?2048:1024,t==="high"?2048:1024),g.shadow.radius=3,m.spot.shadow.radius=5;let p=null,v=null,y=!1,M=null,A=null,R=null,_=null,E=null,D={click(){w(2400,.03,"sine",.08)},pop(){w(180,.07,"square",.12)},land(){w(90,.12,"triangle",.18)},bail(){w(70,.25,"sawtooth",.14)},bump(){w(120,.05,"square",.08)},rattle(){if(!(!p||y))for(let P=0;P<5;P++)setTimeout(()=>w(3200+Math.random()*900,.025,"square",.03),P*70)},pick(){w(520,.05,"triangle",.06)},drop(){w(160,.09,"triangle",.1)},drawer(){O(300,.35,.12)},switch(){w(1800,.015,"square",.12),setTimeout(()=>w(900,.02,"square",.08),25)},secret(){[0,1,2].forEach(P=>setTimeout(()=>w([660,880,1320][P],.18,"sine",.07),P*110))},sip(){O(900,.25,.06)},roll(P,se){A&&(A.gain.value=P*.06*(se?0:1),R.frequency.value=300+P*1400)},grind(P){_&&_.gain.setTargetAtTime(P?.1:0,p.currentTime,.03)},spray(P){E&&E.gain.setTargetAtTime(P?.1:0,p.currentTime,.02)}},X=Tm(),ee=m.posters;ee.forEach((P,se)=>{let Ge=null;try{Ge=localStorage.getItem("n0ise-room-poster-"+se)}catch{}Ge&&Z(se,Ge)});let re=i("score"),ve=0,me=null,ye=km(o,{table:m.table,mobile:e,sfx:D,onTrick:(P,se)=>{re.innerHTML=`${P}${se?`<b>${se}</b>`:""}<small>score ${ye.score.toLocaleString()}</small>`,re.style.opacity=1,ve=se?2.6:1.6,se&&me&&me.react(se?"colour":"warning"),!se&&me&&me.react("undo")},onCombo:P=>{i("combo").innerHTML=P.text?`${P.text}<b>${P.base.toLocaleString()} \xD7 ${P.mult}</b>`:"";let se=i("bal");se.style.opacity=P.bal==null?0:1,P.bal!=null&&(se.firstElementChild.style.left=50+Math.max(-1,Math.min(1,P.bal))*46+"%")},onLetter:(P,se,Ge)=>{Be(`${P} \xB7 ${se}/${Ge} letters`),i("letters").textContent=ye.letters().join(" ")},onSecret:P=>Ue.secret(P)});m.table.traverse(P=>{P.userData.action="park"}),m.interactive.push(m.table),ye.park.traverse(P=>{P.userData.action="park"}),m.interactive.push(ye.park),ye.light.position.set(2.15-.56,.652+.16,.1+.38);let Fe=Fm({paintCv:m.paintCv,paintTex:m.paintTex,paint:m.paint,camera:a,dom:s,panel:i("sprayPanel"),sfx:D,scene:o}),pe=m.screenWorld,we=new F,Ce=Vm({$:i,getRect:Xe,onExit:()=>T(),sfx:D});i("crt").classList.toggle("mob",e);let Oe=new F(.5,1.75,1.85),st=new F(0,1,-2.3),qe=()=>a.aspect,it=()=>qe()<1.3?1+(1.3-qe())*1.1:1,de={y:-.1,p:-.2,drag:null},Y={room(){let P=it();return{pos:new F(.1,1.42,.25+(P-1)*1.4),look:new F(0,1.05,-2.3),fov:50+(P-1)*14}},wall(){let P=it(),se=Math.min(3.6,2.3*P+.2);return{pos:new F(-3+se,1.5,-.25),look:new F(-3,1.5,-.25),fov:50}},park(){return qe()<.9?{pos:new F(.35,1.15,.1),look:new F(2.15,.66,.1),fov:70}:{pos:new F(2.15-1.2,1.35,Math.min(1.75,.1+1.15*it())),look:new F(2.15,.66,.1),fov:50}},site(){return{...Ie(),fov:50}},window(){return{pos:new F(Bt.x+.12,1.72,-2.08),look:new F(Bt.x-.4,-.6,-9),fov:qe()<1?75:58}},seat(){let P=new F(.14,1.22,-1.02),se=Math.cos(de.p);return{pos:P,look:P.clone().add(new F(Math.sin(de.y)*se,Math.sin(de.p),-Math.cos(de.y)*se)),fov:qe()<1?72:60}},tv(){let P=Cn.viewPose();return qe()<1&&(P.pos.z+=.45,P.fov=62),P}},K="intro",x=null,Me=0,Te=0,Ke=50,He=P=>P<.5?4*P*P*P:1-Math.pow(-2*P+2,3)/2,ft=P=>{if(x){let se=x.done;x.done=()=>{se&&se(),P()}}else P()},_t={room:1,window:1,tv:1,seat:1},nt={room:"click the <b>monitor</b> \xB7 pick things up \xB7 open things \xB7 find what's hidden",wall:"drag on the bricks to <b>spray</b> \xB7 hold still and it runs",park:"press <b>Skate</b> or click the park to drop in",seat:"drag to look around \xB7 click the <b>monitor</b> to use it \xB7 click anything to pick it up",window:"the street, three floors down \xB7 click the <b>glass</b> to go back",tv:"paste a link \xB7 the TV plays it",inspect:"drag to turn it \xB7 scroll to bring it closer",skate:""},ct=()=>{i("hint").innerHTML=nt[K]||""},De=!1,Tt=0,We=!1,le={steer:0,push:0,jump:!1,flip:!1,grab:!1,manual:!1,dir:"none",spin:0,balance:0},Ee=new Set,Se=!1,Le=[],k={pos:new F,look:new F,h:0,init:!0},j=new F,N="park";addEventListener("keydown",P=>{if(!(P.target.matches&&P.target.matches("input,textarea"))){if(P.code==="Escape"){K==="site"?T():K==="skate"?W():K==="inspect"?et():at()?ze():(K==="wall"||K==="park"||K==="window"||K==="tv"||K==="seat")&&V("room");return}if((K==="room"||K==="seat")&&P.code==="Enter"&&rt(),K==="seat"){let se={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08],KeyA:[.12,0],KeyD:[-.12,0],KeyW:[0,.08],KeyS:[0,-.08]}[P.code];se&&(de.y=Math.max(-2.5,Math.min(2.5,de.y+se[0])),de.p=Math.max(-1,Math.min(.75,de.p+se[1])),P.preventDefault())}if(K==="skate"){if(P.repeat){["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(P.code)&&P.preventDefault();return}Ee.add(P.code),(P.code==="KeyJ"||P.code==="KeyF")&&(Se=!0),P.code==="KeyR"&&ye.reset(),["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(P.code)&&P.preventDefault()}}}),addEventListener("gamepadconnected",()=>Be("Controller connected. A ollie \xB7 X flip \xB7 B grab \xB7 Y manual \xB7 LB/RB spin \xB7 RT push")),addEventListener("keyup",P=>Ee.delete(P.code)),addEventListener("blur",()=>Ee.clear());let b={on:!1,x:0,y:0,manual:!1,jump:!1,grab:!1,flip:!1,push:!1};{let P=i("stick"),se=P.firstElementChild,Ge=Ot=>{let It=P.getBoundingClientRect(),rn=It.left+It.width/2,Mn=It.top+It.height/2,In=(Ot.clientX-rn)/(It.width/2),dn=(Ot.clientY-Mn)/(It.height/2),qi=Math.hypot(In,dn);qi>1&&(In/=qi,dn/=qi),b.x=Math.abs(In)<.12?0:In,b.y=dn,se.style.transform=`translate(${In*40}px,${dn*40}px)`};P.addEventListener("pointerdown",Ot=>{b.on=!0,P.setPointerCapture(Ot.pointerId),Ge(Ot)}),P.addEventListener("pointermove",Ot=>{b.on&&Ge(Ot)});let Mt=()=>{b.on=!1,b.x=b.y=0,se.style.transform=""};P.addEventListener("pointerup",Mt),P.addEventListener("pointercancel",Mt);let gt=(Ot,It)=>{let rn=i(Ot);rn.addEventListener("pointerdown",Mn=>{b[It]=!0,rn.setPointerCapture(Mn.pointerId)}),["pointerup","pointercancel"].forEach(Mn=>rn.addEventListener(Mn,()=>b[It]=!1))};gt("aOllie","jump"),gt("aShove","grab"),gt("aMan","manual"),gt("aPush","push"),i("aFlip").addEventListener("pointerdown",()=>b.flip=!0)}let L=new gr,z=new Ae,ce=i("tip"),he=i("file"),te=null,Re=null,be=0,ge=!0,Qe={chair:()=>K==="seat"?"stand up":"sit at the desk",monitor:()=>De?"enter n0ise":"power on",lamp:()=>ge?"lamp off":"lamp on",poster:()=>"swap poster art",wall:()=>"spray the wall",park:()=>"skate park",item:P=>"pick up \xB7 "+(Ue.info(P.item)||{}).name,drawer:()=>"open drawer",keyboard:()=>"lift keyboard",switch:()=>Ue.ceilOn?"ceiling light off":"ceiling light on",uv:()=>"blacklight",blinds:()=>Dt?"lower blinds":"raise blinds",window:()=>K==="window"?"back to the room":"look outside",ghost:()=>"N0BODY",ball:()=>"throw",fairy:()=>"fairy lights",clamp:()=>"park lamp",tv:()=>"TV",radio:()=>"boombox",lava:()=>"lava lamp"},Ct=()=>K==="room"||K==="park"||K==="wall"||K==="window"||K==="tv";s.addEventListener("pointermove",P=>{if(K==="seat"){if(Me=Te=0,de.drag){let Ge=3.2/innerWidth*(a.fov/60);if(de.y=Math.max(-2.5,Math.min(2.5,de.y-(P.clientX-de.drag[0])*Ge)),de.p=Math.max(-1,Math.min(.75,de.p+(P.clientY-de.drag[1])*Ge)),de.drag=[P.clientX,P.clientY],Math.hypot(P.clientX-Re[0],P.clientY-Re[1])>8){ce.style.display="none";return}}}else _t[K]&&(Me=P.clientX/innerWidth*2-1,Te=P.clientY/innerHeight*2-1);if(K==="inspect"&&Kt){Ue.rotateBy(P.clientX-Kt[0],P.clientY-Kt[1]),Kt=[P.clientX,P.clientY];return}if(!Ct()){ce.style.display="none";return}if(P.pointerType==="touch"||Fe.active){ce.style.display="none",s.style.cursor=Fe.active?"crosshair":"";return}te=je(P),te&&te.action&&(_t[K]||te.action==="park"||te.action==="wall")&&Qe[te.action]?(ce.style.display="block",ce.style.left=P.clientX+"px",ce.style.top=P.clientY+"px",ce.textContent=Qe[te.action](te),s.style.cursor="pointer"):(ce.style.display="none",s.style.cursor="")});let Kt=null;s.addEventListener("pointerdown",P=>{Re=[P.clientX,P.clientY],K==="seat"&&(de.drag=[P.clientX,P.clientY],s.setPointerCapture(P.pointerId)),K==="inspect"&&(Kt=[P.clientX,P.clientY],s.setPointerCapture(P.pointerId))}),s.addEventListener("wheel",P=>{K==="inspect"&&(Ue.zoom(P.deltaY*6e-4),P.preventDefault())},{passive:!1}),s.addEventListener("pointerup",P=>{if(Kt=null,de.drag=null,!Re||Math.hypot(P.clientX-Re[0],P.clientY-Re[1])>8||Fe.active||K==="inspect")return;let se=je(P);if(!se)return;if(K==="window"){(se.action==="window"||se.action==="blinds")&&V("room");return}if(!_t[K]){se.action==="park"&&(K==="park"?q():V("park"));return}let Ge=se.action;Ge==="monitor"?K==="room"||K==="seat"?rt():V("room"):Ge==="chair"?K==="seat"?V("room"):(de.y=-.1,de.p=-.2,V("seat",1.1)):Ge==="lamp"?(ge=!ge,D.switch(),m.spot.intensity=ge?9:0,m.warm.intensity=ge?.6:0,m.bulbMat.color.set(ge?16769704:3354664),ge&&m.bulbMat.color.multiplyScalar(3),Ue.checkUV()):Ge==="poster"?(be=se.idx,he.value="",he.click()):Ge==="park"?V("park"):Ge==="wall"?V("wall"):Ge==="item"?ke(se.item):Ge==="drawer"?Be(Ue.toggleDrawer()?"Something's in here.":""):Ge==="keyboard"?Ue.toggleKeyboard():Ge==="switch"?Ue.toggleCeil():Ge==="uv"?Ue.toggleUV():Ge==="blinds"?mi(!Dt):Ge==="window"?V("window"):Ge==="tv"?V("tv"):Ge==="radio"?Ye("radioPanel"):Ge==="lava"?Ue.lavaClick():Ge==="ghost"?me.poke():Ge==="ball"?Ue.throwBall():Ge==="fairy"?Ue.toggleFairy():Ge==="clamp"&&Ue.toggleClamp()}),he.addEventListener("change",()=>{let P=he.files[0];if(!P)return;let se=new FileReader;se.onload=()=>Z(be,se.result,!0),se.readAsDataURL(P)});let ne=i("toast"),Pe=0,Ue=Em({scene:o,camera:a,dom:s,W:m,sfx:D,toast:Be,onUse(P,se){P==="spray"?(Fe.sel(se),Be("Colour loaded. Go paint."),et(()=>V("wall"))):P==="skate"?et(()=>q()):P==="tape"?(et(),$({id:"tape",name:"noise floor mix",sub:"the tape from the drawer",gen:"tape"})):P==="record"?(et(),$({id:"rec"+se.v,name:se.name,sub:"vinyl",gen:"lofi",v:se.v}),se.v===5&&Ue.secret("bside"),me&&me.say(se.v===5?"\u2026you played it.":"Good one.")):P==="radio"?et(()=>Ye("radioPanel")):P==="read"?(et(),yn(se)):P==="snap"&&et(()=>setTimeout(()=>{pt=!0,D.click();let Ge=document.createElement("div");Ge.style.cssText="position:fixed;inset:0;background:#fff;z-index:40;pointer-events:none;transition:opacity .6s",document.body.appendChild(Ge),requestAnimationFrame(()=>requestAnimationFrame(()=>{Ge.style.opacity=0,setTimeout(()=>Ge.remove(),700)})),Be("Snapped. It's in the frame on the desk.")},450))}}),pt=!1;me=Im({scene:o,camera:a,interactive:m.interactive,toast:Be,onCaught:()=>Ue.secret("ghost")});let yt=null,bt=0;i("rdPrev").onclick=()=>{bt>0&&(bt--,sn(),D.click())},i("rdNext").onclick=()=>{bt<yt.pages.length-1?(bt++,sn(),D.click()):i("reader").classList.remove("on")},i("rdX").onclick=()=>i("reader").classList.remove("on");let H=()=>{i("secrets").textContent=`secrets ${Ue.found()}/${Ue.total}`};H();let ie=Ue.secret;Ue.secret=P=>{ie(P),H()};let ue=null,Ne="room";Ue.onDrop=()=>{tt(Ne),ct();let P=ue;ue=null,P&&P()},i("insUse").onclick=()=>{let P=i("inspect")._info;P&&P.use&&P.use.fn()},i("insDrop").onclick=()=>et();{let P=new xe(new xt(.44,.24,.18),new Xt({visible:!1}));P.position.set(2.8,1.42,-.9),P.rotation.y=-.6,P.userData.action="radio",o.add(P),m.interactive.push(P)}m.blobs[0].parent.traverse(P=>P.userData.action="lava"),m.interactive.push(m.blobs[0].parent);let Dt=!1,ln=0,Cn=Cm(o,{interactive:m.interactive});i("tvUrl").value=Cn.last||"",i("tvPanel").addEventListener("submit",P=>{P.preventDefault();let se=Cn.play(i("tvUrl").value);i("tvErr").textContent=se?"":"That link doesn't look like a video. Paste a YouTube, Vimeo or Twitch link, or a direct .mp4.",se&&(D.click(),K!=="tv"&&V("tv"))}),i("tvOff").onclick=()=>{Cn.off(),D.click()},i("tvBack").onclick=()=>V("room");let C=i("radioPanel");C.querySelector(".st").innerHTML=Od.map(P=>`<button type="button" data-id="${P.id}"><b>${P.name}</b><small>${P.sub}</small></button>`).join(""),X.onState=(P,se)=>{C.querySelectorAll(".st button").forEach(Ge=>Ge.classList.toggle("on",!!P&&Ge.dataset.id===P.id)),i("rNow").textContent=P?`${se==="error"?"can't reach ":se==="buffering"?"tuning ":"on air \xB7 "}${P.name}`:"off",ae.intensity=P?.25:0},C.querySelector(".st").addEventListener("click",P=>{let se=P.target.closest("button");if(!se)return;let Ge=Od.find(Mt=>Mt.id===se.dataset.id);if(X.current&&X.current.id===Ge.id){X.stop();return}$(Ge)}),i("rForm").addEventListener("submit",P=>{P.preventDefault();let se=i("rUrl").value.trim();if(!/^https?:\/\//.test(se)){i("rNow").textContent="Paste a full link that starts with https://";return}$({id:"url",name:se.replace(/^https?:\/\//,"").slice(0,40),sub:"your link",url:se})}),i("rOff").onclick=()=>X.stop(),i("rVol").oninput=P=>X.setVol(P.target.value/100);let ae=new vn(8060864,0,1.2,2);ae.position.set(2.62,1.45,-.78),o.add(ae);let oe="";addEventListener("keydown",P=>{P.target.matches&&P.target.matches("input,textarea")||(oe=(oe+P.key).slice(-5).toLowerCase(),(oe==="n0ise"||oe==="noise")&&(oe="",Ve()))});let fe=0;i("dock").addEventListener("click",P=>{let se=P.target.closest("button");if(!se)return;D.click();let Ge=se.dataset.v;if(K==="inspect"&&et(),Ge){V(K===Ge?"room":Ge);return}if(se.id==="bRadio"){Ye("radioPanel");return}if(se.id==="bRoom"&&V("room"),se.id==="bSpray"&&(K!=="wall"&&V("wall"),Fe.active=!0,Ye("sprayPanel"),i("sprayPanel").classList.contains("on")||(Fe.active=!1)),se.id==="bFree"){if(K==="skate")return;_t[K]||V("room",.6),ft(()=>q("free"));return}se.id==="bPlay"&&q(),se.id==="bTime"&&Ye("time")}),i("sprayPanel").addEventListener("click",P=>{P.target.id==="spOk"&&(Fe.active=!1,ze())});let ht=P=>{y=P,X.setMuted(P),v&&(v.gain.value=y?0:.6),i("mute").textContent=y?"sound off":"sound on"};i("mute").onclick=()=>ht(!y),i("reset").onclick=_e,i("skx").onclick=W,i("parkGo").onclick=()=>{D.click(),q()},i("crtTop").onclick=()=>{Ce.setCRT(!Ce.crtOn),i("crtTop").textContent=Ce.crtOn?"CRT on":"CRT off"},i("crtTop").textContent=Ce.crtOn?"CRT on":"CRT off";let St=n.has("hour")?+n.get("hour"):null,Ut=i("hourS"),lt=i("hourLive"),kt=i("hourL"),Pn=P=>String(Math.floor(P)).padStart(2,"0")+":"+String(Math.floor(P%1*60)).padStart(2,"0"),Qt=!0,zn=0,ot=null;Ut.oninput=()=>{St=+Ut.value,jt(St)},lt.onclick=()=>{St=null,jt(Ro())},jt(St??Ro());let Yt=0,us=i("bar").firstElementChild,Kn=i("brandsub");m.props.start((P,se)=>{Qt=!0,us.style.width=Math.round(P/se*100)+"%",Kn.textContent=P<se?`dressing the room ${P}/${se}`:m.props.failed?`room ready \xB7 ${m.props.failed} props offline, stand-ins used`:"room ready"});let tr=i("splash");i("load").textContent="room ready",i("splash").classList.add("ready");let Si=i("sRemember");Si.checked=!!Th;let Ni=0,Wt=[],hi=P=>{t=P;try{localStorage.setItem("n0ise-quality",P)}catch{}u.enabled=P==="high",r.setPixelRatio(Math.min(devicePixelRatio,P==="high"?2:1)),qd(),document.querySelectorAll("#sQual button").forEach(se=>se.setAttribute("aria-pressed",se.dataset.q===P))};hi(t),i("sQual").addEventListener("click",P=>{let se=P.target.closest("button");se&&hi(se.dataset.q)}),i("sSound").onclick=()=>{ht(!y),i("sSound").setAttribute("aria-pressed",!y),i("sSound").textContent=y?"Sound off":"Sound on"},(()=>{let P=Ro();i("sTime").textContent=`${Pn(P)} \xB7 ${P>=20||P<6?"night":P<8?"dawn":P<17?"day":"dusk"} outside`})(),i("sEnter").onclick=Fn,i("sApps").onclick=()=>{try{Si.checked?localStorage.setItem("n0ise-entry","apps"):localStorage.removeItem("n0ise-entry")}catch{}location.href="hub.html"},(n.has("skip")||Th==="room"&&n.has("room"))&&Fn();let bi=performance.now(),Io=0,Vd={getDelta(){let P=performance.now(),se=(P-bi)/1e3;return bi=P,Io+=Math.min(se,.05),se},get elapsedTime(){return Io}},Wd=0,Xd=0,il=new F;i("crt").addEventListener("transitionend",()=>{}),wh(),addEventListener("resize",qd),window.N0ISE_ROOM={ex:Ue,tv:Cn,room:X,inspect:ke,putDown:et,setBlinds:mi,setPoster:(P,se)=>Z(P,se,!0),resetPosters:_e,setHour:P=>{St=P,jt(P)},state:()=>K,scene:o,camera:a,skate:ye,spray:Fe,screenUI:Ce,goView:V,enterMonitor:rt,enterSkate:q,props:m.props}}
