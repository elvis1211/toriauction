# ACTOR UI COVERAGE MATRIX — AKATSUKI v0.6

## 1. Executive Actor Hierarchy
In accordance with the **Akatsuki Business Specification v0.6** and `NEXUS_MASTER_BUSINESS_SPEC_v0.4.md`, the platform governs interactions between 5 distinct Actor personas:

```mermaid
graph TD
    User([System User]) --> Guest[1. GUEST / Khách vãng lai]
    User --> Buyer[2. BUYER / Người mua]
    User --> Seller[3. SELLER / Người bán]
    User --> Staff[4. STAFF / Nhân viên CSKH & Vận hành]
    User --> Admin[5. ADMIN / Quản trị hệ thống]

    Buyer -.->|Dual Role| Seller
    Staff --> R1[REVIEW Group]
    Staff --> R2[SUPPORT Group]
    Staff --> R3[AUCTION Group]
    Staff --> R4[OPERATIONS Group]
    Staff --> R5[FINANCE Group]
```

---

## 2. Comprehensive Actor Feature Matrix

### Legend
- `[MOCK]`: Implemented & verified in Mock Engine (`src/lab/engine.ts`).
- `[REAL]`: Implemented & verified against Spring Boot REST API (`sprintBApi.ts` / `httpClient.ts`).
- `[HYBRID]`: Dynamically routes between Real REST and Mock fallback via `MOCK_MODE`.
- `[DEFERRED]`: Planned for upcoming backend sprints (Sprint C: Auction engine; Sprint D: Orders/GHN; Sprint E: VNPay/Wallet).

