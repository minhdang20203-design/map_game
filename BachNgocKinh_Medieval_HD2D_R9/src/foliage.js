// Bach Ngoc Kinh R7 · Authentic M01-Riverside Volumetric 3D Canopy Trees & Mossy Bushes!
// Ported from Riverside/source/m05/timber.py: real 3D furrowed bark trunks, flared roots & spreading boughs
// crowned with 3D-positioned, camera-tilted painterly Riverside leaf-puff clusters (5 directional light tiers,
// castShadow=false on outer painterly puffs to eliminate R5 cauliflower mud + compact interior dappled shadow core!).
const forestM = new Map()
const herbM = []
const floraStats = { trees: {}, near: [], herbs: [0, 0, 0, 0, 0, 0], gardens: [0, 0, 0, 0, 0, 0], rockShelves: 0 }
const botanical = ['S_Grass_01_Tuft', 'S_Grass_02_Daisy', 'S_Grass_03_Buttercup',
                   'S_Grass_04_FernBush', 'S_Grass_05_Bluebell', 'S_Grass_06_ApricotClover']

function plantMaterial(k) {
  if (!herbM[k]) herbM[k] = new T.MeshLambertMaterial({
    name: botanical[k], map: artTex(art[botanical[k]]), side: T.DoubleSide, alphaTest: 0.45
  })
  return herbM[k]
}

// 4-subquad decal helper for Riverside Lichen, Garland & Fernlets (2x2 pixel-art sheets)
const decalM = new Map()
function decalMaterial(key) {
  if (!decalM.has(key)) {
    const map = artTex(art[key], { repeat: false, mips: true })
    decalM.set(key, new T.MeshLambertMaterial({ name: key, map, side: T.DoubleSide, alphaTest: 0.42 }))
  }
  return decalM.get(key)
}
function decalQuad(key, x, y, z, w, h, sub = 0, rotY = 0, rotX = 0, flip = false, parent = fixed) {
  const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv
  const cx = (sub % 2) * 0.5, cy = (1 - Math.floor(sub / 2)) * 0.5
  for (let i = 0; i < uv.count; i++) {
    const u = flip ? (1 - uv.getX(i)) : uv.getX(i), v = uv.getY(i)
    uv.setXY(i, cx + u * 0.5, cy + v * 0.5)
  }
  const o = new T.Mesh(g, decalMaterial(key))
  o.position.set(x, y, z)
  o.rotation.set(rotX, rotY, 0, 'YXZ')
  o.castShadow = false
  o.receiveShadow = true
  parent.add(o)
  return o
}

// Furrowed 3D Oak Bark material tiers (matching Riverside C04_Bark.png)
let barkMats = null
function getBarkMat(tier = 1) {
  if (!barkMats) {
    barkMats = [
      { tint: 0xb9b0bc, brightness: 0.72 },
      { tint: 0xf4eee6, brightness: 0.96 },
      { tint: 0xfff5e0, brightness: 1.15 }
    ].map((opt, idx) => new T.MeshLambertMaterial({
      name: 'Bark ' + idx, map: artTex(art.T_Tree_Bark, { repeat: true, mips: true, ...opt })
    }))
  }
  return barkMats[Math.max(0, Math.min(2, tier))]
}

