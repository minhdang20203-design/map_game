# Nhân vật 8 hướng · Bộ 4 nhân vật đã chốt

[Tải sân đi thử 8 hướng ngoại tuyến (4 nhân vật)](https://github.com/minhdang20203-design/map_game/raw/refs/heads/main/NhanVat_8Huong/index.html) · [Ảnh đối chiếu tỉ lệ 4 hướng](preview/All4_Heroines_4Dir_Scale.png) · [GIF đội hình 4 nhân vật](preview/All4_Heroines_SE_Walk_9FPS.gif)

Mở tệp `index.html` đã tải trực tiếp bằng Chrome hoặc Edge (không cần server, đã nhúng sẵn cả 4 bộ sprite sheet).

| Phím / Nút | Chức năng |
| --- | --- |
| `WASD` hoặc phím mũi tên | Di chuyển 8 hướng (`S, SE, E, NE, N, NW, W, SW`) |
| Giữ `Shift` | Chạy nhanh (`12 FPS`) |
| `1`, `2`, `3`, `4` hoặc `P` | Đổi nhanh giữa 4 nhân vật |
| **Đội hình 4 NV** | Cho cả 4 nhân vật đi bộ đồng bộ song song |

![Đội hình 4 nhân vật đi bộ đồng bộ hướng SE ở 9 FPS](preview/All4_Heroines_SE_Walk_9FPS.gif)

## Danh sách 4 nhân vật đã chốt

| # | Nhân vật | Thư mục | Sprite Sheet (`1024×1024` RGBA) | Ảnh gốc / 3-View Master | GIF 8 hướng (`9 FPS`) | PPU |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Bạch Long** (Dragon Maiden) | [01_BachLong_DragonMaiden/](01_BachLong_DragonMaiden/) | [S_DragonMaiden_Walk_Iso8_128.png](01_BachLong_DragonMaiden/S_DragonMaiden_Walk_Iso8_128.png) | [DragonMaiden_Ref.jpg](01_BachLong_DragonMaiden/DragonMaiden_Ref.jpg) | [preview_8dir_9fps.gif](01_BachLong_DragonMaiden/preview_8dir_9fps.gif) | `67.6` |
| 2 | **Ivory** (Luna Maiden) | [02_Ivory_LunaMaiden/](02_Ivory_LunaMaiden/) | [S_LunaMaiden_Walk_Iso8_128.png](02_Ivory_LunaMaiden/S_LunaMaiden_Walk_Iso8_128.png) | [LunaMaiden_Ref.jpg](02_Ivory_LunaMaiden/LunaMaiden_Ref.jpg) | [preview_8dir_9fps.gif](02_Ivory_LunaMaiden/preview_8dir_9fps.gif) | `70.6` |
| 3 | **Thánh Nữ Kính Màu** (Seraph Saintess · 6 Cánh) | [03_ThanhNuKinhMau_SeraphSaintess/](03_ThanhNuKinhMau_SeraphSaintess/) | [S_SeraphSaintess_Walk_Iso8_128.png](03_ThanhNuKinhMau_SeraphSaintess/S_SeraphSaintess_Walk_Iso8_128.png) | [SeraphSaintess_MASTER_3View_LOCKED.png](03_ThanhNuKinhMau_SeraphSaintess/SeraphSaintess_MASTER_3View_LOCKED.png) | [preview_8dir_9fps.gif](03_ThanhNuKinhMau_SeraphSaintess/preview_8dir_9fps.gif) | `67.6` |
| 4 | **Bạch Ngưng Băng** (Bai Ning Bing) | [04_BachNgungBang_BaiNingBing/](04_BachNgungBang_BaiNingBing/) | [S_BaiNingBing_Walk_Iso8_128.png](04_BachNgungBang_BaiNingBing/S_BaiNingBing_Walk_Iso8_128.png) | [BaiNingBing_MASTER_3View.png](04_BachNgungBang_BaiNingBing/BaiNingBing_MASTER_3View.png) | [preview_8dir_9fps.gif](04_BachNgungBang_BaiNingBing/preview_8dir_9fps.gif) | `67.6` |

![Đối chiếu tỉ lệ và chất lượng pixel của 4 nhân vật theo 4 hướng chính](preview/All4_Heroines_4Dir_Scale.png)

## Thông số chuẩn đưa vào Game Engine (Unity / Godot / Web)

- **Định dạng lưới:** `1024 × 1024 px` RGBA trong suốt, chia lưới đều `8 cột × 8 hàng` (`128 × 128 px` mỗi khung hình).
- **Thứ tự hàng (`rowOrder` từ trên xuống):** `0: S`, `1: SE`, `2: E`, `3: NE`, `4: N`, `5: NW`, `6: W`, `7: SW`.
- **Điểm chạm đất (Pivot):** `footY = 118` tính từ đỉnh ô `128×128` → Unity Normalized Pivot `(0.5, 0.078125)`.
- **Filter / Nén:** `Point (no filter)` / `Nearest`, tắt Mipmaps, tắt nén mất chi tiết (`None`).
- **Tốc độ hoạt ảnh:** Đi bộ `9 FPS`, chạy `12 FPS`. Mỗi thư mục nhân vật đều kèm tệp `*.meta.json` chứa thông số và kiểm định từng hướng.
