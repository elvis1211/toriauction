# TORII — Quy tắc Nghiệp vụ Hệ thống Quản lý Kho Lưu ký (WMS Business Rules)

## 1. Phạm vi & Nguyên tắc Tích hợp
Hệ thống Quản lý Kho Lưu ký (Warehouse Management System — WMS) của TORII mở rộng trực tiếp mô-đun Ký gửi Đấu giá (`consignment`), Đấu giá (`auction`), Đơn hàng & Vận chuyển (`order`) và Phân quyền RBAC (`security`/`task`) mà không phá vỡ bất kỳ quy tắc hiện hữu nào.

### Phân biệt cốt lõi ONLINE vs PREMIUM
| Tiêu chí | Ký gửi ONLINE | Ký gửi PREMIUM (Lưu ký Kho TORII) |
|---|---|---|
| Nơi bảo quản hiện vật | Người bán tự lưu giữ | Kho vật lý TORII quản lý (`warehouses`) |
| Bắt buộc vận đơn nhập kho & biên bản nhập kho | Không (`physical_custody = false`) | Có (`inbound_tracking_number` + `WarehouseReceipt` + `WarehouseInventoryItem`) |
| Xếp vị trí ma trận kho (`Zone → Rack → Shelf → Cell`) | Không áp dụng | Bắt buộc tương thích danh mục & sức chứa |
| Người xuất kho & tạo vận đơn giao người mua | Người bán (`SELLER`) | Nhân sự nhóm `OPERATIONS` từ kho vật lý |
| Nơi tiếp nhận hàng hoàn trả từ người mua | Người bán (`SELLER`) | Kho vật lý TORII (`OPERATIONS` -> `BUYER_RETURN_INTAKE`) |

## 2. Cấu trúc Phân cấp Kho Hàng Cấu hình được
Mọi kho lưu ký tuân theo cây phân cấp 5 tầng được lưu trong PostgreSQL (migration `V27__consignment_wms_module.sql` và mở rộng `V28__wms_integrity_and_rbac_hardening.sql`):

`Warehouse (Kho) → Zone (Khu vực / Gian danh mục) → Rack (Kệ) → Shelf (Tầng) → Storage Cell (Ô lưu trữ)`

- **Mã vị trí chuẩn hóa (Deterministic Location Code):** `<WAREHOUSE_CODE>-<ZONE_CODE>-<RACK_CODE>-<SHELF_CODE>-<CELL_CODE>` (ví dụ: `WH01-Z01-R01-S01-C01`).
- **Kho mặc định cấu hình sẵn (synthetic presentation labels — đối chiếu 100% theo `V4__akatsuki_v06_schema.sql` và `V27__consignment_wms_module.sql`):**
  - `WH01` — Kho Lưu Ký Trung Tâm A: 15 khu vực lưu trữ tương ứng 1:1 với 15 danh mục chuẩn (`cat-01` Đồng hồ → `Z01`, `cat-02` Túi xách hàng hiệu → `Z02`, `cat-03` Trang sức & đá quý → `Z03`, `cat-04` Sneakers → `Z04`, `cat-05` Trading Card → `Z05`, `cat-06` Figure & mô hình → `Z06`, `cat-07` LEGO sưu tầm → `Z07`, `cat-08` Đồ cổ → `Z08`, `cat-09` Tranh nghệ thuật → `Z09`, `cat-10` Máy ảnh & ống kính → `Z10`, `cat-11` Nhạc cụ → `Z11`, `cat-12` Điện thoại → `Z12`, `cat-13` Laptop → `Z13`, `cat-14` Nước hoa cao cấp → `Z14`, `cat-15` Xe sưu tầm → `Z15`) cùng 4 khu chức năng (`INB` Chờ nhập, `INS` Kiểm định, `QRT` Cách ly, `OUT` Chờ xuất).
  - `WH02` — Kho Lưu Ký Hàng Lớn & Chuyên Dụng B: chuyên chứa danh mục hàng cồng kềnh/quá khổ (`cat-11` Nhạc cụ tại `Z11`, `cat-15` Xe sưu tầm tại `Z15`) và khu cách ly riêng (`QRT`).
