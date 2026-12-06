/* Collision from a model's real triangles, for walking and driving in the 3D page (walk.js, mechanics.js).
   The old rule was one bounding box per object, which turns a hall, a house or a car into a solid block: you could not walk in through the door.
   Here every visible mesh is baked into world space (so scale, rotation and per-part edits are exact) and put in a 2D grid over the ground plane.
   Queries: sphere hit and push-out (walls, a capsule is three spheres), floorY (highest walkable surface under a point), and a wireframe for the debug view.
   Plain JS, no dependencies. Cost: 36 bytes per triangle plus the grid; a 300k-triangle hall bakes in about a second and is cached until it moves. */

/* triangles of every visible mesh under root, in world space: Float32Array of 9 numbers per triangle */
export function bakeTriangles(THREE,root){
  root.updateMatrixWorld(true);
  const out=[],a=new THREE.Vector3(),m=new THREE.Matrix4();let total=0;
  const meshes=[];
  root.traverseVisible(n=>{
    if(!n.isMesh||n.isSkinnedMesh||n.userData.noView||n.userData.zone||n.userData.collide===false)return;
    if(n.material&&!Array.isArray(n.material)&&n.material.visible===false)return;
    const g=n.geometry,p=g&&g.attributes&&g.attributes.position;if(!p)return;
    meshes.push(n);total+=(g.index?g.index.count:p.count)/3*(n.isInstancedMesh?Math.min(n.count,2000):1);
  });
  const buf=new Float32Array(total*9);let w=0;
  for(const n of meshes){
    const g=n.geometry,p=g.attributes.position,ix=g.index,cnt=ix?ix.count:p.count,inst=n.isInstancedMesh?Math.min(n.count,2000):1,im=new THREE.Matrix4();
    for(let k=0;k<inst;k++){
      if(n.isInstancedMesh){n.getMatrixAt(k,im);m.multiplyMatrices(n.matrixWorld,im);}else m.copy(n.matrixWorld);
      const e=m.elements;
      for(let i=0;i<cnt;i++){const vi=ix?ix.getX(i):i,x=p.getX(vi),y=p.getY(vi),z=p.getZ(vi);
        buf[w++]=e[0]*x+e[4]*y+e[8]*z+e[12];buf[w++]=e[1]*x+e[5]*y+e[9]*z+e[13];buf[w++]=e[2]*x+e[6]*y+e[10]*z+e[14];}
    }
  }
  return buf.subarray(0,w-(w%9));
}

/* closest point on triangle abc to p (Ericson, Real-Time Collision Detection); writes into out and returns squared distance */
function closestOnTri(px,py,pz,ax,ay,az,bx,by,bz,cx,cy,cz,out){
  const abx=bx-ax,aby=by-ay,abz=bz-az,acx=cx-ax,acy=cy-ay,acz=cz-az,apx=px-ax,apy=py-ay,apz=pz-az;
  const d1=abx*apx+aby*apy+abz*apz,d2=acx*apx+acy*apy+acz*apz;let x,y,z;
  if(d1<=0&&d2<=0){x=ax;y=ay;z=az;}
  else{
    const bpx=px-bx,bpy=py-by,bpz=pz-bz,d3=abx*bpx+aby*bpy+abz*bpz,d4=acx*bpx+acy*bpy+acz*bpz;
    if(d3>=0&&d4<=d3){x=bx;y=by;z=bz;}
    else{
      const vc=d1*d4-d3*d2;
      if(vc<=0&&d1>=0&&d3<=0){const v=d1/(d1-d3);x=ax+abx*v;y=ay+aby*v;z=az+abz*v;}
      else{
        const cpx=px-cx,cpy=py-cy,cpz=pz-cz,d5=abx*cpx+aby*cpy+abz*cpz,d6=acx*cpx+acy*cpy+acz*cpz;
        if(d6>=0&&d5<=d6){x=cx;y=cy;z=cz;}
        else{
          const vb=d5*d2-d1*d6;
          if(vb<=0&&d2>=0&&d6<=0){const w=d2/(d2-d6);x=ax+acx*w;y=ay+acy*w;z=az+acz*w;}
          else{
            const va=d3*d6-d5*d4;
            if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){const w=(d4-d3)/((d4-d3)+(d5-d6));x=bx+(cx-bx)*w;y=by+(cy-by)*w;z=bz+(cz-bz)*w;}
            else{const den=1/(va+vb+vc),v=vb*den,w=vc*den;x=ax+abx*v+acx*w;y=ay+aby*v+acy*w;z=az+abz*v+acz*w;}
          }
        }
      }
    }
  }
  out.x=x;out.y=y;out.z=z;const dx=px-x,dy=py-y,dz=pz-z;return dx*dx+dy*dy+dz*dz;
}

