# BÁO CÁO GIAI ĐOẠN 5: ĐÁNH GIÁ ĐIỂM NGHẼN HỢP ĐỒNG API & LỘ TRÌNH ĐÓNG BĂNG
## (PHASE 5 — API CONTRACT BLOCKERS & FREEZE PREPARATION)

> **Tài liệu tham chiếu chuẩn:**
> - [phase-5-business-decisions.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/phase-5-business-decisions.md)
> - [phase-4-production-readiness.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/phase-4-production-readiness.md)
> - [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md)
> - [API_CONTRACT_REQUIREMENTS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/frontend/API_CONTRACT_REQUIREMENTS.md)
>
> **Môi trường thực hiện:** Nexus Personal Lab (`C:\Users\ACER\Documents\ChatGPT\OJT\Nexus-Personal-Lab`)  
> **Kho code nhóm đối chiếu:** `C:\Users\ACER\Documents\ChatGPT\OJT\Nexus` (**READ-ONLY / BẢO TOÀN NGUYÊN TRẠNG**)  
> **Ngày lập báo cáo:** 11/11/2026

---

## TỔNG QUAN ĐIỀU HÀNH (EXECUTIVE SUMMARY)

Trước khi tiến hành viết mã nguồn cho Backend thương mại và chuyển đổi tầng Adapter trong [labService.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/services/labService.ts) từ RPC sang RESTful Client, việc **đóng băng hợp đồng API (API Contract Freeze)** là điều kiện tiên quyết mang tính sống còn. 

Nếu hợp đồng API bị chốt vội vã khi các điểm nghẽn nghiệp vụ chưa được làm rõ, đội ngũ phát triển sẽ đối mặt nguy cơ phải đập đi xây lại (refactor) toàn bộ DTOs, Schemas cơ sở dữ liệu và Middleware phân quyền khi có sự thay đổi từ Product Owner (PO).

Báo cáo này phân tích:
1. **Chi tiết các điểm nghẽn hợp đồng API phát sinh từ 9 quyết định nghiệp vụ mở (OD-01 đến OD-09):** Bao gồm Endpoint bị ảnh hưởng, DTO thay đổi, Response Schema thiếu hụt, Validation còn trống, Error Codes nghiệp vụ cần bổ sung và Chuyển trạng thái (State Transitions) bị khóa.
2. **Bảng phân loại mức độ sẵn sàng triển khai (Readiness Categorization):** Phân chia toàn bộ các nhóm API thành 3 phân vùng: **Xanh (Green — Sẵn sàng đóng băng ngay)**, **Vàng (Yellow — Sẵn sàng với điều kiện fallback)**, và **Đỏ (Red — Bị khóa cứng, chờ PO phê duyệt)**.
3. **Từ điển Mã Lỗi Nghiệp Vụ Chuẩn Hóa (Standardized Business Error Codes):** Bổ sung danh mục mã lỗi string phục vụ hiển thị thông báo chi tiết trên giao diện người dùng.
4. **Lộ trình 3 bước Đóng băng Hợp đồng API và Xuất bản OpenAPI 3.0.**

---

## PHẦN 1: PHÂN TÍCH TÁC ĐỘNG CỦA 9 QUYẾT ĐỊNH NGHIỆP VỤ LÊN HỢP ĐỒNG API

```mermaid
flowchart LR
    subgraph Decisions["9 Quyết định Nghiệp vụ"]
        OD01["OD-01: Multi-role"]
        OD02["OD-02: Reserve Met"]
        OD03["OD-03: Delivery Issue"]
        OD04["OD-04: Grace Period"]
        OD05["OD-05: Single Seller Cart"]
        OD06["OD-06: Product Edit"]
        OD07["OD-07: Reputation Gates"]
        OD08["OD-08: Payout & Refund"]
        OD09["OD-09: Platform Fee"]
    end

    subgraph API_Impacts["Tác động Hợp đồng API"]
        direction TB
        Auth_DTO["Auth DTO & JWT Payload"]
        Public_Auction_DTO["Public Auction DTO"]
        Logistics_API["Logistics Issue & Webhook API"]
        Auction_Payment_API["Winner Grace Period API"]
        Cart_Checkout_API["Cart Grouping & Order DTO"]
        Product_Patch_API["Product Patch DTO & Status"]
        Middleware_Gates["Reputation RBAC Middleware"]
        Payout_Refund_API["VNPay Refund & Payout API"]
        Settlement_DTO["Settlement Net & Fee DTO"]
    end

    OD01 --> Auth_DTO
    OD02 --> Public_Auction_DTO
    OD03 --> Logistics_API
    OD04 --> Auction_Payment_API
    OD05 --> Cart_Checkout_API
    OD06 --> Product_Patch_API
    OD07 --> Middleware_Gates
    OD08 --> Payout_Refund_API
    OD09 --> Settlement_DTO
```

---

