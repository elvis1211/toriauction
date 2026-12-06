# TORII — Đặc tả API & Ma trận Phân quyền RBAC Hệ thống Kho (WMS API & RBAC Matrix)

## 1. Nguyên tắc Bảo mật & Tách biệt Nhiệm vụ (Separation of Duties)
- **Xác thực:** Mọi endpoint WMS đều yêu cầu JWT hợp lệ (`GUEST` → `401 UNAUTHORIZED`).
- **Tách biệt quyền vật lý:** Toàn bộ 6 quyền thao tác hiện vật kho (`WAREHOUSE_RECEIVE`, `WAREHOUSE_INSPECT`, `WAREHOUSE_ALLOCATE`, `WAREHOUSE_MOVE`, `WAREHOUSE_RECONCILE`, `WAREHOUSE_OUTBOUND`) đều được đánh dấu `isSensitiveOperation = true` trong `PermissionGuard.java`. Do đó:
  - Chỉ nhân sự thuộc nhóm **`OPERATIONS`** (hoặc được cấp quyền tường minh không bị thu hồi) mới được thực hiện các thao tác làm thay đổi hiện trạng/vị trí/xuất nhập kho vật lý.
  - **`ADMIN`** (không có tư cách `OPERATIONS`) có toàn quyền cấu hình hạ tầng kho (`/api/v1/admin/warehouses/**`) và giám sát chỉ đọc (`/api/v1/staff/warehouse/**` GET), nhưng bị chặn cứng (`403 FORBIDDEN`) khi gọi các API đột biến hiện vật kho.
  - Các nhóm Staff khác (`AUCTION`, `REVIEW`, `SUPPORT`, `FINANCE`) chỉ có quyền đọc thông tin cần thiết (đặc biệt `AUCTION` đọc `/readiness`) và nhận `403 FORBIDDEN` trên mọi API đột biến kho và cấu hình Admin.
- **Bảo mật dữ liệu Người bán (Privacy Boundary):**
  - `SELLER` chỉ được gọi `GET /api/v1/seller/consignment-requests/{id}/warehouse-custody` trên hồ sơ của chính mình (`403` với hồ sơ người bán khác).
  - DTO `SellerCustodyViewDTO` loại bỏ hoàn toàn `warehouseId`, `zoneId`, `locationId`, `locationCode`, `rackCode`, `shelfCode`, `cellCode` và chỉ trả về ảnh có `seller_visible = true`.

## 2. Danh mục Endpoint & Ma trận RBAC Đầy đủ

| Nhóm | Method & Endpoint | GUEST | BUYER | SELLER (Chủ) | SELLER (Khác) | OPS | AUCTION | REVIEW | SUPPORT | FINANCE | ADMIN |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Admin Config** | `GET /api/v1/admin/warehouses` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | **200** |
| **Admin Config** | `POST /api/v1/admin/warehouses` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | **200** |
| **Admin Config** | `PUT /api/v1/admin/warehouses/{id}` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | **200** |
| **Admin Config** | `POST /api/v1/admin/warehouses/{id}/zones` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | **200** |
| **Admin Config** | `PUT /api/v1/admin/warehouses/zones/{zoneId}` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | **200** |
| **Admin Config** | `POST /api/v1/admin/warehouses/zones/{zoneId}/locations` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | **200** |
| **Admin Config** | `POST /api/v1/admin/warehouses/zones/{zoneId}/locations/batch` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | **200** |
| **Admin Config** | `PATCH /api/v1/admin/warehouses/locations/{locId}/status` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | **200** |
| **Admin Audit** | `GET /api/v1/admin/warehouses/audit-events` | 401 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | 403 | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/warehouses` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/matrix` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/items` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/items/{id}` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/items/{id}/suggested-locations` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/inbound-queue` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/outbound-queue` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/reconciliations` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/readiness` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/consignments/{crId}/readiness` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **Staff Read** | `GET /api/v1/staff/warehouse/audit-events` | 401 | 403 | 403 | 403 | **200** | **200** | **200** | **200** | **200** | **200** |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/inbound/{crId}/receive` (`WAREHOUSE_RECEIVE`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/items/{id}/inspections` (`WAREHOUSE_INSPECT`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/items/{id}/evidence` (`WAREHOUSE_INSPECT`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/items/{id}/allocate` (`WAREHOUSE_ALLOCATE`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/items/{id}/move` (`WAREHOUSE_MOVE`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **Policy Guard** | `POST /api/v1/staff/warehouse/items/{id}/inter-warehouse-transfer` (`WAREHOUSE_MOVE`) | 401 | 403 | 403 | 403 | **409** | 403 | 403 | 403 | 403 | 403* |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/items/{id}/reconciliations` (`WAREHOUSE_RECONCILE`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/reconciliations/{recId}/resolve` (`WAREHOUSE_RECONCILE`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/items/{id}/outbound/prepare` (`WAREHOUSE_OUTBOUND`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/outbound/{outId}/pack` (`WAREHOUSE_OUTBOUND`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **OPS Mutate** | `POST /api/v1/staff/warehouse/outbound/{outId}/handover` (`WAREHOUSE_OUTBOUND`) | 401 | 403 | 403 | 403 | **200** | 403 | 403 | 403 | 403 | 403* |
| **Seller View** | `GET /api/v1/seller/consignment-requests/{crId}/warehouse-custody` | 401 | 403 | **200** | 403 | 403 | 403 | 403 | 403 | 403 | 403 |

> `*` `ADMIN` nhận `403 FORBIDDEN` theo mặc định do tách biệt nhiệm vụ (`isSensitiveOperation`), trừ khi tài khoản đó đồng thời được cấp tư cách nhóm `OPERATIONS` hoặc explicit grant hợp lệ.

## 3. Mã lỗi Chuẩn hóa
- `400 INVALID_REQUEST_PAYLOAD`: Dữ liệu thiếu/sai validation, `conditionRecheckPassed=false`, ảnh bằng chứng sai magic bytes/vượt 2MB/SVG/XSS, đặt `OCCUPIED` thủ công cho ô trống, chuyển tới chính ô hiện tại.
- `401 UNAUTHORIZED`: Chưa đăng nhập hoặc JWT không hợp lệ.
- `403 ACCESS_DENIED`: Không đủ vai trò/nhóm chuyên môn, truy cập hồ sơ ký gửi của người bán khác, hoặc cố thao tác kho vật lý không thuộc `OPERATIONS`.
- `404 RESOURCE_NOT_FOUND` / `ORDER_NOT_FOUND`: Không tìm thấy kho, khu vực, ô lưu trữ, vật phẩm kho, biên bản kiểm kê hoặc đơn hàng.
- `409 CONFLICT`: Trùng mã kho/khu vực/ô, sai danh mục lưu trữ, ô đầy/tạm khóa, vô hiệu hóa kho/khu/ô đang chứa hàng, hiện vật đang bị cách ly/sai lệch, đơn chưa thanh toán/đã hủy, xuất kho trùng lặp, hoặc chuyển kho liên cơ sở (`BLOCKED_BY_UNAPPROVED_POLICY`).
