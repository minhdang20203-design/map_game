// Bach Ngoc Kinh · Medieval Fantasy Citadel Town World Builder (Cobblestone, Mossy Gardens, Farm, Well, Bridges & Cliffs).
const stageQuery=new URLSearchParams(location.search)
if(stageQuery.has('test')&&stageQuery.has('stage'))layout.solids=layout.solids.filter(o=>!(o.streetStage>+stageQuery.get('stage')))
const T = THREE, W = prepare(layout), V = T.Vector3, PI = Math.PI, TAU = 2 * PI;
let seed = 8924167;
const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
const range = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

const scene = new T.Scene(), fixed = new T.Group(), cam = new T.PerspectiveCamera(26, 1, 0.35, 195);
const canvas = document.querySelector('#world');
const render = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFSoftShadowMap;
render.shadowMap.autoUpdate = false;
render.shadowMap.needsUpdate = true;
scene.add(fixed);
// Batch by material within each editable layer, never across the entire map.
const townLayers = new Map(), lilyFootprints=[]
function commitLayer(name,part=''){
  const layer=townLayers.get(name)||new T.Group()
  if(!townLayers.has(name)){layer.name=name;townLayers.set(name,layer);scene.add(layer)}
  const group=new T.Group()
  group.name=part||name
  for(const o of [...fixed.children])group.add(o)
  if(!group.children.length)return
  batch(group)
  for(const [i,o] of group.children.entries())o.name=group.name+' / '+(o.material.name||'surface')+' '+i
  layer.add(group)
}
fixed.name='Construction'


// Warm Octopath-style Golden Morning Sun + Cool Woodland Shadow Bounce
const sun = new T.DirectionalLight(0xffe6b8, 3.25), sky = new T.HemisphereLight(0xfff6e5, 0x7d8499, 1.25);
sun.position.set(-34, 39, 20); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 32, bottom: -32, near: 0.5, far: 120 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.setScalar(2048); sun.shadow.bias = -0.00018; sun.shadow.normalBias = 0.026;
scene.add(sun, sun.target, sky);
scene.background = new T.Color(0xebd2ab); scene.fog = new T.Fog(0xe6cca5, 34, 78);

function sheet(w, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const a = c.getContext('2d', { willReadFrequently: true }); a.imageSmoothingEnabled = false; return a;
}
function tex(c, repeat = false, mips = false) {
  const t = new T.CanvasTexture(c.canvas || c);
  t.colorSpace = T.SRGBColorSpace;
  t.magFilter = T.NearestFilter;
  t.minFilter = mips ? T.NearestMipmapLinearFilter : T.NearestFilter;
  t.generateMipmaps = mips;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

const colorMat = new Map();
function mat(v) {
  if (v && v.isMaterial) return v;
  if (!colorMat.has(v)) colorMat.set(v, new T.MeshLambertMaterial(typeof v === 'string' || typeof v === 'number' ? { color: v } : { map: v }));
  return colorMat.get(v);
}
function mesh(g, m, x = 0, y = 0, z = 0, parent = fixed) {
  const o = new T.Mesh(g, mat(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
const unit = new T.BoxGeometry(1, 1, 1), unitPlane = new T.PlaneGeometry(1, 1);
const box = (m, x, y, z, w, h, d, parent = fixed) => { const o = mesh(unit, m, x, y, z, parent); o.scale.set(w, h, d); return o; };
const board = (m, x, y, z, w, h, rot = 0, parent = fixed) => { const o = mesh(unitPlane, m, x, y, z, parent); o.scale.set(w, h, 1); o.rotation.y = rot; return o; };
function rod(m, a, b, r, parent = fixed, sides = 8, r2 = r) {
  const p = new V(...a), q = new V(...b), c = p.clone().lerp(q, 0.5);
  const o = mesh(new T.CylinderGeometry(r2, r, p.distanceTo(q), sides), m, c.x, c.y, c.z, parent);
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), q.sub(p).normalize()); return o;
}

function batch(root) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert(), groups = new Map();
  root.traverse(obj => {
    if (!obj.isMesh) return;
    const geo = obj.geometry, pos = geo.attributes.position, normal = geo.attributes.normal, uv = geo.attributes.uv, index = geo.index;
    const mm = inverse.clone().multiply(obj.matrixWorld), nm = new T.Matrix3().getNormalMatrix(mm);
    const v = new V(), n = new V();
    for (const gr of Array.isArray(obj.material) ? geo.groups : [{ start: 0, count: index ? index.count : pos.count, materialIndex: 0 }]) {
      const m = Array.isArray(obj.material) ? obj.material[gr.materialIndex] : obj.material;
      if (!groups.has(m)) groups.set(m, { p: [], n: [], u: [], ii: [], cast: obj.castShadow, receive: obj.receiveShadow });
      const tiledHerb=herbM.indexOf(m)>0
      const foot=obj.userData.groveRoot
      const dst = groups.get(m), cache = new Map(), flip = mm.determinant() < 0;
      for (let j = gr.start; j < gr.start + gr.count; j++) {
        const i = index ? index.getX(j) : j; let id = cache.get(i);
        if (id === undefined) {
          id = dst.p.length / 3; cache.set(i, id);
          v.fromBufferAttribute(pos, i).applyMatrix4(mm);
          if (normal) n.fromBufferAttribute(normal, i).applyNormalMatrix(nm); else n.set(0, 1, 0);
          if(foot)(dst.foot??=[]).push(foot.x,foot.y,foot.z)
          dst.p.push(v.x, v.y, v.z); dst.n.push(n.x, n.y, n.z); const u=uv ? uv.getX(i) : 0
          dst.u.push(tiledHerb ? (u+(obj.userData.petals?1:0))*.5 : u, uv ? uv.getY(i) : 0);
        }
        dst.ii.push(id);
        if (flip && (j - gr.start) % 3 === 2) { const a = dst.ii, k = a.length - 1; [a[k], a[k - 1]] = [a[k - 1], a[k]]; }
      }
    }
  });
  root.clear();
  for (const [m, d] of groups) {
    const g = new T.BufferGeometry();
    for (const [key, a, dim] of [['position', d.p, 3], ['normal', d.n, 3], ['uv', d.u, 2]]) g.setAttribute(key, new T.Float32BufferAttribute(a, dim));
    if(d.foot){
      if(d.foot.length!==d.p.length)throw Error('Incomplete tree anchors')
      g.setAttribute('groveRoot',new T.Float32BufferAttribute(d.foot,3))
    }
    g.setIndex(d.ii);
    const o = mesh(g, m, 0, 0, 0, root); o.castShadow = d.cast; o.receiveShadow = d.receive;
  }
}

const stoneBrick=artTex(art.T_Wall_Stone,{tint:0xfff6e8,brightness:1.045})
const darkGranite=artTex(art.T_Wall_Stone,{tint:0xc4c8da,brightness:.85})
const paleTrim=artTex(art.T_Stair_WornFlags,{tint:0xfff9ee,brightness:1.04})
const stepWarm=artTex(art.T_Stair_WornFlags,{tint:0xf2ebdf,brightness:.92})
const riserStone=artTex(art.T_Stair_WornFlags,{tint:0xc6bfb5,brightness:.729})

// Sample the full-width oak crossbar in the Tudor sheet for quay and wheel timbers.
function timberTex(brightness) {
  const img=art.T_Wall_PlasterTimber, ctx=sheet(96)
  for(let row=0;row<6;row++)for(let half=0;half<2;half++){
    const u=7+(half?64:0)+(row*3)%8
    ctx.drawImage(img,u,59,42,9,half*48,row*16,48,16)
  }
  const frame=ctx.getImageData(0,0,96,96)
  for(let i=0;i<frame.data.length;i+=4){
    frame.data[i]*=brightness*.88
    frame.data[i+1]*=brightness*1.11
    frame.data[i+2]*=brightness*1.04
  }
  ctx.putImageData(frame,0,0)
  const t=tex(ctx,true,true)
  t.name='T_Wall_PlasterTimber · oak beam'
  return t
}
const oakPlank=timberTex(1.34),honeyPlank=timberTex(1.78)
// Preserve R4 prop placement independently of plank sampling.
seed=3828958175;
const archM = medievalArch.surfaces(T);
const windowOutput=new Map()
for(const [key,m] of Object.entries(archM)){
  if(m.emissiveMap)windowOutput.set(m,m.emissiveIntensity)
}

const pProps = pixelProps.buildAll(T);

function ashlar(map, x, y, z, w, h, d, scale = 4.6, parent = fixed) {
  const name=(map.map||map).name||''
  const stone=name==='T_Wall_Stone'
  const flag=name==='T_Stair_WornFlags'
  if(stone||flag)return chamfer(map,x,y,z,w,h,d,Math.min(.042,w*.064,h*.143,d*.092),parent)
  const g = new T.BoxGeometry(w, h, d), u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) {
    const f = i >> 2;
    const along=f<2?d:w,up=f===2||f===3?d:h
    const u0=(stone||flag)?((f<2?z:x)-along*.5)/scale:0
    const v0=(stone||flag)?((f===2||f===3?-z:y)-up*.5)/scale:0
    u.setXY(i,u0+u.getX(i)*along/scale,v0+u.getY(i)*up/scale);
  }
  return mesh(g, map, x, y, z, parent);
}
function chamfer(map, x, y, z, w, h, d, bevel = 0.055, parent = fixed) {
  return medievalArch.bevelBox(T, archM, parent, mat(map), x, y, z, w, h, d, bevel);
}

// Distances in metres, including threshold spurs and a curved verge.
function pathDist(x, z) {
  const X = Math.abs(x);
  return Math.min(
    Math.hypot(x-8.5-clamp((z+1.3)/4.3)*1.1,Math.max(-1.3-z,z-3,0))-.96, // forge threshold
    Math.hypot(Math.max(X - 16.2, 0), z - 3.04 - .195*Math.sin(x*.573)) - 1.55,               // Lower Cobble Main Street
    Math.hypot(X - 14.2, Math.max(-13.0 - z, z - 3.2, 0)) - 1.48,   // West & East Cobble Stairs
    Math.hypot(Math.max(X - 14.5, 0), z + 12.5) - 1.65,             // Upper Citadel Lane
    Math.hypot(Math.max(X - 5.2, 0), Math.max(-23.5 - z, z + 15.0, 0)) - 1.75, // Cathedral Cobble Square
    Math.hypot(X - (9.02+clamp((z+3.6)/6)*1.71+.24*Math.sin(z)), Math.max(-3.64 - z, z - 6.8, 0)) - 1.13,
    Math.hypot(Math.max(10.98-X, X-14.15, 0),z+.18)-.9, // link the courtyards to both stairs
    Math.hypot(X-15.11,Math.max(-15.09-z,z+12.87,0))-1.21,
    Math.hypot(X-8.31, z-5.18)-1.15,    // Village Side Lanes
    Math.hypot(x + 10.8, Math.max(4.0 - z, z - 14.5, 0)) - 1.18,    // West Dock Road
    Math.hypot(x - 10.6, Math.max(4.0 - z, z - 12.6, 0)) - 1.05     // East Pier Road
  );
}