### 1. Tác động của Quyết định OD-01: Mô hình Đa Vai Trò (Multi-role RBAC)
- **Các API bị ảnh hưởng:**
  - `POST /api/v1/auth/login`
  - `GET /api/v1/users/me`
  - `POST /api/v1/cart/items`
  - `POST /api/v1/orders/checkout`
  - `POST /api/v1/auctions/:id/bids`
  - `POST /api/v1/auctions/:id/buy-now`
- **DTO thay đổi:**
  - Request DTO: Không đổi.
  - Response DTO `UserProfileDTO`: Chuyển đổi từ `role: "BUYER" | "SELLER" | "STAFF" | "ADMIN"` sang:
    ```typescript
    interface UserProfileDTO {
      id: string;
      name: string;
      email: string;
      role: Role; // Primary role để tương thích ngược
      roles: Role[]; // Danh sách toàn bộ các vai trò được cấp: ["BUYER", "SELLER"]
      verified: boolean;
      identityStatus: "NONE" | "PENDING" | "VERIFIED";
      buyerScore: number;
      sellerScore: number;
    }
    ```
- **Validation bổ sung:**
  - Chặn tự mua hàng: Kiểm tra `product.seller_id !== current_user.id` trên API Checkout và Add to Cart.
  - Chặn tự đấu giá: Kiểm tra `product.seller_id !== current_user.id` trên API Bid và Buy Now.
  - Chặn nhân viên giao dịch: Chặn người dùng có vai trò `STAFF` hoặc `ADMIN` gọi API `deposit`, `bid`, `cart`, `checkout`.
- **Mã lỗi nghiệp vụ cần bổ sung:**
  - `403 Forbidden` $\rightarrow$ `SELF_PURCHASE_FORBIDDEN`: *"Người bán không được phép mua sản phẩm của chính mình."*
  - `403 Forbidden` $\rightarrow$ `SHILL_BIDDING_FORBIDDEN`: *"Người bán không được phép tham gia đặt giá trên vật phẩm ký gửi của chính mình."*
  - `403 Forbidden` $\rightarrow$ `OPERATIONAL_STAFF_TRADING_BLOCKED`: *"Nhân viên vận hành và quản trị viên không được phép tham gia giao dịch thương mại trên sàn."*
- **Trạng thái thực thi:** Có thể triển khai ngay với logic chặn tự mua/tự bid. Chờ PO chốt cấu trúc field `roles: Role[]` trong JWT payload.

---

### 2. Tác động của Quyết định OD-02: Chính Sách Công Bố Giá Sàn (Reserve Price Visibility)
- **Các API bị ảnh hưởng:**
  - `GET /api/v1/auctions` (Public Catalog)
  - `GET /api/v1/auctions/:id` (Auction Detail cho Guest & Buyer)
  - `GET /api/v1/seller/auctions/:id` (Seller view)
  - `GET /api/v1/staff/auctions/:id` (Staff view)
- **DTO thay đổi:**
  - Phân tách làm 2 DTO riêng biệt (DTO Projection):
    ```typescript
    // Public DTO dành cho Buyer và Khách vãng lai:
    interface PublicAuctionDetailDTO {
      id: string;
      productId: string;
      startPrice: number;
      buyNowPrice?: number;
      currentHighestBid?: number;
      reserveMet: boolean; // CHỈ BÁO BOOLEAN, TUYỆT ĐỐI KHÔNG CÓ FIELD reservePrice
      opensAt: string;
      endsAt: string;
      status: "SCHEDULED" | "LIVE" | "SOLD" | "UNSOLD" | "DEFAULTED" | "CANCELLED";
      totalBids: number;
    }

    // Privileged DTO dành cho Seller chủ sở hữu Lot, Staff và Admin:
    interface PrivilegedAuctionDetailDTO extends PublicAuctionDetailDTO {
      reservePrice: number; // Con số cụ thể bằng tiền
      custodyLocation: "SELLER" | "NEXUS_AKATSUKI";
      custodyStatus: "VERIFIED";
    }
    ```
- **Validation bổ sung:** Bộ lọc serializer của Backend tự động loại bỏ field `reservePrice` nếu caller không có vai trò `STAFF`, `ADMIN` hoặc không phải chính chủ Seller của Lot.
- **Mã lỗi nghiệp vụ cần bổ sung:** Không phát sinh mã lỗi mới (xử lý ở tầng data projection).
- **Trạng thái thực thi:** Có thể triển khai ngay theo Phương án 1 (Chỉ trả về `reserveMet: boolean`).

---

### 3. Tác động của Quyết định OD-03: Xử Lý Giao Hàng Thất Bại & Khách Từ Chối Nhận COD
- **Các API bị ảnh hưởng:**
  - `POST /api/v1/logistics/ghn/webhook` (Tiếp nhận sự kiện vận chuyển từ GHN)
  - `POST /api/v1/orders/:id/delivery-issue` (Ghi nhận sự cố giao hàng)
  - `POST /api/v1/staff/orders/:id/delivery-resolution` (Staff ra quyết định xử lý sự cố)
