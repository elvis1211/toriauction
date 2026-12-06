# Tài liệu Hợp đồng API Sprint B — Danh mục, Sản phẩm, Kho hàng & Kiểm duyệt
**Dự án:** Nexus Platform — Phiên bản Akatsuki v0.6  
**Phiên bản API:** v1  
**Tác giả:** Codex — Senior Backend Architect  
**Trạng thái:** FREEZE (Đóng băng sau khi kiểm chứng qua 62 Tests)  

---

## 1. Danh mục Hệ thống (Catalog API)

### 1.1. Lấy Danh sách Danh mục Chuẩn (Public)
- **Phương thức:** `GET`
- **Đường dẫn:** `/api/v1/catalog/categories`
- **Xác thực:** Không bắt buộc (Công khai).
- **Phản hồi Thành công (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Đồng hồ cao cấp",
      "slug": "dong-ho-cao-cap",
      "description": "Đồng hồ cơ học, tự động, lên dây cót và phiên bản giới hạn chính hãng.",
      "active": true,
      "displayOrder": 1
    },
    {
      "id": 2,
      "name": "Trang sức & Kim cương",
      "slug": "trang-suc-kim-cuong",
      "description": "Trang sức vàng, bạch kim, kim cương tự nhiên có chứng thư kiểm định.",
      "active": true,
      "displayOrder": 2
    }
  ]
}
```

### 1.2. Thêm Danh mục mới (Admin Only)
- **Phương thức:** `POST`
- **Đường dẫn:** `/api/v1/admin/categories`
- **Xác thực:** Bearer Token (Vai trò `ADMIN`).
- **Phân quyền:** Cấm `SELLER`, `BUYER`, `STAFF` (`403 Forbidden`).
- **Request Body:**
```json
{
  "name": "Đồ chơi & Mô hình hiếm",
  "slug": "do-choi-mo-hinh-hiem",
  "description": "Mô hình tỉ lệ, Bearbrick, Figure anime phiên bản giới hạn.",
  "displayOrder": 16
}
```
- **Phản hồi Thành công (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "id": 16,
    "name": "Đồ chơi & Mô hình hiếm",
    "slug": "do-choi-mo-hinh-hiem",
    "description": "Mô hình tỉ lệ, Bearbrick, Figure anime phiên bản giới hạn.",
    "active": true,
    "displayOrder": 16
  }
}
```

---

## 2. Quản lý Sản phẩm Người bán (Seller Product API)

### 2.1. Đăng Sản phẩm mới (Bán thẳng / Ký gửi)
- **Phương thức:** `POST`
- **Đường dẫn:** `/api/v1/seller/products`
- **Xác thực:** Bearer Token (Vai trò `SELLER`).
- **Tiền điều kiện:** Tài khoản Seller đang hoạt động (`active=true`) và đã hoàn tất KYC (`identityStatus=VERIFIED`).
- **Quy tắc Kiểm thực (Validation Rules):**
  - `images`: Mảng từ 3 đến 10 ảnh định dạng JPEG, PNG, WebP hoặc TIFF (kiểm tra Magic Bytes); dung lượng tối đa 2MB/ảnh.
  - `name`: Không để trống, độ dài 5 - 150 ký tự.
  - `categoryId`: Bắt buộc, phải tồn tại trong bảng categories và đang active.
  - `kind`: `FIXED` hoặc `CONSIGNMENT`.
  - `description`:
    - Nếu `kind = FIXED`: Bắt buộc từ 25 đến 250 ký tự (`BR-CAT-02`).
    - Nếu `kind = CONSIGNMENT`: Tối thiểu 25 ký tự.
  - `condition`: Bắt buộc nếu `kind = CONSIGNMENT` (`NEW`, `LIKE_NEW`, `VERY_GOOD`, `GOOD`, `ACCEPTABLE`). Tùy chọn nếu `kind = FIXED` (mặc định gán `NEW`).
  - `serial`: Nếu nhập, số lượng tồn kho `stock` bắt buộc phải bằng 1 (`stock = 1`).
  - `price`: Bắt buộc > 0 đối với hàng bán thẳng.

