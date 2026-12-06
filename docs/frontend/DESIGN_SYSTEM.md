# Bảng màu Nexus / Kage

Toàn bộ shell, Marketplace, auth, cart/checkout, orders, wallet, Seller, Staff và Admin dùng cùng palette nền đen xanh/trắng ngà/đỏ son với landing.

- Nền chính: `#05070a`; panel: `#0c1116`; bề mặt nâng: `#141d24`.
- Chữ chính: `#dfe7e0`; chữ phụ: `#9aa5a0`; viền: `#293238`.
- CTA/selection: `#e0231c`; hover: `#f04b3d`; text link: `#ef8c7d`.
- Thành công dùng xanh ngọc sáng trên nền xanh tối, warning dùng amber, lỗi dùng coral trên nền đỏ tối. Không dùng đỏ thương hiệu thay cho mọi trạng thái.
- Ảnh sản phẩm dùng nền trung tính sáng riêng, không áp bộ lọc màu đỏ/tối lên ảnh hàng hóa. Body/font giữ Be Vietnam Pro.
- Canonical Kage và renderer không sửa trong đợt đồng bộ màu này.

## Đối chiếu tương phản các cặp chính

| Thành phần | Chữ | Nền | Tỷ lệ sRGB |
| --- | --- | --- | --- |
| Chữ chính | `#dfe7e0` | `#05070a` | 15.99:1 |
| Chữ phụ | `#9aa5a0` | `#0c1116` | 7.46:1 |
| CTA | `#ffffff` | `#e0231c` | 4.74:1 |
| Liên kết | `#ef8c7d` | `#0c1116` | 7.87:1 |

Đây là đo các cặp màu chính, không phải chứng nhận accessibility toàn ứng dụng. Đã kiểm tra trực tiếp Marketplace, đăng nhập và Seller Center; lint/production build đạt.
