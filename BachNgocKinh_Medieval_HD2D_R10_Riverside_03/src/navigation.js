// Bach Ngoc Kinh · Medieval Citadel · Auto-generated 0.5m A* Navigation, Companion AI & Camera.
const $ = id => document.getElementById(id), keySet = new Set(), raycast = new T.Raycaster(), hint = $('hint');
const here = (x, z, y) => ({ x, z, y }), coords = a => here(...a), len = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

let p = stand(W, 0, 3.0, 1.02), historyTrail = [], path = [], auto = false, elapsed = 0;
let mood = 0, moodGoal = 0, zoom = 1, zoomGoal = 1, overview = false, over = 0, hidden = false;
let stick = [0, 0], finger = null, still = 0, last = 0, focusIdx = 0;
const pivot = new V(p.x, p.y, p.z);

const navNodes = new Map();
function buildNavGraph() {
  const start = { i: Math.round(p.x * 2), j: Math.round(p.z * 2), y: p.y };
  const key = (i, j) => j * 256 + i;
  const open = [{ ...start, id: key(start.i, start.j), x: start.i * 0.5, z: start.j * 0.5, links: [] }];
  navNodes.set(open[0].id, open[0]);
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (let idx = 0; idx < open.length; idx++) {
    const a = open[idx];
    for (const [di, dj] of dirs) {
      const ni = a.i + di, nj = a.j + dj;
      if (ni < -48 || ni > 48 || nj < -52 || nj > 40) continue;
      const nx = ni * 0.5, nz = nj * 0.5;
      const mid = stand(W, (a.x + nx) * 0.5, (a.z + nz) * 0.5, a.y);
      if (!mid) continue;
      const g = stand(W, nx, nz, mid.y);
      if (!g || Math.abs(g.y - a.y) > 0.34) continue;
      const nid = key(ni, nj);
      let nb = navNodes.get(nid);
      if (!nb) {
        nb = { i: ni, j: nj, id: nid, x: nx, z: nz, y: g.y, links: [] };
        navNodes.set(nid, nb);
        open.push(nb);
      }
      if (!a.links.includes(nb)) a.links.push(nb);
    }
  }
}
buildNavGraph();

function traversable(a, b) {
  const m = Math.max(1, Math.ceil(len(a, b) / 0.12));
  let g = a;
  for (let k = 1; k <= m; k++) {
    g = stand(W, mix(a.x, b.x, k / m), mix(a.z, b.z, k / m), g.y);
    if (!g) return false;
  }
  return Math.abs(g.y - b.y) < 0.25;
}

function nearestNode(a) {
  let best = null, d = Infinity;
  const i0 = Math.round(a.x * 2), j0 = Math.round(a.z * 2);
  for (let x = i0 - 3; x <= i0 + 3; x++) for (let z = j0 - 3; z <= j0 + 3; z++) {
    const g = navNodes.get(z * 256 + x);
    if (g && len(g, a) < d && Math.abs(g.y - a.y) < 0.65 && traversable(a, g)) { best = g; d = len(g, a); }
  }
  return best;
}

function navigate(target, from = p) {
  const goal = stand(W, target.x, target.z, target.y) || nearestNode(target);
  if (!goal) return [];
  if (traversable(from, goal)) return [goal];
  const src = nearestNode(from), end = nearestNode(goal);
  if (!src || !end) return [];
  const seen = new Map([[src.id, null]]), open = [src];
  for (let i = 0; i < open.length; i++) {
    const a = open[i];
    if (a === end) {
      const pts = [goal];
      for (let n = end; n; n = seen.get(n.id)) pts.unshift(n);
      const out = []; let cur = from;
      while (pts.length) {
        let j = pts.length - 1;
        if (j > 0 && !traversable(cur, pts[j])) {
          let hi = j; j = 0;
          while (hi - j > 1) {
            const mid = (j + hi) >> 1;
            if (traversable(cur, pts[mid])) j = mid; else hi = mid;
          }
        }
        cur = pts[j]; out.push(cur); pts.splice(0, j + 1);
      }
      return out;
    }
    for (const nb of a.links) if (!seen.has(nb.id)) { seen.set(nb.id, a); open.push(nb); }
  }
  return [];
}

function shape() {
  const w = innerWidth, h = innerHeight;
  cam.aspect = w / h;
  const pxRatio = Math.min(devicePixelRatio || 1, Math.sqrt((1920 * 1080) / (w * h)), 2.2);
  render.setPixelRatio(pxRatio); render.setSize(w, h, false);
  cam.far = 240; cam.updateProjectionMatrix();
}
shape(); window.addEventListener('resize', shape);

