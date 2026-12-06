# FRONTEND-BACKEND CONTRACT FIXES & REAL ADAPTER SPECIFICATION

## 1. Architectural Overview & Problem Statement

### 1.1 Root Cause of Legacy Contract Breakdown
In previous iterations, the frontend attempted to communicate with the real backend using a pseudo-RPC endpoint (`/lab/snapshot` and `/lab/commands`). This caused the following systemic defects:
1. **Endpoint Non-Existence**: The Spring Boot backend follows a RESTful Modular Monolith architecture (`/api/v1/...`). The `/lab/snapshot` RPC endpoint did not exist, causing unhandled 404/500 errors when toggling `MOCK_MODE = false`.
2. **Fake Task ID Generation**: In `Operations.tsx`, product creation in the mock mode called `Math.floor(10000 + Math.random() * 90000)`, simulating fake task IDs that had zero correlation with the PostgreSQL `staff_tasks` table.
3. **Ghost Task Claiming**: Staff task claiming merely updated a local React `Record<string, ...>` dictionary without hitting `POST /api/v1/staff/tasks/{id}/claim`. As a result, the 120-minute distributed lock lease and 409 conflict handling were completely bypassed.
4. **State Loss on Rejection**: If an API error occurred during product review rejection, the dialog immediately closed and wiped the staff member's carefully typed reason.

### 1.2 The Real Adapter Architecture
We redesigned `src/lab/services/labService.ts` to implement a genuine **Client-Side REST Aggregator**:
- When `MOCK_MODE = true`: The system operates against `src/lab/engine.ts` with in-memory state persistence.
- When `MOCK_MODE = false`: The adapter queries live REST endpoints:
  - Live Categories $\rightarrow$ `GET /api/v1/catalog/categories` via `sprintBApi.getCategories()`
  - Live Approved Products $\rightarrow$ `GET /api/v1/products`
  - Live Authenticated Profile $\rightarrow$ `GET /api/v1/auth/me`
  - Unreleased future phases (Sprint C Auction Engine, Sprint D Orders/GHN, Sprint E Payments) remain explicitly tagged as simulated/demo until their respective backend modules are deployed.

---

## 2. API Contract Specifications (Sprint B Production Modules)

### 2.1 Product Creation (Seller)
- **Method & Endpoint**: `POST /api/v1/seller/products`
- **Authentication**: Bearer JWT (`ROLE_SELLER`)
- **Precondition**: Seller identity must be `VERIFIED` (KYC complete).
- **Request Schema (`ProductCreateRequest`)**:
  ```json
  {
    "name": "Đồng hồ Omega Seamaster Diver 300M Co-Axial",
    "categoryId": 1,
    "description": "Đồng hồ lướt nguyên hộp, đầy đủ thẻ bảo hành quốc tế và phụ kiện chính hãng.",
    "condition": "LIKE_NEW",
    "brand": "Omega",
    "serial": "SN-OMEGA-88291",
    "price": 85000000,
    "stock": 1,
    "kind": "FIXED",
    "images": [
      "data:image/png;base64,iVBORw0KGgo...",
      "data:image/png;base64,iVBORw0KGgo...",
      "data:image/png;base64,iVBORw0KGgo..."
    ]
  }
  ```
- **Validation Rules**:
  - `name`: 3–150 characters.
  - `categoryId`: Must exist in active `categories` table.
  - `description`: 25–250 characters for `FIXED`; $\ge 25$ characters for `CONSIGNMENT`.
  - `serial`: If present, `stock` is automatically locked to `1`.
  - `images`: Array of 3 to 10 valid Base64 data URIs. Maximum 2MB per image. Allowed formats: JPEG, PNG, WebP, TIFF.
  - `price`: $> 0$ for `FIXED`.
- **Response Schema (`ProductResponseDTO`)**:
  ```json
  {
    "id": 104,
    "sellerId": 2,
    "sellerName": "Đoàn Văn Bán",
    "name": "Đồng hồ Omega Seamaster Diver 300M Co-Axial",
    "categoryId": 1,
    "categoryName": "Đồng hồ cao cấp",
    "description": "...",
    "condition": "LIKE_NEW",
    "brand": "Omega",
    "serial": "SN-OMEGA-88291",
    "price": 85000000,
    "stock": 1,
    "kind": "FIXED",
    "moderationStatus": "PENDING",
    "images": [...],
    "taskId": 42,
    "createdAt": "2026-11-11T18:20:00Z",
    "updatedAt": "2026-11-11T18:20:00Z"
  }
  ```
