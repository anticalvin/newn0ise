#!/usr/bin/env python3
"""Street kit: the asset library's models packed into one file the world can draw in bulk.

  python3 -I tools/world/bake_kit.py        reads asset-library/south-africa/packs/*.zip, writes data/world/za/kit.bin and kit.json

Every model is flattened to one list of coloured vertices (no textures, no node tree) in metres, feet on y = 0, front facing +z, with a second, simpler version for the distance.
kit.json lists, per model: v and i (vertex and index ranges, full), V and I (the simple one), s (metres per unit of the 16-bit positions), b (bounding box).
"""
import io, json, math, os, struct, sys, zipfile
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PACKS = os.path.join(ROOT, 'asset-library', 'south-africa', 'packs')
# Interiors, whole display scenes and the hand-made vehicles have their own homes; these packs furnish the street.
USE = {
  '01': None, '02': ['cape-fish-takeaway', 'fuel-shill-chill', 'kasi-container', 'tannie-bakery', 'warwick-market-pair', 'woodstock-spare', 'sa-hero-commuter-platform'],
  '04': ['bree-chaise', 'bree-parasol', 'bree-stool'], '05': ['bree-planter'], '07': ['durban-veranda-chair'], '09': ['koppie-sign'],
  '10': ['swallow-table-set'], '12': None, '13': None, '14': None, '15': None, '16': ['street-gate'], '17': None, '18': ['threshold'],
  '19': ['maize-meal-sack'], '21': ['SPAZA-CORNER-SHOP'], '22': None,
  '23': ['brick-step-stoep', 'cedar-sage-backyard-room', 'household-service-basin', 'molded-water-tank', 'sheltered-cook-nook', 'two-line-laundry-rack', 'zinc-terracotta-backyard-room', 'BACKYARD-02-COHESIVE-PARCEL'],
  '27': ['cape-pti-ribbed-shelter', 'cape-pti-queue-panel', 'cape-pti-robust-seating', 'cape-pti-bay-totem', 'cape-pti-route-notice', 'cape-pti-rain-service',
    'jeppe-linear-boarding-island', 'jozi-rank-dispatch-station', 'jeppe-hawker-storage-bank', 'bara-mosaic-terrace-divider', 'jozi-route-diagram-stand',
    'warwick-rank-truss-shelter', 'warwick-covered-deck-bay', 'warwick-transfer-wayfinding', 'warwick-public-washpoint', 'warwick-produce-lockup', 'warwick-mealie-display'],
  '30': None,
  '31': ['national-blue-distance-marker', 'national-road-edge-reflector', 'work-concrete-block', 'work-patching-wheelbarrow', 'work-portable-chevron', 'work-trench-barricade', 'work-warning-triangle', 'work-asphalt-repair-patch', 'work-sweep-trolley'],
  '32': None,
  '33': ['fresh_fade_open', 'reboot_open', 'second_stitch_open', 'sole_mate_open', 'pavement_fold_service_table', 'pavement_service_board', 'phone_case_pegboard', 'phone_service_counter', 'shoe_service_bench', 'tailor_garment_rail', 'tailor_sewing_station'],
  '39': ['01-mini-builder-skip', '03-heavy-gusset-skip', '04-rel-service-skip', '05-enclosed-skip', '23-domed-roll-bin-770', '24-bulk-roll-bin-1100', '28-glass-bank-triple', '29-paper-bank-slot', '30-can-pet-bank', '32-paper-drop-cage', '33-pet-mesh-depot', '34-recycler-handcart', '35-post-green-litter', '36-free-standing-litter', '37-dual-public-waste', '39-sorted-cardboard-bale', '40-pet-recycling-bale'],
  '40': ['01-cooldrink-can-upright', '13-discarded-chip-packet', '17-worn-shopping-carrier', '18-tied-refuse-sack', '20-paper-cup-on-side', '23-open-foam-takeaway-box', '29-newspaper-paper-stack', '37-brick-plaster-rubble', '41-flattened-corrugated-carton', '44-market-close-litter-cluster'],
  '41': ['mh01-jozi-post-hydrant', 'mh02-twin-outlet-street-hydrant', 'mh03-fire-service-marker', 'mh06-two-tap-community-apron', 'mh07-public-drinking-pedestal', 'mh09-gauteng-slim-kiosk', 'mh10-twin-meter-cabinet', 'mh14-signal-controller-shell'],
  '42': ['E07-enamel-basin', 'E09-tall-bucket-with-pouring-spout', 'E10-folding-clothes-airer', 'E12-woven-rectangle-hamper', 'E13-zinc-laundry-trough-stand', 'E16-galvanised-watering-can', 'E25-wringer-mop-bucket', 'E26-vented-produce-tote', 'E28-low-three-leg-stool', 'E29-folding-canvas-armchair', 'E30-painted-tyre-stool', 'E31-concrete-sleeper-bench', 'E36-enamel-kettle', 'E37-three-leg-potjie', 'E38-potjie-low-stand', 'E39-clay-kerky-pot', 'E40-bucket-red-aloe', 'E43-ten-litre-camping-jug'],
  '43': ['angled_fresh_produce_display_rack', 'bistro_folding_slatted_chair', 'bistro_round_cafe_table', 'bistro_square_slatted_table', 'civic_sandstone_cap_bench', 'delivery_platform_trolley', 'koffie_double_chalkboard', 'marshal_paid_parking_sign', 'offstreet_parking_pay_kiosk', 'pedestrian_wayfinding_directory', 'portable_cafe_terrace_screen', 'precast_concrete_tapered_bollard', 'promenade_seawall_seat_module', 'public_plaza_ledge_seat', 'round_resin_coastal_planter', 'welded_terrace_armchair'],
  '44': ['02-minibus-duty-wheel', '06-worn-casing-lying', '07-used-tyre-stack', '08-loaded-tyre-stock-rack', '12-mag-display-pedestal', '13-mechanic-open-tool-trolley', '14-rolling-drawer-cabinet', '16-wall-backed-repair-bench', '18-rolling-workshop-stool', '19-low-mechanic-creeper', '20-enclosed-tyre-station', '22-closed-compressor-shell', '25-gooseneck-inspection-light', '26-drip-tray-and-funnel-prop', '31-steel-offcuts-heap', '32-folded-sheet-metal-stack', '33-sorted-aluminium-stillage', '34-empty-service-stillage', '35-wrapped-spare-cable-reel', '36-empty-timber-cable-reel', '37-corrugated-offcut-panel', '38-weathered-wooden-trestle', '39-returnable-pallet-stack', '40-tied-reuse-sack-pile', '41-sealed-steel-drum', '42-bundled-flat-cardboard', '43-material-collection-handcart', '44-reuse-sorting-table', '45-floor-platform-scale-visual'],
  '34': None, '35': None, '36': None, '37': None, '38': None,
  '29': ['cape-pay-and-display', 'cape-stainless-service-hoop', 'durban-commuter-perch', 'durban-covered-pavement-bay', 'durban-delivery-cage', 'jozi-gabion-seat', 'jozi-loading-dolly', 'jozi-recessed-loading-stop', 'jozi-tree-grate'],
}
SKIP = {'salt-river-display', 'SA-MARKET-01-three-bay', 'platform-tactile-edge', 'interior.fridge', 'interior.water-dispenser', 'product.energy-can', 'parking-bay', 'curb-patch', 'repair-patch', 'street-lamp', 'promenade-light', 'traffic-robot',
  'scene-cape-feeder-street', 'scene-durban-bike-bus', 'scene-jozi-brt-interchange', 'FX02-gauteng-driveway-assembly', 'civic-counter-desk', 'karoo-panel-door-set', 'karoo-sash-shutters', '05-slipway-section', 'cape-boarding-pocket', 'cape-boardwalk-ramp', 'durban-rec-bay-surface', 'GP01-facebrick-boundary', 'GP02-open-driveway', 'KZN01-veranda-balustrade', 'KZN03-breeze-block-panel', 'CT01-low-wall-iron-rail',
  'braai-tongs', 'enamel-serving-plate', 'washing-pegs-set', 'removable-braai-grid'}
