# AKATSUKI v0.6 — QUY TRÌNH TIẾP NHẬN & QUẢN LÝ KHO LƯU KÝ PREMIUM
## PREMIUM WAREHOUSE INBOUND, INSPECTION & CUSTODY SPECIFICATION

**Dự án:** `Nexus-Personal-Lab`  
**Nhóm chuyên trách:** OPERATIONS (Vận hành Kho) & AUCTION (Thẩm định & Lot Studio)  
**Tài liệu tham chiếu:** Akatsuki Business Specification v0.6 (`BR-CON-04`, `BR-CON-05`, `BR-OPS-01`)  

---

## 1. VÒNG ĐỜI KHO VẬT LÝ 6 GIAI ĐOẠN

```mermaid
flowchart TD
    S1["1. Seller Inventory\n(Hàng tại kho Người bán)"] -->|Seller chấp thuận đề xuất & phí| S2["2. Inbound Shipment\n(Tạo mã vận đơn gửi về kho)"]
    S2 -->|Hàng tới trung tâm kiểm định| S3["3. Warehouse Receipt\n(OPERATIONS kiểm tra thực tế & lập biên bản)"]
    S3 -->|Nghiệm thu đạt chuẩn| S4["4. Verified Physical Custody\n(Lưu kho an ninh cao, cấp cờ độc quyền)"]
    S3 -->|Phát hiện sai khác nứt vỡ/hàng nhái| S3_HOLD["ON_HOLD: Tạm giữ hàng, lưu bằng chứng, chặn lập lịch"]
    S4 -->|Lưu kho, kiểm kê định kỳ| S5["5. Movements & Storage\n(Di chuyển vị trí kệ/kho, audit)"]
    S5 -->|Đấu giá thành công, Winner thanh toán| S6["6. GHN Fulfillment\n(Đóng gói niêm phong, xuất kho giao GHN)"]
```

---

## 2. CHI TIẾT CÁC BƯỚC THỰC HIỆN TRONG SPRINT C

### BƯỚC 1: KHỞI TẠO VẬN ĐƠN GỬI HÀNG (INBOUND SHIPMENT)
- **Actor:** Người bán (SELLER).
- **Endpoint:** `POST /api/v1/seller/consignment-requests/{id}/inbound-shipment`.
- **Payload:**
  - `trackingNumber`: Mã vận đơn gửi hàng (bắt buộc).
  - `carrier`: Đơn vị vận chuyển (GHN, Viettel Post, VNPost...).
  - `notes`: Ghi chú tình trạng đóng gói, mã niêm phong.
- **Xử lý Backend:**
  - Cập nhật `inbound_tracking_number` và `inbound_carrier` vào `consignment_requests`.
  - Ghi nhận một bản ghi lịch sử vào bảng `warehouse_movements` (`movement_type = 'INBOUND_PREMIUM'`).
  - Tự động sinh Task trong hàng đợi chung của nhóm **OPERATIONS** (`StaffTaskType.WAREHOUSE_RECEIVING`, `permissionGroup = StaffGroup.OPERATIONS`, `requiredPermission = 'WAREHOUSE_INBOUND'`).

---

### BƯỚC 2: TIẾP NHẬN & NGHIỆM THU THỰC TẾ TẠI KHO (WAREHOUSE RECEIPT)
- **Actor:** Chuyên viên nhóm Vận hành Kho (**OPERATIONS**).
- **Phân quyền bắt buộc:** Tài khoản nhân sự phải thuộc nhóm `OPERATIONS` (`staff_group_memberships`). Nhân sự `REVIEW`, `AUCTION` hay `SUPPORT` **tuyệt đối không được phép thực hiện thao tác này**.
- **Endpoint:** `POST /api/v1/staff/operations/warehouse-receipts/{consignmentRequestId}`.
- **Dữ liệu biên bản bắt buộc ghi nhận:**
  1. `Receipt ID`: UUID duy nhất.
  2. `Consignment Request ID`: Khóa ngoại tham chiếu hồ sơ ký gửi.
  3. `Product ID`: Khóa ngoại tham chiếu sản phẩm.
  4. `Staff Actor`: Mã nhân viên trực tiếp kiểm định hiện vật (`received_by`).
  5. `Inspection Time`: Thời gian nghiệm thu (`received_at`).
  6. `Condition Grade`: Phân hạng hiện trạng (`NEW_SEALED`, `LIKE_NEW`, `VERY_GOOD`, `GOOD`, `ACCEPTABLE`).
  7. `Quantity`: Số lượng kiện/món (mặc định 1).
  8. `Serial Number`: Số serial của thiết bị / hiện vật sưu tầm.
  9. `Accessories Notes`: Chi tiết phụ kiện đi kèm (hộp, sổ, thẻ bảo hành, dây sạc...).
  10. `Photo Evidence URLs`: Danh sách đường dẫn ảnh chụp hiện trạng đa góc cạnh tại kho kiểm định.
  11. `Receipt Status`: `COMPLETED` (Đạt chuẩn) hoặc `ON_HOLD` (Phát hiện sai khác).

---

### BƯỚC 3: XỬ LÝ KẾT QUẢ NGHIỆM THU

#### Trường hợp 1: Nghiệm thu đạt chuẩn (`COMPLETED`)
- Cập nhật `physical_custody = true` trên `consignment_requests`.
- Cấp cờ bảo chứng lưu ký độc quyền an ninh cao của Akatsuki.
- Tự động sinh Task chuyển tiếp sang nhóm **AUCTION** (`StaffTaskType.PREMIUM_STUDIO_LOT`) để chụp ảnh studio và biên tập lot đấu giá chuyên nghiệp.

#### Trường hợp 2: Phát hiện sai khác nghiêm trọng (`ON_HOLD`)
- **Điều kiện kích hoạt:** Hàng có dấu hiệu hàng giả/nhái, nứt vỡ ngoại quan không báo trước, thiếu phụ kiện cốt lõi, sai mã serial.
- **Hành động hệ thống:**
  - `receipt_status = 'ON_HOLD'`.
  - `physical_custody = false`.
  - `scheduling_eligible = false` $\rightarrow$ Khóa vĩnh viễn quyền đưa sản phẩm vào lịch đấu giá cho đến khi được giải quyết.
  - Lưu chi tiết `discrepancy_notes` và ảnh chứng cứ vi phạm.
  - Chuyển giao thông tin sang nhóm SUPPORT/CSKH để lập biên bản với Người bán.
  - **Không tự tiện thu thêm phụ phí bất minh khi chưa có thỏa thuận.**

---

### BƯỚC 4: BIÊN TẬP NỘI DUNG STUDIO PREMIUM
- **Actor:** Chuyên viên nhóm **AUCTION**.
- **Endpoint:** `POST /api/v1/staff/auction/consignment-requests/{id}/premium-content`.
- **Điều kiện tiên quyết:** Hiện vật **bắt buộc đã đạt `physicalCustody == true`**. Nếu hàng chưa nhập kho thực tế, thao tác này sẽ bị từ chối với lỗi `CUSTODY_VERIFICATION_REQUIRED`.
- **Nội dung biên tập:** `premiumTitle` và `premiumDescription` chuyên nghiệp, hình ảnh studio chụp tại kho Akatsuki.
