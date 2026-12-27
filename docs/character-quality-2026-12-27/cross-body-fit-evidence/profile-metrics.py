"""Non-rendering measurement of fully clothed current character meshes.
Central garment face clearance and seam excess relative to neighboring panels;
not an anatomy classification and not a pass/fail based on one absolute gap.
"""
import numpy as np, json,base64,sys
from pathlib import Path
base=Path(__file__).parent
def arr(x,typ='<f4',w=3):return np.frombuffer(base64.b64decode(x),dtype=typ).reshape(-1,w)
def rays(v,i,xy):
    # Furthest-forward actual triangle intersection along each xy ray (+z).
    t=v[i]; minx=t[:,:,0].min(1);maxx=t[:,:,0].max(1);miny=t[:,:,1].min(1);maxy=t[:,:,1].max(1)
    out=np.full(len(xy),np.nan)
    for k,(x,y) in enumerate(xy):
        ix=(minx<=x+1e-7)&(maxx>=x-1e-7)&(miny<=y+1e-7)&(maxy>=y-1e-7)
        q=t[ix]
        if not len(q):continue
        a=q[:,0]; b=q[:,1]-a; c=q[:,2]-a
        d=b[:,0]*c[:,1]-b[:,1]*c[:,0]
        good=np.abs(d)>1e-12
        if not good.any():continue
        a=a[good];b=b[good];c=c[good];d=d[good]
        dx=x-a[:,0];dy=y-a[:,1]
        u=(dx*c[:,1]-dy*c[:,0])/d;vv=(b[:,0]*dy-b[:,1]*dx)/d
        m=(u>=-1e-5)&(vv>=-1e-5)&(u+vv<=1+1e-5)
        if m.any():out[k]=(a[:,2]+u*b[:,2]+vv*c[:,2])[m].max()
    return out
def mm(x): return round(1000*float(x),3) if np.isfinite(x) else None
def stat(gap):
    gap=gap[np.isfinite(gap)]
    if not len(gap):return {'n':0}
    return {'n':int(len(gap)),'med_mm':mm(np.median(gap)),'p95_mm':mm(np.percentile(gap,95)),'max_mm':mm(gap.max()),'neg_count':int((gap<-.002).sum())}
def run(path):
    f=json.load(open(path));mes=f['meshes'];p=mes['bottom'];b=mes['body'];t=mes['top']
    # Rest coordinates are exact final garment before skinned pose. Determine profile
    # sampling zone using invariant pelvis bone height from A pose, which shares rest.
    # For every actual pose, use actual pose anchors and posed mesh arrays as a second check.
    hip=(np.array(f['landmarks']['upperleg01.L'])+np.array(f['landmarks']['upperleg01.R']))*.5
    upper=(np.array(f['landmarks']['upperleg02.L'])+np.array(f['landmarks']['upperleg02.R']))*.5
    lumbar=np.array(f['landmarks']['spine05'])
    lo=min(hip[1]-.075,upper[1]+.015);hi=lumbar[1]+.04
    # fixed center +/- 36 mm, outer comparison +/- 70 mm; y follows the actual
    # hip-area anchors and sample count fixed for same stature/pose.
    yy=np.linspace(lo,hi,25)
    xx=np.array([-.07,-.036,-.024,-.012,0,.012,.024,.036,.07])
    xy=np.array([(hip[0]+x,y) for y in yy for x in xx])
    bV=arr(b['p']);gV=arr(p['p']);bi=arr(b['full'],'<u4');gi=arr(p['i'],'<u4');ti=arr(t['i'],'<u4')
    bz=rays(bV,bi,xy).reshape(len(yy),len(xx));gz=rays(gV,gi,xy).reshape(len(yy),len(xx));maskZ=rays(bV,arr(b['i'],'<u4'),xy).reshape(len(yy),len(xx));tz=rays(arr(t['p']),ti,xy).reshape(len(yy),len(xx))
    center=(np.abs(xx)<=.036)
    clear=gz-bz; valid=np.isfinite(gz)&np.isfinite(bz)
    # Ignore rays where a top legitimately covers the bottom surface.
    visible=np.isfinite(gz)&(~np.isfinite(tz)|(gz>=tz-.001))
    actual_body_in_front=np.isfinite(maskZ)&np.isfinite(gz)&(maskZ>gz+.002)&visible
    excess=clear[:,4]-.5*(clear[:,0]+clear[:,-1])
    data={'name':path.stem,'pose':f['pose'],'cut':p['name'],'zone_y':list(map(float,[lo,hi])),
          'center':stat(np.where(visible[:,center],clear[:,center],np.nan)),
          'center_peak_over_side_clearance':stat(np.where(visible[:,4],excess,np.nan)),
          'post_body_hiding_protrusions':int(actual_body_in_front[:,center].sum()),
          'center_samples_with_body':int((valid[:,center]&visible[:,center]).sum())}
    if f['pose']=='A-pose' and f['stages']:
        s=f['stages'];pv=arr(s['pv'],'<u2',1).flatten()
        # Raw and kept refit stages, measured against *same* rest body vertex array.
        bRest=arr(b['rest']);bZ=rays(bRest,bi,xy).reshape(len(yy),len(xx))
        for stage in ('raw','kept','final'):
            gRest=arr(s[stage])[pv] if stage!='final' else arr(p['rest'])
            gZ=rays(gRest,gi,xy).reshape(len(yy),len(xx));cg=gZ-bZ; peak=cg[:,4]-.5*(cg[:,0]+cg[:,-1])
            data[stage+'_center']=stat(cg[:,center]);data[stage+'_peak']=stat(peak)
        d0=arr(s['d0'],'<f4',1).flatten()
        data['fit_reference']=s['ref']
        data['ref_clearance_global_mm']=stat(d0*.1)
    return data
if __name__=='__main__':
    mode=sys.argv[1] if len(sys.argv)>1 else 'before'
    rows=[]
    for p in sorted((base/mode).glob('*.json')):
        try:rows.append(run(p))
        except Exception as e:print('ERROR',p,e);raise
    print(json.dumps(rows,indent=2))