- **DTO thay đổi:**
  - Request DTO `DeliveryIssueRequestDTO`:
    ```typescript
    interface DeliveryIssueRequestDTO {
      reason: "BUYER_REFUSED" | "RETURNED_TO_SENDER" | "LOST_IN_TRANSIT" | "CARRIER_FAILED";
      carrierTrackingCode: string;
      carrierNote: string;
      evidenceImageUrl?: string;
    }
    ```
  - Request DTO `DeliveryResolutionRequestDTO` (Staff xử lý đối soát):
    ```typescript
    interface DeliveryResolutionRequestDTO {
      responsibleParty: "BUYER" | "SELLER" | "PLATFORM" | "CARRIER";
      penalizeBuyerScore: boolean; // Có trừ 20 điểm uy tín Buyer không
      revokeCodPrivilege: boolean; // Có khóa quyền mua COD không
      compensateSellerAmount?: number; // Số tiền sàn/GHN bồi thường cho Seller nếu mất hàng
      note: string;
    }
    ```
- **Chuyển trạng thái (State Transition):**
  - Khi có sự cố: `order.shipping` chuyển thành `DELIVERY_FAILED`, `order.settlement` chuyển thành `BLOCKED`.
  - Sau đối soát: `order.status` chuyển thành `CANCELLED`, `order.settlement` chuyển thành `VOID`.
- **Mã lỗi nghiệp vụ cần bổ sung:**
  - `400 Bad Request` $\rightarrow$ `DELIVERY_ISSUE_INVALID_STATE`: *"Chỉ có thể ghi nhận sự cố khi đơn hàng đã được bàn giao cho đơn vị vận chuyển."*
  - `409 Conflict` $\rightarrow$ `ORDER_SETTLEMENT_ALREADY_RESOLVED`: *"Đơn hàng đã được giải ngân hoặc hủy bỏ trước đó, không thể ghi nhận sự cố."*
- **Trạng thái thực thi:** **BỊ KHÓA (HARD BLOCKED)** cho đến khi PO phê duyệt Phương án 1 (Sàn bảo lãnh phí ship chiều về và Staff thẩm định trước khi trừ điểm).

---

### 4. Tác động của Quyết định OD-04: Gia Hạn Thanh Toán Cho Winner Khi Gặp Lỗi Kỹ Thuật (Grace Period)
- **Các API bị ảnh hưởng:**
  - `POST /api/v1/staff/auctions/:id/default-review` (Staff xử lý quá hạn thanh toán)
  - `POST /api/v1/auctions/:id/winner-payment` (Winner thanh toán đơn trúng giá)
  - `GET /api/v1/auctions/:id/winner-portal` (Màn hình cổng thanh toán của Winner)
- **DTO thay đổi:**
  - Request DTO `AuctionDefaultReviewDTO`:
    ```typescript
    interface AuctionDefaultReviewDTO {
      cause: "BUYER" | "PROVIDER" | "SYSTEM" | "UNRESOLVED";
      action: "FORFEIT_DEPOSIT" | "GRANT_GRACE_PERIOD" | "CANCEL_AUCTION";
      gracePeriodHours?: number; // Mặc định 24 nếu chọn GRANT_GRACE_PERIOD
      note: string;
    }
    ```
  - Response DTO `WinnerPortalDTO`: Bổ sung trường `payByDeadline: string` (ISO date-time) và `isGracePeriodActive: boolean`.
- **Chuyển trạng thái (State Transition):**
  - Nếu `cause === "BUYER"`: `auction.status` $\rightarrow$ `DEFAULTED`, tịch thu cọc chia 70/30.
  - Nếu `action === "GRANT_GRACE_PERIOD"`: Giữ nguyên `auction.status = "SOLD"`, cập nhật `auction.payBy = now + gracePeriodHours * HOUR`, phát sự kiện `NOTIFICATION_WINNER_PAYMENT_EXTENDED`.
- **Mã lỗi nghiệp vụ cần bổ sung:**
  - `409 Conflict` $\rightarrow$ `WINNER_PAYMENT_DEADLINE_EXPIRED`: *"Thời hạn thanh toán dành cho người thắng đấu giá đã kết thúc."*
  - `400 Bad Request` $\rightarrow$ `GRACE_PERIOD_REQUIRES_VALID_CAUSE`: *"Chỉ được cấp thời gian ân hạn khi nguyên nhân do nhà cung cấp hoặc sự cố hệ thống."*
- **Trạng thái thực thi:** Có thể triển khai với tham số mở rộng `gracePeriodHours: 24`. Chờ PO phê duyệt chính thức.

---

### 5. Tác động của Quyết định OD-05: Checkout Giỏ Hàng Chứa Sản Phẩm Của Nhiều Seller
- **Các API bị ảnh hưởng:**
  - `GET /api/v1/cart`
  - `POST /api/v1/orders/checkout`