// 5 directional crown shading tiers per Riverside painterly puff sprite!
// Tier 0 = deep cool shadow underside -> Tier 4 = bright sunlit upper-left crown (zero self-shadow mud!)
const PUFF_TIERS = [
  { tint: 0x8ea2b8, brightness: 0.56, em: 0x0b1218 },
  { tint: 0xb4c2cc, brightness: 0.74, em: 0x10171b },
  { tint: 0xe6ebd8, brightness: 0.92, em: 0x141b16 },
  { tint: 0xfbf8dc, brightness: 1.08, em: 0x1a1e14 },
  { tint: 0xfffbe3, brightness: 1.154, em: 0x222416 },
]
// Every leaf PNG is painted as a complete lit ball. Remove most of that low-frequency
// shading so a crown reads as one tree, and let PUFF_TIERS light the crown as a whole.
const looseArt = new Map()
function looseLeaves(key) {
  if (looseArt.has(key)) return looseArt.get(key)
  const src = art[key], w = src.naturalWidth, h = src.naturalHeight, ctx = sheet(w, h)
  ctx.drawImage(src, 0, 0)
  const data = ctx.getImageData(0, 0, w, h), d = data.data, lum = new Float32Array(w * h), on = new Uint8Array(w * h)
  let mean = 0, n = 0
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 110) {
    on[i] = 1; lum[i] = .23 * d[i * 4] + .69 * d[i * 4 + 1] + .08 * d[i * 4 + 2]; mean += lum[i]; n++
  }
  mean /= n
  const R = 9
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    if (!on[i]) continue
    let s = 0, c = 0
    for (let v = Math.max(0, y - R); v <= Math.min(h - 1, y + R); v++) for (let u = Math.max(0, x - R); u <= Math.min(w - 1, x + R); u++)
      if (on[v * w + u]) { s += lum[v * w + u]; c++ }
    const k = Math.max(.86, Math.pow(mean / Math.max(8, s / c), .55))
    for (let j = 0; j < 3; j++) d[i * 4 + j] = Math.min(255, d[i * 4 + j] * k)
  }
  ctx.putImageData(data, 0, 0)
  const cv = ctx.canvas; cv.naturalWidth = w; cv.naturalHeight = h; cv.dataset.art = key
  looseArt.set(key, cv)
  return cv
}
function puffMaterial(artKey, tier) {
  const t = Math.max(0, Math.min(4, Math.round(tier)))
  const id = artKey + '/t' + t
  if (!forestM.has(id)) {
    const cfg = PUFF_TIERS[t]
    const map = artTex(looseLeaves(artKey), { repeat: false, mips: true, tint: cfg.tint, brightness: cfg.brightness })
    const m = new T.MeshLambertMaterial({
      name: id, map, side: T.DoubleSide, alphaTest: 0.44,
      emissive: cfg.em, emissiveMap: map, emissiveIntensity: 0.42
    })
    forestM.set(id, m)
  }
  return forestM.get(id)
}

