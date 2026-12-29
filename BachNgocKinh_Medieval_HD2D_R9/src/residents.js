// All body frames are 128 px for 2.12 m including transparent padding.
const population=new T.Group(), atlasImage=new Image(), atlasMap=new T.Texture(atlasImage)
population.name='Residents'
scene.add(population)
atlasMap.magFilter=atlasMap.minFilter=T.NearestFilter
atlasMap.colorSpace=T.SRGBColorSpace
atlasMap.generateMipmaps=false
const residentsReady=new Promise((resolve,reject)=>{
  atlasImage.onload=()=>{atlasMap.needsUpdate=true;resolve()}
  atlasImage.onerror=()=>reject(new Error('Missing residents atlas'))
  atlasImage.src=residentsAtlasURI
})
const routines={
  forge:[4,0,1,1,2,3,0,1,2,3,4,4,4,5,4,4,4,4],
  rest:[4,4,4,4,4,5,4,4,4,4,4,4],
  bread:[4,4,0,0,1,1,1,2,2,4,4,5,4,4,3,3,4,3,3,4,4,4,4,4],
  fish:[4,4,4,5,4,4,4,0,0,0,1,1,1,2,2,3,3,2,3,3,0,0,4,4,4,4,4,4,4,4,4],
  watch:[4,4,4,0,0,1,1,1,0,0,0,4,4,5,4,4,4,4,4,4,2,2,2,3,3,4,4,4,4,4,4,4],
  lantern:[4,4,4,0,0,1,1,2,2,2,1,3,3,0,0,4,4,5,4,4,4,4,4,4],
  read:[4,4,4,5,4,0,0,1,1,1,1,1,2,1,1,1,3,3,1,1,1,2,1,1,3,0,4,4],
  sweep:[4,0,0,1,3,2,2,3,1,0,0,1,3,2,2,3,1,4,4,5,4,4],
  hoe:[4,0,0,1,1,2,2,0,0,1,1,2,2,4,4,3,3,3,4,4,5,4,4,4],
  drink:[4,4,4,0,0,1,1,2,2,2,1,0,0,3,3,3,4,4,4,5,4,4,4,4,4],
  nap:[0,0,0,0,0,1,1,0,0,0,0,0,0,1,0,0,2,2,3,3,3,2,0,0,0,0,0,0],
  sit:[0,0,0,0,1,1,1,1,1,0,0,0,0,0],
  swim:[0,0,0,0,1,1,2,2,1,3,3,0,0,0,0,0,1,1,0,0]
}
const residents=residentsData.map(b=>{
  if(b.anim!=='swim'&&!stand(W,b.x,b.z,b.y))throw new Error('Invalid position for '+b.name)
  // Keep local transforms for party lighting, foot anchors and alpha/depth probes.
  const texture=atlasMap.clone()
  const man=new T.Mesh(unitPlane,new T.MeshBasicMaterial({map:texture,alphaTest:.45,side:T.DoubleSide}))
  man.name=b.name
  const shade=makeContactShadow(b.x,b.z,b.y)
  scene.remove(shade)
  return {...b,base:b,man,shade,texture,top:b.y+1.56,cell:-1,active:true,
    flip:b.facing==='SE',phase:b.phase||0,lift:0}
})
const people=residents.filter(a=>a.radius>0)
W.residents=people
// Build the graph with every possible shift, then allow movement through unoccupied places.
const {x:ax,y:ay,z:az}=smithStation
W.solids.push({kind:'box',name:'Đe rèn',x:ax-.293,X:ax+.263,z:az-.22,Z:az+.22,y:0,top:ay+.04})

// All bodies share one draw. Update only vertex transforms, tint and UVs, never the PNG.
function spriteBatch(){
  const count=residents.length, g=new T.BufferGeometry(),indices=[]
  for(let i=0;i<count;i++){const n=i*4;indices.push(n,n+2,n+1,n+2,n+3,n+1)}
  g.setIndex(indices)
  for(const [key,stride] of [['position',3],['color',3],['uv',2]])
    g.setAttribute(key,new T.BufferAttribute(new Float32Array(count*4*stride),stride).setUsage(T.DynamicDrawUsage))
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:atlasMap,side:T.DoubleSide,alphaTest:.45,vertexColors:true}))
  markSpritePixels(mesh)
  mesh.name='Village / atlas'
  const shadows=new T.InstancedMesh(unitPlane,residents[0].shade.material,count)
  shadows.name='Village / contact shadows'
  const scratch=new V(),uv=unitPlane.attributes.uv
  mesh.frustumCulled=shadows.frustumCulled=false
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  population.add(mesh,shadows)
  return ()=>{
    let n=0
    shadows.count=0
    for(const a of residents){
      if(!a.active||!a.man.layers.test(cam.layers))continue
      const {man,shade,texture}=a
      man.updateMatrixWorld(true)
      const c=man.material.color
      for(let i=0;i<4;i++){
        scratch.fromBufferAttribute(unitPlane.attributes.position,i).applyMatrix4(man.matrixWorld)
        g.attributes.position.setXYZ(n,scratch.x,scratch.y,scratch.z)
        g.attributes.color.setXYZ(n,c.r,c.g,c.b)
        g.attributes.uv.setXY(n++,texture.offset.x+texture.repeat.x*uv.getX(i),texture.offset.y+texture.repeat.y*uv.getY(i))
      }
      if(a.anim==='swim')continue
      shade.updateMatrix()
      shadows.setMatrixAt(shadows.count++,shade.matrix)
    }
    g.setDrawRange(0,n*1.5)
    for(const attr of Object.values(g.attributes))attr.needsUpdate=true
    shadows.instanceMatrix.needsUpdate=true
  }
}
const commitActors=spriteBatch()


