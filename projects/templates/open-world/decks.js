// Bin the rendered road triangles. Last contact selects the correct level
// at a stacked crossing. Traffic can use its actual OSM way instead.
export class Decks {
  cells=new Map();
  add(a,start,r){
    for(let i=start;i<a.i.length;i+=3){
      const tri=a.i.slice(i,i+3).map(q=>a.p.slice(q*3,q*3+3));
      const [A,B,C]=tri, dx=B[0]-A[0],dz=B[2]-A[2],ex=C[0]-A[0],ez=C[2]-A[2],det=dx*ez-dz*ex;
      if(Math.abs(det)<1e-7)continue;
      const face={A,B,C,dx,dz,ex,ez,det,id:r.id};
      const xs=tri.map(p=>p[0]),zs=tri.map(p=>p[2]);
      for(let i=Math.floor(Math.min(...xs)/16);i<=Math.floor(Math.max(...xs)/16);i++)
        for(let j=Math.floor(Math.min(...zs)/16);j<=Math.floor(Math.max(...zs)/16);j++){
          const key=i*128+j;
          if(!this.cells.has(key))this.cells.set(key,[]);
          this.cells.get(key).push(face);
        }
    }
  }
  at(x,z,ground,last,way){
    const cell=this.cells.get(Math.floor(x/16)*128+Math.floor(z/16));
    if(!cell)return ground;
    let height=ground,score=way!=null?Infinity:Math.abs(last-ground)+.36;
    for(const {A,B,C,dx,dz,ex,ez,det,id} of cell){
      if(way!=null&&id!==way)continue;
      const u=((x-A[0])*ez-(z-A[2])*ex)/det,v=(dx*(z-A[2])-dz*(x-A[0]))/det;
      if(u<-.001||v<-.001||u+v>1.001)continue;
      const y=A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]);
      const d=way!=null?0:Math.abs(last-y);
      if(d<score){height=y;score=d;}
    }
    return height;
  }
}