LEAN = {'33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44'}
KIND = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def glb(b):
    if b[:4] != b'glTF': raise ValueError('not a glb')
    n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 20 + n; m = struct.unpack('<I', b[o:o + 4])[0]; return j, b[o + 8:o + 8 + m]

def read(j, B, k):
    a = j['accessors'][k]; v = j['bufferViews'][a['bufferView']]; w = WIDE[a['type']]; c, s = KIND[a['componentType']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or s * w
    if st == s * w: q = np.frombuffer(B, dtype='<' + ('i1' if c == 'b' else 'u1' if c == 'B' else {'h': 'i2', 'H': 'u2', 'I': 'u4', 'f': 'f4'}[c]), count=a['count'] * w, offset=o).reshape(-1, w)
    else: q = np.array([struct.unpack_from('<' + c * w, B, o + i * st) for i in range(a['count'])])
    q = q.astype('f8') if c == 'f' or a.get('normalized') else q
    return q / {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a['componentType']] if a.get('normalized') else q

def matrix(n):
    if 'matrix' in n: return np.array(n['matrix'], 'f8').reshape(4, 4).T
    x, y, z, w = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1]); M = np.eye(4)
    M[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * s
    M[:3, 3] = n.get('translation', [0, 0, 0]); return M

ROOMS = {'05': None, '06': None, '07': None}   # lobby, Johannesburg flat, Durban flat: kept in the places their maker drew them

def flat(j, B, glass=None):
    """glass: None takes everything, False only what you cannot see through, True only what you can"""
    P, N, C, I = [], [], [], []; base = 0
    def go(k, M):
        nonlocal base; n = j['nodes'][k]; M = M @ matrix(n)
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                A = p['attributes']; pos = read(j, B, A['POSITION']).astype('f8'); ix = read(j, B, p['indices']).reshape(-1).astype('i8') if 'indices' in p else np.arange(len(pos)); R = M[:3, :3]
                if np.linalg.det(R) < 0: ix = ix.reshape(-1, 3)[:, ::-1].reshape(-1)
                q = pos @ R.T + M[:3, 3]
                if 'NORMAL' in A: nn = read(j, B, A['NORMAL']).astype('f8') @ np.linalg.inv(R)
                else: q = q[ix]; ix = np.arange(len(q)); t = q.reshape(-1, 3, 3); f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); nn = np.repeat(f, 3, 0)
                nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); mat = j['materials'][p['material']] if 'material' in p else {}
                if glass is not None and glass != (mat.get('pbrMetallicRoughness', {}).get('baseColorFactor', [0, 0, 0, 1])[3] < .9): continue
                c = np.array(mat.get('pbrMetallicRoughness', {}).get('baseColorFactor', [.8, .8, .8, 1])[:3], 'f8'); e = np.array(mat.get('emissiveFactor', [0, 0, 0]), 'f8'); c = np.maximum(c, e * .8)
                P.append(q); N.append(nn); C.append(np.tile(c, (len(q), 1))); I.append(ix + base); base += len(q)
        for c in n.get('children', []): go(c, M)
    for k in j['scenes'][j.get('scene', 0)]['nodes']: go(k, np.eye(4))
    if not P: return None
    return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(I)

