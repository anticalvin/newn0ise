"""Condition metro surface models before the road bake, using a shared grid.
The source includes roofs, bridges and extreme harbour artefacts. Replace local
outliers, then estimate grade across 10 m samples. No tile-local edge padding.
"""
import importlib, sys, json, pathlib, base64
import numpy as np
world=importlib.import_module('import')
root=pathlib.Path('data/world/za')
manifest=json.loads((root/'manifest.json').read_text())
for city in ('johannesburg','durban'):
    r=manifest['regions'][city]
    s,w,n,e=r['bbox']
    dem=world.Dem(12,(s-.02,w-.02,n+.02,e+.02),sys.argv[1],cubic=True)
    keys=[tuple(map(int,k.split('_'))) for k in r['tiles']]
    xs,zs=zip(*keys)
    grid=r['grid']
    x0,z0=min(xs),min(zs)
    x=np.arange(x0*grid,max(xs)*grid+grid+1)*1000/grid
    z=np.arange(z0*grid,max(zs)*grid+grid+1)*1000/grid
    surface=np.empty((len(z),len(x)))
    for i in range(0,len(z),64):
        a,b=np.meshgrid(x,z[i:i+64])
        lat,lon=world.geo.inv_grid(r['e0']+a,r['n0']-b,r['zone'])
        surface[i:i+64]=dem.sample(lat,lon)
    if city=='durban':
        # Bathymetry is generated separately. Avoid ringing at harbour voids.
        surface=np.maximum(-2,surface)
    for _ in range(2):
        a=np.pad(surface,2,mode='edge')
        median=np.median(np.lib.stride_tricks.sliding_window_view(a,(5,5)),axis=(2,3))
        surface=np.clip(surface,median-3,median+3)
    for _ in range(8):
        a=np.pad(surface,1,mode='edge')
        mean=(a[:-2,1:-1]+a[2:,1:-1]+a[1:-1,:-2]+a[1:-1,2:])*.25
        surface=.28*surface+.72*mean
    for tx,tz in keys:
        file=root/city/f't_{tx}_{tz}.json'
        data=json.loads(file.read_text())
        i,j=(tx-x0)*grid,(tz-z0)*grid
        h=surface[j:j+grid+1,i:i+grid+1]
        data['hm']=base64.b64encode(np.round(h*10).astype('<i2').tobytes()).decode()
        file.write_text(json.dumps(data,separators=(',',':')))
    r['terrain']['conditioning']='Estimated terrain from regional DEM median and smoothing passes, tools/world/metro-terrain.py'
(root/'manifest.json').write_text(json.dumps(manifest,indent=1))
