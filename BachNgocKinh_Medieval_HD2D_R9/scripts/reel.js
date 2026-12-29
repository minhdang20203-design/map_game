// 20 s of the same world render and same foley scheduler at 30 Hz.
const cuts=[
  [0,8,0,.75,[.1,1.52,-4.56],[.38,1.27,-3.7],18.3,16.8,.46,.058],
  [48,2,0,1.04,[-9.58,1.76,-2.61],[-9.56,1.63,-2.48],13.44,12.46,.375,.026,[-8.01,-1.57,0]],
  [133,1,0,.23,[-15.28,1.96,3.2],[-15.01,1.65,2.63],15.14,14.33,.39,1.12],
  [181,0,0,1.23,[-11.63,.95,8.69],[-10.93,.83,8.36],13.14,12.94,.61,.029],
  [228,0,0,.52,[-2,1.75,3.08],[2.18,1.53,3.08],16.38,15.75,.385,.068,[-4.98,3.01,.13],[5.08,3,.1]],
  [284,0,0,.06,[9.63,1.28,-2.04],[9.32,1.33,-1.99],12.26,11.05,.344,.125],
  [354,0,0,.75,[15.49,1.52,3.87],[15.12,1.37,3.69],14.43,13.88,.356,-1.14],
  [399,8,0,3.03,[10.85,.38,13.76],[11.15,.48,13.55],12.31,11.61,.49,-.387],
  [456,4,1,.43,[2.71,6.22,-13.69],[3.34,6.05,-13.68],18.56,16.52,.333,.138],
  [538,6,2,.5,[14.68,10.5,-14.37],[14.14,9.95,-14.24],13.5,17.23,.31,-.46]
]
let filmMix,filmCtx
async function reelAudio(){
  filmMix.bus.gain.setValueAtTime(.76,19.6)
  filmMix.bus.gain.linearRampToValueAtTime(0,20)
  const b=await filmCtx.startRendering()
  const l=b.getChannelData(0),r=b.getChannelData(1),samples=new Int16Array(b.length*2)
  let peak=0,sum=0
  for(let i=0;i<b.length;i++){
    samples[2*i]=32767*clamp(l[i],-1,1);samples[2*i+1]=32767*clamp(r[i],-1,1)
    peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));sum+=l[i]**2+r[i]**2
  }
  const bytes=new Uint8Array(samples.buffer)
  let binary=''
  for(let j=0;j<bytes.length;j+=16384)binary+=String.fromCharCode(...bytes.subarray(j,j+16384))
  return {pcm:btoa(binary),peak,rms:Math.sqrt(sum/samples.length),events:filmMix.events}
}
function reelFrame(index,poster=false){
  if(index===0&&!poster){
    filmCtx=new OfflineAudioContext(2,48000*20,48000)
    filmMix=villageMix(filmCtx)
  }
  const i=cuts.findLastIndex(c=>index>=c[0])
  const [start,spot,light,t0,A,B,from,to,pitch,yaw,visit,walk]=cuts[i]
  const time=(index-start)/30,u=(index-start)/((cuts[i+1]?.[0]||600)-start)
  const k=u*u*(3-2*u)
  if(index===start||poster){
    window.go(spot,i===8?0:light,t0)
    if(i===8&&!poster)filmMix.bell(index/30)
    if(visit){
      p=stand(W,...visit)
      if(!p)throw Error('Unreachable reel location '+i)
      followStart()
      Object.assign(lead,p,{dir:0,f:0})
      pivot.set(p.x,p.y,p.z)
      resetCreatures()
    }
    if(walk)path=navigate(coords(walk))
  }
  elapsed=t0+time
  if(walk&&time>.12&&path.length){
    keySet.add('shift');keySet.add('d')
    advance(1/30)
    keySet.clear()
  }
  pivot.lerp(new V(p.x,p.y,p.z),.25)
  const d=mix(from,to,k),aim=new V(...A).lerp(new V(...B),k)
  const angle=yaw+(k-.5)*.043
  cam.position.copy(aim).add(new V(Math.sin(angle)*d*Math.cos(pitch),Math.sin(pitch)*d,Math.cos(angle)*d*Math.cos(pitch)))
  cam.fov=26;cam.updateProjectionMatrix()
  cam.lookAt(aim);cam.updateMatrixWorld()
  const skyLevel=i===8?clamp(time*.43):i===9?1+clamp(time*.87):light
  if(i===1&&((!poster&&index===64)||(poster&&index>=64))){
    greet(closestNeighbor())
    if(!poster)filmMix.greet(index/30,6)
  }
  animateParty(elapsed,1/30,skyLevel,0)
  drawFilm(elapsed,skyLevel,d,0)
  placeGreeting()
  if(!poster)filmMix.tick(index/30,walk?p:aim,skyLevel,residents[0].cell===2,footSerial,footing(p))
  if(i===1&&index>=64&&!speaking)throw Error('Missing greeting')
  if(i===1)return 'dialog'
  return canvas.toDataURL('image/jpeg',.98).split(',')[1]
}
