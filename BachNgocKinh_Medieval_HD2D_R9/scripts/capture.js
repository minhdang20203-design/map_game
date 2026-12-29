// Included under ?test only. These frames use the very same render and post passes as play.
function cameraShot({aim, yaw=.068, pitch=.49, distance, fov=26},time) {
  cam.fov=fov
  cam.updateProjectionMatrix()
  const target=new V(...aim),r=distance*Math.cos(pitch)
  cam.position.copy(target).add(new V(Math.sin(yaw)*r,distance*Math.sin(pitch),Math.cos(yaw)*r))
  cam.lookAt(target)
  cam.updateMatrixWorld()
  lastReflect=-10
  drawFilm(elapsed,time,distance,0)
}
function capture(name,width=1920,height=1080){
  render.setPixelRatio(1)
  render.setSize(width,height,false)
  cam.aspect=width/height
  cam.updateProjectionMatrix()
  const smithView={aim:[8.64,1.05,-1.53],distance:9.98,fov:24,pitch:.34,yaw:.068}
  const portraitView={aim:[9.73,1.06,-1.30],distance:9.94,fov:24,pitch:.355,yaw:.068}
  const workshopVisit=[8.45,-1.52,0]
  const views={
    rimCourt:[4,0,{aim:[-.74,8.36,-14.53],distance:10.63,pitch:.635,yaw:.025},[0,-18.43,3.8],1.28],
    rimLeaves:[3,0,null,[-17.1,-6.87,3.8],1.6],
    fireGate:[7,2,{aim:[0,8.87,-14.39],distance:13.26,pitch:.356,yaw:.015},null,1.12],
    castPier:[8,0,{aim:[9.62,.51,14.31],distance:9.21,pitch:.362,yaw:.21},null,3.13],
    bakeryFinal:[2,0,{aim:[-9.58,1.54,-3.26],distance:10.65,pitch:.325,yaw:.025},[-7.05,-.74,0],1.67],
    innFinal:[1,0,{aim:[-15.95,1.95,3.24],distance:14.28,pitch:.36,yaw:1.10},null,2.22],
    farmFinal:[1,0,{aim:[-11.45,.7,8.52],distance:12.44,pitch:.72,yaw:.05},null,1.35],
    forgeFinal:[7,0,{aim:[9.35,1.52,-2.54],distance:11.34,pitch:.336,yaw:.11},null,.752],
    libraryFinal:[7,0,{aim:[15.62,1.47,3.29],distance:13.51,pitch:.39,yaw:-1.21},null,1.76],
    dockFinal:[8,0,{aim:[11.41,.55,13.65],distance:11.33,pitch:.46,yaw:-.35},null,4.85],
    gateFinal:[4,1,{aim:[4.16,6.57,-13.47],distance:11.7,pitch:.28,yaw:.15},null,1.2],
    roofFinal:[7,2,{aim:[9.72,3.64,-5.44],distance:16.83,pitch:.445,yaw:.27},null,2.53],
    wellFinal:[7,0,{aim:[8.25,1.35,6.37],distance:10.3,pitch:.65,yaw:.77},null,1.2],
    ...Object.fromEntries(['noonDial','duskDial','nightDial'].map((n,i)=>[n,[6,i,{aim:[15.1,10.7,-14.38],distance:11.45,pitch:.23,yaw:-.37},null,1.64]])),
    smithPortrait:[7,0,portraitView,[8.21,-1.24,0],.752],
    smithEvening:[7,1,portraitView,[8.21,-1.24,0],.752],
    smithEast:[7,0,{...smithView,aim:[11.04,1.01,-1.08],distance:11.18},[13.11,-.32,0],.752],
    smith:[7,0,smithView,workshopVisit,.752],
    smithRaise:[7,0,smithView,workshopVisit,.51],
    smithRest:[7,2,smithView,workshopVisit,1.6],
    smithWalk:[7,0,null,workshopVisit,.752],
    '0':[0,0],
    '1':[1,0,{aim:[-10.83,3.14,-.38],distance:33,pitch:.465,yaw:.175}],
    '4':[4,1],
    closeup:[2,0,{aim:[-9.72,1.12,-1.67],distance:12.56,pitch:.397,yaw:-.035}],
    stairs:[6,0,{aim:[14.25,2.1,-4.6],distance:12.8,pitch:.44,yaw:.05}],
    clock:[6,0,{aim:[14.4,7.8,-10.2],distance:15.2,pitch:.32,yaw:-.22}],
    cliff:[0,0,{aim:[.14,1.52,-8.13],distance:14.82,pitch:.27,yaw:.16}],
    trees:[1,0,{aim:[-17.95,6.9,-4.37],distance:18.95,pitch:.355,yaw:.38}],
    dusk:[0,1],night:[7,2],map:[0,0],inn:[1,1],well:[7,0],
    west:[3,0,null,[-18.7,-11.2,3.8]],
    east:[7,0,null,[18.8,9.55,0]],
    pine:[3,0,null,[-16.92,-4.78,3.8]],
    south:[7,0,null,[13.42,9.4,0]],
    forecourt:[5,0,{aim:[0,4.06,-20.2],yaw:-.22,pitch:1.05,distance:27.6,fov:30}],
    steps:[9,0,{aim:[0,5.25,-23.8],yaw:.31,pitch:.55,distance:13,fov:27}],
    door:[9,0],vespers:[9,1],
    approach:[5,0,null,[0,-20.25,3.8]],
    gate:[4,0],cathedral:[5,0],tower:[6,1],pier:[8,0]
  }
  for(let i=0;i<W.spots.length;i++)views['day'+i]=[i,0,null,null,[.79,1.09,1.67,2.8,.56,1.39,1.12,.752,2.81,.48][i]]
  views.day1[2]={aim:[-12.5,1.65,3.65],pitch:.58,distance:23.2,yaw:.44,fov:27}
  views.day2[2]={aim:[-9.32,1.75,-2.95],pitch:.44,distance:19.8,yaw:.55,fov:27}
  views.day5[2]={aim:[0,7.2,-19.4],pitch:.76,distance:29.8,yaw:.05,fov:30}
  views.day9[2]={aim:[0,7.7,-23.6],pitch:.45,distance:24.4,yaw:-.14,fov:29}
  const [spot,time,custom,hereAt,stamp=1.6]=views[name]
  window.go(spot,time,stamp,name==='map',name==='rimLeaves' ? .55 : 1)
  if(hereAt){
    p=stand(W,...hereAt)
    if(!p)throw Error('shot is outside the playable area '+name)
    followStart()
    if(custom===smithView||custom===portraitView){
      const companion=custom===smithView?stand(W,7.39,-1.39,0):stand(W,11.24,-.91,0)
      if(!companion)throw Error('Invalid workshop camera mark')
      Object.assign(partner,companion)
    }
    Object.assign(lead,p,{f:0,dir:0})
    pivot.set(p.x,p.y,p.z)
    lastReflect=-10
    drawFilm(elapsed,time,lensWalk(.016),0)
  }
  if(custom)cameraShot(custom,time)
  const err=render.getContext().getError()
  if(err)throw Error('WebGL '+name+' '+err)
  return canvas.toDataURL('image/png').split(',')[1]
}
function reportTown(full) {
  window.go(0,0)
  const gl=render.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const sizes=Object.fromEntries(Object.entries(art).map(([key,img])=>[key,[img.naturalWidth,img.naturalHeight]]))
  const samples={}
  for(const [key,img] of Object.entries(art)){
    const ctx=sheet(img.naturalWidth,img.naturalHeight)
    ctx.drawImage(img,0,0)
    const raw=ctx.getImageData(0,0,img.naturalWidth,img.naturalHeight).data
    let solid=0,lo=255,hi=0,halo=0
    for(let i=0;i<raw.length;i+=4){
      if(raw[i+3]<115)continue
      solid++
      lo=Math.min(lo,raw[i+1]);hi=Math.max(hi,raw[i+1])
      if((raw[i]>200&&raw[i+1]<65&&raw[i+2]>185)||(raw[i]<42&&raw[i+1]>205&&raw[i+2]<58))halo++
    }
    samples[key]={solid,lo,hi,halo}
  }
  const mapped=new Set(),invalidFilters=[],lambert=[]
  let shrubs=0
  scene.traverse(o=>{
    const m=o.material,t=m?.map
    if(!t?.name?.startsWith('T_')&&!t?.name?.startsWith('S_'))return
    for(const name of t.name.match(/[TS]_\w+/g))mapped.add(name)
    if(!m.isMeshLambertMaterial)lambert.push(m.name)
    if(t.magFilter!==T.NearestFilter||t.colorSpace!==T.SRGBColorSpace||
       t.minFilter!==(t.generateMipmaps?T.NearestMipmapLinearFilter:T.NearestFilter))invalidFilters.push(t.name)
    if(herbM.includes(m))shrubs++
  })
  const report={samples,masonry:masonryStats,webgl:gl.getParameter(gl.VERSION),device:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'',sizes,
    unmapped:Object.keys(art).filter(k=>!mapped.has(k)),invalidFilters,nonMatte:lambert,
    heroes:[...heroImages.values()].map(i=>[i.naturalWidth,i.naturalHeight]),flora:floraStats,
    botanicalMeshes:shrubs,gardenBatches:layerById(10).children.flatMap(g=>g.children).filter(o=>herbM.includes(o.material)).length,layers:Object.keys(getLayers()), fixtures:localLamps.map(({light,power})=>[...light.position.toArray(),power]),
    viewLights:[0,1,2].map(time=>{
      window.go(1,time)
      return {time,sun:sun.intensity,sky:sky.intensity,near:scene.fog.near,lamps:localLamps.map(l=>+l.light.intensity.toFixed(3))}
    })}
  if(full){
    Object.assign(report,verifyTown())
    const drift=()=>canopy.reduce((v,{at,orig})=>Math.max(v,...[0,1,2,4,5].map(i=>Math.abs(orig[i]-at.array[i]))),0)
    window.go(0,0,1.6,true)
    report.tilt=drift()
    window.go(0,0,1.6,false)
    report.restoredTilt=drift()
  }
  report.gl=gl.getError()
  return report
}

