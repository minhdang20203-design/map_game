"""Trace the packaged terrain back to the PNGs in the user's local Harvest catalog."""
from render import *
from collections import Counter
from html import escape
from PIL import Image
import hashlib,json
lib=SRC/'library'
def sha(data):return hashlib.sha256(data).hexdigest()
@lru_cache(None)
def original(i):
 k=list(files)[i]
 name=lib/k
 assert sha(name.read_bytes())==files[k][-1],name
 return Image.open(name).convert('RGBA')
def page():
 return """<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>01D · Nguồn texture Harvest</title><style>
*{box-sizing:border-box}body{background:#0b2021;color:#fff1d7;font:16px/1.55 Segoe UI,Arial,sans-serif;margin:25px auto;width:min(96%,1380px)}
a{color:#ffe0a8;text-decoration:none}h1{font-size:clamp(24px,3vw,40px);margin:18px 0 0}p{margin:8px 0;color:#c4d4d0}
header,nav{display:flex;flex-wrap:wrap;align-items:center;gap:12px}nav{position:sticky;top:0;padding:10px 0;background:#0b2021}
input,select{font:inherit;max-width:100%;padding:8px 11px;border-radius:7px;background:#193635;color:#fff3cf;border:1px solid #60827a}
#list{display:grid;gap:13px;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr))}article{background:#163032;border:1px solid #355957;border-radius:9px;padding:12px;overflow-wrap:anywhere}article small{font-size:13px;display:block;color:#b6d2c9}
section{display:grid;place-items:center;background:#26423f;height:144px;margin-bottom:10px;border-radius:6px}
img{max-height:140px;max-width:100%;image-rendering:pixelated}strong{color:#ffdf99}a:hover{text-decoration:underline}
</style><header><a href="duyet.html">← Xem toàn cảnh</a> · <a href="index.html">Bản đồ</a> · <a href="proof/provenance.json">Kết quả kiểm tra</a> · <a href="source/harvest.json">Dữ liệu nguồn</a></header>
<h1>01D · Texture Harvest</h1><p id="totals"></p><p>Chọn ảnh để xem kích thước gốc. Mỗi mã là vị trí trong danh mục Harvest của dự án, bắt đầu từ 0. Tọa độ tính từ góc trên trái, trước khi xoay lại khung trong atlas.</p>
<nav><input type="search" id="search" placeholder="Tìm tên ảnh hoặc mã" aria-label="Tìm texture"><select id="filter" aria-label="Lọc theo lớp"><option value="">Tất cả các lớp</option></select><a href="#top" id="count"></a></nav>
<div id="list"></div><script>
const bank=__JSON__,keys=Object.keys(bank),$=x=>document.getElementById(x);
$('totals').textContent=keys.length+' mẫu trích từ '+new Set(Object.values(bank).map(e=>e.id)).size+' tệp nguồn đã đối chiếu từng pixel.';
for(const role of new Set(Object.values(bank).map(e=>e.role)))$('filter').add(new Option(role,role));
const nodes=[];
for(const k of keys){
 let a=bank[k],o=document.createElement('article'),[x,y,r,b]=a.source_rect,w=a.unpack_ccw?b-y:r-x,h=a.unpack_ccw?r-x:b-y;
 let ref='source/native/'+k+'.png';
 o.innerHTML='<a href="'+ref+'"><section><img alt="'+k+'" width="'+w*2+'" src="'+ref+'"></section><strong>#'+a.id+' · '+k+'</strong></a><small>'+a.role+' · '+w+' × '+h+' px</small><p>'+a.file.split('/').pop()+'</p><small>'+ (a.frame||'') +' · ('+x+', '+y+') → ('+r+', '+b+')</small>';
 $('list').append(o);nodes.push([a.role,(a.file+' '+k+' '+a.frame+' '+a.id).toLowerCase(),o])
}
function filter(){let n=0;for(const [role,info,o] of nodes){o.hidden=!!(($('filter').value&&$('filter').value!=role)||!info.includes($('search').value.trim().toLowerCase()));if(!o.hidden)n++}$('count').textContent=n+' mẫu'}
$('search').oninput=filter;$('filter').onchange=filter;filter()
</script></html>""".replace('__JSON__',json.dumps(catalog,ensure_ascii=False))
if __name__=='__main__':
 files=read(lib/'assets.json')
 assert len(files)==5046
 assert set(catalog)=={p.stem for p in (SRC/'native').glob('*.png')}
 checked=0; errors=[];px=0
 for name,c in catalog.items():
  try:
   i=c['id'];k=list(files)[i]
   assert k==c['file'] and c['source_sha256']==files[k][-1]
   x,y,r,b=c['source_rect']
   rgba=np.asarray(original(i))[y:b,x:r]
   if c['unpack_ccw']:rgba=np.rot90(rgba)
   assert np.array_equal(rgba,np.asarray(tex(name)))
   checked+=1;px+=rgba.shape[0]*rgba.shape[1]
  except Exception as e:errors.append([name,str(e)])
 assert not errors,errors
 dst=read(SRC/'placement.json')
 # Input hashes pin the imported layout. Later changes are reported separately.
 pin=read(SRC/'baseline.json')
 def same(p):
  # Git checks text files out with platform-specific line endings.
  raw=(D/p).read_bytes()
  if p.endswith('.json'):raw=raw.replace(b'\r\n',b'\n')
  return sha(raw)==pin[p]
 # Save trail for manual inspection. Whole-catalog count does not equal files used.
 out=dict(checked=checked,rgba_pixels=px,sources=len({c['file'] for c in catalog.values()}),
  library_entries=len(files),mismatches=errors,roles=dict(Counter(c['role'] for c in catalog.values())),
  object_positions=len(dst),tree_positions=sum(o[4]==1 for o in dst),
  original_terrain_and_navigation=same('data/terrain.npz'),original_layout=same('data/layout.json'),original_placement=same('source/placement.json'),
  source_path='source/library/assets.json',manifest='source/harvest.json')
 (D/'nguon.html').write_text(page(),'utf8')
 (PROOF/'provenance.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),'utf8')
 print(checked,px,out['sources'],out['tree_positions'])