// Follow the artist's grout lines. Store offsets to each connected stone's
// centre on a torus, so a stone crossing the texture seam stays in one piece.
function cobbleOffsets(pattern){
  const stride=256,count=stride*stride,dx=new Int8Array(count),dz=new Int8Array(count)
  const ink=pattern.getImageData(0,0,stride,stride).data
  const seen=new Uint8Array(count),queue=new Uint32Array(count)
  for(let i=0;i<count;i++) seen[i]=+(ink[4*i+1]<92)
  const delta=(u,v)=>((u-v+128)&255)-128
  for(let start=0;start<count;start++){
    if(seen[start])continue
    const x0=start&255,y0=start>>>8
    let n=1,sx=0,sy=0
    seen[start]=1;queue[0]=start
    for(let j=0;j<n;j++){
      const a=queue[j],x=a&255,y=a>>>8
      sx+=delta(x,x0);sy+=delta(y,y0)
      for(const b of [(a&65280)|((x+1)&255),(a&65280)|((x-1)&255),(a+256)&65535,(a-256)&65535]){
        if(!seen[b]){seen[b]=1;queue[n++]=b}
      }
    }
    if(n<10||n>780)continue
    const cx=x0+Math.round(sx/n),cy=y0+Math.round(sy/n)
    for(let j=0;j<n;j++){
      const a=queue[j]
      dx[a]=delta(cx,a&255);dz[a]=delta(cy,a>>>8)
    }
  }
  return [dx,dz]
}
function groundMap(){
  const px=48,N=52*px,rand=artRoll(77013)
  function tile(img,size){
    const ctx=sheet(size)
    ctx.fillStyle=ctx.createPattern(img,'repeat')
    ctx.beginPath();ctx.rect(0,0,size,size);ctx.fill()
    return ctx
  }
  const grass=tile(art.T_Ground_Meadow,N),road=tile(art.T_Ground_Cobble,N)
  const dirt=tile(art.T_Ground_Dirt,128).getImageData(0,0,128,128).data
  const [dx,dz]=cobbleOffsets(road)
  // A continuous signed distance field shared by both terraces and the vault.
  const step=6,M=N/step+1,field=new Float32Array(M*M)
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){
    const x=i*step/px-26,z=j*step/px-26
    let d=pathDist(x,z)
    if(Math.abs(x)<5.65&&((z>1.1&&z<4.9)||(z< -10.4&&z> -15.6)))d=Math.min(d,-.61)
    const wave=.111*Math.sin(x*1.72+z*2.4)+.086*Math.cos(z*4.31-x*3.29)+.053*Math.sin(x*8.11+z*7.26)
    field[j*M+i]=d+wave
  }
  function dist(i,j) {
    const u=clamp(i/step,0,M-1.0001),v=clamp(j/step,0,M-1.0001)
    const x=u|0,y=v|0,k=y*M+x
    return mix(mix(field[k],field[k+1],u-x),mix(field[k+M],field[k+M+1],u-x),v-y)
  }
  const img=road.getImageData(0,0,N,N),a=img.data
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const p=4*(j*N+i),d=dist(i,j)
    if(d<-.63)continue
    if(d>.75){a[p+3]=0;continue}
    const stone=(j&255)*256+(i&255)
    const inner=dist(i+dx[stone],j+dz[stone])
    const base=((j&127)*128+(i&127))*4
    const grit=(dirt[base+1]-101)*.0022
    const edge=.343+.11*Math.sin(i*.12+j*.16)+.079*Math.cos(j*.28-i*.22)+grit+.075*Math.cos(i*.042+j*.067)
    const worn=clamp((inner+.083+grit*.45)*15)
    const fade=clamp((edge-d+(rand()-.5)*.082)*5.3)
    const moss=clamp((inner+.24+grit)*3)*clamp((78-a[p+1])*.05)*.68
    for(let c=0;c<3;c++)a[p+c]=mix(mix(a[p+c],c===1?99:58,moss),dirt[base+c]*(c===0?1.12:1.22),worn)
    a[p+3]=255*Math.max(1-worn,fade)
  }
  road.putImageData(img,0,0)
  groundCover=makeMeadowField(px,N,dist,grass,road)
  const glaze=sheet(N)
  for(let j=0;j<247;j++){
    const u=rand()*N,v=rand()*N,r=44+rand()*187
    const g=glaze.createRadialGradient(u,v,0,u,v,r)
    g.addColorStop(0,rand()>.45?'rgba(255,217,107,.086)':'rgba(24,52,59,.095)')
    g.addColorStop(1,'transparent')
    glaze.fillStyle=g;glaze.beginPath();glaze.arc(u,v,r,0,TAU);glaze.fill()
  }
  // Bake soft occlusion from actual footprints. Round tree roots and the well separately.
  glaze.fillStyle='#18192a'
  function contact(x,z,w,d,circular=false){
    for(let j=14;j>0;j--){
      const r=2.04*j
      glaze.globalAlpha=.038*(1-j/17)
      glaze.beginPath()
      if(circular)glaze.ellipse(x+w/2,z+d/2,w*.55+r,d*.55+r*.65,0,0,TAU)
      else glaze.roundRect(x-r,z-r,w+2*r,d+2*r,r)
      glaze.fill()
    }
    glaze.globalAlpha=1
  }
  for(const b of W.solids)if(b.kind!=='water'){
    contact((26+b.x)*px,(26+b.z)*px,(b.X-b.x)*px,(b.Z-b.z)*px,b.kind==='tree')
  }
  contact((26+6.85)*px,(26+6.75)*px,1.5*px,1.5*px,true)
  for(const [x,z,w] of [[-12.5,-8.5,7],[5.5,-8.5,7],[-22,-1,6],[16,-1,6]])
    contact((26+x)*px,(26+z-.06)*px,w*px,.08*px)
  // A sparse drift of leaves sampled from the supplied maple.
  glaze.globalAlpha=.82
  for(const b of W.solids.filter(b=>b.name==='autumnMaple')){
    for(let i=0;i<75;i++){
      const a=rand()*TAU,r=rand()*4.4,u=26+(b.x+b.X)/2+Math.cos(a)*r,v=26+(b.z+b.Z)/2+Math.sin(a)*r
      glaze.drawImage(art.S_Puff_Autumn,18+Math.floor(rand()*28),18+Math.floor(rand()*24),4,3,Math.round(px*u),Math.round(px*v),3,2)
    }
  }
  grass.drawImage(glaze.canvas,0,0)
  road.globalCompositeOperation='source-atop'
  road.drawImage(glaze.canvas,0,0)
  edgeStrokes(road,grass,dist,N)
  const floor=tex(grass,false,true),paving=tex(road,false,true)
  floor.name='T_Ground_Meadow · 48 px/m'
  paving.name='T_Ground_Cobble + T_Ground_Dirt · 48 px/m'
  return [floor,new T.MeshLambertMaterial({name:'Cobble verge',alphaTest:.45,map:paving})]
}
const [groundTex,roadMat] = groundMap(), footprints = [];
mat(groundTex).color.setRGB(1.0,1.02,1.0)
const paving=[];
function floorSheet(f, map) {
  const g = new T.PlaneGeometry(f.X - f.x, f.Z - f.z).rotateX(-PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv, x = (f.x + f.X) / 2, z = (f.z + f.Z) / 2;
  for (let i = 0; i < 4; i++) {
    const X = p.getX(i) + x, Z = p.getZ(i) + z;
    p.setY(i, heightAt(f, X, Z));
    uv.setXY(i, (X + 26) / 52, 1 - (Z + 26) / 52);
  }
  g.computeVertexNormals();
  const o = mesh(g, map, x, 0, z); o.castShadow = false;
  const hit = new T.Mesh(g, mat(map)); hit.position.set(x, 0, z); hit.updateMatrixWorld(); footprints.push(hit);
  return o;
}

// Only dress free edges. Split at every neighbour and discard shared faces,
// including bridge approaches and the high and low landings of both staircases.
const mortarStone = new T.MeshLambertMaterial({name:'Recessed lime joints',map:stepWarm,color:0x675e58})
const masonryStats = {corners:0, coping:0, slabs:0, fernAnchors:0, wetStones:0}
const wallRand = artRoll(164903)
const pierCorners=new Set()
function coping(x0,z0,x1,z1,y,width=.395) {
  const length=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(length/.92))
  const across=x0!==x1
  let t=0
  const at=(u,v,h,b,m)=>{
    const l=(u+v)*.5
    return chamfer(m,mix(x0,x1,l),h,mix(z0,z1,l),
      across?(v-u)*length:b,.187,across?b:(v-u)*length,.032)
  }
  at(0,1,y-.143,width-.038,mortarStone)
  for(let i=0;i<n;i++){
    const end=i===n-1?1:(i+1+(wallRand()-.5)*.28)/n
    const gap=Math.min(.011/length,.08/n)
    at(t+gap,end-gap,y-.109-wallRand()*.009,width,wallRand()<.34?stepWarm:paleTrim)
    masonryStats.coping++
    t=end
  }
}
function terraceEdge(f,along,s){
  const k=along?'x':'z',l=along?'z':'x',a=f[k],b=f[k.toUpperCase()]
  const outside=f[s<0?l:l.toUpperCase()],y=f.y
  const candidates=W.floors.filter(g=>g!==f && Math.abs(g[s<0?l.toUpperCase():l]-outside)<.001 &&
      g[k]<b && g[k.toUpperCase()]>a)
  const cuts=[...new Set([a,b,...candidates.flatMap(g=>[Math.max(a,g[k]),Math.min(b,g[k.toUpperCase()])])])].sort((a,b)=>a-b)
  const locate=(u,off=0)=>along?[u,outside+off*s]:[outside+off*s,u]
  for(let j=1;j<cuts.length;j++){
    const lo=cuts[j-1],hi=cuts[j],mid=(lo+hi)*.5
    const other=candidates.find(g=>g[k]<mid&&mid<g[k.toUpperCase()])
    if(other && Math.abs(heightAt(other,...locate(mid))-y)<.001)continue
    coping(...locate(lo,-.079),...locate(hi,-.079),y)
    if(y<1.5)continue
    for(const u of [lo,hi]){
      const [x,z]=locate(u),id=x+'/'+z
      if(pierCorners.has(id)) continue
      pierCorners.add(id)
      // Anchor the pilaster inside each terrace so its cap never projects over a tread.
      const px=clamp(x,f.x+.178,f.X-.178), pz=clamp(z,f.z+.178,f.Z-.178)
      chamfer(darkGranite,px,(y-1.72)/2,pz,.552,y+1.59,.552,.077)
      for(const dy of [.34,1.52,2.62])chamfer(stepWarm,px,y-dy,pz,.601,.155,.601,.042)
      chamfer(paleTrim,px,y-.118,pz,.647,.211,.647,.05)
      masonryStats.corners++
      const yaw=along?(s>0?0:PI):s*PI/2
      const pos=r=>[px+Math.sin(yaw)*r,pz+Math.cos(yaw)*r]
      const [gx,gz]=pos(.32)
      decalQuad('S_Decal_Garland',gx,y-.41,gz,.56,.54,Math.floor(wallRand()*4),yaw,-.048,u===lo)
      decalQuad('S_Decal_Lichen',px,y-.008,pz,.47,.36,1,yaw,-PI/2)
    }
  }
}

