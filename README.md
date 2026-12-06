# TORII (鳥居) — Nền tảng Thương mại Điện tử & Đấu giá Vật phẩm Sưu tầm

**TORII** là nền tảng thương mại điện tử và đấu giá trực tuyến chuyên biệt cho phân khúc **cổ vật, tác phẩm nghệ thuật độc bản, gốm sứ thủ công mỹ nghệ, trang sức quý hiếm và đồ chơi nghệ thuật (Art Toys)**.

Lấy cảm hứng từ **Cổng trời Torii** kết hợp triết lý thẩm mỹ **Warm Washi** và trải nghiệm mở màn **3D WebGL (Three.js)**, hệ thống được thiết kế xoay quanh cơ chế **lưu ký thực thể tại kho (Warehouse Custody)**, **bảo chứng tài chính ký quỹ (Escrow)** và **sổ cái kế toán kép (Double-entry Ledger)** nhằm bảo vệ tính minh bạch cho cả người mua lẫn nhà sưu tầm.

---

## Tính năng chính

### 1. Người mua (Buyer)
- Khám phá danh mục sản phẩm chọn lọc và theo dõi các phiên đấu giá trực tiếp theo thời gian thực.
- Tham gia đấu giá với cơ chế **đặt cọc 10%**, trả giá theo bước giá **5%**, cơ chế chống giật giá (**Anti-sniping**) và tùy chọn **Mua Ngay (Buy Now)**.
- Quản lý giỏ hàng, thanh toán đơn hàng (hỗ trợ **VNPay Sandbox** & **COD**), ví nội bộ, sổ địa chỉ, thông báo và lịch sử đơn hàng.

### 2. Người bán & Chủ bộ sưu tập (Seller)
- Đăng ký tài khoản và hoàn thiện hồ sơ định danh **KYC** trước khi mở bán.
- Đăng bán trực tiếp hoặc gửi hồ sơ **ký gửi đấu giá (Online / Premium)** vào kho thẩm định.
- Phê duyệt đề xuất giá sàn (*Reserve Price*) và biểu phí, theo dõi tiến độ phiên đấu giá, vận đơn và giải ngân sau khi hoàn tất giao dịch.

### 3. Trung tâm Nhân sự Vận hành (5 nhóm Staff chuyên trách)
- **Review Staff (Kiểm duyệt):** Duyệt sản phẩm bán trực tiếp và thẩm định hồ sơ định danh KYC.
- **Auction Staff (Thẩm định & Lên sàn):** Đánh giá vật phẩm ký gửi, thiết lập biểu phí, bước giá, giá sàn và giám sát phiên đấu giá.
- **Operations Staff (Kho & Lưu ký — WMS):** Tiếp nhận hiện vật ký gửi, lập biên bản nhập kho, kiểm định tình trạng vật lý, niêm phong và đóng gói bảo hiểm.
- **Finance Staff (Tài chính & Đối soát):** Quản lý sổ cái kế toán kép, đối soát giao dịch VNPay/COD, tạm giữ ký quỹ (Escrow), xử lý phạt cọc 70/30 và hoàn tiền.
- **Support Staff (CSKH & Trọng tài):** Tiếp nhận khiếu nại, đối chiếu bằng chứng mở gói và điều phối phán quyết tranh chấp.

### 4. Quản trị viên Hệ thống (Admin)
- Quản lý tài khoản nhân sự theo phân quyền 5 nhóm chuyên trách.
- Quản trị danh mục hàng hóa, chính sách hệ thống và giám sát nhật ký kiểm toán (*Audit Log*).

---

## Cơ chế bảo vệ giao dịch cốt lõi

- **Tách biệt hoàn toàn Buyer và Seller:** Một tài khoản không thể đồng thời vừa bán vừa mua/đấu giá, ngăn chặn triệt để hành vi tự thổi giá (*Shill Bidding*).
- **Đặt cọc & chế tài bỏ cọc minh bạch:** Người tham gia đấu giá đặt cọc 10%; trường hợp thắng phiên nhưng không thanh toán đúng hạn sẽ chịu phạt cọc (70% bồi thường cho Người bán, 30% quỹ vận hành sàn) và trừ điểm uy tín.
- **Thẩm định & lưu ký thực thể:** Các vật phẩm ký gửi giá trị cao được tiếp nhận, kiểm định và quản lý trong quy trình kho vận (WMS) trước khi bàn giao.

