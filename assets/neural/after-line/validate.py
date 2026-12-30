"""Dependency-free GLB structural + transformed-bound validation, with NumPy."""
from pathlib import Path
import struct,json,math,hashlib
import numpy as np
ROOT=Path(__file__).resolve().parent
TYPE={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
COMP={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
def glb(file):
    b=file.read_bytes();magic,ver,size=struct.unpack_from('<4sII',b)
    assert magic==b'glTF' and ver==2 and size==len(b), (file,'header')
    n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
    g=json.loads(b[20:20+n]);d=20+n
    n,t=struct.unpack_from('<II',b,d);assert t==0x004e4942
    data=b[d+8:d+8+n]
    assert all('uri' not in x for x in g.get('buffers',[])) and not g.get('images')
    def accessor(k):
        a=g['accessors'][k];v=g['bufferViews'][a['bufferView']];c=TYPE[a['type']];dt=np.dtype(COMP[a['componentType']]);offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',c*dt.itemsize)
        assert offset+(a['count']-1)*stride+c*dt.itemsize<=len(data)
        return np.ndarray(shape=(a['count'],c),dtype=dt,buffer=data,offset=offset,strides=(stride,dt.itemsize))
    def matrix(node):
        if 'matrix' in node:return np.array(node['matrix']).reshape(4,4).T
        x,y,z,w=node.get('rotation',(0,0,0,1));r=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])
        m=np.eye(4);m[:3,:3]=r@np.diag(node.get('scale',[1,1,1]));m[:3,3]=node.get('translation',[0,0,0]);return m
    lo=np.array([math.inf]*3);hi=-lo.copy();tris=0;verts=0;degenerate=0;draws=0
    def walk(i,parent):
        nonlocal lo,hi,tris,verts,degenerate,draws
        node=g['nodes'][i];m=parent@matrix(node)
        if 'mesh' in node:
            for p in g['meshes'][node['mesh']]['primitives']:
                assert p.get('mode',4)==4 and 'NORMAL' in p['attributes']
                pos=accessor(p['attributes']['POSITION']);normal=accessor(p['attributes']['NORMAL']);idx=accessor(p['indices']).ravel()
                assert np.isfinite(pos).all() and np.isfinite(normal).all() and idx.max()<len(pos) and len(idx)%3==0,(file,'invalid accessor')
                assert np.min(np.linalg.norm(normal,axis=1))>.1,(file,'invalid normal')
                q=pos.astype(float)@m[:3,:3].T+m[:3,3]
                lo=np.minimum(lo,q.min(0));hi=np.maximum(hi,q.max(0));tris+=len(idx)//3;verts+=len(q);draws+=1
                a,b,c=q[idx.reshape(-1,3)].transpose(1,0,2)
                degenerate+=int((np.linalg.norm(np.cross(b-a,c-a),axis=1)<1e-12).sum())
        for child in node.get('children',[]):walk(child,m)
    for root in g['scenes'][g.get('scene',0)]['nodes']:walk(root,np.eye(4))
    return dict(triangles=tris,vertices=verts,draw_batches=draws,materials=len(g['materials']),bytes=size,minimum_y=float(lo[1]),bounds_min=lo.tolist(),bounds_max=hi.tolist(),size_xyz=(hi-lo).tolist(),degenerate_triangles=degenerate,all_indices_valid=True,finite_positions_normals=True)
def run():
    manifest=json.loads((ROOT/'manifest.json').read_text())
    results=[]
    for a in manifest['assets']:
        f=ROOT/'glb'/f"{a['id']}.glb";r=glb(f);m=a['dimensions_m']
        assert abs(r['minimum_y'])<2e-4,(f,'ground',r['minimum_y'])
        assert np.allclose(r['size_xyz'],[m['width'],m['height'],m['depth']],atol=4e-4),(f,r['size_xyz'],m)
        assert abs(r['bounds_min'][0]+r['bounds_max'][0])<3e-4 and abs(r['bounds_min'][2]+r['bounds_max'][2])<3e-4,(f,'pivot')
        assert hashlib.sha256(f.read_bytes()).hexdigest()==a['sha256'],(f,'hash')
        assert r['degenerate_triangles']==0,(f,'degenerate triangles')
        assert r['triangles']==a['triangles'] and r['materials']==a['materials'] and r['bytes']==a['bytes'],(f,'manifest')
        results.append({'id':a['id'],'sha256':a['sha256'],**r})
    summary={'asset_count':len(results),'total_bytes':sum(x['bytes'] for x in results),'total_triangles':sum(x['triangles'] for x in results),'max_triangles':max(x['triangles'] for x in results),'max_draw_batches':max(x['draw_batches'] for x in results),'max_absolute_ground_error_m':max(abs(x['minimum_y']) for x in results),'total_degenerate_triangles':sum(x['degenerate_triangles'] for x in results),'all_assets_passed':True,'assets':results}
    (ROOT/'validation.json').write_text(json.dumps(summary,indent=2))
    print(json.dumps({k:v for k,v in summary.items() if k!='assets'},indent=2))

if __name__=='__main__':run()
