"""Restore ways beyond the import bbox in partially filled edge tiles before baking."""
import importlib, json, pathlib
world=importlib.import_module('import')
root=pathlib.Path('data/world/za')
manifest=json.loads((root/'manifest.json').read_text())
roads=json.loads((root/'n3.json').read_text())['roads']
for key in ['johannesburg','durban']:
    r=manifest['regions'][key]
    tiles={tuple(map(int,k.split('_'))):v for k,v in r['tiles'].items()}
    for road in roads:
        if not any(r['bbox'][0]-.05<lat<r['bbox'][2]+.05 for lon,lat in road['p']):continue
        pts=[]
        for lon,lat in road['p']:
            x,y=world.geo.fwd(lat,lon,r['zone'])
            pts.append((x-r['e0'],r['n0']-y))
        for tile,runs in world.split_polyline(pts,1000,tiles).items():
            tx,tz=tile
            if all(q in tiles for q in [(tx-1,tz),(tx+1,tz),(tx,tz-1),(tx,tz+1)]):continue
            entry=tiles[tile]
            path=root/entry['file']
            data=json.loads(path.read_text())
            if any(a['id']==road['id'] for a in data['roads']):continue
            for run in runs:
                coords=[v for x,z in run for v in (world.dm(x-tx*1000),world.dm(z-tz*1000))]
                data['roads'].append(dict(id=road['id'],p=coords,c=road['c'],oneway=road['oneway'],ref=road['n']))
                entry['roads']+=1
                r['counts']['roads']+=1
            path.write_text(json.dumps(data,separators=(',',':')))
            entry.update(bytes=path.stat().st_size,sha256=world.sha(path))
            print(key,tile,road['id'])
(root/'manifest.json').write_text(json.dumps(manifest,indent=1))