// Each tread has its own plan and continuous UVs. Cut the notch directly
// into the sunlit nosing, with a second, recessed break in the front face.
function flagstone(map,x,y,z,w,d,random,landing=false) {
  masonryStats.slabs++
  const notch=w*(.22+.56*random()),size=.023+.034*random()
  const cut=.003+.021*random()**2,front=d*.5,back=-front
  const rim=[[0,.015],[.024,.002],[notch-size,0],[notch,cut],[notch+size*.76,0],[w-.023,.003],[w,.018]]
  const pos=[],uv=[],ox=random(),oy=random()
  const quad=(a,b,c,e,top=false)=>{
    for(const v of [a,b,c,a,c,e]){
      pos.push(...v)
      uv.push(ox+v[0]*.75,oy+(top?-v[2]:v[1])*.75)
    }
  }
  const sections=rim.map(([u,inset],i)=>{
    const chip=i===3?cut:0
    const a=u-w/2, bevel=i===0?.005:i===6?-.005:0
    const lip=front-inset+chip
    return [[a,-.103,lip-.012],[a,-.074,lip],[a,-.021-chip*.88,lip-.20*chip],
            [a+bevel,0,lip-.018-chip],[a+bevel,0,back+.012],[a,-.018,back],[a,-.103,back]]
  })
  for(let i=1;i<sections.length;i++){
    const p=sections[i-1],q=sections[i]
    for(let j=0;j<7;j++){
      const k=(j+1)%7
      quad(p[j],q[j],q[k],p[k],j===3||j===6)
    }
  }
  for(const end of [0,6]){
    const pts=sections[end].slice()
    if(end===6)pts.reverse()
    for(let i=1;i<pts.length-1;i++)for(const v of [pts[0],pts[i],pts[i+1]]){
      pos.push(...v);uv.push(ox+v[2]*.75,oy+v[1]*.75)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const cap=mesh(g,map,x,y,z)
  if(landing)cap.rotation.y=(random()-.5)*.017
}
function landing(x,y,z,w,sign,random){
  const n=5
  chamfer(mortarStone,x,y-.059,z+sign*.088,w,.132,.248,.009)
  let prev=-w*.5
  for(let i=0;i<n;i++){
    const next=i===n-1?w*.5:w*((i+1+.28*(random()-.5))/n-.5)
    const depth=.254+.149*random()
    flagstone(i%3===1?paleTrim:stepWarm,x+(prev+next)/2,y+.019,z+sign*(depth*.5-.042),
      next-prev-.018,depth,random,true)
    prev=next
  }
}

// Navigation and the model share one flight. Each riser crosses the
// ramp at mid-height, limiting vertical error at the foot to 8 cm.
function sanctuarySteps(f){
  const landing=W.floors.find(q=>q.landing),r=artRoll(839099)
  const count=f.risers,going=(f.Z-f.z)/count,rise=(f.y-f.end)/count
  const sides=W.solids.filter(b=>b.edge==='cheek').sort((a,b)=>a.x-b.x)
  const left=sides[0].X,right=sides[1].x,width=right-left,x=(left+right)/2
  function course(i,z,d,y){
    const foot=f.end-.12,h=y-foot-.066
    chamfer(riserStone,x,foot+h/2,z-.023,width,h,d+.008,.021)
    chamfer(mortarStone,x,y-.068,z-.004,width,.097,d,.007)
    const n=i%2?4:3
    let prev=left
    for(let j=0;j<n;j++){
      const next=j===n-1?right:left+width*((j+1+.28*(r()-.5))/n)
      flagstone(r()<.33?stepWarm:paleTrim,(prev+next)/2,y,z+.009,next-prev-.013,d+.018,r,true)
      prev=next
    }
    for(const b of sides){
      const cx=(b.x+b.X)/2,bw=b.X-b.x,top=y+b.top-f.y
      chamfer(stoneBrick,cx,(top+foot-.061)/2,z,bw,top-foot-.061,d+.012,.024)
      chamfer(i%3===0?stepWarm:paleTrim,cx,top-.057,z,bw+.046,.114,d-.009,.018)
      if(i%3===0)decalQuad('S_Decal_Lichen',cx,top+.004,z,.27,.21,i%4,0,-PI/2)
    }
  }
  // The ramp starts half a tread before the first vertical riser.
  chamfer(darkGranite,x,f.end-.13,f.Z-going*.25,f.X-f.x,.216,going*.5+.054,.012)
  for(let k=0;k<5;k++){
    const w=(f.X-f.x)/5
    chamfer(k%2?paleTrim:stepWarm,f.x+(k+.5)*w,f.end-.046,f.Z-going*.25,w-.009,.093,going*.5+.01,.009)
  }
  for(let i=1;i<=count;i++)course(i,f.Z-i*going,going,f.end+i*rise)
  const start=f.z-going/2,depth=start-landing.z
  course(count+1,start-depth/2,depth,landing.y)
}

// Build Terraces, Mossy Stone Retaining Walls, Cobblestone Steps, Timber Docks & Upper Gatehouse Bridge
for (const f of W.floors) {
  const x = (f.x + f.X) / 2, z = (f.z + f.Z) / 2, w = f.X - f.x, d = f.Z - f.z, y = f.y;
  const o = floorSheet(f, groundTex);
  if(f.risers || f.landing){
    o.removeFromParent()
    if(f.risers){
      sanctuarySteps(f)
      commitLayer('02. Stairs',f.name)
    }
    continue
  }
  if(!['deck','stairs'].includes(f.type)){
    const road=new T.Mesh(o.geometry,roadMat)
    road.position.copy(o.position);road.position.y+=.009
    road.receiveShadow=true
    paving.push(road)
    if(f.type!=='land'){o.material=mat(stoneBrick);o.geometry=o.geometry.clone()
      const uv=o.geometry.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*52*46/128,uv.getY(i)*52*46/128)
    }
  }
  if (f.type === 'land') {
    ashlar(darkGranite, x, (y - 2.4) / 2 - 0.02, z, w - 0.02, y + 2.38, d - 0.02, 4.4);
    for(const s of [-1,1]) for(const along of [true,false])terraceEdge(f,along,s)
  } else if (f.type === 'stairs') {
    o.removeFromParent();
    // R7 · Authentic Riverside Dressed Flagstone Stairs (T_Stair_WornFlags matched 1:1 to T_Ground_Cobble!):
    // Clean recessed dark risers, wide beveled limestone treads, continuous stepped stone cheeks & corner lichen!
    const steps = 18, stepD = d / steps, stepH = y / steps;
    const stairRand = artRoll(71131 + Math.round(x * 97));
    const srng = (a, b) => a + stairRand() * (b - a);
    // Solid stepped foundation core beneath the flight
    for (let i = 0; i < steps; i++) {
      const sz = f.z + d * (i + 0.5) / steps, sy = y * (1 - (i + 0.5) / steps);
      // Recessed dark vertical riser tucked cleanly under the overhanging beveled tread lip
      ashlar(riserStone, x, sy - stepH * .5 - .039, sz - .008, w - .46, stepH - .042, stepD - .003, 1.4);
      if (sy > 0.35) ashlar(darkGranite, x, (sy - stepH) * 0.5 - 0.55, sz, w - 0.06, sy - stepH + 1.1, stepD + 0.01, 2.8);

      // 3-4 WIDE, cleanly aligned dressed limestone flagstone tread slabs with sunlit 45° front nosing!
      const innerW = w - 0.52;
      chamfer(mortarStone,x,sy-.063,sz+.002,innerW,.101,stepD+.009,.006)
      const nSlabs = i % 2 ? 3 : 4;
      let bx = x - innerW * 0.5;
      for (let j = 0; j < nSlabs; j++) {
        const isLast = j === nSlabs - 1;
        const bw = isLast ? (x + innerW * 0.5 - bx) : (innerW / nSlabs) * srng(0.88, 1.12);
        const treadMat = stairRand() < 0.36 ? stepWarm : paleTrim;
        flagstone(treadMat,bx+bw*.5,sy+srng(-.002,.002),sz+.009,bw-srng(.011,.017),stepD+.026,stairRand)
        bx += bw;
      }

      // Clean chamfered stepped stone side cheeks & dressed coping curb flanking the stair flight
      for (const s of [-1, 1]) {
        const cx = x + s * (w * 0.5 - 0.14);
        chamfer(archM.cobbleWall, cx, sy + 0.13, sz, 0.28, 0.34, stepD + 0.03, 0.04);
        chamfer(paleTrim, cx, sy + 0.31, sz, 0.32, 0.08, stepD + 0.045, 0.025);
        // Subtle Riverside moss lichen & tiny fernlets tucked ONLY in damp outer curb corners!
        if (i % 3 === 1 || stairRand() < 0.32) {
          decalQuad('S_Decal_Lichen', cx - s * 0.205, sy + 0.006, sz + 0.02, srng(0.20, 0.34), srng(0.18, 0.28),
            Math.floor(stairRand() * 4), srng(-0.4, 0.4), -PI / 2, stairRand() < 0.5);
        }
        if (i % 5 === 2) {
          rootedFern(cx-s*.215,sy,sz+.04,.248,.217,Math.floor(stairRand()*4),
            s*.35+srng(-.2,.2),stairRand()<.5)
        }
      }
    }
    // Clean dressed threshold coping slabs at top & bottom landings bridging smoothly into the cobble street!
    landing(x,y,f.z,w-.49,-1,stairRand)
    landing(x,0,f.Z,w-.49,1,stairRand)
    // Rustic Oak Handrails with Chamfered Brass Caps grounded cleanly into the stone stair cheeks
    for (const s of [-1, 1]) for (let j = 0; j <= 4; j++) {
      const bx = x + s * (w / 2 - 0.14), bz = f.z + 0.16 + j * (d - 0.32) / 4, by = heightAt(f, bx, bz);
      chamfer(oakPlank, bx, by + 0.56, bz, 0.17, 0.94, 0.17, 0.028);
      chamfer(archM.brass, bx, by + 1.04, bz, 0.21, 0.09, 0.21, 0.025);
      if (j < 4) {
        const bz2 = f.z + 0.16 + (j + 1) * (d - 0.32) / 4, by2 = heightAt(f, bx, bz2);
        rod(oakPlank, [bx, by + 0.88, bz], [bx, by2 + 0.88, bz2], 0.072);
      }
    }
  } else if (f.type === 'deck') {
    o.removeFromParent();
    // Recessed cross-bedding below the visible gaps. The player cannot fall between boards.
    ashlar(archM.darkOak,x,y-.162,z,w-.024,.158,d-.024,3.4)
    const cross = w < d, n = Math.ceil((cross ? d : w) / 0.36);
    for (let i = 0; i < n; i++) {
      const dx = cross ? x : f.x + (i + 0.5) * w / n, dz = cross ? f.z + (i + 0.5) * d / n : z;
      const plank=ashlar(rnd() < 0.52 ? oakPlank : honeyPlank, dx, y - 0.09 + range(-0.014, 0.014), dz, cross ? w + range(-0.08, 0.08) : w / n - 0.015, 0.18, cross ? d / n - 0.015 : d + range(-0.08, 0.08), 3.4);
      // Align the grain along the long edge of each board, including the turn at the dock.
      const uv=plank.geometry.attributes.uv
      for(let k=8;k<12;k++){
        const a=k&1,b=+(k<10)
        uv.setXY(k,(cross?a*w:b*d)*.39+i*.279,(i%6+.04+(cross?b:a)*.92)/6)
      }
    }
    for (const s of [-1, 1]) {
      const nPosts = Math.ceil((cross ? d : w) / 2.2);
      for (let k = 0; k <= nPosts; k++) {
        const px = cross ? x + s * w * 0.46 : f.x + 0.15 + (w - 0.3) * k / nPosts;
        if(f.name==='West Pier Approach' && !cross && k!==0 && k!==nPosts)continue
        if(!cross && s===-1 && ((f.name==='West Timber Dock'&&px<-8.27)||f.name==='East Timber Dock'))continue
        const pz = cross ? f.z + 0.15 + (d - 0.3) * k / nPosts : z + s * d * 0.46;
        rod(oakPlank, [px, y - 2.0, pz], [px, y + 0.46, pz], 0.13);
        box(archM.iron, px, y + 0.30, pz, 0.26, 0.08, 0.26);
      }
    }
  } else if (f.name === 'Gatehouse Bridge') {
    ashlar(darkGranite, x, y - 0.42, z, w, 0.82, d, 4.4);
    coping(f.x,f.Z-.064,f.X,f.Z-.064,y,.488)
    // The north edge opens onto the cathedral square.
    for (const s of [1]) {
      const rz = z + s * (d / 2 - 0.14);
      chamfer(stoneBrick, x, y + 0.36, rz, w, 0.60, 0.28, 0.045);
      const nCaps = Math.max(4, Math.round(w / 1.15));
      for (let ci = 0; ci < nCaps; ci++) {
        const cx = x - w * 0.5 + (ci + 0.5) * w / nCaps;
        chamfer(ci%4===2?stepWarm:paleTrim, cx, y + 0.71, rz, w / nCaps - 0.02, 0.11, 0.36, 0.032);
        if(Math.abs(cx)>2.2){
          const len=[1.21,.94,.57,.64,.66,.64,.76,.59,1.18,.92][ci]
          const gx=cx+Math.sin(ci*5.12)*.24
          decalQuad('S_Decal_Garland',gx,y+.68-len*.335,rz+.17,len,len*.753,ci%4,0,-.064,ci%2===0)
          if(ci===0||ci===8)decalQuad('S_Decal_Garland',gx+.36,y+.18,rz+.19,.72,1.06,2,0,-.058,true)
          decalQuad('S_Decal_Lichen',gx+.18,y+.771,rz,.46,.31,2,0,-PI/2)
        }
      }
    }
  }
  commitLayer(f.type==='land'?'01. Terraces':f.type==='stairs'?'02. Stairs':f.type==='deck'?'03. Piers':'04. Bridges',f.name)
}

// Iconic Mossy Medieval Stone Arch Bridge ("Cầu Đá Cổ" — Chamfered Dressed Coping Stones & Mossy Piers!)
for (let i = 0; i < 38; i++) {
  const x = -5.36 + 0.29 * i, t = x / 5.5;
  const y = 1.02 - clamp((Math.abs(x) - 1.2) / 4.3) * 1.02;
  const b = 0.28 - 2.35 * (1 - Math.sqrt(Math.max(0.01, 1 - t * t)));
  const rot = -Math.atan(Math.abs(x) < 1.2 ? 0 : Math.sign(x) * (1.02 / 4.3));
  ashlar(darkGranite, x, (y + b) / 2 - 0.02, 3.0, 0.30, Math.max(0.35, y - b), 3.6, 4.0).rotation.z = rot;
  for (const rz of [1.24, 4.76]) {
    const ang = -Math.atan(2.35 * t / Math.sqrt(Math.max(0.05, 1 - t * t)) / 5.5);
    ashlar(i % 3 === 0 ? stoneBrick : paleTrim, x, b + 0.10, rz, 0.30 / Math.cos(ang), 0.34, 0.22, 3.0).rotation.z = ang;
    chamfer(stoneBrick, x, y + 0.25, rz, 0.30, 0.44, 0.32, 0.032).rotation.z = rot;
    if (i % 2 === 0) chamfer(paleTrim, x + 0.145, y + 0.52, rz, 0.56, 0.12, 0.38, 0.035).rotation.z = rot;
    if (i % 6 === 2) {
      chamfer(stoneBrick, x, y + 0.36, rz, 0.36, 0.66, 0.40, 0.045).rotation.z = rot;
      chamfer(paleTrim, x, y + 0.72, rz, 0.42, 0.09, 0.46, 0.03).rotation.z = rot;
    }
    if (i % 7 === 3) {
      decalQuad('S_Decal_Lichen', x, y + 0.58, rz + (rz > 3 ? 0.16 : -0.16), 0.36, 0.26, i % 4, 0, -0.35, i % 2 === 0);
    }
  }
}
for (const s of [-1, 1]) for (const rz of [1.24, 4.76]) {
  chamfer(darkGranite, s * 5.42, -0.5, rz, 0.74, 2.5, 0.74, 0.085);
  for(const h of [-.74,-.27,.56])chamfer(stepWarm,s*5.42,h,rz,.796,.142,.796,.038)
  chamfer(paleTrim, s * 5.42, 0.74, rz, 0.86, 0.18, 0.86, 0.055);
  chamfer(paleTrim, s * 5.42, 0.87, rz, 0.56, 0.12, 0.56, 0.045);
}

// Chamfered Stone Retaining Parapets on Upper Terraces (Individual Beveled Copings + Corner End-Piers + Moss Garlands!)
for (const [x0, x1, zPos, yPos] of [[-12.4, -5.6, -8.62, 3.8], [5.6, 12.4, -8.62, 3.8], [-21.8, -16.1, -1.12, 3.8], [16.1, 21.8, -1.12, 3.8]]) {
  const cx = (x0 + x1) / 2, len = x1 - x0;
  chamfer(stoneBrick, cx, yPos + 0.35, zPos, len, 0.62, 0.28, 0.045);
  const nCaps = Math.max(4, Math.round(len / 0.95));
  for (let k = 0; k < nCaps; k++) {
    const px = x0 + (k + 0.5) * len / nCaps;
    chamfer(k % 3 === 0 ? stepWarm : paleTrim, px, yPos + 0.70, zPos, len / nCaps - 0.025, 0.11, 0.36, 0.032);
    if (k % 2 === 1) {
      decalQuad('S_Decal_Garland', px, yPos + 0.42, zPos + 0.19, 0.56, 0.52, k % 4, 0, -0.06, k % 3 === 0);
    }
  }
  // Chamfered end-pilasters softening both ends of every terrace parapet!
  for (const ex of [x0 + 0.16, x1 - 0.16]) {
    chamfer(stoneBrick, ex, yPos + 0.42, zPos, 0.44, 0.82, 0.44, 0.06);
    chamfer(paleTrim, ex, yPos + 0.86, zPos, 0.52, 0.11, 0.52, 0.04);
  }
}

commitLayer('04. Bridges','Vaults and parapets')
fixed.add(...paving)
commitLayer('13. Paving','Cobble and worn earth')
// Wrought-Iron Medieval Streetlamps, Chimney Smoke & Forge Sparks
const lights = [], stoves = [], forgeSparks = [], glowCore = new T.MeshLambertMaterial({color:0x643b1a,emissive:0xffdc83});
function streetLamp(x, y, z) {
  const h = groundLevel(x,z)??0, lower=h+2.48-y;
  rod(archM.iron, [x, h, z], [x, y - 0.32, z], 0.088, fixed, 8, 0.056);
  for (const [k, r, d, m] of [[0.22, 0.20, 0.48, darkGranite], [0.48, 0.17, 0.10, archM.brass], [1.90, 0.11, 0.15, archM.brass], [2.18, 0.24, 0.10, archM.iron], [2.48, 0.20, 0.52, glowCore], [2.78, 0.31, 0.15, archM.iron], [2.94, 0.08, 0.20, archM.brass]]) {
    const o = rod(m, [x, h + k - (k>1.8?lower:0) - d / 2, z], [x, h + k - (k>1.8?lower:0) + d / 2, z], r, fixed, k === 2.48 ? 4 : 8, k === 2.78 ? 0.08 : r);
    if (k === 2.48) o.rotation.y = PI / 4;
  }
  for (const i of [-1, 1]) for (const j of [-1, 1]) box(archM.iron, x + i * 0.15, y, z + j * 0.15, 0.035, 0.54, 0.035);
  lights.push([x, y, z, 1.38,5]);
}
for (const l of W.lights) streetLamp(l.x, l.y, l.z);

// Install Medieval Cathedral, Twin-Tower Castle Gatehouse, Clocktower, Gazebo & Tudor Cottages!
function install(g, x, y, z) {
  g.position.set(x, y, z);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  fixed.add(g);
}

commitLayer('05. Lamps')
const gh = medievalArch.makeGatehouse(T);
workshop(gh.group,'gate')
install(gh.group, 0, 3.8, -14.65);
commitLayer('06. Landmarks','Long Mon')
install(gh.span,0,3.8,-14.65)
commitLayer('06. Landmarks','Long Mon / Vòm')
for (const [dx, dy, dz] of gh.lights) lights.push([dx, 3.8 + dy, -14.65 + dz, 1.4,6]);

for (const b of W.solids) {
  const x = (b.x + b.X) / 2, z = (b.z + b.Z) / 2, y = b.y, w = b.X - b.x, d = b.Z - b.z;
  if (b.kind === 'house') {
    const built = b.design === 'cathedral' ? medievalArch.makeCitadelCathedral(T)
      : b.design === 'watchtower' ? medievalArch.makeWatchPavilion(T)
      : medievalArch.makeMedievalCottage(T, b.design, w, d, b.facing);
    const publicHall=['cathedral','watchtower'].includes(b.design)
    if(publicHall)workshop(built.group,b.design)
    install(built.group, x, y, z);
    commitLayer(publicHall?'06. Landmarks':'07. Houses',b.name)
    for (const [dx, dy, dz] of built.lights) lights.push([x + dx, y + dy, z + dz, b.design === 'cathedral' ? 1.55 : 1.15,publicHall?6:7]);
    if (built.chimney) stoves.push([x + built.chimney[0], y + built.chimney[1], z + built.chimney[2]]);
    if (built.sparks) for (const [sx, sy, sz] of built.sparks) forgeSparks.push([x + sx, y + sy, z + sz]);
  } else if (b.kind === 'tower') {
    const ct = medievalArch.makeClockTower(T);
    workshop(ct.group,'clocktower')
    install(ct.group, x, y, z);
    commitLayer('06. Landmarks',b.name)
    for (const [dx, dy, dz] of ct.lights) lights.push([x + dx, y + dy, z + dz, 1.6,6]);
  }
}

// 48px/m PIXEL-ART MEDIEVAL FARM ("Vườn Nông Trại" — Hand-Painted Crops, Pixel Scarecrow & Textured Harvest Cart!)
{
  const gx0 = -9.5, gx1 = -6.3, gz0 = 5.7, gz1 = 9.2;
  // Pixel-painted tilled dark garden soil bed + raised furrow strips
  ashlar(pProps.soilBed, (gx0 + gx1) / 2, 0.05, (gz0 + gz1) / 2, gx1 - gx0 - 0.18, 0.10, gz1 - gz0 - 0.18, 1.4);
  const plantCard = (m, x, y, z, w, h) => {
    const o = board(m, x, y + h * 0.48, z, w, h, range(-0.18, 0.18));
    o.rotation.x = -0.14;
    if (rnd() < 0.5) o.scale.x *= -1;
    return o;
  };
  for (let row = 0; row < 4; row++) {
    const rx = gx0 + 0.55 + row * 0.72;
    ashlar(pProps.soilBed, rx, 0.13, (gz0 + gz1) / 2, 0.48, 0.10, gz1 - gz0 - 0.62, 1.0);
    for (let k = 0; k < 5; k++) {
      const pz = gz0 + 0.62 + k * 0.58;
      if (k < 2) {
        plantCard(pProps.wheat, rx + range(-0.04, 0.04), 0.14, pz, 0.78, 0.92);
      } else if (k === 2 || k === 3) {
        plantCard(pProps.pumpkin, rx + range(-0.05, 0.05), 0.14, pz, 0.72, 0.58);
      } else {
        plantCard(pProps.cabbage, rx + range(-0.05, 0.05), 0.14, pz, 0.70, 0.52);
      }
    }
  }
  // Hand-Painted Pixel-Art Medieval Scarecrow standing in the farm!
  const sc = board(pProps.scarecrow, -8.85, 0.96, 6.25, 1.25, 1.65, 0.08);
  sc.rotation.x = -0.12;
  // Rustic split-rail oak garden fence around the farm plot
  const posts = [];
  for (let x = gx0; x <= gx1 + 0.05; x += 0.8) { posts.push([x, gz0]); posts.push([x, gz1]); }
  for (let z = gz0 + 0.8; z < gz1 - 0.1; z += 0.8) { posts.push([gx0, z]); posts.push([gx1, z]); }
  for (const [px, pz] of posts) box(oakPlank, px, 0.40, pz, 0.11, 0.80, 0.11);
  for (const ry of [0.28, 0.56]) {
    box(oakPlank, (gx0 + gx1) / 2, ry, gz0, gx1 - gx0, 0.08, 0.07);
    box(oakPlank, (gx0 + gx1) / 2, ry, gz1, gx1 - gx0, 0.08, 0.07);
    box(oakPlank, gx0, ry, (gz0 + gz1) / 2, 0.07, 0.08, gz1 - gz0);
    box(oakPlank, gx1, ry, (gz0 + gz1) / 2, 0.07, 0.08, gz1 - gz0);
  }
  // Hand-Crafted Wooden Harvest Cart with Spoked Pixel Wheels, Woven Hay Bale, Grain Sack & Pixel Pumpkins!
  const cx = -13.2, cz = 7.8;
  box(oakPlank, cx, 0.50, cz, 1.48, 0.12, 0.96);
  for (const sz of [-0.46, 0.46]) box(honeyPlank, cx, 0.74, cz + sz, 1.44, 0.40, 0.08);
  box(honeyPlank, cx - 0.70, 0.74, cz, 0.08, 0.40, 0.96);
  // Crisp Pixel Spoked Wooden Wagon Wheels (NOT solid cylinders!)
  for (const sz of [-0.54, 0.54]) {
    const wh = board(pProps.cartWheel, cx, 0.46, cz + sz, 0.92, 0.92, 0);
    wh.castShadow = true;
  }
  for (const sz of [-0.28, 0.28]) rod(oakPlank, [cx + 0.72, 0.48, cz + sz], [cx + 1.44, 0.20, cz + sz], 0.045);
  // Textured Golden Woven Hay Bale + Burlap Flour Sack + Pixel Pumpkin!
  ashlar(pProps.hayBale, cx - 0.24, 0.82, cz, 0.76, 0.52, 0.72, 0.85);
  ashlar(pProps.sack, cx + 0.34, 0.72, cz - 0.18, 0.36, 0.38, 0.36, 0.65);
  plantCard(pProps.pumpkin, cx + 0.34, 0.55, cz + 0.18, 0.52, 0.42);
}

// DETAILED COVERED MEDIEVAL STONE WELL + WOODEN NOTICE BOARD + 3-ARROW SIGNPOST!
{
  const wx = 7.38, wz = 6.94;
  // Open well throat: the water is visible below the jointed ring.
  for(const y of [.19,.562])medievalArch.arcade(T,archM,fixed,wx,y,wz,.805,.805,.225,10,.384,true,y<.4?.314:0)
  medievalArch.arcade(T,archM,fixed,wx,.822,wz,.868,.868,.277,10,.167,true,.314)
  const wellWater = new T.Mesh(new T.CircleGeometry(0.60, 10), new T.MeshLambertMaterial({ color: 0x1b3c46 }));
  wellWater.rotation.x = -PI / 2; wellWater.position.set(wx, 0.78, wz); fixed.add(wellWater);
  for (const s of [-1, 1]) box(oakPlank, wx + s * 0.66, 1.38, wz, 0.14, 1.82, 0.14);
  rod(honeyPlank, [wx - 0.68, 1.56, wz], [wx + 0.86, 1.56, wz], 0.065);
  rod(archM.iron, [wx + 0.86, 1.56, wz], [wx + 0.86, 1.32, wz + 0.14], 0.035); // Crank handle
  rod(0xbba272, [wx, 1.55, wz], [wx, 1.02, wz], 0.025); // Rope
  const bucket = new T.Mesh(new T.CylinderGeometry(0.17, 0.13, 0.28, 8), mat(oakPlank));
  bucket.position.set(wx, 1.02, wz); fixed.add(bucket);
  for (const s of [-1, 1]) {
    const r = ashlar(archM.terracotta, wx, 2.30, wz + s * 0.42, 1.82, 0.12, 0.96, 128/46);
    r.rotation.x = s * 0.56;
  }
  box(archM.darkOak, wx, 2.54, wz, 1.86, 0.14, 0.14);

  // Medieval Timber Notice Board
  const nx = 9.30, nz = 5.95;
  for (const s of [-0.62, 0.62]) box(oakPlank, nx + s, 0.85, nz, 0.12, 1.7, 0.12);
  const boardMesh = new T.Mesh(new T.BoxGeometry(1.24, 0.92, 0.10), archM.noticeBoard);
  boardMesh.position.set(nx, 1.18, nz); boardMesh.castShadow = true; fixed.add(boardMesh);
  for (const s of [-1, 1]) { const r = ashlar(archM.terracotta, nx, 1.84, nz + s * 0.24, 1.52, 0.09, 0.56, 128/46); r.rotation.x = s * 0.52; }

  // 3-Arrow Medieval Wooden Signpost right at East Bridgehead (x = 6.2, z = 0.0)!
  const sx = 6.2, sz = 0.0;
  box(oakPlank, sx, 1.05, sz, 0.13, 2.1, 0.13);
  const a1 = box(honeyPlank, sx + 0.32, 1.82, sz, 0.72, 0.18, 0.06); a1.rotation.y = 0.2;
  const a2 = box(honeyPlank, sx - 0.30, 1.58, sz, 0.68, 0.18, 0.06); a2.rotation.y = -0.3;
  const a3 = box(honeyPlank, sx + 0.26, 1.34, sz, 0.62, 0.18, 0.06); a3.rotation.y = 0.8;
}

// Outdoor Oak Tavern Table & Benches with Glowing Candle Mug outside Quán Trọ Rồng Trắng (x = -14.8, z = 3.2)!
{
  const tx = -14.8, tz = 4.2;
  box(oakPlank, tx, 0.68, tz, 0.86, 0.10, 1.52);
  for (const sz of [-0.55, 0.55]) box(archM.darkOak, tx, 0.34, tz + sz, 0.72, 0.66, 0.12);
  for (const sx of [-0.72, 0.72]) box(honeyPlank, tx + sx, 0.38, tz, 0.32, 0.10, 1.36);
  // Warm candle + two wooden tavern mugs on table
  const mug1 = new T.Mesh(new T.CylinderGeometry(0.07, 0.08, 0.18, 6), mat(archM.brass));
  mug1.position.set(tx - 0.15, 0.82, tz - 0.24); fixed.add(mug1);
  const candle = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.18, 6), archM.lampCore);
  candle.position.set(tx + 0.05, 0.82, tz + 0.15); fixed.add(candle);
  lights.push([tx + 0.05, 0.96, tz + 0.15, 0.95]);
}

