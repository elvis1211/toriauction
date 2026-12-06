# Torii (鳥居)

Torii gồm một Frontend React trong `frontend/`, một Backend Spring Boot trong `backend/` và PostgreSQL riêng. Các lệnh dưới đây chạy trong thư mục Torii bằng PowerShell.

1. Tạo mật khẩu PostgreSQL và khóa JWT riêng. Đặt `TORII_DB_PASSWORD` và `TORII_JWT_SECRET` trong môi trường shell, khóa JWT tối thiểu 32 byte. Giữ giá trị trong kho bí mật cục bộ.
2. Khởi động PostgreSQL bằng `docker compose up -d` nếu dùng Docker, hoặc dùng cụm PostgreSQL riêng đã khởi tạo trong `.local/postgres`. Backend dev kết nối `127.0.0.1:5544/torii_db` với user `torii_app`.
3. Chạy `mvn -f backend/pom.xml spring-boot:run "-Dspring-boot.run.arguments=--server.address=127.0.0.1"`. API dùng cổng 8184. Flyway xác minh và áp dụng migration.
4. Chạy `npm --prefix frontend ci` rồi `npm run dev`. Mở http://127.0.0.1:5184.
5. Để tạo quản trị viên đầu tiên, đặt `TORII_INITIAL_ADMIN_EMAIL` và `TORII_INITIAL_ADMIN_PASSWORD` khi khởi động một lần. Bỏ hai biến sau khi tài khoản đã tạo. Mật khẩu tối thiểu 16 ký tự. Migration vô hiệu hóa tài khoản seed cũ.

Cấu hình provider xem `.env.example`. Tệp là danh sách biến. Spring đọc các biến từ môi trường tiến trình. VNPAY yêu cầu merchant Sandbox mới và hai URL HTTPS đăng ký với VNPAY. GHN, hoàn tiền qua cổng và SMTP cần hoàn tất cấu hình riêng. Các kết quả nghiệm thu theo từng phần nằm trong `docs/audit/codex/FINAL_TORII_ACCEPTANCE.md`.

Kiểm thử Frontend bằng `npm run typecheck`, `npm test`, `npm run build`. Backend dùng `mvn -f backend/pom.xml test` với JDK 21. `frontend/tests/e2e/e2e-actor-flows.mjs` là bộ kịch bản mock kế thừa, cần bản build test dùng `VITE_USE_MOCK_API=true`. Nó không thay thế kịch bản chạy API/PostgreSQL thật.


## Catalog QA và VNPAY Sandbox trên Development

Xem [hướng dẫn chạy Torii Development](docs/testing/TORII_DEVELOPMENT_USER_GUIDE.md) để khởi động tại cổng 5184, chọn tài khoản QA và thử VNPAY Sandbox khi Merchant đã cấu hình IPN.

## Chạy môi trường demo

Xem [hướng dẫn tài khoản và kịch bản Torii Demo](docs/testing/TORII_DEMO_USER_GUIDE.md). Demo dùng PostgreSQL riêng và cổng giao diện 5284.

## Đóng gói Torii để rà soát

Tại thư mục Torii, chạy:

\`\`\`powershell
python scripts/package_review.py --name Torii-review.zip
\`\`\`

Tệp nằm trong \`.local/Torii-review.zip\`. Quy trình chỉ lấy các thư mục mã nguồn, cấu hình mẫu, tài nguyên giao diện và báo cáo đã liệt kê trong script. Dữ liệu PostgreSQL, \`.env\`, khóa dịch vụ, hồ sơ KYC, bản nén cũ và thư mục sinh ra khi chạy ứng dụng nằm ngoài bản bàn giao. Chọn tên khác khi đóng gói lại.

Nếu bản nén trước chứa cấu hình thật, hãy thu hồi bản chia sẻ, vô hiệu hóa và thay khóa ký JWT, mật khẩu PostgreSQL, khóa VNPay, GHN và SMTP đã có trong bản đó. Cập nhật cấu hình riêng của Torii sau khi thay khóa và làm mới các phiên đăng nhập chịu ảnh hưởng. Nếu bản cũ chứa dữ liệu định danh, hạn chế quyền truy cập và xử lý theo quy trình quản lý dữ liệu của đơn vị.
