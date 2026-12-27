#!/usr/bin/env python3
"""EishBank, a bank of this game (invented): four cash machines set in a wall and four that stand by themselves.

  python3 -I tools/world/bake_atm.py     reads packs 359 and 360 of the asset library, writes data/world/za/atm.bin and atm.json

wall~n is a machine in its surround, its back at z = 0; free~n stands on its own feet. All face +z. Which goes where is in bank.js.
"""
import importlib.util, os, zipfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); spec = importlib.util.spec_from_file_location('bake_kit', os.path.join(HERE, 'bake_kit.py')); K = importlib.util.module_from_spec(spec); spec.loader.exec_module(K)
MOST = 3600
def light(g):
    size = float((g[0].max(0) - g[0].min(0)).max()); best = g
    for d in (150, 120, 96, 80, 66, 54):
        if len(best[3]) <= 3 * MOST: break
        best = K.simple(*g, size / d) or best
    return best
def shift(g, x, y, z): return (g[0] + np.array([x, y, z]), *g[1:])
def main():
    src = {}
    for z in ('359-eishbank-wall-workshop.zip', '360-eishbank-standalone.zip'):
        with zipfile.ZipFile(os.path.join(K.PACKS, z)) as Z:
            for n in Z.namelist():
                if n.endswith('.glb'): j, B = K.glb(Z.read(n)); src[z[:3] + '/' + os.path.basename(n)[:2]] = K.weld(*K.flat(j, B))
    out = {}
    for i, (face, round_) in enumerate((('03', '11'), ('04', '14'), ('05', '12'), ('06', '13'))):
        g = K.weld(*K.join([light(src['359/' + face]), light(src['359/' + round_]), shift(light(src['359/15']), 1.02, .62, .05)])); out[f'wall~{i}'] = shift(g, 0, 0, -float(g[0][:, 2].min()))
    for i, k in enumerate(('03', '04', '05', '06')): out[f'free~{i}'] = K.weld(*K.join([light(src['360/' + k]), shift(light(src['360/10']), 1.05, 0, -.1)]))
    K.pack(out, 'atm', False)
main()
