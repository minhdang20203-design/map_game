"""01D Harvest. The terrain pass selects texels. Only UI, masks and coordinates are computed."""
from pathlib import Path
from functools import lru_cache
import hashlib,json,sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
D=Path(__file__).resolve().parents[1]
SRC=D/'source'
OUT=D/'data'
Q=D/'qa'
PROOF=D/'proof'
for p in (OUT/'tiles',Q,PROOF):p.mkdir(exist_ok=True,parents=True)
def read(p):return json.loads(p.read_text('utf8'))
catalog=read(SRC/'harvest.json')
plan=read(OUT/'layout.json')
NN=Image.Resampling.NEAREST
C,S=32,16
@lru_cache(None)
def tex(k):
 a=catalog[k];file=SRC/'native'/(k+'.png')
 assert hashlib.sha256(file.read_bytes()).hexdigest()==a['png_sha256']
 im=Image.open(file).convert('RGBA')
 assert hashlib.sha256(im.tobytes()).hexdigest()==a['rgba_sha256']
 return im
@lru_cache(None)
def arr(k):return np.asarray(tex(k))
@lru_cache(None)
def maps():
 z=dict(np.load(Q/'zones.npz',allow_pickle=False))
 m=np.load(OUT/'terrain.npz',allow_pickle=False)
 z.update(ground=m['ground'],shore=m['shore_cm'].astype('f')*.01)
 return z
