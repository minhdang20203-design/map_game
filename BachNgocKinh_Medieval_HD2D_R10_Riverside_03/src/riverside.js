// R10 · Riverside daylight. No new random draws on the world or simulation streams.
// Map each species' existing pixel values onto a pigment ramp before the five
// crown tiers are applied. Silhouette, per-leaf texture and alpha stay intact.
function leafPigments(key,rgba) {
  const [low,mid,high,center]=({
    Oak:       [0x144c3d,0x57943b,0xd4e86a,84],
    Hornbeam:  [0x114445,0x389358,0xc0dd60,78],
    Hazel:     [0x245237,0x759d32,0xe4e16a,80],
    Pine:      [0x17384a,0x287d62,0x94c968,82],
    Willow:    [0x164547,0x47a466,0xb2df71,82],
    Autumn:    [0x652935,0xc45523,0xffc954,84],
    GoldBirch: [0x653c27,0xc88926,0xffda61,86]
  })[key.slice(7)]
  for(let i=0;i<rgba.length;i+=4) {
    const v=.26*rgba[i]+.64*rgba[i+1]+.1*rgba[i+2]
    const a=v<center?low:mid, b=v<center?mid:high
    const f=clamp(v<center?(v-19)/(center-19):(v-center)/105)
    for(let c=0;c<3;c++){
      const bit=16-c*8
      rgba[i+c]=mix(rgba[i+c],mix((a>>bit)&255,(b>>bit)&255,f),.77)
    }
  }
}

function flowerBeds(){
  const rng=artRoll(402917), range=(a,b)=>mix(a,b,rng())
  let extras=0
  // Hand-set petals and bowing seed heads. One texel per brush cell on
  // a 20x20 tile. Shadows and lit rims are painted on separate rows.
  const blooms=[
    [0xf9fcff,0xced4eb,0xffba30,0x875525],
    [0xff7050,0xe02f2b,0xffda64,0x981b35],
    [0x999fff,0x635bd6,0xffec8f,0x483390],
    [0xffed72,0xfaa322,0xfff2b1,0xc67616],
    [0xffb7ca,0xee6093,0xffe397,0xaf3961]
  ].map(([light,shade,disk,rim],i)=>{
    const c=sheet(20)
    const ink=(x,y,k,w=1,h=1)=>{
      c.fillStyle='#'+k.toString(16).padStart(6,'0')
      c.fillRect(x,y,w,h)
    }
    for(const [u,v] of [[4,9],[15,7],[10,3]]){
      for(let y=v;y<20;y++){
        const x=u+Math.round((10-u)*((y-v)/(20-v))**1.5)
        ink(x,y,0x3c782e)
        if((y-v)%4===3){
          const d=(y+u)%2?1:-1
          ink(x+d,y,0x6fa63c)
          ink(x+d*2,y-1,0xb8d945,2)
        }
      }
      const stamp=i===2?['..a..','.aaa.','.aba.','abbba','bd.db']:
        ['..aa..','aabba.','aaddaa','.bcdab','bbbb..','..bb..']
      stamp.forEach((row,j)=>[...row].forEach((k,l)=>{
        if(k!=='.')ink(u+l-3,v+j-2,({a:light,b:shade,c:rim,d:disk})[k])
      }))
    }
    // The right-hand tile shares a material and a wind shader with the
    // existing PNG. Remap only garden cards, not the river or cliff meshes.
    const k=[1,3,4,2,5][i], original=plantMaterial(k)
    const pair=sheet(128,48)
    pair.drawImage(original.map.image,0,0)
    pair.drawImage(c.canvas,66,2,60,46)
    const atlas=tex(pair,false,true)
    atlas.name=botanical[k]
    original.map=atlas
    return original
  })
  // The batcher packs each herb's atlas coordinates once, across all layers.
  // The second half of the atlas belongs to raised planters. Keep the
  // meadow accents at ground level and avoid supersized repeated flowers.
  // Follow planter centres plus three hand-placed groups beside each shop.
  const add=(k,x,y,z,h)=>{
    if(extras>=90)return
    const sprig=board(blooms[k],x,y+h*.438,z,h,h,range(-.61,.61))
    sprig.userData.petals=true
    sprig.castShadow=false
    sprig.rotation.x=range(-.43,-.28)
    floraStats.herbs[herbM.indexOf(blooms[k])]++
    extras++
  }
  for(const [cx,cz,k] of [[-8.04,.16,1],[-6.55,1.04,0],[-8.25,-.39,3],[7.06,.49,2],[6.39,1.08,0],[9.5,-.49,1],[-5.97,-16.54,0],[5.95,-16.84,4]]){
    for(let i=0;i<6;i++){
      const x=cx+range(-.35,.35),z=cz+range(-.21,.21),y=groundLevel(x,z)
      if(y==null||pathDist(x,z)<.14||W.solids.some(s=>s.y<y+.32&&s.top>y-.04&&inside(s,x,z)))continue
      add(k,x,y,z,range(.37,.66))
    }
  }
  for(const b of W.solids)if(b.edge&&b.edge!=='cheek'){
    const span=Math.max(b.X-b.x,b.Z-b.z)
    const k=Math.floor(5*rng())
    for(let n=0;n<Math.ceil(span*1.87);n++){
      const f=(n+.1+.72*rng())/Math.ceil(span*1.87),u=range(.36,.64)
      const x=mix(b.x,b.X,b.X-b.x===span?f:u),z=mix(b.z,b.Z,b.Z-b.z===span?f:u)
      add(rng()<.6?k:0,x,b.top-.073,z,range(.45,.68))
    }
  }
  floraStats.extraBlooms=extras
}

