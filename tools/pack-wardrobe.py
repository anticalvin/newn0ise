"""Run with the directory containing the official pack ZIPs and extracted folders named after the packs."""
from pathlib import Path
import hashlib
import sys
import runpy
import json
import re

source=Path(sys.argv[1])
pack=runpy.run_path('tools/pack-assets.py',run_name='wardrobe')['pack_proxy']
out=Path('assets/human/a')
library=out.parent/'library.json'
lib=json.loads(library.read_text())
groups={'shirts01':'top','pants01':'bottom','hair02':'hair','hats01':'head','glasses01':'glasses','shoes01':'shoes'}
for key in ('hair','clothes'):
    lib[key]=[a for a in lib[key] if a.get('pack') not in groups]
for name,slot in groups.items():
    root=source/name
    meta=json.loads((root/'packs'/(name+'.json')).read_text())
    sha=hashlib.sha256((source/(name+'.zip')).read_bytes()).hexdigest()
    for mc in sorted(root.glob('*/*/*.mhclo')):
        d=mc.parent
        id=d.name
        if id not in meta or 'maga' in id or 'doc_ock' in id:continue
        record=meta[id]
        license=record['license']
        norm=lambda s:re.sub(r'[-_]','',s.upper())
        if norm(license) not in ('CC0','CCBY'):continue
        headers=[norm(x) for f in [mc,*d.glob('*.obj'),*d.glob('*.mhmat')] for x in re.findall(r'(?im)^#\s*license:?\s+(\S+)',f.read_text(errors='ignore'))]
        if mc.read_text().startswith("# Cortu Johnstone - CC0"):headers.append("CC0")
        if not headers or set(headers)!={norm(license)}:continue
        kind='hair' if slot=='hair' else 'clothes'
        if not list(d.glob('*.thumb')):continue
        try:
            item=pack(kind,str(d.parent),id,mc.name,1024,grey=slot=='hair')
            path=out/(id+'.json')
            m=json.loads(path.read_text())
            if not (out/(id+'_t.webp')).exists() or m['nv']>=65536:raise ValueError('bounds')
            if slot in ['glasses','head','shoes']:m['inflate']=0
            if slot=='glasses':m['del']=[]
            if slot=='hair':m['cull']=False
            path.write_text(json.dumps(m,separators=(',',':')))
            item.update(kind=kind,slot=slot,pack=name,sha256=sha,author=record['author'],license=license,source=record['source'])
            lib[kind].append(item)
            print(slot,id,m['nv'],m['tex'])
        except Exception as err:
            print('skip',id,err)
            for path in out.glob(id+'[._]*'):path.unlink()
library.write_text(json.dumps(lib,separators=(',',':')))
