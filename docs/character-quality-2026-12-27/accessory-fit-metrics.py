import json,base64,numpy as np,sys,os
from pathlib import Path
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
root=Path(os.environ.get('N0ISE_EVIDENCE_DIR','accessory-fit-evidence'));out=[]
def unpack(s,t):return np.frombuffer(base64.b64decode(s),t)
def mesh(m):return unpack(m['p'],'<f4').reshape(-1,3).astype(float),unpack(m['i'],'<u4').reshape(-1,3)
def axis(row,normal):
 l=np.array(row['landmarks']['eye.L']);r=np.array(row['landmarks']['eye.R']);mid=(l+r)/2
 x=(l-r)/np.linalg.norm(l-r);d=Rotation.from_quat(row['headQ'])*Rotation.from_quat(normal['headQ']).inv()
 up=d.apply([0,1,0]);y=up-x*np.dot(up,x);y/=np.linalg.norm(y);z=np.cross(x,y);return mid,np.stack([x,y,z],1),float(np.linalg.norm(l-r))
def transform(m,ax):p,i=mesh(m);return (p-ax[0])@ax[1],i
def intersections(a,b):
 # conservative candidate broad phase + strict segment/triangle crossing (no coplanar touches)
 A, B=a,b
 amin=A.min(1);amax=A.max(1);bmin=B.min(1);bmax=B.max(1)
 lo=amin.min(0)-1e-6;hi=amax.max(0)+1e-6
 valid=np.where(np.all((bmax>=lo)&(bmin<=hi),axis=1))[0]
 B=B[valid];bmin=bmin[valid];bmax=bmax[valid]
 if not len(B):return np.array([],int),np.array([],int),B
 ac=A.mean(1);bc=B.mean(1);ar=np.linalg.norm(A-ac[:,None],axis=2).max(1);br=np.linalg.norm(B-bc[:,None],axis=2).max(1)
 candidates=cKDTree(bc).query_ball_point(ac,ar+br.max()+1e-6)
 u=[];v=[]
 for i,j in enumerate(candidates):
  if not j:continue
  j=np.asarray(j);j=j[np.all((bmax[j]>=amin[i]-1e-7)&(bmin[j]<=amax[i]+1e-7),axis=1)]
  u.extend([i]*len(j));v.extend(j.tolist())
 if not u:return np.array([],int),np.array([],int),B
 u,v=np.asarray(u),np.asarray(v);X=A[u];Y=B[v]
 def probe(P,Q):
  E=Q[:,1]-Q[:,0];F=Q[:,2]-Q[:,0];yes=np.zeros(len(P),bool)
  for k in range(3):
   O=P[:,k];D=P[:,(k+1)%3]-O;C=np.cross(D,F);den=np.einsum('ij,ij->i',E,C);ok=np.abs(den)>1e-12
   det=np.where(ok,1./np.where(ok,den,1.),0.);S=O-Q[:,0];U=np.einsum('ij,ij->i',S,C)*det
   T=np.cross(S,E);V=np.einsum('ij,ij->i',D,T)*det;t=np.einsum('ij,ij->i',F,T)*det
   yes|=ok&(U>1e-6)&(V>1e-6)&(U+V<1-1e-6)&(t>1e-6)&(t<1-1e-6)
  return yes
 h=probe(X,Y)|probe(Y,X)
 return u[h],valid[v[h]],B
def partzones(C,ipd):
 x,y,z=C.T
 return np.where(z>=-.12*ipd,np.where(abs(x)<=.2*ipd,'bridge','front-nonbridge'),np.where(z>-.77*ipd,'mid-temple','rear-ear-zone'))