def weld(P, N, C, I):
    used, I = np.unique(I, return_inverse=True); I = I.reshape(-1); P, N, C = P[used], N[used], C[used]
    key = np.concatenate([np.round(P * 2000), np.round(N * 60), np.round(C * 400)], 1).astype('i8'); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); I = inv.reshape(-1)[I]; return P[first], N[first], C[first], I

def simple(P, N, C, I, cell):
    """Points in the same small cube become one, except where the colour changes; triangles that collapse go. Flat faces."""
    k = np.concatenate([np.round(P / cell), np.round(C * 12)], 1).astype('i8'); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); n = inv.max() + 1; w = np.bincount(inv, minlength=n)
    Q = np.stack([np.bincount(inv, P[:, a], n) / w for a in range(3)], 1); D = np.stack([np.bincount(inv, C[:, a], n) / w for a in range(3)], 1); T = inv[I].reshape(-1, 3)
    T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    if not len(T): return None
    s = np.sort(T, 1); _, f = np.unique(s, axis=0, return_index=True); T = T[np.sort(f)]; t = Q[T]; g = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); L = np.linalg.norm(g, axis=1); ok = L > 1e-5; T, g, L = T[ok], g[ok], L[ok]
    return weld(Q[T].reshape(-1, 3), np.repeat(g / L[:, None], 3, 0), D[T].reshape(-1, 3), np.arange(len(T) * 3))

