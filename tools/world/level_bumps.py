"""Takes rooftops, cranes, ships and stray survey points out of the ground. python3 tools/world/level_bumps.py [--check]

The survey (AWS Terrain Tiles) saw whatever stood on the land: an 82 m slab on Durban's harbour interchange, 25 m rims of cranes and ships round both harbours, the roofs of central Johannesburg between its streets,
and needles on the coast (2073 m in the dunes near Alexandria, 1139 m on the beach near Plettenberg Bay). In the detailed cities a bump goes when it is narrower than WIDE, stands more than TALL above the
ground round it, was in the survey itself (so a road's own embankment stays), and the ground round it is low and even (so ridges, koppies and cliffs stay). In the country only lone points far off everything beside
them go. Holes are closed with the smoothest surface through their rim. Run after despike.py; then airfields.mjs and lakes.mjs. Safe to run again. --check only reports.
"""
import base64, concurrent.futures, hashlib, json, pathlib, sys
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from despike import ROOT, grow, load, write

TALL, WIDE, EVEN = 6.0, 7, 24.0        # metres; grid cells either side (about 73 m); metres of relief within 250 m
NATIONAL = [(-33.7625, 26.2875 + .0125 * i) for i in range(11)] + [(-32.3625, 28.7625), (-27.3, 32.7625), (-27.3125, 32.7625), (-30.2875, 30.7625), (-30.275, 30.7625), (-25.7, 32.7625)]

# boxes in region metres that were looked at one by one and hold nothing tall that is real: the beach road at Bloubergstrand, a crater near Strandfontein, a spire off Kommetjie; the harbour interchange; the towers of the centre
SEEN = {'capetown': [(2700, -7950, 2990, -7450), (7520, 18500, 7760, 18760), (-9320, 15000, -9080, 15220)], 'durban': [(1080, 1480, 1700, 1980)], 'johannesburg': [(0, -1000, 2000, 60), (-2000, -2420, -1820, -2120)]}


def slide(a, k, f):
    """running minimum or maximum over 2k+1 cells each way, by doubling the window"""
    for ax in (0, 1):
        a = np.moveaxis(np.pad(a, [(k, k) if i == ax else (0, 0) for i in (0, 1)], mode='edge'), ax, 0); w, W = 1, 2 * k + 1
        while w < W: s = min(w, W - w); a = f(a[:-s], a[s:]); w += s
        a = np.moveaxis(a, 0, ax)
    return a


def close(h, m):
    """the smoothest surface through the rim, each hole in its own small window"""
    out = h.copy(); left = m.copy(); ys, xs = np.nonzero(m)
    for y, x in zip(ys, xs):
        if not left[y, x]: continue
        st, lo, hi = [(y, x)], [y, x], [y, x]; left[y, x] = False; cells = []
        while st:
            a, b = st.pop(); cells.append((a, b)); lo = [min(lo[0], a), min(lo[1], b)]; hi = [max(hi[0], a), max(hi[1], b)]
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    c, d = a + i, b + j
                    if 0 <= c < h.shape[0] and 0 <= d < h.shape[1] and left[c, d]: left[c, d] = False; st.append((c, d))
        s = (slice(max(0, lo[0] - 2), hi[0] + 3), slice(max(0, lo[1] - 2), hi[1] + 3)); v = out[s].copy(); M = np.zeros(v.shape, bool); c = np.array(cells); M[c[:, 0] - s[0].start, c[:, 1] - s[1].start] = True
        r = grow(M) & ~M; v[M] = np.median(v[r]) if r.any() else v[M]
        for _ in range(1500):
            p = np.pad(v, 1, mode='edge'); w = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4; e = np.abs(w - v)[M].max(); v[M] = w[M]
            if e < 5e-3: break
        out[s][M] = v[M]
    return out


def bumps(raw, now, seen):
    """seen: where SEEN allows the strong pass"""
    raw, now = raw.astype(np.float32), now.astype(np.float32); out = np.zeros(raw.shape, bool); lone = lambda h, w: h - slide(slide(h, w, np.minimum), w, np.maximum)
    a, b = lone(raw, WIDE), lone(now, WIDE); base = now - b; even = slide(base, 24, np.maximum) - slide(base, 24, np.minimum) < EVEN
    out = grow((b > TALL) & (a > TALL * .8) & even, 6) & (b > 2.2) & (a > 1.5) & even
    if seen.any():
        for s in (1, -1): b = lone(now * s, WIDE + 5); out |= grow((b > 8) & seen, 6) & (b > 2) & seen
    return out


