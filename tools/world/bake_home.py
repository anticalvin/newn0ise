#!/usr/bin/env python3
"""Home kit: furniture from the asset library for the inside of every house, flat and office.

  python3 -I tools/world/bake_home.py       reads asset-library/south-africa/packs/*.zip, writes data/world/za/home.bin and home.json

Each piece takes the floor of the thing it stands for (THINGS and ISLES in insides.js), so walls, paths, hiding places and drawers stay where the plan put them.
A piece that is a little too big is made smaller, at most by a fifth. Names are kind~number; the back stands on -z.
"""
import importlib.util, json, math, os, zipfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); spec = importlib.util.spec_from_file_location('bake_kit', os.path.join(HERE, 'bake_kit.py')); K = importlib.util.module_from_spec(spec); spec.loader.exec_module(K)
SIZE = {'fridge': (.7, .68), 'plant': (.42, .42), 'rug': (2.2, 1.6), 'art': (.9, .16), 'worktop': (.52, .5), 'bed': (1.5, 2.05), 'single': (1, 2), 'cot': (1.9, .8), 'night': (.45, .4), 'wardrobe': (1.2, .6), 'dresser': (1.1, .48), 'sofa': (2, .88), 'chair': (.8, .8), 'tv': (1.5, .45), 'books': (1, .34), 'desk': (1.2, .6), 'side': (1.3, .42), 'bath': (1.65, .75), 'loo': (.45, .7), 'basin': (.6, .45), 'shower': (.95, .95), 'sewing': (1.1, .55), 'easel': (.8, .7), 'plant': (.42, .42), 'files': (.9, .5), 'bench': (1.6, .5), 'table': (1.6, 1.75), 'coffee': (1.1, .64), 'rug': (2.2, 1.6)}
# one asset, or several set together: (asset, x, y, z, degrees, scale)
def table(t, c, x=.42, z=.62, more=()): return [(t, 0, 0, 0, 0, 1)] + [(c, s * x, 0, q * z, 0 if q < 0 else 180, .92) for s in (-1, 1) for q in (-1, 1)] + list(more)
P = {
  'fridge': ['KP14'], 'plant': ['IS17', 'EH47', 'IS18', [('G35', 0, 0, 0, 0, .58)], [('BC45', 0, 0, 0, 0, .8)], [('E44', 0, 0, 0, 0, .8)], [('E38', 0, 0, 0, 0, .8)]], 'rug': [[(m, 0, 0, 0, 90, 1)] for m in ('LR36', 'LR37', 'LR38')],
  'art': ['IS10', 'IS07', 'IS32', 'EH49', 'IS14', 'EH27', 'EH28', 'EH26', 'BW28', 'EH29'],
  'worktop': ['KP01', 'KP02', [('KP41', -.08, 0, .08, 0, 1), ('KP06', .1, 0, -.12, 0, .9)], [('KP40', 0, 0, .06, 0, 1), ('KP43', 0, 0, -.18, 0, 1)], [('KO01', -.1, 0, -.05, 0, 1), ('KP46', .06, 0, .15, 0, .9)], [('KO05', -.12, 0, -.1, 0, 1), ('KO07', .12, 0, -.1, 0, 1)], 'KP09', 'KP12', 'KO09'],
  'bed': ['WB39', 'WB40', 'WB41', 'WB42'], 'single': ['WB37', 'WB38', 'FR01'],
  'night': [[('TF01', 0, 0, 0, 0, 1), ('HI16', -.05, .59, 0, 0, .8)], [('TF03', 0, 0, 0, 0, 1), ('HI20', 0, .61, 0, 0, .8)], [('TF04', 0, 0, 0, 0, 1), ('HI44', .02, .63, .04, 0, 1)], [('TF01', 0, 0, 0, 0, 1), ('HI45', 0, .59, 0, 0, 1)]],
  'wardrobe': ['TF17', 'WB07', 'WB10', 'TF13', 'WB08'], 'dresser': [[('TF06', 0, 0, 0, 0, 1), ('HI32', .3, .88, 0, 0, 1)], 'TF08', 'TF43', 'FR35', [('DL22', 0, 0, 0, 0, 1), ('LR40', -.3, .88, 0, 0, 1)]],
  'sofa': ['LR01', 'LR02', 'LR03', 'LR05', 'LR06', 'LR07', 'LR08', 'LR11', 'LR12', 'LR14', 'LR15', 'LR04'], 'chair': ['LR16', 'LR17', 'LR18', 'LR19', 'LR20', 'HI41'],
  'tv': [[('GC34', 0, 0, 0, 0, 1), ('GC05', 0, .49, -.02, 0, 1), ('HT44', -.5, .49, .1, 0, 1)], [('TF11', 0, 0, 0, 0, .9), ('GC05', 0, .6, 0, 0, 1), ('HT43', .55, .6, .12, 20, 1)], [('GC34', 0, 0, 0, 0, 1), ('GC05', 0, .49, -.04, 0, 1), ('HT13', .5, .49, .08, 0, 1), ('HT16', .42, .49, .16, 30, 1)], [('DL24', 0, 0, 0, 0, .9), ('GC01', 0, .77, 0, 0, 1)]],
  'books': ['TF16', 'TF15', 'GC33', 'DL23', 'FR05'],
  'desk': [[('HW01', 0, 0, 0, 0, 1), ('HT31', 0, .75, .02, 0, 1), ('HI18', -.4, .75, -.1, 0, 1)], [('TF25', 0, 0, 0, 0, .95), ('HT32', -.1, .74, 0, 0, 1)], [('HW04', 0, 0, 0, 0, 1), ('HW22', 0, .76, .05, 0, 1), ('HI18', .4, .76, -.1, 0, 1)], [('GC31', 0, 0, 0, 0, 1), ('GC02', 0, .72, -.12, 0, 1), ('GC21', 0, .72, .14, 0, 1)], 'HW08'],
  'side': [[('DL22', 0, 0, 0, 0, .9), ('LR42', 0, .79, 0, 0, .8)], 'TF14', [('EH11', 0, 0, 0, 0, 1), ('LR40', 0, .84, 0, 0, 1)], [('EH12', 0, 0, 0, 0, 1), ('HI31', .3, .84, 0, 0, 1)], 'DL23', [('LR30', 0, 0, 0, 0, 1), ('HI30', 0, .77, 0, 0, .8)], 'EH06'],
  'bath': ['BW17', 'BW18', 'BW19', 'BW20', 'BW21'], 'loo': ['BW13', 'BW14', 'BW16'], 'basin': [[('BW01', 0, 0, 0, 0, 1), ('BW29', 0, 1.25, -.2, 0, 1)], [('BW04', 0, 0, 0, 0, 1), ('BW30', 0, 1.25, -.2, 0, 1)], [('BW08', 0, 0, 0, 0, 1), ('BW28', 0, 1.3, -.2, 0, .9)], [('BW06', 0, 0, 0, 0, .85), ('BW29', 0, 1.25, -.2, 0, 1)]],
  'shower': [[('BW22', 0, 0, 0, 0, 1), ('BW51', 0, .95, -.25, 0, 1), ('BW23', 0, .08, .42, 0, 1)]], 'sewing': [[('HW07', 0, 0, 0, 0, 1), ('HW18', .2, .76, 0, 0, 1)]], 'easel': ['HW26'], 'bench': ['EH08', 'EH09', 'LR23'],
  'table': [table('DL02', 'DL11'), table('DL03', 'DL12', .36), table('DL01', 'DL15', .2, .6), table('DL06', 'DL17', .36), table('DL08', 'DL16'), table('DL09', 'DL13', .45, .68), table('DL05', 'DL14', .34, .66)], 'coffee': ['LR24', 'LR25', 'LR26', 'HI42'],
}
# what is left in a building nobody looks after: w + the kind it stands for, cases of things somebody took, and rubbish
SIZE.update({'w' + k: SIZE[k] for k in ('sofa', 'bed', 'single', 'cot', 'chair', 'night', 'side', 'coffee', 'table', 'wardrobe', 'dresser', 'books', 'files', 'desk', 'bench')}); SIZE.update({'wcrate': (.95, .95), 'wboxesup': (1.4, .8), 'wrack': (2.4, .7), 'case': (.66, .56), 'litter': (1.2, .95)})
P.update({
  'wsofa': ['AR11', 'NV03'], 'wbed': [[('AR12', 0, 0, 0, 90, 1), ('AR18', .5, 0, .6, 20, 1)], [('AR12', .1, 0, .05, 84, 1)]], 'wsingle': [[('AR12', 0, 0, 0, 90, 1)]], 'wcot': ['AR12'], 'wchair': ['FV09', 'NV09'], 'wnight': ['FV07', [('AR19', 0, 0, 0, 0, 1), ('AR19', .02, .17, 0, 6, .9)]], 'wside': ['FV10', [('FV10', 0, 0, 0, 0, .95), ('AR20', .3, .52, 0, 8, .8)]], 'wcoffee': [[('FV06', 0, 0, 0, 0, 1), ('AR19', .02, .36, 0, 15, .8)], 'FV08'],
  'wtable': [[('FV08', 0, 0, 0, 0, 1), ('FV09', .2, 0, .62, 180, 1), ('FV09', -.3, 0, -.6, 8, 1), ('FV07', .3, .79, 0, 10, .6)], [('FV08', 0, 0, 0, 0, 1), ('NV09', .5, 0, .6, 0, 1)]], 'wwardrobe': ['NV04'], 'wdresser': ['NV04'], 'wbooks': [[('AR19', -.24, 0, 0, 0, 1), ('AR19', .24, 0, 0, 0, 1), ('AR19', -.2, .17, 0, 0, 1), ('AR19', .02, .34, 0, 0, .9)]], 'wfiles': ['NV04'], 'wdesk': [[('FV08', 0, 0, 0, 0, 1), ('AR19', -.3, .79, 0, 8, 1), ('AR20', .3, .79, 0, -14, .9)]], 'wbench': ['FV10'],
  'wcrate': [[('FV06', 0, 0, 0, 0, 1), ('FV07', .05, .36, 0, 20, 1)], [('FV07', -.2, 0, 0, 0, 1), ('FV07', .24, 0, .1, 25, .9), ('AR19', 0, .32, 0, 5, 1)]], 'wboxesup': [[('FV06', -.35, 0, 0, 0, 1), ('FV07', .3, 0, .05, 14, 1), ('FV07', -.3, .36, 0, -9, 1), ('AR19', .3, .32, .05, 30, 1)]], 'wrack': [[('FV06', -.75, 0, 0, 0, 1), ('FV06', 0, 0, .05, 6, 1), ('FV06', -.4, .36, 0, 3, 1), ('FV07', .7, 0, 0, 20, 1), ('NV11', 1, 0, -.2, 0, .5)]],
  'case': ['SE21', 'SE22', 'SE23', 'SE24', 'SE25', 'SE26'], 'litter': ['AR18', 'NV05', 'NV08', 'FV12', 'AR19', 'AR20', [('NV05', 0, 0, 0, 0, 1), ('AR19', .3, 0, .2, 40, 1), ('FV12', -.2, .005, -.1, 0, .8)]],
})
# what a guest leaves in a hotel room
SIZE.update({'bag': (.8, .5), 'minibar': (.56, .56)}); P.update({'bag': ['RL42', 'FAS29', [('PG28', 0, 0, 0, 0, .64)]], 'minibar': ['BD18']})
MID = {'table', 'coffee', 'rug', 'plant', 'wtable', 'wcoffee', 'case', 'litter', 'wbed', 'wsingle'}   # stands in the middle of its place, not against a wall
FACE = {'bed', 'single', 'sofa', 'chair', 'loo', 'wsofa', 'wchair'}   # the high end is the back

