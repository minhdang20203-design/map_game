// Riverside · Weather = worn edges, hollows. Mesh axes and winding were
// converted from Blender Z-up by scripts/extract_meadow.py.
const riverStoneGeometry=new Map()
function riverRockMaterial(){
  const m=new T.MeshLambertMaterial({name:'Riverside · schist / damp moss',side:T.DoubleSide,flatShading:true})
  m.userData.schist=true
  return m
}
function putRiverStone(parent,x,y,z,rx,ry,rz,variant){
  const large=rx>=1.06||ry>1.03,kind=large?'Great':rx>.51?'Near':'Stone'
  const seed=Math.abs(Math.round(417*x+613*y+970*z+rx*1613+variant*349+parent.position.x*79))
  const name=kind+(seed%6), rock=meadow04.rocks[name]
  if(!riverStoneGeometry.has(name)){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(rock.p,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(rock.w,2))
    geo.setIndex(rock.i)
    geo.computeVertexNormals()
    riverStoneGeometry.set(name,geo)
  }
  const o=mesh(riverStoneGeometry.get(name),stone04,x,y-.028*ry,z,parent)
  o.scale.set(rx*2.08,ry*1.86,rz*2.08)
  o.rotation.y=(seed%9-4)*.066
  meadowLayers.stone[name]=(meadowLayers.stone[name]||0)+1
  if(y+parent.position.y-ry<poolY&&y+parent.position.y+ry>poolY)masonryStats.wetStones++
}
function schistShader(s){
  s.uniforms.brush04={value:stoneGrain}
  s.uniforms.face04={value:stoneFace}
  s.vertexShader='varying vec3 cliffPos; varying vec2 weather;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    cliffPos=(modelMatrix*vec4(position,1.)).xyz;
    weather=uv;`)
  s.fragmentShader=`
    varying vec3 cliffPos; varying vec2 weather;
    uniform sampler2D brush04,face04;
    vec3 project04(sampler2D img, vec3 p, vec3 w) {
      return texture2D(img,p.zy).rgb*w.x+texture2D(img,p.xz).rgb*w.y+texture2D(img,p.xy).rgb*w.z;
    }
    `+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 P=floor(cliffPos*31.)/31.;
    vec3 N=normalize(cross(dFdx(cliffPos),dFdy(cliffPos)));
    vec3 a=pow(abs(N),vec3(4.)); a/=dot(a,vec3(1.));
    vec3 b=project04(brush04,P*.66,a);
    vec3 face=project04(face04,P*.51,a);
    float broad=project04(brush04,P*.173,a).r;
    float chipped=.4*b.r+.4*broad+.2*face.r+.14*(face.g-.5);
    float gouge=clamp((.51-face.b)*3.4,0.,1.);
    float worn=weather.x, hollow=weather.y;
    float band=floor(clamp(chipped*.94+.12*worn,0.,1.)*8.)/8.;
    vec3 mineral=mix(vec3(.042,.063,.098),vec3(.36,.331,.26),band);
    mineral*=1.+worn*.28-hollow*.52;
    mineral*=mix(.46,1.07,smoothstep(.1,.67,face.b));
    mineral*=1.-.36*gouge;
    mineral+=vec3(.082,.068,.048)*step(.74,b.g)*step(.47,face.g);
    float grass=.66*broad+.34*b.b;
    float ledge=N.y+.37*(face.g-.5)+.6*(grass-.46)+.26*(b.r-.55);
    float moss=smoothstep(.797,.862,ledge)*smoothstep(-.87,-.5,cliffPos.y);
    mineral*=1.-.38*smoothstep(.62,.795,ledge);
    vec3 lichen=mix(vec3(.036,.079,.021),vec3(.32,.444,.047),smoothstep(.21,.84,grass));
    mineral=mix(mineral,lichen*(.8+.22*b.r),moss);
    float tide=1.-smoothstep(-.78,-.73,cliffPos.y-.097*b.b);
    diffuseColor.rgb=mineral*mix(vec3(1.),vec3(.37,.55,.68),tide);
    `)
}
// Build a shoreline field directly from the submerged triangles. A two-pass
// chamfer distance lets the river meet every rock, even between dock supports.
function stoneField(){
  const W=640,H=880,scale=24,f=new Float32Array(W*H).fill(300)
  let samples=0
  townLayers.get('11. Riverbanks').traverse(o=>{
    if(!o.isMesh||!o.material.userData.schist)return
    const g=o.geometry,p=g.attributes.position.array,idx=g.index.array
    for(let i=0;i<idx.length;i+=3){
      const ids=[idx[i]*3,idx[i+1]*3,idx[i+2]*3]
      let start=null
      for(let j=0;j<3;j++){
        const a=ids[j],b=ids[(j+1)%3],u=p[a+1],v=p[b+1]
        if((u>poolY)===(v>poolY))continue
        const r=(poolY-u)/(v-u)
        const x=mix(p[a],p[b],r)*scale+W/2,z=(mix(p[a+2],p[b+2],r)+13)*scale
        if(!start){start=[x,z];continue}
        const count=Math.max(1,Math.ceil(Math.hypot(x-start[0],z-start[1])))
        for(let k=0;k<=count;k++){
          const xx=Math.round(mix(start[0],x,k/count)),zz=Math.round(mix(start[1],z,k/count))
          if(xx>=0&&xx<W&&zz>=0&&zz<H){f[zz*W+xx]=0;samples++}
        }
      }
    }
  })
  for(const dir of [1,-1])for(let v=1;v<H-1;v++)for(let u=1;u<W-1;u++){
    const i=dir===1?v*W+u:(H-1-v)*W+W-1-u,prior=i-dir*W
    f[i]=Math.min(f[i],f[i-dir]+1,f[prior]+1,f[prior-dir]+1.414,f[prior+dir]+1.414)
  }
  meadowLayers.waterContacts=samples
  const data=Uint8Array.from(f,x=>Math.min(255,Math.floor(x*255/(scale*2))))
  const tex=new T.DataTexture(data,W,H,T.RedFormat)
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