// Trailing Mossy Ivy draped down the Medieval Stone Arch Bridge parapets + Wooden Mill Flume Chute!
for (const ix of [-3.6, -1.8, 1.9, 3.7]) {
  const iv = new T.Mesh(new T.PlaneGeometry(.84, .59), archM.ivy);
  const crest=1.02-clamp((Math.abs(ix)-1.2)/4.3)*1.02
  iv.position.set(ix,crest+.23,4.986)
  iv.rotation.z=ix>0?-.218:.218
  iv.receiveShadow=true
  fixed.add(iv);
}
// Weathered Oak Waterwheel Flume Trough (animated pixel-water flow strip added in effects.js — zero flat cyan box!)
ashlar(oakPlank, -4.0, 2.70, -6.3, 0.86, 0.24, 5.2, 2.8);
for (const s of [-0.38, 0.38]) ashlar(archM.darkOak, -4.0 + s, 2.88, -6.3, 0.12, 0.28, 5.2, 2.8);
for (const fz of [-7.5, -5.6]) for (const fs of [-0.36, 0.36]) box(archM.darkOak, -4.0 + fs, 1.15, fz, 0.16, 3.2, 0.16);

// Animated Rotating Turquoise Mana Crystal & Dual Brass Astrolabe Rings inside Đài Vọng Cảnh (-15.2, 3.8, -17.2)!
const crystalRig = new T.Group();
crystalRig.position.set(-15.2, 5.95, -17.2);
scene.add(crystalRig);
const crystalGem = new T.Mesh(new T.OctahedronGeometry(0.42, 0), archM.crystal);
crystalGem.scale.set(0.75, 1.42, 0.75);
crystalRig.add(crystalGem);
const ringA = new T.Mesh(new T.TorusGeometry(0.68, 0.038, 6, 20), archM.brass);
const ringB = new T.Mesh(new T.TorusGeometry(0.54, 0.032, 6, 18), archM.brass);
ringB.rotation.x = PI / 2;
crystalRig.add(ringA, ringB);

