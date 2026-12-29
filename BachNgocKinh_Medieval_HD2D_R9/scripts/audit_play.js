// Playability audit over EVERY reachable navigation node, foliage included (tour samples alone miss most of the map).
function auditPlay(){
  setMap(false);over=0;zoom=zoomGoal=1;scene.updateMatrixWorld(true)
  const parts=[],cache=new Map(),rc=new T.Raycaster(),down=new V(0,-1,0)
  const collect=(root,layer)=>root.traverse(o=>{
    if(o.isMesh&&!o.material.userData.shadowOnly)parts.push({o,layer,leaf:!!o.material.alphaTest,box:new T.Box3().setFromObject(o)})
  })
  for(const [name,g] of townLayers)if(parseInt(name,10)!==14)collect(g,parseInt(name,10))
  for(const g of [wheel,boat])collect(g,8)
  const solidTexel=(m,uv)=>{
    const t=m.map
    if(!m.alphaTest||!t?.image)return true
    let c=cache.get(t)
    if(!c){
      const w=t.image.naturalWidth||t.image.width,h=t.image.naturalHeight||t.image.height,ctx=sheet(w,h)
      ctx.drawImage(t.image,0,0);cache.set(t,c={w,h,d:ctx.getImageData(0,0,w,h).data})
    }
    const u=uv.x*t.repeat.x+t.offset.x,v=uv.y*t.repeat.y+t.offset.y
    const x=Math.min(c.w-1,Math.floor((u-Math.floor(u))*c.w)),y=Math.min(c.h-1,Math.floor((1-v+Math.floor(v))*c.h))
    return c.d[(y*c.w+x)*4+3]/255>m.alphaTest
  }
  const probe=visibilityProbe(),occluded=[],hidden=[],bodyHits=[];let sampled=0
  for(const a of navNodes.values()){
    // 1. solid meshes crossing the body above step height
    rc.set(new V(a.x,a.y+1.6,a.z),down);rc.far=1.6-W.player.step
    const near=parts.filter(({leaf,box:b})=>!leaf&&a.x>=b.min.x&&a.x<=b.max.x&&a.z>=b.min.z&&a.z<=b.max.z&&b.max.y>a.y+W.player.step&&b.min.y<a.y+1.6)
    const hit=rc.intersectObjects(near.map(q=>q.o),false)[0]
    if(hit)bodyHits.push([a.x,a.z,a.y,hit.object.name])
    // 2. line of sight from the real play camera, every metre
    if(a.i%2||a.j%2)continue
    const g=stand(W,a.x,a.z,a.y);if(!g)continue
    p=g;Object.assign(lead,p,{dir:0,f:0});pivot.set(p.x,p.y,p.z)
    const distance=lensWalk(5);sampled++
    const right=new V().setFromMatrixColumn(cam.matrixWorld,0)
    let blocked=0,by=''
    for(const h of [.35,.8,1.25,1.65])for(const s of [-.28,.28]){
      const from=new V(p.x,p.y+h,p.z).addScaledVector(right,s),dir=cam.position.clone().sub(from),far=dir.length();dir.normalize()
      rc.set(from.addScaledVector(dir,.12),dir);rc.far=far-.5
      const seen=rc.intersectObjects(parts.filter(q=>rc.ray.intersectsBox(q.box)).map(q=>q.o),false).find(t=>solidTexel(t.object.material,t.uv))
      if(seen){blocked++;by=seen.object.name}
    }
    if(blocked>=4){
      // A ray hit is still recorded. It now requires an actual sprite coverage check.
      sceneryOnly(elapsed,0,distance)
      const masks={},shown=probe.sample(lead,masks)
      const mark={x:a.x,z:a.z,y:a.y,blocked:blocked/8,by,shown,...masks}
      occluded.push(mark)
      if(shown<=.5)hidden.push(mark)
    }
  }
  probe.dispose()
  // 3. leaf cards piercing a roof
  const roofs=parts.filter(q=>!q.leaf&&(q.layer===6||q.layer===7)).map(q=>q.o),pierced=[]
  const houses=W.solids.filter(b=>['house','tower'].includes(b.kind)||b.name?.startsWith('Gatehouse'))
  for(const {o,layer,leaf,box} of parts){
    if(!leaf||layer<9||layer>12)continue
    const P=o.geometry.attributes.position
    for(const h of houses){
      if(box.max.x<h.x||box.min.x>h.X||box.max.z<h.z||box.min.z>h.Z||box.max.y<h.y+1.5)continue
      for(let k=0;k+3<P.count;k+=4){
        const v=[0,1,2,3].map(j=>new V().fromBufferAttribute(P,k+j)),c=v.reduce((s,q)=>s.add(q),new V()).multiplyScalar(.25)
        if(c.x<h.x+.15||c.x>h.X-.15||c.z<h.z+.15||c.z>h.Z-.15)continue
        let above=0,below=0
        for(const q of [c,...v.map(q=>q.lerp(c,.3))]){
          rc.set(new V(q.x,30,q.z),down);rc.far=30
          const t=rc.intersectObjects(roofs,false)[0]
          if(t)q.y<t.point.y-.05?below++:q.y>t.point.y+.05&&above++
        }
        if(above&&below)pierced.push([h.name,o.name,+c.x.toFixed(1),+c.y.toFixed(1),+c.z.toFixed(1)])
      }
    }
  }
  warp(0)
  return {streetCount,nodes:navNodes.size,sampled,occluded:occluded.length,hidden:hidden.length,hiddenRatio:+(hidden.length/sampled).toFixed(4),bodyHits:bodyHits.length,pierced:pierced.length,
    list:{occluded,hidden,bodyHits,pierced}}
}
