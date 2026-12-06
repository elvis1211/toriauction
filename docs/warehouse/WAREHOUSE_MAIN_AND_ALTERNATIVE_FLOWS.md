# TORII — Luồng Nghiệp vụ Chính & Luồng Thay thế Hệ thống Kho (Main & Alternative Flows)

## 1. Luồng Chính (Main Happy-Path Flows)

### MF-01: Cấu hình Hệ thống Kho & Ma trận Danh mục (ADMIN)
1. Quản trị viên (`ADMIN`) đăng nhập qua `/internal/login`, mở `/admin` → tab **Quản lý Kho WMS**.
2. Kiểm tra danh sách kho hiện hành (`WH01`, `WH02`) với số khu vực, số ô và tỷ lệ lấp đầy thực tế.
3. Có thể tạo kho mới (`POST /api/v1/admin/warehouses`), tạo khu vực gắn một hoặc nhiều danh mục trong 15 danh mục (`POST /api/v1/admin/warehouses/{id}/zones`), hoặc tạo hàng loạt kệ/tầng/ô (`POST /api/v1/admin/warehouses/zones/{zoneId}/locations/batch`).
4. Mọi thay đổi được ghi ngay vào `warehouse_audit_events`.

### MF-02: Tiếp nhận Nhập kho Ký gửi Premium (OPERATIONS)
1. Người bán đã chấp thuận đề xuất định giá, hoàn tất phí dịch vụ (`FEE_PAID` / `PAID`) và khai báo mã vận đơn gửi hiện vật (`inbound_tracking_number`).
2. Nhân sự `OPERATIONS` mở `/staff/operations` → tab **Tiếp nhận ký gửi** (hoặc truy vấn `GET /api/v1/staff/warehouse/inbound-queue`).
3. Nhấn **Tiếp nhận nhập kho**, ghi nhận số lượng thực nhận, phân hạng tình trạng (`MINT`, `GRADE_A`..`DAMAGED`), tình trạng bao bì, phụ kiện, số serial, tải ảnh bằng chứng và tùy chọn xếp ngay vào ô trống tương thích danh mục.
4. Hệ thống đồng bộ tạo `WarehouseReceipt (COMPLETED)` + `WarehouseInventoryItem` + `WarehouseInspection (INTAKE)` + `WarehouseEvidence` + `WarehouseAuditEvent`, bật `physical_custody = true` và sinh nhiệm vụ `PREMIUM_STUDIO_LOT` cho nhóm `AUCTION`.

### MF-03: Xếp vị trí Lưu trữ & Quan sát Ma trận Kho (OPERATIONS)
1. Nhân sự `OPERATIONS` xem hiện vật ở trạng thái `RECEIVED` (chờ xếp ô), mở hồ sơ hiện vật (`WarehouseItemDetailModal`).
2. Hệ thống tự động gợi ý các ô còn trống, đang hoạt động và phù hợp danh mục (`GET /api/v1/staff/warehouse/items/{id}/suggested-locations`).
3. Nhân sự chọn ô đích và xác nhận (`POST /api/v1/staff/warehouse/items/{id}/allocate`).
4. Ô đích tăng `current_occupancy`, chuyển `OCCUPIED` nếu đạt `capacity`, hiện vật chuyển `custody_status = STORED`, ghi `WarehouseInventoryMovement (INBOUND_PUTAWAY)` và hiển thị ngay trên **Ma trận kho** (cả chế độ Lưới Ma trận lẫn chế độ Danh sách/Bảng).

### MF-04: Theo dõi Quyền Lưu ký & Ảnh Kiểm định của Người bán (SELLER)
1. Người bán (`SELLER`) mở `/seller`, tìm hồ sơ ký gửi `PREMIUM` của chính mình và bấm **Xem tiến độ lưu ký**.
2. Hệ thống gọi `GET /api/v1/seller/consignment-requests/{id}/warehouse-custody`.
3. Người bán xem được tiến độ lưu ký (`Đã tiếp nhận` / `Đang lưu kho` / `Đã xuất kho`), trạng thái kiểm định, phân hạng và **chỉ các ảnh có cờ `sellerVisible = true`**. Toàn bộ mã kho/khu vực/kệ/tầng/ô nội bộ bị loại bỏ hoàn toàn khỏi DTO và giao diện.

### MF-05: Điều chuyển Nội bộ trong cùng Kho (OPERATIONS)
1. Nhân sự `OPERATIONS` chọn hiện vật đang `STORED`, chọn ô đích khác còn sức chứa và tương thích danh mục trong **cùng một kho**, nhập lý do điều chuyển (>= 5 ký tự).
2. Hệ thống khóa bi quan cả ô nguồn và ô đích theo thứ tự ID tăng dần, giảm sức chứa ô nguồn (khôi phục `AVAILABLE`), tăng sức chứa ô đích, ghi `INTERNAL_RELOCATION` và `WarehouseAuditEvent`.

### MF-06: Phối hợp Sẵn sàng Đấu giá (AUCTION ↔ OPERATIONS)
1. Nhân sự nhóm `AUCTION` mở `/staff/auction`; hệ thống tự động nạp `GET /api/v1/staff/warehouse/readiness`.
2. Mỗi hồ sơ `PREMIUM` hiển thị rõ nhãn trạng thái kho (`Kho: Đang lưu kho · Đạt kiểm định`).
3. Khi `AUCTION` kiểm tra điều kiện lập lịch (`checkSchedulingEligibility`), hệ thống xác nhận cả biên bản nhập kho lẫn trạng thái kho WMS không bị cách ly/sai lệch.

