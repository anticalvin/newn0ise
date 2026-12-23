"""Real high-voltage lines: every mapped power=line of 88 kV or more, with the towers people have mapped along it.

Usage (from the repository root): python3 -B tools/world/power.py south-africa-261121.osm.pbf
Writes data/world/za/power.json: {q, lines: [[kV, [lon0, lat0, dlon, dlat, ...], tower flags]]}, degrees times q, each point relative to the one before.
A flag string holds 1 where the point is a mapped tower and 0 where it is only a bend. "" means no towers are mapped. Source: OpenStreetMap contributors, ODbL 1.0.
"""
import collections, json, pathlib, re, sys
import osmium

Q = 20000   # about 5.5 m
def volts(s):
    v = [int(x) for x in re.findall(r'\d+', s or '')]
    return max(v) // 1000 if v else 0

towers = set(); ways = []; n = collections.Counter()
for o in osmium.FileProcessor(sys.argv[1]).with_filter(osmium.filter.KeyFilter('power')):
    if o.is_node() and o.tags.get('power') in ('tower', 'portal'): towers.add(o.id)
for o in osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.KeyFilter('power')):
    if not o.is_way() or o.tags.get('power') != 'line': continue
    kv = volts(o.tags.get('voltage')); kv = 0 if kv > 800 else kv; n['ways'] += 1
    if kv and kv < 88: n['low voltage'] += 1; continue
    p = [(round(d.location.lon * Q), round(d.location.lat * Q), d.ref in towers) for d in o.nodes if d.location.valid()]
    if len(p) < 2: continue
    if not kv and sum(t for *_, t in p) < 2: n['unknown voltage'] += 1; continue
    ways.append((kv or 88, p))
out = []
for kv, p in ways:
    d = [p[0][0], p[0][1]]
    for a, b in zip(p, p[1:]): d += [b[0] - a[0], b[1] - a[1]]
    f = ''.join('1' if t else '0' for *_, t in p); out.append([kv, d, f if '1' in f else '']); n['points'] += len(p); n['towers'] += f.count('1')
path = pathlib.Path('data/world/za/power.json'); path.write_text(json.dumps({'q': Q, 'source': 'OpenStreetMap contributors, ODbL 1.0', 'lines': out}, separators=(',', ':')))
print(dict(n), 'lines', len(out), 'bytes', path.stat().st_size)
