#!/usr/bin/env python3
"""Append a validated, original authoring pack; no repo/runtime edits."""
from pathlib import Path, PurePosixPath
import argparse, hashlib, json, re, struct, zipfile, tempfile
root=Path(__file__).resolve().parent
p=argparse.ArgumentParser()
p.add_argument('source',type=Path)
p.add_argument('id')
p.add_argument('description')
p.add_argument('validation')
p.add_argument('--provenance',default='Original n0ise CLI models; see pack notices')
a=p.parse_args()
assert re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',a.id),'bad pack ID'
catpath=root/'catalog.json'; catalog=json.loads(catpath.read_text())
assert not any(x['id']==a.id for x in catalog['packs']),'duplicate pack ID'
seen={g['sha256'] for x in catalog['packs'] for g in x['glbs']}
dest=root/'packs'/(a.id+'.zip')
assert not dest.exists(),'destination exists'
hash_=lambda x:hashlib.sha256(x).hexdigest()
allowed={'.md','.json','.pipe','.png','.glb','.svg','.jpg','.jpeg','.py','.mjs','.txt','.psv'}
drop={'.log','.err','.stderr'}
files=[]; models=[]
with zipfile.ZipFile(a.source) as src:
    assert src.testzip() is None
    for name in src.namelist():
        if name.endswith('/'): continue
        path=PurePosixPath(name)
        assert not path.is_absolute() and '..' not in path.parts and '\\' not in name,name
        ext=path.suffix.lower()
        if ext in drop: continue
        assert ext in allowed,f'check rights/content and allowed format: {name}'
        assert not re.search(r'(?i)(?:^|/)(?:photos?|external-references?|reference-photos?)/',name),name
        data=src.read(name)
        if ext in {'.md','.json','.py','.mjs','.txt','.psv','.pipe','.svg'}:
            data=re.sub(rb'/workspace/scratch/[0-9a-f]+',b'<workspace>',data)
            assert not re.search(rb'libfile_[0-9a-f]+|Sentinel_[0-9a-f]+|[A-Za-z0-9._+-]+@icloud\.com',data),name
        if ext=='.glb':
            assert data[:4]==b'glTF' and struct.unpack_from('<I',data,4)[0]==2 and struct.unpack_from('<I',data,8)[0]==len(data), name
            h=hash_(data)
            assert h not in seen,f'duplicate mesh in catalog: {name}'
            seen.add(h); models.append(dict(member=name,sha256=h,bytes=len(data),status='candidate-not-integrated'))
        files.append((name,data))
assert models,'pack has no GLB output'
with tempfile.NamedTemporaryFile(dir=dest.parent,suffix='.zip',delete=False) as tmp:
    temporary=Path(tmp.name)
try:
    with zipfile.ZipFile(temporary,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=7) as out:
        for n,b in sorted(files):
            meta=zipfile.ZipInfo(n,date_time=(2026,12,24,0,0,0)); meta.compress_type=zipfile.ZIP_DEFLATED
            out.writestr(meta,b,compresslevel=7)
    with zipfile.ZipFile(temporary) as z: assert z.testzip() is None
    temporary.replace(dest)
finally: temporary.unlink(missing_ok=True)
entry=dict(id=a.id,file='packs/'+dest.name,source=a.source.name,description=a.description,validation=a.validation,provenance=a.provenance,bytes=dest.stat().st_size,sha256=hash_(dest.read_bytes()),files=len(files),glbCount=len(models),glbs=models,runtimeIntegrated=False)
catalog['packs'].append(entry); catalog['glbTotal']=sum(x['glbCount'] for x in catalog['packs'])
catpath.write_text(json.dumps(catalog,indent=2)+'\n')
readme=root/'README.md'
s=readme.read_text()
s=s.replace('\n[Catalog]',f"| [{a.id}]({entry['file']}) | {a.description} | {len(models)} |\n\n[Catalog]",1)
s=re.sub(r'The total of \d+ distinct GLB outputs',f"The total of {catalog['glbTotal']} distinct GLB outputs",s)
readme.write_text(s)
print(dest,entry['bytes'],'bytes',len(models),'GLB outputs',entry['sha256'])
