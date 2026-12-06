# AKATSUKI v0.6 — BÁO CÁO TRIỂN KHAI SPRINT C BACKEND
## KÝ GỬI ĐẤU GIÁ (ONLINE & PREMIUM), ĐỀ XUẤT ĐỊNH GIÁ CÓ VERSIONING, LƯU KÝ KHO VẬT LÝ VÀ ĐIỀU KIỆN LẬP LỊCH ĐẤU GIÁ

**Dự án:** `Nexus-Personal-Lab`  
**Chuẩn nghiệp vụ:** Akatsuki Business Specification v0.6 (`Akatsuki_Dac_ta_Nghiep_vu_Tong_hop_v0.6_2026-11-07.docx` & `main_flows_business_rules_catalog (1).md`)  
**Đơn vị thực hiện:** Senior Spring Boot Engineer, PostgreSQL Database Architect, React Frontend Engineer, QA Automation Specialist  
**Thời gian hoàn thành:** 2026-11-11  

---

## 1. TỔNG QUAN KẾT QUẢ TRIỂN KHAI SPRINT C

Sprint C Backend tập trung giải quyết trọn vẹn nghiệp vụ Ký gửi Đấu giá theo đúng tinh thần và điều khoản Akatsuki v0.6:
1. **Thay thế hoàn toàn Stub Endpoint:** Chấm dứt việc trả chuỗi `csr-xxxx` ngẫu nhiên. Tạo JPA Entity `ConsignmentRequest`, Repository và Service lưu trữ thực tế vào bảng `consignment_requests`.
2. **Định hình 2 Hình thức Ký gửi (Service Mode):**
   - **ONLINE CONSIGNMENT:** Người bán tự bảo quản hiện vật tại kho riêng, không phát sinh lưu ký kho Akatsuki (`physicalCustody = false`), tự chịu trách nhiệm đóng gói bàn giao GHN khi trúng đấu giá.
   - **PREMIUM CONSIGNMENT:** Hiện vật được vận chuyển về trung tâm kiểm định Akatsuki (`inboundTrackingNumber`, `inboundCarrier`), chuyên viên OPERATIONS nghiệm thu thực tế, lập biên bản `WarehouseReceipt`, kích hoạt lưu ký an ninh cao (`physicalCustody = true`) và sinh Task chụp ảnh studio cho chuyên viên AUCTION.
3. **Thẩm định & Proposal Versioning (AUCTION Staff):**
   - Chuyên viên AUCTION thẩm định định giá thị trường (`marketValuation`), đề xuất Giá khởi điểm (`startingPrice`), Giá bảo lưu (`reservePrice`), Mua ngay (`buyNowPrice`).
   - Tiền cọc đấu giá được chốt cố định: **10% Giá khởi điểm (Starting Price)**, xóa bỏ nhầm lẫn 10–20%.
   - Cơ chế Versioning tăng dần (v1, v2...); các phiên bản cũ tự động chuyển sang trạng thái `SUPERSEDED`.
4. **Quyền Chấp thuận của Người Bán (Seller Consent):**
   - Người bán xem chi tiết từng đề xuất định giá.
   - Chấp thuận (`accept`) $\rightarrow$ Chuyển trạng thái `PROPOSAL_ACCEPTED`.
   - Yêu cầu điều chỉnh (`reject`) $\rightarrow$ Bắt buộc nêu rõ lý do tối thiểu 10 ký tự, chuyển đề xuất thành `REJECTED`, kích hoạt lại task cho chuyên viên AUCTION thẩm định phiên bản kế tiếp.
5. **Điều kiện Phí Dịch vụ (Service Fee Preconditions):**
   - Phí dịch vụ tính theo Định giá thị trường (Assessed Market Value) theo `BR-FEE-01`.
   - Minh bạch hóa trạng thái: Vì biểu phí chưa được PO phê duyệt chính thức, hệ thống dừng tại trạng thái chờ chính sách (`feePolicyStatus = PENDING_POLICY`), không tự động hardcode số tiền và không tự ý bypass sang `PAID` trong môi trường sản xuất.
6. **Điều kiện Lập lịch Đấu giá (Scheduling Eligibility Guards):**
   - Cung cấp cơ chế kiểm duyệt trước khi tạo Auction Lot thật: Đề xuất đã duyệt, phí đã thanh toán, đối với Premium bắt buộc đã lưu kho thực tế và hoàn tất biên tập tiêu đề đặc quyền.

---

## 2. KIẾN TRÚC MÃ NGUỒN & CSDL SPRINT C