| Actor | Functional Area / Screen | Route / View | Operational Action | Status | Backend Endpoint / Mock Event |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **GUEST** | Landing & Torii Entrance | `/` & `/kage` | Experience Three.js particle canvas, view intro | `[REAL]` | Client-side Canvas + WebGL |
| **GUEST** | Product Discovery | `/products` | Filter by 15 system categories, search name | `[HYBRID]` | `GET /api/v1/catalog/categories`, `GET /products` |
| **GUEST** | Product Detail | `/products/:id` | View specifications, images (3–10), serial, custody | `[HYBRID]` | `GET /api/v1/products/{id}` |
| **GUEST** | Auction Listing | `/auctions` | View scheduled/live auctions, bid steps, reserve | `[MOCK]` | Mock Engine `state.auctions` (Sprint C Target) |
| **GUEST** | Authentication | Header / Modal | Login with credentials, register new account | `[REAL]` | `POST /api/v1/auth/login`, `POST /api/v1/auth/register` |
| **BUYER** | Identity Verification (KYC) | Header / Profile | Submit CCCD / Passport proof & portrait | `[HYBRID]` | `POST /api/v1/users/kyc/submit` |
| **BUYER** | Shopping Cart | Drawer / Modal | Add items, increment/decrement quantity | `[MOCK]` | Mock `cart` command |
| **BUYER** | Direct Checkout | `/checkout` | Select delivery address, choose COD vs VNPay | `[MOCK]` | Mock `checkout` (Sprint D/E Target) |
| **BUYER** | Order Tracking | `/orders` | View tracking code, delivery status, elapsed SLA | `[MOCK]` | Mock `orders` state |
| **BUYER** | Return & Refund Request | `/orders/:id` | Submit return reason, evidence image | `[MOCK]` | Mock `returnRequest` command |
| **BUYER** | Auction Participation | `/auctions/:id` | Lock deposit, place manual bid, Buy Now | `[MOCK]` | Mock `bid`, `deposit`, `buyNow` |
| **BUYER** | Winner Checkout | `/auctions/:id` | Confirm shipping address, pay remaining balance | `[MOCK]` | Mock `winnerPay` command |
| **SELLER** | Fixed Price Inventory | `/seller#inventory` | View stock, pricing, reserved, allocated, sold | `[HYBRID]` | `GET /api/v1/seller/products/inventory?kind=FIXED` |
| **SELLER** | Consignment Inventory | `/seller#inventory` | View custody status (Seller vs Nexus warehouse) | `[HYBRID]` | `GET /api/v1/seller/products/inventory?kind=CONSIGNMENT` |
| **SELLER** | Product Submission | `/seller#inventory` | Submit new product (Fixed / Consignment) | `[HYBRID]` | `POST /api/v1/seller/products` |
| **SELLER** | Inventory Pause/Resume | `/seller#inventory` | Toggle pause without clearing existing reservations | `[MOCK]` | Mock `pause` command |
| **SELLER** | Consignment Auction Req | `/seller#inventory` | Request Online Consignment or Premium Consignment | `[HYBRID]` | `ConsignmentAuctionModal` (Sprint C bridge) |
| **SELLER** | Order Confirmation | `/seller#orders` | Accept or reject order within SLA | `[MOCK]` | Mock `confirm` / `rejectOrder` |
| **SELLER** | Shipping Label Creation | `/seller#orders` | Create GHN simulation tracking code | `[MOCK]` | Mock `shipping` (Sprint D Target) |
| **SELLER** | Financial Ledger & Wallet | `/seller#income` | Track settled revenue, escrow holds, 70% comp | `[MOCK]` | Mock `sellerRevenueMetrics` |
| **STAFF** | Review: Product Queue | `/staff#moderation` | Claim task (120m lease), review 3-10 images, approve/reject | `[HYBRID]` | `GET /staff/tasks`, `POST /staff/tasks/{id}/claim`, `POST /staff/products/tasks/{id}/review` |
| **STAFF** | Review: Seller KYC | `/staff#identity` | Review CCCD ID documents, approve/reject | `[MOCK]` | Mock `identityReview` |
| **STAFF** | Support: After-sales | `/staff#support` | Mediate return requests, approve refund simulated | `[MOCK]` | Mock `returnReview`, `returnReceived` |
| **STAFF** | Support: SLA Escalations | `/staff#support` | Determine fault for unfulfilled orders (Seller/GHN) | `[MOCK]` | Mock `slaReview` |
| **STAFF** | Auction: Physical Custody | `/staff#auctions` | Inspect parcel received at Nexus warehouse, log evidence | `[MOCK]` | Mock `custodyVerify` |
| **STAFF** | Auction: Appraisal & Sched | `/staff#auctions` | Set start price, reserve, schedule open/close | `[MOCK]` | Mock `publishAuction` |
| **STAFF** | Finance: Winner Default | `/staff#payments` | Reconcile defaulted winner, distribute 70% comp | `[MOCK]` | Mock `defaultReview` |
| **STAFF** | Operations: Audit Log | `/staff#audit` | Inspect full chronological state transition ledger | `[MOCK]` | Mock `state.audit` |
| **ADMIN** | User Management | `/admin#users` | Enable/disable accounts, view buyer/seller scores | `[MOCK]` | Mock `userActive` |
| **ADMIN** | Dual-Role Assignment | `/admin#users` | Grant `SELLER` to `BUYER` without removing `BUYER` | `[MOCK]` | Mock `userRole` with `roles: [...]` |
| **ADMIN** | Staff Group Provisioning | `/admin#users` | Toggle 5 Staff Groups (`REVIEW`, `SUPPORT`, etc.) | `[MOCK]` | Mock `userRole` with `groups: [...]` |
| **ADMIN** | Category Policy Control | `/admin#categories` | View 15 standard frozen categories, log new proposals | `[HYBRID]` | `GET /api/v1/catalog/categories`, Policy Freeze |
| **ADMIN** | Transaction Reports | `/admin#reports` | Cross-check orders, payments, settlements, refunds | `[MOCK]` | Mock `state.orders`, `state.refunds` |
| **ADMIN** | Reputation Decisions | `/admin#reputation` | Review penalty appeals and score adjustments | `[MOCK]` | Mock `reputationReview` |

