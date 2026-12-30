// Placement uses independent deterministic streams, so detail passes never move a landmark.
function artRoll(s) {
  return () => ((s = Math.imul(s,1664525) + 1013904223 >>> 0) / 4294967296)
}
function gardens() {
  const rand=artRoll(64227), between=(a,b)=>a+(b-a)*rand()
  const occupied=new Set()
  const lanes=[]
  for(const route of paths)for(let i=1;i<route.length;i++){
    const [x,z,y]=route[i-1],[endX,endZ,endY,allowed]=route[i]
    if(allowed===false||y!==endY)continue
    const u=endX-x,v=endZ-z
    lanes.push({x,z,y,u,v,length2:u*u+v*v||1})
  }
  // Allow only the actual card footprint plus player radius. Small plants can
  // approach the path more closely than a broad fern on the same stretch.
  function nearWalk(x,z,y,height) {
    const limit=W.player.radius+.707*height+.026
    return lanes.some(l=>{
      if(Math.abs(l.y-y)>.15)return false
      const u=x-l.x,v=z-l.z,t=clamp((u*l.u+v*l.v)/l.length2)
      return (u-t*l.u)**2+(v-t*l.v)**2<limit*limit
    })
  }
  let count=0
  const solids=W.solids.filter(b=>b.kind!=='water')
  const perimeter=solids.filter(b=>['house','tree','tower','box'].includes(b.kind))
  function plant(x,z,habitat,flower=-1) {
    const y=groundLevel(x,z)
    if(y==null) return false
    const d=pathDist(x,z), edge=habitat==='edge'
    const waver=d+.22*Math.sin(x*2.3+z*1.9)+between(-.18,.24)
    if(edge ? (d<-.12||d>.36||waver<.016) : waver<=.28)return false
    if(solids.some(b=>y>=b.y-.04&&y<b.top+.06&&inside(b,x,z)))return false
    const cell=Math.floor(x*7)+Math.floor(z*7)*512
    if(occupied.has(cell))return false
    const height=edge?between(.18,.28):between(.46,.805)*(habitat==='base'?.91:1.1)
    if(nearWalk(x,z,y,height))return false
    occupied.add(cell)
    const k=flower>=0?flower:rand()<.66?0:3
    const sprig=board(plantMaterial(k),x,y+height*.454-.019,z,height*4/3,height,between(-.69,.69))
    sprig.rotation.x=between(-.30,-.11)
    if(rand()<.5)sprig.scale.x*=-1
    // Open up the old dense cards for physical blades and flowers.
    // Short, irregular undergrowth only. Curved blades, not upright sheets,
    // carry the outlines of the banks and herb beds at gameplay zoom.
    const cover=groundCover(x,z)[1]
    const shrink=(k===3?.53:k===0?.35:.44)*(.57+.43*cover)
    sprig.scale.multiplyScalar(shrink)
    sprig.position.y-=height*.454*(1-shrink)
    sprig.castShadow=false
    sprig.receiveShadow=true
    floraStats.gardens[k]++
    floraStats.herbs[k]++
    count++
    return true
  }
  function clusterSite() {
    const q=rand()
    if(q<.26) {
      const s=rand()<.5?-1:1
      return [s*between(5.55,6.58),between(-8.38,9.9)]
    }
    if(q<.44) {
      const s=rand()<.5?-1:1
      return [s*between(5.6,21.7),rand()<.5?between(-9.27,-8.54):between(-.95,-.26)]
    }
    if(q<.52) {
      const a=rand()*TAU,r=between(1,1.96)
      return [7.6+Math.cos(a)*r,7.5+Math.sin(a)*r]
    }
    const b=perimeter[Math.floor(rand()*perimeter.length)]
    const h=rand()<.5, margin=between(.025,.78)
    return [h?between(b.x,b.X):rand()<.5?b.x-margin:b.X+margin,
            h?rand()<.5?b.z-margin:b.Z+margin:between(b.z,b.Z)]
  }
  // A single flowering species per patch, most abundant below the canopy and along walls.
  let bloomCount=0
  for(let i=0;i<1800&&bloomCount<1129;i++){
    const [x,z]=clusterSite(),k=[1,2,4,5][Math.floor(rand()*4)],n=4+Math.floor(rand()*8)
    for(let j=0;j<n&&bloomCount<1129;j++){
      const a=j*2.4,r=.83*Math.sqrt(rand())
      if(plant(x+Math.cos(a)*r,z+Math.sin(a)*r*.72,'bloom',k))bloomCount++
    }
  }
  for(let i=0;i<8400&&count<2670;i++)
    plant(between(-21.9,21.9),between(-22,15.42),'base')
  for(let i=0;i<21500&&count<2940;i++)
    plant(between(-21.9,21.9),between(-21,11),'edge')
  // Reserve fringe space for the planted retaining walls. Keep the original flower patches.
  for(let i=0;i<6500&&count<3090;i++)plant(...clusterSite(),'fringe')
  // Batch combines these cards into six material groups in layer 10.
  for(const side of [-1,1]){
    for(const [lo,hi,z] of [[5.6,12.14,-8.53],[16.25,21.7,-1.06]])
      for(let x=lo;x<hi;x+=between(.36,.87)){
        const h=between(.23,.56)
        bush(x*side,3.77,z,h)
        if(rand()<.59)board(archM.ivy,x*side,3.8-h*.27,z+.09,h*1.22,h*.86)
      }
  }
}