// Octagonal basin and its blocking footprint have one source of truth.
{
  const basinSite=W.solids.find(b=>b.name==='Đài Phun Nước')
  const fx=(basinSite.x+basinSite.X)/2, fz=(basinSite.z+basinSite.Z)/2, fy=basinSite.y;
  const basin = new T.Mesh(new T.CylinderGeometry(1.08, 1.15, 0.56, 8), archM.castleStone);
  basin.position.set(fx, fy + 0.28, fz); basin.castShadow = basin.receiveShadow = true; fixed.add(basin);
  medievalArch.arcade(T,archM,fixed,fx,fy+.553,fz,1.188,1.188,.202,12,.169,true)
  medievalArch.arcade(T,archM,fixed,fx,fy+.096,fz,1.194,1.194,.192,12,.162,true,.262)
  const spray=archM.waterBlue.clone()
  spray.name="Fountain / jets"
  spray.color.setRGB(3.45,1.4,1.37)
  spray.userData.spring=[fx,fy,fz,1]
  const basinWater=archM.waterBlue.clone()
  basinWater.name="Fountain / basin"
  basinWater.userData.spring=[fx,fy,fz,0]
  const pool = new T.Mesh(new T.CircleGeometry(1.029, 48), basinWater);
  pool.rotation.x = -PI / 2; pool.position.set(fx, fy + 0.57, fz); fixed.add(pool);
  const col = new T.Mesh(new T.CylinderGeometry(0.24, 0.34, 1.35, 8), archM.castleStone);
  col.position.set(fx, fy + 0.96, fz); fixed.add(col);
  const bowl = new T.Mesh(new T.CylinderGeometry(0.62, 0.22, 0.24, 8), archM.castleStone);
  bowl.position.set(fx, fy + 1.52, fz); fixed.add(bowl);
  medievalArch.arcade(T,archM,fixed,fx,fy+1.637,fz,.653,.653,.107,10,.102,true)
  // The spouts feed the lower basin on four parabolic arcs.
  const upper=mesh(new T.CircleGeometry(.55,24),basinWater,fx,fy+1.653,fz)
  upper.rotation.x=-PI/2;upper.castShadow=pool.castShadow=false
  for(let i=0;i<4;i++){
    const a=(i+.5)*PI/2,cs=Math.cos(a),sn=Math.sin(a)
    const jet=t=>new V(fx+cs*(.575+.28*t),fy+1.645+.197*t-1.303*t*t,fz+sn*(.575+.28*t))
    const tube=new T.CatmullRomCurve3(Array.from({length:9},(_,k)=>jet(k/8)))
    mesh(new T.TubeGeometry(tube,12,.032,5,false),spray).castShadow=false
    const outlet=jet(0)
    const nozzle=mesh(new T.CylinderGeometry(.078,.095,.135,8),archM.brass,outlet.x,fy+1.64,outlet.z)
    nozzle.quaternion.setFromUnitVectors(new V(0,1,0),new V(cs,0,sn))
    const foot=jet(1)
    for(let j=0;j<6;j++){
      const k=j*2.4,sc=.02+.013*(j%3)
      const drop=mesh(new T.OctahedronGeometry(sc,0),spray,foot.x+.086*Math.cos(k),fy+.578+j%2*.037,foot.z+.083*Math.sin(k))
      drop.castShadow=false
    }
  }
  const tip = new T.Mesh(new T.OctahedronGeometry(0.20, 0), archM.crystal);
  tip.position.set(fx, fy + 1.84, fz); fixed.add(tip);
  lights.push([fx, fy + 1.9, fz, 1.1]);
}

// Wooden Barrels, Crates & Cart Props scattered organically beside doors & docks!
function barrel(x, y, z, h = 0.88) {
  const r = h * 0.38;
  for (let i = 0; i < 2; i++) rod(i ? oakPlank : honeyPlank, [x, y + i * h * 0.5, z], [x, y + (i + 1) * h * 0.5, z], r * (i ? 1.08 : 0.92), fixed, 10, r * (i ? 0.92 : 1.08));
  for (const k of [0.12, 0.44, 0.82]) rod(archM.iron, [x, y + k * h, z], [x, y + (k + 0.05) * h, z], r * (k < 0.2 || k > 0.75 ? 1.0 : 1.1), fixed, 10);
}
for (const [bx, by, bz] of [[-12.2, 0, -3.5], [-11.6, 0, -2.9], [-9.9, 0, 5.2], [6.4, 0, -3.2], [7.1, 0, -3.4], [11.4, 0, 6.4], [-5.4, 0, 15.1], [-6.1, 0, 15.2], [11.8, 0, 13.4], [-12.2, 3.8, -14.6], [11.8, 3.8, -14.6]]) {
  barrel(bx, by, bz, range(0.76, 1.02));
}
for (const [cx, cy, cz] of [[-10.2, 0, 6.2], [6.4, 0, 5.6], [-5.7, 0, 14.3]]) {
  box(honeyPlank, cx, cy + 0.34, cz, 0.68, 0.68, 0.68);
  box(oakPlank, cx, cy + 0.34, cz, 0.72, 0.10, 0.72);
}

