// Test hooks, only available under ?test. All inputs use the game's regular handlers.
function visitBakery(){
  window.go(2,0,1.67,false,.81)
  p=stand(W,-8.01,-1.57,0)
  followStart();Object.assign(lead,p)
  pivot.set(p.x,p.y,p.z)
  drawFilm(elapsed,mood,lensWalk(.016),0);placeGreeting()
}
function finalState(){
  const a=closestNeighbor()
  return {speaker:speaking?.id,line:words.textContent,nearest:a?.id,marker:!greetButton.hidden,
    touch:a&&screenAt(a,.9),audio:townAudio.status(),minute:dialMinute,gl:render.getContext().getError()}
}
function auditFinal(){
  const ratings=[],periods=[],callers=[],surfaces={}
  for(const j of [0,.31,.62,1,2]){
    window.go(6,j,1.9)
    periods.push({mood:j,dialMinute,lit:[...lampLevels].filter(k=>k>.46).length,total:lampLevels.length})
  }
  for(const a of people){
    window.go(0,a.id==='supper'?1:0)
    const views=[]
    for(const sign of [-1,1]){
      const near=[...navNodes.values()].filter(q=>Math.abs(a.y-q.y)<.4&&len(a,q)<1.99&&(q.x-a.x)*sign>.2)
        .sort((q,r)=>Math.abs(len(a,q)-1.48)-Math.abs(len(a,r)-1.48))
        .find(q=>stand(W,q.x,q.z,q.y))
      if(!near)continue
      p=stand(W,near.x,near.z,near.y)
      followStart();Object.assign(lead,p);pivot.set(p.x,p.y,p.z)
      const d=lensWalk(.016);drawFilm(1.1,mood,d,0)
      const turned=a.engaged&&a.flip===(sign===1)
      greet(a)
      views.push({turned,dist:len(a,p),talk:speaking===a&&!words.hidden&&words.lastElementChild.textContent===a.line})
      speaking=null
    }
    callers.push({id:a.id,views})
  }
  window.go(0)
  for(const k of ['wood','grass','stone']){
    let completed=false
    for(const q of navNodes.values()){
      const a=stand(W,q.x,q.z,q.y)
      if(!a||footing(a)!==k)continue
      const b=move(W,a,1.45,0)
      if(len(b,a)<1.38||footing(b)!==k)continue
      p=a;followStart();Object.assign(lead,p)
      const initial=footSerial
      keySet.add('d');keySet.add('shift')
      for(let j=0;j<7;j++){elapsed+=1/30;advance(1/30);townAudio.tick()}
      keySet.clear()
      trailFrame(elapsed,0,0)
      surfaces[k]={x:q.x,z:q.z,dust:dustCloud.count,steps:footSerial-initial}
      dustPuffs.length=0;completed=true;break
    }
    if(!completed)throw Error('No accessible strip of '+k)
  }
  window.go(7)
  for(let tick=0;tick<18;tick++){
    updateResidents((tick+.1)/6,0,0);townAudio.tick()
    if(residents[0].cell===2)ratings.push(tick)
  }
  window.go(7,2);townAudio.tick()
  const audio=townAudio.status()
  window.go(0)
  return {callers,periods,hammer:ratings,audio,surfaces}
}
