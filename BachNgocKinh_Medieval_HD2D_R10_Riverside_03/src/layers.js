// Layer inspection uses the same objects as gameplay, collision remains locked.
function getLayers(){
  return Object.fromEntries([...townLayers].sort(([a],[b])=>a.localeCompare(b)))
}
const layerPanel=document.querySelector('#layerPanel')
const layerButton=document.querySelector('#layers')
const layerNames=['Địa hình và kè','Bậc thang','Bến gỗ','Cầu và kè','Cột đèn','Cổng và tháp','Nhà phố','Vật dụng','Cây thân gỗ','Cỏ và hoa','Bờ sông','Rừng xa','Đường lát đá','Sông và thác']
const layerById=n=>townLayers.get([...townLayers.keys()].find(k=>parseInt(k,10)===n))
function syncDetails(){
  const shown=n=>layerById(n).visible
  lamps.forEach((o,i)=>o.visible=shown(lights[i][4]||8))
  for(const [o,k] of pools)o.visible=shown(k)
  for(const [o,,,,,mist] of fumes)o.visible=shown(mist?14:7)
  floaters.forEach(([, ,m],i)=>m.visible=shown([9,10,14,7][i]))
  flumeFlow.visible=shown(8)
  streams.children.at(-1).visible=shown(8)
}
function showLayers(toggle){
  layerPanel.hidden=!toggle
  layerButton.setAttribute('aria-pressed',String(toggle))
}
layerButton.onclick=()=>showLayers(layerPanel.hidden)
for(const [key,group] of Object.entries(getLayers())){
  const label=document.createElement('label')
  const checkBox=document.createElement('input')
  checkBox.type='checkbox';checkBox.checked=true
  checkBox.onchange=()=>{
    group.visible=checkBox.checked
    if(key.startsWith('08'))wheel.visible=boat.visible=checkBox.checked
    if(key.startsWith('06'))crystalRig.visible=checkBox.checked
    syncDetails();render.shadowMap.needsUpdate=true;lastReflect=-10
  }
  label.append(checkBox,layerNames[parseInt(key,10)-1])
  layerPanel.append(label)
}
document.getElementById('restore').onclick=()=>{
  for(const b of layerPanel.querySelectorAll('input')){b.checked=true;b.onchange()}
  showLayers(false)
}
window.addEventListener('keydown',e=>{
 if(!e.repeat && e.key.toLowerCase()==='l'&&!e.ctrlKey&&!e.altKey&&!e.metaKey)showLayers(layerPanel.hidden)
 if(e.key==='Escape')showLayers(false)
})
