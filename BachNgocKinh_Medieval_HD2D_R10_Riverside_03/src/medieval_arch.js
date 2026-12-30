// Bach Ngoc Kinh · High-Detail Medieval Fantasy Architecture (Organic Hand-Painted Pixel Art + 3-Layer Structural Depth).
// Zero flat awnings, zero uniform grid bricks — recessed doors, exposed rafters, dormers, bay windows, forge hearth & Gothic Rose Window.
const medievalArch = (() => {
  const cache = new WeakMap();

  function surfaces(T) {
    if (cache.has(T)) return cache.get(T);
    const m = {};
    let seed = 9183;
    const rnd = n => { seed = (1664525 * seed + 1013904223) >>> 0; return Math.floor(seed * n / 4294967296); };
    const rng = (a, b) => a + (rnd(10000) / 10000) * (b - a);
    const pick = a => a[rnd(a.length)];

    function paint(name, w, h, draw, glow = 0, cut = false) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      const p = (x, y, b, d, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(b), Math.round(d)); };
      const dot = (x, y, col) => p(x, y, 1, 1, col);
      const line = (x, y, xx, yy, col) => {
        const L = Math.max(Math.abs(xx - x), Math.abs(yy - y), 1);
        for (let i = 0; i <= L; i++) dot(x + (xx - x) * i / L, y + (yy - y) * i / L, col);
      };
      draw(p, dot, line, ctx);
      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.magFilter = T.NearestFilter;
      map.minFilter = T.NearestMipmapLinearFilter;
      map.colorSpace = T.SRGBColorSpace;
      m[name] = new T.MeshLambertMaterial({
        name, map, side: T.DoubleSide, alphaTest: cut ? 0.5 : 0,
        emissive: glow ? 0xffffff : 0, emissiveMap: glow ? map : null, emissiveIntensity: glow
      });
    }

    function finish(key, image, options) {
      m[key] = new T.MeshLambertMaterial({name:key, map:artTex(image, options), side:T.DoubleSide})
    }
    finish('castleStone', art.T_Wall_Stone, {tint:0xfffdf8,brightness:1.16})
    finish('cobbleWall', art.T_Wall_Stone)
    finish('dressedStone', art.T_Stair_WornFlags, {tint:0xfffaf0,brightness:1.06})
    finish('dressedDark', art.T_Stair_WornFlags, {tint:0xd2cdc4,brightness:0.78})
    finish('halfTimber', art.T_Wall_PlasterTimber)
    finish('terracotta', art.T_Roof_Terracotta, {tint:0xf9ffff,brightness:1.13})
    finish('slateRoof', art.T_Roof_Slate, {tint:0xc9e7ff,brightness:1.285})

    // Preserve the joinery geometry. Sample an uninterrupted original oak upright.
    for(const [key,brightness,tint] of [
      ['darkOak',.83,0xfff2f4],['oak',1.43,0xe8feee],['shutter',1.32,0x59ffff]
    ]){
      const beam=sheet(10,48)
      beam.drawImage(art.T_Wall_PlasterTimber,59,8,10,48,0,0,10,48)
      const image=beam.getImageData(0,0,10,48)
      for(let i=0;i<image.data.length;i+=4)
        for(let j=0;j<3;j++)image.data[i+j]*=brightness*((tint>>>(16-8*j))&255)/255
      beam.putImageData(image,0,0)
      const map=tex(beam,true,true)
      map.name='T_Wall_PlasterTimber · '+key
      m[key]=new T.MeshLambertMaterial({name:key,map,side:T.DoubleSide})
    }
    finish('forgeBrick',art.T_Wall_Stone,{tint:0xb67869,brightness:.92})

    // 6. Warm Glowing Diamond-Leaded Medieval Window (32x38)
    paint('glass', 32, 38, (p, d, line) => {
      p(0, 0, 32, 38, '#28161a');
      for (const x of [3, 17]) {
        p(x, 3, 12, 32, '#b05520'); p(x + 1, 5, 10, 28, '#ffb647');
        p(x + 2, 10, 8, 17, '#ffe99e'); p(x + 4, 14, 4, 9, '#fffbd9');
        for (let y = 5; y < 30; y += 8) { line(x, y, x + 11, y + 8, '#853c16'); line(x + 11, y, x, y + 8, '#853c16'); }
        p(x, 2, 12, 1, '#9c5c2d'); p(x + 1, 34, 10, 1, '#d87b20');
      }
      p(0, 12, 32, 2, '#47211d'); p(0, 25, 32, 2, '#5a2b20'); p(15, 2, 2, 34, '#47211d');
    }, 0.84);

    // 7. Tall Pointed Gothic Stained-Glass Lancet Window (28x54)
    paint('lancet', 28, 54, (p) => {
      for (let y = 0; y < 54; y++) {
        const half = y < 16 ? Math.max(1, Math.round(12 * Math.sqrt(y / 16))) : 12;
        for (let x = 14 - half; x < 14 + half; x++) {
          const edge = x <= 15 - half || x >= 12 + half || y < 2 || y > 51;
          if (edge) p(x, y, 1, 1, '#4e4852');
          else {
            const band = (y + x) % 10;
            p(x, y, 1, 1, y < 17 ? '#5cbce8' : band < 4 ? '#ffcb5c' : band < 7 ? '#ff9442' : '#fff1ae');
          }
        }
      }
      p(13, 4, 2, 48, '#3a262c');
      for (let y = 16; y < 50; y += 11) p(3, y, 22, 2, '#3a262c');
    }, 0.92, true);

    // 8. Grand Gothic Stained-Glass Rose Window (80x80 — extra crisp stained glass!)
    paint('roseWin', 80, 80, (p) => {
      const petals = ['#3d8ae0', '#e34e4e', '#f7be44', '#38b294', '#a85ee0', '#ff9248'];
      for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
        const dx = x - 39.5, dy = y - 39.5, r = Math.hypot(dx, dy);
        if (r > 39) continue;
        if (r > 34.5) p(x, y, 1, 1, r > 37 ? '#4e4852' : '#b4aea3');
        else if (Math.abs(r - 23) < 1.5 || Math.abs(r - 12) < 1.4) p(x, y, 1, 1, '#2f2633');
        else {
          const ang = (Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI);
          const seg = Math.floor(ang * 12);
          const spoke = Math.abs((ang * 12) % 1 - 0.5) > 0.43 && r > 9;
          if (spoke) p(x, y, 1, 1, '#2f2633');
          else p(x, y, 1, 1, r < 9 ? '#fff8c7' : r < 22 ? petals[(seg + 2) % petals.length] : petals[seg % petals.length]);
        }
      }
    }, 1.06, true);

    // 9. Recessed Arched Iron-Studded Medieval Oak Door (44x52)
    paint('oakDoor', 44, 52, (p, d) => {
      p(0, 0, 44, 52, '#695f56');
      for (let y = 0; y < 52; y += 6) for (let x = (y % 2) * -6; x < 44; x += 11) { p(x, y, 10, 5, '#a89e8f'); p(x, y, 10, 1, '#d1c7b6'); }
      for (let x = 2; x < 42; x++) {
        const y = Math.round(21 - Math.sqrt(Math.max(0, 20 ** 2 - (x - 22) ** 2)));
        p(x, y, 1, 52 - y, '#24151a');
        if (x >= 6 && x <= 38) {
          const h = Math.round(21 - Math.sqrt(Math.max(0, 16 ** 2 - (x - 22) ** 2)));
          p(x, h, 1, 52 - h, x % 5 ? pick(['#6f3827', '#83472b', '#7a4129']) : '#47231e');
          if (x % 5 === 1) p(x, 21, 1, 29, '#a66235');
        }
      }
      // Wrought-iron decorative strap hinges & golden rivets!
      for (const y of [20, 28, 42]) {
        p(6, y, 32, 3, '#301f25'); p(8, y, 28, 1, '#4c353d');
        for (const ix of [8, 12, 31, 35]) d(ix, y + 1, '#f0bf62');
      }
      // Small arched peek window at top of door!
      p(19, 11, 6, 7, '#2a161b'); p(20, 12, 4, 5, '#ffc458'); p(21, 13, 2, 3, '#fff5bf');
      p(28, 32, 4, 6, '#24151a'); p(29, 33, 3, 4, '#ebb03c'); d(29, 33, '#fff4b5');
      p(2, 49, 40, 3, '#33282c');
    }, 0.08);

    // 10. Illuminated Golden Medieval Clocktower Dial (72x72)
    paint('clockFace', 72, 72, (p, d, line) => {
      for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) {
        const r = Math.hypot(x - 35.5, y - 35.5);
        if (r > 35) continue;
        if (r > 31) p(x, y, 1, 1, '#392c32');
        else if (r > 28) p(x, y, 1, 1, '#d9a446');
        else if (r > 24) p(x, y, 1, 1, '#f7d882');
        else p(x, y, 1, 1, r < 9 ? '#fffbe4' : '#ffea9c');
      }
      for (let i = 0; i < 12; i++) {
        const ang = i * Math.PI / 6;
        line(36 + Math.cos(ang) * 21, 36 + Math.sin(ang) * 21, 36 + Math.cos(ang) * 26, 36 + Math.sin(ang) * 26, '#4c2620');
      }
      // Dial hands are composited on this shared 72 px texture at runtime.
    }, 0.96, true);

    // 11. Royal Cobalt & White-Dragon Heraldry Banner (24x48)
    paint('dragonBanner', 24, 48, (p, d) => {
      p(1, 0, 22, 38, '#234375'); p(2, 1, 20, 36, '#2e5794');
      p(1, 0, 22, 2, '#e4b85b'); p(1, 0, 2, 38, '#e4b85b'); p(21, 0, 2, 38, '#e4b85b');
      for (let y = 38; y < 47; y++) {
        const cut = y - 37;
        p(1, y, Math.max(1, 11 - cut), 1, '#234375');
        p(12 + cut, y, Math.max(1, 11 - cut), 1, '#234375');
      }
      const w = '#f6f9ff', s = '#b8cde8';
      p(10, 8, 4, 3, w); d(10, 7, w); d(13, 7, w);
      p(7, 12, 10, 2, s); p(4, 11, 5, 5, w); p(15, 11, 5, 5, w);
      p(11, 11, 2, 12, w); p(8, 16, 8, 4, s); p(9, 23, 6, 3, w); p(13, 26, 3, 3, s); p(8, 29, 6, 2, w);
    }, 0.08, true);

    // 12. Hanging Medieval Shop Signs (Bread, Anvil, Tavern Mug, Open Book — transparent cutouts!)
    for (const [key, drawIcon] of [
      ['signBread', (p) => { p(5, 8, 14, 7, '#d9913b'); p(6, 7, 12, 2, '#f0b85c'); p(8, 9, 2, 4, '#8f4d1e'); p(12, 9, 2, 4, '#8f4d1e'); p(16, 9, 2, 4, '#8f4d1e'); }],
      ['signSmith', (p) => { p(4, 9, 16, 4, '#7a8490'); p(6, 8, 10, 2, '#b8c4d0'); p(9, 13, 6, 4, '#5a626e'); p(6, 16, 12, 2, '#3d424d'); }],
      ['signInn',   (p) => { p(7, 7, 9, 11, '#c98838'); p(7, 6, 9, 3, '#fff6d8'); p(16, 9, 3, 6, '#c98838'); p(16, 10, 2, 4, '#472a25'); }],
      ['signBook',  (p) => { p(4, 7, 7, 10, '#f2e4c2'); p(13, 7, 7, 10, '#e6d4ae'); p(11, 7, 2, 10, '#85382c'); p(5, 9, 5, 1, '#5e463a'); p(14, 9, 5, 1, '#5e463a'); }]
    ]) {
      paint(key, 24, 24, (p) => {
        p(2, 3, 20, 18, '#2b181b'); p(3, 4, 18, 16, '#c99748'); p(4, 5, 16, 14, '#472824');
        drawIcon(p);
      }, 0.14, true);
    }

    // Window boxes and hanging ferns use cutouts from the same pack as the gardens.
    m.ivy = plantMaterial(3).clone()
    m.ivy.name = 'Hanging fern'
    m.ivy.map = m.ivy.map.clone()
    m.ivy.map.repeat.set(1,-1)
    m.ivy.map.offset.y = 1
    m.ivy.map.needsUpdate = true
    m.blooms = new T.MeshLambertMaterial({name:'Apricot and bells',
      map:artTex(art.S_GrassFlower_Atlas),alphaTest:.45,side:T.DoubleSide})
    m.blooms.map.repeat.set(2/3,.5)
    m.blooms.map.offset.set(1/3,0)

    paint('portcullis', 32, 32, (p) => {
      for (let x = 2; x < 32; x += 6) { p(x, 0, 2, 30, '#2a252d'); p(x, 0, 1, 28, '#5a5464'); }
      for (let y = 4; y < 28; y += 7) { p(0, y, 32, 2, '#2a252d'); p(0, y, 32, 1, '#4e4858'); }
      for (let x = 2; x < 32; x += 6) p(x, 30, 2, 2, '#787282');
    }, 0, true);

    paint('forgeFire', 24, 20, (p) => {
      p(0, 0, 24, 20, '#291518');
      p(2, 6, 20, 13, '#b82e18'); p(4, 8, 16, 10, '#f06820');
      p(6, 10, 12, 7, '#ffba38'); p(9, 12, 6, 4, '#fff6b8');
      // Glowing charcoal chunks
      for (let i = 0; i < 8; i++) p(3 + rnd(16), 14 + rnd(4), 3, 2, '#471b16');
    }, 1.55);

    paint('noticeBoard', 32, 24, (p) => {
      p(0, 0, 32, 24, '#472922'); p(2, 2, 28, 20, '#6b422d');
      // Pinned parchment flyers & royal bounty notices!
      p(4, 4, 7, 9, '#f0dfb4'); p(5, 6, 5, 1, '#5a4236'); p(5, 8, 4, 1, '#5a4236'); p(7, 4, 1, 1, '#b83228');
      p(13, 3, 8, 10, '#ebd5a4'); p(14, 5, 6, 1, '#5a4236'); p(14, 7, 5, 1, '#5a4236'); p(16, 3, 1, 1, '#b83228');
      p(23, 6, 6, 8, '#f5e7c2'); p(24, 8, 4, 1, '#5a4236'); p(25, 6, 1, 1, '#2c5490');
      p(6, 14, 9, 6, '#e8d2a0'); p(7, 16, 6, 1, '#5a4236');
    }, 0.06);

    paint('iron', 8, 8, p => p(0, 0, 8, 8, '#322b33'));
    paint('brass', 8, 8, p => p(0, 0, 8, 8, '#cf8f3c'));
    paint('lampCore', 16, 20, (p,d,line)=>{
      p(0,0,16,20,'#382230');p(1,1,14,18,'#98532a')
      p(2,2,12,16,'#eb8429');p(3,5,10,11,'#ffc55a')
      p(5,9,6,7,'#ffed99');p(7,5,2,11,'#fff1a0');p(9,7,1,5,'#fff1a0')
      for(const x of [1,14]){
        line(x,7,8,1,'#562c22');line(x,12,8,18,'#562c22')
        p(x,2,1,2,'#efba61');d(x,17,'#fbd26d')
      }
      p(5,16,6,2,'#a05025')
    },1.18);
    paint('crystal', 8, 8, p => p(0, 0, 8, 8, '#7af0e6'), 1.45);
    paint('waterBlue', 8, 8, p => p(0, 0, 8, 8, '#2d7680'));

    cache.set(T, m);
    return m;
  }

  function scaledBox(T, m, parent, key, x, y, z, sx, sy, sz, tileU = 3.2, tileV = 2.8) {
    if (key==='cobbleWall'||key==='castleStone'||key==='dressedStone')
      return bevelBox(T,m,parent,key,x,y,z,sx,sy,sz,.053)
    if (['slateRoof','terracotta'].includes(key)) tileU=tileV=128/46
    // Fit a whole number of Tudor panels across each face, with the joints centred.
    const tudor=key==='halfTimber'
    if(tudor) tileV=2*sy/Math.max(1,Math.round(sy/1.28))
    const g = new T.BoxGeometry(sx, sy, sz), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const f = i >> 2;
      const span=f<2?sz:sx
      const across=tudor?Math.max(1,Math.round(2*span/tileV))*.5:span/tileU
      uv.setXY(i,uv.getX(i)*across,uv.getY(i)*(f===2||f===3?sz:sy)/tileV)
    }
    const o = new T.Mesh(g, m[key]);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o);
    return o;
  }

  // True 12-edge chamfered architectural stone/timber block (eliminates harsh 90-degree knife edges!).
  // Non-indexed flat-faceted faces so sunlight catches genuine 45° chiseled rim highlights!
  function bevelBox(T, m, parent, key, x, y, z, sx, sy, sz, bevel = 0.055, tileScale = 128 / 46) {
    const bx = Math.min(bevel, sx * 0.24), by = Math.min(bevel * 0.85, sy * 0.28), bz = Math.min(bevel, sz * 0.24);
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    // Build chamfered octagonal XZ profile extruded across 3 Y tiers: bottom (-hy), shoulder (hy-by), top (hy)
    const ring = (rx, rz, b0x, b0z, yy) => [
      [-rx + b0x, yy,  rz], [ rx - b0x, yy,  rz],
      [ rx,       yy,  rz - b0z], [ rx, yy, -rz + b0z],
      [ rx - b0x, yy, -rz], [-rx + b0x, yy, -rz],
      [-rx,       yy, -rz + b0z], [-rx, yy,  rz - b0z]
    ];
    const foot = ring(hx-bx*.44, hz-bz*.44, bx*.68, bz*.68, -hy);
    const r0 = ring(hx, hz, bx, bz, -hy+by*.53);
    const r1 = ring(hx, hz, bx, bz, hy - by);
    const r2 = ring(hx - bx * 0.72, hz - bz * 0.72, bx * 0.45, bz * 0.45, hy);
    const pos = [], uvs = [];
    const sc = (key === 'dressedStone' || key === 'dressedDark' || key.map?.name==='T_Stair_WornFlags') ? (64 / 46) : tileScale;
    const pushTri = (a, b, c, proj) => {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      for (const p of [a, b, c]) {
        if (proj === 'top') uvs.push((p[0] + hx) / sc, (p[2] + hz) / sc);
        else if (proj === 'x') uvs.push((p[2] + hz) / sc, (p[1] + hy) / sc);
        else uvs.push((p[0] + hx) / sc, (p[1] + hy) / sc);
      }
    };
    const pushQuad = (a, b, c, d, proj) => { pushTri(a, b, c, proj); pushTri(a, c, d, proj); };
    for (let i = 0; i < 8; i++) {
      const ni = (i + 1) % 8;
      const proj = (i === 2 || i === 6) ? 'x' : 'z';
      pushQuad(foot[i], foot[ni], r0[ni], r0[i], 'top');
      pushQuad(r0[i], r0[ni], r1[ni], r1[i], proj);
      pushQuad(r1[i], r1[ni], r2[ni], r2[i], 'top');
    }
    // Flat chamfered top cap & bottom cap
    const topC = [0, hy, 0], botC = [0, -hy, 0];
    for (let i = 0; i < 8; i++) {
      const ni = (i + 1) % 8;
      pushTri(topC, r2[i], r2[ni], 'top');
      pushTri(botC, foot[ni], foot[i], 'top');
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    const o = new T.Mesh(g, typeof key === 'string' ? m[key] : key);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o);
    return o;
  }

  // Alternating long-short 3D dressed limestone corner quoins wrapping all 4 vertical 90° edges of stone masonry!
  function addStoneQuoins(T, m, parent, cx, y0, y1, cz, w, d, stepH = 0.36, out = 0.052) {
    const hw = w * 0.5, hd = d * 0.5;
    const count = Math.max(2, Math.floor((y1 - y0) / stepH));
    const bh = (y1 - y0) / count;
    for (let i = 0; i < count; i++) {
      const yy = y0 + (i + 0.5) * bh;
      const longX = i % 2 === 0;
      const qx = longX ? 0.38 : 0.24, qz = longX ? 0.24 : 0.38;
      const key = i % 3 === 0 ? 'dressedDark' : 'dressedStone';
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        bevelBox(T, m, parent, key,
          cx + sx * (hw + out - qx * 0.5),
          yy,
          cz + sz * (hd + out - qz * 0.5),
          qx, bh - 0.028, qz, 0.032);
      }
    }
  }

  // Detailed Steep Medieval Pitched Gable Roof with Exposed Protruding Timber Rafters & Decorative Gable Truss!
  function buildGableRoof(T, m, parent, cx, baseY, cz, w, d, h, roofKey = 'terracotta', gableWallKey = 'halfTimber', withDormer = false) {
    const hw = w * 0.5 + 0.58, hd = d * 0.5 + 0.48;
    const slopeLen = Math.hypot(hw, h), angle = Math.atan2(h, hw);
    for (const s of [-1, 1]) {
      const g = new T.BoxGeometry(slopeLen + 0.24, 0.17, hd * 2), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const f = i >> 2;
        if(f===2||f===3){
          const along=uv.getY(i),down=uv.getX(i)
          uv.setXY(i,along*hd*2*46/128,(s===1?1-down:down)*(slopeLen+.24)*46/128)
        }else uv.setXY(i,uv.getX(i)*(f<2?hd*2:slopeLen)*46/128,uv.getY(i)*.061);
      }
      const slab = new T.Mesh(g, m[roofKey]);
      slab.position.set(cx + s * hw * 0.5, baseY + h * 0.5, cz);
      slab.rotation.z = -s * angle;
      slab.castShadow = slab.receiveShadow = true; parent.add(slab);
      // Exposed protruding timber rafter tails along lower eaves (signature Minecraft Medieval depth!)
      const nR = Math.max(4, Math.round(d * 1.4));
      for (let r = 0; r <= nR; r++) {
        const rz = cz - hd + 0.22 + (hd * 2 - 0.44) * r / nR;
        const raf = new T.Mesh(new T.BoxGeometry(0.42, 0.14, 0.12), m.darkOak);
        raf.position.set(cx + s * (hw - 0.12), baseY - 0.05, rz);
        raf.rotation.z = -s * angle; parent.add(raf);
      }
      // Heavy overhanging gable bargeboards & carved decorative truss crossbeam
      for (const fz of [-hd + 0.05, hd - 0.05]) {
        const barge = new T.Mesh(new T.BoxGeometry(slopeLen + 0.28, 0.26, 0.18), m.darkOak);
        barge.position.set(cx + s * hw * 0.5, baseY + h * 0.5 - 0.06, cz + fz);
        barge.rotation.z = -s * angle; parent.add(barge);
      }
    }
    // Rounded ridge caps. The relief of individual courses is in the PNG.
    for(let j=0,n=Math.ceil(2*hd/.416);j<n;j++){
      const cap=new T.Mesh(new T.CylinderGeometry(.162,.176,hd*2/n+.018,8),m[roofKey])
      const capUV=cap.geometry.attributes.uv
      for(let i=0;i<capUV.count;i++)capUV.setXY(i,capUV.getX(i)*.38,.37+capUV.getY(i)*.15)
      cap.rotation.x=Math.PI/2;cap.position.set(cx,baseY+h+.156,cz-hd+(j+.5)*2*hd/n)
      parent.add(cap)
    }
    for(let s of [-1,1]){
      scaledBox(T,m,parent,'darkOak',cx+s*hw,baseY-.055,cz,.18,.213,hd*2+.076)
    }
    const gw = w * 0.5;
    for (const sz of [-1, 1]) {
      const geo = new T.BufferGeometry(), zFace = cz + sz * (d * 0.5 - 0.08);
      const pts = sz > 0
        ? [cx - gw, baseY, zFace, cx + gw, baseY, zFace, cx, baseY + h, zFace]
        : [cx + gw, baseY, zFace, cx - gw, baseY, zFace, cx, baseY + h, zFace];
      geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2*gw / 2.75, 0, gw / 2.75, h / 2.75], 2));
      geo.computeVertexNormals();
      const tri = new T.Mesh(geo, m[gableWallKey]); tri.castShadow = tri.receiveShadow = true; parent.add(tri);
      // Decorative collar beam & king-post truss protruding on front gable!
      if (sz > 0) {
        scaledBox(T, m, parent, 'darkOak', cx, baseY + h * 0.52, cz + hd - 0.12, gw * 0.96, 0.14, 0.14);
        scaledBox(T, m, parent, 'darkOak', cx, baseY + h * 0.74, cz + hd - 0.12, 0.14, h * 0.44, 0.14);
      }
    }
    scaledBox(T, m, parent, 'darkOak', cx, baseY + h + 0.08, cz, 0.26, 0.28, hd * 2 + 0.28);
    // Optional Medieval Roof Dormer Window jutting out from the side slope!
    if (withDormer) {
      // Roof windows sit above the tiles, facing outwards on both pitches.
      for(const side of [-1,1]){
        const dy=baseY+h*.586,dx=cx+side*hw*.503
        const offset=side<0?-.63:0
        const z=cz+offset,front=dx+side*.64
        const trim=(key,x,y,q,w0,h0,d0)=>scaledBox(T,m,parent,key,x,y,q,w0,h0,d0,2.31,2.31)
        trim('halfTimber',dx,dy-.118,z,1.284,1.36,1.328)
        const dw=new T.Mesh(new T.PlaneGeometry(.768,.747),m.glass)
        dw.rotation.y=side*Math.PI/2;dw.position.set(front+side*.024,dy,z);parent.add(dw)
        trim('darkOak',front+side*.049,dy,z,.076,.803,.056)
        trim('oak',front,dy-.448,z,.392,.115,1.48)
        trim('darkOak',front,dy+.457,z,.161,.126,1.411)
        for(const s of [-1,1]){
          trim('darkOak',front,dy,z+s*.447,.148,1.033,.109)
          trim('oak',front,dy,z+s*.578,.091,.841,.163)
          const dr=scaledBox(T,m,parent,roofKey,0,0,0,1.798,.117,1.04)
          if(s<0){const uv=dr.geometry.attributes.uv;for(let i=8;i<12;i++)uv.setY(i,1-uv.getY(i))}
          dr.position.set(dx,dy+.688,z+s*.424);dr.rotation.x=s*.54;parent.add(dr)
          const barge=new T.Mesh(new T.BoxGeometry(.122,.111,1.047),m.darkOak)
          barge.position.set(front+side*.274,dy+.694,z+s*.423);barge.rotation.x=s*.54;parent.add(barge)
        }
        trim('oak',dx,dy+.656,z,1.41,.31,.524)
        trim('darkOak',dx,dy+.95,z,1.99,.127,.154)
      }
    }
  }

  function buildSpireRoof(T, m, parent, cx, baseY, cz, w, d, h, roofKey = 'slateRoof') {
    const hw = w * 0.54, hd = d * 0.54, pos = [], uvs = [], idx = [];
    const apex = [cx, baseY + h, cz];
    const c = [[cx - hw, baseY, cz + hd], [cx + hw, baseY, cz + hd], [cx + hw, baseY, cz - hd], [cx - hw, baseY, cz - hd]];
    for (let i = 0; i < 4; i++) {
      const b = pos.length / 3, a = c[i], bb = c[(i + 1) % 4];
      pos.push(...a, ...bb, ...apex);
      const span=(i%2?hd:hw)*2, rise=Math.hypot(h,i%2?hw:hd)
      uvs.push(0, 0, span*46/128, 0, span*23/128, rise*46/128);
      idx.push(b, b + 1, b + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const o = new T.Mesh(g, m[roofKey]); o.castShadow = o.receiveShadow = true; parent.add(o);
    // Folded slate hips and brass shoes, following the exact pitches of each tower.
    if(w>1){
      const cap=[cx,baseY+h+.012,cz]
      for(let j=0;j<4;j++){
        const a=c[j],b=c[(j+1)%4]
        rod(m.darkOak,a,b,.049,parent,6)
        rod(m.iron,a,cap,.052,parent,6,.027)
        const collar=a.map((v,i)=>v+(cap[i]-v)*.067)
        rod(m.brass,a,collar,.065,parent,6,.052)
      }
      rod(m.brass,[cx,baseY+h-.115,cz],[cx,baseY+h+.022,cz],.165,parent,8,.12)
    }
    const pin = new T.Mesh(new T.CylinderGeometry(0.04, 0.14, 0.95, 6), m.iron);
    pin.position.set(cx, baseY + h + 0.42, cz); parent.add(pin);
    const orb = new T.Mesh(new T.OctahedronGeometry(0.16, 0), m.brass);
    orb.position.set(cx, baseY + h + 0.82, cz); parent.add(orb);
  }

  function addBattlements(T, m, parent, cx, y, cz, w, d) {
    const hw = w * 0.5 - 0.22, hd = d * 0.5 - 0.22, step = 0.84;
    for (let x = -hw; x <= hw + 0.05; x += step) {
      bevelBox(T, m, parent, 'castleStone', cx + x, y + 0.26, cz + hd, 0.44, 0.46, 0.36, 0.04);
      bevelBox(T, m, parent, 'dressedStone', cx + x, y + 0.52, cz + hd, 0.50, 0.09, 0.42, 0.032);
      bevelBox(T, m, parent, 'castleStone', cx + x, y + 0.26, cz - hd, 0.44, 0.46, 0.36, 0.04);
      bevelBox(T, m, parent, 'dressedStone', cx + x, y + 0.52, cz - hd, 0.50, 0.09, 0.42, 0.032);
    }
    for (let z = -hd + step; z < hd - 0.1; z += step) {
      bevelBox(T, m, parent, 'castleStone', cx - hw, y + 0.26, cz + z, 0.36, 0.46, 0.44, 0.04);
      bevelBox(T, m, parent, 'dressedStone', cx - hw, y + 0.52, cz + z, 0.42, 0.09, 0.50, 0.032);
      bevelBox(T, m, parent, 'castleStone', cx + hw, y + 0.26, cz + z, 0.36, 0.46, 0.44, 0.04);
      bevelBox(T, m, parent, 'dressedStone', cx + hw, y + 0.52, cz + z, 0.42, 0.09, 0.50, 0.032);
    }
  }

  function wallLantern(T, m, parent, lights, x, y, z) {
    scaledBox(T, m, parent, 'iron', x, y + 0.18, z - 0.12, 0.08, 0.08, 0.34);
    const b = new T.Mesh(new T.BoxGeometry(0.28, 0.36, 0.28), m.lampCore);
    b.position.set(x, y - 0.05, z); parent.add(b);
    for(const [dy,w,h] of [[.14,.376,.055],[.19,.26,.064],[.24,.102,.063],[-.244,.336,.055],[-.295,.19,.06],[-.35,.063,.074]])
      scaledBox(T,m,parent,'iron',x,y+dy,z,w,h,w)
    for(const i of [-1,1])for(const j of [-1,1])
      scaledBox(T,m,parent,'iron',x+i*.133,y-.052,z+j*.133,.026,.376,.026);
    lights.push([x, y - 0.05, z]);
  }

  function addHangingSign(T, m, parent, key, x, y, z, rotY = 0) {
    const grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.y = rotY; parent.add(grp);
    scaledBox(T, m, grp, 'iron', 0, 0.42, 0.32, 0.07, 0.07, 0.85);
    scaledBox(T, m, grp, 'iron', 0, 0.22, 0.14, 0.06, 0.42, 0.06);
    const card = new T.Mesh(new T.PlaneGeometry(.73,.73), m[key]);
    card.position.set(0, 0.05, 0.56); card.rotation.y = Math.sign(x)*.461; grp.add(card);
  }

  function addWindowWithBox(T, m, parent, x, y, z, w, h, rotY = 0) {
    const grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.y = rotY; parent.add(grp);
    // Deep recessed frame surround + timber lintel
    const lintel = new T.Mesh(new T.BoxGeometry(w + 0.46, 0.16, 0.22), m.darkOak);
    lintel.position.set(0, h * 0.5 + 0.08, 0.06); grp.add(lintel);
    const pane = new T.Mesh(new T.PlaneGeometry(w, h), m.glass); grp.add(pane);
    for (const s of [-1, 1]) {
      const upright=scaledBox(T,m,grp,'darkOak',s*(w*.5+.011),0,.041,.061,h+.022,.089)
      for(let j of [-1,1])scaledBox(T,m,grp,'iron',s*(w*.5+.156),j*h*.32,.114,.258,.035,.046)
      const sh = new T.Mesh(new T.BoxGeometry(0.32, h + 0.04, 0.08), m.shutter);
      sh.position.set(s * (w * 0.5 + 0.17), 0, 0.05); grp.add(sh);
    }
    scaledBox(T,m,grp,'oak',0,0,.048,.057,h,.061)
    scaledBox(T,m,grp,'oak',0,.087,.048,w,.054,.061)
    const sill = new T.Mesh(new T.BoxGeometry(w + 0.36, 0.16, 0.30), m.darkOak);
    sill.position.set(0, -h * 0.5 - 0.09, 0.12); grp.add(sill);
    const flw = new T.Mesh(new T.PlaneGeometry(w + 0.22, 0.42), m.blooms);
    flw.position.set(0, -h * 0.5 + 0.12, 0.22); grp.add(flw);
  }

  // 1. GRAND MEDIEVAL GOTHIC WHITE-STONE CATHEDRAL ("Đại Giáo Đường Bạch Ngọc")
  function makeCitadelCathedral(T) {
    const m = surfaces(T), g = new T.Group(), lights = [];
    bevelBox(T, m, g, 'dressedStone', 0, 0.48, 0, 13.2, 0.96, 5.4, 0.09);
    // The stair and landing are built from walkable floors, independently of the facade.
    scaledBox(T, m, g, 'castleStone', 0, 4.5, -0.1, 8.4, 7.2, 4.4, 3.8, 3.2);
    addStoneQuoins(T, m, g, 0, 0.96, 8.05, -0.1, 8.4, 4.4, 0.42, 0.06);
    // Stepped Gothic Stone Buttresses with beveled drip caps & pinnacle spires!
    for (const sx of [-4.15, -2.25, 2.25, 4.15]) {
      bevelBox(T, m, g, 'castleStone', sx, 3.9, 2.25, 0.65, 6.2, 0.68, 0.055);
      bevelBox(T, m, g, 'dressedStone', sx, 6.96, 2.25, 0.76, 0.14, 0.78, 0.04);
      bevelBox(T, m, g, 'castleStone', sx, 2.1, 2.58, 0.68, 2.6, 0.50, 0.055);
      bevelBox(T, m, g, 'dressedStone', sx, 3.44, 2.58, 0.76, 0.14, 0.58, 0.04);
      buildSpireRoof(T, m, g, sx, 7.0, 2.25, 0.72, 0.72, 1.05, 'slateRoof');
    }
    // Deep Recessed Archway Frame + Oak Portal + Elevated Giant Glowing ROSE WINDOW (fully visible over Gatehouse!)
    bevelBox(T, m, g, 'dressedStone', -1.55, 2.35, 2.25, 0.55, 3.1, 0.42, 0.05);
    bevelBox(T, m, g, 'dressedStone', 1.55, 2.35, 2.25, 0.55, 3.1, 0.42, 0.05);
    bevelBox(T, m, g, 'dressedStone', 0, 3.95, 2.28, 3.65, 0.52, 0.46, 0.06);
    const door = new T.Mesh(new T.PlaneGeometry(2.55, 3.0), m.oakDoor);
    door.position.set(0, 2.35, 2.14); g.add(door);
    // Raised Rose Window at y = 6.35 so 100% shines majestically above Gatehouse battlements!
    const rose = new T.Mesh(new T.PlaneGeometry(3.25, 3.25), m.roseWin);
    rose.position.set(0, 6.35, 2.16); g.add(rose);
    lights.push([0, 6.35, 2.5]);
    for (const sx of [-3.2, 3.2]) {
      const lw = new T.Mesh(new T.PlaneGeometry(1.15, 2.55), m.lancet);
      lw.position.set(sx, 4.7, 2.14); g.add(lw);
    }
    buildGableRoof(T, m, g, 0, 8.1, -0.1, 8.8, 4.6, 2.75, 'slateRoof', 'castleStone', false);
    for (const sx of [-5.15, 5.15]) {
      scaledBox(T, m, g, 'castleStone', sx, 5.1, 0.1, 2.85, 8.6, 2.85, 3.2, 2.8);
      addStoneQuoins(T, m, g, sx, 0.96, 9.3, 0.1, 2.85, 2.85, 0.40, 0.06);
      bevelBox(T, m, g, 'dressedStone', sx, 9.34, 0.1, 3.12, 0.22, 3.12, 0.06);
      addBattlements(T, m, g, sx, 9.45, 0.1, 3.05, 3.05);
      buildSpireRoof(T, m, g, sx, 9.65, 0.1, 2.65, 2.65, 2.75, 'slateRoof');
      const lw = new T.Mesh(new T.PlaneGeometry(0.96, 2.2), m.lancet);
      lw.position.set(sx, 6.5, 1.56); g.add(lw);
      const bn = new T.Mesh(new T.PlaneGeometry(1.18, 2.6), m.dragonBanner);
      bn.position.set(sx, 3.2, 1.58); g.add(bn);
      wallLantern(T, m, g, lights, sx, 1.95, 1.70);
    }
    wallLantern(T, m, g, lights, -1.75, 2.9, 2.48);
    wallLantern(T, m, g, lights, 1.75, 2.9, 2.48);
    return { group: g, lights };
  }

  // 2. TWIN-TOWER CRENELLATED CASTLE GATEHOUSE ("Cổng Thành Long Môn" — Open Battlement Bridge revealing 100% Rose Window!)
  function makeGatehouse(T) {
    const m = surfaces(T), g = new T.Group(), lights = [];
    for (const sx of [-4.4, 4.4]) {
      scaledBox(T, m, g, 'castleStone', sx, 2.75, 0, 2.2, 5.5, 2.2, 3.0, 2.8);
      // Chamfered stone plinth skirt + interlocking 3D corner quoins (kills harsh 90° box tower!)
      bevelBox(T, m, g, 'cobbleWall', sx, 0.45, 0, 2.44, 0.90, 2.44, 0.09);
      bevelBox(T, m, g, 'dressedStone', sx, 0.94, 0, 2.50, 0.12, 2.50, 0.045);
      addStoneQuoins(T, m, g, sx, 1.0, 5.45, 0, 2.2, 2.2, 0.37, 0.058);
      bevelBox(T, m, g, 'dressedStone', sx, 5.65, 0, 2.52, 0.36, 2.52, 0.075);
      addBattlements(T, m, g, sx, 5.83, 0, 2.48, 2.48);
      buildSpireRoof(T, m, g, sx, 6.08, 0, 2.18, 2.18, 2.2, 'slateRoof');
      const win = new T.Mesh(new T.PlaneGeometry(0.68, 1.15), m.glass);
      win.position.set(sx, 4.1, 1.12); g.add(win);
      const bn = new T.Mesh(new T.PlaneGeometry(1.02, 2.28), m.dragonBanner);
      bn.position.set(sx, 2.25, 1.14); g.add(bn);
      wallLantern(T, m, g, lights, sx-Math.sign(sx)*.839, 2.65, 1.316);
    }
    const span = new T.Group();
    // Vaulted Stone Castle Archway + Chamfered Coping Parapet (NO tall roof blocking the Rose Window!)
    bevelBox(T, m, span, 'castleStone', 0, 4.15, 0, 6.8, 1.15, 1.78, 0.06);
    bevelBox(T, m, span, 'dressedStone', 0, 4.72, 0, 6.9, 0.14, 1.92, 0.045);
    for (const s of [-1, 1]) {
      bevelBox(T, m, span, 'dressedStone', s * 2.95, 3.35, 0, 0.85, 0.85, 1.65, 0.06);
      scaledBox(T, m, span, 'darkOak', s * 3.16, 1.65, -0.45, 0.16, 3.1, 1.35);
    }
    bevelBox(T, m, span, 'dressedStone', 0, 3.75, 0.92, 0.65, 0.72, 0.22, 0.05);
    addBattlements(T, m, span, 0, 4.79, 0, 6.5, 1.82);
    const grate = new T.Mesh(new T.PlaneGeometry(5.5, 1.15), m.portcullis);
    grate.position.set(0, 3.15, 0.55); span.add(grate);
    const braziers=[]
    for (const bx of [-2.0, 2.0]) {
      bevelBox(T, m, span, 'iron', bx, 5.15, 0.55, 0.44, 0.32, 0.44, 0.05);
      scaledBox(T,m,span,'iron',bx,5.312,.55,.512,.085,.512)
      braziers.push([bx,5.35,.55])
      lights.push([bx, 5.45, 0.55]);
    }
    for (const sx of [-5.52, 5.52]) {
      const iv = new T.Mesh(new T.PlaneGeometry(1.7, 2.7), m.ivy);
      iv.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      iv.position.set(sx, 2.4, 0); g.add(iv);
    }
    return { group: g, span, lights, braziers };
  }

  // 3. MEDIEVAL STONE CLOCK & BELL TOWER ("Tháp Đồng Hồ Cổ" — Quoin-Framed Stone Shaft + Timber-Framed Belfry!)
  // A dressed wedge with a recessed back, battered front and a continuous bevel.
  // Local XY is the face, +Z is out. Rotate the assembly to use the same voussoirs as rim stones.
  function arcade(T, m, parent, x, y, z, radius, rise, width, n, depth=.32, ring=false, offset=0) {
    const group=new T.Group()
    group.position.set(x,y,z)
    if(ring) group.rotation.x=-Math.PI/2
    parent.add(group)
    const turn=(ring?2:1)*Math.PI/n, gap=.009/radius
    for(let k=0;k<n;k++) {
      const key=!ring && 2*k+1===n
      const a=offset+k*turn+gap, b=offset+(k+1)*turn-gap
      const extra=key?.087:0, edge=Math.min(.026,width*.115,depth*.19)
      const pos=[],uv=[]
      function contour(inset,front) {
        const pt=(angle,t)=>[Math.cos(angle)*(radius+t),Math.sin(angle)*(rise+t),front]
        const pad=inset/(radius-width*.5)
        return [pt(a+pad,-width+inset),pt(a+pad,extra-inset),pt(b-pad,extra-inset),pt(b-pad,-width+inset)]
      }
      const face=depth/2+extra*.43
      const rows=[contour(0,-depth/2),contour(0,face-edge),contour(edge,face)]
      function quad(a,b,c,d) {
        const v=new T.Vector3(...a),p=new T.Vector3(...b).sub(v).normalize()
        const q=new T.Vector3(...d).sub(v)
        q.addScaledVector(p,-p.dot(q)).normalize()
        for(const u of [a,b,c,a,c,d]){
          const s=new T.Vector3(...u).sub(v)
          pos.push(...u)
          uv.push(.73*s.dot(p)+.31*k,.73*s.dot(q)+.17*k)
        }
      }
      for(let i=0;i<4;i++)for(let j=0;j<2;j++){
        const next=(i+1)%4
        quad(rows[j][i],rows[j][next],rows[j+1][next],rows[j+1][i])
      }
      quad(...rows[2])
      quad(...rows[0].slice().reverse())
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.computeVertexNormals()
      const o=new T.Mesh(geo,!key && k%4===1?m.dressedDark:m.dressedStone)
      o.castShadow=o.receiveShadow=true
      group.add(o)
    }
    return group
  }

  function towerPortal(T,m,g) {
    const block=(key,...a)=>bevelBox(T,m,g,key,...a)
    // Split the plinth around the opening. The door is 33 cm behind the face of the stone.
    block('cobbleWall',0,.38,-.20,4.72,.76,4.32,.083)
    block('dressedStone',0,.78,-.20,4.76,.14,4.36,.045)
    block('castleStone',0,2.85,-.125,4.4,4.30,4.15,.066)
    block('castleStone',0,3.77,2.03,4.40,2.46,.34,.048)
    block('dressedDark',0,1.36,1.971,1.94,2.41,.13,.025)
    const door=new T.Mesh(new T.PlaneGeometry(1.92,2.25),m.oakDoor)
    door.position.set(0,1.385,2.046)
    door.receiveShadow=true
    g.add(door)
    for(const s of [-1,1]){
      block('cobbleWall',s*1.64,.38,2.12,1.44,.76,.48,.054)
      block('dressedStone',s*1.66,.78,2.13,1.44,.14,.50,.036)
      block('castleStone',s*1.56,1.66,2.055,1.28,1.80,.29,.038)
      // Springers, alternating jamb blocks, plinth shoes and projecting imposts.
      for(let j=0;j<4;j++)block(j===1?'dressedDark':'dressedStone',s*.866,.456+j*.294,2.206,.318+(j%2)*.035,.289,.364,.021)
      block('dressedStone',s*.89,.356,2.216,.437,.214,.424,.039)
      block('dressedStone',s*.883,1.536,2.218,.395,.133,.433,.028)
    }
    arcade(T,m,g,0,1.593,2.197,1.031,.926,.321,13,.404)
    block('brass',0,2.388,2.458,.131,.131,.055,.013).rotation.z=Math.PI/4
    block('dressedDark',0,.076,2.294,2.34,.152,.79,.041)
    block('dressedStone',0,.209,2.175,2.16,.142,.523,.032)
    block('dressedStone',0,.141,2.54,2.27,.063,.302,.019)
  }

  function makeClockTower(T) {
    const m = surfaces(T), g = new T.Group(), lights = [];
    towerPortal(T,m,g)
    addStoneQuoins(T, m, g, 0, 0.85, 4.92, 0, 4.4, 4.4, 0.37, 0.062);
    // Chamfered stone corner buttresses with beveled sloped weathering caps
    for (const sx of [-2.22, 2.22]) for (const sz of [-2.22, 2.22]) {
      bevelBox(T, m, g, 'cobbleWall', sx, 1.35, sz, 0.68, 2.7, 0.68, 0.075);
      bevelBox(T, m, g, 'dressedStone', sx, 2.73, sz, 0.74, 0.14, 0.74, 0.05);
    }
    addWindowWithBox(T, m, g, 0, 3.55, 2.24, 1.25, 1.15, 0);
    // Corbeled Beveled Stone & Oak Floor Ledge + Half-Timbered Clock Chamber framed by ALL 4 3D Oak Corner Posts!
    bevelBox(T, m, g, 'dressedStone', 0, 4.92, 0, 4.74, 0.18, 4.74, 0.055);
    bevelBox(T, m, g, 'darkOak', 0, 5.10, 0, 4.94, 0.24, 4.94, 0.05);
    scaledBox(T, m, g, 'halfTimber', 0, 6.85, 0, 4.64, 3.35, 4.64, 3.0, 2.8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      bevelBox(T, m, g, 'darkOak', sx * 2.34, 6.85, sz * 2.34, 0.26, 3.44, 0.26, 0.045);
    }
    bevelBox(T, m, g, 'dressedStone', 0, 8.54, 0, 4.98, 0.22, 4.98, 0.065);
    const dialS = new T.Mesh(new T.PlaneGeometry(2.35, 2.35), m.clockFace);
    dialS.position.set(0, 6.95, 2.39); g.add(dialS);
    const dialW = new T.Mesh(new T.PlaneGeometry(2.15, 2.15), m.clockFace);
    dialW.rotation.y = -Math.PI / 2; dialW.position.set(-2.39, 6.95, 0); g.add(dialW);
    lights.push([0, 6.95, 2.75]);
    // Belfry Gallery with Oak Arch Braces + Hanging Brass Bell
    for (const sx of [-1.45, 1.45]) for (const sz of [-1.45, 1.45]) bevelBox(T, m, g, 'darkOak', sx, 9.45, sz, 0.28, 1.85, 0.28, 0.04);
    const bell = new T.Mesh(new T.CylinderGeometry(0.45, 0.68, 1.15, 10), m.brass);
    bell.position.set(0, 9.45, 0); g.add(bell);
    buildSpireRoof(T, m, g, 0, 10.35, 0, 4.9, 4.9, 3.05, 'slateRoof');
    wallLantern(T, m, g, lights, -1.5, 2.1, 2.4);
    wallLantern(T, m, g, lights, 1.5, 2.1, 2.4);
    return { group: g, lights };
  }

  // 4. MEDIEVAL OVERLOOK CRYSTAL SHRINE GAZEBO ("Đài Vọng Cảnh" — Chamfered Octagonal Stone Plinth & Copings!)
  function makeWatchPavilion(T) {
    const m = surfaces(T), g = new T.Group(), lights = [];
    const plinth = new T.Mesh(new T.CylinderGeometry(2.35, 2.58, 0.64, 8), m.castleStone);
    plinth.position.y = 0.32; plinth.castShadow = plinth.receiveShadow = true; g.add(plinth);
    const plinthCap = new T.Mesh(new T.CylinderGeometry(2.30, 2.42, 0.12, 8), m.dressedStone);
    plinthCap.position.y = 0.66; plinthCap.castShadow = plinthCap.receiveShadow = true; g.add(plinthCap);
    for (let i = 0; i < 8; i++) {
      const ang = i * Math.PI / 4 + Math.PI / 8, px = Math.cos(ang) * 1.9, pz = Math.sin(ang) * 1.9;
      bevelBox(T, m, g, 'darkOak', px, 2.1, pz, 0.24, 3.0, 0.24, 0.04);
      bevelBox(T,m,g,'dressedDark',px,.98,pz,.37,.56,.37,.052);
      bevelBox(T,m,g,'dressedStone',px,1.286,pz,.42,.13,.42,.036);
      if (i !== 1 && i !== 2) {
        const ang2 = (i + 1) * Math.PI / 4 + Math.PI / 8;
        const mx = (px + Math.cos(ang2) * 1.9) * 0.5, mz = (pz + Math.sin(ang2) * 1.9) * 0.5;
        const rail = bevelBox(T, m, g, 'castleStone', mx, 0.96, mz, 1.42, 0.54, 0.24, 0.035);
        rail.rotation.y = Math.PI/2 - (ang + Math.PI / 8);
        const cap = bevelBox(T, m, g, 'dressedStone', mx, 1.26, mz, 1.48, 0.09, 0.30, 0.03);
        cap.rotation.y = Math.PI/2 - (ang + Math.PI / 8);
      }
    }
    const ped = new T.Mesh(new T.CylinderGeometry(0.46, 0.62, 0.88, 8), m.dressedStone);
    ped.position.y = 1.06; g.add(ped);
    lights.push([0, 2.15, 0]);
    buildSpireRoof(T, m, g, 0, 3.6, 0, 5.2, 5.2, 2.45, 'slateRoof');
    wallLantern(T, m, g, lights, -1.75, 3.1, 1.75);
    wallLantern(T, m, g, lights, 1.75, 3.1, 1.75);
    return { group: g, lights };
  }

  // 5. BESPOKE 3-LAYER MEDIEVAL COTTAGES — ZERO STRIPED FABRIC AWNINGS!
  // Each house has its own architecture: Bakery + Oven, Blacksmith Open Timber Forge + Hearth/Anvil, Inn + Balcony, Library + Bay Window!
  function makeMedievalCottage(T, design, w, d, facing = 'S') {
    const m = surfaces(T), g = new T.Group(), lights = [], sparks = [];
    const rotY = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 }[facing] || 0;
    const inner = new T.Group(); inner.rotation.y = rotY; g.add(inner);
    const fw = (facing === 'E' || facing === 'W') ? d : w;
    const fd = (facing === 'E' || facing === 'W') ? w : d;
    const tall = design === 'inn' || design === 'library';
    const roofKey = (design === 'bakery' || design === 'inn' || design === 'foreground') ? 'terracotta' : 'slateRoof';
    const gH = 2.38, uH = tall ? 2.5 : 1.55;
    const uW = fw + 0.14, uD = fd + 0.14; // Authentic medieval jettied upper story!

    // LAYER 1: Chamfered Stone Skirt Foundation + Mossy Fieldstone Ground Floor + Timber Corner Posts
    // Return the foundation on either side of the threshold. A continuous
    // stone course here would hide the lowest hinge and the foot of the door.
    for(const [key,level,depth,extra,bevel] of [
      ['cobbleWall',.28,.56,.08,.066],['dressedStone',.58,.09,.10,.035]
    ]){
      const width=fw+extra, wing=width*.5-.681
      bevelBox(T,m,inner,key,0,level,-.102,width,depth,fd+extra-.204,bevel)
      for(const s of [-1,1])
        bevelBox(T,m,inner,key,s*(.681+wing*.5),level,(fd+extra)*.5-.144,wing,depth,.288,bevel)
    }
    addStoneQuoins(T,m,inner,0,.015,.54,0,fw+.08,fd+.08,.256,.043)
    scaledBox(T, m, inner, 'cobbleWall', 0, gH * 0.5, 0, fw - 0.22, gH, fd - 0.22, 3.0, 2.6);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      bevelBox(T, m, inner, 'darkOak', sx * (fw * 0.48), gH * 0.5, sz * (fd * 0.48), 0.26, gH, 0.26, 0.04);
      const corb = scaledBox(T, m, inner, 'darkOak', sx * (fw * 0.46), gH - 0.12, sz * (fd * 0.48 + 0.08), 0.16, 0.44, 0.16);
      corb.rotation.x = sz * 0.55;
    }
    bevelBox(T, m, inner, 'darkOak', 0, gH + 0.10, 0, uW + 0.10, 0.24, uD + 0.10, 0.04);

    // LAYER 2: Jetted Hand-Crafted Tudor Half-Timbered Upper Story framed by ALL 4 3D Protruding Oak Corner Posts!
    scaledBox(T, m, inner, 'halfTimber', 0, gH + 0.22 + uH * 0.5, 0, uW, uH, uD, 3.2, 2.8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      bevelBox(T, m, inner, 'darkOak', sx * (uW * 0.5), gH + 0.22 + uH * 0.5, sz * (uD * 0.5), 0.22, uH + 0.06, 0.22, 0.035);
    }

    // LAYER 3: Steep Pitched Gable Roof with Protruding Rafters & Optional Roof Dormer!
    const roofY = gH + 0.22 + uH;
    buildGableRoof(T, m, inner, 0, roofY, 0, uW, uD, design==='inn'?2.82:design==='library'?2.37:design==='bakery'?2.56:design==='smithy'?1.92:2.16, roofKey, 'halfTimber', design === 'inn' || design === 'library');

    // Chamfered Stone Chimney with Interlocking Corner Quoins, Stepped Crown & Clay Chimney Pot!
    const chX = fw * 0.29, chZ = -fd * 0.18, chTop = roofY + 2.75;
    bevelBox(T, m, inner, 'cobbleWall', chX, roofY + 1.15, chZ, 0.80, 2.75, 0.80, 0.065);
    addStoneQuoins(T, m, inner, chX, roofY + 0.65, chTop - 0.22, chZ, 0.80, 0.80, 0.34, 0.04);
    bevelBox(T, m, inner, 'dressedStone', chX, chTop - 0.12, chZ, 1.00, 0.22, 1.00, 0.055);
    bevelBox(T,m,inner,'dressedDark',chX,chTop-.287,chZ,.907,.127,.907,.03);
    const pot = new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 0.36, 8), m.forgeBrick);
    pot.position.set(chX, chTop + 0.14, chZ); inner.add(pot);
    const cs = Math.cos(rotY), sn = Math.sin(rotY);
    arcade(T,m,inner,chX,chTop+.30,chZ,.206,.206,.091,8,.08,true)
    const chimney = [chX * cs + chZ * sn, chTop + 0.32, -chX * sn + chZ * cs];

    // BESPOKE ENTRANCE & STORYTELLING FEATURES PER BUILDING (ZERO STRIPED FABRIC AWNINGS!)
    const frontZ = fd * 0.5 - 0.08;
    // Recessed Arched Oak Front Door with Chamfered Dressed Stone Surround & Entry Stoop Steps!
    bevelBox(T, m, inner, 'dressedStone', -0.78, 1.05, frontZ + 0.04, 0.26, 2.1, 0.22, 0.04);
    bevelBox(T, m, inner, 'dressedStone', 0.78, 1.05, frontZ + 0.04, 0.26, 2.1, 0.22, 0.04);
    bevelBox(T, m, inner, 'darkOak', 0, 2.12, frontZ + 0.08, 1.88, 0.20, 0.28, 0.035);
    bevelBox(T, m, inner, 'dressedStone', 0, 0.12, frontZ + 0.32, 1.75, 0.24, 0.58, 0.045);
    const door = new T.Mesh(new T.PlaneGeometry(1.36, 1.797), m.oakDoor);
    door.position.set(0, 1.126, frontZ + 0.02); inner.add(door);
    bevelBox(T,m,inner,'dressedDark',0,.186,frontZ+.036,1.43,.145,.296,.02);

    if (design === 'bakery') {
      // TIỆM BÁNH CỐI XAY: Timber-Bracketed Stone Stoop, Bread Sign, Stacked Firewood & Side Brick Bake-Oven!
      addHangingSign(T, m, inner, 'signBread', 1.38, 1.92, frontZ + 0.05);
      // Stacked oak firewood pile beside front stoop!
      for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) {
        const log = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.56, 6), m.oak);
        log.rotation.x = Math.PI / 2;
        log.position.set(-1.52 + k * 0.17 + row * 0.08, 0.14 + row * 0.14, frontZ + 0.34); inner.add(log);
      }
      // Outdoor Stone Bread-Oven Dome jutting out on West side!
      scaledBox(T, m, inner, 'forgeBrick', -fw * 0.5 - 0.36, 0.95, -0.35, 0.85, 1.35, 1.25, 2.0, 2.0);
      const ovenFire = new T.Mesh(new T.PlaneGeometry(0.56, 0.45), m.forgeFire);
      ovenFire.rotation.y = -Math.PI / 2; ovenFire.position.set(-fw * 0.5 - 0.80, 0.95, -0.35); inner.add(ovenFire);
      // Warm glowing windows with shutters + flower boxes (NO fabric awning blocking them!)
      for (const sx of [-1.48, 1.48]) addWindowWithBox(T, m, inner, sx, 1.38, frontZ + 0.04, 0.96, 1.02, 0);
    } else if (design === 'smithy') {
      // XƯỞNG RÈN TRUNG CỔ: Open Timber-Beamed Slate Shingle Forge Shelter + Glowing Stone Furnace + Anvil + Trough!
      addHangingSign(T, m, inner, 'signSmith', -1.55, 2.02, frontZ + 0.05);
      // Sturdy timber lean-to roof (slate shingles, NOT striped café canvas!) on East half of front
      const shW = 2.45, shX = 1.05;
      const shRoof = scaledBox(T,m,inner,'slateRoof',0,0,0,shW,.15,1.65);
      shRoof.position.set(shX, 2.28, frontZ + 0.72); shRoof.rotation.x = 0.28; shRoof.castShadow = true; inner.add(shRoof);
      scaledBox(T, m, inner, 'darkOak', shX - shW * 0.45, 1.08, frontZ + 1.42, 0.15, 2.15, 0.15);
      scaledBox(T, m, inner, 'darkOak', shX + shW * 0.45, 1.08, frontZ + 1.42, 0.15, 2.15, 0.15);
      // Glowing Red-Hot Stone Forge Hearth right under the timber shelter!
      scaledBox(T, m, inner, 'cobbleWall', shX + 0.42, 0.62, frontZ + 0.58, 1.05, 1.24, 0.88, 2.0, 2.0);
      const embers = new T.Mesh(new T.PlaneGeometry(0.76, 0.56), m.forgeFire);
      embers.position.set(shX + 0.42, 0.84, frontZ + 1.04); inner.add(embers);
      lights.push([(shX + 0.42) * cs + (frontZ + 1.15) * sn, 0.95, -(shX + 0.42) * sn + (frontZ + 1.15) * cs]);
      sparks.push([(shX + 0.42) * cs + (frontZ + 0.85) * sn, 1.25, -(shX + 0.42) * sn + (frontZ + 0.85) * cs]);
      // The working anvil is now at the smith's station outside the canopy.
      // Keep the quenching trough under the shelter.
      scaledBox(T, m, inner, 'darkOak', shX - 1.45, 0.28, frontZ + 0.72, 0.75, 0.46, 0.48);
      scaledBox(T, m, inner, 'waterBlue', shX - 1.45, 0.48, frontZ + 0.72, 0.62, 0.08, 0.36);
      addWindowWithBox(T, m, inner, -1.48, 1.38, frontZ + 0.04, 0.96, 1.02, 0);
    } else if (design === 'inn') {
      // QUÁN TRỌ RỒNG TRẮNG: Jetted Upper Oak Balcony + Hanging Mug Sign + Royal Dragon Banner + Outdoor Tavern Bench!
      addHangingSign(T, m, inner, 'signInn', 1.45, 2.15, frontZ + 0.05);
      // Timber balcony deck jutting out on upper story
      scaledBox(T, m, inner, 'oak', 0, gH + 0.26, uD * 0.5 + 0.48, 2.8, 0.16, 0.96);
      scaledBox(T, m, inner, 'darkOak', 0, gH + 0.92, uD * 0.5 + 0.92, 2.8, 0.10, 0.10);
      for (let bx = -1.3; bx <= 1.35; bx += 0.65) scaledBox(T, m, inner, 'darkOak', bx, gH + 0.62, uD * 0.5 + 0.92, 0.10, 0.68, 0.10);
      const bn = new T.Mesh(new T.PlaneGeometry(0.76, 1.65), m.dragonBanner);
      bn.position.set(-fw * 0.36, gH + 1.25, uD * 0.5 + 0.10); inner.add(bn);
      for (const sx of [-1.45, 1.45]) addWindowWithBox(T, m, inner, sx, 1.38, frontZ + 0.04, 0.94, 1.02, 0);
    } else if (design === 'library') {
      // THƯ VIỆN CỔ: Medieval Oriel Bay Window with Pointed Roof + Hanging Book Sign + Dragon Banner!
      addHangingSign(T, m, inner, 'signBook', -1.45, 2.15, frontZ + 0.05);
      // Protruding Timber-Framed Oriel Bay Window on 2nd story!
      scaledBox(T, m, inner, 'darkOak', 0, gH + 0.48, uD * 0.5 + 0.34, 1.75, 0.24, 0.72);
      scaledBox(T, m, inner, 'halfTimber', 0, gH + 1.32, uD * 0.5 + 0.34, 1.68, 1.45, 0.68, 2.2, 2.2);
      const bw = new T.Mesh(new T.PlaneGeometry(1.18, 1.08), m.glass);
      bw.position.set(0, gH + 1.34, uD * 0.5 + 0.70); inner.add(bw);
      buildSpireRoof(T, m, inner, 0, gH + 2.04, uD * 0.5 + 0.34, 1.9, 1.0, 0.92, 'slateRoof');
      const bn = new T.Mesh(new T.PlaneGeometry(0.76, 1.65), m.dragonBanner);
      bn.position.set(fw * 0.36, gH + 1.25, uD * 0.5 + 0.10); inner.add(bn);
      for (const sx of [-1.45, 1.45]) addWindowWithBox(T, m, inner, sx, 1.38, frontZ + 0.04, 0.94, 1.02, 0);
    } else {
      for (const sx of [-1.42, 1.42]) if (Math.abs(sx) < fw * 0.40) addWindowWithBox(T, m, inner, sx, 1.35, frontZ + 0.04, 0.94, 1.02, 0);
    }

    // Upper Story Glowing Windows + Side Windows + Trailing Ivy!
    if (design !== 'library') addWindowWithBox(T, m, inner, 0, gH + 0.22 + uH * 0.52, uD * 0.5 + 0.04, 1.26, 1.08, 0);
    for (const side of [-1, 1]) {
      addWindowWithBox(T, m, inner, side * (uW * 0.5 + 0.04), gH + 0.22 + uH * 0.50, 0, 1.05, 1.0, side * Math.PI / 2);
      const iv = new T.Mesh(new T.PlaneGeometry(1.7, 2.4), m.ivy);
      iv.rotation.y = side * Math.PI / 2;
      iv.position.set(side * (fw * 0.5 + 0.06), 1.45, -fd * 0.16); inner.add(iv);
    }
    workshop(inner,design,fw,fd);
    const ivFront = new T.Mesh(new T.PlaneGeometry(1.85, 1.75), m.ivy);
    ivFront.position.set(fw * (design==="smithy"?-.341:.315), roofY - 0.32, uD * 0.5 + 0.10); inner.add(ivFront);

    // Warm Wrought-Iron Wall Sconces flanking the stone door frame
    const lLocal = [];
    // Clear the tiles over the bakery's serving window.
    if(design==='bakery')wallLantern(T,m,inner,lLocal,-.665,1.88,frontZ+.26)
    else wallLantern(T, m, inner, lLocal, -1.04, 2.02, frontZ + 0.26);
    wallLantern(T, m, inner, lLocal, 1.04, 2.02, frontZ + 0.26);
    for (const [lx, ly, lz] of lLocal) lights.push([lx * cs + lz * sn, ly, -lx * sn + lz * cs]);
    return { group: g, lights, chimney, sparks };
  }

  return { surfaces, makeCitadelCathedral, makeGatehouse, makeClockTower, makeWatchPavilion, makeMedievalCottage, scaledBox, bevelBox, addStoneQuoins, arcade };
})();
