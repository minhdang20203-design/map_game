// Bach Ngoc Kinh · Medieval HD-2D River Mirror, Waterfall, Chimney Smoke, Drifting Autumn Leaves,
// 3-Mood Day/Dusk/Night Lighting & Octopath Depth Tilt-Shift Post-Processing.
const clock = { value: 0 }, moon = { value: 0 }, duskAmt = { value: 0 }, survey = { value: 0 };
const unitV = `varying vec2 uv0; varying vec3 wp; void main(){ uv0=uv; vec4 w=modelMatrix*vec4(position,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const noise = `
float hash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float snoise(vec2 p){ vec2 i=floor(p),u=fract(p); u=u*u*(3.-2.*u); return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y); }
`;

const waterGroup = new T.Group(), reflection = new T.WebGLRenderTarget(480, 280), mirrorCam = new T.PerspectiveCamera();
// Pixel-sized waves radiating from the four impact points. Mesh geometry
// carries the water in the static model, the game adds time-varying highlights.
function shadeFountain(shader,origin){
  shader.uniforms.springSite={value:new T.Vector4(...origin)}
  shader.uniforms.springTime=clock
  shader.vertexShader='varying vec3 springPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
#include <begin_vertex>
springPoint=(modelMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='uniform vec4 springSite; uniform float springTime; varying vec3 springPoint;\n'+
    shader.fragmentShader.replace('#include <color_fragment>',`
#include <color_fragment>
vec3 pt=floor((springPoint-springSite.xyz)*48.)/48.;
float tm=floor(springTime*24.)/24.;
float ring=length(abs(pt.xz)-vec2(.6046));
float fleck=sin(dot(pt.xz,vec2(19.,53.))+tm*2.8)*sin(31.*pt.z-tm*2.5);
float ripple=cos(ring*51.-tm*9.+fleck*.75);
float stream=sin(32.*pt.y+tm*19.+pt.x*13.);
float shine=mix((1.-smoothstep(.04,.51,ring))*smoothstep(.36,.92,ripple)+max(.0,fleck-.57)*.7,
                 .35+.62*smoothstep(-.6,.8,stream),springSite.w);
diffuseColor.rgb=diffuseColor.rgb*vec3(.85,1.,1.1)+vec3(.27,.49,.48)*shine;`)
}
const lakeY = poolY, mirrorMatrix = { value: new T.Matrix4() };
scene.add(waterGroup);

// 30 px/m Pixel-Locked Woodland Mill River with Real Planar Reflections!
const riverMat = new T.ShaderMaterial({
  uniforms: { t: clock, night: moon, dusk: duskAmt, wide: survey, banks: {value:stoneField()}, mirror: { value: reflection.texture }, mirrorM: mirrorMatrix },
  vertexShader: unitV,
  fragmentShader: `
