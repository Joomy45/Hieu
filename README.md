# World Cuisine

Trang khám phá ẩm thực châu Á dạng web tĩnh, dùng HTML, CSS và JavaScript thuần. Nội dung điểm đến nằm trong `data/places.json`; ảnh người dùng cung cấp được giữ nguyên trong `assets/images/foods/` và `assets/images/mascot/`. Mascot Mochi dùng ảnh mèo đầu bếp do chủ dự án cung cấp; giao diện không sử dụng hình ảnh Hello Kitty/Sanrio không được cấp phép.

## Chạy thử

Mở terminal tại thư mục dự án và chạy:

```powershell
python -m http.server 8000
```

Sau đó mở `http://localhost:8000`. Cần chạy qua máy chủ web cục bộ để trình duyệt tải dữ liệu JSON. Quả địa cầu tải Three.js từ jsDelivr; nếu không có kết nối, các nút chọn điểm đến vẫn hoạt động.

## Tính năng hiện có

- Quả địa cầu 3D có thể kéo xoay, phóng to và điều khiển bằng bàn phím; đường bờ biển lấy từ Natural Earth 1:110m (dữ liệu public domain, `assets/models/ne_110m_land.geojson`).
- Địa cầu có nơ 3D gắn vào bề mặt, mây, khí quyển, điểm sáng và vòng chọn theo điểm đến.
- Chuyến bay đến điểm đến có camera zoom/easing, màn hình chuyển tiếp, phản ứng của mascot và nút hủy; tọa độ dùng để căn hướng địa cầu.
- Mochi có trạng thái chào, nghỉ, nhảy vui, nấu ăn và bay; ảnh mèo đầu bếp gốc được dùng làm trang trí biên tập và hiệu ứng con trỏ được giảm nhẹ trên thiết bị cảm ứng.
- Hệ chữ Fredoka, Nunito, Quicksand và Playfair Display, bố cục ảnh món bất đối xứng, điểm nhấn Kitty và nội dung xuất hiện theo cuộn.
- Mười điểm đến có ảnh, món ăn, đồ uống và công thức mẫu.
- Công thức có checklist nguyên liệu, khẩu phần điều chỉnh được và hướng dẫn từng bước.
- Trình xem ảnh món ăn toàn màn hình có zoom, kéo ảnh khi phóng to, thao tác chạm/pinch và thông tin nguyên liệu; ảnh được ghi rõ là ảnh tĩnh nếu chỉ có một góc.
- Món yêu thích được lưu cục bộ trên thiết bị bằng `localStorage`.
- Bố cục đáp ứng màn hình nhỏ, hỗ trợ bàn phím và chế độ giảm chuyển động.

## Phạm vi bản mẫu

Địa cầu có đường bờ biển lục địa nhưng chưa có ranh giới từng quốc gia; các điểm đánh dấu là tọa độ thành phố đại diện. Bộ ảnh hiện có chỉ cung cấp một góc chụp cho mỗi món, không có ảnh đa góc hoặc mô hình GLB/GLTF. Trình xem vì vậy hỗ trợ xem ảnh phóng lớn nhưng không giả lập xoay 360°; có thể bật chế độ đa góc khi dữ liệu `dish.turntableFrames` gồm ít nhất hai tên tệp ảnh thật. Công thức và phần giới thiệu là nội dung khởi đầu, cần được đối chiếu nguồn ẩm thực đáng tin cậy trước khi xuất bản chính thức.

Chưa tích hợp tài khoản, đăng nhập, cơ sở dữ liệu hay Supabase. Tủ món ăn là riêng cho trình duyệt hiện tại, không đồng bộ giữa thiết bị. Không nhập mật khẩu hoặc dữ liệu cá nhân vào bản mẫu này. Khi bổ sung tài khoản, cần cấu hình Supabase Auth, chính sách Row Level Security và khóa bí mật ở phía máy chủ; không nhúng khóa đặc quyền vào mã trình duyệt.

## Mở rộng nội dung

Thêm quốc gia bằng một bản ghi mới trong `data/places.json`, gồm `id`, tên, cờ, khu vực, tọa độ `coordinates`, `beverage` và `dish`. Đặt ảnh món ăn vào `assets/images/foods/` và ghi đúng tên tệp trong `dish.image`. Giao diện, thẻ món ăn và điểm đánh dấu được dựng từ dữ liệu này.
