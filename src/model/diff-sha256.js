// Portable streaming SHA-256 for deterministic model comparison fingerprints.
// No DOM, Node Buffer, platform crypto or dependency. The CLI uses Node's
// native digest via the same comparison-engine interface. Not an auth API.
const K=Uint32Array.from([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
]);
const H0=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
const rot=(x,n)=>(x>>>n)|(x<<(32-n)),encoder=new TextEncoder();
export function createDiffHash(algorithm='sha256'){
  if(algorithm!=='sha256')throw Error('Model diff supports SHA-256.');
  const H=Uint32Array.from(H0),W=new Uint32Array(64),tail=new Uint8Array(64);
  let n=0,total=0,done=false;
  function compress(a,at){
    for(let i=0;i<16;i++){const j=at+i*4;W[i]=(a[j]<<24)|(a[j+1]<<16)|(a[j+2]<<8)|a[j+3];}
    for(let i=16;i<64;i++){const u=W[i-15],v=W[i-2],s0=rot(u,7)^rot(u,18)^(u>>>3),s1=rot(v,17)^rot(v,19)^(v>>>10);W[i]=(W[i-16]+s0+W[i-7]+s1)>>>0;}
    let a0=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(let i=0;i<64;i++){
      const s1=rot(e,6)^rot(e,11)^rot(e,25),ch=(e&f)^(~e&g),t1=(h+s1+ch+K[i]+W[i])>>>0,s0=rot(a0,2)^rot(a0,13)^rot(a0,22),maj=(a0&b)^(a0&c)^(b&c),t2=(s0+maj)>>>0;
      h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a0;a0=(t1+t2)>>>0;
    }
    H[0]=(H[0]+a0)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;
    H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
  }
  const api={
    update(data){
      if(done)throw Error('Hash already finalized.');
      const a=typeof data==='string'?encoder.encode(data):data;
      if(!(a instanceof Uint8Array))throw TypeError('Model hash takes UTF-8 text or byte arrays.');
      total+=a.length;if(!Number.isSafeInteger(total)||total>Number.MAX_SAFE_INTEGER/8)throw Error('Model hash input too large.');
      let k=0;
      if(n){const m=Math.min(64-n,a.length);tail.set(a.subarray(0,m),n);n+=m;k+=m;if(n===64){compress(tail,0);n=0;}}
      for(;k+64<=a.length;k+=64)compress(a,k);
      if(k<a.length){tail.set(a.subarray(k),0);n=a.length-k;}
      return api;
    },
    digest(format='hex'){
      if(format!=='hex'||done)throw Error('Model hash digest must be finalized once as hex.');
      done=true;tail[n++]=0x80;
      if(n>56){tail.fill(0,n);compress(tail,0);n=0;}
      tail.fill(0,n,56);
      const dv=new DataView(tail.buffer);dv.setUint32(56,Math.floor(total/0x20000000),false);dv.setUint32(60,(total*8)>>>0,false);
      compress(tail,0);
      return Array.from(H,x=>x.toString(16).padStart(8,'0')).join('');
    }
  };
  return api;
}
