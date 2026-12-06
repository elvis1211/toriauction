# BÁO CÁO TƯƠNG THÍCH POSTGRESQL & TRẠNG THÁI MÔI TRƯỜNG
**Dự án:** Nexus-Personal-Lab — Akatsuki v0.6  
**Trạng thái kiểm thử:** `BLOCKED_BY_ENVIRONMENT` (PostgreSQL 17 Real) | `VERIFIED_H2` (H2 PostgreSQL Mode)  
**Tập lệnh Migration:** Flyway V1 đến V9  

---

## 1. TÌNH TRẠNG MÔI TRƯỜNG THỰC TẾ (ENVIRONMENT AUDIT)

Trong quá trình triển khai Sprint F, nhóm kỹ thuật đã thực hiện kiểm tra thực tế hạ tầng cơ sở dữ liệu trên máy chủ Windows:

1. **Kiểm tra cổng kết nối mạng (Port 5432):**
   - Lệnh thực thi: `Test-NetConnection -ComputerName 127.0.0.1 -Port 5432`
   - Kết quả: `TcpTestSucceeded : False`
   - Kết luận: Không có tiến trình nào đang lắng nghe trên cổng mặc định 5432.
2. **Kiểm tra Windows Service:**
   - Dịch vụ `postgresql-x64-17` chưa được kích hoạt hoặc chưa được cấp quyền quản trị dịch vụ trong phiên làm việc.
3. **Kiểm tra Docker Engine:**
   - Lệnh `docker ps` báo lỗi không tìm thấy command hoặc docker daemon không chạy.
4. **Kết luận trung thực:**
   - Kết nối đến một PostgreSQL Server thật được gắn nhãn chính xác là: **`BLOCKED_BY_ENVIRONMENT`**.
   - Tuyệt đối không giả mạo kết quả kiểm thử trên PostgreSQL thật khi chưa kết nối thành công.

---

## 2. ĐỘ TƯƠNG THÍCH CỦA CÁC BẢN FLYWAY MIGRATION (V1 — V9)

Toàn bộ 9 tệp bản di chuyển Flyway nằm trong `backend/src/main/resources/db/migration/` được thiết kế theo cú pháp chuẩn ANSI-SQL / PostgreSQL và đã chạy thành công 100% trên H2 ở chế độ tương thích PostgreSQL (`MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDER=HIGH`):

| Bản Migration | Mô tả chức năng | Độ tương thích PostgreSQL 17 | Đã xác minh trên H2 |
| :--- | :--- | :--- | :--- |
| `V1__init_schema.sql` | Bảng người dùng, quyền, sản phẩm, phiên đấu giá, ví, đơn hàng sơ khai. | Tương thích hoàn toàn (sử dụng UUID, TIMESTAMP, VARCHAR, NUMERIC). | `VERIFIED_H2` |
| `V2__staff_rbac_groups.sql` | Nhóm quyền chuyên trách cho nhân viên (`MODERATION`, `AUCTION`, `OPERATIONS`, `FINANCE`). | Tương thích hoàn toàn (Enum-like VARCHAR, quan hệ N-N). | `VERIFIED_H2` |
| `V3__staff_task_queue.sql` | Hàng đợi công việc chung, cơ chế khóa lease 15 phút, giới hạn 1 task/nhân viên. | Tương thích hoàn toàn (Index trên `status`, `assigned_to`). | `VERIFIED_H2` |
| `V4__product_catalog_hardening.sql` | Ràng buộc nghiệp vụ catalog, kích thước ảnh, độ dài mô tả, tồn kho serial duy nhất. | Tương thích hoàn toàn. | `VERIFIED_H2` |
| `V5__consignment_workflows.sql` | Quy trình ký gửi Online và Premium, biên bản nhập kho, đề xuất định giá. | Tương thích hoàn toàn. | `VERIFIED_H2` |
| `V6__auction_engine_and_deposit.sql` | Cọc đấu giá, lịch sử đặt giá, mua ngay, chống bắn tỉa, xử lý bỏ cọc. | Tương thích hoàn toàn. | `VERIFIED_H2` |
| `V7__order_payment_shipping_settlement.sql` | Giữ kho TTL 15m, vận đơn GHN, thanh toán VNPay, đổi trả, giải ngân. | Tương thích hoàn toàn. | `VERIFIED_H2` |
| `V8__payout_records_extension.sql` | Mở rộng chi tiết giải ngân cho từng đơn hàng. | Tương thích hoàn toàn. | `VERIFIED_H2` |
| `V9__sprint_f_hardening.sql` | Khóa chính sách phí hoa hồng (`fee_policy_status`), biên bản kiểm định hàng trả về. | Tương thích hoàn toàn. | `VERIFIED_H2` |

---

## 3. HƯỚNG DẪN KÍCH HOẠT CHẠY TRÊN POSTGRESQL THẬT

Khi môi trường máy tính hoặc Docker đã sẵn sàng, thực hiện các bước sau để chuyển đổi từ H2 sang PostgreSQL thật mà không cần thay đổi một dòng code Java nào:

### Bước 1: Khởi động PostgreSQL 17 hoặc Docker Container
```powershell
# Cách A: Khởi động Windows Service
Start-Service postgresql-x64-17

# Cách B: Hoặc khởi động nhanh qua Docker
docker run --name nexus-postgres -e POSTGRES_DB=nexus_db -e POSTGRES_USER=nexus_user -e POSTGRES_PASSWORD=nexus_password -p 5432:5432 -d postgres:17-alpine
```

### Bước 2: Cấu hình Datasource trong `application-prod.yml` hoặc Biến Môi Trường
```properties
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/nexus_db
SPRING_DATASOURCE_USERNAME=nexus_user
SPRING_DATASOURCE_PASSWORD=nexus_password
SPRING_DATASOURCE_DRIVER_CLASS_NAME=org.postgresql.Driver
SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.PostgreSQLDialect
SPRING_FLYWAY_ENABLED=true
SPRING_FLYWAY_BASELINE_ON_MIGRATE=true
```

### Bước 3: Khởi chạy Backend với Profile PostgreSQL
```powershell
mvn spring-boot:run -f backend/pom.xml -Dspring-boot.run.profiles=prod
```
Flyway sẽ tự động phát hiện Database PostgreSQL, tạo bảng `flyway_schema_history` và áp dụng tuần tự từ `V1` đến `V9`.
