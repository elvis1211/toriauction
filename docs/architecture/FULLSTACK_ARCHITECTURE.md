# KIẾN TRÚC TỔNG THỂ HỆ THỐNG FULL-STACK (FULL-STACK ARCHITECTURE)

**Dự án:** Nexus-Personal-Lab (Akatsuki e-Commerce & Online Auction Platform)  
**Phiên bản:** v0.7 — Impeccable Architecture Refactoring  
**Ngày phát hành:** 12/11/2026

---

## 1. MÔ HÌNH KIẾN TRÚC TOÀN CẢNH (HIGH-LEVEL ARCHITECTURE)

Hệ thống Akatsuki được xây dựng theo mô hình **Client-Server kiến trúc module hóa hướng miền (Domain-Driven Design)**, liên lạc hoàn toàn thông qua giao thức chuẩn **RESTful JSON API over HTTPS**:

```
+-----------------------------------------------------------------------------------+
|                            NGƯỜI DÙNG & TÁC NHÂN HỆ THỐNG                         |
|   Buyer (Collector)  ·  Seller (Artisan/Consignor)  ·  Staff (5 Groups)  ·  Admin |
+-----------------------------------------+-----------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                        FRONTEND APPLICATION (React 19 / Vite)                     |
|  - Router & App Shell (app/router, app/layouts)                                   |
|  - Feature Modules (features/auth, features/buyer, seller, staff, admin, public)  |
|  - Shared Design System (shared/ui, shared/forms, styles/tokens.css)              |
|  - HTTP Transport & Interceptors (services/api/httpClient.ts)                     |
+-----------------------------------------+-----------------------------------------+
                                          |  HTTP / REST API (Port 8080)
                                          |  Authorization: Bearer <JWT>
                                          v
+-----------------------------------------------------------------------------------+
|                     BACKEND APPLICATION (Spring Boot 3.4.1 / Java 21)             |
|                                                                                   |
|  [Security & Filters]                                                             |
|   - JwtAuthenticationFilter · Portal Enforcement (`portal: BUYER|SELLER|INTERNAL`)|
|   - Method Security (@PreAuthorize("hasRole(...)"))                               |
|                                                                                   |
|  [Domain Modules (com.nexus.modules.*)]                                           |
|   - Auth & IAM (Actor exclusivity `ACTOR-EXCL-01..03`)                            |
|   - Policy System (12 Versioned Platform Policies & Audit)                        |
|   - Product & Consignment (Direct Listings, Online/Premium Custody)               |
|   - Auction Engine (10% Deposit, 5% Step, 10m/3m Anti-sniping, Buy Now, Forfeit) |
|   - Order & Payment (COD, VNPay Sandbox, 24h Settlement SLA)                      |
|   - Shipping & Logistics (GHN Outbound & Inbound Tracking)                        |
|   - Dispute & Return (Custody Inspections & Arbitration)                          |
|   - Ledger & Finance (Double-Entry Bookkeeping & Payouts)                         |
|   - Staff Task Queue (Lease-time claim, Fair dispatch across 5 groups)            |
+-----------------------------------------+-----------------------------------------+
                                          |
                                          |  HikariCP / JDBC / Flyway
                                          v
+-----------------------------------------------------------------------------------+
|                     DATABASE LAYER (PostgreSQL 17 / Flyway V1-V11)                |
|  - users, roles, user_roles (Exclusivity trigger)                                 |
|  - policy_documents, policy_versions, user_policy_acceptances                     |
|  - products, categories, consignment_requests, warehouse_receipts                 |
|  - auction_lots, auction_bids, auction_deposits                                   |
|  - orders, order_items, payments, shipments                                       |
|  - financial_transactions, ledger_entries (Immutable Ledger)                      |
|  - staff_tasks, staff_task_leases, audit_logs                                     |
+-----------------------------------------------------------------------------------+
```

---

## 2. LUỒNG DỮ LIỆU ĐIỂN HÌNH (END-TO-END DATA FLOW)

Mọi yêu cầu nghiệp vụ đều tuân thủ dòng chảy dữ liệu một chiều nghiêm ngặt:
1. **User Interaction:** Người dùng tương tác tại giao diện Feature UI (ví dụ: nhấn nút "Đặt Cọc 10%" tại `AuctionDetailPage`).
2. **API Client:** Gọi qua `auctionApi.lockDeposit(auctionId, amount)` trong `frontend/src/services/api/auctionApi.ts`.
3. **HTTP Transport:** Tự động đính kèm `Bearer JWT Token` và `X-Correlation-Id` qua `httpClient.ts`.
4. **Spring Security:** Kiểm tra tính hợp lệ của Token, giải mã vai trò (`Role.BUYER`), xác minh Cổng đăng nhập hợp lệ.
5. **Controller Layer:** `BuyerAuctionController` nhận request, validate DTO đầu vào, chuyển tiếp sang Service Layer.
6. **Service Layer:** `AuctionServiceImpl` thực thi:
   - Kiểm tra hàng rào chấp thuận quy chế `policyService.hasAccepted(buyerId, "AUCTION_RULES")`.
   - Kiểm tra chống đấu giá ảo `product.getSellerId().equals(buyerId)` (`SHILL_BIDDING_FORBIDDEN`).
   - Kiểm tra số dư ví và tạo bản ghi khóa cọc 10%.
7. **Ledger Service:** Ghi nhận bút toán kép bất biến vào bảng `financial_transactions` và `ledger_entries`.
8. **Persistence:** Spring Data JPA Repository lưu trạng thái xuống PostgreSQL 17.
9. **Response & UI Render:** Trả về `ApiResponse<AuctionDepositDTO>` chuẩn; UI hiển thị trạng thái đặt cọc thành công và mở khóa quyền trả giá.
