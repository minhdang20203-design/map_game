# map_game

| Bản đồ | Phiên bản | Nội dung |
| --- | --- | --- |
| [M01 · Riverside Bắc – Nam](M01_Riverside/) | 04 · Blender | Cảnh gốc qua Git LFS, texture, 3 ảnh toàn cảnh và 30 góc chi tiết |
| [Bạch Ngọc Kinh · Đền thờ](BachNgocKinh_Medieval_HD2D_R10_Riverside_03/) | **R10.3 · Đã chốt** | Bản chơi ngoại tuyến, cây và cỏ theo Riverside 04, mã nguồn, ảnh và video |
| [Bạch Ngọc Kinh · Đền thờ](BachNgocKinh_Medieval_HD2D_R9/) | R9 · Bản lưu | Bản chơi ngoại tuyến, mã nguồn và kiểm thử |
| [Nhân vật 8 hướng · Bộ 4 nhân vật](NhanVat_8Huong/) | **Đã chốt · 128×128** | Trọn bộ 4 nhân vật đi bộ 8 hướng (Bạch Long, Ivory, Thánh Nữ Kính Màu, Bạch Ngưng Băng), sân test ngoại tuyến và ảnh gốc |

## M01 · Riverside

[Toàn tuyến](M01_Riverside/00_ToanCanh/00_All.png) · [Thị trấn](M01_Riverside/01_Bac_ThiTran/) · [Thác và đèo đá](M01_Riverside/02_Bac_CaoNguyen/) · [Lối nối Bắc – Nam](M01_Riverside/03_Trung_LoiNoi/) · [Rừng và hồ sen](M01_Riverside/04_Nam_Rung/) · [Xóm chài và cửa biển](M01_Riverside/05_Nam_Bien/)

[![Góc 03 · Cối xay và cầu đá](M01_Riverside/01_Bac_ThiTran/03_Mill.png)](M01_Riverside/)

## Bạch Ngọc Kinh · Đền thờ

### R10.3 · Bản đã chốt

[Thư mục R10.3](BachNgocKinh_Medieval_HD2D_R10_Riverside_03/) · [Tải bản chơi ngoại tuyến](https://github.com/minhdang20203-design/map_game/raw/refs/heads/main/BachNgocKinh_Medieval_HD2D_R10_Riverside_03/index.html) · [Video 12 giây](BachNgocKinh_Medieval_HD2D_R10_Riverside_03/proof/Gio_tren_tan_la.mp4) · [Báo cáo kiểm thử](BachNgocKinh_Medieval_HD2D_R10_Riverside_03/HANDOFF.md)

Mở tệp `index.html` đã tải trong Chrome có WebGL 2. Các phím điều khiển giống R9.

[![Tán cây bên bậc thang và cỏ ven đường ra bến, trước và sau khi nâng cấp](BachNgocKinh_Medieval_HD2D_R10_Riverside_03/proof/R10_3_TanCay_Co.png)](BachNgocKinh_Medieval_HD2D_R10_Riverside_03/)

### R9 · Bản lưu

[Mở thư mục dự án](BachNgocKinh_Medieval_HD2D_R9/) · [Xem kết quả kiểm thử và ảnh gốc](BachNgocKinh_Medieval_HD2D_R9/HANDOFF.md)

![Sân Giáo Đường, tán cây, cổng thành về đêm và bến câu cá](BachNgocKinh_Medieval_HD2D_R9/proof/R9_Cong_Va_Ben.jpg)

#### Chơi R9 ngoại tuyến

Tải [index.html](BachNgocKinh_Medieval_HD2D_R9/index.html) bằng nút **Download raw file** trên GitHub, rồi mở tệp đã tải trong Chrome có WebGL 2. Tệp đã chứa mã game và tài sản cần để chơi.

| Thao tác | Phím |
| --- | --- |
| Di chuyển | WASD, phím mũi tên hoặc nhấp chuột |
| Chạy | Giữ Shift |
| Chào dân làng | E |
| Đổi nhân vật | P |
| Đổi buổi | N |
| Mở bản đồ | M |
| Tham quan tự động | T |

#### Dựng lại R9 từ mã nguồn

Chạy từ thư mục gốc của repo với Python 3.

```sh
cd BachNgocKinh_Medieval_HD2D_R9
python scripts/build.py
```

Muốn chạy các bài kiểm thử trong [HANDOFF](BachNgocKinh_Medieval_HD2D_R9/HANDOFF.md), cài thêm `websocket-client` cho Python. Nếu Chrome nằm ngoài đường dẫn mặc định trên Windows, đặt biến môi trường `CHROME` trỏ đến tệp thực thi.

## Nhân vật 8 hướng · Bộ 4 nhân vật đã chốt

[Mở thư mục nhân vật](NhanVat_8Huong/) · [Tải sân đi thử 8 hướng ngoại tuyến](https://github.com/minhdang20203-design/map_game/raw/refs/heads/main/NhanVat_8Huong/index.html) · [Ảnh đối chiếu tỉ lệ 4 hướng](NhanVat_8Huong/preview/All4_Heroines_4Dir_Scale.png)

Gồm trọn bộ 4 nhân vật đã chốt chuẩn `1024×1024` RGBA (`8×8` ô `128×128`, `footY = 118`, `9 FPS`): [Bạch Long](NhanVat_8Huong/01_BachLong_DragonMaiden/), [Ivory](NhanVat_8Huong/02_Ivory_LunaMaiden/), [Thánh Nữ Kính Màu](NhanVat_8Huong/03_ThanhNuKinhMau_SeraphSaintess/) và [Bạch Ngưng Băng](NhanVat_8Huong/04_BachNgungBang_BaiNingBing/).

[![Đội hình 4 nhân vật đi bộ đồng bộ hướng SE ở 9 FPS](NhanVat_8Huong/preview/All4_Heroines_SE_Walk_9FPS.gif)](NhanVat_8Huong/)