// Smooth tapered 3D gnarled tree trunk / bough / root tube (ported directly from Riverside timber.py limb())
function buildLimb(parent, pts, radii, segs = 7, barkTier = 1, rand) {
  const pos = [], uvs = [], idx = []
  let prevRing = null, ref = null, vCoord = rand()
  const uOff = rand()
  for (let j = 0; j < pts.length; j++) {
    const p = pts[j], w = radii[j]
    const pNext = pts[Math.min(j + 1, pts.length - 1)]
    const pPrev = pts[Math.max(0, j - 1)]
    const dr = pNext.clone().sub(pPrev).normalize()
    if (!ref) {
      ref = new V(0, 0, 1).cross(dr)
      if (ref.lengthSq() < 1e-4) ref = new V(1, 0, 0).cross(dr)
      ref.normalize()
    } else {
      ref = ref.clone().addScaledVector(dr, -dr.dot(ref))
      if (ref.lengthSq() < 1e-4) ref = new V(1, 0, 0)
      ref.normalize()
    }
    const up = dr.clone().cross(ref).normalize()
    const ring = []
    for (let i = 0; i <= segs; i++) {
      const a = (i % segs) * TAU / segs
      if(i===segs){ring.push(ring[0]);continue}
      const jitter = 0.92 + rand() * 0.16
      const r = w * jitter
      const v = p.clone().addScaledVector(ref, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r)
      ring.push(v)
    }
    if (prevRing) {
      const segLen = p.distanceTo(pts[j - 1]) * 0.65
      for (let i = 0; i < segs; i++) {
        const b = pos.length / 3
        const a0 = prevRing[i], a1 = prevRing[i + 1], b1 = ring[i + 1], b0 = ring[i]
        pos.push(a0.x, a0.y, a0.z, a1.x, a1.y, a1.z, b1.x, b1.y, b1.z, b0.x, b0.y, b0.z)
        const u0 = uOff + i / segs, u1 = uOff + (i + 1) / segs
        uvs.push(u0, vCoord, u1, vCoord, u1, vCoord + segLen, u0, vCoord + segLen)
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
      }
      vCoord += segLen
    }
    prevRing = ring
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const o = new T.Mesh(g, getBarkMat(barkTier))
  o.castShadow = o.receiveShadow = true
  parent.add(o)
  return o
}

// Single camera-tilted painterly Riverside leaf-puff card (tilted toward HD-2D camera for true 3D dome volume!)
function placePuff(parent, cx, cy, cz, size, artKey, tier, rollAngle, flip, tilt = -0.34, yaw = 0.08, cast = false) {
  const g = new T.PlaneGeometry(size, size)
  const o = new T.Mesh(g, puffMaterial(artKey, tier))
  o.position.set(cx, cy, cz)
  o.rotation.set(tilt, yaw, rollAngle, 'YXZ')
  if (flip) o.scale.x = -1
  o.castShadow = cast
  o.receiveShadow = !cast
  parent.add(o)
  return o
}

// Keep the depth-only canopy separate from visible puffs during batching.
// Its material is visible to Three's shadow pass, but writes neither colour
// nor depth to the main camera, and is not part of the static GLB.
const canopyCasters=new Map()
function shadeLeaves(parent,key,h,span,variant,pine) {
  if(!canopyCasters.has(key)){
    const m=new T.MeshLambertMaterial({name:'Dapple '+key,map:puffMaterial(key,1).map,
      colorWrite:false,depthWrite:false,side:T.DoubleSide,shadowSide:T.DoubleSide,alphaTest:.58})
    m.userData.shadowOnly=true
    canopyCasters.set(key,m)
  }
  const count=pine?7:13
  for(let i=0;i<count;i++){
    const t=i/count, angle=i*2.39996+variant
    const radius=span*(.092+.911*Math.sqrt(t))
    const size=span*(.694-t*.282)
    const leaf=new T.Mesh(new T.PlaneGeometry(size,.819*size),canopyCasters.get(key))
    leaf.position.set(radius*Math.cos(angle),h*((pine?.72:.80)-.236*t),radius*Math.sin(angle)*.78)
    leaf.rotation.set(-1.22+.23*Math.sin(2*angle),angle,.137)
    leaf.castShadow=true
    parent.add(leaf)
  }
}

// Preserve the projected envelope of each major limb using smaller, offset
// clusters. Keep the RNG independent so the parent branches do not move.
function refineCrown(g,h,variant,pine,near) {
  const rand=artRoll(Math.round((g.position.x+41)*9285+h*1231+variant*701))
  for(const o of g.children.slice()) {
    if(!o.material.name.startsWith('S_Puff_'))continue
    const [key,level]=o.material.name.split('/t'),tier=Number(level)
    const width=o.geometry.parameters.width
    const p=o.position
    // The nearest branches of the woods behind the playable bounds can
    // project larger than town trees. Classify each cluster by its extent.
    const wx=Math.abs(g.position.x+p.x),wz=g.position.z+p.z
    if(!near && (wx-width*.5>27 || wz>24 || wz< -40 || g.position.y+p.y>26))continue
    const backdrop=!near && (wz< -23 || g.position.y+p.y>15)
    const size=Math.min(width*.72,near?64/48:(backdrop?1.72:1.36)+.125*Math.max(0,wx-22))
    const n=Math.min(backdrop?34:14,Math.max(1,Math.ceil((width/size)**2*(backdrop?2:.84))))
    o.scale.x*=size/width
    o.scale.y=size/width
    if(!pine && p.y<h*.52 && p.z>0)p.y+=.04*h
    const start=rand()*TAU
    for(let j=0;j<n;j++) {
      const a=start+TAU*j*.381966, f=.125+(backdrop?.33:.249)*Math.sqrt((j+1)/n)
      const dx=Math.cos(a)*width*f, dy=Math.sin(a)*width*f*(pine?.86:.74)
      const dz=width*(rand()-.45)*.274
      const light=tier+(dy-dx*.45>0?.29:-.61)
      placePuff(g,p.x+dx,p.y+dy,p.z+dz,size*(.69+.26*rand()),key,
        light,(rand()-.5)*.49,rand()<.5,-.31-.12*rand(),(rand()-.5)*.52)
    }
  }
}

const planted = []
function tree(x, y, z, h, kind, variant = 0, near = false) {
  if (kind === 'hedgeBush') return bush(x, y, z, h)
  const rand = artRoll(6214 * (variant + 1) + Math.round(x * 3571 + z * 1933) + kind.length * 911)
  const rng = (a, b) => a + rand() * (b - a)
  const pine = kind === 'alpinePine', autumn = kind === 'autumnMaple', gold = kind === 'goldBirch'
  const g = new T.Group()
  g.position.set(x, y, z)
  // One crown per spot. Woodland trees give way to whatever already stands there.
  const crown = h * (pine ? .24 : .42)
  const crowded = planted.some(t => Math.hypot(t.x - x, t.z - z) < (t.r + crown) * .52)
  const byHouse = W.solids.some(b => (b.kind === 'house' || b.kind === 'tower') && x > b.x - crown * .3 && x < b.X + crown * .3 && z > b.z - crown * .8 && z < b.Z + crown * .8)
  // Undergrowth keeps the forest floor closed where a tree is left out. The skyline behind the cathedral stays full.
  if (!near && !(z < -24 && Math.abs(x) < 16) && (crowded || byHouse)) return byHouse && z > 0 ? g : bush(x, y, z, Math.min(2.6, h * .27))
  planted.push({ x, z, r: crown })
  fixed.add(g)

  // Match species to Riverside feathery puff textures
  const primaryPuff = pine ? 'S_Puff_Pine' : autumn ? 'S_Puff_Autumn' : gold ? 'S_Puff_GoldBirch' :
    (variant % 3 === 1 ? 'S_Puff_Hornbeam' : variant % 3 === 2 ? 'S_Puff_Willow' : 'S_Puff_Oak')
  const altPuff = pine ? 'S_Puff_Pine' : autumn ? 'S_Puff_Autumn' : gold ? 'S_Puff_GoldBirch' :
    (primaryPuff === 'S_Puff_Oak' ? 'S_Puff_Hornbeam' : 'S_Puff_Oak')

  // Near town hero trees & front skyline get full Riverside 3D skeleton + rich volumetric puffs; far valley rim uses streamlined 3D puffs!
  const heroDetail = near || (Math.abs(x) < 25.5 && z > -26.5 && z < 16.5)
  const leanX = rng(-0.18, 0.18) * (pine ? 0.35 : 1)
  const leanZ = rng(-0.12, 0.12) * (pine ? 0.35 : 1)
  const span = h * (pine ? 0.28 : near ? rng(0.39, 0.47) : rng(0.42, 0.50))
  const landmark=near&&h>=3.3
  const w0 = h * (pine ? 0.042 : landmark ? .071 : .062)
  const pt = (t, lx = 0, lz = 0) => new V(lx * span + leanX * t * h * 0.25, h * t, lz * span + leanZ * t * h * 0.25)

  // 1. REAL 3D FURROWED BARK TRUNK & FLARED ROOTS!
  const trunkPts = heroDetail
    ? [pt(-0.04), pt(0.06), pt(0.24, rng(-0.05, 0.05), rng(-0.04, 0.04)), pt(0.44, rng(-0.06, 0.06), rng(-0.04, 0.04)),
       pt(0.64, rng(-0.04, 0.04), 0), pt(pine ? 0.94 : 0.84, 0, 0)]
    : [pt(-0.04), pt(0.35, rng(-0.04, 0.04), 0), pt(pine ? 0.90 : 0.74, 0, 0)]
  const trunkR = heroDetail
    ? [w0 * 1.58, w0 * 1.18, w0 * 0.92, w0 * 0.78, w0 * 0.52, w0 * 0.14]
    : [w0 * 1.32, w0 * 0.84, w0 * 0.22]
  buildLimb(g, trunkPts, trunkR, heroDetail ? 8 : 5, 1, rand)

  if (heroDetail) {
    const nRoots = pine ? 4 : 6
    for (let j = 0; j < nRoots; j++) {
      const a = j * TAU / nRoots + rng(-0.28, 0.28)
      const reach = Math.min(landmark?1.46:1.68,w0*rng(2.2,3.6)*(landmark?1.18:1))
      const dx = Math.cos(a) * reach, dz = Math.sin(a) * reach
      buildLimb(g, [new V(dx, -0.072, dz), new V(dx * 0.59, w0 * (landmark?.63:.45), dz * 0.59), new V(dx * 0.14, w0 * (landmark?1.75:1.35), dz * 0.14)],
        [w0 * 0.14, w0 * 0.46, w0 * 0.74], 5, landmark && j%2===0 ? 1:0, rand)
    }
  }

  // 2. VOLUMETRIC 3D CANOPY PUFFS (Riverside timber.py golden-angle spiral + directional 3D light tiers!)
  if (pine) {
    // Tiered 3D Conical Alpine Spruce — rings of feathery S_Puff_Pine boughs narrowing cleanly to the crown!
    const tiers = heroDetail ? 9 : 6
    for (let tier = 0; tier < tiers; tier++) {
      const u = tier / (tiers - 1), ring = span * (1.02 * (1 - u) ** .92 + .05)
      const yy = h * (.17 + u * .75), count = Math.round((heroDetail ? 7 : 5) * (1 - u) + 2)
      for (let i = 0; i < count; i++) {
        const a = (i + tier * .47) * TAU / count + rng(-.18, .18)
        const px = Math.cos(a) * ring * .6, pz = Math.sin(a) * ring * .56
        const shade = 1.1 + u * 2.3 - px / span * 1.5 + pz / span * .5 + rng(-.3, .3)
        placePuff(g, px, yy + rng(-.05, .05) * h * .3, pz, Math.max(ring * 1.02, span * .46) + span * .16, 'S_Puff_Pine', shade, -px / span * .34, rand() < .5, -.26, rng(-.2, .2))
      }
    }
    placePuff(g, 0, h * .97, 0, span * .46, 'S_Puff_Pine', 4, 0, false, -.2, 0)
  } else {
    // Broadleaf Riverside Oak / Autumn Maple / Gold Birch: spreading 3D boughs + 3D volumetric leaf dome!
    const nBoughs = heroDetail ? (near ? 9 : 7) : 5
    for (let j = 0; j < nBoughs; j++) {
      const ang = TAU * j * 0.38197 + variant * 0.71 + rng(-0.15, 0.15)
      const h0 = 0.50 + (j / nBoughs) * 0.36 + rng(-0.05, 0.05)
      const dist = (1.22 - 0.52 * h0) * rng(0.76, 1.08)
      const rx = dist * Math.cos(ang), rz = 0.82 * dist * Math.sin(ang)
      const q = pt(h0, rx, rz)

      if (heroDetail) {
        const baseNode = landmark && j<3 ? trunkPts[2].clone().lerp(trunkPts[3],.46) : j < 4 ? trunkPts[3] : trunkPts[4]
        const mid1 = pt(Math.max(.392,h0 - 0.10), rx * 0.48, rz * 0.46)
        const mid2 = pt(h0 - 0.03, rx * 0.78, rz * 0.78)
        buildLimb(g, [baseNode, mid1, mid2, q], [w0 * 0.62, w0 * 0.40, w0 * 0.22, w0 * 0.08], 5, landmark ? (rx<0 ? 1 : 0) : rx < 0 ? 2 : 0, rand)
      }

      // Riverside directional crown light tier: high Y & -X sunlit -> Tier 4; low Y & +X shaded -> Tier 0-1
      const baseTier = 1.65 + (h0 - 0.58) * 4.4 - rx * 1.25 + rz * 0.42 + (near ? 0.15 : -0.25)
      const pKey = (j % 3 === 0) ? altPuff : primaryPuff
      // These are branch envelopes. refineCrown subdivides the near cards before batching.
      const rad = span * rng(0.76, 1.04) * (near ? 0.80 : heroDetail ? 0.94 : 1.15)

      // Primary branch-tip puff
      placePuff(g, q.x, q.y + 0.08, q.z, rad * 1.12, pKey, baseTier - 0.3, -rx * 0.14, rand() < 0.5, -0.34, rng(-0.22, 0.22))

      // Flanking volumetric sub-puffs forming rich cloud-like 3D clusters!
      const subs = near ? 3 : heroDetail ? 2 : 1
      for (let s = 0; s < subs; s++) {
        const angSub = s * TAU / subs + rng(-0.3, 0.3)
        const ox = Math.cos(angSub) * rad * rng(0.28, 0.48)
        const oy = rad * rng(-0.14, 0.24)
        const oz = Math.sin(angSub) * rad * rng(0.22, 0.38)
        const subTier = baseTier + (ox < 0 ? 0.55 : -0.4) + (oy > 0 ? 0.45 : -0.35)
        placePuff(g, q.x + ox, q.y + oy, q.z + oz, rad * rng(0.74, 0.94), (s === 0 ? primaryPuff : altPuff),
          subTier, rng(-0.22, 0.22), rand() < 0.5, -0.36, rng(-0.24, 0.24))
      }
      // Subtle lower-shadow under-puff on hero trees for genuine deep canopy underside!
      if (heroDetail && j % 2 === 0) {
        placePuff(g, q.x + rad * 0.12, q.y - rad * 0.22, q.z - rad * 0.10, rad * 0.86,
          primaryPuff === 'S_Puff_Oak' ? 'S_Puff_Willow' : primaryPuff, Math.min(1, baseTier - 1.4),
          rng(-0.15, 0.15), rand() < 0.5, -0.30, rng(-0.18, 0.18))
      }
    }

    // Lush sunlit crown apex domes (gives true round volumetric top even from high 35-50° camera!)
    const nTop = near ? 7 : heroDetail ? 5 : 3
    for (let j = 0; j < nTop; j++) {
      const a = j * TAU / nTop + rng(-0.3, 0.3)
      const q = pt(rng(0.83, 0.98), Math.cos(a) * rng(0.14, 0.44), Math.sin(a) * rng(0.10, 0.34))
      const topTier = 3.4 - Math.cos(a) * 0.65 + (near ? 0.2 : -0.2)
      placePuff(g, q.x, q.y, q.z, span * (near ? rng(0.74, 0.98) : rng(0.92, 1.24)), j % 2 ? altPuff : primaryPuff, topTier,
        rng(-0.25, 0.25), rand() < 0.5, -0.44, rng(-0.25, 0.25))
    }

  }
  if(near || (Math.abs(x)<34 && z<26 && z> -40))refineCrown(g,h,variant,pine,near)
  for(const o of g.children.slice()){
    if(!o.material.name.startsWith('S_Puff_'))continue
    const r=o.geometry.parameters.width*Math.abs(o.scale.x)*.5,X=x+o.position.x,Z=z+o.position.z,Y=g.position.y+o.position.y
    if(W.solids.some(b=>(b.kind==='house'||b.kind==='tower'||b.name?.startsWith('Gatehouse'))&&X>b.x-.45-r&&X<b.X+.45+r&&Z>b.z-.45-r&&Z<b.Z+.45+r&&Y-r<b.top+.3))g.remove(o)
  }
  if(heroDetail)shadeLeaves(g,primaryPuff,h,span,variant,pine)

  floraStats.trees[kind] = (floraStats.trees[kind] || 0) + 1
  if (near) floraStats.near.push([kind, x, z, +h.toFixed(3)])
  return g
}

function modelTree(x, y, z, h, kind, id) {
  // Low, wind-trained birch on the east approach. Keep the planted root
  // and the collision data unchanged, prune only the crown above the path.
  const east=kind==='goldBirch' && Math.abs(x-15.2)<.01 && Math.abs(z-8.2)<.01
  const model=tree(x,y,z,h,kind,id,true)
  if(east){
    for(const limb of model.children){
      if(limb.geometry.type==='PlaneGeometry'){
        limb.position.y*=.755
        limb.scale.y*=.855
      } else limb.scale.y*=.755
    }
  }
  return model
}

// Plump 3D Multi-Puff Mossy Woodland Bush (ported from Riverside timber.py bush())
function bush(x, y, z, h = range(0.5, 1.12), k = 3) {
  // For small ledge/stair fern accents (k===0 or tiny h<0.32), keep crisp grass/fern card; for full woodland bushes build 3D puff clusters!
  if (k !== 3 || h < 0.34) {
    const o = board(plantMaterial(k), x, y + h * 0.46 - 0.02, z, h * 4 / 3, h, range(-0.28, 0.28))
    o.rotation.x = -0.16
    o.castShadow = false
    floraStats.herbs[k]++
    return o
  }
  const rand = artRoll(74782 + Math.round(x * 1301 + z * 977))
  const g = new T.Group()
  g.position.set(x, y, z)
  fixed.add(g)
  const w = h * 1.15
  const n = 5
  for (let j = 0; j < n; j++) {
    const a = j * TAU / (n - 1) + 0.55
    const isTop = j === n - 1
    const px = isTop ? 0 : Math.cos(a) * w * 0.27
    const pz = isTop ? 0.04 : Math.sin(a) * w * 0.22
    const py = isTop ? w * 0.42 : w * (0.24 + rand() * 0.08)
    const tier = isTop ? 3.5 : Math.round(2.1 - Math.cos(a) * 1.05 + Math.sin(a) * 0.45)
    placePuff(g, px, py, pz, w * (isTop ? 0.68 : 0.56 + rand() * 0.16), 'S_Puff_Hazel', tier, (rand() - 0.5) * 0.3, rand() < 0.5, -0.35, (rand() - 0.5) * 0.3)
  }
  floraStats.herbs[k]++
  return g
}