// Reuse the forge's anvil and oak stump on the apron of the shop.
// The centre of the iron heats first. The cool ends and oxides keep a dark outline.
function forgeHeat(){
  const ctx=sheet(18,6)
  const bands=['#671e16','#aa2d0f','#e5420e','#ff7812','#ffbc36','#ffe481']
  for(let i=0;i<18;i++)for(let j=0;j<6;j++){
    const heat=5-Math.floor(Math.abs(i-7)*.33)-Math.floor(Math.abs(j-2)*.8)-((3*i+7*j)%11===1?2:0)
    ctx.fillStyle=bands[Math.max(0,heat)]
    ctx.fillRect(i,j,1,1)
  }
  const t=tex(ctx)
  t.repeat.set((128/46)/.282,(128/46)/.09)
  return t
}
const billet=new T.MeshLambertMaterial({name:'Iron / billet',color:0x361711,emissive:0xffffff,emissiveMap:forgeHeat()})
const smithStation=residentsData.find(r=>r.anim==='forge').station
{
  const {x,y,z}=smithStation
  const logTop=y-.233
  rod(archM.oak,[x,0,z],[x,logTop,z],.223,fixed,9,.193)
  for(const h of [.06,logTop-.058])rod(archM.iron,[x,h,z],[x,h+.031,z],.22,fixed,9)
  chamfer(archM.iron,x,logTop+.035,z,.418,.08,.273,.012)
  chamfer(archM.iron,x,y-.122,z,.244,.11,.195,.014)
  chamfer(archM.iron,x-.015,y-.049,z,.505,.085,.222,.014)
  rod(archM.iron,[x-.244,y-.05,z],[x-.395,y-.021,z],.082,fixed,6,.014)
  chamfer(billet,x-.003,y+.018,z,.282,.044,.09,.009)
}
const streetCount=dressStreets()
commitLayer('08. Street life')
// Heavy Rotating Oak Waterwheel beside the Waterfall!
const wheel = new T.Group(); scene.add(wheel); wheel.position.set(-4.0, 1.08, -3.4);
const wheelR = 2.02;
for (const s of [-1, 1]) {
  const rz = s * 0.46;
  for (let i = 0; i < 20; i++) {
    const a = i * TAU / 20, cs = Math.cos(a), sn = Math.sin(a);
    for (const j of [0, 1]) {
      const r = wheelR - 0.21 + j * 0.13;
      box(j ? archM.iron : oakPlank, cs * r, sn * r, rz, 0.16, 0.64, j ? 0.14 : 0.18, wheel).rotation.z = a;
    }
    if (i % 2 === 0) box(honeyPlank, 0.92 * cs, 0.92 * sn, rz, 1.84, 0.14, 0.15, wheel).rotation.z = a;
    if (s === 1) box(i % 2 ? oakPlank : honeyPlank, cs * wheelR, sn * wheelR, 0, 0.32, 0.10, 1.22, wheel).rotation.z = a - 0.24;
  }
  rod(archM.iron, [0, 0, rz - 0.12], [0, 0, rz + 0.12], 0.38, wheel, 10);
}
rod(honeyPlank, [0, 0, -1.0], [0, 0, 0.70], 0.24, wheel);
for(const side of [-1,1]){
  for(let k=0;k<20;k++){
    const a=TAU*k/20
    rod(archM.brass,[1.82*Math.cos(a),1.82*Math.sin(a),.51*side],[1.82*Math.cos(a),1.82*Math.sin(a),.59*side],.049,wheel,6)
    box(archM.darkOak,Math.cos(a)*1.66,Math.sin(a)*1.66,side*.47,.13,.548,.156,wheel).rotation.z=a
  }
  rod(archM.brass,[0,0,.596*side],[0,0,.623*side],.294,wheel,12)
}
wheel.name='Mill rotor'
batch(wheel);
for (const s of [-1, 1]) ashlar(oakPlank, -4.0 + s * 0.58, -0.5, -4.2, 0.25, 3.6, 0.26);

// Moored Medieval Wooden Rowboat with Oars, Bow Lantern & Dock Rope Coil at Bến Thuyền Gỗ
const boat = new T.Group(); scene.add(boat); boat.position.set(-2.4, -0.88, 15.8);
for (let i = -6; i < 7; i++) {
  const u = i / 7, r = (1 - u * u) * 0.84 + 0.05, q = i * 0.34;
  box(honeyPlank, q, 0.05 + 0.18 * u * u, 0, 0.33, 0.12, r * 2, boat);
  for (const s of [-1, 1]) { const o = box(oakPlank, q, 0.22 + 0.26 * u * u, r * s, 0.43, 0.45, 0.10, boat); o.rotation.y = s * u * 0.58; }
  if (i % 4 === 0) box(honeyPlank, q, 0.36, 0, 0.36, 0.09, r * 1.85, boat);
}
rod(honeyPlank, [-0.8, 0.44, -0.55], [0.9, 0.40, -0.35], 0.035, boat); // Resting wooden oar
rod(oakPlank, [1.85, 0.32, 0], [2.08, 1.05, 0], 0.04, boat);
box(archM.lampCore, 2.08, 0.88, 0, 0.22, 0.28, 0.22, boat);
boat.name="Rowboat";batch(boat);
lights.push([-0.32, 0.0, 15.8, 1.2]);
// Coiled mooring rope & stacked flour sacks on West Dock!
const ropeCoil = new T.Mesh(new T.TorusGeometry(0.28, 0.07, 6, 12), mat(0xc4a46a));
ropeCoil.rotation.x = PI / 2; ropeCoil.position.set(-5.0, 0.06, 14.0); fixed.add(ropeCoil);

commitLayer('08. Street life','Mill supports and mooring')
// R7 · Authentic Riverside Geological Fractured Cliff Crags (ZERO house-wall bricks on natural rocks!)
// Uses striated C09_Bedrock, cracked D02_SplitShale & mossy C10_Moss with non-indexed FLAT-FACETED chiseled normals!
const cliffMats = [
  new T.MeshLambertMaterial({ name: 'Bedrock dry',   map: artTex(art.T_Rock_Bedrock,    { tint: 0xd8d3c8, brightness: 1.02 }) }),
  new T.MeshLambertMaterial({ name: 'Split shale',   map: artTex(art.T_Rock_SplitShale, { tint: 0xc2ccd6, brightness: 0.96 }) }),
  new T.MeshLambertMaterial({ name: 'Wet basalt',    map: artTex(art.T_Rock_Bedrock,    { tint: 0x8795a4, brightness: 0.82 }) }),
];
const turfM = new T.MeshLambertMaterial({ name: 'Moss crown', map: artTex(art.T_Rock_MossCap, { tint: 0xc8d8b2, brightness: 0.95 }) });
// Split rendered faces at a shared world elevation, even for offset satellite
// stones inside a rotated crag. Keep each triangle's UV interpolation intact.
const poolY=-.95
const stone04=riverRockMaterial()
const stoneGrain=tex(amImages.AM_rock,true,true),stoneFace=tex(amImages.AM_rockface,true,true)
stoneGrain.colorSpace=stoneFace.colorSpace=T.NoColorSpace
stoneGrain.name='AM_rock'
stoneFace.name='AM_rockface'
const wakeMaterial=new T.MeshLambertMaterial({name:'Broken waterline',color:0x74b6b1,emissive:0x12232a,side:T.DoubleSide})
function waterContact(dryPos,dryUV,wetPos,wetUV,parent,x,y,z) {
  const worldY=y+parent.position.y, cut=poolY-worldY+.206
  const pos=[],uv=[],foam=[]
  for(let i=0;i<dryPos.length;i+=9) {
    const tri=[0,1,2].map(j=>[...dryPos.slice(i+3*j,i+3*j+3),...dryUV.slice(i*2/3+j*2,i*2/3+j*2+2)])
    const cross=(a,b,h)=>a.map((p,j)=>mix(p,b[j],(h-a[1])/(b[1]-a[1])))
    const low=[],high=[],edge=[]
    for(let k=0;k<3;k++){
      const a=tri[k],b=tri[(k+1)%3]
      ;(a[1]<cut?low:high).push(a)
      if((a[1]<cut)!==(b[1]<cut)){
        const p=cross(a,b,cut)
        low.push(p);high.push(p)
      }
      const h=poolY-worldY
      if((a[1]<h)!==(b[1]<h))edge.push(cross(a,b,h))
    }
    function emit(face,P,U) {
      for(let k=2;k<face.length;k++) for(const p of [face[0],face[k-1],face[k]]){
        P.push(p[0],p[1],p[2]);U.push(p[3],p[4])
      }
    }
    emit(low,wetPos,wetUV);emit(high,pos,uv)
    if(edge.length===2 && i%27!==0){
      const [a,b]=edge,dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)
      if(len<.055)continue
      const out=Math.sign(dz*a[0]-dx*a[2])*(.014+.017*Math.abs(Math.sin(i+x)))/len
      const pt=(t,s)=>[a[0]+dx*t+dz*out*s,poolY-worldY+.009,a[2]+dz*t-dx*out*s]
      foam.push(...pt(.01,-.38),...pt(.17,1),...pt(.93,0),...pt(.17,1),...pt(.8,.74),...pt(.93,0))
    }
  }
  if(foam.length){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(foam,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(foam.flatMap((v,i)=>i%3===1?[]:[v]),2))
    geo.computeVertexNormals()
    const o=mesh(geo,wakeMaterial,x,y,z,parent)
    o.castShadow=false
    masonryStats.wetStones++
  }
  return [pos,uv]
}

// The bottom opaque fern texel is (16,29) in each 32px cell. Seat it just
// inside the actual shelf edge after rotation, including mirrored instances.
function rootedFern(x,y,z,w,h,sub,yaw,flip,parent=fixed) {
  const o=decalQuad('S_Decal_Fernlet',x,y,z,w,h,sub,yaw,-.26,flip,parent)
  const origin=new V((flip?-.5:.5)*w/32,-13.5*h/32,0).applyQuaternion(o.quaternion)
  o.position.sub(origin)
  o.position.y-=Math.min(.005,.073*h)
  masonryStats.fernAnchors++
  return o
}

const stoneRandom = artRoll(903582),waterRandom=artRoll(712601);