const labels = W.spots.map(([name], i) => {
  const b = document.createElement('button'); b.textContent = name;
  b.onclick = () => { warp(i); setMap(false); };
  $('pins').appendChild(b); return b;
});

const MOOD_LABELS = ['Ban Mai Nắng Vàng', 'Hoàng Hôn Đèn Lồng', 'Đêm Trăng Cổ Thành'];
function cycleMood() {
  moodGoal = (moodGoal + 1) % 3;
  townAudio.bell()
  $('time').setAttribute('aria-label', MOOD_LABELS[moodGoal] + ' (N)');
}
function quitHint() { if (hint && hint.style.opacity !== '0') hint.style.opacity = '0'; }
function stopTour() {
  path = []; auto = false;
  $('tourNote').style.display = 'none';
  $('tour').setAttribute('aria-pressed', 'false');
}

function followStart() {
  historyTrail = [here(p.x, p.z, p.y)];
  for (const sign of [-1, 1]) {
    const other = move(W, p, 1.65 * sign, 0);
    if (len(other, p) > 1.2) { historyTrail.push(other); break; }
  }
  if (historyTrail.length < 2) historyTrail.push(move(W, p, 0, 1.35));
  Object.assign(partner, historyTrail.at(-1), { f: 0, dir: 0 });
}
function warp(i) {
  speaking=null;travelStep=0;dustPuffs.length=0
  stopTour()
  resetCreatures()
  for(const a of people)a.active=a[residentPeriod(mood)]!=='home'
  p=stand(W,...W.spots[i].slice(1))
  followStart()
  Object.assign(lead, p, { f: 0, dir: 0 }); pivot.set(p.x, p.y, p.z);
  lastReflect = -10;
}
followStart();

function setMap(on) {
  if (on) { stopTour(); quitHint(); setClean(false); }
  overview = on;
  document.body.classList.toggle('mapping', on);
  $('pins').style.display = on ? 'block' : 'none';
  $('mapNote').style.display = on ? 'block' : 'none';
  $('atlas').setAttribute('aria-pressed', on);
}
function setClean(on) {
  if (on) quitHint();
  hidden = on; document.body.classList.toggle('clean', on);
}
function setTour() {
  if (auto) { stopTour(); return; }
  setMap(false); warp(0); auto = true; path = paths[0].slice(1).map(coords); quitHint();
  $('tourNote').style.display = 'block'; $('tour').setAttribute('aria-pressed', 'true');
}

$('tourNote').onclick = stopTour; $('tour').onclick = setTour;
$('atlas').onclick = () => setMap(!overview); $('time').onclick = cycleMood;
$('photo').onclick = () => setClean(true); $('exit').onclick = () => setClean(false);
$('company').onclick = swapPartyLeader; $('jumpBtn').onclick = triggerJump; $('auraBtn').onclick = triggerAura;

function setDir8(o, dx, dz) {
  if (Math.hypot(dx, dz) < 0.0002) return;
  o.dir = (8 + Math.round(Math.atan2(dx, dz) * 4 / PI)) % 8;
}
function stride(a, dx, dz, dt) {
  const d = Math.hypot(dx, dz);
  if (d < 0.0001) { a.f = 0; a.speed = 0; return; }
  if (!a.f) a.pace = 0;
  setDir8(a, dx, dz);
  a.speed = d / Math.max(0.001, dt);
  a.pace += d; a.f = 1;
}

function walkParty(old, dt) {
  const travelled = len(p, old), before = here(partner.x, partner.z, partner.y);
  if (travelled > 0.0001 && len(historyTrail[0], p) > 0.08) historyTrail.unshift(here(p.x, p.z, p.y));
  let left = 1.62, q = p;
  for (let i = 0; i < historyTrail.length; i++) {
    const b = historyTrail[i], d = len(b, q);
    if (d >= left) {
      const f = left / d; q = here(mix(q.x, b.x, f), mix(q.z, b.z, f), mix(q.y, b.y, f));
      historyTrail.length = i + 1; break;
    }
    left -= d; q = b;
  }
  let next = before;
  if (len(before, q) > 0.02 && (travelled > 0.0001 || len(before, p) > 1.85)) {
    const spd = Math.max(travelled * 1.15, dt * 4.5);
    const f = Math.min(1, spd / (len(before, q) || 1));
    next = move(W, before, (q.x - before.x) * f, (q.z - before.z) * f);
  }
  stride(lead, p.x - old.x, p.z - old.z, dt); Object.assign(lead, p);
  stride(partner, next.x - before.x, next.z - before.z, dt); Object.assign(partner, next);
}

