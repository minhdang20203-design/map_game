"""Build the portable final review from real Chrome captures. No web dependencies."""
from pathlib import Path
import json
out=Path(__file__).resolve().parents[1]/'proof'
pairs=[
 ('bakeryFinal','Tiệm bánh','Bánh mì khía vỏ, hai bao bột và chuỗi tỏi dưới mái hiên.'),
 ('innFinal','Quán trọ','Áo vải, khăn và tất móc trên dây phơi bên hông quán.'),
 ('farmFinal','Nông trại','Rơm vương bên xe và dấu chân gà băng qua mép đường.'),
 ('forgeFinal','Xưởng rèn','Giá dụng cụ, móng ngựa và thùng than dưới mái lò.'),
 ('libraryFinal','Thư viện','Ba chồng sách đóng bìa màu trên bục gỗ cạnh cửa.'),
 ('dockFinal','Bến cá','Lưới mắc qua mép sàn, phao gỗ và giỏ cá sát thùng.'),
 ('gateFinal','Long Môn','Đèn sắt ốp kính lệch khỏi huy hiệu trên cờ.'),
 ('roofFinal','Mái đá ban đêm','Giảm sắc lam trên mái đá, giữ độ ấm của cửa sổ.'),
 ('wellFinal','Giếng đá','Tách mái bảng tin và giếng, cập nhật cả vùng va chạm.'),
 ('noonDial','Tháp đồng hồ · 08:15','Kim giờ và phút dùng chung cho cả hai mặt tháp.'),
 ('duskDial','Tháp đồng hồ · 17:35','Đèn dọc phố lần lượt lên sáng trong lúc chuyển buổi.'),
 ('nightDial','Tháp đồng hồ · 21:10','Kim đồng hồ dừng tại mốc đêm.')]
for key,_,_ in pairs:
    for folder in (out,out/'before'):
        assert (folder/f'view_{key}.png').is_file()
