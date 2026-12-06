# SPRINT D REAL AUCTION ENGINE — ARCHITECTURE & TECHNICAL SPECIFICATION

**Dự án:** `Nexus-Personal-Lab`  
**Phiên bản chuẩn hóa:** Akatsuki Business Specification v0.6 & Main Flows Catalog  
**Mục tiêu:** Hiện thực hóa động cơ đấu giá thực tế (Real Auction Engine), quản lý Đặt cọc (Deposit Ledger), Đặt giá thủ công (Manual Bidding), Chống bắn tỉa (Anti-sniping 10m/3m), Mua ngay (Buy Now), Đóng phiên (Closing), và Chế tài Người trúng đấu giá (Winner Settlement).

---

## 1. TỔNG QUAN KIẾN TRÚC ĐỘNG CƠ ĐẤU GIÁ

Động cơ đấu giá Sprint D được xây dựng theo mô hình **Modular Monolith Event-Driven State Machine**, sử dụng cơ chế khóa bi quan (**Pessimistic Write Locking**) ở tầng cơ sở dữ liệu để giải quyết triệt để xung đột tranh chấp (race conditions).

```mermaid
flowchart TD
    subgraph Consignment [Sprint C - Hồ sơ Ký gửi Đủ điều kiện]
        CR[Consignment Request ACCEPTED] --> ELIG[checkSchedulingEligibility]
    end

    subgraph StaffAdmin [Staff Auction Admin]
        ELIG --> SCHED[POST /staff/auction/events/schedule]
        SCHED -->|Status: SCHEDULED| ACT[POST /staff/auction/{id}/activate]
        ACT -->|Status: LIVE| LIVE[Phiên Đấu giá Đang Diễn Ra]
    end

    subgraph BiddingEngine [Buyer Participation Engine]
        DEP[POST /buyer/auctions/{id}/deposit] -->|Lock 10% Start Price| WALLET[(Wallet Ledger)]
        WALLET -->|Status: LOCKED| BID[POST /buyer/auctions/{id}/bids]
        BID -->|Check Increment & Anti-sniping| BID_LOG[(Bids Table)]
        BID --> BUY_NOW[POST /buyer/auctions/{id}/buy-now]
    end

    subgraph ClosingEngine [Closing & Settlement]
        LIVE -->|Trigger Close| CLOSE[POST /staff/auction/{id}/close]
        BUY_NOW -->|Immediate Close| CLOSE
        CLOSE -->|Highest Bid >= Reserve| SOLD[Status: SOLD]
        CLOSE -->|Highest Bid < Reserve| UNSOLD[Status: UNSOLD]
        SOLD --> WPO[Winner Payment Obligation 24h]
        WPO -->|Paid 24h| COMPLETE[Hoàn tất chuyển quyền]
        WPO -->|Default 24h| FORFEIT[Tịch thu cọc: 70% Seller, 30% Sàn, -20 Uy tín]
        UNSOLD --> REFUND_ALL[Hoàn trả toàn bộ cọc]
    end
```

---

## 2. CÁC QUY TẮC NGHIỆP VỤ CỐT LÕI (CORE BUSINESS RULES)

### 2.1. Đặt cọc Đấu giá (BR-DEP-01) — 10% Starting Price
- **Mức cọc:** Cố định đúng **10% Giá khởi điểm (Starting Price)** của phiên.
- **Thời điểm khóa:** Khi Buyer nhấn nút "Đặt cọc tham gia" (`POST /api/v1/buyer/auctions/{id}/deposit`).
- **Thao tác ví:**
  - Kiểm tra `wallet.available_balance >= required_deposit`.
  - Giảm `available_balance`, tăng `locked_balance`.
  - Tạo bản ghi `deposits` với trạng thái `LOCKED`.
  - Ghi nhận `wallet_transactions` loại `DEPOSIT_LOCK`.
- **Ràng buộc:** Một Buyer chỉ đặt cọc một lần cho mỗi phiên (idempotent). Nếu đã đặt cọc, các lần gọi tiếp theo trả về bản ghi hiện tại.

### 2.2. Đặt giá thủ công (BR-BID-01 & BR-BID-02) — Manual Bidding Only
- **Không hỗ trợ:** Auto-bid (đấu giá tự động) hay Proxy-bid (đấu giá ủy quyền).
- **Ràng buộc người tham gia:**
  - Bắt buộc phải có cọc `LOCKED` trong phiên.
  - Người bán (Seller) của sản phẩm **tuyệt đối không được phép đặt giá** trên chính sản phẩm của mình.
  - Người đang giữ giá cao nhất **không được tự nâng giá chính mình** (No self-outbidding).
- **Bước giá tối thiểu (Minimum Bid Increment - BR-BID-01):**
  - Công thức: $Increment = 5\% \times StartingPrice$
  - Quy tắc làm tròn (Ceiling Rule):
    - Nếu giá trị $< 10,000$ VND: Làm tròn lên bội số của **1,000 VND**.
    - Nếu giá trị $\ge 10,000$ VND: Làm tròn lên bội số của **10,000 VND**.
    - *Lưu ý sống còn:* Bước giá tối thiểu được tính dựa trên **Starting Price**, KHÔNG tính dựa trên giá hiện tại.
- **Giá đặt hợp lệ:**
  - Đặt giá lần đầu: $Amount \ge StartingPrice$.
  - Các lần đặt tiếp theo: $Amount \ge CurrentHighestBid + MinimumIncrement$.