- **Quy tắc tương thích Danh mục & Đặc tính lưu trữ (`BR-WMS-CAT-01`):**
  - Mỗi khu vực có `storage_type` riêng (`SECURE_VAULT`, `PROTECTED_COMPARTMENT`, `STANDARD_SHELF`, `LARGE_BAY`, `OVERSIZED_BAY`, `QUARANTINE_AREA`, `INBOUND_STAGING`, `INSPECTION_AREA`, `OUTBOUND_STAGING`) và tập `allowed_category_ids`.
  - Hệ thống chặn cứng (`409 CONFLICT`) mọi thao tác xếp hiện vật vào khu vực không tương thích danh mục (ví dụ: không thể xếp Xe sưu tầm `cat-15` vào ngăn bảo vệ Trading Card `zone-wh01-z05`).
  - Không cho phép xếp lưu kho cố định (`STORED`) vào các khu tạm (`INBOUND_STAGING`, `INSPECTION_AREA`, `OUTBOUND_STAGING`).
  - Chỉ hiện vật đang có trạng thái kiểm định `QUARANTINED`, `DISCREPANCY_DETECTED` hoặc `REINSPECTION_REQUIRED` (hoặc thao tác `QUARANTINE_MOVE`) mới được phép xếp vào `QUARANTINE_AREA`.

## 3. Tách biệt Các Chiều Trạng thái Nghiệp vụ (`BR-WMS-STATE-01`)
Hệ thống không bao giờ gộp chung trạng thái vật lý kho với trạng thái thương mại:
1. **Physical Custody Status (`custody_status`):** `AWAITING_INBOUND` → `RECEIVED` → `STORED` ↔ `IN_MOVEMENT` → `OUTBOUND_PREP` → `RELEASED` (giao người mua) / `RETURNED` (nhận hàng hoàn từ người mua về kho, bắt buộc `REINSPECTION_REQUIRED`) / `RETURNED_TO_SELLER` (xuất trả dứt điểm cho người bán, trạng thái kết thúc, `physical_quantity = 0`, `location_id = null`).
2. **Inspection & Verification Status (`inspection_status`):** `PENDING_INSPECTION`, `INSPECTED`, `REINSPECTION_REQUIRED`, `DISCREPANCY_DETECTED`, `QUARANTINED`.
3. **Consignment Status:** `SUBMITTED`, `PROPOSAL_PENDING`, `PROPOSAL_ACCEPTED`, `FEE_PAID`, `CANCELLED`, `WITHDRAWN`.
4. **Auction Status:** `SCHEDULED`, `LIVE`, `SOLD`, `UNSOLD`, `DEFAULTED`, `CANCELLED`.
5. **Order / Payment / Shipping Status:** Độc lập trong bảng `orders` và `shipments`.