// Angular superellipse fractured crag builder (direct Three.js port of Riverside/source/m05/rocks.py crag())
function bedrock(parent, x, y, z, rx, ry, rz, variant, covered) {
  floraStats.rockShelves++;
  const riverX=Math.abs(parent.position.x+x),riverZ=parent.position.z+z
  if((riverX<7.36 && riverZ>-11.93 && riverZ<15.65) || (rx<.58 && riverX<22)){
    putRiverStone(parent,x,y,z,rx,ry,rz,variant)
    return
  }
  const rand = parent.userData.detailStone?waterRandom:stoneRandom, angle = TAU * rand(), sides = rx > 1.2 ? 8 : 6;
  // 6 stepped geological strata rings: wide wet base -> cleaved lower face -> overhanging shelf -> fissure notch -> upper shoulder -> flat broken cap
  const rings = [[-0.95, 0.86], [-0.46, 1.04], [-0.14, 0.94], [-0.02, 0.82], [0.46, 0.87], [0.76, 0.74], [0.89, 0.56]];
  const nodes = Array.from({ length: sides }, (_, i) => {
    const a = angle + (i + (rand() - 0.5) * 0.32) * TAU / sides;
    const ca = Math.cos(a), sa = Math.sin(a);
    // Superellipse angular cleavage exponent (0.68) creates flat chiseled geological planes instead of smooth cylinders!
    const dx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.68) * (0.84 + rand() * 0.28);
    const dz = Math.sign(sa) * Math.pow(Math.abs(sa), 0.68) * (0.84 + rand() * 0.28);
    return [dx, dz, (rand() - 0.5) * 0.09];
  });
  const grid = [];
  const shearX = (rand() - 0.5) * 0.16 * rx, shearZ = (rand() - 0.5) * 0.16 * rz;
  for (let j = 0; j < rings.length; j++) {
    const [rise, sc] = rings[j];
    const row = [];
    for (let i = 0; i < sides; i++) {
      const [dx, dz, wave] = nodes[i];
      const t = sc * (0.94 + rand() * 0.12);
      const u = rx * dx * t + shearX * rise;
      const v = rz * dz * t + shearZ * rise;
      const h = ry * (rise + wave * (j === rings.length - 1 ? 0.35 : 1.0) + (rand() - 0.5) * 0.04);
      row.push([u, h, v]);
    }
    grid.push(row);
  }

  // Emit NON-INDEXED flat-faceted triangles with guaranteed OUTWARD normals (fixing backface culling!)
  const dryPos = [], dryUV = [], wetPos = [], wetUV = [], capPos = [], capUV = [];
  const uvScale = 64 / 46;
  const emitTriOutward = (P, U, p0, p1, p2, uv0, uv1, uv2, refX, refY, refZ) => {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const dot = nx * refX + ny * refY + nz * refZ;
    if (dot >= 0) {
      P.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
      U.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
    } else {
      P.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p1[0], p1[1], p1[2]);
      U.push(uv0[0], uv0[1], uv2[0], uv2[1], uv1[0], uv1[1]);
    }
  };
  const pushQuad = (P, U, a, b, c, d, isTop = false) => {
    const wEdge = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const hEdge = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const uSpan = Math.max(0.4, wEdge / uvScale), vSpan = Math.max(0.3, hEdge / uvScale);
    const u0 = (a[0] + a[2]) / uvScale, v0 = a[1] / uvScale;
    // Project from the cap onto the sloping rim. Carry UVs out along the
    // true surface distance instead of stretching the top over vertical facets.
    const qUV = isTop
      ? [[a[0] / uvScale, a[2] / uvScale], [b[0] / uvScale, b[2] / uvScale], [c[0] / uvScale, c[2] / uvScale], [d[0] / uvScale, d[2] / uvScale]]
      : [[u0, v0], [u0 + uSpan, v0], [u0 + uSpan, v0 + vSpan], [u0, v0 + vSpan]];
    if(isTop){
      const tx=c[0]-d[0],tz=c[2]-d[2],len=Math.hypot(tx,tz)
      const offset=(p,q)=> {
        const u=p[0]-q[0],v=p[2]-q[2],normal=(tz*u-tx*v)/len
        const delta=(Math.hypot(p[1]-q[1],normal)-normal)/len
        return [(p[0]+tz*delta)/uvScale,(p[2]-tx*delta)/uvScale]
      }
      qUV[0]=offset(a,d);qUV[1]=offset(b,c)
    }
    const cx = (a[0] + b[0] + c[0] + d[0]) * 0.25, cz = (a[2] + b[2] + c[2] + d[2]) * 0.25;
    const refY = 0;
    emitTriOutward(P, U, a, b, c, qUV[0], qUV[1], qUV[2], cx, refY, cz);
    emitTriOutward(P, U, a, c, d, qUV[0], qUV[2], qUV[3], cx, refY, cz);
  };

  for (let j = 1; j < rings.length; j++) {
    const rPrev = grid[j - 1], rCur = grid[j];
    const isWetCourse = y+parent.position.y+ry < poolY+.185;
    const isMossRim = (j === rings.length - 1 && covered);
    for (let i = 0; i < sides; i++) {
      const ni = (i + 1) % sides;
      const a = rPrev[i], b = rPrev[ni], c = rCur[ni], d = rCur[i];
      if (isMossRim) {
        // Share vertices at the shoulder and cap. Offsetting just the moss band opens a daylight seam.
        pushQuad(capPos,capUV,a,b,c,d,true);
      } else if (isWetCourse) {
        pushQuad(wetPos, wetUV, a, b, c, d, false);
      } else {
        pushQuad(dryPos, dryUV, a, b, c, d, false);
      }
      // Subtle Riverside hanging ferns tucked cleanly into upper horizontal rock shelves!
      if (j === rings.length - 2 && covered && parent.userData.verge && rx < 3.4 && rand() < 0.28) {
        const root=c.map((t,k)=>mix(t,d[k],.5))
        rootedFern(x+root[0]*.996,y+root[1],z+root[2]*.996,
          Math.min(.633,rx*.81),Math.min(.412,ry*.56),i%4,Math.atan2(root[0],root[2]),rand()<.5,parent)
        floraStats.herbs[3]++;
      }
    }
  }
  // Broken flat top cap (guaranteed +Y upward outward normal!)
  const topRow = grid[rings.length - 1];
  const center = [0.02 * rx, 0.91 * ry, 0.01 * rz];
  for (let i = 0; i < sides; i++) {
    const ni = (i + 1) % sides;
    const a = topRow[i], b = topRow[ni];
    const P = covered ? capPos : dryPos, U = covered ? capUV : dryUV;
    emitTriOutward(P, U, a, b, center, [a[0] / uvScale, a[2] / uvScale], [b[0] / uvScale, b[2] / uvScale], [0, 0], 0, 1, 0);
  }
  // Bottom cap (guaranteed -Y downward outward normal so overhangs never look hollow from below!)
  const botRow = grid[0];
  const botC = [0, -0.96 * ry, 0];
  for (let i = 0; i < sides; i++) {
    const ni = (i + 1) % sides;
    const a = botRow[i], b = botRow[ni];
    emitTriOutward(wetPos, wetUV, a, b, botC, [a[0] / uvScale, a[2] / uvScale], [b[0] / uvScale, b[2] / uvScale], [0, 0], 0, -1, 0);
  }

  if(parent.userData.verge && covered && Math.abs(parent.position.x)<4.5 &&
      parent.position.z< -6 && parent.position.z> -8.82 && rx>.70 && y===0){
    // A pair of fronds sprouts on the actual cap triangles, away from the fall sheet.
    for(let k=0;k<2;k++){
      const a=topRow[k],b=topRow[k+1]
      const v=a.map((t,j)=>t*.31+b[j]*.23+center[j]*.46)
      rootedFern(x+v[0],y+v[1],z+v[2],.64-.13*k,.41-.061*k,k+2,k*.7-.31,k===1,parent)
      floraStats.herbs[3]++
    }
  }
  if(parent.userData.terrace) {
    const i=topRow.reduce((a,p,i)=>p[2]>topRow[a][2]?i:a,0)
    const p=topRow[i],q=topRow[(i+1)%sides]
    const root=p.map((t,j)=>mix(t,q[j],.39))
    rootedFern(x+root[0],y+root[1],z+root[2],.79,.5,variant%4,.14,variant%2===0,parent)
    const edge=grid[5][i], hanging=decalQuad('S_Decal_Garland',x+edge[0],y+edge[1],z+edge[2],
       .94,.72,(variant+i)%4,Math.atan2(edge[0],edge[2]),-.268,variant%2===1,parent)
    hanging.position.sub(new V(0,.41*.72,0).applyQuaternion(hanging.quaternion))
    floraStats.herbs[3]++
  }
  function emitFaceted(positions, coords, material) {
    if (!positions.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
    g.computeVertexNormals();
    mesh(g, material, x, y, z, parent);
  }
  const realY=y+parent.position.y
  const touch=realY-ry*1.06<poolY+.21 && realY+ry>poolY+.18 &&
    Math.abs(x+parent.position.x)<6.97 && z+parent.position.z>-10.7 && z+parent.position.z<15.7
  const [sidePos,sideUV]=touch?waterContact(dryPos,dryUV,wetPos,wetUV,parent,x,y,z):[dryPos,dryUV]
  emitFaceted(sidePos, sideUV, cliffMats[variant % 2]);
  emitFaceted(wetPos, wetUV, cliffMats[2]);
  emitFaceted(capPos, capUV, covered ? turfM : cliffMats[(variant + 1) % 2]);
}

function rock(x, y, z, r, h = 1) {
  const type = Math.floor(rnd() * 3), g = new T.Group();
  g.position.set(x, y, z); fixed.add(g);
  g.userData.footprint=1.43*r;
  g.userData.verge=Math.abs(x)<22&&z> -22&&z<15;
  const lean = rnd(), yaw = rnd(), roll = rnd(), sx = range(0.95, 1.26), sz = range(0.8, 1.22);
  g.rotation.y = TAU * yaw;
  const covered = y > -0.58 || r > 1.36;
  const upright = h * r;
  g.userData.summit=y+upright*.871;
  bedrock(g, 0, 0, 0, r * sx, upright, r * sz, type, covered);
  for (let j = 0; j < (r > 1.65 ? 2 : 1); j++) {
    const a = TAU * lean + j * 2.74, s = r * (0.48 + roll * 0.2);
    bedrock(g, Math.cos(a) * r * 0.708, -0.122 * upright, Math.sin(a) * r * 0.68, s * 1.11, upright * (0.63 - 0.17 * j), s, (type + 1 + j) % 3, covered);
  }
  return g;
}

for (const b of W.solids.filter(b => b.kind === 'tree')) {
  const x = (b.X + b.x) / 2, z = (b.Z + b.z) / 2;
  modelTree(x,b.y,z,b.top-b.y,b.name,Math.floor(rnd()*5))
  for (let j = 0; j < 4; j++) {
    const dx=range(-.85,.85),dz=range(-.4,.55),scale=range(.45,.95)
    const tall=b.top-b.y>3.2
    bush(x+dx,b.y,z+(tall?dz-.34:dz),tall?scale*.74:scale)
  }
  commitLayer('09. Trees',b.name+' '+x.toFixed(1)+' / '+z.toFixed(1))
}

function groundLevel(x, z) {
  const f = W.floors.find(f => f.type === 'land' && inside(f, x, z));
  return f ? f.y : null;
}

for (let i = 0; i < 230; i++) {
  const x = range(-21.5, 21.5), z = range(-21, 14), y = groundLevel(x, z);
  if (y == null || pathDist(x, z) < 0.72) continue;
  if (W.solids.some(b => inside(b, x, z))) continue;
  if (rnd() < 0.72) bush(x, y, z, range(0.36, 1.05));
  else rock(x, y - 0.08, z, range(0.18, 0.48), 0.68);
}

