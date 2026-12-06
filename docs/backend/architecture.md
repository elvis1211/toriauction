# KIẾN TRÚC HỆ THỐNG BACKEND THƯƠNG MẠI (MODULAR MONOLITH)
## (NEXUS BACKEND PRODUCTION-ORIENTED ARCHITECTURE)

> **Tài liệu tham chiếu chuẩn:**
> - [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md)
> - [phase-4-production-readiness.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/phase-4-production-readiness.md)
> - [phase-5-business-decisions.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/phase-5-business-decisions.md)
> - [phase-5-api-contract-blockers.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/phase-5-api-contract-blockers.md)
>
> **Môi trường triển khai:** `C:\Users\ACER\Documents\ChatGPT\OJT\Nexus-Personal-Lab\backend`  
> **Kho code nhóm đối chiếu:** `C:\Users\ACER\Documents\ChatGPT\OJT\Nexus` (**READ-ONLY / BẢO TOÀN NGUYÊN TRẠNG**)  
> **Ngày phê duyệt tài liệu:** 11/11/2026

---

## 1. TỔNG QUAN KIẾN TRÚC MODULAR MONOLITH

Hệ thống Backend của Nexus được thiết kế theo mô hình **Modular Monolith** chuẩn doanh nghiệp:
- **Nguyên tắc phân rã miền (Domain-Driven Design - DDD):** Hệ thống phân tách thành các Module nghiệp vụ độc lập, có ranh giới ngữ cảnh (Bounded Context) rõ rệt nhưng cùng được đóng gói và vận hành trong một đơn vị triển khai duy nhất (Single Deployment Artifact - Spring Boot Executable JAR).
- **Tránh bẫy Microservices sớm:** Mô hình Modular Monolith loại bỏ hoàn toàn độ trễ mạng liên dịch vụ, chi phí vận hành cụm phân tán và bài toán giao dịch phân tán (Distributed Transactions / Saga) trong giai đoạn khởi chạy MVP v0.4, đồng thời vẫn bảo đảm tính module hóa cao để sẵn sàng bóc tách thành Microservices trong tương lai khi lưu lượng tăng trưởng đột biến.

```mermaid
flowchart TD
    Client["React Frontend (Vite) / Mobile App"] --> WebMvc["Spring WebMvc / Security Filter Chain"]
    
    subgraph Modular_Monolith["Nexus Modular Monolith Application"]
        WebMvc --> Correlation["RequestCorrelationFilter (MDC Tracing)"]
        Correlation --> Security["Spring Security (Stateless / RBAC)"]
        Security --> Controllers["REST Controllers Layer"]
        
        subgraph Layered_Architecture["Phân Tách 5 Tầng Chuẩn Hóa"]
            Controllers --> AppServices["Application Services (Use Cases / Transactions)"]
            AppServices --> DomainCore["Domain Entities & State Machines"]
            DomainCore --> Repositories["Spring Data JPA Repositories"]
        end
        
        subgraph Functional_Modules["Các Module Nghiệp Vụ Chức Năng"]
            M_Auth["Identity & Auth"]
            M_User["Users & RBAC"]
            M_Catalog["Catalog & Inventory"]
            M_Auction["Auctions & Manual Bidding"]
            M_Order["Cart & Orders"]
            M_Payment["Payments & Escrow Wallet"]
            M_Logistics["Logistics & Delivery"]
            M_Admin["Staff & Administration"]
            M_Audit["Audit & Notifications"]
        end
        
        AppServices -.-> Functional_Modules
    end
    
    Repositories --> DB[(PostgreSQL 17 Database / Flyway)]
```

---

## 2. PHÂN TÁCH CÁC TẦNG TRÁCH NHIỆM (LAYERED ARCHITECTURE)

Mỗi module trong hệ thống tuân thủ nghiêm ngặt quy tắc phụ thuộc một chiều:

1. **Controller Layer (`web` / `controller`):**
   - Chỉ chịu trách nhiệm tiếp nhận HTTP Request, giải mã JSON DTO, kiểm tra tính hợp lệ cơ bản bằng Bean Validation (`@Valid`, `@NotNull`, `@Min`, `@Pattern`), và đóng gói kết quả vào đối tượng chuẩn `ApiResponse<T>`.
   - Tuyệt đối không chứa logic tính toán tiền bạc, trừ kho hay cập nhật trạng thái nghiệp vụ.
2. **Application Service Layer (`service`):**
   - Đóng vai trò nhạc trưởng (Orchestrator): Quản lý ranh giới giao dịch cơ sở dữ liệu (`@Transactional`), điều phối các Domain Entities, gọi các cổng thanh toán/vận chuyển bên ngoài, và ghi nhận Audit Log.
   - Xử lý các kịch bản Idempotency dựa trên `Idempotency-Key` từ Client.
3. **Domain Logic Layer (`domain` / `entity`):**
   - Chứa các thực thể cốt lõi (Entities), Value Objects, và Máy trạng thái (State Machines) bảo đảm tính toàn vẹn dữ liệu.
   - Ví dụ: Logic kiểm tra bước giá hợp lệ (`minimumBid`), kiểm tra quyền tự mua/tự bid hàng của chính mình (`p.seller !== u.id`), hay công thức kiểm tra tồn kho (`stock >= reserved + allocated + sold`).
