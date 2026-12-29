"""Package the game, sources and current evidence without historic film drafts."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
root=Path(__file__).resolve().parents[1]
out=root/'proof'
def read(name):
    return json.loads((out/name).read_text(encoding='utf-8-sig'))
sha=hashlib.sha256((root/'index.html').read_bytes()).hexdigest()
assert sha==read('checks.json')['sha256']==read('benchmark.json')['results'][1]['sha256']
assert sha==read('preservation.json')['currentIndex'].lower()
assert not read('preservation.json')['artChanged'] and not read('preservation.json')['r8Changed']
tour=read('checks.json') if 'live' in read('checks.json') else read('live.json')
assert tour['sha256']==sha and tour['live']['completed']
assert not any(read('play.json')[k] for k in ['hidden','pierced','bodyHits'])
assert read('entry.json')['blockedByWorld']==0 and read('play.json')['occluded']>0
assert len(read('review.json')['pairs'])==12
assert all(not any(read(f'stage_{k}.json')[j] for j in ('hidden','pierced','bodyHits')) for k in range(1,7))
report_files=[f for f in out.glob('*.json') if f.name!='preview.json']
captures=[*out.glob('view_*Final.png'),*out.glob('view_*Dial.png'),*out.glob('view_day[0-9].png'),*out.glob('before/view_*.png')]
assert len(captures)==34
includes=[*(out/'fade').glob('*.png'),out/'fade'/'compare.html',root/'index.html',root/'HANDOFF.md',*report_files,*captures]
for folder in ('src','assets','scripts','vendor'):
    includes.extend(f for f in (root/folder).rglob('*') if f.is_file() and '__pycache__' not in f.parts)
includes.extend(out/name for name in ['R9_Duyet.html','R9_HoanThien.mp4','R9_Truoc_Sau.jpg','R9_Film_QA.jpg',
    'E.png','Greet.png','mobile.png','r8.sha256','view_map.png','view_dusk.png','view_night.png'])
target=root.parent/'Exports'/'BachNgocKinh_R9_MoNhanVat.zip'
target.parent.mkdir(exist_ok=True)
with ZipFile(target,'w') as z:
    for f in sorted(includes):
        z.write(f,root.name+'/'+f.relative_to(root).as_posix(),compress_type=ZIP_STORED if f.suffix in ('.png','.mp4','.jpg') else ZIP_DEFLATED)
with ZipFile(target) as z:
    assert z.testzip() is None
    assert hashlib.sha256(z.read(root.name+'/index.html')).hexdigest()==sha
    assert len(z.namelist())==len(set(z.namelist()))
    print('Verified',len(z.namelist()),target.name,target.stat().st_size)