def main():
    want = {q if isinstance(q, str) else None for l in P.values() for q in l} | {a[0] for l in P.values() for q in l if not isinstance(q, str) for a in q}; want.discard(None); src = {}
    for z in sorted(os.listdir(K.PACKS)):
        if not z.endswith('.zip') or not (81 <= int(z.split('-')[0]) <= 116 or z.split('-')[0] in ('56', '119', '137', '139', '140', '141', '152')): continue
        with zipfile.ZipFile(os.path.join(K.PACKS, z)) as Z:
            for n in Z.namelist():
                m = os.path.basename(n); k = m.split('-')[0]
                if not m.endswith('.glb') or k not in want or k in src: continue
                g = K.weld(*K.flat(*K.glb(Z.read(n)))); size = float((g[0].max(0) - g[0].min(0)).max()); full = g
                for d in (150, 110, 80, 60, 46, 34, 26, 20):
                    if len(g[3]) <= 3 * 2600: break
                    g = K.simple(*full, size / d) or g
                src[k] = g
    gone = want - set(src)
    if gone: raise SystemExit('not in the packs: ' + ' '.join(sorted(gone)))
    out = {}; report = []
    for kind, l in P.items():
        W, D = SIZE[kind]
        for i, q in enumerate(l):
            L = []
            for a, x, y, z, deg, s in ([(q, 0, 0, 0, 0, 1)] if isinstance(q, str) else q):
                p, n, c, ix = src[a]; lo, hi = p.min(0), p.max(0); p = (p - np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])) * s; r = math.radians(deg); R = np.array([[math.cos(r), 0, math.sin(r)], [0, 1, 0], [-math.sin(r), 0, math.cos(r)]]); L.append((p @ R.T + np.array([x, y, z]), n @ R.T, c, ix))
            p, n, c, ix = K.join(L); lo, hi = p.min(0), p.max(0); turned = False
            if kind in FACE:
                top = p[p[:, 1] > lo[1] + (hi[1] - lo[1]) * .82, 2].mean() - (lo[2] + hi[2]) / 2
                if top > .02: p = p * np.array([-1, 1, -1]); n = n * np.array([-1, 1, -1]); lo, hi = p.min(0), p.max(0); turned = True
            sx, sz = min(1, W / (hi[0] - lo[0])), min(1, D / (hi[2] - lo[2]))
            if min(sx, sz) < .76: report.append(f'{kind}~{i} {q if isinstance(q, str) else q[0][0]} too big {sx:.2f} {sz:.2f}'); continue
            p = (p - np.array([(lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2 if kind in MID else lo[2]])) * np.array([sx, 1, sz]) - np.array([0, 0, 0 if kind in MID else D / 2])
            k = sum(1 for m in out if m.startswith(kind + '~')); out[f'{kind}~{k}'] = K.weld(p, n, c, ix); report.append(f"{kind}~{k} {q if isinstance(q, str) else q[0][0]}{' turned' if turned else ''} {sx:.2f} {sz:.2f}") if turned or min(sx, sz) < .85 else None
    K.pack(out, 'home', False); print('\n'.join(report))
main()
