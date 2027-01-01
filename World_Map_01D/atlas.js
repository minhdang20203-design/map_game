'use strict';
(async()=>{
const $=id=>document.getElementById(id),el=$('map'),g=el.getContext('2d',{alpha:false});
const args=new URLSearchParams(location.search);
const {size:[W,H],zones,objects,lots,farm,rects,chunk:C}=WORLD;
const cells=Uint8Array.from(atob(WORLD.cells),c=>c.charCodeAt(0));
const kinds=['Cỏ','Nền','Cát','Đất ruộng','Đường đất','Đá lát','Lô dự kiến','Đất đầm','Nước','Đầm','Vách đá','Bậc đá','Cầu','Bến'];
const tagPositions=[[571.5,222.5],[309,244.5],[103,171],[242.5,91],[512.25,113.25],[686.6,83.6],[812.6,218.6],[477.4,416.3],[139.3,442.5]];
const anchors=[[573,231,262],[306,246,260],[97,168,245],[255,85,296],[509,109,210],[686,82,246],[816,213,237],[470,430,325],[142,426,236]];
const colors=['#633419','#684411','#4b2a50','#245535','#1b4440','#414a1d','#743041','#124954','#183e5a'];
const images=['world.webp','ground.webp','plants.png'].map(file=>{const i=new Image();i.src='data/'+file;return i});
const sheet=args.has('sheet');
if(sheet)document.body.classList.add('sheet');
const state={names:!sheet,plots:false,grid:false,trees:true};
const clamp=(a,l,u)=>Math.max(l,Math.min(a,u));
let w=0,h=0,s=1,fit=1,cx=480,cy=288,zoom=1,region=-1,site=-1,labels=[],drag=null,frame=0,point=null,step=1;
const cache=new Map(),failed=new Set(),objectsByChunk=new Map();
const degree=30;
for(const item of objects){
 const k=Math.floor(item[1]/C)+Math.floor(item[2]/C)*degree;
 if(!objectsByChunk.has(k))objectsByChunk.set(k,[]);
 objectsByChunk.get(k).push(item)
}
const atX=x=>Math.round((x-cx)*s+w/2),atY=y=>Math.round((y-cy)*s+h/2);
const real=(a,b)=>[(a-w/2)/s+cx,(b-h/2)/s+cy];
function planFrame(){window.ready=false;if(!frame)frame=requestAnimationFrame(render)}
function requestTile(i){
 let card=cache.get(i);
 if(!card&&!failed.has(i)){
  const im=new Image();card={ready:false,im};
  im.onload=()=>{card.ready=true;planFrame()};
  im.onerror=()=>{failed.add(i);cache.delete(i);planFrame()};
  im.src='data/tiles/'+String(i).padStart(3,'0')+'.webp'
 }
 if(card){cache.delete(i);cache.set(i,card)}
 return card
}
function view(){
 s=zoom*fit;
 if(s>=9&&zoom!==1){s=Math.round(s);zoom=s/fit}
 cx=clamp(cx,Math.min(W/2,w/(2*s)),Math.max(W/2,W-w/(2*s)));
 cy=clamp(cy,Math.min(H/2,h/(2*s)),Math.max(H/2,H-h/(2*s)))
}
function zoomAt(r,a=w/2,b=h/2){
 const [u,v]=real(a,b);
 zoom=clamp(r,1,Math.max(1,96/fit));s=fit*zoom;
 cx=u-(a-w/2)/s;cy=v-(b-h/2)/s;view();planFrame()
}
function setSize(){
 const prev=s;
 el.width=w=Math.round(el.clientWidth);el.height=h=Math.round(el.clientHeight);
 fit=Math.min(w/W,h/H);if(zoom!==1)zoom=Math.max(1,prev/fit);view();planFrame()
}
function placard(text,x,y,col,active=false,small=false){
 const fs=small?clamp(w/117,11,20):clamp(w/82,12,30);
 g.font='bold '+fs+'px "Segoe UI",sans-serif';
 const tw=Math.ceil(g.measureText(text).width+fs*1.32),th=Math.round(fs*1.78);
 const X=Math.round(x-tw/2),Y=Math.round(y-th/2);
 if(X<0||Y<0||X+tw>w||Y+th>h||labels.some(o=>X<o.x+o.w+2&&X+tw+2>o.x&&Y<o.y+o.h+2&&Y+th+2>o.y))return;
 g.save();g.shadowColor='#0a1018aa';g.shadowBlur=5;g.shadowOffsetY=3;
 g.beginPath();g.roundRect(X,Y,tw,th,fs*.48);
 g.fillStyle=active?'#ffe2a5':col+'ef';g.fill();g.restore();
 g.lineWidth=Math.max(1,fs/16);g.strokeStyle='#ffe6ac';g.stroke();
 g.fillStyle=active?'#3e291c':'#fff2d6';g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y-fs*.06);
 return {x:X,y:Y,w:tw,h:th}
}
function showNames(){
 labels=[];
 if(!state.names)return;
 function tag(i,j,x,y,n){
  const b=placard(n,atX(x),atY(y),colors[i],j!==-1&&i===region&&j===site,j>=0);
  if(b)labels.push({...b,i,j})
 }
 if(zoom<2.2){
  tagPositions.forEach(([x,y],i)=>tag(i,-1,x,y,zones[i][0]))
 }else{
  for(let i=0;i<zones.length;i++)zones[i][1].forEach(([n,x,y],j)=>{
   if(i===region&&j===site&&zoom>7)return;
   tag(i,j,x,y,n)
  })
 }
}
function terrain(){
 view();
 g.fillStyle='#0c2429';g.fillRect(0,0,w,h);
 const a=atX(0),b=atY(0),u=atX(W),v=atY(H);
 const [x0,y0]=real(0,0),[x1,y1]=real(w,h);
 let loading=0;
 const hi=s>5.5 && Math.ceil(w/(s*C)+1)*Math.ceil(h/(s*C)+1)<128;
 g.imageSmoothingEnabled=s<10;
 g.drawImage(images[(!hi&&state.trees)?0:1],a,b,u-a,v-b);
 if(hi){
  let list=[];
  const loX=Math.max(0,Math.floor((x0-14)/C)),hiX=Math.min(29,Math.floor((x1+14)/C));
  const loY=Math.max(0,Math.floor((y0-10)/C)),hiY=Math.min(17,Math.floor((y1+42)/C));
  for(let j=loY;j<=hiY;j++)for(let i=loX;i<=hiX;i++){
   const key=i+j*degree, left=atX(i*C),top=atY(j*C),right=atX(i*C+C),bottom=atY(j*C+C);
   if(state.trees&&objectsByChunk.has(key))for(const o of objectsByChunk.get(key)){
    if(o[1]+o[3]<x0||o[1]-o[3]>x1||o[2]+o[3]<y0||o[2]-o[3]*2.8>y1)continue;
    list.push(o)
   }
   if(left>=w||right<=0||top>=h||bottom<=0)continue;
   const tile=requestTile(key);
   if(tile?.ready)g.drawImage(tile.im,left,top,right-left,bottom-top);else loading++;
  }
  while(cache.size>150)cache.delete(cache.keys().next().value);
  g.save();g.beginPath();g.rect(a,b,u-a,v-b);g.clip();
  list.sort((a,b)=>a[2]-b[2]||a[1]-b[1]);
  g.imageSmoothingEnabled=s<15;
  for(const [n,x,y,z,t,r,rev] of list){
   const [px,py,bw,bh]=rects[n],ww=Math.max(1,Math.round(s*z)),hh=Math.max(1,Math.round(s*z*bh/bw));
   const l=atX(x)-Math.round(ww/2),top=atY(y)-Math.round((t===1?.93:t===3?.6:.88)*hh);
   if(rev){g.save();g.translate(l+ww,top);g.scale(-1,1);g.drawImage(images[2],px,py,bw,bh,0,0,ww,hh);g.restore()}
   else g.drawImage(images[2],px,py,bw,bh,l,top,ww,hh)
  }
  g.restore()
 }
 $('wait').hidden=!(loading||failed.size);
 $('wait').textContent=failed.size?'Thiếu mảnh địa hình · '+[...failed].join(', '):'Đang tải chi tiết…';
 window.pending=loading;
 if(state.plots){
  for(const [name,x,y,r,t] of [['128 × 96 m',...farm],...lots]){
   const l=atX(x),top=atY(y),ww=atX(r)-l,hh=atY(t)-top;
   const crop=x===farm[0]&&y===farm[1];
   g.fillStyle=crop?'#ffe19c30':'#8df5d463';g.fillRect(l,top,ww,hh);
   g.lineWidth=3;g.strokeStyle='#142924bc';g.strokeRect(l,top,ww,hh);
   g.lineWidth=1.4;g.strokeStyle=crop?'#fff6b5':'#b2ffe4';g.strokeRect(l,top,ww,hh);
   if(s>=5||crop&&!state.names){
    const fs=clamp(s*1.05,11,17);g.font='600 '+fs+'px Segoe UI,sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    const dims=(r-x)+' × '+(t-y)+' m';
    const exact=name+' · '+dims;
    const txt=crop?name:g.measureText(exact).width+12<ww?exact:dims,tx=l+ww/2,ty=top+hh/2,tw=g.measureText(txt).width;
    if(tw+8<ww&&hh>22&&!(state.names&&zoom<2.2)){
     g.fillStyle='#1a302ade';g.fillRect(tx-tw/2-4,ty-11,tw+8,22);g.fillStyle='#fff2c9';g.fillText(txt,tx,ty)
    }
   }
  }
 }
 step=s>=9?1:s>=2?8:32;
 if(state.grid){
  const gridLine=(x,y,dx,dy,strong)=>{
   g.fillStyle=strong?'#ffe8a899':'#10241f59';g.fillRect(x,y,dx,dy)
  };
  for(let x=Math.max(0,Math.floor(x0/step)*step);x<=Math.min(x1,W);x+=step)gridLine(atX(x),b,1,v-b,x%32===0);
  for(let y=Math.max(0,Math.floor(y0/step)*step);y<=Math.min(y1,H);y+=step)gridLine(a,atY(y),u-a,1,y%32===0)
 }
}
function status(){
 const [x,y]=point&&zoom>1?real(...point):[cx,cy];
 const i=Math.floor(x),j=Math.floor(y),ok=i>=0&&j>=0&&i<W&&j<H;
 $('pos').textContent=zoom===1?' · 540 mảnh':ok?' · '+i+', '+j+' · '+kinds[cells[i+j*W]&15]:'';
 $('status').textContent=zoom===1?'960 × 576 m':region===-1?'01D':site===-1?zones[region][0]:zones[region][1][site][0];
 $('zoom').textContent=(Math.round(s*10)/10).toLocaleString('vi-VN')+' px/m';
 $('tip').textContent=state.grid?'Ô hiển thị '+step+' m · Ô gốc 1 × 1 m':state.plots?'29 lô dự kiến · Lõi ruộng 128 × 96 m':'Kéo để xem · Lăn để thu phóng · Chọn nhãn để tới vùng'
}
function render(){frame=0;terrain();showNames();status();window.ready=window.pending===0}
function choices(i){
 const list=$('site');list.replaceChildren(new Option(i===-1?'36 điểm đến':'Chọn điểm đến',''));
 zones.forEach(([name,spots],idx)=>{
  if(i!==-1&&i!==idx)return;
  const group=document.createElement('optgroup');group.label=name;
  spots.forEach(([n],j)=>group.append(new Option(n,idx+'-'+j)));
  list.append(group)
 })
}
function go(i=-1,j=-1){
 region=i;site=j;point=null;$('zone').value=i;choices(i);
 if(j>=0)$('site').value=i+'-'+j;
 if(i===-1){cx=W/2;cy=H/2;zoom=1}
 else if(j===-1){const [x,y,l]=anchors[i];cx=x;cy=y;zoom=Math.max(2.21,Math.min(w/l,h/(l*.71))/fit)}
 else{const [,x,y]=zones[i][1][j];cx=x;cy=y;zoom=Math.min(32,Math.max(10,w/48))/fit}
 view();planFrame()
}
function toggle(n,value=!state[n]){
 state[n]=value;$(n).setAttribute('aria-pressed',value.toString());planFrame()
}
function hit(x,y){return labels.find(t=>x>=t.x&&x<t.x+t.w&&y>=t.y&&y<t.y+t.h)}
function move(a,b){cx+=a;cy+=b;view();planFrame()}
await Promise.all(images.map(i=>i.decode()));
zones.forEach(([n],i)=>$('zone').add(new Option(n,i)));
$('zone').onchange=e=>go(Number(e.target.value));
$('site').onchange=e=>e.target.value?go(...e.target.value.split('-').map(Number)):go(region);
$('home').onclick=()=>go();$('in').onclick=()=>zoomAt(zoom*1.75);$('out').onclick=()=>zoomAt(zoom/1.75);
for(const k in state)$(k).onclick=()=>toggle(k);
el.onwheel=e=>{e.preventDefault();zoomAt(zoom*(e.deltaY<0?1.38:1/1.38),e.offsetX,e.offsetY)};
el.onpointerdown=e=>{if(drag)return;el.setPointerCapture(e.pointerId);drag=[e.offsetX,e.offsetY,cx,cy,e.pointerId];el.style.cursor='grabbing'};
el.onpointermove=e=>{
 const a=e.offsetX,b=e.offsetY;point=[a,b];
 if(drag&&drag[4]===e.pointerId){cx=drag[2]-(a-drag[0])/s;cy=drag[3]-(b-drag[1])/s;view();planFrame()}
 else if(!drag){el.style.cursor=hit(a,b)?'pointer':'grab';status()}
};
el.onpointerup=e=>{
 if(!drag||drag[4]!==e.pointerId)return;
 const a=e.offsetX,b=e.offsetY;
 if(Math.hypot(drag[0]-a,drag[1]-b)<5){const o=hit(a,b);if(o)go(o.i,o.j);else if(zoom===1){[cx,cy]=real(a,b);zoom=3;view();planFrame()}}
 drag=null;el.style.cursor='grab'
};
el.onpointercancel=()=>{drag=null};
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT')return;
 const key=e.key.toLowerCase(),t={v:'trees',g:'grid',n:'names',p:'plots'}[key];
 if(t)toggle(t);
 if(key==='escape'||key==='home')go();
 if(key==='+'||key==='=')zoomAt(zoom*1.5);if(key==='-')zoomAt(zoom/1.5);
 const delta={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}[key];
 if(delta){e.preventDefault();move(...delta.map(m=>m*70/s))}
};
setSize();new ResizeObserver(setSize).observe(el);choices(-1);
const preset=Number(args.get('vung'))-1;
if(Number.isInteger(preset)&&preset>=0&&preset<zones.length)go(preset);
$('zoom').onclick=()=>zoomAt(32/fit);
window.survey01={go,toggle,show(x,y,ppm,flags={}){
 window.ready=false;for(let k in flags)toggle(k,flags[k]);
 cx=x;cy=y;zoom=Math.max(1,ppm/fit);view();planFrame();
},inspect:()=>({x:cx,y:cy,ppm:s,step,zoom,region,site,count:labels.length,missing:[...failed],width:w,height:h,grid:[atX(321)-atX(320),atY(201)-atY(200)],state:{...state}})};
})().catch(err=>{document.getElementById('wait').textContent=String(err);console.error(err)});