spots=[s[0] for s in json.loads((out.parent/'src'/'world.json').read_text(encoding='utf-8'))['spots']]
html="""<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bạch Ngọc Kinh · R9 | Phố bên sông</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0f171a;color:#faefd8;font:16px/1.45 'Segoe UI',sans-serif}main{width:min(95%,1520px);margin:34px auto 70px}
header,nav,footer,.bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header,.bar{justify-content:space-between}
h1,h2,h3,p,figure{margin:0}h1,h2{font:normal clamp(26px,3vw,42px)/1.3 Georgia,serif}h2{font-size:28px}small,.gold{color:#efc47b}small{letter-spacing:.16em;text-transform:uppercase;font-size:12px;font-weight:600}
header{border-bottom:1px solid #354043;padding-bottom:18px}p{color:#b4c4c6}
a,button{font:inherit;text-decoration:none;color:#f7d69b;cursor:pointer}
nav button,header a,.bar button{border:1px solid #636054;padding:8px 14px;color:#f7deb1;background:#1b262a;font-size:14px;border-radius:5px}
nav button:focus-visible,nav button:hover,header a:hover,.bar button:hover{border-color:#f1c67c}
nav button[aria-pressed=true],header a:last-child{color:#291d19;background:#f4c77e;border-color:#f5cf97}
nav{padding:18px 0;gap:7px}nav button{padding:7px 10px}
.pair,.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
img,video{width:100%;display:block;aspect-ratio:16/9;object-fit:contain;background:#090e10}
.pair a{position:relative}.pair span{position:absolute;top:12px;left:12px;font-size:13px;line-height:1;background:#0e181cf5;padding:8px 11px;border-left:3px solid #aabcbb;color:#fef3e2}.pair a+a span{border-color:#ffa844}
.bar{margin:20px 0 32px}.bar p{margin-top:5px}.bar div+div{display:flex;align-items:center;gap:13px;color:#b4c4c6}.bar button{font-size:20px;padding:3px 16px}
.extra{display:grid;grid-template-columns:1.2fr 1fr;gap:20px;border-block:1px solid #384342;padding:24px 0;margin-bottom:24px}
h3{font-weight:500;font-size:18px;margin-bottom:10px}.extra p{margin-top:10px;font-size:14px}
.grid{grid-template-columns:repeat(5,1fr);margin-top:14px}.grid p{font-size:14px;margin-top:6px}footer{margin-top:28px;color:#a7b5b5;font-size:13px}
@media(max-width:880px){.pair,.extra{grid-template-columns:1fr}.grid{grid-template-columns:repeat(2,1fr)}main{margin-top:18px}.bar{margin-top:12px}nav{flex-wrap:nowrap;overflow-x:auto}nav button{white-space:nowrap}}
#board{display:none}body.print main{display:none}body.print #board{display:block;margin:0;padding:30px;width:1640px}
#board h1{font-size:35px}#board .pair{gap:12px}
#board h3{margin:14px 0 7px;font-size:21px;font-weight:600;color:#efc47b}#board header{padding-bottom:13px}
</style><main>
<header><div><small>R9 &nbsp; / &nbsp; Bước 3–6</small><h1>Bạch Ngọc Kinh</h1></div>
<div style="display:flex;gap:10px"><a href="R9_HoanThien.mp4">Xem phim · 20 giây</a><a href="../index.html">Vào làng →</a></div></header>
<nav aria-label="Góc máy"></nav><div class="pair" id="compare"></div>
<div class="bar"><div aria-live="polite"><h2 id="title"></h2><p id="note"></p></div>
<div><button id="prev" aria-label="Ảnh trước">←</button><span id="counter"></span><button id="next" aria-label="Ảnh tiếp">→</button></div></div>
<section class="extra"><div><h3>Qua hai bờ · 20 giây</h3><video controls playsinline preload="metadata" poster="view_forgeFinal.png" src="R9_HoanThien.mp4"></video><p>Âm thanh trong game · Tai nghe stereo giúp phân biệt vị trí guồng nước, thác và lò rèn.</p></div>
<div><h3>Lời chào đầu phố</h3><a href="Greet.png"><img src="Greet.png" alt="Cô bán bánh chào hai nhân vật"></a><p>Đến gần dưới 2 m. Nhấn E hoặc chạm nhân vật khi thấy <a href="E.png">dấu E</a>. Nhấn N để đổi buổi, V để bật hoặc tắt âm.</p></div></section>
<h2>Mười điểm ban ngày</h2><div class="grid"></div>
<footer>Ảnh gốc 1920 × 1080 · Mở từng ảnh để soi pixel. Dùng phím trái và phải để đổi cặp ảnh.</footer></main>
<div id="board"><header><h1>Bạch Ngọc Kinh &nbsp; <span class="gold">/ &nbsp;R9</span></h1><span>Trái &nbsp;·&nbsp; Bước 2 đã duyệt &nbsp; &nbsp; / &nbsp; &nbsp; Phải &nbsp;·&nbsp; Hoàn thiện bước 6</span></header></div>
<script>
const pairs=PAIRS,spots=SPOTS,$=s=>document.querySelector(s)
const item=i=>['before/',''].map((d,j)=>{
 const src=d+'view_'+pairs[i][0]+'.png'
 return '<a href="'+src+'"><img src="'+src+'" alt="'+pairs[i][1]+'"><span>'+(j?'Sau · R9':'Trước · Bước 2')+'</span></a>'
}).join('')
if(location.search==='?board'){
 document.body.classList.add('print')
 for(const i of [0,5,6,8])$('#board').insertAdjacentHTML('beforeend','<h3>'+pairs[i][1]+'</h3><div class="pair">'+item(i)+'</div>')
}else{
 let current=0
 function select(i){
   current=(i+pairs.length)%pairs.length
   const [,label,detail]=pairs[current]
   $('#title').textContent=label;$('#note').textContent=detail
   $('#compare').innerHTML=item(current)
   $('#counter').textContent=(current+1)+' / '+pairs.length
   Array.from($('nav').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===current))
   $('nav').children[current].scrollIntoView({inline:'nearest',block:'nearest'})
 }
 pairs.forEach(([,name],i)=>{
  const b=document.createElement('button')
  b.textContent=name;b.onclick=()=>select(i);$('nav').append(b)
 })
 $('#prev').onclick=()=>select(current-1);$('#next').onclick=()=>select(current+1)
 document.onkeydown=e=>{if(e.target.tagName!=='VIDEO'&&['ArrowRight','ArrowLeft'].includes(e.key))select(current+(e.key==='ArrowRight'?1:-1))}
 spots.forEach((name,i)=>{
  const file='view_day'+i+'.png'
  $('.grid').insertAdjacentHTML('beforeend','<a href="'+file+'"><img alt="'+name+'" src="'+file+'"><p>'+name+'</p></a>')
 })
 select(0)
}
</script></html>"""
(out/'R9_Duyet.html').write_text(html.replace('PAIRS',json.dumps(pairs,ensure_ascii=False)).replace('SPOTS',json.dumps(spots,ensure_ascii=False)),encoding='utf8')
