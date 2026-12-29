// GPU depth/alpha from the normal walk camera, also used by the gate and forge tests.
function auditLife(){
  const probe=visibilityProbe()
  const out={views:[],portraits:[],overlap:[],offGround:[],badWater:[],shifts:[],minPad:10,minBoat:10}
  try{
    for(let i=0;i<10;i++){
      window.go(i,0,1.6)
      const seen={}
      for(const a of residents)if(a.active){
        const v=probe.sample(a)
        if(v>=.75)seen[a.id]=v
      }
      out.views.push({spot:W.spots[i][0],seen})
    }
    for(const a of people){
      window.go(0,a.day==='home'?2:0)
      const info={id:a.id,x:a.x,z:a.z,y:a.y,minimum:0,attempts:[]}
      const offsets=a.id==='angler'?[T.MathUtils.degToRad(-76),-2.3,2.1]:[-.67,.67,-1.06,1.06,-1.91,1.91,-2.31,2.31]
      for(const angle of offsets){
        const mark=stand(W,a.x+2.2*Math.sin(angle),a.z+2.2*Math.cos(angle),a.y)
        if(!mark||Math.abs(mark.y-a.y)>.02)continue
        p=mark;followStart()
        Object.assign(lead,p,{f:0,dir:0});pivot.set(p.x,p.y,p.z)
        const seen=[]
        const seq=routines[a[residentPeriod(mood)]]
        for(const cell of [0,1,2,3,4,5]){
          elapsed=(seq.indexOf(cell)+.38)/a.fps-a.phase
          while(elapsed<0)elapsed+=seq.length/a.fps
          const d=lensWalk(.016)
          a.man.layers.set(1)
          drawFilm(elapsed,mood,d,0)
          a.man.layers.set(0)
          seen.push(probe.sample(a))
        }
        const min=Math.min(...seen)
        info.attempts.push({x:p.x,z:p.z,seen})
        if(min>info.minimum){info.minimum=min;info.distance=len(p,a)}
        if(min>=.75)break
      }
      out.portraits.push(info)
    }
    for(let m=0;m<3;m++){
      window.go(0,m)
      const current=residents.filter(a=>a.active)
      out.shifts.push({time:m,present:current.map(a=>a.id),activeJobs:current.map(a=>a[residentPeriod(m)])})
      for(const a of current.filter(a=>a.radius)){
        const g=stand({...W,residents:[]},a.x,a.z,a.y)
        if(!g||Math.abs(a.y-g.y)>.01||stand(W,a.x,a.z,a.y))out.offGround.push(a.id)
      }
      const ducks=current.filter(a=>a.anim==='swim')
      for(let i=0;i<=420;i++){
        const t=i/10
        for(const a of ducks){
          swimAt(a,t)
          const pad=Math.min(...lilyFootprints.map(q=>len(a,q)-q.r-.38))
          const hull=Math.hypot(Math.max(0,Math.abs(a.x-boat.position.x)-2.35),Math.max(0,Math.abs(a.z-boat.position.z)-1.1))-.38
          out.minPad=Math.min(out.minPad,pad);out.minBoat=Math.min(out.minBoat,hull)
          if(hull<=0||pad<=0||Math.abs(a.y-lakeY)>.04)out.badWater.push(a.id)
        }
        for(const a of current.filter(a=>a.anim==='peck')){
          peckAt(a,t,m===2)
          if(!stand(W,a.x,a.z,a.y)||len(a,a.base)>1)out.offGround.push(a.id)
        }
        for(const [j,a] of current.entries())for(let k=0;k<j;k++){
          const b=current[k],d=Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)
          if(d<(a.radius||.19)+(b.radius||.19))out.overlap.push([a.id,b.id])
        }
      }
    }
    window.go(5,0,0)
    const pigeon=residents.find(a=>a.id==='dove0')
    p=stand(W,1.5,-16.3,3.8)
    doveAt(pigeon,0,false)
    doveAt(pigeon,1.8,false);out.flight=pigeon.lift
    doveAt(pigeon,4,false);out.landed=!pigeon.lift&&len(pigeon,pigeon.base)<.01
    window.go(7,0,0)
    const dog=residents.find(a=>a.id==='dog')
    for(let i=1;i<=180;i++){
      dogAt(dog,i/30,i)
      if(i===26)out.follow=len(dog,dog.base)
    }
    out.returned=len(dog,dog.base)
    out.gl=render.getContext().getError()
    return out
  }finally{
    for(const a of residents)a.man.layers.set(0)
    probe.dispose()
    window.go(0,0)
  }
}
