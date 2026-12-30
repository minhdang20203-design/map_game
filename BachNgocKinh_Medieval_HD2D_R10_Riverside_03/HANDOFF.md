# Bạch Ngọc Kinh · Đền thờ R10.3

[Chơi ngoại tuyến](index.html) · [14 cặp ảnh R10.2 và R10.3](proof/So_sanh.html) · [Đối chiếu Riverside 04](proof/Doi_chieu_M01.html) · [Video chuyển động 12 giây](proof/Gio_tren_tan_la.mp4)

Bản thử tán cây và cỏ được phát triển trong thư mục riêng từ R10.2. Giữ vị trí trồng cây và chiều cao theo bản đồ, trục đi lại, nhân vật, hệ thống mờ, kiến trúc, địa hình, đá và nước hiện có. Cây cạnh giếng đổi sang tán xanh. Bậc thang phía Tây giữ sắc thu. Ánh nắng lọt xuống nền thay đổi theo tán.

## Nhìn ở đâu

| Vị trí | Chi tiết cần xem |
| --- | --- |
| [Tán cây phía Tây](proof/So_sanh.html#trees) | Cành dưới vươn khỏi lối đi. Màu sáng theo khối lá, mảng tối nằm ở gầm và giữa các tầng tán. |
| [Cận ngã rẽ](proof/So_sanh.html#walk) | Cỏ cao thấp khác nhau trên cùng một vạt, lấn nhẹ sang lối đất. Hoa có nhụy, cánh gập và cuống riêng. |
| [Đài vọng cảnh](proof/So_sanh.html#verge) | Lá bản rộng và lá hẹp cùng đổ về hướng gió. Không có đường kẻ xanh dày chạy quanh lối đá. |
| [Sau tán cây](proof/So_sanh.html#rimLeaves) | Tán vẫn nguyên khi Bạch Long và Luna đi khuất. Kiểm tra độ rõ của hai nhân vật khi hiện lớp mờ. |
| [Toàn cảnh](proof/So_sanh.html#map) | Giữ lối vào các công trình, cây ven đền thưa hơn rừng ngoài, nhìn rõ phố chính. |

## Cách dựng

- [Trích dữ liệu Blender](scripts/extract_meadow.py) lấy cả 52 mẫu thân và tán thuộc 6 dáng, cùng 16 bụi từ [Riverside Bắc – Nam 04](https://github.com/minhdang20203-design/map_game/tree/main/M01_Riverside). Thư viện cũ có 12 mẫu cây và 4 bụi. Mã chỉ đọc tệp gốc. Dữ liệu đã trích nằm ở [assets_source/meadow04.json](assets_source/meadow04.json).
- [Tán](src/meadow.js) giữ hướng thân và cành khi Blender tính thuộc tính Sun on mass. Tám bảng màu và 32 mức phơi sáng được gộp vào một atlas. Cành, lá và bóng đổ bên hông Giáo Đường cùng thu gọn để mở tầm nhìn. 148.425 cụm lá được phân bổ trên 292 cây và 411 bụi. Khoảng xa dùng mật độ thấp hơn.
- [Thảm cỏ](src/ground04.js) dùng quy tắc vệt cỏ, độ cong, màu gốc và ngọn của Riverside. Có 15.737 bụi, 106.891 lá khi dùng mức chi tiết gần, trong đó 2.618 bụi bản rộng. Hai mức chi tiết dùng cùng hạt giống và điểm bám. Cỏ thấp vẫn xuất hiện trên rìa đất. 1.451 bông 3D xen lớp cây bụi có sẵn. Các bụi dương xỉ và một phần hoa nhỏ vẫn dùng PNG. [Chuyển động](src/cutaway.js) có gió và phản ứng ở chân người.
- [Anime Meadow](https://github.com/andrewtdiz/anime-meadow/tree/2b8ebe1bd25abede1ca88bc25ca9e80ad8ca8ce7/src/field) của Andrew DiZenzo là nguồn kỹ thuật của hệ cây và cỏ Pilot 03. [Giấy phép MIT](vendor/LICENSE_Anime_Meadow.txt) đi kèm. Khác biệt còn thấy giữa hai bản đồ gồm góc máy, nắng và các mảng cỏ được tỉa ở lối đi. Đền thờ chạy bằng WebGL. Ảnh M01 được render từ Blender.

## Kiểm chứng

[Đo độ che theo pixel](proof/coverage.json) trên 764 vị trí. Số điểm che từ 50% đã bao gồm cả các vị trí bị che hoàn toàn.

| Bản | Che ít nhất 50% | Che hoàn toàn | Nhờ lớp mờ thấy lại trên 50% | Vẫn thấy tối đa 50% |
| --- | ---: | ---: | ---: | ---: |
| R10.2 | 248 | 146 | 247 | 1 |
| R10.3 | 244 | 140 | 243 | 1 |

Điểm còn lại ở x = 13, z = 1 thấy 47,2% nhân vật vì NPC chắn trước. Khi loại NPC ra khỏi phép đo, đạt 100%. Đây là điểm tồn tại từ R10.2. Phép đo này bao gồm mọi vật cản, kể cả công trình và NPC. [Bài thử tia](proof/play.json) chỉ đo lại pixel ở các điểm có ít nhất 4 trong 8 tia bị chắn nên hai báo cáo có số điểm khác nhau.

- [Kiểm tra game](proof/checks.json) qua 90 điểm đích, 3.097 nút đi lại, 1.255 mẫu lối vào và tour 41,592 giây qua 11 khu. Không có điểm xuyên thân người hay tán xuyên mái theo bài kiểm tra. Không lỗi WebGL hoặc console. Giữ nguyên ngưỡng của R9.
- [NPC](proof/life.json), [lò rèn](proof/smith.json), [lửa và dây câu](proof/details.json), [tương tác](proof/interactions.json) và [cảm ứng](proof/touch.json) đều qua các bài kiểm thử.
- [So hiệu năng](proof/benchmark.json) trên Chrome 159, RTX 5070, 1920 × 1080. Cùng 10 góc, R10.2 đạt trung bình 236,67 FPS, R10.3 đạt 238,74 FPS. Mỗi góc bớt 109–111 lệnh vẽ. Kết quả phụ thuộc phần cứng, chưa thử trên điện thoại thật.

- [Bộ ảnh đối chiếu](proof/gallery.json) lấy từ 39 góc gồm 34 góc tiêu chuẩn từ proof.py và [5 góc cận](proof/macro.json) thêm vào bản tạm của cả hai game. Trang so sánh chọn 14 cặp ảnh 1920 × 1080. Kiểm tra hai trang ảnh ở độ rộng 1.440 và 400 px.
- [Video](proof/wind.json) quay cảnh WebGL tại bậc thang, lối ra bến và tiệm bánh. Clip không tiếng để quan sát chuyển động lá, 1.600 × 900, 30 khung/giây.

## Chạy và dựng lại

Mở index.html bằng Chrome có WebGL 2. Python 3 dùng để build. Kiểm thử cần Chrome và gói websocket-client. Khi chạy các bài đối chiếu, đặt thư mục R10.2 bên cạnh. Xuất video cần FFmpeg và ffprobe. Blender 5.3 chỉ cần khi muốn trích lại dữ liệu từ cảnh gốc.

```text
python scripts/build.py
python scripts/proof.py route entry play life live details smithTest cathedral approach gate steps day0 map day1 day2 day3 day4 day5 day6 day7 day8 day9 rimCourt rimLeaves fireGate castPier dusk night stairs forecourt vespers cliff trees pine wellFinal roofFinal bakeryFinal forgeFinal tower inn closeup
python scripts/proof.py coverage
python scripts/proof.py finalTest
python scripts/proof.py touch
python work/closeups.py
python work/check_gallery.py
python work/check_refs.py
python work/compare_performance.py bench
python work/wind.py
```

- SHA-256 của Riverside_M01_Bac_Nam_04.blend là `c0fcd0dfb8ab1c3abd6321e77bfdb90cdac960151c1f62eb9377b60940118138`.
- SHA-256 của index.html R10.3 là `ae702b702f572642ca759282309eb07e0b90b01021301f4592b76af46f0f3853`.
