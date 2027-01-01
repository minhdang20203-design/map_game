"""Planting, water-edge details, reservations. Dynamic trees are kept out of the ground bake."""
from survey import *
from collections import Counter
import base64
plan=None
def plant():
 rng=random.Random(102104)
 pick=rng.choice;rr=rng.uniform;dice=rng.random
 g=read('ground');forest=read('forest');grove=read('grove');big=read('veget');med=read('colour');shore=read('shore');marsh=read('swamp')
 path=read('roads'); farmcells=read('farm')
 openarea=read('lots').astype(bool)|farmcells.astype(bool)|path|(g>=10)
 entry=field()
 for _,spots in plan['zones']:
  for name,x,y in spots:entry[box((x-2,y-2,x+2,y+2))]=1
 for l,t,r,b in plan['gates']:entry[box((l-2,t-3,r+2,b+3))]=1
 for l,t,r,b,*k in plan['bridges']:entry[box((l-1,t-1,r+1,b+1))]=1
 for tile in [(403,384,448,399),(405,401,448,417),(408,423,441,439),(473,400,505,412),(485,417,525,434),(487,438,529,450)]:
  entry[box(tile)]=1
 clear=dist(~(openarea|(entry>0)))
 space=read('gdist')
 props=[];live={};points=[]
 def item(n,x,y,w,cat=0,r=0,flip=None,lock=False):
  if cat in [2,3] and any(abs(x-pt(a,b)[0])<w0*.5+2 and pt(a,b)[1]-1<y<pt(a,b)[1]+h0+3 for a,b,w0,h0 in falls):return False
  if x<0 or y<0 or x>=W or y>=H:return False
  x=round(x*8)/8;y=round(y*8)/8;w=round(w*16)/16
  if x>=W or y>=H:return False
  u,v=int(x*R),int(y*R)
  if g[v,u]==6 or farmcells[v,u] or (g[v,u] in [10,11,12,13] and not lock):return False
  if cat in (1,2) and (entry[v,u] or (path[v,u] and not lock)):return False
  if cat==1 and (g[v,u] in (8,9,3) or clear[v,u]<1.1):return False
  if cat==1 and 84<y<195 and 736<x<786 and w>9:return False
  if cat==1 and 67<x<185 and 266<y<330 and y<318-(x-79)*.21 and y>297-(x-79)*.22:return False
  if cat in (1,2):
   k=int(x/4);j=int(y/4)
   for i in range(j-2,j+3):
    for l in range(k-2,k+3):
     for a,b,s,q in live.get((i,l),()):
      if (a-x)**2+(b-y)**2<((s+w)*(.264 if cat==q==1 else .19))**2:return False
   live.setdefault((j,k),[]).append((x,y,w,cat))
  if flip is None:flip=int(dice()<.47)
  props.append([str(n),x,y,w,cat,float(r),flip])
  return True
 def tree(n,x,y,w):return item(n,x,y,w,1,round(max(.28,w*.078),2))
 # Isolated crowns, reef scrub and open canopy on the ruins island.
 for a,b,w in [(206,650,17),(221,635,23),(239,654,14),(225,665,15),(138,730,12),(268,724,10),(288,703,9),(250,676,9),(201,666,9),(315,754,8),(1237,225,8),(1260,202,6),(1289,311,8),(1258,467,8),(1341,498,7),(1365,518,7),(1392,567,9),(1432,522,11),(1350,555,6),(1375,577,7),(1334,523,8),(1469,460,8)]:
  x,y=pt(a,b);tree(pick(['t2930','t2934','157','t2931']),x,y,w)
 # Signature pink grove around the eastern shrine, town orchards and a ruined circle.
 for a,b in [(1308,280),(1315,266),(1321,255),(1335,250),(1350,245),(1370,240),(1390,245),(1402,252),(1415,266),(1423,282),(1428,298),(1309,304),(1398,373),(1328,375)]:
  x,y=pt(a,b);tree(pick(['1293','1896','t2938']),x,y,rr(15.2,19.6))
 for x,y in [(545,230),(593,230),(545,256),(593,256)]:
  tree('t2930',x,y,6)
  for j in range(18):
   a=j*math.pi/9;item(pick([118,1358,174,54,2461]),x+6.6*math.cos(a),y+3.6*math.sin(a),rr(1.5,2.7))
 for name,l,t,u,v in plan['lots']:
  for side,x in enumerate([l-2.6,u+2.6]):
   for y in [t+1,v-1]:
    if g[int(y*R),int(x*R)] in (0,2):tree(pick(['t2934','t2930','157','t2931','477','256']),x,y,rr(4,5.5))
  for i in range(l-1,u+2,2):
   if g[(t-1)*R,i*R]==0:item(pick([54,118,'t4525',2461]),i,t-1.1,rr(1.6,2.8))
   if abs(i-(l+u)/2)>3 and g[(v+1)*R,i*R]==0:item(pick([53,118,54,1358]),i,v+1,rr(1.2,1.9))
 for a,b in [(106,410),(921,141),(88,144)]:
  for j in range(18):
   if j in (1,4,5,9,14):continue
   t=math.pi*j/9;dx=math.cos(t);dy=math.sin(t)
   x=a+dx*(10 if a!=88 else 18);y=b+dy*(10 if a!=88 else 13)
   item(pick(['t3888','t3887','t3890','t3889','t3889']),x,y,rr(2.25,4.2),2,.55,lock=True)
   for k in range(3):item(pick([1601,2461,54,1780,1873,31]),x+rr(-1.6,1.6),y+rr(-.7,1.3),rr(.6,1.5))
 # Winding understory, contiguous cool and warm groups. Avoid lining up same species.
 for _ in range(186000):
  x=rr(.04,W-.07);y=rr(.12,H-.08)
  i=int(y*R);j=int(x*R);a=g[i,j]
  if a not in (0,7,2):continue
  if x<260 and y>357:continue
  if x<61 and y>312:continue
  if x>710 and 94<y<365 and x<786:continue
  if x>751 and y>286 and y<375:continue
  if (x<376 and y<145 and not forest[i,j] and grove[i,j]<.12):continue
  f=forest[i,j];moody=(marsh[i,j]>.15 or (x<140 and y<234))
  if not f and dice()>(.005 if not moody else .19):continue
  if a==2 and (y<460 or dice()>.11 or shore[i,j]<3.25):continue
  off=clear[i,j];temp=big[i,j]+med[i,j]*.22
  if off<1.8 or shore[i,j]<1.15:continue
  w=min(rr(9.8,17.8) if f else rr(4.4,8),off*1.7+.45)
  if w<3.4:continue
  if a==2 or (y>470 and shore[i,j]<9):
   k=pick(['t3106','t3107','t3108','t3109']);w=min(w,5.7)
  elif moody:k=pick(['t4430','t4424','t4430','t2931','158','843'])
  elif 750<x<875 and 131<y<240 and dice()<.2:k=pick(['1293','t2938','t2938'])
  elif dice()<.027:k=pick(['t2938','t2939','256','258','1293'])
  elif temp<-.48:k=pick(['t2931','t2934','t2931','t2934','158','843','t2927','t2931'])
  elif temp>.14:k=pick(['t2930','t2930','t2935','t2934','477','157','t2934'])
  else:k=pick(['t2930','t2931','t2934','t2934','t2931','t2935','t2926','6','157','t2930'])
  tree(k,x,y,w)
 # Stones, bracken and edge scatter. Colour/size frequency is clumped by position.
 for _ in range(71000):
  x=rr(0,W-.1);y=rr(.05,H-.1);i=int(y*R);j=int(x*R);a=g[i,j];q=shore[i,j]
  if a not in (0,7,2,8,9) or entry[i,j]:continue
  if x<380 and 0<y<142 and not forest[i,j] and dice()<.62:continue
  if a in (8,9):
   if q< -3.1 or q>-.65 or clear[i,j]<1.2:continue
   if (x<357 and y>330) or y>461:
    if dice()<.12:item(pick(['741_0','743_0','745_0','746_0','747_0','750_0']),x,y,rr(1.7,4.6),3)
   elif dice()<.13:item(pick(['t4083','t4087','t4089','t4385','t4373','t4400','t4403','904_0']),x,y,rr(.8,2.2),3)
   continue
  if a==2:
   if dice()<.2:item(pick(['t3104','t3105',178,179,178,1601]),x,y,rr(.4,1.7))
   continue
  if clear[i,j]<.38:continue
  if q<1.5:
   if dice()<.45:item(pick([12,14,14,2461,1874]),x,y,rr(.8,1.8))
   elif q>.64:item(pick([1780,'t2986',1601]),x,y,rr(1.3,3.6),2,.35)
   continue
  f=forest[i,j]
  if dice()<(.011 if f else .029) and clear[i,j]>1.4 and (x<485 or x>694 or y<174 or y>319):
   item(pick(['t2986',1780,318,1375,1601]),x,y,rr(1.45,3.65),2,.36)
   continue
  if f:
   if dice()<.52:item(pick(['t4525',2461,118,54,1874,1873,318]),x,y,rr(1.8,3.4))
  elif dice()<.25 or clear[i,j]<1.45:
   group=pick([[54,28,31,32,1358,1359,118,53],[1874,2461,174,175,178,31,53,28],[1873,'t4525',2461,54,118,1358,173]])
   for k in range(rng.randint(2,6)):
    x1=x+rr(-1.5,1.5);y1=y+rr(-.8,.8)
    if 0<x1<W and 0<y1<H and g[int(y1*R),int(x1*R)] in (0,7):item(pick(group),x1,y1,rr(.45,1.32))
 # Low wildflower clumps, hedgerows and grassy borders. Avoid encroaching on the farm.
 for _ in range(10000):
  x=rr(1,W-1);y=rr(1,H-1);i=int(y*R);j=int(x*R)
  if g[i,j]!=0 or (forest[i,j] and space[i,j]>2.6) or entry[i,j]:continue
  if big[i,j]>.08 and dice()<.55:continue
  if x<380 and 0<y<142 and dice()<.65:continue
  col=pick([173,174,175,53,54,1358,1359,1873])
  for k in range(rng.randint(3,7)):
   px=x+rr(-1,1);py=y+rr(-.66,.66)
   if g[int(py*R),int(px*R)]==0:item(pick([col,col,2461,1358,1359]),px,py,rr(.53,.94))
 # Clusters at field boundaries. Keep broad open pasture between them.
 for ix,iy in [(249,119),(271,218),(595,114),(591,223),(637,230),(514,242),(748,265),(735,313),(761,463),(807,646),(896,766),(860,776),(252,675),(342,739),(933,120),(1182,102),(1497,236),(1563,380),(827,305),(944,312),(1092,311)]:
  x,y=pt(ix,iy)
  for k in range(10):
   u=x+rr(-9,9);v=y+rr(-6,6)
   if g[int(v*R),int(u*R)]==0:tree(pick(['157','t2934','t2930','t2931','t2935','t2934']),u,v,rr(5,8.5))
 # Shoreline capstones and short flowering shrubs define the widths of the inlets.
 for a,b in [(1264,184),(1228,226),(1255,468),(1254,452),(1241,386),(1321,517),(1350,476),(1368,464),(1342,514),(1304,519),(1368,549),(1411,531),(1540,228),(1508,240),(939,862),(412,731),(28,584),(56,757),(244,606)]:
  x,y=pt(a,b)
  for k in range(12):
   u=x+rr(-6.4,6.4);v=y+rr(-4.5,4.5)
   if g[int(v*R),int(u*R)] in [0,2] and clear[int(v*R),int(u*R)]>1.6:
    item(pick(['t4525','1780','t2986','318','1601','2461']),u,v,rr(2.5,5.4))
 # Shore reefs, line the small skerries. No buildings or temporary dwellings.
 for a,b in [(71,815),(103,824),(328,829),(412,730),(557,894),(587,911),(949,871),(898,923),(404,637),(1296,585),(1222,194),(1237,312),(1280,354),(289,611)]:
  u,v=pt(a,b)
  for j in range(5):
   x=u+rr(-6,6);y=v+rr(-7,7)
   if g[int(y*R),int(x*R)]==8:item(pick(['741_0','743_0','745_0','746_0','747_0','750_0']),x,y,rr(2.5,6.7),3)
 props.sort(key=lambda a:(a[2],a[1]))
 # Never reuse the former atlas. Use placements only. Restore native crowns and actual low plants.
 for idx,obj in enumerate(props):
  n,x,y,w,k,r,flip=obj
  if n in ('1873','1874','318','54','53'):
   n=['2425','173','174','28','20','1359','213','175','178','12','14','179','31','32','1922'][idx%15]
   obj[3]=round(w*(.66 if n!='1922' else 1.32),2)
  if n in ('157','158'):n=('t2931','t2935','t2926','t2934')[idx%4]
  if n in ('6','843'):n=('t2926','t2927')[idx%2]
  if k==1 and n.startswith('t29'):obj[3]=round(w*1.055,2)
  obj[0]=n
 record('objects',props)
 print('plants',len(props),Counter(a[4] for a in props))
 return props
