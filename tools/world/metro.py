"""Add the two metro packs to an existing national install. See docs/WORLD.md."""
import importlib, os, sys, json, pathlib, concurrent.futures
world=importlib.import_module('import')
regions={k:world.REGIONS[k] for k in ['johannesburg','durban']}
root=pathlib.Path('data/world/za')
cache=pathlib.Path(sys.argv[2])
cache.mkdir(parents=True,exist_ok=True)
def prefetch(r):
    s,w,n,e=r['bbox']
    world.Dem(r['dem_zoom'],(s-.02,w-.02,n+.02,e+.02),cache,cubic=True)
if sys.argv[1]=='--terrain':
    with concurrent.futures.ThreadPoolExecutor(2) as ex:
        list(ex.map(prefetch,regions.values()))
    sys.exit()
pbf=sys.argv[1]
h=world.Pass(regions)
osm=world.osmium
for o in osm.FileProcessor(pbf).with_locations().with_filter(osm.filter.EmptyTagFilter()):
    if o.is_node(): h.node(o)
    elif o.is_way() and o.nodes:
        # Avoid unpacking millions of unrelated building polygons into Python.
        loc=o.nodes[0].location
        if loc.valid() and any(s-.06<loc.lat<n+.06 and w-.06<loc.lon<e+.06 for s,w,n,e in [r['bbox'] for r in regions.values()]):
            h.way(o)
print({k:{q:len(v) for q,v in d.items()} for k,d in h.data.items()},flush=True)
manifest=root/'manifest.json'
m=json.loads(manifest.read_text())
source={'file':pathlib.Path(pbf).name,'sha256':world.sha(pbf),'license':'© OpenStreetMap contributors · ODbL 1.0'}
for key,r in regions.items():
    pack=world.build_region(key,r,h.data[key],root,cache)
    pack['source']=source
    m['regions'][key]=pack
places=sorted((p for p in h.places if p['n']),key=lambda p:-p['pop'])
(root/'localities.json').write_text(json.dumps(dict(source=source,places=places),separators=(',',':')))
manifest.write_text(json.dumps(m,indent=1))
print(len(places),'localities')