const halo = new T.Mesh(new T.RingGeometry(0.32, 0.39, 28), new T.MeshBasicMaterial({ color: 0xffebb0, transparent: true, opacity: 0.85, side: T.DoubleSide }));
scene.add(halo); halo.rotation.x = -PI / 2; halo.visible = false;

function targetAt(x, y) {
  if(tapNeighbor(x,y))return
  raycast.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - 2 * y / innerHeight), cam);
  const hit = raycast.intersectObjects(footprints, false)[0];
  if (!hit) return;
  const q = new V();
  if (W.solids.some(b => b.kind !== 'lamp' && b.kind !== 'tree' && raycast.ray.intersectBox(new T.Box3(new V(b.x, b.y, b.z), new V(b.X, b.top, b.Z)), q) && q.distanceTo(cam.position) < hit.distance - 0.05)) return;
  stopTour(); path = navigate(hit.point);
  if (path.length) { quitHint(); const u = path.at(-1); halo.position.set(u.x, u.y + 0.07, u.z); }
}

const moveKeys = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 's', 'w', 'd'];
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (moveKeys.includes(k)) {
    e.preventDefault(); if (overview) setMap(false); if (auto || path.length) stopTour();
    keySet.add(k); quitHint();
  } else if (k === 'shift') keySet.add(k);
  else if (!e.repeat) {
    if (k === 'p' || k === 'tab') { e.preventDefault(); swapPartyLeader(); }
    if (k === 'c' || k === ' ') { e.preventDefault(); triggerJump(); }
    if (k === 'x') { e.preventDefault(); triggerAura(); }
    if (k === 'm') { e.preventDefault(); setMap(!overview); }
    if (k === 'n') cycleMood();
    if (k === 'e') { e.preventDefault();greet(speaking||closestNeighbor()) }
    if (k === 'v') townAudio.toggle()
    if (k === 't') setTour();
    if (k === 'h') setClean(!hidden);
    if (k === 'r') { warp(0); setMap(false); zoomGoal = 1; }
    if (k === 'escape') { speaking=null;stopTour(); setClean(false); setMap(false); }
    if (k === '=' || k === '+') zoomGoal = Math.max(0.70, zoomGoal - 0.1);
    if (k === '-') zoomGoal = Math.min(1.42, zoomGoal + 0.1);
  }
});
window.addEventListener('keyup', e => keySet.delete(e.key.toLowerCase()));
canvas.addEventListener('wheel', e => { e.preventDefault(); zoomGoal = clamp(zoomGoal + e.deltaY * 0.0008, 0.70, 1.45); }, { passive: false });

