// Six small vignettes. Texture islands share one draw after commitLayer.
// Fixed paint seed keeps the layout, motion and foliage RNG untouched.
function dressStreets(){
  const ink=sheet(128,64), colors=[
    '392127','74422c','af6835','d88a3b','ffcb75','ffe6a9','eddbb9','ae9075',
    '2e343e','516070','a9bfc4','e4d5a0','993733','477a79','394a72','957043',
    '1b1822','b94829','d59953','745532','334232','697547','f4e8d2','808f88']
  let salt=998
  const random=()=>((salt=Math.imul(1664525,salt)+1013904223>>>0)/4294967296)
  colors.forEach((hex,i)=>{
    const x=i%8*16,y=(i>>3)*16
    ink.fillStyle='#'+hex;ink.fillRect(x,y,16,16)
    for(let n=0;n<36;n++){
      ink.fillStyle=n%3?'#35192c23':'#ffe8a835'
      ink.fillRect(x+1+(random()*11|0),y+1+(random()*14|0),1+(random()*4|0),1)
    }
    ink.fillStyle='#30132154';ink.fillRect(x,y+14,16,2);ink.fillRect(x,y,1,15)
    ink.fillStyle='#ffe3a55f';ink.fillRect(x+1,y+1,14,1)
  })
  const paint=new T.MeshLambertMaterial({map:tex(ink),side:T.DoubleSide})
  paint.name='Market · woven linen and wares'
  function tint(o,i){
    const uv=o.geometry.attributes.uv
    for(let k=0;k<uv.count;k++)uv.setXY(k,((i%8)*16+.5+15*uv.getX(k))/128,1-((i>>3)*16+15.5-15*uv.getY(k))/64)
    return o
  }
  function piece(g,i,x,y,z,w=1,h=1,d=1){
    const o=tint(mesh(g,paint,x,y,z),i);o.scale.set(w,h,d);return o
  }
  const block=(...a)=>piece(unit.clone(),...a), oval=(...a)=>piece(new T.SphereGeometry(1,9,6),...a)
  const line=(i,a,b,r,r2=r)=>tint(rod(paint,a,b,r,fixed,8,r2),i)
  function bread(){
    for(let j=0;j<5;j++){
      const x=-11.02+j*.238
      oval(j%2?2:3,x,1.12,-3.36,.115,.118,.26).rotation.x=.49
      for(let k=-1;k<=1;k++)block(5,x,1.222-k*.044,-3.31+.088*k,.134,.019,.04).rotation.y=.3
    }
    for(let j=0;j<2;j++){
      const x=-10.91+.48*j,h=.49+j*.155
      line(22,[x,.048,-3.039],[x,h*.76,-3.039],.208,.238)
      line(6,[x,h*.76,-3.039],[x,h,-3.039],.238,.067)
      line(22,[x,h,-3.039],[x,h+.1,-3.039],.062,.129)
      line(1,[x,h-.025,-3.039],[x,h+.028,-3.039],.094)
      block(15,x,h*.44,-2.824,.14,.122,.026).rotation.z=.785
      block(5,x,h*.44,-2.803,.03,.129,.022)
    }
    for(const [x,n] of [[-11.12,7],[-9.959,5]]){
      line(19,[x,1.94,-2.968],[x,1.83-n*.063,-2.968],.017)
      for(let k=0;k<n;k++){
        const u=x+(k%2?1:-1)*.052,v=1.772-k*.066
        oval(k%3?22:7,u,v,-2.925,.074,.081,.066)
        line(15,[u,v+.036,-2.925],[x,v+.124,-2.956],.022,.011)
      }
    }
  }
  function linens(){
    const cord=z=>3.081-.26*Math.sin((z-.594)*PI/2.14)
    for(const z of [.594,2.734])line(1,[-16.4,3.08,z],[-15.02,3.08,z],.043)
    for(let j=0;j<10;j++){
      const z=.594+j*.214
      line(15,[-15.08,cord(z),z],[-15.08,cord(z+.214),z+.214],.016)
    }
    for(const [z,w,h,c] of [[.95,.41,.65,13],[1.54,.49,.74,22],[2.052,.182,.38,12],[2.32,.17,.36,12]]){
      for(let k=0;k<5;k++){
        const u=z+(k-2)*w/5,v=cord(u),x=-15.08+.028*Math.cos(k*2)
        block(c,x,v-h/2,u,.062,h,w/5+.009)
        block(c===22?14:6,x+.034,v-h+.087,u,.012,.044,w/5+.009)
        if(k===1||k===4)block(2,x+.039,v,u,.05,.132,.04)
      }
      if(c===22)for(let s of [-1,1])block(c,-15.07,cord(z)-.16,z+s*.284,.085,.196,.132).rotation.x=-s*.28
      if(c===12)block(c,-15.07,cord(z)-h+.036,z+.083,.073,.12,.258)
    }
  }
  function straw(){
    for(let j=0;j<3;j++)for(let k=0;k<39;k++){
      const x=-12.45+j*.54+random()*.85,z=8.25+random()*1.09-.53*j
      const o=block(k%4?18:4,x,.079+random()*.021,z,.019+random()*.018,.012,.1+random()*.275)
      o.rotation.y=random()*PI
    }
    for(let j=0;j<9;j++){
      const x=-11.83+.142*j,z=9.42-.152*j+(j%2)*.14
      for(let a of [-.92,0,.92])line(1,[x,.087,z],[x+.123*Math.cos(a-.59),.087,z+.123*Math.sin(a-.59)],.025,.009)
    }
  }
  function iron(){
    block(1,9.54,1.312,-2.416,1.025,.294,.115)
    for(let j=0;j<3;j++){
      const x=9.192+j*.339
      block(2,x,1.003,-2.31,.062,.742,.068).rotation.z=.045*(j-1)
      block(8,x,1.34,-2.31,.235,.119,.125)
      if(j===1) block(10,x+.093,1.349,-2.31,.113,.23,.129)
      else block(10,x-.116,1.34,-2.31,.055,.127,.142)
      block(15,x,.786,-2.31,.079,.049,.079)
    }
    const x=10.87
    block(0,x,1.61,-2.24,.54,.59,.13)
    piece(new T.TorusGeometry(.18,.047,6,16,PI*1.36),10,x,1.64,-2.125).rotation.z=.82*PI
    for(const s of [-1,1]){
      block(9,x+s*.156,1.745,-2.123,.1,.072,.093)
      block(0,x+s*.272,.339,-2.414,.061,.628,.535)
    }
    for(let k=0;k<6;k++)block(1,x,.101+.109*k,-2.144,.578,.091,.054)
    for(let k=0;k<25;k++)piece(new T.DodecahedronGeometry(.087),k%4?16:8,x+(random()-.5)*.41,.699+random()*.169,-2.496+random()*.233).rotation.y=k
  }
  function books(){
    for(let j=0;j<3;j++){
      const z=4.31+j*.504
      block(1,16.123,.19,z,.542,.34,.502)
      for(let h of [.084,.306])block(2,15.842,h,z,.044,.054,.504)
      for(let k=0;k<[4,6,3][j];k++){
        const y=.43+k*.126,x=16.102+random()*.066,c=[13,12,14,19,20][(j*3+k)%5],u=z+.055*(random()-.5)
        block(6,x,y,u,.351,.107,.422)
        for(let s of [-1,1])block(c,x,y+s*.052,u,.39,.024,.464)
        if(k%3!==1){
          block(c,x-.188,y,u,.047,.124,.46)
          for(let s of [-1,1])block(4,x-.215,y,u+s*.147,.018,.105,.021)
        }else block(c,x,y,u+.206,.373,.122,.035)
      }
    }
  }
  function catchOfDay(){
    const basket=W.solids.find(b=>b.name==='Giỏ cá')
    const x=(basket.x+basket.X)/2,z=(basket.z+basket.Z)/2
    line(15,[x,.052,z],[x,.404,z],.266,.341)
    for(let k=0;k<5;k++)line(k%2?1:18,[x,.127+k*.071,z],[x,.161+k*.071,z],.313+.012*k)
    for(let j=-1;j<=1;j++){
      const u=x+j*.148,y=.498-.04*Math.abs(j)
      oval(j?23:10,u,y,z,.081,.087,.246).rotation.x=.23
      oval(16,u,y+.06,z+.164,.022,.017,.02)
      block(13,u,y+.077,z-.195,.116,.034,.111).rotation.y=.76
    }
    // A net thrown over the lip, with corks along the lead line.
    const pt=(u,v)=>[10.34+u*.74,.083-.535*Math.max(v,0),14.51+Math.min(0,v)+.048*Math.cos(u*3)]
    for(let j=0;j<=10;j++)for(let k=-5;k<5;k++){
      const u=j*.114,v=k*.17
      line(11,pt(u,v),pt(u,v+.17),.009)
      if(j<10)line(7,pt(u,v),pt(u+.114,v),.011)
    }
    for(let j=0;j<6;j++){
      const [u,y,v]=pt(.228*j,0)
      oval(j%2?6:17,u,y,v,.082,.085,.081)
    }
    for(let j=0;j<3;j++){
      const u=x-.14+j*.14
      line(17,[u,.432,z-.208],[u,.682,z-.252],.051,.047)
      line(22,[u,.682,z-.252],[u,.762,z-.266],.047,.013)
    }
  }
  const groups=[bread,linens,straw,iron,books,catchOfDay]
  const args=new URLSearchParams(location.search)
  const count=args.has('test')&&args.has('stage')?Number(args.get('stage')):groups.length
  for(const add of groups.slice(0,count))add()
  return count
}
