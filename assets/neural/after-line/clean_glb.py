"""Remove zero-area indexed triangles from exported batches, preserving exact geometry,
normals, dimensions, materials and vertex buffers. No decimation, no UV alteration."""
from pathlib import Path
import struct,json,hashlib
import numpy as np
from validate import glb
ROOT=Path(__file__).resolve().parent
CTYPE={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}
def clean(f):
    b=f.read_bytes();n,t=struct.unpack_from('<II',b,12);g=json.loads(b[20:20+n]);start=20+n
    n,typ=struct.unpack_from('<II',b,start);data=bytearray(b[start+8:start+8+n]);removed=0
    def acc(k):
        a=g['accessors'][k];v=g['bufferViews'][a['bufferView']];cols=1 if a['type']=='SCALAR' else 3
        dt=np.dtype(CTYPE[a['componentType']]);offset=a.get('byteOffset',0)+v.get('byteOffset',0)
        return a,np.ndarray((a['count'],cols),dtype=dt,buffer=data,offset=offset,strides=(v.get('byteStride',cols*dt.itemsize),dt.itemsize))
    for m in g['meshes']:
        for p in m['primitives']:
            if p.get('mode',4)!=4:continue
            a,ind=acc(p['indices']);_,v=acc(p['attributes']['POSITION']);tri=ind.ravel().reshape(-1,3)
            x,y,z=v.astype('float64')[tri].transpose(1,0,2);good=np.linalg.norm(np.cross(y-x,z-x),axis=1)>=1e-12
            if good.all():continue
            new=tri[good].ravel().copy()
            assert len(new)>0,(f,p)
            removed += (len(ind)-len(new))//3;ind[:len(new),0]=new;ind[len(new):,0]=0
            a['count']=len(new)
            if 'min' in a:a['min']=[int(new.min())]
            if 'max' in a:a['max']=[int(new.max())]
    if removed:
        j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4)
        total=12+8+len(j)+8+len(data)
        f.write_bytes(struct.pack('<4sII',b'glTF',2,total)+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(data),0x004e4942)+data)
    count=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'] if p.get('mode',4)==4)
    return removed,f.stat().st_size,count
def run():
    mf=ROOT/'manifest.json';m=json.loads(mf.read_text())
    for a in m['assets']:
        removed,size,count=clean(ROOT/'glb'/f"{a['id']}.glb")
        removed=max(removed,a['triangles']-count);a['triangles']=count;a['bytes']=size
        a['sha256']=hashlib.sha256((ROOT/'glb'/f"{a['id']}.glb").read_bytes()).hexdigest()
        b=glb(ROOT/'glb'/f"{a['id']}.glb")
        a['dimensions_m']=dict(width=round(b['size_xyz'][0],6),depth=round(b['size_xyz'][2],6),height=round(b['size_xyz'][1],6));a['ground_error_m']=round(b['minimum_y'],9)
        a['zero_area_triangles_removed']=a.get('zero_area_triangles_removed',0)+removed
        # grounded semantic placement metadata (art only; no collider included)
        cat=a['category']
        a['collision_hint']={'architecture':'Open contours; use separated pier/rail proxies and preserve traversal apertures.','furniture':'Use simplified base/support collider with explicit seating or display anchors.','transit':'Use separate supports; leave passenger approach open.','market':'Simple bounded base and explicit service anchor.','lighting':'Small static footprint proxy where freestanding.','interface':'Narrow grounded proxy and separate interaction prompt.','signage':'Post or mounting proxy, not full sign bounding box.','system':'Approximate narrow upright proxy with separate system anchor.','nature':'Planter base proxy; no leaf collisions.','sculpture':'Base/low-poly convex proxy.','meditative':'Basin rim/base proxy.','entertainment':'Static cabinet base and authored interaction anchor.'}[cat]
    mf.write_text(json.dumps(m,indent=2))
    print('Removed',sum(a['zero_area_triangles_removed'] for a in m['assets']),'zero-area triangles')
if __name__=='__main__':run()
