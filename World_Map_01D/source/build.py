from render import *
from concurrent.futures import ProcessPoolExecutor
import time,io,base64
def encode(i):
 f=io.BytesIO()
 tile=groundtile(i)
 tile.save(f,'WEBP',lossless=True,method=2)
 return f.getvalue()
def bake(i):
 file=OUT/'tiles'/('%03d.webp'%i)
 dat=encode(i)
 if '--verify' in sys.argv:
  assert dat==file.read_bytes(),i
  with Image.open(file) as im:
   im.load();assert im.size==(1024,1024)
 else:
  file.write_bytes(dat)
  with Image.open(file) as im:im.resize((128,128),Image.Resampling.BOX).save(Q/('%03d.png'%i))
 return len(dat)
def init():
 # Strictly copy all RGBA bytes including original transparency and tree shadows.
 obj=read(SRC/'placement.json')
 rects={};bank=Image.new('RGBA',(1024,2048));x=y=1;height=0
 for k in sorted(set(o[0] for o in obj)):
  a=tex(k)
  if x+a.width>=1024:x=1;y+=height+2;height=0
  rects[k]=[x,y,*a.size]
  bank.paste(a,(x,y));x+=a.width+2;height=max(height,a.height)
 bank=bank.crop((0,0,1024,y+height+1))
 bank.save(OUT/'plants.png')
 pack={k:v for k,v in plan.items() if k!='ridges'}
 cells=np.load(OUT/'terrain.npz')['cells']
 pack.update(size=[960,576],tile=32,chunk=32,objects=obj,rects=rects,cells=base64.b64encode(cells.tobytes()).decode())
 (OUT/'world.js').write_text('const WORLD='+json.dumps(pack,ensure_ascii=False,separators=(',',':'))+';','utf8')
 return obj
def overview():
 obj=init()
 ground=Image.new('RGB',(3840,2304))
 for i in range(540):
  ground.paste(Image.open(Q/('%03d.png'%i)),(i%30*128,i//30*128))
 ground.save(OUT/'ground.webp',lossless=True,method=2)
 @lru_cache(5000)
 def icon(k,w,h,flip):
  a=tex(k)
  if flip:a=a.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
  return a.resize((w,h),Image.Resampling.BOX)
 for k,x,y,w,t,r,flip in sorted(obj,key=lambda o:(o[2],o[1])):
  native=tex(k)
  wi=round(4*w);hi=max(1,round(4*w*native.height/native.width))
  card=icon(k,wi,hi,flip)
  left=round(x*4)-round(wi/2)
  top=round(y*4)-round(hi*(.93 if t==1 else .6 if t==3 else .88))
  ground.paste(card,(left,top),card)
 ground.save(OUT/'world.webp',lossless=True,method=2)
 ground.save(PROOF/'01D_Toan_canh.png',compress_level=2)
if __name__=='__main__':
 begin=time.time()
 if not (Q/'zones.npz').is_file():
  raise SystemExit('Run python -B source/geometry.py before baking the map.')
 ids=[int(i) for i in sys.argv[1:] if i.isdigit()] or range(540)
 if '--overview' not in sys.argv:
  with ProcessPoolExecutor(7) as pool:
   total=0
   for i,n in enumerate(pool.map(bake,ids)):
    total+=n
    if i%90==0:print(i,round(time.time()-begin,2),flush=True)
  print(len(ids),total,round(time.time()-begin,2))
 if '--verify' not in sys.argv and '--partial' not in sys.argv:overview()