uniform float t, night, dusk, wide; uniform mat4 mirrorM; uniform sampler2D mirror,banks;
varying vec2 uv0; varying vec3 wp; ${noise}
void main(){
  vec2 p = floor(wp.xz * 30.) / 30.;
  float h = snoise(p * vec2(1.4, 5.9) + vec2(t * .24, -t * 1.65));
  float q = snoise(p * vec2(2.45, 13.5) + vec2(-t * .52, -t * 1.1));
  float choppy = snoise(p * vec2(3.6, 18.) - vec2(.27, t * 2.1));
  float r = .45 * h + .37 * q + .18 * choppy;
  vec4 rf = mirrorM * vec4(wp, 1.);
  vec2 u = rf.xy / rf.w * .5 + .5;
  vec3 shine = texture2D(mirror, u + vec2((q - .5) * .019, (r - .5) * .11)).rgb;
  float upper = step(1.0, wp.y);
  // Measure from the land, excluding pier decks. Dapple and shallow light stay
  // fixed to the bank as the camera rotates. Surface creases drift downstream.
  float noon = 1. - dusk - night;
  vec2 bank = vec2(5.5 - abs(p.x), p.y - 10.);
  float shore = min(length(max(bank, 0.)), max(0.,13.-abs(p.x))+max(0.,p.y-15.5));
  float bed = snoise(p * .91) * .73 + snoise(p * 3.2) * .27;
  float shoal = (1.-smoothstep(.09,1.95,shore+.77*(bed-.5))) * (1.-upper);
  float crest = abs(sin(p.x*4.7+p.y*10.+2.7*h-t*1.7)+.56*cos(8.*p.x+3.*p.y+t));
  float lace = (1.-smoothstep(.03,.22,crest)) * step(.48,h);
  float wash = step(abs(shore - .54 - (h-.5)*.35 - .08*sin(t*2.+p.y*3.)),.039) * step(.48,q);
  vec3 deep = mix(vec3(.006, .065, .078), vec3(.045, .28, .27), r);
  vec3 jade = mix(vec3(.002,.153,.186),vec3(.006,.365,.352),floor(r*10.)*.1);
  jade = mix(jade,vec3(.051,.482,.391)*(.72+.54*bed),shoal);
  deep = mix(deep,jade,noon);
  // Distances come from the actual mesh/tide plane intersection in river04.js.
  vec2 bankUV = (p+vec2(0.,13.))*24./vec2(640.,880.)+vec2(.5,0.);
  float contact=2.*texture2D(banks,bankUV).r+upper*3.;
  float rocks=1.-smoothstep(.04,1.03,contact);
  float under=step(.63,bed*.76+.24*snoise(p*vec2(6.,8.)));
  float seam=abs(contact-.11-.055*sin(4.*p.x+t*1.6+h)-.078*(q-.5));
  float eddy=(1.-smoothstep(.012,.055,seam))*smoothstep(.31,.62,r);
  float reflected=snoise(p*.25+vec2(0.,.24*t));
  vec3 bedTint=mix(vec3(.024,.30,.272),vec3(.104,.458,.308),bed);
  deep=mix(deep,bedTint,rocks*(.64+.24*under)*noon);
  deep*=1.-(1.-smoothstep(.0,.24,contact))*.54;
  deep+=vec3(.02,.15,.112)*lace*(rocks*.68+shoal*.32);
  // Short, stepped current marks. Leave the still pool in the shade of the bridge.
  float fillet = abs(sin(p.y*14. + sin(p.x*3.3+t)*.68 + h*2. - t*1.9));
  float crease = step(.92,fillet) * smoothstep(.44,.83,q) * step(.39,h);
  deep += noon*vec3(.023,.084,.080)*crease;
  deep += (shoal * (lace * .21 + wash * .44) + .021 * lace) * vec3(.68,1.,.89);
  float foam = smoothstep(.62, .92, h * q) * .68 + smoothstep(.73, .95, r);
  float ripple = sin(16. * length((p - vec2(0., -7.6)) * vec2(.5, 1.)) - t * 4. + q * 4.);
  float nearFalls = 1. - smoothstep(.0, 3.2, length((p - vec2(0., -7.4)) * vec2(.56, 1.1)));
  float spray = clamp(nearFalls * (.7 + ripple * .3 + choppy * .7), 0., 1.) * (1. - upper);
  float glint = smoothstep(.69, .86, r) * (.3 + 1.2 * pow(snoise(p * .62), 2.));
  float shadow = (1. - smoothstep(1.3, 2.65, abs(p.y - 3.0))) * (1. - smoothstep(5.1, 5.9, abs(p.x)));
  vec3 tint = mix(vec3(1.0), vec3(.86, .64, .56), dusk);
  tint = mix(tint, vec3(.24, .36, .55), night);
  vec3 c = deep * tint;
  c = mix(c, shine * vec3(.82, .88, .90), (.42 + .09 * (1. - r) - upper * .36 - .24 * noon * (1.-upper)) * (1. - wide * .88));
  c += vec3(.72, .92, .92) * (foam * .29 + glint * .57 + spray * .16) * (1. - night * .58);
  // Broken, animated foam crest masks the hard intersection at the foot of the falls.
  float span = 1. - smoothstep(2.1, 3.19, abs(p.x));
  float breakLine = abs(p.y + 7.63 + .13 * sin(p.x * 4. + t * 2.) + .24 * (q - .5));
  float white = (1. - smoothstep(.075, .44 + .16*h, breakLine)) * span * (1. - upper);
  c += vec3(.69,.85,.82) * white * (.075+.285*step(.47,r)+.105*r) * (1.-night*.64);
  // Two offset lips of travelling foam and disjoint glints at the foot.
  float crest2=abs(contact-.29-.115*sin(t*1.65+p.y*3.+r*3.));
  float rip=step(crest2,.025)*step(.49,r)*step(.46,h);
  float fizz=step(.54,snoise(p*vec2(9.,21.)-vec2(0.,t*4.)));
  c+=vec3(.63,.89,.89)*(eddy*.83+.33*rip+.68*white*fizz+.14*spray*step(.695,q))*(1.-.77*night);
  c*=1.-noon*.08*reflected;
  c *= 1. - shadow * (.60 - .17 * noon);
  float fog = smoothstep(37., 72., distance(cameraPosition, wp));
  vec3 fogCol = mix(mix(vec3(.88, .77, .62), vec3(.46, .28, .38), dusk), vec3(.06, .10, .20), night);
  c = mix(c, fogCol, fog * .76 * (1. - wide));
  gl_FragColor = vec4(c, 1.);
}`
});

function addWater(x, y, z, w, d) {
  const m = board(riverMat, x, y, z, w, d, 0, waterGroup);
  m.rotation.x = -PI / 2; m.castShadow = false;
}
addWater(0, lakeY, 16, 130, 58);
addWater(0, 3.10, -28, 10.2, 38.0);

function reflect() {
  if(!streams.visible)return
  const dir = new V(); cam.getWorldDirection(dir); dir.y *= -1;
  mirrorCam.position.copy(cam.position); mirrorCam.position.y = 2 * lakeY - cam.position.y;
  mirrorCam.lookAt(dir.add(mirrorCam.position)); mirrorCam.projectionMatrix.copy(cam.projectionMatrix);
  mirrorCam.updateMatrixWorld();
  const plane = new T.Plane(new V(0, 1, 0), -lakeY + 0.015).applyMatrix4(mirrorCam.matrixWorldInverse);
  const v = new T.Vector4(...plane.normal.toArray(), plane.constant), p = mirrorCam.projectionMatrix.elements;
  const q = new T.Vector4((Math.sign(v.x) + p[8]) / p[0], (Math.sign(v.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
  v.multiplyScalar(2 / v.dot(q)); p[2] = v.x; p[6] = v.y; p[10] = v.z + 1; p[14] = v.w;
  mirrorMatrix.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
  faceBlooms(mirrorCam);waterGroup.visible = false; render.setRenderTarget(reflection); render.render(scene, mirrorCam); waterGroup.visible = true;
}

const fallsMat = new T.ShaderMaterial({
  uniforms: { t: clock, night: moon, dusk: duskAmt }, side: T.DoubleSide, vertexShader: unitV,
  fragmentShader: `
