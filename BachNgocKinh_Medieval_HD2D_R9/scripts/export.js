// Self-contained static glTF snapshot. Gameplay, characters, FX and shaders stay in the HTML.
function exportTown(){
  const doc={
    asset:{version:'2.0',generator:'Bach Ngoc Kinh R9 • Three.js scene export'},
    scene:0,scenes:[{name:'Bạch Ngọc Kinh',nodes:[]}],nodes:[],meshes:[],materials:[],images:[],textures:[],samplers:[],
    buffers:[{byteLength:0}],bufferViews:[],accessors:[]
  }
  const chunks=[],textures=new Map(),materials=new Map(),geos=new Map()
  let offset=0
  const align=n=>Math.ceil(n/4)*4
  function buffer(data,target){
    const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength)
    const view={buffer:0,byteOffset:offset,byteLength:bytes.length}
    if(target)view.target=target
    chunks.push([offset,bytes]);offset+=align(bytes.length)
    return doc.bufferViews.push(view)-1
  }
  function attr(data,dim,bounds){
    const a={bufferView:buffer(data,dim===1?34963:34962),componentType:data instanceof Uint32Array?5125:data instanceof Uint16Array?5123:5126,
      count:data.length/dim,type:dim===1?'SCALAR':'VEC'+dim}
    if(bounds){a.min=bounds.min.toArray();a.max=bounds.max.toArray()}
    return doc.accessors.push(a)-1
  }
  function texture(t){
    if(textures.has(t))return textures.get(t)
    const uri=t.image.currentSrc||t.image.toDataURL('image/png'),raw=atob(uri.split(',')[1]),bytes=new Uint8Array(raw.length)
    for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j)
    const source=doc.images.push({name:t.name||'Pattern '+doc.images.length,bufferView:buffer(bytes),mimeType:'image/png'})-1
    const sampler=doc.samplers.push({magFilter:9728,minFilter:t.generateMipmaps?9986:9728,
      wrapS:t.wrapS===T.RepeatWrapping?10497:33071,wrapT:t.wrapT===T.RepeatWrapping?10497:33071})-1
    const id=doc.textures.push({source,sampler})-1
    textures.set(t,id)
    return id
  }
  function surface(m){
    if(materials.has(m))return materials.get(m)
    const color=m===riverMat?new T.Color(0x347e84):m===fallsMat?new T.Color(0x92cecd):m.color
    const p={baseColorFactor:[...color.toArray().map(v=>clamp(v)),m.opacity??1],metallicFactor:0,roughnessFactor:1}
    const mat={name:m.name||(m===riverMat?'River':m===fallsMat?'Cascade':'Surface '+doc.materials.length),pbrMetallicRoughness:p,doubleSided:m.side!==T.FrontSide}
    if(m.map)p.baseColorTexture={index:texture(m.map)}
    if(m.alphaTest>0){mat.alphaMode='MASK';mat.alphaCutoff=m.alphaTest}
    else if(m.transparent&&m.opacity<1)mat.alphaMode='BLEND'
    if(m.emissive&&m.emissive.getHex()!==0){
      mat.emissiveFactor=m.emissive.toArray().map(v=>clamp(v*m.emissiveIntensity))
      if(m.emissiveMap)mat.emissiveTexture={index:texture(m.emissiveMap)}
    }
    const ix=doc.materials.push(mat)-1
    materials.set(m,ix);return ix
  }
  function primitive(g,map){
    if(geos.has(g))return geos.get(g)
    const {position,normal,uv,color}=g.attributes
    g.computeBoundingBox()
    const a={POSITION:attr(position.array,3,g.boundingBox)},part={attributes:a}
    if(normal)a.NORMAL=attr(normal.array,3)
    if(color)a.COLOR_0=attr(color.array,color.itemSize)
    if(uv){
      const v=uv.array.slice()
      for(let j=0;j<v.length;j+=2){
        if(map){v[j]=v[j]*map.repeat.x+map.offset.x;v[j+1]=v[j+1]*map.repeat.y+map.offset.y}
        v[j+1]=1-v[j+1]
      }
      a.TEXCOORD_0=attr(v,2)
    }
    if(g.index)part.indices=attr(g.index.array,1)
    geos.set(g,part)
    return part
  }
  function node(o,title){
    const name=o.name||title||'Detail '+doc.nodes.length,n={name}
    const id=doc.nodes.push(n)-1
    if(o.position.lengthSq()>0)n.translation=o.position.toArray()
    if(o.quaternion.w!==1)n.rotation=o.quaternion.toArray()
    if(o.scale.x!==1||o.scale.y!==1||o.scale.z!==1)n.scale=o.scale.toArray()
    if(o.isMesh){
      const part={...primitive(o.geometry,o.material.map),material:surface(o.material)}
      n.mesh=doc.meshes.push({name,primitives:[part]})-1
    }
    const visible=o.children.filter(c=>!c.material?.userData.shadowOnly)
    if(visible.length)n.children=visible.map(c=>node(c))
    return id
  }
  window.go(0,0,0,false,1)
  for(const g of Object.values(getLayers())){
    const ix=node(g);doc.scenes[0].nodes.push(ix)
    if(g.name.startsWith('06'))doc.nodes[ix].children.push(node(crystalRig,'Astrolabe'))
    if(g.name.startsWith('08'))doc.nodes[ix].children.push(node(wheel),node(boat))
  }
  doc.buffers[0].byteLength=offset
  const json=new TextEncoder().encode(JSON.stringify(doc)),n=align(json.length),total=28+n+offset
  const glb=new Uint8Array(total)
  new Uint32Array(glb.buffer,0,5).set([0x46546c67,2,total,n,0x4e4f534a])
  glb.fill(32,20,20+n);glb.set(json,20)
  new Uint32Array(glb.buffer,20+n,2).set([offset,0x004e4942])
  for(const [i,b] of chunks)glb.set(b,28+n+i)
  const encoded=[]
  for(let k=0;k<total;k+=24576)encoded.push(btoa(String.fromCharCode(...glb.subarray(k,k+24576))))
  return encoded.join('')
}
