from plan import *
from pathlib import Path
import numpy as np,sys,random,json,math
from PIL import Image, ImageDraw
from scipy import ndimage as nd
D=Path(__file__).resolve().parents[1]
Q=D/'qa';OUT=D/'data'; PROOF=D/'proof'
for p in [Q,OUT,PROOF]:p.mkdir(exist_ok=True)
inputs=D/'source'/'inputs'
sys.path.insert(0,str(inputs))
import dong_co_09_1 as shore
R=4
N,M=W*R,H*R
def grid():return Image.new('L',(N,M))
def points(s):return [tuple(map(int,p.split(','))) for p in s.split()]
def raw(x,y):return round(x*N/1619),round(y*M/971)
def poly(im,s,on=1):ImageDraw.Draw(im).polygon([raw(*p) for p in points(s)],fill=on)
def oval(im,x,y,w,h,on=1):ImageDraw.Draw(im).ellipse([raw(x-w,y-h),raw(x+w,y+h)],fill=on)
def route(im,s,w,axis=True):
 d=ImageDraw.Draw(im);pts=[tuple(i*R for i in pt(*p)) if axis else raw(*p) for p in points(s)]
 d.line(pts,fill=1,width=int(w*R),joint='curve')
 for x,y in pts:
  rr=w*R/2;d.ellipse((x-rr,y-rr,x+rr-1,y+rr-1),fill=1)
def box(r):
 x,y,a,b=r;return np.s_[y*R:b*R,x*R:a*R]
def field(h=0):return np.full((M,N),h,dtype='uint8')
def noise(step,seed):
 g=np.random.default_rng(seed).uniform(-1,1,(round(H/step),round(W/step))).astype('f')
 return np.array(Image.fromarray(g).resize((N,M),Image.Resampling.BICUBIC))
def smooth(mask,rad):return nd.gaussian_filter(np.asarray(mask,'f'),rad*R)
def dist(mask):return nd.distance_transform_edt(mask).astype('f')/R
def sdf(m):
 a=dist(m)-dist(~m)
 return a-np.sign(a)*(.5/R)
