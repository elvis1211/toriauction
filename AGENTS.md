# Kiểm thử Torii

- Sau mỗi thay đổi, kiểm tra lại chức năng đã sửa và các luồng liên quan có thể bị ảnh hưởng.
- Khi kiểm toán, chủ động tìm lỗi ngoài backlog hiện có. Tái hiện lỗi, xác định nguyên nhân, thêm bài kiểm thử hồi quy và chạy lại sau khi sửa.
- Chỉ báo hoàn thành khi có bằng chứng thực thi mới. Ghi rõ phạm vi, kết quả và bước còn chờ trong `docs/audit/continuous-qa/`.
- Giữ các bài kiểm thử đang thất bại để điều tra. Dùng cơ sở dữ liệu QA riêng cho bài kiểm thử có ghi dữ liệu.
- Ghi rõ khi kiểm thử dùng dữ liệu mô phỏng. Chỉ ghi nhận VNPAY hoặc GHN thành công từ đầu đến cuối khi đã đối chiếu phản hồi thực của nhà cung cấp.
- Chỉ chỉnh sửa workspace Torii. Giữ thông tin xác thực trong cấu hình cục bộ. Thao tác với Merchant hoặc cấu hình nhà cung cấp, mở tunnel và vận hành giao dịch thật cần được người dùng cấp quyền.