- **Error Handling**:
  - `400 Bad Request`: Field validation failure (e.g., description length, image count).
  - `403 Forbidden`: User has not completed KYC verification or lacks `SELLER` authority.
  - `409 Conflict`: Serial number already registered in the system.
  - `422 Unprocessable Entity`: Business policy violation.

---

### 2.2 System Catalog Query (Public)
- **Method & Endpoint**: `GET /api/v1/catalog/categories`
- **Authentication**: None (Public)
- **Response**:
  ```json
  [
    {
      "id": 1,
      "name": "Đồng hồ cao cấp",
      "slug": "dong-ho-cao-cap",
      "description": "Đồng hồ chính hãng Thụy Sỹ, Nhật Bản",
      "active": true,
      "displayOrder": 1
    },
    ...
  ]
  ```
- **Resilience**: The frontend queries this endpoint on mount. If the backend is unreachable, it seamlessly falls back to the 15 standard seeded categories in `domain.ts` without throwing unhandled exceptions.

---

### 2.3 Shared Task Queue — Query Pending Moderation (Staff)
- **Method & Endpoint**: `GET /api/v1/staff/tasks?type=PRODUCT_MODERATION`
- **Authentication**: Bearer JWT (`ROLE_STAFF` or `ROLE_ADMIN`)
- **Response**: Array of `StaffTaskDTO`:
  ```json
  [
    {
      "id": 42,
      "taskType": "PRODUCT_MODERATION",
      "targetType": "PRODUCT",
      "targetId": 104,
      "status": "OPEN",
      "priority": 1,
      "assignedStaffId": null,
      "assignedStaffName": null,
      "claimedAt": null,
      "leaseExpiresAt": null,
      "createdAt": "2026-11-11T18:20:00Z"
    }
  ]
  ```

---

### 2.4 Staff Task Claiming (Shared Task Queue)
- **Method & Endpoint**: `POST /api/v1/staff/tasks/{id}/claim`
- **Authentication**: Bearer JWT (`ROLE_STAFF`)
- **Business Rule**: Enforces an atomic 120-minute lease. If another staff member has already claimed the task, the server rejects the request with HTTP 409 Conflict.
- **Frontend Contract Fix**:
  ```ts
  try {
    const claimed = await sprintBApi.claimTask(taskId);
    const leaseExpires = claimed.leaseExpiresAt 
      ? new Date(claimed.leaseExpiresAt).getTime() 
      : now + 120 * 60 * 1000;
    setClaimedTasks(prev => ({
      ...prev,
      [String(taskId)]: { claimedAt: now, leaseExpiresAt: leaseExpires }
    }));
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      notify("Xung đột (409): Nhiệm vụ này đã được một nhân sự khác tiếp nhận hoặc đã được giải quyết.");
      loadRealTasks(); // Re-sync list
    }
  }
  ```

---

### 2.5 Staff Moderation Review (Approve / Reject)
- **Method & Endpoint**: `POST /api/v1/staff/products/tasks/{taskId}/review`
- **Authentication**: Bearer JWT (`ROLE_STAFF`)
- **Request Payload**:
  ```json
  {
    "action": "REJECT",
    "reason": "Hình ảnh giấy chứng nhận bảo hành bị mờ, không đọc được số seri."
  }
  ```
- **Validation**:
  - If `action === "REJECT"`, `reason` is **mandatory** and must be $\ge 10$ characters.
  - If `action === "APPROVE"`, `reason` defaults to `"Phê duyệt đạt chuẩn kiểm duyệt"`.
- **Frontend Error Retention**:
  If the API returns `409 Conflict` (e.g. lease expired during review deliberation), the review modal **does not close**, the entered reason is **not cleared**, and a prominent alert informs the staff member to re-claim the task.

---

## 3. Image Processing & UTF-8 Encoding Fix

### 3.1 2MB File Limit & Multi-Format Support
- Previous `readImage` in `src/lab/ui.tsx` had a rigid `800KB` cap that caused modern smartphone photographs to be rejected.
- Fixed to `MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024` (2MB).
- Validates allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/tiff`.

### 3.2 Elimination of `btoa` Unicode DOMException
- In `Operations.tsx`, demo image buttons previously invoked `btoa()` on raw SVG strings containing Vietnamese diacritics (`Góc chụp trực diện sản phẩm`), triggering immediate `DOMException: Failed to execute 'btoa' on 'Window': The string to be encoded contains characters outside of the Latin1 range.`
- **Fix**: Created `src/utils/demoImages.ts` exporting pre-encoded, 100% valid base64 PNG images conforming to the PNG 8-byte magic sequence (`\x89PNG\r\n\x1a\n` / `89 50 4E 47 0D 0A 1A 0A`). This satisfies both browser rendering and backend `ProductImageValidator`.