def publish(props):
 g=read('ground')
 blocked=np.isin(g,[8,9,10])
 fixed=blocked.copy()
 for n,x,y,w,kind,r,f in props:
  if r:
   r+=.22
   i=max(0,int((x-r)*R));j=max(0,int((y-r)*R))
   u=min(N,math.ceil((x+r)*R));v=min(M,math.ceil((y+r)*R))
   X=(np.arange(i,u)+.5)/R;Y=(np.arange(j,v)+.5)/R
   blocked[j:v,i:u]|=((X-x)**2+(Y[:,None]-y)**2<r*r)
 lab,num=nd.label(~blocked)
 audit={};sites=[];main=lab[260*R,569*R];isle=lab[421*R,123*R]
 assert main and isle and main!=isle
 for i,(n,pts) in enumerate(plan['zones']):
  for m,x,y in pts:
   on=int(lab[y*R,x*R])
   assert on==(isle if i==8 else main),(n,m,x,y,on)
   sites.append([n,m,x,y,'island' if on==isle else 'mainland'])
 for l,t,r,b in plan['gates']:
  assert np.all(g[box((l,t,r,b))]==11)
  assert np.all(lab[box((l,t-1,r,b+1))]==main),(l,t)
  assert np.all(g[box((l-1,t,l,b))]==10) and np.all(g[box((r,t,r+1,b))]==10),(l,t,'flank')
 for l,t,r,b,k,n in plan['bridges']:
  assert np.all(lab[box((l,t,r,b))]==main),n
  test=(l,t-1,r,b+1) if k=='south' else (l-1,t,r+1,b)
  assert np.all(lab[box(test)]==main),n
 assert np.all(lab[box(farm)]==main) and np.all(g[box(farm)]==3)
 for name,*r in plan['lots']:
  assert np.all(lab[box(r)]==main) and np.all(g[box(r)]==6),name
 assert not ((g==8)&read('roads')).any()
 # Per-square ground, collision and building eligibility. Keep physical mask at 4x.
 def bits(a):return a.reshape(H,R,W,R).any(axis=(1,3))
 grid=g[2::R,2::R].copy()
 grid[bits(np.isin(g,[8,9,10,11,12,13]))]|=16
 grid[bits(blocked&~fixed)]|=32
 grid[bits(blocked)]|=64
 nav=np.packbits(blocked,axis=1,bitorder='little')
 np.savez_compressed(OUT/'terrain.npz',ground=g,shelf_cm=read('relief'),solid=nav,base=np.packbits(fixed,axis=1,bitorder='little'),cells=grid,shore_cm=np.rint(read('shore')*100).astype('int16'))
 audit.update(shelves=len(plan['ridges']),cascades=len(plan['falls']),size=[W,H],tiles=W*H,sample_step=.25,bridgeLandings=len(plan['bridges']),stairs=len(plan['gates']),lots=len(plan['lots']),field_free=int((grid[199:295,235:363]==3).sum()),points=sites,counts=dict(Counter(v[4] for v in props)))
 record('validation',audit)
 (PROOF/'validation.json').write_text(json.dumps(audit,ensure_ascii=False,indent=1),'utf8')
 print('routes OK',len(sites),audit['field_free'])
 return base64.b64encode(grid.tobytes()).decode()