---

## Công nghệ sử dụng

| Lớp | Công nghệ |
| --- | --- |
| **Frontend** | React 19, TypeScript 5.9, Vite 7, React Router 7, Lucide React, Three.js (Landing 3D) |
| **Backend** | Java 21, Spring Boot 3.4, Spring Security (JWT), Spring Data JPA, Flyway, SpringDoc OpenAPI |
| **Cơ sở dữ liệu** | PostgreSQL 17 |
| **Hạ tầng cục bộ** | Docker Compose |

---

## Cấu trúc dự án

```text
Torii/
├── frontend/          # Ứng dụng web React + TypeScript (Vite)
├── backend/           # REST API & nghiệp vụ Spring Boot (Java 21, Flyway migrations)
├── docs/              # Tài liệu kiến trúc, nghiệp vụ, kho vận & đặc tả thiết kế
├── scripts/           # Script khởi động dịch vụ, seed dữ liệu catalog & cấu hình VNPay Sandbox
├── references/        # Tài nguyên gốc cho màn hình mở đầu 3D Torii
├── compose.yml        # Cấu hình PostgreSQL 17 cho môi trường cục bộ
├── .env.example       # Danh sách biến môi trường mẫu
├── PRODUCT.md         # Định hướng sản phẩm và phân vai người dùng
└── DESIGN.md          # Hệ thống thiết kế và quy chuẩn giao diện
```

---

## Hướng dẫn cài đặt & chạy cục bộ

### Yêu cầu môi trường
- **Node.js** 20+ và **npm**
- **JDK 21** và **Maven 3.9+**
- **Docker** (hoặc cụm **PostgreSQL 17** cục bộ)

### 1. Thiết lập biến môi trường
Tham khảo danh sách biến tại [`.env.example`](.env.example). Thiết lập tối thiểu hai biến bắt buộc trong shell trước khi chạy:

```powershell
$env:TORII_DB_PASSWORD = "<your-strong-db-password>"
$env:TORII_JWT_SECRET  = "<your-jwt-secret-at-least-32-bytes>"
```

### 2. Khởi động cơ sở dữ liệu PostgreSQL
```powershell
docker compose up -d
```
PostgreSQL lắng nghe tại `127.0.0.1:5544` với database `torii_db` và user `torii_app`.

### 3. Chạy Backend (Spring Boot)
```powershell
mvn -f backend/pom.xml spring-boot:run "-Dspring-boot.run.arguments=--server.address=127.0.0.1"
```
- API chạy tại: `http://127.0.0.1:8184`
- Flyway tự động áp dụng các bản migration khi khởi động.
- Để khởi tạo tài khoản **Admin đầu tiên** (chỉ đặt trong lần chạy đầu tiên, mật khẩu tối thiểu 16 ký tự):
  ```powershell
  $env:TORII_INITIAL_ADMIN_EMAIL    = "admin@torii.local"
  $env:TORII_INITIAL_ADMIN_PASSWORD = "<strong-password-min-16-chars>"
  ```

### 4. Chạy Frontend (Vite + React)
```powershell
npm --prefix frontend ci
npm run dev
```
Truy cập ứng dụng tại: **http://127.0.0.1:5184**

---

## Các lệnh Frontend thông dụng

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy máy chủ phát triển Frontend tại cổng `5184` |
| `npm run typecheck` | Kiểm tra kiểu dữ liệu TypeScript (`tsc --noEmit`) |
| `npm run lint` | Kiểm tra chuẩn mã nguồn với ESLint |
| `npm run build` | Biên dịch bản production trong `frontend/dist/` |
| `npm run preview` | Xem trước bản build production |

---

## Tài liệu tham khảo

- [`PRODUCT.md`](PRODUCT.md) — Tầm nhìn sản phẩm, nhóm người dùng và cam kết trải nghiệm.
- [`DESIGN.md`](DESIGN.md) — Hệ thống màu sắc, typography và quy chuẩn thành phần giao diện.
- [`docs/architecture/`](docs/architecture) — Kiến trúc tổng thể hệ thống.
- [`docs/backend/`](docs/backend) — Hợp đồng API, sơ đồ máy trạng thái đấu giá/ký gửi và cơ sở dữ liệu.
- [`docs/warehouse/`](docs/warehouse) — Quy trình nghiệp vụ kho lưu ký (WMS).
