// Extra native packed litter on the *quiet edge* of mapped commercial footways.
// Nothing new is generated or downloaded: these are the actual resident kit ids.
// Keep all added pieces under 0.3m tall and 0.6m wide, excluded from collision and far LOD by Stage.
import { h1 } from './stalls.js';
import { PLAIN, SPARED } from './graffiti.js';
import { SURF } from './surface.js';
export const STREET_LITTER = Object.freeze(['01-cooldrink-can-upright','13-discarded-chip-packet','20-paper-cup-on-side','23-open-foam-takeaway-box','29-newspaper-paper-stack','41-flattened-corrugated-carton','44-market-close-litter-cluster','18-collapsed-carton','SC41-walkway-blown-litter','GD24-brown-paper-tape-curls']);
export const LITTER_BUDGET = Object.freeze({items:48,triangles:18000,cellItems:7,cellTriangles:4200});
const home=/^(house|detached|semidetached_house|residential|bungalow|terrace|apartments|dormitory|hut|farm)$/;
const walk=c=>c===SURF.PAVEMENT||c===SURF.PLAZA||c===SURF.YARD;
const sizeOf=b=>Math.hypot(Math.max(Math.abs(b[0]),Math.abs(b[3])),Math.max(Math.abs(b[2]),Math.abs(b[5])));
const key=(x,z,s)=>Math.floor(x/s)+','+Math.floor(z/s);
// q uses the same exact [id,x,y,z,yaw,tint,spot,wall] schema as Stage's normal layout.
export function streetLitter(tile,H,cls,free,models,existing=[],eligible=()=>false){
  if(tile.country&&!tile.town||!models)return [];
  const pool=STREET_LITTER.map(id=>({id,...models(id)})).filter(m=>m.b&&m.b[4]-m.b[1]<=.30&&m.tris>0&&m.tris<=1800&&m.b[3]-m.b[0]<=.6&&m.b[5]-m.b[2]<=.6);
  if(!pool.length)return [];
  const grid=new Map(),out=[],cells=new Map(),T=tile.size||1000,put=(x,z,r)=>{for(let a=Math.floor((x-r)/8);a<=Math.floor((x+r)/8);a++)for(let b=Math.floor((z-r)/8);b<=Math.floor((z+r)/8);b++){let k=a+','+b;(grid.get(k)||grid.set(k,[]).get(k)).push([x,z,r]);}};
  for(const q of existing){const b=models(q[0])?.b;const r=b?Math.hypot(Math.max(Math.abs(b[0]),Math.abs(b[3]))*(q[8]||1),Math.max(Math.abs(b[2]),Math.abs(b[5]))):.75;if(Number.isFinite(r))put(q[1],q[3],r+.08);}
  const overlaps=(x,z,r)=>{for(let a=Math.floor((x-r)/8);a<=Math.floor((x+r)/8);a++)for(let b=Math.floor((z-r)/8);b<=Math.floor((z+r)/8);b++)if((grid.get(a+','+b)||[]).some(([X,Z,R])=>Math.hypot(x-X,z-Z)<r+R+.08))return true;return false;};
  const rail=(x,z)=>{for(const r of tile.rails||[])for(let i=2;i<r.p.length;i+=2){const ax=r.p[i-2]/10,az=r.p[i-1]/10,bx=r.p[i]/10,bz=r.p[i+1]/10;if(Math.min(ax,bx)>x+4||Math.max(ax,bx)<x-4||Math.min(az,bz)>z+4||Math.max(az,bz)<z-4)continue;const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-ax-dx*t,z-az-dz*t)<4)return true;}return false;};
  const roadSafe=(x,z)=>[[.6,0],[-.6,0],[0,.6],[0,-.6]].every(([a,b])=>{const k=cls(x+a,z+b);return k!==SURF.ROAD&&k!==SURF.APRON&&k!==SURF.WATER;});
  let tris=0;
  // Stable hashed ordering avoids the old array-order bias toward the first building in a tile.
  const buildings=tile.buildings.filter(b=>b.h>=2.8&&!b.mh&&!home.test(b.k||'')&&!SPARED.test(b.k||'')&&(PLAIN.test(b.k||'')||eligible(b))).slice().sort((a,b)=>h1(a.id%1000003,721)-h1(b.id%1000003,721)||a.id-b.id);
  for(const b of buildings){const p=b.p,n=p.length/2,id=b.id%1000003;let A=0,long=0,entrance=-1;for(let i=0;i<n;i++){const j=(i+1)%n;A+=p[2*i]*p[2*j+1]-p[2*j]*p[2*i+1];const l=Math.hypot(p[2*j]-p[2*i],p[2*j+1]-p[2*i+1]);if(l>long){long=l;entrance=i;}}if(Math.abs(A)/200<35)continue;const side=A>0?1:-1;
    for(let i=0;i<n;i++){const j=(i+1)%n,ax=p[2*i]/10,az=p[2*i+1]/10,dx=p[2*j]/10-ax,dz=p[2*j+1]/10-az,L=Math.hypot(dx,dz);if(L<4.5||h1(id,i,723)>.7)continue;const nx=side*dz/L,nz=-side*dx/L,tx=dx/L,tz=dz/L;
      const u=1.3+h1(id,i,725)*(L-2.6);if(i===entrance&&Math.abs(u-L*.5)<2.1)continue;
      for(let k=0,m=1+Math.floor(h1(id,i,727)*3);k<m;k++){if(out.length>=LITTER_BUDGET.items||tris>=LITTER_BUDGET.triangles)return out;const model=pool[Math.floor(h1(id,i*5+k,729)*pool.length)],r=sizeOf(model.b),v=u+(k-(m-1)*.5)*(.55+h1(id,i,731)*.28);if(v-r<.7||v+r>L-.7||i===entrance&&Math.abs(v-L*.5)<2.1)continue;const d=.32+r+h1(id,i*5+k,733)*.35,x=ax+tx*v+nx*d,z=az+tz*v+nz*d;
        if(x<1.5||z<1.5||x>T-1.5||z>T-1.5||!free(x,z)||overlaps(x,z,r))continue;
        const C=key(x,z,100),c=cells.get(C)||[0,0];if(c[0]>=LITTER_BUDGET.cellItems||c[1]+model.tris>LITTER_BUDGET.cellTriangles||tris+model.tris>LITTER_BUDGET.triangles)continue;
        // Each entire footprint stays on approved ground, plus a continuous empty walking strip outward.
        const yaw=h1(id,i*5+k,735)*Math.PI*2,co=Math.cos(yaw),si=Math.sin(yaw),B=model.b,points=[[0,0],[B[0],B[2]],[B[3],B[2]],[B[0],B[5]],[B[3],B[5]]].map(([a,b])=>[x+a*co+b*si,z-a*si+b*co]);
        if(!points.every(([X,Z])=>walk(cls(X,Z))&&free(X,Z)&&roadSafe(X,Z))||rail(x,z))continue;
        if(![.65,1.25].every(w=>[-.3,.3].every(h=>{const X=x+nx*(r+w)+tx*h,Z=z+nz*(r+w)+tz*h;return walk(cls(X,Z))&&free(X,Z)&&!overlaps(X,Z,.25);})))continue;
        const hs=points.map(([X,Z])=>H(X,Z));if(hs.some(h=>!Number.isFinite(h))||Math.max(...hs)-Math.min(...hs)>.024)continue;
        const q=[model.id,x,Math.max(...hs)-B[1]+.002,z,yaw,0xffffff,-1,0];out.push(q);put(x,z,r);tris+=model.tris;cells.set(C,[c[0]+1,c[1]+model.tris]);
      }
    }
  }return out;
}
