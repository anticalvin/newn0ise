#!/usr/bin/env python3
"""The posters of South Africa: packs the fictional brand artwork into one picture, four across, and writes the list the game reads.
  python3 tools/world/brands.py <brand-artwork folder>   writes assets/world/brands.webp and projects/templates/open-world/brands.js
IDS is the order of the cells; the first twelve keep the numbers they always had. Artwork: original n0ise concept art, every name invented, text outlined from OFL fonts."""
import json, pathlib, sys
from PIL import Image
IDS = '''food.eish mobile.izzit home.stagesix delivery.nownow beverage.gogorooibos car.skedonk transport.koekair food.braaiandsons media.taal food.padkos bank.vetplant sports.tackie
power.voltlekker bakery.tanniebets auto.bravusi food.sigma beverage.koolkat mobile.skyf insurance.mzansi farm.oompiet food.burgerbureau coffee.bootlog coffee.seatlate retail.spare
car.empirical car.honestish bank.absurd bank.feeb sports.totaltrain health.discountchem food.krisp food.peckish food.fishy food.oceansfew coffee.mugbeans beverage.redmule
beverage.fizzle delivery.fastish media.showlag home.sheethappens'''.replace('food.eish', 'energy.eish').split()
src, root = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parents[2]
# New exact-index catalogue format from the full legacy replacement source pack.
# The ordinary original catalog format is still accepted for third-party/user authored work.
revised = (src / 'catalog.json').is_file()
if revised:
    entries = json.loads((src / 'catalog.json').read_text())
    assert len(entries) == len(IDS), 'incomplete replacement catalogue'
    for i, b in enumerate(entries): assert b['index'] == i and b['id'] == IDS[i], (i,b['id'])
    cat = {b['id']: {'name': b['name'], 'slogan': b['line'], 'palette':[b['paper'],b['ink']], 'texturePNG':b['png']} for b in entries}
else:
    cat = {b['brandId']: b for b in next(v for v in json.loads((src / 'brand-logo-catalog.json').read_text()).values() if isinstance(v, list))}
out, rows = Image.new('RGB', (2048, 256 * ((len(IDS) + 3) // 4))), []
for i, k in enumerate(IDS):
    b = cat[k]; im = Image.open(src / b['texturePNG']).convert('RGB'); assert im.size == (512, 256), k
    out.paste(im, (i % 4 * 512, i // 4 * 256)); rows.append([b['name'], b['slogan'], b['palette'][0], b['palette'][1], k])
if revised:
    out.save(root / 'assets/world/brands.webp', lossless=True, method=6)
else:
    out.save(root / 'assets/world/brands.webp', quality=86, method=6)
(root / 'projects/templates/open-world/brands.js').write_text('// Written by tools/world/brands.py: brands that do not exist. [name, line, paper, ink, id], in the order of the cells of assets/world/brands.webp.\nimport { BRANDS_EXTRA } from "./brands-extra.js";\nexport const BRAND_BASE_COUNT = 40;\nexport const BRANDS = [\n' + ',\n'.join('  ' + json.dumps(r, ensure_ascii=False) for r in rows) + ',\n  ...BRANDS_EXTRA\n];\n')
print(len(rows), 'brands', out.size, (root / 'assets/world/brands.webp').stat().st_size)
