"""Export a human-readable planning index and two tables for spreadsheet software."""
from pathlib import Path
import csv, json

root=Path(__file__).resolve().parents[1]
p=json.loads((root/'data/layout.json').read_text('utf8'))
def table(name,rows):
    with (root/'data'/name).open('w',encoding='utf-8-sig',newline='') as fh:
        csv.writer(fh,lineterminator='\n').writerows(rows)
sites=[(i,z,n,x,y,'island' if i==9 else 'mainland') for i,(z,pts) in enumerate(p['zones'],1) for n,x,y in pts]
table('sites.csv',[('zone_id','zone','site','x_m','y_m','component'),*sites])
table('lots.csv',[('id','lot','left','top','right_exclusive','bottom_exclusive','width_m','depth_m','area_m2'),*[(i,n,l,t,r,b,r-l,b-t,(r-l)*(b-t)) for i,(n,l,t,r,b) in enumerate(p['lots'],1)]])
rows=['# Tra cứu tọa độ 01D','',
      '[Hướng dẫn](HANDOFF.md) · [36 điểm](data/sites.csv) · [29 lô](data/lots.csv) · [Dữ liệu đầy đủ](data/layout.json)','',
      'Đơn vị là mét. Gốc ở góc trên trái. X tăng sang phải, Y tăng xuống dưới. Cạnh phải và dưới của hình chữ nhật nằm ngoài vùng. Tên công trình chỉ mục đích dự kiến của lô.','',
      '## Chín vùng','',
      '| Mã | Vùng | Điểm (X, Y) |','|---|---|---|']
for i,(z,pts) in enumerate(p['zones'],1):
    pic=next((root/'proof').glob(f'{i:02d}_*.png'))
    rows.append(f'| {i} | [{z}](proof/{pic.name}) | '+ ' · '.join(f'{s} ({x}, {y})' for s,x,y in pts)+' |')
rows+=['','## Lô chờ xây dựng','','| Mã | Lô | Góc trên trái | Góc dưới phải | Rộng × sâu | m² |','|---|---|---|---|---|---|']
for i,(name,l,t,r,b) in enumerate(p['lots'],1):
    rows.append(f'| {i:02d} | {name} | {l}, {t} | {r}, {b} | {r-l} × {b-t} | {(r-l)*(b-t)} |')
rows+=['','## Cầu, bậc và bến','','| Loại | Tên hoặc số | Góc trên trái | Góc dưới phải | Rộng × sâu |','|---|---|---|---|---|']
for key,k in [('bridges','Cầu'),('gates','Bậc'),('piers','Sàn bến')]:
    for j,(l,t,r,b,*desc) in enumerate(p[key],1):
        rows.append(f'| {k} | {desc[-1] if desc else j} | {l}, {t} | {r}, {b} | {r-l} × {b-t} |')
rows+=['','Một bến có thể ghép từ nhiều sàn. Chỉnh dữ liệu tại [plan.py](source/plan.py), rồi dựng lại để đồng bộ bảng và bản đồ.','']
(root/'TOA_DO.md').write_text('\n'.join(rows),encoding='utf8',newline='\n')
