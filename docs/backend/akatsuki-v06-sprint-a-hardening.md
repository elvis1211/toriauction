# Báo cáo Sprint A Hardening — Đối soát Nghiệp vụ & Gia cố Hệ thống
**Dự án:** Nexus Platform — Phiên bản Akatsuki v0.6  
**Module:** Shared Task Queue & Staff RBAC Hardening  
**Tác giả:** Senior Backend Engineer & Database Architect  
**Trạng thái:** HOÀN THÀNH (Verified by 62/62 Automated Tests)  

---

## 1. Đối soát Nguồn gốc Nghiệp vụ (Business Rule Traceability)

### 1.1. Seller 30-phút Tự động Xác nhận & Escrow Giữ tiền 7 ngày
- **Phân tích:** Một số nhận định ban đầu cho rằng quy tắc "Seller tự động xác nhận đơn sau 30 phút" và "Giữ tiền ký quỹ (Escrow) 7 ngày trước khi giải ngân" là quy tắc mới phát sinh ở Akatsuki v0.6.
- **Kết quả đối soát:** Hai quy tắc này thực chất là di sản cốt lõi từ `NEXUS_MASTER_BUSINESS_SPEC_v0.4.md` (Part A, Mục Thương mại & Thanh toán COD/VNPAY). Akatsuki v0.6 kế thừa nguyên vẹn cơ chế này:
  - Nếu sau 30 phút kể từ khi thanh toán thành công (hoặc đặt đơn COD) người bán không chủ động bấm "Xác nhận", hệ thống tự động ghi nhận trạng thái xác nhận (`confirmedBy = SYSTEM`) nhằm bảo đảm SLA giao nhận.
  - Tiền bán hàng được bảo lưu trong tài khoản trung gian của sàn tối thiểu 7 ngày sau khi giao nhận thành công (`DELIVERED`) để bảo đảm quyền lợi khiếu nại/đổi trả của người mua.
- **Phân loại chuẩn hóa:** **[CHỐT - DI SẢN v0.4]**.

### 1.2. Giới hạn 1 Nhiệm vụ Đồng thời của Staff (`1-task limit`)
- **Phân tích tài liệu:** Trong đặc tả Akatsuki v0.6 (`docs/requirements/Akatsuki_Dac_ta_Nghiep_vu_Tong_hop_v0.6_2026-11-07.docx`), quy tắc nhân sự kiểm duyệt chỉ được nhận tối đa 1 task tại một thời điểm được xếp vào nhóm **[ĐỀ XUẤT]**, chưa phải chính sách được ban giám đốc chốt cố định.
- **Giải pháp kỹ thuật:** Hệ thống không hardcode chặn cứng. Cấu hình kiểm tra giới hạn được điều khiển thông qua cờ thuộc tính:
  ```properties
  nexus.task.enforce-concurrent-limit=false
  ```
  Khi cờ này bật (`true`), `StaffTaskServiceImpl` kiểm tra số lượng task `CLAIMED` của nhân sự. Khi tắt (`false`), cho phép nhân sự nhận nhiều việc tùy theo tải vận hành thực tế.

### 1.3. Thời hạn Giữ quyền Xử lý (Lease Duration) 120 phút
- **Phân loại chuẩn hóa:** **[CHỐT MỘT PHẦN]**.
- **Quy tắc:** Thời hạn giữ quyền xử lý nhiệm vụ được chốt là 120 phút (`120 minutes`). Nếu sau 120 phút kể từ `claimedAt`, nhân sự chưa hoàn tất (chưa APPROVE/REJECT), nhiệm vụ sẽ bị coi là hết hạn (`EXPIRED`) và tự động giải phóng để nhân sự khác nhận lại.

---

## 2. Gia cố Tính tương thích Cơ sở Dữ liệu (PostgreSQL 17 ANSI SQL)

### 2.1. Vấn đề với Migration V4
Trong bản migration `V4__akatsuki_v06_schema.sql` ban đầu, cú pháp khởi tạo danh mục sử dụng lệnh H2-specific:
```sql
-- KHÔNG TƯƠNG THÍCH VỚI POSTGRESQL 17!
MERGE INTO categories (id, name, slug, description, active, display_order) KEY(id) VALUES (...);
```
Lệnh này khiến Flyway migration thất bại ngay lập tức khi kết nối với máy chủ PostgreSQL 17 thật.

### 2.2. Bản sửa chuẩn ANSI SQL
Bản sửa thay thế toàn bộ cú pháp `MERGE INTO ... KEY` bằng các lệnh SQL chuẩn hóa 100% tương thích cả H2 Database và PostgreSQL 17:
```sql
-- Cập nhật dữ liệu cho các danh mục đã tồn tại từ V1
UPDATE categories SET name = 'Đồng hồ cao cấp', slug = 'dong-ho-cao-cap', description = 'Đồng hồ cơ học, tự động, lên dây cót và phiên bản giới hạn chính hãng.', active = TRUE, display_order = 1 WHERE id = 1;
UPDATE categories SET name = 'Trang sức & Kim cương', slug = 'trang-suc-kim-cuong', description = 'Trang sức vàng, bạch kim, kim cương tự nhiên có chứng thư kiểm định.', active = TRUE, display_order = 2 WHERE id = 2;
UPDATE categories SET name = 'Túi xách hàng hiệu', slug = 'tui-xach-hang-hieu', description = 'Túi xách, vali và phụ kiện thời trang cao cấp từ các nhà mốt danh tiếng.', active = TRUE, display_order = 3 WHERE id = 3;
UPDATE categories SET name = 'Đồ cổ & Sưu tầm', slug = 'do-co-suu-tam', description = 'Hiện vật cổ điển, đồ gốm sứ lịch sử và hiện vật sưu tầm giá trị cao.', active = TRUE, display_order = 4 WHERE id = 4;

-- Thêm mới an toàn 11 danh mục còn lại
INSERT INTO categories (id, name, slug, description, active, display_order)
VALUES (5, 'Tranh & Nghệ thuật', 'tranh-nghe-thuat', 'Tranh sơn dầu, sơn mài, điêu khắc và tác phẩm mỹ thuật nguyên bản.', TRUE, 5);
-- ... (tiếp tục cho đủ 15 danh mục chuẩn)
```

