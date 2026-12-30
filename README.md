# map_game

| Bản đồ | Phiên bản | Nội dung |
| --- | --- | --- |
| [M01 · Riverside Bắc – Nam](M01_Riverside/) | 04 · Blender | Cảnh gốc qua Git LFS, texture, 3 ảnh toàn cảnh và 30 góc chi tiết |
| [Bạch Ngọc Kinh · Đền thờ](BachNgocKinh_Medieval_HD2D_R9/) | R9 · WebGL | Bản chơi ngoại tuyến, mã nguồn và kiểm thử |

## M01 · Riverside

[Toàn tuyến](M01_Riverside/00_ToanCanh/00_All.png) · [Thị trấn](M01_Riverside/01_Bac_ThiTran/) · [Thác và đèo đá](M01_Riverside/02_Bac_CaoNguyen/) · [Lối nối Bắc – Nam](M01_Riverside/03_Trung_LoiNoi/) · [Rừng và hồ sen](M01_Riverside/04_Nam_Rung/) · [Xóm chài và cửa biển](M01_Riverside/05_Nam_Bien/)

[![Góc 03 · Cối xay và cầu đá](M01_Riverside/01_Bac_ThiTran/03_Mill.png)](M01_Riverside/)

## Bạch Ngọc Kinh · Map đền thờ · R9

[Mở thư mục dự án](BachNgocKinh_Medieval_HD2D_R9/) · [Xem kết quả kiểm thử và ảnh gốc](BachNgocKinh_Medieval_HD2D_R9/HANDOFF.md)

![Sân Giáo Đường, tán cây, cổng thành về đêm và bến câu cá](BachNgocKinh_Medieval_HD2D_R9/proof/R9_Cong_Va_Ben.jpg)

### Chơi ngoại tuyến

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

### Dựng lại từ mã nguồn

Chạy từ thư mục gốc của repo với Python 3.

```sh
cd BachNgocKinh_Medieval_HD2D_R9
python scripts/build.py
```

Muốn chạy các bài kiểm thử trong [HANDOFF](BachNgocKinh_Medieval_HD2D_R9/HANDOFF.md), cài thêm `websocket-client` cho Python. Nếu Chrome nằm ngoài đường dẫn mặc định trên Windows, đặt biến môi trường `CHROME` trỏ đến tệp thực thi.
