# Bàn giao World Map 01D · Miền Sông

[Toàn cảnh](proof/01D_9_vung.png) · [Đất dự kiến](proof/01D_Dat_du_kien.png) · [Tọa độ chi tiết](TOA_DO.md) · [Cách tải](README.md)

## Bắt đầu từ đây

Đây là bản đồ 2D chạy ngoại tuyến bằng Canvas. Tải đủ thư mục **World_Map_01D** rồi mở **index.html** để kiểm tra. Máy chỉ xem bản đồ không cần Python, Blender, Unity, Git LFS hay máy chủ. Để sửa, tạo nhánh làm việc riêng, đọc [plan.py](source/plan.py) và chạy thử một lần trước khi đổi dữ liệu.

### Những điểm đã chốt

- Toàn cảnh luôn nằm ngang theo tỉ lệ 5:3. Giữ ô vuông khi chơi. Camera không nghiêng. Đường chính và công trình bám bốn hướng. Bờ nước, rìa rừng và gờ đá có thể uốn tự nhiên.
- Giữ bố cục [phác thảo 01D](proof/01D_Bo_cuc_da_chot.png), chủ yếu là đồng bằng, có ít vách và bậc. Bậc trên đường không thêm tường hai bên. Vị trí các vùng là mốc quy hoạch. Sprite khi lên bản đồ có thể lặp, lật, đổi kích thước, cắt theo đường bờ và ghép bằng độ trong suốt có sẵn.
- Toàn bộ ảnh địa hình và vật thể phải lấy từ kho Harvest đã cung cấp. Nếu thiếu mẫu, ghi lại tên lớp cần bổ sung và hỏi trước. Không vẽ tạm, đổi màu hay đưa ảnh minh họa vào làm nền. Các nhãn, lưới và màu đánh dấu lô là giao diện riêng.
- Chưa đặt công trình, kể cả nhà ở, chợ và đền. 29 lô chỉ ghi nhận ý định quy hoạch. Về sau, người chơi có thể đặt vật phẩm theo điều kiện từng ô trên toàn bản đồ. Chưa triển khai luật xây dựng hay lưu trạng thái.

### Bố cục

| Vùng | Vai trò và mốc chính |
|---|---|
| Thị trấn | Trung tâm lệch đông, đường lát đá, quảng trường và các lô dịch vụ |
| Nông trại | Phía tây thị trấn, lõi trống 128 × 96 m, đường ra đồng và bờ kênh |
| Đầm Tây | Rừng tối, đầm và lối bãi lầy ở mép tây |
| Đồng Cỏ Bình Minh | Đồng cỏ tây bắc, hai thác đầu nguồn và các bậc thấp |
| Làng Bắc | Phía bắc thị trấn, lô làng và trại săn |
| Rừng Đông | Rìa đông bắc, trại gỗ và lối xuống sông |
| Đền Thờ | Bờ đông, nền đền, cây hoa, hai cầu đá nối về phía tây |
| Riverside | Bán đảo phía nam, ruộng, làng chài, bãi biển và bến |
| Đảo Tàn Tích | Đảo tây nam, ba điểm nối được với nhau. Chưa có tuyến thuyền sang đất liền |

[sites.csv](data/sites.csv) dùng tọa độ điểm đến. [lots.csv](data/lots.csv) ghi từng lô và diện tích. Mở bằng Excel với UTF-8 và dấu phẩy. Hai bảng này được xuất tự động, chỉnh trong nguồn rồi xuất lại.

<a id="dung-lai"></a>
## Dựng lại

Môi trường đã chạy là Windows, Python 3.13.9 64 bit, NumPy 2.4.4, SciPy 1.16.3, Pillow 12.0.0 với libwebp 1.6.0 và websocket-client 1.8.0. Cài gói một lần bằng Internet hoặc kho wheel của máy. Dựng bản đồ chỉ dùng dữ liệu nội bộ. Nên để trống vài GB cho môi trường, vùng tạm, ảnh và ZIP.

