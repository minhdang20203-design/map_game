"""Collect offline proof media. Only takes PNGs from this run, never the prototype shots."""
from pathlib import Path
from html import escape
from zipfile import ZipFile, ZIP_STORED
import hashlib, json
root=Path(__file__).resolve().parents[1]
out=root/'proof'
pictures=[out/f'view_day{i}.png' for i in range(10)]
places=[spot[0] for spot in json.loads((root/'src/world.json').read_text('utf8'))['spots']]
movie=out/'R9_Buoc2_20s.mp4'
page=out/'R9_Duyet_Buoc2.html'
checks=json.loads((out/'checks.json').read_text('utf8'))
assert checks['sha256']==hashlib.sha256((root/'index.html').read_bytes()).hexdigest()
assert len(checks['life']['views'])==10 and checks['clip']['nb_frames']=='600'
items=[]
for i,(f,title) in enumerate(zip(pictures,places)):
    with f.open('rb') as stream:
        h=stream.read(24)
        assert int.from_bytes(h[16:20],'big')==1920 and int.from_bytes(h[20:24],'big')==1080
    label=escape(title)
    items.append(f'<a href="{f.name}" class="shot"><img src="{f.name}" width="1920" height="1080" alt="{label}"><span><b>{i+1:02}</b> {label}</span></a>')
doc="""<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bạch Ngọc Kinh · R9 · Dân làng và vật nuôi</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#12171c;color:#f7ead2;font-family:system-ui,sans-serif}
main{max-width:1440px;width:94%;margin:auto;padding:40px 0}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;border-block:1px solid #705b3c;padding:18px 0}
h1,h2{font-family:Georgia,serif;font-weight:400;margin:0}h1{font-size:clamp(26px,4vw,48px)}h2{font-size:30px}
small,b,.tag{color:#e6b66e;font-size:13px;font-weight:600;letter-spacing:.1em}
video{width:100%;max-height:78vh;display:block;background:#06090a;margin:26px 0 36px;aspect-ratio:16/9}
#photos{display:grid;grid-template-columns:1fr 1fr;gap:24px 16px;margin-top:20px}
a{color:inherit;text-decoration:none}a.shot{display:block;background:#1b2329;border:1px solid #3e3830}
img{width:100%;height:auto;display:block}.shot span{display:block;padding:12px 14px;font-size:17px}
b{padding-right:9px}a.shot:hover,a.shot:focus-visible{border-color:#e6b66e;color:white}
dialog{margin:auto;background:#12171c;padding:0;border:1px solid #695836;color:inherit;max-width:min(97vw,1920px);max-height:97vh}
dialog::backdrop{background:#04080bf2}dialog img{max-height:84vh;object-fit:contain}
nav{display:flex;gap:14px;align-items:center;padding:10px 14px}button{font:inherit;color:#f4dbad;background:#262e34;border:1px solid #776247;cursor:pointer;padding:6px 12px}
#title{flex:1;text-align:center}nav a{text-decoration:underline;color:#e6b66e}
@media(max-width:760px){#photos{grid-template-columns:1fr}header{align-items:start;flex-direction:column}nav{font-size:12px;gap:4px;padding:4px}button{padding:4px}}
</style><main><header><h1>Bạch Ngọc Kinh</h1><span class="tag">R9 &nbsp; ✦ &nbsp; BƯỚC 2 &nbsp; / &nbsp; DÂN LÀNG VÀ VẬT NUÔI</span></header>
<video controls playsinline preload="metadata" poster="view_day0.png" src="R9_Buoc2_20s.mp4"></video>
<header><h2>Mười điểm ban ngày</h2><small>PNG &nbsp;·&nbsp; 1920 × 1080</small></header><section id="photos">"""+"".join(items)+"""</section></main>
<dialog><img id="large" alt=""><nav><button id="prev" aria-label="Ảnh trước">←</button><span id="title"></span><a id="full" target="_blank" rel="noopener">Ảnh gốc</a><button id="next" aria-label="Ảnh sau">→</button><button id="close">Đóng</button></nav></dialog>
<script>
const el=s=>document.querySelector(s),modal=el('dialog'),photos=[...document.querySelectorAll('.shot')]
let current=0
function show(i){
 current=(i+photos.length)%photos.length
 const photo=photos[current]
 el('video').pause()
 el('#large').src=el('#full').href=photo.href
 el('#large').alt=el('#title').textContent=photo.textContent
 if(!modal.open)modal.showModal()
}
photos.forEach((a,i)=>a.onclick=e=>{e.preventDefault();show(i)})
el('#prev').onclick=()=>show(current-1)
el('#next').onclick=()=>show(current+1)
el('#close').onclick=()=>modal.close()
modal.onkeydown=e=>{if(e.key==='ArrowLeft')show(current-1);if(e.key==='ArrowRight')show(current+1)}
</script></html>"""
page.write_text(doc,encoding='utf8')
with ZipFile(out/'R9_Buoc2_Duyet.zip','w',compression=ZIP_STORED) as z:
    for f in [page,movie,*pictures]:
        z.write(f,f.name)
with ZipFile(out/'R9_Buoc2_Duyet.zip') as z:
    assert len(z.namelist())==12 and z.testzip() is None
print('Gallery, video and 10 full-sized PNGs validated')
