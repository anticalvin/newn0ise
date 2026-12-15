"""Second wardrobe batch. Usage: python3 tools/pack-wardrobe2.py /dir/with/PACK.zip-and-PACK/folders
Same rules as pack-wardrobe.py: only CC0 / CC-BY assets whose file headers match the pack metadata; each is triangulated, fitted and repacked.
Trademarked characters and franchise costumes are skipped."""
from pathlib import Path
import hashlib,sys,runpy,json,re
source=Path(sys.argv[1])
pack=runpy.run_path('tools/pack-assets.py',run_name='wardrobe')['pack_proxy']
out=Path('assets/human/a');library=out.parent/'library.json'
lib=json.loads(library.read_text())
groups={'shirts02':'top','shirts03':'top','pants02':'bottom','pants03':'bottom','skirts01':'bottom','suits01':'suit','suits02':'suit','gloves01':'gloves','hats02':'head',
        'shoes02':'shoes','shoes03':'shoes','glasses02':'glasses','hair01':'hair','hair03':'hair'}
SKIP=re.compile(r'maga|doc_ock|green_tomato|spider-gwen|deathnote|kill_bill|rei_ayanami|yoko_tsuno|galactic_warrior|culturalibre_hero|skull')
OUTER=re.compile(r'jacket|cardigan|lusekofta|robe|coat|hoodie|hooded')
OUTER_BOOT=re.compile(r'^$')
for key in ('hair','clothes'):
    lib[key]=[a for a in lib[key] if a.get('pack') not in groups]
n=0
for name,slot0 in groups.items():
    root=source/name
    meta=json.loads(next((root/'packs').glob('*.json')).read_text())
    sha=hashlib.sha256((source/(name+'.zip')).read_bytes()).hexdigest()
    for mc in sorted(root.glob('*/*/*.mhclo')):
        d=mc.parent;id=d.name
        if id not in meta or SKIP.search(id):continue
        record=meta[id];license=record['license']
        norm=lambda s:re.sub(r'CCBY[0-9.]*$','CCBY',re.sub(r'[-_ ]','',s.upper()))
        if norm(license) not in ('CC0','CCBY'):continue
        headers=[norm(x) for f in [mc,*d.glob('*.obj'),*d.glob('*.mhmat')] for x in re.findall(r'(?im)^#\s*license:?\s+(.+)',f.read_text(errors='ignore'))]
        if mc.read_text().startswith("# Cortu Johnstone - CC0"):headers.append("CC0")
        if not headers or not set(headers)<={'CC0','CCBY'}:continue
        if 'CCBY' in headers or norm(license)=='CCBY':license='CC-BY'
        slot='outer' if slot0=='top' and OUTER.search(id) else slot0
        kind='hair' if slot=='hair' else 'clothes'
        if not list(d.glob('*.thumb')):continue
        try:
            item=pack(kind,str(d.parent),id,mc.name,1024,grey=slot=='hair')
            path=out/(id+'.json');m=json.loads(path.read_text())
            if not (out/(id+'_t.webp')).exists() or m['nv']>=65536:raise ValueError('bounds')
            if slot in ['glasses','head','shoes','gloves']:m['inflate']=0
            if slot=='glasses':m['del']=[]
            if slot=='hair':m['cull']=False
            path.write_text(json.dumps(m,separators=(',',':')))
            item.update(kind=kind,slot=slot,pack=name,sha256=sha,author=record['author'],license=license,source=record['source'])
            lib[kind].append(item);n+=1;print(slot,id,m['nv'],m['tex'])
        except Exception as err:
            print('skip',id,err)
            for p in out.glob(id+'[._]*'):p.unlink()
library.write_text(json.dumps(lib,separators=(',',':')))
print('added',n)