/* tris: Float32Array (9 per triangle, world space). Returns the collider. */
export function makeCollider(tris){
  const n=Math.floor(tris.length/9);
  let x0=1e30,y0=1e30,z0=1e30,x1=-1e30,y1=-1e30,z1=-1e30;
  const minY=new Float32Array(n),maxY=new Float32Array(n);
  for(let t=0;t<n;t++){const o=t*9;let lo=1e30,hi=-1e30;
    for(let k=0;k<3;k++){const x=tris[o+k*3],y=tris[o+k*3+1],z=tris[o+k*3+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;if(y<lo)lo=y;if(y>hi)hi=y;}
    minY[t]=lo;maxY[t]=hi;}
  if(!n){x0=y0=z0=x1=y1=z1=0;}
  const sx=Math.max(x1-x0,.01),sz=Math.max(z1-z0,.01),cs=Math.max(.3,Math.sqrt(sx*sz/16000)),nx=Math.min(512,Math.ceil(sx/cs)+1),nz=Math.min(512,Math.ceil(sz/cs)+1);
  const cx=i=>Math.min(nx-1,Math.max(0,Math.floor((i-x0)/cs))),cz=i=>Math.min(nz-1,Math.max(0,Math.floor((i-z0)/cs)));
  const count=new Uint32Array(nx*nz+1);
  const range=t=>{const o=t*9;let a=1e30,b=-1e30,c=1e30,d=-1e30;for(let k=0;k<3;k++){const x=tris[o+k*3],z=tris[o+k*3+2];if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z;}return [cx(a),cx(b),cz(c),cz(d)];};
  for(let t=0;t<n;t++){const [i0,i1,j0,j1]=range(t);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)count[j*nx+i+1]++;}
  for(let i=0;i<nx*nz;i++)count[i+1]+=count[i];
  const cell=new Uint32Array(count[nx*nz]),fill=count.slice(0,nx*nz);
  for(let t=0;t<n;t++){const [i0,i1,j0,j1]=range(t);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)cell[fill[j*nx+i]++]=t;}
  const tmp={x:0,y:0,z:0};
  /* sphere vs triangles. Returns true on a hit. If out is given it gets the deepest contact: closest point (x,y,z) and its distance d. */
  function sphere(x,y,z,r,out){
    if(x+r<x0||x-r>x1||z+r<z0||z-r>z1||y+r<y0||y-r>y1)return false;
    const i0=cx(x-r),i1=cx(x+r),j0=cz(z-r),j1=cz(z+r),r2=r*r;let best=r2,hit=false;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=j*nx+i;
      for(let q=count[c];q<count[c+1];q++){const t=cell[q];if(maxY[t]<y-r||minY[t]>y+r)continue;const o=t*9;
        const d2=closestOnTri(x,y,z,tris[o],tris[o+1],tris[o+2],tris[o+3],tris[o+4],tris[o+5],tris[o+6],tris[o+7],tris[o+8],tmp);
        if(d2<best){hit=true;if(!out)return true;best=d2;out.x=tmp.x;out.y=tmp.y;out.z=tmp.z;out.d=Math.sqrt(d2);}}}
    return hit;
  }
  /* highest walkable surface (normal not flat-on sideways) at (x,z) that is at or below maxY; -Infinity if none. Double sided, so a flipped floor still holds you up. */
  function floorY(x,z,maxY){
    if(x<x0||x>x1||z<z0||z>z1||maxY<y0)return -Infinity;
    const c=cz(z)*nx+cx(x);let best=-Infinity;
    for(let q=count[c];q<count[c+1];q++){const t=cell[q];if(minY[t]>maxY)continue;const o=t*9;
      const ax=tris[o],ay=tris[o+1],az=tris[o+2],bx=tris[o+3],by=tris[o+4],bz=tris[o+5],qx=tris[o+6],qy=tris[o+7],qz=tris[o+8];
      const ux=bx-ax,uy=by-ay,uz=bz-az,vx=qx-ax,vy=qy-ay,vz=qz-az;
      const nxn=uy*vz-uz*vy,nyn=uz*vx-ux*vz,nzn=ux*vy-uy*vx,len=Math.hypot(nxn,nyn,nzn);
      if(len<1e-12||Math.abs(nyn)/len<.5)continue;
      // point in triangle in the xz plane (signed areas)
      const d=(bz-qz)*(ax-qx)+(qx-bx)*(az-qz);if(Math.abs(d)<1e-12)continue;
      const l1=((bz-qz)*(x-qx)+(qx-bx)*(z-qz))/d,l2=((qz-az)*(x-qx)+(ax-qx)*(z-qz))/d,l3=1-l1-l2,e=-1e-4;
      if(l1<e||l2<e||l3<e)continue;
      const y=l1*ay+l2*by+l3*qy;if(y<=maxY&&y>best)best=y;}
    return best;
  }
  return {tris:n,bounds:{x0,y0,z0,x1,y1,z1},sphere,floorY,data:tris};
}

/* a wireframe of the collision triangles for the debug view (at most ~maxTris, evenly thinned) */
export function debugLines(THREE,tris,{maxTris=90000,color=0x00ff9c}={}){
  const n=Math.floor(tris.length/9),stride=Math.max(1,Math.ceil(n/maxTris)),m=Math.ceil(n/stride),pos=new Float32Array(m*18);let w=0;
  for(let t=0;t<n;t+=stride){const o=t*9;
    for(const [a,b] of [[0,3],[3,6],[6,0]]){pos[w++]=tris[o+a];pos[w++]=tris[o+a+1];pos[w++]=tris[o+a+2];pos[w++]=tris[o+b];pos[w++]=tris[o+b+1];pos[w++]=tris[o+b+2];}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos.subarray(0,w),3));
  const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.7,depthTest:false}));l.renderOrder=998;l.frustumCulled=false;l.userData.noView=true;l.userData.debugCollider=true;return l;
}
