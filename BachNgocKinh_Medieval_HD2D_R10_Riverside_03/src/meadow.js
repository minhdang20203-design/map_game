// Riverside 04. The original authors and licence are listed in vendor/LICENSE_Anime_Meadow.txt.
// One Blender leaf quad becomes one oriented, unlit-atlas cell at the original world anchor.
// Visibility is handled by Three's normal depth pass, including R9's occlusion probe.
const amImages=Object.fromEntries(await Promise.all(Object.entries(meadowFiles).map(async ([key,src])=>{
  const img=new Image()
  img.src=src
  await img.decode()
  return [key,img]
})))
const meadowLayers={master:meadow04.sha256,trees:{},sprays:0,hedges:0,stone:{},grass:0,blades:0,flowers:0}
const pigments=['Orchard oak','Hornbeam','Windswept','Aspen','Fir','Birch','Bank willow','Copper maple']
let crownAtlas
const woodLibrary=new Map()
const lastTrees=new Map(), usedTrees=new Set(), usedHedges=new Set()
function selectSpecimen(list,profile,pick,hedge){
  // Blender already varied the angle of every tree before baking Sun on mass.
  // Use a shuffled bag of whole trees, so adjacent crowns don't repeat or relight.
  const key=hedge?'understorey':profile
  let bag=lastTrees.get(key)
  if(!bag?.length){
    bag=list.slice()
    lastTrees.set(key,bag)
  }
  const specimen=bag.splice(Math.floor(pick()*bag.length),1)[0]
  const used=hedge?usedHedges:usedTrees
  used.add(specimen.id)
  meadowLayers.treeVariants=usedTrees.size
  meadowLayers.hedgeVariants=usedHedges.size
  return specimen
}
function crownInk(){
  if(crownAtlas)return crownAtlas
  const src=amImages.AM_leaves, size=60
  const image=sheet(src.width,src.height)
  image.drawImage(src,0,0)
  const input=image.getImageData(0,0,src.width,src.height).data
  // Pack every species into one atlas. All trees in each scene group can
  // then share the same draw while keeping all 32 light values per species.
  const chart=sheet(size*32,size*8)
  for(const [slot,kind] of pigments.entries()){
    const cells=chart.createImageData(size*8,size*4)
    const data=cells.data, ramp=meadow04.palette[kind]
    // Bake Blender's "Sun on mass" and AM leaf channel breakup before animation.
    for(let n=0;n<32;n++)for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=((Math.floor((y+.5)*src.height/size)*src.width)+Math.floor((x+.5)*src.width/size))*4
      const p=((y+(3-(n>>3))*size)*size*8+x+(n&7)*size)*4
      if(input[i+3]<118)continue
      const sunlight=n/31
      const fleck=(.72*input[i]+.22*input[i+1])/255
      const t=clamp(sunlight+(fleck-.455)*(.26+.51*sunlight))
      let k=0
      while(k<7 && ramp[k+1][0]<=t)k++
      const col=ramp[k]
      for(let b=0;b<3;b++)data[p+b]=255*(1.055*Math.pow(col[b+1],1/2.4)-.055)
      data[p+3]=255
    }
    chart.putImageData(cells,(slot&3)*size*8,(1-(slot>>2))*size*4)
  }
  const map=tex(chart,false,true)
  map.name='AM_leaves / Riverside 04'
  const mat=new T.MeshLambertMaterial({map,name:'S_Puff_Meadow · Riverside',side:T.DoubleSide,
    color:0xc5d3df,alphaTest:.46,emissive:0xc4e6fa,emissiveMap:map,emissiveIntensity:.055})
  mat.userData.sprays=true
  crownAtlas=mat
  forestM.set('Meadow',mat)
  return mat
}
function meadowWood(src){
  if(woodLibrary.has(src.id))return woodLibrary.get(src.id)
  const t=src.t,geom=new T.BufferGeometry(),uv=[],p=[]
  for(let j=0;j<t.i.length;j++){
    const i=t.i[j]*3,u=t.j[j]*2
    p.push(t.p[i],t.p[i+1],t.p[i+2])
    uv.push(t.uv[u],t.uv[u+1])
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.computeVertexNormals()
  woodLibrary.set(src.id,geom)
  return geom
}
function addMeadowCrown(g,h,kind,variant,near,hedge=false){
  const {x,y,z}=g.position
  const pick=artRoll(16319+Math.round(x*357+z*1197+variant*1871))
  // Let the street trees keep their roots and heights. Broad crowns frame the
  // western stair, a greener bank willow overhangs the well, and gold accents
  // are kept at the upper court and the north-east corner.
  const byWell=near && Math.abs(x-6.1)<.06 && Math.abs(z-9.27)<.05
  const westStep=near && x< -17 && z>-7 && z<0
  const profile=hedge?'Orchard oak':kind==='alpinePine'?'Fir':
    near&&x<0&&z< -19?'Orchard oak':byWell?'Windswept':westStep?(kind==='oak'?'Orchard oak':'Hornbeam'):
    kind==='goldBirch'?'Aspen':kind==='autumnMaple'?'Hornbeam':
    ['Hornbeam','Orchard oak','Windswept','Birch'][Math.floor(pick()*4)]
  const list=hedge?meadow04.hedges:meadow04.trees[profile]
  const src=selectSpecimen(list,profile,pick,hedge),s=src.s
  const accent=kind==='autumnMaple'||kind==='goldBirch'
  const pigment=byWell?'Bank willow':westStep && kind==='autumnMaple'?'Aspen':
    hedge?['Bank willow','Orchard oak','Hornbeam'][Math.floor(pick()*3)]:
    accent&&!near&&pick()<.70?'Bank willow':kind==='autumnMaple'?'Copper maple':profile
  const swatch=pigments.indexOf(pigment)
  if(swatch<0)throw Error('Unknown tree palette '+pigment)
  const distant=!near&&(Math.abs(x)>31||z< -35||z>17)
  const step=hedge?(distant?5:1):distant?5:near?1:2
  let high=0,radius=0
  for(let j=0;j<s.length;j+=7){
    high=Math.max(high,s[j+1]+s[j+3]*.41)
    radius=Math.max(radius,Math.hypot(s[j],s[j+2])+s[j+3]*.43)
  }
  const sy=h/high
  const breadth=hedge?1.08:profile==='Fir'?.285:byWell?.45:near?.534:.57
  // Leave a sightline along both side aisles and over the west stair.
  // Taper the reach of the limbs together with the leaves. The foot, tree
  // height, player radius and occlusion pass stay in their original positions.
  const aisle=near && z< -19
  const landing=near && x< -18 && z< -11
  const trim=aisle?.725:landing?.81:westStep&&kind!=='alpinePine'?.87:1
  const lean=westStep&&kind!=='alpinePine'?-.106:aisle?Math.sign(x)*.045:0
  const sx=Math.min(sy*(hedge?1.42:.985+.17*pick()),h*breadth/radius)*trim
  g.userData.reach=trim
  g.userData.lean=lean
  const buildings=W.solids.filter(b=>(b.kind==='house'||b.kind==='tower'||b.name?.startsWith('Gatehouse'))
    && x>b.x-h&&x<b.X+h&&z>b.z-h&&z<b.Z+h)
  if(!hedge){
    const trunk=mesh(meadowWood(src),getBarkMat(1),0,0,0,g)
    trunk.userData.groveRoot=g.position
    trunk.scale.set(sx,sy,sx)
    if(lean){
      trunk.updateMatrix()
      trunk.matrix.elements[4]=lean*sy
      trunk.matrixAutoUpdate=false
    }
    meadowLayers.trees[profile]=(meadowLayers.trees[profile]||0)+1
  }else meadowLayers.hedges++
  const p=[],uv=[],idx=[],normal=[]
  const exposure=pick()*.034+(hedge?.026:.014)
  for(let j=0;j<s.length;j+=7*step){
    const v=s[j+1]*sy,u=s[j]*sx+lean*v,w=s[j+2]*sx
    const width=s[j+3]*Math.sqrt(sx*sy)*(step===1?.99:step===2?1.23:1.63)
    const r=width*.5
    if(buildings.some(b=>x+u>b.x-.24-r&&x+u<b.X+.24+r&&z+w>b.z-.24-r&&z+w<b.Z+.24+r&&v+y-r<b.top+.27))continue
    const a=s[j+4],ca=Math.cos(a),sa=Math.sin(a),id=p.length/3
    // Sun on mass includes occluding branches. Use a restrained fill for sky
    // on the front of the tree and cooler tones at the base of the canopy.
    const top=clamp((v/h-(hedge?.04:.29))/(hedge?.94:.65))
    const skyFill=(.018+.086*top)*(1.-.60*s[j+6])+.029*clamp(w/(sx*radius))
    const cell=clamp(Math.round((s[j+6]+exposure+skyFill)*31),0,31), q=s[j+5]
    const tx=(swatch&3)*8+(cell&7)+.5*(q&1)
    const ty=(swatch>>2)*4+(cell>>3)+.5*(q>>1)
    for(let k=0;k<4;k++){
      const l=(k===1||k===2),t=k>1
      const ax=l?r:-r,ay=t?r:-r
      const dy=ax*sa+ay*ca
      p.push(u+ax*ca-ay*sa,v+.85*dy,w-.527*dy)
      normal.push(0,.98,.2)
      uv.push((tx+(l?.492:.008))/32,(ty+(t?.492:.008))/8)
    }
    idx.push(id,id+1,id+2,id,id+2,id+3)
    meadowLayers.sprays++
  }
  if(!p.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  const crown=mesh(geo,crownInk(),0,0,0,g)
  crown.userData.groveRoot=g.position
  crown.castShadow=false
}

