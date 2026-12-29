// Inspect the live gate atlas and the geometry used for the fishing line.
function auditDetails(){
  const phases=[new Set(),new Set()],trails=Array.from({length:6},()=>new Set())
  let outOfPhase=0
  const fire=gateFire.fire,atlas=fire.material.map.image,ink=atlas.getContext('2d')
  const images=new Set()
  for(let i=0;i<4;i++)images.add(ink.getImageData(i*16,0,16,20).data.join(','))
  for(let i=0;i<60;i++){
    gateFire.update(i/30)
    const {uv,position}=fire.geometry.attributes
    const frames=phases.map((set,s)=>{
      const f=Math.round(uv.getX(16*s)*4)
      set.add(f)
      for(let j=0;j<3;j++)trails[3*s+j].add(position.getY(16*s+4+j*4))
      return f
    })
    if(frames[0]!==frames[1])outOfPhase++
  }
  window.go(8,0)
  cameraShot({aim:[9.65,.45,14.31],distance:9.84,pitch:.402,yaw:.068},0)
  const a=residents.find(a=>a.id==='angler'),casts=[],rc=new T.Raycaster()
  for(const flip of [false,true])for(let i=0;i<6;i++){
    a.cell=a.first+i;a.flip=flip
    castLine(a,1)
    const vertices=fishingCord.geometry.attributes.position
    const top=new V().fromBufferAttribute(vertices,0),end=new V().fromBufferAttribute(vertices,1)
    const [x,y]=tips[i],socket=a.man.localToWorld(new V((flip?-1:1)*(x/128-.5),.5-y/128,0))
    rc.set(top,new V(0,-1,0));rc.far=top.y-lakeY
    const hits=rc.intersectObjects([layerById(3),layerById(8)],true)
    const screenError=top.clone().project(cam).sub(socket.project(cam))
    casts.push({frame:i,flip,hits:hits.length,drop:top.y-end.y,clearance:end.z-fishingPier.Z,
      vertical:top.x===end.x&&top.z===end.z,attached:end.distanceTo(floatTip.position)<.00001,
      tipErrorPx:.5*Math.hypot(screenError.x*canvas.width,screenError.y*canvas.height)})
  }
  window.go(0,0)
  return {uniqueFrames:images.size,frames:phases.map(s=>[...s].sort()),outOfPhase,
    movingSparks:trails.filter(s=>s.size>1).length,casts,gl:render.getContext().getError()}
}

// Additional census, independent of auditPlay's 4/8 geometry candidate filter.
// All actors stay in the normal depth/stencil pass. A second read, only for
// unresolved points, identifies whether another resident is in front.
function auditCoverage(){
  window.go(0,0,1.6)
  setMap(false);over=0;zoom=zoomGoal=1;scene.updateMatrixWorld(true)
  const probe=visibilityProbe(),points=[]
  try{
    for(const a of navNodes.values()){
      if(a.i%2||a.j%2)continue
      const g=stand(W,a.x,a.z,a.y);if(!g)continue
      p=g;Object.assign(lead,p,{dir:0,f:0});pivot.set(p.x,p.y,p.z)
      const distance=lensWalk(5),mark={x:a.x,z:a.z,y:a.y}
      sceneryOnly(elapsed,0,distance)
      mark.shown=probe.sample(lead,mark)
      points.push(mark)
      if(mark.shown<=.5){
        const old=population.visible
        try{
          population.visible=false
          sceneryOnly(elapsed,0,distance)
          mark.withoutResidents=probe.sample(lead,{})
        }finally{population.visible=old}
      }
    }
    const blocked=points.filter(a=>a.total>0&&2*a.direct<=a.total)
    const hidden=points.filter(a=>a.shown<=.5)
    return {sampled:points.length,measured:points.filter(a=>a.total>0).length,
      directObscured:blocked.length,fullyObscured:blocked.filter(a=>!a.direct).length,
      recoveredByFade:blocked.filter(a=>a.faded&&a.shown>.5).length,
      hidden,gl:render.getContext().getError(),points}
  }finally{probe.dispose();window.go(0,0)}
}