#### Request Body Ví dụ (Kho Bán thẳng - FIXED):
```json
{
  "name": "Đồng hồ Omega Seamaster Co-Axial Master Chronometer",
  "categoryId": 1,
  "description": "Đồng hồ chính hãng Thụy Sĩ nguyên bản kèm hộp và giấy bảo hành toàn cầu.",
  "condition": "LIKE_NEW",
  "brand": "Omega",
  "serial": "SN-OMEGA-88231",
  "price": 85000000,
  "stock": 1,
  "kind": "FIXED",
  "images": [
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
  ]
}
```

#### Phản hồi Thành công (`201 Created`):
```json
{
  "success": true,
  "data": {
    "id": 101,
    "sellerId": 2,
    "sellerName": "Nexus Studio",
    "name": "Đồng hồ Omega Seamaster Co-Axial Master Chronometer",
    "categoryId": 1,
    "categoryName": "Đồng hồ cao cấp",
    "description": "Đồng hồ chính hãng Thụy Sĩ nguyên bản kèm hộp và giấy bảo hành toàn cầu.",
    "condition": "LIKE_NEW",
    "brand": "Omega",
    "serial": "SN-OMEGA-88231",
    "price": 85000000,
    "stock": 1,
    "kind": "FIXED",
    "moderationStatus": "PENDING",
    "taskId": 501,
    "images": ["/uploads/products/101_0.png", "/uploads/products/101_1.png", "/uploads/products/101_2.png"],
    "createdAt": "2026-11-11T10:30:00Z"
  }
}
```

### 2.2. Tra cứu Kho hàng Người bán (Two-Tier Inventory)
- **Phương thức:** `GET`
- **Đường dẫn:** `/api/v1/seller/products/inventory?kind=FIXED | CONSIGNMENT`
- **Xác thực:** Bearer Token (Vai trò `SELLER`).
- **Phản hồi Thành công (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": 101,
      "name": "Đồng hồ Omega Seamaster Co-Axial Master Chronometer",
      "categoryName": "Đồng hồ cao cấp",
      "price": 85000000,
      "onHand": 1,
      "allocated": 0,
      "available": 1,
      "kind": "FIXED",
      "moderationStatus": "APPROVED",
      "rejectionReason": null,
      "canAuction": false,
      "images": ["/uploads/products/101_0.png"]
    },
    {
      "id": 102,
      "name": "Túi xách Hermès Birkin 30 Epsom",
      "categoryName": "Túi xách hàng hiệu",
      "price": 0,
      "onHand": 1,
      "allocated": 0,
      "available": 1,
      "kind": "CONSIGNMENT",
      "moderationStatus": "APPROVED",
      "rejectionReason": null,
      "canAuction": true,
      "images": ["/uploads/products/102_0.png"]
    }
  ]
}
```

---

## 3. Quy trình Kiểm duyệt Sản phẩm (Staff Review API)

### 3.1. Tra cứu Hàng đợi Kiểm duyệt Sản phẩm (Shared Task Queue)
- **Phương thức:** `GET`
- **Đường dẫn:** `/api/v1/staff/tasks?type=PRODUCT_MODERATION`
- **Xác thực:** Bearer Token (Vai trò `STAFF`).
- **Phản hồi Thành công (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": 501,
      "taskType": "PRODUCT_FIXED_REVIEW",
      "targetType": "PRODUCT",
      "targetId": 101,
      "status": "OPEN",
      "priority": 5,
      "assignedStaffId": null,
      "claimedAt": null,
      "leaseExpiresAt": null,
      "createdAt": "2026-11-11T10:30:00Z"
    }
  ]
}
```