### 2.1. Flyway Migration V6 (`V6__consignment_sprint_c_enhancements.sql`)
- Tận dụng cấu trúc schema đã có từ `V4__akatsuki_v06_schema.sql` (`consignment_requests`, `appraisal_proposals`, `warehouse_receipts`, `warehouse_movements`, `service_fee_payments`, `staff_tasks`).
- Bổ sung các cột nâng cao:
  - `consignment_requests`: `inbound_tracking_number`, `inbound_carrier`, `physical_custody`, `premium_title`, `premium_description`, `scheduling_eligible`, `fee_policy_status`.
  - `warehouse_receipts`: `quantity`, `serial_number`, `discrepancy_notes`, `receipt_status`.
  - Tạo các chỉ mục tối ưu tìm kiếm: `idx_cr_sched`, `idx_wr_status`.

### 2.2. Danh mục Class & Entity Java Spring Boot
| Lớp / File Java | Package | Vai trò nghiệp vụ |
|---|---|---|
| `ConsignmentRequest` | `com.nexus.modules.consignment.domain` | Entity JPA đại diện hồ sơ ký gửi đấu giá |
| `ConsignmentServiceType` | `com.nexus.modules.consignment.domain` | Enum `ONLINE`, `PREMIUM` |
| `ConsignmentStatus` | `com.nexus.modules.consignment.domain` | Enum trạng thái vòng đời hồ sơ |
| `AppraisalProposal` | `com.nexus.modules.consignment.domain` | Entity JPA đề xuất thẩm định giá có version |
| `ProposalStatus` | `com.nexus.modules.consignment.domain` | Enum `DRAFT`, `SUBMITTED`, `ACCEPTED`, `SUPERSEDED`, `REJECTED` |
| `WarehouseReceipt` | `com.nexus.modules.consignment.domain` | Entity JPA biên bản tiếp nhận kho vật lý |
| `WarehouseReceiptStatus` | `com.nexus.modules.consignment.domain` | Enum `COMPLETED`, `ON_HOLD`, `REJECTED` |
| `WarehouseMovement` | `com.nexus.modules.consignment.domain` | Entity JPA ghi nhận dịch chuyển kho và vận đơn gửi hàng |
| `ServiceFeePayment` | `com.nexus.modules.consignment.domain` | Entity JPA hồ sơ thanh toán phí dịch vụ ký gửi |
| `ConsignmentRequestRepository` | `com.nexus.modules.consignment.repository` | Spring Data JPA Repository cho hồ sơ ký gửi |
| `AppraisalProposalRepository` | `com.nexus.modules.consignment.repository` | Spring Data JPA Repository cho đề xuất định giá |
| `WarehouseReceiptRepository` | `com.nexus.modules.consignment.repository` | Spring Data JPA Repository cho biên bản kho |
| `WarehouseMovementRepository` | `com.nexus.modules.consignment.repository` | Spring Data JPA Repository cho dịch chuyển kho |
| `ServiceFeePaymentRepository` | `com.nexus.modules.consignment.repository` | Spring Data JPA Repository cho thanh toán phí |
| `ConsignmentService` / `Impl` | `com.nexus.modules.consignment.service` | Xử lý toàn bộ logic nghiệp vụ, guards và state machine |
| `SellerConsignmentController` | `com.nexus.modules.consignment.controller` | REST API cho Người bán quản lý ký gửi |
| `StaffAuctionController` | `com.nexus.modules.consignment.controller` | REST API cho chuyên viên AUCTION thẩm định giá |
| `StaffWarehouseController` | `com.nexus.modules.consignment.controller` | REST API cho chuyên viên OPERATIONS tiếp nhận kho |
| `StaffFinanceController` | `com.nexus.modules.consignment.controller` | REST API cho chuyên viên FINANCE xác nhận phí |

---

## 3. DANH MỤC API CONTROLLERS HOÀN THIỆN

### 3.1. Phân hệ Người Bán (`/api/v1/seller`)
- `POST /api/v1/seller/products/{id}/consignment-request`: Đăng ký dịch vụ đấu giá (lưu thật vào DB, sinh task AUCTION).
- `GET /api/v1/seller/consignment-requests`: Xem danh sách hồ sơ ký gửi của Seller.
- `GET /api/v1/seller/consignment-requests/{id}`: Xem chi tiết hồ sơ kèm đề xuất định giá mới nhất.
- `GET /api/v1/seller/consignment-requests/{id}/proposals`: Xem lịch sử các phiên bản đề xuất định giá.
- `POST /api/v1/seller/consignment-requests/{id}/proposals/{proposalId}/accept`: Chấp thuận đề xuất định giá.
- `POST /api/v1/seller/consignment-requests/{id}/proposals/{proposalId}/reject`: Yêu cầu điều chỉnh đề xuất kèm phản hồi $\ge 10$ ký tự.
- `POST /api/v1/seller/consignment-requests/{id}/inbound-shipment`: Cung cấp mã vận đơn gửi hiện vật về kho Premium.