uniform float t, night, dusk; varying vec2 uv0; varying vec3 wp; ${noise}
void main(){
  vec2 p = floor(wp.xy * 37.) / 37.; float flow = 1.0 - uv0.y;
  // Andy's accelerating descent, staggered strands on the original curved sheet.
  float run=sqrt(flow*4.3+1.)*3.4-t*2.1;
  float x = p.x + .046 * sin(p.y * 2. + p.x * 3. + t) + .06 * snoise(p * vec2(1., 3.) + t);
  float a = snoise(vec2(x * 6., p.y * 1.24 + t * 3.6));
  float b = snoise(vec2(x * 9.1, p.y * 2.2 + t * 9.));
  float c = snoise(vec2(x * 3.3, p.y * .51 + t * .9));
  float f = clamp(a * .46 + b * .25 + c * .4 + smoothstep(.54, 1., flow) * .46 + .22 * step(.88, uv0.y), 0., 1.);
  vec3 col = mix(vec3(.036, .125, .145), vec3(.48, .66, .632), floor(f * 9.) / 9.);
  float runs = snoise(vec2(floor(x * 8.) / 3., 11.4));
  float streak = smoothstep(.64,.98,b)*step(.56,a);
  col *= (.68 + .20*sin(wp.x * 1.2 + 2.3)) * (.65 + .51*runs);
  float sunlit = 1. - dusk - night;
  col = mix(col, col*vec3(.56,1.21,1.36)+vec3(.0,.032,.056),sunlit);
  col += vec3(.26,.32,.28)*streak;
  col += vec3(.21,.28,.30)*step(.78,runs)*step(.39,c)*sunlit;
  col += vec3(.115,.15,.15)*smoothstep(.89+.054*b,.974,flow);
  col += vec3(.061,.083,.082)*step(.823,uv0.y)*step(.49,a);
  col += .11*step(.81,a+c*.19)*smoothstep(.72,1.,flow);
  float fiber=snoise(vec2(floor(x*16.)*1.4,run*4.3))*.6+snoise(vec2(x*24.,run*2.4))*.4;
  float split=step(.675,fiber)+.54*step(.77,a)+.32*step(.84,b)*smoothstep(.62,.84,flow);
  vec3 waterInk=mix(vec3(.015,.248,.39),vec3(.23,.732,.84),floor(7.*(.52*fiber+.48*runs))/7.);
  waterInk+=vec3(.48,.43,.38)*split+.28*smoothstep(.75+.09*fiber,1.,flow)*smoothstep(.24,.67,fiber);
  col=mix(col,waterInk,.55+.24*sunlit);
  col *= mix(mix(vec3(1.), vec3(.90, .70, .68), dusk), vec3(.28, .42, .56), night);
  gl_FragColor = vec4(col, 1.);
}`
});

{
  const g = new T.PlaneGeometry(7.32, 4.3, 48, 14), p = g.attributes.position;
  for (let j = 0; j < p.count; j++) {
    const u = 1 - g.attributes.uv.getY(j), k = u * u, x = p.getX(j);
    p.setY(j, 3.116 - k * 4.30); p.setZ(j, -9.2 + 1.38 * u + .10 * k * Math.sin(x * 4.1) + .16 * Math.sin(x * 1.9 + .6) * Math.sin(PI * u));
  }
  mesh(g, fallsMat, 0, 0, 0, scene).castShadow = false;
}
// Animated Pixel-Flowing Water Strip inside the Oak Waterwheel Flume Trough!
const flumeFlow = board(fallsMat, -4.0, 2.86, -6.3, 0.58, 5.0, 0, scene);
flumeFlow.rotation.x = -PI / 2; flumeFlow.castShadow = false;
const chute=new T.PlaneGeometry(.518,1,6,14)
for(let i=0;i<chute.attributes.position.count;i++){
  const p=chute.attributes.position,u=1-chute.attributes.uv.getY(i)
  p.setXYZ(i,p.getX(i)-4-.635*u,2.901-.282*u*u,-3.92+.683*u)
}
mesh(chute,fallsMat,0,0,0,scene).castShadow=false

const streams=new T.Group()
streams.name='14. River and falls'
for(const o of [...scene.children])if(o===waterGroup||o.material===fallsMat)streams.add(o)
scene.add(streams);townLayers.set(streams.name,streams)
function disc(stops) {
  const a = sheet(128), g = a.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [x, c] of stops) g.addColorStop(x, c);
  a.fillStyle = g; a.fillRect(0, 0, 128, 128);
  const t = tex(a); t.minFilter = t.magFilter = T.LinearFilter; return t;
}
const haze = disc([[0, '#ffffff'], [0.42, '#ffffffa0'], [0.88, '#ffffff0a'], [1, '#ffffff00']]);
const flame = disc(Array.from({ length: 12 }, (_, i) => [i / 11, `rgba(255,196,120,${((1 - i / 11) ** 2.6).toFixed(3)})`]));

function fxSprite(map, x, y, z, w, h, c, o, add = 0) {
  const m = new T.SpriteMaterial({ map, color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, fog: false });
  const item = new T.Sprite(m); item.position.set(x, y, z); item.scale.set(w, h, 1); scene.add(item); return item;
}

const lamps = lights.map(([x, y, z, r]) => fxSprite(flame, x, y + 0.04, z + 0.18, r * 1.75, r * 1.75, 0xffd9a0, 0.42, 1));

// One instanced billboard pass per camera. Preserve layer toggles, reflections and arch fade.
const blooms=new T.InstancedMesh(unitPlane,new T.MeshBasicMaterial({map:flame,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false}),lamps.length)
blooms.frustumCulled=false
for(const o of lamps)scene.remove(o)
scene.add(blooms)
const bloomMatrix=new T.Matrix4(),bloomTint=new T.Color()
function faceBlooms(view){
  blooms.count=0
  for(const o of lamps)if(o.visible){
    blooms.setMatrixAt(blooms.count,bloomMatrix.compose(o.position,view.quaternion,o.scale))
    blooms.setColorAt(blooms.count++,bloomTint.copy(o.material.color).multiplyScalar(o.material.opacity))
  }
  blooms.instanceMatrix.needsUpdate=true
  if(blooms.instanceColor)blooms.instanceColor.needsUpdate=true
}
const threshold=i=>.035+((i*.61803399+.095)%1)*.735
const lampLevels=new Float32Array(lights.length)
const localLamps = [];
function lantern(source, power) {
  if (!source) return;
  const [x, y, z, , layer = 8] = source;
  const light = new T.PointLight(0xffad4c, 0, 7.5, 1.75);
  light.position.set(x, y + 0.04, z + 0.15);
  light.name = 'Amber ' + (localLamps.length + 1);
  scene.add(light);
  localLamps.push({light,power,layer,index:lights.indexOf(source)});
}
for (const index of [0, 2, 4, 6, 8]) {
  if (lights[index]) lantern(lights[index], index === 6 || index === 4 ? 7.2 : 4.2);
}
for (const side of [-1, 1]) {
  const front = lights.filter(([x, y, z, , layer]) => layer === 7 && x * side > 0 && z < -2 && z > -5);
  if (front.length) lantern(front.sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0], 2.8);
}

// The inn faces east. Move the emitting point out of the timber bracket.
const innLamp=lights.filter(([x,y,z,r,k])=>k===7&&x< -14&&z>1&&z<6).sort((a,b)=>a[2]-b[2])[0]
if(innLamp){
  lantern(innLamp,4.6)
  localLamps.at(-1).light.position.x+=.24
}

const poolM = new T.MeshBasicMaterial({ map: haze, transparent: true, opacity: 0.28, depthWrite: false, blending: T.AdditiveBlending, color: 0xff9e44 });
const pools=[]
// Project the glow onto only the parts of the road which are connected to its emitter.
for (const [index,[x,y,z,,layer=8]] of lights.entries()) {
  const center=z+.38, gy=groundLevel(x,center)??groundLevel(x,z)
  if(gy===null||Math.abs(gy-y)>4.5)continue
  const radius=layer===5?2.22:1.71
  for(const f of W.floors){
    if(f.type==='stairs'||Math.min(Math.abs(f.y-gy),Math.abs(f.end-gy))>.075)continue
    const l=Math.max(f.x,x-radius),r=Math.min(f.X,x+radius)
    const t=Math.max(f.z,center-radius),b=Math.min(f.Z,center+radius)
    if(l>=r||t>=b)continue
    const geo=new T.PlaneGeometry(r-l,b-t).rotateX(-Math.PI/2)
    const {uv,position}=geo.attributes
    for(let k=0;k<4;k++){
      const u=(l+r)/2+position.getX(k),v=(t+b)/2+position.getZ(k)
      uv.setXY(k,.5+(u-x)/(2*radius),.5-(v-center)/(2*radius))
      position.setY(k,heightAt(f,u,v)+.026)
    }
    const o=mesh(geo,poolM.clone(),(l+r)/2,0,(t+b)/2,scene)
    o.castShadow=false; o.receiveShadow=false
    pools.push([o,layer,index])
  }
}

// Lazy White Hearth Chimney Smoke + Waterfall Mist Spray
const fumes = [];
for (const [x, y, z] of stoves) for (let j = 0; j < 6; j++) fumes.push([fxSprite(haze, x, y, z, 1, 1, 0xd4ccc4, 0.24), x, y, z, j / 6, false]);
for (let i = 0; i < 13; i++) fumes.push([fxSprite(haze, 0, 0, 0, 1, 1, 0xddefff, 0.52), range(-3.2, 3.2), -0.82, -7.5, rnd(), true]);

// Drifting Autumn Leaves, Golden Fireflies, Mill Wheel Spray & Glowing Blacksmith Forge Sparks!
const floaters = [];
for (let kind = 0; kind < 4; kind++) {
  const n = [96, 78, 111, 24][kind], geo = new T.BufferGeometry(), positions = new Float32Array(n * 3), info = [], colors = [];
  for (let j = 0; j < n; j++) {
    info.push([range(-24, 24), range(0, 12.5), range(-23, 16), rnd(), range(0, TAU)]);
    const c = new T.Color(pick(
      kind === 0 ? [0xffb939, 0xe4601b, 0xffea7a, 0xed8426, 0x95b848] :
      kind === 1 ? [0xffd878, 0xffffba, 0xffe49e] :
      kind === 2 ? [0xb4f0ee, 0xffffff] :
      [0xff7b28, 0xffc444, 0xffe885]
    ));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const m = new T.PointsMaterial({ vertexColors: true, transparent: true, size: [0.132, 0.09, 0.088, 0.105][kind], depthWrite: false, opacity: 0.92, blending: kind ? T.AdditiveBlending : T.NormalBlending });
  const o = new T.Points(geo, m); o.frustumCulled = false; scene.add(o); floaters.push([geo, info, m]);
}

// Four hand-pixelled silhouettes, from a low curl to a split tongue of flame.
// The two fire pots and their six coals share a single atlas and draw call.
function makeGateFire(){
  const frames=[
    [
      '         r','        ro','        ro','       roa','   r  rooa','   r  roao','   or oyaor  r',
      '   aorooyor r','   oayayyaoro','  roayyywaoao','  oaywywwyayo','  oayywwwyyor',
      '  royywwwwyo','   oaywwwyao','    oayyyoo','     oaaao'
    ],[
      '      r','      or','      or','      raor','       oao','       oyao   r','      royyor  r',
      '    r roayaor o','    o oayyyoro','   roaroyyyaao','  roayooywyoao','  oayyywywwyor',
      '  oyywwwwwwyo','  royywwwwyao','   oayywwwyao','    oayyyyoo','     oaaao'
    ],[
      '           r','          ro','          ro','         roo','       roao','  r   roayr',
      '  o   oayaor','  or oayyyor','  ao oayyyao r','  oaoayyyyaoro','  oayyaaywyao',
      ' roayyywywyar','  oywwwwwwyo','  oaywwwwwyo','   oaywwwyao','    oayyyoo','     oaaao'
    ],[
      '     r','    ro','    oar','    roor','     oao    r','     oyao  ro','    roayor oo','   roayyarroa',
      '   oaywyaooao',' r oywwyyyaor',' oaoaywwyyyo','  oayywwwwyo','  royywwwyyo',
      '   oayywwyao','    oayyyoo','     oaaao'
    ]
  ]
  const c=sheet(64,20),colors={r:'#d33612',o:'#fa6416',a:'#ff9f13',y:'#ffdf42',w:'#fff6be'}
  frames.forEach((rows,f)=>rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(row[i]!==' '){
      c.fillStyle=colors[row[i]]
      c.fillRect(f*16+i,20-rows.length+j,1,1)
    }
  }))
  const g=new T.BufferGeometry(),n=gh.braziers.length*4,indices=[]
  const pos=new T.BufferAttribute(new Float32Array(n*12),3),uv=new T.BufferAttribute(new Float32Array(n*8),2)
  for(let j=0;j<n*4;j+=4)indices.push(j,j+1,j+2,j+2,j+1,j+3)
  g.setIndex(indices);g.setAttribute('position',pos);g.setAttribute('uv',uv)
  g.boundingSphere=new T.Sphere(new V(0,9.61,-14.1),2.65)
  const fire=new T.Mesh(g,new T.MeshBasicMaterial({map:tex(c),alphaTest:.45,side:T.DoubleSide}))
  fire.name='Long Mon · hearths'
  townLayers.get('06. Landmarks').add(fire)
  const cells=[]
  function quadAt(slot,x,y,z,w,h,f,spark){
    for(let k=0;k<4;k++){
      const b=slot*4+k,u=k&1,v=k>>1
      pos.setXYZ(b,x+(u-.5)*w,y+v*h,z)
      // Sample a single hot pixel for each little drifting coal.
      uv.setXY(b,spark?(f*16+7.5)/64:(f+u)/4,spark?.125:v)
    }
  }
  function update(t){
    gh.braziers.forEach(([x,h,z],s)=>{
      const y=h+3.8,b=z-14.65,f=cells[s]=Math.floor(t*(s?6.7:7.5)+(s?2.35:0))%4
      quadAt(s*4,x,y,b,.624,.78,f,false)
      for(let j=0;j<3;j++){
        const age=(t*(.84+.11*j)+j*.342+s*.477)%1
        const drift=(j-1)*.128+age*(.114+.088*Math.sin(t*4.2+j*5+s*1.7))
        const size=.039*(1-age*.71)
        quadAt(s*4+1+j,x+drift,y+.37+age*(.62+.09*j),b+.035,size,size*1.46,f,true)
      }
    })
    pos.needsUpdate=uv.needsUpdate=true
  }
  update(0)
  return {update,cells,fire}
}
const gateFire=makeGateFire()
function tickNature(t, dusk, night) {
  gateFire.update(t)
  clock.value = t; duskAmt.value = dusk; moon.value = night;
  wheel.rotation.z = t * 0.42;
  boat.position.y = -0.88 + 0.032 * Math.sin(t * 1.5); boat.rotation.z = 0.028 * Math.sin(t * 0.95);
  // Gently hover & spin the Mana Crystal + Astrolabe Rings inside Đài Vọng Cảnh!
  if (typeof crystalRig !== 'undefined') {
    crystalRig.position.y = 5.95 + 0.14 * Math.sin(t * 2.1);
    crystalGem.rotation.y = t * 0.95;
    ringA.rotation.x = t * 0.65; ringA.rotation.y = t * 0.45;
    ringB.rotation.z = -t * 0.72; ringB.rotation.y = t * 0.35;
  }
  
  const glowLvl = Math.max(dusk * 0.9, night);
  for(let i=0;i<lights.length;i++){
    const k=threshold(i)
    lampLevels[i]=T.MathUtils.smoothstep(dusk+night,k,k+.223)*(.9+night*.1)
  }
  for (const { light, power, layer,index } of localLamps) {
    const grp = townLayers.get(layer === 5 ? '05. Lamps' : '07. Houses');
    const on = !grp || grp.visible;
    // Subtle in bright Day (0.06), rich warm lantern glow in Dusk & Night!
    light.intensity = on ? power * mix(0.06, 1.0, lampLevels[index]) * (0.985 + 0.02 * Math.sin(t * 4 + light.position.x)) : 0;
  }
  lamps.forEach((o, i) => { o.material.opacity = (0.126 + 0.474 * lampLevels[i]) * (0.97 + 0.055 * Math.sin(t * 5.0 + i * 15)); });
  for(const [o,,i] of pools)o.material.opacity=mix(.011,.155,lampLevels[i])
  for (const [o, x, y, z, dt, spray] of fumes) {
    const u = (dt + t * (spray ? 0.44 : 0.18)) % 1, r = (spray ? 1.42 : 0.62) + u * 1.38;
    o.position.set(x + u * 0.84 + Math.sin(t * 2.0 + x + u * 3.6) * u * 0.36, y + u * (spray ? 1.38 : 3.2), z + u * 0.48);
    o.scale.set(r, r, 1); o.material.opacity = (1 - u) * (0.35 * (spray ? .536 : 0.604)) * (1 - night * 0.48);
  }
  floaters.forEach(([g, info, m], k) => {
    if (k === 0) m.opacity = 0.90 - 0.52 * night;
    if (k === 1) m.opacity = 0.38 + 0.60 * glowLvl;
    for (let j = 0; j < info.length; j++) {
      const [x, y, z, b, c] = info[j];
      let a = x, h = y, d = z;
      if (k === 0) { a = (x + 25 + t * 0.78) % 50 - 25 + 0.55 * Math.cos(t * 1.65 + c); h = (y + 12.5 - (t * 0.9) % 12.5) % 12.5 - 0.5; d += 0.50 * Math.sin(t * 1.38 + c); }
      else if (k === 1) { a += 1.22 * Math.sin(t * b + c); h = 1.1 + y * 0.55 + Math.sin(t * 1.3 + c); d += Math.cos(t * b * 1.9); }
      else if (k === 2) { const u = (b + t * (0.88 + y * 0.036)) % 1, wh = j < 37; a = (wh ? -4.0 : 0.0) + x * (wh ? 0.044 : 0.14) + 0.25 * u * Math.sin(c); h = -0.88 + u * (1 - u) * (0.32 + y * 0.40); d = (wh ? -3.4 : -7.75) + u * (0.85 + Math.cos(c) * 0.8); }
      else if (forgeSparks.length) {
        const [fx, fy, fz] = forgeSparks[j % forgeSparks.length], u = (b + t * (0.55 + (j % 5) * 0.08)) % 1;
        a = fx + Math.sin(t * 3.5 + c) * 0.28 * u; h = fy + u * 2.2; d = fz + Math.cos(t * 2.8 + c) * 0.22 * u;
      }
      g.attributes.position.setXYZ(j, a, h, d);
    }
    g.attributes.position.needsUpdate = true;
  });
}

// Octopath Depth Tilt-Shift DOF + 8-Tap Depth SSAO + Warm Hearth Bloom + Golden Sunbeams!
// Reserve stencil bit 0 for character pixels. Keep 24-bit scene depth for post FX.
const depthStencil=new T.DepthTexture(2,2,T.UnsignedInt248Type)
depthStencil.format=T.DepthStencilFormat
const filmTarget=new T.WebGLRenderTarget(2,2,{depthTexture:depthStencil,stencilBuffer:true})
const small = new T.WebGLRenderTarget(2, 2, { depthBuffer: false }), blurry = small.clone();
const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2));
const focusD = { value: 26 }, viewSize = { value: new T.Vector2() }, viewOffset = { value: 0 };

function postPass(uniforms, fs) {
  return new T.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'varying vec2 v; uniform sampler2D src;' + fs
  });
}

const blur = postPass({ src: { value: null }, stepV: { value: new T.Vector2() } }, `
uniform vec2 stepV;
void main(){
  vec3 c = texture2D(src, v).rgb * .227;
  c += (texture2D(src, v + 1.3846 * stepV).rgb + texture2D(src, v - 1.3846 * stepV).rgb) * .3162;
  c += (texture2D(src, v + 3.2308 * stepV).rgb + texture2D(src, v - 3.2308 * stepV).rgb) * .0703;
  gl_FragColor = vec4(c, 1.);
}`);

const composite = postPass({
  src: { value: filmTarget.texture }, soft: { value: blurry.texture }, depth: { value: filmTarget.depthTexture },
  res: viewSize, dusk: duskAmt, night: moon, dist: focusD, t: clock, overview: survey, offsetX: viewOffset,
  eye: { value: cam.matrixWorld }, unproject: { value: cam.projectionMatrixInverse }
}, `
uniform sampler2D soft, depth; uniform vec2 res;
uniform float dist, dusk, night, t, overview, offsetX;
uniform mat4 eye, unproject;
${noise}
float depthM(vec2 p){ return .35 * 240. / (240. - texture2D(depth, p).r * 239.65); }
void main(){
  vec2 uv = v; float z = depthM(v);
  vec3 sharp = texture2D(src, v).rgb, low = texture2D(soft, v).rgb;
  float delta = abs(z - dist);
  float tilt = abs(uv.y - .52);
  float focus = clamp((delta - 5.28) / (dist * .94) + smoothstep(.27, .52, tilt) * .105, 0., 1.) * (1. - overview);
  float ao = 0.; vec3 tap = vec3(0.);
  for(int j = 0; j < 8; j++){
    float a = float(j) * 2.39996;
    vec2 step0 = vec2(cos(a), sin(a)) * (.36 + .08 * float(j)) * res.y / res;
    vec2 u = uv + step0 * (.00062 + .0068 * focus);
    tap += texture2D(src, u).rgb;
    float dz = z - depthM(uv + step0 * .009);
    ao += (1. - focus) * smoothstep(.08, .36, dz) * (1. - smoothstep(.46, 1.85, dz));
  }
  vec3 c = mix(sharp, tap * .125, smoothstep(.025, .64, focus) * .86);
  c = mix(c, low, .72 * focus * focus);
  c *= 1. - min(.34, ao * .069);
  // Slow cloud shadows, laid on the world through depth so they cross roofs, streets and heroes alike.
  vec4 ray = unproject * vec4(v * 2. - 1., 1., 1.);
  vec3 at = (eye * vec4(ray.xyz / -ray.z * z, 1.)).xyz;
  vec2 sky = (at.xz + at.y * vec2(.5, .35)) * .055 - vec2(t * .034, t * .012);
  float cloud = smoothstep(.46, .66, .68 * snoise(sky) + .32 * snoise(sky * 2.7 + 7.));
  c *= 1. - .19 * cloud * (1. - night) * (1. - .45 * dusk) * (1. - .5 * overview);
  vec3 halo = max(low - .42, 0.);
  c += halo * (.21 + .47 * dusk + .55 * night) + .044 * low;
  vec2 q = uv - .5;
  float corner = dot(q, q * vec2(.98, 1.24));
  float rim = smoothstep(.05, .52, corner);
  float s = uv.x * .88 + uv.y * .224 + offsetX * .011;
  float shaft = snoise(vec2(s * 19. + .32 * sin(t * .24), .38 + t * .033)) * .8 + snoise(vec2(s * 54., .26 + t * .022)) * .29;
  float glow = pow(max(0., uv.y + .085), 2.) * (.76 + .33 * sin(s * 6. - 1.4));
  vec3 rayCol = mix(vec3(1.0, .76, .36), vec3(1.0, .52, .30), dusk);
  c += rayCol * pow(max(shaft - .24, 0.), 2.) * (.040 + .25 * glow) * (1. - night) * (.4 + .6 * smoothstep(17., 48., z)) * (1. - overview);
  c = pow(max(vec3(0.), c), vec3(.495));
  float l = dot(c, vec3(.23, .69, .08));
  c = mix(vec3(l), c, .954);
  c = (c - .35) * 1.15 + .338;
  c += vec3(.012, .014, .018) * (1. - smoothstep(.06, .34, l));
  // Cool reflected skylight in daylight shade. Retain the lantern contrast at night.
  float sunlit = 1.-dusk-night;
  c += sunlit * vec3(.027,.041,.067) * (1.-smoothstep(.02,.58,l));
  c *= mix(vec3(1.), vec3(.69, .68, .73), rim * (1. - overview * .66) * (1.-.53*sunlit));
  c += .016 * (hash(gl_FragCoord.xy) - .5);
  gl_FragColor = vec4(c, 1.);
}`);

let lastReflect = -10, formerMood = -1;
function effectSize(w, h) {
  viewSize.value.set(w, h); filmTarget.setSize(w, h);
  small.setSize(Math.ceil(w * 0.32), Math.ceil(h * 0.32)); blurry.setSize(small.width, small.height);
  reflection.setSize(Math.ceil(w * 0.44), Math.ceil(h * 0.44)); lastReflect = -10;
}

const sunDay = new T.Color(0xfff1d8), sunDusk = new T.Color(0xff9d55), sunNight = new T.Color(0x92bbff);
const skyDay = new T.Color(0xe1efff), skyDusk = new T.Color(0x8b9bd5), skyNight = new T.Color(0x7caaff);
const grdDay = new T.Color(0xa4a7be), grdDusk = new T.Color(0x484266), grdNight = new T.Color(0x4e5586);
const fogDay = new T.Color(0xc4e3ed), fogDusk = new T.Color(0x5c4866), fogNight = new T.Color(0x16223d);

const dialCtx=archM.clockFace.map.image.getContext('2d'),dialPlate=dialCtx.getImageData(0,0,72,72)
let dialMinute=-1
function handsAt(period){
  // Time stations at 08:15, 17:35 and 21:10. No per-frame GPU upload at rest.
  const stamp=Math.round(period<=1?mix(495,1055,period):mix(1055,1270,period-1))
  if(dialMinute===stamp)return
  dialMinute=stamp
  dialCtx.putImageData(dialPlate,0,0)
  for(const [den,length,width] of [[720,15,3],[60,21,2]]){
    const theta=TAU*stamp/den
    dialCtx.fillStyle='#311a27'
    for(let r=-3;r<=length;r++)dialCtx.fillRect(Math.round(36+r*Math.sin(theta))-1,Math.round(36-r*Math.cos(theta))-1,width,width)
  }
  dialCtx.fillStyle='#ad4823';dialCtx.fillRect(34,34,4,4)
  archM.clockFace.map.needsUpdate=true
}
function drawFilm(t = 1, moodVal = 0, d = 26, map = 0) {
  if (viewSize.value.x !== canvas.width || viewSize.value.y !== canvas.height) effectSize(canvas.width, canvas.height);
  const dusk = moodVal <= 1 ? moodVal : Math.max(0, 2 - moodVal);
  const night = moodVal <= 1 ? 0 : moodVal - 1;
  handsAt(moodVal)
  archM.slateRoof.color.setRGB(1+.15*night,1-.17*night,1-.71*night-.25*dusk)
  for(const [m,power] of windowOutput){
    const day=m.name==='glass'?.205:m.name==='lampCore'?.49:m.name==='forgeFire'?.84:.38
    m.emissiveIntensity=power*mix(day,.92,Math.max(dusk*.78,night))
  }
  meadowLOD(pivot,map); tiltCanopy(map); survey.value = map; focusD.value = d + 0.42; viewOffset.value = cam.position.x;
  tickNature(t, dusk, night);
  updateResidents(t,moodVal,map);
  trailFrame(t,night,map);
  if (moodVal <= 1) {
    sun.intensity = mix(3.43, 1.93, moodVal); sky.intensity = mix(2.24, 0.86, moodVal);
    sun.color.copy(sunDay).lerp(sunDusk, moodVal);
    sky.color.copy(skyDay).lerp(skyDusk, moodVal);
    sky.groundColor.copy(grdDay).lerp(grdDusk, moodVal);
    scene.fog.color.copy(fogDay).lerp(fogDusk, moodVal);
  } else {
    const k = moodVal - 1;
    sun.intensity = mix(1.93, 1.15, k); sky.intensity = mix(0.86, 0.58, k);
    sun.color.copy(sunDusk).lerp(sunNight, k);
    sky.color.copy(skyDusk).lerp(skyNight, k);
    sky.groundColor.copy(grdDusk).lerp(grdNight, k);
    scene.fog.color.copy(fogDusk).lerp(fogNight, k);
  }
  scene.background.copy(scene.fog.color);
  scene.fog.near = d + 16; scene.fog.far = d + 55 + map * 46;
  cam.updateMatrixWorld();
  updateWalkers();
  if (t - lastReflect > 0.065 || lastReflect > t || Math.abs(moodVal - formerMood) > 0.03 || lastReflect === -10) {
    reflect(); lastReflect = t; formerMood = moodVal;
  }
  faceBlooms(cam);
  render.setRenderTarget(filmTarget); render.render(scene, cam);
  quad.material = blur;
  blur.uniforms.src.value = filmTarget.texture; blur.uniforms.stepV.value.set(1.15 / small.width, 0);
  render.setRenderTarget(small); render.render(quad, ortho);
  blur.uniforms.src.value = small.texture; blur.uniforms.stepV.value.set(0, 1.15 / small.height);
  render.setRenderTarget(blurry); render.render(quad, ortho);
  quad.material = composite;
  render.setRenderTarget(null); render.render(quad, ortho);
}