// Fixed emissive scale for the hot iron only. The apron and face use the town's ambient light.
const chips=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
  color:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending
}),14)
chips.name='Iron scale'

chips.instanceMatrix.setUsage(T.DynamicDrawUsage)
chips.visible=false
population.add(chips)
const chip=new T.Object3D(), hot=new T.Color()
function hammerStrike(a,age,cycle) {
  const {x,y,z}=a.station
  const working=a.cell<a.first+4
  billet.emissiveIntensity=age<0 ? (working ? .59 : .06) : .6+1.28*Math.exp(-age*9)
  chips.visible=age>=0&&age<.31
  if(!chips.visible)return
  for(let i=0;i<chips.count;i++){
    const phase=i*2.4+cycle*1.41
    const dt=Math.max(0,age-.004*(i%4))
    const speedY=1.6+1.76*Math.abs(Math.sin(i*5.03+cycle))
    const vx=Math.cos(phase)*(1.17+(i%4)*.76)
    const vz=Math.sin(phase)*1.15
    const rise=speedY*dt-5.6*dt*dt
    const fade=Math.max(0,1-dt/(.16+.05*(i%4)))
    chip.position.set(x+vx*dt,y+.043+rise,z+vz*dt)
    chip.quaternion.copy(cam.quaternion)
    chip.rotateZ(Math.atan2(speedY-11.2*dt,vx))
    chip.scale.set((.09+(i%3)*.021)*fade,.029*Math.sqrt(fade),1)
    chip.updateMatrix()
    chips.setMatrixAt(i,chip.matrix)
    chips.setColorAt(i,hot.setRGB(1,.12+.68*fade,.01+.16*fade))
  }
  chips.computeBoundingSphere()
  chips.instanceColor.needsUpdate=chips.instanceMatrix.needsUpdate=true
}