### MF-07: Kiểm kê Định kỳ & Xuất kho Giao Người Thắng Đấu giá (OPERATIONS)
1. Khi thực hiện kiểm kê khớp (`createReconciliation`), hệ thống cập nhật `last_verified_at` cho cả hiện vật và ô lưu trữ.
2. Sau khi phiên đấu giá kết thúc có người thắng và đơn `PREMIUM_AUCTION` đã thanh toán hợp lệ (`PAID` + `CONFIRMED`/`SHIPPING`), hiện vật xuất hiện trong **Xuất kho & Vận chuyển**.
3. `OPERATIONS` thực hiện tuần tự: **Lấy hàng & Chuẩn bị xuất** (`prepareOutbound`, bắt buộc `conditionRecheckPassed=true`) → **Xác nhận đóng gói** (`markOutboundPacked` + ảnh đóng gói) → **Bàn giao xuất kho** (`completeOutboundHandover`).
4. Ô lưu trữ được giải phóng an toàn (`current_occupancy - 1`, khôi phục `AVAILABLE`), hiện vật chuyển `RELEASED` (`physical_quantity = 0`) và ghi nhận lịch sử xuất kho.

---

## 2. Luồng Thay thế & Xử lý Ngoại lệ (Alternative & Exception Flows)

### AF-01: Phát hiện Sai khác khi Tiếp nhận Nhập kho
- Nếu `OPERATIONS` đánh dấu `hasDiscrepancy = true` (kèm mô tả bắt buộc), biên bản được lưu ở trạng thái `ON_HOLD`, `physical_custody = false`, và bản ghi tồn kho mang `inspection_status = DISCREPANCY_DETECTED`.
- Hiện vật có thể được đưa vào khu cách ly (`QRT`) để xử lý và bị chặn lập lịch đấu giá cho đến khi tái kiểm định (`REINSPECTION`) đạt `PASSED`.

### AF-02: Xếp nhầm Danh mục / Ô đầy / Ô tạm khóa / Khu tạm
- Xếp sản phẩm sai danh mục (VD: Xe cộ vào ngăn Thẻ bài), xếp vào ô `OCCUPIED` / `UNAVAILABLE`, hoặc xếp cố định vào khu `INBOUND_STAGING` → Hệ thống từ chối bằng `409 CONFLICT` và giữ nguyên trạng thái DB.

### AF-03: Phát hiện Sai lệch trong Kiểm kê & Giải quyết
- Kiểm kê thực đếm lệch số lượng, sai vị trí hoặc đổi tình trạng → Hệ thống mở bản ghi `DISCREPANCY_OPEN`, chuyển hiện vật sang `DISCREPANCY_DETECTED`, hiển thị cảnh báo đỏ trên Ma trận kho và chặn cả lập lịch đấu giá lẫn xuất kho.
- Khi xử lý (`resolveReconciliation`):
  - `RESOLVED` (+ `clearItemDiscrepancy=true`): Khôi phục `INSPECTED` nếu không còn sai lệch mở nào khác.
  - `REINSPECTION_REQUESTED`: Chuyển `REINSPECTION_REQUIRED`.
  - `INVESTIGATION_FLAGGED`: Tự động chuyển `QUARANTINED` (không tự chi bồi thường tài chính).

### AF-04: Xuất trả Hiện vật cho Người bán (`RETURN_TO_SELLER`)
- Áp dụng khi hồ sơ bị hủy/rút (`CANCELLED`/`WITHDRAWN`), phiên đấu giá `UNSOLD`/`CANCELLED`/`DEFAULTED`, hoặc hàng hoàn từ người mua đã được xử lý trả người bán.
- Bị chặn (`409 CONFLICT`) nếu hiện vật vẫn đang có phiên đấu giá `SCHEDULED`/`LIVE` hoặc đơn hàng đang hoạt động.

### AF-05: Hàng Hoàn trả từ Người mua Đơn Premium (`BUYER_RETURN_INTAKE`)
- Sau khi `SUPPORT` duyệt yêu cầu trả hàng, `OPERATIONS` xác nhận nhận hàng hoàn tại `/staff/operations` → tab **Nhận hàng hoàn**.
- Hook `onBuyerReturnReceived` tự động cập nhật hiện vật về `custody_status = RETURNED`, `inspection_status = REINSPECTION_REQUIRED` để kiểm định lại trước khi quyết định lưu lại hay trả người bán.

### AF-06: Chặn Chuyển kho Liên cơ sở (Unapproved Policy)
- Mọi nỗ lực chuyển hiện vật từ `WH01` sang `WH02` (qua `/move` hoặc `/inter-warehouse-transfer`) đều bị từ chối với `409 CONFLICT` (`BLOCKED_BY_UNAPPROVED_POLICY`) và bảo toàn nguyên vẹn sức chứa ô nguồn.

### AF-07: Tranh chấp Đồng thời (Concurrent Allocation)
- Nếu nhiều nhân sự `OPERATIONS` đồng thời xếp 2 hiện vật khác nhau vào cùng 1 ô có `capacity = 1`, khóa `PESSIMISTIC_WRITE` đảm bảo chính xác 1 giao dịch thành công và tất cả giao dịch còn lại nhận `409 CONFLICT`.

### AF-08: Vô hiệu hóa Kho / Khu vực / Ô đang có Hàng
- Nếu `ADMIN` thử chuyển kho sang `INACTIVE`/`MAINTENANCE`, vô hiệu hóa khu vực hoặc khóa ô `UNAVAILABLE` trong khi vẫn còn `current_occupancy > 0`, hệ thống từ chối với `409 CONFLICT`.