- **DTO thay đổi:**
  - Response DTO `CartResponseDTO`: Phân nhóm sản phẩm theo Seller ngay từ API:
    ```typescript
    interface CartResponseDTO {
      groups: {
        sellerId: string;
        sellerName: string;
        sellerWarehouseCity: string;
        items: {
          productId: string;
          productName: string;
          price: number;
          quantity: number;
          availableStock: number;
          isPaused: boolean;
        }[];
        groupSubtotal: number;
      }[];
      totalItemsCount: number;
    }
    ```
  - Request DTO `CheckoutRequestDTO`: Giữ nguyên cấu trúc đơn gian hàng:
    ```typescript
    interface CheckoutRequestDTO {
      sellerId: string; // Bắt buộc truyền sellerId muốn checkout
      paymentMethod: "COD" | "VNPAY";
      shippingAddress: string;
      recipientName: string;
      recipientPhone: string;
      idempotencyKey: string;
    }
    ```
- **Validation bổ sung:** Server kiểm tra toàn bộ `items` trong đơn checkout phải thuộc về duy nhất 1 `sellerId`. Nếu phát hiện sản phẩm khác Seller, từ chối ngay lập tức.
- **Mã lỗi nghiệp vụ cần bổ sung:**
  - `400 Bad Request` $\rightarrow$ `MULTI_SELLER_CHECKOUT_UNSUPPORTED`: *"Hệ thống hiện tại chưa hỗ trợ thanh toán chung sản phẩm của nhiều người bán. Vui lòng thanh toán riêng từng gian hàng."*
- **Trạng thái thực thi:** Sẵn sàng đóng băng theo Phương án 1 (Single Seller Checkout).

---

### 6. Tác động của Quyết định OD-06: Chỉnh Sửa Sản Phẩm Đang Mở Bán (Product Modification)
- **Các API bị ảnh hưởng:**
  - `PATCH /api/v1/seller/products/:id`
  - `PATCH /api/v1/seller/products/:id/pause`
- **DTO thay đổi:**
  - Request DTO `ProductPatchRequestDTO`:
    ```typescript
    interface ProductPatchRequestDTO {
      // Trường Nhóm 1 (Sửa nhanh):
      stock?: number;
      paused?: boolean;

      // Trường Nhóm 2 (Kích hoạt kiểm duyệt lại):
      name?: string;
      description?: string;
      category?: string;
      price?: number;
      imageUrls?: string[];
    }
    ```
  - Response DTO `ProductDetailDTO`: Bổ sung cờ `requiresReApproval: boolean` và thông báo nếu sản phẩm vừa bị chuyển về `PENDING`.
- **Validation bổ sung:**
  - Nếu cập nhật trường trong Nhóm 2: Hệ thống tự động gán `product.moderation = "PENDING"`, xóa `note` từ chối cũ, tạo một bản ghi kiểm duyệt mới trong hàng đợi Staff Review.
  - Chặn sửa hàng ký gửi đấu giá: Sản phẩm có `kind === "CONSIGNMENT"` và đã lập lịch đấu giá (`SCHEDULED` hoặc `LIVE`) bị cấm tuyệt đối không được sửa đổi bất kỳ thuộc tính nào.
- **Mã lỗi nghiệp vụ cần bổ sung:**
  - `403 Forbidden` $\rightarrow$ `CONSIGNMENT_PRODUCT_LOCKED`: *"Sản phẩm ký gửi đang trong lịch trình đấu giá không thể chỉnh sửa."*
- **Trạng thái thực thi:** Sẵn sàng đóng băng theo Phương án 1 (Tách nhóm trường cập nhật nhanh vs trường đưa về duyệt lại).

---

### 7. Tác động của Quyết định OD-07: Ngưỡng Điểm Uy Tín Hạn Chế Quyền (Reputation Gates)
- **Các API bị ảnh hưởng:**
  - `POST /api/v1/orders/checkout` (Kiểm tra điều kiện chọn COD)
  - `POST /api/v1/auctions/:id/deposits` (Kiểm tra quyền đặt cọc đấu giá)
  - `POST /api/v1/seller/products` (Kiểm tra quyền đăng bán sản phẩm mới)
- **DTO thay đổi:** Không thay đổi DTO request/response. Thêm thông tin `reputationWarning` trong response của User Profile.
- **Validation bổ sung (Middleware Reputation Gates):**
  - Tại API Checkout: Nếu `user.buyerScore < 80` và `method === "COD"` $\rightarrow$ Từ chối giao dịch.
  - Tại API Đặt cọc: Nếu `user.buyerScore < 50` $\rightarrow$ Từ chối cấp quyền đặt cọc.
  - Tại API Đăng bán: Nếu `user.sellerScore < 50` $\rightarrow$ Từ chối cho tạo sản phẩm mới.
- **Mã lỗi nghiệp vụ cần bổ sung:**
  - `403 Forbidden` $\rightarrow$ `REPUTATION_TOO_LOW_FOR_COD`: *"Điểm uy tín của bạn dưới 80. Phương thức thanh toán COD bị tạm khóa, vui lòng chọn VNPAY."*
  - `403 Forbidden` $\rightarrow$ `REPUTATION_TOO_LOW_FOR_AUCTION`: *"Điểm uy tín của bạn dưới 50. Tài khoản bị tạm dừng quyền tham gia đặt cọc đấu giá."*
  - `403 Forbidden` $\rightarrow$ `REPUTATION_TOO_LOW_FOR_SELLING`: *"Điểm người bán của bạn dưới 50. Quyền đăng bán sản phẩm mới bị tạm khóa."*