def city(man, reg, check):
    R = man['regions'][reg]; T = {}
    for key, e in R['tiles'].items(): T[tuple(map(int, key.split('_')))] = (e, json.loads((ROOT / e['file']).read_text()))
    G = next(iter(T.values()))[1]['grid']; ax, az = min(t[0] for t in T), min(t[1] for t in T); shape = ((max(t[1] for t in T) - az + 1) * G + 1, (max(t[0] for t in T) - ax + 1) * G + 1)
    at = lambda t: (slice((t[1] - az) * G, (t[1] - az) * G + G + 1), slice((t[0] - ax) * G, (t[0] - ax) * G + G + 1))
    arr = lambda t, k: np.frombuffer(base64.b64decode(t[k]), '<i2').astype(float).reshape(G + 1, G + 1) if t.get(k) else np.zeros((G + 1, G + 1))
    raw, now, known = np.zeros(shape), np.zeros(shape), np.zeros(shape, bool); steps = 0; mine = {}
    for k, (e, t) in T.items():
        h = arr(t, 'hm') / 10; mine[k] = h + arr(t, 'hc') / 100; s = at(k); had = known[s]; off = had & (np.abs(now[s] - mine[k]) > .3); steps += int(off.sum())
        # where two squares disagree about their shared edge, the one whose edge was shaped by a road or a lake is right
        take = ~had | off & (np.abs(mine[k] - h) > np.abs(now[s] - raw[s])); raw[s] = np.where(had, raw[s], h); now[s] = np.where(take, mine[k], now[s]); known[s] = True
    seen = np.zeros(shape, bool)
    for x0, z0, x1, z1 in SEEN[reg]: q = 1000 / G; seen[int((z0 - az * 1000) / q):int((z1 - az * 1000) / q), int((x0 - ax * 1000) / q):int((x1 - ax * 1000) / q)] = True
    m = bumps(raw, now, seen) & known; v = close(now, m); print(reg, int(m.sum()), 'points of bumps up to', round(float((now - v).max()), 1), 'm;', steps, 'edge points that disagreed')
    if check: return int((now - v).max() > 8) + int(steps > 0), R
    hz = json.loads((ROOT / R['horizon']['file']).read_text()) if R.get('horizon') else None; moved = {}
    for k, (e, t) in T.items():
        w = v[at(k)]; h = mine[k].copy(); M = m[at(k)]; h[M] = w[M]; d = w - h
        # an edge that moved is eased into the square over 140 m, so it is a slope and not a step
        for line, dist in ((d[:, 0], np.arange(G + 1)[None, :]), (d[:, -1], np.arange(G, -1, -1)[None, :])): h += np.where(np.abs(line)[:, None] > .02, line[:, None], 0) * np.clip(1 - dist / 14, 0, 1)
        d = w - h
        for line, dist in ((d[0], np.arange(G + 1)[:, None]), (d[-1], np.arange(G, -1, -1)[:, None])): h += np.where(np.abs(line)[None, :] > .02, line[None, :], 0) * np.clip(1 - dist / 14, 0, 1)
        for q in (np.s_[0], np.s_[-1], np.s_[:, 0], np.s_[:, -1]): h[q] = w[q]
        ch = np.abs(h - mine[k]) > .004
        if not ch.any(): continue
        hc = arr(t, 'hc'); hc[ch] = np.round(h[ch] * 100 - arr(t, 'hm')[ch] * 10); assert np.abs(hc).max() < 32000; t['hc'] = base64.b64encode(hc.astype('<i2').tobytes()).decode()
        b = json.dumps(t, separators=(',', ':'), ensure_ascii=False).encode(); (ROOT / e['file']).write_bytes(b); e['bytes'] = len(b); e['sha256'] = hashlib.sha256(b).hexdigest()
        q = G // 12
        for y, x in np.argwhere(ch[::q, ::q]): moved[k[0] * 12 + int(x), k[1] * 12 + int(y)] = round(float(h[y * q, x * q]) * 10)
    # the far land shares its edge samples with squares that have no detailed file, so every square that holds a moved point gets it
    for key in (hz['relief'] if hz else ()):
        tx, tz = map(int, key.split('_')); hit = [(x, y, moved[tx * 12 + x, tz * 12 + y]) for y in range(13) for x in range(13) if (tx * 12 + x, tz * 12 + y) in moved]
        if hit:
            far = np.frombuffer(base64.b64decode(hz['relief'][key]), '<i2').copy().reshape(13, 13)
            for x, y, v1 in hit: far[y, x] = v1
            hz['relief'][key] = base64.b64encode(far.astype('<i2').tobytes()).decode()
    if hz: b = json.dumps(hz, separators=(',', ':'), ensure_ascii=False).encode(); (ROOT / R['horizon']['file']).write_bytes(b); R['horizon'].update(bytes=len(b), sha256=hashlib.sha256(b).hexdigest())
    return 0, R