### 3.2. Nhận việc Kiểm duyệt (Claim Task)
- **Phương thức:** `POST`
- **Đường dẫn:** `/api/v1/staff/tasks/{id}/claim`
- **Xác thực:** Bearer Token (Vai trò `STAFF` thuộc nhóm `REVIEW`).
- **Ràng buộc:** Kích hoạt khóa bi quan (`SELECT ... FOR UPDATE`), gán hạn mức xử lý lease 120 phút (`leaseExpiresAt = now + 120m`).
- **Phản hồi Thành công (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": 501,
    "status": "CLAIMED",
    "assignedStaffId": 3,
    "assignedStaffName": "Lan · CSKH",
    "claimedAt": "2026-11-11T10:35:00Z",
    "leaseExpiresAt": "2026-11-11T12:35:00Z"
  }
}
```

### 3.3. Phê duyệt hoặc Từ chối Sản phẩm
- **Phương thức:** `POST`
- **Đường dẫn:** `/api/v1/staff/products/tasks/{taskId}/review`
- **Xác thực:** Bearer Token (Nhân sự đã claim task hoặc `ADMIN`).
- **Ràng buộc:**
  - `action`: `APPROVE` hoặc `REJECT`.
  - `reason`: Bắt buộc đối với hành động `REJECT` (tối thiểu 10 ký tự).
  - Kiểm tra hạn mức lease: nếu vượt quá 120 phút kể từ lúc claim, trả về `409 Conflict - LEASE_EXPIRED`.

#### Request Body Ví dụ (Approve):
```json
{
  "action": "APPROVE",
  "reason": "Sản phẩm đạt chuẩn niêm yết bán thẳng."
}
```

#### Request Body Ví dụ (Reject):
```json
{
  "action": "REJECT",
  "reason": "Ảnh chụp chưa rõ số serial ở nắp lưng, vui lòng chụp cận cảnh số seri để xác minh."
}
```

#### Phản hồi Thành công (`200 OK`):
```json
{
  "success": true,
  "data": {
    "id": 101,
    "moderationStatus": "APPROVED",
    "rejectionReason": null,
    "updatedAt": "2026-11-11T10:40:00Z"
  }
}
```

---

## 4. Xử lý Lỗi & Mã Lỗi Nghiệp vụ (Error Standards)

Tất cả các lỗi nghiệp vụ trả về payload JSON chuẩn hóa:
```json
{
  "success": false,
  "code": "VALIDATION_FAILED",
  "message": "Dữ liệu không hợp lệ",
  "details": {
    "images": "Số lượng ảnh phải từ 3 đến 10 ảnh",
    "description": "Mô tả sản phẩm bán thẳng phải từ 25 đến 250 ký tự"
  }
}
```

| HTTP Status | Error Code | Mô tả |
|---|---|---|
| `400 Bad Request` | `VALIDATION_FAILED` | Sai biên độ ký tự, thiếu tình trạng, hoặc magic bytes ảnh không hợp lệ. |
| `401 Unauthorized` | `UNAUTHORIZED` | Token hết hạn hoặc không đính kèm Bearer token. |
| `403 Forbidden` | `KYC_NOT_VERIFIED` | Seller chưa hoàn tất xác thực CCCD/KYC. |
| `403 Forbidden` | `FORBIDDEN_STAFF_GROUP` | Nhân viên không thuộc nhóm `REVIEW` cố tình duyệt sản phẩm hoặc KYC. |
| `403 Forbidden` | `ACCESS_DENIED` | Không có quyền hạn đối với tài nguyên (ví dụ Seller gọi Admin Category API). |
| `404 Not Found` | `RESOURCE_NOT_FOUND` | Không tìm thấy mã sản phẩm hoặc mã task. |
| `409 Conflict` | `TASK_ALREADY_CLAIMED` | Task đã được nhân sự khác nhận trước đó trong hàng đợi. |
| `409 Conflict` | `LEASE_EXPIRED` | Thời gian giữ task vượt quá 120 phút, quyền xử lý đã bị thu hồi. |
| `422 Unprocessable`| `BUSINESS_RULE_VIOLATION`| Yêu cầu dịch vụ đấu giá trên sản phẩm ký gửi chưa được duyệt. |