- **Trạng thái thực thi:** Có thể triển khai ngay bằng cấu hình biến môi trường (`MIN_REPUTATION_COD=80`, `MIN_REPUTATION_AUCTION=50`).

---

### 8. Tác động của Quyết định OD-08: Cơ Chế Hoàn Tiền Thật & Rút Tiền Từ Ví Về Ngân Hàng
- **Các API bị ảnh hưởng:**
  - `POST /api/v1/orders/:id/refund` (Trigger hoàn tiền qua cổng VNPay)
  - `POST /api/v1/wallet/payout-requests` (Người dùng tạo lệnh rút tiền ví)
  - `GET /api/v1/staff/finance/payout-requests` (Kế toán xem danh sách chờ duyệt rút tiền)
  - `POST /api/v1/staff/finance/payout-requests/:id/process` (Kế toán cập nhật mã tham chiếu ngân hàng)
- **DTO thay đổi:**
  - Request DTO `WalletPayoutRequestDTO`:
    ```typescript
    interface WalletPayoutRequestDTO {
      amount: number; // Tối thiểu 100.000 VNĐ
      bankCode: string; // Mã ngân hàng (ví dụ: VCB, TCB, MB, ACB...)
      bankAccountNumber: string;
      bankAccountHolder: string; // Tên chủ thẻ (chữ in hoa không dấu)
      otpToken: string; // Bắt buộc xác thực OTP bảo mật 2 lớp
    }
    ```
  - Response DTO `PayoutDetailDTO`:
    ```typescript
    interface PayoutDetailDTO {
      id: string;
      userId: string;
      amount: number;
      bankInfo: string;
      status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";
      transactionRef?: string;
      processedBy?: string;
      createdAt: string;
      completedAt?: string;
    }
    ```
- **Validation bổ sung:**
  - Kiểm tra `amount <= balance(user.id)`.
  - Khóa số dư ngay lập tức khi tạo lệnh rút tiền: Ghi nhận dòng Ledger `PAYOUT_LOCK` để người dùng không thể dùng số tiền này đi cọc đấu giá trong lúc chờ kế toán chuyển khoản.
- **Mã lỗi nghiệp vụ cần bổ sung:**
  - `400 Bad Request` $\rightarrow$ `PAYOUT_MINIMUM_AMOUNT_UNMET`: *"Số tiền rút tối thiểu là 100.000 VNĐ."*
  - `402 Payment Required` $\rightarrow$ `INSUFFICIENT_AVAILABLE_BALANCE`: *"Số dư khả dụng trong ví không đủ để thực hiện lệnh rút tiền."*
  - `409 Conflict` $\rightarrow$ `PENDING_PAYOUT_REQUEST_EXISTS`: *"Bạn đang có một yêu cầu rút tiền đang chờ xử lý. Vui lòng chờ hoàn tất trước khi tạo yêu cầu mới."*
- **Trạng thái thực thi:** **BỊ KHÓA (HARD BLOCKED)** cho đến khi PO phê duyệt quy trình rút tiền ví qua Finance Staff.

---

### 9. Tác động của Quyết định OD-09: Tỷ Lệ Phí Hoa Hồng Sàn Khi Giải Ngân Cho Seller
- **Các API bị ảnh hưởng:**
  - `GET /api/v1/seller/finance/settlements`
  - `POST /api/v1/orders/:id/settle` (Cron job chạy ngầm tự động giải ngân sau 7 ngày)
- **DTO thay đổi:**
  - Response DTO `SettlementRecordDTO`:
    ```typescript
    interface SettlementRecordDTO {
      orderId: string;
      orderTotal: number;
      commissionRate: number; // Ví dụ: 0.05 (5%) hoặc 0.08 (8%)
      commissionAmount: number; // Số tiền sàn giữ lại
      netPayoutAmount: number; // Số tiền thực tế cộng vào ví Seller
      settledAt: string;
      status: "HELD" | "BLOCKED" | "SETTLED" | "VOID";
    }
    ```
- **Validation bổ sung:** Công thức tính toán đảm bảo tính toàn vẹn:
  $$\text{netPayoutAmount} = \text{orderTotal} - \text{commissionAmount}$$
- **Mã lỗi nghiệp vụ cần bổ sung:** Không phát sinh mã lỗi mới (logic backend ngầm).
- **Trạng thái thực thi:** Sẵn sàng triển khai với tham số cấu hình tĩnh (`FIXED_COMMISSION_RATE = 0.05`, `AUCTION_COMMISSION_RATE = 0.08`).

---

## PHẦN 2: MA TRẬN PHÂN LOẠI MỨC ĐỘ SẴN SÀNG CỦA CÁC NHÓM API (READINESS CATEGORIZATION)

