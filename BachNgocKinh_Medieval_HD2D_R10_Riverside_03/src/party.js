// Bach Ngoc Kinh · Medieval Citadel · 8-Direction Playable Party (Dragon Maiden & Luna Maiden).
const HEROES = [
  { id: 'dragon', name: 'Bạch Long Tiên Tử', title: 'Dragon Maiden', footY: 117 },
  { id: 'luna',   name: 'Nguyệt Hoa Tiên Tử', title: 'Luna Maiden',   footY: 117 }
];
let partyOrder = [0, 1];
const heroImages = new Map(), heroTex = new Map();

function loadHero(id) {
  const img = new Image();
  heroImages.set(id, img);
  return new Promise((ok, no) => {
    img.onload = () => {
      const t = new T.CanvasTexture(img);
      t.colorSpace = T.SRGBColorSpace;
      t.magFilter = T.NearestFilter;
      t.minFilter = T.NearestFilter;
      t.generateMipmaps = false;
      t.repeat.set(0.125, 0.125);
      heroTex.set(id, t);
      ok(img);
    };
    img.onerror = () => no(Error('Failed loading sprite ' + id));
    img.src = heroSpriteData[id];
  });
}
const heroesReady = Promise.all(HEROES.map(h => loadHero(h.id)));

function makeContactShadow(x,z,y){
  const shade = board(new T.MeshBasicMaterial({ color: 0x1a1019, map: haze, transparent: true, opacity: 0.85, depthWrite: false }), x, y + 0.038, z, 1.38, 0.72, 0, scene);
  shade.rotation.x = -PI / 2; shade.castShadow = false;
  return shade;
}