---

## 3. Inventory of the 16 Operational Tabs

A strict audit was conducted on the 16 operational sub-views located across `/seller`, `/staff`, and `/admin`:

### 3.1 Seller Center Tabs (`/seller` — 4 Tabs)
1. **`inventory` (Kho hàng)**: Displays the two independent warehouses (Fixed Price vs Consignment). Allows filtering by warehouse type, viewing stock/reserved/allocated counters, editing rejected submissions, pausing products, and initiating auction requests.
2. **`orders` (Đơn hàng)**: Lists customer orders awaiting seller confirmation, tracking SLA timer (48h warning, 72h max limit), and allowing label generation for handover.
3. **`auctions` (Ký gửi & đấu giá)**: Profiles all consignment lots, indicating physical custody status (`SELLER` vs `NEXUS`), warehouse receipt confirmations, and links to scheduled/live auctions.
4. **`income` (Doanh thu & Ví)**: Real-time ledger of settled funds, 7-day post-delivery escrow holds, and 70% auction forfeiture compensations.

### 3.2 Staff Operations Center Tabs (`/staff` — 7 Tabs)
5. **`moderation` (Duyệt sản phẩm - REVIEW Group)**: Shared Task Queue displaying pending product submissions with 120-minute lease claiming, 409 conflict detection, and mandatory rejection reason input ($\ge 10$ chars).
6. **`identity` (Xác minh Seller - REVIEW Group)**: Verification queue for buyer-to-seller KYC submissions, inspecting CCCD documents.
7. **`auctions` (Thẩm định & phiên - AUCTION Group)**: Two-step flow: (1) Physical custody verification at Nexus warehouse with evidence logging; (2) Auction appraisal, reserve setting, and scheduling.
8. **`support` (Hậu mãi / đối soát - SUPPORT Group)**: Central ticket queue for delivery failures, seller cancellation disputes, and return requests.
9. **`payments` (Đối soát Winner - FINANCE Group)**: Reconciliation queue for auction winners who fail to pay within 48h, handling 70% seller compensation and 30% platform fine.
10. **`reputation` (Hồ sơ uy tín - FINANCE Group)**: Investigation of buyer/seller misconduct cases and penalty appeals.
11. **`audit` (Lịch sử xử lý - OPERATIONS Group)**: Detailed immutable audit log of all actions executed by staff personnel.

### 3.3 Administration Center Tabs (`/admin` — 5 Tabs)
12. **`users` (Tài khoản, Đa vai trò & Nhóm Staff)**: Comprehensive user directory allowing account locking, multi-role toggling (`BUYER + SELLER`), and assigning staff members to the 5 specialized groups.
13. **`categories` (15 Danh mục hệ thống)**: Inspection grid of the 15 system categories with strict Policy Freeze advisory.
14. **`reports` (Báo cáo giao dịch)**: High-level overview of orders, payment statuses, and simulated refund records.
15. **`reputation` (Duyệt uy tín)**: Final arbitration of reputation score deductions and reinstatement.
16. **`audit` (Audit Log)**: Full chronological system ledger recording all mutations, actors, and references.

---

## 4. Akatsuki v0.6 Compliance Verification
- **Dual Capability**: The concept of treating `BUYER` and `SELLER` as mutually exclusive has been removed. Users can seamlessly hold both roles.
- **5 Staff Functional Groups**: The monolithic "CSKH" role has been formally decomposed into 5 granular operational groups (`REVIEW`, `SUPPORT`, `AUCTION`, `OPERATIONS`, `FINANCE`), with UI permission gates enforcing domain responsibility.
- **Strict Real Adapter Fallback**: Any feature backed by Sprint A / Sprint B APIs operates via real REST payloads when `MOCK_MODE = false`, falling back cleanly to the memory engine when in demo mode.
