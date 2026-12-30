// Procedural ambience and foley. Same event scheduler for the live mix and offline reviewer film.
function villageMix(ctx){
  const bus=ctx.createGain(),limit=ctx.createDynamicsCompressor()
  bus.gain.value=.76
  limit.threshold.value=-12;limit.ratio.value=4;limit.attack.value=.003;limit.release.value=.19
  bus.connect(limit).connect(ctx.destination)
  const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),samples=noise.getChannelData(0)
  let state=47233
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  for(let j=0;j<samples.length;j++)samples[j]=random()*2-1
  const events={hammer:0,stone:0,wood:0,grass:0,bird:0,cricket:0,bell:0,greeting:0}
  function pipe(source,pan,volume=0){
    const gain=ctx.createGain(),stereo=ctx.createStereoPanner()
    gain.gain.value=volume;stereo.pan.value=pan
    source.connect(gain).connect(stereo).connect(bus)
    return {gain:gain.gain,pan:stereo.pan}
  }
  function rustle(freq,q,type='bandpass'){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    src.buffer=noise;filter.type=type;filter.frequency.value=freq;filter.Q.value=q
    src.connect(filter)
    return {src,filter}
  }
  function bed(freq,q){
    const {src,filter}=rustle(freq,q)
    src.loop=true;src.start(0,random()*2)
    return pipe(filter,0)
  }
  function oneShot(t,hz,end,duration,gain,pan=0,kind='sine',attack=.006){
    if(gain<.00016)return
    let n,path
    if(kind==='noise'){
      const {src,filter}=rustle(hz,.69)
      n=src;path=pipe(filter,pan)
      filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration)
    }else{
      n=ctx.createOscillator();n.type=kind;path=pipe(n,pan)
      n.frequency.setValueAtTime(hz,t);n.frequency.exponentialRampToValueAtTime(end,t+duration)
    }
    path.gain.setValueAtTime(0,t)
    path.gain.linearRampToValueAtTime(gain,t+attack)
    path.gain.exponentialRampToValueAtTime(.00001,t+duration)
    n.start(t,random()*2);n.stop(t+duration+.01)
  }
  function bell(t){
    events.bell++
    for(const [hz,amp,len] of [[289,.089,3.2],[582,.054,2.64],[866,.024,1.6],[1299,.018,1.18],[1624,.013,.61]])
      oneShot(t,hz,hz,len,amp,-.09,'sine',.011)
    oneShot(t,2230,365,.12,.042,-.09,'noise')
  }
  function greet(t,seed){
    events.greeting++
    const f=191+(seed*17)%139
    for(let j=0;j<2;j++)oneShot(t+j*.087,f*(1+.17*j),f*(1.09-.22*j),.128,.04,0,'triangle',.014)
  }
  function step(t,kind){
    events[kind]++
    const detune=.94+.11*random()
    const [high,low,body,tail,amount]=({wood:[908,260,184,.203,.13],grass:[4090,1395,91,.22,.033],stone:[2830,651,123,.112,.09]})[kind]
    oneShot(t,high*detune,low,tail,.14,0,'noise')
    oneShot(t,body*detune,body*.62,.151,amount)
    if(kind==='wood')oneShot(t,397*detune,373,.129,.045)
    if(kind==='grass')oneShot(t+.042,2580,1180,.187,.094,0,'noise')
  }
  const falls=bed(643,.62),spray=bed(3650,.75),wheelBed=bed(286,1.4),fire=bed(1410,.72),wind=bed(494,1.4)
  let nextBird=.34,nextInsect=0,nextWheel=0,nextPop=0,hit=false,lastStep=0
  function tick(t,at,period,striking,serial,floor){
    const level=(x,z)=>1/(1+((x-at.x)**2+(z-at.z)**2)/15)
    const pan=x=>clamp((x-at.x)/7,-.77,.77)
    const water=level(0,-8),wheel=level(-4,-3.4),coals=level(10,-2.55)
    function mod(track,g,x){
      track.gain.setTargetAtTime(g,t,.083);track.pan.setTargetAtTime(pan(x),t,.095)
    }
    mod(falls,water*.203,0);mod(spray,water*.082,0)
    mod(wheelBed,wheel*.138,-4);mod(fire,coals*.089,10)
    mod(wind,.022+.006*Math.sin(t*.85),at.x)
    if(t>=nextWheel){
      oneShot(t,670,187,.49,.2*wheel,pan(-4),'noise')
      oneShot(t,142,87,.12,.09*wheel,pan(-4))
      nextWheel=t+.514
    }
    if(t>=nextPop){
      oneShot(t,1880+random()*2500,417,.06+random()*.09,(.05+.127*random())*coals,pan(10),'noise',.001)
      nextPop=t+.053+random()*.293
    }
    if(striking&&!hit){
      events.hammer++
      const v=level(9.21,-1.07),side=pan(9.21)
      oneShot(t,5200,726,.085,.47*v,side,'noise',.001)
      for(const [f,g,d] of [[372,.146,.11],[1268,.112,.38],[2061,.067,.315],[3148,.042,.51]])
        oneShot(t,f,f*.994,d,g*v,side,'sine',.001)
    }
    hit=striking
    if(serial!==lastStep)step(t,floor)
    lastStep=serial
    if(period<.96&&t>=nextBird){
      events.bird++
      const x=random()*1.44-.72,hz=1980+random()*804
      for(let j=0;j<3;j++)oneShot(t+j*.147,hz*(1-.08*j),hz*(j===1?.76:1.43),.185,.035*(1-period),x,'sine',.029)
      nextBird=t+2.67+3.2*random()
    }
    if(period>1.15&&t>=nextInsect){
      events.cricket++
      const x=random()*1.36-.68
      for(let j=0;j<5;j++)oneShot(t+.046*j,3890+j*18,4189,.051,.019*(period-1.15),x,'sine',.009)
      nextInsect=t+.41+.32*random()
    }
  }
  return {events,bell,greet,tick,bus}
}
const townAudio=(()=>{
  let ctx=null,mixer=null,muted=false
  const key='BachNgocKinh.R9.silent',button=document.getElementById('sound')
  try{muted=sessionStorage.getItem(key)==='yes'}catch{}
  function label(){
    button.setAttribute('aria-pressed',String(muted))
    button.setAttribute('aria-label',muted?'Bật âm (V)':'Tắt âm (V)')
  }
  function unlock(e){
    if(!e.isTrusted||!window.AudioContext)return
    if(!ctx){ctx=new AudioContext();mixer=villageMix(ctx);mixer.bus.gain.value=muted?0:.76}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }
  for(const type of ['pointerdown','keydown','touchend'])window.addEventListener(type,unlock,true)
  function toggle(){
    muted=!muted;label()
    if(ctx)mixer.bus.gain.setTargetAtTime(muted?0:.76,ctx.currentTime,.012)
    try{sessionStorage.setItem(key,muted?'yes':'no')}catch{}
  }
  label();button.onclick=toggle
  return {toggle,bell:()=>mixer?.bell(ctx.currentTime),greet:n=>mixer?.greet(ctx.currentTime,n),
    tick(){if(ctx?.state==='running')mixer.tick(ctx.currentTime,p,mood,residents[0].cell===2,footSerial,footing(p))},
    status(){return {state:ctx?.state||'locked',muted,events:mixer?.events}}
  }
})()
