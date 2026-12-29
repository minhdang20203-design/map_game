# Bạch Ngọc Kinh · R9 · Tầm nhìn, lửa cổng và bến câu

[Chơi ngoại tuyến](index.html) · [Xem nhanh bốn góc](proof/R9_Cong_Va_Ben.jpg) · [Kết quả kiểm thử](proof/checks.json)

| Sân Giáo Đường | Sau tán cây |
| --- | --- |
| [![Sân Giáo Đường](proof/view_rimCourt.png)](proof/view_rimCourt.png) | [![Sau tán cây](proof/view_rimLeaves.png)](proof/view_rimLeaves.png) |
| **Cổng thành ban đêm** | **Bến câu cá** |
| [![Cổng thành ban đêm](proof/view_fireGate.png)](proof/view_fireGate.png) | [![Bến câu cá](proof/view_castPier.png)](proof/view_castPier.png) |

Bốn ảnh PNG chụp trực tiếp từ bản dựng R9 trong Chrome ở 1920 × 1080. Mở từng ảnh để xem ở kích thước gốc.

## Nhân vật bị che đến mức nào?

Một lượt bị che khi diện tích sprite nhìn trực tiếp còn **tối đa 50%**. Một lượt được khôi phục nhờ lớp mờ khi cộng thêm các pixel bị khuất thực sự vẽ được và tổng diện tích vượt 50%. Phép đo dùng độ sâu của cảnh và đếm pixel trên GPU. Cột “che kín” là một phần của cột “bị che”.

| Phạm vi đo | Số mẫu | Bị che | Che kín | Qua ngưỡng nhờ lớp mờ | Vẫn chỉ thấy tối đa 50% |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Toàn bộ điểm đi bộ, có NPC](proof/coverage.json) | 764 | 276 | 167 | 275 | 1 |
| [Nhóm mà bài play chọn bằng tia](proof/play.json) | 294 | 273 | 167 | 273 | 0 |
| [Hai nhân vật ra vào sân Giáo Đường](proof/entry.json) | 80 | 19 | 7 | 19 | 0 |

- **Toàn bản đồ.** Phép đo bổ sung `coverage` kiểm tra nhân vật dẫn đầu trên toàn lưới ở ban ngày. 545/764 điểm có ít nhất một pixel bị che. Trong đó 276 điểm bị che từ một nửa trở lên. **Một điểm ở (13, 1) ngay sau thủ thư chỉ hiện 47,20%** (3.313/7.019 pixel trực tiếp, 0 pixel mờ). Lần đo đối chứng tại cùng vị trí cho 100% khi ẩn lớp dân làng. R9 giữ thứ tự vẽ giữa các nhân vật để tránh chồng hình lên NPC.
- **Bài play gốc.** Trong 764 điểm, có 294 điểm bị chặn ít nhất 4/8 tia hình học, nên bài gốc đo tiếp diện tích sprite ở 294 điểm đó. 21 điểm đã nhìn trực tiếp được trên 50%, 273 điểm còn lại đạt nhờ lớp mờ. Điểm sau thủ thư nằm ngoài nhóm chọn bằng tia. Các hàng trong bảng có phạm vi trùng nhau, không cộng dồn.
- **Sân Giáo Đường.** 40 khung hình × 2 người. Tính cả lớp mờ, lượt thấp nhất thấy 70,93% diện tích. Cả 1.255 mẫu mặt đường đều hợp lệ và nhân vật đi được cả hai chiều. Trong JSON, `direct`, `faded` và `total` là số pixel, nằm trong `masks` với bài `entry`.

## Thay đổi trên R9 hiện tại

- Đã áp `R9_ro_nhan_vat.patch` bằng `git apply --ignore-whitespace`. Trong `src/party.js`, phần khuất của Bạch Long và Luna có độ đục 60% và viền sáng rộng một điểm ảnh của texture. Phần lộ ra giữ nguyên, cây và công trình vẫn nguyên khối.
- `src/medieval_arch.js` và `src/effects.js` đặt hai ngọn lửa pixel 16 × 20 trên bệ sắt ở cổng. Mỗi ngọn có bốn khung, chạy ở 7,5 và 6,7 khung/giây với pha khởi đầu khác nhau. [Kiểm tra hoạt ảnh](proof/details.json) ghi nhận 58/60 lần lấy mẫu hai bên khác khung trong hai giây và cả sáu tàn lửa đều di chuyển.
- Người câu cùng ghế trong sprite ở **x = 9,48, z = 13,86**. Giỏ và vùng va chạm cùng tâm tại (10,335, 13,355). Lưới và phao dự phòng nằm về phía phải. Đầu dây trùng điểm ảnh đầu cần trên màn hình, dây rơi theo trục thẳng đứng tại z = 14,88, cách mép bến 0,38 m. [Cả 12 trường hợp](proof/details.json) qua kiểm tra sáu tư thế × hai hướng, dây chạm phao và không giao với sàn, lưới hoặc cọc.

## Kiểm thử và bảo toàn

- Cả năm bài kiểm tra yêu cầu đều đạt trên cùng bản dựng. [90/90 tuyến](proof/checks.json) đến đích. Bài đi bộ kiểm tra 3.097 nút, 0 va thân, 0 lá xuyên mái. Giữ nguyên toàn bộ điều kiện của `proof.py` và mã kiểm thử gốc trong `audit_play.js`, `audit_entry.js`, `audit_life.js`. Phép đo bổ sung nằm riêng trong `audit_details.js`.
- [Dân làng](proof/life.json) hoặc động vật xuất hiện ở 10/10 góc ban ngày. Mức nhìn trực tiếp thấp nhất trong 10 bài chân dung ở 2,2 m là 76,64%, riêng người câu cá đạt 97,93%. [Tour tự động](proof/live.json) hoàn tất sau 41,60 giây qua ba buổi. Không ghi nhận lỗi WebGL, lỗi console hay yêu cầu mạng ngoài.
- [Đối chiếu tệp](proof/preservation.json) xác nhận 48 tệp tài sản giữ nguyên, gồm 29 PNG môi trường và bộ sprite đã duyệt. Bản trước khi áp vá và phim của các mốc cũ được lưu riêng trên máy phát triển.

Để dựng lại và kiểm tra trên mã nguồn đã áp vá, chạy trong thư mục R9.

```powershell
python scripts/build.py
python scripts/proof.py route entry play life live
python scripts/proof.py rimCourt rimLeaves fireGate castPier details coverage
```