def box(x, y, z, w, h, d, c):
    """a plain box, middle at x y z"""
    P, N, I = [], [], []
    for a in range(3):
        for s in (-1, 1):
            u, v = (a + 1) % 3, (a + 2) % 3; n = [0, 0, 0]; n[a] = s; b = len(P)
            for i, k in ((-1, -1), (1, -1), (1, 1), (-1, 1)): q = [0, 0, 0]; q[a] = s; q[u] = i; q[v] = k; P.append([x + q[0] * w / 2, y + q[1] * h / 2, z + q[2] * d / 2]); N.append(n)
            I += [b, b + 1, b + 2, b, b + 2, b + 3] if s > 0 else [b, b + 2, b + 1, b, b + 3, b + 2]
    return np.array(P, 'f8'), np.array(N, 'f8'), np.tile(np.array(c, 'f8'), (24, 1)), np.array(I, 'i8')

def join(L):
    P, N, C, I = [], [], [], []; b = 0
    for p, n, c, i in L: P.append(p); N.append(n); C.append(c); I.append(i + b); b += len(p)
    return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(I)

def spaza(Z):
    """The Short Left spaza as its maker furnished it (SHOP-N0-FILM.json): shell, shelves, fridges and counter in one model. Goods are thinned, the two painted posters become plain boards."""
    names = {os.path.basename(n): n for n in Z.namelist() if n.endswith('.glb')}; got = {}; out = []; film = json.loads(Z.read('SHOP-N0-FILM.json'))
    for t in film['things']:
        if 'glb' not in t or t['id'].startswith('strip_'): continue
        f = os.path.basename(t['glb'])
        if f not in got:
            g = weld(*flat(*glb(Z.read(names[f])))); size = float((g[0].max(0) - g[0].min(0)).max()); most = 9e9 if 'spaza-hero' in f else 2400
            for d in (70, 52, 38, 28, 20):
                if len(g[3]) <= most: break
                g = simple(*g, size / d) or g
            got[f] = g
        p, n, c, i = got[f]; a = math.radians(t.get('turn', 0)); R = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); out.append((p @ R.T + np.array(t['at']), n @ R.T, c, i))
    cream, red, green = (.82, .78, .6), (.55, .03, .025), (.03, .2, .09)
    out += [box(1.1, 2.33, 2.85, .88, .54, .02, cream), box(1.1, 2.12, 2.864, .88, .12, .01, green), box(1.1, 2.52, 2.864, .6, .05, .01, green)] + [box(1.1, 2.42 - k * .07, 2.864, .5 - k * .06, .022, .01, green) for k in range(3)]
    out += [box(-2.62, .785, 2.88, .82, .97, .02, green), box(-2.62, 1.1, 2.894, .6, .14, .01, cream), box(-2.62, .7, 2.894, .2, .44, .01, red), box(-2.62, .95, 2.894, .1, .07, .01, cream)]
    return weld(*join(out))