gardens()
// The same footprint drives movement, the masonry and its planting. No invisible perimeter.
function plantBorder(b) {
  const w=b.X-b.x,d=b.Z-b.z,h=b.top-b.y,cx=(b.x+b.X)/2,cz=(b.z+b.Z)/2
  const bank=b.edge==='bank', rnd=artRoll(28501+Math.floor(117*cx+649*cz))
  const cap=bank?.147:.105, lip=bank?.28:.154
  const rimY=b.top-cap*.5, soil=b.top-cap*.87
  chamfer(darkGranite,cx,b.y+h*.45,cz,w-.054,h*.93,d-.054,.046)
  // Stagger the coping over recessed courses. The darker centre stays below the caps.
  function edge(across,sign,span,offset){
    const count=Math.max(1,Math.round(span/(bank?1.01:.75)))
    let a=-span*.5
    for(let j=0;j<count;j++){
      const end=j===count-1?span*.5:span*((j+1+.34*(rnd()-.5))/count-.5)
      const mid=(a+end)*.5, len=end-a-.013
      const x=cx+(across?mid:sign*offset),z=cz+(across?sign*offset:mid)
      chamfer(rnd()<.29?stepWarm:stoneBrick,x,rimY,z,across?len:lip,cap,across?lip:len,.019)
      if(len>.38&&rnd()<.35)decalQuad('S_Decal_Lichen',x,b.top+.007,z,.25,.19,j%4,0,-PI/2)
      a=end
    }
  }
  for(const sign of [-1,1]){
    edge(true,sign,w,d/2-lip*.5)
    if(d>2*lip+.1)edge(false,sign,d-2*lip,w/2-lip*.5)
  }
  const count=Math.ceil(Math.max(w,d)*(bank?1.94:2.85))
  for(let j=0;j<count;j++){
    const u=(j+.18+.64*rnd())/count,v=.32+.36*rnd()
    const x=b.x+(w>d?u:v)*w,z=b.z+(w>d?v:u)*d
    const tall=bank&&j%3===0
    const size=(tall?.62:.33)+(tall?.48:.29)*rnd()
    bush(x,soil-.035,z,size,tall?3:[0,4,0,5,1,3,0,2][j%8])
  }
}
const restoreSeed=seed
for(const border of W.solids)if(border.edge && border.edge!=='cheek')plantBorder(border)
seed=restoreSeed
flowerBeds()
commitLayer('10. Grass and flowers')
paintBentgrass()
// Canal Banks, Waterfall Gorge Boulders, Cattail Reeds, Lily Pads & Non-Clipping Courtyard Trees!
const crowns = ['oak', 'autumnMaple', 'goldBirch', 'alpinePine', 'oak'];
for (const side of [-1, 1]) {
  // Bury the back seam of the waterfall in overlapping rock strata.
  for(let i=0;i<7;i++){
    const h=range(1.42,2.48)
    rock(side*range(4.17,5.27),h-.91,range(-8.93,-8.24),range(.87,1.22),h)
  }
  for (let i = 0; i < 6; i++) {
    rock(side * range(3.1, 4.6), 3.15 + range(-0.2, 0.3), -9.15 + range(-0.35, 0.35), range(0.42, 0.88), 0.72);
    bush(side * range(3.6, 5.2), 3.55, -8.9 + range(-0.4, 0.3), range(0.55, 0.95));
  }

  // Riverbank Cattail Reeds & Mossy Boulders
  for (let i = 0; i < 42; i++) {
    const z = range(-8.2, 11.2), x = side * range(4.8, 5.7);
    if (z > 0.8 && z < 5.2) continue;
    const r = range(0.18, 0.72);
    rock(x, -0.92, z, r);
    if (i % 3 === 0) {
      bush(x-side*.25,-.92,z,range(.62,.91),0)
    } else if (r > 0.52) bush(x, -0.45, z, range(0.42, 0.82));
  }
  // River Lily Pads & Creamy Waterlilies
  for (let i = 0; i < 70; i++) {
    const z = i < 44 ? range(5.8, 15.0) : range(-6.5, 0.5);
    const x = side * (range(2.8, 5.1) + Math.max(0, z - 10) * 0.45);
    if (side < 0 && z < 0 && z > -5) continue;
    const r = range(0.10, 0.28);
    lilyFootprints.push({x,z,r})
    const pad = mesh(new T.CircleGeometry(r, 8, 0.5, 5.8), pick([0x91b94a, 0x659134, 0xa3b344, 0x4b7c3f]), x, -0.925 + rnd() * 0.015, z);
    pad.rotation.set(-PI / 2, 0, rnd() * 6);
    if (i % 6 === 0) {
      const bud=board(plantMaterial(1),x,-.85,z,.26,.18)
      bud.castShadow=false
      floraStats.herbs[1]++
    }
  }
  // Irregular wet shelves, small rocks breaking the lip and trailing ferns.
  for(const [dx,dy,dz,size] of [[3.23,1.7,-8.25,.74],[3.11,.64,-8,.84],[3.6,-.45,-7.28,1.27],[2.78,-.9,-7.4,.87],[3.46,2.78,-8.7,.9],[2.53,3.06,-9.15,.58],[2.66,3.045,-9.29,.46],[2.91,2.935,-9.23,.54]]){
    const x=side*dx,z=dz+(side>0?.052:-.079),r=size*(1+.16*Math.sin(dx*5+side*8))
    rock(x,dy,z,r,.73)
    if(dx>2.51&&dy>.2)rock(x+side*.45,dy-.3,z+.07,r*.95,1.52)

  }
  if(side<0){
    // Close the water slit between the two ledges on the mill side.
    bedrock(fixed,-2.96,2.1,-7.86,.51,.42,.58,1,true)
    bedrock(fixed,-3.16,1.83,-7.62,.38,.35,.41,2,true)
  }
  // A broken run of shelves underneath the built retaining wall and the
  // projecting gate bridge. Preserve the central opening of the waterfall.
  const bank=new T.Group()
  bank.userData.terrace=bank.userData.detailStone=true
  const shoal=new T.Group()
  shoal.userData.detailStone=true
  fixed.add(shoal)
  fixed.add(bank)
  for(const [i,[dx,y,z,w,h,d]] of [
    [5.04,3.16,-8.48,.97,.67,.79],[4.09,3.20,-8.92,1.20,.579,.94],
    [3.24,3.22,-9.50,.89,.47,.92],[4.79,3.045,-10.14,1.36,.68,1.16],
    [3.72,3.10,-10.59,1.09,.584,.908],[2.72,3.01,-10.51,.89,.51,.677]
  ].entries()){
    bedrock(bank,side*dx,y+side*.05*Math.sin(i*5.58),z,w,h,d,i%2,true)
  }
  // Shoals grow smaller and lower towards fast water. Leave the wheel's entire swept volume clear.
  for(const [i,[dx,z,w,h,d]] of [
    [3.03,-6.42,.91,.68,.69],[2.38,-6.71,.604,.50,.44],
    [1.94,-6.91,.358,.27,.31],[2.146,-6.108,.268,.202,.18],
    [3.59,-5.95,.57,.38,.42],[4.852,-4.63,.644,.55,.52],
    [4.426,-4.933,.42,.319,.334],[2.626,-4.921,.43,.243,.29],
    [2.954,-5.062,.46,.408,.39],[4.964,-2.096,.393,.298,.31]
  ].entries()){
    const offset=.218*Math.sin(7*i+side*3.97)
    bedrock(shoal,side*(dx+offset),poolY-.079+h*.062,z+offset,w,h,d,i%2,false)
  }
  if(side===1){
    bedrock(shoal,1.80,-1.02,-6.19,.58,.43,.48,1,false)
    bedrock(shoal,1.43,-1.028,-6.50,.23,.219,.25,0,false)
  }else{
    bedrock(shoal,-1.88,-1.02,-7.024,.409,.36,.36,0,false)
  }
  commitLayer('11. Riverbanks',side===1?'East':'West')
  seed=side<0?57434:859826
  // Dense Medieval Forested Valley Hills ringing the Citadel Town!
  ashlar(0x243128,side*52,-.8,-26,60,.8,88);
  ashlar(0x283928,side*30,1.2,-48,54,3.2,47);
  for (let i = 0; i < 65; i++) {
    const z = range(-40, 16), x = side * range(23.0, 44);
    const cliff=rock(x, -0.2, z, range(2.5, 5.0), range(1.3, 2.2));
    cliff.position.x=side*Math.max(Math.abs(x),22.1+cliff.userData.footprint)
    tree(cliff.position.x,cliff.userData.summit-.18,z,range(5.5,12.8),pick(crowns),i%4)
    if(z<-3&&i%2===0)tree(side*(22.85+.36*Math.cos(i)),1,z,range(6.1,9.1),i%4?'alpinePine':'oak',i%4)
  }
  for (let i = 0; i < 72; i++) {
    const x = side * range(3.8, 40), z = range(-42, -25.2), y = 3.5 + (-25 - z) * 0.28;
    const r=range(2.8,5.6),back=Math.min(z,-24.3-6.55*clamp((19-Math.abs(x))/5)-r*1.28)
    const cliff=rock(x,y-2.2,back,r,range(.86,1.43))
    tree(x,cliff.userData.summit-.23,back,range(6.5,12.6),i%3===0?pick(crowns):'alpinePine',i%5)
  }
  for (let i = 0; i < 22; i++) {
    const x = side * range(17.45, 32), z = range(15.2, 21.0);
    rock(x, -0.93, z, range(1.2, 2.4), 1.02);
    tree(x, 0.2, z, range(4.0, 7.5), pick(crowns), i % 4);
  }
  for(let k=0;k<9;k++){
    bedrock(fixed,side*(19.9+k*2.9),-1.61,18.42+.52*Math.sin(k),4.98,2.08,5.14,k%3,true)
  }
  // Front row conceals cliff joints in survey view without covering the cathedral.
  for(let j=0;j<15;j++){
    const x=side*(4.2+j*1.55+.38*Math.sin(j*8.17+side))
    const z=-24.63-7.35*clamp((16-Math.abs(x))/5)-1.36*Math.cos(j*.79+side)
    tree(x,3.29,z,6.1+2.2*Math.sin(j*2.14+side),j%4===2?'autumnMaple':j%3===1?'oak':'alpinePine',j%4)
  }
  for(let j=0;j<14;j++){
    const x=side*(1.45+j*1.51),z=-25.1-6.85*clamp((16-Math.abs(x))/5)-.57*Math.sin(j*3+side)
    tree(x,3.61,z,7.58+2.36*Math.cos(j*2.45+side),j%4===1?'oak':'alpinePine',j%4)
  }
  // Nearest hillside branches frame the exposed east verge in survey view.
  if(side>0) for(const [x,z,h] of [[24.92,-1,6.4],[23.46,1.6,5.96],[24.18,4.07,7.75],[23.4,6.34,5.86]])
    tree(x,-.52,z,h,z<1?'goldBirch':'oak',Math.floor(h)%3)
  // Layer the outer silhouette behind the cliffs in survey view.
  for(let k=0;k<46;k++){
    const row=k%2,z=-28+Math.floor(k/2)*2.24+range(-.8,.8)
    const x=side*(31.1+row*6.2+range(-1.2,1.2))
    const type=k%5===0?'goldBirch':k%3===0?'alpinePine':'oak'
    tree(x,2.41+row*1.5,z,range(8,13.9),type,k%4)
  }
  for(let k=0;k<50;k++){
    const row=k%3,x=side*(38.1+row*6+1.25*Math.cos(k))
    const z=-35+Math.floor(k/3)*3.13+1.66*Math.sin(k)
    tree(x,2.24,z,10.24+2.44*Math.sin(k*.43),k%4===0?'alpinePine':'oak',k%4)
  }
  // A real sloping bank behind both houses closes the exposed strip outside the quay.
  const savedSeed=seed
  for(let k=0;k<10;k++){
    const z=4.18+1.25*k,x=side*(23.54+.27*Math.cos(k*3.1+side))
    bedrock(fixed,x,-.53,z,1.83,.98+.25*Math.sin(k*.98),1.73,k%3,true)
    bush(x-side*.43,.08,z,.91+.17*Math.cos(k*5.27))
    bush(x+side*.89,.11,z+.52,1.13+.43*Math.sin(k*4.05))
  }
  seed=savedSeed
  commitLayer('12. Distant woods',side===1?'East gorge':'West gorge')
}
for (let i = 0; i < 32; i++) {
  const x = range(-60, 60), z = range(-64, -44);
  rock(x, 1.2, z, range(5.5, 10.5), range(1.4, 2.5));
  tree(x, 7.5, z, range(8.5, 16.0), 'alpinePine', i % 3);
}
// Close the sky gap above the cathedral ridge.
for (const x of [-3.4, -1.2, 1.1]) tree(x, 7.5, -36.2 - Math.abs(x) * .3, 15.5, 'alpinePine', 1);

commitLayer('12. Distant woods','Far peaks')

// Gently tilt 3D volumetric leaf-puff cards around each puff's center when entering Overview Map (M)
const canopy = [];
for (const layer of townLayers.values()) layer.traverse(o => {
  if (!o.isMesh || !o.material.map) return;
  if (![...forestM.values()].includes(o.material)) return;
  const g = o.geometry, at = g.attributes.position, orig = at.array.slice();
  canopy.push({ at, orig }); o.frustumCulled = false;
});
let lastCanopy = 0;
function tiltCanopy(n) {
  if ((Math.abs(n - lastCanopy) < 0.01 && n !== 0 && n !== 1) || n === lastCanopy) return;
  lastCanopy = n;
  if (n === 0 || n === 1) render.shadowMap.needsUpdate = true;
  const a = n * 0.55, cs = Math.cos(a), sn = Math.sin(a);
  for (const { at, orig } of canopy) {
    const out = at.array;
    for (let i = 0; i < orig.length; i += 12) {
      let cy = 0, cz = 0;
      for (let j = i; j < i + 12; j += 3) { cy += orig[j + 1] * 0.25; cz += orig[j + 2] * 0.25; }
      for (let j = i; j < i + 12; j += 3) {
        const dy = orig[j + 1] - cy, dz = orig[j + 2] - cz;
        out[j + 1] = cy + cs * dy + sn * dz;
        out[j + 2] = cz + cs * dz - sn * dy;
      }
    }
    at.needsUpdate = true;
  }
}
