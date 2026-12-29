# map_game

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