canvas.onpointerdown = e => {
  if (finger || e.button > 0) return;
  finger = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = e => {
  if (!finger || finger.id !== e.pointerId || overview) return;
  const dx = e.clientX - finger.x, dz = e.clientY - finger.y, L = Math.hypot(dx, dz), w = Math.min(L, 47);
  if (L < 7 && !finger.drag) return;
  if (!finger.drag) { stopTour(); quitHint(); finger.drag = true; }
  const s = $('stick'); s.style.display = 'block'; s.style.left = finger.x + 'px'; s.style.top = finger.y + 'px';
  const a = dx / (L || 1), b = dz / (L || 1);
  stick = [a * w / 47, b * w / 47];
  s.firstChild.style.transform = 'translate(' + a * w * 0.65 + 'px,' + b * w * 0.65 + 'px)';
};
function release(e) {
  if (e && (!finger || finger.id !== e.pointerId)) return;
  if (e && e.type === 'pointerup' && !finger.drag && !overview) targetAt(e.clientX, e.clientY);
  finger = null; stick = [0, 0]; $('stick').style.display = 'none';
}
canvas.onpointerup = canvas.onpointercancel = release;
window.addEventListener('blur', () => { release(); keySet.clear(); });

function advance(dt) {
  const old = p, K = k => keySet.has(k) ? 1 : 0;
  const x = K('arrowright') + K('d') - K('arrowleft') - K('a') + stick[0];
  const z = K('arrowdown') + K('s') - K('arrowup') - K('w') + stick[1];
  const L = Math.hypot(x, z);
  if (L > 0.095 && !overview) {
    const spd = K('shift') ? 6.2 : finger ? 5.2 : 3.9;
    p = move(W, p, x * spd * dt / Math.max(L, 1), z * spd * dt / Math.max(L, 1));
  } else if (path.length && !overview) {
    let left = (auto ? 3.7 : 4.9) * dt;
    while (left > 0 && path.length) {
      const pt = path[0], dist = len(pt, p), w = Math.min(left / (dist || 1), 1);
      if (dist > 0.0001) p = move(W, p, (pt.x - p.x) * w, (pt.z - p.z) * w);
      left -= dist;
      if (len(p, pt) < 0.02) path.shift(); else break;
    }
    if (len(old, p) < 0.0001) still += dt; else still = 0;
    if (still > 0.55 || !path.length) { stopTour(); still = 0; }
  }
  walkParty(old, dt);
  trailStep(len(old,p))
  halo.visible = !!path.length && !auto;
  halo.scale.setScalar(0.86 + 0.14 * Math.sin(elapsed * 5));
}

function lensWalk(dt) {
  const fade = k => 1 - Math.exp(-dt * k);
  over = mix(over, +overview, fade(6.5)); if (Math.abs(over - (+overview)) < 0.001) over = +overview;
  zoom = mix(zoom, zoomGoal, fade(7.0));
  pivot.lerp(new V(p.x, p.y, p.z), fade(8.5));
  const vCue = viewAt(W, pivot), ratio = cam.aspect;
  const wide = clamp((1.4 - ratio) / 0.9);
  // Once inside the court, look over the intact parapet toward the sweeping monk.
  const court=T.MathUtils.smoothstep(-pivot.z,16.1,20.3)*(1-T.MathUtils.smoothstep(Math.abs(pivot.x),3,7))
  const pitch = mix((vCue.pitch+court*10) * PI / 180, 1.06, over);
  const d = mix((vCue.distance + wide * 3.8) * zoom, Math.max(54, 58 / ratio), over);
  const lift = mix(vCue.lift + wide * 0.25, 2.2, over);
  const yaw = mix(0.068, 0, over);
  const aim = new V(mix(pivot.x, 0, over), mix(pivot.y, 1.5, over) + lift, mix(pivot.z, -2.5, over));
  cam.fov = mix(vCue.fov + wide * 5.8, 52, over); cam.far = 240; cam.updateProjectionMatrix();
  cam.position.copy(aim).add(new V(Math.sin(yaw) * d * Math.cos(pitch), d * Math.sin(pitch), Math.cos(yaw) * d * Math.cos(pitch)));
  cam.lookAt(aim); cam.updateMatrixWorld();
  animateParty(elapsed, dt, mood, over);

  let best = 1e5;
  W.spots.forEach(([, sx, sz, sy], i) => { const a = Math.hypot(sx - p.x, sz - p.z, (sy - p.y) * 2); if (a < best) { focusIdx = i; best = a; } });
  const region = overview ? 'Bản Đồ Cổ Thành' : p.floor.type === 'stairs' ? 'Bậc Đá Cổ Thành' : W.spots[focusIdx][0];
  if ($('district').textContent !== region) $('district').textContent = region;

  if (overview) {
    $('pins').style.opacity = clamp((over - 0.65) / 0.32);
    labels.forEach((b, i) => {
      const [, sx, sz, sy] = W.spots[i], v = new V(sx, sy + 0.8, sz).project(cam);
      b.style.left = clamp((v.x + 1) * 0.5 * innerWidth, 68, innerWidth - 68) + 'px';
      b.style.top = clamp((1 - v.y) * 0.5 * innerHeight, 56, innerHeight - 56) + 'px';
      b.classList.toggle('current', i === focusIdx);
    });
  }
  return d;
}

const testMode = new URLSearchParams(location.search).has('test');
function frame(t) {
  const dt = last ? Math.min((t - last) * 0.001, 0.085) : 0.016; last = t;
  elapsed += dt;
  const diff = moodGoal - mood;
  if (Math.abs(diff) > 0.002) mood += Math.sign(diff) * Math.min(Math.abs(diff), dt * (moodGoal===1?.43:.86));
  else mood = moodGoal;
  syncShift(mood);
  if (elapsed > 8) quitHint();
  advance(dt);
  const d = lensWalk(dt);
  drawFilm(elapsed, mood, d, over);
  placeGreeting()
  townAudio.tick()
  if (!testMode) requestAnimationFrame(frame);
}

window.go = (spotIdx = 0, moodIdx = 0, s = 1.6, ov = false, zm = 1.0) => {
  mood=moodIdx; warp(spotIdx); setMap(ov); over = +ov; mood = moodGoal = moodIdx; elapsed = s; zoom = zoomGoal = zm; lastReflect = -10;
  const d = lensWalk(0.016); drawFilm(elapsed, mood, d, over);placeGreeting()
};

// Hide the loading screen only once the decoded party is visible on the first frame.
const firstFrame = Promise.all([heroesReady,residentsReady]).then(() => {
  updatePortraits();
  if (testMode) window.go(0, 0, 1.6, false, 1.0);
  else frame(performance.now());
  $('wait').style.opacity = '0';
  setTimeout(() => { $('wait').style.display = 'none'; }, 500);
});