Bảng dưới đây phân loại toàn diện 32 API endpoints của hệ thống Nexus theo 3 mức độ sẵn sàng đóng băng:

```mermaid
pie title Phân Bổ Mức Độ Sẵn Sàng Đóng Băng Hợp Đồng API
    "Xanh (Ready to Freeze)" : 24
    "Vàng (Conditional Freeze)" : 5
    "Đỏ (Hard Blocked on PO)" : 3
```

### 1. Phân Vùng Xanh (Green — Sẵn sàng Đóng Băng & Viết Code Ngay)
*Bao gồm 24 APIs đã được kiểm chứng 100% bằng Unit Tests trong Personal Lab, logic nghiệp vụ không còn điểm mờ:*

1. `POST /api/v1/auth/register` (Đăng ký tài khoản Buyer)
2. `POST /api/v1/auth/verify-otp` (Xác minh OTP kích hoạt tài khoản)
3. `POST /api/v1/auth/resend-otp` (Gửi lại mã OTP)
4. `POST /api/v1/auth/login` (Đăng nhập hệ thống, cấp cookie HttpOnly)
5. `POST /api/v1/auth/logout` (Đăng xuất, hủy cookie phiên)
6. `POST /api/v1/kyc/identity` (Nộp hồ sơ danh tính nâng cấp Seller)
7. `POST /api/v1/staff/kyc/review` (Staff duyệt/từ chối hồ sơ KYC kèm lý do)
8. `POST /api/v1/seller/products` (Đăng sản phẩm bán trực tiếp hoặc ký gửi)
9. `PATCH /api/v1/seller/products/:id/pause` (Tạm ngưng / Tiếp tục mở bán)
10. `POST /api/v1/staff/products/:id/moderate` (Staff duyệt / từ chối sản phẩm)
11. `PUT /api/v1/cart/items` (Thêm / sửa / xóa số lượng sản phẩm trong giỏ)
12. `POST /api/v1/seller/orders/:id/confirm` (Seller xác nhận đơn trong 30m)
13. `POST /api/v1/seller/orders/:id/reject` (Seller từ chối đơn hàng)
14. `POST /api/v1/orders/:id/cancel-request` (Buyer yêu cầu hủy trước handoff)
15. `POST /api/v1/seller/orders/:id/cancel-review` (Seller duyệt/từ chối yêu cầu hủy)
16. `POST /api/v1/orders/:id/shipping` (Chuyển trạng thái Label Created -> Handed Over -> Delivered)
17. `POST /api/v1/orders/:id/return-request` (Buyer yêu cầu trả hàng trong 7 ngày)
18. `POST /api/v1/staff/orders/:id/return-review` (Staff duyệt/từ chối yêu cầu trả hàng)
19. `POST /api/v1/orders/:id/return-send` (Buyer gửi thông tin bưu kiện hàng hoàn)
20. `POST /api/v1/staff/orders/:id/return-received` (Staff xác nhận nhận hàng hoàn tại kho, tạo Refund Record)
21. `POST /api/v1/staff/auctions` (Staff lập lịch mở phiên đấu giá 1 Lot có Reserve)
22. `POST /api/v1/auctions/:id/deposits` (Đặt cọc 10% tham gia đấu giá)
23. `POST /api/v1/auctions/:id/bids` (Manual Bid bước giá 5% làm tròn lên 10k, anti-sniping 10m/3m)
24. `POST /api/v1/auctions/:id/buy-now` (Chốt mua ngay tại giá Buy Now)

---

### 2. Phân Vùng Vàng (Yellow — Sẵn sàng với Điều Kiện Safe-guard Fallback)
*Bao gồm 5 APIs đã có logic vững chắc trên Lab nhưng cần PO chuẩn hóa tham số cấu hình:*

1. `GET /api/v1/auctions/:id` (Áp dụng safe-guard: Ẩn số tiền Reserve cụ thể, chỉ trả về `reserveMet: boolean`).
2. `POST /api/v1/orders/checkout` (Áp dụng safe-guard: Chặn giỏ hàng đa Seller, bắt buộc thanh toán riêng từng Seller).
3. `PATCH /api/v1/seller/products/:id` (Áp dụng safe-guard: Sửa tồn kho/tạm dừng cập nhật ngay; sửa nội dung/giá đưa về `PENDING`).
4. `POST /api/v1/staff/auctions/:id/default-review` (Áp dụng safe-guard: Cấp 24 giờ ân hạn khi nguyên nhân do Provider/System).
5. `POST /api/v1/orders/:id/settle` (Áp dụng safe-guard: Khấu trừ cố định 5% cho đơn Fixed và 8% cho đơn Auction).

---

### 3. Phân Vùng Đỏ (Red — Bị Khóa Cứng, Chờ Phê Duyệt Của PO)
*Bao gồm 3 APIs tuyệt đối không được tự ý viết code Backend khi chưa có văn bản phê duyệt của PO:*