// Ellipses stay in open water between the actual lily pad meshes.
function swimAt(a,t){
  const angle=t*.33+a.slot*TAU/3
  a.x=.12+2.08*Math.cos(angle)
  a.z=8.6+1.31*Math.sin(angle)
  a.y=lakeY+.009+.012*Math.cos(t*3+a.phase)
  a.flip=Math.sin(angle)<0
}
const wakeRings=new T.InstancedMesh(new T.RingGeometry(.94,1,28,1,.18,TAU-.36),
  new T.MeshBasicMaterial({transparent:true,opacity:.52,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),6)
wakeRings.boundingSphere=new T.Sphere(new V(.12,lakeY,8.6),3.1)
population.add(wakeRings)
function duckWake(a,t){
  for(let i=0;i<2;i++){
    const life=(t*.71+a.phase+i*.5)%1, k=2*a.slot+i
    const past={slot:a.slot}
    swimAt(past,t-life*1.26)
    chip.position.set(past.x,lakeY+.024,past.z)
    chip.rotation.set(-PI/2,0,past.flip?0:PI)
    chip.scale.set(.25+life*.32,.16+life*.32,1)
    chip.updateMatrix()
    wakeRings.setMatrixAt(k,chip.matrix)
    wakeRings.setColorAt(k,hot.setRGB(.4,.81,.9).multiplyScalar(1-life))
  }
  wakeRings.instanceMatrix.needsUpdate=wakeRings.instanceColor.needsUpdate=true
}
function peckAt(a,t,asleep){
  const angle=a.slot*TAU/3+(asleep?0:t*.36+.49*Math.sin(t*.72))
  a.x=a.base.x+.79*Math.cos(angle)
  a.z=a.base.z-.25+.393*Math.sin(angle)
  a.flip=Math.sin(angle)<0
  const beat=Math.floor((t+a.phase)*a.fps)
  return asleep ? 3 : Math.cos(t*.72)<-.48 ? [0,2,2,0][beat%4] : beat%2
}
function resetCreatures(){
  for(const a of residents){
    if(a.radius)continue
    a.x=a.base.x;a.z=a.base.z;a.lift=0
    a.flight=null;a.chase=null;a.returning=false;a.near=false;a.lastT=null
    a.flip=a.facing==='SE'
  }
}
function doveAt(a,t,roost){
  const close=Math.abs(p.y-a.y)<1.4&&len(p,a.base)<2.5
  if(close&&!a.near&&a.flight==null&&!roost)a.flight=t
  a.near=close
  if(roost){
    // Settle in the sheltered strip along the side of the cathedral court.
    a.flight=null;a.lift=0
    a.x=-5.55+.6*a.slot;a.z=-19.8+.2*(a.slot%2)
    return 14+[0,0,1,1,2,2,2,2][Math.floor(t*4+a.phase)%8]
  }
  a.x=a.base.x;a.z=a.base.z;a.lift=0
  if(a.flight!=null){
    const u=clamp((t-a.flight)/3.65)
    if(u<1){
      const angle=u*TAU,arc=Math.sin(PI*u),side=a.slot===1||a.slot===0?1:-1
      a.x+=side*arc*(1.08+.30*[0,1,0,1][a.slot])
      a.z+=.79*Math.sin(angle)
      a.lift=arc*(1.93+.22*a.slot)
      a.flip=(u<.5)===(side===1)
      return 2+Math.floor((t+a.phase)*a.fps)%2
    }
    a.flight=null
  }
  a.flip=a.facing==='SE'
  return [0,0,0,0,1,1,0,0,1,1,0,0,0,0,0,0,0][Math.floor((t+a.phase)*a.fps)%17]
}
function dogAt(a,t,tick){
  const dt=clamp(t-(a.lastT??t),0,.085),d=len(a,p)
  a.lastT=t
  const near=Math.abs(a.y-p.y)<.6&&d<2.8
  if(near&&!a.near&&a.chase==null&&!a.returning)a.chase=t
  a.near=near
  if(a.chase!=null&&(t-a.chase>3.85||len(p,a.base)>4.5)){
    a.chase=null;a.returning=true
  }
  if(a.returning&&len(a,a.base)<.08)a.returning=false
  let goal=a.returning?a.base:null
  if(a.chase!=null&&d>1.05)goal=p
  if(a.chase!=null&&d<.72)goal={x:a.x+(a.x-p.x||.4),z:a.z+(a.z-p.z)}
  if(goal&&dt){
    const d=len(a,goal)||1, step=Math.min(dt*3.55,d)
    const nx=(goal.x-a.x)/d,nz=(goal.z-a.z)/d
    const dest=move(W,a,nx*step,nz*step)
    if(len(dest,a)>.001){
      if(Math.abs(nx)>.08)a.flip=nx>0
      a.x=dest.x;a.y=dest.y;a.z=dest.z
      return 2+tick%2
    }
  }
  if(d>.5)a.flip=p.x>a.x
  return routines.sit[tick%routines.sit.length]
}

// A thin line from the animated rod tip to the float beyond the end of the pier.
const fishingCord=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),
  new T.LineBasicMaterial({color:0xf1dfae,transparent:true,opacity:.8}))
const floatTip=new T.Mesh(new T.SphereGeometry(.067,8,6),new T.MeshBasicMaterial({color:0xff6638}))
fishingCord.frustumCulled=false
population.add(fishingCord,floatTip)
const tips=[[25,39],[21,89],[32,28],[21,44],[25,44],[23,44]]
const fishingPier=W.floors.find(f=>f.name==='East Timber Dock')
const rodTip=new V()
function castLine(a,t){
  const [x,y]=tips[a.cell-a.first]
  rodTip.set((a.flip?-1:1)*(x/128-.5),.5-y/128,0)
  a.man.localToWorld(rodTip)
  // A sprite has no forward reach. Lift the socket along the viewing ray to
  // the water side of the pier, retaining the exact projected tip pixel.
  const waterZ=fishingPier.Z+.38
  // The entire pier is behind the camera on far northern views.
  fishingCord.visible=floatTip.visible=cam.position.z>waterZ+.05
  if(!fishingCord.visible)return
  const reach=waterZ-rodTip.z
  if(reach>0)rodTip.lerp(cam.position,reach/(cam.position.z-rodTip.z))
  const rise=a.cell-a.first===2?.117:0
  floatTip.position.set(rodTip.x,lakeY+.046+.03*Math.sin(4*t)+rise,rodTip.z)
  const v=fishingCord.geometry.attributes.position
  v.setXYZ(0,rodTip.x,rodTip.y,rodTip.z)
  v.setXYZ(1,rodTip.x,floatTip.position.y,rodTip.z)
  v.needsUpdate=true
}

