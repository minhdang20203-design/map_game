// R10.3 · use the same paint for the floor and the foot of every bentgrass blade.
// Based on Andrew DiZenzo's src/field/{land,grass,soil,flowers}.ts and M01 Blades.seed.
// The village has fixed bounds and two terraces, so place the patches once on their real floors.
function fieldGrain(x,z){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j
  function q(x,z){
    let n=Math.imul(x,374761393)+Math.imul(z,668265263)
    n=Math.imul(n^(n>>>13),1274126177)
    return ((n^(n>>>16))>>>0)/4294967296
  }
  return mix(mix(q(i,j),q(i+1,j),a*a*(3-2*a)),mix(q(i,j+1),q(i+1,j+1),a*a*(3-2*a)),b*b*(3-2*b))
}
const floorTones=[0x234636,0x355d32,0x4b7032,0x628437,0x799732,0x8fa437,0xa6b74b,0xbec25c]
const tipTones=[0x285039,0x49773a,0x72a03d,0x95b941,0xb2ce53,0xd4da5f,0xe8dc82,0xf5e7a5]
const earthTones=[0x67422a,0x87542f,0xa26e40,0xbc8653,0xd19960,0xe1ad75,0xefc285]
// Riverside 04, source/blades.py. Z in WebGL points south, Blender Y north.
function meadowDrift(x,z){
  return .44*Math.sin(.94*x+.72*z-1.25*Math.sin(.53*z))+.32*Math.sin(1.33*x-1.88*z)
        +.17*Math.sin(3.16*x+.85*z)+.19*Math.cos(.41*x-4.9*z)
}
function makeMeadowField(px,N,dist,grass,road){
  const field=new Uint8Array(N*N*3)
  const soil=road.getImageData(0,0,N,N),lawn=grass.getImageData(0,0,N,N)
  const a=soil.data,b=lawn.data
  const mark=artRoll(660049)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=j*N+i,x=i/px-26,z=j/px-26,p=k*4
    const broad=fieldGrain(x*.54,z*.54),mid=fieldGrain(x*2.03,z*2.03)
    const fine=fieldGrain(9.3*x,17.5*z),brush=clamp((b[p+1]-48)/110)
    const tone=clamp(Math.round(3.63+(.74*broad+.26*mid-.5)*4.7+(fine-.5)*1.95+(brush-.44)*1.02),0,7)
    const d=dist(i,j),grain=mark()
    const sway=.16*Math.sin(1.6*z)+.105*Math.cos(2.3*z)+.18*(mid-.5)
    const turns=Math.abs(x)-(x<0?10.8:10.6)+sway
    const verge=d+.21*(mid-.5)+.14*(fine-.5)+.072*(grain-.5)+(z>5&&z<10?Math.sign(turns)*sway*.76:0)
    // Worn service paths leading to the timber piers. Keep stone at junctions and thresholds.
    const dock=z>4.68 && z<10.05 && Math.abs(turns)<1.88
    const track=dock && z>5.01+(mid-.5)*.61+(fine-.5)*.25
    const edge=track?.109+.122*Math.sin(x*2.2+z):.275
    const onSoil=track?verge<edge:verge>-.065&&verge<edge
    const rut=Math.abs(Math.abs(turns+.067*Math.cos(z*2))-.52)
    const offset=track&&rut<.095?-.13*(1-rut/.095)*(.35+mid):0
    const paint=.42*broad+.26*mid+.32*fine+.138*(grain-.5)+offset
    let soilTone=clamp(Math.round((paint-.5)*7+3.45)-Math.round(clamp((verge+.05)/.4)*1.68),0,6)
    const curb=Math.abs(verge-edge)
    const pebble=curb<.38&&mark()<.034
    if(pebble)soilTone=mark()<.54?0:6
    const green=floorTones[tone],ochre=earthTones[soilTone]
    for(let h=0;h<3;h++){
      const shift=16-8*h
      const tint=(green>>shift)&255
      b[p+h]=tint*(.82+.29*brush)
      if(onSoil)a[p+h]=mix((ochre>>shift)&255,a[p+h],.13)
      if(verge>edge-.125&&verge<edge+.15&&d>-.08)a[p+h]=mix(a[p+h],b[p+h],clamp((verge-edge+.125)*4+.25*(grain-.5)))
    }
    if(onSoil)a[p+3]=255
    else if(verge>=edge && d>0)a[p+3]=0
    field[3*k]=tone
    field[3*k+1]=255*clamp((verge-edge+.24)*2.98)
    field[3*k+2]=255*clamp(.14+mid*.47+broad*.34+(fine-.5)*.28)
  }
  // Irregular pebble clusters beside the turf. Shadow, core, broken sunlit edge.
  road.putImageData(soil,0,0)
  road.save()
  road.globalCompositeOperation='source-atop'
  for(let i=0;i<38000;i++){
    const x=(mark()*N)|0,z=(mark()*N)|0,d=dist(x,z)
    if(d<-.047||d>.268||mark()<.32)continue
    const n=mark()<.75?1:3
    for(let k=0;k<n;k++){
      const u=x+Math.round(mark()*11),v=z+Math.round(mark()*9),size=1+Math.floor(mark()**2*4)
      road.fillStyle='#764728'
      road.fillRect(u-1,v,size+2,Math.ceil(size*.8))
      road.fillStyle=mark()<.52?'#c28351':'#b59a74'
      road.fillRect(u,v-1,size,Math.ceil(size*.8))
      road.fillStyle='#f4d6a4'
      road.fillRect(u,v-1,Math.ceil(size*.63),1)
    }
  }
  road.restore()
  meadowLayers.field=[N,N]
  grass.putImageData(lawn,0,0)
  return (x,z)=>{const k=3*(clamp(Math.floor((z+26)*px),0,N-1)*N+clamp(Math.floor((x+26)*px),0,N-1))
    return [field[k],field[k+1]/255,field[k+2]/255]}
}
let groundCover
const glades=[]
function paintBentgrass(){
  const rand=artRoll(68345), soil=townLayers.get('10. Grass and flowers')
  const group=new T.Group()
  group.name='Meadow 04 · rooted grass, flowers and seed heads'
  soil.add(group)
  const root=floorTones.map(c=>new T.Color(c).multiply(new T.Color(.56,.72,.69)))
  meadowLayers.wideGrass=0
  meadowLayers.lowGrass=0
  const tip=tipTones.map(c=>new T.Color(c))
  const material=new T.MeshLambertMaterial({name:'Meadow · curved grass',side:T.DoubleSide,vertexColors:true})
  material.userData.blade=true
  const flowerInks=[0xffefcb,0x8ab7fc,0x7875ff,0xef3625,0xffc735,0xc392f6,0xff8eaa].map(c=>new T.Color(c))
  const stemInk=new T.Color(0x51852c),pollen=new T.Color(0xffaa19)
  const volumes=W.solids.filter(s=>s.kind!=='water')
  const cells=new Map()
  function page(){return {p:[],ink:[],uv:[],idx:[]}}
  function vert(d,x,y,z,col,t,h){
    d.p.push(x,y,z)
    d.ink.push(col.r,col.g,col.b)
    d.uv.push(h,t)
  }
  const wt=new T.Color()
  // A single set of seeds drives both detail levels. Each distant triangle
  // shares its root, colour, tip and wind phase with a blade in the close LOD.
  function tuft(cell,x,y,z,h,tone,theta,broad){
    const foot=root[tone], n=broad?8:h>.146?7:5
    const bend=.11+.18*Math.cos(1.1*x+.63*z)+.06*Math.sin(4.22*x-3.4*z)
    const light=rand()*.95-.61+.06*Math.sin(1.3*x-1.61*z)
    const wide=broad?2.03:1, base=y-.021
    for(let b=0;b<n;b++){
      const a=b*2.399+.4+theta,r=Math.min(.16,h*.57)*Math.sqrt((b+.35)/n)
      const dx=Math.cos(a),dz=-Math.sin(a),u=x+dx*r,v=z+dz*r
      const ht=h*(.63+rand()*.57)
      const tilt=broad?.43+rand()*.57:.35+rand()*.45
      const reachX=(dx*tilt+bend)*ht,reachZ=(dz*tilt-.09)*ht
      const width=(.014+.015*rand())*(.58+clamp(h/.38)*.8)*wide
      const ink=tip[clamp(Math.round(.76*tone+.62+2.24*(light-.24+.52*rand())),0,7)]
      const high=base+ht*(1-.17*tilt)
      let j=cell.near.p.length/3
      const row=(t,w,left,right)=>{
        const px=u+t*t*reachX,pz=v+t*t*reachZ,py=base+ht*t
        vert(cell.near,px-dz*w,py,pz+dx*w,wt.copy(foot).lerp(ink,left),t,ht)
        vert(cell.near,px+dz*w,py,pz-dx*w,wt.copy(foot).lerp(ink,right),t,ht)
        if(t>0){
          cell.near.idx.push(j,j+1,j+2,j+2,j+1,j+3)
          j+=2
        }
      }
      row(0,width,.028,.062)
      if(h>.14||broad){
        row(.36,.89*width,.31,.342)
        row(.72,(broad?.63:.5)*width,.62,.684)
      }else row(.54,width*.71,.37,.58)
      vert(cell.near,u+reachX,high,v+reachZ,ink,1,ht)
      cell.near.idx.push(j,j+1,j+2)
      if(b<6){
        const w=width*(broad?1.38:1.85),k=cell.far.p.length/3
        vert(cell.far,u-dz*w,base,v+dx*w,foot,0,ht)
        vert(cell.far,u+dz*w,base,v-dx*w,foot,0,ht)
        vert(cell.far,u+reachX,high,v+reachZ,ink,1,ht)
        cell.far.idx.push(k,k+1,k+2)
      }
    }
    meadowLayers.grass++
    meadowLayers.blades+=n
    if(broad)meadowLayers.wideGrass++
    if(h<.146)meadowLayers.lowGrass++
  }
  function flower(cell,x,y,z,h,type){
    // Tilt the petal plane towards the path camera. Keep the heart in front.
    const r=.033+.043*rand(),col=flowerInks[type],angle=rand()*TAU
    const u=x+.11*(rand()-.5),v=z+.082*(rand()-.5),top=y+h
    for(const d of [cell.near,cell.far]){
      const k=d.p.length/3
      vert(d,x-.012,y-.015,z,stemInk,0,h)
      vert(d,x+.012,y-.015,z,stemInk,0,h)
      vert(d,u,top,v,stemInk,1,h)
      d.idx.push(k,k+1,k+2)
      for(let b=0;b<5;b++){
        const a=angle+b*TAU/5,c=Math.cos(a)*r,s=Math.sin(a)*r
        const l=d.p.length/3
        for(const [len,side] of [[-.045,0],[.48,.473],[1.12,0],[.68,-.441]]){
          const across=len*c-side*s,up=len*s+side*c
          vert(d,u+across,top+up*.53+r*len*.18,v-up*.81,col,1,h)
        }
        d.idx.push(l,l+1,l+2,l,l+2,l+3)
      }
      const l=d.p.length/3
      for(const [dx,dz] of [[.42,0],[0,.39],[-.4,0],[0,-.38]])
        vert(d,u+dx*r,top+.014+dz*r*.53,v+.008-dz*r*.81,type===4?flowerInks[0]:pollen,1,h)
      d.idx.push(l,l+1,l+2,l,l+2,l+3)
    }
    meadowLayers.flowers++
  }
  // A carpet with windrows, taller islands and short trails leading out
  // onto the dirt. Leave the centres of paths, doors, stairs and water free.
  for(let a=-21.94;a<21.98;a+=.168)for(let b=-21.91;b<15.37;b+=.168){
    const x=a+rand()*.163,z=b+rand()*.163
    const floor=W.floors.find(f=>f.type==='land'&&inside(f,x,z))
    if(!floor)continue
    const y=heightAt(floor,x,z),[tone,growth,size]=groundCover(x,z)
    if(growth<.035||rand()>growth*1.85||volumes.some(v=>y<v.top+.035&&y+.29>v.y&&inside(v,x,z)))continue
    const swath=meadowDrift(x,z),ridge=fieldGrain(x*1.24+1.7,z*1.62)
    const fullness=clamp(.20+size*.49+.39*swath+.40*(ridge-.4))
    const raw=(.066+.281*fullness)*(.42+.58*growth)*(.71+.48*rand())
    if(raw<.048)continue
    const i=Math.floor(x/11.25),j=Math.floor(z/11.25),key=i*256+j
    if(!cells.has(key))cells.set(key,{x:(i+.5)*11.25,z:(j+.5)*11.25,near:page(),far:page()})
    const cell=cells.get(key),walkable=ground(W,x,z,y)
    const h=walkable?Math.min(raw,W.player.step*.81):raw
    const broad=rand()<.088+.26*ridge*ridge
    tuft(cell,x,y,z,h,tone,TAU*rand(),broad)
    const bloomPatch=fieldGrain(x*1.07,z*1.13)
    if(growth>.58&&bloomPatch>.55&&rand()<.135+.64*(bloomPatch-.55)){
      const species=fieldGrain(x*.53+8.7,z*.61)+.09*(ridge-.5)
      const type=species<.31?0:species<.42?1:species<.55?2:species<.68?3:species<.78?4:species<.90?5:6
      const height=h+.052+rand()*.123
      flower(cell,x,y,z,walkable?Math.min(height,W.player.step-.069):height,type)
    }
  }
  function put(d,m){
    const g=new T.BufferGeometry()
    for(const [key,a,n] of [['position',d.p,3],['color',d.ink,3],['uv',d.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,n))
    const up=new Float32Array(d.p.length)
    for(let j=1;j<up.length;j+=3)up[j]=1
    g.setAttribute('normal',new T.BufferAttribute(up,3))
    g.setIndex(d.idx)
    const o=mesh(g,m,0,0,0,group)
    o.name=m.name
    o.castShadow=false
    return o
  }
  for(const c of cells.values()){
    glades.push({x:c.x,z:c.z,near:put(c.near,material),far:put(c.far,material)})
  }
  floraStats.meadow=meadowLayers
}
function meadowLOD(center,wide){
  for(const c of glades){
    const dist=Math.hypot(center.x-c.x,center.z-c.z)
    const far=wide>.76||dist>(c.far.visible?17:20)
    c.far.visible=far
    c.near.visible=!far
  }
}