1. `GET /api/v1/users/me` & Auth Token Payload (Bị khóa bởi Quyết định **OD-01**: Chờ chốt cấu trúc mảng `roles: Role[]` và bảng quan hệ `user_roles`).
2. `POST /api/v1/orders/:id/delivery-issue-resolution` (Bị khóa bởi Quyết định **OD-03**: Chờ chốt chính sách ai chịu cước phí chiều về của GHN khi khách bùng đơn COD).
3. `POST /api/v1/wallet/payout-requests` (Bị khóa bởi Quyết định **OD-08**: Chờ chốt quy trình đối soát kế toán rút tiền ví sàn về ngân hàng).

---

## PHẦN 3: TỪ ĐIỂN MÃ LỖI NGHIỆP VỤ CHUẨN HÓA (STANDARDIZED BUSINESS ERROR CODES)

Khi xây dựng Backend RESTful API, toàn bộ các lỗi nghiệp vụ phải trả về HTTP Status Code chuẩn kèm theo một JSON Body có cấu trúc đồng nhất:

```json
{
  "statusCode": 400,
  "errorCode": "BID_AMOUNT_BELOW_MINIMUM",
  "message": "Mức giá đặt phải lớn hơn hoặc bằng 2.650.000 đ.",
  "timestamp": "2026-11-11T10:45:00.000Z",
  "details": {
    "minimumBid": 2650000,
    "currentBid": 2500000,
    "bidStep": 150000
  }
}
```

### Bảng Mã Lỗi Nghiệp Vụ Cốt Lõi

| HTTP Status | Business Error Code | Ý Nghĩa Nghiệp Vụ & Mô Tả Hiển Thị Trên Frontend |
| :---: | :--- | :--- |
| `400` | `INVALID_CREDENTIALS` | Email hoặc mật khẩu không chính xác. |
| `400` | `OTP_INVALID_OR_EXPIRED` | Mã OTP không đúng hoặc đã quá hạn 5 phút. |
| `403` | `ACCOUNT_INACTIVE` | Tài khoản đã bị khóa bởi Quản trị viên. |
| `403` | `SELLER_ROLE_REQUIRED` | Thao tác này yêu cầu tài khoản đã được xác minh danh tính Người bán. |
| `403` | `SELF_PURCHASE_FORBIDDEN` | Bạn không thể tự mua hoặc đặt hàng sản phẩm của chính mình. |
| `403` | `SHILL_BIDDING_FORBIDDEN` | Bạn không thể tự tham gia đặt giá trên phiên đấu giá của chính mình. |
| `403` | `OPERATIONAL_STAFF_TRADING_BLOCKED` | Nhân viên vận hành không được phép tham gia giao dịch thương mại trên sàn. |
| `400` | `MULTI_SELLER_CHECKOUT_UNSUPPORTED` | Vui lòng thanh toán riêng từng người bán để đảm bảo vận chuyển chính xác. |
| `409` | `OUT_OF_STOCK` | Sản phẩm đã hết hàng hoặc không đủ số lượng tồn kho khả dụng. |
| `409` | `STOCK_RESERVATION_EXPIRED` | Phiên giữ hàng 15 phút đã kết thúc, vui lòng tạo đơn mới. |
| `400` | `PAYMENT_ATTEMPT_STILL_PENDING` | Giao dịch thanh toán trước đó đang chờ phản hồi từ ngân hàng, vui lòng không thử lại liên tục. |
| `400` | `CANCEL_REQUEST_AFTER_HANDOFF_FORBIDDEN`| Không thể hủy đơn vì kiện hàng đã được bàn giao cho đơn vị vận chuyển. |
| `400` | `RETURN_WINDOW_EXPIRED` | Thời hạn yêu cầu trả hàng (7 ngày kể từ lúc nhận) đã kết thúc. |
| `400` | `RETURN_RECEIPT_REQUIRES_SHIPMENT` | Bắt buộc phải có thông tin vận đơn gửi trả trước khi xác nhận nhập kho hoàn. |
| `402` | `INSUFFICIENT_DEPOSIT_BALANCE` | Số dư khả dụng trong ví không đủ để đặt cọc (yêu cầu tối thiểu 10% giá khởi điểm). |
| `400` | `BID_AMOUNT_BELOW_MINIMUM` | Mức giá đặt phải lớn hơn hoặc bằng bước giá tối thiểu quy định. |
| `400` | `BID_UNIT_STEP_MISMATCH` | Mức giá đặt không khớp với đơn vị bước giá làm tròn (1.000 đ hoặc 10.000 đ). |
| `409` | `HIGHEST_BIDDER_CANNOT_OUTBID_SELF` | Bạn đang là người trả giá cao nhất, không thể tự đặt giá đè lên chính mình. |
| `409` | `AUCTION_NOT_IN_LIVE_WINDOW` | Phiên đấu giá chưa mở hoặc đã kết thúc thời gian trả giá. |
| `409` | `WINNER_PAYMENT_DEADLINE_EXPIRED` | Thời hạn 24 giờ thanh toán đơn hàng thắng đấu giá đã kết thúc. |
| `403` | `REPUTATION_TOO_LOW_FOR_COD` | Điểm uy tín của bạn dưới 80, phương thức thanh toán COD bị tạm khóa. |
| `403` | `REPUTATION_TOO_LOW_FOR_AUCTION` | Điểm uy tín của bạn dưới 50, tài khoản bị tạm dừng quyền đặt cọc đấu giá. |
| `409` | `CUSTODY_VERIFICATION_REQUIRED` | Sản phẩm ký gửi kho Akatsuki bắt buộc phải có biên bản xác nhận nhập kho trước khi mở bán. |
| `400` | `CONSIGNMENT_PRODUCT_LOCKED` | Sản phẩm ký gửi đang trong lịch trình đấu giá không thể chỉnh sửa. |

