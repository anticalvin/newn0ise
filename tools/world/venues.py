"""Places with something to do: runways, aprons, marinas, piers, slipways, race and dirt tracks, skateparks, courts and gyms.

Usage (from the repository root): python3 -B tools/world/venues.py south-africa-261121.osm.pbf
Writes data/world/za/venues/*.json. Source: OpenStreetMap contributors, ODbL 1.0. projects/templates/open-world/venues.js reads it.
Each record: k kind, n name, a [lat, lon] centre, and p, the outline or centreline as [lat, lon, ...] when its shape matters.
"""

import json, math, pathlib, re, sys, collections
import osmium

SHAPED = {'runway', 'taxiway', 'apron', 'terminal', 'pier', 'pontoon', 'breakwater', 'track', 'marina'}
SPORT = {'motocross': 'track', 'motor': 'track', 'karting': 'track', 'speedway': 'track', 'bmx': 'bmx', 'skateboard': 'skate', 'skateboarding': 'skate', 'basketball': 'basketball', 'soccer': 'soccer', 'golf': 'golf', 'surfing': 'surf', 'boxing': 'gym', 'martial_arts': 'gym', 'fitness': 'gym'}


def kind(t):
    g = t.get
    a = g('aeroway')
    if a in ('runway', 'taxiway', 'apron', 'terminal', 'hangar', 'helipad', 'aerodrome', 'windsock'): return a
    l, m, s = g('leisure'), g('man_made'), (g('sport') or '').split(';')[0]
    if l in ('marina', 'slipway'): return l
    if m in ('pier', 'breakwater'): return 'pontoon' if m == 'pier' and g('floating') == 'yes' else m
    if g('harbour') == 'yes' or g('landuse') == 'harbour' or g('seamark:type') == 'harbour': return 'harbour'
    if g('amenity') in ('ferry_terminal', 'boat_rental'): return g('amenity')
    if g('highway') == 'raceway': return 'track'
    if s in SPORT and l in ('track', 'pitch', 'sports_centre', 'stadium', None):
        k = SPORT[s]
        if k == 'soccer' and l != 'pitch' or k == 'golf': return None
        return k
    if l in ('fitness_centre', 'fitness_station', 'stadium'): return {'fitness_centre': 'gym', 'fitness_station': 'gym'}.get(l, l)
    return None


out, count = [], collections.Counter()


def add(t, k, pts):
    if not pts: return
    lat = sum(p[0] for p in pts) / len(pts); lon = sum(p[1] for p in pts) / len(pts)
    r = {'k': k, 'a': [round(lat, 6), round(lon, 6)]}
    if t.get('name'): r['n'] = t['name']
    for key in ('iata', 'icao', 'ref', 'surface', 'sport', 'lit'):
        if t.get(key): r[key] = t[key][:24]
    w = re.match(r'[\d.]+', t.get('width', ''))
    if w: r['w'] = float(w[0])
    if k in SHAPED and len(pts) > 1: r['p'] = [round(v, 6) for p in pts for v in p]
    if t.get('highway') == 'raceway': r['race'] = 1
    out.append(r); count[k] += 1


coast = []
REGION = {'capetown': (-34.075, 18.318, -33.737, 18.595), 'durban': (-29.96, 30.87, -29.72, 31.12)}   # harbours.mjs cuts these basins
KEYS = ('natural', 'aeroway', 'leisure', 'man_made', 'harbour', 'landuse', 'seamark:type', 'amenity', 'highway', 'sport')
fp = osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.KeyFilter(*KEYS))
for o in fp:
    if o.is_node():
        t = {x.k: x.v for x in o.tags}; k = kind(t)
        if k: add(t, k, [(o.location.lat, o.location.lon)])
    elif o.is_way() and o.tags.get('natural') == 'coastline':
        pts = [(n.location.lat, n.location.lon) for n in o.nodes if n.location.valid()]
        coast.append(pts)
    elif o.is_way():
        if 'highway' in o.tags and o.tags['highway'] != 'raceway' and 'aeroway' not in o.tags: continue
        t = {x.k: x.v for x in o.tags}; k = kind(t)
        if k: add(t, k, [(n.location.lat, n.location.lon) for n in o.nodes if n.location.valid()])

