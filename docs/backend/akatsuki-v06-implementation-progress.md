# AKATSUKI v0.6 — TIẾN ĐỘ TRIỂN KHAI & BÁO CÁO KỸ THUẬT (IMPLEMENTATION PROGRESS REPORT)

**Dự án**: Nexus-Personal-Lab  
**Tiêu chuẩn nghiệp vụ**: Akatsuki Business Specification v0.6 (Ngày 07/11/2026)  
**Thời điểm phát hành**: 11/11/2026  
**Trạng thái đợt triển khai**: **HOÀN THÀNH TOÀN DIỆN SPRINT A & XÁC LẬP BASELINE NGHIỆP VỤ MỚI**  
**Cam kết bảo toàn**:
- Thư mục nhóm `C:\Users\ACER\Documents\ChatGPT\OJT\Nexus` được bảo toàn **READ-ONLY**, không bị can thiệp.
- Không thực hiện lệnh push Git lên bất kỳ remote repository nào.
- Các Flyway migrations `V1`, `V2`, `V3` được giữ nguyên vẹn 100%; migration mới đóng gói tại `V4`.
- Không hardcode các chính sách tài chính hoặc ranh giới phân quyền chưa được Product Owner phê duyệt.

---

## 1. TỔNG QUAN KẾT QUẢ TRIỂN KHAI SPRINT A