def save(name,a):np.save(Q/(name+'.npy'),a)
def read(name):return np.load(Q/(name+'.npy'),mmap_mode='r')
def record(name,d): (Q/(name+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=1),'utf8')
def load(name):return json.loads((Q/(name+'.json')).read_text('utf8'))
def make():
 X=(np.arange(N,dtype='f')[None,:]+.5)/R;Y=(np.arange(M,dtype='f')[:,None]+.5)/R
 big=noise(18,255);med=noise(5,408);sm=noise(1.8,92)
 a=grid();poly(a,coast);poly(a,east);poly(a,island)
 for p in islets:oval(a,*p)
 # Sample *classes* from the original guide. RGB is never used to texture the ground.
 with np.load(inputs/'classes.npz',allow_pickle=False) as guide:
  def project(k):
   return np.asarray(Image.fromarray(guide[k].astype('uint8')).resize((N,M),0))>0
  blue=project('blue')
  high=project('high')
 land=smooth(a,1.35)>.52+med*.26+sm*.1
 sea=~land
 a=grid();poly(a,bog)
 marsh=smooth(a,4)>.46+med*.12
 swamp=smooth(marsh,6)
 a=grid()
 for p in pools:oval(a,*p)
 for s in channels:route(a,s,4,False)
 pond=smooth(a,1.15)>.46+med*.28+sm*.12
 a=grid()
 for w,s in rivers:route(a,s,w,False)
 streams=smooth(a,1.65)>.5+med*.17+sm*.11
 tr=grid();st=grid()
 for w,s in trails:route(tr,s,w)
 for w,s in roads:route(st,s,w)
 # Separately authored plazas with cut corners, garden beds and reserved lots.
 for r in [(885,365,1039,449),(1316,270,1411,324),(1310,341,1421,371),(1451,431,1518,474),(1515,215,1588,274)]:
  x,y,u,v=r
  ImageDraw.Draw(st).rounded_rectangle([raw(x,y),raw(u,v)],radius=4*R,fill=1)
 for x in [919,1002]:
  for y in [388,431]:oval(st,x,y,18,11,0)
 for args in [(960,411,25,26),(1367,309,16,16),(1547,240,18,17)]:oval(st,*args)
 for args in [(803,62,32,20),(1164,120,50,30),(1050,206,16,14),(915,161,31,29),(849,162,34,26),(677,332,39,24),(761,828,24,20),(199,707,38,21),(563,207,28,15)]:
  x,y,w,h=args
  if x in (803,1164,677):
   ImageDraw.Draw(tr).rounded_rectangle([raw(x-w+8,y-h+5),raw(x+w-8,y+h-5)],radius=6*R,fill=1)
 axes=np.asarray(tr)>0; paved=np.asarray(st)>0
 # Keep crossings in the bog on dry causeways. Preserve the island and the tidal channel.
 pond&=smooth(axes,1)<.17
 pond&=swamp>.42
 wet=sea|pond|streams
 # Hand-drawn profiles plus the shared shore undulations. Keep the core high and dry.
 water=smooth(wet,.49)>(.51+.35*shore.curves(X,Y,'river')+.03*sm)
 # Subdivide the outline into crags and coves according to the drawing.
 marine=(((Y>295)|(X>685))&~marsh)&(smooth(sea,9)>.07)
 border=marine&(smooth(sea,6)<.978)
 coastmask=smooth(blue,.48)>.5+sm*.09
 water[border]=coastmask[border]
 # Restore submerged ground beneath spans, piers and the skiff.
 for r in piers:
  sl=box(rect(*r)); water[sl]=wet[sl]
 for a0,b0,c0,d0 in [(1158,397,1325,427),(1194,256,1295,278),(730,910,790,962),(415,522,454,572)]:
  sl=box(rect(a0,b0,c0,d0));water[sl]=wet[sl]
 # Restrict the outer banks to the navigable channel and trace the individual tidal rocks.
 # The waterline in the painting is at the base of the wall.
 inlet=grid()
 for shape in [
  '1211,224 1223,211 1228,199 1246,199 1246,222 1237,233 1234,251 1211,251',
  '1251,184 1260,174 1277,179 1277,188 1264,195 1252,195',
  '1220,365 1241,362 1241,377 1262,382 1262,398 1223,398',
  '1249,430 1266,430 1267,443 1281,443 1281,469 1275,484 1244,484 1244,464 1250,457',
  '1290,437 1297,437 1297,446 1288,446',
  '1301,514 1315,514 1319,504 1332,504 1332,524 1320,530 1301,530',
  '1336,465 1352,465 1352,450 1382,450 1391,458 1391,477 1362,477 1362,492 1339,492',
  '1340,506 1349,506 1353,517 1341,517',
  '1294,228 1309,228 1309,217 1345,217 1345,274 1293,274',
  '1170,344 1197,344 1203,359 1212,363 1212,387 1183,401 1170,401'
 ]:poly(inlet,shape)
 cut=grid()
 for shape in [
  '1206,209 1250,176 1281,164 1294,191 1278,230 1278,265 1204,265',
  '1207,347 1261,343 1280,361 1280,399 1207,399',
  '1210,423 1290,423 1314,435 1340,435 1354,445 1391,448 1401,455 1401,477 1386,496 1359,503 1347,525 1320,536 1309,551 1275,551 1250,512 1213,502',
  '1290,227 1348,215 1351,257 1290,268'
 ]:poly(cut,shape)
 zone=np.asarray(cut)>0
 water[zone]=(smooth(inlet,.78)<.50+.125*med)[zone]
 # Open a continuous channel south of the bridge. Trim simulated image-edge slivers.
 fix=grid()
 poly(fix,'1212,422 1312,422 1319,429 1350,429 1356,440 1395,440 1400,451 1402,482 1386,494 1371,498 1358,509 1351,524 1338,533 1319,541 1307,560 1282,557 1242,512 1213,503')
 scope=grid()
 poly(scope,'1209,420 1325,420 1345,426 1392,426 1406,442 1406,485 1397,497 1370,507 1358,519 1351,534 1322,550 1306,566 1281,562 1242,516 1211,504')
 z=np.asarray(scope)>0
 z[:pt(0,424)[1]*R]=False
 water[z]=((smooth(fix,1.0)>.48+sm*.06)&(smooth(inlet,.8)<.52+med*.18))[z]
 # Keep the outlet and side channels visible between raised shorelines at overview scale.
 breach=grid()
 for trace,width in [('1268,496 1265,532 1270,546 1273,577 1274,603 1263,620',19),('1327,477 1322,495 1310,502 1291,520',7),('1393,463 1397,477 1373,493 1356,499 1343,511 1338,531 1313,540 1294,564',8)]:
  route(breach,trace,width,False)
 water|=(smooth(breach,1.14)>.5+.09*sm)
 # Reference coves beside the piers: leave the access neck, cut water through to the beach.
 for ab in [(690,883,784,945),(696,902,807,948),(740,889,796,915),(289,771,323,820)]:
  water[box(rect(*ab))]=True
 for u,v,w,h in falls:
  x,y=pt(u,v);water[box((x-w//2-1,y-1,x+w//2+2,y+h+1))]=True
 water[box(farm)]=False
 for ix,iy,w,h in falls:
  x,y=pt(ix,iy)
  a=grid()
  ImageDraw.Draw(a).ellipse(((x-8)*R,(y+h-5)*R,(x+8)*R,(y+h+5)*R),fill=1)
  water|=np.asarray(a)>0
 # Widen natural landings on freshwater banks only where a trail grazes them.
 bridge_area=field();bridges=[]
 for name,kind,x0,y0,width in spans:
  x,y=pt(x0,y0); hor=kind!='south'
  if hor:
   j=y*R;u=np.any(water[j-width*2:j+width*2],axis=0)
  else:
   j=x*R;u=np.any(water[:,j-width*2:j+width*2],axis=1)
  i=(x if hor else y)*R
  if not u[i]:print('dry',name,x,y)
  a=i;b=i
  # The two eastern bridges cross clusters of islets.
  while a>0 and u[a-1]:a-=1
  while b<len(u) and u[b]:b+=1
  a=a//R-1;b=math.ceil(b/R)+1
  if kind=='stone':
   a,b=pt(1162 if y0==415 else 1180,0)[0],pt(1329 if y0==415 else 1304,0)[0]
  l=width//2
  r=[a,y-l,b,y-l+width] if hor else [x-l,a,x-l+width,b]
  bridge_area[box(r)]=1
  bridges.append([*r,kind,name])
 # No ford/path laid across a river. Land approach protection extends slightly past the deck.
 deck=bridge_area>0
 for r in piers:bridge_area[box(rect(*r))]=2
 boards=bridge_area>0
 print('crossings',[(q[:4],q[4]) for q in bridges],flush=True)
 d=sdf(~water)
 nearcoast=smooth(sea,2)>.002
 sandy=(Y>475)|((X<339)&(Y>352))|((Y>266)&(X<155))|((Y>346)&(X<620))|((X>627)&(Y>343)&(X<717))
 islandZone=(Y>359)&(X<258)
 beach=(d<5.8+2.1*big+.85*med+islandZone*5.1)&sandy&nearcoast&(X<627)
 # Sandy low banks give way to broken basalt headlands.
 beach&=~(((X>174)&(X<457)&(Y<361))|((X>561)&(Y<399)))
 beach|=islandZone&(Y>437+17*big)&(d<15)
 beach&=~islandZone|((Y>391+med*15)|(d<3.6))
 beach&=~(((Y>342)&(Y<376)&(X<160))|((X<49)&(Y>370))|((X<58)&(Y>315))|((X>690)&(Y>200)))
 # Project the visible face from the nearest land to the north. A beach cannot
 # generate a second rock shelf one or two metres out to sea.
 row=np.arange(M,dtype=np.int16)[:,None]
 north=np.maximum.accumulate(np.where(water,-480,row),axis=0)
 head=(row-north).astype('f')/R
 backwater=beach[np.maximum(north,0),np.arange(N)[None,:]]
 sandytoe=nd.maximum_filter(beach.astype('uint8'),size=13)>0
 head[backwater|sandytoe]=120
 save('toe',np.where(sandytoe,-1,head).astype('f'))
 del north,row,head,backwater,sandytoe
 a=grid();poly(a,'375,356 395,317 436,308 485,301 610,303 622,357 679,368 702,414 717,450 702,476 657,502 631,531 561,525 487,513 411,518 386,497 391,453 373,439 376,417 366,393')
 poly(a,'400,310 427,310 427,301 458,301 485,308 506,308 510,301 622,301 622,358 701,367 723,399 715,483 659,513 641,536 565,541 510,529 466,534 390,523 389,474 378,448 378,423 371,410 375,371')
 soil=smooth(a,1.15)>.46+med*.17+sm*.08
 soil[box((233,197,365,297))]=True
 soil&=d>1.5
 soil[box(farm)]=True
 # Main ruins and village spaces left empty in this milestone.
 reserved=field();parcels=[]
 for name,u,v,w,h in lots:
  x,y=pt(u,v);r=(x-w//2,y-h,x-w//2+w,y)
  if water[box(r)].any() or reserved[box(r)].any():print('lot conflict',name, r,'wet',int(water[box(r)].sum()),'prior',int(reserved[box(r)].sum()))
  reserved[box(r)]=1;parcels.append([name,*r])
  # Keep the natural surface through each reserve. Only reserve occupancy.
  if y>180 and y<318 and 490<x<681:
   axes[box((r[0]+1,r[1]+1,r[2]-1,y+1))]=True
   axes[box((x-2,y,x+2,min(317,y+11)))]=True
  elif name!='Đền Thờ' and name!='Kho cảng' and name!='Nhà vườn nông trại':
   if name in ('Làng Bắc Tây','Làng Bắc Đông','Làng chài Tây','Làng chài Bắc','Làng chài Đông','Làng Đông','Xóm ven vịnh','Vườn ven vịnh','Nhà bờ đông','Nhà gỗ đồng cỏ','Chòi gác'):
    axes[box((x-2,y-3,x+2,y+10))]=True
 # Contoured hill faces. The same apertures drive rendering, tile flags and pathfinding.
 ledges=field();steps=field();ridges=[];gates=[]
 # Each contour bounds a low stepped shelf. Elevation is a traversable relief field, in cm.
 relief=np.zeros_like(big,dtype='f')
 for k,(line,h,stairs,kind) in enumerate(benches):
  way=[pt(*p) for p in points(line)]
  l=way[0][0];r=way[-1][0]
  xs,ys=zip(*way);xx=np.arange(l*R,r*R)/R
  crest=np.interp(xx,xs,ys)
  if kind=='hill':
   # Hold horizontal stones level, with small worn corners.
   crest+=.34*np.sin(xx*1.12)+.15*np.sin(xx*2.9)
  doors=[]
  for u in stairs:
   mid=pt(u,0)[0];y=round(np.interp(mid,xs,ys))
   soft=np.clip((abs(xx-mid)-4)*.6,0,1);crest=crest*soft+y*(1-soft)
   width=10 if kind=='temple' else 6
   doors.append([mid-width//2,y,mid+width//2,y+h]);gates.append(doors[-1]);steps[box(gates[-1])]=1
  rows=np.rint(crest*R).astype(int)
  for j,v in enumerate(rows):ledges[v:v+h*R,l*R+j]=k+1
  crest2=crest[None,:];y2=Y[:,:1]
  ramp=np.clip((crest2+h-y2)/h,0,1)*np.clip(1+(y2-crest2)/(h*2.2 if kind=='hill' else 31),0,1)
  fade=np.clip(np.minimum(xx-l,r-xx)/4,0,1)
  relief[:,l*R:r*R]+=ramp*fade[None,:]*(h*37)
  ridges.append([l,r,h,rows.tolist(),doors,kind])
 for r in gates:
  l,t,u,v=r
  if water[box((l-1,t-1,u+1,v+1))].any():print('wet gate',r)
  if reserved[box((l-1,t-1,u+1,v+1))].any():print('occupied gate',r)
 ledges[water|(reserved>0)|boards]=0
 ledges[steps>0]=0
 # Reserve paths and the landing at each gate.
 stone=smooth(paved,.33)>.5
 dirt=smooth(axes,.62)>.48+sm*.15+med*.06
 for r in gates:
  x,y,u,v=r; dirt[box((x,y-1,u,v+1))]=True
 ground=field()
 for i,m in [(2,beach),(3,soil),(4,dirt),(5,stone),(6,reserved>0),(7,marsh&~dirt),(8,water),(9,pond&water),(10,ledges>0),(11,steps>0),(12,deck),(13,bridge_area==2)]:
  ground[m]=i
 # Forest volumes from the authored clearings and buffer zones.
 a=grid()
 for s in glades:poly(a,s)
 for args in lawns:oval(a,*args)
 glade=smooth(a,1.75)>.5+med*.18+big*.18
 openmask=(ground!=0)|(reserved>0)|boards
 gdist=dist(~openmask)
 forest=~glade&~marsh&~openmask
 grove=smooth(high,2.5)
 forest=(forest|((grove>.37)&~marsh))&~openmask
 forest&=~(glade&(grove<.15))
 forest&=~islandZone
 forest&=~((X<49)&(Y>337))
 forest&=~((X>718)&(X<953)&(Y>70)&(Y<365)&(grove<.28))
 forest&=~((X>721)&(X<803)&(Y>94)&(Y<360))
 forest&=~((X>755)&(Y>281)&(Y<375))
 forest&=~((X>=247)&(X<433)&(Y>=329)&(Y<=357)&(grove<.27))
 forest&=~((X<379)&(X>150)&(Y<148)&(grove<.25))
 cover=smooth(forest,2.5)
 # The meadows in the drawing have footpaths across grass rather than a road grid.
 foot=((X<379)&(X>122)&(Y<145))|((X<203)&(Y>376))|((X<200)&(Y<265)&marsh)
 foot|=((X<95)&(Y<96))|((X<239)&(Y<261)&(Y>91))|((X>385)&(X<420)&(Y<146))|((X>627)&(X<695)&(Y>89)&(Y<137))
 foot|= ((X>560)&(X<693)&(Y<150)&(Y>30)&(X<633))
 roadmask=(dirt|stone|boards|(steps>0))&~(ledges>0)
 farmzone=field();farmzone[box(farm)]=1
 # Topsoil and wet stony rim wrap the boundary of the actual field, not a rectangular label.
 capsoil=sdf(soil)
 capsoil[(Y<202)&(X>366)]=50
 # The northern plateau clay, western escarpment and eastern cove use separate colour ramps.
 save('fieldedge',capsoil)
 conflicts=roadmask&water&~boards
 for j,i in nd.find_objects(nd.label(conflicts)[0])[:12]:print('edge',i.start/R,j.start/R,i.stop/R,j.stop/R)
 # inset field check
 print("check",np.unique(ground[box(farm)]),(np.unique(np.argwhere(roadmask&water&~boards)//(R*2),axis=0)*2)[:28])
 assert np.all(ground[box(farm)]==3) and not (roadmask&water&~boards).any()
 assert np.all(ground[reserved>0]==6)
 print('farm',np.unique(ground[box(farm)],return_counts=True),'road x wet',int((roadmask&water&~boards).sum()/16))
 print('gate',gates,'reserved conflict',np.unique(ground[reserved>0],return_counts=True))
 for key,m in dict(ground=ground,shore=d,swamp=swamp,cover=cover,forest=forest,gdist=gdist,
        shoresea=smooth(sea,4.5),veget=big,colour=med,near=sm,roads=roadmask,lots=reserved,farm=farmzone,
        cliff_id=ledges,relief=np.where(water,0,np.round(relief)).astype('int16'),grove=grove,way=sdf((dirt&~foot)|soil),stone=sdf(stone),sand=sdf(beach),soil=soil).items():save(key,m)
 record('plan',dict(farm=farm,lots=parcels,bridges=bridges,piers=[rect(*r) for r in piers],gates=gates,ridges=ridges,falls=falls,zones=[[n,[[s,*pt(a,b)] for s,a,b in pts]] for n,pts in zones]))
if __name__=='__main__':
 sys.stdout.reconfigure(encoding='utf8')
 make()