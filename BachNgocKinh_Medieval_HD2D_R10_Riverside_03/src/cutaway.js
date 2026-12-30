// Keep foreground geometry intact. Only environmental animation is applied here.
// One breeze for the whole town: gust is a slow wave that crosses the map, flutter is local.
function windOf(m) {
  if(m.userData.blade)return `
    vec2 draft=vec2(.86,.34)*(.065+.41*gust)+vec2(sin(position.x*1.3+windTime*2.3),cos(position.z*1.5+windTime*2.))*.087;
    for(int j=0;j<2;j++){
      vec2 dx=position.xz-walkers[j].xz;
      float rad=length(dx);
      draft+=dx/max(rad,.05)*(1.-smoothstep(.10,.94,rad))*1.25*(1.-smoothstep(.17,.74,abs(position.y-uv.x*uv.y-walkers[j].y)));
    }
    float bend=min(1.25,length(draft));
    transformed.xz+=draft*min(1.,1.25/max(.01,length(draft)))*uv.y*uv.y*uv.x;
    transformed.y-=.36*uv.x*uv.y*uv.y*bend*bend;`;
  if(m.userData.sprays||m.name.startsWith('Bark '))return `
    vec2 rootAir=groveRoot.xz*.085-vec2(.62,.24)*windTime*.54;
    float front=smoothstep(.42,.86,.5+.24*sin(rootAir.x*4.6+sin(rootAir.y*6.))+.26*cos(rootAir.y*5.1+rootAir.x*1.6));
    vec2 wind=vec2(.86,.34)*(.10+.62*front)+.06*vec2(sin(windTime*.9+groveRoot.x),cos(windTime*.7+groveRoot.z));
    float high=max(position.y-groveRoot.y,0.);
    transformed.xz+=wind*(high*high*.0046);
    ${m.userData.sprays?'transformed.xz+=vec2(.86,.34)*gust*.065+vec2(.012,-.014)*flutter;':''}`;
  if (m.name.startsWith('S_Puff_')) return 'transformed.x += uv.y * .055 * flutter * (.55 + .8 * gust);';
  if (/^sign(Bread|Inn|Smith|Book)$/.test(m.name)) return 'transformed += objectNormal*(1.-uv.y)*(.035+.068*gust)*sin(windTime*1.74+position.x*.63);'
  if (m.name.startsWith('S_Grass_')) return `
    transformed.x+=uv.y*uv.y*(.075*flutter+.05)*gust;
    for(int j=0;j<2;j++){
      vec2 diff=position.xz-walkers[j].xz;
      float bend=(1.-smoothstep(.06,.74,length(diff)))*(1.-smoothstep(.45,1.,abs(position.y-walkers[j].y)))*uv.y;
      transformed.xz+=diff*(.95*bend);
      transformed.y-=.119*bend;
    }`;
  if (m.name === 'dragonBanner') return 'transformed += objectNormal * (1. - uv.y) * (.07 + .1 * flutter) * gust;';
  return '';
}
const footPositions={value:[new V(),new V()]}
function paneTiming(o){
  // A single phase per contiguous pane. Per-vertex time would shear the silhouette.
  const {index,attributes:{position:v}}=o.geometry
  const values=new Float32Array(v.count)
  for(let j=0;j<index.count;j+=3){
    const k=index.getX(j),b=index.getX(j+1),c=index.getX(j+2)
    const phase=values[k]||values[b]||values[c]||.01+Math.abs(v.getX(k)*2.17+v.getY(k)*1.6+v.getZ(k)*.29)
    values[k]=values[b]=values[c]=phase
  }
  o.geometry.setAttribute('panePhase',new T.BufferAttribute(values,1))
}
function lampTiming(o){
  const pos=o.geometry.attributes.position,times=new Float32Array(pos.count)
  for(let j=0;j<pos.count;j++){
    let nearest=0,dist=Infinity
    for(let i=0;i<lights.length;i++){
      const d=(pos.getX(j)-lights[i][0])**2+(pos.getZ(j)-lights[i][2])**2
      if(d<dist){nearest=i;dist=d}
    }
    times[j]=threshold(nearest)
  }
  o.geometry.setAttribute('switchAt',new T.BufferAttribute(times,1))
}
{
  const done = new Set();
  for (const [name, group] of townLayers) {
    const n = parseInt(name, 10);
    if (n < 5 || n > 12) continue;
    group.traverse(o => {
      const m = o.material;
      const bulb=m && (m===glowCore||m.name==='lampCore')
      if(o.isMesh&&bulb)lampTiming(o)
      if(o.isMesh&&m.name==='glass')paneTiming(o)
      if (!o.isMesh || done.has(m) || m.userData.shadowOnly || !m.isMeshLambertMaterial) return;
      done.add(m);
      m.onBeforeCompile = s => {
        if(m.userData.schist)schistShader(s)
        if(m.userData.spring)shadeFountain(s,m.userData.spring);
        if(bulb){
          s.uniforms.evening=duskAmt;s.uniforms.midnight=moon
          s.vertexShader='attribute float switchAt; varying float switchTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nswitchTime=switchAt;')
          s.fragmentShader='uniform float evening,midnight;varying float switchTime;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=mix(.34,1.,smoothstep(switchTime,switchTime+.223,evening+midnight));')
        }
        if(m.name==='glass'){
          s.uniforms.windowTime=clock
          s.vertexShader='attribute float panePhase;varying float phaseIn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nphaseIn=panePhase;')
          s.fragmentShader='uniform float windowTime; varying float phaseIn;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
#include <emissivemap_fragment>
vec2 pane=floor(vMapUv*vec2(32.,38.));
float walkBy=mod(windowTime+phaseIn,18.);
vec2 offset=pane-vec2(walkBy*18.-8.,22.+floor(1.25*sin(walkBy*8.)));
bool silhouette=length(offset*vec2(1.,.82))<4.6||(offset.y< -3.&&abs(offset.x)<min(8.,-offset.y*.82));
if(silhouette&&pane.y>=3.&&pane.y<35.&&diffuseColor.r>.36){
  diffuseColor.rgb*=.25;totalEmissiveRadiance*=.135;
}`)
        }
        if(m.userData.blade){
          s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));')
        }
        const sway = windOf(m);
        if (sway) {
          if(m.userData.sprays||m.name.startsWith('Bark '))s.vertexShader='attribute vec3 groveRoot;\n'+s.vertexShader
          s.uniforms.windTime = clock;
          s.uniforms.walkers=footPositions;
          s.vertexShader = 'uniform vec3 walkers[2];uniform float windTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `
#include <begin_vertex>
vec2 air=position.xz*.085-vec2(.62,.24)*windTime*.54;
float gust=smoothstep(.42,.86,.5+.24*sin(air.x*4.6+sin(air.y*6.))+.26*cos(air.y*5.1+air.x*1.6));
float flutter = sin(windTime * 1.25 + position.x * .45 + position.z * .3) + .45 * sin(windTime * 2.9 + position.x * 1.7);
${sway}`);
        }
      };
      m.customProgramCacheKey = () => 'village '+(m.userData.spring||m.userData.schist?m.name:windOf(m))+(bulb?'lamp':m.name==='glass'?'passer':'');
      m.needsUpdate = true;
    });
  }
}
function updateWalkers() {
  partyActors.forEach((a,i)=>footPositions.value[i].set(a.x,a.y,a.z))
}
