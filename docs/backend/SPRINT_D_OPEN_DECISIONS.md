# SPRINT D OPEN DECISIONS & BUSINESS POLICY BACKLOG

**Dự án:** `Nexus-Personal-Lab`  
**Phiên bản:** Akatsuki v0.6  
**Chủ đề:** Báo cáo các chính sách nghiệp vụ cần Product Owner (PO) và Hội đồng Quản trị chốt trước khi mở rộng Sprint E.

---

## 1. CHÍNH SÁCH HIỂN THỊ GIÁ BẢO LƯU (RESERVE PRICE VISIBILITY)

- **Hiện trạng kỹ thuật (Sprint D):**
  - Giá bảo lưu (`reservePrice`) là trường nhạy cảm trong bảng `auctions`.
  - Trong DTO công khai (`AuctionResponseDTO`), trường `reservePrice` được **ẩn hoàn toàn (`null`)** đối với Buyer và Khách vãng lai (`GUEST`).
  - Hệ thống chỉ trả về cờ thông tin `isReserveMet` (boolean) khi phiên đang diễn ra để Buyer biết giá cao nhất hiện tại đã chạm ngưỡng tối thiểu của Seller hay chưa, hoặc chỉ tiết lộ đầy đủ cho Seller sở hữu và nhân viên AUCTION.
- **Vấn đề cần PO chốt:**
  - *Phương án A (Khuyến nghị):* Giữ bí mật con số chính xác của Reserve Price đối với Buyer, chỉ hiển thị trạng thái "Đã đạt giá bảo lưu" hoặc "Chưa đạt giá bảo lưu". Điều này kích thích tính cạnh tranh và đẩy giá tự nhiên.
  - *Phương án B:* Công khai con số Reserve Price ngay từ đầu để Buyer biết mục tiêu tối thiểu cần đạt.

---

## 2. CHÍNH SÁCH XỬ LÝ KHI WINNER BÙNG CỌC (BR-AUC-04 [CHỐT])

- **Quy tắc chính thức đã chốt trong Akatsuki v0.6:**
  - Theo **BR-AUC-04 [CHỐT]**, khi Người trúng đấu giá bùng cọc sau 24 giờ (`BR-AUC-03`):
    1. Phiên đấu giá chuyển trạng thái sang `DEFAULTED`.
    2. Giao dịch đóng lại với trạng thái `TRANSACTION_NOT_COMPLETED`.
    3. Tịch thu 100% tiền cọc của Winner: Phân bổ **70%** bồi thường cho Người bán (`DEPOSIT_FORFEIT_SELLER`), **30%** chuyển vào quỹ vận hành Sàn (`DEPOSIT_FORFEIT_PLATFORM`).
    4. Trừ **20 điểm uy tín** (`reputation_score`) của Winner vi phạm (idempotent, không trừ 2 lần).
    5. **TUYỆT ĐỐI KHÔNG chuyển quyền mua hàng cho người trả giá thứ nhì (Runner-up) hay mở Second Chance Offer trong baseline v0.6.**
  - **Lưu ý:** Bất kỳ cơ chế chào giá người thứ nhì nào đều không thuộc phạm vi v0.6 và đã bị loại bỏ hoàn toàn khỏi backlog. Mọi thay đổi quy tắc này bắt buộc phải có Change Request (CR) được phê duyệt chính thức.

---

## 3. THỜI GIAN CHỜ VÀ CHI PHÍ KÝ GỬI LẠI (SELLER RELIST COOLDOWN & DISPOSAL)

- **Hiện trạng:**
  - Khi phiên kết thúc `UNSOLD` (do không đạt Reserve Price hoặc không có lượt đặt giá):
  - Hàng ký gửi Online vẫn thuộc quyền quản lý của Seller.
  - Hàng ký gửi Premium hiện vẫn đang lưu giữ tại kho của Sàn (`WarehouseReceipt` COMPLETED).
- **Vấn đề cần PO chốt:**
  - Seller có quyền relist tối đa bao nhiêu lần mà không mất thêm phí giám định/lưu kho?
  - Thời hạn tối đa để Seller tạo yêu cầu rút hàng (Withdraw) về trước khi Sàn tính phí lưu kho quá hạn (Overdue Storage Fee)?

---

## 4. TÍCH HỢP CỔNG THANH TOÁN THỰC TẾ TRONG SPRINT E (PAYMENT GATEWAYS)

- **Hiện trạng Sprint D:**
  - Giao dịch ví (`wallets`, `wallet_transactions`) được hạch toán đầy đủ theo mô hình tài khoản thanh toán nội bộ.
  - Các thao tác nạp tiền (`buyerTopupWallet`) và thu tiền người thắng (`financeConfirmWinnerPayment`) được quản lý qua API nội bộ với mã đối soát (reference ID / bank slip note).
- **Kế hoạch Sprint E:**
  - Tích hợp Webhook đồng bộ tự động từ VNPay, MoMo, hoặc VietQR (Sepay/Cassio).
  - Tự động đối soát và giải phóng đơn hàng khi tiền về tài khoản định danh sàn.