Chạy PowerShell tại thư mục chứa **rebuild.py**. Có thể thay `py -3.13` bằng đường dẫn Python 3.13 trên máy.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -B rebuild.py --check
.\.venv\Scripts\python.exe -B rebuild.py --package
```

Trên macOS/Linux có thể thử `python3.13 -m venv .venv` và dùng `.venv/bin/python` cho ba lệnh sau. Đặt biến môi trường **CHROME** thành đường dẫn tuyệt đối tới trình duyệt Chromium hoặc Chrome nếu nằm ngoài vị trí mặc định Windows. Chưa thử hệ điều hành khác.

| Lệnh sau khi kích hoạt môi trường | Kết quả |
|---|---|
| `python -B rebuild.py --check` | Đọc dữ liệu có sẵn, kiểm tra 540 ảnh, nguồn, atlas, các đường đi và báo cáo Chrome đã lưu. Không chạy lại Chrome hoặc dựng lại. |
| `python -B rebuild.py` | Tính địa hình, cây, va chạm, cắt ảnh, dựng nền, chụp qua Chrome, dựng đối chiếu 540 mảnh và xuất bảng. Ghi đè các tệp sinh tự động. |
| `python -B rebuild.py --no-browser` | Dựng và đối chiếu nền, dùng lại báo cáo trình duyệt đã lưu. Ảnh chụp các góc chưa cập nhật. |
| `python -B rebuild.py --package` | Dựng và kiểm thử đầy đủ rồi tạo ZIP và SHA-256 ở **dist/**. |
| `python -B source/package.py` | Đóng gói kết quả đã kiểm thử gần nhất. Chỉ dùng nếu không sửa gì sau lần kiểm thử đó. |

Không chạy Python với cờ tối ưu `-O` vì bộ kiểm thử dùng `assert`. Nếu thiếu RAM, giảm số tiến trình trong **source/build.py** và **source/check.py**. Nếu Chrome không khởi động, kiểm tra đường dẫn và quyền mở trình duyệt. Nếu file WebP khác byte giữa hai máy, so sánh phiên bản Pillow và libwebp, sau đó kiểm tra ảnh giải mã trước khi kết luận bản đồ thay đổi.

## Sửa đúng lớp

| Nguồn | Trách nhiệm |
|---|---|
| [plan.py](source/plan.py) | Điểm điều khiển bờ biển, sông, đầm, rừng, đường, cầu, bến, lô, vách, thác và điểm đến |
| [survey.py](source/survey.py) | Tính các lớp không gian ở bước 0,25 m. Xác định bờ, lòng sông, đường, lô, mặt vách, bậc, sàn và mặt đất. |
| [inputs](source/inputs/) | Hai mặt nạ phân loại nước và tán cây trong classes.npz, cùng tham số uốn dòng nước của Đồng Cỏ 09.1. Chỉ chi phối hình học. |
| [geometry.py](source/geometry.py) | Đặt cây và chi tiết theo hạt giống 102104, chừa lối, dựng mặt nạ va chạm, kiểm tra đường và tạo dữ liệu nền. |
| [collect.py](source/collect.py) | Cắt vùng PNG, đọc atlas và xoay các khung được đóng gói xoay. Ảnh đầu vào nằm tại [library](source/library/). |
| [audit.py](source/audit.py) | Đối chiếu ảnh và từng vùng RGBA, xuất trang nguồn và so sánh dữ liệu với [mốc ban đầu](source/baseline.json). |
| [render.py](source/render.py) | Lấy điểm ảnh từ các mảnh Harvest, ghép nước, bờ, cỏ, đất, đường, vách, bậc, hai thác, cầu và bến. |
| [build.py](source/build.py) | Ghi từng mảnh WebP không mất dữ liệu, atlas vật thể, toàn cảnh và world.js. |
| [atlas.js](atlas.js) | Camera, lưới, hiển thị cây theo tọa độ chân, chuyển vùng và nạp mảnh theo khung nhìn. |
| [proof.py](source/proof.py) · [check.py](source/check.py) | Chụp trang ngoại tuyến bằng hồ sơ Chrome tạm, kiểm tra đường đi, kích thước, nguồn và khả năng tái tạo. |
| [inventory.py](source/inventory.py) | Xuất bảng tọa độ và lô đất từ layout.json. |

**Cần giữ trong Git** gồm mã, source/inputs, source/library, source/harvest.json, source/baseline.json và ba ảnh đối chiếu trong proof gồm 01D_Bo_cuc_da_chot.png, 01D_Goc_anh_2.png, 01D_Truoc.webp. Bản phát hành cũng lưu sẵn các tệp đã dựng để mở ngay. Thư mục **qa/** chỉ chứa bộ nhớ đệm có thể tạo lại. Không đưa qa, dist hoặc .venv vào commit.

### Tọa độ và lớp dữ liệu

- Gốc tây bắc (0, 0), X sang phải và Y xuống dưới. Ô (x, y) có tâm (x + 0,5, y + 0,5). Chỉ số trong mảng NumPy là [y, x]. Hình chữ nhật [l, t, r, b] gồm l và t, loại r và b.
- Điểm vẽ gốc trong **plan.py** dùng khung 1619 × 971. Hàm `pt(u,v)` làm tròn u × 960 / 1619 và v × 576 / 971 sang mét. Chiều rộng đường, độ sâu lô và chiều cao mặt vách được nhập theo mét. **farm** đã là tọa độ mét, **falls** giữ hai giá trị vị trí trong khung vẽ. Không lấy điểm ảnh trên ảnh 2560 px làm mét.
- [layout.json](data/layout.json) là kết quả quy hoạch. **zones** cho tên và điểm đến, không phải đa giác biên giới. **lots, bridges, piers, gates** lần lượt là lô, cầu, các đoạn sàn bến và cửa bậc. **ridges** chứa giới hạn X, chiều cao hình chiếu, đường đỉnh Y tính theo đơn vị 0,25 m, cửa bậc và loại vách.
- [terrain.npz](data/terrain.npz) lưu **ground**, **shelf_cm**, **shore_cm** kích thước 2304 × 3840. Khoảng cách bờ dương trên đất. Độ cao và khoảng cách bờ tính bằng cm. **base** là vật cản địa hình, **solid** tính thêm vật thể. Dùng `np.unpackbits(a, axis=1, bitorder="little")` để mở hai mặt nạ. Một ô bị chặn nếu có ít nhất một mẫu bị chặn trong 4 × 4 mẫu.
- **cells** gồm 576 hàng × 960 cột, mỗi ô một byte. Bốn bit thấp là loại nền. Bit 16 báo ô chạm nước, đầm, vách, bậc, cầu hoặc bến. Bit 32 chỉ có vật cản từ đối tượng ngoài phần chặn địa hình. Bit 64 chặn đi bộ. Kiểm tra bit 64 riêng vì mặt cầu và bậc có thể đi được.
- [placement.json](source/placement.json) lưu từng hàng `[mã, x, y, rộng_m, nhóm, bán_kính_m, lật_ngang]`. Nhóm 0 là chi tiết nền, 1 là cây, 2 là vật thể như đá, 3 là vật thể mặt nước. Bán kính dương được cộng 0,22 m khi tính va chạm. Tắt V chỉ ẩn hình, không thay đổi dữ liệu va chạm.
- **world.js** đóng gói dữ liệu chạy ngoại tuyến, cells ở dạng Base64. **plants.png** là atlas của 62 mẫu vật thể. **data/tiles** có 30 cột × 18 hàng. Mảnh (cx, cy) lấy số thứ tự cy × 30 + cx, ba chữ số từ 000 đến 539. Mỗi mảnh phủ 32 × 32 m. Nền lấy 16 mẫu ảnh/m rồi phóng 2 lần bằng nearest-neighbor thành 1024 × 1024 px. Lưới hiển thị gốc vẫn là 32 × 32 px mỗi mét.

| Mã | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Nền | Cỏ | Nền | Cát | Ruộng | Đường đất | Đá lát | Lô | Đất đầm | Nước | Đầm | Vách | Bậc | Cầu | Bến |

Ví dụ đọc lõi nông trại và kiểm tra một ô bằng Python từ thư mục bản đồ.

```python
import numpy as np
with np.load("data/terrain.npz", allow_pickle=False) as terrain:
    cells = terrain["cells"]
    assert np.all(cells[199:295, 235:363] == 3)
    value = int(cells[244, 308])
    print(value & 15, bool(value & 64))