def lone_points(h):
    """a pit below the sea on dry land, or a tower over low coast, both far off everything two or three steps round them. A lone hill in the Karoo is a koppie, and stays"""
    H = np.pad(h, 3, mode='edge'); n, w = h.shape; o = [(a * r, b * r) for r in (2, 3) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1))]
    A = np.sort(np.stack([H[3 + a:3 + a + n, 3 + b:3 + b + w] for a, b in o]), 0); mid = (A[7] + A[8]) / 2; d = np.abs(h - mid); core = (d > np.maximum(45, 2.2 * (A[12] - A[3]))) & ((h < -15) & (mid > 12) & (A[2] > 0) | (h - mid > 110) & (mid < 90)); return grow(core, 2) & (d > np.maximum(14, 1.2 * (A[12] - A[3])))


def country(man, check):
    left = 0; ip = ROOT / 'relief/index.json'; index = json.loads(ip.read_text()); cells = index['cells']; got = {}; n_of = lambda k: cells[k][0]
    for k in cells:
        h = load(k, n_of(k)).astype(float); m = lone_points(h)
        if m.any(): got[k] = (h, m); left += int(m.sum()); j = np.unravel_index((np.abs(h) * m).argmax(), h.shape); r, c = map(int, k.split('_')); print('  relief', k, int(m.sum()), 'points,', int(h[j]), 'm at', round((r + 1) / 4 - j[0] / n_of(k) / 4, 3), round(c / 4 + j[1] / n_of(k) / 4, 3))
    if not check:
        for k, (h, m) in got.items():
            v = np.round(close(h, m)).astype(np.int32); r, c = map(int, k.split('_')); n = n_of(k); write(index, k, v)
            for (dr, dc), a, b in (((-1, 0), np.s_[-1, :], np.s_[0, :]), ((1, 0), np.s_[0, :], np.s_[-1, :]), ((0, -1), np.s_[:, 0], np.s_[:, -1]), ((0, 1), np.s_[:, -1], np.s_[:, 0])):
                o = f'{r + dr}_{c + dc}'
                if o in cells and m[a].any(): N = n_of(o); g = load(o, N); e = g[b]; x = np.arange(N + 1); W = np.interp(x, np.arange(n + 1) * N / n, m[a]) > 0; e[W] = np.round(np.interp(x, np.arange(n + 1) * N / n, v[a])[W]); write(index, o, g)
        ip.write_text(json.dumps(index, separators=(',', ':')))
    d = man['national']['dem']; N = np.frombuffer((ROOT / d['file']).read_bytes(), '<i2').reshape(d['rows'], d['cols']).astype(float); m = np.zeros(N.shape, bool)
    for la, lo in NATIONAL: m[round((d['north'] - la) / d['step']), round((lo - d['west']) / d['step'])] = True
    v = np.round(close(N, m)); off = int((np.abs(v - N) > 25).sum()); print('  national', off, 'points'); left += off
    if not check: b = v.astype('<i2').tobytes(); (ROOT / d['file']).write_bytes(b); d['sha256'] = hashlib.sha256(b).hexdigest()
    return left


if __name__ == '__main__':
    check = '--check' in sys.argv; mp = ROOT / 'manifest.json'; man = json.loads(mp.read_text()); bad = 0
    with concurrent.futures.ProcessPoolExecutor(3) as pool:
        jobs = {r: pool.submit(city, man, r, check) for r in ('capetown', 'durban', 'johannesburg')}
        bad += country(man, check)
        for r, j in jobs.items(): b, man['regions'][r] = j.result(); bad += b
    if check: print('level' if not bad else 'bumps left'); sys.exit(1 if bad else 0)
    mp.write_text(json.dumps(man, indent=1, ensure_ascii=False))
