# CẤU TRÚC DỰ ÁN TRƯỚC VÀ SAU REFACTOR (BEFORE VS AFTER)

**Dự án:** Nexus-Personal-Lab (Akatsuki e-Commerce & Online Auction Platform)  
**Phiên bản:** v0.7 — Full-Stack Architecture Refactoring & Impeccable Design  
**Ngày thực hiện:** 12/11/2026  
**Chuyên gia:** Principal Software Architect, Senior React/Spring Boot Architect

---

## 1. BẢNG SO SÁNH CẤU TRÚC TỔNG THỂ

### 1.1. Cấu Trúc Cũ (Trước Refactor)
Trước đây, ứng dụng React/Vite nằm trực tiếp tại thư mục gốc của repository, còn Backend Spring Boot lại là một thư mục con `backend/` nằm lồng bên trong dự án Frontend. Điều này gây ra sự nhầm lẫn ranh giới nghiêm trọng:
```text
Nexus-Personal-Lab/ (Root = Frontend Vite Project)
├── package.json           <-- Frontend dependencies tại root
├── vite.config.ts         <-- Frontend bundler tại root
├── tsconfig.json          <-- Frontend TS config tại root
├── index.html             <-- Frontend HTML tại root
├── public/                <-- Frontend assets tại root
├── src/                   <-- Frontend code tại root (chứa thư mục lab cồng kềnh)
│   ├── lab/
│   │   ├── pages/         <-- Operations.tsx (131KB, chứa cả 5 staff groups + admin + seller)
│   │   │   ├── Operations.tsx
│   │   │   ├── Commerce.tsx
│   │   │   ├── Auctions.tsx
│   │   │   └── Workflows.tsx
│   │   └── ui.tsx
│   ├── components/
│   ├── services/
│   └── hooks/
├── backend/               <-- Backend nằm lồng trong thư mục Frontend!
│   ├── pom.xml
│   └── src/
├── tests/                 <-- Tests Frontend nằm lẫn lộn
├── scripts/
└── docs/
```

### 1.2. Cấu Trúc Mới Chuẩn Hóa (Sau Refactor)
Backend và Frontend hiện tại là **hai ứng dụng độc lập, ngang cấp** trong repository. Mã nguồn Frontend được chia theo Feature-based Architecture chuẩn mực, không còn các tệp God-component:
```text
Nexus-Personal-Lab/
│
├── frontend/                     <-- ỨNG DỤNG FRONTEND ĐỘC LẬP
│   ├── public/
│   ├── src/
│   │   ├── app/                  <-- App-level (router, providers, layouts, guards)
│   │   │   ├── router/
│   │   │   ├── providers/
│   │   │   ├── guards/
│   │   │   └── layouts/
│   │   ├── features/             <-- FEATURE-BASED DOMAINS
│   │   │   ├── auth/             <-- Cổng xác thực Buyer, Seller, Internal
│   │   │   ├── buyer/            <-- Khám phá, giỏ hàng, đặt cọc, đấu giá
│   │   │   ├── seller/           <-- Đăng bán, kho hàng, đề xuất, tài chính
│   │   │   ├── staff/            <-- 5 Workspaces chuyên trách (Review, Auction, Ops, Support, Finance)
│   │   │   ├── admin/            <-- Quản lý người dùng, phân quyền, danh mục, audit
│   │   │   └── public/           <-- Kage landing, chính sách, quy chế, trợ giúp
│   │   ├── shared/               <-- Thành phần dùng chung thực sự (UI, Forms, Utils)
│   │   ├── services/             <-- REST API clients & HTTP transport
│   │   ├── styles/               <-- Impeccable Design Tokens, Typography, Components
│   │   └── types/
│   ├── tests/                    <-- Unit tests Vitest (161 tests PASS)
│   ├── package.json              <-- Frontend package độc lập
│   ├── vite.config.ts            <-- Cấu hình Vite & Path Aliases (@/*)
│   └── tsconfig.json
│
├── backend/                      <-- ỨNG DỤNG BACKEND ĐỘC LẬP
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/nexus/
│   │   │   │   ├── common/
│   │   │   │   ├── config/
│   │   │   │   ├── security/
│   │   │   │   └── modules/      <-- Domain-driven modules
│   │   │   └── resources/
│   │   │       ├── db/migration/ <-- Flyway V1-V11 Migrations
│   │   │       └── application.properties
│   │   └── test/                 <-- JUnit 5 Integration Tests (101 tests PASS)
│   └── pom.xml
│
├── infra/                        <-- QUẢN TRỊ HẠ TẦNG
│   ├── postgres/                 <-- Script khởi tạo nexus_db
│   ├── docker/                   <-- Docker compose cho PostgreSQL 17
│   └── deployment/               <-- Hướng dẫn vận hành production
│
├── scripts/                      <-- TẬP LỆNH VẬN HÀNH HỆ THỐNG
│   ├── setup-local-db.ps1        <-- Cài đặt/kiểm tra PostgreSQL
│   ├── start-backend.ps1         <-- Khởi động Spring Boot độc lập
│   ├── start-frontend.ps1        <-- Khởi động Vite độc lập
│   ├── start-all.ps1             <-- Khởi động đồng thời cả 2 phân hệ
│   └── verify-system.ps1         <-- Kiểm tra tự động 5 vòng
│
├── tests/
│   └── e2e/                      <-- Playwright E2E Multi-actor & Multi-viewport
│
├── docs/                         <-- TÀI LIỆU HỆ THỐNG
│   ├── architecture/
│   ├── business/
│   ├── audit/
│   └── frontend/
│
├── PRODUCT.md                    <-- Đặc tả chân thực theo Impeccable
├── DESIGN.md                     <-- Design System Akatsuki Kage
└── README.md                     <-- Hướng dẫn tổng quan
```

---

## 2. NHỮNG LỢI ÍCH ĐẠT ĐƯỢC SAU REFACTOR

1. **Ranh giới công nghệ minh bạch:** Lập trình viên Frontend chỉ cần làm việc trong `frontend/` với `npm run dev/build/test`. Lập trình viên Backend chỉ cần làm việc trong `backend/` với Maven. Không còn sự phụ thuộc hay đè nén thư mục chéo.
2. **Loại bỏ Monolithic Components:** Chia tách các file 131KB và 30KB thành các Feature modules rõ ràng (`features/auth`, `features/buyer`, `features/seller`, `features/staff`, `features/admin`, `features/public`).
3. **Impeccable Design System:** Áp dụng hệ thống tokens CSS (`tokens.css`, `typography.css`, `components.css`) và các chuẩn mực thủ công (loại bỏ gradient chữ, bỏ eyebrow kickers, loại bỏ card lồng card, thống nhất icon Lucide).
4. **Kiểm thử tự động hoạt động 100%:** 101 backend tests, 161 frontend tests, 11 Playwright E2E flows và 6 responsive viewports đều kiểm chứng PASS.