---

## 3. Khóa Bi quan Concurrency & Chống Đua Task (Pessimistic Locking)

### 3.1. Rủi ro Race Condition
Khi nhiều nhân sự kiểm duyệt cùng mở Shared Task Queue và đồng thời bấm "Nhận việc" vào cùng một thời điểm:
- Cả hai luồng thực thi đồng thời đọc bản ghi có `status = OPEN`.
- Cả hai luồng ghi nhận bản thân là người nhận việc, gây ra xung đột dữ liệu và vi phạm tính toàn vẹn nghiệp vụ.

### 3.2. Giải pháp `@Lock(LockModeType.PESSIMISTIC_WRITE)`
Trong `StaffTaskRepository.java`, truy vấn nhận task được gắn khóa dòng độc quyền:
```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT t FROM StaffTask t WHERE t.id = :id")
Optional<StaffTask> findByIdForUpdate(@Param("id") Long id);
```
Khi luồng A gọi `claimTask()`, cơ sở dữ liệu thực thi `SELECT ... FOR UPDATE`, giữ khóa dòng cho đến khi transaction của luồng A commit. Luồng B khi cố gắng claim cùng bản ghi sẽ bị chặn đợi; khi luồng B đọc được dữ liệu thì `status` đã là `CLAIMED`, dẫn tới ngoại lệ `TASK_ALREADY_CLAIMED` và trả về mã HTTP `409 Conflict`.

### 3.3. Kiểm thử Đa luồng (Multi-threaded Verification)
Tích hợp test case `StaffTaskQueueConcurrencyTest.java` sử dụng `ExecutorService`, `CountDownLatch` với 2 luồng đồng thời:
- **Kết quả:** Đúng 1 luồng claim thành công (`HTTP 200 OK`), 1 luồng bị từ chối với lỗi xung đột (`HTTP 409 Conflict - TASK_ALREADY_CLAIMED`).

---

## 4. Cô lập Transaction Ghi nhận Hết hạn Lease (Dedicated `REQUIRES_NEW`)

### 4.1. Vấn đề
Nếu logic kiểm tra hết hạn lease nằm chung trong transaction nghiệp vụ, khi phát hiện lease hết hạn và ném lỗi `LEASE_EXPIRED`, toàn bộ transaction sẽ bị rollback. Hậu quả là trạng thái `EXPIRED` không được lưu vào cơ sở dữ liệu, task vẫn ở trạng thái `CLAIMED` và bị treo vô thời hạn.

### 4.2. Giải pháp `StaffTaskTxHelper`
Tạo riêng Spring Component `StaffTaskTxHelper` với transaction propagation độc lập:
```java
@Component
public class StaffTaskTxHelper {
    private final StaffTaskRepository staffTaskRepository;

    public StaffTaskTxHelper(StaffTaskRepository staffTaskRepository) {
        this.staffTaskRepository = staffTaskRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordExpiredTask(StaffTask task) {
        task.setStatus(TaskStatus.EXPIRED);
        task.setResolutionNote("Tự động hết hạn quyền xử lý (Lease timeout vượt quá 120 phút)");
        staffTaskRepository.saveAndFlush(task);
    }
}
```
Nhờ `Propagation.REQUIRES_NEW`, trạng thái `EXPIRED` lập tức được commit vào database độc lập với transaction của caller.

---

## 5. Phân quyền Nhân sự Chuyên sâu (Granular RBAC)

Hệ thống đã triển khai kiểm tra nhóm nhân sự tại tầng Service:
- Thao tác duyệt KYC của Seller (`POST /api/v1/kyc/{userId}/review`) bắt buộc người thực hiện phải thuộc nhóm `StaffGroup.REVIEW` (hoặc vai trò `ADMIN`).
- Các nhóm nhân sự khác (`SUPPORT`, `AUCTION`, `OPERATIONS`, `FINANCE`) nếu cố tình gọi endpoint duyệt KYC sẽ bị từ chối với mã lỗi HTTP `403 Forbidden` (`FORBIDDEN_STAFF_GROUP`).

---

## 6. Tổng kết Trạng thái Sprint A Hardening
| Hạng mục | Hiện trạng trước | Sau khi Hardening | Kết quả Test |
|---|---|---|---|
| Migration V4 | Lỗi PostgreSQL 17 do `MERGE INTO` | 100% ANSI SQL tương thích Postgres 17 & H2 | PASS |
| Concurrency Claim | Dễ xảy ra tranh chấp dữ liệu | Khóa bi quan `SELECT ... FOR UPDATE` | PASS (409 Conflict) |
| Lease Expiration | Nguy cơ rollback mất trạng thái | Transaction độc lập `REQUIRES_NEW` | PASS |
| 1-Task Limit | Chặn cứng chưa linh hoạt | Cấu hình bật/tắt `enforce-concurrent-limit` | PASS |
| Staff Group RBAC | Kiểm tra role `STAFF` chung chung | Chặn chặt chẽ theo `StaffGroup.REVIEW` | PASS (403 Forbidden) |