## 4. Quy tắc Nhập kho, Kiểm định & Bằng chứng (`BR-WMS-INB-01..03`)
- Chỉ hồ sơ `PREMIUM` đã đạt `status = FEE_PAID`, `fee_policy_status = PAID` và có `inbound_tracking_number` mới đủ điều kiện lập biên bản tiếp nhận nhập kho.
- Chặn lập biên bản trùng lặp (`409 CONFLICT`) trên cùng `consignment_request_id`.
- Mọi ảnh bằng chứng (`WarehouseEvidenceValidator`) bắt buộc kiểm tra định dạng an toàn:
  - Chấp nhận đường dẫn nội bộ/HTTPS có phần mở rộng `.jpg/.jpeg/.png/.webp/.tif/.tiff` hoặc Data URI base64 có kích thước `1 byte..2MB` và khớp **magic bytes nhị phân thực tế** (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF...WEBP`, TIFF `49 49 2A 00` / `4D 4D 00 2A`).
  - Chặn SVG, `javascript:`, `<script>`, dữ liệu base64 lỗi, ảnh giả mạo magic bytes, hoặc vượt quá 2MB (`400 INVALID_REQUEST_PAYLOAD`).

## 5. Quy tắc Sức chứa, Đồng thời & Kiểm kê (`BR-WMS-CAP-01`, `BR-WMS-REC-01`)
- Bất biến dữ liệu bắt buộc trên mọi ô lưu trữ: `0 <= current_occupancy <= capacity`.
- Mọi thao tác cấp phát ô (`allocateLocation`), điều chuyển (`moveInventoryItem`) và bàn giao xuất kho (`completeOutboundHandover`) sử dụng khóa bi quan (`PESSIMISTIC_WRITE` — `SELECT ... FOR UPDATE`) kết hợp thứ tự khóa tăng dần theo `locationId` để chống tranh chấp đồng thời và chống deadlock.
- Kiểm kê định kỳ (`createReconciliation`) nếu phát hiện sai lệch số lượng, sai vị trí hoặc thay đổi tình trạng sẽ tự động mở bản ghi `DISCREPANCY_OPEN` và chuyển `inspection_status = DISCREPANCY_DETECTED`, ngay lập tức chặn lập lịch đấu giá và chặn xuất kho cho tới khi được xử lý (`RESOLVED`).

## 6. Quy tắc Tích hợp Đấu giá, Xuất kho & Hàng hoàn (`BR-WMS-OUT-01..04`)
- **Chặn đấu giá khi kho có vấn đề:** `ConsignmentServiceImpl.checkSchedulingEligibility` gọi `WarehouseLifecycleHook.getSchedulingBlockers` để chặn lập lịch nếu hiện vật đang ở trạng thái `QUARANTINED`, `DISCREPANCY_DETECTED`, `REINSPECTION_REQUIRED`, `RELEASED` hoặc `RETURNED`.
- **Chặn xuất kho trái phép:** `prepareOutbound` và `completeOutboundHandover` chặn cứng (`409 CONFLICT`) nếu:
  - Hiện vật đang bị cách ly / có sai lệch / cần tái kiểm định.
  - Chưa xác nhận tái kiểm định tình trạng trước khi xuất (`conditionRecheckPassed = false` → `400`).
  - Đơn hàng chưa thanh toán (`VNPAY` chưa `PAID`), đã hủy (`CANCELLED`), đã hoàn trả (`RETURNED`), đã hoàn tiền (`REFUNDED`), hoặc không khớp sản phẩm/phiên đấu giá.
  - Hiện vật đã được xuất kho trước đó (chống xuất trùng).
- **Hoàn tất xuất kho:** Bắt buộc trải qua đúng tuần tự `PICKING` → `PACKED` → `RELEASED` (chặn cứng nhảy bước `PICKING` → `RELEASED` với `409 CONFLICT`). Khi hoàn tất bàn giao: giải phóng chính xác `current_occupancy - 1`, khôi phục trạng thái `AVAILABLE` cho ô lưu trữ, đặt `custody_status = RELEASED` (giao người mua) hoặc `RETURNED_TO_SELLER` (trả dứt điểm người bán, `physical_quantity = 0`), ghi lịch sử vào cả `warehouse_inventory_movements`, `warehouse_movements` và `warehouse_audit_events`.
- **Hàng hoàn từ người mua:** Khi `OPERATIONS` xác nhận nhận hàng hoàn cho đơn `PREMIUM_AUCTION`, hook `onBuyerReturnReceived` (idempotent theo `returnRequestId`) tự động đặt `custody_status = RETURNED`, `inspection_status = REINSPECTION_REQUIRED`, `physical_quantity = expected_quantity`, xóa vị trí cũ (`location_id = null`) và ghi chuyển động `BUYER_RETURN_INTAKE`. Hiện vật hoàn trả sau khi tái kiểm định đạt và xếp kho lại có thể tiếp tục chu trình xuất kho kế tiếp (giao đơn mới hoặc `RETURN_TO_SELLER`).

## 7. Ranh giới Chính sách Chưa Phê duyệt (Explicitly Blocked Policies)
Các nghiệp vụ sau **chưa có chính sách phê duyệt chính thức** nên hệ thống chủ động khóa chặt và trả lỗi minh bạch thay vì tự ý triển khai giả định:
1. **Chuyển kho liên cơ sở (Inter-Warehouse Transfer):** Mọi yêu cầu điều chuyển giữa hai kho khác nhau (qua `moveInventoryItem` hoặc `/inter-warehouse-transfer`) đều bị chặn cứng với `409 CONFLICT` (`BLOCKED_BY_UNAPPROVED_POLICY`).
2. **Tự động bồi thường tài chính khi mất mát/hư hại trong kho:** Hệ thống chỉ ghi nhận sai lệch (`DISCREPANCY_OPEN`) và chuyển điều tra (`INVESTIGATION_FLAGGED` / `QUARANTINED`), không tự sinh lệnh chi/cộng tiền ví.
3. **Biểu phí ký gửi chính thức (`ApprovedFeePolicy`):** Giữ nguyên trạng thái `PENDING_POLICY` / `BLOCKED` ngoài profile `test`.
4. **Thanh toán VNPay Production & Tạo đơn GHN Production:** Giữ nguyên kiểm soát cấu hình an toàn từ QA-3A.
