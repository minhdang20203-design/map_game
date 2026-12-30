// Compare the alpha-tested sprite with actual opaque depth in the WebGL pass.
function visibilityProbe(){
  const w=canvas.width,h=canvas.height,mask=new T.WebGLRenderTarget(w,h,{depthBuffer:false})
  const probeScene=new T.Scene(),m=new T.MeshBasicMaterial({side:T.DoubleSide,alphaTest:.45})
  const probe=new T.Mesh(lead.man.geometry,m)
  probeScene.add(probe)
  m.onBeforeCompile=s=>{
    s.uniforms.obstacles={value:filmTarget.depthTexture}
    s.fragmentShader='uniform sampler2D obstacles;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
      #include <alphatest_fragment>
      float wall=texelFetch(obstacles,ivec2(gl_FragCoord.xy),0).x;
      gl_FragColor=vec4(1.0, step(gl_FragCoord.z,wall+0.00000018),0.0,1.0);
      return;`)
  }
  const sample=(a,coverage=null)=>{
    const v=a.man.position.clone().project(cam)
    const r=Math.ceil(1.15*h/(2*Math.tan(cam.fov*PI/360)*(-a.man.position.clone().applyMatrix4(cam.matrixWorldInverse).z)))
    const x=Math.floor((1+v.x)*w*.5)-r,y=Math.floor((1+v.y)*h*.5)-r
    if(x<0||y<0||x+2*r>w||y+2*r>h)return 0
    probe.position.copy(a.man.position);probe.quaternion.copy(a.man.quaternion);probe.scale.copy(a.man.scale)
    m.map=a.man.material.map
    render.setRenderTarget(mask);render.render(probeScene,cam)
    const data=new Uint8Array(16*r*r)
    render.readRenderTargetPixels(mask,x,y,2*r,2*r,data)
    let fade=null
    if(coverage&&a.ghost.visible&&cam.layers.test(a.ghost.layers)){
      // Keep the scene depth/stencil and isolate the real blend pass on transparent black.
      const previous=render.autoClear,alpha=render.getClearAlpha()
      fade=new Uint8Array(data.length)
      try{
        render.autoClear=false;render.setRenderTarget(filmTarget)
        render.setClearAlpha(0);render.clear(true,false,false)
        render.render(a.ghost,cam)
        render.readRenderTargetPixels(filmTarget,x,y,2*r,2*r,fade)
      }finally{render.autoClear=previous;render.setClearAlpha(alpha)}
    }
    let visible=0,total=0,faded=0
    for(let i=0;i<data.length;i+=4)if(data[i]===255){
      total++
      if(data[i+1]===255)visible++
      else if(fade&&Math.abs(fade[i+3]/255-OCCLUDED_ALPHA)<.008)faded++
    }
    if(coverage)Object.assign(coverage,{total,direct:visible,faded})
    visible+=faded
    render.setRenderTarget(null)
    return total?+(visible/total).toFixed(4):0
  }
  return {sample,dispose(){mask.dispose();m.dispose()}}
}

// Test both walking directions with the real party, sprite alpha and camera.
// Preserve direct line-of-sight measurements and verify the actual faded pixels separately.
function sceneryOnly(t,light,d){
  cam.layers.disable(FADE_LAYER)
  for(const a of partyActors)a.man.visible=false
  try{drawFilm(t,light,d,0)}
  finally{
    cam.layers.enable(FADE_LAYER)
    for(const a of partyActors)a.man.visible=true
  }
}
function auditEntry(){
  const floor=W.floors.find(f=>f.risers),count=floor.risers
  const cheeks=W.solids.filter(b=>b.edge==='cheek').sort((a,b)=>a.x-b.x)
  const opening=cheeks[1].x-cheeks[0].X
  const threshold=W.spots.find(s=>s[0]==='Cửa Giáo Đường')
  const door=coords(threshold.slice(1)),origin=coords(W.spots[4].slice(1))
  const gate=W.solids.find(b=>b.name==='Gatehouse West Tower')
  const checks={risers:count,rise:(floor.y-floor.end)/count,going:(floor.Z-floor.z)/count,
    courtDepth:gate.z-floor.Z,opening,centerWidth:opening-2*W.player.radius,
    stand:!!stand(W,door.x,door.z,door.y),walkSamples:0,invalid:0,turns:0,frames:[],blockedByWorld:0,occludedByWorld:0}
  for(const x of [-.90,-.45,0,.45,.90]){
    let y=origin.y
    for(let j=0;j<=250;j++){
      const pt=stand(W,x,mix(origin.z,door.z,j/250),y)
      if(!pt)checks.invalid++
      else y=pt.y
      checks.walkSamples++
    }
  }
  window.go(4,0)
  const {sample,dispose}=visibilityProbe()
  const dt=1/30
  for(const goal of [door,origin]){
    path=navigate(goal)
    for(let frame=0;frame<200&&path.length;frame++){
      elapsed+=dt
      advance(dt)
      const d=lensWalk(dt)
      if(frame%4&&path.length)continue
      // Use the unmodified game shaders for the environment. Exclude party-on-party overlap.
      sceneryOnly(elapsed,0,d)
      const masks=[{},{}],fractions=partyActors.map((a,i)=>sample(a,masks[i]))
      const direct=masks.map(v=>v.total?+(v.direct/v.total).toFixed(4):0)
      checks.frames.push({z:+p.z.toFixed(3),fractions,direct,masks})
      checks.occludedByWorld+=direct.filter(v=>v<=.5).length
      checks.blockedByWorld+=fractions.filter(v=>v<=.5).length
    }
    if(len(p,goal)<.035&&Math.abs(p.y-goal.y)<.03)checks.turns++
  }
  checks.minimum=Math.min(...checks.frames.flatMap(f=>f.fractions))
  checks.gl=render.getContext().getError()
  dispose();window.go(0,0)
  return checks
}
