// Screen coordinates are CSS pixels. The GPU render target may be downsampled.
const greetButton=document.getElementById('greet'),words=document.getElementById('words')
let speaking=null,readUntil=0,travelStep=0,footSerial=0
function canTalk(a){
  return a.active&&a.radius>0&&Math.abs(a.y-p.y)<.7&&len(a,p)<2
}
function closestNeighbor(){
  if(hidden||overview||over>.1||!population.visible)return null
  let nearest=null,limit=2
  for(const a of people)if(canTalk(a)&&len(a,p)<limit){nearest=a;limit=len(a,p)}
  return nearest
}
function screenAt(a,h){
  const q=new V(a.x,a.y+h,a.z).project(cam)
  return {x:(q.x+1)*innerWidth*.5,y:(1-q.y)*innerHeight*.5}
}
function placeGreeting(){
  if(speaking&&(!canTalk(speaking)||elapsed>=readUntil||hidden||overview))speaking=null
  const a=speaking||closestNeighbor()
  greetButton.hidden=!a||!!speaking
  words.hidden=!speaking
  if(!a)return
  const v=screenAt(a,1.89),el=speaking?words:greetButton
  const inset=speaking?Math.min(168,innerWidth/2):25
  el.style.left=Math.round(clamp(v.x,inset,innerWidth-inset))+'px'
  el.style.top=Math.round(Math.max(speaking?98:45,v.y))+'px'
  if(!speaking)greetButton.setAttribute('aria-label','Chào '+a.name+' (E)')
}
function greet(a=closestNeighbor()){
  if(!a||!canTalk(a))return
  stopTour();quitHint()
  if(speaking===a)speaking=null
  else{
    speaking=a;readUntil=elapsed+3.8
    words.firstElementChild.textContent=a.name
    words.lastElementChild.textContent=a.line
    townAudio.greet(a.first)
  }
  placeGreeting()
}
function tapNeighbor(x,y){
  if(!closestNeighbor())return false
  for(const a of people)if(canTalk(a)){
    const head=screenAt(a,1.88),foot=screenAt(a,0)
    if(Math.abs(x-head.x)<Math.max(22,(foot.y-head.y)*.33)&&y>head.y-12&&y<foot.y+4){
      greet(a);return true
    }
  }
  return false
}
greetButton.onclick=()=>greet()
words.onclick=()=>{speaking=null;placeGreeting()}

const dustCloud=new T.InstancedMesh(unitPlane,new T.MeshBasicMaterial({transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide}),18)
dustCloud.visible=false;dustCloud.frustumCulled=false
scene.add(dustCloud)
const dustPuffs=[]
function footing(q){
  return q.floor.type==='deck'?'wood':q.floor.type==='land'&&pathDist(q.x,q.z)>.04?'grass':'stone'
}
function trailStep(dist){
  if(lead.jumpT>=0||dist<.0001||dist>.65)return
  travelStep+=dist
  const run=lead.speed>4.55
  if(travelStep<(run?1.08:.921))return
  travelStep=0;footSerial++
  const surface=footing(p)
  if(run&&surface!=='wood')dustPuffs.push({x:p.x+(footSerial%2?.105:-.105),y:p.y+.089,z:p.z,t:elapsed,grass:surface==='grass'})
}
function trailFrame(t,night,map){
  while(dustPuffs.length&&(t-dustPuffs[0].t>.34||dustPuffs[0].t>t))dustPuffs.shift()
  dustCloud.count=0
  for(const puff of dustPuffs){
    const u=(t-puff.t)/.34
    for(let j=0;j<4;j++){
      const a=2.4*j+puff.x
      chip.position.set(puff.x+Math.cos(a)*.246*u,puff.y+(.13+j*.028)*Math.sin(u*2.56),puff.z+Math.sin(a)*.174*u)
      chip.quaternion.copy(cam.quaternion)
      chip.scale.setScalar((1-u)*(.062+j*.014))
      chip.updateMatrix()
      dustCloud.setMatrixAt(dustCloud.count,chip.matrix)
      dustCloud.setColorAt(dustCloud.count++,hot.setHex(puff.grass?0xc8bc76:0xf5d29f).multiplyScalar(1-night*.81))
    }
  }
  dustCloud.visible=!!dustCloud.count&&map<.1
  if(dustCloud.count)dustCloud.instanceColor.needsUpdate=dustCloud.instanceMatrix.needsUpdate=true
}
