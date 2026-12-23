"""The rest of South Africa: every mapped street, farm road, building, dam, vineyard and place of interest, packed into quarter-degree cells.

Usage (from the repository root): python3 -B tools/world/country.py south-africa-261121.osm.pbf [output folder]
Writes data/world/za/country/<row>_<col>.n0c and index.json. Source: OpenStreetMap contributors, ODbL 1.0.

Cell file: gzip of  u32 length | JSON {names, pois, n: [lines, line points, areas, area points, buildings]} | columns. Every column is bytes; v = LEB128 varint, z = zigzag varint delta.
 lines      class, flags, lanes, name v, points v, then x z, y z over all points (each point relative to the one before it)
 areas      kind, points v, then x z, y z
 buildings  x z, y z (relative to the building before), width v, depth v, angle, height, kind      sizes and height in half metres, angle in 256ths of a half turn
 outlines   corners per building (0 = the box is the outline), then east z, north z of every corner in quarter metres from the building's middle, one running delta
Coordinates are fractions of the cell (0..65535, about 0.4 m), x east, y north. projects/templates/open-world/country.js reads this.
"""
import array, collections, gzip, hashlib, json, math, pathlib, struct, sys, time
import numpy as np
import osmium

CELL = 0.25; Q = 65535
CLASSES = ['secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'track', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'motorway', 'trunk', 'primary', 'river', 'rail']
CI = {c: i for i, c in enumerate(CLASSES)}; CI['road'] = CI['unclassified']
AREAS = {'water': 0, 'reservoir': 1, 'wood': 2, 'forest': 2, 'scrub': 3, 'heath': 3, 'park': 4, 'garden': 4, 'golf_course': 4, 'grass': 5, 'meadow': 5, 'grassland': 5, 'village_green': 5, 'recreation_ground': 5, 'pitch': 6, 'farmland': 7, 'vineyard': 8, 'orchard': 9,
         'residential': 10, 'commercial': 11, 'retail': 11, 'industrial': 12, 'beach': 13, 'sand': 13, 'bare_rock': 14, 'scree': 14, 'wetland': 15, 'cemetery': 5}
AREA_KEYS = ('natural', 'landuse', 'leisure')
UNPAVED = {'unpaved', 'gravel', 'dirt', 'ground', 'sand', 'earth', 'compacted', 'fine_gravel', 'mud', 'grass', 'pebblestone', 'rock'}
SKIP_SERVICE = {'driveway', 'parking_aisle', 'drive-through', 'emergency_access'}
KINDS = {'yes': 0, 'house': 1, 'detached': 1, 'residential': 1, 'bungalow': 1, 'semidetached_house': 1, 'terrace': 1, 'farm': 1, 'hut': 2, 'cabin': 2, 'shack': 2, 'static_caravan': 2, 'apartments': 3, 'dormitory': 3,
         'retail': 4, 'commercial': 4, 'supermarket': 4, 'kiosk': 4, 'shop': 4, 'office': 4, 'hotel': 5, 'industrial': 6, 'warehouse': 6, 'silo': 7, 'storage_tank': 7, 'church': 8, 'chapel': 8, 'cathedral': 8, 'mosque': 9, 'temple': 9,
         'school': 10, 'university': 10, 'college': 10, 'hospital': 10, 'public': 10, 'civic': 10, 'government': 10, 'train_station': 10, 'greenhouse': 11, 'shed': 12, 'garage': 12, 'garages': 12, 'carport': 12, 'roof': 12, 'farm_auxiliary': 12, 'barn': 12, 'stable': 12}
POI = {'amenity': {'fuel', 'cafe', 'restaurant', 'fast_food', 'pub', 'bar', 'place_of_worship', 'police', 'hospital', 'clinic', 'pharmacy', 'bank', 'atm', 'post_office', 'library', 'townhall', 'theatre', 'cinema', 'marketplace', 'school', 'community_centre', 'ice_cream', 'taxi', 'bus_station'},
       'tourism': {'attraction', 'museum', 'viewpoint', 'hotel', 'guest_house', 'motel', 'hostel', 'camp_site', 'caravan_site', 'picnic_site', 'information', 'artwork', 'zoo', 'chalet'},
       'historic': None, 'shop': None, 'craft': {'winery', 'brewery'}, 'railway': {'station', 'halt'}, 'aeroway': {'aerodrome'}, 'natural': {'peak', 'waterfall', 'cave_entrance'}, 'waterway': {'waterfall'}, 'leisure': {'nature_reserve', 'stadium'}, 'man_made': {'lighthouse', 'windmill', 'windpump', 'silo', 'water_tower', 'communications_tower', 'mineshaft'}}
root = pathlib.Path('data/world/za'); out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else root / 'country'
manifest = json.loads((root / 'manifest.json').read_text())
BOXES = [r['bbox'] for r in manifest['regions'].values()]


def covered(lat, lon):
    """Inside a detailed city region: its buildings come from the region's own tiles. Its streets and places are kept here too, for the map."""
    return any(s < lat < n and w < lon < e for s, w, n, e in BOXES)


class Cell:
    __slots__ = ('names', 'ni', 'pois', 'roads', 'bl', 'sh', 'areas')

    def __init__(self):
        self.names = ['']; self.ni = {'': 0}; self.pois = []; self.roads = []; self.bl = array.array('H'); self.sh = []; self.areas = []

    def name(self, s):
        i = self.ni.get(s)
        if i is None:
            i = len(self.names)
            if i > 65000: return 0
            self.names.append(s); self.ni[s] = i
        return i


JOINS = set()   # nodes that more than one road uses
cells = collections.defaultdict(Cell)
count = collections.Counter()


def key(lat, lon):
    return (math.floor(lat / CELL), math.floor(lon / CELL))


def quant(k, lat, lon):
    return min(Q, max(0, round((lon / CELL - k[1]) * Q))), min(Q, max(0, round((lat / CELL - k[0]) * Q)))


def simplify(p, tol, hold=()):
    """Douglas-Peucker in metres on (lat, lon) pairs. The points numbered in `hold` always stay: other roads join there."""
    n = len(p)
    if n < 3: return p
    c = 111320 * math.cos(math.radians(p[0][0])); xy = [(b * c, a * 110570) for a, b in p]; keep = bytearray(n); keep[0] = keep[-1] = 1; cuts = [0, *hold, n - 1]; st = [q for q in zip(cuts, cuts[1:]) if q[0] < q[1]]
    for i in hold: keep[i] = 1
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        ax, ay = xy[a]; ex, ey = xy[b][0] - ax, xy[b][1] - ay; L = ex * ex + ey * ey; m = 0; mi = a
        for i in range(a + 1, b):
            x, y = xy[i][0] - ax, xy[i][1] - ay; t = 0 if L == 0 else max(0, min(1, (x * ex + y * ey) / L)); d = (x - ex * t) ** 2 + (y - ey * t) ** 2
            if d > m: m = d; mi = i
        if m > tol * tol: keep[mi] = 1; st.append((a, mi)); st.append((mi, b))
    return [q for q, k in zip(p, keep) if k]


def runs(p):
    """Split a polyline at cell borders: yields (cell key, points), the border point belongs to both sides."""
    cur = [p[0]]
    for (a, b), (c, d) in zip(p, p[1:]):
        cuts = []
        for u, v, axis in ((a, c, 0), (b, d, 1)):
            lo, hi = sorted((u / CELL, v / CELL))
            for g in range(math.floor(lo) + 1, math.floor(hi) + 1):
                if u != v: t = (g * CELL - u) / (v - u); cuts.append(t) if 0 < t < 1 else None
        for t in sorted(cuts):
            q = (a + (c - a) * t, b + (d - b) * t); cur.append(q); yield mid(cur), cur; cur = [q]
        cur.append((c, d))
    yield mid(cur), cur


def mid(p):
    return key((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2) if len(p) > 1 else key(*p[0])


def road(tags, nodes):
    h = tags.get('highway') or ('river' if tags.get('waterway') in ('river', 'canal') else 'rail' if tags.get('railway') == 'rail' and not tags.get('service') else ''); ci = CI.get(h)
    if ci is None or tags.get('area') == 'yes' or (h == 'service' and tags.get('service') in SKIP_SERVICE) or tags.get('access') == 'no' and h == 'service' or (tags.get('tunnel', 'no') != 'no' and h in ('river', 'rail')): return
    good = [n for n in nodes if n.location.valid()]; p = [(n.lat, n.lon) for n in good]
    if len(p) < 2: return
    p = simplify(p, 4 if h in ('track', 'river') else 1.0 if h != 'unclassified' else 1.5, [i for i, n in enumerate(good[1:-1], 1) if n.ref in JOINS] if h not in ('river', 'rail') else ()); s = tags.get('surface', ''); flags = (1 if tags.get('oneway') in ('yes', '1') or h == 'motorway' and tags.get('oneway') != 'no' or tags.get('junction') == 'roundabout' else 0) | (2 if tags.get('bridge', 'no') != 'no' else 0) | (4 if s in UNPAVED or (not s and h == 'track') else 0) | (8 if s and s not in UNPAVED else 0) | (16 if tags.get('tunnel', 'no') != 'no' else 0)
    nm = tags.get('name') or ''; ref = tags.get('ref') or ''; nm = nm + '|' + ref if ref and h not in ('river', 'rail') else nm
    try: lanes = min(12, int(tags.get('lanes', '0')))
    except ValueError: lanes = 0
    for k, r in runs(p):
        if len(r) < 2: continue
        q = [quant(k, *a) for a in r]; q = [a for i, a in enumerate(q) if i == 0 or a != q[i - 1]]
        if len(q) < 2: continue
        c = cells[k]; c.roads.append((ci, flags, lanes, c.name(nm), array.array('H', [v for a in q for v in a]))); count['line'] += 1; count['pt'] += len(q)


def building(tags, nodes):
    p = [(n.lat, n.lon) for n in nodes if n.location.valid()]
    if len(p) < 4: return
    la, lo = p[0]
    if covered(la, lo): return
    c = 111320 * math.cos(math.radians(la)); xy = [((b - lo) * c, (a - la) * 110570) for a, b in p[:-1]]; best = 0; ang = 0
    for (x0, y0), (x1, y1) in zip(xy, xy[1:] + xy[:1]):
        L = (x1 - x0) ** 2 + (y1 - y0) ** 2
        if L > best: best = L; ang = math.atan2(y1 - y0, x1 - x0)
    ca, sa = math.cos(ang), math.sin(ang); us = [x * ca + y * sa for x, y in xy]; vs = [-x * sa + y * ca for x, y in xy]; w, d = max(us) - min(us), max(vs) - min(vs)
    if w * d < 7 or w < 1.8 or d < 1.8: return
    # an L-shaped footprint keeps its true area: the box is shrunk to match
    A = abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(xy, xy[1:] + xy[:1]))) / 2; full = A / (w * d); f = min(1, max(0.55, full)) ** 0.5; mu, mv = (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2; shape = None
    # anything that is not nearly a rectangle keeps its own corners as well
    if full < 0.93 or len(xy) > 5 and full < 0.965:
        ring = [((b - lo) * c, (a - la) * 110570) for a, b in simplify(p, 0.45)[:-1]]; mx, my = mu * ca - mv * sa, mu * sa + mv * ca; q = [(round((x - mx) * 4), round((y - my) * 4)) for x, y in ring]; q = [a for i, a in enumerate(q) if a != q[i - 1]]
        if 3 <= len(q) <= 60 and max(max(abs(a), abs(b)) for a, b in q) < 2000: shape = array.array('h', [v for a in q for v in a]); w /= 1; f = 1
    w *= f; d *= f
    u, v = (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2; lat = la + (u * sa + v * ca) / 110570; lon = lo + (u * ca - v * sa) / c; b = tags.get('building'); kind = KINDS.get(b, 0)
    if kind == 0:
        t = tags.get('amenity') or ''
        kind = 8 if t == 'place_of_worship' and tags.get('religion', 'christian') == 'christian' else 9 if t == 'place_of_worship' else 10 if t in ('school', 'hospital', 'clinic', 'police', 'townhall', 'library') else 4 if tags.get('shop') else 5 if tags.get('tourism') in ('hotel', 'guest_house', 'motel') else 0
    try: h = float(tags.get('height', '').split()[0])
    except Exception:
        try: h = float(tags.get('building:levels', '')) * 3.1 + 0.6
        except Exception: h = 0
    k = key(lat, lon); x, y = quant(k, lat, lon)
    cells[k].bl.extend((x, y, min(65000, max(1, round(w * 2))), min(65000, max(1, round(d * 2))), round((ang % math.pi) / math.pi * 256) % 256, min(255, max(0, round(h * 2))), kind)); cells[k].sh.append(shape); count['building'] += 1; count['outline'] += shape is not None


def poi(tags, lat, lon):
    for g, allow in POI.items():
        v = tags.get(g)
        if not v or (allow is not None and v not in allow) or v in ('no', 'vacant', 'yes') and g != 'historic': continue
        name = tags.get('name', '')
        if not name and not (g == 'amenity' and v in ('fuel', 'place_of_worship', 'police')) and g != 'man_made': continue
        k = key(lat, lon); x, y = quant(k, lat, lon); extra = tags.get('brand') or tags.get('ele') or tags.get('religion') or ''
        cells[k].pois.append([g + ':' + v, name, x, y] + ([extra] if extra else [])); count['poi'] += 1
        return


def area(tags, rings):
    kind = next((AREAS[tags.get(g)] for g in AREA_KEYS if tags.get(g) in AREAS), None)
    if kind is None: return
    if kind == 0 and tags.get('water') in ('reservoir', 'basin'): kind = 1
    for p in rings:
        if len(p) < 4: continue
        p = simplify(p[:-1], 4 if kind in (0, 1, 6) else 9)
        if len(p) < 3: continue
        c = 111320 * math.cos(math.radians(p[0][0])); A = abs(sum(b0 * a1 - b1 * a0 for (a0, b0), (a1, b1) in zip(p, p[1:] + p[:1]))) / 2 * c * 110570
        if A < (900 if kind < 2 or kind == 6 else 4000): continue
        # clip to every cell it touches (Sutherland-Hodgman)
        r0, r1 = math.floor(min(a for a, _ in p) / CELL), math.floor(max(a for a, _ in p) / CELL); c0, c1 = math.floor(min(b for _, b in p) / CELL), math.floor(max(b for _, b in p) / CELL)
        for r in range(r0, r1 + 1):
            for cc in range(c0, c1 + 1):
                q = p
                for axis, lim, sign in ((0, r * CELL, 1), (0, (r + 1) * CELL, -1), (1, cc * CELL, 1), (1, (cc + 1) * CELL, -1)):
                    o = []
                    for i in range(len(q)):
                        a, b = q[i - 1], q[i]; ia, ib = (a[axis] - lim) * sign >= 0, (b[axis] - lim) * sign >= 0
                        if ia != ib: t = (lim - a[axis]) / (b[axis] - a[axis]); o.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
                        if ib: o.append(b)
                    q = o
                    if len(q) < 3: break
                if len(q) < 3 or len(q) > 65000: continue
                cells[(r, cc)].areas.append((kind, array.array('H', [v for a in q for v in quant((r, cc), *a)]))); count['area'] += 1


def varint(a):
    """LEB128 for a non-negative integer array, vectorised."""
    a = np.asarray(a, np.uint32); n = 1 + (a > 127).astype(int) + (a > 16383) + (a > 2097151); at = np.concatenate(([0], np.cumsum(n))); out = np.zeros(at[-1], np.uint8)
    for k in range(4):
        m = n > k; out[at[:-1][m] + k] = ((a[m] >> (7 * k)) & 127) | np.where(n[m] > k + 1, 128, 0)
    return out.tobytes()


def zigzag(a):
    d = np.diff(np.asarray(a, np.int64), prepend=0); return varint(np.where(d < 0, -2 * d - 1, 2 * d))


def order(x, y):
    """Sort key: neighbouring things next to each other (a 32 x 32 boustrophedon, then along it)."""
    x, y = np.asarray(x, np.int64), np.asarray(y, np.int64); r = y >> 9; return np.lexsort((np.where(r % 2, -x, x), r))


def encode(c):
    u8 = lambda l: np.asarray(l, np.uint8).tobytes(); o = []; np_ = 0; ap = 0
    if c.roads:
        i = order([r[4][0] for r in c.roads], [r[4][1] for r in c.roads]); R = [c.roads[k] for k in i]; P = np.concatenate([np.frombuffer(r[4], np.uint16) for r in R]); np_ = len(P) // 2
        o += [u8([r[0] for r in R]), u8([r[1] for r in R]), u8([r[2] for r in R]), varint([r[3] for r in R]), varint([len(r[4]) // 2 for r in R]), zigzag(P[0::2]), zigzag(P[1::2])]
    if c.areas:
        P = np.concatenate([np.frombuffer(a[1], np.uint16) for a in c.areas]); ap = len(P) // 2; o += [u8([a[0] for a in c.areas]), varint([len(a[1]) // 2 for a in c.areas]), zigzag(P[0::2]), zigzag(P[1::2])]
    B = np.frombuffer(c.bl, np.uint16).reshape(-1, 7)
    sp = 0
    if len(B):
        i = order(B[:, 0], B[:, 1]); B = B[i]; sh = [c.sh[k] for k in i]; some = [s for s in sh if s is not None]; P = np.concatenate([np.frombuffer(s, np.int16) for s in some]) if some else np.zeros(0, np.int16); sp = len(P) // 2
        o += [zigzag(B[:, 0]), zigzag(B[:, 1]), varint(B[:, 2]), varint(B[:, 3]), u8(B[:, 4]), u8(B[:, 5]), u8(B[:, 6]), u8([0 if s is None else len(s) // 2 for s in sh]), zigzag(P[0::2]), zigzag(P[1::2])]
    j = json.dumps({'names': c.names, 'pois': c.pois, 'n': [len(c.roads), np_, len(c.areas), ap, len(B), sp]}, ensure_ascii=False, separators=(',', ':')).encode()
    return struct.pack('<I', len(j)) + j + b''.join(o)


def write():
    out.mkdir(parents=True, exist_ok=True)
    for f in out.glob('*.n0c'): f.unlink()
    index = {}; total = 0
    for k, c in sorted(cells.items()):
        if not (c.roads or len(c.bl) or c.pois or c.areas): continue
        z = gzip.compress(encode(c), 9, mtime=0); name = f'{k[0]}_{k[1]}'; (out / (name + '.n0c')).write_bytes(z); index[name] = [len(z), len(c.roads), len(c.bl) // 7, len(c.pois)]; total += len(z)
    pbf = pathlib.Path(sys.argv[1]); h = hashlib.sha256()
    with pbf.open('rb') as f:
        while b := f.read(1 << 20): h.update(b)
    (out / 'index.json').write_text(json.dumps({'format': 'n0ise.world.country', 'version': 4, 'cell': CELL, 'classes': CLASSES, 'source': {'file': pbf.name, 'sha256': h.hexdigest(), 'license': '© OpenStreetMap contributors · ODbL 1.0'}, 'totals': dict(count), 'cells': index}, separators=(',', ':')))
    print(len(index), 'cells', round(total / 1e6, 1), 'MB', dict(count), flush=True)


def main():
    t0 = time.time(); O = osmium; F = O.filter
    refs = array.array('q')
    for w in O.FileProcessor(sys.argv[1], O.osm.WAY).with_filter(F.KeyFilter('highway')):
        if w.tags.get('highway') in CI: refs.extend(n.ref for n in w.nodes)
    a = np.sort(np.frombuffer(refs, np.int64)); JOINS.update(np.unique(a[1:][a[1:] == a[:-1]]).tolist()); print('junctions', len(JOINS), round(time.time() - t0), 's', flush=True); del a, refs
    fp = O.FileProcessor(sys.argv[1]).with_locations().with_filter(F.KeyFilter('highway', 'building', *POI.keys()))
    n = 0
    for o in fp:
        n += 1
        if n % 2000000 == 0: print(n, round(time.time() - t0), 's', dict(count), flush=True)
        t = o.tags
        if o.is_node(): poi(t, o.lat, o.lon)
        elif o.is_way():
            if 'highway' in t or t.get('waterway') in ('river', 'canal') or t.get('railway') == 'rail': road(t, o.nodes)
            else:
                if 'building' in t: building(t, o.nodes)
                a = o.nodes[0] if len(o.nodes) else None
                if a is not None and a.location.valid(): poi(t, a.lat, a.lon)
    print('ways done', round(time.time() - t0), 's', dict(count), flush=True)
    fl = F.TagFilter(*[(g, v) for g in AREA_KEYS for v in AREAS])
    for o in O.FileProcessor(sys.argv[1]).with_areas(fl).with_filter(fl):
        if o.is_area(): area(o.tags, [[(n.lat, n.lon) for n in r] for r in o.outer_rings()])
    print('areas done', round(time.time() - t0), 's', flush=True); write(); print(round(time.time() - t0), 's')


if __name__ == '__main__': main()
