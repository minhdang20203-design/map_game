// Model additions in local building coordinates. One metre in all subassemblies.
function workshop(o,kind,w,d){
  const m=archM, half=w/2, f=d/2, top=kind==='inn'||kind==='library'?5.10:4.15
  const timber=(k,x,y,z,a,b,c)=>medievalArch.scaledBox(T,m,o,k,x,y,z,a,b,c,1.24,1.8)
  const beam=(a,b,r=.055,k='oak')=>rod(m[k],a,b,r,o,6)
  const plate=(k,x,y,z,w,h)=>board(m[k],x,y,z,w,h,0,o)
  const ring=(x,y,z,r,thick,key='brass')=>mesh(new T.TorusGeometry(r,thick,6,24),m[key],x,y,z,o)
  function finial(x,y,z,h){
    beam([x,y,z],[x,y+h,z],.04,'iron')
    mesh(new T.OctahedronGeometry(.095),m.brass,x,y+h*.78,z,o)
    box(m.brass,x,y+h*.5,z,.37,.047,.052,o)
  }
  const arcade=(...args)=>medievalArch.arcade(T,m,o,...args)
  function sill(x,y,z,w,variant){
    medievalArch.bevelBox(T,m,o,'dressedStone',x,y,z,w,.13,.38,.029)
    for(const s of [-1,1]){
      medievalArch.bevelBox(T,m,o,'dressedDark',x+w*.32*s,y-.143,z-.04,.125,.183,.212,.022)
    }
    decalQuad('S_Decal_Garland',x+w*.22*(variant%2?1:-1),y-.162,z+.212,w*.61,.52,variant,0,0,x<0,o)
    decalQuad('S_Decal_Lichen',x-w*.165,y+.068,z,w*.54,.30,variant,0,-PI/2,x<0,o)
  }
  if(kind==='gate'){
    medievalArch.arcade(T,m,gh.span,0,2.65,1.0,3.32,1.31,.35,19)
    for(const s of [-1,1]){
      for(const h of [3.53,4.97])medievalArch.bevelBox(T,m,o,'dressedStone',4.4*s,h,0,2.40,.14,2.42,.04)
      finial(s*4.4,8.19,0,.63)
      // Recessed frame around the original animated window texture.
      for(const u of [-.385,.385])timber('darkOak',s*4.4+u,4.12,1.132,.074,1.2,.13)
      timber('darkOak',s*4.4,4.718,1.147,.89,.084,.14)
      sill(s*4.4,3.55,1.164,1.01,s<0?1:0)
    }
    mesh(new T.TorusGeometry(.22,.055,6,24),m.brass,0,4.22,1.07,gh.span)
    return
  }
  if(kind==='cathedral'){
    // Double stone tracery with an eight-lobed bronze frame over the glass.
    ring(0,6.35,2.26,1.64,.142,'cobbleWall')
    ring(0,6.35,2.34,1.519,.053)
    ring(0,6.35,2.31,.537,.045,'darkOak')
    for(let i=0;i<8;i++){
      const a=i*PI/4
      ring(.98*Math.cos(a),6.35+.98*Math.sin(a),2.295,.41,.043,'darkOak')
      beam([.54*Math.cos(a),6.35+.54*Math.sin(a),2.31],[1.51*Math.cos(a),6.35+1.51*Math.sin(a),2.31],.024,'brass')
    }
    arcade(0,3.61,2.52,1.51,1.15,.23,15)
    for(let s of [-1,1]){
      for(let j=0;j<5;j++) timber('cobbleWall',s*4.15,1.02+j*1.23,2.33,.82,.13,.94)
      for(let j of [1.56,4.38,7.6])timber('castleStone',s*5.52,j,0,2.26,.19,3.18)
      plate('dragonBanner',s*4.15,4.56,2.70,.67,2.4)
      finial(2.25*s,8.01,2.25,.82)
      sill(s*3.2,3.365,2.186,1.31,s<0?2:1)
      sill(s*5.15,5.37,1.61,1.29,s<0?3:0)
      for(const [x,z,y] of [[3.2,2.19,6.06],[5.15,1.604,7.7]]){
        // Hood mouldings and short drip stops above the stained glass.
        const w=x<4?.61:.505
        for(const sign of [-1,1]){
          const foot=[x*s+sign*w,y-.66,z],peak=[x*s,y+.065,z]
          beam(foot,peak,.068,'dressedStone')
          beam(foot,[foot[0],foot[1]-.133,z],.075,'brass')
        }
      }
    }
    finial(0,10.39,1.8,1.26)
    return
  }
  if(kind==='clocktower'){
    for(let s of [-1,1]){
      for(let i of [-1,1])beam([s*1.46,9.24,i*1.46],[s*.59,10.31,i*1.46],.098)
    }
    medievalArch.bevelBox(T,m,o,'dressedStone',0,2.68,0,4.68,.16,4.68,.045)
    ring(0,6.95,2.452,1.185,.102,'darkOak')
    ring(0,6.95,2.497,1.11,.038)
    for(let j=0;j<12;j++){
      const a=j*PI/6
      box(m.darkOak,Math.cos(a)*.965,6.95+Math.sin(a)*.965,2.49,.148,.046,.05,o).rotation.z=a
    }
    finial(0,13.38,0,1)
    return
  }
  if(kind==='watchtower'){
    for(let i=0;i<8;i++){
      const pos=(k,y)=>[1.9*Math.cos(k*PI/4+PI/8),y,1.9*Math.sin(k*PI/4+PI/8)]
      beam(pos(i,3.55),pos(i+1,3.55),.144,'darkOak')
      beam(pos(i,2.91),pos(i+.41,3.55),.087)
      beam(pos(i+1,2.91),pos(i+.59,3.55),.087)
      beam(pos(i,.63),pos(i,.86),.216,'brass')
    }
    finial(0,6,0,.76)
    return
  }
  // Framed upper story and overhanging gable. Every brace rests on the jetty.
  for(let s of [-1,1]){
    timber('darkOak',s*(half-.04),(top+2.57)/2,f+.1,.176,top-2.48,.162)
    timber('oak',s*(half-.09),top-.05,0,.154,.207,d+.48)
    beam([s*(half-.19),2.62,f+.13],[s*1.08,top-.13,f+.13],.089,'darkOak')
    for(const j of [-.32,0,.32]){
      timber('darkOak',s*(half+.094),1.34,j*d,.14,2.48,.145)
      beam([s*(half+.1),2.56,j*d],[s*(half+.1),top-.11,j*d+.6],.077,'oak')
    }
    for(let q of [-.23,.23]){
      const pane=plate('glass',s*(half-.065),1.29,q*d,.69,.86)
      pane.rotation.y=PI*s/2
      timber('oak',s*half,.8,q*d,.31,.13,.94)
    }
  }
  for(let z of [-f-.082,f+.082])timber('darkOak',0,top-.077,z,w+.37,.199,.21)
  // A round attic vent, framed dormers and a bakery counter.
  if(kind==='bakery'||kind==='inn'){
    const x=kind==='inn'?-.21:.14
    const h=top+.825
    const win=mesh(new T.CircleGeometry(.392,20),m.glass,x,h,f+.04,o)
    ring(x,h,f+.066,.398,.074,'darkOak')
    for(let s of [-1,1])beam([x-.257,h+s*.257,f+.102],[x+.257,h-s*.257,f+.102],.037,'darkOak')
    if(kind==='bakery'){
      const q=-1.54
      const hood=timber('terracotta',q,1.995,f+.34,1.41,.118,.82);hood.rotation.x=.214
      timber('oak',q,.89,f+.33,1.42,.126,.64)
      for(let s of [-1,1]){
        timber('darkOak',q+s*.584,1.35,f+.55,.082,1.10,.082)
        beam([q+s*.52,.47,f-.035],[q+s*.52,.85,f+.56],.061)
      }
      for(let j=0;j<4;j++){
        const bun=mesh(new T.IcosahedronGeometry(1,1),j%2?0xba6735:0xd69842,q-.48+j*.32,1.02,f+.48,o)
        bun.scale.set(.154,.096,.116)
        box(0xf2c471,bun.position.x,1.102,f+.502,.114,.023,.047,o)
      }
      // Hooded flue on the bake-room side, with stepped masonry caps.
      for(let k=0;k<5;k++)timber('forgeBrick',-half-.267,1.4+.29*k,-.33,.832-.096*k,.323,.95-.125*k)
      timber('cobbleWall',-half-.267,2.98,-.33,.408,1.1,.45)
      timber('castleStone',-half-.267,3.56,-.33,.64,.162,.73)
    }else{
      for(let z of [-1.23,1.23]){
        timber('darkOak',z,1.28,f+.876,.146,2.51,.157)
        beam([z,1.89,f+.876],[z,2.53,f+.12],.074)
      }
    }
  }else if(kind==='smithy'){
    for(let s of [-1,1]){
      beam([1.05+s*1.093,1.48,f+1.34],[1.05+s*.42,2.091,f+1.34],.075)
      for(let j=0;j<4;j++)timber('iron',.35+.31*j,2.083,f+1.43,.099,.119,.17)
    }
    timber('darkOak',1.05,2.006,f+1.43,2.57,.14,.158)
    timber('forgeBrick',1.49,1.436,f+.586,.936,.445,.745)
    timber('iron',1.49,1.78,f+.586,.545,.287,.5)
    for(let j=0;j<3;j++)timber('darkOak',0,top+.49+.23*j,f+.056,1.48-.23*j,.136,.17)
    // Slim roof monitor with open smoke vents.
    for(let s of [-1,1])timber('oak',s*.41,top+2.22,.02,.106,.96,1.46)
    for(let j=0;j<3;j++)timber('darkOak',0,top+2.118+.193*j,.75,.85,.096,.12)
    timber('slateRoof',0,top+2.72,.02,1.31,.203,1.85)
    for(let j=0;j<2;j++)timber('forgeBrick',1.44-.44*j,top+2.78,-.9,.34,1.27-.38*j,.42)
  }else if(kind==='library'){
    for(let s of [-1,1])beam([s*.6,2.26,f+.08],[s*.6,2.81,f+.69],.102)
    for(let j=-1;j<=1;j++)timber('oak',.405*j,3.971,f+.798,.066,1.28,.09)
    timber('oak',0,3.89,f+.81,1.32,.079,.074)
  }else{
    for(const x of [-1.67,0,1.67]){
      plate('glass',x,1.35,-f+.067,.84,1.2).rotation.y=PI
      timber('darkOak',x,.747,-f-.07,1.148,.11,.26)
    }
  }
}
