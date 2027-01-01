# World Map 01D · Miền Sông

**Giai đoạn 1 · Địa hình và quy hoạch**
960 × 576 m nằm ngang · 9 vùng · 1 ô vuông = 1 m × 1 m · 32 × 32 px ở mức xem gốc

[Hướng dẫn tiếp tục trên máy khác](HANDOFF.md) · [Tọa độ 9 vùng và 29 lô](TOA_DO.md) · [Kết quả kiểm tra](proof/check.json) · [Nguồn vật liệu](proof/provenance.json)

[![Toàn cảnh 9 vùng, chưa đặt nhà](proof/01D_9_vung.png)](proof/01D_Toan_canh.png)

## Xem ngay trên máy khác

Dùng Git để chỉ lấy thư mục bản đồ. Lệnh sau bỏ qua các tệp lớn của những hạng mục khác. Cần có Git hỗ trợ sparse checkout.

```sh
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/minhdang20203-design/map_game.git
cd map_game
git sparse-checkout set --no-cone /World_Map_01D/
git checkout main
cd World_Map_01D
```

Hoặc giải nén gói **World_Map_01D_Harvest.zip** vào một thư mục. Giữ nguyên cấu trúc con. Để xem, mở một trong ba tệp dưới đây bằng Chrome hoặc Edge trên máy. GitHub chỉ hiện mã HTML khi bấm vào tệp trong repo.

| Tệp | Dùng để |
|---|---|
| [index.html](index.html) | Chọn vùng và điểm đến, kéo để di chuyển, lăn chuột để thu phóng. Bấm chỉ số px/m ở cuối trang để về đúng 32 px/m. |
| [duyet.html](duyet.html) | Kéo thanh so sánh với phác thảo, bản trước và góc vách phía tây. |
| [nguon.html](nguon.html) | Tìm theo số, tên ảnh hoặc lớp vật liệu. Bấm vào mẫu để mở PNG gốc đã cắt. |

**G** bật lưới · **P** xem lô dự kiến · **V** bật/tắt cây và vật thể · **N** bật/tắt tên vùng · **Home** về toàn cảnh. Khi nhìn xa, mỗi vạch cách 8 hoặc 32 m. Từ 9 px/m, mỗi vạch cách 1 m.

| [Hai thác đầu nguồn](proof/23_Hai_thac.png) | [Bậc xuyên vách đá](proof/12_Bac_thang.png) |
|---|---|
| ![Hai thác](proof/23_Hai_thac.png) | ![Bậc đá](proof/12_Bac_thang.png) |
| [Vách phía tây](proof/19_Vach_tay.png) | [Cảng cá Riverside](proof/13_Ben_ca.png) |
| ![Bờ tây](proof/19_Vach_tay.png) | ![Sàn bến](proof/13_Ben_ca.png) |

## Phạm vi

Nền và vật thể trên bản đồ dùng các mảnh ảnh từ kho Harvest do chủ dự án cung cấp. [Danh mục](source/harvest.json) lưu tệp, vùng cắt, hướng xoay và mã kiểm tra. Ảnh phác thảo và ảnh phiên bản cũ chỉ dùng ở trang so sánh.

Đã dành chỗ cho công trình theo [bản quy hoạch](proof/01D_Dat_du_kien.png). Nhà, chợ và công trình đền chờ mẫu được duyệt. Trình xem hiện hỗ trợ khảo sát, chưa có điều khiển nhân vật, đặt đồ, canh tác, chiến đấu hay chuyển đảo.

Để sửa địa hình, xem [hướng dẫn dựng từ đầu](HANDOFF.md#dung-lai). Các tệp cần cho 01D nằm trong thư mục này. Kho Harvest đầy đủ ở cấp repo là tài liệu riêng.

Chưa xác minh quyền thương mại hoặc cấp phép lại cho tài sản bên thứ ba. Việc có tệp trong dự án không tự cấp quyền phát hành game.