def front_gaps(pts,head,ipd):
 # Depth along canonical forward Z to front-most face triangle at the same projected x/y.
 # Only sampled vertices of intersecting nonbridge front triangles; not whole signed-distance ground truth.
 if not len(pts):return None
 low=head[:,:,:2].min(1);high=head[:,:,:2].max(1)
 lo=np.min(pts[:,:2],axis=0);hi=np.max(pts[:,:2],axis=0)
 head=head[np.all((high>=lo)&(low<=hi),axis=1)]
 if not len(head):return None
 low=head[:,:,:2].min(1);high=head[:,:,:2].max(1)
 centers=head[:,:,:2].mean(1);rad=np.linalg.norm(head[:,:,:2]-centers[:,None],axis=2).max(1)
 tree=cKDTree(centers);result=[]
 for p,js in zip(pts,tree.query_ball_point(pts[:,:2],rad.max()+1e-6)):
  if not js:continue
  js=np.asarray(js);js=js[np.all((high[js]>=p[:2]-1e-8)&(low[js]<=p[:2]+1e-8),axis=1)]
  if not len(js):continue
  t=head[js];A=t[:,1]-t[:,0];B=t[:,2]-t[:,0];D=p[:2]-t[:,0,:2]
  den=A[:,0]*B[:,1]-A[:,1]*B[:,0];ok=abs(den)>1e-12;den=np.where(ok,den,1)
  u=(D[:,0]*B[:,1]-D[:,1]*B[:,0])/den;v=(A[:,0]*D[:,1]-A[:,1]*D[:,0])/den
  ok=ok&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)
  if not ok.any():continue
  z=(t[:,0,2]+u*A[:,2]+v*B[:,2])[ok].max();result.append((p[2]-z)*1000)
 if not result:return None
 return {'sampled':len(result),'min_clearance_mm':round(float(min(result)),2),'behind_skin_vertices':int(sum(v<-.5 for v in result))}
for f in sorted((root/'mesh').glob('*.json')):
 if len(sys.argv)>1 and not any(f.name.startswith(q) for q in sys.argv[1:]):continue
 data=json.loads(f.read_text());rows=data['rows'];normal=rows[0]
 for row in rows:
  ax=axis(row,normal);body,bi=transform(row['body'],ax);head=body[bi]
  # head only, in eye coordinate frame: broad range from 130mm below eye to crown
  head=head[np.max(head[:,:,1],axis=1)>-.15]
  # Keep all relevant skin including cheeks, nose, temporal region and ears.
  metrics=[];proc=[]
  for m in row['glasses']:
   p,i=transform(m,ax);tri=p[i];u,v,_=intersections(tri,head)
   zones=partzones(tri.mean(1),ax[2]);reg={}
   for z in ('bridge','front-nonbridge','mid-temple','rear-ear-zone'):
    idx=u[zones[u]==z];reg[z]={'pairs':int(len(idx)),'glass_triangles':int(len(np.unique(idx)))}
   # strict front rim vertices of crossing triangles (no central bridge, no temple)
   chosen=np.unique(i[np.unique(u[zones[u]=='front-nonbridge'])].flatten());pts=p[chosen]
   pts=pts[(np.abs(pts[:,0])>.2*ax[2])&(pts[:,2]>=-.12*ax[2])]
   # merge matching vertices, limit duplicate UV pieces.
   pts=np.unique(np.round(pts,decimals=6),axis=0)
   metrics.append({'mesh':m['name'],'triangles':len(tri),'alphaTest':m['alpha'],'crossing_pairs':int(len(u)),'crossing_glass_triangles':int(len(np.unique(u))),'crossing_skin_triangles':int(len(np.unique(v))),'zones':reg,'front_depth':front_gaps(pts,head,ax[2])})
   if m['name'].startswith('Glasses.'):proc.append((m['name'],p))
  gaps=[]
  for name,p in proc:
   if name!='Glasses.temple':continue
   frames=[q for n,q in proc if n=='Glasses.frame' and np.mean(q[:,0])*np.mean(p[:,0])>0]
   if frames:
    q=np.concatenate(frames);gaps.append(round(float(cKDTree(q).query(p)[0].min()*1000),2))
  result={'fixture':data['info']['fixture'],'file':f.stem,'pose':row['pose'],'valid':row['valid'],'ipd_mm':round(ax[2]*1000,2),'selected':row['selected'],'applied':data['info']['applied'],'metrics':metrics,'procedural_nearest_rim_to_temple_vertex_mm':gaps}
  out.append(result);print(f.stem,row['pose'],[(m['mesh'],m['crossing_pairs'],m['zones']['front-nonbridge']['pairs'],m['zones']['mid-temple']['pairs'],m['front_depth']) for m in metrics],gaps,flush=True)
(root/'accessory-fit-observed.json').write_text(json.dumps({'source':'5dec84ee1b3f5dba47dc90a1bf76ca0ec6e513d2','method':'real source CPU skinning/picking geometry; strict noncoplanar triangle crossing and approximate forward depth, not rendered visual proof; contact-zone labels are conservative anatomical bands, no claim all crossings are bad','rows':out},indent=2))