// The opaque sprite marks only the pixels it actually occupies. A second,
// main-camera-only pass blends the very same UVs behind scenery, never over
// another visible character, and never changes the depth written by the world.
const OCCLUDED_ALPHA=.6, ACTOR_CUTOFF=.45, FADE_LAYER=3
cam.layers.enable(FADE_LAYER)
function markSpritePixels(o){
  o.renderOrder=10
  Object.assign(o.material,{stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp})
}
function makeHeroActor(x, z, y) {
  const matMain = new T.MeshBasicMaterial({ alphaTest: ACTOR_CUTOFF, side: T.DoubleSide });
  const man = board(matMain, x, y, z, 1, 1, 0, scene);
  man.castShadow = false; man.receiveShadow = false;
  const shade = makeContactShadow(x,z,y);
  markSpritePixels(man)
  const ghost=board(new T.MeshBasicMaterial({
    transparent:true,opacity:OCCLUDED_ALPHA,alphaTest:ACTOR_CUTOFF*OCCLUDED_ALPHA,
    depthWrite:false,depthFunc:T.GreaterDepth,side:T.DoubleSide,forceSinglePass:true,
    stencilWrite:true,stencilFunc:T.EqualStencilFunc,stencilRef:0,stencilZPass:T.IncrementStencilOp
  }),x,y,z,1,1,0,scene)
  // One-texel pale rim, so the hidden body reads against foliage, plaster and stone alike.
  ghost.material.onBeforeCompile=q=>{
    q.fragmentShader=q.fragmentShader.replace('#include <alphatest_fragment>',`
      vec2 px=vec2(1./1024.);
      float body=texture2D(map,vMapUv).a;
      float near=max(max(texture2D(map,vMapUv+vec2(px.x,0.)).a,texture2D(map,vMapUv-vec2(px.x,0.)).a),max(texture2D(map,vMapUv+vec2(0.,px.y)).a,texture2D(map,vMapUv-vec2(0.,px.y)).a));
      if(body<.45&&near>=.45)diffuseColor=vec4(vec3(1.,.95,.80)*diffuse.g*1.2,.5);
      #include <alphatest_fragment>`)
  }
  ghost.layers.set(FADE_LAYER)
  ghost.castShadow=ghost.receiveShadow=false;
  const aura = new T.Mesh(new T.RingGeometry(0.45, 0.95, 24), new T.MeshBasicMaterial({ color: 0xffe69c, transparent: true, opacity: 0, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
  aura.rotation.x = -PI / 2; scene.add(aura);
  return { x, z, y, dir: 0, man, shade, ghost, aura, f: 0, pace: 0, speed: 0, jumpT: -1, auraT: -1 };
}

const lead = makeHeroActor(0, 3.0, 1.02);
const partner = makeHeroActor(-1.65, 3.0, 0.92);
const partyActors = [lead, partner];

function updatePortraits() {
  for (let slot = 0; slot < 2; slot++) {
    const cv = document.getElementById('port' + slot);
    const img = heroImages.get(HEROES[partyOrder[slot]].id);
    if (!cv || !img || !img.complete) continue;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(img, 24, 8, 80, 80, 0, 0, cv.width, cv.height);
  }
  const el = document.getElementById('leaderName');
  if (el) el.textContent = HEROES[partyOrder[0]].name;
}

function swapPartyLeader() {
  partyOrder = [partyOrder[1], partyOrder[0]];
  updatePortraits();
  triggerAura();
}
function triggerJump() {
  if (lead.jumpT < 0) lead.jumpT = 0;
  setTimeout(() => { if (partner.jumpT < 0) partner.jumpT = 0; }, 110);
}
function triggerAura() { lead.auraT = 0; partner.auraT = 0; }

const SPRITE_METRES = 2.12;
function poseTownSprite(a,frame,footY,liftY=0,breath=0,value=1,shadowScale=1) {
    const {orientation,up,dusk,night}=frame;
    const spriteSize = SPRITE_METRES;
    const footOffset = (footY / 128 - 0.5) * spriteSize;

    const lvl = ground(W, a.x, a.z, a.y), floor = lvl?.floor;
    const slope = floor && floor.axis ? (floor.end - floor.y) / (floor.axis === 'x' ? floor.X - floor.x : floor.Z - floor.z) : 0;

    a.man.visible = a.shade.visible = true;
    if(a.ghost)a.ghost.visible=true;
    a.man.position.set(a.x, a.y + 0.02 + liftY, a.z).addScaledVector(up, footOffset);
    a.man.rotation.copy(orientation);
    a.man.scale.set(spriteSize, spriteSize * (1 + breath), 1);

    let lamp = 0;
    for (const { light } of localLamps) lamp += light.intensity * Math.max(0, 1 - Math.hypot(light.position.x - a.x, light.position.y - a.y - 1, light.position.z - a.z) / 6) ** 2;
    const lit = value * (0.753 - dusk * 0.12 - night * 0.40 + Math.min(0.26, lamp * 0.10) * Math.max(dusk * 0.4, night));
    a.man.material.color.setRGB(
      lit * (1.0 + dusk * 0.06 - night * 0.08),
      lit * (0.96 - dusk * 0.05 + night * 0.02),
      lit * (0.92 - dusk * 0.08 + night * 0.22)
    );

    a.shade.position.set(a.x, a.y + (floor?.type === 'stairs' ? 0.09 : 0.036), a.z);
    a.shade.rotation.set(-PI / 2 - (floor?.axis === 'z' ? Math.atan(slope) : 0), 0, floor?.axis === 'x' ? Math.atan(slope) : 0, 'ZXY');
    const shScale = 1.0 - liftY * 0.35;
    a.shade.scale.set(1.32 * shScale * shadowScale, 0.68 * shScale * shadowScale, 1);
    a.shade.material.opacity = 0.84 * shScale;
}

function spriteFrame(moodVal,aerial) {
  const yaw = Math.atan2(cam.matrixWorld.elements[8], cam.matrixWorld.elements[10]);
  const tilt = -0.22 - 0.64 * aerial;
  const orientation = new T.Euler(tilt, yaw, 0, 'YXZ');
  const up = new V(0, 1, 0).applyEuler(orientation);
  const dusk = moodVal <= 1 ? moodVal : Math.max(0, 2 - moodVal);
  const night = moodVal <= 1 ? 0 : moodVal - 1;

  return {orientation,up,dusk,night};
}

function animateParty(t, dt, moodVal, aerial) {
  const frame=spriteFrame(moodVal,aerial);
  for (let slot = 0; slot < 2; slot++) {
    const a = partyActors[slot];
    const hero = HEROES[partyOrder[slot]];
    const baseTex = heroTex.get(hero.id);
    if (!baseTex) { a.man.visible = a.shade.visible = a.ghost.visible = false; continue; }

    if (!a.man.material.map || a.man.material.map.userData.heroId !== hero.id) {
      const tSlot = baseTex.clone();
      tSlot.needsUpdate = true;
      tSlot.userData.heroId = hero.id;
      a.man.material.map = tSlot;
      a.ghost.material.map = tSlot;
      a.man.material.needsUpdate = true;
      a.ghost.material.needsUpdate = true;
    }
    const atlas = a.man.material.map;
    const frameCol = a.f ? (Math.floor(a.pace * (a.speed > 4.6 ? 2.55 : 2.15)) % 8) : 0;
    const row = a.dir & 7;
    atlas.repeat.set(0.125, 0.125);
    atlas.offset.set(frameCol * 0.125, 1.0 - (row + 1) * 0.125);

    let liftY = 0;
    if (a.jumpT >= 0) {
      a.jumpT += dt * 2.55;
      if (a.jumpT >= 1) a.jumpT = -1;
      else liftY = Math.sin(a.jumpT * PI) * 0.92;
    }
    const breath = a.f ? 0 : Math.sin(t * 2.6 + slot * 1.4) * 0.014;
    poseTownSprite(a,frame,hero.footY,liftY,breath);

    a.ghost.material.color.copy(a.man.material.color)
    a.ghost.position.copy(a.man.position);
    a.ghost.quaternion.copy(a.man.quaternion);
    a.ghost.scale.copy(a.man.scale);
    // Closest first so the two silhouettes don't double in narrow passages.
    a.ghost.renderOrder=100+a.man.position.distanceToSquared(cam.position);

    if (a.auraT >= 0) {
      a.auraT += dt * 1.45;
      if (a.auraT >= 1) { a.auraT = -1; a.aura.material.opacity = 0; }
      else {
        a.aura.position.set(a.x, a.y + 0.10 + a.auraT * 0.55, a.z);
        a.aura.scale.setScalar(0.55 + a.auraT * 2.1);
        a.aura.material.opacity = Math.sin(a.auraT * PI) * 0.78;
      }
    }
  }
}