### 2.3. Cơ chế Chống bắn tỉa (Anti-Sniping - BR-BID-02)
- **Quy tắc tuyệt đối:** TUYỆT ĐỐI KHÔNG dùng cơ chế Soft-close 30 giây.
- **Thời gian kích hoạt:** Trong vòng **10 phút cuối** trước khi phiên kết thúc ($T_{end} - T_{bid} \le 600 \text{ giây}$).
- **Thời gian gia hạn:** Mỗi bước giá hợp lệ sẽ gia hạn thời gian kết thúc thêm đúng **3 phút (180 giây)** tính từ mốc `endsAt` hiện tại.
- **Lưu vết:** Mọi lần gia hạn đều ghi lại vào bảng `auction_extensions` (lưu `extended_seconds`, `extended_by_bid_id`, `new_ends_at`, `reason`).

### 2.4. Mua ngay (Buy Now - B6 / BR-BID-03)
- **Điều kiện:** Phiên có cấu hình `buyNowPrice > 0`.
- **Thực thi:**
  - Khóa bi quan bản ghi Auction.
  - Kiểm tra người mua đã đặt cọc (hoặc tự động khóa cọc nếu số dư khả dụng đủ).
  - Ngay lập tức kết thúc phiên: Chuyển trạng thái sang `SOLD`, gán `winner_id`, đặt `final_price = buyNowPrice`, cập nhật `ends_at = Instant.now()`.
  - Tự động hoàn cọc cho toàn bộ người tham gia khác (`RETURNED`).
  - Chuyển cọc của người thắng sang `APPLIED` để khấu trừ vào tiền mua.
  - Khởi tạo nghĩa vụ thanh toán `WinnerPaymentObligation` với thời hạn 24 giờ (`BR-AUC-03`).

### 2.5. Đóng phiên & So sánh Giá bảo lưu (Auction Closing - B7 / BR-AUC-02)
- Tại thời điểm kết thúc phiên (`POST /api/v1/staff/auction/{id}/close`):
  - **Trường hợp 1 (Có lượt đặt giá):**
    - Nếu `highestBid >= reservePrice`: Phiên đấu giá thành công $\rightarrow$ Chuyển trạng thái `SOLD`.
      - Người trúng là Buyer có bước giá cao nhất.
      - Hoàn cọc ngay lập tức cho các Buyer thua cuộc (`status = RETURNED`).
      - Cọc người thắng chuyển thành `APPLIED`.
      - Sinh ra `WinnerPaymentObligation` với thời hạn thanh toán 24 giờ (`BR-AUC-03`), số tiền cần trả còn lại = `finalPrice - depositAmount`.
    - Nếu `highestBid < reservePrice`: Phiên thất bại $\rightarrow$ Chuyển trạng thái `UNSOLD`.
      - Toàn bộ người tham gia (kể cả người trả giá cao nhất) đều được hoàn trả 100% tiền cọc (`status = RETURNED`).
  - **Trường hợp 2 (Không có lượt đặt giá nào):**
    - Chuyển trạng thái `UNSOLD`.

### 2.6. Chế tài Người trúng Bùng cọc (Winner Default Settlement - B8 / BR-AUC-04)
- Thời hạn thanh toán phần tiền còn lại là **24 giờ** kể từ khi đóng phiên (`BR-AUC-03`).
- Nếu người trúng không thanh toán trong 24 giờ do lỗi của người mua $\rightarrow$ Nhân viên Tài chính xác nhận vi phạm:
  - Trạng thái phiên chuyển sang `DEFAULTED`.
  - Cọc của người thắng chuyển sang `FORFEITED`.
  - **Tỷ lệ phân chia cọc vi phạm (70 / 30):**
    - **70%** bồi thường chuyển thẳng vào ví của người bán (`DEPOSIT_FORFEIT_SELLER`).
    - **30%** chuyển vào quỹ vận hành sàn (`DEPOSIT_FORFEIT_PLATFORM`).
  - **Chế tài uy tín (BR-REP-01):**
    - Trừ **20 điểm uy tín** (`reputation_score`) của người mua bùng cọc.
    - Ghi nhận lịch sử vào bảng `reputation_logs`.
    - Thao tác trừ điểm có tính lũy kế (idempotent), không trừ 2 lần trên cùng một phiên.
  - **Tuyệt đối không:** Không tự ý chuyển quyền trúng đấu giá cho người trả giá thứ nhì (Runner-up) khi chưa có quy trình quy định. Nếu phát sinh lỗi cổng thanh toán/hệ thống, áp dụng `BR-AUC-05` chuyển Staff xác minh, không tự áp dụng chế tài.

### 2.7. Hủy phiên đấu giá (Auction Cancellation - B9)
- **Quyền hạn:** Chỉ nhân viên thuộc nhóm chuyên trách `AUCTION` mới có quyền hủy.
- **Ràng buộc:** Lý do hủy (`reason`) bắt buộc phải từ 10 ký tự trở lên.
- **Hệ quả tài chính:** Toàn bộ tiền cọc của mọi người tham gia được hoàn trả 100% về ví ngay lập tức (`RETURNED`).

---

## 3. CẤU TRÚC BẢNG DỮ LIỆU SPRINT D (FLYWAY V7)

Migration `V7__auction_sprint_d_enhancements.sql` bổ sung các thực thể:
1. `auctions`: Thêm `consignment_request_id`, `min_increment`, `extension_count`, `original_ends_at`.
2. `auction_extensions`: Lưu trữ lịch sử mỗi lần kích hoạt chống bắn tỉa.
3. `winner_payment_obligations`: Quản lý nghĩa vụ thanh toán của người thắng.
4. `reputation_logs`: Ghi nhận lịch sử biến động điểm uy tín người dùng.
5. `wallets` & `wallet_transactions`: Quản lý số dư khả dụng, số dư đóng băng và biến động tài khoản.