def panel(ix,iy):
 # Interpolation is confined to world-space distances. All RGB samples come from native art.
 x=ix*32;y=iy*32
 maps0=maps(); R=4; n=C*S
 yy,xx=np.mgrid[:n,:n].astype('int32')
 X=xx+x*S;Y=yy+y*S
 uv=((yy+.5).astype('f')/4+y*4-.5,(xx+.5).astype('f')/4+x*4-.5)
 def sample(k):return map_coordinates(maps0[k],uv,order=1,mode='nearest')
 def cells(k):return maps0[k][Y//4,X//4]
 def tile(k):
  a=arr(k);h,w=a.shape[:2]
  assert a[...,3].min()==255,k
  return a[Y%h,X%w,:3]
 def paste_tile(k,which):
  if which.any():base[which]=tile(k)[which]
 def trim(k,sel,z,along=None):
  if not sel.any():return
  a=arr(k);h,w=a.shape[:2]
  xp=(along if along is not None else X+Y)[sel]%w
  yp=np.clip(z[sel].astype('i'),0,h-1)
  ab=a[yp,xp]
  use=ab[:,3]==255
  temp=base[sel];temp[use]=ab[use,:3];base[sel]=temp
 d=sample('shore');wet=d<0
 sand=sample('sand')
 zone=cells('ground')
 salt=cells('sea')
 swamp=sample('swamp')>.49
 base=tile('openSea')
 if wet.any():
  paste_tile('river',wet&~salt)
  # The sea transition is a contiguous band cut from the beach water sheet.
  near=wet&salt&(d>-10)
  if near.any():
   lane=arr('reef');dx=X[near]+Y[near]
   span=lane.shape[1];a=dx%(2*span)
   b=np.minimum(a,2*span-a-1)
   base[near]=lane[np.clip((131+d[near]*13.1).astype('i'),0,138),b,:3]
  paste_tile('mire',(zone==9)|(swamp&wet))
  for key,on in [('seaRipples',salt&wet&~swamp),('lakeRipples',~salt&wet&~swamp),('bogRipples',wet&swamp)]:
   if not on.any():continue
   # The frame opacity is encoded in the Harvest PNG itself.
   rip=arr(key);rh,rw=rip.shape[:2]
   vals=rip[(Y[on]//2)%rh,(X[on]//2)%rw].astype('uint16')
   op=vals[:,3:4]
   base[on]=(vals[:,:3]*op+base[on].astype('uint16')*(255-op)+127)//255
 if d.max() > -7:
  land=~wet
  # Three separate Harvest grass and earth surfaces. Retain the irregular edge supplied in the farm sheet.
  paste_tile('lawn',land)
  paste_tile('meadow',land&((Y>325*S)|((X<370*S)&(Y<175*S))))
  paste_tile('wetland',swamp&land)
  way=sample('way')
  field=sample('fieldedge')
  # Underlying harvest grass/soil border. Source rows are taken around the real change of material.
  a=arr('trailLip');edge=np.argmax(a[:,:,0]>a[:,:,1],axis=1)
  near=(np.abs(way)<.76)&land
  paste_tile('trail',(way>0)&land)
  if near.any():
   along=(X[near]+Y[near])%len(edge)
   base[near]=a[along,np.clip((way[near]*S).astype('i')+edge[along],0,a.shape[1]-1),:3]
  paste_tile('field',(field>.16)&land)
  trim('fieldLip',(abs(field)<.59)&land,10-field*S)
  paste_tile('shore',(sand>0)&land)
  # Stone promenade and reserved ground. The plaza itself is taken as a whole panel.
  st=sample('stone')
  paste_tile('paving',(st>0)&land)
  paste_tile('trail',zone==6)
  paste_tile('temple',(zone==6)&(X>=790*S)&(Y>150*S)&(Y<273*S))
  if wet.any() or d.min()<2.25:
   # Source coastline and water pixels run along the same edges as the collision grid.
   normal_y=sample('aspect')
   isbeach=(sand> -1.7)&~swamp
   along=np.where(abs(normal_y)>.53,X,Y)
   strip=(abs(d)<2.9)&isbeach
   if strip.any():
    foam=arr('foam');t=np.argmax(foam[:,:,3]<255,axis=0)
    t[t==0]=foam.shape[0]-1
    sy=t[along%len(t)]-d*S
    trim('foam',strip&(d>-.1),sy,along)
   trim('mudrim',swamp&(abs(d)<.95),16-d*S,along)
   bank=(~isbeach)&~swamp
   # The bank projects down the seaward face. Keep the edge contiguous around bends.
   front=np.clip(-normal_y*1.45,0,1)
   east=np.clip((X/S-676)/20,0,1)*np.clip((386-Y/S)/32,0,1)
   depth=.40+front*(.55+1.52*east)
   vout=np.maximum(0,-d)/depth
   trim('bank',bank&(d>=0)&(d<.68),12+d*16,along)
   trim('cutbank',bank&(d<.08)&(vout<=1),8+vout*13,along)
   trim('forestRock',bank&(east>0)&(vout<=1)&(d<.08),2+vout*57,along)
   trim('waterline',bank&(east==0)&(front>.35)&(vout<=1.34)&(d<.08),vout*14,along)
 out=Image.fromarray(base)
 def pos(l,t):return round((l-x)*S),round((t-y)*S)
 def hit(l,t,r,b):return l<x+C and r>x and b>y and t<y+C
 def stamp(im,l,t,r,b):
  if not hit(l,t,r,b):return
  u,v=pos(l,t);j,k=pos(r,b)
  stamp0=im.resize((j-u,k-v),NN)
  if stamp0.mode=='RGBA':out.paste(stamp0,(u,v),stamp0)
  else:out.paste(stamp0,(u,v))
 # Native town square and ceremonial platform form the floor only.
 stamp(tex('square'),525,216,616,267)
 stamp(tex('platform'),781,160,837,192)
 # Align strips of intact cliff to the 01D survey. Stair openings stay on the integer grid.
 for idx,(l,r,h,rows,gates,kind) in enumerate(plan['ridges']):
  if not hit(l,min(rows)/4,r,max(rows)/4+h):continue
  lo=max(x,l);hi=min(x+C,r)
  c=np.arange(lo*S,hi*S)
  # Preserve the straight stone courses where the survey contains tiny sub-cell notches.
  from scipy.ndimage import gaussian_filter1d
  crest=gaussian_filter1d(np.asarray(rows,dtype='f')*.25,3.7)
  crest=np.interp((c-l*S)/4,np.arange(len(rows)),crest)
  rel=(np.arange(y*S,(y+C)*S)[:,None]+.5)/S-crest
  u=np.where(rel>=0,rel,0)
  # Alternate real 20px seams and vine panels, preserving the native tops, moss and feet.
  g=zone[:,(lo-x)*S:(hi-x)*S]
  keep=(g==10)&(rel>-2.1)&(rel<h+2.1)
  if not keep.any():continue
  frag=np.asarray(out)[:,(lo-x)*S:(hi-x)*S].copy()
  a=wall(idx,kind,h,r-l)
  sx=c-l*S;sy=np.clip((u*S).astype('i'),0,a.shape[0]-1)
  selected=a[sy,sx]
  frag[keep]=selected[keep,:3]
  # Intact end caps from the path to the beach, including the original side plane and toe.
  cap=tex('rim');cw=round(h*S*.61)
  for left,border in [(True,l),(False,r)]:
   if idx in [17,18] and border==78:continue
   edge0=border*S if left else border*S-cw
   ii=c-edge0
   inrange=(ii>=0)&(ii<cw)
   if not inrange.any():continue
   end=np.asarray(cap.resize((cw,h*S),NN))
   if left:end=end[:,::-1]
   use=keep&inrange[None,:]
   frag[use]=end[sy,np.clip(ii,0,cw-1)][use,:3]
  out.paste(Image.fromarray(frag),((lo-x)*S,0))
 for i,(l,t,r,b) in enumerate(plan['gates']):
  stair=('stairs1','stairs2','stairs3')[i%3]
  stamp(tex(stair),l,t,r,b)
 for x0,y0,w,h in plan['falls']:
  cx=round(x0*960/1619);top=round(y0*576/971)
  if not hit(cx-13,top-3,cx+13,top+h+6):continue
  # Trim the sides sticking out into the pool, preserving the original waterfall and lip.
  up=x0==406
  source=tex('fallsUp' if up else 'fallsLow')
  c0=source.width
  tcut=[(0,77),(15,76),(23,71),(44,67),(64,65),(76,63),(94,69),(101,75),(114,73)] if up else [(0,8),(44,0),(62,1),(79,11),(88,16),(100,23),(117,25)]
  curve=np.interp(np.arange(source.height),*zip(*tcut))
  region=np.arange(c0)[None,:]<curve[:,None]
  layer=np.asarray(source).copy()
  layer[(~region if up else region),3]=0
  if up:
   stamp(Image.fromarray(layer),cx-9,top-2,cx+9,top+h+2)
   stamp(tex('745_0'),cx+5.2,top+h-2,cx+9.1,top+h+.95)
  else:
   stamp(Image.fromarray(layer),cx-12,top-1,cx+12,top+h+3)
   stamp(tex('741_0'),cx-12.2,top+h-2.8,cx-8.1,top+h+1.2)
 for l,t,r,b,kind,name in plan['bridges']:
  if not hit(l-2,t-3,r+2,b+5):continue
  if kind=='stone':
   count=round((r-l)/15)
   for j in range(count):
    l0=l+(r-l)*j/count;r0=l+(r-l)*(j+1)/count
    stamp(tex('span'),l0-.76,t-2.7,r0+.76,b+5)
  elif kind=='south':stamp(tex('boards').transpose(Image.Transpose.ROTATE_270),l-.4,t,r+.4,b)
  elif name=='Vườn phía bắc':stamp(tex('logs'),l-.65,t-1.1,r+.65,b+1)
  else:stamp(tex('wood'),l-.45,t-1.2,r+.45,b+1.5)
 for l,t,r,b in plan['piers']:
  if not hit(l,t,r,b+1):continue
  nx=max(1,round((r-l)/6));ny=max(1,round((b-t)/6))
  for j in range(ny):
   for i in range(nx):
    p=l+(r-l)*i/nx;q=t+(b-t)*j/ny
    pr=l+(r-l)*(i+1)/nx;pb=t+(b-t)*(j+1)/ny
    stamp(tex('pier').crop((1,0,54,57)),p,q,pr,pb)
    if j==ny-1:stamp(tex('float').crop((5,1,64,68)),p,q,pr,pb+.68)
 # Crops in the four southern plots are native harvest clumps.
 for idx,(aa,bb,cc,dd) in enumerate([(682,646,758,674),(795,663,834,691),(813,698,881,727),(818,736,894,764)]):
  l,t,r,b=round(aa*960/1619),round(bb*576/971),round(cc*960/1619),round(dd*576/971)
  if not hit(l,t-1,r,b):continue
  stamp(tex('field'),l,t,r,b)
  for j in range(t+1,b-1,2):
   for i in range(l+1,r-1,2):
    stamp(tex('1358' if idx!=1 else '1359'),i-.48,j-.75,i+1.22,j+1.46)
 return out
@lru_cache(None)
def wall(idx,kind,h,length):
 seq=['scree','vine','ledge','forestEdge','ivy','scree','high','scree','eastLip','forestRock']
 if kind=='slate':seq=['west','scree','high','west','ledge','vine','forestRock','forestEdge']
 elif kind=='temple':seq=['forestEdge','ledge','ivy','ledge']
 strips=[];total=0;j=idx*3
 rows={'west':(0,65),'scree':(5,70),'ledge':(0,60),'vine':(5,70),'forestEdge':(5,71),'ivy':(5,69),'high':(5,68),'eastLip':(5,69),'forestRock':(0,60)}
 while total<length*S:
  k=seq[j%len(seq)];top,bottom=rows[k];a=tex(k)
  strip=a.crop((0,top,a.width,bottom))
  sw=round(strip.width*(h*S/strip.height))
  if j%5 in (1,3):strip=strip.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
  strips.append(np.asarray(strip.resize((sw,h*S),NN)));total+=sw;j+=1
 return np.concatenate(strips,axis=1)
def groundtile(i):
 return panel(i%30,i//30).resize((1024,1024),NN)
