"""Read only the supplied Harvest library. Validate the complete source PNG before slicing.
No texture from the earlier render is accepted. Names in rects have zero-based IDs.
"""
from pathlib import Path
import hashlib, json, re, plistlib, shutil
from functools import lru_cache
import numpy as np
from PIL import Image
D=Path(__file__).resolve().parents[1]
LIB=D/'source'/'library'
OUT=D/'source'/'native';OUT.mkdir(exist_ok=True)
DATA=D/'data';DATA.mkdir(exist_ok=True)
def sha(buf):return hashlib.sha256(buf).hexdigest()
def load(p):return json.loads(p.read_text('utf8'))
def write(p,o):p.write_text(json.dumps(o,ensure_ascii=False,indent=1),'utf8')
a=load(LIB/'assets.json'); paths=list(a); frames=load(LIB/'frames.json')
catalog={}
@lru_cache(None)
def src(i):
 p=LIB/paths[i];key,w,h,digest=a[paths[i]]
 assert sha(p.read_bytes())==digest,p
 img=Image.open(p).convert('RGBA')
 assert img.size==(w,h)
 return img
def take(name,i,rect=None,rotate=False,part=None,group=''):
 im=src(i)
 bounds=rect or (0,0,*im.size)
 x,y,u,v=bounds
 assert 0<=x<u<=im.width and 0<=y<v<=im.height
 strip=im.crop(bounds)
 if rotate:strip=strip.transpose(Image.Transpose.ROTATE_90)
 # Leave partially transparent pixels as supplied. No tint or remapping.
 file=OUT/(name+'.png')
 strip.save(file)
 origin=np.asarray(im)[y:v,x:u]
 if rotate:origin=np.rot90(origin)
 assert np.array_equal(np.asarray(Image.open(file)),origin)
 catalog[name]=dict(id=i,file=paths[i],source_sha256=a[paths[i]][3],source_rect=bounds,
                    unpack_ccw=bool(rotate),frame=part,role=group,rgba_sha256=sha(strip.tobytes()),png_sha256=sha(file.read_bytes()))
def frame(name,i,index,group):
 p=(LIB/paths[i]).with_suffix('.plist')
 key,m=sorted(plistlib.loads(p.read_bytes())['frames'].items())[index]
 x,y,w,h=map(int,re.findall(r'\d+',m['frame']))
 if m['rotated']:w,h=h,w
 take(name,i,[x,y,x+w,y+h],m['rotated'],key,group)
def sprite(name):
 if name.startswith('t'):take(name,int(name[1:]),group='Cây, đá và tiểu cảnh')
 elif '_' in name:frame(name,*map(int,name.split('_')),'Vật thể trên nước')
 else:
  p,n,(x,y,w,h),rot,_,_=frames[int(name)]
  if rot:w,h=h,w
  take(name,paths.index(p),[x,y,x+w,y+h],rot,n,'Cây và chi tiết mặt đất')
def terrain():
 for role,rows in [
 ('Cỏ và đất',[
 ('lawn',3747,800,210,1100,430),('meadow',1431,50,88,270,228),('trail',1431,380,93,460,153),
 ('field',4142,610,775,1050,915),('trailLip',1431,310,85,366,157),
 ('fieldLip',4233,441,452,513,476)]),
 ('Bãi cát và biển',[
 ('shore',3242,800,210,1040,350),('foam',4142,800,1150,980,1214),
 ('openSea',3246,340,2,1040,242),('reef',3246,713,285,827,424)]),
 ('Sông và đầm',[
 ('river',4558,208,134,328,214),('fallsUp',4233,878,56,962,171),('fallsLow',4233,825,217,975,336),
 ('bank',4233,455,867,551,891),('cutbank',4233,441,470,473,497),('wetland',4364,565,63,665,96),('mire',4474,60,322,120,362),
 ('mudrim',4474,32,290,102,326)]),
 ('Vách đá',[
 ('west',4201,790,40,890,105),('rim',3319,254,99,302,164),('ledge',4552,321,680,481,740),('ivy',4552,880,534,952,606),('scree',3747,222,394,422,467),
 ('vine',3747,397,394,453,467),('high',4169,152,54,194,122),('eastLip',4233,515,94,565,163),
 ('forestEdge',4201,795,34,875,109),('forestRock',3747,260,400,400,460)]),
 ('Cầu thang A11',[
 ('stairs1',4552,700,360,780,460),('stairs2',4552,700,520,780,620),('stairs3',4552,700,740,780,840)]),
 ('Đường đá và quảng trường',[
 ('square',3913,640,420,1300,820),('paving',3913,859,388,981,439),
 ('platform',4552,580,180,900,340),
 ('temple',4552,618,190,818,250)]),
 ('Cầu và cầu tàu',[
 ('pier',3574,5,1,59,58),('wood',3045,0,0,174,96),('logs',4519,0,0,72,72)])]:
  for name,k,*bounds in rows:take(name,k,bounds,group=role)
 for name,k in [('lakeRipples',50),('seaRipples',98),('bogRipples',62),('waterline',138)]:
  take(name,k,group='Mặt nước và mép bờ')
 for name,k,role in [('span',661,'Cầu đá'),('boards',664,'Cầu gỗ'),('float',753,'Cầu tàu')]:
  frame(name,k,0,role)
def main():
 items=load(D/'source/placement.json')
 for n in sorted(set(o[0] for o in items)):sprite(n)
 terrain()
 write(D/'source'/'harvest.json',catalog)
 print(len(catalog),'slices verified from',len(set(i['file'] for i in catalog.values())),'harvest resources')
 for n in 'lawn meadow trail field shore openSea reef river wetland mire paving temple'.split():
  im=Image.open(OUT/(n+'.png'))
  if im.getextrema()[-1][0]<255:print('alpha',n,im.getextrema()[-1])
if __name__=='__main__':main()