def geometry():
 global plan
 make()
 plan=load('plan')
 props=plant()
 publish(props)
 known=json.loads((D/'source/harvest.json').read_text('utf8'))
 missing={o[0] for o in props}-known.keys()
 if missing:raise ValueError(('Missing Harvest assets',missing))
 (OUT/'layout.json').write_text(json.dumps(plan,ensure_ascii=False,indent=1),'utf8')
 (D/'source/placement.json').write_text(json.dumps(props,separators=(',',':')),'utf8')
 fields=['shoresea','sand','stone','way','swamp','soil','fieldedge']
 mask={k:np.load(Q/(k+'.npy')) for k in fields}
 from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as blur
 soil=mask['soil']
 mask['fieldedge']=((edt(soil)-edt(~soil))*.25).astype('f')
 sdf=np.load(OUT/'terrain.npz')['shore_cm'].astype('f')/100
 mask['aspect']=np.gradient(blur(sdf,4),axis=0)*4
 mask['sea']=((np.indices(soil.shape)[0]>344*4)|(mask['shoresea']>.014)&(np.indices(soil.shape)[0]>270*4))
 mask['sea']|=(np.indices(soil.shape)[1]>680*4)
 mask.pop('shoresea')
 np.savez_compressed(Q/'zones.npz',**mask)

if __name__=='__main__':
 sys.stdout.reconfigure(encoding='utf8')
 geometry()