### 3.2. Phân hệ Chuyên viên AUCTION (`/api/v1/staff/auction`)
- `GET /api/v1/staff/auction/consignment-requests`: Danh sách hồ sơ ký gửi cần thẩm định.
- `GET /api/v1/staff/auction/consignment-requests/{id}`: Chi tiết hồ sơ cho chuyên viên thẩm định.
- `POST /api/v1/staff/auction/consignment-requests/{id}/proposals`: Tạo đề xuất thẩm định giá có version.
- `GET /api/v1/staff/auction/consignment-requests/{id}/proposals`: Lịch sử các phiên bản đề xuất.
- `POST /api/v1/staff/auction/consignment-requests/{id}/premium-content`: Biên tập tiêu đề & mô tả studio cho hiện vật Premium đã lưu kho.
- `GET /api/v1/staff/auction/consignment-requests/{id}/scheduling-eligibility`: Kiểm tra điều kiện lập lịch đấu giá (Scheduling Guards).

### 3.3. Phân hệ Vận hành Kho OPERATIONS (`/api/v1/staff/operations`)
- `POST /api/v1/staff/operations/warehouse-receipts/{id}`: Lập biên bản nghiệm thu nhập kho vật lý (bắt buộc quyền OPERATIONS).
- `GET /api/v1/staff/operations/warehouse-receipts/{id}`: Tra cứu biên bản nhập kho.

### 3.4. Phân hệ Tài chính FINANCE (`/api/v1/staff/finance`)
- `POST /api/v1/staff/finance/consignment-requests/{id}/fee-payment`: Ghi nhận thanh toán phí dịch vụ ký gửi (hỗ trợ test-fixture cách ly).

---

## 4. BÁO CÁO KẾT QUẢ KIỂM THỬ TỰ ĐỘNG

### 4.1. Spring Boot Backend Tests (JUnit 5 & MockMvc)
- **Tập tin kiểm thử:** `ConsignmentIntegrationTest.java` (11 kịch bản tích hợp chuyên sâu) + 11 test suites cũ.
- **Tổng số tests:** **73 tests run, 0 failures, 0 errors, 0 skipped**.
- **Kết quả:** **BUILD SUCCESS** (Thời gian thực thi: 01:44 min trên môi trường H2 In-Memory).

### 4.2. Frontend Tests (React 19 & Vitest)
- **Tập tin kiểm thử mới:** `tests/sprint-c-consignment.test.ts` (7 kịch bản kiểm tra contract API và tính tương thích ngược).
- **Tổng số tests:** **144 tests PASSING across 11 test files**, 15 todo.
- **Code Quality:** `npm run typecheck` $\rightarrow$ 0 errors; `npm run lint` $\rightarrow$ 0 errors, 0 warnings; `npm run build` $\rightarrow$ 6.13s sạch sẽ.

---

## 5. CÔNG BỐ TRUNG THỰC VỀ MÔI TRƯỜNG DATABASE

- **Trạng thái thực tế:** Toàn bộ kiểm thử Backend Spring Boot được thực thi trên hồ sơ `test` sử dụng **H2 In-Memory Database** với `MODE=PostgreSQL` và Flyway migrations V1–V6.
- **PostgreSQL 17 trên Windows:** Service `postgresql-x64-17` hiện tại không hoạt động trên cổng 5432 của máy chủ cục bộ này. Hệ thống tuân thủ nghiêm ngặt nguyên tắc **KHÔNG khai man kết nối PostgreSQL**.
- **Bảo toàn kho nhóm:** Thư mục nhóm `C:\Users\ACER\Documents\ChatGPT\OJT\Nexus` được giữ **READ-ONLY 100%**.

---

## 6. PHẠM VI CHUYỂN GIAO SPRINT D

Theo đúng phân định phạm vi:
- **Sprint C hoàn thành:** Đăng ký ký gửi, Thẩm định giá, Versioning, Chấp thuận người bán, Điều kiện phí, Vận chuyển kho Premium, Nghiệm thu vật lý, Lưu ký an ninh cao, Biên tập nội dung studio và Điều kiện lập lịch.
- **Sprint D kế thừa:** Đấu giá thời gian thực (Real Bidding Engine), Bước giá & Mua ngay, Khóa cọc người tham gia, Chốt phiên & Phạt bùng cọc Winner 24h, Đơn hàng & Thanh toán Checkout, Tích hợp vận đơn GHN chiều giao và Giải ngân Escrow 7 ngày.
