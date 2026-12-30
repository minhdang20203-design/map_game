# M01 · Riverside Bắc – Nam

Bản mỹ thuật 04 đã duyệt, dựng trong Blender 5.3.1 theo chuẩn Pilot 03 · Anime Meadow. Một cảnh liền mạch rộng 90 m, tỉ lệ ngang 32 px/m ở toàn cảnh. Năm thư mục chia theo địa danh để tra cứu và xem ảnh. M01 chưa có gameplay R9.

[Toàn tuyến](00_ToanCanh/00_All.png) · [Khu Bắc](00_ToanCanh/01_North.png) · [Khu Nam](00_ToanCanh/02_South.png) · [Mục lục tọa độ](regions.json)

| Khu vực | Địa danh | Góc |
| --- | --- | --- |
| [Bắc · Thị trấn ven sông](01_Bac_ThiTran/) | Cối xay, tiệm bánh và khu buôn bán quanh cầu đá. | 03, 04, 09, 10, 11 |
| [Bắc · Thác và đèo đá](02_Bac_CaoNguyen/) | Vành rừng phía tây, nông trại, đầu nguồn và đường lên mỏ. | 05, 06, 07, 08 |
| [Lối nối Bắc – Nam](03_Trung_LoiNoi/) | Trại trên đồi, đường rừng và bến đò nối hai nửa bản đồ. | 12, 13, 14, 25 |
| [Nam · Rừng và hồ sen](04_Nam_Rung/) | Từ ngã tư cây đa qua nhà khách, trại ong và vườn dược liệu. | 15, 16, 17, 18, 19, 20, 28, 29, 32 |
| [Nam · Xóm chài và cửa biển](05_Nam_Bien/) | Bến cá, thủy đình, hải đăng, rặng dừa, thềm nước nông và các đảo ngoài vịnh. | 21, 22, 23, 24, 26, 27, 30, 31 |

![Riverside Bắc – Nam](00_ToanCanh/00_All.png)

## Mở cảnh gốc

[Tải cảnh 04](Riverside_M01_Bac_Nam_04.blend) bằng **Download raw file**. Nếu dùng Git, cài Git LFS và chạy các lệnh dưới đây trong repo.

```sh
git lfs install
git lfs pull --include="M01_Riverside/*.blend"
```

Tệp Blender chứa sẵn 25 PNG. Có [bản rời](textures/) và [giấy phép Anime Meadow](LICENSE_Anime_Meadow.txt). Giữ khung 1, chọn camera theo số rồi Ctrl + Numpad 0. Các góc 30–32 chỉ dùng khi xuất ảnh chi tiết. Mỗi tâm ảnh trong [regions.json](regions.json) tính từ góc trên trái của toàn tuyến 2880 × 3240 px.

Để xuất lại một nhóm ảnh bằng Cycles, mở thư mục M01_Riverside và chạy lệnh sau. Thay danh sách số và đường dẫn Blender nếu cần.

```sh
blender -b --factory-startup --disable-autoexec Riverside_M01_Bac_Nam_04.blend --python-exit-code 12 --python source/render.py -- 256 100 3,4,21,27 renders
```

Dựng bản mới trên bản sao. [Mã kiểm tra tệp nhị phân](SHA256SUMS.txt) dùng để đối chiếu cảnh, ảnh và texture.