function verifyTown(){
 const results=check(W,paths), errors=[], tours=[], props=[], pavement=[]
 const r=new T.Raycaster(), down=new V(0,-1,0)
 let rays=0,unsupported=0,maxOffset=0,blocked=0,invalid=0,maxGap=0,targets=0
 function warn(...args){if(errors.length<10)errors.push(args)}
 scene.updateMatrixWorld(true)
 for(const [name,g] of townLayers)if(parseInt(name)<=9)g.traverse(o=>{
   if(!o.isMesh||o.material.alphaTest)return
   o.geometry.computeBoundingBox()
   const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
   const ref={o,box}
   props.push(ref);if(parseInt(name)<=4)pavement.push(ref)
 })
 function at(q){
   const local=({box:b})=>q.x>=b.min.x&&q.x<=b.max.x&&q.z>=b.min.z&&q.z<=b.max.z&&b.min.y<q.y+1.65&&b.max.y>q.y-.45
   const hit=(set,h,d)=>{
     r.set(new V(q.x,q.y+h,q.z),down);r.far=d
     return r.intersectObjects(set.filter(local).map(b=>b.o),false)[0]
   }
   rays++
   const base=hit(pavement,.145,.52),error=base?Math.abs(base.point.y-q.y):1
   const key=[q.x,q.z,q.y].map(x=>+x.toFixed(3))
   if(error>.143){unsupported++;warn('floor',key,base?.object.name,error)}
   maxOffset=Math.max(maxOffset,error)
   const upper=hit(props,1.64,1.487)
   if(upper){blocked++;warn('prop',key,upper.object.name,upper.point.y-q.y)}
 }
 function walk(route,tour){
    path=route.slice();auto=tour
    let steps=0,dist=0,acc=1
    while(path.length&&steps++<2400){
      const a=p
      advance(1/30)
      dist+=len(a,p);acc+=len(a,p)
      if(tour&&acc>=.337){at(p);acc=0}
      if(!stand(W,p.x,p.z,p.y)||!stand(W,partner.x,partner.z,partner.y))invalid++
      maxGap=Math.max(maxGap,len(partner,p))
    }
    return +dist.toFixed(2)
 }
 for(const tour of paths.slice(0,2)){
    setMap(false);warp(0)
    const dist=walk(tour.slice(1).map(coords),true)
    if(len(p,coords(tour.at(-1)))>.04||dist<100)warn('tour',dist,p.x,p.z)
    tours.push(dist)
 }
 for(let i=0;i<W.spots.length;i++)for(let j=0;j<W.spots.length;j++){
   if(i===j)continue
   warp(i)
   const goal=coords(W.spots[j].slice(1))
   walk(navigate(goal),false)
   if(len(p,goal)>.04||Math.abs(p.y-goal.y)>.05)warn('navigate',i,j,p.x,p.z)
   else targets++
 }
 warp(0)
 const send=(key,type='keydown')=>window.dispatchEvent(new KeyboardEvent(type,{key}))
 const controls=[]
 function testKey(k,pass){send(k);send(k,'keyup');if(!pass())warn('shortcut',k);else controls.push(k)}
 testKey('m',()=>overview);labels[4].click()
 if(overview||len(p,coords(W.spots[4].slice(1)))>.02)warn('warp')
 testKey('r',()=>p.z===3)
 testKey('t',()=>auto&&path.length===paths[0].length-1)
 testKey('Escape',()=>!auto&&!path.length)
 moodGoal=0;testKey('n',()=>moodGoal===1);send('n');send('n')
 testKey('p',()=>partyOrder[0]===1);send('p')
 lead.auraT=-1;partner.auraT=-1
 testKey('h',()=>hidden);send('h')
 send('d');advance(1/30);send('d','keyup')
 if(p.x<=0)warn('walk')
 warp(0)
 testKey('l',()=>!layerPanel.hidden);send('l')
 const buttons=Array.from(layerPanel.querySelectorAll('input'))
 layerButton.click()
 buttons.forEach(b=>b.click())
 if([...townLayers.values()].some(o=>o.visible))warn('hide')
 $('restore').click()
 if([...townLayers.values()].some(o=>!o.visible)||!layerPanel.hidden)warn('restore')
 return {results,tours,targets,controls,invalid,maxGap:+maxGap.toFixed(3),rays,unsupported,blocked,maxOffset:+maxOffset.toFixed(4),buttons:buttons.length,errors}
}