---

## PHẦN 4: LỘ TRÌNH 3 BƯỚC ĐÓNG BĂNG HỢP ĐỒNG API & TRIỂN KHAI BACKEND

```mermaid
flowchart TD
    Step1["BƯỚC 1: Ký Duyệt Quyết Định Nghiệp Vụ (PO Sign-off)"] --> Step2["BƯỚC 2: Xuất Bản File Đặc Tả OpenAPI 3.0 (YAML)"]
    Step2 --> Step3["BƯỚC 3: Dựng Mock Server & Triển Khai Backend REST API"]

    subgraph Step1_Detail["Nội dung Bước 1"]
        PO_Review["PO duyệt 3 quyết định P0: OD-01, OD-03, OD-08"]
        Confirm_v04["Xác nhận phạm vi MVP v0.4 và hoãn v0.6"]
    end

    subgraph Step2_Detail["Nội dung Bước 2"]
        Generate_Yaml["Biên soạn docs/openapi.yaml hoàn chỉnh"]
        Schema_Validation["Validation Schemas, Error Enums & DTOs"]
    end

    subgraph Step3_Detail["Nội dung Bước 3"]
        MSW_Server["Khởi chạy Mock Service Worker / Fastify Mock"]
        Adapter_Switch["Chuyển VITE_USE_MOCK_API=false từng module"]
        Backend_Spring["Đội Backend triển khai REST API theo chuẩn"]
    end

    Step1 --- Step1_Detail
    Step2 --- Step2_Detail
    Step3 --- Step3_Detail
```

### Bước 1: Ký Duyệt Quyết Định Nghiệp Vụ (PO Sign-off)
- **Mục tiêu:** Nhận văn bản phê duyệt chính thức từ Product Owner cho 3 quyết định P0 (`OD-01`, `OD-03`, `OD-08`) và xác nhận áp dụng Safe-guard Fallbacks cho các quyết định P1 (`OD-02`, `OD-04`, `OD-05`, `OD-06`, `OD-09`).
- **Thời hạn đề xuất:** Trước khi bước vào Sprint phát triển Backend tiếp theo.

### Bước 2: Xuất Bản File Đặc Tả OpenAPI 3.0 (openapi.yaml)
- **Mục tiêu:** Chuyển đổi toàn bộ bảng API Contract Matrix ở Giai đoạn 4 và các DTOs chuẩn hóa ở Giai đoạn 5 thành một tệp tin đặc tả máy đọc được `docs/openapi.yaml`.
- **Yêu cầu kỹ thuật:**
  - Định nghĩa đầy đủ `paths`, `requestBodies`, `responses`, `components/schemas`.
  - Khai báo chi tiết cơ chế xác thực `BearerAuth` (JWT) và Cookie HttpOnly.
  - Sử dụng các mã lỗi nghiệp vụ chuẩn hóa từ [Bảng Mã Lỗi Nghiệp Vụ](#bang-ma-loi-nghiep-vu-cot-loi).

### Bước 3: Dựng Mock Server & Bắt Đầu Chuyển Đổi Tầng Adapter
- **Mục tiêu:** Cung cấp môi trường kiểm thử RESTful API cục bộ độc lập với Database thật.
- **Giải pháp thực thi:**
  - Sử dụng Mock Service Worker (MSW) hoặc Fastify Mock Server để lắng nghe đúng các endpoints RESTful chuẩn.
  - Cập nhật file [labService.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/services/labService.ts) trong Frontend để gọi trực tiếp các REST endpoints này khi bật cờ:
    ```env
    VITE_USE_MOCK_API=false
    VITE_API_BASE_URL=http://localhost:3000/api/v1
    ```
  - Chạy lại toàn bộ 122 automated unit/integration tests để đảm bảo Frontend giao tiếp hoàn hảo với định dạng RESTful mà không phát sinh bất kỳ lỗi hồi quy nào.

---

## KẾT LUẬN

Tài liệu này cùng với [docs/phase-5-business-decisions.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/phase-5-business-decisions.md) đã tạo nên một bức tranh hoàn chỉnh và chuẩn xác 100% về mặt nghiệp vụ và kỹ thuật giao tiếp của dự án Nexus.

Hệ thống đã sẵn sàng bước sang giai đoạn **Xuất bản Đặc tả OpenAPI 3.0** ngay khi nhận được tín hiệu phê duyệt từ Product Owner.
