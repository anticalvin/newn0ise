#!/usr/bin/env python3
"""Hospital kit: what stands inside a hospital, from the wave 25C packs.

  python3 -I tools/world/bake_ward.py       reads asset-library/south-africa/packs/16[7-9]-*.zip and 17[0-2]-*.zip, writes data/world/za/ward.bin and ward.json

Sizes are kept. The middle of the floor is the origin and the front looks along +z. Loaded only when somebody comes near a hospital door.
"""
import importlib.util, os, zipfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); spec = importlib.util.spec_from_file_location('bake_kit', os.path.join(HERE, 'bake_kit.py')); K = importlib.util.module_from_spec(spec); spec.loader.exec_module(K)
P = {
  'hdesk': ['HP04'], 'hseats': ['HP12'], 'hseats3': ['HP11'], 'harm': ['HP15'], 'hplant': ['HP30'], 'hkiosk': ['HP08'], 'hdir': ['HP22'], 'hnotice': ['HP25'], 'hwater': ['HP26'], 'hbin': ['HP27'], 'hflower': ['HP29'], 'hqueue': ['HP10'], 'hpharm': ['HD27'], 'hshelf': ['HD24'], 'hinfo': ['HD26'],
  'hbed': ['HW01', 'HW02'], 'hlocker': ['HW04', 'HW05'], 'hover': ['HW07', 'HW08'], 'hchair': ['HW09', 'HW10'], 'hcurtain': ['HW13', 'HW14'], 'hnurse': ['HW30'], 'hlinen': ['HW20'], 'hsupply': ['HW21'], 'hwash': ['HW22'], 'hhead': ['HW25'], 'hboard': ['HW29'], 'hcup': ['HW19'],
  'hstretch': ['EM02', 'EM03'], 'hwheel': ['EM01'], 'hscreen': ['EM12'], 'hdisplay': ['EM20'], 'hglass': ['EM14'], 'hdrawers': ['EM15'], 'hcolumn': ['EM22'],
  'hportal': ['HD01'], 'hcouch': ['HD03'], 'hwork': ['HD08'], 'htall': ['HD12'], 'hart': ['HJ16'],
}
def main():
    want = {q: f'{k}~{i}' for k, l in P.items() for i, q in enumerate(l)}; out = {}; names = []
    for z in sorted(os.listdir(K.PACKS)):
        if not z.endswith('.zip') or not 167 <= int(z.split('-')[0]) <= 172: continue
        with zipfile.ZipFile(os.path.join(K.PACKS, z)) as Z:
            for n in Z.namelist():
                m = os.path.basename(n); k = m.split('-')[0]
                if not m.endswith('.glb') or k not in want or want[k] in out: continue
                g = K.weld(*K.flat(*K.glb(Z.read(n)))); size = float((g[0].max(0) - g[0].min(0)).max()); full = g
                for d in (150, 110, 80, 60, 46, 34):
                    if len(g[3]) <= 3 * (5200 if k == 'HP29' else 2600): break   # its sign is lettering
                    g = K.simple(*full, size / d) or g
                p, nn, c, ix = g; lo, hi = p.min(0), p.max(0); out[want[k]] = (p - np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]), nn, c, ix); names.append(m)
    gone = set(want.values()) - set(out)
    if gone: raise SystemExit('not in the packs: ' + ' '.join(sorted(gone)))
    K.pack(out, 'ward', False); print(' '.join(names))
main()