function edgeStrokes(road,grass,dist,N){
  // A sparse broken contact shadow with visible earth between low runners.
  // Follow the same growth field as the physical blades, even on the two docks.
  const rand=artRoll(181023)
  grass.save()
  road.save()
  const scale=N/52
  for(let n=0;n<87000;n++){
    const i=Math.floor(rand()*N),j=Math.floor(rand()*N)
    if(Math.abs(dist(i,j))>.68)continue
    const [tone,growth]=groundCover(i/scale-26,j/scale-26)
    if(growth<.07||growth>.95||rand()>.32+.37*growth)continue
    const nLeaves=2+Math.floor(rand()*5), a=rand()*TAU
    for(const ctx of [grass,road]){
      ctx.fillStyle='#302e1b61'
      ctx.fillRect(i-2,j,5,2)
      for(let b=0;b<nLeaves;b++){
        const dx=Math.cos(a+b*2.39996),dy=Math.sin(a+b*2.39996)
        ctx.fillStyle=['#435426','#5e762b','#718a31','#899f3a'][Math.min(3,Math.floor(tone*.45))]
        ctx.fillRect(i+Math.round(dx),j+Math.round(dy),2,1)
        ctx.fillStyle=tone>3?'#a2bb4b':'#7a9836'
        ctx.fillRect(i+Math.round(2*dx),j+Math.round(2*dy),1,1)
      }
    }
  }
  grass.restore()
  road.restore()
}
function waterFlowers(){
  const rng=artRoll(421972)
  let count=0
  // Lotus by the existing pads. Low-poly cups with a stepped colour rim
  // read from the bridge and cast into the planar reflection.
  for(const [i,p] of lilyFootprints.entries()){
    if(p.r<.163||i%4!==1||Math.abs(p.x)>5.1)continue
    const x=p.x,z=p.z,r=p.r
    const cream=rng()>.5
    for(let j=0;j<8;j++){
      const a=j*TAU/8, b=j%2
      const mat=cream?(b?0xfff6da:0xffbcbd):(b?0xff8aa0:0xe24366)
      const petal=mesh(new T.SphereGeometry(1,5,3),mat,x+Math.sin(a)*r*.29,poolY+.065+b*.018,z+Math.cos(a)*r*.29)
      petal.scale.set(r*.179,r*.114,r*.33)
      petal.rotation.set(-.35-b*.42,a,0,'YXZ')
      petal.castShadow=false
    }
    const seed=mesh(new T.SphereGeometry(r*.18,6,4),0xffce49,x,poolY+.097,z)
    seed.castShadow=false
    count++
  }
  commitLayer('11. Riverbanks','Riverside · waterlilies')
  floraStats.waterFlowers=count
}
waterFlowers()
