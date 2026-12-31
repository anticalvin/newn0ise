// Grind candidates come from the same drawn kerb vertices as walking contact.
// Region metres, [x,z,y], not render origin or Room's amplified coordinates.
const CELL=16, key=(x,z)=>x+','+z, q=p=>p.map(n=>Math.round(n*100)).join(',');
export class CurbIndex {
  cells=new Map();
  constructor(meshes,ox,oz,region='world') {
    for(const m of meshes){const g=m.geometry,p=g?.attributes?.position?.array;if(!p)continue;
      for(const b of g.userData?.curbBands||[]){const pts=[];for(let i=b.start;i+5<b.end;i+=6){const k=i+(b.side>0?0:3);pts.push([p[k]+ox,p[k+2]+oz,p[k+1]]);}if(pts.length<2)continue;
        const ends=[q(pts[0]),q(pts.at(-1))].sort(),rail={id:[region,b.way,...ends].join(':'),name:'street kerb',way:b.way,pts,closed:false};
        for(let i=1;i<pts.length;i++){const a=pts[i-1],c=pts[i],dx=c[0]-a[0],dz=c[1]-a[1],l2=dx*dx+dz*dz;if(l2<.0001)continue;const seg={a,c,dx,dz,l2,rail};for(let x=Math.floor(Math.min(a[0],c[0])/CELL);x<=Math.floor(Math.max(a[0],c[0])/CELL);x++)for(let z=Math.floor(Math.min(a[1],c[1])/CELL);z<=Math.floor(Math.max(a[1],c[1])/CELL);z++){const k=key(x,z);(this.cells.get(k)||this.cells.set(k,[]).get(k)).push(seg);}}
      }
    }
  }
  near(x,z,y,radius=8){if(![x,z,y,radius].every(Number.isFinite)||radius<=0)return [];radius=Math.min(radius,20);const out=new Map(),seen=new Set();for(let i=Math.floor((x-radius)/CELL);i<=Math.floor((x+radius)/CELL);i++)for(let j=Math.floor((z-radius)/CELL);j<=Math.floor((z+radius)/CELL);j++)for(const s of this.cells.get(key(i,j))||[]){if(seen.has(s))continue;seen.add(s);const {a,c,dx,dz,l2,rail}=s,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l2)),d2=(x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2,hy=a[2]+(c[2]-a[2])*t;if(d2>radius*radius||Math.abs(y-hy)>1.2)continue;const old=out.get(rail.id);if(!old||old.d2>d2)out.set(rail.id,{rail,d2});}return [...out.values()];}
}
