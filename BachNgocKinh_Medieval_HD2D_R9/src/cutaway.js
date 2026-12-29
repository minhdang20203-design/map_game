// Keep foreground geometry intact. Only environmental animation is applied here.
// One breeze for the whole town: gust is a slow wave that crosses the map, flutter is local.
function windOf(m) {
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
        const sway = windOf(m);
        if (sway) {
          s.uniforms.windTime = clock;
          s.uniforms.walkers=footPositions;
          s.vertexShader = 'uniform vec3 walkers[2];uniform float windTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `
#include <begin_vertex>
float gust = .45 + .55 * smoothstep(-.2, 1., sin(windTime * .42 - position.x * .13 - position.z * .07));
float flutter = sin(windTime * 1.25 + position.x * .45 + position.z * .3) + .45 * sin(windTime * 2.9 + position.x * 1.7);
${sway}`);
        }
      };
      m.customProgramCacheKey = () => 'village '+(m.userData.spring?m.name:windOf(m))+(bulb?'lamp':m.name==='glass'?'passer':'');
      m.needsUpdate = true;
    });
  }
}
function updateWalkers() {
  partyActors.forEach((a,i)=>footPositions.value[i].set(a.x,a.y,a.z))
}