// The light belongs to the lantern glass alone, not the guard's body.
const handLights=new T.InstancedMesh(unitPlane,new T.MeshBasicMaterial({map:haze,color:0xffa536,
  blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.72,side:T.DoubleSide}),2)
handLights.boundingSphere=new T.Sphere(new V(0,4.6,-13.5),7.6)
population.add(handLights)
const lampSockets=[[53,52],[71,120],[75,135],[35,75],[44,55],[44,55]]
function lightLantern(a,pose,t){
  const [dx,dy]=lampSockets[pose]
  chip.position.set((a.flip?-1:1)*dx*.311/128,.5-(a.footY-dy*.311)/128,.026)
  a.man.localToWorld(chip.position)
  chip.quaternion.copy(cam.quaternion)
  chip.scale.setScalar(.72+.038*Math.sin(t*6+a.phase))
  chip.updateMatrix()
  handLights.setMatrixAt(handLights.count++,chip.matrix)
  handLights.instanceMatrix.needsUpdate=true
}
const swept=new T.InstancedMesh(unitPlane,new T.MeshBasicMaterial({side:T.DoubleSide}),8)
swept.boundingSphere=new T.Sphere(new V(2.6,3.96,-21.28),.88)
population.add(swept)
function sweepLeaves(a,t,working){
  const beat=((t+a.phase)*a.fps)%routines.sweep.length
  for(let j=0;j<swept.count;j++){
    const u=working ? T.MathUtils.smoothstep(beat%8-j*.09,2,4.6) : 1
    const scatter=working&&beat<16?Math.sin(u*PI):0
    chip.position.set(a.x+.78+.13*Math.cos(j*4)-scatter*.45,.034+a.y+scatter*(.07+.015*j),a.z+.22+.14*Math.sin(6.8*j))
    chip.rotation.set(-PI*.5+scatter*j,0,3*j+scatter)
    chip.scale.set(.058+(j%3)*.017,.046,1)
    chip.updateMatrix()
    swept.setMatrixAt(j,chip.matrix);swept.setColorAt(j,hot.setHex([0xaa4217,0xdd7728,0xe6a239][j%3]))
  }
  swept.instanceMatrix.needsUpdate=swept.instanceColor.needsUpdate=true
}
function residentPeriod(moodVal){
  return moodVal<.5?'day':moodVal<1.5?'dusk':'night'
}
function syncShift(moodVal){
  const period=residentPeriod(moodVal)
  for(const a of people){
    if(a[period]==='home')a.active=false
    else if(!a.active&&partyActors.every(b=>len(a,b)>=W.player.radius+a.radius))a.active=true
  }
}
function updateResidents(t,moodVal,aerial){
  const frame=spriteFrame(moodVal,aerial),period=residentPeriod(moodVal)
  syncShift(moodVal)
  handLights.count=0
  for(const a of residents){
    const job=a[period]
    if(!a.active)continue
    const seq=routines[job],beat=(t+a.phase)*a.fps,tick=Math.floor(beat)
    let offset
    if(a.anim==='swim'){swimAt(a,t);duckWake(a,t)}
    if(a.anim==='peck')offset=peckAt(a,t,job==='nest')
    else if(a.anim==='dove')offset=doveAt(a,t,job==='roost')
    else if(a.anim==='sit')offset=dogAt(a,t,tick)
    else offset=seq[tick%seq.length]+(job==='lantern'?6:0)
    if(a.radius){
      a.engaged=aerial<.1&&canTalk(a)
      a.flip=a.engaged?p.x>a.x:a.facing==='SE'
      // Facing away from the anvil, stay in the resting pose until the visitor leaves.
      if(a.engaged&&(a.anim==='forge'&&a.flip||speaking===a))offset=(job==='lantern'?6:0)+(tick%18===16?5:4)
    }
    a.cell=a.first+offset
    a.texture.repeat.set(a.flip ? -.1 : .1,1/9)
    a.texture.offset.set((a.cell%10+Number(a.flip))/10,1-(Math.floor(a.cell/10)+1)/9)
    const shadeScale=a.radius ? .88 : a.anim==='sit' ? .52 : a.anim==='nap' ? .42 : .31
    poseTownSprite(a,frame,a.footY,a.lift,0,.93,shadeScale)
    if(job==='lantern')lightLantern(a,offset-6,t)
    if(a.anim==='sweep')sweepLeaves(a,t,job==='sweep')
    if(a.anim==='fish')castLine(a,t)
    if(a.anim==='forge'){
      const index=tick%seq.length
      const impact=seq[index]===2?tick:seq[(index+seq.length-1)%seq.length]===2?tick-1:-1
      hammerStrike(a,impact<0||a.flip||speaking===a?-1:(beat-impact)/a.fps,impact)
    }
  }
  commitActors()
}