Trong đợt triển khai Sprint A, hệ thống đã hoàn thành chuyển đổi toàn bộ đường cơ sở nghiệp vụ (Business Baseline) sang chuẩn **Akatsuki v0.6**, đồng thời hiện thực hóa các thành phần kỹ thuật cốt lõi:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                     KẾT QUẢ THỰC HIỆN ĐỢT TRIỂN KHAI SPRINT A                   │
├────────────────────────────┬────────────────────────────────────────────────────┤
│ Hạng mục                   │ Trạng thái & Bằng chứng kiểm thử                   │
├────────────────────────────┼────────────────────────────────────────────────────┤
│ 1. Business Source Audit   │ Đọc và đối chiếu toàn văn 2 tài liệu v0.6          │
│                            │ (132.924 ký tự docx và 22.962 ký tự md)            │
├────────────────────────────┼────────────────────────────────────────────────────┤
│ 2. Xung đột nghiệp vụ      │ Lập báo cáo đối chiếu chi tiết 10 điểm xung đột    │
│                            │ tại docs/backend/akatsuki-v06-conflicts.md         │
├────────────────────────────┼────────────────────────────────────────────────────┤
│ 3. Ma trận quy tắc (BR)    │ Lập bảng ánh xạ toàn diện 32 Business Rules chuẩn   │
│                            │ tại docs/backend/akatsuki-v06-business-mapping.md  │
├────────────────────────────┼────────────────────────────────────────────────────┤
│ 4. Phân quyền Staff        │ Thiết lập 5 nhóm chuyên môn & 24 permissions       │
│                            │ tại docs/backend/akatsuki-v06-actor-permissions.md │
├────────────────────────────┼────────────────────────────────────────────────────┤
│ 5. Database Migration V4   │ Viết và chạy thành công V4__akatsuki_v06_schema.sql│
│                            │ (15 danh mục hệ thống chuẩn, 13 bảng mới)          │
├────────────────────────────┼────────────────────────────────────────────────────┤
│ 6. Backend Task Queue Code │ Hiện thực hóa StaffTask, TaskAssignmentHistory,    │
│                            │ Service atomic claim chống trùng & lease 120 phút  │
├────────────────────────────┼────────────────────────────────────────────────────┤
│ 7. Automated Testing       │ 36/36 Backend Tests PASS (BUILD SUCCESS)           │
│                            │ 122 Frontend Vitest Tests PASS (0 Regressions)     │
│                            │ TypeScript Typecheck & ESLint: 0 Errors            │
└────────────────────────────┴────────────────────────────────────────────────────┘
```

---

## 2. CHI TIẾT CÁC THÀNH PHẦN KỸ THUẬT ĐÃ THỰC THI (CODE & DATABASE)

### 2.1. Cơ sở dữ liệu: Migration V4 (`V4__akatsuki_v06_schema.sql`)
- [V4__akatsuki_v06_schema.sql](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/resources/db/migration/V4__akatsuki_v06_schema.sql) đã được kiểm chứng tự động qua `FlywayMigrationTest`:
  1. Cập nhật và nạp chính xác **15 danh mục hệ thống chuẩn v0.6** (`cat-01` đến `cat-15`).
  2. Tạo 3 bảng phân quyền đa lớp: `staff_permission_groups`, `staff_group_memberships`, `permissions`.
  3. Tạo 2 bảng hàng đợi nhiệm vụ chung: `staff_tasks` (với khóa lạc quan `version` và cột `lease_expires_at`), `task_assignment_history`.
  4. Tạo bảng quản lý phiên bản chỉnh sửa sản phẩm: `product_revisions`.
  5. Tạo 2 bảng quản lý ký gửi Online & Premium: `consignment_requests`, `appraisal_proposals`.
  6. Tạo 2 bảng quản lý kho vật lý Akatsuki: `warehouse_receipts`, `warehouse_movements`.
  7. Tạo 3 bảng quản lý tài chính và giải ngân 7 ngày: `service_fee_payments`, `payout_records`, `reconciliation_records`.

### 2.2. Mã nguồn Backend Spring Boot (Phân hệ Task & Phân quyền)
- **Domain & Enums**:
  - [StaffGroup.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/domain/StaffGroup.java): 5 nhóm chuyên môn `SUPPORT`, `REVIEW`, `AUCTION`, `OPERATIONS`, `FINANCE`.
  - [StaffTaskStatus.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/domain/StaffTaskStatus.java): `PENDING`, `IN_PROGRESS`, `COMPLETED`, `RELEASED`, `EXPIRED`, `REASSIGNED`.
  - [StaffTaskType.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/domain/StaffTaskType.java): 14 loại nhiệm vụ nghiệp vụ.
  - [StaffTaskAction.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/domain/StaffTaskAction.java): Lịch sử chuyển giao task.
  - [StaffTask.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/domain/StaffTask.java): Thực thể JPA hỗ trợ `@Version Long version` cho khóa lạc quan chống nhận trùng đồng thời.
  - [TaskAssignmentHistory.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/domain/TaskAssignmentHistory.java): Thực thể lưu vết lịch sử nhận, trả và chuyển giao.
  - [StaffGroupMembership.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/domain/StaffGroupMembership.java): Quản lý liên kết tài khoản nhân viên với nhóm chuyên môn.
- **Service & Business Logic**:
  - [StaffTaskService.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/service/StaffTaskService.java) và [StaffTaskServiceImpl.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/service/StaffTaskServiceImpl.java):
    - `claimTask`: Kiểm tra nhóm quyền chuyên môn $\rightarrow$ Kiểm tra giới hạn task đang giữ (`maxConcurrentTasks = 1`) $\rightarrow$ Khóa điều kiện chống double-claim $\rightarrow$ Cấp lease 120 phút $\rightarrow$ Ghi log lịch sử.
    - `releaseTask`: Trả task về trạng thái `RELEASED` để nhân viên khác tiếp nhận kèm lý do.
    - `completeTask`: Kiểm tra thời hạn lease (`leaseExpiresAt > now()`); nếu quá 120 phút thì **chặn quyết định**, chuyển task sang `EXPIRED`, ném lỗi `TASK_LEASE_EXPIRED`.
    - `reassignTask`: Hỗ trợ điều phối viên chuyển giao nhiệm vụ có ghi nhận audit.
- **REST Controller**:
  - [StaffTaskController.java](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/java/com/nexus/modules/task/controller/StaffTaskController.java): Cung cấp các endpoint xem hàng đợi theo nhóm (`/queue`), xem task của cá nhân (`/my-active`), nhận việc (`/claim`), trả việc (`/release`), hoàn tất (`/resolve`), và chuyển giao (`/reassign`).

---

## 3. LỘ TRÌNH TRIỂN KHAI CÁC SPRINT TIẾP THEO

Theo đúng kế hoạch chiến lược tại Mục 12 của tài liệu yêu cầu:

```
┌────────────────────────────────────────────────────────────────────────┐
│             LỘ TRÌNH TRIỂN KHAI CÁC SPRINT TIẾP THEO (B -> E)          │
├──────────┬─────────────────────────────────────────────────────────────┤
│ SPRINT B │ PRODUCT, CATALOG, INVENTORY & REVIEW WORKFLOW               │
│          │ - REST API 15 danh mục hệ thống.                            │
│          │ - Quản lý 2 kho logic độc lập (FIXED vs CONSIGNMENT).       │
│          │ - Product Validation (3-10 ảnh, mô tả 25-250, condition).    │
│          │ - Tách Active Version vs Pending Revision (product_revisions│
│          │ - Tích hợp hàng đợi kiểm duyệt REVIEW Task Queue.           │
├──────────┼─────────────────────────────────────────────────────────────┤
│ SPRINT C │ ONLINE & PREMIUM CONSIGNMENT LIFECYCLE                      │
│          │ - Flow 2: Online Consignment & Thẩm định giá (Proposals).   │
│          │ - Flow 3: Premium Consignment & Tiếp nhận kho vật lý.       │
│          │ - Quản lý biên bản tiếp nhận hàng (Warehouse Receipts).     │
│          │ - Bắt buộc thanh toán phí ký gửi trước khi lên lịch.        │
├──────────┼─────────────────────────────────────────────────────────────┤
│ SPRINT D │ AUCTION ENGINE, ORDERS, SHIPPING & FINANCE                  │
│          │ - Manual Bidding Engine duy nhất (Anti-sniping 10m + 3m).    │
│          │ - Xử lý bùng cọc 24h: Tịch thu cọc 70/30, cấm bidder 2.    │
│          │ - Seller xác nhận đơn 30 phút & Auto-Confirm.               │
│          │ - SLA giao hàng GHN 48h/72h quét nhận thực tế.              │
│          │ - Giữ tiền Escrow 7 ngày sau DELIVERED & đối soát COD.      │
├──────────┼─────────────────────────────────────────────────────────────┤
│ SPRINT E │ FRONTEND REAL ADAPTER INTEGRATION & E2E VERIFICATION        │
│          │ - Nối HttpClient với REST API Backend thực tế.              │
│          │ - Điều chỉnh giao diện Staff phân theo 5 hàng đợi nhóm.     │
│          │ - Full Actor E2E Testing, Browser Automation, Regression.   │
└──────────┴─────────────────────────────────────────────────────────────┘
```

---

## 4. DANH MỤC CÁC VẤN ĐỀ CẦN PRODUCT OWNER PHÊ DUYỆT CHÍNH THỨC

Để hoàn thiện các Sprint tiếp theo mà không vi phạm nguyên tắc bảo mật và nghiệp vụ, các câu hỏi sau được gửi tới Product Owner:

1. **Biểu phí chính thức cho dịch vụ ký gửi Online và Premium**:
   - Hiện trạng: Master v0.6 đề xuất phí tính theo % giá trị thị trường thẩm định cuối; Main Flows đề xuất 6% + 3.000đ cho đơn bán trực tiếp và 6% hoa hồng đấu giá thành công.
   - Câu hỏi: Đề nghị PO ban hành bảng biểu phí chính thức để đưa vào cấu hình Backend.
2. **Quy định hoàn phí / giữ phí khi Seller rút hàng Premium sau khi kiểm tra**:
   - Hiện trạng: Master v0.6 quy định chỉ thu "phí kiểm tra đã công bố", nhưng số tiền chưa được định lượng.
   - Câu hỏi: Mức phí kiểm định cố định là bao nhiêu khi Seller hủy yêu cầu Premium sau khi hàng đã về kho?
3. **Chính sách Phê duyệt kép (Dual Approval)**:
   - Hiện trạng: Đang đề xuất ngưỡng giải ngân $\ge 50$ triệu hoặc điều chỉnh kho $\ge 20$ triệu cần 2 người duyệt.
   - Câu hỏi: PO có chốt áp dụng quy tắc này cho MVP v0.6 hay không?
4. **Cơ chế mở phiên đấu giá**:
   - Hiện trạng: Mở ngay lập tức sau khi hoàn tất hồ sơ hay bắt buộc phải lên lịch trước?
   - Câu hỏi: PO lựa chọn phương án nào làm mặc định trong MVP?