4. **Repository Layer (`repository`):**
   - Kế thừa `JpaRepository` của Spring Data JPA.
   - Thực thi các câu lệnh truy vấn dữ liệu, hỗ trợ khóa bi quan (`@Lock(LockModeType.PESSIMISTIC_WRITE)`) để chống bán vượt tồn kho (Overselling) và tranh chấp đấu giá (Concurrent Bidding).
5. **Database Layer:**
   - Cơ sở dữ liệu quan hệ PostgreSQL 17 quản lý toàn vẹn dữ liệu với Foreign Keys, Unique Constraints, Check Constraints, và lịch sử di trú Flyway (`flyway_schema_history`).

---

## 3. CÁC MODULE NGHIỆP VỤ CỐT LÕI (CORE FUNCTIONAL MODULES)

| Tên Module | Trách Nhiệm Chính | Ranh Giới Ngữ Cảnh (Bounded Context) |
| :--- | :--- | :--- |
| **`identity-auth`** | Đăng ký, đăng nhập, cấp JWT, quản lý OTP và xác minh danh tính KYC. | Quản lý bảng `users`, `user_roles`, `otp_tokens`, `identity_profiles`. |
| **`catalog-inventory`** | Quản lý danh mục, sản phẩm bán trực tiếp (`FIXED`), hàng ký gửi (`CONSIGNMENT`), kiểm duyệt nội dung và lưu kho. | Quản lý bảng `categories`, `products`, `custody_verifications`. |
| **`auctions`** | Vận hành phiên đấu giá 1 Lot, đặt cọc 10%, đặt giá thủ công (Manual Bid), chống bắn tỉa (Anti-sniping 10m/3m), chốt mua ngay (Buy Now). | Quản lý bảng `auctions`, `bids`, `deposits`. |
| **`cart-orders`** | Quản lý giỏ hàng, giữ hàng 15 phút (Reservation), tạo đơn hàng, xác nhận đơn 30m, hủy đơn và vận chuyển. | Quản lý bảng `cart_items`, `orders`, `order_items`. |
| **`payment-escrow`** | Tích hợp cổng VNPay Sandbox, tạm giữ tiền 7 ngày (Escrow), giải ngân cho Seller, phạt cọc 70/30 và hoàn tiền mô phỏng. | Quản lý bảng `payment_attempts`, `refunds`, `wallets`, `wallet_transactions`. |
| **`logistics`** | Quản lý mã vận đơn GHN, cảnh báo SLA 48h/72h, ghi nhận sự cố giao hàng thất bại / bùng đơn COD. | Quản lý bảng `delivery_issues`, `return_shipments`. |
| **`administration`** | Khóa/mở tài khoản người dùng, đổi role, quản lý danh mục và đối soát tra soát hệ thống. | Quản trị toàn sàn qua các endpoints `/api/v1/admin/**`. |
| **`audit-notification`** | Ghi nhận Audit Trail không thể tẩy xóa và gửi thông báo trạng thái cho người dùng. | Quản lý bảng `audit_logs`, `notifications`. |

---

## 4. BẢO MẬT & ĐỒNG BỘ DỮ LIỆU (SECURITY & TRACING)

1. **Kiến trúc Xác thực Vô trạng thái (Stateless Authentication):**
   - Không sử dụng HTTP Session phía máy chủ (`SessionCreationPolicy.STATELESS`), cho phép mở rộng Backend theo chiều ngang (Horizontal Scaling) không cần session clustering.
   - Sử dụng JWT Access Token (hạn 15 phút) gửi trong header `Authorization: Bearer <token>` và Refresh Token bảo mật lưu trong HttpOnly Cookie.
   - Mã hóa mật khẩu một chiều bằng thuật toán `BCryptPasswordEncoder` (độ phức tạp cost factor = 12).
2. **Phân Quyền 3 Lớp (Role-Based Access Control - RBAC):**
   - Hỗ trợ các vai trò: `BUYER`, `SELLER`, `STAFF`, `ADMIN`.
   - Bảo vệ endpoints ở tầng Controller bằng annotation `@PreAuthorize("hasRole('SELLER')")` kết hợp kiểm tra quyền sở hữu bản ghi (Ownership Guard).
3. **Truy Vết Yêu Cầu Phân Tán (Request Tracing with MDC):**
   - Tích hợp `RequestCorrelationFilter` tự động trích xuất hoặc sinh mới `X-Correlation-Id` cho mỗi HTTP request.
   - Lưu trữ trong Slf4j MDC (`Mapped Diagnostic Context`), tự động gắn vào log định dạng:
     `%d{yyyy-MM-dd HH:mm:ss.SSS} [%thread] [%X{correlationId}] %-5level %logger{36} - %msg%n`
   - Phản hồi header `X-Correlation-Id` về client để hỗ trợ tra cứu lỗi nhanh chóng giữa Frontend và Backend.
4. **Chuẩn Hóa Phản Hồi API (Unified Response Schemas):**
   - Toàn bộ kết quả thành công được bọc trong `ApiResponse<T>` (`success: true`, `message`, `data`, `timestamp`, `correlationId`).
   - Toàn bộ ngoại lệ được `GlobalExceptionHandler` bắt và chuẩn hóa thành `ErrorResponse` (`statusCode`, `errorCode`, `message`, `path`, `correlationId`, `errors` chi tiết).