def main():
    models = {}
    for z in sorted(os.listdir(PACKS)):
        want = USE.get(z[:2], False)
        if not z.endswith('.zip') or want is False: continue
        with zipfile.ZipFile(os.path.join(PACKS, z)) as Z:
            for n in sorted(Z.namelist()):
                m = os.path.basename(n)[:-4]
                if not n.endswith('.glb') or m in SKIP or m in models or (want and m not in want): continue
                g = weld(*flat(*glb(Z.read(n)))); size = float((g[0].max(0) - g[0].min(0)).max())
                for d in (260, 180, 130, 90):   # a shop front with thousands of small goods on its shelves: keep the look, lose the hidden parts
                    if len(g[3]) <= 21000: break
                    g = simple(*g, size / d) or g
                if z[:2] in LEAN:   # small street furniture drawn hundreds of times: a rope coil does not need seven thousand triangles
                    most = 2600 if size > 4 else 1300 if size > 1.6 else 800; full = g
                    for d in (110, 80, 60, 46, 34, 26):
                        if len(g[3]) <= most * 3: break
                        g = simple(*full, size / d) or g
                models[m] = g
    with zipfile.ZipFile(os.path.join(PACKS, '28-short-left-spaza.zip')) as Z:
        models['short-left-spaza'] = spaza(Z)
        for m in ('hero-spaza-return-crate',): models[m] = weld(*flat(*glb(Z.read(next(n for n in Z.namelist() if n.endswith('/' + m + '.glb'))))))
    pack(models, 'kit')
    rooms = {}
    for z in sorted(os.listdir(PACKS)):
        if not z.endswith('.zip') or z[:2] not in ROOMS: continue
        with zipfile.ZipFile(os.path.join(PACKS, z)) as Z:
            for n in sorted(Z.namelist()):
                m = os.path.basename(n)[:-4]
                if not n.endswith('.glb') or 'integrated' in m: continue
                for tag, glass in (('', False), ('#glass', True)):
                    g = flat(*glb(Z.read(n)), glass)
                    if g: rooms[m + tag] = weld(*g)
    pack(rooms, 'rooms', False)

def pack(models, name, centre=True):
    pos, nor, col, idx, out = [], [], [], [], {}; nv = ni = 0; total = [0, 0]
    for m in sorted(models):
        P, N, C, I = models[m]; lo, hi = P.min(0), P.max(0); mid = np.array([(lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2]) * centre; P = P - mid; lo, hi = P.min(0), P.max(0); s = float(np.abs(P).max() / 32000); rec = {'s': round(s, 9), 'b': [round(float(v), 3) for v in (*lo, *hi)]}
        far = None
        if len(I) > 360 and centre:
            size = float((hi - lo).max())
            for d in (26, 18, 12, 8):
                far = simple(P, N, C, I, size / d)
                if far is None or len(far[3]) <= 900: break
        for tag, L in (('vi', (P, N, C, I)), ('VI', far)):
            if L is None: continue
            p, n, c, i = L; s16 = np.round(p / s).astype('<i2'); pos.append(s16); nor.append(np.round(n * 127).clip(-127, 127).astype('i1')); col.append(np.round(np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype('u1')); idx.append(i.astype('<u2')); assert len(p) < 65536, m
            rec[tag[0]] = [nv, len(p)]; rec[tag[1]] = [ni, len(i)]; nv += len(p); ni += len(i); total[tag == 'VI'] += len(i) // 3
        out[m] = rec
    p, n, c, i = (np.concatenate(a) for a in (pos, nor, col, idx)); blob = p.tobytes() + i.tobytes() + n.tobytes() + c.tobytes()
    d = os.path.join(ROOT, 'data', 'world', 'za'); open(os.path.join(d, name + '.bin'), 'wb').write(blob); json.dump({'v': 1, 'n': nv, 'i': ni, 'models': out}, open(os.path.join(d, name + '.json'), 'w'), separators=(',', ':'))
    print(len(out), 'models', nv, 'vertices', total, 'triangles near/far', len(blob) // 1024, 'kB'); print(' '.join(f"{k}:{r['i'][1] // 3}/{r.get('I', [0, 0])[1] // 3}" for k, r in out.items() if r['i'][1] > 2400))
main()