```

## Tiếp tục công việc

1. **Dời lô** trong `lots` của plan.py. Mỗi hàng là tên, tọa độ giữa cạnh dưới trong khung vẽ, rộng và sâu theo mét. Lô Hội mạo hiểm hiện chiếm [535, 190, 562, 210], tương ứng 27 × 20 ô. Dời cả điểm đến ở **zones** nếu cần. Chừa ô ngay trước cửa. Dựng lại và mở P + G để soát.
2. **Chỉnh sông, đường, cầu** trong rivers, trails, roads và spans. Kiểm tra lớp mặt nạ bờ trong survey.py. Cầu gỗ tự xác định hai đầu theo mặt nước, hai cầu đá phía đông có mốc kết thúc riêng trong survey.py. Kiểm tra hai bờ và tránh cho đường đâm xuống nước.
3. **Chỉnh bậc** tại benches theo đường đỉnh vách, chiều cao mặt vách, danh sách X đặt bậc và loại vách. Giữ bậc rộng 6 m hoặc 10 m ở đền, có lối vào và ra. Kiểm tra hai bên là vách, khoét mặt vách ở cửa bậc và dùng mẫu stairs1–3 từ ảnh 4552. Khi dời thác, xem lại mốc định danh của thác trên trong render.py. Bốn ruộng nhỏ phía nam, sàn quảng trường và nền đền còn có tọa độ ghép riêng ở render.py.
4. **Thêm mẫu Harvest** sau khi duyệt. Dùng nguon.html kiểm tra trước. assets.json là chỉ mục 5.046 mục, thư mục library chỉ mang 69 PNG đã dùng kèm dữ liệu giải atlas. Với mục khác, cần lấy đúng ảnh có SHA-256 trùng và tệp plist tương ứng từ kho gốc. Giữ thứ tự chỉ mục từ 0. Khai báo vùng cắt ở collect.py, chạy lại collect.py rồi audit.py và xem kết quả. Với mã cây mới, bổ sung vào danh mục trước khi cho geometry.py sinh vị trí. Không sửa ảnh đã cắt để vượt kiểm tra.
5. **Khi làm gameplay**, giữ địa hình tĩnh và lớp vật thể thay đổi riêng. Với vật thể nhiều ô, xét toàn bộ hình chữ nhật, vật cản, lối cửa và trạng thái đã chiếm. Khi chặt cây hoặc tháo rào, tính lại phần cản từ đối tượng còn lại trên base. Không xóa bit chặn chỉ vì một đối tượng được gỡ. Cần thêm ID ổn định cho từng vật thể trước khi lưu game.

## Mốc nghiệm thu

[Kiểm tra dữ liệu](proof/check.json) · [Nguồn ảnh](proof/provenance.json) · [Kiểm tra trình duyệt](proof/chrome.json) · [Tuyến đường](proof/validation.json)

Bản bàn giao có 107 mẫu cắt từ 69 PNG, 35.289 vị trí gồm 4.142 cây, 24 đoạn vách, 13 bậc, 6 cầu và 2 thác. Lõi ruộng 12.288 ô thông thoáng. Kiểm tra theo bốn hướng nối 33 điểm đất liền, ba điểm đảo nằm trong một thành phần riêng. Không suy ra mọi ô trống trên toàn thế giới đều có thể đến được. Đối chiếu 540 mảnh bằng byte trong cùng môi trường. Kiểm thử Chrome xem 36 điểm và 4 kích thước cửa sổ.

Nếu chủ ý đổi số lô, số điểm, hình học hay đường đi, cập nhật đặc tả, giao diện và trường hợp kiểm thử tương ứng sau khi duyệt. Giữ lại các kiểm tra đường và độ khớp với dữ liệu. **baseline.json** đánh dấu bản gốc để phát hiện thay đổi. Không ghi đè mốc mỗi lần dựng.
