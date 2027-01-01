"""Independent 1 m route check and complete decode / reproducibility check."""
from pathlib import Path
import sys,base64,json,io
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
import numpy as np
from scipy.ndimage import label
from render import groundtile,OUT,D,PROOF,tex,read,SRC,catalog
from build import encode
import hashlib
def check(i):
 p=OUT/'tiles'/('%03d.webp'%i)
 with Image.open(p) as im:
  assert im.size==(1024,1024) and im.format=='WEBP'
  im.load()
 if '--bake' in sys.argv:
  assert encode(i)==p.read_bytes(),('mismatch',i)
 return p.stat().st_size
def audit():

 p=json.loads((OUT/'layout.json').read_text('utf8'))
 js=json.loads((OUT/'world.js').read_text('utf8')[12:-1])
 v=json.loads((PROOF/'chrome.json').read_text('utf8'))
 points=[[n,m,x,y,('island' if i==8 else 'mainland')] for i,(n,sites) in enumerate(p['zones']) for m,x,y in sites]
 assert v['native']==[32,32] and v['sitesTested']==len(points)==36 and not any(v['events'].values())
 assert js['objects']==read(SRC/'placement.json')
 for k in p.keys()-{'ridges'}:assert js[k]==p[k],k
 for file in {c['file'] for c in catalog.values()}:
  original=SRC/'library'/file
  assert hashlib.sha256(original.read_bytes()).hexdigest()==next(c['source_sha256'] for c in catalog.values() if c['file']==file),file
 sheet=Image.open(OUT/'plants.png').convert('RGBA')
 for k,(x,y,w,h) in js['rects'].items():
  assert tex(k).size==(w,h)
  assert sheet.crop((x,y,x+w,y+h)).tobytes()==tex(k).tobytes(),k
 for k in catalog:tex(k)
 src=read(PROOF/'provenance.json')
 assert src['checked']==len(catalog) and src['mismatches']==[]
 assert set(js['rects'])=={o[0] for o in js['objects']}
 assert not any(fn in (D/'atlas.js').read_text('utf8') for fn in ['g.ellipse(', 'fillStyle=t===1','world_map_01d_relief'])
 grid=np.load(OUT/'terrain.npz',allow_pickle=False)
 cells=grid['cells']
 assert cells.shape==(576,960) and cells.tobytes()==base64.b64decode(js['cells'])
 assert js['size']==[960,576] and js['tile']==32 and js['chunk']==32
 g=grid['ground']
 assert g.shape==(2304,3840)
 assert grid['shelf_cm'].shape==g.shape
 dry=np.count_nonzero((g!=8)&(g!=9))
 cliffs=np.count_nonzero(g==10)
 blocked=np.unpackbits(grid['solid'],axis=1,bitorder='little')
 assert np.array_equal(blocked.reshape(576,4,960,4).any(axis=(1,3)),(cells&64)>0)
 L,n=label((cells&64)==0)
 main=L[260,569];island=L[421,123]
 assert main and island and main!=island
 def whole(rect,component=main):
  x,y,r,b=rect;assert 0<=x<r<=960 and 0<=y<b<=576
  assert (L[y:b,x:r]==component).all(),rect
 for z,name,x,y,c in points:
  assert L[y,x]==(island if c=='island' else main),name
 for l,t,r,b,kind,name in p['bridges']:
  whole((l,t-1,r,b+1) if kind=='south' else (l-1,t,r+1,b))
 for l,t,r,b in p['gates']:whole((l,t-1,r,b+1))
 for rec in p['piers']:whole(rec,island if rec[0]<200 else main)
 for name,*rec in p['lots']:whole(rec)
 whole(p['farm']);assert np.all(cells[199:295,235:363]==3)
 assert len(p['gates'])==13 and len(p['ridges'])==24 and len(p['falls'])==2
 assert len(js['zones'])==9 and len(p['lots'])==29
 assert len(tuple((OUT/'tiles').glob('*.webp')))==540
 for f in PROOF.glob('*.png'):
  with Image.open(f) as pic:
   pic.verify()
   assert pic.width>pic.height
 with ProcessPoolExecutor(5) as pool:
  total=sum(pool.map(check,range(540)))
 report=dict(verified_crops=len(catalog),sources=src["sources"],sprite_rects=len(js["rects"]),objects=len(js["objects"]),width_m=960,height_m=576,px_per_m=32,landmarks=36,mainland=33,island=3,
   connectivity='4-neighbour 1m squares, any obstacle blocks a square',stairs=len(p['gates']),shelves=len(p['ridges']),waterfalls=len(p['falls']),bridges=len(p['bridges']),
   dry_samples=int(dry),wall_samples=int(cliffs),wall_percent=round(cliffs*100/dry,3),
   reserved=29,farm=12288,verified_tiles=540,bytes=total,identical_rebake='--bake' in sys.argv)
 if '--read-only' in sys.argv:
  report['identical_rebake']=None
  print('Read-only check. No new bake. See proof/check.json for the last full build.')
 else:
  (PROOF/'check.json').write_text(json.dumps(report,indent=2),'utf8')
 print(report)
if __name__=='__main__':audit()