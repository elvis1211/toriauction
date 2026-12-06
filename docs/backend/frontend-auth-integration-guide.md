# Hướng dẫn Tích hợp Xác thực Backend cho Frontend Team (Frontend Auth Integration Guide)

**Dự án**: Nexus Platform  
**Phiên bản Backend**: Spring Boot 3.4.1 (Backend Phase 2)  
**Tác giả**: Codex — Senior Backend Architect  
**Đối tượng**: Frontend Engineers & UI/UX Developers  

---

## 1. Cơ chế Xác thực & Quản lý Phiên (Session Architecture)

Hệ thống Backend sử dụng mô hình xác thực **Hybrid Token Architecture**:
1. **Access Token (JWT)**: Thời hạn hiệu lực 15 phút, lưu trữ an toàn trong bộ nhớ JavaScript (`in-memory`) của ứng dụng Frontend. Được đính kèm vào mỗi yêu cầu HTTP được bảo vệ thông qua Header:
   `Authorization: Bearer <accessToken>`
2. **Refresh Token**: Thời hạn hiệu lực 7 ngày, được lưu trữ tự động trong `HttpOnly` Cookie mang tên `nexus_refresh_token`. JavaScript phía Frontend **không thể và không cần đọc cookie này** (chống hoàn toàn rủi ro rò rỉ token qua XSS). Trình duyệt sẽ tự động đính kèm cookie này khi gọi `/api/v1/auth/refresh` và `/api/v1/auth/logout`.

---

## 2. Bảng Ánh xạ Dữ liệu (DTO Mapping: Backend vs Frontend)

Dưới đây là bảng đối chiếu giữa cấu trúc phản hồi Backend `AuthResponse.user` với kiểu dữ liệu `User` và `Session` hiện tại của Frontend (`src/lab/domain.ts`):

| Backend Field (`UserProfileDTO`) | Kiểu dữ liệu Backend | Frontend Field (`src/lab/domain.ts`) | Kiểu dữ liệu Frontend | Ghi chú tích hợp |
|---|---|---|---|---|
| `id` | `String (UUID)` | `id` | `string` | ID định danh duy nhất của người dùng. |
| `name` | `String` | `name` | `string` | Họ và tên hiển thị. |
| `email` | `String` | `email` | `string` | Địa chỉ email đăng ký. |
| `role` | `Role (Enum)` | `role` | `Role ('BUYER' \| 'SELLER' \| 'STAFF' \| 'ADMIN')` | Vai trò chính của người dùng (tương thích ngược). |
| `roles` | `Set<Role>` | `roles` *(đề xuất OD-01)* | `Role[]` | Danh sách toàn bộ các vai trò mà tài khoản sở hữu (ví dụ vừa là BUYER vừa là SELLER). |
| `verified` | `boolean` | `verified` | `boolean` | Trạng thái đã xác thực email qua OTP (`true`). |
| `identityStatus` | `String` | `kycStatus` | `'NONE' \| 'PENDING' \| 'VERIFIED' \| 'REJECTED'` | Trạng thái hồ sơ CCCD/KYC. Ánh xạ trực tiếp từ `identityStatus`. |
| `buyerScore` | `int` | `buyerScore` | `number` | Điểm uy tín người mua (mặc định 100). Dưới 80 bị khóa COD; dưới 50 bị khóa đặt cọc đấu giá. |
| `sellerScore` | `int` | `sellerScore` | `number` | Điểm uy tín người bán (mặc định 100). Dưới 50 bị tạm khóa quyền đăng bán. |
| `provisionalOd01Notice` | `boolean` | — | `boolean` | Cờ báo hiệu mảng `roles` là tạm thời theo quyết định OD-01. |

---

## 3. Cấu hình Yêu cầu Mạng (Network & Fetch Credentials)

Do Refresh Token được quản lý qua HttpOnly Cookie, tất cả các lệnh gọi API từ Frontend (sử dụng `fetch` hoặc `axios`) đến máy chủ Backend **bắt buộc phải kích hoạt tùy chọn credentials**:

### Cấu hình với Native `fetch`:
```typescript
const response = await fetch('http://localhost:8089/api/v1/auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  credentials: 'include', // BẮT BUỘC để trình duyệt nhận và lưu HttpOnly cookie!
  body: JSON.stringify({ email, password }),
});
```

### Cấu hình với `axios` (hoặc `httpClient.ts`):
```typescript
import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8089',
  withCredentials: true, // BẮT BUỘC: Đính kèm Cookie trong tất cả cross-origin requests
  headers: {
    'Content-Type': 'application/json',
  },
});
```

---

## 4. Triển khai Tự động Làm mới Token (Auto-Refresh Interceptor Pattern)

Để mang lại trải nghiệm người dùng mượt mà, khi người dùng thao tác và Access Token 15 phút hết hạn (Backend trả về `401 Unauthorized`), Frontend HTTP Client cần tự động thực hiện:
1. Đón bắt lỗi `401 Unauthorized`.
2. Gọi endpoint `/api/v1/auth/refresh` (với `withCredentials: true`).
3. Nhận `accessToken` mới từ phản hồi.
4. Cập nhật lại header `Authorization` và thử lại (retry) yêu cầu gốc ban đầu.
5. Nếu `/refresh` thất bại (Refresh Token cũng đã hết hạn hoặc bị thu hồi), điều hướng người dùng về trang Đăng nhập.

### Mẫu Code Triển khai Axios Interceptor:
```typescript
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

let currentAccessToken: string | null = null;
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

export const setAccessToken = (token: string | null) => {
  currentAccessToken = token;
};

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (currentAccessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${currentAccessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Bỏ qua lỗi 401 trên các API xác thực để tránh vòng lặp vô tận
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/api/v1/auth/')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshResponse = await apiClient.post('/api/v1/auth/refresh');
        const newAccessToken = refreshResponse.data.data.accessToken;
        setAccessToken(newAccessToken);
        processQueue(null, newAccessToken);
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        setAccessToken(null);
        // Chuyển hướng người dùng về trang đăng nhập
        window.location.href = '/login?expired=true';
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
```

---

## 5. Quy trình Kiểm thử với Tài khoản Mẫu Đã Tạo Sẵn (Seeded Accounts)

Để Frontend team có thể chạy thử nghiệm trực tiếp ngay lập tức, cơ sở dữ liệu đã được nạp sẵn 4 tài khoản theo chuẩn nghiệp vụ với mật khẩu chung là **`Nexus@2026`**:

| Tài khoản | Email | Vai trò (`roles`) | KYC Status | Điểm uy tín | Mục đích kiểm thử giao diện |
|---|---|---|---|---|---|
| **Buyer** | `buyer@nexus.vn` | `['BUYER']` | `NONE` | Buyer: 100 | Kiểm tra xem hàng, thêm giỏ, đặt cọc đấu giá, nộp hồ sơ KYC. |
| **Seller** | `seller@nexus.vn` | `['SELLER', 'BUYER']` | `VERIFIED` | Seller: 100, Buyer: 100 | Kiểm tra tạo sản phẩm, mở phiên đấu giá, nộp hàng ký gửi kho Akatsuki. |
| **Staff** | `staff@nexus.vn` | `['STAFF']` | `VERIFIED` | — | Kiểm tra duyệt hồ sơ KYC, kiểm định hàng ký gửi, giải quyết khiếu nại. |
| **Admin** | `admin@nexus.vn` | `['ADMIN']` | `VERIFIED` | — | Kiểm tra quản lý danh mục, khóa tài khoản, xem thống kê hệ thống. |
