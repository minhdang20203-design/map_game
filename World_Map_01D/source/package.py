"""Build a portable local ZIP from the map directory, including only the runtime, inputs, reports and documentation."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import hashlib, json

root=Path(__file__).resolve().parents[1]
out=root/'dist'
out.mkdir(exist_ok=True)
dest=out/'World_Map_01D_Harvest.zip'
checks=json.loads((root/'proof/check.json').read_text('utf8'))
assert checks['verified_tiles']==540 and checks['identical_rebake']
assert not any(json.loads((root/'proof/chrome.json').read_text('utf8'))['events'].values())
files=[root/x for x in ('README.md','HANDOFF.md','TOA_DO.md','requirements.txt','rebuild.py','index.html','duyet.html','nguon.html','atlas.js','.gitignore','.gitattributes')]
for folder in ('data','proof','source'):
    files.extend(sorted(p for p in (root/folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.name not in ('zones.npz','Thumbs.db','.DS_Store') and p.suffix!='.pyc'))
with ZipFile(dest,'w') as z:
    for f in files:
        compressed=f.suffix.lower() in ('.png','.webp','.npz')
        z.write(f,'World_Map_01D/'+f.relative_to(root).as_posix(),ZIP_STORED if compressed else ZIP_DEFLATED)
with ZipFile(dest) as z:
    assert z.testzip() is None
    assert len([n for n in z.namelist() if '/data/tiles/' in n])==540
    assert len([n for n in z.namelist() if '/source/native/' in n])==107
    assert len([n for n in z.namelist() if '/source/library/' in n and n.endswith('.png')])==69
    assert all('World_Map_01D/'+s in z.namelist() for s in ['index.html','duyet.html','nguon.html','HANDOFF.md','data/world.js','proof/01D_9_vung.png','source/inputs/classes.npz','source/geometry.py'])
    print(dest.name,len(z.namelist()),dest.stat().st_size,'bytes OK')
with dest.open('rb') as f:
    digest=hashlib.file_digest(f,'sha256').hexdigest()
dest.with_suffix('.zip.sha256').write_text(f'{digest}  {dest.name}\n','ascii')
