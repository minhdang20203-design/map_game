# Bạch Ngọc Kinh · Đền thờ R10.3

**Bản đã chốt** · [Danh sách bản đồ](../README.md) · [Đền thờ R9](../BachNgocKinh_Medieval_HD2D_R9/) · [Riverside 04](../M01_Riverside/)

[Tải index.html](https://github.com/minhdang20203-design/map_game/raw/refs/heads/main/BachNgocKinh_Medieval_HD2D_R10_Riverside_03/index.html) rồi mở trong Chrome có WebGL 2. Tệp đã nhúng mã game và tài nguyên để chơi ngoại tuyến.

[Video 12 giây](proof/Gio_tren_tan_la.mp4) · [Toàn cảnh](proof/view_map.png) · [Cận tán cây](proof/view_oak.png) · [Cỏ ven đường](proof/view_walk.png) · [Kiểm thử](HANDOFF.md)

![So sánh tán cây và cỏ của R10.2 với R10.3](proof/R10_3_TanCay_Co.png)

## Xem ảnh và dựng lại

Sau khi tải cả thư mục, mở [So_sanh.html](proof/So_sanh.html) để kéo so sánh 14 cặp ảnh, hoặc [Doi_chieu_M01.html](proof/Doi_chieu_M01.html) để xem ảnh đền thờ cạnh ảnh Riverside 04. Các trang ảnh dùng tệp PNG đi kèm.

Để dựng lại game, chạy `python scripts/build.py` trong thư mục này. Dữ liệu cây, bụi và đá từ Blender đã có trong [assets_source](assets_source/). Hai công cụ chụp lại ảnh đối chiếu và đo hiệu năng giữa các phiên bản cần thêm bản R10.2 cục bộ như mô tả trong [HANDOFF.md](HANDOFF.md).

Đối chiếu tệp trong thư mục với [SHA256SUMS.txt](SHA256SUMS.txt). SHA-256 của bản chơi đã duyệt là `ae702b702f572642ca759282309eb07e0b90b01021301f4592b76af46f0f3853`.