# ---- what the game uses: one small file per degree square, plus an index of named places for the map ----
USED = {'runway', 'taxiway', 'apron', 'aerodrome', 'helipad', 'windsock', 'marina', 'harbour', 'slipway', 'ferry_terminal', 'boat_rental', 'pier', 'pontoon', 'track', 'bmx'}
MOTOR = re.compile('moto|bmx|kart|4x4')
def used(r): return r['k'] in USED and (r['k'] != 'track' or r.get('race') or MOTOR.search(r.get('sport', ''))) and 'rc_car' not in r.get('sport', '')
def chain(ways):   # a circuit is drawn as many short ways; join the ones that share an end until nothing more fits
    ways = [w for w in ways]
    done = False
    while not done:
        done = True; ends = collections.defaultdict(list)
        for i, w in enumerate(ways):
            if w['p'][:2] != w['p'][-2:]: ends[tuple(w['p'][:2])].append(i); ends[tuple(w['p'][-2:])].append(i)
        for k, l in ends.items():
            if len(l) != 2 or l[0] == l[1]: continue   # a loop, or a junction of three
            a, b = ways[l[0]], ways[l[1]]; pa, pb = a['p'], b['p']; flip = lambda p: [v for i in range(len(p) - 2, -1, -2) for v in p[i:i + 2]]
            if tuple(pa[:2]) == k: pa = flip(pa)
            if tuple(pb[-2:]) == k: pb = flip(pb)
            j = {**b, **a, 'p': pa + pb[2:]}; ways = [w for i, w in enumerate(ways) if i not in l] + [j]; done = False; break
    return ways
use = [r for r in out if used(r)]
tr = [r for r in use if r['k'] == 'track' and len(r.get('p', [])) > 3]
use = [r for r in use if r not in tr]
near = collections.defaultdict(list)
for r in tr: near[(round(r['a'][0], 1), round(r['a'][1], 1))].append(r)
for l in near.values(): use += chain(l)
# a quay wall wherever the coastline runs past jetties and moorings
moor = collections.defaultdict(list)
for r in use:
    if r['k'] in ('pier', 'pontoon', 'marina', 'ferry_terminal', 'harbour'):
        for q in [r['a']] + [r['p'][i:i + 2] for i in range(0, len(r.get('p', [])), 2)]: moor[(round(q[0], 3), round(q[1], 3))].append(q)
def busy(a): return any(math.hypot((a[0] - q[0]) * 111e3, (a[1] - q[1]) * 92e3) < 75 for i in (-1, 0, 1) for j in (-1, 0, 1) for q in moor.get((round(round(a[0], 3) + i * .001, 3), round(round(a[1], 3) + j * .001, 3)), []))
for pts in coast:
    run = []
    for q in pts + [None]:
        if q and busy(q): run.append(q); continue
        if len(run) > 2: use.append({'k': 'quay', 'a': [round(sum(p[0] for p in run) / len(run), 6), round(sum(p[1] for p in run) / len(run), 6)], 'p': [round(v, 6) for p in run for v in p]})
        run = []
pathlib.Path('data/world/za/coast.json').write_text(json.dumps({k: [[round(v, 6) for p in pts for v in p] for pts in coast if any(b[0] - .02 < p[0] < b[2] + .02 and b[1] - .02 < p[1] < b[3] + .02 for p in pts)] for k, b in REGION.items()}, separators=(',', ':')))
cells = collections.defaultdict(list); index = []
for r in sorted(use, key=lambda r: (r['k'], r['a'])):
    cells[f"{math.floor(r['a'][0])}_{math.floor(r['a'][1])}"].append(r)
    kind = {'aerodrome': 'air', 'marina': 'boat', 'harbour': 'boat', 'boat_rental': 'boat', 'ferry_terminal': 'boat', 'track': 'track', 'bmx': 'track'}.get(r['k'])
    if kind and r.get('n') and not any(q['n'] == r['n'] and abs(q['lat'] - r['a'][0]) < .05 for q in index): index.append({'n': r['n'], 't': kind, 'lat': r['a'][0], 'lon': r['a'][1], **({'iata': r['iata']} if r.get('iata') else {})})
d = pathlib.Path('data/world/za/venues'); d.mkdir(exist_ok=True)
for f in d.glob('*.json'): f.unlink()
for k, l in cells.items(): (d / f'{k}.json').write_text(json.dumps(l, separators=(',', ':'), ensure_ascii=False))
(d / 'index.json').write_text(json.dumps({'format': 'n0ise.world.venues', 'version': 1, 'source': 'OpenStreetMap contributors, ODbL 1.0', 'cells': sorted(cells), 'places': index}, separators=(',', ':'), ensure_ascii=False))
print(dict(count)); print('kept', len(use), 'in', len(cells), 'files,', len(index), 'named places')
