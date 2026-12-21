"""Extract directed motorway itineraries and their original OSM polylines."""
import osmium, sys, json, heapq, math
from collections import defaultdict
from pathlib import Path

root=Path('data/world/za')
names={'Heidelberg','Villiers','Warden','Van Reenen','Estcourt','Mooirivier','Howick','Pietermaritzburg'}
towns=[p for p in json.loads((root/'localities.json').read_text())['places'] if p['n'] in names and 28<p['lon']<31 and -30<p['lat']<-26]
local=[]
xy, roads = {}, []
graph = defaultdict(list)
classes = ('motorway','trunk','primary','secondary')
for way in osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('highway')):
    tags=way.tags
    kind=tags.get('highway','')
    street=kind in ('secondary','tertiary','residential','unclassified')
    if (not street and kind.split('_')[0] not in classes) or tags.get('access') in ('private','no') or not way.nodes: continue
    n=way.nodes[0]
    if not n.location.valid() or not (27.9<n.lon<31.2 and -30<n.lat<-26): continue
    if street and any((n.lon-p['lon'])**2+((n.lat-p['lat'])*1.13)**2<.029**2 for p in towns):
        local.append(dict(c=kind,n=tags.get('name',''),p=[(p.lon,p.lat) for p in way.nodes if p.location.valid()]))
    if kind.split('_')[0] not in classes: continue
    if kind.startswith('secondary') and not (n.lat>-26.3 or n.lon>30.88): continue
    ref=tags.get('ref','')
    cost=1 if 'N3' in ref.split(';') else 1.6 if kind.startswith('motorway') else 2.4
    one=tags.get('oneway','yes' if kind=='motorway' or tags.get('junction')=='roundabout' else 'no')
    pts=[(p.ref,p.lon,p.lat) for p in way.nodes if p.location.valid()]
    i=len(roads)
    roads.append((kind,ref or tags.get('name',''),pts,way.id,one))
    for a,x,y in pts: xy[a]=(x,y)
    for (a,x,y),(b,X,Y) in zip(pts,pts[1:]):
        length=math.hypot((x-X)*98000,(y-Y)*111100)
        if one!='-1': graph[a].append((b,length*cost,i))
        if one not in ('yes','1','true'): graph[b].append((a,length*cost,i))
print(len(graph),len(roads))
def nearest(x,y):
    return min(graph,key=lambda a:math.dist(xy[a],(x,y)))
j,d=nearest(28.04972,-26.205),nearest(31.0098,-29.862)
used=set()
def route(start,end):
    dist={start:0}
    prev={}
    queue=[(0,start)]
    while queue:
        cost,a=heapq.heappop(queue)
        if a==end: break
        if cost>dist[a]: continue
        for b,length,i in graph[a]:
            if dist.get(b,math.inf)>cost+length:
                dist[b]=cost+length
                prev[b]=(a,i)
                heapq.heappush(queue,(cost+length,b))
    path=[xy[end]]
    while end!=start:
        end,i=prev[end]
        used.add(i)
        path.append(xy[end])
    print(len(path),path[-1],path[0])
    return path[::-1]
data=dict(source='© OpenStreetMap contributors · ODbL 1.0',durban=route(j,d),johannesburg=route(d,j))
data['roads']=[]
for i,(kind,name,pts,way_id,one) in enumerate(roads):
    if i in used or 'N3' in name.split(';'):
        data['roads'].append(dict(id=way_id,oneway=one,c=kind,n=name,p=[(x,y) for _,x,y in pts]))
data.update(towns=towns,local=local)
print(len(local),'connecting streets')
(root/'n3.json').write_text(json.dumps(data,separators=(',',':')))
