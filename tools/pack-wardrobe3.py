"""Third wardrobe batch: dresses, skirts, workwear and hats. Usage: python3 -I tools/pack-wardrobe3.py /dir/with/PACK.zip [PACK ...]
Reads each pack straight from its zip, one asset at a time in a temporary folder. Same rules as the earlier batches: only CC0 / CC-BY assets whose file headers match the pack metadata.
Skipped: trademarked or franchise costumes, protected emblems (Red Cross), sacred or ceremonial dress worn as costume, swim and underwear, and assets that repeat one we have."""
from pathlib import Path
import hashlib,sys,runpy,json,re,zipfile,tempfile
KEEP={b'IHDR',b'PLTE',b'tRNS',b'IDAT',b'IEND',b'sRGB',b'gAMA'}
def plain_png(b):
    '''only the picture: some textures carry an editor history or colour profile that Pillow refuses to read'''
    if b[:8]!=b'\x89PNG\r\n\x1a\n':return b
    o=[b[:8]];i=8
    while i+12<=len(b):
        n=int.from_bytes(b[i:i+4],'big')+12
        if b[i+4:i+8] in KEEP:o.append(b[i:i+n])
        i+=n
    return b''.join(o)
here=Path(__file__).resolve().parent;source=Path(sys.argv[1]).resolve()
pack=runpy.run_path(str(here/'pack-assets.py'),run_name='wardrobe')['pack_proxy']
out=Path('assets/human/a');library=out.parent/'library.json';lib=json.loads(library.read_text())
groups={'dress01':'suit','dress02':'suit','dress03':'suit','skirts02':'bottom','suits03':'suit','hats03':'head','hats04':'head'}
SKIP=re.compile(r'baby_doll|dirty_lil_maid|brave_feathers|native_american|maria_skirt|mars_suit|skintight|short_bodysuit|triathlon|swim_cap|don_quixote|m1951|warrior_helmet|kz45|low_mini|apron|sarong|figure_skating|veil|uniform_jacket|fringe_hippy')
SLOT=[(re.compile(r'jacket|winter_coat'),'outer'),(re.compile(r'uniform_pants'),'bottom')]
DRESS=re.compile(r'dress|gown|qip|kimono|tunic')
norm=lambda s:re.sub(r'CCBY[0-9.]*$','CCBY',re.sub(r'[-_ ]|\(https?://creativecommons\.org/licenses/by/4\.0/\)','',s,flags=re.I).upper())
n=0
for name in sys.argv[2:] or groups:
    zp=source/(name+'.zip');sha=hashlib.sha256(zp.read_bytes()).hexdigest();z=zipfile.ZipFile(zp)
    lib['clothes']=[a for a in lib['clothes'] if a.get('pack')!=name]
    meta=json.loads(z.read(next(f for f in z.namelist() if f.startswith('packs/') and f.endswith('.json'))))
    for mc in sorted(f for f in z.namelist() if f.endswith('.mhclo')):
        folder=mc.rsplit('/',1)[0];id=folder.rsplit('/',1)[-1]
        if id not in meta or SKIP.search(id):continue
        record=meta[id];license=record['license']
        if norm(license) not in ('CC0','CCBY'):continue
        with tempfile.TemporaryDirectory() as tmp:
            d=Path(tmp)/id;d.mkdir()
            for f in z.infolist():
                base=f.filename.rsplit('/',1)[-1]
                if f.filename.rsplit('/',1)[0]==folder and base and not f.is_dir() and f.file_size<9e7:(d/base).write_bytes(plain_png(z.read(f)))
            headers=[norm(x) for f in [*d.glob('*.mhclo'),*d.glob('*.obj'),*d.glob('*.mhmat')] for x in re.findall(r'(?im)^#\s*license:?\s+(.+)',f.read_text(errors='ignore'))]
            if not headers or not set(headers)<={'CC0','CCBY'}:print('skip licence',id,set(headers));continue
            if 'CCBY' in headers or norm(license)=='CCBY':license='CC-BY'
            slot=next((s for r,s in SLOT if r.search(id)),groups[name])
            if not list(d.glob('*.thumb')):print('skip no thumb',id);continue
            try:
                item=pack('clothes',tmp,id,mc.rsplit('/',1)[-1],1024)
                path=out/(id+'.json');m=json.loads(path.read_text())
                if not (out/(id+'_t.webp')).exists() or m['nv']>=30000 or not m['tex']:raise ValueError('bounds %s %s'%(m['nv'],m['tex']))
                if slot=='head':m['inflate']=0
                path.write_text(json.dumps(m,separators=(',',':')))
                if slot=='suit' and DRESS.search(id):item['group']='dress'
                item.update(kind='clothes',slot=slot,pack=name,sha256=sha,author=record['author'],license=license,source=record['source'])
                lib['clothes'].append(item);n+=1;print(slot,id,m['nv'],m['tex'],sum(f.stat().st_size for f in out.glob(id+'[._]*'))//1024,'KB')
            except Exception as err:
                print('skip',id,err)
                for p in out.glob(id+'[._]*'):p.unlink()
library.write_text(json.dumps(lib,separators=(',',':')))
print('added',n)
