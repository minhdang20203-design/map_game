// Checkpoint only. No inference about future residents or village-wide coverage.
function auditSmith(){
  const a=residents.find(o=>o.id==='smith')
  const steps=routines.forge.length,probe=visibilityProbe()
  const out={id:a.id,location:[a.x,a.z,a.y],radius:a.radius,fps:a.fps,
    atlas:[atlasImage.naturalWidth,atlasImage.naturalHeight],frames:[],blocked:0,
    anvilBlocked:!stand(W,ax,az,a.y),approach:[],strikes:[],rest:[]}
  const r=W.player.radius+a.radius
  for(let i=0;i<16;i++){
    const angle=TAU*i/16
    const test=d=>stand(W,a.x+Math.cos(angle)*d,a.z+Math.sin(angle)*d,a.y)
    if(!test(r-.001))out.blocked++
    if(test(r+.001))out.approach.push(i)
  }
  window.go(7,0)
  // Walk camera, both party members present, approach from the lane beside the bridge.
  const dx=-1.25,dz=Math.sqrt(2.2**2-dx**2)
  p=stand(W,a.x+dx,a.z+dz,a.y)
  if(!p)throw Error('Cannot stand on the workshop approach')
  followStart()
  Object.assign(lead,p,{f:0,dir:0})
  pivot.set(p.x,p.y,p.z)
  out.observer=[p.x,p.z,p.y]
  out.distance=len(p,a)
  try{
    for(let i=0;i<steps;i++){
      elapsed=(i+.4)/a.fps
      const d=lensWalk(1/30)
      a.man.layers.set(1)
      drawFilm(elapsed,0,d,0)
      a.man.layers.set(0)
      const visible=probe.sample(a)
      if(chips.visible&&!out.frames.at(-1)?.sparks)out.strikes.push(i)
      const sole=a.man.localToWorld(new V(0,.5-a.footY/128,0))
      out.frames.push({tick:i,cell:a.cell-a.first,sparks:chips.visible,visible,footError:sole.distanceTo(new V(a.x,a.y+.02,a.z))})
    }
    for(let i=0;i<routines.rest.length;i++){
      updateResidents((i+.4)/a.fps,2,0)
      out.rest.push({cell:a.cell-a.first,sparks:chips.visible})
    }
    const d=lensWalk(.016)
    const calls=on=>{
      population.visible=on
      render.info.reset()
      lastReflect=-10
      drawFilm(.752,0,d,0)
      return render.info.render.calls
    }
    render.info.autoReset=false
    out.withoutActors=calls(false)
    out.withActors=calls(true)
    out.minimum=Math.min(...out.frames.map(f=>f.visible))
    out.gl=render.getContext().getError()
    return out
  }finally{
    render.info.autoReset=true
    render.info.reset()
    population.visible=true
    a.man.layers.set(0)
    probe.dispose()
    window.go(0,0)
  }
}
