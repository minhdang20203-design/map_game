// Bach Ngoc Kinh · Hand-Painted 48px/m Pixel-Art Props, Crops, Scarecrow, Grass & Cart Textures.
// ZERO untextured Roblox primitives — every farm crop, cart wheel, hay bale, scarecrow matches Hero pixel craft!
const pixelProps = (() => {
  let seed = 44219;
  const rnd = n => { seed = (1664525 * seed + 1013904223) >>> 0; return Math.floor(seed * n / 4294967296); };
  const pick = a => a[rnd(a.length)];

  function makeCanvas(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
    const p = (x, y, bw, bh, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); };
    const dot = (x, y, col) => p(x, y, 1, 1, col);
    const line = (x1, y1, x2, y2, col) => {
      const L = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
      for (let i = 0; i <= L; i++) dot(x1 + (x2 - x1) * i / L, y1 + (y2 - y1) * i / L, col);
    };
    fn(p, dot, line, ctx);
    return c;
  }

  function spriteMat(T, canvas, alpha = 0.48) {
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.magFilter = T.NearestFilter;
    t.minFilter = T.NearestMipmapLinearFilter;
    return new T.MeshLambertMaterial({ map: t, side: T.DoubleSide, alphaTest: alpha, shadowSide: T.DoubleSide });
  }

  function tileMat(T, canvas) {
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.NearestFilter;
    t.minFilter = T.NearestMipmapLinearFilter;
    return new T.MeshLambertMaterial({ map: t, side: T.DoubleSide });
  }

  function buildAll(T) {
    const out = {};

    // 1. Hand-Painted Golden Wheat Sheaf Sprite (48x56 — drooping curved golden stalks & base blades!)
    out.wheat = spriteMat(T, makeCanvas(48, 56, (p, d, line) => {
      const stalks = [
        [24, 54, 10, 14], [22, 54, 15, 9], [24, 54, 21, 7],
        [25, 54, 27, 7], [26, 54, 33, 10], [25, 54, 38, 15],
        [23, 54, 18, 18], [26, 54, 30, 17]
      ];
      // Deep green base shoot blades
      for (let i = 0; i < 9; i++) {
        const bx = 18 + i * 1.5, tipX = 11 + i * 3.2, tipY = 36 + (i % 3) * 3;
        line(bx, 54, tipX, tipY, i % 2 ? '#3e5e28' : '#587c32');
        line(bx + 1, 54, tipX + 1, tipY + 1, '#29401d');
      }
      // Graceful curved golden wheat stems + plump textured ears
      for (const [x0, y0, x1, y1] of stalks) {
        const mx = (x0 + x1) * 0.5 + (x1 < 24 ? -2 : 2), my = (y0 + y1) * 0.5 + 3;
        line(x0, y0, mx, my, '#7d5b20'); line(x0 + 1, y0, mx + 1, my, '#b88c34');
        line(mx, my, x1, y1 + 8, '#a67a2a'); line(mx + 1, my, x1 + 1, y1 + 8, '#d9af48');
        // Drooping plump wheat grain ear with dark outline & bright golden kernels
        const dir = x1 < 24 ? -1 : 1;
        for (let k = 0; k < 5; k++) {
          const ex = x1 + dir * k * 0.6, ey = y1 + k * 2.1;
          p(ex - 2, ey, 5, 3, '#5c3c16');
          p(ex - 1, ey, 3, 2, k < 2 ? '#ffe588' : '#ebb948');
          d(ex - 1, ey, '#fff6c2');
        }
        // Fine whisker awns
        line(x1, y1, x1 + dir * 3, y1 - 4, '#d9b559');
      }
      // Hemp binding tie near lower middle
      p(18, 42, 12, 3, '#54351c'); p(19, 43, 10, 1, '#9c6e38');
    }));

    // 2. Hand-Painted Ribbed Medieval Pumpkin & Curled Vine Leaves (48x38)
    out.pumpkin = spriteMat(T, makeCanvas(48, 38, (p, d, line) => {
      // Broad dark-emerald pumpkin leaves spread beneath
      for (const [lx, ly, rw, rh] of [[10, 29, 10, 6], [36, 29, 10, 6], [23, 32, 14, 5]]) {
        p(lx - rw / 2, ly - rh / 2, rw, rh, '#233b1d');
        p(lx - rw / 2 + 1, ly - rh / 2 + 1, rw - 2, rh - 2, '#416b2b');
        p(lx - rw / 2 + 2, ly - rh / 2 + 1, rw - 4, 2, '#69943c');
      }
      // Curling vine tendril
      line(34, 28, 41, 23, '#3c6128'); line(41, 23, 44, 26, '#5c8534');
      // Plump ribbed orange pumpkin silhouette (dark outline + 5 shaded vertical ribs!)
      const drawRib = (cx, cy, rx, ry, base, lit, sh) => {
        for (let y = -ry; y <= ry; y++) {
          const dx = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)));
          p(cx - dx - 1, cy + y, dx * 2 + 2, 1, '#3d1c14');
          p(cx - dx, cy + y, dx * 2, 1, y > ry * 0.45 ? sh : base);
          if (y < 0 && dx > 2) p(cx - dx + 1, cy + y, Math.max(1, dx - 1), 1, lit);
        }
      };
      drawRib(16, 23, 7, 10, '#c24e19', '#df6b26', '#7a2b12');
      drawRib(32, 23, 7, 10, '#b54517', '#d46022', '#702611');
      drawRib(20, 23, 7, 11, '#d95e1e', '#f48530', '#8f3514');
      drawRib(28, 23, 7, 11, '#cc541b', '#ea782b', '#822f13');
      drawRib(24, 24, 6, 11, '#e86f24', '#ffa444', '#9c3d16');
      // Crisp specular pixel highlight on top-left rib
      p(19, 15, 3, 2, '#ffc96e'); d(20, 14, '#ffe9a8');
      // Gnarled curved green stem
      p(22, 9, 4, 6, '#273e1c'); p(23, 9, 2, 5, '#598234');
      p(24, 7, 4, 3, '#273e1c'); p(25, 8, 2, 1, '#7ba348');
    }));

    // 3. Hand-Painted Layered Leafy Cabbage Rosette (46x34)
    out.cabbage = spriteMat(T, makeCanvas(46, 34, (p, d) => {
      const leaf = (cx, cy, rx, ry, outC, midC, hiC) => {
        for (let y = -ry; y <= ry; y++) {
          const dx = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)));
          p(cx - dx - 1, cy + y, dx * 2 + 2, 1, outC);
          p(cx - dx, cy + y, dx * 2, 1, midC);
          if (y < -1 && dx > 2) p(cx - dx + 1, cy + y, dx + 1, 1, hiC);
        }
      };
      leaf(12, 23, 10, 7, '#1b311b', '#325929', '#4f7f38');
      leaf(34, 23, 10, 7, '#1b311b', '#2d5227', '#487634');
      leaf(23, 25, 13, 7, '#182c19', '#3b682e', '#5d8e3e');
      leaf(18, 19, 9, 8, '#1e381e', '#4d7f36', '#7bb04c');
      leaf(28, 19, 9, 8, '#1e381e', '#457532', '#6ea345');
      leaf(23, 17, 8, 7, '#284a26', '#6da344', '#a6d16b');
      leaf(22, 15, 4, 4, '#4e7d34', '#94c45d', '#cbe88e');
      d(21, 14, '#e6f7b5');
    }));

    // 4. Hand-Painted Medieval RPG Scarecrow Sprite (64x84 — ZERO Roblox cubes!)
    out.scarecrow = spriteMat(T, makeCanvas(64, 84, (p, d, line) => {
      // Weathered wooden post & cross-bar
      p(29, 26, 6, 57, '#291717'); p(30, 27, 4, 55, '#6b4228'); p(30, 27, 1, 55, '#96633d');
      p(8, 39, 48, 5, '#291717'); p(9, 40, 46, 3, '#75492c'); p(9, 40, 46, 1, '#a16e42');
      // Straw tufts sticking out of sleeve cuffs & hem!
      for (const sx of [6, 52]) for (let k = 0; k < 5; k++) {
        line(sx + 3, 41, sx + (sx < 32 ? -5 : 9), 38 + k * 2.2, k % 2 ? '#e6bc54' : '#b8882e');
      }
      for (let k = 0; k < 8; k++) line(22 + k * 2.8, 63, 20 + k * 3.2, 69 + (k % 2) * 2, k % 2 ? '#e6bc54' : '#b5842c');
      // Patched medieval sage-green tunic & draped sleeves
      p(12, 36, 40, 10, '#222b1e'); p(13, 37, 38, 8, '#4a663b'); p(14, 37, 36, 3, '#67884e');
      p(21, 36, 22, 28, '#222b1e'); p(22, 37, 20, 26, '#486339'); p(23, 38, 10, 24, '#5e7e47');
      // Stitched burlap patch & rope waist belt!
      p(31, 47, 8, 8, '#362218'); p(32, 48, 6, 6, '#b0844c'); d(33, 49, '#d6ac6b');
      p(21, 55, 22, 4, '#362115'); p(22, 56, 20, 2, '#c99b4d');
      // Burlap sack head with cute stitched eyes & red neckerchief
      p(24, 34, 16, 4, '#5e1d1c'); p(25, 35, 14, 2, '#b5392d');
      for (let y = -8; y <= 8; y++) {
        const dx = Math.round(9 * Math.sqrt(Math.max(0, 1 - (y / 8.5) ** 2)));
        p(32 - dx - 1, 26 + y, dx * 2 + 2, 1, '#362118');
        p(32 - dx, 26 + y, dx * 2, 1, y > 3 ? '#b5884a' : '#dbb26e');
        if (y < 0 && dx > 2) p(32 - dx + 1, 26 + y, dx, 1, '#f0cc86');
      }
      p(28, 25, 2, 2, '#2b1814'); p(34, 25, 2, 2, '#2b1814');
      line(29, 30, 35, 30, '#4a2b1d'); d(30, 29, '#4a2b1d'); d(34, 29, '#4a2b1d');
      // Wide floppy pointed medieval straw/felt farmer hat!
      p(14, 17, 36, 5, '#2b1915'); p(15, 18, 34, 3, '#6e452b'); p(16, 18, 20, 1, '#99663e');
      for (let y = 0; y < 13; y++) {
        const hw = Math.round(3 + y * 0.82);
        const shift = y < 5 ? -2 : 0;
        p(32 + shift - hw - 1, 5 + y, hw * 2 + 2, 1, '#2b1915');
        p(32 + shift - hw, 5 + y, hw * 2, 1, '#633d27');
        p(32 + shift - hw + 1, 5 + y, Math.max(1, hw - 1), 1, '#8c5a37');
      }
      p(21, 16, 22, 2, '#a8362a'); // Red hat ribbon
    }));

    // Bank plants are supplied by foliage.js alongside the gardens.
    // 7. Textured Golden Woven Hay Bale (64x64) & Rich Tilled Loam Farm Soil (64x64) & Spoked Cart Wheel (48x48)
    out.hayBale = tileMat(T, makeCanvas(64, 64, (p) => {
      p(0, 0, 64, 64, '#b8892e');
      for (let i = 0; i < 420; i++) {
        p(rnd(64), rnd(64), 4 + rnd(10), 1 + rnd(2), pick(['#d6a842', '#e8c45e', '#996d24', '#c99836', '#f2d878', '#7d551c']));
      }
      // Two dark hemp twine binding cords wrapped around bale
      for (const x of [16, 46]) { p(x, 0, 3, 64, '#472c18'); p(x + 1, 0, 1, 64, '#7a522c'); }
      p(0, 0, 64, 2, '#f5de86'); p(0, 62, 64, 2, '#6e4918');
    }));

    out.soilBed = tileMat(T, makeCanvas(64, 64, (p) => {
      p(0, 0, 64, 64, '#3d271c');
      for (let x = 0; x < 64; x += 8) {
        p(x, 0, 2, 64, '#291913'); p(x + 2, 0, 4, 64, '#543726'); p(x + 6, 0, 2, 64, '#694730');
      }
      for (let i = 0; i < 240; i++) p(rnd(64), rnd(64), 2, 1 + rnd(2), pick(['#2b1a14', '#63432e', '#78563c', '#452c1f']));
    }));

    out.cartWheel = spriteMat(T, makeCanvas(48, 48, (p, d, line) => {
      for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
        const r = Math.hypot(x - 23.5, y - 23.5);
        if (r <= 23 && r >= 18.2) p(x, y, 1, 1, r > 21.4 ? '#2d262e' : r > 20 ? '#5c5460' : '#73462a');
        else if (r < 5.5) p(x, y, 1, 1, r > 3.5 ? '#362d36' : '#8c5a35');
      }
      for (let i = 0; i < 8; i++) {
        const ang = i * Math.PI / 4;
        const x1 = 23.5 + Math.cos(ang) * 4, y1 = 23.5 + Math.sin(ang) * 4;
        const x2 = 23.5 + Math.cos(ang) * 19, y2 = 23.5 + Math.sin(ang) * 19;
        line(x1, y1, x2, y2, '#4a2b1d'); line(x1 + 1, y1, x2 + 1, y2, '#8c5a35');
      }
    }), 0.45);

    out.sack = tileMat(T, makeCanvas(48, 48, (p) => {
      p(0, 0, 48, 48, '#b89c72');
      for (let i = 0; i < 260; i++) p(rnd(48), rnd(48), 2 + rnd(4), 1, pick(['#cfb58a', '#9e825b', '#d9c298', '#856b48']));
      p(0, 8, 48, 3, '#5c3c22'); p(0, 9, 48, 1, '#94683b');
    }));

    return out;
  }

  return { buildAll };
})();
