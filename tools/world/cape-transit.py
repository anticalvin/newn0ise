"""Extract public transport geometry in the Cape Town game frame."""
import sys, json, osmium, geo
from pathlib import Path
root=Path('data/world/za')
def local(x,y):
    e,n=geo.fwd(y,x,34)
    return [round(e-263000,1),round(6248000-n,1)]
items=[]
for o in osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.KeyFilter('railway','aeroway','man_made','public_transport','name','waterway')):
    if o.is_relation(): continue
    p=o if o.is_node() else o.nodes[0] if o.nodes else None
    if not p or not p.location.valid() or not (18.32<p.lon<18.65 and -34.06<p.lat<-33.74): continue
    t=o.tags
    kind=t.get('aeroway') or t.get('railway') or t.get('man_made') or t.get('public_transport') or t.get('waterway')
    name=t.get('name','')
    if not (kind in ('runway','taxiway','terminal','station','platform','rail','apron','aerodrome','pier','crane','dock','quay','helipad') or name in ('Woodstock','Cape Town','Bloubergstrand','Blouberg Beach','Dolphin Beach','Cape Town International Airport','Big Bay','Port of Cape Town','Cape Town Station')): continue
    pts=[local(p.lon,p.lat)] if o.is_node() else [local(n.lon,n.lat) for n in o.nodes if n.location.valid()]
    if not pts:continue
    items.append(dict(id=o.id,k=kind,n=name,p=pts))
Path(sys.argv[2]).write_text(json.dumps(items,separators=(',',':')))
